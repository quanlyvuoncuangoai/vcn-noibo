<?php
declare(strict_types=1);
/*
 * Quầy KiotViet (bản nhà hàng): đọc file Excel "Danh sách hoá đơn" xuất từ KiotViet, gom theo mã hoá đơn,
 * gửi Apps Script (kiotFile) để so với lần trước và ghi nhật ký sửa món, xoá món, huỷ hoá đơn.
 * Khi KiotViet mở Public API thì Apps Script tự lấy (kiotTick); đường file này vẫn dùng được để đối chiếu.
 * Quầy đếm tiền cuối ngày, Tài chính đánh dấu đã xem nhật ký: lưu web trước, Sheets nhận theo đợt.
 */

function kiot_fold(string $s): string
{
    $s = mb_strtolower(trim($s));
    $s = strtr($s, ['đ' => 'd']);
    $t = class_exists('Normalizer') ? Normalizer::normalize($s, Normalizer::FORM_D) : $s;
    $t = preg_replace('/\p{Mn}+/u', '', (string) $t);
    return trim(preg_replace('/[^a-z0-9]+/', ' ', (string) $t));
}

/** Đọc trang tính đầu tiên của file .xlsx thành mảng dòng (mỗi dòng là mảng chuỗi). */
function kiot_xlsx_rows(string $path): array
{
    if (!class_exists('ZipArchive')) throw new RuntimeException('Máy chủ chưa đọc được .xlsx, chị xuất file dạng .csv giúp em');
    $z = new ZipArchive();
    if ($z->open($path) !== true) throw new RuntimeException('Không mở được file Excel');
    $shared = [];
    $ss = $z->getFromName('xl/sharedStrings.xml');
    if ($ss !== false) {
        $x = simplexml_load_string($ss, 'SimpleXMLElement', LIBXML_NONET);
        if ($x) foreach ($x->si as $si) {
            if (isset($si->t)) $shared[] = (string) $si->t;
            else { $t = ''; foreach ($si->r as $r) $t .= (string) $r->t; $shared[] = $t; }
        }
    }
    $sheet = $z->getFromName('xl/worksheets/sheet1.xml');
    if ($sheet === false) {
        for ($i = 0; $i < $z->numFiles; $i++) { $n = $z->getNameIndex($i); if (preg_match('#^xl/worksheets/sheet\d+\.xml$#', (string) $n)) { $sheet = $z->getFromIndex($i); break; } }
    }
    $z->close();
    if ($sheet === false) throw new RuntimeException('File Excel không có trang tính');
    $x = simplexml_load_string($sheet, 'SimpleXMLElement', LIBXML_NONET | LIBXML_COMPACT | LIBXML_PARSEHUGE);
    if (!$x) throw new RuntimeException('File Excel hỏng');
    $rows = [];
    foreach ($x->sheetData->row as $row) {
        $r = [];
        foreach ($row->c as $c) {
            $ref = (string) $c['r'];
            $col = 0;
            foreach (str_split(preg_replace('/\d/', '', $ref)) as $ch) $col = $col * 26 + (ord($ch) - 64);
            $t = (string) $c['t'];
            if ($t === 's') $v = $shared[(int) $c->v] ?? '';
            elseif ($t === 'inlineStr') $v = (string) $c->is->t;
            else $v = (string) $c->v;
            $r[max(0, $col - 1)] = $v;
        }
        if ($r) { $max = max(array_keys($r)); $o = []; for ($i = 0; $i <= $max; $i++) $o[] = $r[$i] ?? ''; $rows[] = $o; }
        if (count($rows) > 60000) break;
    }
    return $rows;
}

function kiot_csv_rows(string $path): array
{
    $raw = (string) file_get_contents($path);
    $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw);
    if (!mb_check_encoding($raw, 'UTF-8')) $raw = mb_convert_encoding($raw, 'UTF-8', 'UTF-16LE');
    $sep = substr_count(strtok($raw, "\n"), ';') > substr_count(strtok($raw, "\n"), ',') ? ';' : ',';
    $out = [];
    foreach (preg_split('/\r\n|\n|\r/', $raw) as $line) if (trim($line) !== '') $out[] = str_getcsv($line, $sep);
    return $out;
}

function kiot_num($v): int
{
    if (is_numeric($v)) return (int) round((float) $v);
    $s = trim((string) $v);
    $neg = str_starts_with($s, '-') || str_starts_with($s, '(');
    $s = preg_replace('/[,.](\d{1,2})$/', '', $s); // bỏ phần lẻ thập phân
    $n = (int) preg_replace('/\D/', '', (string) $s);
    return $neg ? -$n : $n;
}

/** Ngày giờ trong file: số ngày Excel hoặc "18/12/2026 10:30(:00)". Trả ISO giờ VN. */
function kiot_time($v): string
{
    $v = trim((string) $v);
    if (is_numeric($v) && (float) $v > 30000) {
        $sec = (int) round(((float) $v - 25569) * 86400);
        return gmdate('Y-m-d\TH:i:s', $sec) . '+07:00';
    }
    if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/', $v, $m))
        return sprintf('%04d-%02d-%02dT%02d:%02d:%02d+07:00', $m[3], $m[2], $m[1], $m[4] ?? 0, $m[5] ?? 0, $m[6] ?? 0);
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/', $v, $m))
        return sprintf('%04d-%02d-%02dT%02d:%02d:00+07:00', $m[1], $m[2], $m[3], $m[4] ?? 0, $m[5] ?? 0);
    return '';
}

/**
 * Dòng file → danh sách hoá đơn dạng giống API KiotViet (code, purchaseDate, statusValue, total, discount, totalPayment,
 * payments[], invoiceDetails[], soldByName, customerName, customerCode, tableName). File "chi tiết" có nhiều dòng một hoá đơn (mỗi món một dòng).
 */
function kiot_parse(array $rows): array
{
    $hi = -1; $head = [];
    foreach (array_slice($rows, 0, 15) as $i => $r) {
        $f = array_map(fn($x) => kiot_fold((string) $x), $r);
        if (in_array('ma hoa don', $f, true)) { $hi = $i; $head = $f; break; }
    }
    if ($hi < 0) throw new RuntimeException('Không thấy cột "Mã hóa đơn": chị xuất file từ trang Hóa đơn của KiotViet giúp em');
    $col = function (array $names) use ($head) { foreach ($names as $n) { $k = array_search($n, $head, true); if ($k !== false) return $k; } return -1; };
    $C = [
        'code' => $col(['ma hoa don']), 'time' => $col(['thoi gian', 'ngay ban', 'thoi gian ban', 'thoi gian tao', 'ngay tao']),
        'cus' => $col(['ten khach hang', 'khach hang']), 'cusCode' => $col(['ma khach hang', 'ma kh']),
        'table' => $col(['phong ban', 'ban', 'ten phong ban', 'phong']), 'seller' => $col(['nguoi ban', 'thu ngan', 'nguoi tao', 'nhan vien ban']),
        'sub' => $col(['tong tien hang']), 'disc' => $col(['giam gia hoa don', 'giam gia hd']), 'total' => $col(['khach can tra', 'tong cong', 'tong thanh toan', 'can thanh toan']),
        'paid' => $col(['khach da tra', 'da thanh toan']), 'cash' => $col(['tien mat']), 'card' => $col(['the']), 'bank' => $col(['chuyen khoan']),
        'wallet' => $col(['vi', 'vi dien tu']), 'point' => $col(['diem']), 'status' => $col(['trang thai']), 'branch' => $col(['chi nhanh']),
        'pcode' => $col(['ma hang', 'ma mon', 'ma hang hoa']), 'pname' => $col(['ten hang', 'ten mon', 'ten hang hoa']), 'qty' => $col(['so luong', 'sl']),
        'price' => $col(['don gia', 'gia ban']), 'pdisc' => $col(['giam gia']),
    ];
    if ($C['disc'] < 0 && $C['pname'] < 0) { $C['disc'] = $C['pdisc']; $C['pdisc'] = -1; }
    $g = fn(array $r, string $k) => $C[$k] >= 0 ? ($r[$C[$k]] ?? '') : '';
    $inv = [];
    foreach (array_slice($rows, $hi + 1) as $r) {
        $code = trim((string) $g($r, 'code'));
        if ($code === '' || preg_match('/^t[oổ]ng/iu', $code)) continue;
        if (!isset($inv[$code])) {
            $st = trim((string) $g($r, 'status'));
            $pay = [];
            foreach (['cash' => 'Cash', 'bank' => 'Transfer', 'card' => 'Card', 'wallet' => 'Wallet', 'point' => 'Point'] as $k => $m) { $n = kiot_num($g($r, $k)); if ($n) $pay[] = ['method' => $m, 'amount' => $n]; }
            $total = kiot_num($g($r, 'total'));
            $inv[$code] = ['code' => mb_substr($code, 0, 40), 'purchaseDate' => kiot_time($g($r, 'time')), 'statusValue' => $st ?: 'Hoàn thành',
                'customerName' => mb_substr(trim((string) $g($r, 'cus')), 0, 100), 'customerCode' => mb_substr(trim((string) $g($r, 'cusCode')), 0, 40),
                'tableName' => mb_substr(trim((string) $g($r, 'table')), 0, 60), 'soldByName' => mb_substr(trim((string) $g($r, 'seller')), 0, 60),
                'branchName' => mb_substr(trim((string) $g($r, 'branch')), 0, 60), 'total' => $total, 'discount' => kiot_num($g($r, 'disc')),
                'totalPayment' => $C['paid'] >= 0 ? kiot_num($g($r, 'paid')) : array_sum(array_column($pay, 'amount')), 'payments' => $pay, 'invoiceDetails' => []];
        }
        $name = trim((string) $g($r, 'pname'));
        if ($name !== '') $inv[$code]['invoiceDetails'][] = ['productCode' => mb_substr(trim((string) $g($r, 'pcode')), 0, 40), 'productName' => mb_substr($name, 0, 120),
            'quantity' => (float) str_replace(',', '.', (string) $g($r, 'qty')) ?: 1, 'price' => kiot_num($g($r, 'price')), 'discount' => kiot_num($g($r, 'pdisc'))];
    }
    $list = array_values(array_filter($inv, fn($x) => $x['purchaseDate'] !== ''));
    if (!$list) throw new RuntimeException('File không có hoá đơn nào đọc được');
    $days = array_values(array_unique(array_map(fn($x) => substr($x['purchaseDate'], 0, 10), $list)));
    sort($days);
    return ['invoices' => $list, 'days' => $days, 'items' => $C['pname'] >= 0];
}

/** Nhận file tải lên: đọc, gửi Apps Script, trả kết quả so sánh. */
function kiot_file_import(array $f, string $by): array
{
    if (($f['error'] ?? 1) !== UPLOAD_ERR_OK) throw new RuntimeException('Tải file chưa được');
    if (($f['size'] ?? 0) > 15 * 1024 * 1024) throw new RuntimeException('File quá 15 MB, chị xuất từng tuần giúp em');
    $ext = strtolower(pathinfo((string) ($f['name'] ?? ''), PATHINFO_EXTENSION));
    $rows = $ext === 'csv' ? kiot_csv_rows($f['tmp_name']) : kiot_xlsx_rows($f['tmp_name']);
    $p = kiot_parse($rows);
    $res = api_call('POST', [], ['action' => 'kiotFile', 'invoices' => $p['invoices'], 'days' => $p['days'], 'full' => true, 'by' => $by]);
    return $res + ['file' => ['invoices' => count($p['invoices']), 'days' => $p['days'], 'items' => $p['items']]];
}

/** Quầy đếm tiền cuối ngày: lưu web trước (kiot.days), Sheets 13_ChotNgay nhận theo đợt. */
function kiot_count(array $in, string $by): array
{
    $day = (string) ($in['day'] ?? '');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) throw new RuntimeException('Chọn ngày');
    $amt = qf_int($in['amount'] ?? '');
    $args = ['action' => 'kiotCount', 'day' => $day, 'amount' => $amt, 'by' => $by, 'note' => mb_substr(trim((string) ($in['note'] ?? '')), 0, 200)];
    if (isset($in['start']) && $in['start'] !== '') $args['start'] = qf_int($in['start']);
    $code = 'KIOT-' . str_replace('-', '', $day);
    $dmy = substr($day, 8, 2) . '/' . substr($day, 5, 2) . '/' . substr($day, 0, 4);
    $cols = ['TM kiểm đếm' => qf_money($amt), 'Người chốt' => $by . ' · ' . date('d/m/Y H:i') . ($args['note'] ? ' · ' . $args['note'] : '')];
    if (isset($args['start'])) $cols['Tiền mặt đầu ngày'] = qf_money($args['start']);
    ob_push('taichinh', $args, [
        ['op' => 'add', 'list' => 'kiot.days', 'key' => 'Mã chốt ngày', 'id' => $code, 'row' => ['Ngày thu/chốt' => $dmy], 'end' => 1],
        ['op' => 'set', 'list' => 'kiot.days', 'key' => 'Mã chốt ngày', 'id' => $code, 'cols' => $cols],
    ], $by);
    return ['code' => $code, 'queued' => true];
}

/** Tài chính đánh dấu đã xem một dòng nhật ký sửa/xoá. */
function kiot_seen(array $in, string $by): array
{
    $row = (int) ($in['row'] ?? 0); $code = (string) ($in['code'] ?? '');
    if ($row < 2 || $code === '') throw new RuntimeException('Thiếu dòng');
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    ob_push('taichinh', ['action' => 'kiotSeen', 'row' => $row, 'code' => $code, 'by' => $by, 'note' => $note],
        [['op' => 'set', 'list' => 'kiot.log', 'key' => '_row', 'id' => (string) $row, 'cols' => ['Tài chính xem' => $by . ' · ' . date('d/m/Y H:i') . ($note ? ' · ' . $note : '')]]], $by);
    return ['row' => $row, 'queued' => true];
}

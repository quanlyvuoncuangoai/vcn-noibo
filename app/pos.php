<?php
declare(strict_types=1);
/*
 * Quầy bán hàng (thay KiotViet, chị chốt 18/12): thực đơn, hoá đơn, thu tiền mặt / chuyển khoản (VietQR), in bill 80mm.
 * Lưu trên web trước: data/pos_menu.json (thực đơn), data/pos_YYYY_MM.json (hoá đơn theo tháng, chỉ thêm, không sửa),
 * data/pos_close.json (chốt ngày: tiền đầu ngày, tiền đếm, người chốt).
 * Hoá đơn đã lưu thì không sửa, không xoá. Huỷ phải ghi lý do, lưu ai huỷ, lúc nào; ngày đã chốt thì chỉ chị huỷ được.
 * Chốt ngày: gửi Sheets qua hàng chờ chung: hoá đơn ngày đó → Financial OS · Kiot_HoaDon (dùng lại kiotFile của Apps Script,
 * so với lần trước, ghi nhật ký huỷ), tiền đếm → 13_ChotNgay, và MỘT dòng tổng thu mỗi hình thức → Nhập nhanh (chị dặn 18/12 11:50).
 */

const POS_CATS = ['Vé & combo', 'Món ăn', 'Nước uống', 'Workshop', 'Dịch vụ thêm', 'Khác'];

function pos_lock(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/pos.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

function pos_now(): DateTime { return new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')); }
function pos_month_key(string $day): string { return 'pos_' . substr($day, 0, 4) . '_' . substr($day, 5, 2); }

/** Thực đơn mặc định lấy theo bảng giá Product OS (Master Bảng giá, 17/12). Chị sửa giá, thêm món ngay trên quầy. */
function pos_menu_default(): array
{
    $m = [
        ['Vé & combo', 'Về thăm Ngoại · vé trải nghiệm bé', 189000], ['Vé & combo', 'Combo gia đình 2+1 · Về thăm Ngoại', 219000], ['Vé & combo', 'Combo gia đình 2+2 · Về thăm Ngoại', 378000],
        ['Vé & combo', 'Vé tham quan · tặng nước sâm', 30000], ['Vé & combo', 'Vé trạm bắt cá', 59000], ['Vé & combo', 'Tết Chợ quê · vé bé 3-10 tuổi', 219000], ['Vé & combo', 'Tết Chợ quê · vé người lớn', 180000],
        ['Món ăn', 'Combo ẩm thực 3 · Mâm quê nhỏ gà nướng', 499000], ['Món ăn', 'Combo ẩm thực 4 · Mâm quê sum vầy gà nướng', 899000], ['Món ăn', 'Combo ẩm thực 5 · Mâm quê nhỏ mẹt đồng quê', 499000],
        ['Món ăn', 'Cơm quê phần 1 người', 129000], ['Món ăn', 'Cơm quê phần 2 người', 239000], ['Món ăn', 'Gà nướng', 349000], ['Món ăn', 'Cá lóc nướng trui', 349000],
        ['Món ăn', 'Cơm chiên', 0], ['Món ăn', 'Mì xào', 0], ['Món ăn', 'Rau luộc/xào thập cẩm', 0],
        ['Nước uống', 'Cà phê sữa đá', 25000], ['Nước uống', 'Cà phê đen đá', 21000], ['Nước uống', 'Nước sâm tại vườn', 15000], ['Nước uống', 'Trà tắc', 15000],
        ['Nước uống', 'Soda tắc', 23000], ['Nước uống', 'Nước suối', 10000], ['Nước uống', 'Coca', 20000], ['Nước uống', 'Bia Ken lon', 0],
        ['Workshop', 'Làm gốm', 59000], ['Workshop', 'Bánh Ít', 16000], ['Workshop', 'Chậu rau tái chế', 16000], ['Workshop', 'Học làm diều + tô màu', 28000],
        ['Workshop', 'Vẽ nón lá, tô màu', 35000], ['Workshop', 'Trồng sen đá - vẽ chậu', 35000],
        ['Dịch vụ thêm', 'Thuê đồ bà ba', 30000], ['Dịch vụ thêm', 'Thuê võng', 30000], ['Dịch vụ thêm', 'Thuê bạt', 30000], ['Dịch vụ thêm', 'Thuê giường xếp', 40000],
        ['Dịch vụ thêm', 'Thuê dụng cụ hái trái cây', 50000], ['Dịch vụ thêm', 'Khăn tắm', 20000], ['Dịch vụ thêm', 'Áo mưa', 0],
    ];
    $out = [];
    foreach ($m as $i => [$c, $n, $p]) $out[] = ['id' => 'M' . str_pad((string) ($i + 1), 3, '0', STR_PAD_LEFT), 'cat' => $c, 'name' => $n, 'price' => $p, 'on' => $p > 0];
    return $out;
}

function pos_menu(): array
{
    $m = jload('pos_menu', null);
    return is_array($m) && $m ? $m : pos_menu_default();
}

/** Chị (hoặc Tài chính) sửa thực đơn: giá, tên, nhóm, bật/tắt bán, thêm món. Không xoá món để hoá đơn cũ vẫn đọc được. */
function pos_menu_save(array $items, string $by): array
{
    return pos_lock(function () use ($items, $by) {
        $cur = pos_menu(); $byId = [];
        foreach ($cur as $i => $x) $byId[$x['id']] = $i;
        $max = 0; foreach ($cur as $x) $max = max($max, (int) substr($x['id'], 1));
        foreach (array_slice($items, 0, 300) as $it) {
            if (!is_array($it)) continue;
            $name = mb_substr(trim((string) ($it['name'] ?? '')), 0, 80);
            $cat = in_array($it['cat'] ?? '', POS_CATS, true) ? $it['cat'] : 'Khác';
            $price = max(0, min(100000000, (int) preg_replace('/\D/', '', (string) ($it['price'] ?? '0'))));
            $row = ['cat' => $cat, 'name' => $name, 'price' => $price, 'on' => !empty($it['on']) && $price > 0];
            $id = (string) ($it['id'] ?? '');
            if ($id !== '' && isset($byId[$id])) { if ($name === '') continue; $cur[$byId[$id]] = ['id' => $id] + $row; }
            elseif ($name !== '') { $max++; $cur[] = ['id' => 'M' . str_pad((string) $max, 3, '0', STR_PAD_LEFT)] + $row; }
        }
        jsave('pos_menu', $cur);
        $log = jload('pos_menu_log', []); $log[] = ['at' => pos_now()->format('d/m/Y H:i'), 'by' => $by, 'n' => count($items)]; jsave('pos_menu_log', array_slice($log, -200));
        return $cur;
    });
}

function pos_bills(string $day): array
{
    return array_values(array_filter(jload(pos_month_key($day), [])['bills'] ?? [], fn($b) => ($b['day'] ?? '') === $day));
}

function pos_closes(): array { return jload('pos_close', []); }
function pos_closed(string $day): bool { return !empty(pos_closes()[$day]['at']); }

/**
 * Lưu hoá đơn. Giá lấy theo thực đơn trên máy chủ (không tin giá máy quầy gửi), trừ dòng "Khác" gõ tay.
 * pay: TM (tiền mặt) | CK (chuyển khoản, QR). Số hoá đơn HD-ddmmyy-001 theo ngày.
 */
function pos_bill_save(array $in, string $by): array
{
    $menu = []; foreach (pos_menu() as $x) $menu[$x['id']] = $x;
    $items = [];
    foreach (array_slice(is_array($in['items'] ?? null) ? $in['items'] : [], 0, 80) as $it) {
        $q = (float) str_replace(',', '.', (string) ($it['qty'] ?? 1));
        if ($q <= 0 || $q > 999) continue;
        $id = (string) ($it['id'] ?? '');
        if (isset($menu[$id])) { $items[] = ['id' => $id, 'name' => $menu[$id]['name'], 'price' => (int) $menu[$id]['price'], 'qty' => $q]; continue; }
        if ($id === 'X') {
            $n = mb_substr(trim((string) ($it['name'] ?? '')), 0, 80); $p = (int) preg_replace('/\D/', '', (string) ($it['price'] ?? '0'));
            if ($n !== '' && $p > 0 && $p <= 50000000) $items[] = ['id' => 'X', 'name' => $n, 'price' => $p, 'qty' => $q];
        }
    }
    if (!$items) throw new RuntimeException('Chưa có món nào');
    $sub = (int) round(array_sum(array_map(fn($x) => $x['price'] * $x['qty'], $items)));
    $disc = max(0, min($sub, (int) preg_replace('/\D/', '', (string) ($in['disc'] ?? '0'))));
    $pre = max(0, min($sub - $disc, (int) preg_replace('/\D/', '', (string) ($in['prepaid'] ?? '0'))));
    $total = $sub - $disc - $pre;
    $pay = in_array($in['pay'] ?? '', ['TM', 'CK'], true) ? $in['pay'] : 'TM';
    if ($disc && trim((string) ($in['discWhy'] ?? '')) === '') throw new RuntimeException('Giảm giá phải ghi lý do');
    $now = pos_now(); $day = $now->format('Y-m-d');
    if (pos_closed($day)) throw new RuntimeException('Hôm nay đã chốt quầy. Nhờ chị mở lại chốt ngày rồi bán tiếp.');
    $cust = ['code' => mb_substr(preg_replace('/[^A-Za-z0-9-]/', '', (string) ($in['cust']['code'] ?? '')), 0, 30), 'name' => mb_substr(trim((string) ($in['cust']['name'] ?? '')), 0, 80)];
    $bill = ['day' => $day, 'at' => $now->format('H:i'), 'by' => $by, 'items' => $items, 'sub' => $sub, 'disc' => $disc, 'discWhy' => mb_substr(trim((string) ($in['discWhy'] ?? '')), 0, 120),
        'pre' => $pre, 'total' => $total, 'pay' => $pay, 'got' => $pay === 'TM' ? max($total, (int) preg_replace('/\D/', '', (string) ($in['got'] ?? '0'))) : $total,
        'cust' => $cust, 'table' => mb_substr(trim((string) ($in['table'] ?? '')), 0, 30), 'st' => 'ok', 'key' => mb_substr((string) ($in['key'] ?? ''), 0, 40)];
    return pos_lock(function () use ($bill, $day) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => [], 'seq' => []]);
        // bấm 2 lần (mạng chậm): cùng khoá máy quầy thì trả lại hoá đơn đã lưu
        if ($bill['key'] !== '') foreach ($d['bills'] as $b) if (($b['key'] ?? '') === $bill['key']) return $b;
        $n = (int) ($d['seq'][$day] ?? 0) + 1; $d['seq'][$day] = $n;
        $bill['no'] = 'HD-' . substr($day, 8, 2) . substr($day, 5, 2) . substr($day, 2, 2) . '-' . str_pad((string) $n, 3, '0', STR_PAD_LEFT);
        $d['bills'][] = $bill; jsave($k, $d);
        return $bill;
    });
}

/** Huỷ hoá đơn: không xoá, chỉ đánh dấu, ghi lý do, ai, lúc nào. Ngày đã chốt: chỉ chị. */
function pos_void(array $in, string $by, bool $chi): array
{
    $no = (string) ($in['no'] ?? ''); $why = mb_substr(trim((string) ($in['why'] ?? '')), 0, 200);
    if (!preg_match('/^HD-(\d{2})(\d{2})(\d{2})-\d{3}$/', $no, $m)) throw new RuntimeException('Số hoá đơn không đúng');
    if (mb_strlen($why) < 4) throw new RuntimeException('Ghi rõ lý do huỷ');
    $day = '20' . $m[3] . '-' . $m[2] . '-' . $m[1];
    if (pos_closed($day) && !$chi) throw new RuntimeException('Ngày này đã chốt quầy, chỉ chị huỷ được');
    return pos_lock(function () use ($no, $why, $by, $day) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => []]);
        foreach ($d['bills'] as &$b) if (($b['no'] ?? '') === $no) {
            if (($b['st'] ?? '') === 'void') throw new RuntimeException('Hoá đơn đã huỷ trước đó');
            $b['st'] = 'void'; $b['void'] = ['by' => $by, 'at' => pos_now()->format('d/m/Y H:i'), 'why' => $why];
            jsave($k, $d); return $b;
        }
        throw new RuntimeException('Không tìm thấy hoá đơn ' . $no);
    });
}

function pos_sum(array $bills): array
{
    $s = ['n' => 0, 'tm' => 0, 'ck' => 0, 'total' => 0, 'void' => 0, 'voidV' => 0, 'disc' => 0];
    foreach ($bills as $b) {
        if (($b['st'] ?? '') === 'void') { $s['void']++; $s['voidV'] += (int) $b['total']; continue; }
        $s['n']++; $s['total'] += (int) $b['total']; $s['disc'] += (int) $b['disc'];
        if (($b['pay'] ?? '') === 'CK') $s['ck'] += (int) $b['total']; else $s['tm'] += (int) $b['total'];
    }
    return $s;
}

/** Hoá đơn web → dạng hoá đơn Kiot để Apps Script (kiotFile) ghi Kiot_HoaDon, cộng 13_ChotNgay, ghi nhật ký huỷ. */
function pos_as_kiot(array $b): array
{
    return ['code' => $b['no'], 'purchaseDate' => $b['day'] . 'T' . $b['at'] . ':00+07:00', 'statusValue' => ($b['st'] ?? '') === 'void' ? 'Đã huỷ · ' . ($b['void']['why'] ?? '') : 'Hoàn thành',
        'customerName' => $b['cust']['name'] ?? '', 'customerCode' => $b['cust']['code'] ?? '', 'tableName' => $b['table'] ?? '', 'soldByName' => $b['by'] ?? '', 'branchName' => 'Quầy noibo',
        'total' => (int) $b['total'], 'discount' => (int) $b['disc'] + (int) $b['pre'], 'totalPayment' => (int) $b['total'],
        'payments' => [['method' => ($b['pay'] ?? '') === 'CK' ? 'Transfer' : 'Cash', 'amount' => (int) $b['total']]],
        'invoiceDetails' => array_map(fn($x) => ['productCode' => $x['id'], 'productName' => $x['name'], 'quantity' => $x['qty'], 'price' => $x['price'], 'discount' => 0], $b['items'])];
}

/**
 * Chốt ngày: lưu tiền đầu ngày, tiền đếm; đưa vào hàng chờ: hoá đơn → Kiot_HoaDon, tiền đếm → 13_ChotNgay,
 * một dòng tổng thu tiền mặt + một dòng tổng chuyển khoản → Nhập nhanh (Tài chính đối soát rồi ghi sổ 06).
 */
function pos_close(array $in, string $by): array
{
    $day = (string) ($in['day'] ?? pos_now()->format('Y-m-d'));
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) throw new RuntimeException('Ngày không đúng');
    if (pos_closed($day)) throw new RuntimeException('Ngày này đã chốt rồi');
    $count = (int) preg_replace('/\D/', '', (string) ($in['count'] ?? ''));
    if (trim((string) ($in['count'] ?? '')) === '') throw new RuntimeException('Ghi số tiền mặt đếm được trong két');
    $start = (int) preg_replace('/\D/', '', (string) ($in['start'] ?? '0'));
    $bills = pos_bills($day); $s = pos_sum($bills);
    $diff = $count - $start - $s['tm'];
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    if ($diff !== 0 && $note === '') throw new RuntimeException('Quầy lệch ' . number_format($diff, 0, ',', '.') . 'đ: ghi lý do lệch');
    $rec = ['at' => pos_now()->format('d/m/Y H:i'), 'by' => $by, 'start' => $start, 'count' => $count, 'tm' => $s['tm'], 'ck' => $s['ck'], 'n' => $s['n'], 'void' => $s['void'], 'diff' => $diff, 'note' => $note];
    pos_lock(function () use ($day, $rec) { $c = pos_closes(); $c[$day] = $rec; jsave('pos_close', $c); });
    $dmy = substr($day, 8, 2) . '/' . substr($day, 5, 2) . '/' . substr($day, 0, 4);
    if (function_exists('ob_on') && ob_on('taichinh')) {
        if ($bills) ob_push('taichinh', ['action' => 'kiotFile', 'invoices' => array_map('pos_as_kiot', $bills), 'days' => [$day], 'full' => true, 'by' => $by], [], $by);
        ob_push('taichinh', ['action' => 'kiotCount', 'day' => $day, 'amount' => $count, 'start' => $start, 'by' => $by, 'note' => ($diff ? 'Lệch ' . $diff . ': ' : '') . $note], [], $by);
    }
    if (function_exists('ob_on') && ob_on('thuchi')) {
        foreach ([['TM', $s['tm'], 'Tiền mặt'], ['CK', $s['ck'], 'Chuyển khoản']] as [$k, $v, $l]) {
            if ($v <= 0) continue;
            $code = 'NN-' . substr($day, 2, 2) . substr($day, 5, 2) . substr($day, 8, 2) . '-Q' . $k;
            $txt = 'Doanh thu quầy ngày ' . $dmy . ' · ' . $l . ' · ' . $s['n'] . ' hoá đơn' . ($s['void'] ? ' · ' . $s['void'] . ' huỷ' : '');
            $args = ['action' => 'quickEntry', 'code' => $code, 'type' => 'Thu', 'amount' => (string) $v, 'content' => $txt, 'project' => '', 'cat' => 'Doanh thu khách lẻ',
                'method' => $k === 'TM' ? 'Tiền mặt quầy' : 'Chuyển khoản quầy', 'date' => $dmy, 'by' => $by, 'raw' => $txt];
            ob_push('thuchi', $args, [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => ['Thời điểm nhập' => $rec['at'], 'Ngày giao dịch' => $dmy, 'Thu / Chi' => 'Thu',
                'Số tiền' => (string) $v, 'Nội dung' => $txt, 'Mã dự án' => '', 'Danh mục' => 'Doanh thu khách lẻ', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát']],
                ['op' => 'add', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => ['Thời điểm nhập' => $rec['at'], 'Ngày giao dịch' => $dmy, 'Thu / Chi' => 'Thu',
                'Số tiền' => (string) $v, 'Nội dung' => $txt, 'Mã dự án' => '', 'Danh mục' => 'Doanh thu khách lẻ', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát']]], $by);
        }
    }
    return $rec + ['day' => $day];
}

/** Chị mở lại ngày đã chốt (bán sót, chốt nhầm). Giữ lịch sử lần chốt cũ. */
function pos_reopen(string $day, string $by): array
{
    return pos_lock(function () use ($day, $by) {
        $c = pos_closes(); if (empty($c[$day])) throw new RuntimeException('Ngày này chưa chốt');
        $c[$day]['old'][] = array_diff_key($c[$day], ['old' => 1]); $c[$day]['at'] = ''; $c[$day]['reopen'] = $by . ' · ' . pos_now()->format('d/m/Y H:i');
        jsave('pos_close', $c); return $c[$day];
    });
}

/** Cho Phòng Tài chính: hoá đơn 40 ngày gần nhất và các lần chốt. */
function pos_recent(int $days = 40): array
{
    $now = pos_now(); $out = []; $seen = [];
    for ($i = 0; $i <= $days; $i += 28) {
        $d = (clone $now)->modify("-$i days")->format('Y-m-d'); $k = pos_month_key($d);
        if (isset($seen[$k])) continue; $seen[$k] = 1;
        foreach (jload($k, [])['bills'] ?? [] as $b) $out[] = $b;
    }
    $k = pos_month_key((clone $now)->modify("-$days days")->format('Y-m-d'));
    if (!isset($seen[$k])) foreach (jload($k, [])['bills'] ?? [] as $b) $out[] = $b;
    $from = (clone $now)->modify("-$days days")->format('Y-m-d');
    $out = array_values(array_filter($out, fn($b) => ($b['day'] ?? '') >= $from));
    return ['bills' => $out, 'close' => pos_closes() ?: new stdClass()];
}

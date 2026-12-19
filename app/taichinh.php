<?php
declare(strict_types=1);
/**
 * Phòng Tài chính lưu trên web trước (hàng chờ chung app/outbox.php, phòng 'taichinh'), Financial OS nhận theo đợt 30 phút.
 *   finPlan: thêm / sửa / bỏ một cấu phần dự toán (tab KeHoach). Web cấp mã KH-yyMMdd-HHmmss.
 *   finTag : gắn Mã dự án, Danh mục (cấu phần) cho một khoản ở 06_DongTien hoặc Nhập nhanh.
 * Duyệt chi, báo đã trả, đề nghị chi dùng lại thao tác của Thu chi (api.php: decide, paid, request).
 */

const QF_SURE = ['Chắc chắn', 'Dự kiến', 'Kịch bản'];

function qf_rows(string $list): array { return ((sheet_data(false)['fin'] ?? [])[$list] ?? []); }

function qf_find(string $list, string $key, string $code): ?array
{
    foreach (qf_rows($list) as $r) if ((string) ($r[$key] ?? '') === $code) return $r;
    return null;
}

function qf_money(int $n): string { return number_format($n, 0, ',', '.'); }

/** Mã dự án hoặc mã booking: chữ, số, gạch. Trống là "chung, không thuộc dự án". */
function qf_proj($v): string
{
    $v = trim((string) $v);
    if ($v === '') return '';
    if (!preg_match('/^[A-Za-z0-9][\w.\/-]{1,40}$/u', $v)) throw new RuntimeException('Mã dự án không đúng');
    return $v;
}

function qf_date($v): string
{
    $v = trim((string) $v);
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m)) return "$m[3]/$m[2]/$m[1]";
    if ($v === '' || preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $v)) return $v;
    throw new RuntimeException('Ngày không đúng');
}

/** Kiểm các ô của một dòng dự toán (giống Apps Script finPlan_). */
function qf_fields(array $in, bool $isNew): array
{
    $f = [];
    if ($isNew || isset($in['kind'])) { if (!in_array($in['kind'] ?? '', ['Thu', 'Chi'], true)) throw new RuntimeException('Chọn Thu hoặc Chi'); $f['kind'] = $in['kind']; }
    if ($isNew || isset($in['amount'])) { $n = (int) preg_replace('/\D/', '', (string) ($in['amount'] ?? '')); if ($n <= 0 || $n > 100000000000) throw new RuntimeException('Ghi số tiền dự toán'); $f['amount'] = $n; }
    if ($isNew || isset($in['text'])) { $t = mb_substr(trim((string) ($in['text'] ?? '')), 0, 500); if (mb_strlen($t) < 3) throw new RuntimeException('Ghi rõ khoản này là gì'); $f['text'] = $t; }
    if ($isNew || isset($in['cat'])) { $c = mb_substr(trim((string) ($in['cat'] ?? '')), 0, 60); if ($c === '') throw new RuntimeException('Chọn cấu phần'); $f['cat'] = $c; }
    if ($isNew || isset($in['proj'])) { $f['proj'] = qf_proj($in['proj'] ?? ''); if ($isNew && $f['proj'] === '') throw new RuntimeException('Chọn dự án'); }
    if (isset($in['date'])) $f['date'] = qf_date($in['date']);
    if (isset($in['sure'])) $f['sure'] = in_array($in['sure'], QF_SURE, true) ? $in['sure'] : 'Dự kiến';
    if (isset($in['acc'])) { $a = trim((string) $in['acc']); if ($a !== '' && !preg_match('/^[A-Z0-9_]{3,40}$/', $a)) throw new RuntimeException('Tài khoản không đúng'); $f['acc'] = $a; }
    if (isset($in['need'])) $f['need'] = mb_substr(trim((string) $in['need']), 0, 1000);
    if ($isNew) $f += ['sure' => 'Dự kiến', 'date' => '', 'acc' => '', 'need' => ''];
    return $f;
}

const QF_COLS = ['date' => 'Ngày dự kiến', 'kind' => 'Thu / Chi', 'cat' => 'Danh mục', 'text' => 'Nội dung', 'amount' => 'Ngân sách / dự kiến',
    'acc' => 'Tài khoản', 'proj' => 'Mã booking / dự án', 'sure' => 'Độ chắc chắn', 'need' => 'Cần chuẩn bị'];

function qf_cols(array $f): array
{
    $c = [];
    foreach ($f as $k => $v) if (isset(QF_COLS[$k])) $c[QF_COLS[$k]] = $k === 'amount' ? qf_money((int) $v) : $v;
    return $c;
}

function qf_plan(array $in, string $by): array
{
    $op = (string) ($in['op'] ?? '');
    if ($op === 'add') {
        $f = qf_fields($in['f'] ?? [], true);
        $seen = [];
        foreach (qf_rows('plan') as $r) $seen[(string) ($r['Mã kế hoạch'] ?? '')] = 1;
        foreach (ob_load()['queue'] as $it) $seen[(string) ($it['args']['code'] ?? '')] = 1;
        $t = ob_now(); $code = '';
        for ($i = 0; $i < 120; $i++) { $code = 'KH-' . $t->format('ymd-His'); if (!isset($seen[$code])) break; $t->modify('+1 second'); }
        $row = qf_cols($f) + ['Mã kế hoạch' => $code, 'Tình trạng web' => 'Đang dùng', 'Mã thực chi/thu' => '', 'Kiểm tra dự báo (tự)' => ''];
        ob_push('taichinh', ['action' => 'finPlan', 'op' => 'add', 'code' => $code, 'f' => $f, 'by' => $by],
            [['op' => 'add', 'list' => 'fin.plan', 'key' => 'Mã kế hoạch', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
        return ['code' => $code, 'queued' => true];
    }
    $code = (string) ($in['code'] ?? '');
    $cur = qf_find('plan', 'Mã kế hoạch', $code);
    if (!$cur) throw new RuntimeException('Không tìm thấy dòng dự toán ' . $code);
    if ($op === 'drop') {
        ob_push('taichinh', ['action' => 'finPlan', 'op' => 'drop', 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'why' => mb_substr((string) ($in['why'] ?? ''), 0, 200), 'by' => $by],
            [['op' => 'set', 'list' => 'fin.plan', 'key' => 'Mã kế hoạch', 'id' => $code, 'cols' => ['Tình trạng web' => 'Đã bỏ', 'Độ chắc chắn' => 'Kịch bản']]], $by);
        return ['code' => $code, 'queued' => true];
    }
    if ($op !== 'edit') throw new RuntimeException('Thao tác không hợp lệ');
    $f = qf_fields($in['f'] ?? [], false);
    if (!empty($in['f']['restore'])) $f['restore'] = 1;
    if (!$f) return ['code' => $code, 'same' => true];
    $cols = qf_cols($f) + (!empty($f['restore']) ? ['Tình trạng web' => 'Đang dùng'] : []);
    ob_push('taichinh', ['action' => 'finPlan', 'op' => 'edit', 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'f' => $f, 'by' => $by],
        [['op' => 'set', 'list' => 'fin.plan', 'key' => 'Mã kế hoạch', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true];
}

function qf_tag(array $in, string $by): array
{
    $src = (string) ($in['src'] ?? '');
    $map = ['ledger' => 'Mã dòng tiền', 'quick' => 'Mã nhập'];
    if (!isset($map[$src])) throw new RuntimeException('Nguồn không hợp lệ');
    $code = (string) ($in['code'] ?? '');
    $cur = qf_find($src, $map[$src], $code);
    if (!$cur) throw new RuntimeException('Không tìm thấy khoản ' . $code);
    $args = ['action' => 'finTag', 'src' => $src, 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'by' => $by];
    $cols = [];
    if (array_key_exists('proj', $in)) { $args['proj'] = qf_proj($in['proj']); $cols['Mã dự án'] = $args['proj']; }
    if (array_key_exists('cat', $in)) { $args['cat'] = mb_substr(trim((string) $in['cat']), 0, 60); $cols['Danh mục'] = $args['cat']; }
    if ($src === 'quick' && array_key_exists('st', $in)) {
        $st = (string) $in['st'];
        if (!in_array($st, ['Loại · trùng', 'Chờ đối soát'], true)) throw new RuntimeException('Trạng thái không hợp lệ');
        $args['st'] = $st; $cols['Trạng thái'] = $st;
    }
    if (!$cols) throw new RuntimeException('Chọn dự án hoặc cấu phần');
    $patch = [['op' => 'set', 'list' => 'fin.' . $src, 'key' => $map[$src], 'id' => $code, 'cols' => $cols]];
    if ($src === 'quick') $patch[] = ['op' => 'set', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'cols' => $cols]; // trang Thu chi noibo thấy ngay
    ob_push('taichinh', $args, $patch, $by);
    return ['code' => $code, 'queued' => true];
}

/* ---------- Quỹ, tài khoản (04_TaiKhoan): chốt số dư đầu kỳ, kiểm quỹ ---------- */

function qf_int($v, bool $neg = false): int
{
    $s = trim((string) $v);
    $n = (int) preg_replace('/\D/', '', $s);
    if ($neg && str_starts_with($s, '-')) $n = -$n;
    if (abs($n) > 100000000000) throw new RuntimeException('Số tiền quá lớn');
    return $n;
}

/** Ghi Số dư đầu kỳ + Ngày đầu kỳ, hoặc Số dư đối chiếu + Ngày đối chiếu (kiểm quỹ), hoặc người giữ. */
/** Các cột thông tin tài khoản sửa được từ web (tab Quỹ & tài khoản). */
const QF_ACC_TXT = ['name' => 'Tên sử dụng', 'bank' => 'Ngân hàng', 'no' => 'Số tài khoản', 'holder' => 'Người đứng tên / giữ', 'purpose' => 'Mục đích', 'st' => 'Trạng thái', 'type' => 'Loại tài khoản'];

/** Sửa tài khoản (thông tin, số dư đầu kỳ, kiểm quỹ) hoặc thêm tài khoản mới (add=1). Số dư được 0 và số âm. */
function qf_acc(array $in, string $by): array
{
    $add = !empty($in['add']);
    $code = strtoupper(trim((string) ($in['code'] ?? '')));
    if ($add) {
        $name = trim((string) ($in['name'] ?? ''));
        if ($name === '') throw new RuntimeException('Ghi tên tài khoản');
        if ($code === '') {
            $base = 'ACC_' . strtoupper(preg_replace('/[^A-Za-z0-9]+/', '_', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name) ?: 'MOI'));
            $base = substr(rtrim($base, '_'), 0, 24); $code = $base; $i = 2;
            while (qf_find('acc', 'Mã tài khoản', $code)) $code = $base . '_' . $i++;
        }
        if (!preg_match('/^[A-Z0-9_]{3,30}$/', $code)) throw new RuntimeException('Mã tài khoản chỉ gồm chữ không dấu, số, gạch dưới');
        if (qf_find('acc', 'Mã tài khoản', $code)) throw new RuntimeException('Đã có tài khoản mã ' . $code);
        $cur = null;
    } else {
        $cur = qf_find('acc', 'Mã tài khoản', $code);
        if (!$cur) throw new RuntimeException('Không tìm thấy tài khoản ' . $code);
    }
    $args = ['action' => 'finAcc', 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'by' => $by];
    if ($add) $args['add'] = 1;
    $cols = [];
    $neg = fn($v) => str_replace('−', '-', trim((string) $v));
    if (isset($in['open']) && trim((string) $in['open']) !== '') {
        $args['open'] = qf_int($neg($in['open']), true); $args['openDate'] = qf_date($in['openDate'] ?? '');
        if ($args['openDate'] === '') throw new RuntimeException('Ghi ngày chốt số dư đầu kỳ');
        $cols['Số dư đầu kỳ'] = qf_money($args['open']); $cols['Ngày đầu kỳ'] = $args['openDate'];
        $cols['Số dư theo sổ'] = ''; // web tự tính lại tới khi Sheets trả số mới
    }
    if (isset($in['check']) && trim((string) $in['check']) !== '') {
        $args['check'] = qf_int($neg($in['check']), true); $args['checkDate'] = qf_date($in['checkDate'] ?? '');
        if ($args['checkDate'] === '') throw new RuntimeException('Ghi ngày kiểm quỹ');
        $cols['Số dư đối chiếu'] = qf_money($args['check']); $cols['Ngày đối chiếu'] = $args['checkDate'];
    }
    foreach (QF_ACC_TXT as $k => $h) if (isset($in[$k])) {
        $v = mb_substr(trim(preg_replace('/\s+/', ' ', (string) $in[$k])), 0, $k === 'purpose' ? 160 : 80);
        if ($k === 'no') $v = preg_replace('/[^0-9A-Za-z .-]/', '', $v);
        if (!$add && (string) ($cur[$h] ?? '') === $v) continue;
        $args[$k] = $v; $cols[$h] = $v;
    }
    if (isset($in['vcn'])) {
        $v = !empty($in['vcn']) && $in['vcn'] !== '0' && $in['vcn'] !== 'false';
        if ($add || (strtoupper((string) ($cur['Tiền thuộc VCN?'] ?? '')) === 'TRUE') !== $v) { $args['vcn'] = $v; $cols['Tiền thuộc VCN?'] = $v ? 'TRUE' : 'FALSE'; }
    }
    if (!$cols) throw new RuntimeException('Chưa có gì thay đổi');
    $args['note'] = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    $patch = $add ? ['op' => 'add', 'list' => 'fin.acc', 'key' => 'Mã tài khoản', 'id' => $code, 'row' => $cols, 'end' => 1]
                  : ['op' => 'set', 'list' => 'fin.acc', 'key' => 'Mã tài khoản', 'id' => $code, 'cols' => $cols];
    ob_push('taichinh', $args, [$patch], $by);
    return ['code' => $code, 'queued' => true];
}

/* ---------- Phiếu thu, phiếu chi (số phiếu do web cấp, lưu data/vouchers.json) ---------- */

/** Số phiếu theo năm: PT-2026-0001, PC-2026-0001. Cấp một lần cho mỗi khoản, in lại vẫn giữ số. */
function qf_voucher_save(string $kind, string $year, string $key, array $v): array
{
    $f = DATA . '/vouchers.lock';
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $h = fopen($f, 'c'); flock($h, LOCK_EX);
    try {
        $d = jload('vouchers', ['seq' => [], 'list' => []]);
        $old = $d['list'][$key] ?? null;
        if ($old) { $v['no'] = $old['no']; $v['at'] = $old['at']; }
        else {
            $sk = $kind . $year;
            $d['seq'][$sk] = ($d['seq'][$sk] ?? 0) + 1;
            $v['no'] = $kind . '-' . $year . '-' . str_pad((string) $d['seq'][$sk], 4, '0', STR_PAD_LEFT);
            $v['at'] = ob_stamp();
        }
        $d['list'][$key] = $v;
        jsave('vouchers', $d);
        return $v;
    } finally { flock($h, LOCK_UN); fclose($h); }
}

function qf_vtext(array $in, string $k, int $n, bool $need = false, string $msg = ''): string
{
    $t = mb_substr(trim((string) ($in[$k] ?? '')), 0, $n);
    if ($need && $t === '') throw new RuntimeException($msg);
    return $t;
}

/** Lập phiếu cho một khoản đã có (sổ 06, Nhập nhanh, phiếu đề nghị đã trả). Chỉ lưu trên web, không đổi Sheets. */
function qf_voucher_issue(array $in, string $by): array
{
    $src = (string) ($in['src'] ?? '');
    $map = ['ledger' => ['ledger', 'Mã dòng tiền'], 'quick' => ['quick', 'Mã nhập']];
    $code = (string) ($in['code'] ?? '');
    if ($src === 'req') {
        $cur = null;
        foreach ((sheet_data(false)['requests'] ?? []) as $r) if ((string) ($r['Mã yêu cầu'] ?? '') === $code) $cur = ['Thu / Chi' => 'Chi', 'Số tiền' => $r['Số tiền đề nghị'] ?? '', 'Ngày' => $r['Ngày thanh toán'] ?? ($r['Ngày yêu cầu'] ?? '')];
    } elseif (isset($map[$src])) {
        $cur = qf_find($map[$src][0], $map[$src][1], $code);
        if ($cur && $src === 'quick') $cur['Ngày'] = $cur['Ngày giao dịch'] ?? '';
    } else throw new RuntimeException('Nguồn không hợp lệ');
    if (!$cur) throw new RuntimeException('Không tìm thấy khoản ' . $code);
    $kind = ($cur['Thu / Chi'] ?? '') === 'Thu' ? 'PT' : 'PC';
    $year = preg_match('/(\d{4})/', (string) ($cur['Ngày'] ?? ''), $m) ? $m[1] : ob_now()->format('Y');
    $v = ['kind' => $kind, 'src' => $src, 'code' => $code, 'person' => qf_vtext($in, 'person', 120, true, 'Ghi họ tên người ' . ($kind === 'PT' ? 'nộp' : 'nhận') . ' tiền'),
        'addr' => qf_vtext($in, 'addr', 160), 'reason' => qf_vtext($in, 'reason', 300, true, 'Ghi lý do'), 'attach' => qf_vtext($in, 'attach', 100), 'by' => $by];
    return qf_voucher_save($kind, $year, $src . '|' . $code, $v);
}

/** Lập phiếu mới: ghi một khoản vào Nhập nhanh (chờ đối soát, Tài chính chuyển sang sổ 06) và cấp số phiếu. */
function qf_voucher_new(array $in, string $by): array
{
    $kind = ($in['kind'] ?? '') === 'PT' ? 'PT' : (($in['kind'] ?? '') === 'PC' ? 'PC' : '');
    if (!$kind) throw new RuntimeException('Chọn phiếu thu hay phiếu chi');
    $amount = qf_int($in['amount'] ?? '');
    if ($amount <= 0) throw new RuntimeException('Ghi số tiền');
    $date = qf_date($in['date'] ?? '') ?: ob_now()->format('d/m/Y');
    $person = qf_vtext($in, 'person', 120, true, 'Ghi họ tên người ' . ($kind === 'PT' ? 'nộp' : 'nhận') . ' tiền');
    $reason = qf_vtext($in, 'reason', 300, true, 'Ghi lý do');
    $proj = qf_proj($in['proj'] ?? '');
    $cat = qf_vtext($in, 'cat', 60);
    $acc = qf_vtext($in, 'acc', 60);
    $debt = qf_vtext($in, 'debt', 60);
    if ($debt !== '' && !preg_match('/^[\w.-]{3,60}$/u', $debt)) throw new RuntimeException('Mã khoản nợ không đúng');
    $code = ob_time_code('NN-', 'ymd-His', 'quick', 'Mã nhập');
    $content = $reason . ' · ' . ($kind === 'PT' ? 'Người nộp: ' : 'Người nhận: ') . $person . ($debt ? ' · Mã khoản nợ: ' . $debt : '');
    $v = qf_voucher_save($kind, substr($date, -4), 'quick|' . $code, ['kind' => $kind, 'src' => 'quick', 'code' => $code, 'person' => $person,
        'addr' => qf_vtext($in, 'addr', 160), 'reason' => $reason, 'attach' => qf_vtext($in, 'attach', 100), 'debt' => $debt, 'by' => $by,
        'proj' => $proj, 'amount' => $amount, 'date' => $date]);
    $content .= ' · ' . $v['no'];
    $row = ['Mã nhập' => $code, 'Thời điểm nhập' => ob_stamp(), 'Ngày giao dịch' => $date, 'Thu / Chi' => $kind === 'PT' ? 'Thu' : 'Chi',
        'Số tiền' => qf_money($amount), 'Nội dung' => $content, 'Mã dự án' => $proj, 'Danh mục' => $cat, 'Hình thức / tài khoản' => $acc, 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát'];
    ob_push('thuchi', ['action' => 'quickEntry', 'code' => $code, 'type' => $row['Thu / Chi'], 'amount' => (string) $amount, 'content' => $content,
        'project' => $proj, 'cat' => $cat, 'method' => $acc, 'date' => $date, 'by' => $by],
        [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row, 'end' => 1],
         ['op' => 'add', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
    return $v + ['queued' => true];
}

/* ---------- Thuế: cài đặt (đơn vị nộp thuế, tỷ lệ, nhóm ngành từng cấu phần), chỉ chị sửa ---------- */

function qf_tax_save(array $in): array
{
    $cur = jload('tax', []);
    $t = fn($k, $n) => mb_substr(trim((string) ($in[$k] ?? ($cur[$k] ?? ''))), 0, $n);
    $out = ['name' => $t('name', 120), 'owner' => $t('owner', 80), 'mst' => $t('mst', 20), 'addr' => $t('addr', 200), 'method' => in_array($in['method'] ?? '', ['rate', 'income'], true) ? $in['method'] : ($cur['method'] ?? 'rate')];
    $accs = $in['accs'] ?? ($cur['accs'] ?? null);
    $out['accs'] = is_array($accs) ? array_values(array_filter(array_map(fn($a) => preg_replace('/[^A-Z0-9_]/', '', (string) $a), $accs))) : null;
    $rates = [];
    foreach ((array) ($in['rates'] ?? ($cur['rates'] ?? [])) as $g => $r) {
        if (!preg_match('/^[a-z]{2,8}$/', (string) $g)) continue;
        $rates[$g] = ['vat' => max(0, min(20, (float) ($r['vat'] ?? 0))), 'pit' => max(0, min(20, (float) ($r['pit'] ?? 0)))];
    }
    $out['rates'] = $rates ?: new stdClass();
    $cats = [];
    foreach ((array) ($in['cats'] ?? ($cur['cats'] ?? [])) as $c => $g) if (preg_match('/^[a-z]{2,8}$/', (string) $g)) $cats[mb_substr((string) $c, 0, 60)] = $g;
    $out['cats'] = $cats ?: new stdClass();
    $rows = (array) ($cur['rows'] ?? []);
    foreach ((array) ($in['rowSet'] ?? []) as $k => $g) { $k = mb_substr((string) $k, 0, 80); if ($g === '' || $g === null) unset($rows[$k]); elseif (preg_match('/^[a-z]{2,8}$/', (string) $g)) $rows[$k] = $g; }
    $out['rows'] = $rows ?: new stdClass();
    jsave('tax', $out);
    return $out;
}

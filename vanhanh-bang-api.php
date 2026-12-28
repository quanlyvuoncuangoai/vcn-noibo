<?php
declare(strict_types=1);
/**
 * Phòng Vận hành (chị chốt 18/12): bộ phận Làm vườn + Hoạt náo viên.
 * Lưu trên máy chủ web trước (nhân viên thấy ngay):
 *  - data/vhb_YYYY-MM-DD.json: việc hằng ngày đã tích, kiểm khu, xếp người vào khu, HNV kết ca từng đoàn, Làm vườn cuối ngày, khoá ca.
 *  - data/vhb_glob.json: chiến dịch (cần bao nhiêu người), báo cáo kết ca gửi chị.
 * Nhân sự chỉ có tên (HNV từ kho hoạt náo viên của khung chốt đoàn, Làm vườn từ bảng bộ phận). Không lương, không hồ sơ.
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/outbox.php';
require_once __DIR__ . '/app/chotdoan.php';
require_once __DIR__ . '/app/lichtv.php';
require_once __DIR__ . '/app/dangkyca.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');

function vb_out(array $v, int $code = 200): never { http_response_code($code); echo json_encode($v, JSON_UNESCAPED_UNICODE); exit; }
function vb_fail(string $m, int $code = 400): never { vb_out(['ok' => false, 'error' => $m], $code); }
function vb_txt($v, int $n): string { return mb_substr(trim((string) $v), 0, $n); }
function vb_day(string $date): array
{
    $d = jload('vhb_' . $date, []);
    foreach (['daily', 'khu', 'slot', 'hend', 'gend'] as $k) if (!isset($d[$k]) || !is_array($d[$k])) $d[$k] = [];
    $d['closed'] = $d['closed'] ?? null;
    return $d;
}
// Order nhân công (chị dặn 19/12): Vận hành đặt cần bao nhiêu người, vai trò gì, ngày nào, cho đoàn nào; xếp tên vào là tự vào ô vai trò của ngày đó
function vb_orders(array $g): array
{
    $from = date('Y-m-d', strtotime('-2 day'));
    $L = array_values(array_filter($g['orders'] ?? [], fn($o) => ($o['date'] ?? '') >= $from));
    foreach ($L as &$o) foreach ($o['reg'] ?? [] as $i => $r) unset($o['reg'][$i]['t']); // mã máy của bạn đăng ký không ra ngoài
    unset($o);
    usort($L, fn($a, $b) => strcmp(($a['date'] ?? '') . ($a['from'] ?? ''), ($b['date'] ?? '') . ($b['from'] ?? '')));
    return $L;
}
function vb_view(array $d): array
{
    foreach (['daily', 'khu', 'slot', 'hend', 'gend'] as $k) if (!$d[$k]) $d[$k] = new stdClass();
    return $d;
}

$u = current_user();
if (!$u) vb_fail('Cần đăng nhập', 401);
// Kho (Supply) dùng chung: Quầy có quyền kho cũng nhập, xuất, huỷ, kiểm như Vận hành (chị dặn 19/12)
$khoOnly = !can($u, 'phong_vanhanh');
if ($khoOnly && !can($u, 'quay_kho')) vb_fail('Bạn chưa có quyền vào Phòng Vận hành', 403);
$chi = ($u['role'] ?? '') === 'chi';
$by = giver_name($u);
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) vb_fail('Phiên đã cũ, tải lại trang', 403);
$b = $post ? (json_decode((string) file_get_contents('php://input'), true) ?: []) : $_GET;
$a = (string) ($b['a'] ?? 'day');
$date = (string) ($b['date'] ?? '');
if ($khoOnly && !in_array($a, ['supply', 'kho', 'item', 'itemDel'], true)) vb_fail('Bạn chỉ có quyền kho', 403);
if (!in_array($a, ['supply', 'kho', 'item', 'itemDel', 'kkNew', 'kkDel', 'kkRot'], true) && (!preg_match('/^20\d\d-\d\d-\d\d$/D', $date) || date('Y-m-d', strtotime($date) ?: 0) !== $date)) vb_fail('Ngày không hợp lệ');

$glob = fn() => jload('vhb_glob', []) + ['camps' => [], 'reports' => []];
// Mọi hoạt náo viên (web + People OS), kể cả bạn đã nghỉ để Vận hành sửa, dùng lại
$hnv = fn() => array_values(array_map(fn($x) => ['id' => (string) ($x['id'] ?? ''), 'name' => (string) ($x['name'] ?? ''), 'skill' => (string) ($x['skill'] ?? ''),
    'phone' => (string) ($x['phone'] ?? ''), 'active' => ($x['active'] ?? true) !== false, 'src' => (string) ($x['src'] ?? 'web'), 'telOk' => cd_tel_ok((string) ($x['phone'] ?? ''))],
    array_filter(cd_hnv_all(), fn($x) => !empty($x['name']))));
// Mọi nhân sự vườn (Vận hành điều phối): chỉ tên và bộ phận
$staff = function () {
    require_once __DIR__ . '/app/nhansu.php';
    $o = []; $ns = jload('nhansu-cache', [])['d']['staff'] ?? [];
    foreach (users() as $u) {
        if (empty($u['active']) || ($u['role'] ?? '') === 'chi' || empty($u['name'])) continue;
        $o[] = ['name' => (string) $u['name'], 'depts' => depts_of($u), 'off' => (string) (ns_me($u, $ns)['Ngày nghỉ cố định'] ?? '')];
    }
    return $o;
};
// Lịch nghỉ quanh ngày đang xem (chỉ tên, ngày, tình trạng) để điều phối
$leaves = function (string $date) {
    // Cả tháng đang xem (lịch nhân sự), cộng vài ngày hai đầu
    $t0 = min(strtotime($date . ' -7 day'), strtotime(substr($date, 0, 7) . '-01 -6 day')); $t1 = max(strtotime($date . ' +8 day'), strtotime(date('Y-m-t', strtotime($date)) . ' +6 day')); $o = [];
    $p = function ($v) { if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', (string) $v, $m)) return mktime(0, 0, 0, (int) $m[2], (int) $m[1], (int) $m[3]); $t = strtotime((string) $v); return $t ?: 0; };
    foreach ((sheet_data(false)['leaves'] ?? []) as $l) {
        $f = $p($l['Từ ngày'] ?? ''); $t = $p($l['Đến ngày'] ?? '') ?: $f;
        if (!$f || $t < $t0 || $f > $t1 || preg_match('/không duyệt|huỷ|hủy/iu', (string) ($l['Trạng thái'] ?? ''))) continue;
        $o[] = ['name' => (string) ($l['Người nghỉ'] ?? ''), 'from' => date('Y-m-d', $f), 'to' => date('Y-m-d', $t), 'st' => (string) ($l['Trạng thái'] ?? '')];
    }
    return $o;
};
$reply = function (array $d) use ($glob, $hnv, $staff, $leaves, $date) {
    $g = $glob();
    vb_out(['ok' => true, 'day' => vb_view($d), 'camps' => $g['camps'], 'reports' => array_slice(array_reverse($g['reports']), 0, 60),
        'doneLog' => array_slice(array_reverse($g['doneLog'] ?? []), 0, 60), 'orders' => vb_orders($g), 'tpl' => ($g['tpl'] ?? []) ?: new stdClass(), 'hnv' => $hnv(), 'hnvLog' => cd_hnv_log(), 'staff' => $staff(), 'month' => cd_staff_month(substr($date, 0, 7)) ?: new stdClass(), 'leaves' => $leaves($date)]);
};
$supply = function () use ($chi, $khoOnly) {
    require_once __DIR__ . '/app/pos.php';
    require_once __DIR__ . '/app/supply.php';
    try { $bm = pos_bom(); } catch (Throwable $e) { $bm = ['bom' => [], 'mats' => [], 'err' => $e->getMessage()]; }
    require_once __DIR__ . '/app/viec.php';
    try { kk_weekly(); } catch (Throwable $e) { /* phiếu tuần là phụ */ }
    $st = pos_stock(); $k = jload('kho_items', []);
    // Mã gộp (đường) tính chung; món không phải hàng tồn chỉ để tên, không báo thiếu
    foreach ((array) ($bm['bom'] ?? []) as $c => $L) foreach ($L as $i => $l) if (isset(KHO_GOP[$l['m']])) $bm['bom'][$c][$i]['m'] = KHO_GOP[$l['m']];
    $skip = []; foreach ((array) ($bm['mats'] ?? []) as $id => $m) if (kho_skip((string) $id, $m) && !isset(KHO_GOP[$id])) $skip[$id] = ['name' => (string) $m['name'], 'u' => (string) ($m['u'] ?? '')];
    $names = [];
    foreach (pos_products() as $code => $p) if (isset(((array) ($bm['bom'] ?? []))[$code])) $names[$code] = $p['name'];
    // Hoạt động đoàn lấy từ tab Định mức: tên theo Định mức nếu 01_Master không có mã đó
    foreach ((array) ($bm['pn'] ?? []) as $code => $n) if (!isset($names[$code]) && isset(((array) ($bm['bom'] ?? []))[$code])) $names[$code] = $n;
    vb_out(['ok' => true, 'bom' => $bm['bom'] ?: new stdClass(), 'mats' => pos_items() ?: new stdClass(), 'names' => $names ?: new stdClass(),
        'types' => KHO_TYPES, 'cats' => KHO_CATS, 'khu' => KHO_KHU, 'chung' => KHO_CHUNG, 'skip' => $skip ?: new stdClass(), 'kk' => ['boss' => !$khoOnly] + kk_view(),
        'qty' => $st['qty'] ?: new stdClass(), 'min' => $st['min'] ?: new stdClass(), 'log' => array_slice(array_reverse($st['log']), 0, 400),
        'alerts' => array_slice(array_reverse($k['alerts'] ?? []), 0, 40), 'last' => $st['last'] ?? '', 'err' => $bm['err'] ?? '', 'sync' => sup_status()]);
};

if (!$post) {
    if ($a === 'supply') $supply();
    $reply(vb_day($date));
}

// Phiếu nhập kho, xuất kho, kiểm kho, mức tối thiểu: dùng chung kho với Quầy và Phòng Sản phẩm (data/pos_stock.json)
if ($a === 'kho') {
    require_once __DIR__ . '/app/pos.php';
    $k = (string) ($b['kind'] ?? '');
    if (!in_array($k, ['in', 'out', 'check', 'huy', 'min'], true)) vb_fail('Chọn nhập, xuất, huỷ hay kiểm kho');
    $src = ($b['src'] ?? '') === 'quay' || $khoOnly ? 'quay' : 'vh';
    try { pos_stock_act($k, ['lines' => (array) ($b['lines'] ?? []), 'note' => (string) ($b['note'] ?? ''), 'sup' => (string) ($b['sup'] ?? ''), 'cost' => (string) ($b['cost'] ?? '')], ($src === 'quay' ? 'Quầy · ' : 'Vận hành · ') . $by, $src); }
    catch (RuntimeException $e) { vb_fail($e->getMessage(), 409); }
    // Nhập hàng đã trả tiền: ghi một dòng chi vào Nhập nhanh để Tài chính đối soát (giống Quầy)
    $cost = (int) preg_replace('/\D/', '', (string) ($b['cost'] ?? '0'));
    if ($k === 'in' && !empty($b['paid']) && $cost > 0 && ob_on('thuchi')) {
        $n = ob_now(); $code = 'NN-' . $n->format('ymd-His') . ($src === 'quay' ? '-KHO' : '-VH'); $dmy = $n->format('d/m/Y');
        $txt = ($src === 'quay' ? 'Quầy nhập kho' : 'Vận hành nhập kho') . (!empty($b['sup']) ? ' · ' . mb_substr((string) $b['sup'], 0, 60) : '') . (!empty($b['note']) ? ' · ' . mb_substr((string) $b['note'], 0, 80) : '');
        $row = ['Thời điểm nhập' => $n->format('d/m/Y H:i'), 'Ngày giao dịch' => $dmy, 'Thu / Chi' => 'Chi', 'Số tiền' => (string) $cost, 'Nội dung' => $txt, 'Mã dự án' => '', 'Danh mục' => 'Nguyên vật liệu', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát'];
        ob_push('thuchi', ['action' => 'quickEntry', 'code' => $code, 'type' => 'Chi', 'amount' => (string) $cost, 'content' => $txt, 'project' => '', 'cat' => 'Nguyên vật liệu', 'method' => (string) ($b['method'] ?? 'Tiền mặt'), 'date' => $dmy, 'by' => $by, 'raw' => $txt],
            [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row], ['op' => 'add', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row]], $by);
    }
    $supply();
}
// Phiếu kiểm kho: tạo, huỷ, lịch xoay mỗi tuần một khu (chị dặn 23/12)
if (in_array($a, ['kkNew', 'kkDel', 'kkRot'], true)) {
    require_once __DIR__ . '/app/pos.php';
    require_once __DIR__ . '/app/viec.php';
    try {
        if ($a === 'kkNew') kk_new((string) ($b['khu'] ?? ''), (string) ($b['who'] ?? ''), (string) ($b['due'] ?? ''), $by);
        elseif ($a === 'kkDel') kk_cancel((string) ($b['id'] ?? ''), $by);
        else kk_rot_save($b);
    } catch (RuntimeException $e) { vb_fail($e->getMessage(), 409); }
    $supply();
}
if ($a === 'itemDel') {
    require_once __DIR__ . '/app/pos.php';
    try { pos_item_del((string) ($b['id'] ?? ''), 'Vận hành · ' . $by); }
    catch (RuntimeException $e) { vb_fail($e->getMessage(), 409); }
    $supply();
}
// Thêm hàng mới vào kho hoặc sửa nhóm, giá, nhà cung cấp (giá đổi thì báo chị)
if ($a === 'item') {
    require_once __DIR__ . '/app/pos.php';
    try { [$id, $alert] = pos_item_save((array) ($b['item'] ?? []), 'Vận hành · ' . $by); }
    catch (RuntimeException $e) { vb_fail($e->getMessage(), 409); }
    if ($alert) pos_price_notify([$alert], 'Vận hành · ' . $by);
    $supply();
}

$now = fn() => ob_now()->format('H:i d/m');
try {
    $res = ob_locked(function () use ($a, $b, $date, $by, $chi, $now, $glob) {
        $d = vb_day($date);
        $stamp = ['by' => $by, 'at' => $now()];
        $closedErr = fn() => $d['closed'] ? throw new RuntimeException('Ngày này đã khoá ca, không sửa được nữa') : null;
        switch ($a) {
            case 'tick': // việc hằng ngày, Làm vườn cuối ngày
                $closedErr();
                $k = vb_txt($b['k'] ?? '', 160); $list = ($b['list'] ?? '') === 'gend' ? 'gend' : 'daily';
                if ($k === '') throw new RuntimeException('Thiếu việc');
                if (!empty($b['done'])) $d[$list][$k] = $stamp; else { unset($d[$list][$k]); if ($list === 'daily') unset($d['done']); }
                break;
            case 'khu':
                $z = vb_txt($b['z'] ?? '', 80); $s = vb_txt($b['st'] ?? '', 20);
                if ($z === '' || !in_array($s, ['Ổn', 'Cần xử lý', 'Đóng'], true)) throw new RuntimeException('Chọn khu và tình trạng');
                $d['khu'][$z] = ['st' => $s, 'note' => vb_txt($b['note'] ?? '', 200)] + $stamp;
                break;
            case 'slot': // xếp người vào khu / trạm trong ngày
                $closedErr();
                $z = vb_txt($b['z'] ?? '', 80); $n = vb_txt($b['n'] ?? '', 80);
                if ($z === '' || $n === '') throw new RuntimeException('Chọn người và khu');
                foreach ($d['slot'] as $zz => $L) $d['slot'][$zz] = array_values(array_filter($L, fn($x) => $x !== $n));
                if (!empty($b['add'])) $d['slot'][$z][] = $n;
                $d['slot'] = array_filter($d['slot']);
                break;
            case 'hend': // HNV kết ca từng đoàn
                $closedErr();
                $c = vb_txt($b['code'] ?? '', 80);
                $in = (int) ($b['kin'] ?? -1); $outN = (int) ($b['kout'] ?? -1);
                if ($c === '') throw new RuntimeException('Thiếu mã đoàn');
                if ($in < 0 || $outN < 0) throw new RuntimeException('Đếm số trẻ lúc đến và lúc về');
                if ($in !== $outN && mb_strlen(trim((string) ($b['note'] ?? ''))) < 5) throw new RuntimeException('Số trẻ lúc về khác lúc đến: ghi rõ lý do (bé về sớm với phụ huynh…)');
                foreach (['tram', 'dungcu', 'bangiao'] as $f) if (empty($b[$f])) throw new RuntimeException('Tích đủ: đủ trạm, trả dụng cụ, bàn giao trẻ cho cô');
                $d['hend'][$c] = ['kin' => $in, 'kout' => $outN, 'hnv' => vb_txt($b['hnv'] ?? '', 200), 'note' => vb_txt($b['note'] ?? '', 500)] + $stamp;
                break;
            case 'close':
                $closedErr();
                $note = vb_txt($b['note'] ?? '', 1000);
                $rep = ['date' => $date, 'guests' => max(0, (int) ($b['guests'] ?? 0)), 'note' => $note, 'daily' => vb_txt($b['daily'] ?? '', 20),
                    'hend' => array_map(fn($x) => $x['kin'] . '/' . $x['kout'] . ' trẻ' . ($x['note'] ? ' · ' . $x['note'] : ''), $d['hend']),
                    'khu' => array_map(fn($x) => $x['st'] . ($x['note'] ? ' · ' . $x['note'] : ''), array_filter($d['khu'], fn($x) => $x['st'] !== 'Ổn'))] + $stamp;
                $d['closed'] = $rep;
                $g = $glob(); $g['reports'] = array_values(array_filter($g['reports'], fn($r) => ($r['date'] ?? '') !== $date));
                $g['reports'][] = $rep; $g['reports'] = array_slice($g['reports'], -400); jsave('vhb_glob', $g);
                break;
            case 'khurep': // báo cáo công việc các khu trong ngày (chị dặn 18/12)
                $d['khuRep'] = ['n' => vb_txt($b['n'] ?? '', 20), 'text' => vb_txt($b['text'] ?? '', 3000)] + $stamp;
                $g = $glob(); $g['khuLog'] = array_values(array_filter($g['khuLog'] ?? [], fn($r) => ($r['date'] ?? '') !== $date));
                $g['khuLog'][] = ['date' => $date] + $d['khuRep']; $g['khuLog'] = array_slice($g['khuLog'], -400); jsave('vhb_glob', $g);
                break;
            case 'done': // trưởng Vận hành báo hoàn thành việc hằng ngày
                $closedErr();
                $d['done'] = ['n' => vb_txt($b['n'] ?? '', 20)] + $stamp;
                $g = $glob(); $g['doneLog'] = array_values(array_filter($g['doneLog'] ?? [], fn($r) => ($r['date'] ?? '') !== $date));
                $g['doneLog'][] = ['date' => $date] + $d['done']; $g['doneLog'] = array_slice($g['doneLog'], -400); jsave('vhb_glob', $g);
                break;
            case 'reopen':
                if (!$chi) throw new RuntimeException('Chỉ chị mở lại ca đã khoá');
                $d['closed'] = null;
                break;
            case 'lord': // đặt order nhân công cho ngày đang xem
                $role = vb_txt($b['role'] ?? '', 60); $qty = max(1, min(50, (int) ($b['qty'] ?? 0)));
                if ($role === '') throw new RuntimeException('Chọn vai trò cần người');
                $f = lns_form($b, $role);
                if ($f['open'] && $date < ob_now()->format('Y-m-d')) throw new RuntimeException('Ngày này đã qua, chọn ngày từ hôm nay');
                $g = $glob(); $g['orders'] = $g['orders'] ?? [];
                $pre = 'LO-' . date('ymd', strtotime($date)) . '-'; $n = 0;
                foreach ($g['orders'] as $o) if (str_starts_with((string) ($o['id'] ?? ''), $pre)) $n = max($n, (int) substr((string) $o['id'], strlen($pre)));
                $g['orders'][] = ['id' => $pre . sprintf('%02d', $n + 1), 'date' => $date, 'role' => $role, 'qty' => $qty,
                    'doan' => vb_txt($b['doan'] ?? '', 120), 'note' => vb_txt($b['note'] ?? '', 300),
                    'by' => $by, 'at' => $now(), 'st' => 'Chờ người', 'names' => [], 'reg' => []] + $f;
                if ($f['open']) lns_tpl($g, $role, $f); // ca sau cùng loại tự điền sẵn
                $g['orders'] = array_slice($g['orders'], -400); jsave('vhb_glob', $g);
                return $d;
            case 'lordEdit': // sửa ca: giờ, lương, quyền lợi, yêu cầu, link train, số người, mở hoặc khoá đăng ký
            case 'lordLock':
            case 'lordReg': // bạn đăng ký qua lichnhansu: nhận (bạn mới đã gọi xác nhận) hoặc bỏ
                $g = $glob(); $at = null;
                foreach ($g['orders'] ?? [] as $i => $o) if (($o['id'] ?? '') === (string) ($b['id'] ?? '')) $at = $i;
                if ($at === null || ($g['orders'][$at]['st'] ?? '') === 'Huỷ') throw new RuntimeException('Không thấy ca này');
                $o = $g['orders'][$at];
                if ($o['date'] !== $date) throw new RuntimeException('Mở đúng ngày của ca rồi sửa');
                if ($a === 'lordLock') { $o['lock'] = !empty($b['lock']); $g['orders'][$at] = $o; }
                elseif ($a === 'lordEdit') {
                    $f = lns_form($b, (string) $o['role']); $q = max(1, min(50, (int) ($b['qty'] ?? $o['qty'])));
                    if ($q < lns_taken($o)) throw new RuntimeException('Ca đang có ' . lns_taken($o) . ' bạn, bỏ bớt người trước khi giảm số');
                    $moved = $f['from'] !== ($o['from'] ?? '') || $f['to'] !== ($o['to'] ?? '');
                    $o = $f + ['qty' => $q, 'doan' => vb_txt($b['doan'] ?? '', 120), 'note' => vb_txt($b['note'] ?? '', 300)] + $o;
                    if ($moved) foreach ($o['names'] ?? [] as $x) ltv_later($o, (string) $x, 'Đã xếp', $by);
                    lns_settle($o, $by, $d, $date);
                    if ($f['open']) lns_tpl($g, (string) $o['role'], $f);
                    $g['orders'][$at] = $o;
                } else {
                    $ph = norm_phone((string) ($b['p'] ?? ''));
                    if (!in_array($ph, array_column($o['reg'] ?? [], 'p'), true)) throw new RuntimeException('Bạn này không còn trong ca');
                    if (($b['do'] ?? '') === 'nhan') lns_confirm($g, $ph, $by, $d, $date);
                    else { lns_drop($o, $ph, $by, $d, $date); $g['orders'][$at] = $o; }
                }
                jsave('vhb_glob', $g);
                break;
            case 'lordSet': // xếp / bỏ tên trong order, huỷ order
                $g = $glob(); $hit = false;
                foreach ($g['orders'] ?? [] as $i => $o) {
                    if (($o['id'] ?? '') !== (string) ($b['id'] ?? '')) continue;
                    $hit = true;
                    if (($o['date'] ?? '') !== $date) throw new RuntimeException('Mở đúng ngày của order rồi xếp người');
                    if (!empty($b['cancel'])) { $o['st'] = 'Huỷ'; $o['cby'] = $by; foreach ($o['names'] ?? [] as $x) ltv_later($o, (string) $x, 'Huỷ', $by); }
                    else {
                        $closedErr();
                        $nm = vb_txt($b['n'] ?? '', 80); if ($nm === '') throw new RuntimeException('Ghi tên người');
                        $o['names'] = array_values(array_filter($o['names'] ?? [], fn($x) => $x !== $nm));
                        foreach ($d['slot'] as $zz => $L) if ($zz === $o['role']) $d['slot'][$zz] = array_values(array_filter($L, fn($x) => $x !== $nm));
                        if (!empty($b['add'])) {
                            if (lns_taken($o) >= (int) $o['qty']) throw new RuntimeException(lns_taken($o) > count($o['names']) ? 'Ca đã đủ, có bạn mới đang giữ chỗ. Bấm Nhận hoặc Bỏ bạn đó trước' : 'Order đã đủ người');
                            $o['names'][] = $nm;
                            foreach ($d['slot'] as $zz => $L) $d['slot'][$zz] = array_values(array_filter($L, fn($x) => $x !== $nm));
                            $d['slot'][$o['role']][] = $nm;
                        }
                        $d['slot'] = array_filter($d['slot']);
                        ltv_later($o, $nm, !empty($b['add']) ? 'Đã xếp' : 'Đã bỏ', $by); // People OS › Lịch thời vụ
                        lns_settle($o, $by, $d, $date); // gỡ tên thì gỡ luôn đăng ký, bạn chờ đầu tiên tự lên
                    }
                    $g['orders'][$i] = $o;
                }
                if (!$hit) throw new RuntimeException('Không thấy order');
                jsave('vhb_glob', $g);
                break;
            case 'camp': // chiến dịch cần bao nhiêu người
                $L = [];
                foreach (array_slice((array) ($b['camps'] ?? []), 0, 30) as $c) {
                    $name = vb_txt($c['name'] ?? '', 120); if ($name === '') continue;
                    $L[] = ['name' => $name, 'from' => vb_txt($c['from'] ?? '', 10), 'to' => vb_txt($c['to'] ?? '', 10), 'hnv' => max(0, (int) ($c['hnv'] ?? 0)), 'vuon' => max(0, (int) ($c['vuon'] ?? 0))];
                }
                $g = $glob(); $g['camps'] = $L; jsave('vhb_glob', $g);
                return $d;
            default:
                throw new RuntimeException('Thao tác chưa đúng');
        }
        jsave('vhb_' . $date, $d);
        return $d;
    });
} catch (RuntimeException $e) { vb_fail($e->getMessage(), 409); }
lns_tpl_flush($by); // miêu tả, thưởng, hỗ trợ từng vị trí → People OS › Mô tả ca theo vị trí
ltv_flush(); // ca vừa xếp/bỏ/huỷ → People OS › Lịch thời vụ
$reply($res);

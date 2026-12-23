<?php
declare(strict_types=1);
// Quầy bán hàng (thay KiotViet): thực đơn, hoá đơn, huỷ có lý do, chốt quầy cuối ngày. Lưu trên web trước, Sheets nhận khi chốt ngày.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/taichinh.php';
require __DIR__ . '/app/pos.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function pos_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    if (function_exists('refresh_after_reply')) refresh_after_reply();
    exit;
}

$u = current_user();
if (!$u) pos_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
$chi = ($u['role'] ?? '') === 'chi';
if (!can($u, 'quay_ban') && !can($u, 'taichinh')) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
try { pos_wipe_2112(giver_name($u)); } catch (Throwable $e) { /* thử lại lần sau */ }
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) pos_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$by = giver_name($u);
$may = ['kho' => $chi || can($u, 'quay_kho'), 'bc' => $chi || can($u, 'taichinh') || can($u, 'quay_chot'), 'ban' => can($u, 'quay_ban'), 'huy' => can($u, 'quay_huy'), 'chot' => can($u, 'quay_chot'), 'menu' => $chi, 'chi' => $chi];
// 19/12 chị dặn: thực đơn và giá chỉ chị xem, sửa. Kiểm quầy đầu ngày: người bán hoặc giữ kho.
$may['kiem'] = $chi || $may['ban'] || $may['kho'];

/** Một đơn vé web cho quầy. Cọc chỉ trừ khi đã trả thật (Thanh toán "Đã…" hoặc vườn xác nhận ảnh cọc), không trừ số cọc yêu cầu. */
function pos_wk(array $w): array
{
    $d = (string) ($w['Ngày đến'] ?? '');
    if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $d, $m)) $d = sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
    $money = fn($k) => (int) preg_replace('/\D/', '', (string) ($w[$k] ?? '0'));
    $paid = $money('Đã trả');
    if (!$paid && (preg_match('/^đã/iu', (string) ($w['Thanh toán'] ?? '')) || ($w['_coc'] ?? '') === 'ok')) $paid = max($money('Cọc'), (int) ($w['_cocAmt'] ?? 0));
    return ['code' => (string) ($w['Mã đặt chỗ'] ?? ''), 'name' => (string) ($w['Họ tên'] ?? ''), 'phone' => preg_replace('/\D/', '', (string) ($w['SĐT'] ?? '')), 'day' => substr($d, 0, 10), 'pkg' => (string) ($w['Gói'] ?? ''), 'items' => (string) ($w['Món đặt trước'] ?? ''),
        'paid' => $paid, 'pay' => (string) ($w['Thanh toán'] ?? ''), 'total' => $money('Tổng'), 'coc' => (string) ($w['_coc'] ?? ''), 'kind' => 'le',
        'n' => (int) ($w['Người lớn'] ?? 0) + (int) ($w['Bé 3-12'] ?? 0) + (int) ($w['Bé dưới 3'] ?? 0), 'kid' => (int) ($w['Bé 3-12'] ?? 0), 'baby' => (int) ($w['Bé dưới 3'] ?? 0), 'in' => (string) ($w['Check-in lúc'] ?? ''), 'huy' => (bool) preg_match('/huỷ|hủy/iu', (string) ($w['Trạng thái'] ?? ''))];
}
/** Khách đặt vé web đến hôm nay: để quầy gắn hoá đơn với đơn đặt, trừ tiền khách đã trả trước. */
function pos_walkins(string $day): array
{
    $out = [];
    foreach ((sheet_data(false)['walkins'] ?? []) as $w) { $x = pos_wk($w); if ($x['day'] === $day && !$x['huy']) $out[] = $x; }
    return $out;
}
/** Đoàn trường đến hôm nay (Booking Calendar): quầy gắn hoá đơn bán thêm cho đoàn (cô, phụ huynh mua nước, quà). */
function pos_groups(string $day): array
{
    $out = [];
    foreach ((sheet_data(false)['bookings'] ?? []) as $b) {
        $d = (string) ($b['Ngày trải nghiệm'] ?? '');
        if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $d, $m)) $d = sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
        if (substr($d, 0, 10) !== $day || preg_match('/huỷ|hủy|mất/iu', ($b['Giai đoạn'] ?? '') . ($b['Tình trạng cọc'] ?? ''))) continue;
        $id = (string) ($b['Booking ID'] ?? ($b['Customer ID'] ?? ''));
        $out[] = ['code' => mb_substr(preg_replace('/[^A-Za-z0-9-]/', '', $id), 0, 30), 'name' => (string) ($b['Khách / đoàn'] ?? ''), 'kind' => 'doan',
            'n' => (int) ($b['Trẻ em'] ?? 0) + (int) ($b['Người lớn'] ?? 0), 'pkg' => (string) ($b['Phần ăn'] ?? ''), 'time' => trim(($b['Giờ đến'] ?? '') . ' ' . ($b['Ca'] ?? ''))];
    }
    return $out;
}

try {
    switch ($a) {
        case 'data':
            start_session();
            $day = pos_now()->format('Y-m-d');
            $q = (string) ($_GET['day'] ?? '');
            if ($q !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $q) && $q <= $day) $day = $q;
            $bills = pos_bills($day);
            pos_out(['ok' => true, 'day' => $day, 'today' => pos_now()->format('Y-m-d'), 'menu' => pos_menu(), 'cats' => POS_CATS, 'shipVia' => POS_SHIP_VIA, 'shipSt' => POS_SHIP_ST, 'bills' => $bills, 'sum' => pos_sum($bills),
                'close' => pos_closes()[$day] ?? null, 'open' => pos_open_list() ?: new stdClass(), 'offers' => array_values(pos_offers()), 'cfg' => pos_cfg(), 'kiem' => pos_kiem_today(), 'products' => $may['menu'] ? array_values(pos_products()) : [], 'walkins' => pos_walkins($day), 'groups' => pos_groups($day), 'vuon' => vuon_info(), 'rent' => pos_rent_list(), 'rentItems' => POS_RENT_ITEMS, 'rentCash' => pos_rent_cash($day), 'wipe' => $chi ? jload('wipe_2112', null) : null,
                'csrf' => $_SESSION['csrf'] ?? '', 'name' => $u['name'], 'by' => $by, 'may' => $may]);

        case 'bill':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'bill' => pos_bill_save($b, $by)]);

        case 'open':
            // chỉ lấy đơn đang phục vụ (máy khác vừa thêm món, bàn nào đang có khách)
            pos_out(['ok' => true, 'open' => pos_open_list() ?: new stdClass()]);

        case 'openSave':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'open' => pos_open_save(is_array($b['order'] ?? null) ? $b['order'] : [], $by) ?: new stdClass()]);

        case 'openDrop':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'open' => pos_open_drop((string) ($b['key'] ?? '')) ?: new stdClass()]);

        case 'return':
            if (!$post || !($may['huy'] || $chi)) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền trả hàng. Nhờ chị hoặc người được giao.'], 403);
            pos_out(['ok' => true, 'bill' => pos_return($b, $by, $chi)]);

        case 'kho':
            if (!$may['kho'] && !$may['bc']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền xem kho'], 403);
            $bm = pos_bom(!empty($_GET['refresh']));
            $st = pos_stock();
            pos_out(['ok' => true, 'bom' => $bm['bom'] ?? new stdClass(), 'mats' => pos_items() ?: new stdClass(), 'at' => $bm['at'] ?? 0, 'err' => $bm['err'] ?? '',
                'qty' => $st['qty'] ?: new stdClass(), 'min' => $st['min'] ?: new stdClass(), 'log' => array_slice(array_reverse($st['log']), 0, 200)]);

        case 'khoAct':
            if (!$post || !$may['kho']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền nhập, kiểm kho'], 403);
            $kind = (string) ($b['kind'] ?? '');
            if (!in_array($kind, ['in', 'out', 'check', 'huy', 'min'], true)) pos_out(['ok' => false, 'error' => 'Thao tác kho không đúng'], 400);
            $st = pos_stock_act($kind, $b, 'Quầy · ' . $by, 'quay');
            // nhập hàng đã trả tiền: ghi một dòng chi vào Nhập nhanh để Tài chính đối soát
            if ($kind === 'in' && !empty($b['paid']) && ($cost = (int) preg_replace('/\D/', '', (string) ($b['cost'] ?? '0'))) > 0 && function_exists('ob_on') && ob_on('thuchi')) {
                $now = pos_now(); $code = 'NN-' . $now->format('ymd-His') . '-KHO'; $dmy = $now->format('d/m/Y');
                $txt = 'Nhập nguyên liệu quầy' . (!empty($b['sup']) ? ' · ' . mb_substr((string) $b['sup'], 0, 60) : '') . (!empty($b['note']) ? ' · ' . mb_substr((string) $b['note'], 0, 80) : '');
                $row = ['Thời điểm nhập' => $now->format('d/m/Y H:i'), 'Ngày giao dịch' => $dmy, 'Thu / Chi' => 'Chi', 'Số tiền' => (string) $cost, 'Nội dung' => $txt, 'Mã dự án' => '', 'Danh mục' => 'Nguyên vật liệu', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát'];
                ob_push('thuchi', ['action' => 'quickEntry', 'code' => $code, 'type' => 'Chi', 'amount' => (string) $cost, 'content' => $txt, 'project' => '', 'cat' => 'Nguyên vật liệu', 'method' => (string) ($b['method'] ?? 'Tiền mặt quầy'), 'date' => $dmy, 'by' => $by, 'raw' => $txt],
                    [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row], ['op' => 'add', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row]], $by);
            }
            pos_out(['ok' => true, 'qty' => $st['qty'] ?: new stdClass(), 'min' => $st['min'] ?: new stdClass(), 'log' => array_slice(array_reverse($st['log']), 0, 200)]);

        case 'don':
            // quét QR vé / gõ mã / SĐT: tìm đơn vé web mọi ngày (gần nhất trước)
            $q = strtoupper(trim((string) ($_GET['q'] ?? '')));
            if (preg_match('/[?&]B=([A-Z0-9-]+)/', $q, $m)) $q = $m[1];
            $ph = preg_replace('/\D/', '', $q); $list = [];
            foreach ((sheet_data(false)['walkins'] ?? []) as $w) {
                $x = pos_wk($w);
                if (strtoupper($x['code']) === $q || (strlen($ph) >= 6 && !preg_match('/^VCN/', $q) && str_ends_with($x['phone'], substr($ph, -9)))) $list[] = $x;
            }
            usort($list, fn($a, $b) => strcmp($b['day'], $a['day']));
            pos_out(['ok' => true, 'list' => array_slice($list, 0, 10), 'today' => pos_now()->format('Y-m-d')]);

        case 'checkin':
            // check-in khách vé web ngay ở quầy (cùng cách trang Lịch khách: lưu web trước, đợt sau ghi Sales OS · Đặt vé Web)
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            require_once __DIR__ . '/app/outbox.php';
            $code = strtoupper(trim((string) ($b['code'] ?? '')));
            if (!preg_match('/^VCN-[A-Z0-9]{2,8}-[A-Z0-9]{2,8}$/', $code)) pos_out(['ok' => false, 'error' => 'Mã đặt chỗ không đúng'], 400);
            $w = null; foreach ((sheet_data(false)['walkins'] ?? []) as $x) if (strtoupper((string) ($x['Mã đặt chỗ'] ?? '')) === $code) { $w = $x; break; }
            if (!$w) pos_out(['ok' => false, 'error' => 'Không thấy đơn ' . $code], 404);
            if (($w['Check-in lúc'] ?? '') !== '') pos_out(['ok' => true, 'at' => $w['Check-in lúc'], 'already' => true]);
            $at = ob_now()->format('d/m/Y H:i');
            if (ob_on('sale')) ob_push('sale', ['action' => 'checkin', 'code' => $code, 'row' => (int) ($w['_row'] ?? 0), 'by' => $by],
                [['op' => 'set', 'list' => 'walkins', 'key' => 'Mã đặt chỗ', 'id' => $code, 'cols' => ['Check-in lúc' => $at, 'Nhân viên check-in' => $by]]], $by);
            else throw new RuntimeException('Chưa nối Google Sheets');
            pos_out(['ok' => true, 'at' => $at]);

        case 'cust':
            // tìm khách tích điểm theo số điện thoại hoặc tên
            pos_out(['ok' => true, 'list' => pos_cust_find((string) ($_GET['q'] ?? ''))]);

        case 'report':
            if (!$may['bc']) pos_out(['ok' => false, 'error' => 'Báo cáo quầy dành cho chị, Tài chính và người chốt quầy'], 403);
            $f = (string) ($_GET['from'] ?? ''); $t = (string) ($_GET['to'] ?? '');
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $f) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $t) || $f > $t) pos_out(['ok' => false, 'error' => 'Khoảng ngày không đúng'], 400);
            if ((new DateTime($f))->diff(new DateTime($t))->days > 400) pos_out(['ok' => false, 'error' => 'Xem tối đa 400 ngày'], 400);
            pos_out(['ok' => true, 'report' => pos_report($f, $t)]);

        case 'cfg':
            if (!$post || !$chi) pos_out(['ok' => false, 'error' => 'Chỉ chị đổi cách tích điểm'], 403);
            $c = ['earn' => max(0, min(10000000, (int) ($b['earn'] ?? 0))), 'ptVal' => max(0, min(1000000, (int) ($b['ptVal'] ?? 0))), 'rentDep' => pos_cfg()['rentDep']] + jload('pos_cfg', []);
            jsave('pos_cfg', $c);
            pos_out(['ok' => true, 'cfg' => pos_cfg()]);

        case 'void':
            if (!$post || !($may['huy'] || $chi)) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền huỷ hoá đơn. Nhờ chị hoặc người được giao.'], 403);
            pos_out(['ok' => true, 'bill' => pos_void($b, $by, $chi)]);

        case 'close':
            if (!$post || !($may['chot'] || $chi)) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền chốt quầy'], 403);
            pos_out(['ok' => true, 'close' => pos_close($b, $by)]);

        case 'reopen':
            if (!$post || !$chi) pos_out(['ok' => false, 'error' => 'Chỉ chị mở lại ngày đã chốt'], 403);
            $d = (string) ($b['day'] ?? '');
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) pos_out(['ok' => false, 'error' => 'Ngày không đúng'], 400);
            pos_out(['ok' => true, 'close' => pos_reopen($d, $by)]);

        case 'vuon':
            // Thông tin vườn (in trên bill, dùng cho QR chuyển khoản). Cùng file với nút "Thông tin vườn" ở Chốt đoàn.
            if (!$post || !$chi) pos_out(['ok' => false, 'error' => 'Chỉ chị sửa thông tin vườn'], 403);
            $v = [];
            foreach (['addr' => 200, 'hot' => 40, 'bank' => 10, 'acc' => 30, 'own' => 80, 'web' => 120] as $f => $n) $v[$f] = mb_substr(trim((string) ($b[$f] ?? '')), 0, $n);
            $v['acc'] = preg_replace('/\D/', '', $v['acc']);
            if ($v['acc'] === '' || $v['bank'] === '') pos_out(['ok' => false, 'error' => 'Chọn ngân hàng và ghi số tài khoản'], 400);
            jsave('vuon_info', $v);
            pos_out(['ok' => true, 'vuon' => $v]);

        case 'prodRefresh':
            // lấy lại Product OS ngay (qua bản Phòng Marketing đọc 01_Master)
            if (!$post || !$may['menu']) pos_out(['ok' => false, 'error' => 'Chỉ chị xem, sửa thực đơn và giá'], 403);
            if (!function_exists('mk_refresh')) require_once __DIR__ . '/app/marketing.php';
            try { mk_refresh(); } catch (Throwable $e) { pos_out(['ok' => false, 'error' => 'Chưa đọc được Product OS: ' . $e->getMessage()], 502); }
            pos_out(['ok' => true, 'menu' => pos_menu(), 'products' => array_values(pos_products())]);

        case 'menuAdd':
            // thêm sản phẩm vào danh sách (thực đơn, giá) chỉ chị; nhân viên bán món gõ tay một lần
            if (!$post || !$may['menu']) pos_out(['ok' => false, 'error' => 'Chỉ chị thêm sản phẩm vào danh sách. Bỏ tick “Lưu vào danh sách” để bán một lần.'], 403);
            $it = pos_menu_add(is_array($b['item'] ?? null) ? $b['item'] : [], $by); pos_out(['ok' => true, 'item' => $it, 'menu' => pos_menu()]);

        case 'ship':
            pos_out(['ok' => true, 'list' => pos_ship_list(), 'sts' => POS_SHIP_ST]);

        case 'shipSt':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'bill' => pos_ship_set($b, $by)]);

        case 'custNew':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'cust' => pos_cust_new($b, $by)]);

        case 'kiem':
            if (!$may['kiem']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền kiểm quầy'], 403);
            $st = pos_stock();
            pos_out(['ok' => true, 'items' => pos_kiem_items(), 'qty' => $st['qty'] ?: new stdClass(), 'min' => $st['min'] ?: new stdClass(), 'today' => pos_kiem_today(), 'parts' => pos_kiem_parts_today() ?: new stdClass()]);

        case 'kiemSave':
            $b['part'] = ($b['part'] ?? '') === 'pha' ? 'pha' : 'quay';
            if (!$post || !$may['kiem']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền kiểm quầy'], 403);
            pos_out(['ok' => true, 'kiem' => pos_kiem_save($b, $by)]);

        case 'menuSync':
            if (!$post || !$may['menu']) pos_out(['ok' => false, 'error' => 'Chỉ chị xem, sửa thực đơn và giá'], 403);
            $r = pos_menu_sync($by); pos_out(['ok' => true, 'r' => $r, 'menu' => pos_menu()]);

        case 'prep':
            // bếp chuẩn bị theo đơn đặt trước của một ngày
            $d = (string) ($_GET['day'] ?? ''); if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) $d = pos_now()->format('Y-m-d');
            pos_out(['ok' => true, 'day' => $d] + pos_prep(pos_walkins($d), pos_groups($d)));

        case 'served':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'bill' => pos_served($b, $by)]);

        case 'rent':
            pos_out(['ok' => true, 'list' => pos_rent_list(), 'items' => POS_RENT_ITEMS, 'cash' => pos_rent_cash(pos_now()->format('Y-m-d'))]);

        case 'nv':
            // ai đang đứng quầy: máy này ghi tên người đó vào từng hoá đơn
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'name' => pos_seller((string) ($b['q'] ?? ''))]);

        case 'nvCfg':
            if (!$post || !$chi) pos_out(['ok' => false, 'error' => 'Chỉ chị đặt mức thưởng quầy'], 403);
            $c = jload('pos_cfg', []); $pc = fn($v) => max(0, min(20, round((float) str_replace(',', '.', (string) $v), 2)));
            $c['nvPct'] = $pc($b['pct'] ?? 0); $c['nvPct2'] = $pc($b['pct2'] ?? 0); $c['nvGoal'] = min(10000000000, (int) preg_replace('/\D/', '', (string) ($b['goal'] ?? '0')));
            jsave('pos_cfg', $c); pos_out(['ok' => true, 'cfg' => pos_cfg()]);

        case 'rentCfg':
            // mức cọc mỗi bộ đồ cho thuê: chỉ chị đặt
            if (!$post || !$chi) pos_out(['ok' => false, 'error' => 'Chỉ chị đặt mức cọc'], 403);
            $c = jload('pos_cfg', []); $c['rentDep'] = [];
            foreach (POS_RENT_ITEMS as $n) { $v = (int) preg_replace('/\D/', '', (string) (($b['rentDep'] ?? [])[$n] ?? '0')); if ($v > 0 && $v <= 10000000) $c['rentDep'][$n] = $v; }
            jsave('pos_cfg', $c); pos_out(['ok' => true, 'cfg' => pos_cfg()]);

        case 'rentSave':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'rec' => pos_rent_save($b, $by), 'list' => pos_rent_list(), 'cash' => pos_rent_cash(pos_now()->format('Y-m-d'))]);

        case 'rentBack':
            if (!$post || !$may['ban']) pos_out(['ok' => false, 'error' => 'Bạn chưa có quyền bán hàng ở quầy'], 403);
            pos_out(['ok' => true, 'rec' => pos_rent_back($b, $by), 'list' => pos_rent_list(), 'cash' => pos_rent_cash(pos_now()->format('Y-m-d'))]);

        case 'menuSave':
            if (!$post || !$may['menu']) pos_out(['ok' => false, 'error' => 'Chỉ chị sửa thực đơn, giá'], 403);
            pos_menu_save(is_array($b['items'] ?? null) ? $b['items'] : [], $by); pos_out(['ok' => true, 'menu' => pos_menu()]);

        default:
            pos_out(['ok' => false, 'error' => 'Không rõ thao tác'], 400);
    }
} catch (RuntimeException $e) {
    pos_out(['ok' => false, 'error' => $e->getMessage()], 400);
}

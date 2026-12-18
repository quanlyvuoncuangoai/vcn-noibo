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
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) pos_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$by = giver_name($u);
$may = ['ban' => can($u, 'quay_ban'), 'huy' => can($u, 'quay_huy'), 'chot' => can($u, 'quay_chot'), 'menu' => $chi || can($u, 'taichinh'), 'chi' => $chi];

/** Khách đặt vé web đến hôm nay: để quầy gắn hoá đơn với đơn đặt, trừ tiền khách đã trả trước. */
function pos_walkins(string $day): array
{
    $out = [];
    foreach ((sheet_data(false)['walkins'] ?? []) as $w) {
        $d = (string) ($w['Ngày đến'] ?? '');
        if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $d, $m)) $d = sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
        if (substr($d, 0, 10) !== $day) continue;
        $out[] = ['code' => (string) ($w['Mã đặt chỗ'] ?? ''), 'name' => (string) ($w['Họ tên'] ?? ''), 'pkg' => (string) ($w['Gói'] ?? ''), 'items' => (string) ($w['Món đặt trước'] ?? ''),
            'paid' => (int) preg_replace('/\D/', '', (string) ($w['Đã trả'] ?? '0')), 'total' => (int) preg_replace('/\D/', '', (string) ($w['Tổng'] ?? '0')),
            'n' => (int) ($w['Người lớn'] ?? 0) + (int) ($w['Bé 3-12'] ?? 0) + (int) ($w['Bé dưới 3'] ?? 0), 'in' => (string) ($w['Check-in lúc'] ?? '')];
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
            pos_out(['ok' => true, 'day' => $day, 'today' => pos_now()->format('Y-m-d'), 'menu' => pos_menu(), 'cats' => POS_CATS, 'bills' => $bills, 'sum' => pos_sum($bills),
                'close' => pos_closes()[$day] ?? null, 'open' => pos_open_list() ?: new stdClass(), 'walkins' => pos_walkins($day), 'vuon' => jload('vuon_info', []) ?: new stdClass(),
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

        case 'menuSave':
            if (!$post || !$may['menu']) pos_out(['ok' => false, 'error' => 'Chỉ chị và Tài chính sửa thực đơn, giá'], 403);
            pos_out(['ok' => true, 'menu' => pos_menu_save(is_array($b['items'] ?? null) ? $b['items'] : [], $by)]);

        default:
            pos_out(['ok' => false, 'error' => 'Không rõ thao tác'], 400);
    }
} catch (RuntimeException $e) {
    pos_out(['ok' => false, 'error' => $e->getMessage()], 400);
}

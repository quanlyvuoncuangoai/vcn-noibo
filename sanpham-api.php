<?php
declare(strict_types=1);
// Phòng Sản phẩm: lưu thay đổi trên web và gửi đợt lên Drive. Phải đăng nhập và có quyền 'sanpham'; chỉ chị gửi đợt.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/sanpham.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function sp_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

$u = current_user();
if (!$u) sp_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!can($u, 'sanpham')) sp_out(['ok' => false, 'error' => 'Bạn chưa có quyền vào Phòng Sản phẩm'], 403);
$isChi = ($u['role'] ?? '') === 'chi';
$a = $_GET['a'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !csrf_ok()) sp_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$body = json_decode((string) file_get_contents('php://input'), true) ?: [];

try {
    switch ($a) {
        case 'state':
            start_session();
            sp_out(['ok' => true, 'state' => sp_load()['state'], 'csrf' => $_SESSION['csrf'] ?? '', 'isChi' => $isChi, 'name' => $u['name']]);

        case 'set':
        case 'del':
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $col = (string) ($body['col'] ?? '');
            $id = (string) ($body['id'] ?? '');
            if (!in_array($col, SP_COLS, true) || !preg_match('/^[\w.:-]{1,80}$/u', $id)) sp_out(['ok' => false, 'error' => 'Dữ liệu không hợp lệ'], 400);
            $data = null;
            if ($a === 'set') {
                $data = $body['data'] ?? null;
                if (!is_array($data) || strlen((string) json_encode($data, JSON_UNESCAPED_UNICODE)) > 60000) sp_out(['ok' => false, 'error' => 'Nội dung quá lớn'], 400);
            }
            sp_write($col, $id, $data, (string) $u['name']);
            sp_out(['ok' => true]);

        case 'queue':
            $s = sp_load();
            sp_out(['ok' => true, 'items' => $s['queue'], 'last' => $s['last'], 'isChi' => $isChi]);

        case 'export':
            header('Content-Disposition: attachment; filename="phong-san-pham-hang-cho-' . date('ymd-Hi') . '.json"');
            echo json_encode(sp_load()['queue'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
            exit;

        case 'sync':
            if (!$isChi) sp_out(['ok' => false, 'error' => 'Chỉ chị gửi đợt lên Drive'], 403);
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $r = sp_sync((string) $u['name']);
            sp_out(['ok' => true, 'result' => $r]);
    }
    sp_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
} catch (Throwable $e) {
    $m = $e->getMessage();
    if ($m === 'Thao tác không hợp lệ') $m = 'Apps Script chưa có bản mới (spSync). Chị dán lại Code.gs và Deploy bản mới giúp em.';
    sp_out(['ok' => false, 'error' => $m], 500);
}

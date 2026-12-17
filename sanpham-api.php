<?php
declare(strict_types=1);
// Phòng Sản phẩm: lưu thay đổi trên web và gửi đợt lên Drive. Phải đăng nhập và có quyền 'sanpham'; chỉ chị gửi đợt.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/viec.php';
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

        case 'links':
            // Dự án thật (Strategy OS) và việc Task OS gắn sản phẩm (ghi chú có "SP: mã") hoặc gắn mã dự án, đọc từ bộ đệm chung
            $sd = sheet_data(false);
            $pj = array_values(array_filter(array_map(fn($p) => ['code' => (string) ($p['Project ID'] ?? ''), 'name' => (string) ($p['Tên dự án chiến lược'] ?? ''), 'st' => (string) ($p['Trạng thái kế hoạch'] ?? ''), 'end' => (string) ($p['Kết thúc dự kiến'] ?? '')], $sd['projects'] ?? []), fn($p) => $p['code'] !== ''));
            $tk = [];
            foreach (($sd['tasks'] ?? []) as $t) {
                $note = (string) ($t['Ghi chú'] ?? '');
                if (($t['Mã dự án'] ?? '') === '' && strpos($note, 'SP:') === false) continue;
                if (($t['Loại'] ?? '') === 'Chờ duyệt' && !$isChi) continue;
                $o = [];
                foreach (['Mã', 'Bộ phận', 'Công việc', 'Người làm', 'Trạng thái', 'Hạn', 'Mã dự án'] as $k) $o[$k] = (string) ($t[$k] ?? '');
                $o['Ghi chú'] = mb_substr($note, 0, 400);
                $tk[] = $o;
            }
            $dp = array_map(fn($d) => ['d' => (string) ($d['Bộ phận'] ?? ''), 'ns' => (string) ($d['Nhân sự'] ?? '')], $sd['depts'] ?? []);
            sp_out(['ok' => true, 'projects' => $pj, 'tasks' => $tk, 'depts' => $dp, 'canAdd' => can($u, 'giao_viec')]);

        case 'taskAdd':
            // Giao việc cho sản phẩm: vào hàng chờ Phòng Việc (hiện ngay trong Task OS trên web, Sheets nhận theo đợt 30 phút)
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if (!can($u, 'giao_viec')) sp_out(['ok' => false, 'error' => 'Bạn chưa có quyền giao việc'], 403);
            $in = is_array($body['fields'] ?? null) ? $body['fields'] : [];
            $f = [];
            foreach (['Bộ phận', 'Công việc', 'Kết quả cần đạt', 'Người làm', 'Hạn', 'Ghi chú', 'Mã dự án'] as $k) if (isset($in[$k])) $f[$k] = trim((string) $in[$k]);
            $mine = ROLE_DEPTS[$u['role']] ?? [];
            if (isset($f['Bộ phận']) && $mine && !in_array($f['Bộ phận'], $mine, true)) sp_out(['ok' => false, 'error' => 'Bạn chỉ giao việc cho bộ phận ' . implode(', ', $mine)], 403);
            if (ob_on('viec')) sp_out(['ok' => true, 'result' => qv_add($f, giver_name($u))]);
            if (!cfg('api_url')) sp_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $r = api_call('POST', [], ['action' => 'addTask', 'fields' => qv_fields($f), 'by' => giver_name($u)]);
            cache_stale();
            sp_out(['ok' => true, 'result' => $r]);

        case 'folder':
            // Tạo (hoặc mở lại) thư mục hồ sơ của sản phẩm trên Drive, kèm 6 ngăn; lưu link trên web
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if (!cfg('api_url')) sp_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $id = (string) ($body['id'] ?? '');
            if (!preg_match('/^[A-Za-z0-9:_-]{2,40}$/', $id)) sp_out(['ok' => false, 'error' => 'Mã sản phẩm không hợp lệ'], 400);
            @set_time_limit(120);
            if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
            $r = api_call('POST', [], ['action' => 'spFolder', 'code' => $id, 'name' => mb_substr((string) ($body['name'] ?? ''), 0, 120), 'fid' => (string) ($body['fid'] ?? '')]);
            $rec = ['id' => (string) ($r['id'] ?? ''), 'url' => (string) ($r['url'] ?? ''), 'name' => (string) ($r['name'] ?? ''), 'subs' => $r['subs'] ?? [], 'top' => (int) ($r['top'] ?? 0), 'at' => time() * 1000];
            if ($rec['id'] === '') sp_out(['ok' => false, 'error' => 'Drive không trả thư mục'], 500);
            sp_write('folders', $id, $rec, (string) $u['name']);
            sp_out(['ok' => true, 'folder' => $rec, 'made' => !empty($r['made'])]);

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
    if ($m === 'Thao tác không hợp lệ') $m = 'Apps Script chưa có bản mới (spSync, spFolder). Chị dán lại Code.gs và Deploy bản mới giúp em.';
    sp_out(['ok' => false, 'error' => $m], 500);
}

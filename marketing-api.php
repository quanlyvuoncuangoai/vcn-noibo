<?php
declare(strict_types=1);
// Phòng Marketing: đọc và ghi Marketing OS qua Apps Script. Phải đăng nhập và có quyền 'marketing'.
require __DIR__ . '/app/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function mk_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

$u = current_user();
if (!$u) mk_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!can($u, 'marketing')) mk_out(['ok' => false, 'error' => 'Bạn chưa có quyền vào Phòng Marketing'], 403);
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) mk_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$body = json_decode((string) file_get_contents('php://input'), true) ?: [];
if (!cfg('api_url')) mk_out(['ok' => false, 'error' => 'Web nội bộ chưa nối Apps Script'], 503);

try {
    switch ($a) {
        case 'data':
            start_session();
            $r = api_call('GET', ['what' => 'mkt']);
            mk_out(['ok' => true, 'data' => $r['mkt'] ?? null, 'csrf' => $_SESSION['csrf'] ?? '', 'name' => $u['name'], 'isChi' => ($u['role'] ?? '') === 'chi']);

        case 'save':
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $items = array_slice(is_array($body['items'] ?? null) ? $body['items'] : [], 0, 120);
            if (strlen((string) json_encode($items, JSON_UNESCAPED_UNICODE)) > 900000) mk_out(['ok' => false, 'error' => 'Nội dung quá lớn'], 400);
            foreach ($items as &$it) { $it['cols']['Người sửa'] = giver_name($u); $it['cols']['Cập nhật lúc'] = (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('H:i d/m/Y'); }
            unset($it);
            mk_out(['ok' => true, 'result' => api_call('POST', [], ['action' => 'mktSave', 'items' => $items])]);

        case 'folder':
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            mk_out(['ok' => true, 'result' => api_call('POST', [], ['action' => 'mktFolder', 'code' => (string) ($body['code'] ?? ''), 'name' => mb_substr((string) ($body['name'] ?? ''), 0, 80)])]);

        case 'task':
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $rows = array_slice(is_array($body['rows'] ?? null) ? $body['rows'] : [], 0, 20);
            $cd = preg_replace('/[^A-Z0-9-]/', '', (string) ($body['cd'] ?? ''));
            $proj = (string) ($body['proj'] ?? '');
            if (!preg_match('/^\d{4}-[CS]\d{2,3}$/', $proj)) $proj = '';
            $codes = [];
            foreach ($rows as $r) {
                $work = mb_substr(trim((string) ($r['work'] ?? '')), 0, 300);
                if (mb_strlen($work) < 4) continue;
                $due = (string) ($r['due'] ?? '');
                if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $due, $m)) $due = $m[3] . '/' . $m[2] . '/' . $m[1];
                if (!preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $due)) $due = '';
                $fields = ['Bộ phận' => 'Marketing', 'Công việc' => $work, 'Người làm' => mb_substr(trim((string) ($r['who'] ?? '')), 0, 60) ?: 'Chị Thương',
                    'Kết quả cần đạt' => mb_substr((string) ($r['out'] ?? ''), 0, 500), 'Hạn' => $due,
                    'Ghi chú' => $cd ? 'Chiến dịch ' . $cd . ' · tạo từ Phòng Marketing' : 'Tạo từ Phòng Marketing'];
                if ($proj) $fields['Mã dự án'] = $proj;
                $t = api_call('POST', [], ['action' => 'addTask', 'fields' => $fields, 'by' => giver_name($u)]);
                $codes[] = $t['code'] ?? '';
            }
            cache_stale();
            mk_out(['ok' => true, 'codes' => $codes]);

        case 'ai':
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            mk_out(['ok' => true, 'result' => api_call('POST', [], ['action' => 'mktAI', 'prompt' => mb_substr((string) ($body['prompt'] ?? ''), 0, 60000), 'json' => !empty($body['json'])])]);
    }
    mk_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
} catch (Throwable $e) {
    mk_out(['ok' => false, 'error' => $e->getMessage()], 500);
}

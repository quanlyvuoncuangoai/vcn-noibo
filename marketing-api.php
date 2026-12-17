<?php
declare(strict_types=1);
// Phòng Marketing: đọc và ghi Marketing OS qua Apps Script. Phải đăng nhập và có quyền 'marketing'.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/marketing.php';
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
            $d = mk_load();
            if (!$d['snap'] || !empty($_GET['fresh'])) $d = mk_refresh();
            // Kho tư liệu chiến lược, dự án (Strategy OS · Kho tư liệu): Marketing mở thư mục Hình ảnh
            $kho = [];
            try { foreach ((sheet_data(false)['kho'] ?? []) as $k) $kho[] = ['Mã' => $k['Mã'] ?? '', 'Tên' => $k['Tên'] ?? '', 'Hình ảnh' => $k['Hình ảnh'] ?? '', 'Thư mục Drive' => $k['Thư mục Drive'] ?? '']; } catch (Throwable $e) { $kho = []; }
            mk_out(['ok' => true, 'data' => $d['snap'], 'kho' => $kho, 'at' => $d['at'], 'pending' => count($d['queue']), 'last' => $d['last'],
                'csrf' => $_SESSION['csrf'] ?? '', 'name' => $u['name'], 'isChi' => ($u['role'] ?? '') === 'chi']);

        case 'save':
            // Lưu trên web ngay; cron gửi về Marketing OS mỗi 30 phút
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $items = array_slice(is_array($body['items'] ?? null) ? $body['items'] : [], 0, 120);
            if (strlen((string) json_encode($items, JSON_UNESCAPED_UNICODE)) > 900000) mk_out(['ok' => false, 'error' => 'Nội dung quá lớn'], 400);
            $stamp = (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('H:i d/m/Y');
            $clean = [];
            foreach ($items as $it) {
                $tab = (string) ($it['tab'] ?? ''); $id = trim((string) ($it['id'] ?? ''));
                if (!isset(MK_KEYS[$tab]) || $id === '' || !is_array($it['cols'] ?? null)) continue;
                $cols = $it['cols']; $cols['Người sửa'] = giver_name($u); $cols['Cập nhật lúc'] = $stamp;
                $clean[] = ['tab' => $tab, 'id' => mb_substr($id, 0, 80), 'cols' => $cols];
            }
            $n = mk_put($clean);
            mk_out(['ok' => true, 'pending' => $n, 'last' => mk_load()['last']]);

        case 'sync':
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            mk_out(['ok' => true, 'result' => mk_sync(giver_name($u))]);

        case 'folder':
            if (!$post) mk_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $r = api_call('POST', [], ['action' => 'mktFolder', 'code' => (string) ($body['code'] ?? ''), 'name' => mb_substr((string) ($body['name'] ?? ''), 0, 80)]);
            mk_locked(function () use ($body, $r) { $d = mk_load(); if ($d['snap']) { mk_apply($d['snap'], ['tab' => 'Chiến dịch', 'id' => (string) ($body['code'] ?? ''), 'cols' => ['Drive Folder ID' => $r['id'] ?? '']]); jsave('marketing', $d); } });
            mk_out(['ok' => true, 'result' => $r]);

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

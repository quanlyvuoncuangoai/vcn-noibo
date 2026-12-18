<?php
// Gửi hàng chờ các phòng về Google Sheets khi được gọi từ ngoài (Apps Script hẹn giờ 30 phút gọi trang này).
// Cần khoá: cron-web.php?key=<api_key trong config.php> (cùng khoá API_KEY của Apps Script).
declare(strict_types=1);
require __DIR__ . '/app/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$key = (string) ($_GET['key'] ?? '');
if (!cfg('api_key') || !hash_equals((string) cfg('api_key'), $key)) { http_response_code(403); echo '{"ok":false}'; exit; }
ignore_user_abort(true);
@set_time_limit(300);
$log = auto_run('Tự động');
echo json_encode(['ok' => true, 'log' => $log], JSON_UNESCAPED_UNICODE);

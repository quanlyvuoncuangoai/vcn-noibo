<?php
declare(strict_types=1);
// Phòng Nhân sự: hồ sơ, đánh giá, chấm công, lương, đào tạo, nghỉ phép, nghỉ việc. Ai vào được: ns_vao(); phần cả nhà theo quyền.
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
require_once __DIR__ . '/app/nhansu.php';
if (!ns_vao($u)) { header('Location: ./#viec'); exit; }

header('Content-Type: text/html; charset=utf-8');
require __DIR__ . '/app/phong.php';
room_page(__DIR__ . '/app/nhan-su.html');

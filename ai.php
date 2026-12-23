<?php
declare(strict_types=1);
// Phòng AI: giao việc, đặt lịch cho Claude, ChatGPT, Gemini.
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
if (!can($u, 'phong_ai')) { http_response_code(403); echo 'Bạn chưa có quyền vào Phòng AI'; exit; }

header('Content-Type: text/html; charset=utf-8');
require __DIR__ . '/app/phong.php';
room_page(__DIR__ . '/app/ai.html');

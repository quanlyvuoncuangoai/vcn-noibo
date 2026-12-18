<?php
declare(strict_types=1);
// Khung chốt đoàn mở riêng (link trong việc Task OS, từ Phòng Tài chính). Cùng dữ liệu với Phòng Sale và Phòng Vận hành.
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/chotdoan.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
if (!cd_roles($u)) { http_response_code(403); echo 'Bạn chưa có quyền xem khung chốt đoàn.'; exit; }
start_session();
$cid = mb_substr((string) ($_GET['cid'] ?? ''), 0, 80);
$v = @filemtime(__DIR__ . '/assets/chotdoan.js') ?: 1;
$e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
?><!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chốt đoàn · Vườn Của Ngoại</title>
<link rel="stylesheet" href="assets/app.css?v=<?= $v ?>">
<style>main{max-width:980px;margin:0 auto;padding:16px}.top{display:flex;gap:12px;align-items:center;margin-bottom:12px}.top img{width:48px}.top a{margin-left:auto}</style>
</head><body><main>
<div class="top"><img src="assets/logo.png" alt=""><div><b>Chốt đoàn</b><div class="small muted">Mỗi bộ phận bấm phần của mình, tích là nhận trách nhiệm</div></div><a href="./">‹ Về noibo</a></div>
<div class="card"><?php if ($cid !== ''): ?><div data-chotdoan="<?= $e($cid) ?>"></div><p class="small"><a href="chotdoan.php">Xem tất cả đoàn đang chốt</a></p><?php else: ?><div data-chotdoan-list></div><?php endif; ?></div>
</main><script src="assets/chotdoan.js?v=<?= $v ?>"></script></body></html>

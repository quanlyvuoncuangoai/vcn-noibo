<?php
declare(strict_types=1);
// Trang Việc bằng tiếng Anh cho nhân sự nước ngoài. Dữ liệu: api.php a=viecEn (app/viec-en.php), giao diện: assets/work.js
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
current_user();
unset($_SESSION['vi']);
$v = fn(string $f) => @filemtime(__DIR__ . '/assets/' . $f) ?: 1;
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#6e2b2b">
<title>My work · Vườn Của Ngoại</title>
<link rel="icon" href="assets/logo.png">
<link rel="stylesheet" href="assets/app.css?v=<?= $v('app.css') ?>">
<link rel="stylesheet" href="assets/work.css?v=<?= $v('work.css') ?>">
</head>
<body>
<div id="app"><div class="boot">Loading…</div></div>
<script src="assets/work.js?v=<?= $v('work.js') ?>"></script>
</body>
</html>

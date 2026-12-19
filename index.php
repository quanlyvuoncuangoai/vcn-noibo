<?php
declare(strict_types=1);
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
// Trang chính không lưu đệm, để máy nào cũng lấy đúng bản web mới nhất
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$v = @filemtime(__DIR__ . '/assets/app.js') ?: 1;
?><!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#2f5d3a">
<title>Nội bộ · Vườn Của Ngoại</title>
<meta name="vcn-logo" content="assets/logo.png">
<link rel="icon" href="assets/logo.png">
<link rel="stylesheet" href="assets/app.css?v=<?= $v ?>">
<link rel="stylesheet" href="assets/phong.css?v=<?= $v ?>">
</head>
<body>
<div id="app"><div class="boot">Đang mở…</div></div>
<script src="assets/app.js?v=<?= $v ?>"></script>
<script src="assets/chotdoan.js?v=<?= @filemtime(__DIR__ . '/assets/chotdoan.js') ?: $v ?>"></script>
<script src="assets/gopy-chi.js?v=<?= @filemtime(__DIR__ . '/assets/gopy-chi.js') ?: 1 ?>"></script>
</body>
</html>

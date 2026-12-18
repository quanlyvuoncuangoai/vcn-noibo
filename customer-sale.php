<?php
declare(strict_types=1);
// Customer Sale (Phòng Sale): giao diện đầy đủ, dữ liệu thật lấy qua api.php. Phải đăng nhập noibo và có quyền xem khách.
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
if (!can($u, 'phong_sale') && !can($u, 'khach') && !can($u, 'lich_doan') && !can($u, 'lich_le')) { http_response_code(403); echo 'Bạn chưa có quyền xem khách.'; exit; }
header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__ . '/app/customer-sale.html');
require_once __DIR__ . '/app/phong.php';
echo gopy_chi_tag();

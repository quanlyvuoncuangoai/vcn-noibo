<?php
declare(strict_types=1);
// Quầy bán hàng: bán món, thu tiền mặt / QR chuyển khoản, in bill 80mm, huỷ có lý do, chốt quầy. Cần đăng nhập noibo và quyền 'quay_ban' (hoặc Tài chính xem).
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
if (!can($u, 'quay_ban') && !can($u, 'taichinh')) { http_response_code(403); echo 'Bạn chưa có quyền bán hàng ở quầy. Nhờ chị tick "Bán hàng ở quầy" trong Quản trị.'; exit; }
header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__ . '/app/quay.html');
require_once __DIR__ . '/app/phong.php';
echo gopy_chi_tag();

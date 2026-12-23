<?php
declare(strict_types=1);
// Mở file trong tủ hồ sơ khách (ảnh, bản in báo giá, phiếu cọc). Phải đăng nhập noibo và có quyền xem khách.
require __DIR__ . '/app/lib.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
$k = (string) ($_GET['k'] ?? '');
// Vận hành, Tài chính không có quyền xem khách vẫn mở được ảnh ngày đón, biên bản cô ký trong khung chốt đoàn và file do chính mình lưu
$cdFile = function () use ($u, $k): bool {
    require_once __DIR__ . '/app/chotdoan.php';
    if (!array_intersect(cd_roles($u), ['vh', 'tc'])) return false;
    foreach (jload('doclinks', [])['rows'] ?? [] as $d)
        if (($d['k'] ?? '') === $k) return in_array($d['type'] ?? '', ['Ảnh đoàn', 'Biên bản nhận đoàn'], true) || ($d['by'] ?? '') === (string) $u['name'];
    return false;
};
if (!can($u, 'khach') && !$cdFile()) { http_response_code(403); echo 'Bạn chưa có quyền xem hồ sơ khách.'; exit; }
if (!preg_match('/^\d{8}-[a-f0-9]{16}$/', $k)) { http_response_code(404); echo 'Không thấy file.'; exit; }
$dir = DATA . '/docs';
if (is_file("$dir/$k.png")) {
    header('Content-Type: image/png');
    if (isset($_GET['tai'])) header('Content-Disposition: attachment; filename="bao-gia-' . $k . '.png"');
    readfile("$dir/$k.png"); exit;
}
if (is_file("$dir/$k.jpg")) { // ảnh chụp ngày đón, ảnh cô ký biên bản
    header('Content-Type: image/jpeg');
    readfile("$dir/$k.jpg"); exit;
}
if (is_file("$dir/$k.html")) {
    header('Content-Type: text/html; charset=utf-8');
    header("Content-Security-Policy: sandbox allow-scripts allow-modals; default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'");
    readfile("$dir/$k.html"); exit;
}
http_response_code(404); echo 'Không thấy file.';

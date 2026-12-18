<?php
// Hostinger → Advanced → Cron Jobs: chạy mỗi 5 phút
//   /usr/bin/php /home/<user>/domains/noibo.vuoncuangoai.com/public_html/cron.php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/sanpham.php';
require __DIR__ . '/app/chienluoc.php';
require __DIR__ . '/app/marketing.php';
// Các hàng chờ (Sản phẩm, Chiến lược, Marketing, hàng chờ chung): dùng chung với trang web và cron-web.php
foreach (auto_run('Tự động') as $l) echo date('c'), ' ', is_string($l) ? $l : json_encode($l, JSON_UNESCAPED_UNICODE), PHP_EOL;
try {
    $d = sheet_data(true);
    echo date('c'), ' ok ', isset($d['_stale']) ? 'stale: ' . $d['_stale'] : '', PHP_EOL;
} catch (Throwable $e) {
    echo date('c'), ' lỗi: ', $e->getMessage(), PHP_EOL;
    exit(1);
}

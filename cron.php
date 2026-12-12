<?php
// Hostinger → Advanced → Cron Jobs: chạy mỗi 5 phút
//   /usr/bin/php /home/<user>/domains/noibo.vuoncuangoai.com/public_html/cron.php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
require __DIR__ . '/app/lib.php';
try {
    $d = sheet_data(true);
    echo date('c'), ' ok ', isset($d['_stale']) ? 'stale: ' . $d['_stale'] : '', PHP_EOL;
} catch (Throwable $e) {
    echo date('c'), ' lỗi: ', $e->getMessage(), PHP_EOL;
    exit(1);
}

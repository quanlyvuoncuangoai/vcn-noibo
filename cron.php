<?php
// Hostinger → Advanced → Cron Jobs: chạy mỗi 5 phút
//   /usr/bin/php /home/<user>/domains/noibo.vuoncuangoai.com/public_html/cron.php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(403); exit; }
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/sanpham.php';
require __DIR__ . '/app/chienluoc.php';
require __DIR__ . '/app/marketing.php';
// Phòng Sản phẩm: mỗi ngày 2 đợt (12:00 và 21:00 giờ VN) gửi hàng chờ lên Drive rồi xoá hàng chờ
try {
    $vn = new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    $last = sp_load()['last']['at'] ?? 0;
    if (in_array((int) $vn->format('G'), [12, 21], true) && (int) $vn->format('i') < 10 && time() - $last > 1800 && sp_load()['queue']) {
        $r = sp_sync('Tự động');
        echo date('c'), ' sanpham gửi ', $r['n'], ' dòng', PHP_EOL;
    }
} catch (Throwable $e) {
    echo date('c'), ' sanpham lỗi: ', $e->getMessage(), PHP_EOL;
}
// Phòng Chiến lược: thay đổi lưu trên web, cứ 30 phút gửi một đợt lên Google Sheets
try {
    if (cfg('api_url') && cl_due()) {
        $r = cl_sync('Tự động');
        echo date('c'), ' chienluoc gửi ', $r['n'], ' dòng, lỗi ', $r['err'] ?? 0, PHP_EOL;
    }
} catch (Throwable $e) {
    echo date('c'), ' chienluoc lỗi: ', $e->getMessage(), PHP_EOL;
}
// Phòng Marketing: mỗi 30 phút gửi thay đổi về Marketing OS và lấy dữ liệu mới
try {
    if (cfg('api_url') && mk_due()) {
        $r = mk_sync('Tự động');
        echo date('c'), ' marketing gửi ', $r['n'], ', còn chờ ', $r['left'], $r['err'] ? ' lỗi: ' . $r['err'] : '', PHP_EOL;
    }
} catch (Throwable $e) {
    echo date('c'), ' marketing lỗi: ', $e->getMessage(), PHP_EOL;
}
// Hàng chờ chung (Phòng Việc…): mỗi 30 phút gửi về Sheets theo thứ tự, rồi dọn file đã lên Drive
try {
    if (cfg('api_url') && ob_due()) {
        $r = ob_sync('Tự động');
        echo date('c'), ' hàng chờ gửi ', $r['n'] ?? 0, ', còn chờ ', $r['left'] ?? 0, !empty($r['err']) ? ' lỗi: ' . $r['err'] : '', PHP_EOL;
    }
    ob_cleanup();
} catch (Throwable $e) {
    echo date('c'), ' hàng chờ lỗi: ', $e->getMessage(), PHP_EOL;
}
try {
    $d = sheet_data(true);
    echo date('c'), ' ok ', isset($d['_stale']) ? 'stale: ' . $d['_stale'] : '', PHP_EOL;
} catch (Throwable $e) {
    echo date('c'), ' lỗi: ', $e->getMessage(), PHP_EOL;
    exit(1);
}

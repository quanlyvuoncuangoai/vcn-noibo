<?php
declare(strict_types=1);
// Tự gửi các hàng chờ về Google Sheets mỗi 30 phút, không cần cron Hostinger.
// Chạy ngầm sau khi trả lời trình duyệt (refresh_after_reply): trang nào đang mở cũng tự làm mới mỗi phút,
// nên cứ có người mở noibo là hàng chờ được gửi đúng hẹn. Ngoài ra cron.php và cron-web.php (Apps Script gọi mỗi 30 phút)
// dùng chung hàm này, nên ban đêm không ai mở trang vẫn gửi.

const AUTO_CHECK = 60; // giây: tối đa 1 lần/phút mới xem hàng chờ đến hạn chưa

function auto_mods(): void
{
    foreach (['chienluoc', 'marketing', 'sanpham'] as $m) if (is_file(__DIR__ . "/$m.php")) require_once __DIR__ . "/$m.php";
}

/** Rẻ: chỉ đọc 1 file nhỏ. Đến hạn xem lại thì trả true. */
function auto_due(): bool
{
    if (!cfg('api_url')) return false;
    if (is_file(DATA . '/ob_fast')) return true; // có khoản tiền vừa lưu
    $f = DATA . '/auto.json';
    $last = is_file($f) ? (int) ((json_decode((string) @file_get_contents($f), true) ?: [])['check'] ?? 0) : 0;
    return time() - $last >= AUTO_CHECK;
}

/** Gửi các hàng chờ đã đến hạn. Một lúc chỉ một máy chạy (khoá không chờ). Trả nhật ký từng phòng. */
function auto_run(string $by = 'Tự động'): array
{
    if (!cfg('api_url')) return ['skip' => 'Chưa nối Apps Script'];
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $lk = fopen(DATA . '/auto.lock', 'c');
    if (!$lk || !flock($lk, LOCK_EX | LOCK_NB)) return ['skip' => 'Đang gửi ở nơi khác'];
    $log = [];
    try {
        @unlink(DATA . '/ob_fast');
        $prev = json_decode((string) @file_get_contents(DATA . '/auto.json'), true) ?: [];
        @file_put_contents(DATA . '/auto.json', json_encode(['check' => time()] + $prev, JSON_UNESCAPED_UNICODE));
        auto_mods();
        // Dọn dữ liệu thử một lần (18/12)
        try { require_once __DIR__ . '/don-thu.php'; if ($r = don_thu_run()) $log[] = 'dọn dữ liệu thử: ' . json_encode($r, JSON_UNESCAPED_UNICODE); } catch (Throwable $e) { $log[] = 'dọn thử lỗi: ' . $e->getMessage(); }
        // Phòng Sản phẩm: 2 đợt mỗi ngày (12:00 và 21:00 giờ VN)
        try {
            if (function_exists('sp_load')) {
                $vn = new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
                $s = sp_load();
                if (in_array((int) $vn->format('G'), [12, 21], true) && time() - (int) ($s['last']['at'] ?? 0) > 3 * 3600 && $s['queue']) {
                    $r = sp_sync($by); $log[] = 'sanpham gửi ' . ($r['n'] ?? 0);
                }
            }
        } catch (Throwable $e) { $log[] = 'sanpham lỗi: ' . $e->getMessage(); }
        try {
            if (function_exists('cl_due') && cl_due()) { $r = cl_sync($by); $log[] = 'chienluoc gửi ' . ($r['n'] ?? 0) . ', lỗi ' . ($r['err'] ?? 0); }
        } catch (Throwable $e) { $log[] = 'chienluoc lỗi: ' . $e->getMessage(); }
        try {
            if (function_exists('mk_due') && mk_due()) { $r = mk_sync($by); $log[] = 'marketing gửi ' . ($r['n'] ?? 0) . ', còn ' . ($r['left'] ?? 0) . (!empty($r['err']) ? ' lỗi: ' . $r['err'] : ''); }
        } catch (Throwable $e) { $log[] = 'marketing lỗi: ' . $e->getMessage(); }
        // Chương trình đào tạo sửa trên web → People OS · Lộ trình đào tạo (web), đi riêng
        try {
            require_once __DIR__ . '/daotao.php';
            if (dt_due()) { $r = dt_sync(); $log[] = 'daotao ' . ($r['err'] ? 'lỗi: ' . $r['err'] : 'đã gửi'); }
        } catch (Throwable $e) { $log[] = 'daotao lỗi: ' . $e->getMessage(); }
        // Kho → Supply OS (nhập, xuất, huỷ, kiểm), đi riêng, không chặn hàng chờ chung
        try {
            require_once __DIR__ . '/supply.php';
            if (sup_due()) { $r = sup_sync(); $log[] = 'supply ' . ($r['err'] ? 'lỗi: ' . $r['err'] : 'đã gửi tới phiếu ' . $r['sent']); }
        } catch (Throwable $e) { $log[] = 'supply lỗi: ' . $e->getMessage(); }
        // Phòng AI: ra lượt việc tới giờ, gửi AI OS, đọc kết quả
        try { require_once __DIR__ . '/ai.php'; ai_sync(); } catch (Throwable $e) { $log[] = 'phòng AI lỗi: ' . $e->getMessage(); }
        try { require_once __DIR__ . '/pos.php'; require_once __DIR__ . '/viec.php'; kk_weekly(); } catch (Throwable $e) { $log[] = 'phiếu kiểm kho lỗi: ' . $e->getMessage(); }
        // Cọc vé web đã xác nhận → Sales OS · Đặt vé Web
        try {
            require_once __DIR__ . '/vecoc.php';
            if (vc_due()) { $r = vc_sync(); $log[] = 'cọc vé gửi ' . $r['n'] . ($r['err'] ? ' lỗi: ' . $r['err'] : ''); }
        } catch (Throwable $e) { $log[] = 'cọc vé lỗi: ' . $e->getMessage(); }
        try {
            if (ob_due()) { $r = ob_sync($by); $log[] = 'hàng chờ gửi ' . ($r['n'] ?? 0) . ', còn ' . ($r['left'] ?? 0) . (!empty($r['err']) ? ' lỗi: ' . $r['err'] : ''); }
            ob_cleanup();
        } catch (Throwable $e) { $log[] = 'hàng chờ lỗi: ' . $e->getMessage(); }
        // KPI: chốt điểm ngày hôm qua, dò lại việc nộp trễ, bị trả làm lại
        try { kp_run(); } catch (Throwable $e) { $log[] = 'kpi lỗi: ' . $e->getMessage(); }
        // Lịch sử sửa → tab ẩn "Lịch sử" của từng OS
        try {
            if (ls_due()) { $r = ls_sync(); $log[] = 'lịch sử gửi ' . $r['n'] . ($r['err'] ? ' lỗi: ' . $r['err'] : ''); }
        } catch (Throwable $e) { $log[] = 'lịch sử lỗi: ' . $e->getMessage(); }
        if ($log) @file_put_contents(DATA . '/auto.json', json_encode(['check' => time(), 'ran' => time(), 'log' => $log], JSON_UNESCAPED_UNICODE));
    } finally { flock($lk, LOCK_UN); fclose($lk); }
    return $log;
}

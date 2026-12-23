<?php
declare(strict_types=1);
/**
 * Cổng cho Javis (bé My, trợ lý Zalo/Facebook trên máy chị) báo khách lên noibo.
 * Không đăng nhập: dùng khoá riêng X-Javis-Key, chị tạo ở Phòng AI › Cài đặt (máy chủ chỉ giữ bản băm).
 *   GET  javis-api.php?a=ping          kiểm khoá
 *   POST javis-api.php?a=ai_jobs, ai_done   nhận việc và trả kết quả Phòng AI
 *   POST javis-api.php?a=lead          {name, phone, kind, need, contact, note, channel}
 * Khách đoàn (trường, mầm non, nhóm trẻ, công ty...) vào Sales Pipeline, Phụ trách "AI chăm sóc",
 * Sale bấm nhận như khách AI khác. Cùng số điện thoại trong 24 giờ thì không tạo trùng, trả mã cũ.
 */
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/sale.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function jv_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

const JV_BY = 'Javis (bé My)';
const JV_DAY_MAX = 60;

$hash = (string) (jload('javis_key', [])['hash'] ?? '');
$key = (string) ($_SERVER['HTTP_X_JAVIS_KEY'] ?? '');
if ($hash === '' || $key === '' || !hash_equals($hash, hash('sha256', $key))) jv_out(['ok' => false, 'error' => 'Sai khoá Javis'], 403);

$a = $_GET['a'] ?? '';
if ($a === 'ping') jv_out(['ok' => true, 'name' => JV_BY]);
// 23/12: Javis nhận việc Phòng AI giao cho ChatGPT, Gemini rồi trả kết quả (tài khoản chị đã đăng nhập trên máy, không dùng khoá API)
if (in_array($a, ['ai_jobs', 'ai_done'], true) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    require_once __DIR__ . '/app/ai.php';
    $b = json_decode((string) file_get_contents('php://input'), true) ?: [];
    try {
        if ($a === 'ai_jobs') {
            $on = array_values(array_intersect(['ChatGPT', 'Gemini'], (array) ($b['ready'] ?? [])));
            ai_seen('javis', ['ready' => $on, 'note' => mb_substr((string) ($b['note'] ?? ''), 0, 200)]);
            ai_sync();
            jv_out(['ok' => true, 'jobs' => $on ? ai_take($on, 'Javis', true, 2) : []]);
        }
        $r = ai_done((string) ($b['code'] ?? ''), ['ChatGPT', 'Gemini'], 'Javis', (string) ($b['text'] ?? ''), array_filter((array) ($b['images'] ?? []), 'is_string'), (string) ($b['link'] ?? ''), (string) ($b['error'] ?? ''));
        ai_sync();
        jv_out(['ok' => true] + $r);
    } catch (Throwable $e) { jv_out(['ok' => false, 'error' => $e->getMessage()], 400); }
}
if ($a !== 'lead' || $_SERVER['REQUEST_METHOD'] !== 'POST') jv_out(['ok' => false, 'error' => 'Không có lệnh này'], 404);

$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$s = fn(string $k, int $n) => mb_substr(trim(preg_replace('/\s+/u', ' ', (string) ($b[$k] ?? ''))), 0, $n);
$name = $s('name', 150);
$phone = preg_replace('/[^\d+]/', '', $s('phone', 40));
$kind = $s('kind', 60);
$channel = $s('channel', 30) ?: 'Zalo';
if (mb_strlen($name) < 3) jv_out(['ok' => false, 'error' => 'Thiếu tên khách hoặc tên trường'], 400);

try {
    $res = ob_locked(function () use ($name, $phone) {
        $log = jload('javis_leads', []);
        $now = time();
        $log = array_values(array_filter($log, fn($r) => $now - (int) ($r['t'] ?? 0) < 7 * 86400));
        $today = array_filter($log, fn($r) => $now - (int) $r['t'] < 86400);
        foreach ($today as $r) {
            if (($phone !== '' && ($r['phone'] ?? '') === $phone) || ($phone === '' && ($r['name'] ?? '') === $name)) return ['dup' => $r['code']];
        }
        if (count($today) >= JV_DAY_MAX) throw new RuntimeException('Javis đã báo quá ' . JV_DAY_MAX . ' khách trong 24 giờ, tạm dừng để chị kiểm');
        return ['log' => $log];
    });
    if (isset($res['dup'])) jv_out(['ok' => true, 'code' => $res['dup'], 'dup' => true]);

    $at = ob_now()->format('H:i d/m');
    $args = ['action' => 'lead', 'by' => JV_BY, 'name' => $name, 'phone' => $phone, 'segment' => $kind,
        'need' => $s('need', 300), 'owner' => QS_AI_OWNER, 'next' => 'Gọi lại ngay: khách nhắn ' . $channel . ' lúc ' . $at,
        'source' => $channel . ' · bé My', 'note' => $s('note', 500), 'contact' => $s('contact', 120)];
    if (!ob_on('sale')) jv_out(['ok' => false, 'error' => 'noibo chưa nối Google Sheets'], 503);
    $r = qs_lead($args, JV_BY);
    ob_locked(function () use ($r, $name, $phone) {
        $log = array_values(array_filter(jload('javis_leads', []), fn($x) => time() - (int) ($x['t'] ?? 0) < 7 * 86400));
        $log[] = ['t' => time(), 'code' => $r['code'], 'name' => $name, 'phone' => $phone];
        jsave('javis_leads', $log);
    });
    cache_stale();
    jv_out(['ok' => true, 'code' => $r['code']]);
} catch (RuntimeException $e) {
    jv_out(['ok' => false, 'error' => $e->getMessage()], 400);
}

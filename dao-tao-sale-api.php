<?php
declare(strict_types=1);
// Bài học Đào tạo Sale: đọc, lưu bài của mình; người chấm đọc hết và ghi kết quả.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/dts.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-LiteSpeed-Cache-Control: no-cache');
function out(array $d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }

$u = current_user();
if (!$u) out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!dts_learn($u)) out(['ok' => false, 'error' => 'Chưa có quyền'], 403);
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
session_write_close();
$raw = $post ? (string) file_get_contents('php://input', false, null, 0, 300001) : '';
if (strlen($raw) > 300000) out(['ok' => false, 'error' => 'Bài quá dài'], 413);
$b = json_decode($raw, true);
$a = (string) ($_GET['a'] ?? '');
$uid = dts_uid($u);
$adm = dts_admin($u);
try {
    if (!$post && $a === 'get') {
        $d = jload('dts', []);
        $mine = fn($c) => isset($d[$c][$uid]) ? [$uid => $d[$c][$uid]] : [];
        out(['ok' => true, 'adm' => $adm, 'mo' => dts_open('index.html') !== null, 'bai' => (object) ($adm ? ($d['bai'] ?? []) : $mine('bai')), 'duyet' => (object) ($adm ? ($d['duyet'] ?? []) : $mine('duyet')), 'ten' => (object) ($adm ? ($d['ten'] ?? []) : [])]);
    }
    if ($post && $a === 'key' && ($u['role'] ?? '') === 'chi') {
        $k = strtolower(trim((string) ($b['key'] ?? '')));
        if (dts_open('index.html', $k) === null) out(['ok' => false, 'error' => 'Mã chưa đúng, chép lại đủ mã nha.'], 400);
        jsave('dts_key', ['key' => $k]);
        out(['ok' => true]);
    }
    if ($post && $a === 'bai' && is_array($b)) { // ai cũng chỉ lưu được bài của chính mình
        $v = array_intersect_key($b, array_flip(['muc', 'hen', 'tap', 'tx', 'st', 'xem']));
        $v['ten'] = (string) $u['name'];
        dts_put('bai', $uid, $v, (string) $u['name']);
        out(['ok' => true]);
    }
    if ($post && $a === 'duyet' && $adm && is_array($b)) {
        $id = (string) ($b['id'] ?? '');
        if (!preg_match('/^[a-f0-9]{16}$/', $id) || !isset(jload('dts', [])['bai'][$id])) out(['ok' => false, 'error' => 'Không thấy bài'], 404);
        $muc = [];
        foreach ((array) ($b['muc'] ?? []) as $i => $m) if (preg_match('/^[1-7]$/', (string) $i) && is_array($m)) $muc[$i] = ['ok' => !empty($m['ok']), 'y' => mb_substr((string) ($m['y'] ?? ''), 0, 2000), 'at' => (int) ($m['at'] ?? 0), 'boi' => (string) ($m['boi'] ?? $u['name'])];
        dts_put('duyet', $id, ['muc' => (object) $muc]);
        out(['ok' => true]);
    }
    out(['ok' => false, 'error' => 'Không làm được việc này'], 400);
} catch (Throwable $e) { out(['ok' => false, 'error' => $e->getMessage()], 500); }

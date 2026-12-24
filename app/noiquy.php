<?php
declare(strict_types=1);
/**
 * Nội quy nhân sự (chị dặn 24/12/2026). Nội dung hai thứ tiếng ở app/noi-quy.json, trang đọc: noi-quy.php.
 * Ai đã đọc và đồng ý: data/noiquy.json {số điện thoại: {ver, at, name}}. Tăng "ver" trong noi-quy.json thì mọi người được nhắc đọc lại.
 */
function nq_doc(): array
{
    static $d = null;
    if ($d === null) {
        require_once __DIR__ . '/viec.php';
        $c = qv_leave_cfg();
        $raw = strtr((string) file_get_contents(__DIR__ . '/noi-quy.json'), ['{days}' => (string) $c['days'], '{max}' => (string) $c['max']]);
        $d = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    }
    return $d;
}

/** Người này còn phải đọc bản đang áp dụng không. Chị là người ban hành nên không cần. */
function nq_can_doc(array $u): bool
{
    return ($u['role'] ?? '') !== 'chi' && (jload('noiquy', [])[$u['phone']]['ver'] ?? '') !== nq_doc()['ver'];
}

function nq_dong_y(array $u, string $ver): void
{
    if ($ver !== nq_doc()['ver']) throw new RuntimeException('Nội quy vừa có bản mới, tải lại trang rồi đọc lại nha');
    $lk = fopen(DATA . '/noiquy.lock', 'c');
    if (!$lk || !flock($lk, LOCK_EX)) throw new RuntimeException('Máy chủ đang bận, thử lại nha');
    try {
        $all = jload('noiquy', []);
        $all[$u['phone']] = ['ver' => $ver, 'at' => ob_stamp(), 'name' => (string) $u['name']];
        jsave('noiquy', $all);
    } finally { flock($lk, LOCK_UN); fclose($lk); }
}

/** Ai đã đọc, ai chưa: chị và người kiểm việc (quản lý vận hành) xem. */
function nq_danh_sach(): array
{
    $ok = jload('noiquy', []); $ver = nq_doc()['ver']; $out = [];
    foreach (users() as $phone => $x) {
        if (empty($x['active']) || ($x['role'] ?? '') === 'chi') continue;
        $r = $ok[$phone] ?? null;
        $out[] = ['name' => (string) $x['name'], 'at' => $r && $r['ver'] === $ver ? $r['at'] : ''];
    }
    usort($out, fn($a, $b) => [$a['at'] !== '', $a['name']] <=> [$b['at'] !== '', $b['name']]);
    return $out;
}

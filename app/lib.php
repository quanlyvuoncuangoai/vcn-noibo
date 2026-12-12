<?php
/**
 * VCN Nội bộ · thư viện chung: cấu hình, đăng nhập, phân quyền, bộ nhớ đệm dữ liệu.
 */
declare(strict_types=1);

const ROOT = __DIR__ . '/..';
const DATA = ROOT . '/data';

const ROLES = [
    'chi'      => 'Chị (quản trị)',
    'sale'     => 'Sale · Phát triển SP',
    'dieuhanh' => 'Điều hành · Vận hành',
];

/** Quyền chi tiết. Chị tick cho từng người ở trang Quản trị; chưa tick thì theo vai trò. */
const PERMS = [
    'dinhhuong'  => 'Xem định hướng, dự án',
    'lich'       => 'Xem lịch đoàn và khách lẻ',
    'khach'      => 'Xem pipeline, khách cần chăm',
    'vuon'       => 'Xem khu vườn',
    'viec'       => 'Cập nhật việc, gửi báo cáo',
    'viec_all'   => 'Xem việc của cả nhà',
    'thuchi'     => 'Nhập thu chi',
    'thuchi_all' => 'Xem thu chi của cả nhà',
    'duyetchi'   => 'Duyệt đề nghị chi, báo đã thanh toán',
    'quantri'    => 'Quản trị người dùng',
];

const ROLE_PERMS = [
    'chi'      => ['dinhhuong', 'lich', 'khach', 'vuon', 'viec', 'viec_all', 'thuchi', 'thuchi_all', 'duyetchi', 'quantri'],
    'sale'     => ['dinhhuong', 'lich', 'khach', 'vuon', 'viec', 'viec_all', 'thuchi'],
    'dieuhanh' => ['dinhhuong', 'lich', 'vuon', 'viec', 'viec_all', 'thuchi'],
];

function perms_of(array $u): array
{
    if (($u['role'] ?? '') === 'chi') return ROLE_PERMS['chi'];
    $p = $u['perms'] ?? ROLE_PERMS[$u['role']] ?? [];
    return array_values(array_intersect(array_keys(PERMS), $p));
}

function can(array $u, string $perm): bool { return in_array($perm, perms_of($u), true); }

function cfg(string $k, $default = null)
{
    static $c = null;
    if ($c === null) {
        $file = ROOT . '/config.php';
        $c = is_file($file) ? require $file : [];
    }
    return $c[$k] ?? $default;
}

/* ---------- lưu trữ JSON nhỏ ---------- */

function jload(string $name, $default = [])
{
    $f = DATA . "/$name.json";
    if (!is_file($f)) return $default;
    $v = json_decode((string) file_get_contents($f), true);
    return $v ?? $default;
}

function jsave(string $name, $value): void
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $f = DATA . "/$name.json";
    $tmp = $f . '.' . bin2hex(random_bytes(4));
    file_put_contents($tmp, json_encode($value, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    rename($tmp, $f);
}

/* ---------- phiên đăng nhập ---------- */

function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $days = 30;
    ini_set('session.gc_maxlifetime', (string) ($days * 86400));
    session_name('vcn_noibo');
    session_set_cookie_params([
        'lifetime' => $days * 86400,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    $dir = DATA . '/sessions';
    if (!is_dir($dir)) mkdir($dir, 0700, true);
    session_save_path($dir);
    session_start();
}

function norm_phone(string $p): string
{
    $p = preg_replace('/\D/', '', $p) ?? '';
    if (str_starts_with($p, '84')) $p = '0' . substr($p, 2);
    return $p;
}

function users(): array { return jload('users', []); }

function current_user(): ?array
{
    start_session();
    $phone = $_SESSION['phone'] ?? null;
    if (!$phone) return null;
    $u = users()[$phone] ?? null;
    if (!$u || empty($u['active']) || ($u['ver'] ?? 0) !== ($_SESSION['ver'] ?? -1)) return null;
    $u['phone'] = $phone;
    return $u;
}

function login(string $phone, string $pin): array
{
    $phone = norm_phone($phone);
    $tries = jload('tries', []);
    $t = $tries[$phone] ?? ['n' => 0, 'until' => 0];
    if ($t['until'] > time()) {
        return [false, 'Nhập sai nhiều lần. Thử lại sau ' . ceil(($t['until'] - time()) / 60) . ' phút.'];
    }
    $u = users()[$phone] ?? null;
    if (!$u || empty($u['active']) || !password_verify($pin, $u['pin'])) {
        $t['n']++;
        if ($t['n'] >= 5) { $t = ['n' => 0, 'until' => time() + 15 * 60]; }
        $tries[$phone] = $t;
        jsave('tries', $tries);
        return [false, 'Số điện thoại hoặc mã PIN chưa đúng.'];
    }
    unset($tries[$phone]);
    jsave('tries', $tries);
    start_session();
    session_regenerate_id(true);
    $_SESSION['phone'] = $phone;
    $_SESSION['ver'] = $u['ver'] ?? 0;
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return [true, ''];
}

function logout(): void
{
    start_session();
    $_SESSION = [];
    session_destroy();
}

function csrf_ok(): bool
{
    start_session();
    $h = $_SERVER['HTTP_X_CSRF'] ?? '';
    return !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $h);
}

function save_user(string $phone, string $name, string $role, ?string $pin, bool $active, ?array $perms = null): void
{
    $phone = norm_phone($phone);
    if (strlen($phone) < 9) throw new RuntimeException('Số điện thoại chưa đúng');
    if (!isset(ROLES[$role])) throw new RuntimeException('Vai trò chưa đúng');
    $all = users();
    $u = $all[$phone] ?? ['ver' => 0];
    if ($pin !== null && $pin !== '') {
        if (!preg_match('/^\d{4,8}$/', $pin)) throw new RuntimeException('Mã PIN là 4 đến 8 chữ số');
        $u['pin'] = password_hash($pin, PASSWORD_DEFAULT);
        $u['ver'] = ($u['ver'] ?? 0) + 1; // đổi PIN thì đăng xuất các máy cũ
    }
    if (empty($u['pin'])) throw new RuntimeException('Người mới cần mã PIN');
    if (!$active && ($u['active'] ?? false)) $u['ver'] = ($u['ver'] ?? 0) + 1;
    $u['name'] = trim($name) ?: $phone;
    $u['role'] = $role;
    $u['active'] = $active;
    if ($perms !== null) $u['perms'] = array_values(array_intersect(array_keys(PERMS), $perms));
    $all[$phone] = $u;
    jsave('users', $all);
}

/* ---------- dữ liệu từ Google Sheets (qua Apps Script) ---------- */

function sheet_data(bool $force = false): array
{
    $cache = jload('cache', null);
    $ttl = (int) cfg('cache_seconds', 300);
    if (!$force && $cache && (time() - ($cache['_at'] ?? 0)) < $ttl) return $cache;

    $url = cfg('api_url');
    if (!$url) {
        $demo = jload('demo', []);
        $demo['_at'] = time();
        $demo['_demo'] = true;
        return $demo;
    }
    try {
        $res = api_call('GET', ['what' => 'all']);
        $res['_at'] = time();
        jsave('cache', $res);
        return $res;
    } catch (Throwable $e) {
        if ($cache) { $cache['_stale'] = $e->getMessage(); return $cache; }
        throw $e;
    }
}

function api_call(string $method, array $params = [], ?array $body = null): array
{
    $url = cfg('api_url') . '?' . http_build_query($params + ['key' => cfg('api_key')]);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true, // Apps Script chuyển hướng sang googleusercontent
        CURLOPT_TIMEOUT => 60,
    ]);
    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_UNICODE));
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        // Apps Script trả 302 sau POST; phải đi tiếp bằng GET
        curl_setopt($ch, CURLOPT_POSTREDIR, 0);
    }
    $raw = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) throw new RuntimeException('Không kết nối được Google: ' . $err);
    $j = json_decode((string) $raw, true);
    if (!is_array($j)) throw new RuntimeException('Google trả về dữ liệu lạ');
    if (empty($j['ok'])) throw new RuntimeException($j['error'] ?? 'Lỗi không rõ');
    return $j['data'];
}

/** Lọc dữ liệu theo vai trò trước khi gửi xuống trình duyệt. */
function data_for(array $u, array $d): array
{
    if (!can($u, 'thuchi_all')) {
        $mine = fn($r) => trim((string) ($r['Người nhập'] ?? '')) === $u['name'];
        $d['quick'] = can($u, 'thuchi') ? array_values(array_filter($d['quick'] ?? [], $mine)) : [];
        $d['requests'] = can($u, 'thuchi') ? array_values(array_filter($d['requests'] ?? [], fn($r) => trim((string) ($r['Người yêu cầu'] ?? '')) === $u['name'])) : [];
    }
    if (!can($u, 'quantri')) {
        $d['feedback'] = array_values(array_filter($d['feedback'] ?? [], fn($r) => trim((string) ($r['Người gửi'] ?? '')) === $u['name']));
    }
    if (!can($u, 'khach')) unset($d['pipeline'], $d['care']);
    if (!can($u, 'dinhhuong')) $d['projects'] = [];
    if (!can($u, 'lich')) unset($d['bookings'], $d['walkins']);
    if (!can($u, 'vuon')) unset($d['areas'], $d['garden']);
    return $d;
}

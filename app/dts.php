<?php
declare(strict_types=1);
/**
 * Đào tạo Sale (chị dặn 22/12): trang học có clip, bài tập, tập báo giá bằng mã trường riêng.
 * Kho mã GitHub đang công khai mà nội dung có mức giảm giá, hoa hồng, nên app/dts/*.bin là bản khoá (AES-256-GCM).
 * Khoá chỉ nằm ở data/dts_key.json trên máy chủ, chị dán một lần khi mở trang. Đóng gói: tools/dao-tao-sale/pack.php.
 * Bài của từng người: data/dts.json {bai:{mã:{...}}, duyet:{mã:{...}}, ten:{mã:tên}}.
 */
const DTS_DIR = __DIR__ . '/dts';
const DTS_TYPES = ['html' => 'text/html; charset=utf-8', 'mp4' => 'video/mp4', 'jpg' => 'image/jpeg'];

/** Bộ bài thứ hai (chị dặn 23/12): Quầy, Quản lý vận hành, và bài làm vườn để quản lý dạy lại cho đội. Cùng khoá, ở app/dtv, mở bằng dao-tao-vuon.php. */
const DTV_DIR = __DIR__ . '/dtv';

function dts_open(string $name, ?string $hex = null, string $dir = DTS_DIR): ?string
{
    $hex ??= (string) (jload('dts_key', [])['key'] ?? '');
    if (!preg_match('/^[a-f0-9]{64}$/', $hex) || !preg_match('/^[a-z0-9-]+\.(html|mp4|jpg)$/', $name)) return null;
    $b = @file_get_contents("$dir/$name.bin");
    if ($b === false || strlen($b) < 29) return null;
    $t = openssl_decrypt(substr($b, 28), 'aes-256-gcm', hex2bin($hex), OPENSSL_RAW_DATA, substr($b, 0, 12), substr($b, 12, 16), $name);
    return $t === false ? null : $t;
}

/** Phần nào hiện ở trang Đào tạo Vườn: theo vị trí của người học; chị và Phòng Vận hành thấy hết. */
function dtv_bo(array $u): array
{
    if (dts_admin($u)) return ['quay', 'vh', 'lam', 'chung'];
    require_once __DIR__ . '/nhansu.php';
    $vt = (string) (ns_me($u, ns_data(false)['staff'] ?? [])['Mã vị trí chính'] ?? '');
    $b = $vt === 'VT01' ? ['quay', 'vh', 'lam'] : ($vt === 'VT02' ? ['quay'] : []);
    return [...$b, 'chung'];
}

/** Ai học tới đâu ở Đào tạo Vườn: {mã NS: {mã bài: [đã làm, tổng câu, câu đúng]}}. */
function dtv_by_ns(array $staff): array
{
    $d = jload('dtv', []); $o = [];
    foreach (users() as $phone => $x) {
        if (empty($x['active'])) continue;
        $id = (string) (ns_me($x, $staff)['Mã nhân sự'] ?? ''); if ($id === '') continue;
        $o[$id] = (object) ($d[dts_uid(['phone' => (string) $phone] + $x)]['kq'] ?? []);
    }
    return $o;
}

function dts_learn(array $u): bool { return can($u, 'phong_sale') || dts_admin($u); }
/** Người chấm bài: chị và người có quyền Phòng Vận hành. */
function dts_admin(array $u): bool { return ($u['role'] ?? '') === 'chi' || can($u, 'phong_vanhanh'); }
/** Mã người học, không lộ số điện thoại ra trang. */
function dts_uid(array $u): string { return substr(hash('sha256', 'dts|' . $u['phone']), 0, 16); }

/**
 * Tình trạng 7 phần theo mã nhân sự, để Phòng Nhân sự thấy từng người học tới đâu (chị dặn 22/12).
 * Người chưa có tài khoản thì không có dòng. Trả {mã NS: {quyen: mở được bài, muc: {1..7: dat | lai | cho}}}.
 * Ghép tài khoản với hồ sơ theo tên; tên không ghép được thì theo số điện thoại đăng nhập.
 */
function dts_by_ns(array $staff): array
{
    $tel = fn($p) => ltrim(norm_phone((string) $p), '0');
    $d = jload('dts', []);
    $o = [];
    foreach (users() as $phone => $x) {
        if (empty($x['active'])) continue;
        $x['phone'] = (string) $phone;
        $s = ns_me($x, $staff);
        if (!$s && $tel($phone) !== '') {
            $hit = array_values(array_filter($staff, fn($r) => $tel($r['Số điện thoại'] ?? '') === $tel($phone)));
            if (count($hit) === 1) $s = $hit[0];
        }
        $id = (string) ($s['Mã nhân sự'] ?? '');
        if ($id === '') continue;
        $uid = dts_uid($x);
        $r = $o[$id] ?? ['quyen' => false, 'muc' => []];
        $r['quyen'] = $r['quyen'] || dts_learn($x);
        for ($i = 1; $i <= 7; $i++) {
            $n = $d['bai'][$uid]['muc'][$i] ?? null;
            $g = ((array) ($d['duyet'][$uid]['muc'] ?? []))[$i] ?? null;
            if (!$n && !$g) continue;
            $at = is_array($n) && is_numeric($n['at'] ?? null) ? (int) $n['at'] : 0;
            // Đã chấm chưa đạt mà nộp lại sau lúc chấm thì về chờ chấm
            $r['muc'][$i] = !empty($g['ok']) ? 'dat' : ($g && !($at && $at > (int) ($g['at'] ?? 0)) ? 'lai' : 'cho');
        }
        $o[$id] = $r;
    }
    return array_map(fn($r) => ['quyen' => $r['quyen'], 'muc' => (object) $r['muc']], $o);
}

function dts_put(string $col, string $id, array $v, string $name = ''): void
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $lk = fopen(DATA . '/dts.lock', 'c');
    if (!$lk || !flock($lk, LOCK_EX)) throw new RuntimeException('Máy chủ đang bận, thử lại nha');
    try {
        $d = jload('dts', []);
        $d[$col][$id] = $v;
        if ($name !== '') $d['ten'][$id] = $name;
        jsave('dts', $d);
    } finally { flock($lk, LOCK_UN); fclose($lk); }
}

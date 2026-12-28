<?php
/**
 * VCN Nội bộ · thư viện chung: cấu hình, đăng nhập, phân quyền, bộ nhớ đệm dữ liệu.
 */
declare(strict_types=1);

const ROOT = __DIR__ . '/..';
const DATA = ROOT . '/data';

require_once __DIR__ . '/outbox.php';
require_once __DIR__ . '/auto.php';
require_once __DIR__ . '/lichsu.php';
require_once __DIR__ . '/quyen.php';
require_once __DIR__ . '/kpi.php';

const ROLES = [
    'chi'      => 'Chị (quản trị)',
    'sale'     => 'Sale',
    'dieuhanh' => 'Điều hành · Vận hành',
];

/** Bộ phận trong tab Bảng việc mà mỗi vai trò phụ trách (rỗng = tất cả). */
const ROLE_DEPTS = [
    'chi'      => [],
    'sale'     => ['Sale'],
    'dieuhanh' => ['Điều hành', 'Chăm vườn', 'Kho & mua hàng', 'Quản lý'],
];

/** Quyền chi tiết. Chị tick cho từng người ở trang Quản trị; chưa tick thì theo vai trò.
 *  Nhóm (trước dấu |) chỉ để hiển thị trong Quản trị. */
const PERMS = [
    'dinhhuong'     => 'Định hướng|Xem định hướng, dự án chiến lược',
    'dh_tao'        => 'Định hướng|Tạo chiến lược, dự án mới và thêm KPI',
    'lich_doan'     => 'Lịch & khách|Xem lịch đoàn trường',
    'lich_le'       => 'Lịch & khách|Xem lịch khách lẻ & gia đình',
    'lien_he'       => 'Lịch & khách|Xem SĐT, Zalo của khách',
    'tien_khach'    => 'Lịch & khách|Xem tiền tổng, cọc, còn lại của khách',
    'khach'         => 'Lịch & khách|Xem khách đang theo đuổi (pipeline)',
    'cham_khach'    => 'Lịch & khách|Xem khách cần chăm lại, sửa SĐT, tình trạng, lưu ý',
    'them_khach'    => 'Lịch & khách|Thêm khách mới vào Sales Pipeline',
    'quet_don'      => 'Lịch & khách|Quét mã QR vé của khách, xem đơn gồm những gì',
    'vuon'          => 'Khu vườn|Xem tình trạng khu vườn',
    'vuon_sua'      => 'Khu vườn|Sửa tình trạng khu, ghi vấn đề',
    'viec'          => 'Việc|Xem và cập nhật việc của mình',
    'viec_all'      => 'Việc|Xem việc của cả nhà và bộ lọc (không có thì chỉ thấy việc của mình)',
    'viec_sua_khac' => 'Việc|Cập nhật việc của người khác',
    'giao_viec'     => 'Việc|Thêm việc mới, sửa việc do mình giao',
    'dinh_kem'      => 'Việc|Đính kèm ảnh, file vào báo cáo',
    'viec_kiem'     => 'Việc|Kiểm tra việc cả nhà đã nộp: duyệt Hoàn thành hoặc trả Làm lại',
    'thuchi'        => 'Thu chi|Nhập nhanh thu chi',
    'thuchi_all'    => 'Thu chi|Xem thu chi của cả nhà',
    'denghi'        => 'Thu chi|Tạo đề nghị chi, tạm ứng, đề nghị sửa',
    'denghi_all'    => 'Thu chi|Xem đề nghị chi của cả nhà',
    'duyetchi'      => 'Thu chi|Duyệt hoặc từ chối đề nghị chi',
    'thanhtoan'     => 'Thu chi|Báo đã thanh toán',
    'suco'          => 'Sự cố|Ghi sự cố, vấn đề xảy ra',
    'suco_all'      => 'Sự cố|Xem sự cố của cả nhà',
    'suco_xuly'     => 'Sự cố|Cập nhật cách xử lý, đóng sự cố',
    'gopy'          => 'Góp ý|Gửi góp ý hệ thống',
    'gopy_all'      => 'Góp ý|Xem góp ý của cả nhà',
    'phong_sale'    => 'Các phòng|Vào Phòng Sale: khách, báo giá, lịch khách, hoa hồng',
    'phong_vanhanh' => 'Các phòng|Vào Phòng Vận hành: ngày đón, checklist, khu vườn, sự cố',
    'phongban'      => 'Các phòng|Vào Phòng Kế hoạch: tải việc từng bộ phận, việc trễ, lịch nghỉ',
    'chienluoc'     => 'Các phòng|Vào Phòng Chiến lược: ý tưởng, emergent, quyết định',
    'sanpham'       => 'Các phòng|Vào Phòng Sản phẩm: giá vốn, biên, phát triển sản phẩm, bán hàng',
    'marketing'     => 'Các phòng|Vào Phòng Marketing: chiến dịch, nội dung, quảng cáo, ghi Marketing OS',
    'taichinh'      => 'Các phòng|Vào Phòng Tài chính: dự toán dự án, thực chi, lợi nhuận, sổ thu chi, công nợ',
    'phong_nhansu'  => 'Các phòng|Vào Phòng Nhân sự: hồ sơ, đánh giá, chấm công, đào tạo, nghỉ phép, nghỉ việc',
    'phong_ai'      => 'Các phòng|Vào Phòng AI: ghi yêu cầu cho Claude, hỏi ChatGPT, Gemini (khoá do chị dán)',
    'nhansu_luong'  => 'Nhân sự|Xem và nhập lương, thưởng, khoản trả thêm của cả nhà',
    'nhansu_hnv'    => 'Nhân sự|Xem danh sách nhân sự và lịch; thêm, sửa thời vụ và hoạt náo viên (thấy lương thời vụ, không thấy lương nhân sự cố định)',
    'quay_ban'      => 'Quầy bán hàng|Bán hàng ở quầy: lập hoá đơn, thu tiền mặt, QR chuyển khoản, in bill',
    'quay_huy'      => 'Quầy bán hàng|Huỷ hoá đơn (phải ghi lý do, ai huỷ lúc nào đều lưu)',
    'quay_chot'     => 'Quầy bán hàng|Chốt quầy cuối ngày: đếm tiền két, ghi lý do nếu lệch',
    'quay_kho'      => 'Quầy bán hàng|Kho nguyên liệu: nhập hàng, kiểm kho, xuất huỷ',
    'quytrinh_sua'  => 'Quy trình|Chủ quản: tạo, sửa, cho chạy hoặc tạm dừng quy trình của bộ phận mình',
    'quantri'       => 'Quản trị|Thêm, khoá người dùng, đặt PIN và quyền',
];

const ROLE_PERMS = [
    'chi'      => ['dinhhuong', 'lich_doan', 'lich_le', 'lien_he', 'tien_khach', 'khach', 'cham_khach', 'them_khach', 'quet_don', 'vuon', 'vuon_sua', 'viec', 'viec_all', 'viec_kiem',
                   'viec_sua_khac', 'giao_viec', 'dinh_kem', 'thuchi', 'thuchi_all', 'denghi', 'denghi_all', 'duyetchi', 'thanhtoan', 'suco', 'suco_all', 'suco_xuly',
                   'gopy', 'gopy_all', 'phong_sale', 'phong_vanhanh', 'phongban', 'chienluoc', 'sanpham', 'marketing', 'taichinh', 'phong_nhansu', 'nhansu_luong', 'nhansu_hnv', 'quay_ban', 'quay_huy', 'quay_chot', 'quay_kho', 'quantri', 'dh_tao', 'phong_ai'],
    'sale'     => ['dinhhuong', 'lich_doan', 'lich_le', 'lien_he', 'tien_khach', 'khach', 'cham_khach', 'them_khach', 'quet_don', 'vuon', 'viec',
                   'dinh_kem', 'thuchi', 'denghi', 'suco', 'suco_all', 'suco_xuly', 'gopy', 'phong_sale'],
    'dieuhanh' => ['dinhhuong', 'lich_doan', 'lich_le', 'lien_he', 'quet_don', 'vuon', 'viec', 'giao_viec', 'dinh_kem', 'thuchi', 'denghi', 'suco', 'suco_all',
                   'suco_xuly', 'gopy', 'phong_vanhanh', 'nhansu_hnv'],
];

/** Quyền cũ (bản đầu) đổi sang quyền mới. */
const LEGACY_PERMS = ['lich' => ['lich_doan', 'lich_le', 'lien_he'], 'khach' => ['khach', 'cham_khach'], 'thuchi' => ['thuchi', 'denghi'],
    'duyetchi' => ['duyetchi', 'thanhtoan'], 'viec' => ['viec', 'dinh_kem']];

function perms_of(array $u): array
{
    if (($u['role'] ?? '') === 'chi') return ROLE_PERMS['chi'];
    $p = $u['perms'] ?? ROLE_PERMS[$u['role']] ?? [];
    if (!isset($u['permsVer'])) {
        foreach (LEGACY_PERMS as $old => $new) if (in_array($old, $p, true)) $p = array_merge($p, $new);
        $p[] = 'gopy';
    }
    if ((int) ($u['permsVer'] ?? 0) < 3) $p = array_merge($p, ['suco', 'suco_all', 'suco_xuly']);
    if ((int) ($u['permsVer'] ?? 0) < 4 && ($u['role'] ?? '') === 'dieuhanh') $p[] = 'giao_viec';
    // Bản 5: chỉ chị xem việc của cả nhà; nhân viên chỉ thấy việc của mình (chị bật lại được trong Quản trị)
    if ((int) ($u['permsVer'] ?? 0) < 5) $p = array_diff($p, ['viec_all']);
    // Chị dặn 14/12: Duy được sửa tình trạng khu vườn (Operation OS) đầy đủ
    if (person_key((string) ($u['name'] ?? '')) === 'duy') $p[] = 'vuon_sua';
    // Chị dặn 19/12: kiểm tra việc nhân viên nộp là việc của Duy (chị bỏ tick được trong Quản trị sau lần lưu quyền đầu)
    if ((int) ($u['permsVer'] ?? 0) < 10 && person_key((string) ($u['name'] ?? '')) === 'duy') $p[] = 'viec_kiem';
    // Chị duyệt 22/12: quản lý ca (Điều hành có Phòng Vận hành) coi lại việc cả nhà đã làm. Chị bỏ tick được trong Quản trị.
    if ((int) ($u['permsVer'] ?? 0) < 11 && ($u['role'] ?? '') === 'dieuhanh' && ((int) ($u['permsVer'] ?? 0) < 8 || in_array('phong_vanhanh', $p, true))) $p[] = 'viec_kiem';
    // Bản 6 (16/12): Sale thêm khách mới vào pipeline
    if ((int) ($u['permsVer'] ?? 0) < 6 && ($u['role'] ?? '') === 'sale') $p[] = 'them_khach';
    // Bản 7 (17/12): quản lý, quầy, sale đều quét được QR vé để xem đơn của khách
    if ((int) ($u['permsVer'] ?? 0) < 7) $p[] = 'quet_don';
    // Bản 8 (18/12): mỗi phòng một quyền riêng. Trước đây chỉ có 'phongban' (mọi phòng) nên Sale không vào được Phòng Sale.
    // Ai đã có 'phongban' giữ nguyên các phòng cũ; Sale mặc định vào Phòng Sale, Điều hành vào Phòng Vận hành.
    if ((int) ($u['permsVer'] ?? 0) < 8) {
        if (in_array('phongban', $p, true)) $p = array_merge($p, ['phong_sale', 'phong_vanhanh']);
        if (($u['role'] ?? '') === 'sale') $p[] = 'phong_sale';
        if (($u['role'] ?? '') === 'dieuhanh') $p[] = 'phong_vanhanh';
    }
    // Bản 9 (18/12): Phòng Nhân sự. Vận hành chỉ thấy, thêm hoạt náo viên (không thấy lương, hồ sơ người khác).
    if ((int) ($u['permsVer'] ?? 0) < 9 && ($u['role'] ?? '') === 'dieuhanh') $p[] = 'nhansu_hnv';
    // Trao quyền tạm (Phòng Nhân sự): còn hạn thì cộng thêm, hết hạn tự tắt
    $p = array_merge($p, qy_grants_of((string) ($u['phone'] ?? '')));
    return array_values(array_intersect(array_keys(PERMS), array_unique($p)));
}

/** Bộ phận của một người: chị tick ở Quản trị; chưa tick thì theo vai trò. Chị (quản trị) = tất cả (rỗng). */
function depts_of(array $u): array
{
    if (($u['role'] ?? '') === 'chi') return [];
    $d = $u['depts'] ?? null;
    return is_array($d) && $d ? array_values($d) : (ROLE_DEPTS[$u['role'] ?? ''] ?? []);
}

/** Phòng của quy trình mà người này được sửa (chủ quản). null = mọi phòng (chị). Bộ phận Task OS → phòng của quy trình. */
function wf_depts_of(array $u): ?array
{
    if (($u['role'] ?? '') === 'chi') return null;
    if (!can($u, 'quytrinh_sua')) return [];
    $map = ['Điều hành' => 'Vận hành', 'Chăm vườn' => 'Vận hành', 'Kho & mua hàng' => 'Vận hành', 'Quản lý' => 'Chung'];
    $out = [];
    foreach (depts_of($u) as $d) $out[] = $map[$d] ?? $d;
    return array_values(array_unique($out));
}

function can(array $u, string $perm): bool { return in_array($perm, perms_of($u), true); }

/** Tên ghi vào cột Người giao. Chị (quản trị) ghi là Chị Thương. */
/** Tên gọi để so người làm: chữ cuối, thường, bỏ dấu ("Nguyễn Văn Duy" → "duy", "Anh An" → "an"). */
function person_key(string $s): string
{
    $parts = preg_split('/\s+/u', trim($s));
    $w = mb_strtolower((string) end($parts));
    if (class_exists('Normalizer')) $w = preg_replace('/\p{Mn}/u', '', Normalizer::normalize($w, Normalizer::FORM_D));
    return str_replace('đ', 'd', $w);
}

/** Việc này có tên mình trong cột Người làm, hoặc do mình giao. */
function task_is_mine(array $u, array $t): bool
{
    $me = person_key((string) $u['name']);
    foreach (preg_split('/[,;\/+&]|\bvà\b| [-–] /u', (string) ($t['Người làm'] ?? '')) as $who)
        if (trim($who) !== '' && person_key($who) === $me) return true;
    $g = trim((string) ($t['Người giao'] ?? ''));
    if ($g !== '' && ($g === giver_name($u) || person_key($g) === $me)) return true;
    // 22/12 chị dặn: việc hằng ngày, định kỳ thì cả bộ phận đó thấy (Làm vườn, Sale…), không cần có tên trong Người làm
    if (in_array($t['Loại'] ?? '', ['Hằng ngày', 'Định kỳ'], true) && in_array(trim((string) ($t['Bộ phận'] ?? '')), depts_of($u), true)) return true;
    // 20/12 Duy góp ý: Vận hành phải thấy việc đã giao cho bên làm vườn, kho (các bộ phận Vận hành quản lý)
    return can($u, 'phong_vanhanh') && in_array(trim((string) ($t['Bộ phận'] ?? '')), VH_TASK_DEPTS, true);
}

/** Bộ phận Vận hành quản lý: người có quyền phong_vanhanh thấy hết việc của các bộ phận này. */
const VH_TASK_DEPTS = ['Điều hành', 'Vận hành', 'Chăm vườn', 'Kho & mua hàng'];

function giver_name(array $u): string { return ($u['role'] ?? '') === 'chi' ? 'Chị Thương' : (string) $u['name']; }

/** Được sửa, hủy một việc giao: chị sửa được hết; người khác chỉ việc do chính mình giao. */
function can_edit_task(array $u, array $t): bool
{
    if (($u['role'] ?? '') === 'chi') return true;
    // 23/12: Quản lý vận hành chỉnh việc lặp lại của đội vườn (đổi người làm…), trừ việc của chính mình
    if (($t['Loại'] ?? '') !== 'Việc giao') return kp_boss($u) && can($u, 'phong_vanhanh') && in_array($t['Bộ phận'] ?? '', VH_TASK_DEPTS, true) && !in_array($u['name'], kp_people((string) ($t['Người làm'] ?? ''), (string) ($t['Bộ phận'] ?? '')), true);
    return can($u, 'giao_viec') && ($t['Người giao'] ?? '') !== '' && ($t['Người giao'] ?? '') === giver_name($u);
}

/** 19/12 chị dặn: chỉ chị hoặc Vận hành (quyền phong_vanhanh) được hủy việc. */
function can_cancel_task(array $u): bool
{
    return ($u['role'] ?? '') === 'chi' || can($u, 'phong_vanhanh');
}

function cfg(string $k, $default = null)
{
    static $c = null;
    if ($c === null) {
        $file = ROOT . '/config.php';
        $c = is_file($file) ? require $file : [];
        // Kết nối Google lưu từ trang cài đặt (chị tự dán link và khoá), đè lên config.php
        $j = jload('config');
        foreach (['api_url', 'api_key'] as $n) if (!empty($j[$n])) $c[$n] = $j[$n];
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

function save_user(string $phone, string $name, string $role, ?string $pin, bool $active, ?array $perms = null, ?array $depts = null): void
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
    if ($perms !== null) { $u['perms'] = array_values(array_intersect(array_keys(PERMS), $perms)); $u['permsVer'] = 11; }
    if ($depts !== null) $u['depts'] = array_values(array_unique(array_filter(array_map(fn($x) => mb_substr(trim((string) $x), 0, 40), array_slice($depts, 0, 20)), 'strlen')));
    $all[$phone] = $u;
    jsave('users', $all);
}

/* ---------- dữ liệu từ Google Sheets (qua Apps Script) ---------- */

/** Sau khi ghi: chỉ đánh dấu bộ nhớ đệm cũ, lần đọc sau tự lấy mới (không bắt người dùng chờ tải lại cả hệ thống). */
function cache_stale(): void
{
    $c = jload('cache', null);
    if (is_array($c)) { $c['_at'] = 0; jsave('cache', $c); }
}

/**
 * Dữ liệu từ Google Sheets, có bộ nhớ đệm.
 * Không ép lấy mới: có bản cũ là trả liền (không bắt người dùng chờ ~10 giây); nếu bản cũ đã quá hạn
 * thì đánh dấu để lấy bản mới ngầm sau khi đã trả lời trình duyệt (xem refresh_after_reply).
 */
function sheet_data(bool $force = false): array
{
    $cache = jload('cache', null);
    $ttl = (int) cfg('cache_seconds', 300);
    if (!$force && $cache) {
        if ((time() - ($cache['_at'] ?? 0)) >= $ttl && cfg('api_url')) { $GLOBALS['need_refresh'] = true; $cache['_refreshing'] = true; }
        return proj_gone($cache);
    }
    return proj_gone(sheet_fetch($cache));
}

/** Dự án chị đã xoá trên web (data/chienluoc.json · state.pdel): ẩn khỏi mọi phòng ngay, không chờ Sheets. */
function proj_gone(array $d): array
{
    // Góp ý, sự cố chị đã cho xoá (app/xin-doi.php): Sheets giữ dòng, web ẩn theo mã
    if ($gone = jload('xin_doi', [])['del'] ?? [])
        foreach (['incidents' => 'Mã sự cố', 'feedback' => 'Mã góp ý'] as $l => $k)
            if (!empty($d[$l])) $d[$l] = array_values(array_filter($d[$l], fn($r) => !isset($gone[(string) ($r[$k] ?? '')])));
    $st = jload('chienluoc', [])['state'] ?? [];
    // Chiến lược chị xoá (23/12): Sheets giữ dòng, tên thêm "[Đã xoá]" để lấy lại được; web ẩn theo mã hoặc theo tên
    if (!empty($d['strategy']['years'])) {
        $sdel = $st['sdel'] ?? [];
        $d['strategy']['years'] = array_values(array_filter($d['strategy']['years'], fn($s) => !isset($sdel[(string) ($s['id'] ?? '')]) && !str_starts_with((string) ($s['name'] ?? ''), '[Đã xoá]')));
    }
    if (empty($d['projects'])) return $d;
    $del = $st['pdel'] ?? [];
    if (!$del) return $d;
    $d['projects'] = array_values(array_filter($d['projects'], fn($p) => !isset($del[(string) ($p['Project ID'] ?? '')])));
    return $d;
}

function sheet_fetch(?array $cache = null): array
{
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
        // Ghép các thay đổi còn chờ gửi (hàng chờ chung) lên bản vừa lấy, dưới khoá để không lỡ thay đổi vừa lưu
        return ob_locked(function () use ($res) {
            ob_overlay($res);
            // Cọc vé web khách gửi ảnh: chờ xác nhận / đã xác nhận (app/vecoc.php)
            if (is_file(__DIR__ . '/vecoc.php')) { require_once __DIR__ . '/vecoc.php'; try { vc_overlay($res); } catch (Throwable $e) { /* phụ */ } }
            jsave('cache', $res); return $res;
        });
    } catch (Throwable $e) {
        if ($cache) { $cache['_stale'] = $e->getMessage(); return $cache; }
        throw $e;
    }
}

/** Sau khi đã gửi trả lời: lấy bản mới từ Sheets (một lúc chỉ một lần chạy). */
function refresh_after_reply(): void
{
    // Hàng chờ các phòng đến hạn gửi Sheets (30 phút) thì gửi luôn ở đây, không cần cron Hostinger
    $sync = function_exists('auto_due') && (function_exists('fastcgi_finish_request') || function_exists('litespeed_finish_request')) && auto_due();
    if (empty($GLOBALS['need_refresh']) && !$sync) return;
    $need = !empty($GLOBALS['need_refresh']);
    $GLOBALS['need_refresh'] = false;
    // Nhả khoá phiên trước, để các yêu cầu khác của cùng người dùng không phải chờ lần lấy ngầm này
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
    ignore_user_abort(true);
    @set_time_limit($sync ? 300 : 90);
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    if ($sync) { try { auto_run(); } catch (Throwable $e) { /* lần sau thử lại */ } }
    if (!$need) return;
    $lk = fopen(DATA . '/refresh.lock', 'c');
    if (!$lk || !flock($lk, LOCK_EX | LOCK_NB)) return;
    try {
        $c = jload('cache', null);
        if (!$c || (time() - ($c['_at'] ?? 0)) >= (int) cfg('cache_seconds', 300)) sheet_fetch($c);
    } catch (Throwable $e) { /* lần sau thử lại */ }
    finally { flock($lk, LOCK_UN); fclose($lk); }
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
    if (!is_array($j)) { // ghi kèm vài chữ Google trả về để biết vì sao (trang lỗi, hết giờ chạy, cần cấp quyền…)
        $hint = trim((string) preg_replace('/\s+/u', ' ', strip_tags((string) preg_replace('#<(script|style)[^>]*>.*?</\1>#si', ' ', (string) $raw))));
        throw new RuntimeException('Google trả về dữ liệu lạ' . ($hint !== '' ? ': ' . mb_substr($hint, 0, 160) : ''));
    }
    if (empty($j['ok'])) throw new RuntimeException($j['error'] ?? 'Lỗi không rõ');
    return $j['data'];
}

/** Lọc dữ liệu theo vai trò trước khi gửi xuống trình duyệt. */
/**
 * Khách tới vườn hôm nay cho bên Làm vườn (không có quyền xem lịch khách): chỉ loại khách, số người, giờ tới.
 * Không gửi tên, số điện thoại, mã đặt chỗ hay tiền xuống máy. Người đã xem được lịch thì trả null.
 */
function guests_today(array $u, array $d): ?array
{
    if (!in_array('Chăm vườn', depts_of($u), true) || (can($u, 'lich_doan') && can($u, 'lich_le'))) return null;
    $day = (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('Y-m-d');
    $iso = fn(string $s): string => preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $s, $m) ? sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]) : substr($s, 0, 10);
    $num = fn(array $r, array $cols): int => array_sum(array_map(fn($c) => (int) preg_replace('/\D/', '', (string) ($r[$c] ?? '')), $cols));
    $out = [];
    foreach ($d['bookings'] ?? [] as $b) {
        if ($iso((string) ($b['Ngày trải nghiệm'] ?? '')) !== $day || preg_match('/huỷ|hủy|mất/iu', ($b['Giai đoạn'] ?? '') . ($b['Tình trạng cọc'] ?? ''))) continue;
        $out[] = ['k' => 'doan', 'n' => $num($b, ['Tổng khách']) ?: $num($b, ['Trẻ em', 'Người lớn']), 'at' => mb_substr((string) ($b['Giờ đến'] ?? ''), 0, 5)];
    }
    foreach ($d['walkins'] ?? [] as $w) {
        if ($iso((string) ($w['Ngày đến'] ?? '')) !== $day || preg_match('/huỷ|hủy/iu', ($w['Trạng thái'] ?? '') . ($w['Thanh toán'] ?? ''))) continue;
        $out[] = ['k' => 'le', 'n' => $num($w, ['Người lớn', 'Bé 3-12', 'Bé dưới 3']), 'at' => ''];
    }
    usort($out, fn($a, $b) => [$a['k'], $a['at']] <=> [$b['k'], $b['at']]);
    return $out;
}

function data_for(array $u, array $d): array
{
    $guests = guests_today($u, $d);
    if ($guests !== null) $d['guestsToday'] = $guests; else unset($d['guestsToday']);
    $mine = fn(string $col) => fn($r) => trim((string) ($r[$col] ?? '')) === $u['name'];
    if (!can($u, 'thuchi_all')) $d['quick'] = can($u, 'thuchi') ? array_values(array_filter($d['quick'] ?? [], $mine('Người nhập'))) : [];
    if (!can($u, 'denghi_all') && !can($u, 'duyetchi') && !can($u, 'thanhtoan')) {
        $d['requests'] = can($u, 'denghi') ? array_values(array_filter($d['requests'] ?? [], $mine('Người yêu cầu'))) : [];
    }
    if (!can($u, 'suco_all')) $d['incidents'] = can($u, 'suco') ? array_values(array_filter($d['incidents'] ?? [], $mine('Người ghi'))) : [];
    if (!can($u, 'gopy_all')) $d['feedback'] = can($u, 'gopy') ? array_values(array_filter($d['feedback'] ?? [], $mine('Người gửi'))) : [];
    if (!can($u, 'khach')) unset($d['pipeline']);
    if (!can($u, 'cham_khach')) unset($d['care']);
    if (!can($u, 'dinhhuong')) { $d['projects'] = []; unset($d['strategy'], $d['dh'], $d['projPerms'], $d['people']); }
    if (!can($u, 'thuchi_all') && !can($u, 'chienluoc')) unset($d['projMoney']);
    if (!can($u, 'chienluoc')) unset($d['ideas']);
    unset($d['fin']); // sổ tài chính đầy đủ chỉ Phòng Tài chính đọc (taichinh-api.php)
    // Việc chờ chị duyệt: chỉ chị thấy
    if (($u['role'] ?? '') !== 'chi') $d['tasks'] = array_values(array_filter($d['tasks'] ?? [], fn($t) => ($t['Loại'] ?? '') !== 'Chờ duyệt'));
    if (can($u, 'viec')) $d['doan'] = doan_days($d); else unset($d['doan']);
    if (!can($u, 'lich_doan')) unset($d['bookings']);
    if (!can($u, 'lich_le')) unset($d['walkins']);
    if (!can($u, 'khach')) unset($d['custlog'], $d['support']);
    if (!can($u, 'vuon')) unset($d['areas'], $d['garden']);
    // Lịch nghỉ: ai cũng thấy ai nghỉ ngày nào (chị dặn 19/12) để tránh xin trùng; đơn của người khác chỉ hiện tên, ngày, buổi, không lộ lý do
    if (($u['role'] ?? '') !== 'chi') $d['leaves'] = array_values(array_filter(array_map(function ($l) use ($u) {
        if (trim((string) ($l['Người nghỉ'] ?? '')) === $u['name']) return $l;
        if (!in_array($l['Trạng thái'] ?? '', ['Đã duyệt', 'Chờ duyệt'], true)) return null;
        return ['Mã' => $l['Mã'] ?? '', 'Người nghỉ' => $l['Người nghỉ'] ?? '', 'Từ ngày' => $l['Từ ngày'] ?? '', 'Đến ngày' => $l['Đến ngày'] ?? '',
            'Số ngày' => $l['Số ngày'] ?? '', 'Buổi' => $l['Buổi'] ?? '', 'Trạng thái' => $l['Trạng thái'] ?? '', 'Lý do' => '', '_other' => 1];
    }, $d['leaves'] ?? [])));
    if (!can($u, 'viec')) unset($d['tasks'], $d['depts']);
    elseif (!can($u, 'viec_all')) { $kiem = can($u, 'viec_kiem');
        $d['tasks'] = array_values(array_filter($d['tasks'] ?? [], fn($t) => task_is_mine($u, $t) || ($kiem && preg_match('/Chờ kiểm tra/u', (string) ($t['Trạng thái'] ?? ''))))); }
    $strip = function (array $rows, array $cols): array {
        return array_map(function ($r) use ($cols) { foreach ($cols as $c) if (isset($r[$c])) $r[$c] = ''; return $r; }, $rows);
    };
    if (!can($u, 'lien_he')) {
        if (isset($d['walkins'])) $d['walkins'] = $strip($d['walkins'], ['SĐT']);
        if (isset($d['care'])) $d['care'] = $strip($d['care'], ['SĐT ưu tiên']);
        if (isset($d['pipeline'])) $d['pipeline'] = $strip($d['pipeline'], ['SĐT liên hệ']);
    }
    if (!can($u, 'tien_khach') && isset($d['walkins'])) $d['walkins'] = $strip($d['walkins'], ['Tổng', 'Cọc', 'Đã trả', 'Còn lại']);
    return $d;
}

/** Ngày có đoàn đã nhận (bỏ đoàn huỷ, chưa cọc), từ 40 ngày trước tới 60 ngày tới. Chỉ có ngày, để việc "trước mỗi đoàn", "sau mỗi đoàn" tự hiện đúng ngày cho cả người không xem được lịch. */
function doan_days(array $d): array
{
    $n = new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')); $a = $n->modify('-40 days')->format('Y-m-d'); $z = $n->modify('+60 days')->format('Y-m-d'); $out = [];
    foreach ($d['bookings'] ?? [] as $b) {
        $s = (string) ($b['Ngày trải nghiệm'] ?? '');
        $iso = preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $s, $m) ? sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]) : substr($s, 0, 10);
        if ($iso < $a || $iso > $z || preg_match('/huỷ|hủy|mất|(chưa|chờ) (cọc|chốt)/iu', ($b['Giai đoạn'] ?? '') . ' ' . ($b['Tình trạng cọc'] ?? ''))) continue;
        $out[$iso] = 1;
    }
    ksort($out);
    return array_keys($out);
}

/** Thử link Apps Script + khoá: gọi đọc nhẹ, đúng thì trả true. */
function conn_ok(string $url, string $key): bool
{
    if (!preg_match('~^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$~', $url) || strlen($key) < 16) return false;
    $ch = curl_init($url . '?' . http_build_query(['key' => $key, 'what' => 'feedback']));
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 40]);
    $raw = curl_exec($ch);
    curl_close($ch);
    $j = json_decode((string) $raw, true);
    return is_array($j) && !empty($j['ok']);
}

function save_conn(string $url, string $key): void
{
    jsave('config', ['api_url' => $url, 'api_key' => $key, 'saved' => date('c')]);
    @unlink(DATA . '/cache.json');
}

/** Thông tin vườn in trên phiếu và dùng cho mã VietQR (chị điền ở "Thông tin vườn").
 *  Chưa điền tài khoản thì dùng tài khoản nhận tiền chị gửi 18/12: Vietcombank, Hộ kinh doanh Cà phê Vườn Của Ngoại. */
function vuon_info(): array
{
    $v = jload('vuon_info', []);
    if (preg_replace('/\D/', '', (string) ($v['acc'] ?? '')) === '') $v = array_merge($v, ['bank' => '970436', 'acc' => '1068797887', 'own' => 'HO KINH DOANH CA PHE VUON CUA NGOAI']);
    return $v;
}

// Lịch sử sửa (19/12): mọi lệnh lưu thành công tự ghi một dòng lịch sử của phòng (app/lichsu.php)
ls_hook();

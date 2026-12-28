<?php
declare(strict_types=1);
/**
 * Lịch sử sửa (chị dặn 19/12): mọi lần sửa trên noibo ghi lại một dòng: lúc nào, ai, phòng nào, sửa gì.
 *
 * - Ghi tự động cho mọi trang: lib.php gọi ls_hook(), hễ một lệnh POST (lưu, sửa, xoá, duyệt…) trả lời thành công
 *   thì ghi một dòng vào data/lichsu/<phòng>.json. Không cần sửa từng trang; trang mới cũng tự có.
 * - Mỗi phòng trên noibo có tab "🕘 Lịch sử" (#phong-<phòng>-lichsu): xem, chị tích ô để xoá bớt, hoặc chọn hết.
 *   Quản trị xem lịch sử tất cả các phòng.
 * - Mỗi OS trên Google Sheets có tab ẩn "Lịch sử": máy gửi các dòng mới theo đợt 30 phút (Apps Script histLog_).
 *   Xoá trên web chỉ xoá trên web; tab Lịch sử trong Sheets là bản lưu trữ, giữ nguyên.
 */

const LS_KEEP = 4000;       // mỗi phòng giữ tối đa 4.000 dòng mới nhất trên web
const LS_EVERY = 600; // gửi Sheets mỗi 10 phút (19/12, trước 30 phút)
const LS_BATCH = 400;       // mỗi lần gửi tối đa 400 dòng

/** Phòng ghi lịch sử → OS trên Google Sheets nhận dòng (khoá IDS trong Apps Script). */
const LS_OS = [
    'kehoach' => 'TASK', 'sale' => 'SALES', 'chotdoan' => 'SALES', 'taichinh' => 'FIN', 'quay' => 'FIN',
    'vanhanh' => 'OPS', 'kho' => 'SUPPLY', 'chienluoc' => 'STRAT', 'marketing' => 'MKT', 'sanpham' => 'PRODUCT',
    'nhansu' => 'PEOPLE', 'chung' => 'FEEDBACK',
];
const LS_ROOM_NAME = [
    'kehoach' => 'Kế hoạch · Việc', 'sale' => 'Sale', 'chotdoan' => 'Chốt đoàn', 'taichinh' => 'Tài chính', 'quay' => 'Quầy',
    'vanhanh' => 'Vận hành', 'kho' => 'Kho', 'chienluoc' => 'Chiến lược', 'marketing' => 'Marketing', 'sanpham' => 'Sản phẩm',
    'nhansu' => 'Nhân sự', 'chung' => 'Chung',
];
/** Tab Lịch sử của mỗi phòng trên noibo gồm những nhóm nào; quyền xem như quyền vào phòng. */
const LS_VIEW = [
    'chienluoc' => [['chienluoc'], ['chienluoc']],
    'kehoach' => [['kehoach'], ['phongban']],
    'taichinh' => [['taichinh', 'quay'], ['taichinh']],
    'sanpham' => [['sanpham'], ['sanpham']],
    'marketing' => [['marketing'], ['marketing']],
    'sale' => [['sale', 'chotdoan'], ['phong_sale']],
    'vanhanh' => [['vanhanh', 'kho', 'chotdoan'], ['phong_vanhanh']],
    'nhansu' => [['nhansu'], ['phong_nhansu', 'nhansu_hnv']],
];

/** Lệnh chỉ đọc hoặc lệnh của máy: không ghi lịch sử. */
const LS_SKIP = ['me', 'data', 'state', 'list', 'read', 'day', 'links', 'offers', 'queue', 'export', 'sum', 'report', 'docs', 'quotes',
    'users', 'outbox', 'obLog', 'obSync', 'obDrop', 'sync', 'login', 'logout', 'setup', 'conn', 'sop', 'market', 'veCocList', 'veCocLink',
    'hoahong', 'mkt', 'don', 'kiotSync', 'prodRefresh', 'ai', 'lichsu', 'lichsuDel', 'img', 'links'];

/** Tên dễ đọc cho từng lệnh (trang chính api.php và các phòng). Lệnh chưa có tên thì ghi đúng tên lệnh. */
const LS_API = [
    // [phòng, tên]
    'task' => ['kehoach', 'Cập nhật việc'], 'taskAdd' => ['kehoach', 'Thêm việc'], 'taskEdit' => ['kehoach', 'Sửa việc'], 'taskDecide' => ['kehoach', 'Duyệt việc'], 'kpiMien' => ['kehoach', 'Bỏ tính KPI'], 'kpiThuong' => ['nhansu', 'Duyệt thưởng KPI'],
    'leave' => ['kehoach', 'Xin nghỉ'], 'leaveEdit' => ['kehoach', 'Sửa đơn nghỉ'], 'leaveDel' => ['kehoach', 'Xoá đơn nghỉ'], 'leaveDecide' => ['kehoach', 'Duyệt đơn nghỉ'],
    'area' => ['vanhanh', 'Cập nhật khu vườn'], 'incident' => ['vanhanh', 'Báo sự cố'], 'incidentUpdate' => ['vanhanh', 'Cập nhật sự cố'],
    'care' => ['sale', 'Chăm khách'], 'salePerms' => ['sale', 'Phân quyền Sale'], 'quoteSave' => ['sale', 'Lưu báo giá'], 'custLog' => ['sale', 'Ghi lịch sử tư vấn'],
    'docSave' => ['sale', 'Lưu hồ sơ'], 'closeFlow' => ['chotdoan', 'Khung chốt đoàn'], 'hhSave' => ['sale', 'Hoa hồng'], 'progActs' => ['sale', 'Hoạt động mặc định chương trình'],
    'saleEdit' => ['sale', 'Sửa thông tin khách'], 'veCoc' => ['sale', 'Cọc vé web'], 'saleDel' => ['sale', 'Xoá khách'], 'checkin' => ['sale', 'Check-in khách lẻ'],
    'saleSet' => ['sale', 'Sửa tình trạng khách'], 'saleTask' => ['sale', 'Việc của khách'], 'lead' => ['sale', 'Thêm khách'],
    'quick' => ['taichinh', 'Nhập nhanh thu chi'], 'request' => ['taichinh', 'Đề nghị chi'], 'decide' => ['taichinh', 'Duyệt chi'], 'quickEdit' => ['taichinh', 'Sửa, xoá khoản thu chi'], 'quickProof' => ['taichinh', 'Thêm ảnh chứng từ thu chi'], 'reqProof' => ['taichinh', 'Thêm ảnh chứng từ phiếu'], 'sxDecide' => ['taichinh', 'Duyệt yêu cầu sửa thu chi'], 'paid' => ['taichinh', 'Báo đã trả'],
    'idea' => ['chienluoc', 'Thêm ý tưởng'], 'ideaUpdate' => ['chienluoc', 'Sửa ý tưởng'], 'stratEdit' => ['chienluoc', 'Sửa chiến lược'], 'projEdit' => ['chienluoc', 'Sửa dự án'],
    'stratAdd' => ['chienluoc', 'Tạo chiến lược'], 'projAdd' => ['chienluoc', 'Tạo dự án'], 'dhSave' => ['chienluoc', 'Sửa định hướng'], 'permSave' => ['chienluoc', 'Phân quyền dự án'],
    'marketAssign' => ['chienluoc', 'Giao thị trường'], 'productAdd' => ['sanpham', 'Thêm dịch vụ mới'],
    'feedback' => ['chung', 'Góp ý'], 'fbUpdate' => ['chung', 'Xử lý góp ý'], 'xinDoi' => ['chung', 'Xin xoá, đổi trạng thái góp ý, sự cố'], 'xdDecide' => ['chung', 'Duyệt yêu cầu xoá, đổi trạng thái'], 'workflows' => ['chung', 'Sửa quy trình các phòng'],
    'saveUser' => ['chung', 'Sửa người dùng'], 'deleteUser' => ['chung', 'Xoá người dùng'],
];
const LS_SCRIPT = [
    'chienluoc-api.php' => 'chienluoc', 'marketing-api.php' => 'marketing', 'sanpham-api.php' => 'sanpham', 'taichinh-api.php' => 'taichinh',
    'nhansu-api.php' => 'nhansu', 'vanhanh-bang-api.php' => 'vanhanh', 'vanhanh-api.php' => 'vanhanh', 'chotdoan-api.php' => 'chotdoan',
    'pos-api.php' => 'quay', 'ky.php' => 'chotdoan', 'coc.php' => 'sale', 'lichnhansu.php' => 'vanhanh', 'kiemkho.php' => 'kho',
];
const LS_NAMES = [
    'chienluoc-api.php' => ['addTask' => 'Giao việc', 'idea' => 'Thêm ý tưởng', 'ideaUpdate' => 'Sửa ý tưởng', 'khoEnsure' => 'Tạo thư mục kho tư liệu', 'khoUp' => 'Tải lên kho tư liệu',
        'mktReq' => 'Yêu cầu Marketing', 'permSave' => 'Phân quyền dự án', 'plink' => 'Gắn sản phẩm', 'projAdd' => 'Tạo dự án', 'projEdit' => 'Sửa dự án', 'put' => 'Lưu', 'set' => 'Sửa',
        'stratAdd' => 'Tạo chiến lược', 'stratEdit' => 'Sửa chiến lược', 'voucherNew' => 'Lập phiếu', 'wfAdd' => 'Thêm quy trình', 'drop' => 'Bỏ dòng chờ gửi'],
    'marketing-api.php' => ['save' => 'Lưu', 'dh' => 'Sửa định hướng', 'folder' => 'Tạo thư mục', 'task' => 'Giao việc'],
    'sanpham-api.php' => ['set' => 'Sửa', 'del' => 'Xoá', 'folder' => 'Tạo thư mục sản phẩm', 'offerSave' => 'Lưu ưu đãi', 'taskAdd' => 'Giao việc', 'toOS' => 'Ghi vào Product OS'],
    'taichinh-api.php' => ['acc' => 'Quỹ, tài khoản', 'kiotCount' => 'Quầy đếm tiền', 'kiotFile' => 'Tải file Kiot', 'kiotSeen' => 'Xem sửa/xoá Kiot', 'plan' => 'Dự toán dự án',
        'posSeen' => 'Xem quầy', 'tag' => 'Gắn dự án cho khoản thu chi', 'tagMany' => 'Gắn hàng loạt', 'taxSave' => 'Cài đặt thuế', 'voucher' => 'Phiếu thu chi', 'voucherNew' => 'Lập phiếu mới'],
    'nhansu-api.php' => ['att' => 'Chấm công', 'bonus' => 'Thưởng', 'eval' => 'Đánh giá', 'evalNote' => 'Ghi chú đánh giá', 'extra' => 'Khoản trả thêm', 'pay' => 'Lương',
        'person' => 'Hồ sơ', 'quit' => 'Xin nghỉ việc', 'quitDecide' => 'Duyệt nghỉ việc', 'save' => 'Lưu', 'train' => 'Đào tạo'],
    'lichnhansu.php' => ['reg' => 'Đăng ký ca', 'out' => 'Tự bỏ ca', 'train' => 'Xem bài train'],
    'vanhanh-bang-api.php' => ['lord' => 'Đặt người', 'lordSet' => 'Xếp người vào ca', 'lordEdit' => 'Sửa ca', 'lordLock' => 'Khoá đăng ký ca', 'lordReg' => 'Nhận / bỏ bạn đăng ký', 'camp' => 'Chiến dịch cần người', 'close' => 'Khoá ca', 'done' => 'Báo xong việc hằng ngày', 'hend' => 'HNV kết ca', 'item' => 'Sửa hàng kho', 'kho' => 'Phiếu kho',
        'khu' => 'Kiểm khu', 'khurep' => 'Báo cáo các khu', 'reopen' => 'Mở lại ca', 'slot' => 'Xếp người vào khu, trạm', 'supply' => 'Kho', 'tick' => 'Tích việc hằng ngày'],
    'vanhanh-api.php' => ['tick' => 'Tích việc', 'save' => 'Lưu checklist'],
    'chotdoan-api.php' => ['cancel' => 'Huỷ đoàn / phiếu cọc', 'done' => 'Tích xong bước', 'file' => 'Lưu file', 'finish' => 'Hoàn tất đơn', 'hnvAdd' => 'Thêm hoạt náo viên', 'hnvEdit' => 'Sửa hoạt náo viên', 'vhAck' => 'Vận hành nhận đoàn mới cọc',
        'issue' => 'Ghi vướng mắc', 'link' => 'Tạo link', 'lock' => 'Khoá lượt', 'meta' => 'Sửa thông tin đoàn', 'photo' => 'Ảnh đoàn', 'photoFolder' => 'Thư mục ảnh',
        'reopen' => 'Mở lại đơn', 'save' => 'Lưu', 'sos' => 'Báo SOS', 'sosDone' => 'Xong SOS', 'task' => 'Việc của đoàn', 'undo' => 'Bỏ tích', 'vuon' => 'Gửi Vận hành'],
    'pos-api.php' => ['bill' => 'Bán hàng (hoá đơn)', 'cfg' => 'Cài đặt quầy', 'checkin' => 'Check-in', 'close' => 'Chốt quầy', 'cust' => 'Sửa khách quầy', 'custNew' => 'Thêm khách quầy',
        'kho' => 'Phiếu kho', 'khoAct' => 'Kho', 'menuAdd' => 'Thêm món', 'menuSave' => 'Sửa thực đơn', 'open' => 'Mở quầy', 'openDrop' => 'Bỏ đơn mở', 'openSave' => 'Lưu đơn mở',
        'reopen' => 'Mở lại quầy', 'return' => 'Trả hàng', 'ship' => 'Đơn giao', 'shipSt' => 'Tình trạng đơn giao', 'void' => 'Huỷ hoá đơn', 'vuon' => 'Vé vườn'],
    'kiemkho.php' => ['luu' => 'Kiểm kho theo khu'],
];

function ls_dir(): string { return DATA . '/lichsu'; }
function ls_file(string $room): string { return ls_dir() . '/' . preg_replace('/[^a-z]/', '', $room) . '.json'; }

function ls_locked(callable $fn)
{
    if (!is_dir(ls_dir())) mkdir(ls_dir(), 0750, true);
    $fp = fopen(ls_dir() . '/.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}
function ls_read(string $room): array { $f = ls_file($room); $v = is_file($f) ? json_decode((string) file_get_contents($f), true) : null; return is_array($v) ? $v : []; }
function ls_write(string $room, array $rows): void
{
    $f = ls_file($room); $tmp = $f . '.' . bin2hex(random_bytes(4));
    file_put_contents($tmp, json_encode(array_values($rows), JSON_UNESCAPED_UNICODE));
    rename($tmp, $f);
}

/** Bỏ thứ không nên lưu (PIN, khoá, ảnh, file) và cắt chữ dài. */
function ls_clean($v, int $depth = 0)
{
    if ($depth > 4) return '…';
    if (is_string($v)) {
        if (strlen($v) > 400 && preg_match('/^(data:|[A-Za-z0-9+\/=\s]{400})/', $v)) return '[file]';
        return mb_strlen($v) > 200 ? mb_substr($v, 0, 200) . '…' : $v;
    }
    if (!is_array($v)) return $v;
    $o = []; $n = 0;
    foreach ($v as $k => $x) {
        if (is_string($k) && preg_match('/^(pin\w*|tok|new_?pin|pass\w*|api_?key|apikey|token|csrf|secret|files?|img\w*|photo|image|data64|b64|sig\w*)$/i', $k)) { if ($x !== '' && $x !== null) $o[$k] = '[ẩn]'; continue; }
        if (++$n > 30) { $o['…'] = 'còn nữa'; break; }
        $o[$k] = ls_clean($x, $depth + 1);
    }
    return $o;
}

/** Tìm một dòng chữ để đọc nhanh: tên, tiêu đề, nội dung, mã… */
function ls_title(array $b): string
{
    $keys = ['title', 'name', 'Công việc', 'content', 'text', 'problem', 'note', 't', 'label', 'code', 'id', 'cid', 'key'];
    foreach ([$b, ...array_values(array_filter($b, 'is_array'))] as $o) {
        foreach ($keys as $k) if (isset($o[$k]) && is_scalar($o[$k]) && trim((string) $o[$k]) !== '') return mb_substr(trim((string) $o[$k]), 0, 120);
    }
    return '';
}

/** Lệnh POST này thuộc phòng nào, tên gì. null = không ghi. */
function ls_classify(string $script, string $act): ?array
{
    if ($act === '' || in_array($act, LS_SKIP, true)) return null;
    if ($script === 'api.php') return LS_API[$act] ?? null;
    $room = LS_SCRIPT[$script] ?? null;
    if (!$room) return null;
    if ($script === 'pos-api.php' && in_array($act, ['kho', 'khoAct'], true)) $room = 'kho';
    if ($script === 'vanhanh-bang-api.php' && in_array($act, ['supply', 'kho', 'item'], true)) $room = 'kho';
    if ($script === 'ky.php') return [$room, 'Cô ký biên bản'];
    if ($script === 'coc.php') return [$room, 'Khách gửi ảnh cọc vé'];
    return [$room, LS_NAMES[$script][$act] ?? $act];
}

/** Thêm một dòng lịch sử. Gọi được ở bất cứ đâu (vd. việc máy tự làm). */
function ls_add(string $room, string $by, string $what, string $act = '', $detail = null): void
{
    if (!isset(LS_OS[$room])) $room = 'chung';
    $now = new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    $det = $detail === null ? '' : (is_string($detail) ? $detail : json_encode(ls_clean($detail), JSON_UNESCAPED_UNICODE));
    if (mb_strlen($det) > 1500) $det = mb_substr($det, 0, 1500) . '…';
    ls_locked(function () use ($room, $by, $what, $act, $det, $now) {
        $rows = ls_read($room);
        // Bấm lưu 2 lần liền cùng nội dung: chỉ giữ 1 dòng
        for ($i = count($rows) - 1; $i >= max(0, count($rows) - 20); $i--) {
            $p = $rows[$i];
            if (($p['t'] ?? 0) < time() - 60) break;
            if (($p['by'] ?? '') === $by && ($p['act'] ?? '') === $act && ($p['detail'] ?? '') === $det && ($p['what'] ?? '') === $what) return;
        }
        $rows[] = ['id' => 'LS' . $now->format('ymdHis') . '-' . bin2hex(random_bytes(2)), 't' => time(), 'at' => $now->format('d/m/Y H:i:s'),
            'by' => $by, 'room' => $room, 'act' => $act, 'what' => $what, 'detail' => $det, 's' => 0];
        if (count($rows) > LS_KEEP) $rows = array_slice($rows, -LS_KEEP);
        ls_write($room, $rows);
    });
}

/* ---------- ghi tự động cho mọi lệnh lưu ---------- */

function ls_hook(): void
{
    if (PHP_SAPI === 'cli' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') return;
    $script = basename((string) ($_SERVER['SCRIPT_FILENAME'] ?? ''));
    if ($script !== 'api.php' && !isset(LS_SCRIPT[$script])) return;
    $GLOBALS['ls_out'] = '';
    ob_start(function ($buf) { $GLOBALS['ls_out'] .= $buf; return $buf; });
    register_shutdown_function('ls_after', $script);
}

function ls_after(string $script): void
{
    try {
        $code = http_response_code();
        if ($code && $code >= 400) return;
        $out = ($GLOBALS['ls_out'] ?? '') . (ob_get_level() ? (string) ob_get_contents() : '');
        if (preg_match('/"ok"\s*:\s*false/', substr($out, 0, 4000))) return;
        $raw = (string) file_get_contents('php://input');
        $b = json_decode($raw, true);
        if (!is_array($b)) $b = [];
        $act = (string) ($_GET['a'] ?? $b['a'] ?? $b['op'] ?? $b['action'] ?? '');
        if ($script === 'ky.php' || $script === 'coc.php') $act = $act ?: 'post';
        $c = ls_classify($script, $act);
        if (!$c) return;
        [$room, $label] = $c;
        // Người sửa: đọc phiên đang có (không mở phiên mới sau khi đã trả lời)
        $by = '';
        $phone = $_SESSION['phone'] ?? null;
        if ($phone) { $u = users()[$phone] ?? null; if ($u) $by = ($u['role'] ?? '') === 'chi' ? 'Chị Thương' : (string) ($u['name'] ?? ''); }
        if ($by === '') {
            if ($script === 'ky.php') $by = 'Cô giáo (link ký)';
            elseif ($script === 'coc.php') $by = 'Khách (link cọc)';
            elseif ($script === 'lichnhansu.php') $by = 'Trang lichnhansu';
            else return;
        }
        unset($b['a'], $b['op'], $b['action']);
        $t = ls_title($b);
        if ($script === 'ky.php' && isset($_GET['c'])) $t = $t ?: (string) $_GET['c'];
        if ($script === 'coc.php' && isset($_GET['b'])) $t = $t ?: (string) $_GET['b'];
        ls_add($room, $by, $label . ($t !== '' ? ': ' . $t : ''), $act, $b);
    } catch (Throwable $e) { /* lịch sử không được làm hỏng lệnh chính */ }
}

/* ---------- xem, xoá ---------- */

/** Danh sách cho tab Lịch sử: $groups là các nhóm phòng; null = tất cả. Mới nhất trước. */
function ls_list(?array $groups, int $limit = 1500): array
{
    $all = [];
    foreach ($groups ?? array_keys(LS_OS) as $g) foreach (ls_read($g) as $r) $all[] = $r;
    usort($all, fn($a, $b) => ($b['t'] ?? 0) <=> ($a['t'] ?? 0) ?: strcmp((string) $b['id'], (string) $a['id']));
    return ['rows' => array_slice($all, 0, $limit), 'total' => count($all)];
}

/** Xoá trên web: theo mã, hoặc cả nhóm phòng ($all), hoặc dòng cũ hơn $days ngày. Trả số dòng đã xoá. */
function ls_delete(?array $groups, array $ids, bool $all = false, int $days = 0): int
{
    $want = array_flip(array_map('strval', $ids));
    $cut = $days > 0 ? time() - $days * 86400 : 0;
    return ls_locked(function () use ($groups, $want, $all, $cut) {
        $n = 0;
        foreach ($groups ?? array_keys(LS_OS) as $g) {
            $rows = ls_read($g); $keep = [];
            foreach ($rows as $r) {
                $drop = $all || isset($want[(string) ($r['id'] ?? '')]) || ($cut && ($r['t'] ?? 0) < $cut);
                if ($drop) $n++; else $keep[] = $r;
            }
            if (count($keep) !== count($rows)) ls_write($g, $keep);
        }
        return $n;
    });
}

/* ---------- gửi về tab ẩn "Lịch sử" của từng OS ---------- */

function ls_due(): bool
{
    $st = jload('lichsu-sync', []);
    if (time() - (int) ($st['at'] ?? 0) < LS_EVERY - 60) return false;
    foreach (array_keys(LS_OS) as $g) foreach (ls_read($g) as $r) if (empty($r['s'])) return true;
    return false;
}

/** Gửi các dòng chưa gửi (tối đa vài đợt LS_BATCH). Lỗi thì giữ nguyên, đợt sau gửi lại. */
function ls_sync(int $rounds = 5): array
{
    if (!cfg('api_url')) return ['n' => 0, 'err' => 'Chưa nối Apps Script'];
    $sent = 0; $err = '';
    for ($i = 0; $i < $rounds; $i++) {
        $batch = [];
        foreach (array_keys(LS_OS) as $g) foreach (ls_read($g) as $r) {
            if (!empty($r['s'])) continue;
            $batch[] = ['id' => $r['id'], 'os' => LS_OS[$g], 'at' => $r['at'], 'by' => $r['by'], 'room' => LS_ROOM_NAME[$g] ?? $g, 'act' => $r['act'] ?? '', 'what' => $r['what'], 'detail' => $r['detail'] ?? ''];
            if (count($batch) >= LS_BATCH) break 2;
        }
        if (!$batch) break;
        try { $res = api_call('POST', [], ['action' => 'histLog', 'rows' => $batch]); }
        catch (Throwable $e) { $err = $e->getMessage(); break; }
        $done = array_flip(array_map('strval', $res['done'] ?? array_column($batch, 'id')));
        ls_locked(function () use ($done) {
            foreach (array_keys(LS_OS) as $g) {
                $rows = ls_read($g); $ch = false;
                foreach ($rows as &$r) if (empty($r['s']) && isset($done[(string) $r['id']])) { $r['s'] = 1; $ch = true; }
                unset($r);
                if ($ch) ls_write($g, $rows);
            }
        });
        $sent += count($done);
        if (count($batch) < LS_BATCH) break;
    }
    jsave('lichsu-sync', ['at' => time(), 'n' => $sent, 'err' => $err]);
    return ['n' => $sent, 'err' => $err];
}

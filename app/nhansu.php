<?php
declare(strict_types=1);
/**
 * Phòng Nhân sự: đọc People OS (hồ sơ, vị trí + 5 tiêu chí, đánh giá tháng, chấm công, lương tháng, khoản trả thêm, đào tạo, nghỉ việc).
 *
 * Lương không đi vào bộ đệm chung (data/cache.json): People OS đọc riêng qua Apps Script what=ns, đệm 10 phút ở data/nhansu-cache.json.
 * Lưu trên web trước: mỗi lần bấm lưu thêm 1 dòng vào hàng chờ chung (phòng 'nhansu', lệnh nsSave) và ghi thay đổi vào
 * data/nhansu-pend.json để ghép ngay lên bản đọc; dòng đã gửi xong và bản đọc mới hơn lúc gửi thì bỏ.
 */

const NS_TTL = 600;

/** Cột được ghi theo từng loại (khớp tiêu đề People OS). Ô công thức Apps Script tự bỏ qua. */
const NS_COLS = [
    'person' => ['Họ và tên', 'Mã vị trí chính', 'Số điện thoại', 'Ngày bắt đầu', 'Trạng thái', 'Loại hợp đồng', 'Link hồ sơ / hợp đồng', 'Người phụ trách',
        'Ghi chú cần thiết', 'Ngày kết thúc', 'Tình trạng đào tạo', 'Ngày nghỉ cố định', 'Lộ trình đào tạo thêm'],
    'hnv' => ['Họ và tên', 'Số điện thoại', 'Ngày bắt đầu', 'Trạng thái', 'Ghi chú cần thiết', 'Người phụ trách', 'Lộ trình đào tạo thêm', 'Cập nhật lúc', 'Ngân hàng', 'Số tài khoản', 'Chủ tài khoản'],
    'bonus' => ['Bộ phận', 'Loại', 'Nội dung', 'Mức', 'Cách tính', 'Điều kiện', 'Trạng thái', 'Người cập nhật', 'Cập nhật lúc'],
    // Đăng tuyển (chị dặn 21/12): ghi People OS tab Đăng tuyển; hai cột tự đếm là công thức, web không ghi
    'tuyen' => ['Đợt tuyển', 'Vị trí', 'Mã vị trí', 'Bộ phận', 'Số người cần', 'Lịch làm', 'Lương', 'Thưởng & phụ cấp', 'Lịch thử việc', 'Yêu cầu', 'Nơi đăng',
        'Ngày đăng', 'Trạng thái', 'Người phụ trách', 'Ghi chú'],
    // Lịch phỏng vấn (chị dặn 21/12): Phòng Nhân sự nhập ứng viên trên web, theo từng bước phỏng vấn → làm thử / train → thử việc → nhận việc
    'pv' => ['Đợt tuyển', 'Vị trí', 'Bộ phận', 'Họ và tên', 'Số điện thoại', 'Nguồn', 'Ngày liên hệ', 'Ngày PV', 'Giờ PV', 'Hình thức', 'Người PV', 'Trạng thái',
        'Nhận xét / kết quả', 'Ngày làm thử', 'Thử từ', 'Thử đến', 'Lương thử việc (đ)', 'Lương chính thức (đ)', 'Đánh giá nhanh', 'Mã nhân sự', 'Ghi chú', 'Cập nhật lúc'],
    // Chế độ theo bộ phận (chị duyệt 21/12): mỗi bộ phận một dòng, People OS tab Chế độ theo bộ phận
    'chedo' => ['Cơ sở lương', 'Mức lương (đ)', 'Công chuẩn tháng', 'Thử việc', 'Lương thử việc (%)', 'Ngày nghỉ mỗi tháng', 'Ngày nghỉ cố định', 'Báo nghỉ trước (ngày)', 'Giờ làm',
        'Chế độ khác', 'Người cập nhật', 'Cập nhật lúc'],
    'personPay' => ['Cơ sở lương hiện hành', 'Lương tháng / đơn giá (đ)', 'Công chuẩn tháng', 'Ngày hiệu lực lương', 'Căn cứ / thỏa thuận lương', 'Ghi chú lương', 'Ngân hàng', 'Số tài khoản', 'Chủ tài khoản'],
    'eval' => ['Mã vị trí kỳ đánh giá', 'Điểm TC1', 'Điểm TC2', 'Điểm TC3', 'Điểm TC4', 'Điểm TC5', 'Minh chứng / link', 'Người đánh giá', 'Ý kiến nhân sự',
        'Hành động tháng tới', 'Phê duyệt', 'Người duyệt', 'Ngày duyệt', 'An toàn / sự cố cần rà soát'],
    'att' => ['Người xác nhận', 'Ghi chú / số giờ khác', 'Duyệt tháng', 'Ngày duyệt'], // + ngày 1..31
    'pay' => ['Điều chỉnh công trả lương', 'Mã vị trí đánh giá', 'Cách bonus cao điểm', 'Tiền / đơn giá bonus (đ)', 'Đơn vị bonus được duyệt', 'Thưởng kết quả duyệt (đ)',
        'Phụ cấp / bổ sung duyệt (đ)', 'Tạm ứng (đ)', 'BH NLĐ đã xác minh (đ)', 'TNCN đã xác minh (đ)', 'Khoản trừ khác hợp lệ (đ)', 'Duyệt đầu vào lương', 'Người duyệt',
        'Ngày duyệt', 'Căn cứ / chứng từ duyệt'],
    'extra' => ['Kỳ lương', 'Mã nhân sự', 'Loại khoản', 'Mục lớn', 'Mục chi tiết', 'Số tiền (đ)', 'Mã tài khoản chi', 'Booking ID / Task ID', 'Căn cứ / chứng từ', 'Trạng thái duyệt'],
    'quit' => ['Mã nhân sự', 'Họ và tên', 'Ngày làm cuối', 'Lý do', 'Bàn giao', 'Trạng thái', 'Gửi lúc', 'Người duyệt', 'Ghi chú duyệt', 'Xử lý'],
    'train' => ['Mã nhân sự', 'Họ và tên', 'Mã vị trí', 'Chặng', 'Năng lực', 'Nhân viên tích', 'Kết quả', 'Người xác nhận', 'Ghi chú', 'Cập nhật lúc'],
];
const NS_NUM = ['Điểm TC1', 'Điểm TC2', 'Điểm TC3', 'Điểm TC4', 'Điểm TC5', 'Lương tháng / đơn giá (đ)', 'Công chuẩn tháng', 'Điều chỉnh công trả lương',
    'Tiền / đơn giá bonus (đ)', 'Đơn vị bonus được duyệt', 'Thưởng kết quả duyệt (đ)', 'Phụ cấp / bổ sung duyệt (đ)', 'Tạm ứng (đ)', 'BH NLĐ đã xác minh (đ)',
    'TNCN đã xác minh (đ)', 'Khoản trừ khác hợp lệ (đ)', 'Số tiền (đ)', 'Số người cần', 'Lương thử việc (đ)', 'Lương chính thức (đ)', 'Lương (đ)'];
/** Danh sách trong bản đọc ứng với từng loại, và cột khoá. */
const NS_LIST = ['person' => 'staff', 'hnv' => 'staff', 'eval' => 'evals', 'att' => 'att', 'pay' => 'pay', 'extra' => 'extra', 'quit' => 'quit', 'train' => 'trainLog', 'bonus' => 'bonus', 'tuyen' => 'tuyen', 'pv' => 'pv', 'chedo' => 'chedo', 'mota' => 'mota'];
const NS_KEYS = ['person' => ['Mã nhân sự'], 'hnv' => ['Mã nhân sự'], 'eval' => ['Tháng', 'Mã nhân sự'], 'att' => ['Tháng', 'Mã nhân sự'], 'pay' => ['Tháng', 'Mã nhân sự'],
    'extra' => ['Mã khoản'], 'quit' => ['Mã'], 'train' => ['Mã'], 'bonus' => ['Mã'], 'tuyen' => ['Mã đợt'], 'pv' => ['Mã'], 'chedo' => ['Bộ phận'], 'mota' => ['Vị trí']];

/** Hoạt náo viên (HNV-) lưu ở tab riêng "Hoạt náo viên" trong People OS; còn lại ở tab Nhân sự. */
function ns_pkind(string $sid): string { return str_starts_with($sid, 'HNV-') ? 'hnv' : 'person'; }
const NS_ATT_CODES = ['', 'L', 'N', 'O', 'P', 'V'];
const NS_TUYEN_ST = ['Nháp', 'Đang tuyển', 'Tạm dừng', 'Đã đủ người', 'Đóng'];
const NS_PV_ST = ['Đã hẹn', 'Đã phỏng vấn', 'Làm thử 1 tuần', 'Train 1 buổi', 'Thử việc 1 tháng', 'Đã nhận việc', 'Không đạt', 'Không đến'];

/** Ghép khoá dòng: "11/2026|NS-001". Tháng "1/2026" và "01/2026" như nhau. */
function ns_k(string $kind, array $r): string
{
    return implode('|', array_map(fn($k) => preg_replace('/^0(\d\/)/', '$1', trim((string) ($r[$k] ?? ''))), NS_KEYS[$kind]));
}

/** Bản đọc People OS (đã ghép thay đổi còn chờ). */
function ns_data(bool $force = false): array
{
    $c = jload('nhansu-cache', []);
    if (cfg('api_url') && ($force || !$c || time() - (int) ($c['at'] ?? 0) >= NS_TTL)) {
        try {
            $r = api_call('GET', ['what' => 'ns'])['ns'] ?? [];
            $c = ['at' => time(), 'd' => $r];
            jsave('nhansu-cache', $c);
        } catch (Throwable $e) {
            if (!$c) $c = ['at' => 0, 'd' => []];
            $c['stale'] = $e->getMessage();
        }
    }
    $d = $c['d'] ?? [];
    // Tab Vị trí có nhiều bảng cùng tiêu đề "Mã vị trí": chỉ giữ dòng đầu của mỗi mã (bảng vị trí chính)
    if (!empty($d['pos'])) { $seen = []; $d['pos'] = array_values(array_filter($d['pos'], function ($x) use (&$seen) { $k = $x['code'] ?? ''; if (isset($seen[$k])) return false; $seen[$k] = 1; return true; })); }
    // Hoạt náo viên ở tab riêng: ghép vào danh sách người (bỏ trùng nếu tab Nhân sự còn dòng HNV- cũ)
    $have = []; foreach (($d['staff'] ?? []) as $x) $have[(string) ($x['Mã nhân sự'] ?? '')] = 1;
    foreach (($d['hnv'] ?? []) as $x) if (!isset($have[(string) ($x['Mã nhân sự'] ?? '')])) $d['staff'][] = $x + ['_hnvTab' => 1];
    unset($d['hnv']);
    foreach (NS_LIST as $kind => $list) {
        if ($kind === 'hnv') continue;
        $rows = [];
        foreach (($d[$list] ?? []) as $r) { $r['_k'] = ns_k($kind, $r); $rows[] = $r; }
        $d[$list] = $rows;
    }
    // Ghép thay đổi còn chờ (hoặc đã gửi nhưng bản đọc chưa có)
    $pend = ns_pend_live((int) ($c['at'] ?? 0));
    foreach ($pend as $p) foreach ($p['patch'] as $x) ns_apply($d, $x);
    foreach (($d['staff'] ?? []) as $i => $x)
        if (str_starts_with((string) ($x['Mã nhân sự'] ?? ''), 'HNV-') && empty($x['Mã vị trí chính'])) { $d['staff'][$i]['Mã vị trí chính'] = 'VT05'; $d['staff'][$i]['Tên vị trí'] = 'Hoạt náo viên'; }
    $d['_at'] = (int) ($c['at'] ?? 0);
    if (!empty($c['stale'])) $d['_stale'] = $c['stale'];
    $q = ob_load(); $wait = [];
    foreach (array_merge($q['queue'], $q['failed']) as $it) $wait[$it['id']] = 1;
    $d['_pend'] = count(array_filter($pend, fn($p) => isset($wait[$p['id'] ?? ''])));
    return $d;
}

/** Ghép một thay đổi (giống ob_apply) nhưng giữ khoá số: ngày chấm công "1"…"31" là khoá số trong PHP, array_merge sẽ đánh lại số. */
function ns_apply(array &$d, array $p): void
{
    $rows = $d[$p['list']] ?? [];
    $at = null;
    foreach ($rows as $i => $r) if ((string) ($r[$p['key']] ?? '') === (string) $p['id']) { $at = $i; break; }
    if ($p['op'] === 'set' && $at !== null) $rows[$at] = $p['cols'] + $rows[$at];
    if ($p['op'] === 'add' && $at === null) $rows[] = $p['row'] + ['_row' => 0, '_web' => 1];
    $d[$p['list']] = array_values($rows);
}

/** Thay đổi còn phải ghép: đang chờ gửi, chưa gửi được, hoặc gửi xong sau lần đọc People OS gần nhất. Dọn cái cũ. */
function ns_pend_live(int $readAt): array
{
    $all = jload('nhansu-pend', []);
    if (!$all) return [];
    $q = ob_load(); $wait = [];
    foreach (array_merge($q['queue'], $q['failed']) as $it) $wait[$it['id']] = 1;
    $log = jload('outbox-log', []);
    $keep = []; $live = [];
    foreach ($all as $p) {
        $id = (string) ($p['id'] ?? '');
        $sent = (int) ($log[$id]['sentAt'] ?? 0);
        if (isset($wait[$id]) || ($sent && $sent >= $readAt - 5) || (!$sent && time() - (int) ($p['t'] ?? 0) < 86400)) { $keep[] = $p; $live[] = $p; }
    }
    if (count($keep) !== count($all)) jsave('nhansu-pend', $keep);
    return $live;
}

/** Lưu một dòng: vào hàng chờ chung (gửi People OS theo đợt) + ghép ngay vào bản đọc trên web. */
function ns_save(string $kind, array $key, array $cols, string $by, bool $mustExist = false): array
{
    if (!isset(NS_LIST[$kind])) throw new RuntimeException('Loại không đúng');
    foreach (NS_KEYS[$kind] as $k) if (trim((string) ($key[$k] ?? '')) === '') throw new RuntimeException('Thiếu ' . $k);
    foreach ($cols as $k => $v) {
        if (in_array($k, NS_NUM, true)) $cols[$k] = $v === '' || $v === null ? '' : (float) preg_replace('/[^\d.\-]/', '', str_replace(',', '.', (string) $v));
        elseif (is_string($v)) $cols[$k] = mb_substr(trim($v), 0, 1000);
    }
    $row = $key + $cols;
    $kk = ns_k($kind, $row);
    $patch = [['op' => 'add', 'list' => NS_LIST[$kind], 'key' => '_k', 'id' => $kk, 'row' => $row + ['_k' => $kk], 'end' => 1],
        ['op' => 'set', 'list' => NS_LIST[$kind], 'key' => '_k', 'id' => $kk, 'cols' => $cols]];
    $id = ob_push('nhansu', ['action' => 'nsSave', 'kind' => $kind, 'key' => $key, 'cols' => $cols, 'mustExist' => $mustExist, 'by' => $by,
        'name' => ($cols['Họ và tên'] ?? '') ?: implode(' · ', $key)], [], $by);
    ob_locked(function () use ($id, $patch) {
        $all = jload('nhansu-pend', []);
        $all[] = ['id' => $id, 't' => time(), 'patch' => $patch];
        jsave('nhansu-pend', $all);
    });
    return ['id' => $id, 'k' => $kk, 'queued' => true];
}

/**
 * Hồ sơ People OS của một tài khoản. Lần lượt: đúng họ tên; số điện thoại đăng nhập; đủ mọi chữ trong tên tài khoản dù viết ngược
 * ("Duy Lê" là Lê Thành Duy, "Duy Huỳnh" là Huỳnh Thành Duy); tên gọi cuối. Trùng từ hai người trở lên thì bỏ qua, không đoán.
 */
function ns_me(array $u, array $staff): ?array
{
    $name = trim((string) ($u['name'] ?? '')); $n = mb_strtolower($name);
    if ($n === '') return null;
    foreach ($staff as $s) if (mb_strtolower(trim((string) ($s['Họ và tên'] ?? ''))) === $n) return $s;
    $one = function (callable $f) use ($staff): ?array { $h = array_values(array_filter($staff, $f)); return count($h) === 1 ? $h[0] : null; };
    $tel = fn($p) => ltrim(norm_phone((string) $p), '0'); // Sheets hay bỏ số 0 đầu
    $t = $tel($u['phone'] ?? '');
    if ($t !== '' && ($s = $one(fn($s) => $tel($s['Số điện thoại'] ?? '') === $t))) return $s;
    $chu = fn($x) => array_values(array_unique(array_map('person_key', preg_split('/\s+/u', trim((string) $x), -1, PREG_SPLIT_NO_EMPTY))));
    $w = $chu($name);
    if (count($w) > 1 && ($s = $one(fn($s) => !array_diff($w, $chu($s['Họ và tên'] ?? ''))))) return $s;
    return $one(fn($s) => person_key((string) ($s['Họ và tên'] ?? '')) === person_key($name));
}

/** Mã mới cho người mới: NS-007 (nhân viên), HNV-001 (hoạt náo viên), TV-001 (thời vụ / tăng cường). */
function ns_next_code(string $prefix, array $staff): string
{
    $n = 0;
    foreach ($staff as $s) if (preg_match('/^' . preg_quote($prefix, '/') . '-(\d+)$/', (string) ($s['Mã nhân sự'] ?? ''), $m)) $n = max($n, (int) $m[1]);
    return $prefix . '-' . str_pad((string) ($n + 1), 3, '0', STR_PAD_LEFT);
}

const NS_PAY_STAFF = ['Cơ sở lương hiện hành', 'Lương tháng / đơn giá (đ)', 'Công chuẩn tháng', 'Ngày hiệu lực lương', 'Căn cứ / thỏa thuận lương', 'Ghi chú lương', 'Ngân hàng', 'Số tài khoản', 'Chủ tài khoản'];

/**
 * Ai vào được Phòng Nhân sự, Đào tạo (chị dặn 23/12): chị, người có quyền Phòng Nhân sự, Quản lý vận hành, Quầy, Sale, Livestream, Sản phẩm, Marketing.
 * Làm vườn, thời vụ, hoạt náo viên, bếp thì không: điểm KPI xem ở trang Việc, thưởng do chị tổng hợp.
 */
function ns_vao(array $u): bool
{
    if (($u['role'] ?? '') === 'chi' || can($u, 'phong_nhansu')) return true;
    $c = jload('nhansu-cache', [])['d'] ?? null; $d = $c ?: ns_data(false); // chỉ xem vị trí, không chờ đọc People OS mới
    $vt = (string) (ns_me($u, $d['staff'] ?? [])['Mã vị trí chính'] ?? '');
    if (in_array($vt, ['VT01', 'VT02', 'VT03'], true)) return true;
    if (in_array($vt, ['VT04', 'VT05', 'VT06', 'VT07', 'VT08'], true) || kp_vuon((string) ($u['name'] ?? ''))) return false;
    foreach ($d['pos'] ?? [] as $p) if ($vt !== '' && ($p['code'] ?? '') === $vt && preg_match('/live|sản phẩm|marketing/iu', ($p['name'] ?? '') . ' ' . ($p['dept'] ?? ''))) return true;
    return can($u, 'phong_sale') || can($u, 'quay_ban') || can($u, 'sanpham') || can($u, 'marketing');
}

/** Hoạt náo viên: vị trí VT05 hoặc mã HNV-. */
function ns_is_hnv(array $s): bool { return ($s['Mã vị trí chính'] ?? '') === 'VT05' || str_starts_with((string) ($s['Mã nhân sự'] ?? ''), 'HNV-'); }

/** Thời vụ, tăng cường: mã TV-, vị trí VT08 hoặc hợp đồng thời vụ. */
function ns_is_tv(array $s): bool { return str_starts_with((string) ($s['Mã nhân sự'] ?? ''), 'TV-') || ($s['Mã vị trí chính'] ?? '') === 'VT08' || preg_match('/thời vụ|tăng cường/iu', (string) ($s['Loại hợp đồng'] ?? '')) === 1; }

/** Cột hồ sơ nhân sự cố định mà Vận hành được xem (chị duyệt 21/12: xem danh sách, không xem lương thưởng). */
const NS_BASIC = ['Mã nhân sự', 'Họ và tên', 'Mã vị trí chính', 'Tên vị trí', 'Số điện thoại', 'Ngày bắt đầu', 'Trạng thái', 'Loại hợp đồng', 'Ngày kết thúc', 'Ngày nghỉ cố định', 'Lộ trình đào tạo thêm'];


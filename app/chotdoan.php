<?php
declare(strict_types=1);
/** Khung chốt đoàn 8 bước: hằng số và hàm dùng chung (chotdoan-api.php, api.php closeFlow). */
require_once __DIR__ . '/viec.php';
require_once __DIR__ . '/outbox.php';

/** Mục checklist bước Chuẩn bị, khớp PREP trong assets/chotdoan.js */
const CD_PREP = ['ct', 'food', 'hnv', 'nvl', 'goi', 'may', 'xe'];

/** 8 bước theo thứ tự. 'who' là bộ phận được bấm (chi luôn được). */
const CD_STEPS = [
    // 19/12 chị chốt một bộ 8 tên chung cho hồ sơ khách và khung chốt đoàn: 1 Liên hệ, 2 Báo giá, 3 Giữ chỗ, 4 Cọc, 5 Chuẩn bị,
    // 6 Ngày đón, cô ký, 7 Thu đủ, 8 Chăm sóc, kết thúc. Khung chốt đoàn là phần bước 4–8; 'b' = số bước chung, 'g' = tên bước chung.
    'hd'   => ['t' => 'Sale báo cọc', 'b' => 4, 'g' => 'Cọc', 'who' => ['sale'], 'next' => 'Tài chính xác nhận tiền cọc'],
    'coc'  => ['t' => 'Tài chính nhận cọc', 'b' => 4, 'g' => 'Cọc', 'who' => ['tc'], 'next' => 'Vận hành chuẩn bị đoàn'],
    'cb'   => ['t' => 'Vận hành chuẩn bị', 'b' => 5, 'g' => 'Chuẩn bị', 'who' => ['vh'], 'next' => 'Vận hành đón đoàn'],
    'ngay' => ['t' => 'Vận hành đón đoàn', 'b' => 6, 'g' => 'Ngày đón, cô ký', 'who' => ['vh'], 'next' => 'Cô ký biên bản'],
    'ky'   => ['t' => 'Cô ký biên bản', 'b' => 6, 'g' => 'Ngày đón, cô ký', 'who' => ['co'], 'next' => 'Vận hành báo thu tiền còn lại'],
    'tt'   => ['t' => 'Thu phần còn lại', 'b' => 7, 'g' => 'Thu đủ', 'who' => ['vh', 'tc'], 'next' => 'Sale chăm sóc sau đoàn'],
    'csk'  => ['t' => 'Sale chăm sóc', 'b' => 8, 'g' => 'Chăm sóc, kết thúc', 'who' => ['sale'], 'next' => 'Chờ review của cô'],
    'rv'   => ['t' => 'Cô review, kết thúc hợp đồng', 'b' => 8, 'g' => 'Chăm sóc, kết thúc', 'who' => ['co', 'sale'], 'next' => ''],
];
/** Tên đầy đủ theo bộ 8 bước chung: "Bước 4 · Cọc: Tài chính nhận cọc". */
function cd_lab(string $k): string { $s = CD_STEPS[$k] ?? null; return $s ? 'Bước ' . $s['b'] . ' · ' . $s['g'] . ': ' . $s['t'] : $k; }
const CD_RATES = ['tu' => 4, 'cu' => 3, 'data' => 2]; // % hoa hồng theo nguồn khách (chị chốt 18/12)
/** Các mục cô chấm sao ở trang đánh giá (chị dặn 19/12: nhiều mục để tính điểm thưởng chính xác). */
const RV_CRIT = ['don' => 'Đón tiếp, hướng dẫn', 'hnv' => 'Hoạt náo viên', 'hd' => 'Hoạt động, trò chơi', 'an' => 'Đồ ăn', 'at' => 'An toàn', 'vs' => 'Vệ sinh, khu vực', 'gio' => 'Đúng giờ, đúng lịch'];

/**
 * Thưởng Vận hành theo đánh giá (chị OK 19/12):
 *  - 'cho': chưa có đánh giá của cô → chưa tính.
 *  - 'dat': điểm trung bình ≥ 4, không mục nào ≤ 2, không sự cố Khẩn → tự vào "Chờ chị duyệt".
 *  - 'giu': còn lại → tạm giữ, chị chọn trả đủ / một nửa / không trả, ghi lý do.
 */
function cd_vhb_grade(array $r): array
{
    $d = $r['rv']['d'] ?? []; $khan = 0;
    foreach ((array) ($d['iss'] ?? []) as $x) if (($x['lvl'] ?? '') === 'Khẩn') $khan++;
    if (!cd_done($r, 'rv') || !isset($d['s'])) return ['st' => 'cho', 'why' => 'Chờ cô đánh giá', 's' => null, 'khan' => $khan];
    $s = (float) $d['s']; $min = !empty($d['c']) ? min(array_map('intval', (array) $d['c'])) : (int) round($s);
    $why = [];
    if ($s < 4) $why[] = 'điểm ' . $s . '★';
    if ($min <= 2) { $low = []; foreach ((array) ($d['c'] ?? []) as $k => $v) if ((int) $v <= 2) $low[] = (RV_CRIT[$k] ?? $k) . ' ' . $v . '★'; $why[] = 'mục thấp: ' . implode(', ', $low ?: [$min . '★']); }
    if ($khan) $why[] = $khan . ' sự cố Khẩn';
    return ['st' => $why ? 'giu' : 'dat', 'why' => $why ? implode(' · ', $why) : 'Đạt', 's' => $s, 'khan' => $khan];
}
/**
 * Chị chốt 22/12: mỗi đoàn hai phần riêng. Quản lý vận hành 1% khi đoàn chạy đủ chương trình; hoạt náo viên 1% khi được cô khen.
 * Cô khen: chị tích khi duyệt; chưa tích thì lấy mục "Hoạt náo viên" cô chấm đủ 5 sao.
 */
const VHB_HNV = 1;
function cd_vhb_khen(array $r, ?array $dc): bool
{
    if (isset($dc['kh'])) return $dc['kh'] === '1';
    return (int) ($r['rv']['d']['c']['hnv'] ?? 0) >= 5;
}
/** Người nhận phần Quản lý vận hành: chị đã chọn thì theo chị, chưa chọn thì người đang làm vị trí VT01 (chỉ khi có đúng một người). */
function vhb_mgr(array $cfg, array $staff): string
{
    if (($cfg['ns'] ?? '') !== '') return (string) $cfg['ns'];
    $L = array_values(array_filter($staff, fn($p) => ($p['Mã vị trí chính'] ?? '') === 'VT01' && !preg_match('/nghỉ|thôi/iu', (string) ($p['Trạng thái'] ?? ''))));
    return count($L) === 1 ? (string) ($L[0]['Mã nhân sự'] ?? '') : '';
}
/** Thưởng theo đoàn cho người nhận xem trong Phòng Nhân sự › Của tôi: đoàn đã thu đủ và đoàn đã cọc (tạm tính). */
function vhb_mine(): array
{
    $cfg = vhb_cfg(); $F = jload('close_flow', []); $rate = (float) $cfg['rate']; $L = []; $done = []; $soon = [];
    foreach (($F['rows'] ?? []) as $c => $r) $L[] = [(string) $c, $r];
    foreach (($F['arch'] ?? []) as $c => $A) foreach ((array) $A as $r) $L[] = [(string) $c, $r];
    foreach ($L as [$c, $r]) {
        if (!is_array($r) || !empty($r['cancel'])) continue;
        $m = $r['meta'] ?? []; $n = (string) ($m['name'] ?? $c);
        if (preg_match('/\[THỬ\]|\(thử\)/iu', $n)) continue;
        $x = ['name' => $n, 'date' => (string) ($m['date'] ?? '')];
        if (cd_done($r, 'tt')) {
            $v = $r['vhb'] ?? []; $rev = (float) ($v['rev'] ?? $r['tt']['d']['rev'] ?? $r['com']['rev'] ?? 0); $dc = $cfg['dec'][cd_vhb_key($c, $r)] ?? [];
            $pt = (string) ($v['pt'] ?? '') ?: (string) (is_array($dc['pt'] ?? '') ? implode(', ', $dc['pt']) : ($dc['pt'] ?? ''));
            $amt = (float) ($v['amt'] ?? round($rev * $rate / 100)); $paid = $pt !== '' || isset($dc['pt']);
            if ($paid) $amt = round($amt * (['nua' => .5, 'khong' => 0][$dc['pay'] ?? ''] ?? 1));
            $done[] = $x + ['amt' => $amt, 'ym' => substr((string) ($v['at'] ?? $r['tt']['at'] ?? ''), 0, 7), 'ok' => $paid];
        } elseif (cd_has_dep($r)) $soon[] = $x + ['amt' => round((float) ($m['total'] ?? 0) * $rate / 100)];
    }
    usort($done, fn($a, $b) => strcmp($b['date'], $a['date'])); usort($soon, fn($a, $b) => strcmp($a['date'], $b['date']));
    return ['rate' => $rate, 'ym' => ob_now()->format('Y-m'), 'done' => $done, 'soon' => $soon];
}
/** Tên vị trí VT01 trong People OS › Vị trí: chính sách ghi theo vị trí thì chỉ người giữ vị trí đó thấy. */
function vhb_vt01(): string
{
    foreach (ns_data(false)['pos'] ?? [] as $p) if (($p['code'] ?? '') === 'VT01' && ($p['name'] ?? '') !== '') return (string) $p['name'];
    return 'Vận hành';
}
/** Khoá quyết định thưởng của một lượt đoàn: mã đoàn + lúc Tài chính xác nhận thu đủ. */
function cd_vhb_key(string $cid, array $r): string { return $cid . '|' . (string) ($r['tt']['at'] ?? ''); }

/** Bộ phận người dùng được bấm. */
function cd_roles(array $u): array
{
    if (($u['role'] ?? '') === 'chi') return ['chi', 'sale', 'tc', 'vh'];
    $r = [];
    if (can($u, 'khach') || can($u, 'phong_sale')) $r[] = 'sale';
    if (can($u, 'taichinh')) $r[] = 'tc';
    if (can($u, 'phong_vanhanh')) $r[] = 'vh';
    return $r;
}

/** Dữ liệu nhỏ do người dùng gửi: chỉ chuỗi ngắn, số, mảng nông. */
function cd_clean($v, int $depth = 0)
{
    if (is_bool($v) || is_int($v) || is_float($v) || $v === null) return $v;
    if (is_string($v)) return mb_substr($v, 0, 600);
    if (is_array($v) && $depth < 4) {
        $o = [];
        foreach (array_slice($v, 0, 120, true) as $k => $x) $o[is_int($k) ? $k : mb_substr((string) $k, 0, 60)] = cd_clean($x, $depth + 1);
        return $o;
    }
    return null;
}

function cd_done(array $r, string $k): bool { return !empty($r[$k]['done']); }
function cd_current(array $r): string { foreach (array_keys(CD_STEPS) as $k) if (!cd_done($r, $k)) return $k; return ''; }

/** Phần người này được xem. Sale không xem biên bản cô ký; chỉ chị và Sale thấy hoa hồng. */
/**
 * Chị dặn 22/12: người nhận thưởng đoàn không được xem cô nhận xét, chấm sao. Vận hành (không giữ Phòng Sale) chỉ biết cô đã đánh giá.
 */
function cd_kin(array $u): bool { return ($u['role'] ?? '') !== 'chi' && can($u, 'phong_vanhanh') && !can($u, 'phong_sale'); }
function cd_an_rv(array $r): array
{
    if (isset($r['rv']['d'])) $r['rv']['d'] = array_intersect_key((array) $r['rv']['d'], ['iss' => 1, 'kc' => 1, 'gift' => 1, 'at' => 1]);
    return $r;
}

function cd_view(array $r, array $roles): array
{
    $chi = in_array('chi', $roles, true);
    if (in_array('kin', $roles, true)) $r = cd_an_rv($r);
    $only_sale = array_values(array_diff($roles, ['kin'])) === ['sale'];
    if ($only_sale && isset($r['ky'])) $r['ky'] = array_intersect_key($r['ky'], ['done' => 1, 'at' => 1, 'by' => 1, 'kids' => 1, 'doc' => 1]);
    if (!$chi && !in_array('sale', $roles, true)) unset($r['com']);
    unset($r['ky']['tok'], $r['rv']['tok']);
    // Tiền tính một chỗ ở máy chủ, trang chỉ hiện
    $r['est'] = cd_est((array) ($r['meta'] ?? []), (int) ($r['ngay']['d']['kids'] ?? 0) ?: (int) ($r['meta']['kids'] ?? 0));
    if (($r['sb']['st'] ?? '') === 'wait') $r['sb']['opts'] = cd_sb_opts($r);
    return $r;
}

/**
 * Khoá hồ sơ (chị chốt 18/12): review xong là khoá luôn lượt chốt đoàn này.
 * Lượt chuyển vào $d['arch'][cid], không sửa được nữa. Trường quay lại thì Sale tạo phiếu cọc mới, thành lượt mới.
 * Gọi bên trong ob_locked, trước jsave. Trả về số lượt.
 */
function cd_archive(array &$d, string $cid, string $by): int
{
    $r = $d['rows'][$cid] ?? null;
    if (!is_array($r)) return 0;
    $d['arch'] = $d['arch'] ?? []; $d['arch'][$cid] = $d['arch'][$cid] ?? [];
    $r['lock'] = ['at' => ob_now()->format('Y-m-d H:i'), 'by' => $by, 'round' => count($d['arch'][$cid]) + 1];
    unset($r['ky']['tok'], $r['rv']['tok']);
    $d['arch'][$cid][] = $r; unset($d['rows'][$cid]);
    return $r['lock']['round'];
}

/** Tên bộ phận ghi ở dấu tích (chị dặn 18/12: không ghi tên người, chỉ ghi bộ phận). */
const CD_DEPT = ['hd' => 'Sale', 'coc' => 'Tài chính', 'cb' => 'Vận hành', 'ngay' => 'Vận hành', 'ky' => 'Cô', 'tt' => 'Tài chính', 'csk' => 'Sale', 'rv' => 'Sale'];

/** Việc và checklist giao cho bộ phận kế tiếp khi một bước tích xong: [bộ phận Task OS, người làm, việc, checklist]. */
function cd_next_task(string $k, string $n, string $owner): ?array
{
    return match ($k) {
        'hd' => ['Tài chính', 'Tài chính', "Xác nhận tiền cọc đoàn $n", ['Đối chiếu sao kê ngân hàng', 'Ghi sổ thu cọc, gắn mã đoàn', 'Tích "Tài chính nhận cọc" trong khung chốt đoàn']],
        // 22:18 chị dặn: Task OS chỉ giữ việc quan trọng (tiền: Tài chính); việc Vận hành, Sale làm ngay trên khung, cần nhớ gì thì tự ghi
        'coc_off' => ['Điều hành', 'Điều hành', "Chuẩn bị đoàn $n", ['Đặt đồ ăn với bếp (gửi phiếu bếp)', 'Book đủ hoạt náo viên', 'Tính và xuất kho nguyên vật liệu hoạt động', 'Gọi cô chốt sĩ số, giờ đến, dị ứng', 'Kiểm tra máy móc, dụng cụ', 'Báo nhà xe đường vào, phương án vào vườn']],
        // Chị dặn 18/12 21:58: chỉ tạo việc Task OS cho quy trình cần (cọc, chuẩn bị, chăm sóc sau đoàn); ngày đón, cô ký Vận hành làm ngay trên khung
        'cb_off' => ['Điều hành', 'Điều hành', "Đón đoàn $n", ['Đón đoàn, điểm danh, nhập số bé thực tế', 'Niêm phong mẫu thức ăn (lưu 24 giờ)', 'Chia suất ăn, đối chiếu suất riêng', 'Kết thúc, thu hồi vật tư, đếm bé lên xe']],
        'ngay_off' => ['Điều hành', 'Điều hành', "Mời cô ký biên bản đoàn $n", ['Bấm "Gửi link cho cô ký" trong khung chốt đoàn', 'Cô quét QR, đọc biên bản, nhập số điện thoại', 'Cô ký xong thì báo thu tiền còn lại']],
        'ky_off' => ['Điều hành', 'Điều hành', "Báo thu tiền còn lại đoàn $n", ['Cho cô quét mã QR thanh toán hoặc nhận tiền mặt', 'Ghi số tiền thu tại vườn trong khung chốt đoàn']],
        'tt_off' => ['Sale', $owner, "Chăm sóc sau đoàn $n", ['D+1 cảm ơn, gửi album ảnh cho cô', 'D+2 gửi link review', 'D+7 hỏi cảm nhận phụ huynh, có vấn đề ghi Sổ sự cố', 'D+30 hỏi lịch năm sau, mời chương trình mới']],
        'csk_off' => ['Sale', $owner, "Nhận review đoàn $n và khoá hồ sơ", ['Gửi link review cho cô', 'Cô gửi review xong máy tự khoá hồ sơ; trường đi lại thì tạo phiếu cọc mới thành lượt mới']],
        default => null,
    };
}

/** Báo bộ phận sau bằng một việc trong Task OS (hàng chờ chung), kèm checklist. Lỗi thì bỏ qua, khung vẫn lưu. */
function cd_notify(string $dept, string $who, string $text, array $meta, string $by, string $cid, array $check = [], string $for = ''): void
{
    if (!ob_on('viec')) return;
    try {
        $date = (string) ($meta['date'] ?? '');
        $due = preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $date, $m) ? "$m[3]/$m[2]/$m[1]" : ob_now()->format('d/m/Y');
        $res = qv_add(['Bộ phận' => $dept, 'Người làm' => $who, 'Công việc' => $text, 'Hạn' => $due, 'Loại khách' => 'Đoàn trường',
            'Kết quả cần đạt' => implode("\n", array_map(fn($x) => '☐ ' . $x, $check)),
            'Mã khách' => $cid, 'Ghi chú' => 'Khung chốt đoàn: ' . (cfg('base_url') ?: '') . 'chotdoan.php?cid=' . rawurlencode($cid)], $by);
        // Nhớ mã việc theo bước: bộ phận tích xong bước đó thì việc tự chuyển Hoàn thành
        if ($for !== '' && !empty($res['code'])) ob_locked(function () use ($cid, $for, $res) { $d = jload('close_flow', []); if (!isset($d['rows'][$cid])) return; $d['rows'][$cid]['tasks'][$for] = $res['code']; jsave('close_flow', $d); });
    } catch (Throwable $e) { /* việc báo là phụ */ }
}
/** Bước $k vừa tích xong: việc Task OS của bước đó tự Hoàn thành (chị dặn 18/12 21:58). */
function cd_task_done(string $cid, string $k, string $by): void
{
    if (!ob_on('viec')) return;
    try {
        $code = (string) (jload('close_flow', [])['rows'][$cid]['tasks'][$k] ?? '');
        if ($code === '') return;
        ob_push('viec', ['action' => 'updateTask', 'row' => 0, 'code' => $code, 'status' => 'Hoàn thành', 'report' => 'Tự xong khi bộ phận tích bước trong khung chốt đoàn', 'by' => $by, 'files' => [], 'checks' => null, 'depts' => []],
            [['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'cols' => ['Trạng thái' => 'Hoàn thành', 'Cập nhật lúc' => ob_stamp() . ' · ' . $by . ' (tự xong theo khung chốt đoàn)']]], $by);
        ob_locked(function () use ($cid, $k) { $d = jload('close_flow', []); unset($d['rows'][$cid]['tasks'][$k]); jsave('close_flow', $d); });
    } catch (Throwable $e) { /* phụ */ }
}
const CD_TASK_FOR = ['hd' => 'coc', 'coc' => 'cb', 'tt' => 'csk'];

/**
 * Thưởng Quản lý vận hành (chị dặn 19/12, chốt lại 22/12): 1% doanh thu mỗi đoàn chạy đủ chương trình, Tài chính xác nhận thu đủ. Hoạt náo viên tính riêng, xem cd_vhb_khen.
 * Cài đặt data/vh_bonus.json {rate, ns, name}: chị chọn người nhận. Mỗi đoàn ghi r.vhb và một dòng People OS › Khoản trả thêm (Chờ duyệt).
 */
function vhb_cfg(): array { return jload('vh_bonus', []) + ['rate' => 1, 'ns' => '', 'name' => '']; }
function vhb_next_pt(): string
{
    require_once __DIR__ . '/nhansu.php';
    $d = ns_data(false); $n = 0;
    foreach (($d['extra'] ?? []) as $x) $n = max($n, (int) preg_replace('/\D/', '', (string) ($x['Mã khoản'] ?? '')));
    foreach ((jload('vh_bonus', [])['used'] ?? []) as $c) $n = max($n, (int) preg_replace('/\D/', '', (string) $c));
    $code = 'PT-' . str_pad((string) ($n + 1), 4, '0', STR_PAD_LEFT);
    ob_locked(function () use ($code) { $c = jload('vh_bonus', []); $c['used'] = array_slice(array_merge($c['used'] ?? [], [$code]), -200); jsave('vh_bonus', $c); });
    return $code;
}
/** Ghi một khoản thưởng / bonus vào People OS › Khoản trả thêm. */
function vhb_extra(string $ns, string $kind, float $amt, string $big, string $detail, string $ref, string $basis, string $by, bool $ok): string
{
    require_once __DIR__ . '/nhansu.php';
    $pt = vhb_next_pt();
    ns_save('extra', ['Mã khoản' => $pt], ['Kỳ lương' => ob_now()->format('Y-m'), 'Mã nhân sự' => $ns, 'Loại khoản' => $kind, 'Mục lớn' => $big, 'Mục chi tiết' => $detail,
        'Số tiền (đ)' => (string) round($amt), 'Booking ID / Task ID' => $ref, 'Căn cứ / chứng từ' => $basis, 'Trạng thái duyệt' => $ok ? 'Đã duyệt' : 'Chờ duyệt'], $by);
    return $pt;
}
function cd_vh_bonus(string $cid, string $by): void
{
    try {
        $cfg = vhb_cfg(); $rate = (float) $cfg['rate'];
        $r = ob_locked(function () use ($cid, $rate, $cfg) {
            $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
            if (!is_array($r) || !empty($r['vhb']) || !cd_done($r, 'tt')) return null;
            $rev = (float) ($r['tt']['d']['rev'] ?? $r['com']['rev'] ?? 0);
            $r['vhb'] = ['rev' => $rev, 'rate' => $rate, 'amt' => round($rev * $rate / 100), 'at' => ob_now()->format('Y-m-d H:i'), 'ns' => $cfg['ns'], 'name' => $cfg['name']];
            $d['rows'][$cid] = $r; jsave('close_flow', $d); return $r;
        });
        // Từ 19/12: chưa ghi People OS ở đây. Đợi cô đánh giá, chị duyệt cả tháng một lần (op vhbMonth) rồi mới ghi, chia theo hoạt náo viên trực đoàn.
    } catch (Throwable $e) { /* thưởng ghi sau được */ }
}

/** Đoàn đã cọc (Sale tích bước 1, tạo phiếu cọc hoặc Tài chính nhận cọc). */
function cd_has_dep(array $r): bool { return cd_done($r, 'hd') || cd_done($r, 'coc') || !empty($r['coc']['info']); }
/**
 * Chị dặn 19/12: Sale nhận cọc là báo liền Vận hành: số đỏ trên Phòng Vận hành (op vhnew) + một việc GẤP cho Điều hành.
 * Mỗi lượt chỉ báo một lần (r.vhAlert).
 */
function cd_vh_alert(string $cid, string $by): void
{
    try {
        $r = ob_locked(function () use ($cid) {
            $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
            if (!is_array($r) || !empty($r['vhAlert']) || !cd_has_dep($r) || cd_done($r, 'cb')) return null;
            $r['vhAlert'] = ['at' => ob_now()->format('Y-m-d H:i')]; $d['rows'][$cid] = $r; jsave('close_flow', $d); return $r;
        });
        if (!$r) return;
        $m = $r['meta'] ?? []; $n = (string) ($m['name'] ?? $cid);
        $date = (string) ($m['date'] ?? '');
        $when = preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $date, $x) ? " (đến $x[3]/$x[2])" : '';
        cd_notify('Điều hành', 'Điều hành', "GẤP · Đoàn $n đã cọc$when: Vận hành nhận và chuẩn bị ngay", ['date' => ob_now()->format('Y-m-d')], $by, $cid,
            ['Bấm "Đã nhận" ở ô Đoàn mới cọc trên Phòng Vận hành', 'Gửi phiếu bếp (có menu món)', 'Xếp đủ hoạt náo viên, lịch xen kẽ', 'Tính nguyên vật liệu hoạt động', 'Gọi cô chốt sĩ số, giờ đến']);
    } catch (Throwable $e) { /* báo là phụ */ }
}

function cd_token(string $kind, string $cid): string { return substr(hash_hmac('sha256', $kind . '|' . $cid . '|' . bin2hex(random_bytes(8)), (string) cfg('api_key', 'vcn')), 0, 32); }


/**
 * Gửi tình trạng khung chốt đoàn về Booking Calendar (Sales OS), khớp theo mã khách (Customer ID).
 * Mỗi bộ phận một cột: bước nào đã tích (giờ), bước nào đang làm (đã tích mấy mục). Chị dặn 18/12 21:24.
 * Đi qua hàng chờ phòng Sale (gửi theo đợt, ghi đè cùng một dòng nên gửi nhiều lần vẫn đúng).
 */
const CD_CKS = ['hd' => 3, 'coc' => 2];
function cd_sheet_lines(array $r, string $dept): string
{
    $own = ['sale' => ['hd', 'csk', 'rv'], 'tc' => ['coc', 'tt'], 'vh' => ['cb', 'ngay', 'ky', 'tt']][$dept];
    $cur = cd_current($r); $n = 0; $out = [];
    foreach (CD_STEPS as $k => $s) {
        $n++;
        if (!in_array($k, $own, true)) continue;
        $d = $r[$k]['d'] ?? [];
        if ($k === 'tt' && $dept === 'vh') { // Vận hành chỉ báo thu, Tài chính tích xong bước
            if (!empty($d['rep'])) $out[] = '✓ Bước 7 · Thu đủ: Vận hành báo thu' . (isset($d['paid']) ? ' ' . number_format((float) $d['paid'], 0, ',', '.') . 'đ' : '') . ' · ' . ($d['rep']['at'] ?? '');
            elseif ($cur === 'tt') $out[] = '⏳ Bước 7 · Thu đủ: Vận hành báo thu';
            continue;
        }
        if ($k === 'rv' && !empty($d['iss'])) $out[] = '⚠ ' . count($d['iss']) . ' vấn đề kết ca';
        if (cd_done($r, $k)) { $out[] = '✓ ' . cd_lab($k) . ' · ' . ($r[$k]['at'] ?? ''); continue; }
        if ($k === $cur) {
            $ck = array_filter((array) ($d['ck'] ?? []));
            $out[] = '⏳ ' . cd_lab($k) . (isset(CD_CKS[$k]) ? ' · đã tích ' . count($ck) . '/' . CD_CKS[$k] . ' mục' : '');
        }
    }
    return $out ? implode("\n", $out) : 'Chưa tới lượt';
}
// Hoạt náo viên: kho trên web (data/hnv.json) + hoạt náo viên trong People OS (bản đã đọc về, mã HNV-…)
function cd_hnv_all(): array
{
    // 19/12: People OS (Phòng Nhân sự) là danh sách gốc. Trước đây bạn nhập ở web (em A, em B) trùng mã che mất bạn thật Duy đã sửa trong People OS.
    $out = []; $seen = []; $H = jload('hnv', []); $ov = $H['ov'] ?? [];
    $nc = jload('nhansu-cache', []); $c = $nc['d'] ?? []; $web = [];
    foreach ($H['rows'] ?? [] as $x) $web[(string) ($x['id'] ?? '')] = $x;
    foreach (array_merge($c['hnv'] ?? [], $c['staff'] ?? []) as $p) {
        $id = trim((string) ($p['Mã nhân sự'] ?? ''));
        if ($id === '' || isset($seen[$id]) || !(str_starts_with($id, 'HNV-') || ($p['Mã vị trí chính'] ?? '') === 'VT05')) continue;
        $gone = preg_match('/nghỉ|thôi/iu', (string) ($p['Trạng thái'] ?? '')) === 1;
        if ($gone && !str_starts_with($id, 'HNV-')) continue; // hoạt náo viên đã nghỉ vẫn hiện (active = false) để Vận hành cho làm lại
        $seen[$id] = 1;
        $tel = trim((string) ($p['Số điện thoại'] ?? '')); if (preg_match('/^[1-9]\d{8}$/', $tel)) $tel = '0' . $tel; // Sheets hay bỏ số 0 đầu
        $x = ['id' => $id, 'name' => (string) ($p['Họ và tên'] ?? $id), 'phone' => $tel, 'skill' => (string) ($p['Ghi chú cần thiết'] ?? ''), 'active' => !$gone, 'src' => 'People OS'];
        // Bản Vận hành sửa trên web dùng tới khi People OS đọc về đã có (28/12: sửa trên web ghi luôn về People OS)
        $e = isset($ov[$id]) && is_array($ov[$id]) ? $ov[$id] : null;
        // Trước 28/12, bạn thêm ở web rồi sửa thì bản sửa nằm trong rows và không hiện ra: lấy lại nếu đúng người đó
        if (!$e && !empty($web[$id]['eat']) && mb_strtolower(trim((string) $web[$id]['name'])) === mb_strtolower(trim($x['name']))) $e = $web[$id];
        if ($e && !cd_hnv_synced($e, (int) ($nc['at'] ?? 0))) $x = array_merge($x, array_intersect_key($e, array_flip(['name', 'phone', 'skill', 'active'])));
        $out[] = $x;
    }
    // Bạn mới Vận hành vừa thêm trên web, People OS chưa có (chờ đợt gửi)
    foreach (($H['rows'] ?? []) as $x) { $id = (string) ($x['id'] ?? ''); if ($id === '' || isset($seen[$id])) continue; $seen[$id] = 1; $out[] = $x; }
    return $out;
}
/** Bản sửa trên web đã có trong bản People OS vừa đọc chưa (gửi xong rồi mới đọc). Bản sửa cũ chưa từng gửi (không có pid) thì vẫn dùng. */
function cd_hnv_synced(array $e, int $readAt): bool
{
    $pid = (string) ($e['pid'] ?? '');
    if ($pid === '') return false;
    $l = jload('outbox-log', [])[$pid] ?? null;
    if ($l === null) return $readAt > (int) ($e['ts'] ?? 0) + 86400;
    return !empty($l['sentAt']) && $readAt > (int) $l['sentAt'] + 5;
}
/** Lần thêm, sửa hoạt náo viên gần nhất (mới trước). */
function cd_hnv_log(): array { return array_slice(array_reverse(jload('hnv', [])['log'] ?? []), 0, 40); }
/** Số di động Việt Nam 10 số bắt đầu bằng 0. */
function cd_tel_ok(string $p): bool { return preg_match('/^0[35789]\d{8}$/', norm_phone($p)) === 1; }
/**
 * Lịch nhân sự một tháng, thêm 6 ngày hai đầu để tuần vắt qua tháng vẫn đủ (chị dặn 28/12: Duy nhìn biết ngày nào có bao nhiêu người, bạn nào làm gì).
 * Gộp ba nguồn: xếp theo vai trò (vhb_<ngày>.json slot), ca Đặt người (vhb_glob orders), hoạt náo viên xếp cho đoàn (khung chốt đoàn).
 */
function cd_staff_month(string $ym): array
{
    $D = []; $t0 = strtotime($ym . '-01 -6 day'); $t1 = strtotime(date('Y-m-t', strtotime($ym . '-01')) . ' +6 day');
    $from = date('Y-m-d', $t0); $to = date('Y-m-d', $t1); $in = fn($d) => $d >= $from && $d <= $to;
    $put = function (string $iso, string $n, string $r, array $x = []) use (&$D) {
        if ($n === '') return;
        $k = $n . '|' . $r; $o = $D[$iso]['p'][$k] ?? ['n' => $n, 'r' => $r, 'f' => '', 't' => '', 'd' => ''];
        if (($x['f'] ?? '') !== '' && $o['f'] === '') { $o['f'] = $x['f']; $o['t'] = $x['t'] ?? ''; }
        if (($x['d'] ?? '') !== '' && !str_contains($o['d'], $x['d'])) $o['d'] = trim($o['d'] . ', ' . $x['d'], ', ');
        $D[$iso]['p'][$k] = $o;
    };
    for ($iso = $from; $iso <= $to; $iso = date('Y-m-d', strtotime($iso . ' +1 day'))) {
        foreach ((array) (jload('vhb_' . $iso, [])['slot'] ?? []) as $z => $L) foreach ((array) $L as $p) $put($iso, (string) $p, (string) $z);
    }
    foreach (jload('vhb_glob', [])['orders'] ?? [] as $o) {
        $iso = (string) ($o['date'] ?? '');
        if (!$in($iso) || ($o['st'] ?? '') === 'Huỷ') continue;
        foreach ($o['names'] ?? [] as $p) $put($iso, (string) $p, (string) $o['role'], ['f' => (string) ($o['from'] ?? ''), 't' => (string) ($o['to'] ?? ''), 'd' => (string) ($o['doan'] ?? '')]);
        $hold = array_values(array_filter($o['reg'] ?? [], fn($r) => ($r['st'] ?? '') === 'hold'));
        foreach ($hold as $r) $D[$iso]['hold'][] = ['n' => (string) (($r['sys'] ?? '') ?: ($r['n'] ?? '')), 'r' => (string) $o['role']];
        $lack = (int) ($o['qty'] ?? 0) - count($o['names'] ?? []) - count($hold);
        if ($lack > 0) $D[$iso]['lack'][(string) $o['role']] = ($D[$iso]['lack'][(string) $o['role']] ?? 0) + $lack;
    }
    $F = jload('close_flow', []); $names = []; foreach (cd_hnv_all() as $h) $names[(string) $h['id']] = (string) $h['name'];
    $R = array_values($F['rows'] ?? []); foreach ($F['arch'] ?? [] as $A) foreach ((array) $A as $r) $R[] = $r;
    foreach ($R as $r) {
        if (!is_array($r)) continue;
        $iso = substr((string) ($r['meta']['date'] ?? ''), 0, 10);
        if (!$in($iso) || !empty($r['cancel'])) continue;
        foreach ((array) ($r['cb']['d']['hnv'] ?? []) as $id) if (is_string($id)) $put($iso, $names[$id] ?? $id, 'HNV cho đoàn', ['d' => (string) ($r['meta']['name'] ?? '')]);
    }
    foreach ($D as &$x) $x['p'] = array_values($x['p'] ?? []);
    unset($x); ksort($D);
    return $D;
}
// Lịch hoạt động + phân công hoạt náo viên của đoàn → Operation OS tab "Phân công HNV"
function cd_plan(string $cid, array $r, string $by): void
{
    if ($cid === '' || !function_exists('ob_on') || !ob_on('vuon')) return;
    try {
        $d = $r['cb']['d'] ?? []; $m = $r['meta'] ?? []; $base = $d['sched'] ?? []; $plan = (array) ($d['plan'] ?? []); $ids = array_values(array_filter((array) ($d['hnv'] ?? []), 'is_string'));
        if (!$ids) return;
        if (!$base) foreach ((array) ($m['acts'] ?? []) as $a) $base[] = ['t' => preg_replace('/^\s*\d{1,2}:\d\d\s*[·\-–:]?\s*/u', '', (string) $a), 'm' => 30];
        $names = []; foreach (cd_hnv_all() as $h) $names[(string) $h['id']] = (string) ($h['name'] ?? '');
        $t0 = preg_match('/(\d{1,2}):(\d\d)/', (string) ($m['from'] ?? ''), $mm) ? (int) $mm[1] * 60 + (int) $mm[2] : 480;
        $day = preg_match('/^(\d{4})-(\d\d)-(\d\d)/', (string) ($m['date'] ?? ''), $dm) ? "$dm[3]/$dm[2]/$dm[1]" : '';
        $rows = [];
        foreach ($ids as $id) {
            $t = $t0;
            foreach ((array) ($plan[$id] ?? $base) as $s) {
                $min = max(0, (int) ($s['m'] ?? 0));
                $rows[] = ['date' => $day, 'time' => sprintf('%02d:%02d', intdiv($t, 60), $t % 60), 'act' => (string) ($s['t'] ?? ''), 'min' => $min, 'codes' => $id, 'names' => $names[$id] ?? $id, 'note' => (string) ($s['n'] ?? '')];
                $t += $min;
            }
        }
        ob_push('vuon', ['action' => 'hnvPlan', 'code' => $cid, 'by' => $by, 'name' => (string) ($m['name'] ?? ''), 'note' => (string) ($d['planNote'] ?? ''), 'rows' => $rows], [], $by);
    } catch (Throwable $e) { /* không chặn việc lưu trên web */ }
}
// Thư mục Drive của trường (chị dặn 18/12 22:18): giữ chỗ là tạo; mọi file của đoàn lưu vào đây qua hàng chờ 'sale'
const CD_DRIVE_SUB = ['hd' => '1. Báo giá, hợp đồng, cọc', 'cb' => '2. Vận hành chuẩn bị', 'ngay' => '3. Ngày đón, biên bản cô ký', 'tt' => '4. Thanh toán, chăm sóc'];
/** $files: [['name'=>…, 'mime'=>…, 'bin'=>nội dung]]; $sub: khoá CD_DRIVE_SUB. Không có file thì chỉ tạo thư mục. */
function cd_drive(string $cid, string $name, string $sub, array $files, string $by): void
{
    if ($cid === '' || !function_exists('ob_on') || !ob_on('sale')) return;
    try {
        if ($name === '') $name = (string) (jload('close_flow', [])['rows'][$cid]['meta']['name'] ?? '');
        $f = array_map(fn($x) => ['name' => (string) $x['name'], 'mime' => (string) $x['mime'], 'data' => base64_encode((string) $x['bin'])], $files);
        ob_push('sale', ['action' => 'cdFile', 'code' => $cid, 'cid' => $cid, 'name' => $name, 'sub' => CD_DRIVE_SUB[$sub] ?? '', 'files' => $f], [], $by);
    } catch (Throwable $e) { /* không chặn việc lưu trên web */ }
}
/** Loại hồ sơ (tủ hồ sơ khách) → thư mục con trên Drive */
function cd_drive_sub(string $type): string
{
    if (preg_match('/biên bản|ảnh đoàn|ngày đón/iu', $type)) return 'ngay';
    if (preg_match('/thanh toán|phiếu thu|review|chăm sóc/iu', $type)) return 'tt';
    if (preg_match('/vận hành|hoạt náo|bếp|nguyên vật liệu|lịch hoạt động/iu', $type)) return 'cb';
    return 'hd';
}
function cd_sheet(string $cid, array $r, string $by): void
{
    if ($cid === '' || !function_exists('ob_on') || !ob_on('sale')) return;
    if (!array_filter(array_keys(CD_STEPS), fn($k) => !empty($r[$k]))) return; // chưa vào bước cọc
    try {
        $cur = cd_current($r); $i = array_search($cur, array_keys(CD_STEPS), true);
        $m = $r['meta'] ?? [];
        $args = ['action' => 'cdBook', 'code' => $cid, 'by' => $by,
            'step' => !empty($r['cancel']) ? (($r['cancel']['kind'] ?? '') === 'hoan' ? 'Huỷ đoàn, hoàn cọc ' . number_format((int) ($r['cancel']['amt'] ?? 0), 0, ',', '.') . 'đ' : 'Đã huỷ phiếu cọc') . ' · ' . ($r['cancel']['why'] ?? '')
                : ($cur === '' ? 'Xong 8 bước' : cd_lab($cur)),
            'sale' => cd_sheet_lines($r, 'sale'), 'tc' => cd_sheet_lines($r, 'tc'), 'vh' => cd_sheet_lines($r, 'vh'),
            'dep' => cd_done($r, 'coc') ? 'Đã cọc' : '',
            'meta' => ['name' => $m['name'] ?? '', 'date' => $m['date'] ?? '', 'from' => $m['from'] ?? '', 'to' => $m['to'] ?? '', 'prog' => $m['prog'] ?? '', 'kids' => $m['kids'] ?? '', 'owner' => $m['owner'] ?? '']];
        // Đã xác nhận số bé trên khung thì ghi đè cột Trẻ em
        if (!empty($r['sb'])) $args['kids'] = (int) $r['sb']['kids'];
        ob_push('sale', $args, [], $by);
    } catch (Throwable $e) { /* không chặn việc tích trên web */ }
}

/**
 * Tiền vào từ khung chốt đoàn (chạy thử 19/12: tích cọc, tích thu đủ mà Thu chi / Financial OS không có dòng nào).
 * Tài chính xác nhận cọc → một dòng Thu "Thu tiền cọc đoàn …"; Tài chính xác nhận thu đủ → một dòng Thu phần còn lại
 * (số Vận hành báo thu). Vào Nhập nhanh, Chờ đối soát, gắn mã đoàn. Mỗi bước một lần (data/cd_money.json).
 */
function cd_money_in(string $cid, string $k, array $r, string $by): void
{
    if (!function_exists('ob_on') || !ob_on('thuchi')) return;
    $m = $r['meta'] ?? []; $name = (string) ($m['name'] ?? $cid);
    if ($k === 'coc') {
        $amt = (int) ($r['hd']['d']['amt'] ?? 0) ?: (int) ($r['coc']['info']['amt'] ?? 0);
        $way = (string) ($r['coc']['info']['how'] ?? 'Chuyển khoản'); $txt = 'Thu tiền cọc đoàn ' . $name . (!empty($r['coc']['info']['code']) ? ' (' . $r['coc']['info']['code'] . ')' : '');
    } elseif ($k === 'tt') {
        $amt = (int) ($r['tt']['d']['paid'] ?? 0); $way = (string) ($r['tt']['d']['way'] ?? 'Chuyển khoản'); $txt = 'Thu phần còn lại đoàn ' . $name;
    } else return;
    if ($amt <= 0) return;
    $key = $cid . ':' . $k;
    $seen = jload('cd_money', []); if (!empty($seen[$key])) return;
    $now = new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    $code = 'NN-' . $now->format('ymd') . '-8' . sprintf('%05d', crc32($key) % 100000);
    $dmy = $now->format('d/m/Y'); $at = $now->format('d/m/Y H:i');
    $txt .= ' · ' . $way . ' · từ khung chốt đoàn';
    $row = ['Thời điểm nhập' => $at, 'Ngày giao dịch' => $dmy, 'Thu / Chi' => 'Thu', 'Số tiền' => (string) $amt, 'Nội dung' => $txt, 'Mã dự án' => $cid, 'Danh mục' => 'Doanh thu đoàn', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát'];
    ob_push('thuchi', ['action' => 'quickEntry', 'code' => $code, 'type' => 'Thu', 'amount' => (string) $amt, 'content' => $txt, 'project' => $cid, 'cat' => 'Doanh thu đoàn',
        'method' => $way, 'date' => $dmy, 'by' => $by, 'raw' => $txt],
        [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row], ['op' => 'add', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => $row]], $by);
    $seen[$key] = ['code' => $code, 'amt' => $amt, 'at' => $at]; jsave('cd_money', $seen);
}

/**
 * Tính lại từng dòng tiền của báo giá theo số bé $n (chị dặn 29/12). $unit: đơn giá mới mỗi bé, null là giữ đơn giá đã chốt.
 * Dòng theo bé nhân số bé mới; ưu đãi % tính lại trên tiền chương trình mới (trước 29/12 khoản "Giảm thêm 10%" đứng yên nên tổng sai);
 * suất ăn tặng tính lại theo mỗi 20 bé; suất thầy cô, xe… giữ nguyên. Trả [money, total].
 */
function cd_recount(array $m, int $n, ?float $unit = null): array
{
    $plan = (int) ($m['kids'] ?? 0); $tot = (float) ($m['total'] ?? 0); $mo = $m['money'] ?? null;
    if ($plan <= 0) return [$mo, $tot];
    if ($n === $plan && $unit === null) return [$mo, $tot];
    if (!is_array($mo) || empty($mo['up'])) return [$mo, round($tot * $n / $plan)];
    $dot = fn($x) => number_format((float) $x, 0, ',', '.');
    $relab = fn(string $t) => preg_replace('/(?<![\d.,])' . $plan . '(?=\s*(?:bé|khách)(?!\p{L}))/u', (string) $n, $t);
    // Dòng theo bé: ghi "83 bé" / "83 khách", hoặc dịch vụ có số lượng đúng bằng số bé ("· 83 cái")
    $perKid = fn(string $t) => (bool) preg_match('/(?<!\p{L})bé(?!\p{L})/u', $t) || (bool) preg_match('/(?<![\d.,])' . $plan . '\s*khách(?!\p{L})/u', $t);
    $old = ['up' => 0.0, 'off' => 0.0]; $up = []; $base0 = $base = 0.0;
    foreach (array_values((array) $mo['up']) as $i => $l) {
        $t = (string) ($l[0] ?? ''); $a = (float) ($l[1] ?? 0); $old['up'] += $a; $b = $a;
        if ($i === 0) {
            $base0 = $a; $b = $unit !== null ? $unit * $n : $a * $n / $plan; $t = (string) $relab($t);
            if ($unit !== null) $t = (string) preg_replace('/(bé|khách)\s*×\s*[\d.]+/u', '$1 × ' . $dot($unit), $t);
            $base = $b;
        } elseif ($perKid($t)) { $b = $a * $n / $plan; $t = (string) $relab($t); }
        elseif ($plan >= 10 && preg_match('/· ' . $plan . '(?=\s+(?!suất|×)\p{L})/u', $t)) { $b = $a * $n / $plan; $t = (string) preg_replace('/· ' . $plan . '(?=\s)/u', '· ' . $n, $t); }
        $up[] = [$t, round($b)];
    }
    // Ưu đãi: trừ mỗi bé trước, rồi % mã ưu đãi, rồi "Giảm thêm %" (cùng thứ tự với máy tính báo giá)
    $off = []; $kidOff = 0.0; $pcts = []; $extra = [];
    foreach (array_values((array) ($mo['off'] ?? [])) as $i => $l) {
        $t = (string) ($l[0] ?? ''); $a = (float) ($l[1] ?? 0); $old['off'] += $a; $b = $a;
        if (preg_match('/tặng (\d+) suất × ([\d.]+)/u', $t, $x)) {
            $every = max(1, (int) ($m['free']['every'] ?? 20)); $per = max(1, (int) ($m['free']['per'] ?? 1));
            $c = isset($m['free']['fixed']) ? (int) $m['free']['fixed'] : intdiv($n, $every) * $per; $cap = (int) ($m['teachers'] ?? 0); if ($cap > 0) $c = min($c, $cap);
            $b = $c * (int) str_replace('.', '', $x[2]); $t = str_replace('tặng ' . $x[1] . ' suất', 'tặng ' . $c . ' suất', $t);
        } elseif (preg_match('/^Giảm thêm ([\d.]+)%/u', $t, $x)) $extra[$i] = (float) $x[1];
        elseif (preg_match('/giảm ([\d.]+)%/u', $t, $x)) $pcts[$i] = (float) $x[1];
        elseif ($perKid($t)) { $b = $a * $n / $plan; $t = (string) $relab($t); $kidOff += $b; }
        $off[$i] = [$t, round($b)];
    }
    $pctOff = round(($base - $kidOff) * array_sum($pcts) / 100); $sum = 0.0; $last = array_key_last($pcts);
    foreach ($pcts as $i => $v) { $a = $i === $last ? $pctOff - $sum : round(($base - $kidOff) * $v / 100); $off[$i][1] = $a; $sum += $a; }
    foreach ($extra as $i => $v) $off[$i][1] = round(($base - $kidOff - $pctOff) * $v / 100);
    $sub = array_sum(array_column($up, 1)); $totOff = array_sum(array_column($off, 1));
    $total = round(max(0, $sub - $totOff + ($tot - ($old['up'] - $old['off'])))); // giữ phần chênh làm tròn của báo giá
    return [['up' => $up, 'off' => array_values($off), 'sub' => $sub, 'totOff' => $totOff, 'total' => $total], $total];
}
/** Doanh thu theo số bé thực tế, giữ đơn giá đã chốt. */
function cd_est(array $m, int $kids): float { return (float) cd_recount($m, $kids)[1]; }

/* ---------- Điều hành xác nhận số bé (chị dặn 29/12) ----------
 * r.sb = {base: số liệu báo giá Sale chốt, kids: số bé xác nhận, st: ok | wait, way: cách tính tiền, bill: số bé tính tiền, why, at, by, log}
 * Số bé luôn cập nhật ngay (bếp, hoạt náo viên, biên bản cần số thật). Hụt nhiều thì chỉ TIỀN dừng lại, chờ chị chọn cách tính. */
const CD_HUT_PCT = 10;            // chị chọn 29/12: hụt quá 10% hoặc đổi bậc giá thì chờ chị duyệt
const CD_TIERS = [30, 50, 80, 120]; // mốc bậc giá theo số bé (Product OS)
const CD_SB_FIELDS = ['kids', 'total', 'money', 'menu', 'special'];
function cd_tier(int $n): int { $t = 0; foreach (CD_TIERS as $x) if ($n >= $x) $t = $x; return $t; }
/** Lý do phải chờ chị; chuỗi rỗng là tự tính được. */
function cd_sb_why(array $base, array $m, int $n): string
{
    $plan = (int) ($base['kids'] ?? 0); $o = [];
    if ($plan <= 0) return '';
    if (($plan - $n) * 100 > $plan * CD_HUT_PCT) $o[] = 'hụt ' . str_replace('.', ',', (string) round(($plan - $n) * 100 / $plan, 1)) . '% (quá ' . CD_HUT_PCT . '%)';
    // tiers = [] là chương trình riêng, không có bậc giá; chưa có tiers (đoàn cũ) thì coi như có
    if (($m['tiers'] ?? null) !== [] && cd_tier($n) !== cd_tier($plan)) $o[] = 'đổi bậc giá' . (cd_tier($n) ? ' (từ ' . cd_tier($n) . ' bé)' : ' (dưới 30 bé, báo giá riêng)');
    return implode(', ', $o);
}
/** Các cách tính tiền cho chị chọn: [mã => tổng tiền]. */
function cd_sb_opts(array $r): array
{
    $sb = $r['sb'] ?? null; if (!is_array($sb)) return [];
    $b = $sb['base'] + (array) ($r['meta'] ?? []); $n = (int) $sb['kids'];
    $o = ['real' => cd_recount($b, $n)[1]];
    $t = cd_tier($n); $u = (float) ($r['meta']['tiers'][(string) $t] ?? 0);
    if ($t && $u > 0 && $t !== cd_tier((int) $b['kids'])) $o['table'] = cd_recount($b, $n, $u)[1];
    $o['keep'] = (float) ($b['total'] ?? 0);
    return $o;
}
/** Ghép số bé đã xác nhận và tiền vào meta: mọi phiếu, danh sách, sổ đều đọc meta. Luôn tính từ số gốc, đổi nhiều lần không cộng dồn sai số. */
function cd_sb_apply(array $r): array
{
    $sb = $r['sb'] ?? null; if (!is_array($sb)) return $r;
    $b = $sb['base'] + (array) ($r['meta'] ?? []); $n = (int) $sb['kids']; $plan = (int) $b['kids'];
    [$mo, $tot] = [$b['money'] ?? null, (float) ($b['total'] ?? 0)];
    if ($sb['st'] === 'ok') {
        if ($sb['way'] === 'real') [$mo, $tot] = cd_recount($b, $n);
        elseif ($sb['way'] === 'table') [$mo, $tot] = cd_recount($b, $n, (float) ($r['meta']['tiers'][(string) cd_tier($n)] ?? 0));
        elseif ($sb['way'] === 'min') [$mo, $tot] = cd_recount($b, (int) $sb['bill']);
    }
    // Món ghi "× 83 suất": đổi theo số bé, trừ khi trùng số thầy cô
    $fix = fn($t) => $plan > 0 && $plan !== (int) ($r['meta']['teachers'] ?? 0) ? (string) preg_replace('/×\s*' . $plan . '(?![\d.,])/u', '× ' . $n, (string) $t) : (string) $t;
    $r['meta'] = array_merge((array) $r['meta'], ['kids' => $n, 'total' => $tot, 'money' => $mo, 'menu' => array_map($fix, (array) ($b['menu'] ?? [])), 'special' => $fix($b['special'] ?? '')]);
    return $r;
}
/** Đặt số bé mới trên một đoàn. Gọi trong ob_locked. */
function cd_sb_set(array $r, int $n, string $by): array
{
    $m = (array) ($r['meta'] ?? []);
    $base = $r['sb']['base'] ?? array_intersect_key($m, array_flip(CD_SB_FIELDS)); $from = (int) ($m['kids'] ?? 0);
    $base += ['kids' => 0, 'total' => 0]; if ((int) $base['kids'] <= 0) $base['kids'] = $n;
    $why = cd_sb_why($base, $m, $n); $at = ob_now()->format('Y-m-d H:i');
    $log = array_slice(array_merge($r['sb']['log'] ?? [], [['from' => $from, 'to' => $n, 'at' => $at, 'by' => $by, 'why' => $why]]), -20);
    $r['sb'] = ['base' => $base, 'kids' => $n, 'st' => $why === '' ? 'ok' : 'wait', 'way' => $why === '' ? 'real' : '', 'why' => $why, 'at' => $at, 'by' => $by, 'log' => $log];
    // Từ ngày đón trở đi thì đây cũng là số bé thực tế trên biên bản
    if (cd_done($r, 'cb')) $r['ngay']['d']['kids'] = $n;
    unset($r['tt']['d']['rev']);
    return cd_sb_apply($r);
}
/** Báo giá mới từ Sale lên khung. Đã xác nhận số bé thì giữ số đó, trừ khi Sale thật sự làm báo giá khác. */
function cd_sb_meta(array $r, array $m, string $by): array
{
    $sb = $r['sb'] ?? null; $old = (array) ($r['meta'] ?? []);
    $r['meta'] = array_merge($old, $m);
    if (!is_array($sb)) return $r;
    $b0 = $sb['base']; $r['sb']['base'] = array_merge($b0, array_intersect_key($m, array_flip(CD_SB_FIELDS)));
    $b1 = $r['sb']['base'];
    $new = (int) $b0['kids'] !== (int) $b1['kids'] || abs((float) $b0['total'] - (float) $b1['total']) > 0.5;
    if (!$new) return cd_sb_apply($r);
    // Báo giá đổi: đang ở ngày đón thì vẫn số bé đã đếm, xét lại mức hụt; chưa tới ngày đón thì theo báo giá mới
    if (!empty($r['ngay']['d']['kids'])) return cd_sb_set($r, (int) $sb['kids'], $by);
    unset($r['sb']); return $r;
}
/** Sau khi số bé hoặc tiền đổi: lịch Booking, số còn phải thu ở KeHoach. Trả phần không tự ghi được. */
function cd_sb_sync(string $cid, array $r, string $by): string
{
    cd_sheet($cid, $r, $by);
    if (($r['sb']['st'] ?? '') !== 'ok' || !function_exists('ob_on') || !ob_on('taichinh')) return '';
    try {
        require_once __DIR__ . '/taichinh.php';
        $hit = array_values(array_filter(qf_rows('plan'), fn($p) => trim((string) ($p['Mã booking / dự án'] ?? '')) === $cid && ($p['Thu / Chi'] ?? '') === 'Thu'
            && ($p['Tình trạng web'] ?? '') !== 'Đã bỏ' && trim((string) ($p['Mã thực chi/thu'] ?? '')) === '' && preg_match('/còn lại|còn thu|thu nốt/iu', ($p['Nội dung'] ?? '') . ' ' . ($p['Danh mục'] ?? ''))));
        if (!$hit) return '';
        if (count($hit) > 1) return 'KeHoach có ' . count($hit) . ' dòng thu còn lại của đoàn, Tài chính sửa tay giúp';
        $left = (int) round((float) $r['meta']['total'] - cd_dep($r)); $n = (int) $r['sb']['kids'];
        if ($left <= 0) return 'Đoàn không còn khoản phải thu, Tài chính xem lại dòng ' . $hit[0]['Mã kế hoạch'] . ' ở KeHoach';
        $txt = (string) ($hit[0]['Nội dung'] ?? ''); $f = ['amount' => $left];
        $t2 = (string) preg_replace('/\d+(?=\s*bé(?!\p{L}))/u', (string) $n, $txt, 1); if ($t2 !== $txt) $f['text'] = $t2;
        qf_plan(['op' => 'edit', 'code' => $hit[0]['Mã kế hoạch'], 'f' => $f], $by);
        return '';
    } catch (Throwable $e) { return 'Chưa ghi được số còn thu vào KeHoach: ' . $e->getMessage(); }
}
/** Tiền cọc, cùng thứ tự với money() trong assets/chotdoan.js. */
function cd_dep(array $r): float { return (float) (($r['coc']['info']['amt'] ?? 0) ?: (($r['hd']['d']['amt'] ?? 0) ?: ($r['hd']['info']['amt'] ?? 0))); }
/** SOS cho chị khi hụt nhiều (hiện ngay ở Hôm nay); $close: đóng lại khi chị đã chọn hoặc số bé hết hụt. */
function cd_sb_sos(string $cid, array $r, string $by, string $close = ''): void
{
    $out = [];
    ob_locked(function () use ($cid, $r, $by, $close, &$out) {
        $d = jload('sos', []); $d['rows'] = $d['rows'] ?? []; $at = ob_now()->format('Y-m-d H:i');
        foreach ($d['rows'] as $i => $x) if (($x['cid'] ?? '') === $cid && !empty($x['sb']) && ($x['st'] ?? '') !== 'Đã xử lý') { $d['rows'][$i] = array_merge($x, ['st' => 'Đã xử lý', 'fix' => $close ?: 'Số bé vừa đổi lần nữa', 'fixAt' => $at]); $out[] = $d['rows'][$i]; }
        if ($close === '') {
            $x = ['code' => 'SOS-' . ob_now()->format('ymd-His') . '-' . bin2hex(random_bytes(2)), 'cid' => $cid, 'name' => (string) ($r['meta']['name'] ?? $cid),
                't' => 'Số bé ' . (int) $r['sb']['base']['kids'] . ' → ' . (int) $r['sb']['kids'] . ': ' . $r['sb']['why'] . '. Hóa đơn đang dừng, chị mở khung chốt đoàn chọn cách tính tiền.',
                'dept' => 'Vận hành', 'by' => $by, 'at' => $at, 'st' => 'Mở', 'fix' => '', 'sb' => 1];
            $d['rows'][] = $x; $out[] = $x;
        }
        if ($out) jsave('sos', $d);
    });
    if (function_exists('ob_on') && ob_on('sale')) foreach ($out as $x) { try { ob_push('sale', ['action' => 'sos'] + $x, [], $by); } catch (Throwable $e) { /* vẫn hiện trên web */ } }
}

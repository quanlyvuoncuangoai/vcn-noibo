<?php
declare(strict_types=1);
/** Khung chốt đoàn 8 bước: hằng số và hàm dùng chung (chotdoan-api.php, api.php closeFlow). */
require_once __DIR__ . '/viec.php';
require_once __DIR__ . '/outbox.php';

/** 8 bước theo thứ tự. 'who' là bộ phận được bấm (chi luôn được). */
const CD_STEPS = [
    'hd'   => ['t' => 'Sale tạo cọc', 'who' => ['sale'], 'next' => 'Tài chính xác nhận tiền cọc'],
    'coc'  => ['t' => 'Tài chính nhận cọc', 'who' => ['tc'], 'next' => 'Vận hành chuẩn bị đoàn'],
    'cb'   => ['t' => 'Vận hành chuẩn bị', 'who' => ['vh'], 'next' => 'Vận hành đón đoàn'],
    'ngay' => ['t' => 'Ngày đón', 'who' => ['vh'], 'next' => 'Cô ký biên bản'],
    'ky'   => ['t' => 'Cô ký biên bản', 'who' => ['co'], 'next' => 'Vận hành báo thu tiền còn lại'],
    'tt'   => ['t' => 'Thanh toán còn lại', 'who' => ['vh', 'tc'], 'next' => 'Sale chăm sóc sau đoàn'],
    'csk'  => ['t' => 'Sale chăm sóc', 'who' => ['sale'], 'next' => 'Chờ review của cô'],
    'rv'   => ['t' => 'Review khách', 'who' => ['co', 'sale'], 'next' => ''],
];
const CD_RATES = ['tu' => 4, 'cu' => 3, 'data' => 2]; // % hoa hồng theo nguồn khách (chị chốt 18/12)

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
function cd_view(array $r, array $roles): array
{
    $chi = in_array('chi', $roles, true);
    $only_sale = $roles === ['sale'];
    if ($only_sale && isset($r['ky'])) $r['ky'] = array_intersect_key($r['ky'], ['done' => 1, 'at' => 1, 'by' => 1]);
    if (!$chi && !in_array('sale', $roles, true)) unset($r['com']);
    unset($r['ky']['tok'], $r['rv']['tok']);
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

/** Báo bộ phận sau bằng một việc trong Task OS (hàng chờ chung). Lỗi thì bỏ qua, khung vẫn lưu. */
function cd_notify(string $dept, string $who, string $text, array $meta, string $by, string $cid): void
{
    if (!ob_on('viec')) return;
    try {
        $date = (string) ($meta['date'] ?? '');
        $due = preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $date, $m) ? "$m[3]/$m[2]/$m[1]" : ob_now()->format('d/m/Y');
        qv_add(['Bộ phận' => $dept, 'Người làm' => $who, 'Công việc' => $text, 'Hạn' => $due, 'Loại khách' => 'Đoàn trường',
            'Mã khách' => $cid, 'Ghi chú' => 'Khung chốt đoàn: ' . (cfg('base_url') ?: '') . 'chotdoan.php?cid=' . rawurlencode($cid)], $by);
    } catch (Throwable $e) { /* việc báo là phụ */ }
}

function cd_token(string $kind, string $cid): string { return substr(hash_hmac('sha256', $kind . '|' . $cid . '|' . bin2hex(random_bytes(8)), (string) cfg('api_key', 'vcn')), 0, 32); }


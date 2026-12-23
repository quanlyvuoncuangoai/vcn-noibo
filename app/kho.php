<?php
declare(strict_types=1);
/*
 * Kho chia theo khu và phiếu kiểm kho (chị dặn 23/12).
 * - Mỗi mã hàng nằm ở một khu. Decor, máy móc, quần áo là kho riêng: không lẫn vào tồn kho chính nhưng kiểm, nhập, xuất như nhau.
 * - Phiếu kiểm kho (KK-): khu nào, ai kiểm, hạn. Tạo phiếu là có việc giao cho người đó, đếm ở kiemkho.php, lưu xong phiếu tự đóng.
 * - Mỗi tuần kiểm một khu, xoay vòng: đầu tuần máy tự tạo phiếu (data/kho_phieu.json, 'rot').
 */

/** mã khu => [tên, tên tiếng Anh, nhóm ghi vào kho, đầu mã hàng mới, kho riêng] */
const KHO_KHU = [
    'ws' => ['Vật tư workshop', 'Workshop supplies', 'Vật tư workshop', 'WS', 0],
    'nuoc' => ['Nước uống', 'Drinks', 'Nước uống', 'NU', 0],
    'bep' => ['Nguyên liệu bếp', 'Kitchen ingredients', 'NVL món ăn', 'NL', 0],
    'baobi' => ['Bao bì', 'Packaging', 'Bao bì', 'BB', 0],
    'bong' => ['Kẹo bông gòn', 'Cotton candy', 'Kẹo bông gòn', 'KB', 0],
    'pha' => ['Pha chế', 'Bar ingredients', 'Pha chế', 'PC', 0],
    'keo' => ['Bánh kẹo tuổi thơ', 'Snacks and candy', 'Bánh kẹo', 'BK', 0],
    'khac' => ['Khác', 'Other', 'Khác', 'KH', 0],
    'decor' => ['Kho decor', 'Decor', 'Decor', 'DC', 1],
    'may' => ['Kho máy móc', 'Machines', 'Máy móc', 'MM', 1],
    'ao' => ['Kho quần áo', 'Clothes', 'Quần áo', 'QA', 1],
];
/** Không phải hàng tồn: món đặt ngoài, đồ tươi mua trong ngày, nước, đá, dòng chi phí (chị duyệt danh sách 23/12). */
const KHO_SKIP = ['VCN-NVL-001', 'VCN-NVL-019', 'VCN-NVL-020', 'VCN-NVL-022', 'VCN-NVL-036', 'VCN-NVL-039', 'VCN-NVL-048', 'VCN-NVL-049', 'VCN-NVL-050',
    'VCN-NVL-054', 'VCN-NVL-093', 'VCN-NVL-108', 'VCN-NVL-113', 'VCN-DV-009', 'VCN-GO-042', 'VCN-GO-043'];
/** Hai mã của cùng một thứ: gộp về một. */
const KHO_GOP = ['VCN-NVL-118' => 'VCN-NVL-006'];
/** Hàng của khu này nhưng khu kia cũng dùng: kiểm khu nào cũng thấy (đường của kẹo bông lấy từ kho đường chung). */
const KHO_CHUNG = ['bong' => ['VCN-NVL-006']];
/** Bao bì theo cỡ, cân ký (chị kể 23/12), Product OS chưa có mã. */
const KHO_THEM = ['BB-1KG' => 'Bao loại 1 kg', 'BB-2KG' => 'Bao loại 2 kg', 'BB-3KG' => 'Bao loại 3 kg', 'BB-5KG' => 'Bao loại 5 kg'];

function kho_skip(string $id, array $m): bool { return in_array($id, KHO_SKIP, true) || isset(KHO_GOP[$id]) || ($m['cat'] ?? '') === 'Món đặt ngoài'; }
/** Mã hàng thuộc khu nào. */
function kho_khu(string $id, array $m): string
{
    $c = (string) ($m['cat'] ?? '');
    foreach (KHO_KHU as $k => $x) if ($c === $x[2]) return $k;
    if (in_array($id, ['VCN-WS-013', 'VCN-NVL-023'], true)) return 'bong';
    if ($c === 'Hàng mua bán lại') return str_starts_with($id, 'VCN-NU-') ? 'nuoc' : 'keo';
    if (preg_match('/^pha chế/iu', $c)) return 'pha';
    if (preg_match('/^nguyên liệu f&b/iu', $c)) return 'bep';
    if (preg_match('/^bao bì/iu', $c)) return 'baobi';
    if (preg_match('/^(vật tư|dụng cụ)/iu', $c)) return 'ws';
    return 'khac';
}
/** Hàng cân, đong: sổ ghi g, ml; người làm nhập, đếm theo kg, lít. Trả [đơn vị hiện, số nhân về đơn vị gốc]. */
function kho_unit(string $u): array
{
    return match (mb_strtolower(trim($u))) { 'g', 'gam' => ['kg', 1000], 'ml' => ['lít', 1000], default => [trim(preg_replace('/\s*\([^)]*\)/u', '', $u)) ?: 'cái', 1] };
}
/** Hàng bán nguyên món ở quầy thì bán là trừ. Nguyên vật liệu thì xuất khỏi kho mới trừ, xuất là coi như dùng hết (chị dặn 23/12). */
function kho_ban_tru(array $m): bool { return in_array($m['khu'] ?? '', ['nuoc', 'keo'], true); }
/** Các mã của một khu để kiểm. */
function kho_items_of(string $khu, ?array $items = null): array
{
    return array_filter($items ?? pos_items(), fn($m, $id) => ($m['khu'] ?? '') === $khu || in_array($id, KHO_CHUNG[$khu] ?? [], true), ARRAY_FILTER_USE_BOTH);
}

/* ---------- phiếu kiểm kho ---------- */
const KHO_ROT = ['on' => 1, 'khu' => ['ws', 'nuoc', 'bep', 'baobi', 'bong'], 'who' => ''];
function kk_load(): array { $d = jload('kho_phieu', []); return ['list' => $d['list'] ?? [], 'rot' => ($d['rot'] ?? []) + KHO_ROT, 'week' => $d['week'] ?? '', 'i' => (int) ($d['i'] ?? 0)]; }
/** Người kiểm được: nhân viên đang làm (không tính chị). */
function kk_people(): array { return array_values(array_unique(array_map(fn($x) => (string) $x['name'], array_filter(users(), fn($x) => !empty($x['active']) && ($x['role'] ?? '') !== 'chi' && !empty($x['name']))))); }
/** Quản lý kho: người có Phòng Vận hành; không chọn ai thì phiếu tuần giao cho người này. */
function kk_manager(): string { foreach (users() as $x) if (!empty($x['active']) && ($x['role'] ?? '') !== 'chi' && can($x, 'phong_vanhanh')) return (string) $x['name']; return ''; }
function kk_who(array $d): string { return in_array($d['rot']['who'], kk_people(), true) ? $d['rot']['who'] : kk_manager(); }
/** Tạo phiếu và việc giao cho người kiểm. */
function kk_new(string $khu, string $who, string $due, string $by, bool $auto = false): array
{
    if (!isset(KHO_KHU[$khu])) throw new RuntimeException('Chọn khu cần kiểm');
    if (!in_array($who, kk_people(), true)) throw new RuntimeException('Chọn người kiểm');
    $dt = DateTime::createFromFormat('!Y-m-d', $due) ?: pos_now(); $now = pos_now();
    if ($dt->format('Y-m-d') < $now->format('Y-m-d')) throw new RuntimeException('Hạn kiểm đã qua, chọn lại ngày');
    $p = pos_lock(function () use ($khu, $who, $dt, $by, $auto, $now) {
        $d = kk_load();
        foreach ($d['list'] as $x) if ($x['st'] === 'wait' && $x['khu'] === $khu && $x['who'] === $who) throw new RuntimeException($who . ' đang có phiếu kiểm ' . KHO_KHU[$khu][0] . ' chưa xong (' . $x['id'] . ')');
        $day = $now->format('ymd'); $n = 0; foreach ($d['list'] as $x) if (str_starts_with($x['id'], 'KK-' . $day)) $n = max($n, (int) substr($x['id'], -2));
        $p = ['id' => 'KK-' . $day . '-' . sprintf('%02d', $n + 1), 'khu' => $khu, 'who' => $who, 'due' => $dt->format('Y-m-d'), 'by' => $by, 'at' => $now->format('d/m/Y H:i'), 'st' => 'wait'] + ($auto ? ['auto' => 1] : []);
        $d['list'][] = $p; $d['list'] = array_slice($d['list'], -400); jsave('kho_phieu', $d);
        return $p;
    });
    try {
        $r = qv_add(['Bộ phận' => 'Kho & mua hàng', 'Công việc' => 'Kiểm ' . mb_strtolower(KHO_KHU[$khu][0]) . ' / Count: ' . KHO_KHU[$khu][1], 'Người làm' => $who, 'Hạn' => $dt->format('d/m/Y'),
            'Kết quả cần đạt' => 'Vào đúng khu, đếm hoặc cân từng món, ghi số thực tế', 'Ghi chú' => 'Phiếu ' . $p['id'] . '. Mở trang đếm: kiemkho.php?p=' . $khu . '&k=' . $p['id']], $by);
        $p['task'] = $r['code'];
    } catch (Throwable $e) { kk_set($p['id'], ['st' => 'cancel', 'note' => 'Không tạo được việc']); throw $e; }
    kk_set($p['id'], ['task' => $p['task']]);
    return $p;
}
function kk_set(string $id, array $v): ?array
{
    return pos_lock(function () use ($id, $v) {
        $d = kk_load(); $hit = null;
        foreach ($d['list'] as $i => $x) if ($x['id'] === $id) $hit = $d['list'][$i] = $v + $x;
        if ($hit) jsave('kho_phieu', $d);
        return $hit;
    });
}
function kk_get(string $id): ?array { foreach (kk_load()['list'] as $x) if ($x['id'] === $id) return $x; return null; }
/** Huỷ phiếu chưa kiểm, việc đi kèm cũng huỷ. */
function kk_cancel(string $id, string $by): void
{
    $p = kk_get($id); if (!$p || $p['st'] !== 'wait') throw new RuntimeException('Phiếu này không còn chờ kiểm');
    kk_set($id, ['st' => 'cancel', 'done' => pos_now()->format('d/m/Y H:i') . ' · ' . $by]);
    if (!empty($p['task']) && ($t = qv_task($p['task']))) qv_edit($t, [], true, $by, true);
}
/** Đếm xong: đóng phiếu, báo cáo luôn vào việc đi kèm. */
function kk_done(string $id, array $row, int $all, string $by): void
{
    $p = kk_get($id); if (!$p || $p['st'] !== 'wait') return;
    kk_set($id, ['st' => 'done', 'done' => pos_now()->format('d/m/Y H:i') . ' · ' . $by, 'code' => $row['code'], 'n' => $row['n'], 'all' => $all, 'lech' => array_slice($row['lech'], 0, 40), 'note' => $row['note']]);
    if (empty($p['task']) || !($t = qv_task($p['task'])) || preg_match('/hoàn thành|hủy/iu', (string) ($t['Trạng thái'] ?? ''))) return;
    $rep = 'Đã kiểm ' . $row['n'] . '/' . $all . ' món, ' . count($row['lech']) . ' món lệch. Phiếu ' . $row['code'];
    ob_push('viec', ['action' => 'updateTask', 'row' => (int) ($t['_row'] ?? 0), 'code' => $p['task'], 'status' => 'Hoàn thành', 'report' => $rep, 'by' => $by, 'depts' => []],
        [['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => $p['task'], 'cols' => ['Trạng thái' => 'Hoàn thành', 'Báo cáo kết quả' => $rep, 'Cập nhật lúc' => ob_stamp() . ' · ' . $by]]], $by);
}
/** Lịch xoay: khu của tuần này và các tuần tới. */
function kk_next(array $d, int $n = 5): array
{
    $L = array_values(array_filter($d['rot']['khu'], fn($k) => isset(KHO_KHU[$k]))); if (!$L) return [];
    $mon = pos_now()->modify('monday this week'); $cur = $d['week'] === $mon->format('Y-m-d') ? $d['i'] - 1 : $d['i']; $o = [];
    for ($j = 0; $j < $n; $j++) $o[] = ['from' => (clone $mon)->modify('+' . $j . ' week')->format('Y-m-d'), 'khu' => $L[(($cur + $j) % count($L) + count($L)) % count($L)]];
    return $o;
}
/** Mỗi tuần một phiếu, hạn thứ Sáu (qua thứ Sáu thì Chủ nhật). Gọi lúc mở trang Kho và lúc máy chủ tự chạy. */
function kk_weekly(): void
{
    if (!function_exists('ob_on') || !ob_on('viec')) return;
    $d = kk_load(); $now = pos_now(); $wk = (clone $now)->modify('monday this week')->format('Y-m-d');
    $L = array_values(array_filter($d['rot']['khu'], fn($k) => isset(KHO_KHU[$k])));
    if (empty($d['rot']['on']) || !$L || $d['week'] === $wk || !($who = kk_who($d))) return;
    $khu = pos_lock(function () use ($wk, $L) { // giữ chỗ trước để hai người mở cùng lúc không ra hai phiếu
        $d = kk_load(); if ($d['week'] === $wk) return ''; $k = $L[$d['i'] % count($L)]; $d['week'] = $wk; $d['i'] = ($d['i'] + 1) % count($L); jsave('kho_phieu', $d); return $k; });
    if ($khu === '') return;
    try { kk_new($khu, $who, (clone $now)->modify((int) $now->format('N') <= 5 ? 'friday this week' : 'sunday this week')->format('Y-m-d'), 'Lịch kiểm kho tuần', true); }
    catch (RuntimeException $e) { /* đang có phiếu khu này chưa xong */ }
}
function kk_rot_save(array $b): void
{
    $L = array_values(array_unique(array_filter((array) ($b['khu'] ?? []), fn($k) => is_string($k) && isset(KHO_KHU[$k]))));
    if (!empty($b['on']) && !$L) throw new RuntimeException('Chọn ít nhất một khu');
    pos_lock(function () use ($b, $L) { $d = kk_load(); $d['rot'] = ['on' => empty($b['on']) ? 0 : 1, 'khu' => $L, 'who' => (string) ($b['who'] ?? '')]; $d['i'] = $L ? $d['i'] % count($L) : 0; jsave('kho_phieu', $d); });
}
/** Cho trang Kho. */
function kk_view(): array
{
    $d = kk_load(); $L = array_reverse($d['list']);
    return ['wait' => array_values(array_filter($L, fn($x) => $x['st'] === 'wait')), 'done' => array_slice(array_values(array_filter($L, fn($x) => $x['st'] === 'done')), 0, 30),
        'rot' => ['who' => kk_who($d)] + $d['rot'], 'next' => kk_next($d), 'people' => kk_people()];
}

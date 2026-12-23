<?php
declare(strict_types=1);
/**
 * Ghi mọi lần nhập, xuất, huỷ, kiểm kho về Supply OS (chị dặn 19/12: "bắt buộc phải có tab lưu trữ những lúc nhập xuất này").
 *
 * Kho vẫn lưu trên web trước (data/pos_stock.json, dùng chung Quầy + Vận hành + Phòng Sản phẩm). Mỗi phiếu có số thứ tự `id`.
 * Mỗi 30 phút (app/auto.php) gửi các phiếu chưa gửi về Apps Script `supplyLog` → Supply OS · tab "Nhật ký kho noibo",
 * mỗi hàng hoá một dòng, khoá theo "Mã dòng" (số phiếu + mã hàng) nên gửi lại không bị trùng.
 * Hàng chờ này đi riêng, không chặn hàng chờ chung: lỗi thì giữ nguyên, đợt sau gửi lại.
 * Bán ở quầy (tự trừ theo công thức) không gửi từng dòng: đã có hoá đơn ở Financial OS · Kiot_HoaDon.
 */
require_once __DIR__ . '/pos.php';

const SUP_EVERY = 600; // 10 phút (19/12)
const SUP_KINDS = ['in' => 'Nhập hàng', 'out' => 'Xuất kho', 'huy' => 'Huỷ hàng', 'check' => 'Kiểm kho'];

function sup_state(): array { return jload('supply_sync', []) + ['sent' => 0, 'at' => 0, 'n' => 0, 'err' => '', 'try' => 0]; }

/** Phiếu cũ (trước 19/12) chưa có số thứ tự: đánh số theo thứ tự trong sổ, để gửi bù lên Supply OS. */
function sup_number(): array
{
    return pos_lock(function () {
        $s = pos_stock();
        if (!isset($s['n'])) { pos_log_id($s); $s['n']--; jsave('pos_stock', $s); }
        return $s;
    });
}

/** Các dòng chưa gửi, đã đổi sang cột Supply OS. */
function sup_pending(array $s, int $after, int $maxLines = 1200): array
{
    $mats = pos_items(); $rows = []; $last = $after;
    foreach ($s['log'] as $l) {
        $id = (int) ($l['id'] ?? 0); if ($id <= $after) continue;
        if (!isset(SUP_KINDS[$l['k'] ?? ''])) { $last = max($last, $id); continue; } // bán, hoàn: bỏ qua
        $d = (array) ($l['d'] ?? []);
        if ($rows && count($rows) + count($d) > $maxLines) break;
        $src = ($l['src'] ?? '') ?: (str_starts_with((string) ($l['by'] ?? ''), 'Vận hành') ? 'vh' : 'quay');
        foreach ($d as $m => $q) {
            $it = $mats[$m] ?? ['name' => $m, 'type' => '', 'cat' => '', 'u' => '']; $f = $it['f'] ?? 1; $khu = KHO_KHU[$it['khu'] ?? ''][0] ?? ''; // g, ml ghi thành kg, lít cho dễ đọc
            $p = (float) ($l['p'][$m] ?? 0);
            $rows[] = ['Mã dòng' => ($l['code'] ?? ('W' . $id)) . '|' . $m, 'Mã phiếu' => (string) ($l['code'] ?? ''), 'Ngày giờ' => (string) ($l['at'] ?? ''), 'Loại phiếu' => SUP_KINDS[$l['k']],
                'Nơi làm' => $src === 'vh' ? 'Vận hành' : 'Quầy', 'Người làm' => preg_replace('/^(Vận hành|Quầy) · /u', '', (string) ($l['by'] ?? '')),
                'Mã hàng' => (string) $m, 'Tên hàng' => (string) $it['name'], 'Loại hàng' => KHO_TYPES[$it['type'] ?? ''] ?? '', 'Nhóm' => $khu ?: (string) ($it['cat'] ?? ''), 'ĐVT' => (string) ($it['su'] ?? $it['u'] ?? ''),
                'Số lượng' => round((float) $q / $f, 3), 'Máy ghi trước kiểm' => isset($l['was'][$m]) ? round((float) $l['was'][$m] / $f, 3) : '',
                'Đơn giá' => $p ? round($p * $f, 2) : '', 'Thành tiền' => $p && $q > 0 ? round($p * $q) : '', 'Nhà cung cấp' => (string) ($l['sup'] ?? ''), 'Tổng tiền phiếu' => (int) ($l['cost'] ?? 0) ?: '',
                'Lý do / ghi chú' => (string) ($l['ref'] ?? '')];
        }
        $last = max($last, $id);
    }
    return [$rows, $last];
}

function sup_due(): bool { $st = sup_state(); return (bool) cfg('api_url') && time() - (int) $st['at'] >= ($st['err'] ? 600 : SUP_EVERY); }

/** Gửi một đợt. Trả trạng thái. */
function sup_sync(): array
{
    $st = sup_state();
    $s = sup_number();
    [$rows, $last] = sup_pending($s, (int) $st['sent']);
    $st['at'] = time();
    if (!$rows) { $st['sent'] = $last; $st['err'] = ''; jsave('supply_sync', $st); return $st + ['left' => 0]; }
    try {
        $r = api_call('POST', [], ['action' => 'supplyLog', 'rows' => $rows]);
        $st['sent'] = $last; $st['n'] = (int) $st['n'] + (int) ($r['added'] ?? count($rows)); $st['err'] = ''; $st['try'] = 0; $st['ok'] = time();
    } catch (Throwable $e) { $st['err'] = mb_substr($e->getMessage(), 0, 200); $st['try'] = (int) $st['try'] + 1; }
    jsave('supply_sync', $st);
    return $st;
}

/** Cho trang Kho: đã gửi tới đâu, còn bao nhiêu phiếu chờ. */
function sup_status(): array
{
    $st = sup_state(); $s = pos_stock(); $left = 0;
    foreach ($s['log'] as $l) if (isset(SUP_KINDS[$l['k'] ?? '']) && (empty($l['id']) || (int) $l['id'] > (int) $st['sent'])) $left++;
    return ['ok' => (int) ($st['ok'] ?? 0), 'err' => (string) $st['err'], 'left' => $left, 'rows' => (int) $st['n']];
}

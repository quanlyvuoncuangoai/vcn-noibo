<?php
declare(strict_types=1);
/**
 * Lịch nhân sự thời vụ (chị dặn 21/12): Vận hành đặt "Order nhân công" và xếp tên ở Phòng Vận hành (data/vhb_glob.json › orders);
 * Phòng Nhân sự xem cùng bảng đó (tab 📅 Lịch thời vụ, đếm buổi và giờ để tính lương thời vụ),
 * và People OS có tab "Lịch thời vụ": mỗi dòng một người một ca, gửi theo đợt qua hàng chờ chung (phòng 'nhansu', lệnh nsSave kind 'lich').
 * Apps Script tự ghép Mã nhân sự theo họ tên (tab Nhân sự, Hoạt náo viên) khi web không gửi mã.
 */
require_once __DIR__ . '/outbox.php';

/** Số giờ giữa "07:30" và "16:00" (0 nếu thiếu). */
function ltv_hours(string $from, string $to): float
{
    if (!preg_match('/^(\d{1,2}):(\d{2})$/', $from, $a) || !preg_match('/^(\d{1,2}):(\d{2})$/', $to, $b)) return 0.0;
    $h = ((int) $b[1] * 60 + (int) $b[2] - (int) $a[1] * 60 - (int) $a[2]) / 60;
    return $h > 0 ? round($h, 2) : 0.0;
}

/** Mọi order nhân công (kể cả đã huỷ, để bảng biết mà bỏ), chỉ các cột cần. */
function ltv_orders(): array
{
    $g = jload('vhb_glob', []);
    $o = [];
    foreach ($g['orders'] ?? [] as $x) {
        if (empty($x['id']) || empty($x['date'])) continue;
        $o[] = ['id' => (string) $x['id'], 'date' => (string) $x['date'], 'role' => (string) ($x['role'] ?? ''), 'qty' => (int) ($x['qty'] ?? 0),
            'from' => (string) ($x['from'] ?? ''), 'to' => (string) ($x['to'] ?? ''), 'doan' => (string) ($x['doan'] ?? ''), 'note' => (string) ($x['note'] ?? ''),
            'by' => (string) ($x['by'] ?? ''), 'st' => (string) ($x['st'] ?? ''), 'names' => array_values(array_map('strval', $x['names'] ?? []))];
    }
    usort($o, fn($a, $b) => strcmp($a['date'] . $a['from'] . $a['id'], $b['date'] . $b['from'] . $b['id']));
    return $o;
}

/** Ghi nhớ một ca để gửi sau khi nhả khoá (Vận hành sửa order trong ob_locked; ob_push cũng khoá, gọi lồng sẽ kẹt). */
function ltv_later(array $o, string $name, string $st, string $by): void { $GLOBALS['ltv_q'][] = [$o, $name, $st, $by]; }
function ltv_flush(): void
{
    $q = $GLOBALS['ltv_q'] ?? []; $GLOBALS['ltv_q'] = [];
    foreach ($q as [$o, $n, $st, $by]) { try { ltv_push($o, $n, $st, $by); } catch (Throwable $e) { /* hàng chờ đầy: order vẫn lưu trên web, chị gửi lại ở Phòng Nhân sự */ } }
}

/** Gửi một ca (một người trong một order) về People OS › Lịch thời vụ. $st: Đã xếp / Đã bỏ / Huỷ. */
function ltv_push(array $o, string $name, string $st, string $by, string $code = ''): void
{
    $name = trim($name);
    if ($name === '' || !cfg('api_url')) return;
    $d = (string) ($o['date'] ?? '');
    $day = preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $d, $m) ? "$m[3]/$m[2]/$m[1]" : $d;
    $from = (string) ($o['from'] ?? ''); $to = (string) ($o['to'] ?? '');
    $cols = ['Ngày' => $day, 'Họ và tên' => $name, 'Vai trò' => (string) ($o['role'] ?? ''), 'Từ giờ' => $from, 'Đến giờ' => $to,
        'Số giờ' => ltv_hours($from, $to) ?: '', 'Cho đoàn' => (string) ($o['doan'] ?? ''), 'Mã order' => (string) ($o['id'] ?? ''),
        'Trạng thái' => $st, 'Người xếp' => $by, 'Cập nhật lúc' => ob_stamp()];
    if ($code !== '') $cols['Mã nhân sự'] = $code;
    ob_push('nhansu', ['action' => 'nsSave', 'kind' => 'lich', 'key' => ['Mã' => $o['id'] . ' · ' . $name], 'cols' => $cols, 'by' => $by,
        'name' => $name . ' · ' . $day . ' · ' . ($o['role'] ?? '')], [], $by);
}

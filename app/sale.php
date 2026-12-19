<?php
declare(strict_types=1);
/**
 * Phòng Sale lưu trên web trước (hàng chờ chung app/outbox.php): đổi tình trạng, người phụ trách khách đoàn,
 * thêm khách mới, sửa khách cần chăm lại. Kiểm như Apps Script để báo lỗi ngay.
 * Giao thị trường và dịch vụ mới (Product OS) vẫn ghi thẳng: ít dùng, chỉ chị làm, cần kết quả từ Google ngay.
 */

const QS_STAGES = ['Mới', 'Đã liên hệ', 'Đã xác định nhu cầu', 'Đã gửi báo giá', 'Đang thương lượng', 'Đã thắng', 'Đã mất'];
const QS_CARE_STATUS = ['Cần follow', 'Đã liên hệ', 'Hẹn lại', 'Có nhu cầu', 'Không phản hồi', 'Tạm dừng', 'Đã tái đặt'];
const QS_AI_OWNER = 'AI chăm sóc';

/** Đổi tình trạng / người phụ trách (giống saleSet_). Khách AI chuyển cho người thì ghi "Nhận từ AI" ở Ghi chú. */
function qs_set(array $p, array $args, string $by): array
{
    $id = (string) $p['Opportunity ID'];
    if (($args['stage'] ?? '') !== '' && !in_array($args['stage'], QS_STAGES, true)) throw new RuntimeException('Tình trạng không hợp lệ');
    $cols = [];
    $out = ['id' => $id, 'queued' => true];
    if (($args['stage'] ?? '') !== '') { $cols['Giai đoạn'] = $args['stage']; $out['stage'] = $args['stage']; }
    $old = (string) ($p['Phụ trách'] ?? '');
    if (($args['owner'] ?? '') !== '' && $args['owner'] !== $old) {
        $cols['Phụ trách'] = $args['owner']; $out['owner'] = $args['owner'];
        if ($old === QS_AI_OWNER && $args['owner'] !== QS_AI_OWNER) {
            $line = 'Nhận từ AI ' . ob_now()->format('d/m/Y') . ' · ' . $args['owner'];
            $cols['Ghi chú'] = implode("\n", array_merge([$line], array_values(array_filter(explode("\n", (string) ($p['Ghi chú'] ?? '')), 'strlen'))));
            $out['fromAI'] = $line;
        }
    }
    if ($cols) ob_push('sale', $args + ['id' => $id], [['op' => 'set', 'list' => 'pipeline', 'key' => 'Opportunity ID', 'id' => $id, 'cols' => $cols]], $by);
    return $out;
}

/** Mã khách mới do web cấp: OPP-yyyyMMdd-NN, lớn hơn mọi mã cùng ngày đang thấy và đang chờ. */
function qs_next_opp(): string
{
    $day = ob_now()->format('Ymd');
    $n = 0;
    $seen = array_map(fn($r) => (string) ($r['Opportunity ID'] ?? ''), sheet_data(false)['pipeline'] ?? []);
    foreach (ob_load()['queue'] as $it) if (($it['args']['action'] ?? '') === 'lead') $seen[] = (string) ($it['args']['code'] ?? '');
    foreach ($seen as $c) if (preg_match('/^OPP-' . $day . '-(\d+)$/', $c, $m)) $n = max($n, (int) $m[1]);
    return 'OPP-' . $day . '-' . str_pad((string) ($n + 1), 2, '0', STR_PAD_LEFT);
}

/** Thêm khách mới vào Sales Pipeline (giống addLead_). */
function qs_lead(array $args, string $by): array
{
    if (mb_strlen($args['name'] ?? '') < 3) throw new RuntimeException('Ghi tên khách hoặc tên trường giúp nha');
    $code = qs_next_opp();
    $row = ['Opportunity ID' => $code, 'Customer ID' => '', 'Khách hàng' => $args['name'], 'Phân khúc' => $args['segment'] ?? '',
        'Tỉnh / thành' => $args['city'] ?? '', 'Nhu cầu / chương trình' => $args['need'] ?? '', 'Số khách dự kiến' => '', 'Giá trị dự kiến' => '',
        'Giai đoạn' => 'Mới', 'Phụ trách' => ($args['owner'] ?? '') ?: $by, 'Hành động tiếp' => $args['next'] ?? '', 'Ngày hành động' => '',
        'Ngày dự kiến chốt' => '', 'Nguồn' => ($args['source'] ?? '') ?: 'Nhập trên noibo', 'Ghi chú' => $args['note'] ?? '',
        'SĐT liên hệ' => preg_replace('/[^\d |+]/', '', (string) ($args['phone'] ?? '')), 'Người liên hệ' => $args['contact'] ?? ''];
    $ct = (string) ($args['contact'] ?? ''); unset($args['contact']);
    ob_push('sale', $args + ['code' => $code], [['op' => 'add', 'list' => 'pipeline', 'key' => 'Opportunity ID', 'id' => $code, 'row' => $row]], $by);
    // Người liên hệ ghi đúng cột "Người liên hệ" của Sales Pipeline (chạy thử 19/12: chỉ nằm trong Ghi chú). Gửi sau dòng thêm khách, cùng đợt.
    if ($ct !== '') ob_push('sale', ['action' => 'saleEdit', 'row' => 0, 'id' => $code, 'fields' => ['Người liên hệ' => $ct], 'by' => $by, 'name' => $args['name']], [], $by);
    return ['code' => $code, 'row' => 0, 'queued' => true];
}

/** Sửa khách cần chăm lại (giống updateCare_). */
function qs_care(array $c, array $args, string $by): array
{
    $id = (string) $c['Customer ID'];
    if (($args['status'] ?? '') !== '' && !in_array($args['status'], QS_CARE_STATUS, true)) throw new RuntimeException('Tình trạng không hợp lệ');
    if (($args['next'] ?? '') !== '' && !preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $args['next'])) throw new RuntimeException('Ngày gọi lại ghi theo kiểu 25/12/2026');
    $cols = [];
    if (isset($args['phone'])) $cols['SĐT ưu tiên'] = preg_replace('/[^\d |+]/', '', $args['phone']);
    if (($args['status'] ?? '') !== '') $cols['Trạng thái follow-up'] = $args['status'];
    if (isset($args['next'])) $cols['Ngày follow tiếp'] = $args['next'];
    if (isset($args['note'])) $cols['Lưu ý'] = $args['note'];
    ob_push('sale', $args, [['op' => 'set', 'list' => 'care', 'key' => 'Customer ID', 'id' => $id, 'cols' => $cols]], $by);
    return ['id' => $id, 'queued' => true];
}

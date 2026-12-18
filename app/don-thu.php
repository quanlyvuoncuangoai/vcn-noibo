<?php
declare(strict_types=1);
/**
 * Dọn dữ liệu thử một lần (chị đồng ý 18/12): các đoàn [THỬ] (mã THU-BK-…) tạo lúc thử chốt đoàn.
 * Chỉ bỏ mục có chữ [THỬ] hoặc mã THU-BK-; dữ liệu thật giữ nguyên. Chạy một lần, đánh dấu ở data/cleanup.json.
 * Google Sheets đã xoá tay cùng ngày (Task OS, Lịch sử tư vấn, Booking Calendar, Nhật ký booking).
 */
const DON_THU_ID = 'thu-1812';

function don_thu_hit($v): bool
{
    $s = is_string($v) ? $v : json_encode($v, JSON_UNESCAPED_UNICODE);
    return is_string($s) && (strpos($s, '[THỬ]') !== false || strpos($s, 'THU-BK-') !== false);
}

function don_thu_run(): array
{
    $flag = jload('cleanup', []);
    if (!empty($flag[DON_THU_ID])) return [];
    $n = [];
    ob_locked(function () use (&$n) {
        // Khung chốt đoàn: lượt đang làm và lượt đã khoá
        $d = jload('close_flow', []);
        foreach (['rows', 'arch'] as $k) foreach (($d[$k] ?? []) as $cid => $r) if (don_thu_hit((string) $cid) || don_thu_hit($r['meta'] ?? [])) { unset($d[$k][$cid]); $n['close_flow'] = ($n['close_flow'] ?? 0) + 1; }
        if (!empty($n['close_flow'])) { foreach (['rows', 'arch'] as $k) if (isset($d[$k]) && !$d[$k]) $d[$k] = new stdClass(); jsave('close_flow', $d); }
        // Tủ hồ sơ (biên bản cô ký, phiếu cọc, bản in) và file ảnh/bản in đi kèm
        $d = jload('doclinks', []);
        if (!empty($d['rows'])) {
            $keep = [];
            foreach ($d['rows'] as $r) {
                if (don_thu_hit([$r['cid'] ?? '', $r['name'] ?? '', $r['code'] ?? ''])) {
                    $k = preg_replace('/[^0-9a-f-]/', '', (string) ($r['k'] ?? '')); $ext = ($r['ext'] ?? '') === 'png' ? 'png' : 'html';
                    if ($k !== '') @unlink(DATA . "/docs/$k.$ext");
                    $n['doclinks'] = ($n['doclinks'] ?? 0) + 1;
                } else $keep[] = $r;
            }
            if (!empty($n['doclinks'])) { $d['rows'] = $keep; jsave('doclinks', $d); }
        }
        // Tủ báo giá
        $d = jload('quotes', []);
        foreach (($d['rows'] ?? []) as $key => $q) if (don_thu_hit([$q['id'] ?? '', $q['cid'] ?? '', $q['cname'] ?? '', $q['name'] ?? ''])) { unset($d['rows'][$key]); $n['quotes'] = ($n['quotes'] ?? 0) + 1; }
        if (!empty($n['quotes'])) { if (!$d['rows']) $d['rows'] = new stdClass(); jsave('quotes', $d); }
        // Số phiếu thu chi đã cấp cho khoản thử (không đổi bộ đếm số phiếu)
        $d = jload('vouchers', []);
        foreach (($d['list'] ?? []) as $key => $v) if (don_thu_hit($v) || don_thu_hit((string) $key)) { unset($d['list'][$key]); $n['vouchers'] = ($n['vouchers'] ?? 0) + 1; }
        if (!empty($n['vouchers'])) { if (!$d['list']) $d['list'] = new stdClass(); jsave('vouchers', $d); }
        // Hàng chờ chưa gửi: bỏ dòng thử để không ghi lại vào Sheets
        $d = jload('outbox', []);
        foreach (['queue', 'failed'] as $k) if (!empty($d[$k])) {
            $before = count($d[$k]);
            $d[$k] = array_values(array_filter($d[$k], fn($it) => !don_thu_hit($it)));
            if (count($d[$k]) !== $before) $n['outbox'] = ($n['outbox'] ?? 0) + $before - count($d[$k]);
        }
        if (!empty($n['outbox'])) jsave('outbox', $d);
    });
    $flag[DON_THU_ID] = ['at' => ob_stamp(), 'removed' => $n ?: new stdClass()];
    jsave('cleanup', $flag);
    // Bộ đệm Sheets cũ còn dòng thử: đánh dấu cũ để lần đọc sau lấy bản đã xoá
    cache_stale();
    return $n;
}

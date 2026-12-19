<?php
declare(strict_types=1);
// Phòng Marketing lưu trên web trước (data/marketing.json), rồi gửi về Marketing OS theo đợt (cron 30 phút hoặc chị bấm Gửi ngay).
// snap: dữ liệu đọc từ Apps Script lần gần nhất, đã ghép các thay đổi đang chờ. queue: thay đổi chờ gửi, theo tab|mã.

const MK_KEYS = [
    'Chiến dịch' => 'Mã chiến dịch', 'Nội dung' => 'Mã nội dung', 'Dựng video' => 'Mã bản dựng', 'Cảnh quay & ảnh cần' => 'Mã',
    'Kho tư liệu' => 'Mã tư liệu', 'Mã ưu đãi' => 'Mã', 'Quảng cáo' => 'Mã quảng cáo', 'Yêu cầu các phòng' => 'Mã', 'Bài mẫu' => 'Mã',
    'Trend tuần' => 'Mã', 'Báo cáo Marketing' => 'Ngày', 'Cài đặt AI' => 'Việc', 'Định hướng dự án' => 'Mã dự án', 'Nhật ký AI' => 'Mã',
];
const MK_SYNC_EVERY = 600; // 10 phút (19/12) // 30 phút

function mk_load(): array
{
    $d = jload('marketing', []);
    return ['snap' => $d['snap'] ?? null, 'at' => $d['at'] ?? 0, 'queue' => $d['queue'] ?? [], 'last' => $d['last'] ?? null];
}

function mk_locked(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/marketing.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

/** Ghép 1 thay đổi vào bản dữ liệu trên web để người mở sau thấy ngay. */
function mk_apply(array &$snap, array $it): void
{
    $tab = (string) $it['tab']; $key = MK_KEYS[$tab] ?? null; if (!$key) return;
    $rows = $snap['tabs'][$tab] ?? [];
    $found = false;
    foreach ($rows as &$r) {
        if (trim((string) ($r[$key] ?? '')) === (string) $it['id']) { foreach ($it['cols'] as $k => $v) $r[$k] = is_scalar($v) || $v === null ? (string) $v : json_encode($v, JSON_UNESCAPED_UNICODE); $found = true; break; }
    }
    unset($r);
    if (!$found) { $r = [$key => (string) $it['id']]; foreach ($it['cols'] as $k => $v) $r[$k] = is_scalar($v) || $v === null ? (string) $v : json_encode($v, JSON_UNESCAPED_UNICODE); $rows[] = $r; }
    $snap['tabs'][$tab] = $rows;
}

/** Lưu trên web: vào hàng chờ + ghép vào bản dữ liệu. Trả số thay đổi đang chờ. */
function mk_put(array $items): int
{
    return mk_locked(function () use ($items) {
        $d = mk_load();
        foreach ($items as $it) {
            $k = $it['tab'] . '|' . $it['id'];
            $old = $d['queue'][$k]['cols'] ?? [];
            $d['queue'][$k] = ['tab' => $it['tab'], 'id' => $it['id'], 'cols' => array_merge($old, $it['cols']), 'v' => ($d['queue'][$k]['v'] ?? 0) + 1];
            if ($d['snap']) mk_apply($d['snap'], $it);
        }
        jsave('marketing', $d);
        return count($d['queue']);
    });
}

/** Lấy dữ liệu mới từ Apps Script, ghép lại các thay đổi còn chờ. */
function mk_refresh(): array
{
    $fresh = api_call('GET', ['what' => 'mkt'])['mkt'] ?? null;
    if (!$fresh) throw new Error('Không đọc được Marketing OS');
    return mk_locked(function () use ($fresh) {
        $d = mk_load();
        foreach ($d['queue'] as $it) mk_apply($fresh, $it);
        $d['snap'] = $fresh; $d['at'] = time();
        jsave('marketing', $d);
        return $d;
    });
}

/** Gửi hàng chờ về Marketing OS (mỗi lượt tối đa 100 dòng), xong lấy dữ liệu mới. */
function mk_sync(string $by): array
{
    $d = mk_load();
    $items = array_slice($d['queue'], 0, 100, true);
    $sent = 0; $warn = []; $err = '';
    if ($items) {
        try {
            $r = api_call('POST', [], ['action' => 'mktSave', 'items' => array_values(array_map(fn($x) => ['tab' => $x['tab'], 'id' => $x['id'], 'cols' => $x['cols']], $items))]);
            $sent = (int) ($r['n'] ?? 0); $warn = $r['warn'] ?? [];
            mk_locked(function () use ($items) {
                $d = mk_load();
                foreach ($items as $k => $x) if (($d['queue'][$k]['v'] ?? -1) === $x['v']) unset($d['queue'][$k]);
                jsave('marketing', $d);
            });
        } catch (Throwable $e) { $err = $e->getMessage(); }
    }
    try { $d = mk_refresh(); } catch (Throwable $e) { $err = $err ?: $e->getMessage(); $d = mk_load(); }
    $last = ['at' => time(), 'by' => $by, 'n' => $sent, 'warn' => array_slice($warn, 0, 10), 'err' => $err];
    mk_locked(function () use ($last) { $d = mk_load(); $d['last'] = $last; jsave('marketing', $d); });
    return $last + ['left' => count(mk_load()['queue'])];
}

function mk_due(): bool
{
    $d = mk_load();
    $t = max((int) ($d['last']['at'] ?? 0), 0);
    return time() - $t >= MK_SYNC_EVERY - 60;
}

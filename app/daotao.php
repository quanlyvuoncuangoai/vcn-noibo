<?php
declare(strict_types=1);
/**
 * Chương trình đào tạo (chị dặn 19/12): Phòng Nhân sự thêm, sửa, xoá chặng ngay trên web, gắn link Drive / NotebookLM cho nhân viên mở học.
 * Lưu trên web trước (data/daotao.json), ghép lên lộ trình đọc từ People OS · Đào tạo. Gửi về People OS tab "Lộ trình đào tạo (web)"
 * bằng Apps Script nsPath mỗi 30 phút, đi riêng, không chặn hàng chờ chung; Apps Script chưa có nsPath thì giữ lại, gửi lại sau.
 * Khoá chặng: VTxx-số chặng (trùng khoá Tiến độ đào tạo nên tích học cũ vẫn giữ).
 */

const DT_EVERY = 1800;
const DT_FIELDS = ['vtName', 'skill', 'learn', 'practice', 'pass', 'coach', 'files', 'link'];

function dt_load(): array { return jload('daotao', []) + ['items' => [], 'dirty' => false, 'at' => 0, 'ok' => 0, 'err' => '']; }

/** Ghép chặng web lên lộ trình People OS: sửa đè, thêm mới, xoá ẩn. Sắp theo vị trí rồi số chặng. */
function dt_merge(array $train): array
{
    $items = dt_load()['items'];
    $out = [];
    foreach ($train as $t) $out[($t['vt'] ?? '') . '-' . ($t['step'] ?? '')] = $t;
    foreach ($items as $k => $it) {
        if (!empty($it['del'])) { unset($out[$k]); continue; }
        $out[$k] = array_merge($out[$k] ?? ['kn' => ''], ['vt' => $it['vt'], 'step' => (string) $it['step']], array_intersect_key($it, array_flip(DT_FIELDS)), ['web' => 1]);
    }
    $out = array_values($out);
    usort($out, fn($a, $b) => [$a['vt'], (int) $a['step']] <=> [$b['vt'], (int) $b['step']]);
    return $out;
}

/** Thêm hoặc sửa một chặng. step rỗng = chặng mới, số kế tiếp của lộ trình. */
function dt_save(array $b, array $train, string $by): array
{
    $vt = strtoupper(trim((string) ($b['vt'] ?? '')));
    if (!preg_match('/^VT\d{2,3}$/', $vt)) throw new RuntimeException('Chọn vị trí (VT01…)');
    $step = trim((string) ($b['step'] ?? ''));
    if ($step === '') {
        $max = 0;
        foreach (dt_merge($train) as $t) if ($t['vt'] === $vt) $max = max($max, (int) $t['step']);
        foreach (dt_load()['items'] as $it) if ($it['vt'] === $vt) $max = max($max, (int) $it['step']); // chặng đã xoá không dùng lại số (giữ tiến độ cũ)
        $step = (string) ($max + 1);
    }
    if (!preg_match('/^\d{1,3}$/', $step)) throw new RuntimeException('Số chặng không đúng');
    $skill = mb_substr(trim((string) ($b['skill'] ?? '')), 0, 200);
    if (mb_strlen($skill) < 2) throw new RuntimeException('Ghi tên chặng (năng lực cần đạt)');
    $link = trim((string) ($b['link'] ?? ''));
    if ($link !== '' && !preg_match('~^https://~', $link)) throw new RuntimeException('Link phải bắt đầu bằng https:// (Drive, NotebookLM, YouTube…)');
    $row = ['vt' => $vt, 'step' => $step, 'by' => $by, 'at' => date('d/m/Y H:i')];
    foreach (DT_FIELDS as $f) $row[$f] = mb_substr(trim((string) ($b[$f] ?? '')), 0, $f === 'link' ? 500 : 2000);
    $row['link'] = $link;
    $row['skill'] = $skill;
    return dt_put("$vt-$step", $row);
}

function dt_del(string $vt, string $step, string $by): array
{
    if (!preg_match('/^VT\d{2,3}$/', $vt) || !preg_match('/^\d{1,3}$/', $step)) throw new RuntimeException('Chặng không đúng');
    return dt_put("$vt-$step", ['vt' => $vt, 'step' => $step, 'del' => true, 'by' => $by, 'at' => date('d/m/Y H:i')]);
}

function dt_put(string $k, array $row): array
{
    $f = DATA . '/daotao.lock'; $lk = fopen($f, 'c'); flock($lk, LOCK_EX);
    try { $d = dt_load(); $d['items'][$k] = $row; $d['dirty'] = true; jsave('daotao', $d); } finally { flock($lk, LOCK_UN); fclose($lk); }
    return ['key' => $k, 'step' => $row['step']];
}

function dt_due(): bool { $d = dt_load(); return (bool) cfg('api_url') && $d['dirty'] && time() - (int) $d['at'] >= ($d['err'] ? 3600 : DT_EVERY); }

/** Gửi cả bộ chặng web về People OS (ghi đè tab "Lộ trình đào tạo (web)"). */
function dt_sync(): array
{
    $d = dt_load();
    $d['at'] = time();
    try {
        api_call('POST', [], ['action' => 'nsPath', 'rows' => array_values($d['items'])]);
        $d['dirty'] = false; $d['err'] = ''; $d['ok'] = time();
    } catch (Throwable $e) { $d['err'] = mb_substr($e->getMessage(), 0, 200); }
    $cur = dt_load(); // có ai lưu trong lúc gửi thì giữ dirty
    if ($cur['items'] != $d['items']) $d['dirty'] = true;
    $d['items'] = $cur['items'];
    jsave('daotao', $d);
    return $d;
}

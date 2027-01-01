<?php
declare(strict_types=1);
/**
 * Hàng chờ chung của noibo: lưu trên web trước, gửi về Google Sheets theo đợt.
 *
 * Mỗi lần bấm lưu: thêm 1 dòng vào hàng chờ (data/outbox.json) và ghép ngay thay đổi vào bản dữ liệu trên web
 * (data/cache.json), nên mọi người mở trang là thấy liền. cron.php mỗi 30 phút gửi hàng chờ về Apps Script theo đúng thứ tự.
 * Khi lấy bản mới từ Sheets, các thay đổi còn chờ được ghép lại lên trên, nên không bị mất.
 *
 * Bật từng phòng bằng OB_ROOMS (chị dặn chuyển dần, báo trước từng phòng).
 */

const OB_ROOMS = ['viec', 'sale', 'thuchi', 'suco', 'gopy', 'vuon', 'taichinh', 'nhansu'];
const OB_EVERY = 600; // 10 phút (chị chốt 19/12, trước là 30 phút)
const OB_FAST = ['thuchi']; // làn tiền: thu chi, cọc, thu đủ, duyệt chi gửi ngay khi bấm, không chờ đợt
const OB_FAST_ACT = ['kiotCount', 'kiotFile']; // chốt quầy (hoá đơn + tiền két) cũng gửi ngay
function ob_fast(array $q): bool { return in_array($q['room'] ?? '', OB_FAST, true) || in_array((string) ($q['args']['action'] ?? ''), OB_FAST_ACT, true); }
const OB_MAX_TRIES = 3; // lỗi do dữ liệu (không phải mất mạng) thử 3 đợt rồi chuyển sang "Chưa gửi được"

function ob_on(string $room): bool { return in_array($room, OB_ROOMS, true) && (bool) cfg('api_url'); }

function ob_load(): array
{
    $d = jload('outbox', []);
    return ['queue' => $d['queue'] ?? [], 'failed' => $d['failed'] ?? [], 'last' => $d['last'] ?? null, 'seq' => (int) ($d['seq'] ?? 0), 'taskN' => (int) ($d['taskN'] ?? 0)];
}

/** Chạy $fn dưới khoá, để 2 người lưu cùng lúc (hoặc lúc cron đang gửi) không đè nhau. */
function ob_locked(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/outbox.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

function ob_now(): DateTime { return new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')); }
function ob_stamp(): string { return ob_now()->format('d/m/Y H:i'); }

/* ---------- ghép thay đổi vào dữ liệu ---------- */

/**
 * Một thay đổi trên dữ liệu web:
 *   ['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => 'TASK-0123', 'cols' => [...]]   sửa dòng có mã đó
 *   ['op' => 'add', 'list' => 'tasks', 'key' => 'Mã', 'id' => 'TASK-0124', 'row' => [...]]    thêm dòng (lên đầu), có rồi thì thôi
 *   ['op' => 'del', 'list' => 'tasks', 'key' => 'Mã', 'id' => 'TASK-0123']                     bỏ dòng (đã hủy)
 */
function ob_apply(array &$data, array $p): void
{
    $list = (string) ($p['list'] ?? '');
    if ($list === '' || str_starts_with($list, '_')) return;
    // Danh sách lồng (vd. areas.items): đi theo dấu chấm
    $ref = &$data;
    foreach (explode('.', $list) as $k) { if (!is_array($ref)) return; if (!isset($ref[$k])) $ref[$k] = []; $ref = &$ref[$k]; }
    $rows = is_array($ref) ? $ref : [];
    $key = (string) $p['key']; $id = (string) $p['id'];
    $at = null;
    foreach ($rows as $i => $r) if ((string) ($r[$key] ?? '') === $id) { $at = $i; break; }
    switch ($p['op']) {
        case 'set':
            if ($at !== null) $rows[$at] = array_merge($rows[$at], $p['cols']);
            break;
        case 'add':
            if ($at === null) { $r = $p['row'] + [$key => $id, '_row' => 0, '_web' => 1]; if (!empty($p['end'])) $rows[] = $r; else array_unshift($rows, $r); }
            break;
        case 'del':
            if ($at !== null) array_splice($rows, $at, 1);
            break;
    }
    $ref = array_values($rows);
}

/** Ghép mọi thay đổi còn chờ vào dữ liệu vừa lấy từ Sheets. */
function ob_overlay(array &$data, ?array $queue = null): void
{
    foreach ($queue ?? ob_load()['queue'] as $it) foreach ($it['patch'] ?? [] as $p) ob_apply($data, $p);
}

/** Dòng hiện tại trên web (đã ghép thay đổi), để tính giá trị mới. */
function ob_find(string $list, string $key, string $id): ?array
{
    foreach ((sheet_data(false)[$list] ?? []) as $r) if ((string) ($r[$key] ?? '') === $id) return $r;
    return null;
}

/* ---------- thêm vào hàng chờ ---------- */

/** File đính kèm để riêng (có thể nặng), gửi kèm lúc gửi đợt. */
function ob_files_path(string $id): string { return DATA . '/outbox-files/' . preg_replace('/[^\w-]/', '', $id) . '.json'; }

/**
 * Lưu trên web: thêm 1 việc gửi Apps Script vào hàng chờ và ghép $patch vào dữ liệu web ngay.
 * $args là đúng thân lệnh gửi Apps Script (action, row, code…). Trả mã dòng hàng chờ.
 */
function ob_push(string $room, array $args, array $patch, string $by): string
{
    $files = $args['files'] ?? [];
    unset($args['files']);
    $args['at'] = $args['atGoc'] ?? ob_stamp(); // Apps Script ghi giờ lúc bấm lưu, không phải giờ gửi đợt; atGoc: bổ sung hình thì giữ giờ báo cáo cũ
    unset($args['atGoc']);
    return ob_locked(function () use ($room, $args, $patch, $by, $files) {
        $d = ob_load();
        if (count($d['queue']) >= 3000) throw new RuntimeException('Hàng chờ gửi về Sheets đã đầy, chị bấm Gửi ngay giúp em');
        if ($files && ob_files_size() > OB_DISK_LIMIT) throw new RuntimeException('Chỗ lưu file trên web đã đầy (5 GB), chờ đợt gửi kế rồi gửi lại file giúp em');
        $d['seq']++;
        $id = 'Q' . date('ymdHis') . '-' . $d['seq'];
        if ($files) {
            if (!is_dir(DATA . '/outbox-files')) mkdir(DATA . '/outbox-files', 0750, true);
            file_put_contents(ob_files_path($id), json_encode($files));
        }
        $d['queue'][] = ['id' => $id, 't' => time(), 'by' => $by, 'room' => $room, 'args' => $args, 'patch' => $patch, 'files' => count($files), 'tries' => 0];
        ob_log_set($id, ['t' => time(), 'by' => $by, 'room' => $room, 'action' => (string) ($args['action'] ?? ''), 'code' => (string) ($args['code'] ?? ''), 'what' => ob_what($args), 'st' => 'Chờ gửi']);
        if (preg_match('/^TASK-(\d+)$/', (string) ($args['code'] ?? ''), $m) && ($args['action'] ?? '') === 'addTask') $d['taskN'] = max($d['taskN'], (int) $m[1]);
        if (preg_match('/^REC-(\d+)$/', (string) ($args['code'] ?? ''), $m) && ($args['action'] ?? '') === 'addRec') $d['recN'] = max((int) ($d['recN'] ?? 0), (int) $m[1]);
        jsave('outbox', $d);
        if (ob_fast(['room' => $room, 'args' => $args])) @touch(DATA . '/ob_fast'); // báo auto_run chạy ngay sau khi trả lời người bấm
        $c = jload('cache', null);
        if (is_array($c)) { foreach ($patch as $p) ob_apply($c, $p); jsave('cache', $c); }
        return $id;
    });
}

/** Mã việc mới do web cấp: lớn hơn mọi mã đang thấy và mọi mã đã cấp. Apps Script trùng thì tự đổi số, web đổi theo. */
function ob_next_task_code(): string
{
    $n = ob_load()['taskN'];
    foreach ((sheet_data(false)['tasks'] ?? []) as $t) if (preg_match('/^TASK-(\d+)$/', (string) ($t['Mã'] ?? ''), $m)) $n = max($n, (int) $m[1]);
    return 'TASK-' . str_pad((string) ($n + 1), 4, '0', STR_PAD_LEFT);
}

/** Mã việc định kỳ mới (REC-xxxx, tab Định kỳ của Task OS), cùng cách với mã việc giao. */
function ob_next_rec_code(): string
{
    $n = (int) (ob_load()['recN'] ?? 0);
    foreach ((sheet_data(false)['tasks'] ?? []) as $t) if (preg_match('/^REC-(\d+)$/', (string) ($t['Mã'] ?? ''), $m)) $n = max($n, (int) $m[1]);
    return 'REC-' . str_pad((string) ($n + 1), 4, '0', STR_PAD_LEFT);
}

/**
 * Mã theo giờ (NN-yyMMdd-HHmmss, SC-…, GY-…, YC_yyyyMMdd_HHmmss…) do web cấp, giống Apps Script.
 * Trùng mã đang thấy hoặc đang chờ (2 người bấm cùng giây) thì lùi thêm 1 giây.
 */
function ob_time_code(string $prefix, string $fmt, string $list, string $key): string
{
    $seen = [];
    foreach ((sheet_data(false)[$list] ?? []) as $r) $seen[(string) ($r[$key] ?? '')] = 1;
    foreach (ob_load()['queue'] as $it) $seen[(string) ($it['args']['code'] ?? '')] = 1;
    $t = ob_now();
    for ($i = 0; $i < 60; $i++) { $c = $prefix . $t->format($fmt); if (!isset($seen[$c])) return $c; $t->modify('+1 second'); }
    return $prefix . $t->format($fmt);
}

/* ---------- gửi đợt ---------- */

/** Đổi mã (Apps Script cấp mã khác) trong mọi chỗ còn chờ và trong dữ liệu web. */
function ob_rename($v, string $old, string $new)
{
    if (is_string($v)) return $v === $old ? $new : $v;
    if (is_array($v)) foreach ($v as $k => $x) $v[$k] = ob_rename($x, $old, $new);
    return $v;
}

/** Lỗi mạng, sai khoá, Google bận: dừng đợt này, giữ nguyên hàng chờ, đợt sau gửi lại. */
function ob_transient(string $m): bool
{
    return (bool) preg_match('/Không kết nối được Google|dữ liệu lạ|Sai khoá|Chưa nối|lock|Lock|bận|timed out|Service|quota|Too many/u', $m);
}

/** Mã mà một dòng chờ đụng tới (mã phiếu, mã khách, mã nhân sự…), để biết dòng nào phải đợi dòng nào. */
function ob_keys(array $args): array
{
    $k = [];
    foreach (['code', 'id', 'op', 'cid', 'original', 'booking', 'ref'] as $f) if (isset($args[$f]) && is_scalar($args[$f]) && (string) $args[$f] !== '') $k[] = (string) $args[$f];
    return $k;
}

/**
 * Dòng kế tiếp được gửi trong đợt này: bỏ qua dòng vừa lỗi ($skip: mã dòng => mã nó đụng tới) và mọi dòng sau có nhắc tới cùng mã.
 * Dòng lỗi không có mã nào thì các dòng sau cùng loại lệnh phải đợi. 22/12: trước đây một dòng lỗi chặn cả hàng chờ.
 */
function ob_next(array $queue, array $skip): ?array
{
    $codes = []; $acts = [];
    foreach ($queue as $it) {
        $args = $it['args'] ?? []; $act = (string) ($args['action'] ?? '');
        $keys = ob_keys($args);
        $wait = isset($skip[$it['id']]) || isset($acts[$act]);
        if (!$wait && $codes) { $all = $args; array_walk_recursive($all, function ($v) use (&$wait, $codes) { if (is_scalar($v) && isset($codes[(string) $v])) $wait = true; }); }
        if (!$wait) return $it;
        foreach ($keys as $c) $codes[$c] = 1;
        if (!$keys) $acts[$act] = 1;
    }
    return null;
}

/**
 * Gửi hàng chờ về Sheets theo thứ tự. Một lúc chỉ một đợt chạy. Gửi được dòng nào xoá dòng đó.
 * Dòng lỗi do dữ liệu thì để lại, gửi tiếp các dòng không dính tới nó, đợt sau thử lại.
 * Xong thì lấy bản mới từ Sheets (các thay đổi còn chờ tự ghép lại).
 */
function ob_sync(string $by, int $maxSeconds = 240): array
{
    if (!cfg('api_url')) throw new RuntimeException('Chưa nối Apps Script');
    $lk = fopen(DATA . '/outbox-sync.lock', 'c');
    if (!$lk || !flock($lk, LOCK_EX | LOCK_NB)) return ['busy' => true] + (ob_load()['last'] ?? []);
    @set_time_limit($maxSeconds + 120);
    $start = time(); $sent = 0; $err = ''; $failedNow = []; $skip = [];
    try {
        while (time() - $start < $maxSeconds) {
            $it = ob_next(ob_load()['queue'], $skip);
            if (!$it) break;
            $args = $it['args'];
            if (!empty($it['files']) && is_file(ob_files_path($it['id']))) $args['files'] = json_decode((string) file_get_contents(ob_files_path($it['id'])), true) ?: [];
            try {
                $r = api_call('POST', [], $args);
            } catch (Throwable $e) {
                $m = $e->getMessage();
                if (ob_transient($m)) { $err = $m; break; }
                // Lỗi do dữ liệu: thử lại đợt sau, quá 3 lần thì để riêng cho chị xem
                $gaveUp = ob_locked(function () use ($it, $m) {
                    $d = ob_load();
                    $i = array_search($it['id'], array_column($d['queue'], 'id'), true);
                    if ($i === false) return false;
                    $d['queue'][$i]['tries'] = ($d['queue'][$i]['tries'] ?? 0) + 1;
                    $d['queue'][$i]['err'] = $m;
                    $out = $d['queue'][$i]['tries'] >= OB_MAX_TRIES;
                    if ($out) { $d['failed'][] = array_splice($d['queue'], $i, 1)[0] + ['failedAt' => time()]; }
                    jsave('outbox', $d);
                    return $out;
                });
                ob_log_set($it['id'], ['st' => $gaveUp ? 'Chưa gửi được' : 'Lỗi, thử lại đợt sau', 'err' => $m]);
                if ($gaveUp) { $failedNow[] = $m; continue; }
                $err = $err ?: $m; $skip[$it['id']] = 1; continue; // dòng dính tới mã này đợi đợt sau, dòng khác gửi tiếp
            }
            ob_locked(function () use ($it, $r) {
                $d = ob_load();
                $d['queue'] = array_values(array_filter($d['queue'], fn($q) => $q['id'] !== $it['id']));
                // Dòng "chưa gửi được" cùng mã mà giờ có bản mới hơn đã ghi: đánh dấu, gửi lại sẽ đè bản mới
                $k = ob_keys($it['args']);
                foreach ($d['failed'] as $i => $f) if ($k && array_intersect($k, ob_keys($f['args'] ?? []))) $d['failed'][$i]['newer'] = 1;
                // Thư mục Drive của trường: nhớ link để hồ sơ đoàn có nút mở
                if (($it['args']['action'] ?? '') === 'cdFile' && !empty($r['folder'])) { $dv = jload('cd_drive', []); $dv[(string) $it['args']['cid']] = (string) $r['folder']; jsave('cd_drive', $dv); }
                // Apps Script cấp mã khác mã web đã cấp (mã trùng): đổi theo ở các dòng còn chờ và trên web
                $old = (string) ($it['args']['code'] ?? ''); $new = (string) ($r['code'] ?? '');
                if ($old !== '' && $new !== '' && $old !== $new && in_array($it['args']['action'] ?? '', ['addTask', 'addRec', 'leave', 'lead', 'quickEntry', 'request', 'incident', 'feedback'], true)) {
                    $d['queue'] = ob_rename($d['queue'], $old, $new);
                    $c = jload('cache', null);
                    if (is_array($c)) jsave('cache', ob_rename($c, $old, $new));
                }
                jsave('outbox', $d);
            });
            // Hình bổ sung lên Drive xong: gắn link vào đúng lần báo cáo cũ
            if (!empty($it['args']['vxBs']) && !empty($r['files'])) { require_once __DIR__ . '/viec.php'; vx_bosung_link((string) $it['args']['vxBs'], (string) ($it['args']['code'] ?? ''), (array) $r['files']); }
            ob_log_set($it['id'], ['st' => 'Đã gửi', 'sentAt' => time(), 'sentBy' => $by, 'err' => '', 'code2' => (string) ($r['code'] ?? '')]);
            @unlink(ob_files_path($it['id']));
            $sent++;
        }
        try { sheet_fetch(jload('cache', null)); } catch (Throwable $e) { $err = $err ?: $e->getMessage(); }
        $last = ['at' => time(), 'by' => $by, 'n' => $sent, 'err' => $err, 'failed' => $failedNow];
        ob_locked(function () use ($last) { $d = ob_load(); $d['last'] = $last; jsave('outbox', $d); });
        return $last + ['left' => count(ob_load()['queue'])];
    } finally { flock($lk, LOCK_UN); fclose($lk); }
}

function ob_due(): bool
{
    $d = ob_load();
    if (!$d['queue']) return false;
    foreach ($d['queue'] as $q) if (ob_fast($q) && (int) ($q['tries'] ?? 0) === 0) return true;
    return time() - (int) ($d['last']['at'] ?? 0) >= OB_EVERY - 60;
}

/** Tình trạng cho dòng nhỏ trên trang: số thay đổi chờ gửi, lần gửi gần nhất, dòng chưa gửi được (chỉ chị thấy chi tiết). */
function ob_status(bool $isChi): array
{
    $d = ob_load();
    $s = ['pending' => count($d['queue']), 'last' => $d['last'], 'oldest' => $d['queue'][0]['t'] ?? null, 'rooms' => OB_ROOMS, 'every' => OB_EVERY];
    if ($isChi) {
        $s['failed'] = array_map(fn($f) => ['id' => $f['id'], 'by' => $f['by'], 't' => $f['t'], 'action' => $f['args']['action'] ?? '', 'code' => $f['args']['code'] ?? '', 'err' => $f['err'] ?? '', 'newer' => !empty($f['newer'])], $d['failed']);
        $s['stuck'] = '';
        foreach ($d['queue'] as $q) if (!empty($q['err'])) { $s['stuck'] = $q['err']; break; }
    }
    // Hàng chờ Phòng Chiến lược (data/chienluoc.json): chị dặn 18/12 trạng thái lưu/gửi chỉ hiện ở Quản trị
    if (is_file(__DIR__ . '/chienluoc.php')) {
        require_once __DIR__ . '/chienluoc.php';
        $cq = cl_load()['queue'];
        $s['pending'] += count($cq);
        if ($cq && !$s['oldest']) $s['oldest'] = $cq[0]['t'] ?? null;
        if ($isChi) foreach ($cq as $q) if (!empty($q['err'])) $s['failed'][] = ['id' => 'cl:' . $q['id'], 'by' => $q['by'] ?? '', 't' => $q['t'] ?? 0, 'action' => 'Phòng Chiến lược · ' . ($q['type'] ?? ''), 'code' => (string) ($q['body']['code'] ?? $q['id']), 'err' => (string) $q['err']];
    }
    return $s;
}

/** Chị bấm Gửi lại: đưa dòng chưa gửi được về hàng chờ, đúng chỗ theo thứ tự bấm lưu, đếm lại từ đầu. Trả số dòng đã đưa về. */
function ob_retry_failed(string $id): int
{
    return ob_locked(function () use ($id) {
        $d = ob_load(); $n = 0; $keep = [];
        $seq = fn($x) => (int) substr((string) strrchr((string) $x['id'], '-'), 1); // số thứ tự lúc bấm lưu
        foreach ($d['failed'] as $f) {
            if ($id !== '*' ? $f['id'] !== $id : !empty($f['newer'])) { $keep[] = $f; continue; }
            unset($f['failedAt'], $f['newer'], $f['err']); $f['tries'] = 0;
            $at = count($d['queue']);
            foreach ($d['queue'] as $i => $q) if ($seq($q) > $seq($f)) { $at = $i; break; }
            array_splice($d['queue'], $at, 0, [$f]);
            ob_log_set($f['id'], ['st' => 'Chờ gửi', 'err' => '']); $n++;
        }
        $d['failed'] = $keep;
        jsave('outbox', $d);
        return $n;
    });
}

/** Chị bỏ một dòng chưa gửi được (đã xem, không cần nữa). */
function ob_drop_failed(string $id): void
{
    ob_locked(function () use ($id) {
        ob_log_set($id, ['st' => 'Chị đã bỏ', 'sentAt' => time()]);
        $d = ob_load();
        $d['failed'] = array_values(array_filter($d['failed'], fn($f) => $f['id'] !== $id));
        jsave('outbox', $d);
        @unlink(ob_files_path($id));
    });
}

/* ---------- giới hạn chỗ lưu (chị dặn 17/12, quy tắc chung với Phòng Marketing) ----------
 * Dòng gửi xong thì xoá ngay khỏi hàng chờ, file đính kèm lên Drive xong thì xoá ngay (xem ob_sync).
 * Bản dữ liệu chỉ giữ 1 bản mới nhất (data/cache.json). Trần 5 GB cho file chờ gửi: chạm trần thì không nhận file mới,
 * KHÔNG BAO GIỜ xoá file chưa lên Drive (kể cả dòng "chưa gửi được": chỉ chị bấm bỏ mới xoá).
 */

const OB_DISK_LIMIT = 5 * 1024 ** 3;

function ob_files_size(): int
{
    $n = 0;
    foreach (glob(DATA . '/outbox-files/*.json') ?: [] as $f) $n += (int) @filesize($f);
    return $n;
}

/** Dọn file mồ côi: file không còn thuộc dòng nào đang chờ hay chưa gửi được (đã lên Drive hoặc chị đã bỏ). */
function ob_cleanup(): array
{
    return ob_locked(function () {
        $d = ob_load();
        $keep = [];
        foreach (array_merge($d['queue'], $d['failed']) as $x) $keep[ob_files_path($x['id'])] = 1;
        $removed = 0;
        foreach (glob(DATA . '/outbox-files/*.json') ?: [] as $f)
            if (!isset($keep[$f]) && filemtime($f) < time() - 3600) { @unlink($f); $removed++; }
        return ['removed' => $removed, 'size' => ob_files_size()];
    });
}

/* ---------- Lịch sử gửi về Google Sheets (chị dặn 18/12: xem ở Quản trị, giữ 30 ngày) ---------- */
const OB_LOG_DAYS = 1; // chị dặn 18/12 18:34: dòng đã gửi chỉ giữ 1 ngày rồi xoá

/** Một dòng tóm tắt: việc gì, mã gì, để chị đọc được trong Quản trị. */
function ob_what(array $a): string
{
    $act = (string) ($a['action'] ?? '');
    $names = ['addTask' => 'Thêm việc', 'addRec' => 'Thêm việc định kỳ', 'task' => 'Sửa việc', 'leave' => 'Đơn nghỉ', 'leaveDecide' => 'Duyệt đơn nghỉ', 'lead' => 'Thêm khách', 'saleSet' => 'Sửa khách', 'checkin' => 'Check-in khách lẻ', 'custLog' => 'Lịch sử tư vấn', 'saleEdit' => 'Sửa thông tin khách',
        'care' => 'Chăm khách', 'quickEntry' => 'Thu chi', 'request' => 'Đề nghị chi', 'quickProof' => 'Ảnh chứng từ thu chi', 'reqProof' => 'Ảnh chứng từ phiếu', 'reqDecide' => 'Duyệt chi', 'incident' => 'Sự cố', 'incUpdate' => 'Cập nhật sự cố',
        'feedback' => 'Góp ý', 'fbUpdate' => 'Xử lý góp ý', 'area' => 'Khu vườn', 'decide' => 'Duyệt chi', 'paid' => 'Báo đã trả',
        'finPlan' => 'Dự toán dự án', 'finTag' => 'Gắn dự án cho khoản thu chi', 'finAcc' => 'Quỹ, tài khoản', 'kiotCount' => 'Quầy đếm tiền', 'kiotSeen' => 'Tài chính xem sửa/xoá Kiot', 'nsSave' => 'Phòng Nhân sự', 'cdBook' => 'Chốt đoàn → Booking Calendar', 'hnvPlan' => 'Phân công hoạt náo viên → Operation OS', 'wfSync' => 'Quy trình các phòng → Operation OS'];
    $t = $names[$act] ?? $act;
    if ($act === 'finPlan' && !empty($a['f']['text'])) $a['text'] = $a['f']['text'];
    if ($act === 'nsSave') $t .= ' · ' . (['person' => 'Hồ sơ', 'eval' => 'Đánh giá', 'att' => 'Chấm công', 'pay' => 'Lương', 'extra' => 'Khoản trả thêm', 'quit' => 'Nghỉ việc', 'train' => 'Đào tạo', 'lich' => 'Lịch thời vụ'][$a['kind'] ?? ''] ?? '');
    foreach (['title', 'name', 'content', 'text', 'problem', 'note', 'code'] as $k) {
        if (!empty($a[$k]) && is_string($a[$k])) { $t .= ': ' . mb_substr(trim($a[$k]), 0, 80); break; }
    }
    return $t;
}

function ob_log_set(string $id, array $f): void
{
    $l = jload('outbox-log', []);
    $l[$id] = array_merge($l[$id] ?? ['id' => $id], $f);
    $cut = time() - OB_LOG_DAYS * 86400;
    foreach ($l as $k => $e) {
        if (in_array($e['st'] ?? '', ['Đã gửi', 'Chị đã bỏ'], true) && ($e['sentAt'] ?? $e['t'] ?? 0) < $cut) unset($l[$k]);
    }
    if (count($l) > 5000) $l = array_slice($l, -5000, null, true);
    jsave('outbox-log', $l);
}

/** Cho trang Quản trị: lịch sử 30 ngày (mới nhất trước) + tình trạng các hàng chờ phòng khác. */
function ob_history(): array
{
    $lg = jload('outbox-log', []);
    $q0 = ob_load();
    foreach (array_merge($q0['queue'], $q0['failed']) as $it) {
        if (!isset($lg[$it['id']])) $lg[$it['id']] = ['id' => $it['id'], 't' => $it['t'] ?? 0, 'by' => $it['by'] ?? '', 'room' => $it['room'] ?? '', 'action' => (string) ($it['args']['action'] ?? ''), 'code' => (string) ($it['args']['code'] ?? ''), 'what' => ob_what($it['args'] ?? []), 'st' => isset($it['failedAt']) ? 'Chưa gửi được' : 'Chờ gửi', 'err' => $it['err'] ?? ''];
    }
    $cut = time() - OB_LOG_DAYS * 86400;
    $l = array_values(array_filter($lg, fn($e) => !(in_array($e['st'] ?? '', ['Đã gửi', 'Chị đã bỏ'], true) && ($e['sentAt'] ?? $e['t'] ?? 0) < $cut)));
    usort($l, fn($a, $b) => ($b['t'] ?? 0) <=> ($a['t'] ?? 0));
    $q = ob_load();
    $rooms = [['name' => 'Hàng chờ chung (Việc, Sale, Thu chi, Tài chính, Nhân sự, Sự cố, Góp ý, Khu vườn)', 'pending' => count($q['queue']), 'failed' => count($q['failed']), 'last' => $q['last']['at'] ?? null, 'err' => $q['last']['err'] ?? '']];
    if (function_exists('cl_load')) { $c = cl_load(); $rooms[] = ['name' => 'Phòng Chiến lược (Strategy OS)', 'pending' => count($c['queue']), 'failed' => 0, 'last' => $c['last']['at'] ?? null, 'err' => $c['last']['err'] ?? '']; }
    if (function_exists('sp_load')) {
        // Phòng Sản phẩm: hàng chờ riêng, gửi một file lên Drive mỗi đợt (12:00, 21:00 hoặc chị bấm Gửi ngay)
        $sp = sp_load();
        $rooms[] = ['name' => 'Phòng Sản phẩm (file lên Drive)', 'key' => 'sanpham', 'pending' => count($sp['queue']), 'failed' => 0, 'last' => $sp['last']['at'] ?? null, 'err' => '', 'url' => (string) ($sp['last']['url'] ?? ''), 'export' => 'sanpham-api.php?a=export'];
        $spn = ['dev' => 'Phát triển', 'edits' => 'Sửa món', 'tasks' => 'Task', 'newprod' => 'Món mới', 'mkt' => 'Marketing', 'approve' => 'Duyệt', 'prices' => 'Giá', 'incidents' => 'Sự cố', 'projects' => 'Dự án', 'psop' => 'Tiêu chuẩn món', 'sopstate' => 'Quy trình', 'folders' => 'Thư mục hồ sơ', 'plinks' => 'Gắn dự án'];
        foreach ($sp['queue'] as $i => $it) {
            $nm = (string) ($it['data']['t'] ?? $it['data']['name'] ?? '');
            $l[] = ['id' => 'sp' . $i, 't' => $it['t'] ?? 0, 'by' => $it['by'] ?? '', 'room' => 'sanpham', 'action' => (string) ($it['col'] ?? ''), 'code' => (string) ($it['id'] ?? ''),
                'what' => ($spn[$it['col'] ?? ''] ?? ($it['col'] ?? '')) . ($it['op'] === 'del' ? ' · xoá' : '') . ($nm !== '' ? ': ' . mb_substr($nm, 0, 80) : ''), 'st' => 'Chờ gửi', 'err' => ''];
        }
        usort($l, fn($a, $b) => ($b['t'] ?? 0) <=> ($a['t'] ?? 0));
    }
    if (function_exists('mk_load')) { $m = mk_load(); $rooms[] = ['name' => 'Phòng Marketing (Marketing OS)', 'pending' => count($m['queue']), 'failed' => 0, 'last' => $m['last']['at'] ?? null, 'err' => is_string($m['last']['err'] ?? null) ? $m['last']['err'] : '']; }
    return ['log' => array_slice($l, 0, 800), 'rooms' => $rooms, 'days' => OB_LOG_DAYS, 'oldest' => $q['queue'][0]['t'] ?? null, 'every' => OB_EVERY];
}

/** Quy trình các phòng (data/workflows.json) → Operation OS tab "Quy trình các phòng". Ghi đè cả tab nên chỉ giữ 1 dòng chờ mới nhất. */
function wf_sync_push(array $list, string $by): void
{
    if (!ob_on('vuon')) return;
    // Apps Script chưa có wfSync_ thì không đẩy (lỗi sẽ chặn cả hàng chờ). data/sop.json chỉ có khi Apps Script đã có sop_ (lên cùng wfSync_).
    if (!is_array(jload('sop', null))) return;
    $slim = array_map(fn($w) => ['id' => (string) ($w['id'] ?? ''), 'dept' => (string) ($w['dept'] ?? ''), 'name' => (string) ($w['name'] ?? ''), 'when' => (string) ($w['when'] ?? ''),
        'who' => (string) ($w['who'] ?? ''), 'sop' => (string) ($w['sop'] ?? ''), 'steps' => array_map(fn($st) => ['t' => (string) ($st['t'] ?? ''), 'who' => (string) ($st['who'] ?? ''), 'due' => (int) ($st['due'] ?? 0)], is_array($w['steps'] ?? null) ? $w['steps'] : [])], $list);
    ob_locked(function () {
        $d = ob_load();
        foreach ($d['queue'] as $q) if (($q['args']['action'] ?? '') === 'wfSync') ob_log_set($q['id'], ['st' => 'Đã thay bằng bản mới hơn']);
        $d['queue'] = array_values(array_filter($d['queue'], fn($q) => ($q['args']['action'] ?? '') !== 'wfSync'));
        jsave('outbox', $d);
    });
    ob_push('vuon', ['action' => 'wfSync', 'code' => 'QT', 'name' => count($slim) . ' quy trình', 'by' => $by, 'list' => $slim], [], $by);
}

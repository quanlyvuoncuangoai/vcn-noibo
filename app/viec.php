<?php
declare(strict_types=1);
/**
 * Phòng Việc (Task OS) lưu trên web trước: kiểm như Apps Script, cấp mã, đưa vào hàng chờ chung (app/outbox.php).
 * Apps Script vẫn kiểm lại lúc gửi đợt; dòng nào lỗi thì nằm ở "Chưa gửi được" cho chị xem.
 */

const QV_STATUS = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại', 'Đã hủy', 'Tạm cất'];
const QV_FIELDS = ['Bộ phận', 'Công việc', 'Kết quả cần đạt', 'Người làm', 'Hạn', 'Ghi chú', 'Mã dự án', 'Loại khách', 'Mã khách', 'Chu kỳ'];
const QV_LEAVE_NOTICE_DAYS = 7;

/** Giống taskFields_ trong Apps Script, để báo lỗi ngay lúc bấm chứ không phải 30 phút sau. */
function qv_fields(array $f): array
{
    $o = [];
    foreach (QV_FIELDS as $k) if (array_key_exists($k, $f) && $f[$k] !== null)
        $o[$k] = mb_substr(trim((string) $f[$k]), 0, $k === 'Ghi chú' || $k === 'Kết quả cần đạt' ? 1000 : 300);
    if (($o['Hạn'] ?? '') !== '' && !preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $o['Hạn'])) throw new RuntimeException('Hạn ghi theo kiểu 25/12/2026');
    if (($o['Mã dự án'] ?? '') !== '' && !preg_match('/^\d{4}-[CS]\d{2,3}$/', $o['Mã dự án'])) throw new RuntimeException('Mã dự án không đúng');
    if (($o['Loại khách'] ?? '') !== '' && !in_array($o['Loại khách'], ['Đoàn trường', 'Đoàn khách', 'Khách lẻ'], true))
        throw new RuntimeException('Loại khách chỉ là Đoàn trường, Đoàn khách hoặc Khách lẻ');
    if (isset($o['Chu kỳ'])) {
        if (kp_period($o['Chu kỳ']) === 0) throw new RuntimeException('Chọn việc này lặp lại theo ngày, tuần, tháng hay quý');
        $o['Loại'] = kp_period($o['Chu kỳ']) === 1 ? 'Hằng ngày' : 'Định kỳ';
    }
    return $o;
}

function qv_task(string $code): ?array { return ob_find('tasks', 'Mã', $code); }

/** Giao việc mới: web cấp mã TASK-xxxx, việc hiện ngay đầu danh sách. */
function qv_add(array $fields, string $by): array
{
    $f = qv_fields($fields);
    if (mb_strlen($f['Công việc'] ?? '') < 4) throw new RuntimeException('Ghi tên việc rõ ràng giúp nha');
    if (($f['Bộ phận'] ?? '') === '') throw new RuntimeException('Chọn bộ phận');
    if (($f['Người làm'] ?? '') === '') throw new RuntimeException('Chọn người làm');
    $rec = isset($f['Chu kỳ']); // việc định kỳ vào tab Định kỳ, mã REC-xxxx
    $code = $rec ? ob_next_rec_code() : ob_next_task_code();
    $row = array_fill_keys(['Chu kỳ', 'Báo cáo kết quả', 'Bằng chứng', 'Cần chị duyệt', 'Mã dự án', 'Loại khách', 'Mã khách', 'Ghi chú', 'Hạn', 'Kết quả cần đạt'], '');
    $row = array_merge($row, $f, ['Mã' => $code, 'Loại' => $f['Loại'] ?? 'Việc giao', 'Trạng thái' => $rec ? 'Đang áp dụng' : 'Chưa làm', 'Người giao' => $by,
        'Cập nhật lúc' => ob_stamp() . ' · ' . $by . ' giao việc']);
    ob_push('viec', ['action' => $rec ? 'addRec' : 'addTask', 'code' => $code, 'fields' => $f, 'by' => $by],
        [['op' => 'add', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'row' => $row]], $by);
    return ['code' => $code, 'queued' => true];
}

/** Sửa hoặc hủy việc giao (máy chủ đã kiểm người sửa là người giao hoặc chị). */
function qv_edit(array $t, array $fields, bool $cancel, string $by, bool $all): array
{
    $f = qv_fields($fields);
    $code = (string) $t['Mã'];
    $patch = $cancel ? [['op' => 'del', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code]]
        : [['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'cols' => $f + ['Cập nhật lúc' => ob_stamp() . ' · ' . $by . ' sửa việc']]];
    ob_push('viec', ['action' => 'editTask', 'row' => (int) ($t['_row'] ?? 0), 'code' => $code, 'fields' => $f, 'cancel' => $cancel, 'by' => $by, 'all' => $all], $patch, $by);
    return ['code' => $code, 'queued' => true];
}

/** Người này được cập nhật việc: bộ phận thuộc vai trò, tên có trong Người làm, hoặc tên có ở tab Bộ phận (giống updateTask_). */
function qv_may_update(array $u, array $t, array $depts): bool
{
    if (!$depts) return true;
    $dept = (string) ($t['Bộ phận'] ?? '');
    if (in_array($dept, $depts, true)) return true;
    $last = mb_strtolower((string) preg_replace('/^.*\s/u', '', trim((string) $u['name'])));
    if ($last === '') return false;
    if (mb_strpos(mb_strtolower((string) ($t['Người làm'] ?? '')), $last) !== false) return true;
    foreach ((sheet_data(false)['depts'] ?? []) as $d)
        if (($d['Bộ phận'] ?? '') === $dept && mb_strpos(mb_strtolower((string) ($d['Nhân sự'] ?? '')), $last) !== false) return true;
    return false;
}

/** Cập nhật trạng thái, báo cáo, tick tổ hợp việc, ảnh báo cáo. */
function qv_update(array $u, array $t, array $b, array $files, array $depts): array
{
    $code = (string) $t['Mã'];
    $by = (string) $u['name'];
    if (!qv_may_update($u, $t, $depts)) throw new RuntimeException('Việc này thuộc bộ phận khác');
    $status = (string) ($b['status'] ?? '');
    $stamp = ob_stamp();
    $report = isset($b['report']) && $b['report'] !== null ? mb_substr(trim((string) $b['report']), 0, 1000) : null;
    // Bổ sung hình vào báo cáo đã gửi (chị dặn 01/01/2027): giữ nguyên ngày giờ đã báo, không tính là báo lại, không bắt coi lại
    $giao = ($t['Loại'] ?? '') === 'Việc giao'; $days = $giao ? [] : qv_ngaybao($t); $today = ob_now()->format('Y-m-d');
    $bs = $giao ? $status === ($t['Trạng thái'] ?? '') && in_array($status, ['Chờ kiểm tra', 'Hoàn thành'], true) : !empty($b['bosung']) || ($files && in_array($today, $days, true));
    $bsDay = (string) ($b['day'] ?? '') ?: ($days[0] ?? '');
    if ($bs && !$giao) {
        if (!in_array($bsDay, $days, true)) throw new RuntimeException('Ngày này chưa có báo cáo để bổ sung hình');
        if (!$files && (string) $report === '') throw new RuntimeException('Chọn hình cần bổ sung');
        $status = 'Xong lượt này';
    }
    if ($bs && preg_match('~^\d{2}/\d{2}/\d{4} \d{2}:\d{2}~', $giao ? (string) ($t['Cập nhật lúc'] ?? '') : trim((string) ($t['Báo cáo kết quả'] ?? '')), $m)) $stamp = $m[0];
    $them = '';
    if ($bs && !$giao) {
        $them = in_array($report, [null, '', 'done', 'xong'], true) ? '' : $report;
        $report = $b['report'] = 'bổ sung' . ($files ? ' ' . count($files) . ' hình' : '') . ' cho ngày ' . substr($bsDay, 8, 2) . '/' . substr($bsDay, 5, 2) . ($them !== '' ? ': ' . $them : '');
    }
    $cols = ['Cập nhật lúc' => $stamp . ' · ' . $by];
    if (!$giao) {
        if ($status !== 'Xong lượt này') throw new RuntimeException('Việc lặp lại chỉ bấm được "Xong lượt này"');
        $lines = array_values(array_filter(explode("\n", (string) ($t['Báo cáo kết quả'] ?? '')), 'strlen'));
        $cols['Báo cáo kết quả'] = implode("\n", array_slice(array_merge([$stamp . ' · ' . $by . ': ' . ($report ?: 'xong')], $lines), 0, 15));
    } else {
        if (!in_array($status, QV_STATUS, true)) throw new RuntimeException('Trạng thái không hợp lệ');
        $cols['Trạng thái'] = $status;
        if ($report !== null) $cols['Báo cáo kết quả'] = $report;
        if (is_array($b['checks'] ?? null)) {
            $i = 0; $checks = $b['checks'];
            $cols['Ghi chú'] = implode("\n", array_map(function ($l) use (&$i, $checks) {
                if (!preg_match('/^\s*([☐☑])\s*(.*)$/u', $l, $m)) return $l;
                $done = $i < count($checks) ? !empty($checks[$i]) : $m[1] === '☑'; $i++;
                return ($done ? '☑ ' : '☐ ') . $m[2];
            }, explode("\n", (string) ($t['Ghi chú'] ?? ''))));
        }
    }
    $why = mb_substr(trim((string) ($b['why'] ?? '')), 0, 300);
    if ($why !== '' && $status === 'Cần làm lại') $cols['Báo cáo kết quả'] = $b['report'] = $report = mb_substr(trim(($report ?? (string) ($t['Báo cáo kết quả'] ?? '')) . "\n↩ " . $by . ' trả làm lại: ' . $why), -1000);
    if ($files) $cols['Bằng chứng'] = trim(((string) ($t['Bằng chứng'] ?? '')) . "\n" . count($files) . ' file chờ gửi lên Drive');
    $patch = [['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'cols' => $cols]];
    if (in_array($status, ['Đã hủy', 'Tạm cất'], true)) $patch = [['op' => 'del', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code]];
    ob_push('viec', ['action' => 'updateTask', 'row' => (int) ($t['_row'] ?? 0), 'code' => $code, 'status' => $status, 'report' => $b['report'] ?? null,
        'by' => $by, 'files' => $files, 'checks' => is_array($b['checks'] ?? null) ? array_map(fn($x) => !empty($x), array_slice($b['checks'], 0, 40)) : null,
        'depts' => $depts] + ($bs ? ['atGoc' => $stamp, 'vxBs' => $giao ? $code : "$code|$bsDay"] : []), $patch, $by);
    if ($bs) { vx_bosung($t, $giao ? $code : "$code|$bsDay", $by, $giao ? $report : null, $them, count($files)); return ['code' => $code, 'status' => $status, 'files' => [], 'queued' => true, 'bosung' => true]; }
    // người khác bấm duyệt ở thẻ Việc chờ kiểm tra: ghi là một lần coi lại, không phải người làm báo xong
    if (empty($b['xem']) && in_array($status, ['Hoàn thành', 'Cần làm lại'], true) && preg_match('/Chờ kiểm tra/u', (string) ($t['Trạng thái'] ?? '')) && !vx_cua($t, $by)) vx_coi($t, $status === 'Hoàn thành', giver_name($u), $why);
    elseif (in_array($status, ['Chờ kiểm tra', 'Hoàn thành', 'Xong lượt này'], true) && empty($b['xem'])) vx_ghi($t, $status, $by, (string) $report, count($files));
    return ['code' => $code, 'status' => $status, 'files' => [], 'queued' => true];
}

/* ---------- Việc đã làm (chị duyệt 22/12) ----------
 * Sheet chỉ giữ việc xong 3 ngày, nên web giữ sổ riêng 60 ngày ở data/viec_xong.json: ai làm, lúc nào, báo cáo, ảnh, ai coi lại, đạt hay làm lại. */
const VX_NGAY = 60;

function vx_id(array $t, string $day): string { return ($t['Loại'] ?? '') === 'Việc giao' ? (string) $t['Mã'] : $t['Mã'] . '|' . $day; }
function vx_links(array $t): array { preg_match_all('~https://\S+~', (string) ($t['Bằng chứng'] ?? ''), $m); return array_values(array_unique($m[0])); }
function vx_dong(array $t, string $st, string $at, string $by, string $rep): array
{
    return ['code' => (string) $t['Mã'], 'loai' => (string) ($t['Loại'] ?? ''), 'bp' => (string) ($t['Bộ phận'] ?? ''), 'ten' => (string) ($t['Công việc'] ?? ''), 'can' => (string) ($t['Kết quả cần đạt'] ?? ''),
        'lam' => (string) ($t['Người làm'] ?? ''), 'st' => $st, 'at' => $at, 'by' => $by, 'rep' => $rep, 'cu' => vx_links($t), 'anh' => [], 'cho' => 0, 'xem' => []];
}
/** Việc này do người đó làm (có tên trong Người làm; chưa ghi ai thì người cập nhật gần nhất). */
function vx_cua(array $t, string $by): bool
{
    $who = trim((string) ($t['Người làm'] ?? '')); if ($who === '') $who = trim((string) preg_replace('/^[^·]*·/u', '', (string) ($t['Cập nhật lúc'] ?? '')));
    foreach (preg_split('/[,;\/+&]|\bvà\b/u', $who) as $w) if (trim($w) !== '' && person_key($w) === person_key($by)) return true;
    return false;
}
function vx_coi(array $t, bool $ok, string $by, string $why): void
{
    ob_locked(function () use ($t, $ok, $by, $why) {
        $d = jload('viec_xong', []); $id = (string) $t['Mã'];
        if (!isset($d[$id])) { $d[$id] = vx_dong($t, '', ob_now()->format('Y-m-d H:i'), '', (string) ($t['Báo cáo kết quả'] ?? '')); $d[$id]['anh'] = $d[$id]['cu']; $d[$id]['cu'] = []; }
        $d[$id]['xem'][] = ['by' => $by, 'at' => ob_now()->format('Y-m-d H:i'), 'ok' => $ok ? 1 : 0] + ($why !== '' ? ['why' => $why] : []);
        $d[$id]['moi'] = 0; $d[$id]['st'] = $ok ? 'Hoàn thành' : 'Cần làm lại'; jsave('viec_xong', $d);
    });
}
/** Ghi một lần báo xong. */
function vx_ghi(array $t, string $status, string $by, string $rep, int $n): void
{
    ob_locked(function () use ($t, $status, $by, $rep, $n) {
        $now = ob_now(); $d = jload('viec_xong', []); $id = vx_id($t, $now->format('Y-m-d')); $old = $d[$id] ?? null;
        $x = vx_dong($t, $status, $now->format('Y-m-d H:i'), $by, $rep);
        // nộp lại sau khi bị trả: giữ lần coi cũ để thấy đã sửa mấy lần
        if ($old) { $x['cu'] = $old['cu']; $x['anh'] = $old['anh']; $x['xem'] = $old['xem']; }
        $x['dau'] = $old['dau'] ?? $old['at'] ?? $x['at']; // lần nộp đầu, để tính đúng hẹn
        $x['cho'] = $n; $x['moi'] = 1; unset($x['qua']); $d[$id] = $x;
        $min = $now->modify('-' . VX_NGAY . ' days')->format('Y-m-d');
        jsave('viec_xong', array_filter($d, fn($r) => substr((string) $r['at'], 0, 10) >= $min));
    });
}
/** Các ngày đã báo xong của việc lặp lại trong 14 ngày qua, mới nhất trước (Y-m-d), đọc từ cột Báo cáo kết quả. */
function qv_ngaybao(array $t): array
{
    $min = ob_now()->modify('-14 days')->format('Y-m-d'); $out = [];
    foreach (explode("\n", (string) ($t['Báo cáo kết quả'] ?? '')) as $l)
        if (preg_match('~^\s*(\d{2})/(\d{2})/(\d{4})~', $l, $m) && ($d = "$m[3]-$m[2]-$m[1]") >= $min) $out[$d] = 1;
    krsort($out);
    return array_keys($out);
}
/** Giờ và người của lần báo ngày $day trong cột Báo cáo kết quả (dòng cũ nhất của ngày đó là lần báo đầu). */
function vx_lanbao(array $t, string $day): array
{
    $r = [$day . ' 00:00', '', ''];
    foreach (explode("\n", (string) ($t['Báo cáo kết quả'] ?? '')) as $l)
        if (preg_match('~^\s*(\d{2})/(\d{2})/(\d{4}) (\d{2}:\d{2}) · ([^:]+): *(.*)$~u', $l, $m) && "$m[3]-$m[2]-$m[1]" === $day) $r = ["$day $m[4]", trim($m[5]), $m[6]];
    return $r;
}
/** Thêm hình, ghi chú vào lần báo cáo đã có: giữ giờ báo, tình trạng và lần coi lại. */
function vx_bosung(array $t, string $id, string $by, ?string $rep, string $them, int $n): void
{
    ob_locked(function () use ($t, $id, $by, $rep, $them, $n) {
        $d = jload('viec_xong', []); $giao = ($t['Loại'] ?? '') === 'Việc giao';
        if (!isset($d[$id])) { // báo từ trước khi có sổ: dựng lại theo giờ báo thật, không lấy giờ thêm hình
            if ($giao) [$at, $who, $old] = [preg_match('~^(\d{2})/(\d{2})/(\d{4}) (\d{2}:\d{2})(?: · (.+))?~u', (string) ($t['Cập nhật lúc'] ?? ''), $m) ? "$m[3]-$m[2]-$m[1] $m[4]" : ob_now()->format('Y-m-d H:i'), $m[5] ?? $by, (string) ($t['Báo cáo kết quả'] ?? '')];
            else [$at, $who, $old] = vx_lanbao($t, substr($id, -10));
            $d[$id] = vx_dong($t, $giao ? (string) $t['Trạng thái'] : 'Xong lượt này', $at, $who ?: $by, $old);
            if ($giao) { $d[$id]['anh'] = $d[$id]['cu']; $d[$id]['cu'] = []; }
            if ($giao ? $t['Trạng thái'] === 'Hoàn thành' : substr($at, 0, 10) !== ob_now()->format('Y-m-d')) $d[$id]['qua'] = 1;
        }
        if ($rep !== null) $d[$id]['rep'] = $rep; elseif ($them !== '') $d[$id]['rep'] = trim($d[$id]['rep'] . "\n" . $them);
        if ($n) { $d[$id]['cho'] = (int) $d[$id]['cho'] + $n; $d[$id]['them'][] = ['by' => $by, 'at' => ob_now()->format('Y-m-d H:i'), 'n' => $n]; }
        jsave('viec_xong', $d);
    });
}
/** Hình bổ sung đã lên Drive: thêm vào đúng lần báo cáo, các lần khác của việc đó không nhận nhầm hình này. */
function vx_bosung_link(string $id, string $code, array $links): void
{
    ob_locked(function () use ($id, $code, $links) {
        $d = jload('viec_xong', []);
        foreach ($d as $k => $x) {
            if ($k === $id) { $d[$k]['anh'] = array_values(array_unique(array_merge($x['anh'], $links))); $d[$k]['cho'] = max(0, (int) $x['cho'] - count($links)); }
            elseif (($x['code'] ?? '') === $code) $d[$k]['cu'] = array_values(array_unique(array_merge($x['cu'], $links)));
        }
        jsave('viec_xong', $d);
    });
}
/** Danh sách cho tab Việc đã làm: sổ trên web, ghép việc đã xong đang có ở Task OS và link ảnh Drive. */
function vx_list(array $u): array
{
    $tasks = sheet_data(false)['tasks'] ?? []; $chi = ($u['role'] ?? '') === 'chi';
    $d = ob_locked(function () use ($tasks) {
        $d = jload('viec_xong', []); $doi = false; $min = ob_now()->modify('-14 days')->format('Y-m-d');
        foreach ($tasks as $t) {
            $giao = ($t['Loại'] ?? '') === 'Việc giao';
            if ($giao && !preg_match('/Chờ kiểm tra|Hoàn thành/u', (string) ($t['Trạng thái'] ?? ''))) continue;
            if (!$giao && !in_array($t['Loại'] ?? '', ['Hằng ngày', 'Định kỳ'], true)) continue;
            if (!preg_match('/^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}:\d{2}))?(?: · (.+))?/u', (string) ($t['Cập nhật lúc'] ?? ''), $m)) continue;
            $day = "$m[3]-$m[2]-$m[1]"; $id = vx_id($t, $day); $L = vx_links($t);
            // Sửa tên, đổi người làm việc lặp lại không phải là báo xong
            if (!$giao && preg_match('/(sửa|giao|tạo|chia lại)/u', $m[5] ?? '')) { if (isset($d[$id]) && !isset($d[$id]['moi']) && !$d[$id]['xem']) { unset($d[$id]); $doi = true; } continue; }
            if (!isset($d[$id])) {
                if ($day < $min) continue;
                $rep = (string) ($t['Báo cáo kết quả'] ?? ''); if (!$giao) $rep = trim((string) preg_replace('/^[^:]*\d{2}:\d{2}[^:]*:\s*/u', '', explode("\n", $rep)[0]));
                $x = vx_dong($t, $giao ? (string) $t['Trạng thái'] : 'Xong lượt này', $day . ' ' . ($m[4] ?? '00:00'), trim((string) preg_replace('/ (giao|sửa) việc$/u', '', $m[5] ?? '')), $rep);
                $x['cu'] = $giao ? [] : $L; $x['anh'] = $giao ? $L : [];
                // việc xong từ trước khi có sổ này: để xem lại, không bắt coi lại từ đầu
                if ($giao ? ($t['Trạng thái'] ?? '') === 'Hoàn thành' : $day !== ob_now()->format('Y-m-d')) $x['qua'] = 1;
                $d[$id] = $x; $doi = true; continue;
            }
            // ảnh gửi Drive xong thì có link mới: chỉ lấy link chưa có trước lần báo cáo này
            $moi = array_values(array_diff($L, $d[$id]['cu']));
            if ($moi && $moi !== $d[$id]['anh']) { $d[$id]['anh'] = $moi; $d[$id]['cho'] = 0; $doi = true; }
        }
        if ($doi) jsave('viec_xong', $d);
        return $d;
    });
    $me = person_key((string) $u['name']); $out = [];
    foreach ($d as $id => $x) {
        $ten = trim($x['lam']) !== '' ? $x['lam'] : $x['by'];
        if (!$chi && person_key($ten) === 'thuong') continue;   // việc riêng của chị chỉ chị thấy
        unset($x['cu']); $x['id'] = (string) $id;
        $x['minh'] = !$chi && ($x['by'] !== '' ? person_key($x['by']) : person_key($ten)) === $me;
        $out[] = $x;
    }
    usort($out, fn($a, $b) => strcmp($b['at'], $a['at']));
    return $out;
}
/** Coi lại một việc: đạt, hoặc trả làm lại kèm lý do. Việc giao đổi trạng thái luôn; việc lặp lại thì tạo một việc làm lại cho đúng người. */
function vx_xem(array $u, string $id, bool $ok, string $why): array
{
    $x = jload('viec_xong', [])[$id] ?? null; if (!$x) throw new RuntimeException('Không thấy việc này, tải lại trang');
    $by = giver_name($u); $why = mb_substr(trim($why), 0, 300); $chi = ($u['role'] ?? '') === 'chi';
    if (!$ok && $why === '') throw new RuntimeException('Ghi chỗ cần làm lại để người làm biết');
    if (!$chi && person_key($x['by'] !== '' ? $x['by'] : $x['lam']) === person_key((string) $u['name'])) throw new RuntimeException('Việc của mình làm thì nhờ người khác coi lại');
    $last = end($x['xem']); if ($last && empty($x['moi'])) throw new RuntimeException('Việc này ' . $last['by'] . ' đã coi rồi');
    $t = qv_task($x['code']); $new = '';
    if ($x['loai'] === 'Việc giao') {
        if ($t && ($ok ? 'Hoàn thành' : 'Cần làm lại') !== ($t['Trạng thái'] ?? '')) qv_update($u, $t, ['status' => $ok ? 'Hoàn thành' : 'Cần làm lại', 'why' => $ok ? '' : $why, 'xem' => 1], [], []);
    } elseif (!$ok) {
        $new = qv_add(['Bộ phận' => $x['bp'] ?: 'Điều hành', 'Công việc' => 'Làm lại: ' . $x['ten'], 'Kết quả cần đạt' => $why, 'Người làm' => $x['by'] ?: $x['lam'], 'Hạn' => ob_now()->format('d/m/Y')], $by)['code'];
    }
    ob_locked(function () use ($id, $ok, $why, $by, $new) {
        $d = jload('viec_xong', []); if (!isset($d[$id])) return;
        $d[$id]['xem'][] = ['by' => $by, 'at' => ob_now()->format('Y-m-d H:i'), 'ok' => $ok ? 1 : 0] + ($why !== '' ? ['why' => $why] : []) + ($new !== '' ? ['viec' => $new] : []);
        $d[$id]['moi'] = 0; $d[$id]['st'] = $ok ? 'Hoàn thành' : 'Cần làm lại'; jsave('viec_xong', $d);
    });
    return ['new' => $new];
}

/** Chị duyệt việc "Chờ duyệt" (giống decideTask_). */
function qv_decide(array $t, array $b, string $by): array
{
    $code = (string) $t['Mã'];
    if (($t['Loại'] ?? '') !== 'Chờ duyệt') throw new RuntimeException('Việc này không còn chờ duyệt');
    $due = trim((string) ($b['due'] ?? ''));
    if ($due !== '' && !preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $due)) throw new RuntimeException('Hạn ghi theo kiểu 25/12/2026');
    $whoIn = mb_substr(trim((string) ($b['who'] ?? '')), 0, 120);
    $who = $whoIn ?: (string) ($t['Người làm'] ?? '');
    $note = mb_substr(trim((string) ($b['note'] ?? '')), 0, 500);
    $stamp = ob_stamp();
    $cols = [];
    if (empty($b['ok'])) { $result = 'Không duyệt'; }
    elseif (($who !== '' && !preg_match('/^chị/iu', $who)) || $whoIn !== '') {
        $cols = ['Loại' => 'Việc giao', 'Trạng thái' => 'Chưa làm', 'Người làm' => $who, 'Người giao' => $by] + ($due !== '' ? ['Hạn' => $due] : []);
        $result = 'Duyệt, giao ' . $who;
    } else { $cols = ['Trạng thái' => 'Hoàn thành']; $result = 'Đã duyệt'; }
    $lines = array_values(array_filter(explode("\n", (string) ($t['Ghi chú'] ?? '')), 'strlen'));
    $cols['Ghi chú'] = implode("\n", array_merge([$stamp . ' · ' . $by . ': ' . $result . ($note !== '' ? ' · ' . $note : '')], $lines));
    $cols['Cập nhật lúc'] = $stamp . ' · ' . $by . ' ' . mb_strtolower($result);
    $patch = empty($b['ok']) ? [['op' => 'del', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code]]
        : [['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'cols' => $cols]];
    ob_push('viec', ['action' => 'taskDecide', 'row' => (int) ($t['_row'] ?? 0), 'code' => $code, 'ok' => !empty($b['ok']), 'who' => $whoIn,
        'due' => $due, 'note' => $note, 'by' => $by], $patch, $by);
    return ['code' => $code, 'result' => $result, 'queued' => true];
}

/* ---------- đơn nghỉ (People OS · Lịch nghỉ) ---------- */

function qv_dmy(string $v): ?DateTime
{
    if (!preg_match('/^(\d{2})\/(\d{2})\/(\d{4})$/', $v, $m)) return null;
    return new DateTime("$m[3]-$m[2]-$m[1] 00:00:00", new DateTimeZone('Asia/Ho_Chi_Minh'));
}

/** Mã nhân sự theo tên người nghỉ (đủ họ tên, không thì tên gọi nếu chỉ một người). Đọc bản đệm People OS, không gọi Apps Script. */
function qv_ns_code(string $name): string
{
    $c = jload('nhansu-cache', []);
    $all = array_merge($c['d']['staff'] ?? [], $c['d']['hnv'] ?? []);
    $norm = fn($x) => preg_replace('/\s+/', ' ', mb_strtolower(trim((string) $x)));
    $hit = array_values(array_filter($all, fn($s) => $norm($s['Họ và tên'] ?? '') === $norm($name)));
    if (count($hit) !== 1) $hit = array_values(array_filter($all, fn($s) => person_key((string) ($s['Họ và tên'] ?? '')) === person_key($name) && !preg_match('/nghỉ|thôi/iu', (string) ($s['Trạng thái'] ?? ''))));
    return count($hit) === 1 ? (string) ($hit[0]['Mã nhân sự'] ?? '') : '';
}

/** Luật nghỉ sát ngày (chị dặn 23/12): dưới mấy ngày là sát ngày, mỗi người được mấy lần một năm. Chị đổi ở trang Lịch nghỉ. */
const QV_LATE_FROM = '2026-12-24'; // đơn gửi trước ngày này không tính vào số lần
function qv_leave_cfg(): array { $c = jload('nghi_cfg', []); return ['days' => (int) ($c['days'] ?? QV_LEAVE_NOTICE_DAYS), 'max' => (int) ($c['max'] ?? 3)]; }
function qv_leave_late(string $sent, string $from): bool
{
    $a = kp_iso($sent); $b = kp_iso($from);
    return $a !== '' && $b !== '' && (int) kp_day($a)->diff(kp_day($b))->format('%r%a') < qv_leave_cfg()['days'];
}
/** Số lần đã nghỉ sát ngày trong năm nay của từng người; đơn đã hủy, không duyệt thì không tính. */
function qv_late_used(array $leaves, string $skip = ''): array
{
    $n = []; $y = ob_now()->format('Y');
    foreach ($leaves as $l) {
        $s = kp_iso((string) ($l['Gửi lúc'] ?? ''));
        if (($l['Mã'] ?? '') === $skip || $s < QV_LATE_FROM || substr($s, 0, 4) !== $y || !in_array($l['Trạng thái'] ?? '', ['Chờ duyệt', 'Đã duyệt'], true)) continue;
        if (($l['Ghi chú duyệt'] ?? '') === 'Chị ghi hộ' || !qv_leave_late((string) $l['Gửi lúc'], (string) ($l['Từ ngày'] ?? ''))) continue;
        $k = trim((string) ($l['Người nghỉ'] ?? '')); $n[$k] = ($n[$k] ?? 0) + 1;
    }
    return $n;
}
/** Gửi ra web: chị thấy số lần của mọi người, nhân viên chỉ thấy của mình. */
function qv_leave_view(array $u): array
{
    $n = qv_late_used(sheet_data(false)['leaves'] ?? []);
    return qv_leave_cfg() + ['used' => (object) (($u['role'] ?? '') === 'chi' ? $n : array_intersect_key($n, [$u['name'] => 1]))];
}
/** Mấy ngày gần đây có phiếu xuất kho (nhắc Vận hành khi có đoàn): ["23/12/2026", …]. */
function kho_out_days(): array
{
    $o = [];
    foreach (array_slice(jload('pos_stock', [])['log'] ?? [], -300) as $l) if (($l['k'] ?? '') === 'out') $o[substr((string) ($l['at'] ?? ''), 0, 10)] = 1;
    return array_keys($o);
}
/** Nhân viên tự gửi đơn sát ngày khi đã hết số lần: chặn. */
function qv_late_guard(array $b, string $who, string $skip = ''): void
{
    $c = qv_leave_cfg();
    if (!qv_leave_late(ob_stamp(), (string) ($b['from'] ?? ''))) return;
    if ((qv_late_used(sheet_data(false)['leaves'] ?? [], $skip)[$who] ?? 0) >= $c['max'])
        throw new RuntimeException('Đã hết ' . $c['max'] . ' lần nghỉ sát ngày trong năm nay. Chọn ngày xa hơn, hoặc gọi thẳng cho chị.');
}

/** Đăng ký nghỉ (giống addLeave_): NÊN báo trước 7 ngày (chỉ nhắc, chị chốt 19/12), vẫn nhận đơn gần ngày; không lùi về quá khứ, tối đa 31 ngày, có lý do. */
function qv_leave(array $b, string $by, ?string $actor = null): array
{
    $from = qv_dmy((string) ($b['from'] ?? ''));
    $to = qv_dmy((string) ($b['to'] ?? '')) ?: $from;
    if (!$from) throw new RuntimeException('Chọn ngày bắt đầu nghỉ');
    if ($to < $from) throw new RuntimeException('Ngày kết thúc phải sau ngày bắt đầu');
    $today = ob_now(); $today->setTime(0, 0);
    if ($from < $today) throw new RuntimeException('Ngày nghỉ đã qua. Nghỉ đột xuất hôm trước thì nhắn chị ghi giúp.');
    $days = (int) round(($to->getTimestamp() - $from->getTimestamp()) / 86400) + 1;
    if ($days > 31) throw new RuntimeException('Mỗi lần đăng ký tối đa 31 ngày');
    $reason = mb_substr(trim((string) ($b['reason'] ?? '')), 0, 500);
    if (mb_strlen($reason) < 3) throw new RuntimeException('Ghi lý do nghỉ giúp nha');
    $half = in_array($b['half'] ?? '', ['Cả ngày', 'Sáng', 'Chiều'], true) ? (string) $b['half'] : 'Cả ngày';
    $code = qv_leave_code();
    $row = ['Mã' => $code, 'Người nghỉ' => $by, 'Từ ngày' => $from->format('d/m/Y'), 'Đến ngày' => $to->format('d/m/Y'),
        'Số ngày' => (string) ($half === 'Cả ngày' ? $days : $days / 2), 'Buổi' => $half, 'Lý do' => $reason, 'Trạng thái' => 'Chờ duyệt',
        'Gửi lúc' => ob_stamp(), 'Người duyệt' => '', 'Ghi chú duyệt' => ''];
    // 21/12: đơn nghỉ ghi kèm mã nhân sự để nối hồ sơ, chấm công, lịch nhân sự (People OS › Lịch nghỉ cột Mã nhân sự)
    $ns = trim((string) ($b['ns'] ?? ''));
    if ($ns === '') $ns = qv_ns_code($by);
    $row['Mã nhân sự'] = $ns;
    ob_push('viec', ['action' => 'leave', 'code' => $code, 'from' => $from->format('d/m/Y'), 'to' => $to->format('d/m/Y'), 'half' => $half, 'reason' => $reason, 'by' => $by, 'ns' => $ns],
        [['op' => 'add', 'list' => 'leaves', 'key' => 'Mã', 'id' => $code, 'row' => $row]], $actor ?? $by);
    return ['code' => $code, 'queued' => true];
}

function qv_leave_decide(array $l, string $status, string $note, string $by): array
{
    if (!in_array($status, ['Đã duyệt', 'Không duyệt', 'Đã hủy'], true)) throw new RuntimeException('Trạng thái không đúng');
    $code = (string) $l['Mã'];
    $note = mb_substr($note, 0, 300);
    $cols = ['Trạng thái' => $status, 'Người duyệt' => $by . ' · ' . ob_stamp()] + ($note !== '' ? ['Ghi chú duyệt' => $note] : []);
    ob_push('viec', ['action' => 'leaveDecide', 'row' => (int) ($l['_row'] ?? 0), 'code' => $code, 'status' => $status, 'note' => $note, 'by' => $by],
        [['op' => 'set', 'list' => 'leaves', 'key' => 'Mã', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true];
}

/** Mã đơn nghỉ NGHI-yymmdd-HHMMSS (đúng mẫu Apps Script); trùng giây (sửa đơn = huỷ + tạo, chị ghi hộ nhiều đơn) thì lùi giây cho khỏi trùng. */
function qv_leave_code(): string
{
    static $used = [];
    $t = ob_now();
    $have = array_flip(array_map(fn($l) => (string) ($l['Mã'] ?? ''), sheet_data(false)['leaves'] ?? []));
    for ($i = 0; $i < 120; $i++) {
        $c = 'NGHI-' . $t->format('ymd-His');
        if (!isset($used[$c]) && !isset($have[$c])) { $used[$c] = 1; return $c; }
        $t->modify('-1 second');
    }
    return 'NGHI-' . ob_now()->format('ymd-His');
}

/**
 * Sửa, xoá đơn nghỉ (chị dặn 19/12) bằng 2 việc Apps Script đã có: đơn cũ chuyển "Đã hủy" kèm ghi chú "Đã sửa → mã mới" / "Đã xoá",
 * đơn sửa ghi thành đơn mới. Chị sửa đơn đã duyệt hoặc chị ghi hộ thì đơn mới tự "Đã duyệt". Trang ẩn các đơn đã xoá, đã sửa.
 */
function qv_leave_edit(array $l, array $b, string $who, bool $boss, string $actor): array
{
    $new = qv_leave($b, $who, $actor);
    qv_leave_decide($l, 'Đã hủy', 'Đã sửa → ' . $new['code'], $actor);
    if ($boss) qv_leave_decide(['Mã' => $new['code']], 'Đã duyệt', '', $actor);
    return $new;
}
function qv_leave_del(array $l, string $actor): array
{
    return qv_leave_decide($l, 'Đã hủy', 'Đã xoá', $actor);
}

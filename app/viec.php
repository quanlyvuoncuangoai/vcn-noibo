<?php
declare(strict_types=1);
/**
 * Phòng Việc (Task OS) lưu trên web trước: kiểm như Apps Script, cấp mã, đưa vào hàng chờ chung (app/outbox.php).
 * Apps Script vẫn kiểm lại lúc gửi đợt; dòng nào lỗi thì nằm ở "Chưa gửi được" cho chị xem.
 */

const QV_STATUS = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại', 'Đã hủy', 'Tạm cất'];
const QV_FIELDS = ['Bộ phận', 'Công việc', 'Kết quả cần đạt', 'Người làm', 'Hạn', 'Ghi chú', 'Mã dự án', 'Loại khách', 'Mã khách'];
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
    $code = ob_next_task_code();
    $row = array_fill_keys(['Chu kỳ', 'Báo cáo kết quả', 'Bằng chứng', 'Cần chị duyệt', 'Mã dự án', 'Loại khách', 'Mã khách', 'Ghi chú', 'Hạn', 'Kết quả cần đạt'], '');
    $row = array_merge($row, $f, ['Mã' => $code, 'Loại' => 'Việc giao', 'Trạng thái' => 'Chưa làm', 'Người giao' => $by,
        'Cập nhật lúc' => ob_stamp() . ' · ' . $by . ' giao việc']);
    ob_push('viec', ['action' => 'addTask', 'code' => $code, 'fields' => $f, 'by' => $by],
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
    $cols = ['Cập nhật lúc' => $stamp . ' · ' . $by];
    if (($t['Loại'] ?? '') !== 'Việc giao') {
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
    if ($files) $cols['Bằng chứng'] = trim(((string) ($t['Bằng chứng'] ?? '')) . "\n" . count($files) . ' file chờ gửi lên Drive');
    $patch = [['op' => 'set', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'cols' => $cols]];
    if (in_array($status, ['Đã hủy', 'Tạm cất'], true)) $patch = [['op' => 'del', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code]];
    ob_push('viec', ['action' => 'updateTask', 'row' => (int) ($t['_row'] ?? 0), 'code' => $code, 'status' => $status, 'report' => $b['report'] ?? null,
        'by' => $by, 'files' => $files, 'checks' => is_array($b['checks'] ?? null) ? array_map(fn($x) => !empty($x), array_slice($b['checks'], 0, 40)) : null,
        'depts' => $depts], $patch, $by);
    return ['code' => $code, 'status' => $status, 'files' => [], 'queued' => true];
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

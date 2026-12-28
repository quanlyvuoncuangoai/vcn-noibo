<?php
declare(strict_types=1);
/**
 * Sửa, xoá thu chi (chị dặn 21/12):
 *  - Chỉ CHỊ sửa/xoá là đổi ngay.
 *  - Người khác (Tài chính như Duy, hoặc người tự nhập khoản / tự lập phiếu) vẫn bấm sửa/xoá được,
 *    nhưng thay đổi thành YÊU CẦU SỬA chờ chị duyệt. Chị đồng ý thì web mới đổi khoản đó.
 *  - Yêu cầu sửa lưu riêng ở data/sua_thuchi.json, KHÔNG nằm trong danh sách phiếu đề nghị chi, tạm ứng (YeuCauChi).
 * Hai loại khoản: 'req' = phiếu đề nghị chi / tạm ứng (YeuCauChi), 'quick' = khoản thu chi đã ghi (Nhập nhanh).
 */
require_once __DIR__ . '/phong-khac.php';

const SX_FILE = 'sua_thuchi';
const SX_REQ_COLS = ['type' => 'Loại phiếu', 'amount' => 'Số tiền đề nghị', 'content' => 'Nội dung', 'due' => 'Hạn chi', 'project' => 'Mã dự án', 'ref' => 'Mã booking / mua hàng', 'decision' => 'Quyết định'];
const SX_QUICK_COLS = ['date' => 'Ngày giao dịch', 'type' => 'Thu / Chi', 'amount' => 'Số tiền', 'content' => 'Nội dung', 'method' => 'Hình thức / tài khoản', 'project' => 'Mã dự án', 'status' => 'Trạng thái'];
/** Trạng thái khoản Nhập nhanh đổi tay được (28/12): tính vào sổ, hoặc loại ra (Tài chính bỏ qua mọi trạng thái "Loại…"). Xoá là nút riêng. */
const SX_QUICK_ST = ['Chờ đối soát', 'Loại · trùng', 'Loại · ghi nhầm'];
const SX_LABEL = ['type' => 'Loại', 'amount' => 'Số tiền', 'content' => 'Nội dung', 'due' => 'Hạn chi', 'project' => 'Dự án', 'ref' => 'Mã booking', 'decision' => 'Trạng thái',
    'date' => 'Ngày', 'method' => 'Hình thức'];

function sx_is_chi(array $u): bool { return ($u['role'] ?? '') === 'chi'; }

/** Dòng hiện tại của khoản (đã ghép thay đổi chờ gửi). */
function sx_row(string $kind, string $code): ?array
{
    return $kind === 'req' ? ob_find('requests', 'Mã yêu cầu', $code) : ob_find('quick', 'Mã nhập', $code);
}

/** Ai được bấm sửa/xoá khoản này (chị đổi ngay; người khác thành yêu cầu chờ chị). */
function sx_can_touch(array $u, string $kind, array $row): bool
{
    if (sx_is_chi($u) || can($u, 'taichinh')) return true;
    if ($kind === 'req') return can($u, 'denghi') && trim((string) ($row['Người yêu cầu'] ?? '')) === $u['name'];
    return can($u, 'thuchi') && trim((string) ($row['Người nhập'] ?? '')) === $u['name'];
}

/** 28/12 chị dặn: bên Vận hành (ai xem được khoản đó) cũng XIN xoá, xin sửa, xin đổi trạng thái được; chỉ là yêu cầu, chị duyệt mới đổi. */
function sx_can_ask(array $u, string $kind, array $row): bool
{
    if (sx_can_touch($u, $kind, $row)) return true;
    return $kind === 'req'
        ? can($u, 'denghi_all') || can($u, 'duyetchi') || can($u, 'thanhtoan')
        : can($u, 'thuchi_all');
}

/* ---------- áp thay đổi vào khoản Nhập nhanh (chỉ gọi khi chị sửa, hoặc chị duyệt yêu cầu) ---------- */

function qt_quick_edit(array $a, string $by): array
{
    $code = (string) ($a['code'] ?? '');
    $q = ob_find('quick', 'Mã nhập', $code);
    if (!$q) throw new RuntimeException('Không tìm thấy khoản ' . $code);
    $inBook = trim((string) ($q['Mã dòng tiền 06'] ?? '')) !== '';
    $cols = []; $log = [];
    $set = function (string $col, string $v, string $label) use (&$cols, &$log, $q) {
        if (trim((string) ($q[$col] ?? '')) === $v) return;
        $cols[$col] = $v; $log[] = $label . ' ' . (trim((string) ($q[$col] ?? '')) === '' ? '(trống)' : mb_substr((string) $q[$col], 0, 40)) . ' → ' . ($v === '' ? '(trống)' : mb_substr($v, 0, 40));
    };
    if (!empty($a['delete'])) {
        if ($inBook) throw new RuntimeException('Khoản này đã vào sổ 06 (' . $q['Mã dòng tiền 06'] . '), xoá ở sổ trước.');
        $cols['Trạng thái'] = 'Loại · xoá'; $log[] = 'xoá khoản' . (($a['why'] ?? '') !== '' ? ' (' . mb_substr((string) $a['why'], 0, 120) . ')' : '');
    } else {
        if (isset($a['type'])) {
            if (!in_array($a['type'], ['Thu', 'Chi'], true)) throw new RuntimeException('Chọn Thu hoặc Chi');
            $set('Thu / Chi', $a['type'], 'thu/chi');
        }
        if (isset($a['amount'])) {
            $n = qt_amount($a['amount']);
            if (!$n) throw new RuntimeException('Thiếu số tiền');
            if ($n !== qt_amount($q['Số tiền'] ?? '')) { $cols['Số tiền'] = number_format($n, 0, ',', '.'); $log[] = 'số tiền ' . number_format(qt_amount($q['Số tiền'] ?? ''), 0, ',', '.') . ' → ' . $cols['Số tiền']; }
        }
        if (isset($a['content'])) {
            $c = mb_substr(trim((string) $a['content']), 0, 500);
            if ($c === '') throw new RuntimeException('Thiếu nội dung');
            $set('Nội dung', $c, 'nội dung');
        }
        if (isset($a['date'])) {
            $d = trim((string) $a['date']);
            if (!preg_match('#^\d{2}/\d{2}/\d{4}$#', $d)) throw new RuntimeException('Ngày ghi dạng ngày/tháng/năm');
            $set('Ngày giao dịch', $d, 'ngày');
        }
        if (isset($a['method'])) $set('Hình thức / tài khoản', mb_substr(trim((string) $a['method']), 0, 60), 'hình thức');
        if (isset($a['project'])) $set('Mã dự án', mb_substr(trim((string) $a['project']), 0, 40), 'dự án');
        if (isset($a['status'])) {
            if (!in_array($a['status'], SX_QUICK_ST, true)) throw new RuntimeException('Trạng thái không hợp lệ');
            $set('Trạng thái', $a['status'], 'trạng thái');
        }
        if ($inBook && isset($cols['Trạng thái'])) throw new RuntimeException('Khoản này đã vào sổ 06 (' . $q['Mã dòng tiền 06'] . '): đổi trạng thái ở sổ.');
        if ($inBook && array_intersect(array_keys($cols), ['Thu / Chi', 'Số tiền', 'Ngày giao dịch']))
            throw new RuntimeException('Khoản này đã vào sổ 06 (' . $q['Mã dòng tiền 06'] . '): số tiền, ngày, thu/chi sửa ở sổ.');
    }
    if (!$cols) throw new RuntimeException('Chưa đổi gì trên khoản này');
    $args = ['action' => 'quickEdit', 'code' => $code, 'cols' => $cols, 'log' => 'Sửa ' . ob_stamp() . ' ' . $by . ': ' . implode('; ', $log), 'by' => $by];
    // Trang Thu chi (quick) và Phòng Tài chính (fin.quick) cùng thấy ngay
    ob_push('thuchi', $args, [['op' => 'set', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'cols' => $cols],
        ['op' => 'set', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'cols' => $cols, 'queued' => true];
}

/* ---------- yêu cầu sửa ---------- */

function sx_load(): array { $d = jload(SX_FILE, []); return is_array($d['list'] ?? null) ? $d : ['list' => []]; }

/** Những gì đổi so với dòng hiện tại: [field => [cũ, mới]]. Không đổi gì thì rỗng. */
function sx_diff(string $kind, array $row, array $in): array
{
    $map = $kind === 'req' ? SX_REQ_COLS : SX_QUICK_COLS;
    $out = [];
    foreach ($map as $k => $col) {
        if (!array_key_exists($k, $in)) continue;
        $new = trim((string) $in[$k]);
        $old = trim((string) ($row[$col] ?? ''));
        if ($k === 'type' && $kind === 'req' && $old === '') $old = str_starts_with((string) ($row['Mã yêu cầu'] ?? ''), 'TU_') ? 'Tạm ứng' : 'Đề nghị chi';
        if ($k === 'decision' && $old === '') $old = 'Chờ duyệt';
        if ($k === 'status' && $old === '') $old = 'Chờ đối soát';
        if ($k === 'amount') { if (qt_amount($new) === qt_amount($old)) continue; $new = number_format(qt_amount($new), 0, ',', '.'); $old = number_format(qt_amount($old), 0, ',', '.'); }
        elseif ($new === $old) continue;
        $out[$k] = [$old, $new];
    }
    return $out;
}

/**
 * Bấm sửa / xoá một khoản. Chị: đổi ngay. Người khác: lưu yêu cầu chờ chị duyệt.
 * $in: kind (req|quick), code, các trường mới, delete=1 để xoá, why = lý do.
 */
function sx_submit(array $u, array $in): array
{
    $kind = ($in['kind'] ?? '') === 'quick' ? 'quick' : 'req';
    $code = (string) ($in['code'] ?? '');
    $row = sx_row($kind, $code);
    if (!$row) throw new RuntimeException('Không tìm thấy ' . $code . ', tải lại trang');
    if (!sx_can_ask($u, $kind, $row)) throw new RuntimeException('Bạn không sửa được khoản này');
    $del = !empty($in['delete']);
    $fields = array_intersect_key($in, $kind === 'req' ? SX_REQ_COLS : SX_QUICK_COLS);
    if ($del && $kind === 'req') $fields = ['decision' => 'Đã xoá'];
    if (sx_is_chi($u)) {
        $by = (string) $u['name'];
        $r = $kind === 'req' ? qt_req_edit($fields + ['code' => $code], $by) : qt_quick_edit($fields + ['code' => $code, 'delete' => $del, 'why' => $in['why'] ?? ''], $by);
        return $r + ['applied' => true];
    }
    $why = mb_substr(trim((string) ($in['why'] ?? '')), 0, 300);
    $diff = $del ? [] : sx_diff($kind, $row, $fields);
    if (!$del && !$diff) throw new RuntimeException('Chưa đổi gì trên khoản này');
    // Kiểm trước như lúc áp, để báo lỗi ngay (vd. phiếu đã trả không đổi số tiền)
    if ($kind === 'req' && ($row['Thanh toán'] ?? '') === 'Đã thanh toán' && (($del && trim((string) ($row['Mã dòng tiền đã chi'] ?? '')) !== '') || isset($diff['amount']) || isset($diff['decision'])))
        throw new RuntimeException('Phiếu đã trả: không đổi số tiền, trạng thái được. Lệch tiền thì lập phiếu thu/chi bù.');
    if ($kind === 'quick' && isset($diff['status']) && !in_array($diff['status'][1], SX_QUICK_ST, true)) throw new RuntimeException('Trạng thái không hợp lệ');
    if ($kind === 'req' && isset($diff['decision']) && !in_array($diff['decision'][1], QT_REQ_DEC, true)) throw new RuntimeException('Trạng thái không hợp lệ');
    if ($kind === 'quick' && trim((string) ($row['Mã dòng tiền 06'] ?? '')) !== '' && ($del || array_intersect(array_keys($diff), ['type', 'amount', 'date', 'status'])))
        throw new RuntimeException('Khoản này đã vào sổ 06: số tiền, ngày, thu/chi, xoá phải sửa ở sổ.');
    if (!$del) $fields = array_map(fn($v) => $v[1], $diff); // chỉ giữ phần đổi, lúc duyệt không ghi đè chỗ người khác đã sửa
    $id = 'SX-' . ob_now()->format('ymd-His') . '-' . substr(bin2hex(random_bytes(2)), 0, 3);
    $item = ['id' => $id, 'at' => ob_stamp(), 'by' => (string) $u['name'], 'kind' => $kind, 'code' => $code, 'op' => $del ? 'delete' : 'edit',
        'diff' => $diff ?: new stdClass(), 'fields' => $fields ?: new stdClass(), 'why' => $why, 'st' => 'wait',
        'title' => mb_substr((string) ($row['Nội dung'] ?? ''), 0, 120), 'amt' => qt_amount($kind === 'req' ? ($row['Số tiền đề nghị'] ?? '') : ($row['Số tiền'] ?? '')),
        'tk' => $kind === 'req' ? ((string) ($row['Loại phiếu'] ?? '') ?: 'Đề nghị chi') : (string) ($row['Thu / Chi'] ?? '')];
    $d = sx_load();
    // Cùng người, cùng khoản, còn chờ: thay yêu cầu cũ bằng yêu cầu mới (không chồng 2 yêu cầu)
    $d['list'] = array_values(array_filter($d['list'], fn($x) => !($x['st'] === 'wait' && $x['code'] === $code && $x['by'] === $item['by'])));
    $d['list'][] = $item;
    $d['list'] = array_slice($d['list'], -500);
    jsave(SX_FILE, $d);
    return ['proposed' => true, 'id' => $id];
}

/** Chị duyệt (áp thay đổi) hoặc không duyệt yêu cầu sửa. */
function sx_decide(array $u, string $id, bool $ok, string $note = ''): array
{
    if (!sx_is_chi($u)) throw new RuntimeException('Chỉ chị duyệt yêu cầu sửa, xoá');
    $d = sx_load();
    $at = null;
    foreach ($d['list'] as $i => $x) if ($x['id'] === $id) { $at = $i; break; }
    if ($at === null) throw new RuntimeException('Không thấy yêu cầu ' . $id);
    $x = $d['list'][$at];
    if ($x['st'] !== 'wait') throw new RuntimeException('Yêu cầu này đã xử lý rồi');
    $res = [];
    if ($ok) {
        $by = $x['by'] . ' (chị duyệt)';
        $f = (array) $x['fields'];
        $res = $x['kind'] === 'req'
            ? qt_req_edit(($x['op'] === 'delete' ? ['decision' => 'Đã xoá'] : $f) + ['code' => $x['code']], $by)
            : qt_quick_edit($f + ['code' => $x['code'], 'delete' => $x['op'] === 'delete', 'why' => $x['why'] ?? ''], $by);
    }
    $d['list'][$at]['st'] = $ok ? 'ok' : 'no';
    $d['list'][$at]['dec'] = ob_stamp() . ($note !== '' ? ' · ' . mb_substr($note, 0, 200) : '');
    jsave(SX_FILE, $d);
    return ['id' => $id, 'st' => $d['list'][$at]['st']] + $res;
}

/** Danh sách cho trình duyệt: chị và Tài chính thấy hết; người khác chỉ thấy của mình. Giữ 60 ngày. */
function sx_list_for(array $u): array
{
    $all = sx_is_chi($u) || can($u, 'taichinh');
    $since = (int) ob_now()->modify('-60 days')->format('ymd');
    return array_values(array_filter(sx_load()['list'], fn($x) => ($all || $x['by'] === $u['name'])
        && ($x['st'] === 'wait' || (int) substr((string) $x['id'], 3, 6) >= $since)));
}

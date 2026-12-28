<?php
declare(strict_types=1);
/**
 * Xin xoá, xin đổi trạng thái góp ý và sự cố (chị dặn 28/12).
 *  - Người gửi (và người xử lý sự cố) chỉ gửi được YÊU CẦU; chị đồng ý thì web mới đổi. Chị tự bấm thì đổi ngay.
 *  - Yêu cầu lưu ở data/xin_doi.json: list = các yêu cầu, del = mã đã xoá.
 *  - Xoá = web ẩn theo mã (sheet_data lọc). Sheets giữ dòng, đổi sang trạng thái đóng kèm ghi chú "[Đã xoá]", lấy lại được.
 */
require_once __DIR__ . '/phong-khac.php';

const XD_FILE = 'xin_doi';
const XD_KIND = [
    'inc' => ['list' => 'incidents', 'id' => 'Mã sự cố', 'who' => 'Người ghi', 'text' => 'Chuyện gì xảy ra', 'status' => QC_STATUS],
    'fb' => ['list' => 'feedback', 'id' => 'Mã góp ý', 'who' => 'Người gửi', 'text' => 'Nội dung', 'status' => QG_STATUS],
];

function xd_load(): array { $d = jload(XD_FILE, []); return ['list' => $d['list'] ?? [], 'del' => $d['del'] ?? []]; }

/** Sửa data/xin_doi.json dưới khoá. Không gọi ob_push trong $fn: ob_push cũng xin khoá này. */
function xd_tx(callable $fn) { return ob_locked(function () use ($fn) { $d = xd_load(); $r = $fn($d); jsave(XD_FILE, $d); return $r; }); }

function xd_can(array $u, string $kind, array $row): bool
{
    return ($u['role'] ?? '') === 'chi' || trim((string) ($row[XD_KIND[$kind]['who']] ?? '')) === $u['name'] || ($kind === 'inc' && can($u, 'suco_xuly'));
}

/** $in: kind (inc|fb), code, op (del|st), to = trạng thái mới, why = lý do. */
function xd_submit(array $u, array $in): array
{
    $kind = (string) ($in['kind'] ?? ''); $code = (string) ($in['code'] ?? '');
    $k = XD_KIND[$kind] ?? null;
    if (!$k) throw new RuntimeException('Yêu cầu không hợp lệ');
    $row = ob_find($k['list'], $k['id'], $code);
    if (!$row) throw new RuntimeException('Không tìm thấy ' . $code . ', tải lại trang');
    if (!xd_can($u, $kind, $row)) throw new RuntimeException('Bạn chưa có quyền với tin này, chỉ người gửi mới xin được');
    $op = ($in['op'] ?? '') === 'del' ? 'del' : 'st'; $to = (string) ($in['to'] ?? ''); $now = (string) ($row['Trạng thái'] ?? '') ?: 'Mới';
    if ($op === 'st' && !in_array($to, $k['status'], true)) throw new RuntimeException('Chọn trạng thái muốn đổi');
    if ($op === 'st' && $to === $now) throw new RuntimeException('Tin này đang ở trạng thái đó rồi');
    $x = ['id' => 'XD-' . ob_now()->format('ymd-His') . '-' . bin2hex(random_bytes(2)), 'at' => ob_stamp(), 'by' => (string) $u['name'], 'kind' => $kind, 'code' => $code,
        'op' => $op, 'from' => $now, 'to' => $op === 'del' ? '' : $to, 'why' => mb_substr(trim((string) ($in['why'] ?? '')), 0, 300), 'st' => 'wait', 'note' => '',
        'title' => mb_substr((string) ($row[$k['text']] ?? ''), 0, 400), 'who' => (string) ($row[$k['who']] ?? '')];
    if (($u['role'] ?? '') === 'chi') { xd_apply($x, (string) $u['name']); return ['applied' => true]; }
    xd_tx(function (array &$d) use ($x) {
        // Cùng người, cùng tin, còn chờ: thay yêu cầu cũ
        $d['list'] = array_values(array_filter($d['list'], fn($o) => !($o['st'] === 'wait' && $o['code'] === $x['code'] && $o['by'] === $x['by'])));
        $d['list'][] = $x;
        $d['list'] = array_slice($d['list'], -500);
    });
    return ['proposed' => true, 'id' => $x['id']];
}

function xd_apply(array $x, string $boss): void
{
    $why = $x['why'] !== '' ? ': ' . $x['why'] : '';
    $log = ($x['op'] === 'del' ? '[Đã xoá]' : 'Đổi trạng thái') . ($x['by'] === $boss ? '' : ' theo yêu cầu của ' . $x['by']) . $why;
    if ($x['kind'] === 'inc') {
        qc_incident_update(['action' => 'incidentUpdate', 'code' => $x['code'], 'status' => $x['op'] === 'del' ? 'Đã xong' : $x['to'], 'result' => $log, 'by' => $boss, 'files' => []], $boss);
    } else {
        $row = ob_find('feedback', 'Mã góp ý', $x['code']);
        if (!$row) throw new RuntimeException('Không tìm thấy góp ý ' . $x['code']);
        $old = trim((string) ($row['Phản hồi / cách xử lý'] ?? '')); // giữ câu chị đã trả lời
        qg_update(['action' => 'fbUpdate', 'row' => (int) ($row['_row'] ?? 0), 'code' => $x['code'], 'status' => $x['op'] === 'del' ? 'Không áp dụng' : $x['to'],
            'reply' => $x['op'] === 'del' ? trim($old . "\n" . $log) : $old, 'by' => $boss], $boss);
    }
    if ($x['op'] === 'del') xd_tx(function (array &$d) use ($x, $boss) { $d['del'][$x['code']] = ['at' => ob_stamp(), 'by' => $boss]; });
}

/** Chị đồng ý (đổi ngay) hoặc không. */
function xd_decide(array $u, string $id, bool $ok, string $note = ''): array
{
    if (($u['role'] ?? '') !== 'chi') throw new RuntimeException('Chỉ chị duyệt yêu cầu này');
    $set = fn(string $from, string $to) => xd_tx(function (array &$d) use ($id, $from, $to, $note) {
        foreach ($d['list'] as &$x) if ($x['id'] === $id) {
            if ($x['st'] !== $from) throw new RuntimeException('Yêu cầu này đã xử lý rồi');
            $x['st'] = $to; $x['dec'] = ob_stamp(); $x['note'] = $to === 'no' ? mb_substr(trim($note), 0, 200) : '';
            return $x;
        }
        throw new RuntimeException('Không thấy yêu cầu ' . $id);
    });
    $x = $set('wait', $ok ? 'ok' : 'no');
    if ($ok) try { xd_apply($x, (string) $u['name']); } catch (Throwable $e) { $set('ok', 'wait'); throw $e; }
    return ['id' => $id, 'st' => $x['st']];
}

/** Chị thấy hết, người khác thấy yêu cầu của mình. */
function xd_list_for(array $u): array
{
    return array_values(array_filter(xd_load()['list'], fn($x) => ($u['role'] ?? '') === 'chi' || $x['by'] === $u['name']));
}

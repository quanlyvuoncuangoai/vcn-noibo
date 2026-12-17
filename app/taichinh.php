<?php
declare(strict_types=1);
/**
 * Phòng Tài chính lưu trên web trước (hàng chờ chung app/outbox.php, phòng 'taichinh'), Financial OS nhận theo đợt 30 phút.
 *   finPlan: thêm / sửa / bỏ một cấu phần dự toán (tab KeHoach). Web cấp mã KH-yyMMdd-HHmmss.
 *   finTag : gắn Mã dự án, Danh mục (cấu phần) cho một khoản ở 06_DongTien hoặc Nhập nhanh.
 * Duyệt chi, báo đã trả, đề nghị chi dùng lại thao tác của Thu chi (api.php: decide, paid, request).
 */

const QF_SURE = ['Chắc chắn', 'Dự kiến', 'Kịch bản'];

function qf_rows(string $list): array { return ((sheet_data(false)['fin'] ?? [])[$list] ?? []); }

function qf_find(string $list, string $key, string $code): ?array
{
    foreach (qf_rows($list) as $r) if ((string) ($r[$key] ?? '') === $code) return $r;
    return null;
}

function qf_money(int $n): string { return number_format($n, 0, ',', '.'); }

/** Mã dự án hoặc mã booking: chữ, số, gạch. Trống là "chung, không thuộc dự án". */
function qf_proj($v): string
{
    $v = trim((string) $v);
    if ($v === '') return '';
    if (!preg_match('/^[A-Za-z0-9][\w.\/-]{1,40}$/u', $v)) throw new RuntimeException('Mã dự án không đúng');
    return $v;
}

function qf_date($v): string
{
    $v = trim((string) $v);
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m)) return "$m[3]/$m[2]/$m[1]";
    if ($v === '' || preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $v)) return $v;
    throw new RuntimeException('Ngày không đúng');
}

/** Kiểm các ô của một dòng dự toán (giống Apps Script finPlan_). */
function qf_fields(array $in, bool $isNew): array
{
    $f = [];
    if ($isNew || isset($in['kind'])) { if (!in_array($in['kind'] ?? '', ['Thu', 'Chi'], true)) throw new RuntimeException('Chọn Thu hoặc Chi'); $f['kind'] = $in['kind']; }
    if ($isNew || isset($in['amount'])) { $n = (int) preg_replace('/\D/', '', (string) ($in['amount'] ?? '')); if ($n <= 0 || $n > 100000000000) throw new RuntimeException('Ghi số tiền dự toán'); $f['amount'] = $n; }
    if ($isNew || isset($in['text'])) { $t = mb_substr(trim((string) ($in['text'] ?? '')), 0, 500); if (mb_strlen($t) < 3) throw new RuntimeException('Ghi rõ khoản này là gì'); $f['text'] = $t; }
    if ($isNew || isset($in['cat'])) { $c = mb_substr(trim((string) ($in['cat'] ?? '')), 0, 60); if ($c === '') throw new RuntimeException('Chọn cấu phần'); $f['cat'] = $c; }
    if ($isNew || isset($in['proj'])) { $f['proj'] = qf_proj($in['proj'] ?? ''); if ($isNew && $f['proj'] === '') throw new RuntimeException('Chọn dự án'); }
    if (isset($in['date'])) $f['date'] = qf_date($in['date']);
    if (isset($in['sure'])) $f['sure'] = in_array($in['sure'], QF_SURE, true) ? $in['sure'] : 'Dự kiến';
    if (isset($in['acc'])) { $a = trim((string) $in['acc']); if ($a !== '' && !preg_match('/^[A-Z0-9_]{3,40}$/', $a)) throw new RuntimeException('Tài khoản không đúng'); $f['acc'] = $a; }
    if (isset($in['need'])) $f['need'] = mb_substr(trim((string) $in['need']), 0, 1000);
    if ($isNew) $f += ['sure' => 'Dự kiến', 'date' => '', 'acc' => '', 'need' => ''];
    return $f;
}

const QF_COLS = ['date' => 'Ngày dự kiến', 'kind' => 'Thu / Chi', 'cat' => 'Danh mục', 'text' => 'Nội dung', 'amount' => 'Ngân sách / dự kiến',
    'acc' => 'Tài khoản', 'proj' => 'Mã booking / dự án', 'sure' => 'Độ chắc chắn', 'need' => 'Cần chuẩn bị'];

function qf_cols(array $f): array
{
    $c = [];
    foreach ($f as $k => $v) if (isset(QF_COLS[$k])) $c[QF_COLS[$k]] = $k === 'amount' ? qf_money((int) $v) : $v;
    return $c;
}

function qf_plan(array $in, string $by): array
{
    $op = (string) ($in['op'] ?? '');
    if ($op === 'add') {
        $f = qf_fields($in['f'] ?? [], true);
        $seen = [];
        foreach (qf_rows('plan') as $r) $seen[(string) ($r['Mã kế hoạch'] ?? '')] = 1;
        foreach (ob_load()['queue'] as $it) $seen[(string) ($it['args']['code'] ?? '')] = 1;
        $t = ob_now(); $code = '';
        for ($i = 0; $i < 120; $i++) { $code = 'KH-' . $t->format('ymd-His'); if (!isset($seen[$code])) break; $t->modify('+1 second'); }
        $row = qf_cols($f) + ['Mã kế hoạch' => $code, 'Tình trạng web' => 'Đang dùng', 'Mã thực chi/thu' => '', 'Kiểm tra dự báo (tự)' => ''];
        ob_push('taichinh', ['action' => 'finPlan', 'op' => 'add', 'code' => $code, 'f' => $f, 'by' => $by],
            [['op' => 'add', 'list' => 'fin.plan', 'key' => 'Mã kế hoạch', 'id' => $code, 'row' => $row, 'end' => 1]], $by);
        return ['code' => $code, 'queued' => true];
    }
    $code = (string) ($in['code'] ?? '');
    $cur = qf_find('plan', 'Mã kế hoạch', $code);
    if (!$cur) throw new RuntimeException('Không tìm thấy dòng dự toán ' . $code);
    if ($op === 'drop') {
        ob_push('taichinh', ['action' => 'finPlan', 'op' => 'drop', 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'why' => mb_substr((string) ($in['why'] ?? ''), 0, 200), 'by' => $by],
            [['op' => 'set', 'list' => 'fin.plan', 'key' => 'Mã kế hoạch', 'id' => $code, 'cols' => ['Tình trạng web' => 'Đã bỏ', 'Độ chắc chắn' => 'Kịch bản']]], $by);
        return ['code' => $code, 'queued' => true];
    }
    if ($op !== 'edit') throw new RuntimeException('Thao tác không hợp lệ');
    $f = qf_fields($in['f'] ?? [], false);
    if (!empty($in['f']['restore'])) $f['restore'] = 1;
    if (!$f) return ['code' => $code, 'same' => true];
    $cols = qf_cols($f) + (!empty($f['restore']) ? ['Tình trạng web' => 'Đang dùng'] : []);
    ob_push('taichinh', ['action' => 'finPlan', 'op' => 'edit', 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'f' => $f, 'by' => $by],
        [['op' => 'set', 'list' => 'fin.plan', 'key' => 'Mã kế hoạch', 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true];
}

function qf_tag(array $in, string $by): array
{
    $src = (string) ($in['src'] ?? '');
    $map = ['ledger' => 'Mã dòng tiền', 'quick' => 'Mã nhập'];
    if (!isset($map[$src])) throw new RuntimeException('Nguồn không hợp lệ');
    $code = (string) ($in['code'] ?? '');
    $cur = qf_find($src, $map[$src], $code);
    if (!$cur) throw new RuntimeException('Không tìm thấy khoản ' . $code);
    $args = ['action' => 'finTag', 'src' => $src, 'code' => $code, 'row' => (int) ($cur['_row'] ?? 0), 'by' => $by];
    $cols = [];
    if (array_key_exists('proj', $in)) { $args['proj'] = qf_proj($in['proj']); $cols['Mã dự án'] = $args['proj']; }
    if (array_key_exists('cat', $in)) { $args['cat'] = mb_substr(trim((string) $in['cat']), 0, 60); $cols['Danh mục'] = $args['cat']; }
    if (!$cols) throw new RuntimeException('Chọn dự án hoặc cấu phần');
    ob_push('taichinh', $args, [['op' => 'set', 'list' => 'fin.' . $src, 'key' => $map[$src], 'id' => $code, 'cols' => $cols]], $by);
    return ['code' => $code, 'queued' => true];
}

<?php
declare(strict_types=1);
// Phòng Chiến lược: lưu trên web trước (data/chienluoc.json), Google Sheets nhận theo đợt (cron 30 phút hoặc nút "Gửi ngay").
// state: phần chỉ sống trên web (ảnh bìa nhỏ, kho tư liệu, sản phẩm chọn cho chiến lược, trọng tâm theo kỳ).
// queue: thay đổi chờ ghi vào Sheets. Mỗi dòng: id, type, body, v (số lần sửa), t, by, err.
//   stratEdit, projEdit → Strategy OS (sửa theo mã); projAdd → Strategy OS · Dự án chiến lược (mã thật có khi gửi);
//   addTask → Task OS · Bảng việc; idea, ideaUpdate → Strategy OS · Ý tưởng & Emergent; mktReq → Marketing OS · Yêu cầu các phòng;
//   dhSave → Strategy OS · Định hướng web (cả nhóm KPI chính hoặc Trọng tâm, bản mới thay bản cũ).
// Trang Định hướng và nút 💡 trên trang chính (api.php) cũng ghi vào hàng chờ này; cl_overlay ghép phần chờ vào dữ liệu trả về.
// Gửi xong thì xoá khỏi queue, ghi vào log (giữ 60 dòng gần nhất). Không xoá dòng nào trong Sheets.

const CL_TYPES = ['stratEdit', 'projEdit', 'stratAdd', 'projAdd', 'addTask', 'idea', 'ideaUpdate', 'mktReq', 'dhSave', 'projDel'];
const CL_COLS = ['covers', 'kho', 'sprods', 'focus', 'mkreq', 'wf'];
const CL_EVERY = 600; // 10 phút (19/12)

function cl_load(): array
{
    $d = jload('chienluoc', []);
    return ['state' => $d['state'] ?? [], 'queue' => $d['queue'] ?? [], 'log' => $d['log'] ?? [], 'last' => $d['last'] ?? null, 'seq' => (int) ($d['seq'] ?? 0)];
}

function cl_locked(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/chienluoc.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

function cl_now(): string { return (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('H:i d/m/Y'); }

/** Lưu phần chỉ sống trên web. */
function cl_set(string $col, string $id, $data): void
{
    cl_locked(function () use ($col, $id, $data) {
        $d = cl_load();
        if ($data === null) unset($d['state'][$col][$id]); else $d['state'][$col][$id] = $data;
        jsave('chienluoc', $d);
    });
}

/**
 * Thêm một thay đổi chờ gửi Sheets. Sửa cùng một chiến lược/dự án/ý tưởng thì gộp vào dòng cũ (bản mới đè bản cũ).
 * Trả về id dòng hàng chờ (dự án mới có mã tạm NEW-xxx, thay bằng mã thật khi gửi).
 */
function cl_put(string $type, array $body, string $by): array
{
    if (!in_array($type, CL_TYPES, true)) throw new RuntimeException('Thao tác không hợp lệ');
    return cl_locked(function () use ($type, $body, $by) {
        $d = cl_load();
        if (count($d['queue']) >= 1500) throw new RuntimeException('Hàng chờ đầy, chị bấm Gửi ngay trước');
        $mk = $type === 'dhSave' ? 'kind' : 'code';
        $merge = in_array($type, ['stratEdit', 'projEdit', 'ideaUpdate', 'dhSave'], true) ? (string) ($body[$mk] ?? '') : '';
        if ($merge !== '') {
            foreach ($d['queue'] as &$q) {
                if ($q['type'] === $type && ($q['body'][$mk] ?? '') === $merge) {
                    $q['body'] = $type === 'dhSave' ? $body : array_merge($q['body'], $body); $q['v']++; $q['t'] = time(); $q['by'] = $by; $q['err'] = '';
                    $out = $q; unset($q); jsave('chienluoc', $d); return $out;
                }
            }
            unset($q);
        }
        $d['seq']++;
        $id = ($type === 'projAdd' || $type === 'stratAdd' ? 'NEW-' : 'Q-') . str_pad((string) $d['seq'], 3, '0', STR_PAD_LEFT);
        $item = ['id' => $id, 'type' => $type, 'body' => $body, 'v' => 1, 't' => time(), 'at' => cl_now(), 'by' => $by, 'err' => ''];
        $d['queue'][] = $item;
        jsave('chienluoc', $d);
        return $item;
    });
}

/** Bỏ một dòng còn chờ (chưa gửi). */
function cl_drop(string $id): void
{
    cl_locked(function () use ($id) {
        $d = cl_load();
        $d['queue'] = array_values(array_filter($d['queue'], fn($q) => $q['id'] !== $id));
        jsave('chienluoc', $d);
    });
}

function cl_due(): bool
{
    $s = cl_load();
    return $s['queue'] && time() - (int) ($s['last']['at'] ?? 0) >= CL_EVERY;
}

/** Tìm dòng hiện tại trong Sheets (theo mã) để Apps Script kiểm đúng dòng trước khi ghi. */
function cl_row(array $sd, string $type, string $code): int
{
    // Chiến lược vừa xoá đã bị sheet_data ẩn, nên tìm dòng trong bản đệm gốc
    if ($type === 'stratEdit') { $raw = jload('cache', []); if (isset($raw['strategy'])) $sd = $raw; foreach ((($sd['strategy'] ?? [])['years'] ?? []) as $s) if (($s['id'] ?? '') === $code) return (int) $s['_row']; }
    if ($type === 'projEdit') { foreach (($sd['projects'] ?? []) as $p) if (($p['Project ID'] ?? '') === $code) return (int) $p['_row']; }
    if ($type === 'ideaUpdate') { foreach (($sd['ideas'] ?? []) as $i) if (($i['Mã'] ?? '') === $code) return (int) ($i['_row'] ?? 0); }
    return 0;
}

/** Gửi hàng chờ lên Sheets. Mỗi lần tối đa 40 dòng; dòng lỗi giữ lại, ghi lỗi để chị thấy. */
function cl_sync(string $by): array
{
    if (!cfg('api_url')) throw new RuntimeException('Chưa nối Apps Script');
    @set_time_limit(280);
    $items = array_slice(cl_load()['queue'], 0, 40);
    if (!$items) return ['n' => 0, 'err' => 0];
    $sd = sheet_data(true);
    $sent = []; $errs = []; $map = []; $log = [];
    foreach ($items as $q) {
        $b = $q['body'];
        try {
            foreach (['Mã dự án', 'strategy'] as $k) {
                $src = $k === 'Mã dự án' ? ($b['fields'][$k] ?? '') : ($b[$k] ?? '');
                if (isset($map[$src])) { if ($k === 'Mã dự án') $b['fields'][$k] = $map[$src]; else $b[$k] = $map[$src]; }
            }
            if (str_starts_with((string) ($b['fields']['Mã dự án'] ?? ''), 'NEW-') || str_starts_with((string) ($b['code'] ?? ''), 'NEW-') || str_starts_with((string) ($b['strategy'] ?? ''), 'NEW-'))
                throw new RuntimeException('Chờ dự án mới có mã');
            $args = ['by' => $q['by']];
            switch ($q['type']) {
                case 'stratEdit': case 'projEdit': case 'ideaUpdate':
                    $row = cl_row($sd, $q['type'], (string) $b['code']);
                    if (!$row) throw new RuntimeException('Không tìm thấy ' . $b['code'] . ' trong Sheets');
                    $r = api_call('POST', [], $args + ['action' => $q['type'], 'row' => $row] + $b);
                    break;
                case 'stratAdd':
                case 'projAdd':
                    $r = api_call('POST', [], $args + ['action' => $q['type']] + $b);
                    if (!empty($r['code'])) $map[$q['id']] = $r['code'];
                    break;
                case 'addTask':
                    $r = api_call('POST', [], $args + ['action' => 'addTask', 'fields' => $b['fields']]);
                    break;
                case 'idea':
                    $r = api_call('POST', [], $args + ['action' => 'idea'] + $b);
                    break;
                case 'dhSave':
                    $r = api_call('POST', [], ['action' => 'dhSave', 'kind' => $b['kind'], 'rows' => $b['rows']]);
                    break;
                case 'projDel':
                    // Apps Script chép dòng sang tab ẩn "Dự án đã xoá" rồi xoá khỏi Dự án chiến lược (tự tìm dòng theo mã)
                    $r = api_call('POST', [], $args + ['action' => 'projDel', 'code' => $b['code'], 'why' => $b['why'] ?? '']);
                    break;
                case 'mktReq':
                    $r = api_call('POST', [], ['action' => 'mktSave', 'items' => [['tab' => 'Yêu cầu các phòng', 'id' => $b['Mã'], 'cols' => $b]]]);
                    break;
                default: throw new RuntimeException('Thao tác không hợp lệ');
            }
            $sent[$q['id']] = $q['v'];
            $log[] = ['id' => $q['id'], 'type' => $q['type'], 'code' => (string) ($r['code'] ?? ($b['code'] ?? ($b['Mã'] ?? ''))), 'what' => cl_what($q), 'at' => cl_now()];
        } catch (Throwable $e) {
            $errs[$q['id']] = mb_substr($e->getMessage(), 0, 200);
        }
    }
    cache_stale();
    $res = cl_locked(function () use ($sent, $errs, $map, $log, $by, $items) {
        $d = cl_load();
        $keep = [];
        foreach ($d['queue'] as $q) {
            if (isset($sent[$q['id']]) && $sent[$q['id']] === $q['v']) continue;
            if (isset($errs[$q['id']])) $q['err'] = $errs[$q['id']];
            // Mã tạm NEW-xxx → mã thật trong các dòng còn chờ và phần lưu trên web
            foreach ($map as $tmp => $real) {
                if (($q['body']['fields']['Mã dự án'] ?? '') === $tmp) $q['body']['fields']['Mã dự án'] = $real;
                if (($q['body']['code'] ?? '') === $tmp) $q['body']['code'] = $real;
                if (($q['body']['Mã dự án'] ?? '') === $tmp) $q['body']['Mã dự án'] = $real;
                if (($q['body']['strategy'] ?? '') === $tmp) $q['body']['strategy'] = $real;
            }
            $keep[] = $q;
        }
        foreach ($map as $tmp => $real) foreach (CL_COLS as $c) if (isset($d['state'][$c][$tmp])) { $d['state'][$c][$real] = $d['state'][$c][$tmp]; unset($d['state'][$c][$tmp]); }
        $d['queue'] = $keep;
        foreach ($map as $tmp => $real) $d['state']['nmap'][$tmp] = $real;
        // Chiến lược, dự án vừa có mã: giữ bản trên web 15 phút tới khi Sheets đọc lại có dòng mới (chạy thử 19/12: dự án biến mất ~30 giây)
        $rc = array_filter((array) ($d['state']['recent'] ?? []), fn($x) => time() - (int) ($x['at'] ?? 0) < 900);
        foreach ($items as $q) if (isset($map[$q['id']]) && isset($sent[$q['id']])) {
            $bb = $q['body']; if (isset($bb['strategy'], $map[$bb['strategy']])) $bb['strategy'] = $map[$bb['strategy']];
            $rc[$map[$q['id']]] = ['type' => $q['type'], 'body' => $bb, 'at' => time()];
        }
        $d['state']['recent'] = $rc;
        $d['log'] = array_slice(array_merge($log, $d['log']), 0, 60);
        $d['last'] = ['at' => time(), 'when' => cl_now(), 'n' => count($sent), 'err' => count($errs), 'by' => $by];
        jsave('chienluoc', $d);
        return $d['last'];
    });
    try { cl_task_fix($map); } catch (Throwable $e) {}
    return $res;
}

function cl_what(array $q): string
{
    $b = $q['body'];
    return match ($q['type']) {
        'stratEdit' => (str_starts_with((string) ($b['name'] ?? ''), '[Đã xoá]') ? 'Xoá chiến lược ' : 'Sửa chiến lược ') . ($b['code'] ?? ''),
        'projEdit' => 'Sửa dự án ' . ($b['code'] ?? ''),
        'projAdd' => 'Tạo dự án: ' . ($b['name'] ?? ''),
        'projDel' => 'Xoá dự án ' . ($b['code'] ?? '') . (($b['name'] ?? '') !== '' ? ': ' . $b['name'] : ''),
        'stratAdd' => 'Tạo chiến lược: ' . ($b['name'] ?? ''),
        'addTask' => 'Việc: ' . ($b['fields']['Công việc'] ?? ''),
        'idea' => 'Ý tưởng: ' . mb_substr((string) ($b['text'] ?? ''), 0, 80),
        'ideaUpdate' => 'Cập nhật ý tưởng ' . ($b['code'] ?? ''),
        'dhSave' => 'Định hướng: ' . ($b['kind'] ?? ''),
        'mktReq' => 'Yêu cầu Marketing: ' . mb_substr((string) ($b['Cần Marketing làm gì'] ?? ''), 0, 80),
        default => $q['type'],
    };
}

/**
 * 19/12 chị dặn: chỉ founder (chị) sửa và xoá dự án, ở mọi phòng.
 * Xoá: dự án biến mất ngay trên web (state pdel, sheet_data lọc ra), hàng chờ gửi Apps Script chép sang tab ẩn rồi xoá dòng.
 * Dự án mới chưa có mã (NEW-xxx) thì bỏ khỏi hàng chờ.
 */
function cl_proj_del(string $code, string $name, string $by): void
{
    if (preg_match('/^NEW-\d{3,}$/', $code)) {
        cl_locked(function () use ($code) {
            $d = cl_load();
            $d['queue'] = array_values(array_filter($d['queue'], fn($q) => $q['id'] !== $code && ($q['body']['code'] ?? '') !== $code && ($q['body']['fields']['Mã dự án'] ?? '') !== $code));
            jsave('chienluoc', $d);
        });
        return;
    }
    if (!preg_match('/^\d{4}-C\d{2,3}$/', $code)) throw new RuntimeException('Mã dự án không đúng');
    cl_locked(function () use ($code) {
        $d = cl_load();
        $d['queue'] = array_values(array_filter($d['queue'], fn($q) => !($q['type'] === 'projEdit' && ($q['body']['code'] ?? '') === $code)));
        jsave('chienluoc', $d);
    });
    cl_put('projDel', ['code' => $code, 'name' => mb_substr($name, 0, 200)], $by);
    cl_set('pdel', $code, ['at' => cl_now(), 'by' => $by, 'name' => mb_substr($name, 0, 200)]);
}
/** 23/12 chị dặn: chiến lược cũng xoá được (chỉ chị). Ẩn ngay trên web; Strategy OS đổi tên thành "[Đã xoá] …", Tạm dừng, không mất dòng. Dự án bên trong giữ nguyên. */
function cl_strat_del(string $code, string $name, string $by): void
{
    if (preg_match('/^NEW-\d{3,}$/', $code)) {
        cl_locked(function () use ($code) {
            $d = cl_load();
            foreach ($d['queue'] as $q) if (($q['body']['strategy'] ?? '') === $code) throw new RuntimeException('Chiến lược này còn dự án mới tạo bên trong, chị xoá dự án đó trước');
            $d['queue'] = array_values(array_filter($d['queue'], fn($q) => $q['id'] !== $code));
            jsave('chienluoc', $d);
        });
        return;
    }
    if (!preg_match('/^\d{4}-S\d{2,3}$/', $code)) throw new RuntimeException('Mã chiến lược không đúng');
    $name = mb_substr($name, 0, 280);
    cl_put('stratEdit', ['code' => $code, 'name' => '[Đã xoá] ' . ($name !== '' ? $name : $code), 'status' => 'Tạm dừng'], $by);
    cl_set('sdel', $code, ['at' => cl_now(), 'by' => $by, 'name' => $name]);
}
/** Người không phải chị chỉ được ghi kết quả thực tế (báo cáo KPI) của dự án. */
function cl_proj_edit_ok(array $u, array $body): bool
{
    if (($u['role'] ?? '') === 'chi') return true;
    return !array_diff(array_keys($body), ['code', 'row', 'actual']);
}

/** Số dòng còn chờ gửi (để trang chính báo chung với hàng chờ các phòng). */
/** Phòng liên quan của dự án (19/12): chỉ nhận tên phòng có thật, ghi "Sale, Marketing" vào cột Bộ phận đã phân công. */
const CL_ROOMS = ['Sản phẩm', 'Marketing', 'Sale', 'Vận hành', 'Supply', 'Tài chính', 'Kế hoạch', 'Nhân sự'];
function cl_rooms($v): string
{
    $a = is_array($v) ? $v : preg_split('/[,;\/]/u', (string) $v);
    return implode(', ', array_values(array_unique(array_filter(array_map('trim', $a), fn($x) => in_array($x, CL_ROOMS, true)))));
}
function cl_pending(): int { return count(cl_load()['queue']); }

/**
 * Ghép phần còn chờ vào dữ liệu Sheets cho trang chính (api.php · Định hướng, ý tưởng), để sửa xong thấy ngay.
 * Không ghi vào bản đệm: Phòng Chiến lược tự ghép phía trình duyệt từ cùng hàng chờ.
 */
const CL_PROJ_COLS = ['name' => 'Tên dự án chiến lược', 'strategy' => 'Mã chiến lược', 'out' => 'Mục đích và đầu ra', 'kpi' => 'KPI', 'target' => 'Mức mục tiêu',
    'actual' => 'Kết quả thực tế', 'owner' => 'Người chủ trì', 'start' => 'Bắt đầu dự kiến', 'end' => 'Kết thúc dự kiến', 'budget' => 'Ngân sách',
    'approve' => 'Duyệt', 'status' => 'Trạng thái kế hoạch', 'depts' => 'Bộ phận đã phân công', 'aud' => 'Đối tượng', 'insight' => 'Insight', 'msg' => 'Thông điệp', 'kw' => 'Từ khoá', 'cta' => 'CTA'];
function cl_overlay(array $d): array
{
    foreach (cl_load()['queue'] as $q) {
        $b = $q['body'];
        switch ($q['type']) {
            case 'stratEdit':
                foreach ($d['strategy']['years'] ?? [] as $i => $s)
                    if (($s['id'] ?? '') === ($b['code'] ?? '')) foreach ($b as $k => $v) if ($k !== 'code' && $k !== 'row') $d['strategy']['years'][$i][$k] = $v;
                break;
            case 'projEdit':
                foreach ($d['projects'] ?? [] as $i => $p)
                    if (($p['Project ID'] ?? '') === ($b['code'] ?? '')) foreach (CL_PROJ_COLS as $k => $col) if (isset($b[$k])) $d['projects'][$i][$col] = $b[$k];
                break;
            case 'idea':
                if (isset($d['ideas'])) array_unshift($d['ideas'], ['Mã' => $q['id'], 'Ngày ghi' => substr((string) $q['at'], 6), 'Loại' => $b['kind'] ?? 'Ý tưởng',
                    'Nội dung' => $b['text'] ?? '', 'Vì sao / cơ hội' => $b['why'] ?? '', 'Liên quan' => $b['link'] ?? '', 'Trạng thái' => ($b['kind'] ?? '') === 'Quyết định' ? 'Đã chốt' : 'Mới',
                    'Bước tiếp' => $b['next'] ?? '', 'Người ghi' => $q['by'], 'Cập nhật lúc' => $q['at'], '_row' => 0, '_web' => 1]);
                break;
            case 'ideaUpdate':
                foreach ($d['ideas'] ?? [] as $i => $x) if (($x['Mã'] ?? '') === ($b['code'] ?? '')) {
                    if (isset($b['status'])) $d['ideas'][$i]['Trạng thái'] = $b['status'];
                    if (isset($b['next'])) $d['ideas'][$i]['Bước tiếp'] = $b['next'];
                }
                break;
            case 'dhSave':
                if (array_key_exists('dh', $d)) $d['dh'] = array_values(array_merge(array_filter((array) $d['dh'], fn($r) => ($r['Loại'] ?? '') !== $b['kind']),
                    array_map(fn($r) => $r + ['Loại' => $b['kind']], $b['rows'])));
                break;
        }
    }
    return $d;
}

/** Sản phẩm (Product OS) và chiến dịch (Marketing OS): lấy qua Apps Script, giữ bản đệm 20 phút. */
/** Chiến dịch Marketing đủ thông tin cho trang chiến lược, dự án: định hướng, sản phẩm, mã ưu đãi, kế hoạch, đếm nội dung. */
function cl_mkt_pack(array $r, int $at): array
{
    $tabs = $r['tabs'] ?? [];
    $pick = fn($rows, $cols) => array_map(fn($o) => array_intersect_key($o, array_flip($cols)), $rows ?? []);
    $cnt = [];
    foreach (($tabs['Nội dung'] ?? []) as $n) {
        $id = (string) ($n['Mã chiến dịch'] ?? ''); if ($id === '') continue;
        $f = mb_strtolower((string) ($n['Định dạng'] ?? ''));
        $k = str_contains($f, 'live') ? 'live' : (preg_match('/clip|short|reel|video/u', $f) ? 'clip' : 'bai');
        $cnt[$id][$k] = ($cnt[$id][$k] ?? 0) + 1;
        $dn = mb_strtolower((string) ($n['Duyệt nội dung'] ?? '')); if (!str_contains($dn, 'chưa') && preg_match('/duyệt|xong|đã đăng/u', $dn)) $cnt[$id]['ok'] = ($cnt[$id]['ok'] ?? 0) + 1;
    }
    $offers = [];
    foreach (($tabs['Mã ưu đãi'] ?? []) as $o) {
        $ow = json_decode((string) ($o['Dữ liệu web'] ?? ''), true) ?: [];
        foreach (preg_split('/[,;\s]+/', (string) ($ow['cd'] ?? $o['Chiến dịch'] ?? $o['Mã chiến dịch'] ?? ''), -1, PREG_SPLIT_NO_EMPTY) as $cd) $offers[$cd][] = (string) ($o['Mã'] ?? '');
    }
    $camps = [];
    foreach (($tabs['Chiến dịch'] ?? []) as $c) {
        $id = (string) ($c['Mã chiến dịch'] ?? ''); if ($id === '') continue;
        $w = json_decode((string) ($c['Dữ liệu web'] ?? ''), true) ?: [];
        $sid = (string) ($c['Strategy ID'] ?? '');
        $pj = (string) ($w['proj'] ?? '') ?: (preg_match('/^\d{4}-C\d+$/', $sid) ? $sid : '');
        $camps[] = [
            'Mã chiến dịch' => $id, 'Tên chiến dịch' => (string) ($w['name'] ?? '') ?: (string) ($c['Chương trình'] ?? $c['Tên chiến dịch'] ?? $id),
            'Mã dự án' => $pj, 'Strategy ID' => preg_match('/^\d{4}-S\d+$/', $sid) ? $sid : '',
            'Loại' => (string) ($w['type'] ?? $c['Loại chiến dịch'] ?? ''), 'Trạng thái' => (string) ($w['status'] ?? '') ?: (string) ($c['Trạng thái'] ?? ''),
            'Bắt đầu' => (string) ($w['start'] ?? '') ?: (string) ($c['Ngày bắt đầu'] ?? ''), 'Kết thúc' => (string) ($w['end'] ?? '') ?: (string) ($c['Ngày kết thúc'] ?? ''),
            'Chị duyệt lúc' => (string) ($w['apAt'] ?? $c['Chị duyệt lúc'] ?? ''),
            'Đối tượng' => (string) ($w['aud'] ?? '') ?: (string) ($c['Khách hàng'] ?? ''), 'Mục tiêu' => (string) ($w['obj'] ?? '') ?: (string) ($c['Mục tiêu'] ?? ''),
            'Thông điệp' => (string) ($w['msg'] ?? $c['Thông điệp'] ?? ''), 'CTA' => (string) ($w['cta'] ?? $c['CTA'] ?? ''), 'Từ khoá' => (string) ($w['kw'] ?? $c['Từ khoá'] ?? ''),
            'Insight' => (string) ($w['insight'] ?? $c['Insight'] ?? ''), 'KPI' => (string) ($w['kpi'] ?? '') ?: (string) ($c['KPI dự kiến'] ?? ''), 'Goal' => (string) ($w['goal'] ?? $c['Goal'] ?? ''),
            'Đầu ra' => (string) ($w['out'] ?? '') ?: (string) ($c['Đầu ra tháng'] ?? ''),
            'Sản phẩm' => implode(', ', array_map('strval', is_array($w['prods'] ?? null) ? $w['prods'] : array_filter([(string) ($c['Product ID'] ?? '')]))),
            'Mã ưu đãi' => implode(', ', array_filter($offers[$id] ?? [])),
            'Nội dung' => $cnt[$id] ?? [],
            'Kế hoạch' => array_values(array_filter(array_map(fn($x) => is_array($x) && (int) ($x[1] ?? 0) > 0 ? [(string) $x[0], (int) $x[1], (string) ($x[2] ?? '')] : null, $w['_plan']['rows'] ?? []))),
        ];
    }
    return ['at' => $at, 'v2' => 1, 'products' => $r['products'] ?? [], 'camps' => $camps,
        'reqs' => $pick($tabs['Yêu cầu các phòng'] ?? [], ['Mã', 'Phòng gửi', 'Cần Marketing làm gì', 'Mã dự án', 'Strategy ID', 'Idea ID', 'Tình trạng', 'Chiến dịch', 'Gửi lúc'])];
}

function cl_mkt(bool $force = false): array
{
    // Phòng Marketing lưu trên web trước (data/marketing.json): đọc bản đó để thấy ngay chiến dịch vừa sửa; chưa có thì đọc Sheets
    if (is_file(__DIR__ . '/marketing.php')) {
        require_once __DIR__ . '/marketing.php';
        $m = mk_load();
        if (!empty($m['snap']['tabs'])) return cl_mkt_pack($m['snap'], (int) $m['at']);
    }
    $c = jload('chienluoc-mkt', []);
    if (!$force && $c && time() - (int) ($c['at'] ?? 0) < 1200 && isset($c['v2'])) return $c;
    try {
        $r = api_call('GET', ['what' => 'mkt'])['mkt'] ?? [];
        $c = cl_mkt_pack($r, time());
        jsave('chienluoc-mkt', $c);
        return $c;
    } catch (Throwable $e) {
        if ($c) { $c['stale'] = $e->getMessage(); return $c; }
        return ['at' => 0, 'products' => [], 'camps' => [], 'reqs' => [], 'stale' => $e->getMessage()];
    }
}

/**
 * Việc giao từ Phòng Chiến lược vào thẳng hàng chờ Việc (app/viec.php): có mã TASK- ngay, hiện ngay ở trang Việc.
 * Mã dự án tạm NEW-xxx: dòng trên web giữ mã tạm để dự án thấy việc của mình; Sheets nhận việc chưa có mã dự án,
 * lúc dự án có mã thật thì cl_task_fix() sửa lại cả hai bên.
 */
function cl_task_now(array $fields, string $by): array
{
    $pj = (string) ($fields['Mã dự án'] ?? '');
    $tmp = (bool) preg_match('/^NEW-\d{3,}$/', $pj);
    if (!$tmp) { $r = qv_add($fields, $by); return ob_find('tasks', 'Mã', $r['code']) ?? ['Mã' => $r['code']] + $fields; }
    unset($fields['Mã dự án']);
    $f = qv_fields($fields);
    if (mb_strlen($f['Công việc'] ?? '') < 4) throw new RuntimeException('Ghi tên việc rõ ràng giúp nha');
    if (($f['Bộ phận'] ?? '') === '' || ($f['Người làm'] ?? '') === '') throw new RuntimeException('Chọn bộ phận và người làm');
    $code = ob_next_task_code();
    $row = array_merge(array_fill_keys(['Chu kỳ', 'Báo cáo kết quả', 'Bằng chứng', 'Cần chị duyệt', 'Loại khách', 'Mã khách', 'Ghi chú', 'Hạn', 'Kết quả cần đạt'], ''), $f,
        ['Mã dự án' => $pj, 'Mã' => $code, 'Loại' => 'Việc giao', 'Trạng thái' => 'Chưa làm', 'Người giao' => $by, 'Cập nhật lúc' => ob_stamp() . ' · ' . $by . ' giao việc']);
    ob_push('viec', ['action' => 'addTask', 'code' => $code, 'fields' => $f, 'by' => $by],
        [['op' => 'add', 'list' => 'tasks', 'key' => 'Mã', 'id' => $code, 'row' => $row]], $by);
    cl_set('ptask', $code, ['pj' => $pj, 'by' => $by]);
    return $row;
}

/** Dự án mới vừa có mã thật: sửa Mã dự án của các việc đã giao lúc còn mã tạm. */
function cl_task_fix(array $map): void
{
    if (!is_file(__DIR__ . '/viec.php')) return;
    require_once __DIR__ . '/viec.php';
    $st = cl_load()['state'] ?? []; $pt = $st['ptask'] ?? []; $map = $map + ($st['nmap'] ?? []);
    foreach ($pt as $code => $x) {
        $real = $map[$x['pj'] ?? ''] ?? null;
        if (!$real) continue;
        try {
            $t = ob_find('tasks', 'Mã', (string) $code);
            if ($t) qv_edit($t, ['Mã dự án' => $real], false, (string) ($x['by'] ?? 'Chị Thương'), true);
            cl_set('ptask', (string) $code, null);
        } catch (Throwable $e) { /* lần gửi sau thử lại */ }
    }
}

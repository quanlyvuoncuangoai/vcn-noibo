<?php
declare(strict_types=1);
// Phòng Chiến lược: đọc dữ liệu thật, lưu thay đổi trên web, gửi Sheets theo đợt. Phải đăng nhập và có quyền 'chienluoc'.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/chienluoc.php';
require_once __DIR__ . '/app/taichinh.php';
require_once __DIR__ . '/app/sanpham.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function cl_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    if (function_exists('refresh_after_reply')) refresh_after_reply();
    exit;
}
$cut = fn($v, int $n) => mb_substr(trim((string) $v), 0, $n);
$date = function ($v) { $v = trim((string) $v); if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m)) return "$m[3]/$m[2]/$m[1]"; return preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $v) ? $v : ''; };
$okCode = fn($v) => (bool) preg_match('/^(\d{4}-[CS]\d{2,3}|NEW-\d{3,})$/', (string) $v);

$u = current_user();
if (!$u) cl_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!can($u, 'chienluoc')) cl_out(['ok' => false, 'error' => 'Bạn chưa có quyền vào Phòng Chiến lược'], 403);
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) cl_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$by = giver_name($u);

try {
    if ($post && !in_array($a, ['set', 'put', 'drop', 'sync', 'khoEnsure', 'khoUp', 'permSave', 'voucherNew', 'plink', 'wfAdd'], true)) cl_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
    switch ($a) {
        case 'data':
            start_session();
            $sd = sheet_data(!empty($_GET['refresh']));
            $d = [];
            foreach (['strategy', 'projects', 'tasks', 'ideas', 'dh', 'people', 'projMoney', 'depts', 'kho', 'projPerms'] as $k) $d[$k] = $sd[$k] ?? null;
            // Khoản dự toán của dự án (Financial OS · KeHoach): chỉ dòng có mã dự án, không kèm tài khoản, sổ thu chi
            $d['plan'] = [];
            foreach (($sd['fin']['plan'] ?? []) as $r) {
                $pj = trim((string) ($r['Mã booking / dự án'] ?? ''));
                if (!preg_match('/^\d{4}-C\d+$/', $pj) || ($r['Tình trạng web'] ?? '') === 'Đã bỏ') continue;
                $d['plan'][] = ['p' => $pj, 'k' => $r['Thu / Chi'] ?? '', 'c' => $r['Danh mục'] ?? '', 't' => $r['Nội dung'] ?? '', 'v' => $r['Ngân sách / dự kiến'] ?? '', 'd' => $r['Ngày dự kiến'] ?? '', 'n' => $r['Cần chuẩn bị'] ?? ''];
            }
            $d['vouchers'] = array_values(array_filter(jload('vouchers', ['list' => []])['list'] ?? [], fn($v) => !empty($v['proj'])));
            // Sản phẩm gắn dự án: dùng chung với Phòng Sản phẩm (plinks: mã sản phẩm → các mã dự án)
            $d['plinks'] = (sp_load()['state']['plinks'] ?? []) ?: new stdClass();
            // Quy trình các phòng: dùng chung data/workflows.json (Phòng Sale, Vận hành… cùng đọc)
            $d['workflows'] = jload('workflows', ['list' => []])['list'] ?? [];
            $s = cl_load();
            cl_out(['ok' => true, 'data' => $d, 'at' => (int) ($sd['_at'] ?? 0), 'stale' => $sd['_stale'] ?? '', 'demo' => !empty($sd['_demo']),
                'store' => ['state' => $s['state'], 'queue' => $s['queue'], 'log' => array_slice($s['log'], 0, 20), 'last' => $s['last']],
                'csrf' => $_SESSION['csrf'] ?? '', 'name' => $u['name'], 'by' => $by, 'chi' => ($u['role'] ?? '') === 'chi']);

        case 'permSave':
            // Nhân sự trong dự án, chiến lược: ghi Strategy OS · Dashboard (bảng Phân quyền), giống trang Định hướng
            $args = ['action' => 'permSave', 'row' => (int) ($b['row'] ?? 0), 'by' => $by];
            foreach (['code' => 20, 'ns' => 10, 'area' => 300, 'allow' => 1000, 'ask' => 1000, 'review' => 12, 'status' => 20] as $k => $n) $args[$k] = $cut($b[$k] ?? '', $n);
            if (!preg_match('/^\d{4}-[CS]\d{2,3}$/', $args['code'])) cl_out(['ok' => false, 'error' => 'Mã dự án không đúng'], 400);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['row' => 99, 'demo' => true];
            cache_stale();
            cl_out(['ok' => true, 'result' => $r]);

        case 'voucherNew':
            // Phiếu thu, phiếu chi lập từ dự án: dùng chung số phiếu, Nhập nhanh với Phòng Tài chính
            if (!can($u, 'taichinh') && !can($u, 'chienluoc')) cl_out(['ok' => false, 'error' => 'Bạn chưa có quyền lập phiếu'], 403);
            if (!ob_on('thuchi')) cl_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            if (!$okCode($b['proj'] ?? '')) cl_out(['ok' => false, 'error' => 'Mã dự án không đúng'], 400);
            cl_out(['ok' => true, 'result' => qf_voucher_new($b, $by)]);

        case 'plink':
            // Gắn, bỏ sản phẩm khỏi dự án: ghi thẳng vào Phòng Sản phẩm (sanpham plinks), 2 phòng thấy cùng một chỗ
            $prod = $cut($b['prod'] ?? '', 40); $pj = (string) ($b['proj'] ?? '');
            if (!preg_match('/^[\w.:-]{1,40}$/u', $prod) || !$okCode($pj)) cl_out(['ok' => false, 'error' => 'Mã sản phẩm hoặc dự án không đúng'], 400);
            $cur = sp_load()['state']['plinks'][$prod]['codes'] ?? [];
            $cur = array_values(array_filter(is_array($cur) ? $cur : [], fn($c) => $c !== $pj));
            if (!empty($b['on'])) $cur[] = $pj;
            sp_write('plinks', $prod, ['codes' => $cur], $by);
            cl_out(['ok' => true, 'codes' => $cur]);

        case 'wfAdd':
            // Quy trình mới: chỉ chị tạo (giống trang Quy trình Phòng Sale), lưu chung data/workflows.json
            if (($u['role'] ?? '') !== 'chi') cl_out(['ok' => false, 'error' => 'Chỉ chị tạo quy trình'], 403);
            $name = $cut($b['name'] ?? '', 120); $dept = $cut($b['dept'] ?? '', 30);
            $steps = [];
            foreach (array_slice(is_array($b['steps'] ?? null) ? $b['steps'] : [], 0, 40) as $st) {
                $t = $cut($st['t'] ?? '', 200); if ($t === '') continue;
                $steps[] = ['t' => $t, 'due' => max(0, min(365, (int) ($st['due'] ?? 0))), 'who' => $cut($st['who'] ?? '', 60)];
            }
            if (mb_strlen($name) < 3 || !$steps) cl_out(['ok' => false, 'error' => 'Ghi tên quy trình và ít nhất 1 bước'], 400);
            $wf = jload('workflows', ['list' => []]); $list = is_array($wf['list'] ?? null) ? $wf['list'] : [];
            if (count($list) >= 150) cl_out(['ok' => false, 'error' => 'Đã đủ 150 quy trình'], 400);
            $n = 1; foreach ($list as $w) if (preg_match('/^WF-(\d+)$/', (string) ($w['id'] ?? ''), $m)) $n = max($n, (int) $m[1] + 1);
            $item = ['id' => 'WF-' . $n, 'name' => $name, 'mode' => 'tasks', 'dept' => $dept, 'steps' => $steps];
            $list[] = $item;
            jsave('workflows', ['list' => $list, 'at' => ob_now()->format('Y-m-d H:i'), 'by' => $by]);
            try { wf_sync_push($list, $by); } catch (Throwable $e) { /* Operation OS nhận ở lần lưu sau */ }
            cl_out(['ok' => true, 'wf' => $item]);

        case 'mkt':
            cl_out(['ok' => true, 'mkt' => cfg('api_url') ? cl_mkt(!empty($_GET['refresh'])) : ['products' => [], 'camps' => [], 'reqs' => []]]);

        case 'set':
            $col = (string) ($b['col'] ?? ''); $id = (string) ($b['id'] ?? '');
            if (!in_array($col, CL_COLS, true) || !preg_match('/^[\w.:-]{1,80}$/u', $id)) cl_out(['ok' => false, 'error' => 'Dữ liệu không hợp lệ'], 400);
            $data = $b['data'] ?? null;
            if ($data !== null && strlen((string) json_encode($data, JSON_UNESCAPED_UNICODE)) > ($col === 'covers' ? 400000 : 40000)) cl_out(['ok' => false, 'error' => 'Nội dung quá lớn, ảnh chị chọn ảnh nhỏ hơn'], 400);
            if ($col === 'covers' && $data !== null && !preg_match('#^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$#', (string) ($data['src'] ?? ''))) cl_out(['ok' => false, 'error' => 'Ảnh không hợp lệ'], 400);
            cl_set($col, $id, $data);
            cl_out(['ok' => true]);

        case 'put':
            $type = (string) ($b['type'] ?? ''); $in = is_array($b['body'] ?? null) ? $b['body'] : [];
            $body = [];
            switch ($type) {
                case 'stratEdit':
                    if (!preg_match('/^\d{4}-S\d{2,3}$/', (string) ($in['code'] ?? ''))) cl_out(['ok' => false, 'error' => 'Mã chiến lược không đúng'], 400);
                    $body['code'] = $in['code'];
                    foreach (['name', 'goal', 'kpi', 'target', 'actual', 'owner', 'status', 'quarters', 'aud', 'insight', 'msg', 'kw', 'cta'] as $k) if (isset($in[$k])) $body[$k] = $cut($in[$k], 3000);
                    break;
                case 'stratDel':
                    if (($u['role'] ?? '') !== 'chi') cl_out(['ok' => false, 'error' => 'Chỉ chị xoá được chiến lược'], 403);
                    cl_strat_del((string) ($in['code'] ?? ''), $cut($in['name'] ?? '', 280), $by);
                    cl_out(['ok' => true, 'deleted' => (string) ($in['code'] ?? '')]);
                case 'projDel':
                    if (($u['role'] ?? '') !== 'chi') cl_out(['ok' => false, 'error' => 'Chỉ chị xoá được dự án'], 403);
                    cl_proj_del((string) ($in['code'] ?? ''), $cut($in['name'] ?? '', 200), $by);
                    cl_out(['ok' => true, 'deleted' => (string) ($in['code'] ?? '')]);
                case 'projEdit':
                    if (!$okCode($in['code'] ?? '') || str_contains((string) $in['code'], '-S')) cl_out(['ok' => false, 'error' => 'Mã dự án không đúng'], 400);
                    if (!cl_proj_edit_ok($u, $in)) cl_out(['ok' => false, 'error' => 'Chỉ chị sửa được dự án'], 403);
                    $body['code'] = $in['code'];
                    foreach (['name', 'out', 'kpi', 'target', 'actual', 'owner', 'status', 'strategy', 'aud', 'insight', 'msg', 'kw', 'cta'] as $k) if (isset($in[$k])) $body[$k] = $cut($in[$k], 3000);
                    foreach (['start', 'end'] as $k) if (isset($in[$k])) $body[$k] = $date($in[$k]);
                    if (isset($body['strategy']) && !preg_match('/^\d{4}-S\d{2,3}$/', $body['strategy'])) unset($body['strategy']);
                    if (isset($in['depts'])) $body['depts'] = cl_rooms($in['depts']);
                    // Không sửa ngân sách, duyệt ở đây: ngân sách đi qua đề xuất, chị duyệt trong Strategy OS
                    break;
                case 'stratAdd':
                    if (!preg_match('/^20\d\d$/', (string) ($in['year'] ?? ''))) cl_out(['ok' => false, 'error' => 'Chọn năm cho chiến lược'], 400);
                    if (mb_strlen(trim((string) ($in['name'] ?? ''))) < 3) cl_out(['ok' => false, 'error' => 'Ghi tên chiến lược giúp chị'], 400);
                    $body = ['year' => (string) $in['year'], 'name' => $cut($in['name'], 300), 'goal' => $cut($in['goal'] ?? '', 3000), 'target' => $cut($in['target'] ?? '', 1000),
                        'owner' => $cut($in['owner'] ?? '', 120), 'quarters' => $cut($in['quarters'] ?? '', 3000)];
                    break;
                case 'projAdd':
                    $sid = (string) ($in['strategy'] ?? ''); $year = substr($sid, 0, 4);
                    if (preg_match('/^NEW-\d{3,}$/', $sid)) { foreach (cl_load()['queue'] as $q) if ($q['id'] === $sid && $q['type'] === 'stratAdd') $year = $q['body']['year']; }
                    elseif (!preg_match('/^\d{4}-S\d{2,3}$/', $sid)) cl_out(['ok' => false, 'error' => 'Chọn chiến lược cho dự án'], 400);
                    if (!preg_match('/^20\d\d$/', $year)) cl_out(['ok' => false, 'error' => 'Chiến lược mới chưa có năm'], 400);
                    if (mb_strlen(trim((string) ($in['name'] ?? ''))) < 3) cl_out(['ok' => false, 'error' => 'Ghi tên dự án giúp chị'], 400);
                    $body = ['year' => $year, 'strategy' => $in['strategy'], 'name' => $cut($in['name'], 300), 'out' => $cut($in['out'] ?? '', 3000),
                        'kpi' => $cut($in['kpi'] ?? '', 1000), 'target' => $cut($in['target'] ?? '', 1000), 'owner' => $cut($in['owner'] ?? '', 120),
                        'start' => $date($in['start'] ?? ''), 'end' => $date($in['end'] ?? ''), 'depts' => cl_rooms($in['depts'] ?? '')];
                    break;
                case 'addTask':
                    $f = is_array($in['fields'] ?? null) ? $in['fields'] : [];
                    $fields = ['Bộ phận' => $cut($f['Bộ phận'] ?? '', 40), 'Công việc' => $cut($f['Công việc'] ?? '', 300), 'Người làm' => $cut($f['Người làm'] ?? '', 120),
                        'Kết quả cần đạt' => $cut($f['Kết quả cần đạt'] ?? '', 1000), 'Hạn' => $date($f['Hạn'] ?? ''), 'Ghi chú' => $cut($f['Ghi chú'] ?? '', 1000)];
                    if (!empty($f['Mã dự án']) && $okCode($f['Mã dự án'])) $fields['Mã dự án'] = $f['Mã dự án'];
                    if (mb_strlen($fields['Công việc']) < 4) cl_out(['ok' => false, 'error' => 'Ghi tên việc rõ hơn giúp chị'], 400);
                    if (!$fields['Bộ phận'] || !$fields['Người làm']) cl_out(['ok' => false, 'error' => 'Chọn bộ phận và người làm'], 400);
                    $body = ['fields' => array_filter($fields, fn($v) => $v !== '')];
                    break;
                case 'idea':
                    if (mb_strlen(trim((string) ($in['text'] ?? ''))) < 4) cl_out(['ok' => false, 'error' => 'Ghi ý tưởng rõ hơn giúp chị'], 400);
                    $body = ['kind' => in_array($in['kind'] ?? '', ['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'], true) ? $in['kind'] : 'Ý tưởng',
                        'text' => $cut($in['text'], 1000), 'why' => $cut($in['why'] ?? '', 1000), 'link' => $cut($in['link'] ?? '', 200)];
                    break;
                case 'ideaUpdate':
                    if (!preg_match('/^Y-\d{6}-\d{6}$/', (string) ($in['code'] ?? ''))) cl_out(['ok' => false, 'error' => 'Mã ý tưởng không đúng'], 400);
                    $body = ['code' => $in['code']];
                    if (isset($in['status'])) { if (!in_array($in['status'], ['Mới', 'Đang cân nhắc', 'Thử nghiệm', 'Đưa vào chiến lược', 'Đã chốt', 'Bỏ'], true)) cl_out(['ok' => false, 'error' => 'Trạng thái không hợp lệ'], 400); $body['status'] = $in['status']; }
                    if (isset($in['next'])) $body['next'] = $cut($in['next'], 500);
                    break;
                case 'mktReq':
                    $need = $cut($in['need'] ?? '', 1000);
                    if (mb_strlen($need) < 4) cl_out(['ok' => false, 'error' => 'Ghi rõ cần Marketing làm gì'], 400);
                    $code = 'YC-MK-CL' . date('ymdHis');
                    $body = ['Mã' => $code, 'Phòng gửi' => 'Chiến lược', 'Người gửi' => $by, 'Cần Marketing làm gì' => $need, 'Bối cảnh' => $cut($in['ctx'] ?? '', 1000),
                        'Mã dự án' => $okCode($in['proj'] ?? '') ? $in['proj'] : '', 'Strategy ID' => preg_match('/^\d{4}-S\d{2,3}$/', (string) ($in['strat'] ?? '')) ? $in['strat'] : '',
                        'Sản phẩm' => $cut($in['prods'] ?? '', 300), 'Cần trước' => $date($in['due'] ?? ''), 'Tình trạng' => 'Mới', 'Gửi lúc' => cl_now(),
                        'Nguồn' => 'Phòng Chiến lược', 'Idea ID' => preg_match('/^Y-\d{6}-\d{6}$/', (string) ($in['idea'] ?? '')) ? $in['idea'] : '', 'Ưu tiên' => $cut($in['prio'] ?? '', 20)];
                    break;
                default:
                    cl_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
            }
            if ($type === 'mktReq' && is_file(__DIR__ . '/app/marketing.php')) {
                // Đưa thẳng vào hàng chờ của Phòng Marketing: Phòng Marketing thấy ngay, Marketing OS nhận ở đợt gửi của phòng đó
                require_once __DIR__ . '/app/marketing.php';
                mk_put([['tab' => 'Yêu cầu các phòng', 'id' => $body['Mã'], 'cols' => $body]]);
                cl_set('mkreq', $body['Mã'], $body);
                cl_out(['ok' => true, 'item' => null, 'mkreq' => $body]);
            }
            // Việc giao từ chiến lược, dự án: lưu thẳng vào Việc trên web (nhân viên thấy ngay ở trang Việc, Hôm nay),
            // không chờ đợt gửi Sheets (lỗi chạy thử 19/12). Dự án mới chưa có mã thật: việc ghi mã tạm, có mã thật thì tự sửa.
            if ($type === 'addTask' && is_file(__DIR__ . '/app/viec.php') && ob_on('viec')) {
                require_once __DIR__ . '/app/viec.php';
                cl_out(['ok' => true, 'item' => null, 'task' => cl_task_now($body['fields'], giver_name($u))]);
            }
            cl_out(['ok' => true, 'item' => cl_put($type, $body, $by)]);

        case 'khoEnsure':
            // Tạo thư mục Drive còn thiếu cho chiến lược, dự án (Apps Script làm, mỗi lần tối đa 15 thư mục)
            if (($u['role'] ?? '') !== 'chi') cl_out(['ok' => false, 'error' => 'Chỉ chị bấm tạo thư mục'], 403);
            if (!cfg('api_url')) cl_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            @set_time_limit(120);
            $r = api_call('POST', [], ['action' => 'khoEnsure']);
            cache_stale();
            cl_out(['ok' => true, 'result' => $r]);

        case 'khoUp':
            // Ảnh, file, thư mục vào kho tư liệu trên Drive (thư mục riêng của chiến lược, dự án). Ghi lại trong danh sách kho trên web.
            if (!cfg('api_url')) cl_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $code = (string) ($b['code'] ?? '');
            if (!preg_match('/^\d{4}-[CS]\d{2,3}$/', $code)) cl_out(['ok' => false, 'error' => 'Mã chiến lược, dự án không đúng'], 400);
            $args = ['action' => 'khoUp', 'code' => $code, 'sub' => $cut($b['sub'] ?? '', 60), 'by' => $by];
            if (!empty($b['folder'])) $args['folder'] = $cut($b['folder'], 100);
            else {
                $f = (array) ($b['file'] ?? []);
                $data = (string) ($f['data'] ?? '');
                if ($data === '' || !preg_match('/^[A-Za-z0-9+\/=]+$/', $data)) cl_out(['ok' => false, 'error' => 'File không đọc được'], 400);
                if (strlen($data) > 14 * 1024 * 1024) cl_out(['ok' => false, 'error' => 'File quá 10MB, chị chọn file nhỏ hơn'], 400);
                $args['file'] = ['name' => $cut($f['name'] ?? 'file', 120), 'mime' => $cut($f['mime'] ?? '', 100), 'data' => $data];
            }
            @set_time_limit(120);
            $r = api_call('POST', [], $args);
            if (empty($r['url'])) cl_out(['ok' => false, 'error' => 'Drive chưa trả link'], 502);
            $cur = cl_load()['state']['kho'][$code] ?? ['links' => []];
            $cur['links'] = array_slice(array_merge((array) ($cur['links'] ?? []), [['n' => (string) $r['name'], 'u' => (string) $r['url'], 'k' => (string) ($r['kind'] ?? 'File'), 'sub' => (string) ($r['sub'] ?? ''), 'at' => date('d/m/Y'), 'by' => $by]]), -200);
            cl_set('kho', $code, $cur);
            cl_out(['ok' => true, 'result' => $r, 'kho' => $cur]);

        case 'drop':
            cl_drop((string) ($b['id'] ?? ''));
            cl_out(['ok' => true]);

        case 'sync':
            if (($u['role'] ?? '') !== 'chi') cl_out(['ok' => false, 'error' => 'Chỉ chị bấm gửi ngay'], 403);
            $r = cl_sync($by);
            $s = cl_load();
            cl_out(['ok' => true, 'result' => $r, 'queue' => $s['queue'], 'log' => array_slice($s['log'], 0, 20)]);
    }
    cl_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
} catch (Throwable $e) {
    cl_out(['ok' => false, 'error' => $e->getMessage()], 500);
}

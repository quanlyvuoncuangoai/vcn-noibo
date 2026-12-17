<?php
declare(strict_types=1);
require __DIR__ . '/app/lib.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out($data, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    if (function_exists('refresh_after_reply')) refresh_after_reply();
    exit;
}

$action = $_GET['a'] ?? '';

/** Tối đa 5 file, mỗi file 10MB, chỉ ảnh, PDF, Word, Excel. */
function clean_files($files): array
{
    if (!is_array($files)) return [];
    $ok = '/^(image\/(jpeg|png|webp|gif|heic)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.[a-z.]+|application\/msword|application\/vnd\.ms-excel)$/';
    $out = [];
    foreach (array_slice($files, 0, 5) as $f) {
        $mime = (string) ($f['mime'] ?? '');
        $data = (string) ($f['data'] ?? '');
        if (!preg_match($ok, $mime)) throw new RuntimeException('Loại file chưa hỗ trợ: ' . ($f['name'] ?? ''));
        if (strlen($data) > 14 * 1024 * 1024) throw new RuntimeException('File quá 10MB: ' . ($f['name'] ?? ''));
        $out[] = ['name' => mb_substr(basename((string) ($f['name'] ?? 'file')), 0, 80), 'mime' => $mime, 'data' => $data];
    }
    return $out;
}
$body = json_decode((string) file_get_contents('php://input'), true) ?: [];

try {
    if ($action === 'login') {
        [$ok, $msg] = login((string) ($body['phone'] ?? ''), (string) ($body['pin'] ?? ''));
        out($ok ? ['ok' => true] : ['ok' => false, 'error' => $msg], $ok ? 200 : 401);
    }

    // Lần đầu: chưa có ai. Chị dán link Apps Script + khoá (đúng khoá mới qua được, nên người lạ không chiếm được),
    // hoặc mã cài đặt nếu có config.php.
    if ($action === 'setup') {
        if (users()) out(['ok' => false, 'error' => 'Đã cài đặt rồi'], 403);
        $code = (string) cfg('setup_code', '');
        $url = trim((string) ($body['url'] ?? ''));
        $key = trim((string) ($body['key'] ?? ''));
        if ($url !== '' || $key !== '') {
            if (!conn_ok($url, $key)) out(['ok' => false, 'error' => 'Link hoặc khoá chưa đúng. Kiểm lại link kết thúc bằng /exec và khoá vừa chép.'], 403);
            save_conn($url, $key);
        } elseif ($code === '' || !hash_equals($code, (string) ($body['code'] ?? ''))) {
            out(['ok' => false, 'error' => 'Cần link Apps Script và khoá'], 403);
        }
        if (!preg_match('/^\d{4,8}$/', (string) ($body['pin'] ?? ''))) out(['ok' => false, 'error' => 'PIN 4 đến 8 số'], 400);
        save_user((string) $body['phone'], (string) $body['name'], 'chi', (string) $body['pin'], true);
        login((string) $body['phone'], (string) $body['pin']);
        out(['ok' => true]);
    }

    $u = current_user();
    if (!$u) out(['ok' => false, 'error' => 'Cần đăng nhập', 'needSetup' => !users()], 401);

    if ($_SERVER['REQUEST_METHOD'] === 'POST' && !csrf_ok()) out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);

    // Chống ghi 2 lần: cùng một nội dung gửi lại trong 2 phút (bấm 2 lần, mạng chậm) chỉ ghi 1 lần.
    $rid = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action !== 'userSave') {
        $rid = sha1($action . '|' . json_encode($body, JSON_UNESCAPED_UNICODE));
        $_SESSION['rids'] = array_filter($_SESSION['rids'] ?? [], fn($t) => $t > time() - 120);
        if (isset($_SESSION['rids'][$rid])) out(['ok' => true, 'result' => ['dup' => true]]);
        $_SESSION['rids'][$rid] = time();
    }

    switch ($action) {
        case 'me':
            out(['ok' => true, 'user' => ['name' => $u['name'], 'role' => $u['role'], 'roleName' => ROLES[$u['role']], 'perms' => perms_of($u), 'depts' => ROLE_DEPTS[$u['role']] ?? []], 'csrf' => $_SESSION['csrf']]);

        case 'data':
            $force = !empty($_GET['refresh']);
            out(['ok' => true, 'data' => data_for($u, sheet_data($force))]);

        case 'task':
            if (!can($u, 'viec')) out(['ok' => false, 'error' => 'Bạn chưa có quyền cập nhật việc'], 403);
            if (!empty($body['files']) && !can($u, 'dinh_kem')) out(['ok' => false, 'error' => 'Bạn chưa có quyền đính kèm file'], 403);
            if (($body['status'] ?? '') === 'Đã hủy') {
                $t = null;
                foreach ((sheet_data(false)['tasks'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $t = $x; break; }
                if (!$t || !can_edit_task($u, $t)) out(['ok' => false, 'error' => 'Chỉ người giao việc mới hủy được việc này'], 403);
            }
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'updateTask', 'row' => (int) $body['row'], 'code' => (string) $body['code'],
                    'status' => (string) $body['status'], 'report' => $body['report'] ?? null, 'by' => $u['name'],
                    'files' => clean_files($body['files'] ?? []),
                    'checks' => is_array($body['checks'] ?? null) ? array_map(fn($x) => !empty($x), array_slice($body['checks'], 0, 40)) : null,
                    'depts' => can($u, 'viec_sua_khac') ? [] : (ROLE_DEPTS[$u['role']] ?? ['—'])])
                : ['code' => $body['code'], 'status' => $body['status'], 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'taskAdd':
        case 'taskEdit':
            if (!can($u, 'giao_viec')) out(['ok' => false, 'error' => 'Bạn chưa có quyền giao việc'], 403);
            $in = is_array($body['fields'] ?? null) ? $body['fields'] : [];
            $fields = [];
            foreach (['Bộ phận' => 40, 'Công việc' => 300, 'Kết quả cần đạt' => 1000, 'Người làm' => 120, 'Hạn' => 10, 'Ghi chú' => 3000, 'Mã dự án' => 12] as $k => $n)
                if (isset($in[$k])) $fields[$k] = mb_substr(trim((string) $in[$k]), 0, $n);
            $mine = ROLE_DEPTS[$u['role']] ?? [];
            if (isset($fields['Bộ phận']) && $mine && !in_array($fields['Bộ phận'], $mine, true))
                out(['ok' => false, 'error' => 'Bạn chỉ giao việc cho bộ phận ' . implode(', ', $mine)], 403);
            if ($action === 'taskEdit') {
                $t = null;
                foreach ((sheet_data(false)['tasks'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $t = $x; break; }
                if (!$t) out(['ok' => false, 'error' => 'Không tìm thấy việc, tải lại trang'], 404);
                if (!can_edit_task($u, $t)) out(['ok' => false, 'error' => 'Việc này do ' . (($t['Người giao'] ?? '') ?: 'chị') . ' giao, chỉ người giao mới sửa được'], 403);
            }
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => $action === 'taskAdd' ? 'addTask' : 'editTask', 'row' => (int) ($body['row'] ?? 0),
                    'code' => (string) ($body['code'] ?? ''), 'fields' => $fields, 'cancel' => !empty($body['cancel']),
                    'by' => giver_name($u), 'all' => $u['role'] === 'chi'])
                : ['code' => $body['code'] ?? 'TASK-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'area':
            if (!can($u, 'vuon_sua')) out(['ok' => false, 'error' => 'Chỉ chị và người được cấp quyền mới sửa khu vườn'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'area', 'row' => (int) ($body['row'] ?? 0), 'op' => (string) ($body['op'] ?? ''),
                    'status' => (string) ($body['status'] ?? ''), 'pri' => (string) ($body['pri'] ?? ''),
                    'problem' => mb_substr((string) ($body['problem'] ?? ''), 0, 500), 'note' => mb_substr((string) ($body['note'] ?? ''), 0, 500),
                    'issue' => !empty($body['issue']), 'by' => giver_name($u)])
                : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'taskDecide':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị duyệt việc này'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'taskDecide', 'row' => (int) ($body['row'] ?? 0), 'code' => (string) ($body['code'] ?? ''),
                    'ok' => !empty($body['ok']), 'who' => mb_substr(trim((string) ($body['who'] ?? '')), 0, 120),
                    'due' => (string) ($body['due'] ?? ''), 'note' => mb_substr((string) ($body['note'] ?? ''), 0, 500), 'by' => giver_name($u)])
                : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'care':
            if (!can($u, 'cham_khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền sửa khách cần chăm'], 403);
            $args = ['action' => 'care', 'row' => (int) ($body['row'] ?? 0), 'id' => (string) ($body['id'] ?? ''), 'by' => $u['name']];
            foreach (['status' => 40, 'next' => 10, 'note' => 500] as $k => $n) if (isset($body[$k])) $args[$k] = mb_substr(trim((string) $body[$k]), 0, $n);
            if (isset($body['phone']) && can($u, 'lien_he')) $args['phone'] = mb_substr(trim((string) $body['phone']), 0, 40);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        // Quét QR vé (vuoncuangoai.com/quay/?b=VCN-xxxx-xxxx) hoặc gõ mã / SĐT: trả đơn khách lẻ từ Sales OS · Đặt vé Web.
        // Chỉ đọc. Không thấy trong bản đệm thì hỏi Google một lần cho đơn vừa đặt.
        case 'don':
            if (!can($u, 'quet_don')) out(['ok' => false, 'error' => 'Bạn chưa có quyền quét đơn'], 403);
            $q = trim((string) ($_GET['q'] ?? ''));
            $code = preg_match('/VCN-[A-Z0-9]{2,8}-[A-Z0-9]{2,8}/i', $q, $m) ? strtoupper($m[0]) : '';
            $digits = preg_replace('/\D/', '', $q);
            if ($code === '' && strlen($digits) < 9) out(['ok' => false, 'error' => 'Mã chưa đúng. Mã vé có dạng VCN-2612-AB12, hoặc gõ số điện thoại của khách.'], 400);
            $find = function (array $rows) use ($code, $digits): array {
                return array_values(array_filter($rows, function ($r) use ($code, $digits) {
                    if ($code !== '') return strtoupper(trim((string) ($r['Mã đặt chỗ'] ?? ''))) === $code;
                    return substr(preg_replace('/\D/', '', (string) ($r['SĐT'] ?? '')), -9) === substr($digits, -9);
                }));
            };
            $hits = $find(sheet_data(false)['walkins'] ?? []);
            $fresh = false;
            if (!$hits && cfg('api_url')) {
                try { $hits = $find(api_call('GET', ['what' => 'walkins'])['walkins'] ?? []); $fresh = true; }
                catch (Throwable $e) { /* giữ kết quả rỗng */ }
            }
            $hide = array_merge(can($u, 'lien_he') ? [] : ['SĐT'], can($u, 'tien_khach') ? [] : ['Tổng', 'Cọc', 'Đã trả', 'Còn lại']);
            $shown = array_map(function ($r) use ($hide) { foreach ($hide as $c) if (isset($r[$c])) $r[$c] = ''; return $r; }, $hits);
            usort($shown, fn($a, $b) => strcmp((string) ($b['Ngày đến'] ?? ''), (string) ($a['Ngày đến'] ?? '')));
            out(['ok' => true, 'code' => $code, 'rows' => array_slice($shown, 0, 10), 'fresh' => $fresh]);

        case 'lead':
            if (!can($u, 'them_khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền thêm khách'], 403);
            $args = ['action' => 'lead', 'by' => giver_name($u)];
            foreach (['name' => 150, 'phone' => 40, 'segment' => 60, 'city' => 60, 'need' => 300, 'owner' => 60, 'next' => 300, 'source' => 80, 'note' => 500] as $k => $n)
                $args[$k] = mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'OPP-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'idea':
        case 'ideaUpdate':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị vào Phòng Chiến lược'], 403);
            $args = ['action' => $action, 'by' => giver_name($u), 'row' => (int) ($body['row'] ?? 0), 'code' => (string) ($body['code'] ?? '')];
            foreach (['kind' => 30, 'text' => 1000, 'why' => 1000, 'link' => 200, 'next' => 500, 'status' => 40] as $k => $n)
                if (isset($body[$k])) $args[$k] = mb_substr(trim((string) $body[$k]), 0, $n);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'Y-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'stratEdit':
        case 'projEdit':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị sửa được chiến lược và dự án'], 403);
            $args = ['action' => $action, 'by' => giver_name($u), 'row' => (int) ($body['row'] ?? 0), 'code' => (string) ($body['code'] ?? '')];
            $keys = $action === 'stratEdit' ? ['name', 'goal', 'target', 'actual', 'owner', 'status', 'quarters'] : ['out', 'owner', 'start', 'end', 'budget', 'status', 'approve', 'actual'];
            foreach ($keys as $k) if (isset($body[$k])) $args[$k] = mb_substr(trim((string) $body[$k]), 0, 3000);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'permSave':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị phân quyền dự án'], 403);
            $args = ['action' => 'permSave', 'row' => (int) ($body['row'] ?? 0), 'by' => giver_name($u)];
            foreach (['code' => 20, 'ns' => 10, 'area' => 300, 'allow' => 1000, 'ask' => 1000, 'review' => 12, 'status' => 20] as $k => $n)
                $args[$k] = mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'stratAdd':
        case 'projAdd':
            if (!can($u, 'dh_tao') && !can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Bạn chưa có quyền tạo chiến lược, dự án'], 403);
            $args = ['action' => $action, 'by' => giver_name($u)];
            foreach (['year' => 4, 'strategy' => 12, 'name' => 300, 'goal' => 3000, 'target' => 3000, 'quarters' => 3000, 'out' => 3000,
                'start' => 10, 'end' => 10, 'budget' => 20, 'owner' => 120] as $k => $n)
                if (isset($body[$k])) $args[$k] = mb_substr(trim((string) $body[$k]), 0, $n);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => ($action === 'stratAdd' ? '2027-S99' : '2027-C99'), 'row' => 99, 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'dhSave':
            if (!can($u, 'chienluoc') && !can($u, 'dh_tao')) out(['ok' => false, 'error' => 'Chỉ chị sửa được trang Định hướng'], 403);
            $rows = [];
            foreach (array_slice((array) ($body['rows'] ?? []), 0, 8) as $r)
                $rows[] = array_map(fn($v) => mb_substr(trim((string) $v), 0, 500), array_intersect_key((array) $r, array_flip(['Tên', 'Mục tiêu', 'Đơn vị', 'Thực tế', 'Mốc', 'Mã dự án', 'Lọc', 'Ghi chú'])));
            $r = cfg('api_url') ? api_call('POST', [], ['action' => 'dhSave', 'kind' => (string) ($body['kind'] ?? ''), 'rows' => $rows]) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'leave':
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'leave', 'from' => (string) ($body['from'] ?? ''), 'to' => (string) ($body['to'] ?? ''),
                    'half' => (string) ($body['half'] ?? ''), 'reason' => mb_substr((string) ($body['reason'] ?? ''), 0, 500), 'by' => $u['name']])
                : ['code' => 'NGHI-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'leaveDecide':
            $st = (string) ($body['status'] ?? '');
            $l = null;
            foreach ((sheet_data(false)['leaves'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $l = $x; break; }
            if (!$l) out(['ok' => false, 'error' => 'Không tìm thấy đơn nghỉ, tải lại trang'], 404);
            $own = ($l['Người nghỉ'] ?? '') === $u['name'] && ($l['Trạng thái'] ?? '') === 'Chờ duyệt' && $st === 'Đã hủy';
            if ($u['role'] !== 'chi' && !$own) out(['ok' => false, 'error' => 'Chỉ chị duyệt đơn nghỉ'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'leaveDecide', 'row' => (int) ($l['_row'] ?? 0), 'code' => (string) $l['Mã'], 'status' => $st,
                    'note' => mb_substr((string) ($body['note'] ?? ''), 0, 300), 'by' => giver_name($u)])
                : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'quick':
            if (!can($u, 'thuchi')) out(['ok' => false, 'error' => 'Bạn chưa có quyền nhập thu chi'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'quickEntry', 'type' => (string) $body['type'], 'amount' => (string) $body['amount'],
                    'content' => (string) $body['content'], 'project' => (string) ($body['project'] ?? ''),
                    'method' => (string) ($body['method'] ?? ''), 'date' => (string) ($body['date'] ?? ''), 'by' => $u['name']])
                : ['code' => 'NN-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'feedback':
            if (!can($u, 'gopy')) out(['ok' => false, 'error' => 'Bạn chưa có quyền gửi góp ý'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'feedback', 'system' => (string) ($body['system'] ?? ''), 'kind' => (string) ($body['kind'] ?? ''),
                    'level' => (string) ($body['level'] ?? ''), 'content' => (string) ($body['content'] ?? ''), 'by' => $u['name'], 'role' => ROLES[$u['role']],
                    'files' => clean_files($body['files'] ?? [])])
                : ['code' => 'GY-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'fbUpdate':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị xử lý và chấm thưởng góp ý'], 403);
            $args = ['action' => 'fbUpdate', 'row' => (int) ($body['row'] ?? 0), 'by' => giver_name($u),
                'code' => mb_substr(trim((string) ($body['code'] ?? '')), 0, 30),
                'status' => mb_substr(trim((string) ($body['status'] ?? '')), 0, 20),
                'reply' => mb_substr(trim((string) ($body['reply'] ?? '')), 0, 2000)];
            if (isset($body['reward']) && $body['reward'] !== '') $args['reward'] = (int) $body['reward'];
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'request':
            if (!can($u, 'denghi')) out(['ok' => false, 'error' => 'Bạn chưa có quyền tạo phiếu'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'request', 'type' => (string) ($body['type'] ?? ''), 'amount' => (string) ($body['amount'] ?? ''),
                    'content' => (string) ($body['content'] ?? ''), 'due' => (string) ($body['due'] ?? ''), 'ref' => (string) ($body['ref'] ?? ''),
                    'project' => (string) ($body['project'] ?? ''), 'original' => (string) ($body['original'] ?? ''), 'by' => $u['name'],
                    'files' => clean_files($body['files'] ?? [])])
                : ['code' => 'YC-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'decide':
        case 'paid':
            if (!can($u, $action === 'paid' ? 'thanhtoan' : 'duyetchi')) out(['ok' => false, 'error' => 'Bạn chưa có quyền làm việc này'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => $action, 'code' => (string) ($body['code'] ?? ''), 'decision' => (string) ($body['decision'] ?? ''),
                    'method' => (string) ($body['method'] ?? ''), 'by' => $u['name']])
                : ['code' => $body['code'] ?? '', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'incident':
            if (!can($u, 'suco')) out(['ok' => false, 'error' => 'Bạn chưa có quyền ghi sự cố'], 403);
            $f = fn($k, $n = 300) => mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'incident', 'kind' => $f('kind', 40), 'group' => $f('group', 40), 'source' => $f('source', 40),
                    'area' => $f('area', 40), 'areaName' => $f('areaName', 120), 'booking' => $f('booking', 40), 'content' => $f('content', 3000),
                    'level' => $f('level', 10), 'done' => $f('done', 1000), 'by' => $u['name'], 'role' => ROLES[$u['role']],
                    'files' => can($u, 'dinh_kem') ? clean_files($body['files'] ?? []) : []])
                : ['code' => 'SC-DEMO', 'sent' => [], 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'incidentUpdate':
            if (!can($u, 'suco_xuly')) out(['ok' => false, 'error' => 'Bạn chưa có quyền cập nhật sự cố'], 403);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'incidentUpdate', 'code' => (string) ($body['code'] ?? ''), 'status' => (string) ($body['status'] ?? ''),
                    'result' => mb_substr((string) ($body['result'] ?? ''), 0, 1000), 'by' => $u['name'],
                    'files' => can($u, 'dinh_kem') ? clean_files($body['files'] ?? []) : []])
                : ['code' => $body['code'] ?? '', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'conn':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị mới đổi kết nối Google'], 403);
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => true, 'connected' => (bool) cfg('api_url'), 'demo' => !cfg('api_url')]);
            $url = trim((string) ($body['url'] ?? ''));
            $key = trim((string) ($body['key'] ?? ''));
            if (!conn_ok($url, $key)) out(['ok' => false, 'error' => 'Link hoặc khoá chưa đúng'], 400);
            save_conn($url, $key);
            out(['ok' => true]);

        case 'logout':
            logout();
            out(['ok' => true]);

        case 'users':
            if (!can($u, 'quantri')) out(['ok' => false, 'error' => 'Bạn chưa có quyền quản trị'], 403);
            $list = [];
            foreach (users() as $p => $x) $list[] = ['phone' => $p, 'name' => $x['name'], 'role' => $x['role'], 'active' => !empty($x['active']), 'perms' => perms_of($x)];
            out(['ok' => true, 'users' => $list, 'roles' => ROLES, 'perms' => PERMS, 'rolePerms' => ROLE_PERMS]);

        case 'saveUser':
            if (!can($u, 'quantri')) out(['ok' => false, 'error' => 'Bạn chưa có quyền quản trị'], 403);
            if (($body['role'] ?? '') === 'chi' && $u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị mới cấp vai trò quản trị'], 403);
            if (norm_phone((string) $body['phone']) === $u['phone'] && (($body['role'] ?? '') !== 'chi' || empty($body['active']))) {
                out(['ok' => false, 'error' => 'Không tự khoá hoặc hạ quyền tài khoản của chị'], 400);
            }
            save_user((string) $body['phone'], (string) $body['name'], (string) $body['role'], $body['pin'] ?? null, !empty($body['active']),
                isset($body['perms']) && is_array($body['perms']) ? array_map('strval', $body['perms']) : null);
            out(['ok' => true]);

        case 'deleteUser':
            if (!can($u, 'quantri')) out(['ok' => false, 'error' => 'Bạn chưa có quyền quản trị'], 403);
            $ph = norm_phone((string) ($body['phone'] ?? ''));
            if ($ph === $u['phone']) out(['ok' => false, 'error' => 'Không tự xóa tài khoản của mình'], 400);
            $all = users();
            if (!isset($all[$ph])) out(['ok' => false, 'error' => 'Không tìm thấy người này, tải lại trang'], 404);
            if (($all[$ph]['role'] ?? '') === 'chi' && $u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị mới xóa được tài khoản quản trị'], 403);
            // Giữ bản sao người đã xóa để khôi phục khi cần (không lưu mã PIN)
            $bin = jload('users_deleted', []);
            $x = $all[$ph]; unset($x['pin']);
            $bin[] = ['phone' => $ph, 'user' => $x, 'at' => date('c'), 'by' => $u['name']];
            jsave('users_deleted', array_slice($bin, -200));
            unset($all[$ph]);
            jsave('users', $all);
            out(['ok' => true]);
    }
    out(['ok' => false, 'error' => 'Không rõ yêu cầu'], 404);
} catch (Throwable $e) {
    if (!empty($rid)) unset($_SESSION['rids'][$rid]); // ghi lỗi thì cho gửi lại
    out(['ok' => false, 'error' => $e->getMessage()], 500);
}

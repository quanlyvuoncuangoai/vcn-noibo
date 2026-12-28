<?php
declare(strict_types=1);
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/viec.php';
require __DIR__ . '/app/sale.php';
require __DIR__ . '/app/phong-khac.php';
require __DIR__ . '/app/suathuchi.php';
require __DIR__ . '/app/xin-doi.php';
require __DIR__ . '/app/chienluoc.php';
require __DIR__ . '/app/viec-en.php';
require __DIR__ . '/app/noiquy.php';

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

/** Tối đa 10 file (báo cáo việc 20), mỗi file 10MB, chỉ ảnh, PDF, Word, Excel. */
function clean_files($files, int $max = 10): array
{
    if (!is_array($files)) return [];
    $ok = '/^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.[a-z.]+|application\/msword|application\/vnd\.ms-excel)$/';
    $out = [];
    foreach (array_slice($files, 0, $max) as $f) {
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
            out(['ok' => true, 'user' => ['name' => $u['name'], 'role' => $u['role'], 'roleName' => ROLES[$u['role']], 'perms' => perms_of($u), 'nhansu' => (function () use ($u) { require_once __DIR__ . '/app/nhansu.php'; return ns_vao($u); })(), 'depts' => depts_of($u), 'limit' => ($u['role'] ?? '') === 'chi' ? null : qy_limit((string) $u['phone']), 'spendLimit' => qy_spend_limit(), 'noiquy' => nq_can_doc($u), 'lang' => empty($_SESSION['vi']) ? (string) ($u['lang'] ?? '') : ''], 'csrf' => $_SESSION['csrf']]);

        case 'data':
            $force = !empty($_GET['refresh']);
            // Phòng Chiến lược, Định hướng: phần chờ gửi nằm ở hàng chờ riêng (data/chienluoc.json), ghép vào trước khi trả
            out(['ok' => true, 'data' => data_for($u, cl_overlay(sheet_data($force))) + ['sx' => sx_list_for($u), 'xd' => xd_list_for($u), 'nghi' => qv_leave_view($u), 'khoOut' => can($u, 'phong_vanhanh') ? kho_out_days() : []], 'outbox' => ob_status($u['role'] === 'chi')]);

        case 'task':
            if (!can($u, 'viec')) out(['ok' => false, 'error' => 'Bạn chưa có quyền cập nhật việc'], 403);
            if (!empty($body['files']) && !can($u, 'dinh_kem')) out(['ok' => false, 'error' => 'Bạn chưa có quyền đính kèm file'], 403);
            if (($body['status'] ?? '') === 'Đã hủy') {
                $t = null;
                foreach ((sheet_data(false)['tasks'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $t = $x; break; }
                if (!$t || !can_cancel_task($u)) out(['ok' => false, 'error' => 'Chỉ chị hoặc Vận hành mới hủy được việc'], 403);
            }
            // Phòng Việc lưu trên web trước, gửi về Task OS theo đợt 30 phút
            if (ob_on('viec')) {
                $t = qv_task((string) ($body['code'] ?? ''));
                if (!$t) out(['ok' => false, 'error' => 'Không tìm thấy việc, tải lại trang'], 404);
                $kiem = can($u, 'viec_kiem') && preg_match('/Chờ kiểm tra/u', (string) ($t['Trạng thái'] ?? '')) && in_array($body['status'] ?? '', ['Hoàn thành', 'Cần làm lại'], true);
                $r = qv_update($u, $t, $body, clean_files($body['files'] ?? [], 20), can($u, 'viec_sua_khac') || $kiem || (($body['status'] ?? '') === 'Đã hủy' && can_cancel_task($u)) ? [] : (depts_of($u) ?: ['—']));
                out(['ok' => true, 'result' => $r]);
            }
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'updateTask', 'row' => (int) $body['row'], 'code' => (string) $body['code'],
                    'status' => (string) $body['status'], 'report' => $body['report'] ?? null, 'by' => $u['name'],
                    'files' => clean_files($body['files'] ?? [], 20),
                    'checks' => is_array($body['checks'] ?? null) ? array_map(fn($x) => !empty($x), array_slice($body['checks'], 0, 40)) : null,
                    'depts' => can($u, 'viec_sua_khac') ? [] : (depts_of($u) ?: ['—'])])
                : ['code' => $body['code'], 'status' => $body['status'], 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'taskAdd':
        case 'taskEdit':
            if (!can($u, 'giao_viec')) out(['ok' => false, 'error' => 'Bạn chưa có quyền giao việc'], 403);
            $in = is_array($body['fields'] ?? null) ? $body['fields'] : [];
            $fields = [];
            foreach (['Bộ phận' => 40, 'Công việc' => 300, 'Kết quả cần đạt' => 1000, 'Người làm' => 120, 'Hạn' => 10, 'Ghi chú' => 3000, 'Mã dự án' => 12, 'Loại khách' => 20, 'Mã khách' => 40, 'Chu kỳ' => 80] as $k => $n)
                if (isset($in[$k])) $fields[$k] = mb_substr(trim((string) $in[$k]), 0, $n);
            $mine = depts_of($u);
            if (isset($fields['Bộ phận']) && $mine && !in_array($fields['Bộ phận'], $mine, true))
                out(['ok' => false, 'error' => 'Bạn chỉ giao việc cho bộ phận ' . implode(', ', $mine)], 403);
            if ($action === 'taskEdit') {
                $t = null;
                foreach ((sheet_data(false)['tasks'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $t = $x; break; }
                if (!$t) out(['ok' => false, 'error' => 'Không tìm thấy việc, tải lại trang'], 404);
                if (!empty($body['cancel']) && !can_cancel_task($u)) out(['ok' => false, 'error' => 'Chỉ chị hoặc Vận hành mới hủy được việc'], 403);
                if (!can_edit_task($u, $t)) out(['ok' => false, 'error' => ($t['Loại'] ?? '') !== 'Việc giao' ? 'Việc lặp lại của mình hoặc của bộ phận khác thì nhờ chị sửa' : 'Việc này do ' . (($t['Người giao'] ?? '') ?: 'chị') . ' giao, chỉ người giao mới sửa được'], 403);
            }
            if (isset($fields['Chu kỳ']) && ($fields['Chu kỳ'] === '' || ($action === 'taskEdit' ? ($t['Loại'] ?? '') === 'Việc giao' : !ob_on('viec')))) unset($fields['Chu kỳ']);
            if (ob_on('viec')) {
                $r = $action === 'taskAdd' ? qv_add($fields, giver_name($u)) : qv_edit($t, $fields, !empty($body['cancel']), giver_name($u), $u['role'] === 'chi' || ($t['Loại'] ?? '') !== 'Việc giao');
                out(['ok' => true, 'result' => $r]);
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
            $args = ['action' => 'area', 'row' => (int) ($body['row'] ?? 0), 'op' => (string) ($body['op'] ?? ''),
                    'status' => (string) ($body['status'] ?? ''), 'pri' => (string) ($body['pri'] ?? ''),
                    'problem' => mb_substr((string) ($body['problem'] ?? ''), 0, 500), 'note' => mb_substr((string) ($body['note'] ?? ''), 0, 500),
                    'issue' => !empty($body['issue']), 'by' => giver_name($u)];
            if (ob_on('vuon')) out(['ok' => true, 'result' => qa_area($args, giver_name($u))]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'viecXong':
        case 'viecXem':
            if (!can($u, 'viec_kiem') && !can($u, 'viec_all')) out(['ok' => false, 'error' => 'Bạn chưa có quyền coi lại việc cả nhà'], 403);
            if (!ob_on('viec')) out(['ok' => true, 'list' => []]);
            if ($action === 'viecXem') {
                if (!can($u, 'viec_kiem')) out(['ok' => false, 'error' => 'Bạn chỉ xem được, chưa có quyền duyệt'], 403);
                $r = vx_xem($u, (string) ($body['id'] ?? ''), !empty($body['good']), (string) ($body['why'] ?? ''));
                out(['ok' => true, 'result' => $r, 'list' => vx_list($u)]);
            }
            out(['ok' => true, 'list' => vx_list($u)]);

        case 'kpi':
        case 'kpiMien':
        case 'kpiThuong':
            if (!can($u, 'viec')) out(['ok' => false, 'error' => 'Bạn chưa có quyền xem việc'], 403);
            if (!ob_on('viec')) out(['ok' => true, 'kpi' => null]);
            if ($action !== 'kpi' && $_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if ($action === 'kpiMien') kp_mien($u, (string) ($body['id'] ?? ''), (string) ($body['why'] ?? ''), !empty($body['undo']));
            if ($action === 'kpiThuong') kp_duyet($u, (string) ($body['p'] ?? ''));
            out(['ok' => true, 'kpi' => kp_view($u, (string) ($_GET['ky'] ?? $body['ky'] ?? 'm'))]);

        // Trang Việc tiếng Anh (work.php) cho nhân sự nước ngoài
        case 'viecEn':
            if (!can($u, 'viec')) out(['ok' => false, 'error' => 'Bạn chưa có quyền xem việc'], 403);
            session_write_close(); // nhờ AI dịch có thể lâu, đừng giữ phiên làm nút khác phải chờ
            if (isset($_GET['kpi'])) out(['ok' => true, 'kpi' => ve_kpi($u, (string) $_GET['kpi'])]);
            out(['ok' => true] + ve_view($u, !empty($_GET['ai']), !empty($_GET['refresh'])));

        case 'lang':
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') break;
            ve_set_lang((string) $u['phone'], (string) ($body['lang'] ?? ''));
            out(['ok' => true]);

        // Nội quy (noi-quy.php): người làm xác nhận đã đọc hết
        case 'noiquyOk':
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') break;
            nq_dong_y($u, (string) ($body['ver'] ?? ''));
            out(['ok' => true]);

        case 'taskDecide':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị duyệt việc này'], 403);
            if (ob_on('viec')) {
                $t = qv_task((string) ($body['code'] ?? ''));
                if (!$t) out(['ok' => false, 'error' => 'Không tìm thấy việc, tải lại trang'], 404);
                out(['ok' => true, 'result' => qv_decide($t, $body, giver_name($u))]);
            }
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
            if (ob_on('sale')) {
                $c = ob_find('care', 'Customer ID', $args['id']);
                if (!$c) out(['ok' => false, 'error' => 'Không tìm thấy khách, tải lại trang'], 404);
                out(['ok' => true, 'result' => qs_care($c, $args, (string) $u['name'])]);
            }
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

        // Customer Sale (Phòng Sale): đổi tình trạng, người phụ trách của khách đoàn. Chị đổi được người phụ trách; Sale chỉ đổi tình trạng khách của mình hoặc khách AI.
        // Khi khách sang "Đã thắng": tự tạo 1 cụm việc "Chốt đoàn" cho Sale phụ trách (danh sách tick ở cột Ghi chú Task OS).
        // Quy trình (Phòng Sale, Vận hành…): chị tạo, mọi người cùng đọc. Lưu trên web.
        case 'workflows':
            // 19/12: ai đăng nhập cũng đọc được quy trình (tab Quy trình của mỗi phòng); chị sửa mọi quy trình,
            // chủ quản (quyền quytrinh_sua) tạo, sửa, cho chạy/tạm dừng (off) quy trình thuộc bộ phận mình
            if ($body) {
                $okDepts = wf_depts_of($u);
                if ($okDepts === []) out(['ok' => false, 'error' => 'Chỉ chị hoặc chủ quản bộ phận được sửa quy trình'], 403);
                $list = $body['list'] ?? null;
                if (!is_array($list) || count($list) > 150 || strlen(json_encode($list)) > 400000) out(['ok' => false, 'error' => 'Danh sách quy trình chưa đúng'], 400);
                $list = array_values(array_filter($list, fn($w) => is_array($w) && !empty($w['id']) && !empty($w['name']) && is_array($w['steps'] ?? null)));
                if ($okDepts !== null) {
                    // Chủ quản: chỉ nhận thay đổi ở quy trình thuộc bộ phận mình, quy trình phòng khác giữ nguyên bản cũ
                    $wfd = fn($w) => (string) (($w['dept'] ?? '') ?: (['WF-4' => 'Tài chính', 'WF-5' => 'Vận hành', 'WF-6' => 'Vận hành'][$w['id'] ?? ''] ?? 'Sale'));
                    $mine = fn($w) => in_array($wfd($w), $okDepts, true);
                    $new = [];
                    foreach ($list as $w) $new[(string) $w['id']] = $w;
                    $keep = []; $seen = [];
                    foreach ((jload('workflows', null)['list'] ?? []) as $w) {
                        if (!is_array($w) || empty($w['id'])) continue;
                        $id = (string) $w['id']; $seen[$id] = 1; $n = $new[$id] ?? null;
                        if (!$mine($w)) $keep[] = $w;
                        elseif ($n) $keep[] = $mine($n) ? $n : $w;
                    }
                    $bad = '';
                    foreach ($new as $id => $w) if (!isset($seen[$id])) { if ($mine($w)) $keep[] = $w; else $bad = $wfd($w); }
                    if ($bad !== '') out(['ok' => false, 'error' => 'Anh/chị chỉ tạo được quy trình cho bộ phận mình phụ trách, không tạo cho ' . $bad], 403);
                    $list = $keep;
                }
                jsave('workflows', ['list' => $list, 'at' => ob_now()->format('Y-m-d H:i'), 'by' => giver_name($u)]);
                try { wf_sync_push($list, giver_name($u)); } catch (Throwable $e) { /* web đã lưu; Operation OS nhận ở lần lưu sau */ }
                out(['ok' => true, 'n' => count($list), 'list' => $list]);
            }
            $d = jload('workflows', null);
            out(['ok' => true, 'list' => $d['list'] ?? null, 'at' => $d['at'] ?? '']);
        // Quy trình các phòng: SOP và link workflow gốc đọc từ Operation OS (Operations Playbook, Workflow & SOP). Đệm 6 tiếng, ?refresh=1 lấy mới.
        case 'sop':
            $c = jload('sop', null);
            if (cfg('api_url') && (!is_array($c) || !empty($_GET['refresh']) || time() - (int) ($c['t'] ?? 0) > 21600)) {
                try { $r = api_call('GET', ['what' => 'sop'])['sop'] ?? null; if (is_array($r)) { $c = ['t' => time(), 'sop' => $r]; jsave('sop', $c); } }
                catch (Throwable $e) { if (!is_array($c)) out(['ok' => true, 'sop' => ['sops' => [], 'links' => []], 'err' => 'Chưa đọc được Operation OS: ' . $e->getMessage()]); }
            }
            out(['ok' => true, 'sop' => $c['sop'] ?? ['sops' => [], 'links' => []], 'at' => (int) ($c['t'] ?? 0)]);
        // Quyền Sale trong Phòng Sale (Customer Sale): chị tick từng Sale được xem trang nào, thấy SĐT, giá vốn.
        case 'salePerms':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            $boss = ($u['role'] ?? '') === 'chi';
            if ($body) {
                if (!$boss) out(['ok' => false, 'error' => 'Chỉ chị sửa quyền Sale'], 403);
                $in = $body['perms'] ?? null; if (!is_array($in)) out(['ok' => false, 'error' => 'Dữ liệu quyền chưa đúng'], 400);
                $okV = ['homnay', 'lich', 'khach', 'baogia', 'banggia', 'sanpham', 'hotro', 'tailieu', 'quytrinh', 'hoahong'];
                $clean = [];
                foreach (array_slice($in, 0, 40, true) as $name => $p) {
                    $name = mb_substr(trim((string) $name), 0, 60); if ($name === '' || !is_array($p)) continue;
                    $clean[$name] = ['views' => array_values(array_intersect($okV, (array) ($p['views'] ?? []))), 'phone' => !empty($p['phone']), 'cost' => !empty($p['cost']), 'deep' => !empty($p['deep'])];
                }
                jsave('sale_perms', ['perms' => $clean, 'at' => ob_now()->format('Y-m-d H:i'), 'by' => giver_name($u)]);
                out(['ok' => true, 'perms' => $clean]);
            }
            $all = jload('sale_perms', [])['perms'] ?? [];
            if (!$boss) { $k = person_key((string) $u['name']); $all = array_filter($all, fn($n) => person_key((string) $n) === $k, ARRAY_FILTER_USE_KEY); }
            out(['ok' => true, 'perms' => (object) $all]);
        // Tủ báo giá: báo giá lưu trên web (mọi máy cùng thấy), mỗi bản một dòng theo mã + phiên bản.
        case 'quotes':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền xem khách'], 403);
            $rows = array_values(jload('quotes', [])['rows'] ?? []);
            if (($u['role'] ?? '') !== 'chi') { $k = person_key((string) $u['name']); $rows = array_values(array_filter($rows, fn($r) => person_key((string) ($r['by'] ?? '')) === $k || person_key((string) ($r['owner'] ?? '')) === $k)); }
            out(['ok' => true, 'rows' => $rows]);
        case 'quoteSave':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền sửa khách'], 403);
            $q = $body['row'] ?? null;
            if (!is_array($q) || !preg_match('/^[A-Z0-9-]{3,40}$/i', (string) ($q['id'] ?? '')) || (int) ($q['v'] ?? 0) < 1) out(['ok' => false, 'error' => 'Báo giá chưa đúng'], 400);
            if (strlen(json_encode($q)) > 120000) out(['ok' => false, 'error' => 'Báo giá quá lớn'], 400);
            $key = $q['id'] . '-v' . (int) $q['v'];
            $q['by'] = $q['by'] ?? giver_name($u); $q['savedAt'] = ob_now()->format('Y-m-d H:i');
            try { $r = ob_locked(function () use ($key, $q, $u) {
                $d = jload('quotes', []); $d['rows'] = $d['rows'] ?? [];
                $old = $d['rows'][$key] ?? null;
                if ($old && ($u['role'] ?? '') !== 'chi' && !empty($old['locked'])) {
                    // Máy Sale gửi lại bản đã khoá lúc mở trang: nội dung không đổi thì coi như đã lưu, khỏi báo lỗi mỗi lần tải trang
                    $strip = fn($r) => array_diff_key((array) $r, ['by' => 1, 'savedAt' => 1, 'owner' => 1, 'cname' => 1]);
                    if (json_encode($strip($old)) === json_encode($strip($q))) return 'same';
                    throw new DomainException('Báo giá đã khoá, chỉ chị sửa');
                }
                if ($old && !empty($old['by'])) $q['by'] = $old['by'];
                $d['rows'][$key] = $q;
                if (count($d['rows']) > 3000) $d['rows'] = array_slice($d['rows'], -3000, null, true);
                jsave('quotes', $d);
                return 'saved';
            }); } catch (DomainException $e) { out(['ok' => false, 'error' => $e->getMessage()], 409); }
            out(['ok' => true, 'key' => $key, 'same' => $r === 'same']);
        // Lịch sử tư vấn: mỗi thao tác với khách (liên hệ, báo giá, giữ chỗ, hợp đồng, lịch hẹn…) một dòng ở Customer & Sales OS · Lịch sử tư vấn.
        case 'custLog':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền sửa khách'], 403);
            $cut = fn($k, $n) => mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            $args = ['action' => 'custLog', 'cid' => $cut('cid', 40), 'name' => $cut('name', 120), 'kind' => $cut('kind', 20), 'what' => $cut('what', 60),
                'text' => $cut('text', 1000), 'link' => $cut('link', 500), 'by' => giver_name($u), 'src' => 'noibo'];
            if ($args['cid'] === '' || $args['what'] === '') out(['ok' => false, 'error' => 'Thiếu mã khách hoặc việc đã làm'], 400);
            if ($args['link'] !== '' && !preg_match('#^https?://#i', $args['link'])) $args['link'] = '';
            $args['code'] = 'LS-' . ob_now()->format('ymdHis') . '-' . substr(bin2hex(random_bytes(2)), 0, 3);
            $row = ['Mã ghi' => $args['code'], 'Thời gian' => ob_now()->format('d/m/Y H:i'), 'Mã khách' => $args['cid'], 'Tên khách' => $args['name'], 'Loại khách' => $args['kind'],
                'Việc đã làm' => $args['what'], 'Nội dung' => $args['text'], 'Link' => $args['link'], 'Người làm' => $args['by'], 'Nguồn' => 'noibo'];
            // Trường giữ chỗ là tạo thư mục Drive của trường để bỏ hồ sơ vào (chị dặn 18/12 22:18)
            if (preg_match('/^Giữ chỗ /u', $args['text']) && !preg_match('/lẻ/iu', $args['kind'])) { require_once __DIR__ . '/app/chotdoan.php'; cd_drive(trim(explode(' · ', $args['cid'])[0]), $args['name'], 'hd', [], $args['by']); }
            if (ob_on('sale')) { ob_push('sale', $args, [['op' => 'add', 'list' => 'custlog', 'key' => 'Mã ghi', 'id' => $args['code'], 'row' => $row, 'end' => 1]], $args['by']); $r = ['code' => $args['code'], 'queued' => true]; }
            else $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => $args['code'], 'demo' => true];
            out(['ok' => true, 'result' => $r]);
        // Tủ hồ sơ khách: ảnh, bản in (PDF) báo giá, phiếu cọc lưu trên web; mở bằng hoso.php?k=… (phải đăng nhập).
        case 'docs':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền xem khách'], 403);
            out(['ok' => true, 'rows' => array_values(jload('doclinks', [])['rows'] ?? [])]);
        case 'docSave':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền sửa khách'], 403);
            $cut = fn($k, $n) => mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            $cid = $cut('cid', 80); $type = $cut('type', 40); $name = $cut('name', 200); $code = $cut('code', 60);
            $html = (string) ($body['html'] ?? ''); $png = (string) ($body['png'] ?? '');
            if ($cid === '' || $type === '' || ($html === '' && $png === '')) out(['ok' => false, 'error' => 'Thiếu thông tin hồ sơ'], 400);
            if (strlen($html) > 400000 || strlen($png) > 6000000) out(['ok' => false, 'error' => 'File quá lớn'], 400);
            $bin = '';
            if ($png !== '') { if (!preg_match('#^data:image/png;base64,([A-Za-z0-9+/=]+)$#', $png, $m)) out(['ok' => false, 'error' => 'Ảnh chưa đúng'], 400); $bin = base64_decode($m[1], true); if ($bin === false || substr($bin, 0, 8) !== "\x89PNG\r\n\x1a\n") out(['ok' => false, 'error' => 'Ảnh chưa đúng'], 400); }
            $ext = $png !== '' ? 'png' : 'html';
            $k = date('Ymd') . '-' . bin2hex(random_bytes(8));
            $dir = DATA . '/docs'; if (!is_dir($dir)) mkdir($dir, 0750, true);
            file_put_contents("$dir/$k.$ext", $png !== '' ? $bin : $html);
            $row = ['k' => $k, 'ext' => $ext, 'cid' => $cid, 'type' => $type, 'name' => $name, 'code' => $code, 'url' => 'hoso.php?k=' . $k, 'at' => ob_now()->format('Y-m-d H:i'), 'by' => giver_name($u), 'st' => 'Đang dùng'];
            ob_locked(function () use ($row) {
                $d = jload('doclinks', []); $d['rows'] = $d['rows'] ?? [];
                // Bản cũ cùng mã, cùng loại file: ghi "Đã thay" (không xoá)
                foreach ($d['rows'] as &$r) if ($row['code'] !== '' && ($r['code'] ?? '') === $row['code'] && ($r['name'] ?? '') === $row['name'] && ($r['cid'] ?? '') === $row['cid']) $r['st'] = 'Đã thay';
                unset($r);
                $d['rows'][] = $row;
                if (count($d['rows']) > 5000) $d['rows'] = array_slice($d['rows'], -5000);
                jsave('doclinks', $d);
            });
            // Mọi hồ sơ của trường cũng lưu vào thư mục Drive của trường (chị dặn 18/12 22:18)
            require_once __DIR__ . '/app/chotdoan.php';
            cd_drive($cid, '', cd_drive_sub($type), [['name' => ($name ?: $type) . ($code !== '' ? ' · ' . $code : '') . '.' . $ext, 'mime' => $ext === 'png' ? 'image/png' : 'text/html', 'bin' => $png !== '' ? $bin : $html]], $row['by']);
            out(['ok' => true, 'row' => $row]);
        // Checklist chốt đoàn chạy qua các phòng: Sale → Tài chính → Sale → Điều hành. Lưu trên web, mọi người cùng thấy.
        case 'closeFlow':
            if (!can($u, 'khach') && !can($u, 'lich_doan') && !can($u, 'taichinh')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            if ($body) {
                $cid = mb_substr(trim((string) ($body['cid'] ?? '')), 0, 80); $step = (string) ($body['step'] ?? '');
                if ($cid === '' || !in_array($step, ['hd', 'coc', 'cs', 'dh', 'dhn'], true)) out(['ok' => false, 'error' => 'Bước chưa đúng'], 400);
                if ($step === 'coc' && !empty($body['done']) && ($u['role'] ?? '') !== 'chi' && !can($u, 'taichinh')) out(['ok' => false, 'error' => 'Chỉ Tài chính (chị) xác nhận đã nhận cọc'], 403);
                $info = is_array($body['info'] ?? null) ? $body['info'] : null;
                if ($info && strlen(json_encode($info)) > 2000) out(['ok' => false, 'error' => 'Ghi chú quá dài'], 400);
                $by = giver_name($u); $at = ob_now()->format('Y-m-d H:i');
                $row = ob_locked(function () use ($cid, $step, $body, $info, $by, $at) {
                    $d = jload('close_flow', []); $d['rows'] = $d['rows'] ?? [];
                    $r = $d['rows'][$cid] ?? [];
                    $s = $r[$step] ?? [];
                    if (array_key_exists('done', $body)) { $s['done'] = !empty($body['done']); $s['at'] = $at; $s['by'] = $by; }
                    if ($info) $s['info'] = array_map(fn($v) => is_scalar($v) ? mb_substr((string) $v, 0, 300) : '', $info);
                    $r[$step] = $s;
                    // Việc GẤP cho Vận hành ghi tên trường, không ghi mã (chạy thử 19/12)
                    $nm = mb_substr(trim((string) ($body['name'] ?? '')), 0, 120);
                    if ($nm !== '' && trim((string) ($r['meta']['name'] ?? '')) === '') $r['meta'] = array_merge((array) ($r['meta'] ?? []), ['name' => $nm]);
                    $d['rows'][$cid] = $r;
                    jsave('close_flow', $d);
                    return $r;
                });
                // Khung chốt đoàn: Tài chính xác nhận cọc thì Vận hành nhận việc chuẩn bị ngay
                if ($step === 'coc' && !empty($body['done'])) { require_once __DIR__ . '/app/chotdoan.php'; $m = $row['meta'] ?? []; cd_task_done($cid, 'coc', $by); try { cd_money_in($cid, 'coc', $row, $by); } catch (Throwable $e) {} }
                require_once __DIR__ . '/app/chotdoan.php'; cd_sheet($cid, $row, $by);
                if (in_array($step, ['hd', 'coc'], true)) cd_vh_alert($cid, $by);
                out(['ok' => true, 'row' => $row]);
            }
            require_once __DIR__ . '/app/chotdoan.php';
            $rows = jload('close_flow', [])['rows'] ?? [];
            if (cd_kin($u)) $rows = array_map(fn($r) => is_array($r) ? cd_an_rv($r) : $r, $rows);
            out(['ok' => true, 'rows' => $rows ?: new stdClass()]);
        // Hoa hồng Sale: chi và tạm ứng hoa hồng, lập phiếu chi nối Finance OS (chị dặn 19/12)
        case 'hoahong':
        case 'hhSave':
            if (($u['role'] ?? '') !== 'chi' && !can($u, 'khach') && !can($u, 'phong_sale')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            require_once __DIR__ . '/app/hoahong.php';
            if ($action === 'hhSave') { if ($_SERVER['REQUEST_METHOD'] !== 'POST') break; $r = hh_save($u, $body); out(['ok' => true, 'result' => $r] + hh_list($u)); }
            out(['ok' => true] + hh_list($u));
        // Hoạt động của từng chương trình có sẵn (chị sửa, mọi Sale cùng thấy; báo giá in ra danh sách này).
        case 'progActs':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            if ($body) {
                if (($u['role'] ?? '') !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị sửa hoạt động mặc định của chương trình'], 403);
                $in = $body['map'] ?? null; if (!is_array($in) || strlen(json_encode($in)) > 100000) out(['ok' => false, 'error' => 'Dữ liệu chưa đúng'], 400);
                $clean = [];
                foreach (array_slice($in, 0, 60, true) as $code => $list) {
                    $code = mb_substr(trim((string) $code), 0, 40); if ($code === '' || !is_array($list)) continue;
                    $clean[$code] = array_values(array_filter(array_map(fn($x) => mb_substr(trim((string) $x), 0, 150), array_slice($list, 0, 40)), fn($x) => $x !== ''));
                }
                jsave('prog_acts', ['map' => $clean, 'at' => ob_now()->format('Y-m-d H:i'), 'by' => giver_name($u)]);
                out(['ok' => true]);
            }
            $d = jload('prog_acts', null);
            out(['ok' => true, 'map' => $d['map'] ?? null]);
        // Sửa thông tin khách đoàn: ghi Sales Pipeline (tên, khu vực, nhu cầu, người liên hệ, SĐT).
        case 'saleEdit':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền sửa khách'], 403);
            $id = (string) ($body['id'] ?? '');
            $p = null;
            foreach ((sheet_data(false)['pipeline'] ?? []) as $x) if (($x['Opportunity ID'] ?? '') === $id) { $p = $x; break; }
            if (!$p) out(['ok' => false, 'error' => 'Không tìm thấy khách, tải lại trang'], 404);
            $boss = $u['role'] === 'chi'; $own = (string) ($p['Phụ trách'] ?? '');
            if (!$boss && $own !== '' && $own !== 'AI chăm sóc' && person_key($own) !== person_key((string) $u['name'])) out(['ok' => false, 'error' => 'Khách này do ' . $own . ' phụ trách'], 403);
            $allow = ['Khách hàng' => 120, 'Tỉnh / thành' => 120, 'Nhu cầu / chương trình' => 500, 'Người liên hệ' => 120, 'SĐT liên hệ' => 40, 'Phân khúc' => 60];
            $fields = [];
            foreach ($allow as $k => $n) if (isset($body['fields'][$k])) $fields[$k] = mb_substr(trim((string) $body['fields'][$k]), 0, $n);
            if (isset($fields['SĐT liên hệ'])) $fields['SĐT liên hệ'] = preg_replace('/[^\d |+]/', '', $fields['SĐT liên hệ']);
            if (isset($fields['Khách hàng']) && mb_strlen($fields['Khách hàng']) < 3) unset($fields['Khách hàng']);
            if (!$fields) out(['ok' => true, 'result' => ['id' => $id, 'set' => []]]);
            $args = ['action' => 'saleEdit', 'row' => (int) ($p['_row'] ?? 0), 'id' => $id, 'fields' => $fields, 'by' => giver_name($u), 'name' => (string) ($p['Khách hàng'] ?? '')];
            if (ob_on('sale')) { ob_push('sale', $args, [['op' => 'set', 'list' => 'pipeline', 'key' => 'Opportunity ID', 'id' => $id, 'cols' => $fields]], giver_name($u)); $r = ['id' => $id, 'queued' => true]; }
            else $r = cfg('api_url') ? api_call('POST', [], $args) : ['id' => $id, 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);
        // Cọc vé web: khách gửi ảnh chuyển khoản qua link coc.php, Sale / Tài chính / chị xác nhận (app/vecoc.php)
        case 'veCocList':
        case 'veCoc':
        case 'veCocLink':
            require_once __DIR__ . '/app/vecoc.php';
            $mayCoc = $u['role'] === 'chi' || can($u, 'khach') || can($u, 'taichinh') || can($u, 'quet_don') || can($u, 'lich_le');
            if (!$mayCoc) out(['ok' => false, 'error' => 'Bạn chưa có quyền xem cọc vé'], 403);
            if ($action === 'veCocList') out(['ok' => true, 'list' => vc_list()]);
            $code = strtoupper(trim((string) ($body['code'] ?? $_GET['code'] ?? '')));
            if (!vc_ok_code($code)) out(['ok' => false, 'error' => 'Mã đặt chỗ không đúng'], 400);
            if ($action === 'veCocLink') out(['ok' => true, 'link' => vc_link($code)]);
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if (!($u['role'] === 'chi' || can($u, 'khach') || can($u, 'taichinh'))) out(['ok' => false, 'error' => 'Chỉ Sale, Tài chính hoặc chị xác nhận cọc'], 403);
            out(['ok' => true, 'coc' => vc_decide($code, !empty($body['ok']), (int) preg_replace('/\D/', '', (string) ($body['amt'] ?? '0')), (string) ($body['why'] ?? ''), giver_name($u))]);
        // Xoá trường (chị dặn 19/12: thông tin trường mới có sửa, chưa có xoá). Chỉ chị xoá; dòng Pipeline chuyển sang tab ẩn "Khách đã xoá".
        case 'saleDel':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị xoá khách'], 403);
            $id = (string) ($body['id'] ?? '');
            $why = mb_substr(trim((string) ($body['why'] ?? '')), 0, 300);
            $p = null;
            foreach ((sheet_data(false)['pipeline'] ?? []) as $x) if (($x['Opportunity ID'] ?? '') === $id) { $p = $x; break; }
            if (!$p) out(['ok' => false, 'error' => 'Không tìm thấy khách, tải lại trang'], 404);
            $fl = jload('close_flow', [])['rows'][$id] ?? null;
            if (is_array($fl) && !empty($fl['coc']['done'])) out(['ok' => false, 'error' => 'Trường đã đóng cọc, huỷ đoàn và hoàn cọc trong khung chốt đoàn trước rồi mới xoá'], 409);
            $args = ['action' => 'saleDel', 'row' => (int) ($p['_row'] ?? 0), 'id' => $id, 'by' => giver_name($u), 'why' => $why, 'name' => (string) ($p['Khách hàng'] ?? '')];
            if (ob_on('sale')) { ob_push('sale', $args, [['op' => 'del', 'list' => 'pipeline', 'key' => 'Opportunity ID', 'id' => $id]], giver_name($u)); $r = ['id' => $id, 'queued' => true]; }
            else $r = cfg('api_url') ? api_call('POST', [], $args) : ['id' => $id, 'demo' => true];
            if (is_array($fl)) ob_locked(function () use ($id) { $d = jload('close_flow', []); unset($d['rows'][$id]); jsave('close_flow', $d); });
            cache_stale();
            out(['ok' => true, 'result' => $r]);
        // Lịch khách: check-in khách lẻ tại Vườn. Lưu web trước, đợt gửi kế ghi Sales OS · Đặt vé Web (Check-in lúc, Nhân viên check-in).
        case 'checkin':
            if (!can($u, 'quet_don') && !can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền check-in'], 403);
            $code = strtoupper(trim((string) ($body['code'] ?? '')));
            if (!preg_match('/^VCN-[A-Z0-9]{2,8}-[A-Z0-9]{2,8}$/', $code)) out(['ok' => false, 'error' => 'Mã đặt chỗ không đúng'], 400);
            $w = null;
            foreach ((sheet_data(false)['walkins'] ?? []) as $x) if (strtoupper((string) ($x['Mã đặt chỗ'] ?? '')) === $code) { $w = $x; break; }
            if (!$w) out(['ok' => false, 'error' => 'Không tìm thấy đơn ' . $code . ', tải lại trang'], 404);
            if (($w['Check-in lúc'] ?? '') !== '') out(['ok' => true, 'result' => ['code' => $code, 'at' => $w['Check-in lúc'], 'already' => true]]);
            $by = giver_name($u);
            $args = ['action' => 'checkin', 'code' => $code, 'row' => (int) ($w['_row'] ?? 0), 'by' => $by];
            if (ob_on('sale')) {
                ob_push('sale', $args, [['op' => 'set', 'list' => 'walkins', 'key' => 'Mã đặt chỗ', 'id' => $code, 'cols' => ['Check-in lúc' => ob_now()->format('d/m/Y H:i'), 'Nhân viên check-in' => $by]]], $by);
                $r = ['code' => $code, 'queued' => true];
            } else $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => $code, 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);
        case 'saleSet':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền sửa khách'], 403);
            $id = (string) ($body['id'] ?? '');
            $p = null;
            foreach ((sheet_data(false)['pipeline'] ?? []) as $x) if (($x['Opportunity ID'] ?? '') === $id) { $p = $x; break; }
            if (!$p) out(['ok' => false, 'error' => 'Không tìm thấy khách, tải lại trang'], 404);
            $boss = $u['role'] === 'chi';
            $own = (string) ($p['Phụ trách'] ?? '');
            $mineRow = $boss || $own === '' || $own === 'AI chăm sóc' || mb_strtolower(trim(preg_replace('/^.*\s/u', '', $own))) === mb_strtolower(trim(preg_replace('/^.*\s/u', '', (string) $u['name'])));
            if (!$mineRow) out(['ok' => false, 'error' => 'Khách này do ' . $own . ' phụ trách'], 403);
            $args = ['action' => 'saleSet', 'row' => (int) ($p['_row'] ?? 0), 'id' => $id, 'by' => giver_name($u)];
            if (isset($body['stage'])) $args['stage'] = mb_substr(trim((string) $body['stage']), 0, 40);
            if (isset($body['owner'])) {
                if (!$boss) out(['ok' => false, 'error' => 'Chỉ chị đổi người phụ trách'], 403);
                $args['owner'] = mb_substr(trim((string) $body['owner']), 0, 60);
            }
            $r = ob_on('sale') ? qs_set($p, $args, giver_name($u)) : (cfg('api_url') ? api_call('POST', [], $args) : ['id' => $id, 'demo' => true]);
            $task = null;
            if (($args['stage'] ?? '') === 'Đã thắng') {
                $name = (string) ($p['Khách hàng'] ?? '');
                $dup = false;
                foreach ((sheet_data(false)['tasks'] ?? []) as $t) if (strpos((string) ($t['Ghi chú'] ?? ''), $id) !== false && strpos((string) ($t['Công việc'] ?? ''), 'Chốt đoàn') === 0) $dup = true;
                if (!$dup) {
                    $who = $args['owner'] ?? $own;
                    if ($who === '' || $who === 'AI chăm sóc') $who = $boss ? 'Chị Thương' : (string) $u['name'];
                    $items = ['Gửi hợp đồng và phiếu cọc', 'Khách chuyển cọc, báo Tài chính xác nhận', 'Gửi chính sách, hướng dẫn, welcome pack',
                        'Báo Điều hành ngày đi, sĩ số, món, dị ứng', 'D-3 gọi chốt sĩ số, gửi lịch hoạt động'];
                    $note = implode("\n", array_map(fn($x) => '☐ ' . $x, $items)) . "\nKhách: " . $name . ' · ' . $id . ($p['Customer ID'] ?? '' ? ' · ' . $p['Customer ID'] : '');
                    $fields = ['Bộ phận' => 'Sale', 'Công việc' => mb_substr('Chốt đoàn ' . $name, 0, 300), 'Người làm' => $who,
                        'Kết quả cần đạt' => 'Khách đã cọc, Điều hành nắm đủ thông tin đoàn', 'Hạn' => date('d/m/Y', strtotime('+2 days')), 'Ghi chú' => $note];
                    $task = ob_on('viec') ? qv_add($fields, giver_name($u))
                        : (cfg('api_url') ? api_call('POST', [], ['action' => 'addTask', 'fields' => $fields, 'by' => giver_name($u)]) : ['code' => 'TASK-DEMO', 'demo' => true]);
                }
            }
            cache_stale();
            out(['ok' => true, 'result' => $r, 'task' => $task]);

        // Cụm việc cho một khách (Bộ phận Sale, hoặc Điều hành / Quản lý khi quy trình bàn giao): Sale tự tạo được, không cần quyền giao việc chung.
        // Giao thị trường: kho trường _CRM_Backend (chỉ chị)
        case 'market':
            if (($u['role'] ?? '') !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị giao thị trường'], 403);
            $r = cfg('api_url') ? api_call('GET', ['what' => 'market']) : ['market' => []];
            out(['ok' => true, 'market' => $r['market'] ?? []]);
        case 'marketAssign':
            if (($u['role'] ?? '') !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị giao thị trường'], 403);
            $ids = array_slice(array_values(array_filter(array_map(fn($x) => mb_substr(trim((string) $x), 0, 40), (array) ($body['ids'] ?? [])))), 0, 200);
            $sale = mb_substr(trim((string) ($body['sale'] ?? '')), 0, 60);
            if (!$ids || $sale === '') out(['ok' => false, 'error' => 'Chọn trường và người nhận'], 400);
            $r = api_call('POST', [], ['action' => 'marketAssign', 'ids' => $ids, 'sale' => $sale, 'per' => mb_substr((string) ($body['per'] ?? ''), 0, 40), 'by' => giver_name($u)]);
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        // Dịch vụ mới Sale thêm trong báo giá → Product OS (Chờ chị duyệt)
        case 'productAdd':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            $pn = mb_substr(trim((string) ($body['name'] ?? '')), 0, 150);
            if (mb_strlen($pn) < 3 || !(int) ($body['price'] ?? 0)) out(['ok' => false, 'error' => 'Thiếu tên hoặc giá dịch vụ'], 400);
            $r = cfg('api_url') ? api_call('POST', [], ['action' => 'productAdd', 'name' => $pn, 'unit' => mb_substr((string) ($body['unit'] ?? ''), 0, 40),
                'price' => (int) $body['price'], 'cost' => (int) ($body['cost'] ?? 0), 'quote' => mb_substr((string) ($body['quote'] ?? ''), 0, 40), 'by' => (string) $u['name']]) : ['code' => 'VCN-MOI-DEMO', 'demo' => true];
            out(['ok' => true, 'result' => $r]);

        case 'saleTask':
            if (!can($u, 'khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            $title = mb_substr(trim((string) ($body['title'] ?? '')), 0, 300);
            if (mb_strlen($title) < 4) out(['ok' => false, 'error' => 'Ghi tên cụm việc rõ hơn giúp nha'], 400);
            $items = array_values(array_filter(array_map(fn($x) => mb_substr(trim((string) $x), 0, 200), (array) ($body['items'] ?? []))));
            if (!$items) out(['ok' => false, 'error' => 'Ghi ít nhất một việc trong danh sách'], 400);
            $items = array_slice($items, 0, 30);
            $who = mb_substr(trim((string) ($body['who'] ?? '')), 0, 120) ?: (string) $u['name'];
            $due = preg_match('/^\d{2}\/\d{2}\/\d{4}$/', (string) ($body['due'] ?? '')) ? (string) $body['due'] : '';
            $note = implode("\n", array_map(fn($x) => '☐ ' . $x, $items));
            $cust = mb_substr(trim((string) ($body['cust'] ?? '')), 0, 200);
            if ($cust !== '') $note .= "\nKhách: " . $cust;
            $extra = mb_substr(trim((string) ($body['note'] ?? '')), 0, 1000);
            if ($extra !== '') $note .= "\n" . $extra;
            $dept = in_array($body['dept'] ?? '', ['Sale', 'Điều hành', 'Quản lý', 'Tài chính'], true) ? (string) $body['dept'] : 'Sale';
            $fields = ['Bộ phận' => $dept, 'Công việc' => $title, 'Người làm' => $who, 'Hạn' => $due, 'Ghi chú' => $note,
                'Kết quả cần đạt' => mb_substr(trim((string) ($body['result'] ?? '')), 0, 1000)];
            if (in_array($body['custKind'] ?? '', ['Đoàn trường', 'Đoàn khách', 'Khách lẻ'], true)) $fields['Loại khách'] = (string) $body['custKind'];
            $cid = mb_substr(trim((string) ($body['custId'] ?? '')), 0, 40);
            if ($cid !== '') $fields['Mã khách'] = $cid;
            if (ob_on('viec')) out(['ok' => true, 'result' => qv_add($fields, giver_name($u))]);
            $r = cfg('api_url') ? api_call('POST', [], ['action' => 'addTask', 'fields' => $fields, 'by' => giver_name($u)]) : ['code' => 'TASK-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'lead':
            if (!can($u, 'them_khach')) out(['ok' => false, 'error' => 'Bạn chưa có quyền thêm khách'], 403);
            $args = ['action' => 'lead', 'by' => giver_name($u)];
            foreach (['name' => 150, 'phone' => 40, 'segment' => 60, 'city' => 60, 'need' => 300, 'owner' => 60, 'next' => 300, 'source' => 80, 'note' => 500, 'contact' => 120] as $k => $n)
                $args[$k] = mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            if (ob_on('sale')) out(['ok' => true, 'result' => qs_lead($args, giver_name($u))]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'OPP-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'idea':
        case 'ideaUpdate':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị vào Phòng Chiến lược'], 403);
            $args = ['action' => $action, 'by' => giver_name($u), 'row' => (int) ($body['row'] ?? 0), 'code' => (string) ($body['code'] ?? '')];
            foreach (['kind' => 30, 'text' => 1000, 'why' => 1000, 'link' => 200, 'next' => 500, 'status' => 40] as $k => $n)
                if (isset($body[$k])) $args[$k] = mb_substr(trim((string) $body[$k]), 0, $n);
            // Lưu trên web trước: vào hàng chờ Phòng Chiến lược, Strategy OS nhận ở đợt gửi 30 phút
            if (cfg('api_url')) {
                if ($action === 'idea') {
                    if (mb_strlen($args['text'] ?? '') < 4) out(['ok' => false, 'error' => 'Ghi nội dung rõ hơn giúp chị nha'], 400);
                    if (!in_array($args['kind'] ?? '', ['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'], true)) $args['kind'] = 'Ý tưởng';
                    $it = cl_put('idea', array_intersect_key($args, array_flip(['kind', 'text', 'why', 'link', 'next'])), $args['by']);
                    out(['ok' => true, 'result' => ['code' => $it['id'], 'queued' => true]]);
                }
                if (!preg_match('/^Y-\d{6}-\d{6}$/', $args['code'])) out(['ok' => false, 'error' => 'Ý tưởng này chưa gửi về Sheets, đợi đợt gửi tới rồi sửa giúp chị'], 400);
                if (isset($args['status']) && !in_array($args['status'], ['Mới', 'Đang cân nhắc', 'Thử nghiệm', 'Đưa vào chiến lược', 'Đã chốt', 'Bỏ'], true)) out(['ok' => false, 'error' => 'Trạng thái không hợp lệ'], 400);
                cl_put('ideaUpdate', array_intersect_key($args, array_flip(['code', 'status', 'next'])), $args['by']);
                out(['ok' => true, 'result' => ['code' => $args['code'], 'queued' => true]]);
            }
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'Y-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'projDel':
            // 19/12 chị dặn: chỉ chị (founder) xoá dự án, ở mọi phòng
            if (($u['role'] ?? '') !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị xoá được dự án'], 403);
            cl_proj_del((string) ($body['code'] ?? ''), mb_substr(trim((string) ($body['name'] ?? '')), 0, 200), giver_name($u));
            cache_stale();
            out(['ok' => true]);

        case 'stratDel':
            // 23/12 chị dặn: chiến lược cũng xoá được, chỉ chị
            if (($u['role'] ?? '') !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị xoá được chiến lược'], 403);
            cl_strat_del((string) ($body['code'] ?? ''), mb_substr(trim((string) ($body['name'] ?? '')), 0, 280), giver_name($u));
            cache_stale();
            out(['ok' => true]);

        case 'stratEdit':
        case 'projEdit':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị sửa được chiến lược và dự án'], 403);
            if ($action === 'projEdit' && !cl_proj_edit_ok($u, array_intersect_key($body, array_flip(['code', 'row', 'name', 'out', 'owner', 'start', 'end', 'budget', 'status', 'approve', 'actual', 'aud', 'insight', 'msg', 'kw', 'cta'])))) out(['ok' => false, 'error' => 'Chỉ chị sửa được dự án'], 403);
            $args = ['action' => $action, 'by' => giver_name($u), 'row' => (int) ($body['row'] ?? 0), 'code' => (string) ($body['code'] ?? '')];
            $keys = array_merge($action === 'stratEdit' ? ['name', 'goal', 'target', 'actual', 'owner', 'status', 'quarters'] : ['name', 'out', 'owner', 'start', 'end', 'budget', 'status', 'approve', 'actual'], ['aud', 'insight', 'msg', 'kw', 'cta']);
            foreach ($keys as $k) if (isset($body[$k])) $args[$k] = mb_substr(trim((string) $body[$k]), 0, 3000);
            if (isset($args['name']) && $args['name'] === '') out(['ok' => false, 'error' => 'Chưa ghi tên'], 400);
            if (cfg('api_url')) {
                $re = $action === 'stratEdit' ? '/^\d{4}-S\d{2,3}$/' : '/^\d{4}-C\d{2,3}$/';
                if (!preg_match($re, $args['code'])) out(['ok' => false, 'error' => 'Mã không đúng, tải lại trang rồi thử lại'], 400);
                if (($args['status'] ?? '') !== '' && $action === 'stratEdit' && !in_array($args['status'], ['Dự thảo', 'Chờ chị duyệt', 'Đã duyệt', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'], true))
                    out(['ok' => false, 'error' => 'Trạng thái không hợp lệ'], 400);
                cl_put($action, array_diff_key($args, ['action' => 1, 'by' => 1, 'row' => 1]), $args['by']);
                out(['ok' => true, 'result' => ['code' => $args['code'], 'queued' => true]]);
            }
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
            $kind = (string) ($body['kind'] ?? '');
            if (cfg('api_url')) {
                if (!in_array($kind, ['KPI', 'Trọng tâm', 'Định hướng'], true)) out(['ok' => false, 'error' => 'Loại không hợp lệ'], 400);
                cl_put('dhSave', ['kind' => $kind, 'rows' => array_slice($rows, 0, 8)], giver_name($u));
                out(['ok' => true, 'result' => ['kind' => $kind, 'queued' => true]]);
            }
            $r = cfg('api_url') ? api_call('POST', [], ['action' => 'dhSave', 'kind' => $kind, 'rows' => $rows]) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'leave':
        case 'leaveEdit':
        case 'leaveDel':
            // Chị dặn 19/12: đơn nghỉ sửa, xoá được; chị (quản trị) ghi hộ người khác; nhân viên chỉ sửa, xoá đơn của mình, đơn người khác chỉ xem
            $boss = $u['role'] === 'chi';
            $who = $boss && trim((string) ($body['who'] ?? '')) !== '' ? mb_substr(trim((string) $body['who']), 0, 60) : (string) $u['name'];
            if (mb_strlen($who) < 2) out(['ok' => false, 'error' => 'Chọn người nghỉ'], 400);
            $l = null;
            if ($action !== 'leave') {
                foreach ((sheet_data(false)['leaves'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $l = $x; break; }
                if (!$l) out(['ok' => false, 'error' => 'Không tìm thấy đơn nghỉ, tải lại trang'], 404);
                if (!$boss && ($l['Người nghỉ'] ?? '') !== $u['name']) out(['ok' => false, 'error' => 'Chỉ sửa, xoá được đơn nghỉ của mình'], 403);
                if (($l['Trạng thái'] ?? '') === 'Đã hủy') out(['ok' => false, 'error' => 'Đơn này đã huỷ'], 400);
                if (!$boss) $who = (string) $l['Người nghỉ'];
            }
            if (!cfg('api_url')) out(['ok' => true, 'result' => ['code' => 'NGHI-DEMO', 'demo' => true]]);
            if (!ob_on('viec')) out(['ok' => false, 'error' => 'Hàng chờ Phòng Việc đang tắt, chưa ghi đơn nghỉ được'], 503);
            $actor = giver_name($u);
            if ($action === 'leaveDel') out(['ok' => true, 'result' => qv_leave_del($l, $actor)]);
            if (!$boss) qv_late_guard($body, $who, (string) ($l['Mã'] ?? ''));
            if ($action === 'leaveEdit') out(['ok' => true, 'result' => qv_leave_edit($l, $body, $who, $boss && (($l['Trạng thái'] ?? '') === 'Đã duyệt' || $who !== $u['name']), $actor)]);
            $r = qv_leave($body, $who, $actor);
            if ($boss && $who !== $u['name']) qv_leave_decide(['Mã' => $r['code']], 'Đã duyệt', 'Chị ghi hộ', $actor);
            out(['ok' => true, 'result' => $r]);

        case 'leaveCfg':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị đổi luật nghỉ'], 403);
            $c = ['days' => max(1, min(30, (int) ($body['days'] ?? 7))), 'max' => max(0, min(50, (int) ($body['max'] ?? 3)))];
            jsave('nghi_cfg', $c);
            out(['ok' => true, 'result' => $c]);

        case 'leaveDecide':
            $st = (string) ($body['status'] ?? '');
            $l = null;
            foreach ((sheet_data(false)['leaves'] ?? []) as $x) if (($x['Mã'] ?? '') === ($body['code'] ?? '')) { $l = $x; break; }
            if (!$l) out(['ok' => false, 'error' => 'Không tìm thấy đơn nghỉ, tải lại trang'], 404);
            $own = ($l['Người nghỉ'] ?? '') === $u['name'] && ($l['Trạng thái'] ?? '') === 'Chờ duyệt' && $st === 'Đã hủy';
            if ($u['role'] !== 'chi' && !$own) out(['ok' => false, 'error' => 'Chỉ chị duyệt đơn nghỉ'], 403);
            if (ob_on('viec')) out(['ok' => true, 'result' => qv_leave_decide($l, $st, trim((string) ($body['note'] ?? '')), giver_name($u))]);
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'leaveDecide', 'row' => (int) ($l['_row'] ?? 0), 'code' => (string) $l['Mã'], 'status' => $st,
                    'note' => mb_substr((string) ($body['note'] ?? ''), 0, 300), 'by' => giver_name($u)])
                : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'quick':
            if (!can($u, 'thuchi')) out(['ok' => false, 'error' => 'Bạn chưa có quyền nhập thu chi'], 403);
            $args = ['action' => 'quickEntry', 'type' => (string) $body['type'], 'amount' => (string) $body['amount'],
                    'content' => (string) $body['content'], 'project' => (string) ($body['project'] ?? ''),
                    'method' => (string) ($body['method'] ?? ''), 'date' => (string) ($body['date'] ?? ''), 'by' => $u['name'], 'files' => clean_files($body['files'] ?? [], QT_FILES)];
            if (ob_on('thuchi')) out(['ok' => true, 'result' => qt_quick($args + ['force' => !empty($body['force'])], (string) $u['name'])]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'NN-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'feedback':
            if (!can($u, 'gopy') && !ve_can_report($u)) out(['ok' => false, 'error' => 'Bạn chưa có quyền gửi góp ý'], 403);
            $args = ['action' => 'feedback', 'system' => (string) ($body['system'] ?? ''), 'kind' => (string) ($body['kind'] ?? ''),
                    'level' => (string) ($body['level'] ?? ''), 'content' => (string) ($body['content'] ?? ''), 'by' => $u['name'], 'role' => ROLES[$u['role']],
                    'files' => clean_files($body['files'] ?? [])];
            if (ob_on('gopy')) out(['ok' => true, 'result' => qg_feedback($args, (string) $u['name'])]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'GY-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'fbUpdate':
            if (!can($u, 'chienluoc')) out(['ok' => false, 'error' => 'Chỉ chị xử lý và chấm thưởng góp ý'], 403);
            $args = ['action' => 'fbUpdate', 'row' => (int) ($body['row'] ?? 0), 'by' => giver_name($u),
                'code' => mb_substr(trim((string) ($body['code'] ?? '')), 0, 30),
                'status' => mb_substr(trim((string) ($body['status'] ?? '')), 0, 20),
                'reply' => mb_substr(trim((string) ($body['reply'] ?? '')), 0, 2000)];
            if (isset($body['reward']) && $body['reward'] !== '') $args['reward'] = (int) $body['reward'];
            if (ob_on('gopy')) out(['ok' => true, 'result' => qg_update($args, giver_name($u))]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'request':
            if (!can($u, 'denghi')) out(['ok' => false, 'error' => 'Bạn chưa có quyền tạo phiếu'], 403);
            $args = ['action' => 'request', 'type' => (string) ($body['type'] ?? ''), 'amount' => (string) ($body['amount'] ?? ''),
                    'content' => (string) ($body['content'] ?? ''), 'due' => (string) ($body['due'] ?? ''), 'ref' => (string) ($body['ref'] ?? ''),
                    'project' => (string) ($body['project'] ?? ''), 'original' => (string) ($body['original'] ?? ''), 'by' => $u['name'],
                    'files' => clean_files($body['files'] ?? [], QT_FILES)];
            if (ob_on('thuchi')) out(['ok' => true, 'result' => qt_request($args, (string) $u['name'])]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'YC-DEMO', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'quickProof':
            if (!can($u, 'thuchi') && !can($u, 'taichinh')) out(['ok' => false, 'error' => 'Bạn chưa có quyền'], 403);
            try { out(['ok' => true, 'result' => qt_quick_proof(['code' => (string) ($body['code'] ?? ''), 'files' => clean_files($body['files'] ?? [], QT_FILES)], (string) $u['name'], can($u, 'taichinh') || ($u['role'] ?? '') === 'chi')]); }
            catch (RuntimeException $e) { out(['ok' => false, 'error' => $e->getMessage()], 400); }

        case 'reqProof':
            try {
                $rq = sx_row('req', (string) ($body['code'] ?? ''));
                if ($rq && !sx_can_touch($u, 'req', $rq)) out(['ok' => false, 'error' => 'Chỉ người lập phiếu này hoặc Tài chính thêm chứng từ được'], 403);
                out(['ok' => true, 'result' => qt_req_proof(['code' => (string) ($body['code'] ?? ''), 'files' => clean_files($body['files'] ?? [], QT_FILES)], (string) $u['name'])]);
            } catch (RuntimeException $e) { out(['ok' => false, 'error' => $e->getMessage()], 400); }

        // 21/12 chị dặn: chỉ chị sửa/xoá là đổi ngay; Tài chính, người tự nhập/tự lập phiếu sửa/xoá thì thành yêu cầu chờ chị duyệt
        case 'reqEdit':
        case 'quickEdit':
            try { out(['ok' => true, 'result' => sx_submit($u, $body + ['kind' => $action === 'quickEdit' ? 'quick' : 'req'])]); }
            catch (RuntimeException $e) { out(['ok' => false, 'error' => $e->getMessage()], 400); }

        case 'sxDecide':
            try { out(['ok' => true, 'result' => sx_decide($u, (string) ($body['id'] ?? ''), !empty($body['ok']), (string) ($body['note'] ?? ''))]); }
            catch (RuntimeException $e) { out(['ok' => false, 'error' => $e->getMessage()], 400); }

        case 'decide':
        case 'paid':
            if (!can($u, $action === 'paid' ? 'thanhtoan' : 'duyetchi')) out(['ok' => false, 'error' => 'Bạn chưa có quyền làm việc này'], 403);
            // Phiếu Tài chính đánh dấu Chờ chi: chỉ chị duyệt
            if ($action === 'decide' && ($body['decision'] ?? '') === 'Đồng ý' && ($u['role'] ?? '') !== 'chi' && ((ob_find('requests', 'Mã yêu cầu', (string) ($body['code'] ?? '')) ?? [])['Quyết định'] ?? '') === 'Chờ chi')
                out(['ok' => false, 'error' => 'Phiếu này đang Chờ chi (vượt mức quản lý được chi), chờ chị duyệt.'], 403);
            // Hạn mức duyệt chi (Phòng Nhân sự › Trao quyền): khoản lớn hơn hạn mức phải để chị duyệt
            if ($action === 'decide' && ($body['decision'] ?? '') === 'Đồng ý' && ($u['role'] ?? '') !== 'chi' && ($lim = qy_limit((string) $u['phone'])) !== null) {
                $rq = ob_find('requests', 'Mã yêu cầu', (string) ($body['code'] ?? ''));
                $amt = qt_amount($rq['Số tiền đề nghị'] ?? '');
                if (!$rq || $amt > $lim) out(['ok' => false, 'error' => 'Khoản ' . number_format($amt, 0, ',', '.') . 'đ vượt hạn mức duyệt của bạn (' . number_format($lim, 0, ',', '.') . 'đ). Để chị duyệt nha.'], 403);
            }
            $args = ['action' => $action, 'code' => (string) ($body['code'] ?? ''), 'decision' => (string) ($body['decision'] ?? ''),
                    'method' => (string) ($body['method'] ?? ''), 'by' => $u['name']];
            if (ob_on('thuchi')) out(['ok' => true, 'result' => qt_decide($action, $args, (string) $u['name'])]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => $body['code'] ?? '', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'incident':
            if (!can($u, 'suco') && !ve_can_report($u)) out(['ok' => false, 'error' => 'Bạn chưa có quyền ghi sự cố'], 403);
            $f = fn($k, $n = 300) => mb_substr(trim((string) ($body[$k] ?? '')), 0, $n);
            $args = ['action' => 'incident', 'kind' => $f('kind', 40), 'group' => $f('group', 40), 'source' => $f('source', 40),
                    'area' => $f('area', 40), 'areaName' => $f('areaName', 120), 'booking' => $f('booking', 40), 'content' => $f('content', 3000),
                    'level' => $f('level', 10), 'done' => $f('done', 1000), 'by' => $u['name'], 'role' => ROLES[$u['role']],
                    'files' => can($u, 'dinh_kem') ? clean_files($body['files'] ?? []) : []];
            if (ob_on('suco')) out(['ok' => true, 'result' => qc_incident($args, (string) $u['name'])]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => 'SC-DEMO', 'sent' => [], 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        case 'incidentUpdate':
            if (!can($u, 'suco_xuly')) out(['ok' => false, 'error' => 'Bạn chưa có quyền cập nhật sự cố'], 403);
            $args = ['action' => 'incidentUpdate', 'code' => (string) ($body['code'] ?? ''), 'status' => (string) ($body['status'] ?? ''),
                    'result' => mb_substr((string) ($body['result'] ?? ''), 0, 1000), 'by' => $u['name'],
                    'files' => can($u, 'dinh_kem') ? clean_files($body['files'] ?? []) : []];
            if (ob_on('suco')) out(['ok' => true, 'result' => qc_incident_update($args, (string) $u['name'])]);
            $r = cfg('api_url') ? api_call('POST', [], $args) : ['code' => $body['code'] ?? '', 'demo' => true];
            cache_stale();
            out(['ok' => true, 'result' => $r]);

        // 28/12 chị dặn: xin xoá, xin đổi trạng thái góp ý, sự cố; chỉ thành yêu cầu chờ chị (app/xin-doi.php)
        case 'xinDoi':
        case 'xdDecide':
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') break;
            try { out(['ok' => true, 'result' => $action === 'xinDoi' ? xd_submit($u, $body) : xd_decide($u, (string) ($body['id'] ?? ''), !empty($body['ok']), (string) ($body['note'] ?? ''))]); }
            catch (RuntimeException $e) { out(['ok' => false, 'error' => $e->getMessage()], 400); }

        // Lịch sử sửa (19/12): tab 🕘 Lịch sử của mỗi phòng. Chị dặn 19/12 13:22: chỉ chị thấy tab này.
        case 'lichsu':
        case 'lichsuDel':
            if (($u['role'] ?? '') !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị xem được lịch sử'], 403);
            $room = (string) ($_GET['room'] ?? $body['room'] ?? '');
            $groups = $room === 'all' ? null : (LS_VIEW[$room][0] ?? null);
            if ($room !== 'all' && !$groups) out(['ok' => false, 'error' => 'Không có phòng này'], 400);
            if ($action === 'lichsuDel') {
                $ids = is_array($body['ids'] ?? null) ? array_slice($body['ids'], 0, 5000) : [];
                $n = ls_delete($groups, $ids, !empty($body['all']), (int) ($body['days'] ?? 0));
                out(['ok' => true, 'deleted' => $n, 'names' => LS_ROOM_NAME] + ls_list($groups));
            }
            $st = jload('lichsu-sync', []);
            out(['ok' => true, 'names' => LS_ROOM_NAME, 'sync' => ['at' => $st['at'] ?? null, 'err' => $st['err'] ?? '']] + ls_list($groups));

        // Hàng chờ chung: tình trạng gửi về Sheets, chị bấm Gửi ngay hoặc bỏ dòng chưa gửi được
        case 'outbox':
            out(['ok' => true, 'outbox' => ob_status($u['role'] === 'chi')]);

        case 'obSync':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị bấm gửi ngay'], 403);
            if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
            $r = ob_sync(giver_name($u), 100);
            require_once __DIR__ . '/app/chienluoc.php';
            if (cl_load()['queue']) { try { $c = cl_sync(giver_name($u)); $r['n'] = (int) ($r['n'] ?? 0) + (int) ($c['n'] ?? 0); } catch (Throwable $e) { $r['err'] = ($r['err'] ?? '') ?: $e->getMessage(); } }
            // Gửi ngay cũng gửi luôn hàng chờ Phòng Sản phẩm (một file lên Drive)
            require_once __DIR__ . '/app/sanpham.php';
            try { if (sp_load()['queue']) { $sr = sp_sync(giver_name($u)); $r['n'] = ($r['n'] ?? 0) + ($sr['n'] ?? 0); } }
            catch (Throwable $e) { $r['err'] = trim(($r['err'] ?? '') . ' Phòng Sản phẩm: ' . $e->getMessage()); }
            // Gửi luôn lịch sử sửa về tab ẩn Lịch sử của các OS
            try { ls_sync(2); } catch (Throwable $e) { /* đợt sau gửi lại */ }
            out(['ok' => true, 'result' => $r, 'outbox' => ob_status(true)]);

        case 'obLog':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị xem được'], 403);
            require_once __DIR__ . '/app/chienluoc.php';
            require_once __DIR__ . '/app/marketing.php';
            require_once __DIR__ . '/app/sanpham.php';
            out(['ok' => true, 'history' => ob_history()]);

        // Dọn dữ liệu thử đợt 2 (chị dặn 19/12): xem trước, rồi chạy (chỉ chị)
        case 'donThu2':
        case 'donThu3':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị dọn được'], 403);
            require_once __DIR__ . '/app/don-thu-2.php';
            out(['ok' => true, 'run' => !empty($body['run']), 'removed' => dt2_run(!empty($body['run']), $action === 'donThu3' ? DT3 : [])]);

        // Dòng chưa gửi được: gửi lại một dòng (id) hoặc tất cả ('*', trừ dòng đã có bản mới hơn)
        case 'obRetry':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị gửi lại được'], 403);
            $n = ob_retry_failed((string) ($body['id'] ?? ''));
            out(['ok' => true, 'n' => $n, 'outbox' => ob_status(true)]);

        case 'obDrop':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị bỏ được'], 403);
            $id = (string) ($body['id'] ?? '');
            if (str_starts_with($id, 'cl:')) { require_once __DIR__ . '/app/chienluoc.php'; cl_drop(substr($id, 3)); } else ob_drop_failed($id);
            out(['ok' => true, 'outbox' => ob_status(true)]);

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
            foreach (users() as $p => $x) $list[] = ['phone' => $p, 'name' => $x['name'], 'role' => $x['role'], 'active' => !empty($x['active']), 'perms' => perms_of($x), 'depts' => depts_of($x), 'lang' => (string) ($x['lang'] ?? '')];
            out(['ok' => true, 'users' => $list, 'roles' => ROLES, 'perms' => PERMS, 'rolePerms' => ROLE_PERMS, 'roleDepts' => ROLE_DEPTS]);

        case 'saveUser':
            if (!can($u, 'quantri')) out(['ok' => false, 'error' => 'Bạn chưa có quyền quản trị'], 403);
            if (($body['role'] ?? '') === 'chi' && $u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị mới cấp vai trò quản trị'], 403);
            if (norm_phone((string) $body['phone']) === $u['phone'] && (($body['role'] ?? '') !== 'chi' || empty($body['active']))) {
                out(['ok' => false, 'error' => 'Không tự khoá hoặc hạ quyền tài khoản của chị'], 400);
            }
            // Chị dặn 24/12: người mới phải chọn rõ Tiếng Việt hay English
            if (!isset(users()[norm_phone((string) $body['phone'])]) && !in_array($body['lang'] ?? '', ['vi', 'en'], true)) out(['ok' => false, 'error' => 'Chọn ngôn ngữ cho người mới: Tiếng Việt hay English'], 400);
            save_user((string) $body['phone'], (string) $body['name'], (string) $body['role'], $body['pin'] ?? null, !empty($body['active']),
                isset($body['perms']) && is_array($body['perms']) ? array_map('strval', $body['perms']) : null,
                isset($body['depts']) && is_array($body['depts']) ? array_map('strval', $body['depts']) : null);
            if (isset($body['lang'])) ve_set_lang((string) $body['phone'], (string) $body['lang']);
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

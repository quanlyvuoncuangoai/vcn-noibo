<?php
declare(strict_types=1);
// Phòng Tài chính: đọc Financial OS (qua bộ đệm chung), lưu dự toán và gắn dự án trên web trước, Sheets nhận theo đợt.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/taichinh.php';
require __DIR__ . '/app/kiot.php';
require __DIR__ . '/app/pos.php';
require __DIR__ . '/app/suathuchi.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function tc_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    if (function_exists('refresh_after_reply')) refresh_after_reply();
    exit;
}

$u = current_user();
if (!$u) tc_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!can($u, 'taichinh')) tc_out(['ok' => false, 'error' => 'Bạn chưa có quyền vào Phòng Tài chính'], 403);
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) tc_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$by = giver_name($u);

try {
    switch ($a) {
        case 'data':
            start_session();
            $sd = sheet_data(!empty($_GET['refresh']));
            $d = [];
            foreach (['fin', 'kiot', 'requests', 'projects', 'tasks', 'depts', 'bookings', 'walkins'] as $k) $d[$k] = $sd[$k] ?? null;
            // Luồng chốt đoàn (Sale): bước cọc chờ Tài chính xác nhận. Tên khách theo mã Opportunity / CS-Customer ID.
            $d['flow'] = jload('close_flow', [])['rows'] ?? new stdClass();
            $names = [];
            foreach (($sd['pipeline'] ?? []) as $p) if (!empty($p['Opportunity ID'])) $names[$p['Opportunity ID']] = ['n' => $p['Khách hàng'] ?? '', 'v' => $p['Giá trị dự kiến'] ?? '', 'who' => $p['Phụ trách'] ?? ''];
            foreach (($sd['care'] ?? []) as $p) if (!empty($p['Customer ID'])) $names['CS-' . $p['Customer ID']] = ['n' => $p['Tên đơn vị'] ?? '', 'v' => '', 'who' => $p['Phụ trách'] ?? ''];
            $d['names'] = $names ?: new stdClass();
            // Bộ phận của từng người (để Chờ quyết nhanh ghi phiếu của phòng nào)
            $ppl = [];
            foreach (users() as $x) if (!empty($x['name'])) $ppl[$x['name']] = ($x['role'] ?? '') === 'chi' ? 'Quản lý' : implode(', ', depts_of($x));
            $d['ppl'] = $ppl ?: new stdClass();
            // Phiếu thu chi đã cấp số, cài đặt thuế (lưu trên web)
            $d['vouchers'] = jload('vouchers', ['list' => []])['list'] ?: new stdClass();
            $d['tax'] = jload('tax', []) ?: new stdClass();
            $d['sx'] = sx_list_for($u); // yêu cầu sửa, xoá thu chi chờ chị duyệt (data/sua_thuchi.json)
            // Quầy bán hàng trên web (thay KiotViet): hoá đơn 40 ngày, chốt quầy, Tài chính đã xem hoá đơn huỷ nào
            $d['pos'] = pos_recent() + ['seen' => jload('pos_seen', []) ?: new stdClass(), 'today' => pos_now()->format('Y-m-d')];
            // Khách lẻ: chỉ cần tiền, không cần số điện thoại
            if (is_array($d['walkins'])) $d['walkins'] = array_map(fn($w) => array_diff_key((array) $w, ['SĐT' => 1, 'Ghi chú khách' => 1]), $d['walkins']);
            // Đề nghị chi đầy đủ (không lọc theo người) vì phòng này là của chị và người được giao Tài chính
            $pend = [];
            foreach (ob_load()['queue'] as $it) if (in_array($it['room'] ?? '', ['taichinh', 'thuchi'], true)) $pend[] = (string) ($it['args']['code'] ?? '');
            tc_out(['ok' => true, 'data' => $d, 'at' => (int) ($sd['_at'] ?? 0), 'stale' => $sd['_stale'] ?? '', 'demo' => !empty($sd['_demo']),
                'pend' => array_values(array_filter(array_unique($pend))), 'outbox' => ob_status(($u['role'] ?? '') === 'chi'),
                'csrf' => $_SESSION['csrf'] ?? '', 'name' => $u['name'], 'by' => $by, 'perms' => perms_of($u), 'chi' => ($u['role'] ?? '') === 'chi', 'spendLimit' => qy_spend_limit()]);

        case 'sum':
            // Tóm tắt cho Các phòng và ô Chờ chị duyệt (Hôm nay): cọc chờ xác nhận, đề nghị chi, ngân sách, việc Tài chính, quầy
            $sd = sheet_data(false);
            $flow = jload('close_flow', [])['rows'] ?? [];
            $names = [];
            foreach (($sd['pipeline'] ?? []) as $p) if (!empty($p['Opportunity ID'])) $names[$p['Opportunity ID']] = $p['Khách hàng'] ?? '';
            foreach (($sd['care'] ?? []) as $p) if (!empty($p['Customer ID'])) $names['CS-' . $p['Customer ID']] = $p['Tên đơn vị'] ?? '';
            foreach (($sd['bookings'] ?? []) as $p) if (!empty($p['Booking ID'])) $names['BKC-' . $p['Booking ID']] = $p['Khách / đoàn'] ?? '';
            $coc = [];
            foreach ($flow as $cid => $r) {
                if (!is_array($r) || !empty($r['coc']['done'])) continue;
                if (empty($r['hd']['done']) && empty($r['coc']['info'])) continue;
                $i = $r['coc']['info'] ?? ($r['hd']['info'] ?? []);
                $coc[] = ['id' => (string) $cid, 'name' => $names[$cid] ?? (string) $cid, 'amt' => (int) preg_replace('/\D/', '', (string) ($i['amt'] ?? '0'))];
            }
            $req = ['wait' => [0, 0], 'ok' => [0, 0]];
            foreach (($sd['requests'] ?? []) as $x) {
                $q = (string) ($x['Quyết định'] ?? ''); $paid = preg_match('/đã thanh toán/iu', (string) ($x['Thanh toán'] ?? ''));
                $v = (int) preg_replace('/\D/', '', (string) ($x['Số tiền đề nghị'] ?? '0'));
                if (preg_match('/từ chối|không/iu', $q)) continue;
                if ($q === 'Đồng ý') { if (!$paid) { $req['ok'][0]++; $req['ok'][1] += $v; } }
                else { $req['wait'][0]++; $req['wait'][1] += $v; }
            }
            $bud = 0; $ft = 0;
            foreach (($sd['tasks'] ?? []) as $t) {
                $open = !preg_match('/hoàn thành|đã hủy/iu', (string) ($t['Trạng thái'] ?? ''));
                if (!$open) continue;
                if (preg_match('/^Đề xuất ngân sách/iu', (string) ($t['Công việc'] ?? ''))) $bud++;
                elseif (($t['Bộ phận'] ?? '') === 'Tài chính') $ft++;
            }
            $ku = 0;
            foreach (($sd['kiot']['log'] ?? []) as $l) if (trim((string) ($l['Tài chính xem'] ?? '')) === '') $ku++;
            // Quầy noibo: hoá đơn huỷ chưa ai xem + ngày đã qua có bán mà chưa chốt quầy
            $pr = pos_recent(); $pc = pos_closes(); $ps = jload('pos_seen', []); $open = []; $today = pos_now()->format('Y-m-d');
            foreach ($pr['bills'] as $pb) {
                if (($pb['st'] ?? '') === 'void' && empty($ps[$pb['no']])) $ku++;
                if (($pb['day'] ?? '') < $today && empty($pc[$pb['day']]['at'])) $open[$pb['day']] = 1;
            }
            $ku += count($open);
            tc_out(['ok' => true, 'data' => ['coc' => $coc, 'req' => $req, 'bud' => $bud, 'tasks' => $ft, 'kiot' => $ku]]);

        case 'plan':
            if (!$post) break;
            if (!ob_on('taichinh')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            tc_out(['ok' => true, 'result' => qf_plan($b, $by)]);

        case 'tag':
            if (!$post) break;
            if (!ob_on('taichinh')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            tc_out(['ok' => true, 'result' => qf_tag($b, $by)]);

        case 'acc':
            if (!$post) break;
            if (!ob_on('taichinh')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            tc_out(['ok' => true, 'result' => qf_acc($b, $by)]);

        case 'voucher':
            if (!$post) break;
            tc_out(['ok' => true, 'result' => qf_voucher_issue($b, $by)]);

        case 'voucherNew':
            if (!$post) break;
            if (!ob_on('thuchi')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            tc_out(['ok' => true, 'result' => qf_voucher_new($b, $by)]);

        case 'taxSave':
            if (!$post) break;
            if (($u['role'] ?? '') !== 'chi') tc_out(['ok' => false, 'error' => 'Chỉ chị sửa cài đặt thuế'], 403);
            tc_out(['ok' => true, 'result' => qf_tax_save($b)]);

        case 'kiotFile':
            // File Excel "Danh sách hoá đơn" xuất từ KiotViet → Apps Script so với lần trước, ghi nhật ký sửa/xoá
            if (!$post) break;
            if (!cfg('api_url')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            if (empty($_FILES['file'])) tc_out(['ok' => false, 'error' => 'Chưa chọn file'], 400);
            $r = kiot_file_import($_FILES['file'], $by);
            sheet_fetch(); // lấy số mới ngay để quầy thấy
            tc_out(['ok' => true, 'result' => $r]);

        case 'kiotSync':
            if (!$post) break;
            if (!cfg('api_url')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $r = api_call('POST', [], ['action' => 'kiotSync', 'from' => (string) ($b['from'] ?? ''), 'to' => (string) ($b['to'] ?? ''), 'by' => $by]);
            sheet_fetch();
            tc_out(['ok' => true, 'result' => $r]);

        case 'kiotCount':
            if (!$post) break;
            if (!ob_on('taichinh')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            tc_out(['ok' => true, 'result' => kiot_count($b, $by)]);

        case 'posSeen':
            // Tài chính đánh dấu đã xem một hoá đơn quầy bị huỷ
            if (!$post) tc_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $no = (string) ($b['no'] ?? '');
            if (!preg_match('/^HD-\d{6}-\d{3}$/', $no)) tc_out(['ok' => false, 'error' => 'Số hoá đơn không đúng'], 400);
            $seen = pos_lock(function () use ($no, $by) { $x = jload('pos_seen', []); $x[$no] = $by . ' · ' . pos_now()->format('d/m/Y H:i'); jsave('pos_seen', $x); return $x[$no]; });
            tc_out(['ok' => true, 'seen' => $seen]);

        case 'kiotSeen':
            if (!$post) break;
            if (!ob_on('taichinh')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            tc_out(['ok' => true, 'result' => kiot_seen($b, $by)]);

        case 'tagMany':
            // Gắn hàng loạt: mỗi khoản một dòng hàng chờ như gắn từng khoản
            if (!$post) break;
            if (!ob_on('taichinh')) tc_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $items = array_slice(is_array($b['items'] ?? null) ? $b['items'] : [], 0, 200);
            $ok = 0; $err = [];
            foreach ($items as $it) {
                try { qf_tag(is_array($it) ? $it : [], $by); $ok++; } catch (Throwable $e) { $err[] = ($it['code'] ?? '?') . ': ' . $e->getMessage(); }
            }
            tc_out(['ok' => true, 'result' => ['done' => $ok, 'errors' => $err]]);
    }
    tc_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
} catch (Throwable $e) {
    tc_out(['ok' => false, 'error' => $e->getMessage()], 500);
}

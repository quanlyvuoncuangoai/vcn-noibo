<?php
declare(strict_types=1);
// Phòng Nhân sự: đọc People OS riêng (không qua bộ đệm chung), lưu trên web trước, People OS nhận theo đợt (hàng chờ chung, phòng 'nhansu').
// Ai đăng nhập cũng mở được phần "Của tôi" (hồ sơ, đánh giá đã duyệt, lương đã duyệt, đào tạo, đơn nghỉ việc).
// Phòng Nhân sự (phong_nhansu) thấy cả nhà; lương chỉ ai có nhansu_luong; Vận hành (nhansu_hnv) chỉ thấy hoạt náo viên.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/nhansu.php';
require __DIR__ . '/app/daotao.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function ns_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

$u = current_user();
if (!$u) ns_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) ns_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$by = giver_name($u);
$chi = ($u['role'] ?? '') === 'chi';
$full = can($u, 'phong_nhansu');
$luong = can($u, 'nhansu_luong');
$hnv = can($u, 'nhansu_hnv') || $full;
$pick = fn(array $r, array $cols) => array_intersect_key($r, array_flip(array_merge($cols, ['_k', '_web'])));
$need = function (bool $ok, string $msg) { if (!$ok) ns_out(['ok' => false, 'error' => $msg], 403); };

try {
    if ($post && !cfg('api_url')) ns_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
    switch ($a) {
        case 'data':
            start_session();
            $d = ns_data(!empty($_GET['refresh']));
            $staff = $d['staff'] ?? [];
            $me = ns_me($u, $staff);
            $myId = (string) ($me['Mã nhân sự'] ?? '');
            $mine = fn(array $rows) => array_values(array_filter($rows, fn($r) => $myId !== '' && ($r['Mã nhân sự'] ?? '') === $myId));
            $o = ['pos' => $d['pos'] ?? [], 'tc' => $d['tc'] ?? new stdClass(), 'train' => dt_merge($d['train'] ?? [])];
            $o['me'] = $me;
            $o['my'] = [
                'evals' => array_values(array_filter($mine($d['evals'] ?? []), fn($r) => ($r['Phê duyệt'] ?? '') === 'Đã duyệt')),
                'pay' => array_map(fn($r) => $pick($r, ['Tháng', 'Mức áp dụng (đ) · tự lấy', 'Công tính lương', 'Lương theo công (đ)', 'Bonus cao điểm (đ)', 'Thưởng kết quả duyệt (đ)',
                    'Phụ cấp / bổ sung duyệt (đ)', 'Tổng trước khoản trừ (đ)', 'Tạm ứng (đ)', 'Khoản trừ khác hợp lệ (đ)', 'Còn lại ước tính (đ)']),
                    array_values(array_filter($mine($d['pay'] ?? []), fn($r) => ($r['Duyệt đầu vào lương'] ?? '') === 'Đã duyệt'))),
                'att' => $mine($d['att'] ?? []),
                'trainLog' => $mine($d['trainLog'] ?? []),
                'quit' => $mine($d['quit'] ?? []),
                // Tab Học & thưởng (chị dặn 19/12): mỗi người thấy thưởng của bộ phận mình đang áp dụng và khoản trả thêm của mình
                'extra' => array_map(fn($r) => $pick($r, ['Mã khoản', 'Kỳ lương', 'Loại khoản', 'Mục lớn', 'Mục chi tiết', 'Số tiền (đ)', 'Trạng thái duyệt']), $mine($d['extra'] ?? [])),
            ];
            $myDept = '';
            foreach (($d['pos'] ?? []) as $p) if (($p['code'] ?? '') !== '' && ($p['code'] ?? '') === ($me['Mã vị trí chính'] ?? '')) { $myDept = (string) (($p['dept'] ?? '') ?: ($p['name'] ?? '')); break; }
            $o['my']['dept'] = $myDept;
            $o['my']['bonus'] = array_values(array_filter($d['bonus'] ?? [], fn($r) => $myDept !== '' && ($r['Bộ phận'] ?? '') === $myDept && ($r['Trạng thái'] ?? '') === 'Đang áp dụng'));
            $o['my']['policy'] = preg_match('/sale|kinh doanh|booking/iu', $myDept) ? array_values(array_filter($d['policy'] ?? [], fn($r) => !preg_match('/ngưng|dừng|bỏ/iu', (string) ($r['Trạng thái'] ?? '')))) : [];
            if ($full) {
                $o['staff'] = $luong ? $staff : array_map(fn($s) => array_diff_key($s, array_flip(NS_PAY_STAFF)), $staff);
                foreach (['evals', 'att', 'trainLog', 'quit'] as $k) $o[$k] = $d[$k] ?? [];
                $sd = sheet_data(false);
                $o['leaves'] = $sd['leaves'] ?? [];
                // Việc từng người (Task OS) để xem khi đánh giá: chỉ cột cần
                $o['tasks'] = array_map(fn($t) => array_intersect_key($t, array_flip(['Mã', 'Bộ phận', 'Công việc', 'Người làm', 'Trạng thái', 'Hạn', 'Cập nhật lúc', 'Báo cáo kết quả'])), $sd['tasks'] ?? []);
                $o['incidents'] = array_map(fn($t) => array_intersect_key($t, array_flip(['Mã', 'Ngày', 'Loại', 'Mô tả', 'Người ghi', 'Người liên quan', 'Trạng thái'])), $sd['incidents'] ?? []);
            } elseif ($hnv) {
                $o['staff'] = array_values(array_map(fn($s) => $pick($s, ['Mã nhân sự', 'Họ và tên', 'Mã vị trí chính', 'Tên vị trí', 'Số điện thoại', 'Ngày bắt đầu', 'Trạng thái', 'Ghi chú cần thiết', 'Tình trạng đào tạo', 'Lộ trình đào tạo thêm', '_hnvTab']),
                    array_filter($staff, 'ns_is_hnv')));
                $o['trainLog'] = array_values(array_filter($d['trainLog'] ?? [], fn($r) => ($r['Mã vị trí'] ?? '') === 'VT05'));
            }
            if ($luong) {
                $o['pay'] = $d['pay'] ?? [];
                $o['extra'] = $d['extra'] ?? [];
                $o['policy'] = $d['policy'] ?? [];
                $o['bonus'] = $d['bonus'] ?? [];
            }
            $o['codes'] = ['NS' => ns_next_code('NS', $staff), 'HNV' => ns_next_code('HNV', $staff), 'TV' => ns_next_code('TV', $staff)];
            ns_out(['ok' => true, 'data' => $o, 'at' => $d['_at'], 'stale' => $d['_stale'] ?? '', 'pend' => $d['_pend'], 'csrf' => $_SESSION['csrf'] ?? '',
                'name' => $u['name'], 'by' => $by, 'chi' => $chi, 'can' => ['full' => $full, 'luong' => $luong, 'hnv' => $hnv, 'chi' => $chi], 'live' => (bool) cfg('api_url')]);

        case 'save':
            if (!$post) break;
            $kind = (string) ($b['kind'] ?? '');
            $key = array_map('strval', (array) ($b['key'] ?? []));
            $in = (array) ($b['cols'] ?? []);
            $allow = NS_COLS[$kind] ?? null;
            $need($allow !== null, 'Loại không đúng');
            if ($kind === 'att') for ($i = 1; $i <= 31; $i++) $allow[] = (string) $i;
            $d = ns_data(false); $staff = $d['staff'] ?? [];
            $sid = (string) ($key['Mã nhân sự'] ?? ($in['Mã nhân sự'] ?? ''));
            $person = null; foreach ($staff as $s) if (($s['Mã nhân sự'] ?? '') === $sid) $person = $s;
            switch ($kind) {
                case 'person':
                    $need(preg_match('/^(NS|HNV|TV)-\d{3,}$/', $sid) === 1, 'Mã nhân sự dạng NS-007, HNV-001, TV-001');
                    $isHnv = str_starts_with($sid, 'HNV-') || ($in['Mã vị trí chính'] ?? ($person['Mã vị trí chính'] ?? '')) === 'VT05';
                    $need($full || ($hnv && $isHnv && (!$person || ns_is_hnv($person))), 'Bạn chỉ thêm, sửa được hoạt náo viên');
                    if (!$person) $need(trim((string) ($in['Họ và tên'] ?? '')) !== '', 'Ghi họ tên');
                    if (ns_pkind($sid) === 'hnv') { $kind = 'hnv'; $allow = NS_COLS['hnv']; $in['Cập nhật lúc'] = ob_stamp(); break; }
                    if ($luong) $allow = array_merge($allow, NS_COLS['personPay']);
                    break;
                case 'bonus':
                    $need($luong, 'Bạn chưa có quyền lương');
                    $need(preg_match('/^TB-\d{3,}$/', (string) ($key['Mã'] ?? '')) === 1, 'Mã dạng TB-001');
                    $need(trim((string) ($in['Bộ phận'] ?? '')) !== '' && trim((string) ($in['Nội dung'] ?? '')) !== '', 'Ghi bộ phận và nội dung');
                    $need(in_array($in['Trạng thái'] ?? '', ['Nháp', 'Đang áp dụng', 'Ngưng'], true), 'Trạng thái không đúng');
                    if (($in['Trạng thái'] ?? '') === 'Đang áp dụng') $need($chi, 'Chỉ chị chốt áp dụng chính sách');
                    $in['Người cập nhật'] = $by; $in['Cập nhật lúc'] = ob_stamp();
                    break;
                case 'eval':
                    $need($full, 'Chỉ Phòng Nhân sự đánh giá');
                    $need((bool) $person, 'Không thấy mã nhân sự');
                    foreach (['Điểm TC1', 'Điểm TC2', 'Điểm TC3', 'Điểm TC4', 'Điểm TC5'] as $c)
                        if (isset($in[$c]) && $in[$c] !== '' && !in_array((int) $in[$c], [1, 2, 3, 4, 5], true)) $need(false, 'Điểm từ 1 đến 5');
                    if (($in['Phê duyệt'] ?? '') === 'Đã duyệt') { $need($chi, 'Chỉ chị duyệt đánh giá'); $in['Người duyệt'] = $by; $in['Ngày duyệt'] = ob_now()->format('d/m/Y'); }
                    if (isset($in['Phê duyệt'])) $need(in_array($in['Phê duyệt'], ['Nháp', 'Chờ duyệt', 'Đã duyệt', 'Trả lại'], true), 'Trạng thái duyệt không đúng');
                    if (empty($in['Người đánh giá'])) $in['Người đánh giá'] = $by;
                    break;
                case 'att':
                    $need($full, 'Chỉ Phòng Nhân sự chấm công');
                    $need((bool) $person, 'Không thấy mã nhân sự');
                    for ($i = 1; $i <= 31; $i++) if (isset($in[(string) $i])) $need(in_array($in[(string) $i], NS_ATT_CODES, true), 'Ký hiệu công chỉ L, N, O, P, V');
                    if (isset($in['Duyệt tháng'])) $need(in_array($in['Duyệt tháng'], ['', 'Chờ xác nhận', 'Đã đối chiếu', 'Đã duyệt'], true), 'Trạng thái không đúng');
                    if (($in['Duyệt tháng'] ?? '') === 'Đã duyệt') { $need($chi, 'Chỉ chị duyệt chấm công tháng'); $in['Ngày duyệt'] = ob_now()->format('d/m/Y'); }
                    if (empty($in['Người xác nhận'])) $in['Người xác nhận'] = $by;
                    break;
                case 'pay':
                    $need($luong, 'Bạn chưa có quyền lương');
                    $need((bool) $person, 'Không thấy mã nhân sự');
                    if (($in['Duyệt đầu vào lương'] ?? '') === 'Đã duyệt') { $need($chi, 'Chỉ chị duyệt lương'); $in['Người duyệt'] = $by; $in['Ngày duyệt'] = ob_now()->format('d/m/Y'); }
                    if (isset($in['Cách bonus cao điểm'])) $need(in_array($in['Cách bonus cao điểm'], ['', 'Không có', 'Số tiền duyệt', 'Đơn giá × đơn vị'], true), 'Cách bonus không đúng');
                    break;
                case 'extra':
                    $need($luong, 'Bạn chưa có quyền lương');
                    $need(preg_match('/^PT-\d{4,}$/', (string) ($key['Mã khoản'] ?? '')) === 1, 'Mã khoản dạng PT-0001');
                    $need((bool) $person, 'Chọn người');
                    $need(preg_match('/^20\d{2}-(0[1-9]|1[0-2])$/', (string) ($in['Kỳ lương'] ?? '')) === 1, 'Kỳ lương dạng 2026-12');
                    $need(in_array($in['Loại khoản'] ?? '', ['Thưởng', 'Trả thêm'], true), 'Chọn loại khoản');
                    if (($in['Trạng thái duyệt'] ?? '') === 'Đã duyệt') $need($chi, 'Chỉ chị duyệt khoản trả thêm');
                    break;
                default:
                    $need(false, 'Loại không đúng');
            }
            $cols = array_intersect_key($in, array_flip($allow));
            if ($kind === 'person' && !$person) {
                $cols += ['Trạng thái' => 'Đang làm'];
            }
            if (in_array($kind, ['eval', 'att', 'pay'], true)) $need(preg_match('/^(0?[1-9]|1[0-2])\/20\d{2}$/', (string) ($key['Tháng'] ?? '')) === 1, 'Tháng dạng 12/2026');
            ns_out(['ok' => true, 'result' => ns_save($kind, $key, $cols, $by)]);

        case 'evalNote':
            // Nhân viên ghi ý kiến vào đánh giá của chính mình
            if (!$post) break;
            $d = ns_data(false); $me = ns_me($u, $d['staff'] ?? []);
            $need((bool) $me, 'Chưa thấy hồ sơ của bạn trong People OS, nhờ chị kiểm tên');
            $m = (string) ($b['month'] ?? '');
            ns_out(['ok' => true, 'result' => ns_save('eval', ['Tháng' => $m, 'Mã nhân sự' => $me['Mã nhân sự']], ['Ý kiến nhân sự' => (string) ($b['note'] ?? '')], $by, true)]);

        case 'img':
            // Ảnh bước đào tạo (ai đăng nhập cũng xem được)
            $f = (string) ($_GET['f'] ?? '');
            if (!preg_match('/^[a-f0-9]{20}\.jpg$/', $f) || !is_file(DATA . '/daotao-img/' . $f)) { http_response_code(404); exit; }
            header('Content-Type: image/jpeg'); header('Cache-Control: private, max-age=604800');
            readfile(DATA . '/daotao-img/' . $f); exit;

        case 'pathImg':
            if (!$post) break;
            $need($full || $chi, 'Chỉ Phòng Nhân sự sửa chương trình đào tạo');
            ns_out(['ok' => true, 'url' => dt_img_save((string) ($b['data'] ?? ''))]);

        case 'path':
        case 'pathDel':
            // Chương trình đào tạo: Phòng Nhân sự thêm, sửa, xoá chặng (chị dặn 19/12)
            if (!$post) break;
            $need($full || $chi, 'Chỉ Phòng Nhân sự sửa chương trình đào tạo');
            $d = ns_data(false);
            $r = $a === 'pathDel' ? dt_del(strtoupper((string) ($b['vt'] ?? '')), (string) ($b['step'] ?? ''), $by) : dt_save($b, $d['train'] ?? [], $by);
            ns_out(['ok' => true, 'result' => $r]);

        case 'train':
            // Tích đã học (nhân viên tự tích phần của mình) hoặc xác nhận đạt (Phòng Nhân sự / người kèm, chị)
            if (!$post) break;
            $d = ns_data(false); $staff = $d['staff'] ?? [];
            $sid = (string) ($b['ns'] ?? '');
            $person = null; foreach ($staff as $s) if (($s['Mã nhân sự'] ?? '') === $sid) $person = $s;
            $need((bool) $person, 'Không thấy mã nhân sự');
            $me = ns_me($u, $staff);
            $self = $me && ($me['Mã nhân sự'] ?? '') === $sid;
            $vt = (string) ($b['vt'] ?? ''); $step = (string) ($b['step'] ?? '');
            $row = null; foreach (dt_merge($d['train'] ?? []) as $t) if ($t['vt'] === $vt && (string) $t['step'] === $step) $row = $t;
            $need((bool) $row, 'Không thấy chặng đào tạo');
            $code = $sid . '|' . $vt . '-' . $step;
            $cur = null; foreach (($d['trainLog'] ?? []) as $t) if (($t['Mã'] ?? '') === $code) $cur = $t;
            $cols = ['Mã nhân sự' => $sid, 'Họ và tên' => (string) ($person['Họ và tên'] ?? ''), 'Mã vị trí' => $vt, 'Chặng' => $step, 'Năng lực' => (string) $row['skill'], 'Cập nhật lúc' => ob_stamp()];
            $res = (string) ($b['result'] ?? '');
            if ($res === 'Đã học' || $res === '') {
                $need($self || $full, 'Chỉ chính người học tự tích');
                $cols['Nhân viên tích'] = $res === '' ? '' : ($self ? $u['name'] : $by) . ' · ' . ob_stamp();
                if (!$cur || !in_array($cur['Kết quả'] ?? '', ['Đạt'], true)) $cols['Kết quả'] = $res === '' ? 'Chưa học' : 'Đã học, chờ xác nhận';
            } else {
                $need($full || ($hnv && $vt === 'VT05'), 'Chỉ người kèm, Phòng Nhân sự xác nhận');
                $need(in_array($res, ['Đạt', 'Chưa đạt', 'Học lại'], true), 'Kết quả không đúng');
                $cols['Kết quả'] = $res; $cols['Người xác nhận'] = $by . ' · ' . ob_stamp();
            }
            if (isset($b['note'])) $cols['Ghi chú'] = (string) $b['note'];
            ns_out(['ok' => true, 'result' => ns_save('train', ['Mã' => $code], $cols, $by)]);

        case 'quit':
            // Đơn nghỉ việc: ai cũng gửi được cho mình; Phòng Nhân sự gửi thay được
            if (!$post) break;
            $d = ns_data(false); $staff = $d['staff'] ?? [];
            $sid = (string) ($b['ns'] ?? '');
            $me = ns_me($u, $staff);
            if ($sid === '') $sid = (string) ($me['Mã nhân sự'] ?? '');
            $person = null; foreach ($staff as $s) if (($s['Mã nhân sự'] ?? '') === $sid) $person = $s;
            $need((bool) $person, 'Chưa thấy hồ sơ của bạn trong People OS, nhờ chị kiểm tên');
            $need($full || ($me && ($me['Mã nhân sự'] ?? '') === $sid), 'Chỉ gửi đơn của chính mình');
            $last = (string) ($b['last'] ?? '');
            $dt = DateTime::createFromFormat('!d/m/Y', $last, new DateTimeZone('Asia/Ho_Chi_Minh'));
            $need((bool) $dt, 'Chọn ngày làm cuối');
            $reason = trim((string) ($b['reason'] ?? ''));
            $need(mb_strlen($reason) >= 3, 'Ghi lý do giúp nha');
            $code = 'NV-' . ob_now()->format('ymd-His');
            ns_out(['ok' => true, 'result' => ns_save('quit', ['Mã' => $code], ['Mã nhân sự' => $sid, 'Họ và tên' => (string) $person['Họ và tên'], 'Ngày làm cuối' => $dt->format('d/m/Y'),
                'Lý do' => $reason, 'Bàn giao' => (string) ($b['handover'] ?? ''), 'Trạng thái' => 'Chờ duyệt', 'Gửi lúc' => ob_stamp()], $by)]);

        case 'quitDecide':
            if (!$post) break;
            $d = ns_data(false);
            $q = null; foreach (($d['quit'] ?? []) as $x) if (($x['Mã'] ?? '') === ($b['code'] ?? '')) $q = $x;
            $need((bool) $q, 'Không thấy đơn');
            $st = (string) ($b['status'] ?? '');
            $me = ns_me($u, $d['staff'] ?? []);
            $own = $me && ($me['Mã nhân sự'] ?? '') === ($q['Mã nhân sự'] ?? '') && $st === 'Đã rút' && ($q['Trạng thái'] ?? '') === 'Chờ duyệt';
            $need($chi || $own, 'Chỉ chị duyệt đơn nghỉ việc');
            $need(in_array($st, ['Đã duyệt', 'Không duyệt', 'Đã rút', 'Đã nghỉ'], true), 'Trạng thái không đúng');
            $r = ns_save('quit', ['Mã' => (string) $q['Mã']], ['Trạng thái' => $st, 'Người duyệt' => $by . ' · ' . ob_stamp(), 'Ghi chú duyệt' => (string) ($b['note'] ?? '')], $by, true);
            // Duyệt xong: hồ sơ ghi ngày kết thúc; đã nghỉ thì trạng thái Đã nghỉ
            if (in_array($st, ['Đã duyệt', 'Đã nghỉ'], true)) ns_save(ns_pkind((string) $q['Mã nhân sự']), ['Mã nhân sự' => (string) $q['Mã nhân sự']], ['Ngày kết thúc' => (string) $q['Ngày làm cuối']] + ($st === 'Đã nghỉ' ? ['Trạng thái' => 'Đã nghỉ'] : []), $by, true);
            ns_out(['ok' => true, 'result' => $r]);
    }
    ns_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
} catch (Throwable $e) {
    ns_out(['ok' => false, 'error' => $e->getMessage()], 400);
}

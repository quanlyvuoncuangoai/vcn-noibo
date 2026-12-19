<?php
declare(strict_types=1);
// Phòng Sản phẩm: lưu thay đổi trên web và gửi đợt lên Drive. Phải đăng nhập và có quyền 'sanpham'; chỉ chị gửi đợt.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/viec.php';
require __DIR__ . '/app/sanpham.php';
require __DIR__ . '/app/marketing.php';
require_once __DIR__ . '/app/chienluoc.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function sp_out(array $d, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

$u = current_user();
if (!$u) sp_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!can($u, 'sanpham')) sp_out(['ok' => false, 'error' => 'Bạn chưa có quyền vào Phòng Sản phẩm'], 403);
$isChi = ($u['role'] ?? '') === 'chi';
$a = $_GET['a'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !csrf_ok()) sp_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$body = json_decode((string) file_get_contents('php://input'), true) ?: [];

try {
    switch ($a) {
        case 'state':
            start_session();
            sp_out(['ok' => true, 'state' => sp_load()['state'], 'csrf' => $_SESSION['csrf'] ?? '', 'isChi' => $isChi, 'name' => $u['name']]);

        case 'set':
        case 'del':
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $col = (string) ($body['col'] ?? '');
            $id = (string) ($body['id'] ?? '');
            if (!in_array($col, SP_COLS, true) || !preg_match('/^[\w.:-]{1,80}$/u', $id)) sp_out(['ok' => false, 'error' => 'Dữ liệu không hợp lệ'], 400);
            $data = null;
            if ($a === 'set') {
                $data = $body['data'] ?? null;
                if (!is_array($data) || strlen((string) json_encode($data, JSON_UNESCAPED_UNICODE)) > 60000) sp_out(['ok' => false, 'error' => 'Nội dung quá lớn'], 400);
            }
            sp_write($col, $id, $data, (string) $u['name']);
            sp_out(['ok' => true]);

        case 'projEdit':
        case 'projDel':
            // 19/12 chị dặn: chỉ chị (founder) sửa và xoá dự án, ở mọi phòng. Đi chung hàng chờ Phòng Chiến lược → Strategy OS.
            if (!$isChi) sp_out(['ok' => false, 'error' => 'Chỉ chị sửa, xoá được dự án'], 403);
            $code = (string) ($body['code'] ?? '');
            if ($a === 'projDel') { cl_proj_del($code, mb_substr(trim((string) ($body['name'] ?? '')), 0, 200), giver_name($u)); sp_out(['ok' => true]); }
            if (!preg_match('/^\d{4}-C\d{2,3}$/', $code)) sp_out(['ok' => false, 'error' => 'Mã dự án không đúng'], 400);
            $in = is_array($body['fields'] ?? null) ? $body['fields'] : [];
            $pb = ['code' => $code];
            foreach (['name', 'out', 'kpi', 'owner', 'status'] as $k) if (isset($in[$k])) $pb[$k] = mb_substr(trim((string) $in[$k]), 0, 3000);
            foreach (['start', 'end'] as $k) if (isset($in[$k])) { $v = trim((string) $in[$k]); $pb[$k] = preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) ? "$m[3]/$m[2]/$m[1]" : (preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $v) ? $v : ''); }
            if (count($pb) < 2) sp_out(['ok' => false, 'error' => 'Chưa có gì thay đổi'], 400);
            sp_out(['ok' => true, 'item' => cl_put('projEdit', $pb, giver_name($u))]);

        case 'links':
            // Dự án thật (Strategy OS) và việc Task OS gắn sản phẩm (ghi chú có "SP: mã") hoặc gắn mã dự án, đọc từ bộ đệm chung
            $sd = cl_overlay(sheet_data(false)); // ghép phần chị vừa sửa còn chờ gửi Sheets
            $pj = array_values(array_filter(array_map(fn($p) => ['code' => (string) ($p['Project ID'] ?? ''), 'name' => (string) ($p['Tên dự án chiến lược'] ?? ''), 'st' => (string) ($p['Trạng thái kế hoạch'] ?? ''), 'end' => (string) ($p['Kết thúc dự kiến'] ?? ''), 'rooms' => (string) ($p['Bộ phận đã phân công'] ?? ''),
                'start' => (string) ($p['Bắt đầu dự kiến'] ?? ''), 'goal' => (string) ($p['Mục đích và đầu ra'] ?? ''), 'kpi' => (string) ($p['KPI'] ?? ''), 'owner' => (string) ($p['Người chủ trì'] ?? '')], $sd['projects'] ?? []), fn($p) => $p['code'] !== ''));
            $tk = [];
            foreach (($sd['tasks'] ?? []) as $t) {
                $note = (string) ($t['Ghi chú'] ?? '');
                if (($t['Mã dự án'] ?? '') === '' && strpos($note, 'SP:') === false && ($t['Bộ phận'] ?? '') !== 'Sản phẩm') continue;
                if (($t['Loại'] ?? '') === 'Chờ duyệt' && !$isChi) continue;
                $o = [];
                foreach (['Mã', 'Bộ phận', 'Công việc', 'Người làm', 'Trạng thái', 'Hạn', 'Mã dự án'] as $k) $o[$k] = (string) ($t[$k] ?? '');
                $o['Ghi chú'] = mb_substr($note, 0, 400);
                $tk[] = $o;
            }
            $dp = array_map(fn($d) => ['d' => (string) ($d['Bộ phận'] ?? ''), 'ns' => (string) ($d['Nhân sự'] ?? '')], $sd['depts'] ?? []);
            sp_out(['ok' => true, 'projects' => $pj, 'tasks' => $tk, 'depts' => $dp, 'canAdd' => can($u, 'giao_viec')]);

        case 'taskAdd':
            // Giao việc cho sản phẩm: vào hàng chờ Phòng Việc (hiện ngay trong Task OS trên web, Sheets nhận theo đợt 30 phút)
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if (!can($u, 'giao_viec')) sp_out(['ok' => false, 'error' => 'Bạn chưa có quyền giao việc'], 403);
            $in = is_array($body['fields'] ?? null) ? $body['fields'] : [];
            $f = [];
            foreach (['Bộ phận', 'Công việc', 'Kết quả cần đạt', 'Người làm', 'Hạn', 'Ghi chú', 'Mã dự án'] as $k) if (isset($in[$k])) $f[$k] = trim((string) $in[$k]);
            $mine = depts_of($u);
            if (isset($f['Bộ phận']) && $mine && !in_array($f['Bộ phận'], $mine, true)) sp_out(['ok' => false, 'error' => 'Bạn chỉ giao việc cho bộ phận ' . implode(', ', $mine)], 403);
            if (ob_on('viec')) sp_out(['ok' => true, 'result' => qv_add($f, giver_name($u))]);
            if (!cfg('api_url')) sp_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $r = api_call('POST', [], ['action' => 'addTask', 'fields' => qv_fields($f), 'by' => giver_name($u)]);
            cache_stale();
            sp_out(['ok' => true, 'result' => $r]);

        case 'folder':
            // Tạo (hoặc mở lại) thư mục hồ sơ của sản phẩm trên Drive, kèm 6 ngăn; lưu link trên web
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if (!cfg('api_url')) sp_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $id = (string) ($body['id'] ?? '');
            if (!preg_match('/^[A-Za-z0-9:_-]{2,40}$/', $id)) sp_out(['ok' => false, 'error' => 'Mã sản phẩm không hợp lệ'], 400);
            @set_time_limit(120);
            if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
            $r = api_call('POST', [], ['action' => 'spFolder', 'code' => $id, 'name' => mb_substr((string) ($body['name'] ?? ''), 0, 120), 'fid' => (string) ($body['fid'] ?? '')]);
            $rec = ['id' => (string) ($r['id'] ?? ''), 'url' => (string) ($r['url'] ?? ''), 'name' => (string) ($r['name'] ?? ''), 'subs' => $r['subs'] ?? [], 'top' => (int) ($r['top'] ?? 0), 'at' => time() * 1000];
            if ($rec['id'] === '') sp_out(['ok' => false, 'error' => 'Drive không trả thư mục'], 500);
            sp_write('folders', $id, $rec, (string) $u['name']);
            sp_out(['ok' => true, 'folder' => $rec, 'made' => !empty($r['made'])]);

        case 'offers':
            // Ưu đãi chung: tab Mã ưu đãi (Marketing OS) đọc từ bản trên web của Phòng Marketing, đã ghép thay đổi đang chờ
            $mk = mk_load();
            $rows = $mk['snap']['tabs']['Mã ưu đãi'] ?? [];
            foreach ($mk['queue'] as $it) if (($it['tab'] ?? '') === 'Mã ưu đãi') { $f = false; foreach ($rows as $r) if (trim((string) ($r['Mã'] ?? '')) === $it['id']) $f = true; if (!$f) $rows[] = ['Mã' => $it['id']] + $it['cols']; }
            $out = [];
            foreach ($rows as $r) {
                $o = [];
                foreach (['Mã', 'Tên ưu đãi', 'Loại giảm', 'Mức', 'Áp cho ai', 'Từ bao nhiêu khách', 'Từ ngày', 'Đến ngày', 'Cộng dồn', 'Quyền áp', 'Tình trạng', 'Ghi chú', 'Người tạo', 'Thuộc chiến dịch', 'Gắn loại', 'Gắn mã', 'Link', 'Gói áp dụng'] as $k) $o[$k] = (string) ($r[$k] ?? '');
                if (trim($o['Mã']) !== '') $out[] = $o;
            }
            $pend = [];
            foreach ($mk['queue'] as $it) if (($it['tab'] ?? '') === 'Mã ưu đãi') $pend[] = $it['id'];
            sp_out(['ok' => true, 'offers' => $out, 'pending' => $pend, 'loaded' => (bool) $mk['snap']]);

        case 'offerSave':
            // Phòng Sản phẩm tạo ưu đãi: ghi vào ưu đãi chung (hàng chờ Phòng Marketing → tab Mã ưu đãi), gắn mã sản phẩm
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $o = is_array($body['offer'] ?? null) ? $body['offer'] : [];
            $code = strtoupper(trim((string) ($o['code'] ?? '')));
            $pid = (string) ($o['pid'] ?? '');
            if (!preg_match('/^[A-Z0-9][A-Z0-9_-]{2,29}$/', $code)) sp_out(['ok' => false, 'error' => 'Mã ưu đãi 3–30 ký tự, chỉ chữ không dấu, số, gạch ngang'], 400);
            if (!preg_match('/^[A-Za-z0-9:_-]{2,40}$/', $pid)) sp_out(['ok' => false, 'error' => 'Thiếu mã sản phẩm'], 400);
            $name = trim((string) ($o['name'] ?? ''));
            if (mb_strlen($name) < 3) sp_out(['ok' => false, 'error' => 'Ghi tên ưu đãi'], 400);
            $pick = fn($k, array $ok, $def) => in_array((string) ($o[$k] ?? ''), $ok, true) ? (string) $o[$k] : $def;
            $dmy = function ($v) { $v = trim((string) $v); if ($v === '') return ''; if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m)) throw new RuntimeException('Ngày không đúng'); return $v; }; // Marketing OS ghi ngày dạng yyyy-mm-dd
            $mk = mk_load();
            foreach (($mk['snap']['tabs']['Mã ưu đãi'] ?? []) as $r)
                if (strtoupper(trim((string) ($r['Mã'] ?? ''))) === $code) {
                    if (empty($o['edit'])) sp_out(['ok' => false, 'error' => 'Mã ' . $code . ' đã có trong ưu đãi chung, chọn mã khác'], 409);
                    if (trim((string) ($r['Gắn mã'] ?? '')) !== $pid) sp_out(['ok' => false, 'error' => 'Mã này của Phòng Marketing, sửa ở Phòng Marketing nhé'], 403);
                }
            $stamp = (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('H:i d/m/Y');
            $cols = [
                'Tên ưu đãi' => mb_substr($name, 0, 120),
                'Loại giảm' => $pick('kind', ['Giảm %', 'Giảm mỗi khách (đ)', 'Giảm tổng (đ)', 'Tặng suất', 'Quà'], 'Giảm %'),
                'Mức' => mb_substr(trim((string) ($o['val'] ?? '')), 0, 40),
                'Áp cho ai' => $pick('who', ['Tất cả', 'Đoàn trường', 'Đoàn khách', 'Khách lẻ', 'Khách quay lại'], 'Tất cả'),
                'Từ bao nhiêu khách' => preg_replace('/\D/', '', (string) ($o['min'] ?? '')),
                'Từ ngày' => $dmy($o['from'] ?? ''), 'Đến ngày' => $dmy($o['to'] ?? ''),
                'Cộng dồn' => $pick('stack', ['Không', 'Có'], 'Không'),
                'Quyền áp' => $pick('right', ['Sale tự áp', 'Cần chị duyệt'], 'Cần chị duyệt'),
                // 19/12 chị dặn: chị tạo thì chạy luôn; nhân viên tạo hay sửa thì chờ chị duyệt
                'Tình trạng' => $isChi ? $pick('st', ['Chưa duyệt', 'Đang chạy', 'Tạm dừng', 'Hết hạn'], 'Đang chạy') : 'Chưa duyệt',
                'Ghi chú' => mb_substr(trim((string) ($o['note'] ?? '')), 0, 500),
                'Gói áp dụng' => mb_substr(trim((string) ($o['pkg'] ?? '')), 0, 120),
                'Thuộc chiến dịch' => '', // mã do Phòng Sản phẩm tạo là mã chung
                'Gắn loại' => 'Sản phẩm', 'Gắn mã' => $pid,
                'Link' => preg_match('~^https?://~', (string) ($o['url'] ?? '')) ? mb_substr((string) $o['url'], 0, 300) : '',
                'Người sửa' => giver_name($u), 'Cập nhật lúc' => $stamp,
            ];
            if (empty($o['edit'])) $cols['Người tạo'] = 'Phòng Sản phẩm';
            $n = mk_put([['tab' => 'Mã ưu đãi', 'id' => $code, 'cols' => $cols]]);
            sp_out(['ok' => true, 'code' => $code, 'pending' => $n]);

        case 'img':
            // Ảnh đại diện sản phẩm (chị dặn 19/12): lưu data/sp-img/<mã>.jpg, đọc qua ?a=img&id=
            $id = (string) ($_GET['id'] ?? ($body['id'] ?? ''));
            if (!preg_match('/^[A-Za-z0-9:_-]{2,40}$/', $id)) sp_out(['ok' => false, 'error' => 'Mã sản phẩm không hợp lệ'], 400);
            $dir = __DIR__ . '/data/sp-img';
            $fn = $dir . '/' . str_replace(':', '_', $id) . '.jpg';
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
                if (!is_file($fn)) { http_response_code(404); exit; }
                header('Content-Type: image/jpeg'); header('Cache-Control: private, max-age=86400');
                readfile($fn); exit;
            }
            $raw = (string) ($body['jpg'] ?? '');
            if (!preg_match('~^data:image/jpeg;base64,~', $raw)) sp_out(['ok' => false, 'error' => 'Ảnh phải là JPEG'], 400);
            $bin = base64_decode(substr($raw, 23), true);
            if ($bin === false || strlen($bin) < 200 || strlen($bin) > 1500000 || substr($bin, 0, 3) !== "\xFF\xD8\xFF") sp_out(['ok' => false, 'error' => 'Ảnh hỏng hoặc quá lớn (tối đa 1,5 MB)'], 400);
            if (!is_dir($dir)) mkdir($dir, 0775, true);
            file_put_contents($fn, $bin);
            sp_out(['ok' => true, 'url' => 'sanpham-api.php?a=img&id=' . rawurlencode($id) . '&v=' . time()]);

        case 'toOS':
            // Chị duyệt giá món đang phát triển: đưa món từ R&D vào Product OS (01_Master), trả mã thật
            if (!$isChi) sp_out(['ok' => false, 'error' => 'Chỉ chị đưa món vào Product OS'], 403);
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            if (!cfg('api_url')) sp_out(['ok' => false, 'error' => 'Chưa nối Apps Script'], 400);
            $id = (string) ($body['id'] ?? '');
            $pn = mb_substr(trim((string) ($body['name'] ?? '')), 0, 150);
            if (!preg_match('/^[A-Za-z0-9:_-]{2,40}$/', $id) || mb_strlen($pn) < 3) sp_out(['ok' => false, 'error' => 'Thiếu mã hoặc tên món'], 400);
            if (!(int) ($body['price'] ?? 0)) sp_out(['ok' => false, 'error' => 'Món chưa có giá khách lẻ'], 400);
            $stamp = (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('d/m/Y');
            $r = api_call('POST', [], ['action' => 'productAdd', 'name' => $pn, 'unit' => mb_substr((string) ($body['unit'] ?? ''), 0, 40) ?: 'phần',
                'price' => (int) $body['price'], 'cost' => (int) ($body['cost'] ?? 0), 'quote' => '', 'by' => (string) $u['name'],
                'kind' => mb_substr((string) ($body['grp'] ?? ''), 0, 60), 'status' => 'Sẵn sàng ra mắt',
                'note' => 'Phòng Sản phẩm: chị duyệt giá ' . $stamp . ', chuyển từ R&D (mã web ' . $id . ').']);
            sp_out(['ok' => true, 'code' => (string) ($r['code'] ?? ''), 'existed' => !empty($r['existed'])]);

        case 'queue':
            $s = sp_load();
            sp_out(['ok' => true, 'items' => $s['queue'], 'last' => $s['last'], 'isChi' => $isChi]);

        case 'export':
            header('Content-Disposition: attachment; filename="phong-san-pham-hang-cho-' . date('ymd-Hi') . '.json"');
            echo json_encode(sp_load()['queue'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
            exit;

        case 'sync':
            if (!$isChi) sp_out(['ok' => false, 'error' => 'Chỉ chị gửi đợt lên Drive'], 403);
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') sp_out(['ok' => false, 'error' => 'Sai cách gọi'], 405);
            $r = sp_sync((string) $u['name']);
            sp_out(['ok' => true, 'result' => $r]);
    }
    sp_out(['ok' => false, 'error' => 'Thao tác không hợp lệ'], 400);
} catch (Throwable $e) {
    $m = $e->getMessage();
    if ($m === 'Thao tác không hợp lệ') $m = 'Apps Script chưa có bản mới (spSync, spFolder). Chị dán lại Code.gs và Deploy bản mới giúp em.';
    sp_out(['ok' => false, 'error' => $m], 500);
}

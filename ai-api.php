<?php
declare(strict_types=1);
// Phòng AI: đặt việc, đặt lịch, chọn AI làm, xem kết quả. Chỉ chị tạo khoá Javis và đường nối ChatGPT.
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/ai.php';
header('Cache-Control: no-store');

function ai_out(array $d, int $code = 200): never
{
    header('Content-Type: application/json; charset=utf-8');
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

$u = current_user();
if (!$u) ai_out(['ok' => false, 'error' => 'Cần đăng nhập'], 401);
if (!can($u, 'phong_ai')) ai_out(['ok' => false, 'error' => 'Bạn chưa có quyền vào Phòng AI'], 403);
$a = $_GET['a'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) ai_out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
$b = json_decode((string) file_get_contents('php://input'), true) ?: [];
$by = giver_name($u);
$chi = ($u['role'] ?? '') === 'chi';
$need = function (bool $ok, string $msg) { if (!$ok) ai_out(['ok' => false, 'error' => $msg], 400); };
$str = fn(string $k, int $n = 4000) => mb_substr(trim((string) ($b[$k] ?? '')), 0, $n);

try {
    switch ($a) {
        case 'img': // ảnh AI đã tạo (thư mục data bị chặn truy cập thẳng)
            $f = preg_replace('/[^\w.-]/', '', (string) ($_GET['f'] ?? ''));
            $p = DATA . '/ai-img/' . $f;
            if ($f === '' || !is_file($p)) { http_response_code(404); exit; }
            header('Content-Type: ' . (['jpg' => 'image/jpeg', 'webp' => 'image/webp'][pathinfo($p, PATHINFO_EXTENSION)] ?? 'image/png'));
            readfile($p);
            exit;

        case 'data':
            start_session();
            ai_sync(!empty($_GET['refresh']));
            $d = ai_data();
            $mine = fn($r) => $chi || ($r['_by'] ?? $r['phone'] ?? '') === $u['phone'];
            $pub = function ($r) { $o = array_filter($r, fn($k) => $k[0] !== '_', ARRAY_FILTER_USE_KEY); $o['img'] = array_map(fn($f) => 'ai-api.php?a=img&f=' . $f, $r['_img'] ?? []); $o['err'] = $r['_err'] ?? ''; return $o; };
            ai_out(['ok' => true, 'csrf' => $_SESSION['csrf'] ?? '', 'chi' => $chi, 'name' => $u['name'],
                'req' => array_reverse(array_map($pub, array_values(array_filter($d['req'], $mine)))),
                'jobs' => array_map(fn($j) => array_diff_key($j, ['phone' => 1]) + ['when' => ai_job_when($j)], array_values(array_filter($d['jobs'], $mine))),
                'tong' => $chi ? array_reverse($d['tong']) : [], 'seen' => $d['seen'] ?: new stdClass(), 'now' => time(),
                'rooms' => AI_ROOMS, 'kinds' => AI_KINDS, 'whos' => AI_WHO,
                'javis' => $chi ? (jload('javis_key', [])['at'] ?? '') : '', 'mcp' => $chi ? (jload('mcp_key', [])['at'] ?? '') : '',
                'err' => trim(($d['pushErr'] ?? '') . ' ' . ($d['pullErr'] ?? '')), 'pullAt' => $d['pullAt']]);

        case 'add': // một việc làm ngay, hoặc việc theo lịch (freq); có id thì sửa việc theo lịch
            if (!$post) break;
            $text = $str('text');
            $need(mb_strlen($text) >= 8, 'Ghi rõ việc cần làm giúp nha (ít nhất một câu)');
            $x = ['by' => $by, 'phone' => $u['phone'], 'text' => $text, 'pri' => ($b['pri'] ?? '') === 'Gấp' ? 'Gấp' : 'Thường',
                'room' => in_array($b['room'] ?? '', AI_ROOMS, true) ? $b['room'] : 'Chung', 'kind' => in_array($b['kind'] ?? '', AI_KINDS, true) ? $b['kind'] : AI_KINDS[0],
                'who' => in_array($b['who'] ?? '', AI_WHO, true) ? $b['who'] : AI_WHO[0]];
            $need(!($x['kind'] === 'Sửa hoặc thêm tính năng noibo' && in_array($x['who'], ['ChatGPT', 'Gemini'], true)), 'Sửa noibo chỉ Claude làm được');
            $f = (string) ($b['freq'] ?? '');
            if ($f === '') { $code = ai_tx(fn(&$d) => ai_add($d, $x)); ai_sync(); ai_out(['ok' => true, 'code' => $code]); }
            $need(in_array($f, ['ngay', 'tuan', 'thang'], true), 'Chọn lịch lặp lại');
            $days = array_values(array_unique(array_filter(array_map('intval', (array) ($b['days'] ?? [])), fn($n) => $n >= 1 && $n <= 7))); sort($days);
            $need($f !== 'tuan' || $days, 'Chọn ít nhất một ngày trong tuần');
            $time = preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) ($b['time'] ?? '')) ? $b['time'] : '08:00';
            $j = ['name' => $str('name', 120) ?: mb_substr($text, 0, 60), 'text' => $text, 'room' => $x['room'], 'kind' => $x['kind'], 'who' => $x['who'], 'freq' => $f, 'days' => $days, 'dom' => max(1, min(28, (int) ($b['dom'] ?? 1))), 'time' => $time];
            $id = ai_tx(function (&$d) use ($b, $j, $x, $chi, $u) {
                $d['jobsDirty'] = (int) ($d['jobsDirty'] ?? 0) + 1;
                foreach ($d['jobs'] as &$o) if ($o['id'] === ($b['id'] ?? '-')) {
                    if (!$chi && $o['phone'] !== $u['phone']) throw new RuntimeException('Chỉ người đặt hoặc chị sửa việc này');
                    $o = $j + $o; return $o['id'];
                }
                unset($o);
                if (count($d['jobs']) >= 60) throw new RuntimeException('Đã có 60 việc theo lịch, xoá bớt việc cũ trước');
                $id = 'LICH-' . ai_now()->format('ymd-His') . '-' . bin2hex(random_bytes(1));
                $n = $j + ['id' => $id, 'on' => true, 'by' => $x['by'], 'phone' => $x['phone'], 'last' => ''];
                // Giờ hôm nay đã qua thì bắt đầu từ lần sau, không chạy bù ngay
                if (ai_job_time($n) < ai_now()->format('H:i')) $n['last'] = ai_now()->format('Y-m-d');
                $d['jobs'][] = $n; return $id;
            });
            ai_sync(); ai_out(['ok' => true, 'id' => $id]);

        case 'job': // bật, tắt, xoá, làm ngay một việc theo lịch
            if (!$post) break;
            ai_tx(function (&$d) use ($b, $chi, $u) {
                foreach ($d['jobs'] as $i => &$o) {
                    if ($o['id'] !== ($b['id'] ?? '')) continue;
                    if (!$chi && $o['phone'] !== $u['phone']) throw new RuntimeException('Chỉ người đặt hoặc chị sửa việc này');
                    if (($b['do'] ?? '') === 'run') { ai_add($d, ['by' => $o['by'], 'phone' => $o['phone'], 'room' => $o['room'], 'kind' => $o['kind'], 'text' => $o['text'], 'who' => $o['who'], 'job' => $o['id']]); return; }
                    $d['jobsDirty'] = (int) ($d['jobsDirty'] ?? 0) + 1;
                    if (($b['do'] ?? '') === 'del') array_splice($d['jobs'], $i, 1); else $o['on'] = !empty($b['on']);
                    return;
                }
                throw new RuntimeException('Không thấy việc này');
            });
            ai_sync(); ai_out(['ok' => true]);

        case 'set': // huỷ, gửi lại, ghi chú chị, đổi AI làm
            if (!$post) break;
            ai_tx(function (&$d) use ($b, $chi, $u, $str) {
                foreach ($d['req'] as &$r) {
                    if ($r['Mã'] !== ($b['code'] ?? '')) continue;
                    if (!$chi && ($r['_by'] ?? '') !== $u['phone']) throw new RuntimeException('Chỉ người gửi hoặc chị sửa yêu cầu này');
                    if (isset($b['note'])) { if (!$chi) throw new RuntimeException('Chỉ chị ghi chú'); $r['Ghi chú chị'] = $str('note', 1000); }
                    if (isset($b['who']) && in_array($b['who'], AI_WHO, true)) $r['AI làm'] = $b['who'];
                    if (isset($b['status'])) {
                        if (!in_array($b['status'], ['Đã huỷ', 'Mới'], true)) throw new RuntimeException('Trạng thái không đúng');
                        $r['Trạng thái'] = $b['status']; $r['_try'] = 0; unset($r['_err'], $r['_takeAt']);
                    }
                    ai_dirty($r); return;
                }
                throw new RuntimeException('Không thấy yêu cầu');
            });
            ai_sync(); ai_out(['ok' => true]);

        case 'mcpKey': // chỉ chị: tạo đường nối riêng cho ChatGPT. Hiện một lần, máy chủ chỉ giữ bản băm.
            if (!$post) break;
            $need($chi, 'Chỉ chị tạo đường nối ChatGPT');
            if (!empty($b['del'])) { jsave('mcp_key', []); ai_out(['ok' => true]); }
            $k = bin2hex(random_bytes(24));
            jsave('mcp_key', ['hash' => hash('sha256', $k), 'at' => ob_now()->format('d/m/Y H:i')]);
            ai_out(['ok' => true, 'url' => 'https://' . preg_replace('/[^\w.:-]/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')) . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/mcp.php?k=' . $k]);

        case 'javisKey': // chỉ chị: tạo khoá mới cho Javis (bé My) báo khách lên noibo. Hiện một lần, máy chủ chỉ giữ bản băm.
            if (!$post) break;
            $need($chi, 'Chỉ chị tạo khoá Javis');
            if (!empty($b['del'])) { jsave('javis_key', []); ai_out(['ok' => true]); }
            $k = 'jv_' . bin2hex(random_bytes(24));
            jsave('javis_key', ['hash' => hash('sha256', $k), 'at' => ob_now()->format('d/m/Y H:i')]);
            ai_out(['ok' => true, 'key' => $k]);
    }
    ai_out(['ok' => false, 'error' => 'Không rõ yêu cầu'], 404);
} catch (Throwable $e) {
    ai_out(['ok' => false, 'error' => $e->getMessage()], 500);
}

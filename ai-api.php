<?php
declare(strict_types=1);
// Phòng AI: yêu cầu cho Claude (chạy mỗi ngày), hỏi nhanh ChatGPT / Gemini. Khoá API chỉ chị dán, không bao giờ gửi ra trình duyệt.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/ai.php';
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
            header('Content-Type: image/png');
            readfile($p);
            exit;

        case 'data':
            start_session();
            $d = ai_data();
            ai_push($d);
            ai_pull($d, !empty($_GET['refresh']));
            jsave('ai', $d);
            $mine = fn($r) => $chi || ($r['_by'] ?? '') === $u['phone'];
            $req = array_values(array_filter($d['req'], $mine));
            $chat = array_values(array_filter(jload('ai_chat', []), fn($c) => $chi || ($c['phone'] ?? '') === $u['phone']));
            $keys = ai_keys();
            ai_out(['ok' => true, 'csrf' => $_SESSION['csrf'] ?? '', 'chi' => $chi, 'name' => $u['name'],
                'req' => array_reverse(array_map(fn($r) => array_diff_key($r, ['_by' => 1]), $req)),
                'chat' => array_reverse(array_slice(array_map(fn($c) => array_diff_key($c, ['phone' => 1]), $chat), -60)),
                'rooms' => AI_ROOMS, 'kinds' => AI_KINDS, 'cfg' => $d['cfg'] ?: new stdClass(),
                'keys' => ['openai' => ai_mask($keys['openai'] ?? ''), 'gemini' => ai_mask($keys['gemini'] ?? '')],
                'javis' => $chi ? (jload('javis_key', [])['at'] ?? '') : '',
                'err' => trim(($d['pushErr'] ?? '') . ' ' . ($d['pullErr'] ?? '')), 'pullAt' => $d['pullAt']]);

        case 'add':
            if (!$post) break;
            $text = $str('text');
            $need(mb_strlen($text) >= 8, 'Ghi rõ yêu cầu giúp nha (ít nhất một câu)');
            $d = ai_data();
            $codes = array_column($d['req'], 'Mã');
            $t = ai_now();
            do { $code = 'AI-' . $t->format('ymd-His'); $t = $t->modify('+1 second'); } while (in_array($code, $codes, true));
            $d['req'][] = ['Mã' => $code, 'Gửi lúc' => ai_now()->format('d/m/Y H:i'), 'Người gửi' => $by,
                'Phòng' => in_array($b['room'] ?? '', AI_ROOMS, true) ? $b['room'] : 'Chung', 'Loại' => in_array($b['kind'] ?? '', AI_KINDS, true) ? $b['kind'] : AI_KINDS[0],
                'Yêu cầu' => $text, 'Ưu tiên' => ($b['pri'] ?? '') === 'Gấp' ? 'Gấp' : 'Thường', 'Trạng thái' => 'Mới', 'Kết quả' => '', 'Link' => '', 'Claude cập nhật lúc' => '', 'Ghi chú chị' => '',
                '_by' => $u['phone'], '_sync' => 0];
            ai_push($d);
            jsave('ai', $d);
            ai_out(['ok' => true, 'code' => $code]);

        case 'set': // huỷ, gửi lại, ghi chú chị
            if (!$post) break;
            $d = ai_data(); $hit = false;
            foreach ($d['req'] as &$r) {
                if ($r['Mã'] !== ($b['code'] ?? '')) continue;
                $need($chi || ($r['_by'] ?? '') === $u['phone'], 'Chỉ người gửi hoặc chị sửa yêu cầu này');
                if (isset($b['status'])) { $need(in_array($b['status'], ['Đã huỷ', 'Mới'], true), 'Trạng thái không đúng'); $r['Trạng thái'] = $b['status']; }
                if (isset($b['note'])) { $need($chi, 'Chỉ chị ghi chú'); $r['Ghi chú chị'] = $str('note', 1000); }
                if (isset($b['text'])) { $need(($r['Trạng thái'] ?? '') === 'Mới', 'Claude đã nhận việc, không sửa nữa'); $r['Yêu cầu'] = $str('text'); }
                $r['_sync'] = 0; $hit = true;
            }
            unset($r);
            $need($hit, 'Không thấy yêu cầu');
            ai_push($d);
            jsave('ai', $d);
            ai_out(['ok' => true]);

        case 'keys': // chỉ chị: dán khoá. Ô trống = giữ khoá cũ; tick xoá = bỏ khoá
            if (!$post) break;
            $need($chi, 'Chỉ chị dán khoá');
            $k = ai_keys();
            foreach (['openai', 'gemini'] as $p) {
                if (!empty($b['del'][$p])) unset($k[$p]);
                $v = trim((string) ($b[$p] ?? ''));
                if ($v !== '') { $need(preg_match('/^[\w.\-]{20,300}$/', $v) === 1, 'Khoá ' . $p . ' chưa đúng dạng'); $k[$p] = $v; }
            }
            jsave('ai_keys', $k);
            ai_out(['ok' => true, 'keys' => ['openai' => ai_mask($k['openai'] ?? ''), 'gemini' => ai_mask($k['gemini'] ?? '')]]);

        case 'javisKey': // chỉ chị: tạo khoá mới cho Javis (bé My) báo khách lên noibo. Hiện một lần, máy chủ chỉ giữ bản băm.
            if (!$post) break;
            $need($chi, 'Chỉ chị tạo khoá Javis');
            if (!empty($b['del'])) { jsave('javis_key', []); ai_out(['ok' => true]); }
            $k = 'jv_' . bin2hex(random_bytes(24));
            jsave('javis_key', ['hash' => hash('sha256', $k), 'at' => ob_now()->format('d/m/Y H:i')]);
            ai_out(['ok' => true, 'key' => $k]);

        case 'models':
            $need($chi, 'Chỉ chị chọn model');
            ai_out(['ok' => true, 'models' => ai_models(($_GET['p'] ?? '') === 'gemini' ? 'gemini' : 'openai')]);

        case 'cfg':
            if (!$post) break;
            $need($chi, 'Chỉ chị chọn model');
            $d = ai_data();
            foreach (['openai', 'openai_img', 'gemini', 'gemini_img'] as $c) if (isset($b[$c])) $d['cfg'][$c] = preg_replace('/[^\w.:\-\/]/', '', (string) $b[$c]);
            jsave('ai', $d);
            ai_out(['ok' => true]);

        case 'ask':
            if (!$post) break;
            $prompt = $str('prompt', 8000);
            $need(mb_strlen($prompt) >= 3, 'Ghi câu hỏi');
            $prov = ($b['prov'] ?? '') === 'gemini' ? 'gemini' : 'openai';
            $img = !empty($b['img']);
            $r = ai_ask($prov, $prompt, $img);
            $files = [];
            if ($r['img']) {
                if (!is_dir(DATA . '/ai-img')) mkdir(DATA . '/ai-img', 0750, true);
                foreach (array_slice($r['img'], 0, 4) as $i => $b64) {
                    $f = 'img-' . ai_now()->format('ymd-His') . '-' . bin2hex(random_bytes(3)) . '.png';
                    file_put_contents(DATA . '/ai-img/' . $f, base64_decode($b64));
                    $files[] = 'ai-api.php?a=img&f=' . $f;
                }
            }
            $c = ['at' => ai_now()->format('d/m/Y H:i'), 'by' => $by, 'phone' => $u['phone'], 'prov' => $prov, 'model' => $r['model'], 'q' => $prompt, 'a' => mb_substr($r['text'], 0, 20000), 'img' => $files];
            $all = jload('ai_chat', []);
            $all[] = $c;
            jsave('ai_chat', array_slice($all, -300));
            unset($c['phone']);
            ai_out(['ok' => true, 'chat' => $c]);
    }
    ai_out(['ok' => false, 'error' => 'Không rõ yêu cầu'], 404);
} catch (Throwable $e) {
    ai_out(['ok' => false, 'error' => $e->getMessage()], 500);
}

<?php
declare(strict_types=1);
/**
 * Đường nối cho ChatGPT vào thẳng Phòng AI (MCP qua HTTP, JSON-RPC 2.0). Chị tạo ở Phòng AI › Kết nối, dán vào ChatGPT.
 * ChatGPT chỉ thấy việc giao cho ChatGPT và nộp kết quả; không đọc được khách, tiền, nhân sự.
 * Mã nằm trong đường dẫn vì ChatGPT không cho gửi tiêu đề riêng; lộ thì chị bấm tạo đường mới, đường cũ hết dùng.
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/ai.php';
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
header('Referrer-Policy: no-referrer');

$hash = (string) (jload('mcp_key', [])['hash'] ?? '');
$key = (string) ($_GET['k'] ?? '');
if ($hash === '' || $key === '' || !hash_equals($hash, hash('sha256', $key))) { http_response_code(403); echo '{"error":"Sai đường nối"}'; exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); header('Allow: POST'); exit; }

$q = json_decode((string) file_get_contents('php://input'), true);
$rpc = function ($id, array $body): never { echo json_encode(['jsonrpc' => '2.0', 'id' => $id] + $body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; };
if (!is_array($q) || !isset($q['method'])) $rpc(null, ['error' => ['code' => -32600, 'message' => 'Invalid Request']]);
if (!array_key_exists('id', $q)) { http_response_code(202); exit; } // thông báo, không cần trả lời
$id = $q['id']; $p = is_array($q['params'] ?? null) ? $q['params'] : [];
$say = fn(string $t, bool $err = false) => ['result' => ['content' => [['type' => 'text', 'text' => $t]], 'isError' => $err]];

switch ($q['method']) {
    case 'initialize':
        ai_seen('mcp', []);
        $rpc($id, ['result' => ['protocolVersion' => is_string($p['protocolVersion'] ?? null) ? $p['protocolVersion'] : '2025-06-18', 'capabilities' => ['tools' => new stdClass()],
            'serverInfo' => ['name' => 'Phòng AI Vườn Của Ngoại', 'version' => '1.0'],
            'instructions' => 'Gọi viec_can_lam để lấy việc đang chờ ChatGPT, làm từng việc bằng tiếng Việt, rồi gọi nop_ket_qua cho từng mã. Không có việc thì dừng.']]);
    case 'ping': $rpc($id, ['result' => new stdClass()]);
    case 'tools/list':
        $rpc($id, ['result' => ['tools' => [
            ['name' => 'viec_can_lam', 'title' => 'Việc đang chờ ChatGPT', 'description' => 'Danh sách việc Phòng AI giao cho ChatGPT chưa có kết quả: mã, phòng, loại, yêu cầu, dữ liệu kèm.',
                'inputSchema' => ['type' => 'object', 'properties' => new stdClass()], 'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
            ['name' => 'nop_ket_qua', 'title' => 'Nộp kết quả', 'description' => 'Ghi kết quả một việc về Phòng AI. Chỉ nhận mã đang chờ ChatGPT.',
                'inputSchema' => ['type' => 'object', 'required' => ['ma', 'ket_qua'], 'properties' => ['ma' => ['type' => 'string', 'description' => 'Mã việc, dạng AI-261224-080000'],
                    'ket_qua' => ['type' => 'string', 'description' => 'Kết quả đầy đủ, tiếng Việt'], 'link' => ['type' => 'string', 'description' => 'Link https tới ảnh hoặc tài liệu, nếu có']]],
                'annotations' => ['readOnlyHint' => false, 'destructiveHint' => false, 'idempotentHint' => false, 'openWorldHint' => false]],
        ]]]);
    case 'tools/call':
        $a = is_array($p['arguments'] ?? null) ? $p['arguments'] : [];
        try {
            ai_seen('mcp', []);
            if (($p['name'] ?? '') === 'viec_can_lam') {
                ai_sync();
                $l = ai_take(['ChatGPT'], 'ChatGPT', false, 10);
                $rpc($id, $say($l ? json_encode(array_map(fn($x) => ['ma' => $x['code'], 'phong' => $x['room'], 'loai' => $x['kind'], 'yeu_cau' => $x['text'], 'du_lieu_kem' => $x['data'], 'ghi_chu_chi' => $x['note']], $l), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) : 'Không có việc nào đang chờ.'));
            }
            if (($p['name'] ?? '') === 'nop_ket_qua') {
                ai_done((string) ($a['ma'] ?? ''), ['ChatGPT'], 'ChatGPT', (string) ($a['ket_qua'] ?? ''), [], (string) ($a['link'] ?? ''));
                ai_sync();
                $rpc($id, $say('Đã ghi kết quả ' . $a['ma'] . ' vào Phòng AI.'));
            }
            $rpc($id, ['error' => ['code' => -32602, 'message' => 'Không có công cụ này']]);
        } catch (Throwable $e) { $rpc($id, $say($e->getMessage(), true)); }
}
$rpc($id, ['error' => ['code' => -32601, 'message' => 'Method not found']]);

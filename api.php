<?php
declare(strict_types=1);
require __DIR__ . '/app/lib.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out($data, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

$action = $_GET['a'] ?? '';
$body = json_decode((string) file_get_contents('php://input'), true) ?: [];

try {
    if ($action === 'login') {
        [$ok, $msg] = login((string) ($body['phone'] ?? ''), (string) ($body['pin'] ?? ''));
        out($ok ? ['ok' => true] : ['ok' => false, 'error' => $msg], $ok ? 200 : 401);
    }

    // Lần đầu: chưa có ai thì cho tạo tài khoản chị bằng mã cài đặt trong config.php
    if ($action === 'setup') {
        if (users()) out(['ok' => false, 'error' => 'Đã cài đặt rồi'], 403);
        $code = (string) cfg('setup_code', '');
        if ($code === '' || !hash_equals($code, (string) ($body['code'] ?? ''))) out(['ok' => false, 'error' => 'Sai mã cài đặt'], 403);
        save_user((string) $body['phone'], (string) $body['name'], 'chi', (string) $body['pin'], true);
        login((string) $body['phone'], (string) $body['pin']);
        out(['ok' => true]);
    }

    $u = current_user();
    if (!$u) out(['ok' => false, 'error' => 'Cần đăng nhập', 'needSetup' => !users()], 401);

    if ($_SERVER['REQUEST_METHOD'] === 'POST' && !csrf_ok()) out(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);

    switch ($action) {
        case 'me':
            out(['ok' => true, 'user' => ['name' => $u['name'], 'role' => $u['role'], 'roleName' => ROLES[$u['role']]], 'csrf' => $_SESSION['csrf']]);

        case 'data':
            $force = !empty($_GET['refresh']);
            out(['ok' => true, 'data' => data_for($u, sheet_data($force))]);

        case 'task':
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'updateTask', 'row' => (int) $body['row'], 'code' => (string) $body['code'],
                    'status' => (string) $body['status'], 'report' => $body['report'] ?? null, 'by' => $u['name']])
                : ['code' => $body['code'], 'status' => $body['status'], 'demo' => true];
            sheet_data(true);
            out(['ok' => true, 'result' => $r]);

        case 'quick':
            $r = cfg('api_url')
                ? api_call('POST', [], ['action' => 'quickEntry', 'type' => (string) $body['type'], 'amount' => (string) $body['amount'],
                    'content' => (string) $body['content'], 'project' => (string) ($body['project'] ?? ''),
                    'method' => (string) ($body['method'] ?? ''), 'date' => (string) ($body['date'] ?? ''), 'by' => $u['name']])
                : ['code' => 'NN-DEMO', 'demo' => true];
            sheet_data(true);
            out(['ok' => true, 'result' => $r]);

        case 'logout':
            logout();
            out(['ok' => true]);

        case 'users':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị xem được'], 403);
            $list = [];
            foreach (users() as $p => $x) $list[] = ['phone' => $p, 'name' => $x['name'], 'role' => $x['role'], 'active' => !empty($x['active'])];
            out(['ok' => true, 'users' => $list, 'roles' => ROLES]);

        case 'saveUser':
            if ($u['role'] !== 'chi') out(['ok' => false, 'error' => 'Chỉ chị sửa được'], 403);
            if (norm_phone((string) $body['phone']) === $u['phone'] && (($body['role'] ?? '') !== 'chi' || empty($body['active']))) {
                out(['ok' => false, 'error' => 'Không tự khoá hoặc hạ quyền tài khoản của chị'], 400);
            }
            save_user((string) $body['phone'], (string) $body['name'], (string) $body['role'], $body['pin'] ?? null, !empty($body['active']));
            out(['ok' => true]);
    }
    out(['ok' => false, 'error' => 'Không rõ yêu cầu'], 404);
} catch (Throwable $e) {
    out(['ok' => false, 'error' => $e->getMessage()], 500);
}

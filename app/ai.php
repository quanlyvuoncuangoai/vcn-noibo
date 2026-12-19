<?php
declare(strict_types=1);
/**
 * Phòng AI (chị giao 19/12 15:48): mọi người ghi yêu cầu cho AI; Claude chạy mỗi ngày đọc yêu cầu "Mới" ở Task OS tab "Yêu cầu AI",
 * làm rồi ghi kết quả. Hỏi nhanh ChatGPT / Gemini (cả tạo ảnh) bằng khoá API chị tự dán trong phòng.
 * data/ai.json {req:[...], cfg:{...}, pullAt}, data/ai_keys.json (khoá, không bao giờ trả về trình duyệt), data/ai_chat.json, data/ai-img/*.png
 */

const AI_ROOMS = ['Chung', 'Chiến lược', 'Sale', 'Marketing', 'Sản phẩm', 'Tài chính', 'Vận hành', 'Nhân sự', 'Quầy', 'Hệ thống noibo'];
const AI_KINDS = ['Làm việc / tra cứu', 'Sửa hoặc thêm tính năng noibo', 'Báo cáo, phân tích', 'Viết nội dung', 'Tạo ảnh'];
const AI_PULL_EVERY = 600;

function ai_now(): DateTimeImmutable { return new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')); }

function ai_data(): array
{
    $d = jload('ai', []);
    foreach (['req' => [], 'cfg' => [], 'pullAt' => 0] as $k => $v) if (!isset($d[$k])) $d[$k] = $v;
    return $d;
}

function ai_keys(): array { return jload('ai_keys', []); }

function ai_mask(string $k): string { return $k === '' ? '' : '••••' . substr($k, -4); }

/** Gửi các dòng chưa lên Task OS (Apps Script aiSync). Lỗi thì để lần sau gửi lại. */
function ai_push(array &$d): void
{
    if (!cfg('api_url')) return;
    $rows = [];
    foreach ($d['req'] as $r) if (empty($r['_sync'])) $rows[] = array_diff_key($r, array_flip(['_sync', '_by']));
    if (!$rows) return;
    try {
        api_call('POST', [], ['action' => 'aiSync', 'rows' => $rows]);
        foreach ($d['req'] as &$r) $r['_sync'] = 1;
        unset($r);
        unset($d['pushErr']);
    } catch (Throwable $e) { $d['pushErr'] = $e->getMessage(); }
}

/** Đọc lại kết quả Claude ghi ở Task OS (mỗi 10 phút, hoặc khi bấm Đọc lại). */
function ai_pull(array &$d, bool $force): void
{
    if (!cfg('api_url') || (!$force && time() - (int) $d['pullAt'] < AI_PULL_EVERY)) return;
    $d['pullAt'] = time();
    try {
        $res = api_call('GET', ['what' => 'ai']);
        // Bản Apps Script cũ không có 'ai': coi là lỗi, đừng đánh dấu mọi dòng là chưa gửi
        if (!array_key_exists('ai', $res)) throw new RuntimeException('Apps Script chưa có phần Phòng AI');
        $rows = $res['ai'];
        if (isset($rows['err'])) throw new RuntimeException((string) $rows['err']);
        $by = [];
        foreach ($rows as $r) $by[(string) ($r['Mã'] ?? '')] = $r;
        foreach ($d['req'] as &$r) {
            $s = $by[$r['Mã']] ?? null;
            if (!$s) { $r['_sync'] = 0; continue; } // chưa có trên Sheets: gửi lại
            foreach (['Trạng thái', 'Kết quả', 'Link', 'Claude cập nhật lúc'] as $c) if (($s[$c] ?? '') !== '' || $c === 'Kết quả') $r[$c] = (string) ($s[$c] ?? '');
        }
        unset($r);
        unset($d['pullErr']);
    } catch (Throwable $e) { $d['pullErr'] = $e->getMessage(); }
}

/* ---------- ChatGPT / Gemini ---------- */

function ai_http(string $url, array $headers, ?array $body, int $timeout = 90): array
{
    $ch = curl_init($url);
    $o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers)];
    if ($body !== null) { $o[CURLOPT_POST] = true; $o[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_UNICODE); }
    curl_setopt_array($ch, $o);
    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) throw new RuntimeException('Không kết nối được: ' . $err);
    $j = json_decode((string) $raw, true);
    if ($code >= 400 || !is_array($j)) {
        $msg = is_array($j) ? (string) ($j['error']['message'] ?? json_encode($j['error'] ?? $j, JSON_UNESCAPED_UNICODE)) : mb_substr(strip_tags((string) $raw), 0, 200);
        throw new RuntimeException("Lỗi $code: " . mb_substr($msg, 0, 300));
    }
    return $j;
}

/** Danh sách model của khoá chị dán (để chọn, khỏi đoán tên). */
function ai_models(string $prov): array
{
    $k = ai_keys()[$prov] ?? '';
    if ($k === '') throw new RuntimeException('Chưa dán khoá ' . ($prov === 'openai' ? 'ChatGPT' : 'Gemini'));
    if ($prov === 'openai') {
        $j = ai_http('https://api.openai.com/v1/models', ['Authorization: Bearer ' . $k], null, 30);
        $ids = array_map(fn($m) => (string) $m['id'], $j['data'] ?? []);
    } else {
        $j = ai_http('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', ['x-goog-api-key: ' . $k], null, 30);
        $ids = array_map(fn($m) => preg_replace('#^models/#', '', (string) $m['name']), $j['models'] ?? []);
    }
    sort($ids);
    return array_values($ids);
}

/** Hỏi một lần. Trả ['text' => ..., 'img' => [base64 png...]]. */
function ai_ask(string $prov, string $prompt, bool $img): array
{
    $keys = ai_keys(); $cfg = ai_data()['cfg'];
    $k = $keys[$prov] ?? '';
    if ($k === '') throw new RuntimeException('Chưa dán khoá ' . ($prov === 'openai' ? 'ChatGPT' : 'Gemini') . '. Chị vào Cài đặt khoá trong phòng.');
    $model = (string) ($cfg[$prov . ($img ? '_img' : '')] ?? '');
    if ($model === '') throw new RuntimeException('Chưa chọn model ' . ($img ? 'tạo ảnh ' : '') . 'cho ' . ($prov === 'openai' ? 'ChatGPT' : 'Gemini') . ' (Cài đặt › Lấy danh sách model)');
    $out = ['text' => '', 'img' => [], 'model' => $model];
    if ($prov === 'openai') {
        if ($img) {
            $j = ai_http('https://api.openai.com/v1/images/generations', ['Authorization: Bearer ' . $k], ['model' => $model, 'prompt' => $prompt, 'n' => 1, 'size' => '1024x1024'], 180);
            foreach ($j['data'] ?? [] as $x) if (!empty($x['b64_json'])) $out['img'][] = (string) $x['b64_json'];
        } else {
            $j = ai_http('https://api.openai.com/v1/responses', ['Authorization: Bearer ' . $k], ['model' => $model, 'input' => $prompt], 180);
            $t = (string) ($j['output_text'] ?? '');
            if ($t === '') foreach ($j['output'] ?? [] as $o) foreach ($o['content'] ?? [] as $c) if (isset($c['text'])) $t .= $c['text'];
            $out['text'] = $t;
        }
    } else {
        $j = ai_http('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent', ['x-goog-api-key: ' . $k],
            ['contents' => [['role' => 'user', 'parts' => [['text' => $prompt]]]]] + ($img ? ['generationConfig' => ['responseModalities' => ['TEXT', 'IMAGE']]] : []), 180);
        foreach ($j['candidates'][0]['content']['parts'] ?? [] as $p) {
            if (isset($p['text'])) $out['text'] .= $p['text'];
            $b = $p['inlineData']['data'] ?? ($p['inline_data']['data'] ?? '');
            if ($b !== '') $out['img'][] = (string) $b;
        }
    }
    if ($out['text'] === '' && !$out['img']) throw new RuntimeException('AI không trả lời gì (model ' . $model . ')');
    return $out;
}

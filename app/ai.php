<?php
declare(strict_types=1);
/**
 * Phòng AI. 23/12 chị giao: đặt việc, đặt lịch, chọn AI nào làm; Claude mỗi sáng đọc rồi điều phối; không dùng khoá API,
 * ChatGPT và Gemini làm qua Javis (tài khoản chị đã đăng nhập trên máy) hoặc ChatGPT vào thẳng bằng mcp.php.
 * data/ai.json {req:[lượt việc], jobs:[việc theo lịch], seen:{javis,mcp}, tong:[bản tổng hợp mỗi sáng], cfg, pullAt}; ảnh ở data/ai-img.
 * Mọi thứ ghi lên Google Sheets "AI OS". Phần ai_ask bằng khoá chỉ còn cho dịch việc sang tiếng Anh (viec-en.php) nếu có khoá cũ.
 */

const AI_ROOMS = ['Chung', 'Chiến lược', 'Sale', 'Marketing', 'Sản phẩm', 'Tài chính', 'Vận hành', 'Nhân sự', 'Quầy', 'Hệ thống noibo'];
const AI_KINDS = ['Làm việc / tra cứu', 'Sửa hoặc thêm tính năng noibo', 'Báo cáo, phân tích', 'Viết nội dung', 'Tạo ảnh'];
const AI_WHO = ['Claude chọn giúp', 'Claude', 'ChatGPT', 'Gemini'];
const AI_PULL_EVERY = 600;

function ai_now(): DateTimeImmutable { return new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')); }

function ai_data(): array
{
    $d = jload('ai', []);
    foreach (['req' => [], 'jobs' => [], 'cfg' => [], 'seen' => [], 'tong' => [], 'pullAt' => 0] as $k => $v) if (!isset($d[$k])) $d[$k] = $v;
    return $d;
}

function ai_keys(): array { return jload('ai_keys', []); }

function ai_mask(string $k): string { return $k === '' ? '' : '••••' . substr($k, -4); }

/** Đọc, sửa, lưu data/ai.json trong một lượt khoá: trang web, Javis, ChatGPT cùng ghi thì không mất của nhau. */
function ai_tx(callable $fn)
{
    return ob_locked(function () use ($fn) { $d = ai_data(); $r = $fn($d); jsave('ai', $d); return $r; });
}

function ai_dirty(array &$r): void { $r['_sync'] = 0; $r['_rev'] = (int) ($r['_rev'] ?? 0) + 1; }

function ai_code(array $d): string
{
    $codes = array_column($d['req'], 'Mã'); $t = ai_now();
    do { $c = 'AI-' . $t->format('ymd-His'); $t = $t->modify('+1 second'); } while (in_array($c, $codes, true));
    return $c;
}

/** Thêm một lượt việc. $x: by, phone, room, kind, text, who, pri, job. */
function ai_add(array &$d, array $x): string
{
    $code = ai_code($d);
    $d['req'][] = ['Mã' => $code, 'Gửi lúc' => ai_now()->format('d/m/Y H:i'), 'Người gửi' => $x['by'], 'Phòng' => $x['room'], 'Loại' => $x['kind'],
        'Yêu cầu' => $x['text'], 'Ưu tiên' => $x['pri'] ?? 'Thường', 'Trạng thái' => 'Mới', 'Kết quả' => '', 'Link' => '', 'Claude cập nhật lúc' => '', 'Ghi chú chị' => '',
        'AI làm' => $x['who'], 'Việc lịch' => $x['job'] ?? '', 'Dữ liệu kèm' => '', '_by' => $x['phone'], '_sync' => 0, '_rev' => 1];
    if (count($d['req']) > 600) $d['req'] = array_slice($d['req'], -600);
    return $code;
}

/** Ngày này có phải ngày làm của việc theo lịch không. */
function ai_job_on(array $j, DateTimeImmutable $t): bool
{
    if (empty($j['on'])) return false;
    return match ($j['freq'] ?? 'ngay') {
        'tuan' => in_array((int) $t->format('N'), array_map('intval', $j['days'] ?? []), true),
        'thang' => (int) $t->format('j') === (int) ($j['dom'] ?? 1),
        default => true,
    };
}

/** Claude vào mỗi sáng 7:13 nên việc của Claude ra từ 0 giờ; ChatGPT, Gemini ra đúng giờ hẹn. */
function ai_job_time(array $j): string { return in_array($j['who'] ?? '', ['ChatGPT', 'Gemini'], true) ? ($j['time'] ?? '08:00') : '00:00'; }

/** Tới ngày giờ thì tạo lượt việc. Lượt trước chưa xong thì không tạo chồng. */
function ai_due(array &$d): int
{
    $t = ai_now(); $day = $t->format('Y-m-d'); $n = 0;
    foreach ($d['jobs'] as &$j) {
        if (($j['last'] ?? '') === $day || !ai_job_on($j, $t) || $t->format('H:i') < ai_job_time($j)) continue;
        $j['last'] = $day;
        foreach ($d['req'] as $r) if (($r['Việc lịch'] ?? '') === $j['id'] && in_array($r['Trạng thái'], ['Mới', 'Đang làm'], true)) continue 2;
        ai_add($d, ['by' => $j['by'], 'phone' => $j['phone'], 'room' => $j['room'], 'kind' => $j['kind'], 'text' => $j['text'], 'who' => $j['who'], 'job' => $j['id']]);
        $n++;
    }
    unset($j);
    return $n;
}

function ai_job_when(array $j): string
{
    $T = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
    $w = match ($j['freq'] ?? 'ngay') { 'tuan' => implode(', ', array_map(fn($x) => $T[(int) $x] ?? '', $j['days'] ?? [])), 'thang' => 'Ngày ' . ($j['dom'] ?? 1) . ' hằng tháng', default => 'Mọi ngày' };
    return $w . ' · ' . (in_array($j['who'], ['ChatGPT', 'Gemini'], true) ? $j['time'] : '7:13 sáng');
}

/** Ra lượt việc tới giờ, gửi lên AI OS, đọc lại kết quả Claude ghi. Gọi mạng ngoài khoá. */
function ai_sync(bool $force = false): void
{
    ai_tx(fn(&$d) => ai_due($d));
    if (!cfg('api_url')) return;
    $d = ai_data();
    $out = array_values(array_filter($d['req'], fn($r) => empty($r['_sync'])));
    if ($out || !empty($d['jobsDirty'])) {
        $rows = array_map(fn($r) => array_filter($r, fn($k) => $k[0] !== '_', ARRAY_FILTER_USE_KEY) + ['_ket' => empty($r['_ket']) ? 0 : 1], $out);
        $jobs = array_map(fn($j) => [$j['id'], $j['name'], $j['room'], $j['who'], ai_job_when($j), !empty($j['on']) ? 'Bật' : 'Tắt', $j['text'], $j['by']], $d['jobs']);
        $rev = array_column($out, '_rev', 'Mã'); $jr = $d['jobsDirty'] ?? 0;
        try { api_call('POST', [], ['action' => 'aiSync', 'rows' => $rows, 'jobs' => $jobs]); $err = ''; } catch (Throwable $e) { $err = $e->getMessage(); }
        ai_tx(function (&$d) use ($rev, $err, $jr) {
            if ($err !== '') { $d['pushErr'] = $err; return; }
            unset($d['pushErr']); if (($d['jobsDirty'] ?? 0) === $jr) $d['jobsDirty'] = 0;
            foreach ($d['req'] as &$r) if (isset($rev[$r['Mã']]) && $rev[$r['Mã']] === ($r['_rev'] ?? 0)) { $r['_sync'] = 1; $r['_ket'] = 0; }
        });
    } elseif (isset($d['pushErr'])) ai_tx(function (&$d) { unset($d['pushErr']); }); // không còn gì chờ gửi: lỗi cũ hết ý nghĩa
    if (!$force && time() - (int) $d['pullAt'] < AI_PULL_EVERY) return;
    ai_tx(function (&$d) { $d['pullAt'] = time(); });
    try {
        $res = api_call('GET', ['what' => 'ai']);
        // Bản Apps Script cũ không có 'ai': coi là lỗi, đừng đánh dấu mọi dòng là chưa gửi
        if (!array_key_exists('ai', $res)) throw new RuntimeException('Apps Script chưa có phần Phòng AI');
        if (isset($res['ai']['err'])) throw new RuntimeException((string) $res['ai']['err']);
        $by = array_column($res['ai'], null, 'Mã');
        ai_tx(function (&$d) use ($by, $res) {
            foreach ($d['req'] as &$r) {
                if (empty($r['_sync'])) continue; // web vừa đổi, chưa gửi: đừng để bản cũ trên Sheets đè lên
                $s = $by[$r['Mã']] ?? null;
                if (!$s) { ai_dirty($r); continue; } // chưa có trên Sheets: gửi lại
                foreach (['Trạng thái', 'Kết quả', 'Link', 'Claude cập nhật lúc', 'AI làm', 'Dữ liệu kèm'] as $c) if (($s[$c] ?? '') !== '' || $c === 'Kết quả') $r[$c] = (string) ($s[$c] ?? '');
            }
            unset($r);
            if (isset($res['aiTong']) && is_array($res['aiTong'])) $d['tong'] = array_slice($res['aiTong'], -30);
            unset($d['pullErr']);
        });
    } catch (Throwable $e) { $m = $e->getMessage(); ai_tx(function (&$d) use ($m) { $d['pullErr'] = $m; }); }
}

/* ---------- Javis, ChatGPT vào nhận việc và trả kết quả ---------- */

/** Việc đang chờ của một AI. $take: nhận luôn (40 phút không trả thì người khác nhận lại, quá 3 lần thì báo chị). */
function ai_take(array $whos, string $agent, bool $take, int $max = 3): array
{
    return ai_tx(function (&$d) use ($whos, $agent, $take, $max) {
        $out = [];
        foreach ($d['req'] as &$r) {
            if (!in_array($r['AI làm'] ?? '', $whos, true)) continue;
            $stuck = $r['Trạng thái'] === 'Đang làm' && time() - (int) ($r['_takeAt'] ?? 0) > 2400;
            if ($r['Trạng thái'] !== 'Mới' && !$stuck) { if ($take || $r['Trạng thái'] !== 'Đang làm') continue; }
            if ($take && (int) ($r['_try'] ?? 0) >= 3) {
                $r['Trạng thái'] = 'Cần chị'; $r['Kết quả'] = $r['AI làm'] . ' nhận 3 lần mà chưa trả kết quả. ' . ($r['_err'] ?? 'Chị xem Javis trên máy còn mở không, rồi bấm Gửi lại.'); $r['_ket'] = 1; ai_dirty($r); continue;
            }
            if (count($out) >= $max) break;
            if ($take) { $r['Trạng thái'] = 'Đang làm'; $r['_takeAt'] = time(); $r['_try'] = (int) ($r['_try'] ?? 0) + 1; $r['_agent'] = $agent; $r['_ket'] = 1; ai_dirty($r); }
            $out[] = ['code' => $r['Mã'], 'who' => $r['AI làm'], 'room' => $r['Phòng'], 'kind' => $r['Loại'], 'text' => $r['Yêu cầu'], 'data' => $r['Dữ liệu kèm'] ?? '', 'note' => $r['Ghi chú chị'] ?? ''];
        }
        unset($r);
        return $out;
    });
}

/** Lưu ảnh AI gửi lên (base64). Chỉ nhận ảnh thật. */
function ai_img_save(string $b64): string
{
    $bin = base64_decode($b64, true);
    if ($bin === false || strlen($bin) > 12 * 1048576) throw new RuntimeException('Ảnh hỏng hoặc quá 12 MB');
    $t = @getimagesizefromstring($bin)['mime'] ?? '';
    $ext = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'][$t] ?? '';
    if ($ext === '') throw new RuntimeException('Chỉ nhận ảnh PNG, JPG, WEBP');
    if (!is_dir(DATA . '/ai-img')) mkdir(DATA . '/ai-img', 0750, true);
    $f = 'img-' . ai_now()->format('ymd-His') . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
    file_put_contents(DATA . '/ai-img/' . $f, $bin);
    return $f;
}

/** AI trả kết quả. Lỗi thì để lại "Mới" cho lần sau, không ghi đè việc đã xong hoặc đã huỷ. */
function ai_done(string $code, array $whos, string $agent, string $text, array $imgs = [], string $link = '', string $err = ''): array
{
    $files = $err === '' ? array_map('ai_img_save', array_slice($imgs, 0, 6)) : [];
    if ($err === '' && trim($text) === '' && !$files) throw new RuntimeException('Chưa có kết quả');
    if ($link !== '' && !preg_match('#^https://\S{4,500}$#', $link)) $link = '';
    return ai_tx(function (&$d) use ($code, $whos, $agent, $text, $files, $link, $err) {
        foreach ($d['req'] as &$r) {
            if ($r['Mã'] !== $code || !in_array($r['AI làm'] ?? '', $whos, true)) continue;
            if (!in_array($r['Trạng thái'], ['Mới', 'Đang làm'], true)) throw new RuntimeException('Việc này đang là "' . $r['Trạng thái'] . '", không nhận kết quả nữa');
            if ($err !== '') { $r['Trạng thái'] = 'Mới'; $r['_err'] = mb_substr($err, 0, 300); $r['_ket'] = 1; ai_dirty($r); return ['code' => $code, 'retry' => true]; }
            $r['Trạng thái'] = 'Xong'; $r['Kết quả'] = mb_substr(trim($text), 0, 20000) ?: 'Đã tạo ' . count($files) . ' ảnh.';
            if ($link !== '') $r['Link'] = $link;
            if ($files) $r['_img'] = $files;
            $r['Claude cập nhật lúc'] = ai_now()->format('d/m/Y H:i'); $r['_agent'] = $agent; unset($r['_err']); $r['_ket'] = 1; ai_dirty($r);
            return ['code' => $code, 'done' => true];
        }
        throw new RuntimeException('Không thấy việc ' . $code);
    });
}

/** Ghi lần cuối một AI vào nối, để Phòng AI hiện đang nối hay không. */
function ai_seen(string $k, array $v): void { ai_tx(function (&$d) use ($k, $v) { $d['seen'][$k] = $v + ['at' => time()]; }); }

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

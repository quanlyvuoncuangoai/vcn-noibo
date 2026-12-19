<?php
declare(strict_types=1);
/**
 * Cọc vé web (chị dặn 19/12): khách đặt vé trên website nhận mã QR cọc. Khách gửi ẢNH chuyển khoản cọc thì vườn mới xác nhận.
 *
 *  - Link cho khách: coc.php?b=VCN-xxxx-xxxx&k=<chữ ký>. Khách xem đơn, quét QR cọc, gửi ảnh chuyển khoản (máy nén nhẹ trước khi gửi).
 *  - Ảnh lưu trên web: data/vecoc/<mã>.jpg; trạng thái ở data/ve_coc.json. Gửi ảnh xong tạo một việc Task OS cho Sale xác nhận.
 *  - Sale / Tài chính / chị xem ảnh trong noibo (Lịch khách › Quầy hôm nay và trang đơn), bấm "Đúng, xác nhận cọc" hoặc "Chưa đúng" (ghi lý do).
 *  - Xác nhận xong: web hiện "Đã cọc" ngay (vc_overlay ghép vào dữ liệu), rồi gửi Apps Script `veCoc` ghi Sales OS · Đặt vé Web
 *    (Đã trả, Còn lại, Thanh toán = "Đã cọc", thêm cột Ảnh cọc, Xác nhận cọc). Hàng gửi này đi riêng, lỗi thì đợt sau gửi lại.
 */

function vc_all(): array { return jload('ve_coc', []); }
function vc_dir(): string { return DATA . '/vecoc'; }
function vc_img(string $code): string { return vc_dir() . '/' . preg_replace('/[^A-Z0-9-]/', '', strtoupper($code)) . '.jpg'; }
function vc_ok_code(string $c): bool { return (bool) preg_match('/^VCN-[A-Z0-9]{2,8}-[A-Z0-9]{2,8}$/', $c); }

/** Chữ ký link khách: không đoán được link của đơn khác. */
function vc_sig(string $code): string
{
    $sec = (string) cfg('api_key') ?: (string) (jload('secret', [])['k'] ?? '');
    if ($sec === '') { $sec = bin2hex(random_bytes(16)); jsave('secret', ['k' => $sec]); }
    return substr(hash_hmac('sha256', 'coc|' . strtoupper($code), $sec), 0, 12);
}
function vc_link(string $code): string
{
    $host = $_SERVER['HTTP_HOST'] ?? 'noibo.vuoncuangoai.com';
    $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    return 'https://' . $host . $dir . '/coc.php?b=' . rawurlencode(strtoupper($code)) . '&k=' . vc_sig($code);
}

function vc_walkin(string $code): ?array
{
    foreach ((sheet_data(false)['walkins'] ?? []) as $w) if (strtoupper((string) ($w['Mã đặt chỗ'] ?? '')) === strtoupper($code)) return $w;
    return null;
}
function vc_money($v): int { return (int) preg_replace('/\D/', '', (string) $v); }

function vc_lock(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/ve_coc.lock', 'c'); flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

/** Khách gửi ảnh cọc. $jpg là ảnh đã kiểm (JPEG). */
function vc_upload(string $code, string $jpg, int $amt, string $note): array
{
    return vc_lock(function () use ($code, $jpg, $amt, $note) {
        $all = vc_all(); $old = $all[$code] ?? [];
        if (($old['st'] ?? '') === 'ok') throw new RuntimeException('Vườn đã xác nhận cọc đơn này rồi ạ.');
        if (count(array_filter($all, fn($x) => ($x['st'] ?? '') === 'cho' && time() - (int) ($x['t'] ?? 0) < 3600)) > 60) throw new RuntimeException('Hệ thống đang bận, anh/chị thử lại sau ít phút giúp vườn ạ.');
        if (!is_dir(vc_dir())) mkdir(vc_dir(), 0750, true);
        file_put_contents(vc_img($code), $jpg);
        $all[$code] = ['st' => 'cho', 't' => time(), 'at' => (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('d/m/Y H:i'), 'amt' => $amt, 'note' => mb_substr($note, 0, 200), 'n' => (int) ($old['n'] ?? 0) + 1];
        jsave('ve_coc', $all);
        return $all[$code];
    });
}

/** Sale / Tài chính / chị xác nhận hoặc báo chưa đúng. */
function vc_decide(string $code, bool $ok, int $amt, string $why, string $by): array
{
    $r = vc_lock(function () use ($code, $ok, $amt, $why, $by) {
        $all = vc_all(); $x = $all[$code] ?? null;
        if (!$x) throw new RuntimeException('Đơn này chưa có ảnh cọc');
        $now = (new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('d/m/Y H:i');
        if ($ok) {
            if ($amt <= 0) throw new RuntimeException('Ghi số tiền cọc đã nhận');
            $x = array_merge($x, ['st' => 'ok', 'amt' => $amt, 'by' => $by, 'okAt' => $now, 'sent' => false, 'err' => '', 'why' => '']);
        } else {
            if (mb_strlen(trim($why)) < 3) throw new RuntimeException('Ghi lý do chưa đúng (sai số tiền, chưa thấy tiền vào…)');
            $x = array_merge($x, ['st' => 'sai', 'by' => $by, 'okAt' => $now, 'why' => mb_substr(trim($why), 0, 200)]);
        }
        $all[$code] = $x; jsave('ve_coc', $all);
        return $x;
    });
    // web thấy ngay
    $c = jload('cache', null);
    if (is_array($c)) { vc_overlay($c); jsave('cache', $c); }
    return $r;
}

/** Ghép trạng thái cọc vào danh sách vé web (walkins): _coc = cho|ok|sai; đã xác nhận thì Thanh toán = Đã cọc, Đã trả = số cọc. */
function vc_overlay(array &$data): void
{
    $all = vc_all(); if (!$all || empty($data['walkins']) || !is_array($data['walkins'])) return;
    foreach ($data['walkins'] as $i => $w) {
        $code = strtoupper((string) ($w['Mã đặt chỗ'] ?? '')); $x = $all[$code] ?? null; if (!$x) continue;
        $data['walkins'][$i]['_coc'] = $x['st']; $data['walkins'][$i]['_cocAt'] = $x['at'] ?? ''; $data['walkins'][$i]['_cocAmt'] = (int) ($x['amt'] ?? 0);
        if (!empty($x['why'])) $data['walkins'][$i]['_cocWhy'] = $x['why'];
        if ($x['st'] === 'ok') {
            $paid = max(vc_money($w['Đã trả'] ?? 0), (int) $x['amt']);
            $data['walkins'][$i]['Đã trả'] = (string) $paid; $data['walkins'][$i]['Còn lại'] = (string) max(0, vc_money($w['Tổng'] ?? 0) - $paid);
            if (!preg_match('/đã|thanh toán đủ/iu', (string) ($w['Thanh toán'] ?? ''))) $data['walkins'][$i]['Thanh toán'] = 'Đã cọc';
        }
    }
}

/** Danh sách cho noibo: chờ xác nhận trước. */
function vc_list(): array
{
    $o = [];
    foreach (vc_all() as $code => $x) {
        if (($x['st'] ?? '') !== 'cho' && time() - (int) ($x['t'] ?? 0) > 30 * 86400) continue;
        $w = vc_walkin($code) ?? [];
        $o[] = ['code' => $code, 'st' => $x['st'], 'at' => $x['at'] ?? '', 'amt' => (int) ($x['amt'] ?? 0), 'note' => $x['note'] ?? '', 'by' => $x['by'] ?? '', 'okAt' => $x['okAt'] ?? '', 'why' => $x['why'] ?? '',
            'sent' => !empty($x['sent']), 'err' => $x['err'] ?? '', 'name' => (string) ($w['Họ tên'] ?? ''), 'phone' => (string) ($w['SĐT'] ?? ''), 'day' => (string) ($w['Ngày đến'] ?? ''),
            'want' => vc_money($w['Cọc'] ?? 0), 'total' => vc_money($w['Tổng'] ?? 0)];
    }
    usort($o, fn($a, $b) => ($a['st'] === 'cho' ? 0 : 1) <=> ($b['st'] === 'cho' ? 0 : 1) ?: strcmp($b['at'], $a['at']));
    return $o;
}

function vc_due(): bool
{
    if (!cfg('api_url')) return false;
    foreach (vc_all() as $x) if (($x['st'] ?? '') === 'ok' && empty($x['sent']) && time() - (int) ($x['try'] ?? 0) > 600) return true;
    return false;
}

/** Gửi các cọc đã xác nhận về Sales OS. */
function vc_sync(): array
{
    $n = 0; $err = '';
    foreach (vc_all() as $code => $x) {
        if (($x['st'] ?? '') !== 'ok' || !empty($x['sent'])) continue;
        $w = vc_walkin($code);
        try {
            api_call('POST', [], ['action' => 'veCoc', 'code' => $code, 'row' => (int) ($w['_row'] ?? 0), 'amt' => (int) $x['amt'], 'by' => (string) ($x['by'] ?? ''), 'at' => (string) ($x['okAt'] ?? ''),
                'img' => 'noibo · coc.php?img=' . $code]);
            vc_lock(function () use ($code) { $a = vc_all(); if (isset($a[$code])) { $a[$code]['sent'] = true; $a[$code]['err'] = ''; jsave('ve_coc', $a); } });
            $n++;
        } catch (Throwable $e) {
            $err = $e->getMessage();
            vc_lock(function () use ($code, $err) { $a = vc_all(); if (isset($a[$code])) { $a[$code]['err'] = mb_substr($err, 0, 200); $a[$code]['try'] = time(); jsave('ve_coc', $a); } });
            if (stripos($err, 'không hợp lệ') !== false) break; // Apps Script chưa có bản mới: đợi
        }
    }
    return ['n' => $n, 'err' => $err];
}

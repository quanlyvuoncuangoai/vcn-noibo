<?php
declare(strict_types=1);
/**
 * Đăng ký ca làm (chị dặn 22/12): Vận hành đặt người ở Phòng Vận hành (order nhân công, data/vhb_glob.json › orders) và mở đăng ký;
 * các bạn vào noibo.vuoncuangoai.com/lichnhansu (không đăng nhập) xem lương, quyền lợi, yêu cầu rồi đăng ký. Ai trước được trước.
 *
 * Order mở đăng ký có thêm: open, lock, title, amt, unit, bonus (thưởng), perks (quyền lợi, hỗ trợ), req, train, job, reg[].
 * reg: {n: tên bạn ghi, sys: tên trong hệ thống, p: SĐT, st: ok|hold|wait, k: đã từng làm, code, at, t: băm mã máy, tr: đã xem train}
 *  - ok   = đã nhận ca, sys nằm trong order.names (Lịch thời vụ, xếp vai trò dùng chung).
 *  - hold = bạn mới, giữ chỗ chờ Vận hành gọi rồi bấm Nhận.  - wait = ca đã đủ, chờ có người bỏ.
 * Bạn mới (SĐT chưa có trong People OS): tự tạo hồ sơ HNV- hoặc TV-, nhớ ở data/lns_new.json tới khi Vận hành bấm Nhận.
 */
require_once __DIR__ . '/outbox.php';
require_once __DIR__ . '/nhansu.php';
require_once __DIR__ . '/lichtv.php';

const LNS_TPL = ['from', 'to', 'amt', 'unit', 'bonus', 'perks', 'req', 'train', 'job'];

function lns_txt($v, int $n): string { return mb_substr(trim((string) $v), 0, $n); }

/** Số chỗ đã có người (đã nhận + đang giữ cho bạn mới). */
function lns_taken(array $o): int
{
    return count($o['names'] ?? []) + count(array_filter($o['reg'] ?? [], fn($r) => ($r['st'] ?? '') === 'hold'));
}

function lns_st(array &$o): void { if (($o['st'] ?? '') !== 'Huỷ') $o['st'] = lns_taken($o) >= (int) $o['qty'] ? 'Đủ người' : 'Chờ người'; }

/** Lúc ca bắt đầu (giờ Việt Nam). Chưa ghi giờ thì tính cuối ngày. */
function lns_start(array $o): int
{
    $t = preg_match('/^\d{2}:\d{2}$/', (string) ($o['from'] ?? '')) ? $o['from'] : '23:59';
    return (new DateTime($o['date'] . ' ' . $t, new DateTimeZone('Asia/Ho_Chi_Minh')))->getTimestamp();
}

function lns_overlap(array $a, array $b): bool
{
    $f = fn($o) => ($o['from'] ?? '') ?: '00:00'; $t = fn($o) => ($o['to'] ?? '') ?: '24:00';
    return ($a['date'] ?? '') === ($b['date'] ?? '') && $f($a) < $t($b) && $f($b) < $t($a);
}

/** Đưa vào / bỏ khỏi ô vai trò của ngày. $day, $cur: ngày Phòng Vận hành đang sửa (chưa lưu xuống đĩa), ngày khác thì đọc rồi lưu ngay. */
function lns_slot(array $o, string $name, bool $add, ?array &$day, string $cur): void
{
    $same = $day !== null && $o['date'] === $cur;
    $d = $same ? $day : jload('vhb_' . $o['date'], []);
    $slot = (array) ($d['slot'] ?? []);
    if ($add) { foreach ($slot as $z => $L) $slot[$z] = array_values(array_filter((array) $L, fn($x) => $x !== $name)); $slot[$o['role']][] = $name; }
    elseif (isset($slot[$o['role']])) $slot[$o['role']] = array_values(array_filter((array) $slot[$o['role']], fn($x) => $x !== $name));
    $d['slot'] = array_filter($slot);
    if ($same) $day = $d; else jsave('vhb_' . $o['date'], $d);
}

/** Nhận một người vào ca: có tên trong order, trong ô vai trò, và dòng Lịch thời vụ. */
function lns_accept(array &$o, int $i, string $by, ?array &$day, string $cur): void
{
    $o['reg'][$i]['st'] = 'ok';
    $nm = (string) $o['reg'][$i]['sys'];
    if (!in_array($nm, $o['names'] ?? [], true)) $o['names'][] = $nm;
    lns_slot($o, $nm, true, $day, $cur);
    ltv_later($o, $nm, 'Đã xếp', $by);
}

/** Sau khi có người ra hoặc tăng số người: bỏ đăng ký của tên Vận hành đã gỡ, đưa bạn chờ đầu tiên lên. */
function lns_settle(array &$o, string $by, ?array &$day, string $cur): void
{
    $o['reg'] = array_values(array_filter($o['reg'] ?? [], fn($r) => ($r['st'] ?? '') !== 'ok' || in_array($r['sys'], $o['names'] ?? [], true)));
    foreach ($o['reg'] as $i => $r) {
        if (lns_taken($o) >= (int) $o['qty']) break;
        if ($r['st'] !== 'wait') continue;
        if (!empty($r['k'])) lns_accept($o, $i, $by, $day, $cur); else $o['reg'][$i]['st'] = 'hold';
    }
    lns_st($o);
}

/** Bỏ một đăng ký theo SĐT. */
function lns_drop(array &$o, string $phone, string $by, ?array &$day, string $cur): void
{
    foreach ($o['reg'] ?? [] as $i => $r) {
        if ($r['p'] !== $phone) continue;
        if ($r['st'] === 'ok') {
            $o['names'] = array_values(array_filter($o['names'] ?? [], fn($x) => $x !== $r['sys']));
            lns_slot($o, (string) $r['sys'], false, $day, $cur);
            ltv_later($o, (string) $r['sys'], 'Đã bỏ', $by);
        }
        unset($o['reg'][$i]);
    }
    $o['reg'] = array_values($o['reg'] ?? []);
    lns_settle($o, $by, $day, $cur);
}

/** Vận hành bấm Nhận một bạn mới: mọi ca bạn đó đang giữ chỗ đều được nhận, lần sau đăng ký là nhận ngay. */
function lns_confirm(array &$g, string $phone, string $by, ?array &$day, string $cur): void
{
    $today = ob_now()->format('Y-m-d');
    foreach ($g['orders'] as &$o) {
        if (($o['st'] ?? '') === 'Huỷ' || ($o['date'] ?? '') < $today) continue;
        foreach ($o['reg'] ?? [] as $i => $r) {
            if ($r['p'] !== $phone) continue;
            $o['reg'][$i]['k'] = true;
            if ($r['st'] === 'hold') lns_accept($o, $i, $by, $day, $cur);
        }
    }
    unset($o);
    $new = jload('lns_new', []);
    if (isset($new[$phone])) { $new[$phone]['ok'] = true; $new[$phone]['okBy'] = $by; jsave('lns_new', $new); }
}

/** Số bạn mới đang chờ gọi (ca từ hôm nay). */
function lns_holds(): int
{
    $t = ob_now()->format('Y-m-d'); $p = [];
    foreach (jload('vhb_glob', [])['orders'] ?? [] as $o) if (($o['st'] ?? '') !== 'Huỷ' && ($o['date'] ?? '') >= $t)
        foreach ($o['reg'] ?? [] as $r) if (($r['st'] ?? '') === 'hold') $p[$r['p']] = 1;
    return count($p);
}

/** Phần đặt người từ form Vận hành (kiểm và cắt gọn). */
function lns_form(array $b, string $role): array
{
    $open = !empty($b['open']);
    $amt = (int) preg_replace('/\D/', '', (string) ($b['amt'] ?? ''));
    $train = lns_txt($b['train'] ?? '', 500);
    if ($train !== '' && !preg_match('~^https://[^\s"<>]+$~', $train)) throw new RuntimeException('Link train bắt đầu bằng https://');
    if ($open && $amt < 1000) throw new RuntimeException('Ghi mức lương để các bạn thấy rõ trước khi mở đăng ký');
    $from = lns_txt($b['from'] ?? '', 5); $to = lns_txt($b['to'] ?? '', 5);
    if ($open && (!preg_match('/^\d{2}:\d{2}$/', $from) || !preg_match('/^\d{2}:\d{2}$/', $to) || $from >= $to)) throw new RuntimeException('Giờ kết thúc phải sau giờ bắt đầu');
    return ['open' => $open, 'title' => lns_txt($b['title'] ?? '', 80) ?: $role, 'from' => $from, 'to' => $to, 'amt' => $amt, 'unit' => ($b['unit'] ?? '') === 'giờ' ? 'giờ' : 'buổi',
        'bonus' => lns_txt($b['bonus'] ?? '', 800), 'perks' => lns_txt($b['perks'] ?? '', 800), 'req' => lns_txt($b['req'] ?? '', 800), 'train' => $train, 'job' => lns_txt($b['job'] ?? '', 800)];
}

/**
 * Nhớ mẫu của vị trí (ca sau tự điền sẵn) và lưu về People OS › "Mô tả ca theo vị trí", mỗi vị trí một dòng (chị dặn 22/12).
 * Gọi trong ob_locked; lns_tpl_flush() gửi sau khi nhả khoá.
 */
function lns_tpl(array &$g, string $role, array $f): void
{
    $t = array_intersect_key($f, array_flip(LNS_TPL));
    if (($g['tpl'][$role] ?? null) == $t) return;
    $g['tpl'][$role] = $t;
    $GLOBALS['lns_tpl_q'][$role] = $t;
}
function lns_tpl_flush(string $by): void
{
    $q = $GLOBALS['lns_tpl_q'] ?? []; $GLOBALS['lns_tpl_q'] = [];
    if (!cfg('api_url')) return;
    foreach ($q as $role => $t) {
        try {
            ns_save('mota', ['Vị trí' => (string) $role], ['Miêu tả công việc' => $t['job'], 'Yêu cầu' => $t['req'], 'Lương (đ)' => $t['amt'], 'Tính theo' => $t['unit'], 'Thưởng' => $t['bonus'],
                'Quyền lợi, hỗ trợ' => $t['perks'], 'Link train' => $t['train'], 'Khung giờ' => $t['from'] . ' đến ' . $t['to'], 'Người cập nhật' => $by, 'Cập nhật lúc' => ob_stamp()], $by);
        } catch (Throwable $e) { error_log('lichnhansu mô tả: ' . $e->getMessage()); }
    }
}

/** Người này là ai trong hệ thống: k = đã từng làm (nhận ca ngay), name, code. */
function lns_who(string $phone, array $staff): array
{
    $new = jload('lns_new', [])[$phone] ?? null;
    $pend = $new && empty($new['ok']);
    foreach ($staff as $s) {
        if (norm_phone((string) ($s['Số điện thoại'] ?? '')) !== $phone) continue;
        $gone = preg_match('/nghỉ|thôi/iu', (string) ($s['Trạng thái'] ?? '')) === 1;
        return ['k' => !$pend && !$gone, 'name' => (string) ($s['Họ và tên'] ?? ''), 'code' => (string) ($s['Mã nhân sự'] ?? '')];
    }
    $u = users()[$phone] ?? null;
    if ($u && !empty($u['active'])) return ['k' => true, 'name' => (string) $u['name'], 'code' => '-'];
    if ($new) return ['k' => !$pend, 'name' => (string) $new['n'], 'code' => (string) ($new['code'] ?? '')];
    return ['k' => false, 'name' => '', 'code' => ''];
}

/** Một ca cho trang ngoài: không SĐT, không tên đoàn, không ghi chú nội bộ. $h = băm mã máy của người xem. */
function lns_pub(array $o, string $h): array
{
    $given = fn($n) => implode(' ', array_slice(preg_split('/\s+/u', trim((string) preg_replace('/\s*\(\d+\)$/', '', (string) $n))), -2));
    $who = array_map($given, $o['names'] ?? []); $wait = 0; $me = null;
    foreach ($o['reg'] ?? [] as $r) {
        if ($r['st'] === 'hold') $who[] = $given($r['n']);
        if ($r['st'] === 'wait') $wait++;
        if ($h !== '' && hash_equals((string) ($r['t'] ?? ''), $h)) $me = ['st' => $r['st'], 'tr' => !empty($r['tr']), 'pos' => $r['st'] === 'wait' ? $wait : 0];
    }
    $x = ['id' => $o['id'], 'date' => $o['date'], 'role' => $o['role'], 'name' => ($o['title'] ?? '') ?: $o['role'], 'from' => $o['from'], 'to' => $o['to'], 'amt' => (int) ($o['amt'] ?? 0),
        'unit' => $o['unit'] ?? 'buổi', 'bonus' => $o['bonus'] ?? '', 'perks' => $o['perks'] ?? '', 'req' => $o['req'] ?? '', 'job' => $o['job'] ?? '', 'qty' => (int) $o['qty'], 'taken' => min((int) $o['qty'], lns_taken($o)),
        'wait' => $wait, 'lock' => !empty($o['lock']), 'who' => $who, 'hasTrain' => ($o['train'] ?? '') !== '', 'me' => $me, 'soon' => lns_start($o) - time() < 86400];
    if ($me && $me['st'] === 'ok') $x['train'] = $o['train'] ?? '';
    return $x;
}

function lns_list(string $h): array
{
    $t = ob_now()->format('Y-m-d'); $out = [];
    foreach (jload('vhb_glob', [])['orders'] ?? [] as $o)
        if (!empty($o['open']) && ($o['st'] ?? '') !== 'Huỷ' && ($o['date'] ?? '') >= $t && lns_start($o) > time() - 3600) $out[] = lns_pub($o, $h);
    usort($out, fn($a, $b) => strcmp($a['date'] . $a['from'] . $a['id'], $b['date'] . $b['from'] . $b['id']));
    return $out;
}

/** Chặn bấm phá: mỗi mạng 40 lần / giờ. */
function lns_rate(string $ip): void
{
    ob_locked(function () use ($ip) {
        $k = substr(hash('sha256', 'lns|' . $ip), 0, 16); $r = jload('lns_rate', []); $cut = time() - 3600;
        foreach ($r as $i => $L) { $r[$i] = array_values(array_filter($L, fn($t) => $t > $cut)); if (!$r[$i]) unset($r[$i]); }
        if (count($r[$k] ?? []) >= 40) throw new RuntimeException('Bạn bấm nhiều quá, chờ một lát rồi thử lại nha.');
        $r[$k][] = time(); jsave('lns_rate', $r);
    });
}

/** Các bạn đăng ký một ca. Trả về ok | hold | wait. */
function lns_register(string $id, string $name, string $phone, bool $agree, string $h): string
{
    $name = preg_replace('/\s+/u', ' ', preg_replace('/[^\p{L}\p{M}\s\'.-]/u', '', lns_txt($name, 60)));
    $phone = norm_phone($phone);
    if (mb_strlen(trim($name)) < 2) throw new RuntimeException('Bạn ghi họ tên giúp vườn nha.');
    if (!preg_match('/^0\d{9}$/', $phone)) throw new RuntimeException('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
    // Khoá riêng cho cả lượt đăng ký để hai bạn mới cùng lúc không bị trùng mã (đọc People OS có thể lâu, không giữ khoá chung).
    $fp = fopen(DATA . '/lns.lock', 'c'); flock($fp, LOCK_EX);
    try {
        $staff = ns_data(false)['staff'] ?? [];
        $w = lns_who($phone, $staff);
        $made = null;
        $st = ob_locked(function () use ($id, $name, $phone, $agree, $h, $staff, $w, &$made) {
            $g = jload('vhb_glob', []); $at = null; $holds = 0;
            foreach ($g['orders'] ?? [] as $i => $o) {
                if (($o['id'] ?? '') === $id) $at = $i;
                if (($o['date'] ?? '') >= ob_now()->format('Y-m-d') && ($o['st'] ?? '') !== 'Huỷ') foreach ($o['reg'] ?? [] as $r) if ($r['p'] === $phone && $r['st'] !== 'ok') $holds++;
            }
            if ($at === null) throw new RuntimeException('Ca này không còn nữa.');
            $o = $g['orders'][$at];
            if (empty($o['open']) || !empty($o['lock']) || ($o['st'] ?? '') === 'Huỷ') throw new RuntimeException('Ca này đã khoá đăng ký.');
            if (lns_start($o) <= time()) throw new RuntimeException('Ca này đã bắt đầu rồi.');
            if (trim((string) ($o['req'] ?? '')) !== '' && !$agree) throw new RuntimeException('Bạn đọc yêu cầu rồi tích vào ô xác nhận nha.');
            $sys = $w['name'] ?: $name;
            foreach ($g['orders'] as $x) {
                if (($x['st'] ?? '') === 'Huỷ') continue;
                $in = in_array($phone, array_column($x['reg'] ?? [], 'p'), true) || ($w['k'] && in_array($sys, $x['names'] ?? [], true));
                if (!$in) continue;
                if ($x['id'] === $id) throw new RuntimeException('Số này đã có trong ca này rồi. Cần đổi thì bạn nhắn vườn nha.');
                if (lns_overlap($x, $o)) throw new RuntimeException('Số này đã đăng ký một ca khác trùng giờ.');
            }
            if (!$w['k'] && $holds >= 3) throw new RuntimeException('Bạn đang chờ xác nhận 3 ca rồi. Vườn gọi xong bạn đăng ký thêm nha.');
            if ($w['name'] === '') { // bạn mới: hồ sơ mới, tên trùng người khác thì thêm 3 số cuối
                $low = fn($s) => mb_strtolower(trim((string) $s));
                foreach (array_merge(array_column($staff, 'Họ và tên'), array_column(users(), 'name'), array_column(jload('lns_new', []), 'n'), $o['names'] ?? []) as $n)
                    if ($low($n) === $low($sys)) { $sys .= ' (' . substr($phone, -3) . ')'; break; }
                $new = jload('lns_new', []); $day = strtotime('-1 day');
                if (count(array_filter($new, fn($x) => ($x['t'] ?? 0) > $day)) >= 60) throw new RuntimeException('Hôm nay có nhiều bạn mới quá, bạn nhắn vườn giúp nha.');
                $pre = preg_match('/hnv|hoạt náo/iu', (string) $o['role']) ? 'HNV' : 'TV';
                $code = ns_next_code($pre, array_merge($staff, array_map(fn($x) => ['Mã nhân sự' => $x['code'] ?? ''], array_values($new))));
                $new[$phone] = ['n' => $sys, 'code' => $code, 'role' => $o['role'], 't' => time(), 'ok' => false]; jsave('lns_new', $new);
                $made = ['code' => $code, 'n' => $sys, 'p' => $phone, 'role' => $o['role']];
            }
            $full = lns_taken($o) >= (int) $o['qty'];
            $o['reg'][] = ['n' => $name, 'sys' => $sys, 'p' => $phone, 'st' => $full ? 'wait' : 'hold', 'k' => $w['k'], 'code' => $made['code'] ?? ($w['code'] === '-' ? '' : $w['code']), 'at' => ob_stamp(), 't' => $h];
            $i = count($o['reg']) - 1; $none = null;
            if (!$full && $w['k']) lns_accept($o, $i, 'Tự đăng ký', $none, '');
            lns_st($o);
            $g['orders'][$at] = $o; jsave('vhb_glob', $g);
            return $o['reg'][$i]['st'];
        });
        if ($made && cfg('api_url')) {
            $c = ['Họ và tên' => $made['n'], 'Số điện thoại' => $made['p'], 'Trạng thái' => 'Đang làm', 'Ngày bắt đầu' => ob_now()->format('d/m/Y'),
                'Ghi chú cần thiết' => 'Tự đăng ký ca ' . $made['role'] . ' qua lichnhansu, chờ Vận hành gọi xác nhận'];
            $kind = ns_pkind($made['code']);
            if ($kind === 'person') $c += ['Mã vị trí chính' => 'VT08', 'Loại hợp đồng' => 'Thời vụ']; else $c['Cập nhật lúc'] = ob_stamp();
            try { ns_save($kind, ['Mã nhân sự' => $made['code']], $c, 'Trang lichnhansu'); } catch (Throwable $e) { error_log('lichnhansu hồ sơ: ' . $e->getMessage()); }
        }
        ltv_flush();
        return $st;
    } finally { flock($fp, LOCK_UN); fclose($fp); }
}

/** Bỏ ca hoặc tích đã xem train: chỉ máy đã đăng ký mới làm được. */
function lns_mine(string $id, string $h, string $do, bool $v = true): void
{
    ob_locked(function () use ($id, $h, $do, $v) {
        $g = jload('vhb_glob', []);
        foreach ($g['orders'] ?? [] as $i => $o) {
            if (($o['id'] ?? '') !== $id || ($o['st'] ?? '') === 'Huỷ') continue;
            foreach ($o['reg'] ?? [] as $j => $r) {
                if ($h === '' || !hash_equals((string) ($r['t'] ?? ''), $h)) continue;
                if ($do === 'train') $o['reg'][$j]['tr'] = $v;
                else {
                    if ($r['st'] === 'ok' && lns_start($o) - time() < 86400) throw new RuntimeException('Còn dưới 24 giờ, muốn bỏ ca bạn gọi vườn giúp nha.');
                    $none = null; lns_drop($o, (string) $r['p'], 'Tự bỏ ca', $none, '');
                }
                $g['orders'][$i] = $o; jsave('vhb_glob', $g);
                return;
            }
        }
        throw new RuntimeException('Không thấy đăng ký của bạn trên máy này.');
    });
    ltv_flush();
}

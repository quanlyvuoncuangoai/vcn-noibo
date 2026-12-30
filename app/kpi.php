<?php
declare(strict_types=1);
/**
 * KPI tự tính từ việc đã giao (chị dặn 23/12/2026): làm không đúng hẹn, không đạt thì tự trừ điểm.
 *
 * Mỗi việc tới hạn là một lượt chấm, máy chốt sau 0 giờ của ngày hạn:
 *   đúng hẹn = 1 điểm · nộp trễ hoặc bị trả làm lại = nửa điểm · không báo cáo = 0 điểm.
 * Việc hằng ngày tính 1 phần; việc tuần, tháng, quý và việc giao tính 2 phần. Điểm KPI = điểm đạt / điểm tối đa × 100.
 * Việc trước, sau mỗi đoàn chấm theo từng đoàn đã nhận.
 * Không tính: việc chưa duyệt ("Chờ duyệt"), việc không hẹn ngày, ngày nghỉ đã duyệt, lượt được bỏ tính (có lý do).
 * Thưởng theo điểm cả tháng (chị dặn 23/12): mức nằm ở People OS › Thưởng theo bộ phận, Loại "Thưởng KPI", xem kp_bac(). Chị duyệt từng tháng rồi mới ghi vào lương.
 * Lưu ở data/kpi.json (đã chốt tới ngày nào, việc lặp lại chạy từ ngày nào) và data/kpi-YYYY-MM.json (các lượt của tháng).
 */

const KP_START = '2026-12-28'; // chị dời 23/12: tuần này mọi người tập báo cáo, chưa chấm
const KP_BLK = '2026-12-21'; // thứ Hai, mốc đếm việc hai tuần một lần (làm ở tuần sau của mỗi cặp tuần)
const KP_PAY = '2027-01'; // tháng đầu tiên tính thưởng theo điểm, trước đó chỉ xem
const KP_EVERY = 300; // tối đa 5 phút mới dò lại một lần

function kp_day(string $d): DateTimeImmutable { return new DateTimeImmutable($d . ' 00:00:00', new DateTimeZone('Asia/Ho_Chi_Minh')); }
function kp_add(string $d, int $n): string { return kp_day($d)->modify(($n >= 0 ? '+' : '') . $n . ' days')->format('Y-m-d'); }
function kp_iso(string $v): string { return preg_match('/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/', $v, $m) ? sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]) : ''; }

/** Kỳ lặp, giống period() ở assets/app.js: số ngày, 'w' tuần, 'm' tháng, 'q' quý, 0 = không đều. */
function kp_period(string $c): int|string
{
    $c = mb_strtolower($c);
    if (class_exists('Normalizer')) $c = (string) preg_replace('/\p{Mn}/u', '', Normalizer::normalize($c, Normalizer::FORM_D));
    $c = str_replace('đ', 'd', $c);
    if (preg_match('/(truoc|sau) moi doan/', $c) && !str_contains($c, 'hang ')) return 0; // chỉ theo đoàn, xem kp_doan()
    if (str_contains($c, 'hang ngay')) return 1;
    if (preg_match('/(\d)\s*[–-]?\s*(\d)?\s*ngay/u', $c, $m)) return (int) (($m[2] ?? '') !== '' ? $m[2] : $m[1]);
    if (str_contains($c, 'hai tuan')) return 14;
    if (preg_match('/hang tuan|cuoi tuan/', $c)) return 'w';
    if (preg_match('/hang quy|3 thang/', $c)) return 'q';
    if (preg_match('/6 thang|hai lan\/nam/', $c)) return 182;
    if (str_contains($c, 'hang thang')) return 'm';
    if (str_contains($c, 'hang nam')) return 365;
    return 0;
}

/** Phần trong ngoặc của Chu kỳ, bỏ dấu: "Hằng tháng (tuần 2, thứ Ba)" → "tuan 2, thu ba". */
function kp_in(string $c): string
{
    if (!preg_match('/\(([^)]*)\)/u', $c, $m)) return '';
    $x = mb_strtolower($m[1]);
    if (class_exists('Normalizer')) $x = (string) preg_replace('/\p{Mn}/u', '', Normalizer::normalize($x, Normalizer::FORM_D));
    return str_replace('đ', 'd', $x);
}

/** Các thứ đã hẹn, giống cycDays() ở assets/app.js: 1 = thứ Hai … 7 = Chủ nhật. */
function kp_dows(string $c): array
{
    $out = [];
    foreach (preg_split('/,| va /', kp_in($c)) as $x) {
        $x = trim($x);
        if (str_contains($x, 'chu nhat')) $out[] = 7;
        elseif (preg_match('/(?:^|thu )(hai|ba|tu|nam|sau|bay)$/', $x, $m)) $out[] = ['hai' => 1, 'ba' => 2, 'tu' => 3, 'nam' => 4, 'sau' => 5, 'bay' => 6][$m[1]];
    }
    return $out;
}

/** Ngày có đoàn (data gốc, chưa lọc theo người). */
function kp_ngaydoan(string $day): bool
{
    static $l = null; $l ??= array_flip(doan_days(sheet_data(false)));
    return isset($l[$day]);
}

/** Việc gắn với đoàn, giống cycDoan() ở assets/app.js: ['truoc', số ngày], ['sau', 0], null = không gắn. */
function kp_doan(string $c): ?array
{
    $f = mb_strtolower($c);
    if (class_exists('Normalizer')) $f = (string) preg_replace('/\p{Mn}/u', '', Normalizer::normalize($f, Normalizer::FORM_D));
    $f = str_replace('đ', 'd', $f);
    if (str_contains($f, 'truoc moi doan')) return ['truoc', preg_match('/truoc moi doan[^(,]*\((\d+) ngay/', $f, $m) ? (int) $m[1] : 1];
    return str_contains($f, 'sau moi doan') ? ['sau', 0] : null;
}
/** Ngày $day phải làm vì có đoàn. */
function kp_vidoan(string $c, string $day): bool
{
    $g = kp_doan($c);
    return ($g || str_contains(kp_in($c), 'co doan')) && kp_ngaydoan(kp_add($day, $g ? $g[1] : 0));
}

/** Việc lặp lại có hẹn làm đúng ngày $day không, giống planned() ở assets/app.js. */
function kp_plan(string $c, string $day): bool
{
    if (kp_vidoan($c, $day)) return true;
    $p = kp_period($c); $ds = kp_dows($c); $d = kp_day($day); $w = (int) $d->format('N');
    if (is_int($p) && $p >= 1 && $p <= 3) return !$ds || in_array($w, $ds, true);
    if (($p === 'm' || $p === 'q') && preg_match('/(?:^|, *)ngay (\d{1,2})/', kp_in($c), $m)) {
        if ((int) $d->format('j') !== min((int) $m[1], (int) $d->format('t'))) return false;
        $in = kp_in($c);
        return $p === 'm' || ((int) $d->format('n') - 1) % 3 === (str_contains($in, 'dau quy') ? 0 : (str_contains($in, 'giua quy') ? 1 : 2));
    }
    if ($p === 0 || !in_array($w, $ds, true)) return false;
    if ($p === 'w') return true;
    if ($p === 14) return (((int) kp_day(KP_BLK)->diff($d)->format('%r%a') % 14) + 14) % 14 >= 7;
    $in = kp_in($c); if (!preg_match('/tuan (\d)/', $in, $m) || (int) ceil((int) $d->format('j') / 7) !== (int) $m[1]) return false;
    if ($p === 'm') return true;
    if ($p === 182 || $p === 365) return preg_match('/thang ([\d, va]+)/', $in, $m) && in_array($d->format('n'), preg_split('/\D+/', $m[1]), true);
    $q = str_contains($in, 'dau quy') ? 0 : (str_contains($in, 'giua quy') ? 1 : (str_contains($in, 'cuoi quy') ? 2 : -1));
    return $p === 'q' && ((int) $d->format('n') - 1) % 3 === $q;
}

/** Việc tuần người làm tự chọn ngày (chị dặn 30/12): số lần phải làm mỗi kỳ, giống flexN() ở assets/app.js; 0 = không phải loại này. */
function kp_flex(string $c): int
{
    $p = kp_period($c);
    if ($p === 'w' || $p === 14) return 1;
    return $p === 1 && !kp_doan($c) && !str_contains(kp_in($c), 'co doan') ? count(kp_dows($c)) : 0;
}

/** Kỳ của việc lặp lại kết thúc đúng ngày $day thì trả ngày đầu kỳ; chưa hết kỳ thì ''. */
function kp_block(int|string $p, string $day, array $dow = [], bool $doan = false): string
{
    $d = kp_day($day);
    if ($p === 'w') return $d->format('N') === '7' ? kp_add($day, -6) : '';
    if ($p === 'm') return $d->format('j') === $d->format('t') ? $d->format('Y-m-01') : '';
    if ($p === 'q') return $d->format('j') === $d->format('t') && (int) $d->format('n') % 3 === 0 ? $d->modify('first day of -2 months')->format('Y-m-d') : '';
    if (!is_int($p) || $p < 1) return '';
    if ($p === 14 && $dow) return ((int) kp_day(KP_BLK)->diff($d)->format('%r%a') % 14 + 14) % 14 === 13 ? kp_add($day, -13) : '';
    if ($p === 1 && $dow && !$doan && !in_array((int) $d->format('N'), $dow, true)) return '';
    $i = (int) kp_day(KP_START)->diff($d)->format('%r%a');
    return $i >= 0 && $i % $p === $p - 1 ? kp_add($day, 1 - $p) : '';
}

/**
 * Tên trong cột Người làm → tài khoản đang dùng. "Duy" có hai người thì lấy người đúng bộ phận của việc.
 * Tên không có tài khoản đang mở (đã nghỉ, "Đang chờ") hoặc là chị thì không tính KPI.
 */
function kp_people(string $who, string $dept): array
{
    static $us = null;
    $us ??= array_values(array_filter(users(), fn($u) => !empty($u['active'])));
    $out = [];
    foreach (preg_split('/[,;\/+&]|\bvà\b| [-–] /u', $who) as $w) {
        $w = trim($w); if ($w === '') continue;
        $k = person_key($w);
        $hit = array_values(array_filter($us, fn($u) => mb_strtolower(trim((string) $u['name'])) === mb_strtolower($w)));
        if (!$hit) $hit = array_values(array_filter($us, fn($u) => person_key((string) $u['name']) === $k));
        if (!$hit) $hit = array_values(array_filter($us, function ($u) use ($k) { foreach (preg_split('/\s+/u', trim((string) $u['name'])) as $x) if (person_key($x) === $k) return true; return false; }));
        if (count($hit) > 1) { $in = array_values(array_filter($hit, fn($u) => in_array($dept, depts_of($u), true))); $hit = $in ?: array_values(array_filter($hit, fn($u) => ($u['role'] ?? '') === 'dieuhanh')); }
        if ($hit && ($hit[0]['role'] ?? '') !== 'chi') $out[(string) $hit[0]['name']] = 1;
    }
    return array_keys($out);
}

function kp_off(string $name, string $day, array $leaves): bool
{
    foreach ($leaves as $l) {
        if (($l['Trạng thái'] ?? '') !== 'Đã duyệt' || !in_array($l['Buổi'] ?? '', ['', 'Cả ngày'], true)) continue;
        $n = trim((string) ($l['Người nghỉ'] ?? ''));
        if ($n !== $name && person_key($n) !== person_key($name)) continue;
        $a = kp_iso((string) ($l['Từ ngày'] ?? '')); $b = kp_iso((string) ($l['Đến ngày'] ?? '')) ?: $a;
        if ($a !== '' && $day >= $a && $day <= $b) return true;
    }
    return false;
}

function kp_file(string $day): string { return 'kpi-' . substr($day, 0, 7); }

/** Lần báo xong việc lặp lại trong khoảng ngày; không có thì null. */
function kp_done(array $vx, string $code, string $from, string $to): ?array
{
    for ($d = $to; $d >= $from; $d = kp_add($d, -1)) if (isset($vx["$code|$d"])) return $vx["$code|$d"];
    return null;
}
function kp_redo(?array $x): bool { foreach ($x['xem'] ?? [] as $r) if (empty($r['ok'])) return true; return false; }

/** Kết quả một việc giao so với hạn: dat, lai, tre, bo. */
function kp_giao(?array $x, array $t, string $han): string
{
    $sub = $x ? substr((string) ($x['dau'] ?? $x['at']), 0, 10) : '';
    if ($sub === '' && preg_match('/Chờ kiểm tra|Hoàn thành/u', (string) ($t['Trạng thái'] ?? ''))) $sub = kp_iso((string) ($t['Cập nhật lúc'] ?? ''));
    if ($sub === '') return 'bo';
    return $sub > $han ? 'tre' : (kp_redo($x) ? 'lai' : 'dat');
}

/** Dò và chốt điểm: chạy cùng auto_run và lúc mở tab KPI. */
function kp_run(bool $force = false): void
{
    $data = sheet_data(false); $tasks = $data['tasks'] ?? [];
    if (!$tasks) return;
    ob_locked(function () use ($data, $tasks, $force) {
        $m = jload('kpi', []) + ['closed' => kp_add(KP_START, -1), 'seen' => [], 'ran' => 0];
        $m['closed'] = max((string) $m['closed'], kp_add(KP_START, -1)); // dời ngày bắt đầu thì các ngày trước đó không chấm
        $today = ob_now()->format('Y-m-d'); $y = kp_add($today, -1);
        if (!$force && $m['closed'] >= $y && time() - (int) $m['ran'] < KP_EVERY) return;
        $vx = jload('viec_xong', []); $leaves = $data['leaves'] ?? []; $mon = []; $orig = [];
        $load = function (string $day) use (&$mon, &$orig): string { $f = kp_file($day); if (!isset($mon[$f])) $mon[$f] = $orig[$f] = jload($f, []); return $f; };
        // Ngày có đoàn được biết từ hôm nào: đoàn đặt gấp thì không bắt lỗi việc phải làm từ trước đó
        $doan = []; foreach (doan_days($data) as $x) $doan[$x] = $m['doan'][$x] ?? $today;
        $byCode = []; $seen = [];
        foreach ($tasks as $t) {
            $c = (string) ($t['Mã'] ?? ''); $byCode[$c] = $t;
            if (($t['Loại'] ?? '') !== 'Việc giao' && ($t['Trạng thái'] ?? '') === 'Đang áp dụng') $seen[$c] = $m['seen'][$c] ?? $today;
        }
        $put = function (string $day, string $p, array $t, string $k, string $r) use (&$mon, $load) {
            $f = $load($day); $id = ($t['Mã'] ?? '') . ($k === 'giao' ? '' : '|' . $day) . '|' . $p;
            $mon[$f][$id] = ['p' => $p, 'k' => $k, 'c' => (string) $t['Mã'], 't' => (string) $t['Công việc'], 'd' => $day, 'r' => $r] + (isset($mon[$f][$id]['mien']) ? ['mien' => $mon[$f][$id]['mien']] : []);
        };
        // 1. Chốt từng ngày chưa chốt
        for ($day = kp_add($m['closed'], 1); $day <= $y; $day = kp_add($day, 1)) {
            foreach ($tasks as $t) {
                $c = (string) ($t['Mã'] ?? ''); $giao = ($t['Loại'] ?? '') === 'Việc giao';
                if (!$giao && !isset($seen[$c])) continue;
                if ($giao && kp_iso((string) ($t['Hạn'] ?? '')) !== $day) continue;
                $who = kp_people((string) ($t['Người làm'] ?? ''), (string) ($t['Bộ phận'] ?? '')); if (!$who) continue;
                if ($giao) { $r = kp_giao($vx[$c] ?? null, $t, $day); foreach ($who as $p) $put($day, $p, $t, 'giao', $r); continue; }
                $cyc = (string) ($t['Chu kỳ'] ?? '');
                if (kp_period($cyc) === 0) { // việc trước đoàn chốt ở ngày trước đoàn; việc sau đoàn chốt hôm sau
                    if (!($g = kp_doan($cyc))) continue;
                    $e = kp_add($day, $g[0] === 'truoc' ? 1 : -1); if (!isset($doan[$e])) continue;
                    $plan = kp_add($e, -$g[1]); if ($plan < KP_START || $seen[$c] > $plan || $doan[$e] > $plan) continue;
                    $x = kp_done($vx, $c, $g[0] === 'truoc' ? kp_add($plan, -3) : $e, $day); $r = !$x ? 'bo' : (kp_redo($x) ? 'lai' : 'dat');
                    foreach ($who as $p) if ($x || !kp_off($p, $plan, $leaves)) $put($day, $p, $t, 'ky', $r);
                    continue;
                }
                if (kp_flex($cyc) > 1) { // vài lần một tuần: chốt cuối Chủ nhật, đếm số ngày đã làm, không xét đúng thứ
                    $t2 = kp_add($day, -6); if (kp_day($day)->format('N') !== '7' || $t2 < KP_START || $seen[$c] > $t2) continue;
                    $xs = []; for ($i = 0; $i < 7; $i++) if ($x = kp_done($vx, $c, $e = kp_add($t2, $i), $e)) $xs[] = $x;
                    $dow = kp_dows($cyc); sort($dow);
                    foreach ($who as $p) {
                        $n = 0;
                        foreach ($dow as $w) { $e = kp_add($t2, $w - 1); $x = $xs[$n] ?? null; if (!$x && kp_off($p, $e, $leaves)) continue; $n++; $put($e, $p, $t, 'ngay', !$x ? 'bo' : (kp_redo($x) ? 'lai' : 'dat')); }
                    }
                    continue;
                }
                $per = kp_period($cyc); $dow = kp_dows((string) ($t['Chu kỳ'] ?? '')); $from = kp_block($per, $day, $dow, kp_vidoan($cyc, $day));
                if ($from === '' || $from < KP_START || $seen[$c] > $from) continue;
                $x = kp_done($vx, $c, $from, $day); $r = !$x ? 'bo' : (kp_redo($x) ? 'lai' : 'dat');
                // Việc tuần và hai tuần: làm ngày nào trong kỳ cũng đạt; không làm mà nghỉ đúng thứ gợi ý thì không tính
                if ($dow && ($per === 'w' || $per === 14)) {
                    $due = kp_add($day, max($dow) - 7);
                    foreach ($who as $p) if ($r !== 'bo' || !kp_off($p, $due, $leaves)) $put($day, $p, $t, 'ky', $r);
                    continue;
                }
                foreach ($who as $p) if (!($from === $day && kp_off($p, $day, $leaves))) $put($day, $p, $t, is_int($per) && $per <= 3 ? 'ngay' : 'ky', $r);
            }
            $m['closed'] = $day;
        }
        // 2. Dò lại các lượt gần đây: nộp trễ, bị trả làm lại, dời hạn sau khi chốt
        foreach ([kp_add($today, -32), $today] as $d) $load($d);
        foreach ($mon as $f => $items) foreach ($items as $id => $i) {
            if ($i['k'] === 'giao') {
                $t = $byCode[$i['c']] ?? null; $x = $vx[$i['c']] ?? null;
                if ($t && ($h = kp_iso((string) ($t['Hạn'] ?? ''))) !== '' && $h !== $i['d']) {
                    // người giao dời hạn thì tính theo hạn mới; tự giao tự dời sau khi trễ thì vẫn giữ lượt cũ
                    if ($h > $i['d'] && !in_array($i['p'], kp_people((string) ($t['Người giao'] ?? ''), (string) ($t['Bộ phận'] ?? '')), true)) unset($mon[$f][$id]);
                    continue;
                }
                if ($t || $x) $mon[$f][$id]['r'] = kp_giao($x, $t ?? [], $i['d']);
            } elseif ($i['r'] === 'dat') {
                $from = kp_block(kp_period((string) (($byCode[$i['c']] ?? [])['Chu kỳ'] ?? '')), $i['d'], kp_dows((string) (($byCode[$i['c']] ?? [])['Chu kỳ'] ?? '')), true) ?: $i['d'];
                if (kp_redo(kp_done($vx, $i['c'], $from, $i['d']))) $mon[$f][$id]['r'] = 'lai';
            }
        }
        foreach ($mon as $f => $items) if ($items !== $orig[$f]) jsave($f, $items);
        $m['seen'] = $seen; $m['doan'] = $doan; $m['ran'] = time(); jsave('kpi', $m);
    });
}

/** Người được xem điểm cả đội và bỏ tính một lượt: chị, hoặc quản lý vận hành (vừa giao việc vừa coi lại việc). */
function kp_boss(array $u): bool { return ($u['role'] ?? '') === 'chi' || (can($u, 'viec_kiem') && can($u, 'giao_viec')); }

/** Tên những người $u được xem điểm. Quản lý vận hành xem đội vườn, quầy; Sale chỉ chị xem. */
function kp_visible(array $u): array
{
    $out = [];
    foreach (users() as $x) {
        if (empty($x['active']) || ($x['role'] ?? '') === 'chi') continue;
        if ($x['name'] === $u['name'] || ($u['role'] ?? '') === 'chi' || (kp_boss($u) && ($x['role'] ?? '') === 'dieuhanh')) $out[] = (string) $x['name'];
    }
    return $out;
}

/** Người thuộc đội làm vườn: có tên ở tab Bộ phận, dòng Chăm vườn (người thời vụ không có mã vị trí VT04). */
function kp_vuon(string $name): bool
{
    foreach (sheet_data(false)['depts'] ?? [] as $d) if (($d['Bộ phận'] ?? '') === 'Chăm vườn')
        foreach (preg_split('/[,;\/+&]/u', (string) ($d['Nhân sự'] ?? '')) as $w) if (trim($w) !== '' && person_key($w) === person_key($name)) return true;
    return false;
}

/**
 * Mức thưởng KPI của một người: [mã nhân sự, [[từ điểm, số tiền], …] cao xuống thấp]. Chưa có mức thì mảng rỗng.
 * Đọc ở cột Cách tính, dạng "Từ X điểm: Yđ. Từ Z điểm: Wđ" (số thật chỉ nằm ở People OS), nên chị sửa mức ngay ở Phòng Nhân sự › Thưởng.
 */
function kp_bac(string $name): array
{
    require_once __DIR__ . '/nhansu.php';
    $d = ns_data(false); $me = ns_me(['name' => $name], $d['staff'] ?? []); $vt = (string) ($me['Mã vị trí chính'] ?? '');
    $in = [];
    foreach ($d['pos'] ?? [] as $p) if ($vt !== '' && ($p['code'] ?? '') === $vt) { $in = [(string) ($p['name'] ?? ''), (string) ($p['dept'] ?? '')]; break; }
    if (kp_vuon($name)) $in[] = 'Chăm vườn';
    foreach (array_filter($in) as $g) foreach ($d['bonus'] ?? [] as $r) {
        if (($r['Bộ phận'] ?? '') !== $g || ($r['Loại'] ?? '') !== 'Thưởng KPI' || ($r['Trạng thái'] ?? '') !== 'Đang áp dụng') continue;
        preg_match_all('/(\d{2,3})\s*điểm[^\d.]{0,12}([\d.]*\d)\s*đ/u', (string) ($r['Cách tính'] ?? ''), $m, PREG_SET_ORDER);
        $b = array_map(fn($x) => [(int) $x[1], (int) str_replace('.', '', $x[2])], $m);
        usort($b, fn($a, $c) => $c[0] <=> $a[0]);
        if ($b) return [(string) ($me['Mã nhân sự'] ?? ''), $b];
    }
    return [(string) ($me['Mã nhân sự'] ?? ''), []];
}

/** Tiền thưởng theo điểm; chưa có điểm thì null. */
function kp_tien(?int $score, array $bac): ?int
{
    if ($score === null) return null;
    foreach ($bac as [$min, $amt]) if ($score >= $min) return $amt;
    return 0;
}

/** Chị duyệt thưởng KPI tháng trước cho một người: ghi một dòng Đã duyệt vào People OS › Khoản trả thêm. */
function kp_duyet(array $u, string $p): void
{
    if (($u['role'] ?? '') !== 'chi') throw new RuntimeException('Chỉ chị duyệt thưởng');
    $r = null; foreach (kp_view($u, 't')['rows'] as $x) if ($x['p'] === $p) $r = $x;
    $t = $r['th'] ?? null;
    if (!$t || $t['thu'] || !$t['amt']) throw new RuntimeException('Tháng này không có thưởng KPI để duyệt');
    [$ns] = kp_bac($p); if ($ns === '') throw new RuntimeException('Chưa thấy hồ sơ nhân sự của ' . $p);
    $k = $t['ky'] . '|' . $p; $by = giver_name($u);
    ob_locked(function () use ($k, $t, $by) {
        $d = jload('kpi_thuong', []); if (isset($d[$k])) throw new RuntimeException('Đã duyệt rồi');
        $d[$k] = ['amt' => $t['amt'], 'by' => $by, 'at' => ob_stamp()]; jsave('kpi_thuong', $d);
    });
    try {
        require_once __DIR__ . '/chotdoan.php';
        ns_save('extra', ['Mã khoản' => vhb_next_pt()], ['Kỳ lương' => $t['ky'], 'Mã nhân sự' => $ns, 'Loại khoản' => 'Thưởng', 'Mục lớn' => 'Thưởng KPI',
            'Mục chi tiết' => 'KPI tháng ' . substr($t['ky'], 5) . '/' . substr($t['ky'], 0, 4) . ': ' . $r['score'] . ' điểm', 'Số tiền (đ)' => (string) $t['amt'],
            'Booking ID / Task ID' => 'KPI-' . $t['ky'], 'Căn cứ / chứng từ' => 'Điểm KPI trên noibo', 'Trạng thái duyệt' => 'Đã duyệt'], $by);
    } catch (Throwable $e) {
        ob_locked(function () use ($k) { $d = jload('kpi_thuong', []); unset($d[$k]); jsave('kpi_thuong', $d); });
        throw $e;
    }
}

/** Bảng điểm cho tab KPI. $ky: w tuần này, m tháng này, q quý này, t tháng trước. */
function kp_view(array $u, string $ky): array
{
    kp_run();
    $today = ob_now()->format('Y-m-d'); $d = kp_day($today);
    [$from, $to] = match ($ky) {
        'w' => [kp_add($today, 1 - (int) $d->format('N')), $today],
        'q' => [sprintf('%s-%02d-01', $d->format('Y'), intdiv((int) $d->format('n') - 1, 3) * 3 + 1), $today],
        't' => [$d->modify('first day of last month')->format('Y-m-d'), $d->modify('last day of last month')->format('Y-m-d')],
        default => [$d->format('Y-m-01'), $today],
    };
    $see = kp_visible($u); $rows = []; $data = sheet_data(false); $leaves = $data['leaves'] ?? [];
    foreach ($see as $p) $rows[$p] = ['p' => $p, 'n' => 0, 'max' => 0, 'pt' => 0, 'dat' => 0, 'tre' => 0, 'lai' => 0, 'bo' => 0, 'mien' => 0, 'tru' => 0, 'today' => [0, 0], 'off' => kp_off($p, $today, $leaves), 'miss' => []];
    for ($f = kp_day(substr($from, 0, 7) . '-01'); $f->format('Y-m-d') <= $to; $f = $f->modify('+1 month')) foreach (jload('kpi-' . $f->format('Y-m'), []) as $id => $i) {
        if ($i['d'] < $from || $i['d'] > $to || !isset($rows[$i['p']])) continue;
        $r = &$rows[$i['p']]; $w = $i['k'] === 'ngay' ? 1 : 2;
        if ($i['k'] === 'tru') { if (!isset($i['mien'])) $r['tru'] += (int) $i['pt']; }
        elseif (isset($i['mien'])) $r['mien']++;
        else { $r['n']++; $r['max'] += $w; $r['pt'] += $w * ['dat' => 1, 'tre' => .5, 'lai' => .5, 'bo' => 0][$i['r']]; $r[$i['r']]++; }
        if ($i['r'] !== 'dat') $r['miss'][] = ['id' => (string) $id] + $i;
        unset($r);
    }
    // Hôm nay: chưa chốt điểm, chỉ đếm đã báo cáo mấy việc hẹn làm hôm nay
    $vx = jload('viec_xong', []);
    foreach ($data['tasks'] ?? [] as $t) {
        if (($t['Loại'] ?? '') === 'Việc giao' || ($t['Trạng thái'] ?? '') !== 'Đang áp dụng' || !kp_plan((string) ($t['Chu kỳ'] ?? ''), $today)) continue;
        if (kp_flex((string) $t['Chu kỳ']) && !kp_vidoan((string) $t['Chu kỳ'], $today)) continue; // việc tuần tự chọn ngày, không phải việc của riêng hôm nay
        $per = kp_period((string) $t['Chu kỳ']);
        $back = is_int($per) && $per <= 3 ? $per - 1 : ($per === 'w' ? (int) $d->format('N') - 1 : ($per === 'm' ? (int) $d->format('j') - 1 : ($per === 14 ? 13 : 91)));
        $ok = kp_done($vx, (string) $t['Mã'], kp_add($today, -$back), $today) ? 1 : 0;
        foreach (kp_people((string) ($t['Người làm'] ?? ''), (string) ($t['Bộ phận'] ?? '')) as $p) if (isset($rows[$p])) { $rows[$p]['today'][0] += $ok; $rows[$p]['today'][1]++; }
    }
    foreach ($rows as &$r) {
        $r['score'] = $r['max'] ? max(0, (int) round($r['pt'] / $r['max'] * 100) - $r['tru']) : null;
        usort($r['miss'], fn($a, $b) => strcmp($b['d'], $a['d'])); $r['miss'] = array_slice($r['miss'], 0, 60); unset($r['pt'], $r['max']);
    }
    unset($r);
    // Thưởng theo điểm cả tháng: chị thấy hết; ai vào được Phòng Nhân sự thì thấy của mình. Làm vườn chỉ thấy điểm (chị dặn 23/12)
    if ($ky === 'm' || $ky === 't') {
        $mo = substr($from, 0, 7); $paid = jload('kpi_thuong', []);
        require_once __DIR__ . '/nhansu.php'; $own = ns_vao($u);
        foreach ($rows as $p => $r) if (($own && $p === $u['name']) || ($u['role'] ?? '') === 'chi') try {
            [, $bac] = kp_bac((string) $p); if (!$bac) continue;
            $rows[$p]['th'] = ['ky' => $mo, 'thu' => $mo < KP_PAY, 'bac' => $bac, 'amt' => kp_tien($r['score'], $bac), 'duyet' => $paid["$mo|$p"] ?? null];
        } catch (Throwable $e) { /* chưa đọc được People OS thì chỉ hiện điểm */ }
    }
    $rows = array_values(array_filter($rows, fn($r) => $r['n'] || $r['mien'] || $r['miss'] || $r['today'][1] || $r['p'] === $u['name']));
    usort($rows, fn($a, $b) => ($a['score'] ?? 999) <=> ($b['score'] ?? 999));
    return ['ky' => $ky, 'from' => max($from, KP_START), 'to' => $to, 'start' => KP_START, 'boss' => kp_boss($u), 'me' => (string) $u['name'], 'rows' => $rows];
}

/** Chị trừ điểm trực tiếp một người (lỗi an toàn, lỗi không nằm trong việc nào), trừ thẳng vào tỷ lệ đạt của kỳ có ngày đó. */
function kp_tru(array $u, string $p, int $pt, string $day, string $why, string $key): void
{
    if (($u['role'] ?? '') !== 'chi') throw new RuntimeException('Chỉ chị trừ điểm được');
    $why = mb_substr(trim($why), 0, 300); $today = ob_now()->format('Y-m-d');
    if (!in_array($p, kp_visible($u), true)) throw new RuntimeException('Không thấy người này trong danh sách');
    if ($pt < 1 || $pt > 100) throw new RuntimeException('Số điểm trừ từ 1 tới 100');
    if (!preg_match('/^\d{4}-\d\d-\d\d$/', $day) || kp_day($day)->format('Y-m-d') !== $day || $day < KP_START || $day > $today) throw new RuntimeException('Ngày phải từ ' . kp_day(KP_START)->format('d/m/Y') . ' tới hôm nay');
    if (mb_strlen($why) < 3) throw new RuntimeException('Ghi lý do trừ điểm giúp nha');
    if (!preg_match('/^[a-z0-9]{6,20}$/', $key)) throw new RuntimeException('Tải lại trang rồi bấm lại giúp nha');
    ob_locked(function () use ($u, $p, $pt, $day, $why, $key) {
        $f = kp_file($day); $items = jload($f, []); $id = "TRU-$key|$day|$p";
        if (isset($items[$id])) return; // bấm hai lần thì chỉ trừ một lần
        $items[$id] = ['p' => $p, 'k' => 'tru', 'c' => '', 't' => $why, 'd' => $day, 'r' => 'tru', 'pt' => $pt, 'by' => giver_name($u), 'at' => ob_stamp()];
        jsave($f, $items);
    });
}

/** Bỏ tính một lượt (mưa không cần tưới, chị đổi việc…) hoặc tính lại. Không tự bỏ lượt của chính mình. */
function kp_mien(array $u, string $id, string $why, bool $undo): void
{
    if (!kp_boss($u)) throw new RuntimeException('Bạn chưa có quyền bỏ tính KPI');
    $why = mb_substr(trim($why), 0, 200);
    if (!$undo && mb_strlen($why) < 3) throw new RuntimeException('Ghi lý do bỏ tính giúp nha');
    ob_locked(function () use ($u, $id, $why, $undo) {
        foreach (glob(DATA . '/kpi-20*.json') ?: [] as $f) {
            $n = basename($f, '.json'); $items = jload($n, []); if (!isset($items[$id])) continue;
            $p = $items[$id]['p'];
            if (($u['role'] ?? '') !== 'chi' && $p === $u['name']) throw new RuntimeException('Lượt của mình thì nhờ chị bỏ tính');
            if ($items[$id]['k'] === 'tru' && ($u['role'] ?? '') !== 'chi') throw new RuntimeException('Điểm chị trừ thì chỉ chị bỏ được');
            if (!in_array($p, kp_visible($u), true)) throw new RuntimeException('Bạn không xem được điểm của người này');
            if ($undo) unset($items[$id]['mien']); else $items[$id]['mien'] = ['by' => giver_name($u), 'at' => ob_stamp(), 'why' => $why];
            jsave($n, $items); return;
        }
        throw new RuntimeException('Không thấy lượt này, tải lại trang');
    });
}

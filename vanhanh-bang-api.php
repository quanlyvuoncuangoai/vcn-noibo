<?php
declare(strict_types=1);
/**
 * Phòng Vận hành (chị chốt 18/12): bộ phận Làm vườn + Hoạt náo viên.
 * Lưu trên máy chủ web trước (nhân viên thấy ngay):
 *  - data/vhb_YYYY-MM-DD.json: việc hằng ngày đã tích, kiểm khu, xếp người vào khu, HNV kết ca từng đoàn, Làm vườn cuối ngày, khoá ca.
 *  - data/vhb_glob.json: chiến dịch (cần bao nhiêu người), báo cáo kết ca gửi chị.
 * Nhân sự chỉ có tên (HNV từ kho hoạt náo viên của khung chốt đoàn, Làm vườn từ bảng bộ phận). Không lương, không hồ sơ.
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/outbox.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');

function vb_out(array $v, int $code = 200): never { http_response_code($code); echo json_encode($v, JSON_UNESCAPED_UNICODE); exit; }
function vb_fail(string $m, int $code = 400): never { vb_out(['ok' => false, 'error' => $m], $code); }
function vb_txt($v, int $n): string { return mb_substr(trim((string) $v), 0, $n); }
function vb_day(string $date): array
{
    $d = jload('vhb_' . $date, []);
    foreach (['daily', 'khu', 'slot', 'hend', 'gend'] as $k) if (!isset($d[$k]) || !is_array($d[$k])) $d[$k] = [];
    $d['closed'] = $d['closed'] ?? null;
    return $d;
}
function vb_view(array $d): array
{
    foreach (['daily', 'khu', 'slot', 'hend', 'gend'] as $k) if (!$d[$k]) $d[$k] = new stdClass();
    return $d;
}

$u = current_user();
if (!$u) vb_fail('Cần đăng nhập', 401);
if (!can($u, 'phong_vanhanh')) vb_fail('Bạn chưa có quyền vào Phòng Vận hành', 403);
$chi = ($u['role'] ?? '') === 'chi';
$by = giver_name($u);
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) vb_fail('Phiên đã cũ, tải lại trang', 403);
$b = $post ? (json_decode((string) file_get_contents('php://input'), true) ?: []) : $_GET;
$a = (string) ($b['a'] ?? 'day');
$date = (string) ($b['date'] ?? '');
if ($a !== 'supply' && (!preg_match('/^20\d\d-\d\d-\d\d$/D', $date) || date('Y-m-d', strtotime($date) ?: 0) !== $date)) vb_fail('Ngày không hợp lệ');

$glob = fn() => jload('vhb_glob', []) + ['camps' => [], 'reports' => []];
$hnv = fn() => array_values(array_map(fn($x) => ['id' => (string) ($x['id'] ?? ''), 'name' => (string) ($x['name'] ?? ''), 'skill' => (string) ($x['skill'] ?? '')],
    array_filter(jload('hnv', [])['rows'] ?? [], fn($x) => !empty($x['active']) && !empty($x['name']))));
$reply = function (array $d) use ($glob, $hnv) {
    $g = $glob();
    vb_out(['ok' => true, 'day' => vb_view($d), 'camps' => $g['camps'], 'reports' => array_slice(array_reverse($g['reports']), 0, 60), 'hnv' => $hnv()]);
};

if (!$post) {
    if ($a === 'supply') {
        // Kho nguyên liệu (công thức Product OS + tồn ở quầy): Vận hành chỉ xem để biết đoàn cần gì, còn thiếu gì
        require_once __DIR__ . '/app/pos.php';
        try { $bm = pos_bom(); } catch (Throwable $e) { $bm = ['bom' => [], 'mats' => [], 'err' => $e->getMessage()]; }
        $st = pos_stock();
        $names = [];
        foreach (pos_products() as $code => $p) if (isset(((array) ($bm['bom'] ?? []))[$code])) $names[$code] = $p['name'];
        vb_out(['ok' => true, 'bom' => $bm['bom'] ?: new stdClass(), 'mats' => $bm['mats'] ?: new stdClass(), 'names' => $names ?: new stdClass(),
            'qty' => $st['qty'] ?: new stdClass(), 'min' => $st['min'] ?: new stdClass(), 'err' => $bm['err'] ?? '']);
    }
    $reply(vb_day($date));
}

$now = fn() => ob_now()->format('H:i d/m');
try {
    $res = ob_locked(function () use ($a, $b, $date, $by, $chi, $now, $glob) {
        $d = vb_day($date);
        $stamp = ['by' => $by, 'at' => $now()];
        $closedErr = fn() => $d['closed'] ? throw new RuntimeException('Ngày này đã khoá ca, không sửa được nữa') : null;
        switch ($a) {
            case 'tick': // việc hằng ngày, Làm vườn cuối ngày
                $closedErr();
                $k = vb_txt($b['k'] ?? '', 160); $list = ($b['list'] ?? '') === 'gend' ? 'gend' : 'daily';
                if ($k === '') throw new RuntimeException('Thiếu việc');
                if (!empty($b['done'])) $d[$list][$k] = $stamp; else unset($d[$list][$k]);
                break;
            case 'khu':
                $z = vb_txt($b['z'] ?? '', 80); $s = vb_txt($b['st'] ?? '', 20);
                if ($z === '' || !in_array($s, ['Ổn', 'Cần xử lý', 'Đóng'], true)) throw new RuntimeException('Chọn khu và tình trạng');
                $d['khu'][$z] = ['st' => $s, 'note' => vb_txt($b['note'] ?? '', 200)] + $stamp;
                break;
            case 'slot': // xếp người vào khu / trạm trong ngày
                $closedErr();
                $z = vb_txt($b['z'] ?? '', 80); $n = vb_txt($b['n'] ?? '', 80);
                if ($z === '' || $n === '') throw new RuntimeException('Chọn người và khu');
                foreach ($d['slot'] as $zz => $L) $d['slot'][$zz] = array_values(array_filter($L, fn($x) => $x !== $n));
                if (!empty($b['add'])) $d['slot'][$z][] = $n;
                $d['slot'] = array_filter($d['slot']);
                break;
            case 'hend': // HNV kết ca từng đoàn
                $closedErr();
                $c = vb_txt($b['code'] ?? '', 80);
                $in = (int) ($b['kin'] ?? -1); $outN = (int) ($b['kout'] ?? -1);
                if ($c === '') throw new RuntimeException('Thiếu mã đoàn');
                if ($in < 0 || $outN < 0) throw new RuntimeException('Đếm số trẻ lúc đến và lúc về');
                if ($in !== $outN && mb_strlen(trim((string) ($b['note'] ?? ''))) < 5) throw new RuntimeException('Số trẻ lúc về khác lúc đến: ghi rõ lý do (bé về sớm với phụ huynh…)');
                foreach (['tram', 'dungcu', 'bangiao'] as $f) if (empty($b[$f])) throw new RuntimeException('Tích đủ: đủ trạm, trả dụng cụ, bàn giao trẻ cho cô');
                $d['hend'][$c] = ['kin' => $in, 'kout' => $outN, 'hnv' => vb_txt($b['hnv'] ?? '', 200), 'note' => vb_txt($b['note'] ?? '', 500)] + $stamp;
                break;
            case 'close':
                $closedErr();
                $note = vb_txt($b['note'] ?? '', 1000);
                $rep = ['date' => $date, 'guests' => max(0, (int) ($b['guests'] ?? 0)), 'note' => $note, 'daily' => vb_txt($b['daily'] ?? '', 20),
                    'hend' => array_map(fn($x) => $x['kin'] . '/' . $x['kout'] . ' trẻ' . ($x['note'] ? ' · ' . $x['note'] : ''), $d['hend']),
                    'khu' => array_map(fn($x) => $x['st'] . ($x['note'] ? ' · ' . $x['note'] : ''), array_filter($d['khu'], fn($x) => $x['st'] !== 'Ổn'))] + $stamp;
                $d['closed'] = $rep;
                $g = $glob(); $g['reports'] = array_values(array_filter($g['reports'], fn($r) => ($r['date'] ?? '') !== $date));
                $g['reports'][] = $rep; $g['reports'] = array_slice($g['reports'], -400); jsave('vhb_glob', $g);
                break;
            case 'reopen':
                if (!$chi) throw new RuntimeException('Chỉ chị mở lại ca đã khoá');
                $d['closed'] = null;
                break;
            case 'camp': // chiến dịch cần bao nhiêu người
                $L = [];
                foreach (array_slice((array) ($b['camps'] ?? []), 0, 30) as $c) {
                    $name = vb_txt($c['name'] ?? '', 120); if ($name === '') continue;
                    $L[] = ['name' => $name, 'from' => vb_txt($c['from'] ?? '', 10), 'to' => vb_txt($c['to'] ?? '', 10), 'hnv' => max(0, (int) ($c['hnv'] ?? 0)), 'vuon' => max(0, (int) ($c['vuon'] ?? 0))];
                }
                $g = $glob(); $g['camps'] = $L; jsave('vhb_glob', $g);
                return $d;
            default:
                throw new RuntimeException('Thao tác chưa đúng');
        }
        jsave('vhb_' . $date, $d);
        return $d;
    });
} catch (RuntimeException $e) { vb_fail($e->getMessage(), 409); }
$reply($res);

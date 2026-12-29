<?php
declare(strict_types=1);
/**
 * Khung chốt đoàn 8 bước (chị chốt 18/12): mỗi đoàn trường vào bước đặt cọc thì có một khung trong dữ liệu khách.
 * Ai mở cũng thấy đoàn đang ở bước nào. Mỗi bộ phận chỉ bấm phần của mình. Bước sau chỉ mở khi bước trước đã tích,
 * tích là bộ phận đó nhận trách nhiệm (ghi người tích, giờ). Xong một bước thì bộ phận sau nhận việc trong Task OS.
 *
 * Lưu chung data/close_flow.json với thẻ chốt đoàn cũ (bước hd, coc vẫn giữ khoá cũ: Phòng Tài chính đang ghi coc qua api.php closeFlow).
 * Dữ liệu thêm của từng bước nằm ở khoá 'd' để không đụng 'info' cũ.
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/chotdoan.php';
require_once __DIR__ . '/app/phong-khac.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function cd_out(array $v, int $code = 200): never { http_response_code($code); echo json_encode($v, JSON_UNESCAPED_UNICODE); exit; }
function cd_fail(string $m, int $code = 400): never { cd_out(['ok' => false, 'error' => $m], $code); }

$u = current_user();
if (!$u) cd_fail('Cần đăng nhập', 401);
$roles = cd_roles($u);
if (!$roles) cd_fail('Bạn chưa có quyền xem khung chốt đoàn', 403);
if (cd_kin($u)) $roles[] = 'kin';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !csrf_ok()) cd_fail('Phiên đã cũ, tải lại trang', 403);
$b = $post ? (json_decode((string) file_get_contents('php://input'), true) ?: []) : $_GET;
$op = (string) ($b['op'] ?? 'list');
$by = giver_name($u);
$chi = in_array('chi', $roles, true);

if ($op === 'list') {
    start_session();
    $rows = jload('close_flow', [])['rows'] ?? [];
    $outRows = [];
    // Menu món cho phiếu gửi bếp: đoàn Sale chưa mở lại hồ sơ thì lấy từ báo giá mới nhất lưu trên web
    $qLast = [];
    foreach ((jload('quotes', [])['rows'] ?? []) as $q) {
        if (!is_array($q) || empty($q['cid']) || !is_array($q['snap'] ?? null) || preg_match('/Huỷ|Đã thay/u', (string) ($q['state'] ?? ''))) continue;
        if (!isset($qLast[$q['cid']]) || (int) $q['v'] > (int) $qLast[$q['cid']]['v']) $qLast[$q['cid']] = $q;
    }
    foreach ($rows as $cid => $r) {
        if (!is_array($r)) continue;
        // Danh sách chỉ gồm đoàn đã vào bước cọc (có phiếu cọc hoặc đã tích)
        if (empty($r['hd']) && empty($r['coc'])) continue;
        $m = $r['meta'] ?? [];
        if (is_array($m) && empty($m['kidMeal']) && empty($m['menu']) && isset($qLast[$cid])) {
            $sn = $qLast[$cid]['snap'];
            $m['kidMeal'] = (string) ($sn['kidMeal'] ?? '');
            if (empty($m['adultMeal']) && (int) ($sn['teachers'] ?? 0) > 0) $m['adultMeal'] = (string) ($sn['adultMeal'] ?? '');
            if (empty($m['diet'])) $m['diet'] = (string) ($sn['diet'] ?? '');
            $m['menu'] = [];
            foreach (array_slice(is_array($sn['items'] ?? null) ? $sn['items'] : [], 0, 30) as $it)
                if (is_array($it) && (float) ($it['qty'] ?? 0) > 0) $m['menu'][] = trim(($it['name'] ?? '') . ' × ' . ($it['qty'] ?? '') . ' ' . ($it['unit'] ?? ''));
            $r['meta'] = $m;
        }
        $outRows[$cid] = cd_view($r, $roles);
    }
    // Lượt chốt đoàn đã khoá (xong 8 bước, chị bấm Khoá hồ sơ): chỉ Sale và chị xem lại
    $arch = [];
    if ($chi || in_array('sale', $roles, true)) foreach ((jload('close_flow', [])['arch'] ?? []) as $acid => $list) if (is_array($list)) $arch[$acid] = array_map(fn($r) => cd_view($r, $roles), $list);
    cd_out(['ok' => true, 'rows' => $outRows ?: new stdClass(), 'arch' => $arch ?: new stdClass(), 'roles' => $roles, 'csrf' => $_SESSION['csrf'] ?? '',
        'hnv' => ($chi || in_array('vh', $roles, true)) ? cd_hnv_all() : [],
        'vuon' => vuon_info(), 'rates' => CD_RATES, 'drive' => jload('cd_drive', []) ?: new stdClass(), 'photo' => jload('cd_photo', []) ?: new stdClass(),
        'sos' => array_values(array_filter(jload('sos', [])['rows'] ?? [], fn($x) => ($x['st'] ?? '') !== 'Đã xử lý'))]);
}
// SOS đang mở: ô SOS ở Hôm nay của chị và Phòng Vận hành
if ($op === 'sos' && !$post) { start_session(); cd_out(['ok' => true, 'sos' => array_values(array_filter(jload('sos', [])['rows'] ?? [], fn($x) => ($x['st'] ?? '') !== 'Đã xử lý')), 'csrf' => $_SESSION['csrf'] ?? '']); }
// Đoàn mới cọc chờ Vận hành nhận (số đỏ trên Phòng Vận hành, chị dặn 19/12). Đoàn đến sớm nhất lên đầu.
if ($op === 'vhnew' && !$post) {
    start_session();
    $L = [];
    foreach ((jload('close_flow', [])['rows'] ?? []) as $c => $r) {
        if (!is_array($r) || !cd_has_dep($r) || cd_done($r, 'cb')) continue;
        $m = $r['meta'] ?? [];
        $L[] = ['cid' => (string) $c, 'name' => (string) ($m['name'] ?? $c), 'date' => (string) ($m['date'] ?? ''), 'kids' => (int) ($m['kids'] ?? 0), 'owner' => (string) ($m['owner'] ?? ''),
            'coc' => cd_done($r, 'coc'), 'at' => (string) ($r['vhAlert']['at'] ?? $r['hd']['at'] ?? ''), 'ack' => $r['vhAck'] ?? null];
    }
    usort($L, fn($a, $b) => strcmp($a['date'] ?: '9999', $b['date'] ?: '9999'));
    require_once __DIR__ . '/app/dangkyca.php';
    cd_out(['ok' => true, 'rows' => $L, 'holds' => lns_holds()]);
}
// Thưởng Vận hành: đoàn đã xong (đã chốt thưởng), đoàn sắp tới (tạm tính), khoản thưởng / bonus trong People OS
if ($op === 'vhbonus' && !$post) {
    if (!$chi && !in_array('vh', $roles, true)) cd_fail('Chỉ Vận hành xem', 403);
    start_session();
    require_once __DIR__ . '/app/nhansu.php';
    $cfg = vhb_cfg(); $F = jload('close_flow', []); $done = []; $soon = [];
    $rowsAll = [];
    foreach (($F['rows'] ?? []) as $c => $r) if (is_array($r)) $rowsAll[] = [$c, $r];
    foreach (($F['arch'] ?? []) as $c => $L) if (is_array($L)) foreach ($L as $r) if (is_array($r)) $rowsAll[] = [$c, $r];
    foreach ($rowsAll as [$c, $r]) {
        $m = $r['meta'] ?? []; $base = ['cid' => (string) $c, 'name' => (string) ($m['name'] ?? $c), 'date' => (string) ($m['date'] ?? '')];
        if (!empty($r['cancel'])) continue;
        if (cd_done($r, 'tt')) {
            $v = $r['vhb'] ?? null; $rev = (float) ($v['rev'] ?? $r['tt']['d']['rev'] ?? $r['com']['rev'] ?? 0);
            $g = cd_vhb_grade($r); $key = cd_vhb_key((string) $c, $r); $dc = $cfg['dec'][$key] ?? null;
            $hn = array_values(array_filter((array) ($r['cb']['d']['hnv'] ?? []), 'is_string'));
            $kh = cd_vhb_khen($r, $dc);
            $done[] = $base + ['kh' => $kh, 'amtH' => round($rev * VHB_HNV / 100), 'rev' => $rev, 'rate' => (float) ($v['rate'] ?? $cfg['rate']), 'amt' => (float) ($v['amt'] ?? round($rev * $cfg['rate'] / 100)), 'at' => (string) ($v['at'] ?? $r['tt']['at'] ?? ''), 'pt' => (string) ($v['pt'] ?? ($dc['pt'] ?? '')), 'name2' => (string) ($v['name'] ?? ''),
                'key' => $key, 'g' => $g, 'dec' => $dc, 'hnv' => $hn, 'test' => (bool) preg_match('/\[THỬ\]|\(thử\)/iu', (string) ($m['name'] ?? ''))];
        } elseif (cd_has_dep($r)) {
            $tot = (float) ($m['total'] ?? 0); $soon[] = $base + ['rev' => $tot, 'amt' => round($tot * $cfg['rate'] / 100)];
        }
    }
    usort($done, fn($a, $b) => strcmp($b['date'], $a['date'])); usort($soon, fn($a, $b) => strcmp($a['date'], $b['date']));
    $d = ns_data(false); $staff = []; $vhIds = [];
    foreach (($d['staff'] ?? []) as $p) { $id = (string) ($p['Mã nhân sự'] ?? ''); if ($id === '' || preg_match('/nghỉ|thôi/iu', (string) ($p['Trạng thái'] ?? ''))) continue; $staff[] = ['id' => $id, 'name' => (string) ($p['Họ và tên'] ?? $id)]; }
    $ext = array_values(array_filter($d['extra'] ?? [], fn($x) => !empty($x['Mã nhân sự']) && preg_match('/Vận hành|HNV|Hoạt náo/iu', ($x['Mục lớn'] ?? '') . ' ' . ($x['Mục chi tiết'] ?? ''))));
    $nm = []; foreach ($staff as $p) $nm[$p['id']] = $p['name'];
    $ext = array_map(fn($x) => ['pt' => $x['Mã khoản'] ?? '', 'ky' => $x['Kỳ lương'] ?? '', 'ns' => $x['Mã nhân sự'] ?? '', 'who' => $nm[$x['Mã nhân sự'] ?? ''] ?? ($x['Họ và tên'] ?? ''),
        'kind' => $x['Loại khoản'] ?? '', 'big' => $x['Mục lớn'] ?? '', 'detail' => $x['Mục chi tiết'] ?? '', 'amt' => (float) ($x['Số tiền (đ)'] ?? 0), 'ref' => $x['Booking ID / Task ID'] ?? '', 'st' => $x['Trạng thái duyệt'] ?? ''], $ext);
    // Chỉ chị và người giữ lương thấy khoản của mọi người; ai khác chỉ thấy khoản của mình, không thấy điểm cô chấm
    $xem = $chi || can($u, 'nhansu_luong'); $meNs = (string) (ns_me($u, $d['staff'] ?? [])['Mã nhân sự'] ?? '');
    if (!$xem) $ext = array_values(array_filter($ext, fn($x) => $meNs !== '' && $x['ns'] === $meNs));
    usort($ext, fn($a, $b) => strcmp($b['pt'], $a['pt']));
    $hnvN = []; foreach (cd_hnv_all() as $h) $hnvN[(string) $h['id']] = (string) ($h['name'] ?? $h['id']);
    foreach ($done as &$x) $x['hnvN'] = array_map(fn($i) => $hnvN[$i] ?? $i, $x['hnv']); unset($x);
    if (cd_kin($u) || !$xem) foreach ($done as &$x) { $x['g'] = ['st' => $x['g']['st'] === 'cho' ? 'cho' : 'dat', 'why' => '', 's' => null, 'khan' => 0]; unset($x['kh'], $x['amtH']); if ($x['dec']) $x['dec'] = array_intersect_key($x['dec'], ['pt' => 1]); } unset($x);
    $mgr = vhb_mgr($cfg, $d['staff'] ?? []);
    cd_out(['ok' => true, 'months' => $cfg['months'] ?? new stdClass(), 'cfg' => ['rate' => $cfg['rate'], 'ns' => $mgr, 'name' => $nm[$mgr] ?? $cfg['name'], 'hnv' => VHB_HNV], 'done' => $done, 'soon' => $soon, 'extra' => array_slice($ext, 0, 80),
        'staff' => $staff, 'canAdd' => $chi || can($u, 'nhansu_luong'), 'chi' => $chi, 'csrf' => $_SESSION['csrf'] ?? '']);
}
if (!$post) cd_fail('Sai cách gọi');

$cid = mb_substr(trim((string) ($b['cid'] ?? '')), 0, 80);

try {
    switch ($op) {
        // Sale (hoặc chị) ghi thông tin đoàn lấy từ báo giá, để Vận hành, Tài chính đọc mà không cần mở Phòng Sale
        case 'meta':
            if (!$chi && !in_array('sale', $roles, true)) cd_fail('Chỉ Sale cập nhật thông tin đoàn', 403);
            if ($cid === '') cd_fail('Thiếu mã khách');
            $m = cd_clean($b['meta'] ?? []);
            if (!is_array($m) || strlen(json_encode($m)) > 12000) cd_fail('Thông tin đoàn quá dài');
            $was = '';
            $row = ob_locked(function () use ($cid, $m, $by, &$was) {
                $d = jload('close_flow', []); $d['rows'] = $d['rows'] ?? [];
                $r = $d['rows'][$cid] ?? [];
                $was = (string) ($r['sb']['st'] ?? '');
                $r = cd_sb_meta($r, $m + ['upd' => ob_now()->format('Y-m-d H:i')], $by);
                $d['rows'][$cid] = $r; jsave('close_flow', $d); return $r;
            });
            // Sale làm báo giá mới lúc đang chờ chị: hết hụt thì đóng SOS
            if ($was === 'wait' && ($row['sb']['st'] ?? '') !== 'wait') { cd_sb_sos($cid, $row, $by, 'Sale đã làm báo giá mới'); cd_sb_sync($cid, $row, $by); }
            cd_out(['ok' => true, 'row' => cd_view($row, $roles)]);

        // Điều hành xác nhận số bé (chị dặn 29/12): đổi số ở mọi chỗ, làm lại tiền. Hụt quá mức hoặc đổi bậc giá thì tiền dừng, chờ chị.
        case 'kids':
            if (!$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành xác nhận số bé', 403);
            $n = (int) ($b['kids'] ?? 0);
            if ($n < 1 || $n > 2000) cd_fail('Ghi số bé giúp nha');
            [$row, $was] = ob_locked(function () use ($cid, $n, $by, $chi) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Đoàn chưa vào bước cọc');
                if (cd_done($r, 'tt')) throw new RuntimeException('Đoàn đã thu đủ tiền, mở lại bước 7 rồi mới đổi số bé');
                if (!$chi && (cd_done($r, 'ky') || !empty($r['tt']['d']['rep']))) throw new RuntimeException('Cô đã ký số bé, nhờ chị đổi giúp');
                $was = (string) ($r['sb']['st'] ?? '');
                $r = cd_sb_set($r, $n, $by);
                $d['rows'][$cid] = $r; jsave('close_flow', $d); return [$r, $was];
            });
            if ($row['sb']['st'] === 'wait') {
                cd_sb_sos($cid, $row, $by);
                $m = $row['meta']; $nm = (string) ($m['name'] ?? $cid);
                cd_notify('Sale', (string) ($m['owner'] ?? '') ?: 'Sale', 'Đoàn ' . $nm . ' còn ' . $n . ' bé (chốt ' . (int) $row['sb']['base']['kids'] . '): ' . $row['sb']['why'] . ', chờ chị chọn cách tính tiền', $m, $by, $cid, ['Hỏi trường lý do hụt', 'Báo trường cách tính tiền sau khi chị chọn']);
            } elseif ($was === 'wait') cd_sb_sos($cid, $row, $by, 'Số bé đổi lại ' . $n . ', trong mức tự tính');
            $note = cd_sb_sync($cid, $row, $by);
            cd_out(['ok' => true, 'row' => cd_view($row, $roles), 'note' => $note]);

        // Chị chọn cách tính tiền khi hụt nhiều: real số thực tế giữ đơn giá, table theo bảng giá, keep giữ nguyên tiền đã chốt, min tính theo số bé tối thiểu
        case 'kidsOk':
            if (!$chi) cd_fail('Chỉ chị duyệt cách tính tiền', 403);
            $way = (string) ($b['way'] ?? ''); $bill = (int) ($b['bill'] ?? 0);
            $row = ob_locked(function () use ($cid, $way, $bill, $by) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r) || ($r['sb']['st'] ?? '') !== 'wait') throw new RuntimeException('Đoàn này không còn chờ duyệt số bé');
                if ($way === 'min') { if ($bill < (int) $r['sb']['kids'] || $bill > (int) $r['sb']['base']['kids']) throw new RuntimeException('Số bé tính tiền nằm từ ' . (int) $r['sb']['kids'] . ' tới ' . (int) $r['sb']['base']['kids']); }
                elseif (!isset(cd_sb_opts($r)[$way])) throw new RuntimeException('Chọn một cách tính tiền');
                $r['sb'] = array_merge($r['sb'], ['st' => 'ok', 'way' => $way, 'okAt' => ob_now()->format('Y-m-d H:i'), 'okBy' => $by] + ($way === 'min' ? ['bill' => $bill] : []));
                $r = cd_sb_apply($r); $d['rows'][$cid] = $r; jsave('close_flow', $d); return $r;
            });
            cd_sb_sos($cid, $row, $by, 'Chị chọn cách tính: ' . number_format((float) $row['meta']['total'], 0, ',', '.') . 'đ');
            $note = cd_sb_sync($cid, $row, $by);
            cd_out(['ok' => true, 'row' => cd_view($row, $roles), 'note' => $note]);

        // Lưu dở phần của một bước (tick checklist, xếp hoạt náo viên, lịch, số liệu ngày đón...). Chưa phải tích xong.
        case 'save':
        case 'done':
            $k = (string) ($b['step'] ?? '');
            if (!isset(CD_STEPS[$k])) cd_fail('Bước chưa đúng');
            $part = (string) ($b['part'] ?? '');
            $who = CD_STEPS[$k]['who'];
            // Bước thanh toán: Vận hành báo thu (part=vh), Tài chính tích đủ
            $need = $k === 'tt' ? ($part === 'vh' ? ['vh'] : ['tc']) : $who;
            // Bước 8 kết ca: Sale và Vận hành cùng tích phần kết ca của mình; chỉ Sale (hoặc cô đánh giá) mới xong bước
            if ($k === 'rv') $need = $op === 'done' ? ['sale'] : ['sale', 'vh'];
            if (!$chi && !array_intersect($need, $roles)) cd_fail('Bước này của bộ phận ' . implode(', ', $need) . ', bạn chỉ xem được', 403);
            $patch = cd_clean($b['d'] ?? []);
            if (!is_array($patch)) $patch = [];
            if ($k === 'ngay') unset($patch['kids']); // số bé chỉ đổi qua op kids
            if (strlen(json_encode($patch)) > 20000) cd_fail('Dữ liệu quá dài');
            if ($k === 'rv' && isset($patch['kc']) && !$chi) foreach (array_keys((array) $patch['kc']) as $dp) if (!in_array($dp, $roles, true)) cd_fail('Mỗi bộ phận tích phần kết ca của mình', 403);
            $at = ob_now()->format('Y-m-d H:i');
            $res = ob_locked(function () use ($cid, $k, $op, $patch, $by, $at, $chi, $part) {
                $d = jload('close_flow', []); $d['rows'] = $d['rows'] ?? [];
                $r = $d['rows'][$cid] ?? null;
                // Trường mới chưa có khung (chưa lập phiếu cọc): Sale tích mục đầu tiên của bước 1 là mở khung luôn (lỗi chị chỉ 18/12 22:49)
                if (!is_array($r) && $k === 'hd' && $cid !== '') $r = [];
                if (!is_array($r)) throw new RuntimeException('Đoàn chưa vào bước cọc');
                $cur = cd_current($r);
                $idx = array_search($k, array_keys(CD_STEPS), true);
                $prevOk = $idx === 0 || cd_done($r, array_keys(CD_STEPS)[$idx - 1]) || ($k === 'rv' && cd_done($r, 'tt'));
                if (!$prevOk) throw new RuntimeException('Bước trước chưa tích xong, bước này còn khoá');
                // Chuẩn bị đã tích vẫn bổ sung được hoạt náo viên, lịch, NVL tới khi xong ngày đón
                $more = $k === 'cb' && $op === 'save' && !cd_done($r, 'ngay');
                if (cd_done($r, $k) && !$chi && $k !== 'csk' && !$more) throw new RuntimeException('Bước này đã tích, nhờ chị mở lại nếu cần sửa');
                $s = $r[$k] ?? [];
                // Hoa hồng: nguồn khách tự áp từ lúc thêm trường (meta.src), % riêng chỉ chị chỉnh
                if (isset($patch['src']) && isset(CD_RATES[$patch['src']])) $r['com']['src'] = $patch['src'];
                if (array_key_exists('rateAdj', $patch)) { if (!$chi) throw new RuntimeException('Chỉ chị chỉnh % hoa hồng'); $r['com']['adj'] = $patch['rateAdj'] === null || $patch['rateAdj'] === '' ? null : max(0, min(20, (float) $patch['rateAdj'])); }
                unset($patch['src'], $patch['rateAdj']);
                $s['d'] = array_replace_recursive($s['d'] ?? [], $patch);
                // Danh sách gửi nguyên cả bảng (lịch, hoạt náo viên, NVL): thay hẳn, không trộn, để bỏ dòng được
                foreach (['sched', 'hnv', 'plan', 'mat'] as $wk) if (array_key_exists($wk, $patch)) $s['d'][$wk] = $patch[$wk];
                if ($k === 'tt' && $part === 'vh') { $s['d']['rep'] = ['by' => 'Vận hành', 'u' => $by, 'at' => $at]; }
                if ($op === 'done') {
                    if ($k === 'tt' && ($r['sb']['st'] ?? '') === 'wait') throw new RuntimeException('Số bé hụt nhiều, chờ chị chọn cách tính tiền rồi mới thu');
                    if ($k === 'ngay' && !$chi && empty($s['d']['kids'])) throw new RuntimeException('Bấm "Xác nhận số bé" trước');
                    if ($k === 'ky' || $k === 'rv') throw new RuntimeException('Bước này do cô bấm trên điện thoại');
                    // Ngày đón chỉ tích được từ ngày đoàn đến (lỗi 19/12: tích trước cả tháng được); chị vẫn tích được khi cần
                    $dd = (string) ($r['meta']['date'] ?? '');
                    if ($k === 'ngay' && !$chi && preg_match('/^\d{4}-\d{2}-\d{2}/', $dd) && substr($dd, 0, 10) > ob_now()->format('Y-m-d')) throw new RuntimeException('Chưa tới ngày đón (' . substr($dd, 8, 2) . '/' . substr($dd, 5, 2) . '), tích bước này vào ngày đoàn đến');
                    // Chị dặn 29/12: Vận hành bấm chuẩn bị xong lúc nào cũng được, không cần tích đủ mục hay xếp đủ hoạt náo viên. Bấm xong là mọi mục tính hoàn thành.
                    if ($k === 'cb') $s['d']['prep'] = array_fill_keys(CD_PREP, true) + (array) ($s['d']['prep'] ?? []);
                    if ($k === 'tt' && $part === 'vh') { /* chỉ là báo thu, chưa xong bước */ }
                    else {
                        if ($k === 'tt' && empty($s['d']['rep'])) throw new RuntimeException('Chờ Vận hành báo số tiền thu tại vườn');
                        $s['done'] = true; $s['at'] = $at; $s['by'] = CD_DEPT[$k] ?? $by; $s['u'] = $by;
                    }
                }
                if ($k === 'tt' && !empty($s['done'])) {
                    // Doanh thu thực tế và hoa hồng chốt lúc Tài chính xác nhận thu đủ
                    $rev = (float) ($s['d']['rev'] ?? 0);
                    if ($rev <= 0) { // chưa sửa thì lấy tạm tính theo số bé thực tế
                        $kids = (int) ($r['ngay']['d']['kids'] ?? ($r['meta']['kids'] ?? 0));
                        $rev = cd_est((array) ($r['meta'] ?? []), $kids); $s['d']['rev'] = $rev;
                    }
                    $rate = isset($r['com']['adj']) && $r['com']['adj'] !== null ? (float) $r['com']['adj'] : (float) (CD_RATES[$r['com']['src'] ?? $r['meta']['src'] ?? 'tu'] ?? 4);
                    $r['com']['rev'] = $rev; $r['com']['rate'] = $rate; $r['com']['amt'] = round($rev * $rate / 100); $r['com']['at'] = $at;
                }
                $r[$k] = $s; $d['rows'][$cid] = $r;
                // Review đã có mà Sale mới tích chăm sóc: đủ 8 bước, khoá luôn
                if ($op === 'done' && cd_current($r) === '') { $r['lock'] = ['round' => cd_archive($d, $cid, 'Tự khoá khi xong 8 bước')]; }
                jsave('close_flow', $d);
                return $r;
            });
            if ($op === 'done' && !empty($res[$k]['done'])) {
                $m = $res['meta'] ?? []; $n = (string) ($m['name'] ?? $cid);
                $owner = (string) ($m['owner'] ?? '') ?: 'Sale';
                $nt = cd_next_task($k, $n, $owner);
                cd_task_done($cid, $k, $by);
                if ($nt) cd_notify($nt[0], $nt[1], $nt[2], $m, $by, $cid, $nt[3], CD_TASK_FOR[$k] ?? '');
            }
            if ($op === 'done' && $k === 'tt' && $part === 'vh') { $m = $res['meta'] ?? []; cd_notify('Tài chính', 'Tài chính', 'Đối soát tiền thu tại vườn, thu nốt phần còn lại đoàn ' . ($m['name'] ?? $cid), $m, $by, $cid, ['Đối chiếu tiền Vận hành báo thu', 'Thu nốt phần còn lại nếu thiếu', 'Lập phiếu thu, tích "Thanh toán còn lại"'], 'tt'); }
            if ($op === 'done' && in_array($k, ['hd', 'coc'], true)) cd_vh_alert($cid, $by);
            if ($op === 'done' && $k === 'tt' && !empty($res['tt']['done'])) cd_vh_bonus($cid, $by);
            if ($op === 'done' && in_array($k, ['coc', 'tt'], true) && !empty($res[$k]['done'])) { try { cd_money_in($cid, $k, $res, $by); } catch (Throwable $e) {} }
            cd_sheet($cid, $res, $by);
            if ($k === 'cb' && array_intersect(array_keys($patch), ['sched', 'hnv', 'planNote', 'plan'])) cd_plan($cid, $res, $by);
            cd_out(['ok' => true, 'row' => cd_view($res, $roles)]);

        // Vận hành gửi link cho cô ký (sau khi tích xong ngày đón) hoặc Sale gửi link review
        case 'link':
            $kind = (string) ($b['kind'] ?? '');
            if (!in_array($kind, ['ky', 'rv'], true)) cd_fail('Loại link chưa đúng');
            if ($kind === 'ky' && !$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành gửi link ký', 403);
            if ($kind === 'rv' && !$chi && !in_array('sale', $roles, true)) cd_fail('Sale gửi link review', 403);
            $tok = cd_token($kind, $cid);
            ob_locked(function () use ($cid, $kind, $tok) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn');
                if ($kind === 'ky' && !cd_done($r, 'ngay')) throw new RuntimeException('Tích xong ngày đón rồi mới gửi cô ký');
                if ($kind === 'rv' && !cd_done($r, 'tt')) throw new RuntimeException('Đoàn chưa chốt xong thanh toán');
                $r[$kind]['tok'] = ['h' => hash('sha256', $tok), 'exp' => time() + ($kind === 'ky' ? 86400 * 2 : 86400 * 30)];
                // Link đánh giá để sẵn trong bước 8 (chị dặn 19/12), Sale chép gửi trường bất cứ lúc nào
                if ($kind === 'rv') $r['rv']['url'] = 'ky.php?r=1&t=' . $tok . '&c=' . rawurlencode($cid);
                $d['rows'][$cid] = $r; jsave('close_flow', $d);
            });
            cd_out(['ok' => true, 'url' => 'ky.php?' . ($kind === 'rv' ? 'r=1&' : '') . 't=' . $tok . '&c=' . rawurlencode($cid)]);

        // Khoá hồ sơ (chị chốt 18/12): xong đủ 8 bước, chị bấm khoá. Lượt này chuyển vào lưu trữ, không sửa được nữa.
        // Trường quay lại thì Sale tạo phiếu cọc mới, thành lượt chốt đoàn mới.
        // Hoàn tất đơn (chị dặn 18/12 14:12): thu đủ tiền rồi thì Sale hoặc chị bấm là xong, không chờ cô review.
        // Bước Sale chăm sóc, Review chưa tích thì tích thay, rồi khoá lượt này.
        case 'finish':
            if (!$chi && !in_array('sale', $roles, true)) cd_fail('Sale hoặc chị mới bấm hoàn tất đơn', 403);
            if ($cid === '') cd_fail('Thiếu mã khách');
            $by3 = $by;
            $n = ob_locked(function () use ($cid, $by3) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn');
                foreach (['hd', 'coc', 'cb', 'ngay', 'ky', 'tt'] as $k) if (!cd_done($r, $k)) throw new RuntimeException('Còn bước "' . CD_STEPS[$k]['t'] . '" chưa xong, chưa hoàn tất được');
                $at = ob_now()->format('Y-m-d H:i');
                foreach (['csk', 'rv'] as $k) if (!cd_done($r, $k)) $r[$k] = ($r[$k] ?? []) + ['done' => true, 'at' => $at, 'by' => $by3 . ' (hoàn tất đơn)'];
                $d['rows'][$cid] = $r;
                $n = cd_archive($d, $cid, $by3 . ' (hoàn tất đơn)'); jsave('close_flow', $d); return $n;
            });
            cd_out(['ok' => true, 'round' => $n]);

        case 'lock':
            if (!$chi) cd_fail('Chỉ chị khoá hồ sơ', 403);
            if ($cid === '') cd_fail('Thiếu mã khách');
            $by2 = $by;
            $n = ob_locked(function () use ($cid, $by2) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn');
                $left = cd_current($r);
                if ($left !== '') throw new RuntimeException('Còn bước "' . CD_STEPS[$left]['t'] . '" chưa xong, chưa khoá được');
                $n = cd_archive($d, $cid, $by2); jsave('close_flow', $d); return $n;
            });
            cd_out(['ok' => true, 'round' => $n]);

        // Kết ca, kết thúc hợp đồng (chị dặn 18/12 18:24): mọi bộ phận ghi sự cố, vấn đề của đoàn; ghi luôn vào Sổ sự cố
        case 'issue':
            $dept = (string) ($b['dept'] ?? '');
            if (!in_array($dept, ['sale', 'vh', 'tc'], true) || (!$chi && !in_array($dept, $roles, true))) cd_fail('Chọn đúng bộ phận của bạn');
            $t = trim(mb_substr((string) ($b['t'] ?? ''), 0, 1500));
            if (mb_strlen($t) < 5) cd_fail('Ghi rõ chuyện gì xảy ra giúp nha');
            $kinds = ['Khách phàn nàn', 'An toàn', 'Cơ sở vật chất', 'Món / bếp', 'Nhân sự / phối hợp', 'Booking / vé', 'Khác'];
            $kind = in_array($b['kind'] ?? '', $kinds, true) ? (string) $b['kind'] : 'Khác';
            $at = ob_now()->format('Y-m-d H:i');
            $lvl = ($b['lvl'] ?? '') === 'Khẩn' ? 'Khẩn' : 'Thường';
            $row = ob_locked(function () use ($cid, $dept, $t, $kind, $by, $at, $lvl) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn (hồ sơ đã khoá thì ghi ở Sổ sự cố)');
                $r['rv']['d']['iss'][] = ['dept' => $dept, 'kind' => $kind, 'lvl' => $lvl, 't' => $t, 'by' => $by, 'at' => $at];
                $d['rows'][$cid] = $r; jsave('close_flow', $d);
                return $r;
            });
            $name = (string) ($row['meta']['name'] ?? $cid);
            $sc = null;
            if (function_exists('qc_incident') && function_exists('ob_on') && ob_on('suco')) {
                try { $sc = qc_incident(['kind' => $kind, 'content' => "Đoàn $name ($cid) · kết ca: $t", 'booking' => $cid, 'role' => ['sale' => 'Sale', 'vh' => 'Vận hành', 'tc' => 'Tài chính'][$dept], 'level' => $lvl], $by); }
                catch (Throwable $e) { $sc = null; }
            }
            cd_sheet($cid, $row, $by);
            cd_out(['ok' => true, 'row' => cd_view($row, $roles), 'sc' => $sc['code'] ?? '']);

        // Ảnh chụp của Vận hành (khu vực trước giờ đón, ảnh cô lúc ký biên bản): lưu tủ hồ sơ của trường, gắn vào bước
        case 'photo':
            if (!$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành chụp ảnh đoàn', 403);
            $k = (string) ($b['step'] ?? ''); $key = (string) ($b['key'] ?? '');
            if (!in_array($k, ['ngay', 'ky'], true) || !preg_match('/^[a-z0-9]{1,12}$/', $key)) cd_fail('Chỗ chụp ảnh chưa đúng');
            $raw = (string) ($b['img'] ?? '');
            if (!preg_match('#^data:image/jpeg;base64,#', $raw) || strlen($raw) > 4_500_000) cd_fail('Ảnh chưa đúng hoặc quá lớn');
            $bin = base64_decode(substr($raw, strpos($raw, ',') + 1), true);
            if ($bin === false || substr($bin, 0, 3) !== "\xFF\xD8\xFF") cd_fail('Ảnh chưa đúng');
            $fk = date('Ymd') . '-' . bin2hex(random_bytes(8));
            $dir = DATA . '/docs'; if (!is_dir($dir)) mkdir($dir, 0750, true);
            file_put_contents("$dir/$fk.jpg", $bin);
            $at = ob_now()->format('Y-m-d H:i');
            $label = ['anh' => 'Ảnh khu vực trước giờ đón', 'co' => 'Ảnh cô ký biên bản'][$key] ?? 'Ảnh đoàn';
            $row = ob_locked(function () use ($cid, $k, $key, $fk, $at, $by, $label) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn');
                $L = (array) ($r[$k]['d']['ph'][$key] ?? []); $L[] = ['u' => 'hoso.php?k=' . $fk, 'at' => $at, 'by' => $by];
                $r[$k]['d']['ph'][$key] = array_slice($L, -8);
                $dl = ['k' => $fk, 'ext' => 'jpg', 'cid' => $cid, 'type' => 'Ảnh đoàn', 'name' => $label . ' · ' . (string) ($r['meta']['name'] ?? '') . ' · ' . substr($at, 0, 10),
                    'code' => $cid . '-ANH', 'url' => 'hoso.php?k=' . $fk, 'at' => $at, 'by' => $by, 'st' => 'Đang dùng'];
                $dd = jload('doclinks', []); $dd['rows'] = $dd['rows'] ?? []; $dd['rows'][] = $dl; if (count($dd['rows']) > 5000) $dd['rows'] = array_slice($dd['rows'], -5000); jsave('doclinks', $dd);
                $d['rows'][$cid] = $r; jsave('close_flow', $d); return $r;
            });
            cd_drive($cid, '', 'ngay', [['name' => $label . ' · ' . $at . '.jpg', 'mime' => 'image/jpeg', 'bin' => $bin]], $by);
            cd_out(['ok' => true, 'row' => cd_view($row, $roles)]);

        // Xuất file (chị dặn 22:18: không in, chỉ xuất file): ảnh PNG lưu tủ hồ sơ trường + thư mục Drive của trường
        case 'file':
            $step = (string) ($b['step'] ?? '');
            if (!isset(CD_STEPS[$step])) cd_fail('Bước chưa đúng');
            $name = mb_substr(trim((string) ($b['name'] ?? '')), 0, 120) ?: 'File đoàn';
            if (!preg_match('#^data:image/png;base64,([A-Za-z0-9+/=]+)$#', (string) ($b['img'] ?? ''), $mm) || strlen($mm[1]) > 8_000_000) cd_fail('File chưa đúng hoặc quá lớn');
            $bin = base64_decode($mm[1], true);
            if ($bin === false || substr($bin, 0, 8) !== "\x89PNG\r\n\x1a\n") cd_fail('File chưa đúng');
            $r0 = jload('close_flow', [])['rows'][$cid] ?? null;
            if (!is_array($r0)) cd_fail('Không thấy đoàn');
            $fk = date('Ymd') . '-' . bin2hex(random_bytes(8));
            $dir = DATA . '/docs'; if (!is_dir($dir)) mkdir($dir, 0750, true);
            file_put_contents("$dir/$fk.png", $bin);
            $at = ob_now()->format('Y-m-d H:i');
            $dl = ['k' => $fk, 'ext' => 'png', 'cid' => $cid, 'type' => $name, 'name' => $name . ' · ' . (string) ($r0['meta']['name'] ?? '') . ' · ' . substr($at, 0, 10),
                'code' => $cid . '-' . strtoupper($step), 'url' => 'hoso.php?k=' . $fk, 'at' => $at, 'by' => $by, 'st' => 'Đang dùng'];
            ob_locked(function () use ($dl) { $dd = jload('doclinks', []); $dd['rows'] = $dd['rows'] ?? [];
                foreach ($dd['rows'] as &$x) if (($x['cid'] ?? '') === $dl['cid'] && ($x['type'] ?? '') === $dl['type'] && ($x['st'] ?? '') === 'Đang dùng') $x['st'] = 'Đã thay';
                unset($x); $dd['rows'][] = $dl; if (count($dd['rows']) > 5000) $dd['rows'] = array_slice($dd['rows'], -5000); jsave('doclinks', $dd); });
            $sub = in_array($step, ['hd', 'coc'], true) ? 'hd' : (in_array($step, ['cb'], true) ? 'cb' : (in_array($step, ['ngay', 'ky'], true) ? 'ngay' : 'tt'));
            cd_drive($cid, (string) ($r0['meta']['name'] ?? ''), $sub, [['name' => $name . ' · ' . $at . '.png', 'mime' => 'image/png', 'bin' => $bin]], $by);
            cd_out(['ok' => true, 'url' => 'hoso.php?k=' . $fk, 'drive' => (jload('cd_drive', [])[$cid] ?? '')]);

        // Vận hành, Sale tự ghi việc cần nhớ vào Task OS (chị dặn 22:18: Task OS chỉ việc quan trọng hoặc phòng cần ghi)
        case 'task':
            $dept = (string) ($b['dept'] ?? '');
            if (!in_array($dept, ['sale', 'vh', 'tc'], true) || (!$chi && !in_array($dept, $roles, true))) cd_fail('Chọn đúng bộ phận của bạn');
            $t = trim(mb_substr((string) ($b['t'] ?? ''), 0, 300));
            if (mb_strlen($t) < 4) cd_fail('Ghi rõ việc cần làm giúp nha');
            $r0 = jload('close_flow', [])['rows'][$cid] ?? null;
            if (!is_array($r0)) cd_fail('Không thấy đoàn');
            $m = $r0['meta'] ?? [];
            $dn = ['sale' => 'Sale', 'vh' => 'Điều hành', 'tc' => 'Tài chính'][$dept];
            cd_notify($dn, $dept === 'sale' ? ((string) ($m['owner'] ?? '') ?: 'Sale') : $dn, $t . ' · đoàn ' . ($m['name'] ?? $cid), $m, $by, $cid);
            cd_out(['ok' => true]);

        // Huỷ phiếu cọc (trường chưa cọc, phiếu sai) hoặc huỷ đoàn và hoàn cọc (đã cọc): lượt này đóng lại, ghi lý do.
        // Hoàn cọc là việc tiền: tạo việc cho Tài chính hoàn tiền.
        case 'cancel':
            if (!$chi && !in_array('sale', $roles, true)) cd_fail('Sale hoặc chị mới huỷ phiếu cọc', 403);
            $kind = (string) ($b['kind'] ?? '');
            if (!in_array($kind, ['huy', 'hoan'], true)) cd_fail('Chọn huỷ phiếu cọc hay hoàn cọc');
            $why = trim(mb_substr((string) ($b['why'] ?? ''), 0, 500));
            if (mb_strlen($why) < 3) cd_fail('Ghi lý do huỷ giúp nha');
            $amt = max(0, (int) preg_replace('/\D/', '', (string) ($b['amt'] ?? '0')));
            $at = ob_now()->format('Y-m-d H:i');
            $by4 = $by;
            [$row, $n] = ob_locked(function () use ($cid, $kind, $why, $amt, $at, $by4) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn');
                if ($kind === 'huy' && cd_done($r, 'coc')) throw new RuntimeException('Tài chính đã nhận cọc, chọn "Huỷ đoàn, hoàn cọc"');
                if ($kind === 'hoan' && !cd_done($r, 'coc')) throw new RuntimeException('Chưa nhận cọc thì chọn "Huỷ phiếu cọc"');
                $r['cancel'] = ['kind' => $kind, 'why' => $why, 'amt' => $kind === 'hoan' ? $amt : 0, 'at' => $at, 'by' => $by4];
                $d['rows'][$cid] = $r;
                $n = cd_archive($d, $cid, $by4 . ($kind === 'huy' ? ' (huỷ phiếu cọc)' : ' (huỷ đoàn, hoàn cọc)'));
                jsave('close_flow', $d); return [$r, $n];
            });
            $m = $row['meta'] ?? []; $nm = (string) ($m['name'] ?? $cid);
            if ($kind === 'hoan') cd_notify('Tài chính', 'Tài chính', 'Hoàn cọc ' . number_format($amt, 0, ',', '.') . 'đ cho đoàn ' . $nm . ' (huỷ đoàn)', $m, $by, $cid,
                ['Kiểm tra số cọc đã nhận và điều khoản hợp đồng', 'Chuyển hoàn cho trường, lưu ảnh giao dịch', 'Ghi sổ chi hoàn cọc, gắn mã đoàn']);
            cd_sheet($cid, $row, $by);
            cd_out(['ok' => true, 'round' => $n]);

        // SOS (chị dặn 19/12): trường nào cần Founder vào xử lý thì bộ phận bấm SOS; hiện ở Hôm nay, ghi Founder OS tab SOS
        case 'sos':
            $dept = (string) ($b['dept'] ?? '');
            if (!in_array($dept, ['sale', 'vh', 'tc'], true) || (!$chi && !in_array($dept, $roles, true))) cd_fail('Chọn đúng bộ phận của bạn');
            $t = trim(mb_substr((string) ($b['t'] ?? ''), 0, 1500));
            if (mb_strlen($t) < 5) cd_fail('Ghi rõ chuyện cần chị vào xử lý giúp nha');
            if ($cid === '') cd_fail('Thiếu mã khách');
            $name = mb_substr(trim((string) ($b['name'] ?? '')), 0, 120) ?: (string) (jload('close_flow', [])['rows'][$cid]['meta']['name'] ?? $cid);
            $at = ob_now()->format('Y-m-d H:i');
            $x = ['code' => 'SOS-' . ob_now()->format('ymd-His') . '-' . bin2hex(random_bytes(2)), 'cid' => $cid, 'name' => $name, 't' => $t,
                'dept' => ['sale' => 'Sale', 'vh' => 'Vận hành', 'tc' => 'Tài chính'][$dept], 'by' => $by, 'at' => $at, 'st' => 'Mở', 'fix' => ''];
            ob_locked(function () use ($x) { $d = jload('sos', []); $d['rows'] = $d['rows'] ?? []; $d['rows'][] = $x; if (count($d['rows']) > 2000) $d['rows'] = array_slice($d['rows'], -2000); jsave('sos', $d); });
            if (function_exists('ob_on') && ob_on('sale')) { try { ob_push('sale', ['action' => 'sos'] + $x, [], $by); } catch (Throwable $e) { /* vẫn hiện trên web */ } }
            cd_out(['ok' => true, 'sos' => $x]);

        case 'sosDone':
            if (!$chi) cd_fail('Chỉ chị đóng SOS', 403);
            $code = (string) ($b['code'] ?? '');
            $fix = trim(mb_substr((string) ($b['fix'] ?? ''), 0, 1000));
            $x = ob_locked(function () use ($code, $fix) {
                $d = jload('sos', []); $hit = null;
                foreach ($d['rows'] ?? [] as $i => $r) if (($r['code'] ?? '') === $code) { $d['rows'][$i]['st'] = 'Đã xử lý'; $d['rows'][$i]['fix'] = $fix; $d['rows'][$i]['fixAt'] = ob_now()->format('Y-m-d H:i'); $hit = $d['rows'][$i]; }
                if (!$hit) throw new RuntimeException('Không thấy SOS này');
                jsave('sos', $d); return $hit;
            });
            if (function_exists('ob_on') && ob_on('sale')) { try { ob_push('sale', ['action' => 'sos'] + $x, [], $by); } catch (Throwable $e) { } }
            cd_out(['ok' => true]);

        // Bước 8 (chị dặn 19/12): thư mục ảnh đoàn trên Drive, ai có link cũng thêm ảnh được; Vận hành gửi hoạt náo viên, Sale gửi trường
        case 'photoFolder':
            if (!$chi && !in_array('sale', $roles, true) && !in_array('vh', $roles, true)) cd_fail('Sale hoặc Vận hành tạo thư mục ảnh', 403);
            if ($cid === '') cd_fail('Thiếu mã khách');
            $have = (string) (jload('cd_photo', [])[$cid] ?? '');
            if ($have !== '') cd_out(['ok' => true, 'photo' => $have]);
            if (!cfg('api_url')) cd_fail('Máy chủ chưa nối Google');
            $nm = (string) (jload('close_flow', [])['rows'][$cid]['meta']['name'] ?? '');
            try { $r = api_call('POST', [], ['action' => 'cdFile', 'cid' => $cid, 'name' => $nm, 'photo' => 1, 'by' => $by]); }
            catch (Throwable $e) { cd_fail('Chưa tạo được thư mục trên Drive: ' . $e->getMessage(), 502); }
            $url = (string) ($r['photo'] ?? '');
            if ($url === '') cd_fail('Google chưa trả link thư mục ảnh, thử lại giúp em', 502);
            ob_locked(function () use ($cid, $url, $r) {
                $p = jload('cd_photo', []); $p[$cid] = $url; jsave('cd_photo', $p);
                if (!empty($r['folder'])) { $dv = jload('cd_drive', []); $dv[$cid] = (string) $r['folder']; jsave('cd_drive', $dv); }
            });
            cd_out(['ok' => true, 'photo' => $url]);

        // Chị mở lại lượt đã khoá để sửa (chị dặn 19/12: khoá rồi vẫn sửa được, chỉ chị có quyền)
        case 'reopen':
            if (!$chi) cd_fail('Chỉ chị mở lại lượt đã khoá', 403);
            if ($cid === '') cd_fail('Thiếu mã khách');
            ob_locked(function () use ($cid) {
                $d = jload('close_flow', []);
                if (is_array($d['rows'][$cid] ?? null)) throw new RuntimeException('Trường đang có lượt chưa khoá, khoá lượt đó trước');
                $L = $d['arch'][$cid] ?? [];
                if (!$L) throw new RuntimeException('Không có lượt nào đã khoá');
                $r = array_pop($L);
                unset($r['lock'], $r['cancel']);
                $r['reopen'] = ['at' => ob_now()->format('Y-m-d H:i')];
                if ($L) $d['arch'][$cid] = $L; else unset($d['arch'][$cid]);
                $d['rows'][$cid] = $r; jsave('close_flow', $d);
            });
            cd_out(['ok' => true]);

        // Chị mở lại một bước đã tích (bỏ tích), các bước sau giữ nguyên dữ liệu
        case 'undo':
            if (!$chi) cd_fail('Chỉ chị mở lại bước đã tích', 403);
            $k = (string) ($b['step'] ?? '');
            if (!isset(CD_STEPS[$k])) cd_fail('Bước chưa đúng');
            $row = ob_locked(function () use ($cid, $k) {
                $d = jload('close_flow', []); $r = $d['rows'][$cid] ?? null;
                if (!is_array($r)) throw new RuntimeException('Không thấy đoàn');
                unset($r[$k]['done'], $r[$k]['at'], $r[$k]['by']);
                $d['rows'][$cid] = $r; jsave('close_flow', $d); return $r;
            });
            cd_sheet($cid, $row, $by);
            cd_out(['ok' => true, 'row' => cd_view($row, $roles)]);

        // Duy góp ý 19/12: Vận hành thiếu hoạt náo viên thì gửi yêu cầu cho Phòng Nhân sự (một việc trong Task OS, chống gửi trùng trong ngày)
        case 'hnvReq':
            if (!$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành gửi yêu cầu hoạt náo viên', 403);
            $cid = (string) ($b['cid'] ?? ''); $n = max(1, min(20, (int) ($b['n'] ?? 1)));
            $r = jload('close_flow', [])['rows'][$cid] ?? null; if (!$r) cd_fail('Không thấy đoàn');
            $m = $r['meta'] ?? []; $day = ob_now()->format('Y-m-d');
            if (($r['hreq']['day'] ?? '') === $day && (int) ($r['hreq']['n'] ?? 0) >= $n) cd_fail('Hôm nay đã gửi yêu cầu cho đoàn này rồi, Phòng Nhân sự đang tìm', 409);
            $dd = preg_match('/^(\d{4})-(\d\d)-(\d\d)/', (string) ($m['date'] ?? ''), $mm) ? "$mm[3]/$mm[2]" : '';
            cd_notify('Nhân sự', 'Chị Thương', 'Tìm thêm ' . $n . ' hoạt náo viên cho đoàn ' . ($m['name'] ?? $cid) . ($dd ? ' ngày ' . $dd : ''), $m, $by, $cid,
                ['Đoàn ' . (int) ($m['kids'] ?? 0) . ' bé, cần 1 hoạt náo viên cho 25 bé', 'Gọi bạn trong danh sách Hoạt náo viên (People OS) hoặc tìm người mới', 'Thêm bạn vào Phòng Nhân sự › Hoạt náo viên, báo Vận hành xếp vào đoàn']);
            $row = ob_locked(function () use ($cid, $n, $day, $by) { $d = jload('close_flow', []); $d['rows'][$cid]['hreq'] = ['day' => $day, 'n' => $n, 'by' => $by]; jsave('close_flow', $d); return $d['rows'][$cid]; });
            cd_out(['ok' => true, 'row' => cd_view($row, $roles)]);

        // Kho hoạt náo viên trên web: Vận hành chỉ nhập tên, SĐT, kỹ năng. Hồ sơ, lương nằm ở People OS, Vận hành không xem.
        case 'hnvAdd':
            if (!$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành thêm hoạt náo viên', 403);
            $name = mb_substr(trim((string) ($b['name'] ?? '')), 0, 80);
            if (mb_strlen($name) < 2) cd_fail('Ghi tên hoạt náo viên');
            $b['phone'] = preg_replace('/[^\d+ ]/', '', (string) ($b['phone'] ?? ''));
            if ($b['phone'] !== '') {
                if (!cd_tel_ok($b['phone'])) cd_fail('Số điện thoại chưa đúng: cần đủ 10 số, bắt đầu bằng 0');
                $b['phone'] = norm_phone($b['phone']);
                foreach (cd_hnv_all() as $y) if (norm_phone((string) ($y['phone'] ?? '')) === $b['phone']) cd_fail('Số này đang là của ' . $y['name'] . ' (' . $y['id'] . ')');
            }
            $row = ob_locked(function () use ($b, $name, $by) {
                $d = jload('hnv', []); $d['rows'] = $d['rows'] ?? [];
                // Mã mới lớn hơn mọi mã đang có, cả mã HNV trong People OS (trước đây trùng mã People OS thì bạn mới che mất bạn cũ)
                $n = 0; foreach (cd_hnv_all() as $x) if (preg_match('/^HNV-(\d+)$/', $x['id'] ?? '', $m)) $n = max($n, (int) $m[1]);
                $x = ['id' => sprintf('HNV-%03d', $n + 1), 'name' => $name, 'phone' => preg_replace('/[^\d+ ]/', '', mb_substr((string) ($b['phone'] ?? ''), 0, 20)),
                    'skill' => mb_substr(trim((string) ($b['skill'] ?? '')), 0, 120), 'by' => $by, 'at' => ob_now()->format('Y-m-d H:i'), 'active' => true];
                $d['rows'][] = $x; $d['log'][] = ['id' => $x['id'], 'name' => $name, 'by' => $by, 'at' => $x['at'], 't' => 'Thêm mới' . ($x['phone'] !== '' ? ' · ' . $x['phone'] : '')]; $d['log'] = array_slice($d['log'], -300);
                jsave('hnv', $d); return $x;
            });
            // Ghi luôn vào People OS › Hoạt náo viên để Phòng Nhân sự và Vận hành dùng chung một danh sách
            require_once __DIR__ . '/app/nhansu.php';
            try { ns_save('hnv', ['Mã nhân sự' => $row['id']], ['Họ và tên' => $row['name'], 'Số điện thoại' => $row['phone'], 'Ngày bắt đầu' => ob_now()->format('d/m/Y'),
                'Trạng thái' => 'Đang làm', 'Ghi chú cần thiết' => $row['skill'], 'Cập nhật lúc' => ob_stamp()], $by); } catch (Throwable $e) { /* People OS ghi sau */ }
            cd_out(['ok' => true, 'h' => $row, 'hnv' => cd_hnv_all(), 'hnvLog' => cd_hnv_log()]);

        // Chị chọn người nhận thưởng Vận hành và % (mặc định 1%); ghi luôn chính sách vào People OS › Thưởng theo bộ phận
        case 'vhbCfg':
            if (!$chi) cd_fail('Chỉ chị cài thưởng Vận hành', 403);
            $rate = max(0, min(10, (float) str_replace(',', '.', (string) ($b['rate'] ?? 1))));
            $ns = mb_substr(trim((string) ($b['ns'] ?? '')), 0, 30); $name = mb_substr(trim((string) ($b['name'] ?? '')), 0, 80);
            ob_locked(function () use ($rate, $ns, $name) { $c = jload('vh_bonus', []); $c['rate'] = $rate; $c['ns'] = $ns; $c['name'] = $name; jsave('vh_bonus', $c); });
            require_once __DIR__ . '/app/nhansu.php';
            try { ns_save('bonus', ['Mã' => 'TB-901'], ['Bộ phận' => vhb_vt01(), 'Loại' => 'Thưởng đoàn', 'Nội dung' => 'Thưởng Quản lý vận hành theo từng đoàn',
                'Mức' => $rate . '% doanh thu đoàn', 'Cách tính' => 'Doanh thu thực thu của đoàn × ' . $rate . '%, chị duyệt mỗi tháng', 'Điều kiện' => 'Chạy đủ khung chương trình và các bước, Tài chính xác nhận thu đủ', 'Trạng thái' => 'Đang áp dụng',
                'Người cập nhật' => $by, 'Cập nhật lúc' => ob_stamp()], $by); } catch (Throwable $e) { /* People OS ghi sau */ }
            // Đoàn đã thu đủ trong 60 ngày mà chưa ghi thưởng (lúc đó chưa chọn người nhận): ghi bù
            $back = 0;
            if ($ns !== '') {
                $lim = date('Y-m-d', strtotime('-60 day'));
                $todo = ob_locked(function () use ($lim) {
                    $d = jload('close_flow', []); $L = [];
                    foreach (($d['rows'] ?? []) as $c => $r) if (is_array($r) && cd_done($r, 'tt') && empty($r['vhb']['pt']) && substr((string) ($r['tt']['at'] ?? ''), 0, 10) >= $lim) { unset($d['rows'][$c]['vhb']); $L[] = (string) $c; }
                    if ($L) jsave('close_flow', $d); return $L;
                });
                foreach (array_slice($todo, 0, 30) as $c) { cd_vh_bonus($c, $by); $back++; }
            }
            cd_out(['ok' => true, 'back' => $back]);

        // Chị chọn trả thưởng cho đoàn tạm giữ: đủ / một nửa / không trả, kèm lý do (chị OK 19/12)
        case 'vhbDec':
            if (!$chi) cd_fail('Chỉ chị quyết thưởng', 403);
            $key = mb_substr((string) ($b['key'] ?? ''), 0, 120); $pay = (string) ($b['pay'] ?? '');
            if (!in_array($pay, ['du', 'nua', 'khong'], true)) cd_fail('Chọn trả đủ, một nửa hoặc không trả');
            $why = mb_substr(trim((string) ($b['why'] ?? '')), 0, 300);
            if ($pay !== 'du' && mb_strlen($why) < 3) cd_fail('Ghi lý do giúp chị');
            ob_locked(function () use ($key, $pay, $why, $by) { $c = jload('vh_bonus', []); if (!empty($c['dec'][$key]['pt'])) throw new RuntimeException('Đoàn này đã ghi vào People OS');
                $c['dec'][$key] = ['pay' => $pay, 'why' => $why, 'kh' => !empty($b['kh']) ? '1' : '0', 'by' => $by, 'at' => ob_now()->format('Y-m-d H:i')]; jsave('vh_bonus', $c); });
            cd_out(['ok' => true]);

        // Chị duyệt thưởng cả tháng một lần: đoàn đạt trả đủ (trừ khi chị chọn khác), đoàn tạm giữ theo chị chọn.
        // 22/12 chị chốt: Quản lý vận hành nhận trọn 1% của mình; hoạt náo viên chỉ có 1% khi cô khen, các bạn trực đoàn chia đều. Ghi People OS › Khoản trả thêm, Đã duyệt.
        case 'vhbMonth':
            if (!$chi) cd_fail('Chỉ chị duyệt thưởng', 403);
            $ym = (string) ($b['ym'] ?? ''); if (!preg_match('/^\d{4}-\d{2}$/', $ym)) cd_fail('Tháng chưa đúng');
            $cfg = vhb_cfg(); $F = jload('close_flow', []); $all = [];
            foreach (($F['rows'] ?? []) as $c => $r) if (is_array($r)) $all[] = [(string) $c, $r];
            foreach (($F['arch'] ?? []) as $c => $L) if (is_array($L)) foreach ($L as $r) if (is_array($r)) $all[] = [(string) $c, $r];
            $ppl = []; foreach (cd_hnv_all() as $h) if (($h['src'] ?? '') === 'People OS') $ppl[(string) $h['id']] = (string) $h['name'];
            require_once __DIR__ . '/app/nhansu.php'; $mgr = vhb_mgr($cfg, ns_data(false)['staff'] ?? []);
            $todo = []; $wait = [];
            foreach ($all as [$c, $r]) {
                if (!empty($r['cancel']) || !cd_done($r, 'tt') || substr((string) ($r['tt']['at'] ?? ''), 0, 7) !== $ym || !empty($r['vhb']['pt'])) continue;
                if (preg_match('/\[THỬ\]|\(thử\)/iu', (string) ($r['meta']['name'] ?? ''))) continue; // đoàn thử không tính thưởng
                $key = cd_vhb_key($c, $r); $dc = $cfg['dec'][$key] ?? null; if (!empty($dc['pt'])) continue;
                $g = cd_vhb_grade($r);
                if ($g['st'] === 'cho') { $wait[] = (string) ($r['meta']['name'] ?? $c) . ' (chờ cô đánh giá)'; continue; }
                $pay = $dc['pay'] ?? ($g['st'] === 'dat' ? 'du' : '');
                if ($pay === '') { $wait[] = (string) ($r['meta']['name'] ?? $c) . ' (tạm giữ, chị chưa chọn)'; continue; }
                $kh = cd_vhb_khen($r, $dc);
                $ids = array_values(array_unique(array_filter((array) ($r['cb']['d']['hnv'] ?? []), fn($i) => is_string($i) && isset($ppl[$i]))));
                if ($kh && !$ids) { $wait[] = (string) ($r['meta']['name'] ?? $c) . ' (cô khen mà chưa gán hoạt náo viên có mã People OS)'; continue; }
                if ($pay !== 'khong' && $mgr === '') cd_fail('Chị chọn người nhận thưởng Quản lý vận hành trước');
                $todo[] = [$c, $r, $key, $pay, $kh, $ids, $dc];
            }
            if (!$todo) cd_fail($wait ? 'Chưa có đoàn nào duyệt được. Còn: ' . implode('; ', $wait) : 'Tháng này không có đoàn nào cần duyệt thưởng');
            $n = 0; $sum = 0;
            foreach ($todo as [$c, $r, $key, $pay, $kh, $ids, $dc]) {
                $rev = (float) ($r['vhb']['rev'] ?? $r['tt']['d']['rev'] ?? $r['com']['rev'] ?? 0); $rate = (float) ($r['vhb']['rate'] ?? $cfg['rate']);
                $amt = round($rev * $rate / 100 * ['du' => 1, 'nua' => 0.5, 'khong' => 0][$pay]);
                $pts = []; $nm = (string) ($r['meta']['name'] ?? $c);
                if ($amt > 0) $pts[] = vhb_extra($mgr, 'Thưởng', $amt, 'Thưởng Quản lý vận hành theo đoàn', $rate . '% doanh thu đoàn ' . $nm . ($pay === 'nua' ? ' · trả một nửa' : ''), $c, 'Chị duyệt tháng ' . $ym, $by, true);
                if ($kh) {
                    $hAmt = round($rev * VHB_HNV / 100); $each = round($hAmt / count($ids));
                    if ($each > 0) foreach ($ids as $ns) $pts[] = vhb_extra($ns, 'Thưởng', $each, 'Thưởng hoạt náo viên theo đoàn', VHB_HNV . '% doanh thu đoàn ' . $nm . ' · cô khen' . (count($ids) > 1 ? ' · chia ' . count($ids) . ' người' : ''), $c, 'Chị duyệt tháng ' . $ym, $by, true);
                    $sum += $hAmt;
                }
                $sum += $amt;
                ob_locked(function () use ($key, $pay, $pts, $by, $dc) { $x = jload('vh_bonus', []); $x['dec'][$key] = ($dc ?: ['pay' => $pay, 'why' => '', 'by' => $by, 'at' => ob_now()->format('Y-m-d H:i')]) + []; $x['dec'][$key]['pt'] = $pts ? implode(', ', $pts) : 'không trả'; jsave('vh_bonus', $x); });
                $n++;
            }
            ob_locked(function () use ($ym, $by, $n, $sum) { $x = jload('vh_bonus', []); $x['months'][$ym] = ['by' => $by, 'at' => ob_now()->format('Y-m-d H:i'), 'n' => $n, 'sum' => $sum]; jsave('vh_bonus', $x); });
            cd_out(['ok' => true, 'n' => $n, 'sum' => $sum, 'wait' => $wait]);

        // Ghi thưởng / bonus cho người Vận hành, HNV (chị hoặc người có quyền lương) → People OS › Khoản trả thêm
        case 'vhbAdd':
            if (!$chi && !can($u, 'nhansu_luong')) cd_fail('Chỉ chị hoặc người giữ lương ghi thưởng', 403);
            $ns = mb_substr(trim((string) ($b['ns'] ?? '')), 0, 30); if ($ns === '') cd_fail('Chọn người');
            $amt = (float) preg_replace('/\D/', '', (string) ($b['amt'] ?? '0')); if ($amt <= 0) cd_fail('Ghi số tiền');
            $kind = ($b['kind'] ?? '') === 'Bonus' ? 'Trả thêm' : 'Thưởng';
            $why = mb_substr(trim((string) ($b['why'] ?? '')), 0, 200); if (mb_strlen($why) < 3) cd_fail('Ghi lý do thưởng');
            $pt = vhb_extra($ns, $kind, $amt, ($b['kind'] ?? '') === 'Bonus' ? 'Bonus Vận hành' : 'Thưởng Vận hành', $why, mb_substr((string) ($b['ref'] ?? ''), 0, 60), 'Ghi trên Phòng Vận hành · ' . $by, $by, $chi);
            cd_out(['ok' => true, 'pt' => $pt]);

        // Vận hành bấm "Đã nhận" đoàn mới cọc: hết số đỏ, vẫn nằm trong danh sách tới khi chuẩn bị xong
        case 'vhAck':
            if (!$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành nhận đoàn', 403);
            ob_locked(function () use ($cid, $by) {
                $d = jload('close_flow', []); if (!isset($d['rows'][$cid])) throw new RuntimeException('Không thấy đoàn');
                $d['rows'][$cid]['vhAck'] = ['by' => $by, 'at' => ob_now()->format('Y-m-d H:i')]; jsave('close_flow', $d);
            });
            cd_out(['ok' => true]);

        // Vận hành sửa thông tin, cho nghỉ / dùng lại hoạt náo viên (chị dặn 19/12)
        case 'hnvEdit':
            if (!$chi && !in_array('vh', $roles, true)) cd_fail('Vận hành sửa hoạt náo viên', 403);
            $id = (string) ($b['id'] ?? '');
            if (!preg_match('/^[A-Za-z0-9_-]{1,30}$/', $id)) cd_fail('Thiếu mã hoạt náo viên');
            $name = mb_substr(trim((string) ($b['name'] ?? '')), 0, 80);
            if (mb_strlen($name) < 2) cd_fail('Ghi tên hoạt náo viên');
            $phone = preg_replace('/[^\d+ ]/', '', mb_substr((string) ($b['phone'] ?? ''), 0, 20));
            if ($phone !== '' && cd_tel_ok($phone)) $phone = norm_phone($phone);
            $f = ['name' => $name, 'phone' => $phone, 'skill' => mb_substr(trim((string) ($b['skill'] ?? '')), 0, 120), 'active' => !empty($b['active'])];
            $old = null; foreach (cd_hnv_all() as $y) if (($y['id'] ?? '') === $id) $old = $y;
            if (!$old) cd_fail('Không thấy hoạt náo viên ' . $id);
            if ($phone !== '' && $phone !== ($old['phone'] ?? '')) {
                if (!cd_tel_ok($phone)) cd_fail('Số điện thoại chưa đúng: cần đủ 10 số, bắt đầu bằng 0');
                foreach (cd_hnv_all() as $y) if ($y['id'] !== $id && norm_phone((string) ($y['phone'] ?? '')) === $phone) cd_fail('Số này đang là của ' . $y['name'] . ' (' . $y['id'] . ')');
            }
            $LB = ['name' => 'Tên', 'phone' => 'Số điện thoại', 'skill' => 'Ghi chú', 'active' => 'Trạng thái']; $chg = []; $txt = [];
            $say = fn($k, $v) => $k === 'active' ? ($v ? 'Đang làm' : 'Đã nghỉ') : ((string) $v === '' ? '(trống)' : (string) $v);
            foreach ($LB as $k => $l) { $was = $k === 'active' ? ($old[$k] ?? true) !== false : (string) ($old[$k] ?? ''); if ($was !== $f[$k]) { $chg[$k] = $f[$k]; $txt[] = $l . ': ' . $say($k, $was) . ' → ' . $say($k, $f[$k]); } }
            if (!$chg) cd_out(['ok' => true, 'same' => true, 'hnv' => cd_hnv_all(), 'hnvLog' => cd_hnv_log()]);
            // Ghi về People OS để đăng ký ca, Phòng Nhân sự và danh sách này là một (trước 28/12 bản sửa chỉ nằm trên web)
            require_once __DIR__ . '/app/nhansu.php'; require_once __DIR__ . '/app/lichtv.php';
            $kind = ns_pkind($id); $cols = [];
            foreach (['name' => 'Họ và tên', 'phone' => 'Số điện thoại', 'skill' => 'Ghi chú cần thiết'] as $k => $c) if (isset($chg[$k])) $cols[$c] = $chg[$k];
            if (isset($chg['active']) && $kind === 'hnv') $cols['Trạng thái'] = $f['active'] ? 'Đang làm' : 'Đã nghỉ';
            if ($cols && $kind === 'hnv') $cols['Cập nhật lúc'] = ob_stamp();
            $pid = ''; $warn = '';
            if ($cols) try { $pid = (string) ns_save($kind, ['Mã nhân sự' => $id], $cols, $by)['id']; } catch (Throwable $e) { $warn = 'Đã lưu trên web, chưa gửi được People OS: ' . $e->getMessage(); }
            ob_locked(function () use ($id, $f, $by, $old, $chg, $txt, $pid) {
                $d = jload('hnv', []); $e = ['eby' => $by, 'eat' => ob_now()->format('Y-m-d H:i'), 'ts' => time(), 'pid' => $pid];
                foreach ($d['rows'] ?? [] as $i => $x) if (($x['id'] ?? '') === $id) $d['rows'][$i] = array_merge($x, $f, $e);
                $d['ov'][$id] = $f + $e;
                $d['log'][] = ['id' => $id, 'name' => $f['name'], 'by' => $by, 'at' => $e['eat'], 't' => implode(' · ', $txt)]; $d['log'] = array_slice($d['log'], -300);
                jsave('hnv', $d);
                if (!isset($chg['name'])) return;
                // Đổi tên thì các ca và vai trò từ hôm nay trở đi đổi theo
                $was = (string) $old['name']; $now = ob_now()->format('Y-m-d'); $sw = fn($L) => array_values(array_unique(array_map(fn($n) => $n === $was ? $f['name'] : $n, (array) $L)));
                $g = jload('vhb_glob', []); $hit = false;
                foreach ($g['orders'] ?? [] as $i => $o) {
                    if (($o['date'] ?? '') < $now || !in_array($was, $o['names'] ?? [], true)) continue;
                    $o['names'] = $sw($o['names']); foreach ($o['reg'] ?? [] as $j => $r) if (($r['sys'] ?? '') === $was) $o['reg'][$j]['sys'] = $f['name'];
                    $g['orders'][$i] = $o; $hit = true;
                    if (($o['st'] ?? '') !== 'Huỷ') { ltv_later($o, $was, 'Đã bỏ', $by); ltv_later($o, $f['name'], 'Đã xếp', $by); }
                }
                if ($hit) jsave('vhb_glob', $g);
                foreach (glob(DATA . '/vhb_20*.json') ?: [] as $p) {
                    $n = basename($p, '.json'); if (substr($n, 4) < $now) continue;
                    $v = jload($n, []); $nv = array_map($sw, (array) ($v['slot'] ?? []));
                    if ($nv !== ($v['slot'] ?? [])) { $v['slot'] = $nv; jsave($n, $v); }
                }
            });
            ltv_flush();
            cd_out(['ok' => true, 'hnv' => cd_hnv_all(), 'hnvLog' => cd_hnv_log(), 'warn' => $warn]);

        // Thông tin vườn in trên mọi phiếu và dùng cho mã QR chuyển khoản (chị điền)
        case 'vuon':
            if (!$chi) cd_fail('Chỉ chị sửa thông tin vườn', 403);
            $v = [];
            foreach (['addr' => 200, 'hot' => 40, 'bank' => 10, 'acc' => 30, 'own' => 80, 'web' => 120] as $f => $n) $v[$f] = mb_substr(trim((string) ($b[$f] ?? '')), 0, $n);
            $v['acc'] = preg_replace('/\D/', '', $v['acc']);
            jsave('vuon_info', $v);
            cd_out(['ok' => true, 'vuon' => $v]);
    }
} catch (RuntimeException $e) { cd_fail($e->getMessage(), 409); }
cd_fail('Thao tác chưa đúng');

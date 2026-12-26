<?php
declare(strict_types=1);
/*
 * Quầy bán hàng (thay KiotViet, chị chốt 18/12): thực đơn, hoá đơn, thu tiền mặt / chuyển khoản (VietQR), in bill 80mm.
 * Lưu trên web trước: data/pos_menu.json (thực đơn), data/pos_YYYY_MM.json (hoá đơn theo tháng, chỉ thêm, không sửa),
 * data/pos_close.json (chốt ngày: tiền đầu ngày, tiền đếm, người chốt).
 * Hoá đơn đã lưu thì không sửa, không xoá. Huỷ phải ghi lý do, lưu ai huỷ, lúc nào; ngày đã chốt thì chỉ chị huỷ được.
 * Chốt ngày: gửi Sheets qua hàng chờ chung: hoá đơn ngày đó → Financial OS · Kiot_HoaDon (dùng lại kiotFile của Apps Script,
 * so với lần trước, ghi nhật ký huỷ), tiền đếm → 13_ChotNgay, và MỘT dòng tổng thu mỗi hình thức → Nhập nhanh (chị dặn 18/12 11:50).
 */

require_once __DIR__ . '/kho.php';

const POS_SHIP_VIA = ['Nhân viên vườn giao', 'Grab, Be', 'Ahamove', 'Giao hàng nhanh', 'Viettel Post', 'Khách tự lấy'];
const POS_SHIP_ST = ['Chờ chuẩn bị', 'Đã đóng gói', 'Đang giao', 'Đã giao', 'Giao không được'];
const POS_CATS = ['Vé & combo', 'Món ăn', 'Nước uống', 'Kem, ăn vặt', 'Nông sản', 'Workshop', 'Workshop tặng', 'Bộ kit, quà', 'Dịch vụ thêm', 'Khác'];
/** Nhóm món tặng khách: được bán giá 0đ (27/12 chị dặn). Quầy tự chọn, máy không đặt điều kiện tặng ai. */
const POS_CAT_TANG = 'Workshop tặng';

function pos_lock(callable $fn)
{
    if (!is_dir(DATA)) mkdir(DATA, 0750, true);
    $fp = fopen(DATA . '/pos.lock', 'c');
    flock($fp, LOCK_EX);
    try { return $fn(); } finally { flock($fp, LOCK_UN); fclose($fp); }
}

/** Bé trong đơn: n = bé có vé, bb = bé không vé mặc bà ba (có cọc). */
function pos_kids($k): ?array { if (!is_array($k)) return null; $n = max(0, min(200, (int) ($k['n'] ?? 0))); $bb = max(0, min(200, (int) ($k['bb'] ?? 0))); return $n || $bb ? ['n' => $n, 'bb' => $bb] : null; }
function pos_now(): DateTime { return new DateTime('now', new DateTimeZone('Asia/Ho_Chi_Minh')); }
function pos_month_key(string $day): string { return 'pos_' . substr($day, 0, 4) . '_' . substr($day, 5, 2); }

/** Thực đơn mặc định lấy theo bảng giá Product OS (Master Bảng giá, 17/12). Chị sửa giá, thêm món ngay trên quầy. */
function pos_menu_default(): array
{
    $m = [
        ['Vé & combo', 'Về thăm Ngoại · vé trải nghiệm bé', 189000], ['Vé & combo', 'Combo gia đình 2+1 · Về thăm Ngoại', 219000], ['Vé & combo', 'Combo gia đình 2+2 · Về thăm Ngoại', 378000],
        ['Vé & combo', 'Vé tham quan · tặng nước sâm', 30000], ['Vé & combo', 'Vé trạm bắt cá', 59000], ['Vé & combo', 'Tết Chợ quê · vé bé 3-10 tuổi', 219000], ['Vé & combo', 'Tết Chợ quê · vé người lớn', 180000],
        ['Món ăn', 'Combo ẩm thực 3 · Mâm quê nhỏ gà nướng', 499000], ['Món ăn', 'Combo ẩm thực 4 · Mâm quê sum vầy gà nướng', 899000], ['Món ăn', 'Combo ẩm thực 5 · Mâm quê nhỏ mẹt đồng quê', 499000],
        ['Món ăn', 'Cơm quê phần 1 người', 129000], ['Món ăn', 'Cơm quê phần 2 người', 239000], ['Món ăn', 'Gà nướng', 349000], ['Món ăn', 'Cá lóc nướng trui', 349000],
        ['Món ăn', 'Cơm chiên', 0], ['Món ăn', 'Mì xào', 0], ['Món ăn', 'Rau luộc/xào thập cẩm', 0],
        ['Nước uống', 'Cà phê sữa đá', 25000], ['Nước uống', 'Cà phê đen đá', 21000], ['Nước uống', 'Nước sâm tại vườn', 15000], ['Nước uống', 'Trà tắc', 15000],
        ['Nước uống', 'Soda tắc', 23000], ['Nước uống', 'Nước suối', 10000], ['Nước uống', 'Coca', 20000], ['Nước uống', 'Bia Ken lon', 0],
        ['Workshop', 'Làm gốm', 59000], ['Workshop', 'Bánh Ít', 16000], ['Workshop', 'Chậu rau tái chế', 16000], ['Workshop', 'Học làm diều + tô màu', 28000],
        ['Workshop', 'Vẽ nón lá, tô màu', 35000], ['Workshop', 'Trồng sen đá - vẽ chậu', 35000],
        ['Dịch vụ thêm', 'Thuê đồ bà ba', 30000], ['Dịch vụ thêm', 'Thuê võng', 30000], ['Dịch vụ thêm', 'Thuê bạt', 30000], ['Dịch vụ thêm', 'Thuê giường xếp', 40000],
        ['Dịch vụ thêm', 'Thuê dụng cụ hái trái cây', 50000], ['Dịch vụ thêm', 'Khăn tắm', 20000], ['Dịch vụ thêm', 'Áo mưa', 0],
    ];
    $out = [];
    foreach ($m as $i => [$c, $n, $p]) $out[] = ['id' => 'M' . str_pad((string) ($i + 1), 3, '0', STR_PAD_LEFT), 'cat' => $c, 'name' => $n, 'price' => $p, 'on' => $p > 0];
    return $out;
}

function pos_menu(): array
{
    $m = jload('pos_menu', null);
    $m = is_array($m) && $m ? $m : pos_menu_default();
    // 19/12 chị dặn thêm Bộ kit làm gốm (ra mắt 27/12, chưa có giá): thêm một lần, chị điền giá rồi tick Bán ở Thực đơn
    $has = false; foreach ($m as $x) if (preg_match('/kit.*g[oố]m|g[oố]m.*kit/iu', (string) $x['name'])) { $has = true; break; }
    if (!$has) {
        $max = 0; foreach ($m as $x) $max = max($max, (int) substr((string) $x['id'], 1));
        $m[] = ['id' => 'M' . str_pad((string) ($max + 1), 3, '0', STR_PAD_LEFT), 'cat' => 'Bộ kit, quà', 'name' => 'Bộ kit làm gốm', 'price' => 0, 'on' => false, 'pcode' => '', 'bar' => '', 'own' => 0];
        jsave('pos_menu', $m);
    }
    // 27/12 chị dặn thêm mục workshop tặng 0đ (gốm hoặc bánh xèo): thêm một lần, sau đó chị sửa, tắt ở Thực đơn
    if (empty(jload('pos_menu_tang', [])['at'])) {
        if (!in_array(POS_CAT_TANG, array_column($m, 'cat'), true)) {
            $max = 0; foreach ($m as $x) $max = max($max, (int) substr((string) $x['id'], 1));
            foreach (['Tặng workshop làm gốm', 'Tặng workshop làm bánh xèo'] as $n) $m[] = ['id' => 'M' . str_pad((string) ++$max, 3, '0', STR_PAD_LEFT), 'cat' => POS_CAT_TANG, 'name' => $n, 'price' => 0, 'on' => true, 'pcode' => '', 'bar' => '', 'own' => 0];
            jsave('pos_menu', $m);
        }
        jsave('pos_menu_tang', ['at' => pos_now()->format('d/m/Y H:i')]);
    }
    // 19/12 chị dặn quầy thiếu nhiều món: một lần tự cho đủ món bán lẻ theo Product OS và ghi thành phần combo
    if ((int) (jload('pos_menu_v', [])['v'] ?? 0) < 1 && pos_products()) {
        try { pos_menu_sync('Tự động'); jsave('pos_menu_v', ['v' => 1, 'at' => pos_now()->format('d/m/Y H:i')]); $m = jload('pos_menu', $m); } catch (Throwable $e) { /* thử lại lần sau */ }
    }
    // Món gắn mã Product OS: tên, giá lấy theo Product OS (01_Master · Giá bán tham chiếu), Product OS sửa là quầy đổi theo
    $pr = pos_products();
    foreach ($m as &$x) if (!empty($x['pcode']) && isset($pr[$x['pcode']])) {
        $p = $pr[$x['pcode']]; $x['live'] = 1;
        if ($p['price'] > 0) $x['price'] = $p['price'];
        if (empty($x['own'])) $x['name'] = $p['name'];
    }
    return $m;
}

/** Sản phẩm, dịch vụ Product OS (01_Master) theo bản Phòng Marketing đã lấy: Mã chuẩn → tên, nhóm, giá. */
function pos_products(): array
{
    static $c = null; if ($c !== null) return $c;
    if (!function_exists('mk_load')) require_once __DIR__ . '/marketing.php';
    $c = [];
    foreach ((mk_load()['snap']['products'] ?? []) as $p) {
        $code = trim((string) ($p['Mã chuẩn'] ?? '')); if ($code === '') continue;
        $c[$code] = ['code' => $code, 'name' => trim((string) ($p['Tên sản phẩm / dịch vụ'] ?? '')), 'group' => (string) ($p['Nhóm'] ?? ''), 'price' => (int) preg_replace('/\D/', '', (string) ($p['Giá bán tham chiếu'] ?? '0'))];
    }
    return $c;
}

/** Chị (hoặc Tài chính) sửa thực đơn: giá, tên, nhóm, bật/tắt bán, thêm món. Không xoá món để hoá đơn cũ vẫn đọc được. */
function pos_menu_save(array $items, string $by): array
{
    return pos_lock(function () use ($items, $by) {
        $cur = pos_menu(); $byId = [];
        foreach ($cur as $i => $x) $byId[$x['id']] = $i;
        $max = 0; foreach ($cur as $x) $max = max($max, (int) substr($x['id'], 1));
        foreach (array_slice($items, 0, 300) as $it) {
            if (!is_array($it)) continue;
            $name = mb_substr(trim((string) ($it['name'] ?? '')), 0, 80);
            $cat = in_array($it['cat'] ?? '', POS_CATS, true) ? $it['cat'] : 'Khác';
            $price = max(0, min(100000000, (int) preg_replace('/\D/', '', (string) ($it['price'] ?? '0'))));
            $id = (string) ($it['id'] ?? '');
            $pcode = mb_substr(trim((string) ($it['pcode'] ?? '')), 0, 40); $bar = mb_substr(preg_replace('/[^\x20-\x7E]/', '', trim((string) ($it['bar'] ?? ''))), 0, 40);
            $pp = $pcode !== '' ? (pos_products()[$pcode] ?? null) : null;
            if ($pp && $pp['price'] > 0) $price = $pp['price'];
            $row = ['cat' => $cat, 'name' => $name, 'price' => $price, 'on' => !empty($it['on']) && ($price > 0 || $cat === POS_CAT_TANG), 'pcode' => $pcode, 'bar' => $bar, 'own' => $pp && $name !== $pp['name'] ? 1 : 0, 'parts' => pos_parts_clean($it['parts'] ?? [])];
            if (!$row['parts']) unset($row['parts']);
            if ($id !== '' && isset($byId[$id]) && !empty($cur[$byId[$id]]['add'])) $row['add'] = $cur[$byId[$id]]['add'];
            if ($id !== '' && isset($byId[$id])) { if ($name === '') continue; $cur[$byId[$id]] = ['id' => $id] + $row; }
            elseif ($name !== '') { $max++; $cur[] = ['id' => 'M' . str_pad((string) $max, 3, '0', STR_PAD_LEFT)] + $row; }
        }
        jsave('pos_menu', $cur);
        $log = jload('pos_menu_log', []); $log[] = ['at' => pos_now()->format('d/m/Y H:i'), 'by' => $by, 'n' => count($items)]; jsave('pos_menu_log', array_slice($log, -200));
        return $cur;
    });
}

/* ---------- Combo gồm những gì (chị dặn 19/12: đặt trước combo thì bếp biết chuẩn bị bao nhiêu phần món gì) ---------- */
/** Thành phần combo: [{n: tên món, q: số phần, id: mã món quầy nếu có}]. */
function pos_parts_clean($parts): array
{
    $out = [];
    foreach (array_slice(is_array($parts) ? $parts : [], 0, 20) as $p) {
        if (!is_array($p)) continue; $n = mb_substr(trim((string) ($p['n'] ?? '')), 0, 80); $q = round((float) str_replace(',', '.', (string) ($p['q'] ?? 1)), 2);
        if ($n === '' || $q <= 0 || $q > 99) continue;
        $out[] = ['n' => $n, 'q' => $q] + (preg_match('/^M\d{3,}$/', (string) ($p['id'] ?? '')) ? ['id' => (string) $p['id']] : []);
    }
    return $out;
}
/** Gắn mã Product OS của món thành phần (để trừ kho theo công thức từng món). */
function pos_parts_pc(array $parts, array $menuById): array
{
    return array_map(fn($p) => ['n' => $p['n'], 'q' => $p['q']] + (!empty($p['id']) && !empty($menuById[$p['id']]['pcode']) ? ['pc' => $menuById[$p['id']]['pcode']] : []), $parts);
}
/** Gọn tên để so: bỏ dấu, bỏ (25K), (Ngừng bán…), ký tự lạ. */
function pos_key(string $t): string
{
    $t = preg_replace('/\([^)]*\)/u', ' ', $t);
    $t = str_replace(['đ', 'Đ'], 'd', mb_strtolower($t));
    $a = class_exists('Normalizer') ? preg_replace('/\p{Mn}/u', '', Normalizer::normalize($t, Normalizer::FORM_D)) : (iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $t) ?: $t);
    return preg_replace('/[^a-z0-9]/', '', $a);
}
/** Thành phần combo theo Product OS 01_Master (cột Mô tả / quyền lợi), đọc ngày 19/12. Chị sửa ở tab Thực đơn của quầy. */
const POS_COMBO_SEED = [
    'VCN-DV-030' => [['Gà nướng', 1], ['Cơm chiên', 1], ['Rau luộc/xào thập cẩm', 1], ['Nước sâm', 2]],
    'VCN-DV-026' => [['Gà nướng', 1], ['Cá lóc nướng trui', 1], ['Cơm chiên', 1], ['Mì xào', 1], ['Rau luộc/xào thập cẩm', 1], ['Nước sâm', 4]],
    'VCN-DV-028' => [['Mẹt đồng quê', 1], ['Cơm chiên', 1], ['Rau luộc/xào thập cẩm', 1], ['Nước sâm', 2]],
    'VCN-DV-029' => [['Mẹt đồng quê', 1], ['Cá lóc nướng trui', 1], ['Cơm chiên', 1], ['Mì xào', 1], ['Rau luộc/xào thập cẩm', 1], ['Nước sâm', 4]],
    'VCN-DV-027' => [['Vé người lớn đi cùng', 2], ['Về thăm Ngoại · vé trải nghiệm bé', 1]],
    'VCN-DV-032' => [['Vé người lớn đi cùng', 2], ['Về thăm Ngoại · vé trải nghiệm bé', 2]],
    'VCN-CT-CQT-01-GD21' => [['Tết Chợ quê · vé người lớn', 2], ['Tết Chợ quê · vé bé 3-10 tuổi', 1]],
    'VCN-CT-CQT-01-GD22' => [['Tết Chợ quê · vé người lớn', 2], ['Tết Chợ quê · vé bé 3-10 tuổi', 2]],
    'VCN-DV-020' => [['Nước sâm', 1]],
    'VCN-PH-002' => [['Cơm quê phần 1 người', 1]],
];
/** Product OS → nhóm của quầy. */
function pos_cat_of(array $p): string
{
    $c = $p['code']; $g = mb_strtolower($p['group'] . ' ' . $p['name']);
    if (preg_match('/-(NU|PC)-/', $c)) return 'Nước uống';
    if (preg_match('/-(AV|BK|DC)-/', $c) || str_contains($g, 'bánh kẹo')) return 'Kem, ăn vặt';
    if (str_contains($g, 'nông sản')) return 'Nông sản';
    if (preg_match('/combo (ẩm thực|ăn)/u', $g)) return 'Món ăn';
    if (str_contains($g, 'f&b')) return 'Món ăn';
    if (preg_match('/gốm|vẽ|workshop|trạm/u', $g)) return 'Workshop';
    if (str_contains($g, 'dịch vụ')) return 'Dịch vụ thêm';
    if (str_contains($g, 'kit')) return 'Bộ kit, quà';
    return 'Vé & combo';
}
/**
 * Cho quầy đủ món theo Product OS: gắn mã cho món trùng tên, thêm món bán lẻ còn thiếu (chương trình trường không đưa vào quầy),
 * điền thành phần combo theo POS_COMBO_SEED nếu combo chưa có. Không xoá, không đổi món đã có.
 */
function pos_menu_sync(string $by): array
{
    $P = pos_products(); if (!$P) throw new RuntimeException('Chưa đọc được Product OS (Phòng Marketing chưa lấy bản mới). Bấm “Lấy mới từ Product OS” rồi thử lại.');
    $m = jload('pos_menu', null); $m = is_array($m) && $m ? $m : pos_menu_default();
    $max = 0; foreach ($m as $x) $max = max($max, (int) substr((string) $x['id'], 1));
    $byKey = []; foreach ($m as $i => $x) $byKey[pos_key((string) $x['name'])] = $i;
    $linked = []; $have = []; foreach ($m as $x) if (!empty($x['pcode'])) $have[$x['pcode']] = 1;
    $r = ['linked' => 0, 'added' => [], 'parts' => 0];
    foreach ($P as $code => $p) {
        if (isset($have[$code]) || preg_match('/ngừng bán/iu', $p['name'])) continue;
        $k = pos_key($p['name']);
        // gắn mã; món quầy đang 0đ, tắt bán mà Product OS đã có giá thì mở bán theo giá Product OS
        $lk = function ($i) use (&$m, &$have, &$r, $code, $p) { $m[$i]['pcode'] = $code; $have[$code] = 1; $r['linked']++; if ((int) $m[$i]['price'] <= 0 && $p['price'] > 0) { $m[$i]['price'] = $p['price']; $m[$i]['on'] = true; } };
        if (isset($byKey[$k]) && empty($m[$byKey[$k]]['pcode'])) { $lk($byKey[$k]); continue; }
        // chỉ bán lẻ: bỏ chương trình trường (CT-, GO- nhóm Combo), giá theo mùa, chưa có giá
        if ($p['price'] <= 0 || (mb_strtolower($p['group']) === 'combo' && !preg_match('/^VCN-DV-/', $code)) || preg_match('/^VCN-(CT-(NDN|NQN|NNA|TRE|VQCN|DGMV)|PH-001)/', $code) || $code === 'VCN-DV-018') continue;
        // tên quầy ngắn hơn tên Product OS (vd "Combo gia đình 2+1 · Về thăm Ngoại" ↔ "… mùa 12-03 (219K)"): gắn khi chỉ một món khớp
        $hits = []; foreach ($m as $i => $x) { $mk = pos_key((string) $x['name']); if (empty($x['pcode']) && strlen($mk) >= 6 && (str_starts_with($k, $mk) || str_starts_with($mk, $k) || ((int) $x['price'] === $p['price'] && (str_contains($k, $mk) || str_contains($mk, $k))))) $hits[] = $i; }
        $same = 0; foreach ($P as $c2 => $p2) if ($c2 !== $code && count($hits) === 1 && (str_starts_with(pos_key($p2['name']), pos_key((string) $m[$hits[0]]['name'])))) $same++;
        if (count($hits) === 1 && !$same) { $lk($hits[0]); continue; }
        $max++; $id = 'M' . str_pad((string) $max, 3, '0', STR_PAD_LEFT);
        $on = !preg_match('/mùa trái cây|đặt app/iu', $p['name']);
        $nm = trim(preg_replace('/\s*\(\d+([.,]\d+)?K\)\s*$/u', '', $p['name']));
        $m[] = ['id' => $id, 'cat' => pos_cat_of($p), 'name' => $nm, 'price' => $p['price'], 'on' => $on, 'pcode' => $code, 'bar' => '', 'own' => $nm !== $p['name'] ? 1 : 0, 'add' => 'Theo Product OS · ' . pos_now()->format('d/m H:i')];
        $byKey[$k] = count($m) - 1; $have[$code] = 1; $r['added'][] = $p['name'];
    }
    // thành phần combo: gắn với món quầy theo tên nếu có
    foreach ($m as &$x) {
        $seed = POS_COMBO_SEED[$x['pcode'] ?? ''] ?? null; if (!$seed || !empty($x['parts'])) continue;
        $x['parts'] = array_map(function ($s) use ($m, $byKey) { $k = pos_key($s[0]); $hit = $byKey[$k] ?? null;
            if ($hit === null) foreach ($byKey as $kk => $i) if (str_starts_with($kk, $k)) { $hit = $i; break; }
            return ['n' => $s[0], 'q' => $s[1]] + ($hit !== null ? ['id' => $m[$hit]['id']] : []); }, $seed);
        $r['parts']++;
    }
    unset($x);
    jsave('pos_menu', $m);
    $log = jload('pos_menu_log', []); $log[] = ['at' => pos_now()->format('d/m/Y H:i'), 'by' => $by, 'sync' => ['linked' => $r['linked'], 'added' => count($r['added']), 'parts' => $r['parts']]]; jsave('pos_menu_log', array_slice($log, -200));
    return $r;
}

/** Bếp cần chuẩn bị theo đơn đặt trước của một ngày (vé web: cột Món đặt trước "Tên × số"), combo tách ra từng món. */
function pos_prep(array $walkins, array $groups): array
{
    $menu = pos_menu(); $byKey = []; foreach ($menu as $x) $byKey[pos_key((string) $x['name'])] = $x;
    foreach (pos_products() as $p) { $k = pos_key($p['name']); if (!isset($byKey[$k])) foreach ($menu as $x) if (($x['pcode'] ?? '') === $p['code']) { $byKey[$k] = $x; break; } }
    $tot = []; $list = []; $unknown = [];
    $add = function ($n, $q, $from) use (&$tot) { $t = &$tot[$n]; $t = $t ?? ['q' => 0, 'from' => []]; $t['q'] += $q; $t['from'][$from] = 1; };
    foreach ($walkins as $w) {
        $lines = [];
        foreach (preg_split('/[,;\n]+/u', (string) $w['items']) as $raw) {
            $raw = trim($raw); if ($raw === '') continue;
            $q = 1; $n = $raw; if (preg_match('/^(.*?)\s*[×xX]\s*(\d+(?:[.,]\d+)?)\s*$/u', $raw, $mm)) { $n = trim($mm[1]); $q = (float) str_replace(',', '.', $mm[2]); }
            $x = $byKey[pos_key($n)] ?? null; $lines[] = [$n, $q, $x ? ($x['parts'] ?? []) : null];
            if (!$x) { $unknown[$n] = 1; $add($n, $q, $w['code']); continue; }
            if (!empty($x['parts'])) foreach ($x['parts'] as $pt) $add($pt['n'], $pt['q'] * $q, $w['code']); else $add($x['name'], $q, $w['code']);
        }
        if ($lines) $list[] = ['code' => $w['code'], 'name' => $w['name'], 'n' => $w['n'], 'in' => $w['in'], 'lines' => $lines, 'paid' => $w['paid']];
    }
    uasort($tot, fn($a, $b) => $b['q'] <=> $a['q']);
    $out = []; foreach ($tot as $n => $t) $out[] = ['n' => $n, 'q' => $t['q'], 'orders' => count($t['from'])];
    return ['tot' => $out, 'list' => $list, 'unknown' => array_keys($unknown), 'groups' => array_values(array_filter(array_map(fn($g) => ['code' => $g['code'], 'name' => $g['name'], 'n' => $g['n'], 'pkg' => $g['pkg'], 'time' => $g['time']], $groups), fn($g) => $g['pkg'] !== ''))];
}

/** Nhân viên quầy thêm một sản phẩm mới vào danh sách (không sửa được món đã có). Trả về món vừa thêm. */
function pos_menu_add(array $it, string $by): array
{
    $name = mb_substr(trim((string) ($it['name'] ?? '')), 0, 80);
    $price = max(0, min(100000000, (int) preg_replace('/\D/', '', (string) ($it['price'] ?? '0'))));
    if ($name === '' || $price <= 0) throw new RuntimeException('Ghi tên và giá sản phẩm');
    $k = fn($t) => preg_replace('/[^a-z0-9]/', '', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', str_replace(['đ', 'Đ'], 'd', $t)) ?: $t));
    foreach (pos_menu() as $x) if ($k((string) $x['name']) === $k($name)) throw new RuntimeException('Đã có “' . $x['name'] . '” trong danh sách' . ($x['on'] ? '' : ' (đang tắt bán, nhờ chị bật ở Thực đơn)'));
    $cur = pos_menu_save([['id' => '', 'cat' => $it['cat'] ?? 'Khác', 'name' => $name, 'price' => $price, 'on' => 1]], $by);
    return pos_lock(function () use ($by) {
        $m = jload('pos_menu', []); $i = count($m) - 1; $m[$i]['add'] = $by . ' · ' . pos_now()->format('d/m H:i'); jsave('pos_menu', $m); return $m[$i];
    });
}

/** Khách ở quầy không đặt trước: tự tạo mã KL-ddmmyy-NNN và lưu thông tin khách (tên, bàn, SĐT). Khách có SĐT đã từng tới thì dùng lại mã cũ. */
function pos_cust_new(array $in, string $by): array
{
    $name = mb_substr(trim((string) ($in['name'] ?? '')), 0, 80); $table = mb_substr(trim((string) ($in['table'] ?? '')), 0, 30);
    $phone = preg_replace('/\D/', '', (string) ($in['phone'] ?? ''));
    if ($phone !== '' && strlen($phone) < 9) throw new RuntimeException('Số điện thoại chưa đủ');
    return pos_lock(function () use ($name, $table, $phone, $by) {
        $now = pos_now(); $day = $now->format('Y-m-d'); $cs = jload('pos_cust', []);
        if ($phone !== '' && !empty($cs[$phone]['code'])) {
            $c = $cs[$phone]; if ($name !== '' && $name !== $c['name']) { $c['name'] = $name; $cs[$phone] = $c; jsave('pos_cust', $cs); }
            return ['code' => $c['code'], 'name' => $c['name'], 'phone' => $phone, 'pts' => (int) $c['pts'], 'old' => 1];
        }
        $kl = jload('pos_kl', ['seq' => [], 'list' => []]);
        $n = (int) ($kl['seq'][$day] ?? 0) + 1; $kl['seq'] = [$day => $n];
        $code = 'KL-' . $now->format('dmy') . '-' . str_pad((string) $n, 3, '0', STR_PAD_LEFT);
        $kl['list'][$code] = ['name' => $name, 'table' => $table, 'phone' => $phone, 'at' => $now->format('d/m/Y H:i'), 'by' => $by];
        $kl['list'] = array_slice($kl['list'], -3000, null, true); jsave('pos_kl', $kl);
        $pts = 0;
        if ($phone !== '') {
            $c = $cs[$phone] ?? ['name' => $name, 'pts' => 0, 'spent' => 0, 'visits' => 0, 'first' => $day];
            $c['code'] = $code; if ($name !== '') $c['name'] = $name; $pts = (int) $c['pts']; $cs[$phone] = $c; jsave('pos_cust', $cs);
        }
        return ['code' => $code, 'name' => $name !== '' ? $name : ($table !== '' ? 'Khách ' . $table : 'Khách lẻ'), 'phone' => $phone, 'pts' => $pts];
    });
}

/** Đơn giao của tháng này và tháng trước (mới nhất trước). */
function pos_ship_list(): array
{
    $now = pos_now(); $prev = (clone $now)->modify('first day of last month'); $out = [];
    foreach ([pos_month_key($prev->format('Y-m-d')), pos_month_key($now->format('Y-m-d'))] as $k)
        foreach (jload($k, [])['bills'] ?? [] as $b) if (!empty($b['ship'])) $out[] = $b;
    usort($out, fn($a, $b) => strcmp($b['day'] . $b['at'] . $b['no'], $a['day'] . $a['at'] . $a['no']));
    return $out;
}
/** Đổi tình trạng đơn giao: lưu lịch sử ai đổi lúc nào. Không đụng tiền của hoá đơn. */
function pos_ship_set(array $in, string $by): array
{
    $no = (string) ($in['no'] ?? ''); $st = (string) ($in['st'] ?? ''); $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    if (!preg_match('/^HD-(\d{2})(\d{2})(\d{2})-\d{3}$/', $no, $m)) throw new RuntimeException('Số hoá đơn không đúng');
    if (!in_array($st, POS_SHIP_ST, true)) throw new RuntimeException('Tình trạng không đúng');
    if ($st === 'Giao không được' && mb_strlen($note) < 4) throw new RuntimeException('Ghi lý do giao không được');
    $day = '20' . $m[3] . '-' . $m[2] . '-' . $m[1];
    return pos_lock(function () use ($no, $st, $note, $by, $day) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => []]);
        foreach ($d['bills'] as &$b) if ($b['no'] === $no) {
            if (empty($b['ship'])) throw new RuntimeException('Hoá đơn này không phải đơn giao');
            $b['ship']['st'] = $st; $b['ship']['log'][] = ['st' => $st, 'at' => pos_now()->format('d/m H:i'), 'by' => $by] + ($note !== '' ? ['note' => $note] : []);
            jsave($k, $d); return $b;
        }
        throw new RuntimeException('Không thấy hoá đơn ' . $no);
    });
}

function pos_bills(string $day): array
{
    return array_values(array_filter(jload(pos_month_key($day), [])['bills'] ?? [], fn($b) => ($b['day'] ?? '') === $day));
}

function pos_closes(): array { return jload('pos_close', []); }
function pos_closed(string $day): bool { return !empty(pos_closes()[$day]['at']); }

/**
 * Lưu hoá đơn. Giá lấy theo thực đơn trên máy chủ (không tin giá máy quầy gửi), trừ dòng "Khác" gõ tay.
 * pay: TM (tiền mặt) | CK (chuyển khoản, QR) | HH (trả hai cách: cash = phần tiền mặt, còn lại chuyển khoản). Lưu tmA/ckA = tiền mỗi cách.
 * Bán khi mất mạng: máy quầy giữ hoá đơn, có mạng gửi lên kèm off = giờ bán thật (ms); máy chủ ghi đúng ngày giờ bán nếu trong 3 ngày qua.
 * Số hoá đơn HD-ddmmyy-001 theo ngày.
 */
function pos_bill_save(array $in, string $by): array
{
    $menu = []; foreach (pos_menu() as $x) $menu[$x['id']] = $x;
    $items = [];
    foreach (array_slice(is_array($in['items'] ?? null) ? $in['items'] : [], 0, 80) as $it) {
        $q = (float) str_replace(',', '.', (string) ($it['qty'] ?? 1));
        if ($q <= 0 || $q > 999) continue;
        $id = (string) ($it['id'] ?? '');
        $note = mb_substr(trim((string) ($it['note'] ?? '')), 0, 60);
        if (isset($menu[$id])) { $items[] = ['id' => $id, 'name' => $menu[$id]['name'], 'price' => (int) $menu[$id]['price'], 'qty' => $q] + ($note !== '' ? ['note' => $note] : []) + (!empty($menu[$id]['pcode']) ? ['pc' => $menu[$id]['pcode']] : []) + (!empty($menu[$id]['parts']) ? ['parts' => pos_parts_pc($menu[$id]['parts'], $menu)] : []); continue; }
        if ($id === 'X') {
            $n = mb_substr(trim((string) ($it['name'] ?? '')), 0, 80); $p = (int) preg_replace('/\D/', '', (string) ($it['price'] ?? '0'));
            if ($n !== '' && $p > 0 && $p <= 50000000) $items[] = ['id' => 'X', 'name' => $n, 'price' => $p, 'qty' => $q] + ($note !== '' ? ['note' => $note] : []);
        }
    }
    if (!$items) throw new RuntimeException('Chưa có món nào');
    $sub = (int) round(array_sum(array_map(fn($x) => $x['price'] * $x['qty'], $items)));
    $disc = max(0, min($sub, (int) preg_replace('/\D/', '', (string) ($in['disc'] ?? '0'))));
    $discWhy = mb_substr(trim((string) ($in['discWhy'] ?? '')), 0, 120);
    // Mã ưu đãi (Marketing OS): máy chủ tự tính mức giảm, thay cho giảm tay
    $promo = strtoupper(trim((string) ($in['promo'] ?? '')));
    if ($promo !== '') {
        $o = pos_offer($promo); if (!$o) throw new RuntimeException('Mã ưu đãi ' . $promo . ' không có hoặc đã hết hạn');
        $disc = min($sub, $o['pct'] ? (int) round($sub * $o['pct'] / 100) : $o['amt']); $discWhy = 'Mã ' . $o['code'] . ': ' . $o['name'];
    }
    $pre = max(0, min($sub - $disc, (int) preg_replace('/\D/', '', (string) ($in['prepaid'] ?? '0'))));
    // Điểm tích luỹ: khách dùng điểm để trừ tiền
    $cfg = pos_cfg(); $phone = preg_replace('/\D/', '', (string) ($in['cust']['phone'] ?? ''));
    if ($phone !== '' && strlen($phone) < 9) throw new RuntimeException('Số điện thoại khách chưa đúng');
    $ptsUse = $phone !== '' ? max(0, (int) ($in['ptsUse'] ?? 0)) : 0;
    $ptsV = min($sub - $disc - $pre, $ptsUse * $cfg['ptVal']);
    if ($ptsUse && $ptsV < $ptsUse * $cfg['ptVal']) $ptsUse = intdiv($ptsV, max(1, $cfg['ptVal'])); $ptsV = $ptsUse * $cfg['ptVal'];
    $total = $sub - $disc - $pre - $ptsV;
    $pay = in_array($in['pay'] ?? '', ['TM', 'CK', 'HH'], true) ? $in['pay'] : 'TM';
    // Cọc đồ thu chung trong đơn (chị duyệt 21/12): khách trả tiền hàng + cọc một lần; cọc KHÔNG vào doanh thu (total, tmA, ckA), chỉ lưu bill.coc và phiếu Cọc đồ
    $rent = pos_rent_in($in['rent'] ?? null, $phone !== '' ? $phone : '', (string) ($in['cust']['name'] ?? ''));
    $coc = $rent ? $rent['dep'] : 0;
    $tmA = $pay === 'CK' ? 0 : $total; $cocTm = $pay === 'CK' ? 0 : $coc;
    if ($pay === 'HH') {
        $cash = (int) preg_replace('/\D/', '', (string) ($in['cash'] ?? '0'));
        if ($cash <= 0 || $cash >= $total + $coc) throw new RuntimeException('Trả hai cách: phần tiền mặt phải lớn hơn 0 và nhỏ hơn ' . number_format($total + $coc, 0, ',', '.') . 'đ');
        $cocTm = min($coc, $cash); $tmA = $cash - $cocTm;   // tiền mặt trả cọc trước, phần còn lại là tiền hàng
    }
    if ($disc && $discWhy === '') throw new RuntimeException('Giảm giá phải ghi lý do');
    $now = pos_now(); $off = false;
    // hoá đơn bán lúc mất mạng: lấy giờ bán thật của máy quầy (không trước 3 ngày, không sau bây giờ)
    if (!empty($in['off']) && is_numeric($in['off'])) {
        $ts = (int) floor(((float) $in['off']) / 1000);
        if ($ts > $now->getTimestamp() - 3 * 86400 && $ts <= $now->getTimestamp() + 60) { $now = (new DateTimeImmutable('@' . min($ts, $now->getTimestamp())))->setTimezone($now->getTimezone()); $off = true; }
    }
    $day = $now->format('Y-m-d');
    if (pos_closed($day)) throw new RuntimeException($off ? 'Ngày ' . $now->format('d/m') . ' đã chốt quầy. Nhờ chị mở lại chốt ngày đó rồi gửi lại hoá đơn bán lúc mất mạng.' : 'Hôm nay đã chốt quầy. Nhờ chị mở lại chốt ngày rồi bán tiếp.');
    $cust = ['code' => mb_substr(preg_replace('/[^A-Za-z0-9-]/', '', (string) ($in['cust']['code'] ?? '')), 0, 30), 'name' => mb_substr(trim((string) ($in['cust']['name'] ?? '')), 0, 80)] + ($phone !== '' ? ['phone' => $phone] : []);
    // Đơn giao (ship): người nhận, SĐT, địa chỉ, hình thức giao, tình trạng
    $ship = null;
    if (is_array($in['ship'] ?? null) && !empty($in['ship']['on'])) {
        $sh = $in['ship']; $sp = preg_replace('/\D/', '', (string) ($sh['phone'] ?? ''));
        $via = in_array($sh['via'] ?? '', POS_SHIP_VIA, true) ? $sh['via'] : POS_SHIP_VIA[0];
        $addr = mb_substr(trim((string) ($sh['addr'] ?? '')), 0, 200);
        if (strlen($sp) < 9) throw new RuntimeException('Đơn giao: ghi số điện thoại người nhận');
        if ($addr === '' && $via !== 'Khách tự lấy') throw new RuntimeException('Đơn giao: ghi địa chỉ giao');
        $ship = ['name' => mb_substr(trim((string) ($sh['name'] ?? '')), 0, 80), 'phone' => $sp, 'addr' => $addr, 'via' => $via, 'note' => mb_substr(trim((string) ($sh['note'] ?? '')), 0, 200),
            'st' => POS_SHIP_ST[0], 'log' => [['st' => POS_SHIP_ST[0], 'at' => $now->format('d/m H:i'), 'by' => $by]]];
    }
    $sell = mb_substr(trim((string) ($in['sell'] ?? '')), 0, 60);
    $bill = ['day' => $day, 'at' => $now->format('H:i'), 'by' => $by] + ($sell !== '' ? ['sell' => $sell] : []) + ['items' => $items, 'sub' => $sub, 'disc' => $disc, 'discWhy' => $discWhy, 'promo' => $promo !== '' ? $promo : '',
        'ptsUse' => $ptsUse, 'ptsV' => $ptsV, 'ptsEarn' => $phone !== '' && $cfg['earn'] > 0 ? intdiv($total, $cfg['earn']) : 0,
        'pre' => $pre, 'total' => $total, 'pay' => $pay, 'tmA' => $tmA, 'ckA' => $total - $tmA,
        'got' => $pay === 'TM' ? max($total + $coc, (int) preg_replace('/\D/', '', (string) ($in['got'] ?? '0'))) : ($pay === 'HH' ? max($tmA + $cocTm, (int) preg_replace('/\D/', '', (string) ($in['got'] ?? '0'))) : $total + $coc),
        'cust' => $cust, 'table' => mb_substr(trim((string) ($in['table'] ?? '')), 0, 30), 'st' => 'ok', 'key' => mb_substr((string) ($in['key'] ?? ''), 0, 40), 'memo' => $pay === 'TM' ? '' : mb_substr(preg_replace('/[^A-Za-z0-9 ]/', '', (string) ($in['memo'] ?? '')), 0, 40)] + ($ship ? ['ship' => $ship] : []) + (pos_serve($in['serve'] ?? '') !== '' ? ['serve' => pos_serve($in['serve'] ?? '')] : []) + ($off ? ['off' => pos_now()->format('d/m H:i')] : []) + ($rent ? ['coc' => ['dep' => $coc, 'tm' => $cocTm]] : [])
        // 21/12 chị dặn: đơn có bé (có vé / không vé mặc bà ba phải cọc) để chuẩn bị cho bé
        + (($kids = pos_kids($in['kids'] ?? null)) ? ['kids' => $kids] : []);
    return pos_lock(function () use ($bill, $day, $rent, $now) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => [], 'seq' => []]);
        // bấm 2 lần (mạng chậm): cùng khoá máy quầy thì trả lại hoá đơn đã lưu
        if ($bill['key'] !== '') foreach ($d['bills'] as $b) if (($b['key'] ?? '') === $bill['key']) return $b;
        $n = (int) ($d['seq'][$day] ?? 0) + 1; $d['seq'][$day] = $n;
        $bill['no'] = 'HD-' . substr($day, 8, 2) . substr($day, 5, 2) . substr($day, 2, 2) . '-' . str_pad((string) $n, 3, '0', STR_PAD_LEFT);
        if (!empty($bill['cust']['phone'])) {
            // điểm: kiểm đủ điểm rồi trừ điểm dùng, cộng điểm mới
            $cs = jload('pos_cust', []); $ph = $bill['cust']['phone'];
            $c = $cs[$ph] ?? ['name' => $bill['cust']['name'], 'pts' => 0, 'spent' => 0, 'visits' => 0, 'first' => $day];
            if ($bill['ptsUse'] > $c['pts']) throw new RuntimeException('Khách chỉ còn ' . $c['pts'] . ' điểm');
            $c['pts'] += $bill['ptsEarn'] - $bill['ptsUse']; $c['spent'] += $bill['total']; $c['visits']++; $c['last'] = $day;
            if ($bill['cust']['name'] !== '') $c['name'] = $bill['cust']['name'];
            if (empty($c['code']) && $bill['cust']['code'] !== '') $c['code'] = $bill['cust']['code'];
            $cs[$ph] = $c; jsave('pos_cust', $cs); $bill['ptsAfter'] = $c['pts'];
        }
        if ($rent) { $r = pos_rent_add_nl($rent + ['pay' => $bill['coc']['tm'] >= $rent['dep'] ? 'TM' : ($bill['coc']['tm'] > 0 ? 'HH' : 'CK'), 'tm' => $bill['coc']['tm'], 'bill' => $bill['no']], $bill['by'], $now); $bill['coc']['id'] = $r['id']; }
        $d['bills'][] = $bill; jsave($k, $d);
        pos_stock_move(array_map(fn($x) => [$x['pc'] ?? '', $x['qty'], $x['parts'] ?? []], $bill['items']), -1, 'Bán ' . $bill['no'], $bill['by']);
        if ($bill['key'] !== '') { $o = jload('pos_open', []); if (isset($o[$bill['key']])) { unset($o[$bill['key']]); jsave('pos_open', $o); } }
        return $bill;
    });
}

/** Huỷ hoá đơn: không xoá, chỉ đánh dấu, ghi lý do, ai, lúc nào. Ngày đã chốt: chỉ chị. */
function pos_void(array $in, string $by, bool $chi): array
{
    $no = (string) ($in['no'] ?? ''); $why = mb_substr(trim((string) ($in['why'] ?? '')), 0, 200);
    if (!preg_match('/^HD-(\d{2})(\d{2})(\d{2})-\d{3}$/', $no, $m)) throw new RuntimeException('Số hoá đơn không đúng');
    if (mb_strlen($why) < 4) throw new RuntimeException('Ghi rõ lý do huỷ');
    $day = '20' . $m[3] . '-' . $m[2] . '-' . $m[1];
    if (pos_closed($day) && !$chi) throw new RuntimeException('Ngày này đã chốt quầy, chỉ chị huỷ được');
    return pos_lock(function () use ($no, $why, $by, $day) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => []]);
        foreach ($d['bills'] as &$b) if (($b['no'] ?? '') === $no) {
            if (($b['st'] ?? '') === 'void') throw new RuntimeException('Hoá đơn đã huỷ trước đó');
            $b['st'] = 'void'; $b['void'] = ['by' => $by, 'at' => pos_now()->format('d/m/Y H:i'), 'why' => $why];
            if (!empty($b['coc']['id'])) { $rd = jload('pos_rent', ['list' => []]); $ci = $b['coc']['id']; if (isset($rd['list'][$ci]) && empty($rd['list'][$ci]['back'])) { $rd['list'][$ci]['back'] = ['day' => pos_now()->format('Y-m-d'), 'at' => pos_now()->format('H:i'), 'by' => $by, 'amt' => (int) $rd['list'][$ci]['dep'], 'note' => 'Huỷ hoá đơn ' . $no]; jsave('pos_rent', $rd); } }
            $back = []; foreach (($b['ret'] ?? []) as $rr) foreach ($rr['items'] as $x) $back[$x['i']] = ($back[$x['i']] ?? 0) + $x['qty'];
            pos_stock_move(array_map(fn($i, $x) => [$x['pc'] ?? '', $x['qty'] - ($back[$i] ?? 0), $x['parts'] ?? []], array_keys($b['items']), $b['items']), 1, 'Huỷ ' . $no, $by);
            if (!empty($b['cust']['phone'])) {
                $cs = jload('pos_cust', []); $ph = $b['cust']['phone'];
                if (isset($cs[$ph])) { $cs[$ph]['pts'] += (int) ($b['ptsUse'] ?? 0) - (int) ($b['ptsEarn'] ?? 0); $cs[$ph]['spent'] -= (int) $b['total']; $cs[$ph]['visits'] = max(0, $cs[$ph]['visits'] - 1); jsave('pos_cust', $cs); }
            }
            jsave($k, $d); return $b;
        }
        throw new RuntimeException('Không tìm thấy hoá đơn ' . $no);
    });
}

function pos_sum(array $bills): array
{
    $s = ['n' => 0, 'tm' => 0, 'ck' => 0, 'total' => 0, 'void' => 0, 'voidV' => 0, 'disc' => 0];
    foreach ($bills as $b) {
        if (($b['st'] ?? '') === 'void') { $s['void']++; $s['voidV'] += (int) $b['total']; continue; }
        $s['n']++; $s['disc'] += (int) $b['disc'];
        [$tm, $ck] = pos_split($b); $s['tm'] += $tm; $s['ck'] += $ck; $s['total'] += $tm + $ck;
        foreach (($b['ret'] ?? []) as $r) $s['ret'] = ($s['ret'] ?? 0) + (int) $r['amt'];
    }
    $s['ret'] = $s['ret'] ?? 0;
    return $s;
}

/**
 * Tiền mặt và chuyển khoản còn lại của một hoá đơn (sau trả hàng): [tm, ck].
 * Hoá đơn cũ chỉ có pay TM/CK; hoá đơn mới có tmA/ckA (trả hai cách thì cả hai > 0). Trả hàng trừ vào cách hoàn tiền r.pay.
 */
function pos_split(array $b): array
{
    $t = (int) $b['total'];
    if (isset($b['tmA'])) { $tm = (int) $b['tmA']; $ck = (int) ($b['ckA'] ?? $t - $tm); }
    else { $tm = ($b['pay'] ?? '') === 'CK' ? 0 : $t; $ck = $t - $tm; }
    foreach (($b['ret'] ?? []) as $r) { if (($r['pay'] ?? '') === 'CK') $ck -= (int) $r['amt']; else $tm -= (int) $r['amt']; }
    return [$tm, $ck];
}

/** Cài đặt tích điểm (chị đặt): earn = bao nhiêu đồng được 1 điểm, ptVal = 1 điểm trừ bao nhiêu đồng. */
function pos_cfg(): array { return jload('pos_cfg', []) + ['earn' => 20000, 'ptVal' => 500, 'rentDep' => [], 'nvPct' => 1, 'nvGoal' => 40000000, 'nvPct2' => 2]; }

/** Người đứng quầy (chị dặn 22/12): gõ số điện thoại hoặc tên. Khớp tài khoản thì lấy đúng tên trong tài khoản để không tách làm hai người. */
function pos_seller(string $q): string
{
    $q = mb_substr(trim((string) preg_replace('/\s+/u', ' ', $q)), 0, 60);
    $ph = preg_replace('/[\s.\-]/', '', $q);
    if (preg_match('/^\+?\d+$/', $ph)) {
        $ph = preg_replace('/^\+?84/', '0', $ph);
        $u = users()[$ph] ?? null;
        if (!$u || empty($u['active'])) throw new RuntimeException('Chưa thấy số này trong danh sách nhân viên. Gõ họ tên giúp em.');
        return giver_name($u);
    }
    if (mb_strlen($q) < 2) throw new RuntimeException('Gõ họ tên hoặc số điện thoại người đứng quầy');
    foreach (users() as $u) if (!empty($u['active']) && mb_strtolower((string) $u['name']) === mb_strtolower($q)) return giver_name($u);
    return $q;
}

/** Tiền quầy tự bán trong một hoá đơn: bỏ đơn vé web khách đã đặt trước (dòng "Đơn vé web …"), bỏ hàng trả, chia đều phần giảm giá và điểm. Cọc đồ không nằm trong đây. */
function pos_own(array $b): int
{
    if (($b['st'] ?? '') === 'void') return 0;
    $back = []; foreach (($b['ret'] ?? []) as $r) foreach ($r['items'] as $x) $back[$x['i']] = ($back[$x['i']] ?? 0) + $x['qty'];
    $web = 0; $own = 0;
    foreach ($b['items'] as $i => $x) {
        $v = $x['price'] * max(0, $x['qty'] - ($back[$i] ?? 0));
        if (($x['id'] ?? '') === 'X' && str_starts_with((string) $x['name'], 'Đơn vé web ')) $web += $v; else $own += $v;
    }
    $sub = (int) ($b['sub'] ?? 0); $cut = (int) ($b['disc'] ?? 0) + (int) ($b['ptsV'] ?? 0);
    if ($sub > 0 && $cut > 0) { $own -= $own * $cut / $sub; $web -= $web * $cut / $sub; }
    // khách trả trước mà không có dòng vé web: phần đó cũng là khách đặt từ trước
    return (int) round(max(0, $own - max(0, (int) ($b['pre'] ?? 0) - $web)));
}

/** Ưu đãi đang chạy: tab Mã ưu đãi (Marketing OS) theo bản trên web của Phòng Marketing. */
function pos_offers(): array
{
    if (!function_exists('mk_load')) require_once __DIR__ . '/marketing.php';
    $mk = mk_load(); $rows = $mk['snap']['tabs']['Mã ưu đãi'] ?? [];
    foreach ($mk['queue'] as $it) if (($it['tab'] ?? '') === 'Mã ưu đãi') {
        $f = false; foreach ($rows as &$r) if (trim((string) ($r['Mã'] ?? '')) === $it['id']) { $r = $it['cols'] + $r; $f = true; } unset($r);
        if (!$f) $rows[] = ['Mã' => $it['id']] + $it['cols'];
    }
    $today = pos_now()->format('Y-m-d'); $iso = function ($v) { $v = trim((string) $v); if (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $v, $m)) return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]); return substr($v, 0, 10); };
    $out = [];
    foreach ($rows as $r) {
        $code = strtoupper(trim((string) ($r['Mã'] ?? ''))); if ($code === '') continue;
        // chỉ ưu đãi đã duyệt, đang chạy, dành cho khách lẻ, giảm bằng tiền hoặc %. Tặng suất, quà, ưu đãi đoàn trường làm ở báo giá Sale.
        if (preg_match('/ngưng|ngừng|hết|huỷ|hủy|nháp|dừng|tắt|chưa duyệt|chờ/iu', (string) ($r['Tình trạng'] ?? ''))) continue;
        if (preg_match('/đoàn|trường/iu', (string) ($r['Áp cho ai'] ?? ''))) continue;
        if (preg_match('/tặng|quà/iu', (string) ($r['Loại giảm'] ?? ''))) continue;
        $a = $iso($r['Từ ngày'] ?? ''); $z = $iso($r['Đến ngày'] ?? '');
        if (($a !== '' && $a > $today) || ($z !== '' && $z < $today)) continue;
        $lv = (string) ($r['Mức'] ?? ''); $kind = (string) ($r['Loại giảm'] ?? '');
        $pct = 0;
        if (preg_match('/%|phần trăm/iu', $lv . ' ' . $kind) && preg_match('/(\d+(?:[.,]\d+)?)/', $lv, $mm)) $pct = min(100, (float) str_replace(',', '.', $mm[1]));
        $amt = $pct ? 0 : (int) preg_replace('/\D/', '', $lv);
        if (!$pct && !$amt) continue;
        $out[$code] = ['code' => $code, 'name' => (string) ($r['Tên ưu đãi'] ?? ''), 'pct' => $pct, 'amt' => $amt, 'who' => (string) ($r['Áp cho ai'] ?? ''), 'to' => $z, 'note' => (string) ($r['Ghi chú'] ?? '')];
    }
    return $out;
}
function pos_offer(string $code): ?array { return pos_offers()[strtoupper($code)] ?? null; }

/** Tìm khách tích điểm theo số điện thoại (ít nhất 4 số cuối) hoặc tên. */
function pos_cust_find(string $q): array
{
    $q = trim($q); $d = preg_replace('/\D/', '', $q); $out = [];
    foreach (jload('pos_cust', []) as $ph => $c) {
        if (($d !== '' && strlen($d) >= 4 && str_contains((string) $ph, $d)) || ($d === '' && mb_strlen($q) >= 2 && mb_stripos((string) $c['name'], $q) !== false))
            $out[] = ['phone' => (string) $ph, 'code' => (string) ($c['code'] ?? ''), 'name' => $c['name'], 'pts' => $c['pts'], 'visits' => $c['visits'], 'spent' => $c['spent'], 'last' => $c['last'] ?? ''];
        if (count($out) >= 8) break;
    }
    return $out;
}

/** Báo cáo khoảng ngày: theo món, theo nhân viên, theo giờ, theo hình thức trả. */
function pos_report(string $from, string $to): array
{
    $items = []; $staff = []; $hours = []; $days = []; $tot = ['n' => 0, 'rev' => 0, 'tm' => 0, 'ck' => 0, 'disc' => 0, 'void' => 0, 'voidV' => 0, 'ret' => 0, 'pts' => 0];
    $seen = []; $cfg = pos_cfg(); $mon = [];
    for ($d = new DateTime($from); $d->format('Y-m-d') <= $to; $d->modify('+1 day')) {
        $k = pos_month_key($d->format('Y-m-d')); if (isset($seen[$k])) continue; $seen[$k] = 1;
        foreach (jload($k, [])['bills'] ?? [] as $b) {
            if (($b['day'] ?? '') < $from || ($b['day'] ?? '') > $to) continue;
            $who = (string) (($b['sell'] ?? '') !== '' ? $b['sell'] : ($b['by'] ?? '')); $s = &$staff[$who]; $s = ($s ?? []) + ['own' => 0, 'bonus' => 0, 'n' => 0, 'rev' => 0, 'void' => 0, 'voidV' => 0, 'disc' => 0, 'ret' => 0];
            if (($b['st'] ?? '') === 'void') { $s['void']++; $s['voidV'] += (int) $b['total']; $tot['void']++; $tot['voidV'] += (int) $b['total']; unset($s); continue; }
            $net = pos_net($b); $r = (int) $b['total'] - $net;
            $s['n']++; $s['rev'] += $net; $s['disc'] += (int) $b['disc']; $s['ret'] += $r; $o = pos_own($b); $s['own'] += $o; $ym = substr((string) $b['day'], 0, 7); $mon[$who][$ym] = ($mon[$who][$ym] ?? 0) + $o; unset($s);
            $tot['n']++; $tot['rev'] += $net; $tot['disc'] += (int) $b['disc']; $tot['ret'] += $r; $tot['pts'] += (int) ($b['ptsV'] ?? 0);
            [$tm, $ck] = pos_split($b); $tot['tm'] += $tm; $tot['ck'] += $ck;
            $h = substr((string) $b['at'], 0, 2); $hours[$h] = ($hours[$h] ?? 0) + $net; $days[$b['day']] = ($days[$b['day']] ?? 0) + $net;
            $back = []; foreach (($b['ret'] ?? []) as $rr) foreach ($rr['items'] as $x) $back[$x['i']] = ($back[$x['i']] ?? 0) + $x['qty'];
            foreach ($b['items'] as $i => $x) {
                $q = $x['qty'] - ($back[$i] ?? 0); if ($q <= 0) continue;
                $it = &$items[$x['name']]; $it = ($it ?? []) + ['q' => 0, 'v' => 0]; $it['q'] += $q; $it['v'] += (int) round($x['price'] * $q); unset($it);
            }
        }
    }
    // thưởng quầy: tính theo từng tháng, đạt mốc doanh số thì cả tháng lên mức cao
    foreach ($mon as $who => $ms) foreach ($ms as $v) $staff[$who]['bonus'] += (int) round($v * ($cfg['nvGoal'] > 0 && $v >= $cfg['nvGoal'] ? $cfg['nvPct2'] : $cfg['nvPct']) / 100);
    arsort($days); ksort($hours); uasort($items, fn($a, $b) => $b['v'] <=> $a['v']); uasort($staff, fn($a, $b) => $b['rev'] <=> $a['rev']);
    return ['from' => $from, 'to' => $to, 'tot' => $tot, 'items' => $items ?: new stdClass(), 'staff' => $staff ?: new stdClass(), 'hours' => $hours ?: new stdClass(), 'days' => $days ?: new stdClass()];
}

/** Tiền còn lại của hoá đơn sau khi trả hàng. */
function pos_net(array $b): int { return (int) $b['total'] - array_sum(array_map(fn($r) => (int) $r['amt'], $b['ret'] ?? [])); }

/**
 * Trả hàng (khách trả lại món sau khi đã thanh toán): không sửa hoá đơn gốc, thêm một lần trả kèm món, số tiền hoàn, lý do, ai làm.
 * Hoàn tiền mặt thì trừ tiền mặt của ngày bán; ngày đã chốt thì chỉ chị làm.
 */
function pos_return(array $in, string $by, bool $chi): array
{
    $no = (string) ($in['no'] ?? ''); $why = mb_substr(trim((string) ($in['why'] ?? '')), 0, 200);
    if (!preg_match('/^HD-(\d{2})(\d{2})(\d{2})-\d{3}$/', $no, $m)) throw new RuntimeException('Số hoá đơn không đúng');
    if (mb_strlen($why) < 4) throw new RuntimeException('Ghi rõ lý do trả hàng');
    $day = '20' . $m[3] . '-' . $m[2] . '-' . $m[1];
    if (pos_closed($day) && !$chi) throw new RuntimeException('Ngày này đã chốt quầy, chỉ chị làm trả hàng được');
    return pos_lock(function () use ($no, $why, $by, $day, $in) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => []]);
        foreach ($d['bills'] as &$b) if (($b['no'] ?? '') === $no) {
            if (($b['st'] ?? '') === 'void') throw new RuntimeException('Hoá đơn đã huỷ');
            $done = []; foreach (($b['ret'] ?? []) as $r) foreach ($r['items'] as $x) $done[$x['i']] = ($done[$x['i']] ?? 0) + $x['qty'];
            $items = []; $amt = 0;
            foreach ((array) ($in['items'] ?? []) as $x) {
                $i = (int) ($x['i'] ?? -1); $q = (float) ($x['qty'] ?? 0);
                if (!isset($b['items'][$i]) || $q <= 0) continue;
                $left = $b['items'][$i]['qty'] - ($done[$i] ?? 0);
                if ($q > $left) throw new RuntimeException($b['items'][$i]['name'] . ': chỉ còn ' . $left . ' để trả');
                $items[] = ['i' => $i, 'name' => $b['items'][$i]['name'], 'qty' => $q]; $amt += (int) round($b['items'][$i]['price'] * $q);
            }
            if (!$items) throw new RuntimeException('Chọn món khách trả');
            $amt = min($amt, pos_net($b));
            $rp = ($b['pay'] ?? 'TM') === 'HH' ? (($in['pay'] ?? '') === 'CK' ? 'CK' : 'TM') : ($b['pay'] ?? 'TM');
            if (($b['pay'] ?? '') === 'HH') { [$tm, $ck] = pos_split($b); $left = $rp === 'CK' ? $ck : $tm;
                if ($amt > $left) throw new RuntimeException('Khách trả ' . ($rp === 'CK' ? 'chuyển khoản' : 'tiền mặt') . ' chỉ còn ' . number_format($left, 0, ',', '.') . 'đ: chọn hoàn cách kia'); }
            $r = ['items' => $items, 'amt' => $amt, 'why' => $why, 'by' => $by, 'at' => pos_now()->format('d/m/Y H:i'), 'pay' => $rp];
            $b['ret'][] = $r; jsave($k, $d);
            pos_stock_move(array_map(fn($x) => [$b['items'][$x['i']]['pc'] ?? '', $x['qty'], $b['items'][$x['i']]['parts'] ?? []], $items), 1, 'Trả hàng ' . $no, $by);
            return $b;
        }
        throw new RuntimeException('Không tìm thấy hoá đơn ' . $no);
    });
}

/** Đơn đang phục vụ (chưa thu tiền) lưu trên máy chủ để máy quầy, điện thoại phục vụ cùng thấy bàn nào đang có khách. */
function pos_open_list(): array { return jload('pos_open', []); }
function pos_open_save(array $o, string $by): array
{
    $key = preg_replace('/[^a-z0-9]/', '', (string) ($o['key'] ?? ''));
    if ($key === '' || strlen($key) > 30) throw new RuntimeException('Mã đơn không đúng');
    $lines = [];
    foreach (array_slice((array) ($o['lines'] ?? []), 0, 80) as $l) {
        $q = (float) ($l['qty'] ?? 0); if ($q <= 0 || $q > 999) continue;
        $lines[] = ['id' => mb_substr((string) ($l['id'] ?? ''), 0, 10), 'qty' => $q, 'note' => mb_substr(trim((string) ($l['note'] ?? '')), 0, 60), 'sent' => (float) ($l['sent'] ?? 0),
            'name' => mb_substr((string) ($l['name'] ?? ''), 0, 80), 'price' => (int) ($l['price'] ?? 0)];
    }
    $row = ['key' => $key, 'label' => mb_substr(trim((string) ($o['label'] ?? '')), 0, 40), 'lines' => $lines, 'disc' => mb_substr((string) ($o['disc'] ?? ''), 0, 12),
        'discWhy' => mb_substr((string) ($o['discWhy'] ?? ''), 0, 120), 'pre' => mb_substr((string) ($o['pre'] ?? ''), 0, 12), 'cust' => is_array($o['cust'] ?? null) ? array_slice($o['cust'], 0, 8) : null,
        'ship' => is_array($o['ship'] ?? null) ? array_map(fn($v) => is_scalar($v) ? mb_substr((string) $v, 0, 200) : '', array_slice($o['ship'], 0, 8)) : null,
        'serve' => pos_serve($o['serve'] ?? ''), 'rent' => is_array($o['rent'] ?? null) ? $o['rent'] : null, 'rentNo' => !empty($o['rentNo']) ? 1 : 0, 'by' => $by, 'at' => pos_now()->format('H:i'), 'v' => (int) ($o['v'] ?? 0)];
    return pos_lock(function () use ($row, $key) {
        $all = pos_open_list();
        if (!$row['lines'] && !$row['cust']) unset($all[$key]); else $all[$key] = $row;
        jsave('pos_open', $all); return $all;
    });
}
function pos_open_drop(string $key): array
{
    return pos_lock(function () use ($key) { $all = pos_open_list(); unset($all[$key]); jsave('pos_open', $all); return $all; });
}

/** Hoá đơn web → dạng hoá đơn Kiot để Apps Script (kiotFile) ghi Kiot_HoaDon, cộng 13_ChotNgay, ghi nhật ký huỷ. */
function pos_as_kiot(array $b): array
{
    return ['code' => $b['no'], 'purchaseDate' => $b['day'] . 'T' . $b['at'] . ':00+07:00', 'statusValue' => ($b['st'] ?? '') === 'void' ? 'Đã huỷ · ' . ($b['void']['why'] ?? '') : 'Hoàn thành',
        'customerName' => $b['cust']['name'] ?? '', 'customerCode' => $b['cust']['code'] ?? '', 'tableName' => $b['table'] ?? '', 'soldByName' => ($b['sell'] ?? '') !== '' ? $b['sell'] : ($b['by'] ?? ''), 'branchName' => 'Quầy noibo',
        'total' => pos_net($b), 'discount' => (int) $b['disc'] + (int) $b['pre'] + (int) ($b['ptsV'] ?? 0), 'totalPayment' => pos_net($b),
        'payments' => (function () use ($b) { [$tm, $ck] = pos_split($b); $p = [];
            if ($tm) $p[] = ['method' => 'Cash', 'amount' => $tm]; if ($ck) $p[] = ['method' => 'Transfer', 'amount' => $ck];
            return $p ?: [['method' => ($b['pay'] ?? '') === 'CK' ? 'Transfer' : 'Cash', 'amount' => 0]]; })(),
        'invoiceDetails' => array_merge(array_map(fn($x) => ['productCode' => $x['id'], 'productName' => $x['name'] . (!empty($x['note']) ? ' (' . $x['note'] . ')' : ''), 'quantity' => $x['qty'], 'price' => $x['price'], 'discount' => 0], $b['items']),
            empty($b['ret']) ? [] : [['productCode' => 'TRA', 'productName' => 'Trả hàng: ' . implode('; ', array_map(fn($r) => $r['why'], $b['ret'])), 'quantity' => 1, 'price' => -array_sum(array_column($b['ret'], 'amt')), 'discount' => 0]])];
}

/**
 * Chốt ngày: lưu tiền đầu ngày, tiền đếm; đưa vào hàng chờ: hoá đơn → Kiot_HoaDon, tiền đếm → 13_ChotNgay,
 * một dòng tổng thu tiền mặt + một dòng tổng chuyển khoản → Nhập nhanh (Tài chính đối soát rồi ghi sổ 06).
 */
function pos_close(array $in, string $by): array
{
    $day = (string) ($in['day'] ?? pos_now()->format('Y-m-d'));
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) throw new RuntimeException('Ngày không đúng');
    if (pos_closed($day)) throw new RuntimeException('Ngày này đã chốt rồi');
    $count = (int) preg_replace('/\D/', '', (string) ($in['count'] ?? ''));
    if (trim((string) ($in['count'] ?? '')) === '') throw new RuntimeException('Ghi số tiền mặt đếm được trong két');
    $start = (int) preg_replace('/\D/', '', (string) ($in['start'] ?? '0'));
    $bills = pos_bills($day); $s = pos_sum($bills);
    // Tiền cọc đồ (bà ba, võng…) khách đưa tiền mặt còn nằm trong két: không phải doanh thu, không vào thu chi, chỉ trừ ra khi đếm két
    $coc = pos_rent_cash($day);
    $diff = $count - $start - $s['tm'] - $coc;
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    if ($diff !== 0 && $note === '') throw new RuntimeException('Quầy lệch ' . number_format($diff, 0, ',', '.') . 'đ: ghi lý do lệch');
    // Lần chốt trước (đã mở lại) đã ghi bao nhiêu vào Nhập nhanh: chốt lại chỉ ghi phần chênh, không ghi trùng doanh thu.
    $prevC = pos_closes()[$day] ?? [];
    $sent = $prevC['sent'] ?? ['TM' => 0, 'CK' => 0];
    if (!isset($prevC['sent'])) foreach ($prevC['old'] ?? [] as $o) { $sent['TM'] = (int) ($o['tm'] ?? 0); $sent['CK'] = (int) ($o['ck'] ?? 0); }
    $round = count($prevC['old'] ?? []);
    $rec = ['at' => pos_now()->format('d/m/Y H:i'), 'by' => $by, 'start' => $start, 'count' => $count, 'tm' => $s['tm'], 'ck' => $s['ck'], 'n' => $s['n'], 'void' => $s['void'], 'diff' => $diff, 'note' => $note, 'coc' => $coc,
        'sent' => ['TM' => $s['tm'], 'CK' => $s['ck']]];
    pos_lock(function () use ($day, $rec) { $c = pos_closes(); $old = $c[$day]['old'] ?? null; $c[$day] = $rec; if ($old) $c[$day]['old'] = $old; jsave('pos_close', $c); });
    $dmy = substr($day, 8, 2) . '/' . substr($day, 5, 2) . '/' . substr($day, 0, 4);
    if (function_exists('ob_on') && ob_on('taichinh')) {
        if ($bills) ob_push('taichinh', ['action' => 'kiotFile', 'invoices' => array_map('pos_as_kiot', $bills), 'days' => [$day], 'full' => true, 'by' => $by], [], $by);
        ob_push('taichinh', ['action' => 'kiotCount', 'day' => $day, 'amount' => $count, 'start' => $start, 'by' => $by, 'note' => ($diff ? 'Lệch ' . $diff . ': ' : '') . $note], [], $by);
    }
    if (function_exists('ob_on') && ob_on('thuchi')) {
        foreach ([['TM', $s['tm'], 'Tiền mặt'], ['CK', $s['ck'], 'Chuyển khoản']] as [$k, $v, $l]) {
            $v -= (int) ($sent[$k] ?? 0);   // chốt lại sau khi mở: chỉ phần chênh
            if ($v == 0) continue;
            $type = $v > 0 ? 'Thu' : 'Chi'; $v = abs($v);
            // Mã đúng dạng NN-yymmdd-nnnnnn để Apps Script nhận mã web, chặn ghi 2 lần (mã "-QTM" cũ bị Apps Script cấp mã mới mỗi lần gửi).
            $code = 'NN-' . substr($day, 2, 2) . substr($day, 5, 2) . substr($day, 8, 2) . '-99' . sprintf('%03d', $round) . ($k === 'TM' ? '1' : '2');
            $txt = ($round ? 'Điều chỉnh (mở lại chốt lần ' . $round . ') ' : '') . 'Doanh thu quầy ngày ' . $dmy . ' · ' . $l . ' · ' . $s['n'] . ' hoá đơn' . ($s['void'] ? ' · ' . $s['void'] . ' huỷ' : '') . ($type === 'Chi' ? ' · giảm so với lần chốt trước' : '');
            $args = ['action' => 'quickEntry', 'code' => $code, 'type' => $type, 'amount' => (string) $v, 'content' => $txt, 'project' => '', 'cat' => 'Doanh thu khách lẻ',
                'method' => $k === 'TM' ? 'Tiền mặt quầy' : 'Chuyển khoản quầy', 'date' => $dmy, 'by' => $by, 'raw' => $txt];
            ob_push('thuchi', $args, [['op' => 'add', 'list' => 'quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => ['Thời điểm nhập' => $rec['at'], 'Ngày giao dịch' => $dmy, 'Thu / Chi' => $type,
                'Số tiền' => (string) $v, 'Nội dung' => $txt, 'Mã dự án' => '', 'Danh mục' => 'Doanh thu khách lẻ', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát']],
                ['op' => 'add', 'list' => 'fin.quick', 'key' => 'Mã nhập', 'id' => $code, 'row' => ['Thời điểm nhập' => $rec['at'], 'Ngày giao dịch' => $dmy, 'Thu / Chi' => $type,
                'Số tiền' => (string) $v, 'Nội dung' => $txt, 'Mã dự án' => '', 'Danh mục' => 'Doanh thu khách lẻ', 'Người nhập' => $by, 'Trạng thái' => 'Chờ đối soát']]], $by);
        }
    }
    return $rec + ['day' => $day];
}

/** Chị mở lại ngày đã chốt (bán sót, chốt nhầm). Giữ lịch sử lần chốt cũ. */
function pos_reopen(string $day, string $by): array
{
    return pos_lock(function () use ($day, $by) {
        $c = pos_closes(); if (empty($c[$day])) throw new RuntimeException('Ngày này chưa chốt');
        $c[$day]['old'][] = array_diff_key($c[$day], ['old' => 1]); $c[$day]['at'] = ''; $c[$day]['reopen'] = $by . ' · ' . pos_now()->format('d/m/Y H:i');
        jsave('pos_close', $c); return $c[$day];
    });
}

/** Cho Phòng Tài chính: hoá đơn 40 ngày gần nhất và các lần chốt. */
function pos_recent(int $days = 40): array
{
    $now = pos_now(); $out = []; $seen = [];
    for ($i = 0; $i <= $days; $i += 28) {
        $d = (clone $now)->modify("-$i days")->format('Y-m-d'); $k = pos_month_key($d);
        if (isset($seen[$k])) continue; $seen[$k] = 1;
        foreach (jload($k, [])['bills'] ?? [] as $b) $out[] = $b;
    }
    $k = pos_month_key((clone $now)->modify("-$days days")->format('Y-m-d'));
    if (!isset($seen[$k])) foreach (jload($k, [])['bills'] ?? [] as $b) $out[] = $b;
    $from = (clone $now)->modify("-$days days")->format('Y-m-d');
    $out = array_values(array_filter($out, fn($b) => ($b['day'] ?? '') >= $from));
    return ['bills' => $out, 'close' => pos_closes() ?: new stdClass()];
}

/* ---------- Kho nguyên liệu: tự trừ theo công thức món (Product OS · 22_DB_BOM) ----------
 * data/pos_bom.json: công thức + nguyên vật liệu lấy từ Product OS (Apps Script ?what=bom), lấy lại khi bấm hoặc quá 12 tiếng.
 * data/pos_stock.json: qty (tồn theo đơn vị gốc), min (mức báo sắp hết), log (nhập, bán, huỷ, kiểm, xuất huỷ; giữ 4000 dòng). Tồn âm vẫn cho bán, hiện đỏ.
 */
function pos_vn_num($v): float
{
    $t = trim((string) $v); if ($t === '') return 0.0;
    $t = str_replace('.', '', $t); $t = str_replace(',', '.', $t); $t = rtrim($t, '.');
    return is_numeric($t) ? (float) $t : 0.0;
}
function pos_bom(bool $force = false): array
{
    $c = jload('pos_bom', []);
    if (!$force && !empty($c['at']) && time() - $c['at'] < 43200) return $c;
    if (!cfg('api_url')) return $c + ['bom' => [], 'mats' => [], 'at' => 0];
    try {
        $r = api_call('GET', ['what' => 'bom'])['bom'] ?? null;
        if (!is_array($r) || !empty($r['err'])) throw new RuntimeException((string) ($r['err'] ?? 'Không đọc được công thức'));
    } catch (Throwable $e) { if ($c) return $c + ['err' => $e->getMessage()]; throw new RuntimeException('Chưa đọc được công thức Product OS: ' . $e->getMessage()); }
    $mats = [];
    foreach ($r['mats'] ?? [] as $m) $mats[$m['Material_ID']] = ['name' => (string) $m['Material_Name'], 'cat' => (string) ($m['Category'] ?? ''), 'u' => (string) ($m['Base_UOM'] ?? ''),
        'pu' => (string) ($m['Purchase_UOM'] ?? ''), 'per' => pos_vn_num($m['Base_Units_Per_Purchase'] ?? '') ?: 1, 'cost' => pos_vn_num($m['Planned_Cost_Per_Base_Unit'] ?? '')];
    // mỗi món lấy phiên bản công thức mới nhất
    $ver = [];
    foreach ($r['bom'] ?? [] as $l) { $p = (string) $l['Product_ID']; $v = (string) ($l['Version'] ?? ''); if (!isset($ver[$p]) || strcmp($v, $ver[$p]) > 0) $ver[$p] = $v; }
    $bom = []; $pn = [];
    foreach ($r['bom'] ?? [] as $l) {
        $p = (string) $l['Product_ID']; if ((string) ($l['Version'] ?? '') !== $ver[$p]) continue;
        $y = pos_vn_num($l['Yield_Qty'] ?? '') ?: 1; $q = pos_vn_num($l['Qty_Before_Loss'] ?? '') ?: pos_vn_num($l['Qty_Per_Yield'] ?? '');
        if ($q <= 0) continue;
        $mid = (string) $l['Material_ID'];
        if (!isset($mats[$mid])) $mats[$mid] = ['name' => (string) $l['Material_Name'], 'cat' => '', 'u' => (string) ($l['UOM'] ?? ''), 'pu' => '', 'per' => 1, 'cost' => 0];
        $per = mb_strtolower(trim((string) ($l['Per'] ?? '')));
        $bom[$p][] = ['m' => $mid, 'q' => $q / $y, 'u' => (string) ($l['UOM'] ?? '')] + ($per === 'nhóm' ? ['per' => 'nhom'] : ($per === 'đoàn' ? ['per' => 'doan'] : []));
        if (($l['Product_Name'] ?? '') !== '') $pn[$p] = (string) $l['Product_Name'];
    }
    $c = ['at' => time(), 'bom' => $bom ?: new stdClass(), 'mats' => $mats ?: new stdClass(), 'pn' => $pn ?: new stdClass()];
    jsave('pos_bom', $c);
    return json_decode(json_encode($c), true);
}
function pos_stock(): array { return jload('pos_stock', []) + ['qty' => [], 'min' => [], 'log' => []]; }
/** Số thứ tự phiếu kho (tăng dần, để gửi Supply OS theo thứ tự). Sổ cũ chưa có số thì đánh số lần lượt trước. */
function pos_log_id(array &$s): int
{
    if (!isset($s['n'])) { $n = 0; foreach ($s['log'] as $i => $l) $s['log'][$i]['id'] = ++$n; $s['n'] = $n; }
    return ++$s['n'];
}
/** Cộng/trừ kho theo danh sách [mã Product OS, số phần]. sign -1 bán, +1 huỷ/trả. Không có công thức thì bỏ qua. */
function pos_stock_move(array $lines, int $sign, string $ref, string $by): void
{
    $bom = jload('pos_bom', [])['bom'] ?? [];
    foreach (pos_drink_links() as $pc => [$id, $n]) $bom[$pc] = [['m' => $id, 'q' => $n]];
    // combo chưa có công thức riêng: trừ theo từng món thành phần (parts: [{n, q, pc}])
    $flat = []; foreach ($lines as $ln) { [$pc, $q] = $ln; $parts = $ln[2] ?? [];
        if (($pc === '' || empty($bom[$pc])) && $parts) { foreach ($parts as $pt) if (!empty($pt['pc'])) $flat[] = [$pt['pc'], $q * (float) ($pt['q'] ?? 1)]; } else $flat[] = [$pc, $q]; }
    $d = []; foreach ($flat as [$pc, $q]) { if ($pc === '' || $q <= 0 || empty($bom[$pc])) continue; foreach ($bom[$pc] as $l) $d[$l['m']] = ($d[$l['m']] ?? 0) + $l['q'] * $q; }
    // Nguyên vật liệu không trừ lẻ theo bán. Huỷ hoá đơn cũ (lúc còn trừ lẻ) thì trả lại đúng thứ đã trừ.
    $was = []; if ($sign > 0 && preg_match('/\S+$/', $ref, $g)) foreach (pos_stock()['log'] as $l) if (($l['k'] ?? '') === 'ban' && ($l['ref'] ?? '') === 'Bán ' . $g[0]) $was += (array) $l['d'];
    $items = pos_items(); $d = array_filter($d, fn($m) => isset($was[$m]) || ($sign < 0 || !$was) && isset($items[$m]) && kho_ban_tru($items[$m]), ARRAY_FILTER_USE_KEY);
    if (!$d) return;
    $s = pos_stock(); $at = pos_now()->format('d/m/Y H:i');
    foreach ($d as $m => $q) { $s['qty'][$m] = round(($s['qty'][$m] ?? 0) + $sign * $q, 3); }
    $s['log'][] = ['id' => pos_log_id($s), 'at' => $at, 'by' => $by, 'k' => $sign < 0 ? 'ban' : 'hoan', 'ref' => $ref, 'd' => array_map(fn($q) => round($sign * $q, 3), $d)];
    $s['log'] = array_slice($s['log'], -4000);
    jsave('pos_stock', $s);
}
/** Nhóm hàng trong kho (chị dặn 18/12: tách rõ nguyên vật liệu với hàng hoá). */
const KHO_TYPES = ['nvl' => 'Nguyên vật liệu', 'hh' => 'Hàng hoá'];
const KHO_CATS = ['Vật tư workshop', 'Nước uống', 'Bánh kẹo', 'NVL món ăn', 'Bao bì', 'Kẹo bông gòn', 'Pha chế', 'Dụng cụ, vật dụng', 'Decor', 'Máy móc', 'Quần áo', 'Khác'];

/** Danh mục kho = nguyên vật liệu Product OS + hàng Vận hành tự thêm (data/kho_items.json). Mỗi mã: name, type, cat, u, price, src. */
function pos_items(): array
{
    $k = jload('kho_items', []); $over = $k['over'] ?? [];
    $o = [];
    try { $mats = pos_bom()['mats'] ?? []; } catch (Throwable $e) { $mats = jload('pos_bom', [])['mats'] ?? []; }
    foreach ($mats as $id => $m) {
        if (kho_skip((string) $id, $m)) continue; // không phải hàng tồn (chị duyệt 23/12)
        $v = $over[$id] ?? [];
        // Dòng chi phí (nhân sự, phí đối tác, thuê…) của công thức Product OS không phải hàng trong kho (chạy thử 19/12)
        if (!isset($v['cat']) && (preg_match('/chi phí|phí đối tác|nhân sự|nhân công|thuê|dịch vụ|vận chuyển|khấu hao/iu', (string) ($m['cat'] ?? '')) || preg_match('/^(chi phí|phí )/iu', (string) ($m['name'] ?? '')))) continue;
        $o[$id] = ['name' => (string) $m['name'], 'type' => $v['type'] ?? 'nvl', 'cat' => $v['cat'] ?? ((string) ($m['cat'] ?? '') ?: 'NVL món ăn'), 'u' => (string) ($m['u'] ?? ''),
            'price' => (float) ($v['price'] ?? ($m['cost'] ?? 0)), 'sup' => (string) ($v['sup'] ?? ''), 'src' => 'pos'];
    }
    foreach (KHO_THEM as $id => $n) $o[$id] = ['name' => $n, 'type' => $over[$id]['type'] ?? 'nvl', 'cat' => $over[$id]['cat'] ?? 'Bao bì', 'u' => 'kg', 'price' => (float) ($over[$id]['price'] ?? 0), 'sup' => (string) ($over[$id]['sup'] ?? ''), 'src' => 'pos'];
    foreach ($k['items'] ?? [] as $id => $m) $o[$id] = $m + ['src' => 'vh', 'price' => 0, 'sup' => ''];
    foreach (array_keys($k['hide'] ?? []) as $id) unset($o[$id]);
    // 23/12: nước đóng chai, lon có bán ở quầy mà kho chưa có mã thì tự có mặt trong kho (mã = mã món), để đếm được
    foreach (pos_drink_menu() as $pc => $name) if (!isset($o[$pc]) && !isset($k['hide'][$pc]) && !pos_drink_item($name, $o))
        $o[$pc] = ['name' => $name, 'type' => 'hh', 'cat' => 'Nước uống', 'u' => 'Chai/lon', 'price' => 0, 'sup' => '', 'src' => 'menu'];
    foreach ($o as $id => $m) { [$su, $f] = kho_unit((string) $m['u']); $o[$id] += ['khu' => kho_khu((string) $id, $m), 'su' => $su, 'f' => $f]; }
    return $o;
}
/* ---------- Nước đóng chai, lon: nối món ở quầy với mã hàng trong kho (23/12: bán Coca mà kho Coca không trừ vì hai mã khác nhau) ---------- */
/** Tên món ở quầy khác tên hàng trong kho. */
const POS_DRINK_ALIAS = ['redbull' => 'bohuc', 'oolong' => 'olong', 'revivetrang' => 'revive', 'revivechanhmuoi' => 'revivevang', 'stingdo' => 'sting', 'nuocsuoi' => 'nuocsuoi500ml'];
/** Món nước bán nguyên chai, lon trong thực đơn: [mã Product OS => tên]. Nước pha tại quầy và bán theo thùng không tính. */
function pos_drink_menu(): array
{
    $o = [];
    foreach (jload('pos_menu', []) ?: [] as $x) {
        $n = (string) ($x['name'] ?? '');
        if (($x['cat'] ?? '') !== 'Nước uống' || empty($x['on']) || empty($x['pcode'])) continue;
        if (preg_match('/thùng|cà phê|bạc xỉu|^trà |nước sâm|nước chanh|soda|đá me|sinh tố|nước ép|cacao|matcha/iu', $n)) continue;
        $o[$x['pcode']] = trim(preg_replace('/\s*\([^)]*\)/u', '', $n));
    }
    return $o;
}
/** Mã hàng nhóm Nước uống trong kho ứng với tên món, '' nếu chưa có. */
function pos_drink_item(string $name, array $items): string
{
    $k = pos_key($name); $want = [$k, POS_DRINK_ALIAS[$k] ?? $k];
    foreach ($items as $id => $m) if (($m['cat'] ?? '') === 'Nước uống' && in_array(pos_key((string) $m['name']), $want, true)) return (string) $id;
    return '';
}
/** Bán món nào thì trừ mã kho nào: [mã Product OS => [mã kho, số chai/lon]]. */
function pos_drink_links(): array
{
    $items = pos_items(); $o = [];
    foreach (pos_drink_menu() as $pc => $name) { $id = pos_drink_item($name, $items) ?: (isset($items[$pc]) ? $pc : ''); if ($id !== '') $o[$pc] = [$id, 1]; }
    foreach (jload('pos_menu', []) ?: [] as $x) // bia bán nguyên thùng: trừ đúng số lon
        if (!empty($x['pcode']) && preg_match('/^(.*?)\s*thùng\s*(\d+)/iu', (string) $x['name'], $g)) foreach (pos_drink_menu() as $pc => $name)
            if (isset($o[$pc]) && str_starts_with(pos_key($name), pos_key($g[1]))) { $o[$x['pcode']] = [$o[$pc][0], (int) $g[2]]; break; }
    return $o;
}

/* ---------- Kiểm quầy đầu ngày. Chị dặn 23/12: bạn đứng quầy chỉ kiểm nước uống và bánh kẹo tuổi thơ; người pha chế đếm ly, cân nguyên liệu;
   nguyên liệu bếp, bao bì, vật tư workshop là việc của Quản lý vận hành (Duy), Duy giao người khác đếm được: trang kiemkho.php. Món đặt ngoài không kiểm. ---------- */
/** Quầy kiểm hai phần: quay (nước uống, bánh kẹo), pha (pha chế). Các khu còn lại kiểm bằng phiếu ở kiemkho.php. */
const POS_KIEM_QUAY = ['nuoc' => 'quay', 'keo' => 'quay', 'pha' => 'pha'];
function pos_kiem_items(): array
{
    $out = [];
    foreach (pos_items() as $id => $m) {
        $p = POS_KIEM_QUAY[$m['khu']] ?? ''; if ($p === '') continue;
        $g = $p === 'quay' ? KHO_KHU[$m['khu']][0] : (preg_match('/^ly\s?\d/iu', (string) $m['name']) ? 'Ly' : 'Nguyên liệu pha nước');
        $out[] = ['m' => (string) $id, 'name' => $m['name'], 'cat' => $g, 'u' => trim(preg_replace('/\s*\(giả định\)/u', '', (string) $m['u'])), 'p' => $p];
    }
    $ord = ['Nước uống', 'Bánh kẹo tuổi thơ', 'Ly']; $n = fn($x) => ($i = array_search($x['cat'], $ord, true)) === false ? 9 : $i;
    usort($out, fn($a, $b) => [$n($a), pos_key($a['name'])] <=> [$n($b), pos_key($b['name'])]);
    return $out;
}
function pos_kiem_today(): ?array { return jload('pos_kiem', [])[pos_now()->format('Y-m-d')] ?? null; }
/** Các phần khác (pha chế, bếp, bao bì) hôm nay đã kiểm chưa. */
function pos_kiem_parts_today(): array { return jload('pos_kiem_phan', [])[pos_now()->format('Y-m-d')] ?? []; }
/** Lưu lần kiểm: ghi phiếu kiểm kho (PK-, về Supply OS) và tóm tắt trong ngày (lệch, sắp hết). */
function pos_kiem_save(array $in, string $by): array
{
    $part = isset(KHO_KHU[$in['part'] ?? '']) ? $in['part'] : 'quay';
    $lines = []; foreach (array_slice((array) ($in['lines'] ?? []), 0, 300) as $l) if (isset($l['m'], $l['qty']) && $l['qty'] !== '' && is_numeric(str_replace(',', '.', (string) $l['qty']))) $lines[] = ['m' => (string) $l['m'], 'qty' => str_replace(',', '.', (string) $l['qty'])];
    if (!$lines) throw new RuntimeException('Chưa đếm món nào');
    $now = pos_now(); $note = trim(($part === 'quay' ? 'Kiểm quầy đầu ngày ' : 'Kiểm ' . mb_strtolower(KHO_KHU[$part][0]) . ' ') . $now->format('d/m') . '. ' . mb_substr(trim((string) ($in['note'] ?? '')), 0, 150));
    $st0 = pos_stock(); $mats = pos_items();
    pos_stock_act('check', ['lines' => $lines, 'note' => $note], (($in['src'] ?? '') === 'vh' ? 'Vận hành · ' : 'Quầy · ') . $by, ($in['src'] ?? '') === 'vh' ? 'vh' : 'quay');
    $st = pos_stock(); $lech = []; $low = [];
    foreach ($lines as $l) { $m = $l['m']; $was = (float) ($st0['qty'][$m] ?? 0); $q = (float) $l['qty']; $nm = $mats[$m]['name'] ?? $m;
        if (abs($q - $was) > 0.001) $lech[] = ['n' => $nm, 'was' => $was, 'q' => $q, 'u' => $mats[$m]['u'] ?? ''];
        if (($st['min'][$m] ?? 0) > 0 && $q <= $st['min'][$m]) $low[] = ['n' => $nm, 'q' => $q, 'min' => $st['min'][$m], 'u' => $mats[$m]['u'] ?? '']; }
    $row = ['at' => $now->format('H:i'), 'by' => $by, 'code' => $st['last'] ?? '', 'n' => count($lines), 'lech' => $lech, 'low' => $low, 'note' => mb_substr(trim((string) ($in['note'] ?? '')), 0, 150)];
    pos_lock(function () use ($row, $now, $part) {
        $f = $part === 'quay' ? 'pos_kiem' : 'pos_kiem_phan'; $d = $now->format('Y-m-d'); $k = jload($f, []);
        if ($part === 'quay') $k[$d] = $row; else $k[$d][$part] = $row;
        jsave($f, array_slice($k, -120, null, true));
    });
    return $row;
}

/** 19/12 chị dặn: kho có nút xoá. Xoá = ẩn mã khỏi kho và quầy (lịch sử phiếu cũ vẫn giữ). */
function pos_item_del(string $id, string $by): void
{
    if (!isset(pos_items()[$id])) throw new RuntimeException('Không thấy mã hàng');
    pos_lock(function () use ($id, $by) {
        $k = jload('kho_items', []);
        $k['hide'][$id] = ['by' => $by, 'at' => pos_now()->format('d/m/Y H:i')];
        jsave('kho_items', $k);
    });
}

/** Thêm hàng mới hoặc sửa nhóm, giá, nhà cung cấp. Đổi giá thì ghi báo chị. Trả về [mã, báo giá đổi hoặc null]. */
function pos_item_save(array $in, string $by): array
{
    $name = mb_substr(trim((string) ($in['name'] ?? '')), 0, 120);
    $type = isset(KHO_TYPES[$in['type'] ?? '']) ? $in['type'] : 'nvl';
    $cat = in_array($in['cat'] ?? '', KHO_CATS, true) ? $in['cat'] : 'Khác';
    $u = mb_substr(trim((string) ($in['u'] ?? '')), 0, 20);
    $price = max(0, (float) str_replace(',', '.', (string) ($in['price'] ?? 0)));
    $sup = mb_substr(trim((string) ($in['sup'] ?? '')), 0, 80);
    $id = (string) ($in['id'] ?? '');
    $sizes = $cat === 'Quần áo' ? array_values(array_unique(array_filter(array_map(fn($z) => mb_substr(trim($z), 0, 12), preg_split('/[,;\/]+/', (string) ($in['size'] ?? '')))))) : [];
    $all = pos_items();
    return pos_lock(function () use ($id, $name, $type, $cat, $u, $price, $sup, $by, $all, $sizes) {
        $k = jload('kho_items', []); $k['items'] = $k['items'] ?? []; $k['over'] = $k['over'] ?? [];
        $at = pos_now()->format('d/m/Y H:i'); $alert = null;
        if ($id === '') {
            if (mb_strlen($name) < 2) throw new RuntimeException('Ghi tên hàng');
            foreach ($all as $x) if (mb_strtolower($x['name']) === mb_strtolower($name)) throw new RuntimeException('Đã có hàng tên này trong kho');
            if ($u === '') throw new RuntimeException('Ghi đơn vị tính (kg, chai, gói…)');
            // Mã theo kho: DC0001 decor, MM0001 máy móc, QA0001 quần áo…; quần áo mỗi size một mã
            $pre = KHO_KHU[kho_khu('', ['cat' => $cat])][3]; $names = $sizes ? array_map(fn($z) => $name . ' · size ' . $z, $sizes) : [$name];
            foreach ($names as $n) foreach ($all as $x) if (mb_strtolower($x['name']) === mb_strtolower($n)) throw new RuntimeException('Đã có ' . $n . ' trong kho');
            foreach ($names as $name) { $k['seqs'][$pre] = (int) ($k['seqs'][$pre] ?? 0) + 1; $id = $pre . str_pad((string) $k['seqs'][$pre], 4, '0', STR_PAD_LEFT);
            $k['items'][$id] = ['name' => $name, 'type' => $type, 'cat' => $cat, 'u' => $u, 'price' => $price, 'sup' => $sup, 'by' => $by, 'at' => $at]; }
        } else {
            if (!isset($all[$id])) throw new RuntimeException('Không thấy mã hàng');
            $old = (float) $all[$id]['price'];
            if (isset($k['items'][$id])) $k['items'][$id] = array_merge($k['items'][$id], ['type' => $type, 'cat' => $cat, 'price' => $price, 'sup' => $sup] + ($name !== '' ? ['name' => $name] : []) + ($u !== '' ? ['u' => $u] : []));
            else $k['over'][$id] = ['type' => $type, 'cat' => $cat, 'price' => $price, 'sup' => $sup];
            if ($old > 0 && abs($price - $old) * $all[$id]['f'] >= 0.5) $alert = ['m' => $id, 'name' => $all[$id]['name'], 'old' => $old * $all[$id]['f'], 'new' => $price * $all[$id]['f'], 'u' => $all[$id]['su'], 'by' => $by, 'at' => $at, 'ref' => 'Sửa giá'];
        }
        if ($alert) { $k['alerts'][] = $alert; $k['alerts'] = array_slice($k['alerts'], -300); }
        jsave('kho_items', $k);
        return [$id, $alert];
    });
}

/** Báo chị khi giá nhập đổi: một việc Task OS cho Quản lý. Lỗi thì bỏ qua. */
function pos_price_notify(array $alerts, string $by): void
{
    if (!$alerts || !function_exists('ob_on') || !ob_on('viec')) return;
    try {
        require_once __DIR__ . '/viec.php';
        $t = implode("\n", array_map(fn($a) => '• ' . $a['name'] . ': ' . number_format((float) $a['old'], 0, ',', '.') . ' → ' . number_format((float) $a['new'], 0, ',', '.') . 'đ/' . $a['u'] . ' (' . $a['ref'] . ')', $alerts));
        qv_add(['Bộ phận' => 'Quản lý', 'Người làm' => 'Chị Thương', 'Công việc' => 'Giá nhập kho thay đổi: ' . implode(', ', array_map(fn($a) => $a['name'], array_slice($alerts, 0, 3))) . (count($alerts) > 3 ? '…' : ''),
            'Ghi chú' => $t, 'Hạn' => pos_now()->format('d/m/Y')], $by);
    } catch (Throwable $e) { /* báo là phụ */ }
}

/** Nhập hàng (+), kiểm kho (đặt số thực tế), xuất kho (−), đặt mức tối thiểu. lines: [{m, qty, price?}] theo đơn vị gốc.
 *  Mỗi phiếu có số phiếu (PN/PX/PK-yymmdd-nn). Nhập có giá khác giá cũ thì cập nhật giá và báo chị. */
function pos_stock_act(string $kind, array $in, string $by, string $src = 'quay'): array
{
    $mats = pos_items();
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 200);
    if (in_array($kind, ['out', 'check', 'huy'], true) && mb_strlen($note) < 3) throw new RuntimeException($kind === 'out' ? 'Ghi lý do xuất kho' : ($kind === 'huy' ? 'Ghi lý do huỷ (hư, hết hạn, đổ vỡ…)' : 'Ghi chú lần kiểm kho (ai kiểm, kiểm gì)'));
    $alerts = [];
    $s = pos_lock(function () use ($kind, $in, $by, $mats, $note, $src, &$alerts) {
        $s = pos_stock(); $d = []; $pr = []; $was = [];
        foreach (array_slice((array) ($in['lines'] ?? []), 0, 300) as $l) {
            $m = (string) ($l['m'] ?? ''); if (!isset($mats[$m])) continue;
            $q = (float) str_replace(',', '.', (string) ($l['qty'] ?? '')); if (!is_finite($q) || $q < 0 || $q > 1e9) continue;
            if ($kind === 'min') { $s['min'][$m] = $q; continue; }
            if ($kind === 'check') { $was[$m] = (float) ($s['qty'][$m] ?? 0); $diff = round($q - $was[$m], 3); $d[$m] = $diff; $s['qty'][$m] = $q; continue; }
            if ($q <= 0) continue;
            $diff = $kind === 'in' ? $q : -$q; $d[$m] = round(($d[$m] ?? 0) + $diff, 3); $s['qty'][$m] = round(($s['qty'][$m] ?? 0) + $diff, 3);
            if ($kind === 'in' && isset($l['price']) && $l['price'] !== '' && ($p = (float) str_replace(',', '.', (string) $l['price'])) > 0) $pr[$m] = $p;
        }
        if ($kind !== 'min' && !$d) throw new RuntimeException('Chưa có dòng nào');
        if ($kind !== 'min') {
            $pre = ['in' => 'PN', 'out' => 'PX', 'check' => 'PK', 'huy' => 'PH'][$kind];
            $day = pos_now()->format('ymd'); $s['seq'][$pre . $day] = (int) ($s['seq'][$pre . $day] ?? 0) + 1; $s['seq'] = array_slice($s['seq'], -60, null, true);
            $row = ['id' => pos_log_id($s), 'code' => $pre . '-' . $day . '-' . str_pad((string) $s['seq'][$pre . $day], 2, '0', STR_PAD_LEFT), 'at' => pos_now()->format('d/m/Y H:i'), 'by' => $by, 'k' => $kind, 'src' => $src === 'vh' ? 'vh' : 'quay', 'ref' => $note, 'd' => $d ?: new stdClass()];
            if ($pr) $row['p'] = $pr;
            if ($was) $row['was'] = $was;
            if ($kind === 'in') { $row['sup'] = mb_substr(trim((string) ($in['sup'] ?? '')), 0, 80);
                $row['cost'] = (int) preg_replace('/\D/', '', (string) ($in['cost'] ?? '0')) ?: (int) round(array_sum(array_map(fn($m) => ($pr[$m] ?? 0) * max(0, $d[$m]), array_keys($d)))); }
            $s['log'][] = $row; $s['log'] = array_slice($s['log'], -4000);
            $s['last'] = $row['code'];
        }
        // giá nhập mới: cập nhật giá hàng, khác giá cũ thì ghi báo chị
        if ($pr) {
            $k = jload('kho_items', []); $at = pos_now()->format('d/m/Y H:i');
            foreach ($pr as $m => $p) {
                $old = (float) ($mats[$m]['price'] ?? 0);
                if ($old > 0 && abs($p - $old) * $mats[$m]['f'] >= 0.5) $alerts[] = ['m' => $m, 'name' => $mats[$m]['name'], 'old' => $old * $mats[$m]['f'], 'new' => $p * $mats[$m]['f'], 'u' => $mats[$m]['su'], 'by' => $by, 'at' => $at, 'ref' => 'Phiếu nhập ' . ($s['last'] ?? '')];
                if (isset($k['items'][$m])) $k['items'][$m]['price'] = $p; else $k['over'][$m] = array_merge($k['over'][$m] ?? ['type' => $mats[$m]['type'], 'cat' => $mats[$m]['cat']], ['price' => $p]);
                if (!empty($in['sup'])) { if (isset($k['items'][$m])) $k['items'][$m]['sup'] = mb_substr((string) $in['sup'], 0, 80); else $k['over'][$m]['sup'] = mb_substr((string) $in['sup'], 0, 80); }
            }
            if ($alerts) { $k['alerts'] = array_slice(array_merge($k['alerts'] ?? [], $alerts), -300); }
            jsave('kho_items', $k);
        }
        jsave('pos_stock', $s);
        return $s;
    });
    pos_price_notify($alerts, $by);
    return $s;
}

/* ---------- Giờ lên món (Duy góp ý 20/12, chị duyệt 21/12) ---------- */
/** Giờ lên món dạng HH:MM, rỗng = lên ngay. */
function pos_serve($v): string
{
    return preg_match('/^([01]?\d|2[0-3])[:hH.]([0-5]\d)$/', trim((string) $v), $m) ? sprintf('%02d:%02d', $m[1], $m[2]) : '';
}
/** Bếp tích "đã lên món" cho một hoá đơn (bỏ tích được). */
function pos_served(array $in, string $by): array
{
    $no = (string) ($in['no'] ?? '');
    if (!preg_match('/^HD-(\d{2})(\d{2})(\d{2})-\d{3}$/', $no, $m)) throw new RuntimeException('Số hoá đơn không đúng');
    $day = '20' . $m[3] . '-' . $m[2] . '-' . $m[1];
    return pos_lock(function () use ($no, $by, $day, $in) {
        $k = pos_month_key($day); $d = jload($k, ['bills' => []]);
        foreach ($d['bills'] as &$b) if ($b['no'] === $no) {
            if (!empty($in['off'])) unset($b['served']); else $b['served'] = ['at' => pos_now()->format('H:i'), 'by' => $by];
            jsave($k, $d); return $b;
        }
        throw new RuntimeException('Không thấy hoá đơn ' . $no);
    });
}

/* ---------- Cọc đồ cho thuê: bà ba, võng, giường xếp, phụ kiện (chị duyệt 21/12) ----------
 * data/pos_rent.json: list[id] = {id CD-ddmmyy-NN, day, at, by, phone, name, items[{n,q}], dep, pay TM|CK, note, back?{day,at,by,amt,note}}
 * Tiền thuê bán như món thường (hoá đơn). Tiền cọc KHÔNG phải doanh thu: không vào hoá đơn, không vào thu chi; hoàn cọc cũng không ghi thu chi.
 * Chốt quầy trừ phần cọc tiền mặt còn trong két (pos_rent_cash) để két không bị lệch. */
const POS_RENT_ITEMS = ['Đồ bà ba', 'Võng', 'Giường xếp', 'Bạt', 'Dụng cụ hái trái cây', 'Phụ kiện'];
function pos_rent_all(): array { return jload('pos_rent', ['list' => []])['list'] ?? []; }
/** Đơn cọc còn giữ đồ (mọi ngày) và đơn đã trả trong 7 ngày gần nhất. */
function pos_rent_list(): array
{
    $lim = (clone pos_now())->modify('-7 day')->format('Y-m-d');
    $out = array_values(array_filter(pos_rent_all(), fn($r) => empty($r['back']) || ($r['back']['day'] ?? '') >= $lim));
    usort($out, fn($a, $b) => strcmp(($b['day'] ?? '') . ($b['at'] ?? ''), ($a['day'] ?? '') . ($a['at'] ?? '')));
    return $out;
}
function pos_rent_save(array $in, string $by): array
{
    $phone = preg_replace('/\D/', '', (string) ($in['phone'] ?? ''));
    if (strlen($phone) < 9 || strlen($phone) > 11) throw new RuntimeException('Ghi số điện thoại khách (để gọi khi khách chưa trả đồ)');
    $items = [];
    foreach (array_slice(is_array($in['items'] ?? null) ? $in['items'] : [], 0, 12) as $it) {
        $n = mb_substr(trim((string) ($it['n'] ?? '')), 0, 60); $q = (int) ($it['q'] ?? 0);
        if ($n !== '' && $q > 0 && $q <= 200) $items[] = ['n' => $n, 'q' => $q];
    }
    if (!$items) throw new RuntimeException('Ghi khách thuê món gì, mấy bộ');
    $dep = (int) preg_replace('/\D/', '', (string) ($in['dep'] ?? '0'));
    if ($dep > 50000000) throw new RuntimeException('Tiền cọc không đúng');
    $pay = ($in['pay'] ?? '') === 'CK' ? 'CK' : 'TM';
    $rec = ['phone' => $phone, 'name' => mb_substr(trim((string) ($in['name'] ?? '')), 0, 60), 'items' => $items, 'dep' => $dep, 'pay' => $pay, 'tm' => $pay === 'TM' ? $dep : 0,
        'note' => mb_substr(trim((string) ($in['note'] ?? '')), 0, 120), 'bill' => mb_substr((string) ($in['bill'] ?? ''), 0, 20)];
    return pos_lock(fn() => pos_rent_add_nl($rec, $by, pos_now()));
}
/** Thêm phiếu cọc (gọi khi đã giữ pos_lock). */
function pos_rent_add_nl(array $rec, string $by, DateTimeInterface $now): array
{
    $d = jload('pos_rent', ['list' => []]); $L = $d['list'] ?? [];
    $pre = 'CD-' . $now->format('dmy') . '-'; $n = 0;
    foreach (array_keys($L) as $k) if (str_starts_with((string) $k, $pre)) $n = max($n, (int) substr((string) $k, strlen($pre)));
    $id = $pre . sprintf('%02d', $n + 1);
    $L[$id] = ['id' => $id, 'day' => $now->format('Y-m-d'), 'at' => $now->format('H:i'), 'by' => $by] + $rec;
    $d['list'] = $L; jsave('pos_rent', $d); return $L[$id];
}
/** Cọc đồ gửi kèm hoá đơn: {items:{tên:số}|[{n,q}], dep, phone, name}. Trả null nếu không có. */
function pos_rent_in($r, string $phone, string $name): ?array
{
    if (!is_array($r)) return null;
    $items = [];
    foreach ((array) ($r['items'] ?? []) as $k => $v) { [$n, $q] = is_array($v) ? [(string) ($v['n'] ?? ''), (int) ($v['q'] ?? 0)] : [(string) $k, (int) $v];
        $n = mb_substr(trim($n), 0, 60); if ($n !== '' && $q > 0 && $q <= 200) $items[] = ['n' => $n, 'q' => $q]; }
    if (!$items) return null;
    $dep = (int) preg_replace('/\D/', '', (string) ($r['dep'] ?? '0'));
    // 27/12 chị dặn: cọc không bắt buộc có tiền, 0đ vẫn ghi phiếu để biết khách nào đang giữ đồ
    if ($dep > 50000000) throw new RuntimeException('Tiền cọc không đúng');
    $ph = preg_replace('/\D/', '', (string) ($r['phone'] ?? '')) ?: $phone;
    if (strlen($ph) < 9 || strlen($ph) > 11) throw new RuntimeException('Cọc đồ: ghi số điện thoại khách để gọi khi khách chưa trả đồ');
    return ['phone' => $ph, 'name' => mb_substr(trim((string) ($r['name'] ?? '')) ?: trim($name), 0, 60), 'items' => $items, 'dep' => $dep, 'note' => ''];
}
/** Khách trả đồ: tích đã trả, hoàn cọc (không ghi thu chi). off = bỏ tích (tích nhầm). */
function pos_rent_back(array $in, string $by): array
{
    $id = (string) ($in['id'] ?? '');
    return pos_lock(function () use ($id, $in, $by) {
        $d = jload('pos_rent', ['list' => []]);
        if (empty($d['list'][$id])) throw new RuntimeException('Không thấy đơn cọc ' . $id);
        $r = &$d['list'][$id];
        if (!empty($in['off'])) unset($r['back']);
        else {
            $amt = isset($in['amt']) && $in['amt'] !== '' ? (int) preg_replace('/\D/', '', (string) $in['amt']) : (int) $r['dep'];
            $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 120);
            if ($amt < (int) $r['dep'] && $note === '') throw new RuntimeException('Hoàn cọc ít hơn tiền cọc: ghi lý do (thiếu đồ, hư đồ…)');
            $r['back'] = ['day' => pos_now()->format('Y-m-d'), 'at' => pos_now()->format('H:i'), 'by' => $by, 'amt' => min($amt, (int) $r['dep'])] + ($note !== '' ? ['note' => $note] : []);
        }
        $out = $r; unset($r); jsave('pos_rent', $d); return $out;
    });
}
/** Cọc tiền mặt nhận trong ngày trừ cọc tiền mặt hoàn trong ngày = phần cọc nằm thêm trong két ngày đó. */
function pos_rent_cash(string $day): int
{
    $v = 0;
    foreach (pos_rent_all() as $r) {
        $tm = (int) ($r['tm'] ?? (($r['pay'] ?? 'TM') === 'TM' ? $r['dep'] : 0));
        if (!$tm) continue;   // cọc chuyển khoản thì hoàn chuyển khoản, không đụng két
        if (($r['day'] ?? '') === $day) $v += $tm;
        if (!empty($r['back']) && ($r['back']['day'] ?? '') === $day) $v -= min($tm, (int) ($r['back']['amt'] ?? 0));
    }
    return $v;
}


/**
 * 21/12 chị dặn (20:19 tối): xoá hết dữ liệu chạy thử quầy chiều 21/12. Chạy MỘT lần (cờ data/wipe_2112.json).
 * Sao lưu nguyên các file vào data/backup/wipe-2112-<giờ>/ trước. Xoá: hoá đơn ngày 21/12 từ 12:00 (trả lại kho, điểm khách),
 * phiếu cọc đồ 21/12 từ 12:00, đơn đang mở của khách [THỬ], khách tích điểm SĐT thử, mã khách lẻ KL tạo chiều 21/12, chốt quầy 21/12.
 */
function pos_wipe_2112(string $by): void
{
    if (is_file(DATA . '/wipe_2112.json')) return;
    pos_lock(function () use ($by) {
        if (is_file(DATA . '/wipe_2112.json')) return;
        $day = '2026-12-21'; $now = pos_now(); $res = ['at' => $now->format('d/m/Y H:i'), 'by' => $by];
        $bk = DATA . '/backup/wipe-2112-' . $now->format('His'); @mkdir($bk, 0750, true);
        foreach (['pos_2026_12', 'pos_rent', 'pos_open', 'pos_cust', 'pos_kl', 'pos_close', 'pos_stock'] as $f) if (is_file(DATA . "/$f.json")) @copy(DATA . "/$f.json", "$bk/$f.json");
        $res['backup'] = 'data/backup/' . basename($bk);
        $test = fn($s) => (bool) preg_match('/THỬ|THU[123]\b|VCN-2112-THU/u', (string) $s);
        $testPh = ['900000001', '900000002', '900000003', '0900000001', '0900000002', '0900000003'];
        // hoá đơn
        $k = pos_month_key($day); $d = jload($k, ['bills' => [], 'seq' => []]); $keep = []; $gone = [];
        $cs = jload('pos_cust', []);
        foreach ($d['bills'] as $b) {
            if (($b['day'] ?? '') !== $day || ($b['at'] ?? '') < '12:00') { $keep[] = $b; continue; }
            $gone[] = $b['no'];
            if (($b['st'] ?? '') !== 'void') {
                $back = []; foreach ($b['ret'] ?? [] as $r) foreach ($r['items'] ?? [] as $x) $back[$x['i']] = ($back[$x['i']] ?? 0) + $x['qty'];
                pos_stock_move(array_map(fn($i, $x) => [$x['pc'] ?? '', $x['qty'] - ($back[$i] ?? 0), $x['parts'] ?? []], array_keys($b['items']), $b['items']), 1, 'Xoá hoá đơn thử ' . $b['no'], $by);
                $ph = $b['cust']['phone'] ?? '';
                if ($ph !== '' && isset($cs[$ph])) { $cs[$ph]['pts'] += (int) ($b['ptsUse'] ?? 0) - (int) ($b['ptsEarn'] ?? 0); $cs[$ph]['spent'] -= (int) $b['total']; $cs[$ph]['visits'] = max(0, $cs[$ph]['visits'] - 1); }
            }
        }
        $n = 0; foreach ($keep as $b) if (($b['day'] ?? '') === $day) $n = max($n, (int) substr($b['no'], -3));
        $d['bills'] = $keep; if ($n) $d['seq'][$day] = $n; else unset($d['seq'][$day]);
        jsave($k, $d); $res['bills'] = $gone;
        // khách tích điểm: SĐT thử, khách mới tạo chiều nay không còn lượt nào
        $rc = [];
        foreach ($cs as $ph => $c) if (in_array((string) $ph, $testPh, true) || $test($c['name'] ?? '') || (($c['first'] ?? '') === $day && (int) ($c['visits'] ?? 0) <= 0)) { unset($cs[$ph]); $rc[] = (string) $ph; }
        jsave('pos_cust', $cs); $res['cust'] = $rc;
        // mã khách lẻ KL tạo chiều 21/12
        $kl = jload('pos_kl', ['seq' => [], 'list' => []]); $rk = [];
        foreach ($kl['list'] as $code => $x) if (str_starts_with((string) ($x['at'] ?? ''), '21/12/2026') && substr((string) $x['at'], 11, 5) >= '12:00') { unset($kl['list'][$code]); $rk[] = $code; }
        if ($rk) { unset($kl['seq'][$day]); jsave('pos_kl', $kl); } $res['kl'] = $rk;
        // cọc đồ
        $rd = jload('pos_rent', ['list' => []]); $rr = [];
        foreach ($rd['list'] ?? [] as $id => $r) if (($r['day'] ?? '') === $day && ($r['at'] ?? '') >= '12:00') { unset($rd['list'][$id]); $rr[] = $id; }
        jsave('pos_rent', $rd); $res['rent'] = $rr;
        // đơn đang mở của khách thử
        $o = jload('pos_open', []); $ro = [];
        foreach ($o as $key => $x) if ($test(json_encode($x['cust'] ?? null, JSON_UNESCAPED_UNICODE) . ' ' . ($x['label'] ?? ''))) { unset($o[$key]); $ro[] = $key; }
        jsave('pos_open', $o); $res['open'] = count($ro);
        // chốt quầy ngày 21/12 (nếu đã chốt thử)
        $c = jload('pos_close', []); $res['close'] = isset($c[$day]) ? $c[$day] : null;
        if (isset($c[$day])) { unset($c[$day]); jsave('pos_close', $c); }
        // hàng chờ gửi Sheets: việc của khách thử (check-in đơn đã xoá) và chốt quầy 21/12 chưa gửi
        if (function_exists('ob_locked')) $res['queue'] = ob_locked(function () {
            $d = jload('outbox', []); $q = $d['queue'] ?? []; $n = count($q);
            $q = array_values(array_filter($q, function ($it) { $a = $it['args'] ?? []; $j = json_encode($a, JSON_UNESCAPED_UNICODE);
                return !(str_contains($j, 'VCN-2112-THU') || (in_array($a['action'] ?? '', ['kiotFile', 'kiotCount'], true) && str_contains($j, '2026-12-21')) || preg_match('/NN-261221-99\d{4}/', $j)); }));
            $d['queue'] = $q; jsave('outbox', $d); return $n - count($q);
        });
        jsave('wipe_2112', $res);
    });
}

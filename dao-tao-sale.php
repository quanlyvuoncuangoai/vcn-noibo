<?php
declare(strict_types=1);
// Đào tạo Sale: phải đăng nhập noibo và có quyền Phòng Sale hoặc Phòng Vận hành. Xem app/dts.php.
// dao-tao-vuon.php mở cùng file này với $BO = 'vuon' (Quầy, Quản lý vận hành, và bài làm vườn để quản lý dạy lại): ai vào được Phòng Nhân sự thì học được.
$BO ??= 'sale';
$VUON = $BO === 'vuon';
$DIR_ = __DIR__ . '/app/' . ($VUON ? 'dtv' : 'dts');
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/dts.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('X-Content-Type-Options: nosniff');
$u = current_user();
if (!$u) { header('Location: ./#' . ($VUON ? 'toi' : 'daotaosale')); exit; }
if (!$VUON && !dts_learn($u)) { http_response_code(403); echo 'Bạn chưa có quyền xem phần đào tạo Sale. Nhắn quản lý mở quyền Phòng Sale.'; exit; }
if ($VUON) { require_once __DIR__ . '/app/nhansu.php'; if (!ns_vao($u)) { header('Location: ./#viec'); exit; } }
$csrf = (string) ($_SESSION['csrf'] ?? '');
if ($VUON && $_SERVER['REQUEST_METHOD'] === 'POST') { // lưu bài của chính mình
    $ok = csrf_ok(); session_write_close();
    header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store');
    $raw = (string) file_get_contents('php://input', false, null, 0, 100001); $b = json_decode($raw, true);
    if (!$ok || strlen($raw) > 100000 || !is_array($b['S'] ?? null)) { http_response_code(400); echo '{"ok":false}'; exit; }
    $kq = [];
    foreach (array_slice((array) ($b['kq'] ?? []), 0, 60, true) as $k => $v) if (preg_match('/^[a-z0-9-]{2,30}$/', (string) $k) && is_array($v)) $kq[$k] = array_map('intval', array_slice(array_values($v), 0, 3));
    ob_locked(function () use ($u, $b, $kq) { $d = jload('dtv', []); $d[dts_uid($u)] = ['ten' => (string) $u['name'], 'S' => $b['S'], 'kq' => $kq, 'at' => time()]; jsave('dtv', $d); });
    echo '{"ok":true}'; exit;
}
session_write_close(); // clip tải song song, không giữ phiên

$f = (string) ($_GET['f'] ?? '');
if ($f !== '') {
    $b = preg_match('/\.(mp4|jpg)$/', $f) ? dts_open($f, null, $DIR_) : null;
    if ($b === null) { http_response_code(404); exit; }
    $n = strlen($b); $s = 0; $e = $n - 1;
    header('Content-Type: ' . DTS_TYPES[pathinfo($f, PATHINFO_EXTENSION)]);
    header('Accept-Ranges: bytes');
    header('Cache-Control: private, max-age=86400');
    header('X-LiteSpeed-Cache-Control: no-cache');
    if (preg_match('/^bytes=(\d*)-(\d*)$/', (string) ($_SERVER['HTTP_RANGE'] ?? ''), $m) && ($m[1] !== '' || $m[2] !== '')) {
        if ($m[1] === '') $s = max(0, $n - (int) $m[2]);
        else { $s = (int) $m[1]; if ($m[2] !== '') $e = min($e, (int) $m[2]); }
        if ($s > $e) { http_response_code(416); header("Content-Range: bytes */$n"); exit; }
        http_response_code(206);
        header("Content-Range: bytes $s-$e/$n");
    }
    header('Content-Length: ' . ($e - $s + 1));
    echo substr($b, $s, $e - $s + 1);
    exit;
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$h = dts_open('index.html', null, $DIR_);
$js = fn($x) => json_encode($x, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
if ($h === null) {
    $chi = ($u['role'] ?? '') === 'chi';
    ?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Đào tạo Sale</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:0 20px;color:#17281c}input,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #55665a;margin-top:10px}button{background:#ffcf3f;border-color:#ffcf3f;font-weight:600;cursor:pointer}h1{color:#1d5b32}</style></head><body>
<h1>Đào tạo Sale</h1><?php if ($chi): ?><p>Dán mã mở để dùng phần đào tạo. Chỉ làm một lần, sau này ai có quyền vào là học được.</p><form id="f"><label for="k">Mã mở</label><input id="k" autocomplete="off" required><button>Mở phần đào tạo</button><p id="m" role="status"></p></form>
<script>document.getElementById('f').onsubmit=async e=>{e.preventDefault();const m=document.getElementById('m');m.textContent='Đang mở…';try{const r=await fetch('dao-tao-sale-api.php?a=key',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':<?= $js($csrf) ?>},body:JSON.stringify({key:document.getElementById('k').value.trim()})});const j=await r.json();if(j.ok)location.reload();else m.textContent=j.error}catch(x){m.textContent='Chưa mở được, thử lại nha.'}};{const h=/^#mo=([a-f0-9]{64})$/.exec(location.hash);if(h){history.replaceState(null,'',location.pathname);document.getElementById('k').value=h[1];document.getElementById('f').requestSubmit()}}</script>
<?php else: ?><p>Phần đào tạo đang chờ mở. Bạn quay lại sau nha.</p><?php endif ?></body></html><?php
    exit;
}
if ($VUON) {
    $me = $js(['uid' => dts_uid($u), 'bo' => dtv_bo($u), 'csrf' => $csrf, 'luu' => 'dao-tao-vuon.php', 'S' => jload('dtv', [])[dts_uid($u)]['S'] ?? null]);
    $h = str_replace('clips/${d.v}.mp4', 'dao-tao-vuon.php?f=${d.v}.mp4', $h);
    echo substr_replace($h, "<meta name=\"robots\" content=\"noindex,nofollow\"><script>window.VCN=$me</script>", (int) stripos($h, '</head>'), 0);
    exit;
}
$me = $js(['uid' => dts_uid($u), 'ten' => (string) $u['name'], 'admin' => dts_admin($u), 'csrf' => $csrf]);
$h = str_replace(['clips/${c}.jpg', 'clips/${c}.mp4'], ['dao-tao-sale.php?f=${c}.jpg', 'dao-tao-sale.php?f=${c}.mp4'], $h);
$add = "<meta name=\"robots\" content=\"noindex,nofollow\"><script>window.VCN=$me</script><script src=\"assets/dts.js?v=" . (@filemtime(__DIR__ . '/assets/dts.js') ?: 1) . '"></script>';
echo substr_replace($h, $add, (int) stripos($h, '</head>'), 0);

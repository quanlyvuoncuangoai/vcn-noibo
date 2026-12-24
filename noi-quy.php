<?php
declare(strict_types=1);
// Nội quy nhân sự: đọc trên điện thoại, bấm đồng ý, in ra ký. Dữ liệu: app/noiquy.php
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/noiquy.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');
$u = current_user();
if (!$u) { header('Location: ./'); exit; }
$L = ($_GET['lang'] ?? ($u['lang'] ?? '')) === 'en' ? 1 : 0;
$D = nq_doc();
$e = fn($s) => htmlspecialchars(is_array($s) ? $s[$L] : (string) $s, ENT_QUOTES);
$w = fn(string $vi, string $en) => $L ? $en : $vi;
$boss = ($u['role'] ?? '') === 'chi';
$todo = nq_can_doc($u);
$mine = jload('noiquy', [])[$u['phone']] ?? null;
$list = $boss || can($u, 'viec_kiem') ? nq_danh_sach() : [];
$v = @filemtime(__DIR__ . '/assets/noi-quy.css') ?: 1;
?><!doctype html>
<html lang="<?= $w('vi', 'en') ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title><?= $e($D['title']) ?></title>
<link rel="icon" href="assets/logo.png">
<link rel="stylesheet" href="assets/app.css?v=<?= @filemtime(__DIR__ . '/assets/app.css') ?: 1 ?>">
<link rel="stylesheet" href="assets/noi-quy.css?v=<?= $v ?>">
</head>
<body>
<main class="nq">
<div class="nq-bar"><a href="<?= $w('./', 'work.php') ?>" target="_top"><?= $w('‹ Về web nội bộ', '‹ Back to my work') ?></a><span></span>
<a href="?lang=<?= $w('en', 'vi') ?>"><?= $w('English', 'Tiếng Việt') ?></a><button type="button" id="nqin"><?= $w('In ra', 'Print') ?></button></div>
<h1><?= $e($D['title']) ?></h1>
<p class="nq-lead"><?= $e($D['lead']) ?></p>
<section class="nq-five"><h2><?= $e($D['top']) ?></h2><ol><?php foreach ($D['five'] as $x) echo '<li>', $e($x), '</li>'; ?></ol></section>
<?php foreach ($D['sections'] as $i => $s): ?>
<section class="nq-s"><h2><?= $i + 1, '. ', $e($s['t']) ?></h2>
<?php if (!empty($s['flow'])): ?><ol class="nq-flow"><?php foreach ($s['flow'] as $x) echo '<li>', $e($x), '</li>'; ?></ol><?php endif ?>
<dl><?php foreach ($s['r'] as $k => $r) echo '<dt>', $i + 1, '.', $k + 1, '</dt><dd>', $e($r), '</dd>'; ?></dl></section>
<?php endforeach ?>
<?php if (!$boss): ?><section class="nq-ok" id="nqok"><?php if ($todo): ?>
<label><input type="checkbox" id="nqc"> <span><?= $w('Em đã đọc hết, đã hiểu và đồng ý làm theo nội quy này.', 'I have read and understood these rules, and I agree to follow them.') ?></span></label>
<button class="btn sun" id="nqb" disabled><?= $w('Gửi xác nhận', 'Send confirmation') ?></button><p id="nqm" role="status"></p>
<?php else: ?><p><b><?= $w('Bạn đã xác nhận', 'You confirmed on'), ' ', $e($mine['at'] ?? '') ?></b></p><?php endif ?></section><?php endif ?>
<?php if ($list): $n = count(array_filter($list, fn($x) => $x['at'] !== '')); ?>
<section class="nq-who"><h2><?= $w('Ai đã đọc', 'Who has read this'), ': ', $n, '/', count($list) ?></h2>
<ul><?php foreach ($list as $x) echo '<li><span>', $e($x['name']), '</span><b class="', $x['at'] ? 'y' : 'n', '">', $x['at'] ? $e($x['at']) : $w('Chưa đọc', 'Not yet'), '</b></li>'; ?></ul>
<p class="small muted"><?= $w('Bạn nào chưa có tài khoản thì bấm In ra, cho đọc rồi ký ở cuối trang.', 'For people without an account, print this page and have them sign at the end.') ?></p></section><?php endif ?>
<section class="nq-sign"><p><?= $w('Tôi đã đọc hết, đã hiểu và đồng ý làm theo nội quy này.', 'I have read and understood these rules, and I agree to follow them.') ?></p><div><p><?= $w('Họ tên', 'Full name') ?></p><p><?= $w('Ngày', 'Date') ?></p><p><?= $w('Ký tên', 'Signature') ?></p></div></section>
</main>
<script>
document.getElementById('nqin').onclick = () => print();
{ const c = document.getElementById('nqc'), b = document.getElementById('nqb'), m = document.getElementById('nqm');
  if (c) { c.onchange = () => { b.disabled = !c.checked; };
    b.onclick = async () => { b.disabled = true; m.textContent = '';
      try {
        const r = await fetch('api.php?a=noiquyOk', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': <?= json_encode($_SESSION['csrf'] ?? '') ?> }, body: JSON.stringify({ ver: <?= json_encode($D['ver'], JSON_HEX_TAG) ?> }) });
        const j = await r.json(); if (!j.ok) throw new Error(j.error);
        if (parent !== window) parent.postMessage('noiquy-ok', location.origin);
        location.reload();
      } catch (x) { m.textContent = <?= json_encode($w('Chưa gửi được: ', 'Not sent: ')) ?> + x.message; b.disabled = false; } }; } }
</script>
</body>
</html>

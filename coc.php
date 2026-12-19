<?php
declare(strict_types=1);
/**
 * Trang cho khách đặt vé web (không cần tài khoản): xem đơn, quét QR cọc, gửi ảnh chuyển khoản cọc.
 *   coc.php?b=VCN-xxxx-xxxx&k=<chữ ký>   khách mở (Sale gửi link qua Zalo / tin nhắn)
 *   coc.php?img=VCN-xxxx-xxxx            người trong noibo xem ảnh cọc
 * Vườn xác nhận trong noibo rồi mới ghi "Đã cọc" về Sales OS · Đặt vé Web (xem app/vecoc.php).
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/vecoc.php';
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');

if (isset($_GET['img'])) {
    $u = current_user(); $c = strtoupper((string) $_GET['img']);
    $ok = $u && (($u['role'] ?? '') === 'chi' || can($u, 'khach') || can($u, 'quet_don') || can($u, 'taichinh') || can($u, 'lich_le') || can($u, 'quay_ban'));
    if (!$ok || !vc_ok_code($c) || !is_file(vc_img($c))) { http_response_code(404); exit; }
    header('Content-Type: image/jpeg'); readfile(vc_img($c)); exit;
}

$code = strtoupper(trim((string) ($_GET['b'] ?? '')));
$valid = vc_ok_code($code) && hash_equals(vc_sig($code), (string) ($_GET['k'] ?? ''));
$w = $valid ? vc_walkin($code) : null;
$huy = $w && preg_match('/huỷ|hủy/iu', (string) ($w['Trạng thái'] ?? ''));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    $fail = function (string $m) { echo json_encode(['ok' => false, 'error' => $m], JSON_UNESCAPED_UNICODE); exit; };
    if (!$w) $fail('Link chưa đúng hoặc đơn không còn. Anh/chị nhắn vườn gửi lại link giúp em.');
    if ($huy) $fail('Đơn này đã huỷ.');
    $b = json_decode((string) file_get_contents('php://input'), true) ?: [];
    if (!preg_match('/^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/', (string) ($b['img'] ?? ''), $m) || strlen($m[1]) > 3000000) $fail('Chọn ảnh chụp màn hình chuyển khoản giúp em.');
    $jpg = base64_decode($m[1], true);
    if ($jpg === false || substr($jpg, 0, 3) !== "\xFF\xD8\xFF" || !@getimagesizefromstring($jpg)) $fail('Ảnh chưa đọc được, anh/chị chọn lại ảnh khác giúp em.');
    try { vc_upload($code, $jpg, vc_money($b['amt'] ?? 0), (string) ($b['note'] ?? '')); }
    catch (RuntimeException $e) { $fail($e->getMessage()); }
    echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE); exit;
}

$e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
$x = $valid ? (vc_all()[$code] ?? null) : null;
$v = vuon_info();
$want = $w ? (vc_money($w['Cọc'] ?? 0) ?: vc_money($w['Còn lại'] ?? 0)) : 0;
$paidNow = $w && (preg_match('/^đã/iu', (string) ($w['Thanh toán'] ?? '')) || ($x['st'] ?? '') === 'ok');
?><!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Gửi ảnh cọc · Vườn Của Ngoại</title>
<style>
body{margin:0;font:16px/1.5 -apple-system,system-ui,Segoe UI,Roboto,Arial,sans-serif;background:#faf6ef;color:#2b1d1a}
.w{max-width:520px;margin:0 auto;padding:18px 16px 40px}.hd{display:flex;gap:10px;align-items:center;margin-bottom:12px}.hd img{width:46px;height:46px}
.c{background:#fff;border-radius:16px;padding:16px;margin:12px 0;box-shadow:0 1px 4px rgba(0,0,0,.06)}h1{font-size:20px;margin:0}h2{font-size:17px;margin:0 0 8px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:15px}.kv b{text-align:right}.big{font-size:26px;font-weight:800;color:#6e2b2b}
.qr{text-align:center}.qr svg{width:220px;height:220px}.mu{color:#7a6a63;font-size:14px}.btn{display:block;width:100%;border:0;border-radius:12px;background:#6e2b2b;color:#fff;font:inherit;font-weight:700;padding:14px;margin-top:12px;cursor:pointer}
.btn[disabled]{opacity:.5}.ok{background:#e6f2e7;color:#2d5e37;border-radius:12px;padding:12px}.bad{background:#fde8e6;color:#8a2a20;border-radius:12px;padding:12px}
input,textarea{font:inherit;width:100%;box-sizing:border-box;border:1px solid #ddd;border-radius:10px;padding:10px;margin-top:6px}label{display:block;margin-top:10px;font-weight:600}
#pv{max-width:100%;border-radius:10px;margin-top:10px;display:none}
</style></head><body><div class="w">
<div class="hd"><img src="assets/logo.png" alt=""><div><h1>Vườn Của Ngoại</h1><div class="mu">Xác nhận cọc vé</div></div></div>
<?php if (!$w): ?>
<div class="c bad">Link chưa đúng hoặc đơn không còn. Anh/chị nhắn vườn<?= !empty($v['hot']) ? ' (' . $e($v['hot']) . ')' : '' ?> gửi lại link giúp em nhé.</div>
<?php elseif ($huy): ?>
<div class="c bad">Đơn <?= $e($code) ?> đã huỷ.</div>
<?php else: ?>
<div class="c"><h2>Đơn <?= $e($code) ?></h2><div class="kv">
<span>Khách</span><b><?= $e($w['Họ tên'] ?? '') ?></b>
<span>Ngày đến</span><b><?= $e($w['Ngày đến'] ?? '') ?></b>
<span>Số người</span><b><?= (int) ($w['Người lớn'] ?? 0) ?> người lớn, <?= (int) ($w['Bé 3-12'] ?? 0) + (int) ($w['Bé dưới 3'] ?? 0) ?> bé</b>
<span>Gói</span><b><?= $e($w['Gói'] ?? '') ?></b>
<?php if (!empty($w['Món đặt trước'])): ?><span>Món</span><b><?= $e($w['Món đặt trước']) ?></b><?php endif; ?>
<span>Tổng</span><b><?= number_format(vc_money($w['Tổng'] ?? 0), 0, ',', '.') ?>đ</b>
</div></div>
<?php if ($paidNow): ?>
<div class="c ok">✓ Vườn đã nhận cọc<?= !empty($x['amt']) ? ' ' . number_format((int) $x['amt'], 0, ',', '.') . 'đ' : '' ?>. Hẹn gặp anh/chị ở vườn! Đến nơi chỉ cần đưa mã QR vé cho quầy.</div>
<?php else: ?>
<?php if (($x['st'] ?? '') === 'cho'): ?><div class="c ok">Vườn đã nhận ảnh lúc <?= $e($x['at']) ?>, đang kiểm tiền vào. Xác nhận xong vé chuyển sang "Đã cọc". Gửi nhầm ảnh thì chọn ảnh khác ở dưới.</div><?php endif; ?>
<?php if (($x['st'] ?? '') === 'sai'): ?><div class="c bad">Ảnh trước chưa khớp: <?= $e($x['why'] ?? '') ?>. Anh/chị gửi lại ảnh giúp vườn.</div><?php endif; ?>
<div class="c"><h2>1. Chuyển khoản cọc</h2><div class="qr" id="qr"></div>
<div class="big" style="text-align:center"><?= number_format($want, 0, ',', '.') ?>đ</div>
<div class="mu" style="text-align:center"><?= $e($v['own'] ?? '') ?> · <?= $e($v['acc'] ?? '') ?><br>Nội dung: <b><?= $e(str_replace('-', '', $code)) ?></b></div>
<p class="mu">Mở app ngân hàng, quét mã. Số tiền và nội dung tự điền.</p></div>
<div class="c"><h2>2. Gửi ảnh chuyển khoản</h2><p class="mu" style="margin:0">Chụp màn hình lúc chuyển xong (thấy số tiền, giờ, nội dung). Vườn kiểm rồi xác nhận cọc.</p>
<label>Chọn ảnh<input type="file" id="f" accept="image/*"></label><img id="pv" alt="">
<label>Số tiền đã chuyển<input id="amt" inputmode="numeric" value="<?= $want ?: '' ?>"></label>
<label>Ghi chú (nếu có)<textarea id="note" rows="2"></textarea></label>
<button class="btn" id="go" disabled>Gửi ảnh cho vườn</button><div id="msg"></div></div>
<script src="assets/qrcode.js"></script>
<script>
(function(){
  const bank=<?= json_encode((string) ($v['bank'] ?? '970436')) ?>,acc=<?= json_encode(preg_replace('/\D/', '', (string) ($v['acc'] ?? ''))) ?>,amt=<?= (int) $want ?>,memo=<?= json_encode(str_replace('-', '', $code)) ?>;
  function crc(t){let c=0xFFFF;for(let k=0;k<t.length;k++){c^=t.charCodeAt(k)<<8;for(let i=0;i<8;i++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xFFFF;}return c.toString(16).toUpperCase().padStart(4,'0');}
  const tlv=(i,v)=>i+String(v.length).padStart(2,'0')+v;
  if(acc&&window.qrcode){const p=tlv('00','01')+tlv('01','12')+tlv('38',tlv('00','A000000727')+tlv('01',tlv('00',bank)+tlv('01',acc))+tlv('02','QRIBFTTA'))+tlv('53','704')+(amt?tlv('54',String(amt)):'')+tlv('58','VN')+tlv('62',tlv('08',memo))+'6304';
    const q=window.qrcode(0,'M');q.addData(p+crc(p));q.make();document.getElementById('qr').innerHTML=q.createSvgTag(5,2);}
  let data='';const f=document.getElementById('f'),go=document.getElementById('go'),pv=document.getElementById('pv'),msg=document.getElementById('msg');
  f.onchange=()=>{const file=f.files[0];if(!file)return;const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{const k=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);data=c.toDataURL('image/jpeg',0.72);pv.src=data;pv.style.display='block';go.disabled=false;URL.revokeObjectURL(url);};
    img.onerror=()=>{msg.innerHTML='<p class="bad">Ảnh này chưa mở được, anh/chị chọn ảnh khác giúp em.</p>';};img.src=url;};
  go.onclick=async()=>{go.disabled=true;go.textContent='Đang gửi…';
    try{const r=await fetch(location.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({img:data,amt:document.getElementById('amt').value,note:document.getElementById('note').value})});const j=await r.json();
      if(!j.ok)throw Error(j.error);msg.innerHTML='<p class="ok">✓ Vườn đã nhận ảnh. Kiểm xong vườn xác nhận cọc, anh/chị mở lại link này để xem.</p>';go.textContent='Đã gửi';}
    catch(e){msg.innerHTML='<p class="bad">'+String(e.message||'Chưa gửi được, thử lại giúp em').replace(/</g,'&lt;')+'</p>';go.disabled=false;go.textContent='Gửi ảnh cho vườn';}};
})();
</script>
<?php endif; ?>
<?php endif; ?>
</div></body></html>

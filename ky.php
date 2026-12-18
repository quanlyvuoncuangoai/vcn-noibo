<?php
declare(strict_types=1);
/**
 * Trang cho cô giáo (không cần tài khoản noibo), mở bằng mã QR hoặc link Vận hành / Sale gửi.
 *  - ky.php?t=..&c=..       : cô đọc biên bản nhận đoàn rồi ký bằng ngón tay (bước "Cô ký biên bản").
 *  - ky.php?r=1&t=..&c=..   : cô chấm sao, viết nhận xét (bước "Review khách").
 *  - ky.php?img=1&c=..      : người trong noibo xem chữ ký (Sale không xem).
 * Để chắc đúng cô ký: link chỉ dùng được 1 lần, có hạn, và cô phải nhập đúng số điện thoại của cô đã ghi trong hồ sơ trường.
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/outbox.php';
require_once __DIR__ . '/app/chotdoan.php';
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');

$cid = mb_substr((string) ($_GET['c'] ?? ''), 0, 80);
$signDir = DATA . '/sign';
$sigFile = fn(string $c) => $signDir . '/' . substr(hash('sha256', 'sig|' . $c), 0, 24) . '.png';

if (isset($_GET['img'])) {
    $u = current_user();
    $ok = $u && (($u['role'] ?? '') === 'chi' || can($u, 'phong_vanhanh') || can($u, 'taichinh'));
    if (!$ok || !is_file($sigFile($cid))) { http_response_code(404); exit; }
    header('Content-Type: image/png'); readfile($sigFile($cid)); exit;
}

$review = !empty($_GET['r']);
$kind = $review ? 'rv' : 'ky';
$tok = (string) ($_GET['t'] ?? '');
$row = (jload('close_flow', [])['rows'] ?? [])[$cid] ?? null;
$tk = is_array($row) ? ($row[$kind]['tok'] ?? null) : null;
$valid = $tk && preg_match('/^[a-f0-9]{32}$/', $tok) && hash_equals((string) $tk['h'], hash('sha256', $tok)) && time() < (int) $tk['exp'];
$digits = fn($s) => substr(preg_replace('/\D/', '', (string) $s), -9);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    $b = json_decode((string) file_get_contents('php://input'), true) ?: [];
    $fail = function (string $m) { echo json_encode(['ok' => false, 'error' => $m], JSON_UNESCAPED_UNICODE); exit; };
    if (!$valid) $fail('Link đã hết hạn hoặc đã dùng. Cô nhờ vườn gửi lại link mới.');
    if (!$review) {
        $want = $digits($row['meta']['phone'] ?? '');
        if (strlen($want) < 9) $fail('Vườn chưa có số điện thoại của cô trong hồ sơ. Cô báo nhân viên vườn giúp em.');
        if ($digits($b['phone'] ?? '') !== $want) $fail('Số điện thoại chưa khớp với số cô đã đăng ký với vườn.');
        $name = mb_substr(trim((string) ($b['name'] ?? '')), 0, 80);
        if (mb_strlen($name) < 2) $fail('Cô ghi họ tên giúp em.');
        if (empty($b['agree'])) $fail('Cô tích xác nhận giúp em.');
        if (!preg_match('/^data:image\/png;base64,([A-Za-z0-9+\/=]+)$/', (string) ($b['img'] ?? ''), $m) || strlen($m[1]) > 400000) $fail('Cô ký vào ô giúp em.');
        $png = base64_decode($m[1], true);
        if ($png === false || substr($png, 0, 8) !== "\x89PNG\r\n\x1a\n") $fail('Chữ ký chưa đúng, cô ký lại giúp em.');
        if (!is_dir($signDir)) mkdir($signDir, 0750, true);
        file_put_contents($sigFile($cid), $png);
        $at = ob_now()->format('Y-m-d H:i');
        ob_locked(function () use ($cid, $name, $at, $want) {
            $d = jload('close_flow', []); $r = $d['rows'][$cid];
            $r['ky'] = ['done' => true, 'at' => $at, 'by' => 'Cô ' . $name, 'd' => ['name' => $name, 'phone' => '•••' . substr($want, -3), 'ver' => 'Đã đối chiếu số điện thoại trong hồ sơ', 'ip' => substr(hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''), 0, 10)]];
            $d['rows'][$cid] = $r; jsave('close_flow', $d);
        });
        $m0 = (jload('close_flow', [])['rows'][$cid]['meta'] ?? []);
        $nt = cd_next_task('ky', (string) ($m0['name'] ?? $cid), (string) ($m0['owner'] ?? 'Sale'));
        if ($nt) cd_notify($nt[0], $nt[1], $nt[2], $m0, 'Cô ' . $name, $cid, $nt[3]);
    } else {
        $s = (int) ($b['s'] ?? 0);
        if ($s < 1 || $s > 5) $fail('Cô chọn số sao giúp em.');
        $t = mb_substr(trim((string) ($b['t'] ?? '')), 0, 1500);
        $at = ob_now()->format('Y-m-d H:i');
        ob_locked(function () use ($cid, $s, $t, $at) {
            $d = jload('close_flow', []); $r = $d['rows'][$cid];
            $r['rv'] = ['done' => true, 'at' => $at, 'by' => 'Cô (đánh giá)', 'd' => ['s' => $s, 't' => $t, 'at' => $at]];
            // Chị chốt 18/12: review xong là khoá hồ sơ lượt này luôn (Sale chưa tích chăm sóc thì tích thay)
            if (empty($r['csk']['done'])) $r['csk'] = ($r['csk'] ?? []) + ['done' => true, 'at' => $at, 'by' => 'Tự tích khi có review'];
            $d['rows'][$cid] = $r;
            if (cd_current($r) === '') cd_archive($d, $cid, 'Tự khoá khi có review');
            jsave('close_flow', $d);
        });
        // Review từ 3 sao trở xuống: mở việc cho chị xử lý ngay (Task OS, bộ phận Quản lý)
        if ($s <= 3 && ob_on('viec')) {
            require_once __DIR__ . '/app/viec.php';
            try { qv_add(['Bộ phận' => 'Quản lý', 'Người làm' => 'Chị Thương', 'Công việc' => 'Sự cố từ review ' . $s . ' sao: ' . ($row['meta']['name'] ?? $cid), 'Ghi chú' => $t, 'Hạn' => ob_now()->format('d/m/Y'), 'Loại khách' => 'Đoàn trường', 'Mã khách' => $cid], 'Review khách'); } catch (Throwable $e) {}
        }
    }
    echo json_encode(['ok' => true]); exit;
}

$m = $row['meta'] ?? [];
$day = $row['ngay']['d'] ?? [];
$v = jload('vuon_info', []);
$esc = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
$date = preg_match('/^(\d{4})-(\d\d)-(\d\d)/', (string) ($m['date'] ?? ''), $mm) ? "$mm[3]/$mm[2]/$mm[1]" : '';
$dep = (float) ($row['coc']['info']['amt'] ?? $row['hd']['info']['amt'] ?? 0);
$kidsPlan = (int) ($m['kids'] ?? 0); $kids = (int) ($day['kids'] ?? $kidsPlan);
$total = (float) ($m['total'] ?? 0); $est = $kidsPlan > 0 ? round($total * $kids / $kidsPlan) : $total;
$remain = max(0, $est - $dep);
header('Content-Type: text/html; charset=utf-8');
?><!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title><?= $review ? 'Đánh giá buổi trải nghiệm' : 'Biên bản nhận đoàn' ?> · Vườn Của Ngoại</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#fbf8f3;color:#2b1d1a;font:16px/1.55 -apple-system,"Segoe UI",Roboto,Arial,sans-serif}
main{max-width:520px;margin:0 auto;padding:16px}.hd{display:flex;gap:12px;align-items:center;border-bottom:3px solid #6e2b2b;padding-bottom:10px;margin-bottom:14px}
.hd img{width:64px}.hd b{color:#6e2b2b;font-size:18px;display:block}.hd small{display:block;color:#7a6b63;font-size:13px}
h1{font-size:22px;margin:6px 0 10px}table{width:100%;border-collapse:collapse;margin:8px 0}td{padding:8px 4px;border-bottom:1px solid #efe7dc}td:last-child{font-weight:700;text-align:right}
label{display:block;font-weight:600;font-size:14px;margin-top:12px}input[type=text],input[type=tel],textarea{width:100%;font-size:16px;padding:11px;border:1px solid #dccfc2;border-radius:10px;margin-top:4px;background:#fff}
.ck{display:flex;gap:10px;align-items:flex-start;font-weight:500}.ck input{width:24px;height:24px;flex:none;accent-color:#3d7a4a}
canvas{width:100%;height:170px;border:2px dashed #c9b9ad;border-radius:12px;touch-action:none;background:#fff;display:block;margin-top:4px}
button{min-height:48px;padding:10px 18px;border-radius:12px;border:0;background:#6e2b2b;color:#fff;font-weight:700;font-size:16px;cursor:pointer}button.g{background:transparent;color:#6e2b2b;border:1.5px solid #dccfc2}
.row{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}.err{color:#b23a35;font-weight:600}.ok{background:#e6f2e7;color:#2d5e37;padding:14px;border-radius:12px}
.stars button{background:none;color:#d6c8bb;font-size:36px;min-width:52px;padding:0}.stars button.on{color:#f4ab1f}.qr{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.qr svg{width:180px;height:180px;background:#fff}
.note{font-size:13px;color:#7a6b63}
</style></head><body><main>
<div class="hd"><img src="assets/logo.png" alt="Logo Vườn Của Ngoại"><div><b>VƯỜN CỦA NGOẠI</b><?php if (!empty($v['addr'])): ?><small><?= $esc($v['addr']) ?></small><?php endif; ?><?php if (!empty($v['hot'])): ?><small>Hotline: <?= $esc($v['hot']) ?></small><?php endif; ?></div></div>
<?php if (!$valid && !(is_array($row) && !empty($row[$kind]['done']))): ?>
<h1>Link không còn dùng được</h1><p>Link đã hết hạn hoặc không đúng. Cô nhờ nhân viên vườn gửi lại link mới giúp em.</p>
<?php elseif (!empty($row[$kind]['done'])): ?>
<h1>Cảm ơn cô</h1><div class="ok"><?= $review ? 'Vườn đã nhận đánh giá của cô.' : 'Biên bản đã được ký lúc ' . $esc($row['ky']['at'] ?? '') . '.' ?></div>
<?php if (!$review && $remain > 0 && !empty($v['acc']) && empty($row['tt']['done'])): ?><h1 style="margin-top:18px">Thanh toán phần còn lại</h1><div id="qr"></div><?php endif; ?>
<?php elseif ($review): ?>
<h1>Cô thấy buổi trải nghiệm thế nào?</h1><p><?= $esc($m['name'] ?? '') ?><?= $date ? ' · ' . $date : '' ?></p>
<div class="stars" id="stars"><?php for ($i = 1; $i <= 5; $i++): ?><button type="button" data-s="<?= $i ?>" aria-label="<?= $i ?> sao">★</button><?php endfor; ?></div>
<label for="t">Nhận xét của cô</label><textarea id="t" rows="4"></textarea>
<div class="row"><button id="send">Gửi đánh giá</button></div><p class="err" id="err"></p>
<?php else: ?>
<h1>Biên bản nhận đoàn</h1><p><?= $esc($m['name'] ?? '') ?><?= $date ? ' · ' . $date : '' ?></p>
<table><tr><td>Số bé thực tế</td><td><?= $kids ?></td></tr><tr><td>Thầy cô</td><td><?= (int) ($m['teachers'] ?? 0) ?></td></tr>
<tr><td>Thức ăn niêm phong lúc</td><td><?= $esc($day['niem'] ?? '') ?></td></tr><tr><td>Số suất ăn đã giao</td><td><?= $esc($day['por'] ?? '') ?></td></tr></table>
<label class="ck"><input type="checkbox" id="agree"><span>Tôi đã đọc và xác nhận thức ăn đã được niêm phong, số lượng trên là đúng.</span></label>
<label for="phone">Số điện thoại của cô (số đã đăng ký với vườn)</label><input type="tel" id="phone" autocomplete="tel" inputmode="tel">
<label for="name">Họ tên cô</label><input type="text" id="name" autocomplete="name">
<label>Ký bằng ngón tay</label><canvas id="pad"></canvas>
<div class="row"><button class="g" id="clr" type="button">Ký lại</button><button id="send">Ký xác nhận</button></div><p class="err" id="err"></p>
<p class="note">Vườn lưu chữ ký, giờ ký và đối chiếu số điện thoại của cô trong hồ sơ trường.</p>
<?php endif; ?>
</main>
<script src="assets/qrcode.js"></script>
<script>
{
const $=i=>document.getElementById(i),err=t=>{$('err').textContent=t};
async function post(body){const r=await fetch(location.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({ok:false,error:'Mạng chập chờn, cô thử lại giúp em'}));if(!j.ok)throw new Error(j.error);location.reload()}
const pad=$('pad');
if(pad){const x=pad.getContext('2d');let ink=false,on=false;const fit=()=>{pad.width=pad.clientWidth*2;pad.height=340;x.scale(2,2);x.lineWidth=2.4;x.lineCap='round';x.strokeStyle='#2b1d1a';ink=false};fit();
 const p=e=>{const b=pad.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 pad.onpointerdown=e=>{on=true;pad.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...p(e))};pad.onpointermove=e=>{if(on){x.lineTo(...p(e));x.stroke();ink=true}};pad.onpointerup=()=>on=false;
 $('clr').onclick=fit;
 $('send').onclick=async()=>{if(!$('agree').checked)return err('Cô tích xác nhận giúp em.');if(!ink)return err('Cô ký vào ô giúp em.');$('send').disabled=true;
  try{await post({agree:true,phone:$('phone').value,name:$('name').value,img:pad.toDataURL('image/png')})}catch(e){err(e.message);$('send').disabled=false}}}
const st=$('stars');let s=0;
if(st){st.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;s=+b.dataset.s;st.querySelectorAll('button').forEach(x=>x.classList.toggle('on',+x.dataset.s<=s))};
 $('send').onclick=async()=>{if(!s)return err('Cô chọn số sao giúp em.');$('send').disabled=true;try{await post({s,t:$('t').value})}catch(e){err(e.message);$('send').disabled=false}}}
const qr=$('qr');
if(qr&&window.qrcode){const tlv=(i,v)=>i+String(v.length).padStart(2,'0')+v,crc=t=>{let c=0xFFFF;for(let k=0;k<t.length;k++){c^=t.charCodeAt(k)<<8;for(let i=0;i<8;i++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
 const amt=<?= json_encode((int) $remain) ?>,bank=<?= json_encode((string) ($v['bank'] ?? '')) ?>,acc=<?= json_encode((string) ($v['acc'] ?? '')) ?>,memo=<?= json_encode(strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $cid), -10)) . ' CON LAI') ?>;
 let p=tlv('00','01')+tlv('01','12')+tlv('38',tlv('00','A000000727')+tlv('01',tlv('00',bank)+tlv('01',acc))+tlv('02','QRIBFTTA'))+tlv('53','704')+tlv('54',String(amt))+tlv('58','VN')+tlv('62',tlv('08',memo))+'6304';
 const q=qrcode(0,'M');q.addData(p+crc(p));q.make();qr.innerHTML='<div class="qr">'+q.createSvgTag(4,2)+'<div><b style="font-size:22px">'+amt.toLocaleString('vi-VN')+'đ</b><br>Nội dung: <b>'+memo+'</b><br><span class="note">Quét bằng app ngân hàng, số tiền và nội dung tự điền.</span></div></div>'}
}
</script></body></html>

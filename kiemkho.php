<?php
declare(strict_types=1);
// Trang đếm kho theo khu (chị dặn 23/12): mỗi khu kiểm riêng, đếm hoặc cân rồi ghi số.
// Vào được: chị, người có Phòng Vận hành hoặc giữ kho (mọi khu); và người đang có phiếu kiểm kho của khu đó.
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/taichinh.php';
require __DIR__ . '/app/pos.php';
require __DIR__ . '/app/viec.php';
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: SAMEORIGIN');

$u = current_user();
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if (!$u) { if ($post) { http_response_code(401); exit('{"ok":false,"error":"Cần đăng nhập"}'); } header('Location: ./'); exit; }
$boss = ($u['role'] ?? '') === 'chi' || can($u, 'phong_vanhanh') || can($u, 'quay_kho');
$wait = array_values(array_filter(kk_load()['list'], fn($x) => $x['st'] === 'wait'));
$mine = array_values(array_filter($wait, fn($x) => person_key($x['who']) === person_key((string) $u['name'])));
$allow = array_filter(KHO_KHU, fn($k) => $boss || in_array($k, array_column($mine, 'khu'), true), ARRAY_FILTER_USE_KEY);

if ($post) {
    header('Content-Type: application/json; charset=utf-8');
    $end = function (array $d, int $c = 200) { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE); if (function_exists('refresh_after_reply')) refresh_after_reply(); exit; };
    if (!csrf_ok()) $end(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
    $b = json_decode((string) file_get_contents('php://input'), true) ?: [];
    $p = (string) ($b['part'] ?? '');
    if (!isset($allow[$p])) $end(['ok' => false, 'error' => 'Khu này chưa giao cho bạn kiểm'], 403);
    try {
        $its = kho_items_of($p);
        $b['lines'] = array_values(array_filter((array) ($b['lines'] ?? []), fn($l) => isset($its[(string) ($l['m'] ?? '')])));
        // Phiếu đang mở; vào thẳng không qua phiếu thì lấy phiếu của mình, hoặc phiếu duy nhất đang chờ của khu này
        $open = array_values(array_filter($wait, fn($x) => $x['khu'] === $p)); $k = null;
        foreach ($open as $x) if ($x['id'] === ($b['k'] ?? '') && ($boss || in_array($x, $mine, true))) $k = $x;
        if (!$k) foreach ($open as $x) if (in_array($x, $mine, true)) { $k = $x; break; }
        if (!$k && $boss && count($open) === 1) $k = $open[0];
        if ($k) $b['note'] = trim('Phiếu ' . $k['id'] . '. ' . (string) ($b['note'] ?? ''));
        $row = pos_kiem_save($b + ['src' => 'vh'], giver_name($u));
        if ($k) kk_done($k['id'], $row, count($its), giver_name($u));
        $end(['ok' => true, 'kiem' => $row, 'kk' => $k['id'] ?? '']);
    } catch (RuntimeException $e) { $end(['ok' => false, 'error' => $e->getMessage()], 400); }
}
if (!$allow) { http_response_code(403); header('Content-Type: text/html; charset=utf-8'); echo '<p style="font-family:sans-serif;padding:20px">Bạn chưa có phiếu kiểm kho nào. / No counting job for you yet. <a href="./">Về trang chính</a></p>'; exit; }
$st = pos_stock(); $items = []; $all = pos_items();
foreach ($allow as $k => $x) foreach (kho_items_of($k, $all) as $id => $m) $items[] = ['m' => (string) $id, 'p' => $k, 'name' => $m['name'], 'u' => $m['su'], 'f' => $m['f'], 'chung' => $m['khu'] !== $k];
usort($items, fn($a, $b) => pos_key($a['name']) <=> pos_key($b['name']));
$data = ['parts' => array_map(fn($x) => [$x[0], $x[1]], $allow), 'p' => isset($allow[$_GET['p'] ?? '']) ? $_GET['p'] : (array_column($mine, 'khu')[0] ?? array_key_first($allow)), 'k' => (string) ($_GET['k'] ?? ''), 'items' => $items,
    'qty' => $st['qty'] ?: new stdClass(), 'done' => pos_kiem_parts_today() ?: new stdClass(), 'wait' => array_values(array_filter($wait, fn($x) => isset($allow[$x['khu']]))), 'csrf' => $_SESSION['csrf'] ?? ''];
header('Content-Type: text/html; charset=utf-8');
?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kiểm kho · Vườn Của Ngoại</title>
<style>
:root{--br:#6e2b2b;--sun:#f4ab1f;--ink:#2b1d1a;--mut:#7a6b63;--ln:#efe7dc}
*{box-sizing:border-box}body{margin:0;background:#fbf8f3;color:var(--ink);font:16px/1.45 "Be Vietnam Pro",system-ui,sans-serif;padding-bottom:84px}
header{background:var(--br);color:#fff;padding:14px 16px}header a{color:#fff;opacity:.85;text-decoration:none;font-size:14px}h1{font-size:20px;margin:4px 0 0}
main{max-width:720px;margin:0 auto;padding:12px 14px}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
button,select,input{font:inherit;color:inherit}.tabs button{border:1px solid var(--ln);background:#fff;border-radius:999px;padding:9px 14px;font-weight:600;cursor:pointer}.tabs .on{background:var(--br);color:#fff}
.box{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:12px 14px;margin-bottom:10px}.m{color:var(--mut);font-size:14px}
select,input{border:1px solid var(--ln);border-radius:10px;padding:10px;background:#fff;min-width:0}
.r{display:grid;grid-template-columns:1fr 104px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--ln)}.r input{text-align:right;width:100%}h2{font-size:16px;margin:4px 0 8px}
.b{border:0;border-radius:12px;background:var(--br);color:#fff;font-weight:700;padding:12px 16px;cursor:pointer}.b:disabled{opacity:.5}
.ok{background:#e3efd9;border-radius:10px;padding:9px 12px;margin-bottom:10px;font-size:14.5px}
footer{position:fixed;inset:auto 0 0;background:#fff;border-top:1px solid var(--ln);padding:10px 14px}footer div{max-width:720px;margin:0 auto;display:flex;gap:10px;align-items:center}footer span{flex:1}
</style></head><body><header><a href="./">‹ Về noibo</a><h1>Kiểm kho</h1></header><main id="app"></main><footer><div><span id="n" class="m"></span><button class="b" id="save">Lưu số đếm</button></div></footer>
<script>
const D=<?= json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?>;
const $=(s)=>document.querySelector(s),esc=(s)=>String(s??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val={};let P=D.p,msg='',sure=0;
const list=()=>D.items.filter((x)=>x.p===P),num=(v)=>String(v??'').trim().replace(',','.'),got=()=>list().filter((x)=>num(val[x.m])!==''&&isFinite(num(val[x.m]))&&+num(val[x.m])>=0);
const q=(n)=>(Math.round(n*1000)/1000).toLocaleString('vi-VN',{maximumFractionDigits:3}),dmy=(d)=>d.split('-').reverse().slice(0,2).join('/');
const cnt=()=>{sure=0;$('#save').textContent='Lưu số đếm / Save';$('#n').textContent=`Đã ghi ${got().length}/${list().length} món`;$('#save').disabled=!got().length;};
function draw(){const L=list(),d=D.done[P],W=D.wait.filter((x)=>x.khu===P),kg=L.some((x)=>/^(kg|lít)$/.test(x.u));
 $('#app').innerHTML=(Object.keys(D.parts).length>1?`<div class="tabs">${Object.entries(D.parts).map(([k,l])=>`<button data-p="${k}" class="${k===P?'on':''}">${esc(l[0])}${D.done[k]?' ✓':D.wait.some((x)=>x.khu===k)?' •':''}</button>`).join('')}</div>`:'')
 +(msg?`<div class="ok">${esc(msg)}</div>`:'')
 +W.map((x)=>`<div class="box"><b>Phiếu ${esc(x.id)}</b><div class="m">${esc(x.who)} kiểm · hạn ${dmy(x.due)}</div></div>`).join('')
 +(d?`<div class="ok">Hôm nay ${esc(d.by)} đã kiểm ${d.n} món lúc ${esc(d.at)}${d.lech.length?`, <b>${d.lech.length} món lệch máy</b>`:', khớp máy'}.</div>`:'')
 +`<div class="box"><h2>${esc(D.parts[P][0])} <span class="m" lang="en" style="font-weight:400">${esc(D.parts[P][1])}</span></h2><p class="m" style="margin:0 0 6px">${kg?'Món ghi kg, lít thì cân cả bao, cộng hết các chỗ để. ':''}Món không còn thì ghi 0, chưa đếm thì để trống. <span lang="en">${kg?'Weigh items shown in kg or lít. ':''}Type 0 if none left, leave blank if not counted.</span></p>${L.map((x)=>`<label class="r"><span><b>${esc(x.name)}</b><br><span class="m">máy ghi ${q((D.qty[x.m]||0)/x.f)} ${esc(x.u)}${x.chung?' · dùng chung với bếp':''}</span></span><input data-m="${esc(x.m)}" inputmode="decimal" value="${esc(val[x.m]??'')}" placeholder="${esc(x.u)}"></label>`).join('')||'<p>Kho này chưa có món nào. Vào trang Kho, bấm Thêm hàng mới.</p>'}</div>`;cnt();}
async function send(a,b){const r=await fetch('kiemkho.php?a='+a,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':D.csrf},body:JSON.stringify(b)});const j=await r.json().catch(()=>({error:'Mất mạng, thử lại giúp em'}));if(!j.ok)throw new Error(j.error);return j;}
document.addEventListener('input',(e)=>{if(e.target.dataset.m){val[e.target.dataset.m]=e.target.value;cnt();}});
document.addEventListener('click',async(e)=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.p){P=t.dataset.p;msg='';return draw();}
 if(t.id!=='save')return;const L=got(),left=list().length-L.length;
 if(left&&!sure){sure=1;t.textContent=`Còn ${left} món chưa đếm. Vẫn lưu?`;return;}
 try{t.disabled=true;const j=await send('luu',{part:P,k:D.k,lines:L.map((x)=>({m:x.m,qty:String(Math.round(+num(val[x.m])*x.f*1000)/1000)}))});
  L.forEach((x)=>{D.qty[x.m]=+num(val[x.m])*x.f;delete val[x.m];});D.done[P]=j.kiem;D.wait=D.wait.filter((x)=>x.id!==j.kk);msg='Đã lưu phiếu '+j.kiem.code+'. / Saved.';}
 catch(x){msg=x.message;}draw();scrollTo(0,0);});
draw();
</script></body></html>

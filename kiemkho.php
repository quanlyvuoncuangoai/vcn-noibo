<?php
declare(strict_types=1);
// Kiểm nguyên liệu bếp, bao bì, vật tư workshop (chị dặn 23/12): việc của Quản lý vận hành, giao cho người khác đếm được.
// Vào được: chị, người có Phòng Vận hành hoặc giữ kho; và người đang có việc giao đếm phần đó (Ghi chú có link kiemkho.php?p=…).
require __DIR__ . '/app/lib.php';
require __DIR__ . '/app/taichinh.php';
require __DIR__ . '/app/pos.php';
require __DIR__ . '/app/viec.php';
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: SAMEORIGIN');

$PARTS = array_intersect_key(POS_KIEM_PARTS, ['bep' => 1, 'baobi' => 1, 'ws' => 1]);
$u = current_user();
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if (!$u) { if ($post) { http_response_code(401); exit('{"ok":false,"error":"Cần đăng nhập"}'); } header('Location: ./'); exit; }
$boss = ($u['role'] ?? '') === 'chi' || can($u, 'phong_vanhanh') || can($u, 'quay_kho');
$jobs = []; // việc đếm chưa xong, theo phần
foreach (sheet_data(false)['tasks'] ?? [] as $t)
    if (preg_match('/kiemkho\.php\?p=(\w+)/', (string) ($t['Ghi chú'] ?? ''), $m) && isset($PARTS[$m[1]]) && !preg_match('/Hoàn thành|hủy|Chờ kiểm tra/iu', (string) ($t['Trạng thái'] ?? ''))) $jobs[$m[1]][] = $t;
$mine = fn($p) => (bool) array_filter($jobs[$p] ?? [], fn($t) => person_key((string) ($t['Người làm'] ?? '')) === person_key((string) $u['name']));
$allow = $boss ? $PARTS : array_filter($PARTS, $mine, ARRAY_FILTER_USE_KEY);
$people = $boss ? array_values(array_unique(array_map(fn($x) => (string) $x['name'], array_filter(users(), fn($x) => !empty($x['active']) && ($x['role'] ?? '') !== 'chi' && $x['name'] !== $u['name'])))) : [];
$canGive = $boss && can($u, 'giao_viec') && $people;

if ($post) {
    header('Content-Type: application/json; charset=utf-8');
    $end = function (array $d, int $c = 200) { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE); if (function_exists('refresh_after_reply')) refresh_after_reply(); exit; };
    if (!csrf_ok()) $end(['ok' => false, 'error' => 'Phiên đã cũ, tải lại trang'], 403);
    $b = json_decode((string) file_get_contents('php://input'), true) ?: [];
    $p = (string) ($b['part'] ?? '');
    if (!isset($allow[$p])) $end(['ok' => false, 'error' => 'Phần này chưa giao cho bạn đếm'], 403);
    try {
        if (($_GET['a'] ?? '') === 'giao') {
            if (!$canGive || !in_array($b['who'] ?? '', $people, true)) $end(['ok' => false, 'error' => 'Chọn người đếm trong danh sách'], 403);
            foreach ($jobs[$p] ?? [] as $t) if (($t['Người làm'] ?? '') === $b['who']) $end(['ok' => false, 'error' => $b['who'] . ' đang có việc đếm phần này rồi'], 400);
            $r = qv_add(['Bộ phận' => 'Kho & mua hàng', 'Công việc' => 'Đếm ' . mb_strtolower($PARTS[$p]) . ' / Count stock', 'Người làm' => $b['who'], 'Hạn' => pos_now()->format('d/m/Y'),
                'Kết quả cần đạt' => 'Ghi số thực tế từng món trên noibo', 'Ghi chú' => 'Mở trang đếm: kiemkho.php?p=' . $p], giver_name($u));
            $end(['ok' => true, 'code' => $r['code']]);
        }
        $ok = []; foreach (pos_kiem_items() as $x) if ($x['p'] === $p) $ok[$x['m']] = 1;
        $b['lines'] = array_values(array_filter((array) ($b['lines'] ?? []), fn($l) => isset($ok[(string) ($l['m'] ?? '')])));
        $end(['ok' => true, 'kiem' => pos_kiem_save($b, giver_name($u))]);
    } catch (RuntimeException $e) { $end(['ok' => false, 'error' => $e->getMessage()], 400); }
}
if (!$allow) { http_response_code(403); header('Content-Type: text/html; charset=utf-8'); echo '<p style="font-family:sans-serif;padding:20px">Bạn chưa được giao đếm phần nào. / No counting job for you yet. <a href="./">Về trang chính</a></p>'; exit; }
$st = pos_stock();
$data = ['parts' => $allow, 'p' => isset($allow[$_GET['p'] ?? '']) ? $_GET['p'] : array_key_first($allow), 'items' => array_values(array_filter(pos_kiem_items(), fn($x) => isset($allow[$x['p']]))),
    'qty' => $st['qty'] ?: new stdClass(), 'done' => pos_kiem_parts_today() ?: new stdClass(), 'people' => $canGive ? $people : [], 'csrf' => $_SESSION['csrf'] ?? '',
    'jobs' => array_map(fn($l) => array_values(array_map(fn($t) => (string) $t['Người làm'], $l)), array_intersect_key($jobs, $allow)) ?: new stdClass()];
header('Content-Type: text/html; charset=utf-8');
?><!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kiểm kho · Vườn Của Ngoại</title>
<style>
:root{--br:#6e2b2b;--sun:#f4ab1f;--ink:#2b1d1a;--mut:#7a6b63;--ln:#efe7dc}
*{box-sizing:border-box}body{margin:0;background:#fbf8f3;color:var(--ink);font:16px/1.45 "Be Vietnam Pro",system-ui,sans-serif;padding-bottom:84px}
header{background:var(--br);color:#fff;padding:14px 16px}header a{color:#fff;opacity:.85;text-decoration:none;font-size:14px}h1{font-size:20px;margin:4px 0 0}
main{max-width:720px;margin:0 auto;padding:12px 14px}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
button,select,input{font:inherit;color:inherit}.tabs button{border:1px solid var(--ln);background:#fff;border-radius:999px;padding:9px 14px;font-weight:600;cursor:pointer}.tabs .on{background:var(--br);color:#fff}
.box{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:12px 14px;margin-bottom:10px}.m{color:var(--mut);font-size:14px}
.give{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.give select{flex:1;min-width:140px}select,input{border:1px solid var(--ln);border-radius:10px;padding:10px;background:#fff;min-width:0}
.r{display:grid;grid-template-columns:1fr 104px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--ln)}.r input{text-align:right;width:100%}h2{font-size:16px;margin:4px 0 8px}
.b{border:0;border-radius:12px;background:var(--br);color:#fff;font-weight:700;padding:12px 16px;cursor:pointer}.b:disabled{opacity:.5}.g{background:#fff;color:var(--br);border:1px solid var(--br)}
.ok{background:#e3efd9;border-radius:10px;padding:9px 12px;margin-bottom:10px;font-size:14.5px}
footer{position:fixed;inset:auto 0 0;background:#fff;border-top:1px solid var(--ln);padding:10px 14px}footer div{max-width:720px;margin:0 auto;display:flex;gap:10px;align-items:center}footer span{flex:1}
</style></head><body><header><a href="./">‹ Về noibo</a><h1>Kiểm kho</h1></header><main id="app"></main><footer><div><span id="n" class="m"></span><button class="b" id="save">Lưu số đếm</button></div></footer>
<script>
const D=<?= json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?>;
const $=(s)=>document.querySelector(s),esc=(s)=>String(s??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val={};let P=D.p,msg='';
const list=()=>D.items.filter((x)=>x.p===P),num=(v)=>String(v??'').trim().replace(',','.'),got=()=>list().filter((x)=>num(val[x.m])!==''&&isFinite(num(val[x.m])));
const cnt=()=>{$('#n').textContent=`Đã ghi ${got().length}/${list().length} món`;$('#save').disabled=!got().length;};
function draw(){let g='';const L=list(),d=D.done[P],J=D.jobs[P]||[];
 $('#app').innerHTML=(Object.keys(D.parts).length>1?`<div class="tabs">${Object.entries(D.parts).map(([k,l])=>`<button data-p="${k}" class="${k===P?'on':''}">${esc(l)}${D.done[k]?' ✓':''}</button>`).join('')}</div>`:'')
 +(msg?`<div class="ok">${esc(msg)}</div>`:'')
 +(d?`<div class="ok">Hôm nay ${esc(d.by)} đã đếm ${d.n} món lúc ${esc(d.at)}${d.lech.length?`, <b>${d.lech.length} món lệch máy</b>: ${d.lech.slice(0,8).map((x)=>esc(x.n)+' '+x.was+' → '+x.q).join('; ')}`:', khớp máy'}.</div>`:'')
 +(D.people.length?`<div class="box give"><b>Giao người đếm</b><select id="who"><option value="">Chọn người</option>${D.people.map((p)=>`<option>${esc(p)}</option>`).join('')}</select><button class="b g" id="give">Giao</button>${J.length?`<div class="m" style="flex-basis:100%">Đang giao: ${J.map(esc).join(', ')}</div>`:''}</div>`:'')
 +`<div class="box"><p class="m" style="margin:0 0 6px">Đếm hoặc cân rồi ghi số. Món chưa đếm thì để trống. <span lang="en">Count or weigh, type the number, leave blank if not counted.</span></p>${L.map((x)=>`${x.cat!==g?`<h2 style="margin-top:12px">${esc(g=x.cat)}</h2>`:''}<label class="r"><span><b>${esc(x.name)}</b><br><span class="m">máy ghi ${+(D.qty[x.m]||0).toFixed(2)} ${esc(x.u)}</span></span><input data-m="${esc(x.m)}" inputmode="decimal" value="${esc(val[x.m]??'')}" placeholder="${esc(x.u)}"></label>`).join('')||'<p>Kho chưa có món nào ở phần này.</p>'}</div>`;cnt();}
async function send(a,b){const r=await fetch('kiemkho.php?a='+a,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':D.csrf},body:JSON.stringify(b)});const j=await r.json().catch(()=>({error:'Mất mạng, thử lại giúp em'}));if(!j.ok)throw new Error(j.error);return j;}
document.addEventListener('input',(e)=>{if(e.target.dataset.m){val[e.target.dataset.m]=e.target.value;cnt();}});
document.addEventListener('click',async(e)=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.p){P=t.dataset.p;msg='';return draw();}
 try{t.disabled=true;
  if(t.id==='give'){const who=$('#who').value;if(!who)throw new Error('Chọn người đếm');await send('giao',{part:P,who});(D.jobs[P]=D.jobs[P]||[]).push(who);msg='Đã giao '+who+' đếm. Việc hiện ở Hôm nay của bạn đó.';}
  else if(t.id==='save'){const L=got(),j=await send('luu',{part:P,lines:L.map((x)=>({m:x.m,qty:num(val[x.m])}))});L.forEach((x)=>{D.qty[x.m]=+num(val[x.m]);delete val[x.m];});D.done[P]=j.kiem;msg=D.people.length?'':'Đã lưu. Nhớ vào Việc bấm báo cáo nha. / Saved. Please report the task.';scrollTo(0,0);}
  draw();}catch(x){msg=x.message;draw();scrollTo(0,0);}});
draw();
</script></body></html>

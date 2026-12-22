<?php
declare(strict_types=1);
/**
 * Lịch cần người của vườn: noibo.vuoncuangoai.com/lichnhansu (chị dặn 22/12). Không đăng nhập, không gắn lên website; ai có link thì mở được.
 * Vận hành đặt người ở Phòng Vận hành › Điều phối việc; các bạn xem lương, yêu cầu rồi đăng ký ở đây. Logic: app/dangkyca.php.
 * Mỗi máy có một mã riêng (localStorage) để bỏ ca, tích đã xem train; máy chủ chỉ lưu bản băm.
 */
require __DIR__ . '/app/lib.php';
require_once __DIR__ . '/app/dangkyca.php';
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: private, no-store');
header('X-LiteSpeed-Cache-Control: no-cache');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    $out = function (array $d) { echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; };
    $b = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true) ?: [];
    $tok = (string) ($b['tok'] ?? '');
    $h = preg_match('/^[a-f0-9]{32}$/', $tok) ? hash('sha256', 'lns|' . $tok) : '';
    $a = (string) ($b['a'] ?? ''); $id = (string) ($b['id'] ?? '');
    try {
        $st = '';
        if ($a !== 'list') {
            if ($h === '') throw new RuntimeException('Bạn tải lại trang rồi thử lại nha.');
            lns_rate((string) ($_SERVER['REMOTE_ADDR'] ?? ''));
            if ($a === 'reg') $st = lns_register($id, (string) ($b['name'] ?? ''), (string) ($b['phone'] ?? ''), !empty($b['agree']), $h);
            elseif ($a === 'out') lns_mine($id, $h, 'out');
            elseif ($a === 'train') lns_mine($id, $h, 'train', !empty($b['done']));
            else throw new RuntimeException('Thao tác chưa đúng');
        }
        $out(['ok' => true, 'st' => $st, 'today' => ob_now()->format('Y-m-d'), 'rows' => lns_list($h)]);
    } catch (RuntimeException $e) { $out(['ok' => false, 'error' => $e->getMessage()]); }
    catch (Throwable $e) { error_log('lichnhansu: ' . $e->getMessage()); $out(['ok' => false, 'error' => 'Máy chủ đang bận, bạn thử lại sau ít phút nha.']); }
}
$data = json_encode(['today' => ob_now()->format('Y-m-d'), 'rows' => lns_list('')], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_INVALID_UTF8_SUBSTITUTE);
?><!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Đăng ký ca làm · Vườn Của Ngoại</title>
<meta property="og:title" content="Đăng ký ca làm ở Vườn Của Ngoại"><meta property="og:description" content="Bấm vào ngày, xem lương rồi đăng ký. Ai đăng ký trước được nhận trước."><meta property="og:image" content="https://noibo.vuoncuangoai.com/assets/logo.png">
<link rel="icon" href="/assets/logo.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap">
<style>:root{color-scheme:light dark;--bg:light-dark(#fff,#1d1110);--ink:light-dark(#2b1d1a,#f7ebdf);--mut:light-dark(#6d5a52,#c9b3a6);--line:light-dark(#e9dccb,#48302c);--soft:light-dark(#fdf1d8,#33201c);--card:light-dark(#fff,#281816);--br:light-dark(#6e2b2b,#f2b9a8);--ok:light-dark(#2f6b3b,#9ad6a3);--bad:light-dark(#a8322c,#ff9f94);--sun:#f4ab1f}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Be Vietnam Pro",system-ui,sans-serif;overflow-x:clip}
button,input,select,textarea{font:inherit;color:inherit}button{cursor:pointer}
:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
.in{max-width:980px;margin:auto;padding-inline:16px}
header{background:#6e2b2b;color:#fff;position:relative;overflow:hidden}header svg{position:absolute;right:0;bottom:0;height:100%;width:min(62%,520px)}
header .in{position:relative;padding-block:26px 30px;display:flex;gap:18px;align-items:center}header img{width:84px;flex:none}
h1{margin:0;font-size:clamp(30px,6vw,46px);line-height:1.08;font-weight:800;text-wrap:balance}header p{margin:8px 0 0;max-width:34ch}
main{padding-block:20px 60px}
.fl{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}.fl button,.tag{border:1.5px solid var(--line);background:var(--card);border-radius:99px;padding:9px 15px;min-height:44px;font-weight:600}.fl button[aria-pressed=true]{background:#6e2b2b;border-color:#6e2b2b;color:#fff}
h2{font-size:20px;margin:26px 0 10px}h2 small{font-weight:500;color:var(--mut);font-size:15px}
.sh{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:4px 14px;align-items:center;width:100%;text-align:left;background:var(--card);border:1.5px solid var(--line);border-radius:18px;padding:14px 16px;margin-bottom:10px}
.sh:hover{border-color:var(--sun)}.ic{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;color:#2b1512}.ic svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sh b{font-size:17px;display:block;line-height:1.3}.sh .s{color:var(--mut);font-size:14.5px}.pay{text-align:right;font-weight:800;font-size:20px;color:var(--br);line-height:1.15;white-space:nowrap}.pay small{display:block;font-size:13px;font-weight:500;color:var(--mut)}
.st{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:14px;margin-top:4px}.dots{display:flex;gap:4px}.dots i{width:14px;height:14px;border-radius:50%;border:2px solid #e39a0c}.dots i.f{background:#e39a0c}
.ok{color:var(--ok);font-weight:700}.bad{color:var(--bad);font-weight:700}.mut{color:var(--mut)}
.full{opacity:.72}
dialog{border:0;border-radius:22px;padding:0;width:min(560px,calc(100vw - 20px));max-height:92dvh;background:var(--bg);color:var(--ink)}dialog::backdrop{background:#2b1512b0}
.dh{background:var(--sun);color:#2b1512;padding:18px 20px}.dh b{font-size:23px;line-height:1.2;display:block;padding-right:52px}.x{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:50%;border:0;background:#2b151222;color:#2b1512;font-size:22px}
.big{font-size:34px;font-weight:800;line-height:1.1;margin-top:10px}.db{padding:16px 20px 20px}.db h3{font-size:16px;margin:16px 0 4px}.db h3:first-child{margin-top:0}.db ul{margin:0;padding-left:20px}
form{display:grid;gap:12px}label{display:grid;gap:4px;font-weight:600;font-size:14.5px}input,select,textarea{width:100%;min-height:46px;border:1.5px solid var(--line);border-radius:12px;padding:9px 12px;background:var(--card);font-size:16px}
.go{background:#6e2b2b;color:#fff;border:0;border-radius:14px;min-height:50px;padding:10px 20px;font-weight:700}.gh{background:none;border:1.5px solid var(--line);border-radius:12px;min-height:44px;padding:8px 14px;font-weight:600}
.box{background:var(--soft);border-radius:16px;padding:16px;margin-top:16px}.msg{margin:0;font-weight:600}

.cal{border:1.5px solid var(--line);border-radius:20px;overflow:hidden;margin-top:14px;background:var(--card)}.ch{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:var(--sun);color:#2b1512}.ch b{font-size:21px}.ch button{width:44px;height:44px;border:0;border-radius:12px;background:#2b151220;font-size:24px;line-height:1}
.g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.wd{text-align:center;font-weight:700;font-size:14px;padding:8px 0;color:var(--mut)}
.c{border:0;border-top:1px solid var(--line);border-left:1px solid var(--line);background:none;min-height:104px;padding:6px;text-align:left;display:flex;flex-direction:column;gap:4px;align-items:stretch;justify-content:flex-start}.c:nth-child(7n+1){border-left:0}
.c .d{font-weight:700;font-size:15px;width:28px;height:28px;display:grid;place-items:center;border-radius:50%}.c.t .d{background:#6e2b2b;color:#fff}.c.old,.c.out{color:var(--mut)}.c.old .d{opacity:.55}.c.sel{background:var(--soft);box-shadow:inset 0 0 0 3px var(--sun)}button.c:hover{background:var(--soft)}
.e{border-radius:7px;padding:3px 6px;color:#2b1512;font-size:13px;line-height:1.25;font-weight:600;display:flex;justify-content:space-between;gap:4px;white-space:nowrap;overflow:hidden}.e span{overflow:hidden;text-overflow:ellipsis}.e i{font-style:normal;font-weight:800;flex:none}.ck{display:flex;gap:10px;align-items:flex-start}.ck input{width:24px;min-height:24px;height:24px;flex:none;accent-color:#6e2b2b;margin:0}.tr{border-top:1px solid var(--line);margin-top:14px;padding-top:12px;display:grid;gap:10px;justify-items:start}.tr a.go{text-decoration:none;display:inline-flex;align-items:center}.e.no{background:var(--line)!important;color:var(--mut)}
.sw{display:inline-block;width:13px;height:13px;border-radius:4px;margin-right:7px;vertical-align:-1px}
.c.old,.c.out{min-height:42px}
@media(max-width:700px){.c{padding:4px 3px;align-items:center}.c:not(.old,.out){min-height:74px}.e{padding:2px 0;width:100%;justify-content:center}.e span{display:none}}
@media(max-width:560px){header svg{opacity:.28}.sh{grid-template-columns:44px minmax(0,1fr);padding:14px}.ic{width:44px;height:44px}.pay{grid-column:2;text-align:left}.pay small{display:inline;margin-left:4px}header img{width:64px}header .in{gap:12px;padding-block:20px 24px}.st{grid-column:2}}</style></head><body>
<header><svg viewBox="0 0 520 220" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle cx="400" cy="88" r="62" fill="#f4ab1f"/><path d="M60 220C150 130 280 130 360 170S480 150 520 130V220Z" fill="#8a3a33"/><path d="M200 220C290 170 400 190 520 172V220Z" fill="#3f7a45"/><path d="M448 190V104" stroke="#2b1512" stroke-width="9"/><path d="M448 112C420 60 378 74 372 96c30-8 52 0 76 16Zm0 0c-6-50 34-72 60-56-26 8-42 26-60 56Zm0 0c30-24 62-12 72 14-26-14-48-16-72-14Z" fill="#5c9a55"/></svg><div class="in"><img alt="Vườn Của Ngoại" src="/assets/logo.png"><div><h1>Đăng ký ca làm ở vườn</h1><p>Bấm vào ngày, xem lương rồi đăng ký. Ai đăng ký trước được nhận trước.</p></div></div></header>
<main class="in" id="m"></main>
<dialog id="d" aria-label="Chi tiết ca"></dialog>
<script>{
const D0=<?= $data ?>;
const $=q=>document.querySelector(q),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),vnd=n=>(+n||0).toLocaleString('vi-VN')+'đ';
const store={get(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let tok=store.get('lns_tok');if(!/^[a-f0-9]{32}$/.test(tok)){tok=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');store.set('lns_tok',tok)}
const LOOK=[[/live/i,'#f7b3a4','<rect x="7" y="2" width="10" height="16" rx="2"/><path d="M12 18v4M8 22h8M11 7l3 2.5L11 12z"/>'],[/quầy/i,'#f9cf73','<path d="M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>'],[/hnv|hoạt náo/i,'#b7dba6','<path d="M4 10v4l11 5V5zM15 9a3 3 0 0 1 0 6M7 15l1 5h3"/>'],[/trường/i,'#d9c8f0','<path d="M3 6h15l3 6v5H3zM3 12h18M9 6v6M15 6v6"/><circle cx="7.5" cy="18" r="2"/><circle cx="16.5" cy="18" r="2"/>'],[/vườn/i,'#cfe0ef','<path d="M12 21v-9M12 12c0-5-4-7-8-7 0 5 3 7 8 7zM12 14c0-4 3-6 8-6 0 4-3 6-8 6z"/>']],PAL=['#f4b6d2','#a9dcd6','#e3d0a4','#f5bd94','#c3c9d6'],STAR='<path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.5l-5.4 2.9 1.2-6L3.4 9.3l6-.7z"/>';
const look=r=>{const l=LOOK.find(x=>x[0].test(r));if(l)return[l[1],l[2]];let h=0;for(const c of String(r))h=(h*31+c.charCodeAt(0))>>>0;return[PAL[h%PAL.length],STAR]};
const pd=t=>{const a=t.split('-');return new Date(a[0],a[1]-1,a[2])},W=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'],dn=t=>{const d=pd(t);return W[d.getDay()]+', '+d.getDate()+'/'+(d.getMonth()+1)};
let rows=D0.rows,today=D0.today,ym='',sel='',f='Tất cả',busy=false;
const left=x=>x.lock?0:x.qty-x.taken,mins=t=>+t.slice(0,2)*60+ +t.slice(3),hrs=x=>Math.max(0,(mins(x.to)-mins(x.from))/60),find=i=>rows.find(x=>x.id===i),lines=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean),ul=t=>'<ul>'+lines(t).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const ico=r=>`<span class="ic" style="background:${look(r)[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${look(r)[1]}</svg></span>`;
const status=x=>x.lock?'<span class="mut">Đã khoá đăng ký</span>':left(x)>0?`<span class="ok">Còn ${left(x)} chỗ</span>`:`<span class="bad">Đủ người</span>${x.wait?`<span class="mut">${x.wait} bạn chờ</span>`:''}`;
const dots=x=>`<span class="dots" aria-hidden="true">${Array.from({length:Math.min(x.qty,12)},(_,i)=>`<i class="${i<x.taken?'f':''}"></i>`).join('')}</span>`;
const MINE='Ca của mình',ok=x=>f==='Tất cả'||(f===MINE?!!x.me:x.role===f);
const mst=x=>!x.me?'':x.me.st==='ok'?'<span class="ok">Bạn đã nhận ca</span>':x.me.st==='hold'?'<span class="ok">Đang giữ chỗ cho bạn</span>':'<span class="mut">Bạn đang chờ</span>';
const card=x=>`<button class="sh ${left(x)<1&&!x.me?'full':''}" data-o="${esc(x.id)}">${ico(x.role)}<span><b>${esc(x.name)}</b><span class="s">${esc(x.from)} đến ${esc(x.to)}</span></span><span class="pay">${vnd(x.amt)}<small>mỗi ${esc(x.unit)}</small></span><span class="st">${dots(x)}${status(x)}${mst(x)}</span></button>`;
const by=l=>[...new Set(l.map(x=>x.date))].sort().map(d=>`<h2>${dn(d)}</h2>${l.filter(x=>x.date===d).map(card).join('')}`).join('');
const box=t=>`<div class="box" style="margin-top:0"><p class="msg">${t}</p></div>`;
function pick(){const a=rows.filter(ok).filter(x=>x.date.startsWith(ym));sel=(a.find(x=>left(x)>0)||a[0]||{}).date||''}
function cal(l){const[y,m]=ym.split('-').map(Number),lead=(new Date(y,m-1,1).getDay()+6)%7,len=new Date(y,m,0).getDate(),c=[];
for(let i=0;i<Math.ceil((lead+len)/7)*7;i++){const n=i-lead+1;if(n<1||n>len){c.push('<span class="c out"></span>');continue}
const k=ym+'-'+String(n).padStart(2,'0'),a=l.filter(x=>x.date===k),fr=a.reduce((t,x)=>t+Math.max(0,left(x)),0);
c.push(`<button class="c${k===today?' t':''}${k<today?' old':''}${k===sel?' sel':''}" data-d="${k}" aria-pressed="${k===sel}" aria-label="${dn(k)}, ${a.length?a.length+' ca, còn '+fr+' chỗ':'chưa có ca'}"><span class="d">${n}</span>${a.map(x=>{const r=Math.max(0,left(x));return `<span class="e${r?'':' no'}" style="background:${look(x.role)[0]}"><span>${esc(x.role)}</span><i>${r?'còn '+r:x.lock?'khoá':'đủ'}</i></span>`}).join('')}</button>`)}
return `<div class="cal"><div class="ch"><button data-mv="-1" aria-label="Tháng trước">‹</button><b>Tháng ${m}/${y}</b><button data-mv="1" aria-label="Tháng sau">›</button></div><div class="g">${['T2','T3','T4','T5','T6','T7','CN'].map(t=>`<span class="wd">${t}</span>`).join('')}</div><div class="g">${c.join('')}</div></div>`}
function draw(){const l=rows.filter(ok),roles=[...new Set(rows.map(x=>x.role))];
$('#m').innerHTML=`<div class="fl" role="group" aria-label="Lọc ca">${['Tất cả',...roles,MINE].map(r=>`<button data-f="${esc(r)}" aria-pressed="${f===r}">${roles.includes(r)?`<span class="sw" style="background:${look(r)[0]}"></span>`:''}${esc(r)}</button>`).join('')}</div>`+
(f===MINE?by(l)||'<div class="box"><p class="msg">Máy này chưa đăng ký ca nào. Bấm Tất cả rồi chọn một ngày còn chỗ.</p></div>':cal(l)+(!rows.length?`<h2>Chưa có ca cần người</h2>${box('Vườn chưa mở ca nào. Bạn quay lại xem sau nha.')}`:sel?(by(l.filter(x=>x.date===sel))||`<h2>${dn(sel)}</h2>${box('Ngày này chưa có ca cần người.')}`):`<h2>Tháng này</h2>${box('Chưa có ca cần người. Bấm mũi tên để xem tháng sau.')}`))}
const D=$('#d');
function open(id,note=''){const x=find(id);if(!x)return D.close();const m=x.me,got=m&&m.st==='ok';
D.innerHTML=`<div class="dh"><b>${esc(x.name)}</b><button class="x" data-x aria-label="Đóng">×</button><div>${dn(x.date)}, ${esc(x.from)} đến ${esc(x.to)}</div><div class="big">${vnd(x.amt)} <span style="font-size:17px">mỗi ${esc(x.unit)}</span></div>${x.unit==='giờ'?`<div>Cả ca ${String(+hrs(x).toFixed(2)).replace('.',',')} giờ là ${vnd(Math.round(x.amt*hrs(x)))}</div>`:''}</div><div class="db">
${lines(x.bonus).length?`<h3>Thưởng</h3>${ul(x.bonus)}`:''}${lines(x.perks).length?`<h3>Quyền lợi, hỗ trợ</h3>${ul(x.perks)}`:''}${lines(x.req).length?`<h3>Yêu cầu</h3>${ul(x.req)}`:''}${lines(x.job).length?`<h3>Việc cần làm</h3>${lines(x.job).map(esc).join('<br>')}`:''}${x.hasTrain&&!got?'<h3>Train trước ca</h3>Nhận ca xong, link train hiện ngay tại đây.':''}
<h3>Đã đăng ký ${x.taken}/${x.qty}</h3>${x.who.length?x.who.map(esc).join(', '):'Chưa có ai, bạn là người đầu tiên.'}
<div class="box">${note?`<p class="msg" role="status">${note}</p>`:m?`<p class="msg">${got?'Bạn đã nhận ca này.':m.st==='hold'?'Vườn đang giữ chỗ cho bạn và sẽ gọi xác nhận.':`Bạn đứng thứ ${m.pos} trong danh sách chờ.`}</p>`:''}
${got&&x.train?`<div class="tr"><b>Xem bài train trước khi đi làm</b><a class="go" href="${esc(x.train)}" target="_blank" rel="noopener noreferrer">Mở bài train</a><label class="ck"><input type="checkbox" id="td" data-id="${esc(x.id)}"${m.tr?' checked':''}>Mình đã xem xong</label></div>`:''}
${m?(got&&x.soon?'<p style="margin:8px 0 0">Còn dưới 24 giờ, muốn bỏ ca bạn gọi vườn giúp nha.</p>':`<button class="gh" style="margin-top:12px" data-out="${esc(x.id)}">Bỏ đăng ký ca này</button>`):x.lock?'<p class="msg">Ca này đã khoá đăng ký.</p>':`<form id="rf" data-id="${esc(x.id)}"><label>Họ tên<input id="fn" autocomplete="name" required minlength="2" maxlength="60" value="${esc(store.get('lns_n'))}"></label><label>Số điện thoại<input id="fp" type="tel" inputmode="tel" autocomplete="tel" required value="${esc(store.get('lns_p'))}"></label>${lines(x.req).length?'<label class="ck"><input type="checkbox" id="fr">Mình đáp ứng các yêu cầu ở trên</label>':''}<button class="go">${left(x)>0?'Đăng ký ca này':'Vào danh sách chờ'}</button></form>`}<p class="bad" id="er" role="alert" style="margin:10px 0 0" hidden></p></div></div>`;
if(!D.open)D.showModal();if(note)$('.box .msg')?.scrollIntoView({block:'center'});else D.scrollTop=0}
const err=t=>{const e=$('#er');if(e){e.textContent=t;e.hidden=false}};
async function send(b){const r=await fetch('/lichnhansu.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...b,tok})});const j=await r.json().catch(()=>({ok:false,error:'Mạng chập chờn, bạn thử lại nha.'}));if(!j.ok)throw Error(j.error);rows=j.rows;today=j.today;if(f!=='Tất cả'&&f!==MINE&&!rows.some(x=>x.role===f))f='Tất cả';return j}
async function act(b,btn,done){if(busy)return;busy=true;if(btn)btn.disabled=true;try{const j=await send(b);draw();done(j)}catch(e){err(e instanceof TypeError?'Mất mạng, bạn thử lại nha.':e.message);if(btn)btn.disabled=false}finally{busy=false}}
document.addEventListener('submit',e=>{if(e.target.id!=='rf')return;e.preventDefault();const id=e.target.dataset.id,n=$('#fn').value.trim(),p=$('#fp').value.replace(/\D/g,'').replace(/^84/,'0');
if(n.length<2)return err('Bạn ghi họ tên giúp vườn nha.');if(!/^0\d{9}$/.test(p))return err('Số điện thoại gồm 10 số, bắt đầu bằng 0.');if($('#fr')&&!$('#fr').checked)return err('Bạn đọc yêu cầu rồi tích vào ô xác nhận nha.');
store.set('lns_n',n);store.set('lns_p',p);act({a:'reg',id,name:n,phone:p,agree:1},e.target.querySelector('.go'),j=>open(id,j.st==='ok'?'Xong rồi, bạn đã nhận ca này.':j.st==='hold'?'Vườn đã giữ chỗ cho bạn. Vì bạn đăng ký lần đầu, vườn sẽ gọi xác nhận.':`Ca đã đủ. Bạn đứng thứ ${find(id)?.me?.pos||1} trong danh sách chờ.`))});
document.addEventListener('change',e=>{if(e.target.id==='td'){const el=e.target;act({a:'train',id:el.dataset.id,done:el.checked?1:0},el,()=>{el.disabled=false})}});
document.addEventListener('click',e=>{if(e.target===D)return D.close();const b=e.target.closest('button');if(!b)return;const q=b.dataset;
if('x' in q)return D.close();if(q.o)return open(q.o);if(q.out){if(!q.sure){q.sure=1;b.textContent='Bấm lần nữa để bỏ ca';return}return act({a:'out',id:q.out},b,()=>D.close())}
if(q.f){f=q.f;if(!rows.some(x=>x.date===sel&&ok(x)))pick()}else if(q.d)sel=q.d;else if(q.mv){const[y,m]=ym.split('-'),d=new Date(+y,+m-1+ +q.mv,1);ym=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');pick()}else return;draw()});
const refresh=()=>{if(!D.open&&!busy&&!document.hidden)send({a:'list'}).then(draw).catch(()=>{})};
ym=((rows.find(x=>left(x)>0)||rows[0]||{}).date||today).slice(0,7);pick();draw();refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);
}</script></body></html>

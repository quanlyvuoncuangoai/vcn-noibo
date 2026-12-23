/* ===== Lưu trên trang (db) + AI (sample) ===== */
const S={dev:{},newprod:{},tasks:{},edits:{},prices:{},incidents:{},mkt:{},approve:{},projects:{},sopstate:{},psop:{},folders:{},plinks:{}};
let DB=null,AI=null;
const now=()=>new Date();
const fmtT=t=>{if(!t)return '';const d=new Date(t);return d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})};
const today=()=>{const d=now();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const toast=m=>{let t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2600)};
const save=async(col,id,data)=>{if(!DB){toast('Chưa lưu được: trang chưa kết nối chỗ lưu. Chị mở trang trên claude.ai nhé.');return false}
 try{const v={...data,at:Date.now()};await DB.doc(col+'/'+id).set(v);S[col][id]=v;toast('Đã lưu lúc '+fmtT(v.at)+'. Em sẽ ghi vào Product OS khi chị xác nhận.');return true}catch(e){toast('Lưu không được: '+(e.message||e));return false}};
const del=async(col,id)=>{if(!DB)return;try{await DB.doc(col+'/'+id).delete();delete S[col][id];toast('Đã xoá')}catch(e){toast('Xoá không được')}};
const busy=()=>{const a=document.activeElement;return a&&$('page').contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)};
let dirty=false;
let ALLX=null;
const applyEdits=()=>{if(!ALLX)ALLX=[...ALL];Object.entries(S.newprod).forEach(([id,v])=>{if(!byAll[id]){const o={id,name:v.name,sp:v.sp||'A',grp:v.grpName||'Ý tưởng mới',stage:v.stage||'Ý tưởng',kind:v.stage==='Đang kinh doanh'?'made':'rd',isNew:1,price:+v.price||null,cost:null,ch:'',img:'',season:'',supply:'',kiot:'',owner:'',uom:v.uom||'',note:''};ALLX.push(o);byAll[id]=o}else byAll[id].name=v.name});ALLX.forEach(p=>{if(p._st===undefined)p._st=p.stage;const e=S.edits[p.id];p.stage=e?.stage||p._st;p.deleted=!!e?.deleted});ALL.length=0;ALLX.forEach(p=>{if(!p.deleted)ALL.push(p)});
 INC.length=0;Object.values(S.incidents).forEach(i=>INC.push({sp:i.pid,type:i.kind,date:new Date(i.date||i.at).getTime(),star:i.star?+i.star:null,level:i.level,status:i.status}))};
(async()=>{try{const u=window.claude?.use;if(!u)return;
 u('sample').then(s=>{AI=s;if(AI&&!busy())route()}).catch(()=>{});
 const db=await u('db');if(!db)return;DB=db;
 Object.keys(S).forEach(col=>db.collection(col).onSnapshot(snap=>{const o={};snap.docs.forEach(d=>o[d.id]=d.data());S[col]=o;if(col==='folders')Object.entries(o).forEach(([k,v])=>{if(v&&v.id)FOLDER[k]=v.id});applyEdits();if(busy())dirty=true;else route(true)},()=>{}));
}catch(e){}})();
document.addEventListener('focusout',()=>setTimeout(()=>{if(dirty&&!busy()){dirty=false;route(true)}},300));
const aiAsk=async(prompt,btn)=>{if(!AI){toast('AI chỉ chạy khi mở trang trên claude.ai');return null}
 const o=btn.textContent;btn.disabled=true;btn.textContent='AI đang soạn…';
 try{return await AI.json(prompt)}catch(e){toast(e.code==='rate_limited'?'AI đang bận, chị thử lại sau ít phút':'AI chưa trả lời được');return null}finally{btn.disabled=false;btn.textContent=o}};

/* ===== Phân loại hàng, kho ===== */
const STOCKT={kho:'Có tồn kho (hàng hoá)',nl:'Không tồn thành phẩm, trừ kho nguyên liệu',vo:'Không có kho (vé, dịch vụ, trải nghiệm)'};
const stockType=p=>S.edits[p.id]?.stockType||(p.kind==='sku'||RESALE.has(p.id)?'kho':/^VCN-(DV-0(0[1267]|2[01]|3[2-7])|CT-|HD-|GO-0(06|08|15))/.test(p.id)||p.kind==='pkg'?'vo':'nl');
const kvStock=id=>(KVSTOCK[id]||[]).filter(x=>x[3]);
const PGRP=p=>{const c=S.edits[p.id]?.cat||S.newprod[p.id]?.cat,gc=c&&GRP.find(g=>g[0]===c);if(gc)return gc;const g=GRP.find(g=>g[2](p.id));return g&&g[0]!=='khac'?g:['khac','Khác',null]};

/* ===== Số bán theo ngày ===== */
const D0=new Date(2025,0,1);
const dIdx=s=>{const [y,m,d]=s.split('-').map(Number);return Math.round((new Date(y,m-1,d)-D0)/864e5)};
const dStr=i=>{const d=new Date(D0.getTime()+i*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const RMIN='2025-03-21',RMAX='2026-07-12';
const RQ=[['1','Tháng cuối',1],['3','3 tháng',3],['6','6 tháng',6],['12','12 tháng',12],['all','Cả kỳ',0]];
const rqFrom=n=>{if(!n)return RMIN;const d=new Date(RMAX+'T00:00:00');d.setMonth(d.getMonth()-n);d.setDate(d.getDate()+1);const s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return s<RMIN?RMIN:s};
st.rg=st.rg||{mode:'d',q:'3',from:rqFrom(3),to:RMAX};
const rng=()=>{const r=st.rg;return r.mode==='y'?[dIdx(r.y+'-01-01'),dIdx(r.y+'-12-31')]:[dIdx(r.from||RMIN),dIdx(r.to||RMAX)]};
const sumR=(id,[a,b])=>{let q=0,v=0;for(const x of DAILY.r[id]||[])if(x[0]>=a&&x[0]<=b){q+=x[1];v+=x[2]}return {q,v}};
const monthsR=(ids,[a,b])=>{const m={};for(const id of ids)for(const x of DAILY.r[id]||[])if(x[0]>=a&&x[0]<=b){const k=dStr(x[0]).slice(0,7);m[k]=(m[k]||0)+x[2]}return m};
const rngLabel=()=>{const r=st.rg;return r.mode==='y'?'Năm '+r.y+(r.y==='2026'?' (tới 12/7)':' (từ 21/3)'):'Từ '+(r.from||RMIN).split('-').reverse().join('/')+' – '+(r.to||RMAX).split('-').reverse().join('/')};
const rngCtl=()=>`<div class="tools rg"><label class="fl">Từ ngày <input type="date" id="rgf" min="${RMIN}" max="${RMAX}" value="${st.rg.from||RMIN}"></label><label class="fl">Đến ngày <input type="date" id="rgt" min="${RMIN}" max="${RMAX}" value="${st.rg.to||RMAX}"></label><div class="chips" role="group" aria-label="Chọn nhanh">${RQ.map(([k,l])=>`<button data-rgq="${k}" aria-pressed="${st.rg.q===k}">${l}</button>`).join('')}</div><span class="sub">Số KiotViet có tới 12/7/2026</span></div>`;
const barsM=m=>{const ks=Object.keys(m).sort(),mx=Math.max(1,...Object.values(m));if(!ks.length)return '<div class="empty">Không có số bán trong khoảng này.</div>';
 return `<div class="mc" style="grid-template-columns:repeat(${ks.length},minmax(0,1fr))">${ks.map(k=>`<div class="m" title="${k}: ${tr(m[k])}"><i class="y26" style="height:${m[k]/mx*100}%"></i></div>`).join('')}</div><div class="ml" style="grid-template-columns:repeat(${ks.length},minmax(0,1fr))">${ks.map(k=>`<span>${+k.slice(5)}/${k.slice(2,4)}</span>`).join('')}</div>`};

/* ===== Dự án (gốc + thêm mới) ===== */
PROJECTS.forEach((p,i)=>p.key=p.code||'P'+(i+1));
const allProj=()=>PROJECTS.filter(p=>!(S.projects[p.key]||{}).gone).concat(Object.entries(S.projects).filter(([k,v])=>v&&!v.gone&&v.t).map(([k,v])=>({key:k,code:v.code||'',t:v.t,ids:v.ids||[],tk:[],when:v.when||'',next:v.next||'',risk:v.risk||'',goal:v.goal||'',owner:v.owner||'',isNew:1})));
const projOf2=id=>{const e=S.edits[id]?.project;if(e==='none')return null;if(e)return allProj().find(p=>p.key===e)||null;return allProj().find(p=>p.ids.includes(id))};
const projIds=pr=>{const s=new Set(pr.ids);Object.entries(S.edits).forEach(([id,e])=>{if(e.project===pr.key)s.add(id);else if(e.project&&s.has(id)&&e.project!==pr.key)s.delete(id)});return [...s]};
const projPct2=pr=>{const ids=projIds(pr);if(!ids.length)return 0;const v=ids.map(i=>STEPI[byAll[i]?.stage]??0);return Math.round(v.reduce((a,b)=>a+b,0)/v.length/5*100)};

/* ===== Chờ duyệt (gốc + sửa + thêm) ===== */
APPROVE.forEach((a,i)=>a.key='A'+(i+1));
const allAppr=()=>{const L=APPROVE.map(a=>({...a,...(S.approve[a.key]||{}),key:a.key}));
 Object.entries(S.approve).forEach(([k,v])=>{if(v.custom)L.push({g:v.g||'Việc thêm',ids:v.ids||[],t:v.t,d:v.d||'',r:v.r||'',...v,key:k})});
 Object.entries(S.prices).forEach(([k,v])=>{if(!v.decision)L.push({key:'PRICE:'+k,g:'Giá mới ghi nhận trên trang',ids:[v.pid],t:'Giá mới: '+(byAll[v.pid]?.name||v.pid)+' · '+vnd(+v.price),d:`${v.type||'Giá niêm yết'} · ${v.ch||''} · từ ${v.from||'—'}${v.to?' đến '+v.to:''}. Lý do: ${v.reason||'—'}. Người đề xuất: ${v.by||'—'}.`,r:'Tài chính kiểm biên rồi chị duyệt.',price:k})});
 return L};
const pendingAppr=()=>allAppr().filter(a=>!a.decision);

/* ===== Tabs ===== */
const TABS2=[['tong','Tổng quan'],['sanpham','Sản phẩm'],['ptrien','Phát triển'],['ban','Bán hàng'],['duan','Dự án'],['mkt','Marketing'],['duyet','Chờ duyệt'],['sop','SOP & quy trình'],['audit','Audit']];
const drawTabs2=cur=>{const c=TABC();$('tabs').innerHTML=TABS2.map(([k,l])=>`<a href="#${k}"${k===cur?' aria-current="page"':''}>${l}${c[k]?`<span class="cnt">${c[k]}</span>`:''}</a>`).join('')};
const opt=(v,l,cur)=>`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(l)}</option>`;

/* ===== Tổng quan ===== */
st.gy=st.gy||'2026';
const vTong=()=>{const G={improve:[],dev:[],ready:[],good:[],off:[]};ALL.forEach(p=>!p.isComp&&G[cls(p)]&&G[cls(p)].push(p));
 const gs=grpSums(st.gy),gmx=gs[0]?.v||1,pa=pendingAppr(),mAll={};SALES.rows.forEach(r=>Object.entries(r.m).forEach(([k,v])=>mAll[k]=(mAll[k]||0)+v));
 // 18/12: ô màu như Phòng Sale (assets/phong.css)
 const K1C={'Cần cải tiến':['🛠️',9],'Đang phát triển':['🧪',5],'Sẵn sàng mở bán':['🚀',8],'Đang bán ổn':['✅',3],'Chờ chị duyệt':['✍️',4],'Dự án':['📁',7]};
 const k1=(h,v,l,c)=>{const [ic,n]=K1C[l]||['•',1];return `<a class="vp-tile vc${n}${v?'':' zero'}" href="${h}"><span class="ic">${ic}</span><b>${v}</b><span class="tn">${l}</span></a>`};
 return head('Tổng quan','')+`<div class="vp-tiles">${k1('#sanpham/improve',G.improve.length,'Cần cải tiến','var(--bad)')}${k1('#sanpham/dev',G.dev.length,'Đang phát triển','var(--sky)')}${k1('#sanpham/ready',G.ready.length,'Sẵn sàng mở bán','var(--amber)')}${k1('#sanpham/good',G.good.length,'Đang bán ổn','var(--ok)')}${k1('#duyet',pa.length,'Chờ chị duyệt','var(--bad)')}${k1('#duan',allProj().length,'Dự án','var(--moss)')}</div>
 <div class="g2 sec"><div class="card"><div class="sech"><h2>Doanh thu theo nhóm</h2><div class="chips">${['2025','2026'].map(y=>`<button data-gy="${y}" aria-pressed="${st.gy===y}">${y}</button>`).join('')}</div></div>
 <div class="hb">${gs.map(g=>`<a href="#ban/${g.k}"><span>${esc(g.t)}</span><span class="tk"><i style="width:${g.v/gmx*100}%"></i></span><b>${tr(g.v)}</b></a>`).join('')}</div><p class="small">KiotViet ${st.gy==='2026'?'tới 12/7/2026':'từ 21/3/2025'}. Bấm nhóm để xem từng món.</p></div>
 <div class="card"><div class="sech"><h2>Chờ chị duyệt</h2><a href="#duyet">Xem và xử lý →</a></div><ul class="l">${pa.slice(0,6).map(a=>`<li><div><a class="t" href="#duyet/${enc(a.key)}">${esc(a.t)}</a><div class="sub">${esc(a.g)}</div></div><span class="tag amb">Chờ</span></li>`).join('')||'<li><div class="t">Không còn việc nào chờ.</div></li>'}</ul></div></div>
 <div class="card sec"><div class="sech"><h2>Dự án đang chạy</h2><a href="#duan">Danh sách dự án →</a></div><div class="g3">${allProj().map(pr=>{const v=projPct2(pr);return `<a class="pj" href="#duan/${enc(pr.key)}"><b>${esc(pr.t)}</b><div class="prog"><i style="width:${v}%"></i></div><span>${v}% · ${esc(pr.when||'')}</span></a>`}).join('')}</div></div>
 <div class="card sec"><div class="sech"><h2>Doanh thu theo tháng</h2><a href="#ban">Bán hàng →</a></div>${monthBars(mAll)}</div>`};

/* ===== Sản phẩm: gallery + bảng ===== */
st.view=st.view||'g';st.sort=st.sort||'st';st.grp=st.grp||'';st.kho=st.kho||'';
const vSanpham=f=>{const ks=['improve','dev','ready','good','off'];f=ks.includes(f)?f:'';
 return head(f?STC[f][1]:'Tất cả sản phẩm','')+`<div class="chips" role="group" aria-label="Tình trạng"><a href="#sanpham" aria-pressed="${!f}">Tất cả · ${ALL.length}</a>${ks.map(k=>`<a href="#sanpham/${k}" aria-pressed="${f===k}"><span class="dot" style="--c:${CC[k]}"></span>${STC[k][1]} · ${ALL.filter(p=>cls(p)===k).length}</a>`).join('')}</div>
 <div class="tools" style="margin-top:12px"><input id="q" type="search" placeholder="Tìm tên hoặc mã" aria-label="Tìm sản phẩm" value="${esc(st.q)}">
 <select id="fgrp" aria-label="Nhóm">${opt('','Mọi nhóm',st.grp)}${GRP.map(g=>opt(g[0],g[0]==='khac'?'Khác':g[1],st.grp)).join('')}</select>
 <select id="fsp" aria-label="Không gian">${opt('','Mọi không gian',st.sp)}${Object.entries(SPN).map(([k,l])=>opt(k,l,st.sp)).join('')}</select>
 <select id="fkho" aria-label="Loại kho">${opt('','Mọi loại hàng',st.kho)}${Object.entries(STOCKT).map(([k,l])=>opt(k,l,st.kho)).join('')}</select>
 <select id="fsort" aria-label="Sắp xếp">${[['st','Sắp theo tình trạng'],['grp','Sắp theo nhóm'],['rev','Bán 2026 cao trước'],['mg','Biên thấp trước'],['price','Giá cao trước'],['name','Tên A–Z']].map(([k,l])=>opt(k,l,st.sort)).join('')}</select>
 <div class="chips" role="group" aria-label="Kiểu xem"><button data-view="g" aria-pressed="${st.view==='g'}">Thẻ ảnh</button><button data-view="t" aria-pressed="${st.view==='t'}">Bảng</button></div></div><div id="grid"></div>`};
const drawGrid2=f=>{const ord={improve:0,ready:1,dev:2,good:3,off:4},rev=p=>SBY[p.id]?.y['2026']?.[1]||0;
 const L=ALL.filter(p=>(!f||cls(p)===f)&&(!st.sp||p.sp===st.sp)&&(!st.grp||PGRP(p)[0]===st.grp)&&(!st.kho||stockType(p)===st.kho)&&(!st.q||(p.name+' '+p.id).toLowerCase().includes(st.q)));
 const S2={st:(a,b)=>ord[cls(a)]-ord[cls(b)]||rev(b)-rev(a),grp:(a,b)=>PGRP(a)[1].localeCompare(PGRP(b)[1])||rev(b)-rev(a),rev:(a,b)=>rev(b)-rev(a),mg:(a,b)=>(mg(a)??9)-(mg(b)??9),price:(a,b)=>(b.price||0)-(a.price||0),name:(a,b)=>a.name.localeCompare(b.name,'vi')};L.sort(S2[st.sort]);
 if(!L.length){$('grid').innerHTML='<div class="empty">Không có món nào khớp.</div>';return}
 $('grid').innerHTML=`<p class="small">${L.length} món</p>`+(st.view==='t'?`<div class="scroll card" style="padding:4px 8px"><table class="stack ptab"><thead><tr><th>Món</th><th>Nhóm</th><th>Tình trạng</th><th>Giá bán</th><th>Biên</th><th>Bán 2026</th><th>Kho</th></tr></thead><tbody>${L.map(p=>{const m=mg(p);return `<tr><td><a class="t" href="#sp/${enc(p.id)}">${esc(p.name)}</a><div class="sub">${esc(p.id)}</div></td><td>${esc(PGRP(p)[1])}</td><td>${stTag(p)}</td><td>${p.price?vnd(p.price):'—'}</td><td class="${m!=null&&m<.35?'dn':''}">${pct(m)}</td><td>${rev(p)?tr(rev(p)):'—'}</td><td>${{kho:'Có kho',nl:'Theo nguyên liệu',vo:'Không kho'}[stockType(p)]}</td></tr>`}).join('')}</tbody></table></div>`:`<div class="pgrid">${L.map(pcard).join('')}</div>`)};

/* ===== Bán hàng ===== */
st.top=st.top||'cao';
const vBan=gk=>{const R=rng(),ids=Object.keys(DAILY.r),rows=ids.map(id=>({id,...sumR(id,R)})).filter(x=>x.v>0||x.q>0),tot=rows.reduce((a,x)=>a+x.v,0);
 const gr=GRP.map(g=>({k:g[0],t:g[1],v:rows.filter(x=>grpOf({id:x.id})===g[0]).reduce((a,x)=>a+x.v,0)})).filter(g=>g.v>0).sort((a,b)=>(a.k==='khac')-(b.k==='khac')||b.v-a.v),mx=Math.max(1,...gr.map(g=>g.v));
 const nmI=id=>byAll[id]?.name||SALES.rows.find(r=>r.id===id)?.n||id.replace('KV:','KiotViet ');
 const sel=rows.filter(x=>!gk||grpOf({id:x.id})===gk);
 const cost=id=>byAll[id]?.cost,gp=x=>cost(x.id)!=null?x.v-x.q*cost(x.id):null;
 const selling=ALL.filter(p=>p.stage==='Đang kinh doanh'&&(!gk||grpOf(p)===gk)&&(DAILY.r[p.id]));
 const T={cao:{t:'Top bán chạy',L:[...sel].sort((a,b)=>b.v-a.v).slice(0,12)},cham:{t:'Top bán chậm',L:selling.map(p=>({id:p.id,...sumR(p.id,R)})).sort((a,b)=>a.v-b.v).slice(0,12)},lo:{t:'Đang lỗ',L:sel.filter(x=>gp(x)!=null&&gp(x)<0).sort((a,b)=>gp(a)-gp(b))}};
 const cur=T[st.top];
 return head('Bán hàng',`${rngLabel()} · tổng ${tr(tot)}. Số KiotViet từ 21/3/2025 tới 12/7/2026.`)+rngCtl()+
 `<div class="g2"><div class="card"><div class="sech"><h2>Theo nhóm</h2>${gk?'<a href="#ban">Bỏ lọc ×</a>':''}</div><div class="hb">${gr.map(g=>`<a href="#ban/${g.k===gk?'':g.k}"${g.k===gk?' aria-current="true"':''}><span>${esc(g.k==='khac'?'Mã khác':g.t)}</span><span class="tk"><i style="width:${g.v/mx*100}%"></i></span><b>${tr(g.v)}</b></a>`).join('')}</div></div>
 <div class="card"><h2>Theo tháng${gk?' · '+esc(GRP.find(g=>g[0]===gk)?.[1]||''):''}</h2>${barsM(monthsR(sel.map(x=>x.id),R))}</div></div>
 <div class="card sec"><div class="sech"><h2>Phân tích món</h2><div class="chips">${Object.entries(T).map(([k,v])=>`<button data-top="${k}" aria-pressed="${st.top===k}">${v.t}${k==='lo'?' · '+v.L.length:''}</button>`).join('')}</div></div>
 ${st.top==='cham'?'<p class="small">Món đang kinh doanh có doanh thu thấp nhất trong khoảng đã chọn.</p>':st.top==='lo'?'<p class="small">Doanh thu thấp hơn số lượng × giá vốn hiện tại trong Product OS.</p>':''}
 ${cur.L.length?`<div class="scroll"><table class="stack"><thead><tr><th>#</th><th>Món</th><th>Số lượng</th><th>Doanh thu</th><th>Lãi gộp ước</th></tr></thead><tbody>${cur.L.map((x,i)=>{const g=gp(x);return `<tr><td>${i+1}</td><td>${byAll[x.id]?`<a class="t" href="#sp/${enc(x.id)}/ban">${esc(nmI(x.id))}</a>`:esc(nmI(x.id))}</td><td>${Math.round(x.q).toLocaleString('vi-VN')}</td><td><b>${tr(x.v)}</b></td><td class="${g!=null&&g<0?'dn':''}">${g!=null?tr(g):'<span class="miss">chưa có giá vốn</span>'}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Không có món nào.</div>'}</div>
 <p class="small">Doanh thu theo dòng hàng, chưa trừ giảm giá trên cả hóa đơn. Bản xuất KiotViet tới 12/7/2026; chị xuất thêm từ 13/7 thì em cập nhật. Đoàn trường không bán qua KiotViet.</p>`};

/* ===== Dự án ===== */
const vDuan=key=>{if(key){const pr=allProj().find(p=>p.key===key);if(!pr)return '<a class="back" href="#duan">← Dự án</a><h1>Không thấy dự án</h1>';
  const ids=projIds(pr),tk=TASKS.filter(t=>pr.tk.includes(t[0])||ids.includes(t[4])),mn=Math.min(...ids.map(i=>STEPI[byAll[i]?.stage]??0));
  return `<a class="back" href="#duan">← Danh sách dự án</a>`+head(esc(pr.t),`${pr.code?esc(pr.code)+' · ':'Chưa có mã dự án · '}${esc(pr.when||'')}`)+
  `<div class="g2"><div class="card"><h3>Tiến độ ${projPct2(pr)}%</h3><div class="prog"><i style="width:${projPct2(pr)}%"></i></div><div class="steps">${STEPN.map((s,i)=>`<span class="${i<mn?'ok':i===mn?'on':''}">${s}</span>`).join('')}</div>
  <dl class="kv" style="margin-top:14px">${pr.goal?`<dt>Mục tiêu</dt><dd>${esc(pr.goal)}</dd>`:''}${pr.owner?`<dt>Phụ trách</dt><dd>${esc(pr.owner)}</dd>`:''}<dt>Bước tiếp</dt><dd><b>${esc(pr.next||'—')}</b></dd><dt>Vướng</dt><dd>${esc(pr.risk||'—')}</dd></dl></div>
  <div class="card"><h3>Sản phẩm trong dự án</h3><ul class="l">${ids.map(i=>prow(i)).join('')||'<li><div class="t">Chưa gắn món nào. Vào trang món, tab Dự án & task để gắn.</div></li>'}</ul></div>
  <div class="card span2"><h3>Task</h3>${taskList(ids[0]||'',tk,ids)}<p class="small">Tạo task mới ở trang từng món, tab Dự án & task.</p></div></div>`}
 return head('Dự án','Mỗi dự án gồm những món nào, đang ở bước nào. Bấm vào dòng để xem chi tiết.')+
 `<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Dự án</th><th>Sản phẩm</th><th>Tiến độ</th><th>Mốc</th><th>Vướng</th></tr></thead><tbody>${allProj().map(pr=>{const ids=projIds(pr),v=projPct2(pr);return `<tr><td><a class="t" href="#duan/${enc(pr.key)}">${esc(pr.t)}</a><div class="sub">${pr.code?esc(pr.code):'chưa có mã'}${pr.isNew?' · mới thêm trên trang':''}</div></td><td>${ids.map(i=>`<a href="#sp/${enc(i)}">${esc(byAll[i]?.name||i)}</a>`).join('<br>')||'—'}</td><td style="min-width:110px"><div class="prog"><i style="width:${v}%"></i></div>${v}%</td><td>${esc(pr.when||'—')}</td><td>${esc(pr.risk||'—')}</td></tr>`}).join('')}</tbody></table></div></div>
 <div class="g2 sec"><form class="card" id="fproj"><h2>Thêm dự án mới</h2><div class="fg"><label>Tên dự án<input id="pj_t" required></label><label>Mục tiêu (con số)<input id="pj_goal" placeholder="Ví dụ: bán 300 vé trong tháng 1"></label><label>Mốc thời gian<input id="pj_when" placeholder="Ví dụ: 1/1–31/1/2027"></label><label>Người phụ trách<input id="pj_owner"></label><label>Bước tiếp<input id="pj_next"></label></div><button class="btn" type="submit">Lưu dự án</button><p class="small">Chỉ lưu trên trang. Mã dự án chính thức do Kế hoạch tạo trong Strategy OS khi chị duyệt.</p></form>
 <div class="card"><h2>Em đề xuất để dự án chạy tốt hơn</h2><ol class="flow"><li><div><b>Mỗi dự án một con số mục tiêu</b><small>Ví dụ doanh thu, số vé, số đoàn. Hết dự án so được đạt hay không.</small></div></li><li><div><b>Một người chịu trách nhiệm</b><small>Lấy từ People OS, hiện chưa gán ai.</small></div></li><li><div><b>Mốc ngày cho từng bước</b><small>Thử, duyệt, mở bán, đo sau 30 ngày; trễ mốc thì báo đỏ.</small></div></li><li><div><b>Ngân sách gắn mã dự án</b><small>Tài chính theo dõi chi so với ngân sách.</small></div></li><li><div><b>Bài học sau 30 ngày</b><small>Ghi vào ngăn 06 của từng món.</small></div></li></ol><p class="small">Chị đồng ý thì em thêm các cột này vào form dự án.</p></div></div>`};

/* ===== Marketing ===== */
st.mk=st.mk||null;
const MST=['Ý tưởng','Chờ duyệt','Đang chạy','Xong','Dừng'];
const mkPids=m=>Array.isArray(m?.pids)&&m.pids.length?m.pids:m?.pid?[m.pid]:[];
const mktForm=(d={})=>`<form class="card" id="fmkt"><h2>${d._id?'Sửa chương trình':'Tạo chương trình marketing'}</h2><div class="fg">
 <label>Tên chương trình<input id="mk_name" required value="${esc(d.name||'')}"></label>
 <div class="full"><span class="lb">Sản phẩm trong chương trình (chọn một hoặc nhiều món đi chung)</span><input id="mk_pq" type="search" placeholder="Lọc tên món…" style="margin:4px 0"><div class="mkpick" id="mk_pids">${ALL.filter(p=>cls(p)!=='off'||mkPids(d).includes(p.id)).sort((a,b)=>(mkPids(d).includes(b.id)-mkPids(d).includes(a.id))||a.name.localeCompare(b.name,'vi')).map(p=>`<label class="rad" data-n="${esc((p.name+' '+p.id).toLowerCase())}"><input type="checkbox" value="${esc(p.id)}"${mkPids(d).includes(p.id)?' checked':''}> ${esc(p.name)}</label>`).join('')}</div></div>
 <label>Mục tiêu<input id="mk_goal" value="${esc(d.goal||'')}" placeholder="Ví dụ: 150 vé bé trong 2 tuần"></label>
 <label>Từ ngày<input type="date" id="mk_from" value="${esc(d.from||'')}"></label><label>Đến ngày<input type="date" id="mk_to" value="${esc(d.to||'')}"></label>
 <label>Kênh<input id="mk_ch" value="${esc(d.ch||'')}" placeholder="Facebook, TikTok, Zalo OA, quầy…"></label>
 <label>Ngân sách dự kiến<input id="mk_budget" inputmode="numeric" value="${esc(d.budget||'')}"></label>
 <label>Trạng thái<select id="mk_status">${MST.map(s=>opt(s,s,d.status||'Ý tưởng')).join('')}</select></label>
 <label class="full">Ý tưởng và thông điệp<textarea id="mk_idea" rows="3">${esc(d.idea||'')}</textarea></label>
 <label class="full">Việc cần làm (mỗi dòng một việc)<textarea id="mk_todo" rows="4">${esc(d.todo||'')}</textarea></label></div>
 <input type="hidden" id="mk_id" value="${esc(d._id||'')}"><div class="row"><button class="btn" type="submit">Lưu chương trình</button><button class="btn ghost" type="button" data-ai="mkt">AI soạn giúp</button><button class="btn ghost" type="button" data-mkcancel>Đóng</button></div>
 <p class="small">Ảnh đăng phải là ảnh thật; ảnh minh họa phải ghi rõ. Không tự đăng, không chạy quảng cáo khi chị chưa duyệt.</p></form>`;
const vMkt=()=>{const progs=Object.entries(S.mkt).map(([k,v])=>({...v,_id:k})).sort((a,b)=>(a.from||'').localeCompare(b.from||''));
 return head('Marketing','Chương trình bán cho từng món: mục tiêu, thời gian, kênh, việc cần làm. Gợi ý bên dưới có thể tạo thành chương trình bằng một nút.')+
 (st.mk?mktForm(st.mk):`<p><button class="btn" data-mknew>＋ Tạo chương trình</button></p>`)+
 `<section class="sec"><h2>Chương trình đã tạo</h2>${progs.length?`<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Chương trình</th><th>Sản phẩm</th><th>Thời gian</th><th>Kênh</th><th>Trạng thái</th><th></th></tr></thead><tbody>${progs.map(m=>`<tr><td><b>${esc(m.name)}</b><div class="sub">${esc(m.goal||'')}</div></td><td><a href="#sp/${enc(m.pid)}/mkt">${esc(byAll[m.pid]?.name||m.pid)}</a></td><td>${esc((m.from||'?')+' → '+(m.to||'?'))}</td><td>${esc(m.ch||'')}</td><td><span class="tag ${m.status==='Đang chạy'?'ok':m.status==='Xong'?'mute':'amb'}">${esc(m.status||'Ý tưởng')}</span></td><td><button class="lk" data-mkedit="${esc(m._id)}">Sửa</button></td></tr>`).join('')}</tbody></table></div></div>`:'<div class="empty">Chưa có chương trình nào. Bấm "Tạo chương trình" hoặc tạo từ gợi ý.</div>'}</section>
 ${PUSH.map(g=>`<section class="sec"><div class="sech"><h2 style="display:flex;align-items:center;gap:10px"><span style="width:14px;height:14px;border-radius:4px;background:${g.c};display:inline-block"></span>${esc(g.t)}</h2><span class="small">${esc(g.d)}</span></div>
 <div class="g2">${g.it.map(x=>{const p=byAll[x.id];return `<div class="card prio" style="--c:${g.c}"><a class="t" href="#sp/${enc(x.id)}/mkt" style="font-weight:700;font-size:16px;text-decoration:none">${esc(p?.name||x.id)}</a><div class="sub">${esc(x.id)}${p?.price?' · '+vnd(p.price):''}</div><p style="margin:8px 0 6px">${esc(x.why)}</p><p style="margin:0 0 8px"><b>Ý tưởng:</b> ${esc(x.idea)}</p>${g.k!=='hold'?`<button class="btn ghost" data-mkfrom="${esc(x.id)}" data-g="${g.k}">Tạo chương trình từ gợi ý</button>`:''}</div>`}).join('')}</div></section>`).join('')}`};

/* ===== Chờ duyệt ===== */
const DEC=['Duyệt','Cần sửa','Không duyệt'];
const vDuyet=key=>{const L=allAppr();
 if(key){const a=L.find(x=>x.key===key);if(!a)return '<a class="back" href="#duyet">← Chờ duyệt</a><h1>Không thấy việc này</h1>';
  return `<a class="back" href="#duyet">← Danh sách chờ duyệt</a>`+head(esc(a.t),esc(a.g))+`<div class="g2"><div class="card"><h3>Vấn đề</h3><p>${esc(a.d)}</p><h3>Em đề xuất</h3><p>${esc(a.r)}</p>${a.ids.filter(i=>byAll[i]).map(i=>`<a class="btn ghost" style="margin:0 6px 6px 0" href="#sp/${enc(i)}/gia">${esc(byAll[i].name)}</a>`).join('')}${a.href?`<a class="btn ghost" href="${a.href}">Xem bản nháp</a>`:''}</div>
  <form class="card" id="fdec" data-key="${esc(key)}"><h3>Chị xử lý</h3>${a.decision?`<p><span class="tag ${a.decision==='Duyệt'?'ok':a.decision==='Không duyệt'?'bad':'amb'}">${esc(a.decision)}</span> lúc ${fmtT(a.at)}</p>`:''}
  <div class="chips" role="group" aria-label="Quyết định">${DEC.map(d=>`<label class="rad"><input type="radio" name="dec" value="${d}"${a.decision===d?' checked':''}> ${d}</label>`).join('')}</div>
  <div class="fg"><label class="full">Ghi chú của chị<textarea id="dec_note" rows="3">${esc(a.note||'')}</textarea></label></div>
  <details${a.custom?' open':''}><summary>Sửa nội dung việc</summary><div class="fg"><label class="full">Tên việc<input id="dec_t" value="${esc(a.t)}"></label><label class="full">Vấn đề<textarea id="dec_d" rows="3">${esc(a.d)}</textarea></label><label class="full">Đề xuất<textarea id="dec_r" rows="2">${esc(a.r)}</textarea></label></div></details>
  <div class="row"><button class="btn" type="submit">Lưu</button>${a.decision?'<button class="btn ghost" type="button" data-undo>Mở lại việc</button>':''}</div><p class="small">Duyệt xong em ghi vào Product OS và báo lại chị.</p></form></div>`}
 const pend=L.filter(a=>!a.decision),done=L.filter(a=>a.decision);
 const row=a=>`<tr><td><a class="t" href="#duyet/${enc(a.key)}">${esc(a.t)}</a><div class="sub">${esc(a.d).slice(0,110)}${a.d.length>110?'…':''}</div></td><td>${esc(a.g)}</td><td>${a.decision?`<span class="tag ${a.decision==='Duyệt'?'ok':a.decision==='Không duyệt'?'bad':'amb'}">${esc(a.decision)}</span>`:'<span class="tag amb">Chờ</span>'}</td></tr>`;
 const changes=[...Object.entries(S.edits).map(([k,v])=>[k,'Sửa món: '+(byAll[k]?.name||k),v.at]),...Object.values(S.incidents).map(v=>[v.pid,'Sự cố: '+(byAll[v.pid]?.name||v.pid),v.at]),...Object.values(S.tasks).map(v=>[v.pid,'Task mới: '+v.t,v.at]),...Object.values(S.psop).length?[[null,Object.keys(S.psop).length+' SOP món đã sửa',Math.max(...Object.values(S.psop).map(x=>x.at))]]:[]];
 return head('Chờ duyệt','Bấm vào việc để xem vấn đề và xử lý: Duyệt, Cần sửa hoặc Không duyệt, kèm ghi chú.')+
 `<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Việc</th><th>Nhóm</th><th>Trạng thái</th></tr></thead><tbody>${pend.map(row).join('')||'<tr><td colspan="3">Không còn việc nào chờ.</td></tr>'}</tbody></table></div></div>
 <div class="g2 sec"><form class="card" id="fnewap"><h2>Thêm việc cần duyệt</h2><div class="fg"><label class="full">Tên việc<input id="na_t" required></label><label class="full">Vấn đề<textarea id="na_d" rows="2"></textarea></label><label>Nhóm<input id="na_g" value="Việc thêm"></label><label>Món liên quan<select id="na_p">${opt('','Không có','')}${ALL.map(p=>opt(p.id,p.name,'')).join('')}</select></label></div><button class="btn" type="submit">Thêm</button></form>
 <div class="card"><h2>Đang chờ người khác</h2><ul class="l">${WAIT.map(w=>`<li><div><div class="t">${esc(w.t)}</div><div class="sub">${esc(w.who)}</div></div><span class="tag sky">Đang chờ</span></li>`).join('')}</ul></div></div>
 ${done.length?`<section class="sec"><h2>Đã xử lý</h2><div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Việc</th><th>Nhóm</th><th>Kết quả</th></tr></thead><tbody>${done.map(row).join('')}</tbody></table></div></div></section>`:''}
 <section class="sec"><h2>Thay đổi trên trang chờ ghi vào Product OS</h2>${changes.length?`<ul class="l card">${changes.sort((a,b)=>b[2]-a[2]).map(c=>`<li><div>${c[0]?`<a class="t" href="#sp/${enc(c[0])}">${esc(c[1])}</a>`:`<div class="t">${esc(c[1])}</div>`}</div><span class="sub">${fmtT(c[2])}</span></li>`).join('')}</ul>`:'<div class="empty">Chưa có thay đổi nào.</div>'}</section>`};

/* ===== SOP & quy trình ===== */
const SST=['Nháp','Đang áp dụng','Cần sửa'];
const sopOf=i=>{const b=SOPS[i],o=S.sopstate['S'+i]||{};return {...b,status:o.status||'Nháp',owner:o.owner||'',note:o.note||'',stepsTxt:o.steps,at:o.at,s:o.steps?o.steps.split('\n').filter(Boolean).map(l=>{const [a,...r]=l.split(':');return [a.trim(),r.join(':').trim()]}):b.s}};
const vSop=i=>{if(i!=null&&i!==''&&SOPS[+i]){const s=sopOf(+i);i=+i;
  return `<a class="back" href="#sop">← SOP & quy trình</a>`+head(esc(s.t),esc(s.d))+`<div class="g2"><div class="card"><h3>Các bước</h3>${s.s?`<ol class="flow">${s.s.map(x=>`<li><div><b>${esc(x[0])}</b><small>${esc(x[1]||'')}</small></div></li>`).join('')}</ol>`:''}
  ${s.ck?CKN.map((n,j)=>`<div class="chk"><span class="d ${MAND[j]?'miss':'na'}">${MAND[j]?'!':'–'}</span><div>${esc(n)}${MAND[j]?' <span class="tag bad">bắt buộc</span>':' <span class="tag mute">nếu cần</span>'}</div></div>`).join(''):''}
  ${s.folder?`<div class="tree"><b>05. Hồ sơ từng sản phẩm</b><div><b>VCN-xx-000 · Tên món</b></div>${SUB.map(x=>`<div style="margin-left:22px">${esc(x)}</div>`).join('')}</div><p class="small">Đặt tên file: mã món · loại · ngày.</p>`:''}</div>
  <form class="card" id="fsop" data-i="${i}"><h3>Xử lý quy trình</h3><div class="fg"><label>Trạng thái<select id="sp_st">${SST.map(x=>opt(x,x,s.status)).join('')}</select></label><label>Người chịu trách nhiệm<input id="sp_ow" value="${esc(s.owner)}"></label>
  ${s.ck||s.folder?'':`<label class="full">Sửa các bước (mỗi dòng "Bước: mô tả")<textarea id="sp_steps" rows="7">${esc(s.stepsTxt||(s.s||[]).map(x=>x[0]+': '+x[1]).join('\n'))}</textarea></label>`}
  <label class="full">Ghi chú<textarea id="sp_note" rows="2">${esc(s.note)}</textarea></label></div><div class="row"><button class="btn" type="submit">Lưu</button></div>${s.at?`<p class="small">Sửa lần cuối ${fmtT(s.at)}</p>`:''}</form></div>`}
 return head('SOP & quy trình','Mỗi quy trình một dòng. Bấm vào để xem các bước, sửa bước, đổi trạng thái và giao người chịu trách nhiệm.')+
 `<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Quy trình</th><th>Số bước</th><th>Người chịu trách nhiệm</th><th>Trạng thái</th></tr></thead><tbody>${SOPS.map((b,i)=>{const s=sopOf(i);return `<tr><td><a class="t" href="#sop/${i}">${esc(s.t)}</a><div class="sub">${esc(s.d)}</div></td><td>${s.s?s.s.length:s.ck?CKN.length:'—'}</td><td>${s.owner?esc(s.owner):'<span class="miss">Chưa giao</span>'}</td><td><span class="tag ${s.status==='Đang áp dụng'?'ok':s.status==='Cần sửa'?'bad':'amb'}">${esc(s.status)}</span></td></tr>`}).join('')}
 <tr><td><a class="t" href="#sanpham">SOP riêng của từng món</a><div class="sub">Mở trang món, tab SOP để viết hoặc nhờ AI soạn theo mẫu 8 mục.</div></td><td>8</td><td>—</td><td><span class="tag cream">${Object.keys(S.psop).length} món đã có</span></td></tr></tbody></table></div></div>`};

const pageTasks=ids=>Object.entries(S.tasks).filter(([k,v])=>ids.includes(v.pid));
const taskList=(id,tk,ids=[id])=>{const nt=pageTasks(ids);if(!tk.length&&!nt.length)return `<div class="empty">Chưa có task ghi <span class="note">SP: ${esc(id)}</span>.</div>`;
 return '<ul class="l">'+tk.map(t=>`<li><div><div class="t">${esc(t[1])}</div><div class="sub">${esc(t[0])} · ${esc(t[2])} · hạn ${esc(t[3])}</div></div><span class="tag cream">Task OS</span></li>`).join('')+nt.map(([k,v])=>`<li><div><div class="t">${esc(v.t)}</div><span class="note">SP: ${esc(v.pid)} ${esc(byAll[v.pid]?.name||'')}</span><div class="sub">${esc(v.kind||'')} · ${esc(v.who||'chưa giao')} · hạn ${esc(v.due||'—')}${v.note?' · '+esc(v.note):''}</div></div><span class="tag amb">Chờ vào Task OS</span></li>`).join('')+'</ul>'};
/* ===== Trang sản phẩm ===== */
const vSp=(id,tab)=>{const p=byAll[id];if(!p)return `<a class="back" href="#sanpham">← Tất cả sản phẩm</a><h1>Không thấy sản phẩm này</h1>`;
 tab=PT.some(t=>t[0]===tab)?tab:'tong';const k=cls(p),m=mg(p),s=SBY[id],pr=projOf2(id),cf=CONF.filter(c=>c.id===id);
 const ninc=INC.filter(i=>i.sp===id).length;
 return `<a class="back" href="#sanpham/${k}">← ${STC[k][1]}</a>
 <div class="phero">${picOf(p,0)}<div class="info"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${stTag(p)}<span class="tag cream">${esc(p.stage||'Chưa ghi bước')}</span></div><h1>${esc(p.name)}</h1><p class="lead">${esc(id)} · ${esc(SPN[p.sp]||'')} · ${esc(PGRP(p)[1])}${p.uom?' · '+esc(p.uom):''}</p>
 <div class="mini"><div><b>${p.price?vnd(p.price):'—'}</b><span>Giá bán</span></div><div class="${m!=null&&m<.35?'hot':''}"><b>${pct(m)}</b><span>Biên lời</span></div><div><b>${s&&s.y['2026']?tr(s.y['2026'][1]):'—'}</b><span>Bán 2026</span></div><div><b style="font-size:15px">${pr?esc(pr.t):'—'}</b><span>Dự án</span></div></div></div></div>
 <nav class="stabs" aria-label="Mục của sản phẩm">${PT.map(([t,l])=>`<a href="#sp/${enc(id)}/${t}"${t===tab?' aria-current="page"':''}>${l}${t==='gia'&&cf.length||t==='review'&&ninc?'<span class="d"></span>':''}</a>`).join('')}</nav><div id="sptab">${SPV2[tab](p)}</div>`};
const compRows=p=>{const e=S.edits[p.id]?.comps;if(e)return e;
 if(BOM[p.id])return BOM[p.id].map(r=>({n:r[0],q:r[1],u:r[2],t:r[3],c:r[4],ncc:r[5]}));
 if(RESALE.has(p.id))return [{n:p.name,q:1,u:p.uom||'',t:'Hàng mua về bán lại',c:p.cost,ncc:'Chưa ghi NCC'}];
 const c=COMP[p.id];if(c)return c.map(x=>Array.isArray(x)?{n:byAll[x[0]]?.name||x[1],ref:x[0],q:1,u:'',t:'Món trong gói',c:byAll[x[0]]?.cost??null,ncc:'Vườn'}:{n:x,q:1,u:'',t:'',c:null,ncc:p.supply&&/Hương Đồng Quê/.test(p.supply)&&!/Trái cây/.test(x)?'Hương Đồng Quê':/Trái cây/.test(x)?'Vườn':''});
 if(p.isComp&&typeof p.hdMat==="string")return p.hdMat.split(';').map(x=>({n:x.trim(),q:'',u:'',t:'Vật tư',c:null,ncc:'Chưa ghi NCC'}));
 return []};
st.ce=null;
const costOf=(rows,cs)=>{const m=rows.reduce((a,r)=>a+(+String(r.c).replace(/[^\d.]/g,'')||0),0),l=m*(+cs.loss||0)/100,lab=+cs.labor||0,base=m+l+lab,o=base*(+cs.ovh||0)/100,full=base+o,tg=Math.min(95,+cs.tg||35)/100;return {m,l,lab,o,full,sug:full?Math.ceil(full/(1-tg)/1000)*1000:0,tg}};
const costOut=(p,rows,cs)=>{const c=costOf(rows,cs),pm=p.price&&c.full?(p.price-c.full)/p.price:null;
 return `<div class="mini"><div><b>${vnd(c.m)}</b><span>Thành phần</span></div><div><b>${vnd(c.l+c.lab+c.o)}</b><span>Hao hụt, nhân công, chung</span></div><div><b>${vnd(c.full)}</b><span>Giá vốn đầy đủ</span></div><div><b>${vnd(c.sug)}</b><span>Giá bán đề xuất (biên ${Math.round(c.tg*100)}%)</span></div><div class="${pm!=null&&pm<c.tg?'hot':''}"><b>${pct(pm)}</b><span>Biên ở giá hiện tại ${p.price?vnd(p.price):'—'}</span></div></div><p class="small">Giá vốn trong Product OS hiện ghi ${p.cost!=null?vnd(p.cost):'chưa có'}. Giá đề xuất chỉ để tham khảo; đổi giá thật phải qua tạo phiên bản giá và chị duyệt.</p>`};
const csOf=p=>({loss:0,labor:0,ovh:0,tg:35,...(S.edits[p.id]?.cost||{})});
const compEditor=p=>{const rows=st.ce&&st.ce.id===p.id?st.ce.rows:compRows(p),cs=st.ce&&st.ce.id===p.id&&st.ce.cs||csOf(p);
 return `<form class="card span2" id="fcomp" data-id="${esc(p.id)}"><div class="sech"><h3>Thành phần và nhà cung cấp</h3><button class="btn ghost" type="button" data-ai="comp">AI gợi ý thành phần</button></div>
 <div class="scroll"><table class="ce"><thead><tr><th>Thành phần</th><th>Lượng</th><th>ĐVT</th><th>Loại</th><th>Nhà cung cấp</th><th>Link nhà cung cấp</th><th>Chi phí</th><th></th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-i="${i}"><td><input aria-label="Thành phần" data-f="n" value="${esc(r.n||'')}" list="dl-sp"></td><td><input aria-label="Lượng" data-f="q" value="${esc(r.q??'')}" inputmode="decimal" style="width:5em"></td><td><input aria-label="Đơn vị" data-f="u" value="${esc(r.u||'')}" style="width:6em"></td><td><input aria-label="Loại" data-f="t" value="${esc(r.t||'')}" list="dl-t" style="width:9em"></td><td><input aria-label="Nhà cung cấp" data-f="ncc" value="${esc(r.ncc||'')}" list="dl-ncc"></td><td class="lkcell"><input aria-label="Link nhà cung cấp" data-f="link" type="url" value="${esc(r.link||'')}" placeholder="https://…" style="width:12em">${/^https?:\/\//.test(r.link||'')?`<a href="${esc(r.link)}" target="_blank" rel="noopener" aria-label="Mở link">↗</a>`:''}</td><td><input aria-label="Chi phí" data-f="c" value="${esc(r.c??'')}" inputmode="numeric" style="width:7em"></td><td><button type="button" class="lk" data-rm="${i}" aria-label="Xoá dòng">✕</button></td></tr>`).join('')}</tbody></table></div>
 <datalist id="dl-sp">${ALL.map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist><datalist id="dl-t">${['Nguyên liệu','Bao bì','Vật tư','Pha chế','Món đặt ngoài','Hàng mua về bán lại','Món trong gói','Dịch vụ đối tác'].map(x=>`<option value="${x}">`).join('')}</datalist><datalist id="dl-ncc">${['Vườn','Hương Đồng Quê','Bách Hóa Xanh','Windmill','Tương Bình Hiệp','Chưa ghi NCC'].map(x=>`<option value="${x}">`).join('')}</datalist>
 <div class="row"><button class="btn ghost" type="button" data-add>＋ Thêm dòng</button></div>
 <h3 style="margin-top:16px">Tính giá vốn và giá bán đề xuất</h3><div class="fg cost"><label>Hao hụt (%)<input id="cs_loss" inputmode="decimal" value="${esc(cs.loss)}"></label><label>Nhân công mỗi ${esc(p.uom||'phần')} (đ)<input id="cs_labor" inputmode="numeric" value="${esc(cs.labor)}"></label><label>Chi phí chung (%)<input id="cs_ovh" inputmode="decimal" value="${esc(cs.ovh)}"></label><label>Biên mục tiêu (%)<input id="cs_tg" inputmode="decimal" value="${esc(cs.tg)}"></label></div>
 <div id="cs_out">${costOut(p,rows,cs)}</div>
 <div class="row"><button class="btn" type="submit">Lưu thành phần và cách tính</button></div>
 <p class="small"> Nguồn ban đầu: 22_DB_BOM và 21_DB_Materials; phần lớn nguyên liệu chưa ghi nhà cung cấp, chị điền giúp em.${S.edits[p.id]?.comps?' Đã sửa trên trang '+fmtT(S.edits[p.id].at)+'.':''}</p></form>`};
const readCS=()=>({loss:V('cs_loss'),labor:V('cs_labor'),ovh:V('cs_ovh'),tg:V('cs_tg')});
const readCE=()=>[...document.querySelectorAll('#fcomp tbody tr')].map(tr=>{const o={};tr.querySelectorAll('[data-f]').forEach(i=>o[i.dataset.f]=i.value);return o});
const SPV2={
 tong:p=>{const id=p.id,k=cls(p),R=reasons(p),t=TRIAL[id],rd=READY.find(r=>r.id===id),e=S.edits[id]||{},kv=kvStock(id),tp=stockType(p);
  return `<div class="g2"><form class="card" id="fstage" data-id="${esc(id)}"><h3>Tình trạng</h3>${k==='improve'?`<p style="margin-top:0">${stTag(p)} vì: ${R.map(esc).join(' · ')}</p>`:''}
  <div class="fg"><label>Bước hiện tại<select id="sg">${STAGES.map(s=>opt(s,s,p.stage)).join('')}</select></label><label class="full">Ghi chú<textarea id="sg_note" rows="2">${esc(e.note||'')}</textarea></label></div><div class="row"><button class="btn" type="submit">Lưu tình trạng</button></div>
  ${e.stage&&e.stage!==p._st?`<p class="small">Đổi từ "${esc(p._st||'trống')}" sang "${esc(e.stage)}" lúc ${fmtT(e.at)}. Chờ ghi vào Product OS.</p>`:''}
  ${t?`<dl class="kv" style="margin-top:12px"><dt>Mục tiêu thử</dt><dd>${esc(t.g)}</dd><dt>Kết quả</dt><dd>${esc(t.r)}</dd><dt>Bước tiếp</dt><dd><b>${esc(t.n)}</b></dd></dl>`:''}${p.note?`<p class="small">${esc(p.note)}</p>`:''}</form>
  <form class="card" id="fkho" data-id="${esc(id)}"><h3>Kho</h3><div class="fg"><label class="full">Loại hàng<select id="kt">${Object.entries(STOCKT).map(([k2,l])=>opt(k2,l,tp)).join('')}</select></label></div>
  ${tp==='kho'?(kv.length?`<dl class="kv"><dt>KiotViet 23/10</dt><dd><b>${kv.map(x=>x[1]).reduce((a,b)=>a+b,0).toLocaleString('vi-VN')}</b> ${esc(p.uom||'')} ${kv.some(x=>x[1]<0)?'<span class="tag bad">số âm, cần kiểm kho</span>':''}</dd></dl>`:'<p class="small">Chưa thấy mã KiotViet để lấy số tồn.</p>'):tp==='vo'?`<p class="small">Không có kho.${kv.some(x=>x[2])?' <b>KiotViet đang bật "quản lý tồn kho" cho mã này</b> nên số tồn ra '+kv[0][1].toLocaleString('vi-VN')+', số này không có nghĩa. Nên tắt quản lý tồn kho trên KiotViet.':''}</p>`:'<p class="small">Không giữ tồn thành phẩm; kho tính ở nguyên liệu (xem tab Giá & thành phần).</p>'}
  <div class="row"><button class="btn" type="submit">Lưu loại hàng</button></div><p class="small">Số tồn, nhập, xuất xem ở trang Kho & cung ứng riêng (sẽ nối sau). Trang sản phẩm chỉ đọc số.</p></form>
  <div class="card"><h3>Bán ở đâu, khi nào</h3><dl class="kv"><dt>Kênh</dt><dd>${esc([...(p.ch||'')].map(c=>CH[c]).filter(Boolean).join(', '))||'<span class="miss">Chưa ghi</span>'}</dd><dt>Mùa bán</dt><dd>${esc(p.season||'')||'<span class="miss">Chưa ghi</span>'}</dd><dt>Mã KiotViet</dt><dd>${esc(p.kiot||'')||'<span class="miss">Chưa có</span>'}</dd><dt>Nguồn cung</dt><dd>${esc(p.supply||'')||'—'}</dd></dl></div>
  ${rd?`<div class="card"><h3>Checklist mở bán</h3>${CKN.map((n,i)=>`<div class="chk"><span class="d ${rd.c[i]}">${D[rd.c[i]]}</span><div><b>${esc(n)}</b><div class="small">${esc(rd.m[i])}</div></div></div>`).join('')}</div>`:''}</div>`},
 gia:p=>{const id=p.id,pv=PV.filter(v=>v[0]===id),np=Object.entries(S.prices).filter(([k,v])=>v.pid===id),cf=CONF.filter(c=>c.id===id),ui=usedIn(id);
  return `<div class="g2"><div class="card"><h3>Giá và biên</h3>${p.price?`<dl class="kv"><dt>Giá bán</dt><dd><b>${vnd(p.price)}</b></dd><dt>Giá vốn</dt><dd>${p.cost!=null?vnd(p.cost):'<span class="miss">Chưa có</span>'}</dd><dt>Biên</dt><dd><b>${pct(mg(p))}</b></dd></dl>`:''}${marginBar(p)}${cf.map(c=>`<p class="warn"><b>Giá lệch.</b> ${esc(c.t)}. <span class="small">Nguồn: ${esc(c.src)}.</span></p>`).join('')}
  ${ui.length?`<h3 style="margin-top:14px">Nằm trong gói</h3><ul class="l">${ui.map(u=>`<li><a class="t" href="#sp/${enc(u.id)}">${esc(u.name)}</a><span class="tag">${vnd(u.price)}</span></li>`).join('')}</ul>`:''}</div>
  <div class="card"><h3>Các phiên bản giá</h3><div class="scroll"><table class="stack"><thead><tr><th>Loại · kênh</th><th>Giá</th><th>Hiệu lực</th><th>Trạng thái</th></tr></thead><tbody>${pv.map(v=>`<tr><td>${esc(v[1])} · ${esc(v[2])}</td><td>${vnd(v[3])}</td><td>${esc(v[4]||'—')}${v[5]?' → '+esc(v[5]):''}</td><td><span class="tag ${v[6]==='Đã duyệt'?'ok':v[6]==='Xung đột'?'bad':v[6]==='Hết hiệu lực'?'mute':'amb'}">${esc(v[6])}</span></td></tr>`).join('')}${np.map(([k,v])=>`<tr><td>${esc(v.type)} · ${esc(v.ch)}<div class="sub">Ghi nhận ${fmtT(v.at)} · ${esc(v.by||'')} · ${esc(v.reason||'')}</div></td><td>${vnd(+v.price)}</td><td>${esc(v.from||'—')}${v.to?' → '+esc(v.to):''}</td><td><span class="tag ${v.decision==='Duyệt'?'ok':v.decision?'bad':'amb'}">${esc(v.decision||'Chờ duyệt')}</span></td></tr>`).join('')}${!pv.length&&!np.length?'<tr><td colspan="4">Chưa có phiên bản giá nào.</td></tr>':''}</tbody></table></div>
  <details><summary>＋ Tạo phiên bản giá mới</summary><form id="fprice" data-id="${esc(id)}"><div class="fg"><label>Loại giá<select id="pr_type">${['Giá niêm yết','Giá khuyến mãi','Giá trong combo','Giá đoàn','Giá thử nghiệm','Giá sàn TMĐT'].map(x=>opt(x,x,'')).join('')}</select></label><label>Kênh<input id="pr_ch" value="Tại Vườn"></label><label>Giá (đ)<input id="pr_price" inputmode="numeric" required></label><label>Từ ngày<input type="date" id="pr_from"></label><label>Đến ngày<input type="date" id="pr_to"></label><label>Người đề xuất<input id="pr_by"></label><label class="full">Lý do<textarea id="pr_reason" rows="2"></textarea></label></div><button class="btn" type="submit">Ghi nhận giá mới</button><p class="small">Giá mới vào danh sách Chờ duyệt. Không đổi giá thật khi chưa duyệt.</p></form></details></div>
  ${compEditor(p)}</div>`},
 duan:p=>{const id=p.id,pr=projOf2(id),tk=tasksOf(id).concat(pr?TASKS.filter(t=>pr.tk.includes(t[0])&&t[4]!==id):[]),cur=S.edits[id]?.project||(pr?pr.key:'none');
  return `<div class="g2"><form class="card" id="fpj" data-id="${esc(id)}"><h3>Thuộc dự án</h3><div class="fg"><label class="full">Chọn dự án<select id="pj_sel">${opt('none','Không thuộc dự án',cur)}${allProj().map(x=>opt(x.key,x.t+(x.code?' · '+x.code:''),cur)).join('')}${opt('__new','＋ Thêm dự án mới…',cur)}</select></label><label class="full" id="pj_newwrap" hidden>Tên dự án mới<input id="pj_new"></label></div><div class="row"><button class="btn" type="submit">Lưu</button>${pr?`<a class="btn ghost" href="#duan/${enc(pr.key)}">Mở dự án</a>`:''}</div>
  ${pr?`<dl class="kv" style="margin-top:12px"><dt>Mốc</dt><dd>${esc(pr.when||'—')}</dd><dt>Bước tiếp</dt><dd>${esc(pr.next||'—')}</dd></dl>`:''}</form>
  <div class="card"><h3>Task</h3>${taskList(id,tk)}</div>
  <form class="card span2" id="ftask" data-id="${esc(id)}"><h3>＋ Tạo task cho món này</h3><div class="fg"><label class="full">Việc cần làm<input id="tk_t" required placeholder="Ví dụ: Nấu thử 3 phần, cân định lượng, chụp ảnh thật"></label><label>Người làm<input id="tk_who"></label><label>Hạn<input type="date" id="tk_due"></label><label>Loại việc<select id="tk_kind">${['Phát triển','Thử nghiệm','Chụp ảnh','Giá & định mức','Marketing','Vận hành','Sửa lỗi'].map(x=>opt(x,x,'')).join('')}</select></label><label class="full">Ghi chú<input id="tk_note"></label></div><p class="small">Ghi chú tự kèm <span class="note">SP: ${esc(id)} ${esc(p.name)}</span>. Task lưu trên trang, em đưa vào Task OS (nguồn quản lý việc duy nhất) khi ghi đợt.</p><button class="btn" type="submit">Tạo task</button></form></div>`},
 ban:p=>{const R=rng(),x=sumR(p.id,R),c=p.cost,gp=c!=null?x.v-x.q*c:null;
  const prevR=st.rg.mode==='y'?[dIdx((+st.rg.y-1)+'-01-01'),dIdx((+st.rg.y-1)+'-12-31')]:[R[0]-365,R[1]-365],px=sumR(p.id,prevR);
  return rngCtl()+`<div class="card"><h3>${rngLabel()}</h3>${DAILY.r[p.id]?`<div class="mini"><div><b>${Math.round(x.q).toLocaleString('vi-VN')}</b><span>Số lượng</span></div><div><b>${tr(x.v)}</b><span>Doanh thu</span></div><div class="${gp!=null&&gp<0?'hot':''}"><b>${gp!=null?tr(gp):'—'}</b><span>Lãi gộp ước</span></div><div><b>${tr(px.v)}</b><span>Cùng kỳ năm trước · ${delta(px.v,x.v)}</span></div></div><h3 style="margin-top:16px">Theo tháng</h3>${barsM(monthsR([p.id],R))}`:`<div class="empty">Không có dòng bán nào trên KiotViet.${p.ch&&p.ch.includes('T')?' Chương trình trường không bán qua KiotViet.':''}</div>`}
  <p class="small">Lãi gộp ước = doanh thu trừ số lượng × giá vốn hiện tại. Doanh thu chưa trừ giảm giá trên cả hóa đơn.</p></div>`},
 review:p=>{const L=Object.entries(S.incidents).filter(([k,v])=>v.pid===p.id).sort((a,b)=>(b[1].date||'').localeCompare(a[1].date||''));
  return `<div class="g2"><div class="card"><h3>Sự cố và review của món</h3>${L.length?`<ul class="l">${L.map(([k,v])=>`<li><div><div class="t">${esc(v.kind)}${v.star?' · '+esc(v.star)+' sao':''} · ${esc(v.date||'')}</div><div>${esc(v.desc||'')}</div><div class="sub">${esc(v.level||'')}${v.fix?' · Xử lý: '+esc(v.fix):''}</div></div><span class="tag ${v.status==='Đã xử lý'?'ok':'amb'}">${esc(v.status||'Mới')}</span></li>`).join('')}</ul>`:'<div class="empty">Chưa có sự cố hay review nào.</div>'}
  <p class="small">Món tự vào nhóm Cần cải tiến khi có từ ${TH.count} sự cố hoặc khiếu nại trong ${TH.days} ngày, sao TB dưới ${String(TH.star).replace('.',',')}, hoặc có sự cố an toàn.</p><a class="btn ghost" href="${SHEET}" target="_blank" rel="noopener">Mở Sổ sự cố</a></div>
  <form class="card" id="finc" data-id="${esc(p.id)}"><h3>＋ Ghi sự cố hoặc review</h3><div class="fg"><label>Ngày<input type="date" id="in_date" value="${today()}"></label><label>Loại<select id="in_kind">${['Sự cố','Khiếu nại','Review tốt','Review chưa tốt'].map(x=>opt(x,x,'')).join('')}</select></label><label>Số sao (nếu có)<select id="in_star">${opt('','—','')}${[5,4,3,2,1].map(x=>opt(x,x,'')).join('')}</select></label><label>Mức độ<select id="in_level">${['Thường','Gấp','Khẩn · an toàn'].map(x=>opt(x,x,'')).join('')}</select></label><label class="full">Chuyện gì xảy ra<textarea id="in_desc" rows="3" required></textarea></label><label class="full">Đã xử lý thế nào<textarea id="in_fix" rows="2"></textarea></label><label>Trạng thái<select id="in_status">${['Mới','Đang xử lý','Đã xử lý'].map(x=>opt(x,x,'')).join('')}</select></label></div><button class="btn" type="submit">Lưu</button><p class="small">Em chép vào Sổ sự cố & phản hồi khách khi ghi đợt vào hệ thống.</p></form></div>`},
 mkt:p=>{let x=null,grp=null;PUSH.forEach(g=>g.it.forEach(i=>{if(i.id===p.id){x=i;grp=g}}));const L=Object.entries(S.mkt).filter(([k,v])=>mkPids(v).includes(p.id));
  return `<div class="g2"><div class="card"><h3>Chương trình của món</h3>${L.length?`<ul class="l">${L.map(([k,v])=>`<li><div><div class="t">${esc(v.name)}</div><div class="sub">${esc((v.from||'?')+' → '+(v.to||'?'))} · ${esc(v.ch||'')}</div><div class="sub">${esc(v.goal||'')}</div></div><span class="tag amb">${esc(v.status||'Ý tưởng')}</span></li>`).join('')}</ul>`:'<div class="empty">Chưa có chương trình nào.</div>'}<p><button class="btn" data-mkfrom="${esc(p.id)}" data-g="${grp?grp.k:''}">＋ Tạo chương trình cho món này</button></p></div>
  <div class="card prio" style="--c:${grp?grp.c:'var(--line)'}"><h3>Gợi ý</h3>${x?`<p><span class="tag cream">${esc(grp.t)}</span></p><p>${esc(x.why)}</p><p><b>Ý tưởng:</b> ${esc(x.idea)}</p>`:'<div class="empty">Chưa có gợi ý cho món này. Bấm tạo chương trình rồi dùng "AI soạn giúp".</div>'}
  <dl class="kv"><dt>Ảnh</dt><dd>${REAL[p.id]?`<span class="tag ok">${esc(REAL[p.id])}</span>`:IMG.has(p.id)||p.img?.startsWith('illus')?'<span class="tag amb">Chỉ có ảnh minh họa</span>':'<span class="miss">Chưa có ảnh</span>'}</dd></dl></div></div>`},
 sop:p=>{const o=S.psop[p.id]||{},sec=o.sec||[];
  return `<form class="card" id="fpsop" data-id="${esc(p.id)}"><div class="sech"><h3>SOP của món</h3><button class="btn ghost" type="button" data-ai="sop">AI soạn nháp</button></div>
  <div class="fg"><label>Trạng thái<select id="ps_st">${SST.map(x=>opt(x,x,o.status||'Nháp')).join('')}</select></label><label>Người viết<input id="ps_by" value="${esc(o.by||'')}"></label>
  ${SOP_TPL.map((t,i)=>`<label class="full">${i+1}. ${esc(t)}<textarea id="ps_${i}" rows="2">${esc(sec[i]||'')}</textarea></label>`).join('')}</div>
  <div class="row"><button class="btn" type="submit">Lưu SOP</button></div><p class="small">${STD.has(p.id)?'Món đã có dòng Product Standard trong Product OS. ':''}${o.at?'Sửa lần cuối '+fmtT(o.at)+'. ':''}Bản chính lưu ở ngăn 02 trong hồ sơ món khi chị duyệt.</p></form>`},
 hoso:p=>{const fd=FOLDER[p.id],docs=DOCS[p.id]||[];
  return `<div class="g2"><div class="card"><h3>Nằm ở đâu</h3><p class="crumb">Drive › 03. SẢN PHẨM & TRẢI NGHIỆM › 05. Hồ sơ từng sản phẩm › <b>${fd?esc(p.id+' · '+p.name):'(chưa có thư mục)'}</b></p>
  ${fd?`<div class="tree"><b>${esc(p.id)} · ${esc(p.name)}</b>${SUB.map(s=>`<div>${esc(s)}</div>`).join('')}</div><p><a class="btn" href="${DRV(fd)}" target="_blank" rel="noopener">Mở thư mục trên Drive</a></p>`:'<div class="empty">Chưa có thư mục. Hiện chỉ tạo cho món đang bán và sắp bán.</div>'}
  <dl class="kv"><dt>Ảnh</dt><dd>${REAL[p.id]?esc(REAL[p.id]):IMG.has(p.id)?'Ảnh minh họa AI (thư mục Ảnh sản phẩm VCN 08-12)':'Chưa có ảnh'}</dd><dt>Mã KiotViet</dt><dd>${esc(p.kiot||'—')}</dd></dl></div>
  <div class="card"><h3>Tài liệu</h3>${docs.length?'<ul class="l">'+docs.map(d=>`<li><a class="t" href="${OPEN(d[0])}" target="_blank" rel="noopener">${esc(d[1])}</a><span class="sub">01. Product Portfolio</span></li>`).join('')+'</ul>':'<div class="empty">Chưa có tài liệu riêng trong 01. Product Portfolio.</div>'}
  <h3 style="margin-top:16px">Dùng chung</h3><ul class="l">${COMMON_DOCS.map(d=>`<li><a class="t" href="${OPEN(d[0])}" target="_blank" rel="noopener">${esc(d[1])}</a></li>`).join('')}</ul></div></div>`}};

/* ===== Router ===== */
let cur2={},lastSp2=null;
const route=keepScroll=>{const h=decodeURIComponent(location.hash.slice(1)),[a,b,c]=h.split('/'),pg=$('page'),y=scrollY;let tab=a||'tong';
 if(a==='sp'){tab='sanpham';pg.innerHTML=vSp5(b,c)}
 else if(a==='sanpham'&&b==='hoatdong'){pg.innerHTML=vHoatDong()}
 else if(a==='sanpham'&&b==='moi'){pg.innerHTML=vSpNew()}
 else if(a==='sanpham'){pg.innerHTML=vSanpham5(b)+delList();drawGrid5(b)}
 else if(a==='ban')pg.innerHTML=vBan7(b||'');
 else if(a==='duan')pg.innerHTML=vDuan5(b);
 else if(a==='ptrien')pg.innerHTML=b==='moi'?vIdeaNew():vPtrien6(b);
 else if(a==='mkt'||a==='day'){tab='mkt';pg.innerHTML=vMkt10(b)+mkLink()}
 else if(a==='luu'){tab='luu';pg.innerHTML=vLuu()}
 else if(a==='cv'){tab='cv';pg.innerHTML=vCongViec(b)}
 else if(a==='duyet'||a==='xuly'||a==='audit'){tab='cv';pg.innerHTML=(b?'':cvTabs('xuly'))+vXuly(b)}
 else if(a==='sop'){tab='cv';pg.innerHTML=vSop(b)}
 else if(a==='audit'||a&&a.startsWith('a-')){tab='audit';pg.innerHTML=viewAudit();if(a!=='audit'){drawTabs2(tab);$(a)?.scrollIntoView();return}}
 else{tab='tong';pg.innerHTML=vTong()}
 cur2={a,b,c};drawTabs2(tab);
 if(keepScroll===true||(a==='sp'&&lastSp2===b))scrollTo(0,keepScroll===true?y:scrollY);else scrollTo(0,0);lastSp2=a==='sp'?b:null;
 document.title=(TABS2.find(t=>t[0]===tab)?.[1]||'')+' · Phòng Sản phẩm VCN'};
addEventListener('hashchange',()=>{st.ce=null;st.tries=null;st.devDraft=null;route()});
const V=i=>$(i)?.value?.trim()??'';
const pg=$('page');
pg.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-gy]')){st.gy=x.dataset.gy;route(true)}
 else if(x=q('[data-view]')){st.view=x.dataset.view;route(true)}
 else if(x=q('[data-rgy]')){st.rg={...st.rg,mode:'y',y:x.dataset.rgy};route(true)}
 else if(x=q('[data-rgm]')){st.rg={...st.rg,mode:'d'};route(true)}
 else if(x=q('[data-rgq]')){const r=RQ.find(z=>z[0]===x.dataset.rgq);st.rg={mode:'d',q:r[0],from:rqFrom(r[2]),to:RMAX};route(true)}
 else if(x=q('[data-top]')){st.top=x.dataset.top;route(true)}
 else if(x=q('[data-mknew]')){st.mk={};location.hash==='#mkt'?route(true):location.hash='mkt'}
 else if(x=q('[data-mkcancel]')){st.mk=null;route(true)}
 else if(x=q('[data-mkedit]')){st.mk={...S.mkt[x.dataset.mkedit],_id:x.dataset.mkedit};route(true);scrollTo(0,0)}
 else if(x=q('[data-mkfrom]')){const id=x.dataset.mkfrom,g=PUSH.find(g=>g.k===x.dataset.g),it=g?.it.find(i=>i.id===id);st.mk={pid:id,name:(byAll[id]?.name||'')+(g?.f?' · '+g.t.split(' · ')[0]:''),from:g?.f||'',to:g?.to||'',ch:it?.ch.join(', ')||'',idea:it?.idea||'',status:'Ý tưởng'};if(location.hash==='#mkt')route();else location.hash='mkt';scrollTo(0,0)}
 else if(x=q('[data-add]')){st.ce={id:$('fcomp').dataset.id,cs:readCS(),rows:[...readCE(),{n:'',q:'',u:'',t:'',ncc:'',link:'',c:''}]};route(true)}
 else if(x=q('[data-rm]')){const r=readCE();r.splice(+x.dataset.rm,1);st.ce={id:$('fcomp').dataset.id,cs:readCS(),rows:r};route(true)}
 else if(x=q('[data-undo]')){const k=$('fdec').dataset.key;if(k.startsWith('PRICE:')){const id=k.slice(6);await save('prices',id,{...S.prices[id],decision:''})}else await save('approve',k,{...(S.approve[k]||{}),decision:'',note:V('dec_note')});route(true)}
 else if(x=q('[data-ai]')){const kind=x.dataset.ai;
  if(kind==='comp'){const p=byAll[$('fcomp').dataset.id];const r=await aiAsk(`Bạn là trợ lý phòng sản phẩm của Vườn Của Ngoại, một khu vườn trải nghiệm miền Tây cho gia đình và trường học ở Việt Nam. Liệt kê thành phần cấu thành sản phẩm "${p.name}" (${p.grp||''}; ${p.uom||''}; nguồn cung: ${p.supply||'chưa rõ'}). Mỗi thành phần: tên ngắn, lượng cho 1 ${p.uom||'phần'}, đơn vị, loại (Nguyên liệu, Bao bì, Vật tư, Món đặt ngoài, Dịch vụ đối tác), loại nhà cung cấp nên tìm (ví dụ chợ đầu mối, siêu thị, đối tác nấu, Vườn tự trồng). Không bịa tên công ty cụ thể. Trả về JSON mảng các đối tượng {"n","q","u","t","ncc"} bằng tiếng Việt, tối đa 15 dòng.`,x);
   if(Array.isArray(r)){st.ce={id:p.id,cs:readCS(),rows:[...readCE().filter(z=>z.n),...r.map(z=>({n:String(z.n||''),q:String(z.q??''),u:String(z.u||''),t:String(z.t||''),ncc:String(z.ncc||''),c:''}))]};route(true);toast('AI đã thêm gợi ý. Chị sửa rồi bấm Lưu.')}}
  if(kind==='sop'){const p=byAll[$('fpsop').dataset.id];const r=await aiAsk(`Soạn nháp SOP ngắn gọn, thực tế cho sản phẩm "${p.name}" của Vườn Của Ngoại (khu vườn trải nghiệm miền Tây cho gia đình và trẻ em). Thành phần: ${compRows(p).map(c=>c.n).join(', ')||'chưa rõ'}. Viết 8 mục theo thứ tự: ${SOP_TPL.join('; ')}. Mỗi mục 1–3 câu, tiếng Việt miền Nam, không bịa số liệu; chỗ nào chưa biết ghi "cần chị bổ sung". Trả về JSON mảng 8 chuỗi.`,x);
   if(Array.isArray(r))r.slice(0,8).forEach((s,i)=>{if($('ps_'+i))$('ps_'+i).value=String(s)}),toast('AI đã soạn nháp. Chị sửa rồi bấm Lưu SOP.')}
  if(kind==='mkt'){const p=byAll[document.querySelector('#mk_pids input:checked')?.value]||ALL[0];const r=await aiAsk(`Lên chương trình marketing ngắn cho "${p.name}" của Vườn Của Ngoại (khu vườn trải nghiệm miền Tây, khách gia đình có trẻ nhỏ và trường mầm non, tiểu học ở TP.HCM và Bình Dương). Giá bán ${p.price?vnd(p.price):'chưa có'}; mùa: ${p.season||''}; thời gian ${V('mk_from')||'?'} đến ${V('mk_to')||'?'}; ý chị: ${V('mk_idea')||'không có'}. Trả về JSON {"name","goal","ch","idea","todo"} tiếng Việt: goal là mục tiêu có con số hợp lý, ch là danh sách kênh, idea 2–3 câu thông điệp, todo là các việc cần làm mỗi dòng một việc (ảnh thật, clip, bài đăng, Sale, quầy). Không hứa công dụng sức khoẻ, không bịa khuyến mãi.`,x);
   if(r&&typeof r==='object'){['name','goal','ch','idea','todo'].forEach(k=>{if(r[k]!=null&&$('mk_'+k))$('mk_'+k).value=Array.isArray(r[k])?r[k].join(k==='todo'?'\n':', '):String(r[k])});toast('AI đã soạn. Chị sửa rồi bấm Lưu.')}}}
});
pg.addEventListener('change',e=>{const t=e.target;
 if(t.id==='fgrp'){st.grp=t.value;drawGrid2(cur2.b)}if(t.id==='fsp'){st.sp=t.value;drawGrid2(cur2.b)}if(t.id==='fkho'){st.kho=t.value;drawGrid2(cur2.b)}if(t.id==='fsort'){st.sort=t.value;drawGrid2(cur2.b)}
 if(t.id==='rgf'||t.id==='rgt'){let f=V('rgf')||RMIN,to=V('rgt')||RMAX;if(f>to)[f,to]=[to,f];st.rg={mode:'d',q:'',from:f,to};route(true)}
 if(t.id==='pj_sel')$('pj_newwrap').hidden=t.value!=='__new'});
pg.addEventListener('input',e=>{if(e.target.closest('#fcomp')&&$('cs_out')){const p=byAll[$('fcomp').dataset.id];$('cs_out').innerHTML=costOut(p,readCE(),readCS())}if(e.target.id==='q'){st.q=e.target.value.trim().toLowerCase();drawGrid5(cur2.b)}});
pg.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,id=f.dataset.id;
 if(f.id==='fstage')await save('edits',id,{...(S.edits[id]||{}),stage:V('sg'),note:V('sg_note')});
 if(f.id==='fkho')await save('edits',id,{...(S.edits[id]||{}),stockType:V('kt')});
 if(f.id==='fcomp'){const rows=readCE().filter(r=>r.n);if(await save('edits',id,{...(S.edits[id]||{}),comps:rows,cost:readCS()}))st.ce=null}
 if(f.id==='fprice'){if(!V('pr_price'))return;await save('prices',uid(),{pid:id,type:V('pr_type'),ch:V('pr_ch'),price:V('pr_price').replace(/\D/g,''),from:V('pr_from'),to:V('pr_to'),by:V('pr_by'),reason:V('pr_reason')})}
 if(f.id==='fpj'){let k=V('pj_sel');if(k==='__new'){if(!V('pj_new'))return toast('Nhập tên dự án mới');k='N'+uid();await save('projects',k,{t:V('pj_new'),ids:[id]})}await save('edits',id,{...(S.edits[id]||{}),project:k})}
 if(f.id==='finc'){if(!V('in_desc'))return;await save('incidents',uid(),{pid:id,date:V('in_date'),kind:V('in_kind'),star:V('in_star'),level:V('in_level'),desc:V('in_desc'),fix:V('in_fix'),status:V('in_status')})}
 if(f.id==='ftask'){if(!V('tk_t'))return;await save('tasks','T'+uid(),{pid:id,t:V('tk_t'),who:V('tk_who'),due:V('tk_due'),kind:V('tk_kind'),note:V('tk_note')||('SP: '+id+' '+(byAll[id]?.name||'')),proj:V('tk_proj')})}
 if(f.id==='fpsop')await save('psop',id,{status:V('ps_st'),by:V('ps_by'),sec:SOP_TPL.map((_,i)=>V('ps_'+i))});
 if(f.id==='fproj'){if(!V('pj_t'))return;await save('projects','N'+uid(),{t:V('pj_t'),goal:V('pj_goal'),when:V('pj_when'),owner:V('pj_owner'),next:V('pj_next'),ids:[]})}
 if(f.id==='fmkt'){if(!V('mk_name'))return;const pids=[...document.querySelectorAll('#mk_pids input:checked')].map(i=>i.value);if(!pids.length){toast('Chọn ít nhất một sản phẩm');return}const ms=V('mk_status');if(await save('mkt',V('mk_id')||uid(),{pid:pids[0],pids,name:V('mk_name'),goal:V('mk_goal'),from:V('mk_from'),to:V('mk_to'),ch:V('mk_ch'),budget:V('mk_budget'),status:V('mk_status'),idea:V('mk_idea'),todo:V('mk_todo')})){st.mk=null;const go=ms==='Đang chạy'?'#mkt/chay':/^(Ý tưởng|Chờ duyệt)$/.test(ms)?'#mkt/denghi':'';if(go&&/^#mkt/.test(location.hash))location.hash=go}}
 if(f.id==='fdec'){const k=f.dataset.key,d=f.querySelector('[name=dec]:checked')?.value||'';
  if(k.startsWith('PRICE:')){const pid=k.slice(6);await save('prices',pid,{...S.prices[pid],decision:d,note:V('dec_note')})}
  else{const base=APPROVE.find(a=>a.key===k)||{},o={...(S.approve[k]||{}),decision:d,note:V('dec_note')};['t','d','r'].forEach(x=>{const v=V('dec_'+x);if(v&&v!==base[x])o[x]=v});await save('approve',k,o)}}
 if(f.id==='fnewap'){if(!V('na_t'))return;await save('approve','N'+uid(),{custom:true,t:V('na_t'),d:V('na_d'),g:V('na_g')||'Việc thêm',ids:V('na_p')?[V('na_p')]:[],r:''})}
 if(f.id==='fsop'){const i=f.dataset.i;await save('sopstate','S'+i,{status:V('sp_st'),owner:V('sp_ow'),note:V('sp_note'),...($('sp_steps')?{steps:$('sp_steps').value}:{})})}
 route(true)});

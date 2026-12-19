/* ===== Bản 6 · 17/12 ===== */
/* --- Hoạt động cấu thành (02_HoatDong) vào danh mục --- */
const HDST={dung:'Đang kinh doanh',danhgia:'Đánh giá',thu:'Thử nghiệm'};
HD.forEach(([id,name,g,s,lo,hi,mat])=>{const o=byAll[id];
 if(o){Object.assign(o,{isComp:1,kind:'comp',costLo:lo,hdMat:mat,grp:g,uom:'bé'});if(!o.stage)o.stage=HDST[s];if(o.cost==null)o.cost=hi}
 else{const n={id,name,sp:'A',grp:g,stage:HDST[s],kind:'comp',isComp:1,price:null,cost:hi,costLo:lo,hdMat:mat,ch:'T',img:'',season:'',supply:'Vườn',kiot:'',owner:'',uom:'bé',note:''};ALL.push(n);byAll[id]=n}});
STC.comp=['cream','Hoạt động cấu thành'];CC.comp='var(--moss)';
const KS5=['improve','dev','ready','good','comp','off'];

/* --- Tabs --- */
TABS2.splice(0,TABS2.length,['tong','Tổng quan'],['sanpham','Sản phẩm'],['ptrien','Phát triển'],['ban','Bán hàng'],['duan','Dự án'],['mkt','Marketing'],['cv','Công việc']);
PT.splice(0,PT.length,['tong','Tổng quan'],['dev','Phát triển'],['gia','Phiên bản giá'],['duan','Dự án & task'],['ban','Bán hàng'],['review','Review & sự cố'],['mkt','Marketing'],['sop','Quy trình'],['hoso','Hồ sơ']);
const TABC=()=>({cv:XL().filter(a=>!a.decision).length,ptrien:ALL.filter(p=>pst(p)==='yd').length});

/* --- Liên kết hệ thống khác --- */
const STRAT_URL='https://docs.google.com/spreadsheets/d/1g1CBB5bW-XRzz4LMAOZchw2-w5eqjiw5M7Y0EUawMmA/edit#gid=605953742';
const MK_URL='https://docs.google.com/spreadsheets/d/13LpPoNJDCXUig1JhU17ctvfCb4AMD5pr_xYN4IDLU1c/edit#gid=1519021141';
const TASK_URL='https://docs.google.com/spreadsheets/d/1mg4gyCZ2GtAM0qPh2VRbarT777HjBY8k8R1nAKLaYuY/edit';
const PD_URL=OS+'#gid=923100061';
const VH_LIB='1nqoilMaH4SIFl9YEs1xGUoWiXc7Urig-';
const ext=(h,l,cl='btn ghost')=>`<a class="${cl}" href="${h}" target="_blank" rel="noopener">${l} ↗</a>`;
const TET=['VCN-CT-CQT-01-NL','VCN-CT-CQT-01-BE','VCN-CT-CQT-01-GD21','VCN-CT-CQT-02'],GOI3=['VCN-CT-NDN-01','VCN-CT-NQN-01','VCN-CT-NNA-01'];

/* --- Dự án: lấy từ Định hướng › Dự án chiến lược (Strategy OS, đọc 17/12) --- */
const STRAT=[
 {code:'2026-C19',t:'Mở lại Vườn 26/12 và ra mắt kit trên live',st:'Đã duyệt',when:'01/12/2026 – 03/01/2027',dept:'Vận hành, Sản phẩm, Marketing',goal:'Mở lại đón khách lẻ từ 26/12 an toàn, đủ khách; ra mắt 3 sản phẩm (chậu cây, kit trồng cây, kit gốm cho bé) trên live 18/12.',kpi:'≥15 booking trước 22/12; 100% khu mở đã kiểm; ra mắt 3 sản phẩm trên live 18/12',ntk:41,ids:['CHUA-MA-MOCUA']},
 {code:'2026-C13',t:'Mở bán Tết & Quà Tết Quê Ngoại',st:'Đã duyệt',when:'Tháng 12/2026',dept:'Sale, Sản phẩm, Cung ứng',goal:'Mở bán chương trình Tết trong tháng 12; có 1 mẫu quà/nông sản với giá vốn và giá dự kiến; xác minh ít nhất 1 nhà cung cấp.',kpi:'Mở bán Tết, tìm ≥1 nhà cung cấp',ntk:1,ids:TET},
 {code:'2026-C09',t:'Chuẩn hóa 3 gói gửi trường',st:'Đã duyệt',when:'Tháng 12/2026',dept:'Sản phẩm, Sale',goal:'3/3 gói có hình thật, gom một thư mục sẵn gửi; tiếp cận 10–15 trường offline, 60 trường online.',kpi:'3/3 gói và bắt đầu gửi',ntk:13,ids:[...GOI3,'CHUA-MA-BOX']},
 {code:'2026-C07',t:'Khu trải nghiệm Nấm',st:'Đã duyệt',when:'01/01 – 31/03/2027',dept:'Vận hành, Sản phẩm',goal:'1 khu nấm hoàn thành, học 3 loại (linh chi, bào ngư, nấm rơm) và 1 mô hình trải nghiệm tại điểm.',kpi:'1 khu, 3 loại, 1 mô hình',ntk:0,ids:['VCN-HD-003']},
 {code:'2026-C15',t:'Tuyến Tranh sơn mài Tương Bình Hiệp',st:'Đã duyệt',when:'Chưa đặt mốc',dept:'Đối tác, Sản phẩm',goal:'1 hồ sơ tuyến: đầu mối, báo giá theo bé/đoàn, sức chứa, thời lượng, chi phí di chuyển.',kpi:'1 hồ sơ tuyến; giá chờ xác nhận',ntk:0,ids:['VCN-CT-NNA-03','VCN-HD-054']},
 {code:'2026-C10',t:'Ngoại đến trường',st:'Đã duyệt',when:'01/01 – 31/03/2027',dept:'Sale, Sản phẩm',goal:'Ít nhất 1 buổi thử tại trường: workshop hợp độ tuổi, hình Vườn, QR.',kpi:'≥1 buổi thử',ntk:3,ids:[]},
 {code:'2026-C02',t:'Tuyến Làng tre Phú An',st:'Tạm dừng',when:'—',dept:'Sản phẩm, Đối tác',goal:'Thiết kế tuyến tham quan có lý do mua và vận hành rõ.',kpi:'Điểm, tuyến đã xác minh',ntk:0,ids:['VCN-CT-TRE-01']},
 {code:'2026-C14',t:'Tham quan Dốc Mơ Farm',st:'Đã duyệt',when:'Chưa chốt lịch',dept:'Vận hành, Sản phẩm',goal:'1 chuyến học hỏi, lấy 3 ghi nhận, chọn 1 ý làm thử tại Vườn.',kpi:'1 chuyến',ntk:0,ids:[]},
 {code:'2027-C16',t:'Đám giỗ miệt vườn cho khách nước ngoài',st:'Dự thảo',when:'12/01 – 30/06/2027',dept:'—',goal:'Bán theo đoàn đặt trước ngày thường cho khách nước ngoài, lãi gộp ≥30% mỗi đoàn.',kpi:'9 đoàn, khoảng 194 khách',ntk:0,ids:['R&D-DGMV-INTL']},
 {code:'2027-C15',t:'Chương trình đoàn nhóm',st:'Dự thảo',when:'05/01 – 31/12/2027',dept:'Vận hành, Sale',goal:'6 chương trình đoàn nhóm cho công ty và hội nhóm, ra booking thật.',kpi:'10 booking',ntk:0,ids:[]},
 {code:'2026-C01',t:'Hành trình Về Ngoại · Đám giỗ miệt vườn',st:'Hoàn thành',when:'—',dept:'Sản phẩm, Vận hành',goal:'Concept trải nghiệm văn hóa; hồ sơ xin duyệt pilot.',kpi:'Hồ sơ pilot đủ điều kiện',ntk:0,ids:[]}];
{const LOC=PROJECTS.splice(0),MERGE={'CD-MOCUA':'2026-C19','P4':'2026-C13','CD-TRUONG':'2026-C09'};
 STRAT.forEach(s=>PROJECTS.push({...s,key:s.code,strat:1,ids:[...s.ids],tk:[],next:'',risk:''}));
 LOC.forEach(l=>{const m=MERGE[l.key];if(m){const s=PROJECTS.find(x=>x.key===m);s.ids=[...new Set([...s.ids,...l.ids])];s.tk=l.tk;s.next=l.next}else PROJECTS.push({...l,local:1})})}
const pct5=pr=>{if(pr.st==='Hoàn thành')return 100;const v=projIds(pr).filter(i=>byAll[i]&&!byAll[i].isComp).map(i=>STEPI[byAll[i].stage]??0);if(!v.length)return 0;const r=Math.round(v.reduce((a,b)=>a+b,0)/v.length/5*100);return pr.strat?Math.min(90,r):r};
const stTag5=s=>`<span class="tag ${s==='Hoàn thành'?'ok':s==='Đã duyệt'?'sky':s==='Tạm dừng'?'mute':'amb'}">${esc(s)}</span>`;

/* --- Marketing OS › Chiến dịch (đọc 17/12) --- */
const MKOS=[['CD-MOCUA','Mở cửa lại 19/12 · khu thuốc Nam, hoa, nấm','Đang chạy',['CHUA-MA-MOCUA']],['CD-WINDMILL','Vườn Của Ngoại x Windmill · combo Tết','Chuẩn bị',TET],['CD-TET','Tết ở Ngoại','Nháp',TET],['CD-MANGCUTSAY','Affiliate + livestream sản phẩm','Đang chạy',['CHUA-MA-MCS']],['CD-TRUONG','Tiếp cận trường & trung tâm','Nháp',GOI3],['CD-SONMAI','Vườn Của Ngoại x Làng sơn mài Tương Bình Hiệp','Nháp',['VCN-CT-NNA-03']],['CD-DAMGIO','Đám giỗ miệt vườn','Nháp',['R&D-DGMV-INTL']],['CD-TREXANH','Hành trình Tre Xanh','Nháp',['VCN-CT-TRE-01']]];
const mkLink=()=>`<div class="card sec"><div class="sech"><h2>Nối với Marketing OS</h2>${ext(MK_URL,'Mở Marketing OS › Chiến dịch')}</div>
 <p class="small" style="margin-top:0">Mỗi chương trình tạo ở đây sẽ thành một dòng ở Marketing OS › Chiến dịch, có cột Product ID trỏ về món. Hiện Marketing OS chưa ghi Product ID dòng nào; em gắn tạm theo tên như bảng dưới, chị duyệt thì em ghi vào cột đó.</p>
 <div class="scroll"><table class="stack"><thead><tr><th>Mã</th><th>Chương trình bên Marketing</th><th>Trạng thái</th><th>Sản phẩm</th></tr></thead><tbody>${MKOS.map(m=>`<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td><span class="tag ${m[2]==='Đang chạy'?'ok':m[2]==='Chuẩn bị'?'amb':'mute'}">${esc(m[2])}</span></td><td>${m[3].map(i=>`<a href="#sp/${enc(i)}/mkt">${esc(byAll[i]?.name||i)}</a>`).join('<br>')}</td></tr>`).join('')}</tbody></table></div></div>`;

/* --- Quy trình bên Vận hành --- */
const VHDOC={bep:['1ehonQpsDljoMP9Mn2Nyha5zI5MoI89E6ExfCUi0wjoc','SOP GUEST-06 · Bếp: chuẩn bị và phục vụ món'],quay:['1vK9zbclzEJZH2ifvcxgco_OIMrRZMEOlRdjh963AuUU','SOP-GO-04 · Vận hành Quầy từ mở đến đóng'],quay6:['1NwvB83gowxWmjD1y80fRh_BkKvW9nNpngjclm1hiK5Y','WF-02 · 6 thẻ SOP Quầy Q01–Q06'],le:['18pz3B2z0DbwRV5sqXWsg3yQjhU5GAmzITM7hS4LXRzk','WF-02 · SOP B01–B16 khách lẻ và gia đình'],sale:['1XyWKJCy9cTlAU9uc1Y9gKKjygrNtYwJI63zxdajm0x8','SOP GUEST-01 · Sale khách lẻ'],doan:['1tPdqRAxuG2m7JT3dy3yIrmR_NivwJN1ppK4b0x0yEjM','WF-01 · SOP B10–13 tổ chức đoàn và quyết toán'],chuanbi:['1i1HUkMb34Knysp_xjjlnve8_-hnbAeBHqD9VqE4nBQk','WF-01 · SOP B07–09 bàn giao, chuẩn bị, Ready'],antoan:['1vC5VMI5nyoAZZMtmFqiLP2sWSqLq-ESErIwD4mJA5rc','Quy trình tổ chức & an toàn (bản duyệt)'],kho:['1vNVBGgRoKWOF-VzP9jWx_GriJmxs4g_a0iW6GSugpks','SOP Supply Center · kho, mua hàng (dự thảo)']};
const sopFor=p=>{const g=PGRP(p)[0],k=[];
 if(p.isComp||/^VCN-CT-/.test(p.id))k.push('chuanbi','doan','antoan');
 if(g==='ve'&&!/^VCN-CT-/.test(p.id))k.push('le','sale','quay6');
 if(['mon','combo'].includes(g)||/^VCN-(MA|GO|PC|YT)-/.test(p.id)&&!p.isComp)k.push('bep','quay');
 if(['nuoc','kem','trai'].includes(g))k.push('quay');
 if(stockType(p)==='kho')k.push('kho');
 return [...new Set(k.length?k:['quay'])].map(x=>VHDOC[x])};

/* --- Bán hàng: bảng theo tháng --- */
st.bo=st.bo||{};st.bm=st.bm||'';
const vBan5=gk=>{const R=rng(),ids=Object.keys(DAILY.r),M={},tot={};
 for(const id of ids)for(const x of DAILY.r[id])if(x[0]>=R[0]&&x[0]<=R[1]){const k=dStr(x[0]).slice(0,7);(M[id]=M[id]||{});const c=M[id][k]=M[id][k]||{q:0,v:0};c.q+=x[1];c.v+=x[2];tot[id]=(tot[id]||0)+x[2]}
 const ms=[...new Set(Object.values(M).flatMap(o=>Object.keys(o)))].sort(),multi=new Set(ms.map(m=>m.slice(0,4))).size>1;
 const ml=m=>'T'+(+m.slice(5))+(multi?'/'+m.slice(2,4):'');
 const nmI=id=>byAll[id]?.name||SALES.rows.find(r=>r.id===id)?.n||id.replace('KV:','KiotViet ');
 const G=GRP.map(g=>{const its=Object.keys(M).filter(id=>grpOf({id})===g[0]).sort((a,b)=>tot[b]-tot[a]);const mv={};its.forEach(id=>ms.forEach(m=>mv[m]=(mv[m]||0)+(M[id][m]?.v||0)));return {k:g[0],t:g[0]==='khac'?'Mã khác':g[1],its,mv,v:its.reduce((a,id)=>a+tot[id],0)}}).filter(g=>g.v>0).sort((a,b)=>(a.k==='khac')-(b.k==='khac')||b.v-a.v);
 if(gk)st.bo[gk]=1;
 const all=G.reduce((a,g)=>a+g.v,0),cell=v=>v?tr(v):'<span class="sub">·</span>';
 const tbl=`<div class="scroll"><table class="mt"><thead><tr><th>Nhóm</th>${ms.map(m=>`<th><button class="lk" data-bm="${m}" aria-pressed="${st.bm===m}">${ml(m)}</button></th>`).join('')}<th>Tổng</th></tr></thead><tbody>
 ${G.map(g=>`<tr class="gr" data-bg="${g.k}"><th><button class="lk" aria-expanded="${!!st.bo[g.k]}">${st.bo[g.k]?'▾':'▸'} ${esc(g.t)}</button></th>${ms.map(m=>`<td>${cell(g.mv[m])}</td>`).join('')}<td><b>${tr(g.v)}</b></td></tr>
 ${st.bo[g.k]?g.its.map(id=>`<tr class="it"><th>${byAll[id]?`<a href="#sp/${enc(id)}/ban">${esc(nmI(id))}</a>`:esc(nmI(id))}</th>${ms.map(m=>`<td>${cell(M[id][m]?.v)}</td>`).join('')}<td>${tr(tot[id])}</td></tr>`).join(''):''}`).join('')}
 <tr class="tt"><th>Tổng</th>${ms.map(m=>`<td>${tr(G.reduce((a,g)=>a+(g.mv[m]||0),0))}</td>`).join('')}<td><b>${tr(all)}</b></td></tr></tbody></table></div>`;
 let mp='';if(st.bm&&ms.includes(st.bm)){const L=Object.keys(M).filter(id=>M[id][st.bm]).map(id=>({id,...M[id][st.bm]})).sort((a,b)=>b.v-a.v),s=L.reduce((a,x)=>a+x.v,0);
  mp=`<div class="card sec" id="bm"><div class="sech"><h2>Tháng ${+st.bm.slice(5)}/${st.bm.slice(0,4)} · ${L.length} món · ${tr(s)}</h2><button class="lk" data-bm="">Đóng ×</button></div><div class="scroll"><table class="stack"><thead><tr><th>#</th><th>Món</th><th>Nhóm</th><th>Số lượng</th><th>Doanh thu</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td>${i+1}</td><td>${byAll[x.id]?`<a class="t" href="#sp/${enc(x.id)}/ban">${esc(nmI(x.id))}</a>`:esc(nmI(x.id))}</td><td>${esc((GRP.find(g=>g[0]===grpOf({id:x.id}))||[])[1]||'')}</td><td>${Math.round(x.q).toLocaleString('vi-VN')}</td><td><b>${tr(x.v)}</b></td></tr>`).join('')}</tbody></table></div></div>`}
 const rows=Object.keys(M).map(id=>{let q=0;Object.values(M[id]).forEach(c=>q+=c.q);return {id,q,v:tot[id]}});
 const cost=id=>byAll[id]?.cost,gp=x=>cost(x.id)!=null?x.v-x.q*cost(x.id):null;
 const selling=ALL.filter(p=>p.stage==='Đang kinh doanh'&&!p.isComp&&DAILY.r[p.id]);
 const T={cao:{t:'Bán chạy',L:[...rows].sort((a,b)=>b.v-a.v).slice(0,10)},cham:{t:'Bán chậm',L:selling.map(p=>({id:p.id,...sumR(p.id,R)})).sort((a,b)=>a.v-b.v).slice(0,10)},lo:{t:'Đang lỗ',L:rows.filter(x=>gp(x)!=null&&gp(x)<0).sort((a,b)=>gp(a)-gp(b))}},cur=T[st.top]||T.cao;
 return head('Bán hàng',`${rngLabel()} · tổng ${tr(all)}. Bấm tên nhóm để xổ từng món, bấm tháng để xem món bán trong tháng đó.`)+rngCtl()+
 `<div class="card">${tbl}</div>${mp}
 <div class="card sec"><div class="sech"><h2>Món nổi bật</h2><div class="chips">${Object.entries(T).map(([k,v])=>`<button data-top="${k}" aria-pressed="${(st.top||'cao')===k}">${v.t}${k==='lo'?' · '+v.L.length:''}</button>`).join('')}</div></div>
 ${cur.L.length?`<div class="scroll"><table class="stack"><thead><tr><th>#</th><th>Món</th><th>Số lượng</th><th>Doanh thu</th><th>Lãi gộp ước</th></tr></thead><tbody>${cur.L.map((x,i)=>{const g=gp(x);return `<tr><td>${i+1}</td><td>${byAll[x.id]?`<a class="t" href="#sp/${enc(x.id)}/ban">${esc(nmI(x.id))}</a>`:esc(nmI(x.id))}</td><td>${Math.round(x.q).toLocaleString('vi-VN')}</td><td><b>${tr(x.v)}</b></td><td class="${g!=null&&g<0?'dn':''}">${g!=null?tr(g):'<span class="miss">chưa có giá vốn</span>'}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Không có món nào.</div>'}</div>
 <p class="small">Số KiotViet 21/3/2025 – 12/7/2026, theo dòng hàng, chưa trừ giảm giá trên cả hóa đơn. Đoàn trường không bán qua KiotViet.</p>`};

/* --- Sản phẩm: lọc theo tình trạng --- */
const card5=p=>p.isComp?`<a class="pcard" href="#sp/${enc(p.id)}">${picOf(p,1)}<div class="pb"><div class="pn">${esc(p.name)}</div><div class="pi">${esc(p.id)} · ${esc(p.grp||'')}</div><div class="pv" style="font-size:15px">${p.cost!=null?'Vốn '+(p.costLo!=null&&p.costLo!==p.cost?tr(p.costLo)+'–':'')+tr(p.cost)+'/bé':'Chưa có định mức'}</div><div class="pm">${usedIn(p.id).length?'Trong '+usedIn(p.id).length+' gói':p.stage==='Đang kinh doanh'?'Dùng trong gói trường':esc(p.stage)}</div></div></a>`:pcard(p);
const vSanpham5=f=>{f=KS5.includes(f)?f:'';const n=k=>ALL.filter(p=>cls(p)===k).length;
 return head(f?STC[f][1]:'Sản phẩm',f==='comp'?'Workshop và hoạt động nằm trong các gói, lấy từ Product OS › 02_HoatDong. Không bán lẻ, nhưng có giá vốn theo bé.':'','<span class="row" style="gap:8px;flex-wrap:wrap"><a class="btn ghost" href="#sanpham/hoatdong">📋 Danh sách hoạt động</a><a class="btn" href="#sanpham/moi">＋ Thêm sản phẩm</a></span>')+
 `<div class="chips" role="group" aria-label="Lọc theo tình trạng"><a href="#sanpham" aria-pressed="${!f}">Tất cả · ${ALL.length}</a>${KS5.map(k=>`<a href="#sanpham/${k}" aria-pressed="${f===k}"><span class="dot" style="--c:${CC[k]}"></span>${STC[k][1]} · ${n(k)}</a>`).join('')}</div>
 <div class="tools" style="margin-top:12px"><input id="q" type="search" placeholder="Tìm tên hoặc mã" aria-label="Tìm sản phẩm" value="${esc(st.q||'')}">${catPick()}<div class="chips" role="group" aria-label="Kiểu xem"><button data-view="g" aria-pressed="${st.view==='g'}">Thẻ ảnh</button><button data-view="t" aria-pressed="${st.view==='t'}">Bảng</button></div></div><div id="grid"></div>`};
const drawGrid5=f=>{f=KS5.includes(f)?f:'';const rev=p=>SBY[p.id]?.y['2026']?.[1]||0;
 const L=ALL.filter(p=>(!f||cls(p)===f)&&(!st.cat||catOf(p)===st.cat)&&(!st.q||(p.name+' '+p.id).toLowerCase().includes(st.q))).sort((a,b)=>KS5.indexOf(cls(a))-KS5.indexOf(cls(b))||rev(b)-rev(a)||a.name.localeCompare(b.name,'vi'));
 if(!L.length){$('grid').innerHTML='<div class="empty">Không có món nào khớp.</div>';return}
 if(st.view==='t'){$('grid').innerHTML=`<div class="scroll card sec" style="padding:4px 8px"><table class="stack ptab"><thead><tr><th>Món</th><th>Tình trạng</th><th>Giá bán</th><th>Biên</th><th>Bán 2026</th><th>Dự án</th></tr></thead><tbody>${L.map(p=>{const m=mg(p),pr=projOf2(p.id);return `<tr><td><a class="t" href="#sp/${enc(p.id)}">${esc(p.name)}</a><div class="sub">${esc(p.id)} · ${esc(p.isComp?p.grp:PGRP(p)[1])}</div></td><td>${stTag(p)}</td><td>${p.price?vnd(p.price):p.isComp&&p.cost!=null?'<span class="sub">vốn '+tr(p.cost)+'/bé</span>':'—'}</td><td class="${m!=null&&m<.35?'dn':''}">${pct(m)}</td><td>${rev(p)?tr(rev(p)):'—'}</td><td>${pr?`<a href="#duan/${enc(pr.key)}">${esc(pr.t)}</a>`:'—'}</td></tr>`}).join('')}</tbody></table></div>`;return}
 if(f||st.q||st.cat){$('grid').innerHTML=st.cat||st.q?`<div class="pgrid sec">${L.map(card5).join('')}</div>`:catSections(L);return}
 if(st.by!=='st'){$('grid').innerHTML=catSections(L);return}
 $('grid').innerHTML=KS5.map(k=>{const it=L.filter(p=>cls(p)===k);if(!it.length)return '';const lim=k==='comp'||k==='off'?6:12;
  return `<section class="sec"><div class="sech"><h2 class="sh"><span class="dot" style="--c:${CC[k]}"></span>${STC[k][1]} <span class="sub">${it.length}</span></h2>${it.length>lim?`<a href="#sanpham/${k}">Xem hết ${it.length} →</a>`:''}</div><div class="pgrid">${it.slice(0,lim).map(card5).join('')}</div></section>`}).join('')};

/* --- Phát triển: dashboard + tab theo giai đoạn --- */
const PIPE=[['y','Ý tưởng'],['yd','Chờ chị duyệt ý tưởng'],['dg','Đánh giá'],['tn','Thử nghiệm'],['cd','Chờ duyệt mở bán'],['ss','Sẵn sàng mở bán']];
const pst=p=>{const s=p.stage;if(s==='Ý tưởng')return S.dev[p.id]?.ideaSent?'yd':'y';return {'Đánh giá':'dg','Thử nghiệm':'tn','Chờ duyệt':'cd','Sẵn sàng ra mắt':'ss'}[s]||null};
const DEPT=['Phát triển SP','Sale','Marketing','Vận hành','Chị'];
const PDESC={y:'Sale, Marketing, Phát triển cùng góp. Đủ khách hàng và lý do thì gửi chị duyệt ý tưởng.',yd:'Chị duyệt ý tưởng thì món sang Đánh giá. Chưa rõ thì trả về Ý tưởng kèm ghi chú.',dg:'Tính chi phí đủ, 3 mức giá, hoà vốn, so đối thủ. Tài chính xem biên.',tn:'Làm thử, đo theo chỉ tiêu, ghi từng lần thử. Đạt thì gửi chị duyệt mở bán.',cd:'Chị xem số và kết quả thử. Duyệt thì sang Sẵn sàng mở bán.',ss:'Giao Marketing làm nội dung bán. Lên KiotViet, web chỉ khi đủ checklist mở bán; em không tự mở bán.'};
const ACT={y:p=>`<button class="btn sm" data-ideasend="${esc(p.id)}">Gửi chị duyệt ý tưởng</button>`,
 yd:p=>`<button class="btn sm" data-mv="${esc(p.id)}" data-to="Đánh giá" data-ok="idea">Duyệt ý tưởng</button><button class="btn ghost sm" data-ideaback="${esc(p.id)}">Chưa, làm rõ thêm</button><button class="btn ghost sm" data-mv="${esc(p.id)}" data-to="Loại bỏ">Bỏ ý tưởng</button>`,
 dg:p=>`<a class="btn ghost sm" href="#sp/${enc(p.id)}/dev">Tính chi phí, giá</a><button class="btn sm" data-mv="${esc(p.id)}" data-to="Thử nghiệm">Đánh giá xong, sang thử</button>`,
 tn:p=>`<a class="btn ghost sm" href="#sp/${enc(p.id)}/dev">Ghi lần thử</a><button class="btn sm" data-mv="${esc(p.id)}" data-to="Chờ duyệt" data-ap="1">Thử đạt, gửi duyệt mở bán</button>`,
 cd:p=>`<button class="btn sm" data-mv="${esc(p.id)}" data-to="Sẵn sàng ra mắt" data-ok="open">Duyệt mở bán</button><button class="btn ghost sm" data-mv="${esc(p.id)}" data-to="Thử nghiệm">Cần thử lại</button>`,
 ss:p=>`<button class="btn sm" data-tomkt="${esc(p.id)}">Giao Marketing</button><a class="btn ghost sm" href="#sp/${enc(p.id)}/tong">Checklist mở bán</a>`};
const ideaCard=p=>{const d=S.dev[p.id]||{},i=d.idea||{},k=pst(p),c=devCalc(p,devOf(p.id)),notes=d.notes||[];
 const num=k==='dg'||k==='tn'||k==='cd'||k==='ss'?`<div class="kvs"><span>Giá vốn <b>${S.dev[p.id]&&c.full?vnd(c.full):p.cost!=null?vnd(p.cost):'chưa tính'}</b></span><span>Giá vừa <b>${S.dev[p.id]&&c.full?vnd(c.lv[1].pr)+' · '+pct(c.lv[1].m):p.price?vnd(p.price)+' · '+pct(mg(p)):'—'}</b></span><span>Thử <b>${(d.tries||[]).length} lần</b></span></div>`:'';
 return `<div class="card idea"><div class="sech"><a class="t" href="#sp/${enc(p.id)}/dev"><b>${esc(p.name)}</b></a><span class="sub">${esc(p.id)}</span></div>
 ${i.by||i.dept?`<div class="sub">Góp bởi ${esc(i.by||'—')}${i.dept?' · '+esc(i.dept):''}</div>`:''}${i.who||i.why?`<p style="margin:6px 0">${i.who?'<b>Khách:</b> '+esc(i.who)+'. ':''}${i.why?esc(i.why):''}</p>`:p.note?`<p class="small">${esc(p.note)}</p>`:''}${num}
 ${k==='y'||k==='yd'?`<details><summary>Góp ý · ${notes.length}</summary>${notes.map(n=>`<div class="nt"><b>${esc(n.by||'')}</b> <span class="sub">${esc(n.dept||'')}</span> ${esc(n.txt)}</div>`).join('')}<div class="row"><input aria-label="Góp ý" data-ntxt placeholder="Góp ý thêm"><select aria-label="Bộ phận" data-ndept>${DEPT.map(x=>opt(x,x,'')).join('')}</select><button class="btn ghost sm" data-note="${esc(p.id)}">Gửi</button></div></details>`:''}
 <div class="row">${ACT[k](p)}</div></div>`};
st.pt=st.pt||'y';
const vPtrien5=sub=>{const P5=ALL.filter(p=>pst(p)),by=k=>P5.filter(p=>pst(p)===k);sub=PIPE.some(x=>x[0]===sub)?sub:st.pt;st.pt=sub;
 const it=by(sub);
 return head('Phát triển sản phẩm','Mỗi món đi qua 6 bước. Bấm nút ở từng món để chuyển bước; món tự sang tab kế tiếp.')+
 `<div class="pipe">${PIPE.map(([k,l],i)=>`<a href="#ptrien/${k}" class="${k===sub?'on':''}${k==='yd'||k==='cd'?' chi':''}"><b>${by(k).length}</b><span>${i+1}. ${l}</span></a>`).join('')}</div>
 <nav class="stabs" aria-label="Giai đoạn">${PIPE.map(([k,l])=>`<a href="#ptrien/${k}"${k===sub?' aria-current="page"':''}>${l} · ${by(k).length}</a>`).join('')}</nav>
 <p class="small" style="margin-top:0">${PDESC[sub]}</p>
 ${it.length?`<div class="g2">${it.map(ideaCard).join('')}</div>`:'<div class="empty">Chưa có món nào ở bước này.</div>'}
 ${sub==='y'?`<form class="card sec" id="fidea"><h2>＋ Góp ý tưởng mới</h2><div class="fg"><label>Tên tạm<input id="id_n" required></label><label>Người góp<input id="id_by"></label><label>Bộ phận<select id="id_dept">${DEPT.map(x=>opt(x,x,'')).join('')}</select></label><label>Không gian<select id="id_sp">${Object.entries(SPN).map(([k,l])=>opt(k,l,'A')).join('')}</select></label><label class="full">Cho khách nào<input id="id_who" placeholder="Gia đình có bé 3–10 tuổi, trường mầm non…"></label><label class="full">Vì sao nên làm<textarea id="id_why" rows="2" placeholder="Khách hỏi, đối thủ có, đúng mùa, tận dụng vườn…"></textarea></label></div><button class="btn" type="submit">Thêm ý tưởng</button><p class="small">Ý tưởng chưa thành dự án. Chỉ khi chị duyệt mới sang Đánh giá.</p></form>`:''}
 <div class="card sec"><div class="sech"><h2>Nối về Product OS</h2>${ext(PD_URL,'Mở tab Product Development')}</div><p style="margin-top:0">Em đề xuất dùng tab <b>Product Development</b> làm bảng R&D chính (không tạo bảng mới). Mỗi món một dòng, cột <b>Giai đoạn</b> đổi theo nút ở đây.</p>
 <p class="small">Cột đề xuất: Mã · Tên · Nhóm · Giai đoạn · Người góp · Bộ phận · Khách hàng · Vì sao · Giá vốn đủ · Giá thấp/vừa/cao · Biên giá vừa · Hoà vốn · Số lần thử · Cổng đạt · Mã dự án · Mã việc Task OS · Ngày đổi giai đoạn · Quyết định của chị. Hiện bảng có 10 cột, thiếu 12 cột. Chờ chị duyệt ở <a href="#xuly/RDTABLE">Cần xử lý</a>.</p></div>`};
const mvStage=async(id,to,extra={})=>{const ok=await save('edits',id,{...(S.edits[id]||{}),stage:to});if(ok){applyEdits();toast(`Đã chuyển "${byAll[id]?.name||id}" sang ${to}`)}return ok};

/* --- Trang sản phẩm --- */
const oldTong=SPV2.tong,oldDev=SPV2.dev,oldSop=SPV2.sop,oldMkt=SPV2.mkt;
SPV2.tong=p=>{const id=p.id,cf=CONF.filter(c=>c.id===id),ui=usedIn(id);
 const rest=oldTong(p).replace(/^<div class="g2">/,'').replace(/<form class="card" id="fstage"[\s\S]*?<\/form>/,'');
 return `<div class="g2"><div class="card"><div class="sech"><h3>Giá</h3><a href="#sp/${enc(id)}/gia">Phiên bản giá →</a></div>${p.isComp?`<dl class="kv"><dt>Giá vốn/bé</dt><dd><b>${p.costLo!=null&&p.costLo!==p.cost?vnd(p.costLo)+' – ':''}${p.cost!=null?vnd(p.cost):'chưa có'}</b></dd><dt>Bán</dt><dd>Không bán lẻ; tính vào giá gói.</dd></dl>`:`<dl class="kv"><dt>Giá bán</dt><dd><b>${p.price?vnd(p.price):'<span class="miss">Chưa có</span>'}</b></dd><dt>Giá vốn</dt><dd>${p.cost!=null?vnd(p.cost):'<span class="miss">Chưa có</span>'}</dd><dt>Biên</dt><dd><b>${pct(mg(p))}</b></dd></dl>${marginBar(p)}`}${cf.map(c=>`<p class="warn"><b>Giá lệch.</b> ${esc(c.t)}</p>`).join('')}</div>
 <div class="card"><h3>${p.isComp?'Nằm trong gói':'Nằm trong gói'}</h3>${ui.length?`<ul class="l">${ui.map(u=>`<li><a class="t" href="#sp/${enc(u.id)}">${esc(u.name)}</a><span class="tag">${u.price?vnd(u.price):''}</span></li>`).join('')}</ul>`:'<div class="empty">Không nằm trong gói nào.</div>'}</div>
 ${compEditor(p)}${rest}`};
SPV2.dev=p=>{const k=pst(p),d=S.dev[p.id]||{},i=PIPE.findIndex(x=>x[0]===k);
 return `<div class="card"><div class="steps">${PIPE.map(([kk,l],j)=>`<span class="${i>=0&&j<i?'ok':j===i?'on':''}">${j+1}. ${l}</span>`).join('')}</div>
 ${k?`<p style="margin:10px 0 6px">${PDESC[k]}</p><div class="row">${ACT[k](p)}</div>`:`<p style="margin:10px 0 0">Món không ở quy trình phát triển (bước hiện tại: <b>${esc(p.stage||'chưa ghi')}</b>). Muốn làm phiên bản mới thì đổi tình trạng ở trên sang Ý tưởng hoặc Đánh giá.</p>`}
 ${TRIAL[p.id]?`<dl class="kv" style="margin-top:12px"><dt>Mục tiêu thử</dt><dd>${esc(TRIAL[p.id].g)}</dd><dt>Kết quả</dt><dd>${esc(TRIAL[p.id].r)}</dd><dt>Bước tiếp</dt><dd><b>${esc(TRIAL[p.id].n)}</b></dd></dl>`:''}
 ${(d.notes||[]).length?`<h3 style="margin-top:12px">Góp ý</h3>${d.notes.map(n=>`<div class="nt"><b>${esc(n.by||'')}</b> <span class="sub">${esc(n.dept||'')}</span> ${esc(n.txt)}</div>`).join('')}`:''}</div>
 <details class="sec"${k==='dg'||k==='tn'||st.devDraft?.id===p.id||st.tries?.id===p.id?' open':''}><summary><b>Tính chi phí, giá, hoà vốn và ghi lần thử</b></summary>${oldDev(p)}</details>`};
SPV2.duan=p=>{const id=p.id,pr=projOf2(id),tk=tasksOf(id).concat(pr?TASKS.filter(t=>pr.tk?.includes(t[0])&&t[4]!==id):[]),cur=S.edits[id]?.project||(pr?pr.key:'none');
 return `<div class="g2"><div class="card"><h3>Dự án</h3>${pr?`<a class="t" href="#duan/${enc(pr.key)}"><b>${esc(pr.t)}</b></a><div class="sub">${pr.strat?esc(pr.code)+' · Định hướng › Dự án chiến lược':'Chưa có mã bên Định hướng'}</div>${pr.st?`<p>${stTag5(pr.st)} <span class="sub">${esc(pr.when||'')}</span></p>`:''}${pr.goal?`<p class="small">${esc(pr.goal)}</p>`:''}`:'<div class="empty">Món chưa thuộc dự án nào.</div>'}
 <details><summary>Đổi dự án</summary><form id="fpj" data-id="${esc(id)}"><div class="fg"><label class="full">Dự án<select id="pj_sel">${opt('none','Không thuộc dự án',cur)}${allProj().map(x=>opt(x.key,(x.code?x.code+' · ':'')+x.t,cur)).join('')}${opt('__new','＋ Dự án mới…',cur)}</select></label><label class="full" id="pj_newwrap" hidden>Tên dự án mới<input id="pj_new"></label></div><button class="btn sm" type="submit">Lưu</button></form></details></div>
 <div class="card"><div class="sech"><h3>Task</h3><button class="btn sm" data-tkopen="${esc(id)}" aria-label="Thêm task">＋</button></div>
 ${st.tkOpen===id?`<form id="ftask" data-id="${esc(id)}" class="qt"><input id="tk_t" required placeholder="Việc cần làm" aria-label="Việc cần làm"><input id="tk_who" placeholder="Người làm" aria-label="Người làm"><input type="date" id="tk_due" aria-label="Hạn"><select id="tk_proj" aria-label="Thuộc dự án">${opt('','Dự án: không thuộc dự án',pr?pr.key:'')}${allProj().map(x=>opt(x.key,'Dự án: '+(x.code?x.code+' · ':'')+x.t,pr?pr.key:'')).join('')}</select><input id="tk_note" aria-label="Ghi chú" value="SP: ${esc(id)} ${esc(p.name)}" readonly class="ro"><input type="hidden" id="tk_kind" value="Sản phẩm"><button class="btn sm" type="submit">Lưu</button><button class="btn ghost sm" type="button" data-tkopen="">Huỷ</button></form>`:''}
 ${taskList(id,tk)}<p class="small">Task tự kèm <span class="note">SP: ${esc(id)} ${esc(p.name)}</span>; em đưa vào Task OS khi ghi đợt.</p></div></div>`};
SPV2.sop=p=>{const fd=FOLDER[p.id];
 return `<div class="g2"><div class="card"><div class="sech"><h3>Quy trình liên quan · bên Vận hành</h3></div><ul class="l">${sopFor(p).map(d=>`<li><a class="t" href="${OPEN(d[0])}" target="_blank" rel="noopener">${esc(d[1])} ↗</a></li>`).join('')}</ul>
 <p>${ext(DRV(VH_LIB),'Mở Vận hành › Quy trình và SOP')}</p><p class="small">SOP vận hành do Vận hành giữ. Ở đây chỉ gắn link theo loại món (em gắn tạm, chị thấy sai thì báo).</p></div>
 <div class="card"><h3>Tiêu chuẩn của món</h3>${fd?`<p>Bản chính để ở ngăn <b>02 SOP & tiêu chuẩn</b> trong hồ sơ món.</p>${ext(DRV(fd),'Mở hồ sơ món')}`:'<div class="empty">Món chưa có thư mục hồ sơ.</div>'}
 <details class="sec"><summary>Soạn tiêu chuẩn 8 mục (Product Standard)</summary>${oldSop(p)}</details></div></div>`};
SPV2.mkt=p=>{const L=MKOS.filter(m=>m[3].includes(p.id));
 return `<div class="card" style="margin-bottom:16px"><div class="sech"><h3>Bên Marketing OS</h3>${ext(MK_URL,'Mở Marketing OS')}</div>${L.length?`<ul class="l">${L.map(m=>`<li><div><div class="t">${esc(m[1])}</div><div class="sub">${esc(m[0])}</div></div><span class="tag ${m[2]==='Đang chạy'?'ok':'mute'}">${esc(m[2])}</span></li>`).join('')}</ul>`:'<div class="empty">Chưa có chiến dịch nào bên Marketing OS gắn món này.</div>'}</div>`+oldMkt(p)};
st.tkOpen=null;
const vSp5=(id,tab)=>{const p=byAll[id];if(!p)return `<a class="back" href="#sanpham">← Sản phẩm</a><h1>Không thấy sản phẩm này</h1>`;
 tab=TAB_ALIAS[tab]||tab;tab=PT.some(t=>t[0]===tab)?tab:PT[0][0];const k=cls(p),m=mg(p),s=SBY[id],pr=projOf2(id),cf=CONF.filter(c=>c.id===id),ninc=INC.filter(i=>i.sp===id).length,ntk=LNK?(LNK.tasks||[]).filter(t=>hasSP(t['Ghi chú'],id)).length:tasksOf(id).length+pageTasks([id]).length,fd=FOLDER[id],R=k==='improve'?reasons(p):[];
 return `<a class="back" href="#sanpham/${k}">← ${STC[k][1]}</a>
 <div class="phero">${picOf(p,0)}<div class="info"><h1>${esc(p.name)}</h1><p class="lead">${esc(id)} · ${esc(p.isComp?p.grp:(SPN[p.sp]||''))}${p.isComp?'':' · '+esc(PGRP(p)[1])}${p.uom?' · '+esc(p.uom):''}</p>
 ${p.isComp?'':spMeta(p)}<form id="fstage" data-id="${esc(id)}" class="strow"><span class="lb">Tình trạng</span>${stTag(p)}<select id="sg" aria-label="Bước hiện tại">${STAGES.map(x=>opt(x,x,p.stage)).join('')}</select><input type="hidden" id="sg_note" value="${esc(S.edits[id]?.note||'')}"><button class="btn sm" type="submit">Lưu</button></form>
 ${R.length?`<p class="small" style="margin:6px 0 0">Cần cải tiến vì: ${R.map(esc).join(' · ')}</p>`:''}
 <div class="mini">${p.isComp?`<div><b>${p.cost!=null?tr(p.cost):'—'}</b><span>Giá vốn/bé</span></div><div><b>${usedIn(id).length}</b><span>Gói đang dùng</span></div>`:`<div><b>${p.price?vnd(p.price):'—'}</b><span>Giá bán${cf.length?' · <b style="color:var(--bad)">lệch</b>':''}</span></div><div class="${m!=null&&m<.35?'hot':''}"><b>${pct(m)}</b><span>Biên lời</span></div><div><b>${s&&s.y['2026']?tr(s.y['2026'][1]):'—'}</b><span>Bán 2026</span></div>`}
 <a href="#sp/${enc(id)}/duan" class="mk"><b style="font-size:15px">${(()=>{const c=plOf(id);return c.length?esc(c[0])+(c.length>1?' +'+(c.length-1):''):'—'})()}</b><span>Dự án</span></a><a href="#sp/${enc(id)}/duan" class="mk"><b>${ntk}</b><span>Task</span></a></div>
 ${p.deleted?`<p class="warn">Món này đã xoá khỏi danh sách lúc ${fmtT(S.edits[id]?.at)}. <button class="btn sm" data-undel7="${esc(id)}">Khôi phục</button></p>`:''}<div class="row acts"><button class="btn sm" data-tkopen="${esc(id)}">＋ Task</button><a class="btn ghost sm" href="#sp/${enc(id)}/dev">Phát triển</a>${fd?ext(DRV(fd),'Hồ sơ','btn ghost sm'):''}${cf.length?`<a class="btn ghost sm" href="#xuly/G-${enc(id)}">Xử lý giá lệch</a>`:''}${p.deleted?'':`<button class="btn ghost sm del" data-del7="${esc(id)}">${st.delc===id?'Bấm lần nữa để xoá':'Xoá'}</button>`}</div></div></div>
 <nav class="stabs" aria-label="Mục của sản phẩm">${PT.map(([t,l])=>`<a href="#sp/${enc(id)}/${t}"${t===tab?' aria-current="page"':''}>${l}${t==='gia'&&cf.length||t==='review'&&ninc?'<span class="d"></span>':''}</a>`).join('')}</nav><div id="sptab">${SPV2[tab](p)}</div>`};

/* --- Dự án --- */
const vDuan5=key=>{if(window.SPLIVE&&!LNK)loadLinks();if(key){const pr=allProj().find(p=>p.key===key);if(!pr)return '<a class="back" href="#duan">← Dự án</a><h1>Không thấy dự án</h1>';
  const ids=prodIdsOf(pr),tk=TASKS.filter(t=>pr.tk?.includes(t[0])||ids.includes(t[4])),v=pct5(pr);
  return `<a class="back" href="#duan">← Dự án</a>`+head(esc(pr.t),pr.strat?esc(pr.code)+' · Định hướng › Dự án chiến lược':'Dự án của phòng · chưa có mã bên Định hướng')+
  `<div class="g2"><div class="card"><div class="sech"><h3>Thông tin</h3>${pjActs10(pr)}</div>${pjEditForm10(pr)}<dl class="kv">${pr.st?`<dt>Trạng thái</dt><dd>${stTag5(pr.st)}</dd>`:''}<dt>Tiến độ</dt><dd><div class="prog"><i style="width:${v}%"></i></div>${v}%</dd><dt>Mốc</dt><dd>${esc(pr.when||'—')}</dd>${pr.dept?`<dt>Bộ phận</dt><dd>${esc(pr.dept)}</dd>`:''}${pr.goal?`<dt>Mục tiêu</dt><dd>${esc(pr.goal)}</dd>`:''}${pr.kpi?`<dt>KPI</dt><dd>${esc(pr.kpi)}</dd>`:''}${pr.next?`<dt>Bước tiếp</dt><dd><b>${esc(pr.next)}</b></dd>`:''}</dl>
  ${pr.strat?(window.SPLIVE?'':`<p class="small">Bên Task OS có ${pr.ntk||0} việc gắn mã dự án này.${pr.ntk?' '+ext(TASK_URL,'Mở Task OS','lk'):''}</p>`):'<p class="small">Khi chị duyệt, Kế hoạch tạo mã dự án bên Định hướng; xem <a href="#xuly/STRATLINK">Cần xử lý</a>.</p>'}</div>
  <div class="card"><h3>Sản phẩm liên quan · ${ids.length}</h3>${prodEdit(pr,ids)}</div>
  ${window.SPLIVE?`<div class="card span2">${pjTaskBox(pr)}</div>`:tk.length||pageTasks(ids).length?`<div class="card span2"><h3>Task</h3>${taskList(ids[0]||'',tk,ids)}</div>`:''}</div>`}
 const row=pr=>{const ids=prodIdsOf(pr),v=pct5(pr);return `<tr><td><a class="t" href="#duan/${enc(pr.key)}">${esc(pr.t)}</a><div class="sub">${pr.strat?esc(pr.code)+' · ':''}${pr.st?stTag5(pr.st):pr.isNew?'mới thêm trên trang':''}</div></td><td style="min-width:120px"><div class="prog"><i style="width:${v}%"></i></div><span class="sub">${v}%</span></td><td>${prodEdit(pr,ids)}</td></tr>`};
 const tb=L=>L.length?`<div class="pjgrid">${L.map(pr=>{const ids=prodIdsOf(pr),v=pct5(pr);return `<div class="card pjc"><div class="sech"><a class="t" href="#duan/${enc(pr.key)}"><b>${esc(pr.t)}</b></a>${pr.st?stTag5(pr.st):pr.isNew?'<span class="tag mute">Mới thêm</span>':''}</div>
  <div class="sub">${pr.strat?esc(pr.code):'Chưa có mã bên Định hướng'}${pr.when?' · '+esc(pr.when):''}</div><div class="pjp"><div class="prog"><i style="width:${v}%"></i></div><b>${v}%</b></div>
  <div class="pjh">Sản phẩm liên quan · ${ids.length}</div>${prodEdit(pr,ids)}${pjTaskBox(pr,4)}</div>`}).join('')}</div>`:'<div class="empty">Chưa có dự án.</div>';
 const A=allProj(),st1=A.filter(p=>p.strat),loc=A.filter(p=>!p.strat);
 return head('Dự án','Dự án chiến lược của vườn. Tiến độ tính theo bước của các món trong dự án. Bấm dự án để xem thông tin'+(ME().isChi?', sửa hoặc xoá.':'. Chỉ chị sửa, xoá dự án.'))+tb(st1)+
 `<section class="sec"><div class="sech"><h2>Của phòng, chưa có mã bên Định hướng</h2></div>${tb(loc)}</section>
 <details class="sec"><summary>＋ Thêm dự án của phòng</summary><form class="card" id="fproj"><div class="fg"><label>Tên dự án<input id="pj_t" required></label><label>Mục tiêu (con số)<input id="pj_goal"></label><label>Mốc thời gian<input id="pj_when"></label><label>Người phụ trách<input id="pj_owner"></label><input type="hidden" id="pj_next" value=""></div><button class="btn" type="submit">Lưu dự án</button><p class="small">Chỉ lưu trên trang. Mã chính thức do Kế hoạch tạo bên Định hướng khi chị duyệt.</p></form></details>`};

/* --- Cần xử lý: gộp Chờ duyệt + Audit --- */
const ov=a=>({...a,...(S.approve[a.key]||{}),key:a.key});
const OTHER=[['O-PERF','27_DB_Performance trống','Chưa có số bán theo sản phẩm trong Product OS.','Em đổ số KiotViet theo tháng vào bảng này sau khi chị duyệt.'],['O-OWNER','Chưa biết ai phụ trách từng món','Cột Owner_Employee_ID trong 20_DB_Products trống.','Chị giao người phụ trách cho từng nhóm món; em ghi mã nhân viên từ People OS.'],['O-QUYEN','Quyền giá Sales mới có 1 dòng nháp','Sales chưa biết được giảm tối đa bao nhiêu.','Chị chốt mức giảm theo nhóm món.'],['O-REF','Bánh bim bim báo lỗi #REF! ở nhóm sản phẩm','Công thức nhóm sản phẩm trỏ sai ô.','Em sửa công thức khi chị cho ghi Product OS.'],['O-SPACE','Chưa có cột Không gian trong 20_DB_Products','Chưa lọc được theo A trải nghiệm, B ẩm thực, C thương mại.','Thêm cột Không gian và Loại mục.']];
const XL=()=>{const L=[];
 allAppr().forEach(a=>L.push({...a,kind:'duyet',where:a.ids?.[0]&&byAll[a.ids[0]]?['#sp/'+enc(a.ids[0])+'/gia','Trang món · Phiên bản giá']:a.href?[a.href,'Bản nháp']:null}));
 CONF.forEach(c=>L.push(ov({key:'G-'+c.id,g:'Giá lệch giữa các bảng',ids:[c.id],t:'Giá lệch: '+(byAll[c.id]?.name||c.id),d:c.t,r:'Chị chọn một giá; em sửa các bảng còn lại cho khớp. Web không tự chọn giá.',where:[OS,'Product OS · '+c.src,1]})));
 const lowM=ALL.filter(p=>!p.isComp&&mg(p)!=null&&mg(p)<.35&&cls(p)!=='off').sort((a,b)=>mg(a)-mg(b));
 lowM.forEach(p=>L.push(ov({key:'B-'+p.id,g:'Biên dưới 35%',ids:[p.id],t:`Biên thấp: ${p.name} (${pct(mg(p))})`,d:`Giá bán ${vnd(p.price)}, giá vốn ${vnd(p.cost)}.`,r:'Kiểm lại thành phần và giá vốn; nếu đúng thì tạo phiên bản giá mới để chị duyệt.',where:['#sp/'+enc(p.id)+'/tong','Trang món · thành phần và giá vốn']})));
 const gaps=P.filter(p=>p.kind!=='comp'&&p.stage!=='Loại bỏ'&&missing(p).length);
 L.push(ov({key:'M-ALL',g:'Thiếu dữ liệu',t:gaps.length+' món thiếu dữ liệu',d:gaps.slice(0,8).map(p=>p.name+': '+missing(p).join(', ')).join('; ')+(gaps.length>8?'; …':''),r:'Bổ sung dần, ưu tiên món đang bán: ảnh thật, tiêu chuẩn, giá vốn.',where:['#sanpham/good','Danh sách sản phẩm']}));
 const noSp=TASKS.filter(t=>!t[4]);if(noSp.length)L.push(ov({key:'T-NOSP',g:'Task OS',t:noSp.length+' task chưa ghi sản phẩm',d:noSp.map(t=>t[0]+' '+t[1]).join('; '),r:'Thêm "SP: mã + tên" vào ghi chú task.',where:[TASK_URL,'Task OS',1]}));
 OTHER.forEach(o=>L.push(ov({key:o[0],g:'Dữ liệu Product OS',t:o[1],d:o[2],r:o[3],where:[OS,'Product OS',1]})));
 L.push(ov({key:'RDTABLE',g:'Hệ thống',t:'Nối Phát triển về Product OS',d:'Tab Product Development chỉ có 10 cột, chưa đủ để theo giai đoạn, chi phí, giá, lần thử, cổng duyệt.',r:'Dùng tab Product Development làm bảng R&D chính, thêm 12 cột (xem trang Phát triển). Không tạo bảng mới.',where:['#ptrien','Trang Phát triển']}));
 L.push(ov({key:'SOPMOVE',g:'Hệ thống',t:'Chuyển 6 quy trình nháp sang Vận hành',d:'6 quy trình phòng Sản phẩm soạn (phát triển món, đổi giá, mở bán, hồ sơ…) đang nằm ở trang này, chưa ở Vận hành › Quy trình và SOP.',r:'Chị duyệt thì em tạo bản Google Docs trong 02 — SOP LIBRARY và gỡ khỏi trang này.',where:[DRV(VH_LIB),'Vận hành · 02 — SOP LIBRARY',1],more:['#sop','Xem 6 bản nháp']}));
 L.push(ov({key:'STRATLINK',g:'Hệ thống',t:'Tạo mã bên Định hướng cho 4 dự án của phòng',d:'Măng cụt sấy, Mùa Về thăm Ngoại, Cơm quê phần, Combo mâm quê chưa có mã dự án bên Định hướng.',r:'Kế hoạch tạo mã (hoặc gộp vào dự án có sẵn) khi chị duyệt.',where:['#duan','Trang Dự án']}));
 return L};
const tkOf=a=>{const e=Object.entries(S.tasks).find(([k,v])=>v.src===a.key);if(e)return {id:'Trên trang',t:e[1].t,who:e[1].who};const t=TASKS.find(t=>a.tk?.includes(t[0]));return t?{id:t[0],t:t[1],who:t[2]}:null};
const whereL=w=>w?(w[2]?ext(w[0],esc(w[1]),'lk'):`<a href="${w[0]}">${esc(w[1])} →</a>`):'<span class="sub">—</span>';
const DEC2=['Đã xử lý','Đang xử lý','Bỏ qua'];
const vXuly=key=>{const L=XL();
 if(key){const a=L.find(x=>x.key===key);if(!a)return '<a class="back" href="#xuly">← Cần xử lý</a><h1>Không thấy việc này</h1>';const tk=tkOf(a),DD=a.kind==='duyet'?DEC:DEC2;
  return `<a class="back" href="#xuly">← Cần xử lý</a>`+head(esc(a.t),esc(a.g))+`<div class="g2"><div class="card"><h3>Vấn đề</h3><p>${esc(a.d)}</p><h3>Em đề xuất</h3><p>${esc(a.r||'—')}</p>
  <h3>Xử lý ở đâu</h3><p>${whereL(a.where)}${a.more?' · '+whereL(a.more):''}</p>${(a.ids||[]).filter(i=>byAll[i]).map(i=>`<a class="btn ghost sm" style="margin:0 6px 6px 0" href="#sp/${enc(i)}">${esc(byAll[i].name)}</a>`).join('')}
  <h3>Task</h3>${tk?`<p><span class="tag ok">Đã có task</span> ${esc(tk.id)} · ${esc(tk.t)}${tk.who?' · '+esc(tk.who):''}</p>`:`<form id="fxtask" data-key="${esc(key)}" class="qt"><input id="xt_t" value="${esc(a.t)}" aria-label="Tên task"><input id="xt_who" placeholder="Người làm" aria-label="Người làm"><input type="date" id="xt_due" aria-label="Hạn"><button class="btn sm" type="submit">Chuyển thành task</button></form>`}</div>
  <form class="card" id="fdec" data-key="${esc(key)}"><h3>Xử lý</h3>${a.decision?`<p><span class="tag ${/Duyệt|Đã xử lý/.test(a.decision)&&a.decision!=='Không duyệt'?'ok':a.decision==='Không duyệt'||a.decision==='Bỏ qua'?'bad':'amb'}">${esc(a.decision)}</span> lúc ${fmtT(a.at)}</p>`:''}
  <div class="chips" role="group" aria-label="Quyết định">${DD.map(d=>`<label class="rad"><input type="radio" name="dec" value="${d}"${a.decision===d?' checked':''}> ${d}</label>`).join('')}</div>
  <div class="fg"><label class="full">Ghi chú<textarea id="dec_note" rows="3">${esc(a.note||'')}</textarea></label></div>
  <details${a.custom?' open':''}><summary>Sửa nội dung</summary><div class="fg"><label class="full">Tên việc<input id="dec_t" value="${esc(a.t)}"></label><label class="full">Vấn đề<textarea id="dec_d" rows="3">${esc(a.d)}</textarea></label><label class="full">Đề xuất<textarea id="dec_r" rows="2">${esc(a.r||'')}</textarea></label></div></details>
  <div class="row"><button class="btn" type="submit">Lưu</button>${a.decision?'<button class="btn ghost" type="button" data-undo>Mở lại</button>':''}</div><p class="small">Việc ghi Product OS, Task OS em làm theo đợt sau khi chị xác nhận.</p></form></div>`}
 const pend=L.filter(a=>!a.decision),done=L.filter(a=>a.decision),SEC=[['Chị duyệt',a=>a.kind==='duyet'],['Giá lệch',a=>a.g==='Giá lệch giữa các bảng'],['Biên dưới 35%',a=>a.g==='Biên dưới 35%'],['Dữ liệu và hệ thống',a=>a.kind!=='duyet'&&!['Giá lệch giữa các bảng','Biên dưới 35%'].includes(a.g)]];
 const row=a=>{const tk=tkOf(a);return `<tr><td><a class="t" href="#xuly/${enc(a.key)}">${esc(a.t)}</a><div class="sub">${esc(a.d).slice(0,100)}${a.d.length>100?'…':''}</div></td><td>${whereL(a.where)}</td><td>${tk?`<span class="tag ok">${esc(tk.id)}</span>`:`<button class="btn ghost sm" data-x2t="${esc(a.key)}">Chuyển thành task</button>`}</td><td>${a.decision?`<span class="tag mute">${esc(a.decision)}</span>`:'<span class="tag amb">Chờ</span>'}</td></tr>`};
 const tb=R=>`<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Việc</th><th>Xử lý ở đâu</th><th>Task</th><th>Trạng thái</th></tr></thead><tbody>${R.map(row).join('')}</tbody></table></div></div>`;
 const changes=[...Object.entries(S.edits).map(([k,v])=>[k,'Sửa món: '+(byAll[k]?.name||k),v.at]),...Object.values(S.incidents).map(v=>[v.pid,'Sự cố: '+(byAll[v.pid]?.name||v.pid),v.at]),...Object.values(S.tasks).map(v=>[v.pid,'Task mới: '+v.t,v.at])];
 return head('Cần xử lý',`${pend.length} việc chờ. Gộp việc chị duyệt và kết quả audit Product OS. Bấm vào việc để xem vấn đề, sửa nội dung, chuyển thành task.`)+
 SEC.map(([t,f])=>{const R=pend.filter(f);return R.length?`<section class="sec"><h2>${t} · ${R.length}</h2>${tb(R)}</section>`:''}).join('')+
 `<details class="sec"><summary>＋ Thêm việc</summary><form class="card" id="fnewap"><div class="fg"><label class="full">Tên việc<input id="na_t" required></label><label class="full">Vấn đề<textarea id="na_d" rows="2"></textarea></label><label>Nhóm<input id="na_g" value="Việc thêm"></label><label>Món liên quan<select id="na_p">${opt('','Không có','')}${ALL.map(p=>opt(p.id,p.name,'')).join('')}</select></label></div><button class="btn" type="submit">Thêm</button></form></details>
 <section class="sec"><h2>Đang chờ người khác</h2><ul class="l card">${WAIT.map(w=>`<li><div><div class="t">${esc(w.t)}</div><div class="sub">${esc(w.who)}</div></div><span class="tag sky">Đang chờ</span></li>`).join('')}</ul></section>
 ${done.length?`<details class="sec"><summary>Đã xử lý · ${done.length}</summary>${tb(done)}</details>`:''}
 <section class="sec"><h2>Thay đổi trên trang chờ ghi vào OS</h2>${changes.length?`<ul class="l card">${changes.sort((a,b)=>b[2]-a[2]).map(c=>`<li><div>${c[0]?`<a class="t" href="#sp/${enc(c[0])}">${esc(c[1])}</a>`:`<div class="t">${esc(c[1])}</div>`}</div><span class="sub">${fmtT(c[2])}</span></li>`).join('')}</ul>`:'<div class="empty">Chưa có thay đổi nào.</div>'}</section>`};

/* --- Sự kiện --- */
pg.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-bg]')){const k=x.dataset.bg;st.bo[k]=!st.bo[k];route(true)}
 else if(x=q('[data-bm]')){st.bm=x.dataset.bm===st.bm?'':x.dataset.bm;route(true);if(st.bm)$('bm')?.scrollIntoView({block:'nearest'})}
 else if(x=q('[data-tkopen]')){const id=x.dataset.tkopen;st.tkOpen=id||null;if(id&&!/\/duan$/.test(location.hash))location.hash='sp/'+enc(id)+'/duan';else route(true);setTimeout(()=>$('tk_t')?.focus(),50)}
 else if(x=q('[data-x2t]')){const a=XL().find(z=>z.key===x.dataset.x2t);if(a&&await save('tasks','X'+uid(),{pid:a.ids?.[0]||'',t:a.t,who:'',due:'',kind:'Cần xử lý',note:'',src:a.key}))route(true)}
 else if(x=q('[data-ideasend]')){const id=x.dataset.ideasend,d=S.dev[id]||{idea:{},cost:{},price:{},tries:[]};
  if(await save('dev',id,{...d,ideaSent:true})){await save('approve','I'+id,{custom:true,g:'Duyệt ý tưởng',ids:[id],t:'Duyệt ý tưởng: '+(byAll[id]?.name||id),d:`Khách: ${d.idea?.who||'—'}. Vì sao: ${d.idea?.why||'—'}. ${(d.notes||[]).length} góp ý.`,r:'Duyệt thì sang Đánh giá (tính chi phí, giá).'});route(true)}}
 else if(x=q('[data-ideaback]')){const id=x.dataset.ideaback;if(await save('dev',id,{...(S.dev[id]||{}),ideaSent:false}))route(true)}
 else if(x=q('[data-mv]')){const id=x.dataset.mv,to=x.dataset.to;
  if(x.dataset.ok==='idea'&&S.approve['I'+id])await save('approve','I'+id,{...S.approve['I'+id],decision:'Duyệt'});
  if(x.dataset.ok==='open'&&S.approve['D'+id])await save('approve','D'+id,{...S.approve['D'+id],decision:'Duyệt'});
  if(x.dataset.ap){const p=byAll[id],d=devOf(id),k=devCalc(p,d),g=gates(p,d);await save('approve','D'+id,{custom:true,g:'Duyệt mở bán',ids:[id],t:'Duyệt mở bán: '+p.name,d:`Giá vốn đủ ${vnd(k.full)}; giá vừa ${vnd(k.lv[1].pr)} (biên ${pct(k.lv[1].m)}); ${d.tries.length} lần thử; cổng đạt ${g.filter(z=>z[1]).length}/${g.length}.`,r:'Duyệt thì sang Sẵn sàng mở bán và giao Marketing.'})}
  if(await mvStage(id,to))route(true)}
 else if(x=q('[data-note]')){const id=x.dataset.note,w=x.closest('.row'),txt=w.querySelector('[data-ntxt]').value.trim();if(!txt)return;const d=S.dev[id]||{idea:{},cost:{},price:{},tries:[]};
  if(await save('dev',id,{...d,notes:[...(d.notes||[]),{txt,dept:w.querySelector('[data-ndept]').value,by:w.querySelector('[data-ndept]').value,at:Date.now()}]}))route(true)}
 else if(x=q('[data-tomkt]')){const id=x.dataset.tomkt,p=byAll[id];if(await save('mkt','M'+id,{...(S.mkt['M'+id]||{}),pid:id,name:p.name+' · ra mắt',goal:'',from:'',to:'',ch:'',budget:'',status:'Ý tưởng',idea:'',todo:''})){st.mk={...S.mkt['M'+id],_id:'M'+id};location.hash='mkt'}}
});
pg.addEventListener('submit',async e=>{const f=e.target;
 if(f.id==='ftask')st.tkOpen=null;
 if(f.id==='fidea'){e.stopImmediatePropagation();e.preventDefault();if(!V('id_n'))return;const id='MOI-'+uid().slice(-5).toUpperCase();
  if(await save('newprod',id,{name:V('id_n'),sp:V('id_sp'),uom:''})){await save('dev',id,{idea:{who:V('id_who'),why:V('id_why'),by:V('id_by'),dept:V('id_dept')},cost:{},price:{},tries:[],notes:[]});await save('mkt','M'+id,{pid:id,name:'Nội dung bán cho '+V('id_n'),status:'Ý tưởng',from:'',to:'',ch:'',idea:'Phát triển SP vừa có ý tưởng mới; Marketing góp ý từ bước Ý tưởng, làm nội dung khi món sang bước Chương trình.',src:'ptrien'});applyEdits();location.hash='sp/'+id+'/dev';return}route(true)}
 if(f.id==='fxtask'){e.stopImmediatePropagation();e.preventDefault();const a=XL().find(z=>z.key===f.dataset.key);if(a&&await save('tasks','X'+uid(),{pid:a.ids?.[0]||'',t:V('xt_t')||a.t,who:V('xt_who'),due:V('xt_due'),kind:'Cần xử lý',note:'',src:a.key}))route(true)}},true);



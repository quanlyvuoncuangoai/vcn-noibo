const SHEET='https://docs.google.com/spreadsheets/d/17RUtjVX3TCgUQqSIqeLm1OQCDDuqzdS8ragwrbjYjSU/edit';
const TH={days:30,count:2,star:4.5};
const INC=[];
const PROJ={'CHUA-MA-MOCUA':'CD-MOCUA · Ra mắt cửa hàng 27/12','CHUA-MA-BOX':'CD-TRUONG · Bộ quà gửi trường','CHUA-MA-MCS':'CD-MANGCUTSAY · Măng cụt sấy'};
const COMP={
'VCN-KIT-COMBO':[['VCN-KIT-CAY','Kit trồng rau'],['VCN-KIT-GOM','Kit nặn gốm']],
'VCN-MA-018':['Canh','Rau','Món mặn','Cơm','Trái cây (Vườn lo)'],
'VCN-MA-019':['1 canh','1 rau','2 món mặn khác nhau','2 phần cơm','Trái cây (Vườn lo)'],
'VCN-DV-027':[['VCN-DV-020','2 vé tham quan người lớn'],['VCN-DV-021','1 vé bé, giá trong combo 159.000đ'],'1 workshop người lớn tặng kèm'],
'VCN-DV-032':[['VCN-DV-020','2 vé tham quan người lớn'],['VCN-DV-021','2 vé bé, giá trong combo 159.000đ']],
'VCN-DV-030':[['VCN-DV-010','Gà nướng']],
'VCN-DV-026':[['VCN-DV-010','Gà nướng'],['VCN-GO-042','Mì xào'],['VCN-GO-037','Rau luộc/xào']],
'VCN-DV-028':[['VCN-MA-010','Mẹt đồng quê']],
'VCN-DV-029':[['VCN-MA-010','Mẹt đồng quê'],['VCN-GO-042','Mì xào'],['VCN-GO-037','Rau luộc/xào']],
'VCN-CT-CQT-01-GD21':[['VCN-CT-CQT-01-NL','2 vé người lớn'],['VCN-CT-CQT-01-BE','1 vé bé']],
'VCN-DV-006':[['VCN-DV-001','Vé hái trái cây người lớn'],'Vé bé và 1 suất workshop dùng chung'],
'VCN-DV-007':[['VCN-DV-001','Vé hái trái cây người lớn'],'Vé bé và 1 suất workshop dùng chung'],
'CHUA-MA-BOX':['Túi thơm','Kit hạt giống','Bao bì box (đặt 115 cái)'],
'CHUA-MA-MOCUA':['Chậu cây','Kit trồng cây','Kit gốm']
};
const ALL=P.filter(p=>p.kind!=='comp').concat(EXTRA_KANBAN.map(x=>({id:x.id,name:x.name,sp:x.sp,grp:'R&D',stage:x.stage,kind:'rd',note:x.note,price:null,cost:null,ch:'',img:'',season:'',supply:'',kiot:'',owner:''})));
const byAll=Object.fromEntries(ALL.map(p=>[p.id,p]));
const COLS=[
 {k:'improve',t:'Cần cải tiến',d:'Đang bán nhưng vượt ngưỡng sự cố, sao thấp, biên dưới 35% hoặc giá lệch giữa các bảng.',c:'var(--bad)'},
 {k:'dev',t:'Đang phát triển',d:'Ý tưởng, đánh giá, thử nghiệm, chờ chị duyệt.',c:'var(--sky)'},
 {k:'ready',t:'Sẵn sàng mở bán',d:'Đã duyệt, đang chờ đủ điều kiện để bán.',c:'var(--amber)'},
 {k:'good',t:'Đang bán ổn',d:'Chưa chạm ngưỡng nào.',c:'var(--ok)'}];
const DEV=['Ý tưởng','Đánh giá','Thử nghiệm','Chờ duyệt'];
const incOf=id=>INC.filter(i=>i.sp===id);
const reasons=p=>{const r=[],I=incOf(p.id),now=Date.now();
 const recent=I.filter(i=>(i.type==='Sự cố'||i.type==='Khiếu nại')&&now-i.date<=TH.days*864e5).length;
 if(recent>=TH.count)r.push(recent+' sự cố/khiếu nại trong '+TH.days+' ngày');
 const st=I.filter(i=>i.star),avg=st.length?st.reduce((a,b)=>a+b.star,0)/st.length:null;
 if(avg!=null&&avg<TH.star)r.push('Sao TB '+avg.toFixed(1));
 if(I.some(i=>i.level==='Khẩn · an toàn'))r.push('Có sự cố an toàn');
 const m=mg(p);if(m!=null&&m<.35)r.push('Biên '+pct(m)+', dưới 35%');
 if(conflictIds.has(p.id))r.push('Giá lệch giữa các bảng');
 if(p.stage==='Đo lường & cải tiến')r.push('Đang ở bước đo lường & cải tiến');
 return r};
const cls=p=>{const s=p.stage;if(p.isComp)return s==='Tạm ngừng'||s==='Loại bỏ'?'off':'comp';if(s==='Tạm ngừng'||s==='Loại bỏ')return 'off';if(DEV.includes(s))return 'dev';if(s==='Sẵn sàng ra mắt')return 'ready';return reasons(p).length?'improve':'good'};
const nextOf=p=>TRIAL[p.id]?.n||(p.stage==='Sẵn sàng ra mắt'?(READY.find(r=>r.id===p.id)?'Còn '+READY.find(r=>r.id===p.id).c.filter(x=>x==='miss').length+' điều kiện bắt buộc chưa đủ':'Kiểm checklist mở bán'):'');
const tasksOf=id=>TASKS.filter(t=>t[4]===id);
const SPN={A:'Trải nghiệm',B:'Ẩm thực',C:'Thương mại'};
const st={sp:'',q:'',open:{},yr:'2026',bq:''};
const SBY=Object.fromEntries(SALES.rows.map(r=>[r.id,r]));
const tr=n=>n==null?'—':(n/1e6).toLocaleString('vi-VN',{maximumFractionDigits:1})+' tr';
const nm=r=>byAll[r.id]?.name||r.n;
const delta=(a,b)=>!a?(b?'<span class="up">mới</span>':'—'):`<span class="${b>=a?'up':'dn'}">${b>=a?'+':''}${Math.round((b-a)/a*100)}%</span>`;
const MON=['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'];
const marginBar=p=>{const m=mg(p);if(m==null)return `<p class="miss">${p.price?'Chưa có giá vốn nên chưa tính được biên.':'Chưa có giá bán.'}</p>`;
 const w=Math.max(0,Math.min(1,m));return `<div class="margin"><div class="track"><i class="${m<.35?'lo':''}" style="width:${w*100}%"></i></div><div class="tgt"><span>mục tiêu 35%</span></div></div>`};
const compList=p=>{const c=COMP[p.id];if(!c)return '<div class="empty">Chưa ghi thành phần. Danh sách đầy đủ nằm ở 22_DB_BOM và 23_DB_Package_Components trong Product OS.</div>';
 return '<ul class="l">'+c.map(x=>Array.isArray(x)?`<li><div><a class="t" href="#sp/${encodeURIComponent(x[0])}">${esc(x[1])}</a><div class="sub">${esc(x[0])}${byAll[x[0]]?' · '+esc(byAll[x[0]].name):''}</div></div>${byAll[x[0]]?.price?'<span class="tag">'+vnd(byAll[x[0]].price)+'</span>':''}</li>`:`<li><div class="t">${esc(x)}</div></li>`).join('')+'</ul>'};
const usedIn=id=>Object.entries(COMP).filter(([k,v])=>v.some(x=>Array.isArray(x)&&x[0]===id)).map(([k])=>byAll[k]).filter(Boolean);
const D={ok:'✓',miss:'✕',unk:'?',na:'–'};

const salesBox=p=>{const s=SBY[p.id];
 if(!s)return `<div class="empty">Không có dòng bán nào trên KiotViet từ 21/03/2025 đến 12/07/2026.${p.ch&&p.ch.includes('T')?' Chương trình trường không bán qua KiotViet nên cần lấy số từ sổ đoàn.':''}</div>`;
 const ys=['2025','2026'].filter(y=>s.y[y]);
 const gp=y=>p.cost!=null&&s.y[y]?s.y[y][1]-s.y[y][0]*p.cost:null;
 return `<div class="scroll"><table class="stack"><thead><tr><th>Năm</th><th>Số lượng</th><th>Doanh thu</th><th>Số hóa đơn</th><th>Lãi gộp ước</th></tr></thead><tbody>${ys.map(y=>`<tr><td><b>${y}</b>${y==='2025'?' <span style="color:var(--mute);font-size:13px">từ 21/3</span>':' <span style="color:var(--mute);font-size:13px">tới 12/7</span>'}</td><td>${s.y[y][0].toLocaleString('vi-VN')}</td><td><b>${vnd(s.y[y][1])}</b></td><td>${s.y[y][2]}</td><td>${gp(y)!=null?vnd(gp(y)):'<span class="miss">Chưa có giá vốn</span>'}</td></tr>`).join('')}</tbody></table></div>
 <p style="margin:12px 0 4px"><b>Cùng kỳ 1/6 đến 12/7:</b> 2025 ${tr(s.sp['2025']||0)}, 2026 ${tr(s.sp['2026']||0)} (${delta(s.sp['2025']||0,s.sp['2026']||0)})</p>
 ${monthBars(s.m)}
 <p style="font-size:13px;color:var(--mute);margin:10px 0 0">Gom các mã KiotViet: ${esc(s.kv.join(', '))}. Doanh thu theo dòng hàng, chưa trừ giảm giá trên cả hóa đơn. Lãi gộp ước = doanh thu trừ số lượng nhân giá vốn hiện tại trong Product OS.</p>`};

const IMG=new Set(['VCN-MA-018','VCN-MA-019','VCN-DV-039','VCN-MA-008','VCN-GO-043','VCN-DV-024','VCN-MA-011','VCN-DV-013','VCN-DV-010','VCN-DV-020','VCN-GO-038','VCN-DV-009','VCN-DV-015','KV-SP000223','VCN-GO-042','VCN-MA-010','VCN-DV-011']);
const imgKey=id=>id.replace('KV:','KV-');
const REAL={'VCN-DV-010':'Ảnh thật · KHO MEDIA 2023','VCN-GO-038':'Ảnh thật · KHO MEDIA 2023','VCN-MA-018':'Ảnh thật · mâm cơm quê 2023','VCN-MA-019':'Ảnh thật · mâm cơm quê 2023'};
const GRP=[
 ['ve','Vé và trải nghiệm',id=>/^VCN-(DV-0(0[1267]|2[017]|3[2-7])|CT-)/.test(id)],
 ['mon','Món ăn',id=>/^VCN-(MA|GO)-|^VCN-DV-0(09|10|18)$/.test(id)],
 ['combo','Combo ăn uống',id=>/^VCN-DV-0(11|24|2[689]|30)$/.test(id)],
 ['trai','Trái cây và nông sản',id=>/^VCN-NS-|^VCN-DV-01[3-6]$/.test(id)],
 ['nuoc','Nước uống',id=>/^VCN-NU-/.test(id)],
 ['kem','Kem, bánh kẹo, đồ chơi',id=>/^VCN-(AV|BK|DC)-/.test(id)],
 ['dv','Dịch vụ thêm và đồ dùng',id=>/^VCN-DV-0[45]\d$|^VCN-DV-03[89]$|^KV:SP000223$/.test(id)],
 ['khac','Mã chưa có trong Product OS hoặc đã xoá',()=>true]];
const grpOf=r=>GRP.find(g=>g[2](r.id))[0];
const LV=[['tot','Bán tốt','ok'],['on','Bán ổn','sky'],['cham','Bán chậm','amb'],['khong','Không bán năm này','mute']];
const level=(v,tot)=>!v?'khong':v/tot>=.02?'tot':v/tot>=.003?'on':'cham';
const pic=r=>{const k=imgKey(r.id);return IMG.has(k)?`<div class="pc"><img src="img/${k}.jpg" alt="${esc(nm(r))}" loading="lazy"><small class="${REAL[k]?'real':''}">${REAL[k]||'Ảnh minh họa AI'}</small></div>`:`<div class="pc none"><span class="ini">${esc(nm(r).split(/\s|·/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase())}</span><small>Chưa có ảnh</small></div>`};


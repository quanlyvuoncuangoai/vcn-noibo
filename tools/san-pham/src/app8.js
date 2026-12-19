/* ===== Bản 9 (17/12) · Dự án & task đọc thật Task OS, Strategy OS; Hồ sơ có nút tạo thư mục sản phẩm; Chương trình ra mắt về tab Marketing; Đo lường về tab Review ===== */

/* --- Chương trình ra mắt (trước là bước 3 của Phát triển) nằm cuối tab Marketing --- */
const oldMkt8=SPV2.mkt,oldReview8=SPV2.review;
SPV2.mkt=p=>oldMkt8(p)+`<details class="sec"${st.d2open||st.d2?.id===p.id?' open':''}><summary><b>Ra mắt, mã ưu đãi, lịch chạy</b> <span class="sub">chương trình ra mắt, giao Marketing, mã ưu đãi dùng chung</span></summary>${stepBody(p,2)}</details>`;
/* --- Đo lường làm sau khi mở bán, nằm trong Review & sự cố --- */
SPV2.review=p=>oldReview8(p)+`<details class="sec"${st.d4?.id===p.id?' open':''}><summary><b>Đo lường sau mở bán</b> <span class="sub">chỉ số, các lần làm thử, ảnh thật (không bắt buộc khi phát triển)</span></summary>${stepBody(p,4)}</details>`;

/* --- Dự án & task: dự án thật bên Định hướng, việc thật bên Task OS --- */
const oldDuan8=SPV2.duan;
let LNK=null,lnkBusy=false;
const loadLinks=async(force)=>{if(!window.SPLIVE||lnkBusy||(LNK&&!force))return;lnkBusy=true;try{LNK=await window.SPLIVE.links()}catch(e){LNK={err:e.message||String(e),projects:[],tasks:[],depts:[]}}lnkBusy=false;if(!busy())route(true)};
const plOf=id=>{const v=S.plinks[id];if(v&&Array.isArray(v.codes))return v.codes;const pr=projOf2(id);return pr?.code?[pr.code]:[]};
const hasSP=(n,id)=>new RegExp('SP: '+id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\w-])').test(n||'');
const ddmy=v=>v?v.split('-').reverse().join('/'):'';
const tkTone=s=>s==='Hoàn thành'?'ok':s==='Đang làm'||s==='Chờ kiểm tra'?'amb':s==='Đã hủy'||s==='Tạm cất'?'mute':s==='Cần làm lại'?'bad':'cream';
const tkRow=t=>`<li><div><div class="t">${esc(t['Công việc'])}</div><div class="sub">${esc(t['Mã'])} · ${esc(t['Bộ phận']||'')} · ${esc(t['Người làm']||'chưa giao')}${t['Hạn']?' · hạn '+esc(t['Hạn']):''}${t['Mã dự án']?' · '+esc(t['Mã dự án']):''}</div></div><span class="tag ${tkTone(t['Trạng thái'])}">${esc(t['Trạng thái']||'Chưa làm')}</span></li>`;
SPV2.duan=p=>{const id=p.id;
 if(!window.SPLIVE)return oldDuan8(p);
 if(!LNK){loadLinks();return '<div class="empty">Đang đọc dự án và việc…</div>'}
 const codes=plOf(id),PJ=LNK.projects||[],pj=c=>PJ.find(x=>x.code===c),mark='SP: '+id;
 const own=(LNK.tasks||[]).filter(t=>hasSP(t['Ghi chú'],id)),ownSet=new Set(own.map(t=>t['Mã']));
 const ofProj=(LNK.tasks||[]).filter(t=>codes.includes(t['Mã dự án'])&&!ownSet.has(t['Mã']));
 const open=st.tkOpen===id,dp=LNK.depts||[],dsel=st.tkDept||'Sản phẩm',ppl=(dp.find(x=>x.d===dsel)?.ns||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
 const legacy=pageTasks([id]);
 return `${LNK.err?`<p class="warn">Chưa đọc được Task OS: ${esc(LNK.err)}</p>`:''}<div class="g2"><div class="card"><div class="sech"><h3>Dự án liên quan · ${codes.length}</h3></div>
 ${codes.length?`<ul class="l">${codes.map(c=>{const x=pj(c);return `<li><div><div class="t">${esc(c)}${x?' · '+esc(x.name):''}</div><div class="sub">${x?esc(x.st||'')+(x.end?' · tới '+esc(x.end):''):'Không thấy mã này bên Định hướng'}</div></div><button class="lk" data-plrm="${esc(c)}" data-id="${esc(id)}" aria-label="Bỏ gắn ${esc(c)}">Bỏ</button></li>`}).join('')}</ul>`:'<div class="empty">Món chưa gắn dự án nào.</div>'}
 <div class="row" style="margin-top:10px"><select id="pl_add" aria-label="Gắn thêm dự án">${opt('','＋ Gắn thêm dự án…','')}${PJ.filter(x=>!codes.includes(x.code)&&(!x.rooms||/Sản phẩm/.test(x.rooms))).map(x=>opt(x.code,x.code+' · '+x.name+(x.st?' ('+x.st+')':''),'')).join('')}</select><button class="btn sm" data-pladd="${esc(id)}">Gắn</button></div>
 <p class="small">Dự án lấy từ Định hướng › Dự án chiến lược. Một món gắn được nhiều dự án; việc của dự án hiện ở khung Task.</p></div>
 <div class="card"><div class="sech"><h3>Task · ${own.length+ofProj.length}</h3>${LNK.canAdd?`<button class="btn sm" data-tkopen="${open?'':esc(id)}">${open?'Đóng':'＋ Thêm task'}</button>`:''}</div>
 ${open?`<form id="ftask8" data-id="${esc(id)}" class="card" style="margin:0 0 12px;background:var(--bg2,#faf7f0)"><div class="fg">
  <label class="full">Việc cần làm<input id="t8_t" required minlength="4" placeholder="Ví dụ: Chụp ảnh thật món, cân định lượng 5 phần"></label>
  <label>Bộ phận<select id="t8_d">${(dp.length?dp.map(x=>x.d):['Sản phẩm']).map(x=>opt(x,x,dsel)).join('')}</select></label>
  <label>Người làm${ppl.length?`<select id="t8_w">${ppl.map(x=>opt(x,x,'')).join('')}</select>`:'<input id="t8_w" required placeholder="Tên người làm">'}</label>
  <label>Hạn<input type="date" id="t8_h"></label>
  <label>Thuộc dự án<select id="t8_p">${opt('','Không thuộc dự án',codes[0]||'')}${codes.map(c=>opt(c,c+(pj(c)?' · '+pj(c).name:''),codes[0]||'')).join('')}</select></label>
  <label class="full">Kết quả cần đạt<input id="t8_k"></label></div>
  <p class="small">Task tự ghi <span class="note">${esc(mark)} ${esc(p.name)}</span> và vào Task OS ngay trên web (Google Sheets nhận theo đợt 30 phút).</p>
  <div class="row"><button class="btn" type="submit">Giao task</button></div></form>`:''}
 <h3 style="margin-top:4px">Việc của món · ${own.length}</h3>${own.length?`<ul class="l">${own.map(tkRow).join('')}</ul>`:`<div class="empty">Chưa có việc nào ghi <span class="note">${esc(mark)}</span>.</div>`}
 ${codes.length?`<h3>Việc của dự án · ${ofProj.length}</h3>${ofProj.length?`<ul class="l">${ofProj.slice(0,st.tkAll===id?999:12).map(tkRow).join('')}</ul>${ofProj.length>12&&st.tkAll!==id?`<button class="lk" data-tkall="${esc(id)}">Xem hết ${ofProj.length} việc</button>`:''}`:'<div class="empty">Dự án chưa có việc nào trong Task OS.</div>'}`:''}
 ${legacy.length?`<details class="sec"><summary>Task ghi trên trang trước đây · ${legacy.length}</summary>${taskList(id,[],[id])}</details>`:''}
 <p class="small">${ext(TASK_URL,'Mở Task OS','lk')} · <button class="lk" data-lnkre>Đọc lại</button></p></div></div>`};

/* --- Hồ sơ: mỗi sản phẩm một thư mục trong Product OS (Drive › 05. Hồ sơ từng sản phẩm) --- */
const fdRec=id=>S.folders[id]||(FOLDER[id]?{id:FOLDER[id]}:null);
SPV2.hoso=p=>{const id=p.id,f=fdRec(id),docs=DOCS[id]||[],subs=f?.subs||[],tot=subs.reduce((a,x)=>a+(+x.n||0),0)+(+f?.top||0);
 return `<div class="g2"><div class="card"><div class="sech"><h3>Thư mục sản phẩm</h3>${f?ext(f.url||DRV(f.id),'Mở trên Drive','btn sm'):''}</div>
 <p class="crumb">Drive › 03. SẢN PHẨM & TRẢI NGHIỆM › 05. Hồ sơ từng sản phẩm › <b>${f?esc(f.name||id+' · '+p.name):'(chưa có thư mục)'}</b></p>
 ${f?(subs.length?`<div class="mini" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${subs.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener" style="text-decoration:none"><b>${(+x.n||0).toLocaleString('vi-VN')}</b><span>${esc(x.name)}</span></a>`).join('')}</div><p class="small">${tot} file${f.at?' · đếm lúc '+fmtT(f.at):''}. Bấm một ngăn để mở và bỏ file (ảnh, video, tài liệu, báo giá…) vào.</p>`
   :`<div class="tree"><b>${esc(id)} · ${esc(p.name)}</b>${SUB.map(s=>`<div>${esc(s)}</div>`).join('')}</div>`)
  :`<div class="empty">Món chưa có thư mục. Bấm nút dưới để tạo thư mục riêng kèm 6 ngăn: ${SUB.map(esc).join(', ')}.</div>`}
 ${window.SPLIVE?`<div class="row" style="margin-top:12px"><button class="btn${f?' ghost':''}" data-mkfd="${esc(id)}">${f?(subs.length?'Đếm lại file, thêm ngăn còn thiếu':'Xem các ngăn, thêm ngăn còn thiếu'):'＋ Tạo thư mục sản phẩm'}</button></div>`:''}
 <dl class="kv" style="margin-top:12px"><dt>Ảnh</dt><dd>${REAL[id]?esc(REAL[id]):IMG.has(id)?'Ảnh minh họa AI (thư mục Ảnh sản phẩm VCN 08-12)':'Chưa có ảnh'}</dd><dt>Mã KiotViet</dt><dd>${esc(p.kiot||'—')}</dd></dl></div>
 <div class="card"><h3>Tài liệu</h3>${docs.length?'<ul class="l">'+docs.map(d=>`<li><a class="t" href="${OPEN(d[0])}" target="_blank" rel="noopener">${esc(d[1])}</a><span class="sub">01. Product Portfolio</span></li>`).join('')+'</ul>':'<div class="empty">Chưa có tài liệu riêng trong 01. Product Portfolio. Bỏ vào ngăn 06 Tài liệu & artifact của thư mục món.</div>'}
 <h3 style="margin-top:16px">Dùng chung</h3><ul class="l">${COMMON_DOCS.map(d=>`<li><a class="t" href="${OPEN(d[0])}" target="_blank" rel="noopener">${esc(d[1])}</a></li>`).join('')}</ul></div></div>`};

pg.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-pladd]')){const id=x.dataset.pladd,c=V('pl_add');if(!c)return toast('Chọn dự án trước đã chị');if(await save('plinks',id,{codes:[...new Set([...plOf(id),c])]}))route(true)}
 else if(x=q('[data-plrm]')){const id=x.dataset.id;if(await save('plinks',id,{codes:plOf(id).filter(c=>c!==x.dataset.plrm)}))route(true)}
 else if(x=q('[data-tkall]')){st.tkAll=x.dataset.tkall;route(true)}
 else if(x=q('[data-lnkre]')){LNK=null;route(true)}
 else if(x=q('[data-mkfd]')){const id=x.dataset.mkfd,p=byAll[id],f=fdRec(id);x.disabled=true;x.textContent='Đang làm trên Drive…';
  try{const r=await window.SPLIVE.folder({id,name:p?.name||'',fid:f?.id||''});S.folders[id]=r.folder;FOLDER[id]=r.folder.id;toast(r.made?'Đã tạo thư mục sản phẩm trên Drive':'Đã cập nhật thư mục sản phẩm')}catch(e2){toast(e2.message||String(e2))}route(true)}
});
pg.addEventListener('change',e=>{if(e.target.id==='t8_d'){st.tkDept=e.target.value;const f=$('ftask8');const keep={t:V('t8_t'),h:V('t8_h'),p:V('t8_p'),k:V('t8_k')};route(true);if($('t8_t')){$('t8_t').value=keep.t;$('t8_h').value=keep.h;$('t8_p').value=keep.p;$('t8_k').value=keep.k}}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='ftask8')return;e.preventDefault();e.stopImmediatePropagation();
 const id=f.dataset.id,p=byAll[id],b=f.querySelector('[type=submit]');b.disabled=true;
 const fields={'Công việc':V('t8_t'),'Bộ phận':V('t8_d'),'Người làm':V('t8_w'),'Hạn':ddmy(V('t8_h')),'Mã dự án':V('t8_p'),'Kết quả cần đạt':V('t8_k'),'Ghi chú':'SP: '+id+' '+(p?.name||'')};
 try{const r=await window.SPLIVE.taskAdd(fields);toast('Đã giao '+(r.code||'task')+'. Task OS trên web có ngay.');st.tkOpen=null;await loadLinks(true)}catch(e2){toast(e2.message||String(e2));b.disabled=false}},true);

/* --- Phiên bản giá: ghi nhiều loại giá một lần (niêm yết, đoàn, đối tác, sàn…), lấy được từ bước Chi phí và giá --- */
const PTYPES=['Giá niêm yết','Giá đoàn','Giá đối tác','Giá sàn TMĐT','Giá khuyến mãi','Giá trong combo','Giá thử nghiệm'];
const CH2T={le:['Giá niêm yết','Tại Vườn'],doan:['Giá đoàn','Đoàn, trường'],dt:['Giá đối tác','Lữ hành, đại lý'],san:['Giá sàn TMĐT','Shopee, TikTok Shop']};
st.pr8=null;
const prRow=(r,j)=>`<tr><td><select data-pr="type" aria-label="Loại giá">${PTYPES.map(x=>opt(x,x,r.type||'Giá niêm yết')).join('')}</select></td><td><input data-pr="ch" value="${esc(r.ch||'')}" placeholder="Tại Vườn" aria-label="Kênh"></td><td><input data-pr="price" inputmode="numeric" value="${esc(r.price||'')}" style="width:8em" aria-label="Giá"></td><td><input type="date" data-pr="from" value="${esc(r.from||'')}" aria-label="Từ ngày"></td><td><input type="date" data-pr="to" value="${esc(r.to||'')}" aria-label="Đến ngày"></td><td><button class="lk" type="button" data-prrm="${j}" aria-label="Bỏ dòng">×</button></td></tr>`;
const readPr=()=>[...document.querySelectorAll('#pr8_rows tbody tr')].map(tr=>Object.fromEntries([...tr.querySelectorAll('[data-pr]')].map(i=>[i.dataset.pr,i.value.trim()])));
const oldGia8=SPV2.gia;
SPV2.gia=p=>{const h=oldGia8(p),a=h.indexOf('<details><summary>＋ Tạo phiên bản giá mới'),b=a<0?-1:h.indexOf('</details>',a);if(a<0||b<0)return h;
 const rows=st.pr8&&st.pr8.id===p.id?st.pr8.rows:[{type:'Giá niêm yết',ch:'Tại Vườn'}],c4=S.dev[p.id]?.ch4||{},has4=Object.values(c4).some(v=>n0(v.p));
 const form=`<details class="sec"${st.pr8?.id===p.id?' open':''}><summary>＋ Tạo phiên bản giá mới (ghi nhiều loại giá một lần)</summary><form id="fprice8" data-id="${esc(p.id)}">
 <div class="scroll"><table class="ce" id="pr8_rows"><thead><tr><th>Loại giá</th><th>Kênh</th><th>Giá (đ)</th><th>Từ ngày</th><th>Đến ngày</th><th></th></tr></thead><tbody>${rows.map(prRow).join('')}</tbody></table></div>
 <div class="row"><button class="btn ghost sm" type="button" data-pradd>＋ Thêm loại giá</button>${has4?'<button class="btn ghost sm" type="button" data-pr4>Lấy giá 4 kênh từ Chi phí và giá</button>':''}</div>
 <div class="fg" style="margin-top:10px"><label>Người đề xuất<input id="pr8_by"></label><label class="full">Lý do<textarea id="pr8_reason" rows="2"></textarea></label></div>
 <button class="btn" type="submit">Ghi nhận giá mới</button><p class="small">Mỗi dòng có giá thành một phiên bản Chờ duyệt. Không đổi giá thật khi chị chưa duyệt.</p></form></details>`;
 return h.slice(0,a)+form+h.slice(b+10)};
pg.addEventListener('click',e=>{const t=e.target,q=s=>t.closest(s);let x;const f=$('fprice8');if(!f)return;const id=f.dataset.id;
 if(x=q('[data-pradd]')){st.pr8={id,rows:[...readPr(),{type:'Giá đoàn',ch:''}]};route(true)}
 else if(x=q('[data-prrm]')){const r=readPr();r.splice(+x.dataset.prrm,1);st.pr8={id,rows:r.length?r:[{type:'Giá niêm yết',ch:'Tại Vườn'}]};route(true)}
 else if(x=q('[data-pr4]')){const c4=S.dev[id]?.ch4||{},cur=readPr().filter(r=>r.price);Object.entries(CH2T).forEach(([k,[ty,ch]])=>{const v=n0(c4[k]?.p);if(v&&!cur.some(r=>r.type===ty))cur.push({type:ty,ch,price:String(v)})});st.pr8={id,rows:cur.length?cur:readPr()};route(true)}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='fprice8')return;e.preventDefault();e.stopImmediatePropagation();
 const id=f.dataset.id,rows=readPr().map(r=>({...r,price:(r.price||'').replace(/\D/g,'')})).filter(r=>+r.price>0);if(!rows.length)return toast('Ghi ít nhất một giá');
 let n=0;for(const r of rows)if(await save('prices',uid(),{pid:id,type:r.type,ch:r.ch,price:r.price,from:r.from,to:r.to,by:V('pr8_by'),reason:V('pr8_reason')}))n++;
 st.pr8=null;toast('Đã ghi '+n+' giá mới, chờ chị duyệt');route(true)},true);



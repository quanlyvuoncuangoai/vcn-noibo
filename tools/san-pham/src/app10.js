/* ===== Bản 11 (19/12, góp ý chị 10:13) =====
 * Trang món còn 5 tab: Phát triển (4 bước + dự án và task), Giá và cấu phần, Bán hàng, Marketing, Quy trình · sự cố · hồ sơ.
 * 4 bước: 1 Ý tưởng và cấu phần, 2 Chi phí và giá, 3 Duyệt + bộ ảnh + quy trình, 4 Ra mắt (task, Marketing).
 * Chị chỉ duyệt một chỗ: giá. Duyệt là máy tạo thư mục hồ sơ và đưa món vào Product OS (01_Master).
 * Ưu đãi: chị tạo thì chạy luôn, nhân viên tạo thì chờ chị duyệt. Dự án: thêm, bỏ sản phẩm ngay trên bảng. Thêm Danh sách hoạt động. */
const ME=()=>window.SPME||{isChi:!window.SPLIVE,name:''};
const TAB_ALIAS={tong:'dev',duan:'dev',review:'qt',sop:'qt',hoso:'qt'};
PT.splice(0,PT.length,['dev','Phát triển'],['gia','Giá và cấu phần'],['ban','Bán hàng'],['mkt','Marketing'],['qt','Quy trình · sự cố · hồ sơ']);
STEPS.splice(0,STEPS.length,['Ý tưởng và cấu phần','Cho khách nào, vì sao làm, gồm những gì, nhà cung cấp'],['Chi phí và giá','Vốn, hao hụt, giá từng kênh, gửi chị duyệt giá'],['Duyệt, bộ ảnh, quy trình','Chị duyệt giá, ảnh thật, các bước làm'],['Ra mắt','Dự án, task, chương trình ra mắt, Marketing, ưu đãi']);
const priceOk=id=>S.approve['G'+id]?.decision==='Duyệt';
const qtOf=id=>(S.dev[id]?.qt||[]).filter(x=>x&&x.t);
const isSold=p=>(STEPI[p.stage]??0)>=5;
stepChk=p=>{const id=p.id,d=dv(id),c6=stepChk6(p),sold=isSold(p),past=DEVSTAGES.indexOf(p.stage)>0||!DEVSTAGES.includes(p.stage);
 const idea=past||!!(d.idea.who&&d.idea.why),g=S.approve['G'+id],ap=sold||priceOk(id)||p.stage==='Sẵn sàng ra mắt',pr=d.prog||{};
 const mk=MKOS.some(m=>m[3].includes(id))||Object.values(S.mkt).some(v=>v&&mkPids(v).includes(id));
 return [[sold||idea&&c6[1][0],!idea?'Chưa ghi khách hàng và lý do':c6[1][1]],
  [sold||c6[3][0],c6[3][1]],
  [ap&&(sold||qtOf(id).length>0),!ap?(g&&!g.decision?'Chờ chị duyệt giá':g&&g.decision==='Chưa duyệt'?'Chị trả lại, sửa giá rồi gửi lại':'Chưa gửi chị duyệt giá'):'Chưa ghi quy trình các bước'],
  [sold||!!(pr.launch?.name&&(mk||pr.launch?.date)),'Chưa có chương trình ra mắt hoặc chưa giao Marketing']]};
curStep=p=>{const c=stepChk(p),i=c.findIndex(x=>!x[0]);return i<0?4:i};
/* trạng thái món đi theo bước, chỉ đi tới, chỉ với món đang phát triển */
syncStage=async id=>{const p=byAll[id];if(!p||!DEVSTAGES.includes(p.stage))return;const c=stepChk(p);let to='Ý tưởng';
 if(c[0][0])to='Đánh giá';if(c[0][0]&&c[1][0])to=S.approve['G'+id]&&!S.approve['G'+id].decision?'Chờ duyệt':'Thử nghiệm';if(priceOk(id))to='Sẵn sàng ra mắt';
 if(DEVSTAGES.indexOf(to)>DEVSTAGES.indexOf(p.stage)){await save('edits',id,{...(S.edits[id]||{}),stage:to});applyEdits();toast('Món đã sang "'+to+'"')}};

/* --- chị duyệt giá --- */
const sendPrice=async id=>{const p=byAll[id],k=calc4(p,devOf(id)),ch=k.ch;
 return save('approve','G'+id,{custom:true,g:'Duyệt giá',ids:[id],t:'Duyệt giá: '+p.name,d:`Giá vốn đủ ${vnd(k.full)}. Khách lẻ ${vnd(ch[0].pr)} (biên ${pct(ch[0].m)}), đoàn ${vnd(ch[1].pr)}, đối tác ${vnd(ch[2].pr)}, sàn ${vnd(ch[3].pr)}.`,r:'Duyệt thì món sang bước Ra mắt, máy tạo thư mục hồ sơ và đưa món vào Product OS.',where:['#sp/'+enc(id)+'/dev','Phát triển của món']})};
const apRun=new Set();
const afterApprove=async id=>{const p=byAll[id];if(!p||!window.SPLIVE||!ME().isChi||apRun.has(id))return;apRun.add(id);const msgs=[];
 try{
  if(!fdRec(id)){try{const r=await window.SPLIVE.folder({id,name:p.name,fid:''});S.folders[id]=r.folder;FOLDER[id]=r.folder.id;msgs.push('đã tạo thư mục hồ sơ')}catch(e){msgs.push('chưa tạo được thư mục ('+(e.message||e)+')')}}
  if(!dv(id).osCode&&!/^VCN-/.test(id)){const k=calc4(p,devOf(id));
   try{const r=await window.SPLIVE.toOS({id,name:p.name,unit:p.uom||'',grp:p.grp||'',price:Math.round(k.ch[0].pr||0),cost:Math.round(k.full||0)});await save('dev',id,{...dv(id),osCode:r.code});msgs.push('đã đưa vào Product OS, mã '+r.code)}
   catch(e){msgs.push('chưa đưa được vào Product OS ('+(e.message||e)+')')}}
 }finally{apRun.delete(id)}
 if(msgs.length){toast('Chị duyệt giá: '+msgs.join(', '));route(true)}};
const apTag=id=>{const g=S.approve['G'+id];return priceOk(id)?'<span class="tag ok">Chị đã duyệt giá</span>':g&&!g.decision?'<span class="tag amb">Chờ chị duyệt giá</span>':g&&g.decision==='Chưa duyệt'?'<span class="tag bad">Chị trả lại</span>':'<span class="tag mute">Chưa gửi duyệt</span>'};
const priceBox=p=>{const id=p.id,g=S.approve['G'+id],ok=priceOk(id),c=stepChk(p),boss=ME().isChi,d=dv(id),f=fdRec(id),can=c[1][0];
 return `<div class="card apbox"><div class="sech"><h3>Chị duyệt giá</h3>${apTag(id)}</div>
 ${g?.d?`<p class="small" style="margin-top:0">${esc(g.d)}</p>`:''}
 ${ok?`<p class="small">${f?ext(f.url||DRV(f.id),'Thư mục hồ sơ','lk'):'Đang tạo thư mục hồ sơ…'} · ${d.osCode?'Product OS: <b>'+esc(d.osCode)+'</b>':/^VCN-/.test(id)?'Món đã có trong Product OS':'Đang đưa vào Product OS…'}</p>`
  :`<div class="row">${!g||g.decision==='Chưa duyệt'?`<button class="btn${boss?' ghost':''}" data-sendprice="${esc(id)}"${can?'':' disabled title="'+esc(c[1][1])+'"'}>Gửi chị duyệt giá</button>`:''}${boss?`<button class="btn" data-okprice="${esc(id)}"${can?'':' disabled title="'+esc(c[1][1])+'"'}>Duyệt giá</button>${g&&!g.decision?`<button class="btn ghost" data-backprice="${esc(id)}">Chưa, sửa lại</button>`:''}`:''}</div>
  ${can?'':`<p class="small miss">Chưa gửi được: ${esc(c[1][1])}.</p>`}`}
 <p class="small">Ý tưởng, cấu phần tự qua khi ghi đủ. Giá phải chị duyệt mới sang Ra mắt. Chị bấm Duyệt là máy tạo thư mục hồ sơ và đưa món vào Product OS.</p></div>`};

/* --- bộ ảnh, quy trình của món --- */
const photoBox=p=>{const id=p.id,d=dv(id),f=fdRec(id);
 return `<div class="card"><h3>Bộ ảnh</h3><p class="small" style="margin-top:0">${REAL[id]?'Đã có ảnh thật: '+esc(REAL[id]):'Chụp ảnh thật rồi bỏ vào ngăn 01 Ảnh thật trong hồ sơ món.'}</p>
 <div class="row">${f?ext(f.url||DRV(f.id),'Mở hồ sơ món','btn ghost sm'):'<span class="sub">Thư mục hồ sơ tự tạo khi chị duyệt giá.</span>'}${REAL[id]?'':`<label class="rad"><input type="checkbox" data-photo10="${esc(id)}"${d.idea.photo?' checked':''}> Đã có ảnh thật trong hồ sơ</label>`}</div></div>`};
st.qt10=null;
const qtEditor=p=>{const id=p.id,saved=qtOf(id),rows=st.qt10&&st.qt10.id===id?st.qt10.rows:(saved.length?saved:[{t:'',who:''}]),sops=sopFor(p).filter(Boolean);
 return `<form class="card" id="fqt10" data-id="${esc(id)}"><div class="sech"><h3>Quy trình làm ${isExp(p)?'chương trình':'món'} · ${saved.length} bước</h3>${saved.length&&window.SPLIVE?`<button type="button" class="btn ghost sm" data-qttask="${esc(id)}">＋ Tạo task theo quy trình</button>`:''}</div>
 <p class="small" style="margin-top:0">Ghi lần lượt từng bước và ai làm. Nhân viên làm theo đúng thứ tự này.</p>
 <ol class="qt10">${rows.map((r,j)=>`<li><input data-q="t" value="${esc(r.t||'')}" placeholder="Làm gì" aria-label="Bước ${j+1}"><input data-q="who" value="${esc(r.who||'')}" placeholder="Ai làm" aria-label="Ai làm bước ${j+1}"><button type="button" class="lk" data-qtrm="${j}" aria-label="Bỏ bước ${j+1}">✕</button></li>`).join('')}</ol>
 <div class="row"><button type="button" class="btn ghost sm" data-qtadd>＋ Thêm bước</button><button class="btn" type="submit">Lưu quy trình</button></div>
 ${sops.length?`<p class="small">SOP Vận hành dùng chung: ${sops.map(d=>`<a href="${OPEN(d[0])}" target="_blank" rel="noopener">${esc(d[1])}</a>`).join(' · ')}</p>`:''}</form>`};
const readQt=()=>[...document.querySelectorAll('#fqt10 li')].map(li=>({t:li.querySelector('[data-q="t"]').value.trim(),who:li.querySelector('[data-q="who"]').value.trim()}));

/* --- ưu đãi: chị duyệt ngay trên món --- */
const patchOff=(h,p)=>{if(!ME().isChi||!OFS)return h;
 (OFS.offers||[]).filter(o=>o['Gắn mã']===p.id&&(o['Tình trạng']||'Chưa duyệt')==='Chưa duyệt').forEach(o=>{const b=`data-of9e="${esc(o['Mã'])}" data-id="${esc(p.id)}">Sửa</button>`;h=h.replace(b,b+`<button class="lk" data-of10ok="${esc(o['Mã'])}" data-id="${esc(p.id)}">Duyệt</button>`)});return h};
const offCard10=p=>patchOff(offCard(p),p).replace('Mã mới ở trạng thái "Chưa duyệt" chờ chị duyệt bên Phòng Marketing.','Chị tạo thì chạy luôn; nhân viên tạo thì chờ chị duyệt.');
const prevMkt10=SPV2.mkt;
SPV2.mkt=p=>patchOff(prevMkt10(p),p).replace('Mã mới ở trạng thái "Chưa duyệt" chờ chị duyệt bên Phòng Marketing.','Chị tạo thì chạy luôn; nhân viên tạo thì chờ chị duyệt.');

/* --- 4 bước --- */
const cutVoucher=h=>{const a=h.indexOf('<h3>Mã ưu đãi</h3>'),b=a<0?-1:h.indexOf('data-vadd',a);if(a>=0&&b>=0){const c=h.indexOf('</div>',b);if(c>0)return h.slice(0,a)+h.slice(c+6)}return h};
const step10=(p,i)=>{
 if(i===0)return stepBody(p,0).replace(/<button[^>]*data-(?:sendidea|okidea)[^>]*>[^<]*<\/button>/g,'').replace('<span class="tag amb">Đã gửi, chờ chị duyệt</span>','')+`<div style="margin-top:14px">${stepBody(p,1)}</div>`;
 if(i===1)return stepBody(p,3)+`<div style="margin-top:14px">${priceBox(p)}</div>`;
 if(i===2)return priceBox(p)+`<div class="g2" style="margin-top:14px">${photoBox(p)}<div>${qtEditor(p)}</div></div>`;
 return cutVoucher(stepBody(p,2))+`<div style="margin-top:14px">${offCard10(p)}</div>`};
const duan10=SPV2.duan;
SPV2.dev=p=>{const id=p.id,c=stepChk(p),cur=curStep(p),i=Math.min(st.ds[id]??Math.min(cur,3),3),lock=i===3&&!c[2][0]&&!isSold(p);
 if(priceOk(id)&&ME().isChi&&window.SPLIVE&&(!fdRec(id)||!dv(id).osCode&&!/^VCN-/.test(id)))setTimeout(()=>afterApprove(id),50);
 return `<div class="wiz">${STEPS.map(([t,s],j)=>`<button class="ws ${c[j][0]?'done':''} ${j===i?'on':''}" data-ds="${j}" data-id="${esc(id)}"><span class="n">${c[j][0]?'✓':j+1}</span><b>${t}</b><small>${c[j][0]?'Xong':j===cur?'Đang làm':esc(c[j][1])}</small></button>`).join('')}</div>
 <div class="sech" style="margin:6px 0 10px"><h2 style="margin:0">${i+1}. ${STEPS[i][0]}</h2><span class="sub">${STEPS[i][1]}</span></div>
 ${lock?`<p class="warn">Chị chưa duyệt giá nên món chưa ra mắt được. Chị xem trước được, ra mắt sau khi chị duyệt.</p>`:i>cur?`<p class="warn">Bước ${cur+1} (${STEPS[cur][0]}) chưa xong: ${esc(c[cur][1])}.</p>`:''}
 ${step10(p,i)}
 <div class="row" style="justify-content:space-between;margin-top:14px">${i>0?`<button class="btn ghost" data-ds="${i-1}" data-id="${esc(id)}">← ${STEPS[i-1][0]}</button>`:'<span></span>'}${i<3?`<button class="btn" data-ds="${i+1}" data-id="${esc(id)}"${c[i][0]?'':' disabled title="'+esc(c[i][1])+'"'}>Xong, sang ${STEPS[i+1][0]} →</button>`:''}</div>
 <section class="sec"><div class="sech"><h2>Dự án và task</h2></div>${duan10(p)}</section>`};
const rev10=SPV2.review,hoso10=SPV2.hoso;
SPV2.qt=p=>`${qtEditor(p)}<section class="sec"><div class="sech"><h2>Review và sự cố</h2></div>${rev10(p)}</section><section class="sec"><div class="sech"><h2>Hồ sơ</h2></div>${hoso10(p)}</section>`;

/* --- dự án: thêm, bỏ sản phẩm --- */
st.pe10=null;
const prodIdsOf=pr=>{const s=new Set();
 projIds(pr).forEach(i=>{const v=S.plinks[i];if(pr.code&&v&&Array.isArray(v.codes)&&!v.codes.includes(pr.code))return;s.add(i)});
 if(pr.code)Object.entries(S.plinks).forEach(([i,v])=>{if(v&&Array.isArray(v.codes)&&v.codes.includes(pr.code)&&byAll[i])s.add(i)});
 return [...s]};
const prodEdit=(pr,ids)=>{const open=st.pe10===pr.key;
 return `<div class="pchips">${ids.map(i=>`<span class="chip pch"><a href="#sp/${enc(i)}">${esc(byAll[i]?.name||i)}</a>${open?`<button class="lk" type="button" data-perm="${esc(i)}" data-pk="${esc(pr.key)}" aria-label="Bỏ ${esc(byAll[i]?.name||i)} khỏi dự án">✕</button>`:''}</span>`).join('')||'<span class="sub">Chưa có sản phẩm.</span>'}</div>
 ${open?`<div class="row" style="margin-top:8px"><select data-peadd="${esc(pr.key)}" aria-label="Thêm sản phẩm vào dự án">${opt('','＋ Thêm sản phẩm vào dự án…','')}${ALLX.filter(p=>!p.deleted&&!ids.includes(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(p=>opt(p.id,p.name+' · '+p.id,'')).join('')}</select><button class="btn sm" type="button" data-pedone="1">Xong</button></div>`
  :`<button class="lk pe" type="button" data-peopen="${esc(pr.key)}">✎ Thêm, bỏ sản phẩm</button>`}`};
const peAdd=async(key,id)=>{const pr=allProj().find(x=>x.key===key);if(!pr||!id)return;
 if(pr.code)await save('plinks',id,{codes:[...new Set([...plOf(id),pr.code])]});else await save('edits',id,{...(S.edits[id]||{}),project:key});applyEdits();route(true)};
const peRm=async(key,id)=>{const pr=allProj().find(x=>x.key===key);if(!pr)return;
 if(pr.code)await save('plinks',id,{codes:plOf(id).filter(c=>c!==pr.code)});
 if(!pr.code||S.edits[id]?.project===key)await save('edits',id,{...(S.edits[id]||{}),project:'none'});applyEdits();route(true)};

/* --- danh sách hoạt động --- */
const vHoatDong=()=>{const L=ALLX.filter(p=>p.isComp&&!p.deleted).sort((a,b)=>String(a.grp||'').localeCompare(String(b.grp||''),'vi')||a.name.localeCompare(b.name,'vi'));
 return `<a class="back" href="#sanpham">← Sản phẩm</a>`+head('Danh sách hoạt động · '+L.length,'Workshop, trạm, hoạt động nằm trong các gói (Product OS › 02_HoatDong). Bấm một hoạt động để xem cấu phần, giá vốn, quy trình.')+
 `<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Hoạt động</th><th>Nhóm</th><th>Giá vốn mỗi bé</th><th>Gói đang dùng</th><th>Quy trình</th><th>Tình trạng</th></tr></thead><tbody>${L.map(p=>{const u=usedIn(p.id);
  return `<tr><td><a class="t" href="#sp/${enc(p.id)}">${esc(p.name)}</a><div class="sub">${esc(p.id)}</div></td><td>${esc(p.grp||'')}</td><td>${p.cost!=null?vnd(p.cost):'—'}${p.costLo!=null&&p.costLo!==p.cost?' <span class="sub">từ '+vnd(p.costLo)+'</span>':''}</td><td>${u.length?u.slice(0,3).map(x=>esc(x.name)).join(', ')+(u.length>3?' +'+(u.length-3):''):'—'}</td><td>${qtOf(p.id).length?qtOf(p.id).length+' bước':'<span class="miss">chưa có</span>'}</td><td>${esc(p.stage||'')}</td></tr>`}).join('')||'<tr><td colspan="6">Chưa có hoạt động nào.</td></tr>'}</tbody></table></div></div>`};

/* --- sự kiện --- */
pg.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-sendprice]')){if(x.disabled)return;const id=x.dataset.sendprice;if(await sendPrice(id)){await syncStage(id);route(true)}}
 else if(x=q('[data-okprice]')){if(x.disabled)return;const id=x.dataset.okprice;if(!S.approve['G'+id])await sendPrice(id);
  if(await save('approve','G'+id,{...S.approve['G'+id],decision:'Duyệt',by:ME().name})){await syncStage(id);st.ds[id]=2;route(true);afterApprove(id)}}
 else if(x=q('[data-backprice]')){const id=x.dataset.backprice;if(await save('approve','G'+id,{...S.approve['G'+id],decision:'Chưa duyệt'}))route(true)}
 else if(x=q('[data-qtadd]')){st.qt10={id:$('fqt10').dataset.id,rows:[...readQt(),{t:'',who:''}]};route(true);const L=document.querySelectorAll('#fqt10 [data-q="t"]');L[L.length-1]?.focus()}
 else if(x=q('[data-qtrm]')){const r=readQt();r.splice(+x.dataset.qtrm,1);st.qt10={id:$('fqt10').dataset.id,rows:r.length?r:[{t:'',who:''}]};route(true)}
 else if(x=q('[data-qttask]')){const id=x.dataset.qttask,p=byAll[id],L=qtOf(id);x.disabled=true;
  try{const r=await window.SPLIVE.taskAdd({'Công việc':'Làm theo quy trình: '+p.name,'Bộ phận':'Sản phẩm','Người làm':ME().name,'Ghi chú':L.map(s=>'☐ '+s.t+(s.who?' · '+s.who:'')).join('\n')+'\nSP: '+id+' '+p.name});toast('Đã tạo '+(r.code||'task')+' với '+L.length+' bước.');if(typeof loadLinks==='function')loadLinks(true)}catch(e2){toast(e2.message||String(e2))}x.disabled=false}
 else if(x=q('[data-of10ok]')){const o=(OFS?.offers||[]).find(z=>z['Mã']===x.dataset.of10ok);if(!o)return;x.disabled=true;
  try{await window.SPLIVE.offerSave({pid:x.dataset.id,edit:true,code:o['Mã'],name:o['Tên ưu đãi'],kind:o['Loại giảm'],val:o['Mức'],who:o['Áp cho ai'],min:o['Từ bao nhiêu khách'],from:ofYmd(o['Từ ngày']),to:ofYmd(o['Đến ngày']),stack:o['Cộng dồn'],right:o['Quyền áp'],st:'Đang chạy',pkg:o['Gói áp dụng']||'',url:o['Link']||'',note:o['Ghi chú']||''});toast('Đã duyệt ưu đãi '+o['Mã']);await loadOfs(true)}catch(e2){toast(e2.message||String(e2));x.disabled=false}}
 else if(x=q('[data-peopen]')){st.pe10=x.dataset.peopen;route(true)}
 else if(x=q('[data-pedone]')){st.pe10=null;route(true)}
 else if(x=q('[data-perm]')){x.disabled=true;await peRm(x.dataset.pk,x.dataset.perm)}
});
pg.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.peadd!==undefined&&t.value){t.disabled=true;await peAdd(t.dataset.peadd,t.value)}
 else if(t.dataset.photo10){const id=t.dataset.photo10,d=dv(id);if(await save('dev',id,{...d,idea:{...d.idea,photo:t.checked}}))route(true)}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='fqt10')return;e.preventDefault();e.stopImmediatePropagation();
 const id=f.dataset.id,rows=readQt().filter(r=>r.t);if(!rows.length)return toast('Ghi ít nhất một bước');
 if(await save('dev',id,{...dv(id),qt:rows})){st.qt10=null;await syncStage(id);route(true)}},true);

/* --- Công việc (thay tab Cần xử lý): Công việc nội bộ, Cần xử lý, Chờ bên ngoài. Việc bên ngoài là task có dòng "Bên ngoài: ai" ở Ghi chú --- */
const EXT_RE=/(^|\n)Bên ngoài:\s*([^\n]*)/;
const isExt=t=>EXT_RE.test(t['Ghi chú']||'');
// 19/12 chị dặn: tab Công việc chỉ việc của Sản phẩm (bộ phận Sản phẩm hoặc gắn SP:), không lẫn việc Marketing của cùng dự án
const spTask=t=>(t['Bộ phận']||'')==='Sản phẩm'||/(^|\n)SP: /.test(t['Ghi chú']||'');
const cvTabs=cur=>{const T=(LNK?.tasks||[]).filter(spTask).filter(t=>!/Hoàn thành|Đã hủy/.test(t['Trạng thái']||'')),n1=T.filter(t=>!isExt(t)).length,n3=T.filter(isExt).length,n2=XL().filter(a=>!a.decision).length;
 return head('Công việc','Việc của Phòng Sản phẩm trong Task OS, việc cần xử lý, và việc đang chờ bên ngoài (nhà cung cấp, đối tác, bên in ấn…).')+
 `<div class="chips" role="group" aria-label="Loại việc" style="margin-bottom:14px">${[['viec','Công việc',n1],['xuly','Cần xử lý',n2],['ngoai','Chờ bên ngoài',n3]].map(([k,l,n])=>`<a href="#${k==='xuly'?'xuly':'cv/'+k}" aria-pressed="${cur===k}">${l} · ${n}</a>`).join('')}</div>`};
st.cvOpen=false;
const vCongViec=sub=>{sub=sub==='ngoai'?'ngoai':'viec';if(!window.SPLIVE)return cvTabs(sub)+'<div class="empty">Cần mở trên noibo để đọc Task OS.</div>';
 if(!LNK){loadLinks();return cvTabs(sub)+'<div class="empty">Đang đọc Task OS…</div>'}
 const all=(LNK.tasks||[]).filter(spTask),open=t=>!/Hoàn thành|Đã hủy/.test(t['Trạng thái']||''),L0=all.filter(t=>sub==='ngoai'?isExt(t):!isExt(t)),dps=[...new Set(L0.map(t=>t['Bộ phận']||'Chưa ghi'))].sort(),L=L0.filter(t=>!st.cvDp||(t['Bộ phận']||'Chưa ghi')===st.cvDp);
 const on=L.filter(open),done=L.filter(t=>!open(t)),dp=LNK.depts||[],ppl=(dp.find(x=>x.d==='Sản phẩm')?.ns||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
 const row=t=>{const m=(t['Ghi chú']||'').match(EXT_RE),sp=(t['Ghi chú']||'').match(/SP: (\S+)/);return tkRow(t).replace('</div></div>',`${m?' · chờ <b>'+esc(m[2])+'</b>':''}${sp&&byAll[sp[1]]?` · <a href="#sp/${enc(sp[1])}">${esc(byAll[sp[1]].name)}</a>`:''}</div></div>`)};
 return cvTabs(sub)+`${LNK.err?`<p class="warn">${esc(LNK.err)}</p>`:''}${dps.length>1?`<div class="chips" role="group" aria-label="Phòng ban" style="margin-bottom:12px"><button data-cvdp="" aria-pressed="${!st.cvDp}">Mọi phòng ban · ${L0.filter(open).length}</button>${dps.map(d=>`<button data-cvdp="${esc(d)}" aria-pressed="${st.cvDp===d}">${esc(d)} · ${L0.filter(t=>open(t)&&(t['Bộ phận']||'Chưa ghi')===d).length}</button>`).join('')}</div>`:''}<div class="card"><div class="sech"><h3>${sub==='ngoai'?'Đang chờ bên ngoài':'Việc nội bộ'} · ${on.length}</h3>${LNK.canAdd?`<button class="btn sm" data-cvopen>${st.cvOpen?'Đóng':sub==='ngoai'?'＋ Việc chờ bên ngoài':'＋ Thêm việc'}</button>`:''}</div>
 ${st.cvOpen?tkForm10({ext:sub==='ngoai'}):''}
 ${on.length?`<ul class="l">${on.map(row).join('')}</ul>`:`<div class="empty">${sub==='ngoai'?'Không có việc nào đang chờ bên ngoài.':'Không có việc đang mở.'}</div>`}
 ${done.length?`<details class="sec"><summary>Đã xong · ${done.length}</summary><ul class="l">${done.slice(0,40).map(row).join('')}</ul></details>`:''}
 <p class="small">Việc bên ngoài là task có dòng "Bên ngoài: …" ở Ghi chú Task OS. ${ext(TASK_URL,'Mở Task OS','lk')}</p></div>`};
pg.addEventListener('click',e=>{if(e.target.closest('[data-cvopen]')){st.cvOpen=!st.cvOpen;route(true)}const d=e.target.closest('[data-cvdp]');if(d){st.cvDp=d.dataset.cvdp;route(true)}});



/* ===== 19/12 10:33 chị dặn: thêm sản phẩm ngay ở tab Sản phẩm (tình trạng, hạng mục, thành phần, ảnh đại diện); danh sách tách theo hạng mục ===== */
const CATS=[...GRP.map(g=>[g[0],g[0]==='khac'?'Khác, chưa xếp hạng mục':g[1]]),['hd','Hoạt động cấu thành gói']];
const catOf=p=>p.isComp?'hd':PGRP(p)[0];
const catName=k=>(CATS.find(c=>c[0]===k)||[,k])[1];
st.by=st.by||'cat';
const catPick=()=>`<select id="catsel" aria-label="Hạng mục" style="max-width:240px"><option value="">Mọi hạng mục</option>${CATS.map(([k,l])=>{const n=ALL.filter(p=>catOf(p)===k).length;return n?`<option value="${k}"${st.cat===k?' selected':''}>${esc(l)} · ${n}</option>`:''}).join('')}</select><div class="chips" role="group" aria-label="Xếp theo"><button data-by="cat" aria-pressed="${st.by!=='st'}">Theo hạng mục</button><button data-by="st" aria-pressed="${st.by==='st'}">Theo tình trạng</button></div>`;
const catSections=L=>CATS.map(([k,l])=>{const it=L.filter(p=>catOf(p)===k);if(!it.length)return '';const lim=8;
 return `<section class="sec"><div class="sech"><h2 class="sh">${esc(l)} <span class="sub">${it.length}</span></h2>${it.length>lim?`<a href="#sanpham" data-cat="${k}">Xem hết ${it.length} →</a>`:''}</div><div class="pgrid">${it.slice(0,lim).map(card5).join('')}</div></section>`}).join('')||'<div class="empty">Không có món nào khớp.</div>';
const NEWST=[['Đang kinh doanh','Đang bán'],['Ý tưởng','Đang lên ý tưởng'],['Thử nghiệm','Đang phát triển']];
const spMeta=p=>`<div class="row spmeta"><label class="btn ghost sm upl">📷 ${upPic(p.id)?'Đổi ảnh đại diện':'Thêm ảnh đại diện'}<input type="file" accept="image/*" data-spimg="${esc(p.id)}" hidden></label><label class="sub">Hạng mục <select data-spcat="${esc(p.id)}">${CATS.filter(c=>c[0]!=='hd').map(([k,l])=>opt(k,l,PGRP(p)[0])).join('')}</select></label></div>`;
const NCR=()=>({n:'',q:'',u:'',t:'',ncc:'',link:'',c:''});
st.nc=st.nc||[NCR(),NCR(),NCR()];
const vSpNew=()=>`<a class="back" href="#sanpham">← Sản phẩm</a>`+head('Thêm sản phẩm','Ghi tên, hạng mục, tình trạng. Đang bán thì ghi giá; đang ý tưởng hoặc đang phát triển thì món vào thẳng 4 bước Phát triển. Thành phần và ảnh thêm luôn ở đây hoặc sửa sau trong trang món.')+
 `<form class="card" id="fspnew"><div class="fg">
 <label class="full">Tên sản phẩm<input id="nw_n" required maxlength="150" placeholder="Ví dụ: Bộ kit làm gốm tại nhà"></label>
 <label>Tình trạng<select id="nw_st">${NEWST.map(([v,l])=>opt(v,l,'Ý tưởng')).join('')}</select></label>
 <label>Hạng mục<select id="nw_cat">${CATS.filter(c=>c[0]!=='hd').map(([k,l])=>opt(k,l,'khac')).join('')}</select></label>
 <label>Không gian<select id="nw_sp">${Object.entries(SPN).map(([k,l])=>opt(k,l,'A')).join('')}</select></label>
 <label>Đơn vị<input id="nw_u" maxlength="30" placeholder="Phần, Bộ, Vé, Ly…"></label>
 <label>Giá bán (đ)<input id="nw_p" inputmode="numeric" placeholder="Đang bán thì ghi giá"></label>
 <label>Ảnh đại diện<input type="file" id="nw_img" accept="image/*"></label>
 <label class="full">Cho khách nào<input id="nw_who" maxlength="200"></label></div>
 <h3 style="margin-top:14px">Thành phần <span class="sub">(không bắt buộc, sửa thêm sau ở tab Giá và cấu phần)</span></h3>
 <div class="scroll"><table class="ce"><thead><tr><th>Thành phần</th><th>Lượng</th><th>ĐVT</th><th>Nhà cung cấp</th><th>Chi phí</th></tr></thead><tbody id="nw_rows">${st.nc.map((r,i)=>`<tr><td><input aria-label="Thành phần" data-nf="n" value="${esc(r.n)}" list="dl-sp2"></td><td><input aria-label="Lượng" data-nf="q" value="${esc(r.q)}" style="width:5em"></td><td><input aria-label="Đơn vị" data-nf="u" value="${esc(r.u)}" style="width:6em"></td><td><input aria-label="Nhà cung cấp" data-nf="ncc" value="${esc(r.ncc)}"></td><td><input aria-label="Chi phí" data-nf="c" value="${esc(r.c)}" inputmode="numeric" style="width:8em"></td></tr>`).join('')}</tbody></table></div>
 <datalist id="dl-sp2">${ALL.map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist>
 <div class="row"><button class="btn ghost sm" type="button" data-ncadd>＋ Thêm dòng</button></div>
 <div class="row" style="margin-top:12px"><button class="btn" type="submit">Thêm sản phẩm</button></div></form>`;
const readNC=()=>[...document.querySelectorAll('#nw_rows tr')].map(tr=>{const o=NCR();tr.querySelectorAll('[data-nf]').forEach(i=>o[i.dataset.nf]=i.value.trim());return o});
// Thu nhỏ ảnh còn cạnh dài 900px, JPEG, rồi gửi lên máy chủ
const shrink=f=>new Promise((ok,no)=>{const r=new FileReader();r.onerror=()=>no(new Error('Không đọc được ảnh'));r.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('File này không phải ảnh'));im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85))};im.src=r.result};r.readAsDataURL(f)});
const putPic=async(id,file)=>{if(!file)return false;if(!window.SPLIVE?.img){toast('Ảnh chỉ tải được trên noibo');return false}
 try{const u=await window.SPLIVE.img(id,await shrink(file));return await save('edits',id,{...(S.edits[id]||{}),pic:u})}catch(e){toast('Ảnh chưa lên: '+(e.message||e));return false}};
pg.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='catsel'){st.cat=t.value;drawGrid5(cur2.b)}
 else if(t.dataset.spimg){await putPic(t.dataset.spimg,t.files[0]);route(true)}
 else if(t.dataset.spcat){const id=t.dataset.spcat;if(await save('edits',id,{...(S.edits[id]||{}),cat:t.value}))route(true)}});
pg.addEventListener('click',e=>{const b=e.target.closest('[data-by],[data-cat],[data-ncadd]');if(!b)return;
 if(b.dataset.by){st.by=b.dataset.by;route(true)}
 else if(b.dataset.cat){e.preventDefault();st.cat=b.dataset.cat;route(true)}
 else{const tb=$('nw_rows'),tr=tb.lastElementChild.cloneNode(true);tr.querySelectorAll('input').forEach(i=>i.value='');tb.appendChild(tr);tr.querySelector('input').focus()}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='fspnew')return;e.preventDefault();e.stopImmediatePropagation();
 const name=V('nw_n');if(!name)return;const stg=V('nw_st'),price=+V('nw_p').replace(/\D/g,'')||0,btn=f.querySelector('[type=submit]');
 if(stg==='Đang kinh doanh'&&!price){toast('Sản phẩm đang bán thì ghi giá bán');$('nw_p').focus();return}
 btn.disabled=true;const id='MOI-'+uid().slice(-5).toUpperCase(),cat=V('nw_cat'),comps=readNC().filter(r=>r.n),file=$('nw_img').files[0];
 const ok=await save('newprod',id,{name,sp:V('nw_sp'),uom:V('nw_u'),stage:stg,cat,grpName:catName(cat),price:price||'',by:ME().name||''});
 if(!ok){btn.disabled=false;return}
 await save('edits',id,{stage:stg,cat,...(comps.length?{comps}:{}),note:'Thêm ở tab Sản phẩm'});
 if(stg!=='Đang kinh doanh')await save('dev',id,{idea:{who:V('nw_who'),why:'',by:ME().name||''},cost:{},price:{},tries:[],notes:[]});
 if(file)await putPic(id,file);
 st.nc=[NCR(),NCR(),NCR()];applyEdits();toast('Đã thêm '+name);location.hash='sp/'+id+(stg==='Đang kinh doanh'?'/gia':'/dev')},true);


/* ===== 19/12 10:39 chị dặn: giao việc chọn rõ phòng ban, người làm của mọi phòng, sản phẩm liên quan (ghi "SP: mã" ở Ghi chú), dự án; nội bộ hay bên ngoài.
 * Đổi tình trạng ngay trong danh sách, bấm việc để báo cáo: assets/vtask.js (dòng việc có data-vtask, data-vst). ===== */
const TKD=()=>(LNK?.depts||[]).filter(x=>x.d);
const pplOf=d=>((TKD().find(x=>x.d===d)?.ns)||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
const tkForm10=({ext,proj,pid}={})=>{const D=TKD(),d0=D.some(x=>x.d==='Sản phẩm')?'Sản phẩm':(D[0]?.d||'Sản phẩm'),PJ=(LNK?.projects||[]);
 return `<form id="ftk10" class="card" style="margin:0 0 12px;background:var(--bg2,#faf7f0)"><div class="fg">
 <label class="full">Việc<input id="tk_t" required minlength="4" placeholder="Ví dụ: Chụp ảnh thật bộ kit"></label>
 <label>Phòng ban<select id="tk_dp">${(D.length?D.map(x=>x.d):['Sản phẩm']).map(x=>opt(x,x,d0)).join('')}</select></label>
 <label>Người làm<input id="tk_w" list="tk_wl" required placeholder="Chọn hoặc gõ tên"><datalist id="tk_wl">${pplOf(d0).map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
 <label>Hạn<input type="date" id="tk_h"></label>
 <label>Nội bộ hay bên ngoài<select id="tk_k"><option value="">Nội bộ</option><option value="1"${ext?' selected':''}>Chờ bên ngoài</option></select></label>
 <label id="tk_xb"${ext?'':' style="display:none"'}>Chờ ai (bên ngoài)<input id="tk_x" placeholder="Nhà cung cấp, đối tác, nhà in…"></label>
 <label>Sản phẩm liên quan<select id="tk_p">${opt('','Không gắn món',pid||'')}${ALLX.filter(p=>!p.deleted).sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(p=>opt(p.id,p.name,pid||'')).join('')}</select></label>
 <label>Dự án<select id="tk_pj">${opt('','Không gắn dự án',proj||'')}${PJ.map(x=>opt(x.code,x.code+' · '+x.name,proj||'')).join('')}</select></label>
 <label class="full">Kết quả cần đạt<input id="tk_r" placeholder="Không bắt buộc"></label></div>
 <div class="row"><button class="btn" type="submit">Giao việc</button><span class="sub">Việc vào Task OS, người làm thấy ngay ở trang Việc của họ.</span></div></form>`};
pg.addEventListener('change',e=>{const t=e.target;
 if(t.id==='tk_dp'){const l=$('tk_wl');if(l)l.innerHTML=pplOf(t.value).map(x=>`<option value="${esc(x)}">`).join('');$('tk_w').value=''}
 else if(t.id==='tk_k'){$('tk_xb').style.display=t.value?'':'none'}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='ftk10')return;e.preventDefault();e.stopImmediatePropagation();const b=f.querySelector('[type=submit]');b.disabled=true;
 const pid=V('tk_p'),p=byAll[pid],note=[V('tk_k')?'Bên ngoài: '+(V('tk_x')||'chưa ghi'):'',pid?'SP: '+pid+' '+(p?.name||''):''].filter(Boolean).join('\n');
 try{const r=await window.SPLIVE.taskAdd({'Công việc':V('tk_t'),'Bộ phận':V('tk_dp'),'Người làm':V('tk_w'),'Hạn':ddmy(V('tk_h')),'Ghi chú':note,'Mã dự án':V('tk_pj'),'Kết quả cần đạt':V('tk_r')});
  toast('Đã giao '+(r?.code||'việc')+' cho '+V('tk_w'));st.cvOpen=false;st.tkOpen=null;st.pjTk=null;await loadLinks(true);route(true)}catch(e2){toast(e2.message||String(e2));b.disabled=false}},true);
// Việc của dự án (thẻ dự án và trang dự án): danh sách việc gắn mã dự án, nút ＋ Task
const pjTasks=pr=>pr.code?(LNK?.tasks||[]).filter(t=>t['Mã dự án']===pr.code):[];
const pjTaskBox=(pr,lim)=>{if(!window.SPLIVE)return '';if(!LNK){loadLinks();return '<div class="sub">Đang đọc việc…</div>'}
 const T=pjTasks(pr),on=T.filter(t=>!/Hoàn thành|Đã hủy/.test(t['Trạng thái']||'')),open=st.pjTk===pr.key;
 return `<div class="pjh" style="display:flex;align-items:center;gap:8px">Việc của dự án · ${on.length} đang mở${LNK.canAdd?`<button class="btn sm" style="margin-left:auto" data-pjtk="${esc(pr.key)}">${open?'Đóng':'＋ Task'}</button>`:''}</div>
 ${open?tkForm10({proj:pr.code}):''}${on.length?`<ul class="l">${on.slice(0,lim||99).map(tkRow).join('')}</ul>${lim&&on.length>lim?`<a class="sub" href="#duan/${enc(pr.key)}">Xem hết ${on.length} việc →</a>`:''}`:pr.code?'<div class="sub">Chưa có việc gắn mã dự án này.</div>':'<div class="sub">Dự án chưa có mã bên Định hướng nên chưa gắn được việc.</div>'}`};
pg.addEventListener('click',e=>{const b=e.target.closest('[data-pjtk]');if(!b)return;st.pjTk=st.pjTk===b.dataset.pjtk?null:b.dataset.pjtk;route(true);setTimeout(()=>$('tk_t')?.focus(),50)});


/* ===== 19/12 10:39: tab Marketing của Phòng Sản phẩm chia Đang chạy, Đang đề nghị, Mã ưu đãi, Cần chú ý; chương trình gồm nhiều món ===== */
const MKT10=[['chay','Đang chạy'],['denghi','Đang đề nghị'],['ma','Mã ưu đãi'],['chuy','Cần chú ý']];
const mkAll=()=>Object.entries(S.mkt).map(([k,v])=>({...v,_id:k})).filter(m=>m&&m.name);
const mkRun=m=>m.status==='Đang chạy',mkProp=m=>m.status==='Ý tưởng'||m.status==='Chờ duyệt'||!m.status;
const dayN=s=>s?Math.round((new Date(s+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5):null;
const mkWarn=m=>{const w=[],e=dayN(m.to),b=dayN(m.from);
 if(mkRun(m)&&e!=null&&e<0)w.push('Đã quá ngày kết thúc '+Math.abs(e)+' ngày, chưa đóng');
 else if(mkRun(m)&&e!=null&&e<=7)w.push('Còn '+e+' ngày là kết thúc');
 if(mkProp(m)&&b!=null&&b<=7)w.push(b<0?'Đã tới ngày bắt đầu mà chưa chạy':'Còn '+b+' ngày là bắt đầu, chưa duyệt');
 if(mkRun(m)&&!m.ch)w.push('Chưa ghi kênh');
 if(mkRun(m)&&!m.to)w.push('Chưa có ngày kết thúc');
 mkPids(m).forEach(id=>{const p=byAll[id];if(p&&cls(p)==='off')w.push(p.name+' đang tạm ngừng')});return w};
const mkRow10=m=>`<tr><td><b>${esc(m.name)}</b><div class="sub">${esc(m.goal||'')}</div>${mkWarn(m).map(w=>`<div class="sub" style="color:var(--bad,#b5443b)">⚠ ${esc(w)}</div>`).join('')}</td>
 <td>${mkPids(m).map(id=>`<a class="chip" href="#sp/${enc(id)}/mkt">${esc(byAll[id]?.name||id)}</a>`).join(' ')||'—'}</td><td class="sub">${esc([m.from,m.to].filter(Boolean).map(x=>x.split('-').reverse().slice(0,2).join('/')).join(' → ')||'—')}</td><td class="sub">${esc(m.ch||'—')}</td>
 <td><select data-mkst="${esc(m._id)}" aria-label="Trạng thái">${MST.map(x=>opt(x,x,m.status||'Ý tưởng')).join('')}</select></td>
 <td style="white-space:nowrap"><button class="lk" data-mkedit="${esc(m._id)}">Sửa</button> <button class="lk" style="color:var(--bad,#b5443b)" data-mkdel10="${esc(m._id)}">${st.mkdel===m._id?'Bấm lần nữa để xoá':'Xoá'}</button></td></tr>`;
const mkTable10=L=>L.length?`<div class="card" style="padding:6px 10px"><div class="scroll"><table class="stack"><thead><tr><th>Chương trình</th><th>Sản phẩm</th><th>Thời gian</th><th>Kênh</th><th>Trạng thái</th><th></th></tr></thead><tbody>${L.map(mkRow10).join('')}</tbody></table></div></div>`:'<div class="empty">Chưa có chương trình nào ở đây.</div>';
const vOffAll10=()=>{if(!window.SPLIVE)return '<div class="empty">Cần mở trên noibo để đọc mã ưu đãi chung.</div>';if(!OFS){loadOfs();return '<div class="empty">Đang đọc mã ưu đãi…</div>'}
 const pend=new Set(OFS.pending||[]),L=(OFS.offers||[]).filter(o=>o['Gắn mã']&&byAll[o['Gắn mã']]),cur=st.of9&&byAll[st.of9.id]?st.of9:null,pk=st.ofPick||'';
 return `${OFS.err?`<p class="warn">${esc(OFS.err)}</p>`:''}<div class="card"><div class="sech"><h3>Mã ưu đãi gắn sản phẩm · ${L.length}</h3>${cur?'':`<span class="row" style="gap:6px"><select id="of_pick" aria-label="Chọn món để tạo mã">${opt('','Chọn món…',pk)}${ALL.filter(p=>cls(p)!=='off').sort((a,b)=>a.name.localeCompare(b.name,'vi')).map(p=>opt(p.id,p.name,pk)).join('')}</select><button class="btn sm" data-ofnew10>＋ Tạo mã</button></span>`}</div>
 ${cur?`<h3 style="margin:6px 0 0">${cur.edit?'Sửa':'Tạo'} mã cho ${esc(byAll[cur.id].name)}</h3>`+patchOff(ofForm(byAll[cur.id],cur.o||{}),byAll[cur.id]).replace('Mã mới ở trạng thái "Chưa duyệt" chờ chị duyệt bên Phòng Marketing.','Chị tạo thì chạy luôn; nhân viên tạo thì chờ chị duyệt.'):''}
 ${L.length?`<ul class="l">${L.map(o=>ofRow(o,pend.has(o['Mã'])).replace('<div class="t">',`<div class="t"><a href="#sp/${enc(o['Gắn mã'])}/mkt">${esc(byAll[o['Gắn mã']].name)}</a> · `).replace('</li>',`<span style="white-space:nowrap"><button class="lk" data-of9e="${esc(o['Mã'])}" data-id="${esc(o['Gắn mã'])}">Sửa</button>${ME().isChi&&(o['Tình trạng']||'Chưa duyệt')==='Chưa duyệt'?` <button class="lk" data-of10ok="${esc(o['Mã'])}" data-id="${esc(o['Gắn mã'])}">Duyệt</button>`:''}${o['Tình trạng']!=='Tạm dừng'?` <button class="lk" style="color:var(--bad,#b5443b)" data-ofstop="${esc(o['Mã'])}">Dừng mã</button>`:''}</span></li>`)).join('')}</ul>`:'<div class="empty">Chưa có mã ưu đãi nào gắn sản phẩm.</div>'}
 <p class="small">Mã ưu đãi nằm chung danh sách với Phòng Marketing và Sale. "Dừng mã" đổi sang Tạm dừng (Marketing OS vẫn giữ dòng để tra lại).</p></div>`};
// 19/12 chị chỉ lỗi: bấm chiến dịch phải mở được, mở thẳng chiến dịch trong Phòng Marketing
const mkCdUrl=id=>'index.php#phong-marketing-cd-'+encodeURIComponent(id);
const mkosT=(f,t)=>{const L=MKOS.filter(f);return L.length?`<div class="card sec"><h3>${t} · ${L.length}</h3><ul class="l">${L.map(m=>`<li><div><div class="t"><a href="${mkCdUrl(m[0])}" target="_top" title="Mở chiến dịch ở Phòng Marketing">${esc(m[1])} ↗</a> <span class="sub">${esc(m[0])}</span></div><div class="sub">${m[3].map(id=>byAll[id]?`<a href="#sp/${enc(id)}/mkt">${esc(byAll[id].name)}</a>`:esc(id)).join(' · ')}</div></div><span class="tag ${/Đang chạy/.test(m[2])?'ok':'amb'}">${esc(m[2])}</span></li>`).join('')}</ul><p class="small">Bấm tên chiến dịch để mở ở Phòng Marketing.</p></div>`:''};
const vMkt10=sub=>{sub=MKT10.some(t=>t[0]===sub)?sub:'chay';const A=mkAll(),warn=A.filter(m=>mkWarn(m).length);
 const nOf=window.SPLIVE&&OFS?(OFS.offers||[]).filter(o=>o['Gắn mã']&&byAll[o['Gắn mã']]).length:'',nWaitOf=OFS?(OFS.offers||[]).filter(o=>o['Gắn mã']&&byAll[o['Gắn mã']]&&(o['Tình trạng']||'Chưa duyệt')==='Chưa duyệt').length:0;
 const n={chay:A.filter(mkRun).length+MKOS.filter(m=>/Đang chạy/.test(m[2])).length,denghi:A.filter(mkProp).length+MKOS.filter(m=>!/Đang chạy|Xong|Dừng|Kết thúc/.test(m[2])).length,ma:nOf,chuy:warn.length+nWaitOf};
 let body='';
 if(sub==='chay')body=mkTable10(A.filter(mkRun))+mkosT(m=>/Đang chạy/.test(m[2]),'Chiến dịch Phòng Marketing đang chạy có món của phòng');
 else if(sub==='denghi')body=mkTable10(A.filter(mkProp))+mkosT(m=>!/Đang chạy|Xong|Dừng|Kết thúc/.test(m[2]),'Chiến dịch Phòng Marketing đang chuẩn bị')+'<p class="small">Đề nghị: chương trình ở trạng thái Ý tưởng hoặc Chờ duyệt. Đổi trạng thái sang Đang chạy khi chị duyệt.</p>';
 else if(sub==='ma')body=vOffAll10();
 else body=(warn.length?mkTable10(warn):'<div class="empty">Không có chương trình nào cần chú ý.</div>')+(nWaitOf?`<div class="card sec"><h3>Mã ưu đãi chờ chị duyệt · ${nWaitOf}</h3><p class="small"><a href="#mkt/ma">Mở tab Mã ưu đãi →</a></p></div>`:'')+
  `<details class="sec"><summary>Gợi ý món nên đẩy bán (tạo chương trình bằng một nút)</summary>${vMkt().replace(/^[\s\S]*?(<section class="sec"><div class="sech"><h2 style="display:flex)/,'$1')}</details>`;
 return head('Marketing','Chương trình bán cho các món: một chương trình gồm được nhiều món đi chung. Đổi trạng thái ngay trong bảng.',`<button class="btn" data-mknew>＋ Tạo chương trình</button>`)+
 (st.mk?mktForm(st.mk):'')+`<div class="chips" role="group" aria-label="Mục Marketing" style="margin:6px 0 14px">${MKT10.map(([k,l])=>`<a href="#mkt/${k}" aria-pressed="${sub===k}">${l}${n[k]!==''?' · '+n[k]:''}</a>`).join('')}</div>`+body};
pg.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.mkst){const id=t.dataset.mkst;if(await save('mkt',id,{...S.mkt[id],status:t.value}))route(true)}
 else if(t.id==='of_pick')st.ofPick=t.value});
pg.addEventListener('input',e=>{if(e.target.id!=='mk_pq')return;const q=e.target.value.trim().toLowerCase();document.querySelectorAll('#mk_pids label').forEach(l=>l.style.display=!q||l.dataset.n.includes(q)||l.querySelector('input').checked?'':'none')});
pg.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-mkdel10]')){const id=x.dataset.mkdel10;if(st.mkdel!==id){st.mkdel=id;route(true);return}st.mkdel=null;await del('mkt',id);route(true)}
 else if(x=q('[data-ofnew10]')){const id=st.ofPick;if(!id){toast('Chọn món trước');return}st.of9={id,o:{}};route(true);setTimeout(()=>$('of_code')?.focus(),50)}
 else if(x=q('[data-ofstop]')){const o=(OFS?.offers||[]).find(z=>z['Mã']===x.dataset.ofstop);if(!o)return;if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Bấm lần nữa để dừng';return}x.disabled=true;
  try{await window.SPLIVE.offerSave({pid:o['Gắn mã'],edit:true,code:o['Mã'],name:o['Tên ưu đãi'],kind:o['Loại giảm'],val:o['Mức'],who:o['Áp cho ai'],min:o['Từ bao nhiêu khách'],from:ofYmd(o['Từ ngày']),to:ofYmd(o['Đến ngày']),stack:o['Cộng dồn'],right:o['Quyền áp'],st:'Tạm dừng',pkg:o['Gói áp dụng']||'',url:o['Link']||'',note:o['Ghi chú']||''});toast('Đã dừng mã '+o['Mã']);await loadOfs(true);route(true)}catch(e2){toast(e2.message||String(e2));x.disabled=false}}});

applyEdits();route();

/* --- 19/12 chị dặn: dự án lấy thẳng Định hướng (Strategy OS), mở ngay trong phòng; chỉ chị (founder) sửa và xoá --- */
window.spProjSync=()=>{if(!LNK||LNK.err)return;const live=(LNK.projects||[]).filter(p=>/^\d{4}-C\d+$/.test(p.code)),by=Object.fromEntries(live.map(p=>[p.code,p]));
 for(let i=PROJECTS.length-1;i>=0;i--){const pr=PROJECTS[i];if(pr.strat&&!by[pr.code])PROJECTS.splice(i,1)}
 live.forEach(l=>{let pr=PROJECTS.find(x=>x.strat&&x.code===l.code);if(!pr){pr={key:l.code,code:l.code,strat:1,ids:[],tk:[],next:'',risk:''};PROJECTS.push(pr)}
  Object.assign(pr,{t:l.name||pr.t||l.code,st:l.st,start:l.start,end:l.end,when:[l.start,l.end].filter(Boolean).join(' – ')||'Chưa đặt mốc',dept:l.rooms,goal:l.goal,kpi:l.kpi,owner:l.owner})})};
const PJST10=['Dự thảo','Đang chuẩn bị','Đang chạy','Tạm dừng','Hoàn thành'];
const pjActs10=pr=>{if(!ME().isChi)return '';const live=pr.strat&&window.SPLIVE;
 return `<div class="row acts" style="margin:0">${live&&st.pjEdit!==pr.key?`<button class="btn ghost sm" data-pjedit10="${esc(pr.key)}">✏️ Sửa</button>`:''}${live||pr.isNew||pr.local?`<button class="btn ghost sm" data-pjdel10="${esc(pr.key)}" style="color:#b3261e">🗑 Xoá dự án</button>`:''}</div>`};
const pjEditForm10=pr=>{if(!ME().isChi||st.pjEdit!==pr.key)return '';const o=PJST10.includes(pr.st)||!pr.st?PJST10:[pr.st].concat(PJST10);
 return `<form id="fpj10" data-code="${esc(pr.code)}" class="fg" style="margin:8px 0 14px"><label class="full">Tên dự án<input name="name" value="${esc(pr.t||'')}" required></label>
  <label class="full">Mục tiêu và đầu ra<textarea name="out" rows="2">${esc(pr.goal||'')}</textarea></label><label class="full">KPI · đo bằng gì<input name="kpi" value="${esc(pr.kpi||'')}"></label>
  <label>Người chủ trì<input name="owner" value="${esc(pr.owner||'')}"></label><label>Trạng thái<select name="status">${o.map(x=>`<option ${x===pr.st?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
  <label>Bắt đầu (ngày/tháng/năm)<input name="start" value="${esc(pr.start||'')}" placeholder="01/01/2027"></label><label>Kết thúc (ngày/tháng/năm)<input name="end" value="${esc(pr.end||'')}" placeholder="31/03/2027"></label>
  <div class="row full"><button class="btn" type="submit">Lưu</button><button class="btn ghost" type="button" data-pjedit10="">Thôi</button></div><p class="small full">Lưu trên web ngay, Strategy OS nhận ở đợt gửi tới. Mọi phòng thấy cùng một bản.</p></form>`};
pg.addEventListener('click',async e=>{const ed=e.target.closest('[data-pjedit10]');if(ed){st.pjEdit=ed.dataset.pjedit10;route(true);return}
 const b=e.target.closest('[data-pjdel10]');if(!b)return;const pr=allProj().find(p=>p.key===b.dataset.pjdel10);if(!pr||!ME().isChi)return;
 if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Bấm lần nữa để xoá';return}
 b.disabled=true;
 try{if(pr.strat){await window.SPLIVE.projDel(pr.code,pr.t||'');if(LNK)LNK.projects=(LNK.projects||[]).filter(p=>p.code!==pr.code);window.spProjSync()}
  else await save('projects',pr.key,{...(S.projects[pr.key]||{}),gone:1,at:Date.now()});
  location.hash='#duan';toast('Đã xoá dự án '+(pr.t||pr.code))}catch(err){b.disabled=false;toast(err.message||String(err))}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='fpj10')return;e.preventDefault();e.stopImmediatePropagation();const btn=f.querySelector('[type=submit]');btn.disabled=true;
 const code=f.dataset.code,v=k=>f.elements[k].value.trim(),fields={name:v('name'),out:v('out'),kpi:v('kpi'),owner:v('owner'),status:v('status'),start:v('start'),end:v('end')};
 if(fields.start&&!/^\d{2}\/\d{2}\/\d{4}$/.test(fields.start)||fields.end&&!/^\d{2}\/\d{2}\/\d{4}$/.test(fields.end)){btn.disabled=false;return toast('Ghi ngày dạng 01/01/2027')}
 try{await window.SPLIVE.projEdit(code,fields);const l=(LNK&&LNK.projects||[]).find(p=>p.code===code);if(l)Object.assign(l,{name:fields.name,goal:fields.out,kpi:fields.kpi,owner:fields.owner,st:fields.status,start:fields.start,end:fields.end});
  window.spProjSync();st.pjEdit='';route(true);toast('Đã lưu dự án · Strategy OS nhận ở đợt gửi tới')}catch(err){btn.disabled=false;toast(err.message||String(err))}});

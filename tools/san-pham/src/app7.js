/* ===== Bản 8 · Bán hàng dạng biểu đồ, xoá món, mã ưu đãi, hàng chờ ghi Drive ===== */
st.bg7=st.bg7||'';st.bm7='';st.delc=null;
const hbar=(L,max,act)=>`<div class="hb">${L.map(x=>`<${x.attr?'button':'div'} class="hr${x.on?' on':''}" ${x.attr||''}><span class="hl">${x.l}</span><span class="ht"><i style="width:${max?Math.max(1.5,x.v/max*100):0}%"></i></span><span class="hv">${x.vl}</span></${x.attr?'button':'div'}>`).join('')}</div>`;
const vBan7=gk=>{const R=rng(),M={},tot={};
 for(const id of Object.keys(DAILY.r))for(const x of DAILY.r[id])if(x[0]>=R[0]&&x[0]<=R[1]){const k=dStr(x[0]).slice(0,7);const c=(M[id]=M[id]||{})[k]=(M[id][k]||{q:0,v:0});c.q+=x[1];c.v+=x[2];tot[id]=(tot[id]||0)+x[2]}
 const ms=[...new Set(Object.values(M).flatMap(o=>Object.keys(o)))].sort(),multi=new Set(ms.map(m=>m.slice(0,4))).size>1,ml=m=>'T'+(+m.slice(5))+(multi?'/'+m.slice(2,4):'');
 const nmI=id=>byAll[id]?.name||SALES.rows.find(r=>r.id===id)?.n||id.replace('KV:','KiotViet ');
 const G=GRP.map(g=>{const its=Object.keys(M).filter(id=>grpOf({id})===g[0]);const mv={};its.forEach(id=>ms.forEach(m=>mv[m]=(mv[m]||0)+(M[id][m]?.v||0)));return {k:g[0],t:g[0]==='khac'?'Mã khác':g[1],its,mv,v:its.reduce((a,id)=>a+tot[id],0)}}).filter(g=>g.v>0).sort((a,b)=>(a.k==='khac')-(b.k==='khac')||b.v-a.v);
 if(gk&&G.some(g=>g.k===gk))st.bg7=gk;
 const all=G.reduce((a,g)=>a+g.v,0),g=G.find(x=>x.k===st.bg7),gmax=Math.max(...G.map(x=>x.v),1);
 let det='';
 if(g){if(st.bm7&&!ms.includes(st.bm7))st.bm7='';const mmax=Math.max(...ms.map(m=>g.mv[m]||0),1);
  const its=g.its.map(id=>({id,v:st.bm7?(M[id][st.bm7]?.v||0):tot[id],q:st.bm7?(M[id][st.bm7]?.q||0):Object.values(M[id]).reduce((a,c)=>a+c.q,0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v),imax=Math.max(...its.map(x=>x.v),1);
  det=`<div class="card sec" id="bg7"><div class="sech"><h2>${esc(g.t)} · ${tr(g.v)}</h2><button class="lk" data-bg7="">Đóng ×</button></div>
  <h3 style="margin-top:4px">Theo tháng <span class="sub">bấm một cột để xem món bán trong tháng đó</span></h3>
  <div class="vc" role="group" aria-label="Doanh thu ${esc(g.t)} theo tháng">${ms.map(m=>{const v=g.mv[m]||0;return `<button class="vb${st.bm7===m?' on':''}" data-bm7="${m}" aria-pressed="${st.bm7===m}" title="${ml(m)}: ${tr(v)}"><span class="vv">${v?tr(v).replace(' tr',''):''}</span><span class="vt"><i style="height:${v?Math.max(2,v/mmax*100):0}%"></i></span><span class="vl">${ml(m)}</span></button>`}).join('')}</div>
  <h3>${st.bm7?`Món bán tháng ${+st.bm7.slice(5)}/${st.bm7.slice(0,4)} · ${its.length} món <button class="lk" data-bm7="">xem cả kỳ</button>`:`Từng món · ${its.length}`}</h3>
  ${its.length?hbar(its.slice(0,st.all7?999:15).map(x=>({l:byAll[x.id]?`<a href="#sp/${enc(x.id)}/ban">${esc(nmI(x.id))}</a>`:esc(nmI(x.id)),v:x.v,vl:`${tr(x.v)} <span class="sub">· ${Math.round(x.q).toLocaleString('vi-VN')}</span>`})),imax):'<div class="empty">Tháng này nhóm không bán món nào.</div>'}
  ${its.length>15&&!st.all7?`<button class="lk" data-all7>Xem hết ${its.length} món</button>`:''}</div>`}
 const rows=Object.keys(M).map(id=>{let q=0;Object.values(M[id]).forEach(c=>q+=c.q);return {id,q,v:tot[id]}});
 const cost=id=>byAll[id]?.cost,gp=x=>cost(x.id)!=null?x.v-x.q*cost(x.id):null;
 const selling=ALL.filter(p=>p.stage==='Đang kinh doanh'&&!p.isComp&&DAILY.r[p.id]);
 const T={cao:{t:'Bán chạy',L:[...rows].sort((a,b)=>b.v-a.v).slice(0,10)},cham:{t:'Bán chậm',L:selling.map(p=>({id:p.id,...sumR(p.id,R)})).sort((a,b)=>a.v-b.v).slice(0,10)},lo:{t:'Đang lỗ',L:rows.filter(x=>gp(x)!=null&&gp(x)<0).sort((a,b)=>gp(a)-gp(b))}},cur=T[st.top]||T.cao,isLo=cur===T.lo;
 const tmax=Math.max(...cur.L.map(x=>Math.abs(isLo?gp(x):x.v)),1);
 return head('Bán hàng',`${rngLabel()} · tổng ${tr(all)}. Bấm một nhóm để xem theo tháng và từng món.`)+rngCtl()+
 `<div class="card"><h2 style="margin-top:0">Doanh thu theo nhóm</h2>${hbar(G.map(x=>({l:esc(x.t),v:x.v,vl:`${tr(x.v)} <span class="sub">· ${all?Math.round(x.v/all*100):0}%</span>`,on:x.k===st.bg7,attr:`data-bg7="${x.k}" aria-pressed="${x.k===st.bg7}"`})),gmax)}</div>${det}
 <div class="card sec"><div class="sech"><h2>Món nổi bật</h2><div class="chips">${Object.entries(T).map(([k,v])=>`<button data-top="${k}" aria-pressed="${(st.top||'cao')===k}">${v.t}${k==='lo'?' · '+v.L.length:''}</button>`).join('')}</div></div>
 ${cur.L.length?hbar(cur.L.map(x=>{const g2=gp(x);return {l:byAll[x.id]?`<a href="#sp/${enc(x.id)}/ban">${esc(nmI(x.id))}</a>`:esc(nmI(x.id)),v:Math.abs(isLo?g2:x.v),vl:isLo?`<span class="dn">${tr(g2)}</span>`:`${tr(x.v)} <span class="sub">· ${Math.round(x.q).toLocaleString('vi-VN')}${g2!=null?' · lãi '+tr(g2):''}</span>`}}),tmax):'<div class="empty">Không có món nào.</div>'}</div>
 <p class="small">Số KiotViet 21/3/2025 – 12/7/2026, theo dòng hàng, chưa trừ giảm giá trên cả hóa đơn. Đoàn trường không bán qua KiotViet. Số sau dấu chấm là số lượng bán.</p>`};

/* --- Món đã xoá --- */
const delList=()=>{const D=ALLX.filter(p=>p.deleted);return D.length?`<details class="sec card"><summary><b>Món đã xoá · ${D.length}</b> <span class="sub">bấm Khôi phục nếu xoá nhầm</span></summary><ul class="l">${D.map(p=>`<li><div><a class="t" href="#sp/${enc(p.id)}">${esc(p.name)}</a><div class="sub">${esc(p.id)} · xoá lúc ${fmtT(S.edits[p.id]?.at)}</div></div><button class="btn ghost sm" data-undel7="${esc(p.id)}">Khôi phục</button></li>`).join('')}</ul><p class="small">Xoá ở đây là ẩn khỏi danh sách. Khi ghi đợt, Product OS đánh dấu "Loại bỏ" (không xoá dòng).</p></details>`:''};

/* --- Mã ưu đãi dùng chung --- */
const vVoucher=()=>{const L=[];Object.entries(S.dev).forEach(([id,d])=>(d.prog?.vouchers||[]).forEach(v=>L.push({...v,id})));
 return `<div class="card sec"><div class="sech"><h2>Mã ưu đãi · ${L.length}</h2>${ext(MK_URL.replace(/#gid=\d+/,'#gid=978519029'),'Marketing OS › Mã ưu đãi')}</div>
 ${L.length?`<div class="scroll"><table class="stack"><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Món</th><th>Hiệu lực</th>${vTags.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${L.map(v=>`<tr><td><b>${esc(v.code)}</b></td><td>${esc(v.off||'')}</td><td><a href="#sp/${enc(v.id)}/dev">${esc(byAll[v.id]?.name||v.id)}</a></td><td>${esc((v.from||'').split('-').reverse().join('/'))}${v.to?' → '+esc(v.to.split('-').reverse().join('/')):''}</td>${vTags.map(x=>`<td>${(v.at||[]).includes(x)?'<span class="tag ok">Đã tạo</span>':'<span class="miss">Chưa</span>'}${x==='Đối tác'&&v.who?' <span class="sub">'+esc(v.who)+'</span>':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa có mã nào. Tạo mã ở bước Chương trình của từng món.</div>'}
 <p class="small">Mã tạo một lần ở trang món, ghi sang Marketing OS khi gửi đợt. KiotViet và đối tác: người phụ trách tạo đúng mã đó rồi tick "Đã tạo".</p></div>`};

/* --- Lưu & gửi Drive (chỉ khi chạy trên web nội bộ) --- */
const COLN={dev:'Phát triển',edits:'Sửa món',tasks:'Task',newprod:'Món mới',mkt:'Marketing',approve:'Duyệt',prices:'Giá',incidents:'Sự cố',projects:'Dự án',psop:'Tiêu chuẩn món',sopstate:'Quy trình'};
/* 17/12 chị dặn: thanh Lưu & gửi Drive chuyển sang trang Quản trị của noibo (Lịch sử gửi), không để trong phòng */
const vLuu=()=>{if(!window.SPLIVE)return head('Lưu & gửi Drive','Trang này chỉ chạy trên web nội bộ.');setTimeout(loadLuu,0);return head('Lưu & gửi Drive','Mọi thay đổi trên trang được lưu ở web nội bộ. Mỗi ngày 2 đợt (12:00 và 21:00) web tự gửi một file lên Drive rồi xoá hàng chờ. Chị bấm gửi ngay cũng được.')+'<div id="luu"><div class="empty">Đang tải…</div></div>'};
const loadLuu=async()=>{const el=$('luu');if(!el)return;let j;try{j=await window.SPLIVE.queue()}catch(e){el.innerHTML=`<p class="warn">${esc(e.message||e)}</p>`;return}
 const by={};j.items.forEach(x=>(by[x.col]=by[x.col]||[]).push(x));
 el.innerHTML=`<div class="mini"><div><b>${j.items.length}</b><span>Thay đổi chờ gửi</span></div><div><b>${j.last?fmtT(j.last.at*1000):'—'}</b><span>Đợt gửi gần nhất${j.last?' · '+j.last.n+' dòng':''}</span></div></div>
 <div class="row" style="margin:12px 0">${j.isChi?`<button class="btn" data-sync7${j.items.length?'':' disabled'}>Gửi đợt này lên Drive</button>`:''}<a class="btn ghost" href="${esc(window.SPLIVE.exportUrl)}">Tải file hàng chờ</a>${j.last?.url?ext(j.last.url,'Mở file đợt trước'):''}</div>
 ${j.items.length?Object.entries(by).map(([c,L])=>`<div class="card sec"><h3 style="margin-top:0">${esc(COLN[c]||c)} · ${L.length}</h3><ul class="l">${L.slice(-30).reverse().map(x=>{const pid=x.data?.pid||x.id;return `<li><div><div class="t">${esc(x.data?.t||x.data?.name||byAll[pid]?.name||x.id)}</div><div class="sub">${esc(x.by||'')} · ${fmtT(x.t*1000)}${x.op==='del'?' · xoá':''}</div></div>${byAll[pid]?`<a class="lk" href="#sp/${enc(pid)}">Mở món</a>`:''}</li>`}).join('')}</ul></div>`).join(''):'<div class="empty">Không có gì chờ gửi.</div>'}
 <p class="small">File gửi lên Drive nằm ở thư mục "Phòng Sản phẩm · Hàng chờ ghi OS". Em đọc file đó và ghi vào Product OS, Task OS, Marketing OS sau khi chị xác nhận.</p>`};

pg.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-bg7]')){st.bg7=x.dataset.bg7===st.bg7?'':x.dataset.bg7;st.bm7='';st.all7=false;route(true);if(st.bg7)$('bg7')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
 else if(x=q('[data-bm7]')){st.bm7=x.dataset.bm7===st.bm7?'':x.dataset.bm7;route(true)}
 else if(x=q('[data-all7]')){st.all7=true;route(true)}
 else if(x=q('[data-del7]')){const id=x.dataset.del7;if(st.delc!==id){st.delc=id;route(true);setTimeout(()=>{if(st.delc===id){st.delc=null;if(location.hash.includes(enc(id)))route(true)}},5000);return}
  st.delc=null;const p=byAll[id];if(await save('edits',id,{...(S.edits[id]||{}),deleted:true,stageBefore:p.stage,stage:'Loại bỏ'})){applyEdits();toast('Đã xoá "'+p.name+'". Khôi phục được ở cuối trang Sản phẩm.');location.hash='sanpham'}}
 else if(x=q('[data-undel7]')){const id=x.dataset.undel7,e2={...(S.edits[id]||{})};e2.stage=e2.stageBefore||'';delete e2.deleted;delete e2.stageBefore;if(!e2.stage)delete e2.stage;if(await save('edits',id,e2)){applyEdits();route(true)}}
 else if(x=q('[data-sync7]')){x.disabled=true;x.textContent='Đang gửi…';try{const r=await window.SPLIVE.sync();toast('Đã gửi '+r.n+' dòng lên Drive');}catch(e2){toast(e2.message||String(e2))}loadLuu()}
});



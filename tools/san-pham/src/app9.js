/* ===== Bản 10 (17/12) · Phòng Sản phẩm tạo ưu đãi chung: ghi vào tab Mã ưu đãi (Marketing OS) qua hàng chờ Phòng Marketing, gắn mã sản phẩm ===== */
let OFS=null,ofBusy=false;
const loadOfs=async(force)=>{if(!window.SPLIVE||ofBusy||(OFS&&!force))return;ofBusy=true;try{OFS=await window.SPLIVE.offers()}catch(e){OFS={err:e.message||String(e),offers:[],pending:[]}}ofBusy=false;if(!busy())route(true)};
const OF_KIND=['Giảm %','Giảm mỗi khách (đ)','Giảm tổng (đ)','Tặng suất','Quà'],OF_WHO=['Tất cả','Đoàn trường','Đoàn khách','Khách lẻ','Khách quay lại'],OF_ST=['Chưa duyệt','Đang chạy','Tạm dừng','Hết hạn'];
const ofVal=o=>{const k=o['Loại giảm'],v=o['Mức'];return /%/.test(k)?'Giảm '+v+'%':/đ/.test(k)?'Giảm '+(+String(v).replace(/\D/g,'')?vnd(+String(v).replace(/\D/g,'')):v):k==='Tặng suất'?'Tặng '+v+' suất':k+(v?' '+v:'')};
const ofTone=s=>s==='Đang chạy'?'ok':s==='Chưa duyệt'?'amb':'mute';
const ofYmd=v=>{v=String(v||'').trim();const m=v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):/^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10):''};
const ofDate=v=>{const y=ofYmd(v);return y?y.split('-').reverse().join('/'):''};
const ofRow=(o,pend)=>`<li><div><div class="t"><b>${esc(o['Mã'])}</b> · ${esc(o['Tên ưu đãi'])}</div><div class="sub">${esc(ofVal(o))} · ${esc(o['Áp cho ai']||'Tất cả')}${+o['Từ bao nhiêu khách']?' từ '+esc(o['Từ bao nhiêu khách'])+' khách':''}${o['Từ ngày']||o['Đến ngày']?' · '+esc(ofDate(o['Từ ngày'])||'…')+' → '+esc(ofDate(o['Đến ngày'])||'…'):''} · ${esc(o['Quyền áp']||'')}${pend?' · <span class="miss">chờ gửi về Marketing OS</span>':''}</div></div><span class="tag ${ofTone(o['Tình trạng'])}">${esc(o['Tình trạng']||'Chưa duyệt')}</span></li>`;
st.of9=null;
const ofForm=(p,o)=>{const e=!!o['Mã']&&st.of9?.edit;return `<form id="foff9" data-id="${esc(p.id)}" data-edit="${e?1:''}" class="card" style="margin-top:10px"><div class="fg">
 <label>Mã ưu đãi<input id="of_code" value="${esc(o['Mã']||'')}" ${e?'readonly class="ro"':''} required placeholder="VD: TET27-COMBO" style="text-transform:uppercase"></label>
 <label class="full">Tên ưu đãi<input id="of_name" value="${esc(o['Tên ưu đãi']||'')}" required placeholder="Giảm 10% ${esc(p.name)} dịp Tết"></label>
 <label>Loại giảm<select id="of_kind">${OF_KIND.map(x=>opt(x,x,o['Loại giảm']||'Giảm %')).join('')}</select></label>
 <label>Mức<input id="of_val" value="${esc(o['Mức']||'')}" placeholder="10 hoặc 50000"></label>
 <label>Áp cho ai<select id="of_who">${OF_WHO.map(x=>opt(x,x,o['Áp cho ai']||'Tất cả')).join('')}</select></label>
 <label>Từ bao nhiêu khách<input id="of_min" inputmode="numeric" value="${esc(o['Từ bao nhiêu khách']||'')}"></label>
 <label>Từ ngày<input type="date" id="of_from" value="${esc(ofYmd(o['Từ ngày']))}"></label>
 <label>Đến ngày<input type="date" id="of_to" value="${esc(ofYmd(o['Đến ngày']))}"></label>
 <label>Cộng dồn với mã khác<select id="of_stack">${['Không','Có'].map(x=>opt(x,x,o['Cộng dồn']||'Không')).join('')}</select></label>
 <label>Quyền áp<select id="of_right">${['Cần chị duyệt','Sale tự áp'].map(x=>opt(x,x,o['Quyền áp']||'Cần chị duyệt')).join('')}</select></label>
 ${e?`<label>Tình trạng<select id="of_st">${OF_ST.map(x=>opt(x,x,o['Tình trạng']||'Chưa duyệt')).join('')}</select></label>`:''}
 <label class="full">Gói áp dụng<input id="of_pkg" value="${esc(o['Gói áp dụng']||p.name)}"></label>
 <label class="full">Link sản phẩm / trang đặt<input id="of_url" type="url" value="${esc(o['Link']||'')}" placeholder="https://"></label>
 <label class="full">Ghi chú<textarea id="of_note" rows="2">${esc(o['Ghi chú']||'')}</textarea></label></div>
 <div class="row"><button class="btn" type="submit">${e?'Lưu ưu đãi':'Tạo ưu đãi'}</button><button class="btn ghost" type="button" data-of9="">Huỷ</button></div>
 <p class="small">Ưu đãi vào danh sách ưu đãi chung: Phòng Marketing và Sale thấy ngay, Marketing OS › Mã ưu đãi nhận theo đợt 30 phút. Mã mới ở trạng thái "Chưa duyệt" chờ chị duyệt bên Phòng Marketing.</p></form>`};
const offCard=p=>{if(!window.SPLIVE)return '';if(!OFS){loadOfs();return '<div class="card" style="margin-bottom:16px"><div class="empty">Đang đọc ưu đãi chung…</div></div>'}
 const pend=new Set(OFS.pending||[]),mine=(OFS.offers||[]).filter(o=>o['Gắn mã']===p.id),gen=(OFS.offers||[]).filter(o=>!o['Gắn mã']&&!o['Thuộc chiến dịch']&&o['Tình trạng']==='Đang chạy');
 const cur=st.of9&&st.of9.id===p.id?st.of9:null;
 return `<div class="card" style="margin-bottom:16px"><div class="sech"><h3>Ưu đãi của món · ${mine.length}</h3>${cur?'':`<button class="btn sm" data-of9="${esc(p.id)}">＋ Tạo ưu đãi</button>`}</div>
 ${OFS.err?`<p class="warn">${esc(OFS.err)}</p>`:''}
 ${mine.length?`<ul class="l">${mine.map(o=>ofRow(o,pend.has(o['Mã'])).replace('</li>',`<button class="lk" data-of9e="${esc(o['Mã'])}" data-id="${esc(p.id)}">Sửa</button></li>`)).join('')}</ul>`:'<div class="empty">Món chưa có ưu đãi riêng.</div>'}
 ${cur?ofForm(p,cur.o||{}):''}
 ${gen.length?`<p class="small">Mã chung đang chạy: ${gen.map(o=>esc(o['Mã'])).join(', ')}.</p>`:''}
 <p class="small">${ext(MK_URL.replace(/#gid=\d+/,'#gid=978519029'),'Marketing OS › Mã ưu đãi','lk')}</p></div>`};
/* tab Marketing của món: ưu đãi chung đứng đầu; bảng mã ưu đãi cũ trong "Ra mắt" bỏ đi (dữ liệu cũ vẫn giữ) */
const oldMkt9=SPV2.mkt;
SPV2.mkt=p=>{let h=oldMkt9(p);const a=h.indexOf('<h3>Mã ưu đãi</h3>'),b=a<0?-1:h.indexOf('data-vadd',a);if(a>=0&&b>=0){const c=h.indexOf('</div>',b);if(c>0)h=h.slice(0,a)+h.slice(c+6)}return offCard(p)+h};
/* trang Marketing của phòng: danh sách ưu đãi Phòng Sản phẩm đã tạo */
const vVoucher9=()=>{if(!window.SPLIVE)return vVoucher();if(!OFS){loadOfs();return ''}
 const pend=new Set(OFS.pending||[]),L=(OFS.offers||[]).filter(o=>o['Gắn mã']&&byAll[o['Gắn mã']]);
 return `<div class="card sec"><div class="sech"><h2>Ưu đãi Phòng Sản phẩm tạo · ${L.length}</h2>${ext(MK_URL.replace(/#gid=\d+/,'#gid=978519029'),'Marketing OS › Mã ưu đãi')}</div>
 ${L.length?`<ul class="l">${L.map(o=>ofRow(o,pend.has(o['Mã'])).replace('<div class="t">',`<div class="t"><a href="#sp/${enc(o['Gắn mã'])}/mkt">${esc(byAll[o['Gắn mã']].name)}</a> · `)).join('')}</ul>`:'<div class="empty">Chưa có. Vào trang món › Marketing › ＋ Tạo ưu đãi.</div>'}
 <p class="small">Ưu đãi tạo ở đây là ưu đãi chung, nằm chung danh sách với Phòng Marketing; chị duyệt bên Phòng Marketing.</p></div>`};
pg.addEventListener('click',e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(x=q('[data-of9e]')){const o=(OFS?.offers||[]).find(z=>z['Mã']===x.dataset.of9e);st.of9={id:x.dataset.id,o,edit:true};route(true)}
 else if(x=q('[data-of9]')){st.of9=x.dataset.of9?{id:x.dataset.of9,o:{}}:null;route(true);setTimeout(()=>$('of_code')?.focus(),50)}});
pg.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='foff9')return;e.preventDefault();e.stopImmediatePropagation();
 const b=f.querySelector('[type=submit]');b.disabled=true;
 const o={pid:f.dataset.id,edit:!!f.dataset.edit,code:V('of_code').toUpperCase(),name:V('of_name'),kind:V('of_kind'),val:V('of_val'),who:V('of_who'),min:V('of_min'),from:V('of_from'),to:V('of_to'),stack:V('of_stack'),right:V('of_right'),st:$('of_st')?V('of_st'):'',pkg:V('of_pkg'),url:V('of_url'),note:V('of_note')};
 try{const r=await window.SPLIVE.offerSave(o);toast((o.edit?'Đã lưu ':'Đã tạo ')+r.code+'. Phòng Marketing thấy ngay.');st.of9=null;await loadOfs(true)}catch(e2){toast(e2.message||String(e2));b.disabled=false}},true);

applyEdits();route();

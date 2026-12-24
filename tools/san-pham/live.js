/* ===== Bản chạy trên noibo: thay chỗ lưu của claude.ai bằng sanpham-api.php (data/sanpham.json) ===== */
(()=>{const subs={};let ST=null,CSRF='';
 const api=async(a,body)=>{const r=await fetch('sanpham-api.php?a='+a,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json','X-CSRF':CSRF}:{},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({ok:false,error:'Máy chủ trả lỗi '+r.status}));if(!j.ok)throw new Error(j.error||'Lỗi');return j};
 // 24/12: hai kit đổi sang mã Product OS; những gì đã lưu theo mã cũ vẫn hiện ở mã mới
 const AL={'VCN-YT-005':'VCN-KIT-CAY','CHUA-MA-KITGOM':'VCN-KIT-GOM'};
 const alias=S=>Object.values(S).forEach(c=>{if(!c||typeof c!=='object')return;Object.keys(c).forEach(k=>{const v=c[k];if(v&&AL[v.pid])c[k]={...v,pid:AL[v.pid]};const m=Object.keys(AL).find(o=>k===o||k.endsWith(o));if(m){const n=k.slice(0,k.length-m.length)+AL[m];if(!c[n])c[n]=c[k]}})});
 const snap=col=>({docs:Object.entries(ST[col]||{}).map(([id,v])=>({id,data:()=>v}))});
 const load=async()=>{const j=await api('state');ST=j.state&&!Array.isArray(j.state)?j.state:{};alias(ST);CSRF=j.csrf||CSRF;window.SPME={isChi:!!j.isChi,name:j.name||''};Object.keys(subs).forEach(c=>subs[c].forEach(f=>f(snap(c))))};
 const ready=load();
 setInterval(()=>{if(!document.hidden)load().catch(()=>{})},60000);
 const db={collection:col=>({onSnapshot:(cb)=>{(subs[col]=subs[col]||[]).push(cb);if(ST)cb(snap(col));return()=>{}}}),
  doc:path=>{const [col,id]=path.split('/');return {
   set:async v=>{await api('set',{col,id,data:v});(ST[col]=ST[col]||{})[id]=v},
   delete:async()=>{await api('del',{col,id});if(ST[col])delete ST[col][id]}}}};
 window.claude={use:async n=>{if(n!=='db')return null;await ready;return db}};
 window.SPLIVE={queue:()=>api('queue'),links:()=>api('links'),taskAdd:async f=>(await api('taskAdd',{fields:f})).result,folder:b=>api('folder',b),offers:()=>api('offers'),offerSave:o=>api('offerSave',{offer:o}),toOS:b=>api('toOS',b),projEdit:(code,fields)=>api('projEdit',{code,fields}),projDel:(code,name)=>api('projDel',{code,name}),img:async(id,jpg)=>(await api('img',{id,jpg})).url,sync:async()=>(await api('sync',{})).result,exportUrl:'sanpham-api.php?a=export'};
})();

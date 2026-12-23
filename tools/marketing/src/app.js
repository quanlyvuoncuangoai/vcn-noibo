{
const KEY = 'vcn-mkt-thu-v3';
const clone = (o) => JSON.parse(JSON.stringify(o));
let DB, UI;
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
const saved = loadSaved();
DB = saved && saved.DB ? saved.DB : clone(SEED);
UI = Object.assign({ edit: false, notes: {}, tt: {}, cal: 'tuan', calCh: 'all', week: null, bcView: 'bang', f: {}, sortK: '', sortD: 1, dtab: 'tt', libSort: 'book', libPaid: 'all', galKind: 'all', sel: [] }, saved && saved.UI ? saved.UI : {});
UI.sel = [];
if (!saved) { try { const o = JSON.parse(localStorage.getItem('vcn-mkt-thu-v2') || 'null'); if (o && o.UI) { UI.notes = o.UI.notes || {}; UI.tt = o.UI.tt || {}; } } catch (e) {} }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ DB, UI })); } catch (e) {} };

/* ---------- tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const vd = (s) => { if (!s) return ''; const d = pd(s); return isNaN(d) ? String(s) : `${d.getDate()}/${d.getMonth() + 1}`; };
const vdy = (s) => { if (!s) return ''; const d = pd(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
const TD = ymd(TODAY);
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = (d) => { const x = new Date(d); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); x.setHours(0, 0, 0, 0); return x; };
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const money = (n) => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
const fmt = (n) => (n === undefined || n === null || n === '') ? '—' : Number(n).toLocaleString('vi-VN');
const S = (t) => t === 'demo' ? '<span class="src d" title="Dữ liệu mẫu, chưa có trong OS">Demo</span>' : t === 'n' ? '<span class="src n">Chưa nối</span>' : '';
/* ---------- AI (bản thử: Claude qua tài khoản của chị) ---------- */
let SAMPLE = null;
(async () => { try { SAMPLE = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { SAMPLE = null; } render(); })();
const BRAND = 'Vườn Của Ngoại là khu vườn trải nghiệm miệt vườn ở Bình Dương (Việt Nam): đón đoàn trường mầm non, gia đình cuối tuần, đoàn khách; hoạt động bắt cá, hái rau, mặc áo bà ba, làm bánh, làm gốm, trò chơi dân gian; bán kit hạt giống, kit gốm, măng cụt sấy. Giọng thương hiệu: Ngoại kể chuyện, miền Nam, ấm, gần gũi, không phóng đại, không hứa giá ngoài bảng giá.';
async function askAI(btn, prompt, json) {
  if (!SAMPLE) { toast('AI chưa bật ở trang này. Mở bản thử trong Claude để dùng AI.', 'err'); return null; }
  const old = btn ? btn.innerHTML : ''; const label = (btn && (btn.dataset.lbl || btn.textContent) || 'AI').trim();
  if (btn) { btn.disabled = true; btn.innerHTML = 'AI đang làm…'; }
  const job = { at: new Date().toLocaleString('vi-VN'), task: label, ctx: UI._ctx || '', st: 'Processing' }; (DB.aiLog = DB.aiLog || []).unshift(job);
  try { const r = json ? await SAMPLE.json(prompt) : (await SAMPLE(prompt)).text; job.st = 'Completed'; job.out = typeof r === 'string' ? short(r, 160) : 'Đã điền: ' + Object.keys(r || {}).join(', '); save(); return r; }
  catch (e) { job.st = 'Failed'; job.out = (e && e.message) || ''; save(); toast(e && e.code === 'rate_limited' ? 'AI đang bận, chị thử lại sau ít phút.' : e && e.code === 'not_granted' ? 'Chị chưa cho phép AI chạy trên trang này.' : 'AI chưa trả lời được: ' + (e && e.message || ''), 'err'); return null; }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
}
const camp = (id) => DB.camps.find((c) => c.id === id);
const proj = (id) => DB.projs.find((p) => p.id === id);
const prod = (id) => DB.prods.find((p) => p.id === id);
const cname = (id) => { const c = camp(id); return c ? c.name : id || '—'; };
const short = (s, n = 42) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;
const ctitle = (c) => c.title || '<i class="mute">Chưa có tiêu đề</i>';
const chT = (ch) => `<span class="cht ch-${esc(ch)}">${esc(ch)}</span>`;
const stTag = (i) => { const t = WF[i] || ''; const k = [2, 5, 8].includes(i) ? 'r' : i === 6 ? 'y' : i >= 9 ? 'g' : ''; return `<span class="tag ${k}">${esc(t)}</span>`; };
const isAppr = (i) => [2, 5, 8].includes(i);
const tasksOf = (cd) => DB.tasks.filter((t) => t.cd === cd);
const contOf = (cd) => DB.contents.filter((c) => c.cd === cd);
const isPost = (c) => /Bài|Poster|Sales|quảng cáo/.test(c.type);
const isClip = (c) => /Clip|Short/.test(c.type);
const isLive = (c) => c.type === 'Livestream';

/* ---------- thông báo ---------- */
function toast(msg, kind = '') { const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4200); }
const notYet = (what, phase) => toast(`${what}: chưa nối (${phase}). Bản thử không tạo kết quả giả.`);

/* ---------- ngăn kéo ---------- */
function drawer(title, body, foot = '') {
  $('#drT').innerHTML = title; $('#drB').innerHTML = body; $('#drF').innerHTML = foot; $('#drF').style.display = foot ? '' : 'none';
  $('#dr').classList.add('on'); $('#ov').classList.add('on'); $('#drB').scrollTop = 0;
}
const closeDr = () => { $('#dr').classList.remove('on'); $('#ov').classList.remove('on'); };

/* ---------- biểu mẫu chung ---------- */
function fieldsHTML(F, rec) {
  return '<div class="fld">' + F.map((f) => {
    const v = rec[f.k] ?? '';
    const demo = rec.demo && rec.demo.includes(f.k) ? ' <span class="src d">Demo</span>' : '';
    const lab = `${esc(f.l)}${demo}`;
    if (f.t === 'ro') return `<label class="${f.w ? 'w' : ''}">${lab}<span class="ro">${esc(v) || '—'}</span></label>`;
    if (f.t === 'area') return `<label class="w">${lab}<textarea id="f-${f.k}" data-k="${f.k}">${esc(v)}</textarea></label>`;
    if (f.t === 'sel') return `<label class="${f.w ? 'w' : ''}">${lab}<select id="f-${f.k}" data-k="${f.k}">${(typeof f.o === 'function' ? f.o() : f.o).map((o) => { const [val, txt] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${String(val) === String(v) ? ' selected' : ''}>${esc(txt)}</option>`; }).join('')}</select></label>`;
    if (f.t === 'multi') { const arr = Array.isArray(v) ? v : []; return `<label class="w">${lab}<select id="f-${f.k}" data-k="${f.k}" data-multi="1" multiple size="5">${f.o().map(([val, txt]) => `<option value="${esc(val)}"${arr.includes(val) ? ' selected' : ''}>${esc(txt)}</option>`).join('')}</select><span class="sm mute" style="font-weight:400">Giữ Ctrl / Cmd để chọn nhiều</span></label>`; }
    return `<label class="${f.w ? 'w' : ''}">${lab}<input id="f-${f.k}" data-k="${f.k}" type="${f.t || 'text'}" value="${esc(v)}"></label>`;
  }).join('') + '</div>';
}
function readFields(rec) {
  const changed = [];
  $$('#drB [data-k]').forEach((el) => {
    const k = el.dataset.k; let v = el.dataset.multi ? [...el.selectedOptions].map((o) => o.value) : el.value;
    if (el.type === 'number') v = v === '' ? '' : Number(v);
    if (JSON.stringify(rec[k] ?? '') !== JSON.stringify(v)) { changed.push(k); rec[k] = v; if (rec.demo) rec.demo = rec.demo.filter((x) => x !== k); }
  });
  return changed;
}
const optCamps = () => [['', '— Chọn chiến dịch —'], ...DB.camps.map((c) => [c.id, `${c.id} · ${short(c.name, 40)}`])];
const optProjs = () => [['', '— Không gắn dự án —'], ...DB.projs.map((p) => [p.id, `${p.id} · ${short(p.name, 40)}`])];
const optProds = () => DB.prods.map((p) => [p.id, `${p.name} (${p.id})`]);
const PEOPLE = ['', 'Chị Thương', 'Trang', 'Duy', 'Ngọc', 'Trọng', 'Anh An', 'Claude', 'Đang chờ người'];

/* ---------- định tuyến ---------- */
const TABS = [['tongquan', 'Tổng quan'], ['chiendich', 'Chiến dịch'], ['uudai', 'Ưu đãi'], ['baimau', 'Bài mẫu'], ['baiclip', 'Bài & Clip'], ['kho', 'Kho tư liệu'], ['lich', 'Kênh & Lịch'], ['quangcao', 'Quảng cáo'], ['trend', 'Trend'], ['baocao', 'Báo cáo'], ['caidat', 'Cài đặt']];
const route = () => { const h = location.hash.slice(1); if (h.startsWith('cd-')) return { v: 'cd', id: h.slice(3) }; return { v: TABS.some((t) => t[0] === h) ? h : 'tongquan' }; };

/* ---------- khung chỉnh ---------- */
const sec = (k, title, body, tools = '', sub = '') => {
  const t = UI.tt[k] ?? title; const has = UI.notes[k] && UI.notes[k].length;
  return `<section class="sec" data-sec="${k}"><button class="pen${has ? ' has' : ''}" data-pen="${k}" type="button">✎ ${has ? `Góp ý (${UI.notes[k].length})` : 'Góp ý, sửa phần này'}</button>
  <div class="sh"><h2><span data-tt="${k}">${esc(t)}</span>${sub ? `<small>${sub}</small>` : ''}</h2>${tools}</div>${body}</section>`;
};

/* ---------- đếm và cảnh báo ---------- */
function counts(cd) {
  const cs = contOf(cd); const plan = DB.plans[cd];
  const pq = (re) => plan ? plan.rows.filter((r) => re.test(r[0])).reduce((a, r) => a + Number(r[1] || 0), 0) : 0;
  const done = (arr) => arr.filter((c) => c.st >= 9).length;
  const posts = cs.filter(isPost), clips = cs.filter(isClip), lives = cs.filter(isLive);
  return { posts: posts.length, postsDone: done(posts), postsPlan: pq(/Bài|Poster/), clips: clips.length, clipsDone: done(clips), clipsPlan: pq(/Clip|Short/), lives: lives.length, livesDone: lives.filter((c) => c.st >= 11).length, livesPlan: pq(/Live/), wait: cs.filter((c) => isAppr(c.st)).length, total: cs.length, done: done(cs) };
}
function alerts(cd) {
  const out = []; const c = camp(cd);
  const cs = cd ? contOf(cd) : DB.contents;
  if (!cd || cd === 'CD-MOCUA') {
    const old = DB.contents.filter((x) => x.cd === 'CD-MOCUA' && /19\/12/.test(`${x.cta || ''} ${x.osd || ''} ${x.story || ''}`));
    if (old.length) out.push(['r', `Lịch mở cửa đã đổi: Strategy OS (2026-C19) ghi mở đón khách T7 26/12, 19/12 chỉ tổng duyệt. ${old.length} clip còn ghi “19/12”: ${old.map((x) => x.id).join(', ')}.`, 'Product / Strategy']);
    if (/19\/12/.test(camp('CD-MOCUA')?.name || '')) out.push(['y', 'Tên chiến dịch CD-MOCUA trong Marketing OS vẫn ghi “Mở cửa lại 19/12”.', 'Marketing OS']);
  }
  if (!cd || cd === 'CD-TRUONG') {
    const v = DB.contents.filter((x) => x.cd === 'CD-TRUONG' && /voucher|ưu đãi/i.test(x.cta || ''));
    if (v.length) out.push(['r', `CTA nhắc “ưu đãi / voucher đăng ký sớm” (${v.map((x) => x.id).join(', ')}) nhưng tab Mã ưu đãi chưa có mã nào cho trường đăng ký sớm.`, 'Ưu đãi']);
    if (camp('CD-TRUONG')?.status === 'Nháp' && tasksOf('CD-TRUONG').length) out.push(['y', `CD-TRUONG ghi “Nháp” trong Marketing OS nhưng Task OS đã có ${tasksOf('CD-TRUONG').length} việc gắn chiến dịch này.`, 'Task OS']);
  }
  if (!cd || ['CD-MOCUA', 'CD-MANGCUTSAY', 'CD-WINDMILL'].includes(cd)) {
    const tr = DB.camps.filter((x) => (!cd || x.id === cd) && /Trang/.test(x.owner));
    if (tr.length) out.push(['y', `Phụ trách ghi “Trang” (${tr.map((x) => x.id).join(', ')}); Task OS 15/12 ghi Trang nghỉ, việc đã chia lại.`, 'Task OS']);
  }
  const late = DB.scenes.filter((s) => (!cd || s.cd === cd) && s.due && s.due < TD && !/Xong|Đã/.test(s.st));
  if (late.length) out.push(['r', `${late.length} cảnh quay / ảnh cần đã quá hạn: ${late.slice(0, 6).map((s) => s.id).join(', ')}${late.length > 6 ? '…' : ''}.`, 'Kho tư liệu']);
  const miss = cs.filter((x) => x.miss && x.st < 9);
  if (miss.length) out.push(['y', `${miss.length} clip thiếu tư liệu: ${miss.map((x) => `${x.id} (${x.miss})`).slice(0, 3).join('; ')}${miss.length > 3 ? '…' : ''}.`, 'Bài & Clip']);
  const notReady = cs.filter((x) => x.date && x.date <= ymd(addD(TODAY, 3)) && x.date >= TD && x.st < 9);
  if (notReady.length) out.push(['r', `${notReady.length} nội dung lên lịch trong 3 ngày tới nhưng chưa duyệt: ${notReady.map((x) => x.id).join(', ')}.`, 'Kênh & Lịch']);
  const lateT = (cd ? tasksOf(cd) : DB.tasks).filter((t) => t.st !== 'Hoàn thành' && t.due && t.due < TD);
  if (lateT.length) out.push(['y', `${lateT.length} việc Task OS gắn chiến dịch đã quá hạn${cd ? '' : ' (tất cả chiến dịch)'}.`, 'Task OS']);
  const rights = DB.assets.filter((a) => a.right === 'Chưa kiểm tra' && (!cd || a.cd === cd));
  if (rights.length) out.push(['y', `${rights.length} kho tư liệu chưa kiểm quyền sử dụng (có ảnh trẻ em cần xin phép).`, 'Kho tư liệu']);
  if (c && !c.drive) out.push(['y', 'Chiến dịch chưa có kho tư liệu Drive (Folder ID trống).', 'Kho tư liệu']);
  return out;
}
const alertList = (arr) => arr.length ? `<ul class="miss">${arr.map(([k, t, s]) => `<li class="${k === 'y' ? 'y' : ''}">${esc(t)} <span class="tag">${esc(s)}</span></li>`).join('')}</ul>` : '<div class="empty"><b>Không có cảnh báo</b>Mọi thứ đang đúng hẹn.</div>';

/* ================= TỔNG QUAN ================= */
function campLine(c) {
  const n = counts(c.id); const plan = (n.postsPlan + n.clipsPlan + n.livesPlan) || 0; const pct = plan ? Math.min(100, Math.round(n.done / plan * 100)) : 0;
  return `<a class="cl" href="#cd-${esc(c.id)}"><span class="dot st-${c.status === 'Đang chạy' ? 'run' : c.status === 'Chuẩn bị' ? 'prep' : 'draft'}"></span>
    <span class="cn"><b>${esc(c.name)}</b><small>${esc(c.id)} · ${esc(c.owner || 'chưa có owner')}${c.start ? ` · ${vd(c.start)}–${vd(c.end)}` : ''}</small></span>
    <span class="cp">${plan ? `<span class="bar"><i style="width:${pct}%"></i></span><small>${n.done}/${plan} nội dung xong</small>` : '<small class="mute">Chưa có yêu cầu đầu ra</small>'}</span>
    <span class="cw">${n.wait ? `<b>${n.wait}</b> chờ duyệt` : ''}</span><span class="cs">${esc(c.status)}</span><span class="chev">›</span></a>`;
}
function reqBox() {
  ensureReq(); const o = DB.reqs.filter((r) => /Mới|Đang xem/.test(r.st)); if (!o.length) return '';
  return sec('tq-req', 'Các phòng đang cần Marketing', `<ul class="plain">${o.slice(0, 4).map((r) => `<li data-req="${esc(r.id)}"><b>${esc(r.title)}</b><small>${esc(r.from)}${r.due ? ' · trước ' + vd(r.due) : ''} · ${esc(r.st)}</small></li>`).join('')}</ul>`, `<a class="lnk sm" href="#yeucau">Xem hết</a>`);
}
function vTongquan() {
  const run = DB.camps.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status));
  const other = DB.camps.filter((c) => !/Đang chạy|Chuẩn bị/.test(c.status));
  const wait = DB.contents.filter((c) => isAppr(c.st));
  const al = alerts(null);
  return `<div class="ov2">
    <div>${sec('tq-run', 'Chiến dịch đang chạy', `<div class="clist">${run.map(campLine).join('') || '<div class="empty">Chưa có chiến dịch đang chạy.</div>'}</div>
      ${other.length ? `<details class="more"><summary>${other.length} chiến dịch nháp</summary><div class="clist">${other.map(campLine).join('')}</div></details>` : ''}`, `<button class="btn sm" data-newcamp="">+ Chiến dịch</button>`)}
</div>
    <div>${reqBox()}${sec('tq-wait', 'Chờ chị duyệt', wait.length ? `<ul class="plain">${wait.slice(0, 8).map((c) => `<li data-ct="${esc(c.id)}"><b>${ctitle(c)}</b><small>${esc(WF[c.st])} · ${esc(c.cd)}</small></li>`).join('')}</ul>${wait.length > 8 ? `<a class="lnk sm" href="#baiclip">Xem hết ${wait.length}</a>` : ''}` : '<div class="empty">Không có gì chờ duyệt.</div>')}
    ${sec('tq-alert', 'Cần để ý', al.length ? `<ul class="plain warn">${al.slice(0, 6).map(([k, t]) => `<li class="${k}">${esc(short(t, 150))}</li>`).join('')}</ul>` : '<div class="empty">Không có gì cần để ý.</div>')}</div></div>
    ${sec('tq-week', 'Lịch tuần này', weekMatrix(monday(TODAY), 'camp', null, true), `<a class="lnk sm" href="#lich">Mở lịch</a>`)}`;
}

/* ================= CHIẾN DỊCH ================= */
const AI_KEYS = ['aud', 'obj', 'goal', 'kpi', 'insight', 'msg', 'kw'];
/* ================= CHIẾN DỊCH: dự án + chiến dịch riêng ================= */
const CSTS = ['Chờ chị duyệt', 'Nháp', 'Chuẩn bị', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'];
function vChiendich() {
  ensureReq(); const f = UI.f.cd || {};
  const ok = (c) => (!f.st || c.status === f.st) && (!f.q || (c.id + c.name).toLowerCase().includes(f.q.toLowerCase()));
  const list = DB.camps.filter(ok);
  const wait = list.filter((c) => c.status === 'Chờ chị duyệt');
  const rest = list.filter((c) => c.status !== 'Chờ chị duyệt');
  const projIds = [...new Set(rest.filter((c) => c.proj).map((c) => c.proj))];
  const own = rest.filter((c) => !c.proj);
  const openReq = DB.reqs.filter((r) => /Mới|Đang xem/.test(r.st));
  const pblock = (pid) => { const p = proj(pid) || { id: pid, name: pid }; const cs = rest.filter((c) => c.proj === pid);
    return `<div class="pgrp"><button class="pgh" data-proj="${esc(pid)}"><span><b>${esc(p.name)}</b><small>Dự án ${esc(p.id)}${p.goal || p.kpi ? ' · ' + esc(short(p.goal || p.kpi, 70)) : ''}</small></span><span class="lnk sm">Định hướng dự án</span></button><div class="clist">${cs.map(campLine).join('')}</div></div>`; };
  return (openReq.length ? `<a class="reqbar" href="#yeucau"><b>${openReq.length} yêu cầu từ các phòng</b><span>${esc(openReq.map((r) => r.from).filter((x, i, a) => a.indexOf(x) === i).join(', '))} đang cần Marketing</span><span class="chev">›</span></a>` : '')
  + `<div class="filters"><input type="search" placeholder="Tìm tên hoặc mã" data-f="cd.q" value="${esc(f.q || '')}">
    <select data-f="cd.st"><option value="">Mọi trạng thái</option>${CSTS.map((x) => `<option${f.st === x ? ' selected' : ''}>${x}</option>`).join('')}</select><span style="flex:1"></span><button class="btn" data-newcamp="">+ Tạo chiến dịch</button></div>`
  + (wait.length ? sec('cd-wait', 'Chờ chị duyệt', `<div class="clist">${wait.map((c) => `<div class="wrow">${campLine(c)}<button class="btn ok sm" data-apcamp="${esc(c.id)}">Duyệt</button></div>`).join('')}</div><p class="hint">Bấm vào chiến dịch để xem cần làm gì, CTA, từ khoá, bao nhiêu bài, clip, bài đăng nhóm, link. Duyệt xong AI mới bắt đầu làm.</p>`) : '')
  + sec('cd-pj', 'Chiến dịch theo dự án', projIds.length ? projIds.map(pblock).join('') : '<div class="empty">Không có chiến dịch thuộc dự án khớp bộ lọc.</div>')
  + sec('cd-own', 'Chiến dịch Marketing riêng', `<p class="hint" style="margin:0 0 10px">Không thuộc dự án nào. Marketing tự đề xuất, chị duyệt rồi mới làm.</p><div class="clist">${own.map(campLine).join('') || '<div class="empty">Chưa có chiến dịch riêng.</div>'}</div>`);
}

/* ================= YÊU CẦU TỪ CÁC PHÒNG (không nằm trên thanh tab) ================= */
const DEPTS = ['Phòng Chiến lược', 'Phòng Sản phẩm', 'Phòng Kế hoạch', 'Phòng Sale', 'Phòng Vận hành', 'Phòng Tài chính'];
const REQ_F = [{ k: 'from', l: 'Phòng gửi', t: 'sel', o: DEPTS }, { k: 'by', l: 'Người gửi' }, { k: 'title', l: 'Cần Marketing làm gì', w: 1 }, { k: 'why', l: 'Vì sao, bối cảnh', t: 'area' },
  { k: 'proj', l: 'Dự án', t: 'sel', o: () => optProjs() }, { k: 'prods', l: 'Sản phẩm', t: 'multi', o: () => optProds() }, { k: 'due', l: 'Cần trước ngày', t: 'date' }, { k: 'link', l: 'Link báo cáo / tài liệu' }];
function ensureReq() {
  if (!DB.reqs) DB.reqs = [
    { id: 'YC-D01', from: 'Phòng Chiến lược', by: 'Phòng Chiến lược', title: 'Đổi ngày mở cửa sang 26/12 trên mọi nội dung', why: 'Strategy OS 2026-C19 ghi mở đón khách T7 26/12. CD-MOCUA và 3 clip BD-2612 còn ghi 19/12.', proj: '2026-C19', prods: [], due: '2026-12-19', link: '', st: 'Mới', cd: 'CD-MOCUA', at: '17/12', isDemo: 1 },
    { id: 'YC-D02', from: 'Phòng Sale', by: 'Sale', title: 'Cần mã ưu đãi đăng ký sớm cho trường', why: 'Clip BD-2612-03, BD-2612-08 nhắc "ưu đãi đăng ký sớm" nhưng tab Mã ưu đãi chưa có mã. Sale cần mã để báo giá.', proj: '', prods: [], due: '2026-12-22', link: '', st: 'Mới', cd: 'CD-TRUONG', at: '17/12', isDemo: 1 },
    { id: 'YC-D03', from: 'Phòng Sản phẩm', by: 'Phòng Sản phẩm', title: 'Lên chiến dịch bán online măng cụt sấy, kit hạt giống', why: 'Sản phẩm đã có, cần bán TikTok Shop, Shopee dịp Tết. Phòng Sản phẩm gửi báo cáo giá vốn, giá bán.', proj: '2026-C12', prods: ['MCS', 'KIT-HG'], due: '2026-12-25', link: '', st: 'Đang xem', cd: '', at: '16/12', isDemo: 1 },
    { id: 'YC-D04', from: 'Phòng Kế hoạch', by: 'Phòng Kế hoạch', title: 'Nội dung combo Tết phải xong trước 10/1', why: 'Mốc Kế hoạch: mở bán combo Tết 12/1.', proj: '', prods: ['COMBO-TET'], due: '2027-01-10', link: '', st: 'Mới', cd: 'CD-WINDMILL', at: '17/12', isDemo: 1 }];
}
const REQ_ST = ['Mới', 'Đang xem', 'Đã đề xuất', 'Đã làm', 'Không làm'];
function vYeucau() {
  ensureReq(); const f = UI.reqF || 'mo';
  const arr = DB.reqs.filter((r) => f === 'all' || (f === 'mo' ? /Mới|Đang xem|Đã đề xuất/.test(r.st) : /Đã làm|Không làm/.test(r.st)));
  return `<div class="crumb"><a href="#chiendich">‹ Chiến dịch</a></div>` + sec('yc', 'Yêu cầu từ các phòng', `<div class="row" style="margin-bottom:12px"><div class="seg">${[['mo', 'Đang mở'], ['xong', 'Đã xử lý'], ['all', 'Tất cả']].map(([k, l]) => `<button data-reqf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="tw"><table class="stack"><thead><tr><th>Yêu cầu</th><th>Phòng</th><th>Cần trước</th><th>Gắn</th><th>Tình trạng</th></tr></thead><tbody>${arr.map((r) => `<tr class="click" data-req="${esc(r.id)}"><td><b>${esc(r.title)}</b><div class="sm mute">${esc(r.id)} · gửi ${esc(r.at)} ${r.isDemo ? S('demo') : ''}</div></td><td class="sm">${esc(r.from)}</td><td class="sm">${r.due ? vd(r.due) : '—'}</td><td class="sm">${esc([r.proj, r.cd].filter(Boolean).join(' · ') || '—')}</td><td><span class="tag ${r.st === 'Mới' ? 'r' : /Đang|Đã đề/.test(r.st) ? 'y' : 'g'}">${esc(r.st)}</span></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">Không có yêu cầu.</div></td></tr>'}</tbody></table></div>
    <p class="hint">Trang này không nằm trên thanh tab. Các phòng gửi yêu cầu bằng nút "Gửi yêu cầu Marketing" ở phòng của mình; bản thật ghi vào Marketing OS tab Yêu cầu các phòng (đề xuất). 4 yêu cầu mẫu em dựng từ chỗ lệch có thật giữa các OS.</p>`, `<button class="btn sm gh" data-newreq>+ Ghi yêu cầu</button>`);
}
function openReq(id) {
  const r = DB.reqs.find((x) => x.id === id); if (!r) return;
  drawer(`${r.id} · ${r.from}`, fieldsHTML(REQ_F, r) + `<div class="fld" style="margin-top:12px"><label>Tình trạng<select data-k="st">${REQ_ST.map((x) => `<option${x === r.st ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Gắn chiến dịch có sẵn<select data-k="cd"><option value="">— Chưa gắn —</option>${DB.camps.map((c) => `<option value="${esc(c.id)}"${c.id === r.cd ? ' selected' : ''}>${esc(c.id)} · ${esc(short(c.name, 30))}</option>`).join('')}</select></label></div>
    ${r.cd && camp(r.cd) ? `<p class="hint">Đang gắn: <a href="#cd-${esc(r.cd)}">${esc(camp(r.cd).name)}</a></p>` : ''}`,
    `<button class="btn" data-savereq="${esc(r.id)}">Lưu</button><button class="btn ai" data-reqcamp="${esc(r.id)}" data-lbl="Đề xuất chiến dịch từ yêu cầu">Đề xuất chiến dịch</button>`);
}

/* ================= VÒNG 3: sản phẩm theo danh mục, tài liệu, kế hoạch ================= */
let PRODCAT = PRODCAT0;
const OWNER = 'Chị Thương';
function catAll() { const extra = DB.prods.filter((p) => !PRODCAT.some((x) => x.id === p.id)).map((p) => ({ id: p.id, name: p.name, grp: 'Chưa có mã Product OS', price: '' })); return [...PRODCAT, ...extra]; }
function prodInfo(id) { return catAll().find((x) => x.id === id) || { id, name: id, grp: '', price: '' }; }
const priceTx = (v) => !v ? 'chưa có giá' : /^\d+$/.test(String(v)) ? money(+v) : String(v);
function prodRows(ids, ctx) {
  const all = catAll(); const groups = [...new Set(all.map((x) => x.grp))];
  return `<div class="prows">${(ids || []).map((id, i) => { const p = prodInfo(id); return `<div class="prow"><span><b>${esc(p.name)}</b><small>${esc(p.id)} · ${esc(p.grp)}</small></span><span class="pp">${esc(priceTx(p.price))}</span><button type="button" class="x sm" data-prodrm="${esc(ctx)}|${i}" aria-label="Bỏ ${esc(p.name)}">×</button></div>`; }).join('') || '<p class="hint" style="margin:0 0 6px">Chưa chọn sản phẩm.</p>'}</div>
    <select class="padd" data-prodadd="${esc(ctx)}" aria-label="Thêm sản phẩm"><option value="">+ Thêm sản phẩm từ Product OS…</option>${groups.map((g) => `<optgroup label="${esc(g)}">${all.filter((x) => x.grp === g && !(ids || []).includes(x.id)).map((x) => `<option value="${esc(x.id)}">${esc(x.name)} · ${esc(priceTx(x.price))}</option>`).join('')}</optgroup>`).join('')}</select>`;
}
function prodCtx(ctx) {
  const [k, id] = ctx.split(':');
  if (k === 'camp') { const c = camp(id); return c && (c.prods = c.prods || []); }
  if (k === 'proj') { DB.pb = DB.pb || {}; const b = DB.pb[id] || (DB.pb[id] = {}); return (b.prods = b.prods || []); }
  if (k === 'ct') { const c = DB.contents.find((x) => x.id === id); return c && (c.prods = c.prods || []); }
  if (k === 'new') { UI._newProds = UI._newProds || []; return UI._newProds; }
  return null;
}
function docsBox(c) {
  const docs = c.docs || [];
  return `<div class="docs">${docs.map((d, i) => `<div class="doc"><input data-doc="${esc(c.id)}|${i}|n" value="${esc(d.n)}" placeholder="Tên tài liệu" aria-label="Tên tài liệu"><input data-doc="${esc(c.id)}|${i}|url" value="${esc(d.url)}" placeholder="Link" aria-label="Link tài liệu">${d.url ? `<a class="btn sm gh" href="${esc(d.url)}" target="_blank" rel="noopener">Mở</a>` : ''}<button class="x sm" data-docrm="${esc(c.id)}|${i}" aria-label="Bỏ">×</button></div>`).join('') || '<p class="hint" style="margin:0 0 6px">Chưa có tài liệu bắt buộc.</p>'}</div><button class="btn sm gh" data-docadd="${esc(c.id)}">+ Thêm tài liệu</button>`;
}
const PLAN_ROWS = ['Bài viết', 'Clip / Short', 'Livestream', 'Bài đăng nhóm', 'Link đo'];
function haveOf(cd, name) {
  const cs = contOf(cd);
  if (/Clip|Short|Reel/i.test(name)) return cs.filter(isClip).length;
  if (/Live/i.test(name)) return cs.filter(isLive).length;
  if (/nhóm/i.test(name)) return cs.filter((x) => /nhóm/.test(x.type)).length;
  if (/Link/i.test(name)) return (DB.links || []).filter((l) => l.cd === cd).length;
  if (/Bài/i.test(name)) return cs.filter((x) => isPost(x) && !/nhóm/.test(x.type)).length;
  return cs.filter((x) => x.type === name).length;
}
function planSum(cd) { const p = campPlan(cd); return p.rows.filter((r) => r[0] !== 'Link đo').map((r) => { const need = +r[1] || 0, have = haveOf(cd, r[0]); return { name: r[0], need, have, miss: Math.max(0, need - have) }; }); }
function campPlan(id) {
  if (!DB.plans[id]) DB.plans[id] = { rows: [], src: 'local', titles: [] };
  const p = DB.plans[id];
  p.rows.forEach((r) => { if (r[0] === 'Clip') r[0] = 'Clip / Short'; });
  PLAN_ROWS.forEach((k) => { if (!p.rows.some((r) => r[0] === k)) p.rows.push([k, 0, '', '']); });
  return p;
}
function infoTab(c) {
  const p = campPlan(c.id); const pj = proj(c.proj); const sum = planSum(c.id);
  const inp = (k, l, ph = '', type = 'text') => `<label>${l}<input data-ck="${k}" type="${type}" value="${esc(c[k] ?? '')}" placeholder="${esc(ph)}"></label>`;
  const area = (k, l, ph = '') => `<label class="w">${l}<textarea data-ck="${k}" rows="2" placeholder="${esc(ph)}">${esc(c[k] ?? '')}</textarea></label>`;
  const offers = DB.offers.filter((o) => o.cd === c.id); const general = DB.offers.filter((o) => !o.cd && o.st === 'Đang chạy');
  const need = sum.reduce((a, x) => a + x.need, 0), have = sum.reduce((a, x) => a + Math.min(x.have, x.need), 0); const pct = need ? Math.round(have / need * 100) : 0;
  const n = counts(c.id);
  return `<div class="state">
    <div><span class="lbl">Tình trạng</span><b>${esc(c.status)}</b><small>${c.status === 'Chờ chị duyệt' ? 'Chưa duyệt' : c.apAt ? 'Chị duyệt ' + esc(c.apAt) : 'Đã qua duyệt'}</small></div>
    <div><span class="lbl">Thời gian</span><b>${c.start ? `${vd(c.start)} – ${vd(c.end)}` : '—'}</b><small>${c.end && c.end >= TD ? `còn ${Math.max(0, Math.round((new Date(c.end) - TODAY) / 864e5))} ngày` : c.end ? 'đã hết' : 'chưa đặt ngày'}</small></div>
    <div class="grow"><span class="lbl">Tiến độ nội dung</span><span class="bar"><i style="width:${pct}%"></i></span><small>${have}/${need || '—'} xong theo kế hoạch · ${n.wait} chờ chị duyệt</small></div>
    <div class="need">${sum.map((x) => `<span class="${x.miss ? 'm' : 'ok'}">${esc(x.name)} <b>${x.have}/${x.need}</b></span>`).join('')}<button class="lnk sm" data-dtab="kh">Kế hoạch ›</button></div></div>
  <div class="det"><div class="dmain">
    ${sec('cd-dh', 'Định hướng', `<div class="fld">${inp('aud', 'Đối tượng khách hàng', 'Ai sẽ mua?')}${inp('obj', 'Mục tiêu', 'Chiến dịch để làm gì?')}${area('msg', 'Thông điệp cần truyền tải')}${inp('cta', 'CTA', 'Khách cần làm gì?')}${inp('kw', 'Từ khoá', 'cách nhau bằng dấu phẩy')}
      ${inp('kpi', 'KPI', 'Đo bằng con số nào?')}${inp('goal', 'Goal', 'Đạt gì, đến khi nào?')}${area('insight', 'Customer insight', 'Khách đang nghĩ gì, lo gì?')}</div>`,
      `<button class="btn sm gh" data-frompj="${esc(c.id)}">Lấy từ dự án</button><button class="btn sm ai" data-aifill="${esc(c.id)}">AI điền</button>`)}
    ${sec('cd-sp', 'Sản phẩm của chiến dịch', prodRows(c.prods, 'camp:' + c.id))}
    ${sec('cd-ud', 'Ưu đãi', `${offers.length ? `<ul class="plain">${offers.map((o) => `<li data-off="${esc(o.id)}"><b>${esc(o.id)} · ${esc(o.name)}</b><small>${esc(offerVal(o))} · ${esc(o.who)}${Number(o.min) ? ` từ ${esc(o.min)} khách` : ''} · ${esc(o.right)} · ${esc(o.st)}</small></li>`).join('')}</ul>` : '<p class="hint" style="margin:0">Chưa có mã riêng.</p>'}
      ${general.length ? `<p class="hint">Mã chung đang chạy: ${general.map((o) => `<button class="lnk" data-off="${esc(o.id)}">${esc(o.id)}</button>`).join(', ')}</p>` : ''}`, `<button class="btn sm gh" data-newoff="${esc(c.id)}">+ Mã ưu đãi</button>`)}
  </div><div class="dside">
    ${sec('cd-ng', 'Thiết lập', `<div class="fld one"><label>Loại chiến dịch<select data-ck="type">${CTYPES.map((x) => `<option${x === c.type ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Dự án (Strategy OS)<select data-ck="proj">${optProjs().map(([v, t]) => `<option value="${esc(v)}"${v === c.proj ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <div class="fld" style="grid-template-columns:1fr 1fr">${inp('start', 'Bắt đầu', '', 'date')}${inp('end', 'Kết thúc', '', 'date')}</div>
      <label>Trạng thái<select data-ck="status">${CSTS.map((x) => `<option${x === c.status ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Phụ trách<input value="${esc(OWNER)}" disabled></label></div>`)}
    ${sec('cd-ns', 'Ngân sách', pj ? `<div class="big">${pj.budget ? money(pj.budget) : '—'}</div><p class="hint">${pj.budget ? `Ngân sách duyệt của dự án ${esc(pj.id)} (Strategy OS).` : `Dự án ${esc(pj.id)} chưa ghi ngân sách.`} Chỉ đọc.</p>` : '<p class="hint" style="margin:0">Gắn dự án để lấy ngân sách.</p>')}
    ${sec('cd-doc', 'Tài liệu bắt buộc', docsBox(c))}
    <div class="savebar"><button class="btn" data-savecamp="${esc(c.id)}">Lưu chiến dịch</button></div>
  </div></div>`;
}
const CTYPES = ['Chung của doanh nghiệp', 'Thuộc dự án', 'Riêng Phòng Marketing'];
function vPlan(id) {
  const c = camp(id); const p = campPlan(id);
  const inS = 'border:1px solid var(--line);border-radius:8px;padding:6px 8px;width:100%;background:var(--card)';
  return sec('kh', 'Kế hoạch nội dung', `<p class="hint" style="margin:0 0 12px">AI đọc bảng này: cần bao nhiêu, đã có bao nhiêu, còn thiếu gì, đăng kênh nào. Thêm hạng mục mới được.</p>
    <div class="tw"><table class="plan"><thead><tr><th>Hạng mục</th><th>Kênh phân phối</th><th>Cần</th><th>Đã có</th><th>Thiếu</th><th>Yêu cầu riêng</th><th></th></tr></thead><tbody>
    ${p.rows.map((r, i) => { const have = haveOf(id, r[0]); const miss = Math.max(0, (+r[1] || 0) - have); return `<tr><td><input data-pr="${i}|0" value="${esc(r[0])}" style="${inS};font-weight:600"></td><td><input data-pr="${i}|2" value="${esc(r[2] || '')}" placeholder="Facebook, TikTok…" style="${inS}"></td>
      <td><input type="number" min="0" data-pr="${i}|1" value="${esc(r[1])}" style="${inS};width:70px"></td><td><b>${have}</b></td><td>${miss ? `<span class="tag r">${miss}</span>` : '<span class="tag g">đủ</span>'}</td><td><input data-pr="${i}|3" value="${esc(r[3] || '')}" placeholder="vd: có mã ưu đãi" style="${inS}"></td><td><button class="x sm" data-delrow="${esc(id)}|${i}" aria-label="Bỏ hạng mục">×</button></td></tr>`; }).join('')}
    </tbody></table></div><div class="row" style="margin:10px 0 18px"><button class="btn sm gh" data-addrow="${esc(id)}">+ Thêm hạng mục</button></div>
    <div class="fld"><label class="w">Thông điệp cần truyền tải<textarea data-pt="msg" rows="2">${esc(p.msg || c.msg || '')}</textarea></label><label class="w">Yêu cầu nội dung<textarea data-pt="req" rows="3" placeholder="Giọng Ngoại kể, có ảnh thật, không hứa giá…">${esc(p.req || '')}</textarea></label></div>
    <h3 style="margin-top:16px">Tài liệu bắt buộc</h3>${docsBox(c)}
    <h3 style="margin-top:18px">Tiêu đề <span class="sm mute" style="font-weight:400">chị nhập sẵn hoặc AI tạo phần còn thiếu, chị chỉ duyệt tiêu đề</span></h3>
    <div id="titles">${(p.titles || []).map((x, i) => `<div class="row" style="margin-bottom:6px"><input data-ti="${i}" value="${esc(x)}" style="flex:1;${inS};font-size:15px"><button class="x sm" data-delti="${i}" aria-label="Bỏ">×</button></div>`).join('') || '<p class="hint">Chưa có tiêu đề.</p>'}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm gh" data-addti="${esc(id)}">+ Thêm tiêu đề</button></div>
    <div class="row" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line)"><button class="btn" data-saveplan="${esc(id)}">Lưu kế hoạch</button><button class="btn ai" data-aititles="${esc(id)}">AI đọc kế hoạch, tạo tiêu đề còn thiếu</button><button class="btn gh" data-mkcontent="${esc(id)}">Đưa tiêu đề vào Bài & Clip</button></div>`);
}
/* clip & live */
const CLIP_F = [{ k: 'title', l: 'Tiêu đề', w: 1 }, { k: 'cd', l: 'Chiến dịch', t: 'sel', o: optCamps }, { k: 'type', l: 'Loại', t: 'sel', o: TYPES }, { k: 'idea', l: 'Ý tưởng chính', t: 'area' }, { k: 'hook', l: 'Câu hút (3 giây đầu)', w: 1 }, { k: 'cta', l: 'CTA', w: 1 }];
const CLIP_FILES = [{ k: 'fsrc', l: 'File video gốc' }, { k: 'fedit', l: 'File dựng xong' }, { k: 'final', l: 'File hoàn chỉnh', w: 1 }];
const LIVE_F = [{ k: 'title', l: 'Tiêu đề buổi live', w: 1 }, { k: 'cd', l: 'Chiến dịch', t: 'sel', o: optCamps }, { k: 'idea', l: 'Ý tưởng chính', t: 'area' }, { k: 'offer', l: 'Mã ưu đãi dùng trong live', t: 'sel', o: () => [['', '— Không dùng mã —'], ...DB.offers.map((o) => [o.id, `${o.id} · ${o.name}`])] }, { k: 'gift', l: 'Quà tặng / mã quà tặng' }, { k: 'tl', l: 'Kịch bản theo phút (timeline)', t: 'area' }, { k: 'date', l: 'Ngày live', t: 'date' }, { k: 'time', l: 'Giờ', t: 'time' }, { k: 'cta', l: 'CTA', w: 1 }];
const POST_F = [{ k: 'title', l: 'Tiêu đề', w: 1 }, { k: 'cd', l: 'Chiến dịch', t: 'sel', o: optCamps }, { k: 'type', l: 'Loại', t: 'sel', o: TYPES }, { k: 'hook', l: 'Câu mở đầu', w: 1 }, { k: 'body', l: 'Nội dung', t: 'area' }, { k: 'cta', l: 'CTA', w: 1 }, { k: 'img', l: 'Hình ảnh (link)' }, { k: 'dest', l: 'Link đích (link đo)' }, { k: 'ch', l: 'Kênh đăng', t: 'sel', o: CHS }, { k: 'date', l: 'Ngày đăng', t: 'date' }, { k: 'time', l: 'Giờ', t: 'time' }];
function scenesBox(c) {
  const sc = c.scenes && c.scenes.length ? c.scenes : (c.scenes = [{ t: '0–3s', line: '', msg: '' }, { t: '3–10s', line: '', msg: '' }, { t: '10–15s', line: '', msg: '' }]);
  return `<div class="scenes">${sc.map((s, i) => `<div class="scene"><div class="sh2"><b>Cảnh ${i + 1}</b><input data-sc="${esc(c.id)}|${i}|t" value="${esc(s.t)}" placeholder="khung thời gian" aria-label="Khung thời gian cảnh ${i + 1}">${sc.length > 1 ? `<button class="x sm" data-scrm="${esc(c.id)}|${i}" aria-label="Bỏ cảnh">×</button>` : ''}</div>
    <textarea data-sc="${esc(c.id)}|${i}|line" rows="2" placeholder="Lời thoại" aria-label="Lời thoại cảnh ${i + 1}">${esc(s.line)}</textarea><textarea data-sc="${esc(c.id)}|${i}|msg" rows="2" placeholder="Hình ảnh / nội dung cần truyền tải" aria-label="Nội dung cảnh ${i + 1}">${esc(s.msg)}</textarea></div>`).join('')}</div><button class="btn sm gh" data-scadd="${esc(c.id)}">+ Thêm cảnh</button>`;
}
function openContent(id) {
  const c = DB.contents.find((x) => x.id === id); if (!c) return;
  if (!c.owner) c.owner = OWNER;
  const live = isLive(c), clip = isClip(c) && !live;
  const steps = `<div class="steps">${WF.map((w, i) => `<span class="${i === c.st ? 'on' : i < c.st ? 'dn' : ''}" title="${esc(w)}">${i + 1}. ${esc(w)}</span>`).join('')}</div>`;
  const body = live ? `${fieldsHTML(LIVE_F, c)}<h3>Sản phẩm đẩy trong live</h3>${prodRows(c.prods, 'ct:' + c.id)}`
    : clip ? `${fieldsHTML(CLIP_F, c)}<h3>Kịch bản</h3>${scenesBox(c)}<h3>File</h3>${fieldsHTML(CLIP_FILES, c)}<p class="hint">AI hỗ trợ viết kịch bản; file gốc, file dựng, file hoàn chỉnh để trong kho tư liệu của chiến dịch.</p>`
    : fieldsHTML(POST_F, c);
  drawer(`${ctitle(c)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(c.id)} · ${esc(c.type)} · ${esc(cname(c.cd))} · ${esc(WF[c.st])}</div>`,
    `${steps}${c.os ? `<p class="note">Trong OS: ${esc(c.os)}${c.due ? ` · hạn ${vdy(c.due)}` : ''}</p>` : ''}${body}`,
    `<button class="btn" data-savect="${esc(id)}">Lưu</button>${NEXT[c.st] !== undefined ? `<button class="btn ${isAppr(c.st) ? 'ok' : 'gh'}" data-next="${esc(id)}">${esc(NEXTL[c.st])}</button>` : ''}${isAppr(c.st) ? `<button class="btn no" data-reject="${esc(id)}">Yêu cầu sửa</button>` : ''}
    <button class="btn ai" data-aiwrt="${esc(id)}">${live ? 'AI viết kịch bản live' : clip ? 'AI viết kịch bản' : 'AI viết bài'}</button>`);
}

const DTABS = [['tt', 'Thông tin'], ['kh', 'Kế hoạch'], ['nd', 'Bài, clip, live'], ['kho', 'Kho tư liệu'], ['lich', 'Lịch'], ['viec', 'Công việc'], ['qc', 'Quảng cáo'], ['kq', 'Kết quả']];
function vCampDetail(id) {
  const c = camp(id);
  if (!c) return `<div class="empty">Không tìm thấy chiến dịch ${esc(id)}. <a href="#chiendich">Về danh sách</a></div>`;
  const t = DTABS.some((x) => x[0] === UI.dtab) ? UI.dtab : 'tt'; const n = counts(id);
  let body = '';
  if (t === 'tt') body = infoTab(c);
  if (t === 'kh') body = vPlan(id);
  if (t === 'nd') { const cs = contOf(id); body = sec('cd-nd', 'Bài, clip, livestream', contentTable(cs), `<button class="btn sm" data-newct="${esc(id)}|Bài Facebook">+ Bài</button><button class="btn sm gh" data-newct="${esc(id)}|Short/Reels">+ Clip</button><button class="btn sm gh" data-newct="${esc(id)}|Livestream">+ Live</button>`) + sec('cd-cq', 'Cảnh quay và ảnh còn cần', sceneTable(DB.scenes.filter((s) => s.cd === id))); }
  if (t === 'kho') body = driveBox(c) + sec('cd-tl', 'Tư liệu', gallery(DB.assets.filter((a) => a.cd === id)));
  if (t === 'lich') body = sec('cd-lich', 'Lịch của chiến dịch', `<div class="row" style="margin-bottom:10px"><button class="btn sm gh" data-wk="-1">‹ Tuần trước</button><button class="btn sm gh" data-wk="0">Tuần này</button><button class="btn sm gh" data-wk="1">Tuần sau ›</button></div>${weekMatrix(curWeek(), 'ch', id)}`);
  if (t === 'viec') { const ts = tasksOf(id); body = sec('cd-viec', 'Công việc (Task OS)', taskTable(ts), `<button class="btn sm" data-mktask="${esc(id)}">+ Tạo việc</button>`); }
  if (t === 'qc') body = sec('cd-qc', 'Quảng cáo', adsTable(DB.ads.filter((a) => a.cd === id)), `<button class="btn sm" data-newad="${esc(id)}">+ Đề xuất quảng cáo</button>`);
  if (t === 'kq') body = sec('cd-kq', 'Kết quả', `<div class="stats"><div><b>${n.done}/${n.total}</b><span>Nội dung đã duyệt</span></div><div><b>—</b><span>Click</span></div><div><b>—</b><span>Khách hỏi</span></div><div><b>—</b><span>Booking</span></div><div><b>—</b><span>Doanh thu</span></div></div>
    <p class="hint" style="margin-top:12px">Chưa có số: tab Marketing Analytics còn trống. Khi nối, số đi theo mã chiến dịch, booking đối chiếu Sales OS để không tính trùng.</p>${proj(c.proj) ? `<p class="hint">KPI dự án ${esc(c.proj)}: <b>${esc(proj(c.proj).goal || proj(c.proj).kpi)}</b></p>` : ''}`);
  const al = alerts(id);
  return `<div class="crumb"><a href="#tongquan">‹ Tổng quan</a></div>
  <div class="dhead"><div><h2>${esc(c.name)}</h2><div class="meta">${esc(c.id)} · ${esc(c.status)} · ${esc(c.owner || 'chưa có owner')}${c.proj ? ` · dự án ${esc(c.proj)}` : ' · chiến dịch Marketing riêng'}${c.req ? ` · từ yêu cầu <a href="#yeucau">${esc(c.req)}</a>` : ''}</div></div>
  ${c.status === 'Chờ chị duyệt' ? `<button class="btn ok" data-apcamp="${esc(c.id)}">Duyệt chiến dịch</button>` : ''}
  ${al.length ? `<button class="lnk warnlnk" data-showal="${esc(id)}">${al.length} điều cần để ý</button>` : ''}</div>
  <div class="dtabs">${DTABS.map(([k, l]) => `<button data-dtab="${k}" class="${t === k ? 'on' : ''}">${l}${k === 'nd' ? ` <small>${n.total}</small>` : k === 'viec' ? ` <small>${tasksOf(id).length}</small>` : ''}</button>`).join('')}</div>${body}`;
}
function driveBox(c) {
  const tree = ['1. Hình ảnh gốc', '2. Video gốc', '3. Ảnh đã chọn', '4. Hình ảnh AI', '5. Kịch bản và bài viết', '6. Video đang dựng', '7. Thành phẩm đã duyệt', '8. Thiết kế và Canva', '9. Tài liệu tham khảo'];
  const url = c.drive ? (/^https?:/.test(c.drive) ? c.drive : `https://drive.google.com/drive/folders/${c.drive}`) : '';
  return sec('cd-drive', 'Kho tư liệu Drive', c.drive ? `<div class="row"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Mở kho tư liệu</a><span class="sm mute">Folder ID: ${esc(c.drive)}</span></div>`
    : `<div class="row"><button class="btn" data-mkdrive="${esc(c.id)}">Tạo kho tư liệu</button><span class="sm mute">Chưa có Folder ID trong Marketing OS.</span></div>`) + '';
}

/* ================= BẢNG DÙNG CHUNG ================= */
function contentTable(arr, sel) {
  if (!arr.length) return '<div class="empty"><b>Chưa có nội dung</b>Bấm Thêm để tạo, hoặc dùng một Bài mẫu.</div>';
  return `<div class="tw"><table class="stack"><thead><tr>${sel ? '<th><input type="checkbox" data-selall aria-label="Chọn hết"></th>' : ''}<th>Nội dung</th><th>Loại</th><th>Kênh</th><th>Ngày đăng</th><th>Phụ trách</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${arr.map((c) => `<tr class="click" data-ct="${esc(c.id)}">${sel ? `<td><input type="checkbox" data-sel="${esc(c.id)}"${UI.sel.includes(c.id) ? ' checked' : ''} aria-label="Chọn"></td>` : ''}<td><b>${ctitle(c)}</b><div class="sm mute">${esc(c.id)} · ${esc(c.cd)} ${S(c.src)}</div></td><td class="sm">${esc(c.type)}</td><td>${chT(c.ch)}</td><td class="sm">${c.date ? `${vd(c.date)} ${esc(c.time || '')}${c.dsrc === 'demo' ? ' <span class="src d">Demo</span>' : ''}` : c.due ? `<span class="mute">hạn ${vd(c.due)}</span>` : '—'}</td><td class="sm">${esc(c.owner || '—')}</td><td>${stTag(c.st)}${c.miss ? '<div class="sm" style="color:var(--red)">thiếu cảnh</div>' : ''}</td><td>${NEXT[c.st] !== undefined ? `<button class="btn sm ${isAppr(c.st) ? '' : 'gh'}" data-next="${esc(c.id)}">${esc(NEXTL[c.st])}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function sceneTable(arr) {
  if (!arr.length) return '<div class="empty"><b>Không còn cảnh nào cần quay</b></div>';
  return `<div class="tw"><table class="stack"><thead><tr><th>Mã</th><th>Cảnh quay / ảnh cần</th><th>Loại</th><th>Dùng cho</th><th>Phụ trách</th><th>Hạn</th><th>Trạng thái</th><th></th></tr></thead><tbody>${arr.map((s) => { const late = s.due && s.due < TD && !/Xong|Đã/.test(s.st); return `<tr><td class="sm">${esc(s.id)}</td><td>${esc(s.name)}</td><td class="sm">${esc(s.kind)}</td><td class="sm">${esc(s.use)}</td><td class="sm">${esc(s.who)}</td><td class="sm" style="${late ? 'color:var(--red);font-weight:600' : ''}">${s.due ? vd(s.due) : 'theo lịch'}${late ? ' · trễ' : ''}</td><td><span class="tag ${/Xong|Đã/.test(s.st) ? 'g' : 'y'}">${esc(s.st)}</span></td><td><button class="btn sm gh" data-scdone="${esc(s.id)}">${/Xong|Đã/.test(s.st) ? 'Mở lại' : 'Đã có'}</button> <button class="btn sm gh" data-sctask="${esc(s.id)}">Giao việc</button></td></tr>`; }).join('')}</tbody></table></div>`;
}
function taskTable(ts) {
  if (!ts.length) return '<div class="empty"><b>Chưa có việc nào gắn chiến dịch</b></div>';
  return `<div class="tw"><table class="stack"><thead><tr><th>Mã</th><th>Công việc</th><th>Bộ phận</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>${ts.map((t) => { const late = t.st !== 'Hoàn thành' && t.due && t.due < TD, q = /^TASK-/.test(t.id || '') && t.src !== 'local' && !/Chờ duyệt|Đã hủy/.test(t.st || ''); return `<tr${q ? ` data-vtask="${esc(t.id)}" data-vst="${esc(t.st || 'Chưa làm')}"` : ''}><td class="sm">${esc(t.id)} ${t.src === 'local' ? '<span class="src n">Chờ đẩy Task OS</span>' : ''}</td><td>${esc(t.work)}</td><td class="sm">${esc(t.dept)}</td><td class="sm">${esc(t.who)}</td><td class="sm" style="${late ? 'color:var(--red);font-weight:600' : ''}">${vd(t.due)}${late ? ' · trễ' : ''}</td><td data-vslot>${q ? '' : `<span class="tag ${t.st === 'Hoàn thành' ? 'g' : t.src === 'local' ? '' : 'y'}">${esc(t.st)}</span>`}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function adsTable(arr) {
  if (!arr.length) return '<div class="empty"><b>Chưa có quảng cáo</b>Tab Quảng cáo trong Marketing OS còn trống.</div>';
  return `<div class="tw"><table class="stack"><thead><tr><th>Quảng cáo</th><th>Kênh</th><th>Nội dung</th><th>Ngân sách</th><th>Thời gian</th><th>Trạng thái</th><th></th></tr></thead><tbody>${arr.map((a) => `<tr class="click" data-ad="${esc(a.id)}"><td><b>${esc(a.obj)}</b><div class="sm mute">${esc(a.id)} · ${esc(a.cd)} ${S('demo')}</div></td><td>${chT(a.ch)}</td><td class="sm">${esc(a.ct)}</td><td class="sm">${money(a.day)}/ngày<br><b>${money(a.total)}</b> tổng</td><td class="sm">${vd(a.from)} – ${vd(a.to)}</td><td><span class="tag ${a.st === 3 ? 'r' : a.st >= 4 ? 'g' : ''}">${esc(AWF[a.st])}</span></td><td>${a.st === 3 ? `<button class="btn sm" data-adok="${esc(a.id)}">Duyệt</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function gallery(arr) {
  if (!arr.length) return '<div class="empty"><b>Chưa có tư liệu</b>Tư liệu thêm vào Kho tư liệu sẽ hiện ở đây.</div>';
  const ic = (k) => /Video/.test(k) ? '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3"/></svg>' : '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/></svg>';
  return `<div class="gal">${arr.map((a) => `<div class="gi"><div class="ph">${ic(a.kind)}<span class="tag ${/Video/.test(a.kind) ? 'b' : ''}">${esc(a.kind)}</span></div><div class="bd"><b>${esc(a.name)}</b><span class="mute">${esc(a.id)} · ${esc(a.prog)}</span><div class="row" style="margin-top:6px"><span class="tag ${a.right === 'Đã kiểm tra' ? 'g' : 'y'}">Quyền: ${esc(a.right)}</span></div><div class="row" style="margin-top:8px"><a class="btn sm gh" href="${esc(a.url)}" target="_blank" rel="noopener">Mở Drive</a><button class="btn sm gh" data-right="${esc(a.id)}">${a.right === 'Đã kiểm tra' ? 'Bỏ đánh dấu' : 'Đã kiểm quyền'}</button></div></div></div>`).join('')}</div><p class="sm mute" style="margin:10px 0 0">Ảnh xem trước sẽ lấy từ Drive khi nối Apps Script; bản thử chỉ có link thư mục thật.</p>`;
}

/* ================= BÀI & CLIP ================= */
const NEXT = { 0: 2, 2: 3, 3: 5, 5: 7, 6: 5, 7: 8, 8: 9, 9: 10, 10: 11, 11: 12, 12: 13 };
const NEXTL = { 0: 'Có tiêu đề → gửi duyệt', 2: 'Duyệt tiêu đề', 3: 'Có nội dung → gửi duyệt', 5: 'Duyệt nội dung', 6: 'Sửa xong → gửi lại', 7: 'Xong → gửi duyệt', 8: 'Duyệt thành phẩm', 9: 'Lên lịch', 10: 'Đã đăng', 11: 'Bắt đầu đo', 12: 'Hoàn thành' };
function filteredContents() {
  const f = UI.f.bc || {};
  const K = UI.bcKind || 'all';
  let a = DB.contents.filter((c) => (K === 'all' || (K === 'live' ? isLive(c) : K === 'clip' ? isClip(c) && !isLive(c) : !isClip(c) && !isLive(c))) && (!f.proj || camp(c.cd)?.proj === f.proj) && (!f.cd || c.cd === f.cd) && (!f.ch || c.ch === f.ch) && (!f.type || c.type === f.type) && (f.st === undefined || f.st === '' || String(c.st) === f.st) && (!f.owner || c.owner === f.owner) && (!f.prod || (c.prods || camp(c.cd)?.prods || []).includes(f.prod)) && (!f.date || c.date === f.date) && (!f.q || `${c.id} ${c.title} ${c.body || ''}`.toLowerCase().includes(f.q.toLowerCase())));
  if (UI.sortK) a = [...a].sort((x, y) => String(x[UI.sortK] ?? '').localeCompare(String(y[UI.sortK] ?? ''), 'vi', { numeric: true }) * UI.sortD);
  return a;
}
function vBaiclip() {
  const f = UI.f.bc || {}; const arr = filteredContents();
  const sel = (k, opts, ph) => `<select data-f="bc.${k}"><option value="">${ph}</option>${opts.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(f[k] ?? '') === String(v) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  const filt = `<div class="filters"><input type="search" placeholder="Tìm tiêu đề, mã" data-f="bc.q" value="${esc(f.q || '')}">
    ${sel('proj', DB.projs.filter((p) => DB.camps.some((c) => c.proj === p.id)).map((p) => [p.id, p.id]), 'Dự án')}${sel('cd', DB.camps.map((c) => [c.id, c.id]), 'Chiến dịch')}${sel('prod', DB.prods.map((p) => [p.id, p.name]), 'Sản phẩm')}
    ${sel('ch', CHS, 'Kênh')}${sel('type', TYPES, 'Loại')}${sel('st', WF.map((w, i) => [String(i), `${i + 1}. ${w}`]), 'Trạng thái')}${sel('owner', [...new Set(DB.contents.map((c) => c.owner).filter(Boolean))], 'Phụ trách')}
    <input type="date" data-f="bc.date" value="${esc(f.date || '')}" aria-label="Ngày đăng"><button class="btn sm gh" data-clearf="bc">Bỏ lọc</button></div>`;
  const bulk = `<div class="row" style="margin-bottom:10px"><span class="sm mute">${UI.sel.length} đang chọn</span><button class="btn sm" data-bulk="ok"${UI.sel.length ? '' : ' disabled'}>Duyệt hàng loạt</button><button class="btn sm no" data-bulk="no"${UI.sel.length ? '' : ' disabled'}>Yêu cầu sửa</button><span class="sm mute">Chỉ áp cho mục đang ở bước chờ duyệt (3, 6, 9).</span></div>`;
  const sortTh = (k, l) => `<th class="sort" data-sort="${k}">${l}${UI.sortK === k ? (UI.sortD > 0 ? ' ↑' : ' ↓') : ''}</th>`;
  const table = !arr.length ? '<div class="empty"><b>Không có nội dung khớp bộ lọc</b>Bấm “Bỏ lọc”.</div>' : `<div class="tw"><table class="stack"><thead><tr><th><input type="checkbox" data-selall aria-label="Chọn hết"></th>${sortTh('title', 'Nội dung')}${sortTh('cd', 'Chiến dịch')}${sortTh('type', 'Loại')}${sortTh('ch', 'Kênh')}${sortTh('date', 'Ngày đăng')}${sortTh('owner', 'Phụ trách')}${sortTh('st', 'Trạng thái')}<th></th></tr></thead><tbody>
    ${arr.map((c) => `<tr class="click" data-ct="${esc(c.id)}"><td><input type="checkbox" data-sel="${esc(c.id)}"${UI.sel.includes(c.id) ? ' checked' : ''} aria-label="Chọn"></td><td><b>${ctitle(c)}</b><div class="sm mute">${esc(c.id)} ${S(c.src)}</div></td><td class="sm">${esc(c.cd)}</td><td class="sm">${esc(c.type)}</td><td>${chT(c.ch)}</td><td class="sm">${c.date ? `${vd(c.date)} ${esc(c.time || '')}` : c.due ? `<span class="mute">hạn ${vd(c.due)}</span>` : '—'}</td><td class="sm">${esc(c.owner || '—')}</td><td>${stTag(c.st)}</td><td>${NEXT[c.st] !== undefined ? `<button class="btn sm ${isAppr(c.st) ? '' : 'gh'}" data-next="${esc(c.id)}">${esc(NEXTL[c.st])}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  const kan = `<div class="kb">${WF.map((w, i) => { const cs = arr.filter((c) => c.st === i); return `<div class="kc" data-col="${i}"><h4 class="${isAppr(i) ? 'ap' : ''}"><span>${i + 1}. ${esc(w)}</span><span>${cs.length}</span></h4>${cs.map((c) => `<div class="kcard ch-${esc(c.ch)}" draggable="true" data-ct="${esc(c.id)}" data-drag="${esc(c.id)}">${chT(c.ch)} <span class="sm mute">${esc(c.type)}</span><b>${ctitle(c)}</b><span class="sm mute">${esc(c.cd)} · ${esc(c.owner || '—')}${c.date ? ' · ' + vd(c.date) : ''}</span></div>`).join('')}</div>`; }).join('')}</div><p class="sm mute">Kéo thẻ sang cột khác để đổi trạng thái. Cột đỏ là bước chị duyệt.</p>`;
  const K = UI.bcKind || 'all'; const cnt = (k) => DB.contents.filter((c) => k === 'live' ? isLive(c) : k === 'clip' ? isClip(c) && !isLive(c) : !isClip(c) && !isLive(c)).length;
  const kinds = `<div class="gtabs" style="margin-bottom:12px">${[['all', 'Tất cả', DB.contents.length], ['bai', 'Bài', cnt('bai')], ['clip', 'Clip', cnt('clip')], ['live', 'Livestream', cnt('live')]].map(([k, l, n]) => `<button data-bck="${k}" class="${K === k ? 'on' : ''}">${l} <small>${n}</small></button>`).join('')}</div>`;
  return sec('bc', 'Bài & Clip', `${kinds}${filt}${UI.bcView === 'bang' ? bulk + table : kan}`,
    `<div class="seg"><button data-bcv="bang" class="${UI.bcView === 'bang' ? 'on' : ''}">Bảng</button><button data-bcv="kanban" class="${UI.bcView === 'kanban' ? 'on' : ''}">Kanban</button></div><button class="btn" data-newct="|Bài Facebook">+ Thêm nội dung</button>`, `${arr.length} nội dung`);
}
const CONTENT_KEYS = ['title', 'hook', 'cap', 'body', 'cta', 'story', 'osd', 'idea', 'img', 'final'];
function nextStep(id) {
  const c = DB.contents.find((x) => x.id === id); if (!c || NEXT[c.st] === undefined) return;
  if (c.st === 9 && !c.date) { toast('Chưa có ngày đăng: mở nội dung và chọn ngày, giờ trước khi lên lịch.', 'err'); return openContent(id); }
  const was = c.st; c.st = NEXT[c.st]; save();
  toast(`${c.id}: ${WF[was]} → ${WF[c.st]}`, 'ok');
}

/* ================= KÊNH & LỊCH ================= */
const curWeek = () => UI.week ? pd(UI.week) : monday(TODAY);
function calItems(from, to, cd) {
  return DB.contents.filter((c) => c.date && c.date >= ymd(from) && c.date <= ymd(to) && (!cd || c.cd === cd) && (UI.calCh === 'all' || c.ch === UI.calCh));
}
const chip = (c, compact) => `<button class="chip ch-${esc(c.ch)}${c.dsrc === 'demo' ? ' dd' : ''}${c.st < 9 && c.date <= ymd(addD(TODAY, 3)) && c.date >= TD ? ' warn' : ''}" draggable="true" data-drag="${esc(c.id)}" data-ct="${esc(c.id)}" title="${esc(c.title || c.body || '')}"><span class="t"><b>${esc(c.time || '')} ${esc(compact ? c.ch.replace('Livestream', 'Live').replace('Facebook', 'FB').replace('Website', 'SEO') : c.ch)}</b> ${esc(short(c.title || c.body || 'Chưa có tiêu đề', 34))}</span>${compact ? '' : `<span class="m">${esc(c.type)} · ${esc(WF[c.st])} · ${esc(c.owner || '—')}</span>`}</button>`;
function ghosts(day, cd) {
  if (cd) return '';
  const dw = day.getDay(); const ds = ymd(day);
  return DB.sched.filter((s) => s.days.includes(dw) && (UI.calCh === 'all' || s.ch === UI.calCh)).filter((s) => !DB.contents.some((c) => c.date === ds && c.ch === s.ch)).map((s) => `<span class="chip ghost ch-${esc(s.ch)}"><span class="t">${esc(s.time)} ${esc(s.ch)} · trống</span></span>`).join('');
}
function weekMatrix(mon, by, cd, compact) {
  const days = [...Array(7)].map((_, i) => addD(mon, i)); const items = calItems(days[0], days[6], cd);
  const rows = by === 'camp' ? [...new Set(items.map((c) => c.cd))].map((k) => [k, cname(k)]) : (UI.calCh === 'all' ? CHS : [UI.calCh]).map((k) => [k, k]);
  if (!rows.length) return '<div class="empty"><b>Tuần này chưa có nội dung lên lịch</b></div>';
  return `<div class="scroll"><div class="cal" style="grid-template-columns:minmax(120px,1.1fr) repeat(7,minmax(${compact ? 84 : 110}px,1fr));min-width:${compact ? 720 : 900}px"><div class="ch_"></div>${days.map((d) => `<div class="ch_${ymd(d) === TD ? ' today' : ''}">${DOW[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</div>`).join('')}
    ${rows.map(([k, l]) => `<div class="rl">${by === 'camp' ? `<a href="#cd-${esc(k)}">${esc(short(l, 28))}</a>` : chT(k)}</div>${days.map((d) => { const ds = ymd(d); const its = items.filter((c) => c.date === ds && (by === 'camp' ? c.cd === k : c.ch === k)); return `<div class="cell${ds === TD ? ' today' : ''}" data-drop="${ds}" data-dropch="${by === 'camp' ? '' : esc(k)}">${its.map((c) => chip(c, true)).join('')}${!compact && by !== 'camp' && !cd ? DB.sched.filter((s) => s.ch === k && s.days.includes(d.getDay()) && !its.length).map((s) => `<span class="chip ghost ch-${esc(s.ch)}"><span class="t">${esc(s.time)} trống</span></span>`).join('') : ''}${compact ? '' : `<button class="add" data-addat="${ds}|${by === 'camp' ? '' : esc(k)}|${cd || (by === 'camp' ? esc(k) : '')}" aria-label="Thêm bài">+</button>`}</div>`; }).join('')}`).join('')}</div></div>`;
}
function weekGrid(mon) {
  const days = [...Array(7)].map((_, i) => addD(mon, i)); const items = calItems(days[0], days[6]);
  return `<div class="cal wk" style="grid-template-columns:repeat(7,minmax(0,1fr))">${days.map((d) => `<div class="ch_${ymd(d) === TD ? ' today' : ''}">${DOW[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</div>`).join('')}
    ${days.map((d) => { const ds = ymd(d); return `<div class="cell${ds === TD ? ' today' : ''}" data-drop="${ds}" style="min-height:220px"><span class="dn" style="display:none">${DOW[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</span>${items.filter((c) => c.date === ds).sort((a, b) => (a.time || '').localeCompare(b.time || '')).map((c) => chip(c)).join('')}${ghosts(d)}<button class="add" data-addat="${ds}||" aria-label="Thêm bài">+</button></div>`; }).join('')}</div>`;
}
function monthGrid(mon) {
  const base = curWeek(); const first = new Date(base.getFullYear(), base.getMonth(), 1); const start = monday(first);
  const days = [...Array(42)].map((_, i) => addD(start, i)); const items = calItems(days[0], days[41]);
  return `<h3>Tháng ${base.getMonth() + 1}/${base.getFullYear()}</h3><div class="scroll"><div class="cal" style="grid-template-columns:repeat(7,minmax(96px,1fr));min-width:700px">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<div class="ch_">${DOW[i]}</div>`).join('')}
    ${days.map((d) => { const ds = ymd(d); const its = items.filter((c) => c.date === ds); return `<div class="cell${d.getMonth() !== base.getMonth() ? ' out' : ''}${ds === TD ? ' today' : ''}" data-drop="${ds}"><span class="dn">${d.getDate()}</span>${its.slice(0, 3).map((c) => chip(c, true)).join('')}${its.length > 3 ? `<button class="lnk sm" data-day="${ds}">+${its.length - 3} nữa</button>` : ''}<button class="add" data-addat="${ds}||" aria-label="Thêm bài">+</button></div>`; }).join('')}</div></div>`;
}
function dayView() {
  const ds = UI.day || TD; const its = calItems(pd(ds), pd(ds)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  return `<div class="row" style="margin-bottom:10px"><input type="date" value="${esc(ds)}" data-setday style="border:1px solid var(--line);border-radius:10px;padding:7px 10px;font-size:16px;background:var(--card)"><button class="btn sm gh" data-addat="${ds}||">+ Thêm bài ngày này</button></div>
  ${its.length ? `<div class="tw"><table class="stack"><thead><tr><th>Giờ</th><th>Kênh</th><th>Nội dung</th><th>Loại</th><th>Trạng thái</th><th>Phụ trách</th></tr></thead><tbody>${its.map((c) => `<tr class="click" data-ct="${esc(c.id)}"><td><b>${esc(c.time || '—')}</b></td><td>${chT(c.ch)}</td><td><b>${ctitle(c)}</b><div class="sm mute">${esc(c.cd)}</div></td><td class="sm">${esc(c.type)}</td><td>${stTag(c.st)}</td><td class="sm">${esc(c.owner || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><b>Ngày này chưa có bài</b></div>'}`;
}
function vLich() {
  const mon = curWeek(); const v = UI.cal;
  const head = `<div class="row" style="margin-bottom:12px;justify-content:space-between"><div class="seg">${[['thang', 'Tháng'], ['tuan', 'Tuần'], ['ngay', 'Ngày'], ['camp', 'Theo chiến dịch'], ['kenh', 'Theo kênh']].map(([k, l]) => `<button data-calv="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${v !== 'ngay' ? `<div class="row"><button class="btn sm gh" data-wk="${v === 'thang' ? -4 : -1}" aria-label="Trước">‹</button><b class="sm">${v === 'thang' ? `Tháng ${mon.getMonth() + 1}/${mon.getFullYear()}` : `${vd(ymd(mon))} – ${vdy(ymd(addD(mon, 6)))}`}</b><button class="btn sm gh" data-wk="${v === 'thang' ? 4 : 1}" aria-label="Sau">›</button><button class="btn sm gh" data-wk="0">Hôm nay</button></div>` : ''}</div>
    <div class="fchips" style="margin-bottom:12px"><button data-calch="all" class="all ${UI.calCh === 'all' ? 'on' : ''}">Tất cả</button>${CHS.map((c) => `<button data-calch="${c}" class="ch-${c} ${UI.calCh === c ? 'on' : ''}">${c}</button>`).join('')}</div>`;
  const body = v === 'thang' ? monthGrid(mon) : v === 'ngay' ? dayView() : v === 'camp' ? weekMatrix(mon, 'camp') : v === 'kenh' ? weekMatrix(mon, 'ch') : weekGrid(mon);
  const wkItems = calItems(mon, addD(mon, 6));
  const need = DB.sched.map((s) => { const slots = s.days.length * s.n; const have = wkItems.filter((c) => c.ch === s.ch).length; return [s.ch, slots, have]; }).filter((r) => r[1] || r[2]);
  return sec('lich', 'Lịch Marketing', `${head}${body}<p class="sm mute" style="margin:10px 0 0">Kéo thả bài sang ngày khác để đổi ngày. Ô viền nét đứt là ngày demo; ô viền đỏ là bài sắp đăng mà chưa duyệt; ô “trống” là giờ đăng theo cấu hình kênh mà chưa có bài.</p>`, `<button class="btn" data-addat="${TD}||">+ Thêm bài</button>`, `${S('demo')} ngày đăng · ${S('that')} live từ Task OS`)
  + `<div class="g2">${sec('lich-need', 'Nội dung còn thiếu tuần này', `<div class="tw"><table><thead><tr><th>Kênh</th><th>Cần theo lịch</th><th>Đã có</th><th></th></tr></thead><tbody>${need.map(([ch, a, b]) => `<tr><td>${chT(ch)}</td><td>${a}</td><td>${b}</td><td>${b < a ? `<span class="tag r">thiếu ${a - b}</span>` : '<span class="tag g">đủ</span>'}</td></tr>`).join('')}</tbody></table></div>`)
    + sec('lich-cfg', 'Cài đặt lịch đăng tự động', `<div class="tw"><table><thead><tr><th>Kênh</th><th>Ngày đăng</th><th>Giờ</th><th>Bài/ngày</th></tr></thead><tbody>${DB.sched.map((s, i) => `<tr><td>${chT(s.ch)}</td><td><div class="row" style="gap:3px">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="tag ${s.days.includes(d) ? 'k' : ''}" style="cursor:pointer"><input type="checkbox" data-sd="${i}|${d}" ${s.days.includes(d) ? 'checked' : ''} style="display:none">${DOW[d]}</label>`).join('')}</div></td><td><input type="time" value="${esc(s.time)}" data-stime="${i}" style="border:1px solid var(--line);border-radius:8px;padding:4px 6px;background:var(--card)"></td><td><input type="number" min="0" max="5" value="${s.n}" data-sn="${i}" style="width:56px;border:1px solid var(--line);border-radius:8px;padding:4px 6px;background:var(--card)"></td></tr>`).join('')}</tbody></table></div><p class="sm mute" style="margin:8px 0 0">AI đọc bảng này để chia bài, tránh trùng giờ. Lưu ngay khi chị đổi. Hiện là cấu hình mẫu theo yêu cầu.</p>`, '', S('demo'))}</div>`;
}

/* ================= KHO TƯ LIỆU ================= */
function vKho() {
  const by = UI.khoBy || 'cd';
  const driveUrl = (d) => /^https?:/.test(d) ? d : 'https://drive.google.com/drive/folders/' + d;
  const folder = (title, sub, assets, cs, key) => {
    const withDrive = cs.filter((c) => c.drive);
    return `<div class="fold"><div class="fh"><div><b>${esc(title)}</b><small>${esc(sub)}</small></div>
      <div class="row">${withDrive.length ? withDrive.map((c) => `<a class="btn sm gh" href="${esc(driveUrl(c.drive))}" target="_blank" rel="noopener">Mở kho ${esc(cs.length > 1 ? c.id : '')}</a>`).join('') : cs.length === 1 ? `<button class="btn sm" data-mkdrive="${esc(cs[0].id)}">Tạo kho tư liệu</button>` : ''}</div></div>
      ${assets.length ? `<div class="files">${assets.map((a) => `<a class="file" href="${esc(a.url)}" target="_blank" rel="noopener"><span class="fi ${/Video/.test(a.kind) ? 'v' : ''}">${/Video/.test(a.kind) ? '▶' : '▦'}</span><span><b>${esc(a.name)}</b><small>${esc(a.id)} · ${esc(a.kind)} · quyền: ${esc(a.right)}</small></span></a>`).join('')}</div>` : '<p class="hint" style="margin:6px 0 0">Chưa có tư liệu gắn vào đây.</p>'}</div>`;
  };
  let groups = '';
  if (by === 'cd') groups = DB.camps.map((c) => folder(c.name, `${c.id}${c.drive ? '' : ' · chưa có thư mục Drive'}`, DB.assets.filter((a) => a.cd === c.id), [c])).join('');
  if (by === 'da') groups = DB.projs.filter((p) => DB.camps.some((c) => c.proj === p.id)).map((p) => { const cs = DB.camps.filter((c) => c.proj === p.id); return folder(p.name, `${p.id} · ${cs.length} chiến dịch: ${cs.map((c) => c.id).join(', ')}`, DB.assets.filter((a) => cs.some((c) => c.id === a.cd)), cs); }).join('');
  if (by === 'sp') groups = DB.prods.map((p) => { const as = DB.assets.filter((a) => a.prod === p.id); const cs = DB.camps.filter((c) => (c.prods || []).includes(p.id)); return as.length || cs.length ? folder(p.name, `${p.id} · dùng trong ${cs.map((c) => c.id).join(', ') || 'chưa chiến dịch nào'}`, as, []) : ''; }).join('');
  const loose = DB.assets.filter((a) => !a.cd);
  return sec('kho', 'Kho tư liệu', `<div class="row" style="margin-bottom:14px"><div class="seg">${[['cd', 'Theo chiến dịch'], ['da', 'Theo dự án'], ['sp', 'Theo sản phẩm']].map(([k, l]) => `<button data-khoby="${k}" class="${by === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <a class="lnk sm" href="https://drive.google.com/drive/folders/1stB3ykJxLh0A2q1ItuxFRVeLy1RTxx3y" target="_blank" rel="noopener">Thư mục Marketing trên Drive ↗</a></div>
    <div class="folds">${groups}</div>
    ${by === 'cd' && loose.length ? `<h3 style="margin-top:18px">Tư liệu dùng chung</h3><div class="files">${loose.map((a) => `<a class="file" href="${esc(a.url)}" target="_blank" rel="noopener"><span class="fi ${/Video/.test(a.kind) ? 'v' : ''}">${/Video/.test(a.kind) ? '▶' : '▦'}</span><span><b>${esc(a.name)}</b><small>${esc(a.id)} · ${esc(a.prog)}</small></span></a>`).join('')}</div>` : ''}
    <p class="hint" style="margin-top:14px">Tạo kho = tạo 1 thư mục cho chiến dịch với 9 thư mục con (Ảnh gốc, Video gốc, Ảnh đã chọn, Ảnh AI, Kịch bản, Video đang dựng, Thành phẩm, Thiết kế, Tham khảo). Đã có thư mục cùng tên thì dùng lại. Dự án và sản phẩm gom tư liệu từ các chiến dịch của nó, không tạo thư mục trùng.</p>`,
    `<button class="btn sm" data-newasset>+ Tư liệu</button>`)
  + sec('kho-cq', 'Cảnh quay và ảnh còn cần', sceneTable(DB.scenes));
}

/* ================= BÀI MẪU ================= */
const MET = [['reach', 'Reach'], ['imp', 'Impressions'], ['views', 'Views'], ['watch', 'Watch time (giây)'], ['ret', 'Retention %'], ['eng', 'Engagement'], ['shares', 'Shares'], ['saves', 'Saves'], ['clicks', 'Clicks'], ['ctr', 'CTR %'], ['inbox', 'Inbox'], ['leads', 'Leads'], ['book', 'Booking'], ['rev', 'Revenue'], ['cr', 'Conversion %'], ['cpb', 'Cost / booking'], ['roas', 'ROAS']];
const libCalc = (b) => { const m = b.m || {}; return Object.assign({}, m, { ctr: m.imp ? +(m.clicks / m.imp * 100).toFixed(2) : '', cr: m.clicks ? +(m.book / m.clicks * 100).toFixed(1) : '', cpb: m.cost && m.book ? Math.round(m.cost / m.book) : '', roas: m.cost ? +(m.rev / m.cost).toFixed(1) : '' }); };
const LGRP = ['Bài viết', 'Đăng nhóm', 'Quảng cáo', 'Livestream', 'Clip & Short', 'Nội dung Sales'];
function vBaimau() {
  const g = UI.libGrp || 'all';
  let arr = DB.lib.filter((b) => (g === 'all' || b.grp === g) && (UI.libPaid === 'all' || (UI.libPaid === 'paid') === !!b.paid));
  arr = [...arr].sort((a, b) => (Number(libCalc(b)[UI.libSort]) || 0) - (Number(libCalc(a)[UI.libSort]) || 0));
  return sec('lib', 'Bài mẫu', `<div class="gtabs">${[['all', 'Tất cả'], ...LGRP.map((x) => [x, x])].map(([k, l]) => `<button data-lgrp="${esc(k)}" class="${g === k ? 'on' : ''}">${esc(l)} <small>${k === 'all' ? DB.lib.length : DB.lib.filter((b) => b.grp === k).length}</small></button>`).join('')}</div>
    <div class="row" style="margin:12px 0 16px"><label class="sm mute" style="display:flex;gap:6px;align-items:center">Xếp theo <select data-libsort class="sel">${MET.map(([k, l]) => `<option value="${k}"${UI.libSort === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="seg">${[['all', 'Tất cả'], ['org', 'Organic'], ['paid', 'Chạy Ads']].map(([k, l]) => `<button data-paid="${k}" class="${UI.libPaid === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    ${arr.length ? `<div class="librows">${arr.map((b) => { const m = libCalc(b); return `<div class="lr" data-lib="${b.id}" tabindex="0"><span class="sw" style="background:${b.c}"></span><span class="lt"><b>${esc(b.title)}</b><small>${esc(b.kind)} · ${esc(b.ch)} · ${b.paid ? 'Ads' : 'Organic'} · ${esc(b.cd)}</small></span>
      <span class="lm"><b>${fmt(m.book)}</b><small>booking</small></span><span class="lm"><b>${m.cr === '' ? '—' : m.cr + '%'}</b><small>chuyển đổi</small></span><span class="lm"><b>${m.rev ? (m.rev / 1e6).toFixed(1) + 'tr' : '—'}</b><small>doanh thu</small></span><span class="chev">›</span></div>`; }).join('')}</div>` : '<div class="empty">Chưa có bài mẫu loại này.</div>'}
    <p class="hint" style="margin-top:12px">Bài mẫu đang là demo vì Marketing OS chưa có tab Bài mẫu ${S('demo')}. Xếp mặc định theo booking, không theo lượt xem. AI phân tích và AI viết bài mới chạy thật bằng Claude trong bản thử.</p>`,
    `<button class="btn sm" data-newlib>+ Thêm bài mẫu</button>`);
}
function openLib(id) {
  const b = DB.lib.find((x) => x.id === id); if (!b) return; const m = libCalc(b);
  const show = MET.filter(([k]) => m[k] !== undefined && m[k] !== '' && m[k] !== 0);
  drawer(`${esc(b.title)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(b.grp)} · ${esc(b.kind)} · ${b.paid ? 'Chạy Ads' : 'Organic'} ${S('demo')}</div>`,
    `<div class="kv2"><span>Hook</span><span>${esc(b.hook || '—')}</span><span>CTA</span><span>${esc(b.cta)}</span><span>Cấu trúc</span><span>${esc(b.struct)}</span><span>Đối tượng</span><span>${esc(b.aud)}</span><span>Kênh</span><span>${esc(b.ch)} · ${esc(b.cd)}</span></div>
    <h3>Nội dung</h3><div class="quote">${esc(b.body || '—').replace(/\n/g, '<br>')}</div>
    <h3>Chỉ số</h3><div class="stats">${show.map(([k, l]) => `<div><b>${k === 'rev' || k === 'cpb' ? money(m[k]) : fmt(m[k])}</b><span>${l}</span></div>`).join('')}</div>
    <h3>Vì sao hiệu quả</h3><p>${esc(b.why)}</p><h3>Bài học</h3><p>${esc(b.lesson)}</p>
    <div id="aiOut"></div>`,
    `<button class="btn" data-uselib="${b.id}">Dùng mẫu này</button><button class="btn ai" data-aian="${b.id}">AI phân tích</button><button class="btn ai" data-aiwrite="${b.id}">AI viết bài mới</button>${b.grp !== 'Đăng nhóm' ? `<button class="btn ai" data-aigroup="${b.id}">AI viết bài đăng nhóm</button>` : ''}`);
}

/* ================= QUẢNG CÁO ================= */
function vQuangcao() {
  const a = DB.ads; const appr = a.filter((x) => x.st >= 4).reduce((s, x) => s + Number(x.total || 0), 0);
  return sec('qc', 'Quảng cáo', `<div class="stats"><div><b>${money(appr)}</b><span>Ngân sách đã duyệt</span></div><div><b>0đ</b><span>Đã chi</span></div><div><b>—</b><span>Khách hỏi</span></div><div><b>—</b><span>Booking</span></div><div><b>—</b><span>Chi phí / booking</span></div></div>
    <p class="hint" style="margin:12px 0 16px">Chưa nối Meta / TikTok Ads nên chưa có số. Chỉ chạy thật khi đã nối, đủ quyền và chị duyệt đủ ngân sách, nội dung, thời gian, đối tượng. AI không tự tăng ngân sách.</p>
    ${adsTable(a)}`, `<button class="btn" data-newad="">+ Đề xuất quảng cáo</button>`);
}
function adForm(a) {
  const tpl = DB.lib.filter((b) => b.grp === 'Quảng cáo');
  const cts = DB.contents.filter((c) => !a.cd || c.cd === a.cd);
  const sel = (k, opts) => `<select data-k="${k}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(a[k] ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const inp = (k, l, type = 'text', ph = '') => `<label>${l}<input data-k="${k}" type="${type}" value="${esc(a[k] ?? '')}" placeholder="${esc(ph)}"></label>`;
  const utm = `utm_source=${(a.ch || '').toLowerCase()}&utm_medium=paid&utm_campaign=${a.cd || 'chua-chon'}&utm_content=${a.ct || a.id}`;
  return `<div class="steps">${AWF.map((w, i) => `<span class="${i === a.st ? 'on' : i < a.st ? 'dn' : ''}">${i + 1}. ${esc(w)}</span>`).join('')}</div>
  <h3>1. Mẫu và bài</h3><div class="fld"><label class="w">Áp mẫu quảng cáo${sel('tpl', [['', '— Không dùng mẫu —'], ...tpl.map((b) => [b.id, `${b.id} · ${b.title}`])])}</label>
  <label>Chiến dịch${sel('cd', optCamps())}</label><label>Bài / clip chạy${sel('ct', [['', '— Chọn bài —'], ...cts.map((c) => [c.id, `${c.id} · ${short(c.title || c.body, 34)}${c.st >= 9 ? '' : ' (chưa duyệt)'}`])])}</label></div>
  <h3>2. Yêu cầu</h3><div class="fld">${inp('obj', 'Mục tiêu', 'text', 'Tin nhắn, booking, đơn giỏ hàng…')}<label>Kênh${sel('ch', ['Facebook', 'TikTok', 'YouTube', 'Google'].map((x) => [x, x]))}</label>${inp('aud', 'Đối tượng')}${inp('geo', 'Khu vực')}${inp('age', 'Độ tuổi')}${inp('cta', 'CTA')}${inp('day', 'Ngân sách / ngày (đ)', 'number')}${inp('total', 'Tổng ngân sách, trần chi (đ)', 'number')}${inp('from', 'Bắt đầu', 'date')}${inp('to', 'Kết thúc', 'date')}</div>
  <h3>3. Người và trang đích</h3><div class="fld"><label>Phụ trách${sel('owner', PEOPLE.map((x) => [x, x || '— Chọn —']))}</label>${inp('lp', 'Landing page', 'url', 'https://vuoncuangoai.com/…')}</div>
  <h3>4. Đo lường</h3><div class="fld">${inp('kpiLead', 'Mục tiêu khách hỏi', 'number')}${inp('kpiBook', 'Mục tiêu booking', 'number')}${inp('kpiCpb', 'Chi phí / booking tối đa (đ)', 'number')}<label>Dừng khi<select data-k="stop">${['Chi phí / booking vượt trần 3 ngày liền', 'Không có khách hỏi sau 2 ngày', 'Chỉ dừng khi chị bấm'].map((x) => `<option${x === a.stop ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
  <p class="hint">Link theo dõi: <code>${esc(a.lp || 'landing page')}?${esc(utm)}</code><br>Đếm click và chi phí từ Ads Manager; khách hỏi và booking từ Sales OS theo mã này; doanh thu từ Finance OS. Đếm khách và đơn riêng để không tính trùng.</p>`;
}
function openAd(id) {
  const a = DB.ads.find((x) => x.id === id); if (!a) return;
  drawer(`${esc(a.obj || 'Đề xuất quảng cáo')}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(a.id)} · ${esc(AWF[a.st])} ${a.id.startsWith('QC-D') ? S('demo') : ''}</div>`, adForm(a),
    `<button class="btn" data-savead="${esc(id)}">Lưu</button><button class="btn ai" data-aiad="${esc(id)}">AI đề xuất cấu hình</button>${a.st < 3 ? `<button class="btn gh" data-adsend="${esc(id)}">Gửi chị duyệt</button>` : ''}${a.st === 3 ? `<button class="btn ok" data-adok="${esc(id)}">Duyệt ngân sách</button>` : ''}${a.st >= 4 ? `<button class="btn gh" data-ai="Chạy quảng cáo thật|cần nối API Ads">Kích hoạt</button>` : ''}`);
}

/* ================= BÁO CÁO: AI đang làm gì + phân tích hằng ngày ================= */
function snapshot() {
  const run = DB.camps.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status));
  return {
    ngay: vdy(TD),
    chien_dich: run.map((c) => { const n = counts(c.id); return { ma: c.id, ten: c.name, can_lam: { bai: n.postsPlan, clip: n.clipsPlan, live: n.livesPlan }, da_co: { bai: n.posts, clip: n.clips, live: n.lives }, da_duyet: n.done, cho_duyet: n.wait }; }),
    cho_duyet: DB.contents.filter((c) => isAppr(c.st)).map((c) => `${c.id} ${c.title || c.body || ''} (${WF[c.st]})`),
    viec_tre: DB.tasks.filter((t) => t.st !== 'Hoàn thành' && t.due && t.due < TD).map((t) => `${t.id} ${t.work} · ${t.who} · hạn ${vd(t.due)} · ${t.cd}`),
    lich_7_ngay: DB.contents.filter((c) => c.date && c.date >= TD && c.date <= ymd(addD(TODAY, 7))).map((c) => `${vd(c.date)} ${c.time || ''} ${c.ch} ${c.id} ${c.title || c.body || ''} [${WF[c.st]}]`),
    canh_bao: alerts(null).map((a) => a[1]),
    so_lieu_hieu_qua: 'Chưa có (Marketing Analytics trống, chưa nối Ads và Sales OS)',
  };
}
const MKT_OS = 'https://docs.google.com/spreadsheets/d/13LpPoNJDCXUig1JhU17ctvfCb4AMD5pr_xYN4IDLU1c/edit';
function weekKey(d) { return ymd(monday(d)); }
function reportText() {
  const today = (DB.daily || []).find((r) => r.date === TD); const cur = (DB.trends || []).find((x) => x.week === weekKey(TODAY));
  return `BÁO CÁO PHÒNG MARKETING · ${vdy(TD)}\n\n== Phân tích hôm nay ==\n${today ? today.text : '(chưa chạy)'}\n\n== Trend tuần ==\n${cur ? cur.text : '(chưa dò)'}\n\n== Dữ liệu ==\n${JSON.stringify(snapshot(), null, 1)}`;
}
function vLinkClaude() {
  return sec('bc-link', 'Báo cáo này đi đâu', `<ul class="plain"><li><b>Lưu vào Marketing OS, tab Báo cáo Marketing</b><small>Mỗi ngày một dòng: ngày, phân tích, chiến dịch, việc trễ. Báo cáo tổng của Trợ lý đọc tab này để gom vào báo cáo chung.</small></li>
    <li><b>Tự chạy mỗi sáng</b><small>Theo Lịch AI ở Cài đặt (Phân tích hằng ngày, 7:00). Muốn chạy ngay thì bấm Chạy lại.</small></li></ul>`, `<button class="btn sm gh" data-copyrep>Chép báo cáo</button>`);
}
function vBaocao() {
  const reps = DB.daily || []; const today = reps.find((r) => r.date === TD); const log = DB.aiLog || [];
  const run = DB.camps.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status));
  const auto = [['Tạo tiêu đề', 'Khi chiến dịch còn thiếu tiêu đề so với yêu cầu đầu ra'], ['Viết bài, kịch bản', 'Khi chị duyệt tiêu đề'], ['Tự xếp lịch', 'Khi chị duyệt thành phẩm'], ['Phân tích hằng ngày', 'Mỗi sáng 7:00']];
  return sec('bc-today', `Phân tích hôm nay · ${vdy(TD)}`, today ? `<div class="quote">${esc(today.text).replace(/\n/g, '<br>')}</div><p class="hint" style="margin-top:8px">AI chạy lúc ${esc(today.at)}. Đọc: tiến độ chiến dịch, việc chờ duyệt, việc trễ, lịch 7 ngày tới, cảnh báo. Chưa có số click, khách, booking vì chưa nối Ads và Sales OS.</p>`
      : `<div class="empty">Hôm nay AI chưa phân tích.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn ai" data-daily data-lbl="Phân tích hằng ngày">Chạy phân tích hôm nay</button></div></div>`,
      today ? `<button class="btn sm ai" data-daily data-lbl="Phân tích hằng ngày">Chạy lại</button>` : '')
  + `<div class="g2">${sec('bc-ai', 'AI đang làm gì', `${log.length ? `<ul class="plain">${log.slice(0, 12).map((j) => `<li><b>${esc(j.task)}</b><small>${esc(j.at)} · <span class="js ${j.st}">${esc(j.st)}</span>${j.ctx ? ' · ' + esc(j.ctx) : ''}</small>${j.out ? `<small class="mute">${esc(j.out)}</small>` : ''}</li>`).join('')}</ul>` : '<div class="empty">AI chưa chạy việc nào trong bản thử.</div>'}
      <h3 style="margin-top:16px">Việc AI sẽ tự làm khi nối</h3><ul class="plain">${auto.map(([a, b]) => `<li><b>${a}</b><small>${b} · chưa bật</small></li>`).join('')}</ul>`)}
    ${sec('bc-prog', 'Tiến độ so với yêu cầu', `<ul class="plain">${run.map((c) => { const n = counts(c.id); const p = n.postsPlan + n.clipsPlan + n.livesPlan; return `<li data-go="cd-${esc(c.id)}"><b>${esc(c.name)}</b><small>Bài ${n.posts}/${n.postsPlan || '—'} · Clip ${n.clips}/${n.clipsPlan || '—'} · Live ${n.lives}/${n.livesPlan || '—'} · ${n.wait} chờ duyệt</small>${p ? `<span class="bar" style="margin-top:6px"><i style="width:${Math.min(100, Math.round(n.done / p * 100))}%"></i></span>` : ''}</li>`; }).join('')}</ul>`)}</div>`
  + vLinkClaude()
  + (reps.filter((r) => r.date !== TD).length ? sec('bc-old', 'Các ngày trước', reps.filter((r) => r.date !== TD).slice(0, 7).map((r) => `<details class="more"><summary>${vdy(r.date)}</summary><div class="quote">${esc(r.text).replace(/\n/g, '<br>')}</div></details>`).join('')) : '');
}

/* ================= HỒ SƠ DỰ ÁN (dùng chung cho các chiến dịch của dự án) ================= */
const PB_F = [{ k: 'aud', l: 'Khách mục tiêu' }, { k: 'insight', l: 'Customer insight', t: 'area' }, { k: 'req', l: 'Yêu cầu nội dung', t: 'area' }, { k: 'msg', l: 'Thông điệp chính', t: 'area' }, { k: 'kw', l: 'Từ khoá' }, { k: 'cta', l: 'CTA' }];
function openProj(id) {
  const p = proj(id); const b = (DB.pb = DB.pb || {})[id] || (DB.pb[id] = { prods: [...new Set(DB.camps.filter((c) => c.proj === id).flatMap((c) => c.prods || []))] });
  const cs = DB.camps.filter((c) => c.proj === id);
  drawer(`${esc(p.name)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(p.id)} · ${esc(p.status)} · Strategy OS</div>`,
    `<div class="kv2"><span>Objective</span><span>${esc(p.obj)}</span><span>Goal</span><span>${esc(p.goal || '—')}</span><span>KPI</span><span>${esc(p.kpi)}</span><span>Thời gian</span><span>${p.start ? `${vdy(p.start)} – ${vdy(p.end)}` : '—'}</span><span>Ngân sách</span><span>${p.budget ? money(p.budget) : 'Chưa ghi trong Strategy OS'}</span><span>Chiến dịch</span><span>${cs.map((c) => `<a href="#cd-${esc(c.id)}">${esc(c.id)}</a>`).join(', ') || '—'}</span></div>
    <h3>Sản phẩm của dự án</h3>${prodRows(b.prods, 'proj:' + id)}
    <h3 style="margin-top:16px">Định hướng Marketing của dự án</h3><p class="hint">Chiến dịch mới của dự án sẽ lấy sẵn các ô này. Objective, Goal, KPI đọc từ Strategy OS.</p>${fieldsHTML(PB_F, b)}`,
    `<button class="btn" data-saveproj="${esc(id)}">Lưu</button><button class="btn ai" data-aiproj="${esc(id)}">AI điền</button><button class="btn gh" data-newcamp="${esc(id)}">+ Chiến dịch cho dự án</button>`);
}
function vProjList() {
  const ps = DB.projs.filter((p) => DB.camps.some((c) => c.proj === p.id) || /Marketing/.test(p.dept));
  return `<div class="clist">${ps.map((p) => { const cs = DB.camps.filter((c) => c.proj === p.id); const b = (DB.pb || {})[p.id]; return `<button class="cl" data-proj="${esc(p.id)}"><span class="dot st-${/Đã duyệt|Đang/.test(p.status) ? 'run' : 'draft'}"></span><span class="cn"><b>${esc(p.name)}</b><small>${esc(p.id)} · ${esc(p.goal || p.kpi)}</small></span><span class="cp"><small>${cs.length} chiến dịch${cs.length ? ': ' + cs.map((c) => c.id).join(', ') : ''}</small></span><span class="cw">${b && b.aud ? '' : '<small class="mute">chưa có định hướng</small>'}</span><span class="cs">${esc(p.status)}</span><span class="chev">›</span></button>`; }).join('')}</div>`;
}
/* ================= ƯU ĐÃI ================= */
const offerVal = (o) => /%/.test(o.kind) ? `Giảm ${o.val}%` : /đ/.test(o.kind) ? `Giảm ${money(o.val)}` : o.kind === 'Tặng suất' ? `Tặng ${o.val} suất` : o.kind;
const OFF_F = [{ k: 'id', l: 'Mã ưu đãi' }, { k: 'name', l: 'Tên ưu đãi' }, { k: 'cd', l: 'Thuộc chiến dịch', t: 'sel', o: () => [['', 'Mã chung (mọi chiến dịch)'], ...DB.camps.map((c) => [c.id, `${c.id} · ${short(c.name, 34)}`])] }, { k: 'lid', l: 'Gắn sản phẩm', t: 'sel', o: () => [['', '— Mọi sản phẩm —'], ...optProds()] },
  { k: 'kind', l: 'Loại giảm', t: 'sel', o: ['Giảm %', 'Giảm mỗi khách (đ)', 'Giảm tổng (đ)', 'Tặng suất', 'Quà'] }, { k: 'val', l: 'Mức' }, { k: 'who', l: 'Áp cho ai', t: 'sel', o: ['Tất cả', 'Đoàn trường', 'Đoàn khách', 'Khách lẻ', 'Khách quay lại'] }, { k: 'min', l: 'Từ bao nhiêu khách' },
  { k: 'from', l: 'Từ ngày', t: 'date' }, { k: 'to', l: 'Đến ngày', t: 'date' }, { k: 'stack', l: 'Cộng dồn với mã khác', t: 'sel', o: ['Không', 'Có'] }, { k: 'right', l: 'Quyền áp', t: 'sel', o: ['Sale tự áp', 'Cần chị duyệt'] },
  { k: 'st', l: 'Tình trạng', t: 'sel', o: ['Chưa duyệt', 'Đang chạy', 'Tạm dừng', 'Hết hạn'] }, { k: 'url', l: 'Link sản phẩm / trang đặt', t: 'url' }, { k: 'note', l: 'Ghi chú', t: 'area' }];
function vUudai() {
  const f = UI.udF || 'all';
  const arr = DB.offers.filter((o) => f === 'all' || (f === 'chung' ? !o.cd : !!o.cd));
  return sec('ud', 'Mã ưu đãi', `<div class="row" style="margin-bottom:14px"><div class="seg">${[['all', 'Tất cả'], ['chung', 'Mã chung'], ['cd', 'Theo chiến dịch']].map(([k, l]) => `<button data-udf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div><span class="hint" style="margin:0">Phòng Sale đọc thẳng tab Mã ưu đãi trong Marketing OS khi làm báo giá, nên sửa ở đây là Sale thấy.</span></div>
    <div class="tw"><table class="stack"><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Áp dụng</th><th>Thuộc</th><th>Thời gian</th><th>Quyền áp</th><th>Tình trạng</th></tr></thead><tbody>
    ${arr.map((o) => `<tr class="click" data-off="${esc(o.id)}"><td><b>${esc(o.id)}</b></td><td>${esc(o.name)}<small class="d">${esc(offerVal(o))}${o.stack === 'Có' ? ' · cộng dồn' : ''}</small></td><td class="sm">${esc(o.who)}${Number(o.min) ? ` · từ ${esc(o.min)} khách` : ''}${o.lid ? `<small class="d">${esc(prod(o.lid)?.name || o.lid)}</small>` : ''}</td>
    <td class="sm">${o.cd ? `<a href="#cd-${esc(o.cd)}">${esc(o.cd)}</a>` : '<span class="chung">Chung</span>'}</td><td class="sm">${o.from ? `${vd(o.from)} – ${vd(o.to)}` : 'Không hạn'}</td><td class="sm">${esc(o.right)}</td><td><span class="tag ${o.st === 'Đang chạy' ? 'g' : 'y'}">${esc(o.st)}</span></td></tr>`).join('') || '<tr><td colspan="7"><div class="empty">Không có mã.</div></td></tr>'}
    </tbody></table></div><p class="hint" style="margin-top:10px">5 mã lấy từ tab Mã ưu đãi. Cần thêm 3 cột vào tab: Thuộc chiến dịch, Gắn sản phẩm, Link. T12-TREXANH em tạm gắn CD-TREXANH vì cùng gói Tre Xanh.</p>`, `<button class="btn" data-newoff="">+ Mã ưu đãi</button>`)
  + sec('ud-plan', 'Kế hoạch ưu đãi 12/2026 – 03/2027', `<div class="tw"><table class="stack"><thead><tr><th>Tháng</th><th>Khách</th><th>Chương trình</th><th>Quyền lợi</th><th>Tình trạng</th></tr></thead><tbody>${DB.offerPlan.map((r) => `<tr>${r.map((x, i) => `<td class="${i > 2 ? 'sm' : ''}">${i === 2 ? `<b>${esc(x)}</b>` : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="hint" style="margin-top:10px">Bản nội bộ, chưa công bố. Chương trình nào chị duyệt thì tạo mã ở bảng trên.</p>`);
}
/* ================= CÀI ĐẶT ================= */
/* ================= TREND (đọc từ clip) ================= */
const READ_FW0 = [
  ['Hook 3 giây đầu', 'Câu nói, hình hay chữ đầu tiên. Vì sao người ta dừng lướt?'],
  ['Cấu trúc cảnh', 'Bao nhiêu cảnh, mỗi cảnh mấy giây, thứ tự kể chuyện.'],
  ['Nhịp và độ dài', 'Tổng thời lượng, chỗ cắt nhanh, chỗ dừng lâu.'],
  ['Âm thanh', 'Nhạc trend hay giọng nói thật, có sound đang lên không.'],
  ['Chữ trên màn hình', 'Tiêu đề, phụ đề, câu hỏi gợi bình luận.'],
  ['CTA', 'Kêu khách làm gì: bình luận, bấm link, đặt vé.'],
  ['Chỉ số', 'View, like, share, bình luận; tỉ lệ share / view; đăng mấy ngày.'],
  ['Vì sao lên', 'Cảm xúc chính (vui, thương, tò mò, hoài niệm), ai xem.'],
  ['Áp vào Vườn Của Ngoại', 'Làm lại thế nào với Ngoại, bé, vườn; gắn chiến dịch và sản phẩm nào.'],
];
const TC_F = [{ k: 'url', l: 'Link clip', w: 1 }, { k: 'plat', l: 'Nền tảng', t: 'sel', o: ['TikTok', 'Facebook Reels', 'YouTube Shorts', 'Instagram'] }, { k: 'acc', l: 'Kênh đăng' },
  { k: 'area', l: 'Khu vực / chủ đề' }, { k: 'date', l: 'Ngày đăng', t: 'date' }, { k: 'views', l: 'View', t: 'number' }, { k: 'likes', l: 'Like', t: 'number' }, { k: 'shares', l: 'Share', t: 'number' }, { k: 'cmts', l: 'Bình luận', t: 'number' },
  { k: 'desc', l: 'Mô tả clip (người xem ghi: cảnh, lời, nhạc, chữ)', t: 'area' }, { k: 'cd', l: 'Gắn chiến dịch', t: 'sel', o: () => [['', '— Chưa gắn —'], ...DB.camps.map((c) => [c.id, `${c.id} · ${short(c.name, 34)}`])] }];
function ensureTrend() {
  if (!DB.readFw) DB.readFw = READ_FW0.map((x) => x.slice());
  if (!DB.tclips) DB.tclips = [
    { id: 'TR-D01', url: '', plat: 'TikTok', acc: '(ví dụ)', area: 'Gia đình, cuối tuần', date: '', views: '', likes: '', shares: '', cmts: '', desc: 'Bé lần đầu cầm con cá, cười to; ông bà đứng sau cổ vũ. Nhạc vui. Chữ: "Lần đầu con bắt được cá".', cd: 'CD-MOCUA', st: 'Chưa đọc', ana: '', isDemo: 1 },
    { id: 'TR-D02', url: '', plat: 'Facebook Reels', acc: '(ví dụ)', area: 'Hoài niệm miền Tây', date: '', views: '', likes: '', shares: '', cmts: '', desc: 'Bà nấu cơm bếp củi, giọng kể chuyện ngày xưa, cảnh khói và nồi đất.', cd: '', st: 'Chưa đọc', ana: '', isDemo: 1 }];
  if (!DB.trends) DB.trends = [];
}
function vTrendTab() {
  ensureTrend(); const wk = weekKey(TODAY); const cur = DB.trends.find((x) => x.week === wk);
  const rows = DB.tclips;
  return sec('tr-clip', 'Clip cần đọc tuần này', `<p class="hint" style="margin:0 0 12px">Chị hoặc nhân viên dán link clip đang lên. AI đọc từng clip theo khung bên dưới, rồi gom lại thành trend tuần.</p>
    ${rows.length ? `<div class="tw"><table class="stack"><thead><tr><th>Clip</th><th>Nền tảng</th><th>Chỉ số</th><th>Gắn</th><th>Tình trạng</th></tr></thead><tbody>${rows.map((r) => `<tr class="click" data-tc="${esc(r.id)}"><td><b>${esc(short(r.desc || r.url || r.id, 70))}</b><div class="sm mute">${esc(r.id)} · ${esc(r.area || '')} ${r.isDemo ? S('demo') : ''}</div></td><td><span class="cht ch-${r.plat === 'TikTok' ? 'TikTok' : r.plat === 'YouTube Shorts' ? 'YouTube' : 'Facebook'}">${esc(r.plat)}</span></td>
      <td class="sm">${r.views ? `${fmt(+r.views)} view · ${fmt(+r.shares || 0)} share` : '<span class="mute">chưa ghi</span>'}</td><td class="sm">${esc(r.cd || '—')}</td><td><span class="tag ${r.st === 'Đã đọc' ? 'g' : 'y'}">${esc(r.st)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có clip nào.</div>'}`,
    `<button class="btn sm" data-newtc>+ Thêm clip</button>`)
  + `<div class="g2">${sec('tr-week', `Trend tuần · từ ${vd(wk)}`, (cur ? `<div class="quote">${esc(cur.text).replace(/\n/g, '<br>')}</div><p class="hint">AI gom lúc ${esc(cur.at)} từ ${cur.n || 0} clip đã đọc.</p>`
      : `<div class="empty">Tuần này chưa gom trend.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn ai" data-trend data-lbl="Gom trend tuần">Gom trend từ clip đã đọc</button></div></div>`)
      + (DB.trends.filter((x) => x.week !== wk).slice(0, 4).map((x) => `<details class="more"><summary>Tuần từ ${vd(x.week)}</summary><div class="quote">${esc(x.text).replace(/\n/g, '<br>')}</div></details>`).join('')),
      cur ? `<button class="btn sm ai" data-trend data-lbl="Gom trend tuần">Gom lại</button>` : '')}
    ${sec('tr-fw', 'AI đọc mỗi clip theo các ý này', `<ol class="fw">${DB.readFw.map(([a, b], i) => `<li><input data-fw="${i}|0" value="${esc(a)}" aria-label="Mục ${i + 1}"><textarea data-fw="${i}|1" rows="2" aria-label="Cách đọc mục ${i + 1}">${esc(b)}</textarea></li>`).join('')}</ol>
      <p class="hint">Đây là danh sách điều AI soi trong mỗi clip trend. Chị thêm hoặc sửa ý thì lần sau AI đọc theo.</p>`, `<button class="btn sm gh" data-fwadd>+ Mục</button>`)}</div>
    <p class="hint">Bản thử: Claude chưa xem được video, chỉ đọc link, chỉ số và phần mô tả người xem ghi. Bản thật: Phòng Marketing của Claude đọc file clip (skill phân tích clip), chạy theo Lịch AI ở Cài đặt, ghi vào Marketing OS tab Trend tuần.</p>`;
}
function openTC(id) {
  ensureTrend(); const r = DB.tclips.find((x) => x.id === id); if (!r) return;
  drawer(`${r.id} · Đọc clip`, `${r.url ? `<p><a href="${esc(r.url)}" target="_blank" rel="noopener">Mở clip ↗</a></p>` : ''}${fieldsHTML(TC_F, r)}
    <h3>AI đọc</h3>${r.ana ? `<div class="quote">${esc(r.ana).replace(/\n/g, '<br>')}</div>` : '<p class="hint">Chưa đọc.</p>'}`,
    `<button class="btn" data-savetc="${esc(r.id)}">Lưu</button><button class="btn ai" data-aitc="${esc(r.id)}" data-lbl="Đọc clip trend">AI đọc clip</button>`);
}

/* ================= LỊCH AI (Cài đặt) ================= */
const AIJOB0 = [
  { on: true, job: 'Đọc clip trend', area: 'Bình Dương, TP.HCM · gia đình có con nhỏ, trường mầm non', src: 'TikTok, Facebook Reels', freq: 'Hằng tuần', day: 'Thứ Hai', time: '08:00', out: 'Marketing OS · Trend tuần' },
  { on: true, job: 'Phân tích hằng ngày', area: 'Mọi chiến dịch đang chạy', src: 'Marketing OS, Task OS', freq: 'Hằng ngày', day: 'Mọi ngày', time: '07:00', out: 'Marketing OS · Báo cáo Marketing' },
  { on: true, job: 'Tạo tiêu đề còn thiếu', area: 'Chiến dịch thiếu so với yêu cầu đầu ra', src: 'Chiến dịch, Kế hoạch, Bài mẫu', freq: 'Hằng ngày', day: 'Thứ Hai – Thứ Sáu', time: '09:00', out: 'Marketing OS · Nội dung (Chờ duyệt tiêu đề)' },
  { on: true, job: 'Kiểm lịch đăng 7 ngày', area: 'Mọi kênh', src: 'Lịch đăng, Kênh và công cụ', freq: 'Hằng ngày', day: 'Mọi ngày', time: '17:00', out: 'Marketing OS · Báo cáo Marketing' },
  { on: false, job: 'Xem đối thủ, khu vực', area: 'Khu vui chơi miệt vườn Bình Dương, Củ Chi', src: 'Fanpage, TikTok đối thủ', freq: 'Hằng tuần', day: 'Thứ Năm', time: '08:00', out: 'Marketing OS · Trend tuần' },
];
function aiJobs() { if (!DB.aiJobs) DB.aiJobs = AIJOB0.map((x) => ({ ...x })); return DB.aiJobs; }
function vAiJobs() {
  const J = aiJobs(); const inp = (i, k, w) => `<input data-aj="${i}|${k}" value="${esc(J[i][k])}" style="width:${w}">`;
  const sel = (i, k, o) => `<select data-aj="${i}|${k}">${o.map((x) => `<option${x === J[i][k] ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
  return sec('cfg-aijob', 'Lịch AI làm việc', `<div class="tw"><table class="stack aj"><thead><tr><th>Bật</th><th>Việc</th><th>Khu vực / phạm vi</th><th>Đọc từ</th><th>Tần suất</th><th>Ngày</th><th>Giờ</th><th>Ghi vào</th></tr></thead><tbody>${J.map((j, i) => `<tr>
    <td><input type="checkbox" data-aj="${i}|on"${j.on ? ' checked' : ''} aria-label="Bật ${esc(j.job)}"></td><td>${inp(i, 'job', '150px')}</td><td>${inp(i, 'area', '210px')}</td><td>${inp(i, 'src', '170px')}</td>
    <td>${sel(i, 'freq', ['Hằng ngày', 'Hằng tuần', 'Hằng tháng'])}</td><td>${inp(i, 'day', '120px')}</td><td><input type="time" data-aj="${i}|time" value="${esc(j.time)}"></td><td>${inp(i, 'out', '210px')}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Bản thật: bảng này nằm ở Marketing OS tab Cài đặt AI (đề xuất). Phòng Marketing của Claude mở tab này mỗi lần chạy để biết hôm nay làm việc gì, đọc ở đâu, ghi kết quả về tab nào. Bản thử chỉ lưu trên máy, chưa tự chạy theo giờ.</p>`,
    `<button class="btn sm gh" data-ajadd>+ Việc</button><button class="btn sm gh" data-copycfg>Chép cài đặt cho Claude</button>`);
}

/* ================= DỮ LIỆU ================= */
const DATA_ROOM = [
  ['Chiến dịch', 'Marketing OS · Chiến dịch', 'Có', 'Chị, Marketing', 'Mỗi lần chạy'],
  ['Nội dung, bài, clip', 'Marketing OS · Nội dung, Dựng video', 'Có', 'Content, Media, AI', 'Tạo tiêu đề, viết bài'],
  ['Cảnh quay, tư liệu', 'Marketing OS · Kho tư liệu, Cảnh quay & ảnh cần · Drive Marketing', 'Có', 'Media', 'Chọn ảnh, video'],
  ['Lịch đăng', 'Marketing OS · Lịch đăng', 'Có, đang trống', 'Marketing, AI', 'Kiểm lịch 7 ngày'],
  ['Kênh, giờ đăng', 'Marketing OS · Kênh và công cụ', 'Có', 'Chị', 'Xếp lịch'],
  ['Mã ưu đãi', 'Marketing OS · Mã ưu đãi (Phòng Sale đọc chung)', 'Có', 'Chị', 'Viết CTA'],
  ['Quảng cáo', 'Marketing OS · Quảng cáo', 'Có, đang trống', 'Ads', 'Đề xuất quảng cáo'],
  ['Số liệu hiệu quả', 'Marketing OS · Marketing Analytics', 'Có, đang trống', 'Tự động (chưa nối)', 'Phân tích hằng ngày'],
  ['Trend tuần', 'Marketing OS · Trend tuần', 'Đề xuất', 'AI', 'Gom trend, lên ý tưởng'],
  ['Báo cáo ngày', 'Marketing OS · Báo cáo Marketing', 'Đề xuất', 'AI', 'Báo cáo, so sánh ngày trước'],
  ['Lịch AI làm việc', 'Marketing OS · Cài đặt AI', 'Đề xuất', 'Chị', 'Đọc đầu tiên mỗi lần chạy'],
  ['Yêu cầu các phòng', 'Marketing OS · Yêu cầu các phòng (ẩn khỏi thanh tab)', 'Đề xuất', 'Chiến lược, Sản phẩm, Kế hoạch, Sale', 'Mỗi ngày, ưu tiên trước'],
  ['Bài mẫu', 'Marketing OS · Bài mẫu', 'Đề xuất', 'Marketing', 'Viết bài mới'],
  ['Kế hoạch, Hàng chờ AI, Nhật ký', 'Marketing OS · 3 tab mới', 'Đề xuất', 'AI', 'Theo dõi việc AI'],
  ['Dự án, ngân sách', 'Strategy OS · Dự án chiến lược', 'Có (chỉ đọc)', 'Phòng Chiến lược', 'Brief, ngân sách'],
  ['Việc', 'Task OS · Bảng việc', 'Có', 'Mọi phòng', 'Việc trễ, giao việc'],
  ['Sản phẩm, giá', 'Product OS', 'Có (chỉ đọc)', 'Phòng Sản phẩm', 'Gắn sản phẩm, giá'],
  ['Khách, booking', 'Customer & Sales OS', 'Có (chỉ đọc)', 'Phòng Sale', 'Đo booking theo nguồn'],
];
function vDulieu() {
  return sec('dl', 'Phòng dữ liệu', `<p class="hint" style="margin:0 0 12px">Mọi thứ Phòng Marketing dùng nằm ở đâu, ai ghi, AI đọc lúc nào. Dùng lại các OS đang có, không tạo bảng trùng.</p>
    <div class="tw"><table class="stack"><thead><tr><th>Dữ liệu</th><th>Ở đâu</th><th>Ai ghi</th><th>AI đọc khi</th><th>Tình trạng</th></tr></thead><tbody>${DATA_ROOM.map(([a, b, c, d, e]) => `<tr><td><b>${esc(a)}</b></td><td class="sm">${esc(b)}</td><td class="sm">${esc(d)}</td><td class="sm">${esc(e)}</td><td><span class="tag ${/^Có/.test(c) && !/trống/.test(c) ? 'g' : c === 'Đề xuất' ? 'y' : ''}">${esc(c)}</span></td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Tab "Đề xuất" chờ chị duyệt mới tạo. Mỗi dòng giữ mã ổn định (CD-, ND-, BD-, TL-, QC-, TR-), có cột cập nhật lúc và người sửa.</p>`,
    `<a class="btn sm gh" href="${MKT_OS}" target="_blank" rel="noopener">Mở Marketing OS ↗</a>`);
}

function vCaidat() {
  const ai = UI.ai || { 'Dò trend': 'Gemini', 'Tạo tiêu đề': 'ChatGPT', 'Viết bài': 'ChatGPT', 'Kịch bản clip': 'ChatGPT', 'Kiểm và chọn ảnh/video trong kho': 'Claude', 'Tạo ảnh': 'ChatGPT', 'Lên lịch tự động': 'Claude', 'Phân tích hiệu quả': 'Claude' };
  const AUTO = [['01', 'Tạo tiêu đề', 'Đọc Plan, Campaign, Project, Product, Insight, Calendar, Bài mẫu, Kho → tạo tiêu đề theo ngày, kênh; chuyển “Chờ duyệt tiêu đề”.'], ['02', 'Tạo nội dung', 'Chị duyệt tiêu đề → vào hàng chờ AI; chạy ngay hoặc theo lịch hằng ngày → “Chờ duyệt nội dung”.'], ['03', 'Sản xuất ảnh, video', 'Từ tư liệu đã duyệt: ảnh, prompt thiết kế, chọn cảnh, storyboard, thumbnail; chưa làm được thì tự tạo việc cho người.'], ['04', 'Tự lên lịch', 'Chị duyệt thành phẩm → đọc cấu hình kênh, tìm giờ trống, tạo lịch; chị sửa hoặc huỷ được.'], ['05', 'Tự đăng', 'Kiểm duyệt, đúng phiên bản, ảnh, CTA, quyền API; đăng, lưu Post ID, URL; chống đăng trùng; sửa sau duyệt thì dừng lịch.']];
  const MAP = [['Campaign', 'Chiến dịch', 'Có'], ['Content, Content Version', 'Nội dung (cột Phiên bản, Bản đã duyệt)', 'Có'], ['Video Production', 'Dựng video', 'Có'], ['Media Asset', 'Kho tư liệu + Cảnh quay & ảnh cần', 'Có'], ['Publishing Calendar', 'Lịch đăng', 'Có, đang trống'], ['Ads Campaign, Ads Creative', 'Quảng cáo', 'Có, đang trống'], ['Performance, CTA Tracking', 'Marketing Analytics (+ cột UTM ở Lịch đăng)', 'Có, đang trống'], ['Channel', 'Kênh và công cụ', 'Có'], ['Ưu đãi', 'Mã ưu đãi (+3 cột: Gắn sản phẩm, Gắn chiến dịch, Link)', 'Có, thêm cột'], ['Marketing Plan', 'Tab mới “Kế hoạch” (1 dòng / hạng mục / chiến dịch)', 'Đề xuất'], ['Content Library', 'Tab mới “Bài mẫu”', 'Đề xuất'], ['Channel Schedule', 'Thêm 3 cột vào Kênh và công cụ (Ngày đăng, Giờ, Bài/ngày)', 'Đề xuất'], ['AI Job Queue', 'Tab mới “Hàng chờ AI” (Pending → Processing → Completed / Failed / Retry / Cancelled, khoá chống trùng, số lần thử)', 'Đề xuất'], ['Approval History, Automation Log', 'Gộp 1 tab “Nhật ký” (ai, lúc nào, bản nào, kết quả)', 'Đề xuất']];
  const ROLES = [['Founder', 'Toàn quyền, duyệt nội dung, duyệt ngân sách'], ['Marketing Manager', 'Lập kế hoạch, quản lý chiến dịch, phân công'], ['Content', 'Viết bài, cập nhật nội dung'], ['Media', 'Quay, dựng, cập nhật tư liệu'], ['Ads', 'Lập đề xuất, vận hành Ads theo quyền được duyệt'], ['Sales', 'Xem nội dung, cập nhật nguồn khách, chuyển đổi'], ['Product', 'Cung cấp thông tin sản phẩm'], ['AI', 'Đọc, tạo, cập nhật theo phạm vi được cấp']];
  return vAiJobs() + `<div class="g2">${sec('cfg-ai', 'AI cho từng việc', `<div class="tw"><table><tbody>${Object.entries(ai).map(([k, v]) => `<tr><td>${esc(k)}</td><td><select data-ai-p="${esc(k)}" style="border:1px solid var(--line);border-radius:8px;padding:6px 8px;background:var(--card)">${['Claude', 'ChatGPT', 'Gemini', 'Chưa chọn'].map((x) => `<option${x === v ? ' selected' : ''}>${x}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div><p class="sm mute" style="margin:8px 0 0">Mặc định theo cách Phòng Marketing đang làm: Gemini dò trend, ChatGPT lên nội dung và tạo ảnh, Claude kiểm và chọn ảnh. Khoá API để ở máy chủ (Apps Script), không để trên web.</p>`, '', S('n'))
    + sec('cfg-api', 'Kết nối', `<div class="tw"><table class="stack"><tbody>${DB.channels.map((c) => `<tr><td><b>${esc(c.name)}</b><div class="sm mute">${esc(c.acc)}</div></td><td class="sm">${esc(c.kpi)}</td><td><span class="tag ${/Có luồng/.test(c.conn) ? 'y' : ''}">${esc(c.conn)}</span></td></tr>`).join('')}${['OpenAI API', 'Gemini API', 'Claude API', 'Meta Ads / Pixel / CAPI', 'TikTok Ads / Pixel', 'Google Analytics 4'].map((x) => `<tr><td><b>${x}</b></td><td></td><td><span class="tag">Chưa kết nối</span></td></tr>`).join('')}</tbody></table></div>`, '', S('that') + ' tab Kênh và công cụ')}</div>`
  + sec('cfg-auto', 'Quy tắc tự động', `<div class="tw"><table class="stack"><thead><tr><th>Tự động</th><th>Làm gì</th><th>Bật</th></tr></thead><tbody>${AUTO.map(([n, t, d]) => `<tr><td><b>${n} · ${t}</b></td><td class="sm">${d}</td><td><label class="tag" title="Chưa nối API"><input type="checkbox" disabled> Tắt</label></td></tr>`).join('')}</tbody></table></div><p class="sm mute" style="margin:8px 0 0">Khoá bật vì chưa nối API (Phase 2–3). Không có nút nào báo “đã kết nối” khi chưa thật sự nối.</p>`, '', S('n'))
  + `<div class="g2">${''
    + sec('cfg-role', 'Phân quyền', `<div class="tw"><table><tbody>${ROLES.map(([r, p]) => `<tr><td><b>${r}</b></td><td class="sm">${p}</td></tr>`).join('')}</tbody></table></div><p class="sm mute" style="margin:8px 0 0">Bản thật dùng chung bảng quyền noibo (Quản trị) và Phân quyền theo dự án trong Strategy OS.</p>`)}</div>`
  + sec('cfg-reset', 'Bản thử', `<p class="sm" style="margin:0 0 10px">Mọi thay đổi chị làm trên bản thử chỉ lưu trong trình duyệt này, chưa ghi vào Google Sheets.</p><button class="btn no" data-reset>Khôi phục dữ liệu gốc</button>`);
}

/* ================= VẼ ================= */
function counts2() { return { wait: DB.contents.filter((c) => isAppr(c.st)).length }; }
function render() {
  const r = route();
  $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.t === (r.v === 'cd' || r.v === 'yeucau' ? 'chiendich' : r.v)));
  $('#tabWait').textContent = counts2().wait || ''; $('#tabWait').style.display = counts2().wait ? '' : 'none';
  const V = { tongquan: vTongquan, chiendich: vChiendich, uudai: vUudai, baimau: vBaimau, baiclip: vBaiclip, kho: vKho, lich: vLich, quangcao: vQuangcao, trend: vTrendTab, yeucau: vYeucau, baocao: vBaocao, caidat: vCaidat };
  let html;
  try { html = r.v === 'cd' ? vCampDetail(r.id) : V[r.v](); }
  catch (e) { console.error(e); html = `<div class="note r">Có lỗi khi vẽ trang này: ${esc(e.message)}. Bấm “Khôi phục dữ liệu gốc” ở Cài đặt nếu lỗi lặp lại.</div>`; }
  $('#view').innerHTML = html;
  document.body.classList.toggle('edit', !!UI.edit);
  $('#edBtn').textContent = UI.edit ? '✓ Xong chỉnh' : '✎ Chế độ chỉnh';
  const nn = Object.values(UI.notes).reduce((a, x) => a + x.length, 0);
  $('#fabN').textContent = nn;
  $$('[data-tt]').forEach((el) => { el.contentEditable = UI.edit ? 'true' : 'false'; });
}
const rr = () => { save(); render(); };

/* ================= SỰ KIỆN ================= */
function newContent(cd, type, date, ch) {
  const id = 'ND-T' + String(Date.now()).slice(-5);
  const c = { id, cd: cd || '', type: type || 'Bài Facebook', ch: ch || (/SEO/.test(type) ? 'Website' : /Live/.test(type) ? 'Livestream' : 'Facebook'), title: '', body: '', st: 0, owner: OWNER, src: 'local', date: date || '', time: '', dsrc: 'local' };
  DB.contents.unshift(c); save(); openContent(id); toast('Đã tạo nội dung mới (lưu trên bản thử).', 'ok');
}
function prodRefresh(ctx) {
  const [k, id] = ctx.split(':'); save();
  if (k === 'camp') return rr();
  if (k === 'proj') { readFields(DB.pb[id]); return openProj(id); }
  if (k === 'ct') { readFields(DB.contents.find((x) => x.id === id)); return openContent(id); }
  if (k === 'new') { UI._nc = ncRead(); return campForm(UI._nc.proj); }
}
const NC_F = ['name', 'type', 'proj', 'aud', 'obj', 'kpi', 'msg', 'cta', 'kw', 'start', 'end', 'doc'];
function ncRead() { const o = {}; NC_F.forEach((k) => { const el = $('#nc-' + k); o[k] = el ? el.value : ''; }); o.out = PLAN_ROWS.map((r, i) => +(($('#nc-out' + i) || {}).value || 0)); return o; }
function campForm(projId) {
  const v = UI._nc || { type: projId ? 'Thuộc dự án' : 'Riêng Phòng Marketing', proj: projId || '', out: [0, 0, 0, 0, 0] };
  if (!UI._nc) { const b = (DB.pb || {})[projId] || {}; UI._newProds = [...(b.prods || [])]; ['aud', 'msg', 'cta', 'kw'].forEach((k) => { v[k] = b[k] || ''; }); }
  UI._nc = null;
  const inp = (k, l, ph = '', type = 'text', w) => `<label class="${w ? 'w' : ''}">${l}<input id="nc-${k}" type="${type}" value="${esc(v[k] || '')}" placeholder="${esc(ph)}"></label>`;
  drawer('Tạo chiến dịch', `<div class="fld">${inp('name', 'Tên chiến dịch', 'Ví dụ: Tết Quê Ngoại 2027', 'text', 1)}
    <label>Loại<select id="nc-type">${CTYPES.map((x) => `<option${x === v.type ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Dự án (Strategy OS)<select id="nc-proj">${optProjs().map(([val, t]) => `<option value="${esc(val)}"${val === v.proj ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    ${inp('aud', 'Đối tượng khách hàng')}${inp('obj', 'Mục tiêu')}${inp('kpi', 'KPI')}${inp('cta', 'CTA')}
    <label class="w">Thông điệp cần truyền tải<textarea id="nc-msg" rows="2">${esc(v.msg || '')}</textarea></label>
    ${inp('kw', 'Từ khoá', 'cách nhau bằng dấu phẩy', 'text', 1)}${inp('start', 'Bắt đầu', '', 'date')}${inp('end', 'Kết thúc', '', 'date')}${inp('doc', 'Tài liệu bắt buộc (link)', 'https://…', 'text', 1)}</div>
    <h3>Sản phẩm</h3>${prodRows(UI._newProds, 'new')}
    <h3>Cần làm bao nhiêu</h3><div class="outs5">${PLAN_ROWS.map((r, i) => `<label>${r}<input id="nc-out${i}" type="number" min="0" value="${v.out[i] || 0}"></label>`).join('')}</div>
    <p class="hint">Tạo xong nằm ở Chờ chị duyệt. Duyệt rồi AI mới làm. Phụ trách: ${OWNER}.</p>`, `<button class="btn" data-createcamp>Tạo, gửi chị duyệt</button>`);
}
function campFormOld(projId) {
  drawer('Tạo chiến dịch', `<div class="fld"><label class="w">Tên chiến dịch<input id="ncName" placeholder="Ví dụ: Tết Quê Ngoại 2027"></label><label class="w">Loại<select id="ncKind"><option value="pj"${projId ? ' selected' : ''}>Thuộc dự án</option><option value="own"${projId === '' ? '' : ''}>Chiến dịch Marketing riêng</option></select></label><label class="w">Dự án<select id="ncProj">${optProjs().map(([v, t]) => `<option value="${esc(v)}"${v === projId ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div><p class="hint">Thuộc dự án thì lấy sẵn sản phẩm và định hướng của dự án. Chiến dịch Marketing riêng không gắn dự án. Tạo xong nằm ở Chờ chị duyệt.</p>`, `<button class="btn" data-createcamp>Tạo và mở</button>`);
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a,[data-go],[data-ct],[data-lib],[data-ad],[data-off],[data-req],tr,label,.lc');
  if (!t) return;
  const d = t.dataset;
  if (d.pen) { e.stopPropagation(); return openNotes(d.pen); }
  if (e.target.matches('input[type=checkbox][data-sel]')) { e.stopPropagation(); const id = e.target.dataset.sel; UI.sel = e.target.checked ? [...new Set([...UI.sel, id])] : UI.sel.filter((x) => x !== id); return render(); }
  if (e.target.matches('[data-selall]')) { e.stopPropagation(); UI.sel = e.target.checked ? filteredContents().map((c) => c.id) : []; return render(); }
  if (e.target.matches('input,select,textarea') || e.target.closest('[contenteditable=true]')) return;
  if (d.next) { e.stopPropagation(); nextStep(d.next); render(); if ($('#dr').classList.contains('on') && $('[data-savect]')) openContent(d.next); return; }
  if (d.reject) { const c = DB.contents.find((x) => x.id === d.reject); readFields(c); c.st = 6; save(); render(); openContent(c.id); return toast(`${c.id}: chuyển “Yêu cầu chỉnh sửa”. Ghi góp ý vào ô Góp ý của chị.`); }
  if (d.ct) return openContent(d.ct);
  if (d.go) { location.hash = d.go; return; }
  if (d.lib) return openLib(d.lib);
  if (d.ad && t.tagName === 'TR') return openAd(d.ad);
  if (d.off) return openOffer(d.off);
  if (d.pk2 || d.ppk) { t.classList.toggle('on'); return; }
  if (d.cdby) { UI.cdBy = d.cdby; return rr(); }
  if (d.khoby) { UI.khoBy = d.khoby; return rr(); }
  if (d.lgrp) { UI.libGrp = d.lgrp; return rr(); }
  if (d.udf) { UI.udF = d.udf; return rr(); }
  if (d.proj) return openProj(d.proj);
  if (d.saveproj) { const b = DB.pb[d.saveproj]; readFields(b); save(); closeDr(); render(); return toast('Đã lưu định hướng dự án. Chiến dịch mới của dự án sẽ lấy sẵn.', 'ok'); }
  if (d.aiproj) {
    const p = proj(d.aiproj); const prods = $$('#drB [data-ppk].on').map((x) => prod(x.dataset.ppk)).filter(Boolean);
    UI._ctx = p.id;
    askAI(t, `${BRAND}\nDự án: ${p.name}. Objective: ${p.obj}. Goal: ${p.goal}. KPI: ${p.kpi}. Sản phẩm: ${prods.map((x) => `${x.name} (${x.price})`).join('; ') || 'chưa chọn'}.\nViết định hướng Marketing cho dự án này bằng tiếng Việt, ngắn gọn, cụ thể, không bịa số liệu hay giá mới. Trả JSON đúng dạng {"aud":"khách mục tiêu","insight":"2-3 câu khách nghĩ gì, lo gì","req":"yêu cầu nội dung, gạch đầu dòng","msg":"1 câu thông điệp chính","kw":"5-8 từ khoá cách nhau dấu phẩy","cta":"1 CTA ngắn"}`, true).then((r) => { if (!r) return; PB_F.forEach((f) => { const el = $(`#drB [data-k="${f.k}"]`); if (el && r[f.k]) el.value = Array.isArray(r[f.k]) ? r[f.k].join(', ') : r[f.k]; }); toast('AI đã điền. Chị xem lại rồi bấm Lưu.', 'ok'); });
    return;
  }
  if (d.frompj) { const c = camp(d.frompj); const b = (DB.pb || {})[c.proj]; if (!b) return toast('Dự án chưa có định hướng. Mở tab Chiến dịch › Dự án để điền.', 'err'); ['aud', 'insight', 'msg', 'kw', 'cta'].forEach((k) => { const el = $(`[data-ck="${k}"]`); if (el && !el.value && b[k]) el.value = b[k]; }); (b.prods || []).forEach((id) => { if (!(c.prods = c.prods || []).includes(id)) c.prods.push(id); }); save(); rr(); return toast('Đã lấy định hướng từ dự án vào các ô còn trống.', 'ok'); }
  if (d.aifill) {
    const c = camp(d.aifill); const pj = proj($('[data-ck="proj"]').value); const prods = (c.prods || []).map(prodInfo); const pb = pj && DB.pb ? DB.pb[pj.id] : null;
    if (!prods.length && !pj) return toast('Chị chọn sản phẩm hoặc dự án trước để AI có căn cứ.', 'err');
    UI._ctx = c.id;
    askAI(t, `${BRAND}\nChiến dịch: ${c.name} (${c.id}). Mục tiêu ghi trong Marketing OS: ${c.obj}. Khách ghi trong OS: ${c.aud}.\nDự án: ${pj ? `${pj.name}; objective ${pj.obj}; goal ${pj.goal}; KPI ${pj.kpi}` : 'không gắn'}.${pb && pb.aud ? ` Định hướng dự án: khách ${pb.aud}; insight ${pb.insight}; từ khoá ${pb.kw}.` : ''}\nSản phẩm: ${prods.map((x) => `${x.name} (${x.price})`).join('; ') || 'chưa chọn'}.\nĐiền định hướng cho chiến dịch bằng tiếng Việt, ngắn, cụ thể cho Vườn Của Ngoại. Goal và KPI phải bám KPI dự án, không bịa giá hay khuyến mãi. Trả JSON {"aud":"","obj":"","goal":"","kpi":"","insight":"2-3 câu","msg":"1 câu","kw":"5-8 từ khoá, dấu phẩy","cta":"1 CTA ngắn"}`, true)
      .then((r) => { if (!r) return; ['aud', 'obj', 'goal', 'kpi', 'insight', 'msg', 'kw', 'cta'].forEach((k) => { const el = $(`[data-ck="${k}"]`); if (el && r[k]) el.value = Array.isArray(r[k]) ? r[k].join(', ') : r[k]; }); toast('AI đã điền. Chị sửa lại CTA hoặc chỗ chưa đúng rồi bấm Lưu.', 'ok'); });
    return;
  }
  if (d.aititles) {
    const id = d.aititles; syncPlan(id); const p = DB.plans[id]; const c = camp(id); const n = counts(id);
    const need = Math.max(0, planSum(id).reduce((a, x) => a + x.miss, 0) - p.titles.filter(Boolean).length);
    if (!need) return toast('Đã đủ tiêu đề so với yêu cầu đầu ra.', 'ok');
    const have = [...p.titles.filter(Boolean), ...contOf(id).map((x) => x.title).filter(Boolean)];
    UI._ctx = id;
    askAI(t, `${BRAND}\nChiến dịch: ${c.name}. Khách: ${c.aud}. Thông điệp: ${c.msg || ''}. CTA: ${c.cta || ''}. Từ khoá: ${c.kw || ''}. Kế hoạch (hạng mục: cần/đã có, kênh, yêu cầu): ${p.rows.map((r) => `${r[0]}: ${r[1]}/${haveOf(id, r[0])}, kênh ${r[2] || '?'}${r[3] ? ', ' + r[3] : ''}`).join('; ')}. Thông điệp: ${p.msg || ''}. Yêu cầu nội dung: ${p.req || ''}.\nĐã có các tiêu đề: ${have.join(' | ') || 'chưa có'}.\nViết thêm ${Math.min(need, 10)} tiêu đề mới, không trùng, chỉ cho hạng mục còn thiếu, mỗi tiêu đề ghi loại (Bài viết, Clip, Livestream hoặc Bài đăng nhóm) phía trước. Trả JSON mảng chuỗi, ví dụ ["Bài viết: …","Clip: …"]`, true)
      .then((r) => { if (!Array.isArray(r)) return; p.titles.push(...r.map(String)); rr(); toast(`AI thêm ${r.length} tiêu đề. Chị sửa, bỏ bớt rồi bấm Lưu kế hoạch.`, 'ok'); });
    return;
  }
  if (d.mkcontent) {
    const id = d.mkcontent; syncPlan(id); const p = DB.plans[id]; const exist = contOf(id).map((x) => x.title);
    const RX = /^(Bài viết|Clip|Livestream|Bài đăng nhóm):\s*/;
    const add = p.titles.filter((x) => x && !exist.includes(x.replace(RX, '')));
    add.forEach((x, i) => { const m = x.match(RX); const ty = m ? ({ 'Bài viết': 'Bài Facebook', Clip: 'Short/Reels', Livestream: 'Livestream', 'Bài đăng nhóm': 'Bài đăng nhóm' })[m[1]] : 'Bài Facebook'; DB.contents.unshift({ id: 'ND-T' + String(Date.now() + i).slice(-5), cd: id, type: ty, ch: ty === 'Livestream' ? 'Livestream' : ty === 'Short/Reels' ? 'TikTok' : 'Facebook', title: x.replace(RX, ''), st: 2, owner: OWNER, src: 'local' }); });
    save(); render(); return toast(add.length ? `Đã đưa ${add.length} tiêu đề vào Bài & Clip, trạng thái Chờ duyệt tiêu đề.` : 'Không có tiêu đề mới để đưa vào.', 'ok');
  }
  if (d.aiwrt) {
    const c = DB.contents.find((x) => x.id === d.aiwrt); readFields(c); const cp = camp(c.cd) || {}; const clip = isClip(c) || isLive(c);
    const tpl = c.refs ? DB.lib.find((b) => b.id === c.refs) : null; UI._ctx = c.id;
    askAI(t, `${BRAND}\nChiến dịch: ${cp.name || ''}. Khách: ${cp.aud || ''}. Thông điệp: ${cp.msg || ''}. CTA chiến dịch: ${cp.cta || ''}. Từ khoá: ${cp.kw || ''}.\nNội dung cần viết: ${c.type} trên ${c.ch}. Tiêu đề: ${c.title || '(chưa có, hãy đặt)'}. Ghi chú: ${c.body || ''}.${tpl ? ` Học theo bài mẫu: ${tpl.body}` : ''}${c.fb ? ` Góp ý của chị: ${c.fb}` : ''}\nViết tiếng Việt, giọng Ngoại, không hứa giá hay khuyến mãi ngoài thông tin trên, không dùng ảnh rõ mặt trẻ em. Trả JSON ${isLive(c) ? '{"title":"","idea":"ý tưởng chính","tl":"kịch bản theo phút, mỗi dòng 1 mốc","gift":"gợi ý quà tặng","cta":""}' : clip ? '{"title":"","idea":"ý tưởng chính 1 câu","hook":"câu hút 3 giây đầu","scenes":[{"t":"0–3s","line":"lời thoại","msg":"hình ảnh, nội dung cần truyền tải"}],"cta":""} (3 đến 5 cảnh, clip dưới 30 giây)' : '{"title":"","hook":"câu mở","body":"bài hoàn chỉnh","cta":""}'}`, true)
      .then((r) => { if (!r) return; if (Array.isArray(r.scenes)) { readFields(c); c.scenes = r.scenes.map((x) => ({ t: x.t || '', line: x.line || '', msg: x.msg || '' })); ['title', 'idea', 'hook', 'cta'].forEach((k) => { if (r[k]) c[k] = r[k]; }); save(); openContent(c.id); return toast('AI đã viết kịch bản. Chị xem rồi bấm Lưu.', 'ok'); } Object.entries(r).forEach(([k, v]) => { const el = $(`#drB [data-k="${k}"]`); if (el && v) el.value = Array.isArray(v) ? v.join('\n') : v; }); toast('AI đã viết vào các ô. Chị xem rồi bấm Lưu.', 'ok'); });
    return;
  }
  if (d.aian) {
    const b = DB.lib.find((x) => x.id === d.aian); UI._ctx = b.id;
    askAI(t, `${BRAND}\nPhân tích bài mẫu sau cho đội Marketing, tiếng Việt, tối đa 8 gạch đầu dòng: vì sao hiệu quả (dựa trên chỉ số booking, chuyển đổi, không chỉ lượt xem), cấu trúc, hook, CTA, điều nên giữ, điều nên thử khác.\nLoại: ${b.kind}, kênh ${b.ch}, ${b.paid ? 'chạy Ads' : 'organic'}. Đối tượng: ${b.aud}.\nNội dung: ${b.body}\nChỉ số: ${JSON.stringify(libCalc(b))}`)
      .then((r) => { if (r) $('#aiOut').innerHTML = `<h3>AI phân tích</h3><div class="quote">${esc(r).replace(/\n/g, '<br>')}</div>`; });
    return;
  }
  if (d.aigroup) {
    const b = DB.lib.find((x) => x.id === d.aigroup); const c = camp(b.cd) || {}; const g = DB.lib.find((x) => x.grp === 'Đăng nhóm'); UI._ctx = b.id;
    askAI(t, `${BRAND}\nViết 1 bài đăng nhóm Facebook (nhóm mẹ bỉm, nhóm cư dân Bình Dương) đi kèm nội dung mẫu này: ${b.body}\nCách viết bài đăng nhóm: kể như một phụ huynh thật, không giọng quảng cáo, không chèn link trong bài (link đo để ở bình luận đầu), kết bằng câu hỏi mở để người khác bình luận, 60-100 chữ.${g ? ' Bài nhóm mẫu: ' + g.body : ''}\nChiến dịch ${c.name || b.cd}, CTA ${c.cta || b.cta}. Không bịa giá. Trả JSON {"title":"","hook":"","body":"","cta":""}`, true)
      .then((r) => { if (!r) return; const id = 'ND-T' + String(Date.now()).slice(-5); DB.contents.unshift({ id, cd: b.cd, type: 'Bài đăng nhóm', ch: 'Facebook', title: r.title || '', hook: r.hook || '', body: r.body || '', cta: r.cta || '', st: 5, owner: 'Claude', src: 'local', refs: b.id }); save(); render(); openContent(id); toast('AI đã viết bài đăng nhóm, chờ chị duyệt.', 'ok'); });
    return;
  }
  if (d.aiwrite) {
    const b = DB.lib.find((x) => x.id === d.aiwrite); const c = camp(b.cd) || {}; UI._ctx = b.id;
    askAI(t, `${BRAND}\nDựa trên bài mẫu (giữ cấu trúc, đổi nội dung, không chép lại câu): ${b.body}\nCấu trúc: ${b.struct}. Viết 1 ${b.kind} mới cho chiến dịch ${c.name || b.cd}, khách ${c.aud || b.aud}, CTA ${c.cta || b.cta}. Không hứa giá ngoài thông tin có sẵn. Trả JSON {"title":"","hook":"","body":"","cta":""}`, true)
      .then((r) => { if (!r) return; const id = 'ND-T' + String(Date.now()).slice(-5); DB.contents.unshift({ id, cd: b.cd, type: b.grp === 'Quảng cáo' ? 'Mẫu quảng cáo' : b.kind, ch: b.ch, title: r.title || '', hook: r.hook || '', body: r.body || '', cta: r.cta || '', st: 5, owner: 'Claude', src: 'local', refs: b.id }); save(); render(); openContent(id); toast('AI đã viết bài mới, đang chờ chị duyệt nội dung. Bài mẫu gốc giữ nguyên.', 'ok'); });
    return;
  }
  if (d.aiad) {
    const a = DB.ads.find((x) => x.id === d.aiad); readFields(a); const c = camp(a.cd) || {}; const ct = DB.contents.find((x) => x.id === a.ct); const tpl = DB.lib.find((b) => b.id === a.tpl); UI._ctx = a.id;
    askAI(t, `${BRAND} Vườn ở Bình Dương, khách chủ yếu từ Thủ Dầu Một, Thuận An, Dĩ An, TP.HCM.\nĐề xuất cấu hình quảng cáo ${a.ch} cho chiến dịch ${c.name || ''} (khách ${c.aud || ''}). Bài chạy: ${ct ? (ct.title || ct.body) : 'chưa chọn'}.${tpl ? ` Mẫu: ${tpl.title}, ${tpl.lesson}` : ''}\nKHÔNG đề xuất ngân sách (chị tự quyết). Trả JSON {"obj":"mục tiêu","aud":"đối tượng","geo":"khu vực","age":"độ tuổi","cta":"","kpiLead":số,"kpiBook":số,"stop":"Chi phí / booking vượt trần 3 ngày liền"}`, true)
      .then((r) => { if (!r) return; ['obj', 'aud', 'geo', 'age', 'cta', 'kpiLead', 'kpiBook'].forEach((k) => { const el = $(`#drB [data-k="${k}"]`); if (el && r[k] !== undefined && r[k] !== '') el.value = r[k]; }); toast('AI đã đề xuất. Ngân sách vẫn để chị nhập.', 'ok'); });
    return;
  }
  if (d.daily !== undefined) {
    UI._ctx = 'Phân tích ' + vdy(TD);
    askAI(t, `${BRAND}\nBạn là trợ lý Phòng Marketing. Viết báo cáo phân tích hằng ngày cho chị Thương (Founder), tiếng Việt, xưng em gọi chị, tối đa 12 dòng, chia 4 phần có tiêu đề ngắn: 1) Hôm nay cần chị làm gì (duyệt gì), 2) Chiến dịch nào thiếu so với yêu cầu, 3) Việc trễ và rủi ro, 4) Đề xuất ngày mai. Chỉ dùng số liệu dưới đây, không bịa số click, khách, booking.\nDữ liệu: ${JSON.stringify(snapshot())}`)
      .then((r) => { if (!r) return; DB.daily = (DB.daily || []).filter((x) => x.date !== TD); DB.daily.unshift({ date: TD, at: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), text: r }); rr(); toast('Đã có phân tích hôm nay.', 'ok'); });
    return;
  }
  if (d.prodrm) { const [ctx, i] = [d.prodrm.slice(0, d.prodrm.lastIndexOf('|')), +d.prodrm.slice(d.prodrm.lastIndexOf('|') + 1)]; const arr = prodCtx(ctx); if (arr) arr.splice(i, 1); return prodRefresh(ctx); }
  if (d.docadd) { const c = camp(d.docadd); (c.docs = c.docs || []).push({ n: '', url: '' }); save(); return rr(); }
  if (d.docrm) { const [id, i] = d.docrm.split('|'); camp(id).docs.splice(+i, 1); save(); return rr(); }
  if (d.scadd) { const c = DB.contents.find((x) => x.id === d.scadd); readFields(c); c.scenes.push({ t: '', line: '', msg: '' }); save(); return openContent(c.id); }
  if (d.scrm) { const [id, i] = d.scrm.split('|'); const c = DB.contents.find((x) => x.id === id); readFields(c); c.scenes.splice(+i, 1); save(); return openContent(id); }
  if (d.bck) { UI.bcKind = d.bck; save(); return rr(); }
  if (d.apcamp) { const c = camp(d.apcamp); c.status = 'Chuẩn bị'; c.apAt = new Date().toLocaleString('vi-VN'); (DB.aiLog = DB.aiLog || []).unshift({ at: c.apAt, task: 'Chị duyệt chiến dịch', ctx: c.id, st: 'Completed', out: 'Bước tiếp: AI tạo tiêu đề theo yêu cầu đầu ra (tab Kế hoạch).' }); save(); rr(); if (window.MK_ON_APPROVE) window.MK_ON_APPROVE(c); return toast('Đã duyệt. Vào tab Kế hoạch để AI tạo tiêu đề còn thiếu.', 'ok'); }
  if (d.reqf) { UI.reqF = d.reqf; save(); return rr(); }
  if (d.req) return openReq(d.req);
  if (d.newreq !== undefined) { ensureReq(); const r = { id: 'YC-' + Date.now().toString(36).slice(-6).toUpperCase(), from: 'Phòng Sản phẩm', by: '', title: '', why: '', proj: '', prods: [], due: '', link: '', st: 'Mới', cd: '', at: vd(TD) }; DB.reqs.unshift(r); save(); rr(); return openReq(r.id); }
  if (d.savereq) { const r = DB.reqs.find((x) => x.id === d.savereq); readFields(r); r.isDemo = 0; save(); closeDr(); rr(); return toast('Đã lưu yêu cầu.', 'ok'); }
  if (d.reqcamp) {
    const r = DB.reqs.find((x) => x.id === d.reqcamp); readFields(r); const b = (DB.pb || {})[r.proj] || {}; const pj = proj(r.proj) || {};
    const c = { id: 'CD-MOI' + String(Date.now()).slice(-4), name: r.title || 'Chiến dịch mới', type: r.proj ? 'Thuộc dự án' : 'Riêng Phòng Marketing', proj: r.proj || '', prods: [...new Set([...(r.prods || []), ...(b.prods || [])])], status: 'Chờ chị duyệt', aud: b.aud || '', insight: b.insight || '', msg: b.msg || '', kw: b.kw || '', cta: b.cta || '', obj: r.why || '', owner: '', src: 'local', demo: [], req: r.id };
    DB.camps.unshift(c); campPlan(c.id); r.st = 'Đã đề xuất'; r.cd = c.id; save(); closeDr(); UI.dtab = 'tt'; location.hash = 'cd-' + c.id;
    toast('Đã tạo đề xuất chiến dịch, đang chờ chị duyệt. Bấm AI điền để AI viết định hướng.', 'ok'); return;
  }
  if (d.trend !== undefined) {
    ensureTrend(); UI._ctx = 'Trend tuần ' + vd(weekKey(TODAY));
    const read = DB.tclips.filter((x) => x.ana); if (!read.length) return toast('Chưa có clip nào AI đọc. Mở từng clip, bấm AI đọc clip trước.', 'err');
    const run = DB.camps.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status)).map((c) => `${c.id}: ${c.name}`).join('; ');
    askAI(t, `${BRAND}\nBạn là trợ lý Phòng Marketing. Dưới đây là phần đọc ${read.length} clip đang lên trong tuần. Gom lại thành tối đa 5 trend cho tuần từ ${vdy(weekKey(TODAY))}. Mỗi trend: tên, thấy ở clip nào (mã TR-), vì sao lên, 1 ý tưởng clip cho Vườn Của Ngoại gắn mã chiến dịch hợp nhất. Chỉ dựa trên các clip này, không bịa số. Tiếng Việt, xưng em gọi chị.\nChiến dịch: ${run}\nClip đã đọc:\n${read.map((x) => `${x.id} (${x.plat}, ${x.views || '?'} view, ${x.shares || '?'} share): ${x.ana}`).join('\n---\n')}`)
      .then((r) => { if (!r) return; const wk = weekKey(TODAY); DB.trends = DB.trends.filter((x) => x.week !== wk); DB.trends.unshift({ week: wk, at: new Date().toLocaleString('vi-VN'), n: read.length, text: r }); rr(); toast('Đã gom trend tuần này.', 'ok'); });
    return;
  }
  if (d.tc) return openTC(d.tc);
  if (d.newtc !== undefined) { ensureTrend(); const r = { id: 'TR-' + Date.now().toString(36).slice(-6).toUpperCase(), url: '', plat: 'TikTok', acc: '', area: '', date: '', views: '', likes: '', shares: '', cmts: '', desc: '', cd: '', st: 'Chưa đọc', ana: '' }; DB.tclips.unshift(r); save(); rr(); return openTC(r.id); }
  if (d.savetc) { const r = DB.tclips.find((x) => x.id === d.savetc); readFields(r); r.isDemo = 0; save(); closeDr(); rr(); return toast('Đã lưu clip.', 'ok'); }
  if (d.aitc) {
    const r = DB.tclips.find((x) => x.id === d.aitc); readFields(r); if (!r.desc && !r.url) return toast('Ghi link hoặc mô tả clip trước.', 'err'); UI._ctx = r.id;
    askAI(t, `${BRAND}\nĐọc clip mạng xã hội sau theo đúng từng mục của khung, mỗi mục 1-2 dòng, tiếng Việt. Bạn không xem được video: chỉ dựa trên link, chỉ số và mô tả dưới đây; mục nào thiếu dữ liệu thì ghi "chưa đủ dữ liệu".\nKhung:\n${DB.readFw.map(([a, b], i) => `${i + 1}. ${a}: ${b}`).join('\n')}\nClip: ${r.plat}, kênh ${r.acc || '?'}, link ${r.url || '?'}, ngày ${r.date || '?'}, ${r.views || '?'} view, ${r.likes || '?'} like, ${r.shares || '?'} share, ${r.cmts || '?'} bình luận.\nMô tả: ${r.desc}\nChiến dịch có thể gắn: ${DB.camps.map((c) => c.id + ' ' + c.name).join('; ')}`)
      .then((x) => { if (!x) return; r.ana = x; r.st = 'Đã đọc'; save(); rr(); openTC(r.id); toast('AI đã đọc clip.', 'ok'); });
    return;
  }
  if (d.fwadd !== undefined) { DB.readFw.push(['Mục mới', '']); save(); return rr(); }
  if (d.ajadd !== undefined) { aiJobs().push({ on: false, job: 'Việc mới', area: '', src: '', freq: 'Hằng tuần', day: 'Thứ Hai', time: '08:00', out: 'Marketing OS · ' }); save(); return rr(); }
  if (d.copycfg !== undefined) { const tx = 'LỊCH AI PHÒNG MARKETING\n' + aiJobs().filter((j) => j.on).map((j) => `- ${j.job} | ${j.freq} ${j.day} ${j.time} | phạm vi: ${j.area} | đọc: ${j.src} | ghi vào: ${j.out}`).join('\n') + '\n\nKHUNG ĐỌC CLIP\n' + (DB.readFw || READ_FW0).map(([a, b], i) => `${i + 1}. ${a}: ${b}`).join('\n'); navigator.clipboard.writeText(tx).then(() => toast('Đã chép cài đặt.', 'ok')).catch(() => drawer('Cài đặt AI', `<textarea style="width:100%;min-height:60vh" readonly>${esc(tx)}</textarea>`, '')); return; }
  if (d.copyrep !== undefined) { const tx = reportText(); (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(() => toast('Đã chép báo cáo. Dán cho Claude là đọc được.', 'ok')).catch(() => drawer('Báo cáo', `<textarea style="width:100%;min-height:60vh" readonly>${esc(tx)}</textarea>`, '')); return; }
  if (d.ai) { const [w, p] = d.ai.split('|'); return notYet(w, p); }
  if (d.dtab) { UI.dtab = d.dtab; return rr(); }
  if (d.newcamp !== undefined) return campForm(d.newcamp);
  if (d.createcamp !== undefined) { const v = ncRead(); if (!v.name.trim()) return toast('Chưa nhập tên chiến dịch.', 'err'); const pj = v.type === 'Thuộc dự án' ? v.proj : (v.proj || ''); if (v.type === 'Thuộc dự án' && !pj) return toast('Chọn dự án cho chiến dịch thuộc dự án.', 'err'); const b = (DB.pb || {})[pj] || {};
    const c = { id: 'CD-' + String(Date.now()).slice(-6), name: v.name.trim(), type: v.type, proj: pj, prods: [...(UI._newProds || [])], status: 'Chờ chị duyệt', aud: v.aud, obj: v.obj, kpi: v.kpi, msg: v.msg, cta: v.cta, kw: v.kw, insight: b.insight || '', start: v.start, end: v.end, docs: v.doc ? [{ n: 'Tài liệu chính', url: v.doc }] : [], owner: OWNER, src: 'local', demo: [], createdAt: new Date().toLocaleString('vi-VN') };
    DB.camps.unshift(c); const p = campPlan(c.id); PLAN_ROWS.forEach((r, i) => { const row = p.rows.find((x) => x[0] === r); if (row) row[1] = v.out[i]; }); UI._newProds = []; save(); closeDr(); UI.dtab = 'tt'; location.hash = 'cd-' + c.id; if (window.MK_ON_CREATE) window.MK_ON_CREATE(c); return toast('Đã tạo chiến dịch, đang chờ chị duyệt.', 'ok'); }
  if (d.savecamp) { const c = camp(d.savecamp); $$('[data-ck]').forEach((el) => { const k = el.dataset.ck; const v = el.value; if ((c[k] ?? '') !== v) { c[k] = v; if (c.demo) c.demo = c.demo.filter((x) => x !== k); } }); rr(); return toast('Đã lưu chiến dịch.', 'ok'); }
  if (d.newct !== undefined) { const [cd, ty] = d.newct.split('|'); return newContent(cd, ty); }
  if (d.addat) { const [ds, ch, cd] = d.addat.split('|'); return newContent(cd, ch === 'Livestream' ? 'Livestream' : ch === 'Website' ? 'Bài Website SEO' : 'Bài Facebook', ds, ch); }
  if (d.savect) {
    const c = DB.contents.find((x) => x.id === d.savect); const was = c.st; const ch = readFields(c);
    if (was >= 9 && was <= 10 && ch.some((k) => CONTENT_KEYS.includes(k))) { c.st = 8; toast('Nội dung đã duyệt vừa bị sửa: tạm dừng lịch đăng, chuyển về “Chờ duyệt thành phẩm”.', 'err'); }
    else toast(ch.length ? `Đã lưu ${ch.length} thay đổi.` : 'Không có gì thay đổi.', ch.length ? 'ok' : '');
    if (ch.includes('date') && c.dsrc === 'demo') c.dsrc = 'local';
    save(); render(); return openContent(c.id);
  }
  if (d.bcv) { UI.bcView = d.bcv; return rr(); }
  if (d.sort) { UI.sortD = UI.sortK === d.sort ? -UI.sortD : 1; UI.sortK = d.sort; return rr(); }
  if (d.clearf) { UI.f[d.clearf] = {}; return rr(); }
  if (d.bulk) {
    const arr = DB.contents.filter((c) => UI.sel.includes(c.id) && isAppr(c.st));
    if (!arr.length) return toast('Không có mục nào đang chờ duyệt trong số đã chọn.', 'err');
    arr.forEach((c) => { c.st = d.bulk === 'ok' ? NEXT[c.st] : 6; }); UI.sel = []; rr();
    return toast(`${d.bulk === 'ok' ? 'Đã duyệt' : 'Đã yêu cầu sửa'} ${arr.length} nội dung.`, 'ok');
  }
  if (d.calv) { UI.cal = d.calv; return rr(); }
  if (d.calch) { UI.calCh = d.calch; return rr(); }
  if (d.wk !== undefined) { const n = Number(d.wk); UI.week = n === 0 ? null : ymd(addD(curWeek(), n * 7)); return rr(); }
  if (d.day) { UI.cal = 'ngay'; UI.day = d.day; return rr(); }
  if (d.gal) { UI.galKind = d.gal; return rr(); }
  if (d.paid) { UI.libPaid = d.paid; return rr(); }
  if (d.right) { const a = DB.assets.find((x) => x.id === d.right); a.right = a.right === 'Đã kiểm tra' ? 'Chưa kiểm tra' : 'Đã kiểm tra'; rr(); return toast(`${a.id}: ${a.right}.`, 'ok'); }
  if (d.scdone) { const s = DB.scenes.find((x) => x.id === d.scdone); s.st = /Xong|Đã/.test(s.st) ? (s.kind === 'Ảnh AI' ? 'Cần tạo' : 'Cần quay') : 'Đã có'; rr(); return toast(`${s.id}: ${s.st}.`, 'ok'); }
  if (d.sctask) { const s = DB.scenes.find((x) => x.id === d.sctask); return taskDraft(s.cd, [[`Quay / làm ${s.id}: ${s.name}`, s.who, s.due]]); }
  if (d.cttask) { const c = DB.contents.find((x) => x.id === d.cttask); return taskDraft(c.cd, [[`${isClip(c) ? 'Dựng' : 'Hoàn thiện'} ${c.id}: ${c.title || c.body || ''}`, c.owner, c.due || c.date]]); }
  if (d.mktask) return taskDraft(d.mktask, [['', '', '']]);
  if (d.plantask) { const p = DB.plans[d.plantask]; return taskDraft(d.plantask, p.rows.map((r) => [`Làm ${r[1]} ${r[0]} cho ${d.plantask} (${r[2] || 'kênh chưa chọn'})`, '', ''])); }
  if (d.pushtask) { const rows = $$('[data-tr]').map((el) => ({ work: $('[data-tw]', el).value, who: $('[data-tp]', el).value, due: $('[data-td]', el).value })).filter((x) => x.work.trim()); rows.forEach((x, i) => DB.tasks.unshift({ id: 'MỚI-' + String(Date.now() + i).slice(-4), dept: 'Marketing', work: x.work, who: x.who || 'Chưa giao', st: 'Chờ đẩy Task OS', due: x.due, cd: d.pushtask, src: 'local' })); save(); closeDr(); render(); return toast(`Đã thêm ${rows.length} việc vào danh sách chờ. Chưa ghi Task OS (cần nối Apps Script).`); }
  if (d.mkplan) { DB.plans[d.mkplan] = { rows: [['Bài Facebook', 10, 'Facebook'], ['Bài Website SEO', 4, 'Website'], ['Clip', 5, 'Facebook, YouTube'], ['Short/Reels', 8, 'TikTok, Facebook'], ['Livestream', 3, 'Livestream'], ['Buổi quay', 2, ''], ['Poster', 5, 'Facebook, Zalo']], src: 'demo', titles: [] }; UI.dtab = 'kh'; return rr(); }
  if (d.addrow) { campPlan(d.addrow).rows.push(['Hạng mục mới', 1, '', '']); save(); return rr(); }
  if (d.delrow) { const [id, i] = d.delrow.split('|'); DB.plans[id].rows.splice(Number(i), 1); return rr(); }
  if (d.addti) { syncPlan(d.addti); DB.plans[d.addti].titles.push(''); return rr(); }
  if (d.delti !== undefined) { const id = route().id; syncPlan(id); DB.plans[id].titles.splice(Number(d.delti), 1); return rr(); }
  if (d.saveplan) { syncPlan(d.saveplan); rr(); return toast('Đã lưu kế hoạch (trên bản thử).', 'ok'); }
  if (d.picktitle) { const ex = DB.contents.filter((c) => c.title); return drawer('Chọn tiêu đề có sẵn', `<p class="sm mute">Tiêu đề đã có trong Bài & Clip và Bài mẫu.</p>${[...ex.map((c) => [c.title, c.id]), ...DB.lib.map((b) => [b.title, b.id])].map(([tt, id], i) => `<label style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)"><input type="checkbox" data-pk="${esc(tt)}"> <span>${esc(tt)} <span class="sm mute">${esc(id)}</span></span></label>`).join('')}`, `<button class="btn" data-pickok="${esc(d.picktitle)}">Thêm vào kế hoạch</button>`); }
  if (d.pickok) { syncPlan(d.pickok); const p = DB.plans[d.pickok]; $$('[data-pk]:checked').forEach((el) => p.titles.push(el.dataset.pk)); closeDr(); rr(); return toast('Đã thêm tiêu đề vào kế hoạch.', 'ok'); }
  if (d.mkdrive) return driveDraft(d.mkdrive);
  if (d.savedrive) { const v = $('#drvId').value.trim(); if (!v) return toast('Dán Folder ID hoặc link thư mục Drive.', 'err'); camp(d.savedrive).drive = v; save(); closeDr(); render(); return toast('Đã lưu kho tư liệu cho chiến dịch.', 'ok'); }
  if (d.newasset !== undefined) { const a = { id: 'TL-' + Date.now().toString(36).slice(-6).toUpperCase(), name: '', kind: 'Ảnh', url: '', prog: '', right: 'Chưa kiểm tra', cd: '' }; drawer('Thêm tư liệu', fieldsHTML([{ k: 'id', l: 'Mã', t: 'ro' }, { k: 'name', l: 'Tên tư liệu', w: 1 }, { k: 'kind', l: 'Loại', t: 'sel', o: ['Ảnh', 'Video', 'Ảnh / video', 'Thiết kế'] }, { k: 'cd', l: 'Chiến dịch', t: 'sel', o: optCamps }, { k: 'url', l: 'Link Drive', w: 1, t: 'url' }, { k: 'prog', l: 'Chương trình' }, { k: 'right', l: 'Quyền sử dụng', t: 'sel', o: ['Chưa kiểm tra', 'Đã kiểm tra'] }], a), `<button class="btn" data-saveasset>Lưu</button>`); $('#dr')._new = a; return; }
  if (d.saveasset !== undefined) { const a = $('#dr')._new; readFields(a); if (!a.name || !a.url) return toast('Cần tên và link Drive.', 'err'); DB.assets.push(a); save(); closeDr(); render(); return toast('Đã thêm tư liệu.', 'ok'); }
  if (d.uselib) { const b = DB.lib.find((x) => x.id === d.uselib); const id = 'ND-T' + String(Date.now()).slice(-5); DB.contents.unshift({ id, cd: b.cd, type: b.kind === 'Mẫu quảng cáo' ? 'Bài Facebook' : b.kind, ch: b.ch, title: b.title + ' (bản mới)', hook: b.hook, cta: b.cta, body: `Dựa trên mẫu ${b.id}. Cấu trúc: ${b.struct}`, st: 3, owner: '', src: 'local', refs: b.id }); save(); closeDr(); render(); openContent(id); return toast(`Đã tạo nội dung mới từ ${b.id}; bài mẫu gốc giữ nguyên.`, 'ok'); }
  if (d.tolib) { const c = DB.contents.find((x) => x.id === d.tolib); DB.lib.push({ id: 'BM-' + Date.now().toString(36).slice(-6).toUpperCase(), kind: c.type, title: c.title || c.body, hook: c.hook || '', cta: c.cta || '', struct: '', ch: c.ch, cd: c.cd, aud: '', paid: false, why: 'Chưa phân tích', lesson: '', m: c.perf ? { reach: c.perf.reach, clicks: c.perf.clicks, leads: c.perf.leads, book: c.perf.book, rev: 0 } : {}, c: 'linear-gradient(135deg,#f0e4da,#d7b9a3)' }); save(); return toast('Đã thêm vào Bài mẫu.', 'ok'); }
  if (d.newlib !== undefined) { UI.f.bc = { st: '13' }; location.hash = 'baiclip'; return toast('Chọn một nội dung đã hoàn thành rồi bấm “Thêm vào Bài mẫu”.'); }
  if (d.newad !== undefined) { const a = { id: 'QC-' + String(Date.now()).slice(-4), cd: d.newad, ct: '', ch: 'Facebook', obj: '', aud: '', geo: '', age: '', day: 0, total: 0, from: '', to: '', cta: '', lp: '', owner: '', st: 0, spent: 0, m: {} }; DB.ads.unshift(a); save(); render(); return openAd(a.id); }
  if (d.savead) { const a = DB.ads.find((x) => x.id === d.savead); readFields(a); save(); render(); openAd(a.id); return toast('Đã lưu đề xuất.', 'ok'); }
  if (d.adsend) { const a = DB.ads.find((x) => x.id === d.adsend); readFields(a); if (!a.total || !a.ct || !a.from) return toast('Cần đủ nội dung, tổng ngân sách và ngày bắt đầu trước khi gửi duyệt.', 'err'); a.st = 3; save(); render(); openAd(a.id); return toast('Đã gửi chị duyệt.', 'ok'); }
  if (d.adok) { const a = DB.ads.find((x) => x.id === d.adok); a.st = 4; save(); render(); if ($('#dr').classList.contains('on')) openAd(a.id); return toast(`${a.id}: đã duyệt ngân sách ${money(a.total)}. Chưa chạy thật vì chưa nối API Ads.`, 'ok'); }
  if (d.newoff !== undefined) { const o = { cd: d.newoff || '', id: '', name: '', kind: 'Giảm %', val: '', who: 'Tất cả', min: '0', pkg: 'Tất cả', from: '', to: '', stack: 'Không', right: 'Cần chị duyệt', st: 'Chưa duyệt', note: '', by: 'Chị', lid: '', url: '' }; drawer('Thêm ưu đãi', fieldsHTML(OFF_F, o), `<button class="btn" data-saveoff="">Lưu ưu đãi</button>`); $('#dr')._new = o; return; }
  if (d.saveoff !== undefined) { const o = d.saveoff ? DB.offers.find((x) => x.id === d.saveoff) : $('#dr')._new; readFields(o); if (!o.id || !o.name) return toast('Cần mã và tên ưu đãi.', 'err'); if (!d.saveoff) { if (DB.offers.some((x) => x.id === o.id)) return toast('Mã này đã có.', 'err'); DB.offers.push(o); } save(); closeDr(); render(); return toast('Đã lưu ưu đãi (trên bản thử).', 'ok'); }
  if (d.showal) return drawer('Cảnh báo của chiến dịch', alertList(alerts(d.showal)));
  if (d.reset !== undefined) { if (t.dataset.sure) { localStorage.removeItem(KEY); location.reload(); } else { t.dataset.sure = 1; t.textContent = 'Bấm lần nữa để khôi phục'; } return; }
  if (d.savenote) { const v = $('#noteTx').value.trim(); if (!v) return; (UI.notes[d.savenote] = UI.notes[d.savenote] || []).push({ t: v, at: new Date().toLocaleString('vi-VN') }); save(); render(); openNotes(d.savenote); return toast('Đã ghi góp ý.', 'ok'); }
  if (d.delnote) { const [k, i] = d.delnote.split('|'); UI.notes[k].splice(Number(i), 1); if (!UI.notes[k].length) delete UI.notes[k]; save(); render(); return openNotes(k); }
});
function syncPlan(id) {
  const p = DB.plans[id]; if (!p) return;
  $$('[data-pr]').forEach((el) => { const [i, j] = el.dataset.pr.split('|').map(Number); if (p.rows[i]) p.rows[i][j] = j === 1 ? Number(el.value || 0) : el.value; });
  $$('[data-pt]').forEach((el) => { p[el.dataset.pt] = el.value; });
  $$('[data-ti]').forEach((el) => { p.titles[Number(el.dataset.ti)] = el.value; });
  save();
}
function taskDraft(cd, rows) {
  drawer(`Tạo việc cho ${esc(cd || 'nhân sự')}`, `<p class="note">Việc sẽ vào danh sách “Chờ đẩy Task OS” trong bản thử. Khi nối Apps Script, việc ghi thẳng vào Task OS · Bảng việc, Bộ phận Marketing, cột Mã dự án = ${esc(camp(cd)?.proj || '—')}, ghi chú “Chiến dịch ${esc(cd)}”.</p>
    ${rows.map(([w, p, dd], i) => `<div data-tr class="fld" style="border-bottom:1px solid var(--line);padding-bottom:12px;margin-bottom:12px"><label class="w">Công việc<input data-tw value="${esc(w)}"></label><label>Người làm<select data-tp>${PEOPLE.map((x) => `<option${x === p ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label>Hạn<input type="date" data-td value="${esc(dd || '')}"></label></div>`).join('')}`,
    `<button class="btn" data-pushtask="${esc(cd)}">Thêm ${rows.length} việc</button>`);
}
function driveDraft(id) {
  const c = camp(id);
  drawer(`Kho tư liệu · ${esc(c.id)}`, `<p class="note">Tạo thư mục tự động cần nối Apps Script (Drive API). Khi nối: tạo “${esc(c.id)} · ${esc(c.name)}” với 9 thư mục con, lưu Folder ID vào cột Google Drive Folder ID; nếu đã có thư mục cùng tên thì dùng lại.</p>
    <h3>Trong lúc chờ, chị dán link thư mục có sẵn</h3><div class="fld"><label class="w">Folder ID hoặc link Drive<input id="drvId" placeholder="https://drive.google.com/drive/folders/…"></label></div>`,
    `<button class="btn" data-savedrive="${esc(id)}">Lưu kho tư liệu</button><button class="btn ai" data-ai="Tạo thư mục Drive tự động|cần Apps Script">Tạo tự động</button>`);
}
function openOffer(id) { const o = DB.offers.find((x) => x.id === id); drawer(`${esc(o.name)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(o.id)} ${S('that')}</div>`, `<p class="note">Gắn ưu đãi với sản phẩm (Product OS) hoặc chiến dịch, và dán link trang sản phẩm / trang đặt để Sale, nội dung, quảng cáo dùng đúng link.</p>${fieldsHTML(OFF_F, o)}`, `<button class="btn" data-saveoff="${esc(id)}">Lưu</button>`); }
function openNotes(k) {
  const arr = UI.notes[k] || [];
  drawer(`Góp ý: ${esc(UI.tt[k] || $(`[data-tt="${k}"]`)?.textContent || k)}`, `${arr.length ? arr.map((n, i) => `<div class="note" style="display:flex;gap:10px"><div style="flex:1">${esc(n.t)}<div class="sm" style="opacity:.7">${esc(n.at)}</div></div><button class="btn sm gh" data-delnote="${k}|${i}">Bỏ</button></div>`).join('') : '<p class="mute sm">Chưa có góp ý cho phần này.</p>'}
    <div class="fld"><label class="w">Chị muốn sửa gì ở phần này?<textarea id="noteTx" placeholder="Ví dụ: bỏ cột Owner, thêm cột Ngân sách, đổi thứ tự…"></textarea></label></div><p class="sm mute">Tên phần có thể sửa trực tiếp: bấm vào tiêu đề có viền chấm khi đang ở Chế độ chỉnh.</p>`,
    `<button class="btn" data-savenote="${k}">Lưu góp ý</button>`);
}
function allNotes() {
  const L = Object.entries(UI.notes).flatMap(([k, a]) => a.map((n) => `• [${UI.tt[k] || k}] ${n.t}`));
  const tt = Object.entries(UI.tt).map(([k, v]) => `• Đổi tên phần ${k} thành “${v}”`);
  const txt = ['GÓP Ý BẢN THỬ PHÒNG MARKETING', ...L, ...tt].join('\n');
  drawer('Tất cả góp ý', L.length || tt.length ? `<pre style="white-space:pre-wrap;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;font:14px/1.6 inherit">${esc(txt)}</pre>` : '<p class="mute">Chưa có góp ý nào. Bật Chế độ chỉnh, bấm nút vàng ở từng phần để ghi.</p>', `<button class="btn" id="cpNotes">Chép để gửi em</button>`);
  const b = $('#cpNotes'); if (b) b.onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Đã chép. Chị dán vào tin nhắn gửi em.', 'ok'); } catch (e) { toast('Trình duyệt chặn chép, chị bôi đen đoạn trên để chép.', 'err'); } };
}
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.f) { const [g, k] = el.dataset.f.split('.'); UI.f[g] = Object.assign({}, UI.f[g], { [k]: el.value }); save(); clearTimeout(window._ft); window._ft = setTimeout(() => { const pos = el.selectionStart; const id = el.dataset.f; render(); const n = $(`[data-f="${id}"]`); if (n && n.type === 'search') { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, el.type === 'search' ? 250 : 0); }
  if (el.dataset.libsort !== undefined) { UI.libSort = el.value; rr(); }
  if (el.dataset.prodadd !== undefined && el.value) { const ctx = el.dataset.prodadd; const arr = prodCtx(ctx); if (arr && !arr.includes(el.value)) arr.push(el.value); return prodRefresh(ctx); }
  if (el.dataset.doc) { const [id, i, k] = el.dataset.doc.split('|'); camp(id).docs[+i][k] = el.value; save(); }
  if (el.dataset.sc) { const [id, i, k] = el.dataset.sc.split('|'); const c = DB.contents.find((x) => x.id === id); c.scenes[+i][k] = el.value; save(); }
  if (el.dataset.fw) { const [i, k] = el.dataset.fw.split('|').map(Number); DB.readFw[i][k] = el.value; save(); }
  if (el.dataset.aj) { const [i, k] = el.dataset.aj.split('|'); aiJobs()[+i][k] = el.type === 'checkbox' ? el.checked : el.value; save(); }
  if (el.dataset.aiP) { UI.ai = UI.ai || {}; $$('[data-ai-p]').forEach((s) => { UI.ai[s.dataset.aiP] = s.value; }); save(); toast('Đã lưu lựa chọn AI.', 'ok'); }
  if (el.dataset.sd) { const [i, dd] = el.dataset.sd.split('|').map(Number); const s = DB.sched[i]; s.days = el.checked ? [...new Set([...s.days, dd])] : s.days.filter((x) => x !== dd); rr(); }
  if (el.dataset.stime !== undefined) { DB.sched[Number(el.dataset.stime)].time = el.value; save(); }
  if (el.dataset.sn !== undefined) { DB.sched[Number(el.dataset.sn)].n = Number(el.value || 0); rr(); }
  if (el.dataset.setday !== undefined) { UI.day = el.value; rr(); }
});
document.addEventListener('focusout', (e) => { const el = e.target; if (el.dataset && el.dataset.tt) { const v = el.textContent.trim(); if (v) { UI.tt[el.dataset.tt] = v; save(); } } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDr(); if (e.key === 'Enter' && e.target.dataset && e.target.dataset.tt) { e.preventDefault(); e.target.blur(); } if (e.key === 'Enter' && e.target.matches('[data-go],.lc')) e.target.click(); });
/* kéo thả */
let dragId = null;
document.addEventListener('dragstart', (e) => { const t = e.target.closest('[data-drag]'); if (!t) return; dragId = t.dataset.drag; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) {} });
document.addEventListener('dragover', (e) => { const z = e.target.closest('[data-drop],[data-col]'); if (!z || !dragId) return; e.preventDefault(); $$('.over').forEach((x) => x.classList.remove('over')); z.classList.add('over'); });
document.addEventListener('dragleave', (e) => { const z = e.target.closest('[data-drop],[data-col]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
document.addEventListener('drop', (e) => {
  const z = e.target.closest('[data-drop],[data-col]'); if (!z || !dragId) return; e.preventDefault();
  const c = DB.contents.find((x) => x.id === dragId); dragId = null; if (!c) return;
  if (z.dataset.col !== undefined) { c.st = Number(z.dataset.col); rr(); return toast(`${c.id} → ${WF[c.st]}`, 'ok'); }
  const old = c.date; c.date = z.dataset.drop; if (z.dataset.dropch) c.ch = z.dataset.dropch; if (c.dsrc === 'demo') c.dsrc = 'local';
  if (!c.time) c.time = (DB.sched.find((s) => s.ch === c.ch) || {}).time || '';
  rr(); toast(`${c.id}: dời ${old ? vd(old) : 'chưa có ngày'} → ${vd(c.date)} ${c.time}`, 'ok');
});
$('#ov').onclick = closeDr; $('#drX').onclick = closeDr;
$('#edBtn').onclick = () => { UI.edit = !UI.edit; rr(); toast(UI.edit ? 'Chế độ chỉnh: bấm nút vàng ở từng phần để ghi góp ý, bấm tiêu đề để đổi tên.' : 'Đã tắt chế độ chỉnh.'); };
$('#fab').onclick = allNotes; $('#allNotes').onclick = allNotes;
addEventListener('hashchange', () => { if (route().v !== 'cd') UI.dtab = 'tt'; closeDr(); render(); scrollTo(0, 0); });
render();
}

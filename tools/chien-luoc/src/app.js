/* Hỏi lại ngay trên trang thay confirm(): khung trình duyệt trong app Claude, iPad có khi chặn confirm() nên nút bấm không ăn. */
function ask(msg, ok = 'Đồng ý') {
  return new Promise((res) => {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(30,20,15,.45);display:flex;align-items:center;justify-content:center;padding:16px';
    el.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:440px;width:100%;padding:18px 18px 14px;box-shadow:0 10px 40px rgba(0,0,0,.25);font:inherit;color:#2b1d1a"><div class="askm" style="font-weight:600;font-size:16px;white-space:pre-wrap;margin-bottom:14px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn gh" data-no>Thôi</button><button type="button" class="btn" data-ok></button></div></div>';
    el.querySelector('.askm').textContent = String(msg); el.querySelector('[data-ok]').textContent = ok;
    const fin = (v) => { el.remove(); res(v); };
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-no]')) fin(false); else if (e.target.closest('[data-ok]')) fin(true); });
    document.body.appendChild(el); el.querySelector('[data-ok]').focus();
  });
}
/* Phòng Chiến lược · noibo. Đọc Strategy OS, Task OS (qua noibo), lưu thay đổi trên web, Sheets nhận theo đợt 10 phút. */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'chienluoc-api.php';
const SHEET = 'https://docs.google.com/spreadsheets/d/1g1CBB5bW-XRzz4LMAOZchw2-w5eqjiw5M7Y0EUawMmA/edit#gid=';
const GID = { strat: 1531606414, proj: 605953742, idea: 2026121601 };
const TASKSHEET = 'https://docs.google.com/spreadsheets/d/1mg4gyCZ2GtAM0qPh2VRbarT777HjBY8k8R1nAKLaYuY/edit';
let CSRF = '', ME = { name: '', by: '', chi: false };
let RAW = null, STORE = { state: {}, queue: [], log: [], last: null }, MKT = { products: [], camps: [], reqs: [] }, AT = 0;
const UI = { per: 'm', off: 0, sub: {}, ph: {}, pjf: 'run', idf: 'open', open: {} };

async function api(a, body, q = '') {
  const r = await fetch(API + '?a=' + a + q, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': CSRF }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' });
  let j = null; try { j = await r.json(); } catch (e) { throw new Error('Máy chủ trả lời lạ (mã ' + r.status + ')'); }
  if (!j.ok) throw new Error(j.error || 'Lỗi');
  return j;
}
/** Gọi api.php của noibo (cùng phiên đăng nhập): sửa việc Task OS, Trọng tâm. */
async function papi(a, body) {
  const r = await fetch('api.php?a=' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': CSRF }, body: JSON.stringify(body), credentials: 'same-origin' });
  const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lời lạ (mã ' + r.status + ')' }));
  if (!j.ok) throw new Error(j.error || 'Lỗi');
  return j;
}
function toast(m, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), err ? 6000 : 3500); }

/* ---------- ngày, số ---------- */
const pdv = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
const TODAY = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
const dm = (d) => d ? d.getDate() + '/' + (d.getMonth() + 1) : '—';
const isoD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const iso = (s) => { const d = pdv(s); return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : ''; };
const num = (v) => Number(String(v ?? '').replace(/[^\d-]/g, '')) || 0;
const money = (n) => !n ? '—' : n >= 1e9 ? (n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ' : n >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu' : n.toLocaleString('vi-VN') + 'đ';
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
/** Tô ý chính (đậm, đỏ đô) cho "Mục tiêu và đầu ra". Có dấu 🔴: tô chữ IN HOA ngay sau dấu, ẩn dấu. Bài chưa có dấu nào: tự tô nhãn đầu dòng ("Mục đích:", "Buổi 1:", "1. TRƯỜNG CŨ"). Luôn esc() từng đoạn trước khi gắn thẻ. */
const keyText = (s) => {
  s = String(s ?? ''); const b = (x) => `<b class="key">${esc(x)}</b>`, tail = (x) => x.split('🔴').map((g, i) => {
    if (!i) return esc(g);
    g = g.replace(/^[\uFE0F\s]+/, '');
    let n = 0; for (const w of g.match(/\S+\s*/g) || []) { if (/\p{Ll}/u.test(w)) break; n += w.length; if (/[:.;!?]\s*$/.test(w) && !/^\d+\.\s*$/.test(w)) break; }
    if (!/\p{Lu}/u.test(g.slice(0, n))) n = (g.match(/^[^:]{2,45}:(?=\s|$)/) || [g])[0].length;
    return b(g.slice(0, n).trimEnd()) + esc(g.slice(g.slice(0, n).trimEnd().length));
  }).join('');
  if (s.includes('🔴')) return s.split('\n').map(tail).join('\n');
  return s.split('\n').map((l) => {
    const m = l.match(/^(\s*[•\-–]?\s*)([^:.]{2,45}:)(?=\s|$)/) || (/\p{Lu}{2}/u.test(l) && l.match(/^(\s*)(\d+\.\s+[^\p{Ll}(]+)/u));
    return m ? esc(m[1]) + b(m[2]) + esc(l.slice(m[0].length)) : esc(l);
  }).join('\n');
};
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const short = (s, n = 80) => (s = String(s || '').replace(/\s+/g, ' ').trim()).length > n ? s.slice(0, n - 1) + '…' : s;
const sv = (s, ic) => `<svg viewBox="0 0 24 24">${ic}</svg>`;
const ICON = '<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>';

/* ---------- phòng ban ---------- */
// 19/12: Task OS đã có bộ phận Nhân sự → giao việc, đếm việc Nhân sự như các phòng khác
const PH = ['Sản phẩm', 'Marketing', 'Sale', 'Vận hành', 'Supply', 'Tài chính', 'Kế hoạch', 'Nhân sự'];
const PH_IC = { 'Sản phẩm': '🎁', Marketing: '📣', Sale: '🤝', 'Vận hành': '🌿', Supply: '📦', 'Tài chính': '💰', 'Kế hoạch': '🗂️', 'Nhân sự': '👥' };
const DEPT_PH = { 'Chăm vườn': 'Vận hành', 'Điều hành': 'Vận hành', 'Vận hành': 'Vận hành', 'Kho & mua hàng': 'Supply', 'Sale': 'Sale', 'Sản phẩm': 'Sản phẩm', 'Marketing': 'Marketing', 'Quản lý': 'Kế hoạch', 'Tài chính': 'Tài chính', 'Kế toán': 'Tài chính' };
const toPh = (d) => DEPT_PH[d] || d || 'Kế hoạch';
// 19/12 chị dặn: dự án chỉ gắn phòng liên quan, không bỏ lên hết các phòng. Ghi ở Strategy OS › Dự án chiến lược, cột "Bộ phận đã phân công".
const ROOMS_ALL = PH.slice();
const roomsOf = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,;\/]/)).map((x) => x.trim()).filter((x) => ROOMS_ALL.includes(x));
/** Phòng hiện ở dự án/chiến lược: phòng liên quan + phòng đã có việc. Chưa gắn phòng nào thì hiện đủ. */
function phShown(key, ts) {
  const id = key.slice(2), p = key[0] === 'p' ? proj(id) : null;
  const own = p ? roomsOf(p.depts) : PROJS.filter((x) => x.sid === id).reduce((a, x) => a.concat(roomsOf(x.depts)), []);
  if (!own.length) return PH.slice();
  return PH.filter((ph) => own.includes(ph) || ts.some((t) => t.ph === ph));
}
const roomChips = (p) => { const a = roomsOf(p.depts); return a.length ? a.map((r) => `<span class="tag x">${PH_IC[r] || '👥'} ${esc(r)}</span>`).join(' ') : '<span class="muted">Chưa gắn phòng</span>'; };
function roomForm(id) {
  const p = proj(id); if (!p) return;
  const own = roomsOf(p.depts);
  modal('Phòng liên quan · ' + esc(id), `<p class="muted sm" style="margin:0 0 8px">Chỉ phòng được chọn mới thấy dự án này trong phòng của mình.</p>
    <div class="chks">${ROOMS_ALL.map((r) => `<label class="chk"><input type="checkbox" name="r" value="${esc(r)}" ${own.includes(r) ? 'checked' : ''}> ${PH_IC[r] || '👥'} ${esc(r)}</label>`).join('')}</div>`, async (el) => {
    const v = [...el.querySelectorAll('input[name=r]:checked')].map((x) => x.value);
    if (!v.length) throw new Error('Chọn ít nhất một phòng');
    await put('projEdit', { code: id, depts: v.join(', ') }, 'Đã lưu phòng liên quan');
  }, 'Lưu');
}
// Bộ phận ghi vào Task OS khi tạo việc cho một phòng (chọn bộ phận có thật trong tab Bộ phận)
function deptsOf(ph) { const all = (RAW.depts || []).map((x) => x['Bộ phận']); const a = all.filter((d) => toPh(d) === ph); return a.length ? a : [ph === 'Kế hoạch' || ph === 'Tài chính' ? 'Quản lý' : ph]; }
function peopleOf(ph) {
  const out = new Set();
  (RAW.depts || []).filter((x) => !ph || toPh(x['Bộ phận']) === ph).forEach((x) => String(x['Nhân sự'] || '').split(/[,;\n]/).forEach((n) => n.trim() && out.add(n.trim())));
  if (!out.size) (RAW.people || []).forEach((p) => p.name && out.add(p.name));
  out.add('Chị Thương');
  return [...out];
}

/* ---------- dữ liệu: Sheets + phần chờ gửi ---------- */
const Q = () => STORE.queue || [];
const qOf = (type, code) => Q().find((q) => q.type === type && q.body.code === code);
const ST = () => STORE.state || {};
let STRATS = [], PROJS = [], TASKS = [], IDEAS = [];
function build() {
  const yrs = ((RAW.strategy || {}).years || []);
  const SDEL = (STORE.state || {}).sdel || {};
  STRATS = yrs.filter((s) => !SDEL[s.id]).map((s) => { const q = qOf('stratEdit', s.id); return { ...s, ...(q ? q.body : {}), pend: q ? Object.keys(q.body).filter((k) => k !== 'code') : [] }; });
  Q().filter((q) => q.type === 'stratAdd').forEach((q) => STRATS.push({ id: q.id, year: q.body.year, name: q.body.name, goal: q.body.goal, target: q.body.target, owner: q.body.owner, quarters: q.body.quarters, status: 'Dự thảo', isNew: true, pend: ['all'], err: q.err }));
  const PDEL = (STORE.state || {}).pdel || {};
  PROJS = (RAW.projects || []).filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || '') && !PDEL[p['Project ID']]).map((p) => {
    const o = { id: p['Project ID'], sid: p['Mã chiến lược'], name: p['Tên dự án chiến lược'], out: p['Mục đích và đầu ra'], kpi: p['KPI'], target: p['Mức mục tiêu'], actual: p['Kết quả thực tế'],
      start: p['Bắt đầu dự kiến'], end: p['Kết thúc dự kiến'], status: p['Trạng thái kế hoạch'], depts: p['Bộ phận đã phân công'], budget: num(p['Ngân sách']), approve: p['Duyệt'], owner: p['Người chủ trì'], pend: [],
      aud: p['Đối tượng'] || '', insight: p['Insight'] || '', msg: p['Thông điệp'] || '', kw: p['Từ khoá'] || '', cta: p['CTA'] || '' };
    const q = qOf('projEdit', o.id); if (q) { Object.assign(o, q.body); o.pend = Object.keys(q.body).filter((k) => k !== 'code'); }
    return o;
  });
  Q().filter((q) => q.type === 'projAdd').forEach((q) => PROJS.push({ id: q.id, sid: q.body.strategy, name: q.body.name, out: q.body.out, kpi: q.body.kpi, target: q.body.target, owner: q.body.owner, start: q.body.start, end: q.body.end, depts: q.body.depts || '', status: 'Dự thảo', approve: 'Chờ duyệt', budget: 0, isNew: true, pend: ['all'], err: q.err }));
  // Vừa gửi Sheets, có mã thật nhưng Sheets chưa đọc lại: vẫn hiện từ bản lưu trên web (state.recent)
  Object.entries(ST().recent || {}).forEach(([id, r]) => { const b = r.body || {};
    if (r.type === 'stratAdd' && !strat(id) && !SDEL[id]) STRATS.push({ id, year: b.year, name: b.name, goal: b.goal, target: b.target, owner: b.owner, quarters: b.quarters, status: 'Dự thảo', pend: [] });
    if (r.type === 'projAdd' && !proj(id) && !PDEL[id]) PROJS.push({ id, sid: b.strategy, name: b.name, out: b.out, kpi: b.kpi, target: b.target, owner: b.owner, start: b.start, end: b.end, depts: b.depts || '', status: 'Dự thảo', approve: 'Chờ duyệt', budget: 0, pend: [] }); });
  TASKS = (RAW.tasks || []).filter((t) => (t['Loại'] === 'Việc giao' || t['Loại'] === 'Chờ duyệt') && !/Đã hủy|Tạm cất/.test(t['Trạng thái'])).map((t) => ({
    id: t['Mã'], kind: t['Loại'], dept: t['Bộ phận'], ph: toPh(t['Bộ phận']), title: t['Công việc'], out: t['Kết quả cần đạt'], who: t['Người làm'], st: t['Trạng thái'], due: pdv(t['Hạn']),
    pj: t['Mã dự án'], note: t['Ghi chú'] || '', ask: t['Cần chị duyệt'] || '' }));
  Q().filter((q) => q.type === 'addTask').forEach((q) => { const f = q.body.fields; TASKS.unshift({ id: q.id, kind: 'Việc giao', dept: f['Bộ phận'], ph: toPh(f['Bộ phận']), title: f['Công việc'], out: f['Kết quả cần đạt'], who: f['Người làm'], st: 'Chưa làm', due: pdv(f['Hạn']), pj: f['Mã dự án'] || '', note: f['Ghi chú'] || '', isNew: true, err: q.err }); });
  IDEAS = (RAW.ideas || []).map((i) => { const q = qOf('ideaUpdate', i['Mã']); return { id: i['Mã'], kind: i['Loại'], text: i['Nội dung'], why: i['Vì sao / cơ hội'], link: i['Liên quan'], st: (q && q.body.status) || i['Trạng thái'] || 'Mới', next: q && q.body.next !== undefined ? q.body.next : i['Bước tiếp'], at: i['Ngày ghi'], by: i['Người ghi'], pend: !!q }; });
  Q().filter((q) => q.type === 'idea').forEach((q) => IDEAS.unshift({ id: q.id, kind: q.body.kind, text: q.body.text, why: q.body.why, link: q.body.link, st: 'Mới', at: q.at, by: q.by, isNew: true }));
}
const strat = (id) => STRATS.find((s) => s.id === id);
const proj = (id) => PROJS.find((p) => p.id === id);
const isDone = (t) => t.kind !== 'Chờ duyệt' && /Hoàn thành/.test(t.st);
const isWait = (t) => !isDone(t) && (t.kind === 'Chờ duyệt' || /Chờ kiểm tra|Chờ duyệt/.test(t.st));
const isLate = (t) => !isDone(t) && !isWait(t) && t.due && t.due < TODAY;
const cnt = (a) => ({ n: a.length, x: a.filter(isDone).length, l: a.filter(isLate).length, w: a.filter(isWait).length });
const nums = (c) => c.n ? `<div class="nums"><span class="num g">${c.x}/${c.n} xong</span>${c.l ? `<span class="num r">${c.l} trễ</span>` : ''}${c.w ? `<span class="num y">${c.w} cần duyệt</span>` : ''}</div>` : '<div class="nums"><span class="num">chưa có việc</span></div>';
const projsOf = (sid) => PROJS.filter((p) => p.sid === sid);
const foldv = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
/** Trọng tâm: theo Mã dự án + Lọc "chỉ: a, b" / "trừ: a, b" (bộ phận, tên việc), giống trang Định hướng. */
function focusTasks(f, ids) {
  const all = ids.concat(ids.flatMap((id) => projsOf(id).map((p) => p.id)));
  let a = TASKS.filter((t) => all.includes(t.pj));
  const m = String(f['Lọc'] || '').match(/^\s*(chỉ|trừ)\s*:\s*(.+)$/i);
  if (m) { const ws = m[2].split(',').map((w) => foldv(w.trim())).filter(Boolean); const hit = (t) => ws.some((w) => foldv(t.dept + ' ' + t.title).includes(w)); a = a.filter((t) => (/^chỉ/i.test(m[1]) ? hit(t) : !hit(t))); }
  return a;
}
const tasksP = (pid) => TASKS.filter((t) => t.pj === pid);
const tasksS = (sid) => { const ids = new Set(projsOf(sid).map((p) => p.id).concat(sid)); return TASKS.filter((t) => ids.has(t.pj)); };
const running = (p) => !/hoàn thành|dừng|hủy/i.test(p.status || '');
/** 23/12 chị dặn: cái đã xong, tạm gác thì không để lẫn trong danh sách đang làm; gom xuống dưới, bấm mới mở. */
const doneFold = (a, row) => a.length ? `<details class="sm" style="margin-top:12px"><summary style="cursor:pointer;padding:8px 0"><b>Đã hoàn thành, tạm dừng · ${a.length}</b></summary>${a.map(row).join('')}</details>` : '';
const waitAp = (p) => /chờ/i.test(p.approve || '') || /dự thảo/i.test(p.status || '');
function pstat(p) {
  const c = cnt(tasksP(p.id));
  if (/hoàn thành/i.test(p.status)) return ['g', 'Hoàn thành'];
  if (/tạm dừng/i.test(p.status)) return ['x', 'Tạm dừng'];
  if (waitAp(p)) return ['y', 'Chờ duyệt'];
  if (c.l >= 4) return ['r', 'Trễ'];
  if (c.l) return ['y', 'Có việc trễ'];
  if (!c.n) return ['x', 'Chưa có việc'];
  return ['g', 'Đúng tiến độ'];
}
/* ---------- ★ Trọng tâm: ghi tab Định hướng web (Loại Trọng tâm), dùng chung với trang Định hướng, Hôm nay, Việc ---------- */
const FOCUS_MAX = 8;
const FOC = () => (RAW.dh || []).filter((x) => x['Loại'] === 'Trọng tâm');
const focIds = () => new Set(FOC().flatMap((f) => String(f['Mã dự án'] || '').split(/[,;\s]+/).filter(Boolean)));
const isFoc = (id) => focIds().has(id);
const inFoc = (pj) => { if (!pj) return false; const f = focIds(); if (f.has(pj)) return true; const p = proj(pj); return !!(p && f.has(p.sid)); };
const byFoc = (a, key = (x) => x.id) => a.slice().sort((x, y) => (inFoc(key(y)) ? 1 : 0) - (inFoc(key(x)) ? 1 : 0));
const star = (id) => id && !String(id).startsWith('NEW-') ? `<button class="star ${isFoc(id) ? 'on' : ''}" data-star="${esc(id)}" title="${isFoc(id) ? 'Bỏ khỏi trọng tâm' : 'Đánh dấu trọng tâm: các phòng thấy việc này được ưu tiên'}" aria-label="Trọng tâm">${isFoc(id) ? '★' : '☆'}</button>` : '';
function campOf(id) { return (MKT.camps || []).find((c) => c['Mã chiến dịch'] === id); }
async function toggleStar(id, btn) {
  const keys = ['Tên', 'Mục tiêu', 'Đơn vị', 'Thực tế', 'Mốc', 'Mã dự án', 'Lọc', 'Ghi chú'];
  const rows = FOC().map((r) => { const o = {}; keys.forEach((k) => (o[k] = r[k] || '')); return o; });
  const on = isFoc(id);
  let out;
  if (on) out = rows.map((r) => ({ ...r, 'Mã dự án': String(r['Mã dự án'] || '').split(/[,;\s]+/).filter((x) => x && x !== id).join(', ') }));
  else {
    if (rows.length >= FOCUS_MAX) return toast(`Đã có ${FOCUS_MAX} trọng tâm. Chị bỏ bớt một cái rồi đánh dấu cái mới nha.`, 1);
    const s = strat(id), p = proj(id), c = campOf(id);
    out = rows.concat([{ 'Tên': s ? s.name : p ? p.name : c ? c['Tên chiến dịch'] : id, 'Mốc': p ? p.end || '' : s ? 'Năm ' + s.year : c ? c['Kết thúc'] || '' : '', 'Mã dự án': id, 'Lọc': '' }]);
  }
  if (on) out = out.filter((r) => String(r['Mã dự án'] || '').trim());
  if (btn) btn.disabled = true;
  try {
    await papi('dhSave', { kind: 'Trọng tâm', rows: out });
    RAW.dh = (RAW.dh || []).filter((r) => r['Loại'] !== 'Trọng tâm').concat(out.map((o) => ({ ...o, 'Loại': 'Trọng tâm' })));
    render(); toast(on ? 'Đã bỏ khỏi trọng tâm' : 'Đã thêm vào trọng tâm · các phòng thấy ★ ở việc liên quan');
  } catch (err) { if (btn) btn.disabled = false; toast(err.message, 1); }
}
const pendTag = () => ''; // chị dặn 18/12: trạng thái lưu, gửi Sheets chỉ hiện ở Quản trị
const cover = (id) => (ST().covers || {})[id];

/* ---------- kỳ ---------- */
function period() {
  const y = TODAY.getFullYear(), m = TODAY.getMonth(), o = UI.off;
  if (UI.per === 'y') return { a: new Date(y + o, 0, 1), b: new Date(y + o, 11, 31), label: 'Năm ' + (y + o), y: y + o };
  if (UI.per === 'q') { const q0 = Math.floor(m / 3) + o, yy = y + Math.floor(q0 / 4), q = ((q0 % 4) + 4) % 4; return { a: new Date(yy, q * 3, 1), b: new Date(yy, q * 3 + 3, 0), label: `Quý ${q + 1}/${yy}`, q: q + 1, y: yy }; }
  const d = new Date(y, m + o, 1); return { a: d, b: new Date(d.getFullYear(), d.getMonth() + 1, 0), label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}` };
}
const pjIn = (p, r) => { const a = pdv(p.start), b = pdv(p.end) || a; if (!a && !b) return false; return (a || b) <= r.b && b >= r.a; };
const tIn = (t, r) => t.due && t.due >= r.a && t.due <= r.b;

/* ---------- khung trang ---------- */
const TABS = [['tongquan', 'Tổng quan'], ['chienluoc', 'Chiến lược'], ['duan', 'Dự án'], ['ytuong', 'Ý tưởng'], ['kho', 'Kho']];
const route = () => { let [v, id] = (location.hash.slice(1) || 'tongquan').split('/'); if (v === 'dieuphoi') v = 'tongquan'; if (v === 'ds') return { v, id: id || '' }; return { v: TABS.some((t) => t[0] === v) ? v : 'tongquan', id: id ? decodeURIComponent(id) : '' }; };
function shell() {
  const r = route(), n = Q().length, er = Q().filter((q) => q.err).length;
  const waitN = TASKS.filter((t) => t.kind === 'Chờ duyệt' && !isDone(t)).length + PROJS.filter((p) => waitAp(p) && running(p)).length;
  return `<div class="top vp-band"><div class="logo vp-name">${sv(0, ICON)}</div><div class="vp-name"><h1>Phòng Chiến lược</h1><small>Chiến lược, dự án và ý tưởng của Vườn Của Ngoại</small></div>
    <div class="r vp-keep"><button class="btn sun sm" id="ideaBtn">💡 Ghi ý tưởng</button></div></div>
    <nav class="tabs vp-tabs">${TABS.map(([k, l]) => `<a href="#${k}" class="${r.v === k ? 'on' : ''}">${l}${k === 'tongquan' && waitN ? `<span class="n">${waitN}</span>` : ''}</a>`).join('')}</nav>
    <div id="view">${view(r)}</div>`;
}
function view(r) {
  if (r.v === 'chienluoc') return r.id ? vStrat(r.id) : vStrats();
  if (r.v === 'duan') return r.id ? vProj(r.id) : vProjs();
  if (r.v === 'ytuong') return vIdeas();
  if (r.v === 'kho') return vKho();
  if (r.v === 'ds') return vList(r.id);
  return vHome();
}
function render() { build(); $('#app').innerHTML = shell(); }

/* ---------- Tổng quan ---------- */
function vHome() {
  const dh = RAW.dh || [], dir = dh.find((x) => x['Loại'] === 'Định hướng'), kpis = dh.filter((x) => x['Loại'] === 'KPI'), focus = dh.filter((x) => x['Loại'] === 'Trọng tâm').slice(0, FOCUS_MAX);
  const r = period();
  const ps = PROJS.filter((p) => pjIn(p, r) && running(p));
  const ts = TASKS.filter((t) => tIn(t, r)), c = cnt(ts);
  const full = ps.filter((p) => p.owner && p.kpi && p.start && p.end).length;
  const kpiSrc = UI.per === 'y' ? STRATS.filter((x) => String(x.year) === String(r.y)) : ps, kpiRep = [kpiSrc.filter((x) => String(x.actual || '').trim()).length, kpiSrc.length];
  const qm = r.q ? STRATS.filter((s) => String(s.year) === String(r.y)).map((s) => [s, String(s.quarters || '').split(/\n|→/).map((x) => x.trim()).find((l) => new RegExp('^(Q|Quý\\s*)' + r.q + '\\b', 'i').test(l))]).filter((x) => x[1]) : [];
  const waits = TASKS.filter((t) => t.kind === 'Chờ duyệt' && !isDone(t)), wp = PROJS.filter((p) => waitAp(p) && running(p));
  const byS = {}; ps.forEach((p) => (byS[p.sid || '—'] = byS[p.sid || '—'] || []).push(p));
  const open = TASKS.filter((t) => !isDone(t));
  const camps = (MKT.camps || []).filter((cp) => { const a = pdv(cp['Bắt đầu']), b = pdv(cp['Kết thúc']) || a; return a ? a <= r.b && b >= r.a : ps.some((p) => p.id === cp['Mã dự án']); });
  // 18/12: hàng ô chỉ số màu như Phòng Sale (assets/phong.css)
  const yr = String(r.y || r.a.getFullYear());
  const tiles = [['🧭', STRATS.filter((x) => String(x.year) === yr).length, 'Chiến lược năm ' + yr, '#ds/strat', 1], ['🚀', PROJS.filter(running).length, 'Dự án đang chạy', '#ds/run', 3],
    ['✍️', waits.length + wp.length, 'Chờ chị duyệt', '#ds/wait', 8], ['⏰', open.filter(isLate).length, 'Việc trễ hạn', '#ds/late', 9],
    ['📣', camps.length, 'Chiến dịch trong ' + r.label.toLowerCase(), '#ds/camp', 5], ['💡', IDEAS.filter((i) => /Mới|Đang cân nhắc/.test(i.st)).length, 'Ý tưởng chờ xem', '#ds/idea', 7]];
  return `<div class="vp-tiles">${tiles.map(([ic, n, l, h, c]) => `<a class="vp-tile vc${c} ${n ? '' : 'zero'}" href="${h}"><span class="ic">${ic}</span><b>${n}</b><span class="tn">${esc(l)}</span></a>`).join('')}</div>
  <div class="box">
    ${dir ? `<div class="dir"><div class="k">Định hướng năm</div><h3>${esc(dir['Tên'])}</h3>${dir['Ghi chú'] ? `<p>${esc(dir['Ghi chú'])}</p>` : ''}</div>` : ''}
    ${kpis.length ? `<div class="sech"><h2>KPI chính</h2></div><div class="g4">${kpis.slice(0, 4).map((k) => `<div class="kc vc${[5, 3, 8, 7][kpis.indexOf(k) % 4]}"><div class="n">${esc(k['Tên'])}</div><div class="v">${/^\d{7,}$/.test(String(k['Mục tiêu'] || '')) ? money(num(k['Mục tiêu'])) : esc(k['Mục tiêu'] || '—')}</div><div class="u">${esc(k['Đơn vị'] || '')}${k['Thực tế'] ? ` · <b class="green">đạt ${esc(k['Thực tế'])}</b>` : ' · chưa báo cáo'}</div></div>`).join('')}</div>` : ''}
    ${focus.length ? `<div class="sech"><h2>★ Trọng tâm hiện tại</h2><span class="muted sm">Bấm ☆ ở chiến lược, dự án, chiến dịch để thêm, bỏ</span></div>${focus.map((f) => { const ids = String(f['Mã dự án'] || '').split(/[,;\s]+/).filter(Boolean); const cc = cnt(focusTasks(f, ids));
      return `<a class="row" href="${campOf(ids[0]) ? '#chienluoc' : '#' + (/-S\d+$/.test(ids[0] || '') ? 'chienluoc' : 'duan') + '/' + esc(ids[0] || '')}"><div class="ic">★</div><div class="t"><b>${esc(f['Tên'])}</b>${nums(cc)}</div>${f['Mốc'] ? `<span class="tag">${esc(f['Mốc'])}</span>` : ''}</a>`; }).join('')}` : ''}
  </div>
  ${coordBox()}
  <div class="box">
    <div class="sech"><h2>Theo kỳ</h2><div class="per"><div class="seg">${[['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']].map(([k, l]) => `<button data-per="${k}" class="${UI.per === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="nav"><button data-off="-1" aria-label="Kỳ trước">‹</button><b>${r.label}</b><button data-off="1" aria-label="Kỳ sau">›</button></div></div></div>
    <div class="g3">
      <div class="kc"><div class="n">Việc xong trong kỳ</div><div class="v ${c.n && c.x === c.n ? 'g' : ''}">${c.n ? pct(c.x, c.n) + '%' : '—'}</div><div class="u">${c.x}/${c.n} việc có hạn trong kỳ${c.l ? ` · <b class="red">${c.l} trễ</b>` : ''}</div></div>
      <div class="kc"><div class="n">KPI đã báo cáo</div><div class="v ${kpiRep[0] ? '' : 'x'}">${kpiRep[1] ? kpiRep[0] + '/' + kpiRep[1] : '—'}</div><div class="u">${UI.per === 'y' ? 'chiến lược' : 'dự án'} trong kỳ đã ghi đạt được bao nhiêu (bảng KPI bên dưới)</div></div>
      <div class="kc"><div class="n">Dự án đủ thông tin</div><div class="v">${ps.length ? full + '/' + ps.length : '—'}</div><div class="u">Có người chủ trì, KPI, ngày bắt đầu, kết thúc</div></div>
    </div>
    <div class="sech"><h2>Việc trong kỳ theo phòng <small>${c.n} việc có hạn trong ${esc(r.label.toLowerCase())}</small></h2></div>
    ${c.n ? `<div class="mxw"><table class="mx kt"><thead><tr><th>Phòng</th><th>Việc</th><th>Xong</th><th>Trễ</th><th>Chờ duyệt</th></tr></thead><tbody>${PH.map((ph) => { const a = ts.filter((t) => t.ph === ph); if (!a.length) return ''; const k = cnt(a);
      return `<tr class="click" data-kph="${esc(ph)}"><td>${PH_IC[ph]} ${ph} ${UI.kph === ph ? '▾' : '›'}</td><td>${k.n}</td><td class="green">${k.x}</td><td class="${k.l ? 'red' : ''}">${k.l || ''}</td><td>${k.w || ''}</td></tr>${UI.kph === ph ? `<tr><td colspan="5">${taskList(a, true)}</td></tr>` : ''}`; }).join('')}</tbody></table></div>` : '<div class="empty">Không có việc nào có hạn trong kỳ này.</div>'}
    <div class="sech"><h2>KPI trong kỳ <small>${r.y && UI.per === 'y' ? 'chiến lược năm' : 'dự án chạy trong kỳ'}</small></h2></div>
    ${kpiRows(r)}
    ${qm.length ? `<div class="sech"><h2>Mốc quý cần đạt</h2></div>${qm.map(([s, l]) => `<a class="row" href="#chienluoc/${esc(s.id)}"><div class="ic">🚩</div><div class="t"><b>${esc(l.replace(/^(Q|Quý\s*)\d\s*[:·–-]?\s*/i, ''))}</b><small>${esc(s.id)} · ${esc(short(s.name, 50))}</small></div></a>`).join('')}` : ''}
    <div class="sech"><h2>Đang chạy trong kỳ <small>${ps.length} dự án</small></h2></div>
    ${Object.keys(byS).length ? Object.entries(byS).map(([sid, a]) => { const s = strat(sid); return `<div class="row"><div class="ic">🧭</div><div class="t"><b>${esc(s ? s.name : 'Chưa gắn chiến lược')}</b><div class="chips" style="margin-top:6px">${a.map((p) => { const st = pstat(p); return `<a class="chip" href="#duan/${esc(p.id)}">${esc(short(p.name, 40))} <span class="tag ${st[0]}">${st[1]}</span></a>`; }).join('')}</div></div></div>`; }).join('') : '<div class="empty">Chưa có dự án nào có ngày rơi vào kỳ này.</div>'}
    ${camps.length ? `<div class="sech"><h2>Chiến dịch Marketing trong kỳ <small>${camps.length}</small></h2></div>${byFoc(camps, (c) => c['Mã chiến dịch']).map((cp) => `<div class="row ${isFoc(cp['Mã chiến dịch']) ? 'foc' : ''}">${star(cp['Mã chiến dịch'])}<div class="ic">📣</div><div class="t"><b>${esc(cp['Tên chiến dịch'] || cp['Mã chiến dịch'])}</b><small>${esc(cp['Mã chiến dịch'])}${cp['Mã dự án'] ? ' · ' + esc(cp['Mã dự án']) : ''}${cp['Bắt đầu'] ? ' · ' + esc(cp['Bắt đầu']) + (cp['Kết thúc'] ? ' – ' + esc(cp['Kết thúc']) : '') : ''}</small></div><span class="tag">${esc(cp['Trạng thái'] || cp['Tình trạng'] || '—')}</span></div>`).join('')}` : ''}
  </div>
  <div class="box">
    <div class="sech"><h2>Cần chị xử lý <small>${waits.length + wp.length}</small></h2><a class="lnk" href="${TASKSHEET}" target="_blank" rel="noopener">Mở Task OS ↗</a></div>
    ${waits.length + wp.length ? wp.map((p) => `<a class="row" href="#duan/${esc(p.id)}"><div class="ic">📁</div><div class="t"><b>${esc(p.name)}</b><small>Dự án ${esc(p.id)} chờ duyệt${p.budget ? ' · ngân sách ' + money(p.budget) : ''}</small></div><span class="tag y">Duyệt dự án</span></a>`).join('') +
      waits.slice(0, UI.open.w ? 99 : 6).map((t) => `<div class="row"><div class="ic">📝</div><div class="t"><b>${esc(t.title)}</b><small>${esc(t.ask || t.out || '')}${t.pj ? ' · ' + esc(t.pj) : ''}</small></div><span class="tag y">${esc(t.dept || '')}</span></div>`).join('') +
      (waits.length > 6 && !UI.open.w ? `<button class="lnk" data-more="w">Xem thêm ${waits.length - 6}</button>` : '') : '<div class="empty">Không có việc chờ chị.</div>'}
    <p class="muted sm" style="margin:8px 0 0">Duyệt việc chờ ở ô "Chờ chị duyệt" trang Hôm nay. Duyệt dự án và ngân sách chị ghi trong Strategy OS, ở đây không tự duyệt.</p>
  </div>
  <div class="box">
    <div class="sech"><h2>Tình trạng các phòng</h2><span class="muted sm">việc đang mở · trễ</span></div>
    ${PH.map((ph) => { const a = open.filter((t) => t.ph === ph), l = a.filter(isLate).length, mx = Math.max(1, ...PH.map((x) => open.filter((t) => t.ph === x).length));
      return `<div class="dept"><b>${PH_IC[ph]} ${ph}</b><div class="bar ${l > 3 ? 'r' : l ? 'y' : ''}"><i style="width:${pct(a.length, mx)}%"></i></div><span class="sm">${a.length} mở${l ? ` · <b class="red">${l} trễ</b>` : ''}</span></div>`; }).join('')}
  </div>`;
}

/** KPI theo kỳ: năm → KPI các chiến lược năm đó; quý, tháng → KPI các dự án có ngày rơi vào kỳ. */
function kpiRows(r) {
  const rows = UI.per === 'y'
    ? byFoc(STRATS.filter((s) => String(s.year) === String(r.y))).map((s) => [s.id, '#chienluoc/' + s.id, s.name, s.kpi || s.goal, s.target, s.actual, 'Năm ' + s.year, s.pend.includes('actual')])
    : byFoc(PROJS.filter((p) => pjIn(p, r) && !p.isNew)).map((p) => [p.id, '#duan/' + p.id, p.name, p.kpi || p.out, p.target, p.actual, [p.start, p.end].filter(Boolean).join(' – '), p.pend.includes('actual')]);
  if (!rows.length) return '<div class="empty">Không có KPI nào trong kỳ này.</div>';
  return `<div class="mxw"><table class="mx kt kpit"><thead><tr><th></th><th>${UI.per === 'y' ? 'Chiến lược' : 'Dự án'}</th><th>KPI · đo bằng gì</th><th>Cần đạt</th><th>Đạt được</th></tr></thead><tbody>${rows.map(([id, h, n, k, t, a, d]) =>
    `<tr><td>${star(id)}</td><td><a class="plain" href="${h}"><b>${esc(short(n, 46))}</b></a><br><small class="muted">${esc(id)}${d ? ' · ' + esc(d) : ''}</small></td><td>${esc(short(k, 90) || '—')}</td><td>${esc(short(t, 70) || '—')}</td><td>${a ? `<span class="green">${esc(short(a, 60))}</span><br>` : ''}<button class="lnk" data-kpirep="${esc(id)}">${a ? 'Sửa báo cáo' : '+ Báo cáo'}</button></td></tr>`).join('')}</tbody></table></div>`;
}
/** Báo cáo KPI đạt được: ghi cột Kết quả thực tế (dự án) hoặc Thực tế (chiến lược) trong Strategy OS, qua hàng chờ. */
function kpiReport(id) {
  const s = strat(id), p = proj(id), o = s || p; if (!o) return;
  modal('Báo cáo KPI · ' + esc(short(o.name, 50)), `<dl class="kv"><dt>KPI</dt><dd>${esc((s ? o.kpi || o.goal : o.kpi || o.out) || '—')}</dd><dt>Cần đạt</dt><dd>${esc(o.target || '—')}</dd></dl>
    <label>Đã đạt được bao nhiêu<textarea name="actual" rows="3" placeholder="Ví dụ: 12/50 trường đã đặt lịch · cập nhật ${new Date().toLocaleDateString('vi-VN')}">${esc(o.actual || '')}</textarea></label>
    <p class="muted sm" style="margin:0">Ghi vào Strategy OS (${s ? 'Chiến lược năm' : 'Dự án chiến lược'}). Lưu trên web ngay, Sheets nhận theo đợt.</p>`, async (el) => {
    await put(s ? 'stratEdit' : 'projEdit', { code: id, actual: fv(el, 'actual') }, 'Đã lưu báo cáo KPI');
  }, 'Lưu báo cáo');
}

/** Hàng chờ AI: các việc Người làm = Trợ lý AI (tạo bằng nút ✦ Nhờ AI). */
function aiQueue() {
  const a = TASKS.filter((t) => /Trợ lý AI/i.test(t.who || ''));
  if (!a.length) return '';
  const open = a.filter((t) => !isDone(t));
  return `<div class="sech"><h2>✦ Hàng chờ AI <small>${open.length} chưa xong · ${a.length - open.length} xong</small></h2></div>${a.slice(0, UI.open.ai ? 60 : 5).map((t) => `<div class="row"><div class="ic">✦</div><div class="t"><b>${esc(t.title)} ${t.isNew ? pendTag(1, t.err) : ''}</b><small>${esc(t.pj || '')}${t.out ? ' · ' + esc(short(t.out, 90)) : ''}</small></div><span class="tag ${isDone(t) ? 'g' : /Chờ kiểm tra/.test(t.st) ? 'y' : 'x'}">${esc(t.st || 'Chưa làm')}</span></div>`).join('')}${a.length > 5 && !UI.open.ai ? `<button class="lnk" data-more="ai">Xem hết ${a.length}</button>` : ''}`;
}

/* ---------- Danh sách khi bấm 6 ô số ở Tổng quan (18/12: mỗi ô mở đúng danh sách của nó) ---------- */
function vList(k) {
  const r = period(), yr = String(r.y || r.a.getFullYear()), back = '<a class="back" href="#tongquan">‹ Tổng quan</a>';
  const box = (title, n, body) => `<div class="box">${back}<div class="sech"><h2>${title} <small>${n}</small></h2></div>${n ? body : '<div class="empty">Không có mục nào.</div>'}</div>`;
  const sRow = (s) => { const ps = projsOf(s.id); return `<a class="row ${isFoc(s.id) ? 'foc' : ''}" href="#chienluoc/${esc(s.id)}">${star(s.id)}<div class="ic">🧭</div><div class="t"><b>${esc(s.name)}</b><small>${esc(s.id)} · ${ps.length} dự án · ${esc(s.owner || 'chưa có người phụ trách')}</small>${nums(cnt(tasksS(s.id)))}</div><span class="tag ${/duyệt|chạy/i.test(s.status) ? 'g' : 'x'}">${esc(s.status || '—')}</span>${racts('st', s)}</a>`; };
  if (k === 'strat') { const a = STRATS.filter((x) => String(x.year) === yr); return box('Chiến lược năm ' + esc(yr), a.length, byFoc(a).map(sRow).join('')); }
  if (k === 'run') { const a = PROJS.filter(running); return box('Dự án đang chạy', a.length, byFoc(a).map(pjRow).join('')); }
  if (k === 'wait') {
    const wt = TASKS.filter((t) => t.kind === 'Chờ duyệt' && !isDone(t)), wp = PROJS.filter((p) => waitAp(p) && running(p));
    return box('Chờ chị duyệt', wt.length + wp.length, `${wp.length ? `<div class="sech"><h2>Dự án chờ duyệt <small>${wp.length}</small></h2></div>${wp.map(pjRow).join('')}` : ''}
      ${wt.length ? `<div class="sech"><h2>Việc, đề xuất chờ duyệt <small>${wt.length}</small></h2></div>${wt.map(editRow).join('')}` : ''}
      <p class="muted sm">Duyệt dự án, ngân sách chị ghi trong Strategy OS; việc chờ duyệt chị duyệt ở ô "Chờ chị duyệt" trang Hôm nay.</p>`);
  }
  if (k === 'late') {
    const a = TASKS.filter((t) => !isDone(t) && isLate(t)).sort((x, y) => (x.due || 0) - (y.due || 0));
    return box('Việc trễ hạn', a.length, PH.map((ph) => { const b = a.filter((t) => t.ph === ph); return b.length ? `<div class="sech"><h2>${PH_IC[ph]} ${ph} <small>${b.length}</small></h2></div>${b.map(editRow).join('')}` : ''; }).join('') + (a.some((t) => !PH.includes(t.ph)) ? `<div class="sech"><h2>Khác</h2></div>${a.filter((t) => !PH.includes(t.ph)).map(editRow).join('')}` : '') + '<p class="muted sm">Sửa người làm, hạn, tình trạng rồi bấm Lưu từng dòng.</p>');
  }
  if (k === 'camp') {
    const ps = PROJS.filter((p) => pjIn(p, r) && running(p));
    const a = (MKT.camps || []).filter((cp) => { const x = pdv(cp['Bắt đầu']), y = pdv(cp['Kết thúc']) || x; return x ? x <= r.b && y >= r.a : ps.some((p) => p.id === cp['Mã dự án']); });
    return box('Chiến dịch trong ' + esc(r.label.toLowerCase()), a.length, a.map(campCard).join('') + '<p class="muted sm">Chiến dịch lấy từ Phòng Marketing. <a href="marketing.php" target="_blank" rel="noopener">Mở Phòng Marketing ↗</a></p>');
  }
  if (k === 'idea') { UI.idf = 'open'; return vIdeas(); }
  return box('Danh sách', 0, '');
}

/* ---------- Chiến lược ---------- */
/** Nút Sửa, Xoá ngay trên dòng (chị dặn 23/12), chỉ chị thấy. Dự án/chiến lược mới chưa có mã thì chỉ xoá được. */
function racts(k, o) { return ME.chi ? `<span class="racts">${o.isNew ? '' : `<button class="btn gh sm" data-rowedit="${k}|${esc(o.id)}">Sửa</button>`}<button class="btn gh sm" data-${k}del="${esc(o.id)}" style="color:#b3261e">Xoá</button></span>` : ''; }
function vStrats() {
  const live = STRATS.filter(running), ys = [...new Set(live.map((s) => String(s.year)))].sort().reverse();
  const row = (s) => { const ps = projsOf(s.id), c = cnt(tasksS(s.id)); const cv = cover(s.id);
      return `<a class="row ${isFoc(s.id) ? 'foc' : ''}" href="#chienluoc/${esc(s.id)}">${star(s.id)}<div class="ic">${cv ? `<img src="${cv.src}" alt="">` : '🧭'}</div><div class="t"><b>${esc(s.name)} ${pendTag(s.pend.length, s.err)}</b><small>${esc(s.isNew ? 'Mã có khi gửi Sheets' : s.id)} · ${ps.length} dự án · ${esc(s.owner || 'chưa có người phụ trách')}</small>${nums(c)}</div><span class="tag ${/duyệt|chạy/i.test(s.status) ? 'g' : 'x'}">${esc(s.status || '—')}</span>${racts('st', s)}</a>`; };
  return `<div class="box"><div class="sech"><h2>Chiến lược <small>${live.length}</small></h2><div class="acts" style="margin:0"><button class="btn sm" data-newstrat>+ Tạo chiến lược</button><a class="lnk" href="${SHEET + GID.strat}" target="_blank" rel="noopener">Mở Strategy OS ↗</a></div></div>
    ${ys.map((y) => `<div class="sech"><h2>Năm ${esc(y)}</h2></div>
    ${byFoc(live.filter((s) => String(s.year) === y)).map(row).join('')}`).join('')}${doneFold(STRATS.filter((s) => !running(s)), row)}</div>`;
}
const STAB = [['tt', 'Thông tin'], ['da', 'Dự án'], ['pb', 'Phòng ban · việc'], ['sp', 'Sản phẩm'], ['mk', 'Marketing'], ['sale', 'Sale'], ['tc', 'Tài chính'], ['tl', 'Timeline'], ['qt', 'Quy trình'], ['kho', 'Kho tư liệu']];
function banner(id, k, name, tags) {
  const cv = cover(id), f = khoUrl(id);
  return `<div class="cover">${cv ? `<img src="${cv.src}" alt="">` : ''}<div class="in"><div class="k">${esc(k)}</div><h2>${star(id)} ${esc(name)}</h2><div class="tags">${isFoc(id) ? '<span class="tag y">★ Trọng tâm</span>' : ''}${tags}</div></div></div>
    <div class="acts">${f ? `<a class="btn gh sm" href="${esc(f)}" target="_blank" rel="noopener">📂 Kho tư liệu</a>` : ''}${khoImg(id) ? `<a class="btn gh sm" href="${esc(khoImg(id))}" target="_blank" rel="noopener">🖼 Thư mục Hình ảnh</a>` : ''}<button class="btn gh sm" data-cover="${esc(id)}">🖼 Đổi ảnh bìa</button></div>`;
}
function vStrat(id) {
  const sn = (ST().nmap || {})[id]; if (!strat(id) && sn && strat(sn)) { setTimeout(() => location.replace('#chienluoc/' + sn), 0); }
  const s = strat(id); if (!s) return `<div class="box"><a class="back" href="#chienluoc">‹ Chiến lược</a><div class="empty">Không tìm thấy chiến lược ${esc(id)}.</div></div>`;
  const t = UI.sub[id] === 'cv' ? 'pb' : UI.sub[id] || 'tt', ps = projsOf(id), ts = tasksS(id);
  let body = '';
  if (t === 'tt') body = infoStrat(s);
  if (t === 'da') body = `<div class="sech"><h2>Dự án <small>${ps.length}</small></h2><div class="acts" style="margin:0"><button class="btn sm" data-newproj="${esc(id)}">+ Tạo dự án</button><button class="btn gh sm" data-attach="${esc(id)}">Gắn dự án có sẵn</button></div></div>
    ${ps.some(running) ? byFoc(ps.filter(running)).map(pjRow).join('') : '<div class="empty">Chưa có dự án nào đang làm trong chiến lược này.</div>'}${doneFold(ps.filter((p) => !running(p)), pjRow)}
    <p class="muted sm">Dự án tạo ở đây ghi vào Strategy OS · <a href="${SHEET + GID.proj}" target="_blank" rel="noopener">tab Dự án chiến lược ↗</a>, trạng thái Dự thảo, chờ chị duyệt.</p>`;
  if (t === 'pb') body = phBox('s:' + id, ts, ps);
  if (t === 'sp') body = prodBox(s);
  if (t === 'mk') body = mkBox(s.id, ps, s);
  if (t === 'sale') body = phBox('s:' + id, ts, ps, 'Sale');
  if (t === 'tc') body = finBox(ps, id);
  if (t === 'tl') body = timeline(ps);
  if (t === 'qt') body = wfBox(id);
  if (t === 'kho') body = khoBox(id);
  return `<div class="box"><a class="back" href="#chienluoc">‹ Chiến lược</a>
    ${banner(id, s.id + ' · năm ' + s.year, s.name, `<span class="tag">${esc(s.status || '—')}</span><span class="tag x">${ps.length} dự án</span>${s.owner ? `<span class="tag x">${esc(s.owner)}</span>` : ''}`)}
    <div class="sub">${STAB.map(([k, l]) => `<button data-sub="${esc(id)}|${k}" class="${t === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
}
const F_S = [['name', 'Tên chiến lược'], ['goal', 'Objective · Nội dung và mục tiêu'], ['kpi', 'KPI · đo bằng gì'], ['target', 'Goal · mức cần đạt'], ['actual', 'Kết quả thực tế'], ['owner', 'Người phụ trách'], ['status', 'Trạng thái'], ['quarters', 'Mốc quý']];
function infoStrat(s) {
  if (UI.edit === s.id) return `<form class="form" data-form="strat|${esc(s.id)}">${F_S.map(([k, l]) => k === 'status'
      ? `<label>${l}<select name="status">${['Dự thảo', 'Chờ chị duyệt', 'Đã duyệt', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'].map((x) => `<option ${x === s.status ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`
      : k === 'owner' ? `<label>${l}<input name="owner" list="ppl" value="${esc(s.owner || '')}"></label>`
      : `<label>${l}<textarea name="${k}" rows="${k === 'name' ? 1 : 3}">${esc(s[k] || '')}</textarea></label>`).join('')}
    <div class="acts"><button class="btn">Lưu</button><button type="button" class="btn gh" data-cancel>Thôi</button></div>
</form>`;
  return `<div class="sech"><h2>Objective · Goal · KPI ${pendTag(s.pend.length, s.err)}</h2><div class="acts" style="margin:0">${s.isNew ? '' : `<button class="btn gh sm" data-edit="${esc(s.id)}">Sửa</button>`}${ME.chi ? `<button class="btn gh sm" data-stdel="${esc(s.id)}" style="color:#b3261e">Xoá</button>` : ''}</div></div>
    <dl class="kv">${F_S.slice(1).map(([k, l]) => `<dt>${l}</dt><dd>${esc(s[k] || '—')}</dd>`).join('')}</dl>`;
}
const pjRow = (p) => { const st = pstat(p); return `<a class="row ${isFoc(p.id) ? 'foc' : ''}" href="#duan/${esc(p.id)}">${star(p.id)}<div class="ic">${cover(p.id) ? `<img src="${cover(p.id).src}" alt="">` : '📁'}</div><div class="t"><b>${esc(p.name)} ${pendTag(p.pend.length, p.err)}</b><small>${esc(p.isNew ? 'Mã có khi gửi Sheets' : p.id)} · ${esc(p.owner || 'chưa có chủ trì')}${p.end ? ' · đến ' + esc(p.end) : ''}</small>${nums(cnt(tasksP(p.id)))}</div><span class="tag ${st[0]}">${st[1]}</span>${racts('pj', p)}</a>`; };

/* phòng ban: bấm phòng → xem việc của phòng + tạo việc */
function phBox(key, ts, ps, only) {
  const cur = only || UI.ph[key] || '';
  const id = key.slice(2), p = proj(id), sid = p ? p.sid : id, perms = permsOf(id);
  const nsWait = perms.filter((x) => x.status === 'Trình duyệt' || x.status === 'Dự thảo').length;
  const shown = phShown(key, ts), hid = PH.length - shown.length;
  const tiles = only ? '' : `<div class="tiles">${shown.map((ph) => { const c = cnt(ts.filter((t) => t.ph === ph)); return `<button class="tile ${cur === ph ? 'on' : ''}" data-ph="${esc(key)}|${ph}"><b>${PH_IC[ph]} ${ph}</b><small>${c.n ? `${c.x}/${c.n} xong${c.l ? ` · ${c.l} trễ` : ''}` : 'chưa có việc'}</small></button>`; }).join('')}
    <button class="tile ${cur === NS ? 'on' : ''}" data-ph="${esc(key)}|${NS}"><b>👥 ${NS}</b><small>${perms.length ? `${perms.length} người${nsWait ? ` · ${nsWait} chờ duyệt` : ''}` : 'chưa giao người'}</small></button>
    ${key[0] === 'p' && p && !p.isNew && ME.chi ? `<button class="tile add" data-rooms="${esc(id)}"><b>＋ Phòng</b><small>${hid ? `ẩn ${hid} phòng không liên quan` : 'chọn phòng liên quan'}</small></button>` : ''}</div>`;
  if (!cur) return `${tiles}<div class="sech"><h2>Tất cả việc <small>${ts.length}</small></h2><div class="acts" style="margin:0"><button class="btn sm" data-taskph="${esc(key)}">+ Tạo việc</button></div></div>${cvBox(id, ts)}<p class="muted sm">Bấm một phòng ở trên để xem riêng việc của phòng đó, gửi yêu cầu, đề xuất, lập phiếu.</p>`;
  if (cur === NS) return tiles + nsBox(id);
  const a = ts.filter((t) => t.ph === cur);
  const extra = cur === 'Supply' ? `<button class="btn gh sm" data-task="${esc(key)}|Supply" data-pre="Mua: ">📦 Mua hàng, vật tư</button>`
    : cur === 'Tài chính' ? `<button class="btn gh sm" data-budget="${esc(id)}">💰 Đề xuất ngân sách</button>${(p && !p.isNew) || (strat(id) && !strat(id).isNew) ? `<button class="btn gh sm" data-vch="PT|${esc(id)}">🧾 Phiếu thu</button><button class="btn gh sm" data-vch="PC|${esc(id)}">🧾 Phiếu chi</button>` : ''}`
    : cur === 'Marketing' ? `<button class="btn gh sm" data-mkreq="${esc(sid)}" data-mkpj="${esc(p && !p.isNew ? id : '')}">📣 Gửi yêu cầu Marketing</button>` : '';
  return `${tiles}<div class="sech"><h2>${PH_IC[cur]} ${cur} <small>${a.length} việc</small></h2><div class="acts" style="margin:0">${extra}<button class="btn sm" data-task="${esc(key)}|${cur}">+ Tạo việc cho ${cur}</button></div></div>${taskList(a, true)}${cur === 'Tài chính' ? vchList(id) : ''}`;
}
/* ---------- Nhân sự trong dự án, chiến lược: ai làm, nhiệm vụ trọng yếu, mục tiêu, quyền (Strategy OS · Dashboard, Phân quyền) ---------- */
const NS = 'Nhân sự';
const PERM_ST = ['Trình duyệt', 'Đã giao', 'Dự thảo', 'Tạm dừng', 'Đã đóng'];
const permsOf = (id) => (RAW.projPerms || []).filter((x) => x.code === id && x.status !== 'Đã đóng');
const nsName = (ns) => ((RAW.people || []).find((p) => p.ns === ns) || {}).name || ns;
function nsBox(id) {
  const a = permsOf(id), isNew = String(id).startsWith('NEW-');
  const tag = (st) => `<span class="tag ${st === 'Đã giao' ? 'g' : st === 'Trình duyệt' || st === 'Dự thảo' ? 'y' : 'x'}">${esc(st === 'Đã giao' ? 'Đã duyệt' : st === 'Trình duyệt' ? 'Chờ chị duyệt' : st)}</span>`;
  return `<div class="sech"><h2>👥 Nhân sự <small>${a.length} người</small></h2>${isNew ? '' : `<button class="btn sm" data-perm="${esc(id)}|0">+ Thêm người</button>`}</div>
    ${a.length ? `<div class="mxw"><table class="mx kt"><thead><tr><th>Người</th><th>Nhiệm vụ, mục tiêu cần đạt</th><th>Quyền</th><th>Duyệt</th><th></th></tr></thead><tbody>${a.map((x) => `<tr>
      <td><b>${esc(x.name || nsName(x.ns))}</b><br><small class="muted">rà lại ${esc(x.review || '—')}</small></td>
      <td>${esc(x.area || '—')}</td>
      <td class="sm">${x.allow ? `<div><b>Được tự làm:</b> ${esc(short(x.allow, 160))}</div>` : ''}${x.ask ? `<div><b>Phải hỏi chị:</b> ${esc(short(x.ask, 160))}</div>` : ''}${!x.allow && !x.ask ? '<span class="muted">Chưa ghi</span>' : ''}</td>
      <td>${tag(x.status)}${x.status !== 'Đã giao' ? `<br><button class="btn sm" style="margin-top:6px" data-permok="${x.row}">Duyệt</button>` : ''}</td>
      <td><button class="lnk" data-perm="${esc(id)}|${x.row}">Sửa</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${isNew ? 'Dự án cần có mã trước (gửi Sheets xong) mới giao người được.' : 'Chưa có ai trong dự án. Bấm “+ Thêm người” để giao người, ghi mục tiêu và quyền.'}</div>`}
    <p class="muted sm">Mỗi người: nhiệm vụ trọng yếu và kết quả cần đạt, việc được tự làm, việc phải hỏi chị. Người do các phòng đề xuất ở trạng thái “Chờ chị duyệt”, chị bấm Duyệt là giao. Ghi vào Strategy OS · Dashboard (bảng Phân quyền), trang Định hướng đọc chung.</p>`;
}
function permForm(id, row) {
  const r = row ? (RAW.projPerms || []).find((x) => x.row === row) : null;
  const d = new Date(); d.setDate(d.getDate() + 30);
  const def = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const ppl = (RAW.people || []).filter((p) => p.ns);
  modal(r ? 'Sửa người trong ' + esc(id) : 'Thêm người vào ' + esc(id), `<label>Người<select name="ns">${r ? '' : '<option value="">Chọn người</option>'}${ppl.map((p) => `<option value="${esc(p.ns)}" ${r && r.ns === p.ns ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label>Nhiệm vụ trọng yếu, mục tiêu cần đạt<textarea name="area" rows="2" maxlength="300" placeholder="Ví dụ: Chủ trì gọi trường · đạt 20 trường hẹn gặp trước 31/01">${esc(r ? r.area : '')}</textarea></label>
    <label>Được tự làm (mỗi dòng một ý)<textarea name="allow" rows="2" placeholder="Giao việc, đổi hạn trong tuần, chi tới 2 triệu">${esc(r ? r.allow : '')}</textarea></label>
    <label>Phải hỏi chị khi (mỗi dòng một ý)<textarea name="ask" rows="2" placeholder="Đổi giá, giảm giá, ký đối tác, chi trên 2 triệu">${esc(r ? r.ask : '')}</textarea></label>
    <div class="two"><label>Ngày rà lại quyền<input name="review" value="${esc(r && r.review ? r.review : def)}" placeholder="31/01/2027"></label><label>Duyệt<select name="status">${PERM_ST.map((x) => `<option value="${x}" ${(r ? r.status : 'Đã giao') === x ? 'selected' : ''}>${x === 'Đã giao' ? 'Đã duyệt, giao luôn' : x === 'Trình duyệt' ? 'Chờ chị duyệt' : x === 'Đã đóng' ? 'Đã đóng (bỏ khỏi dự án)' : x}</option>`).join('')}</select></label></div>`, async (el) => {
    const f = { ns: fv(el, 'ns'), area: fv(el, 'area'), allow: fv(el, 'allow'), ask: fv(el, 'ask'), review: fv(el, 'review'), status: fv(el, 'status') };
    if (!f.ns) throw new Error('Chọn người');
    await permSave(id, r, f);
  });
}
async function permSave(id, r, f) {
  const j = await api('permSave', { row: r ? r.row : 0, code: id, ...f });
  const nr = { ...(r || {}), row: r ? r.row : (j.result && j.result.row) || -Date.now(), code: id, ...f, name: nsName(f.ns) };
  RAW.projPerms = (RAW.projPerms || []).filter((x) => x.row !== nr.row).concat([nr]);
  render(); toast('Đã lưu vào Strategy OS');
}
/* ---------- Phiếu thu, phiếu chi của dự án (số phiếu như Phòng Tài chính, khoản vào Nhập nhanh chờ đối soát) ---------- */
function vchForm(kind, id) {
  const st = strat(id), p = proj(id);
  if (!st && (!p || p.isNew)) return toast('Dự án cần có mã trước mới lập phiếu', 1);
  if (st && st.isNew) return toast('Chiến lược cần có mã trước mới lập phiếu', 1);
  const opts = st ? [[st.id, 'Chiến lược ' + st.id + ' · ' + short(st.name, 36)]].concat(projsOf(st.id).filter((x) => !x.isNew).map((x) => [x.id, x.id + ' · ' + short(x.name, 40)])) : [[p.id, p.id + ' · ' + short(p.name, 40)]];
  const pt = kind === 'PT';
  modal((pt ? 'Phiếu thu' : 'Phiếu chi') + ' · ' + esc(id), `<div class="two"><label>Số tiền (đồng)<input name="amount" inputmode="numeric" placeholder="1500000"></label><label>Ngày<input type="date" name="date" value="${iso(TODAY.toLocaleDateString('en-GB'))}"></label></div>
    ${opts.length > 1 ? `<label>Gắn với<select name="pj">${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>` : ''}
    <label>Họ tên người ${pt ? 'nộp' : 'nhận'} tiền<input name="person" list="ppl"></label>
    <label>Lý do ${pt ? 'thu' : 'chi'}<textarea name="reason" rows="2" placeholder="${pt ? 'Ví dụ: Trường MN Hoa Sen đặt cọc đoàn 19/12' : 'Ví dụ: Mua vật tư workshop gốm'}"></textarea></label>
    <div class="two"><label>Hình thức<select name="acc"><option>Tiền mặt</option><option>Chuyển khoản</option></select></label><label>Kèm theo<input name="attach" placeholder="1 hoá đơn"></label></div>
    <p class="muted sm" style="margin:0">Số phiếu cấp như Phòng Tài chính (${pt ? 'PT' : 'PC'}-năm-số). Khoản ghi vào Nhập nhanh, gắn mã đã chọn, chờ Tài chính đối soát rồi chuyển sổ 06. In phiếu ở Phòng Tài chính.</p>`, async (el) => {
    const amount = num(fv(el, 'amount')); if (!amount) throw new Error('Ghi số tiền');
    const dt = fv(el, 'date'), date = dt ? dt.split('-').reverse().join('/') : '';
    const pj = fv(el, 'pj') || id;
    const j = await api('voucherNew', { kind, amount, date, person: fv(el, 'person'), reason: fv(el, 'reason'), acc: fv(el, 'acc'), attach: fv(el, 'attach'), proj: pj });
    RAW.vouchers = (RAW.vouchers || []).concat([{ ...j.result, kind, amount, date, proj: pj }]);
    render(); toast('Đã lập ' + (j.result.no || (pt ? 'phiếu thu' : 'phiếu chi')));
  }, 'Lập phiếu');
}
function vchList(id) {
  const ids = new Set([id].concat(strat(id) ? projsOf(id).map((x) => x.id) : []));
  const a = (RAW.vouchers || []).filter((v) => ids.has(v.proj));
  if (!a.length) return '';
  return `<div class="sech"><h2>Phiếu đã lập <small>${a.length}</small></h2><a class="lnk" href="taichinh.php" target="_blank" rel="noopener">In ở Phòng Tài chính ↗</a></div>${a.slice().reverse().map((v) => `<div class="row"><div class="ic">🧾</div><div class="t"><b>${esc(v.no || '')} · ${v.kind === 'PT' ? 'Thu' : 'Chi'} ${money(num(v.amount))}</b><small>${esc(v.reason || '')} · ${esc(v.person || '')}${v.date ? ' · ' + esc(v.date) : ''}</small></div><span class="tag ${v.kind === 'PT' ? 'g' : 'y'}">${v.kind === 'PT' ? 'Phiếu thu' : 'Phiếu chi'}${v.proj !== id ? ' · ' + esc(v.proj) : ''}</span></div>`).join('')}`;
}
/** Công việc: tab theo phòng. */
function cvBox(id, ts) {
  const cur = (UI.cvph || {})[id] || '';
  const list = cur ? ts.filter((t) => t.ph === cur) : ts;
  return `<div class="chips" style="margin:4px 0 10px"><button class="chip ${!cur ? 'on' : ''}" data-cvph="${esc(id)}|">Tất cả ${ts.length}</button>${PH.map((ph) => { const n = ts.filter((t) => t.ph === ph).length; return n ? `<button class="chip ${cur === ph ? 'on' : ''}" data-cvph="${esc(id)}|${ph}">${PH_IC[ph]} ${ph} ${n}</button>` : ''; }).join('')}</div>${taskList(list)}`;
}
function taskList(a, compact) {
  if (!a.length) return '<div class="empty">Chưa có việc.</div>';
  const order = (t) => isLate(t) ? 0 : isWait(t) ? 1 : isDone(t) ? 3 : 2;
  return a.slice().sort((x, y) => order(x) - order(y) || (x.due || 9e15) - (y.due || 9e15)).map((t) => { const q = /^TASK-/.test(t.id || '') && !t.isNew && t.kind === 'Việc giao' && !/Chờ duyệt|Đã hủy/.test(t.st || ''); return `<div class="row"${q ? ` data-vtask="${esc(t.id)}" data-vst="${esc(t.st || 'Chưa làm')}"` : ''}><div class="ic">${isDone(t) ? '✅' : isLate(t) ? '⏰' : isWait(t) ? '📝' : '•'}</div><div class="t"><b>${inFoc(t.pj) ? '<span class="tstar">★</span> ' : ''}${esc(t.title)} ${t.isNew ? pendTag(1, t.err) : ''}</b><small>${esc(t.who || 'chưa có người')}${compact ? '' : ' · ' + esc(t.ph)} · hạn ${dm(t.due)}${t.pj ? ' · ' + esc(t.pj) : ''}</small></div>${q ? (isLate(t) ? '<span class="tag r">Trễ</span>' : '') : `<span class="tag ${isDone(t) ? 'g' : isLate(t) ? 'r' : isWait(t) ? 'y' : 'x'}">${esc(isLate(t) ? 'Trễ' : t.st || 'Chưa làm')}</span>`}</div>`; }).join('');
}
/* sản phẩm */
const prodList = () => (MKT.products || []).length ? MKT.products.map((p) => [p['Mã chuẩn'], p['Tên sản phẩm / dịch vụ'], p['Nhóm'], num(p['Giá bán tham chiếu'])]) : PRODS.map((p) => [p[0], p[1], p[3], p[4]]);
function prodBox(s) {
  const pick = (ST().sprods || {})[s.id] || [], all = prodList();
  const rows = pick.map((code) => { const p = all.find((x) => x[0] === code) || [code, code, '', 0]; const rel = TASKS.filter((t) => (t.title + ' ' + t.note + ' ' + t.out).includes(code) || (p[1] && (t.title || '').toLowerCase().includes(String(p[1]).toLowerCase())));
    return `<div class="row"><div class="ic">🎁</div><div class="t"><b>${esc(p[1])}</b><small>${esc(code)}${p[3] ? ' · ' + money(p[3]) : ''} · ${rel.length} việc liên quan</small>${rel.length ? `<div class="sm" style="margin-top:4px">${rel.slice(0, 4).map((t) => `• ${esc(short(t.title, 70))} <span class="muted">(${esc(t.who || '')}, ${esc(isDone(t) ? 'xong' : t.st || '')})</span>`).join('<br>')}</div>` : ''}</div>
      <div class="acts" style="margin:0"><button class="btn gh sm" data-ptask="${esc(s.id)}|${esc(code)}">+ Việc</button><button class="lnk" data-unprod="${esc(s.id)}|${esc(code)}">Bỏ</button></div></div>`; }).join('');
  return `<div class="sech"><h2>Sản phẩm dùng cho chiến lược <small>${pick.length}</small></h2><button class="btn sm" data-pickprod="${esc(s.id)}">+ Chọn sản phẩm</button></div>
    ${rows || '<div class="empty">Chưa chọn sản phẩm. Bấm “Chọn sản phẩm” để chọn mã từ Product OS.</div>'}
    <p class="muted sm">Mỗi sản phẩm hiện các việc trong Task OS có nhắc mã hoặc tên sản phẩm. Bấm “+ Việc” để giao việc cho sản phẩm đó.</p>${spOfProjs(s)}`;
}
/* Sản phẩm của dự án: dùng chung với Phòng Sản phẩm (plinks), gắn ở đâu thì 2 phòng cùng thấy */
const PLINK = () => RAW.plinks || {};
const prodsOfProj = (pid) => Object.keys(PLINK()).filter((c) => ((PLINK()[c] || {}).codes || []).includes(pid));
const prodInfo = (code) => prodList().find((x) => x[0] === code) || [code, code, '', 0];
const spLink = (code) => `sanpham.php#sp/${encodeURIComponent(code)}/duan`;
function spOfProjs(s) {
  const rows = projsOf(s.id).filter((p) => !p.isNew).map((p) => [p, prodsOfProj(p.id)]).filter(([, a]) => a.length);
  if (!rows.length) return '';
  return `<div class="sech"><h2>Sản phẩm của các dự án</h2></div>${rows.map(([p, a]) => `<div class="row"><div class="ic">📁</div><div class="t"><b><a class="plain" href="#duan/${esc(p.id)}">${esc(short(p.name, 60))}</a></b><small>${a.map((c) => `<a href="${spLink(c)}" target="_blank" rel="noopener">${esc(prodInfo(c)[1])}</a>`).join(' · ')}</small></div></div>`).join('')}`;
}
function pprodBox(p) {
  if (p.isNew) return '<div class="empty">Dự án mới cần có mã thật (sau khi gửi Sheets) rồi mới gắn sản phẩm.</div>';
  const pick = prodsOfProj(p.id);
  const rows = pick.map((code) => { const x = prodInfo(code); const rel = TASKS.filter((t) => t.pj === p.id && ((t.title + ' ' + t.note + ' ' + t.out).includes(code) || (x[1] && (t.title || '').toLowerCase().includes(String(x[1]).toLowerCase()))));
    return `<div class="row"><div class="ic">🎁</div><div class="t"><b><a class="plain" href="${spLink(code)}" target="_blank" rel="noopener">${esc(x[1])}</a></b><small>${esc(code)}${x[2] ? ' · ' + esc(x[2]) : ''}${x[3] ? ' · ' + money(x[3]) : ''} · ${rel.length} việc trong dự án</small>${rel.length ? `<div class="sm" style="margin-top:4px">${rel.slice(0, 4).map((t) => `• ${esc(short(t.title, 70))} <span class="muted">(${esc(t.who || '')}, ${esc(isDone(t) ? 'xong' : t.st || '')})</span>`).join('<br>')}</div>` : ''}</div>
      <div class="acts" style="margin:0"><a class="btn gh sm" href="${spLink(code)}" target="_blank" rel="noopener">Phòng Sản phẩm ↗</a><button class="btn gh sm" data-pptask="${esc(p.id)}|${esc(code)}">+ Việc</button><button class="lnk" data-plrm="${esc(p.id)}|${esc(code)}">Bỏ</button></div></div>`; }).join('');
  return `<div class="sech"><h2>Sản phẩm của dự án <small>${pick.length}</small></h2><button class="btn sm" data-plpick="${esc(p.id)}">+ Thêm sản phẩm</button></div>
    ${rows || '<div class="empty">Chưa gắn sản phẩm nào. Bấm “+ Thêm sản phẩm” để chọn từ Product OS.</div>'}
    <p class="muted sm">Dùng chung với Phòng Sản phẩm: sản phẩm gắn ở đây hiện trong tab Dự án của sản phẩm đó bên Phòng Sản phẩm, và ngược lại. Bấm tên để mở sản phẩm.</p>`;
}
async function plink(prod, pj, on) {
  const j = await api('plink', { prod, proj: pj, on: on ? 1 : 0 });
  RAW.plinks = RAW.plinks && !Array.isArray(RAW.plinks) ? RAW.plinks : {};
  RAW.plinks[prod] = { codes: j.codes };
}
function pickPlink(pj) {
  const all = prodList(), cur = new Set(prodsOfProj(pj));
  const el = modal('Thêm sản phẩm cho dự án', `<input name="q" placeholder="Tìm mã hoặc tên…"><div id="pl" style="max-height:50vh;overflow:auto"></div><p class="muted sm" style="margin:6px 0 0">Tick là lưu ngay, Phòng Sản phẩm thấy cùng lúc.</p>`, null);
  const draw = () => { const q = fv(el, 'q').toLowerCase(); $('#pl', el).innerHTML = all.filter((x) => !q || (x[0] + ' ' + x[1]).toLowerCase().includes(q)).slice(0, 80).map((x) => `<label class="row" style="cursor:pointer"><input type="checkbox" data-pc="${esc(x[0])}" ${cur.has(x[0]) ? 'checked' : ''} style="width:auto"><div class="t"><b>${esc(x[1])}</b><small>${esc(x[0])} · ${esc(x[2] || '')}${x[3] ? ' · ' + money(x[3]) : ''}</small></div></label>`).join('') || '<div class="empty">Không thấy.</div>'; };
  draw(); el.querySelector('[name="q"]').oninput = draw;
  el.addEventListener('change', async (e) => { const c = e.target.dataset.pc; if (!c) return; const on = e.target.checked; try { await plink(c, pj, on); on ? cur.add(c) : cur.delete(c); render(); toast(on ? 'Đã gắn sản phẩm' : 'Đã bỏ sản phẩm'); } catch (err) { e.target.checked = !on; toast(err.message, 1); } });
}
/* Quy trình: dùng chung danh sách quy trình các phòng (data/workflows.json). Gắn vào chiến lược, dự án; tạo việc theo từng bước. */
const WFS = () => Array.isArray(RAW.workflows) ? RAW.workflows : [];
const wfOf = (id) => ((ST().wf || {})[id] || []).map((w) => WFS().find((x) => x.id === w)).filter(Boolean);
const wfDays = (w) => Math.max(0, ...(w.steps || []).map((x) => +x.due || 0));
function wfCard(w, own, on) {
  const st = w.steps || [];
  return `<div class="row" style="align-items:flex-start"><div class="ic">🔁</div><div class="t"><b>${esc(w.name)}</b><small>${esc(w.id)}${w.dept ? ' · ' + esc(w.dept) : ''}${w.when ? ' · khi ' + esc(w.when) : ''} · ${st.length} bước · ${wfDays(w) ? wfDays(w) + ' ngày' : 'trong ngày'}</small>
    <div class="sm" style="margin-top:6px">${st.map((x, i) => `<div>${i ? '↓ ' : ''}<span style="font-weight:700">Bước ${i + 1}</span> · ${esc(x.t)} <span class="muted">(${+x.due ? 'ngày +' + (+x.due) : 'ngày đầu'}${x.who ? ', ' + esc(x.who) : ''})</span></div>`).join('')}</div></div>
    <div class="acts" style="margin:0;flex-direction:column;align-items:flex-end">${on ? `<button class="btn sm" data-wfrun="${esc(own)}|${esc(w.id)}">Tạo việc theo quy trình</button><button class="lnk" data-wfrm="${esc(own)}|${esc(w.id)}">Bỏ</button>` : ''}</div></div>`;
}
function wfBox(id) {
  const on = wfOf(id);
  return `<div class="sech"><h2>Quy trình dùng cho ${/-S\d+$/.test(id) ? 'chiến lược' : 'dự án'} <small>${on.length}</small></h2><div class="acts" style="margin:0"><button class="btn sm" data-wfpick="${esc(id)}">+ Gắn quy trình</button><button class="btn gh sm" data-wfnew="${esc(id)}">+ Quy trình mới</button></div></div>
    ${on.length ? on.map((w) => wfCard(w, id, 1)).join('') : '<div class="empty">Chưa gắn quy trình nào. Bấm “+ Gắn quy trình” để chọn từ các quy trình các phòng đang dùng.</div>'}
    <p class="muted sm">“Tạo việc theo quy trình”: chọn từ bước nào đến bước nào, ngày bắt đầu, người làm; mỗi bước thành một việc trong Task OS, hạn tính theo số ngày của bước. Quy trình dùng chung với Phòng Sale, Vận hành (chị tạo, mọi người cùng đọc).</p>`;
}
function pickWf(id) {
  const cur = new Set((ST().wf || {})[id] || []), all = WFS();
  const el = modal('Gắn quy trình', all.length ? `<div style="max-height:55vh;overflow:auto">${all.map((w) => `<label class="row" style="cursor:pointer"><input type="checkbox" data-wf="${esc(w.id)}" ${cur.has(w.id) ? 'checked' : ''} style="width:auto"><div class="t"><b>${esc(w.name)}</b><small>${esc(w.id)}${w.dept ? ' · ' + esc(w.dept) : ''} · ${(w.steps || []).length} bước: ${esc((w.steps || []).map((x) => short(x.t, 30)).join(' → '))}</small></div></label>`).join('')}</div>` : '<div class="empty">Chưa có quy trình nào. Bấm “+ Quy trình mới”.</div>', null);
  el.addEventListener('change', async (e) => { const c = e.target.dataset.wf; if (!c) return; e.target.checked ? cur.add(c) : cur.delete(c); try { await setState('wf', id, [...cur]); render(); } catch (err) { toast(err.message, 1); } });
}
function wfNewForm(id) {
  modal('Quy trình mới', `<div class="two"><label>Tên quy trình<input name="name" placeholder="Ví dụ: Ra mắt sản phẩm mới"></label><label>Phòng<select name="dept">${PH.map((ph) => `<option>${ph}</option>`).join('')}</select></label></div>
    <label>Các bước <small class="muted">mỗi dòng một bước: Việc | ngày thứ mấy | người làm</small><textarea name="steps" rows="7" placeholder="Chốt công thức, giá vốn | 0 | Sản phẩm&#10;Chụp ảnh, viết mô tả | 3 | Marketing&#10;Mở bán thử | 7 | Sale"></textarea></label>
    <p class="muted sm" style="margin:0">Lưu vào danh sách quy trình chung (Phòng Sale, Vận hành cùng thấy) và gắn luôn vào ${/-S\d+$/.test(id) ? 'chiến lược' : 'dự án'} này. Chỉ chị tạo được.</p>`, async (el) => {
    const steps = fv(el, 'steps').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((a) => a[0]).map(([t, due, who]) => ({ t, due: parseInt(due, 10) || 0, who: who || '' }));
    const j = await api('wfAdd', { name: fv(el, 'name'), dept: fv(el, 'dept'), steps });
    RAW.workflows = WFS().concat([j.wf]);
    await setState('wf', id, [...new Set(((ST().wf || {})[id] || []).concat(j.wf.id))]);
    render(); toast('Đã tạo quy trình ' + j.wf.id);
  }, 'Tạo quy trình');
}
function wfRunForm(own, wid) {
  const w = WFS().find((x) => x.id === wid); if (!w) return;
  const st = w.steps || [], isS = /-S\d+$/.test(own), ps = isS ? projsOf(own).filter((p) => !p.isNew) : [];
  const names = new Set(peopleOf(''));
  const phOf = (x) => PH.find((ph) => (x || '').includes(ph)) || PH.find((ph) => (w.dept || '').includes(ph)) || (w.when ? 'Sale' : 'Kế hoạch');
  const el = modal('Tạo việc theo quy trình', `<p style="margin:0 0 8px"><b>${esc(w.name)}</b> <span class="muted sm">${st.length} bước</span></p>
    <div class="two"><label>Từ bước<select name="from">${st.map((x, i) => `<option value="${i}">${i + 1}. ${esc(short(x.t, 40))}</option>`).join('')}</select></label><label>Đến bước<select name="to">${st.map((x, i) => `<option value="${i}" ${i === st.length - 1 ? 'selected' : ''}>${i + 1}. ${esc(short(x.t, 40))}</option>`).join('')}</select></label></div>
    <div class="two"><label>Ngày bắt đầu<input type="date" name="start" value="${isoD(TODAY)}"></label><label>Gắn với<select name="pj">${isS ? `<option value="${esc(own)}">Chiến lược ${esc(own)}</option>` : `<option value="${esc(own)}">Dự án ${esc(own)}</option>`}${ps.map((p) => `<option value="${esc(p.id)}">${esc(p.id + ' · ' + short(p.name, 40))}</option>`).join('')}</select></label></div>
    <label>Người làm mặc định<input name="who0" list="ppl" placeholder="cho các bước chưa ghi người"></label>
    <div id="wfSt"></div>
    <p class="muted sm" style="margin:0">Mỗi bước thành một việc trong Task OS. Ghi chú ghi rõ quy trình, bước mấy, làm sau bước nào.</p>`, async (el) => {
    const a = +fv(el, 'from'), b = +fv(el, 'to'); if (b < a) throw new Error('Bước cuối phải sau bước đầu');
    const d0 = /^\d{4}-\d{2}-\d{2}$/.test(fv(el, 'start')) ? new Date(fv(el, 'start') + 'T00:00') : TODAY, pj = fv(el, 'pj'), P = proj(pj), S0 = strat(P ? P.sid : pj), who0 = fv(el, 'who0');
    const jobs = [];
    for (let i = a; i <= b; i++) {
      const who = fv(el, 'w' + i) || who0; if (!who) throw new Error('Bước ' + (i + 1) + ' chưa có người làm');
      const due = new Date(d0); due.setDate(due.getDate() + (+st[i].due || 0) - (+st[a].due || 0));
      const ph = fv(el, 'ph' + i), dept = deptsOf(ph)[0];
      const note = [P ? `Dự án ${pj} · ${short(P.name, 60)}` : '', S0 ? `Chiến lược ${S0.id} · ${short(S0.name, 50)}` : '', 'Bộ phận ' + dept, `Quy trình ${w.id} · ${short(w.name, 50)} · bước ${i + 1}/${st.length}`, i > a ? 'làm sau bước ' + i : ''].filter(Boolean).join(' · ');
      jobs.push({ fields: { 'Bộ phận': dept, 'Công việc': st[i].t, 'Kết quả cần đạt': '', 'Người làm': who, 'Hạn': isoD(due), 'Mã dự án': pj, 'Ghi chú': note } });
    }
    for (const j of jobs) await put('addTask', j, 'Đã lưu việc');
    toast(`Đã tạo ${jobs.length} việc theo quy trình`);
  }, 'Tạo việc');
  const draw = () => { const a = +fv(el, 'from'), b = +fv(el, 'to');
    $('#wfSt', el).innerHTML = st.map((x, i) => i < a || i > b ? '' : `<div class="two" style="align-items:end"><label>Bước ${i + 1} · ${esc(short(x.t, 50))} <small class="muted">${+x.due - (+st[a].due || 0) ? 'ngày +' + (+x.due - (+st[a].due || 0)) : 'ngày đầu'}</small><input name="w${i}" list="ppl" value="${esc(names.has(x.who) ? x.who : '')}" placeholder="${esc(x.who || 'người làm')}"></label><label>Phòng<select name="ph${i}">${PH.map((ph) => `<option ${ph === phOf(x.who) ? 'selected' : ''}>${ph}</option>`).join('')}</select></label></div>`).join(''); };
  draw(); el.querySelector('[name=from]').onchange = draw; el.querySelector('[name=to]').onchange = draw;
}
/* marketing */
/* Định hướng Marketing dùng chung: lưu ở Strategy OS (cột Đối tượng, Insight, Thông điệp, Từ khoá, CTA), Phòng Marketing đọc cùng chỗ */
const MKF = [['aud', 'Đối tượng khách hàng', 'Ai sẽ mua, ai sẽ đi?'], ['insight', 'Customer insight', 'Khách đang nghĩ gì, lo gì?'], ['msg', 'Thông điệp cần truyền tải', ''], ['kw', 'Từ khoá', 'cách nhau bằng dấu phẩy'], ['cta', 'CTA', 'Khách cần làm gì?']];
function mkDir(own) {
  if (!own || own.isNew) return '';
  const isS = !!strat(own.id) && /-S\d+$/.test(own.id), gk = isS ? 'goal' : 'out', key = 'mk:' + own.id;
  const all = [[gk, 'Mục tiêu', '']].concat(MKF);
  if (UI.edit === key) return `<form class="form" data-form="${isS ? 'strat' : 'proj'}|${esc(own.id)}"><div class="sech"><h2>Định hướng Marketing</h2></div>
    ${all.map(([k, l, ph]) => `<label>${l}<textarea name="${k}" rows="2" placeholder="${esc(ph)}">${esc(own[k] || '')}</textarea></label>`).join('')}
    <div class="acts"><button class="btn">Lưu</button><button type="button" class="btn gh" data-cancel>Thôi</button></div>
    <p class="muted sm">Lưu vào Strategy OS. Chiến dịch Marketing thuộc ${isS ? 'chiến lược' : 'dự án'} này đọc chung định hướng này.</p></form>`;
  const miss = MKF.filter(([k]) => !String(own[k] || '').trim()).length;
  return `<div class="sech"><h2>Định hướng Marketing ${pendTag(MKF.some(([k]) => (own.pend || []).includes(k)), own.err)}${miss ? ` <span class="tag r">thiếu ${miss}/5</span>` : ''}</h2>${isS || ME.chi ? `<button class="btn gh sm" data-edit="${esc(key)}">Sửa</button>` : ''}</div>
    <dl class="kv">${all.map(([k, l]) => `<dt>${l}</dt><dd>${own[k] ? esc(own[k]) : '<span class="muted">Chưa ghi</span>'}</dd>`).join('')}</dl>
    <p class="muted sm">Dùng chung với Phòng Marketing: sửa ở đây hay ở chiến dịch đều ghi về một chỗ trong Strategy OS.</p>`;
}
const INH = { 'Đối tượng': 'aud', Insight: 'insight', 'Thông điệp': 'msg', 'Từ khoá': 'kw', CTA: 'cta' };
function campCard(c) {
  const par = (c['Mã dự án'] && proj(c['Mã dự án'])) || (c['Strategy ID'] && strat(c['Strategy ID'])) || null;
  const id = c['Mã chiến dịch'], n = c['Nội dung'] || {}, plan = c['Kế hoạch'] || [];
  const need = (re) => plan.filter((r) => re.test(r[0])).reduce((a, r) => a + (+r[1] || 0), 0);
  const cnt = [['Bài', n.bai || 0, need(/Bài/)], ['Clip', n.clip || 0, need(/Clip|Short/)], ['Live', n.live || 0, need(/Live/)]];
  const kv = [['Loại', c['Loại']], ['Thời gian', [c['Bắt đầu'], c['Kết thúc']].filter(Boolean).join(' – ')], ['Đối tượng', c['Đối tượng']], ['Mục tiêu', c['Mục tiêu']], ['Insight', c['Insight']], ['Thông điệp', c['Thông điệp']],
    ['Từ khoá', c['Từ khoá']], ['CTA', c['CTA']], ['KPI', c['KPI']], ['Goal', c['Goal']], ['Đầu ra', c['Đầu ra']], ['Sản phẩm', c['Sản phẩm']], ['Mã ưu đãi', c['Mã ưu đãi']], ['Chị duyệt lúc', c['Chị duyệt lúc']]];
  return `<details class="camp ${isFoc(id) ? 'foc' : ''}"><summary class="row">${star(id)}<div class="ic">📣</div><div class="t"><b>${esc(c['Tên chiến dịch'] || id)}</b><small>${esc(id)}${c['Mã dự án'] ? ' · ' + esc(c['Mã dự án']) : ''} · ${cnt.map(([l, h, nd]) => `${l} ${h}${nd ? '/' + nd : ''}`).join(' · ')}</small></div><span class="tag">${esc(c['Trạng thái'] || '—')}</span></summary>
    <dl class="kv">${kv.map(([l, v]) => { const k = INH[l], iv = !v && k && par ? par[k] : ''; return `<dt>${l}</dt><dd>${v ? esc(v) : iv ? `${esc(iv)} <span class="tag">theo ${esc(par.id)}</span>` : '<span class="muted">—</span>'}</dd>`; }).join('')}</dl>
    ${plan.length ? `<table class="kt"><thead><tr><th>Kế hoạch</th><th>Cần</th><th>Kênh</th></tr></thead><tbody>${plan.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2] || '')}</td></tr>`).join('')}</tbody></table>` : ''}
    <div class="acts"><a class="btn gh sm" href="marketing.php#cd-${esc(id)}" target="_blank" rel="noopener">Mở trong Phòng Marketing ↗</a></div></details>`;
}
function mkBox(sid, ps, own) {
  const ids = new Set(ps.map((p) => p.id));
  const camps = (MKT.camps || []).filter((c) => c['Strategy ID'] === sid || ids.has(c['Mã dự án']));
  const reqs = (MKT.reqs || []).filter((r) => r['Strategy ID'] === sid || ids.has(r['Mã dự án']));
  const seen = new Set(reqs.map((r) => r['Mã']));
  const pend = Q().filter((q) => q.type === 'mktReq' && (q.body['Strategy ID'] === sid || ids.has(q.body['Mã dự án'])))
    .concat(Object.values(ST().mkreq || {}).filter((b) => !seen.has(b['Mã']) && (b['Strategy ID'] === sid || ids.has(b['Mã dự án']))).map((b) => ({ body: b, at: b['Gửi lúc'], sentMk: true })));
  const mt = TASKS.filter((t) => t.ph === 'Marketing' && (ids.has(t.pj) || t.pj === sid));
  return `${mkDir(own)}<div class="sech"><h2>Chiến dịch <small>${camps.length}</small></h2><button class="btn sm" data-mkreq="${esc(sid)}">+ Gửi yêu cầu Marketing</button></div>
    ${camps.length ? byFoc(camps, (c) => c['Mã chiến dịch']).map(campCard).join('') : `<div class="empty">${MKT.at ? 'Chưa có chiến dịch nào gắn chiến lược hoặc dự án này.' : 'Đang tải chiến dịch từ Marketing OS…'}</div>`}
    <div class="sech"><h2>Yêu cầu đã gửi Marketing <small>${reqs.length + pend.length}</small></h2></div>
    ${pend.map((q) => `<div class="row"><div class="ic">✉️</div><div class="t"><b>${esc(q.body['Cần Marketing làm gì'])} ${q.sentMk ? '<span class="tag b">Đã gửi Phòng Marketing</span>' : pendTag(1, q.err)}</b><small>${esc(q.body['Mã dự án'] || sid)} · ${esc(q.at)}</small></div></div>`).join('')}
    ${reqs.map((r) => `<div class="row"><div class="ic">✉️</div><div class="t"><b>${esc(r['Cần Marketing làm gì'])}</b><small>${esc(r['Mã'])} · ${esc(r['Gửi lúc'] || '')}${r['Chiến dịch'] ? ' · thành ' + esc(r['Chiến dịch']) : ''}</small></div><span class="tag">${esc(r['Tình trạng'] || 'Mới')}</span></div>`).join('')}
    ${!reqs.length && !pend.length ? '<div class="empty">Chưa gửi yêu cầu nào.</div>' : ''}
    ${mt.length ? `<div class="sech"><h2>Việc Marketing <small>${mt.length}</small></h2></div>${taskList(mt, true)}` : ''}`;
}
/* tài chính */
/** Khoản dự toán của dự án (Financial OS · KeHoach), chỉ xem; thêm, sửa ở Phòng Tài chính. */
const planOf = (id) => (RAW.plan || []).filter((x) => x.p === id);
function planBox(p) {
  const all = planOf(p.id), vnd = (n) => n.toLocaleString('vi-VN') + 'đ', sum = (a) => a.reduce((t, x) => t + num(x.v), 0);
  const part = (k) => { const a = all.filter((x) => (x.k === 'Thu') === (k === 'Thu')); if (!a.length) return '';
    const by = {}; a.forEach((x) => { const c = x.c || 'Chưa phân nhóm'; (by[c] = by[c] || []).push(x); });
    return `${Object.entries(by).map(([c, l]) => `<tr class="g"><td>${esc(c)} <small>${l.length} khoản</small></td><td>${vnd(sum(l))}</td></tr>${l.map((x) => `<tr><td>${esc(x.t || '—')}<small>${[x.d ? 'dự kiến ' + esc(x.d) : '', esc(x.n || '')].filter(Boolean).join(' · ')}</small></td><td>${vnd(num(x.v))}</td></tr>`).join('')}`).join('')}<tr class="s"><td>Tổng dự toán ${k === 'Thu' ? 'thu' : 'chi'} · ${a.length} khoản</td><td>${vnd(sum(a))}</td></tr>`; };
  const chi = sum(all.filter((x) => x.k !== 'Thu')), df = chi - p.budget;
  return `<table class="bdl"><tbody>${part('Chi')}${part('Thu')}</tbody></table>
    <p class="muted sm">${!chi ? '' : !p.budget ? 'Dự án chưa có ngân sách được duyệt. ' : !df ? 'Dự toán chi khớp ngân sách được duyệt. ' : `<b class="${df > 0 ? 'red' : ''}">Dự toán chi ${df > 0 ? 'vượt' : 'thấp hơn'} ngân sách được duyệt ${vnd(Math.abs(df))}.</b> `}<a href="taichinh.php#duan/${esc(p.id)}" target="_blank" rel="noopener">Thêm, sửa khoản ở Phòng Tài chính ↗</a></p>`;
}
function finBox(ps, key) {
  const pm = RAW.projMoney || [];
  const props = Q().filter((q) => q.type === 'addTask' && /^Đề xuất ngân sách/.test(q.body.fields['Công việc'] || '') && ps.some((p) => p.id === q.body.fields['Mã dự án']));
  const sent = TASKS.filter((t) => /^Đề xuất ngân sách/.test(t.title) && !t.isNew && ps.some((p) => p.id === t.pj));
  const total = ps.reduce((a, p) => a + p.budget, 0);
  const one = strat(key) && !strat(key).isNew ? key : ps.length === 1 && !ps[0].isNew ? ps[0].id : '';
  return `<div class="sech"><h2>Ngân sách dự án <small>đã duyệt ${money(total)}</small></h2><div class="acts" style="margin:0">${one ? `<button class="btn gh sm" data-vch="PT|${esc(one)}">🧾 Phiếu thu</button><button class="btn gh sm" data-vch="PC|${esc(one)}">🧾 Phiếu chi</button>` : ''}<button class="btn sm" data-budget="${esc(key)}">+ Đề xuất ngân sách</button></div></div>
    ${ps.length ? `<table class="mx"><thead><tr><th>Dự án</th><th>Được duyệt</th><th>Đã chi</th><th>Đã thu</th></tr></thead><tbody>${ps.map((p) => { const m = pm.filter((x) => x.p === p.id); const chi = m.filter((x) => /chi/i.test(x.k)).reduce((a, x) => a + num(x.v), 0), thu = m.filter((x) => /thu/i.test(x.k)).reduce((a, x) => a + num(x.v), 0);
      const n = planOf(p.id).length, on = n && UI.open['bdl:' + p.id];
      return `<tr ${n ? `class="click" data-bdl="${esc(p.id)}"` : ''}><td>${esc(short(p.name, 44))}<br>${n ? `<button class="lnk" data-bdl="${esc(p.id)}" aria-expanded="${!!on}">${on ? 'Thu gọn ▴' : `Xem ${n} khoản ngân sách ▾`}</button>` : '<small class="muted">Chưa chia khoản dự toán</small>'}</td><td>${money(p.budget)}</td><td class="${p.budget && chi > p.budget ? 'red' : ''}">${money(chi)}</td><td>${money(thu)}</td></tr>${on ? `<tr><td colspan="4">${planBox(p)}</td></tr>` : ''}`; }).join('')}</tbody></table>` : '<div class="empty">Chưa có dự án.</div>'}
    <div class="sech"><h2>Đề xuất ngân sách <small>${props.length + sent.length}</small></h2></div>
    ${props.map((q) => `<div class="row"><div class="ic">💰</div><div class="t"><b>${esc(q.body.fields['Công việc'])} ${pendTag(1, q.err)}</b><small>${esc(q.body.fields['Kết quả cần đạt'] || '')}</small></div></div>`).join('')}
    ${sent.map((t) => `<div class="row"><div class="ic">💰</div><div class="t"><b>${esc(t.title)}</b><small>${esc(t.out || '')} · ${esc(t.who || '')}</small>${!isDone(t) && !/Đã hủy/.test(t.st) ? `<div class="acts" style="margin:6px 0 0"><button class="btn sm" data-bud="${esc(t.id)}|ok">Duyệt</button><button class="btn gh sm" data-bud="${esc(t.id)}|no">Không duyệt</button></div>` : ''}</div><span class="tag ${isDone(t) ? 'g' : 'y'}">${esc(t.st)}</span></div>`).join('')}
    ${!props.length && !sent.length ? '<div class="empty">Chưa có đề xuất.</div>' : ''}
    ${one ? vchList(one) : ''}
    <p class="muted sm">Đề xuất ghi thành việc cho Tài chính trong Task OS. Chị bấm Duyệt thì số tiền cộng vào Ngân sách được duyệt của dự án trong Strategy OS.</p>`;
}
/* timeline */
function timeline(ps) {
  const a = ps.map((p) => [p, pdv(p.start), pdv(p.end)]).filter((x) => x[1] || x[2]);
  if (!a.length) return '<div class="empty">Dự án chưa có ngày bắt đầu, kết thúc.</div>';
  const lo = new Date(Math.min(...a.map((x) => +(x[1] || x[2])))), hi = new Date(Math.max(...a.map((x) => +(x[2] || x[1]))));
  const s0 = new Date(lo.getFullYear(), lo.getMonth(), 1), e0 = new Date(hi.getFullYear(), hi.getMonth() + 1, 0), span = Math.max(1, e0 - s0);
  const months = []; for (let d = new Date(s0); d <= e0; d.setMonth(d.getMonth() + 1)) months.push(`T${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`);
  const now = (TODAY - s0) / span * 100;
  return `<div class="tlh"><div></div><div>${months.map((m) => `<span>${m}</span>`).join('')}</div></div>${a.map(([p, s, e]) => { s = s || e; e = e || s; const l = (s - s0) / span * 100, w = Math.max(2, (e - s) / span * 100);
    return `<div class="tlr"><a href="#duan/${esc(p.id)}" style="text-decoration:none;color:inherit">${esc(short(p.name, 30))}</a><div class="tlb"><i style="left:${l}%;width:${w}%" title="${dm(s)} – ${dm(e)}"></i>${now >= 0 && now <= 100 ? `<b style="position:absolute;left:${now}%;top:-3px;bottom:-3px;width:2px;background:var(--red)"></b>` : ''}</div></div>`; }).join('')}`;
}
/* kho: mỗi chiến lược, dự án một thư mục Drive (Strategy OS · tab Kho tư liệu, Apps Script tạo) */
const khoRow = (id) => (RAW.kho || []).find((k) => k['Mã'] === id);
function khoUrl(id) { const k = khoRow(id); if (k && k['Thư mục Drive']) return k['Thư mục Drive']; const b = KHO[id]; return b && !b.shared && !b.notion ? b.url : ''; }
function khoImg(id) { const k = khoRow(id); return k && k['Hình ảnh'] || ''; }
function khoOf(id) { const own = (ST().kho || {})[id]; const base = KHO[id]; return { base, own: own || { links: [] } }; }
const KHO_SUBS = ['1. Hình ảnh', '2. Tài liệu chiến lược', '3. Nghiên cứu thị trường', '4. Tài chính', '5. Kế hoạch triển khai', '6. Báo cáo và review'];
const KHO_IC = { 'Ảnh': '🖼', Video: '🎬', File: '📄', 'Thư mục': '📁', 'Thư mục Drive': '📁', Link: '🔗' };
const b64 = (file) => new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Không đọc được ' + file.name)); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(file); });
function khoUpForm(id) {
  const el = modal('Tải ảnh, file vào kho ' + esc(id), `<label>Để vào thư mục<select name="sub"><option value="">(thư mục chính của kho)</option>${KHO_SUBS.map((x, i) => `<option ${i === 0 ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Chọn ảnh, file (chọn nhiều được)<input type="file" name="files" multiple></label><div class="muted sm" id="kuS">Mỗi file tối đa 10MB.</div>`, async (m) => {
    const files = [...m.querySelector('[name=files]').files]; if (!files.length) throw new Error('Chọn ảnh hoặc file');
    const big = files.find((f) => f.size > 10 * 1024 * 1024); if (big) throw new Error('File quá 10MB: ' + big.name);
    const sub = fv(m, 'sub'), st = $('#kuS', m); let n = 0;
    for (const f of files) {
      st.textContent = `Đang tải ${n + 1}/${files.length}: ${f.name}…`;
      const j = await api('khoUp', { code: id, sub, file: { name: f.name, mime: f.type, data: await b64(f) } });
      STORE.state.kho = STORE.state.kho || {}; STORE.state.kho[id] = j.kho; n++;
    }
    render(); toast(`Đã tải ${n} file vào kho ${id}`);
  }, 'Tải lên');
  return el;
}
function khoFolderForm(id) {
  modal('Tạo thư mục trong kho ' + esc(id), `<label>Tên thư mục<input name="name" placeholder="Ví dụ: Ảnh khảo sát trường Q7"></label>
    <label>Nằm trong<select name="sub"><option value="">(thư mục chính của kho)</option>${KHO_SUBS.map((x) => `<option>${x}</option>`).join('')}</select></label>`, async (m) => {
    if (!fv(m, 'name')) throw new Error('Ghi tên thư mục');
    const j = await api('khoUp', { code: id, sub: fv(m, 'sub'), folder: fv(m, 'name') });
    STORE.state.kho = STORE.state.kho || {}; STORE.state.kho[id] = j.kho; render(); toast('Đã tạo thư mục trên Drive');
  }, 'Tạo thư mục');
}
function khoBox(id) {
  const { base, own } = khoOf(id), url = khoUrl(id);
  const isNew = String(id).startsWith('NEW-');
  return `<div class="sech"><h2>Kho tư liệu</h2><div class="acts" style="margin:0">${isNew ? '' : `<button class="btn sm" data-khoup="${esc(id)}">⬆ Tải ảnh, file lên</button><button class="btn gh sm" data-khofolder="${esc(id)}">📁 Tạo thư mục</button>`}<button class="btn gh sm" data-addlink="${esc(id)}">🔗 Thêm link</button></div></div>
    ${url ? `<a class="row" href="${esc(url)}" target="_blank" rel="noopener"><div class="ic">📂</div><div class="t"><b>Thư mục Drive riêng của ${esc(id)}</b><small>Google Drive · chỉ dùng cho ${/-S\d+$/.test(id) ? 'chiến lược' : 'dự án'} này</small></div><span class="tag b">Mở ↗</span></a>`
      : `<div class="row"><div class="ic">📂</div><div class="t"><b>Chưa có thư mục Drive riêng</b><small>${String(id).startsWith('NEW-') ? 'Có thư mục ngay khi gửi Sheets (tự tạo cùng mã)' : 'Bấm tạo, máy tạo thư mục trong “Kho chiến lược & dự án”'}</small></div>${String(id).startsWith('NEW-') ? '' : '<button class="btn sm" data-khomake>Tạo thư mục</button>'}</div>`}
    ${base && base.notion ? `<a class="row" href="${esc(base.url)}" target="_blank" rel="noopener"><div class="ic">📝</div><div class="t"><b>${esc(base.name)}</b><small>Brief trên Notion</small></div><span class="tag b">Mở ↗</span></a>` : ''}
    ${base && !base.notion ? (base.subs || []).map(([n, f]) => `<a class="row" href="${DRV + esc(f)}" target="_blank" rel="noopener"><div class="ic">📁</div><div class="t"><b>${esc(n)}</b></div><span class="tag b">Mở ↗</span></a>`).join('') : ''}
    ${(own.links || []).length ? `<div class="sech"><h2>Đã thêm vào kho <small>${own.links.length}</small></h2></div>` : ''}
    ${(own.links || []).map((l, i) => [l, i]).reverse().map(([l, i]) => `<div class="row"><div class="ic">${KHO_IC[l.k] || '🔗'}</div><div class="t"><a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.n)}</b></a><small>${esc(l.k || 'Link')}${l.sub ? ' · ' + esc(l.sub) : ''} · ${esc(l.at || '')}${l.by ? ' · ' + esc(l.by) : ''}</small></div><button class="lnk" data-dellink="${esc(id)}|${i}" title="Bỏ khỏi danh sách (file trên Drive vẫn giữ)">Bỏ</button></div>`).join('')}
    ${isNew ? '' : '<p class="muted sm">Ảnh, file tải lên nằm trong thư mục Drive riêng của mục này, chọn được thư mục con (Hình ảnh, Tài chính…). Mỗi file tối đa 10MB. Bấm “Bỏ” chỉ bỏ khỏi danh sách, file trên Drive vẫn giữ.</p>'}`;
}

/* ---------- Dự án ---------- */
function vProjs() {
  const f = UI.pjf, list = PROJS.filter((p) => f === 'all' ? true : f === 'wait' ? waitAp(p) : f === 'run' ? running(p) && !waitAp(p) : !running(p));
  const by = {}; list.forEach((p) => (by[p.sid || '—'] = by[p.sid || '—'] || []).push(p));
  return `<div class="box"><div class="sech"><div class="chips">${[['run', 'Đang chạy'], ['wait', 'Chờ duyệt'], ['done', 'Xong, tạm dừng'], ['all', 'Tất cả']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-pjf="${k}">${l}</button>`).join('')}</div>
    <div class="acts" style="margin:0"><button class="btn sm" data-newproj="">+ Tạo dự án</button><a class="lnk" href="${SHEET + GID.proj}" target="_blank" rel="noopener">Mở tab Dự án chiến lược ↗</a></div></div>
    ${Object.keys(by).length ? Object.entries(by).sort().reverse().map(([sid, a]) => `<div class="sech"><h2>${esc(strat(sid) ? strat(sid).name : 'Chưa gắn chiến lược')} <small>${a.length}</small></h2></div>${byFoc(a).map(pjRow).join('')}`).join('') : '<div class="empty">Không có dự án.</div>'}</div>`;
}
const PTAB = [['tt', 'Thông tin'], ['pb', 'Phòng ban · việc'], ['sp', 'Sản phẩm'], ['mk', 'Marketing'], ['tc', 'Tài chính'], ['qt', 'Quy trình'], ['kho', 'Kho tư liệu']];
const F_P = [['name', 'Tên dự án'], ['out', 'Mục tiêu và đầu ra'], ['kpi', 'KPI · đo bằng gì'], ['target', 'Mức cần đạt'], ['actual', 'Thực tế'], ['owner', 'Người chủ trì'], ['start', 'Bắt đầu'], ['end', 'Kết thúc'], ['status', 'Trạng thái'], ['sid', 'Chiến lược']];
function vProj(id) {
  const nm = (ST().nmap || {})[id]; if (!proj(id) && nm && proj(nm)) { setTimeout(() => location.replace('#duan/' + nm), 0); }
  const p = proj(id); if (!p) return `<div class="box"><a class="back" href="#duan">‹ Dự án</a><div class="empty">Không tìm thấy dự án ${esc(id)}. Nếu vừa tạo, dự án có mã thật sau khi gửi Sheets.</div></div>`;
  const t = UI.sub[id] === 'cv' ? 'pb' : UI.sub[id] || 'tt', ts = tasksP(id), st = pstat(p), s = strat(p.sid);
  let body = '';
  if (t === 'tt') body = UI.edit === id && !p.isNew ? `<form class="form" data-form="proj|${esc(id)}">
      ${F_P.map(([k, l]) => k === 'start' || k === 'end' ? '' : k === 'status' ? `<label>${l}<select name="status">${['Dự thảo', 'Đang chuẩn bị', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'].concat(p.status && !['Dự thảo', 'Đang chuẩn bị', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'].includes(p.status) ? [p.status] : []).map((x) => `<option ${x === p.status ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`
        : k === 'sid' ? `<label>${l}<select name="strategy">${STRATS.map((x) => `<option value="${esc(x.id)}" ${x.id === p.sid ? 'selected' : ''}>${esc(x.id + ' · ' + short(x.name, 50))}</option>`).join('')}</select></label>`
        : k === 'owner' ? `<label>${l}<input name="owner" list="ppl" value="${esc(p.owner || '')}"></label>` : `<label>${l}<textarea name="${k}" rows="${k === 'name' ? 1 : k === 'out' ? 8 : 2}">${esc(p[k] || '')}</textarea>${k === 'out' ? '<small class="muted">Muốn ý nào hiện đậm, đỏ đô thì đặt dấu 🔴 trước chữ IN HOA của ý đó.</small>' : ''}</label>`).join('')}
      <div class="two"><label>Bắt đầu<input type="date" name="start" value="${iso(p.start)}"></label><label>Kết thúc<input type="date" name="end" value="${iso(p.end)}"></label></div>
      <div class="acts"><button class="btn">Lưu</button><button type="button" class="btn gh" data-cancel>Thôi</button></div><p class="muted sm">Ngân sách và Duyệt chị sửa trong Strategy OS.</p></form>`
    : `<div class="sech"><h2>Thông tin ${pendTag(p.pend.length, p.err)}</h2>${ME.chi ? `<div class="acts" style="margin:0">${p.isNew ? '' : `<button class="btn gh sm" data-edit="${esc(id)}">Sửa</button>`}<button class="btn gh sm" data-pjdel="${esc(id)}" style="color:#b3261e">🗑 Xoá dự án</button></div>` : ''}</div>
      <dl class="kv">${F_P.slice(1).map(([k, l]) => `<dt>${l}</dt><dd>${k === 'sid' ? esc(s ? s.id + ' · ' + s.name : '—') : k === 'out' && p.out ? keyText(p.out) : esc(p[k] || '—')}</dd>`).join('')}<dt>Phòng liên quan</dt><dd>${roomChips(p)} ${p.isNew || !ME.chi ? '' : `<button class="lnk" data-rooms="${esc(id)}">Sửa</button>`}</dd><dt>Ngân sách duyệt</dt><dd>${money(p.budget)}${planOf(id).length ? ` <button class="lnk" data-budgo="${esc(id)}">Xem ${planOf(id).length} khoản ›</button>` : ''}</dd><dt>Duyệt</dt><dd>${esc(p.approve || '—')}</dd></dl>`;
  if (t === 'pb') body = phBox('p:' + id, ts, [p]);
  if (t === 'mk') body = mkBox(p.sid, [p], p);
  if (t === 'sp') body = pprodBox(p);
  if (t === 'tc') body = finBox([p], id);
  if (t === 'qt') body = wfBox(id);
  if (t === 'kho') body = khoBox(id);
  return `<div class="box"><a class="back" href="${s ? '#chienluoc/' + esc(s.id) : '#duan'}">‹ ${esc(s ? short(s.name, 40) : 'Dự án')}</a>
    ${banner(id, (p.isNew ? 'Dự án mới, chờ mã' : id) + (s ? ' · chiến lược ' + s.id : ''), p.name, `<span class="tag ${st[0]}">${st[1]}</span>${p.end ? `<span class="tag x">đến ${esc(p.end)}</span>` : ''}${p.owner ? `<span class="tag x">${esc(p.owner)}</span>` : ''}`)}
    <div class="sub">${PTAB.map(([k, l]) => `<button data-sub="${esc(id)}|${k}" class="${t === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
}

/* ---------- Điều phối ---------- */
const TST = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Cần làm lại', 'Hoàn thành', 'Tạm cất', 'Đã hủy'];
function coordBox() {
  const ps = PROJS.filter((p) => running(p) && !waitAp(p) && tasksP(p.id).length);
  const open = TASKS.filter((t) => !isDone(t));
  const after = open.filter((t) => /sau (TASK-\d+)/.test(t.note)).map((t) => { const pre = TASKS.find((x) => x.id === t.note.match(/sau (TASK-\d+)/)[1]); return [t, pre]; }).filter(([, pre]) => pre && !isDone(pre));
  const cur = UI.cph || '', cpj = UI.cpj || '';
  const list = cur ? byFoc(open.filter((t) => t.ph === cur && (!cpj || t.pj === cpj)), (t) => t.pj).sort((x, y) => (isLate(y) - isLate(x)) || ((x.due || 9e15) - (y.due || 9e15))) : [];
  return `<div class="box">    <div class="sech"><h2>Dự án × phòng <small>số việc đang mở, đỏ là có việc trễ. Bấm số hoặc bấm phòng để xem, sửa việc</small></h2></div>
    ${ps.length ? `<div class="mxw"><table class="mx"><thead><tr><th>Dự án</th>${PH.map((ph) => `<th>${PH_IC[ph]}<br>${ph}</th>`).join('')}</tr></thead><tbody>${byFoc(ps).map((p) => `<tr><td>${star(p.id)}<a href="#duan/${esc(p.id)}" style="color:inherit;text-decoration:none">${esc(short(p.name, 34))}</a></td>${PH.map((ph) => { const a = tasksP(p.id).filter((t) => t.ph === ph), o = a.filter((t) => !isDone(t)), l = o.filter(isLate).length;
      if (!a.length && roomsOf(p.depts).length && !roomsOf(p.depts).includes(ph)) return '<td class="off"></td>';
      return `<td class="${a.length ? 'c' : ''}" ${a.length ? `data-cell="${esc(p.id)}|${ph}"` : ''}>${a.length ? `<span class="dot ${l ? 'r' : !o.length ? 'g' : ''}">${o.length || '✓'}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có dự án đang chạy có việc.</div>'}
    <div class="sech"><h2>Theo phòng</h2><span class="muted sm">bấm vào một phòng để sửa người làm, hạn, tình trạng</span></div>
    <div class="tiles">${PH.map((ph) => { const a = open.filter((t) => t.ph === ph), l = a.filter(isLate).length, f = a.filter((t) => inFoc(t.pj)).length;
      return `<button class="tile ${cur === ph ? 'on' : ''}" data-cph="${esc(ph)}"><b>${PH_IC[ph]} ${ph}</b><span class="big ${l ? 'red' : ''}">${a.length}</span><small>việc đang mở${l ? ` · ${l} trễ` : ''}${f ? ` · ${f} ★` : ''}</small></button>`; }).join('')}</div>
    ${cur ? `<div class="sech" id="cedit"><h2>${PH_IC[cur]} ${esc(cur)} <small>${list.length} việc${cpj ? ' · dự án ' + esc(cpj) : ''}</small></h2><div class="acts" style="margin:0">${cpj ? '<button class="lnk" data-cpj="">Xem cả phòng</button>' : ''}<button class="btn gh sm" data-task="s:${esc((STRATS.find((x) => !x.isNew) || {}).id || '')}|${esc(cur)}">+ Việc</button></div></div>
      ${list.length ? list.map(editRow).join('') : '<div class="empty">Phòng này không có việc đang mở.</div>'}
      <p class="muted sm">Sửa xong bấm Lưu từng dòng.</p>` : ''}
</div>`;
}
/** Một dòng việc sửa được: người làm, hạn, tình trạng. Việc chờ duyệt chỉ xem (duyệt ở ô Chờ chị duyệt). */
function editRow(t) {
  const ro = t.kind !== 'Việc giao' || t.isNew;
  return `<div class="row erow ${isLate(t) ? 'late' : ''}" data-erow="${esc(t.id)}"><div class="t"><b>${inFoc(t.pj) ? '<span class="tstar">★</span> ' : ''}${esc(t.title)}</b><small>${esc(t.id)}${t.pj ? ' · ' + esc(t.pj) : ''}${t.out ? ' · 🎯 ' + esc(short(t.out, 80)) : ''}${isLate(t) ? ' · <b class="red">trễ</b>' : ''}</small>
    ${ro ? `<small>${esc(t.who || '')} · hạn ${dm(t.due)} · ${esc(t.kind === 'Chờ duyệt' ? 'chờ chị duyệt' : t.st)}</small>` : `<div class="eform"><label>Người làm<input name="who" list="ppl" value="${esc(t.who || '')}"></label><label>Hạn<input type="date" name="due" value="${t.due ? `${t.due.getFullYear()}-${String(t.due.getMonth() + 1).padStart(2, '0')}-${String(t.due.getDate()).padStart(2, '0')}` : ''}"></label>
      <label>Tình trạng<select name="st">${TST.concat(TST.includes(t.st) ? [] : [t.st || 'Chưa làm']).map((x) => `<option ${x === (t.st || 'Chưa làm') ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label><button class="btn sm" data-tsave="${esc(t.id)}">Lưu</button></div>`}</div></div>`;
}
async function saveRow(id, btn) {
  const row = btn.closest('[data-erow]'), t = TASKS.find((x) => x.id === id); if (!row || !t) return;
  const who = row.querySelector('[name=who]').value.trim(), dv = row.querySelector('[name=due]').value, st = row.querySelector('[name=st]').value;
  const due = dv ? dv.split('-').reverse().join('/') : '';
  const old = t.due ? `${String(t.due.getDate()).padStart(2, '0')}/${String(t.due.getMonth() + 1).padStart(2, '0')}/${t.due.getFullYear()}` : '';
  const f = {}; if (who !== (t.who || '')) f['Người làm'] = who; if (due !== old) f['Hạn'] = due;
  if (!Object.keys(f).length && st === t.st) return toast('Chưa có gì thay đổi');
  if ('Người làm' in f && !who) return toast('Ghi người làm', 1);
  btn.disabled = true; btn.textContent = 'Đang lưu…';
  try {
    if (Object.keys(f).length) await papi('taskEdit', { code: id, fields: f });
    if (st !== t.st) await papi('task', { code: id, status: st, report: null });
    const raw = (RAW.tasks || []).find((x) => x['Mã'] === id);
    if (raw) { Object.assign(raw, f); raw['Trạng thái'] = st; }
    render(); toast('Đã lưu ' + id + '');
  } catch (err) { btn.disabled = false; btn.textContent = 'Lưu'; toast(err.message, 1); }
}

/* ---------- Ý tưởng ---------- */
function routeIdea(text) { for (const [k, ph, re] of ROUTES) if (re.test(text)) return [k, ph]; return ['Khác', 'Chiến lược']; }
function vIdeas() {
  const f = UI.idf, list = IDEAS.filter((i) => f === 'all' ? true : f === 'open' ? !/Bỏ|Đã chốt|Đưa vào/.test(i.st) : f === 'done' ? /Đã chốt|Đưa vào/.test(i.st) : /Bỏ/.test(i.st));
  return `<div class="box"><div class="idea-in"><textarea id="ideaT" placeholder="💡 Chị nghĩ ra gì, ghi ngay vào đây…"></textarea><div class="route" id="ideaR">Phân loại tự động theo nội dung.</div>
    <div class="form"><div class="two"><label>Vì sao, cơ hội gì<input id="ideaW"></label><label>Loại<select id="ideaK">${['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'].map((x) => `<option>${x}</option>`).join('')}</select></label></div></div>
    <div class="acts"><button class="btn" id="ideaSave">Lưu ý tưởng</button></div></div>
    <div class="sech"><div class="chips">${[['open', 'Đang mở'], ['done', 'Đã chốt'], ['drop', 'Bỏ'], ['all', 'Tất cả']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-idf="${k}">${l}</button>`).join('')}</div><a class="lnk" href="${SHEET + GID.idea}" target="_blank" rel="noopener">Mở tab Ý tưởng & Emergent ↗</a></div>
    ${list.length ? list.map((i) => { const [k, ph] = routeIdea(i.text + ' ' + (i.why || ''));
      return `<div class="row"><div class="ic">💡</div><div class="t"><b>${esc(i.text)} ${i.isNew || i.pend ? pendTag(1) : ''}</b><small>${esc(i.kind || '')} · ${esc(i.at || '')}${i.by ? ' · ' + esc(i.by) : ''} · gợi ý: ${PH_IC[ph] || ''} ${esc(ph)} (${esc(k)})${i.why ? ' · ' + esc(short(i.why, 80)) : ''}</small>${i.next ? `<small>➜ ${esc(i.next)}</small>` : ''}
        ${i.isNew ? '' : `<div class="acts" style="margin:6px 0 0"><select data-ist="${esc(i.id)}" class="chip">${['Mới', 'Đang cân nhắc', 'Thử nghiệm', 'Đưa vào chiến lược', 'Đã chốt', 'Bỏ'].map((x) => `<option ${x === i.st ? 'selected' : ''}>${x}</option>`).join('')}</select>
          <button class="chip" data-inext="${esc(i.id)}">Bước tiếp</button><button class="chip" data-imk="${esc(i.id)}">→ Marketing</button><button class="chip" data-ipj="${esc(i.id)}">→ Dự án</button><button class="chip" data-itask="${esc(i.id)}|${esc(ph)}">→ Việc ${esc(ph)}</button></div>`}</div></div>`; }).join('') : '<div class="empty">Chưa có ý tưởng nào ở mục này.</div>'}</div>`;
}

/* ---------- Kho ---------- */
function vKho() {
  const rows = []; const ys = [...new Set(STRATS.map((x) => String(x.year)))].sort().reverse();
  ys.forEach((y) => byFoc(STRATS.filter((x) => String(x.year) === y)).forEach((st) => { rows.push([st, 0]); byFoc(projsOf(st.id)).forEach((p) => rows.push([p, 1])); }));
  PROJS.filter((p) => !strat(p.sid)).forEach((p) => rows.push([p, 1]));
  const miss = rows.filter(([x]) => !x.isNew && (!khoUrl(x.id) || (khoRow(x.id) && !khoImg(x.id)))).length;
  return `<div class="box"><div class="sech"><h2>Kho tư liệu <small>${rows.length - miss}/${rows.length} có thư mục</small></h2><div class="acts" style="margin:0">${miss ? `<button class="btn sm" data-khomake>📂 Tạo thư mục còn thiếu (${miss} kho)</button>` : ''}<a class="btn gh sm" href="https://drive.google.com/drive/folders/1fG0fzU09VkQCzKMk9uzo8PjF3b7cIzTV" target="_blank" rel="noopener">📂 Mở kho trên Google Drive ↗</a><a class="lnk" href="${SHEET.split('#')[0]}" target="_blank" rel="noopener">Mở Strategy OS ↗</a></div></div>
    <p class="muted sm" style="margin-top:0">Mỗi chiến lược một thư mục Drive, dự án nằm trong thư mục chiến lược của nó. Tạo chiến lược hay dự án mới thì thư mục tự có khi gửi Sheets.</p>
    <div class="mxw"><table class="mx kt kho"><thead><tr><th></th><th>Mã</th><th>Tên</th><th>Thư mục Drive</th><th>Link khác</th></tr></thead><tbody>${rows.map(([x, lv]) => { const u = khoUrl(x.id), b = KHO[x.id], own = ((ST().kho || {})[x.id] || {}).links || [];
      return `<tr class="${lv ? 'kr1' : 'kr0'}"><td>${star(x.id)}</td><td>${esc(x.isNew ? 'mới' : x.id)}</td><td><a href="#${lv ? 'duan' : 'chienluoc'}/${esc(x.id)}" style="color:inherit">${lv ? '↳ ' : ''}${esc(short(x.name, 56))}</a></td>
        <td>${u ? `<a class="tag b" href="${esc(u)}" target="_blank" rel="noopener">📂 Mở ↗</a>${khoImg(x.id) ? ` <a class="tag" href="${esc(khoImg(x.id))}" target="_blank" rel="noopener">🖼 Hình ảnh</a>` : ''}` : `<span class="tag x">${x.isNew ? 'có khi gửi Sheets' : 'chưa có'}</span>`}</td>
        <td>${b && b.notion ? `<a href="${esc(b.url)}" target="_blank" rel="noopener">Notion ↗</a> ` : ''}${own.map((l) => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(short(l.n, 20))} ↗</a>`).join(' ')}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}
async function khoMake(btn) {
  btn.disabled = true; let made = 0;
  try {
    for (let i = 0; i < 12; i++) {
      btn.textContent = `Đang tạo thư mục… ${made ? '(' + made + ' xong)' : ''}`;
      const j = await api('khoEnsure', {}); made += ((j.result || {}).n || 0) + ((j.result || {}).subs || 0);
      if (!((j.result || {}).left > 0)) break;
    }
    toast(`Đã tạo thư mục cho ${made} kho trên Drive`); await load(true);
  } catch (err) { btn.disabled = false; btn.textContent = 'Thử lại'; toast(err.message, 1); }
}

/* ---------- hộp thoại ---------- */
function modal(title, body, onOk, okLabel = 'Lưu') {
  const el = document.createElement('div'); el.className = 'ov';
  el.innerHTML = `<div class="card"><div class="hd"><h2>${title}</h2><button class="x" data-x aria-label="Đóng">×</button></div><div class="form">${body}</div><div class="ft"><button class="btn gh" data-x>Đóng</button>${onOk ? `<button class="btn" data-ok>${okLabel}</button>` : ''}</div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) el.remove(); });
  const ok = el.querySelector('[data-ok]');
  if (ok) ok.onclick = async () => { ok.disabled = true; const l = ok.textContent; ok.textContent = 'Đang lưu…'; try { await onOk(el); el.remove(); } catch (err) { toast(err.message, 1); ok.disabled = false; ok.textContent = l; } };
  const f = el.querySelector('input,textarea,select'); if (f) setTimeout(() => f.focus(), 30);
  return el;
}
const fv = (el, n) => { const x = el.querySelector(`[name="${n}"]`); return x ? x.value.trim() : ''; };
async function put(type, body, msg) { const j = await api('put', { type, body }); if (j.task) { RAW.tasks = [j.task].concat(RAW.tasks || []); render(); toast((msg || 'Đã lưu') + ' · ' + (j.task['Mã'] || '') + ', phòng đó thấy ngay ở trang Việc'); return null; } if (j.mkreq) { STORE.state.mkreq = STORE.state.mkreq || {}; STORE.state.mkreq[j.mkreq['Mã']] = j.mkreq; render(); toast('Đã gửi Phòng Marketing'); return null; } STORE.queue = Q().filter((q) => q.id !== j.item.id).concat(j.item); render(); toast(msg || 'Đã lưu'); return j.item; }
async function setState(col, id, data) { await api('set', { col, id, data }); STORE.state[col] = STORE.state[col] || {}; if (data === null) delete STORE.state[col][id]; else STORE.state[col][id] = data; }
const pplList = () => `<datalist id="ppl">${peopleOf('').map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;

/** 19/12 chị dặn: chỉ chị xoá dự án. Bấm 2 lần cho chắc; dự án ẩn ngay ở mọi phòng, Sheets chép sang tab ẩn "Dự án đã xoá". */
async function projDel(id, btn) {
  const p = proj(id); if (!p || !ME.chi) return;
  if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = 'Bấm lần nữa để xoá'; return; }
  btn.disabled = true;
  try {
    await api('put', { type: 'projDel', body: { code: id, name: p.name || '' } });
    if (p.isNew) STORE.queue = Q().filter((q) => q.id !== id && (q.body || {}).code !== id);
    else { STORE.state.pdel = STORE.state.pdel || {}; STORE.state.pdel[id] = { at: '', by: ME.by, name: p.name }; STORE.queue = Q().filter((q) => !(q.type === 'projEdit' && q.body.code === id)).concat({ id: 'Q-del', type: 'projDel', body: { code: id, name: p.name }, at: '', by: ME.by }); }
    build(); location.hash = p.sid && strat(p.sid) ? 'chienluoc/' + p.sid : 'duan'; render(); toast('Đã xoá dự án ' + (p.name || id));
  } catch (err) { btn.disabled = false; toast(err.message, 1); }
}

/** 23/12: xoá chiến lược, bấm 2 lần. Ẩn ngay trên web; Strategy OS giữ dòng, đổi tên "[Đã xoá] …". Dự án bên trong vẫn giữ. */
async function stratDel(id, btn) {
  const s = strat(id); if (!s || !ME.chi) return;
  if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = 'Bấm lần nữa để xoá'; return; }
  btn.disabled = true;
  try {
    await api('put', { type: 'stratDel', body: { code: id, name: s.name || '' } });
    if (s.isNew) STORE.queue = Q().filter((q) => q.id !== id);
    else { STORE.state.sdel = STORE.state.sdel || {}; STORE.state.sdel[id] = { at: '', by: ME.by, name: s.name }; }
    build(); location.hash = 'chienluoc'; render(); toast('Đã xoá chiến lược ' + (s.name || id) + ' · dự án bên trong vẫn giữ');
  } catch (err) { btn.disabled = false; toast(err.message, 1); }
}

/** Tạo việc: key "s:ID" (chiến lược) hoặc "p:ID" (dự án), ph = phòng. */
function taskForm(key, ph, preset = {}) {
  const [kind, id] = key.split(':'), ps = kind === 's' ? projsOf(id) : [proj(id)].filter(Boolean);
  // ph '*': nút "+ Tạo việc" chung, chọn phòng ngay trong hộp (lỗi chạy thử 19/12: ô chọn phòng nằm riêng bên ngoài, để mặc định Sản phẩm thì việc mọi phòng dồn hết vào Sản phẩm)
  const all = ph === '*', rooms = all ? (Array.isArray(preset.rooms) && preset.rooms.length ? preset.rooms : PH) : [ph];
  const depts = [...new Set(rooms.flatMap((r) => deptsOf(r).map((d) => d + '|' + r)))];
  modal(all ? 'Tạo việc' : `Tạo việc cho ${esc(ph)}`, `<label>Việc cần làm<input name="title" value="${esc(preset.title || '')}" placeholder="Ví dụ: Chụp bộ ảnh kit nấm cho trang bán"></label>
    <label>Kết quả cần đạt<textarea name="out" rows="2">${esc(preset.out || '')}</textarea></label>
    <div class="two"><label>${all ? 'Phòng · bộ phận' : 'Bộ phận'}<select name="dept">${all ? '<option value="">Chọn phòng…</option>' : ''}${depts.map((x) => { const [d, r] = x.split('|'); return `<option value="${esc(d)}">${esc(all && d !== r ? r + ' · ' + d : d)}</option>`; }).join('')}</select></label><label>Giao cho<input name="who" list="pplph" value="${esc(preset.who || '')}"><datalist id="pplph">${peopleOf(all ? '' : ph).map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label></div>
    <div class="two"><label>Hạn<input type="date" name="due"></label><label>Gắn với<select name="pj">${kind === 's' ? `<option value="${esc(id)}">Chiến lược ${esc(id)}</option>` : ''}${ps.map((p) => `<option value="${esc(p.id)}" ${p.id === preset.pj ? 'selected' : ''}>${esc((p.isNew ? 'Dự án mới' : p.id) + ' · ' + short(p.name, 40))}</option>`).join('')}</select></label></div>
    <p class="muted sm" style="margin:0">Ghi vào Task OS · Bảng việc: cột Bộ phận, Mã dự án (hoặc mã chiến lược); Ghi chú ghi rõ dự án, chiến lược, bộ phận.</p>`, async (el) => {
    if (!fv(el, 'dept')) throw new Error('Chọn phòng giao việc');
    const who = fv(el, 'who'); if (!who) throw new Error('Chọn người làm');
    const pj = fv(el, 'pj'), P = proj(pj), S0 = strat(P ? P.sid : pj);
    const note = [P ? `Dự án ${P.isNew ? 'mới' : pj} · ${short(P.name, 60)}` : '', S0 ? `Chiến lược ${S0.id} · ${short(S0.name, 50)}` : '', 'Bộ phận ' + fv(el, 'dept'), preset.note || 'Tạo từ Phòng Chiến lược'].filter(Boolean).join(' · ');
    await put('addTask', { fields: { 'Bộ phận': fv(el, 'dept'), 'Công việc': fv(el, 'title'), 'Kết quả cần đạt': fv(el, 'out'), 'Người làm': who, 'Hạn': fv(el, 'due'), 'Mã dự án': pj, 'Ghi chú': note } }, 'Đã lưu việc');
  }, 'Tạo việc');
}
function stratForm() {
  const y = TODAY.getFullYear();
  modal('Tạo chiến lược', `<div class="two"><label>Năm<select name="year">${[y + 1, y, y + 2].map((x) => `<option>${x}</option>`).join('')}</select></label><label>Người phụ trách<input name="owner" list="ppl"></label></div>
    <label>Tên chiến lược<input name="name" placeholder="Ví dụ: Season Extension · mở rộng mùa kinh doanh"></label>
    <label>Objective · nội dung và mục tiêu<textarea name="goal" rows="3"></textarea></label><label>Goal · mức cần đạt<input name="target"></label>
    <label>Mốc quý<textarea name="quarters" rows="3" placeholder="Q1: …&#10;Q2: …"></textarea></label>
    <p class="muted sm" style="margin:0">Ghi vào Strategy OS · Chiến lược năm (Dự thảo, chờ chị duyệt). Thư mục kho tư liệu tự tạo khi gửi Sheets.</p>`, async (el) => {
    if (fv(el, 'name').length < 3) throw new Error('Ghi tên chiến lược');
    const it = await put('stratAdd', { year: fv(el, 'year'), name: fv(el, 'name'), goal: fv(el, 'goal'), target: fv(el, 'target'), owner: fv(el, 'owner'), quarters: fv(el, 'quarters') }, 'Đã lưu chiến lược');
    location.hash = '#chienluoc/' + it.id;
  }, 'Tạo chiến lược');
}
function projForm(sid, preset = {}) {
  sid = sid || (STRATS.find((s) => String(s.year) === String(TODAY.getFullYear() + 1)) || STRATS[0] || {}).id;
  modal('Tạo dự án', `<label>Chiến lược<select name="strategy">${STRATS.map((s) => `<option value="${esc(s.id)}" ${s.id === sid ? 'selected' : ''}>${esc(s.id + ' · ' + short(s.name, 50))}</option>`).join('')}</select></label>
    <label>Tên dự án<input name="name" value="${esc(preset.name || '')}"></label><label>Mục tiêu và đầu ra<textarea name="out" rows="3">${esc(preset.out || '')}</textarea></label>
    <div class="two"><label>KPI · đo bằng gì<input name="kpi"></label><label>Mức cần đạt<input name="target"></label></div>
    <div class="two"><label>Người chủ trì<input name="owner" list="ppl"></label><label>Bắt đầu<input type="date" name="start"></label></div><label>Kết thúc<input type="date" name="end"></label>
    <div class="lbl">Phòng liên quan <small class="muted">(chỉ phòng được chọn thấy dự án)</small></div><div class="chks">${ROOMS_ALL.map((r) => `<label class="chk"><input type="checkbox" name="r" value="${esc(r)}"> ${PH_IC[r] || '👥'} ${esc(r)}</label>`).join('')}</div>
    <p class="muted sm" style="margin:0">Ghi vào Strategy OS · tab Dự án chiến lược (mã tự tăng, trạng thái Dự thảo, chờ chị duyệt). Thư mục kho tư liệu tự tạo trong thư mục chiến lược. Ngân sách đi qua Đề xuất ngân sách.</p>`, async (el) => {
    const depts = [...el.querySelectorAll('input[name=r]:checked')].map((x) => x.value).join(', ');
    if (!depts) throw new Error('Chọn phòng liên quan cho dự án');
    const it = await put('projAdd', { strategy: fv(el, 'strategy'), name: fv(el, 'name'), out: fv(el, 'out'), kpi: fv(el, 'kpi'), target: fv(el, 'target'), owner: fv(el, 'owner'), start: fv(el, 'start'), end: fv(el, 'end'), depts }, 'Đã lưu dự án');
    if (preset.idea) await put('ideaUpdate', { code: preset.idea, status: 'Đưa vào chiến lược', next: 'Thành dự án: ' + fv(el, 'name') });
    location.hash = '#duan/' + it.id;
  }, 'Tạo dự án');
}
function mkForm(sid, pj, preset = {}) {
  const ps = sid ? projsOf(sid) : [];
  const el = modal('Gửi yêu cầu cho Phòng Marketing', `<label>Cần Marketing làm gì<textarea name="need" rows="3" placeholder="Ví dụ: Chiến dịch mở cửa Vườn 26–27/12, 10 clip, 2 live">${esc(preset.need || '')}</textarea></label>
    <label>Bối cảnh<textarea name="ctx" rows="2">${esc(preset.ctx || '')}</textarea></label>
    <div class="two"><label>Dự án<select name="proj"><option value="">(không gắn dự án)</option>${ps.filter((p) => !p.isNew).map((p) => `<option value="${esc(p.id)}" ${p.id === pj ? 'selected' : ''}>${esc(p.id + ' · ' + short(p.name, 36))}</option>`).join('')}</select></label><label>Cần trước<input type="date" name="due"></label></div>
    <div class="two"><label>Ưu tiên<select name="prio"><option>Bình thường</option><option>Gấp</option></select></label></div>
    <label>Sản phẩm (chọn nhiều)<input name="pq" placeholder="Tìm mã hoặc tên…"></label><div class="plist" id="mkPl"></div>
    <p class="muted sm" style="margin:0">Ghi vào Marketing OS · tab Yêu cầu các phòng (Phòng gửi = Chiến lược). Phòng Marketing đọc và đề xuất chiến dịch, chị duyệt.</p>`, async (el) => {
    await put('mktReq', { need: fv(el, 'need'), ctx: fv(el, 'ctx'), proj: fv(el, 'proj') || pj || '', strat: sid || '', prods: [...el.querySelectorAll('[data-mp]:checked')].map((x) => x.dataset.mp).join(', '), due: fv(el, 'due'), prio: fv(el, 'prio'), idea: preset.idea || '' }, 'Đã lưu yêu cầu');
  }, 'Gửi yêu cầu');
  // Sản phẩm: tick nhiều mã từ Product OS (mặc định tick sẵn sản phẩm đã chọn cho chiến lược)
  const all = prodList(), on = new Set((ST().sprods || {})[sid] || []);
  const draw = () => { const q = fv(el, 'pq').toLowerCase(); $('#mkPl', el).innerHTML = all.filter((x) => on.has(x[0]) || !q || (x[0] + ' ' + x[1]).toLowerCase().includes(q)).slice(0, 60).map((x) => `<label class="pi"><input type="checkbox" data-mp="${esc(x[0])}" ${on.has(x[0]) ? 'checked' : ''}> ${esc(x[1])} <small class="muted">${esc(x[0])}</small></label>`).join('') || '<div class="muted sm">Không thấy.</div>'; };
  draw(); el.querySelector('[name=pq]').oninput = draw;
  el.addEventListener('change', (e) => { const c = e.target.dataset && e.target.dataset.mp; if (c) e.target.checked ? on.add(c) : on.delete(c); });
}
/** Chị duyệt / không duyệt đề xuất ngân sách: việc Tài chính → Hoàn thành / Đã hủy; duyệt thì cộng vào Ngân sách được duyệt của dự án. */
async function budDecide(code, ok, btn) {
  const t = TASKS.find((x) => x.id === code); if (!t) return;
  const amt = num((t.title.match(/ngân sách\s+([\d.,]+)/i) || [])[1]), p = proj(t.pj);
  if (!await ask((ok ? 'Duyệt ' : 'Không duyệt ') + t.title + (ok && p && amt ? `?\nNgân sách được duyệt của ${p.id} sẽ thành ${money(p.budget + amt)}.` : '?'))) return;
  btn.disabled = true;
  try {
    const raw = (RAW.tasks || []).find((x) => x['Mã'] === code), row = raw && raw._row;
    await papi('task', { row, code, status: ok ? 'Hoàn thành' : 'Đã hủy', report: (ok ? 'Chị duyệt ' : 'Chị không duyệt ') + new Date().toLocaleDateString('vi-VN') });
    if (ok && p && amt) { const pr = (RAW.projects || []).find((x) => x['Project ID'] === p.id); await papi('projEdit', { row: pr && pr._row, code: p.id, budget: String(p.budget + amt) }); if (pr) pr['Ngân sách'] = String(p.budget + amt); }
    if (raw) raw['Trạng thái'] = ok ? 'Hoàn thành' : 'Đã hủy';
    render(); toast(ok ? 'Đã duyệt ngân sách' : 'Đã ghi không duyệt');
  } catch (err) { btn.disabled = false; toast(err.message, 1); }
}
function budgetForm(key) {
  const ps = key.includes('-S') ? projsOf(key).filter((p) => !p.isNew) : [proj(key)].filter((p) => p && !p.isNew);
  if (!ps.length) return toast('Dự án cần có mã trước (gửi Sheets xong) mới đề xuất ngân sách được', 1);
  modal('Đề xuất ngân sách', `<label>Dự án<select name="pj">${ps.map((p) => `<option value="${esc(p.id)}">${esc(p.id + ' · ' + short(p.name, 40))}</option>`).join('')}</select></label>
    <div class="two"><label>Số tiền (đồng)<input name="amt" inputmode="numeric" placeholder="25000000"></label><label>Cần trước<input type="date" name="due"></label></div>
    <label>Chi cho việc gì<textarea name="why" rows="3"></textarea></label>
    <p class="muted sm" style="margin:0">Ghi thành việc cho Tài chính trong Task OS: Tài chính phản biện, chị duyệt. Không tự duyệt.</p>`, async (el) => {
    const amt = num(fv(el, 'amt')); if (!amt) throw new Error('Ghi số tiền');
    await put('addTask', { fields: { 'Bộ phận': deptsOf('Tài chính')[0], 'Công việc': `Đề xuất ngân sách ${amt.toLocaleString('vi-VN')}đ cho ${fv(el, 'pj')}`, 'Kết quả cần đạt': fv(el, 'why') + ' · Tài chính phản biện, chị duyệt', 'Người làm': 'Chị Thương', 'Hạn': fv(el, 'due'), 'Mã dự án': fv(el, 'pj'), 'Ghi chú': 'Đề xuất ngân sách từ Phòng Chiến lược, chưa duyệt' } }, 'Đã lưu đề xuất');
  }, 'Gửi đề xuất');
}
/** Nhờ AI: ghi một việc cho Trợ lý AI trong Task OS (hàng chờ AI). Trợ lý đọc, mở các hệ thống và làm. */
function aiForm(what, id) {
  const s = strat(id), p = proj(id), name = s ? s.name : p ? p.name : id;
  const sys = ['Strategy OS', 'Task OS'].concat(/đánh giá/i.test(what) ? ['Financial OS', 'Customer & Sales OS'] : [], /kế hoạch/i.test(what) ? ['People OS', 'Marketing OS', 'Product OS'] : [], /ảnh|thư mục/i.test(what) ? ['Google Drive'] : []);
  const pj = p && !p.isNew ? id : s ? id : '';
  modal('✦ ' + esc(what), `<div class="note">Việc này vào <b>hàng chờ AI</b>: ghi thành một việc cho Trợ lý AI trong Task OS (Người làm = Trợ lý AI, gắn ${esc(pj || 'mã')}). Trợ lý đọc hàng chờ, mở ${esc(sys.join(', '))} để làm, rồi ghi kết quả vào việc đó.</div>
    <label>Chị dặn thêm<textarea name="ask" rows="3" placeholder="Ví dụ: tập trung khách trường quận 7, ngân sách dưới 30 triệu"></textarea></label>`, async (el) => {
    await put('addTask', { fields: { 'Bộ phận': 'Quản lý', 'Công việc': `AI · ${what}: ${short(name, 120)}`, 'Kết quả cần đạt': (fv(el, 'ask') ? 'Chị dặn: ' + fv(el, 'ask') + ' · ' : '') + 'Mở: ' + sys.join(', '), 'Người làm': 'Trợ lý AI', 'Mã dự án': pj, 'Ghi chú': 'Hàng chờ AI · từ Phòng Chiến lược' } }, 'Đã đưa vào hàng chờ AI');
  }, 'Đưa vào hàng chờ AI');
}
function queueBox() {
  const q = Q(), last = STORE.last;
  const el = modal('Thay đổi chờ gửi Google Sheets', `<p class="muted" style="margin:0">Mọi thay đổi lưu trên web trước. Cứ 10 phút hệ thống gửi một đợt lên Sheets${last ? `, lần gần nhất ${esc(last.when)} (${last.n} dòng${last.err ? `, ${last.err} lỗi` : ''})` : ''}.</p>
    ${q.length ? q.map((x) => `<div class="row"><div class="t"><b>${esc(cl_what(x))}</b><small>${esc(x.at)} · ${esc(x.by)}</small>${x.err ? `<small class="red">⚠ ${esc(x.err)}</small>` : ''}</div><button class="lnk" data-drop="${esc(x.id)}">Bỏ</button></div>`).join('') : '<div class="empty">Không có gì chờ gửi.</div>'}
    ${(STORE.log || []).length ? `<h2 style="font-size:16px;margin-top:8px">Đã gửi gần đây</h2>${STORE.log.slice(0, 8).map((l) => `<div class="sm">✓ ${esc(l.what)} ${l.code ? '→ ' + esc(l.code) : ''} <span class="muted">${esc(l.at)}</span></div>`).join('')}` : ''}`,
    q.length ? async (ov) => {
      // Dòng đang gửi (chị OK 19/12): gửi mất 30–60 giây, hiện số mục và số giây để biết máy không treo
      const t0 = Date.now(), bar = document.createElement('div'); bar.className = 'msg'; bar.style.marginTop = '10px'; ov.querySelector('.form').appendChild(bar);
      const tick = () => { const s = Math.round((Date.now() - t0) / 1000); bar.innerHTML = `⏳ <b>Đang gửi ${q.length} mục lên Google Sheets… ${s} giây</b><br><small class="muted">Thường mất 30–60 giây. Chị cứ để trang mở, xong em báo.</small>`; };
      tick(); const iv = setInterval(tick, 1000);
      let j; try { j = await api('sync', {}); } finally { clearInterval(iv); bar.remove(); }
      STORE.queue = j.queue; STORE.log = j.log; toast(`Đã gửi ${j.result.n} dòng${j.result.err ? `, ${j.result.err} lỗi` : ''}`); await load(true); } : null, 'Gửi ngay');
  el.addEventListener('click', async (e) => { const b = e.target.closest('[data-drop]'); if (!b) return; await api('drop', { id: b.dataset.drop }); STORE.queue = Q().filter((x) => x.id !== b.dataset.drop); el.remove(); render(); queueBox(); });
}
function cl_what(q) { const b = q.body; return { stratEdit: 'Sửa chiến lược ' + b.code, projEdit: 'Sửa dự án ' + b.code, projAdd: 'Tạo dự án: ' + b.name, projDel: 'Xoá dự án ' + b.code + (b.name ? ': ' + b.name : ''), addTask: 'Việc: ' + (b.fields || {})['Công việc'], idea: 'Ý tưởng: ' + short(b.text, 60), ideaUpdate: 'Cập nhật ý tưởng ' + b.code, mktReq: 'Yêu cầu Marketing: ' + short(b['Cần Marketing làm gì'], 60) }[q.type] || q.type; }
function ideaModal() {
  modal('💡 Ghi ý tưởng', `<label>Ý tưởng<textarea name="text" rows="3"></textarea></label><div class="route" id="mR">Phân loại tự động theo nội dung.</div><label>Vì sao, cơ hội gì<input name="why"></label>
    <label>Loại<select name="kind">${['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'].map((x) => `<option>${x}</option>`).join('')}</select></label>`, async (el) => saveIdea(fv(el, 'text'), fv(el, 'why'), fv(el, 'kind')));
  const t = $('.ov [name="text"]'); t.addEventListener('input', () => { const [k, ph] = routeIdea(t.value); $('#mR').textContent = t.value.trim() ? `Gợi ý: ${PH_IC[ph] || ''} ${ph} · ${k}` : 'Phân loại tự động theo nội dung.'; });
}
async function saveIdea(text, why, kind) { const [k, ph] = routeIdea(text + ' ' + why); await put('idea', { text, why, kind, link: `Phòng: ${ph} · ${k}` }, 'Đã lưu ý tưởng'); }
function pickProd(sid) {
  const all = prodList(), cur = new Set((ST().sprods || {})[sid] || []);
  const el = modal('Chọn sản phẩm cho chiến lược', `<input name="q" placeholder="Tìm mã hoặc tên…"><div id="pl" style="max-height:50vh;overflow:auto"></div>`, null);
  const draw = () => { const q = fv(el, 'q').toLowerCase(); $('#pl', el).innerHTML = all.filter((p) => !q || (p[0] + ' ' + p[1]).toLowerCase().includes(q)).slice(0, 80).map((p) => `<label class="row" style="cursor:pointer"><input type="checkbox" data-pc="${esc(p[0])}" ${cur.has(p[0]) ? 'checked' : ''} style="width:auto"><div class="t"><b>${esc(p[1])}</b><small>${esc(p[0])} · ${esc(p[2] || '')}${p[3] ? ' · ' + money(p[3]) : ''}</small></div></label>`).join('') || '<div class="empty">Không thấy.</div>'; };
  draw(); el.querySelector('[name="q"]').oninput = draw;
  el.addEventListener('change', async (e) => { const c = e.target.dataset.pc; if (!c) return; e.target.checked ? cur.add(c) : cur.delete(c); try { await setState('sprods', sid, [...cur]); render(); } catch (err) { toast(err.message, 1); } });
}
function shrink(file, max) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Không đọc được ảnh')); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.72)); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }

/* ---------- sự kiện ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-khosel],[data-cell],[data-kph],[data-bdl]'); if (!t) return;
  const d = t.dataset, r = route();
  if (d.star) { e.preventDefault(); e.stopPropagation(); return toggleStar(d.star, t); }
  try {
    if (d.cvph !== undefined) { const [id, ph] = d.cvph.split('|'); UI.cvph = UI.cvph || {}; UI.cvph[id] = ph; return render(); }
    if (d.bud) { const [code, k] = d.bud.split('|'); return budDecide(code, k === 'ok', t); }
    if (d.kpirep) return kpiReport(d.kpirep);
    if (d.vch) { const [k, id] = d.vch.split('|'); return vchForm(k, id); }
    if (d.perm) { const [id, row] = d.perm.split('|'); return permForm(id, +row); }
    if (d.permok) { const r = (RAW.projPerms || []).find((x) => x.row === +d.permok); if (!r) return; t.disabled = true; return permSave(r.code, r, { ns: r.ns, area: r.area, allow: r.allow, ask: r.ask, review: r.review, status: 'Đã giao' }).catch((err) => { t.disabled = false; toast(err.message, 1); }); }
    if (d.rooms) return roomForm(d.rooms);
    if (d.rowedit) { e.preventDefault(); const [k, id] = d.rowedit.split('|'); UI.goedit = id; UI.sub[id] = 'tt'; location.hash = (k === 'st' ? 'chienluoc/' : 'duan/') + id; return; }
    if (d.stdel) { e.preventDefault(); return stratDel(d.stdel, t); }
    if (d.pjdel) { e.preventDefault(); return projDel(d.pjdel, t); }
    if (d.taskph) return taskForm(d.taskph, '*', { rooms: phShown(d.taskph, []) });
    if (d.kph) { UI.kph = UI.kph === d.kph ? '' : d.kph; return render(); }
    if (d.cph) { UI.cph = UI.cph === d.cph ? '' : d.cph; UI.cpj = ''; render(); const c = $('#cedit'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (d.cpj !== undefined) { UI.cpj = d.cpj; return render(); }
    if (d.tsave) return saveRow(d.tsave, t);
    if (d.newstrat !== undefined) return stratForm();
    if (d.khomake !== undefined) return khoMake(t);
    if (t.id === 'qBtn') return queueBox();
    if (t.id === 'ideaBtn') return ideaModal();
    if (t.id === 'ideaSave') { const x = $('#ideaT'); if (x.value.trim().length < 4) return toast('Ghi ý tưởng rõ hơn giúp chị', 1); t.disabled = true; await saveIdea(x.value.trim(), $('#ideaW').value.trim(), $('#ideaK').value); return; }
    if (d.per) { UI.per = d.per; UI.off = 0; return render(); }
    if (d.off) { UI.off += +d.off; return render(); }
    if (d.more) { UI.open[d.more] = 1; return render(); }
    if (d.sub) { const [id, k] = d.sub.split('|'); UI.sub[id] = k; UI.edit = ''; return render(); }
    if (d.bdl) { UI.open['bdl:' + d.bdl] = !UI.open['bdl:' + d.bdl]; const y = window.scrollY; render(); return window.scrollTo(0, y); }
    if (d.budgo) { UI.sub[d.budgo] = 'tc'; UI.open['bdl:' + d.budgo] = 1; return render(); }
    if (d.edit) { UI.edit = d.edit; return render(); }
    if (d.cancel !== undefined) { UI.edit = ''; return render(); }
    if (d.ph) { const [k, ph] = d.ph.split('|'); UI.ph[k] = UI.ph[k] === ph ? '' : ph; return render(); }
    if (d.task) { const [k, ph] = d.task.split(/\|(?=[^|]+$)/); return taskForm(k, ph, d.pre ? { title: d.pre } : {}); }
    if (d.newproj !== undefined) return projForm(d.newproj);
    if (d.attach) {
      const sid = d.attach, others = PROJS.filter((p) => p.sid !== sid && !p.isNew && running(p));
      return modal('Gắn dự án có sẵn vào chiến lược', `<label>Dự án<select name="pj">${others.map((p) => `<option value="${esc(p.id)}">${esc(p.id + ' · ' + short(p.name, 44))}${p.sid ? ' (đang ở ' + esc(p.sid) + ')' : ''}</option>`).join('')}</select></label><p class="muted sm" style="margin:0">Đổi cột Mã chiến lược của dự án trong Strategy OS.</p>`, async (el) => { await put('projEdit', { code: fv(el, 'pj'), strategy: sid }); });
    }
    if (d.pickprod) return pickProd(d.pickprod);
    if (d.plpick) return pickPlink(d.plpick);
    if (d.plrm) { const [pj, c] = d.plrm.split('|'); await plink(c, pj, 0); toast('Đã bỏ sản phẩm'); return render(); }
    if (d.pptask) { const [pj, c] = d.pptask.split('|'); const x = prodInfo(c); return taskForm('p:' + pj, 'Sản phẩm', { title: x[1] + ' (' + c + '): ', pj, note: 'Sản phẩm ' + c + ' · tạo từ Phòng Chiến lược' }); }
    if (d.wfpick) return pickWf(d.wfpick);
    if (d.wfnew) return wfNewForm(d.wfnew);
    if (d.wfrun) { const [o, w] = d.wfrun.split('|'); return wfRunForm(o, w); }
    if (d.wfrm) { const [o, w] = d.wfrm.split('|'); await setState('wf', o, ((ST().wf || {})[o] || []).filter((x) => x !== w)); return render(); }
    if (d.unprod) { const [sid, c] = d.unprod.split('|'); await setState('sprods', sid, ((ST().sprods || {})[sid] || []).filter((x) => x !== c)); return render(); }
    if (d.ptask) { const [sid, c] = d.ptask.split('|'); const p = prodList().find((x) => x[0] === c); return taskForm('s:' + sid, 'Sản phẩm', { title: (p ? p[1] : c) + ' (' + c + '): ', note: 'Sản phẩm ' + c + ' · tạo từ Phòng Chiến lược' }); }
    if (d.mkreq) return mkForm(d.mkreq, d.mkpj !== undefined ? d.mkpj : r.v === 'duan' ? r.id : '');
    if (d.budget) return budgetForm(d.budget);
    if (d.ai) { const [w, id] = d.ai.split('|'); return aiForm(w, id); }
    if (d.from) { const [id, k, ph] = d.from.split('|'); const p = proj(id); if (k === 'task') return taskForm('p:' + id, ph); if (k === 'mk') return mkForm(p.sid, p.isNew ? '' : id); if (k === 'budget') return budgetForm(id); if (k === 'ai') return aiForm('Chia việc cho dự án', id); }
    if (d.cover) {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { const src = await shrink(f, 1100); await setState('covers', d.cover, { src, at: new Date().toLocaleString('vi-VN') }); render(); toast('Đã đổi ảnh bìa'); } catch (err) { toast(err.message, 1); } };
      return inp.click();
    }
    if (d.khoup) return khoUpForm(d.khoup);
    if (d.khofolder) return khoFolderForm(d.khofolder);
    if (d.addlink) return modal('Thêm link vào kho', `<label>Tên<input name="n" placeholder="Ví dụ: Ảnh khảo sát chợ nổi"></label><label>Link (Drive, Notion, Canva…)<input name="u" placeholder="https://"></label><label>Loại<select name="k"><option>Thư mục Drive</option><option>Hình ảnh</option><option>Tài liệu chiến lược</option><option>Nghiên cứu thị trường</option><option>Khác</option></select></label>`, async (el) => {
      const u = fv(el, 'u'); if (!/^https:\/\//.test(u)) throw new Error('Link phải bắt đầu bằng https://');
      const cur = khoOf(d.addlink).own; await setState('kho', d.addlink, { links: (cur.links || []).concat({ n: fv(el, 'n') || u, u, k: fv(el, 'k'), at: new Date().toLocaleDateString('vi-VN') }) }); render(); toast('Đã thêm vào kho');
    });
    if (d.dellink) { const [id, i] = d.dellink.split('|'); const cur = khoOf(id).own; const links = (cur.links || []).filter((_, j) => j !== +i); await setState('kho', id, links.length ? { links } : null); return render(); }
    if (d.khosel) { UI.kho = d.khosel; render(); return window.scrollTo(0, 0); }
    if (d.cell) { const [pid, ph] = d.cell.split('|'); UI.cph = ph; UI.cpj = pid; render(); const c = $('#cedit'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (d.pjf) { UI.pjf = d.pjf; return render(); }
    if (d.idf) { UI.idf = d.idf; return render(); }
    if (d.inext) { const i = IDEAS.find((x) => x.id === d.inext); return modal('Bước tiếp', `<label>Bước tiếp<textarea name="next" rows="3">${esc(i.next || '')}</textarea></label>`, async (el) => { await put('ideaUpdate', { code: i.id, next: fv(el, 'next') }); }); }
    if (d.imk) { const i = IDEAS.find((x) => x.id === d.imk); return mkForm('', '', { need: i.text, ctx: i.why || '', idea: i.id }); }
    if (d.ipj) { const i = IDEAS.find((x) => x.id === d.ipj); return projForm((STRATS.find((s) => String(s.year) === String(TODAY.getFullYear() + 1)) || STRATS[0] || {}).id, { name: i.text.slice(0, 120), out: i.why || '', idea: i.id }); }
    if (d.itask) { const [id, ph] = d.itask.split('|'); const i = IDEAS.find((x) => x.id === id); const s = STRATS.find((x) => String(x.year) === String(TODAY.getFullYear() + 1)) || STRATS[0]; return taskForm('s:' + s.id, PH.includes(ph) ? ph : 'Kế hoạch', { title: i.text.slice(0, 200), note: 'Ý tưởng ' + i.id + ' · tạo từ Phòng Chiến lược' }); }
  } catch (err) { toast(err.message, 1); }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const [kind, id] = f.dataset.form.split('|'), b = { code: id }, fd = new FormData(f);
  const cur = kind === 'strat' ? strat(id) : proj(id);
  for (const [k, v] of fd.entries()) { const key = k, val = String(v).trim(); const old = kind === 'proj' && (k === 'start' || k === 'end') ? iso(cur[k]) : k === 'strategy' ? cur.sid : cur[k]; if (val !== String(old || '').trim()) b[key] = val; }
  if (Object.keys(b).length === 1) { UI.edit = ''; return render(); }
  const btn = f.querySelector('.btn'); btn.disabled = true;
  try { UI.edit = ''; await put(kind === 'strat' ? 'stratEdit' : 'projEdit', b); } catch (err) { btn.disabled = false; toast(err.message, 1); }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'khoSel') { UI.kho = t.value; return render(); }
  if (t.dataset.ist) { try { await put('ideaUpdate', { code: t.dataset.ist, status: t.value }); } catch (err) { toast(err.message, 1); } }
});
document.addEventListener('input', (e) => { if (e.target.id === 'ideaT') { const [k, ph] = routeIdea(e.target.value); $('#ideaR').textContent = e.target.value.trim() ? `Gợi ý: ${PH_IC[ph] || ''} ${ph} · ${k}` : 'Phân loại tự động theo nội dung.'; } });
// Không tự làm mới theo giờ: số mới lấy khi chị bấm chuyển tab (Tổng quan → Chiến lược…), để trang không tự nhảy khi đang xem.
let LOADED = 0;
window.addEventListener('hashchange', () => { UI.edit = UI.goedit || ''; UI.goedit = ''; render(); window.scrollTo(0, 0); if (Date.now() - LOADED > 15000) load(false, true).catch(() => {}); });

async function load(refresh, quiet) {
  const j = await api('data', null, refresh ? '&refresh=1' : '');
  const sig = (x) => x ? x.at + '|' + JSON.stringify(x.store && x.store.queue || []).length + '|' + JSON.stringify((x.data || {}).dh || []).length : '';
  const same = quiet && RAW && sig({ at: AT, store: STORE, data: RAW }) === sig(j);
  CSRF = j.csrf || CSRF; ME = { name: j.name, by: j.by, chi: !!j.chi }; RAW = j.data; STORE = j.store; AT = j.at; LOADED = Date.now();
  if (!same) render();
  if (!$('#ppl')) document.body.insertAdjacentHTML('beforeend', pplList());
  if (j.stale) toast('Đang xem bản lưu cũ: ' + j.stale, 1);
}
(async () => {
  try { await load(); } catch (err) { $('#app').innerHTML = `<div class="box"><div class="empty">Không mở được Phòng Chiến lược: ${esc(err.message)}</div><button class="btn" onclick="location.reload()">Tải lại</button></div>`; return; }
  try { const m = await api('mkt'); MKT = m.mkt || MKT; render(); } catch (err) { /* sản phẩm dùng danh sách sẵn có */ }
})();

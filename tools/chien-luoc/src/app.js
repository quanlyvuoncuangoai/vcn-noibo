/* Phòng Chiến lược · noibo. Đọc Strategy OS, Task OS (qua noibo), lưu thay đổi trên web, Sheets nhận theo đợt 30 phút. */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'chienluoc-api.php';
const SHEET = 'https://docs.google.com/spreadsheets/d/1g1CBB5bW-XRzz4LMAOZchw2-w5eqjiw5M7Y0EUawMmA/edit#gid=';
const GID = { strat: 1531606414, proj: 605953742, idea: 2026121601 };
const TASKSHEET = 'https://docs.google.com/spreadsheets/d/1mg4gyCZ2GtAM0qPh2VRbarT777HjBY8k8R1nAKLaYuY/edit';
let CSRF = '', ME = { name: '', by: '' };
let RAW = null, STORE = { state: {}, queue: [], log: [], last: null }, MKT = { products: [], camps: [], reqs: [] }, AT = 0;
const UI = { per: 'm', off: 0, sub: {}, ph: {}, pjf: 'run', idf: 'open', open: {} };

async function api(a, body, q = '') {
  const r = await fetch(API + '?a=' + a + q, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': CSRF }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' });
  let j = null; try { j = await r.json(); } catch (e) { throw new Error('Máy chủ trả lời lạ (mã ' + r.status + ')'); }
  if (!j.ok) throw new Error(j.error || 'Lỗi');
  return j;
}
function toast(m, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), err ? 6000 : 3500); }

/* ---------- ngày, số ---------- */
const pdv = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
const TODAY = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
const dm = (d) => d ? d.getDate() + '/' + (d.getMonth() + 1) : '—';
const iso = (s) => { const d = pdv(s); return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : ''; };
const num = (v) => Number(String(v ?? '').replace(/[^\d-]/g, '')) || 0;
const money = (n) => !n ? '—' : n >= 1e9 ? (n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ' : n >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu' : n.toLocaleString('vi-VN') + 'đ';
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const short = (s, n = 80) => (s = String(s || '').replace(/\s+/g, ' ').trim()).length > n ? s.slice(0, n - 1) + '…' : s;
const sv = (s, ic) => `<svg viewBox="0 0 24 24">${ic}</svg>`;
const ICON = '<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>';

/* ---------- phòng ban ---------- */
const PH = ['Sản phẩm', 'Marketing', 'Sale', 'Vận hành', 'Supply', 'Tài chính', 'Kế hoạch'];
const PH_IC = { 'Sản phẩm': '🎁', Marketing: '📣', Sale: '🤝', 'Vận hành': '🌿', Supply: '📦', 'Tài chính': '💰', 'Kế hoạch': '🗂️' };
const DEPT_PH = { 'Chăm vườn': 'Vận hành', 'Điều hành': 'Vận hành', 'Vận hành': 'Vận hành', 'Kho & mua hàng': 'Supply', 'Sale': 'Sale', 'Sản phẩm': 'Sản phẩm', 'Marketing': 'Marketing', 'Quản lý': 'Kế hoạch', 'Tài chính': 'Tài chính', 'Kế toán': 'Tài chính' };
const toPh = (d) => DEPT_PH[d] || d || 'Kế hoạch';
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
  STRATS = yrs.map((s) => { const q = qOf('stratEdit', s.id); return { ...s, ...(q ? q.body : {}), pend: q ? Object.keys(q.body).filter((k) => k !== 'code') : [] }; });
  PROJS = (RAW.projects || []).filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || '')).map((p) => {
    const o = { id: p['Project ID'], sid: p['Mã chiến lược'], name: p['Tên dự án chiến lược'], out: p['Mục đích và đầu ra'], kpi: p['KPI'], target: p['Mức mục tiêu'], actual: p['Kết quả thực tế'],
      start: p['Bắt đầu dự kiến'], end: p['Kết thúc dự kiến'], status: p['Trạng thái kế hoạch'], depts: p['Bộ phận đã phân công'], budget: num(p['Ngân sách']), approve: p['Duyệt'], owner: p['Người chủ trì'], pend: [] };
    const q = qOf('projEdit', o.id); if (q) { Object.assign(o, q.body); o.pend = Object.keys(q.body).filter((k) => k !== 'code'); }
    return o;
  });
  Q().filter((q) => q.type === 'projAdd').forEach((q) => PROJS.push({ id: q.id, sid: q.body.strategy, name: q.body.name, out: q.body.out, kpi: q.body.kpi, target: q.body.target, owner: q.body.owner, start: q.body.start, end: q.body.end, status: 'Dự thảo', approve: 'Chờ duyệt', budget: 0, isNew: true, pend: ['all'], err: q.err }));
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
const running = (p) => !/hoàn thành|tạm dừng|hủy/i.test(p.status || '');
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
const pendTag = (on, err) => on ? `<span class="pend" title="${esc(err || 'Đã lưu trên web, Sheets nhận ở đợt gửi tới')}">${err ? '⚠ lỗi gửi' : 'chờ gửi Sheets'}</span>` : '';
const cover = (id) => (ST().covers || {})[id];

/* ---------- kỳ ---------- */
function period() {
  const y = TODAY.getFullYear(), m = TODAY.getMonth(), o = UI.off;
  if (UI.per === 'y') return { a: new Date(y + o, 0, 1), b: new Date(y + o, 11, 31), label: 'Năm ' + (y + o) };
  if (UI.per === 'q') { const q0 = Math.floor(m / 3) + o, yy = y + Math.floor(q0 / 4), q = ((q0 % 4) + 4) % 4; return { a: new Date(yy, q * 3, 1), b: new Date(yy, q * 3 + 3, 0), label: `Quý ${q + 1}/${yy}`, q: q + 1, y: yy }; }
  const d = new Date(y, m + o, 1); return { a: d, b: new Date(d.getFullYear(), d.getMonth() + 1, 0), label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}` };
}
const pjIn = (p, r) => { const a = pdv(p.start), b = pdv(p.end) || a; if (!a && !b) return false; return (a || b) <= r.b && b >= r.a; };
const tIn = (t, r) => t.due && t.due >= r.a && t.due <= r.b;

/* ---------- khung trang ---------- */
const TABS = [['tongquan', 'Tổng quan'], ['chienluoc', 'Chiến lược'], ['duan', 'Dự án'], ['dieuphoi', 'Điều phối'], ['ytuong', 'Ý tưởng'], ['kho', 'Kho']];
const route = () => { const [v, id] = (location.hash.slice(1) || 'tongquan').split('/'); return { v: TABS.some((t) => t[0] === v) ? v : 'tongquan', id: id ? decodeURIComponent(id) : '' }; };
function shell() {
  const r = route(), n = Q().length, er = Q().filter((q) => q.err).length;
  const waitN = TASKS.filter((t) => t.kind === 'Chờ duyệt' && !isDone(t)).length + PROJS.filter((p) => waitAp(p) && running(p)).length;
  return `<div class="top"><div class="logo">${sv(0, ICON)}</div><div><h1>Phòng Chiến lược</h1><small>Chiến lược, dự án và ý tưởng của Vườn Của Ngoại</small></div>
    <div class="r"><button class="pill ${er ? 'w' : n ? 'w' : 'ok'}" id="qBtn">${er ? `⚠ ${er} lỗi gửi · ` : ''}${n ? `${n} thay đổi chờ gửi Sheets` : '✓ Đã khớp Sheets'}</button><button class="btn sun sm" id="ideaBtn">💡 Ghi ý tưởng</button></div></div>
    <nav class="tabs">${TABS.map(([k, l]) => `<a href="#${k}" class="${r.v === k ? 'on' : ''}">${l}${k === 'tongquan' && waitN ? `<span class="n">${waitN}</span>` : ''}</a>`).join('')}</nav>
    <div id="view">${view(r)}</div>`;
}
function view(r) {
  if (r.v === 'chienluoc') return r.id ? vStrat(r.id) : vStrats();
  if (r.v === 'duan') return r.id ? vProj(r.id) : vProjs();
  if (r.v === 'dieuphoi') return vCoord();
  if (r.v === 'ytuong') return vIdeas();
  if (r.v === 'kho') return vKho();
  return vHome();
}
function render() { build(); $('#app').innerHTML = shell(); }

/* ---------- Tổng quan ---------- */
function vHome() {
  const dh = RAW.dh || [], dir = dh.find((x) => x['Loại'] === 'Định hướng'), kpis = dh.filter((x) => x['Loại'] === 'KPI'), focus = dh.filter((x) => x['Loại'] === 'Trọng tâm').slice(0, 5);
  const r = period();
  const ps = PROJS.filter((p) => pjIn(p, r) && running(p));
  const ts = TASKS.filter((t) => tIn(t, r)), c = cnt(ts);
  const full = ps.filter((p) => p.owner && p.kpi && p.start && p.end).length;
  const kpiAct = kpis.filter((k) => k['Thực tế']).length;
  const qm = r.q ? STRATS.filter((s) => String(s.year) === String(r.y)).map((s) => [s, String(s.quarters || '').split(/\n|→/).map((x) => x.trim()).find((l) => new RegExp('^(Q|Quý\\s*)' + r.q + '\\b', 'i').test(l))]).filter((x) => x[1]) : [];
  const waits = TASKS.filter((t) => t.kind === 'Chờ duyệt' && !isDone(t)), wp = PROJS.filter((p) => waitAp(p) && running(p));
  const byS = {}; ps.forEach((p) => (byS[p.sid || '—'] = byS[p.sid || '—'] || []).push(p));
  const open = TASKS.filter((t) => !isDone(t));
  const camps = (MKT.camps || []).filter((cp) => { const a = pdv(cp['Bắt đầu']), b = pdv(cp['Kết thúc']) || a; return a ? a <= r.b && b >= r.a : ps.some((p) => p.id === cp['Mã dự án']); });
  return `<div class="box">
    ${dir ? `<div class="dir"><div class="k">Định hướng năm</div><h3>${esc(dir['Tên'])}</h3>${dir['Ghi chú'] ? `<p>${esc(dir['Ghi chú'])}</p>` : ''}</div>` : ''}
    ${kpis.length ? `<div class="sech"><h2>KPI chính</h2></div><div class="g4">${kpis.slice(0, 4).map((k) => `<div class="kc"><div class="n">${esc(k['Tên'])}</div><div class="v">${/^\d{7,}$/.test(String(k['Mục tiêu'] || '')) ? money(num(k['Mục tiêu'])) : esc(k['Mục tiêu'] || '—')}</div><div class="u">${esc(k['Đơn vị'] || '')}${k['Thực tế'] ? ` · <b class="green">đạt ${esc(k['Thực tế'])}</b>` : ' · chưa có thực tế'}</div></div>`).join('')}</div>` : ''}
    ${focus.length ? `<div class="sech"><h2>Trọng tâm hiện tại</h2></div>${focus.map((f) => { const ids = String(f['Mã dự án'] || '').split(/[,;\s]+/).filter(Boolean); const cc = cnt(focusTasks(f, ids));
      return `<a class="row" href="#${/-S\d+$/.test(ids[0] || '') ? 'chienluoc' : 'duan'}/${esc(ids[0] || '')}"><div class="ic">🎯</div><div class="t"><b>${esc(f['Tên'])}</b>${nums(cc)}</div>${f['Mốc'] ? `<span class="tag">${esc(f['Mốc'])}</span>` : ''}</a>`; }).join('')}` : ''}
  </div>
  <div class="box">
    <div class="sech"><h2>Theo kỳ</h2><div class="per"><div class="seg">${[['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']].map(([k, l]) => `<button data-per="${k}" class="${UI.per === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="nav"><button data-off="-1" aria-label="Kỳ trước">‹</button><b>${r.label}</b><button data-off="1" aria-label="Kỳ sau">›</button></div></div></div>
    <div class="g3">
      <div class="kc"><div class="n">Việc xong trong kỳ</div><div class="v ${c.n && c.x === c.n ? 'g' : ''}">${c.n ? pct(c.x, c.n) + '%' : '—'}</div><div class="u">${c.x}/${c.n} việc có hạn trong kỳ${c.l ? ` · <b class="red">${c.l} trễ</b>` : ''}</div></div>
      <div class="kc"><div class="n">Kinh doanh</div><div class="v x">${kpiAct ? kpiAct + '/' + kpis.length + ' KPI có số' : 'Chưa có số thực tế'}</div><div class="u">Lấy từ cột Thực tế KPI chính, không tính từ số việc</div></div>
      <div class="kc"><div class="n">Dự án đủ thông tin</div><div class="v">${ps.length ? full + '/' + ps.length : '—'}</div><div class="u">Có người chủ trì, KPI, ngày bắt đầu, kết thúc</div></div>
    </div>
    ${qm.length ? `<div class="sech"><h2>Mốc quý cần đạt</h2></div>${qm.map(([s, l]) => `<a class="row" href="#chienluoc/${esc(s.id)}"><div class="ic">🚩</div><div class="t"><b>${esc(l.replace(/^(Q|Quý\s*)\d\s*[:·–-]?\s*/i, ''))}</b><small>${esc(s.id)} · ${esc(short(s.name, 50))}</small></div></a>`).join('')}` : ''}
    <div class="sech"><h2>Đang chạy trong kỳ <small>${ps.length} dự án</small></h2></div>
    ${Object.keys(byS).length ? Object.entries(byS).map(([sid, a]) => { const s = strat(sid); return `<div class="row"><div class="ic">🧭</div><div class="t"><b>${esc(s ? s.name : 'Chưa gắn chiến lược')}</b><div class="chips" style="margin-top:6px">${a.map((p) => { const st = pstat(p); return `<a class="chip" href="#duan/${esc(p.id)}">${esc(short(p.name, 40))} <span class="tag ${st[0]}">${st[1]}</span></a>`; }).join('')}</div></div></div>`; }).join('') : '<div class="empty">Chưa có dự án nào có ngày rơi vào kỳ này.</div>'}
    ${camps.length ? `<div class="sech"><h2>Chiến dịch Marketing trong kỳ <small>${camps.length}</small></h2></div><div class="chips">${camps.map((cp) => `<span class="chip">${esc(cp['Mã chiến dịch'])} · ${esc(short(cp['Tên chiến dịch'], 40))}</span>`).join('')}</div>` : ''}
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

/* ---------- Chiến lược ---------- */
function vStrats() {
  const ys = [...new Set(STRATS.map((s) => String(s.year)))].sort().reverse();
  return `<div class="box">${ys.map((y) => `<div class="sech"><h2>Năm ${esc(y)}</h2><a class="lnk" href="${SHEET + GID.strat}" target="_blank" rel="noopener">Mở Strategy OS ↗</a></div>
    ${STRATS.filter((s) => String(s.year) === y).map((s) => { const ps = projsOf(s.id), c = cnt(tasksS(s.id)); const cv = cover(s.id);
      return `<a class="row" href="#chienluoc/${esc(s.id)}"><div class="ic">${cv ? `<img src="${cv.src}" alt="">` : '🧭'}</div><div class="t"><b>${esc(s.name)} ${pendTag(s.pend.length)}</b><small>${esc(s.id)} · ${ps.length} dự án · ${esc(s.owner || 'chưa có người phụ trách')}</small>${nums(c)}</div><span class="tag ${/duyệt|chạy/i.test(s.status) ? 'g' : 'x'}">${esc(s.status || '—')}</span></a>`; }).join('')}`).join('')}</div>`;
}
const STAB = [['tt', 'Thông tin'], ['da', 'Dự án'], ['pb', 'Phòng ban'], ['sp', 'Sản phẩm'], ['mk', 'Marketing'], ['sale', 'Sale'], ['tc', 'Tài chính'], ['tl', 'Timeline'], ['cv', 'Công việc'], ['kho', 'Kho tư liệu']];
function banner(id, k, name, tags) {
  const cv = cover(id);
  return `<div class="cover">${cv ? `<img src="${cv.src}" alt="">` : ''}<div class="in"><div class="k">${esc(k)}</div><h2>${esc(name)}</h2><div class="tags">${tags}</div></div></div>
    <div class="acts"><button class="btn gh sm" data-cover="${esc(id)}">🖼 Đổi ảnh</button><button class="btn gh sm" data-ai="Tạo ảnh bìa bằng AI|${esc(id)}">✦ Tạo ảnh bằng AI</button>
    <button class="btn gh sm" data-ai="Đánh giá|${esc(id)}">✦ Nhờ AI đánh giá</button><button class="btn gh sm" data-ai="Lên kế hoạch|${esc(id)}">✦ Nhờ AI lên kế hoạch</button></div>`;
}
function vStrat(id) {
  const s = strat(id); if (!s) return `<div class="box"><a class="back" href="#chienluoc">‹ Chiến lược</a><div class="empty">Không tìm thấy chiến lược ${esc(id)}.</div></div>`;
  const t = UI.sub[id] || 'tt', ps = projsOf(id), ts = tasksS(id);
  let body = '';
  if (t === 'tt') body = infoStrat(s);
  if (t === 'da') body = `<div class="sech"><h2>Dự án <small>${ps.length}</small></h2><div class="acts" style="margin:0"><button class="btn sm" data-newproj="${esc(id)}">+ Tạo dự án</button><button class="btn gh sm" data-attach="${esc(id)}">Gắn dự án có sẵn</button></div></div>
    ${ps.length ? ps.map(pjRow).join('') : '<div class="empty">Chưa có dự án nào gắn chiến lược này.</div>'}
    <p class="muted sm">Dự án tạo ở đây ghi vào Strategy OS · <a href="${SHEET + GID.proj}" target="_blank" rel="noopener">tab Dự án chiến lược ↗</a>, trạng thái Dự thảo, chờ chị duyệt.</p>`;
  if (t === 'pb') body = phBox('s:' + id, ts, ps);
  if (t === 'sp') body = prodBox(s);
  if (t === 'mk') body = mkBox(s.id, ps);
  if (t === 'sale') body = phBox('s:' + id, ts, ps, 'Sale');
  if (t === 'tc') body = finBox(ps, id);
  if (t === 'tl') body = timeline(ps);
  if (t === 'cv') body = taskList(ts);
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
    <p class="muted sm">Lưu trên web ngay, Strategy OS nhận ở đợt gửi tới (30 phút) hoặc khi chị bấm Gửi ngay.</p></form>`;
  return `<div class="sech"><h2>Objective · Goal · KPI ${pendTag(s.pend.length)}</h2><button class="btn gh sm" data-edit="${esc(s.id)}">Sửa</button></div>
    <dl class="kv">${F_S.slice(1).map(([k, l]) => `<dt>${l}</dt><dd>${esc(s[k] || '—')}</dd>`).join('')}</dl>`;
}
const pjRow = (p) => { const st = pstat(p); return `<a class="row" href="#duan/${esc(p.id)}"><div class="ic">${cover(p.id) ? `<img src="${cover(p.id).src}" alt="">` : '📁'}</div><div class="t"><b>${esc(p.name)} ${pendTag(p.pend.length, p.err)}</b><small>${esc(p.isNew ? 'Mã có khi gửi Sheets' : p.id)} · ${esc(p.owner || 'chưa có chủ trì')}${p.end ? ' · đến ' + esc(p.end) : ''}</small>${nums(cnt(tasksP(p.id)))}</div><span class="tag ${st[0]}">${st[1]}</span></a>`; };

/* phòng ban: bấm phòng → xem việc của phòng + tạo việc */
function phBox(key, ts, ps, only) {
  const cur = only || UI.ph[key] || '';
  const tiles = only ? '' : `<div class="tiles">${PH.map((ph) => { const c = cnt(ts.filter((t) => t.ph === ph)); return `<button class="tile ${cur === ph ? 'on' : ''}" data-ph="${esc(key)}|${ph}"><b>${PH_IC[ph]} ${ph}</b><small>${c.n ? `${c.x}/${c.n} xong${c.l ? ` · ${c.l} trễ` : ''}` : 'chưa có việc'}</small></button>`; }).join('')}</div>`;
  if (!cur) return tiles + '<p class="muted sm">Bấm vào một phòng để xem việc và tạo việc mới cho phòng đó.</p>';
  const a = ts.filter((t) => t.ph === cur);
  return `${tiles}<div class="sech"><h2>${PH_IC[cur]} ${cur} <small>${a.length} việc</small></h2><button class="btn sm" data-task="${esc(key)}|${cur}">+ Tạo việc cho ${cur}</button></div>${taskList(a, true)}`;
}
function taskList(a, compact) {
  if (!a.length) return '<div class="empty">Chưa có việc.</div>';
  const order = (t) => isLate(t) ? 0 : isWait(t) ? 1 : isDone(t) ? 3 : 2;
  return a.slice().sort((x, y) => order(x) - order(y) || (x.due || 9e15) - (y.due || 9e15)).map((t) => `<div class="row"><div class="ic">${isDone(t) ? '✅' : isLate(t) ? '⏰' : isWait(t) ? '📝' : '•'}</div><div class="t"><b>${esc(t.title)} ${t.isNew ? pendTag(1, t.err) : ''}</b><small>${esc(t.who || 'chưa có người')}${compact ? '' : ' · ' + esc(t.ph)} · hạn ${dm(t.due)}${t.pj ? ' · ' + esc(t.pj) : ''}</small></div><span class="tag ${isDone(t) ? 'g' : isLate(t) ? 'r' : isWait(t) ? 'y' : 'x'}">${esc(isLate(t) ? 'Trễ' : t.st || 'Chưa làm')}</span></div>`).join('');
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
    <p class="muted sm">Mỗi sản phẩm hiện các việc trong Task OS có nhắc mã hoặc tên sản phẩm. Bấm “+ Việc” để giao việc cho sản phẩm đó.</p>`;
}
/* marketing */
function mkBox(sid, ps) {
  const ids = new Set(ps.map((p) => p.id));
  const camps = (MKT.camps || []).filter((c) => c['Strategy ID'] === sid || ids.has(c['Mã dự án']));
  const reqs = (MKT.reqs || []).filter((r) => r['Strategy ID'] === sid || ids.has(r['Mã dự án']));
  const seen = new Set(reqs.map((r) => r['Mã']));
  const pend = Q().filter((q) => q.type === 'mktReq' && (q.body['Strategy ID'] === sid || ids.has(q.body['Mã dự án'])))
    .concat(Object.values(ST().mkreq || {}).filter((b) => !seen.has(b['Mã']) && (b['Strategy ID'] === sid || ids.has(b['Mã dự án']))).map((b) => ({ body: b, at: b['Gửi lúc'], sentMk: true })));
  const mt = TASKS.filter((t) => t.ph === 'Marketing' && (ids.has(t.pj) || t.pj === sid));
  return `<div class="sech"><h2>Chiến dịch <small>${camps.length}</small></h2><button class="btn sm" data-mkreq="${esc(sid)}">+ Gửi yêu cầu Marketing</button></div>
    ${camps.length ? camps.map((c) => `<div class="row"><div class="ic">📣</div><div class="t"><b>${esc(c['Tên chiến dịch'] || c['Mã chiến dịch'])}</b><small>${esc(c['Mã chiến dịch'])}${c['Mã dự án'] ? ' · ' + esc(c['Mã dự án']) : ''}${c['Chị duyệt lúc'] ? ' · chị duyệt ' + esc(c['Chị duyệt lúc']) : ''}</small></div><span class="tag">${esc(c['Trạng thái'] || c['Tình trạng'] || '—')}</span></div>`).join('') : `<div class="empty">${MKT.at ? 'Chưa có chiến dịch nào gắn chiến lược hoặc dự án này.' : 'Đang tải chiến dịch từ Marketing OS…'}</div>`}
    <div class="sech"><h2>Yêu cầu đã gửi Marketing <small>${reqs.length + pend.length}</small></h2></div>
    ${pend.map((q) => `<div class="row"><div class="ic">✉️</div><div class="t"><b>${esc(q.body['Cần Marketing làm gì'])} ${q.sentMk ? '<span class="tag b">Đã gửi Phòng Marketing</span>' : pendTag(1, q.err)}</b><small>${esc(q.body['Mã dự án'] || sid)} · ${esc(q.at)}</small></div></div>`).join('')}
    ${reqs.map((r) => `<div class="row"><div class="ic">✉️</div><div class="t"><b>${esc(r['Cần Marketing làm gì'])}</b><small>${esc(r['Mã'])} · ${esc(r['Gửi lúc'] || '')}${r['Chiến dịch'] ? ' · thành ' + esc(r['Chiến dịch']) : ''}</small></div><span class="tag">${esc(r['Tình trạng'] || 'Mới')}</span></div>`).join('')}
    ${!reqs.length && !pend.length ? '<div class="empty">Chưa gửi yêu cầu nào.</div>' : ''}
    ${mt.length ? `<div class="sech"><h2>Việc Marketing <small>${mt.length}</small></h2></div>${taskList(mt, true)}` : ''}`;
}
/* tài chính */
function finBox(ps, key) {
  const pm = RAW.projMoney || [];
  const props = Q().filter((q) => q.type === 'addTask' && /^Đề xuất ngân sách/.test(q.body.fields['Công việc'] || '') && ps.some((p) => p.id === q.body.fields['Mã dự án']));
  const sent = TASKS.filter((t) => /^Đề xuất ngân sách/.test(t.title) && !t.isNew && ps.some((p) => p.id === t.pj));
  const total = ps.reduce((a, p) => a + p.budget, 0);
  return `<div class="sech"><h2>Ngân sách dự án <small>đã duyệt ${money(total)}</small></h2><button class="btn sm" data-budget="${esc(key)}">+ Đề xuất ngân sách</button></div>
    ${ps.length ? `<table class="mx"><thead><tr><th>Dự án</th><th>Được duyệt</th><th>Đã chi</th><th>Đã thu</th></tr></thead><tbody>${ps.map((p) => { const m = pm.filter((x) => x.p === p.id); const chi = m.filter((x) => /chi/i.test(x.k)).reduce((a, x) => a + num(x.v), 0), thu = m.filter((x) => /thu/i.test(x.k)).reduce((a, x) => a + num(x.v), 0);
      return `<tr><td>${esc(short(p.name, 44))}</td><td>${money(p.budget)}</td><td class="${p.budget && chi > p.budget ? 'red' : ''}">${money(chi)}</td><td>${money(thu)}</td></tr>`; }).join('')}</tbody></table>` : '<div class="empty">Chưa có dự án.</div>'}
    <div class="sech"><h2>Đề xuất ngân sách <small>${props.length + sent.length}</small></h2></div>
    ${props.map((q) => `<div class="row"><div class="ic">💰</div><div class="t"><b>${esc(q.body.fields['Công việc'])} ${pendTag(1, q.err)}</b><small>${esc(q.body.fields['Kết quả cần đạt'] || '')}</small></div></div>`).join('')}
    ${sent.map((t) => `<div class="row"><div class="ic">💰</div><div class="t"><b>${esc(t.title)}</b><small>${esc(t.out || '')} · ${esc(t.who || '')}</small></div><span class="tag ${isDone(t) ? 'g' : 'y'}">${esc(t.st)}</span></div>`).join('')}
    ${!props.length && !sent.length ? '<div class="empty">Chưa có đề xuất.</div>' : ''}
    <p class="muted sm">Đề xuất ghi thành việc cho Tài chính trong Task OS. Không tự duyệt ngân sách: chị duyệt và ghi số được duyệt trong Strategy OS.</p>`;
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
/* kho */
function khoOf(id) { const own = (ST().kho || {})[id]; const base = KHO[id]; return { base, own: own || { links: [] } }; }
function khoBox(id) {
  const { base, own } = khoOf(id);
  return `<div class="sech"><h2>Kho tư liệu</h2><button class="btn gh sm" data-addlink="${esc(id)}">+ Thêm link</button></div>
    ${base ? `<a class="row" href="${esc(base.url)}" target="_blank" rel="noopener"><div class="ic">${base.notion ? '📝' : '📂'}</div><div class="t"><b>${esc(base.name)}</b><small>${base.notion ? 'Notion' : 'Google Drive'}${base.shared ? ' · dùng chung cho các chiến lược 2027' : ''}</small></div><span class="tag b">Mở ↗</span></a>
      ${(base.subs || []).map(([n, f]) => `<a class="row" href="${DRV + esc(f)}" target="_blank" rel="noopener"><div class="ic">📁</div><div class="t"><b>${esc(n)}</b></div><span class="tag b">Mở ↗</span></a>`).join('')}` : ''}
    ${(own.links || []).map((l, i) => `<div class="row"><div class="ic">🔗</div><div class="t"><a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.n)}</b></a><small>${esc(l.k || 'Link')} · ${esc(l.at || '')}</small></div><button class="lnk" data-dellink="${esc(id)}|${i}">Bỏ</button></div>`).join('')}
    ${!base && !(own.links || []).length ? '<div class="empty">Chưa có kho tư liệu. Chị thêm link thư mục Drive, hoặc nhờ AI tạo thư mục.</div>' : ''}
    ${base && base.shared ? '<div class="note">Các chiến lược 2027 đang dùng chung một thư mục. Muốn mỗi chiến lược một thư mục riêng (Hình ảnh, Tài liệu chiến lược, Nghiên cứu thị trường…), chị bấm “Nhờ AI tạo thư mục”.</div>' : ''}
    <div class="acts"><button class="btn gh sm" data-ai="Tạo thư mục kho tư liệu (${KHO_STD.length} thư mục con)|${esc(id)}">✦ Nhờ AI tạo thư mục</button></div>`;
}

/* ---------- Dự án ---------- */
function vProjs() {
  const f = UI.pjf, list = PROJS.filter((p) => f === 'all' ? true : f === 'wait' ? waitAp(p) : f === 'run' ? running(p) && !waitAp(p) : !running(p));
  const by = {}; list.forEach((p) => (by[p.sid || '—'] = by[p.sid || '—'] || []).push(p));
  return `<div class="box"><div class="sech"><div class="chips">${[['run', 'Đang chạy'], ['wait', 'Chờ duyệt'], ['done', 'Xong, tạm dừng'], ['all', 'Tất cả']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-pjf="${k}">${l}</button>`).join('')}</div>
    <a class="lnk" href="${SHEET + GID.proj}" target="_blank" rel="noopener">Mở tab Dự án chiến lược ↗</a></div>
    ${Object.keys(by).length ? Object.entries(by).sort().reverse().map(([sid, a]) => `<div class="sech"><h2>${esc(strat(sid) ? strat(sid).name : 'Chưa gắn chiến lược')} <small>${a.length}</small></h2></div>${a.map(pjRow).join('')}`).join('') : '<div class="empty">Không có dự án.</div>'}</div>`;
}
const PTAB = [['tt', 'Thông tin'], ['pb', 'Phòng ban'], ['tu', 'Tạo từ dự án'], ['cv', 'Công việc'], ['mk', 'Marketing'], ['tc', 'Tài chính'], ['kho', 'Kho tư liệu']];
const F_P = [['name', 'Tên dự án'], ['out', 'Mục tiêu và đầu ra'], ['kpi', 'KPI · đo bằng gì'], ['target', 'Mức cần đạt'], ['actual', 'Thực tế'], ['owner', 'Người chủ trì'], ['start', 'Bắt đầu'], ['end', 'Kết thúc'], ['status', 'Trạng thái'], ['sid', 'Chiến lược']];
function vProj(id) {
  const p = proj(id); if (!p) return `<div class="box"><a class="back" href="#duan">‹ Dự án</a><div class="empty">Không tìm thấy dự án ${esc(id)}. Nếu vừa tạo, dự án có mã thật sau khi gửi Sheets.</div></div>`;
  const t = UI.sub[id] || 'tt', ts = tasksP(id), st = pstat(p), s = strat(p.sid);
  let body = '';
  if (t === 'tt') body = UI.edit === id && !p.isNew ? `<form class="form" data-form="proj|${esc(id)}">
      ${F_P.map(([k, l]) => k === 'start' || k === 'end' ? '' : k === 'status' ? `<label>${l}<select name="status">${['Dự thảo', 'Đang chuẩn bị', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'].concat(p.status && !['Dự thảo', 'Đang chuẩn bị', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'].includes(p.status) ? [p.status] : []).map((x) => `<option ${x === p.status ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`
        : k === 'sid' ? `<label>${l}<select name="strategy">${STRATS.map((x) => `<option value="${esc(x.id)}" ${x.id === p.sid ? 'selected' : ''}>${esc(x.id + ' · ' + short(x.name, 50))}</option>`).join('')}</select></label>`
        : k === 'owner' ? `<label>${l}<input name="owner" list="ppl" value="${esc(p.owner || '')}"></label>` : `<label>${l}<textarea name="${k}" rows="${k === 'name' ? 1 : 2}">${esc(p[k] || '')}</textarea></label>`).join('')}
      <div class="two"><label>Bắt đầu<input type="date" name="start" value="${iso(p.start)}"></label><label>Kết thúc<input type="date" name="end" value="${iso(p.end)}"></label></div>
      <div class="acts"><button class="btn">Lưu</button><button type="button" class="btn gh" data-cancel>Thôi</button></div><p class="muted sm">Ngân sách và Duyệt chị sửa trong Strategy OS.</p></form>`
    : `<div class="sech"><h2>Thông tin ${pendTag(p.pend.length, p.err)}</h2>${p.isNew ? '' : `<button class="btn gh sm" data-edit="${esc(id)}">Sửa</button>`}</div>
      <dl class="kv">${F_P.slice(1).map(([k, l]) => `<dt>${l}</dt><dd>${k === 'sid' ? esc(s ? s.id + ' · ' + s.name : '—') : esc(p[k] || '—')}</dd>`).join('')}<dt>Ngân sách duyệt</dt><dd>${money(p.budget)}</dd><dt>Duyệt</dt><dd>${esc(p.approve || '—')}</dd></dl>`;
  if (t === 'pb') body = phBox('p:' + id, ts, [p]);
  if (t === 'tu') body = `<p class="muted" style="margin-top:0">Tạo từ dự án: mọi thứ tạo ở đây gắn mã ${esc(p.isNew ? 'dự án (khi có mã)' : id)} và đổ về đúng phòng.</p>
    <div class="tiles">${[['task|Kế hoạch', '✅ Việc', 'Giao việc cho một phòng'], ['task|Sản phẩm', '🎁 Sản phẩm', 'Việc cho Phòng Sản phẩm'], ['mk', '📣 Chiến dịch Marketing', 'Gửi yêu cầu Marketing'], ['task|Sale', '🤝 Việc Sale', 'Sale cần làm gì'],
      ['task|Vận hành', '🌿 Kế hoạch vận hành', 'Việc cho Vận hành'], ['task|Supply', '📦 Mua hàng, vật tư', 'Việc cho Supply'], ['budget', '💰 Đề xuất ngân sách', 'Gửi Tài chính, chị duyệt'], ['ai', '✦ Nhờ AI chia việc', 'AI đọc dự án, đề xuất việc']].map(([k, b, s2]) => `<button class="tile" data-from="${esc(id)}|${k}"><b>${b}</b><small>${s2}</small></button>`).join('')}</div>`;
  if (t === 'cv') body = taskList(ts);
  if (t === 'mk') body = mkBox(p.sid, [p]);
  if (t === 'tc') body = finBox([p], id);
  if (t === 'kho') body = khoBox(id);
  return `<div class="box"><a class="back" href="${s ? '#chienluoc/' + esc(s.id) : '#duan'}">‹ ${esc(s ? short(s.name, 40) : 'Dự án')}</a>
    ${banner(id, (p.isNew ? 'Dự án mới' : id) + (s ? ' · ' + s.id : ''), p.name, `<span class="tag ${st[0]}">${st[1]}</span>${p.end ? `<span class="tag x">đến ${esc(p.end)}</span>` : ''}${p.owner ? `<span class="tag x">${esc(p.owner)}</span>` : ''}`)}
    <div class="sub">${PTAB.map(([k, l]) => `<button data-sub="${esc(id)}|${k}" class="${t === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
}

/* ---------- Điều phối ---------- */
function vCoord() {
  const ps = PROJS.filter((p) => running(p) && !waitAp(p) && tasksP(p.id).length);
  const open = TASKS.filter((t) => !isDone(t));
  const heavy = PH.map((ph) => [ph, open.filter((t) => t.ph === ph).length, open.filter((t) => t.ph === ph && isLate(t)).length]).sort((a, b) => b[1] - a[1]);
  const after = open.filter((t) => /sau (TASK-\d+)/.test(t.note)).map((t) => { const pre = TASKS.find((x) => x.id === t.note.match(/sau (TASK-\d+)/)[1]); return [t, pre]; }).filter(([, pre]) => pre && !isDone(pre));
  return `<div class="box"><div class="sech"><h2>Phòng nào đang nhiều việc</h2></div>
    <div class="g4">${heavy.slice(0, 4).map(([ph, n, l]) => `<div class="kc"><div class="n">${PH_IC[ph]} ${ph}</div><div class="v ${l > 3 ? 'r' : ''}">${n}</div><div class="u">việc đang mở${l ? ` · <b class="red">${l} trễ</b>` : ''}</div></div>`).join('')}</div>
    <div class="sech"><h2>Dự án × phòng <small>số việc đang mở, đỏ là có việc trễ</small></h2></div>
    ${ps.length ? `<div class="mxw"><table class="mx"><thead><tr><th>Dự án</th>${PH.map((ph) => `<th>${PH_IC[ph]}<br>${ph}</th>`).join('')}</tr></thead><tbody>${ps.map((p) => `<tr><td><a href="#duan/${esc(p.id)}" style="color:inherit;text-decoration:none">${esc(short(p.name, 34))}</a></td>${PH.map((ph) => { const a = tasksP(p.id).filter((t) => t.ph === ph), o = a.filter((t) => !isDone(t)), l = o.filter(isLate).length;
      return `<td class="${a.length ? 'c' : ''}" ${a.length ? `data-cell="${esc(p.id)}|${ph}"` : ''}>${a.length ? `<span class="dot ${l ? 'r' : !o.length ? 'g' : ''}">${o.length || '✓'}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có dự án đang chạy có việc.</div>'}
    <div class="sech"><h2>Việc đang chờ việc khác <small>${after.length}</small></h2></div>
    ${after.length ? after.slice(0, UI.open.dep ? 99 : 6).map(([t, pre]) => `<div class="row"><div class="ic">⛓</div><div class="t"><b>${esc(t.title)}</b><small>${esc(t.ph)} · ${esc(t.who || '')} · chờ ${esc(pre.ph)}: ${esc(short(pre.title, 60))} (${esc(pre.who || '')}${isLate(pre) ? ', đang trễ' : ''})</small></div><span class="tag ${isLate(pre) ? 'r' : 'y'}">Chờ ${esc(pre.ph)}</span></div>`).join('') + (after.length > 6 && !UI.open.dep ? `<button class="lnk" data-more="dep">Xem thêm ${after.length - 6}</button>` : '') : '<div class="empty">Không có việc nào đang bị chặn bởi việc khác.</div>'}</div>`;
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
  const sel = UI.kho || (STRATS[0] || {}).id || '';
  const items = STRATS.map((s) => [s.id, s.name, '🧭']).concat(PROJS.filter((p) => !p.isNew && running(p)).map((p) => [p.id, p.name, '📁']));
  return `<div class="box"><div class="sech"><h2>Kho chiến lược</h2><label class="form" style="min-width:260px"><select id="khoSel">${items.map(([id, n]) => `<option value="${esc(id)}" ${id === sel ? 'selected' : ''}>${esc(id + ' · ' + short(n, 46))}</option>`).join('')}</select></label></div>
    ${khoBox(sel)}
    <div class="sech"><h2>Tất cả kho</h2></div>
    ${items.map(([id, n, ic]) => { const { base, own } = khoOf(id); const k = (base ? 1 : 0) + (own.links || []).length;
      return `<div class="row click" data-khosel="${esc(id)}"><div class="ic">${ic}</div><div class="t"><b>${esc(n)}</b><small>${esc(id)} · ${k ? k + ' link' : 'chưa có kho'}${base && base.shared ? ' · thư mục dùng chung' : ''}</small></div><span class="tag ${k ? 'g' : 'x'}">${k ? 'Có kho' : 'Chưa có'}</span></div>`; }).join('')}</div>`;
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
async function put(type, body, msg) { const j = await api('put', { type, body }); if (j.mkreq) { STORE.state.mkreq = STORE.state.mkreq || {}; STORE.state.mkreq[j.mkreq['Mã']] = j.mkreq; render(); toast('Đã gửi Phòng Marketing'); return null; } STORE.queue = Q().filter((q) => q.id !== j.item.id).concat(j.item); render(); toast(msg || 'Đã lưu trên web · Sheets nhận ở đợt gửi tới'); return j.item; }
async function setState(col, id, data) { await api('set', { col, id, data }); STORE.state[col] = STORE.state[col] || {}; if (data === null) delete STORE.state[col][id]; else STORE.state[col][id] = data; }
const pplList = () => `<datalist id="ppl">${peopleOf('').map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;

/** Tạo việc: key "s:ID" (chiến lược) hoặc "p:ID" (dự án), ph = phòng. */
function taskForm(key, ph, preset = {}) {
  const [kind, id] = key.split(':'), ps = kind === 's' ? projsOf(id) : [proj(id)].filter(Boolean);
  const depts = deptsOf(ph);
  modal(`Tạo việc cho ${esc(ph)}`, `<label>Việc cần làm<input name="title" value="${esc(preset.title || '')}" placeholder="Ví dụ: Chụp bộ ảnh kit nấm cho trang bán"></label>
    <label>Kết quả cần đạt<textarea name="out" rows="2">${esc(preset.out || '')}</textarea></label>
    <div class="two"><label>Bộ phận<select name="dept">${depts.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label><label>Giao cho<input name="who" list="pplph" value="${esc(preset.who || '')}"><datalist id="pplph">${peopleOf(ph).map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label></div>
    <div class="two"><label>Hạn<input type="date" name="due"></label><label>Gắn với<select name="pj">${kind === 's' ? `<option value="${esc(id)}">Chiến lược ${esc(id)}</option>` : ''}${ps.map((p) => `<option value="${esc(p.id)}" ${p.id === preset.pj ? 'selected' : ''}>${esc((p.isNew ? 'Dự án mới' : p.id) + ' · ' + short(p.name, 40))}</option>`).join('')}</select></label></div>
    <p class="muted sm" style="margin:0">Ghi vào Task OS · Bảng việc, Bộ phận ${esc(depts.join('/'))}, gắn mã dự án.</p>`, async (el) => {
    const who = fv(el, 'who'); if (!who) throw new Error('Chọn người làm');
    await put('addTask', { fields: { 'Bộ phận': fv(el, 'dept'), 'Công việc': fv(el, 'title'), 'Kết quả cần đạt': fv(el, 'out'), 'Người làm': who, 'Hạn': fv(el, 'due'), 'Mã dự án': fv(el, 'pj'), 'Ghi chú': (preset.note || 'Tạo từ Phòng Chiến lược') } }, 'Đã lưu việc · Task OS nhận ở đợt gửi tới');
  }, 'Tạo việc');
}
function projForm(sid, preset = {}) {
  modal('Tạo dự án', `<label>Chiến lược<select name="strategy">${STRATS.map((s) => `<option value="${esc(s.id)}" ${s.id === sid ? 'selected' : ''}>${esc(s.id + ' · ' + short(s.name, 50))}</option>`).join('')}</select></label>
    <label>Tên dự án<input name="name" value="${esc(preset.name || '')}"></label><label>Mục tiêu và đầu ra<textarea name="out" rows="3">${esc(preset.out || '')}</textarea></label>
    <div class="two"><label>KPI · đo bằng gì<input name="kpi"></label><label>Mức cần đạt<input name="target"></label></div>
    <div class="two"><label>Người chủ trì<input name="owner" list="ppl"></label><label>Bắt đầu<input type="date" name="start"></label></div><label>Kết thúc<input type="date" name="end"></label>
    <p class="muted sm" style="margin:0">Ghi vào Strategy OS · tab Dự án chiến lược (mã tự tăng, trạng thái Dự thảo, chờ chị duyệt). Ngân sách đi qua Đề xuất ngân sách.</p>`, async (el) => {
    const it = await put('projAdd', { strategy: fv(el, 'strategy'), name: fv(el, 'name'), out: fv(el, 'out'), kpi: fv(el, 'kpi'), target: fv(el, 'target'), owner: fv(el, 'owner'), start: fv(el, 'start'), end: fv(el, 'end') }, 'Đã lưu dự án · Strategy OS nhận ở đợt gửi tới');
    if (preset.idea) await put('ideaUpdate', { code: preset.idea, status: 'Đưa vào chiến lược', next: 'Thành dự án: ' + fv(el, 'name') });
    location.hash = '#duan/' + it.id;
  }, 'Tạo dự án');
}
function mkForm(sid, pj, preset = {}) {
  const ps = sid ? projsOf(sid) : [];
  modal('Gửi yêu cầu cho Phòng Marketing', `<label>Cần Marketing làm gì<textarea name="need" rows="3" placeholder="Ví dụ: Chiến dịch mở cửa Vườn 26–27/12, 10 clip, 2 live">${esc(preset.need || '')}</textarea></label>
    <label>Bối cảnh<textarea name="ctx" rows="2">${esc(preset.ctx || '')}</textarea></label>
    <div class="two"><label>Dự án<select name="proj"><option value="">(không gắn dự án)</option>${ps.filter((p) => !p.isNew).map((p) => `<option value="${esc(p.id)}" ${p.id === pj ? 'selected' : ''}>${esc(p.id + ' · ' + short(p.name, 36))}</option>`).join('')}</select></label><label>Cần trước<input type="date" name="due"></label></div>
    <div class="two"><label>Sản phẩm<input name="prods" value="${esc(((ST().sprods || {})[sid] || []).join(', '))}"></label><label>Ưu tiên<select name="prio"><option>Bình thường</option><option>Gấp</option></select></label></div>
    <p class="muted sm" style="margin:0">Ghi vào Marketing OS · tab Yêu cầu các phòng (Phòng gửi = Chiến lược). Phòng Marketing đọc và đề xuất chiến dịch, chị duyệt.</p>`, async (el) => {
    await put('mktReq', { need: fv(el, 'need'), ctx: fv(el, 'ctx'), proj: fv(el, 'proj') || pj || '', strat: sid || '', prods: fv(el, 'prods'), due: fv(el, 'due'), prio: fv(el, 'prio'), idea: preset.idea || '' }, 'Đã lưu yêu cầu · Marketing OS nhận ở đợt gửi tới');
  }, 'Gửi yêu cầu');
}
function budgetForm(key) {
  const ps = key.includes('-S') ? projsOf(key).filter((p) => !p.isNew) : [proj(key)].filter((p) => p && !p.isNew);
  if (!ps.length) return toast('Dự án cần có mã trước (gửi Sheets xong) mới đề xuất ngân sách được', 1);
  modal('Đề xuất ngân sách', `<label>Dự án<select name="pj">${ps.map((p) => `<option value="${esc(p.id)}">${esc(p.id + ' · ' + short(p.name, 40))}</option>`).join('')}</select></label>
    <div class="two"><label>Số tiền (đồng)<input name="amt" inputmode="numeric" placeholder="25000000"></label><label>Cần trước<input type="date" name="due"></label></div>
    <label>Chi cho việc gì<textarea name="why" rows="3"></textarea></label>
    <p class="muted sm" style="margin:0">Ghi thành việc cho Tài chính trong Task OS: Tài chính phản biện, chị duyệt. Không tự duyệt.</p>`, async (el) => {
    const amt = num(fv(el, 'amt')); if (!amt) throw new Error('Ghi số tiền');
    await put('addTask', { fields: { 'Bộ phận': deptsOf('Tài chính')[0], 'Công việc': `Đề xuất ngân sách ${amt.toLocaleString('vi-VN')}đ cho ${fv(el, 'pj')}`, 'Kết quả cần đạt': fv(el, 'why') + ' · Tài chính phản biện, chị duyệt', 'Người làm': 'Chị Thương', 'Hạn': fv(el, 'due'), 'Mã dự án': fv(el, 'pj'), 'Ghi chú': 'Đề xuất ngân sách từ Phòng Chiến lược, chưa duyệt' } }, 'Đã lưu đề xuất · Task OS nhận ở đợt gửi tới');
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
  const el = modal('Thay đổi chờ gửi Google Sheets', `<p class="muted" style="margin:0">Mọi thay đổi lưu trên web trước. Cứ 30 phút hệ thống gửi một đợt lên Sheets${last ? `, lần gần nhất ${esc(last.when)} (${last.n} dòng${last.err ? `, ${last.err} lỗi` : ''})` : ''}.</p>
    ${q.length ? q.map((x) => `<div class="row"><div class="t"><b>${esc(cl_what(x))}</b><small>${esc(x.at)} · ${esc(x.by)}</small>${x.err ? `<small class="red">⚠ ${esc(x.err)}</small>` : ''}</div><button class="lnk" data-drop="${esc(x.id)}">Bỏ</button></div>`).join('') : '<div class="empty">Không có gì chờ gửi.</div>'}
    ${(STORE.log || []).length ? `<h2 style="font-size:16px;margin-top:8px">Đã gửi gần đây</h2>${STORE.log.slice(0, 8).map((l) => `<div class="sm">✓ ${esc(l.what)} ${l.code ? '→ ' + esc(l.code) : ''} <span class="muted">${esc(l.at)}</span></div>`).join('')}` : ''}`,
    q.length ? async () => { const j = await api('sync', {}); STORE.queue = j.queue; STORE.log = j.log; toast(`Đã gửi ${j.result.n} dòng${j.result.err ? `, ${j.result.err} lỗi` : ''}`); await load(true); } : null, 'Gửi ngay');
  el.addEventListener('click', async (e) => { const b = e.target.closest('[data-drop]'); if (!b) return; await api('drop', { id: b.dataset.drop }); STORE.queue = Q().filter((x) => x.id !== b.dataset.drop); el.remove(); render(); queueBox(); });
}
function cl_what(q) { const b = q.body; return { stratEdit: 'Sửa chiến lược ' + b.code, projEdit: 'Sửa dự án ' + b.code, projAdd: 'Tạo dự án: ' + b.name, addTask: 'Việc: ' + (b.fields || {})['Công việc'], idea: 'Ý tưởng: ' + short(b.text, 60), ideaUpdate: 'Cập nhật ý tưởng ' + b.code, mktReq: 'Yêu cầu Marketing: ' + short(b['Cần Marketing làm gì'], 60) }[q.type] || q.type; }
function ideaModal() {
  modal('💡 Ghi ý tưởng', `<label>Ý tưởng<textarea name="text" rows="3"></textarea></label><div class="route" id="mR">Phân loại tự động theo nội dung.</div><label>Vì sao, cơ hội gì<input name="why"></label>
    <label>Loại<select name="kind">${['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'].map((x) => `<option>${x}</option>`).join('')}</select></label>`, async (el) => saveIdea(fv(el, 'text'), fv(el, 'why'), fv(el, 'kind')));
  const t = $('.ov [name="text"]'); t.addEventListener('input', () => { const [k, ph] = routeIdea(t.value); $('#mR').textContent = t.value.trim() ? `Gợi ý: ${PH_IC[ph] || ''} ${ph} · ${k}` : 'Phân loại tự động theo nội dung.'; });
}
async function saveIdea(text, why, kind) { const [k, ph] = routeIdea(text + ' ' + why); await put('idea', { text, why, kind, link: `Phòng: ${ph} · ${k}` }, 'Đã lưu ý tưởng · Strategy OS nhận ở đợt gửi tới'); }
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
  const t = e.target.closest('button,[data-khosel],[data-cell]'); if (!t) return;
  const d = t.dataset, r = route();
  try {
    if (t.id === 'qBtn') return queueBox();
    if (t.id === 'ideaBtn') return ideaModal();
    if (t.id === 'ideaSave') { const x = $('#ideaT'); if (x.value.trim().length < 4) return toast('Ghi ý tưởng rõ hơn giúp chị', 1); t.disabled = true; await saveIdea(x.value.trim(), $('#ideaW').value.trim(), $('#ideaK').value); return; }
    if (d.per) { UI.per = d.per; UI.off = 0; return render(); }
    if (d.off) { UI.off += +d.off; return render(); }
    if (d.more) { UI.open[d.more] = 1; return render(); }
    if (d.sub) { const [id, k] = d.sub.split('|'); UI.sub[id] = k; UI.edit = ''; return render(); }
    if (d.edit) { UI.edit = d.edit; return render(); }
    if (d.cancel !== undefined) { UI.edit = ''; return render(); }
    if (d.ph) { const [k, ph] = d.ph.split('|'); UI.ph[k] = UI.ph[k] === ph ? '' : ph; return render(); }
    if (d.task) { const [k, ph] = d.task.split(/\|(?=[^|]+$)/); return taskForm(k, ph); }
    if (d.newproj) return projForm(d.newproj);
    if (d.attach) {
      const sid = d.attach, others = PROJS.filter((p) => p.sid !== sid && !p.isNew && running(p));
      return modal('Gắn dự án có sẵn vào chiến lược', `<label>Dự án<select name="pj">${others.map((p) => `<option value="${esc(p.id)}">${esc(p.id + ' · ' + short(p.name, 44))}${p.sid ? ' (đang ở ' + esc(p.sid) + ')' : ''}</option>`).join('')}</select></label><p class="muted sm" style="margin:0">Đổi cột Mã chiến lược của dự án trong Strategy OS.</p>`, async (el) => { await put('projEdit', { code: fv(el, 'pj'), strategy: sid }); });
    }
    if (d.pickprod) return pickProd(d.pickprod);
    if (d.unprod) { const [sid, c] = d.unprod.split('|'); await setState('sprods', sid, ((ST().sprods || {})[sid] || []).filter((x) => x !== c)); return render(); }
    if (d.ptask) { const [sid, c] = d.ptask.split('|'); const p = prodList().find((x) => x[0] === c); return taskForm('s:' + sid, 'Sản phẩm', { title: (p ? p[1] : c) + ' (' + c + '): ', note: 'Sản phẩm ' + c + ' · tạo từ Phòng Chiến lược' }); }
    if (d.mkreq) return mkForm(d.mkreq, r.v === 'duan' ? r.id : '');
    if (d.budget) return budgetForm(d.budget);
    if (d.ai) { const [w, id] = d.ai.split('|'); return aiForm(w, id); }
    if (d.from) { const [id, k, ph] = d.from.split('|'); const p = proj(id); if (k === 'task') return taskForm('p:' + id, ph); if (k === 'mk') return mkForm(p.sid, p.isNew ? '' : id); if (k === 'budget') return budgetForm(id); if (k === 'ai') return aiForm('Chia việc cho dự án', id); }
    if (d.cover) {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { const src = await shrink(f, 1100); await setState('covers', d.cover, { src, at: new Date().toLocaleString('vi-VN') }); render(); toast('Đã đổi ảnh bìa'); } catch (err) { toast(err.message, 1); } };
      return inp.click();
    }
    if (d.addlink) return modal('Thêm link vào kho', `<label>Tên<input name="n" placeholder="Ví dụ: Ảnh khảo sát chợ nổi"></label><label>Link (Drive, Notion, Canva…)<input name="u" placeholder="https://"></label><label>Loại<select name="k"><option>Thư mục Drive</option><option>Hình ảnh</option><option>Tài liệu chiến lược</option><option>Nghiên cứu thị trường</option><option>Khác</option></select></label>`, async (el) => {
      const u = fv(el, 'u'); if (!/^https:\/\//.test(u)) throw new Error('Link phải bắt đầu bằng https://');
      const cur = khoOf(d.addlink).own; await setState('kho', d.addlink, { links: (cur.links || []).concat({ n: fv(el, 'n') || u, u, k: fv(el, 'k'), at: new Date().toLocaleDateString('vi-VN') }) }); render(); toast('Đã thêm vào kho');
    });
    if (d.dellink) { const [id, i] = d.dellink.split('|'); const cur = khoOf(id).own; const links = (cur.links || []).filter((_, j) => j !== +i); await setState('kho', id, links.length ? { links } : null); return render(); }
    if (d.khosel) { UI.kho = d.khosel; render(); return window.scrollTo(0, 0); }
    if (d.cell) { const [pid, ph] = d.cell.split('|'); return modal(esc(ph) + ' · ' + esc(short(proj(pid).name, 40)), taskList(tasksP(pid).filter((t) => t.ph === ph)), null); }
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
window.addEventListener('hashchange', () => { UI.edit = ''; render(); window.scrollTo(0, 0); });

async function load(refresh) {
  const j = await api('data', null, refresh ? '&refresh=1' : '');
  CSRF = j.csrf || CSRF; ME = { name: j.name, by: j.by }; RAW = j.data; STORE = j.store; AT = j.at;
  render();
  if (!$('#ppl')) document.body.insertAdjacentHTML('beforeend', pplList());
  if (j.stale) toast('Đang xem bản lưu cũ: ' + j.stale, 1);
}
(async () => {
  try { await load(); } catch (err) { $('#app').innerHTML = `<div class="box"><div class="empty">Không mở được Phòng Chiến lược: ${esc(err.message)}</div><button class="btn" onclick="location.reload()">Tải lại</button></div>`; return; }
  try { const m = await api('mkt'); MKT = m.mkt || MKT; render(); } catch (err) { /* sản phẩm dùng danh sách sẵn có */ }
})();

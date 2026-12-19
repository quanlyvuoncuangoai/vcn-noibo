/* ===== TRẠNG THÁI ===== */
const clone = (o) => JSON.parse(JSON.stringify(o));
const KEY = 'vcn-customer-sale-3';
let S = { seg: WS === 'le' ? 'le' : '', dpF: {}, ws: WS, view: 'homnay', role: 'founder', cfg: clone(CFG0), data: clone(DATA0), notes: {}, tile: '', stage: '', search: '', calMode: 'thang', calDay: iso(T0), calM: iso(new Date(T0.getFullYear(), T0.getMonth(), 1)), q: null, tkf: 'mo', kind: '' };
function boot(saved) {
  try { const ls = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!saved || !saved.cfg) saved = ls; } catch (e) {}
  if (saved && saved.cfg) { Object.assign(S, saved); S.role = 'founder'; for (const k in CFG0) if (!S.cfg[k]) S.cfg[k] = clone(CFG0[k]); for (const k in DATA0) if (!S.data[k]) S.data[k] = clone(DATA0[k]); }
  if (S.seg === undefined || !['', 'truong', 'khach', 'le'].includes(S.seg)) S.seg = ''; S.ws = S.seg === 'le' ? 'le' : 'doan';
  let h = location.hash.slice(1); if (h === 'cham') h = 'khach'; if (VIEWS.some((v) => v[0] === h)) S.view = h; if (!V[S.view]) S.view = 'homnay';
  render();
}
function save() {
  const keep = { as: S.as, seg: S.seg, ws: S.ws, view: S.view, role: S.role, cfg: S.cfg, data: S.data, notes: S.notes, q: S.q, calMode: S.calMode, calDay: S.calDay, calM: S.calM };
  try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch (e) {}
  return keep;
}
window.claude?.hot?.snapshot?.(() => save());
const R = (k) => S.cfg.rules.find((x) => x.k === k)?.v ?? 0;
const role = () => S.cfg.roles.find((r) => r.k === S.role) || S.cfg.roles[2];
const ME = { founder: 'Founder', dieuhanh: 'Điều hành', sale: 'Ngọc', cs: 'CS Linh', finance: 'Finance', ai: 'AI Service' };
const ACC = () => (S.as && (S.cfg.access || []).find((a) => a.k === S.as)) || null;
const me = () => ACC()?.who || (S.seg === 'le' ? 'CS Linh' : 'Ngọc');
const isBoss = () => ACC() ? ACC().k === 'founder' : role().approve === 'Có';
let seeCost = () => ACC() ? /có/i.test(ACC().cost || '') : role().cost === 'Có';
const seeAll = () => !ACC() || !ACC().who;
const deep = () => !ACC() || /có/i.test(ACC().deep || '');
const cust = (id) => S.data.customers.find((c) => c.id === id);
const SEGS = [['truong', 'Đoàn trường'], ['khach', 'Đoàn khách'], ['le', 'Khách lẻ']];
const SEGBAR = [['', 'Tất cả'], ...SEGS];
const segOf = (c) => !c ? '' : c.ws === 'le' ? 'le' : ((S.cfg.custTypes.find((t) => t.name === c.kind) || { tpl: 'Trường' }).tpl === 'Trường' ? 'truong' : 'khach');
const segName = (k) => (SEGS.find((x) => x[0] === k) || ['', ''])[1];
const segTag = (c) => { const g = segOf(c); return g ? `<span class="sg sg-${g}">${esc(segName(g))}</span>` : ''; };
const mixed = () => !S.seg;
const inSeg = (c) => !!c && (!S.seg || segOf(c) === S.seg);
const visC = () => S.data.customers.filter((c) => inSeg(c) && (seeAll() || c.owner === me()));
const vis = (o) => { const c = cust(o.cid); if (!seeAll() && !(c && c.owner === me()) && o.who !== me()) return false; return c ? inSeg(c) : (mixed() || o.ws === S.ws); };
const stages = (c) => ((c ? c.ws : S.ws) === 'le') ? S.cfg.stagesLe : S.cfg.stagesDoan;
const toneOf = (st) => ([...S.cfg.stagesDoan, ...S.cfg.stagesLe].find((x) => x.name === st) || {}).tone || '';
const bsName = (k) => (S.cfg.bookState.find((x) => x.k === k) || {}).name || k;
const openTk = (t) => !/Đã giải quyết|Đã đóng/.test(t.st);
let toastT; function toast(m) { clearTimeout(toastT); $('#toast')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div class="toast" id="toast" role="status">${esc(m)}</div>`); toastT = setTimeout(() => $('#toast')?.remove(), 3200); }
const pen = (k, label) => `<button class="pen ed" data-edit="${k}" type="button">✎ ${esc(label || 'Sửa, thêm')}</button>`;
const noteBtn = (k) => `<button class="pen ed" data-note="${k}" type="button">💬 Ghi chú${S.notes[k] ? ' ✓' : ''}</button>`;
const chip = (t, c) => `<span class="chip ${c || ''}">${esc(t)}</span>`;

/* ===== VIỆC (một nguồn: Task OS) ===== */
function addTask(key, cid, text, dueIn, src, dept, check) {
  const ex = S.data.tasks.find((t) => t.key === key && !t.done);
  const due = D(dueIn);
  if (ex) { ex.due = due; ex.text = text; if (check) ex.check = check; toast('Việc này đã có, em cập nhật thay vì tạo trùng'); return ex; }
  const c = cust(cid);
  const t = { id: 'TASK-' + (900 + S.data.tasks.length), cid, ws: c?.ws || S.ws, text, due, who: dept === 'Tài chính' ? 'Chị (Tài chính)' : (c?.owner && c.owner !== 'Chưa giao' ? c.owner : (c?.ws === 'le' ? 'CS Linh' : 'Ngọc')), done: false, src, key, dept: dept || 'Sale', check: check || null };
  S.data.tasks.push(t); return t;
}
const auto = (name) => S.cfg.autoTasks.find((a) => a.name === name) || { task: name, due: 0 };
function tl(cid, t) { const c = cust(cid); if (c) { c.tl.push({ d: iso(T0), who: me(), t }); c.last = iso(T0); } }

/* ===== Ô SỐ ===== */
function metric(k) {
  const tasks = S.data.tasks.filter((t) => !t.done && vis(t));
  const tks = S.data.tickets.filter((t) => openTk(t) && vis(t));
  const bks = S.data.bookings.filter((b) => vis(b));
  const qsAll = S.data.quotes.filter((q) => vis(q));
  const qTop = {}; qsAll.forEach((q) => { const k = q.id; if (!qTop[k] || (+q.v || 0) > (+qTop[k].v || 0)) qTop[k] = q; });
  const qs = qsAll.filter((q) => qTop[q.id] === q); // chỉ bản mới nhất mỗi báo giá; bản cũ xem trong lịch sử báo giá
  const aps = S.data.approvals.filter((a) => a.st === 'Chờ duyệt' && vis(a));
  switch (k) {
    case 'mine': return visC().filter((c) => c.stage !== 'Không tiếp tục').map((o) => ['c', o]);
    case 'contact': return tasks.filter((t) => diff(t.due) <= 0 && t.dept !== 'Tài chính').sort((a, b) => a.due < b.due ? -1 : 1).map((o) => ['t', o]);
    case 'work': return tasks.slice().sort((a, b) => a.due < b.due ? -1 : 1).map((o) => ['t', o]);
    case 'today': return tasks.filter((t) => diff(t.due) === 0).map((o) => ['t', o]);
    case 'late': return tasks.filter((t) => diff(t.due) < 0).map((o) => ['t', o]);
    case 'noreply': return S.ws === 'doan'
      ? visC().filter((c) => /Đã gửi/.test(c.stage) && diff(c.last) <= -5).map((o) => ['c', o])
      : [...visC().filter((c) => c.stage === 'Khách hỏi thông tin').map((o) => ['c', o]), ...tks.filter((t) => /Mới tiếp nhận|Chờ nhân viên/.test(t.st)).map((o) => ['k', o])];
    case 'book': return bks.filter((b) => b.st !== 'huy' && diff(b.date) >= 0 && diff(b.date) <= 14).sort((a, b) => a.date < b.date ? -1 : 1).map((o) => ['b', o]);
    case 'arrive': return bks.filter((b) => diff(b.date) === 0 && /xn|giu/.test(b.st)).map((o) => ['b', o]);
    case 'nodep': return bks.filter((b) => /giu|yc/.test(b.st) && /Chưa/.test(b.dep) && diff(b.date) >= 0).map((o) => ['b', o]);
    case 'quote': return qs.filter((q) => (q.state !== 'Đã gửi khách' || diff(q.at) <= -3) && !/Đã chốt|Huỷ|Đã thay/.test(q.state)).map((o) => ['q', o]);
    case 'appr': return aps.map((o) => ['a', o]);
    case 'issue': return tks.map((o) => ['k', o]);
    case 'web': return webOpen().map((o) => ['w', o]);
    case 'ai': return tks.filter((t) => t.ai).map((o) => ['k', o]);
    default: return null;
  }
}
function itemLi([type, o]) {
  const c = cust(o.cid) || o;
  if (type === 'c') return `<li class="click" data-c="${esc(o.id)}"><div class="body"><div class="t">${mixed() ? segTag(o) : ''}${esc(o.name)}</div><div class="s">${esc(o.next || 'Chưa có hành động tiếp')}${o.nextDate ? ' · ' + rel(o.nextDate) : ''}</div></div>${chip(o.stage, toneOf(o.stage))}</li>`;
  if (type === 't') { const ck = o.check, nd = ck ? ck.filter((x) => x.done).length : 0;
    const cc = cust(o.cid);
    return `<li><div class="body"><div class="t">${mixed() && cc ? segTag(cc) : ''}${esc(o.text)}${ck ? ` <span class="chip brand">${nd}/${ck.length} bước</span>` : ''}</div><div class="s">${cc ? `<a href="#" data-c="${esc(o.cid)}">${esc(cc.name)}</a>` : `<span>📋 ${esc(o.group || 'Nhiều khách')}</span>`} · ${esc(o.who)}${o.dept === 'Tài chính' ? ' <span class="chip blue">Tài chính</span>' : ''}</div>
    ${ck ? `<div class="cl">${ck.map((x, i) => `<label><input type="checkbox" data-ck="${esc(o.id)}" data-i="${i}" ${x.done ? 'checked' : ''}> ${esc(x.name)}</label>`).join('')}</div>` : ''}</div>
    ${chip(rel(o.due), diff(o.due) < 0 ? 'red' : diff(o.due) === 0 ? 'amber' : '')}${o.dept === 'Tài chính' && o.key.startsWith('fin:') ? `<button class="btn sm sun" data-finok="${esc(o.id)}">Tài chính xác nhận đã nhận cọc</button>` : `<button class="btn sm ghost" data-done="${esc(o.id)}">✓ Xong</button>`}</li>`; }
  if (type === 'b') return `<li class="click" data-c="${esc(o.cid)}"><div class="body"><div class="t">${mixed() ? segTag(c) : ''}${esc(c.name)} · ${o.kids + o.adults} khách</div><div class="s">${dd(o.date)} ${esc(o.slot)} · ${esc(o.prog)} · ${esc(o.dep)}${o.holdTo ? ' · giữ tới ' + dd(o.holdTo) : ''}</div></div><span class="chip st-${o.st}">${esc(bsName(o.st))}</span></li>`;
  if (type === 'k') return `<li class="click" data-tk="${esc(o.id)}"><div class="body"><div class="t">${o.ai ? '🤖 ' : ''}${esc(o.sum)}</div><div class="s">${esc(c.name)} · ${esc(o.ch)} · ${esc(o.owner)} · hạn ${rel(o.due)}</div></div>${chip(o.st, /Chờ nhân viên|Mới/.test(o.st) ? 'red' : 'amber')}${chip(o.pri, o.pri === 'Khẩn' || o.pri === 'Cao' ? 'red' : '')}</li>`;
  if (type === 'q') return `<li class="click" data-q="${esc(o.id)}" data-qv="${o.v}"><div class="body"><div class="t">${esc(o.id)} v${o.v} · ${esc(c.name)}</div><div class="s">${vnd(o.total)} · ${esc(o.why || o.state)} · ${dd(o.at)}</div></div>${chip(o.state, o.light === 'y' ? 'amber' : o.light === 'r' ? 'red' : 'green')}</li>`;
  if (type === 'a') return `<li><div class="body"><div class="t">${esc(o.what)}</div><div class="s">${esc(c.name)} · ${esc(o.by)} gửi ${rel(o.at)}</div></div>${isBoss() ? `<button class="btn sm sun" data-ap="${esc(o.id)}" data-ok="1">Duyệt</button><button class="btn sm ghost" data-ap="${esc(o.id)}" data-ok="0">Không duyệt</button>` : chip('Chờ chị duyệt', 'amber')}</li>`;
  return '';
}
const list = (arr, empty) => arr && arr.length ? `<ul class="list">${arr.map(itemLi).join('')}</ul>` : `<p class="muted">${esc(empty || 'Không có gì cần làm. 👏')}</p>`;

const stageSel = (c) => `<select class="stsel t-${esc(toneOf(c.stage))}" data-setst="${esc(c.id)}" aria-label="Đổi tình trạng">${stages(c).map((s) => `<option ${s.name === c.stage ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>`;

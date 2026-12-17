/* Phòng Tài chính · noibo. Đọc Financial OS (KeHoach, 06_DongTien, Nhập nhanh, YeuCauChi, công nợ) qua noibo.
 * Dự toán và gắn dự án lưu trên web trước (hàng chờ chung), Financial OS nhận theo đợt 30 phút.
 * Duyệt chi, báo đã trả, đề nghị chi, duyệt đề xuất ngân sách dùng lại thao tác của noibo (api.php). */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'taichinh-api.php';
const FIN_URL = 'https://docs.google.com/spreadsheets/d/1VHsNAKg87wtW_21ty-R6WDT-bZH8D1V3JhpTzQIFoL4/edit';
let CSRF = '', ME = { name: '', by: '', perms: [], chi: false }, RAW = null, PEND = new Set(), OB = null, AT = 0, LOADED = 0;
const UI = { m: 0, pjf: 'run', rq: 'wait', rqp: '', lk: '', lp: '', lq: '', lm: 'month', open: {} };
const can = (p) => ME.chi || (ME.perms || []).includes(p);

async function api(a, body, q = '') {
  const r = await fetch(API + '?a=' + a + q, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': CSRF }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' });
  let j = null; try { j = await r.json(); } catch (e) { throw new Error('Máy chủ trả lời lạ (mã ' + r.status + ')'); }
  if (!j.ok) throw new Error(j.error || 'Lỗi');
  return j;
}
/** Thao tác có sẵn của noibo (cùng phiên đăng nhập): duyệt chi, đã trả, đề nghị chi, việc, dự án. */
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
const dmy = (d) => d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '—';
const dm = (d) => d ? d.getDate() + '/' + (d.getMonth() + 1) : '—';
const isoOf = (d) => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
const num = (v) => Number(String(v ?? '').replace(/[^\d]/g, '')) || 0;
const vnd = (n) => n ? Math.round(n).toLocaleString('vi-VN') + 'đ' : '—';
const vndS = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + (n ? Math.abs(Math.round(n)).toLocaleString('vi-VN') + 'đ' : '0đ');
const money = (n) => { const a = Math.abs(n), s = n < 0 ? '−' : ''; return !n ? '0đ' : a >= 1e9 ? s + (a / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ' : a >= 1e6 ? s + (a / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr' : s + Math.round(a).toLocaleString('vi-VN') + 'đ'; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const short = (s, n = 80) => (s = String(s || '').replace(/\s+/g, ' ').trim()).length > n ? s.slice(0, n - 1) + '…' : s;
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const ICON = '<path d="M3 7h18v12H3z"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.6"/><path d="M7 4h10"/>';

/* ---------- cấu phần (Danh mục) ---------- */
const CAT_CHI = ['Nhân công & thuê người', 'Nguyên vật liệu', 'Món ăn & đồ uống', 'Trang trí & decor', 'Xây dựng & sửa chữa', 'Thiết bị & dụng cụ', 'Marketing & quảng cáo', 'In ấn & quà tặng', 'Vận chuyển', 'Dịch vụ thuê ngoài', 'Chi phí khác'];
const CAT_THU = ['Doanh thu đoàn', 'Doanh thu khách lẻ', 'Bán hàng', 'Tài trợ & hỗ trợ', 'Thu khác'];
const NOCAT = 'Chưa phân cấu phần';
const catsOf = (k) => [...new Set((k === 'Thu' ? CAT_THU : CAT_CHI).concat(PLAN.filter((p) => p.k === k).map((p) => p.cat), ACT.filter((a) => a.k === k).map((a) => a.cat)).filter(Boolean))];

/* ---------- dữ liệu ---------- */
let PROJ = {}, REQ = [], ACT = [], PLAN = [], TASKS = [], ACC = [];
const runningSt = (s) => !/hoàn thành|đã hủy|hủy|tạm dừng|đóng/i.test(s || '');
function build() {
  const F = RAW.fin || {};
  PROJ = {};
  (RAW.projects || []).forEach((p) => { const id = p['Project ID']; if (!id) return; PROJ[id] = { id, name: p['Tên dự án chiến lược'] || id, status: p['Trạng thái kế hoạch'] || '', owner: p['Người chủ trì'] || '', start: p['Bắt đầu dự kiến'], end: p['Kết thúc dự kiến'], budget: num(p['Ngân sách']), approve: p['Duyệt'] || '', sid: p['Mã chiến lược'] || '', row: p._row, real: /^\d{4}-C\d+$/.test(id) }; });
  REQ = (RAW.requests || []).map((r) => {
    const dec = r['Quyết định'] || '', pay = r['Thanh toán'] || '';
    const st = /từ chối|không/i.test(dec) ? 'no' : dec === 'Đồng ý' ? (pay === 'Đã thanh toán' ? 'paid' : 'ok') : 'wait';
    return { code: r['Mã yêu cầu'], d: pdv(r['Ngày yêu cầu']), who: r['Người yêu cầu'], text: r['Nội dung'], v: num(r['Số tiền đề nghị']), due: pdv(r['Hạn chi']), ref: r['Mã booking / mua hàng'], proof: r['Chứng từ'],
      dec, decD: r['Ngày quyết định'], cf: r['Mã dòng tiền đã chi'], check: r['Kiểm tra'], proj: r['Mã dự án'] || '', type: r['Loại phiếu'] || 'Đề nghị chi', pay, payD: r['Ngày thanh toán'], st };
  }).filter((r) => r.code);
  const cfProj = {}; REQ.forEach((r) => { if (r.cf && r.proj) cfProj[r.cf] = r.proj; });
  const ledgerCodes = new Set();
  ACT = [];
  (F.ledger || []).forEach((o) => {
    const code = o['Mã dòng tiền']; ledgerCodes.add(code);
    if (/chuyển nội bộ/i.test(o['Loại nghiệp vụ'] || '')) return;
    const own = String(o['Mã dự án'] || '').trim();
    ACT.push({ src: 'ledger', code, d: pdv(o['Ngày']), text: o['Nội dung'], k: o['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi', v: num(o['Số tiền']), cat: o['Danh mục'] || '', proj: own || cfProj[code] || '', inh: !own && !!cfProj[code], ownProj: own, st: o['Trạng thái'] || '', who: o['Đối tác / người'] || '', acc: o['Mã tài khoản'] || '', link: o['Link chứng từ'] || '', kind: o['Loại nghiệp vụ'] || '' });
  });
  (F.quick || []).forEach((o) => {
    const st = o['Trạng thái'] || '';
    if (/^loại/i.test(st) || /đã (ghi|chuyển|vào|đối soát)/i.test(st) || String(o['Mã dòng tiền 06'] || '').trim()) return;
    ACT.push({ src: 'quick', pending: true, code: o['Mã nhập'], d: pdv(o['Ngày giao dịch']) || pdv(o['Thời điểm nhập']), text: o['Nội dung'], k: o['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi', v: num(o['Số tiền']), cat: o['Danh mục'] || '', proj: o['Mã dự án'] || '', ownProj: o['Mã dự án'] || '', st: st || 'Chờ đối soát', who: o['Người nhập'] || '', acc: o['Hình thức / tài khoản'] || '' });
  });
  // Phiếu đã trả nhưng sổ chưa có giao dịch: vẫn tính là đã chi (chờ vào sổ), để dự án không thiếu
  REQ.filter((r) => r.st === 'paid' && !(r.cf && ledgerCodes.has(r.cf))).forEach((r) => ACT.push({ src: 'req', pending: true, code: r.code, d: pdv(r.payD) || r.d, text: r.text, k: 'Chi', v: r.v, cat: '', proj: r.proj, st: 'Đã trả · chờ vào sổ', who: r.who }));
  PLAN = (F.plan || []).map((o) => ({ code: o['Mã kế hoạch'], d: pdv(o['Ngày dự kiến']), k: o['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi', cat: o['Danh mục'] || NOCAT, text: o['Nội dung'], v: num(o['Ngân sách / dự kiến']), acc: o['Tài khoản'] || '', proj: o['Mã booking / dự án'] || '', sure: o['Độ chắc chắn'] || 'Dự kiến', cf: o['Mã thực chi/thu'] || '', need: o['Cần chuẩn bị'] || '', drop: o['Tình trạng web'] === 'Đã bỏ', check: o['Kiểm tra dự báo (tự)'] || '' })).filter((p) => p.code);
  TASKS = (RAW.tasks || []).filter((t) => /^Đề xuất ngân sách/i.test(t['Công việc'] || '')).map((t) => ({ id: t['Mã'], row: t._row, title: t['Công việc'], out: t['Kết quả cần đạt'] || '', st: t['Trạng thái'] || '', pj: t['Mã dự án'] || '', due: pdv(t['Hạn']), who: t['Người làm'] || '' }));
  ACC = (F.acc || []).map((a) => ({ id: a['Mã tài khoản'], name: a['Tên sử dụng'], bank: a['Ngân hàng'], holder: a['Người đứng tên / giữ'], st: a['Trạng thái'], bal: a['Số dư theo sổ'], vcn: String(a['Tiền thuộc VCN?']).toUpperCase() === 'TRUE', type: a['Loại tài khoản'] }));
  // Mã có số liệu nhưng không phải dự án chiến lược (mã booking, mã cũ): vẫn hiện để không mất tiền
  PLAN.concat(ACT, REQ).forEach((x) => { if (x.proj && !PROJ[x.proj]) PROJ[x.proj] = { id: x.proj, name: x.proj, status: '', budget: 0, real: false, other: true }; });
}
const projName = (id) => !id ? 'Chi chung (không thuộc dự án)' : PROJ[id] ? PROJ[id].name : id;
const isPend = (code) => PEND.has(code);
const pendTag = (code) => isPend(code) ? '<span class="pend" title="Đã lưu trên web, Financial OS nhận ở đợt gửi tới">chờ gửi Sheets</span>' : '';
const budWait = (t) => !/hoàn thành|đã hủy/i.test(t.st);
const budAmt = (t) => num((t.title.match(/ngân sách\s+([\d.,]+)/i) || [])[1]);

/** Tổng hợp tài chính một dự án: dự toán (KeHoach) so với thực tế (sổ 06 + Nhập nhanh + phiếu đã trả chưa vào sổ). */
function projSum(id) {
  const pl = PLAN.filter((p) => p.proj === id && !p.drop), ac = ACT.filter((a) => a.proj === id), rq = REQ.filter((r) => r.proj === id);
  const s = (a, k) => a.filter((x) => x.k === k).reduce((t, x) => t + x.v, 0);
  const o = { id, pl, ac, rq, planThu: s(pl, 'Thu'), planChi: s(pl, 'Chi'), actThu: s(ac, 'Thu'), actChi: s(ac, 'Chi'),
    commit: rq.filter((r) => r.st === 'ok').reduce((t, r) => t + r.v, 0), wait: rq.filter((r) => r.st === 'wait').reduce((t, r) => t + r.v, 0),
    budget: (PROJ[id] || {}).budget || 0, cats: { Chi: {}, Thu: {} } };
  pl.forEach((p) => { const c = o.cats[p.k][p.cat] = o.cats[p.k][p.cat] || { plan: 0, act: 0, lines: [], acts: [] }; c.plan += p.v; c.lines.push(p); });
  ac.forEach((a) => { const k = a.cat || NOCAT; const c = o.cats[a.k][k] = o.cats[a.k][k] || { plan: 0, act: 0, lines: [], acts: [] }; c.act += a.v; c.acts.push(a); });
  o.profitPlan = o.planThu - o.planChi; o.profitAct = o.actThu - o.actChi; o.forecast = o.actChi + o.commit;
  o.has = pl.length + ac.length + rq.length > 0;
  o.over = Object.entries(o.cats.Chi).filter(([k, c]) => c.plan && c.act > c.plan).map(([k, c]) => [k, c.act - c.plan]);
  return o;
}

/* ---------- kỳ (tháng) ---------- */
function month(off) { const a = new Date(TODAY.getFullYear(), TODAY.getMonth() + off, 1); const b = new Date(a.getFullYear(), a.getMonth() + 1, 0); return { a, b, label: `Tháng ${a.getMonth() + 1}/${a.getFullYear()}` }; }
const inR = (d, r) => d && d >= r.a && d <= r.b;

/* ---------- khung trang ---------- */
const TABS = [['tongquan', 'Tổng quan'], ['duan', 'Dự án'], ['duyet', 'Duyệt chi'], ['so', 'Sổ thu chi'], ['congno', 'Công nợ & quỹ']];
const route = () => { const [v, id] = (location.hash.slice(1) || 'tongquan').split('/'); return { v: TABS.some((t) => t[0] === v) ? v : 'tongquan', id: id ? decodeURIComponent(id) : '' }; };
function shell() {
  const r = route(), waitN = REQ.filter((x) => x.st === 'wait').length + TASKS.filter(budWait).length;
  const n = OB ? OB.pending || 0 : 0, failed = OB && OB.failed ? OB.failed.length : 0;
  const st = `<div class="stbar">${n ? `<span class="doty"></span> ${n} thay đổi trên web chờ gửi Sheets${OB.last && OB.last.at ? ' · đợt trước ' + new Date(OB.last.at * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}${ME.chi ? ' · <button class="lnk" id="syncBtn">Gửi ngay</button>' : ''}` : '<span class="dotg"></span> Đã khớp với Financial OS'}${failed ? ` · <b class="red">${failed} dòng chưa gửi được (xem ở Quản trị)</b>` : ''} · số liệu lúc ${AT ? new Date(AT * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'} · <button class="lnk" id="reloadBtn">Lấy số mới</button></div>`;
  return `<div class="top"><div class="logo"><svg viewBox="0 0 24 24">${ICON}</svg></div><div><h1>Phòng Tài chính</h1><small>Dự toán từng dự án, thực chi, duyệt chi và lợi nhuận</small></div>
    <div class="r"><a class="pill" href="${FIN_URL}" target="_blank" rel="noopener">Mở Financial OS ↗</a><button class="btn sun sm" data-plan="">＋ Lập dự toán</button></div></div>
    <nav class="tabs">${TABS.map(([k, l]) => `<a href="#${k}" class="${r.v === k ? 'on' : ''}">${l}${k === 'duyet' && waitN ? `<span class="n">${waitN}</span>` : ''}</a>`).join('')}</nav>
    ${st}<div id="view">${view(r)}</div>`;
}
function view(r) {
  if (r.v === 'duan') return r.id ? vProj(r.id) : vProjs();
  if (r.v === 'duyet') return vReqs();
  if (r.v === 'so') return vLedger();
  if (r.v === 'congno') return vDebt();
  return vHome();
}
function render() { build(); $('#app').innerHTML = shell(); }

/* ---------- mảnh giao diện ---------- */
function meter(act, commit, plan) {
  const max = Math.max(plan, act + commit, 1), over = plan && act + commit > plan;
  return `<div class="meter ${over ? 'r' : ''}"><i style="width:${Math.min(100, pct(act, max))}%"></i>${commit ? `<i class="c" style="left:${pct(act, max)}%;width:${Math.min(100 - pct(act, max), pct(commit, max))}%"></i>` : ''}${plan ? `<span class="mk" style="left:calc(${Math.min(100, pct(plan, max))}% - 1px)" title="Dự toán ${vnd(plan)}"></span>` : ''}</div>`;
}
const profitCls = (n) => n > 0 ? 'pos' : n < 0 ? 'neg' : '';
const reqTag = (r) => ({ wait: '<span class="tag y">Chờ duyệt</span>', ok: '<span class="tag b">Đã duyệt · chờ trả</span>', paid: '<span class="tag g">Đã trả</span>', no: '<span class="tag r">Không duyệt</span>' }[r.st]);
const projLink = (id) => id ? `<a href="#duan/${encodeURIComponent(id)}">${esc(short(projName(id), 40))}</a>` : '<span class="muted">Chung</span>';
function reqCard(r) {
  const isUrl = /^https?:\/\//.test(r.proof || '');
  let acts = '';
  if (r.st === 'wait' && can('duyetchi')) acts = `<div class="acts"><button class="btn sm" data-dec="${esc(r.code)}|Đồng ý">Đồng ý chi</button><button class="btn gh sm" data-dec="${esc(r.code)}|Từ chối">Không duyệt</button></div>`;
  if (r.st === 'ok' && can('thanhtoan')) acts = `<div class="acts"><button class="btn sm" data-paid="${esc(r.code)}">Báo đã trả</button></div>`;
  return `<div class="req ${r.st}"><div><b>${esc(r.text)}</b> ${pendTag(r.code)}<div class="meta">${esc(r.type)} · ${esc(r.who || '')} · ${dmy(r.d)}${r.due ? ' · cần trước ' + dm(r.due) : ''} · ${projLink(r.proj)}${r.ref ? ' · ' + esc(r.ref) : ''}</div>
      <div class="meta">${reqTag(r)}${r.decD ? ' ' + esc(r.decD) : ''}${r.payD ? ' · trả ' + esc(r.payD) : ''}${r.cf ? ' · ' + esc(r.cf) : ''}${isUrl ? ` · <a href="${esc(r.proof)}" target="_blank" rel="noopener">Chứng từ</a>` : r.proof ? ' · ' + esc(r.proof) : ''}</div></div>
    <div class="amt">${vnd(r.v)}</div>${acts}</div>`;
}
function actRow(a, showProj) {
  const tag = `<button class="tagbtn ${(showProj ? a.proj || a.cat : a.cat) ? 'set' : ''}" ${a.src === 'req' ? 'disabled title="Phiếu đề nghị: gắn dự án trên phiếu"' : `data-tag="${a.src}|${esc(a.code)}"`}>${(showProj ? a.proj || a.cat : a.cat) ? esc([showProj ? short(projName(a.proj), 26) : '', a.cat].filter(Boolean).join(' · ')) : showProj ? '＋ Gắn dự án' : '＋ Cấu phần'}</button>`;
  return `<tr><td class="l">${dmy(a.d)}</td><td class="l"><b style="font-weight:600">${esc(short(a.text, 90))}</b> ${pendTag(a.code)}<small>${esc(a.code)}${a.who ? ' · ' + esc(a.who) : ''}${a.pending ? ' · ' + esc(a.st) : ''}${a.inh ? ' · dự án lấy theo phiếu đề nghị' : ''}</small></td>
    <td class="l">${tag}</td><td class="money pos">${a.k === 'Thu' ? vnd(a.v) : ''}</td><td class="money">${a.k === 'Chi' ? vnd(a.v) : ''}</td></tr>`;
}

/* ---------- Tổng quan ---------- */
function vHome() {
  const m = month(UI.m), inM = ACT.filter((a) => inR(a.d, m));
  const thu = inM.filter((a) => a.k === 'Thu').reduce((t, a) => t + a.v, 0), chi = inM.filter((a) => a.k === 'Chi').reduce((t, a) => t + a.v, 0);
  const wait = REQ.filter((r) => r.st === 'wait'), okUnpaid = REQ.filter((r) => r.st === 'ok');
  const sums = Object.keys(PROJ).map(projSum).filter((s) => s.has || (PROJ[s.id].real && runningSt(PROJ[s.id].status) && PROJ[s.id].budget));
  const untag = ACT.filter((a) => !a.proj && a.src !== 'req'), over = sums.filter((s) => s.over.length || (s.planChi && s.forecast > s.planChi));
  const qWait = ACT.filter((a) => a.src === 'quick'), budW = TASKS.filter(budWait);
  const tu = ((RAW.fin || {}).tu || []).filter((x) => num(x['Còn theo sổ']) > 0);
  const todo = [
    [wait.length, `phiếu đề nghị chi chờ chị duyệt · ${vnd(wait.reduce((t, r) => t + r.v, 0))}`, '#duyet', 'y'],
    [budW.length, 'đề xuất ngân sách dự án chờ duyệt', '#duyet', 'y'],
    [okUnpaid.length, `phiếu đã duyệt chưa trả · ${vnd(okUnpaid.reduce((t, r) => t + r.v, 0))}`, '#duyet', 'b'],
    [over.length, 'dự án chi vượt dự toán', '#duan', 'r'],
    [untag.length, `khoản thu chi chưa gắn dự án · ${vnd(untag.reduce((t, a) => t + a.v, 0))}`, '#so', 'x'],
    [qWait.length, 'khoản nhập nhanh chờ đối soát vào sổ', '#so', 'x'],
    [tu.length, 'khoản tạm ứng chưa quyết toán', '#congno', 'x'],
  ].filter((x) => x[0]);
  // 6 tháng gần nhất
  const six = [5, 4, 3, 2, 1, 0].map((i) => { const r = month(UI.m - i), a = ACT.filter((x) => inR(x.d, r)); return { r, thu: a.filter((x) => x.k === 'Thu').reduce((t, x) => t + x.v, 0), chi: a.filter((x) => x.k === 'Chi').reduce((t, x) => t + x.v, 0) }; });
  const mx = Math.max(1, ...six.map((x) => Math.max(x.thu, x.chi)));
  const byCat = {}; inM.filter((a) => a.k === 'Chi').forEach((a) => { const k = a.cat || NOCAT; byCat[k] = (byCat[k] || 0) + a.v; });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const top = sums.sort((a, b) => (b.planChi + b.actChi) - (a.planChi + a.actChi)).slice(0, 8);
  return `<div class="box"><div class="sech"><h2>${m.label}</h2><div class="per"><div class="nav"><button data-m="-1" aria-label="Tháng trước">‹</button><b>${m.label}</b><button data-m="1" aria-label="Tháng sau">›</button></div>${UI.m ? '<button class="btn gh sm" data-m="0">Tháng này</button>' : ''}</div></div>
    <div class="g4">
      <div class="kc"><div class="n">Thu trong tháng</div><div class="v g money">${money(thu)}</div><div class="u">${inM.filter((a) => a.k === 'Thu').length} khoản</div></div>
      <div class="kc"><div class="n">Chi trong tháng</div><div class="v r money">${money(chi)}</div><div class="u">${inM.filter((a) => a.k === 'Chi').length} khoản, gồm cả chị chi hộ</div></div>
      <div class="kc"><div class="n">Thu trừ chi</div><div class="v money ${profitCls(thu - chi)}">${money(thu - chi)}</div><div class="u">Theo sổ 06 và nhập nhanh</div></div>
      <div class="kc click" data-go="#duyet"><div class="n">Chờ chị duyệt</div><div class="v money" style="color:var(--amber)">${wait.length + budW.length}</div><div class="u">${vnd(wait.reduce((t, r) => t + r.v, 0))} đề nghị chi</div></div>
    </div></div>
  <div class="two3" style="margin-top:14px">
    <div class="box"><div class="sech"><h2>Dự án: dự toán và thực tế</h2><a class="lnk" href="#duan">Tất cả dự án</a></div>
      ${top.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Dự án</th><th>Dự toán chi</th><th>Đã chi</th><th>Lời dự kiến</th><th>Lời thực tế</th></tr></thead><tbody>
        ${top.map((s) => `<tr class="click" data-go="#duan/${encodeURIComponent(s.id)}"><td class="l"><b style="font-weight:600">${esc(short(projName(s.id), 38))}</b><small>${esc(s.id)}</small></td><td class="money">${vnd(s.planChi)}</td><td class="money ${s.planChi && s.forecast > s.planChi ? 'neg' : ''}">${vnd(s.actChi)}${s.planChi ? `<small>${pct(s.actChi, s.planChi)}% dự toán</small>` : ''}</td><td class="money ${profitCls(s.profitPlan)}">${s.planThu || s.planChi ? vndS(s.profitPlan) : '—'}</td><td class="money ${profitCls(s.profitAct)}">${s.actThu || s.actChi ? vndS(s.profitAct) : '—'}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty">Chưa có dự án nào có dự toán hay thu chi. Bấm "＋ Lập dự toán" để bắt đầu.</div>'}
    </div>
    <div class="box"><div class="sech"><h2>Cần xử lý</h2></div>
      ${todo.length ? todo.map(([n, l, h, c]) => `<a class="row" href="${h}"><div class="ic"><span class="dot ${c === 'r' ? 'r' : c === 'g' ? 'g' : ''}">${n}</span></div><div class="t"><b>${esc(l)}</b></div><span class="muted">›</span></a>`).join('') : '<div class="warn g">✓ Không có gì tồn đọng.</div>'}
    </div>
  </div>
  <div class="two3" style="margin-top:14px">
    <div class="box"><div class="sech"><h2>Thu chi 6 tháng</h2><div class="leg"><span><i style="background:var(--green)"></i>Thu</span><span><i style="background:var(--red)"></i>Chi</span></div></div>
      <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px;align-items:end;height:180px;padding-top:10px">
        ${six.map((x) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><div style="display:flex;gap:3px;align-items:flex-end;height:140px"><div title="Thu ${vnd(x.thu)}" style="width:16px;border-radius:6px 6px 0 0;background:var(--green);height:${Math.max(2, x.thu / mx * 140)}px"></div><div title="Chi ${vnd(x.chi)}" style="width:16px;border-radius:6px 6px 0 0;background:var(--red);height:${Math.max(2, x.chi / mx * 140)}px"></div></div><small class="muted" style="font-size:12px">T${x.r.a.getMonth() + 1}</small></div>`).join('')}
      </div>
      <p class="muted sm" style="margin:8px 0 0">Rê chuột vào cột để xem số. Tính cả khoản chị chi hộ và nhập nhanh chưa đối soát.</p></div>
    <div class="box"><div class="sech"><h2>Chi theo cấu phần · ${m.label.toLowerCase()}</h2></div>
      ${cats.length ? cats.map(([k, v]) => `<div class="dept" style="grid-template-columns:1fr 1fr 110px"><span class="sm">${esc(k)}</span><div class="bar ${k === NOCAT ? 'y' : ''}"><i style="width:${pct(v, cats[0][1])}%"></i></div><b class="money sm" style="text-align:right">${vnd(v)}</b></div>`).join('') : '<div class="empty">Tháng này chưa có khoản chi.</div>'}
      ${byCat[NOCAT] ? '<p class="muted sm" style="margin:8px 0 0">Khoản "Chưa phân cấu phần" gắn ở tab Sổ thu chi để so được với dự toán.</p>' : ''}</div>
  </div>`;
}

/* ---------- Dự án ---------- */
function vProjs() {
  const all = Object.values(PROJ).map((p) => [p, projSum(p.id)]);
  const f = UI.pjf;
  const list = all.filter(([p, s]) => f === 'all' ? true : f === 'data' ? s.has : (p.real && runningSt(p.status)) || s.has)
    .sort((a, b) => (b[1].has - a[1].has) || String(b[0].id).localeCompare(a[0].id));
  const tot = all.map((x) => x[1]).reduce((t, s) => ({ pc: t.pc + s.planChi, ac: t.ac + s.actChi, pt: t.pt + s.planThu, at: t.at + s.actThu }), { pc: 0, ac: 0, pt: 0, at: 0 });
  const gen = projSum('');
  return `<div class="box"><div class="sech"><h2>Dự án <small>${list.length}</small></h2><div class="seg2">${[['run', 'Đang chạy'], ['data', 'Có số liệu'], ['all', 'Tất cả']].map(([k, l]) => `<button data-pjf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="g4" style="margin-bottom:14px">
      <div class="kc"><div class="n">Dự toán chi các dự án</div><div class="v money">${money(tot.pc)}</div></div>
      <div class="kc"><div class="n">Đã chi cho dự án</div><div class="v r money">${money(tot.ac)}</div><div class="u">${pct(tot.ac, tot.pc)}% dự toán</div></div>
      <div class="kc"><div class="n">Dự toán thu</div><div class="v g money">${money(tot.pt)}</div><div class="u">Đã thu ${money(tot.at)}</div></div>
      <div class="kc"><div class="n">Lời dự kiến các dự án</div><div class="v money ${profitCls(tot.pt - tot.pc)}">${money(tot.pt - tot.pc)}</div><div class="u">Thực tế ${money(tot.at - tot.ac)}</div></div>
    </div>
    ${list.length ? list.map(([p, s]) => `<a class="pj" href="#duan/${encodeURIComponent(p.id)}">
      <div class="nm"><b>${esc(p.name)}</b><small>${esc(p.id)}${p.status ? ' · ' + esc(p.status) : ''}${p.owner ? ' · ' + esc(p.owner) : ''}${p.other ? ' · mã ngoài Strategy OS' : ''}</small></div>
      <div class="c2">Chi ${s.planChi ? pct(s.forecast, s.planChi) + '% dự toán' : ''}<b class="money">${vnd(s.actChi)} <span class="muted" style="font-weight:500">/ ${vnd(s.planChi)}</span></b>${meter(s.actChi, s.commit, s.planChi)}</div>
      <div class="c2">Thu<b class="money">${vnd(s.actThu)} <span class="muted" style="font-weight:500">/ ${vnd(s.planThu)}</span></b>${meter(s.actThu, 0, s.planThu).replace('meter r', 'meter')}</div>
      <div class="pf"><small class="muted">Lời dự kiến → thực tế</small><b class="money ${profitCls(s.planThu || s.planChi ? s.profitPlan : 0)}">${s.planThu || s.planChi ? money(s.profitPlan) : '—'}</b><small class="money ${profitCls(s.profitAct)}">${s.actThu || s.actChi ? money(s.profitAct) : 'chưa có thực tế'}</small></div></a>`).join('') : '<div class="empty">Không có dự án ở mục này.</div>'}
    ${gen.ac.length ? `<a class="pj" href="#so" style="background:#faf6ef"><div class="nm"><b>Chi chung, chưa gắn dự án</b><small>${gen.ac.length} khoản · gắn dự án ở Sổ thu chi</small></div><div class="c2">Chi<b class="money">${vnd(gen.actChi)}</b></div><div class="c2">Thu<b class="money">${vnd(gen.actThu)}</b></div><div class="pf"></div></a>` : ''}
    <p class="muted sm" style="margin:12px 0 0">Dự toán ghi ở Financial OS · tab KeHoach (cột Mã booking / dự án). Thực tế lấy từ sổ 06_DongTien và Nhập nhanh theo cột Mã dự án. Lời = thu trừ chi của dự án.</p></div>`;
}

function catTable(s, k) {
  const cats = Object.entries(s.cats[k]).sort((a, b) => (a[0] === NOCAT) - (b[0] === NOCAT) || b[1].plan - a[1].plan || b[1].act - a[1].act);
  if (!cats.length) return `<div class="empty">Chưa có cấu phần ${k === 'Chi' ? 'chi' : 'thu'}. <button class="lnk" data-plan="${esc(s.id)}|${k}">＋ Thêm cấu phần ${k === 'Chi' ? 'chi' : 'thu'}</button></div>`;
  const P = cats.reduce((t, [, c]) => t + c.plan, 0), A = cats.reduce((t, [, c]) => t + c.act, 0);
  const rows = cats.map(([cat, c]) => {
    const key = s.id + '|' + k + '|' + cat, open = UI.open[key], diff = c.plan - c.act, over = k === 'Chi' && c.plan && c.act > c.plan;
    let sub = '';
    if (open) {
      sub = c.lines.map((p) => `<tr class="sr"><td class="l">📝 ${esc(p.text)} ${pendTag(p.code)}<small>${esc(p.code)} · ${esc(p.sure)}${p.d ? ' · ' + dmy(p.d) : ''}${p.acc ? ' · ' + esc(p.acc) : ''}</small>${p.need ? `<div class="need">Cần chuẩn bị: ${esc(p.need)}</div>` : ''}</td><td class="money">${vnd(p.v)}</td><td></td><td></td><td><button class="lnk" data-pedit="${esc(p.code)}">Sửa</button> · <button class="lnk" data-pdrop="${esc(p.code)}">Bỏ</button></td></tr>`).join('')
        + c.acts.map((a) => `<tr class="sr"><td class="l">💸 ${esc(short(a.text, 70))}<small>${dmy(a.d)} · ${esc(a.code)}${a.pending ? ' · ' + esc(a.st) : ''}</small></td><td></td><td class="money">${vnd(a.v)}</td><td></td><td>${a.src !== 'req' ? `<button class="lnk" data-tag="${a.src}|${esc(a.code)}">Đổi</button>` : ''}</td></tr>`).join('')
        + `<tr class="sr"><td class="l" colspan="5"><button class="lnk" data-plan="${esc(s.id)}|${k}|${esc(cat === NOCAT ? '' : cat)}">＋ Thêm dòng dự toán vào ${esc(cat)}</button></td></tr>`;
    }
    return `<tr class="click" data-open="${esc(key)}"><td class="l">${open ? '▾' : '▸'} <b style="font-weight:600">${esc(cat)}</b><small>${c.lines.length} dòng dự toán · ${c.acts.length} khoản thực tế</small></td>
      <td class="money">${vnd(c.plan)}</td><td class="money ${over ? 'neg' : ''}">${vnd(c.act)}</td>
      <td class="money ${k === 'Chi' ? (diff < 0 ? 'neg' : '') : (diff > 0 ? 'neg' : 'pos')}">${c.plan ? (k === 'Chi' ? (diff >= 0 ? 'còn ' + vnd(diff) : 'vượt ' + vnd(-diff)) : (diff > 0 ? 'thiếu ' + vnd(diff) : 'đạt' + (diff < 0 ? ' +' + vnd(-diff) : ''))) : c.act ? 'ngoài dự toán' : '—'}</td>
      <td class="cell-bar">${c.plan ? meter(c.act, 0, c.plan) + `<small>${pct(c.act, c.plan)}%</small>` : ''}</td></tr>${sub}`;
  }).join('');
  return `<div class="tw"><table class="ft"><thead><tr><th class="l">Cấu phần</th><th>Dự toán</th><th>Thực tế</th><th>${k === 'Chi' ? 'Còn lại / vượt' : 'So dự toán'}</th><th>Tiến độ</th></tr></thead><tbody>${rows}
    <tr class="tot"><td class="l">Tổng ${k === 'Chi' ? 'chi' : 'thu'}</td><td class="money">${vnd(P)}</td><td class="money">${vnd(A)}</td><td class="money ${k === 'Chi' ? (P - A < 0 ? 'neg' : '') : ''}">${P ? (k === 'Chi' ? (P - A >= 0 ? 'còn ' + vnd(P - A) : 'vượt ' + vnd(A - P)) : (P - A > 0 ? 'thiếu ' + vnd(P - A) : 'đạt')) : ''}</td><td>${P ? pct(A, P) + '%' : ''}</td></tr></tbody></table></div>`;
}

function vProj(id) {
  const p = PROJ[id] || { id, name: id, status: '', budget: 0 }, s = projSum(id);
  const margin = s.actThu ? Math.round(s.profitAct / s.actThu * 100) : null, marginPlan = s.planThu ? Math.round(s.profitPlan / s.planThu * 100) : null;
  const warns = [];
  if (p.budget && s.planChi > p.budget) warns.push(['r', `Dự toán chi <b>${vnd(s.planChi)}</b> vượt ngân sách chị đã duyệt trong Strategy OS <b>${vnd(p.budget)}</b> (thêm ${vnd(s.planChi - p.budget)}).`]);
  if (s.planChi && s.forecast > s.planChi) warns.push(['r', `Đã chi và đã duyệt chờ trả <b>${vnd(s.forecast)}</b>, vượt dự toán chi ${vnd(s.forecast - s.planChi)}.`]);
  s.over.forEach(([k, v]) => warns.push(['y', `Cấu phần <b>${esc(k)}</b> chi vượt dự toán ${vnd(v)}.`]));
  if (s.cats.Chi[NOCAT] && s.cats.Chi[NOCAT].act) warns.push(['y', `${s.cats.Chi[NOCAT].acts.length} khoản chi ${vnd(s.cats.Chi[NOCAT].act)} chưa phân cấu phần, chưa so được với dự toán.`]);
  if (!s.pl.length) warns.push(['y', 'Dự án chưa có dự toán. Thêm cấu phần chi, cấu phần thu để biết lời lỗ dự kiến.']);
  if (s.planChi && !s.planThu) warns.push(['y', 'Chưa có dự toán thu: lời dự kiến đang tính bằng 0 trừ chi. Nếu dự án không tạo doanh thu trực tiếp thì đây là khoản đầu tư.']);
  const props = TASKS.filter((t) => t.pj === id);
  const acts = s.ac.slice().sort((a, b) => (b.d || 0) - (a.d || 0));
  return `<a class="back" href="#duan">‹ Tất cả dự án</a>
  <div class="hero"><div class="k">DỰ ÁN ${esc(id)}${p.sid ? ' · CHIẾN LƯỢC ' + esc(p.sid) : ''}</div><h2>${esc(p.name)}</h2>
    <div class="tags">${p.status ? `<span class="tag">${esc(p.status)}</span>` : ''}${p.owner ? `<span class="tag">👤 ${esc(p.owner)}</span>` : ''}${p.start || p.end ? `<span class="tag">🗓 ${esc(p.start || '?')} → ${esc(p.end || '?')}</span>` : ''}${p.budget ? `<span class="tag">Ngân sách duyệt ${vnd(p.budget)}</span>` : ''}</div>
    <div class="pl"><div><small>Lời dự kiến (dự toán)</small><b>${money(s.profitPlan)}</b>${marginPlan !== null ? `<small>biên ${marginPlan}%</small>` : ''}</div><div><small>Lời thực tế tới nay</small><b>${money(s.profitAct)}</b>${margin !== null ? `<small>biên ${margin}%</small>` : ''}</div><div><small>Chi dự kiến cuối (đã chi + đã duyệt)</small><b>${money(s.forecast)}</b><small>${s.planChi ? pct(s.forecast, s.planChi) + '% dự toán chi' : 'chưa có dự toán chi'}</small></div></div></div>
  <div class="g4" style="margin-top:14px">
    <div class="kc"><div class="n">Dự toán chi</div><div class="v money">${money(s.planChi)}</div><div class="sub2"><span>Ngân sách duyệt</span><b>${vnd(p.budget)}</b></div></div>
    <div class="kc"><div class="n">Thực chi</div><div class="v r money">${money(s.actChi)}</div>${meter(s.actChi, s.commit, s.planChi)}<div class="sub2"><span>Đã duyệt chờ trả</span><b>${vnd(s.commit)}</b></div></div>
    <div class="kc"><div class="n">Dự toán thu</div><div class="v money">${money(s.planThu)}</div><div class="sub2"><span>Đề nghị chờ duyệt</span><b>${vnd(s.wait)}</b></div></div>
    <div class="kc"><div class="n">Thực thu</div><div class="v g money">${money(s.actThu)}</div>${meter(s.actThu, 0, s.planThu).replace('meter r', 'meter')}<div class="sub2"><span>Còn phải thu</span><b>${vnd(Math.max(0, s.planThu - s.actThu))}</b></div></div>
  </div>
  <div class="leg" style="margin:8px 2px 0"><span><i style="background:var(--green)"></i>Đã chi / đã thu</span><span><i style="background:var(--sun)"></i>Đã duyệt chờ trả</span><span><i style="background:var(--ink);width:3px"></i>Mốc dự toán</span></div>
  ${warns.length ? `<div style="margin-top:12px">${warns.map(([c, t]) => `<div class="warn ${c === 'y' ? 'y' : ''}">⚠ <span>${t}</span></div>`).join('')}</div>` : ''}
  <div class="acts" style="margin-top:14px"><button class="btn sm" data-plan="${esc(id)}|Chi">＋ Cấu phần chi</button><button class="btn gh sm" data-plan="${esc(id)}|Thu">＋ Cấu phần thu</button>${can('denghi') ? `<button class="btn gh sm" data-newreq="${esc(id)}">＋ Đề nghị chi</button>` : ''}<button class="btn gh sm" data-go="#so" data-lp="none">Gắn khoản thu chi vào dự án</button></div>
  <div class="box" style="margin-top:12px"><div class="sech"><h2>Chi: dự toán so với thực tế</h2><small class="muted">Bấm vào cấu phần để xem từng dòng</small></div>${catTable(s, 'Chi')}</div>
  <div class="box"><div class="sech"><h2>Thu: dự toán so với thực tế</h2></div>${catTable(s, 'Thu')}</div>
  <div class="box"><div class="sech"><h2>Đề nghị chi của dự án <small>${s.rq.length}</small></h2></div>${s.rq.length ? s.rq.slice().sort((a, b) => ({ wait: 0, ok: 1, paid: 2, no: 3 }[a.st] - { wait: 0, ok: 1, paid: 2, no: 3 }[b.st])).map(reqCard).join('') : '<div class="empty">Chưa có phiếu đề nghị chi gắn dự án này.</div>'}</div>
  ${props.length || p.real ? `<div class="box"><div class="sech"><h2>Ngân sách được duyệt <small>${vnd(p.budget)}</small></h2></div>
    ${props.map((t) => `<div class="row"><div class="ic">💰</div><div class="t"><b>${esc(t.title)}</b><small>${esc(t.out)}${t.due ? ' · cần trước ' + dm(t.due) : ''}</small>${budWait(t) && ME.chi ? `<div class="acts" style="margin:6px 0 0"><button class="btn sm" data-bud="${esc(t.id)}|ok">Duyệt</button><button class="btn gh sm" data-bud="${esc(t.id)}|no">Không duyệt</button></div>` : ''}</div><span class="tag ${/hoàn thành/i.test(t.st) ? 'g' : /hủy/i.test(t.st) ? 'r' : 'y'}">${esc(/hoàn thành/i.test(t.st) ? 'Đã duyệt' : /hủy/i.test(t.st) ? 'Không duyệt' : 'Chờ duyệt')}</span></div>`).join('') || '<div class="empty">Chưa có đề xuất ngân sách. Phòng Chiến lược gửi đề xuất từ trang dự án.</div>'}
    <p class="muted sm">Chị duyệt thì số tiền cộng vào "Ngân sách được duyệt" của dự án trong Strategy OS. Dự toán chi nên nằm trong mức này.</p></div>` : ''}
  <div class="box"><div class="sech"><h2>Ghi chép thực tế <small>${acts.length} khoản</small></h2></div>
    ${acts.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Ngày</th><th class="l">Nội dung</th><th class="l">Cấu phần</th><th>Thu</th><th>Chi</th></tr></thead><tbody>${acts.map((a) => actRow(a, false)).join('')}</tbody></table></div>` : '<div class="empty">Chưa có khoản thu chi nào gắn dự án này. Gắn ở tab Sổ thu chi.</div>'}</div>`;
}

/* ---------- Duyệt chi ---------- */
function vReqs() {
  const f = UI.rq, pf = UI.rqp;
  const base = REQ.filter((r) => !pf || (pf === 'none' ? !r.proj : r.proj === pf));
  const cnt = (k) => base.filter((r) => k === 'all' || r.st === k).length;
  const list = base.filter((r) => f === 'all' || r.st === f).sort((a, b) => f === 'wait' ? (a.due || a.d || 0) - (b.due || b.d || 0) : (b.d || 0) - (a.d || 0));
  const budW = TASKS.filter(budWait);
  const projOpts = [...new Set(REQ.map((r) => r.proj).filter(Boolean))];
  return `${budW.length ? `<div class="box"><div class="sech"><h2>Đề xuất ngân sách dự án <small>${budW.length} chờ duyệt</small></h2></div>
    ${budW.map((t) => { const p = PROJ[t.pj]; return `<div class="req wait"><div><b>${esc(t.title)}</b><div class="meta">${projLink(t.pj)}${p && p.budget ? ' · đang duyệt ' + vnd(p.budget) : ''}${t.due ? ' · cần trước ' + dm(t.due) : ''}</div><div class="meta">${esc(t.out)}</div></div><div class="amt">${vnd(budAmt(t))}</div>${ME.chi ? `<div class="acts"><button class="btn sm" data-bud="${esc(t.id)}|ok">Duyệt ngân sách</button><button class="btn gh sm" data-bud="${esc(t.id)}|no">Không duyệt</button></div>` : ''}</div>`; }).join('')}</div>` : ''}
  <div class="box"><div class="sech"><h2>Đề nghị chi & tạm ứng</h2>${can('denghi') ? '<button class="btn sm" data-newreq="">＋ Đề nghị chi</button>' : ''}</div>
    <div class="filters"><div class="seg2">${[['wait', 'Chờ duyệt'], ['ok', 'Đã duyệt · chờ trả'], ['paid', 'Đã trả'], ['no', 'Không duyệt'], ['all', 'Tất cả']].map(([k, l]) => `<button data-rq="${k}" class="${f === k ? 'on' : ''}">${l}<span class="c">${cnt(k)}</span></button>`).join('')}</div>
      <select id="rqp"><option value="">Mọi dự án</option><option value="none" ${pf === 'none' ? 'selected' : ''}>Chưa gắn dự án</option>${projOpts.map((x) => `<option value="${esc(x)}" ${pf === x ? 'selected' : ''}>${esc(short(projName(x), 40))}</option>`).join('')}</select></div>
    ${list.length ? `<p class="muted sm" style="margin:0 0 10px">${list.length} phiếu · ${vnd(list.reduce((t, r) => t + r.v, 0))}</p>` + list.map(reqCard).join('') : '<div class="empty">Không có phiếu ở mục này.</div>'}
    <p class="muted sm" style="margin:12px 0 0">Phiếu ghi ở Financial OS · YeuCauChi. Đồng ý, không duyệt, báo đã trả lưu trên web ngay, Sheets nhận ở đợt gửi tới. Sổ 06 chỉ ghi khi tiền đã chuyển thật.</p></div>`;
}

/* ---------- Sổ thu chi ---------- */
function vLedger() {
  const m = month(UI.m);
  let a = ACT.slice();
  if (UI.lm === 'month') a = a.filter((x) => inR(x.d, m));
  if (UI.lk) a = a.filter((x) => x.k === UI.lk);
  if (UI.lp === 'none') a = a.filter((x) => !x.proj); else if (UI.lp) a = a.filter((x) => x.proj === UI.lp);
  if (UI.lq) { const q = fold(UI.lq); a = a.filter((x) => fold([x.text, x.code, x.who, x.cat, x.proj].join(' ')).includes(q)); }
  a.sort((x, y) => (y.d || 0) - (x.d || 0));
  const thu = a.filter((x) => x.k === 'Thu').reduce((t, x) => t + x.v, 0), chi = a.filter((x) => x.k === 'Chi').reduce((t, x) => t + x.v, 0);
  const pids = [...new Set(ACT.map((x) => x.proj).filter(Boolean))];
  return `<div class="box"><div class="sech"><h2>Sổ thu chi</h2><div class="per">${UI.lm === 'month' ? `<div class="nav"><button data-m="-1" aria-label="Tháng trước">‹</button><b>${m.label}</b><button data-m="1" aria-label="Tháng sau">›</button></div>` : ''}<div class="seg2"><button data-lm="month" class="${UI.lm === 'month' ? 'on' : ''}">Theo tháng</button><button data-lm="all" class="${UI.lm === 'all' ? 'on' : ''}">Tất cả</button></div></div></div>
    <div class="filters"><select id="lk"><option value="">Thu và chi</option><option ${UI.lk === 'Thu' ? 'selected' : ''}>Thu</option><option ${UI.lk === 'Chi' ? 'selected' : ''}>Chi</option></select>
      <select id="lp"><option value="">Mọi dự án</option><option value="none" ${UI.lp === 'none' ? 'selected' : ''}>Chưa gắn dự án</option>${pids.map((x) => `<option value="${esc(x)}" ${UI.lp === x ? 'selected' : ''}>${esc(short(projName(x), 40))}</option>`).join('')}</select>
      <input id="lq" type="search" placeholder="Tìm nội dung, mã, người…" value="${esc(UI.lq)}"></div>
    <div class="g3" style="margin-bottom:12px"><div class="kc"><div class="n">Thu</div><div class="v g money">${money(thu)}</div></div><div class="kc"><div class="n">Chi</div><div class="v r money">${money(chi)}</div></div><div class="kc"><div class="n">Thu trừ chi</div><div class="v money ${profitCls(thu - chi)}">${money(thu - chi)}</div><div class="u">${a.length} khoản</div></div></div>
    ${a.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Ngày</th><th class="l">Nội dung</th><th class="l">Dự án · cấu phần</th><th>Thu</th><th>Chi</th></tr></thead><tbody>${a.slice(0, 400).map((x) => actRow(x, true)).join('')}</tbody></table></div>${a.length > 400 ? '<p class="muted sm">Hiện 400 khoản mới nhất, lọc thêm để xem khoản cũ.</p>' : ''}` : '<div class="empty">Không có khoản nào khớp bộ lọc.</div>'}
    <p class="muted sm" style="margin:12px 0 0">Gồm sổ 06_DongTien (chính thức), Nhập nhanh chưa đối soát và phiếu đã trả chưa vào sổ. Gắn dự án, cấu phần chỉ ghi 2 ô Mã dự án, Danh mục của khoản đó, không sửa số tiền.</p></div>`;
}

/* ---------- Công nợ & quỹ ---------- */
function debtTable(rows, title, empty) {
  const open = rows.filter((x) => num(x['Còn theo sổ']) > 0), sum = open.reduce((t, x) => t + num(x['Còn theo sổ']), 0);
  return `<div class="box"><div class="sech"><h2>${title} <small>${open.length} khoản còn · ${vnd(sum)}</small></h2></div>
    ${rows.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Đối tác / người</th><th class="l">Nội dung</th><th>Số gốc</th><th>Còn theo sổ</th><th class="l">Tình trạng</th></tr></thead><tbody>
      ${rows.slice().sort((a, b) => num(b['Còn theo sổ']) - num(a['Còn theo sổ'])).map((x) => `<tr><td class="l"><b style="font-weight:600">${esc(x['Đối tác / người'])}</b><small>${esc(x['Mã khoản'])} · ${esc(x['Ngày ghi nhận'])}${x['Loại khoản'] ? ' · ' + esc(x['Loại khoản']) : ''}</small></td><td class="l">${esc(short(x['Nội dung'], 90))}</td><td class="money">${vnd(num(x['Số gốc']))}</td><td class="money ${num(x['Còn theo sổ']) > 0 ? 'neg' : 'pos'}">${num(x['Còn theo sổ']) > 0 ? vnd(num(x['Còn theo sổ'])) : 'Xong'}</td><td class="l"><span class="tag ${num(x['Còn theo sổ']) > 0 ? 'y' : 'g'}">${esc(x['Tình trạng nguồn'] || x['Kiểm tra'] || '—')}</span></td></tr>`).join('')}
    </tbody></table></div>` : `<div class="empty">${empty}</div>`}</div>`;
}
function vDebt() {
  const F = RAW.fin || {};
  return `<div class="box"><div class="sech"><h2>Tài khoản & quỹ</h2><a class="lnk" href="${FIN_URL}" target="_blank" rel="noopener">Mở 04_TaiKhoan ↗</a></div>
    ${ACC.length ? ACC.map((a) => `<div class="row"><div class="ic">${a.vcn ? '🏦' : '🤝'}</div><div class="t"><b>${esc(a.name)}</b><small>${esc([a.bank, a.holder, a.type].filter(Boolean).join(' · '))}${a.vcn ? '' : ' · không cộng vào tiền VCN'}</small></div><div style="text-align:right"><b class="money">${num(a.bal) ? vnd(num(a.bal)) : '<span class="muted sm">' + esc(a.bal || 'chưa có số dư') + '</span>'}</b><div><span class="tag ${/cần/i.test(a.st) ? 'y' : 'x'}">${esc(a.st || '—')}</span></div></div></div>`).join('') : '<div class="empty">Chưa đọc được tab 04_TaiKhoan.</div>'}</div>
    ${debtTable(F.tu || [], 'Tạm ứng · ai đang giữ tiền', 'Không có khoản tạm ứng.')}
    ${debtTable(F.ap || [], 'Phải trả', 'Không có khoản phải trả.')}
    ${debtTable(F.ar || [], 'Phải thu', 'Không có khoản phải thu.')}
    <p class="muted sm">Chỉ đọc. Số dư, công nợ, tạm ứng do Tài chính đối soát trong Financial OS.</p>`;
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
const projOptions = (sel, withNone) => `${withNone ? `<option value="">— Chi chung, không thuộc dự án —</option>` : ''}${Object.values(PROJ).sort((a, b) => (b.real - a.real) || (runningSt(b.status) - runningSt(a.status)) || String(b.id).localeCompare(a.id)).map((p) => `<option value="${esc(p.id)}" ${p.id === sel ? 'selected' : ''}>${esc(p.id + ' · ' + short(p.name, 46))}</option>`).join('')}`;
const catList = (k, id) => `<datalist id="${id}">${catsOf(k).filter((c) => c !== NOCAT).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>`;

/** Thêm / sửa một dòng dự toán (cấu phần). */
function planForm(proj, kind, cat, line) {
  const L = line || { proj, k: kind || 'Chi', cat: cat || '', text: '', v: 0, d: null, sure: 'Dự kiến', acc: '', need: '' };
  const accs = ACC.filter((a) => a.vcn);
  const el = modal(line ? 'Sửa dòng dự toán' : 'Lập dự toán · thêm cấu phần', `
    <label>Dự án<select name="proj">${projOptions(L.proj, false)}</select></label>
    <div class="two"><label>Thu hay chi<select name="kind"><option ${L.k === 'Chi' ? 'selected' : ''}>Chi</option><option ${L.k === 'Thu' ? 'selected' : ''}>Thu</option></select></label>
      <label>Cấu phần<input name="cat" list="catl" value="${esc(L.cat === NOCAT ? '' : L.cat)}" placeholder="Chọn hoặc gõ mới">${catList(L.k, 'catl')}</label></div>
    <label>Khoản này là gì<input name="text" value="${esc(L.text)}" placeholder="Ví dụ: Thuê 6 hoạt náo viên × 2 buổi"></label>
    <div class="two"><label>Số tiền dự toán (đồng)<input name="amount" inputmode="numeric" value="${L.v ? L.v.toLocaleString('vi-VN') : ''}" placeholder="3.600.000"></label>
      <label>Ngày dự kiến chi / thu<input type="date" name="date" value="${isoOf(L.d)}"></label></div>
    <div class="two"><label>Độ chắc chắn<select name="sure">${['Chắc chắn', 'Dự kiến', 'Kịch bản'].map((x) => `<option ${L.sure === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Tài khoản dự kiến<select name="acc"><option value="">— Chưa chọn —</option>${accs.map((a) => `<option value="${esc(a.id)}" ${L.acc === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div>
    <label>Cần chuẩn bị gì<textarea name="need" rows="2" placeholder="Ví dụ: chốt danh sách người, hợp đồng thuê, cọc trước 50%">${esc(L.need)}</textarea></label>
    <p class="muted sm" style="margin:0">Ghi vào Financial OS · tab KeHoach (dự toán, dùng cho Dự báo dòng tiền). Lưu trên web ngay, Sheets nhận ở đợt gửi tới.</p>`, async (el) => {
    const f = { proj: fv(el, 'proj'), kind: fv(el, 'kind'), cat: fv(el, 'cat'), text: fv(el, 'text'), amount: String(num(fv(el, 'amount'))), date: fv(el, 'date'), sure: fv(el, 'sure'), acc: fv(el, 'acc'), need: fv(el, 'need') };
    if (!f.cat) throw new Error('Chọn cấu phần');
    if (!line) { await api('plan', { op: 'add', f }); toast('Đã thêm vào dự toán'); }
    else {
      const old = { proj: L.proj, kind: L.k, cat: L.cat === NOCAT ? '' : L.cat, text: L.text, amount: String(L.v), date: isoOf(L.d), sure: L.sure, acc: L.acc, need: L.need };
      const ch = {}; Object.keys(f).forEach((k) => { if (f[k] !== old[k]) ch[k] = f[k]; });
      if (L.drop) ch.restore = 1;
      if (!Object.keys(ch).length) return;
      await api('plan', { op: 'edit', code: L.code, f: ch }); toast('Đã sửa dự toán');
    }
    await load(false, false);
  }, line ? 'Lưu' : 'Thêm vào dự toán');
  el.querySelector('[name="kind"]').onchange = (e) => { const dl = el.querySelector('#catl'); dl.outerHTML = catList(e.target.value, 'catl'); };
}

/** Gắn dự án, cấu phần cho một khoản thu chi. */
function tagForm(src, code) {
  const a = ACT.find((x) => x.src === src && x.code === code); if (!a) return;
  modal('Gắn dự án và cấu phần', `<div class="note"><b>${esc(a.text)}</b><br>${a.k} ${vnd(a.v)} · ${dmy(a.d)} · ${esc(a.code)}</div>
    <label>Dự án<select name="proj">${projOptions(a.ownProj, true)}</select></label>
    <label>Cấu phần (${a.k === 'Thu' ? 'thu' : 'chi'})<input name="cat" list="catt" value="${esc(a.cat)}" placeholder="Chọn hoặc gõ mới">${catList(a.k, 'catt')}</label>
    ${a.inh ? '<p class="muted sm" style="margin:0">Khoản này đang lấy dự án theo phiếu đề nghị chi. Lưu ở đây sẽ ghi hẳn vào sổ.</p>' : ''}
    <p class="muted sm" style="margin:0">Chỉ ghi 2 ô Mã dự án, Danh mục của khoản này trong ${src === 'ledger' ? 'sổ 06_DongTien' : 'Nhập nhanh'}.</p>`, async (el) => {
    const proj = fv(el, 'proj'), cat = fv(el, 'cat');
    const b = { src, code };
    if (proj !== (a.ownProj || '')) b.proj = proj;
    if (cat !== (a.cat || '')) b.cat = cat;
    if (Object.keys(b).length === 2) return;
    await api('tag', b); toast('Đã gắn · Financial OS nhận ở đợt gửi tới');
    await load(false, false);
  });
}

function reqForm(proj) {
  modal('Đề nghị chi / tạm ứng', `<div class="two"><label>Loại<select name="type"><option>Đề nghị chi</option><option>Tạm ứng</option></select></label><label>Số tiền (đồng)<input name="amount" inputmode="numeric" placeholder="1.500.000"></label></div>
    <label>Chi cho việc gì<textarea name="content" rows="3" placeholder="Nội dung, nhà cung cấp, số lượng"></textarea></label>
    <div class="two"><label>Dự án<select name="project">${projOptions(proj, true)}</select></label><label>Cần chi trước<input type="date" name="due"></label></div>
    <label>Mã booking / mua hàng (nếu có)<input name="ref"></label>
    <p class="muted sm" style="margin:0">Ghi vào Financial OS · YeuCauChi, trạng thái Chờ duyệt.</p>`, async (el) => {
    const due = fv(el, 'due'), d = due ? due.split('-').reverse().join('/') : '';
    await papi('request', { type: fv(el, 'type'), amount: fv(el, 'amount'), content: fv(el, 'content'), project: fv(el, 'project'), due: d, ref: fv(el, 'ref') });
    toast('Đã tạo phiếu, chờ duyệt'); await load(false, false);
  }, 'Gửi đề nghị');
}

async function decide(code, decision, btn) {
  const r = REQ.find((x) => x.code === code); if (!r) return;
  if (!confirm(`${decision === 'Đồng ý' ? 'Đồng ý chi' : 'Không duyệt'} ${vnd(r.v)}?\n${r.text}`)) return;
  btn.disabled = true;
  try { await papi('decide', { code, decision }); toast(decision === 'Đồng ý' ? 'Đã đồng ý chi' : 'Đã ghi không duyệt'); await load(false, false); } catch (err) { btn.disabled = false; toast(err.message, 1); }
}
function paidForm(code) {
  const r = REQ.find((x) => x.code === code); if (!r) return;
  modal('Báo đã trả', `<div class="note"><b>${esc(r.text)}</b><br>${vnd(r.v)} · ${esc(r.code)}</div><label>Trả bằng<select name="method"><option>Chuyển khoản</option><option>Tiền mặt</option><option>Chị chi hộ</option></select></label><p class="muted sm" style="margin:0">Tài chính ghi giao dịch vào sổ 06 khi đối soát.</p>`, async (el) => {
    await papi('paid', { code, method: fv(el, 'method') }); toast('Đã báo đã trả'); await load(false, false);
  }, 'Đã trả');
}
/** Chị duyệt / không duyệt đề xuất ngân sách (giống Phòng Chiến lược): việc → Hoàn thành / Đã hủy; duyệt thì cộng vào Ngân sách được duyệt. */
async function budDecide(id, ok, btn) {
  const t = TASKS.find((x) => x.id === id); if (!t) return;
  const amt = budAmt(t), p = PROJ[t.pj];
  if (!confirm((ok ? 'Duyệt ' : 'Không duyệt ') + t.title + (ok && p && amt ? `?\nNgân sách được duyệt của ${p.id} sẽ thành ${vnd(p.budget + amt)}.` : '?'))) return;
  btn.disabled = true;
  try {
    await papi('task', { row: t.row, code: t.id, status: ok ? 'Hoàn thành' : 'Đã hủy', report: (ok ? 'Chị duyệt ' : 'Chị không duyệt ') + new Date().toLocaleDateString('vi-VN') + ' · Phòng Tài chính' });
    if (ok && p && amt && p.real) await papi('projEdit', { row: p.row, code: p.id, budget: String(p.budget + amt) });
    toast(ok ? 'Đã duyệt ngân sách' : 'Đã ghi không duyệt'); await load(true, false);
  } catch (err) { btn.disabled = false; toast(err.message, 1); }
}

/* ---------- sự kiện ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-go],[data-open],a'); if (!t) return;
  const d = t.dataset;
  try {
    if (t.id === 'reloadBtn') { t.disabled = true; await load(true, false); return toast('Đã lấy số mới từ Financial OS'); }
    if (t.id === 'syncBtn') { t.disabled = true; t.textContent = 'Đang gửi…'; const j = await papi('obSync', {}); await load(false, false); return toast(j.result && j.result.err ? 'Gửi chưa xong: ' + j.result.err : 'Đã gửi về Sheets', j.result && j.result.err); }
    if (d.lp !== undefined && d.go) { UI.lp = d.lp; UI.lm = 'all'; location.hash = d.go; return; }
    if (d.go) { location.hash = d.go; return; }
    if (d.open) { UI.open[d.open] = !UI.open[d.open]; return render(); }
    if (d.m !== undefined) { UI.m = d.m === '0' ? 0 : UI.m + +d.m; return render(); }
    if (d.pjf) { UI.pjf = d.pjf; return render(); }
    if (d.rq) { UI.rq = d.rq; return render(); }
    if (d.lm) { UI.lm = d.lm; return render(); }
    if (d.plan !== undefined) { const [p, k, c] = d.plan.split('|'); return planForm(p || route().id || '', k || 'Chi', c || ''); }
    if (d.pedit) { const l = PLAN.find((x) => x.code === d.pedit); return l && planForm(l.proj, l.k, l.cat, l); }
    if (d.pdrop) {
      const l = PLAN.find((x) => x.code === d.pdrop); if (!l) return;
      return modal('Bỏ dòng dự toán', `<div class="note"><b>${esc(l.text)}</b><br>${l.k} ${vnd(l.v)} · ${esc(l.cat)}</div><label>Vì sao bỏ (không bắt buộc)<input name="why"></label><p class="muted sm" style="margin:0">Không xoá dòng trong Sheets: dòng được đánh dấu "Đã bỏ", Độ chắc chắn chuyển thành Kịch bản để không vào dự báo dòng tiền.</p>`, async (el) => { await api('plan', { op: 'drop', code: l.code, why: fv(el, 'why') }); toast('Đã bỏ khỏi dự toán'); await load(false, false); }, 'Bỏ dòng này');
    }
    if (d.tag) { const [src, code] = d.tag.split('|'); return tagForm(src, code); }
    if (d.newreq !== undefined) return reqForm(d.newreq);
    if (d.dec) { const [code, dec] = d.dec.split('|'); return decide(code, dec, t); }
    if (d.paid) return paidForm(d.paid);
    if (d.bud) { const [id, k] = d.bud.split('|'); return budDecide(id, k === 'ok', t); }
  } catch (err) { toast(err.message, 1); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'rqp') { UI.rqp = t.value; render(); }
  if (t.id === 'lk') { UI.lk = t.value; render(); }
  if (t.id === 'lp') { UI.lp = t.value; render(); }
});
let qTimer = 0;
document.addEventListener('input', (e) => {
  if (e.target.id !== 'lq') return;
  clearTimeout(qTimer); const v = e.target.value;
  qTimer = setTimeout(() => { UI.lq = v; render(); const x = $('#lq'); if (x) { x.focus(); x.setSelectionRange(v.length, v.length); } }, 250);
});
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); if (Date.now() - LOADED > 15000) load(false, true).catch(() => {}); });

async function load(refresh, quiet) {
  const j = await api('data', null, refresh ? '&refresh=1' : '');
  const sig = (x) => x.at + '|' + JSON.stringify(x.pend || []) + '|' + JSON.stringify(x.data).length;
  const same = quiet && RAW && sig({ at: AT, pend: [...PEND], data: RAW }) === sig(j);
  CSRF = j.csrf || CSRF; ME = { name: j.name, by: j.by, perms: j.perms || [], chi: !!j.chi }; RAW = j.data; AT = j.at; OB = j.outbox; PEND = new Set(j.pend || []); LOADED = Date.now();
  if (!same) render();
  if (j.stale) toast('Đang xem bản lưu cũ: ' + j.stale, 1);
  if (RAW.fin && RAW.fin.err) toast('Financial OS: ' + RAW.fin.err, 1);
  if (!RAW.fin) toast('Chưa có dữ liệu Financial OS: cần cập nhật Apps Script bản mới', 1);
}
(async () => {
  try { await load(); } catch (err) { $('#app').innerHTML = `<div class="box"><div class="empty">Không mở được Phòng Tài chính: ${esc(err.message)}</div><button class="btn" onclick="location.reload()">Tải lại</button></div>`; }
})();

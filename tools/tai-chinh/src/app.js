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
/* Phòng Tài chính · noibo. Đọc Financial OS (KeHoach, 06_DongTien, Nhập nhanh, YeuCauChi, công nợ) qua noibo.
 * Dự toán và gắn dự án lưu trên web trước (hàng chờ chung), Financial OS nhận theo đợt 10 phút.
 * Duyệt chi, báo đã trả, đề nghị chi, duyệt đề xuất ngân sách dùng lại thao tác của noibo (api.php). */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'taichinh-api.php';
const FIN_URL = 'https://docs.google.com/spreadsheets/d/1VHsNAKg87wtW_21ty-R6WDT-bZH8D1V3JhpTzQIFoL4/edit';
let CSRF = '', ME = { name: '', by: '', perms: [], chi: false }, RAW = null, PEND = new Set(), OB = null, AT = 0, LOADED = 0;
const UI = { m: 0, pjf: 'run', rq: 'all', rqp: '', lk: '', lp: '', lq: '', lm: 'month', open: {} };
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
/* 21/12: phiếu "Sửa phiếu" kiểu cũ (SUA_) không phải tiền ra: nằm ở mục Yêu cầu sửa, không ở danh sách đề nghị chi, tạm ứng */
/* 23/12 chị dặn: phiếu mã TU_ không phải tạm ứng, là vườn trả lại tiền nhân viên đã bỏ ra. Trên sổ vẫn ghi loại "Tạm ứng", web chỉ đổi cách gọi */
const typeN = (t) => t === 'Tạm ứng' ? 'Trả lại tiền đã chi' : t;
const isSua = (r) => /^SUA_/.test(r.code || r['Mã yêu cầu'] || '') || (r.type || r['Loại phiếu']) === 'Sửa phiếu';
/* Nội dung Duy chuyển từ sổ cũ có đuôi "| Ngày ghi sổ gốc: … | Hình thức: …": tên ngắn ở trên, đuôi để dòng nhỏ */
/** Chứng từ của phiếu: mỗi ảnh một link (ô Chứng từ có thể nhiều link, mỗi link một dòng); ảnh vừa thêm ghi "chờ gửi". */
const proofLinks = (p) => [...(String(p || '').match(/https?:\/\/\S+/g) || []).map((l, i, a) => `<a href="${esc(l)}" target="_blank" rel="noopener">${a.length > 1 ? 'Chứng từ ' + (i + 1) : 'Chứng từ'}</a>`), /chờ gửi/.test(p || '') ? 'ảnh mới chờ gửi lên Drive' : ''].filter(Boolean).join(' · ');
const cleanT = (t) => { const a = String(t || '').split(/\s*\|\s*/); return { t: a[0] || String(t || ''), more: a.slice(1).filter((x) => !/^Chứng từ:/.test(x)).join(' · ') }; };
/* 30/12 chị dặn: ghi chi, xin chi phải chọn tiền mặt hay chuyển khoản. Bảng YeuCauChi không có cột hình thức nên ghi ở đuôi Nội dung "| Hình thức: …"
   (cùng kiểu Duy đã ghi từ sổ cũ); ô sửa tách đuôi này ra thành mục chọn. */
const HOWS = ['Tiền mặt', 'Chuyển khoản'];
const splitHow = (t) => { let how = ''; const text = String(t || '').replace(/\s*\|\s*Hình thức:\s*([^|\n]*)/i, (m, h) => { how = h.trim(); return ''; }).trim(); return { text, how: HOWS.find((h) => h.toLowerCase() === how.toLowerCase()) || how }; };
/** Ghép lại nội dung; không đổi gì thì trả đúng nguyên văn cũ để khỏi thành một lần sửa. */
const joinHow = (text, how, old) => { const o = splitHow(old); text = String(text || '').trim(); return old && o.text === text && o.how === how ? String(old).trim() : text + (how ? ' | Hình thức: ' + how : ''); };
/* 23/12 chị dặn: tiền chị đưa, chuyển cho nhân viên để chi không phải tiền thu của vườn; để riêng, không cộng vào thu chi, lời lỗ */
const isMove = (o) => o['Thu / Chi'] === 'Thu' && /^\s*(chuyển nội bộ|(nhận )?(tiền )?chị (thương )?(đưa|chuyển|gửi))/i.test(o['Nội dung'] || '');
let MOVE = [];
let PROJ = {}, REQ = [], ACT = [], PLAN = [], TASKS = [], ACC = [];
const runningSt = (s) => !/hoàn thành|đã hủy|hủy|tạm dừng|đóng/i.test(s || '');
function build() {
  const F = RAW.fin || {};
  PROJ = {};
  (RAW.projects || []).forEach((p) => { const id = p['Project ID']; if (!id) return; PROJ[id] = { id, name: p['Tên dự án chiến lược'] || id, status: p['Trạng thái kế hoạch'] || '', owner: p['Người chủ trì'] || '', start: p['Bắt đầu dự kiến'], end: p['Kết thúc dự kiến'], budget: num(p['Ngân sách']), approve: p['Duyệt'] || '', sid: p['Mã chiến lược'] || '', row: p._row, real: /^\d{4}-C\d+$/.test(id) }; });
  REQ = (RAW.requests || []).map((r) => {
    const dec = r['Quyết định'] || '', pay = r['Thanh toán'] || '';
    const st = /từ chối|không|hủy|huỷ/i.test(dec) ? 'no' : dec === 'Đồng ý' ? (pay === 'Đã thanh toán' ? 'paid' : 'ok') : 'wait';
    const ct = cleanT(r['Nội dung']);
    return { code: r['Mã yêu cầu'], d: pdv(r['Ngày yêu cầu']), who: r['Người yêu cầu'], text: r['Nội dung'], title: ct.t, more: ct.more, v: num(r['Số tiền đề nghị']), due: pdv(r['Hạn chi']), ref: r['Mã booking / mua hàng'], proof: r['Chứng từ'],
      dec, decD: r['Ngày quyết định'], cf: r['Mã dòng tiền đã chi'], check: r['Kiểm tra'], proj: r['Mã dự án'] || '', type: r['Loại phiếu'] || 'Đề nghị chi', pay, payD: r['Ngày thanh toán'], st };
  }).filter((r) => r.code && r.dec !== 'Đã xoá' && !isSua(r));
  const cfProj = {}; REQ.forEach((r) => { if (r.cf && r.proj) cfProj[r.cf] = r.proj; });
  const ledgerCodes = new Set();
  ACT = []; MOVE = [];
  (F.ledger || []).forEach((o) => {
    const code = o['Mã dòng tiền']; ledgerCodes.add(code);
    if (/chuyển nội bộ/i.test(o['Loại nghiệp vụ'] || '')) return;
    const own = String(o['Mã dự án'] || '').trim();
    ACT.push({ src: 'ledger', code, d: pdv(o['Ngày']), text: o['Nội dung'], k: o['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi', v: num(o['Số tiền']), cat: o['Danh mục'] || '', proj: own || cfProj[code] || '', inh: !own && !!cfProj[code], ownProj: own, st: o['Trạng thái'] || '', who: o['Đối tác / người'] || '', acc: o['Mã tài khoản'] || '', bk: o['Mã booking'] || '', link: o['Link chứng từ'] || '', kind: o['Loại nghiệp vụ'] || '' });
  });
  (F.quick || []).forEach((o) => {
    const st = o['Trạng thái'] || '';
    if (/^loại/i.test(st) || /đã (ghi|chuyển|vào|đối soát)/i.test(st) || String(o['Mã dòng tiền 06'] || '').trim()) return;
    if (isMove(o)) { MOVE.push({ d: pdv(o['Ngày giao dịch']), text: o['Nội dung'], v: num(o['Số tiền']), who: o['Người nhập'] || '', code: o['Mã nhập'] }); return; }
    ACT.push({ src: 'quick', pending: true, code: o['Mã nhập'], d: pdv(o['Ngày giao dịch']) || pdv(o['Thời điểm nhập']), text: o['Nội dung'], k: o['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi', v: num(o['Số tiền']), cat: o['Danh mục'] || '', proj: o['Mã dự án'] || '', ownProj: o['Mã dự án'] || '', st: st || 'Chờ đối soát', who: o['Người nhập'] || '', acc: o['Hình thức / tài khoản'] || '',
      noPf: !(/^NN-\d{6}-99\d{4}$/.test(o['Mã nhập'] || '') && /Doanh thu quầy ngày/.test(o['Nội dung'] || '')) && !/https?:\/\/|chờ gửi/.test(String(o['Chứng từ'] || '') + ' ' + String(o['Nội dung'] || '')) });
  });
  // Phiếu đã trả nhưng sổ chưa có giao dịch: vẫn tính là đã chi (chờ vào sổ), để dự án không thiếu
  REQ.filter((r) => r.st === 'paid' && !(r.cf && ledgerCodes.has(r.cf))).forEach((r) => ACT.push({ src: 'req', pending: true, code: r.code, d: pdv(r.payD) || r.d, text: r.text, k: 'Chi', v: r.v, cat: '', proj: r.proj, st: 'Đã trả · chờ vào sổ', who: r.who }));
  PLAN = (F.plan || []).map((o) => ({ code: o['Mã kế hoạch'], d: pdv(o['Ngày dự kiến']), k: o['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi', cat: o['Danh mục'] || NOCAT, text: o['Nội dung'], v: num(o['Ngân sách / dự kiến']), acc: o['Tài khoản'] || '', proj: o['Mã booking / dự án'] || '', sure: o['Độ chắc chắn'] || 'Dự kiến', cf: o['Mã thực chi/thu'] || '', need: o['Cần chuẩn bị'] || '', drop: o['Tình trạng web'] === 'Đã bỏ', check: o['Kiểm tra dự báo (tự)'] || '' })).filter((p) => p.code);
  TASKS = (RAW.tasks || []).filter((t) => /^Đề xuất ngân sách/i.test(t['Công việc'] || '')).map((t) => ({ id: t['Mã'], row: t._row, title: t['Công việc'], out: t['Kết quả cần đạt'] || '', st: t['Trạng thái'] || '', pj: t['Mã dự án'] || '', due: pdv(t['Hạn']), who: t['Người làm'] || '' }));
  ACC = (F.acc || []).map((a) => ({ id: a['Mã tài khoản'], name: a['Tên sử dụng'], bank: a['Ngân hàng'], no: a['Số tài khoản'] || '', web: !!a._web, holder: a['Người đứng tên / giữ'], st: a['Trạng thái'], bal: a['Số dư theo sổ'], vcn: String(a['Tiền thuộc VCN?']).toUpperCase() === 'TRUE', type: a['Loại tài khoản'],
    purpose: a['Mục đích'] || '', open: snum(a['Số dư đầu kỳ']), openD: pdv(a['Ngày đầu kỳ']), check: snum(a['Số dư đối chiếu']), checkD: pdv(a['Ngày đối chiếu']) }));
  // Mã có số liệu nhưng không phải dự án chiến lược (mã booking, mã cũ): vẫn hiện để không mất tiền
  PLAN.concat(ACT, REQ).forEach((x) => { if (x.proj && !PROJ[x.proj]) PROJ[x.proj] = { id: x.proj, name: x.proj, status: '', budget: 0, real: false, other: true }; });
  buildMoney();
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
  budPlan(o);
  o.has = pl.length + ac.length + rq.length > 0;
  o.over = Object.entries(o.cats.Chi).filter(([k, c]) => c.plan && c.act > c.plan).map(([k, c]) => [k, c.act - c.plan]);
  return o;
}

/* ---------- kỳ (tháng) ---------- */
function month(off) { const a = new Date(TODAY.getFullYear(), TODAY.getMonth() + off, 1); const b = new Date(a.getFullYear(), a.getMonth() + 1, 0); return { a, b, label: `Tháng ${a.getMonth() + 1}/${a.getFullYear()}` }; }
const inR = (d, r) => d && d >= r.a && d <= r.b;

/* ---------- khung trang ---------- */
/* 21/12 chị thấy 10 tab "cực rối": gom còn 5 tab theo việc hằng ngày (kiểu sổ quỹ KiotViet, MISA). Tab nhiều phần có hàng nút nhỏ bên dưới.
   Địa chỉ cũ (#quy, #congno, #duyet, #kiot, #thue…) vẫn mở đúng phần. */
const TABS = [['cho', 'Việc cần xử lý', ['cho']], ['tien', 'Tiền', ['tien', 'quy', 'congno']], ['so', 'Sổ thu chi', ['so', 'duyet']], ['duan', 'Dự án', ['duan']], ['loilo', 'Báo cáo', ['loilo', 'kiot', 'thue']]];
const SUBN = { tien: 'Tiền đang có, dòng tiền', quy: 'Tài khoản, quỹ', congno: 'Công nợ', so: 'Sổ thu chi', duyet: 'Phiếu đề nghị chi', loilo: 'Lời lỗ', kiot: 'Bán hàng, quầy', thue: 'Thuế' };
const VIEWS = TABS.flatMap((t) => t[2]);
const tabOf = (v) => TABS.find((t) => t[2].includes(v)) || TABS[0];
const route = () => { let [v, id] = (location.hash.slice(1) || 'cho').split('/'); if (v === 'phieu') v = 'so'; return { v: VIEWS.includes(v) ? v : 'cho', id: id ? decodeURIComponent(id) : '' }; };
function shell() {
  const r = route(), waitN = REQ.filter((x) => x.st === 'wait').length + TASKS.filter(budWait).length, quickN = quickCount();
  const n = OB ? OB.pending || 0 : 0, failed = OB && OB.failed ? OB.failed.length : 0;
  const st = `<div class="stbar">${n ? `<span class="doty"></span> ${n} thay đổi trên web chờ gửi Sheets${OB.last && OB.last.at ? ' · đợt trước ' + new Date(OB.last.at * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}${ME.chi ? ' · <button class="lnk" id="syncBtn">Gửi ngay</button>' : ''}` : '<span class="dotg"></span> Đã khớp với Financial OS'}${failed ? ` · <b class="red">${failed} dòng chưa gửi được (xem ở Quản trị)</b>` : ''} · số liệu lúc ${AT ? new Date(AT * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'} · <button class="lnk" id="reloadBtn">Lấy số mới</button></div>`;
  const tb = tabOf(r.v);
  const sub = tb[2].length > 1 ? `<div class="seg2 subtabs">${tb[2].map((k) => `<a href="#${k}" class="${r.v === k ? 'on' : ''}">${SUBN[k]}${k === 'duyet' && waitN ? `<span class="c">${waitN}</span>` : ''}</a>`).join('')}</div>` : '';
  return `<div class="top vp-band"><div class="logo vp-name"><svg viewBox="0 0 24 24">${ICON}</svg></div><div class="vp-name"><h1>Phòng Tài chính</h1><small>Việc tiền hằng ngày của vườn</small></div>
    <div class="r vp-keep"><button class="btn sun sm" data-vpick="1">＋ Ghi thu / chi</button>${can('denghi') ? '<button class="btn sm" data-newreq="" style="background:rgba(255,255,255,.15)">＋ Đề nghị chi</button>' : ''}</div></div>
    <nav class="tabs vp-tabs">${TABS.map(([k, l]) => `<a href="#${k}" class="${tb[0] === k ? 'on' : ''}">${l}${k === 'cho' && quickN ? `<span class="n">${quickN}</span>` : ''}</a>`).join('')}</nav>
    ${st.replace('</div>', ` · <a class="lnk" href="${FIN_URL}" target="_blank" rel="noopener">Mở Financial OS ↗</a></div>`)}${sub}<div id="view">${view(r)}</div>`;
}
function view(r) {
  if (r.v === 'duan') return r.id ? vProj(r.id) : vProjs();
  if (r.v === 'duyet') return vReqs();
  if (r.v === 'so') return vLedger();
  if (r.v === 'congno') return vDebts();
  if (r.v === 'kiot') return vKiot();
  if (r.v === 'quy') return vFunds();
  if (r.v === 'thue') return vTax();
  if (r.v === 'loilo') return vPnl();
  if (r.v === 'cho') return vQuick();
  return vMoney();
}
function keepBulk() { const pj = ($('#bkProj') || {}).value || '', cat = ($('#bkCat') || {}).value || '', y = window.scrollY; render(); if ($('#bkProj')) { $('#bkProj').value = pj; $('#bkCat').value = cat; } window.scrollTo(0, y); }
function render() { SUG = null; build(); $('#app').innerHTML = shell(); const on = $('.tabs a.on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; }

/* ---------- mảnh giao diện ---------- */
function meter(act, commit, plan) {
  const max = Math.max(plan, act + commit, 1), over = plan && act + commit > plan;
  return `<div class="meter ${over ? 'r' : ''}"><i style="width:${Math.min(100, pct(act, max))}%"></i>${commit ? `<i class="c" style="left:${pct(act, max)}%;width:${Math.min(100 - pct(act, max), pct(commit, max))}%"></i>` : ''}${plan ? `<span class="mk" style="left:calc(${Math.min(100, pct(plan, max))}% - 1px)" title="Dự toán ${vnd(plan)}"></span>` : ''}</div>`;
}
const profitCls = (n) => n > 0 ? 'pos' : n < 0 ? 'neg' : '';
/* Chờ chi (chị dặn 20/12): phiếu chờ duyệt vượt mức quản lý được chi (hạn mức cao nhất ở Trao quyền), chờ chị duyệt */
const reqOver = (r) => r.st === 'wait' && (r.dec === 'Chờ chi' || (ME.lim != null && r.v > ME.lim));
const canEditReq = () => ME.chi || (ME.perms || []).includes('taichinh');
/* Yêu cầu sửa, xoá thu chi (21/12): chỉ chị sửa/xoá là đổi ngay, người khác sửa thì thành yêu cầu chờ chị (data/sua_thuchi.json) */
const sxWait = () => (RAW.sx || []).filter((x) => x.st === 'wait');
const sxTag = (code) => { const x = sxWait().find((o) => o.code === code); return x ? `<span class="tag r">⏳ ${x.op === 'delete' ? 'xin xoá' : 'xin sửa'} · chờ chị</span>` : ''; };
const sxDone = (j, code) => toast(j && j.result && j.result.proposed ? 'Đã gửi chị duyệt. Chị đồng ý thì ' + code + ' mới đổi.' : 'Đã lưu ' + code);
const rqKey = (r) => (reqOver(r) ? 'over' : r.st);
const reqTag = (r) => reqOver(r) ? '<span class="tag r">Chờ chi · vượt mức quản lý, chờ chị</span>' : ({ wait: '<span class="tag y">Chờ duyệt</span>', ok: '<span class="tag b">Đã duyệt · chờ trả</span>', paid: '<span class="tag g">Đã trả</span>', no: '<span class="tag r">Không duyệt</span>' }[r.st]);
const projLink = (id) => id ? `<a href="#duan/${encodeURIComponent(id)}">${esc(short(projName(id), 40))}</a>` : '<span class="muted">Chung</span>';
function reqCard(r) {
  const pf = proofLinks(r.proof);
  let acts = '';
  if (r.st === 'wait' && can('duyetchi')) acts = `<div class="acts"><button class="btn sm" data-dec="${esc(r.code)}|Đồng ý">Đồng ý chi</button><button class="btn gh sm" data-dec="${esc(r.code)}|Từ chối">Không duyệt</button></div>`;
  if (r.st === 'ok' && can('thanhtoan')) acts = `<div class="acts"><button class="btn sm" data-paid="${esc(r.code)}">Báo đã trả</button></div>`;
  if (canEditReq()) acts = acts ? acts.replace(/<\/div>$/, `<button class="btn gh sm" data-reqed="${esc(r.code)}">✏️ Sửa</button></div>`) : `<div class="acts"><button class="btn gh sm" data-reqed="${esc(r.code)}">✏️ Sửa</button></div>`;
  return `<div class="req ${r.st}" ${canEditReq() ? `data-reqed="${esc(r.code)}" style="cursor:pointer" title="Bấm xem chi tiết, sửa"` : ''}><div><b>${esc(r.title)}</b> ${pendTag(r.code)} ${sxTag(r.code)}<div class="meta">${esc(typeN(r.type))} · ${esc(r.who || '')} · ${dmy(r.d)}${r.due ? ' · cần trước ' + dm(r.due) : ''} · ${projLink(r.proj)}${r.ref ? ' · ' + esc(r.ref) : ''}${r.more ? ' · ' + esc(r.more) : ''}</div>
      <div class="meta">${reqTag(r)}${r.decD ? ' ' + esc(r.decD) : ''}${r.payD ? ' · trả ' + esc(r.payD) : ''}${r.cf ? ' · ' + esc(r.cf) : ''}${pf ? ' · ' + pf : r.proof ? ' · ' + esc(r.proof) : ''}</div></div>
    <div class="amt">${vnd(r.v)}</div>${acts}</div>`;
}
function actRow(a, showProj) {
  const tag = `<button class="tagbtn ${(showProj ? a.proj || a.cat : a.cat) ? 'set' : ''}" ${a.src === 'req' ? 'disabled title="Phiếu đề nghị: gắn dự án trên phiếu"' : `data-tag="${a.src}|${esc(a.code)}"`}>${(showProj ? a.proj || a.cat : a.cat) ? esc([showProj ? short(projName(a.proj), 26) : '', a.cat].filter(Boolean).join(' · ')) : showProj ? '＋ Gắn dự án' : '＋ Cấu phần'}</button>`;
  return `<tr${a.noPf ? ' style="background:#fdecea" title="Thiếu ảnh chứng từ"' : ''}><td class="l">${dmy(a.d)}</td><td class="l"><b style="font-weight:600">${esc(short(a.text, 90))}</b>${a.noPf ? ' <span class="tag r">Thiếu chứng từ</span>' : ''} ${pendTag(a.code)}<small>${esc(a.code)}${a.who ? ' · ' + esc(a.who) : ''}${a.pending ? ' · ' + esc(a.st) : ''}${a.inh ? ' · dự án lấy theo phiếu đề nghị' : ''}</small></td>
    <td class="l">${tag}</td><td class="money pos">${a.k === 'Thu' ? vnd(a.v) : ''}</td><td class="money">${a.k === 'Chi' ? vnd(a.v) : ''}</td></tr>`;
}

/* ---------- Tổng quan ---------- */
/* ---------- Dự án ---------- */
function vProjs() {
  const all = Object.values(PROJ).map((p) => [p, projSum(p.id)]);
  const f = UI.pjf;
  const list = all.filter(([p, s]) => f === 'all' ? true : f === 'data' ? s.has : (p.real && runningSt(p.status)) || s.has)
    .sort((a, b) => (b[1].has - a[1].has) || String(b[0].id).localeCompare(a[0].id));
  const tot = all.map((x) => x[1]).reduce((t, s) => ({ pc: t.pc + s.planChi, ac: t.ac + s.actChi, pt: t.pt + s.planThu, at: t.at + s.actThu }), { pc: 0, ac: 0, pt: 0, at: 0 });
  const gen = projSum('');
  return `<div class="box"><div class="sech"><h2>Chi phí dự án <small>${list.length} · bấm dự án để xổ xuống</small></h2><div class="r" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sun sm" data-plan="">＋ Lập dự toán</button><div class="seg2">${[['run', 'Đang chạy'], ['data', 'Có số liệu'], ['all', 'Tất cả']].map(([k, l]) => `<button data-pjf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div></div></div>
    <div class="g4" style="margin-bottom:14px">
      <div class="kc"><div class="n">Dự toán chi các dự án</div><div class="v money">${money(tot.pc)}</div></div>
      <div class="kc"><div class="n">Đã chi cho dự án</div><div class="v r money">${money(tot.ac)}</div><div class="u">${pct(tot.ac, tot.pc)}% dự toán</div></div>
      <div class="kc"><div class="n">Dự toán thu</div><div class="v g money">${money(tot.pt)}</div><div class="u">Đã thu ${money(tot.at)}</div></div>
      <div class="kc"><div class="n">Lời dự kiến các dự án</div><div class="v money ${profitCls(tot.pt - tot.pc)}">${money(tot.pt - tot.pc)}</div><div class="u">Thực tế ${money(tot.at - tot.ac)}</div></div>
    </div>
    ${list.length ? list.map(([p, s]) => `<div class="pj click ${UI.pjo === p.id ? 'on' : ''}" data-pjo="${esc(p.id)}">
      <div class="nm"><b>${esc(p.name)}</b><small>${esc(p.id)}${p.status ? ' · ' + esc(p.status) : ''}${p.owner ? ' · ' + esc(p.owner) : ''}${p.other ? ' · mã ngoài Strategy OS' : ''}</small></div>
      <div class="c2">Chi ${s.planChi ? pct(s.forecast, s.planChi) + '% dự toán' : ''}<b class="money">${money(s.actChi)} <span class="muted" style="font-weight:500">/ ${money(s.planChi)}</span></b>${meter(s.actChi, s.commit, s.planChi)}</div>
      <div class="c2">Thu<b class="money">${money(s.actThu)} <span class="muted" style="font-weight:500">/ ${money(s.planThu)}</span></b>${meter(s.actThu, 0, s.planThu).replace('meter r', 'meter')}</div>
      <div class="pf"><small class="muted">Lời dự kiến → thực tế</small><b class="money ${profitCls(s.planThu || s.planChi ? s.profitPlan : 0)}">${s.planThu || s.planChi ? money(s.profitPlan) : '—'}</b><small class="money ${profitCls(s.profitAct)}">${s.actThu || s.actChi ? money(s.profitAct) : 'chưa có thực tế'}</small></div></div>${UI.pjo === p.id ? projDrop(p, s) : ''}`).join('') : '<div class="empty">Không có dự án ở mục này.</div>'}
    ${gen.ac.length ? `<a class="pj" href="#so" style="background:#faf6ef"><div class="nm"><b>Chi chung, chưa gắn dự án</b><small>${gen.ac.length} khoản · gắn dự án ở Sổ thu chi</small></div><div class="c2">Chi<b class="money">${money(gen.actChi)}</b></div><div class="c2">Thu<b class="money">${money(gen.actThu)}</b></div><div class="pf"></div></a>` : ''}
    <p class="muted sm" style="margin:12px 0 0">Dự toán ghi ở Financial OS · tab KeHoach (cột Mã booking / dự án). Thực tế lấy từ sổ 06_DongTien và Nhập nhanh theo cột Mã dự án. Lời = thu trừ chi của dự án.</p></div>`;
}

/** Dự án xổ xuống: nút lập dự toán, phiếu thu, phiếu chi, đề nghị chi; khoản thu, khoản chi, phiếu đề nghị của dự án. */
function projDrop(p, s) {
  const row = (a) => { const v = voOf(a); return `<div class="row"><div class="t"><b>${esc(short(a.text, 70))}</b><small>${dmy(a.d)} · ${v ? esc(v.no) : esc(a.code)}${a.cat ? ' · ' + esc(a.cat) : ''}${a.pending ? ' · ' + esc(a.st) : ''}</small></div><b class="money ${a.k === 'Thu' ? 'pos' : ''}">${vnd(a.v)}</b>${a.src !== 'req' ? `<button class="lnk" data-vprint="${a.src}|${esc(a.code)}">${v ? 'In' : 'Lập phiếu'}</button>` : ''}</div>`; };
  const th = s.ac.filter((a) => a.k === 'Thu').sort((a, b) => (b.d || 0) - (a.d || 0)), ch = s.ac.filter((a) => a.k === 'Chi').sort((a, b) => (b.d || 0) - (a.d || 0));
  const col = (t, a, sum, empty) => `<div><div class="sech" style="margin:6px 0 0"><h2 style="font-size:15px">${t} <small>${a.length} · ${vnd(sum)}</small></h2></div>${a.length ? a.slice(0, 12).map(row).join('') + (a.length > 12 ? `<p class="muted sm">+ ${a.length - 12} khoản, mở chi tiết để xem hết</p>` : '') : `<div class="empty">${empty}</div>`}</div>`;
  return `<div class="accb" style="border:1px solid var(--brand);border-top:0;border-radius:0 0 16px 16px;margin:-6px 0 10px">
    <div class="acts" style="margin:12px 0 4px"><button class="btn sm" data-plan="${esc(p.id)}|Chi">＋ Dự toán chi</button><button class="btn gh sm" data-plan="${esc(p.id)}|Thu">＋ Dự toán thu</button>
      <button class="btn gh sm" data-vnewp="PT|${esc(p.id)}">＋ Phiếu thu</button><button class="btn gh sm" data-vnewp="PC|${esc(p.id)}">＋ Phiếu chi</button>${can('denghi') ? `<button class="btn gh sm" data-newreq="${esc(p.id)}">＋ Đề nghị chi</button>` : ''}
      <button class="btn gh sm" data-go="#so" data-lp="none">Gắn khoản vào dự án</button><a class="btn gh sm" href="#duan/${encodeURIComponent(p.id)}">Mở chi tiết, so dự toán ›</a></div>
    <div class="g2" style="gap:18px">${col('Khoản thu', th, s.actThu, 'Chưa có khoản thu gắn dự án này.')}${col('Khoản chi', ch, s.actChi, 'Chưa có khoản chi gắn dự án này.')}</div>
    <div class="sech" style="margin:12px 0 0"><h2 style="font-size:15px">Phiếu đề nghị chi <small>${s.rq.length} · chờ duyệt ${vnd(s.wait)} · đã duyệt chờ trả ${vnd(s.commit)}</small></h2></div>
    ${s.rq.length ? s.rq.slice().sort((a, b) => ({ wait: 0, ok: 1, paid: 2, no: 3 }[a.st] - { wait: 0, ok: 1, paid: 2, no: 3 }[b.st])).slice(0, 8).map(reqCard).join('') : '<div class="empty">Chưa có phiếu đề nghị chi.</div>'}</div>`;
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
  if (s.fromBud) warns.push(['y', `Dự án chưa chia cấu phần: dự toán chi đang lấy bằng ngân sách chị đã duyệt <b>${vnd(p.budget)}</b>. Bấm "＋ Cấu phần chi" để chia nhỏ khi cần.`]);
  else if (p.budget && s.planChi > p.budget) warns.push(['r', `Dự toán chi <b>${vnd(s.planChi)}</b> vượt ngân sách chị đã duyệt trong Strategy OS <b>${vnd(p.budget)}</b> (thêm ${vnd(s.planChi - p.budget)}).`]);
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
    <div class="kc"><div class="n">Dự toán chi${s.fromBud ? " · theo ngân sách" : ""}</div><div class="v money">${money(s.planChi)}</div><div class="sub2"><span>Ngân sách duyệt</span><b>${vnd(p.budget)}</b></div></div>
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
  const cnt = (k) => base.filter((r) => k === 'all' || rqKey(r) === k).length;
  const list = base.filter((r) => f === 'all' || rqKey(r) === f).sort((a, b) => f === 'wait' || f === 'over' ? (a.due || a.d || 0) - (b.due || b.d || 0) : (b.d || 0) - (a.d || 0));
  const budW = TASKS.filter(budWait);
  const projOpts = [...new Set(REQ.map((r) => r.proj).filter(Boolean))];
  return `${budW.length ? `<div class="box"><div class="sech"><h2>Đề xuất ngân sách dự án <small>${budW.length} chờ duyệt</small></h2></div>
    ${budW.map((t) => { const p = PROJ[t.pj]; return `<div class="req wait"><div><b>${esc(t.title)}</b><div class="meta">${projLink(t.pj)}${p && p.budget ? ' · đang duyệt ' + vnd(p.budget) : ''}${t.due ? ' · cần trước ' + dm(t.due) : ''}</div><div class="meta">${esc(t.out)}</div></div><div class="amt">${vnd(budAmt(t))}</div>${ME.chi ? `<div class="acts"><button class="btn sm" data-bud="${esc(t.id)}|ok">Duyệt ngân sách</button><button class="btn gh sm" data-bud="${esc(t.id)}|no">Không duyệt</button></div>` : ''}</div>`; }).join('')}</div>` : ''}
  <div class="box"><div class="sech"><h2>Phiếu đề nghị chi</h2>${can('denghi') ? '<button class="btn sm" data-newreq="">＋ Đề nghị chi</button>' : ''}</div>
    <div class="filters"><div class="seg2">${[['all', 'Tất cả'], ['wait', 'Chờ duyệt'], ['over', 'Chờ chi'], ['ok', 'Đã duyệt · chờ trả'], ['paid', 'Đã trả'], ['no', 'Không duyệt']].map(([k, l]) => `<button data-rq="${k}" class="${f === k ? 'on' : ''}">${l}<span class="c">${cnt(k)}</span></button>`).join('')}</div>
      <select id="rqp"><option value="">Mọi dự án</option><option value="none" ${pf === 'none' ? 'selected' : ''}>Chưa gắn dự án</option>${projOpts.map((x) => `<option value="${esc(x)}" ${pf === x ? 'selected' : ''}>${esc(short(projName(x), 40))}</option>`).join('')}</select></div>
    ${f === 'over' ? `<p class="muted sm" style="margin:0 0 10px">${ME.lim != null ? 'Chờ chi: phiếu lớn hơn <b>' + vnd(ME.lim) + '</b>, mức cao nhất quản lý được tự duyệt chi. Các khoản này chờ chị duyệt.' : 'Chưa đặt hạn mức chi cho quản lý nào nên chưa có khoản Chờ chi. Chị đặt ở Phòng Nhân sự › Trao quyền.'}</p>` : ''}
    ${list.length ? `<p class="muted sm" style="margin:0 0 10px">${list.length} phiếu · ${vnd(list.reduce((t, r) => t + r.v, 0))}</p>` + list.map(reqCard).join('') : '<div class="empty">Không có phiếu ở mục này.</div>'}
    <p class="muted sm" style="margin:12px 0 0">Phiếu ghi ở Financial OS · YeuCauChi. Đồng ý, không duyệt, báo đã trả lưu trên web ngay, Sheets nhận ở đợt gửi tới. Sổ 06 chỉ ghi khi tiền đã chuyển thật.</p></div>`;
}

/* ---------- Sổ thu chi ---------- */
let LEDGER_ROWS = [];
function vLedger() {
  const m = month(UI.m);
  let a = ACT.slice();
  if (UI.lm === 'month') a = a.filter((x) => inR(x.d, m));
  if (UI.lm === 'day') { const dd = UI.ld || isoOf(TODAY); a = a.filter((x) => isoOf(x.d) === dd); }
  if (UI.vk) a = a.filter((x) => (UI.vk === 'has') === !!voOf(x));
  if (UI.lk) a = a.filter((x) => x.k === UI.lk);
  if (UI.lp === 'none') a = a.filter((x) => !x.proj); else if (UI.lp) a = a.filter((x) => x.proj === UI.lp);
  if (UI.lq) { const q = fold(UI.lq); a = a.filter((x) => fold([x.text, x.code, x.who, x.cat, x.proj, (voOf(x) || {}).no].join(' ')).includes(q)); }
  a.sort((x, y) => (y.d || 0) - (x.d || 0));
  LEDGER_ROWS = a.filter((x) => x.src !== 'req').slice(0, 400);
  const thu = a.filter((x) => x.k === 'Thu').reduce((t, x) => t + x.v, 0), chi = a.filter((x) => x.k === 'Chi').reduce((t, x) => t + x.v, 0);
  const pids = [...new Set(ACT.map((x) => x.proj).filter(Boolean))];
  return `<div class="box"><div class="sech"><h2>Thu chi <small>thu ${money(thu)} · chi ${money(chi)} · ${a.length} khoản</small></h2><div class="per"><button class="btn sm" data-vpick="1">＋ Lập phiếu</button>${UI.lm === 'month' ? `<div class="nav"><button data-m="-1" aria-label="Tháng trước">‹</button><b>${m.label}</b><button data-m="1" aria-label="Tháng sau">›</button></div>` : ''}${UI.lm === 'day' ? `<div class="nav"><button data-ldd="-1" aria-label="Ngày trước">‹</button><input type="date" id="ld" value="${UI.ld || isoOf(TODAY)}"><button data-ldd="1" aria-label="Ngày sau">›</button></div>` : ''}<div class="seg2"><button data-lm="day" class="${UI.lm === 'day' ? 'on' : ''}">Theo ngày</button><button data-lm="month" class="${UI.lm === 'month' ? 'on' : ''}">Theo tháng</button><button data-lm="all" class="${UI.lm === 'all' ? 'on' : ''}">Tất cả</button></div></div></div>
    <div class="filters"><select id="lk"><option value="">Thu và chi</option><option ${UI.lk === 'Thu' ? 'selected' : ''}>Thu</option><option ${UI.lk === 'Chi' ? 'selected' : ''}>Chi</option></select>
      <select id="lp"><option value="">Mọi dự án</option><option value="none" ${UI.lp === 'none' ? 'selected' : ''}>Chưa gắn dự án</option>${pids.map((x) => `<option value="${esc(x)}" ${UI.lp === x ? 'selected' : ''}>${esc(short(projName(x), 40))}</option>`).join('')}</select>
      <select id="vk"><option value="">Có phiếu và chưa</option><option value="miss" ${UI.vk === 'miss' ? 'selected' : ''}>Chưa lập phiếu</option><option value="has" ${UI.vk === 'has' ? 'selected' : ''}>Đã lập phiếu</option></select>
      <input id="lq" type="search" placeholder="Tìm nội dung, mã, số phiếu, người…" value="${esc(UI.lq)}">
      <button class="btn ${UI.bulk ? 'sun' : 'gh'} sm" data-bulk="1">${UI.bulk ? '✓ Đang gắn hàng loạt' : '☑ Gắn hàng loạt'}</button></div>
    ${UI.bulk ? bulkBar(a.filter((x) => x.src !== 'req').slice(0, 400)) : ''}
    ${a.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Ngày</th><th class="l">Nội dung</th><th class="l">Dự án · cấu phần</th><th>Thu</th><th>Chi</th>${UI.bulk ? '' : '<th></th>'}</tr></thead><tbody>${a.slice(0, 400).map((x) => UI.bulk ? bulkRow(x) : ledRow(x)).join('')}</tbody></table></div>${a.length > 400 ? '<p class="muted sm">Hiện 400 khoản mới nhất, lọc thêm để xem khoản cũ.</p>' : ''}` : '<div class="empty">Không có khoản nào khớp bộ lọc.</div>'}
    <p class="muted sm" style="margin:10px 0 0">Gồm sổ 06_DongTien, Nhập nhanh chờ đối soát và phiếu đã trả chưa vào sổ. Bấm 🖨 cuối dòng để lập hoặc in lại phiếu cho khoản đã có.</p></div>`;
}

/** Dòng sổ có số phiếu đầu dòng và nút Lập phiếu / In lại cuối dòng. */
function ledRow(a) {
  const v = voOf(a), r = actRow(a, true);
  const btn = `<td style="white-space:nowrap">${a.src === 'req' ? '' : `<button class="btn gh sm" title="${v ? 'In phiếu' : 'Lập phiếu'}" data-vprint="${a.src}|${esc(a.code)}">${v ? '🖨' : '＋ Phiếu'}</button>`}${a.src === 'quick' ? ` <button class="btn gh sm" title="${ME.chi ? 'Sửa, xoá' : 'Xin chị sửa, xoá'}" data-qed="${esc(a.code)}">✏️</button>` : ''}</td>`;
  return r.replace('<small>', `<small>${v ? '<b>' + esc(v.no) + '</b> · ' : ''}`).replace('</b>', '</b> ' + sxTag(a.code)).replace(/<\/tr>$/, btn + '</tr>');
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
  modal('Đề nghị chi', `<div class="two"><label>Loại<select name="type"><option>Đề nghị chi</option><option value="Tạm ứng">Trả lại tiền đã chi (nhân viên đã bỏ tiền túi)</option><option value="Chờ chi">Chờ chi (vượt mức quản lý, chị duyệt)</option></select></label><label>Số tiền (đồng)<input name="amount" inputmode="numeric" placeholder="1.500.000"></label></div>
    <label>Chi cho việc gì<textarea name="content" rows="3" placeholder="Nội dung, nhà cung cấp, số lượng"></textarea></label>
    <label>Hình thức<select name="how"><option value="">— Chọn tiền mặt hay chuyển khoản —</option>${HOWS.map((h) => `<option>${h}</option>`).join('')}</select></label>
    <div class="two"><label>Dự án<select name="project">${projOptions(proj, true)}</select></label><label>Cần chi trước<input type="date" name="due"></label></div>
    <label>Mã booking / mua hàng (nếu có)<input name="ref"></label>
    <p class="muted sm" style="margin:0">Ghi vào Financial OS · YeuCauChi, trạng thái Chờ duyệt.</p>`, async (el) => {
    if (!fv(el, 'how')) throw new Error('Chọn tiền mặt hay chuyển khoản');
    const due = fv(el, 'due'), d = due ? due.split('-').reverse().join('/') : '';
    await papi('request', { type: fv(el, 'type'), amount: fv(el, 'amount'), content: joinHow(fv(el, 'content'), fv(el, 'how')), project: fv(el, 'project'), due: d, ref: fv(el, 'ref') });
    toast('Đã tạo phiếu, chờ duyệt'); await load(false, false);
  }, 'Gửi đề nghị');
}

async function decide(code, decision, btn) {
  const r = REQ.find((x) => x.code === code); if (!r) return;
  if (!await ask(`${decision === 'Đồng ý' ? 'Đồng ý chi' : 'Không duyệt'} ${vnd(r.v)}?\n${r.text}`)) return;
  btn.disabled = true;
  try { await papi('decide', { code, decision }); toast(decision === 'Đồng ý' ? 'Đã đồng ý chi' : 'Đã ghi không duyệt'); await load(false, false); } catch (err) { btn.disabled = false; toast(err.message, 1); }
}
/** Sửa phiếu đề nghị chi / tạm ứng (chị dặn 21/12): chị và Phòng Tài chính sửa loại, số tiền, nội dung, dự án, hạn, trạng thái (có Chờ chi). */
function reqEditForm(code) {
  const r = REQ.find((x) => x.code === code); if (!r) return;
  const paid = r.st === 'paid' || !!r.cf, cur = r.dec || 'Chờ duyệt', h0 = splitHow(r.text);
  const DEC = [['Chờ duyệt', 'Chờ duyệt'], ['Chờ chi', 'Chờ chi · vượt mức quản lý, chờ chị duyệt'], ['Đồng ý', 'Đã duyệt (chờ trả)'], ['Từ chối', 'Không duyệt'], ['Hủy', 'Huỷ phiếu']];
  const opt = (a, sel) => a.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
  modal((ME.chi ? 'Sửa phiếu ' : 'Xin sửa phiếu ') + esc(r.code), `${ME.chi ? '' : '<div class="note">Chỉ chị sửa là đổi ngay. Bạn sửa xong bấm gửi, <b>chị duyệt thì phiếu mới đổi</b>.</div>'}${paid ? '<div class="note">Phiếu đã trả: không đổi số tiền, trạng thái được. Lệch tiền thì lập phiếu thu/chi bù ở Thu chi · phiếu.</div>' : ''}
    <div class="two"><label>Loại<select name="type" ${r.type === 'Sửa phiếu' ? 'disabled' : ''}>${opt([['Đề nghị chi', 'Đề nghị chi'], ['Tạm ứng', 'Trả lại tiền đã chi']].concat(r.type === 'Sửa phiếu' ? [['Sửa phiếu', 'Sửa phiếu']] : []), r.type)}</select></label>
      <label>Số tiền (đồng)<input name="amount" inputmode="numeric" value="${r.v.toLocaleString('vi-VN')}" ${paid ? 'disabled' : ''}></label></div>
    <label>Trạng thái<select name="decision" ${paid ? 'disabled' : ''}>${opt(DEC.some(([v]) => v === cur) ? DEC : DEC.concat([[cur, cur]]), cur)}</select></label>
    <label>Chi cho việc gì<textarea name="content" rows="3">${esc(h0.text)}</textarea></label>
    <label>Hình thức<select name="how">${opt((h0.how ? [] : [['', 'Chưa ghi']]).concat(HOWS.map((h) => [h, h]), h0.how && !HOWS.includes(h0.how) ? [[h0.how, h0.how]] : []), h0.how)}</select></label>
    <div class="two"><label>Dự án<select name="project">${projOptions(r.proj, true)}${r.proj && !PROJ[r.proj] ? `<option value="${esc(r.proj)}" selected>${esc(r.proj)}</option>` : ''}</select></label><label>Cần chi trước<input type="date" name="due" value="${r.due ? isoOf(r.due) : ''}"></label></div>
    <label>Mã booking / mua hàng<input name="ref" value="${esc(r.ref || '')}"></label>
    <div><b class="sm">Chứng từ</b> ${(String(r.proof || '').match(/https?:\/\/\S+/g) || []).map((l, i) => `<a href="${esc(l)}" target="_blank" rel="noopener">📎 file ${i + 1}</a>`).join(' · ') || `<span class="muted sm">${esc(r.proof || 'chưa có')}</span>`}</div>
    ${ME.chi ? '' : '<label>Vì sao sửa<input name="why" placeholder="Ví dụ: ghi nhầm số tiền theo hoá đơn"></label>'}
    ${paid ? '' : `<button type="button" class="btn gh sm" data-reqdel="${esc(r.code)}" style="color:#c0392b;justify-self:start">🗑 ${ME.chi ? 'Xoá phiếu' : 'Xin chị xoá phiếu'}</button>`}
    <p class="muted sm" style="margin:0">Người đề nghị: ${esc(r.who || '')} · ${dmy(r.d)}. Mỗi lần sửa ghi lại trên Sheets (ghi chú ô Nội dung: ai sửa, sửa gì). Lưu trên web ngay, Financial OS nhận ở đợt gửi tới.</p>`, async (el) => {
    const due = fv(el, 'due'), b = { code, content: joinHow(fv(el, 'content'), fv(el, 'how'), r.text), project: fv(el, 'project'), due: due ? due.split('-').reverse().join('/') : '', ref: fv(el, 'ref') };
    if (r.type !== 'Sửa phiếu') b.type = fv(el, 'type');
    if (!paid) { b.amount = fv(el, 'amount'); b.decision = fv(el, 'decision'); }
    if (!ME.chi) b.why = fv(el, 'why');
    sxDone(await papi('reqEdit', b), code); await load(false, false);
  }, ME.chi ? 'Lưu' : 'Gửi chị duyệt');
  const a = document.querySelector('.ov [name="amount"]'); if (a) a.oninput = () => { const n = num(a.value); a.value = n ? n.toLocaleString('vi-VN') : ''; };
}
function paidForm(code) {
  const r = REQ.find((x) => x.code === code); if (!r) return;
  const accs = ACC.filter((a) => a.id && !/ngừng|đóng/i.test(a.st || '')).sort((a, b) => b.vcn - a.vcn);
  modal('Báo đã trả', `<div class="note"><b>${esc(r.text)}</b><br>${vnd(r.v)} · ${esc(r.code)}</div>
    <label>Trả từ tài khoản nào<select name="acc">${accs.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}${a.bank ? ' · ' + esc(a.bank) : ''}${a.vcn ? '' : ' (tiền của chị, vườn ghi nợ lại chị)'}</option>`).join('')}<option value="">Khác, chưa rõ</option></select></label>
    <p class="muted sm" style="margin:0">Tài chính ghi giao dịch vào sổ 06 khi đối soát.</p>`, async (el) => {
    const a = ACC.find((x) => x.id === fv(el, 'acc'));
    const method = !a ? 'Chưa rõ tài khoản' : (/tiền mặt/i.test(a.type + ' ' + a.name) ? 'Tiền mặt' : 'Chuyển khoản') + ' · ' + a.name + ' (' + a.id + ')';
    await papi('paid', { code, method }); toast('Đã báo đã trả'); await load(false, false);
  }, 'Báo đã trả');
}
/** Sửa, xoá khoản thu chi đã ghi (Nhập nhanh, chưa vào sổ 06). Chị: đổi ngay. Người khác: gửi chị duyệt. */
/* 28/12: trạng thái khoản ghi đổi tay được; "Loại…" là không tính vào sổ */
const QST = ['Chờ đối soát', 'Loại · trùng', 'Loại · ghi nhầm'];
function quickEditForm(code) {
  const o = ((RAW.fin || {}).quick || []).find((x) => x['Mã nhập'] === code); if (!o) return toast('Không thấy khoản ' + code, 1);
  const pdIso = (v) => { const d = pdv(v); return d ? isoOf(d) : ''; };
  const M = ['Tiền mặt', 'Chuyển khoản', 'Khác'], cm = o['Hình thức / tài khoản'] || '';
  modal((ME.chi ? 'Sửa khoản ' : 'Xin sửa khoản ') + esc(code), `${ME.chi ? '' : '<div class="note">Chỉ chị sửa là đổi ngay. Bạn sửa xong bấm gửi, <b>chị duyệt thì khoản mới đổi</b>.</div>'}
    <div class="two"><label>Thu hay chi<select name="type"><option ${o['Thu / Chi'] !== 'Thu' ? 'selected' : ''}>Chi</option><option ${o['Thu / Chi'] === 'Thu' ? 'selected' : ''}>Thu</option></select></label>
      <label>Số tiền (đồng)<input name="amount" inputmode="numeric" value="${num(o['Số tiền']).toLocaleString('vi-VN')}"></label></div>
    <label>Nội dung<textarea name="content" rows="2">${esc(o['Nội dung'] || '')}</textarea></label>
    <div class="two"><label>Ngày<input type="date" name="date" value="${pdIso(o['Ngày giao dịch'])}"></label>
      <label>Hình thức<select name="method">${(M.includes(cm) || !cm ? M : M.concat([cm])).map((m) => `<option ${m === cm ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label></div>
    <label>Dự án<select name="project">${projOptions(o['Mã dự án'] || '', true)}</select></label>
    <label>Trạng thái<select name="status">${(QST.includes(o['Trạng thái'] || 'Chờ đối soát') ? QST : QST.concat([o['Trạng thái']])).map((t) => `<option ${t === (o['Trạng thái'] || 'Chờ đối soát') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    ${ME.chi ? '' : '<label>Vì sao sửa<input name="why" placeholder="Ví dụ: ghi nhầm ngày"></label>'}
    <button type="button" class="btn gh sm" data-qdel="${esc(code)}" style="color:#c0392b;justify-self:start">🗑 ${ME.chi ? 'Xoá khoản này' : 'Xin chị xoá khoản này'}</button>
    <p class="muted sm" style="margin:0">Người ghi: ${esc(o['Người nhập'] || '')} · ${esc(o['Thời điểm nhập'] || '')}. Ai sửa gì ghi lại trên Sheets (ghi chú ô Nội dung).</p>`, async (el) => {
    const dd = fv(el, 'date');
    const b = { code, type: fv(el, 'type'), amount: fv(el, 'amount'), content: fv(el, 'content'), date: dd ? dd.split('-').reverse().join('/') : '', method: fv(el, 'method'), project: fv(el, 'project') };
    if (fv(el, 'status') !== (o['Trạng thái'] || 'Chờ đối soát')) b.status = fv(el, 'status');
    if (!ME.chi) b.why = fv(el, 'why');
    sxDone(await papi('quickEdit', b), code); await load(false, false);
  }, ME.chi ? 'Lưu' : 'Gửi chị duyệt');
  const a = document.querySelector('.ov [name="amount"]'); if (a) a.oninput = () => { const n = num(a.value); a.value = n ? n.toLocaleString('vi-VN') : ''; };
}
async function sxDecide(id, ok, btn) {
  const x = (RAW.sx || []).find((o) => o.id === id); if (!x) return;
  if (!await ask((ok ? 'Đồng ý ' : 'Không duyệt ') + (x.op === 'delete' ? 'xoá ' : 'sửa ') + x.code + '?\n' + cleanT(x.title).t, ok ? 'Đồng ý' : 'Không duyệt')) return;
  btn.disabled = true;
  try { await papi('sxDecide', { id, ok: ok ? 1 : 0 }); toast(ok ? 'Đã đồng ý, khoản đã đổi' : 'Đã không duyệt, khoản giữ nguyên'); await load(false, false); } catch (err) { btn.disabled = false; toast(err.message, 1); }
}
async function decideAll(btn) {
  const L = later(), list = REQ.filter((r) => r.st === 'wait' && (ME.chi || !reqOver(r)) && !L['r:' + r.code]);
  if (!list.length) return;
  if (!await ask(`Đồng ý chi hết ${list.length} phiếu · ${vnd(list.reduce((t, r) => t + r.v, 0))}?`, 'Đồng ý hết')) return;
  btn.disabled = true; let n = 0, err = '';
  for (const r of list) { btn.textContent = `Đang duyệt ${n + 1}/${list.length}…`; try { await papi('decide', { code: r.code, decision: 'Đồng ý' }); n++; } catch (e) { err = e.message; } }
  toast(`Đã đồng ý ${n}/${list.length} phiếu${err ? ' · lỗi: ' + err : ''}`, !!err); await load(false, false);
}
/** Chị duyệt / không duyệt đề xuất ngân sách (giống Phòng Chiến lược): việc → Hoàn thành / Đã hủy; duyệt thì cộng vào Ngân sách được duyệt. */
async function budDecide(id, ok, btn) {
  const t = TASKS.find((x) => x.id === id); if (!t) return;
  const amt = budAmt(t), p = PROJ[t.pj];
  if (!await ask((ok ? 'Duyệt ' : 'Không duyệt ') + t.title + (ok && p && amt ? `?\nNgân sách được duyệt của ${p.id} sẽ thành ${vnd(p.budget + amt)}.` : '?'))) return;
  btn.disabled = true;
  try {
    await papi('task', { row: t.row, code: t.id, status: ok ? 'Hoàn thành' : 'Đã hủy', report: (ok ? 'Chị duyệt ' : 'Chị không duyệt ') + new Date().toLocaleDateString('vi-VN') + ' · Phòng Tài chính' });
    if (ok && p && amt && p.real) await papi('projEdit', { row: p.row, code: p.id, budget: String(p.budget + amt) });
    toast(ok ? 'Đã duyệt ngân sách' : 'Đã ghi không duyệt'); await load(true, false);
  } catch (err) { btn.disabled = false; toast(err.message, 1); }
}

/* ---------- sự kiện ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-go],[data-open],[data-jump],[data-tf],[data-qo],[data-mo],[data-dk],[data-acced],[data-rv],[data-pjo],[data-kd],[data-reqed],a'); if (!t) return;
  const d = t.dataset;
  try {
    if (t.id === 'reloadBtn') { t.disabled = true; await load(true, false); return toast('Đã lấy số mới từ Financial OS'); }
    if (t.id === 'syncBtn') { t.disabled = true; t.textContent = 'Đang gửi…'; const j = await papi('obSync', {}); await load(false, false); return toast(j.result && j.result.err ? 'Gửi chưa xong: ' + j.result.err : 'Đã gửi về Sheets', j.result && j.result.err); }
    if (d.lp !== undefined && d.go) { e.preventDefault(); UI.lp = d.lp; UI.lm = 'all'; UI.bulk = d.lp === 'none'; SEL.clear(); location.hash = d.go; return; }
    if (d.go) { location.hash = d.go; return; }
    if (d.open) { UI.open[d.open] = !UI.open[d.open]; return render(); }
    if (d.m !== undefined) { UI.m = d.m === '0' ? 0 : UI.m + +d.m; return render(); }
    if (d.coc) return cocDone(d.coc, t);
    if (d.later) return setLater(d.later, true);
    if (d.unlater) return setLater(d.unlater, false);
    if (d.tdone) return taskDone(d.tdone, t);
    if (d.vk !== undefined) { UI.vk = d.vk; return render(); }
    if (d.vpick) return modal('Lập phiếu', `<div class="g2"><button class="btn vpk" data-vnew="PT" data-x>↘ Phiếu thu<small>tiền vào: thu khách, thu đoàn, thu khác</small></button><button class="btn vpk" data-vnew="PC" data-x>↗ Phiếu chi<small>tiền ra: mua hàng, trả công, chi phí</small></button></div>`, null);
    if (d.vnew) return voucherNew(d.vnew, {});
    if (d.vnewp) { const [k, pj] = d.vnewp.split('|'); return voucherNew(k, { proj: pj }); }
    if (d.qo) { UI.qo = UI.qo || {}; UI.qo[d.qo] = !UI.qo[d.qo]; return render(); }
    if (d.sk) { UI.sk = d.sk; UI.so = 0; return render(); }
    if (d.so !== undefined) { UI.so = (UI.so || 0) + Number(d.so); return render(); }
    if (d.dk !== undefined) { UI.dk = UI.dk === d.dk ? '' : d.dk; return render(); }
    if (d.mo !== undefined) { UI.mo = UI.mo === d.mo ? '' : d.mo; return render(); }
    if (d.rv !== undefined) { UI.rv = UI.rv === d.rv ? '' : d.rv; return render(); }
    if (d.pjo) { UI.pjo = UI.pjo === d.pjo ? '' : d.pjo; return render(); }
    if (d.ldd) { const x = new Date((UI.ld || isoOf(TODAY)) + 'T00:00'); x.setDate(x.getDate() + +d.ldd); UI.ld = isoOf(x); return render(); }
    if (d.kd !== undefined) { UI.kd = d.kd; return render(); }
    if (d.kl !== undefined) { UI.kl = d.kl; return render(); }
    if (d.kdd) { const x = new Date((UI.kd || isoOf(TODAY)) + 'T00:00'); x.setDate(x.getDate() + +d.kdd); UI.kd = isoOf(x); return render(); }
    if (d.kf !== undefined) { UI.kf = d.kf; return render(); }
    if (d.kcount !== undefined) return kiotCountForm(d.kcount);
    if (d.kseen) return kiotSeen(d.kseen, t);
    if (t.id === 'kiotSync') return kiotSyncNow(t);
    if (d.vprint) { const [src, code] = d.vprint.split('|'); return voucherIssue(src, code); }
    if (d.debt) { const [id, code] = d.debt.split('|'); return debtAct(id, code); }
    if (d.acc) { const [k, id] = d.acc.split('|'); return accForm(k, id); }
    if (d.acced !== undefined) return accEdit(d.acced);
    if (d.ty) { UI.ty = (UI.ty || TODAY.getFullYear()) + +d.ty; UI.tf = 'all'; return render(); }
    if (d.taxset) return taxSettings();
    if (d.tf) { UI.tf = d.tf; render(); const x = document.getElementById('taxrows'); if (x && d.tf !== 'all') x.scrollIntoView({ behavior: 'smooth' }); return; }
    if (d.jump) { const x = document.getElementById(d.jump); if (x) x.scrollIntoView({ behavior: 'smooth' }); return; }
    if (d.bulk) { UI.bulk = !UI.bulk; SEL.clear(); if (UI.bulk) { UI.lp = 'none'; UI.lm = 'all'; } return render(); }
    if (d.bk) { t.disabled = true; return bulkApply(d.bk, LEDGER_ROWS); }
    if (d.pp) { UI.pp = d.pp; UI.po = 0; return render(); }
    if (d.po !== undefined) { UI.po = d.po === '0' ? 0 : (UI.po || 0) + +d.po; return render(); }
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
    if (d.reqed) return reqEditForm(d.reqed);
    if (d.qed) return quickEditForm(d.qed);
    if (d.sxok) return sxDecide(d.sxok, true, t);
    if (d.sxno) return sxDecide(d.sxno, false, t);
    if (d.decall !== undefined) return decideAll(t);
    if (d.suadone) { t.disabled = true; try { await papi('reqEdit', { code: d.suadone, decision: 'Đã xoá' }); toast('Đã ẩn yêu cầu sửa cũ'); await load(false, false); } catch (err) { t.disabled = false; toast(err.message, 1); } return; }
    if (d.qdel) {
      if (!await ask(ME.chi ? `Xoá khoản ${d.qdel}? Khoản ẩn khỏi sổ, dòng Sheets ghi "Loại · xoá".` : `Xin chị xoá khoản ${d.qdel}? Chị duyệt thì khoản mới bị xoá.`, ME.chi ? 'Xoá' : 'Gửi chị duyệt')) return;
      t.disabled = true;
      try { const j = await papi('quickEdit', { code: d.qdel, delete: 1 }); document.querySelectorAll('.ov').forEach((x) => x.remove()); sxDone(j, d.qdel); await load(false, false); } catch (err) { t.disabled = false; toast(err.message, 1); }
      return;
    }
    if (d.reqdel) {
      const r = REQ.find((x) => x.code === d.reqdel); if (!r) return;
      if (!await ask(ME.chi ? `Xoá phiếu ${r.code} · ${vnd(r.v)}?\n${r.title}\nPhiếu ẩn khỏi web, dòng trên Sheets ghi "Đã xoá".` : `Xin chị xoá phiếu ${r.code} · ${vnd(r.v)}?\n${r.title}\nChị duyệt thì phiếu mới bị xoá.`, ME.chi ? 'Xoá phiếu' : 'Gửi chị duyệt')) return;
      t.disabled = true;
      try { const j = await papi('reqEdit', { code: r.code, delete: 1 }); document.querySelectorAll('.ov').forEach((x) => x.remove()); sxDone(j, r.code); await load(false, false); } catch (err) { t.disabled = false; toast(err.message, 1); }
      return;
    }
    if (d.bud) { const [id, k] = d.bud.split('|'); return budDecide(id, k === 'ok', t); }
  } catch (err) { toast(err.message, 1); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'rqp') { UI.rqp = t.value; render(); }
  if (t.id === 'lk') { UI.lk = t.value; render(); }
  if (t.id === 'lp') { UI.lp = t.value; render(); }
  if (t.id === 'vk') { UI.vk = t.value; render(); }
  if (t.id === 'ld') { UI.ld = t.value; render(); }
  if (t.id === 'pa' || t.id === 'pb') { UI[t.id] = t.value; render(); }
  if (t.id === 'kdate') { UI.kd = t.value; render(); }
  if (t.dataset && t.dataset.tgrow) taxRowSet(t.dataset.tgrow, t.value, t);
  if (t.dataset && t.dataset.pick) { if (t.checked) SEL.add(t.dataset.pick); else SEL.delete(t.dataset.pick); keepBulk(); }
  if (t.id === 'bkAll') { LEDGER_ROWS.forEach((x) => { const k = x.src + '|' + x.code; if (t.checked) SEL.add(k); else SEL.delete(k); }); keepBulk(); }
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
  CSRF = j.csrf || CSRF; ME = { name: j.name, by: j.by, perms: j.perms || [], chi: !!j.chi, lim: j.spendLimit == null ? null : num(j.spendLimit) }; RAW = j.data; AT = j.at; OB = j.outbox; PEND = new Set(j.pend || []); LOADED = Date.now();
  if (!same) render();
  if (j.stale) toast('Đang xem bản lưu cũ: ' + j.stale, 1);
  if (RAW.fin && RAW.fin.err) toast('Financial OS: ' + RAW.fin.err, 1);
  if (!RAW.fin) toast('Chưa có dữ liệu Financial OS: cần cập nhật Apps Script bản mới', 1);
}
(async () => {
  try { await load(); } catch (err) { $('#app').innerHTML = `<div class="box"><div class="empty">Không mở được Phòng Tài chính: ${esc(err.message)}</div><button class="btn" onclick="location.reload()">Tải lại</button></div>`; }
})();

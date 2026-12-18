// ===== Đợt sửa 18/12 18:17: chị chỉ tiếp trên Phòng Sale =====
// Tạo báo giá bấm được khi không còn mục Đỏ (zc.js zcMake), báo giá đã lưu không còn ghi "Nháp",
// nút Tạo hoá đơn song song với Giữ chỗ, nút Thêm khách mới ở Khách & follow-up, Độ tuổi chọn sổ xuống (y.js).

// ---- Báo giá đã lưu thì không ghi "Nháp" nữa ----
const ZD_SAVED = 'Đã lưu';
document.addEventListener('click', (e) => { if (!e.target.closest('[data-qsave]') || !S.q) return; if (S.q.state === 'Nháp') S.q.state = ZD_SAVED; }, true);
{ const _qs = qStore; qStore = function (state) { if (S.q && (state || S.q.state) === 'Nháp' && S.data.quotes.some((x) => x.id === S.q.id && x.v === S.q.v)) state = ZD_SAVED; return _qs(state); }; }
function zdFixStates() { S.data.quotes.forEach((r) => { if (r.state === 'Nháp') { r.state = ZD_SAVED; if (r.snap) r.snap.state = ZD_SAVED; } }); }
{ const _b = boot; boot = async (x) => { await _b(x); zdFixStates(); setTimeout(() => { zdFixStates(); render(true); }, 3000); }; }
{ const _qv = quoteView; quoteView = () => _qv().replace(/Trạng thái: <b>(Nháp|Đang soạn)<\/b>/, `Trạng thái: <b>${S.data.quotes.some((x) => S.q && x.id === S.q.id && x.v === S.q.v) ? 'Đã lưu, chưa tạo báo giá' : 'Đang soạn'}</b>`); }
// Báo giá đã tạo thì không còn nằm trong "Đoàn đang làm báo giá"
if (typeof zaDrafts === 'function') { const _zd = zaDrafts; zaDrafts = () => _zd().filter((r) => !/Đã tạo báo giá|Đã duyệt/.test(r.state || '')); }

// ---- Chỗ 2: Khách & follow-up có nút Thêm khách mới ngay đầu, trước Thêm việc ----
{ const _k = V.khach; V.khach = () => { let h = _k(); const ws = S.seg === 'le' ? 'le' : 'doan';
  const btn = `<button class="btn sun" data-newc="${ws}">＋ Thêm khách mới</button>`;
  const tb = /<button class="btn ghost" data-addtask="">＋ Thêm việc<\/button>/;
  if (tb.test(h)) return h.replace(tb, (m) => btn + m);
  if (/<input id="srch"[^>]*>(\s*<\/label>)?/.test(h)) return h.replace(/(<input id="srch"[^>]*>(\s*<\/label>)?)/, '$1' + btn);
  return `<div class="row" style="margin-bottom:10px">${btn}</div>` + h; }; }

// ---- Độ tuổi: chọn "Khác (gõ tay)" thì hiện ô gõ ----
document.addEventListener('change', (e) => { const t = e.target; if (t.id !== 'q-age' || t.value !== '__khac' || !S.q) return; e.stopPropagation();
  S.yAgeFree = true; S.q.age = ''; render(); setTimeout(() => $('#q-age')?.focus(), 30); }, true);
document.addEventListener('click', (e) => { if (e.target.closest('[data-qnew],[data-qclose]')) S.yAgeFree = false; }, true);

// ---- Hoá đơn: có báo giá là tạo được, song song với Giữ chỗ ----
// Mã HD-T-yymmdd-NN (trường), HD-K-… (đoàn khách). Lưu kèm báo giá (lên web), tủ hồ sơ khách có dòng Hoá đơn.
let zdVuon = null;
async function zdLoadVuon() { if (zdVuon || typeof LIVE === 'undefined' || !LIVE.csrf) return zdVuon || {};
  try { const r = await fetch('chotdoan-api.php?op=list', { credentials: 'same-origin' }); const j = await r.json(); zdVuon = j.vuon || {}; } catch (err) { zdVuon = {}; } return zdVuon; }
function zdInvCode(q) { const pre = 'HD-' + ((q.tpl || 'Trường') === 'Trường' ? 'T' : 'K') + '-' + iso(T0).slice(2).replace(/-/g, '') + '-';
  const used = S.data.quotes.map((r) => (r.snap && r.snap.inv && r.snap.inv.code) || '').filter((c) => c.startsWith(pre));
  return pre + String(used.length + 1).padStart(2, '0'); }
function zdQrSvg(amt, memo, v) { if (!window.qrcode || !v.bank || !v.acc || !(amt > 0)) return '';
  const tlv = (i, x) => i + String(x.length).padStart(2, '0') + x, crc = (t) => { let c = 0xFFFF; for (let k = 0; k < t.length; k++) { c ^= t.charCodeAt(k) << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); };
  const p = tlv('00', '01') + tlv('01', '12') + tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', String(v.bank)) + tlv('01', String(v.acc))) + tlv('02', 'QRIBFTTA')) + tlv('53', '704') + tlv('54', String(Math.round(amt))) + tlv('58', 'VN') + tlv('62', tlv('08', memo)) + '6304';
  const qr = window.qrcode(0, 'M'); qr.addData(p + crc(p)); qr.make(); return qr.createSvgTag(4, 2); }
function zdLoadQrLib() { return window.qrcode ? Promise.resolve() : new Promise((ok) => { const s = document.createElement('script'); s.src = 'assets/qrcode.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }
function zdInvHtml(q, inv, v) { const c = cust(q.cid) || {}, k = calc(q);
  qPreview(); const el = document.querySelector('.mbox .preview, .modal .preview');
  let body = el ? el.innerHTML.replace(/<p style="font-size:13px;color:#7a6b63">[^]*?Bản xem trước[^<]*<\/p>/, '').replace(/<h4>[^<]*<\/h4>/, '') : '';
  const bk = S.data.bookings.find((b) => b.cid === q.cid && b.st !== 'huy'), paid = bk && /Đã cọc/.test(bk.dep || '') ? (+bk.depAmt || 0) : 0, remain = Math.max(0, k.total - paid);
  const memo = 'VCN ' + inv.code.replace(/[^A-Za-z0-9]/g, '').slice(-10), qr = zdQrSvg(remain, memo, v);
  return `<div class="preview zdinv"><h4>Vườn Của Ngoại · Hoá đơn ${esc(inv.code)}</h4>
    <div class="sm" style="margin:-4px 0 8px;color:#7a6b63">${esc(v.name || 'Vườn Của Ngoại')}${v.addr ? ' · ' + esc(v.addr) : ''}${v.phone ? ' · ' + esc(v.phone) : ''}<br>Lập ngày ${dd(inv.at)}/${inv.at.slice(0, 4)} · theo báo giá ${esc(q.id)} v${q.v} · khách ${esc(c.name || '')}</div>
    ${body}
    <table><tr><td>Đã cọc</td><td style="text-align:right">${paid ? vnd(paid) : '0 đ'}</td></tr><tr><td><b>Còn phải thanh toán</b></td><td style="text-align:right"><b>${vnd(remain)}</b></td></tr></table>
    ${qr ? `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="width:170px;background:#fff">${qr.replace('<svg ', '<svg style="width:170px;height:170px" ')}</div><div class="sm">Quét bằng app ngân hàng, số tiền và nội dung tự điền.<br>Nội dung: <b>${esc(memo)}</b>${v.own ? '<br>Chủ tài khoản: ' + esc(v.own) : ''}</div></div>` : '<p class="sm muted">Chưa có số tài khoản của vườn nên chưa có mã QR (chị điền ở Thông tin vườn).</p>'}</div>`; }
async function zdInvoice() { const q = S.q; if (!q) return; if (!ZC_DONE.includes(q.state) && !q.locked) return toast('Bấm "Tạo báo giá" trước, rồi mới tạo hoá đơn');
  await zdLoadQrLib(); const v = await zdLoadVuon();
  const inv = q.inv || { code: zdInvCode(q), at: iso(T0) };
  const html = zdInvHtml(q, inv, v);
  modal('Hoá đơn ' + inv.code, html + (q.inv ? `<p class="sm muted">Đã tạo lúc ${esc(q.inv.when || '')} bởi ${esc(q.inv.by || '')}.</p>` : '<p class="sm">Bấm <b>Lưu hoá đơn</b> để ghi vào tủ hồ sơ khách, Tài chính cùng thấy. Hoá đơn đi song song với giữ chỗ.</p>'),
    `<button class="btn ghost" data-close="1">Đóng</button><button class="btn ghost" data-zdprint="1">🖨 In hoá đơn</button>${q.inv ? '' : '<button class="btn sun" data-zdinvsave="1">💾 Lưu hoá đơn</button>'}`);
  S.zdInv = inv; }
function zdInvSave() { const q = S.q, inv = S.zdInv; if (!q || !inv || q.inv) return;
  const d = new Date(); inv.when = dd(iso(d)) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); inv.by = me(); inv.total = calc(q).total;
  q.inv = inv; addLink(q.cid, 'Hoá đơn', 'Hoá đơn ' + inv.code + ' · ' + vnd(inv.total), inv.code); tl(q.cid, `Tạo hoá đơn ${inv.code} theo báo giá ${q.id}-v${q.v}`);
  addTask('fin:inv:' + inv.code, q.cid, `Theo dõi thu tiền hoá đơn ${inv.code} · ${vnd(inv.total)} · ${cust(q.cid)?.name || ''}`, 3, 'Sale tạo hoá đơn', 'Tài chính');
  qStore(); save(); render(); zdInvoice(); toast('Đã lưu hoá đơn ' + inv.code + ', Tài chính có việc theo dõi thu tiền'); }
function zdPrint() { const el = document.querySelector('.modal .zdinv'); if (!el) return; const w = window.open('', '_blank'); if (!w) return toast('Trình duyệt chặn cửa sổ in, chị cho phép cửa sổ bật lên giúp em');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(S.zdInv?.code || 'Hoá đơn')}</title><style>body{font:14px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#2b2420;max-width:760px;margin:24px auto;padding:0 20px}h4{font-size:22px;color:#6b3f1d;margin:0 0 6px}table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:6px 4px;border-bottom:1px solid #eadfcd}.sm{font-size:13px}</style>${el.outerHTML}<script>setTimeout(()=>print(),300)<\/script>`); w.document.close(); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-zdinv],[data-zdinvsave],[data-zdprint]'); if (!b) return; e.stopPropagation(); e.preventDefault();
  if (b.dataset.zdinv) zdInvoice(); else if (b.dataset.zdinvsave) zdInvSave(); else zdPrint(); }, true);

// ---- Hồ sơ khách đoàn: các bước nối mũi tên, bấm bước nào xổ nút của bước đó; khung chốt đoàn 8 bước chỉ hiện khi trường đã chốt ----
S.zdOpen = S.zdOpen || {};
const ZD_CLOSED = /Đồng ý đặt đoàn|Đã đến|đã chốt/i;
{ const _c = c360; c360 = function (id) { _c(id); const c = cust(id); if (!c || c.ws !== 'doan') return;
  const acts = document.querySelector('.drawer .acts'), pills = document.querySelector('.drawer .pills'); if (!acts) return;
  const btn = (k) => acts.querySelector(`[data-act="${k}"]`)?.outerHTML || '';
  const lq = S.data.quotes.filter((q) => q.cid === id && !/Đã thay/.test(q.state || '')).sort((a, b) => b.v - a.v)[0];
  const made = lq && (ZC_DONE.includes(lq.state) || lq.locked), inv = lq && lq.snap && lq.snap.inv;
  const bk = S.data.bookings.find((b) => b.cid === id && b.st !== 'huy'), dep = bk && /Đã cọc/.test(bk.dep || ''), hasK = (c.links || []).some((l) => l.type === 'Hợp đồng');
  const closed = ZD_CLOSED.test(c.stage || '');
  const qBtn = lq ? `<button class="btn sm sun" data-zcgo='${esc(JSON.stringify({ cid: id, q: lq.id, v: lq.v }))}'>📄 Mở báo giá ${esc(lq.id)} v${lq.v}</button>` : btn('quote');
  const steps = [
    { n: 'Liên hệ', done: !/Chưa liên hệ/.test(c.stage || ''), st: c.stage, b: btn('contact') + btn('meet') },
    { n: 'Báo giá', done: !!made, st: lq ? `${lq.id} v${lq.v} · ${lq.state}` : 'Chưa có', b: qBtn + (lq ? btn('quote').replace('>Tạo báo giá<', '>＋ Báo giá mới<') : '') },
    { n: 'Giữ chỗ, hoá đơn', done: !!bk && !!inv, st: [bk ? 'Giữ chỗ ' + dd(bk.date) : 'Chưa giữ chỗ', inv ? 'Hoá đơn ' + inv.code : 'Chưa có hoá đơn'].join(' · '),
      b: btn('booking') + (lq ? `<button class="btn sm ghost" data-zdinvopen='${esc(JSON.stringify({ q: lq.id, v: lq.v }))}'>🧾 ${inv ? 'Xem hoá đơn' : 'Tạo hoá đơn'}</button>` : '<span class="sm muted">Có báo giá mới tạo hoá đơn</span>') },
    { n: 'Hợp đồng, cọc', done: hasK && dep, st: [hasK ? 'Có hợp đồng' : 'Chưa có hợp đồng', dep ? 'Đã cọc' : bk && bk.dep ? bk.dep : 'Chưa cọc'].join(' · '), b: btn('contract') + btn('deposit') },
    { n: 'Trường đã chốt', done: closed, st: closed ? c.stage : 'Chưa chốt', b: closed ? '<span class="sm">Khung chốt đoàn 8 bước ở ngay dưới.</span>' : btn('close') },
  ];
  const cur = steps.findIndex((x) => !x.done), open = S.zdOpen[id] !== undefined ? S.zdOpen[id] : (cur < 0 ? steps.length - 1 : cur);
  const known = ['contact', 'meet', 'quote', 'close', 'booking', 'contract', 'deposit'];
  const other = [...acts.querySelectorAll('[data-act]')].filter((b) => !known.includes(b.dataset.act)).map((b) => b.outerHTML).join('') + [...acts.querySelectorAll('.pen')].map((b) => b.outerHTML).join('');
  const flow = `<div class="zdflow">${steps.map((x, i) => `${i ? '<span class="zdarr" aria-hidden="true">›</span>' : ''}<button type="button" class="zdstep ${x.done ? 'done' : i === cur ? 'cur' : ''} ${i === open ? 'open' : ''}" data-zdstep="${i}" data-cid="${esc(id)}" aria-expanded="${i === open}"><span class="zdn">${x.done ? '✓' : i + 1}</span>${esc(x.n)}</button>`).join('')}</div>
    <div class="zdpanel"><div class="sm muted" style="margin-bottom:6px">${esc(steps[open].st || '')}</div><div class="row" style="gap:6px;flex-wrap:wrap">${steps[open].b}</div></div>
    ${other ? `<div class="row sm" style="gap:6px;margin:8px 0 12px;flex-wrap:wrap"><span class="muted">Khác:</span>${other}</div>` : ''}`;
  if (pills) pills.remove(); acts.outerHTML = `<div class="acts zdacts">${flow}</div>`; }; }
document.addEventListener('click', (e) => { const s = e.target.closest('[data-zdstep]'); if (s) { e.stopPropagation(); e.preventDefault(); const id = s.dataset.cid, i = +s.dataset.zdstep;
    S.zdOpen[id] = S.zdOpen[id] === i ? -1 : i; if (S.zdOpen[id] === -1) delete S.zdOpen[id]; c360(id); return; }
  const v = e.target.closest('[data-zdinvopen]'); if (v) { e.stopPropagation(); e.preventDefault(); const g = JSON.parse(v.dataset.zdinvopen); openQuote(g.q, g.v, false); setTimeout(zdInvoice, 400); } }, true);

// ===== Đợt 18/12 18:34 =====
// ---- Ô số ở Hôm nay: người không phải chị chỉ thấy khách mình phụ trách (Điều hành cũng vậy) ----
const ZD_MINE_TILES = ['mnew', 'mold', 'lienhe', 'qsent', 'qneg', 'meet'];
const zdSelf = () => (typeof LIVE !== 'undefined' && LIVE.user && LIVE.user.role !== 'chi') ? LIVE.user.name : '';
{ const _m = metric; metric = function (k) { const r = _m(k); const who = zdSelf(); if (!who || !Array.isArray(r) || !ZD_MINE_TILES.includes(k)) return r;
  return r.filter(([t, o]) => t !== 'c' || (o && o.owner === who)); }; }

// ---- Danh sách trong ô: tình trạng là ô chọn, đổi được ngay ----
{ const _li = itemLi; itemLi = (x) => { let h = _li(x); if (x[0] !== 'c' || S.view !== 'homnay') return h; const c = x[1]; if (!c || c.ws !== 'doan') return h;
  const sel = `<label class="xstop zdst"><select data-zdst="${esc(c.id)}" aria-label="Tình trạng ${esc(c.name)}">${stages(c).map((s) => `<option ${s.name === c.stage ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}${stages(c).some((s) => s.name === c.stage) ? '' : `<option selected>${esc(c.stage)}</option>`}</select></label>`;
  const chipRe = new RegExp(`<span class="chip[^"]*">${esc(c.stage).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span>`);
  return chipRe.test(h) ? h.replace(chipRe, sel) : h.replace(/(<label class="xown|<span class="xown|<\/li>$)/, sel + '$1'); }; }
document.addEventListener('change', (e) => { const t = e.target; if (!t.dataset || !t.dataset.zdst) return; e.stopPropagation(); setStage(t.dataset.zdst, t.value); }, true);
document.addEventListener('click', (e) => { if (e.target.closest('.zdst')) e.stopPropagation(); }, true);

// ---- Ô Vấn đề khách: thêm sự cố ghi lúc kết ca và review cô chấm từ 3 sao trở xuống ----
function zdIssues() { const out = [], rows = Object.assign({}, (S.cd && S.cd.rows) || {});
  Object.entries((S.cd && S.cd.arch) || {}).forEach(([cid, list]) => (list || []).forEach((r, i) => { rows[cid + '#' + i] = Object.assign({ _cid: cid }, r); }));
  Object.entries(rows).forEach(([k, r]) => { const cid = r._cid || k, c = cust(cid), d = (r.rv && r.rv.d) || {}, nm = (c && c.name) || (r.meta && r.meta.name) || cid;
    (d.iss || []).forEach((x) => out.push({ cid, nm, t: `${({ sale: 'Sale', vh: 'Vận hành', tc: 'Tài chính' })[x.dept] || x.dept} · ${x.kind || ''}: ${x.t}`, at: x.at || '' }));
    if (r.rv && r.rv.done && (+d.s || 0) && +d.s <= 3) out.push({ cid, nm, t: `Cô review ${d.s} sao: ${d.t || ''}`, at: r.rv.at || '' }); });
  return out.filter((x) => { const c = cust(x.cid); return !c || inSeg(c); }).sort((a, b) => String(b.at).localeCompare(String(a.at))); }
{ const _m = metric; metric = function (k) { const r = _m(k); if (k !== 'issue') return r; const seen = new Set();
  return (r || []).concat(zdIssues().filter((x) => cust(x.cid) && !seen.has(x.cid) && seen.add(x.cid)).map((x) => ['c', cust(x.cid)])); }; }
{ const _hn = V.homnay; V.homnay = () => { let h = _hn(); if (S.tile !== 'issue') return h; const L = zdIssues();
  const box = `<div class="card" style="margin:0 0 12px"><h2>📝 Từ kết ca và review của cô · ${L.length}</h2>${L.length ? `<ul class="list">${L.slice(0, 40).map((x) => `<li><div class="body"><div class="t"><a href="#" data-c="${esc(x.cid)}"><b>${esc(x.nm)}</b></a></div><div class="s">${esc(x.t)}${x.at ? ' · ' + esc(x.at) : ''}</div></div></li>`).join('')}</ul>` : '<p class="sm muted">Chưa đoàn nào ghi sự cố lúc kết ca hoặc review thấp.</p>'}</div>`;
  return h.replace(/(<div class="card drop9 sec">[^]*?<\/h2>(?:<p[^>]*>[^<]*<\/p>)?)/, '$1' + box); }; }

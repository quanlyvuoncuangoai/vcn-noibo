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
function zdInvCode(q) { const bk0 = S.data.bookings.find((b) => b.cid === q.cid && b.st !== 'huy'); if (bk0 && bk0.id) return 'HD-' + bk0.id; // hoá đơn đi cùng mã booking (chị dặn 21:52)
  const pre = 'HD-' + ((q.tpl || 'Trường') === 'Trường' ? 'T' : 'K') + '-' + iso(T0).slice(2).replace(/-/g, '') + '-';
  const used = S.data.quotes.map((r) => (r.snap && r.snap.inv && r.snap.inv.code) || '').filter((c) => c.startsWith(pre));
  return pre + String(used.length + 1).padStart(2, '0'); }
function zdQrSvg(amt, memo, v) { if (!window.qrcode || !v.bank || !v.acc || !(amt > 0)) return '';
  const tlv = (i, x) => i + String(x.length).padStart(2, '0') + x, crc = (t) => { let c = 0xFFFF; for (let k = 0; k < t.length; k++) { c ^= t.charCodeAt(k) << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); };
  const p = tlv('00', '01') + tlv('01', '12') + tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', String(v.bank)) + tlv('01', String(v.acc))) + tlv('02', 'QRIBFTTA')) + tlv('53', '704') + tlv('54', String(Math.round(amt))) + tlv('58', 'VN') + tlv('62', tlv('08', memo)) + '6304';
  const qr = window.qrcode(0, 'M'); qr.addData(p + crc(p)); qr.make(); return qr.createSvgTag(4, 2); }
function zdLoadQrLib() { return window.qrcode ? Promise.resolve() : new Promise((ok) => { const s = document.createElement('script'); s.src = 'assets/qrcode.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); }); }
function zdInvHtml(q, inv, v) { const c = cust(q.cid) || {}, k = calc(q);
  qPreview(); const el = document.querySelector('.mbox .preview, .modal .preview');
  let body = el ? el.innerHTML.replace(/<p style="font-size:13px;color:#7a6b63">[^]*?Bản xem trước[^<]*<\/p>/, '').replace(/<div class="zdhead"[^]*?<\/h4>/, '').replace(/<h4>[^<]*<\/h4>/, '') : '';
  const bk = S.data.bookings.find((b) => b.cid === q.cid && b.st !== 'huy'), paid = bk && /Đã cọc/.test(bk.dep || '') ? (+bk.depAmt || 0) : 0, remain = Math.max(0, k.total - paid);
  const memo = 'VCN ' + inv.code.replace(/[^A-Za-z0-9]/g, '').slice(-10), qr = zdQrSvg(remain, memo, v);
  return `<div class="preview zdinv">${zdHead('Hoá đơn ' + inv.code)}
    <div class="sm" style="margin:-4px 0 8px;color:#7a6b63">Lập ngày ${dd(inv.at)}/${inv.at.slice(0, 4)} · theo báo giá ${esc(q.id)} v${q.v} · khách ${esc(c.name || '')}</div>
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
  // Bước 4–8 lấy từ khung chốt đoàn (chotdoan-api): đặt cọc → Vận hành chuẩn bị → ngày đón, cô ký → thanh toán còn lại → chăm sóc, kết ca
  const arch = ((S.cd && S.cd.arch) || {})[id] || [], cr = ((S.cd && S.cd.rows) || {})[id] || (closed && arch.length ? arch[arch.length - 1] : null);
  const cd = (k) => !!(cr && cr[k] && cr[k].done);
  const started = !!cr || closed || !!c.dep || S.data.tasks.some((t) => t.key === 'close:' + id);
  const mount = (keys) => !started ? '' : !yLive() ? '<p class="sm muted">Phần chốt đoàn chỉ chạy trên noibo thật.</p>' : (zLoadKit(), `<div class="zdk" data-chotdoan="${esc(id)}" data-steps="${keys}" data-meta="${esc(JSON.stringify(zMeta(id)))}"></div>`);
  const wait = (t) => `<span class="sm muted">${t}</span>`;
  const steps = [
    { n: 'Liên hệ', done: !/Chưa liên hệ/.test(c.stage || ''), st: c.stage, b: btn('contact') + btn('meet') },
    { n: 'Báo giá', done: !!made, st: lq ? `${lq.id} v${lq.v} · ${lq.state}` : 'Chưa có', b: qBtn + (lq ? btn('quote').replace('>Tạo báo giá<', '>＋ Báo giá mới<') : '') },
    { n: 'Giữ chỗ (booking)', done: (!!bk && !!inv) || (!!bk && (dep || cd('hd') || cd('coc'))), st: bk ? `Booking ${bk.id || ''} · ngày ${dd(bk.date)} · ${inv ? 'hoá đơn ' + inv.code + (bk.id && inv.code.includes(bk.id) ? ' (cùng mã booking)' : '') : 'chưa lập hoá đơn'}` : 'Chưa giữ chỗ. Giữ chỗ là có mã booking, hoá đơn lập theo đúng mã đó.',
      b: (bk ? '' : btn('booking').replace(/>([^<]*)<\/button>$/, '>1. Giữ chỗ, lấy mã booking</button>')) + (bk && lq ? `<button class="btn sm ${inv ? 'ghost' : 'sun'}" data-zdinvopen='${esc(JSON.stringify({ q: lq.id, v: lq.v }))}'>🧾 ${inv ? 'Xem hoá đơn ' + esc(inv.code) : '2. Lập hoá đơn theo booking ' + esc(bk.id || '')}</button>` : bk ? '<span class="sm muted">Có báo giá mới lập hoá đơn</span>' : '') + (bk ? btn('booking').replace(/>([^<]*)<\/button>$/, '>Sửa giữ chỗ</button>') : '') },
    { n: 'Hợp đồng, đặt cọc', done: cd('coc'), st: [hasK ? 'Có hợp đồng' : 'Chưa có hợp đồng', cd('coc') ? 'Tài chính đã xác nhận cọc' : cd('hd') ? 'Sale đã báo cọc, chờ Tài chính' : dep ? 'Đã cọc' : bk && bk.dep ? bk.dep : 'Chưa cọc', closed ? c.stage : ''].filter(Boolean).join(' · '),
      b: btn('contract') + btn('deposit') + (closed ? '' : btn('close')), k: mount('hd,coc') || wait('Tạo phiếu cọc là phần Sale tích, Tài chính xác nhận cọc hiện ở đây.') },
    { n: 'Vận hành chuẩn bị', done: cd('cb'), st: cd('cb') ? 'Vận hành đã chuẩn bị xong' : cd('coc') ? 'Vận hành đang chuẩn bị: gửi chương trình cho trường, đồ ăn, hoạt náo viên, nguyên vật liệu' : 'Mở khi Tài chính xác nhận cọc', b: '', k: mount('cb') },
    { n: 'Ngày đón, cô ký', done: cd('ky'), st: cd('ky') ? 'Cô đã ký biên bản' : cd('ngay') ? 'Chờ cô ký' : cd('cb') ? 'Chờ ngày đón' + (bk ? ' ' + dd(bk.date) : '') : 'Mở khi Vận hành chuẩn bị xong', b: '', k: mount('ngay,ky') },
    { n: 'Thanh toán còn lại', done: cd('tt'), st: cd('tt') ? 'Tài chính đã xác nhận thu đủ' : cd('ky') ? 'Vận hành thu phần còn lại, Tài chính đối soát' : 'Mở khi cô ký xong', b: '', k: mount('tt') },
    { n: 'Chăm sóc, kết ca', done: cd('rv'), st: cd('rv') ? 'Đã kết thúc hợp đồng' : cd('tt') ? 'Sale chăm sóc, các bộ phận ghi sự cố, cô review' : 'Mở khi thu đủ tiền', b: '', k: mount('csk,rv') + (typeof zbFinish === 'function' ? zbFinish(id) : '') + (typeof zbArchive === 'function' ? zbArchive(id) : '') },
  ];
  S.zdSig = S.zdSig || {}; S.zdSig[id] = ['hd', 'coc', 'cb', 'ngay', 'ky', 'tt', 'csk', 'rv'].map((k) => cd(k) ? 1 : 0).join('');
  const cur = steps.findIndex((x) => !x.done), open = S.zdOpen[id] !== undefined ? S.zdOpen[id] : (cur < 0 ? steps.length - 1 : cur);
  const known = ['contact', 'meet', 'quote', 'close', 'booking', 'contract', 'deposit'];
  const other = [...acts.querySelectorAll('[data-act]')].filter((b) => !known.includes(b.dataset.act)).map((b) => b.outerHTML).join('') + [...acts.querySelectorAll('.pen')].map((b) => b.outerHTML).join('');
  const flow = `<div class="zdflow">${steps.map((x, i) => `${i ? '<span class="zdarr" aria-hidden="true">›</span>' : ''}<button type="button" class="zdstep ${x.done ? 'done' : i === cur ? 'cur' : ''} ${i === open ? 'open' : ''}" data-zdstep="${i}" data-cid="${esc(id)}" aria-expanded="${i === open}"><span class="zdn">${x.done ? '✓' : i + 1}</span>${esc(x.n)}</button>`).join('')}</div>
    <div class="zdpanel"><div class="sm muted" style="margin-bottom:6px">${esc(steps[open].st || '')}</div>${steps[open].b ? `<div class="row" style="gap:6px;flex-wrap:wrap">${steps[open].b}</div>` : ''}${steps[open].k || ''}</div>
    ${other ? `<div class="row sm" style="gap:6px;margin:8px 0 12px;flex-wrap:wrap"><span class="muted">Khác:</span>${other}</div>` : ''}`;
  if (pills) pills.remove(); acts.outerHTML = `<div class="acts zdacts">${flow}</div>`; }; }
document.addEventListener('click', (e) => { const s = e.target.closest('[data-zdstep]'); if (s) { e.stopPropagation(); e.preventDefault(); const id = s.dataset.cid, i = +s.dataset.zdstep; if (S.zdOpen[id] === undefined) { const o = document.querySelector('.drawer .zdstep.open'); if (o) S.zdOpen[id] = +o.dataset.zdstep; }
    S.zdOpen[id] = S.zdOpen[id] === i ? -1 : i; if (S.zdOpen[id] === -1) delete S.zdOpen[id]; c360(id); return; }
  const v = e.target.closest('[data-zdinvopen]'); if (v) { e.stopPropagation(); e.preventDefault(); const g = JSON.parse(v.dataset.zdinvopen); openQuote(g.q, g.v, false); setTimeout(zdInvoice, 400); } }, true);

// Khung chốt đoàn đổi bước (bộ phận nào vừa tích) thì vẽ lại mũi tên
window.addEventListener('chotdoan:rows', (e) => { if (!S.cd) return; S.cd.rows = e.detail || {}; const s = document.querySelector('.drawer [data-zdstep]'); if (!s) return; const id = s.dataset.cid, r = S.cd.rows[id];
  if (!r) return; const sig = ['hd', 'coc', 'cb', 'ngay', 'ky', 'tt', 'csk', 'rv'].map((k) => r[k] && r[k].done ? 1 : 0).join('');
  if (S.zdSig && S.zdSig[id] !== undefined && S.zdSig[id] !== sig) c360(id); });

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

// ===== Đợt 18/12 18:38: báo giá gửi khách =====
// ---- Logo + thông tin vườn trên mọi bản báo giá (xem trước, ảnh Zalo, PDF, hoá đơn) ----
let zdLogo = '';
async function zdLoadLogo() { if (zdLogo) return zdLogo; try { const b = await fetch('assets/logo.png').then((r) => r.blob());
  zdLogo = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = () => ok(''); fr.readAsDataURL(b); }); } catch (e) { zdLogo = ''; } return zdLogo; }
{ const _b = boot; boot = async (x) => { await _b(x); zdLoadLogo(); zdLoadVuon(); }; }
const ZD_BANKS = { '970436': 'Vietcombank', '970415': 'VietinBank', '970418': 'BIDV', '970405': 'Agribank', '970407': 'Techcombank', '970422': 'MB', '970416': 'ACB', '970432': 'VPBank', '970423': 'TPBank', '970403': 'Sacombank' };
// Đầu báo giá, hoá đơn: logo bên trái, thông tin vườn sát góc phải (chị dặn 21:44): Vườn Của Ngoại / Khu trải nghiệm giáo dục / website + số điện thoại. Không in số tài khoản (tài khoản nằm ở phiếu cọc).
const zdHead = (title) => { const v = zdVuon || {}, web = String(v.web || 'vuoncuangoai.com').replace(/^https?:\/\//, '');
  return `<div class="zdhead" style="display:flex;justify-content:space-between;gap:14px;align-items:center;padding-bottom:10px;margin-bottom:10px;border-bottom:2px solid #c99a5b">${zdLogo ? `<img src="${zdLogo}" alt="Logo Vườn Của Ngoại" style="width:64px;height:auto">` : '<span></span>'}<div style="text-align:right;line-height:1.4"><b style="font-size:19px;color:#6b3f1d">Vườn Của Ngoại</b><div style="font-size:13px;color:#7a6b63">Khu trải nghiệm giáo dục<br>${esc(web)}${v.hot ? ' · ' + esc(v.hot) : ''}</div></div></div><h4>${esc(title)}</h4>`; };

// ---- Chi phí: giá đầy đủ ở trên, ưu đãi trừ từng dòng ở dưới (mã nào trừ bao nhiêu, tặng suất ăn trừ bao nhiêu) ----
function zdMoney(q) { const k = calc(q), n = +q.kids || 0, TR = (q.tpl || 'Trường') === 'Trường', U = TR ? 'bé' : 'khách';
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { price: 0 }, price = +am.price || 0;
  const aQty = typeof qAdultQty === 'function' ? qAdultQty(q) : (+q.teachers || 0), parAmt = (+q.parents || 0) * (+q.parentPrice || 0);
  const freeAmt = (k.free || 0) * price, mealsFull = (k.meals || 0) + freeAmt, teachFull = Math.max(0, mealsFull - parAmt);
  const up = [[`<b>${esc(k.name || 'Chương trình')}</b><br><span class="sm">${n} ${U} × ${vnd(k.unit || 0)}</span>`, k.base || 0]];
  if (aQty || teachFull) up.push([`${esc(am.name || q.adultMeal || 'Suất ăn')} ${typeof yMealSfx === 'function' ? yMealSfx(q) : 'thầy cô'}<br><span class="sm">${aQty} suất × ${vnd(price)}</span>`, teachFull]);
  if (parAmt) up.push([`${TR ? 'Phụ huynh' : 'Trẻ em đi kèm'}<br><span class="sm">${q.parents} × ${vnd(+q.parentPrice || 0)}</span>`, parAmt]);
  (k.svcLines || []).forEach((s) => up.push([`${esc(s.k)}<br><span class="sm">${s.v} ${esc(s.unit || '')}</span>`, s.sum]));
  // từng mã ưu đãi: giảm mỗi bé, giảm %, tặng suất ăn
  const os = (q.offers || []).map((c) => S.cfg.offers.find((o) => o.code === c)).filter(Boolean), perKid = os.filter((o) => /mỗi bé/i.test(o.kind)).reduce((a, o) => a + +o.val * n, 0);
  const off = []; os.forEach((o) => { if (/mỗi bé/i.test(o.kind)) off.push([`${esc(o.name)} <span class="sm">(${esc(o.code)}: ${vnd(+o.val)} × ${n} ${U})</span>`, +o.val * n]);
    else if (/%/.test(o.kind)) off.push([`${esc(o.name)} <span class="sm">(${esc(o.code)}: giảm ${+o.val}%)</span>`, Math.round(((k.base || 0) - perKid) * +o.val / 100)]);
    else if (/suất/i.test(o.kind)) { if (k.free) off.push([`${esc(o.name)} <span class="sm">(${esc(o.code)}: tặng ${k.free} suất × ${vnd(price)})</span>`, freeAmt]); }
    else off.push([`${esc(o.name)} <span class="sm">(${esc(o.code)}${o.kind ? ': ' + esc(o.kind) : ''})</span>`, 0]); });
  // làm tròn: dòng % cuối nhận phần lệch để tổng ưu đãi chương trình đúng bằng máy tính
  const pctRows = off.filter((r, i) => /giảm \d/.test(r[0])), sumProg = off.filter((r) => !/tặng \d+ suất/.test(r[0])).reduce((a, r) => a + r[1], 0);
  if (pctRows.length && sumProg !== (k.offerOff || 0)) pctRows[pctRows.length - 1][1] += (k.offerOff || 0) - sumProg;
  if (k.extraOff) off.push([`Giảm thêm ${+q.extra || 0}%`, k.extraOff]); if (k.extraVnd) off.push(['Giảm thêm', k.extraVnd]);
  const sub = up.reduce((a, r) => a + r[1], 0), totOff = off.reduce((a, r) => a + r[1], 0);
  return { k, up, off, sub, totOff }; }
// Cấu phần chi phí, ưu đãi dạng chữ để phiếu cọc in lại (khung chốt đoàn lưu trong meta.money)
const zdTxt = (h) => String(h || '').replace(/<br\s*\/?>/g, ' · ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function zdMoneyTxt(q) { try { const m = zdMoney(q); return { up: m.up.map(([a, b]) => [zdTxt(a), Math.round(+b || 0)]), off: m.off.map(([a, b]) => [zdTxt(a), Math.round(+b || 0)]), sub: Math.round(m.sub), totOff: Math.round(m.totOff), total: Math.round(m.k.total || 0) }; } catch (e) { return null; } }
const zdR = (a, b, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${a}</td><td style="text-align:right;white-space:nowrap">${b}</td></tr>`;
{ const _y = yQuoteBody; yQuoteBody = function (q) { let h = _y(q); const m = zdMoney(q), k = m.k;
  let rows = m.up.map(([a, b]) => zdR(a, vnd(b))).join('') + zdR('<b>Tạm tính</b>', `<b>${vnd(m.sub)}</b>`);
  if (m.off.length) rows += zdR('<b style="color:#3d7a4a">Ưu đãi</b>', '') + m.off.map(([a, b]) => zdR('&nbsp;&nbsp;' + a, b ? '−' + vnd(b) : 'tặng kèm')).join('') + zdR('Tổng ưu đãi', '−' + vnd(m.totOff));
  rows += zdR('<b>Tổng cộng</b>', `<b>${vnd(k.total)}</b>`, 'tot') + zdR('Đặt cọc', vnd(k.dep || 0)) + zdR('Còn lại thanh toán ngày đi', vnd(k.total - (k.dep || 0)));
  if (Math.abs(m.sub - m.totOff - k.total) > 1) rows += zdR('<span class="sm">Chênh do làm tròn</span>', vnd(k.total - (m.sub - m.totOff)));
  h = h.replace(/<table class="ymoney">[^]*?<\/table>/, `<table class="ymoney">${rows}</table>`);
  return h.replace(/<h4>Vườn Của Ngoại · ([^<]*)<\/h4>/, (x, t) => zdHead(t.charAt(0).toUpperCase() + t.slice(1))); }; }
// Bảng tổng hợp bên phải: giá đủ ở trên, từng ưu đãi trừ ở dưới
{ const _qv = quoteView; quoteView = () => { let h = _qv(); if (!S.q) return h; const m = zdMoney(S.q);
  const mealsFull = m.up.slice(1).filter((r) => !(m.k.svcLines || []).some((s) => r[0].startsWith(esc(s.k)))).reduce((a, r) => a + r[1], 0);
  const offRows = m.off.map(([a, b]) => `<tr><td>− ${a.replace(/<span class="sm">/g, '<span class="sm muted">')}</td><td>${b ? '−' + vnd(b) : 'tặng'}</td></tr>`).join('');
  const q0 = h.indexOf('<div class="qsum">'); if (q0 < 0) return h; let part = h.slice(q0);
  part = part.replace(/<tr><td>Ưu đãi<\/td><td>[^<]*<\/td><\/tr>/, '').replace(/<tr><td>Chiết khấu thêm[^<]*<\/td><td>[^<]*<\/td><\/tr>/, '')
    .replace(m.k.free ? /<tr><td>([^<]*?) \(tặng \d+\)<\/td><td>[^<]*<\/td><\/tr>/ : /<tr><td>((?:Suất ăn thầy cô, phụ huynh|Suất HDV, trẻ em đi kèm))<\/td><td>[^<]*<\/td><\/tr>/, (x, l) => `<tr><td>${l}${m.k.free ? ' (giá đủ)' : ''}</td><td>${vnd(mealsFull)}</td></tr>`)
    .replace(/<tr><td>Trước thuế/, `<tr><td><b>Tạm tính</b></td><td><b>${vnd(m.sub)}</b></td></tr>${offRows}<tr><td>Trước thuế`);
  return h.slice(0, q0) + part; }; }

// ---- Nguồn khách (tính hoa hồng) chọn ngay lúc thêm trường, tự áp vào khung chốt đoàn ----
// Sale tự tìm 4% · khách cũ quay lại 3% · từ data của vườn 2%. Không chọn ở bước cọc nữa.
const ZD_SRC = { tu: 'Sale tự tìm', cu: 'Khách cũ quay lại', data: 'Từ data của vườn' };
function zdSrc(c) { const t = String((c && (c.srcRaw || c.srcK)) || '');
  if (c && c.srcK) return c.srcK;
  if ((c && c.back) || /khách cũ|quay lại/i.test(t)) return 'cu';
  if (/data của vườn/i.test(t)) return 'data';
  if (/tự tìm|Nhập trên noibo/i.test(t)) return 'tu';
  return 'data'; }
let zdNewSrc = '';
{ const _n = newCust; newCust = function (ws) { const r = _n(ws); const ch = $('#n-ch'); if (ch && $('#n-rep') && !$('#n-src')) ch.closest('label').insertAdjacentHTML('afterend', `<label>Nguồn khách (tính hoa hồng)<select id="n-src"><option value="tu">Sale tự tìm · 4%</option><option value="cu">Khách cũ quay lại · 3%</option><option value="data">Từ data của vườn · 2%</option></select></label>`); return r; }; }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-nsave2]'); if (!b || !$('#n-src')) return; const v = $('#n-src').value; zdNewSrc = v;
  const n0 = S.data.customers.length; setTimeout(() => { if (S.data.customers.length > n0) { const c = S.data.customers[S.data.customers.length - 1]; c.srcK = v; c.srcRaw = 'Nhập trên noibo · ' + ZD_SRC[v]; save(); } }, 0); }, true);
{ const _la = liveApi; liveApi = function (a, body, q) { if (a === 'lead' && body && zdNewSrc) { body = Object.assign({}, body, { source: String(body.source || '') + ' · ' + ZD_SRC[zdNewSrc] }); zdNewSrc = ''; } return _la(a, body, q); }; }

// ---- Báo giá: bấm "Tạo ảnh PNG" là ra ảnh luôn, không mở bước xem trước (chị dặn 18/12 21:44) ----
xQuoteImg = async function () { const q = S.q; if (!q) return;
  const W = 760, css = `*{box-sizing:border-box}div.p{font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#2b2420;background:#fffdf8;padding:28px 32px;width:${W}px}
    h4{margin:0 0 6px;font-size:22px;color:#6b3f1d}table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:7px 4px;border-bottom:1px solid #eadfcd}
    .ft{margin-top:14px;padding-top:10px;border-top:2px solid #c99a5b;font-size:13px;color:#7a6b63}`;
  if (!zdLogo) await zdLoadLogo(); if (!zdVuon) await zdLoadVuon();
  const body = yQuoteBody(q), foot = `<div class="ft">🌿 Vườn Của Ngoại · Khu trải nghiệm giáo dục · Lập ngày ${dd(iso(T0))}/${iso(T0).slice(0, 4)}</div>`;
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:-9999px;top:0'; probe.innerHTML = `<div class="p" style="width:${W}px"><style>${css}</style>${body}${foot}</div>`; document.body.appendChild(probe);
  const H = Math.ceil(probe.firstChild.getBoundingClientRect().height) + 20; probe.remove();
  const xml = new XMLSerializer().serializeToString(new DOMParser().parseFromString(`<div xmlns="http://www.w3.org/1999/xhtml" class="p"><style>${css}</style>${body}${foot}</div>`, 'text/html').body.firstChild);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`);
  await img.decode().catch(() => {});
  const cv = document.createElement('canvas'), k = 2; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0);
  let url; try { url = cv.toDataURL('image/png'); } catch (err) { toast('Máy này chưa tạo được ảnh, chị bấm Tạo file PDF giúp em'); return; }
  const a = document.createElement('a'); a.download = `Bao-gia-${q.id}-v${q.v}.png`; a.href = url; document.body.appendChild(a); a.click(); a.remove();
  toast('Đã tải ảnh báo giá ' + q.id + ' v' + q.v + ', đang lưu vào tủ hồ sơ khách');
  return url; };

// ===== Đợt 19/12 09:09 =====
// ---- Nút SOS mỗi trường (chị dặn): cần Founder vào xử lý thì bấm, hiện ở Hôm nay của chị, ghi Founder OS tab SOS ----
{ const _c = c360; c360 = function (id) { _c(id); const c = cust(id); if (!c || c.ws !== 'doan' || !yLive()) return;
  const box = document.querySelector('.drawer .zdacts'); if (!box || box.querySelector('.zdsos')) return;
  const d = document.createElement('details'); d.className = 'zdsos';
  d.innerHTML = `<summary>🆘 SOS gọi Founder</summary><p class="sm muted">Chuyện vượt quyền Sale, cần chị vào xử lý ngay (trường phàn nàn nặng, đổi giá lớn, sự cố an toàn…). Chị thấy ở Hôm nay, ghi vào Founder OS.</p><textarea id="zdSosT" rows="2" placeholder="Vd: cô hiệu trưởng muốn giảm 15% mới chốt, em cần chị gọi lại trong hôm nay"></textarea><button class="btn sm" style="background:#b3261e;color:#fff" data-zdsos="${esc(id)}">Gửi SOS cho chị</button>`;
  box.appendChild(d); }; }
// ---- Xoá trường (chỉ chị): nằm trong form Sửa thông tin; dòng Pipeline chuyển sang tab ẩn "Khách đã xoá" ----
{ const _e = editCust; editCust = function (cid) { _e(cid); const c = cust(cid), box = document.querySelector('.mbox'); if (!box || !c || !isBoss() || !yLive() || c.src !== 'pipe') return;
  const d = document.createElement('details'); d.className = 'zddel';
  d.innerHTML = `<summary>🗑 Xoá trường này</summary><p class="sm muted">Xoá khỏi Sales Pipeline (dòng cũ chép sang tab ẩn "Khách đã xoá" để cần thì lấy lại). Trường đã đóng cọc thì huỷ đoàn, hoàn cọc trước.</p><input id="zdDelWhy" placeholder="Lý do xoá (vd: trùng với dòng khác, nhập sai)"><button class="btn sm" style="background:#b3261e;color:#fff" data-zddel="${esc(cid)}">Xoá trường</button>`;
  box.appendChild(d); }; }
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-zdsos],[data-zddel]'); if (!b) return; e.stopPropagation(); e.preventDefault();
  if (b.dataset.zdsos) { const id = b.dataset.zdsos, c = cust(id), t = ($('#zdSosT') || {}).value || ''; if (t.trim().length < 5) return toast('Ghi rõ chuyện cần chị xử lý giúp nha'); b.disabled = true;
    try { const r = await fetch('chotdoan-api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': S.cd.csrf || LIVE.csrf }, body: JSON.stringify({ op: 'sos', cid: id, name: c ? c.name : '', dept: 'sale', t: t.trim() }) });
      const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Lỗi'); tl(id, 'SOS gọi Founder: ' + t.trim()); toast('Đã gửi SOS, chị thấy ngay ở Hôm nay'); $('#zdSosT').value = ''; b.closest('details').open = false; }
    catch (err) { toast('Chưa gửi được SOS: ' + err.message); } finally { b.disabled = false; } return; }
  const id = b.dataset.zddel, c = cust(id); if (!c) return;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để xoá ' + c.name; return; }
  b.disabled = true;
  try { await liveApi('saleDel', { id, why: ($('#zdDelWhy') || {}).value || '' }); S.data.customers = S.data.customers.filter((x) => x.id !== id); save(); closeLayer(); render(true); toast('Đã xoá ' + c.name + ' (lưu bản cũ ở tab "Khách đã xoá")'); }
  catch (err) { b.disabled = false; toast('Chưa xoá được: ' + err.message); } }, true);

// ---- Kết quả bán hàng (chị dặn 19/12 10:24): bỏ khỏi Hôm nay, chuyển sang tab riêng "Báo cáo doanh thu"; số gọn, không tràn ô ----
{ const _k = salesKpis; salesKpis = function (force) { if (!force) return ''; return _k().replace(/<b>([\d.]+) đ<\/b>/g, (m, n) => { const v = +n.replace(/\./g, ''); return '<b>' + (v >= 1e9 ? (v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ' : v >= 1e6 ? (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr' : v.toLocaleString('vi-VN') + ' đ') + '</b>'; }); }; }
VIEWS.splice(Math.max(0, VIEWS.findIndex((v) => v[0] === 'hoahong')), 0, ['baocao', 'Báo cáo doanh thu']);
XP_VIEWS.splice(XP_VIEWS.findIndex((v) => v[0] === 'hoahong'), 0, ['baocao', 'Báo cáo doanh thu']); XP_DEF.views.push('baocao');
V.baocao = () => '<style>.kpis b{overflow-wrap:anywhere;font-size:clamp(18px,2.2vw,24px)}</style>' + salesKpis(true) + '<p class="sm muted" style="margin:8px 4px">Doanh thu đoàn dự kiến tính theo báo giá mới nhất của các đoàn đến trong kỳ (tr = triệu đồng). Doanh thu thực thu, lời lỗ xem ở Phòng Tài chính.</p>';

// Việc Sale của bước cũ (Gọi làm quen, Hỏi phản hồi báo giá…) tự xong khi khách đã qua bước đó (chạy thử 19/12)
const ZD_LATE = /Không tiếp tục|Cần chăm sóc lại/;
function zdStale() {
  const st = (S.cfg.stagesDoan || []).map((s) => ({ name: s.name, key: String(s.next || '').toLowerCase().slice(0, 18) })).filter((s) => s.key && !/checklist/.test(s.key));
  const idx = (n) => (S.cfg.stagesDoan || []).findIndex((s) => s.name === n);
  S.zdStaleSent = S.zdStaleSent || {};
  S.data.tasks.forEach((t) => {
    if (t.done || (t.dept && t.dept !== 'Sale') || /^close:/.test(t.key || '')) return;
    const c = cust(t.cid); if (!c || c.ws !== 'doan' || ZD_LATE.test(c.stage || '')) return;
    const txt = String(t.text || '').toLowerCase(), now = idx(c.stage);
    const hasBk = S.data.bookings.some((b) => b.cid === c.id && b.st !== 'huy');
    const s = st.find((x) => txt.includes(x.key) || (x.name === 'Chưa liên hệ' && /làm quen/.test(txt)) || (x.name === 'Đã gửi báo giá' && /phản hồi báo giá/.test(txt)));
    if (!s) return;
    const at = idx(s.name); if (at < 0 || !((now > at) || (hasBk && at < idx('Đồng ý đặt đoàn')))) return;
    t.done = true;
    if (t.tos && t.row && LIVE.csrf && !S.zdStaleSent[t.id]) { S.zdStaleSent[t.id] = 1;
      liveApi('task', { row: t.row, code: t.id, status: 'Hoàn thành', checks: t.check ? t.check.map(() => true) : null }).catch(() => {}); }
  });
}
{ const _r = render; render = function (...a) { try { zdStale(); } catch (e) {} return _r.apply(this, a); }; }

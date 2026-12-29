/* Khung chốt đoàn 8 bước (chị chốt 18/12). Dùng chung cho Phòng Sale (hồ sơ đoàn), Phòng Vận hành và trang chotdoan.php.
 * Chỗ nào có <div data-chotdoan="mã khách" data-meta='{"name":..}'> thì hiện khung của đoàn đó.
 * Chỗ nào có <div data-chotdoan-list> thì hiện danh sách đoàn đã vào bước cọc, bấm để mở khung.
 * Mỗi bước thu gọn, bấm mới xổ ra. Bước chưa tới bị khoá. Bộ phận làm xong thì tích: tích là nhận trách nhiệm.
 * Dữ liệu ở chotdoan-api.php (data/close_flow.json, chung với thẻ chốt đoàn cũ và Phòng Tài chính). */
(() => {
  if (window.ChotDoan) return;
  const API = 'chotdoan-api.php';
  const STEPS = [
    { k: 'hd', b: 4, g: 'Cọc', t: 'Sale báo cọc', who: 'Sale', do: ['Gửi báo giá chốt, hợp đồng và ảnh phiếu cọc (có mã QR chuyển cọc)', 'Gửi chính sách, hướng dẫn, welcome pack', 'Nhận ảnh chuyển khoản của trường, ghi số tiền cọc bên dưới', 'Gửi link phương án mưa cho trường'] },
    { k: 'coc', b: 4, g: 'Cọc', t: 'Tài chính nhận cọc', who: 'Tài chính', do: ['Đối chiếu sao kê ngân hàng', 'Ghi sổ thu cọc, gắn mã đoàn'] },
    { k: 'cb', b: 5, g: 'Chuẩn bị', t: 'Vận hành chuẩn bị', who: 'Vận hành', do: [] },
    { k: 'ngay', b: 6, g: 'Ngày đón, cô ký', t: 'Vận hành đón đoàn', who: 'Vận hành', do: [] },
    { k: 'ky', b: 6, g: 'Ngày đón, cô ký', t: 'Cô ký biên bản', who: 'Cô giáo', do: ['Vận hành đưa cô quét mã QR', 'Cô đọc biên bản, ghi họ tên, ký bằng ngón tay'] },
    { k: 'tt', b: 7, g: 'Thu đủ', t: 'Thu phần còn lại', who: 'Vận hành → Tài chính', do: ['Vận hành: đưa mã QR chuyển khoản cho cô, báo số tiền đã thu', 'Tài chính: đối soát, ghi doanh thu thực tế, xác nhận đã thu đủ'] },
    { k: 'csk', b: 8, g: 'Chăm sóc, kết thúc', t: 'Sale chăm sóc', who: 'Sale', do: [] },
    { k: 'rv', b: 8, g: 'Chăm sóc, kết thúc', t: 'Cô review, kết thúc hợp đồng', who: 'Mọi bộ phận', do: ['Sale, Vận hành, Tài chính ghi các sự cố, vấn đề của đoàn (ghi luôn vào Sổ sự cố)', 'Sale gửi link review cho cô, cô chấm sao', 'Từ 3 sao trở xuống tự mở việc cho chị; cô review xong là kết thúc hợp đồng, hồ sơ khoá'] },
  ];
  // 19/12 chị chốt bộ 8 tên chung (hồ sơ khách và khung chốt đoàn): khung là bước 4–8
  const lab = (s) => `Bước ${s.b} · ${s.g}: ${s.t}`;
  const OWN = { hd: ['sale'], coc: ['tc'], cb: ['vh'], ngay: ['vh'], ky: ['vh'], tt: ['vh', 'tc'], csk: ['sale'], rv: ['sale', 'vh', 'tc'] };
  const PREP = [['ct', 'Gửi chương trình, lịch hoạt động cho trường', 'D-3'], ['food', 'Đặt đồ ăn với bếp: suất bé, suất cô, món chay, dị ứng', 'D-5'], ['hnv', 'Book đủ hoạt náo viên', 'D-5'], ['nvl', 'Mua, xuất kho nguyên vật liệu theo hoạt động', 'D-3'], ['goi', 'Gọi cô chốt lại sĩ số, giờ đến, dị ứng', 'D-3'], ['may', 'Kiểm tra máy móc, dụng cụ từng hoạt động', 'D-1'], ['xe', 'Báo nhà xe đường vào, phương án vào vườn', 'D-1']];
  const DAY = [['don', 'Đón đoàn, điểm danh, nhập số bé thực tế'], ['niem', 'Niêm phong mẫu thức ăn (lưu mẫu 24 giờ)'], ['an', 'Chia suất ăn, đối chiếu suất riêng'], ['xong', 'Kết thúc, thu hồi vật tư, đếm bé lên xe']];
  const CARE = [['d1', 'D+1 · Cảm ơn, gửi album ảnh cho cô'], ['d2', 'D+2 · Gửi link review'], ['d7', 'D+7 · Hỏi cảm nhận phụ huynh, có vấn đề thì ghi Sổ sự cố'], ['d30', 'D+30 · Hỏi lịch năm sau, mời chương trình mới']];
  const HD_CK = ['gui', 'cs', 'ck', 'mua'];
  // Mục tích từng việc theo bước (khoá lưu ở d.ck)
  const CKS = { hd: HD_CK, coc: ['sk', 'so'] };
  const ckMine = () => true;
  const ckAll = (r, k) => (CKS[k] || []).every((q) => (D(r, k).ck || {})[q]);
  const depHint = (x) => Math.round((x.total || 0) * 0.3 / 1000) * 1000;
  const SRC = { tu: 'Sale tự tìm', cu: 'Trường cũ quay lại', data: 'Từ data của vườn' };
  const BANKS = [['970436', 'Vietcombank'], ['970407', 'Techcombank'], ['970422', 'MB Bank'], ['970418', 'BIDV'], ['970415', 'VietinBank'], ['970405', 'Agribank'], ['970416', 'ACB'], ['970423', 'TPBank'], ['970432', 'VPBank'], ['970403', 'Sacombank']];
  const st = { rows: {}, roles: [], hnv: [], vuon: {}, drive: {}, photo: {}, sos: [], rates: { tu: 4, cu: 3, data: 2 }, csrf: '', loaded: false, inp: {}, keep: {}, open: {}, tool: {}, pick: '', busy: false, err: '' };
  try { st.open = JSON.parse(localStorage.getItem('cdOpen') || '{}') || {}; } catch (e) { st.open = {}; }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = (n) => Math.round(+n || 0).toLocaleString('vi-VN') + 'đ';
  const dmy = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (s || ''); };
  const at = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d:\d\d)/.exec(s || ''); return m ? `${m[4]} ${m[3]}/${m[2]}` : (s || ''); };
  const has = (r) => st.roles.includes('chi') || st.roles.includes(r);
  const chi = () => st.roles.includes('chi');
  const onlySale = () => st.roles.length === 1 && st.roles[0] === 'sale';
  const done = (r, k) => !!(r[k] && r[k].done);
  const cur = (r) => (STEPS.find((s) => !done(r, s.k)) || {}).k || '';
  const D = (r, k) => (r[k] && r[k].d) || {};

  async function call(body, get) {
    const r = await fetch(API + (get ? '?op=list' : ''), get ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': st.csrf || window.CSRF || '' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lời lạ (mã ' + r.status + ')' }));
    if (!j.ok) throw new Error(j.error || 'Lỗi');
    return j;
  }
  async function load() { const j = await call(null, true); Object.assign(st, { rows: j.rows || {}, arch: j.arch || {}, roles: j.roles || [], hnv: j.hnv || [], vuon: j.vuon || {}, drive: j.drive || {}, photo: j.photo || {}, sos: j.sos || [], rates: j.rates || st.rates, csrf: j.csrf || st.csrf, loaded: true }); }
  // Bấm nhanh nhiều ô liền: xếp hàng gửi lần lượt, không bỏ lần bấm nào (trước đây đang gửi thì bỏ qua, ô tự nhảy về)
  let actQ = Promise.resolve();
  function act(body, okMsg) { const p = actQ.then(() => actNow(body, okMsg)); actQ = p.catch(() => {}); return p; }
  async function actNow(body, okMsg) {
    st.busy = true;
    try { const j = await call(body); if (j.row) st.rows[body.cid] = j.row; if (j.hnv) st.hnv = j.hnv; if (j.vuon) st.vuon = j.vuon; if (okMsg) flash(okMsg); return j; }
    catch (e) { flash(e.message, true); throw e; }
    finally { st.busy = false; paint(); tell(); }
  }
  function tell() { try { window.dispatchEvent(new CustomEvent('chotdoan:rows', { detail: st.rows })); } catch (e) { /* */ } }
  function flash(t, bad) { let el = document.getElementById('cdFlash'); if (!el) { el = document.createElement('div'); el.id = 'cdFlash'; document.body.appendChild(el); } el.textContent = t; el.className = bad ? 'bad' : ''; el.style.display = 'block'; clearTimeout(flash.t); flash.t = setTimeout(() => { el.style.display = 'none'; }, 3500); }

  // Tiền: tổng theo báo giá, ước theo số bé thực tế, cọc, Vận hành thu tại vườn
  // est: máy chủ tính (cd_est trong app/chotdoan.php), trang chỉ hiện để không có hai cách tính lệch nhau
  function money(r) {
    const m = r.meta || {}, plan = +m.kids || 0, kids = +D(r, 'ngay').kids || plan, total = +m.total || 0;
    const est = r.est != null ? +r.est : total, dep = +((r.coc && r.coc.info && r.coc.info.amt) || D(r, 'hd').amt || (r.hd && r.hd.info && r.hd.info.amt) || 0);
    const paid = +D(r, 'tt').paid || 0, rev = +D(r, 'tt').rev || est;
    const sb = r.sb || null;
    return { plan: sb ? +sb.base.kids || plan : plan, kids, total, quote: sb ? +sb.base.total || 0 : total, est, dep, paid, rev, bill: sb && sb.st === 'ok' && sb.way === 'min' ? +sb.bill : 0, wait: !!sb && sb.st === 'wait', remain: Math.max(0, rev - dep - paid) };
  }
  const rate = (r) => { const c = r.com || {}; return c.adj != null && c.adj !== '' ? +c.adj : +(st.rates[c.src || (r.meta || {}).src || 'tu'] || 4); };

  /* ---------- VietQR (chuẩn NAPAS): app ngân hàng nào cũng quét được ---------- */
  let qrLib = null;
  function needQr() { if (window.qrcode || qrLib) return; qrLib = document.createElement('script'); qrLib.src = 'assets/qrcode.js'; qrLib.onload = paint; document.head.appendChild(qrLib); }
  function qrSvg(text) { if (!window.qrcode) { needQr(); return '<div class="cd-empty">Đang tải mã QR…</div>'; } const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag(4, 2); }
  function crc(t) { let c = 0xFFFF; for (let k = 0; k < t.length; k++) { c ^= t.charCodeAt(k) << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
  const tlv = (i, v) => i + String(v.length).padStart(2, '0') + v;
  function vietqr(amt, memo) {
    const v = st.vuon || {}, acc = String(v.acc || '').replace(/\D/g, '');
    if (!acc) return chi() ? vuonForm('Chưa có số tài khoản nhận tiền của vườn. Chị điền một lần ở đây, lần sau mã QR tự hiện.') : '<div class="cd-empty">Chưa có số tài khoản nhận tiền của vườn. Nhờ chị điền ở “Thông tin vườn”.</div>';
    const p = tlv('00', '01') + tlv('01', '12') + tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', v.bank || '970436') + tlv('01', acc)) + tlv('02', 'QRIBFTTA')) + tlv('53', '704') + tlv('54', String(Math.round(amt))) + tlv('58', 'VN') + tlv('62', tlv('08', memo)) + '6304';
    const bk = (BANKS.find((b) => b[0] === v.bank) || [, ''])[1];
    return `<div class="cd-qr">${qrSvg(p + crc(p))}<div><b class="cd-big">${vnd(amt)}</b><br>${esc(bk)} · ${esc(acc)}${v.own ? '<br>' + esc(v.own) : ''}<br>Nội dung: <b>${esc(memo)}</b><br><small>Quét bằng app ngân hàng, số tiền và nội dung tự điền.</small></div></div>`;
  }
  function vuonForm(note) { const v = st.vuon || {}; return `<div class="cd-panel">${note ? `<p class="cd-sm"><b>${esc(note)}</b></p>` : ''}<div class="cd-f cd-g3"><label>Địa chỉ vườn<input id="cdVa" value="${esc(v.addr || '')}"></label><label>Hotline<input id="cdVh" value="${esc(v.hot || '')}"></label><label>Ngân hàng<select id="cdVb">${BANKS.map(([b, n]) => `<option value="${b}"${(v.bank || '970436') === b ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Số tài khoản<input id="cdVc" inputmode="numeric" value="${esc(v.acc || '')}"></label><label>Chủ tài khoản<input id="cdVo" value="${esc(v.own || '')}"></label></div><button class="cd-btn" data-cd="vuonSave">Lưu thông tin vườn</button><p class="cd-sm">In trên mọi phiếu và dùng cho mã QR chuyển khoản. Chuyển thử 1.000đ trước khi gửi cho trường.</p></div>`; }
  const ttQr = (cid, way, amt) => way === 'Chuyển khoản' ? (amt > 0 ? vietqr(amt, memoOf(cid, 'CON LAI')) : '<p class="cd-sm">Ghi số tiền cần thu để tạo mã QR.</p>') : '';
  const memoOf = (cid, tail) => String(cid).replace(/[^A-Za-z0-9]/g, '').slice(-10).toUpperCase() + ' ' + tail;

  /* ---------- Xuất file (chị dặn 22:18: không in, chỉ xuất file): ảnh PNG có logo, thông tin vườn; tự lưu tủ hồ sơ + thư mục Drive của trường ---------- */
  const FILE_STEP = { bep: 'cb', lich: 'cb', pc: 'cb', dat: 'cb', nvl: 'cb', bb: 'ky', thu: 'tt', pt: 'tt', coc: 'hd' };
  async function inlineImgs(html) {
    const urls = [...new Set([...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^data:/.test(u)))];
    for (const u of urls) { try { const b = await (await fetch(u.replace(/&amp;/g, '&'), { credentials: 'same-origin' })).blob(); const d = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(b); }); html = html.split('src="' + u + '"').join('src="' + d + '"'); } catch (e) { /* bỏ ảnh không lấy được */ } }
    return html;
  }
  async function toPng(inner, W) {
    const wrap = `<div xmlns="http://www.w3.org/1999/xhtml" style="font:15px/1.5 Arial,sans-serif;color:#2b1d1a;background:#fffdf8;padding:24px 28px;width:${W}px;box-sizing:border-box">${inner}</div>`;
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:-9999px;top:0'; probe.innerHTML = wrap; document.body.appendChild(probe);
    const H = Math.ceil(probe.firstChild.getBoundingClientRect().height) + 4; probe.remove();
    const xml = new XMLSerializer().serializeToString(new DOMParser().parseFromString(wrap, 'text/html').body.firstChild);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`);
    await img.decode().catch(() => {});
    const cv = document.createElement('canvas'), k = 2; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0);
    return cv.toDataURL('image/png');
  }
  const DOC_CSS = '<style>.xd table{width:100%;border-collapse:collapse;margin:6px 0}.xd td,.xd th{border-bottom:1px solid #e6dccf;padding:6px;text-align:left;vertical-align:top;font-size:14px}.xd th{color:#7a6b63;font-size:13px}.xd h3{color:#6b3f1d}.xd svg{width:170px;height:170px}.xd .cd-qr{display:flex;gap:14px;align-items:center;margin-top:10px}.xd pre{font:15px/1.6 Arial,sans-serif;white-space:pre-wrap}</style>';
  async function exportDoc(title, body, r, step, quiet) {
    r = r || {}; const m = r.meta || {}, cid = r._cid || '';
    flash('Đang xuất file…'); await qrReady(); const logo = await logoData();
    const info = `<table style="margin-bottom:12px"><tr><td style="width:150px;color:#7a6b63">Mã đoàn (Booking ID)</td><td><b>${esc(cid)}</b></td></tr><tr><td style="color:#7a6b63">Đoàn</td><td><b>${esc(m.name || '')}</b></td></tr><tr><td style="color:#7a6b63">Ngày, giờ</td><td>${m.date ? dmy(m.date) : 'Chưa chốt'}${m.from ? ' · ' + esc(m.from) + (m.to ? '–' + esc(m.to) : '') : ''}</td></tr>${m.prog ? `<tr><td style="color:#7a6b63">Chương trình</td><td>${esc(m.prog)}</td></tr>` : ''}<tr><td style="color:#7a6b63">Sĩ số</td><td>${esc(m.kids || 0)} bé${m.teachers ? ' · ' + esc(m.teachers) + ' thầy cô' : ''}</td></tr></table>`;
    const inner = DOC_CSS + '<div class="xd">' + vuonHead(logo, title.toUpperCase(), '') + info + await inlineImgs(body) + `<p style="margin-top:16px;font-size:12px;color:#7a6b63">Xuất từ noibo Vườn Của Ngoại · ${new Date().toLocaleString('vi-VN')}</p></div>`;
    let url; try { url = await toPng(inner, 760); } catch (e) { return flash('Máy này chưa tạo được file', true); }
    const name = title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50) + '-' + String(m.name || cid).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 30) + '.png';
    if (!quiet) { const a = document.createElement('a'); a.download = name; a.href = url; document.body.appendChild(a); a.click(); a.remove(); }
    try { const j = await call({ op: 'file', cid, step: step || 'cb', name: title, img: url }); if (j.drive) st.drive[cid] = j.drive; if (quiet) return true; flash('Đã xuất file, lưu vào hồ sơ trường' + (j.drive ? ' và thư mục Drive' : ' (lên Drive ở đợt gửi kế)')); }
    catch (e) { flash((quiet ? 'Phiếu mới' : 'Đã tải file về máy, nhưng') + ' chưa lưu được vào hồ sơ trường: ' + e.message, true); }
  }
  const TIME0 = /^\s*(\d{1,2}):(\d\d)\s*[·\-–:]?\s*/;
  const sched = (r) => { const d = D(r, 'cb'); if (Array.isArray(d.sched) && d.sched.length) return d.sched.map((x) => ({ ...x, t: String(x.t || '').replace(TIME0, '') }));
    const acts = ((r.meta || {}).acts || []).map((a) => { const m = TIME0.exec(String(a)); return { t: String(a).replace(TIME0, ''), at: m ? +m[1] * 60 + +m[2] : null }; });
    const L = acts.map((a, i) => { const nx = acts.slice(i + 1).find((y) => y.at != null && a.at != null && y.at > a.at); const same = acts.filter((y) => y.at != null && y.at === a.at).length || 1; return { t: a.t, m: nx ? Math.max(5, Math.round((nx.at - a.at) / same / 5) * 5) : 30, h: [] }; });
    if (!L.length || !/đón đoàn/i.test(L[0].t)) L.unshift({ t: 'Đón đoàn, điểm danh', m: 20, h: [] });
    if (!/tổng kết|lên xe/i.test(L[L.length - 1].t)) L.push({ t: 'Tổng kết, đếm bé, lên xe', m: 20, h: [] });
    // Lịch mặc định kết thúc đúng giờ hẹn của đoàn (chạy thử 19/12: đặt tới 15:00 mà lịch ra 15:20): bớt dần từ cuối, mỗi mục còn tối thiểu 10 phút
    const e = /(\d{1,2}):(\d\d)/.exec((r.meta || {}).to || ''), end = e ? +e[1] * 60 + +e[2] : 0;
    if (end) { let over = startMin(r) + L.reduce((a, x) => a + x.m, 0) - end;
      for (let i = L.length - 1; over > 0 && i >= 0; i--) { const cut = Math.min(over, Math.max(0, L[i].m - 10)); L[i].m -= cut; over -= cut; } }
    return L; };
  const hm = (x) => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
  const startMin = (r) => { const m = /(\d{1,2}):(\d\d)/.exec((r.meta || {}).from || ''); return m ? +m[1] * 60 + +m[2] : 480; };
  const hName = (id) => (st.hnv.find((h) => h.id === id) || {}).name || id;
  async function matGen(r) {
    const s = await (await fetch('vanhanh-bang-api.php?a=supply', { credentials: 'same-origin' })).json();
    if (!s || !s.ok) throw new Error('supply');
    const m = (r.meta || {}), kids = +m.kids || 0, fold = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
    const names = Object.entries(s.names || {}).map(([c, n]) => [c, fold(n)]);
    // Tên trong lịch đoàn thường khác tên trong Định mức ("Cho gà vịt ăn" là "Chăm sóc động vật"): tra thêm theo từ khoá → mã hoạt động
    const ALIAS = [[/ga vit|dong vat|cho ca an/, 'VCN-HD-007'], [/bat ca/, 'VCN-HD-001'], [/trung ga|lum trung|nhat trung/, 'VCN-HD-008'], [/chau rau/, 'VCN-HD-044'], [/binh tuoi/, 'VCN-HD-045'],
      [/dong que|van dong|lien hoan/, 'VCN-HD-002'], [/dan gian/, 'VCN-HD-009'], [/keo bong/, 'VCN-HD-011'], [/da bao/, 'VCN-HD-010'], [/\bnam\b/, 'VCN-HD-003'], [/trong lua|cay lua/, 'VCN-HD-004'],
      [/hai trai|trai cay/, 'VCN-HD-005'], [/tranh cat/, 'VCN-HD-012'], [/sen da/, 'VCN-HD-013'], [/xa phong/, 'VCN-HD-014'], [/heo dat/, 'VCN-HD-015'], [/\bdieu\b/, 'VCN-HD-016'],
      [/tui vai|tui mau/, 'VCN-HD-017'], [/banh kep/, 'VCN-HD-018'], [/banh hinh/, 'VCN-HD-019'], [/la dua/, 'VCN-HD-020'], [/non la/, 'VCN-HD-021'], [/gom/, 'VCN-HD-022'], [/nen thom|lam nen/, 'VCN-HD-023'],
      [/nhuom/, 'VCN-HD-024'], [/banh cay/, 'VCN-HD-025'], [/la mit/, 'VCN-HD-026'], [/banh it/, 'VCN-HD-027'], [/phuc linh/, 'VCN-HD-028'], [/khoai/, 'VCN-HD-042'], [/nong cu|xay gao|sang gao|gia gao|hat lua/, 'VCN-HD-041'],
      [/ghep the/, 'VCN-HD-043'], [/tranh nong trai/, 'VCN-HD-046'], [/nguoi rom/, 'VCN-HD-047'], [/xeng/, 'VCN-HD-048'], [/bang ten/, 'VCN-HD-049'], [/hat gao|to tranh/, 'VCN-HD-050'], [/da lon/, 'VCN-HD-051'],
      [/banh duc/, 'VCN-HD-052'], [/son mai/, 'VCN-HD-054'], [/quat/, 'VCN-HD-055'], [/\btre\b/, 'VCN-HD-053'], [/trung thu/, 'VCN-HD-057'], [/cong nong/, 'VCN-HD-034'], [/rau/, 'VCN-HD-006']];
    const find = (t) => { t = fold(t); if (!t) return ''; const hit = names.find(([, n]) => n === t) || names.find(([, n]) => n.length > 3 && (t.includes(n) || n.includes(t)));
      if (hit) return hit[0]; const al = ALIAS.find(([re, c]) => re.test(t) && (s.bom || {})[c]); return al ? al[1] : ''; };
    const need = {}, src = {}, miss = [];
    const add = (code, q, a) => ((s.bom || {})[code] || []).forEach((l) => { const k = l.per === 'nhom' ? Math.ceil(q / 10) : l.per === 'doan' ? 1 : q; need[l.m] = (need[l.m] || 0) + l.q * k; (src[l.m] = src[l.m] || new Set()).add(a); });
    const items = [];
    // Chỉ tính nguyên vật liệu của hoạt động (chị dặn 18/12); món ăn do bếp lo theo phiếu bếp
    const acts = sched(r).map((x) => x.t).filter((t) => !/^(đón đoàn|tổng kết|ăn trưa|nghỉ trưa|chơi tự do)/i.test(t));
    (acts.length ? acts : (m.acts || [])).forEach((a) => items.push([a, kids]));
    items.forEach(([a, q]) => { const c = find(a); if (c) add(c, q, a); else miss.push(a); });
    const rows = Object.entries(need).map(([id, q]) => { const mt = (s.mats || {})[id] || {}; return { a: [...src[id]].join(', '), n: mt.name || id, q: Math.round(q * 100) / 100, u: mt.u || '', m: id, have: +((s.qty || {})[id] || 0), auto: 1 }; });
    return { rows, miss };
  }
  function bepText(r) {
    const m = r.meta || {}, x = money(r), d = D(r, 'cb'); let t = startMin(r), eat = '';
    sched(r).forEach((s) => { if (!eat && /(suất|bữa|ăn|cơm)\s*(trưa|xế|chiều)|^ăn\b|bữa ăn/i.test(s.t)) eat = hm(t); t += +s.m || 0; }); // 'Cho gà vịt ăn' không phải giờ ra món
    const L = ['PHIẾU GỬI BẾP · VƯỜN CỦA NGOẠI', 'Đoàn: ' + (m.name || r._cid), 'Ngày: ' + (m.date ? dmy(m.date) : '…') + (eat ? ' · ra món lúc ' + eat : m.from ? ' · đoàn đến ' + m.from : ''),
      'Suất bé: ' + (x.kids || m.kids || 0) + (m.kidMeal ? ' × ' + m.kidMeal : ''), 'Suất thầy cô: ' + (m.teachers || 0) + (m.adultMeal ? ' × ' + m.adultMeal : '')];
    if (+m.parents) L.push('Suất phụ huynh: ' + m.parents);
    // Menu món theo báo giá Sale chốt (chị dặn 19/12: phiếu bếp phải có menu món)
    L.push('MENU MÓN:');
    if (m.kidMeal) L.push('- Thực đơn bé: ' + m.kidMeal + ' × ' + (x.kids || m.kids || 0) + ' suất');
    if (m.adultMeal) L.push('- Suất thầy cô: ' + m.adultMeal + ' × ' + (m.teachers || 0) + ' suất');
    (m.menu || []).forEach((t) => L.push('- ' + t));
    if (!m.kidMeal && !m.adultMeal && !(m.menu || []).length) L.push('- Sale chưa chọn món: mở hồ sơ đoàn ở Phòng Sale để cập nhật món.');
    if (m.diet) L.push('Ăn riêng (chay, dị ứng): ' + m.diet);
    if (m.special) L.push('Yêu cầu riêng: ' + [...new Set(String(m.special).split(' · '))].join(' · '));
    if (d.bepNote) L.push('Ghi thêm: ' + d.bepNote);
    L.push('Nhớ lấy mẫu lưu, niêm phong 24 giờ.');
    return L.join('\n');
  }
  function bepImg(r) {
    const lines = bepText(r).split('\n'), c = document.createElement('canvas'), W = 900, lh = 46;
    c.width = W; c.height = 120 + lines.length * lh; const g = c.getContext('2d');
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#6e2b2b'; g.fillRect(0, 0, W, 90);
    g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.fillText(lines[0], 32, 58);
    g.fillStyle = '#2b1d1a'; lines.slice(1).forEach((l, i) => { g.font = (i < 4 ? 'bold ' : '') + '28px Arial'; g.fillText(l, 32, 140 + i * lh, W - 64); });
    const a = document.createElement('a'); a.download = 'phieu-bep-' + String((r.meta || {}).name || 'doan').replace(/\s+/g, '-') + '.png'; a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  }
  const timed = (r) => { let t = startMin(r); return sched(r).map((s) => { const a = t; t += +s.m || 0; return { ...s, at: hm(a) }; }); };
  // Lịch HNV xen kẽ (chị dặn 19/12: lịch giống nhau 100% thì không chạy chương trình được). Giữ cố định đón đoàn, ăn, nghỉ, tổng kết;
  // các hoạt động còn lại xoay vòng theo thứ tự bạn trong đoàn: bạn 1 bắt đầu hoạt động 1, bạn 2 bắt đầu hoạt động 2…
  const FIXED = /^(đón|chào|khai mạc|ăn|suất|bữa|nghỉ|tổng kết|bế mạc|chơi tự do|tập trung|lên xe|về)/i;
  // Duy góp ý 19/12 (GY-261219-160558), chị duyệt 21/12: sáng chỉ xoay vòng trò chơi, vận động; workshop chỉ làm buổi chiều và xoay vòng riêng.
  // Ranh giới sáng/chiều: mục ăn trưa, nghỉ trưa đầu tiên; không có thì 12:00. Chương trình không có buổi chiều thì giữ như cũ.
  const WS_RE = /workshop|lam banh|\bbanh\b|\bve\b|to tranh|to mau|tranh |gom|nen thom|lam nen|xa phong|dieu|la dua|nhuom|keo bong|da bao|sen da|heo dat|chau|binh tuoi|nguoi rom|xeng|bang ten|khoe tay|son mai|\bquat\b|long den|thu cong/;
  const fold0 = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  const isWs = (t) => !FIXED.test(String(t || '')) && WS_RE.test(fold0(t));
  const LUNCH = /(ăn|bữa|suất|nghỉ)\s*trưa/i;
  // Chỉ số mục đầu tiên thuộc buổi chiều trong danh sách L (bắt đầu lúc t0)
  const pmIdx = (L, t0) => { const li = L.findIndex((y) => LUNCH.test(y.t)); if (li >= 0) return li; let t = t0; for (let i = 0; i < L.length; i++) { if (t >= 720) return i; t += +L[i].m || 0; } return L.length; };
  const rot = (r, k) => { const L = sched(r).map((y) => ({ t: y.t, m: +y.m || 30, ...(y.n ? { n: y.n } : {}) })), mv = L.map((y, i) => (FIXED.test(y.t) ? -1 : i)).filter((i) => i >= 0);
    const cut = pmIdx(L, startMin(r)), am = mv.filter((i) => i < cut), pm = mv.filter((i) => i > cut || (i === cut && !LUNCH.test(L[i].t)));
    const spin = (a, n) => (a.length ? a.map((_, j) => a[(j + n) % a.length]) : a), out = L.slice();
    if (!pm.length || !am.length) { if (mv.length < 2 || !k) return L; const pick = spin(mv.map((i) => L[i]), k); mv.forEach((i, j) => { out[i] = pick[j]; }); return out; }
    // Workshop dồn về buổi chiều, trò chơi lên buổi sáng; mỗi buổi xoay vòng riêng theo thứ tự bạn
    const acts = mv.map((i) => L[i]), W = acts.filter((y) => isWs(y.t)), G = acts.filter((y) => !isWs(y.t));
    const pmA = W.slice(0, pm.length), amA = G.slice(0, am.length);
    const rest = G.slice(am.length).concat(W.slice(pm.length)); // phần dư khi số mục mỗi buổi không khớp
    while (pmA.length < pm.length && rest.length) pmA.push(rest.shift());
    while (amA.length < am.length && rest.length) amA.push(rest.shift());
    const a1 = spin(amA, k || 0), p1 = spin(pmA, k || 0); am.forEach((i, j) => { out[i] = a1[j]; }); pm.forEach((i, j) => { out[i] = p1[j]; });
    return out; };
  // Workshop nằm buổi sáng (chỉ khi chương trình có buổi chiều): trả các mục để báo đỏ
  const wsAm = (r, L) => { const t0 = startMin(r), cut = pmIdx(L, t0); let t = t0; const out = [];
    const hasPm = L.some((y, i) => i >= cut && !FIXED.test(y.t)); if (!hasPm) return out;
    L.forEach((y, i) => { if (i < cut && isWs(y.t)) out.push({ i, t: y.t, at: hm(t) }); t += +y.m || 0; }); return out; };
  const hIdx = (r, id) => Math.max(0, (D(r, 'cb').hnv || []).indexOf(id));
  const planT = (r, id) => { let t = startMin(r); return (((D(r, 'cb').plan || {})[id]) || rot(r, hIdx(r, id))).map((y) => { const a0 = t; t += +y.m || 0; return { ...y, at: hm(a0) }; }); };
  // Duy góp ý 19/12: 2 nhóm không được trùng một hoạt động trong cùng khung giờ. Trả danh sách chỗ trùng giữa các hoạt náo viên.
  const clash = (r) => { const ids = D(r, 'cb').hnv || [], seen = {}, out = [];
    ids.forEach((id) => { let t = startMin(r); (((D(r, 'cb').plan || {})[id]) || rot(r, hIdx(r, id))).forEach((y) => { const a = t, b = t + (+y.m || 0); t = b; if (FIXED.test(y.t)) return;
      const k = String(y.t).trim().toLowerCase(); (seen[k] = seen[k] || []).forEach((o) => { if (o.id !== id && a < o.b && o.a < b) out.push({ t: y.t, at: hm(Math.max(a, o.a)), x: o.id, y: id }); }); seen[k].push({ id, a, b }); }); });
    return out; };
  function schedTable(r, only) {
    const d = D(r, 'cb'), ids = only ? [only] : (d.hnv || []), nm = (id) => id + (hName(id) !== id ? ' · ' + hName(id) : '');
    let h = ids.length ? ids.map((id) => { const L = planT(r, id); return `<h3 style="font-size:15px;margin:14px 0 6px">${esc(nm(id))}</h3><table><tr><th>Giờ</th><th>Hoạt động</th><th>Phút</th><th>Nội dung, lưu ý</th></tr>` + L.map((y) => `<tr><td>${esc(y.at)}</td><td><b>${esc(y.t)}</b></td><td>${+y.m || 0}</td><td>${esc(y.n || '')}</td></tr>`).join('') + '</table>'; }).join('')
      : '<table><tr><th>Giờ</th><th>Hoạt động</th><th>Phút</th></tr>' + timed(r).map((y) => `<tr><td>${esc(y.at)}</td><td><b>${esc(y.t)}</b></td><td>${+y.m || 0}</td></tr>`).join('') + '</table><p>Chưa xếp hoạt náo viên.</p>';
    if (d.planNote) h += `<p><b>Lưu ý chung:</b> ${esc(d.planNote)}</p>`;
    const acts = only ? planT(r, only).map((y) => y.t) : null;
    const mat = (d.mat || []).filter((y) => !acts || acts.some((t) => String(y.a || '').includes(t)));
    if (mat.length) h += '<h3 style="font-size:15px;margin:16px 0 6px">Nguyên vật liệu theo hoạt động</h3><table><tr><th>Hoạt động</th><th>Nguyên vật liệu</th><th>Số lượng</th></tr>' + mat.map((y) => `<tr><td>${esc(y.a || '')}</td><td>${esc(y.n || '')}</td><td>${esc(y.q || '')} ${esc(y.u || '')}</td></tr>`).join('') + '</table>';
    return h;
  }
  const lines = (m) => { const mo = m.money || {}; return (mo.up || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${vnd(b)}</td></tr>`).join('') + (mo.off || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${+b ? '− ' + vnd(b) : 'tặng kèm'}</td></tr>`).join(''); };
  const PRINTS = {
    bep: ['Phiếu gửi bếp', (r) => '<pre style="font:16px/1.6 Arial,sans-serif;white-space:pre-wrap">' + esc(bepText(r).split('\n').slice(1).join('\n')) + '</pre>'],
    lich: ['Lịch hoạt động, phân công hoạt náo viên', (r) => schedTable(r, '')],
    pc: ['Phân công hoạt náo viên', (r) => { const ids = D(r, 'cb').hnv || []; return ids.length ? '<table><tr><th>Mã</th><th>Tên</th><th>SĐT</th><th>Lịch hoạt động</th></tr>' + ids.map((id) => { const h = st.hnv.find((x) => x.id === id) || {}; return `<tr><td>${esc(id)}</td><td>${esc(h.name || '')}</td><td>${esc(h.phone || '')}</td><td>${planT(r, id).map((y) => esc(y.at + ' ' + y.t + ' (' + (+y.m || 0) + ' phút)')).join('<br>')}</td></tr>`; }).join('') + '</table>' : '<p>Chưa xếp hoạt náo viên.</p>'; }],
    dat: ['Phiếu đặt nguyên vật liệu', (r) => { const L = (D(r, 'cb').mat || []).map((y) => ({ ...y, need: Math.max(0, Math.round(((+y.q || 0) - (y.have == null ? 0 : +y.have)) * 100) / 100) })).filter((y) => y.need > 0);
      return L.length ? '<table><tr><th>Mã</th><th>Nguyên vật liệu</th><th>Cho hoạt động</th><th>Cần</th><th>Kho có</th><th>Cần đặt</th></tr>' + L.map((y) => `<tr><td>${esc(y.m || '')}</td><td>${esc(y.n)}</td><td>${esc(y.a)}</td><td>${esc(y.q)} ${esc(y.u)}</td><td>${esc(y.have ?? 0)}</td><td><b>${esc(y.need)} ${esc(y.u)}</b></td></tr>`).join('') + '</table><p>Hàng về thì Vận hành lập phiếu nhập ở Phòng Vận hành › Kho › Nhập để kho cộng số.</p>' : '<p>Kho đủ nguyên vật liệu cho đoàn, không cần đặt thêm.</p>'; }],
    nvl: ['Phiếu xuất nguyên vật liệu', (r) => { const L = D(r, 'cb').mat || []; return L.length ? '<table><tr><th>Hoạt động</th><th>Nguyên vật liệu</th><th>Số lượng</th></tr>' + L.map((x) => `<tr><td>${esc(x.a || '')}</td><td>${esc(x.n || '')}</td><td>${esc(x.q || '')} ${esc(x.u || '')}</td></tr>`).join('') + '</table>' : '<p>Chưa có danh sách nguyên vật liệu.</p>'; }],
    bb: ['Biên bản nhận đoàn', (r) => { const d = D(r, 'ngay'), k = r.ky || {}; return `<table><tr><td>Số bé thực tế</td><td><b>${esc(k.kids || d.kids || (r.meta || {}).kids || '')}</b></td></tr><tr><td>Thầy cô</td><td><b>${esc((r.meta || {}).teachers || '')}</b></td></tr><tr><td>Thức ăn niêm phong lúc</td><td><b>${esc(d.niem || '')}</b></td></tr><tr><td>Số suất đã giao</td><td><b>${esc(d.por || '')}</b></td></tr></table>` + (k.done ? `<p>Đại diện nhà trường: <b>${esc((k.d || {}).name || '')}</b> · ký lúc ${esc(at(k.at))} · ${esc((k.d || {}).ver || '')}</p><img alt="Chữ ký" style="max-width:240px" src="${location.origin + location.pathname.replace(/[^/]*$/, '')}ky.php?img=1&c=${encodeURIComponent(r._cid)}">` : '<p>Chờ cô ký.</p>'); }],
    thu: ['Phiếu thu · mã QR chuyển khoản', (r) => { const x = money(r); return `<p>Tổng theo ${x.kids} bé: <b>${vnd(x.rev)}</b> · đã cọc ${vnd(x.dep)} · còn lại <b>${vnd(Math.max(0, x.rev - x.dep))}</b></p>` + vietqr(Math.max(0, x.rev - x.dep), memoOf(r._cid, 'CON LAI')); }],
    pt: ['Phiếu thanh toán', (r) => { const x = money(r), cid = r._cid, m = r.meta || {}, need = Math.max(0, x.rev - x.dep - (x.paid && D(r, 'tt').rep ? x.paid : 0));
      const way = (document.getElementById('cdPw-' + cid) || {}).value || D(r, 'tt').way || 'Chuyển khoản', amt = +((document.getElementById('cdPa-' + cid) || {}).value ?? need) || 0, left = Math.max(0, x.rev - x.dep - amt);
      const day = (m.date || '').split('-').reverse().join('/'), acts = (m.acts || []).join(', ');
      return `<table><tr><td>Mã hồ sơ</td><td>${esc(cid)}</td></tr><tr><td>Đoàn</td><td><b>${esc(m.name || '')}</b></td></tr><tr><td>Ngày đón</td><td>${esc(day)}${m.from ? ' · ' + esc(m.from) + (m.to ? '–' + esc(m.to) : '') : ''}</td></tr>`
        + `${m.prog ? `<tr><td>Chương trình</td><td>${esc(m.prog)}</td></tr>` : ''}${acts ? `<tr><td>Hoạt động</td><td>${esc(acts)}</td></tr>` : ''}<tr><td>Liên hệ</td><td>${esc(m.contact || '')}</td></tr><tr><td>Sale phụ trách</td><td>${esc(m.owner || '')}</td></tr></table>`
        + `<table><tr><td>Sĩ số báo giá</td><td>${x.plan} bé${m.teachers ? ' · ' + esc(m.teachers) + ' thầy cô' : ''}</td></tr><tr><td>Tổng theo báo giá</td><td>${vnd(x.quote)}</td></tr><tr><td>Số bé thực tế${done(r, 'ky') ? ' (cô đã ký)' : ''}</td><td><b>${x.kids}</b> bé</td></tr>${x.bill ? `<tr><td>Số bé tính tiền (tối thiểu)</td><td><b>${x.bill}</b> bé</td></tr>` : ''}${lines(m)}`
        + `<tr><td>Tổng phải thanh toán</td><td><b>${vnd(x.rev)}</b></td></tr><tr><td>Đã cọc</td><td>− ${vnd(x.dep)}</td></tr>`
        + `<tr><td><b>Thanh toán lần này</b> (${esc(way)})</td><td><b style="font-size:20px">${vnd(amt)}</b></td></tr><tr><td>Còn lại sau thanh toán</td><td><b>${vnd(left)}</b>${left ? '' : ' · đã thanh toán đủ'}</td></tr></table>`
        + (way === 'Chuyển khoản' && amt > 0 ? vietqr(amt, memoOf(cid, 'CON LAI')) : way === 'Tiền mặt' ? '<p>Thanh toán tiền mặt tại vườn.</p>' : '')
        + '<table style="margin-top:28px"><tr><td style="text-align:center;width:50%">Đại diện nhà trường<br><br><br>____________________</td><td style="text-align:center">Vườn Của Ngoại<br><br><br>____________________</td></tr></table>'; }],
    coc: ['Phiếu cọc · mã QR chuyển cọc', (r) => { const x = money(r); return `<p>Tạm tính ${x.plan} bé: <b>${vnd(x.quote)}</b> · số tiền cọc <b>${vnd(x.dep)}</b></p>` + vietqr(x.dep, memoOf(r._cid, 'COC')); }],
  };

  /* ---------- Ảnh phiếu cọc: gọn như ảnh báo giá, đủ thông tin vườn, mã QR chuyển cọc ---------- */
  let logoUrl = '';
  async function logoData() { if (logoUrl) return logoUrl; try { const b = await (await fetch('assets/logo.png', { credentials: 'same-origin' })).blob(); logoUrl = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(b); }); } catch (e) { logoUrl = ''; } return logoUrl; }
  async function qrReady() { if (window.qrcode) return; needQr(); for (let i = 0; i < 40 && !window.qrcode; i++) await new Promise((ok) => setTimeout(ok, 100)); }
  // Đầu phiếu: logo bên trái, thông tin vườn sát góc phải (tên vườn, khu trải nghiệm giáo dục, website + số điện thoại)
  function vuonHead(logo, title, sub) { const v = st.vuon || {}, web = String(v.web || 'vuoncuangoai.com').replace(/^https?:\/\//, '');
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:14px;padding-bottom:10px;border-bottom:3px solid #6e2b2b">${logo ? `<img src="${logo}" style="width:72px;height:auto">` : '<span></span>'}<div style="text-align:right;line-height:1.4"><b style="font-size:20px;color:#6e2b2b">Vườn Của Ngoại</b><div style="font-size:13px;color:#7a6b63">Khu trải nghiệm giáo dục<br>${esc(web)}${v.hot ? ' · ' + esc(v.hot) : ''}</div></div></div>
      <h4 style="margin:14px 0 4px;font-size:21px;color:#6b3f1d;text-align:center">${esc(title)}</h4>${sub ? `<p style="margin:0 0 10px;text-align:center;font-size:13px;color:#7a6b63">${esc(sub)}</p>` : ''}`; }
  // Ảnh phiếu cọc mới nhất luôn hiện sẵn ở bước 1 (chị dặn 21:58); số cọc hay báo giá đổi thì tự vẽ lại
  const cocRow = (r) => (r.sb ? Object.assign({}, r, { meta: Object.assign({}, r.meta, r.sb.base), sb: null, est: null, ngay: null }) : r); // phiếu cọc giữ số lúc chốt
  st.zero = {}; st.coc = {}; const cocKey = (r0) => { const r = cocRow(r0), x = money(r), m = r.meta || {}; return [x.dep, x.total, x.plan, m.date, m.from, m.to, m.teachers, m.prog, m.name, m.contact, m.phone, JSON.stringify(m.money || '')].join('|'); };
  function cocShow(cid, r) { const c = st.coc[cid];
    if (!c || c.key !== cocKey(r)) { if (!(c && c.busy)) { st.coc[cid] = { key: cocKey(r), busy: 1 }; setTimeout(() => cocImg(cid).catch(() => {}).then(() => { const z = st.coc[cid]; if (z && z.busy) { st.coc[cid] = { key: z.key, html: '' }; const o = document.getElementById('cdCi-' + cid); if (o) o.innerHTML = ''; } }), 0); } return '<div class="cd-empty">Đang tạo ảnh phiếu cọc mới nhất…</div>'; }
    return c.html || ''; }
  async function cocImg(cid) {
    const r = cocRow(Object.assign({ _cid: cid }, st.rows[cid] || {})), m = r.meta || {}, x = money(r), v = st.vuon || {}, key = cocKey(r);
    const dep = x.dep || depHint(x), acc = String(v.acc || '').replace(/\D/g, '');
    if (!acc) return flash('Chưa có số tài khoản của vườn, nhờ chị điền ở “Thông tin vườn”', true);
    await qrReady(); const logo = await logoData();
    const bk = (BANKS.find((b) => b[0] === (v.bank || '970436')) || [, ''])[1], memo = memoOf(cid, 'COC');
    const qrRaw = (() => { const p = tlv('00', '01') + tlv('01', '12') + tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', v.bank || '970436') + tlv('01', acc)) + tlv('02', 'QRIBFTTA')) + tlv('53', '704') + tlv('54', String(Math.round(dep))) + tlv('58', 'VN') + tlv('62', tlv('08', memo)) + '6304'; return qrSvg(p + crc(p)).replace('<svg ', '<svg style="width:190px;height:190px" '); })();
    const W = 640, row = (a, b, big) => `<tr><td style="padding:6px 4px;border-bottom:1px solid #eadfcd;color:#7a6b63">${a}</td><td style="padding:6px 4px;border-bottom:1px solid #eadfcd;text-align:right;${big ? 'font-size:20px;color:#6e2b2b;' : ''}font-weight:700">${b}</td></tr>`;
    const head = vuonHead(logo, 'PHIẾU ĐẶT CỌC', 'Mã hồ sơ ' + cid);
    const mo = m.money || null, up = (mo && mo.up) || [], off = (mo && mo.off) || [];
    const line = (a, b, st2) => `<tr><td style="padding:5px 4px;border-bottom:1px solid #eadfcd;${st2 || ''}">${a}</td><td style="padding:5px 4px;border-bottom:1px solid #eadfcd;text-align:right;white-space:nowrap;${st2 || ''}">${b}</td></tr>`;
    const tot = x.total || (mo ? (+mo.sub || 0) - (+mo.totOff || 0) : 0);
    const cost = up.length ? up.map(([a, b]) => line(esc(a), vnd(b))).join('') + line('<b>Tạm tính</b>', '<b>' + vnd(mo.sub) + '</b>')
      + (off.length ? line('<b style="color:#3d7a4a">Ưu đãi</b>', '') + off.map(([a, b]) => line('&nbsp;&nbsp;' + esc(a), b ? '−' + vnd(b) : 'tặng kèm', 'color:#3d7a4a')).join('') + line('Tổng ưu đãi', '−' + vnd(mo.totOff), 'color:#3d7a4a') : '')
      : (tot ? line('Tạm tính theo báo giá', vnd(tot)) : '');
    const body = `${head}
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:10px">${row('Đơn vị', esc(m.name || ''))}${m.contact ? row('Đầu mối', esc(m.contact) + (m.phone ? ' · ' + esc(m.phone) : '')) : ''}${row('Ngày đón', esc(m.date ? dmy(m.date) : 'Chưa chốt') + (m.from ? ' · ' + esc(m.from) + (m.to ? '–' + esc(m.to) : '') : ''))}${m.prog ? row('Chương trình', esc(m.prog)) : ''}${row('Sĩ số', (x.plan || 0) + ' bé' + (m.teachers ? ' · ' + esc(m.teachers) + ' thầy cô' : ''))}</table>
      <p style="margin:8px 0 2px;font-weight:700;color:#6b3f1d">Chi phí</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${cost}${tot ? line('<b>Tổng cộng</b>', '<b>' + vnd(tot) + '</b>', 'font-size:16px') : ''}${row('Số tiền đặt cọc', vnd(dep), 1)}${tot ? row('Còn lại thanh toán ngày đi', vnd(Math.max(0, tot - dep))) : ''}</table>
      <div style="display:flex;gap:16px;align-items:center;margin-top:14px;padding:12px;background:#fff7e6;border-radius:10px"><div style="background:#fff;padding:4px">${qrRaw}</div><div style="font-size:14px;line-height:1.55"><b>Chuyển cọc: ${vnd(dep)}</b><br>Quét mã bằng app ngân hàng, số tiền và nội dung tự điền.<br>Ngân hàng: <b>${esc(bk)}</b><br>Số tài khoản: <b>${esc(acc)}</b>${v.own ? '<br>Chủ tài khoản: <b>' + esc(v.own) + '</b>' : ''}<br>Nội dung: <b>${esc(memo)}</b></div></div>
      <p style="margin:12px 0 0;font-size:12px;color:#7a6b63">Lập ngày ${new Date().toLocaleDateString('vi-VN')}${m.owner ? ' · Sale phụ trách: ' + esc(m.owner) : ''}. Vườn xác nhận giữ chỗ khi nhận đủ tiền cọc.</p>`;
    let url; try { url = await toPng(body, W); } catch (e) { return flash('Máy này chưa tạo được ảnh', true); }
    const name = 'Phieu-coc-' + String(m.name || cid).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) + '.png';
    const html = `<div class="cd-panel"><p class="cd-sm"><b>Ảnh phiếu cọc mới nhất</b> (lập lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}) · bấm giữ để lưu, hoặc tải về rồi gửi Zalo cho trường${x.dep ? '' : '. Chưa ghi số cọc nên đang lấy 30% tạm tính'}.</p><img src="${url}" alt="Ảnh phiếu cọc" style="max-width:100%;border:1px solid #eadfcd;border-radius:8px"><p><a class="cd-btn" href="${url}" download="${esc(name)}">⬇ Tải ảnh</a> <button class="cd-btn ghost" data-cd="cocSave" data-c="${esc(cid)}">📁 Lưu vào hồ sơ trường, Drive</button></p></div>`;
    st.coc[cid] = { key, html, url }; const out = document.getElementById('cdCi-' + cid); if (out) out.innerHTML = html;
    if (cocKey(st.rows[cid] || {}) !== key) paint(); // ngày, sĩ số vừa đổi trong lúc vẽ thì vẽ lại
  }
  const printBtns = (cid, keys) => '<div class="cd-tools">' + keys.map((k) => `<button class="cd-btn ghost" data-cd="print" data-p="${k}" data-c="${esc(cid)}">📄 Xuất file ${esc(PRINTS[k][0].toLowerCase())}</button>`).join('') + '</div>';

  /* ---------- Ảnh chụp (Vận hành): lưu tủ hồ sơ trường ---------- */
  const phs = (r, k, key) => ((D(r, k).ph || {})[key] || []);
  const phBtn = (cid, k, key, label, dis) => `<label class="cd-btn ghost cd-ph${dis ? ' dis' : ''}">📷 ${esc(label)}<input type="file" accept="image/*" capture="environment" data-cd="photo" data-c="${esc(cid)}" data-k="${k}" data-key="${key}" hidden${dis ? ' disabled' : ''}></label>`;
  const phList = (r, k, key) => { const L = phs(r, k, key); return L.length ? '<div class="cd-phs">' + L.map((x) => `<a href="${esc(x.u)}" target="_blank" rel="noopener"><img src="${esc(x.u)}" alt="Ảnh ${esc(at(x.at))}"></a>`).join('') + '</div>' : ''; };
  async function shrink(file) { const url = URL.createObjectURL(file); try { const img = new Image(); img.src = url; await img.decode(); const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.82); } finally { URL.revokeObjectURL(url); } }

  /* ---------- Ô tích nhận trách nhiệm ---------- */
  function tick(cid, k, label, dis, part) {
    return `<label class="cd-so${dis ? ' dis' : ''}"><input type="checkbox" data-cd="done" data-c="${esc(cid)}" data-k="${k}"${part ? ` data-part="${part}"` : ''}${dis ? ' disabled' : ''}><span><b>${esc(label)}</b><small>Tích vào là bộ phận của bạn xác nhận xong và chịu trách nhiệm phần này. Bộ phận sau sẽ nhận việc ngay.${dis ? ' Làm xong các mục trên mới tích được.' : ''}</small></span></label>`;
  }
  const DEPT = { hd: 'Sale', coc: 'Tài chính', cb: 'Vận hành', ngay: 'Vận hành', tt: 'Tài chính', csk: 'Sale', rv: 'Sale' };
  const resp = (s, k) => s && s.done ? `<p class="cd-resp">✓ ${esc(DEPT[k] || s.by || '')} · ${esc(at(s.at))} · chịu trách nhiệm phần này</p>` : '';
  const box = (cid, k, key, on, label, dis) => `<label class="cd-ck"><input type="checkbox" data-cd="sub" data-c="${esc(cid)}" data-k="${k}" data-key="${key}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span>${label}</span></label>`;

  /* ---------- Huỷ phiếu cọc / huỷ đoàn hoàn cọc (chị dặn 22:18) ---------- */
  function cancelBox(cid, r) {
    if (!(has('sale') || chi()) || done(r, 'tt')) return '';
    const paid = done(r, 'coc'), x = money(r);
    return `<details class="cd-more cd-cancel"><summary>${paid ? '↩ Trường huỷ đoàn, hoàn cọc' : '✕ Huỷ phiếu cọc'}</summary><p class="cd-sm">${paid ? 'Tài chính đã nhận cọc ' + vnd(x.dep) + '. Huỷ đoàn thì ghi số tiền hoàn theo hợp đồng; Tài chính nhận việc hoàn tiền trong Task OS. Hồ sơ lượt này đóng lại, xem lại ở mục đã khoá.' : 'Trường chưa chuyển cọc hoặc phiếu lập sai. Huỷ thì lượt chốt đoàn này đóng lại; làm lại thì tạo phiếu cọc mới.'}</p>`
      + `<div class="cd-f ${paid ? 'cd-g3' : ''}"><label>Lý do<input id="cdCw-${esc(cid)}" placeholder="${paid ? 'Vd: trường đổi kế hoạch, báo trước 10 ngày' : 'Vd: trường chưa chốt, lập lại phiếu'}"></label>${paid ? `<label>Số tiền hoàn cho trường<input id="cdCa-${esc(cid)}" type="number" step="1000" min="0" value="${esc(x.dep)}"></label>` : ''}</div>`
      + `<button class="cd-btn danger" data-cd="cancel" data-c="${esc(cid)}" data-kind="${paid ? 'hoan' : 'huy'}">${paid ? 'Huỷ đoàn, hoàn cọc' : 'Huỷ phiếu cọc'}</button></details>`;
  }
  /* ---------- Phần bấm của từng bước ---------- */
  // Khách trường (có bé) gọi "cô"; khách đoàn người lớn, công ty gọi "anh/chị" (chị dặn 19/12: mẫu hợp cả 2 dạng khách)
  function khach(r) { const m = r.meta || {}, sch = (+m.kids || 0) > 0 || /trường|mầm non|tiểu học|thcs|lớp/i.test(m.name || '');
    return sch ? { sch, ai: 'trường', Ai: 'Cô', co: 'cô', nguoi: 'các bé' } : { sch, ai: 'khách đoàn', Ai: 'Anh/chị', co: 'anh/chị', nguoi: 'cả đoàn' }; }
  function rvMsg(r, link) { const m = r.meta || {}, k = khach(r), ph = st.photo[r._cid] || '';
    return `Dạ Vườn Của Ngoại cảm ơn ${k.co} và ${k.nguoi} đã ghé vườn${m.date ? ' ngày ' + dmy(m.date) : ''}.` + (ph ? `\nẢnh của đoàn vườn để ở đây, ${k.co} xem và tải về giúp vườn nha: ${ph}` : '') + `\n${k.Ai} dành 1 phút chấm sao, góp ý cho vườn ở link này giúp vườn với ạ: ${link}\nVườn cảm ơn ${k.co} nhiều ạ!`; }
  function photoMsg(r, who) { const m = r.meta || {}, k = khach(r), ph = st.photo[r._cid] || '';
    return who === 'hnv' ? `Các bạn hoạt náo viên đoàn ${m.name || ''}${m.date ? ' ngày ' + dmy(m.date) : ''}: bỏ hết ảnh, video của đoàn vào thư mục này giúp chị trong hôm nay nha (chọn ảnh đẹp, rõ mặt bé, không chụp lúc bé ăn): ${ph}`
      : `Dạ Vườn Của Ngoại gửi ${k.co} thư mục ảnh của đoàn${m.date ? ' ngày ' + dmy(m.date) : ''}: ${ph}\n${k.Ai} xem, tải ảnh về; ${k.co} có ảnh đẹp thì bỏ thêm vào cùng thư mục giúp vườn nha. Cảm ơn ${k.co} ạ!`; }
  // Bước 8: thư mục ảnh đoàn trên Drive, ai có link cũng xem và thêm ảnh; Sale và Vận hành đều thấy
  function photoBox(cid, r) { const ph = st.photo[cid] || '', can = has('sale') || has('vh'), k = khach(r);
    if (!ph) return `<div class="cd-panel"><p class="cd-sm"><b>📷 Thư mục ảnh đoàn</b></p>${can ? `<p><button class="cd-btn" data-cd="photoFolder" data-c="${esc(cid)}">📁 Tạo thư mục ảnh đoàn trên Drive</button></p><p class="cd-sm cd-mut">Tạo một lần, Sale và Vận hành đều thấy link. Ai có link cũng xem và bỏ ảnh vào được.</p>` : '<p class="cd-sm cd-mut">Sale hoặc Vận hành tạo thư mục ảnh.</p>'}</div>`;
    return `<div class="cd-panel"><p class="cd-sm"><b>📷 Thư mục ảnh đoàn</b> · ai có link cũng xem và thêm ảnh</p><p><a class="cd-btn ghost" href="${esc(ph)}" target="_blank" rel="noopener">📁 Mở thư mục ảnh</a> `
      + (has('vh') ? `<button class="cd-btn" data-cd="copy" data-v="${esc(photoMsg(r, 'hnv'))}" data-ok="Đã chép tin, dán vào nhóm Zalo hoạt náo viên">Chép tin gửi hoạt náo viên</button> ` : '')
      + (has('sale') ? `<button class="cd-btn" data-cd="copy" data-v="${esc(photoMsg(r, 'kh'))}" data-ok="Đã chép tin, dán vào Zalo gửi ${esc(k.ai)}">Chép tin gửi ${esc(k.ai)}</button>` : '')
      + `</p><p class="cd-sm cd-mut">Vận hành gửi hoạt náo viên bỏ ảnh vào; Sale gửi ${esc(k.ai)} xem, tải ảnh.</p></div>`; }
  // SOS (chị dặn 19/12): cần Founder vào xử lý thì bấm, hiện ở Hôm nay của chị, ghi Founder OS
  function sosBox(cid) { const open = (st.sos || []).filter((x) => x.cid === cid), my = ['sale', 'vh', 'tc'].filter(has), DN = { sale: 'Sale', vh: 'Vận hành', tc: 'Tài chính' };
    return open.map((x) => `<div class="cd-sos"><b>🆘 SOS đang chờ chị</b> · ${esc(x.dept)} · ${esc(at(x.at))}<br>${esc(x.t)}${chi() ? `<div class="cd-f"><input id="cdSf-${esc(x.code)}" placeholder="Chị xử lý thế nào (không bắt buộc)"></div><button class="cd-btn" data-cd="sosDone" data-code="${esc(x.code)}">Đã xử lý</button>` : ''}</div>`).join('')
      + (my.length ? `<details class="cd-more cd-sosf"><summary>🆘 SOS gọi Founder</summary><p class="cd-sm">Chuyện cần chị vào xử lý ngay. Chị thấy ở Hôm nay, ghi vào Founder OS.</p><div class="cd-f cd-g3"><label>Bộ phận<select id="cdSd-${esc(cid)}">${my.map((x) => `<option value="${x}">${DN[x]}</option>`).join('')}</select></label><label style="grid-column:span 2">Chuyện gì<input id="cdSt-${esc(cid)}" placeholder="Vd: cô đòi đổi ngày sát giờ, bếp không kịp"></label></div><button class="cd-btn danger" data-cd="sos" data-c="${esc(cid)}">Gửi SOS cho chị</button></details>` : ''); }
  /* ---------- Điều hành xác nhận số bé (chị dặn 29/12) ---------- */
  const SBW = { real: 'Tính đúng số bé thực tế, giữ đơn giá đã chốt', table: 'Tính số bé thực tế theo bảng giá', keep: 'Giữ nguyên số tiền Sale đã chốt', min: 'Tính theo số bé tối thiểu' };
  function kidsBox(cid, r) {
    if (!r.meta) return '';
    const x = money(r), sb = r.sb, m = r.meta, can = has('vh') && !done(r, 'tt') && (chi() || !(done(r, 'ky') || D(r, 'tt').rep));
    let h = `<div class="cd-panel cd-kb${x.wait ? ' wait' : ''}"><p class="cd-sm"><b>👧 Số bé: ${x.kids}</b>${sb ? ` · Sale chốt ${x.plan} · xác nhận ${esc(at(sb.at))}` : ' · theo báo giá, Vận hành chưa xác nhận'}</p>`;
    if (x.wait) h += `<p class="cd-sm cd-red"><b>Hóa đơn đang dừng: ${esc(sb.why)}.</b> ${chi() ? 'Chị chọn cách tính tiền:' : 'Chờ chị chọn cách tính tiền. Bếp, hoạt náo viên vẫn làm theo ' + x.kids + ' bé.'}</p>`
      + (chi() ? '<div class="cd-kbo">' + Object.entries(sb.opts || {}).map(([w, v]) => `<button class="cd-btn ghost" data-cd="kidsOk" data-c="${esc(cid)}" data-w="${w}"><b>${vnd(v)}</b><small>${esc(SBW[w])}${w === 'table' ? ' (' + vnd((m.tiers || {})[[120, 80, 50, 30].find((q) => x.kids >= q)] || 0) + '/bé)' : ''}</small></button>`).join('') + '</div>'
        + `<div class="cd-kbr"><label>Hoặc tính theo số bé tối thiểu<input id="cdKm-${esc(cid)}" type="number" min="${x.kids}" max="${x.plan}" placeholder="${x.kids} đến ${x.plan}"></label><button class="cd-btn ghost" data-cd="kidsOk" data-c="${esc(cid)}" data-w="min">Dùng số này</button></div>` : '');
    else if (sb) h += `<p class="cd-sm">Tổng tiền <b>${vnd(x.est)}</b>${x.est !== x.quote ? ' (báo giá ' + vnd(x.quote) + ')' : ''} · còn thu <b>${vnd(Math.max(0, x.est - x.dep))}</b>${sb.okBy ? '<br>Chị đã chọn: ' + esc(SBW[sb.way]) + (x.bill ? ' (' + x.bill + ' bé)' : '') : ''}</p>${x.kids !== x.plan ? '<p class="cd-sm cd-mut">Phiếu bếp đã đổi theo số mới, nhớ gửi lại cho bếp.</p>' : ''}`;
    if (can) h += `<div class="cd-kbr"><label>Số bé chính xác<input id="cdKn-${esc(cid)}" type="number" min="1" inputmode="numeric" value="${x.kids}"></label><button class="cd-btn" data-cd="kids" data-c="${esc(cid)}">Xác nhận số bé</button></div>`;
    return h + '</div>';
  }
  function kyBody(cid, r, isCur) {
    const bbLink = r.ky && r.ky.doc ? `<p><a class="cd-btn ghost" href="${esc(r.ky.doc)}" target="_blank" rel="noopener">🖼 Ảnh biên bản đã ký (tủ hồ sơ trường)</a></p>` : '';
    if (onlySale()) return done(r, 'ky') ? `<p>Cô đã ký · ${esc(r.ky.kids || '')} bé đã xác nhận</p>` + bbLink : '';
    if (done(r, 'ky')) return PRINTS.bb[1](Object.assign({ _cid: cid }, r)) + bbLink + printBtns(cid, ['bb']);
    if (!isCur) return '';
    const link = st.tool['ky:' + cid], coPh = phs(r, 'ky', 'co').length;
    if (has('vh') && !link) return `<p class="cd-sm"><b>Bước 1.</b> Chụp ảnh cô (người đại diện trường ký biên bản), ảnh lưu vào tủ hồ sơ của trường cùng biên bản.</p><div class="cd-f cd-in">${phBtn(cid, 'ky', 'co', coPh ? 'Chụp lại ảnh cô' : 'Chụp ảnh cô')}${phList(r, 'ky', 'co')}</div>`
      + `<p class="cd-sm"><b>Bước 2.</b> Tạo mã QR, cô quét bằng điện thoại của cô, đọc biên bản rồi ký. Ký xong, ảnh biên bản tự vào tủ hồ sơ của trường.</p>` + (coPh ? `<button class="cd-btn" data-cd="link" data-c="${esc(cid)}" data-kind="ky">Tạo mã QR cho cô ký</button>` : '<p class="cd-sm cd-mut">Chụp ảnh cô trước rồi mới tạo mã QR.</p>');
    return phList(r, 'ky', 'co') + `<p>Vận hành tạo mã QR, cô quét bằng điện thoại của cô, đọc biên bản rồi ký. Link dùng 1 lần, hết hạn sau 2 ngày. Ký xong, ảnh biên bản tự vào tủ hồ sơ của trường và Lịch sử tư vấn ở Customer OS.</p>`
      + (link ? `<div class="cd-qr">${qrSvg(link)}<div><small>Hoặc gửi link qua Zalo:</small><br><input type="text" readonly value="${esc(link)}" onclick="this.select()"><br><button class="cd-btn ghost" data-cd="copy" data-v="${esc(link)}">Chép link</button></div></div>` : (has('vh') ? `<button class="cd-btn" data-cd="link" data-c="${esc(cid)}" data-kind="ky">Tạo mã QR cho cô ký</button>` : '<p class="cd-sm">Chờ Vận hành tạo mã QR cho cô.</p>'));
  }
  function body(cid, r, k, isCur) {
    const x = money(r), m = r.meta || {};
    if (k === 'hd') {
      if (!has('sale')) return '';
      const d = D(r, 'hd'), ck = d.ck || {}, allCk = HD_CK.every((q) => ck[q]);
      return `<div class="cd-f"><label>Số tiền cọc trường đã chuyển<input type="number" min="0" step="1000" data-cd="val" data-c="${esc(cid)}" data-k="hd" data-key="amt" value="${esc(d.amt || x.dep || '')}" placeholder="${x.total ? 'Gợi ý 30%: ' + vnd(depHint(x)) : 'Ghi số tiền'}"${isCur ? '' : ' disabled'}></label></div>`
        + `<p class="cd-sm">Cọc: <b>${x.dep ? vnd(x.dep) : 'chưa ghi số tiền'}</b>${x.total ? ' · tạm tính ' + vnd(x.total) : ''}</p>`
        + `<div class="cd-tools">${/customer-sale/.test(location.pathname) ? `<button class="cd-btn ghost" data-act="deposit" data-cid="${esc(cid)}">🧾 Tạo phiếu cọc</button>` : ''}<button class="cd-btn ghost" data-cd="cocImg" data-c="${esc(cid)}">🖼 Tạo lại ảnh phiếu cọc</button></div><div id="cdCi-${esc(cid)}">${cocShow(cid, r)}</div>`
        + (isCur ? tick(cid, 'hd', 'Đã gửi hợp đồng, phiếu cọc, chính sách và báo cọc cho Tài chính', !(allCk && x.dep)) + (allCk && x.dep ? '' : `<p class="cd-sm cd-mut">Còn thiếu: ${[allCk ? '' : 'tích đủ các mục ở trên', x.dep ? '' : 'ghi số tiền cọc'].filter(Boolean).join(', ')}.</p>`) : '')
        + cancelBox(cid, r);
    }
    if (k === 'coc') return has('tc') && isCur ? `<p>Sale báo cọc <b>${vnd(x.dep)}</b>${r.coc && r.coc.info && r.coc.info.how ? ' · ' + esc(r.coc.info.how) : ''}. Đối chiếu sao kê trước khi tích.</p>` + tick(cid, 'coc', 'Đã đối chiếu sao kê, nhận đủ tiền cọc', !ckAll(r, 'coc')) + (ckAll(r, 'coc') ? '' : '<p class="cd-sm cd-mut">Tích đủ 2 mục ở trên mới xác nhận được.</p>') : '';
    if (k === 'cb') {
      const d = D(r, 'cb'), ids = d.hnv || [], need = Math.max(1, Math.ceil((x.kids || 0) / 25));
      // Chị dặn 29/12: không cần tích đủ từng mục, bấm chuẩn bị xong là mọi mục tính hoàn thành. Bấm xong vẫn bổ sung được hoạt náo viên, lịch, NVL tới khi xong ngày đón.
      const fin = done(r, 'cb'), on = (q) => fin || (q === 'hnv' ? ids.length >= need || (chi() && (d.prep || {}).hnv) : (d.prep || {})[q]);
      const left = PREP.filter(([q]) => !on(q)).length;
      const lock = !isCur && !chi() && !(has('vh') && fin && !done(r, 'ngay'));
      const T = st.tool[cid] || '';
      const head = `<p class="cd-sm">Đoàn ${x.kids} bé, ${esc(m.teachers || 0)} thầy cô · cọc đã đóng <b>${vnd(x.dep)}</b>${m.special ? ' · <b>Yêu cầu riêng:</b> ' + esc([...new Set(String(m.special).split(' · '))].join(' · ')) : ''}</p>`
      const chk = PREP.map(([q, t, due]) => box(cid, 'cb', 'prep.' + q, on(q), `${esc(t)}${q === 'hnv' ? ` <small class="cd-mut">(đã xếp ${ids.length}/${need})</small>` : ''} <span class="cd-tag">${due}</span>`, fin || (q === 'hnv' ? (lock || !chi()) : lock))).join('')
      const tools = (has('vh') ? '<p class="cd-sm" style="margin:2px 0 6px"><b>Bấm để làm từng phần:</b></p><div class="cd-tools cd-big">' + [['hnv', '👥 Hoạt náo viên, lịch hoạt động (' + ids.length + '/' + need + ')'], ['bep', '🍲 Phiếu gửi bếp'], ['nvl', '🧺 Nguyên vật liệu'], ['in', '📄 Xuất file']].map(([t, n]) => `<button class="cd-btn cd-tl${T === t ? '' : ' ghost'}" data-cd="tool" data-c="${esc(cid)}" data-t="${t}">${n}</button>`).join('') + '</div>' : '<p class="cd-sm cd-mut">Lịch hoạt động, hoạt náo viên, phiếu bếp, nguyên vật liệu do Vận hành làm.</p>');
      let h = '';
      if (!has('vh') && T) { /* Sale, Tài chính không mở công cụ Vận hành */ }
      else if (T === 'bep') h += `<div class="cd-panel"><p class="cd-sm">Phiếu gửi bếp tự lấy từ báo giá Sale chốt và lịch hoạt động. Ghi thêm nếu cần, rồi chép tin nhắn gửi Zalo bếp hoặc xuất file (tự lưu vào hồ sơ trường).</p><pre class="cd-bep">${esc(bepText(Object.assign({ _cid: cid }, r)))}</pre><div class="cd-f"><label>Ghi thêm cho bếp<input data-cd="val" data-c="${esc(cid)}" data-k="cb" data-key="bepNote" value="${esc(d.bepNote || '')}" placeholder="Ví dụ: dọn ở nhà lá, ra món lúc 11:00"></label></div><div class="cd-tools"><button class="cd-btn" data-cd="bepCopy" data-c="${esc(cid)}">Chép tin nhắn</button><button class="cd-btn ghost" data-cd="print" data-p="bep" data-c="${esc(cid)}">📄 Xuất file phiếu bếp</button></div></div>`;
      if (!has('vh')) {}
      else if (T === 'hnv' || T === 'lich') {
        // Mỗi hoạt náo viên một tab, chỉnh lịch hoạt động riêng của bạn đó (chị dặn 18/12 22:18)
        const P = d.plan || {}, pick = ids.includes(st.tool['pt:' + cid]) ? st.tool['pt:' + cid] : ids[0] || '', free = st.hnv.filter((y) => y.active !== false && !ids.includes(y.id));
        h += `<div class="cd-panel"><p class="cd-sm">Cần ít nhất <b>${need}</b> hoạt náo viên (1 bạn cho 25 bé)${ids.length < need && !lock ? ` · đang thiếu <b>${need - ids.length}</b> <button class="cd-btn ghost" data-cd="hreq" data-c="${esc(cid)}" data-n="${need - ids.length}">📣 Yêu cầu Nhân sự tìm thêm ${need - ids.length} bạn</button>` : ''}. Mỗi bạn một tab: bấm tab để xem, chỉnh lịch hoạt động của riêng bạn đó (tên hoạt động, số phút, nội dung, lưu ý). Lịch tự ghi về Operation OS tab “Phân công HNV”.</p>`
          + `<div class="cd-ptabs">${ids.map((id) => `<button class="cd-ptab${id === pick ? ' on' : ''}" data-cd="ptab" data-c="${esc(cid)}" data-id="${esc(id)}">${esc(id)} · ${esc(hName(id))}<small>${(P[id] || []).length || sched(r).length} hoạt động</small></button>`).join('')}`
          + (() => { const sig = ids.map((id) => planSig(P[id] || rot(r, ids.indexOf(id)))), dup = ids.filter((id, i) => sig.indexOf(sig[i]) !== i), cl = clash(r), wa = ids.map((id) => [id, wsAm(r, P[id] || rot(r, ids.indexOf(id)))]).filter((x) => x[1].length);
            return (wa.length ? `<p class="cd-sm" style="color:#b23a35;font-weight:700">⚠ Workshop đang xếp buổi sáng: ${wa.map(([id, L]) => esc(hName(id) + ' (' + L.map((y) => y.at + ' ' + y.t).join(', ') + ')')).join('; ')}. Workshop chỉ làm buổi chiều, sáng chỉ xoay trò chơi. Bấm “Xếp lịch xen kẽ” để máy tự dời, hoặc dùng ↑↓ đưa xuống sau giờ ăn trưa.</p>` : '') + (cl.length ? `<p class="cd-sm" style="color:#b23a35;font-weight:700">⚠ ${cl.length} chỗ hai nhóm trùng hoạt động cùng giờ: ${cl.slice(0, 6).map((c) => esc(c.at + ' ' + c.t + ' (' + hName(c.x) + ', ' + hName(c.y) + ')')).join('; ')}. Bấm “Xếp lịch xen kẽ” hoặc đổi lịch một bạn.</p>` : '') + (dup.length ? `<p class="cd-sm" style="color:#b23a35;font-weight:700">⚠ ${dup.map((id) => esc(hName(id))).join(', ')} có lịch giống hệt bạn khác, các nhóm sẽ dồn cùng một trạm.</p>` : '')
              + (ids.length > 1 && !lock ? `<p style="margin:4px 0"><button class="cd-btn" data-cd="prot" data-c="${esc(cid)}">🔄 Xếp lịch xen kẽ cho cả ${ids.length} bạn</button> <span class="cd-sm cd-mut">Sáng xoay vòng trò chơi, chiều xoay vòng workshop; mỗi bạn bắt đầu ở một hoạt động khác; giữ nguyên giờ đón, ăn, tổng kết.</span></p>` : ''); })()
          + (lock ? '' : `<span class="cd-padd"><select id="cdPh-${esc(cid)}" aria-label="Chọn hoạt náo viên"><option value="">＋ Thêm hoạt náo viên…</option>${free.map((y) => `<option value="${esc(y.id)}">${esc(y.id)} · ${esc(y.name)}${y.skill ? ' · ' + esc(y.skill) : ''}</option>`).join('')}</select><button class="cd-btn" data-cd="padd" data-c="${esc(cid)}">Thêm</button></span>`) + '</div>'
          + (free.length || lock ? '' : '<p class="cd-sm cd-mut">Đã xếp hết hoạt náo viên trong danh sách. Thêm người mới ở Phòng Nhân sự (tab Hoạt náo viên) hoặc ô bên dưới.</p>');
        if (pick) { const L = P[pick] || rot(r, ids.indexOf(pick)); let t0 = startMin(r); const hv = st.hnv.find((y) => y.id === pick) || {}, wsBad = new Set(wsAm(r, L).map((y) => y.i));
          h += `<div class="cd-pbox"><div class="cd-ph-h"><b>${esc(pick)} · ${esc(hv.name || '')}</b>${hv.phone ? ' · ' + esc(hv.phone) : ''}${P[pick] ? '' : ' <span class="cd-tag">đang theo lịch chương trình</span>'}${lock ? '' : ` <button class="cd-x" data-cd="prm" data-c="${esc(cid)}" data-id="${esc(pick)}">Bỏ bạn này khỏi đoàn</button>`}</div>`
            + L.map((y, i) => { const a0 = t0; t0 += +y.m || 0; return `<div class="cd-sr cd-sr2"${wsBad.has(i) ? ' style="border-color:#b23a35;background:#fdecea"' : ''}><span class="cd-t"${wsBad.has(i) ? ' style="color:#b23a35"' : ''}>${hm(a0)}<small>${+y.m || 0} phút</small>${wsBad.has(i) ? '<small>⚠ workshop buổi sáng</small>' : ''}</span><div>`
              + (lock ? `<b>${esc(y.t)}</b>${y.n ? `<p class="cd-sm">${esc(y.n)}</p>` : ''}` : `<input class="cd-an" value="${esc(y.t)}" data-cd="pname" data-c="${esc(cid)}" data-id="${esc(pick)}" data-i="${i}" aria-label="Tên hoạt động"><input class="cd-an" style="font-weight:400;margin-top:4px" value="${esc(y.n || '')}" data-cd="pnote" data-c="${esc(cid)}" data-id="${esc(pick)}" data-i="${i}" placeholder="Nội dung, cần lưu ý gì" aria-label="Nội dung, lưu ý">`
                + `<div class="cd-mv"><button data-cd="pmv" data-c="${esc(cid)}" data-id="${esc(pick)}" data-i="${i}" data-d="-1" aria-label="Lên">↑</button><button data-cd="pmv" data-c="${esc(cid)}" data-id="${esc(pick)}" data-i="${i}" data-d="1" aria-label="Xuống">↓</button><input type="number" min="5" step="5" value="${+y.m || 0}" data-cd="pmin" data-c="${esc(cid)}" data-id="${esc(pick)}" data-i="${i}" aria-label="Số phút"><button data-cd="pdel" data-c="${esc(cid)}" data-id="${esc(pick)}" data-i="${i}">Bỏ</button></div>`)
              + '</div></div>'; }).join('')
            + (lock ? '' : `<p><button class="cd-btn ghost" data-cd="pnew" data-c="${esc(cid)}" data-id="${esc(pick)}">＋ Thêm hoạt động</button></p>`)
            + `<p class="cd-sm">Kết thúc dự kiến <b>${hm(t0)}</b>${m.to ? ' · giờ hẹn ' + esc(m.to) : ''}</p></div>`; }
        else h += '<div class="cd-empty">Chưa có hoạt náo viên. Chọn ở ô “Thêm hoạt náo viên” phía trên.</div>';
        h += `<div class="cd-f cd-in"><label>Lưu ý chung cho hoạt náo viên đoàn này<input data-cd="val" data-c="${esc(cid)}" data-k="cb" data-key="planNote" value="${esc(d.planNote || '')}" placeholder="Ví dụ: có 2 bé dị ứng đậu phộng"${lock ? ' disabled' : ''}></label></div>`
          + (has('vh') && !lock ? `<details class="cd-more" data-keep="hnvadd:${esc(cid)}"${st.keep['hnvadd:' + cid] ? ' open' : ''}><summary>＋ Thêm hoạt náo viên mới chưa có trong danh sách</summary><div class="cd-f cd-g3"><label>Tên<input id="cdHn-${esc(cid)}" type="text" placeholder="Họ tên"></label><label>SĐT<input id="cdHp-${esc(cid)}" type="tel"></label><label>Kỹ năng<input id="cdHs-${esc(cid)}" type="text"></label></div><button class="cd-btn ghost" data-cd="hnvAdd" data-c="${esc(cid)}">＋ Thêm vào danh sách</button></details>` : '');
      }
      if (T === 'nvl') { const L = d.mat || [];
        h += `<div class="cd-panel"><p class="cd-sm">Nguyên vật liệu tự tính theo hoạt động của đoàn: cấu phần từng hoạt động trong Product OS × sĩ số (Phòng Sản phẩm chỉnh cấu phần), so với kho. Cột “Cần đặt” là phần phải order thêm; xuất file “Phiếu đặt nguyên vật liệu” gửi nơi bán, hàng về thì lập phiếu nhập ở Kho. Món ăn bếp lo theo phiếu bếp.</p>${lock ? '' : `<p><button class="cd-btn ghost" data-cd="matGen" data-c="${esc(cid)}">⚙ Tính lại theo hoạt động</button> <button class="cd-btn ghost" data-cd="print" data-p="dat" data-c="${esc(cid)}">📄 Xuất phiếu đặt nguyên vật liệu</button></p>`}`
          + (L.length ? '<div class="cd-scroll"><table><tr><th>Hoạt động</th><th>Nguyên vật liệu</th><th>Cần</th><th>Kho đang có</th><th>Cần đặt</th><th></th></tr>' + L.map((y, i) => `<tr><td>${esc(y.a)}</td><td>${esc(y.n)}</td><td>${esc(y.q)} ${esc(y.u)}</td><td>${y.have == null ? '' : esc(y.have)}</td><td>${y.have != null && y.have < +y.q ? `<b class="cd-red">${esc(Math.round((y.q - y.have) * 100) / 100)} ${esc(y.u)}</b>` : '<span class="cd-mut">đủ</span>'}</td><td>${lock ? '' : `<button class="cd-x" data-cd="rmm" data-c="${esc(cid)}" data-i="${i}" aria-label="Xoá">×</button>`}</td></tr>`).join('') + '</table></div>' : '<div class="cd-empty">Chưa có dòng nào.</div>')
          + (lock ? '' : `<div class="cd-f cd-g4"><label>Hoạt động<select id="cdMa">${((m.acts || []).concat(['Chung'])).map((a) => `<option>${esc(a)}</option>`).join('')}</select></label><label>Nguyên vật liệu<input id="cdMn" type="text"></label><label>Số lượng<input id="cdMq" type="number" step="any"></label><label>Đơn vị<input id="cdMu" type="text"></label></div><button class="cd-btn ghost" data-cd="addm" data-c="${esc(cid)}">+ Thêm dòng</button>`) + '</div>'; }
      if (T === 'in') h += '<div class="cd-panel">' + printBtns(cid, ['lich', 'pc', 'nvl', 'dat']) + (ids.length ? '<p class="cd-sm" style="margin:8px 0 4px"><b>Lịch riêng từng hoạt náo viên</b> (có logo, thông tin đoàn, hoạt động bạn đó dẫn, nguyên vật liệu). File xuất ra tự lưu vào thư mục Drive của trường:</p><div class="cd-tools">' + ids.map((id) => `<button class="cd-btn ghost" data-cd="print" data-p="h:${esc(id)}" data-c="${esc(cid)}">📄 ${esc(id)} · ${esc(hName(id))}</button>`).join('') + '</div>' : '') + '</div>';
      return head + (isCur ? kidsBox(cid, r) : '') + tools + h + '<p class="cd-sm" style="margin-top:10px"><b>Checklist chuẩn bị</b></p>' + chk + (isCur ? tick(cid, 'cb', 'Đã chuẩn bị xong, sẵn sàng đón đoàn', false) + (left ? `<p class="cd-sm cd-mut">Còn ${left} mục chưa tích. Bấm chuẩn bị xong thì các mục này tự tính là đã hoàn thành.</p>` : '') : '');
    }
    if (k === 'ngay') {
      const d = D(r, 'ngay'), t = d.t || {}, L = timed(r), pre = phs(r, 'ngay', 'anh').length;
      if (!isCur) return done(r, 'ngay') ? phList(r, 'ngay', 'anh') : '';
      // Checklist ngày đón đầy đủ (chị dặn 21:58): chụp ảnh trước giờ đón, từng hoạt động của hoạt náo viên xong, cô kiểm tra
      const items = [['anh', 'Chụp ảnh khu vực, dụng cụ trước khi đoàn đến'], ['don', 'Đón đoàn, điểm danh, nhập số bé thực tế']]
        .concat((D(r, 'cb').hnv || []).map((id) => ['h' + id.replace(/[^A-Za-z0-9]/g, ''), `${hName(id)} (${id}) đã dẫn xong ${planT(r, id).length} hoạt động theo lịch của bạn`]))
        .concat([['niem', 'Niêm phong mẫu thức ăn (lưu mẫu 24 giờ)'], ['an', 'Chia suất ăn, đối chiếu suất riêng'], ['co', 'Cô đã kiểm tra: sĩ số, suất ăn, hoạt động đã làm'], ['xong', 'Kết thúc, thu hồi vật tư, đếm bé lên xe']]);
      const okAll = items.every(([q]) => q === 'anh' ? pre && t.anh : t[q]);
      return `<p class="cd-sm"><b>Checklist ngày đón</b> · ${items.filter(([q]) => t[q]).length}/${items.length} mục</p>` + items.map(([q, label]) => box(cid, 'ngay', 't.' + q, t[q], esc(label), (q === 'anh' && !pre) || (q === 'don' && !d.kids))
        + (q === 'anh' ? `<div class="cd-f cd-in">${phBtn(cid, 'ngay', 'anh', pre ? 'Chụp thêm ảnh' : 'Chụp ảnh (bắt buộc trước khi tích)')}${phList(r, 'ngay', 'anh')}</div>` : '')
        + (q === 'don' ? kidsBox(cid, r) : '')
        + (q === 'niem' ? `<div class="cd-f cd-in"><label>Giờ niêm phong<input type="time" data-cd="val" data-c="${esc(cid)}" data-k="ngay" data-key="niem" value="${esc(d.niem || '')}"></label></div>` : '')
        + (q === 'an' ? `<div class="cd-f cd-in"><label>Số suất đã giao<input type="number" data-cd="val" data-c="${esc(cid)}" data-k="ngay" data-key="por" value="${esc(d.por || '')}"></label></div>` : '')).join('')
        + tick(cid, 'ngay', 'Đã xong ngày đón, sẵn sàng cho cô ký', !(okAll && d.niem && d.kids));
    }
    if (k === 'ky') {
      if (isCur && x.wait) return kidsBox(cid, r) + kyBody(cid, r, isCur);
      return kyBody(cid, r, isCur);
    }
    if (k === 'tt') {
      if (!isCur) return '';
      if (x.wait) return kidsBox(cid, r);
      const d = D(r, 'tt');
      const need = Math.max(0, x.est - x.dep), way0 = d.way || 'Chuyển khoản', amt0 = +(d.paid ?? need);
      if (!d.rep && has('vh')) return `<p>Đã cọc <b>${vnd(x.dep)}</b> · ước theo ${x.kids} bé thực tế <b>${vnd(x.est)}</b> · còn phải thu <b>${vnd(need)}</b></p>${x.est ? '' : '<p class="cd-sm cd-red">Đoàn chưa có báo giá trên noibo nên chưa biết tổng tiền. Hỏi Sale rồi ghi số tiền đã thu bên dưới.</p>'}`
        + `<div class="cd-f cd-g3"><label>Cô thanh toán<select id="cdPw-${esc(cid)}" data-cd="pw" data-c="${esc(cid)}">${['Chuyển khoản', 'Tiền mặt', 'Chưa thu'].map((w) => `<option${way0 === w ? ' selected' : ''}>${w}</option>`).join('')}</select></label><label>Số tiền thu<input id="cdPa-${esc(cid)}" data-cd="pa" data-c="${esc(cid)}" type="number" step="1000" value="${esc(amt0)}"></label></div>`
        + `<div id="cdQr-${esc(cid)}">${ttQr(cid, way0, amt0)}</div><p><button class="cd-btn ghost" data-cd="print" data-p="pt" data-c="${esc(cid)}">📄 Tạo phiếu thanh toán còn lại</button></p>`
        + tick(cid, 'tt', 'Đã thu như trên, báo Tài chính', false, 'vh');
      if (!d.rep) return '<p class="cd-sm">Chờ Vận hành báo số tiền thu tại vườn.</p>';
      const rep = `<p class="cd-resp">✓ Vận hành báo: ${esc(d.way || '')} ${vnd(d.paid)} · Vận hành · ${esc(at(d.rep.at))}</p>`;
      if (!has('tc')) return rep + '<p class="cd-sm">Chờ Tài chính đối soát.</p>';
      return rep + `<div class="cd-money"><div><small>Báo giá ${x.plan} bé</small><b>${vnd(x.quote)}</b></div><div><small>Đã cọc</small><b>${vnd(x.dep)}</b></div><div><small>Thu tại vườn</small><b>${vnd(x.paid)}</b></div><div><small>Còn lại</small><b class="cd-red">${vnd(Math.max(0, (+d.rev || x.est) - x.dep - x.paid))}</b></div></div>`
        + `<div class="cd-f cd-in"><label>Doanh thu thực tế (${x.kids} bé)<input type="number" step="1000" data-cd="val" data-c="${esc(cid)}" data-k="tt" data-key="rev" data-part="tc" value="${esc(d.rev || x.est)}"></label></div>` + printBtns(cid, ['thu'])
        + tick(cid, 'tt', 'Đã đối soát, đoàn đã thu đủ', false);
    }
    if (k === 'csk') {
      if (!has('sale') || !done(r, 'tt')) return '';
      const d = D(r, 'csk'), c = r.com || {};
      return `<div class="cd-panel"><p style="margin:0">Hoa hồng: <b>${vnd(c.amt || 0)}</b> <small>(${vnd(c.rev || 0)} doanh thu thực tế × ${esc(c.rate ?? rate(r))}% · ${esc(SRC[c.src || (r.meta || {}).src || 'tu'])}${c.adj != null ? ' · chị chỉnh riêng' : ''})</small></p>`
        + (chi() ? `<div class="cd-f cd-in"><label>Chị chỉnh % riêng cho đoàn này<input type="number" step="0.5" min="0" max="20" data-cd="adj" data-c="${esc(cid)}" value="${esc(c.adj ?? '')}" placeholder="Để trống: theo nguồn khách"></label></div><p class="cd-sm">Đổi % sau khi Tài chính đã chốt thì Tài chính tích lại bước thanh toán để tính lại.</p>` : '') + '</div>'
        + CARE.map(([q, t]) => box(cid, 'csk', 'care.' + q, (d.care || {})[q], esc(t))).join('')
        + (done(r, 'csk') ? '' : tick(cid, 'csk', 'Đã làm việc chăm sóc, sẵn sàng gửi link review', !CARE.slice(0, 2).every(([q]) => (d.care || {})[q])));
    }
    if (k === 'rv') {
      const d = D(r, 'rv'), DN = { sale: 'Sale', vh: 'Vận hành', tc: 'Tài chính' }, my = ['sale', 'vh', 'tc'].filter(has), kh = khach(r);
      const iss = `<div class="cd-panel"><p class="cd-sm"><b>Sự cố, vấn đề của đoàn (${(d.iss || []).length})</b></p>${(d.iss || []).map((x) => `<p class="cd-sm" style="margin:2px 0">• ${x.lvl === 'Khẩn' ? '<b style="color:#b3261e">⚠ Khẩn</b> · ' : ''}<b>${esc(DN[x.dept] || x.dept)}</b> · ${esc(x.kind || '')}: ${esc(x.t)} <span class="cd-mut">(${esc(x.by || '')} ${esc(at(x.at))})</span></p>`).join('') || '<p class="cd-sm cd-mut">Chưa bộ phận nào ghi.</p>'}`
        + (my.length && !done(r, 'rv') ? `<div class="cd-f cd-g3"><label>Bộ phận<select id="cdId-${esc(cid)}">${my.map((x) => `<option value="${x}">${DN[x]}</option>`).join('')}</select></label><label>Loại<select id="cdIk-${esc(cid)}">${['Khách phàn nàn', 'An toàn', 'Cơ sở vật chất', 'Món / bếp', 'Nhân sự / phối hợp', 'Booking / vé', 'Khác'].map((x) => `<option>${x}</option>`).join('')}</select></label><label>Mức<select id="cdIl-${esc(cid)}"><option>Thường</option><option>Khẩn</option></select></label></div><div class="cd-f"><label>Chuyện gì xảy ra<textarea id="cdIt-${esc(cid)}" rows="2" placeholder="Vd: thiếu 3 suất chay, xe đến trễ 20 phút…"></textarea></label></div><p><button class="cd-btn" data-cd="issue" data-c="${esc(cid)}">Ghi vấn đề</button></p>` : '') + '</div>';
      const KC = { sale: [['link', 'Gửi link đánh giá cho trường'], ['qua', 'Tặng quà cô (ghi quà gì bên dưới)'], ['cam', 'Cảm ơn cô, hẹn lịch năm sau']], vh: [['don', 'Dọn khu, thu hồi dụng cụ'], ['kho', 'Kiểm lại vật tư, nguyên vật liệu còn dư nhập kho'], ['qua', 'Tặng quà cô, bé lúc tiễn đoàn'], ['hnv', 'Hoạt náo viên báo kết ca, rút kinh nghiệm']] };
      const kc = d.kc || {}, kcHtml = '<div class="cd-panel"><p class="cd-sm"><b>Kết ca</b> · mỗi bộ phận tích phần của mình</p><div class="cd-g2">' + ['sale', 'vh'].map((dp) => `<div><p class="cd-sm" style="margin:0 0 4px"><b>${DN[dp]}</b> ${KC[dp].every(([q]) => (kc[dp] || {})[q]) ? '<span class="cd-tag">xong</span>' : ''}</p>` + KC[dp].map(([q, t]) => box(cid, 'rv', 'kc.' + dp + '.' + q, (kc[dp] || {})[q], esc(t), !(has(dp) || chi()) || done(r, 'rv'))).join('') + '</div>').join('') + '</div>'
        + `<div class="cd-f cd-in"><label>Quà tặng cô<input data-cd="val" data-c="${esc(cid)}" data-k="rv" data-key="gift" value="${esc(d.gift || '')}" placeholder="Vd: giỏ rau, móc khoá cho 3 cô"${(has('sale') || has('vh') || chi()) && !done(r, 'rv') ? '' : ' disabled'}></label></div></div>`;
      const base = location.origin + location.pathname.replace(/[^/]*$/, ''), link = st.tool['rv:' + cid] || ((r.rv || {}).url ? base + r.rv.url : '');
      const rvBtn = has('sale') && !done(r, 'rv') ? (link ? `<div class="cd-qr">${qrSvg(link)}<div><b>Link đánh giá cho ${esc(kh.ai)}</b><br><input type="text" readonly value="${esc(link)}" onclick="this.select()"><br><button class="cd-btn" data-cd="copy" data-v="${esc(rvMsg(r, link))}" data-ok="Đã chép tin, dán vào Zalo gửi ${esc(kh.ai)}">Chép tin gửi ${esc(kh.ai)}</button> <button class="cd-btn ghost" data-cd="copy" data-v="${esc(link)}">Chỉ chép link</button></div></div>` : `<p><button class="cd-btn" data-cd="link" data-c="${esc(cid)}" data-kind="rv">⭐ Tạo link đánh giá gửi ${esc(kh.ai)}</button> <span class="cd-sm cd-mut">Tạo một lần là link để sẵn ở đây. ${esc(kh.Ai)} đánh giá xong là hồ sơ tự khoá.</span></p>`) : '';
      const ph = photoBox(cid, r);
      if (done(r, 'rv') && !d.s && !chi()) return ph + kcHtml + iss + '<p>Cô đã đánh giá xong. Chị xem phần này.</p>';
      if (done(r, 'rv')) return ph + kcHtml + iss + `<p class="cd-big">${'★'.repeat(d.s || 0)}<span class="cd-mut">${'★'.repeat(5 - (d.s || 0))}</span></p><p>“${esc(d.t || '')}”</p>${(d.s || 0) <= 3 ? '<p class="cd-red">Đã tự mở việc cho chị xử lý trong Task OS</p>' : ''}`;
      if (!isCur) return ph + iss;
      return rvBtn + ph + kcHtml + iss;
    }
    return '';
  }
  const WHAT = { cb: ['Đặt đồ ăn, book hoạt náo viên, nguyên vật liệu, máy móc, nhà xe đường vào', 'Điều chỉnh hoạt náo viên và lịch hoạt động', 'Xuất file lịch hoạt động, phân công, phiếu xuất vật tư (tự lưu vào thư mục trường)'], ngay: DAY.map((x) => x[1]), csk: CARE.map((x) => x[1]) };
  function summary(r, k) {
    const x = money(r), s = r[k] || {};
    if (!s.done) return '';
    return { hd: 'Báo cọc ' + vnd(x.dep), coc: 'Đã nhận cọc ' + vnd(x.dep), cb: (D(r, 'cb').hnv || []).length + ' hoạt náo viên', ngay: x.kids + ' bé thực tế · niêm phong ' + (D(r, 'ngay').niem || ''), ky: onlySale() ? 'Cô đã ký' : s.by + ' ký', tt: 'Đã thu đủ', csk: 'Đã chăm sóc', rv: (D(r, 'rv').s ? D(r, 'rv').s + ' sao · ' : 'Cô đã đánh giá · ') + (D(r, 'rv').iss || []).length + ' vấn đề' }[k] || '';
  }
  function khung(cid, only) {
    // Đoàn đã xong 8 bước, hồ sơ đã khoá vào lưu trữ: hiện tóm tắt lượt đã xong, không mở lượt mới trống (lỗi 19/12)
    const L = st.arch && st.arch[cid];
    if (!st.rows[cid] && Array.isArray(L) && L.length) { const a = L[L.length - 1], m = a.meta || {}, lk = a.lock || {};
      return `<div class="cd-k"><div class="cd-kh"><div><b class="cd-name">${esc(m.name || cid)}</b><small>${[m.date ? dmy(m.date) : '', m.kids ? m.kids + ' bé' : '', m.owner ? 'Sale: ' + m.owner : ''].filter(Boolean).map(esc).join(' · ')}</small></div><span class="cd-pill ok">Đã hoàn tất lượt ${esc(lk.round || L.length)}</span></div>`
        + '<div class="cd-bar">' + STEPS.map((s) => `<i class="${done(a, s.k) ? 'done' : ''}" title="${esc(s.t)}"></i>`).join('') + '</div>'
        + `<div class="cd-b"><ul class="cd-do">${STEPS.map((s) => `<li><b>${esc(lab(s))}</b>: ${esc(summary(Object.assign({ _cid: cid }, a), s.k) || 'chưa làm')}</li>`).join('')}</ul><p class="cd-sm cd-mut">Hồ sơ đã khoá lúc ${esc(lk.at || '')}${lk.by ? ' · ' + esc(lk.by) : ''}. Đoàn đặt lại thì Sale tạo phiếu cọc mới trong hồ sơ khách.</p></div></div>`; }
    const r = Object.assign({ _cid: cid }, st.rows[cid] || {}), m = r.meta || {}, c = cur(r), ci = STEPS.findIndex((s) => s.k === c);
    const state = (i) => done(r, STEPS[i].k) ? 'done' : i === ci ? 'cur' : '';
    const part = only ? String(only).split(',') : null;
    let h = part ? '<div class="cd-k cd-part">' : `<div class="cd-k"><div class="cd-kh"><div><b class="cd-name">${esc(m.name || cid)}</b><small>${[m.date ? dmy(m.date) : '', m.prog, m.kids ? m.kids + ' bé' : '', m.teachers ? m.teachers + ' cô' : '', m.owner ? 'Sale: ' + m.owner : ''].filter(Boolean).map(esc).join(' · ')}</small></div><span class="cd-pill${c ? '' : ' ok'}">${c ? esc(lab(STEPS[ci])) : 'Đã xong cả 8 bước'}</span></div>`
      + '<div class="cd-bar">' + STEPS.map((s, i) => `<i class="${state(i)}" title="${esc(lab(s))}"></i>`).join('') + '</div>';
    h += STEPS.map((s, i) => {
      if (part && !part.includes(s.k)) return '';
      const S = !state(i) && s.k === 'rv' && done(r, 'tt') ? 'cur' : state(i), mine = (OWN[s.k] || []).some(has), key = cid + ':' + s.k, isOpen = st.open[key] != null ? st.open[key] : !!(part && S === 'cur');
      if (!S) return `<div class="cd-s lock"><div class="cd-sh"><span class="cd-n">🔒</span><div><b>${esc(lab(s))}</b><small>${esc(s.who)} · mở khi ${esc(STEPS[i - 1].who)} tích xong bước trước</small></div><span class="cd-st">Chưa mở</span></div></div>`;
      const line = S === 'done' ? summary(r, s.k) : (mine ? 'Đến lượt bộ phận bạn' : 'Đang chờ ' + s.who);
      const b = body(cid, r, s.k, S === 'cur');
      const what = (WHAT[s.k] || s.do), ckList = !!CKS[s.k] && mine;
      return `<details class="cd-s ${S}${mine ? ' mine' : ''}" data-cdo="${esc(key)}"${isOpen ? ' open' : ''}><summary class="cd-sh"><span class="cd-n">${S === 'done' ? '✓' : s.b}</span><div><b>${esc(lab(s))}</b><small>${esc(s.who)}${mine && !chi() ? ' · phần của bộ phận bạn' : ''}</small></div><span class="cd-st">${esc(line)}</span><span class="cd-car">▾</span></summary>`
        + `<div class="cd-b">${(s.k === 'cb' || (s.k === 'ngay' && S === 'cur')) && (mine || chi()) ? '' : `<p class="cd-sm"><b>${esc(s.who)} cần làm:</b></p>`}${(s.k === 'cb' || (s.k === 'ngay' && S === 'cur')) && (mine || chi()) ? '' : ckList ? '<div class="cd-cks">' + what.map((t, j) => box(cid, s.k, 'ck.' + CKS[s.k][j], (D(r, s.k).ck || {})[CKS[s.k][j]], esc(t), S !== 'cur' || !ckMine(s.k, j))).join('') + '</div>' : `<ul class="cd-do">${what.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`}${b || (mine || S === 'done' ? '' : '<p class="cd-sm cd-mut">Chỉ ' + esc(s.who) + ' bấm được phần này.</p>')}${resp(r[s.k], s.k)}${chi() && S === 'done' ? `<button class="cd-x" data-cd="undo" data-c="${esc(cid)}" data-k="${s.k}" title="Chị mở lại bước này">↺ Mở lại</button>` : ''}</div></details>`;
    }).join('');
    const my = ['sale', 'vh', 'tc'].filter(has), DN2 = { sale: 'Sale', vh: 'Vận hành', tc: 'Tài chính' };
    const drv = st.drive[cid] ? `<a class="cd-btn ghost" href="${esc(st.drive[cid])}" target="_blank" rel="noopener">📁 Thư mục Drive của trường</a>` : '<span class="cd-sm cd-mut">📁 Thư mục Drive của trường tạo lúc giữ chỗ, có link sau đợt gửi về Google kế tiếp.</span>';
    const tk = my.length ? `<details class="cd-more"><summary>📝 Ghi việc cần nhớ vào Task OS</summary><p class="cd-sm">Task OS chỉ nhận việc quan trọng. Việc hằng ngày của đoàn làm ngay trên khung này.</p><div class="cd-f cd-g3"><label>Bộ phận<select id="cdTd-${esc(cid)}">${my.map((x) => `<option value="${x}">${DN2[x]}</option>`).join('')}</select></label><label style="grid-column:span 2">Việc cần làm<input id="cdTk-${esc(cid)}" placeholder="Vd: gọi cô chốt lại giờ xe đến"></label></div><button class="cd-btn ghost" data-cd="task" data-c="${esc(cid)}">Ghi vào Task OS</button></details>` : '';
    if (part && !part.includes('hd')) return h + '</div>';
    return h + `<div class="cd-foot">${sosBox(cid)}${drv}${tk}</div></div>`;
  }
  function list(el) {
    const ids = Object.keys(st.rows).sort((a, b) => String((st.rows[a].meta || {}).date || '9').localeCompare(String((st.rows[b].meta || {}).date || '9')));
    const mode = el.dataset.mode || 'dang';
    const show = ids.filter((id) => mode === 'xong' ? !cur(st.rows[id]) : !!cur(st.rows[id]));
    let h = `<div class="cd-lh"><b>Đoàn đã vào bước cọc</b><div class="cd-tools"><button class="cd-btn${mode === 'dang' ? '' : ' ghost'}" data-cd="mode" data-m="dang">Đang làm (${ids.filter((i) => cur(st.rows[i])).length})</button><button class="cd-btn${mode === 'xong' ? '' : ' ghost'}" data-cd="mode" data-m="xong">Đã xong</button>${chi() ? '<button class="cd-btn ghost" data-cd="vuonOpen">Thông tin vườn (in, QR)</button>' : ''}</div></div>`;
    if (st.tool.vuon && chi()) h += vuonForm('');
    h += show.length ? show.map((id) => { const r = st.rows[id], m = r.meta || {}, c = cur(r), ci = STEPS.findIndex((s) => s.k === c), mine = c && (OWN[c] || []).some(has);
      return `<div class="cd-li${st.pick === id ? ' on' : ''}"><button class="cd-lb" data-cd="pick" data-c="${esc(id)}"><span><b>${esc(m.name || id)}</b><small>${esc([m.date ? dmy(m.date) : '', m.kids ? m.kids + ' bé' : '', r.sb && r.sb.st === 'wait' ? '⚠ chờ chị duyệt số bé' : ''].filter(Boolean).join(' · '))}</small></span><span class="cd-bar sm">${STEPS.map((s, i) => `<i class="${done(r, s.k) ? 'done' : i === ci ? 'cur' : ''}"></i>`).join('')}</span><span class="cd-st${mine ? ' me' : ''}">${c ? esc(lab(STEPS[ci])) + (mine ? ' · đến lượt bạn' : '') : 'Xong'}</span></button>${st.pick === id ? khung(id) : ''}</div>`; }).join('')
      : `<div class="cd-empty">${mode === 'xong' ? 'Chưa có đoàn nào xong cả 8 bước.' : 'Chưa có đoàn nào đang chốt. Đoàn hiện ở đây khi Sale tạo phiếu cọc trong hồ sơ khách.'}</div>`;
    return h;
  }

  /* ---------- Gắn vào trang ---------- */
  const mounts = new Set();
  function paint() {
    for (const el of [...mounts]) { if (!el.isConnected) { mounts.delete(el); continue; }
      const y = window.scrollY, sc = []; for (let p = el.parentElement; p; p = p.parentElement) if (p.scrollTop) sc.push([p, p.scrollTop]);
      const fid = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : '';
      el.innerHTML = !st.loaded ? '<div class="cd-empty">Đang lấy khung chốt đoàn…</div>' : st.err ? `<div class="cd-empty">${esc(st.err)}</div>` : el.dataset.chotdoan != null ? khung(el.dataset.chotdoan, el.dataset.steps) : list(el);
      // Vẽ lại không làm mất chữ đang gõ dở, ô đang xổ (lỗi 19/12: Vận hành gõ tên hoạt náo viên mới thì trang vẽ lại, ô trống, không thêm được)
      el.querySelectorAll('input[id]:not([type=checkbox]),textarea[id]').forEach((x) => { if (st.inp[x.id] != null && !x.value) x.value = st.inp[x.id]; });
      // Số tiền thu, cách trả có sẵn giá trị gợi ý nên phải ghi đè lại bằng cái vừa gõ (23/12: gõ 9 triệu, trang vẽ lại thành 0đ)
      el.querySelectorAll('[id^="cdPa-"],[id^="cdPw-"]').forEach((x) => { if (st.inp[x.id] != null && x.value !== st.inp[x.id]) { x.value = st.inp[x.id]; const c = x.dataset.c, q = document.getElementById('cdQr-' + c); if (q) q.innerHTML = ttQr(c, (document.getElementById('cdPw-' + c) || {}).value, +((document.getElementById('cdPa-' + c) || {}).value || 0)); } });
      el.querySelectorAll('details[data-keep]').forEach((x) => { if (st.keep[x.dataset.keep]) x.open = true; });
      if (fid) { const f = el.querySelector('#' + CSS.escape(fid)); if (f) { f.focus(); try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* */ } } }
      window.scrollTo(0, y); sc.forEach(([p, t]) => { p.scrollTop = t; }); }
  }
  let loading = null;
  function ensure(force) { if (loading && !force) return loading; loading = load().then(() => { st.err = ''; tell(); }).catch((e) => { st.err = e.message; st.loaded = true; }).then(paint); return loading; }
  async function sendMeta(el) {
    let m; try { m = JSON.parse(el.dataset.meta || 'null'); } catch (e) { m = null; }
    if (!m || !has('sale')) return; const cid = el.dataset.chotdoan, r0 = st.rows[cid] || {}, old = Object.assign({}, r0.meta, r0.sb && r0.sb.base);
    if (!st.rows[cid]) return; // chỉ đoàn đã vào bước cọc
    const diff = Object.keys(m).some((k) => JSON.stringify(m[k] ?? '') !== JSON.stringify(old[k] ?? ''));
    if (diff) { try { const j = await call({ op: 'meta', cid, meta: m }); st.rows[cid] = j.row; paint(); } catch (e) { /* lần sau */ } }
  }
  function scan() {
    document.querySelectorAll('[data-chotdoan],[data-chotdoan-list]').forEach((el) => { if (mounts.has(el)) return; mounts.add(el); ensure().then(() => { if (el.dataset.chotdoan) sendMeta(el); }); paint(); });
  }
  new MutationObserver(() => scan()).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', scan); scan();

  // Lưu dở một phần của bước
  const save = async (cid, k, d, part) => { const isNew = !st.rows[cid]; const j = await act({ op: 'save', cid, step: k, d, part });
    if (isNew && st.rows[cid]) document.querySelectorAll('[data-chotdoan]').forEach((el) => { if (el.dataset.chotdoan === cid) sendMeta(el); });
    return j; };
  const setPath = (obj, path, v) => { const ks = path.split('.'), o = {}; let p = o; ks.forEach((q, i) => { p[q] = i === ks.length - 1 ? v : {}; p = p[q]; }); return o; };
  function cb(cid) { return D(st.rows[cid] || {}, 'cb'); }
  // Lịch riêng từng hoạt náo viên: cb.d.plan[mã] = [{t, m, n}], chưa chỉnh thì theo lịch chương trình
  const planAll = (cid) => { const r = st.rows[cid] || {}, P = JSON.parse(JSON.stringify(D(r, 'cb').plan || {})); return P; };
  const planOf = (cid, id) => { const P = planAll(cid), r = st.rows[cid] || {}, ids = D(r, 'cb').hnv || []; if (!P[id]) P[id] = rot(r, ids.includes(id) ? ids.indexOf(id) : ids.length); return P; };
  const planSig = (L) => (L || []).map((y) => y.t).join('|');
  const savePlan = (cid, P, ids) => save(cid, 'cb', ids ? { plan: P, hnv: ids } : { plan: P });
  function saveSched(cid, L) { return save(cid, 'cb', { sched: L }); }

  // Trang chứa khung (Phòng Sale) bắt mọi click có data-c để mở hồ sơ khách và chặn tích ô: chặn lan ra ngoài cho ô nhập của khung
  window.addEventListener('click', (e) => { const t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && t.dataset && t.dataset.cd) e.stopPropagation(); else if (t && t.closest && t.closest('label.cd-ck,label.cd-so')) e.stopPropagation(); }, true);
  document.addEventListener('input', (e) => { const x = e.target; if (x && x.id && /^cd/.test(x.id) && x.closest && x.closest('[data-chotdoan],[data-chotdoan-list]')) st.inp[x.id] = x.value; }, true);
  document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.dataset && d.dataset.keep) st.keep[d.dataset.keep] = d.open; }, true);
  document.addEventListener('toggle', (e) => { const d = e.target; if (!d.dataset || !d.dataset.cdo) return; st.open[d.dataset.cdo] = d.open; try { localStorage.setItem('cdOpen', JSON.stringify(st.open)); } catch (x) { /* */ } }, true);
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cd]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
    const a = b.dataset.cd, cid = b.dataset.c; e.preventDefault(); e.stopPropagation();
    if (a === 'mode') { const l = b.closest('[data-chotdoan-list]'); if (l) l.dataset.mode = b.dataset.m; return paint(); }
    if (a === 'pick') { st.pick = st.pick === cid ? '' : cid; return paint(); }
    if (a === 'bepCopy') { const t = bepText(Object.assign({ _cid: cid }, st.rows[cid])); try { await navigator.clipboard.writeText(t); flash('Đã chép tin nhắn, dán vào Zalo bếp'); } catch (e) { flash('Máy chưa cho chép, chị bôi đen phiếu để chép', true); } return; }
    if (a === 'cocImg') { b.disabled = true; try { await cocImg(cid); } finally { b.disabled = false; } return; }
    if (a === 'bepImg') return bepImg(Object.assign({ _cid: cid }, st.rows[cid]));
    if (a === 'tool') { st.tool[cid] = st.tool[cid] === b.dataset.t ? '' : b.dataset.t; paint();
      if (st.tool[cid] === 'nvl' && !(cb(cid).mat || []).length && has('vh')) { try { const L = await matGen(st.rows[cid] || {}); if (L.rows.length) { await save(cid, 'cb', { mat: L.rows }); flash('Đã tự tính ' + L.rows.length + ' nguyên vật liệu theo hoạt động' + (L.miss.length ? '. Chưa có cấu phần: ' + L.miss.join(', ') : '')); } else if (L.miss.length) flash('Chưa có cấu phần trong Product OS cho: ' + L.miss.join(', '), true); } catch (e) { /* bấm Tính lại */ } }
      return; }
    if (a === 'print' && /^h:/.test(b.dataset.p || '')) { const id = b.dataset.p.slice(2), r = Object.assign({ _cid: cid }, st.rows[cid]); b.disabled = true; try { await exportDoc('Lịch hoạt náo viên ' + id + ' · ' + hName(id), schedTable(r, id), r, 'cb'); } finally { b.disabled = false; } return; }
    if (a === 'print' && /^(pt|thu)$/.test(b.dataset.p) && money(st.rows[cid] || {}).wait) return flash('Số bé hụt nhiều, chờ chị chọn cách tính tiền rồi mới ra phiếu', true);
    if (a === 'print') { const r = Object.assign({ _cid: cid }, st.rows[cid]); b.disabled = true; try { await exportDoc(PRINTS[b.dataset.p][0], PRINTS[b.dataset.p][1](r), r, FILE_STEP[b.dataset.p]); } finally { b.disabled = false; } return; }
    if (a === 'cocSave') { const c = st.coc[cid]; if (!c || !c.url) return flash('Chưa có ảnh phiếu cọc', true); b.disabled = true;
      try { const j = await call({ op: 'file', cid, step: 'hd', name: 'Phiếu đặt cọc', img: c.url }); if (j.drive) st.drive[cid] = j.drive; flash('Đã lưu phiếu cọc vào hồ sơ trường' + (j.drive ? ' và thư mục Drive' : ', lên Drive ở đợt gửi kế')); } catch (e) { flash('Chưa lưu được: ' + e.message, true); } finally { b.disabled = false; } return; }
    if (a === 'task') { const el = document.getElementById('cdTk-' + cid), t = (el || {}).value || '', dept = (document.getElementById('cdTd-' + cid) || {}).value || ''; if (t.trim().length < 4) return flash('Ghi rõ việc cần làm giúp nha', true);
      try { await act({ op: 'task', cid, dept, t: t.trim() }, 'Đã ghi việc vào Task OS'); if (el) el.value = ''; } catch (x) { /* đã báo */ } return; }
    if (a === 'cancel') { const g = (i) => (document.getElementById(i + '-' + cid) || {}).value || '', kind = b.dataset.kind;
      if (g('cdCw').trim().length < 3) return flash('Ghi lý do huỷ giúp nha', true);
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để chắc chắn ' + (kind === 'hoan' ? 'huỷ đoàn, hoàn cọc' : 'huỷ phiếu cọc'); return; }
      try { await act({ op: 'cancel', cid, kind, why: g('cdCw').trim(), amt: g('cdCa') }, kind === 'hoan' ? 'Đã huỷ đoàn, Tài chính nhận việc hoàn cọc' : 'Đã huỷ phiếu cọc'); delete st.rows[cid]; if (st.pick === cid) st.pick = ''; paint(); } catch (x) { /* đã báo */ } return; }
    if (a === 'photoFolder') { b.disabled = true; b.textContent = 'Đang tạo thư mục trên Drive…'; try { const j = await call({ op: 'photoFolder', cid }); st.photo[cid] = j.photo; flash('Đã tạo thư mục ảnh đoàn'); } catch (e) { flash(e.message, true); } finally { paint(); } return; }
    if (a === 'sos') { const t = ((document.getElementById('cdSt-' + cid) || {}).value || '').trim(), dept = (document.getElementById('cdSd-' + cid) || {}).value || ''; if (t.length < 5) return flash('Ghi rõ chuyện cần chị xử lý giúp nha', true);
      try { const j = await act({ op: 'sos', cid, dept, t, name: ((st.rows[cid] || {}).meta || {}).name || '' }, 'Đã gửi SOS, chị thấy ngay ở Hôm nay'); st.sos.push(j.sos); paint(); } catch (x) { /* đã báo */ } return; }
    if (a === 'sosDone') { const code = b.dataset.code, fix = ((document.getElementById('cdSf-' + code) || {}).value || '').trim();
      try { await act({ op: 'sosDone', code, fix }, 'Đã đóng SOS'); st.sos = st.sos.filter((x) => x.code !== code); paint(); } catch (x) { /* đã báo */ } return; }
    if (a === 'copy') { try { await navigator.clipboard.writeText(b.dataset.v); flash(b.dataset.ok || 'Đã chép link'); } catch (x) { flash('Chưa chép được, chị bấm vào ô link rồi chép tay', true); } return; }
    if (a === 'vuonOpen') { st.tool.vuon = !st.tool.vuon; return paint(); }
    if (a === 'vuonSave') { const g = (i) => (document.getElementById(i) || {}).value || ''; return act({ op: 'vuon', addr: g('cdVa'), hot: g('cdVh'), bank: g('cdVb'), acc: g('cdVc'), own: g('cdVo') }, 'Đã lưu thông tin vườn').catch(() => {}); }
    if (a === 'issue') { const g = (i) => (document.getElementById(i + '-' + cid) || {}).value || ''; if (g('cdIt').trim().length < 5) return flash('Ghi rõ chuyện gì xảy ra giúp nha', true);
      return act({ op: 'issue', cid, dept: g('cdId'), kind: g('cdIk'), lvl: g('cdIl'), t: g('cdIt').trim() }, 'Đã ghi vấn đề, có trong Sổ sự cố').catch(() => {}); }
    if (a === 'undo') return act({ op: 'undo', cid, step: b.dataset.k }, 'Đã mở lại bước').catch(() => {});
    if (a === 'link') { try { const j = await act({ op: 'link', cid, kind: b.dataset.kind }); st.tool[b.dataset.kind + ':' + cid] = location.origin + location.pathname.replace(/[^/]*$/, '') + j.url; paint(); } catch (x) { /* đã báo */ } return; }
    if (a === 'hnvAdd') { const box = b.closest('details') || document, g = (i) => ((box.querySelector('#' + CSS.escape(i + '-' + cid)) || {}).value || '').trim(); const name = g('cdHn');
      if (name.length < 2) return flash('Ghi tên hoạt náo viên giúp nha', true);
      return act({ op: 'hnvAdd', cid, name, phone: g('cdHp'), skill: g('cdHs') }, 'Đã thêm ' + name + ' vào danh sách, chọn ở ô "Thêm hoạt náo viên" phía trên').then((j) => { ['cdHn', 'cdHp', 'cdHs'].forEach((k) => { delete st.inp[k + '-' + cid]; }); if (j && j.h && j.h.id) { st.tool['pt:' + cid] = ''; } paint(); }).catch(() => {}); }
    if (a === 'mv') { const L = sched(st.rows[cid]).map((x) => ({ ...x })), i = +b.dataset.i, j = i + +b.dataset.d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; return saveSched(cid, L).catch(() => {}); }
    if (a === 'adel') { const L = sched(st.rows[cid]).filter((_, i) => i !== +b.dataset.i); return saveSched(cid, L).catch(() => {}); }
    if (a === 'aadd') { const L = sched(st.rows[cid]).map((x) => ({ ...x })); L.splice(Math.max(0, L.length - 1), 0, { t: 'Hoạt động mới', m: 30, h: [] }); return saveSched(cid, L).catch(() => {}); }
    if (a === 'prot') { const r = st.rows[cid] || {}, ids = cb(cid).hnv || [], P = planAll(cid); ids.forEach((id, i) => { P[id] = rot(r, i); }); return savePlan(cid, P).then(() => flash('Đã xếp lịch xen kẽ cho ' + ids.length + ' bạn')).catch(() => {}); }
    if (a === 'ptab') { st.tool['pt:' + cid] = b.dataset.id; return paint(); }
    if (a === 'hreq') return act({ op: 'hnvReq', cid, n: +b.dataset.n || 1 }, 'Đã giao việc cho Phòng Nhân sự tìm thêm hoạt náo viên').catch(() => {});
    if (a === 'padd') { const v = (document.getElementById('cdPh-' + cid) || {}).value; if (!v) return flash('Chọn hoạt náo viên trong danh sách', true); const ids = (cb(cid).hnv || []).concat([v]); st.tool['pt:' + cid] = v; return savePlan(cid, planOf(cid, v), ids).catch(() => {}); }
    if (a === 'prm') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để bỏ'; return; } const P = planAll(cid); delete P[b.dataset.id]; return savePlan(cid, P, (cb(cid).hnv || []).filter((x) => x !== b.dataset.id)).catch(() => {}); }
    if (a === 'pmv' || a === 'pdel' || a === 'pnew') { const id = b.dataset.id, P = planOf(cid, id), L = P[id], i = +b.dataset.i;
      if (a === 'pmv') { const j = i + +b.dataset.d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; }
      if (a === 'pdel') L.splice(i, 1);
      if (a === 'pnew') L.push({ t: 'Hoạt động mới', m: 30 });
      return savePlan(cid, P).catch(() => {}); }
    if (a === 'ah') { const L = sched(st.rows[cid]).map((x) => ({ ...x, h: [...(x.h || [])] })), x = L[+b.dataset.i], id = b.dataset.id; x.h = x.h.includes(id) ? x.h.filter((y) => y !== id) : x.h.concat([id]); return saveSched(cid, L).catch(() => {}); }
    if (a === 'rmh') { const L = sched(st.rows[cid]).map((x) => ({ ...x, h: [...(x.h || [])] })); L[+b.dataset.i].h = L[+b.dataset.i].h.filter((x) => x !== b.dataset.id); return saveSched(cid, L).catch(() => {}); }
    if (a === 'addm') { const g = (i) => (document.getElementById(i) || {}).value || ''; if (!g('cdMn').trim()) return flash('Ghi tên nguyên vật liệu', true); const L = (cb(cid).mat || []).concat([{ a: g('cdMa'), n: g('cdMn').trim(), q: g('cdMq'), u: g('cdMu') }]); return save(cid, 'cb', { mat: L }).catch(() => {}); }
    if (a === 'kids' || a === 'kidsOk') {
      const val = (i) => +((document.getElementById(i + '-' + cid) || {}).value || 0), w = b.dataset.w, was = (st.rows[cid].meta || {}).kids;
      if (a === 'kids' && !(val('cdKn') > 0)) return flash('Ghi số bé giúp nha', true);
      b.disabled = true;
      try {
        const j = await act(a === 'kids' ? { op: 'kids', cid, kids: val('cdKn') } : { op: 'kidsOk', cid, way: w, bill: w === 'min' ? val('cdKm') : 0 });
        ['cdKn-', 'cdKm-', 'cdPa-'].forEach((k) => { delete st.inp[k + cid]; });
        const r = () => Object.assign({ _cid: cid }, st.rows[cid]), x = money(r()); let say = '';
        // Nguyên vật liệu tự tính thì tính lại theo số bé mới
        if (!done(r(), 'ngay') && x.kids !== was && has('vh') && (cb(cid).mat || []).some((y) => y.auto)) { try { const L = await matGen(r()); if (L.rows.length) await save(cid, 'cb', { mat: L.rows.concat((cb(cid).mat || []).filter((y) => !y.auto)) }); } catch (e) { say = ' Nguyên vật liệu chưa tính lại được, bấm “Tính lại theo hoạt động”.'; } }
        paint(); tell();
        if (j.note) say += ' ' + j.note + '.';
        if (x.wait) return flash('Đã đổi ' + x.kids + ' bé. Hóa đơn dừng, đã báo chị và Sale.' + say);
        const ok = await exportDoc(PRINTS.pt[0], PRINTS.pt[1](r()), r(), FILE_STEP.pt, true);
        if (ok) flash('Đã xác nhận ' + x.kids + ' bé, làm lại phiếu thanh toán ' + vnd(Math.max(0, x.est - x.dep)) + ' còn thu.' + say, !!say);
      } catch (e) { /* đã báo */ } finally { b.disabled = false; }
      return; }
    if (a === 'matGen') { b.disabled = true;
      try { const L = await matGen(st.rows[cid] || {}); if (!L.rows.length) { flash('Chưa khớp được công thức nào trong Product OS' + (L.miss.length ? ': ' + L.miss.join(', ') : ''), true); return; }
        const keep = (cb(cid).mat || []).filter((y) => !y.auto); await save(cid, 'cb', { mat: L.rows.concat(keep) });
        flash('Đã tạo bảng ' + L.rows.length + ' nguyên vật liệu' + (L.miss.length ? '. Chưa có công thức: ' + L.miss.join(', ') : ''));
      } catch (e) { flash('Chưa đọc được công thức Product OS', true); } finally { b.disabled = false; } return; }
    if (a === 'rmm') { const L = (cb(cid).mat || []).filter((_, i) => i !== +b.dataset.i); return save(cid, 'cb', { mat: L.length ? L : [] }).catch(() => {}); }
  }, true);
  document.addEventListener('change', async (e) => {
    const t = e.target, a = t.dataset && t.dataset.cd; if (!a) return; const cid = t.dataset.c, r = st.rows[cid] || {};
    e.stopPropagation();
    if (a === 'photo') { const f = t.files && t.files[0]; if (!f) return; flash('Đang gửi ảnh…'); try { const img = await shrink(f); await act({ op: 'photo', cid, step: t.dataset.k, key: t.dataset.key, img }, 'Đã lưu ảnh vào tủ hồ sơ trường'); } catch (x) { flash('Chưa lưu được ảnh, chị thử lại', true); } return; }
    // Đoàn chưa có báo giá thì tổng tiền là 0đ: nhắc ghi số thật một lần, tích lần nữa mới cho qua
    if (a === 'done' && t.checked && t.dataset.k === 'tt' && !st.zero['tt:' + cid + (t.dataset.part || '')]) { const r = st.rows[cid] || {}, vh = t.dataset.part === 'vh';
      const thu = vh ? +((document.getElementById('cdPa-' + cid) || {}).value || 0) : money(r).rev, way = (document.getElementById('cdPw-' + cid) || {}).value;
      if (!(thu > 0) && !money(r).est && way !== 'Chưa thu') { st.zero['tt:' + cid + (t.dataset.part || '')] = 1; t.checked = false;
        return flash(vh ? 'Đoàn này chưa có báo giá nên đang là 0đ. Ghi số tiền đã thu, hoặc chọn “Chưa thu”. Đúng là 0đ thì tích lại lần nữa.' : 'Doanh thu thực tế đang là 0đ vì đoàn chưa có báo giá. Ghi số thật ở ô trên. Đúng là 0đ thì tích lại lần nữa.', true); } }
    if (a === 'done') { if (!t.checked) return; t.disabled = true; const k = t.dataset.k, part = t.dataset.part || '';
      let d = {};
      if (k === 'tt' && part === 'vh') d = { way: (document.getElementById('cdPw-' + cid) || {}).value, paid: +((document.getElementById('cdPa-' + cid) || {}).value || 0) };
      if (k === 'tt' && part === 'vh' && d.way === 'Chưa thu') d.paid = 0;
      return act({ op: 'done', cid, step: k, part, d }, 'Đã tích, bộ phận sau đã nhận việc').catch(() => { t.checked = false; t.disabled = false; }); }
    if (a === 'sub') { const v = t.checked; return save(cid, t.dataset.k, setPath({}, t.dataset.key, v)).catch(() => {}); }
    if (a === 'val') return save(cid, t.dataset.k, { [t.dataset.key]: t.type === 'number' ? +t.value : t.value }, t.dataset.part || '').catch(() => {});
    if (a === 'pw' || a === 'pa') { const box = document.getElementById('cdQr-' + cid); if (box) box.innerHTML = ttQr(cid, (document.getElementById('cdPw-' + cid) || {}).value, +((document.getElementById('cdPa-' + cid) || {}).value || 0)); return; }
    if (a === 'src') return save(cid, 'hd', { src: t.value }).catch(() => {});
    if (a === 'adj') return act({ op: 'save', cid, step: 'csk', d: { rateAdj: t.value === '' ? null : +t.value } }, 'Đã chỉnh % hoa hồng').catch(() => {});
    if (a === 'hnv') { const ids = (cb(cid).hnv || []).filter((x) => x !== t.dataset.id).concat(t.checked ? [t.dataset.id] : []); const L = t.checked ? null : sched(r).map((x) => ({ ...x, h: (x.h || []).filter((y) => y !== t.dataset.id) }));
      return save(cid, 'cb', L ? { hnv: ids, sched: L } : { hnv: ids }).catch(() => {}); }
    if (a === 'aname') { const v = t.value.trim(); if (!v) return; const L = sched(r).map((x) => ({ ...x })); L[+t.dataset.i].t = v.slice(0, 120); return saveSched(cid, L).catch(() => {}); }
    if (a === 'pname' || a === 'pnote' || a === 'pmin') { const id = t.dataset.id, P = planOf(cid, id), y = P[id][+t.dataset.i]; if (!y) return;
      if (a === 'pname') { const v = t.value.trim(); if (!v) return; y.t = v.slice(0, 120); } else if (a === 'pnote') y.n = t.value.trim().slice(0, 300); else y.m = Math.max(5, +t.value || 0);
      return savePlan(cid, P).catch(() => {}); }
    if (a === 'anote') { const L = sched(r).map((x) => ({ ...x })); L[+t.dataset.i].n = t.value.trim().slice(0, 300); return saveSched(cid, L).catch(() => {}); }
    if (a === 'min') { const L = sched(r).map((x) => ({ ...x })); L[+t.dataset.i].m = Math.max(5, +t.value || 0); return saveSched(cid, L).catch(() => {}); }
    if (a === 'addh' && t.value) { const L = sched(r).map((x) => ({ ...x, h: [...(x.h || [])] })); L[+t.dataset.i].h.push(t.value); return saveSched(cid, L).catch(() => {}); }
  }, true);
  document.addEventListener('input', (e) => { const t = e.target; if (!t.dataset || t.dataset.cd !== 'pa') return; const cid = t.dataset.c, box = document.getElementById('cdQr-' + cid); if (box) box.innerHTML = ttQr(cid, (document.getElementById('cdPw-' + cid) || {}).value, +t.value || 0); });
  // Kéo thả trong lịch hoạt động
  let drag = null;
  document.addEventListener('dragstart', (e) => { const h = e.target.closest && e.target.closest('[data-dh]'), r = e.target.closest && e.target.closest('.cd-sr'); drag = h ? { h: h.dataset.dh, c: h.dataset.c } : r ? { r: +r.dataset.row, c: r.dataset.c } : null; if (drag) e.dataTransfer.setData('text/plain', 'x'); });
  document.addEventListener('dragover', (e) => { const r = e.target.closest && e.target.closest('.cd-sr'); if (drag && r && r.dataset.c === drag.c) { e.preventDefault(); r.classList.add('over'); } });
  document.addEventListener('dragleave', (e) => { const r = e.target.closest && e.target.closest('.cd-sr'); if (r) r.classList.remove('over'); });
  document.addEventListener('drop', (e) => { const r = e.target.closest && e.target.closest('.cd-sr'); if (!drag || !r || r.dataset.c !== drag.c) return; e.preventDefault(); const cid = drag.c, j = +r.dataset.row, L = sched(st.rows[cid]).map((x) => ({ ...x, h: [...(x.h || [])] }));
    if (drag.h) { if (!L[j].h.includes(drag.h)) L[j].h.push(drag.h); } else if (drag.r !== j) { const [m] = L.splice(drag.r, 1); L.splice(j, 0, m); }
    drag = null; saveSched(cid, L).catch(() => {}); });

  const css = `.cd-k{border:2px solid #c99a5b;border-radius:16px;padding:14px;background:var(--card,#fff);margin:12px 0}.cd-kh{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start}.cd-name{font-size:18px}.cd-kh small,.cd-sh small,.cd-lb small{display:block;color:var(--muted,#7a6b63);font-size:13px}
.cd-pill{background:#fff3d6;border-radius:999px;padding:4px 12px;font-weight:700;font-size:13px}.cd-pill.ok{background:#e6f2e7;color:#2d5e37}
.cd-bar{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;margin:12px 0 6px}.cd-bar i{height:8px;border-radius:4px;background:var(--line,#efe7dc)}.cd-bar i.done{background:#3d7a4a}.cd-bar i.cur{background:#f4ab1f}.cd-bar.sm{margin:0;min-width:120px}.cd-bar.sm i{height:6px}
.cd-s{border-top:1px solid var(--line,#efe7dc)}.cd-sh{display:flex;gap:10px;align-items:center;padding:10px 0;min-height:44px;list-style:none;cursor:pointer}.cd-sh::-webkit-details-marker{display:none}.cd-sh>div{flex:1;min-width:0}
.cd-n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;background:var(--line,#efe7dc);flex:none}.cd-s.done .cd-n{background:#3d7a4a;color:#fff}.cd-s.cur .cd-n{background:#f4ab1f;color:#3a2600}
.cd-st{font-size:13px;color:var(--muted,#7a6b63);text-align:right;max-width:45%}.cd-s.cur.mine .cd-st,.cd-st.me{color:#b23a35;font-weight:700}.cd-car{color:var(--muted,#7a6b63)}details[open]>.cd-sh .cd-car{transform:rotate(180deg)}
.cd-s.lock{opacity:.55}.cd-s.lock .cd-sh{cursor:default}.cd-s.cur.mine{background:#fffaf0;margin:0 -14px;padding:0 14px}
.cd-b{padding:0 0 14px 40px}@media(max-width:600px){.cd-b{padding-left:0}}.cd-do{margin:2px 0 10px;padding-left:20px;font-size:14px}.cd-sm{font-size:14px;margin:6px 0}.cd-mut{color:var(--muted,#7a6b63)}.cd-red{color:#b23a35}
.cd-ck{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed var(--line,#efe7dc);font-size:14px}.cd-ck input,.cd-so input{width:22px;height:22px;flex:none;accent-color:#3d7a4a;margin-top:1px}
.cd-so{display:flex;gap:10px;align-items:flex-start;background:#e6f2e7;border-radius:12px;padding:12px;margin-top:12px;cursor:pointer}.cd-so.dis{opacity:.7;cursor:not-allowed}.cd-so small{display:block;color:var(--muted,#7a6b63);font-size:12.5px;margin-top:2px}
.cd-resp{color:#2d6b3a;font-weight:700;font-size:14px;margin:10px 0 0}.cd-tag{font-size:11px;font-weight:700;background:#e6eef7;color:#2c5b86;border-radius:6px;padding:1px 6px;margin-left:4px}
.cd-tools{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.cd-btn{min-height:40px;padding:7px 14px;border-radius:10px;border:0;background:#6e2b2b;color:#fff;font-weight:600;cursor:pointer;font-size:14px}.cd-btn.ghost{background:transparent;color:#6e2b2b;border:1.5px solid var(--line,#e5d9cc)}
.cd-x{border:0;background:none;color:var(--muted,#7a6b63);cursor:pointer;min-height:32px;font-size:13px}.cd-panel{border:1px solid var(--line,#efe7dc);border-radius:12px;padding:12px;margin:6px 0 10px}
.cd-f{display:grid;gap:8px 12px;margin:8px 0}.cd-g3{grid-template-columns:repeat(3,minmax(0,1fr))}.cd-g4{grid-template-columns:repeat(4,minmax(0,1fr))}.cd-in{max-width:260px;margin-left:32px}@media(max-width:600px){.cd-g3,.cd-g4{grid-template-columns:1fr}.cd-in{margin-left:0}}
.cd-f label{font-size:13px;font-weight:600;display:flex;flex-direction:column;gap:4px}.cd-f input,.cd-f select,.cd-qr input{font-size:16px;padding:8px 10px;border:1px solid var(--line,#e5d9cc);border-radius:10px;min-height:42px;width:100%;background:#fff}
.cd-scroll{overflow-x:auto}.cd-scroll table{width:100%;border-collapse:collapse;font-size:14px}.cd-scroll td,.cd-scroll th{padding:6px;border-bottom:1px solid var(--line,#efe7dc);text-align:left}
.cd-pool{display:flex;flex-wrap:wrap;gap:4px;padding:8px;border:1.5px dashed var(--line,#e5d9cc);border-radius:10px;margin-bottom:8px}.cd-chip{display:inline-flex;align-items:center;gap:2px;background:#e6eef7;color:#2c5b86;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:600;margin:2px;cursor:grab}a.cd-btn,label.cd-btn{text-decoration:none}.cd-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.cd-big .cd-btn{padding:12px 14px;font-size:15px;font-weight:700;text-align:left;border-width:2px}.cd-foot{margin-top:10px;padding-top:8px;border-top:1px dashed #e6dccf;display:flex;flex-direction:column;gap:6px;align-items:flex-start}.cd-sos{background:#fde8e6;border:1.5px solid #e2a29b;border-radius:12px;padding:8px 10px;margin:0 0 6px;font-size:14px;color:#7a1f17;width:100%;box-sizing:border-box}.cd-sosf summary{color:#b3261e;font-weight:700}.cd-btn.danger{background:#b3261e;border-color:#b3261e;color:#fff}.cd-cancel summary{color:#b3261e}.cd-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.cd-ptabs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.cd-ptab{border:1.5px solid #e5d9cc;background:#fff;border-radius:12px;padding:6px 12px;font:inherit;font-size:14px;font-weight:700;color:#6e2b2b;cursor:pointer;text-align:left}.cd-ptab small{display:block;font-weight:400;color:#7a6b63;font-size:12px}.cd-ptab.on{background:#6e2b2b;color:#fff;border-color:#6e2b2b}.cd-ptab.on small{color:#f3e6d8}.cd-padd{display:inline-flex;gap:6px;align-items:center}.cd-padd select{padding:7px;border-radius:10px;border:1.5px solid #e5d9cc;font:inherit;font-size:14px}.cd-pbox{border:1.5px solid #e5d9cc;border-radius:12px;padding:10px;margin:6px 0;background:#fffdf8}.cd-ph-h{margin-bottom:8px}.cd-more{margin-top:8px}.cd-more summary{cursor:pointer;font-size:13px;color:#7a6b63}label.cd-ph{display:inline-flex;align-items:center;cursor:pointer}.cd-phs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.cd-phs img{width:96px;height:72px;object-fit:cover;border-radius:8px;border:1px solid #eadfcd}button.cd-chip{border:1.5px solid #c9d8e8;background:#fff;cursor:pointer;font:inherit;font-size:13px;font-weight:600}button.cd-chip.on{background:#2c5b86;color:#fff;border-color:#2c5b86}.cd-hs{display:flex;flex-wrap:wrap;gap:2px;margin:2px 0}.cd-part{margin-top:8px}.cd-chip button{border:0;background:none;color:inherit;cursor:pointer;min-width:24px}
.cd-sr{display:grid;grid-template-columns:22px 62px minmax(0,1fr);gap:8px;padding:8px;border:1px solid var(--line,#efe7dc);border-radius:10px;margin-bottom:6px;background:#fff}.cd-sr.over{background:#fff3d6}.cd-sr.cd-sr2{grid-template-columns:62px minmax(0,1fr)}.cd-hd{cursor:grab;color:var(--muted,#7a6b63)}.cd-t{font-weight:700}.cd-t small{display:block;font-weight:400}
.cd-an{width:100%;font:inherit;font-weight:700;padding:4px 6px;border:1px solid var(--line,#e5dccf);border-radius:8px;background:#fff}.cd-mv{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.cd-mv button,.cd-mv select,.cd-mv input{min-height:34px;border:1px solid var(--line,#e5d9cc);border-radius:8px;background:#fff;padding:2px 8px;font-size:14px}.cd-mv input{width:72px}
.cd-qr{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:8px 0}.cd-qr svg{width:170px;height:170px;background:#fff;flex:none}.cd-big{font-size:20px;font-weight:800}
.cd-money{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:8px 0}.cd-money div{background:var(--bg,#fbf8f3);border-radius:10px;padding:8px}.cd-money small{display:block;font-size:12px;color:var(--muted,#7a6b63)}@media(max-width:600px){.cd-money{grid-template-columns:repeat(2,minmax(0,1fr))}}
.cd-bep{white-space:pre-wrap;background:#fff;border:1px solid var(--line,#efe7dc);border-radius:10px;padding:12px;font:15px/1.6 inherit;margin:8px 0}
.cd-kb{border:1.5px solid #c99a5b;border-radius:12px;padding:10px 12px;margin:8px 0;background:#fffaf0}.cd-kb.wait{border-color:#b23a35;background:#fdf1ef}.cd-kbr{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-top:8px}.cd-kbr label{font-size:13px;font-weight:600;display:flex;flex-direction:column;gap:4px}.cd-kbr input{font-size:16px;padding:8px 10px;border:1px solid var(--line,#e5d9cc);border-radius:10px;min-height:42px;width:170px;background:#fff}.cd-kbo{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.cd-kbo .cd-btn{text-align:left;padding:10px 12px}.cd-kbo small{display:block;font-weight:400;margin-top:2px}
.cd-empty{padding:14px;border:1.5px dashed var(--line,#e5d9cc);border-radius:12px;color:var(--muted,#7a6b63);font-size:14px}
.cd-lh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.cd-li{border-top:1px solid var(--line,#efe7dc)}.cd-lb{width:100%;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center;text-align:left;background:none;border:0;padding:10px 4px;cursor:pointer;font:inherit;color:inherit;min-height:48px}@media(max-width:600px){.cd-lb{grid-template-columns:1fr}}
#cdFlash{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#2b1d1a;color:#fff;padding:10px 16px;border-radius:12px;z-index:9999;display:none;max-width:90vw;font-size:14px}#cdFlash.bad{background:#b23a35}`;
  const sEl = document.createElement('style'); sEl.textContent = css; document.head.appendChild(sEl);
  // Phòng Vận hành mở thẳng một công cụ của bước Vận hành chuẩn bị (lịch HNV, phiếu bếp, NVL, bản in)
  function openTool(cid, t) { st.tool[cid] = t; st.open[cid + ':cb'] = true; paint(); const el = document.querySelector('[data-cdo="' + CSS.escape(cid + ':cb') + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  window.ChotDoan = { reload: () => ensure(true), state: st, openTool };
  // Đang chờ cô ký: cứ 30 giây xem lại, cô ký xong thì khung tự chuyển bước, bộ phận sau thấy ngay (không cần tải lại trang)
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !st.loaded || !document.querySelector('[data-chotdoan],[data-chotdoan-list]')) return;
    const wait = Object.keys(st.rows).filter((c) => cur(st.rows[c]) === 'ky');
    if (!wait.length) return;
    ensure(true).then(() => { if (wait.some((c) => st.rows[c] && done(st.rows[c], 'ky'))) { flash('Cô đã ký biên bản, bước Thanh toán còn lại đã mở'); document.dispatchEvent(new CustomEvent('chotdoan:changed')); } });
  }, 30000);
})();

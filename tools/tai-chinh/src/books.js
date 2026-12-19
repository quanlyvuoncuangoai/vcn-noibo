/* Phòng Tài chính · phần sổ sách (18/12 trưa): Phiếu thu chi, Công nợ, Quỹ, Thuế.
 * Phiếu: số phiếu do web cấp (data/vouchers.json), in ra giấy. Phiếu mới ghi vào Nhập nhanh, Tài chính đối soát sang sổ 06.
 * Quỹ: chốt số dư đầu kỳ, kiểm quỹ ghi 04_TaiKhoan (Apps Script finAcc_).
 * Thuế: tạm tính thuế hộ kinh doanh từ sổ thu chi theo quy định 2026 (ngưỡng 1 tỷ/năm, tỷ lệ % theo ngành, khai theo quý).
 *       Cài đặt thuế lưu trên web (data/tax.json), chỉ chị sửa. Số chỉ để chị để riêng tiền và nhớ hạn, kế toán kiểm trước khi nộp. */

/* ---------- chung ---------- */
const VO = () => RAW.vouchers || {};
const voOf = (a) => VO()[a.src + '|' + a.code] || null;
const TAXS = () => RAW.tax || {};
const UNIT = () => { const t = TAXS(); return { name: t.name || 'Vườn Của Ngoại', owner: t.owner || '', mst: t.mst || '', addr: t.addr || '' }; };
const accName = (id) => { const a = ACC.find((x) => x.id === id); return a ? a.name : id; };

/** Đọc số tiền thành chữ (tiếng Việt), dùng cho phiếu thu chi. */
function readVN(n) {
  n = Math.round(Math.abs(n));
  if (!n) return 'Không đồng';
  const D = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const three = (x, full) => {
    const h = Math.floor(x / 100), t = Math.floor(x % 100 / 10), u = x % 10, w = [];
    if (full || h) w.push(D[h], 'trăm');
    if (t > 1) { w.push(D[t], 'mươi'); if (u === 1) w.push('mốt'); else if (u === 5) w.push('lăm'); else if (u === 4) w.push('tư'); else if (u) w.push(D[u]); }
    else if (t === 1) { w.push('mười'); if (u === 5) w.push('lăm'); else if (u) w.push(D[u]); }
    else if (u) { if (full || h) w.push('lẻ'); w.push(D[u]); }
    return w.join(' ');
  };
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  const parts = []; let i = 0;
  while (n > 0) { parts.unshift([n % 1000, i]); n = Math.floor(n / 1000); i++; }
  const s = parts.map(([x, k], j) => x ? three(x, j > 0) + (units[k] ? ' ' + units[k] : '') : '').filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
}

/* ---------- Phiếu thu chi ---------- */
function vVouchers() {
  const m = month(UI.m), vk = UI.vk || '';
  const rows = ACT.filter((a) => inR(a.d, m) && (!vk || (vk === 'PT') === (a.k === 'Thu'))).sort((a, b) => (b.d || 0) - (a.d || 0));
  const has = rows.filter(voOf), miss = rows.filter((a) => !voOf(a));
  const sum = (k) => rows.filter((a) => a.k === k).reduce((t, a) => t + a.v, 0);
  return `<div class="box"><div class="sech"><h2>Phiếu thu, phiếu chi</h2><div class="per"><div class="nav"><button data-m="-1" aria-label="Tháng trước">‹</button><b>${m.label}</b><button data-m="1" aria-label="Tháng sau">›</button></div></div></div>
    <div class="filters"><div class="seg2">${[['', 'Thu và chi'], ['PT', 'Phiếu thu'], ['PC', 'Phiếu chi']].map(([k, l]) => `<button data-vk="${k}" class="${vk === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <button class="btn sm" data-vnew="PT">＋ Lập phiếu thu</button><button class="btn sm" data-vnew="PC">＋ Lập phiếu chi</button></div>
    <div class="g4" style="margin-bottom:12px"><div class="kc"><div class="n">Thu trong tháng</div><div class="v g money">${money(sum('Thu'))}</div></div><div class="kc"><div class="n">Chi trong tháng</div><div class="v r money">${money(sum('Chi'))}</div></div>
      <div class="kc"><div class="n">Đã lập phiếu</div><div class="v money">${has.length}</div><div class="u">số phiếu giữ cố định, in lại không đổi</div></div><div class="kc"><div class="n">Chưa có phiếu</div><div class="v ${miss.length ? 'r' : 'g'} money">${miss.length}</div><div class="u">${vnd(miss.reduce((t, a) => t + a.v, 0))}</div></div></div>
    ${rows.length ? `<div class="tw"><table class="ft wide"><thead><tr><th class="l">Ngày</th><th class="l">Số phiếu</th><th class="l">Nội dung · người nộp / nhận</th><th>Thu</th><th>Chi</th><th></th></tr></thead><tbody>
      ${rows.slice(0, 300).map((a) => { const v = voOf(a); return `<tr><td class="l">${dmy(a.d)}</td><td class="l">${v ? `<b style="font-weight:700">${esc(v.no)}</b>` : `<span class="tag x">chưa lập</span>`}</td>
        <td class="l"><b style="font-weight:600">${esc(short(v ? v.reason : a.text, 80))}</b><small>${esc(v ? v.person : a.who || '')}${a.pending ? ' · ' + esc(a.st) : ''} · ${esc(a.code)}</small></td>
        <td class="money pos">${a.k === 'Thu' ? vnd(a.v) : ''}</td><td class="money">${a.k === 'Chi' ? vnd(a.v) : ''}</td>
        <td><button class="btn ${v ? 'gh' : ''} sm" data-vprint="${a.src}|${esc(a.code)}">${v ? 'In lại' : 'Lập phiếu'}</button></td></tr>`; }).join('')}
    </tbody></table></div>` : '<div class="empty">Tháng này chưa có khoản thu chi nào.</div>'}
    <p class="muted sm" style="margin:12px 0 0">Lập phiếu và In là 2 bước riêng: lập xong mới có nút In, in lại lúc nào cũng được. Lập phiếu cho khoản đã có: chỉ cấp số phiếu, không đổi sổ. Lập phiếu mới: khoản đó vào Financial OS · Nhập nhanh (chờ đối soát), Tài chính đối chiếu chứng từ rồi ghi sang sổ 06. Phiếu in có chỗ ký người lập, người nộp/nhận, thủ quỹ, chủ hộ.</p></div>`;
}

/** Lập phiếu cho một khoản đã có trong sổ (hoặc in lại). */
function voucherIssue(src, code) {
  const a = ACT.find((x) => x.src === src && x.code === code); if (!a) return;
  const v = voOf(a);
  if (v) return printVoucher(a, v);
  const kind = a.k === 'Thu' ? 'PT' : 'PC';
  modal(`Lập ${kind === 'PT' ? 'phiếu thu' : 'phiếu chi'}`, `<div class="note"><b>${esc(a.text)}</b><br>${a.k} ${vnd(a.v)} · ${dmy(a.d)} · ${esc(a.code)}</div>
    <label>Họ tên người ${kind === 'PT' ? 'nộp' : 'nhận'} tiền<input name="person" value="${esc(a.who || '')}"></label>
    <label>Địa chỉ / đơn vị (không bắt buộc)<input name="addr"></label>
    <label>Lý do ${kind === 'PT' ? 'nộp' : 'chi'}<input name="reason" value="${esc(short(a.text, 200))}"></label>
    <label>Kèm theo (chứng từ gốc)<input name="attach" placeholder="Ví dụ: 1 hoá đơn, 1 biên nhận chuyển khoản" value="${a.link ? '1 chứng từ (link trong sổ)' : ''}"></label>
    <p class="muted sm" style="margin:0">Số phiếu do web cấp theo năm, giữ cố định. Không đổi gì trong Financial OS.</p>`, async (el) => {
    const j = await api('voucher', { src, code, person: fv(el, 'person'), addr: fv(el, 'addr'), reason: fv(el, 'reason'), attach: fv(el, 'attach') });
    RAW.vouchers = Object.assign({}, RAW.vouchers, { [src + '|' + code]: j.result });
    render(); voucherDone(a, j.result);
  }, 'Lập phiếu');
}

/** 19/12 chị dặn: Lập phiếu và In là 2 bước riêng. Lập xong báo số phiếu, có nút In phiếu; in sau thì bấm In / 🖨 ở dòng sổ. */
function voucherDone(a, v) {
  const el = modal(`Đã lập ${esc(v.no)}`, `<div class="note"><b>${v.kind === 'PT' ? 'Phiếu thu' : 'Phiếu chi'} ${esc(v.no)}</b> · ${vnd(a.v)}<br>${esc(v.person || '')}${v.reason ? ' · ' + esc(short(v.reason, 120)) : ''}</div>
    <p class="muted sm" style="margin:0">Phiếu đã lưu, số phiếu giữ cố định. Cần in thì bấm In phiếu bây giờ, hoặc để sau bấm nút In ở dòng sổ.</p>`, async () => { printVoucher(a, v); }, '🖨 In phiếu');
  return el;
}

/** Lập phiếu mới (ghi Nhập nhanh). preset: {amount, person, reason, debt, proj, cat}. */
function voucherNew(kind, preset) {
  const P = preset || {};
  const accs = ACC.filter((a) => a.vcn);
  modal(kind === 'PT' ? 'Lập phiếu thu' : 'Lập phiếu chi', `${P.debt ? `<div class="note">Gắn với khoản ${P.debtKind || 'nợ'} <b>${esc(P.debt)}</b>. Tài chính đối soát xong thì sổ ghi giảm khoản này.</div>` : ''}
    <div class="two"><label>Ngày<input type="date" name="date" value="${isoOf(TODAY)}"></label><label>Số tiền (đồng)<input name="amount" inputmode="numeric" value="${P.amount ? P.amount.toLocaleString('vi-VN') : ''}" placeholder="1.500.000"></label></div>
    <label>Họ tên người ${kind === 'PT' ? 'nộp' : 'nhận'} tiền<input name="person" value="${esc(P.person || '')}"></label>
    <label>Địa chỉ / đơn vị (không bắt buộc)<input name="addr"></label>
    <label>Lý do ${kind === 'PT' ? 'nộp' : 'chi'}<input name="reason" value="${esc(P.reason || '')}" placeholder="${kind === 'PT' ? 'Ví dụ: Thu tiền cọc đoàn trường ABC' : 'Ví dụ: Trả tiền rau tuần 3 tháng 12'}"></label>
    <div class="two"><label>${kind === 'PT' ? 'Tiền vào' : 'Tiền ra từ'}<select name="acc"><option value="">— Chọn tài khoản / quỹ —</option>${accs.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}<option value="OWNER">Chị chi hộ (ngoài quỹ VCN)</option></select></label>
      <label>Cấu phần<input name="cat" list="catv" value="${esc(P.cat || '')}" placeholder="Chọn hoặc gõ">${catList(kind === 'PT' ? 'Thu' : 'Chi', 'catv')}</label></div>
    <label>Dự án<select name="proj">${projOptions(P.proj || '', true)}</select></label>
    <label>Kèm theo (chứng từ gốc)<input name="attach" placeholder="Ví dụ: 1 hoá đơn"></label>
    <p class="muted sm" style="margin:0">Khoản này vào Financial OS · Nhập nhanh, trạng thái Chờ đối soát. Lưu trên web ngay, Sheets nhận ở đợt gửi tới.</p>`, async (el) => {
    const amount = num(fv(el, 'amount'));
    if (!amount) throw new Error('Ghi số tiền');
    if (!fv(el, 'acc')) throw new Error('Chọn tài khoản hoặc quỹ');
    if (!await ask(`${kind === 'PT' ? 'Lập phiếu thu' : 'Lập phiếu chi'} ${vnd(amount)}?\n${readVN(amount)}`)) return;
    const j = await api('voucherNew', { kind, date: fv(el, 'date'), amount: String(amount), person: fv(el, 'person'), addr: fv(el, 'addr'), reason: fv(el, 'reason'), acc: fv(el, 'acc'), cat: fv(el, 'cat'), proj: fv(el, 'proj'), attach: fv(el, 'attach'), debt: P.debt || '' });
    const v = j.result, d = fv(el, 'date');
    const a = { k: kind === 'PT' ? 'Thu' : 'Chi', v: amount, d: d ? new Date(d + 'T00:00') : TODAY, code: v.code, proj: fv(el, 'proj'), acc: fv(el, 'acc') };
    toast(`Đã lập ${v.no}`); await load(false, false); voucherDone(a, v);
  }, 'Lập phiếu');
}

/** Mở phiếu in (khổ A5). */
function printVoucher(a, v, w) {
  w = w || window.open('', '_blank');
  if (!w) return toast('Trình duyệt chặn cửa sổ in, chị cho phép mở cửa sổ mới giúp em', 1);
  const U = UNIT(), pt = v.kind === 'PT', d = a.d || TODAY;
  const line = (l, x) => `<div class="ln"><span>${l}</span><b>${esc(x || '')}</b></div>`;
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${esc(v.no)}</title><style>
    @page{size:A5 landscape;margin:10mm}body{font-family:'Times New Roman',serif;color:#000;margin:0;font-size:14px}
    .pg{max-width:190mm;margin:0 auto;padding:6mm}.hd{display:flex;justify-content:space-between;gap:12px}.hd small{display:block}
    h1{text-align:center;font-size:22px;margin:10px 0 0;letter-spacing:1px}.dt{text-align:center;font-style:italic;margin:2px 0 4px}.no{text-align:center;margin-bottom:10px}
    .ln{display:flex;gap:6px;margin:5px 0;border-bottom:1px dotted #888}.ln span{white-space:nowrap}.ln b{font-weight:600}
    .sg{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;margin-top:14px;font-weight:700}.sg small{display:block;font-weight:400;font-style:italic}.sg div{min-height:70px}
    .ft{margin-top:6px;font-size:11px;color:#555}.bt{text-align:center;margin:12px}@media print{.bt{display:none}}</style></head><body><div class="pg">
    <div class="hd"><div><b>${esc(U.name)}</b>${U.addr ? `<small>${esc(U.addr)}</small>` : ''}${U.mst ? `<small>MST: ${esc(U.mst)}</small>` : ''}</div><div style="text-align:right"><small>Số: <b>${esc(v.no)}</b></small><small>Mã sổ: ${esc(a.code || v.code)}</small></div></div>
    <h1>${pt ? 'PHIẾU THU' : 'PHIẾU CHI'}</h1><div class="dt">Ngày ${String(d.getDate()).padStart(2, '0')} tháng ${String(d.getMonth() + 1).padStart(2, '0')} năm ${d.getFullYear()}</div>
    ${line(`Họ và tên người ${pt ? 'nộp' : 'nhận'} tiền:`, v.person)}${line('Địa chỉ:', v.addr)}${line(`Lý do ${pt ? 'nộp' : 'chi'}:`, v.reason)}
    ${line('Số tiền:', vnd(a.v).replace('đ', ' đồng'))}${line('Viết bằng chữ:', readVN(a.v))}${line('Kèm theo:', (v.attach || '…………') + ' chứng từ gốc')}
    ${a.proj ? line('Dự án:', projName(a.proj)) : ''}${v.debt ? line('Khoản nợ:', v.debt) : ''}
    <div class="sg"><div>Chủ hộ kinh doanh<small>(Ký, họ tên)</small></div><div>Kế toán<small>(Ký, họ tên)</small></div><div>Người lập phiếu<small>(Ký, họ tên)</small><br><br><br>${esc(v.by || '')}</div><div>Người ${pt ? 'nộp' : 'nhận'} tiền<small>(Ký, họ tên)</small></div><div>Thủ quỹ<small>(Ký, họ tên)</small></div></div>
    <div class="ft">Đã nhận đủ số tiền (viết bằng chữ): ................................................................................</div>
    <div class="bt"><button onclick="print()">In phiếu</button></div></div><script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}

/* ---------- Công nợ ---------- */
const debtList = (k) => ((RAW.fin || {})[k] || []).map((x) => ({ code: x['Mã khoản'], d: pdv(x['Ngày ghi nhận']), type: x['Loại khoản'] || '', who: x['Đối tác / người'] || '', text: x['Nội dung'] || '', orig: num(x['Số gốc']), rest: num(x['Còn theo sổ']), due: pdv(x['Hạn xử lý']), st: x['Tình trạng nguồn'] || x['Kiểm tra'] || '' })).filter((x) => x.code);
/** Phiếu web gắn khoản nợ mà Nhập nhanh chưa vào sổ 06: đang trả / đang thu. */
function debtPend(code) {
  const Q = {}; ((RAW.fin || {}).quick || []).forEach((q) => { Q[q['Mã nhập']] = q; });
  return Object.values(VO()).filter((v) => v.debt === code).filter((v) => { const q = Q[v.code]; return !q || (!String(q['Mã dòng tiền 06'] || '').trim() && !/^loại/i.test(q['Trạng thái'] || '')); })
    .map((v) => ({ no: v.no, v: num((Q[v.code] || {})['Số tiền']) }));
}
function debtBlock(id, title, rows, act, empty) {
  const open = rows.filter((x) => x.rest > 0), sum = open.reduce((t, x) => t + x.rest, 0), late = open.filter((x) => x.due && x.due < TODAY);
  const showAll = UI.open['d' + id];
  const list = (showAll ? rows : open).slice().sort((a, b) => (b.rest > 0) - (a.rest > 0) || (a.due || 9e15) - (b.due || 9e15) || b.rest - a.rest);
  return `<div class="box" id="${id}" style="margin-top:14px"><div class="sech"><h2>${title} <small>${open.length} khoản còn · ${vnd(sum)}${late.length ? ` · <b class="red">${late.length} quá hạn</b>` : ''}</small></h2>${rows.length > open.length ? `<button class="lnk" data-open="d${id}">${showAll ? 'Chỉ khoản còn' : `Xem cả ${rows.length - open.length} khoản đã xong`}</button>` : ''}</div>
    ${list.length ? `<div class="tw"><table class="ft wide"><thead><tr><th class="l">Đối tác / người</th><th class="l">Nội dung</th><th>Số gốc</th><th>Còn</th><th class="l">Hạn</th><th></th></tr></thead><tbody>
      ${list.map((x) => { const pd = debtPend(x.code), pv = pd.reduce((t, p) => t + p.v, 0);
        return `<tr><td class="l"><b style="font-weight:600">${esc(x.who)}</b><small>${esc(x.code)} · ${dmy(x.d)}${x.type ? ' · ' + esc(x.type) : ''}</small></td><td class="l">${esc(short(x.text, 90))}<small>${esc(short(x.st, 60))}</small></td>
        <td class="money">${vnd(x.orig)}</td><td class="money ${x.rest > 0 ? 'neg' : 'pos'}">${x.rest > 0 ? vnd(x.rest) : 'Xong'}${pv ? `<small>đang ${act[2]} ${vnd(pv)} (${pd.map((p) => esc(p.no)).join(', ')})</small>` : ''}</td>
        <td class="l">${x.due ? `<span class="tag ${x.due < TODAY ? 'r' : 'x'}">${dm(x.due)}</span>` : '<span class="muted sm">—</span>'}</td>
        <td>${x.rest > 0 && act ? `<button class="btn sm" data-debt="${id}|${esc(x.code)}">${act[0]}</button>` : ''}</td></tr>`; }).join('')}
    </tbody></table></div>` : `<div class="empty">${empty}</div>`}</div>`;
}
/** Công nợ (18/12 12:42): hai nhóm Phải trả / Phải thu, mỗi ô bấm vào mới hiện chi tiết, mỗi lần chỉ mở một ô. */
function vDebts() {
  const ap = debtList('ap'), ar = debtList('ar'), tu = debtList('tu');
  const owner = ap.filter((x) => isOwner(x)), ncc = ap.filter((x) => !isOwner(x));
  const live = (a) => a.filter((x) => x.rest > 0), s = (a) => live(a).reduce((t, x) => t + x.rest, 0);
  const lateN = (a) => live(a).filter((x) => x.due && x.due < TODAY).length;
  const bk = BK.filter((b) => !b.test && !b.cancel && b.rev > b.actThu).sort((a, b) => a.d - b.d);
  const wk = WALK.filter((w) => !w.test && w.d && w.d >= TODAY && (w.rest || (!w.paid && w.total))).sort((a, b) => a.d - b.d);
  const bkS = bk.reduce((t, b) => t + b.rev - b.actThu, 0) + wk.reduce((t, w) => t + (w.rest || w.total), 0);
  const weeks = flow30(), fin = [].concat(...weeks.map((w) => w.inn)), fout = [].concat(...weeks.map((w) => w.out));
  const flowList = (xs, k) => xs.length ? `<div class="tw"><table class="ft"><tbody>${xs.map((x) => `<tr><td class="l">${esc(short(x.t, 90))}<small>${esc(x.src)}${x.late ? ' · quá hạn' : ''}</small></td><td class="money ${k}">${vnd(x.v)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Không có khoản nào trong 30 ngày tới.</div>';
  const bkList = `${bk.length || wk.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Đoàn, khách</th><th class="l">Ngày</th><th>Giá trị</th><th>Đã thu</th><th>Còn phải thu</th></tr></thead><tbody>
    ${bk.map((b) => `<tr><td class="l"><b style="font-weight:600">${esc(b.name)}</b><small>${b.kids} bé · ${esc(b.prog || '')}${b.who ? ' · Sale ' + esc(b.who) : ''} · tạm tính theo giá gói</small></td><td class="l">${dmy(b.d)}${b.d && b.d < TODAY ? ' <span class="tag r">đã đón</span>' : ''}</td><td class="money">${vnd(b.rev)}</td><td class="money">${vnd(b.actThu)}</td><td class="money pos"><b>${vnd(b.rev - b.actThu)}</b></td></tr>`).join('')}
    ${wk.map((w) => `<tr><td class="l"><b style="font-weight:600">Khách lẻ ${esc(w.name || w.id)}</b><small>vé web · ${esc(w.id)}</small></td><td class="l">${dmy(w.d)}</td><td class="money">${vnd(w.total)}</td><td class="money">${vnd(w.paid)}</td><td class="money pos"><b>${vnd(w.rest || w.total)}</b></td></tr>`).join('')}</tbody></table></div>` : ''}`;
  const T = {
    owe: ['Vườn nợ chị', s(owner), live(owner).length + ' khoản', 'r', () => debtBlock('downer', 'Vườn nợ chị', owner, ['Hoàn chị', 'PC', 'hoàn'], 'Vườn không còn nợ chị.'), lateN(owner)],
    ncc: ['Vườn nợ nhà cung cấp', s(ncc), live(ncc).length + ' khoản', 'r', () => debtBlock('dncc', 'Vườn nợ nhà cung cấp, người khác', ncc, ['Trả', 'PC', 'trả'], 'Không nợ nhà cung cấp nào.'), lateN(ncc)],
    chi: ['Sắp phải chi · 30 ngày', fout.reduce((t, x) => t + x.v, 0), fout.length + ' khoản', 'r', () => `<div class="box" style="margin-top:14px"><div class="sech"><h2>Sắp phải chi · 30 ngày</h2><a class="lnk" href="#tien">Xem dòng tiền</a></div>${flowList(fout, 'neg')}</div>`, 0],
    khach: ['Khách, đoàn nợ vườn', s(ar) + bkS, live(ar).length + bk.length + wk.length + ' khoản', 'g', () => debtBlock('dar', 'Phải thu (AR)', ar, ['Thu', 'PT', 'thu'], 'Chưa có khoản phải thu nào ghi trong sổ AR.') + `<div class="box" style="margin-top:14px"><div class="sech"><h2>Đoàn, khách lẻ còn phải thu</h2></div>${bkList || '<div class="empty">Không có đoàn, vé nào còn phải thu.</div>'}</div>`, lateN(ar)],
    tu: ['Tạm ứng chưa quyết toán', s(tu), live(tu).length + ' khoản', '', () => debtBlock('dtu', 'Tạm ứng · ai đang giữ tiền vườn', tu, ['Thu hoàn ứng', 'PT', 'thu'], 'Không có khoản tạm ứng.'), lateN(tu)],
    thu: ['Sắp thu · 30 ngày', fin.reduce((t, x) => t + x.v, 0), fin.length + ' khoản', 'g', () => `<div class="box" style="margin-top:14px"><div class="sech"><h2>Sắp thu · 30 ngày</h2><a class="lnk" href="#tien">Xem dòng tiền</a></div>${flowList(fin, 'pos')}</div>`, 0],
  };
  const sel = UI.dk || '';
  const tile = (k) => { const [n, v, u, c, , late] = T[k]; return `<div class="kc click ${sel === k ? 'sel' : ''}" data-dk="${k}"><div class="n">${n}</div><div class="v ${c} money">${money(v)}</div><div class="u">${u}${late ? ` · <b class="red">${late} quá hạn</b>` : ''} ${sel === k ? '▴' : '▾'}</div></div>`; };
  const apT = s(owner) + s(ncc), arT = s(ar) + bkS + s(tu);
  return `<div class="sech" style="margin:2px 0 8px"><h2>Phải trả (AP) <small>vườn nợ người khác · ${vnd(apT)}</small></h2></div>
    <div class="g3">${['owe', 'ncc', 'chi'].map(tile).join('')}</div>
    ${['owe', 'ncc', 'chi'].includes(sel) ? T[sel][4]() : ''}
    <div class="sech" style="margin:18px 0 8px"><h2>Phải thu (AR) <small>người khác nợ vườn, tạm ứng · ${vnd(arT)}</small></h2></div>
    <div class="g3">${['khach', 'tu', 'thu'].map(tile).join('')}</div>
    ${['khach', 'tu', 'thu'].includes(sel) ? T[sel][4]() : ''}
    <p class="muted sm" style="margin:14px 0 0">Bấm một ô để xem chi tiết, bấm lại để thu gọn. Trả / Thu: lập phiếu chi hoặc phiếu thu gắn mã khoản nợ; Tài chính đối soát sang sổ 06 (cột Mã khoản nợ) thì số "Còn" tự giảm. Tiền đoàn tạm tính bằng giá gói × số bé, trừ phần đã thu trong sổ.</p>`;
}
function debtAct(id, code) {
  const map = { dncc: 'ap', downer: 'ap', dar: 'ar', dtu: 'tu' };
  const x = debtList(map[id]).find((d) => d.code === code); if (!x) return;
  if (id === 'dncc') return voucherNew('PC', { amount: x.rest, person: x.who, reason: 'Trả ' + x.who + ': ' + short(x.text, 120), debt: x.code, debtKind: 'phải trả' });
  if (id === 'downer') return voucherNew('PC', { amount: x.rest, person: x.who || 'Chị Thương', reason: 'Hoàn tiền chị: ' + short(x.text, 120), debt: x.code, debtKind: 'vườn nợ chị' });
  if (id === 'dar') return voucherNew('PT', { amount: x.rest, person: x.who, reason: 'Thu nợ: ' + short(x.text, 120), debt: x.code, debtKind: 'phải thu' });
  return voucherNew('PT', { amount: x.rest, person: x.who, reason: 'Thu hoàn tạm ứng: ' + short(x.text, 120), debt: x.code, debtKind: 'tạm ứng' });
}

/* ---------- Quỹ ---------- */
const snum = (v) => { const t = String(v ?? ''), n = num(t); return /^\s*[-−]/.test(t) ? -n : n; };
function accState(a) {
  const ld = ACT.filter((x) => x.src === 'ledger' && x.acc === a.id);
  const since = a.openD ? ld.filter((x) => x.d && x.d >= a.openD) : [];
  const upto = (d) => a.open + sumV(since.filter((x) => x.d <= d), 'Thu') - sumV(since.filter((x) => x.d <= d), 'Chi');
  const calc = a.openD ? upto(new Date(9e15)) : null;
  const book = /\d/.test(String(a.bal)) ? snum(a.bal) : null;
  const bal = a.openD ? (book !== null ? book : calc) : null;
  return { ld, since, calc, bal, diff: a.openD && a.checkD ? a.check - upto(a.checkD) : null };
}
/** Quỹ & tài khoản (18/12 12:41): liệt kê rõ từng tài khoản, bấm vào sửa mọi thông tin và số dư đầu kỳ (0, số âm đều được), thêm tài khoản mới.
 *  Tài khoản của chị (không thuộc vườn) để riêng, không cộng vào tiền của vườn. Quỹ thuế xem ở tab Thuế. */
function accCard(a) {
  const s = accState(a), bal = a.openD ? (s.bal || 0) : 0;
  return `<div class="row click" data-acced="${esc(a.id)}"><div class="ic">${/tiền mặt/i.test(a.type + a.name) ? '💵' : /quản lý/i.test(a.type) ? '👜' : '🏦'}</div>
    <div class="t"><b>${esc(a.name || a.id)}</b> ${a.web ? '<span class="pend">chờ gửi Sheets</span>' : ''}<small>${esc([a.bank, a.no ? 'STK ' + a.no : '', a.holder, a.purpose].filter(Boolean).join(' · ') || 'Chưa có thông tin, bấm để ghi')}</small>
      <small>${a.openD ? `Đầu kỳ ${vndS(a.open)} ngày ${dmy(a.openD)} · thu ${vnd(sumV(s.since, 'Thu'))} · chi ${vnd(sumV(s.since, 'Chi'))} (${s.since.length} khoản)` : `Chưa chốt số dư đầu kỳ · ${s.ld.length} khoản trong sổ đi qua tài khoản này`}${a.st ? ' · ' + esc(a.st) : ''}</small>
      ${a.checkD ? `<small>Kiểm quỹ ${dmy(a.checkD)}: thực có ${vndS(a.check)}${s.diff !== null && a.openD ? ` · <b class="${s.diff ? 'red' : 'green'}">${s.diff ? 'lệch ' + vndS(s.diff) : 'khớp sổ'}</b>` : ''}</small>` : ''}</div>
    <div style="text-align:right"><b class="money ${bal < 0 ? 'neg' : ''}" style="font-size:18px">${vndS(bal).replace(/^\+/, '')}</b>${a.openD ? '' : '<small class="muted" style="display:block">chưa chốt đầu kỳ</small>'}
      <div class="acts" style="justify-content:flex-end;margin-top:6px"><button class="btn gh sm" data-acced="${esc(a.id)}">Sửa</button>${a.vcn ? `<button class="btn sm" data-acc="check|${esc(a.id)}">Kiểm quỹ</button>` : ''}</div></div></div>`;
}
function vFunds() {
  const vcn = ACC.filter((a) => a.vcn), mine = ACC.filter((a) => !a.vcn);
  const set = vcn.filter((a) => a.openD), total = set.reduce((t, a) => t + (accState(a).bal || 0), 0);
  const okU = REQ.filter((r) => r.st === 'ok');
  return `<div class="hero"><div class="k">QUỸ & TÀI KHOẢN CỦA VƯỜN · ${dmy(TODAY)}</div>
      <h2>${set.length ? `Vườn đang có ${money(total)}` : 'Chưa chốt số dư đầu kỳ tài khoản nào'}</h2>
      <div class="tags">${set.length < vcn.length ? `<span class="tag y">${vcn.length - set.length}/${vcn.length} tài khoản chưa chốt số dư đầu kỳ</span>` : '<span class="tag g">Đủ số dư đầu kỳ</span>'}</div>
      <p style="margin:8px 0 0;opacity:.9">Bấm vào một tài khoản để sửa tên, ngân hàng, số tài khoản, người giữ và số dư đầu kỳ (chưa có thì ghi 0, âm thì ghi số âm). Từ ngày đầu kỳ sổ tự cộng thu, trừ chi.</p></div>
    <div class="box" style="margin-top:14px"><div class="sech"><h2>Tài khoản, quỹ của vườn <small>${vcn.length}</small></h2><div class="acts"><button class="btn sm" data-acced="">＋ Thêm tài khoản</button><a class="lnk" href="${FIN_URL}" target="_blank" rel="noopener">Mở 04_TaiKhoan ↗</a></div></div>
      ${vcn.map(accCard).join('') || '<div class="empty">Chưa đọc được tab 04_TaiKhoan.</div>'}</div>
    ${okU.length ? `<div class="box" style="margin-top:14px"><div class="sech"><h2>Đã duyệt, chờ báo đã trả <small>${okU.length} phiếu · ${vnd(sumV(okU))}</small></h2></div>
      ${okU.map((r) => `<div class="row"><div class="ic">💸</div><div class="t"><b>${esc(short(r.text, 90))}</b><small>${esc(r.code)} · ${esc(r.who || '')}${r.decD ? ' · chị duyệt ' + esc(r.decD) : ''}</small></div><b class="money neg">${vnd(r.v)}</b>${can('thanhtoan') ? `<button class="btn sm" data-paid="${esc(r.code)}">Báo đã trả</button>` : ''}</div>`).join('')}</div>` : ''}
    <div class="box" style="margin-top:14px"><div class="sech"><h2>Tài khoản của chị · để riêng <small>không cộng vào tiền của vườn</small></h2><a class="lnk" href="#congno">Vườn nợ chị</a></div>
      ${mine.map(accCard).join('') || '<div class="empty">Chưa có.</div>'}
      <p class="muted sm" style="margin:8px 0 0">Khoản chị trả từ các tài khoản này được ghi là vườn nợ chị (xem ở Công nợ). Quỹ thuế để riêng ở tab <a href="#thue">Thuế</a>.</p></div>`;
}
/** Sửa mọi thông tin một tài khoản, hoặc thêm tài khoản mới (id rỗng). */
function accEdit(id) {
  const a = ACC.find((x) => x.id === id), add = !a, x = a || { vcn: true, type: 'Ngân hàng' };
  const types = [...new Set(['Ngân hàng', 'Tiền mặt', 'Quỹ quản lý', 'Chi hộ ngoài quỹ'].concat(ACC.map((q) => q.type).filter(Boolean)))];
  modal(add ? 'Thêm tài khoản' : 'Tài khoản · ' + esc(x.name || x.id), `
    <div class="two"><label>Tên gọi<input name="name" value="${esc(x.name || '')}" placeholder="Ví dụ: Techcombank vườn"></label><label>Ngân hàng<input name="bank" value="${esc(x.bank || '')}" placeholder="Để trống nếu tiền mặt"></label></div>
    <div class="two"><label>Số tài khoản<input name="no" value="${esc(x.no || '')}" inputmode="numeric"></label><label>Người đứng tên / giữ<input name="holder" value="${esc(x.holder || '')}"></label></div>
    <label>Mục đích<input name="purpose" value="${esc(x.purpose || '')}" placeholder="Ví dụ: khách chuyển khoản, chi vận hành"></label>
    <div class="two"><label>Loại<select name="type">${types.map((t) => `<option ${t === x.type ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Tiền này của ai<select name="vcn"><option value="1" ${x.vcn ? 'selected' : ''}>Của vườn (cộng vào quỹ)</option><option value="0" ${x.vcn ? '' : 'selected'}>Của chị (để riêng)</option></select></label></div>
    <div class="two"><label>Số dư đầu kỳ (đồng, âm thì ghi dấu −)<input name="open" inputmode="numeric" value="${x.openD ? (x.open < 0 ? '-' : '') + Math.abs(x.open).toLocaleString('vi-VN') : '0'}"></label><label>Ngày đầu kỳ<input type="date" name="openDate" value="${isoOf(x.openD || TODAY)}"></label></div>
    <label>Trạng thái<input name="st" value="${esc(x.st || '')}" placeholder="Đang dùng"></label>
    <label>Ghi chú (không bắt buộc)<input name="note" placeholder="Ví dụ: theo sao kê VCB 17/12"></label>
    <p class="muted sm" style="margin:0">Lưu trên web ngay, Financial OS · 04_TaiKhoan nhận ở đợt gửi tới. Số dư theo sổ do công thức Financial OS tự tính.</p>`, async (el) => {
    const b = { name: fv(el, 'name'), bank: fv(el, 'bank'), no: fv(el, 'no'), holder: fv(el, 'holder'), purpose: fv(el, 'purpose'), type: fv(el, 'type'), st: fv(el, 'st'), vcn: fv(el, 'vcn') === '1' ? 1 : 0, note: fv(el, 'note') };
    if (!b.name) throw new Error('Ghi tên tài khoản');
    const ov = fv(el, 'open').replace('−', '-'), od = fv(el, 'openDate');
    if (add || !a.openD || snum(ov) !== a.open || od !== isoOf(a.openD)) { b.open = ov === '' ? '0' : ov; b.openDate = od; }
    if (add) b.add = 1; else b.code = id;
    await api('acc', b); toast(add ? 'Đã thêm tài khoản' : 'Đã lưu tài khoản'); await load(false, false);
  }, add ? 'Thêm' : 'Lưu');
}
function accForm(kind, id) {
  const a = ACC.find((x) => x.id === id); if (!a) return;
  if (kind === 'open') return modal('Chốt số dư đầu kỳ · ' + esc(a.name), `<div class="note">Ghi số tiền thật trong tài khoản vào cuối một ngày (xem app ngân hàng, hoặc đếm tiền mặt). Từ ngày đó sổ 06 tự cộng thu, trừ chi.</div>
      <div class="two"><label>Ngày chốt<input type="date" name="d" value="${isoOf(a.openD || TODAY)}"></label><label>Số dư cuối ngày đó (đồng)<input name="v" inputmode="numeric" value="${a.openD ? a.open.toLocaleString('vi-VN') : ''}"></label></div>
      <label>Người giữ / đứng tên<input name="holder" value="${esc(a.holder || '')}"></label><label>Ghi chú (không bắt buộc)<input name="note" placeholder="Ví dụ: theo sao kê VCB 17/12"></label>
      <p class="muted sm" style="margin:0">Ghi vào 04_TaiKhoan: Số dư đầu kỳ, Ngày đầu kỳ, Người đứng tên / giữ. Tổng thu, tổng chi, số dư theo sổ do công thức Financial OS tự tính.</p>`, async (el) => {
    if (!fv(el, 'v')) throw new Error('Ghi số dư');
    const b = { code: id, open: fv(el, 'v'), openDate: fv(el, 'd'), note: fv(el, 'note') };
    if (fv(el, 'holder') !== (a.holder || '')) b.holder = fv(el, 'holder');
    await api('acc', b); toast('Đã chốt số dư đầu kỳ'); await load(false, false);
  });
  const s = accState(a);
  modal('Kiểm quỹ · ' + esc(a.name), `<div class="note">Sổ đang tính: <b>${vnd(s.bal || 0)}</b>. Đếm tiền mặt hoặc xem số dư ngân hàng rồi ghi số thật vào đây.</div>
    <div class="two"><label>Ngày kiểm<input type="date" name="d" value="${isoOf(TODAY)}"></label><label>Số tiền thực có (đồng)<input name="v" inputmode="numeric"></label></div>
    <label>Ghi chú (không bắt buộc)<input name="note" placeholder="Ví dụ: đếm két cuối ngày, thủ quỹ Duy"></label>
    <p class="muted sm" style="margin:0">Ghi vào 04_TaiKhoan: Số dư đối chiếu, Ngày đối chiếu. Lệch thì Tài chính tìm khoản chưa vào sổ.</p>`, async (el) => {
    if (!fv(el, 'v')) throw new Error('Ghi số tiền thực có');
    await api('acc', { code: id, check: fv(el, 'v'), checkDate: fv(el, 'd'), note: fv(el, 'note') });
    const diff = num(fv(el, 'v')) - (s.bal || 0);
    toast(diff ? 'Đã ghi kiểm quỹ · lệch ' + vndS(diff) : 'Đã ghi kiểm quỹ · khớp sổ', !!diff); await load(false, false);
  }, 'Ghi kiểm quỹ');
}

/* ---------- Thuế hộ kinh doanh (quy định từ 01/01/2026) ---------- */
const TAXLIM = 1e9;
const TAXG = {
  dv: { n: 'Dịch vụ: vé, trải nghiệm, hoạt động đoàn', vat: 5, pit: 2 },
  au: { n: 'Ăn uống', vat: 3, pit: 1.5 },
  hh: { n: 'Bán hàng hoá, nông sản, quà', vat: 1, pit: 0.5 },
  lt: { n: 'Lưu trú, cắm trại qua đêm', vat: 5, pit: 2 },
  ct: { n: 'Cho thuê mặt bằng, tài sản', vat: 5, pit: 5 },
  coc: { n: 'Tiền cọc (chưa tính, tính khi đoàn đi)', none: 1 },
  ko: { n: 'Không phải doanh thu (góp vốn, vay, hoàn ứng, thu hộ)', none: 1 },
};
const TAX_SRC = [
  ['Thư viện pháp luật: thuế hộ kinh doanh 2026', 'https://thuvienphapluat.vn/phap-luat-doanh-nghiep/bai-viet/thue-ho-kinh-doanh-2026-cach-tinh-thue-ke-khai-thue-moi-nhat-20327.html'],
  ['Luật Dân Việt: thuế hộ kinh doanh 2026', 'https://luatdanviet.com.vn/thue-ho-kinh-doanh-2026'],
  ['eHotel: thuế lưu trú 2026', 'https://ehotel.vn/thue-nha-nghi-khach-san-2026'],
  ['Kế toán Thuận Thiên: thuế quán ăn, cà phê', 'https://ketoanthuanthien.vn/kien-thuc/tinh-thue-cho-quan-ca-phe/'],
];
const rateOf = (g) => Object.assign({}, TAXG[g], (TAXS().rates || {})[g] || {});
const CAT_TAX = { 'Doanh thu đoàn': 'dv', 'Doanh thu khách lẻ': 'dv', 'Bán hàng': 'hh' };
function taxGroup(a) {
  const T = TAXS(), k = a.src + '|' + a.code;
  if ((T.rows || {})[k]) return [T.rows[k], 'chị chọn'];
  if (a.cat && (T.cats || {})[a.cat]) return [T.cats[a.cat], 'theo cấu phần'];
  const t = fold(a.text + ' ' + a.cat + ' ' + a.kind);
  if (/chuyen noi bo|gop von|vay |hoan ung|hoan tien|thu ho|rut tien|chi chuyen|chi gop/.test(t)) return ['ko', 'tự nhận'];
  if (/\bcoc\b|dat coc/.test(t)) return ['coc', 'tự nhận'];
  if (a.cat && CAT_TAX[a.cat]) return [CAT_TAX[a.cat], 'theo cấu phần'];
  if (/luu tru|homestay|cam trai|qua dem|phong nghi/.test(t)) return ['lt', 'tự nhận'];
  if (/cho thue|thue mat bang/.test(t)) return ['ct', 'tự nhận'];
  if (/\ban\b|uong|mon |bep|buffet|ca phe|cafe|nuoc|com |lau|banh/.test(t)) return ['au', 'tự nhận'];
  if (/ban hang|nong san|qua tang|rau|trai cay|san pham/.test(t)) return ['hh', 'tự nhận'];
  return ['dv', 'mặc định'];
}
const isTaxPay = (a) => a.k === 'Chi' && (/^thuế/i.test(a.cat || '') || /(^|[^\p{L}])thuế([^\p{L}]|$)/iu.test(a.text || ''));
/** Thuế theo doanh thu cộng dồn (D theo nhóm). method: rate | income. */
function taxOf(byG, chi, method) {
  const D = Object.entries(byG).filter(([g]) => !TAXG[g] || !TAXG[g].none).reduce((t, [, v]) => t + v, 0);
  const o = { D, vat: 0, pit: 0, method: D > 3e9 ? 'income' : method, lines: [] };
  if (D <= TAXLIM) return o;
  Object.entries(byG).forEach(([g, v]) => {
    const r = rateOf(g); if (r.none || !v) return;
    const vat = v * r.vat / 100, part = v - TAXLIM * v / D, pit = o.method === 'rate' ? part * r.pit / 100 : 0;
    o.vat += vat; o.pit += pit; o.lines.push({ g, v, vat, part, pit, r });
  });
  if (o.method === 'income') { const rate = D <= 3e9 ? 15 : D <= 50e9 ? 17 : 20; o.incRate = rate; o.pit = Math.max(0, (D - chi) * rate / 100); }
  return o;
}
function taxYear(Y) {
  const a = new Date(Y, 0, 1), b = new Date(Y, 11, 31), T = TAXS(), accs = T.accs && T.accs.length ? new Set(T.accs) : null;
  const thu = ACT.filter((x) => x.k === 'Thu' && x.src !== 'req' && x.d && x.d >= a && x.d <= b && (!accs || !x.acc || accs.has(x.acc))).map((x) => Object.assign({}, x, { tg: taxGroup(x) }));
  const chiAll = ACT.filter((x) => x.k === 'Chi' && x.d && x.d >= a && x.d <= b && !isTaxPay(x));
  const chiDoc = chiAll.filter((x) => x.link || x.src === 'req');
  const method = T.method || 'rate';
  const cum = (end) => { const g = {}; thu.filter((x) => x.d <= end).forEach((x) => { g[x.tg[0]] = (g[x.tg[0]] || 0) + x.v; }); return g; };
  const chiTo = (end) => chiDoc.filter((x) => x.d <= end).reduce((t, x) => t + x.v, 0);
  const Q = [1, 2, 3, 4].map((q) => { const e = new Date(Y, q * 3, 0); return { q, a: new Date(Y, q * 3 - 3, 1), e, t: taxOf(cum(e), chiTo(e), method) }; });
  Q.forEach((x, i) => { const p = i ? Q[i - 1].t : { vat: 0, pit: 0, D: 0 }; x.dD = x.t.D - p.D; x.dVat = x.t.vat - p.vat; x.dPit = x.t.pit - p.pit; });
  const full = taxOf(cum(b), chiTo(b), method), alt = taxOf(cum(b), chiTo(b), method === 'rate' ? 'income' : 'rate');
  const paid = ACT.filter((x) => isTaxPay(x) && x.d && x.d >= a && x.d <= new Date(Y + 1, 2, 31)).reduce((t, x) => t + x.v, 0);
  const total = full.vat + full.pit;
  return { Y, thu, chiAll, chiDoc, Q, full, alt, D: full.D, total, paid, reserve: total - paid, coc: thu.filter((x) => x.tg[0] === 'coc').reduce((t, x) => t + x.v, 0), ko: thu.filter((x) => x.tg[0] === 'ko').reduce((t, x) => t + x.v, 0) };
}
function taxDeadlines(Y, crossed) {
  const L = [
    [new Date(Y, 3, 30), `Khai, nộp thuế quý 1/${Y}`, crossed],
    [new Date(Y, 6, 31), `Khai, nộp thuế quý 2/${Y}`, crossed],
    [new Date(Y, 9, 31), `Khai, nộp thuế quý 3/${Y}`, crossed],
    [new Date(Y + 1, 0, 31), `Khai, nộp thuế quý 4/${Y}`, crossed],
    [new Date(Y + 1, 0, 31), `Thông báo doanh thu năm ${Y} (nếu cả năm từ 1 tỷ trở xuống)`, !crossed],
    [new Date(Y + 1, 2, 31), `Quyết toán thuế TNCN năm ${Y} (nếu chọn cách tính theo thu nhập)`, crossed],
  ];
  if (Y === 2026) L[0][0] = new Date(2026, 4, 4); // 30/4 trùng nghỉ lễ, dời sang 04/5/2026
  return L.map(([d, t, on]) => ({ d, t, on }));
}
function vTax() {
  const Y = UI.ty || TODAY.getFullYear(), X = taxYear(Y), T = TAXS(), U = UNIT(), F = X.full, crossed = X.D > TAXLIM;
  const prog = Math.min(100, pct(X.D, TAXLIM)), dl = taxDeadlines(Y, crossed), next = dl.filter((x) => x.on && x.d >= TODAY).sort((a, b) => a.d - b.d)[0];
  const byG = {}; X.thu.forEach((x) => { byG[x.tg[0]] = (byG[x.tg[0]] || 0) + x.v; });
  const chiS = sumV(X.chiAll), docS = sumV(X.chiDoc), profit = X.D - chiS;
  const method = F.method, altBetter = X.alt.pit < F.pit - 1;
  const tf = UI.tf || 'all', list = X.thu.filter((x) => tf === 'all' || x.tg[0] === tf).sort((a, b) => (b.d || 0) - (a.d || 0));
  return `<div class="hero"><div class="k">THUẾ ${esc(U.name.toUpperCase())} · NĂM ${Y}</div>
      <h2>${crossed ? `Doanh thu đã vượt 1 tỷ · thuế tạm tính ${money(X.total)}` : `Doanh thu ${money(X.D)} · chưa tới ngưỡng 1 tỷ, chưa phải nộp GTGT, TNCN`}</h2>
      <div class="meter ${prog >= 80 ? 'r' : ''}" style="margin:10px 0 4px;background:rgba(255,255,255,.25)"><i style="width:${prog}%"></i></div>
      <small style="opacity:.9">${prog}% ngưỡng 1 tỷ/năm${!crossed ? ` · còn ${money(TAXLIM - X.D)}` : ''}${prog >= 80 && !crossed ? ' · sắp chạm ngưỡng: chuẩn bị hoá đơn điện tử, sổ doanh thu' : ''}</small>
      <div class="pl"><div><small>Thuế GTGT</small><b>${money(F.vat)}</b></div><div><small>Thuế TNCN · ${method === 'rate' ? 'theo tỷ lệ' : 'theo thu nhập ' + (F.incRate || 15) + '%'}</small><b>${money(F.pit)}</b></div><div><small>Đã nộp · nên để riêng</small><b>${money(X.paid)} · ${money(Math.max(0, X.reserve))}</b></div></div></div>
    <div class="per" style="margin:12px 0"><div class="nav"><button data-ty="-1" aria-label="Năm trước">‹</button><b>Năm ${Y}</b><button data-ty="1" aria-label="Năm sau">›</button></div>${ME.chi ? '<button class="btn gh sm" data-taxset="1">⚙ Cài đặt thuế</button>' : ''}</div>
    ${next ? `<div class="warn ${next.d - TODAY < 15 * 864e5 ? '' : 'g'}">📅 Hạn gần nhất: <b>${dmy(next.d)}</b> · ${esc(next.t)}${crossed ? '' : ' · không cần nộp tiền thuế, chỉ báo doanh thu'}</div>` : ''}
    <div class="two3" style="margin-top:14px">
      <div class="box"><div class="sech"><h2>Theo quý <small>khai theo quý từ quý doanh thu vượt 1 tỷ</small></h2></div>
        <div class="tw"><table class="ft"><thead><tr><th class="l">Quý</th><th>Doanh thu</th><th>Cộng dồn</th><th>GTGT</th><th>TNCN</th><th class="l">Hạn</th></tr></thead><tbody>
        ${X.Q.map((q, i) => `<tr><td class="l"><b style="font-weight:600">Quý ${q.q}</b><small>${dm(q.a)} – ${dm(q.e)}</small></td><td class="money">${q.dD ? money(q.dD) : '—'}</td><td class="money">${money(q.t.D)}</td>
          <td class="money">${q.dVat > 0.5 ? vnd(q.dVat) : '—'}</td><td class="money">${q.dPit > 0.5 ? vnd(q.dPit) : '—'}</td><td class="l"><span class="tag ${q.t.D > TAXLIM ? (dl[i].d < TODAY ? 'x' : 'y') : 'x'}">${dm(dl[i].d)}</span></td></tr>`).join('')}
        <tr><td class="l"><b>Cả năm</b></td><td class="money"><b>${money(X.D)}</b></td><td></td><td class="money"><b>${vnd(F.vat)}</b></td><td class="money"><b>${vnd(F.pit)}</b></td><td></td></tr></tbody></table></div>
        <p class="muted sm" style="margin:8px 0 0">Thuế quý = thuế tính trên doanh thu cộng dồn tới hết quý trừ phần đã tính ở quý trước. GTGT tính trên toàn bộ doanh thu năm khi vượt 1 tỷ; TNCN theo tỷ lệ chỉ tính trên phần vượt 1 tỷ (chia theo tỷ trọng từng nhóm ngành).</p></div>
      <div class="box"><div class="sech"><h2>Hạn khai, nộp ${Y}</h2></div>
        ${dl.map((x) => `<div class="row" style="${x.on ? '' : 'opacity:.45'}"><div class="ic"><span class="tag ${x.on && x.d >= TODAY ? (x.d - TODAY < 15 * 864e5 ? 'r' : 'y') : 'x'}">${dm(x.d)}</span></div><div class="t"><b>${esc(x.t)}</b><small>${x.on ? (x.d < TODAY ? 'đã qua' : 'còn ' + Math.ceil((x.d - TODAY) / 864e5) + ' ngày') : 'không áp dụng với số hiện tại'}</small></div></div>`).join('')}
        <p class="muted sm" style="margin:8px 0 0">Hạn quý là ngày cuối tháng đầu quý sau. Từ 2026 không còn thuế khoán, hộ tự khai theo doanh thu thực tế.</p></div></div>
    <div class="box" style="margin-top:14px"><div class="sech"><h2>Doanh thu tính thuế theo nhóm ngành</h2></div>
      <div class="tw"><table class="ft"><thead><tr><th class="l">Nhóm ngành</th><th>Doanh thu</th><th>GTGT %</th><th>TNCN %</th><th>GTGT</th><th>TNCN</th></tr></thead><tbody>
      ${Object.keys(TAXG).filter((g) => byG[g]).map((g) => { const r = rateOf(g), l = F.lines.find((x) => x.g === g) || {}; return `<tr class="click" data-tf="${g}"><td class="l"><b style="font-weight:600">${esc(r.n)}</b><small>${X.thu.filter((x) => x.tg[0] === g).length} khoản · bấm để xem</small></td><td class="money">${vnd(byG[g])}</td>
        <td class="money">${r.none ? '—' : r.vat + '%'}</td><td class="money">${r.none ? '—' : method === 'rate' ? r.pit + '%' : '—'}</td><td class="money">${l.vat ? vnd(l.vat) : '—'}</td><td class="money">${l.pit ? vnd(l.pit) : '—'}</td></tr>`; }).join('') || '<tr><td class="l muted" colspan="6">Năm này chưa có khoản thu nào trong sổ.</td></tr>'}
      </tbody></table></div>
      ${X.coc ? `<p class="muted sm" style="margin:8px 0 0">Tiền cọc ${vnd(X.coc)} chưa tính vào doanh thu. Khi đoàn đi xong, chị đổi nhóm khoản cọc sang Dịch vụ (bấm dòng ở bảng dưới).</p>` : ''}</div>
    <div class="two3" style="margin-top:14px">
      <div class="box"><div class="sech"><h2>Hai cách tính TNCN <small>doanh thu 1 đến 3 tỷ được chọn</small></h2></div>
        <div class="row"><div class="ic">%</div><div class="t"><b>Theo tỷ lệ trên doanh thu</b><small>tỷ lệ ngành × (doanh thu − 1 tỷ). Không cần chứng minh chi phí.</small></div><b class="money">${vnd(method === 'rate' ? F.pit : X.alt.pit)}</b></div>
        <div class="row"><div class="ic">15%</div><div class="t"><b>Theo thu nhập</b><small>15% × (doanh thu − chi phí có hoá đơn, chứng từ). Phải giữ sổ, chứng từ đầy đủ; chọn thì giữ 2 năm.</small></div><b class="money">${vnd(method === 'income' ? F.pit : X.alt.pit)}</b></div>
        <p class="muted sm" style="margin:8px 0 0">Đang dùng: <b>${method === 'rate' ? 'theo tỷ lệ' : 'theo thu nhập'}</b>${X.D > 3e9 ? ' (trên 3 tỷ bắt buộc theo thu nhập)' : ''}.${crossed && altBetter ? ` Cách còn lại thấp hơn ${vnd(F.pit - X.alt.pit)}, chị hỏi kế toán trước khi đổi.` : ''}</p></div>
      <div class="box"><div class="sech"><h2>Lời lỗ năm ${Y} sau thuế</h2><a class="lnk" href="#loilo">Lời lỗ chi tiết</a></div>
        <div class="row"><div class="t"><b>Doanh thu tính thuế</b></div><b class="money pos">${vnd(X.D)}</b></div>
        <div class="row"><div class="t"><b>Chi phí trong sổ</b><small>${vnd(docS)} có chứng từ · ${vnd(chiS - docS)} chưa có link chứng từ</small></div><b class="money neg">${vnd(chiS)}</b></div>
        <div class="row"><div class="t"><b>Thuế tạm tính</b></div><b class="money neg">${vnd(X.total)}</b></div>
        <div class="row"><div class="t"><b>Lời sau thuế</b></div><b class="money ${profitCls(profit - X.total)}" style="font-size:18px">${vndS(profit - X.total)}</b></div></div></div>
    <div class="box" id="taxrows" style="margin-top:14px"><div class="sech"><h2>Từng khoản thu ${tf !== 'all' ? '· ' + esc(rateOf(tf).n) : ''} <small>${list.length} khoản</small></h2>${tf !== 'all' ? '<button class="lnk" data-tf="all">Xem tất cả</button>' : ''}</div>
      ${list.length ? `<div class="tw"><table class="ft wide"><thead><tr><th class="l">Ngày</th><th class="l">Nội dung</th><th class="l">Nhóm ngành</th><th>Số tiền</th></tr></thead><tbody>
      ${list.slice(0, 300).map((x) => `<tr><td class="l">${dmy(x.d)}</td><td class="l"><b style="font-weight:600">${esc(short(x.text, 80))}</b><small>${esc(x.code)}${x.cat ? ' · ' + esc(x.cat) : ''}${x.acc ? ' · ' + esc(accName(x.acc)) : ''}</small></td>
        <td class="l">${ME.chi ? `<select data-tgrow="${x.src}|${esc(x.code)}">${Object.entries(TAXG).map(([g, r]) => `<option value="${g}" ${x.tg[0] === g ? 'selected' : ''}>${esc(r.n)}</option>`).join('')}</select>` : esc(rateOf(x.tg[0]).n)}<small>${esc(x.tg[1])}</small></td><td class="money">${vnd(x.v)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Không có khoản nào.</div>'}</div>
    <div class="box" style="margin-top:14px"><div class="sech"><h2>Cần chuẩn bị</h2></div>
      <div class="row"><div class="ic">${crossed ? '⚠️' : '○'}</div><div class="t"><b>Hoá đơn điện tử</b><small>Bắt buộc khi doanh thu năm trên 1 tỷ. Bán lẻ tại vườn nên dùng hoá đơn khởi tạo từ máy tính tiền.</small></div></div>
      <div class="row"><div class="ic">📒</div><div class="t"><b>Sổ doanh thu, sổ chi phí</b><small>Hộ tự khai theo doanh thu thật: sổ 06 là sổ chính. Mỗi khoản thu nên có phiếu thu, mỗi khoản chi có hoá đơn hoặc phiếu chi.</small></div></div>
      <div class="row"><div class="ic">🏦</div><div class="t"><b>Tài khoản ngân hàng của hộ</b><small>Tiền khách chuyển vào tài khoản nào cũng tính là doanh thu của hộ. Nên thu về đúng tài khoản HKD đã đăng ký.</small></div></div>
      <div class="row"><div class="ic">🧾</div><div class="t"><b>Chi phí có chứng từ</b><small>${vnd(chiS - docS)} chi phí năm nay chưa có link chứng từ trong sổ. Nếu chọn cách tính theo thu nhập, khoản thiếu chứng từ không được trừ.</small></div></div></div>
    <div class="warn blk" style="margin-top:14px"><b>Số ở trang này là tạm tính</b> để chị để riêng tiền và nhớ hạn, chưa phải tờ khai. Căn cứ: Nghị định 68/2026/NĐ-CP (sửa đổi bởi Nghị định 141/2026/NĐ-CP), Luật Thuế TNCN 109/2025/QH15, Luật Thuế GTGT 48/2024/QH15. Tỷ lệ từng ngành chị cho kế toán xem lại trong Cài đặt thuế trước khi khai.
      <div class="sm" style="margin-top:6px">${TAX_SRC.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}</div></div>`;
}
function taxSettings() {
  const T = TAXS(), U = UNIT(), cats = [...new Set(ACT.filter((a) => a.k === 'Thu' && a.cat).map((a) => a.cat).concat(CAT_THU))];
  const accSel = T.accs && T.accs.length ? new Set(T.accs) : null;
  modal('Cài đặt thuế', `<div class="two"><label>Tên đơn vị nộp thuế (in trên phiếu)<input name="name" value="${esc(U.name)}"></label><label>Chủ hộ<input name="owner" value="${esc(U.owner)}"></label></div>
    <div class="two"><label>Mã số thuế<input name="mst" value="${esc(U.mst)}"></label><label>Địa chỉ<input name="addr" value="${esc(U.addr)}"></label></div>
    <label>Cách tính TNCN<select name="method"><option value="rate" ${(T.method || 'rate') === 'rate' ? 'selected' : ''}>Theo tỷ lệ trên doanh thu (phần vượt 1 tỷ)</option><option value="income" ${T.method === 'income' ? 'selected' : ''}>Theo thu nhập: 15% × (doanh thu − chi phí)</option></select></label>
    <div><b class="sm">Doanh thu tính từ tài khoản</b>${ACC.map((a) => `<label class="ck" style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="acc" value="${esc(a.id)}" ${!accSel || accSel.has(a.id) ? 'checked' : ''}> ${esc(a.name)}</label>`).join('')}</div>
    <div><b class="sm">Tỷ lệ theo nhóm ngành (%)</b>${Object.entries(TAXG).filter(([, r]) => !r.none).map(([g]) => { const r = rateOf(g); return `<div class="two" style="align-items:end"><label>${esc(r.n)} · GTGT<input name="vat_${g}" inputmode="decimal" value="${r.vat}"></label><label>TNCN<input name="pit_${g}" inputmode="decimal" value="${r.pit}"></label></div>`; }).join('')}</div>
    <div><b class="sm">Cấu phần thu thuộc nhóm nào</b>${cats.map((c) => `<label>${esc(c)}<select name="cat" data-c="${esc(c)}"><option value="">Tự nhận theo nội dung</option>${Object.entries(TAXG).map(([g, r]) => `<option value="${g}" ${(T.cats || {})[c] === g ? 'selected' : ''}>${esc(r.n)}</option>`).join('')}</select></label>`).join('')}</div>
    <p class="muted sm" style="margin:0">Lưu trên web, chỉ chị sửa. Mặc định theo bài hướng dẫn 2026: dịch vụ 5% + 2%, ăn uống 3% + 1,5%, hàng hoá 1% + 0,5%, cho thuê tài sản 5% + 5%.</p>`, async (el) => {
    const rates = {}; Object.keys(TAXG).filter((g) => !TAXG[g].none).forEach((g) => { rates[g] = { vat: parseFloat(fv(el, 'vat_' + g).replace(',', '.')) || 0, pit: parseFloat(fv(el, 'pit_' + g).replace(',', '.')) || 0 }; });
    const accs = [...el.querySelectorAll('[name="acc"]')].filter((x) => x.checked).map((x) => x.value);
    const catMap = {}; el.querySelectorAll('[name="cat"]').forEach((x) => { if (x.value) catMap[x.dataset.c] = x.value; });
    const j = await api('taxSave', { name: fv(el, 'name'), owner: fv(el, 'owner'), mst: fv(el, 'mst'), addr: fv(el, 'addr'), method: fv(el, 'method'), accs: accs.length === ACC.length ? [] : accs, rates, cats: catMap });
    RAW.tax = j.result; toast('Đã lưu cài đặt thuế'); render();
  });
}
async function taxRowSet(key, g, sel) {
  sel.disabled = true;
  try { const j = await api('taxSave', { rowSet: { [key]: g } }); RAW.tax = j.result; toast('Đã đổi nhóm ngành'); render(); } catch (err) { sel.disabled = false; toast(err.message, 1); }
}

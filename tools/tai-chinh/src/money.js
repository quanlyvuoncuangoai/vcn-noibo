/* Phòng Tài chính · phần "Tiền của chị" và "Lời lỗ" (18/12).
 * Không cần nhập tay: số lấy từ sổ 06, Nhập nhanh, AP/AR, phiếu chi, KeHoach, lịch đoàn (Sales OS),
 * vé khách lẻ (Đặt vé Web) và giá, vốn từng gói (Product OS · Gói & Combo). */

/* ---------- dữ liệu thêm ---------- */
let BK = [], WALK = [], PKG = [];
const pdx = (s) => { s = String(s || '').trim(); const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : pdv(s); };
const isTest = (...a) => a.some((s) => /\[(thử|test)\]|^thu-/i.test(String(s || '')));
function pkgOf(prog) {
  const f = fold(prog); if (!f) return null;
  return PKG.find((p) => f.includes(fold(p.name)) || fold(p.name).includes(f)) || null;
}
function buildMoney() {
  const F = RAW.fin || {};
  PKG = (F.pkg || []).map((o) => ({ code: o['Mã gói'], name: o['Gói / combo'], unit: o['ĐVT bán'] || '', vlo: num(o['Vốn thấp / ĐVT']), vhi: num(o['Vốn cao / ĐVT']), price: num(o['Giá trường / đề nghị']) || num(o['Mốc giá cao']) })).filter((p) => p.name);
  BK = (RAW.bookings || []).map((o) => {
    const kids = num(o['Trẻ em']), adults = num(o['Người lớn']), pk = pkgOf(o['Chương trình']);
    const b = { id: o['Booking ID'], name: o['Khách / đoàn'] || '', d: pdv(o['Ngày trải nghiệm']), prog: o['Chương trình'] || '', kids, adults, total: num(o['Tổng khách']) || kids + adults,
      dep: o['Tình trạng cọc'] || '', stage: o['Giai đoạn'] || '', who: o['Phụ trách'] || '', test: isTest(o['Khách / đoàn'], o['Ghi chú'], o['Booking ID']), pk };
    b.rev = pk && pk.price ? kids * pk.price : 0;
    b.cost = pk && pk.vhi ? kids * pk.vhi : 0;
    const ac = ACT.filter((a) => a.bk === b.id || a.proj === b.id);
    b.actThu = ac.filter((a) => a.k === 'Thu').reduce((t, a) => t + a.v, 0);
    b.actChi = ac.filter((a) => a.k === 'Chi').reduce((t, a) => t + a.v, 0);
    b.cancel = /hủy|huỷ/i.test(b.stage);
    return b;
  }).filter((b) => b.id && b.d);
  WALK = (RAW.walkins || []).map((o) => ({ id: o['Mã đặt chỗ'], d: pdx(o['Ngày đến']), name: o['Họ tên'] || '', adults: num(o['Người lớn']), kids: num(o['Bé 3-12']) + num(o['Bé dưới 3']),
    total: num(o['Tổng']), paid: num(o['Đã trả']) || num(o['Cọc']), rest: num(o['Còn lại']), st: o['Trạng thái'] || '', pay: o['Thanh toán'] || '', test: isTest(o['Họ tên'], o['Ghi chú khách'], o['Nguồn']) })).filter((w) => w.id && w.d);
}

/* ---------- kỳ: tháng / quý / năm ---------- */
function period(kind, off) {
  const y = TODAY.getFullYear(), m = TODAY.getMonth();
  if (kind === 'y') { const a = new Date(y + off, 0, 1); return { a, b: new Date(y + off, 11, 31), label: 'Năm ' + (y + off), short: String(y + off) }; }
  if (kind === 'q') { const q0 = Math.floor(m / 3) + off, a = new Date(y, q0 * 3, 1), b = new Date(a.getFullYear(), a.getMonth() + 3, 0); return { a, b, label: `Quý ${Math.floor(a.getMonth() / 3) + 1}/${a.getFullYear()}`, short: `Q${Math.floor(a.getMonth() / 3) + 1}` }; }
  const a = new Date(y, m + off, 1); return { a, b: new Date(a.getFullYear(), a.getMonth() + 1, 0), label: `Tháng ${a.getMonth() + 1}/${a.getFullYear()}`, short: `T${a.getMonth() + 1}` };
}
const sumV = (a, k) => a.filter((x) => !k || x.k === k).reduce((t, x) => t + x.v, 0);
const apRows = () => ((RAW.fin || {}).ap || []).map((x) => ({ code: x['Mã khoản'], d: pdv(x['Ngày ghi nhận']), type: x['Loại khoản'] || '', who: x['Đối tác / người'] || '', text: x['Nội dung'] || '', rest: num(x['Còn theo sổ']), due: pdv(x['Hạn xử lý']), st: x['Tình trạng nguồn'] || '' })).filter((x) => x.rest > 0);
const arRows = () => ((RAW.fin || {}).ar || []).map((x) => ({ code: x['Mã khoản'], who: x['Đối tác / người'] || '', text: x['Nội dung'] || '', rest: num(x['Còn theo sổ']), due: pdv(x['Hạn xử lý']) })).filter((x) => x.rest > 0);
const isOwner = (x) => /nợ chị|chị thương/i.test(x.type + ' ' + x.who);

/* ---------- dòng tiền 30 ngày ---------- */
function flow30() {
  const mon = new Date(TODAY); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const end = new Date(TODAY); end.setDate(end.getDate() + 30);
  const weeks = [0, 1, 2, 3, 4].map((i) => { const a = new Date(mon); a.setDate(a.getDate() + i * 7); const b = new Date(a); b.setDate(b.getDate() + 6); return { a, b, inn: [], out: [], maybe: [] }; }).filter((w) => w.a <= end);
  const put = (d, side, item) => { const dd = !d || d < TODAY ? TODAY : d; if (dd > end) return; const w = weeks.find((x) => dd >= x.a && dd <= x.b); if (w) w[side].push(Object.assign({ late: d && d < TODAY }, item)); };
  BK.filter((b) => !b.test && !b.cancel && b.d >= TODAY).forEach((b) => {
    if (b.rev) put(b.d, 'inn', { t: `Đoàn ${b.name} · ${b.kids} bé`, v: Math.max(0, b.rev - b.actThu), src: 'Lịch đoàn · tạm tính theo giá gói', est: true });
    if (b.cost) put(b.d, 'out', { t: `Vốn đoàn ${b.name}`, v: Math.max(0, b.cost - b.actChi), src: 'Giá vốn gói × số bé', est: true });
  });
  WALK.filter((w) => !w.test && w.d >= TODAY && (w.rest || (!w.paid && w.total))).forEach((w) => put(w.d, 'inn', { t: `Khách lẻ ${w.name || w.id}`, v: w.rest || w.total, src: 'Vé web · phần còn lại' }));
  PLAN.filter((p) => !p.drop && !p.cf && p.sure !== 'Kịch bản').forEach((p) => put(p.d, p.k === 'Thu' ? 'inn' : 'out', { t: p.text, v: p.v, src: 'Dự toán · ' + projName(p.proj) }));
  REQ.filter((r) => r.st === 'ok').forEach((r) => put(r.due, 'out', { t: r.text, v: r.v, src: 'Phiếu đã duyệt, chưa trả' }));
  REQ.filter((r) => r.st === 'wait').forEach((r) => put(r.due, 'maybe', { t: r.text, v: r.v, src: 'Phiếu chờ chị duyệt' }));
  apRows().filter((x) => !isOwner(x) && x.due).forEach((x) => put(x.due, 'out', { t: `Trả ${x.who}`, v: x.rest, src: 'Phải trả · có hạn' }));
  arRows().filter((x) => x.due).forEach((x) => put(x.due, 'inn', { t: `Thu ${x.who}`, v: x.rest, src: 'Phải thu' }));
  return weeks;
}

/* ---------- trang Tiền của chị ---------- */
function todoList() {
  const wait = REQ.filter((r) => r.st === 'wait'), okUnpaid = REQ.filter((r) => r.st === 'ok');
  const sums = Object.keys(PROJ).map(projSum).filter((s) => s.has);
  const untag = ACT.filter((a) => !a.proj && a.src !== 'req'), over = sums.filter((s) => s.over.length || (s.planChi && s.forecast > s.planChi));
  const qWait = ACT.filter((a) => a.src === 'quick'), budW = TASKS.filter(budWait);
  const tu = ((RAW.fin || {}).tu || []).filter((x) => num(x['Còn theo sổ']) > 0);
  return [
    [wait.length, `phiếu đề nghị chi chờ chị duyệt · ${vnd(sumV(wait))}`, '#cho', 'y'],
    [budW.length, 'đề xuất ngân sách dự án chờ duyệt', '#cho', 'y'],
    [okUnpaid.length, `phiếu đã duyệt chưa trả · ${vnd(sumV(okUnpaid))}`, '#cho', 'b'],
    [over.length, 'dự án chi vượt dự toán', '#duan', 'r'],
    [untag.length, `khoản thu chi chưa gắn dự án · ${vnd(sumV(untag))}`, '#so', 'x'],
    [qWait.length, 'khoản nhập nhanh chờ đối soát vào sổ', '#so', 'x'],
    [tu.length, 'khoản tạm ứng chưa quyết toán', '#congno', 'x'],
  ].filter((x) => x[0]);
}
function vMoney() {
  const vcnAcc = ACC.filter((a) => a.vcn), known = vcnAcc.filter((a) => num(a.bal)), cash = known.reduce((t, a) => t + num(a.bal), 0);
  const ap = apRows(), owe = ap.filter(isOwner), other = ap.filter((x) => !isOwner(x));
  const okUnpaid = REQ.filter((r) => r.st === 'ok');
  const weeks = flow30();
  const inn = weeks.reduce((t, w) => t + sumV(w.inn), 0), out = weeks.reduce((t, w) => t + sumV(w.out), 0), maybe = weeks.reduce((t, w) => t + sumV(w.maybe), 0);
  const owe30 = owe.reduce((t, x) => t + x.rest, 0);
  const mx = Math.max(1, ...weeks.map((w) => Math.max(sumV(w.inn), sumV(w.out) + sumV(w.maybe))));
  let run = known.length ? cash : 0;
  const todo = todoList();
  const movAcc = (id) => { const a = ACT.filter((x) => x.acc === id && x.src === 'ledger'); return sumV(a, 'Thu') - sumV(a, 'Chi'); };
  return `<div class="hero"><div class="k">TIỀN CỦA CHỊ · HÔM NAY ${dmy(TODAY)}</div>
      <h2>${known.length ? `VCN đang có ${money(cash)}` : 'Chưa chốt số dư đầu kỳ cho tài khoản VCN'}</h2>
      <div class="tags">${known.length < vcnAcc.length ? `<span class="tag y">${vcnAcc.length - known.length}/${vcnAcc.length} tài khoản chưa có số dư đầu kỳ</span>` : ''}${owe.length ? `<span class="tag">VCN còn nợ chị ${money(owe30)}</span>` : ''}</div>
      <div class="pl">
        <div><small>Tiền sắp vào · 30 ngày</small><b>${money(inn)}</b></div>
        <div><small>Tiền phải ra · 30 ngày</small><b>${money(out)}</b>${maybe ? `<small>+ ${money(maybe)} nếu chị duyệt hết phiếu chờ</small>` : ''}</div>
        <div><small>Còn lại sau 30 ngày</small><b>${known.length ? money(cash + inn - out) : msign(inn - out)}</b><small>${known.length ? 'số dư hôm nay + vào − ra' : 'chỉ phần chênh vào − ra'}</small></div>
      </div></div>
  <div class="g4" style="margin-top:14px">
    <div class="kc click" data-go="#congno"><div class="n">VCN đang nợ chị</div><div class="v r money">${money(owe30)}</div><div class="u">${owe.length} khoản chị chi hộ, ứng hộ chưa hoàn</div></div>
    <div class="kc click" data-go="#congno"><div class="n">VCN nợ người khác</div><div class="v money">${money(other.reduce((t, x) => t + x.rest, 0))}</div><div class="u">${other.length} khoản phải trả nhà cung cấp</div></div>
    <div class="kc click" data-go="#cho"><div class="n">Đã duyệt, chưa trả</div><div class="v b money">${money(sumV(okUnpaid))}</div><div class="u">${okUnpaid.length} phiếu chi</div></div>
    <div class="kc click" data-go="#loilo"><div class="n">Đoàn sắp tới · 30 ngày</div><div class="v g money">${BK.filter((b) => !b.test && !b.cancel && b.d >= TODAY && days30(b.d)).length}</div><div class="u">${BK.filter((b) => b.test && b.d >= TODAY).length ? BK.filter((b) => b.test && b.d >= TODAY).length + ' đoàn thử không tính' : 'đoàn trường, đoàn khách'}</div></div>
  </div>
  <div class="box" style="margin-top:14px"><div class="sech"><h2>Dòng tiền 30 ngày tới</h2><div class="leg"><span><i style="background:var(--green)"></i>Tiền vào</span><span><i style="background:var(--red)"></i>Tiền ra</span><span><i style="background:var(--sun)"></i>Nếu duyệt phiếu chờ</span></div></div>
    <div class="tw"><table class="ft wide"><thead><tr><th class="l">Tuần</th><th class="l" style="width:34%">Vào / ra</th><th>Tiền vào</th><th>Tiền ra</th><th>Chênh</th><th>${known.length ? 'Số dư cuối tuần' : 'Cộng dồn'}</th></tr></thead><tbody>
    ${weeks.map((w, i) => { const a = sumV(w.inn), b = sumV(w.out), m2 = sumV(w.maybe); run += a - b; const k = 'w' + i, open = UI.open[k];
      return `<tr class="click" data-open="${k}"><td class="l"><b style="font-weight:600">${i === 0 ? 'Tuần này' : 'Tuần ' + (i + 1)}</b><small>${dm(w.a)} – ${dm(w.b)} · ${w.inn.length + w.out.length + w.maybe.length} khoản ${open ? '▴' : '▾'}</small></td>
        <td class="l"><div class="fbar"><i class="in" style="width:${pct(a, mx)}%"></i></div><div class="fbar"><i class="out" style="width:${pct(b, mx)}%"></i>${m2 ? `<i class="may" style="width:${pct(m2, mx)}%"></i>` : ''}</div></td>
        <td class="money pos">${a ? money(a) : '—'}</td><td class="money neg">${b ? money(b) : '—'}${m2 ? `<small>+${money(m2)} chờ duyệt</small>` : ''}</td><td class="money ${profitCls(a - b)}">${a || b ? msign(a - b) : '—'}</td><td class="money ${run < 0 ? 'neg' : ''}"><b>${money(run)}</b></td></tr>
        ${open ? w.inn.map((x) => flowRow(x, 'Thu')).concat(w.out.map((x) => flowRow(x, 'Chi')), w.maybe.map((x) => flowRow(x, 'Chờ'))).join('') || '<tr class="sr"><td colspan="6" class="l muted">Không có khoản nào.</td></tr>' : ''}`; }).join('')}
    </tbody></table></div>
    <p class="muted sm" style="margin:8px 0 0">Tiền đoàn tạm tính bằng giá gói × số bé (Product OS · Gói & Combo), trừ phần đã thu trong sổ. Khoản quá hạn dồn vào tuần này. Bấm một tuần để xem từng khoản.</p></div>
  <div class="two3" style="margin-top:14px">
    <div class="box"><div class="sech"><h2>Chị chi hộ, ứng hộ VCN <small>${owe.length} khoản · ${vnd(owe30)}</small></h2><a class="lnk" href="#congno">Xem hết</a></div>
      ${owe.length ? owe.slice().sort((a, b) => b.rest - a.rest).slice(0, 6).map((x) => `<div class="row"><div class="ic">🤝</div><div class="t"><b>${esc(short(x.text, 70))}</b><small>${esc(x.code)} · ${dmy(x.d)} · ${esc(x.st)}</small></div><b class="money neg">${vnd(x.rest)}</b></div>`).join('') : '<div class="warn g">✓ VCN không còn nợ chị khoản nào.</div>'}
    </div>
    <div class="box"><div class="sech"><h2>Cần xử lý</h2></div>
      ${todo.length ? todo.map(([n, l, h, c]) => `<a class="row" href="${h}" ${h === '#so' && /gắn dự án/.test(l) ? 'data-go="#so" data-lp="none"' : ''}><div class="ic"><span class="dot ${c === 'r' ? 'r' : ''}">${n}</span></div><div class="t"><b>${esc(l)}</b></div><span class="muted">›</span></a>`).join('') : '<div class="warn g">✓ Không có gì tồn đọng.</div>'}
    </div>
  </div>
  <div class="box" style="margin-top:14px"><div class="sech"><h2>Tài khoản & quỹ của VCN</h2><a class="lnk" href="${FIN_URL}" target="_blank" rel="noopener">Chốt số dư ở 04_TaiKhoan ↗</a></div>
    ${vcnAcc.map((a) => { const mv = movAcc(a.id); return `<div class="row"><div class="ic">${/tiền mặt/i.test(a.type) ? '💵' : '🏦'}</div><div class="t"><b>${esc(a.name)}</b><small>${esc([a.bank, a.holder].filter(Boolean).join(' · '))}${mv ? ` · sổ ghi ${vndS(mv)} qua tài khoản này` : ''}</small></div><div style="text-align:right">${num(a.bal) ? `<b class="money">${vnd(num(a.bal))}</b>` : '<span class="tag y">Chưa có số dư đầu kỳ</span>'}</div></div>`; }).join('') || '<div class="empty">Chưa đọc được tab 04_TaiKhoan.</div>'}
    ${known.length < vcnAcc.length ? '<p class="muted sm" style="margin:8px 0 0">Khi Tài chính ghi số dư và ngày đầu kỳ cho từng tài khoản trong 04_TaiKhoan, trang này tự tính tiền đang có và số dư từng tuần.</p>' : ''}</div>`;
}
const msign = (n) => (n > 0 ? '+' : '') + money(n);
const days30 = (d) => { const e = new Date(TODAY); e.setDate(e.getDate() + 30); return d <= e; };
const flowRow = (x, k) => `<tr class="sr"><td class="l" colspan="2">${k === 'Thu' ? '↘' : k === 'Chi' ? '↗' : '⏳'} ${esc(short(x.t, 70))}<small>${esc(x.src)}${x.late ? ' · quá hạn' : ''}</small></td><td class="money pos">${k === 'Thu' ? vnd(x.v) : ''}</td><td class="money ${k === 'Chờ' ? '' : 'neg'}">${k !== 'Thu' ? vnd(x.v) : ''}</td><td></td><td></td></tr>`;

/* ---------- trang Lời lỗ ---------- */
function vPnl() {
  const kind = UI.pp || 'm', r = period(kind, UI.po || 0);
  const inA = ACT.filter((a) => inR(a.d, r)), thu = sumV(inA, 'Thu'), chi = sumV(inA, 'Chi');
  const bks = BK.filter((b) => inR(b.d, r)).sort((a, b) => a.d - b.d), live = bks.filter((b) => !b.test && !b.cancel);
  const ws = WALK.filter((w) => inR(w.d, r) && !w.test);
  const bRev = live.reduce((t, b) => t + b.rev, 0), bCost = live.reduce((t, b) => t + b.cost, 0);
  const wRev = ws.reduce((t, w) => t + w.total, 0);
  const n = kind === 'y' ? 3 : 6, hist = Array.from({ length: n }, (_, i) => { const p = period(kind, (UI.po || 0) - (n - 1 - i)), a = ACT.filter((x) => inR(x.d, p)); return { p, thu: sumV(a, 'Thu'), chi: sumV(a, 'Chi') }; });
  const mx = Math.max(1, ...hist.map((x) => Math.max(x.thu, x.chi)));
  const byCat = {}; inA.filter((a) => a.k === 'Chi').forEach((a) => { const k = a.cat || NOCAT; byCat[k] = (byCat[k] || 0) + a.v; });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const chiHo = inA.filter((a) => a.k === 'Chi' && /^OWNER_/i.test(a.acc));
  return `<div class="box"><div class="sech"><h2>Lời lỗ · ${r.label}</h2><div class="per"><div class="seg2">${[['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']].map(([k, l]) => `<button data-pp="${k}" class="${kind === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="nav"><button data-po="-1" aria-label="Kỳ trước">‹</button><b>${r.label}</b><button data-po="1" aria-label="Kỳ sau">›</button></div>${UI.po ? '<button class="btn gh sm" data-po="0">Kỳ này</button>' : ''}</div></div>
    <div class="g4">
      <div class="kc"><div class="n">Đã thu</div><div class="v g money">${money(thu)}</div><div class="u">${inA.filter((a) => a.k === 'Thu').length} khoản trong sổ</div></div>
      <div class="kc"><div class="n">Đã chi</div><div class="v r money">${money(chi)}</div><div class="u">${chiHo.length ? `gồm ${money(sumV(chiHo))} chị chi hộ` : inA.filter((a) => a.k === 'Chi').length + ' khoản'}</div></div>
      <div class="kc"><div class="n">Lời thực tế</div><div class="v money ${profitCls(thu - chi)}">${msign(thu - chi)}</div><div class="u">thu trừ chi theo sổ</div></div>
      <div class="kc"><div class="n">Lời dự kiến từ đoàn</div><div class="v money ${profitCls(bRev - bCost)}">${bRev ? msign(bRev - bCost) : '—'}</div><div class="u">${live.length} đoàn · doanh thu ${money(bRev)}</div></div>
    </div></div>
  <div class="box" style="margin-top:14px"><div class="sech"><h2>Theo từng đoàn <small>${live.length} đoàn${bks.length > live.length ? ` · ${bks.length - live.length} đoàn thử hoặc huỷ không cộng` : ''}</small></h2></div>
    ${bks.length ? `<div class="tw"><table class="ft wide"><thead><tr><th class="l">Đoàn</th><th>Khách</th><th>Doanh thu<small>tạm tính</small></th><th>Vốn<small>tạm tính</small></th><th>Lời<small>tạm tính</small></th><th>Đã thu</th><th>Đã chi</th></tr></thead><tbody>
      ${bks.map((b) => { const off = b.test || b.cancel; return `<tr class="${off ? 'drop' : ''}"><td class="l"><b style="font-weight:600">${esc(short(b.name, 40))}</b><small>${dmy(b.d)} · ${esc(b.prog || 'chưa ghi chương trình')}${b.pk ? '' : ' · chưa khớp gói'} · ${esc(b.dep || b.stage)}${b.test ? ' · dữ liệu thử' : ''}</small></td>
        <td>${b.kids} bé${b.adults ? `<small>${b.adults} người lớn</small>` : ''}</td><td class="money">${vnd(b.rev)}${b.pk ? `<small>${money(b.pk.price)}/bé</small>` : ''}</td><td class="money">${vnd(b.cost)}${b.pk ? `<small>${money(b.pk.vhi)}/bé</small>` : ''}</td>
        <td class="money ${profitCls(b.rev - b.cost)}"><b>${b.rev ? vndS(b.rev - b.cost) : '—'}</b>${b.rev ? `<small>${pct(b.rev - b.cost, b.rev)}%</small>` : ''}</td><td class="money pos">${vnd(b.actThu)}</td><td class="money neg">${vnd(b.actChi)}</td></tr>`; }).join('')}
      ${live.length ? `<tr class="tot"><td class="l">Cộng ${live.length} đoàn</td><td>${live.reduce((t, b) => t + b.kids, 0)} bé</td><td class="money">${vnd(bRev)}</td><td class="money">${vnd(bCost)}</td><td class="money ${profitCls(bRev - bCost)}">${vndS(bRev - bCost)}</td><td class="money">${vnd(live.reduce((t, b) => t + b.actThu, 0))}</td><td class="money">${vnd(live.reduce((t, b) => t + b.actChi, 0))}</td></tr>` : ''}
    </tbody></table></div>
    <p class="muted sm" style="margin:8px 0 0">Doanh thu = số bé × giá trường của gói; vốn = số bé × vốn cao của gói (chưa gồm xe). Đã thu, đã chi là khoản trong sổ có ghi mã booking của đoàn.</p>` : `<div class="empty">${r.label} chưa có đoàn nào trong lịch.</div>`}</div>
  <div class="two3" style="margin-top:14px">
    <div class="box"><div class="sech"><h2>Thu chi ${kind === 'y' ? '3 năm' : '6 ' + (kind === 'q' ? 'quý' : 'tháng')}</h2><div class="leg"><span><i style="background:var(--green)"></i>Thu</span><span><i style="background:var(--red)"></i>Chi</span></div></div>
      <div style="display:grid;grid-template-columns:repeat(${n},1fr);gap:10px;align-items:end;height:190px;padding-top:10px">
        ${hist.map((x) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><small class="money ${profitCls(x.thu - x.chi)}" style="font-size:11.5px">${x.thu || x.chi ? money(x.thu - x.chi) : ''}</small><div style="display:flex;gap:3px;align-items:flex-end;height:130px"><div title="Thu ${vnd(x.thu)}" style="width:16px;border-radius:6px 6px 0 0;background:var(--green);height:${Math.max(2, x.thu / mx * 130)}px"></div><div title="Chi ${vnd(x.chi)}" style="width:16px;border-radius:6px 6px 0 0;background:var(--red);height:${Math.max(2, x.chi / mx * 130)}px"></div></div><small class="muted" style="font-size:12px">${x.p.short}</small></div>`).join('')}
      </div><p class="muted sm" style="margin:8px 0 0">Số trên cột là lời (thu trừ chi) của kỳ đó.</p></div>
    <div class="box"><div class="sech"><h2>Khách lẻ · ${r.label.toLowerCase()}</h2></div>
      ${ws.length ? `<div class="g2s"><div><small>Đơn vé</small><b>${ws.length}</b></div><div><small>Khách</small><b>${ws.reduce((t, w) => t + w.adults + w.kids, 0)}</b></div><div><small>Tổng tiền vé</small><b class="money">${money(wRev)}</b></div><div><small>Đã trả</small><b class="money pos">${money(ws.reduce((t, w) => t + w.paid, 0))}</b></div></div>` : '<div class="empty">Chưa có vé khách lẻ trong kỳ (noibo chỉ giữ vé từ 30 ngày trước).</div>'}
      <div class="sech" style="margin-top:14px"><h2>Chi theo cấu phần</h2></div>
      ${cats.length ? cats.slice(0, 8).map(([k, v]) => `<div class="dept" style="grid-template-columns:1fr 1fr 100px"><span class="sm">${esc(k)}</span><div class="bar ${k === NOCAT ? 'y' : ''}"><i style="width:${pct(v, cats[0][1])}%"></i></div><b class="money sm" style="text-align:right">${vnd(v)}</b></div>`).join('') : '<div class="empty">Kỳ này chưa có khoản chi.</div>'}
      ${byCat[NOCAT] ? '<p class="muted sm" style="margin:8px 0 0">"Chưa phân cấu phần" gắn ở tab Sổ thu chi.</p>' : ''}</div>
  </div>`;
}

/* ---------- Dự toán theo ngân sách đã duyệt (ý 3) ---------- */
// Dự án chưa có dòng dự toán chi nhưng có ngân sách chị đã duyệt ở Strategy OS: lấy ngân sách làm dự toán chi tổng.
function budPlan(o) {
  const b = (PROJ[o.id] || {}).budget || 0;
  if (!o.planChi && b) { o.planChi = b; o.fromBud = true; o.profitPlan = o.planThu - o.planChi; }
  return o;
}

/* ---------- Gắn dự án hàng loạt có gợi ý (ý 4) ---------- */
const STOP = new Set('cho cua va voi tien chi thu mua tra the cac nhung mot hai ba vcn chuyen khoan ngay thang nam lan dot phi ho'.split(' '));
const words = (s) => [...new Set(fold(s).replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w)))];
const CAT_KW = [[/gao|rau|thit|ca |trung|com|banh|nuoc|an trua|do an|thuc pham|bep/, 'Món ăn & đồ uống'], [/vat lieu|xi mang|cat |gach|sat|thep|ton |go |son |dien nuoc|thi cong|xay|sua/, 'Xây dựng & sửa chữa'],
  [/quang cao|facebook|tiktok|ads|marketing|kol/, 'Marketing & quảng cáo'], [/in |banner|standee|qua tang|ao |non /, 'In ấn & quà tặng'], [/xe |van chuyen|ship|giao hang|grab/, 'Vận chuyển'],
  [/luong|cong nhat|nhan cong|hoat nao|thue nguoi|tien cong/, 'Nhân công & thuê người'], [/may |dung cu|thiet bi|cuoc|xeng|binh/, 'Thiết bị & dụng cụ'], [/cay|hoa|decor|trang tri|den long/, 'Trang trí & decor'],
  [/giong|phan bon|dat |hat |thuoc/, 'Nguyên vật liệu']];
let SUG = null;
function suggest(a) {
  if (!SUG) {
    const tagged = ACT.filter((x) => x.ownProj || x.cat).map((x) => ({ w: words(x.text), who: fold(x.who), proj: x.ownProj, cat: x.cat }));
    const projs = Object.values(PROJ).filter((p) => p.real || p.other).map((p) => ({ id: p.id, w: words(p.name), run: runningSt(p.status) }));
    SUG = { tagged, projs };
  }
  const w = words(a.text), who = fold(a.who), ps = {}, cs = {};
  SUG.projs.forEach((p) => { const n = p.w.filter((x) => w.includes(x)).length; if (n) ps[p.id] = (ps[p.id] || 0) + n * 2 + (p.run ? 0.5 : 0); });
  SUG.tagged.forEach((t) => { const n = t.w.filter((x) => w.includes(x)).length + (who && t.who === who ? 1 : 0); if (n >= 2) { if (t.proj) ps[t.proj] = (ps[t.proj] || 0) + n; if (t.cat) cs[t.cat] = (cs[t.cat] || 0) + n; } });
  const best = (o) => Object.entries(o).sort((x, y) => y[1] - x[1])[0];
  const bp = best(ps), bc = best(cs);
  let cat = bc && bc[1] >= 2 ? bc[0] : '';
  if (!cat && a.k === 'Chi') { const t = ' ' + fold(a.text) + ' '; const m = CAT_KW.find(([re]) => re.test(t)); if (m) cat = m[1]; }
  return { proj: bp && bp[1] >= 2 ? bp[0] : '', cat };
}
const SEL = new Set();
function bulkBar(rows) {
  const sel = rows.filter((a) => SEL.has(a.src + '|' + a.code));
  const withSug = sel.filter((a) => { const s = suggest(a); return s.proj || s.cat; });
  return `<div class="bulk"><label class="ck"><input type="checkbox" id="bkAll" ${sel.length && sel.length === rows.length ? 'checked' : ''}> Chọn hết ${rows.length}</label>
    <b>${sel.length} khoản đã chọn · ${vnd(sumV(sel))}</b>
    <button class="btn sm" data-bk="sug" ${withSug.length ? '' : 'disabled'}>Nhận gợi ý cho ${withSug.length} khoản</button>
    <span class="or">hoặc gắn tất cả vào</span>
    <select id="bkProj"><option value="">— chọn dự án —</option><option value="-">Chi chung, không thuộc dự án</option>${projOptions('', false)}</select>
    <input id="bkCat" list="bkcats" placeholder="Cấu phần (không bắt buộc)">${catList('Chi', 'bkcats')}
    <button class="btn sun sm" data-bk="set" ${sel.length ? '' : 'disabled'}>Gắn ${sel.length} khoản</button></div>`;
}
function bulkRow(a) {
  const k = a.src + '|' + a.code, s = suggest(a), on = SEL.has(k), dis = a.src === 'req';
  return `<tr class="${on ? 'pick' : ''}"><td class="l"><label class="ck"><input type="checkbox" data-pick="${esc(k)}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}> ${dmy(a.d)}</label></td>
    <td class="l"><b style="font-weight:600">${esc(short(a.text, 90))}</b> ${pendTag(a.code)}<small>${esc(a.code)}${a.who ? ' · ' + esc(a.who) : ''}</small></td>
    <td class="l">${a.proj || a.cat ? `<span class="tagbtn set">${esc([a.proj ? short(projName(a.proj), 26) : '', a.cat].filter(Boolean).join(' · '))}</span>` : ''}${!a.ownProj && s.proj || !a.cat && s.cat ? `<div class="sug">Gợi ý: ${esc([!a.ownProj && s.proj ? short(projName(s.proj), 28) : '', !a.cat ? s.cat : ''].filter(Boolean).join(' · '))}</div>` : !a.proj ? '<div class="sug muted">chưa có gợi ý</div>' : ''}</td>
    <td class="money pos">${a.k === 'Thu' ? vnd(a.v) : ''}</td><td class="money">${a.k === 'Chi' ? vnd(a.v) : ''}</td></tr>`;
}
async function bulkApply(mode, rows) {
  const sel = rows.filter((a) => SEL.has(a.src + '|' + a.code) && a.src !== 'req');
  let items = [];
  if (mode === 'sug') {
    items = sel.map((a) => { const s = suggest(a), it = { src: a.src, code: a.code }; if (!a.ownProj && s.proj) it.proj = s.proj; if (!a.cat && s.cat) it.cat = s.cat; return it; }).filter((it) => it.proj !== undefined || it.cat !== undefined);
  } else {
    const pj = $('#bkProj').value, cat = $('#bkCat').value.trim();
    if (!pj && !cat) return toast('Chọn dự án hoặc gõ cấu phần', 1);
    items = sel.map((a) => { const it = { src: a.src, code: a.code }; if (pj) it.proj = pj === '-' ? '' : pj; if (cat) it.cat = cat; return it; });
  }
  if (!items.length) return toast('Không có khoản nào để gắn', 1);
  const j = await api('tagMany', { items });
  const r = j.result || {};
  SEL.clear(); SUG = null;
  toast(`Đã gắn ${r.done || 0} khoản · Financial OS nhận ở đợt gửi tới${r.errors && r.errors.length ? ' · ' + r.errors.length + ' khoản lỗi' : ''}`, r.errors && r.errors.length);
  await load(false, false);
}

/* ---------- Chờ quyết nhanh (18/12): mọi việc chờ chị bấm, một chỗ ---------- */
function cocWait() {
  const F = RAW.flow || {}, N = RAW.names || {};
  return Object.entries(F).filter(([cid, r]) => r && !(r.coc && r.coc.done) && ((r.hd && r.hd.done) || (r.coc && r.coc.info)))
    .map(([cid, r]) => { const i = (r.coc && r.coc.info) || (r.hd && r.hd.info) || {}; const bk = /^BKC-/.test(cid) ? BK.find((b) => b.id === cid.slice(4)) : null; const n = N[cid] || (bk ? { n: bk.name, who: bk.who } : {});
      return { cid, name: n.n || cid, who: n.who || (r.hd && r.hd.by) || '', amt: num(i.amt), code: i.code || '', how: i.how || '', due: pdx(i.due), hdAt: r.hd && r.hd.at, total: num(n.v) }; });
}
function finTasks() {
  return (RAW.tasks || []).filter((t) => (t['Bộ phận'] === 'Tài chính' || /tài chính/i.test(t['Người làm'] || '')) && !/hoàn thành|đã hủy/i.test(t['Trạng thái'] || ''))
    .map((t) => ({ id: t['Mã'], text: t['Công việc'], due: pdv(t['Hạn']), st: t['Trạng thái'] || '', who: t['Người làm'] || '', proj: t['Mã dự án'] || '' }));
}
function quickCount() {
  return REQ.filter((r) => r.st === 'wait').length + TASKS.filter(budWait).length + cocWait().length + REQ.filter((r) => r.st === 'ok').length + finTasks().length;
}
function vQuick() {
  const wait = REQ.filter((r) => r.st === 'wait').sort((a, b) => (a.due || a.d || 0) - (b.due || b.d || 0));
  const budW = TASKS.filter(budWait), coc = cocWait(), ok = REQ.filter((r) => r.st === 'ok').sort((a, b) => (a.due || a.d || 0) - (b.due || b.d || 0)), tk = finTasks();
  const qWait = ACT.filter((a) => a.src === 'quick'), untag = ACT.filter((a) => !a.proj && a.src !== 'req');
  const tu = ((RAW.fin || {}).tu || []).filter((x) => num(x['Còn theo sổ']) > 0);
  const sec = (title, n, sum, body, note) => n ? `<div class="box qk"><div class="sech"><h2>${title} <small>${n}${sum ? ' · ' + vnd(sum) : ''}</small></h2>${note || ''}</div>${body}</div>` : '';
  const total = wait.length + budW.length + coc.length + ok.length + tk.length;
  return `<div class="g4">
      <div class="kc click" data-jump="q-chi"><div class="n">Phiếu chi chờ duyệt</div><div class="v money" style="color:var(--amber)">${wait.length}</div><div class="u">${vnd(sumV(wait))}</div></div>
      <div class="kc click" data-jump="q-coc"><div class="n">Cọc đoàn chờ xác nhận</div><div class="v money" style="color:var(--amber)">${coc.length}</div><div class="u">${vnd(coc.reduce((t, c) => t + c.amt, 0))}</div></div>
      <div class="kc click" data-jump="q-bud"><div class="n">Ngân sách dự án chờ duyệt</div><div class="v money">${budW.length}</div><div class="u">${vnd(budW.reduce((t, x) => t + budAmt(x), 0))}</div></div>
      <div class="kc click" data-jump="q-tra"><div class="n">Đã duyệt, chờ chuyển tiền</div><div class="v b money">${ok.length}</div><div class="u">${vnd(sumV(ok))}</div></div>
    </div>
    ${total ? '' : '<div class="box" style="margin-top:14px"><div class="warn g">✓ Không còn gì chờ chị quyết. Chị xem tiền ở tab "Tiền của chị".</div></div>'}
    <div id="q-chi">${sec('Phiếu đề nghị chi, tạm ứng chờ duyệt', wait.length, sumV(wait), wait.map(reqCard).join(''))}</div>
    <div id="q-coc">${sec('Cọc đoàn chờ Tài chính xác nhận', coc.length, coc.reduce((t, c) => t + c.amt, 0), coc.map((c) => `<div class="req wait"><div><b>${esc(c.name)}</b><div class="meta">${c.code ? esc(c.code) + ' · ' : ''}${esc(c.how || 'chưa ghi hình thức')}${c.due ? ' · hạn cọc ' + dm(c.due) : ''}${c.who ? ' · Sale ' + esc(c.who) : ''}${c.hdAt ? ' · gửi hợp đồng ' + esc(String(c.hdAt).slice(5, 10).split('-').reverse().join('/')) : ''}</div>
        <div class="meta">Kiểm sao kê thấy tiền về thì bấm xác nhận: Sale được báo bước tiếp (gửi chính sách, báo Điều hành).${c.total ? ' Giá trị đoàn dự kiến ' + vnd(c.total) + '.' : ''}</div></div>
        <div class="amt">${c.amt ? vnd(c.amt) : '<span class="muted sm">chưa ghi số</span>'}</div>${ME.chi ? `<div class="acts"><button class="btn sm" data-coc="${esc(c.cid)}">✓ Đã nhận cọc${c.amt ? ' ' + vnd(c.amt) : ''}</button><a class="btn gh sm" href="customer-sale.php#khach" target="_blank" rel="noopener">Mở Phòng Sale ↗</a></div>` : ''}</div>`).join(''), '<span class="muted sm">từ checklist chốt đoàn của Sale</span>')}</div>
    <div id="q-bud">${sec('Đề xuất ngân sách dự án', budW.length, budW.reduce((t, x) => t + budAmt(x), 0), budW.map((t) => { const p = PROJ[t.pj]; return `<div class="req wait"><div><b>${esc(t.title)}</b><div class="meta">${projLink(t.pj)}${p && p.budget ? ' · đang duyệt ' + vnd(p.budget) : ''}${t.due ? ' · cần trước ' + dm(t.due) : ''}</div><div class="meta">${esc(t.out)}</div></div><div class="amt">${vnd(budAmt(t))}</div>${ME.chi ? `<div class="acts"><button class="btn sm" data-bud="${esc(t.id)}|ok">Duyệt ngân sách</button><button class="btn gh sm" data-bud="${esc(t.id)}|no">Không duyệt</button></div>` : ''}</div>`; }).join(''))}</div>
    <div id="q-tra">${sec('Đã duyệt, chờ chuyển tiền', ok.length, sumV(ok), ok.map(reqCard).join(''))}</div>
    ${sec('Việc của Tài chính trong Task OS', tk.length, 0, tk.map((t) => `<div class="row"><div class="ic">📌</div><div class="t"><b>${esc(t.text)}</b><small>${esc(t.id)} · ${esc(t.who)} · ${esc(t.st)}${t.due ? ' · hạn ' + dm(t.due) : ''}${t.proj ? ' · ' + esc(t.proj) : ''}</small></div>${t.due && t.due < TODAY ? '<span class="tag r">Trễ</span>' : ''}</div>`).join(''))}
    <div class="box qk"><div class="sech"><h2>Việc sổ sách (không gấp)</h2></div>
      <a class="row" href="#so" data-go="#so" data-lp="none"><div class="ic"><span class="dot">${untag.length}</span></div><div class="t"><b>Khoản thu chi chưa gắn dự án · ${vnd(sumV(untag))}</b><small>Gắn hàng loạt, có gợi ý</small></div><span class="muted">›</span></a>
      <a class="row" href="#so"><div class="ic"><span class="dot">${qWait.length}</span></div><div class="t"><b>Khoản nhập nhanh chờ đối soát vào sổ 06</b><small>Đối soát trong Financial OS</small></div><span class="muted">›</span></a>
      <a class="row" href="#congno"><div class="ic"><span class="dot">${tu.length}</span></div><div class="t"><b>Khoản tạm ứng chưa quyết toán</b></div><span class="muted">›</span></a>
    </div>`;
}
async function cocDone(cid, btn) {
  const c = cocWait().find((x) => x.cid === cid); if (!c) return;
  if (!confirm(`Xác nhận đã nhận cọc ${c.amt ? vnd(c.amt) : ''} của ${c.name}?`)) return;
  btn.disabled = true;
  try { await papi('closeFlow', { cid, step: 'coc', done: true }); toast('Đã xác nhận cọc · Sale thấy ngay ở checklist chốt đoàn'); await load(false, false); } catch (err) { btn.disabled = false; toast(err.message, 1); }
}

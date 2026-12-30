/* Phòng Tài chính · phần "Tiền của vườn" và "Lời lỗ" (18/12).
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

/* ---------- trang Tiền của vườn (18/12 12:39: đổi từ "Tiền của chị") ---------- */
/** Ô số bấm vào xổ đúng danh sách của ô đó ngay bên dưới: vườn đang nợ ai, nợ chị, cần duyệt, sắp thu, sắp trả, tạm ứng. */
const mRow = (ic, title, sub, v, cls, btn) => `<div class="row"><div class="ic">${ic}</div><div class="t"><b>${title}</b><small>${sub}</small></div><b class="money ${cls || ''}">${vnd(v)}</b>${btn || ''}</div>`;
const debtBtn = (k, code, label) => `<button class="btn gh sm" data-debt="${k}|${esc(code)}">${label}</button>`;
function moneyTiles(cash, hasCash) {
  const ap = apRows(), owe = ap.filter(isOwner), ncc = ap.filter((x) => !isOwner(x)), ar = arRows();
  const oweFull = debtList('ap').filter((x) => x.rest > 0 && isOwner(x));
  const tu = debtList('tu').filter((x) => x.rest > 0), okU = REQ.filter((r) => r.st === 'ok'), wait = REQ.filter((r) => r.st === 'wait');
  const bk = BK.filter((b) => !b.test && !b.cancel && b.d >= TODAY && days30(b.d) && b.rev > b.actThu);
  const wk = WALK.filter((w) => !w.test && w.d >= TODAY && days30(w.d) && (w.rest || (!w.paid && w.total)));
  const by = (a, b) => (a.due || a.d || 9e15) - (b.due || b.d || 9e15);
  const due = (x) => x.due ? ' · hạn ' + dm(x.due) + (x.due < TODAY ? ' (quá hạn)' : '') : '';
  const thu = [].concat(ar.map((x) => ({ d: x.due, v: x.rest, h: mRow('↘', esc(x.who || 'Phải thu'), esc(short(x.text, 90)) + ' · ' + esc(x.code) + due(x), x.rest, 'pos', debtBtn('dar', x.code, 'Thu')) })),
    bk.map((b) => ({ d: b.d, v: b.rev - b.actThu, h: mRow('🚌', 'Đoàn ' + esc(b.name), `${dmy(b.d)} · ${b.kids} bé · ${esc(b.prog || '')}${b.actThu ? ' · đã thu ' + vnd(b.actThu) : ''} · tạm tính theo giá gói`, b.rev - b.actThu, 'pos') })),
    wk.map((w) => ({ d: w.d, v: w.rest || w.total, h: mRow('🎟️', 'Khách lẻ ' + esc(w.name || w.id), `${dmy(w.d)} · vé web${w.paid ? ' · đã cọc ' + vnd(w.paid) : ''} · phần còn lại`, w.rest || w.total, 'pos') })));
  const tra = [].concat(okU.map((r) => ({ d: r.due, v: r.v, h: mRow('💸', esc(short(r.text, 80)), `Chị đã duyệt, chưa chuyển · ${esc(r.who || '')} · ${esc(r.code)}${due(r)}`, r.v, 'neg', can('thanhtoan') ? `<button class="btn sm" data-paid="${esc(r.code)}">Báo đã trả</button>` : '') })),
    ncc.map((x) => ({ d: x.due, v: x.rest, h: mRow('↗', esc(x.who || 'Phải trả'), esc(short(x.text, 90)) + ' · ' + esc(x.code) + due(x), x.rest, 'neg', debtBtn('dncc', x.code, 'Trả')) })));
  // Vườn đang nợ ai: gom theo người
  const grp = {}; ap.forEach((x) => { const k = isOwner(x) ? 'Chị Thương' : (x.who || 'Chưa ghi người'); (grp[k] = grp[k] || []).push(x); });
  const noHtml = Object.entries(grp).sort((a, b) => b[1].reduce((t, x) => t + x.rest, 0) - a[1].reduce((t, x) => t + x.rest, 0))
    .map(([who, xs]) => `<div class="row grp"><div class="ic">👤</div><div class="t"><b>${esc(who)}</b><small>${xs.length} khoản${xs.some((x) => x.due && x.due < TODAY) ? ' · có khoản quá hạn' : ''}</small></div><b class="money neg">${vnd(xs.reduce((t, x) => t + x.rest, 0))}</b></div>`
      + xs.slice().sort(by).map((x) => `<div class="row sub"><div class="t"><small>${esc(short(x.text, 100))} · ${esc(x.code)}${due(x)}</small></div><span class="money">${vnd(x.rest)}</span></div>`).join('')).join('');
  const oweHtml = oweFull.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Ngày</th><th class="l">Khoản</th><th>Số gốc</th><th>Còn nợ</th><th class="l">Hạn</th><th></th></tr></thead><tbody>
    ${oweFull.slice().sort((a, b) => (a.d || 0) - (b.d || 0)).map((x) => `<tr><td class="l">${dmy(x.d)}</td><td class="l">${esc(short(x.text, 110))}<small>${esc(x.code)}${x.st ? ' · ' + esc(x.st) : ''}</small></td><td class="money">${vnd(x.orig)}</td><td class="money neg"><b>${vnd(x.rest)}</b></td><td class="l">${x.due ? dmy(x.due) : '—'}</td><td>${debtBtn('downer', x.code, 'Hoàn chị')}</td></tr>`).join('')}
    <tr class="tot"><td class="l" colspan="2">Tổng vườn còn nợ chị · ${oweFull.length} khoản</td><td class="money">${vnd(oweFull.reduce((t, x) => t + x.orig, 0))}</td><td class="money neg">${vnd(oweFull.reduce((t, x) => t + x.rest, 0))}</td><td></td><td></td></tr></tbody></table></div>` : '';
  const S = (a) => a.reduce((t, x) => t + (x.rest !== undefined ? x.rest : x.v || 0), 0);
  const T = [
    ['no', 'Vườn đang nợ', ap.length, S(ap), 'r', `${Object.keys(grp).length} người, nơi`, noHtml],
    ['owe', 'Nợ chị', owe.length, S(owe), 'r', 'vườn còn nợ chị', oweHtml],
    ['duyet', 'Cần chị duyệt', wait.length, S(wait), 'y', 'phiếu chi', wait.slice().sort(by).map(reqQ).join('')],
    ['thu', 'Sắp thu · 30 ngày', thu.length, S(thu), 'g', 'phải thu, đoàn, vé web', thu.sort((a, b) => (a.d || 9e15) - (b.d || 9e15)).map((x) => x.h).join('')],
    ['tra', 'Sắp trả', tra.length, S(tra), 'r', 'đã duyệt chưa chuyển, nhà cung cấp', tra.sort((a, b) => (a.d || 9e15) - (b.d || 9e15)).map((x) => x.h).join('')],
  ];
  const sel = UI.mo || '', cur = T.find((t) => t[0] === sel);
  const net = cash + S(ar) - S(owe) - S(ncc) - S(okU);
  return `<div class="g3" style="margin-top:14px">${T.map(([k, n, c, v, cl, u]) => `<div class="kc click ${sel === k ? 'sel' : ''}" data-mo="${k}"><div class="n">${n}</div><div class="v ${cl} money">${money(v)}</div><div class="u">${c} khoản · ${u} ${sel === k ? '▴' : '▾'}</div></div>`).join('')}</div>
  ${cur ? `<div class="box" style="margin-top:10px"><div class="sech"><h2>${cur[1]} <small>${cur[2]} khoản · ${vnd(cur[3])}</small></h2><button class="lnk" data-mo="${sel}">Thu gọn</button></div>${cur[6] || '<div class="empty">Không có khoản nào.</div>'}</div>` : ''}
  <div class="box net" style="margin-top:14px"><div class="sech"><h2>Tiền thật của vườn nếu trả hết, thu hết</h2></div>
    <div class="row"><div class="t"><b>Tiền đang có trong các tài khoản, quỹ</b><small>${hasCash ? 'theo số dư đầu kỳ + sổ' : 'chưa chốt số dư đầu kỳ, tạm tính 0đ (chốt ở tab Quỹ & tài khoản)'}</small></div><b class="money">${vnd(cash)}</b></div>
    <div class="row"><div class="t"><b>+ Phải thu</b></div><b class="money pos">${vnd(S(ar))}</b></div>
    <div class="row"><div class="t"><b>− Nợ nhà cung cấp, người khác</b></div><b class="money neg">${vnd(S(ncc))}</b></div>
    <div class="row"><div class="t"><b>− Nợ chị</b></div><b class="money neg">${vnd(S(owe))}</b></div>
    <div class="row"><div class="t"><b>− Phiếu đã duyệt chưa chuyển</b></div><b class="money neg">${vnd(S(okU))}</b></div>
    <div class="row tot"><div class="t"><b>= Tiền thật của vườn</b><small>chưa tính tiền đoàn sắp vào</small></div><b class="money ${profitCls(net)}" style="font-size:19px">${vndS(net)}</b></div></div>
`;
}
function vMoney() {
  const vcnAcc = ACC.filter((a) => a.vcn), known = vcnAcc.filter((a) => a.openD), cash = known.reduce((t, a) => t + (accState(a).bal || 0), 0);
  const owe = apRows().filter(isOwner);
  const weeks = flow30();
  const inn = weeks.reduce((t, w) => t + sumV(w.inn), 0), out = weeks.reduce((t, w) => t + sumV(w.out), 0), maybe = weeks.reduce((t, w) => t + sumV(w.maybe), 0);
  const owe30 = owe.reduce((t, x) => t + x.rest, 0);
  const mx = Math.max(1, ...weeks.map((w) => Math.max(sumV(w.inn), sumV(w.out) + sumV(w.maybe))));
  let run = known.length ? cash : 0;
  return `<div class="hero"><div class="k">TIỀN CỦA VƯỜN · HÔM NAY ${dmy(TODAY)}</div>
      <h2>${known.length ? `Vườn đang có ${money(cash)}` : 'Chưa chốt số dư đầu kỳ cho tài khoản của vườn'}</h2>
      <div class="tags">${known.length < vcnAcc.length ? `<a class="tag y" href="#quy">${vcnAcc.length - known.length}/${vcnAcc.length} tài khoản chưa có số dư đầu kỳ ›</a>` : ''}${owe.length ? `<span class="tag">Vườn còn nợ chị ${money(owe30)}</span>` : ''}</div>
      <div class="pl">
        <div><small>Tiền sắp vào · 30 ngày</small><b>${money(inn)}</b></div>
        <div><small>Tiền phải ra · 30 ngày</small><b>${money(out)}</b>${maybe ? `<small>+ ${money(maybe)} nếu chị duyệt hết phiếu chờ</small>` : ''}</div>
        <div><small>Còn lại sau 30 ngày</small><b>${known.length ? money(cash + inn - out) : msign(inn - out)}</b><small>${known.length ? 'số dư hôm nay + vào − ra' : 'chỉ phần chênh vào − ra'}</small></div>
      </div></div>
  ${moneyTiles(cash, known.length)}
  <div class="box" style="margin-top:14px"><div class="sech"><h2>Dòng tiền 30 ngày tới</h2><div class="leg"><span><i style="background:var(--green)"></i>Tiền vào</span><span><i style="background:var(--red)"></i>Tiền ra</span><span><i style="background:var(--sun)"></i>Nếu duyệt phiếu chờ</span></div></div>
    <div class="tw"><table class="ft wide"><thead><tr><th class="l">Tuần</th><th class="l" style="width:34%">Vào / ra</th><th>Tiền vào</th><th>Tiền ra</th><th>Chênh</th><th>${known.length ? 'Số dư cuối tuần' : 'Cộng dồn'}</th></tr></thead><tbody>
    ${weeks.map((w, i) => { const a = sumV(w.inn), b = sumV(w.out), m2 = sumV(w.maybe); run += a - b; const k = 'w' + i, open = UI.open[k];
      return `<tr class="click" data-open="${k}"><td class="l"><b style="font-weight:600">${i === 0 ? 'Tuần này' : 'Tuần ' + (i + 1)}</b><small>${dm(w.a)} – ${dm(w.b)} · ${w.inn.length + w.out.length + w.maybe.length} khoản ${open ? '▴' : '▾'}</small></td>
        <td class="l"><div class="fbar"><i class="in" style="width:${pct(a, mx)}%"></i></div><div class="fbar"><i class="out" style="width:${pct(b, mx)}%"></i>${m2 ? `<i class="may" style="width:${pct(m2, mx)}%"></i>` : ''}</div></td>
        <td class="money pos">${a ? money(a) : '—'}</td><td class="money neg">${b ? money(b) : '—'}${m2 ? `<small>+${money(m2)} chờ duyệt</small>` : ''}</td><td class="money ${profitCls(a - b)}">${a || b ? msign(a - b) : '—'}</td><td class="money ${run < 0 ? 'neg' : ''}"><b>${money(run)}</b></td></tr>
        ${open ? w.inn.map((x) => flowRow(x, 'Thu')).concat(w.out.map((x) => flowRow(x, 'Chi')), w.maybe.map((x) => flowRow(x, 'Chờ'))).join('') || '<tr class="sr"><td colspan="6" class="l muted">Không có khoản nào.</td></tr>' : ''}`; }).join('')}
    </tbody></table></div>
    <p class="muted sm" style="margin:8px 0 0">Tiền đoàn tạm tính bằng giá gói × số bé (Product OS · Gói & Combo), trừ phần đã thu trong sổ. Khoản quá hạn dồn vào tuần này. Bấm một tuần để xem từng khoản. Số dư từng tài khoản xem ở tab <a href="#quy">Quỹ & tài khoản</a>.</p></div>`;
}
const msign = (n) => (n > 0 ? '+' : '') + money(n);
const days30 = (d) => { const e = new Date(TODAY); e.setDate(e.getDate() + 30); return d <= e; };
const flowRow = (x, k) => `<tr class="sr"><td class="l" colspan="2">${k === 'Thu' ? '↘' : k === 'Chi' ? '↗' : '⏳'} ${esc(short(x.t, 70))}<small>${esc(x.src)}${x.late ? ' · quá hạn' : ''}</small></td><td class="money pos">${k === 'Thu' ? vnd(x.v) : ''}</td><td class="money ${k === 'Chờ' ? '' : 'neg'}">${k !== 'Thu' ? vnd(x.v) : ''}</td><td></td><td></td></tr>`;

/* ---------- trang Lời lỗ ---------- */
function dayRange() {
  const a = UI.pa ? new Date(UI.pa + 'T00:00') : new Date(TODAY), b = UI.pb ? new Date(UI.pb + 'T00:00') : new Date(TODAY);
  const lo = a <= b ? a : b, hi = a <= b ? b : a;
  return { a: lo, b: hi, label: +lo === +hi ? 'Ngày ' + dmy(lo) : dmy(lo) + ' – ' + dmy(hi) };
}
/** Doanh thu theo nguồn: đoàn (mã booking, cấu phần Doanh thu đoàn, chữ đoàn/trường), khách lẻ (vé, khách lẻ, quầy), khác. */
function revKind(a) {
  const t = fold(a.text + ' ' + a.cat);
  if (a.bk || a.cat === 'Doanh thu đoàn' || /\bdoan\b|truong|mam non|tieu hoc|lop /.test(t)) return 'doan';
  if (a.cat === 'Doanh thu khách lẻ' || /khach le|\bve\b|quay|kiot|ban le/.test(t)) return 'le';
  return 'khac';
}
function revSplit(inA) {
  const th = inA.filter((a) => a.k === 'Thu'), g = { doan: [], le: [], khac: [] }; th.forEach((a) => g[revKind(a)].push(a));
  const chi = inA.filter((a) => a.k === 'Chi'), T = sumV(th), C = sumV(chi);
  const o = UI.rv || '';
  const box = (k, n, c) => `<div class="kc click ${o === k ? 'sel' : ''}" data-rv="${k}"><div class="n">${n}</div><div class="v ${c} money">${money(k === 'chi' ? C : sumV(g[k]))}</div><div class="u">${(k === 'chi' ? chi : g[k]).length} khoản${k !== 'chi' && T ? ' · ' + pct(sumV(g[k]), T) + '% doanh thu' : ''} ${o === k ? '▴' : '▾'}</div></div>`;
  const list = o ? (o === 'chi' ? chi : g[o]).slice().sort((a, b) => b.v - a.v) : [];
  return `<div class="g4" style="margin:0 0 12px">${box('doan', 'Doanh thu đoàn', 'g')}${box('le', 'Doanh thu khách lẻ', 'g')}${box('khac', 'Thu khác', '')}${box('chi', 'Chi phí', 'r')}</div>
    ${o ? `<div class="tw" style="margin-bottom:12px"><table class="ft wide"><tbody>${list.slice(0, 200).map((a) => `<tr><td class="l">${dmy(a.d)}</td><td class="l"><b style="font-weight:600">${esc(short(a.text, 90))}</b><small>${esc(a.code)}${a.cat ? ' · ' + esc(a.cat) : ''}${a.proj ? ' · ' + esc(short(projName(a.proj), 30)) : ''}</small></td><td class="money ${a.k === 'Thu' ? 'pos' : 'neg'}">${vnd(a.v)}</td></tr>`).join('') || '<tr><td class="l muted">Không có khoản nào.</td></tr>'}</tbody></table></div>` : ''}`;
}
/* ---------- Báo cáo doanh thu, lời lỗ (18/12 12:43): như báo cáo kết quả kinh doanh, so kỳ trước ---------- */
const INVEST = /xây dựng|thiết bị/i;
/** Khoản không phải doanh thu, chi phí: tạm ứng, hoàn ứng, trả nợ, hoàn tiền chị, vay. Tách ra để số khớp sổ mà lời lỗ không méo. */
const notPnl = (a) => /tạm ứng|hoàn ứng|vay|trả nợ|chuyển nội bộ/i.test(a.kind || '') || /^(thu hoàn tạm ứng|hoàn tiền chị|trả nợ|chị ứng|tạm ứng)/i.test(String(a.text || '').trim()) || /chờ quyết toán/i.test(a.text || '');
const isQuay = (a) => /-Q(TM|CK)$/.test(a.code || '') || /\bquầy\b|kiot/i.test(a.text || '');
const posNet = (b) => b.st === 'void' ? 0 : b.total - (b.ret || []).reduce((t, x) => t + (x.amt || 0), 0);
/** Hoá đơn quầy: [tiền mặt, chuyển khoản] còn lại sau trả hàng. Hoá đơn mới có tmA/ckA (trả hai cách), hoá đơn cũ theo pay. */
const posSplit = (b) => { if (b.st === 'void') return [0, 0]; let tm = b.tmA != null ? b.tmA : (b.pay === 'CK' ? 0 : b.total), ck = b.ckA != null ? b.ckA : b.total - tm; (b.ret || []).forEach((r) => { if (r.pay === 'CK') ck -= r.amt || 0; else tm -= r.amt || 0; }); return [tm, ck]; };
function pnlOf(r) {
  const inA = ACT.filter((a) => inR(a.d, r));
  const P = POS(), posBills = (P.bills || []).filter((b) => inR(new Date(b.day + 'T00:00'), r) && b.st !== 'void');
  const posDays = new Set(posBills.map((b) => b.day));
  const L = { doan: [], le: [], quay: [], khac: [], chi: {}, dt: [], out: [] };
  inA.forEach((a) => {
    if (notPnl(a)) return L.out.push(a);
    if (a.k === 'Thu') {
      if (isQuay(a)) { if (!posDays.has(isoOf(a.d))) L.quay.push(a); return; }
      const k = revKind(a); return L[k === 'le' ? 'le' : k].push(a);
    }
    if (INVEST.test(a.cat || '')) return L.dt.push(a);
    const c = a.cat || NOCAT; (L.chi[c] = L.chi[c] || []).push(a);
  });
  posBills.forEach((b) => L.quay.push({ d: new Date(b.day + 'T00:00'), text: 'Hoá đơn quầy ' + b.no + ' · ' + b.items.map((x) => x.name + ' × ' + x.qty).join(', '), code: b.no, k: 'Thu', v: posNet(b), cat: b.pay === 'HH' ? 'Tiền mặt + chuyển khoản' : b.pay === 'CK' ? 'Chuyển khoản' : 'Tiền mặt', pos: 1 }));
  const rev = sumV(L.doan) + sumV(L.le) + sumV(L.quay) + sumV(L.khac), op = Object.values(L.chi).reduce((t, a) => t + sumV(a), 0), inv = sumV(L.dt);
  return { L, rev, op, inv, profit: rev - op, inA };
}
/** Thu theo mảng, chi theo mảng (so kỳ trước, báo khoản chi tăng mạnh), sản phẩm bán chạy. */
function pnlMix(X, Y, cats, r) {
  const thu = [['Đoàn trường', sumV(X.L.doan), sumV(Y.L.doan)], ['Khách lẻ · vé', sumV(X.L.le), sumV(Y.L.le)], ['Quầy bán hàng', sumV(X.L.quay), sumV(Y.L.quay)], ['Thu khác', sumV(X.L.khac), sumV(Y.L.khac)]].filter((x) => x[1] || x[2]).sort((a, b) => b[1] - a[1]);
  const bar = (rows, tot, col) => rows.map(([k, a, b]) => { const d = a - b, up = b ? Math.round(d / b * 100) : 0;
    return `<div class="mix"><span class="sm">${esc(k)}</span><div class="bar"><i style="width:${pct(a, Math.max(1, rows[0][1]))}%;background:${col}"></i></div><b class="money sm">${vnd(a)}</b><small class="muted">${tot ? pct(a, tot) + '%' : ''}</small><small class="${col === 'var(--red)' ? (d > 0 ? 'red' : 'green') : (d > 0 ? 'green' : 'red')}">${b ? (d > 0 ? '▲' : d < 0 ? '▼' : '') + Math.abs(up) + '%' : a ? 'mới' : ''}</small></div>`; }).join('');
  const hot = cats.filter(([k, a, b]) => a >= 1e6 && (b ? a - b > b * 0.2 : true)).slice(0, 4);
  const big = cats.slice(0, 3).filter((c) => c[1]);
  // sản phẩm bán chạy: quầy theo món, đoàn theo chương trình, vé web theo số khách
  const pb = (POS().bills || []).filter((b) => b.st !== 'void' && inR(new Date(b.day + 'T00:00'), r)), it = {};
  pb.forEach((b) => (b.items || []).forEach((x) => { const o = it[x.name] || (it[x.name] = { q: 0, v: 0 }); o.q += x.qty || 0; o.v += (x.qty || 0) * (x.price || 0); }));
  const prog = {}; BK.filter((b) => inR(b.d, r) && !b.test && !b.cancel).forEach((b) => { const k = b.prog || 'Chưa ghi chương trình', o = prog[k] || (prog[k] = { n: 0, kids: 0, v: 0 }); o.n++; o.kids += b.kids; o.v += b.rev; });
  const ws = WALK.filter((w) => inR(w.d, r) && !w.test);
  const items = Object.entries(it).sort((a, b) => b[1].v - a[1].v || b[1].q - a[1].q);
  return `<div class="two3" style="margin-top:14px">
    <div class="box"><div class="sech"><h2>Thu theo mảng <small>${vnd(X.rev)}</small></h2><small class="muted">so kỳ trước</small></div>${thu.length ? bar(thu, X.rev, 'var(--green)') : '<div class="empty">Kỳ này chưa có khoản thu.</div>'}</div>
    <div class="box"><div class="sech"><h2>Chi theo mảng <small>${vnd(X.op)}</small></h2><small class="muted">so kỳ trước</small></div>${cats.filter((c) => c[1]).length ? bar(cats.filter((c) => c[1]).slice(0, 10), X.op, 'var(--red)') : '<div class="empty">Kỳ này chưa có khoản chi.</div>'}
      ${hot.length || big.length ? `<div class="warn blk" style="margin-top:10px">${big.length ? `<b>Chi nhiều nhất:</b> ${big.map(([k, a]) => esc(k) + ' ' + money(a) + (X.op ? ' (' + pct(a, X.op) + '%)' : '')).join(', ')}.` : ''}${hot.length ? `<br><b>Tăng mạnh so kỳ trước:</b> ${hot.map(([k, a, b]) => esc(k) + (b ? ' +' + money(a - b) : ' (mới ' + money(a) + ')')).join(', ')}. Bấm dòng đó trong bảng trên để xem từng khoản, chỗ nào bóp lại được.` : ''}</div>` : ''}
      ${X.L.chi[NOCAT] ? `<p class="muted sm" style="margin:8px 0 0">${money(sumV(X.L.chi[NOCAT]))} chưa phân cấu phần: gắn ở tab Thu chi · phiếu thì phân tích mới đúng.</p>` : ''}</div></div>
  <div class="box" style="margin-top:14px"><div class="sech"><h2>Sản phẩm bán chạy · ${r.label}</h2><a class="lnk" href="#kiot">Xem bán hàng</a></div>
    <div class="g3">
      <div><b class="sm">🚌 Đoàn theo chương trình</b>${Object.keys(prog).length ? `<table class="ft"><tbody>${Object.entries(prog).sort((a, b) => b[1].v - a[1].v).map(([k, o]) => `<tr><td class="l">${esc(short(k, 40))}<small>${o.n} đoàn · ${o.kids} bé</small></td><td class="money">${money(o.v)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Chưa có đoàn.</div>'}</div>
      <div><b class="sm">🎟️ Vé web khách lẻ</b>${ws.length ? `<table class="ft"><tbody><tr><td class="l">Đơn vé</td><td>${ws.length}</td></tr><tr><td class="l">Người lớn</td><td>${ws.reduce((t, w) => t + w.adults, 0)}</td></tr><tr><td class="l">Bé</td><td>${ws.reduce((t, w) => t + w.kids, 0)}</td></tr><tr><td class="l">Tiền vé</td><td class="money">${money(ws.reduce((t, w) => t + w.total, 0))}</td></tr></tbody></table>` : '<div class="empty">Chưa có vé web.</div>'}</div>
      <div><b class="sm">🧾 Quầy theo món</b>${items.length ? `<table class="ft"><tbody>${items.slice(0, 8).map(([k, o]) => `<tr><td class="l">${esc(short(k, 36))}<small>${o.q.toLocaleString('vi-VN')} phần</small></td><td class="money">${money(o.v)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Quầy chưa bán món nào trong kỳ (web giữ hoá đơn quầy 40 ngày).</div>'}</div>
    </div></div>`;
}
function vPnl() {
  const kind = UI.pp || 'm', r = kind === 'd' ? dayRange() : period(kind, UI.po || 0);
  const r0 = kind === 'd' ? (() => { const n = Math.round((r.b - r.a) / 864e5) + 1, a = new Date(r.a), b = new Date(r.a); a.setDate(a.getDate() - n); b.setDate(b.getDate() - 1); return { a, b, label: dmy(a) + ' – ' + dmy(b) }; })() : period(kind, (UI.po || 0) - 1);
  const X = pnlOf(r), Y = pnlOf(r0), inA = X.inA, thu = sumV(inA, 'Thu'), chi = sumV(inA, 'Chi');
  const bks = BK.filter((b) => inR(b.d, r)).sort((a, b) => a.d - b.d), live = bks.filter((b) => !b.test && !b.cancel);
  const ws = WALK.filter((w) => inR(w.d, r) && !w.test);
  const bRev = live.reduce((t, b) => t + b.rev, 0), bCost = live.reduce((t, b) => t + b.cost, 0);
  const wRev = ws.reduce((t, w) => t + w.total, 0);
  const n = kind === 'y' ? 3 : 6, hist = Array.from({ length: n }, (_, i) => { const p = period(kind === 'd' ? 'm' : kind, (UI.po || 0) - (n - 1 - i)), q = pnlOf(p); return { p, thu: q.rev, chi: q.op }; });
  const mx = Math.max(1, ...hist.map((x) => Math.max(x.thu, x.chi)));
  const estIn = live.reduce((t, b) => t + Math.max(0, b.rev - b.actThu), 0), estOut = live.reduce((t, b) => t + Math.max(0, b.cost - b.actChi), 0), estMore = estIn - estOut;
  const O = UI.rv || '';
  const cmp = (a, b) => { if (!a && !b) return '<td></td>'; const d = a - b; return `<td class="money ${d ? (d > 0 ? 'pos' : 'neg') : ''}">${b ? (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '') + pct(Math.abs(d), Math.abs(b)) + '%' : a ? 'mới' : ''}</td>`; };
  const line = (key, label, a, b, list, o = {}) => {
    const open = O === key && list && list.length;
    return `<tr class="${o.cls || ''} ${list && list.length ? 'click' : ''}" ${list && list.length ? `data-rv="${esc(key)}"` : ''}><td class="l">${o.ind ? '<span style="display:inline-block;width:18px"></span>' : ''}${label}${list && list.length ? ` <small style="display:inline">· ${list.length} khoản ${open ? '▴' : '▾'}</small>` : ''}</td>
      <td class="money ${o.c || ''}"><b>${o.sign ? vndS(a) : vnd(a)}</b></td><td class="money muted">${o.sign ? vndS(b) : vnd(b)}</td>${o.noCmp ? '<td></td>' : cmp(a, b)}<td class="muted">${X.rev && !o.noPct ? pct(a, X.rev) + '%' : ''}</td></tr>
      ${open ? list.slice().sort((p, q) => q.v - p.v).slice(0, 150).map((x) => `<tr class="sr"><td class="l" style="padding-left:40px">${esc(short(x.text, 90))}<small>${dmy(x.d)} · ${esc(x.code || '')}${x.cat ? ' · ' + esc(x.cat) : ''}${x.proj ? ' · ' + esc(short(projName(x.proj), 30)) : ''}</small></td><td class="money">${vnd(x.v)}</td><td></td><td></td><td></td></tr>`).join('') : ''}`;
  };
  const cats = [...new Set(Object.keys(X.L.chi).concat(Object.keys(Y.L.chi)))].map((k) => [k, sumV(X.L.chi[k] || []), sumV(Y.L.chi[k] || [])]).sort((a, b) => b[1] - a[1]);
  const head = (t) => `<tr class="hd2"><td class="l" colspan="5">${t}</td></tr>`;
  const bpos = (X.L.quay || []).filter((x) => x.pos).length;
  return `<div class="box"><div class="sech"><h2>Báo cáo doanh thu, lời lỗ · ${r.label}</h2><div class="per"><div class="seg2">${[['d', 'Ngày'], ['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']].map(([k, l]) => `<button data-pp="${k}" class="${kind === k ? 'on' : ''}">${l}</button>`).join('')}</div>${kind === 'd' ? `<div class="nav"><input type="date" id="pa" value="${isoOf(r.a)}"> → <input type="date" id="pb" value="${isoOf(r.b)}"></div>` : `<div class="nav"><button data-po="-1" aria-label="Kỳ trước">‹</button><b>${r.label}</b><button data-po="1" aria-label="Kỳ sau">›</button></div>${UI.po ? '<button class="btn gh sm" data-po="0">Kỳ này</button>' : ''}`}</div></div>
    <div class="g4" style="margin-bottom:12px">
      <div class="kc"><div class="n">Doanh thu</div><div class="v g money">${money(X.rev)}</div><div class="u">đoàn ${money(sumV(X.L.doan))} · lẻ ${money(sumV(X.L.le) + sumV(X.L.quay))} · khác ${money(sumV(X.L.khac))}</div></div>
      <div class="kc"><div class="n">Chi phí đã chi</div><div class="v r money">${money(X.op)}</div><div class="u">${X.inv ? '+ đầu tư ' + money(X.inv) + ' · ' : ''}kỳ trước ${money(Y.op)}</div></div>
      <div class="kc"><div class="n">Lời thực tế</div><div class="v money ${profitCls(X.profit)}">${msign(X.profit)}</div><div class="u">${X.rev ? 'biên ' + pct(X.profit, X.rev) + '% · ' : ''}kỳ trước ${msign(Y.profit)}</div></div>
      <div class="kc"><div class="n">Lời dự kiến</div><div class="v money ${profitCls(X.profit + estMore)}">${msign(X.profit + estMore)}</div><div class="u">cộng đoàn còn phải thu ${money(estIn)} − vốn đoàn chưa chi ${money(estOut)}</div></div></div>
    <div class="tw"><table class="ft wide pnl"><thead><tr><th class="l">Khoản</th><th>${esc(r.label)}</th><th>Kỳ trước</th><th>So kỳ trước</th><th>% doanh thu</th></tr></thead><tbody>
      ${head('DOANH THU')}
      ${line('doan', 'Đoàn trường', sumV(X.L.doan), sumV(Y.L.doan), X.L.doan, { ind: 1 })}
      ${line('le', 'Khách lẻ · vé', sumV(X.L.le), sumV(Y.L.le), X.L.le, { ind: 1 })}
      ${line('quay', 'Quầy bán hàng' + (bpos ? ' <small style="display:inline">(hoá đơn quầy)</small>' : ''), sumV(X.L.quay), sumV(Y.L.quay), X.L.quay, { ind: 1 })}
      ${line('khac', 'Thu khác', sumV(X.L.khac), sumV(Y.L.khac), X.L.khac, { ind: 1 })}
      ${line('', '<b>Tổng doanh thu</b>', X.rev, Y.rev, null, { cls: 'tot', c: 'pos' })}
      ${head('CHI PHÍ HOẠT ĐỘNG')}
      ${cats.map(([k, a, b]) => line('c:' + k, esc(k), a, b, X.L.chi[k] || [], { ind: 1 })).join('') || '<tr><td class="l muted" colspan="5">Kỳ này chưa có khoản chi.</td></tr>'}
      ${line('', '<b>Tổng chi phí hoạt động</b>', X.op, Y.op, null, { cls: 'tot', c: 'neg' })}
      ${line('', '<b>LỜI LỖ KINH DOANH</b> <small style="display:inline">doanh thu − chi phí hoạt động</small>', X.profit, Y.profit, null, { cls: 'tot big', c: profitCls(X.profit), sign: 1 })}
      ${head('ĐẦU TƯ, XÂY DỰNG <small style="display:inline;font-weight:500">(tài sản dùng lâu, không trừ hết vào một kỳ)</small>')}
      ${line('dt', 'Xây dựng, sửa chữa, thiết bị', X.inv, Y.inv, X.L.dt, { ind: 1, noPct: 1 })}
      ${line('', '<b>Còn lại sau đầu tư</b>', X.profit - X.inv, Y.profit - Y.inv, null, { cls: 'tot', c: profitCls(X.profit - X.inv), sign: 1, noPct: 1 })}
      ${X.L.out.length ? head('KHÔNG TÍNH VÀO LỜI LỖ') + line('out', 'Tạm ứng, hoàn ứng, trả nợ, hoàn tiền chị', sumV(X.L.out), sumV(Y.L.out), X.L.out, { ind: 1, noPct: 1, noCmp: 1 }) : ''}
    </tbody></table></div>
    <p class="muted sm" style="margin:8px 0 0">Bấm một dòng để xem từng khoản. Doanh thu, chi phí lấy theo sổ thu chi (06 + Nhập nhanh chờ đối soát) của kỳ; quầy lấy thẳng hoá đơn quầy (trừ hoá đơn huỷ, hàng trả), ngày đã chốt quầy không cộng trùng. Sổ ghi thu ${vnd(thu)}, chi ${vnd(chi)}.</p></div>
  ${pnlMix(X, Y, cats, r)}
  <div class="box" style="margin-top:14px"><div class="sech"><h2>Theo từng đoàn <small>${live.length} đoàn${bks.length > live.length ? ` · ${bks.length - live.length} đoàn thử hoặc huỷ không cộng` : ''}</small></h2></div>
    ${bks.length ? `<div class="tw"><table class="ft wide"><thead><tr><th class="l">Đoàn</th><th>Khách</th><th>Doanh thu<small>tạm tính</small></th><th>Vốn<small>tạm tính</small></th><th>Lời<small>tạm tính</small></th><th>Đã thu</th><th>Đã chi</th></tr></thead><tbody>
      ${bks.map((b) => { const off = b.test || b.cancel; return `<tr class="${off ? 'drop' : ''}"><td class="l"><b style="font-weight:600">${esc(short(b.name, 40))}</b><small>${dmy(b.d)} · ${esc(b.prog || 'chưa ghi chương trình')}${b.pk ? '' : ' · chưa khớp gói'} · ${esc(b.dep || b.stage)}${b.test ? ' · dữ liệu thử' : ''}</small></td>
        <td>${b.kids} bé${b.adults ? `<small>${b.adults} người lớn</small>` : ''}</td><td class="money">${vnd(b.rev)}${b.pk ? `<small>${money(b.pk.price)}/bé</small>` : ''}</td><td class="money">${vnd(b.cost)}${b.pk ? `<small>${money(b.pk.vhi)}/bé</small>` : ''}</td>
        <td class="money ${profitCls(b.rev - b.cost)}"><b>${b.rev ? vndS(b.rev - b.cost) : '—'}</b>${b.rev ? `<small>${pct(b.rev - b.cost, b.rev)}%</small>` : ''}</td><td class="money pos">${vnd(b.actThu)}</td><td class="money neg">${vnd(b.actChi)}</td></tr>`; }).join('')}
      ${live.length ? `<tr class="tot"><td class="l">Cộng ${live.length} đoàn</td><td>${live.reduce((t, b) => t + b.kids, 0)} bé</td><td class="money">${vnd(bRev)}</td><td class="money">${vnd(bCost)}</td><td class="money ${profitCls(bRev - bCost)}">${vndS(bRev - bCost)}</td><td class="money">${vnd(live.reduce((t, b) => t + b.actThu, 0))}</td><td class="money">${vnd(live.reduce((t, b) => t + b.actChi, 0))}</td></tr>` : ''}
    </tbody></table></div>
    <p class="muted sm" style="margin:8px 0 0">Doanh thu = số bé × giá trường của gói; vốn = số bé × vốn cao của gói (chưa gồm xe). Đã thu, đã chi là khoản trong sổ có ghi mã booking của đoàn.</p>` : `<div class="empty">${r.label} chưa có đoàn nào trong lịch.</div>`}</div>
  <div class="two3" style="margin-top:14px">
    <div class="box"><div class="sech"><h2>Doanh thu, chi phí ${kind === 'y' ? '3 năm' : '6 ' + (kind === 'q' ? 'quý' : 'tháng')}</h2><div class="leg"><span><i style="background:var(--green)"></i>Doanh thu</span><span><i style="background:var(--red)"></i>Chi phí hoạt động</span></div></div>
      <div style="display:grid;grid-template-columns:repeat(${n},1fr);gap:10px;align-items:end;height:190px;padding-top:10px">
        ${hist.map((x) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><small class="money ${profitCls(x.thu - x.chi)}" style="font-size:11.5px">${x.thu || x.chi ? money(x.thu - x.chi) : ''}</small><div style="display:flex;gap:3px;align-items:flex-end;height:130px"><div title="Thu ${vnd(x.thu)}" style="width:16px;border-radius:6px 6px 0 0;background:var(--green);height:${Math.max(2, x.thu / mx * 130)}px"></div><div title="Chi ${vnd(x.chi)}" style="width:16px;border-radius:6px 6px 0 0;background:var(--red);height:${Math.max(2, x.chi / mx * 130)}px"></div></div><small class="muted" style="font-size:12px">${x.p.short}</small></div>`).join('')}
      </div><p class="muted sm" style="margin:8px 0 0">Số trên cột là lời lỗ kinh doanh của kỳ đó.</p></div>
    <div class="box"><div class="sech"><h2>Khách lẻ · ${r.label.toLowerCase()}</h2></div>
      ${ws.length ? `<div class="g2s"><div><small>Đơn vé</small><b>${ws.length}</b></div><div><small>Khách</small><b>${ws.reduce((t, w) => t + w.adults + w.kids, 0)}</b></div><div><small>Tổng tiền vé</small><b class="money">${money(wRev)}</b></div><div><small>Đã trả</small><b class="money pos">${money(ws.reduce((t, w) => t + w.paid, 0))}</b></div></div>` : '<div class="empty">Chưa có vé khách lẻ trong kỳ (noibo chỉ giữ vé từ 30 ngày trước).</div>'}
</div>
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
    .map((t) => ({ id: t['Mã'], row: t._row, text: t['Công việc'], due: pdv(t['Hạn']), st: t['Trạng thái'] || '', who: t['Người làm'] || '', proj: t['Mã dự án'] || '',
      dept: t['Bộ phận'] || 'Tài chính', out: t['Kết quả cần đạt'] || '', note: t['Ghi chú'] || '', from: t['Người giao'] || '' }));
}
function quickCount() {
  const L = later();
  return REQ.filter((r) => r.st === 'wait' && !L['r:' + r.code]).length + TASKS.filter((t) => budWait(t) && !L['b:' + t.id]).length + cocWait().filter((c) => !L['c:' + c.cid]).length
    + REQ.filter((r) => r.st === 'ok' && !L['r:' + r.code]).length + (ME.chi ? sxWait().length + suaOld().length : 0);
}
/* "Để sau": ẩn khỏi danh sách tới sáng mai (lưu trên máy này), mục vẫn còn ở cuối trang. */
const later = () => { try { const o = JSON.parse(localStorage.getItem('tcLater') || '{}'), now = Date.now(); Object.keys(o).forEach((k) => { if (o[k] < now) delete o[k]; }); return o; } catch (e) { return {}; } };
function setLater(k, on) { const o = later(); if (on) { const t = new Date(TODAY); t.setDate(t.getDate() + 1); t.setHours(7); o[k] = +t; } else delete o[k]; localStorage.setItem('tcLater', JSON.stringify(o)); render(); toast(on ? 'Để sau · sáng mai nhắc lại' : 'Đã đưa lại vào danh sách'); }
const deptOf = (name) => { const P = RAW.ppl || {}; if (P[name] !== undefined) return P[name]; const k = fold(name).split(' ').pop(); const hit = Object.keys(P).find((n) => fold(n).split(' ').pop() === k); return hit ? P[hit] : ''; };
const dueTag = (d) => { if (!d) return ''; const n = Math.round((d - TODAY) / 864e5); return `<span class="tag ${n < 0 ? 'r' : n <= 2 ? 'y' : 'x'}">hạn ${dm(d)} · ${n < 0 ? 'trễ ' + -n + ' ngày' : n === 0 ? 'hôm nay' : 'còn ' + n + ' ngày'}</span>`; };
/** Một thẻ việc: loại, việc gì, phòng nào, ai, hạn, ghi chú, số tiền, nút. */
function qCard(o) {
  return `<div class="req ${o.cls || 'wait'} qc"><div><div class="meta" style="margin:0 0 3px"><span class="tag ${o.tagc || 'y'}">${esc(o.kind)}</span> ${o.noDue ? '' : dueTag(o.due)}</div>
    <b>${esc(o.title)}</b> ${o.pend ? pendTag(o.pend) : ''}
    <div class="meta">${[o.dept ? 'Phòng ' + esc(o.dept) : '', o.who ? esc(o.who) : '', o.proj ? projLink(o.proj) : '', o.code ? esc(o.code) : ''].filter(Boolean).join(' · ')}</div>
    ${o.note ? `<div class="meta">📝 ${o.note}</div>` : ''}</div>
    <div class="amt">${o.amt ? vnd(o.amt) : o.amt === 0 ? '<span class="muted sm">chưa ghi số</span>' : ''}</div>
    <div class="acts">${o.btns || ''}${o.noLater ? '' : `<button class="btn gh sm" data-later="${esc(o.key)}">Để sau</button>`}</div></div>`;
}
function reqQ(r) {
  const pf = proofLinks(r.proof);
  const note = [sxTag(r.code), r.ref ? 'Mã booking / mua hàng: ' + esc(r.ref) : '', pf ? pf : r.proof ? 'Chứng từ: ' + esc(r.proof) : 'Chưa có chứng từ', r.check ? esc(r.check) : '', r.st === 'ok' && r.decD ? 'Chị duyệt ' + esc(r.decD) : ''].filter(Boolean).join(' · ');
  const btns = r.st === 'wait' ? (can('duyetchi') ? `<button class="btn sm" data-dec="${esc(r.code)}|Đồng ý">Đồng ý chi</button><button class="btn gh sm" data-dec="${esc(r.code)}|Từ chối">Không duyệt</button>` : '')
    : (can('thanhtoan') ? `<button class="btn sm" data-paid="${esc(r.code)}">Báo đã trả</button>` : '');
  return qCard({ key: 'r:' + r.code, kind: r.st === 'ok' ? 'Đã duyệt · chờ chuyển tiền' : typeN(r.type) + (reqOver(r) ? ' · Chờ chi, vượt mức quản lý' : ' · chờ duyệt'), tagc: r.st === 'ok' ? 'b' : reqOver(r) ? 'r' : 'y', cls: r.st, title: r.title + (r.more ? ' · ' + r.more : ''), dept: deptOf(r.who), who: r.who, proj: r.proj, code: r.code, due: r.due, note, amt: r.v, btns, pend: r.code });
}
/** Phiếu "Sửa phiếu" kiểu cũ còn treo (trước 21/12 bấm Đồng ý không đổi phiếu gốc) */
const suaOld = () => (RAW.requests || []).filter((r) => isSua(r) && !['Đã xoá', 'Hủy', 'Từ chối'].includes(r['Quyết định'] || ''));
const SXL = { type: 'Loại', amount: 'Số tiền', content: 'Nội dung', due: 'Hạn chi', project: 'Dự án', ref: 'Mã booking', decision: 'Trạng thái', status: 'Trạng thái', date: 'Ngày', method: 'Hình thức' };
/** Đổi hình thức nằm ở đuôi Nội dung: tách thành một dòng riêng. */
const sxRows = (diff) => Object.entries(diff || {}).flatMap(([k, [o, n]]) => { if (k !== 'content') return [[k, [o, n]]]; const a = splitHow(o), b = splitHow(n); return (a.text !== b.text ? [[k, [a.text, b.text]]] : []).concat(a.how !== b.how ? [['method', [a.how, b.how]]] : []); });
function sxCard(x) {
  const diff = x.op === 'delete' ? '<b style="color:#c0392b">Xoá khoản này</b>' : sxRows(x.diff).map(([k, [o, n]]) => `${esc(SXL[k] || k)}: <s>${esc(short(o || '(trống)', 60))}</s> → <b>${esc(short(n || '(trống)', 60))}</b>`).join('<br>');
  return qCard({ key: 's:' + x.id, kind: (x.op === 'delete' ? 'Xin xoá' : 'Xin sửa') + ' · ' + (x.kind === 'req' ? typeN(x.tk || 'phiếu') : 'khoản ' + String(x.tk || '').toLowerCase() + ' đã ghi'), tagc: 'r', cls: 'wait', noDue: true, noLater: true,
    title: cleanT(x.title).t, dept: deptOf(x.by), who: x.by, code: x.code + ' · gửi ' + x.at, amt: x.amt, note: diff + (x.op === 'delete' && (REQ.find((r) => r.code === x.code) || {}).st === 'paid' ? '<br>⚠️ Phiếu này đã bấm Báo đã trả. Đồng ý thì khoản này không còn tính vào tiền đã chi.' : '') + (x.why ? '<br>💬 ' + esc(x.why) : ''),
    btns: ME.chi ? `<button class="btn sm" data-sxok="${esc(x.id)}">Đồng ý</button><button class="btn gh sm" data-sxno="${esc(x.id)}">Không</button>` : '<span class="tag y">chờ chị duyệt</span>' });
}
function suaOldCard(r) {
  const orig = r['Phiếu gốc'] || '';
  return qCard({ key: 'o:' + r['Mã yêu cầu'], kind: 'Yêu cầu sửa kiểu cũ', tagc: 'r', cls: 'wait', noDue: true, noLater: true, title: r['Nội dung'], who: r['Người yêu cầu'], code: r['Mã yêu cầu'],
    note: 'Lần trước bấm Đồng ý chưa đổi phiếu gốc. Mở phiếu gốc sửa (chị sửa là đổi ngay), xong bấm Đã xử lý.',
    btns: (orig && REQ.some((x) => x.code === orig) ? `<button class="btn gh sm" data-reqed="${esc(orig)}">Mở phiếu gốc</button>` : '') + (ME.chi ? `<button class="btn sm" data-suadone="${esc(r['Mã yêu cầu'])}">Đã xử lý</button>` : '') });
}
function vQuick() {
  const L = later(), by = (a, b) => (a.due || a.d || 9e15) - (b.due || b.d || 9e15);
  const coc = cocWait(), ok = REQ.filter((r) => r.st === 'ok').sort(by), wait = REQ.filter((r) => r.st === 'wait').sort(by), budW = TASKS.filter(budWait), tk = finTasks().sort(by);
  const on = (k) => !L[k];
  const cards = [];
  coc.forEach((c) => cards.push({ k: 'c:' + c.cid, g: 0, amt: c.amt, html: qCard({ key: 'c:' + c.cid, kind: 'Cọc đoàn · chờ Tài chính xác nhận', tagc: 'g', title: 'Cọc ' + c.name, dept: 'Sale', who: c.who, code: c.code, due: c.due, amt: c.amt,
    note: [esc(c.how || 'chưa ghi hình thức'), c.total ? 'giá trị đoàn dự kiến ' + vnd(c.total) : '', 'kiểm sao kê thấy tiền về thì bấm xác nhận, Sale và Vận hành được báo'].filter(Boolean).join(' · '),
    btns: ME.chi ? `<button class="btn sm" data-coc="${esc(c.cid)}">✓ Đã nhận cọc</button><button class="btn gh sm" data-later="${esc('c:' + c.cid)}">Chưa thấy tiền</button>` : '', noLater: ME.chi }) }));
  ok.forEach((r) => cards.push({ k: 'r:' + r.code, g: 1, amt: r.v, html: reqQ(r) }));
  wait.forEach((r) => cards.push({ k: 'r:' + r.code, g: 2, amt: r.v, html: reqQ(r) }));
  budW.forEach((t) => { const p = PROJ[t.pj]; cards.push({ k: 'b:' + t.id, g: 3, amt: budAmt(t), html: qCard({ key: 'b:' + t.id, kind: 'Ngân sách dự án · chờ duyệt', title: t.title, dept: 'Chiến lược', who: t.who, proj: t.pj, code: t.id, due: t.due, amt: budAmt(t),
    note: [esc(t.out), p && p.budget ? 'ngân sách đang duyệt ' + vnd(p.budget) : ''].filter(Boolean).join(' · '), btns: ME.chi ? `<button class="btn sm" data-bud="${esc(t.id)}|ok">Duyệt ngân sách</button><button class="btn gh sm" data-bud="${esc(t.id)}|no">Không duyệt</button>` : '' }) }); });
  tk.forEach((t) => cards.push({ k: 't:' + t.id, g: 4, html: qCard({ key: 't:' + t.id, kind: 'Việc Tài chính · Task OS', tagc: 'x', cls: 'ok', title: t.text, dept: t.dept, who: t.who, proj: t.proj, code: t.id + ' · ' + t.st, due: t.due,
    note: [t.out ? 'Cần đạt: ' + esc(t.out) : '', t.note ? esc(t.note) : '', t.from ? 'Người giao: ' + esc(t.from) : ''].filter(Boolean).join(' · '), btns: `<button class="btn sm" data-tdone="${esc(t.id)}">✓ Xong</button>` }) }));
  const live = cards.filter((c) => on(c.k)), lat = cards.filter((c) => !on(c.k));
  const LV = (g) => live.filter((x) => x.g === g);
  const sum = (g) => cards.filter((x) => x.g === g && on(x.k)).reduce((t, x) => t + (x.amt || 0), 0);
  const qThu = ACT.filter((a) => a.src === 'quick' && a.k === 'Thu'), qChi = ACT.filter((a) => a.src === 'quick' && a.k === 'Chi');
  const untag = ACT.filter((a) => !a.proj && a.src !== 'req'), tu = ((RAW.fin || {}).tu || []).filter((x) => num(x['Còn theo sổ']) > 0);
  const noBud = Object.values(PROJ).filter((p) => p.real && runningSt(p.status) && !p.budget && !PLAN.some((x) => x.proj === p.id && !x.drop));
  const accBad = ACC.filter((x) => x.vcn && (!x.openD || (x.checkD && accState(x).diff)));
  const actLi = (a) => `<div class="row"><div class="ic">${a.k === 'Thu' ? '↘' : '↗'}</div><div class="t"><b>${esc(short(a.text, 90))}</b><small>${dmy(a.d)} · ${esc(a.code)} · ${esc(a.who || '')}${a.proj ? ' · ' + esc(short(projName(a.proj), 30)) : ''}</small></div><b class="money ${a.k === 'Thu' ? 'pos' : ''}">${vnd(a.v)}</b></div>`;
  const sxs = sxWait(), olds = ME.chi ? suaOld() : [];
  const G = [
    ['sx', '✏️', 'Yêu cầu sửa, xoá thu chi', sxs.length + olds.length, 0, sxs.map(sxCard).join('') + olds.map(suaOldCard).join(''), 'Người khác sửa, xoá thu chi: chị đồng ý thì khoản mới đổi'],
    ['coc', '💵', 'Tiền cọc đoàn cần xác nhận', LV(0).length, sum(0), live.filter((x) => x.g === 0).map((x) => x.html).join(''), 'Tiền vào trước: xác nhận cọc để Vận hành bắt đầu chuẩn bị'],
    ['tra', '💸', 'Đã duyệt, chờ chuyển tiền', LV(1).length, sum(1), live.filter((x) => x.g === 1).map((x) => x.html).join(''), 'Chị đã đồng ý, Tài chính chuyển tiền rồi bấm Báo đã trả'],
    ['chi', '📝', 'Phiếu chi chờ chị duyệt', LV(2).length, sum(2), live.filter((x) => x.g === 2).map((x) => x.html).join(''), ''],
    ['bud', '📊', 'Ngân sách dự án chờ duyệt', LV(3).length, sum(3), live.filter((x) => x.g === 3).map((x) => x.html).join(''), ''],
    ['nobud', '⚠️', 'Dự án đang chạy chưa có ngân sách, dự toán', noBud.length, 0, noBud.map((p) => `<div class="row"><div class="ic">📁</div><div class="t"><b>${esc(p.name)}</b><small>${esc(p.id)} · ${esc(p.status)}${p.owner ? ' · ' + esc(p.owner) : ''}</small></div><div class="acts"><button class="btn sm" data-plan="${esc(p.id)}|Chi">＋ Lập dự toán</button><a class="btn gh sm" href="#duan/${encodeURIComponent(p.id)}">Mở dự án</a></div></div>`).join(''), 'Chưa có số thì không so được thực chi'],
    ['pthu', '🧾', 'Tiền thu đã ghi, chờ so với sao kê', qThu.length, sumV(qThu), qThu.map(actLi).join(''), 'Tiền đã thu và đã tính trong báo cáo. Tài chính so với sao kê ngân hàng, đúng thì chép vào sổ chính. Chị không cần bấm gì.'],
    ['move', '👛', 'Tiền chị đưa nhân viên, không tính là thu', MOVE.length, MOVE.reduce((t, x) => t + x.v, 0), MOVE.map((x) => `<div class="row"><div class="ic">👛</div><div class="t"><b>${esc(short(x.text, 90))}</b><small>${dmy(x.d)} · ${esc(x.code)} · ${esc(x.who)} ghi</small></div><b class="money">${vnd(x.v)}</b></div>`).join(''), 'Chị đưa hoặc chuyển cho nhân viên giữ để chi, hoặc trả lại tiền họ đã chi. Không phải tiền khách trả nên không cộng vào tiền thu.'],
    ['pchi', '🧾', 'Tiền chi đã ghi, chờ so với sao kê', qChi.length, sumV(qChi), qChi.map(actLi).join(''), 'Tiền đã chi xong và đã tính trong báo cáo. Tài chính so với hoá đơn, sao kê, đúng thì chép vào sổ chính. Chị không cần bấm gì.'],
    ['quy', '🏦', 'Quỹ, tài khoản cần chốt hoặc lệch', accBad.length, 0, accBad.map((x) => `<div class="row"><div class="ic">🏦</div><div class="t"><b>${esc(x.name)}</b><small>${x.openD ? 'Kiểm quỹ ' + dmy(x.checkD) + ' lệch ' + vndS(accState(x).diff) : 'Chưa chốt số dư đầu kỳ'}</small></div><button class="btn sm" data-acc="${x.openD ? 'check' : 'open'}|${esc(x.id)}">${x.openD ? 'Kiểm lại' : 'Chốt đầu kỳ'}</button></div>`).join(''), ''],
    ['tk', '📌', 'Việc của Tài chính trong Task OS', LV(4).length, 0, live.filter((x) => x.g === 4).map((x) => x.html).join(''), ''],
    ['kiot', '🧾', 'Quầy bán hàng: hoá đơn huỷ, ngày chưa chốt quầy', kiotUnseen().length + posOpenDays().length, kiotUnseen().reduce((t, x) => t + Math.abs(num(x['Chênh tiền'])), 0),
      posOpenDays().map((d) => `<a class="row" href="#kiot" data-kd="${d}"><div class="ic"><span class="dot r">!</span></div><div class="t"><b>Quầy chưa chốt ngày ${dmy(new Date(d + 'T00:00'))}</b><small>Chưa đếm két, doanh thu chưa vào sổ</small></div><span class="muted">›</span></a>`).join('')
      + kiotUnseen().slice(0, 6).map(kiotLogRow).join('') + `<a class="row" href="#kiot"><div class="t"><b>Mở Quầy bán hàng</b><small>Xem đủ hoá đơn, nhật ký huỷ, đối chiếu tiền két</small></div><span class="muted">›</span></a>`, 'Mỗi hoá đơn bị huỷ (có lý do, ai huỷ) và mỗi ngày quầy quên chốt là có dòng ở đây'],
    ['so', '📒', 'Việc sổ sách', untag.length, 0, `<a class="row" href="#so" data-go="#so" data-lp="none"><div class="ic"><span class="dot">${untag.length}</span></div><div class="t"><b>Khoản thu chi chưa gắn dự án · ${vnd(sumV(untag))}</b><small>Gắn hàng loạt, có gợi ý</small></div><span class="muted">›</span></a>`, 'Không gấp'],
  ];
  // màu từng ô (bảng màu chung các phòng, assets/phong.css)
  const QCOL = { sx: 9, coc: 3, tra: 5, chi: 4, bud: 7, nobud: 2, pthu: 3, move: 8, pchi: 6, quy: 5, tk: 1, kiot: 9, so: 8 };
  const Q = UI.qo || (UI.qo = {});
  // 21/12: trên là việc cần bấm (mỗi mục mở sẵn), dưới là việc sổ sách không gấp gom một hộp
  const URG = ['sx', 'chi', 'tra', 'coc', 'bud', 'kiot'];
  const urg = G.filter((g) => URG.includes(g[0]) && g[3]).sort((a, b) => URG.indexOf(a[0]) - URG.indexOf(b[0])), calm = G.filter((g) => !URG.includes(g[0]));
  const tot = urg.reduce((t, g) => t + g[3], 0);
  const tiles = urg.length ? `<div class="vp-tiles">${urg.map(([k, ic, t, n, sm]) => `<button class="vp-tile vc${QCOL[k] || 1}" data-jump="q-${k}"><span class="ic">${ic}</span><span class="tn">${t}</span><b>${sm ? money(sm) : n}</b><span class="td">${n} mục</span></button>`).join('')}</div>` : '';
  const secs = urg.map(([k, ic, t, n, sm, body, sub]) => `<div class="box" id="q-${k}"><div class="sech"><h2>${ic} ${t} <small>${n} mục${sm ? ' · ' + vnd(sm) : ''}</small></h2>${k === 'chi' && ME.chi && n > 1 ? `<button class="btn sm" data-decall="1">✓ Đồng ý hết ${n} phiếu</button>` : ''}</div>${sub ? `<p class="muted sm" style="margin:-4px 0 10px">${sub}</p>` : ''}${body || '<div class="empty">Đang để sau.</div>'}</div>`).join('');
  const calmBox = `<div class="box"><div class="sech"><h2>Việc sổ sách, không gấp <small>Tài chính làm dần · bấm từng dòng để xem</small></h2></div>
    ${calm.map(([k, ic, t, n, sm, body, sub]) => `<div class="row" ${n ? `data-qo="${k}" style="cursor:pointer"` : 'style="opacity:.55"'}><div class="ic">${ic}</div><div class="t"><b>${t}</b><small>${n ? n + ' mục' + (sm ? ' · ' + vnd(sm) : '') : 'không có gì'}</small></div><span class="muted">${n ? (Q[k] ? '▴' : '▾') : '✓'}</span></div>${Q[k] && n ? `<div style="padding:4px 0 10px 12px">${sub ? `<p class="muted sm" style="margin:0 0 6px">${sub}</p>` : ''}${body}</div>` : ''}`).join('')}</div>`;
  return `<div class="sech" style="margin:2px 0 10px"><h2>Việc cần xử lý <small>${tot ? tot + ' việc' : 'không có gì gấp'}</small></h2></div>
    ${tiles}${secs || '<div class="box"><div class="empty">✓ Không có việc gì cần chị bấm lúc này.</div></div>'}
    ${calmBox}
    ${lat.length ? `<div class="box qk"><div class="sech"><h2>Để sau <small>${lat.length} mục · sáng mai tự hiện lại</small></h2><button class="lnk" data-open="qlater">${UI.open.qlater ? 'Thu gọn' : 'Xem'}</button></div>${UI.open.qlater ? lat.map((x) => x.html.replace(/data-later="([^"]+)">[^<]+/, 'data-unlater="$1">Đưa lại')).join('') : ''}</div>` : ''}`;
}
async function taskDone(id, btn) {
  const t = finTasks().find((x) => x.id === id); if (!t) return;
  if (!await ask('Báo xong việc: ' + t.text + '?')) return;
  btn.disabled = true;
  try { await papi('task', { row: t.row, code: t.id, status: 'Hoàn thành', report: 'Xong · Phòng Tài chính ' + new Date().toLocaleDateString('vi-VN') }); toast('Đã báo xong'); await load(true, false); } catch (err) { btn.disabled = false; toast(err.message, 1); }
}
async function cocDone(cid, btn) {
  const c = cocWait().find((x) => x.cid === cid); if (!c) return;
  if (!await ask(`Xác nhận đã nhận cọc ${c.amt ? vnd(c.amt) : ''} của ${c.name}?`)) return;
  btn.disabled = true;
  try { await papi('closeFlow', { cid, step: 'coc', done: true }); toast('Đã xác nhận cọc · Sale, Vận hành thấy ngay · khoản thu cọc đã vào Nhập nhanh chờ đối soát'); await load(false, false); } catch (err) { btn.disabled = false; return toast(err.message, 1); }
}

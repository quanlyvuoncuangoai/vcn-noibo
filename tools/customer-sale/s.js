/* ===== Vòng 12 (16:17–16:18): Tách khách AI chăm và khách Sale chăm. Chỗ chị duyệt, chi hoa hồng ===== */
const AIO = '🤖 AI chăm sóc';
const isAI = (c) => !!c && c.owner === AIO;
const AI_RULES = [
  ['AI tự làm', 'Trả lời hỏi giá, giờ mở cửa, đường đi · Nhận đặt vé web, gửi QR · Nhắc cọc, nhắc lịch · Xin góp ý sau khi đến'],
  ['AI chuyển cho người', 'Đoàn từ 15 người trở lên · Khiếu nại, hoàn tiền · Đổi lịch · Xin giảm giá, ưu đãi riêng · Khách hỏi 2 lần chưa xong'],
  ['Khi chuyển', 'Ô Phụ trách đổi từ "AI chăm sóc" sang tên Sale. Hồ sơ ghi "Sale nhận từ AI" kèm ngày. Từ ngày đó khách tính cho Sale đó.'],
  ['Hoa hồng', 'Khách AI tự xử lý từ đầu đến cuối: không tính hoa hồng cho ai. Khách Sale chăm (kể cả nhận từ AI): tính cho Sale.'],
];
const HH_ST = { giu: ['Giữ chỗ, chưa tính', 'amber'], cho: ['Đã cọc, chờ đoàn đi', 'blue'], du: ['Chờ chị duyệt', 'red'], duyet: ['Chị đã duyệt, chờ chi', 'green'], chi: ['Đã chi', 'green'], khong: ['Không tính', ''], ai: ['AI xử lý, không tính', ''] };
const hhRec = (b) => (S.data.comm = S.data.comm || {})[b.id] || null;
const hhSt = (b) => { const c = cust(b.cid); if (isAI(c)) return 'ai'; if (b.st === 'giu' || b.st === 'yc') return 'giu'; if (b.st === 'xn') return 'cho'; return hhRec(b)?.st || 'du'; };
const hhRate = (g) => +(S.cfg.commission.find((x) => x.seg === segName(g)) || { v: 0 }).v;
const hhAuto = (b) => { const g = segOf(cust(b.cid)); return g === 'le' ? hhRate('le') : Math.round(bkValue(b) * hhRate(g) / 100); };
const hhAmt = (b) => { const r = hhRec(b); return r && r.amt !== undefined && r.amt !== '' ? +r.amt : hhAuto(b); };
const hhWho = (b) => hhRec(b)?.who || cust(b.cid)?.owner || 'Chưa giao';
const hhSet = (b, o) => { S.data.comm = S.data.comm || {}; S.data.comm[b.id] = Object.assign(S.data.comm[b.id] || {}, { who: hhWho(b) }, o); };

// Dữ liệu mẫu: vài khách do AI chăm, 1 khách AI chuyển cho người, 2 đoàn đã đi trong mùa
const AI_SEED = {
  customers: [
    C('KL-B8', 'le', 'Chị Uyên', { kind: 'Gia đình', contact: 'Chị Uyên', phone: '0939 xxx 208', addr: 'Thủ Dầu Một', need: 'Đặt vé web combo 2+1, AI đã gửi QR', budget: '', owner: AIO, stage: 'Đã đặt, đã cọc', last: D(-1), next: 'AI nhắc lịch trước 1 ngày', nextDate: D(2), kids: 1, back: false, channel: 'Website' }),
    C('KL-B9', 'le', 'Anh Tín', { kind: 'Gia đình', contact: 'Anh Tín', phone: '0907 xxx 209', addr: 'Dĩ An', need: 'Đã đến, AI đã xin góp ý', budget: '', owner: AIO, stage: 'Đã đến Vườn', last: D(-2), next: '', nextDate: '', kids: 2, back: false, channel: 'AI Customer Service' }),
    C('KL-B10', 'le', 'Chị Lụa', { kind: 'Gia đình', contact: 'Chị Lụa', phone: '0965 xxx 210', addr: 'Thuận An', need: 'Đặt vé qua Zalo OA, chưa cọc', budget: '', owner: AIO, stage: 'Đã đặt, chờ cọc', last: D(0), next: 'AI nhắc cọc', nextDate: D(1), kids: 2, back: false, channel: 'Zalo' }),
    C('SCH-A11', 'doan', 'Trường MN Họa Mi', { kind: 'Trường mầm non', contact: 'Cô Thủy · Hiệu phó', phone: '0274 xxx 121', addr: 'Bến Cát', need: 'Đã đi Nông Dân Nhí', budget: '', owner: 'Sale B', stage: 'Cần chăm sóc lại', last: D(-8), next: 'Gọi hỏi thăm sau chuyến đi', nextDate: D(2), kids: 70, back: false, km: '15–30 km' }),
    C('ORG-C4', 'doan', 'Công ty Bao bì Tân Phú', { kind: 'Công ty, doanh nghiệp', contact: 'Anh Long · Nhân sự', phone: '0274 xxx 122', addr: 'KCN Việt Hương', need: 'AI nhận tin hỏi đoàn 50 người, đã chuyển cho Ngọc', budget: '', owner: 'Ngọc', fromAI: D(-12), stage: 'Cần chăm sóc lại', last: D(-5), next: 'Mời đi lại dịp cuối năm', nextDate: D(5), kids: 50, back: false, km: '15–30 km' }),
  ],
  bookings: [
    { id: 'VCN-1912-A7', cid: 'KL-B8', ws: 'le', date: D(3), slot: 'Sáng', prog: 'Combo Gia đình 2+1', kids: 1, adults: 2, st: 'xn', dep: 'Đã cọc', holdTo: '', special: '', src: 'Website' },
    { id: 'VCN-1912-A8', cid: 'KL-B9', ws: 'le', date: D(-3), slot: 'Sáng', prog: 'Combo Gia đình 2+2', kids: 2, adults: 2, st: 'xong', dep: 'Đã thanh toán', holdTo: '', special: '', src: 'AI Customer Service' },
    { id: 'VCN-1912-A9', cid: 'KL-B10', ws: 'le', date: D(5), slot: 'Chiều', prog: 'Combo Gia đình 2+2', kids: 2, adults: 2, st: 'giu', dep: 'Chưa cọc', holdTo: D(1), special: '', src: 'Zalo OA' },
    { id: 'BK-08', cid: 'SCH-A11', ws: 'doan', date: D(-8), slot: '8:00–15:00', prog: 'Nông Dân Nhí', kids: 70, adults: 6, st: 'xong', dep: 'Đã thanh toán', holdTo: '', special: '' },
    { id: 'BK-09', cid: 'ORG-C4', ws: 'doan', date: D(-5), slot: '8:00–14:00', prog: 'Ngày hội gia đình', kids: 50, adults: 0, st: 'xong', dep: 'Đã thanh toán', holdTo: '', special: '', total: 17500000 },
  ],
  comm: { 'BK-08': { st: 'chi', who: 'Sale B', paidAt: D(-1), slip: 'Chi hoa hồng Sale B · ' + dd(D(-1)) }, 'VCN-1912-A3': { st: 'duyet', who: 'CS Linh' } },
};
{ const _b = boot; boot = (saved) => { _b(saved); const d = S.data;
  if (!d.aiSeed) { AI_SEED.customers.forEach((c) => { if (!cust(c.id)) d.customers.push(clone(c)); }); AI_SEED.bookings.forEach((b) => { if (!d.bookings.some((x) => x.id === b.id)) d.bookings.push(clone(b)); });
    d.comm = Object.assign(clone(AI_SEED.comm), d.comm || {}); const b6 = cust('KL-B6'); if (b6 && !b6.fromAI) b6.fromAI = D(0); const b7 = cust('KL-B7'); if (b7 && b7.owner === 'CS Linh') b7.owner = AIO; d.aiSeed = 1; }
  render(); }; }
// đoàn có tổng tiền ghi sẵn (không có báo giá) thì dùng tổng đó
{ const _bv = bkValue; bkValue = (b) => b.total || _bv(b); }

// ---- Khách & follow-up: thêm ô "Ai chăm", ghi rõ khách nhận từ AI ----
{ const _k = V.khach; V.khach = () => {
  const who = S.kwho || '', all = S.data.customers;
  if (who) S.data.customers = all.filter((c) => who === 'ai' ? isAI(c) : !isAI(c));
  let h; try { h = _k(); } finally { S.data.customers = all; }
  const nAI = all.filter((c) => isAI(c) && !HIDE_ST.includes(c.stage)).length, nSale = all.filter((c) => !isAI(c) && !HIDE_ST.includes(c.stage)).length;
  h = h.replace('<label class="grow">Tìm', `<label>Ai chăm<select data-kwho="1"><option value="">Tất cả</option><option value="ai" ${who === 'ai' ? 'selected' : ''}>🤖 AI xử lý (${nAI})</option><option value="sale" ${who === 'sale' ? 'selected' : ''}>👤 Sale chăm (${nSale})</option></select></label><label class="grow">Tìm`);
  all.filter((c) => c.fromAI).forEach((c) => { h = h.replace(`data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a>`, `data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a> <span class="chip aich">nhận từ AI ${dd(c.fromAI)}</span>`); });
  const note = `<details class="card airules"><summary>🤖 Khách nào AI xử lý, khách nào Sale chăm?</summary><table class="stack">${AI_RULES.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table><p class="sm muted" style="margin:6px 0 0">Muốn đổi thì chị bấm ✎ ở "Tình huống AI chuyển cho nhân viên" trong Hỗ trợ. Bản thật: cột "Phụ trách" trong Sales OS ghi "AI chăm sóc" hoặc tên Sale, cột "Nhận từ AI" ghi ngày.</p></details>`;
  return h.replace(/(<\/div>\s*)(<div class="card scroll ksec)/, `$1${note}$2`);
}; }

// ---- Hoa hồng: bảng của từng Sale, chị duyệt và chi ----
V.hoahong = () => {
  const P = S.hhP || 'mua', [a, z, lbl] = P === 'thang' ? [...perRange('thang'), 'Tháng này'] : P === 'quy' ? [...perRange('quy'), 'Quý này'] : P === 'nam' ? [...perRange('nam'), 'Năm nay'] : SEASON();
  const boss = isBoss();
  const bk = S.data.bookings.filter((b) => b.st !== 'huy' && b.date >= a && b.date <= z && cust(b.cid));
  const sale = bk.filter((b) => !isAI(cust(b.cid))), ai = bk.filter((b) => isAI(cust(b.cid)));
  const ppl = [...new Set(S.cfg.salesTeam.map((m) => m.name).concat(['CS Linh'], sale.map(hhWho)))].filter((p) => p !== 'Chưa giao' && (seeAll() || p === me()));
  const sum = (arr, st) => arr.filter((b) => !st || st.includes(hhSt(b))).reduce((s, b) => s + hhAmt(b), 0);
  const cnt = (arr, st) => arr.filter((b) => st.includes(hhSt(b))).length;
  const mine = sale.filter((b) => ppl.includes(hhWho(b)));
  const stCell = (b) => { const k = hhSt(b), [l, tone] = HH_ST[k];
    if (boss && ['du', 'duyet', 'chi', 'khong'].includes(k)) return `<select data-hhst="${esc(b.id)}" aria-label="Tình trạng hoa hồng" class="hhsel t-${k}">${['du', 'duyet', 'chi', 'khong'].map((x) => `<option value="${x}" ${x === k ? 'selected' : ''}>${esc(HH_ST[x][0])}</option>`).join('')}</select>`;
    return `<span class="chip ${tone}">${esc(l)}</span>`; };
  const amtCell = (b) => { const k = hhSt(b), auto = hhAuto(b), v = hhAmt(b);
    if (boss && ['du', 'duyet'].includes(k)) return `<input type="number" min="0" step="1000" data-hhamt="${esc(b.id)}" value="${v}" aria-label="Hoa hồng" class="hhamt">${v !== auto ? `<div class="sm muted">máy tính: ${vnd(auto)}</div>` : ''}`;
    return `<b>${vnd(v)}</b>`; };
  const row = (b) => { const c = cust(b.cid), g = segOf(c), r = hhRec(b);
    return `<tr><td>${dd(b.date)}</td><td>${segTag(c)}<a href="#" data-c="${esc(b.cid)}"><b>${esc(c.name)}</b></a>${c.fromAI ? ` <span class="chip aich">nhận từ AI</span>` : ''}<div class="sm muted">${esc(b.prog)} · ${b.kids}${b.adults ? ' + ' + b.adults + ' NL' : ''}</div></td>
      <td>${g === 'le' ? '<span class="muted">theo lượt</span>' : vnd(bkValue(b)) + (bkEst(b) && !b.total ? '<div class="sm muted">ước theo bảng giá</div>' : '')}</td><td>${amtCell(b)}</td><td>${stCell(b)}${r?.st === 'chi' && r.paidAt ? `<div class="sm muted">chi ${dd(r.paidAt)}</div>` : ''}</td></tr>`; };
  const card = (p) => { const arr = sale.filter((b) => hhWho(b) === p && hhSt(b) !== 'giu').sort((x, y) => x.date < y.date ? -1 : 1);
    const du = arr.filter((b) => hhSt(b) === 'du'), dy = arr.filter((b) => hhSt(b) === 'duyet');
    const info = S.cfg.salesTeam.find((m) => m.name === p) || { area: 'Chăm khách lẻ' };
    return `<div class="hhcard hhp"><div class="hh-top"><div class="hh-av">${esc(p.split(' ').map((w) => w[0]).join('').slice(0, 2))}</div><div class="hh-n"><b>${esc(p)}</b><span>${esc(info.area)}</span></div>
      <div class="hh-earn"><span>Đặt thành công</span><b>${cnt(arr, ['cho', 'du', 'duyet', 'chi'])} lượt</b></div></div>
      <div class="hh4"><div class="r"><span>Chờ chị duyệt</span><b>${vnd(sum(arr, ['du']))}</b></div><div class="g"><span>Đã duyệt, chờ chi</span><b>${vnd(sum(arr, ['duyet']))}</b></div><div><span>Đã chi</span><b>${vnd(sum(arr, ['chi']))}</b></div><div class="m"><span>Sắp có (đoàn đã cọc)</span><b>${vnd(sum(arr, ['cho']))}</b></div></div>
      ${boss && (du.length || dy.length) ? `<div class="row hhact">${du.length ? `<button class="btn sm" data-hhok="${esc(p)}">✓ Duyệt ${du.length} lượt · ${vnd(sum(du))}</button>` : ''}${dy.length ? `<button class="btn sm sun" data-hhpay="${esc(p)}">💸 Chi ${vnd(sum(dy))} cho ${esc(p)}</button>` : ''}</div>` : ''}
      ${arr.length ? `<div class="scroll"><table class="stack hhtab"><thead><tr><th>Ngày đi</th><th>Khách</th><th>Doanh thu</th><th>Hoa hồng</th><th>Tình trạng</th></tr></thead><tbody>${arr.map(row).join('')}</tbody></table></div>` : '<p class="sm muted" style="margin:8px 0 0">Chưa có lượt đặt trong kỳ.</p>'}</div>`; };
  const aiBox = ai.length && (seeAll()) ? `<details class="card hhai"><summary>🤖 AI tự xử lý · ${ai.length} lượt · ${cnt(ai, ['ai'])} không tính hoa hồng</summary><table class="stack"><thead><tr><th>Ngày đi</th><th>Khách</th><th>Gói</th><th>Kênh</th></tr></thead><tbody>${ai.sort((x, y) => x.date < y.date ? -1 : 1).map((b) => `<tr><td>${dd(b.date)}</td><td><a href="#" data-c="${esc(b.cid)}"><b>${esc(cust(b.cid).name)}</b></a></td><td>${esc(b.prog)}</td><td>${esc(b.src || '')}</td></tr>`).join('')}</tbody></table><p class="sm muted" style="margin:6px 0 0">Khách này AI lo từ lúc hỏi tới lúc đến, không Sale nào chăm nên không chia hoa hồng. Nếu Sale nhận lại khách, đổi ô Phụ trách ở Khách & follow-up.</p></details>` : '';
  return `<div class="row" style="margin-bottom:12px"><div class="filters" style="margin:0">${[['thang', 'Tháng này'], ['quy', 'Quý này'], ['nam', 'Năm nay'], ['mua', SEASON()[2]]].map(([k, l]) => `<button data-hhp="${k}" class="${P === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><span style="flex:1"></span>${boss ? pen('commission', 'Sửa mức hoa hồng') : ''}</div>
    <div class="hh-sum card sec"><div class="r"><span>Chờ chị duyệt</span><b>${vnd(sum(mine, ['du']))}</b><em>${cnt(mine, ['du'])} lượt đã đi xong</em></div><div class="g"><span>Đã duyệt, chờ chi</span><b>${vnd(sum(mine, ['duyet']))}</b><em>${cnt(mine, ['duyet'])} lượt</em></div><div><span>Đã chi · ${esc(lbl)}</span><b>${vnd(sum(mine, ['chi']))}</b><em>${cnt(mine, ['chi'])} lượt</em></div>${seeAll() ? `<div><span>🤖 AI tự xử lý</span><b>${ai.length}</b><em>lượt, không tính hoa hồng</em></div>` : ''}</div>
    <ol class="hhflow"><li><b>Đã cọc</b><span>Sale thấy "sắp có"</span></li><li><b>Đoàn đi xong, thu đủ</b><span>vào Chờ chị duyệt</span></li><li><b>Chị duyệt</b><span>sửa số được nếu cần</span></li><li><b>Chị bấm Chi</b><span>máy tạo việc cho Tài chính, ghi Financial OS</span></li></ol>
    <div class="hhcards hh1">${ppl.map(card).join('')}</div>${aiBox}
    <p class="sm muted">Mức đang là VÍ DỤ, chị chốt: ${S.cfg.commission.map((c) => esc(c.seg) + ' ' + (c.v > 100 ? vnd(c.v) + '/lượt' : c.v + '% doanh thu')).join(' · ')}. Hoa hồng tính cho người đang phụ trách khách lúc đoàn đi. Bản thật: lưu ở tab "Hoa hồng Sale" trong Customer & Sales OS.</p>`;
};

// ---- Thao tác ----
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-hhok],[data-hhpay]'); if (!t) return; e.stopImmediatePropagation(); e.preventDefault();
  if (!isBoss()) return toast('Chỉ chị duyệt và chi hoa hồng');
  const P = S.hhP || 'mua', [a, z] = P === 'thang' ? perRange('thang') : P === 'quy' ? perRange('quy') : P === 'nam' ? perRange('nam') : SEASON();
  const list = (k) => S.data.bookings.filter((b) => b.st !== 'huy' && b.date >= a && b.date <= z && cust(b.cid) && !isAI(cust(b.cid)) && hhWho(b) === (t.dataset.hhok || t.dataset.hhpay) && hhSt(b) === k);
  if (t.dataset.hhok) { const l = list('du'); l.forEach((b) => hhSet(b, { st: 'duyet', amt: hhAmt(b), okAt: iso(T0) })); save(); render(); toast('Đã duyệt ' + l.length + ' lượt của ' + t.dataset.hhok); return; }
  const p = t.dataset.hhpay, l = list('duyet'), tot = l.reduce((s, b) => s + hhAmt(b), 0);
  l.forEach((b) => hhSet(b, { st: 'chi', paidAt: iso(T0), slip: 'Chi hoa hồng ' + p + ' · ' + dd(iso(T0)) }));
  addTask('hhpay:' + p + ':' + iso(T0), null, `Chi hoa hồng ${p}: ${vnd(tot)} (${l.length} lượt), ghi Financial OS`, 0, 'Chị duyệt chi hoa hồng', 'Tài chính', l.map((b) => ({ name: `${cust(b.cid).name} · ${dd(b.date)} · ${vnd(hhAmt(b))}`, done: false })).concat([{ name: 'Chuyển khoản cho ' + p, done: false }, { name: 'Ghi phiếu chi vào Financial OS', done: false }]));
  save(); render(); toast(`Đã ghi chi ${vnd(tot)} cho ${p}, tạo 1 việc cho Tài chính`);
}, true);
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset;
  if (d.kwho !== undefined) { e.stopImmediatePropagation(); S.kwho = t.value; render(); return; }
  if (d.hhst || d.hhamt) { e.stopImmediatePropagation(); if (!isBoss()) return; const b = S.data.bookings.find((x) => x.id === (d.hhst || d.hhamt)); if (!b) return;
    if (d.hhst) hhSet(b, t.value === 'chi' ? { st: 'chi', paidAt: iso(T0), amt: hhAmt(b) } : { st: t.value, amt: hhAmt(b) }); else hhSet(b, { amt: t.value === '' ? '' : +t.value });
    save(); render(); toast('Đã lưu hoa hồng ' + cust(b.cid).name); return; }
  if (d.own) { const c = cust(d.own); if (c && isAI(c) && t.value !== AIO) { c.fromAI = iso(T0); tl(c.id, 'Sale nhận từ AI: ' + t.value); } else if (c && t.value === AIO) { delete c.fromAI; tl(c.id, 'Giao lại cho AI chăm sóc'); } }
});

/* ---------- Quầy KiotViet: hoá đơn bán tại quầy, tiền mặt / chuyển khoản, nhật ký sửa món, xoá món, huỷ hoá đơn, quầy đếm tiền ---------- */
/* Quầy bán hàng: hoá đơn từ quầy noibo (RAW.pos, cập nhật ngay) ghép với dữ liệu KiotViet cũ ở Financial OS (Kiot_HoaDon). */
const POS = () => (RAW && RAW.pos) || { bills: [], close: {}, seen: {} };
const posDmy = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
function posRows() {
  const P = POS(), seen = P.seen || {}, inv = [], log = [], days = [];
  (P.bills || []).forEach((b) => {
    const dead = b.st === 'void', items = b.items.map((x) => x.name + ' × ' + x.qty).join('; ');
    inv.push({ 'Mã hoá đơn': b.no, 'Ngày bán': posDmy(b.day), 'Giờ bán': b.at, 'Trạng thái': dead ? 'Đã huỷ' : 'Hoàn thành', 'Món': items, 'Thu ngân': b.by, 'Bàn / phòng': [b.table, b.cust && b.cust.name].filter(Boolean).join(' · '),
      'Khách cần trả': String(b.total), 'Tiền mặt': String(b.tmA != null ? b.tmA : b.pay === 'CK' ? 0 : b.total), 'Chuyển khoản': String(b.ckA != null ? b.ckA : b.pay === 'CK' ? b.total : 0), 'Thẻ / khác': '0', 'Giảm giá': String(b.disc + b.pre), _pos: 1 });
    if (dead) log.push({ 'Loại': 'Huỷ hoá đơn ở quầy', 'Mã hoá đơn': b.no, 'Ngày bán': posDmy(b.day) + ' ' + b.at, 'Thu ngân': b.by, 'Lúc phát hiện': b.void.at + ' · ' + b.void.by,
      'Trước': items + ' · ' + vnd(b.total) + (b.pay === 'HH' ? ' (tiền mặt ' + vnd(b.tmA) + ', chuyển khoản ' + vnd(b.ckA) + ')' : b.pay === 'CK' ? ' chuyển khoản' : ' tiền mặt'), 'Sau': 'Lý do: ' + b.void.why, 'Chênh tiền': '-' + b.total, 'Tài chính xem': seen[b.no] || '', _row: 'pos:' + b.no });
  });
  Object.entries(P.close || {}).forEach(([d, c]) => { if (c && c.at) days.push({ 'Ngày thu/chốt': posDmy(d), 'TM kiểm đếm': String(c.count), 'Tiền mặt đầu ngày': String(c.start), 'Người chốt': c.by + ' · ' + c.at + (c.note ? ' · ' + c.note : ''), _pos: 1 }); });
  return { inv, log, days };
}
let KVC = null, KVR = null;
const KV = () => {
  if (KVC && KVR === RAW) return KVC;
  const K = (RAW && RAW.kiot) || { inv: [], log: [], days: [] }, p = posRows(), mine = new Set(p.inv.map((o) => o['Mã hoá đơn']));
  // Hoá đơn quầy đã chốt cũng nằm ở Kiot_HoaDon (bản lưu): lấy bản trên web, không cộng trùng
  KVC = Object.assign({}, K, { inv: (K.inv || []).filter((o) => !mine.has(o['Mã hoá đơn'])).concat(p.inv), log: (K.log || []).filter((x) => !mine.has(x['Mã hoá đơn'])).concat(p.log), days: (K.days || []).concat(p.days) });
  KVR = RAW; return KVC;
};
/** Ngày đã qua có bán ở quầy mà chưa chốt (chưa đếm két). */
const posOpenDays = () => { const P = POS(), t = P.today || isoOf(TODAY), c = P.close || {}; return [...new Set((P.bills || []).map((b) => b.day))].filter((d) => d < t && !(c[d] && c[d].at)).sort(); };
/** Chi trong ngày theo sổ (06 + Nhập nhanh chờ đối soát), để xem ngày bán hàng lời hay lỗ. */
function chiByDay() { const m = {}; (ACT || []).forEach((a) => { if (a.k !== 'Chi' || !a.d) return; const k = isoOf(a.d); m[k] = (m[k] || 0) + a.v; }); return m; }
const kDead = (st) => /huỷ|hủy|xoá|xóa/i.test(st || '');
const kIso = (s) => { const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; const n = String(s || '').match(/^\d{4}-\d{2}-\d{2}/); return n ? n[0] : ''; };
const kiotUnseen = () => (KV().log || []).filter((x) => !String(x['Tài chính xem'] || '').trim());
function kiotLogRow(x) {
  const diff = num(x['Chênh tiền']) * (String(x['Chênh tiền']).trim().startsWith('-') || String(x['Chênh tiền']).trim().startsWith('−') ? -1 : 1);
  const bad = /xoá|xóa|huỷ|hủy|chốt/i.test(x['Loại'] || '');
  return `<div class="row"><div class="ic"><span class="dot ${bad ? 'r' : ''}">!</span></div><div class="t"><b>${esc(x['Loại'])} · ${esc(x['Mã hoá đơn'])}</b>
    <small>Bán ${esc(x['Ngày bán'])} · thu ngân ${esc(x['Thu ngân'] || '—')} · phát hiện ${esc(x['Lúc phát hiện'])}${x['Sửa lúc trên Kiot'] ? ' · sửa trên Kiot ' + esc(x['Sửa lúc trên Kiot']) : ''}</small>
    ${x['Trước'] ? `<small>Trước: ${esc(short(x['Trước'], 160))}</small>` : ''}${x['Sau'] ? `<small>Sau: ${esc(short(x['Sau'], 160))}</small>` : ''}
    ${x['Tài chính xem'] ? `<small class="pos">✓ ${esc(x['Tài chính xem'])}</small>` : ''}</div>
    <b class="money ${diff < 0 ? 'neg' : ''}">${diff ? vndS(diff) : '0đ'}</b>${x['Tài chính xem'] ? '' : `<button class="btn gh sm" data-kseen="${esc(x._row)}|${esc(x['Mã hoá đơn'])}">Đã xem</button>`}</div>`;
}
function kiotDays() {
  const by = {};
  (KV().inv || []).forEach((o) => {
    const d = kIso(o['Ngày bán']); if (!d) return;
    const s = by[d] || (by[d] = { d, n: 0, rev: 0, tm: 0, ck: 0, dead: 0, deadV: 0 });
    if (kDead(o['Trạng thái'])) { s.dead++; s.deadV += num(o['Khách cần trả']); return; }
    s.n++; s.rev += num(o['Khách cần trả']); s.tm += num(o['Tiền mặt']); s.ck += num(o['Chuyển khoản']) + num(o['Thẻ / khác']);
  });
  (KV().days || []).forEach((o) => {
    const d = kIso(o['Ngày thu/chốt']) || (String(o['Mã chốt ngày'] || '').match(/^KIOT-(\d{4})(\d{2})(\d{2})/) || []).slice(1).join('-'); if (!d) return;
    const s = by[d] || (by[d] = { d, n: 0, rev: 0, tm: 0, ck: 0, dead: 0, deadV: 0 });
    if (s.pos && !o._pos) return; // ngày chốt ở quầy noibo: lấy số trên web
    s.count = o['TM kiểm đếm'] !== '' && o['TM kiểm đếm'] !== undefined ? num(o['TM kiểm đếm']) : null; s.start = num(o['Tiền mặt đầu ngày']); s.who = o['Người chốt'] || ''; if (o._pos) s.pos = 1;
  });
  return by;
}
/** Bán hàng (18/12 12:43): chỉ ghi nhận bán được bao nhiêu ở từng kênh (đoàn, vé web, quầy). Thu chi của vườn xem ở Thu chi, Lời lỗ. */
function salesSum() {
  const kind = UI.sk || 'm', r = period(kind, UI.so || 0);
  const bk = BK.filter((b) => inR(b.d, r) && !b.test && !b.cancel), ws = WALK.filter((w) => inR(w.d, r) && !w.test);
  const pb = (POS().bills || []).filter((b) => inR(new Date(b.day + 'T00:00'), r)), ok = pb.filter((b) => b.st !== 'void'), dead = pb.filter((b) => b.st === 'void');
  const qRev = ok.reduce((t, b) => t + posNet(b), 0), tm = ok.reduce((t, b) => t + posSplit(b)[0], 0);
  const ret = ok.reduce((t, b) => t + (b.ret || []).reduce((s, x) => s + (x.amt || 0), 0), 0);
  const items = {}; ok.forEach((b) => (b.items || []).forEach((x) => { items[x.name] = (items[x.name] || 0) + (x.qty || 0); }));
  const top = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const bRev = bk.reduce((t, b) => t + b.rev, 0), wRev = ws.reduce((t, w) => t + w.total, 0), all = bRev + wRev + qRev;
  const ch = (ic, n, v, u) => `<div class="kc"><div class="n">${ic} ${n}</div><div class="v g money">${money(v)}</div><div class="u">${u}</div></div>`;
  return `<div class="box"><div class="sech"><h2>Bán hàng · ${r.label} <small>tổng ${money(all)}</small></h2><div class="per"><div class="seg2">${[['m', 'Tháng'], ['q', 'Quý'], ['y', 'Năm']].map(([k, l]) => `<button data-sk="${k}" class="${kind === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="nav"><button data-so="-1" aria-label="Kỳ trước">‹</button><b>${r.label}</b><button data-so="1" aria-label="Kỳ sau">›</button></div></div></div>
    <div class="g3">${ch('🚌', 'Đoàn trường', bRev, `${bk.length} đoàn · ${bk.reduce((t, b) => t + b.kids, 0)} bé · tạm tính theo giá gói`)}
      ${ch('🎟️', 'Vé web khách lẻ', wRev, `${ws.length} đơn · ${ws.reduce((t, w) => t + w.adults + w.kids, 0)} khách · đã trả ${money(ws.reduce((t, w) => t + w.paid, 0))}`)}
      ${ch('🧾', 'Quầy bán hàng', qRev, `${ok.length} hoá đơn · tiền mặt ${money(tm)} · CK ${money(qRev - tm)}${dead.length ? ` · <span class="red">${dead.length} huỷ</span>` : ''}${ret ? ' · trả hàng ' + money(ret) : ''}`)}</div>
    ${top.length ? `<p class="sm" style="margin:10px 0 0"><b>Quầy bán chạy:</b> ${top.map(([k, q]) => esc(k) + ' × ' + q.toLocaleString('vi-VN')).join(' · ')}</p>` : ''}
    <p class="muted sm" style="margin:8px 0 0">Đây là số bán được (doanh số), không phải tiền thu chi của vườn. Thu chi xem ở tab Thu chi · phiếu; lời lỗ xem ở tab Doanh thu, lời lỗ. Quầy web chỉ giữ hoá đơn 40 ngày gần nhất ở đây; kỳ cũ hơn xem trong Financial OS · Kiot_HoaDon.</p></div>`;
}
function vKiot() {
  const K = KV(), by = kiotDays(), list = Object.values(by).sort((a, b) => b.d.localeCompare(a.d));
  const day = UI.kd || (list[0] && list[0].d) || isoOf(TODAY), s = by[day] || { n: 0, rev: 0, tm: 0, ck: 0, dead: 0, deadV: 0, count: null };
  const inv = (K.inv || []).filter((o) => kIso(o['Ngày bán']) === day).filter((o) => UI.kf !== 'dead' || kDead(o['Trạng thái'])).sort((a, b) => String(b['Giờ bán']).localeCompare(a['Giờ bán']));
  const unseen = kiotUnseen(), logs = (K.log || []).slice().reverse();
  const dlog = logs.filter((x) => kIso(x['Ngày bán']) === day);
  // món bán trong ngày: cộng từ cột Món "Tên × 2; Tên × 1"
  const items = {};
  (K.inv || []).filter((o) => kIso(o['Ngày bán']) === day && !kDead(o['Trạng thái'])).forEach((o) => String(o['Món'] || '').split(';').forEach((p) => {
    const m = p.trim().match(/^(.*?)\s×\s([\d.,]+)/); if (!m) return; items[m[1]] = (items[m[1]] || 0) + (parseFloat(m[2].replace(',', '.')) || 0);
  }));
  const top = Object.entries(items).sort((a, b) => b[1] - a[1]);
  const lech = s.count !== null && s.count !== undefined ? s.count - (s.start || 0) - s.tm : null;
  const res = K.result || null;
  const open = posOpenDays();
  const conn0 = K.connected ? `<span class="dotg"></span> Đã nối API KiotViet${K.last ? ' · lấy lần cuối ' + esc(K.last) : ''}${res && !res.ok ? ` · <b class="red">lỗi: ${esc(res.error)}</b>` : ''}`
    : '';
  const conn = `<span class="dotg"></span> Hoá đơn từ Quầy bán hàng noibo hiện ngay khi bán, không cần chờ Sheets${conn0 ? ' · ' + conn0 : ''}`;
  return `${salesSum()}<div class="box" style="margin-top:14px"><div class="sech"><h2>Quầy bán hàng · từng ngày</h2><div class="per"><div class="nav"><button data-kdd="-1" aria-label="Ngày trước">‹</button><input type="date" id="kdate" value="${day}"><button data-kdd="1" aria-label="Ngày sau">›</button></div></div></div>
    <div class="stbar" style="margin:0 0 10px">${conn}</div>
    <div class="acts" style="margin:0 0 12px"><a class="btn sm" href="quay.php" target="_blank" rel="noopener" style="text-decoration:none">🧾 Mở quầy bán hàng ↗</a><a class="btn gh sm" href="quay.php#bc" target="_blank" rel="noopener" style="text-decoration:none">📊 Báo cáo theo món, nhân viên ↗</a>
      ${s.pos ? '' : `<button class="btn gh sm" data-kcount="${day}">💵 Quầy đếm tiền ngày ${dm(new Date(day + 'T00:00'))}</button>`}
      <label class="btn gh sm" style="cursor:pointer">📥 Nhập file KiotViet cũ<input type="file" id="kfile" accept=".xlsx,.csv" hidden></label>
      ${K.connected ? '<button class="btn gh sm" id="kiotSync">Lấy ngay từ KiotViet</button>' : ''}<button class="btn gh sm" data-open="kguide">${UI.open.kguide ? 'Ẩn hướng dẫn' : 'Cách xuất file'}</button></div>
    ${open.length ? `<div class="warn blk" style="margin-bottom:12px"><b>Quầy chưa chốt ${open.length} ngày:</b> ${open.map((d) => `<button class="lnk" data-kd="${d}">${dmy(new Date(d + 'T00:00'))}</button>`).join(', ')}. Chưa đếm két thì chưa biết lệch tiền mặt; doanh thu ngày đó cũng chưa vào sổ.</div>` : ''}
    ${UI.open.kguide ? `<div class="note" style="margin-bottom:12px"><b>Xuất file mỗi tối (khoảng 1 phút):</b><br>1. KiotViet → <b>Đơn hàng</b> → <b>Hóa đơn</b>. Chọn thời gian (hôm nay, hoặc cả tuần để soát lại).<br>2. Bấm <b>Xuất file</b> → chọn <b>File chi tiết</b> (có từng món).<br>3. Bấm "📥 Nhập file Excel KiotViet" ở đây, chọn file vừa tải.<br>Web so với lần trước: hoá đơn nào đổi món, đổi số lượng, đổi tiền, bị huỷ, hoặc biến mất khỏi file của ngày đó đều ghi vào nhật ký bên dưới, kèm thu ngân. Xuất lại ngày cũ cũng được, không bị cộng trùng.</div>` : ''}
    <div class="g4" style="margin-bottom:12px">
      <div class="kc"><div class="n">Doanh thu quầy</div><div class="v g money">${money(s.rev)}</div><div class="u">${s.n} hoá đơn${s.dead ? ` · ${s.dead} huỷ/xoá ${money(s.deadV)}` : ''}</div></div>
      <div class="kc"><div class="n">Tiền mặt bán được</div><div class="v money">${money(s.tm)}</div><div class="u">Chuyển khoản, thẻ ${money(s.ck)}</div></div>
      <div class="kc"><div class="n">Quầy đếm được</div><div class="v money">${s.count !== null && s.count !== undefined ? money(s.count) : '—'}</div><div class="u">${s.count !== null && s.count !== undefined ? 'đầu ngày ' + money(s.start || 0) : 'chưa đếm: bấm Quầy đếm tiền'}</div></div>
      <div class="kc"><div class="n">Lệch két</div><div class="v money ${lech === null ? '' : lech === 0 ? 'g' : 'r'}">${lech === null ? '—' : vndS(lech)}</div><div class="u">đếm − đầu ngày − tiền mặt bán được${s.who ? '<br>chốt: ' + esc(s.who) : ''}</div></div></div>
    ${unseen.length ? `<div class="warn blk" style="margin-bottom:12px"><b>${unseen.length} hoá đơn bị huỷ, sửa chưa ai xem.</b> Mỗi lần quầy huỷ hoá đơn (có lý do, ai huỷ) đều có ở đây.</div>` : ''}
    <div class="sech"><h2 style="font-size:16px">Nhật ký sửa, xoá, huỷ <small>${dlog.length} ngày này · ${unseen.length} chưa xem</small></h2><div class="seg2"><button data-kl="day" class="${UI.kl !== 'all' ? 'on' : ''}">Ngày này</button><button data-kl="all" class="${UI.kl === 'all' ? 'on' : ''}">Tất cả chưa xem</button></div></div>
    ${(UI.kl === 'all' ? unseen.slice().reverse() : dlog).slice(0, 60).map(kiotLogRow).join('') || '<div class="empty">Không có hoá đơn nào bị sửa, xoá hay huỷ.</div>'}
    <div class="g2" style="gap:18px;margin-top:14px"><div><div class="sech"><h2 style="font-size:16px">Hoá đơn <small>${inv.length}</small></h2><div class="seg2"><button data-kf="" class="${UI.kf !== 'dead' ? 'on' : ''}">Tất cả</button><button data-kf="dead" class="${UI.kf === 'dead' ? 'on' : ''}">Huỷ, xoá</button></div></div>
      ${inv.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Giờ</th><th class="l">Hoá đơn · món</th><th>Khách trả</th><th>TM</th><th>CK</th></tr></thead><tbody>${inv.slice(0, 200).map((o) => `<tr class="${kDead(o['Trạng thái']) ? 'muted' : ''}"><td class="l">${esc(o['Giờ bán'])}</td>
        <td class="l"><b style="font-weight:600">${esc(o['Mã hoá đơn'])}</b>${o['Bàn / phòng'] ? ' · ' + esc(o['Bàn / phòng']) : ''}${kDead(o['Trạng thái']) ? ` <span class="tag r">${esc(o['Trạng thái'])}</span>` : ''}<small>${esc(short(o['Món'], 120))}${o['Thu ngân'] ? ' · ' + esc(o['Thu ngân']) : ''}${num(o['Giảm giá']) ? ' · giảm ' + vnd(num(o['Giảm giá'])) : ''}</small></td>
        <td class="money">${vnd(num(o['Khách cần trả']))}</td><td class="money">${vnd(num(o['Tiền mặt']))}</td><td class="money">${vnd(num(o['Chuyển khoản']) + num(o['Thẻ / khác']))}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có hoá đơn ngày này. Nhập file Excel KiotViet để xem.</div>'}</div>
      <div><div class="sech"><h2 style="font-size:16px">Món bán trong ngày <small>${top.length}</small></h2></div>
      ${top.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Món</th><th>Số lượng</th></tr></thead><tbody>${top.slice(0, 60).map(([n, q]) => `<tr><td class="l">${esc(n)}</td><td>${q.toLocaleString('vi-VN')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có món.</div>'}</div></div>
    <div class="sech" style="margin-top:16px"><h2 style="font-size:16px">Các ngày gần đây</h2></div>
    ${list.length ? `<div class="tw"><table class="ft"><thead><tr><th class="l">Ngày</th><th>Hoá đơn</th><th>Doanh thu</th><th>Tiền mặt</th><th>CK, thẻ</th><th>Quầy đếm</th><th>Lệch két</th></tr></thead><tbody>${list.slice(0, 31).map((x) => { const l = x.count !== null && x.count !== undefined ? x.count - (x.start || 0) - x.tm : null; return `<tr class="click" data-kd="${x.d}"><td class="l">${dmy(new Date(x.d + 'T00:00'))}</td><td>${x.n}${x.dead ? ` <span class="red sm">(${x.dead} huỷ)</span>` : ''}</td><td class="money">${vnd(x.rev)}</td><td class="money">${vnd(x.tm)}</td><td class="money">${vnd(x.ck)}</td><td class="money">${l === null ? '<span class="muted">chưa đếm</span>' : vnd(x.count)}</td><td class="money ${l ? 'neg' : 'pos'}">${l === null ? '' : vndS(l)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Chưa có dữ liệu quầy.</div>'}
    <p class="muted sm" style="margin:12px 0 0">Hoá đơn quầy lưu trên web ngay khi bán. Khi quầy chốt ngày: hoá đơn gửi Financial OS · Kiot_HoaDon, tiền đếm vào 13_ChotNgay (dòng KIOT-ngày), và doanh thu vào Nhập nhanh thành MỘT dòng tổng tiền mặt + MỘT dòng tổng chuyển khoản (mã NN-ngày-99…1 / …2) chờ Tài chính đối soát; chị mở lại chốt rồi chốt lại thì chỉ ghi thêm phần chênh, không ghi trùng.</p></div>`;
}
function kiotCountForm(day) {
  const s = kiotDays()[day] || { tm: 0 };
  modal('Quầy đếm tiền cuối ngày', `<div class="note">Ngày <b>${dmy(new Date(day + 'T00:00'))}</b> · tiền mặt theo KiotViet <b>${vnd(s.tm)}</b></div>
    <label>Tiền mặt đầu ngày (tiền lẻ để sẵn trong két)<input name="start" inputmode="numeric" value="${s.start ? s.start : ''}"></label>
    <label>Tổng tiền mặt đếm được trong két cuối ngày<input name="amount" inputmode="numeric" required></label>
    <label>Ghi chú (nếu lệch)<input name="note"></label>
    <p class="muted sm" style="margin:0">Lưu trên web ngay, Financial OS · 13_ChotNgay nhận ở đợt gửi tới. Lệch = đếm − đầu ngày − tiền mặt Kiot.</p>`, async (el) => {
    if (!fv(el, 'amount')) throw new Error('Ghi số tiền đếm được');
    await api('kiotCount', { day, amount: fv(el, 'amount'), start: fv(el, 'start'), note: fv(el, 'note') }); toast('Đã lưu tiền đếm'); await load(false, false);
  }, 'Lưu');
}
async function kiotSeen(v, btn) {
  const [row, code] = v.split('|'); btn.disabled = true;
  if (row.startsWith('pos:')) { try { const j = await api('posSeen', { no: code }); RAW.pos.seen = Object.assign({}, RAW.pos.seen, { [code]: j.seen }); KVR = null; toast('Đã đánh dấu đã xem'); render(); } catch (err) { btn.disabled = false; throw err; } return; }
  try { await api('kiotSeen', { row, code }); toast('Đã đánh dấu đã xem'); await load(false, false); } catch (err) { btn.disabled = false; throw err; }
}
async function kiotSyncNow(btn) {
  btn.disabled = true; btn.textContent = 'Đang lấy…';
  try { const j = await api('kiotSync', {}); await load(false, false); toast(`Đã lấy ${j.result.invoices} hoá đơn, ${j.result.changes} thay đổi`); } catch (err) { btn.disabled = false; btn.textContent = 'Lấy ngay từ KiotViet'; throw err; }
}
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'kfile' || !e.target.files[0]) return;
  const f = e.target.files[0], fd = new FormData(); fd.append('file', f);
  toast('Đang đọc file ' + f.name + '…');
  try {
    const r = await fetch(API + '?a=kiotFile', { method: 'POST', headers: { 'X-CSRF': CSRF }, body: fd, credentials: 'same-origin' });
    const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lời lạ (mã ' + r.status + ')' }));
    if (!j.ok) throw new Error(j.error || 'Lỗi');
    const x = j.result;
    if (x.file && x.file.days && x.file.days.length) UI.kd = x.file.days[x.file.days.length - 1];
    await load(false, false);
    toast(`Đã nhập ${x.invoices} hoá đơn (${x.added} mới)${x.changes ? ` · ${x.changes} thay đổi ghi nhật ký` : ' · không có sửa, xoá'}${x.file && !x.file.items ? ' · file không có món, nên xuất "File chi tiết"' : ''}`, !!x.changes);
  } catch (err) { toast(err.message, 1); }
  e.target.value = '';
});

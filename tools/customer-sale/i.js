
/* ---------- Vòng 3 ---------- */
function bkEdit(bid) {
  const b = S.data.bookings.find((x) => x.id === bid), c = cust(b.cid);
  modal('Sửa thông tin ' + (b.ws === 'le' ? 'đơn' : 'đoàn') + ' · ' + c.name, `<p class="sm muted">${esc(b.id)}${b.quote ? ' · theo báo giá ' + esc(b.quote) : ''}</p><div class="fg">
    <label>Ngày<input type="date" id="be-d" value="${esc(b.date)}"></label><label>Khung giờ<input id="be-s" value="${esc(b.slot)}"></label><label>Chương trình, gói<input id="be-p" value="${esc(b.prog)}"></label>
    <label>${b.ws === 'le' ? 'Trẻ em' : 'Số bé, số khách tính giá'}<input type="number" min="0" id="be-k" value="${b.kids}"></label><label>Người lớn đi kèm<input type="number" min="0" id="be-a" value="${b.adults}"></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Yêu cầu riêng (dị ứng, xe, món)<input id="be-x" value="${esc(b.special || '')}"></label>
    ${b.ws === 'doan' && b.quote ? '<p class="flag a sm" style="margin-top:10px">Đổi ngày hoặc số khách là đổi giá. Máy tạo việc "Lập báo giá bản mới" và việc báo Điều hành.</p>' : ''}`,
    `<button class="btn ghost" data-close="1">Huỷ</button><button class="btn sun" data-dobked="${esc(bid)}">Lưu</button>`);
}
function doBkEdit(bid) {
  const b = S.data.bookings.find((x) => x.id === bid), v = (id) => $('#' + id).value, ch = [];
  if (v('be-d') !== b.date) ch.push('ngày ' + dd(b.date) + '→' + dd(v('be-d'))); if (+v('be-k') !== b.kids) ch.push('số khách ' + b.kids + '→' + v('be-k'));
  Object.assign(b, { date: v('be-d'), slot: v('be-s'), prog: v('be-p'), kids: +v('be-k'), adults: +v('be-a'), special: v('be-x') });
  tl(b.cid, 'Sửa booking ' + b.id + (ch.length ? ': ' + ch.join(', ') : ''));
  if (ch.length && b.ws === 'doan') { addTask('change:' + b.id, b.cid, `Báo Điều hành thay đổi ${b.id}: ${ch.join(', ')}`, 0, 'Sửa booking', 'Sale'); if (b.quote) addTask('requote:' + b.id, b.cid, `Lập báo giá bản mới theo thay đổi (${ch.join(', ')})`, 0, 'Sửa booking', 'Sale'); }
  save(); closeLayer(); render(true); if ($('.drawer')) c360(b.cid); toast(ch.length && b.ws === 'doan' ? 'Đã lưu, tạo việc báo Điều hành' : 'Đã lưu');
}
function openQuote(id, v, edit) {
  const r = S.data.quotes.filter((x) => x.id === id && (!v || x.v === +v)).sort((a, b) => b.v - a.v)[0]; if (!r) return;
  S.q = r.snap ? clone(r.snap) : Object.assign(newQuote(r.cid), { id: r.id, v: r.v, state: r.state, locked: r.locked, date: D(10), age: 'Khối lá', extra: r.light === 'y' ? 10 : 0 }, r.seed || {});
  S.q.v = r.v; S.q.locked = r.locked; S.q.state = r.state;
  if (edit && S.q.locked) { const nv = Math.max(...S.data.quotes.filter((x) => x.id === id).map((x) => x.v)) + 1; S.q = Object.assign(clone(S.q), { v: nv, state: 'Nháp', locked: false, checked: null }); toast('Đã chép sang bản v' + nv + ' để sửa, bản cũ giữ nguyên'); }
  S.view = 'baogia'; history.replaceState(null, '', '#baogia'); closeLayer(); render(); window.scrollTo(0, 0);
}
function dpAssign() {
  const ids = [...document.querySelectorAll('.dpck')].filter((x) => x.checked).map((x) => x.value); if (!ids.length) return toast('Tick chọn trường trước');
  const who = $('#dp-who').value, mon = S.dpF.month || iso(T0).slice(0, 7), key = 'assign:' + who + ':' + mon;
  const picked = S.data.pool.filter((p) => ids.includes(p.id));
  picked.forEach((p) => { const id = 'SCH-' + p.id.slice(3); S.data.customers.push({ id, ws: 'doan', name: p.name, kind: p.kind, contact: '', phone: '', addr: p.area, km: p.km, need: '', budget: '', owner: who, stage: 'Chưa liên hệ', last: '', next: 'Gọi làm quen', nextDate: D(3), kids: p.kids, back: false, links: [], req: '', tl: [{ d: iso(T0), who: 'Chị', t: 'Giao cho ' + who + ' tháng ' + mon.slice(5) + '/' + mon.slice(0, 4) }] }); });
  S.data.pool = S.data.pool.filter((p) => !ids.includes(p.id));
  const ex = S.data.tasks.find((t) => t.key === key && !t.done), items = picked.map((p) => ({ name: 'Gọi ' + p.name + ' (' + p.area + ')', done: false }));
  if (ex) { ex.check.push(...items); ex.group = ex.check.length + ' trường chị giao'; }
  else { const t = addTask(key, '', `Gọi trường được giao tháng ${mon.slice(5)}/${mon.slice(0, 4)}`, 7, 'Chị điều phối', 'Sale', items); t.who = who; t.ws = 'doan'; t.group = picked.length + ' trường chị giao'; }
  save(); render(); toast(`Đã giao ${picked.length} trường cho ${who}, gộp vào 1 việc trong Task OS`);
}
function leBook() {
  const v = (id) => $('#' + id).value.trim(); let cid = v('le-c');
  if (!cid) { if (v('le-n').length < 2) return toast('Ghi tên khách giúp em'); const dup = dupOf(v('le-n'), v('le-p')).filter((c) => c.ws === 'le');
    if (dup.length && !S._force) { S._force = 1; return toast('Có thể trùng: ' + dup.map((c) => c.name + ' ' + c.phone).join(', ') + '. Chọn ở Khách cũ, hoặc bấm Giữ chỗ lần nữa nếu chắc là khách mới'); }
    cid = 'KL-N' + (S.data.customers.length + 1); S.data.customers.push({ id: cid, ws: 'le', name: v('le-n'), kind: 'Gia đình', contact: v('le-n'), phone: v('le-p'), addr: '', need: v('le-g'), budget: '', owner: 'CS Linh', stage: 'Khách hỏi thông tin', last: iso(T0), next: '', nextDate: '', kids: +v('le-k'), back: false, channel: v('le-ch'), links: [], req: v('le-x'), tl: [{ d: iso(T0), who: me(), t: 'Tạo hồ sơ qua ' + v('le-ch') }] }); }
  S._force = 0; const c = cust(cid), dep = v('le-dep'), bid = 'VCN-' + iso(T0).replace(/-/g, '').slice(2) + '-' + String(S.data.bookings.length + 1).padStart(2, '0');
  S.data.bookings.push({ id: bid, cid, ws: 'le', date: v('le-d'), slot: v('le-s'), prog: v('le-g'), kids: +v('le-k'), adults: +v('le-a'), st: dep === 'Đã cọc' ? 'xn' : 'giu', dep, holdTo: dep === 'Đã cọc' ? '' : D(+R('hold')), special: v('le-x'), src: v('le-ch') + (v('le-ch') === 'Website' ? '' : ' · nhập tay') });
  c.stage = dep === 'Đã cọc' ? 'Đã đặt, đã cọc' : 'Đã đặt, chờ cọc'; tl(cid, 'Giữ chỗ ' + bid + ' ngày ' + dd(v('le-d')));
  if (dep !== 'Đã cọc') { const a = auto('Giữ chỗ chưa cọc'); addTask('dep:' + bid, cid, a.task, a.due, 'Giữ chỗ chưa cọc'); }
  save(); render(); c360(cid); toast('Đã giữ chỗ ' + bid + ', hiện trên Lịch khách');
}
function setSeg(g) { S.seg = g; S.ws = g === 'le' ? 'le' : 'doan'; S.stage = ''; S.kind = ''; S.tile = ''; S.lateOnly = false; if (g) S.bkType = g; }

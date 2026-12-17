/* ---------- Bổ sung vòng 2 ---------- */
const ymd = () => iso(T0).replace(/-/g, '');
function nextCode(prefix, date) { const d = (date || iso(T0)).replace(/-/g, ''); const all = [...S.data.customers.flatMap((c) => c.links.map((l) => l.code)), ...S.data.bookings.map((b) => b.id)].filter((x) => x && x.startsWith(prefix + '-' + d));
  return `${prefix}-${d}-${String(all.length + 1).padStart(2, '0')}`; }
function addLink(cid, type, name, code) { const c = cust(cid); c.links.push({ type, name, code: code || '', url: '#', at: iso(T0), st: 'Đang dùng' }); }
function setStage(cid, st) {
  const c = cust(cid), s = stages().find((x) => x.name === st) || {}; if (!c || c.stage === st) return;
  tl(cid, `Đổi tình trạng: ${c.stage} → ${st}`); c.stage = st;
  if (/Không tiếp tục/.test(st)) { S.data.tasks.filter((t) => t.cid === cid && !t.done && t.dept === 'Sale').forEach((t) => (t.done = true)); toast('Đã đóng các việc Sale của khách này'); }
  else if (/CHECKLIST/.test(s.next || '')) { save(); runWf(cid, st, true); return closeForm(cid); }
  else if (s.next) { const t = addTask('stage:' + cid, cid, s.next, +s.due || 0, 'Đổi tình trạng: ' + st, 'Sale'); c.next = s.next; c.nextDate = t.due; toast(`Đã tạo việc "${s.next}" cho ${c.owner}`); }
  runWf(cid, st);
  save(); render(true); if ($('.drawer')) c360(cid);
}
function closeForm(cid) {
  const c = cust(cid), q = S.data.quotes.filter((x) => x.cid === cid).sort((a, b) => b.v - a.v)[0];
  modal('Trường đã chốt · ' + c.name, `<p class="sm">Máy tạo <b>một</b> việc "Chốt đoàn" trong Task OS (Bộ phận Sale, người làm ${esc(c.owner)}) kèm checklist bên dưới. Mỗi bước làm xong thì tick.</p>
    <div class="fg"><label>Báo giá đã chốt<select id="cl-q">${S.data.quotes.filter((x) => x.cid === cid).map((x) => `<option>${esc(x.id)} v${x.v} · ${vnd(x.total)}</option>`).join('') || '<option>Chưa có báo giá</option>'}</select></label><label>Ngày tổ chức<input type="date" id="cl-d" value="${esc(q?.snap?.date || D(14))}"></label></div>
    <ol class="sm">${closeSteps().map((x) => `<li>${esc(x.name)}</li>`).join('')}</ol>${!q ? '<p class="flag a sm">Khách chưa có báo giá. Nên lập báo giá trước khi chốt.</p>' : ''}`,
    `<button class="btn ghost" data-close="1">Để sau</button><button class="btn sun" data-doclose="${esc(cid)}">Tạo checklist chốt đoàn</button>`);
}
function doClose(cid) {
  const c = cust(cid), d = $('#cl-d').value;
  c.stage = stages().find((s) => /CHECKLIST/.test(s.next || ''))?.name || c.stage;
  addTask('close:' + cid, cid, `Chốt đoàn ${c.name} · ${dd(d)}`, 0, 'Trường đã chốt', 'Sale', closeSteps().map((x) => ({ name: x.name, done: false })));
  tl(cid, 'Trường đã chốt ' + $('#cl-q').value + ', ngày ' + dd(d)); save(); closeLayer(); c360(cid); render(true); toast('Đã tạo việc Chốt đoàn có checklist');
}
function tickByName(cid, re) { const t = S.data.tasks.find((x) => x.key === 'close:' + cid && !x.done); if (t) t.check.forEach((x) => { if (re.test(x.name)) x.done = true; }); }
function addTaskModal(cid) {
  const cs = S.data.customers.filter((c) => inSeg(c) || c.id === cid);
  modal('Thêm việc', `<div class="fg"><label>Mã khách<select id="at-c">${cs.map((c) => `<option value="${esc(c.id)}" ${c.id === cid ? 'selected' : ''}>${esc(c.id)} · ${esc(c.name)}</option>`).join('')}</select></label>
    <label>Hạn<input type="date" id="at-d" value="${D(1)}"></label><label>Bộ phận<select id="at-dp"><option>Sale</option><option>Tài chính</option><option>Điều hành</option></select></label><label>Người làm<select id="at-w">${[...S.cfg.salesTeam.map((m) => m.name), 'CS Linh', 'Chị (Tài chính)', 'Điều hành'].map((x) => `<option>${esc(x)}</option>`).join('')}</select></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Việc cần làm<input id="at-t" autofocus placeholder="Ví dụ: gửi lịch hoạt động cho cô Lan"></label><p class="sm muted">Ghi vào Task OS · Bảng việc với Bộ phận đã chọn, có Mã khách và link hồ sơ.</p>`,
    `<button class="btn sun" data-doaddtask="1">Thêm</button>`);
}
function doAddTask() { const cid = $('#at-c').value, txt = $('#at-t').value.trim(); if (!txt) return toast('Ghi việc cần làm giúp em');
  const t = addTask('manual:' + uid('M'), cid, txt, diff($('#at-d').value), 'Thêm tay', $('#at-dp').value); t.who = $('#at-w').value; save(); closeLayer(); render(true); if ($('.drawer') || true) c360(cid); toast('Đã thêm việc vào Task OS'); }
function linkModal(cid) { modal('Thêm link vào tủ hồ sơ', `<div class="fg"><label>Loại<select id="ln-t">${['Báo giá', 'Hợp đồng', 'Phiếu cọc', 'Chương trình', 'Ảnh, video', 'Chứng từ chuyển khoản', 'Khác'].map((x) => `<option>${x}</option>`).join('')}</select></label><label>Tên<input id="ln-n" autofocus></label></div><label class="sm muted" style="display:block;margin-top:8px">Link (Drive, Docs…)<input id="ln-u" placeholder="https://drive.google.com/…"></label>`, `<button class="btn sun" data-dolink="${esc(cid)}">Lưu</button>`); }
function editCust(cid) { const c = cust(cid);
  const f = [['name', 'Tên'], ['contact', 'Đầu mối'], ['phone', 'Điện thoại'], ['addr', 'Địa chỉ'], ['need', 'Nhu cầu'], ['budget', 'Ngân sách'], ['req', 'Yêu cầu riêng'], ['lang', 'Ngôn ngữ (khách nước ngoài)'], ['diet', 'Ăn uống đặc biệt']];
  modal('Sửa thông tin · ' + c.name, `<div class="fg">${S.ws === 'doan' ? `<label>Loại khách<select id="ec-kind">${S.cfg.custTypes.map((t) => `<option ${t.name === c.kind ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>` : ''}${f.map(([k, l]) => `<label>${l}<input id="ec-${k}" value="${esc(c[k] || '')}"></label>`).join('')}</div><p class="sm muted">Sửa ở đây là sửa hồ sơ gốc trong Sales OS. Báo giá, hợp đồng tạo sau sẽ lấy thông tin mới.</p>`, `<button class="btn sun" data-doeditc="${esc(cid)}">Lưu</button>`); }
function doEditCust(cid) { const c = cust(cid); ['name', 'contact', 'phone', 'addr', 'need', 'budget', 'req', 'lang', 'diet'].forEach((k) => (c[k] = $('#ec-' + k).value)); if ($('#ec-kind')) c.kind = $('#ec-kind').value; tl(cid, 'Sửa thông tin khách');
  if (S.q && S.q.cid === cid && !S.q.locked) { S.q.tpl = tplOf(c); S.q.lang = c.lang; S.q.diet = c.diet; }
  save(); closeLayer(); render(true); toast('Đã lưu hồ sơ khách'); }
function depositForm(cid) {
  const c = cust(cid), b = S.data.bookings.find((x) => x.cid === cid && /giu|yc/.test(x.st)), q = S.data.quotes.filter((x) => x.cid === cid).sort((a, z) => z.v - a.v)[0];
  const tot = q ? q.total : 0;
  modal('Phiếu đặt cọc · ' + c.name, `<dl class="kv"><dt>Đơn vị</dt><dd>${esc(c.name)} · ${esc(c.contact)} · ${esc(c.phone)}</dd><dt>Báo giá</dt><dd>${q ? esc(q.id + ' v' + q.v) + ' · ' + vnd(tot) : '<span style="color:var(--red)">Chưa có báo giá</span>'}</dd><dt>Booking</dt><dd>${b ? esc(b.id + ' · ' + dd(b.date) + ' · ' + b.kids + ' khách') : '<span style="color:var(--red)">Chưa giữ chỗ</span>'}</dd></dl>
    <div class="fg" style="margin-top:10px"><label>Số tiền cọc (đ)<input type="number" id="dp-a" value="${Math.round(tot * R('deposit') / 100)}"></label><label>Tỷ lệ<input readonly value="${R('deposit')}% của tổng, sửa số tiền nếu khác"></label><label>Hạn cọc<input type="date" id="dp-d" value="${esc(b?.holdTo || D(3))}"></label><label>Hình thức<select id="dp-h"><option>Chuyển khoản</option><option>Tiền mặt</option></select></label></div>
    <p class="sm muted">Lưu sẽ tạo mã phiếu theo ngày (PC-${ymd()}-NN) và file phiếu cọc từ mẫu HỒ SƠ IN, link vào tủ hồ sơ.</p>`, `<button class="btn sun" data-dodep="${esc(cid)}" ${b ? '' : 'disabled'}>Tạo phiếu cọc</button>`);
}
function doDeposit(cid) {
  const b = S.data.bookings.find((x) => x.cid === cid && /giu|yc/.test(x.st)), a = +$('#dp-a').value, code = nextCode('PC');
  b.dep = `Chờ cọc ${vnd(a)}`; b.depAmt = a; b.depCode = code; b.holdTo = $('#dp-d').value;
  addLink(cid, 'Phiếu cọc', `Phiếu đặt cọc ${vnd(a)} · hạn ${dd(b.holdTo)}`, code); tickByName(cid, /phiếu đặt cọc/i);
  tl(cid, `Gửi phiếu cọc ${code}: ${vnd(a)}, hạn ${dd(b.holdTo)}`); save(); closeLayer(); c360(cid); render(true); toast('Đã tạo ' + code);
}
function gotDeposit(bid) {
  const b = S.data.bookings.find((x) => x.id === bid);
  addTask('fin:' + (b.depCode || bid), b.cid, `Đối soát cọc ${b.depCode || ''} ${vnd(b.depAmt || 0)} · ${cust(b.cid).name}, ghi Financial OS`, 1, 'Sale báo đã nhận cọc', 'Tài chính');
  b.dep = `Sale báo đã nhận ${vnd(b.depAmt || 0)}, chờ Tài chính`; tl(b.cid, 'Sale báo trường đã chuyển cọc, chuyển Tài chính đối soát');
  save(); c360(b.cid); render(true); toast('Đã tạo việc cho Tài chính, ghi 1 dòng Nhập nhanh "Chờ đối soát"');
}
function finOk(tid) {
  const t = S.data.tasks.find((x) => x.id === tid); t.done = true;
  const b = S.data.bookings.find((x) => x.cid === t.cid && /giu|yc/.test(x.st)); if (b) { b.st = 'xn'; b.dep = 'Đã cọc ' + vnd(b.depAmt || 0); b.holdTo = ''; }
  S.data.tasks.filter((x) => x.cid === t.cid && /^dep:/.test(x.key) && !x.done).forEach((x) => (x.done = true)); tickByName(t.cid, /nhắc cọc/i);
  tl(t.cid, 'Tài chính xác nhận đã nhận cọc, booking Đã xác nhận'); save(); render(true); if ($('.drawer')) c360(t.cid); toast('Booking đã xác nhận');
}
const IDEAS = [
  ['Một đoàn chốt = một việc có checklist', 'Khi trường chốt, Task OS chỉ thêm 1 việc "Chốt đoàn" có 4 bước tick, ghi ở cột Ghi chú. Tick đủ 4 bước thì việc tự xong. Đúng ý chị là ghi gọn, khỏi rối Bảng việc.'],
  ['Mỗi khách một tủ hồ sơ', 'Mỗi khách một thư mục Drive đặt tên theo Customer ID. Báo giá, hợp đồng, phiếu cọc tạo ra tự vào đó. Sales OS thêm tab "Hồ sơ & link" (Customer ID, loại, mã, link, ngày) để web đọc.'],
  ['Mã theo ngày, sửa thì lên phiên bản', 'Báo giá BG-ngày lập-số, sửa sau khi gửi thành v2, v3, bản cũ giữ nguyên. Giữ chỗ BK-ngày tổ chức-số (giống mã đang có). Hợp đồng HD-, phiếu cọc PC- theo ngày lập. Nếu sửa báo giá sau khi đã giữ chỗ, máy cập nhật booking và tạo việc báo Điều hành.'],
  ['Cọc đi qua Tài chính', 'Sale chỉ báo "trường đã chuyển cọc" kèm ảnh chuyển khoản. Máy ghi 1 dòng Nhập nhanh (Chờ đối soát) và tạo việc cho Tài chính. Tài chính khớp sao kê xong bấm xác nhận thì booking mới thành Đã xác nhận.'],
  ['Đoàn người lớn và khách nước ngoài cần bảng giá riêng', 'Hiện file báo giá chỉ có giá theo bé. Đề nghị Phòng Sản phẩm làm "Bảng giá đoàn người lớn" trong Product OS (theo người, có bậc số khách, menu người lớn, phí phiên dịch). Trước khi có, mọi báo giá đoàn người lớn đi Vàng để chị duyệt.'],
  ['Đổi tình trạng là có việc tiếp', 'Sale bấm đổi tình trạng, máy tạo đúng một việc tiếp (thay việc cũ của bước trước), người làm là người phụ trách, bộ phận Sale. Bảng việc tự tạo chị sửa ở "Sửa tình trạng".'],
  ['Chuyển giữ chỗ có cửa chặn', 'Chỉ chuyển giữ chỗ khi: đã kiểm tra, không còn Đỏ, Vàng đã được chị duyệt, giá sau giảm trên giá sàn, có ngày, báo giá đã gửi trường. Thiếu một điều là nút khoá và ghi lý do.'],
];

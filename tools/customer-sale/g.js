/* ---------- Thao tác trong hồ sơ ---------- */
function actForm(k, cid) {
  const c = cust(cid);
  const ret = `<button class="btn ghost" data-c="${esc(cid)}">‹ Về hồ sơ</button>`;
  if (k === 'quote') { S.q = newQuote(cid); S.view = 'baogia'; history.replaceState(null, '', '#baogia'); closeLayer(); render(); window.scrollTo(0, 0); return; }
  if (k === 'close') return closeForm(cid);
  if (k === 'deposit') return depositForm(cid);
  if (k === 'contact') return modal('Ghi nhận liên hệ · ' + c.name, `<div class="fg"><label>Kênh<select id="f-ch">${S.cfg.channels.map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label></div><label class="sm muted" style="display:block;margin-top:8px">Nội dung, kết quả<textarea id="f-txt" autofocus></textarea></label>`, ret + `<button class="btn sun" data-do="contact" data-cid="${esc(cid)}">Lưu</button>`);
  if (k === 'stage') return modal('Cập nhật tình trạng · ' + c.name, `<div class="fg"><label>Tình trạng mới<select id="f-st">${stages().map((s) => `<option ${s.name === c.stage ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label></div><label class="sm muted" style="display:block;margin-top:8px">Ghi chú<textarea id="f-txt"></textarea></label><p class="sm muted">Ghi về Sales Pipeline · Giai đoạn theo bảng ghép.</p>`, ret + `<button class="btn sun" data-do="stage" data-cid="${esc(cid)}">Lưu</button>`);
  if (k === 'meet' || k === 'follow') return modal((k === 'meet' ? 'Đặt lịch hẹn · ' : 'Hẹn chăm sóc lại · ') + c.name, `<div class="fg"><label>Ngày<input type="date" id="f-d" value="${D(k === 'meet' ? 2 : 7)}"></label></div><label class="sm muted" style="display:block;margin-top:8px">${k === 'meet' ? 'Gặp ở đâu, nội dung' : 'Việc cần làm'}<textarea id="f-txt"></textarea></label><p class="sm muted">Máy tạo việc trong Task OS cho ${esc(c.owner)}, hiện ở trang Hôm nay.</p>`, ret + `<button class="btn sun" data-do="${k}" data-cid="${esc(cid)}">Lưu</button>`);
  if (k === 'booking') { const fq = S.q && S.q.cid === cid ? S.q : (S.data.quotes.filter((x) => x.cid === cid).sort((a, b) => b.v - a.v)[0] || {}).snap;
    if (S.ws === 'doan' && !fq) return modal('Giữ chỗ · ' + c.name, `<p>Đoàn trường cần có báo giá đã kiểm tra trước khi giữ chỗ, để chắc giá vốn và biên lời. Chị lập báo giá trước nha.</p>`, ret + `<button class="btn sun" data-act="quote" data-cid="${esc(cid)}">Lập báo giá</button>`);
    if (S.ws === 'doan' && S.q?.cid === cid && holdGate(S.q, calc(S.q)).length) return modal('Chưa giữ chỗ được', `<ul>${holdGate(S.q, calc(S.q)).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, ret);
    return modal('Giữ chỗ · ' + c.name, `${fq ? `<p class="sm">Lấy từ báo giá ${esc(fq.id)} v${fq.v}, không nhập lại.</p>` : ''}<div class="fg"><label>Ngày<input type="date" id="f-d" value="${esc(fq?.date || D(10))}"></label><label>Chương trình<input id="f-p" value="${esc(fq ? calc(fq).name : c.need || '')}"></label><label>${S.ws === 'doan' && (fq?.tpl || 'Trường') === 'Trường' ? 'Số bé' : 'Số khách chính'}<input type="number" id="f-k" value="${fq ? fq.kids : c.kids || 0}"></label><label>Người lớn đi kèm<input type="number" id="f-a" value="${fq ? (+fq.teachers || 0) + (+fq.parents || 0) : 2}"></label></div><input type="hidden" id="f-q" value="${esc(fq?.id || '')}">
      <label class="sm muted" style="display:block;margin-top:8px"><input type="checkbox" id="f-ok" style="width:auto"> ${S.ws === 'doan' ? 'Trường' : 'Khách'} đã đồng ý ngày và số người</label>
      <p class="sm">Booking vào <b>Giữ chỗ tạm</b>, giữ tối đa ${R('hold')} ngày. Chỉ thành Đã xác nhận khi Tài chính đối soát cọc.</p>`, ret + `<button class="btn sun" data-do="booking" data-cid="${esc(cid)}">Giữ chỗ</button>`); }
  if (k === 'contract') { const b = S.data.bookings.find((x) => x.cid === cid && x.st !== 'huy');
    const hv = c.links.filter((l) => l.type === 'Hợp đồng' && l.st !== 'Đã thay').length;
    return modal((hv ? 'Sửa hợp đồng (tạo bản mới) · ' : 'Hồ sơ hợp đồng · ') + c.name, `<p class="sm muted">Lấy sẵn từ hồ sơ khách và booking, không nhập lại. Chỉ điền phần còn thiếu.</p><dl class="kv"><dt>Đơn vị</dt><dd>${esc(c.name)}</dd><dt>Đầu mối</dt><dd>${esc(c.contact)}</dd><dt>Điện thoại</dt><dd>${esc(c.phone)}</dd><dt>Địa chỉ</dt><dd>${esc(c.addr)}</dd><dt>Booking</dt><dd>${b ? esc(b.id + ' · ' + dd(b.date) + ' · ' + b.prog + ' · ' + b.kids + ' bé') : '<span style="color:var(--red)">Chưa có booking</span>'}</dd></dl>
      <div class="fg" style="margin-top:10px"><label>Tên pháp lý đứng hợp đồng<input id="f-legal"></label><label>Mã số thuế<input id="f-tax"></label><label>Người ký, chức vụ<input id="f-sign"></label></div><p class="sm muted">Lưu nháp tạo một file Google Doc từ mẫu hợp đồng (mã HD-${ymd()}-NN), link vào tủ hồ sơ của khách. Bản thật ghi thêm vào Orders & Contracts.</p>`, ret + `<button class="btn sun" data-do="contract" data-cid="${esc(cid)}">Lưu hồ sơ nháp</button>`); }
  if (k === 'boss') return modal('Chuyển cho quản lý · ' + c.name, `<label class="sm muted">Cần chị quyết việc gì<textarea id="f-txt" autofocus></textarea></label>`, ret + `<button class="btn sun" data-do="boss" data-cid="${esc(cid)}">Gửi</button>`);
  return modal(S.cfg.actions.find((a) => a.k === k)?.name || 'Thao tác', `<p class="sm muted">Nút này chị mới thêm. Bản thử ghi lại vào lịch sử tư vấn; bản thật em làm theo ghi chú của chị.</p><textarea id="f-txt"></textarea>`, ret + `<button class="btn sun" data-do="generic" data-k="${esc(k)}" data-cid="${esc(cid)}">Lưu</button>`);
}
function doAct(k, cid, el) {
  const c = cust(cid), v = (id) => $('#' + id)?.value || '';
  if (k === 'contact') { tl(cid, `[${v('f-ch')}] ${v('f-txt') || 'Đã liên hệ'}`); if (/Chưa liên hệ/.test(c.stage || '')) setStage(cid, 'Đang tư vấn'); toast('Đã ghi nhận liên hệ' + (c.stage === 'Đang tư vấn' ? ' · tình trạng: Đang tư vấn' : '')); }
  if (k === 'stage') { const st = v('f-st'); tl(cid, `Đổi tình trạng: ${c.stage} → ${st}${v('f-txt') ? ' · ' + v('f-txt') : ''}`); c.stage = st;
    if (/Đồng ý/.test(st)) { const a = auto('Booking cần xác nhận'); addTask('confirm:' + cid, cid, a.task, a.due, 'Booking cần xác nhận'); } toast('Đã cập nhật tình trạng'); }
  if (k === 'meet') { const d = v('f-d'); addTask('meet:' + cid + ':' + d, cid, 'Gặp khách: ' + (v('f-txt') || c.contact), diff(d), 'Có lịch hẹn với khách'); tl(cid, 'Hẹn gặp ' + dd(d) + ' ' + v('f-txt')); c.next = 'Gặp khách'; c.nextDate = d; toast('Đã đặt lịch hẹn, việc hiện ở Hôm nay'); }
  if (k === 'follow') { const d = v('f-d'); addTask('follow:' + cid, cid, v('f-txt') || 'Follow-up theo hẹn', diff(d), 'Đến hạn follow-up'); c.next = v('f-txt') || 'Follow-up'; c.nextDate = d; tl(cid, 'Hẹn chăm sóc lại ' + dd(d)); toast('Đã hẹn chăm sóc lại'); }
  if (k === 'booking') { if (!$('#f-ok').checked) return toast('Tick ô khách đã đồng ý ngày và số người trước khi giữ chỗ');
    const id = c.ws === 'doan' ? nextCode('BK', v('f-d')) : 'VCN-' + iso(T0).replace(/-/g, '').slice(2) + '-' + String(S.data.bookings.length + 1).padStart(2, '0');
    const req = S.data.bookings.find((x) => x.cid === cid && x.st === 'yc'); if (req) S.data.bookings.splice(S.data.bookings.indexOf(req), 1);
    S.data.bookings.push({ id, cid, ws: c.ws, quote: v('f-q'), date: v('f-d'), slot: c.ws === 'doan' ? '8:00–15:00' : 'Sáng', prog: v('f-p'), kids: +v('f-k'), adults: +v('f-a'), st: 'giu', dep: 'Chưa cọc', holdTo: D(+R('hold')), special: S.q?.cid === cid ? S.q.special : c.req || '', src: c.ws === 'le' ? (c.channel || '') + ' · nhập tay' : '' });
    const a = auto('Khách chưa đặt cọc'); addTask('dep:' + id, cid, a.task, a.due, 'Khách chưa đặt cọc'); tl(cid, 'Giữ chỗ ' + id + ' ngày ' + dd(v('f-d'))); toast('Đã giữ chỗ ' + id + ', chờ cọc'); }
  if (k === 'contract') { const old = c.links.filter((l) => l.type === 'Hợp đồng' && l.st !== 'Đã thay'); let code;
    if (old.length) { const last = old[old.length - 1], m = (last.code || '').match(/^(.*)-v(\d+)$/); code = m ? `${m[1]}-v${+m[2] + 1}` : (last.code || nextCode('HD')) + '-v2'; old.forEach((l) => (l.st = 'Đã thay')); } else code = nextCode('HD') + '-v1';
    addLink(cid, 'Hợp đồng', (old.length ? 'Hợp đồng sửa (Google Doc)' : 'Hợp đồng nháp (Google Doc)') + (v('f-legal') ? ' · ' + v('f-legal') : ''), code); tickByName(cid, /hợp đồng/i); tl(cid, 'Tạo hồ sơ hợp đồng nháp ' + code); toast('Đã tạo ' + code + ', link nằm trong tủ hồ sơ'); }
  if (k === 'boss') { S.data.approvals.push({ id: uid('AP'), cid, what: v('f-txt') || 'Cần chị xem', by: me(), at: iso(T0), st: 'Chờ duyệt' }); tl(cid, 'Chuyển quản lý: ' + v('f-txt')); toast('Đã gửi chị'); }
  if (k === 'generic') { tl(cid, (S.cfg.actions.find((a) => a.k === el.dataset.k)?.name || '') + ': ' + v('f-txt')); toast('Đã ghi'); }
  save(); c360(cid); render(true);
}
/* ---------- Hỗ trợ ---------- */
function tkModal(id) {
  const t = S.data.tickets.find((x) => x.id === id), c = cust(t.cid);
  modal(`${t.id} · ${c.name}`, `<dl class="kv"><dt>Customer ID</dt><dd>${esc(c.id)}</dd><dt>Kênh</dt><dd>${esc((t.links || [t.ch]).join(', '))}</dd><dt>Lúc liên hệ</dt><dd>${dd(t.at)}</dd><dt>Tóm tắt</dt><dd>${esc(t.sum)}</dd><dt>Đã tư vấn</dt><dd>${esc(t.told || '—')}</dd><dt>Booking ID</dt><dd>${esc(t.bk || '—')}</dd><dt>Vấn đề</dt><dd>${esc(t.reason)}</dd><dt>Ưu tiên</dt><dd>${esc(t.pri)}</dd><dt>Hạn phản hồi</dt><dd>${dd(t.due)} · ${rel(t.due)}</dd><dt>Từ AI</dt><dd>${t.ai ? 'Có' : 'Không'}</dd></dl>
    <div class="fg" style="margin-top:10px"><label>Trạng thái<select id="t-st">${S.cfg.ticketStates.map((s) => `<option ${s.name === t.st ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label>Người chịu trách nhiệm<select id="t-ow">${['Chưa giao', 'CS Linh', 'Ngọc', 'Sale B', 'Điều hành'].map((o) => `<option ${o === t.owner ? 'selected' : ''}>${o}</option>`).join('')}</select></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Hành động tiếp theo<input id="t-nx" value="${esc(t.next || '')}"></label>`,
    `<button class="btn ghost" data-c="${esc(c.id)}">Mở hồ sơ khách</button><button class="btn ghost" data-tkask="${esc(id)}">Đề xuất hoàn tiền, ưu đãi → chị duyệt</button><button class="btn sun" data-tksave="${esc(id)}">Lưu</button>`);
}
function aiSim() {
  const cs = S.data.customers.filter((c) => c.ws === S.ws);
  modal('Thử: AI chuyển giao một yêu cầu', `<p class="sm muted">Đây là việc AI sẽ gửi qua cổng ai/yeu-cau và ai/chuyen-giao.</p><div class="fg">
    <label>Khách<select id="a-c">${cs.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
    <label>Kênh<select id="a-ch">${S.cfg.channels.map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Tình huống<select id="a-r">${S.cfg.handoff.map((h) => `<option>${esc(h.name)}</option>`).join('')}</select></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Tóm tắt nhu cầu<input id="a-s" value="Khách hỏi đổi ngày đến"></label><label class="sm muted" style="display:block;margin-top:8px">AI đã tư vấn gì<input id="a-t" value="Đã báo khách nhân viên sẽ liên hệ trong hạn"></label>`,
    `<button class="btn sun" data-aigo="1">Gửi</button>`);
}
function aiGo() {
  const cid = $('#a-c').value, ch = $('#a-ch').value, r = $('#a-r').value, h = S.cfg.handoff.find((x) => x.name === r) || { pri: 'Vừa', hrs: 24 };
  const ex = S.data.tickets.find((t) => t.cid === cid && t.reason === r && openTk(t));
  if (ex) { ex.links = [...new Set([...(ex.links || [ex.ch]), ch])]; ex.sum += ' · thêm: ' + $('#a-s').value; toast(`Đã có ${ex.id} cùng vấn đề, em gắn vào mã cũ (thêm kênh ${ch})`); }
  else { const id = 'TK-' + String(15 + S.data.tickets.length).padStart(4, '0'), c = cust(cid); if (!c.owner || c.owner === 'Chưa giao') c.owner = c.ws === 'le' ? 'CS Linh' : 'Ngọc';
    S.data.tickets.push({ id, cid, ws: c.ws, ch, at: iso(T0), sum: $('#a-s').value, reason: r, pri: h.pri, owner: c.owner, due: D(h.hrs >= 24 ? Math.round(h.hrs / 24) : 0), st: 'Chờ nhân viên', ai: true, bk: S.data.bookings.find((b) => b.cid === cid)?.id || '', next: '', links: [ch], told: $('#a-t').value });
    addTask('ai:' + id, cid, 'Xử lý yêu cầu AI chuyển: ' + r, 0, 'AI chuyển giao hỗ trợ');
    toast(h.pri === 'Khẩn' ? `🚨 ${id} khẩn: đã báo ngay quản lý theo SOP` : `Đã tạo ${id}, việc hiện ở Hôm nay của ${c.owner}`); }
  save(); closeLayer(); render();
}
function newCust(ws) {
  if (ws) S.ws = ws;
  modal(S.ws === 'doan' ? 'Thêm trường, tổ chức' : 'Thêm khách, nhập booking', `<p class="sm muted">Máy kiểm trùng theo số điện thoại và tên trước khi tạo hồ sơ mới.</p><div class="fg"><label>Tên<input id="n-name" autofocus></label><label>Số điện thoại<input id="n-phone" inputmode="tel"></label><label>Kênh<select id="n-ch">${S.cfg.channels.map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label>
    ${S.ws === 'doan' ? `<label>Loại khách<select id="n-kind">${S.cfg.custTypes.map((t) => `<option>${esc(t.name)}</option>`).join('')}</select></label>` : ''}${S.ws === 'le' ? `<label>Ngày đến<input type="date" id="n-d" value="${D(3)}"></label><label>Gói<input id="n-p" value="Vé lẻ"></label><label>Người lớn<input type="number" id="n-a" value="2"></label><label>Bé<input type="number" id="n-k" value="1"></label><label>Cọc<select id="n-dep"><option>Chưa cọc</option><option>Đã cọc</option></select></label>` : `<label>Số bé dự kiến<input type="number" id="n-k" value="0"></label>`}</div><div id="n-dup"></div>`,
    `<button class="btn ghost" data-ncheck="1">Kiểm trùng</button><button class="btn sun" data-nsave2="1">Tạo</button>`);
}
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
function dupOf(name, phone) {
  const p = phone.replace(/\D/g, '');
  // Khách lấy từ Booking Calendar (BKC-…) có thể không có SĐT: coi như rỗng, không để lỗi chặn nút Tạo
  return S.data.customers.filter((c) => { const cp = String(c.phone || '').replace(/\D/g, '');
    // Đủ số thì so đủ 9 số cuối; 3 số đầu + 3 số cuối chỉ dùng cho số bị che (chạy thử 23/12)
    return (p.length >= 9 && cp.length >= 9 ? cp.slice(-9) === p.slice(-9) : p.length >= 3 && cp.length >= 3 && cp.slice(-3) === p.slice(-3) && cp.slice(0, 3) === p.slice(0, 3)) || (fold(name).length > 3 && fold(c.name).includes(fold(name))); });
}

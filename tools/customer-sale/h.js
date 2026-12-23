/* ---------- Báo giá: hành động ---------- */
function qStore(state) {
  const q = S.q, k = calc(q); q.state = state || q.state;
  const i = S.data.quotes.findIndex((x) => x.id === q.id && x.v === q.v);
  const row = { id: q.id, cid: q.cid, v: q.v, state: q.state, at: iso(T0), total: k.total, light: q.checked?.lv || 'y', locked: q.locked, snap: clone(q), why: q.why || '' };
  if (i >= 0) S.data.quotes[i] = row; else S.data.quotes.push(row);
}
function qPreview() {
  const q = S.q, c = cust(q.cid), k = calc(q);
  modal('Xem trước báo giá gửi khách', `<div class="preview"><h4>Vườn Của Ngoại · Báo giá trải nghiệm</h4><p style="margin:0 0 10px">Kính gửi ${esc(c.name)} · ${esc(c.contact)}<br>Ngày tổ chức: ${q.date ? dd(q.date) + '/' + q.date.slice(0, 4) : '—'} · ${esc(q.from)}–${esc(q.to)} · ${q.kids} bé, ${q.teachers} thầy cô, ${q.parents} phụ huynh</p>
    <table><tr><td>${esc(k.name)} (${q.kids} bé × ${vnd(k.unit)})</td><td style="text-align:right">${vnd(k.base)}</td></tr>${k.offerOff ? `<tr><td>Ưu đãi</td><td style="text-align:right">−${vnd(k.offerOff)}</td></tr>` : ''}${k.extraOff ? `<tr><td>Giảm thêm</td><td style="text-align:right">−${vnd(k.extraOff)}</td></tr>` : ''}<tr><td>Suất ăn thầy cô, phụ huynh</td><td style="text-align:right">${vnd(k.meals)}</td></tr>${k.svcLines.map((s) => `<tr><td>${esc(s.k)} × ${s.v}</td><td style="text-align:right">${vnd(s.sum)}</td></tr>`).join('')}<tr><td><b>Tổng cộng (đã gồm thuế)</b></td><td style="text-align:right"><b>${vnd(k.total)}</b></td></tr><tr><td>Đặt cọc ${R('deposit')}%</td><td style="text-align:right">${vnd(k.total * R('deposit') / 100)}</td></tr></table>
    <p style="font-size:13px;color:#7a6b63">Thực đơn bé: ${esc(q.kidMeal)}. ${esc(q.special)}<br>Bản xem trước không có giá vốn, giá sàn, lời và phí giới thiệu.</p></div>`, '');
}
function qDo(a) {
  const q = S.q, code = `${q.id}-v${q.v}`;
  if (a === 'preview') return qPreview();
  if (a === 'pdf' || a === 'doc' || a === 'img' || a === 'link') { const nm = { pdf: 'Báo giá PDF', doc: 'Báo giá Google Doc', img: 'Ảnh báo giá (gửi Zalo)', link: 'Link xem báo giá' }[a];
    if (!cust(q.cid).links.some((l) => l.code === code && l.name === nm)) addLink(q.cid, 'Báo giá', nm, code); qStore(); save(); render();
    if (a === 'link') return modal('Link báo giá riêng', `<p>Link mẫu (bản thật mới tạo được):</p><input readonly value="https://noibo.vuoncuangoai.com/bao-gia/${esc(code)}-xxxx"><p class="sm muted">Khách mở xem, không cần đăng nhập. Không có giá vốn, giá sàn, lời, phí giới thiệu.</p>`, '');
    return toast(`Đã tạo ${nm} ${code}, link nằm trong tủ hồ sơ khách`); }
  if (a === 'sent') { q.locked = true; qStore('Đã gửi khách'); cust(q.cid).links.filter((l) => l.type === 'Báo giá' && (l.code || '').startsWith(q.id + '-v') && l.code !== code).forEach((l) => (l.st = 'Đã thay')); S.data.quotes.filter((x) => x.id === q.id && x.v < q.v && x.state !== 'Đã thay bản mới').forEach((x) => (x.state = 'Đã thay bản mới'));
    tl(q.cid, `Gửi báo giá ${code}`); const t = auto('Báo giá đã gửi khách'); addTask('stage:' + q.cid, q.cid, t.task + ` (${code})`, t.due, 'Báo giá đã gửi khách', 'Sale');
    const c = cust(q.cid); if (!/thương lượng|Đồng ý/.test(c.stage)) c.stage = 'Đã gửi báo giá';
    const bk = S.data.bookings.find((b) => b.cid === q.cid && b.st !== 'huy' && b.quote && b.quote.startsWith(q.id));
    if (bk) { const ch = []; if (bk.date !== q.date) ch.push('ngày ' + dd(bk.date) + '→' + dd(q.date)); if (bk.kids !== +q.kids) ch.push('sĩ số ' + bk.kids + '→' + q.kids);
      Object.assign(bk, { date: q.date, kids: +q.kids, adults: (+q.teachers || 0) + (+q.parents || 0), quote: q.id, special: q.special });
      if (ch.length) { addTask('change:' + bk.id, q.cid, `Báo Điều hành thay đổi theo ${code}: ${ch.join(', ')}`, 0, 'Sửa báo giá sau khi giữ chỗ', 'Sale'); toast('Booking đã cập nhật theo bản mới, tạo việc báo Điều hành'); } }
    else toast('Đã khoá v' + q.v + ', tạo việc hỏi phản hồi'); }
  if (a === 'hold') { return actForm('booking', q.cid); }
  save(); render();
}

/* ---------- Vẽ ---------- */
function render(keepLayer) {
  document.body.classList.toggle('editing', !!S.edit);
  $('#editbtn').classList.toggle('on', !!S.edit); $('#editbtn').textContent = S.edit ? '✓ Đang chỉnh' : '✎ Chế độ chỉnh';
  S.ws = S.seg === 'le' ? 'le' : 'doan';
  $('#segs').innerHTML = SEGBAR.map(([k, l]) => `<button type="button" data-seg="${k}" class="${S.seg === k ? 'on' : ''}" aria-pressed="${S.seg === k}">${esc(l)}</button>`).join('');
  $('#tabs').innerHTML = VIEWS.map(([k, l]) => `<a href="#${k}" class="${S.view === k ? 'on' : ''}">${esc(l)}</a>`).join('');
  let h = '';
  try { h = (V[S.view] || V.homnay)(); } catch (e) { console.error('Lỗi vẽ', S.view, e); h = `<div class="card">Lỗi vẽ: ${esc(e.message)}<details class="sm muted"><summary>Chi tiết cho thợ sửa</summary><pre style="white-space:pre-wrap">${esc(S.view + '\n' + (e.stack || ''))}</pre></details></div>`; }
  $('#app').innerHTML = h + `<p class="sm muted" style="margin-top:24px">Bản thử: tên khách, số điện thoại, việc là dữ liệu mẫu. Giá gói, giá vốn, quy tắc lấy từ các file thật ngày ${dd(iso(T0))}. Chưa ghi gì vào hệ thống.</p>`;
  if (!keepLayer) {} save();
}

/* ---------- Sự kiện ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a,[data-c],[data-day],[data-tk],[data-q],li,tr,.dim,.modal'); if (!t) return;
  const d = t.dataset;
  if (t.matches('.dim,.modal') && e.target !== t) return;
  if (d.close !== undefined && (e.target === t || t.tagName === 'BUTTON')) { closeLayer(); return; }
  if (t.tagName === 'A' && t.getAttribute('href')?.startsWith('#') && !d.c) { e.preventDefault(); S.view = t.getAttribute('href').slice(1); if (S.view !== 'baogia') S.q = S.q; history.replaceState(null, '', '#' + S.view); S.tile = ''; render(); window.scrollTo(0, 0); return; }
  if (d.edit) { editor(d.edit); return; }
  if (d.note) { noteModal(d.note); return; }
  if (d.nsave) { S.notes[d.nsave] = $('#nt').value; save(); closeLayer(); render(); toast('Đã lưu ghi chú'); return; }
  if (d.emv !== undefined) { const i = +d.emv, j = i + +d.d; if (j >= 0 && j < ED.length) [ED[i], ED[j]] = [ED[j], ED[i]]; drawEditor(); return; }
  if (d.erm !== undefined) { ED.splice(+d.erm, 1); drawEditor(); return; }
  if (d.eadd) { const r = {}; SCHEMA[EK].f.forEach(([f, , ty]) => (r[f] = ty === 'n' ? 0 : '')); if (EK === 'actions' || EK === 'metricsDoan' || EK === 'metricsLe') r.k = 'moi-' + (ED.length + 1); ED.push(r); drawEditor(); $$('.erow').pop()?.querySelector('input')?.focus(); return; }
  if (d.ereset) { ED = clone(CFG0[EK]); drawEditor(); return; }
  if (d.esave) { S.cfg[EK] = ED; S.notes[EK] = $('#ed-note').value; save(); closeLayer(); render(); toast('Đã lưu, bản thử cập nhật theo'); return; }
  if (d.seg !== undefined && !d.c) { setSeg(d.seg); render(); return; }
  if (d.bktype) { S.bkType = d.bktype; S.q = null; render(); return; }
  if (d.lebook) { leBook(); return; }
  if (d.gost) { setStage(d.cid, d.gost); return; }
  if (d.qedit) { openQuote(d.qedit, d.qv, true); return; }
  if (d.bked) { bkEdit(d.bked); return; } if (d.dobked) { doBkEdit(d.dobked); return; }
  if (d.dpgo) { dpAssign(); return; }
  if (d.ticket) { ticketModal(d.ticket); return; }
  if (d.wfview) { wfView(d.wfview); return; }
  if (d.wfmake) { wfMake(d.wfmake); return; }
  if (d.tedit) { taskEdit(d.tedit); return; }
  if (d.tesave) { const x = S.data.tasks.find((y) => y.id === d.tesave); teCollect(x); save(); closeLayer(); render(true); if ($('.drawer') && x.cid) c360(x.cid); toast('Đã sửa việc, cập nhật Task OS'); return; }
  if (d.term !== undefined) { const x = S.data.tasks.find((y) => y.id === S._te); teCollect(x); x.check.splice(+d.term, 1); taskEdit(x.id); return; }
  if (d.teadd) { const x = S.data.tasks.find((y) => y.id === S._te); teCollect(x); x.check.push({ name: 'Bước mới', done: false }); taskEdit(x.id); return; }
  if (d.bgg !== undefined) { S.bgG = d.bgg; render(); return; }
  if (d.kst !== undefined) { S.kst = d.kst; render(); return; }
  if (d.hhp) { S.hhP = d.hhp; render(); return; }
  if (d.asback) { if (typeof LIVE !== 'undefined' && LIVE.user && LIVE.user.role !== 'chi') return; S.as = ''; render(); toast('Đã về xem như chị'); return; }
  if (d.kall !== undefined) { document.querySelectorAll('details[data-kopen]').forEach((x) => { if (!x.dataset.kopen.startsWith('up|')) { x.open = d.kall === '1'; S.kOpen[x.dataset.kopen] = x.open; } }); return; }
  if (d.och !== undefined) { S.ochF = d.och; render(); return; }
  if (d.qeditc) { const v = $('#qcust')?.value; if (!v) { toast('Chọn khách trước'); return; } editCust(v); return; }
  if (d.dpall) { const v = t.type === 'checkbox' ? t.checked : true; document.querySelectorAll('.dpck').forEach((x) => (x.checked = v)); return; }
  if (d.asall) { document.querySelectorAll('.asck').forEach((x) => (x.checked = t.checked)); return; }
  if (d.dptab) { S.dpTab = d.dptab; render(); return; }
  if (d.late) { S.lateOnly = !S.lateOnly; render(); return; }
  if (d.wfedit) { wfEdit(d.wfedit); return; }
  if (d.wfadd) { wfCollect(); S._wf.steps.push({ t: '', due: 0, who: 'Người phụ trách' }); drawWf(); return; }
  if (d.wfrm !== undefined) { wfCollect(); S._wf.steps.splice(+d.wfrm, 1); drawWf(); return; }
  if (d.wfsave) { wfSave(); return; }
  if (d.wfdel) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Bấm lần nữa để xoá'; return; } S.cfg.workflows = S.cfg.workflows.filter((x) => x.id !== d.wfdel); save(); closeLayer(); render(); toast('Đã xoá quy trình'); return; }
  if (d.webtake) { webTake(d.webtake); return; } if (d.webdone) { webDone(d.webdone); return; } if (d.webcust) { webCust(d.webcust); return; }
  if (d.asgo) { asAssign(); return; }
  if (d.lpsave) { lpSave(d.lpsave); return; }
  if (d.gole) { closeLayer(); S.bkType = 'le'; S.q = null; S.view = 'baogia'; history.replaceState(null, '', '#baogia'); render(); return; }
  if (d.per) { S.per = d.per; render(); return; }
  if (d.dseg) { S.dseg = d.dseg; render(); return; }
  if (d.neworder) { orderModal(); return; } if (d.doorder) { doOrder(); return; }
  if (d.tile !== undefined) { S.tile = S.tile === d.tile ? '' : d.tile; render(); return; }
  if (d.done) { const x = S.data.tasks.find((y) => y.id === d.done); x.done = true; tl(x.cid, 'Xong việc: ' + x.text); toast('Đã xong, cập nhật Task OS'); save(); render(); if ($('.drawer')) c360(x.cid); return; }
  if (d.snooze) { const x = S.data.tasks.find((y) => y.id === d.snooze); const n = pd(x.due) < T0 ? T0 : pd(x.due); x.due = iso(new Date(n.getTime() + +d.n * 864e5)); render(); return; }
  if (d.ap) { const a = S.data.approvals.find((x) => x.id === d.ap); a.st = d.ok === '1' ? 'Đã duyệt' : 'Không duyệt'; tl(a.cid, `Chị ${a.st.toLowerCase()}: ${a.what}`); const q = S.data.quotes.find((x) => x.cid === a.cid && x.state === 'Chờ chị duyệt'); if (q) { q.state = d.ok === '1' ? 'Đã duyệt' : 'Nháp'; q.light = d.ok === '1' ? 'g' : 'r'; } save(); render(); toast(a.st); return; }
  if (d.act) { actForm(d.act, d.cid); return; }
  if (d.addtask !== undefined) { addTaskModal(d.addtask); return; } if (d.doaddtask) { doAddTask(); return; }
  if (d.addlink) { linkModal(d.addlink); return; } if (d.dolink) { const c = cust(d.dolink); c.links.push({ type: $('#ln-t').value, name: $('#ln-n').value || $('#ln-t').value, code: '', url: $('#ln-u').value || '#', at: iso(T0) }); save(); c360(d.dolink); toast('Đã thêm link'); return; }
  if (d.editc) { editCust(d.editc); return; } if (d.doeditc) { doEditCust(d.doeditc); return; }
  if (d.doclose) { doClose(d.doclose); return; } if (d.dodep) { doDeposit(d.dodep); return; }
  if (d.gotdep) { gotDeposit(d.gotdep); return; } if (d.finok) { finOk(d.finok); return; }
  if (d.do) { doAct(d.do, d.cid, t); return; }
  if (d.tk) { tkModal(d.tk); return; }
  if (d.tksave) { const x = S.data.tickets.find((y) => y.id === d.tksave); x.st = $('#t-st').value; x.owner = $('#t-ow').value; x.next = $('#t-nx').value; save(); closeLayer(); render(); toast('Đã lưu ' + x.id); return; }
  if (d.tkask) { const x = S.data.tickets.find((y) => y.id === d.tkask); x.st = 'Chờ quản lý duyệt'; S.data.approvals.push({ id: uid('AP'), cid: x.cid, what: 'Đề xuất xử lý ' + x.id + ': ' + ($('#t-nx').value || x.sum), by: me(), at: iso(T0), st: 'Chờ duyệt' }); save(); closeLayer(); render(); toast('Đã gửi chị duyệt'); return; }
  if (d.tkf) { S.tkf = d.tkf; render(); return; }
  if (d.aisim) { aiSim(); return; } if (d.aigo) { aiGo(); return; }
  if (d.newtk) { aiSim(); $('.mbox h3').textContent = 'Ghi yêu cầu, khiếu nại'; return; }
  if (d.newc) { newCust(d.newc === 'le' || d.newc === 'doan' ? d.newc : ''); return; }
  if (d.ncheck || d.nsave2) { const name = $('#n-name').value.trim(), phone = $('#n-phone').value.trim(), dup = dupOf(name, phone);
    if (d.ncheck || (dup.length && !t.dataset.force)) { $('#n-dup').innerHTML = dup.length ? `<div class="flag a" style="margin-top:10px"><b>Có thể trùng:</b> ${dup.map((c) => `<a href="#" data-c="${esc(c.id)}">${esc(c.name)} (${esc(c.phone)})</a>`).join(', ')}<div class="sm">Mở hồ sơ cũ để gắn vào, hoặc bấm Tạo lần nữa nếu chắc là khách mới.</div></div>` : '<p class="sm" style="color:var(--green)">Không thấy trùng.</p>'; if (d.nsave2) t.dataset.force = '1'; return; }
    if (name.length < 2) { toast('Ghi tên khách giúp em'); return; }
    const id = newCid(S.ws, S.ws === 'doan' ? $('#n-kind').value : '');
    S.data.customers.push({ id, ws: S.ws, name, kind: S.ws === 'doan' ? $('#n-kind').value : 'Gia đình', links: [], req: '', contact: name, phone: phone || '', addr: '', need: '', budget: '', owner: S.ws === 'doan' ? me() : 'CS Linh', stage: stages()[S.ws === 'doan' ? 0 : 0].name, last: iso(T0), next: '', nextDate: '', kids: +($('#n-k')?.value || 0), back: false, channel: $('#n-ch').value, tl: [{ d: iso(T0), who: me(), t: 'Tạo hồ sơ qua ' + $('#n-ch').value }] });
    if (S.ws === 'le') { const bid = 'VCN-' + iso(T0).slice(5).replace('-', '') + '-N' + S.data.bookings.length; const dep = $('#n-dep').value;
      S.data.bookings.push({ id: bid, cid: id, ws: 'le', date: $('#n-d').value, slot: 'Sáng', prog: $('#n-p').value, kids: +$('#n-k').value, adults: +$('#n-a').value, st: dep === 'Đã cọc' ? 'xn' : 'giu', dep, holdTo: dep === 'Đã cọc' ? '' : D(+R('hold')), special: '', src: $('#n-ch').value + ' · nhập tay' });
      cust(id).stage = dep === 'Đã cọc' ? 'Đã đặt, đã cọc' : 'Đã đặt, chờ cọc'; if (dep !== 'Đã cọc') { const a = auto('Khách chưa đặt cọc'); addTask('dep:' + bid, id, a.task, a.due, 'Khách chưa đặt cọc'); } }
    else { const a = auto('Có khách mới được phân bổ'); addTask('new:' + id, id, a.task, a.due, 'Có khách mới được phân bổ'); }
    if (S.view === 'baogia') { save(); closeLayer(); S.view = 'khach'; history.replaceState(null, '', '#khach'); const st0 = cust(id).stage; S.kOpen[(S.seg || 'all') + '|' + st0] = true; render(); toast('Đã tạo mã khách ' + id + '. Khách nằm ở Khách & follow-up; khi khách quan tâm thì lập báo giá'); return; }
    save(); c360(id); render(true); toast('Đã tạo mã khách ' + id + ' trên Customer web'); return; }
  if (d.stage !== undefined) { S.stage = d.stage; render(); return; }
  if (d.kind !== undefined) { S.kind = d.kind; render(); return; }
  if (d.cal) { S.calMode = d.cal; render(); return; }
  if (d.mm) { const m = pd(S.calM); m.setMonth(m.getMonth() + +d.mm); S.calM = iso(m); render(); return; }
  if (d.dm) { const x = pd(S.calDay); x.setDate(x.getDate() + +d.dm); S.calDay = iso(x); S.calM = iso(new Date(x.getFullYear(), x.getMonth(), 1)); render(); return; }
  if (d.today) { S.calDay = iso(T0); S.calM = iso(new Date(T0.getFullYear(), T0.getMonth(), 1)); render(); return; }
  if (d.day) { S.calDay = d.day; render(); return; }
  if (d.qstart) { const id = $('#qcust').value; if (!id) { toast('Chọn khách trước'); return; } S.q = newQuote(id); render(); window.scrollTo(0, 0); return; }
  if (d.q) { openQuote(d.q, d.qv, false); return; }
  if (d.qclose) { S.q = null; render(); return; }
  if (d.prog && S.q && !S.q.locked) { S.q.prog = d.prog; S.q.mode = 'preset'; S.q.checked = null; render(); return; }
  if (d.qmode && S.q) { S.q.mode = d.qmode; S.q.checked = null; render(); return; }
  if (d.actmv !== undefined) { const a = S.q.acts, i = +d.actmv, j = i + +d.d; if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; render(); return; }
  if (d.actrm !== undefined) { S.q.acts.splice(+d.actrm, 1); render(); return; }
  if (d.qcheck) { S.q.checked = checks(S.q, calc(S.q)); render(); return; }
  if (d.qask) { S.q.why = S.q.checked.items.filter((x) => x.lv === 'y').map((x) => x.t).join('; '); qStore('Chờ chị duyệt'); S.data.approvals.push({ id: uid('AP'), cid: S.q.cid, what: `Báo giá ${S.q.id} v${S.q.v}: ${S.q.why}`, by: me(), at: iso(T0), st: 'Chờ duyệt' }); save(); render(); toast('Đã gửi chị duyệt, hiện ở ô Yêu cầu cần phê duyệt'); return; }
  if (d.qapprove) { S.q.state = 'Đã duyệt'; S.q.checked = Object.assign(S.q.checked || {}, { lv: 'g' }); qStore('Đã duyệt'); S.data.approvals.filter((a) => a.cid === S.q.cid && a.st === 'Chờ duyệt' && a.what.includes(S.q.id)).forEach((a) => (a.st = 'Đã duyệt')); save(); render(); toast('Chị đã duyệt'); return; }
  if (d.qsave) { qStore(S.q.state === 'Nháp' ? 'Nháp' : S.q.state); save(); toast('Đã lưu bản nháp ' + S.q.id + ' v' + S.q.v); render(); return; }
  if (d.qnew) { const old = S.q; const v = Math.max(...S.data.quotes.filter((x) => x.id === old.id).map((x) => x.v), old.v) + 1; S.q = Object.assign(clone(old), { v, state: 'Nháp', locked: false, checked: null }); toast('Đã tạo v' + v + ', bản cũ giữ nguyên'); render(); return; }
  if (d.qdo) { qDo(d.qdo); return; }
  if (d.copy) { navigator.clipboard?.writeText(summary()).then(() => toast('Đã chép, chị dán vào tin nhắn cho em'), () => toast('Máy chặn chép, chị bôi đen phần bản góp ý bên dưới')); return; }
  if (d.resetall) { S.cfg = clone(CFG0); S.data = clone(DATA0); S.notes = {}; S.q = null; save(); render(); toast('Đã trả về ban đầu'); return; }
  if (d.c) { e.preventDefault(); c360(d.c); return; }
});
document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset;
  if (d.setst) { setStage(d.setst, t.value); return; }
  if (d.ck) { const x = S.data.tasks.find((y) => y.id === d.ck); x.check[+d.i].done = t.checked; if (x.check.every((z) => z.done)) { x.done = true; toast('Xong cả checklist, việc đã hoàn thành'); } save(); render(true); if ($('.drawer')) c360(x.cid); return; }
  if (d.qcust && S.q) { const nq = newQuote(t.value); S.q = nq; render(); toast('Đã đổi khách, lấy lại thông tin từ hồ sơ'); return; }
  if (d.asf) { S.asF = t.value; render(); return; }
  if (d.dpall && t.type === 'checkbox') { document.querySelectorAll('.dpck').forEach((x) => (x.checked = t.checked)); return; }
  if (d.asall) { document.querySelectorAll('.asck').forEach((x) => (x.checked = t.checked)); return; }
  if (d.wff) { S.wfF = t.value; render(); return; }
  if (d.kseg) { setSeg(t.value); render(); return; }
  if (d.kstsel) { S.kst = t.value.replace(/ \(\d+\)$/, ''); render(); return; }
  if (d.ost) { const o = (S.data.orders || []).find((x) => x.id === d.ost); if (o) { o.st = t.value; save(); toast('Đã cập nhật đơn ' + o.id); } return; }
  if (d.dpf) { S.dpF[d.dpf] = t.value; render(); return; }
  if (d.own) { const c = cust(d.own); if (c.owner !== t.value) { c.owner = t.value; const a = auto('Có khách mới được phân bổ'); addTask('new:' + c.id + ':' + t.value, c.id, a.task, a.due, 'Có khách mới được phân bổ'); tl(c.id, 'Phân bổ cho ' + t.value); save(); toast('Đã giao ' + c.name + ' cho ' + t.value + ', tạo việc làm quen'); } return; }
  if (d.ei !== undefined) { const ty = (SCHEMA[EK].f.find((f) => f[0] === d.ef) || [])[2]; ED[+d.ei][d.ef] = ty === 'n' ? +t.value : t.value; return; }
  if (S.q && d.q) { S.q[d.q] = t.type === 'number' ? (t.value === '' && ['hnvN', 'freeN', 'adultPrice', 'hnvCost'].includes(d.q) ? '' : +t.value) : t.value; if (d.q === 'tpl') { if (t.value !== 'Trường') { S.q.mode = 'preset'; S.q.prog = (S.cfg.groupPrograms || [])[0]?.code; } else { S.q.prog = S.cfg.programs[0].code; } } S.q.checked = null; render(); return; }
  if (S.q && d.svc) { S.q.svc[d.svc] = +t.value; S.q.checked = null; render(); return; }
  if (S.q && d.offer) { const o = d.offer; S.q.offers = t.checked ? [...S.q.offers, o] : S.q.offers.filter((x) => x !== o); S.q.checked = null; render(); return; }
  if (t.id === 'q-addact' && t.value) { S.q.acts.push(t.value); S.q.checked = null; render(); return; }
});
document.addEventListener('input', (e) => { if (e.target.id === 'bg-q') { S.bgQ = e.target.value; const pos = e.target.selectionStart; render(); const s = $('#bg-q'); s.focus(); s.setSelectionRange(pos, pos); return; } if (e.target.id === 'srch') { S.search = e.target.value; const pos = e.target.selectionStart; render(); const s = $('#srch'); s.focus(); s.setSelectionRange(pos, pos); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLayer(); if (e.key === 'Enter' && e.target.dataset?.day) { S.calDay = e.target.dataset.day; render(); } });
$('#editbtn').addEventListener('click', () => { S.edit = !S.edit; render(); toast(S.edit ? 'Bấm nút vàng ở từng phần để sửa, thêm hoặc ghi chú' : 'Đã tắt chế độ chỉnh'); });
addEventListener('hashchange', () => { let h = location.hash.slice(1); if (h === 'cham' || h === 'ketqua') h = h === 'cham' ? 'khach' : 'homnay'; if (VIEWS.some((v) => v[0] === h) && h !== S.view) { S.view = h; render(); } });
window.claude?.hot?.ready ? window.claude.hot.ready((dat) => boot(dat)) : boot(window.claude?.hot?.data);
}

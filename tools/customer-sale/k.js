
/* ---------- Vòng 5 ---------- */
VIEWS.splice(VIEWS.findIndex((v) => v[0] === 'rasoat'), 0, ['quytrinh', 'Quy trình']);
const WHO_OPTS = ['Người phụ trách', 'Chị (Tài chính)', 'Điều hành', 'CS Linh'];
const wfTriggers = () => [...new Set([...S.cfg.stagesDoan.map((s) => s.name), ...S.cfg.stagesLe.map((s) => s.name), 'Sale báo đã nhận cọc', 'Tài chính xác nhận cọc'])];
function closeSteps() { const w = (S.cfg.workflows || []).find((x) => x.when === 'Đồng ý đặt đoàn' && x.mode === 'checklist'); return w ? w.steps.map((s) => ({ name: s.t })) : S.cfg.closeChecklist; }
function runWf(cid, st, skipClose) {
  const c = cust(cid); if (!c) return;
  (S.cfg.workflows || []).filter((w) => w.when === st).forEach((w) => {
    if (w.mode === 'checklist' && st === 'Đồng ý đặt đoàn') return; // phiếu Trường chốt tự tạo việc có checklist
    if (w.mode === 'checklist') { addTask('wf:' + w.id + ':' + cid, cid, w.name + ' · ' + c.name, Math.min(...w.steps.map((s) => +s.due || 0)), w.name, 'Sale', w.steps.map((s) => ({ name: s.t, done: false }))); }
    else w.steps.forEach((s, i) => { const t = addTask('wf:' + w.id + ':' + cid + ':' + i, cid, s.t, +s.due || 0, w.name, s.who === 'Chị (Tài chính)' ? 'Tài chính' : 'Sale'); if (s.who && s.who !== 'Người phụ trách') t.who = s.who; });
    toast('Quy trình "' + w.name + '" đã tạo việc');
  });
}

/* Quy trình: chị tự tạo, tự sửa */
V.quytrinh = () => `<div class="note">Mỗi quy trình: khi khách đổi sang một tình trạng thì máy tự tạo việc. Chọn "Một việc có danh sách" để gom thành 1 việc có tick (như Chốt đoàn), hoặc "Từng việc riêng".</div>
  <div class="row sec"><button class="btn sun" data-wfedit="new">＋ Tạo quy trình</button></div>
  <div class="grid g2">${(S.cfg.workflows || []).map((w) => `<div class="card wf"><h2>${esc(w.name)}<span class="r"><button class="btn sm ghost" data-wfedit="${esc(w.id)}">✎ Sửa</button></span></h2>
    <div class="sm"><span class="chip brand">Khi: ${esc(w.when)}</span> <span class="chip">${w.mode === 'checklist' ? 'Một việc có danh sách' : 'Từng việc riêng'}</span></div>
    <ol class="wfsteps">${w.steps.map((s) => `<li><span>${esc(s.t)}</span><span class="sm muted">${esc(s.who || 'Người phụ trách')} · sau ${+s.due || 0} ngày</span></li>`).join('')}</ol></div>`).join('')}</div>`;
function wfEdit(id) {
  const w = id === 'new' ? { id: 'WF-' + Date.now().toString(36), name: '', when: 'Đồng ý đặt đoàn', mode: 'tasks', steps: [{ t: '', due: 0, who: 'Người phụ trách' }] } : clone(S.cfg.workflows.find((x) => x.id === id));
  S._wf = w; drawWf();
}
function drawWf() {
  const w = S._wf;
  modal(w.name ? 'Sửa quy trình' : 'Tạo quy trình', `<div class="fg"><label>Tên quy trình<input id="wf-n" value="${esc(w.name)}" placeholder="Ví dụ: Trường đã chốt"></label>
    <label>Khi khách đổi sang<select id="wf-w">${wfTriggers().map((x) => `<option ${x === w.when ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    <label>Cách tạo việc<select id="wf-m"><option value="checklist" ${w.mode === 'checklist' ? 'selected' : ''}>Một việc có danh sách tick</option><option value="tasks" ${w.mode === 'tasks' ? 'selected' : ''}>Từng việc riêng</option></select></label></div>
    <div class="sec" style="margin-top:12px"><b>Các bước</b></div>${w.steps.map((s, i) => `<div class="wfrow"><span class="sm muted">${i + 1}</span><input class="wf-t" value="${esc(s.t)}" placeholder="Việc cần làm" aria-label="Việc bước ${i + 1}"><select class="wf-who" aria-label="Người làm">${WHO_OPTS.map((o) => `<option ${o === (s.who || 'Người phụ trách') ? 'selected' : ''}>${o}</option>`).join('')}</select><label class="sm">sau<input type="number" min="0" class="wf-d" value="${+s.due || 0}" style="width:64px"> ngày</label><button class="btn sm ghost" data-wfrm="${i}" aria-label="Bỏ bước">✕</button></div>`).join('')}
    <button class="btn sm ghost" data-wfadd="1" style="margin-top:8px">＋ Thêm bước</button>`,
    `${S.cfg.workflows.some((x) => x.id === w.id) ? `<button class="btn ghost" data-wfdel="${esc(w.id)}">Xoá quy trình</button>` : ''}<button class="btn sun" data-wfsave="1">Lưu quy trình</button>`);
}
function wfCollect() { const w = S._wf; w.name = $('#wf-n').value.trim(); w.when = $('#wf-w').value; w.mode = $('#wf-m').value;
  const ts = [...document.querySelectorAll('.wf-t')], ws = [...document.querySelectorAll('.wf-who')], ds = [...document.querySelectorAll('.wf-d')];
  w.steps = ts.map((x, i) => ({ t: x.value.trim(), who: ws[i].value, due: +ds[i].value || 0 })); }
function wfSave() { wfCollect(); const w = S._wf; w.steps = w.steps.filter((s) => s.t); if (!w.name || !w.steps.length) return toast('Ghi tên quy trình và ít nhất một bước');
  const i = S.cfg.workflows.findIndex((x) => x.id === w.id); if (i >= 0) S.cfg.workflows[i] = w; else S.cfg.workflows.push(w); save(); closeLayer(); render(); toast('Đã lưu quy trình'); }

const autoCard = () => `<div class="card sec" style="margin-top:14px"><h2>⚙️ Việc máy tự tạo<span class="r"><a class="btn sm ghost" href="#quytrinh">Mở Quy trình để thêm, sửa</a></span></h2>
  <div class="row">${(S.cfg.workflows || []).map((w) => `<span class="chip brand">Khi "${esc(w.when)}" → ${esc(w.name)} (${w.steps.length} bước)</span>`).join('')}</div></div>`;

/* Hôm nay: 9 ô màu, bấm mới sổ danh sách */
function webOpen() { return (S.data.webReqs || []).filter((r) => r.st !== 'Đã xử lý' && (!S.seg || (S.seg === 'le' ? r.ws === 'le' : r.ws === 'doan'))); }
V.homnay = () => {
  const ms = S.cfg.metrics, sel = S.tile && ms.find((m) => m.k === S.tile);
  const tile = (m) => { const r = metric(m.k), n = r ? r.length : '–';
    return `<button class="tile9 ${esc(m.c || 'c1')} ${S.tile === m.k ? 'sel' : ''} ${n === 0 ? 'zero' : ''}" data-tile="${esc(m.k)}" aria-expanded="${S.tile === m.k}"><span class="ic" aria-hidden="true">${esc(m.ic || '•')}</span><b>${n}</b><span class="tn">${esc(m.l)}</span><span class="car" aria-hidden="true">${S.tile === m.k ? '▴' : '▾'}</span></button>`; };
  const segCards = !S.seg ? `<div class="segcards sec">${SEGS.map(([g, l]) => { const cs = S.data.customers.filter((c) => segOf(c) === g && !/Không tiếp tục/.test(c.stage)); const tk = S.data.tasks.filter((t) => !t.done && segOf(cust(t.cid)) === g); const bk = S.data.bookings.filter((b) => segOf(cust(b.cid)) === g && b.st !== 'huy' && diff(b.date) === 0);
    return `<button class="segcard sc-${g}" data-seg="${g}"><span class="t">${SEGICON[g]} ${esc(l)}</span><span class="sm"><b>${bk.length}</b> hôm nay · <b>${cs.length}</b> khách · <b>${tk.length}</b> việc</span></button>`; }).join('')}</div>` : '';
  let body = '';
  if (sel) { const r = metric(sel.k) || [];
    if (sel.k === 'work' || sel.k === 'contact') { const work = r.map((x) => x[1]), people = [...new Set(work.map((t) => t.who))];
      body = people.map((w) => { const ts = work.filter((t) => t.who === w), late = ts.filter((t) => diff(t.due) < 0).length; return `<div class="whog"><div class="whoh"><b>${esc(w)}</b><span class="sm muted">${ts.length} việc${late ? ` · <span style="color:var(--red)">${late} quá hạn</span>` : ''}</span></div><ul class="list">${ts.map((t) => itemLi(['t', t])).join('')}</ul></div>`; }).join('') || '<p class="muted">Không có việc nào. 👏</p>'; }
    else if (sel.k === 'mine') body = mineBody(r);
    else body = list(r); }
  return `${salesKpis()}${segCards}<div class="tiles9">${ms.map(tile).join('')}</div>
    ${sel ? `<div class="card drop9 sec"><h2>${esc(sel.ic || '')} ${esc(sel.l)} · ${(metric(sel.k) || []).length}<span class="r">${sel.k === 'work' || sel.k === 'contact' ? '<button class="btn sm sun" data-addtask="">＋ Thêm việc</button>' : ''}<button class="btn sm ghost" data-tile="${esc(sel.k)}">Thu gọn</button></span></h2><p class="sm muted" style="margin-top:-6px">${esc(sel.d || '')}</p>${body}</div>` : '<p class="sm muted" style="margin-top:10px">Bấm vào một ô để xem danh sách.</p>'}
    <div class="row" style="margin-top:12px;justify-content:flex-end">${penV('metrics', 'Sửa ô số')}${noteBtn('homnay')}</div>`;
};
const _itemLi = itemLi;
itemLi = function (x) {
  const [type, o] = x;
  if (type === 'w') return `<li><div class="body"><div class="t">🌐 ${esc(o.name)} · ${esc(o.kind)}</div><div class="s">${esc(o.what)} · ${esc(o.at)}${o.phone ? ' · ' + esc(o.phone) : ''}</div>${o.problem ? `<div class="s" style="color:var(--red)">⚠️ ${esc(o.problem)}</div>` : ''}</div>${chip(o.who ? o.st + ' · ' + o.who : o.st, o.st === 'Chưa xử lý' ? 'red' : 'amber')}${o.st === 'Chưa xử lý' ? `<button class="btn sm sun" data-webtake="${esc(o.id)}">Nhận xử lý</button>` : ''}<button class="btn sm ghost" data-webdone="${esc(o.id)}">✓ Đã xử lý</button>${o.ws === 'doan' && !o.cid ? `<button class="btn sm ghost" data-webcust="${esc(o.id)}">＋ Thành khách đoàn</button>` : ''}</li>`;
  return _itemLi(x);
};
function webTake(id) { const r = S.data.webReqs.find((x) => x.id === id); r.st = 'Đang xử lý'; r.who = r.ws === 'le' ? 'CS Linh' : 'Ngọc'; save(); render(); toast('Đã giao ' + r.who + ' xử lý ' + r.id); }
function webDone(id) { const r = S.data.webReqs.find((x) => x.id === id); r.st = 'Đã xử lý'; save(); render(); toast('Đã đóng ' + r.id); }
function webCust(id) { const r = S.data.webReqs.find((x) => x.id === id), cid = newCid('doan', 'Trường mầm non');
  S.data.customers.push({ id: cid, ws: 'doan', name: r.name, kind: 'Trường mầm non', contact: r.name, phone: r.phone, addr: '', need: r.what, budget: '', owner: 'Ngọc', stage: 'Chưa liên hệ', last: iso(T0), next: 'Gọi làm quen', nextDate: D(0), kids: 0, back: false, links: [], req: '', channel: 'Website', tl: [{ d: iso(T0), who: 'Website', t: 'Yêu cầu ' + r.id + ': ' + r.what }] });
  r.cid = cid; r.st = 'Đang xử lý'; r.who = 'Ngọc'; addTask('new:' + cid, cid, 'Gọi làm quen khách mới (từ website)', 0, 'Yêu cầu website'); save(); render(); c360(cid); toast('Đã tạo mã khách ' + cid); }

/* Hỗ trợ: thêm yêu cầu website ở đầu */
const _hotro = V.hotro;
V.hotro = () => { const w = webOpen(); return `<div class="card sec"><h2>🌐 Yêu cầu từ website · ${w.length}<span class="r sm muted">đọc từ Sales OS · Yêu cầu website</span></h2>${list(w.map((o) => ['w', o]), 'Không có yêu cầu nào đang mở.')}</div>` + _hotro(); };

/* Điều phối: chị giao khách đang có cho sale (cả 3 nhóm) */
const _dieuphoi = V.dieuphoi;
V.dieuphoi = () => {
  const cs = S.data.customers.filter((c) => inSeg(c) && !/Không tiếp tục/.test(c.stage) && (!S.asF || c.owner === S.asF));
  const owners = [...new Set([...S.cfg.salesTeam.map((m) => m.name), 'CS Linh', 'Chưa giao'])];
  const sec = `<div class="card sec"><h2>Giao khách cho Sale · ${cs.length}<span class="r"><select id="as-f" data-asf="1" aria-label="Lọc theo người" style="width:auto"><option value="">Mọi người</option>${owners.map((o) => `<option ${S.asF === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></span></h2>
    <div class="row" style="margin-bottom:8px"><span class="sm">Giao các khách đã tick cho</span><select id="as-who" style="width:auto">${owners.filter((o) => o !== 'Chưa giao').map((o) => `<option>${esc(o)}</option>`).join('')}</select><button class="btn sm sun" data-asgo="1">Giao</button><span class="sm muted">Mỗi người nhận 1 việc "Liên hệ khách mới được giao" có danh sách.</span></div>
    <div class="scroll"><table class="stack"><thead><tr><th></th><th>Khách</th><th>Loại, khu vực</th><th>Tình trạng</th><th>Đang giao cho</th></tr></thead><tbody>${cs.map((c) => `<tr><td><input type="checkbox" class="asck" value="${esc(c.id)}" style="width:auto" aria-label="Chọn ${esc(c.name)}"></td><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.id)}</div></td><td>${esc(c.kind)}${c.addr ? ' · ' + esc(c.addr) : ''}</td><td>${chip(c.stage, toneOf(c.stage))}</td><td><select data-own="${esc(c.id)}" aria-label="Người phụ trách" style="min-width:7.5em">${owners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
    <p class="sm muted" style="margin-bottom:0">Ngọc chỉ thấy khách của Ngọc, Sale B chỉ thấy khách của Sale B. Chị thấy hết.</p></div>`;
  return sec + (S.seg === 'le' ? '' : `<h2 style="font-size:18px;margin:18px 0 10px">Giao trường mới từ kho thị trường</h2>` + _dieuphoi());
};
function asAssign() {
  const ids = [...document.querySelectorAll('.asck')].filter((x) => x.checked).map((x) => x.value); if (!ids.length) return toast('Tick chọn khách trước');
  const who = $('#as-who').value, key = 'handover:' + who + ':' + ymd();
  const items = ids.map((id) => { const c = cust(id); c.owner = who; tl(id, 'Chị giao cho ' + who); return { name: 'Liên hệ ' + c.name + ' (' + id + ')', done: false }; });
  const ex = S.data.tasks.find((t) => t.key === key && !t.done);
  if (ex) { ex.check.push(...items); ex.group = ex.check.length + ' khách chị giao'; }
  else { const t = addTask(key, '', 'Liên hệ khách mới được giao', 1, 'Chị điều phối', 'Sale', items); t.who = who; t.ws = S.ws; t.group = items.length + ' khách chị giao'; }
  save(); render(); toast(`Đã giao ${ids.length} khách cho ${who}`);
}

/* Khách lẻ: hồ sơ gọn, sửa thẳng */
const _c360 = c360;
c360 = function (id) {
  const c = cust(id); if (!c || c.ws !== 'le') return _c360(id);
  const bs = S.data.bookings.filter((b) => b.cid === id && b.st !== 'huy').sort((a, b) => a.date < b.date ? 1 : -1), b = bs[0];
  const ts = S.data.tasks.filter((t) => t.cid === id && !t.done);
  layer(`<div class="dim" data-close="1"><div class="drawer" role="dialog" aria-label="Khách lẻ"><div class="dh"><div style="flex:1"><div class="sm" style="opacity:.8">${esc(c.id)} · khách lẻ · ${esc(c.channel || '')}</div><h2>${esc(c.name)}</h2><div class="row" style="margin-top:6px">${stageSel(c)}<span class="sm">Phụ trách: ${esc(c.owner)}</span></div></div><button class="x" data-close="1" aria-label="Đóng">×</button></div>
  <div class="dbody"><div class="card"><h2>Thông tin, sửa thẳng ở đây</h2><div class="fg">
    <label>Tên<input id="lp-name" value="${esc(c.name)}"></label><label>Số điện thoại<input id="lp-phone" value="${esc(c.phone)}"></label><label>Email<input id="lp-mail" value="${esc(c.email || '')}"></label>
    ${b ? `<label>Ngày đến<input type="date" id="lp-d" value="${esc(b.date)}"></label><label>Buổi<select id="lp-s">${['Sáng', 'Chiều', 'Cả ngày'].map((x) => `<option ${x === b.slot ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Gói vé<input id="lp-g" value="${esc(b.prog)}"></label>
    <label>Người lớn<input type="number" min="0" id="lp-a" value="${b.adults}"></label><label>Bé<input type="number" min="0" id="lp-k" value="${b.kids}"></label><label>Cọc<select id="lp-dep">${['Chưa cọc', 'Đã cọc', 'Đã thanh toán'].map((x) => `<option ${b.dep.startsWith(x) ? 'selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}</div>
    ${b ? `<label class="sm muted" style="display:block;margin-top:8px">Món đặt trước (mỗi món: tên số lượng, cách nhau dấu phẩy)<input id="lp-f" value="${esc((b.food || []).map((f) => f.n + ' ' + f.q).join(', '))}"></label><label class="sm muted" style="display:block;margin-top:8px">Ghi chú<input id="lp-x" value="${esc(b.special || '')}"></label>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn sun" data-lpsave="${esc(id)}">Lưu</button>${b ? `<a class="btn ghost" href="https://vuoncuangoai.com/quay/?b=${encodeURIComponent(b.id)}" target="_blank" rel="noopener">Mở vé QR ↗</a>` : ''}<button class="btn ghost" data-gole="1">＋ Đơn mới</button></div>
    <p class="sm muted" style="margin-bottom:0">${b ? esc(b.id) + (b.email ? ' · ' + esc(b.email) : ' · chưa gửi email') : 'Chưa có đơn'}. Khách lẻ không có tủ hồ sơ, chỉ vé QR và email.</p></div>
    <div class="card" style="margin-top:12px"><h2>Việc đang mở · ${ts.length}<span class="r"><button class="btn sm ghost" data-addtask="${esc(id)}">＋ Thêm việc</button></span></h2>${list(ts.map((o) => ['t', o]), 'Không có việc.')}</div>
    ${bs.length > 1 ? `<div class="card" style="margin-top:12px"><h2>Các lần đặt · ${bs.length}</h2>${list(bs.map((o) => ['b', o]))}</div>` : ''}</div></div></div>`);
};
function lpSave(id) {
  const c = cust(id), v = (k) => ($('#' + k) || {}).value; c.name = v('lp-name'); c.phone = v('lp-phone'); c.email = v('lp-mail');
  const b = S.data.bookings.filter((x) => x.cid === id && x.st !== 'huy').sort((a, z) => a.date < z.date ? 1 : -1)[0];
  if (b) { Object.assign(b, { date: v('lp-d'), slot: v('lp-s'), prog: v('lp-g'), adults: +v('lp-a'), kids: +v('lp-k'), dep: v('lp-dep'), special: v('lp-x') });
    if (/Đã/.test(b.dep)) { b.st = 'xn'; b.holdTo = ''; }
    b.food = String(v('lp-f') || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const m = s.match(/^(.*?)\s*[x×]?\s*(\d+)$/); return m ? { n: m[1].trim(), q: +m[2] } : { n: s, q: 1 }; }); }
  tl(id, 'Sửa thông tin khách lẻ'); save(); render(true); c360(id); toast('Đã lưu');
}

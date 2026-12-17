/* ===== Vòng 8 (17/12, 15:57): việc rõ ràng, khách phụ trách, quy trình bàn giao Điều hành ===== */
// Quy trình mặc định: đã cọc thì bàn giao Điều hành, 1 việc có checklist cho Điều hành
const WF_OPS = { id: 'WF-5', name: 'Bàn giao Điều hành', when: 'Tài chính xác nhận cọc', mode: 'checklist', who: 'Điều hành', steps: [
  { t: 'Nhận phiếu đoàn: ngày, sĩ số, chương trình, yêu cầu riêng', due: 1, who: 'Điều hành' },
  { t: 'Xếp khu, trạm và giờ từng nhóm', due: 3, who: 'Điều hành' },
  { t: 'Phân hoạt náo viên theo sĩ số', due: 3, who: 'Điều hành' },
  { t: 'Báo bếp số suất, món kiêng, dị ứng', due: 3, who: 'Điều hành' },
  { t: 'Chuẩn bị vật tư workshop, đồ bà ba', due: 5, who: 'Điều hành' },
  { t: 'Gửi lịch hoạt động chốt cho Sale gửi khách (D-3)', due: 5, who: 'Điều hành' },
  { t: 'Brief ca sáng ngày đón (D-1)', due: 7, who: 'Điều hành' }] };
CFG0.workflows.push(WF_OPS);
WHO_OPTS.push('Quầy');
function runWfOps(cid, trig) {
  const c = cust(cid); if (!c) return;
  (S.cfg.workflows || []).filter((w) => w.when === trig).forEach((w) => {
    const b = S.data.bookings.filter((x) => x.cid === cid && x.st !== 'huy').sort((p, q) => p.date < q.date ? -1 : 1)[0];
    const qq = S.data.quotes.filter((q) => q.cid === cid && !/Đã thay/.test(q.state)).sort((x, y) => y.v - x.v)[0];
    const brief = b ? `${dd(b.date)} · ${b.slot} · ${b.kids} ${segOf(c) === 'khach' ? 'khách' : 'bé'} + ${b.adults} người lớn · ${b.prog}${b.special ? ' · Lưu ý: ' + b.special : ''}${qq ? ' · Báo giá ' + qq.id + ' v' + qq.v : ''}` : '';
    const dept = w.who === 'Chị (Tài chính)' ? 'Tài chính' : w.who === 'Điều hành' ? 'Điều hành' : w.who === 'Quầy' ? 'Quầy' : 'Sale';
    if (w.mode === 'checklist') { const t = addTask('wf:' + w.id + ':' + cid, cid, w.name + ' · ' + c.name, Math.min(...w.steps.map((s) => +s.due || 0)), w.name, dept, w.steps.map((s) => ({ name: s.t, done: false }))); if (w.who && w.who !== 'Người phụ trách') t.who = w.who; t.note = brief; }
    else w.steps.forEach((s, i) => { const t = addTask('wf:' + w.id + ':' + cid + ':' + i, cid, s.t, +s.due || 0, w.name, s.who === 'Chị (Tài chính)' ? 'Tài chính' : s.who === 'Điều hành' ? 'Điều hành' : 'Sale'); if (s.who && s.who !== 'Người phụ trách') t.who = s.who; t.note = brief; });
    tl(cid, 'Quy trình "' + w.name + '" tạo việc cho ' + (w.who || 'người phụ trách')); toast('Quy trình "' + w.name + '" đã tạo việc cho ' + (w.who || 'người phụ trách'));
  });
}
{ const _rw = runWf; runWf = (cid, st, skip) => { if ((S.cfg.workflows || []).some((w) => w.when === st && w.who)) return runWfOps(cid, st); return _rw(cid, st, skip); }; }
{ const _fo = finOk; finOk = (tid) => { const t = S.data.tasks.find((x) => x.id === tid); _fo(tid); if (t) { runWfOps(t.cid, 'Tài chính xác nhận cọc'); save(); render(true); } }; }
// Quy trình: chọn ai nhận cả việc (khi gom 1 việc có checklist)
{ const _dw = drawWf; drawWf = () => { _dw(); const sel = $('#wf-m'); if (!sel) return; sel.closest('label').insertAdjacentHTML('afterend', `<label>Giao cả việc cho<select id="wf-who">${['Người phụ trách', ...WHO_OPTS.filter((x) => x !== 'Người phụ trách')].map((o) => `<option ${o === (S._wf.who || 'Người phụ trách') ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`); }; }
{ const _wc = wfCollect; wfCollect = () => { _wc(); const x = $('#wf-who'); if (x) S._wf.who = x.value === 'Người phụ trách' ? '' : x.value; }; }
{ const _q = V.quytrinh; V.quytrinh = () => _q().replace('<div class="note">Mỗi quy trình: khi khách đổi sang một tình trạng thì máy tự tạo việc.', '<div class="note">Mỗi quy trình: khi khách đổi sang một tình trạng (hoặc Tài chính xác nhận cọc) thì máy tự tạo việc trong Task OS, đúng bộ phận, gắn Mã khách. Ví dụ "Bàn giao Điều hành": trường đã cọc thì Điều hành nhận 1 việc có checklist và phiếu đoàn.'); }
{ const _q2 = V.quytrinh; V.quytrinh = () => { let h = _q2(); (S.cfg.workflows || []).forEach((w) => { if (w.who) h = h.replace(`<span class="chip brand">Khi: ${esc(w.when)}</span>`, `<span class="chip brand">Khi: ${esc(w.when)}</span> <span class="chip blue">Giao: ${esc(w.who)}</span>`); }); return h; }; }

// Việc cần làm: hiện rõ việc gì, vì sao, phiếu đoàn; bấm Sửa để chỉnh
{ const _li = itemLi; itemLi = (x) => { let h = _li(x); if (x[0] !== 't') return h; const o = x[1];
  const extra = `${o.note ? `<div class="s tnote">📋 ${esc(o.note)}</div>` : ''}<div class="s muted">Vì sao: ${esc(o.src || 'Thêm tay')}${o.dept && o.dept !== 'Sale' ? ' · Bộ phận ' + esc(o.dept) : ''}</div>`;
  h = h.replace(/(<div class="s">[^]*?<\/div>)/, (m) => m + extra);
  return h.replace(/(<button class="btn sm (?:ghost|sun)" data-(?:done|finok)=)/, `<button class="btn sm ghost" data-tedit="${esc(o.id)}">✎ Sửa</button>$1`); }; }
function taskEdit(id) { const t = S.data.tasks.find((x) => x.id === id); if (!t) return;
  const ppl = [...new Set([...S.cfg.salesTeam.map((m) => m.name), 'CS Linh', 'Chị (Tài chính)', 'Điều hành', 'Quầy', t.who])];
  modal('Sửa việc', `<div class="fg"><label>Việc cần làm<input id="te-t" value="${esc(t.text)}"></label><label>Người làm<select id="te-w">${ppl.map((p) => `<option ${p === t.who ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label><label>Hạn<input type="date" id="te-d" value="${esc(t.due)}"></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Ghi chú, phiếu đoàn<textarea id="te-n">${esc(t.note || '')}</textarea></label>
    ${t.check ? `<div class="sec"><b>Checklist</b>${t.check.map((c, i) => `<div class="wfrow"><input type="checkbox" class="te-cd" ${c.done ? 'checked' : ''} aria-label="Xong bước ${i + 1}" style="width:auto"><input class="te-c" value="${esc(c.name)}"><button class="btn sm ghost" data-term="${i}" aria-label="Bỏ bước">✕</button></div>`).join('')}<button class="btn sm ghost" data-teadd="1" style="margin-top:6px">＋ Thêm bước</button></div>` : ''}
    <p class="sm muted">Lưu là sửa dòng việc trong Task OS · Bảng việc (cột Ghi chú giữ checklist).</p>`, `<button class="btn sun" data-tesave="${esc(t.id)}">Lưu</button>`); S._te = id; }
function teCollect(t) { t.text = $('#te-t').value.trim() || t.text; t.who = $('#te-w').value; t.due = $('#te-d').value || t.due; t.note = $('#te-n').value.trim();
  if (t.check) { const ns = [...document.querySelectorAll('.te-c')], ds = [...document.querySelectorAll('.te-cd')]; t.check = ns.map((n, i) => ({ name: n.value.trim(), done: ds[i].checked })).filter((c) => c.name); if (t.check.length && t.check.every((c) => c.done)) t.done = true; } }

// Khách phụ trách: ai đang giữ khách nào, tình trạng ra sao, sửa ngay
function mineBody(r) { const cs = r.map((x) => x[1]), owners = [...new Set(cs.map((c) => c.owner))];
  const allOwners = [...new Set(S.data.customers.map((c) => c.owner).concat(S.cfg.salesTeam.map((x) => x.name), ['CS Linh', 'Chưa giao']))];
  return owners.map((w) => { const mine = cs.filter((c) => c.owner === w); return `<div class="whog"><div class="whoh"><b>${esc(w)}</b><span class="sm muted">${mine.length} khách · ${SEGS.map(([g, l]) => { const n = mine.filter((c) => segOf(c) === g).length; return n ? n + ' ' + l.toLowerCase() : ''; }).filter(Boolean).join(' · ')}</span></div>
    <div class="scroll"><table class="stack"><thead><tr><th>Khách</th><th>Tình trạng</th><th>Phụ trách</th><th></th></tr></thead><tbody>${mine.map((c) => `<tr><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.next || '')}${c.nextDate ? ' · ' + rel(c.nextDate) : ''}</div></td><td>${stageSel(c)}</td><td>${isBoss() ? `<select data-own="${esc(c.id)}" aria-label="Người phụ trách">${allOwners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td><td><button class="btn sm ghost" data-c="${esc(c.id)}">${c.ws === 'le' ? '✎ Sửa thông tin' : 'Mở hồ sơ'}</button></td></tr>`).join('')}</tbody></table></div></div>`; }).join('') || '<p class="muted">Chưa có khách.</p>'; }

{ const _b = boot; boot = (saved) => { _b(saved); if (!(S.cfg.workflows || []).some((w) => w.id === 'WF-5')) S.cfg.workflows.push(clone(WF_OPS)); render(); }; }

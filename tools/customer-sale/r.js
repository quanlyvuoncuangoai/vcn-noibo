/* ===== Vòng 11 (16:11): Quy trình chung Sale + Vận hành, dạng bảng, bấm vào tạo việc ===== */
const WF_DEPT = { 'WF-1': 'Sale', 'WF-2': 'Sale', 'WF-3': 'Sale', 'WF-4': 'Tài chính', 'WF-5': 'Vận hành' };
const WF_LE = { id: 'WF-6', name: 'Đón khách lẻ tại Vườn', when: '', dept: 'Vận hành', mode: 'checklist', who: 'Quầy', use: 'Khi khách lẻ tới quầy. Quầy hoặc chị bấm tạo việc, giao người trực.', steps: [
  { t: 'Quét QR vé, check-in ở trang Quầy', due: 0, who: 'Quầy' }, { t: 'Báo bếp món khách đặt trước', due: 0, who: 'Quầy' }, { t: 'Dẫn khách vào khu, giới thiệu trạm và giờ hoạt động', due: 0, who: 'Quầy' }, { t: 'Nhắc giờ ăn, giờ workshop', due: 0, who: 'Quầy' }, { t: 'Xin khách đánh giá khi về', due: 0, who: 'Quầy' }] };
CFG0.workflows.push(WF_LE);
const DEPTS = ['Sale', 'Vận hành', 'Tài chính', 'Marketing', 'Sản phẩm', 'Nhân sự', 'Chung'];
const wfDept = (w) => w.dept || WF_DEPT[w.id] || 'Sale';
const wfWhen = (w) => w.when ? (w.when === 'Tài chính xác nhận cọc' ? 'Tài chính xác nhận cọc' : 'Khách đổi sang "' + w.when + '"') : 'Tạo tay khi cần';
V.quytrinh = () => { const F = S.wfF || '', ws = (S.cfg.workflows || []).filter((w) => !F || wfDept(w) === F);
  return `<div class="note">Quy trình chung, dùng cho cả Phòng Sale và Phòng Vận hành. Có quy trình máy tự tạo việc khi khách đổi tình trạng, có quy trình chị hoặc trưởng ca bấm tạo tay. Bấm vào một dòng để xem dùng khi nào, có những bước gì, và tạo việc giao cho người tiếp theo.</div>
  <div class="kbar"><label>Bộ phận<select data-wff="1"><option value="">Tất cả</option>${DEPTS.map((d) => `<option ${F === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label><span style="flex:1"></span>${isBoss() ? '<button class="btn sun" data-wfedit="new">＋ Tạo quy trình</button>' : ''}</div>
  <div class="card scroll"><table class="stack wftable"><thead><tr><th>Quy trình</th><th>Dùng khi</th><th>Bộ phận</th><th>Giao cho</th><th>Số bước</th></tr></thead><tbody>${ws.map((w) => `<tr class="click" data-wfview="${esc(w.id)}" tabindex="0" style="cursor:pointer"><td><b>${esc(w.name)}</b></td><td>${esc(wfWhen(w))}</td><td><span class="chip ${wfDept(w) === 'Vận hành' ? 'green' : wfDept(w) === 'Tài chính' ? 'blue' : 'brand'}">${esc(wfDept(w))}</span></td><td>${esc(w.who || 'Người phụ trách khách')}</td><td>${w.steps.length} bước ›</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Chưa có quy trình.</td></tr>'}</tbody></table></div>
  <p class="sm muted">Bản thật: bảng này lưu một chỗ (tab Quy trình trong Task OS), Phòng Sale và Phòng Vận hành trên noibo cùng đọc.</p>`; };
function wfView(id) { const w = S.cfg.workflows.find((x) => x.id === id); if (!w) return;
  const cs = S.data.customers.filter((c) => !/Không tiếp tục/.test(c.stage));
  const ppl = [...new Set([...S.cfg.salesTeam.map((m) => m.name), 'CS Linh', 'Điều hành', 'Quầy', 'Chị (Tài chính)'])];
  modal(w.name, `<div class="wfmeta"><div><span>Dùng khi</span><b>${esc(wfWhen(w))}</b></div><div><span>Bộ phận</span><b>${esc(wfDept(w))}</b></div><div><span>Giao cho</span><b>${esc(w.who || 'Người phụ trách khách')}</b></div></div>
    ${w.use ? `<p class="sm">${esc(w.use)}</p>` : ''}<ol class="wfsteps">${w.steps.map((s) => `<li><span>${esc(s.t)}</span><span class="sm muted">${esc(s.who || 'Người phụ trách')} · sau ${+s.due || 0} ngày</span></li>`).join('')}</ol>
    <div class="wfmk"><b>Tạo việc từ quy trình này</b><div class="fg"><label>Khách<select id="wv-c">${cs.map((c) => `<option value="${esc(c.id)}">${esc(segName(segOf(c)))} · ${esc(c.name)}</option>`).join('')}</select></label><label>Giao cho<select id="wv-w">${ppl.map((p) => `<option ${p === (w.who || '') ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label><label>Hạn<input type="date" id="wv-d" value="${D(Math.min(...w.steps.map((s) => +s.due || 0)))}"></label></div>
    <p class="sm muted">Người nhận thấy 1 việc có checklist ${w.steps.length} bước ở Hôm nay của họ và trong Task OS (gắn Mã khách).</p></div>`,
    `${isBoss() ? `<button class="btn ghost" data-wfedit="${esc(w.id)}">✎ Sửa quy trình</button>` : ''}<button class="btn sun" data-wfmake="${esc(w.id)}">Tạo việc</button>`); }
function wfMake(id) { const w = S.cfg.workflows.find((x) => x.id === id), cid = $('#wv-c').value, c = cust(cid), who = $('#wv-w').value, due = diff($('#wv-d').value || iso(T0));
  const dept = who === 'Chị (Tài chính)' ? 'Tài chính' : /Điều hành|Quầy/.test(who) ? 'Vận hành' : 'Sale';
  const b = S.data.bookings.filter((x) => x.cid === cid && x.st !== 'huy').sort((p, q) => p.date < q.date ? -1 : 1)[0];
  const t = addTask('wfm:' + w.id + ':' + cid + ':' + Date.now().toString(36), cid, w.name + ' · ' + c.name, due, 'Quy trình ' + w.name, dept, w.steps.map((s) => ({ name: s.t, done: false })));
  t.who = who; if (b) t.note = `${dd(b.date)} · ${b.slot} · ${b.kids} bé + ${b.adults} người lớn · ${b.prog}${(b.food || []).length ? ' · Món: ' + b.food.map((f) => f.n + ' × ' + f.q).join(', ') : ''}${b.special ? ' · Lưu ý: ' + b.special : ''}`;
  tl(cid, 'Tạo việc "' + w.name + '" giao ' + who); save(); closeLayer(); render(); toast('Đã giao "' + w.name + '" cho ' + who); }
{ const _dw = drawWf; drawWf = () => { _dw(); const w = S._wf, wsel = $('#wf-w'); if (!wsel) return;
  wsel.insertAdjacentHTML('afterbegin', `<option value="" ${!w.when ? 'selected' : ''}>Tạo tay khi cần</option>`); if (!w.when) wsel.value = '';
  wsel.closest('label').insertAdjacentHTML('afterend', `<label>Bộ phận<select id="wf-dept">${DEPTS.map((d) => `<option ${d === wfDept(w) ? 'selected' : ''}>${d}</option>`).join('')}</select></label><label style="grid-column:1/-1">Dùng khi nào (ghi cho người làm hiểu)<input id="wf-use" value="${esc(w.use || '')}"></label>`); }; }
{ const _wc = wfCollect; wfCollect = () => { _wc(); const d = $('#wf-dept'), u = $('#wf-use'); if (d) S._wf.dept = d.value; if (u) S._wf.use = u.value.trim(); }; }
{ const _b = boot; boot = (saved) => { _b(saved); if (!S.cfg.workflows.some((w) => w.id === 'WF-6')) S.cfg.workflows.push(clone(WF_LE)); S.cfg.workflows.forEach((w) => { if (!w.dept) w.dept = WF_DEPT[w.id] || 'Sale'; }); render(); }; }
for (const a of CFG0.access) if (a.views !== 'all' && !/quytrinh/.test(a.views)) a.views += ', quytrinh';
{ const _b = boot; boot = (saved) => { _b(saved); (S.cfg.access || []).forEach((a) => { if (a.views !== 'all' && !/quytrinh/.test(a.views)) a.views += ', quytrinh'; }); render(); }; }

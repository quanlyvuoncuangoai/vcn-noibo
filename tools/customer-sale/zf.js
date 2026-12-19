/* ===== 19/12 10:24 chị dặn: chủ quản bộ phận được sửa quy trình, cho chạy hoặc tạm dừng (w.off) =====
 * Chủ quản = người có quyền quytrinh_sua (chị tick ở Quản trị), sửa được quy trình thuộc bộ phận mình.
 * Quy trình tạm dừng: máy không tự tạo việc khi khách đổi tình trạng, không hiện ở ô "Theo quy trình" khi thêm việc. */
const ZF_DEPT = { 'Điều hành': 'Vận hành', 'Chăm vườn': 'Vận hành', 'Kho & mua hàng': 'Vận hành', 'Quản lý': 'Chung' };
const zfMyDepts = () => { if (typeof LIVE === 'undefined' || !LIVE.user) return null; if (LIVE.user.role === 'chi') return null;
  return (LIVE.user.perms || []).includes('quytrinh_sua') ? (LIVE.user.depts || []).map((d) => ZF_DEPT[d] || d) : []; };
const wfCan = (w) => { if (isBoss()) return true; const m = zfMyDepts(); return m === null || (!!w && m.includes(wfDept(w))); };
const wfCanAny = () => { if (isBoss()) return true; const m = zfMyDepts(); return m === null || m.length > 0; };
// Tạm dừng: bỏ quy trình đang dừng khi máy tự tạo việc
{ const _r = runWf; runWf = function (...a) { const all = S.cfg.workflows; S.cfg.workflows = (all || []).filter((w) => !w.off); try { return _r.apply(this, a); } finally { S.cfg.workflows = all; } }; }
{ const _r = runWfOps; runWfOps = function (...a) { const all = S.cfg.workflows; S.cfg.workflows = (all || []).filter((w) => !w.off); try { return _r.apply(this, a); } finally { S.cfg.workflows = all; } }; }
// Bảng quy trình: cột Chạy, nút tạo cho chủ quản
{ const _q = V.quytrinh; V.quytrinh = () => { let h = _q();
  if (!isBoss() && wfCanAny()) h = h.replace('<span style="flex:1"></span>', '<span style="flex:1"></span><button class="btn sun" data-wfedit="new">＋ Tạo quy trình</button>');
  h = h.replace('<th>Số bước</th></tr>', '<th>Số bước</th><th>Chạy</th></tr>');
  (S.cfg.workflows || []).forEach((w) => { const k = `data-wfview="${esc(w.id)}"`, i = h.indexOf(k); if (i < 0) return; const j = h.indexOf('</tr>', i); if (j < 0) return;
    h = h.slice(0, j) + `<td>${w.off ? '<span class="chip red">⏸ Tạm dừng</span>' : '<span class="chip green">▶ Đang chạy</span>'}</td>` + h.slice(j); });
  return h.replace('Quy trình lưu trên web: chị tạo, sửa;', 'Quy trình lưu trên web: chị và chủ quản từng bộ phận tạo, sửa, cho chạy hoặc tạm dừng;'); }; }
// Xem quy trình: nút Sửa, Tạm dừng / Cho chạy cho người được sửa; quy trình dừng thì không tạo việc
{ const _v = wfView; wfView = function (id) { _v(id); const w = (S.cfg.workflows || []).find((x) => x.id === id); if (!w) return;
  const foot = document.querySelector('.mbox > .row:last-child'); if (!foot) return;
  if (w.off) { const mk = foot.querySelector('[data-wfmake]'); if (mk) mk.remove(); const box = document.querySelector('.mbox .wfmk'); if (box) box.innerHTML = '<b>Quy trình đang tạm dừng</b><p class="sm muted">Máy không tự tạo việc, cũng không chọn được khi thêm việc. Chủ quản bấm "Cho chạy lại" để dùng tiếp.</p>'; }
  if (wfCan(w)) { if (!foot.querySelector('[data-wfedit]')) foot.insertAdjacentHTML('afterbegin', `<button class="btn ghost" data-wfedit="${esc(w.id)}">✎ Sửa quy trình</button>`);
    foot.insertAdjacentHTML('afterbegin', `<button class="btn ${w.off ? 'sun' : 'ghost'}" data-wfoff="${esc(w.id)}">${w.off ? '▶ Cho chạy lại' : '⏸ Tạm dừng'}</button>`); }
  const h3 = document.querySelector('.mbox h3'); if (h3) h3.insertAdjacentHTML('beforeend', w.off ? ' <span class="chip red">⏸ Tạm dừng</span>' : ' <span class="chip green">▶ Đang chạy</span>'); }; }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-wfoff]'); if (!b) return; e.preventDefault(); e.stopPropagation();
  const w = (S.cfg.workflows || []).find((x) => x.id === b.dataset.wfoff); if (!w || !wfCan(w)) return;
  w.off = !w.off; if (!w.off) delete w.off; save(); closeLayer(); render(); toast(w.off ? 'Đã tạm dừng "' + w.name + '"' : 'Quy trình "' + w.name + '" chạy lại'); }, true);
// Lưu lên web cho chủ quản (chị đã có ở x.js)
{ const _s = save; save = function () { const r = _s(); if (typeof LIVE !== 'undefined' && LIVE.csrf && xWfLoaded && !isBoss() && wfCanAny()) { const j = JSON.stringify(S.cfg.workflows || []);
  if (j !== xWfLast) { xWfLast = j; liveApi('workflows', { list: S.cfg.workflows }).then((x) => { if (Array.isArray(x.list)) { S.cfg.workflows = x.list; xWfLast = JSON.stringify(x.list); render(); } toast('Đã lưu quy trình lên web'); }).catch((err) => toast('Quy trình chưa lưu lên web: ' + err.message)); } } return r; }; }
// Thêm việc: bỏ quy trình đang tạm dừng khỏi ô chọn
{ const _m = addTaskModal; addTaskModal = function (...a) { const r = _m.apply(this, a); const s = $('#at-wf'); if (s) (S.cfg.workflows || []).filter((w) => w.off).forEach((w) => { const o = s.querySelector(`option[value="${CSS.escape(w.id)}"]`); if (o) o.remove(); }); return r; }; }

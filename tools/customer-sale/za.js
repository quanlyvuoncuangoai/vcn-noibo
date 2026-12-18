
// ===== Báo giá tự lưu nháp, có ô "Đoàn đang làm báo giá" để làm tiếp (chị dặn 18/12) =====
// Đang làm báo giá mà lỡ thoát ra (bấm sang trang khác, đóng máy, tải lại) thì không mất: cứ vài giây máy lưu nháp lên web.
let zaT = null, zaLast = '', zaDirty = false, zaQ = null;
const zaSig = (q) => JSON.stringify(Object.assign({}, q, { editedAt: 0, checked: 0 }));
function zaSaveNow() { clearTimeout(zaT); zaT = null; const q = S.q; if (!q || q.locked || !q.cid || !cust(q.cid) || !zaDirty) return;
  const sig = zaSig(q); if (sig === zaLast) return; zaLast = sig;
  q.editedAt = new Date().toISOString(); qStore(); save(); }
function zaSoon() { if (!S.q || S.q.locked) return; if (S.q !== zaQ) { zaQ = S.q; zaDirty = false; zaLast = zaSig(S.q); return; } clearTimeout(zaT); zaT = setTimeout(zaSaveNow, 2500); }
{ const _r = render; render = function (...a) { const out = _r.apply(this, a); zaSoon(); return out; }; }
// Chỉ lưu khi có sửa thật (gõ, chọn, bấm trong báo giá); mở xem không tính là sửa
const zaMark = (e) => { if (S.q && e.target.closest && e.target.closest('main') && !e.target.closest('[data-qclose],.drawer,.modal')) { if (S.q !== zaQ) { zaQ = S.q; zaLast = zaSig(S.q); } zaDirty = true; zaSoon(); } };
document.addEventListener('input', zaMark, true);
document.addEventListener('change', zaMark, true);
document.addEventListener('click', (e) => { if (e.target.closest('button,[data-q],[data-prog],input,select,label')) setTimeout(() => zaMark(e), 0); }, true);
// Rời báo giá (về danh sách, sang trang khác, đóng tab): lưu ngay
document.addEventListener('click', (e) => { if (S.q && e.target.closest('[data-qclose],[data-view],[data-seg],#tabs a,.segs button')) zaSaveNow(); }, true);
window.addEventListener('pagehide', () => zaSaveNow());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') zaSaveNow(); });

// Danh sách báo giá đang làm dở: bản nháp mới nhất của từng báo giá, chưa gửi khách
function zaDrafts() { const last = {};
  S.data.quotes.forEach((r) => { if (!last[r.id] || r.v > last[r.id].v) last[r.id] = r; });
  const mine = (r) => isBoss() || !r.by || r.by === me() || (cust(r.cid)?.owner === me());
  return Object.values(last).filter((r) => !r.locked && !/Đã gửi|Đã thay|Đã chốt|Huỷ|Hủy/.test(r.state || '') && cust(r.cid) && mine(r))
    .sort((a, b) => String(b.snap?.editedAt || b.savedAt || b.at || '').localeCompare(String(a.snap?.editedAt || a.savedAt || a.at || ''))); }
function zaWhen(r) { const t = r.snap?.editedAt; if (!t) return r.at ? dd(r.at) : ''; const d = new Date(t); return dd(iso(d)) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function zaBox(max) { const ds = zaDrafts(); if (!ds.length) return '';
  const row = (r) => { const c = cust(r.cid), q = r.snap || {}; return `<li><div class="body"><div class="t">${SEGICON[segOf(c)] || ''} <b>${esc(c.name)}</b></div><div class="s">${esc(r.id)} v${r.v}${+q.kids ? ' · ' + q.kids + ((q.tpl || 'Trường') === 'Trường' ? ' bé' : ' khách') : ''}${q.date ? ' · ngày ' + dd(q.date) : ''}${r.total ? ' · ' + vnd(r.total) : ''} · sửa ${esc(zaWhen(r))}</div></div><button class="btn sm sun" data-zaq="${esc(r.id)}" data-zav="${r.v}">Làm tiếp ›</button></li>`; };
  return `<div class="card zadr"><h2>📝 Đoàn đang làm báo giá · ${ds.length}<span class="r sm muted">tự lưu nháp, bấm Làm tiếp để mở lại</span></h2><ul class="list">${ds.slice(0, max).map(row).join('')}</ul>${ds.length > max ? `<p class="sm muted" style="margin:6px 0 0">Còn ${ds.length - max} báo giá nháp, xem ở trang Báo giá & đặt chỗ.</p>` : ''}</div>`; }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-zaq]'); if (!b) return; e.stopPropagation(); e.preventDefault(); zaSaveNow(); openQuote(b.dataset.zaq, +b.dataset.zav, false); }, true);
{ const _bg = V.baogia; V.baogia = () => { const h = _bg(); if (S.q) return `<div class="sm muted zasv">💾 Báo giá tự lưu nháp. Lỡ thoát ra thì vào ô "Đoàn đang làm báo giá" để làm tiếp.</div>` + h; return zaBox(20) + h; }; }
{ const _h = V.homnay; V.homnay = () => zaBox(5) + _h(); }

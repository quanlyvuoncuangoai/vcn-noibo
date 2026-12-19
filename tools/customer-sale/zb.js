
// ===== Đoàn sắp tới (Hôm nay) và khoá hồ sơ chốt đoàn (chị dặn 18/12) =====
// 19/12 chị chốt bộ 8 tên chung: khung chốt đoàn là bước 4–8 của hồ sơ khách
const ZB_STEPS = [['hd', 'Bước 4 · Cọc: Sale báo cọc', 'Sale'], ['coc', 'Bước 4 · Cọc: Tài chính nhận cọc', 'Tài chính'], ['cb', 'Bước 5 · Chuẩn bị', 'Vận hành'], ['ngay', 'Bước 6 · Ngày đón', 'Vận hành'],
  ['ky', 'Bước 6 · Cô ký biên bản', 'Cô'], ['tt', 'Bước 7 · Thu đủ', 'Vận hành, Tài chính'], ['csk', 'Bước 8 · Sale chăm sóc', 'Sale'], ['rv', 'Bước 8 · Cô review, kết thúc', 'Cô, Sale']];
S.cd = S.cd || { rows: {}, arch: {}, csrf: '' };
async function zbLoad() { if (!yLive()) return; try { const r = await fetch('chotdoan-api.php?op=list', { credentials: 'same-origin' }); const j = await r.json(); if (j.ok) S.cd = { rows: j.rows || {}, arch: j.arch || {}, csrf: j.csrf || '' }; } catch (e) { /* khung chưa chạy */ } }
const zbCur = (r) => { if (!r) return -1; const i = ZB_STEPS.findIndex(([k]) => !(r[k] && r[k].done)); return i < 0 ? 8 : i; };
function zbStep(cid) { const r = (S.cd.rows || {})[cid]; if (!r) return { n: -1, t: 'Chưa có phiếu cọc', todo: 'Sale tạo phiếu cọc', who: 'Sale', tone: 'red' };
  const i = zbCur(r); if (i >= 8) return { n: 8, t: 'Xong 8 bước', todo: 'Chị khoá hồ sơ', who: 'Chị', tone: 'green' };
  const [, t, who] = ZB_STEPS[i]; return { n: i, t: t, todo: t.replace(/^Bước \d · /, ''), who, tone: i < 2 ? 'amber' : 'blue' }; }

// ---- 1. Hôm nay: lịch tuần đoàn sắp tới (chị dặn 18/12 14:03: dạng lịch theo tuần). Bấm ngày xổ đoàn và việc cần làm ----
function zbUpcoming() { const wk = S.zbWk || 0, mon = addD(-((T0.getDay() + 6) % 7) + 7 * wk), days = [];
  for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(d.getDate() + i); days.push({ date: iso(d), doan: [], le: 0, leN: 0 }); }
  const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
  S.data.bookings.filter((b) => b.st !== 'huy' && vis(b) && byDate[b.date]).forEach((b) => { const c = cust(b.cid); if (!c) return; const d = byDate[b.date];
    if (segOf(c) === 'le') { d.le += 1; d.leN += (+b.kids || 0) + (+b.adults || 0); } else d.doan.push(b); });
  const tot = (d) => d.doan.reduce((a, b) => a + (+b.kids || 0) + (+b.adults || 0), 0);
  const WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], today = iso(T0);
  const nD = days.reduce((a, d) => a + d.doan.length, 0), nK = days.reduce((a, d) => a + tot(d), 0);
  const tasksOf = (cid) => S.data.tasks.filter((t) => t.cid === cid && !t.done).slice(0, 3);
  const detail = (d) => `<div class="zbl"><div class="zbdh">${WD[days.indexOf(d)]} ${dd(d.date)} · ${d.doan.length} đoàn, ${tot(d)} khách</div>${d.doan.map((b) => { const c = cust(b.cid), s = zbStep(b.cid), ts = tasksOf(b.cid);
      return `<div class="zbi"><div class="zbh"><a href="#" data-c="${esc(b.cid)}"><b>${SEGICON[segOf(c)]} ${esc(c.name)}</b></a> <span class="chip ${s.tone}">${esc(s.t)}</span></div>
        <div class="sm muted">${b.kids} ${segOf(c) === 'truong' ? 'bé' : 'khách'} · ${b.adults} người lớn · ${esc(b.prog || '')}${b.slot ? ' · ' + esc(b.slot) : ''} · Sale: ${esc(c.owner === AIO ? 'AI chăm sóc' : c.owner || 'chưa giao')}</div>
        <div class="sm">👉 Cần làm: <b>${esc(s.todo)}</b> <span class="muted">(${esc(s.who)})</span>${ts.length ? ' · ' + ts.map((t) => esc(t.text)).join(' · ') : ''}</div>
        ${b.special ? `<div class="yrq">📌 ${esc(b.special)}</div>` : ''}</div>`; }).join('')}${d.le ? `<div class="sm muted">🏡 ${d.le} đơn khách lẻ, ${d.leN} khách. <a href="#lich" data-zbday="${d.date}">Xem lịch ngày này ›</a></div>` : ''}${!d.doan.length && !d.le ? '<p class="sm muted">Ngày này chưa có khách.</p>' : ''}</div>`;
  const open = byDate[S.zbOpen];
  const lbl = wk === 0 ? 'Tuần này' : wk === 1 ? 'Tuần sau' : wk === -1 ? 'Tuần trước' : `${dd(days[0].date)} – ${dd(days[6].date)}`;
  return `<div class="card zbup"><h2>🗓️ Đoàn sắp tới · ${lbl}: ${nD} đoàn, ${nK} khách<span class="r"><span class="filters" style="margin:0"><button data-zbwk="-1" aria-label="Tuần trước">‹</button><button data-zbwk="0" class="${wk === 0 ? 'on' : ''}">Tuần này</button><button data-zbwk="1" aria-label="Tuần sau">›</button></span></span></h2>
    <div class="zbcal">${days.map((d, i) => `<div class="zbd click ${d.date === today ? 'td' : ''} ${d.date < today ? 'past' : ''} ${S.zbOpen === d.date ? 'on' : ''}" data-zbopen="${d.date}"><div class="zbdn"><b>${WD[i]}</b> ${dd(d.date)}</div>
      ${d.doan.map((b) => { const c = cust(b.cid), s = zbStep(b.cid); return `<div class="zbe ${s.tone}"><b>${esc(c.name)}</b><span>${(+b.kids || 0) + (+b.adults || 0)} khách${b.slot ? ' · ' + esc(b.slot) : ''}</span></div>`; }).join('')}
      ${d.le ? `<div class="zbe le">🏡 ${d.le} đơn lẻ · ${d.leN} khách</div>` : ''}${tot(d) ? `<div class="zbsum">${tot(d)} khách đoàn</div>` : ''}</div>`).join('')}</div>
    ${open ? detail(open) : '<p class="sm muted" style="margin:8px 0 0">Bấm vào một ngày để xem từng đoàn đang ở bước nào và cần làm gì. Bấm tên đoàn để mở hồ sơ.</p>'}</div>`; }
{ const _h = V.homnay; V.homnay = () => zbUpcoming() + _h(); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-zbwk],[data-zbopen],[data-zbday]'); if (!b || e.target.closest('[data-c]')) return; e.stopPropagation(); e.preventDefault(); const d = b.dataset;
  if (d.zbwk !== undefined) { S.zbWk = +d.zbwk === 0 ? 0 : (S.zbWk || 0) + +d.zbwk; S.zbOpen = ''; } else if (d.zbopen) S.zbOpen = S.zbOpen === d.zbopen ? '' : d.zbopen; else if (d.zbday) { S.calDay = d.zbday; S.calM = d.zbday.slice(0, 7) + '-01'; S.view = 'lich'; history.replaceState(null, '', '#lich'); }
  render(); }, true);

// ---- 2. Cô review xong là máy chủ tự khoá (ky.php, cd_archive); nút khoá tay chỉ còn cho chị khi lỡ chưa khoá; các lượt đã khoá xem lại được; trường quay lại thì tạo lượt mới ----
function zbArchive(cid) { const r = (S.cd.rows || {})[cid], arch = (S.cd.arch || {})[cid] || [], boss = isBoss(); let h = '';
  if (r && zbCur(r) >= 8) h += `<div class="zblock">✅ Đoàn đã xong đủ 8 bước. ${boss ? `<button class="btn sun" data-zblock="${esc(cid)}">🔒 Khoá hồ sơ lượt này</button><div class="sm muted">Thường cô review xong là hồ sơ tự khoá. Khoá rồi thì lượt này thành bản lưu; cần sửa thì chị bấm Mở lại để sửa. Trường đi lại thì tạo phiếu cọc mới là thành lượt chốt đoàn mới.</div>` : '<span class="sm">Chờ chị bấm khoá hồ sơ.</span>'}</div>`;
  if (arch.length) h += `<details class="zbarch"><summary>📁 Các lượt chốt đoàn đã khoá · ${arch.length}</summary>${arch.slice().reverse().map((a) => { const m = a.meta || {}, L = a.lock || {};
    return `<div class="zbar1"><div><b>Lượt ${L.round || ''}</b> · ${m.date ? dd(m.date) + '/' + String(m.date).slice(0, 4) : ''} · ${esc(m.prog || '')} · ${+m.kids || 0} bé${m.total ? ' · ' + vnd(+m.total) : ''}${a.com && a.com.rev ? ' · thu thực ' + vnd(+a.com.rev) : ''}</div>
      <div class="sm muted">Khoá ${esc(L.at || '')} · ${esc(L.by || '')}</div><ol class="sm">${ZB_STEPS.map(([k, t]) => `<li>${esc(t)}: ${a[k] && a[k].done ? '✓ ' + esc(a[k].by || '') + ' ' + esc(a[k].at || '') : '—'}</li>`).join('')}</ol></div>`; }).join('')}</details>`;
  if (!r && arch.length && boss) h += `<p class="sm"><button class="btn sm ghost" data-zbreopen="${esc(cid)}">✏️ Mở lại lượt ${arch.length} để sửa</button> <span class="muted">Chỉ chị sửa được lượt đã khoá. Sửa xong bấm Khoá lại.</span></p>`;
  if (!r && arch.length) h += `<p class="sm">Trường quay lại? <button class="btn sm sun" data-act="deposit" data-cid="${esc(cid)}">＋ Tạo phiếu cọc cho lượt mới</button></p>`;
  return h; }
// Nút Hoàn tất đơn đầu khung (chị dặn 18/12 14:12): thu đủ tiền (xong bước 6) là Sale hoặc chị bấm xong, khoá hồ sơ, không chờ cô review
function zbFinish(cid) { const r = (S.cd.rows || {})[cid]; if (!r) return ''; const i = zbCur(r);
  if (i >= 8) return '';
  if (i < 6) return `<div class="zbfin off"><button class="btn" disabled>✅ Hoàn tất đơn</button><span class="sm muted">Mở khi đã thu đủ tiền (xong bước 6). Đang ở bước ${i + 1}/8.</span></div>`;
  return `<div class="zbfin"><button class="btn sun" data-zbfin="${esc(cid)}">✅ Hoàn tất đơn</button><span class="sm">Đã thu đủ tiền. Bấm là xong đơn và khoá hồ sơ lượt này, không cần chờ cô review.</span></div>`; }
// Nút Hoàn tất đơn và các lượt đã khoá nằm trong bước 7, 8 của hồ sơ (zd.js)
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-zbreopen]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const cid = b.dataset.zbreopen; b.disabled = true;
  try { const r = await fetch('chotdoan-api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': S.cd.csrf || LIVE.csrf }, body: JSON.stringify({ op: 'reopen', cid }) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Lỗi'); tl(cid, 'Chị mở lại lượt chốt đoàn đã khoá để sửa'); await zbLoad(); if (window.ChotDoan && window.ChotDoan.reload) window.ChotDoan.reload(); c360(cid); toast('Đã mở lại, sửa xong bấm Khoá hồ sơ'); }
  catch (err) { b.disabled = false; toast('Chưa mở lại được: ' + err.message); } }, true);
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-zblock],[data-zbfin]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const fin = !!b.dataset.zbfin, cid = b.dataset.zblock || b.dataset.zbfin;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = fin ? 'Bấm lần nữa để hoàn tất (khoá hồ sơ)' : 'Bấm lần nữa để khoá (không sửa lại được)'; return; }
  b.disabled = true;
  try { const r = await fetch('chotdoan-api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': S.cd.csrf || LIVE.csrf }, body: JSON.stringify({ op: fin ? 'finish' : 'lock', cid }) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Lỗi');
    tl(cid, (fin ? 'Hoàn tất đơn, khoá hồ sơ lượt ' : 'Khoá hồ sơ chốt đoàn lượt ') + j.round); await zbLoad(); if (window.ChotDoan && window.ChotDoan.reload) window.ChotDoan.reload(); c360(cid); toast((fin ? 'Đã hoàn tất đơn, khoá hồ sơ lượt ' : 'Đã khoá hồ sơ lượt ') + j.round); }
  catch (err) { b.disabled = false; toast('Chưa khoá được: ' + err.message); } }, true);
{ const _b = boot; boot = async (x) => { await _b(x); await zbLoad(); render(); }; }

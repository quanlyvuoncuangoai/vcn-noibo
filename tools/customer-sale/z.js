
// ===== Checklist chốt đoàn chạy qua các phòng (chị dặn tối 17/12) =====
// Sale gửi hợp đồng, phiếu cọc → Tài chính xác nhận cọc → Sale gửi chính sách, hướng dẫn → Sale gửi phiếu đoàn sơ bộ cho Điều hành → Điều hành nhận.
const Z_STEPS = [
  { k: 'hd', t: 'Gửi hợp đồng và phiếu cọc cho trường', dept: 'Sale', re: /hợp đồng và phiếu cọc/i },
  { k: 'coc', t: 'Trường chuyển cọc, Tài chính xác nhận', dept: 'Tài chính', re: /chuyển cọc/i },
  { k: 'cs', t: 'Gửi chính sách, hướng dẫn, welcome pack', dept: 'Sale', re: /chính sách/i },
  { k: 'dh', t: 'Gửi phiếu đoàn sơ bộ cho Điều hành', dept: 'Sale → Điều hành', re: /Điều hành/i },
  { k: 'dhn', t: 'Điều hành nhận, chuẩn bị, chốt lại D-3', dept: 'Điều hành', re: /^$/ },
];
const Z_DH_CHECK = ['Nhận phiếu đoàn, đọc kỹ yêu cầu riêng, dị ứng', 'Xếp hoạt náo viên, người trực theo sĩ số', 'Chuẩn bị khu, vật tư từng hoạt động', 'Báo bếp thực đơn bé, suất thầy cô, món thêm', 'Gọi đầu mối chốt lại sĩ số, giờ đến (D-3)'];
const zRow = (cid) => (S.zFlow || {})[cid] || {};
const zLastQ = (cid) => { const r = S.data.quotes.filter((x) => x.cid === cid && !/Đã thay/.test(x.state || '')).sort((a, z) => z.v - a.v)[0]; return r ? { r, q: yQuoteOf(r) } : null; };
async function zSet(cid, step, body) { S.zFlow = S.zFlow || {}; const r = S.zFlow[cid] = S.zFlow[cid] || {}, s = r[step] = r[step] || {};
  if ('done' in body) Object.assign(s, { done: !!body.done, at: iso(T0), by: me() }); if (body.info) s.info = body.info;
  const st = Z_STEPS.find((x) => x.k === step); if (body.done && st) tickByName(cid, st.re);
  save(); if (!yLive()) return true;
  try { const j = await liveApi('closeFlow', Object.assign({ cid, step, name: (cust(cid) || {}).name || '' }, body)); S.zFlow[cid] = j.row || S.zFlow[cid]; return true; }
  catch (err) { toast('Chưa lưu được bước chốt đoàn: ' + err.message); return false; } }

// Phiếu đoàn sơ bộ cho Điều hành: lấy từ báo giá mới nhất
function zSheet(cid) { const c = cust(cid) || {}, lq = zLastQ(cid), q = lq && lq.q, k = q ? calc(q) : null, TR = !q || (q.tpl || 'Trường') === 'Trường';
  const b = S.data.bookings.find((x) => x.cid === cid && x.st !== 'huy'), date = q?.date || b?.date || '';
  const its = q && typeof qItems === 'function' ? qItems(q).filter((x) => +x.qty > 0) : [], acts = q ? yActs(q) : [];
  const aQty = q ? (typeof qAdultQty === 'function' ? qAdultQty(q) : +q.teachers || 0) : 0;
  const row = (a, v) => `<tr><td>${esc(a)}</td><td><b>${esc(v || '—')}</b></td></tr>`;
  const dep = zRow(cid).coc?.info || c.dep || null;
  return `<h4>Phiếu đoàn sơ bộ · gửi Điều hành</h4><div class="sm">${esc(c.id || '')}${lq ? ' · theo báo giá ' + esc(lq.r.id + ' bản ' + lq.r.v) : ''}</div>
    <table class="yinfo">${row('Đơn vị', c.name)}${row('Đầu mối', c.contact)}${row('Điện thoại', c.phone)}${row('Sale phụ trách', c.owner === AIO ? 'AI chăm sóc' : c.owner)}
    ${row('Ngày đến', date ? dd(date) + '/' + date.slice(0, 4) : 'Chưa chốt')}${row('Giờ', q ? [q.slot, q.from && q.to ? q.from + '–' + q.to : ''].filter(Boolean).join(' · ') : (b?.slot || ''))}
    ${row(TR ? 'Số bé' : 'Số khách', String(q ? +q.kids || 0 : b?.kids || 0))}${row(TR ? 'Thầy cô' : 'HDV, trưởng đoàn', String(aQty || b?.adults || 0))}${q && +q.parents ? row(TR ? 'Phụ huynh' : 'Trẻ em đi kèm', String(q.parents)) : ''}
    ${row(TR ? 'Khối lớp' : 'Đối tượng', q?.age)}${row('Chương trình', k ? k.name : b?.prog)}${q?.lang ? row('Ngôn ngữ', q.lang) : ''}${q?.diet ? row('Ăn uống', q.diet) : ''}
    ${row('Cọc', dep ? vnd(+dep.amt || 0) + (zRow(cid).coc?.done ? ' · Tài chính đã xác nhận' : ' · chờ Tài chính xác nhận') : 'Chưa có')}</table>
    ${acts.length ? `<h5>Hoạt động</h5><ol class="yacts">${acts.map((a) => `<li>${esc(a)}</li>`).join('')}</ol>` : ''}
    <h5>Bếp</h5><ul class="yacts">${TR && q?.kidMeal ? `<li>Thực đơn bé: <b>${esc(q.kidMeal)}</b> × ${+q.kids || 0}</li>` : ''}${aQty && q?.adultMeal ? `<li>${esc(q.adultMeal)} ${yMealSfx(q)} × ${aQty}</li>` : ''}${its.map((x) => `<li>${esc(x.name)} × ${esc(x.qty)} ${esc(x.unit || '')}</li>`).join('')}${!lq ? '<li>Chưa có báo giá, Sale bổ sung</li>' : !q ? '<li>Báo giá cũ chưa có chi tiết món, Sale mở báo giá kiểm lại</li>' : ''}</ul>
    ${(q?.special || b?.special) ? `<p class="yreq"><b>Yêu cầu riêng, dị ứng:</b> ${esc([q?.special, b?.special].filter(Boolean).join(' · '))}</p>` : ''}
    <h5>Điều hành chuẩn bị</h5><ol class="yacts">${Z_DH_CHECK.map((x) => `<li>☐ ${esc(x)}</li>`).join('')}</ol>`; }

// Khung chốt đoàn 8 bước dùng chung với Phòng Vận hành, Tài chính (assets/chotdoan.js, chotdoan-api.php). Chị chốt 18/12.
function zMeta(cid) { const c = cust(cid) || {}, lq = zLastQ(cid), q = lq && lq.q, k = q ? calc(q) : null;
  const b = S.data.bookings.find((x) => x.cid === cid && x.st !== 'huy');
  const aQty = q ? (typeof qAdultQty === 'function' ? qAdultQty(q) : +q.teachers || 0) : (b?.adults || 0);
  return { name: c.name || '', contact: c.contact || '', phone: c.phone || '', owner: c.owner === AIO ? 'AI chăm sóc' : (c.owner || ''),
    date: q?.date || b?.date || '', from: q?.from || '', to: q?.to || '', kids: q ? +q.kids || 0 : +b?.kids || 0, teachers: aQty,
    prog: k ? k.name : (b?.prog || ''), acts: q ? yActs(q).slice(0, 30) : [], total: lq ? (q ? calc(q).total : +lq.r.total || 0) : 0,
    special: [...new Set([q?.special, b?.special].map((x) => String(x || '').trim()).filter(Boolean))].join(' · '),
    kidMeal: q?.kidMeal || '', adultMeal: aQty && q?.adultMeal ? q.adultMeal : '', parents: q ? +q.parents || 0 : 0, diet: q?.diet || '',
    menu: q && typeof qItems === 'function' ? qItems(q).filter((x) => +x.qty > 0).slice(0, 30).map((x) => x.name + ' × ' + x.qty + (x.unit ? ' ' + x.unit : '')) : [], src: typeof zdSrc === 'function' ? zdSrc(c) : '', money: q && typeof zdMoneyTxt === 'function' ? zdMoneyTxt(q) : null,
    tiers: zTiers(q, k), free: q ? zFree(q) : null }; }
// Bậc giá và mức tặng suất của báo giá, để khung chốt đoàn tính lại tiền khi số bé đổi (29/12). [] là chương trình riêng, không có bậc.
const zTiers = (q, k) => (!q ? null : q.mode === 'preset' && k && k.p ? { 30: +k.p.p30 || 0, 50: +k.p.p50 || 0, 80: +k.p.p80 || 0, 120: +k.p.p120 || 0 } : []);
const zFree = (q) => ({ every: +R('mealFree') || 20, per: (q.offers || []).map((c) => S.cfg.offers.find((o) => o.code === c)).filter((o) => o && /suất/i.test(o.kind)).reduce((a, o) => a + (+o.val || 1), 0) || 1, ...(q.freeN !== '' && q.freeN != null ? { fixed: +q.freeN || 0 } : {}) });
function zLoadKit() { if (window.ChotDoan || document.getElementById('cdjs')) return; const s = document.createElement('script'); s.id = 'cdjs'; s.src = 'assets/chotdoan.js?v=20261229a'; document.head.appendChild(s); }
function zCard(cid) { const c = cust(cid); if (!c || c.ws !== 'doan') return '';
  const r = zRow(cid);
  const started = /Đồng ý đặt đoàn|Đã đến/.test(c.stage) || Object.keys(r).length || c.dep || S.data.tasks.some((t) => t.key === 'close:' + cid);
  if (!started) return '';
  if (!yLive()) return '<div class="card zflow"><h2>✅ Chốt đoàn</h2><p class="sm muted">Khung chốt đoàn 8 bước chỉ chạy trên noibo thật.</p></div>';
  zLoadKit();
  const hasDep = !!(r.coc?.info || c.dep);
  return `<div class="card zflow"><h2>✅ Chốt đoàn · 8 bước</h2>${hasDep ? '' : `<p class="sm">Khung mở khi có phiếu cọc. <button class="btn sm sun" data-act="deposit" data-cid="${esc(cid)}">Tạo phiếu cọc</button></p>`}
    <div data-chotdoan="${esc(cid)}" data-meta="${esc(JSON.stringify(zMeta(cid)))}"></div></div>`; }

// Khung chốt đoàn không còn là thẻ riêng: từng phần nằm trong các bước mũi tên của hồ sơ (zd.js, chị dặn 18/12 21:44)
function zRefresh(cid) { if (document.querySelector('.drawer')) c360(cid); render(true); }
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-zdone],[data-zundo],[data-zsheet]'); if (!b) return; e.stopPropagation(); e.preventDefault();
  const d = b.dataset, cid = d.zc || d.zsheet; const c = cust(cid); if (!c) return; b.disabled = true;
  if (d.zdone) { const st = Z_STEPS.find((x) => x.k === d.zdone); if (await zSet(cid, d.zdone, { done: true })) { tl(cid, 'Chốt đoàn: ' + st.t);
      if (d.zdone === 'coc') { const bk = S.data.bookings.find((x) => x.cid === cid && /giu|yc/.test(x.st)); if (bk) bk.dep = 'Đã cọc ' + vnd(+(zRow(cid).coc?.info?.amt || bk.depAmt || 0)); save(); }
      toast('Đã xong: ' + st.t); } zRefresh(cid); return; }
  if (d.zundo) { await zSet(cid, d.zundo, { done: false }); zRefresh(cid); return; }
  if (d.zsheet) { const code = 'PD-' + ymd() + '-' + String(c.id).replace(/[^A-Z0-9]/gi, '').slice(-6);
    const l = await ySaveDoc(cid, 'Phiếu đoàn', 'Phiếu đoàn sơ bộ cho Điều hành', code, { html: yDocHtml('Phiếu đoàn ' + c.name, zSheet(cid)) });
    const date = zLastQ(cid)?.q?.date || S.data.bookings.find((x) => x.cid === cid && x.st !== 'huy')?.date || '';
    const t = addTask('wf:dh:' + cid, cid, `Nhận đoàn ${c.name}${date ? ' · ' + dd(date) : ''}: đọc phiếu đoàn, chuẩn bị`, date ? Math.max(0, diff(date) - 3) : 2, 'Chốt đoàn', 'Điều hành', Z_DH_CHECK.map((x) => ({ name: x, done: false })));
    if (t) { t.who = 'Điều hành'; t.note = l && l.url !== '#' ? 'Phiếu đoàn: ' + location.origin + location.pathname.replace(/[^/]*$/, '') + l.url : ''; }
    await zSet(cid, 'dh', { done: true }); tl(cid, 'Gửi phiếu đoàn sơ bộ cho Điều hành' + (l && l.url !== '#' ? ' ' + location.origin + location.pathname.replace(/[^/]*$/, '') + l.url : ''));
    toast('Đã gửi phiếu đoàn cho Điều hành, có việc trong Task OS'); zRefresh(cid); } }, true);
// Phiếu cọc tạo xong: bước 1 có thông tin cọc (lưu trên web), việc Tài chính vào Task OS
{ const _d = doDeposit; doDeposit = function (cid) { const c = cust(cid), n = S.data.tasks.length; _d(cid); if (!c || !c.dep) return;
  const t = S.data.tasks.length > n ? S.data.tasks[S.data.tasks.length - 1] : null;
  // 19/12 chị dặn: không đẩy việc "Xác nhận đã nhận cọc" riêng (trước ghi Quản lý, đổ hết về chị); khung chốt đoàn đã giao Tài chính "Xác nhận tiền cọc đoàn" và việc đó tự xong khi Tài chính tích
  if (t && /^dep:/.test(t.key)) S.data.tasks.pop();
  zSet(cid, 'coc', { info: { code: c.dep.code, amt: c.dep.amt, due: c.dep.due, how: c.dep.how, note: c.dep.note || '' } }).then(() => { if (window.ChotDoan) window.ChotDoan.reload(); zRefresh(cid); }); }; }
{ const _b = boot; boot = async (x) => { await _b(x); if (!yLive()) return;
  try { const j = await liveApi('closeFlow'); S.zFlow = j.rows || {}; render(); } catch (err) { /* chỉ có trên máy */ } }; }

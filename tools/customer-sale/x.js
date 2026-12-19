/* ===== Đợt sửa 18/12 00:35: Sale phụ trách hiện trên từng khách, bếp khách lẻ, check-in, Bảng giá mở Product OS ===== */
const xOwners = () => [...new Set(S.cfg.salesTeam.map((m) => m.name).concat(S.data.customers.map((c) => c.owner)).filter((o) => o && isSaleOwner(o)))].concat([AIO]);
const xOwnName = (o) => !o || o === 'Chưa giao' ? 'Chưa giao' : o === AIO ? '🤖 AI chăm sóc' : o;
// Ô chọn Sale (chỉ chị) hoặc tên Sale + nút xin đổi (Sale khác)
const xOwnCell = (c) => {
  if (isBoss()) { const os = xOwners(); if (c.owner && !os.includes(c.owner)) os.unshift(c.owner);
    return `<label class="xown xstop"><span class="sm muted">Sale</span><select data-own="${esc(c.id)}" aria-label="Sale phụ trách ${esc(c.name)}">${(isSaleOwner(c.owner) || c.owner === AIO ? [] : ['Chưa giao']).concat(os).map((o) => `<option value="${esc(o)}" ${o === c.owner ? 'selected' : ''}>${esc(xOwnName(o))}</option>`).join('')}</select></label>`; }
  return `<span class="xown xstop"><span class="chip ${isSaleOwner(c.owner) ? 'blue' : ''}">👤 ${esc(xOwnName(c.owner))}</span><button type="button" class="btn sm ghost" data-xreq="${esc(c.id)}" title="Gửi chị yêu cầu đổi Sale">Xin đổi Sale</button></span>`;
};
{ const _li = itemLi; itemLi = (x) => { let h = _li(x); if (x[0] !== 'c' || S.view !== 'homnay') return h; const c = x[1];
  return h.replace(/<\/li>$/, xOwnCell(c) + '</li>'); }; }
function xReq(cid) { const c = cust(cid); if (!c) return;
  modal('Xin chị đổi Sale phụ trách', `<p class="sm">Khách <b>${esc(c.name)}</b> đang do <b>${esc(xOwnName(c.owner))}</b> phụ trách. Chỉ chị đổi được. Em gửi chị 1 việc "Chờ duyệt" để chị quyết.</p>
    <div class="fg"><label>Muốn giao cho<select id="xr-who">${xOwners().filter((o) => o !== c.owner).map((o) => `<option value="${esc(o)}">${esc(xOwnName(o))}</option>`).join('')}</select></label><label class="full">Vì sao<textarea id="xr-why" rows="2" placeholder="Ví dụ: khách quen của em, em đã gọi 2 lần"></textarea></label></div>`,
    `<button class="btn ghost" data-close="1">Huỷ</button><button class="btn sun" data-xreqgo="${esc(cid)}">Gửi chị</button>`); }
function xReqGo(cid) { const c = cust(cid), who = $('#xr-who').value, why = ($('#xr-why').value || '').trim();
  addTask('manual:req:own:' + cid + ':' + iso(T0), cid, `Duyệt đổi Sale phụ trách ${c.name}: ${xOwnName(c.owner)} → ${xOwnName(who)}${why ? ' (' + why + ')' : ''}`, 0, 'Sale xin đổi', 'Tài chính');
  tl(cid, me() + ' xin chị đổi Sale phụ trách sang ' + xOwnName(who)); save(); closeLayer(); render(); toast('Đã gửi chị yêu cầu đổi Sale'); }
document.addEventListener('click', (e) => { const s = e.target.closest('.xstop'); if (!s) return; e.stopPropagation();
  const b = e.target.closest('[data-xreq]'); if (b) { e.preventDefault(); xReq(b.dataset.xreq); } }, true);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-xreqgo]'); if (!b) return; e.stopPropagation(); xReqGo(b.dataset.xreqgo); }, true);

// Khách cũ cần chăm lại: cột "Đang chăm" ra trước, hiện cả khách chưa có ai chăm (chị thấy) để giao
{ const _k = V.khach; V.khach = () => { let h = _k(); const i = h.lastIndexOf('<div class="card scroll ksec sc-old">'); if (i < 0) return h;
  const who = S.ksale || '', q = (S.search || '').toLowerCase();
  const old = S.data.customers.filter((c) => c.ws === 'doan' && isOld(c) && !STOP(c) && inSeg(c) && (seeAll() || c.owner === me()) && (!who || c.owner === who) && (!S.kst || c.stage === S.kst) && (!q || (c.name + c.phone + c.id).toLowerCase().includes(q)));
  const last = (c) => S.data.bookings.filter((b) => b.cid === c.id && b.st === 'xong').map((b) => b.date).sort().pop() || c.last || '';
  const none = old.filter((c) => !isSaleOwner(c.owner)).length;
  const card = `<div class="card scroll ksec sc-old"><h2>♻️ Khách cũ cần chăm lại · ${old.length}${none && isBoss() ? ` <span class="chip red">${none} khách chưa có Sale chăm</span>` : ''}</h2><table class="stack"><thead><tr><th>Tên khách</th><th>Đang chăm</th><th>Lần đến gần nhất</th><th>Tình trạng</th></tr></thead><tbody>${old.sort((a, b) => (isSaleOwner(a.owner) ? 1 : 0) - (isSaleOwner(b.owner) ? 1 : 0)).map((c) => `<tr><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.next || '')}${c.nextDate ? ' · ' + rel(c.nextDate) : ''}</div></td><td>${isBoss() ? xOwnCell(c) : `<b>${esc(xOwnName(c.owner))}</b>`}</td><td>${last(c) ? dd(last(c)) : '—'}</td><td>${stageSel(c)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Không có khách cũ.</td></tr>'}</tbody></table></div>`;
  return h.slice(0, i) + card; }; }

// Lịch khách · Khách lẻ: bếp cộng dồn người và món, nút Check-in dưới nút Sửa
{ const _l = V.lich; V.lich = () => { let h = _l(); if (!/<div class="kitchen">/.test(h)) return h;
  const sel = S.data.bookings.filter((b) => vis(b) && b.st !== 'huy' && b.date === S.calDay && segOf(cust(b.cid)) === 'le');
  const ad = sel.reduce((a, b) => a + b.adults, 0), kd = sel.reduce((a, b) => a + b.kids, 0), food = {};
  sel.forEach((b) => (b.food || []).forEach((f) => (food[f.n] = (food[f.n] || 0) + f.q)));
  const fl = Object.entries(food).sort((a, b) => b[1] - a[1]), done = sel.filter((b) => b.st === 'xong').length;
  const box = `<div class="xkit"><div class="xkh">🍲 Bếp cần chuẩn bị cho <b>${ad} người lớn</b> và <b>${kd} bé</b> <span class="sm muted">· ${sel.length} đơn · đã check-in ${done}/${sel.length}</span></div>
    ${fl.length ? `<table class="stack xkt"><thead><tr><th>Món đặt trước</th><th>Số phần</th></tr></thead><tbody>${fl.map(([n, q]) => `<tr><td>${esc(n)}</td><td><b>${q}</b></td></tr>`).join('')}</tbody></table>` : '<p class="sm muted" style="margin:6px 0 0">Chưa có món đặt trước.</p>'}</div>`;
  h = h.replace(/<div class="kitchen">[^]*?<\/div>/, box);
  sel.forEach((b) => { const ci = b.st === 'xong' ? `<div class="sm" style="color:var(--green);margin-top:4px">✓ Đã đến${b.ci ? ' ' + esc(String(b.ci).slice(-5)) : ''}${b.ciBy ? ' · ' + esc(b.ciBy) : ''}</div>` : `<button class="btn sm sun xci" data-xci="${esc(b.id)}">✓ Check-in</button>`;
    h = h.replace(`<button class="btn sm ghost" data-bked="${esc(b.id)}">✎</button></td></tr>`, `<div class="xcol"><button class="btn sm ghost" data-bked="${esc(b.id)}">✎ Sửa</button>${ci}</div></td></tr>`); });
  return h; }; }
async function xCheckin(id) { const b = S.data.bookings.find((x) => x.id === id); if (!b || b.st === 'xong') return;
  const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const prev = { st: b.st, ci: b.ci, ciBy: b.ciBy };
  b.st = 'xong'; b.ci = dd(iso(now)) + ' ' + hm; b.ciBy = me(); const c = cust(b.cid); if (c) { c.stage = 'Đã đến Vườn'; tl(c.id, 'Check-in tại Vườn ' + hm); }
  save(); render();
  if (typeof LIVE !== 'undefined' && LIVE.csrf) { try { await liveApi('checkin', { code: id }); toast('Đã check-in ' + (c ? c.name : id) + ', lưu Sales OS · Đặt vé Web'); }
    catch (err) { Object.assign(b, prev); save(); render(); toast('Chưa check-in được: ' + err.message); } }
  else toast('Đã check-in ' + (c ? c.name : id)); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-xci]'); if (!b) return; e.stopPropagation(); e.preventDefault(); b.disabled = true; xCheckin(b.dataset.xci); }, true);

// Bảng giá sản phẩm: chị bấm tên món để mở đúng dòng trong Product OS · Master Bảng giá (sửa giá, cấu phần). Sale chỉ xem.
const X_PROW = {"Nông Dân Nhí":132,"Nếp Quê Cùng Ngoại":130,"Nghệ Nhân Nhí":131,"Hạt Mầm Xanh":119,"Nghệ Nhân Nhí · Lò lu Tương Bình Hiệp":47,"Nghệ Nhân Nhí · Sơn mài Tương Bình Hiệp":48,"Hành trình Tre Xanh":46,"Nông trại + ăn trưa + 2 workshop":133,"Bé trải nghiệm nửa ngày":87,"Suất ăn trưa giáo viên":144,"Combo gia đình 2+1 · Về thăm Ngoại mùa 12-03":55,"Combo gia đình 2+2 · Về thăm Ngoại mùa 12-03":56,"Về thăm Ngoại · vé trải nghiệm bé":150,"Tết Chợ quê · vé bé 3-10 tuổi":92,"Tết Chợ quê · vé người lớn":93,"Tết Chợ quê · gia đình 2 lớn + 1 bé":90,"Tết Chợ quê · gia đình 2 lớn + 2 bé":91,"Vé tham quan · tặng nước sâm":149,"Vé trạm bắt cá":96,"Vé trạm làm gốm":97,"Combo ẩm thực 3 · Mâm quê nhỏ gà nướng":51,"Combo ẩm thực 4 · Mâm quê sum vầy gà nướng":52,"Combo ẩm thực 5 · Mâm quê nhỏ mẹt đồng quê":53,"Combo ẩm thực 6 · Mâm quê sum vầy mẹt đồng quê":54,"Cơm quê phần 1 người":23,"Cơm quê phần 2 người":24,"Gà nướng":116,"Cá lóc nướng trui":104,"Mẹt đồng quê":30,"Gỏi gà măng cụt nửa con":28,"Rau luộc/xào thập cẩm":139,"Cơm chiên":112,"Mì xào":128,"Cà phê sữa đá":41,"Cà phê đen đá":40,"Nước sâm tại vườn":42,"Trà tắc":44,"Soda tắc":43,"Nước suối":135,"Coca":107,"Bia Ken lon":35,"Làm gốm":200,"Bánh Ít":190,"Chậu rau tái chế":194,"Học làm diều + tô màu":195,"Vẽ túi vải, tô màu":98,"Thuê đồ bà ba":67,"Thuê võng":69,"Thuê bạt":65,"Thuê giường xếp":68,"Thuê dụng cụ hái trái cây":66,"Khăn tắm":63,"Áo mưa":57,"Phụ thu ăn uống":64};
const xProdUrl = (name) => PRODUCT_OS_URL + '#gid=923100031' + (X_PROW[name] ? '&range=A' + X_PROW[name] : '');
{ const _bg = V.banggia; V.banggia = () => { let h = _bg(); if (!isBoss()) return h;
  (S.cfg.catalog || PCAT).forEach((p) => { h = h.replace(`<b class="pn">${esc(p.name)}</b>`, `<a class="pn xpn" href="${xProdUrl(p.name)}" target="_blank" rel="noopener" title="Mở Product OS để sửa giá, cấu phần"><b>${esc(p.name)}</b> ↗</a>`); });
  return h.replace('<div class="pgrid">', '<p class="sm muted" style="margin:0 0 8px">Chị bấm tên món để mở đúng dòng trong Product OS (sửa giá bán, giá vốn, cấu phần). Sale chỉ xem, không bấm được.</p><div class="pgrid">'); }; }

// Lịch sử tư vấn: mỗi lần máy ghi vào hồ sơ khách (liên hệ, báo giá, giữ chỗ, hợp đồng, hẹn, đổi Sale…) thì gửi 1 dòng về Customer & Sales OS · Lịch sử tư vấn
const xWhat = (t) => /báo giá/i.test(t) ? 'Tạo, gửi báo giá' : /giữ chỗ|booking/i.test(t) ? 'Giữ chỗ' : /hợp đồng/i.test(t) ? 'Hồ sơ hợp đồng' : /cọc/i.test(t) ? 'Cọc'
  : /hẹn/i.test(t) ? 'Đặt lịch hẹn' : /check-in/i.test(t) ? 'Check-in' : /^\[|liên hệ|gọi|nhắn|zalo/i.test(t) ? 'Ghi nhận liên hệ' : /tình trạng|chốt/i.test(t) ? 'Đổi tình trạng'
  : /giao|phân bổ|chuyển|sale|AI/i.test(t) ? 'Đổi Sale phụ trách' : /việc|quy trình/i.test(t) ? 'Việc' : /sửa/i.test(t) ? 'Sửa thông tin' : 'Ghi chú';
{ const _tl = tl; tl = function (cid, t, link) { _tl(cid, t); const c = cust(cid); if (!c) return;
  const e = c.tl[c.tl.length - 1]; const url = link || (String(t).match(/https?:\/\/\S+/) || [''])[0]; if (url) e.link = url;
  if (typeof LIVE === 'undefined' || !LIVE.csrf) return;
  const kind = segName(segOf(c)) || '';
  liveApi('custLog', { cid: c.custId ? c.id + ' · ' + c.custId : c.id, name: c.name, kind, what: xWhat(String(t)), text: String(t), link: url }).catch((err) => toast('Chưa ghi được lịch sử tư vấn: ' + err.message)); }; }
// Đọc lại lịch sử đã ghi (tab Lịch sử tư vấn) vào hồ sơ từng khách
{ const _ld = liveData; liveData = function (d) { const r = _ld(d); const by = {}; r.customers.forEach((c) => (by[c.id] = c));
  (d.custlog || []).forEach((x) => { const id = String(x['Mã khách'] || '').split(' · ')[0]; const c = by[id]; if (!c) return; c.tl = c.tl || [];
    c.tl.push({ d: liso(x['Thời gian']), who: x['Người làm'] || '', t: (x['Việc đã làm'] ? x['Việc đã làm'] + ': ' : '') + (x['Nội dung'] || ''), link: x['Link'] || '' }); });
  r.customers.forEach((c) => { if (c.tl && c.tl.length > 1) c.tl.sort((a, b) => (a.d || '') < (b.d || '') ? -1 : (a.d || '') > (b.d || '') ? 1 : 0); if (c.tl && c.tl.length) c.last = c.last || c.tl[c.tl.length - 1].d; });
  return r; }; }

// Tủ báo giá: báo giá lưu trên web (mọi máy cùng thấy). Ô "Đã gửi báo giá", "Đang thương lượng" hiện luôn bản báo giá mới nhất để bấm mở.
const xLastQ = (cid) => S.data.quotes.filter((q) => q.cid === cid && !/Đã thay/.test(q.state)).sort((a, b) => b.v - a.v || (a.at < b.at ? 1 : -1))[0];
{ const _qs = qStore; qStore = function (state) { _qs(state); if (typeof LIVE === 'undefined' || !LIVE.csrf || !S.q) return;
  const r = S.data.quotes.find((x) => x.id === S.q.id && x.v === S.q.v); if (!r) return; const c = cust(r.cid);
  liveApi('quoteSave', { row: Object.assign({}, r, { owner: c ? c.owner : '', cname: c ? c.name : '' }) }).catch((err) => toast('Báo giá chưa lưu lên web: ' + err.message)); }; }
{ const _b = boot; boot = async (x) => { await _b(x); if (typeof LIVE === 'undefined' || !LIVE.csrf) return;
  try { const j = await liveApi('quotes'); const have = new Set(S.data.quotes.map((q) => q.id + '-v' + q.v));
    (j.rows || []).forEach((r) => { const k = r.id + '-v' + r.v, i = S.data.quotes.findIndex((q) => q.id + '-v' + q.v === k); if (i >= 0) S.data.quotes[i] = Object.assign(S.data.quotes[i], r); else S.data.quotes.push(r); });
    // bản chỉ có trên máy này thì đẩy lên tủ chung
    S.data.quotes.filter((q) => !(j.rows || []).some((r) => r.id === q.id && r.v === q.v)).forEach((r) => { const c = cust(r.cid); if (!c) return; /* bản mẫu cũ còn trên máy (khách không có thật): không đẩy lên */ liveApi('quoteSave', { row: Object.assign({}, r, { owner: c ? c.owner : '', cname: c ? c.name : '' }) }).catch(() => {}); });
    render(); } catch (err) { /* tủ báo giá chưa đọc được: giữ bản trên máy */ } }; }
{ const _li = itemLi; itemLi = (x) => { let h = _li(x); if (x[0] !== 'c' || S.view !== 'homnay') return h; const q = xLastQ(x[1].id); if (!q) return h;
  return h.replace(/<\/li>$/, `<button type="button" class="btn sm ghost xq" data-q="${esc(q.id)}" data-qv="${q.v}" title="Mở báo giá trong tủ báo giá">📄 ${esc(q.id)} v${q.v} · ${esc(q.state)}</button></li>`); }; }
// Tủ báo giá trong trang Báo giá & đặt chỗ: mọi báo giá, mới nhất trước
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); if (S.q) return h; const qs = S.data.quotes.filter((q) => vis(q) && !/Đã thay/.test(q.state)).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.v - a.v));
  return h + `<details class="card sec" style="margin-top:14px" ${S.xTu ? 'open' : ''}><summary style="cursor:pointer;font-weight:700" data-xtu="1">📁 Tủ báo giá · ${qs.length}</summary><p class="sm muted">Mọi báo giá đã lập, lưu trên web nên máy nào cũng thấy. Bấm để mở, tải ảnh gửi Zalo.</p>
    ${qs.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Báo giá</th><th>Khách</th><th>Tổng</th><th>Tình trạng</th><th>Ngày</th></tr></thead><tbody>${qs.map((q) => { const c = cust(q.cid); return `<tr class="click" data-q="${esc(q.id)}" data-qv="${q.v}" style="cursor:pointer"><td><b>${esc(q.id)} v${q.v}</b></td><td>${c ? segTag(c) + esc(c.name) : esc(q.cname || q.cid)}</td><td>${vnd(q.total)}</td><td>${chip(q.state, /Đã chốt/.test(q.state) ? 'green' : /Đã gửi/.test(q.state) ? 'blue' : 'amber')}</td><td>${dd(q.at)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Chưa có báo giá.</p>'}</details>`; }; }
document.addEventListener('click', (e) => { if (e.target.closest('[data-xtu]')) S.xTu = !S.xTu; }, true);

// Bảng báo giá dạng hình (PNG) để gửi Zalo: vẽ từ bản xem trước gửi khách
async function xQuoteImg() {
  qPreview(); await new Promise((r) => setTimeout(r, 50));
  const el = document.querySelector('.mbox .preview, .modal .preview'); if (!el) return toast('Chưa mở được bản xem trước');
  const W = 760, css = `*{box-sizing:border-box}div.p{font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#2b2420;background:#fffdf8;padding:28px 32px;width:${W}px}
    h4{margin:0 0 6px;font-size:22px;color:#6b3f1d}table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:7px 4px;border-bottom:1px solid #eadfcd}tr:last-child td{border-bottom:0;font-size:17px}
    .ft{margin-top:14px;padding-top:10px;border-top:2px solid #c99a5b;font-size:13px;color:#7a6b63}`;
  const body = el.innerHTML.replace(/<p style="font-size:13px;color:#7a6b63">[^]*?Bản xem trước[^<]*<\/p>/, '');
  const html = `<div xmlns="http://www.w3.org/1999/xhtml" class="p"><style>${css}</style>${body}<div class="ft">🌿 Vườn Của Ngoại · vuoncuangoai.com · Lập ngày ${dd(iso(T0))}/${iso(T0).slice(0, 4)}</div></div>`;
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:-9999px;top:0'; probe.innerHTML = `<div class="p" style="width:${W}px"><style>${css}</style>${body}<div class="ft">x</div></div>`; document.body.appendChild(probe);
  const H = Math.ceil(probe.firstChild.getBoundingClientRect().height) + 40; probe.remove();
  const xml = new XMLSerializer().serializeToString(new DOMParser().parseFromString(html, 'text/html').body.firstChild);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode().catch(() => {});
  const cv = document.createElement('canvas'), k = 2; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0);
  let url; try { url = cv.toDataURL('image/png'); } catch (err) { return toast('Máy này chưa tạo được ảnh, chị chụp màn hình bản xem trước giúp em'); }
  const name = `Bao-gia-${S.q.id}-v${S.q.v}.png`;
  const box = document.querySelector('.mbox .preview, .modal .preview');
  if (box) box.insertAdjacentHTML('afterend', `<div class="xqimg"><p class="sm"><b>Ảnh báo giá</b> (bấm giữ để lưu, hoặc bấm Tải ảnh)</p><img src="${url}" alt="Ảnh báo giá ${esc(S.q.id)}" style="max-width:100%;border:1px solid #eadfcd;border-radius:8px"><p><a class="btn sun" href="${url}" download="${esc(name)}">⬇ Tải ảnh ${esc(name)}</a></p></div>`);
  return url;
}
{ const _qd = qDo; qDo = function (a) { if (a === 'img') { _qd(a); xQuoteImg(); return; } return _qd(a); }; }

// Hỗ trợ & khiếu nại: đọc thật từ Customer & Sales OS, tách Đoàn / Khách lẻ
const CSOS = 'https://docs.google.com/spreadsheets/d/1DpPzYJsEtpEmTt31-FygK5CbzsD8qoVsQ6UlEqaZw7g/edit#gid=';
{ const _ld = liveData; liveData = function (d) { const r = _ld(d); r.support = d.support || null; return r; }; }
{ const _h = V.hotro; V.hotro = () => { const sp = S.data.support; if (!sp) return _h();
  const web = (typeof webOpen === 'function' ? webOpen() : []);
  const tab = S.seg === 'le' ? 'le' : S.seg ? 'doan' : (S.xhs || 'le');
  const open = (st) => !/đã phản hồi|đã đóng|đã xong|hoàn thành/i.test(st || '');
  const tbl = (head, rows) => `<div class="scroll"><table class="stack"><thead><tr>${head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${head.length}" class="muted">Chưa có dòng nào.</td></tr>`}</tbody></table></div>`;
  const lnk = (u, t) => /^https?:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t || 'Mở')} ↗</a>` : esc(t || '');
  const ai = (sp.ai || []).filter((x) => tab === 'le' ? /lẻ/i.test(x['Loại khách'] || '') : !/lẻ/i.test(x['Loại khách'] || '')).slice().reverse();
  const aiCard = `<div class="card sec"><h2>🤖 Báo cáo AI · ${ai.filter((x) => open(x['Trạng thái'])).length} đang mở<span class="r"><a class="btn sm ghost" href="${CSOS}2026121802" target="_blank" rel="noopener">Mở tab ↗</a></span></h2><p class="sm muted" style="margin-top:-6px">AI chăm khách ghi vào tab "Báo cáo AI" (Customer & Sales OS): khách hỏi gì khó, phàn nàn, cần người gọi lại.</p>
    ${tbl(['Thời gian', 'Khách', 'AI báo', 'Mức độ', 'Đề xuất', 'Trạng thái'], ai.map((x) => `<tr><td>${esc(x['Thời gian'])}</td><td><b>${esc(x['Tên khách'] || x['Mã khách'])}</b><div class="sm muted">${esc(x['Kênh'] || '')}</div></td><td>${esc(x['Nội dung AI báo'])} ${lnk(x['Link'])}</td><td>${esc(x['Mức độ'] || '')}</td><td class="sm">${esc(x['Đề xuất'] || '')}</td><td>${chip(x['Trạng thái'] || 'Mới', open(x['Trạng thái']) ? 'amber' : 'green')}${x['Người xử lý'] ? `<div class="sm muted">${esc(x['Người xử lý'])}</div>` : ''}</td></tr>`))}</div>`;
  let body;
  if (tab === 'le') {
    const cp = (sp.complaints || []).slice().sort((a, b) => (open(a['Trạng thái']) ? 0 : 1) - (open(b['Trạng thái']) ? 0 : 1));
    const fm = (sp.formLe || []).slice().reverse();
    const star = (v) => { const n = parseInt(v, 10); return n ? '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n)) : esc(v || ''); };
    body = `<div class="card sec"><h2>⚠️ Khiếu nại & phản hồi · ${cp.filter((x) => open(x['Trạng thái'])).length} đang mở / ${cp.length}<span class="r"><a class="btn sm ghost" href="${CSOS}291205162" target="_blank" rel="noopener">Mở tab ↗</a></span></h2>
      ${tbl(['Mã', 'Nguồn', 'Điểm', 'Nhóm', 'Tóm tắt', 'Ưu tiên', 'Trạng thái'], cp.map((x) => `<tr><td><b>${esc(x['Mã vụ'])}</b><div class="sm muted">${esc(x['Ngày/giờ ghi nhận'])}</div></td><td>${lnk(x['Link gốc'], x['Nguồn'])}</td><td>${esc(x['Điểm /5'] || '')}</td><td>${esc(x['Nhóm vấn đề'] || '')}</td><td>${esc(x['Tóm tắt'])}${x['Xử lý nội bộ / bằng chứng'] ? `<div class="sm muted">${esc(x['Xử lý nội bộ / bằng chứng'])}</div>` : ''}</td><td>${chip(x['Ưu tiên'] || '', /khẩn|cao/i.test(x['Ưu tiên'] || '') ? 'red' : '')}</td><td>${chip(x['Trạng thái'] || '', open(x['Trạng thái']) ? 'amber' : 'green')}</td></tr>`))}</div>
      <div class="card sec"><h2>📝 Form góp ý khách lẻ · ${fm.length}<span class="r"><a class="btn sm ghost" href="${CSOS}1135782298" target="_blank" rel="noopener">Mở tab ↗</a></span></h2>
      ${tbl(['Ngày gửi', 'Đánh giá', 'Thích nhất', 'Chưa hài lòng', 'Ngày ghé, mã đặt chỗ'], fm.map((x) => `<tr><td>${esc(x['Dấu thời gian'])}</td><td style="color:#c98a1b;white-space:nowrap">${star(x[Object.keys(x).find((k) => /bao nhiêu sao/.test(k))])}</td><td class="sm">${esc(x[Object.keys(x).find((k) => /thích điều gì/.test(k))] || '')}</td><td class="sm" style="color:var(--red)">${esc(x[Object.keys(x).find((k) => /chưa hài lòng/.test(k))] || '')}</td><td class="sm">${esc(x[Object.keys(x).find((k) => /ghé Vườn vào ngày/.test(k))] || '')}</td></tr>`))}</div>${aiCard}`;
  } else {
    const dn = (sp.doan || []).slice().reverse();
    body = `<div class="card sec"><h2>🏫 Góp ý của trường, rút kinh nghiệm sau đoàn · ${dn.length}<span class="r"><a class="btn sm ghost" href="${CSOS}1196256739" target="_blank" rel="noopener">Mở tab ↗</a></span></h2>
      ${tbl(['Ngày đoàn', 'Trường', 'Góp ý của trường', 'Vấn đề', 'Đề xuất sửa', 'Người xử lý', 'Trạng thái'], dn.map((x) => `<tr><td>${esc(x['Ngày đoàn'])}</td><td><b>${esc(x['Trường'])}</b><div class="sm muted">${esc(x['Booking ID'] || '')}</div></td><td class="sm">${esc(x['Góp ý của trường'] || '')}</td><td class="sm" style="color:var(--red)">${esc(x['Vấn đề và tình huống suýt xảy ra'] || '')}</td><td class="sm">${esc(x['Đề xuất sửa'] || '')}</td><td>${esc(x['Người xử lý'] || '')}</td><td>${chip(x['Trạng thái'] || 'Mới', open(x['Trạng thái']) ? 'amber' : 'green')}</td></tr>`))}
      <p class="sm muted" style="margin:6px 0 0">Form góp ý gửi trường (mail tự động hoặc Sale gửi): em chưa thấy tab trả lời form của trường trong Customer & Sales OS. Chị gửi em link form, em nối vào đây.</p></div>${aiCard}`;
  }
  const sw = S.seg ? '' : `<div class="qseg" role="group" aria-label="Loại khách"><button type="button" data-xhs="doan" class="${tab === 'doan' ? 'on' : ''}">👥 Đoàn (trường, đoàn khách)</button><button type="button" data-xhs="le" class="${tab === 'le' ? 'on' : ''}">🏡 Khách lẻ</button></div>`;
  return `${web.length ? `<div class="card sec"><h2>🌐 Yêu cầu từ website · ${web.length}</h2>${list(web.map((o) => ['w', o]))}</div>` : ''}${sw}${body}`; }; }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-xhs]'); if (!b) return; e.stopPropagation(); S.xhs = b.dataset.xhs; render(); }, true);

// Điều phối · Quyền Sale: chị tick từng Sale được xem trang nào, thấy SĐT, giá vốn, mở hồ sơ đầy đủ. Lưu trên web.
const XP_VIEWS = [['homnay', 'Hôm nay'], ['lich', 'Lịch khách'], ['khach', 'Khách & follow-up'], ['baogia', 'Báo giá & đặt chỗ'], ['banggia', 'Bảng giá sản phẩm'], ['sanpham', 'Bán sản phẩm'], ['hotro', 'Hỗ trợ & khiếu nại'], ['tailieu', 'Tài liệu tư vấn'], ['quytrinh', 'Quy trình'], ['hoahong', 'Hoa hồng']];
const XP_FLAGS = [['phone', 'Thấy số điện thoại'], ['cost', 'Thấy giá vốn, biên lời'], ['deep', 'Mở hồ sơ khách đầy đủ']];
const XP_DEF = { views: ['homnay', 'lich', 'khach', 'baogia', 'banggia', 'sanpham', 'hotro', 'tailieu', 'quytrinh', 'hoahong'], phone: true, cost: false, deep: true };
const xPerm = (n) => (S.salePerms || {})[n] || XP_DEF;
function xApplyPerm() { if (typeof LIVE === 'undefined' || !LIVE.user || LIVE.user.role === 'chi') return; const p = (S.salePerms || {})[LIVE.user.name]; if (!p) return;
  const a = S.cfg.access.find((x) => x.k === 'live'); if (!a || !a.who) return;
  a.views = p.views.join(', '); a.phone = p.phone ? 'Có' : 'Không'; a.cost = p.cost ? 'Có' : 'Không'; a.deep = p.deep ? 'Có' : 'Không';
  if (!p.views.includes(S.view)) S.view = p.views[0] || 'homnay'; }
{ const _b = boot; boot = async (x) => { await _b(x); if (typeof LIVE === 'undefined' || !LIVE.csrf) return;
  try { const j = await liveApi('salePerms'); S.salePerms = j.perms || {}; xApplyPerm(); render(); } catch (err) {} }; }
{ const _dp = V.dieuphoi; V.dieuphoi = () => { const q = S.dpTab === 'quyen'; if (q) S.dpTab = 'chuyen'; let h; try { h = _dp(); } finally { if (q) S.dpTab = 'quyen'; }
  const btn = `<button role="tab" data-dptab="quyen" class="${q ? 'on' : ''}" style="border-left-color:var(--brand)"><span class="ic">🔐</span><span><b>Quyền Sale</b><em>Tick từng Sale được xem gì</em></span></button>`;
  h = h.replace(/(<div class="qtabs sec" role="tablist">[^]*?)(<\/div>)/, `$1${btn}$2`);
  if (!q) return h;
  h = h.replace(/(<div class="qtabs sec" role="tablist">[^]*?<\/div>)[^]*$/, '$1').replace(/(data-dptab="chuyen" class=")on/, '$1');
  if (!isBoss()) return h + '<p class="muted">Chỉ chị chỉnh quyền Sale.</p>';
  const team = [...new Set(S.cfg.salesTeam.map((m) => m.name).filter(isSaleOwner))];
  return h + `<div class="card"><p class="sm muted" style="margin-top:0">Tick ô là Sale đó được dùng. Bỏ tick là ẩn trang đó với Sale. Điều phối chỉ chị thấy. Đây là quyền trong Phòng Sale; quyền đăng nhập noibo vẫn chỉnh ở Quản trị.</p>
    <div class="scroll"><table class="stack xperm"><thead><tr><th>Sale</th>${XP_VIEWS.concat(XP_FLAGS).map(([, l]) => `<th class="sm">${esc(l)}</th>`).join('')}</tr></thead><tbody>${team.map((n) => { const p = xPerm(n);
      return `<tr data-xpn="${esc(n)}"><td><b>${esc(n)}</b></td>${XP_VIEWS.map(([k, l]) => `<td><input type="checkbox" data-xpv="${k}" ${p.views.includes(k) ? 'checked' : ''} aria-label="${esc(n)}: ${esc(l)}" style="width:auto"></td>`).join('')}${XP_FLAGS.map(([k, l]) => `<td><input type="checkbox" data-xpf="${k}" ${p[k] ? 'checked' : ''} aria-label="${esc(n)}: ${esc(l)}" style="width:auto"></td>`).join('')}</tr>`; }).join('') || `<tr><td colspan="${XP_VIEWS.length + XP_FLAGS.length + 1}" class="muted">Chưa có Sale nào.</td></tr>`}</tbody></table></div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sun" data-xpsave="1">Lưu quyền Sale</button></div></div>`; }; }
async function xPermSave() { const perms = {};
  document.querySelectorAll('tr[data-xpn]').forEach((tr) => { const p = { views: [...tr.querySelectorAll('[data-xpv]')].filter((x) => x.checked).map((x) => x.dataset.xpv) };
    tr.querySelectorAll('[data-xpf]').forEach((x) => (p[x.dataset.xpf] = x.checked)); perms[tr.dataset.xpn] = p; });
  S.salePerms = perms; save();
  if (typeof LIVE !== 'undefined' && LIVE.csrf) { try { await liveApi('salePerms', { perms }); toast('Đã lưu quyền Sale. Sale tải lại trang là thấy.'); } catch (err) { toast('Chưa lưu được: ' + err.message); } }
  else toast('Đã lưu quyền Sale'); }
document.addEventListener('click', (e) => { if (!e.target.closest('[data-xpsave]')) return; e.stopPropagation(); xPermSave(); }, true);

// Quy trình: lưu trên web (chị tạo, mọi người cùng thấy), cột "Xong trong", tạo việc theo quy trình ngay ở Thêm việc
let xWfLoaded = false, xWfLast = '';
const xWfDays = (w) => Math.max(0, ...(w.steps || []).map((s) => +s.due || 0));
{ const _b = boot; boot = async (x) => { await _b(x); if (typeof LIVE === 'undefined' || !LIVE.csrf) return;
  try { const j = await liveApi('workflows'); if (Array.isArray(j.list) && j.list.length) S.cfg.workflows = j.list; xWfLast = JSON.stringify(S.cfg.workflows); xWfLoaded = true;
    if (!j.list && isBoss()) { liveApi('workflows', { list: S.cfg.workflows }).catch(() => {}); } render(); } catch (err) {} }; }
{ const _s = save; save = function () { const r = _s(); if (typeof LIVE !== 'undefined' && LIVE.csrf && xWfLoaded && isBoss()) { const j = JSON.stringify(S.cfg.workflows || []);
  if (j !== xWfLast) { xWfLast = j; liveApi('workflows', { list: S.cfg.workflows }).then(() => toast('Đã lưu quy trình lên web, mọi người cùng thấy')).catch((err) => toast('Quy trình chưa lưu lên web: ' + err.message)); } } return r; }; }
{ const _q = V.quytrinh; V.quytrinh = () => { let h = _q().replace('<th>Số bước</th>', '<th>Xong trong</th><th>Số bước</th>');
  (S.cfg.workflows || []).forEach((w) => { h = h.replace(new RegExp(`(data-wfview="${esc(w.id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^]*?)(<td>${w.steps.length} bước ›<\/td>)`), `$1<td>${xWfDays(w) ? xWfDays(w) + ' ngày' : 'Trong ngày'}</td>$2`); });
  return h.replace('Bản thật: bảng này lưu một chỗ (tab Quy trình trong Task OS), Phòng Sale và Phòng Vận hành trên noibo cùng đọc.', 'Quy trình lưu trên web: chị tạo, sửa; mọi phòng cùng thấy. Tạo việc từ quy trình thì checklist các bước nằm trong Ghi chú của việc ở Task OS, giao đúng bộ phận và người làm.'); }; }
{ const _m = addTaskModal; addTaskModal = function (cid) { _m(cid); const box = $('#at-t'); if (!box) return;
  const ws = S.cfg.workflows || [];
  box.closest('label').insertAdjacentHTML('beforebegin', `<label class="sm muted" style="display:block;margin-top:8px">Theo quy trình (không bắt buộc)<select id="at-wf"><option value="">Không, việc lẻ</option>${DEPTS.map((d) => { const g = ws.filter((w) => wfDept(w) === d); return g.length ? `<optgroup label="${esc(d)}">${g.map((w) => `<option value="${esc(w.id)}">${esc(w.name)} · ${w.steps.length} bước, ${xWfDays(w) ? xWfDays(w) + ' ngày' : 'trong ngày'}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label><div id="at-wfs" class="sm muted"></div>`); }; }
document.addEventListener('change', (e) => { if (e.target.id !== 'at-wf') return; const w = (S.cfg.workflows || []).find((x) => x.id === e.target.value), out = $('#at-wfs'); if (!w) { if (out) out.innerHTML = ''; return; }
  const c = cust($('#at-c').value); $('#at-t').value = w.name + (c ? ' · ' + c.name : ''); $('#at-d').value = D(xWfDays(w));
  const dp = wfDept(w) === 'Vận hành' ? 'Điều hành' : wfDept(w) === 'Tài chính' ? 'Tài chính' : 'Sale'; const sd = $('#at-dp'); if (sd && [...sd.options].some((o) => o.value === dp)) sd.value = dp;
  if (out) out.innerHTML = `Checklist ${w.steps.length} bước sẽ nằm trong Ghi chú của việc: <ol style="margin:4px 0 0 18px;padding:0">${w.steps.map((s) => `<li>${esc(s.t)} <span class="muted">· ${esc(s.who || 'người làm')} · sau ${+s.due || 0} ngày</span></li>`).join('')}</ol>`; }, true);
{ const _d = doAddTask; doAddTask = function () { const wf = $('#at-wf') && $('#at-wf').value, w = wf && (S.cfg.workflows || []).find((x) => x.id === wf); if (!w) return _d();
  const cid = $('#at-c').value, txt = $('#at-t').value.trim() || w.name; const t = addTask('wfm:' + w.id + ':' + cid + ':' + Date.now().toString(36), cid, txt, diff($('#at-d').value), 'Quy trình ' + w.name, $('#at-dp').value, w.steps.map((s) => ({ name: s.t, done: false })));
  t.who = $('#at-w').value; tl(cid, 'Tạo việc theo quy trình "' + w.name + '" giao ' + t.who); save(); closeLayer(); render(true); c360(cid); toast('Đã tạo việc theo quy trình ' + w.name); }; }

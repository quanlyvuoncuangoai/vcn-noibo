/* ===== Vòng 13b (17/12 17:09): báo giá chung trường + đoàn khách, món và dịch vụ dạng hàng ngang ===== */
// Danh mục lấy từ Product OS · 01_Master (giá bán, giá vốn kế hoạch) ngày 17/12. Món chưa có giá vốn để 0.
const QCAT = [
  ['Phụ huynh', 'VCN-PH-001', 'Vé phụ huynh đi cùng đoàn', 'người', 30000, 13628],
  ['Phụ huynh', 'VCN-PH-002', 'Suất ăn phụ huynh (Cơm quê 1 người)', 'suất', 129000, 75490],
  ['Món ăn', 'VCN-DV-018', 'Suất ăn trưa thầy cô thêm', 'suất', 69000, 45000],
  ['Món ăn', 'VCN-MA-018', 'Cơm quê phần 1 người', 'phần', 129000, 75490],
  ['Món ăn', 'VCN-MA-019', 'Cơm quê phần 2 người', 'phần', 239000, 143790],
  ['Món ăn', 'VCN-MA-010', 'Mẹt đồng quê', 'mẹt', 349000, 180000],
  ['Món ăn', 'VCN-MA-011', 'Gỏi gà măng cụt nửa con', 'nửa con', 349000, 178000],
  ['Món ăn', 'VCN-DV-010', 'Gà nướng', 'con', 350000, 150000],
  ['Món ăn', 'VCN-DV-009', 'Cá lóc nướng trui', 'phần', 350000, 156500],
  ['Món ăn', 'VCN-MA-008', 'Gà luộc nguyên con + cháo', 'con', 350000, 0],
  ['Món ăn', 'VCN-GO-043', 'Cơm chiên', 'phần', 129000, 65000],
  ['Món ăn', 'VCN-GO-042', 'Mì xào', 'phần', 129000, 85000],
  ['Món ăn', 'VCN-GO-037', 'Rau luộc/xào thập cẩm', 'hộp', 69000, 18000],
  ['Món ăn', 'VCN-MA-004', 'Khoai tây chiên', 'phần', 79000, 0],
  ['Món ăn', 'VCN-DV-025', 'Ăn xế thêm', 'suất', 15000, 8000],
  ['Nước uống', 'VCN-NU-001', 'Nước suối', 'chai', 10000, 2935],
  ['Nước uống', 'VCN-NU-016', 'Nước sâm lạnh', 'ly', 15000, 9500],
  ['Nước uống', 'VCN-NU-011', 'Trà tắc', 'ly', 20000, 0],
  ['Nước uống', 'VCN-NU-012', 'Nước chanh', 'ly', 20000, 0],
  ['Nước uống', 'VCN-NU-020', 'Đá me', 'ly', 25000, 5000],
  ['Nước uống', 'VCN-NU-018', 'Cà phê sữa', 'ly', 30000, 7000],
  ['Nước uống', 'VCN-NU-006', 'Coca', 'chai', 20000, 6218],
  ['Nước uống', 'VCN-NU-026', 'Bia Ken lon', 'lon', 25000, 17000],
  ['Kem, bánh kẹo', 'VCN-AV-004', 'Kem ly nhiều viên', 'ly', 15000, 0],
  ['Kem, bánh kẹo', 'VCN-AV-001', 'Kem Celano ốc quế', 'cây', 28000, 0],
  ['Kem, bánh kẹo', 'VCN-BK-001', 'Bánh kẹo tuổi thơ', 'phần', 5000, 1444],
  ['Trải nghiệm thêm', 'VCN-DV-033', 'Vé trạm làm gốm', 'vé', 59000, 0],
  ['Trải nghiệm thêm', 'VCN-DV-034', 'Vé trạm bắt cá', 'vé', 59000, 0],
  ['Trải nghiệm thêm', 'VCN-DV-051', 'Vẽ túi', 'túi', 20000, 0],
  ['Thuê đồ', 'VCN-DV-038', 'Thuê đồ bà ba', 'bộ', 30000, 0],
  ['Thuê đồ', 'VCN-DV-039', 'Thuê võng', 'cái', 30000, 0],
  ['Thuê đồ', 'VCN-DV-040', 'Thuê giường xếp', 'cái', 40000, 0],
  ['Thuê đồ', 'VCN-DV-045', 'Khăn lạnh', 'cái', 2000, 0],
  ['Thuê đồ', 'VCN-DV-046', 'Áo mưa', 'cái', 10000, 0],
].map(([g, code, name, unit, price, cost]) => ({ g, code, name, unit, price, cost }));
const SVC_OLD = () => (S.cfg.services || []).map((s) => ({ g: 'Xe, chụp ảnh, quà (giá VÍ DỤ)', code: '', name: s.name, unit: s.unit, price: +s.price, cost: +s.cost }));
const catAll = () => QCAT.concat(SVC_OLD().filter((s) => !QCAT.some((p) => p.name === s.name)));
// Món thầy cô theo Product OS (VCN-DV-018: 69.000đ, vốn 45.000đ). Thực đơn cô hiện có trên hệ thống.
const ADULT_MEALS = ['Thịt kho trứng', 'Cá kho tiêu', 'Thịt kho mắm ruốc', 'Cá nục kho', 'Cá kho thơm', 'Thịt kho tép', 'Gà kho sả'].map((name) => ({ name, price: 69000, cost: 45000 }));
// Gói đoàn khách: chỉ 2 chương trình chị có (giá ước tính, Phòng Product chỉnh sau)
const GROUP_PROGS2 = [
  { code: 'VCN-CT-DGMV-01', for: 'Đoàn khách', name: 'Đám giỗ miệt vườn', time: 'Cả ngày', perks: 'Giá ước tính, Phòng Product chỉnh sau', p30: 349000, p50: 349000, p80: 349000, p120: 349000, lo: 200000, hi: 200000, color: '#7a3b2e', nodisc: '' },
  { code: 'VCN-CT-VQCN-01', for: 'Đoàn khách', name: 'Về quê cùng Ngoại', time: 'Cả ngày', perks: 'Giá ước tính, Phòng Product chỉnh sau', p30: 299000, p50: 299000, p80: 299000, p120: 299000, lo: 150000, hi: 150000, color: '#2c5b86', nodisc: '' },
];
{ const _b = boot; boot = (saved) => { _b(saved); S.cfg.groupPrograms = clone(GROUP_PROGS2); S.cfg.adultMeals = clone(ADULT_MEALS); render(); }; }

const qItems = (q) => (q.items = q.items || []);
{ const _nq = newQuote; newQuote = (cid) => { const q = _nq(cid); q.parentPrice = 0; q.items = []; q.extraVnd = 0; q.depAmt = ''; q.adultMeal = ADULT_MEALS[0].name; return q; }; }
{ const _calc = calc; calc = (q) => { const pp = q.parentPrice; q.parentPrice = 0; let k; try { k = _calc(q); } finally { q.parentPrice = pp; }
  const its = qItems(q).filter((x) => +x.qty > 0);
  k.svcLines = its.map((x) => ({ k: x.name + (x.custom ? ' (mới)' : ''), v: +x.qty, unit: x.unit, sum: +x.price * +x.qty, cost: +x.cost * +x.qty }));
  k.svc = k.svcLines.reduce((a, s) => a + s.sum, 0);
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { cost: 0 };
  const svcCost = k.svcLines.reduce((a, s) => a + s.cost, 0), mealCost = (+q.teachers || 0) * (+am.cost || 0);
  k.costLo = (k.lo || 0) * (+q.kids || 0) + mealCost + svcCost; k.costHi = (k.hi || 0) * (+q.kids || 0) + mealCost + svcCost;
  const flat = q.offers.reduce((a, c) => { const o = S.cfg.offers.find((x) => x.code === c); return a + (o && /cả đoàn/i.test(o.kind) ? +o.val || 0 : 0); }, 0); k.offerOff += flat; k.prog -= flat;
  k.extraVnd = Math.max(0, +q.extraVnd || 0); k.prog -= k.extraVnd;
  k.total = k.prog + k.meals + k.svc; k.pre = Math.round(k.total / (1 + R('vat') / 100)); k.tax = k.total - k.pre;
  k.margin = k.pre ? (k.pre - k.costHi) / k.pre : 0; k.netU = (+q.kids || 0) ? k.prog / +q.kids : 0;
  k.depAuto = Math.round(k.total * R('deposit') / 100 / 1000) * 1000; k.dep = q.depAmt !== '' && q.depAmt !== undefined && q.depAmt !== null ? +q.depAmt : k.depAuto;
  return k; }; }
// Ưu đãi: chọn được khi đủ điều kiện; thiếu sĩ số thì nói rõ cần nhập số khách trước
{ const _ok = offerOk; offerOk = (o, q) => { const TR = (q.tpl || 'Trường') === 'Trường'; if (o.who === 'Đoàn trường' && !TR) return 'Chỉ cho đoàn trường'; if (o.who === 'Đoàn khách' && TR) return 'Chỉ cho đoàn khách'; if (o.who === 'Khách lẻ') return 'Chỉ cho khách lẻ'; if (/chỉ chị/i.test(o.need || '') && !isBoss()) return 'Chỉ chị áp mã này'; const r = _ok(o, q); if (/^Cần từ/.test(r) && !(+q.kids)) return 'Nhập số khách ở khối A trước'; return r; }; }

{ const _qv = quoteView; quoteView = () => { const q = S.q, TR = (q.tpl || 'Trường') === 'Trường', L = q.locked ? 'disabled' : '';
  let h = _qv(); const k = calc(q), am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { price: 0 };
  const aPrice = (q.adultPrice ?? '') !== '' ? +q.adultPrice : am.price, paid = Math.max(0, (+q.teachers || 0) - (k.free || 0));
  const cat = catAll(), groups = [...new Set(cat.map((c) => c.g))];
  const rows = qItems(q).map((x, i) => `<tr><td>${esc(x.name)}${x.custom ? ' <span class="chip amber">mới, chờ chị duyệt</span>' : ''}<div class="sm muted">${esc(x.code || 'Chưa có mã Product OS')}</div></td>
    <td><input type="number" min="0" class="qn" data-qit="${i}" data-f="qty" value="${esc(x.qty)}" ${L} aria-label="Số lượng ${esc(x.name)}"> <span class="sm muted">${esc(x.unit)}</span></td>
    <td>${x.custom ? `<input type="number" min="0" class="qp" data-qit="${i}" data-f="price" value="${esc(x.price)}" ${L} aria-label="Đơn giá">` : vnd(x.price)}</td><td><b>${vnd(x.price * x.qty)}</b></td>
    <td><button type="button" class="btn sm ghost" data-qitrm="${i}" ${L} aria-label="Bỏ dòng">✕</button></td></tr>`).join('');
  const C = `<details class="blk sec" open><summary>C · Món ăn và dịch vụ bổ sung</summary><div class="in">
    <div class="scroll"><table class="qtab"><thead><tr><th>Món, dịch vụ</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th><th></th></tr></thead><tbody>
    ${TR ? `<tr><td>Thực đơn học sinh <span class="sm muted">(gồm trong gói)</span></td><td colspan="3"><select id="q-kidMeal" data-q="kidMeal" ${L}>${S.cfg.kidMeals.map((m) => `<option ${q.kidMeal === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></td><td></td></tr>` : ''}
    <tr><td>Suất ${TR ? 'thầy cô' : 'HDV, trưởng đoàn'}<div class="row" style="gap:6px;margin-top:4px"><select id="q-adultMeal" data-q="adultMeal" ${L} style="width:auto">${S.cfg.adultMeals.map((m) => `<option value="${esc(m.name)}" ${q.adultMeal === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div></td>
      <td>${+q.teachers || 0} suất${k.free ? `<div class="sm muted">tặng ${k.free}, tính ${paid}</div>` : ''}</td><td><input type="number" min="0" class="qp" id="q-adultPrice" data-q="adultPrice" value="${esc(q.adultPrice ?? '')}" placeholder="${am.price}" ${L} aria-label="Giá suất"></td><td><b>${vnd(paid * aPrice)}</b></td><td></td></tr>
    ${rows}</tbody></table></div>
    <div class="qadd"><select id="q-additem" ${L} aria-label="Chọn món, dịch vụ"><option value="">＋ Chọn món, dịch vụ từ Product OS…</option>${groups.map((g) => `<optgroup label="${esc(g)}">${cat.filter((c) => c.g === g).map((c) => `<option value="${esc(c.name)}">${esc(c.name)} · ${vnd(c.price)}/${esc(c.unit)}</option>`).join('')}</optgroup>`).join('')}<option value="__new">✎ Dịch vụ khác (tự ghi tên, giá)…</option></select>
      <input type="number" min="1" id="q-addqty" value="${esc(S.qAddQty || (+q.kids || 1))}" ${L} aria-label="Số lượng" style="width:90px"><button type="button" class="btn sun sm" data-qitadd="1" ${L}>Thêm</button></div>
    ${S.qNewSvc ? `<div class="fg qnew"><label>Tên dịch vụ<input id="qn-name" placeholder="Múa lân, MC, xe 45 chỗ…"></label><label>Đơn vị<input id="qn-unit" value="lần"></label><label>Giá bán<input type="number" min="0" id="qn-price"></label><label>Giá vốn (nếu biết)<input type="number" min="0" id="qn-cost"></label><button type="button" class="btn sun sm" data-qitnew="1">Thêm vào báo giá</button></div><p class="sm muted">Dịch vụ mới sẽ báo chị duyệt ngay và ghi vào Product OS sau khi chị duyệt.</p>` : ''}
    <p class="sm muted" style="margin:6px 0 0">Phụ huynh đi cùng: thêm "Vé phụ huynh" và "Suất ăn phụ huynh" ở ô chọn. Giá lấy từ Product OS, không sửa ở đây.</p></div></details>`;
  h = h.replace(/<details class="blk sec" open><summary>C · [^]*?<\/details>/, C);
  // D: ưu đãi + giảm thêm % hoặc tiền, bỏ nút sửa mã
  const offs = S.cfg.offers.map((o) => ({ o, why: offerOk(o, q), on: q.offers.includes(o.code) }));
  const offRow = ({ o, why, on }) => `<label class="act" style="opacity:${why && !on ? .55 : 1}"><input type="checkbox" data-offer="${esc(o.code)}" ${on ? 'checked' : ''} ${(why && !on) || q.locked ? 'disabled' : ''} style="width:auto"><span style="flex:1"><b>${esc(o.name)}</b> <span class="sm muted">${esc(o.code)}</span><br><span class="sm">${esc(o.kind)}${o.val ? ' · ' + (/%/.test(o.kind) ? o.val + '%' : /mỗi bé/.test(o.kind) ? vnd(o.val) : o.val) : ''} · ${o.stack === 'Có' ? 'cộng dồn được' : 'không cộng dồn'}</span>${why ? `<br><span class="sm" style="color:var(--red)">Chưa áp được: ${esc(why)}</span>` : ''}</span></label>`;
  const okO = offs.filter((x) => !x.why || x.on), noO = offs.filter((x) => x.why && !x.on);
  const secD = `<details class="blk sec" open><summary>D · Ưu đãi, giảm thêm, cọc</summary><div class="in">
    ${okO.length ? okO.map(offRow).join('') : '<p class="sm muted" style="margin-top:0">Chưa có mã nào áp được cho đoàn này.</p>'}
    ${noO.length ? `<details class="sm"><summary style="cursor:pointer">${noO.length} mã chưa áp được (bấm xem lý do)</summary>${noO.map(offRow).join('')}</details>` : ''}
    <div class="fg" style="margin-top:10px"><label>Giảm thêm (%)<input type="number" min="0" max="30" id="q-extra" data-q="extra" value="${esc(q.extra || '')}" placeholder="0" ${L}></label>
      <label>Giảm thêm bằng tiền (đồng)<input type="number" min="0" step="1000" id="q-extraVnd" data-q="extraVnd" value="${esc(q.extraVnd || '')}" placeholder="0" ${L}></label>
      <label>Tiền cọc (đồng)<input type="number" min="0" step="100000" id="q-depAmt" data-q="depAmt" value="${esc(q.depAmt ?? '')}" placeholder="${k.depAuto}" ${L}></label>
      ${role().ref === 'Có' ? `<label>Người giới thiệu (nội bộ)<input id="q-referrer" data-q="referrer" value="${esc(q.referrer)}" ${L}></label>` : ''}</div>
    <p class="sm muted" style="margin:6px 0 0">Mã ưu đãi chị tạo ở Marketing OS, tab "Mã ưu đãi". Để trống ô cọc thì máy tính ${R('deposit')}% tổng.</p></div></details>`;
  h = h.replace(/<details class="blk sec" open><summary>D · [^]*?<\/details>\s*<\/div>(?=<div class="qsum">)/, secD + '</div>');
  h = h.replace(/(<tr><td>Chiết khấu thêm [^<]*<\/td><td>[^<]*<\/td><\/tr>)?(<tr><td>Suất ăn|<tr><td>Suất HDV)/, (m, a, b) => (a || '') + (k.extraVnd ? `<tr><td>Giảm thêm</td><td>−${vnd(k.extraVnd)}</td></tr>` : '') + b);
  h = h.replace(/<tr><td>Cọc [^<]*<\/td><td>[^<]*<\/td><\/tr>/, `<tr><td>Cọc${(q.depAmt ?? '') === '' ? ' ' + R('deposit') + '%' : ''}</td><td>${vnd(k.dep)}</td></tr><tr><td>Còn lại</td><td>${vnd(k.total - k.dep)}</td></tr>`);
  h = h.replace('<tr><td>Suất ăn thầy cô, phụ huynh', '<tr><td>Suất ăn thầy cô');
  return h; }; }

document.addEventListener('change', (e) => { const t = e.target; if (!S.q) return;
  if (t.id === 'q-additem') { if (t.value === '__new') { S.qNewSvc = true; t.value = ''; render(); setTimeout(() => $('#qn-name')?.focus(), 0); } return; }
  if (t.id === 'q-addqty') { S.qAddQty = +t.value; return; }
  if (t.id === 'q-depAmt') { e.stopPropagation(); S.q.depAmt = t.value === '' ? '' : +t.value; S.q.checked = null; render(); return; }
  if (t.dataset.qit !== undefined) { const x = qItems(S.q)[+t.dataset.qit]; if (x) { x[t.dataset.f] = +t.value || 0; S.q.checked = null; render(); } } }, true);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-qitadd],[data-qitrm],[data-qitnew]'); if (!b || !S.q) return; e.stopPropagation();
  const its = qItems(S.q);
  if (b.dataset.qitadd) { const name = $('#q-additem').value, qty = +$('#q-addqty').value || 1; if (!name) { toast('Chọn món hoặc dịch vụ trước'); return; }
    const c = catAll().find((x) => x.name === name); const ex = its.find((x) => x.name === name);
    if (ex) ex.qty = +ex.qty + qty; else its.push({ code: c.code, name: c.name, unit: c.unit, price: c.price, cost: c.cost, qty });
    S.q.checked = null; render(); return; }
  if (b.dataset.qitrm !== undefined) { its.splice(+b.dataset.qitrm, 1); S.q.checked = null; render(); return; }
  if (b.dataset.qitnew) { const name = ($('#qn-name').value || '').trim(), price = +$('#qn-price').value || 0, unit = ($('#qn-unit').value || 'lần').trim(), cost = +$('#qn-cost').value || 0;
    if (name.length < 3 || !price) { toast('Ghi tên và giá bán giúp em'); return; }
    its.push({ code: '', name, unit, price, cost, qty: 1, custom: true }); S.qNewSvc = false;
    const c = cust(S.q.cid);
    addTask('manual:svc:' + S.q.id + ':' + name, S.q.cid, `Duyệt dịch vụ mới "${name}" (${vnd(price)}/${unit}) trong báo giá ${S.q.id}`, 0, 'Báo giá', 'Tài chính',
      [{ name: `Xem giá bán ${vnd(price)}/${unit}${cost ? ', vốn ' + vnd(cost) : ', chưa có giá vốn'}`, done: false }, { name: 'Duyệt thì thêm vào Product OS · 01_Master', done: false }, { name: 'Báo Sale ' + (c?.owner || '') + ' kết quả', done: false }]);
    const it = its[its.length - 1], qid = S.q.id;
    if (typeof LIVE !== 'undefined' && LIVE.csrf) livePush('Đã ghi dịch vụ mới vào Product OS (chờ chị duyệt)', async () => { const j = await liveApi('productAdd', { name, unit, price, cost, quote: qid }); if (j.result && j.result.code) { it.code = j.result.code; render(); } return j; });
    S.q.checked = null; render(); toast('Đã thêm và báo chị duyệt dịch vụ mới'); return; } }, true);

/* ===== Bán sản phẩm: bỏ đơn mẫu, sản phẩm lấy từ Product OS, bảng gọn, sửa/xoá đơn ===== */
const SP_CAT = [
  ['Nông sản', 'VCN-NS-007', 'Mít tố nữ', 'trái/phần', 40000], ['Nông sản', 'VCN-NS-008', 'Chuối vườn', 'nải', 15000], ['Nông sản', 'VCN-NS-009', 'Đu đủ', 'phần', 20000], ['Nông sản', 'VCN-NS-010', 'Dưa lưới', 'trái', 60000],
  ['Nông sản', 'VCN-NS-011', 'Trâm bầu', 'kg', 80000], ['Nông sản', 'VCN-NS-012', 'Thơm', 'trái', 25000], ['Nông sản', 'VCN-NS-013', 'Rau sạch', 'phần', 30000],
  ['Bánh kẹo tuổi thơ', 'VCN-BK-001', 'Kẹo xí muội', 'phần', 5000], ['Bánh kẹo tuổi thơ', 'VCN-BK-008', 'Hộp kẹo C', 'phần', 5000], ['Bánh kẹo tuổi thơ', 'VCN-BK-009', 'Sô cô la màu sắc', 'phần', 5000], ['Bánh kẹo tuổi thơ', 'VCN-DC-001', 'Đồ chơi thổi bong bóng', 'phần', 5000],
  ['Combo, vé', 'VCN-DV-027', 'Combo gia đình 2+1 · Về thăm Ngoại', 'gói', 219000], ['Combo, vé', 'VCN-DV-032', 'Combo gia đình 2+2 · Về thăm Ngoại', 'gói', 378000], ['Combo, vé', 'VCN-DV-021', 'Về thăm Ngoại · vé bé', 'vé', 189000],
  ['Combo, vé', 'VCN-CT-CQT-01-GD21', 'Tết Chợ quê · 2 lớn + 1 bé', 'vé', 549000], ['Combo, vé', 'VCN-CT-CQT-01-GD22', 'Tết Chợ quê · 2 lớn + 2 bé', 'vé', 749000],
].map(([g, code, name, unit, price]) => ({ g, code, name, unit, price }));
const DEMO_WHO = ['Chị Vy', 'Anh Tài', 'Đoàn MN Ánh Dương', 'Chị Hoa'];
{ const _b = boot; boot = (saved) => { _b(saved); S.data.orders = (S.data.orders || []).filter((o) => !DEMO_WHO.includes(o.who)); render(); }; }
V.sanpham = () => {
  const os = S.data.orders || [], [a, b] = perRange('thang'), mo = os.filter((o) => o.date >= a && o.date <= b), chs = S.cfg.orderChannels.map((c) => c.name);
  const F = S.ochF || '', list0 = os.filter((o) => !F || o.ch === F).sort((x, y) => x.date < y.date ? 1 : x.date > y.date ? -1 : (x.id < y.id ? 1 : -1));
  const rows = list0.map((o) => `<tr><td><b>${esc(o.item)}</b><div class="sm muted">${esc(o.id)}${o.ext ? ' · sàn ' + esc(o.ext) : ''}</div></td><td>${dd(o.date)}</td><td>${CH_ICON[o.ch] || ''} ${esc(o.ch)}</td><td>${esc(o.who)}</td><td>${o.qty}</td><td style="white-space:nowrap"><b>${vnd(o.total)}</b></td>
    <td><select data-ost="${esc(o.id)}" aria-label="Tình trạng đơn" style="min-width:8.5em">${['Chờ giao', 'Đang giao', 'Đã giao', 'Hoàn, huỷ'].map((s) => `<option ${o.st === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td><td><button class="btn sm ghost" data-odel="${esc(o.id)}" aria-label="Xoá đơn">✕</button></td></tr>`).join('');
  return `<div class="chgrid sec"><button class="chcard ${!F ? 'on' : ''}" data-och=""><span>Tháng này</span><b>${mo.length} đơn</b><em>${vnd(mo.reduce((s, o) => s + o.total, 0))}</em></button>${chs.map((c) => { const m = mo.filter((o) => o.ch === c); return `<button class="chcard ${F === c ? 'on' : ''}" data-och="${esc(c)}"><span>${CH_ICON[c] || '•'} ${esc(c)}</span><b>${m.length} đơn</b><em>${vnd(m.reduce((s, o) => s + o.total, 0))}</em></button>`; }).join('')}</div>
    <div class="card"><h2>Đơn ${F ? esc(F) : 'tất cả kênh'} · ${list0.length}<span class="r"><button class="btn sm sun" data-neworder="1">＋ Ghi đơn</button></span></h2>
    <div class="scroll"><table class="stack"><thead><tr><th>Sản phẩm</th><th>Ngày</th><th>Kênh</th><th>Khách</th><th>SL</th><th>Tiền</th><th>Tình trạng</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="8" class="muted">Chưa có đơn nào. Bấm "Ghi đơn" để ghi đơn đầu tiên.</td></tr>'}</tbody></table></div>
    <p class="sm muted" style="margin:8px 0 0">Sản phẩm và giá lấy từ Product OS. Đơn đang lưu trên máy này, chưa ghi vào Sheets (đợt sau nối TikTok Shop, Shopee).</p></div>`;
};
orderModal = () => modal('Ghi đơn sản phẩm', `<div class="fg"><label>Kênh<select id="o-ch">${S.cfg.orderChannels.map((c) => `<option ${S.ochF === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label>Mã đơn trên sàn (nếu có)<input id="o-ext" placeholder="VD: 5789…"></label><label>Ngày<input type="date" id="o-d" value="${iso(T0)}"></label>
  <label>Sản phẩm<select id="o-i">${[...new Set(SP_CAT.map((p) => p.g))].map((g) => `<optgroup label="${esc(g)}">${SP_CAT.filter((p) => p.g === g).map((p) => `<option value="${esc(p.name)}">${esc(p.name)} · ${vnd(p.price)}/${esc(p.unit)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Số lượng<input type="number" min="1" id="o-q" value="1"></label><label>Giá bán (để trống: giá Product OS)<input type="number" min="0" id="o-p"></label><label>Khách<input id="o-w" placeholder="Tên, SĐT"></label></div>`, `<button class="btn sun" data-doorder="1">Lưu đơn</button>`);
doOrder = () => { const p = SP_CAT.find((x) => x.name === $('#o-i').value) || { price: 0, name: $('#o-i').value }, q = +$('#o-q').value || 1, pr = +$('#o-p').value || p.price, d = ymd();
  const n = Math.max(0, ...(S.data.orders || []).filter((o) => o.id.includes(d)).map((o) => +o.id.split('-').pop() || 0)) + 1, ch = $('#o-ch').value;
  (S.data.orders = S.data.orders || []).push({ id: `SP-${d}-${String(n).padStart(2, '0')}`, date: $('#o-d').value || iso(T0), ch, ext: $('#o-ext').value.trim(), item: p.name, code: p.code || '', qty: q, total: pr * q, st: 'Chờ giao', who: $('#o-w').value.trim() || 'Khách' });
  save(); closeLayer(); render(); toast('Đã ghi đơn ' + ch); };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-odel]'); if (!b) return; e.stopPropagation(); const o = (S.data.orders || []).find((x) => x.id === b.dataset.odel); if (!o || !confirm('Xoá đơn ' + o.item + ' của ' + o.who + '?')) return; S.data.orders = S.data.orders.filter((x) => x !== o); save(); render(); toast('Đã xoá đơn'); }, true);

/* ===== Tài liệu: thực đơn, menu, bảng giá thật trên Drive ===== */
const DOCS_REAL = [
  { name: 'Thực đơn trưa đoàn trường · Bé khỏe bé ngoan (5 món cho bé)', url: 'https://drive.google.com/file/d/1vyHlZCrkMxUChOPHrRL6DFti5ITJVyIT/view', ws: 'Đoàn' },
  { name: 'Menu gửi phụ huynh + lưu ý (thực đơn theo ngày)', url: 'https://drive.google.com/file/d/1dA_Fj11PeQl6bdJ9R6EI_J1KaNEp4rgb/view', ws: 'Đoàn' },
  { name: 'Bếp nhà quê · Thực đơn đoàn người lớn, suất thầy cô', url: 'https://drive.google.com/file/d/1Qca8XmtGwwVJx413HBO7148qxSF6ALES/view', ws: 'Đoàn' },
  { name: 'Thực đơn Mâm Quê (combo ẩm thực, món gọi riêng, nước)', url: 'https://drive.google.com/file/d/1TLp_QrGB_lAyQwrKdltsU23x29zQQSII/view', ws: 'Cả hai' },
  { name: 'Menu Vườn Của Ngoại · bản mới 16/12 (vé, combo, món, nước)', url: 'https://drive.google.com/file/d/1I8oMWPSrgIHgy5uiPZGlPkTiVgIJmvbH/view', ws: 'Cả hai' },
  { name: 'Menu gia đình · Một ngày về thăm Ngoại (2 phương án)', url: 'https://drive.google.com/file/d/15EEnY9Y1BXLAoT0ihBUNc0ewWUxJbvBC/view', ws: 'Lẻ' },
  { name: 'Mã ưu đãi (Marketing OS · tab Mã ưu đãi)', url: 'https://docs.google.com/spreadsheets/d/13LpPoNJDCXUig1JhU17ctvfCb4AMD5pr_xYN4IDLU1c/edit#gid=978519029', ws: 'Cả hai' },
  { name: 'Product OS · 01_Master (giá bán, giá vốn từng món, dịch vụ)', url: 'https://docs.google.com/spreadsheets/d/1Nj2j6bpiSQYIVGTrzz0tK2kfxNaOhk-ZTDDNSU7TXtg/edit', ws: 'Cả hai' },
];
{ const _b = boot; boot = (saved) => { _b(saved); const have = new Set(S.cfg.docs.map((d) => d.url)); S.cfg.docs = DOCS_REAL.filter((d) => !have.has(d.url)).concat(S.cfg.docs.filter((d) => !/Product OS · Gói & Combo/.test(d.name))); render(); }; }
{ const _t = V.tailieu; V.tailieu = () => _t().replace(/<span class="muted" style="flex:1">Tài liệu mở thẳng từ Drive, không chép lại.<\/span>/, '<span class="muted" style="flex:1">Thực đơn, menu, bảng giá mở thẳng từ Drive. Menu mới thì báo em thêm link.</span>'); }

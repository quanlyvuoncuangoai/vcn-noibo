/* ---------- Báo giá ---------- */
const prog = (code) => S.cfg.programs.find((p) => p.code === code);
const tier = (p, n) => n >= 120 ? p.p120 : n >= 80 ? p.p80 : n >= 50 ? p.p50 : p.p30;
const tierName = (n) => n >= 120 ? 'từ 120 bé' : n >= 80 ? '80–119 bé' : n >= 50 ? '50–79 bé' : n >= 30 ? '30–49 bé' : 'dưới 30 bé';
function newQuote(cid) {
  const c = cust(cid); const old = S.data.quotes.filter((q) => q.cid === cid);
  const ymd = iso(T0).replace(/-/g, ''), nToday = new Set(S.data.quotes.filter((q) => q.id.includes(ymd)).map((q) => q.id)).size;
  const tpl = tplOf(c);
  return { id: old[0]?.id || `BG-${ymd}-${String(nToday + 1).padStart(2, '0')}`, cid, tpl, lang: c?.lang || '', diet: c?.diet || '', v: old.length ? Math.max(...old.map((q) => q.v)) + 1 : 1, state: 'Nháp',
    date: '', slot: 'Cả ngày', from: '08:00', to: '15:00', kids: c?.kids || 0, teachers: tpl === 'Trường' ? Math.ceil((c?.kids || 0) / 15) : 1, parents: 0, age: tpl === 'Trường' ? '' : 'Người lớn',
    mode: tpl === 'Trường' ? 'preset' : 'custom', prog: 'VCN-CT-NDN-01', special: c?.req || '', acts: ['Đón đoàn, đồ bà ba, khởi động', 'Chăm và thu hoạch rau', 'Cho gà vịt ăn', 'Ăn trưa, nghỉ trưa', 'Workshop chậu rau mang về', 'Tổng kết'], customPrice: 0,
    kidMeal: S.cfg.kidMeals[0]?.name || '', adultMeal: S.cfg.adultMeals[0]?.name || '', parentPrice: 79000, svc: {}, offers: [], extra: 0, referrer: '', checked: null, locked: false };
}
function calc(q) {
  const n = +q.kids || 0, out = { lines: [], warn: [] };
  let unit, lo, hi, name, minutes = 0, hnv = 0;
  if (q.mode === 'preset') { const p = prog(q.prog) || S.cfg.programs[0]; unit = tier(p, n); lo = p.lo; hi = p.hi; name = p.name; out.p = p; }
  else { const as = q.acts.map((a) => S.cfg.acts.find((x) => x.name === a)).filter(Boolean);
    minutes = as.reduce((s, a) => s + +a.min, 0); lo = as.reduce((s, a) => s + +a.lo, 0); hi = as.reduce((s, a) => s + +a.hi, 0);
    hnv = as.some((a) => /có/i.test(a.hnv)) ? Math.ceil(n / Math.max(1, R('perGroup'))) : 0;
    const hc = n ? hnv * (+S.cfg.hnvCost[0]?.v || 0) / n : 0; lo += hc; hi += hc;
    out.suggest = Math.ceil(hi / R('target') / 1000) * 1000; unit = +q.customPrice || out.suggest; name = 'Chương trình thiết kế riêng'; }
  Object.assign(out, { unit, lo, hi, name, minutes, hnv, floorU: Math.ceil(hi / R('floor') / 100) * 100, targetU: Math.ceil(hi / R('target') / 100) * 100 });
  const base = unit * n; out.base = base;
  let perKidOff = 0, pct = 0, freeMeals = 0;
  q.offers.forEach((code) => { const o = S.cfg.offers.find((x) => x.code === code); if (!o) return;
    if (/mỗi bé/i.test(o.kind)) perKidOff += +o.val; else if (/%/.test(o.kind)) pct += +o.val; else if (/suất/i.test(o.kind)) freeMeals += Math.floor(n / Math.max(1, R('mealFree'))) * (+o.val || 1); });
  out.offerOff = perKidOff * n + Math.round((base - perKidOff * n) * pct / 100);
  out.extraOff = Math.round((base - out.offerOff) * (+q.extra || 0) / 100);
  out.prog = base - out.offerOff - out.extraOff; out.netU = n ? out.prog / n : 0;
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { price: 0, cost: 0 };
  out.free = Math.min(freeMeals, +q.teachers || 0);
  out.meals = (Math.max(0, (+q.teachers || 0) - out.free)) * am.price + (+q.parents || 0) * (+q.parentPrice || 0);
  out.svcLines = Object.entries(q.svc).filter(([, v]) => +v > 0).map(([k, v]) => { const s = S.cfg.services.find((x) => x.name === k) || { price: 0, cost: 0, unit: '' }; return { k, v: +v, unit: s.unit, sum: s.price * v, cost: s.cost * v }; });
  out.svc = out.svcLines.reduce((a, s) => a + s.sum, 0);
  out.total = out.prog + out.meals + out.svc; out.pre = Math.round(out.total / (1 + R('vat') / 100)); out.tax = out.total - out.pre;
  out.costLo = lo * n + ((+q.teachers || 0) + (+q.parents || 0)) * am.cost + out.svcLines.reduce((a, s) => a + s.cost, 0);
  out.costHi = hi * n + ((+q.teachers || 0) + (+q.parents || 0)) * am.cost + out.svcLines.reduce((a, s) => a + s.cost, 0);
  out.margin = out.pre ? (out.pre - out.costHi) / out.pre : 0;
  out.ref = q.referrer && n >= 30 ? Math.round(out.prog * R('ref') / 100) : 0;
  return out;
}
function offerOk(o, q) {
  const c = cust(q.cid), n = +q.kids || 0;
  if (o.state !== 'Đang chạy') return 'Ưu đãi chưa được duyệt';
  if (o.prog && (q.mode !== 'preset' || q.prog !== o.prog)) return 'Chỉ áp cho gói ' + (prog(o.prog)?.name || o.prog);
  if (o.who === 'Khách quay lại' && !c?.back) return 'Chỉ cho khách quay lại';
  if (o.who === 'Khách mới' && c?.back) return 'Chỉ cho khách lần đầu';
  if (q.date && o.from && q.date < o.from) return 'Ngày đi trước ' + dd(o.from);
  if (q.date && o.to && q.date > o.to) return 'Hết hạn ' + dd(o.to);
  if (n < +o.minKids) return 'Cần từ ' + o.minKids + ' bé';
  if (q.mode === 'preset' && prog(q.prog)?.nodisc) return 'Gói này khoá ưu đãi';
  return '';
}
function checks(q, k) {
  const c = cust(q.cid), n = +q.kids || 0, out = [];
  const add = (l, lv, t) => out.push({ l, lv, t });
  // 1 lịch
  if (!q.date) add('Lịch và sức chứa', 'r', 'Chưa chọn ngày tổ chức');
  else if (diff(q.date) < 0) add('Lịch và sức chứa', 'r', 'Ngày đã qua');
  else { const other = S.data.bookings.filter((b) => b.date === q.date && b.cid !== q.cid && b.st !== 'huy'), tot = other.reduce((a, b) => a + b.kids + b.adults, 0) + n + (+q.teachers || 0) + (+q.parents || 0);
    const hold = other.filter((b) => b.st === 'giu' && b.ws === 'doan').length;
    if (tot > R('cap')) add('Lịch và sức chứa', 'r', `Vượt sức chứa: ${tot}/${R('cap')} khách ngày ${dd(q.date)}`);
    else add('Lịch và sức chứa', hold ? 'y' : 'g', `${tot}/${R('cap')} khách ngày ${dd(q.date)}` + (hold ? ` · có ${hold} đoàn đang giữ chỗ cùng ngày, Điều hành xem lại khu và người` : ' · còn chỗ')); }
  // 2 khả thi
  if (q.mode === 'custom') { const [h1, m1] = q.from.split(':').map(Number), [h2, m2] = q.to.split(':').map(Number), win = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (!q.acts.length) add('Tính khả thi chương trình', 'r', 'Chưa chọn hoạt động');
    else if (k.minutes > win) add('Tính khả thi chương trình', 'r', `Hoạt động cần ${k.minutes} phút, khung giờ chỉ ${win} phút`);
    else add('Tính khả thi chương trình', 'y', `${k.minutes}/${win} phút · cần ${k.hnv} hoạt náo viên · chương trình riêng cần chị xem lần đầu`); }
  else add('Tính khả thi chương trình', 'g', 'Gói có sẵn trong Product OS');
  // 3 giá theo sĩ số
  if ((q.tpl || 'Trường') !== 'Trường') add('Giá theo sĩ số', 'y', 'File báo giá chưa có bảng giá đoàn người lớn, khách nước ngoài (Phạm vi quyền Sale: doanh nghiệp "chưa có giá, phải hỏi"). Chị duyệt giá.');
  else if (n < 30) add('Giá theo sĩ số', 'y', 'Dưới 30 bé: bảng giá ghi "Báo giá riêng", cần chị duyệt');
  else add('Giá theo sĩ số', 'g', `Bậc ${tierName(n)}: ${vnd(k.unit)}/bé`);
  // 4 ưu đãi
  const os = q.offers.map((x) => S.cfg.offers.find((o) => o.code === x)).filter(Boolean);
  const bad = os.filter((o) => offerOk(o, q)), noStack = os.length > 1 && os.some((o) => o.stack === 'Không'), lockP = q.mode === 'preset' && prog(q.prog)?.nodisc && (os.length || +q.extra);
  if (bad.length) add('Điều kiện ưu đãi', 'r', bad.map((o) => o.name + ': ' + offerOk(o, q)).join('; '));
  else if (lockP) add('Điều kiện ưu đãi', 'r', prog(q.prog).nodisc);
  else if (noStack) add('Điều kiện ưu đãi', 'r', 'Có ưu đãi không được cộng dồn');
  else if (os.length > R('maxOffers')) add('Điều kiện ưu đãi', 'y', `${os.length} ưu đãi, Sale tự cộng tối đa ${R('maxOffers')}`);
  else if (os.some((o) => /duyệt/.test(o.need))) add('Điều kiện ưu đãi', 'y', 'Có ưu đãi cần chị duyệt theo đoàn');
  else add('Điều kiện ưu đãi', 'g', os.length ? os.map((o) => o.name).join(', ') + ' hợp lệ' : 'Không dùng ưu đãi');
  // 5 giá vốn
  if (k.netU < k.floorU) add('Giá vốn và biên lời', 'r', seeCost() ? `Giá sau giảm ${vnd(k.netU)}/bé dưới giá sàn ${vnd(k.floorU)}. Chỉ chị quyết.` : 'Giá sau giảm dưới giá sàn. Chỉ chị quyết.');
  else if (k.netU < k.targetU) add('Giá vốn và biên lời', 'g', seeCost() ? `Trên giá sàn, dưới mục tiêu ${vnd(k.targetU)}/bé (biên ${Math.round(k.margin * 100)}%)` : 'Trên giá sàn');
  else add('Giá vốn và biên lời', 'g', seeCost() ? `Biên ${Math.round(k.margin * 100)}%, đạt mục tiêu` : 'Đạt giá mục tiêu');
  // 6 quyền
  if (+q.extra >= R('disc')) add('Quyền duyệt', 'y', `Chiết khấu thêm ${q.extra}%, từ ${R('disc')}% phải hỏi chị`);
  else add('Quyền duyệt', 'g', +q.extra ? `Chiết khấu ${q.extra}% trong quyền Sale` : 'Không chiết khấu thêm');
  // 7 thiếu
  const miss = [!q.date && 'ngày tổ chức', !n && (q.tpl === 'Trường' ? 'số học sinh' : 'số khách'), q.tpl === 'Nước ngoài' && !q.lang && 'ngôn ngữ', !q.kidMeal && 'món trưa học sinh', !c?.contact && 'đầu mối', !c?.phone && 'số điện thoại', !q.age && 'độ tuổi / khối lớp'].filter(Boolean);
  add('Thông tin bắt buộc', miss.length ? 'r' : 'g', miss.length ? 'Còn thiếu: ' + miss.join(', ') : 'Đủ');
  const lv = out.some((x) => x.lv === 'r') ? 'r' : out.some((x) => x.lv === 'y') ? 'y' : 'g';
  return { items: out, lv };
}
function holdGate(q, k) {
  const out = [], ck = q.checked;
  if (!ck) out.push('Chưa bấm Kiểm tra báo giá');
  else if (ck.lv === 'r') out.push('Kiểm tra còn mục Đỏ');
  else if (ck.lv === 'y' && q.state !== 'Đã duyệt') out.push('Còn mục Vàng, chưa được chị duyệt');
  if (k.netU < k.floorU) out.push('Giá sau giảm dưới giá sàn (vốn ÷ ' + R('floor') + ')');
  if (!q.date) out.push('Chưa có ngày tổ chức');
  if (!q.locked && q.state !== 'Đã gửi khách') out.push('Chưa gửi báo giá cho trường');
  if (S.data.bookings.some((b) => b.quote === q.id && b.st !== 'huy')) out.push('Báo giá này đã có giữ chỗ');
  return out;
}
const LIGHT = { g: ['🟢', 'Xanh · Đủ điều kiện gửi'], y: ['🟡', 'Vàng · Cần chị duyệt'], r: ['🔴', 'Đỏ · Chưa đủ điều kiện'] };

function quoteView() {
  const q = S.q, c = cust(q.cid), k = calc(q), L = q.locked ? 'disabled' : '', n = +q.kids || 0;
  q.tpl = q.tpl || tplOf(c); const TR = q.tpl === 'Trường', U = TR ? 'bé' : 'người';
  const lab = TR ? ['Số học sinh', 'Số giáo viên', 'Số phụ huynh', 'Độ tuổi / khối lớp'] : ['Số người lớn (tính giá)', 'Trưởng đoàn, hướng dẫn viên', 'Trẻ em đi kèm', 'Độ tuổi, đối tượng'];
  const gate = holdGate(q, k);
  const pcards = S.cfg.programs.map((p) => `<button type="button" class="pc ${q.mode === 'preset' && q.prog === p.code ? 'on' : ''}" data-prog="${esc(p.code)}" ${L}><div class="ph" style="background:${esc(p.color || '#6e2b2b')}">${esc(p.name)}</div><div class="pb"><div class="pr">${n >= 30 ? vnd(tier(p, n)) : 'Báo giá riêng'}</div><div class="sm muted">${n >= 30 ? 'mỗi bé · bậc ' + tierName(n) : 'dưới 30 bé'}</div><div class="sm">${esc(p.time)}</div><div class="sm muted">${esc(p.perks)}</div>${p.nodisc ? `<div class="sm" style="color:var(--red)">${esc(p.nodisc)}</div>` : ''}</div></button>`).join('');
  const acts = q.acts.map((a, i) => { const x = S.cfg.acts.find((y) => y.name === a) || {}; return `<div class="act"><span class="sm muted">${i + 1}</span><span style="flex:1">${esc(a)}</span><span class="sm muted">${x.min || 0}′</span><span class="mv"><button type="button" data-actmv="${i}" data-d="-1" ${L} aria-label="Lên">↑</button><button type="button" data-actmv="${i}" data-d="1" ${L} aria-label="Xuống">↓</button><button type="button" data-actrm="${i}" ${L} aria-label="Bỏ">✕</button></span></div>`; }).join('');
  let t = (() => { const [h, m] = q.from.split(':').map(Number); return h * 60 + m; })();
  const sched = q.acts.map((a) => { const x = S.cfg.acts.find((y) => y.name === a) || { min: 0 }; const s = t; t += +x.min; const f = (v) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; return `<tr><td>${f(s)}–${f(t)}</td><td>${esc(a)}</td></tr>`; }).join('');
  const offers = S.cfg.offers.map((o) => { const why = offerOk(o, q), on = q.offers.includes(o.code);
    return `<label class="act" style="opacity:${why && !on ? .55 : 1}"><input type="checkbox" data-offer="${esc(o.code)}" ${on ? 'checked' : ''} ${(why && !on) || q.locked ? 'disabled' : ''} style="width:auto"><span style="flex:1"><b>${esc(o.name)}</b> <span class="sm muted">${esc(o.code)}</span><br><span class="sm">${esc(o.kind)}${o.val ? ' · ' + (/%/.test(o.kind) ? o.val + '%' : /mỗi bé/.test(o.kind) ? vnd(o.val) : o.val) : ''} · ${o.stack === 'Có' ? 'cộng dồn được' : 'không cộng dồn'} · ${esc(o.need)}</span>${why ? `<br><span class="sm" style="color:var(--red)">${esc(why)}</span>` : ''}</span></label>`; }).join('');
  const ck = q.checked;
  const sum = `<div class="qsum"><h2 style="margin:0 0 6px;font-size:16px">Tổng hợp ${esc(q.id)} · v${q.v}</h2><table>
    <tr><td>${esc(k.name)} · ${n} ${U} × ${vnd(k.unit)}</td><td>${vnd(k.base)}</td></tr>
    ${k.offerOff ? `<tr><td>Ưu đãi</td><td>−${vnd(k.offerOff)}</td></tr>` : ''}${k.extraOff ? `<tr><td>Chiết khấu thêm ${q.extra}%</td><td>−${vnd(k.extraOff)}</td></tr>` : ''}
    <tr><td>${TR ? 'Suất ăn thầy cô, phụ huynh' : 'Suất HDV, trẻ em đi kèm'}${k.free ? ` (tặng ${k.free})` : ''}</td><td>${vnd(k.meals)}</td></tr>
    ${k.svcLines.map((s) => `<tr><td>${esc(s.k)} × ${s.v}</td><td>${vnd(s.sum)}</td></tr>`).join('')}
    <tr><td>Trước thuế</td><td>${vnd(k.pre)}</td></tr><tr><td>Thuế ${R('vat')}%</td><td>${vnd(k.tax)}</td></tr>
    <tr class="tot"><td>Tổng khách trả</td><td>${vnd(k.total)}</td></tr><tr><td>Cọc ${R('deposit')}%</td><td>${vnd(k.total * R('deposit') / 100)}</td></tr></table>
    ${seeCost() ? `<div class="int sm"><b>Nội bộ · chỉ chị và Tài chính thấy, không in cho khách</b><br>Giá vốn: ${vnd(k.costLo)} – ${vnd(k.costHi)}<br>Biên lời (theo vốn cao): <b>${Math.round(k.margin * 100)}%</b><br>Giá sau giảm ${vnd(k.netU)}/${U} · sàn ${vnd(k.floorU)} · mục tiêu ${vnd(k.targetU)}${role().ref === 'Có' ? `<br>Phí giới thiệu: ${k.ref ? vnd(k.ref) + ' (' + esc(q.referrer) + ')' : 'không có'}` : ''}</div>` : `<div class="int sm">Giá vốn, biên lời và phí giới thiệu chỉ Founder, Finance thấy (máy chủ không gửi về máy Sale).</div>`}
    <div class="sm" style="margin-top:8px">Trạng thái: <b>${esc(q.state)}</b></div>
    <button class="btn sun" style="width:100%;margin-top:10px" data-qcheck="1" ${L}>Kiểm tra báo giá</button>
    ${ck ? `<div class="light ${ck.lv}">${LIGHT[ck.lv][0]} ${LIGHT[ck.lv][1]}</div><ul class="chk">${ck.items.map((x) => `<li>${LIGHT[x.lv][0]} <b>${esc(x.l)}</b><br><span class="muted">${esc(x.t)}</span></li>`).join('')}</ul>` : ''}
    <div class="row" style="margin-top:6px">
      ${ck && ck.lv === 'y' && q.state !== 'Chờ chị duyệt' ? '<button class="btn sm" data-qask="1">Gửi chị duyệt</button>' : ''}
      ${q.state === 'Chờ chị duyệt' ? '<button class="btn sm sun" data-qapprove="1">Chị duyệt (nút chỉ chị thấy)</button>' : ''}
      <button class="btn sm ghost" data-qsave="1" ${L}>Lưu bản nháp</button>
      ${['preview:Xem trước', 'pdf:Xuất PDF', 'doc:Tạo Google Doc', 'img:Tạo ảnh báo giá', 'link:Tạo link xem'].map((x) => { const [a, l] = x.split(':'); const ok = (ck && ck.lv === 'g') || q.state === 'Đã duyệt' || q.locked; return `<button class="btn sm ghost" data-qdo="${a}" ${ok ? '' : 'disabled'}>${l}</button>`; }).join('')}
      <button class="btn sm" data-qdo="sent" ${(ck && ck.lv === 'g') || q.state === 'Đã duyệt' ? '' : 'disabled'} ${q.locked ? 'disabled' : ''}>Đã gửi cho trường</button></div>
      <div class="gate"><b>Chuyển giữ chỗ</b> ${gate.length ? '<span class="chip red">chưa được</span>' : '<span class="chip green">đủ điều kiện</span>'}<ul>${gate.length ? gate.map((x) => `<li>${esc(x)}</li>`).join('') : '<li>Đã kiểm lịch, sức chứa, giá vốn, biên lời và quyền duyệt</li>'}</ul><button class="btn sm" style="width:100%" data-qdo="hold" ${gate.length ? 'disabled' : ''}>Chuyển giữ chỗ (chờ cọc)</button></div>
      <div class="row" style="margin-top:6px">
      ${q.locked ? `<button class="btn sm sun" data-qnew="1">✎ Sửa (tạo bản v${q.v + 1})</button>` : ''}</div></div>`;
  return `<div class="crumb row" style="margin-bottom:10px"><button class="btn sm ghost" data-qclose="1">‹ Danh sách báo giá</button><b style="flex:1">Báo giá cho <a href="#" data-c="${esc(c.id)}">${esc(c.name)}</a></b>${noteBtn('baogia')}</div>
    ${q.locked ? `<div class="flag a" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1 1 260px"><b>Bản v${q.v} đã gửi ${TR ? 'trường' : 'khách'} nên đang khoá.</b><div class="sm">Muốn đổi ngày, số vé, chương trình hay giá thì bấm nút bên cạnh. Máy chép sang bản v${q.v + 1} để sửa, bản v${q.v} giữ nguyên làm bằng chứng.</div></div><button class="btn sun" data-qnew="1">✎ Sửa báo giá (tạo bản v${q.v + 1})</button></div>` : ''}
    <div class="note">Tên trường, đầu mối, số điện thoại, nhu cầu lấy sẵn từ hồ sơ khách (Customer ID ${esc(c.id)}). Giá theo sĩ số lấy từ VCN Bảng báo giá trường · BẢNG GIÁ DỊCH VỤ, giá vốn từ Product OS · Gói & Combo, quy tắc từ tab Phạm vi quyền Sale.</div>
    <div class="qwrap"><div>
    <details class="blk sec" open><summary>A · Thông tin đoàn</summary><div class="in">
      <div class="fg" style="margin-bottom:10px"><label>Báo giá cho khách<select id="q-cust" data-qcust="1" ${L}>${S.data.customers.filter((x) => x.ws === 'doan').map((x) => `<option value="${esc(x.id)}" ${x.id === q.cid ? 'selected' : ''}>${esc(x.name)} · ${esc(x.kind)}</option>`).join('')}</select></label>
      <label>Mẫu báo giá<select id="q-tpl" data-q="tpl" ${L}>${['Trường', 'Người lớn', 'Nước ngoài'].map((x) => `<option ${q.tpl === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
      <div class="row sm" style="margin-bottom:10px"><span class="muted">Đầu mối:</span> ${esc(c.contact)} · ${esc(c.phone)} · ${esc(c.addr)}<button class="btn sm ghost" data-editc="${esc(c.id)}" ${L}>✎ Sửa thông tin khách</button><button class="btn sm ghost" data-newc="1" ${L}>＋ Khách mới</button></div><div class="fg">
      <label>Ngày tổ chức<input type="date" id="q-date" data-q="date" value="${esc(q.date)}" ${L}></label>
      <label>Khung giờ<select id="q-slot" data-q="slot" ${L}>${['Cả ngày', 'Nửa ngày sáng', 'Nửa ngày chiều'].map((x) => `<option ${q.slot === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Giờ đến<input type="time" id="q-from" data-q="from" value="${esc(q.from)}" ${L}></label><label>Giờ rời<input type="time" id="q-to" data-q="to" value="${esc(q.to)}" ${L}></label>
      <label>${lab[0]}<input type="number" min="0" id="q-kids" data-q="kids" value="${esc(q.kids)}" ${L}></label><label>${lab[1]}<input type="number" min="0" id="q-teachers" data-q="teachers" value="${esc(q.teachers)}" ${L}></label>
      <label>${lab[2]}<input type="number" min="0" id="q-parents" data-q="parents" value="${esc(q.parents)}" ${L}></label><label>${lab[3]}<input id="q-age" data-q="age" value="${esc(q.age)}" placeholder="${TR ? 'Khối 4-5 tuổi' : 'Nhân viên công ty'}" ${L}></label>
      ${q.tpl === 'Nước ngoài' ? `<label>Ngôn ngữ, phiên dịch<input id="q-lang" data-q="lang" value="${esc(q.lang)}" ${L}></label><label>Ăn uống (chay, halal, không cay…)<input id="q-diet" data-q="diet" value="${esc(q.diet)}" ${L}></label>` : ''}</div>
      <label class="sm muted" style="display:block;margin-top:10px">Yêu cầu đặc biệt (dị ứng, bé cần lưu ý, xe)<textarea id="q-special" data-q="special" ${L}>${esc(q.special)}</textarea></label></div></details>
    <details class="blk sec" open><summary>B · Chương trình</summary><div class="in"><div class="row" style="margin-bottom:8px">${penV('programs', 'Sửa gói, giá')}${penV('acts', 'Sửa hoạt động')}</div>
      <div class="filters"><button type="button" data-qmode="preset" class="${q.mode === 'preset' ? 'on' : ''}" ${L}>Chương trình có sẵn</button><button type="button" data-qmode="custom" class="${q.mode === 'custom' ? 'on' : ''}" ${L}>Thiết kế riêng</button></div>
      ${q.mode === 'preset' ? (TR ? `<div class="pcards">${pcards}</div>` : '<p class="note">Bảng giá gói hiện chỉ có cho trường (giá theo bé). Đoàn người lớn, khách nước ngoài chọn "Thiết kế riêng" để máy tính vốn và giá đề xuất, rồi chị duyệt.</p>') : `<div class="grid g2"><div>${acts || '<p class="muted">Chưa có hoạt động.</p>'}<select id="q-addact" ${L} aria-label="Thêm hoạt động"><option value="">＋ Thêm hoạt động từ Product OS…</option>${S.cfg.acts.filter((a) => !q.acts.includes(a.name)).map((a) => `<option>${esc(a.name)}</option>`).join('')}</select></div>
        <div><div class="tiles" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="tile"><b>${Math.floor(k.minutes / 60)}g${k.minutes % 60}′</b><span>thời lượng</span></div><div class="tile"><b>${k.hnv}</b><span>hoạt náo viên</span></div></div>
        ${seeCost() ? `<p class="sm">Giá vốn: ${vnd(k.lo)} – ${vnd(k.hi)}/${U} · đề xuất <b>${vnd(k.suggest)}</b>/${U} (biên ${Math.round((1 - R('target')) * 100)}%)</p>` : `<p class="sm">Giá đề xuất: <b>${vnd(k.suggest)}</b>/bé</p>`}
        <label class="sm muted">Giá bán/${U} (để trống dùng giá đề xuất)<input type="number" id="q-customPrice" data-q="customPrice" value="${esc(q.customPrice || '')}" ${L}></label>
        <table class="sm" style="margin-top:8px"><thead><tr><th>Giờ</th><th>Lịch trình</th></tr></thead><tbody>${sched}</tbody></table></div></div>
        <p class="sm muted">Định mức nguyên vật liệu từng hoạt động lấy từ Product OS · Định mức (số trên là số mẫu).</p>`}</div></details>
    <details class="blk sec" open><summary>C · Món ăn và dịch vụ bổ sung</summary><div class="in"><div class="row" style="margin-bottom:8px">${penV('kidMeals', 'Sửa thực đơn bé')}${penV('adultMeals', 'Sửa suất thầy cô')}${penV('rules', 'Sửa ưu đãi suất ăn')}${penV('services', 'Sửa dịch vụ')}</div><div class="fg">
      <label>Thực đơn học sinh (gồm trong gói)<select id="q-kidMeal" data-q="kidMeal" ${L}>${S.cfg.kidMeals.map((m) => `<option ${q.kidMeal === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
      <label>Suất thầy cô<select id="q-adultMeal" data-q="adultMeal" ${L}>${S.cfg.adultMeals.map((m) => `<option ${q.adultMeal === m.name ? 'selected' : ''} value="${esc(m.name)}">${esc(m.name)} · ${vnd(m.price)}</option>`).join('')}</select></label>
      <label>Giá suất phụ huynh (theo thoả thuận)<input type="number" id="q-parentPrice" data-q="parentPrice" value="${esc(q.parentPrice)}" ${L}></label></div>
      <p class="sm">Ưu đãi suất ăn: cứ ${R('mealFree')} bé tặng 1 suất thầy cô (chọn ở khối D).</p>
      ${S.cfg.services.map((s) => `<div class="act"><span style="flex:1">${esc(s.name)} <span class="sm muted">${vnd(s.price)}/${esc(s.unit)}</span></span><input type="number" min="0" style="width:90px" id="q-svc-${esc(s.name)}" data-svc="${esc(s.name)}" value="${esc(q.svc[s.name] || '')}" placeholder="0" ${L} aria-label="Số lượng ${esc(s.name)}"></div>`).join('')}
      <p class="sm muted">Giá dịch vụ bổ sung trong file báo giá còn ghi "VÍ DỤ", cần chị chốt giá thật.</p></div></details>
    <details class="blk sec" open><summary>D · Ưu đãi</summary><div class="in"><div class="row" style="margin-bottom:8px">${penV('offers', 'Sửa mã ưu đãi')}</div>
      <p class="sm muted" style="margin-top:0">Máy chỉ cho chọn mã hợp lệ với khách, gói, ngày đi và sĩ số. Mã mờ là chưa đủ điều kiện.</p>${offers}
      <div class="fg" style="margin-top:8px"><label>Chiết khấu thêm (%)<input type="number" min="0" max="30" id="q-extra" data-q="extra" value="${esc(q.extra)}" ${L}></label>${role().ref === 'Có' ? `<label>Người giới thiệu (nội bộ)<input id="q-referrer" data-q="referrer" value="${esc(q.referrer)}" ${L}></label>` : ''}</div></div></details>
    </div>${sum}</div>`;
}

const bkLi = (b) => itemLi(['b', b]).replace('</li>', `<button class="btn sm ghost" data-bked="${esc(b.id)}">✎ Sửa thông tin ${b.ws === 'le' ? 'đơn' : 'đoàn'}</button>${b.ws === 'le' && /Website/.test(b.src || '') ? `<a class="btn sm ghost" href="https://vuoncuangoai.com/quay/?b=${encodeURIComponent(b.id)}" target="_blank" rel="noopener">Mở vé ↗</a>` : ''}</li>`);
V.baogia = () => {
  if (S.q) return quoteView();
  const ty = S.bkType || (S.seg || 'truong');
  const qAll = S.data.quotes.filter((q) => segOf(cust(q.cid)) === ty), qTop = {};
  qAll.forEach((q) => { if (!qTop[q.id] || (+q.v || 0) > (+qTop[q.id].v || 0)) qTop[q.id] = q; });
  const qs = qAll.filter((q) => qTop[q.id] === q && !/Đã thay/.test(q.state)), qOld = qAll.filter((q) => qTop[q.id] !== q).sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : b.v - a.v));
  const qLi = (o) => itemLi(['q', o]).replace('</li>', `<button class="btn sm ${o.locked ? 'sun' : 'ghost'}" data-qedit="${esc(o.id)}" data-qv="${o.v}">✎ Sửa${o.locked ? ' (bản mới)' : ''}</button></li>`);
  const TY = [['truong', '🏫 Trường học', 'Báo giá theo bé, chọn gói có sẵn, kiểm tra Xanh Vàng Đỏ, rồi giữ chỗ'], ['khach', '👥 Đoàn khách', 'Công ty, đoàn người lớn, khách nước ngoài: thiết kế chương trình riêng, ngôn ngữ, món, chị duyệt giá'], ['le', '🏡 Khách lẻ', 'Tối giản: ngày, gói vé, số người, cọc. Không cần báo giá']];
  const cs = S.data.customers.filter((c) => segOf(c) === ty && !/Không tiếp tục/.test(c.stage));
  const picker = `<div class="grid g3 sec" role="group" aria-label="Chọn loại khách">${TY.map(([k, l, d]) => `<button class="card" data-bktype="${k}" style="text-align:left;cursor:pointer;${ty === k ? 'outline:3px solid var(--brand);' : ''}"><div class="t" style="font-size:17px">${l}</div><div class="sm muted" style="margin-top:4px">${esc(d)}</div></button>`).join('')}</div>`;
  if (ty === 'le') return picker + `<div class="card" style="max-width:760px"><h2>Đặt chỗ khách lẻ<span class="r">${pen('leProducts', 'Sửa gói vé')}${noteBtn('dat-le')}</span></h2>
    <div class="fg"><label>Khách cũ<select id="le-c"><option value="">Khách mới (ghi tên, SĐT bên dưới)</option>${cs.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.phone)}</option>`).join('')}</select></label>
      <label>Tên khách mới<input id="le-n" placeholder="Chị Lan"></label><label>Số điện thoại<input id="le-p" inputmode="tel"></label><label>Kênh<select id="le-ch">${S.cfg.channels.map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label>
      <label>Ngày đến<input type="date" id="le-d" value="${D(3)}"></label><label>Buổi<select id="le-s"><option>Sáng</option><option>Chiều</option><option>Cả ngày</option></select></label>
      <label>Gói vé<select id="le-g">${S.cfg.leProducts.map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label><label>Người lớn<input type="number" min="0" id="le-a" value="2"></label><label>Trẻ em<input type="number" min="0" id="le-k" value="1"></label>
      <label>Cọc<select id="le-dep"><option>Chưa cọc</option><option>Đã cọc</option></select></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Ghi chú (ăn chay, dị ứng, sinh nhật…)<input id="le-x"></label>
    <div class="row" style="margin-top:12px"><button class="btn sun" data-lebook="1">Giữ chỗ</button><span class="sm muted">Máy kiểm trùng SĐT trước khi tạo hồ sơ. Đơn vào lịch khách, ghi Sales OS · Đặt vé Web (Nguồn = kênh). Chưa cọc thì giữ ${R('hold')} ngày và tạo việc nhắc cọc.</span></div></div>`;
  return picker + `<div class="card" style="margin-bottom:14px"><h2>${ty === 'truong' ? 'Lập báo giá trường' : 'Lập báo giá đoàn khách'}</h2>
    <div class="row"><select id="qcust" aria-label="Chọn khách" style="flex:1 1 260px"><option value="">Chọn ${ty === 'truong' ? 'trường' : 'đoàn'}…</option>${cs.map((c) => `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.name)}</option>`).join('')}</select><button class="btn sun" data-qstart="1">＋ Lập báo giá</button><button class="btn ghost" data-newc="doan">＋ Khách mới</button></div>
    <p class="sm muted">${ty === 'truong' ? 'Giá theo sĩ số lấy từ VCN Bảng báo giá trường. Đủ Xanh thì gửi trường, rồi chuyển giữ chỗ.' : 'Chọn mẫu Người lớn hoặc Nước ngoài. Có ô ngôn ngữ, phiên dịch, ăn uống. Chương trình thiết kế riêng, máy tính vốn và giá đề xuất, chị duyệt giá.'}</p></div>
    <div class="card"><h2>Báo giá ${ty === 'truong' ? 'trường' : 'đoàn khách'} · ${qs.length}</h2>${qs.length ? `<ul class="list">${qs.map(qLi).join('')}</ul>` : '<p class="muted">Chưa có báo giá.</p>'}${qOld.length ? `<details class="sec"><summary class="sm" style="cursor:pointer">Lịch sử bản cũ · ${qOld.length}</summary><ul class="list">${qOld.map((o) => itemLi(['q', o])).join('')}</ul></details>` : ''}<p class="sm muted">Sửa sau khi gửi là bản mới (v2, v3…), bản cũ ẩn đi. Giữ chỗ và booking xem ở <a href="#lich">Lịch khách</a>.</p></div>`;
};

/* ---------- Hồ sơ 360 ---------- */
const tplOf = (c) => (S.cfg.custTypes.find((t) => t.name === c?.kind) || { tpl: c?.ws === 'le' ? 'Lẻ' : 'Trường' }).tpl;
function c360(id) {
  const c = cust(id); if (!c) return;
  const qs = S.data.quotes.filter((q) => q.cid === id), bks = S.data.bookings.filter((b) => b.cid === id && b.st !== 'huy'), tks = S.data.tickets.filter((t) => t.cid === id), ts = S.data.tasks.filter((t) => t.cid === id && !t.done);
  const acts = S.cfg.actions.filter((a) => c.ws === 'doan' || !/quote|contract|close/.test(a.k));
  const liveL = c.links.filter((l) => l.st !== 'Đã thay'), oldL = c.links.filter((l) => l.st === 'Đã thay');
  const lq = qs.slice().sort((a, b) => b.v - a.v)[0], lb = bks[0];
  const has = (t) => c.links.some((l) => l.type === t);
  const pill = (ok, l, v) => `<div class="pill ${ok ? 'ok' : ''}"><span>${ok ? '✓' : '○'} ${esc(l)}</span><b>${esc(v)}</b></div>`;
  const tpl = tplOf(c);
  layer(`<div class="dim" data-close="1"><div class="drawer" role="dialog" aria-label="Hồ sơ khách"><div class="dh"><div style="flex:1"><div class="sm" style="opacity:.8">${esc(c.id)} · ${esc(c.kind)}${c.channel ? ' · ' + esc(c.channel) : ''}</div><h2>${esc(c.name)}</h2><div class="row" style="margin-top:6px">${stageSel(c)}<span class="sm">Phụ trách: ${esc(c.owner)}</span>${c.back ? chip('Khách quay lại', 'green') : ''}</div></div><button class="x" data-close="1" aria-label="Đóng">×</button></div>
  <div class="dbody">
  ${c.ws === 'doan' ? `<div class="pills">${pill(!!lq, 'Báo giá', lq ? `${lq.id} v${lq.v} · ${lq.state}` : 'Chưa có')}${pill(!!lb, 'Giữ chỗ, booking', lb ? `${dd(lb.date)} · ${bsName(lb.st)}` : 'Chưa có')}${pill(has('Hợp đồng'), 'Hợp đồng', has('Hợp đồng') ? 'Đã có nháp' : 'Chưa có')}${pill(lb && /Đã cọc/.test(lb.dep), 'Cọc', lb ? lb.dep : 'Chưa có')}</div>` : ''}
  <div class="acts">${acts.map((a) => `<button class="btn sm ${/quote|close/.test(a.k) ? 'sun' : 'ghost'}" data-act="${esc(a.k)}" data-cid="${esc(id)}">${esc(a.name)}</button>`).join('')}${pen('actions', 'Sửa nút')}${noteBtn('c360')}</div>
  <div class="grid g2">
    <div class="card"><h2>Thông tin khách<span class="r"><button class="btn sm ghost" data-editc="${esc(id)}">✎ Sửa</button></span></h2><dl class="kv"><dt>Loại khách</dt><dd>${esc(c.kind)}</dd><dt>Đầu mối</dt><dd>${esc(c.contact)}</dd><dt>Điện thoại</dt><dd>${esc(c.phone)}</dd><dt>Địa chỉ</dt><dd>${esc(c.addr)}</dd>${c.km ? `<dt>Khoảng cách</dt><dd>${esc(c.km)}</dd>` : ''}<dt>Người phụ trách</dt><dd>${esc(c.owner)}</dd></dl>
      <p class="sm muted" style="margin-bottom:0">Nguồn: ${c.ws === 'doan' ? 'Sales Pipeline, Customer Success, _CRM_Backend (theo Customer ID)' : 'Khách lẻ, Đặt vé Web (theo SĐT, mã KL)'}</p></div>
    <div class="card"><h2>Khách cần gì</h2><dl class="kv"><dt>Nhu cầu</dt><dd>${esc(c.need || '—')}</dd><dt>Ngân sách</dt><dd>${esc(c.budget || '—')}</dd><dt>Yêu cầu riêng</dt><dd>${esc(c.req || '—')}</dd>${tpl === 'Nước ngoài' || c.lang ? `<dt>Ngôn ngữ</dt><dd>${esc(c.lang || '—')}</dd><dt>Ăn uống</dt><dd>${esc(c.diet || '—')}</dd>` : ''}${lb && lb.special ? `<dt>Ghi ở booking</dt><dd>${esc(lb.special)}</dd>` : ''}</dl></div>
    <div class="card"><h2>Việc cần làm tiếp · ${ts.length}<span class="r"><button class="btn sm sun" data-addtask="${esc(id)}">＋ Thêm việc</button></span></h2>${list(ts.map((o) => ['t', o]), 'Chưa có việc.')}</div>
    ${c.ws === 'le' ? leCard(c) : ''}<div class="card" style="${c.ws === 'le' ? 'display:none' : ''}"><h2>📁 Tủ hồ sơ và link · ${liveL.length}<span class="r"><button class="btn sm ghost" data-addlink="${esc(id)}">＋ Thêm link</button></span></h2>${liveL.length ? `<ul class="list">${liveL.slice().reverse().map((l) => `<li><div class="body"><div class="t">${esc(l.type)} · ${esc(l.name)}</div><div class="s">${esc(l.code || '')}${l.code ? ' · ' : ''}${dd(l.at)}</div></div><a href="${esc(l.url)}" target="_blank" rel="noopener">Mở</a></li>`).join('')}</ul>` : '<p class="muted">Chưa có file nào.</p>'}
      ${oldL.length ? `<details class="sm"><summary style="cursor:pointer">Bản cũ đã thay · ${oldL.length} (ẩn, không xoá)</summary><ul class="list">${oldL.map((l) => `<li style="opacity:.6"><div class="body"><div class="t"><s>${esc(l.type)} · ${esc(l.name)}</s></div><div class="s">${esc(l.code || '')} · ${dd(l.at)}</div></div></li>`).join('')}</ul></details>` : ''}
      <p class="sm muted" style="margin-bottom:0">Link lưu ở Customer & Sales OS · tab "Hồ sơ & link" (Customer ID ${esc(c.id)}). Sửa hợp đồng, báo giá thành bản mới thì bản cũ tự chuyển "Đã thay" và ẩn đi.</p></div>
    <div class="card"><h2>Báo giá · ${qs.length}</h2>${list(qs.slice().sort((a, b) => b.v - a.v).map((o) => ['q', o]), 'Chưa có báo giá.')}<h2 style="margin-top:12px">Booking · ${bks.length}</h2>${bks.length ? `<ul class="list">${bks.map((b) => itemLi(['b', b]).replace('</li>', (/giu|yc/.test(b.st) && /Chờ cọc/.test(b.dep) ? `<button class="btn sm sun" data-gotdep="${esc(b.id)}">${c.ws === 'doan' ? 'Trường' : 'Khách'} đã chuyển cọc</button>` : '') + `<button class="btn sm ghost" data-bked="${esc(b.id)}">✎ Sửa</button></li>`)).join('')}</ul>` : '<p class="muted">Chưa có booking.</p>'}</div>
    <div class="card"><h2>Phản hồi và khiếu nại · ${tks.length}</h2>${list(tks.map((o) => ['k', o]), 'Không có.')}</div>
  </div>
  <details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">Lịch sử tư vấn · ${c.tl.length} lần ghi</summary><p class="sm muted">Giữ để người khác vào thay biết đã nói gì với khách, đã hứa gì. Mọi thao tác (liên hệ, báo giá, giữ chỗ, hợp đồng, lịch hẹn, đổi Sale) tự ghi vào đây và vào Customer & Sales OS · tab Lịch sử tư vấn.</p>${c.tl.length ? `<div class="tl">${c.tl.slice().reverse().map((x) => `<div><b class="sm">${dd(x.d)} · ${esc(x.who)}</b><br>${esc(x.t)}${x.link ? ` <a href="${esc(x.link)}" target="_blank" rel="noopener">Mở ↗</a>` : ''}</div>`).join('')}</div>` : '<p class="muted">Chưa có ghi nhận.</p>'}</details>
  </div></div></div>`);
}

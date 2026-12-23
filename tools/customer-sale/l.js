/* ===== Vòng 6 (17/12 chiều) ===== */
// 1. Bỏ trang Chỉnh & góp ý, Rà soát dữ liệu
for (const k of ['gopy', 'rasoat']) { const i = VIEWS.findIndex((v) => v[0] === k); if (i >= 0) VIEWS.splice(i, 1); }

// 2. Hoạt động lấy từ Product OS · Master Bảng giá (giá vốn kế hoạch, đọc 17/12)
const PRODUCT_OS_URL = 'https://docs.google.com/spreadsheets/d/1Nj2j6bpiSQYIVGTrzz0tK2kfxNaOhk-ZTDDNSU7TXtg/edit';
const ACTS6 = [
  // [tên, nhóm, phút (ước), vốn/bé, giá bán lẻ/bé, tính theo, cần HNV]
  ['Đón bé -Thay đồ bà ba- khởi động', 'Hoạt động', 30, 3000, 0, 'bé', 'Có'],
  ['Khu vườn rau của Ngoại', 'Hoạt động', 40, 3917, 0, 'bé', 'Có'],
  ['Trồng rau, chăm sóc cây', 'Hoạt động', 40, 3780, 0, 'bé', 'Có'],
  ['Chăm sóc động vật', 'Hoạt động', 30, 2040, 0, 'bé', 'Có'],
  ['Lụm trứng gà', 'Hoạt động', 20, 7049, 0, 'bé', 'Có'],
  ['Khu Đào Khoai', 'Hoạt động', 40, 8867, 0, 'bé', 'Có'],
  ['Thu hoạch khoai lang và hấp khoai', 'Hoạt động', 45, 8761, 0, 'bé', 'Có'],
  ['Tìm hiểu và thu hoạch nấm', 'Hoạt động', 30, 4600, 0, 'bé', 'Có'],
  ['Hái trái cây', 'Hoạt động', 40, 18867, 0, 'bé', 'Có'],
  ['Trồng lúa', 'Hoạt động', 30, 2350, 0, 'bé', 'Có'],
  ['Tìm hiểu về nông cụ và thực hiện sàn gạo, xay gạo', 'Hoạt động', 40, 2650, 0, 'bé', 'Có'],
  ['Khu nhà Nông cụ', 'Hoạt động', 20, 1467, 0, 'bé', 'Có'],
  ['Ghép thẻ rau củ quả vào giỏ', 'Hoạt động', 20, 1000, 0, 'bé', 'Có'],
  ['Bắt cá & tắm mưa. Tắm sạch lại', 'Hoạt động', 60, 25100, 0, 'bé', 'Có'],
  ['Trò chơi dân gian', 'Hoạt động', 30, 3827, 0, 'bé', 'Có'],
  ['Các trò chơi vận động liên hoàn', 'Hoạt động', 30, 4177, 0, 'bé', 'Có'],
  ['Làm kẹo bông gòn', 'Hoạt động', 20, 3395, 0, 'bé', 'Không'],
  ['Làm đá bào', 'Hoạt động', 20, 5454, 0, 'bé', 'Không'],
  ['Vẽ Túi màu', 'Hoạt động', 40, 12317, 0, 'bé', 'Có'],
  ['Ăn Trưa (suất ăn)', 'Ăn uống', 60, 35000, 0, 'bé', 'Không'],
  ['Nghỉ trưa', 'Hoạt động', 60, 13334, 0, 'bé', 'Không'],
  ['Chơi tự do - chuẩn bị về trường', 'Hoạt động', 15, 0, 0, 'bé', 'Có'],
  ['Đi xe công nông', 'Thuê ngoài', 30, 1600000, 0, 'lượt (2 lớp)', 'Không'],
  ['Chậu rau tái chế', 'Workshop', 40, 10167, 16000, 'bé', 'Có'],
  ['Bánh Ít', 'Workshop', 45, 10108, 16000, 'bé', 'Có'],
  ['Bánh Lá Mít', 'Workshop', 45, 8014, 13000, 'bé', 'Có'],
  ['Làm gốm', 'Workshop', 60, 37834, 59000, 'bé', 'Có'],
  ['Tranh dán hạt gạo hoặc tô tranh', 'Workshop', 40, 9000, 14000, 'bé', 'Có'],
  ['Tranh nông trại', 'Workshop', 40, 9000, 14000, 'bé', 'Có'],
  ['Học làm diều + tô màu', 'Workshop', 45, 17767, 28000, 'bé', 'Có'],
  ['Người rơm mini', 'Workshop', 40, 16500, 26000, 'bé', 'Có'],
  ['Vẽ nón lá , tô màu', 'Workshop', 40, 22367, 35000, 'bé', 'Có'],
  ['Vẽ heo đất', 'Workshop', 40, 20700, 32000, 'bé', 'Có'],
  ['Trồng sen đá - vẽ chậu', 'Workshop', 40, 22300, 35000, 'bé', 'Có'],
  ['Làm xà phòng thiên nhiên + tinh dầu', 'Workshop', 40, 13274, 21000, 'bé', 'Có'],
  ['Nhuộm vải bằng màu tự nhiên', 'Workshop', 45, 15967, 25000, 'bé', 'Có'],
  ['Tre khéo tay', 'Workshop', 45, 18167, 28000, 'bé', 'Có'],
  ['Làm đồ thủ công lá dừa', 'Workshop', 30, 4414, 7000, 'bé', 'Có'],
  ['Trang trí chậu mini', 'Workshop', 30, '', 0, 'bé', 'Có'],
  ['Đổ khuôn heo đất', 'Hoạt động', 40, '', 0, 'bé', 'Có'],
].map(([name, grp, min, cost, price, per, hnv]) => ({ name, grp, min, cost, price, per, hnv, src: 'Product OS · Master Bảng giá' }));
CFG0.acts = ACTS6;
SCHEMA.acts = { t: 'Hoạt động lấy từ Product OS · Master Bảng giá. Giá vốn sửa ở Product OS, ở đây chỉ đọc theo.', f: [['name', 'Tên (đúng tên trong Product OS)'], ['grp', 'Nhóm'], ['min', 'Phút (ước)', 'n'], ['cost', 'Giá vốn kế hoạch', 'n'], ['price', 'Giá bán lẻ (workshop)', 'n'], ['per', 'Tính theo (bé / lượt (2 lớp))'], ['hnv', 'Cần HNV (Có/Không)']] };
const actOf = (n) => S.cfg.acts.find((a) => a.name === n);
const noCost = (a) => a && (a.cost === '' || a.cost === null || a.cost === undefined);
// đoàn cũ lưu tên hoạt động cũ: đổi sang tên Product OS gần nhất
const ACT_MAP = { 'Đón đoàn, đồ bà ba, khởi động': 'Đón bé -Thay đồ bà ba- khởi động', 'Chăm và thu hoạch rau': 'Trồng rau, chăm sóc cây', 'Cho gà vịt ăn': 'Chăm sóc động vật', 'Lụm trứng': 'Lụm trứng gà', 'Bắt cá nông': 'Bắt cá & tắm mưa. Tắm sạch lại', 'Trò chơi đồng quê': 'Trò chơi dân gian', 'Ăn trưa, nghỉ trưa': 'Ăn Trưa (suất ăn)', 'Kẹo bông gòn': 'Làm kẹo bông gòn', 'Workshop chậu rau mang về': 'Chậu rau tái chế', 'Vẽ túi': 'Vẽ Túi màu', 'Làm bánh ít': 'Bánh Ít', 'Tổng kết': 'Chơi tự do - chuẩn bị về trường' };
const fixActs = (q) => { if (q && q.acts) q.acts = q.acts.map((a) => ACT_MAP[a] || a); return q; };
{ const _nq = newQuote; newQuote = (cid) => { const q = fixActs(_nq(cid)); if (!q.acts.includes('Nghỉ trưa')) q.acts.splice(q.acts.indexOf('Ăn Trưa (suất ăn)') + 1, 0, 'Nghỉ trưa'); return q; }; }

function actCost(q) {
  const n = +q.kids || 0, rows = [];
  q.acts.forEach((nm) => { const a = actOf(nm); if (!a) { rows.push({ name: nm, miss: 'Không thấy trong Product OS', sum: 0 }); return; }
    if (noCost(a)) { rows.push({ name: nm, miss: 'Product OS chưa có giá vốn', sum: 0, a }); return; }
    if (/lượt/.test(a.per)) { const k = Math.max(1, Math.ceil(n / 50)); rows.push({ name: nm, a, unitTxt: vnd(+a.cost) + '/lượt', qty: k + ' lượt', sum: +a.cost * k }); }
    else rows.push({ name: nm, a, unitTxt: vnd(+a.cost) + '/bé', qty: n + ' bé', sum: +a.cost * n }); });
  const needH = q.acts.some((x) => /có/i.test(actOf(x)?.hnv || '')), hnv = needH ? Math.ceil(n / Math.max(1, R('perGroup'))) : 0, hnvSum = hnv * (+S.cfg.hnvCost[0]?.v || 0);
  if (hnv) rows.push({ name: 'Hoạt náo viên', unitTxt: vnd(+S.cfg.hnvCost[0]?.v || 0) + '/người', qty: hnv + ' người', sum: hnvSum, hnv: 1 });
  const total = rows.reduce((s, r) => s + r.sum, 0);
  return { rows, total, perKid: n ? total / n : 0, hnv, miss: rows.filter((r) => r.miss) };
}
{ const _calc = calc; calc = (q) => { fixActs(q); if (q.mode !== 'custom') return _calc(q);
  const ac = actCost(q), sug = Math.ceil(ac.perKid / R('target') / 1000) * 1000;
  const k = _calc(Object.assign({}, q, { customPrice: +q.customPrice || sug }));
  k.ac = ac; k.hnv = ac.hnv; k.minutes = q.acts.reduce((s, x) => s + (+actOf(x)?.min || 0), 0);
  k.lo = k.hi = ac.perKid; k.suggest = sug;
  k.floorU = Math.ceil(ac.perKid / R('floor') / 100) * 100; k.targetU = Math.ceil(ac.perKid / R('target') / 100) * 100;
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { cost: 0 };
  k.costLo = k.costHi = ac.total + ((+q.teachers || 0) + (+q.parents || 0)) * am.cost + k.svcLines.reduce((a, s) => a + s.cost, 0);
  k.margin = k.pre ? (k.pre - k.costHi) / k.pre : 0; return k; }; }
{ const _checks = checks; checks = (q, k) => { const out = _checks(q, k);
  if (q.mode === 'custom' && k.ac?.miss.length) out.unshift({ l: 'Giá vốn từ Product OS', lv: 'r', t: 'Chưa đủ giá vốn: ' + k.ac.miss.map((r) => r.name + ' (' + r.miss + ')').join('; ') + '. Phòng Sản phẩm bổ sung định mức trước khi gửi.' });
  else if (q.mode === 'custom') out.unshift({ l: 'Giá vốn từ Product OS', lv: 'g', t: 'Đủ giá vốn cho ' + q.acts.length + ' hoạt động' });
  return out; }; }
function costTable(q, k) {
  if (!seeCost()) return '';
  const n = +q.kids || 0, U = q.tpl === 'Trường' || !q.tpl ? 'bé' : 'khách';
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { cost: 0 }, ad = (+q.teachers || 0) + (+q.parents || 0);
  const rows = q.mode === 'custom' ? k.ac.rows : [{ name: (k.p?.name || 'Gói') + ' (vốn kế hoạch cả gói)', unitTxt: vnd(k.hi) + '/' + U, qty: n + ' ' + U, sum: k.hi * n }];
  if (ad) rows.push({ name: 'Suất ăn thầy cô, phụ huynh · ' + (q.adultMeal || ''), unitTxt: vnd(am.cost) + '/suất', qty: ad + ' suất', sum: ad * am.cost });
  k.svcLines.forEach((s) => rows.push({ name: s.k, unitTxt: '', qty: s.v + ' ' + s.unit, sum: s.cost }));
  const cost = rows.reduce((s, r) => s + (r.sum || 0), 0), profit = k.pre - cost, m = k.pre ? profit / k.pre : 0;
  return `<div class="costbox"><h3>Giá vốn và biên lời <span class="sm muted">· chỉ chị và Tài chính thấy</span><a class="r sm" href="${PRODUCT_OS_URL}" target="_blank" rel="noopener">Mở Product OS ↗</a></h3>
    <div class="scroll"><table class="stack"><thead><tr><th>Khoản</th><th>Vốn đơn vị</th><th>Số lượng</th><th>Thành tiền</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r.miss ? 'missrow' : ''}"><td>${esc(r.name)}${r.miss ? `<div class="sm" style="color:var(--red)">${esc(r.miss)}</div>` : ''}</td><td>${r.unitTxt || '—'}</td><td>${esc(r.qty || '')}</td><td><b>${r.miss ? '?' : vnd(r.sum)}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="cgrid"><div><span>Tổng giá vốn</span><b>${vnd(cost)}</b></div><div><span>Doanh thu trước VAT</span><b>${vnd(k.pre)}</b></div><div><span>Lời gộp</span><b style="color:${profit < 0 ? 'var(--red)' : 'var(--green)'}">${vnd(profit)}</b></div><div class="${Math.round(m * 100) < Math.round((1 - R('target')) * 100) ? 'warn' : 'ok'}"><span>Biên lời</span><b>${Math.round(m * 100)}%</b></div></div>
    <p class="sm muted" style="margin:6px 0 0">Vốn đọc từ Product OS · Master Bảng giá (giá vốn kế hoạch, cập nhật 17/12). Hoạt náo viên tính ${R('perGroup')} bé/người. Doanh thu đã trừ VAT ${R('vat')}% (còn chờ chị chốt giá có gồm VAT không).</p></div>`;
}
{ const _qv = quoteView; quoteView = () => { let h = _qv(); const q = S.q;
  // B: bỏ nút sửa gói, giá và sửa hoạt động trong báo giá (giá chỉ sửa ở OS gốc)
  h = h.replace(/<div class="row" style="margin-bottom:8px">[^]*?data-edit="programs"[^]*?data-edit="acts"[^]*?<\/div>/, '<p class="sm muted" style="margin:0 0 8px">Chọn 1 trong 2: chương trình có sẵn hoặc thiết kế riêng. Gói, giá và giá vốn đọc từ Product OS, không sửa ở đây.</p>');
  if (q.mode === 'custom') { const k = calc(q);
    h = h.replace(/<option value="">＋ Thêm hoạt động từ Product OS…<\/option>[^]*?<\/select>/, `<option value="">＋ Thêm hoạt động từ Product OS…</option>${['Hoạt động', 'Workshop', 'Ăn uống', 'Thuê ngoài'].map((g) => `<optgroup label="${g}">${S.cfg.acts.filter((a) => a.grp === g && !q.acts.includes(a.name)).map((a) => `<option value="${esc(a.name)}">${esc(a.name)} · ${noCost(a) ? 'chưa có vốn' : (seeCost() ? 'vốn ' + vnd(+a.cost) + '/' + (/lượt/.test(a.per) ? 'lượt' : 'bé') : a.min + ' phút')}</option>`).join('')}</optgroup>`).join('')}</select>`);
    h = h.replace(/<p class="sm">Giá vốn: [^]*?<\/p>/, `<p class="sm">Vốn ${vnd(k.ac.perKid)}/bé · giá đề xuất <b>${vnd(k.suggest)}</b>/bé</p>`);
    h = h.replace('<p class="sm muted">Định mức nguyên vật liệu từng hoạt động lấy từ Product OS · Định mức (số trên là số mẫu).</p>', '');
  }
  // bảng vốn ngay dưới khối B
  const k2 = calc(q); h = h.replace('<details class="blk sec" open><summary>C ·', costTable(q, k2) + '<details class="blk sec" open><summary>C ·');
  return h; }; }

// 3. Báo giá chỉ cho khách đã quan tâm
const QUOTE_OK = ['Đã gửi chương trình', 'Đã hẹn gặp', 'Đã gửi báo giá', 'Đang thương lượng', 'Đồng ý đặt đoàn', 'Cần chăm sóc lại'];
SCHEMA.stagesDoan.f.push(['quote', 'Được lập báo giá (Có/Không)']);
const canQuote = (c) => { const s = S.cfg.stagesDoan.find((x) => x.name === c.stage); return s ? /có/i.test(s.quote || '') : false; };
{ const _bg = V.baogia; V.baogia = () => { if (S.q) return _bg(); const ty = S.bkType || (S.seg || 'truong'); let h = _bg(); if (ty === 'le') return h;
  const all = S.data.customers.filter((c) => segOf(c) === ty && (seeAll() || c.owner === me())), ok = all.filter(canQuote), wait = all.filter((c) => !canQuote(c) && !/Không tiếp tục/.test(c.stage));
  h = h.replace(/<select id="qcust"[^]*?<\/select>/, `<select id="qcust" aria-label="Chọn khách" style="flex:1 1 260px"><option value="">Chọn ${ty === 'truong' ? 'trường' : 'đoàn'} đã quan tâm… (${ok.length})</option>${ok.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.stage)} · ${esc(c.owner)}</option>`).join('')}</select><button class="btn ghost" data-qeditc="1">✎ Sửa thông tin khách</button>`);
  h = h.replace('<button class="btn ghost" data-newc="doan">＋ Khách mới</button>', `<button class="btn ghost" data-newc="doan" data-tokhach="1">＋ Khách mới</button>`);
  h = h.replace(/(<p class="sm muted">)(Giá theo sĩ số|Chọn mẫu)/, `<details class="waitq"><summary>${wait.length} khách đang tư vấn, chưa lập báo giá được</summary><p class="sm muted">Chỉ khách từ tình trạng "Đã gửi chương trình" trở đi mới lập báo giá. Khách mới cũng nằm ở Khách & follow-up trước. Đổi tình trạng ở đó khi khách quan tâm.</p><ul class="list">${wait.map((c) => `<li><a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a> <span class="chip ${esc(toneOf(c.stage))}">${esc(c.stage)}</span> <span class="sm muted">${esc(c.owner)}</span></li>`).join('') || '<li class="muted">Không có.</li>'}</ul><a class="btn sm ghost" href="#khach">Mở Khách & follow-up</a></details>$1$2`);
  return h; }; }

// 4. Khách & follow-up: chọn nhóm khách, mỗi tình trạng một ngăn bấm xổ xuống
V.khach = () => {
  const seg = S.seg, q = S.search.toLowerCase();
  const all = S.data.customers.filter((c) => (!seg || segOf(c) === seg) && (seeAll() || c.owner === me()) && (!q || (c.name + c.phone + c.contact + c.id).toLowerCase().includes(q)));
  const stg = seg === 'le' ? S.cfg.stagesLe : seg ? S.cfg.stagesDoan : [...S.cfg.stagesDoan, ...S.cfg.stagesLe.filter((s) => !S.cfg.stagesDoan.some((d) => d.name === s.name))];
  const owners = [...new Set(S.data.customers.map((c) => c.owner).concat(S.cfg.salesTeam.map((x) => x.name), ['CS Linh', 'Chưa giao']))];
  const late = (c) => S.data.tasks.some((t) => !t.done && t.cid === c.id && diff(t.due) < 0);
  const grp = (s) => { const cs = all.filter((c) => c.stage === s.name); if (!cs.length && !S.edit) return ''; const key = (seg || 'all') + '|' + s.name, op = q ? true : !!S.kOpen[key];
    return `<details class="stgrp t-${esc(s.tone || 'none')}" data-kopen="${esc(key)}" ${op ? 'open' : ''}><summary><i></i><b>${esc(s.name)}</b><span class="cnt">${cs.length}</span>${cs.some(late) ? `<span class="chip red">${cs.filter(late).length} trễ việc</span>` : ''}</summary>
      <div class="scroll"><table class="stack"><thead><tr><th>Tên khách</th><th>Tình trạng</th><th>Phụ trách</th></tr></thead><tbody>${cs.map((c) => `<tr><td>${seg ? '' : segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.id)} · ${esc(c.kind || '')}${c.phone ? ' · ' + esc(c.phone) : ''}</div></td><td>${stageSel(c)}</td>
        <td>${isBoss() ? `<select data-own="${esc(c.id)}" aria-label="Người phụ trách" style="min-width:8em">${owners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Chưa có khách.</td></tr>'}</tbody></table></div></details>`; };
  const pick = `<div class="typepick" role="group" aria-label="Chọn tệp khách">${[['', 'Tất cả', '✦'], ...SEGS.map(([g, l]) => [g, l, SEGICON[g]])].map(([g, l, ic]) => `<button data-seg="${g}" class="${(seg || '') === g ? 'on' : ''} ${g ? 'sc-' + g : ''}"><span>${ic}</span>${esc(l)}<em>${S.data.customers.filter((c) => (!g || segOf(c) === g) && (seeAll() || c.owner === me())).length}</em></button>`).join('')}</div>`;
  return `${pick}<div class="row" style="margin:12px 0 10px"><input id="srch" type="search" placeholder="Tìm tên, mã khách, số điện thoại" value="${esc(S.search)}" style="flex:1 1 220px">
      <button class="btn sun" data-newc="${seg === 'le' ? 'le' : 'doan'}">＋ Thêm khách</button><button class="btn ghost" data-addtask="">＋ Thêm việc</button><button class="btn sm ghost" data-kall="1">Mở hết</button><button class="btn sm ghost" data-kall="0">Thu hết</button>${seg ? pen(seg === 'le' ? 'stagesLe' : 'stagesDoan', 'Sửa tình trạng') : ''}</div>
    <p class="sm muted" style="margin:0 0 10px">Bấm vào từng tình trạng để xổ danh sách. Đổi tình trạng hoặc người phụ trách ngay trong bảng; bấm tên khách để xem hồ sơ và việc đang mở.</p>
    <div class="stgrps">${stg.map(grp).join('')}</div>${autoCard()}`;
};
document.addEventListener('toggle', (e) => { const k = e.target?.dataset?.kopen; if (k) S.kOpen[k] = e.target.open; }, true);

// 5. Lịch: Sắp tới chia trường / đoàn khách / khách lẻ, có Sửa và Mở vé
function upcomingBlock() {
  const bk = S.data.bookings.filter((b) => vis(b) && b.st !== 'huy' && diff(b.date) >= 0).sort((a, b) => a.date < b.date ? -1 : 1);
  const segs = S.seg ? [S.seg] : ['truong', 'khach', 'le'];
  return `<div class="card upc" style="margin-top:14px"><h2>Sắp tới · ${bk.filter((b) => segs.includes(segOf(cust(b.cid)))).length}<span class="r sm muted">Bấm từng nhóm để xổ danh sách</span></h2><div class="upgrid">${segs.map((g) => { const ev = bk.filter((b) => segOf(cust(b.cid)) === g), key = 'up|' + g;
    return `<details class="upseg sc-${g}" data-kopen="${key}" ${S.kOpen[key] ? 'open' : ''}><summary><span>${SEGICON[g]} ${esc(segName(g))}</span><b>${ev.length}</b><em>${ev.reduce((a, b) => a + b.kids, 0)} bé · ${ev.reduce((a, b) => a + b.adults, 0)} NL</em></summary>
      <ul class="list">${ev.map((b) => { const c = cust(b.cid); return `<li><div style="flex:1;min-width:0"><a href="#" data-c="${esc(b.cid)}"><b>${esc(c?.name)}</b></a><div class="sm muted">${dd(b.date)} · ${rel(b.date)} · ${esc(b.slot)} · ${b.kids} ${g === 'khach' ? 'khách' : 'bé'}${b.adults ? ' · ' + b.adults + ' NL' : ''}</div><div class="sm">${esc(b.prog)} <span class="chip st-${b.st}">${esc(bsName(b.st))}</span></div></div>
        <span class="row" style="gap:6px"><button class="btn sm ghost" data-bked="${esc(b.id)}">✎ Sửa</button><button class="btn sm sun" data-ticket="${esc(b.id)}">🎫 Mở vé</button></span></li>`; }).join('') || '<li class="muted">Không có.</li>'}</ul></details>`; }).join('')}</div></div>`;
}
{ const _lich = V.lich; V.lich = () => _lich().replace(/<details class="card" style="margin-top:14px"><summary[^]*?Booking sắp tới[^]*<\/details>\s*$/, upcomingBlock()); }
function ticketModal(bid) {
  const b = S.data.bookings.find((x) => x.id === bid); if (!b) return; const c = cust(b.cid) || {}, g = segOf(c), le = g === 'le';
  const food = (b.food || []).map((f) => `<li>${esc(f.n)} <b>× ${f.q}</b></li>`).join('');
  modal('🎫 Vé ' + b.id, `<div class="ticket sc-${g}"><div class="tk-h"><div><div class="sm">${esc(segName(g))} · ${esc(b.src || c.channel || '')}</div><div class="tk-n">${esc(c.name)}</div><div class="sm">${esc(c.phone || c.contact || '')}</div></div><div class="tk-code">${esc(b.id)}</div></div>
    <div class="tk-g"><div><span>Ngày</span><b>${dd(b.date)}</b></div><div><span>Buổi, giờ</span><b>${esc(b.slot)}</b></div><div><span>${le ? 'Người lớn' : 'Số ' + (g === 'khach' ? 'khách' : 'bé')}</span><b>${le ? b.adults : b.kids}</b></div><div><span>${le ? 'Bé' : 'Người lớn đi kèm'}</span><b>${le ? b.kids : b.adults}</b></div></div>
    <div class="tk-r"><span>Gói, chương trình</span><b>${esc(b.prog)}</b></div>
    ${le ? `<div class="tk-r"><span>Món đặt trước</span>${food ? `<ul>${food}</ul>` : '<b class="muted">Không đặt món</b>'}</div>` : ''}
    <div class="tk-r"><span>Khách yêu cầu</span><b>${esc(b.special || c.req || 'Không có')}</b></div>
    <div class="tk-g"><div><span>Cọc</span><b>${esc(b.dep || '—')}</b></div><div><span>Tình trạng</span><b>${esc(bsName(b.st))}</b></div><div><span>Phụ trách</span><b>${esc(c.owner || '')}</b></div><div><span>Check-in</span><b>${b.checkin ? esc(b.checkin) : 'Chưa'}</b></div></div></div>
    <p class="sm muted">Quầy quét QR vẫn làm ở trang Quầy website như cũ. Mở vé ở đây để xem khách là ai và đã yêu cầu gì.</p>`,
    `<button class="btn ghost" data-bked="${esc(b.id)}">✎ Sửa thông tin</button>${le ? `<a class="btn ghost" href="https://vuoncuangoai.com/quay/?b=${encodeURIComponent(b.id)}" target="_blank" rel="noopener">Trang Quầy ↗</a>` : ''}<button class="btn sun" data-close="1">Đóng</button>`);
}

// 6. Điều phối: giao theo tuần hoặc tháng
const weekStart = (d0) => { const d = pd(d0 || iso(T0)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
{ const _dp = V.dieuphoi; V.dieuphoi = () => { let h = _dp(); if (S.seg === 'le') return h;
  h = h.replace(/<label>Tháng<input type="month"/, `<label>Giao theo<select data-dpf="per"><option value="tuan" ${S.dpF.per === 'tuan' ? 'selected' : ''}>Tuần này (từ ${dd(weekStart())})</option><option value="thang" ${S.dpF.per !== 'tuan' ? 'selected' : ''}>Tháng</option></select></label><label ${S.dpF.per === 'tuan' ? 'hidden' : ''}>Tháng<input type="month"`);
  h = h.replace(/Mỗi Sale nhận <b>một<\/b> việc "Gọi trường được giao tháng này"/, 'Giao theo tuần hoặc tháng; mỗi Sale nhận <b>một</b> việc "Gọi trường được giao" cho tuần (hoặc tháng) đó');
  const wk = S.data.tasks.filter((t) => t.key.startsWith('assign:') && t.key.includes(':W'));
  h += `<div class="flag g sm" style="margin-top:14px"><b>Sale thấy gì?</b> Sale không mở trang Điều phối. Trường chị giao tự vào bảng Khách & follow-up của đúng người đó (tình trạng Chưa liên hệ), và việc "Gọi trường được giao" hiện ở Hôm nay của bạn đó, đồng thời ghi Task OS (Bộ phận Sale). Bạn đó tick từng trường đã gọi; chị xem tiến độ ở bảng Đội Sale.</div>`;
  if (wk.length) h += `<div class="card" style="margin-top:14px"><h2>Việc giao theo tuần</h2>${list(wk.map((o) => ['t', o]))}</div>`;
  return h; }; }
{ const _as = dpAssign; dpAssign = () => { if (S.dpF.per !== 'tuan') return _as();
  const ids = [...document.querySelectorAll('.dpck')].filter((x) => x.checked).map((x) => x.value); if (!ids.length) return toast('Tick chọn trường trước');
  const who = $('#dp-who').value, ws0 = weekStart(), key = 'assign:' + who + ':W' + ws0, picked = S.data.pool.filter((p) => ids.includes(p.id));
  picked.forEach((p) => S.data.customers.push({ id: 'SCH-' + p.id.slice(3), ws: 'doan', name: p.name, kind: p.kind, contact: '', phone: '', addr: p.area, km: p.km, need: '', budget: '', owner: who, stage: 'Chưa liên hệ', last: '', next: 'Gọi làm quen', nextDate: D(2), kids: p.kids, back: false, links: [], req: '', tl: [{ d: iso(T0), who: 'Chị', t: 'Giao cho ' + who + ' tuần từ ' + dd(ws0) }] }));
  S.data.pool = S.data.pool.filter((p) => !ids.includes(p.id));
  const ex = S.data.tasks.find((t) => t.key === key && !t.done), items = picked.map((p) => ({ name: 'Gọi ' + p.name + ' (' + p.area + ')', done: false }));
  if (ex) { ex.check.push(...items); ex.group = ex.check.length + ' trường chị giao'; }
  else { const t = addTask(key, '', 'Gọi trường được giao tuần từ ' + dd(ws0), 5, 'Chị điều phối', 'Sale', items); t.who = who; t.ws = 'doan'; t.group = picked.length + ' trường chị giao'; }
  save(); render(); toast('Đã giao ' + picked.length + ' trường cho ' + who + ' tuần này'); }; }

// 7. Bán sản phẩm: kênh TikTok Shop, Shopee… ghi tay, có mã đơn sàn
CFG0.orderChannels = [{ name: 'TikTok Shop' }, { name: 'Shopee' }, { name: 'Tại Vườn' }, { name: 'Zalo' }, { name: 'Facebook' }];
SCHEMA.orderChannels = { t: 'Kênh bán sản phẩm', f: [['name', 'Kênh']] };
const CH_ICON = { 'TikTok Shop': '🎵', Shopee: '🛒', 'Tại Vườn': '🏡', Zalo: '💬', Facebook: '📘' };
V.sanpham = () => {
  const os = S.data.orders || [], [a, b] = perRange('thang'), mo = os.filter((o) => o.date >= a && o.date <= b), chs = S.cfg.orderChannels.map((c) => c.name);
  const F = S.ochF || '', list0 = os.filter((o) => !F || o.ch === F).sort((x, y) => x.date < y.date ? 1 : -1);
  return `<div class="note">Đơn sản phẩm ghi tay theo kênh (TikTok Shop, Shopee, tại Vườn…). Sau này nối TikTok Shop, Shopee để đơn tự về đúng bảng này.</div>
    <div class="chgrid sec"><button class="chcard ${!F ? 'on' : ''}" data-och=""><span>Tháng này</span><b>${mo.length} đơn</b><em>${vnd(mo.reduce((s, o) => s + o.total, 0))}</em></button>${chs.map((c) => { const m = mo.filter((o) => o.ch === c); return `<button class="chcard ${F === c ? 'on' : ''}" data-och="${esc(c)}"><span>${CH_ICON[c] || '•'} ${esc(c)}</span><b>${m.length} đơn</b><em>${vnd(m.reduce((s, o) => s + o.total, 0))}</em></button>`; }).join('')}</div>
    <div class="card"><h2>Đơn ${F ? esc(F) : 'tất cả kênh'} · ${list0.length}<span class="r"><button class="btn sm sun" data-neworder="1">＋ Ghi đơn</button>${penV('products', 'Sửa sản phẩm')}${penV('orderChannels', 'Sửa kênh')}</span></h2>
    <div class="scroll"><table class="stack"><thead><tr><th>Mã đơn</th><th>Ngày</th><th>Kênh</th><th>Mã đơn sàn</th><th>Khách</th><th>Sản phẩm</th><th>SL</th><th>Tiền</th><th>Tình trạng</th></tr></thead><tbody>${list0.map((o) => `<tr><td>${esc(o.id)}</td><td>${dd(o.date)}</td><td>${CH_ICON[o.ch] || ''} ${esc(o.ch)}</td><td>${esc(o.ext || '—')}</td><td>${esc(o.who)}</td><td>${esc(o.item)}</td><td>${o.qty}</td><td>${vnd(o.total)}</td><td><select data-ost="${esc(o.id)}" aria-label="Tình trạng đơn">${['Chờ giao', 'Đang giao', 'Đã giao', 'Hoàn, huỷ'].map((s) => `<option ${o.st === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td colspan="9" class="muted">Chưa có đơn.</td></tr>'}</tbody></table></div></div>`;
};
orderModal = () => modal('Ghi đơn sản phẩm', `<div class="fg"><label>Kênh<select id="o-ch">${S.cfg.orderChannels.map((c) => `<option ${S.ochF === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label>Mã đơn trên sàn (nếu có)<input id="o-ext" placeholder="VD: 5789…"></label><label>Ngày<input type="date" id="o-d" value="${iso(T0)}"></label>
  <label>Sản phẩm<select id="o-i">${S.cfg.products.map((p) => `<option value="${esc(p.name)}">${esc(p.name)} · ${vnd(p.price)}</option>`).join('')}</select></label><label>Số lượng<input type="number" min="1" id="o-q" value="1"></label><label>Khách<input id="o-w"></label></div>`, `<button class="btn sun" data-doorder="1">Lưu đơn</button>`);
doOrder = () => { const p = S.cfg.products.find((x) => x.name === $('#o-i').value) || { price: 0 }, q = +$('#o-q').value || 1, d = ymd(), n = (S.data.orders || []).filter((o) => o.id.includes(d)).length + 1;
  (S.data.orders = S.data.orders || []).push({ id: `SP-${d}-${String(n).padStart(2, '0')}`, date: $('#o-d').value || iso(T0), ch: $('#o-ch').value, ext: $('#o-ext').value.trim(), item: p.name, qty: q, total: p.price * q, st: 'Chờ giao', who: $('#o-w').value || 'Khách' });
  save(); closeLayer(); render(); toast('Đã ghi đơn ' + $('#o-ch')?.value); };

S.kOpen = {}; S.dpF.per = 'thang';
// nâng cấp dữ liệu đã lưu trên máy chị
{ const _boot = boot; boot = (saved) => { _boot(saved);
  if (!S.cfg.acts?.length || S.cfg.acts[0].cost === undefined) S.cfg.acts = clone(ACTS6);
  S.cfg.stagesDoan.forEach((s) => { if (s.quote === undefined) s.quote = QUOTE_OK.includes(s.name) ? 'Có' : 'Không'; });
  for (const k of ['orderChannels', 'access', 'commission']) if (!S.cfg[k]) S.cfg[k] = clone(CFG0[k]);
  S.kOpen = S.kOpen || {}; S.dpF = S.dpF || {}; S.dpF.per = S.dpF.per || 'thang';
  if (S.q) fixActs(S.q);
  if (!VIEWS.some((v) => v[0] === S.view)) S.view = 'homnay';
  render(); }; }

// 8. Xem theo bộ phận: mỗi người chỉ thấy phần của mình
CFG0.access = [
  { k: 'founder', name: 'Chị (Founder)', who: '', views: 'all', deep: 'Có', cost: 'Có', phone: 'Có' },
  { k: 'ngoc', name: 'Sale · Ngọc', who: 'Ngọc', views: 'homnay, lich, khach, baogia, hotro, tailieu, hoahong', deep: 'Có', cost: 'Không', phone: 'Có' },
  { k: 'saleb', name: 'Sale · Sale B', who: 'Sale B', views: 'homnay, lich, khach, baogia, hotro, tailieu, hoahong', deep: 'Có', cost: 'Không', phone: 'Có' },
  { k: 'cs', name: 'CS · Linh (khách lẻ)', who: 'CS Linh', views: 'homnay, lich, khach, baogia, sanpham, hotro, tailieu, hoahong', deep: 'Có', cost: 'Không', phone: 'Có' },
  { k: 'finance', name: 'Tài chính', who: '', views: 'homnay, lich, khach, baogia, sanpham, hoahong', deep: 'Có', cost: 'Có', phone: 'Có' },
  { k: 'vanhanh', name: 'Vận hành', who: '', views: 'lich', deep: 'Không', cost: 'Không', phone: 'Không' },
  { k: 'quay', name: 'Quầy', who: '', views: 'lich', deep: 'Không', cost: 'Không', phone: 'Có' },
];
SCHEMA.access = { t: 'Ai xem được gì. Bản thật máy chủ chặn theo bảng này, không chỉ ẩn trên màn hình.', f: [['name', 'Người hoặc bộ phận'], ['who', 'Tên phụ trách (để trống = xem mọi khách)'], ['views', 'Trang được mở (all hoặc: homnay, lich, khach, dieuphoi, baogia, sanpham, hotro, tailieu, quytrinh, hoahong)'], ['deep', 'Mở hồ sơ khách (Có/Không)'], ['cost', 'Thấy giá vốn, biên lời (Có/Không)'], ['phone', 'Thấy số điện thoại (Có/Không)']] };
const allowedViews = () => { const a = ACC(); return a && a.views.trim() !== 'all' ? a.views.split(',').map((x) => x.trim()).filter(Boolean) : null; };
{ const _render = render; render = (kl) => { const al = allowedViews(); if (al && !al.includes(S.view)) S.view = al[0] || 'lich';
  _render(kl); if (al) $$('#tabs a').forEach((x) => { if (!al.includes(x.getAttribute('href').slice(1))) x.remove(); });
  let sw = $('#viewas'); if (!sw) { $('#editbtn').insertAdjacentHTML('beforebegin', `<label class="viewas"><span>Xem như</span><select id="viewas" aria-label="Xem như"></select></label>`); sw = $('#viewas'); sw.addEventListener('change', () => { S.as = sw.value === 'founder' ? '' : sw.value; S.tile = ''; render(); toast('Đang xem như: ' + sw.selectedOptions[0].text); }); }
  sw.innerHTML = (S.cfg.access || []).map((a) => `<option value="${esc(a.k)}" ${(S.as || 'founder') === a.k ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  $('#editbtn').hidden = !isBoss(); document.body.classList.toggle('shallow', !deep());
  if (ACC() && ACC().k !== 'founder' && ACC().k !== 'live') $('#app').insertAdjacentHTML('afterbegin', `<div class="asbar">👁 Đang xem như <b>${esc(ACC().name)}</b>${ACC().who ? ' · chỉ thấy khách và việc của ' + esc(ACC().who) : ''}${!deep() ? ' · chỉ xem danh sách và vé, không mở hồ sơ, không thấy giá' : ''}<button class="btn sm ghost" data-asback="1">Về xem như chị</button></div>`); }; }
{ const _c = c360; c360 = function (id) { if (!deep()) { const b = S.data.bookings.filter((x) => x.cid === id && x.st !== 'huy').sort((p, q) => p.date < q.date ? -1 : 1)[0]; if (b) return ticketModal(b.id); return toast('Bộ phận này chỉ xem danh sách khách'); } return _c(id); }; }
{ const _tm = ticketModal; ticketModal = (bid) => { _tm(bid); if (!deep()) { $$('.ticket .tk-g div').forEach((x) => { if (/Cọc/.test(x.textContent)) x.remove(); }); $$('.mbox [data-bked]').forEach((x) => x.remove()); }
  if (ACC() && !/có/i.test(ACC().phone || '')) { const n = $('.ticket .tk-h .sm:nth-child(3)'); if (n) n.remove(); } }; }

// 9. Kết quả và hoa hồng từng Sale
VIEWS.splice(VIEWS.findIndex((v) => v[0] === 'quytrinh'), 0, ['hoahong', 'Hoa hồng Sale']);
CFG0.commission = [
  { seg: 'Đoàn trường', how: '% doanh thu đoàn đã đi', v: 3, note: 'VÍ DỤ, chị chốt mức' },
  { seg: 'Đoàn khách', how: '% doanh thu đoàn đã đi', v: 3, note: 'VÍ DỤ, chị chốt mức' },
  { seg: 'Khách lẻ', how: 'đ mỗi lượt khách lẻ mình chăm đã đến', v: 10000, note: 'VÍ DỤ, chị chốt mức' },
];
SCHEMA.commission = { t: 'Cách tính hoa hồng Sale', f: [['seg', 'Nhóm khách'], ['how', 'Cách tính'], ['v', 'Mức (% hoặc đồng)', 'n'], ['note', 'Ghi chú']] };
const SEASON = () => { const y = T0.getMonth() >= 11 ? T0.getFullYear() : T0.getFullYear() - 1; return [`${y}-12-01`, `${y + 1}-03-31`, `Mùa 12/${y}–03/${y + 1}`]; };
function bkValue(b) { const qs = S.data.quotes.filter((q) => q.cid === b.cid && !/Đã thay/.test(q.state)).sort((x, y) => y.v - x.v); if (qs[0]?.total) return qs[0].total;
  if (b.ws !== 'doan') return 0; const p = S.cfg.programs.find((x) => (b.prog || '').startsWith(x.name)); return p ? tier(p, b.kids) * b.kids : 0; }
const bkEst = (b) => !S.data.quotes.some((q) => q.cid === b.cid && q.total && !/Đã thay/.test(q.state));
V.hoahong = () => {
  const P = S.hhP || 'mua', [a, z, lbl] = P === 'thang' ? [...perRange('thang'), 'Tháng này'] : P === 'quy' ? [...perRange('quy'), 'Quý này'] : SEASON();
  const ppl = [...new Set(S.cfg.salesTeam.map((m) => m.name).concat(['CS Linh']))].filter((p) => seeAll() || p === me());
  const rate = (g) => +(S.cfg.commission.find((x) => x.seg === segName(g)) || { v: 0 }).v;
  const rows = ppl.map((p) => { const cs = S.data.customers.filter((c) => c.owner === p), doan = cs.filter((c) => c.ws === 'doan');
    const bk = S.data.bookings.filter((b) => b.st !== 'huy' && b.date >= a && b.date <= z && cust(b.cid)?.owner === p);
    const sold = bk.filter((b) => ['giu', 'xn', 'xong'].includes(b.st)), done = bk.filter((b) => b.st === 'xong');
    const by = (arr, g) => arr.filter((b) => segOf(cust(b.cid)) === g);
    const val = (arr) => arr.reduce((s, b) => s + bkValue(b), 0);
    const com = ['truong', 'khach'].reduce((s, g) => s + Math.round(val(by(sold, g)) * rate(g) / 100), 0) + by(sold, 'le').length * rate('le');
    const comDone = ['truong', 'khach'].reduce((s, g) => s + Math.round(val(by(done, g)) * rate(g) / 100), 0) + by(done, 'le').length * rate('le');
    const fol = cs.filter((c) => !/Không tiếp tục|Đồng ý đặt đoàn|Đã đặt|Đã đến/.test(c.stage));
    const lateN = S.data.tasks.filter((t) => !t.done && t.who === p && diff(t.due) < 0).length;
    return { p, cs, doan, sold, done, by, val, com, comDone, fol, lateN, quoted: doan.filter((c) => /Đã gửi báo giá|Đang thương lượng/.test(c.stage)).length, meet: doan.filter((c) => c.stage === 'Đã hẹn gặp').length }; });
  const card = (r) => `<details class="salecard" data-kopen="hh|${esc(r.p)}" ${S.kOpen['hh|' + r.p] || !seeAll() ? 'open' : ''}><summary><div class="sp"><b>${esc(r.p)}</b><span class="sm muted">${esc((S.cfg.salesTeam.find((m) => m.name === r.p) || { area: 'Khách lẻ' }).area)}</span></div>
      <div class="sn"><div><b>${r.fol.length}</b><span>đang follow</span></div><div><b>${r.meet}</b><span>đã hẹn gặp</span></div><div><b>${r.quoted}</b><span>đã báo giá</span></div><div class="g"><b>${r.by(r.sold, 'truong').length}</b><span>trường chốt</span></div><div class="g"><b>${r.by(r.sold, 'khach').length}</b><span>đoàn khách chốt</span></div><div><b>${r.by(r.sold, 'le').length}</b><span>lượt khách lẻ</span></div><div class="m"><b>${vnd(r.com)}</b><span>hoa hồng tạm tính</span></div></div></summary>
    <div class="in"><div class="sm" style="margin-bottom:8px">Doanh thu đoàn đã chốt: <b>${vnd(r.val(r.sold.filter((b) => b.ws === 'doan')))}</b> · đã đi xong: <b>${vnd(r.val(r.done.filter((b) => b.ws === 'doan')))}</b> · hoa hồng được chi (đã đi xong): <b>${vnd(r.comDone)}</b>${r.lateN ? ` · <span style="color:var(--red)">${r.lateN} việc trễ</span>` : ''}</div>
      <h3 class="sm" style="margin:8px 0 4px">Đoàn đã chốt trong kỳ</h3><ul class="list">${r.sold.map((b) => `<li><div style="flex:1">${segTag(cust(b.cid))}<a href="#" data-c="${esc(b.cid)}"><b>${esc(cust(b.cid)?.name)}</b></a><div class="sm muted">${dd(b.date)} · ${b.kids} ${segOf(cust(b.cid)) === 'khach' ? 'khách' : 'bé'} · ${esc(b.prog)} · <span class="chip st-${b.st}">${esc(bsName(b.st))}</span></div></div>${b.ws === 'doan' ? `<b class="sm">${bkValue(b) ? vnd(bkValue(b)) + (bkEst(b) ? ' <span class="muted">(ước theo bảng giá)</span>' : '') : 'chưa có giá'}</b>` : ''}</li>`).join('') || '<li class="muted">Chưa có.</li>'}</ul>
      <h3 class="sm" style="margin:12px 0 4px">Sổ follow-up (khách đang theo)</h3><div class="scroll"><table class="stack"><thead><tr><th>Khách</th><th>Tình trạng</th><th>Liên hệ gần nhất</th><th>Bước tiếp, hạn</th><th></th></tr></thead><tbody>${r.fol.map((c) => { const last = (c.tl || []).slice(-1)[0]; return `<tr><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a></td><td><span class="chip ${esc(toneOf(c.stage))}">${esc(c.stage)}</span></td><td class="sm">${c.last ? rel(c.last) : 'chưa'}${last ? `<div class="muted">${esc(last.t)}</div>` : ''}</td><td class="sm">${esc(c.next || '—')}${c.nextDate ? `<div style="${diff(c.nextDate) < 0 ? 'color:var(--red);font-weight:700' : ''}">${rel(c.nextDate)}</div>` : ''}</td><td><button class="btn sm ghost" data-act="contact" data-cid="${esc(c.id)}">＋ Ghi follow-up</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Không có khách đang follow.</td></tr>'}</tbody></table></div></div></details>`;
  const tot = rows.reduce((s, r) => s + r.com, 0);
  return `<div class="row" style="margin-bottom:12px"><div class="filters" style="margin:0">${[['thang', 'Tháng này'], ['quy', 'Quý này'], ['mua', SEASON()[2]]].map(([k, l]) => `<button data-hhp="${k}" class="${P === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><span style="flex:1"></span>${pen('commission', 'Sửa cách tính hoa hồng')}</div>
    <div class="note">${esc(lbl)} (${dd(a)}–${dd(z)}). Đoàn tính cho Sale phụ trách khách. Đoàn trường, đoàn khách tính theo doanh thu báo giá đã chốt; khách lẻ tính theo lượt khách mình chăm. Hoa hồng tạm tính khi đã giữ chỗ, chỉ chi khi đoàn đi xong và thu đủ. Mức đang là <b>VÍ DỤ</b>: ${S.cfg.commission.map((c) => esc(c.seg) + ' ' + (c.v > 100 ? vnd(c.v) : c.v + '%')).join(' · ')}.</div>
    ${seeAll() ? `<div class="card sec scroll"><h2>So sánh các Sale · tổng hoa hồng tạm tính ${vnd(tot)}</h2><table class="stack"><thead><tr><th>Sale</th><th>Đang follow</th><th>Hẹn gặp</th><th>Đã báo giá</th><th>Trường chốt</th><th>Đoàn khách chốt</th><th>Lượt khách lẻ</th><th>Doanh thu đoàn</th><th>Hoa hồng tạm tính</th><th>Việc trễ</th></tr></thead><tbody>${rows.map((r) => `<tr><td><b>${esc(r.p)}</b></td><td>${r.fol.length}</td><td>${r.meet}</td><td>${r.quoted}</td><td>${r.by(r.sold, 'truong').length}</td><td>${r.by(r.sold, 'khach').length}</td><td>${r.by(r.sold, 'le').length}</td><td>${vnd(r.val(r.sold.filter((b) => b.ws === 'doan')))}</td><td><b>${vnd(r.com)}</b></td><td style="${r.lateN ? 'color:var(--red);font-weight:700' : ''}">${r.lateN}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <div class="salecards">${rows.map(card).join('')}</div>`;
};

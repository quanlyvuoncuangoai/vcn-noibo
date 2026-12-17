/* ===== Vòng 7 (17/12, 15:52) ===== */
// 1. Lịch: bỏ phần Sắp tới (nhìn lịch tháng là đủ)
{ const _l = V.lich; V.lich = () => _l().replace(/<div class="card upc"[^]*$/, ''); }

// 2. Khách & follow-up: hàng nút tình trạng, danh sách hiện ngay bên dưới
V.khach = () => {
  const seg = S.seg, q = S.search.toLowerCase();
  const mine = S.data.customers.filter((c) => (!seg || segOf(c) === seg) && (seeAll() || c.owner === me()));
  const stg = seg === 'le' ? S.cfg.stagesLe : seg ? S.cfg.stagesDoan : [...S.cfg.stagesDoan, ...S.cfg.stagesLe.filter((s) => !S.cfg.stagesDoan.some((d) => d.name === s.name))];
  if (S.kst && !stg.some((s) => s.name === S.kst)) S.kst = '';
  const f = mine.filter((c) => (!S.kst || c.stage === S.kst) && (!q || (c.name + c.phone + c.contact + c.id).toLowerCase().includes(q)));
  const owners = [...new Set(S.data.customers.map((c) => c.owner).concat(S.cfg.salesTeam.map((x) => x.name), ['CS Linh', 'Chưa giao']))];
  const late = (c) => S.data.tasks.some((t) => !t.done && t.cid === c.id && diff(t.due) < 0);
  const order = (c) => stg.findIndex((s) => s.name === c.stage);
  const pick = `<div class="typepick" role="group" aria-label="Chọn tệp khách">${[['', 'Tất cả', '✦'], ...SEGS.map(([g, l]) => [g, l, SEGICON[g]])].map(([g, l, ic]) => `<button data-seg="${g}" class="${(seg || '') === g ? 'on' : ''}"><span>${ic}</span>${esc(l)}<em>${S.data.customers.filter((c) => (!g || segOf(c) === g) && (seeAll() || c.owner === me())).length}</em></button>`).join('')}</div>`;
  const tabs = `<div class="sttabs" role="tablist" aria-label="Tình trạng"><button role="tab" data-kst="" class="${!S.kst ? 'on' : ''}">Tất cả<em>${mine.length}</em></button>${stg.filter((s) => seg || mine.some((c) => c.stage === s.name)).map((s) => { const n = mine.filter((c) => c.stage === s.name).length; return `<button role="tab" data-kst="${esc(s.name)}" class="t-${esc(s.tone || 'none')} ${S.kst === s.name ? 'on' : ''} ${n ? '' : 'zero'}"><i></i>${esc(s.name)}<em>${n}</em></button>`; }).join('')}${seg ? pen(seg === 'le' ? 'stagesLe' : 'stagesDoan', 'Sửa tình trạng') : ''}</div>`;
  const rows = f.slice().sort((a, b) => order(a) - order(b) || (a.name > b.name ? 1 : -1)).map((c) => `<tr class="${late(c) ? 'late' : ''}"><td>${seg ? '' : segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.id)} · ${esc(c.kind || '')}${c.phone ? ' · ' + esc(c.phone) : ''}${late(c) ? ' · <span style="color:var(--red);font-weight:700">có việc trễ</span>' : ''}</div></td><td>${stageSel(c)}</td>
    <td>${isBoss() ? `<select data-own="${esc(c.id)}" aria-label="Người phụ trách" style="min-width:8em">${owners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td></tr>`).join('');
  return `${pick}${tabs}
    <div class="row" style="margin:10px 0"><input id="srch" type="search" placeholder="Tìm tên, mã khách, số điện thoại" value="${esc(S.search)}" style="flex:1 1 220px"><button class="btn sun" data-newc="${seg === 'le' ? 'le' : 'doan'}">＋ Thêm khách</button><button class="btn ghost" data-addtask="">＋ Thêm việc</button></div>
    <div class="card scroll klist"><h2>${S.kst ? esc(S.kst) : 'Tất cả khách'} · ${f.length}</h2><table class="stack"><thead><tr><th>Tên khách</th><th>Tình trạng</th><th>Phụ trách</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="muted">Không có khách ở mục này.</td></tr>'}</tbody></table>
    <p class="sm muted" style="margin:8px 0 0">Đổi tình trạng ngay trong bảng, máy tự tạo việc tiếp theo. Bấm tên khách để mở hồ sơ.</p></div>${autoCard()}`;
};

// 3. Chương trình đoàn khách: chung khuôn với trường (gói có sẵn theo sĩ số + thiết kế riêng)
const GROUP_PROGS = [
  { code: 'VCN-DK-NUA-01', for: 'Đoàn khách', name: 'Nửa ngày làm nông, ăn mâm quê', time: 'Nửa ngày · 8:00–12:30', perks: 'Đón, vườn rau, lụm trứng, ăn trưa cơm quê', p30: 199000, p50: 189000, p80: 179000, p120: 169000, lo: 89456, hi: 89456, color: '#2c5b86', nodisc: '' },
  { code: 'VCN-DK-NGAY-01', for: 'Đoàn khách', name: 'Cả ngày Về quê cùng Ngoại', time: 'Cả ngày · 8:00–15:00', perks: 'Vườn rau, bắt cá, làm bánh ít, cơm quê, nước sâm', p30: 329000, p50: 309000, p80: 299000, p120: 289000, lo: 148228, hi: 148228, color: '#3d6f9a', nodisc: '' },
  { code: 'VCN-DK-TB-01', for: 'Đoàn khách', name: 'Team building đồng quê', time: 'Cả ngày · 8:00–16:00', perks: 'Trò chơi vận động, dân gian, cơm quê, đá bào', p30: 289000, p50: 279000, p80: 269000, p120: 259000, lo: 88948, hi: 88948, color: '#1d4f86', nodisc: '' },
];
SCHEMA.programs.f.splice(2, 0, ['for', 'Dùng cho (Trường / Đoàn khách)']);
SCHEMA.programs.t = 'Chương trình có sẵn (Product OS · Gói & Combo). Gói đoàn khách đang là VÍ DỤ, chị chốt giá.';
const progFor = (p) => p.for || 'Trường';
{ const _nq = newQuote; newQuote = (cid) => { const q = _nq(cid); if (q.tpl !== 'Trường') { q.mode = 'preset'; q.prog = GROUP_PROGS[0].code; } return q; }; }

// 4. Suất thầy cô và hoạt náo viên sửa ngay trong báo giá
{ const _ac = actCost; actCost = (q) => { const r = _ac(q); if (q.hnvN === '' || q.hnvN === undefined || q.hnvN === null) { if (+q.hnvPer && r.hnv) { const n = +q.kids || 0, h = Math.ceil(n / +q.hnvPer); const row = r.rows.find((x) => x.hnv); r.total -= row.sum; row.sum = h * (+q.hnvCost || +S.cfg.hnvCost[0]?.v || 0); row.qty = h + ' người'; r.total += row.sum; r.hnv = h; } }
  else { const h = +q.hnvN, unit = +q.hnvCost || +S.cfg.hnvCost[0]?.v || 0; let row = r.rows.find((x) => x.hnv); if (!row && h) { row = { name: 'Hoạt náo viên', hnv: 1, sum: 0 }; r.rows.push(row); } if (row) { r.total -= row.sum; row.sum = h * unit; row.qty = h + ' người'; row.unitTxt = vnd(unit) + '/người'; r.total += row.sum; } r.hnv = h; }
  if (+q.hnvCost) { const row = r.rows.find((x) => x.hnv); if (row) { const h = r.hnv; r.total -= row.sum; row.sum = h * +q.hnvCost; row.unitTxt = vnd(+q.hnvCost) + '/người'; r.total += row.sum; } }
  const n = +q.kids || 0; r.perKid = n ? r.total / n : 0; return r; }; }
{ const _calc = calc; calc = (q) => { if (q.mode === 'preset') { const isG = (S.cfg.groupPrograms || []).some((g) => g.code === q.prog); if ((q.tpl || 'Trường') !== 'Trường' && !isG) q.prog = (S.cfg.groupPrograms || GROUP_PROGS)[0].code; if ((q.tpl || 'Trường') === 'Trường' && isG) q.prog = S.cfg.programs[0].code; }
  const swap = S.cfg.programs; S.cfg.programs = swap.concat((S.cfg.groupPrograms || []).filter((g) => !swap.some((p) => p.code === g.code)));
  let k; try { k = _calc(q); } finally { S.cfg.programs = swap; }
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { price: 0, cost: 0 };
  const price = q.adultPrice !== '' && q.adultPrice !== undefined && q.adultPrice !== null ? +q.adultPrice : am.price;
  if (q.freeN !== '' && q.freeN !== undefined && q.freeN !== null) k.free = Math.min(+q.freeN, +q.teachers || 0);
  k.meals = Math.max(0, (+q.teachers || 0) - k.free) * price + (+q.parents || 0) * (+q.parentPrice || 0);
  k.total = k.prog + k.meals + k.svc; k.pre = Math.round(k.total / (1 + R('vat') / 100)); k.tax = k.total - k.pre;
  k.margin = k.pre ? (k.pre - k.costHi) / k.pre : 0; return k; }; }
{ const _ck = checks; checks = (q, k) => { const swap = S.cfg.programs; S.cfg.programs = swap.concat(S.cfg.groupPrograms || []); let out; try { out = _ck(q, k); } finally { S.cfg.programs = swap; }
  if (q.tpl !== 'Trường' && q.mode === 'preset') { const i = out.findIndex((x) => x.l === 'Giá theo sĩ số'); const n = +q.kids || 0; if (i >= 0) out[i] = n < 30 ? { l: 'Giá theo sĩ số', lv: 'y', t: 'Dưới 30 khách: báo giá riêng, cần chị duyệt' } : { l: 'Giá theo sĩ số', lv: 'y', t: `Bậc ${tierName(n).replace(/bé/g, 'người')}: ${vnd(k.unit)}/người. Bảng giá gói đoàn khách đang là VÍ DỤ, chị chốt trước khi gửi.` };
    const j = out.findIndex((x) => x.l === 'Tính khả thi chương trình'); if (j >= 0) out[j] = { l: 'Tính khả thi chương trình', lv: 'g', t: 'Gói đoàn khách có sẵn' }; }
  return out; }; }
{ const _ok = offerOk; offerOk = (o, q) => { const swap = S.cfg.programs; S.cfg.programs = swap.concat(S.cfg.groupPrograms || []); try { return _ok(o, q); } finally { S.cfg.programs = swap; } }; }

{ const _qv = quoteView; quoteView = () => { const q = S.q, TR = (q.tpl || 'Trường') === 'Trường', n = +q.kids || 0, L = q.locked ? 'disabled' : '';
  let h = _qv(); const k = calc(q);
  // B: đoàn khách có thẻ gói như trường
  if (!TR && q.mode === 'preset') { const cards = (S.cfg.groupPrograms || []).map((p) => `<button type="button" class="pc ${q.prog === p.code ? 'on' : ''}" data-prog="${esc(p.code)}" ${L}><div class="ph" style="background:${esc(p.color || '#2c5b86')}">${esc(p.name)}</div><div class="pb"><div class="pr">${vnd(tier(p, Math.max(n, 30)))}</div><div class="sm muted">${n >= 30 ? 'mỗi người · bậc ' + tierName(n).replace(/bé/g, 'người') : 'mỗi người · dưới 30 khách tính giá bậc 30, chị duyệt'}</div><div class="sm">${esc(p.time)}</div><div class="sm muted">${esc(p.perks)}</div><div class="sm" style="color:var(--amber)">Giá VÍ DỤ, chị chốt</div></div></button>`).join('');
    h = h.replace(/<p class="note">Bảng giá gói hiện chỉ có cho trường[^]*?<\/p>/, `<div class="pcards">${cards}</div>`); }
  // B: hoạt náo viên sửa được
  if (q.mode === 'custom') h = h.replace(/(<label class="sm muted">Giá bán\/)/, `<div class="fg hnvfg"><label>Số ${TR ? 'bé' : 'khách'} / 1 hoạt náo viên<input type="number" min="1" id="q-hnvPer" data-q="hnvPer" value="${esc(q.hnvPer || R('perGroup'))}" ${L}></label><label>Số hoạt náo viên (sửa tay)<input type="number" min="0" id="q-hnvN" data-q="hnvN" value="${esc(q.hnvN ?? '')}" placeholder="${k.hnv}" ${L}></label><label>Công 1 hoạt náo viên<input type="number" min="0" id="q-hnvCost" data-q="hnvCost" value="${esc(q.hnvCost || '')}" placeholder="${+S.cfg.hnvCost[0]?.v || 0}" ${L}></label></div>$1`);
  // C: suất thầy cô sửa được
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { price: 0 };
  h = h.replace(/(<label>Giá suất phụ huynh)/, `<label>Giá suất ${TR ? 'thầy cô' : 'HDV, trưởng đoàn'} (sửa cho đoàn này)<input type="number" min="0" id="q-adultPrice" data-q="adultPrice" value="${esc(q.adultPrice ?? '')}" placeholder="${am.price}" ${L}></label><label>Số suất tặng (để trống: máy tính theo ưu đãi)<input type="number" min="0" id="q-freeN" data-q="freeN" value="${esc(q.freeN ?? '')}" placeholder="${k.free || 0}" ${L}></label>$1`);
  h = h.replace(/<p class="sm">Ưu đãi suất ăn: cứ (\d+) bé tặng 1 suất thầy cô \(chọn ở khối D\)\.<\/p>/, `<p class="sm">Suất ${TR ? 'thầy cô' : 'HDV'}: ${+q.teachers || 0} suất · tặng ${k.free || 0} · tính tiền ${Math.max(0, (+q.teachers || 0) - (k.free || 0))} × ${vnd((q.adultPrice ?? '') !== '' ? +q.adultPrice : am.price)}. Ưu đãi mặc định: cứ $1 bé tặng 1 suất (chọn ở khối D).</p>`);
  // D: chỗ thêm, bỏ mã ưu đãi
  h = h.replace(/<button class="btn sm ghost" data-edit="offers" type="button">✎ Sửa mã ưu đãi<\/button>/, `<button class="btn sm sun" data-edit="offers" type="button">＋ Thêm, bỏ mã ưu đãi</button><span class="sm muted">Bản thật: danh sách mã nằm ở tab "Mã ưu đãi" trong Marketing OS, báo giá đọc theo.</span>`);
  return h; }; }
{ const _qv2 = quoteView; quoteView = () => { const q = S.q; if ((q.tpl || 'Trường') !== 'Trường') return _qv2(); const swap = S.cfg.programs; S.cfg.programs = swap.filter((p) => progFor(p) === 'Trường'); try { return _qv2(); } finally { S.cfg.programs = swap; } }; }

// 5. Hoa hồng Sale: lượt đặt thành công và hoa hồng nhận được
V.hoahong = () => {
  const P = S.hhP || 'mua', [a, z, lbl] = P === 'thang' ? [...perRange('thang'), 'Tháng này'] : P === 'quy' ? [...perRange('quy'), 'Quý này'] : SEASON();
  const ppl = [...new Set(S.cfg.salesTeam.map((m) => m.name).concat(['CS Linh']))].filter((p) => seeAll() || p === me());
  const rate = (g) => +(S.cfg.commission.find((x) => x.seg === segName(g)) || { v: 0 }).v;
  const comOf = (b) => { const g = segOf(cust(b.cid)); return g === 'le' ? rate('le') : Math.round(bkValue(b) * rate(g) / 100); };
  const rows = ppl.map((p) => { const bk = S.data.bookings.filter((b) => b.date >= a && b.date <= z && cust(b.cid)?.owner === p);
    const ok = bk.filter((b) => ['xn', 'xong'].includes(b.st)), wait = bk.filter((b) => b.st === 'giu');
    const n = (arr, g) => arr.filter((b) => segOf(cust(b.cid)) === g).length;
    return { p, ok, wait, n, earn: ok.reduce((s, b) => s + comOf(b), 0), paid: ok.filter((b) => b.st === 'xong').reduce((s, b) => s + comOf(b), 0), more: wait.reduce((s, b) => s + comOf(b), 0), rev: ok.reduce((s, b) => s + (b.ws === 'doan' ? bkValue(b) : 0), 0) }; }).sort((x, y) => y.earn - x.earn);
  const max = Math.max(1, ...rows.map((r) => r.earn + r.more));
  const line = (b) => { const c = cust(b.cid), g = segOf(c); return `<tr><td>${dd(b.date)}</td><td>${segTag(c)}<a href="#" data-c="${esc(b.cid)}"><b>${esc(c?.name)}</b></a></td><td>${b.kids}${b.adults ? ' + ' + b.adults + ' NL' : ''}</td><td>${g === 'le' ? '—' : vnd(bkValue(b)) + (bkEst(b) ? '<div class="sm muted">ước theo bảng giá</div>' : '')}</td><td><b>${vnd(comOf(b))}</b></td><td>${b.st === 'xong' ? '<span class="chip green">Đã đi, được chi</span>' : b.st === 'xn' ? '<span class="chip blue">Đã cọc, chờ ngày đi</span>' : '<span class="chip amber">Giữ chỗ, chờ cọc</span>'}</td></tr>`; };
  const card = (r, i) => `<div class="hhcard"><div class="hh-top"><div class="hh-av">${esc(r.p.split(' ').map((w) => w[0]).join('').slice(0, 2))}</div><div class="hh-n"><b>${i === 0 && r.earn ? '🏆 ' : ''}${esc(r.p)}</b><span>${esc((S.cfg.salesTeam.find((m) => m.name === r.p) || { area: 'Chăm khách lẻ' }).area)}</span></div>
      <div class="hh-earn"><span>Hoa hồng nhận được</span><b>${vnd(r.earn)}</b>${r.more ? `<em>+ ${vnd(r.more)} nếu ${r.wait.length} đoàn đang giữ chỗ cọc xong</em>` : ''}</div></div>
    <div class="hh-bar" aria-hidden="true"><i style="width:${r.earn / max * 100}%"></i><i class="w" style="width:${r.more / max * 100}%"></i></div>
    <div class="hh-stats"><div><b>${r.n(r.ok, 'truong')}</b><span>đoàn trường đặt thành công</span></div><div><b>${r.n(r.ok, 'khach')}</b><span>đoàn khách đặt thành công</span></div><div><b>${r.n(r.ok, 'le')}</b><span>lượt khách lẻ</span></div><div><b>${vnd(r.rev)}</b><span>doanh thu đoàn</span></div><div><b>${vnd(r.paid)}</b><span>đã đủ điều kiện chi</span></div></div>
    ${r.ok.length + r.wait.length ? `<details class="hh-list"><summary>Xem ${r.ok.length + r.wait.length} lượt đặt</summary><div class="scroll"><table class="stack"><thead><tr><th>Ngày đi</th><th>Khách</th><th>Số khách</th><th>Doanh thu</th><th>Hoa hồng</th><th>Tình trạng</th></tr></thead><tbody>${r.ok.concat(r.wait).sort((x, y) => x.date < y.date ? -1 : 1).map(line).join('')}</tbody></table></div></details>` : '<p class="sm muted" style="margin:8px 0 0">Chưa có lượt đặt trong kỳ.</p>'}</div>`;
  return `<div class="row" style="margin-bottom:12px"><div class="filters" style="margin:0">${[['thang', 'Tháng này'], ['quy', 'Quý này'], ['mua', SEASON()[2]]].map(([k, l]) => `<button data-hhp="${k}" class="${P === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><span style="flex:1"></span>${pen('commission', 'Sửa mức hoa hồng')}</div>
    <div class="hh-sum card sec"><div><span>${esc(lbl)}</span><b>${rows.reduce((s, r) => s + r.ok.length, 0)}</b><em>lượt đặt thành công</em></div><div><span>Tổng hoa hồng nhận được</span><b>${vnd(rows.reduce((s, r) => s + r.earn, 0))}</b><em>đã cọc hoặc đã đi</em></div><div><span>Có thể thêm</span><b>${vnd(rows.reduce((s, r) => s + r.more, 0))}</b><em>nếu đoàn đang giữ chỗ cọc xong</em></div></div>
    <div class="hhcards">${rows.map(card).join('')}</div>
    <p class="sm muted">Đặt thành công là đã cọc hoặc đã đi. Hoa hồng chi khi đoàn đi xong và thu đủ. Mức đang là VÍ DỤ: ${S.cfg.commission.map((c) => esc(c.seg) + ' ' + (c.v > 100 ? vnd(c.v) + '/lượt' : c.v + '%')).join(' · ')}. Khách đang theo xem ở Khách & follow-up.</p>`;
};

{ const _b = boot; boot = (saved) => { _b(saved); if (!S.cfg.groupPrograms) S.cfg.groupPrograms = clone(GROUP_PROGS); render(); }; }
CFG0.groupPrograms = GROUP_PROGS;
SCHEMA.groupPrograms = { t: 'Gói có sẵn cho đoàn khách (giá mỗi người, VÍ DỤ, chị chốt)', f: [['code', 'Mã'], ['name', 'Tên'], ['time', 'Thời lượng'], ['perks', 'Gồm'], ['p30', '30–49 người', 'n'], ['p50', '50–79 người', 'n'], ['p80', '80–119 người', 'n'], ['p120', 'Từ 120 người', 'n'], ['lo', 'Vốn/người', 'n'], ['hi', 'Vốn cao/người', 'n']] };


/* ---------- Vòng 4 ---------- */
VIEWS.splice(VIEWS.findIndex((v) => v[0] === 'baogia') + 1, 0, ['sanpham', 'Bán sản phẩm']);
const penV = (k, label) => `<button class="btn sm ghost" data-edit="${k}" type="button">✎ ${esc(label)}</button>`;
const SEGICON = { truong: '🏫', khach: '👥', le: '🏡' };
function perRange(p) {
  const t = new Date(T0); let a = new Date(t), b = new Date(t);
  if (p === 'tuan') { a.setDate(t.getDate() - ((t.getDay() + 6) % 7)); b = new Date(a); b.setDate(a.getDate() + 6); }
  if (p === 'thang') { a = new Date(t.getFullYear(), t.getMonth(), 1); b = new Date(t.getFullYear(), t.getMonth() + 1, 0); }
  if (p === 'quy') { const q = Math.floor(t.getMonth() / 3) * 3; a = new Date(t.getFullYear(), q, 1); b = new Date(t.getFullYear(), q + 3, 0); }
  if (p === 'nam') { a = new Date(t.getFullYear(), 0, 1); b = new Date(t.getFullYear(), 11, 31); }
  return [iso(a), iso(b)];
}
const PER = [['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng'], ['quy', 'Quý']];
function quoteTotal(qid) { const qs = S.data.quotes.filter((q) => q.id === qid && !/Đã thay/.test(q.state)).sort((a, b) => b.v - a.v); return qs[0]?.total || 0; }
function salesKpis() {
  const p = S.per || 'thang', [a, b] = perRange(p);
  const bk = S.data.bookings.filter((x) => vis(x) && x.st !== 'huy' && x.date >= a && x.date <= b);
  const dn = bk.filter((x) => x.ws === 'doan'), le = bk.filter((x) => x.ws === 'le');
  const lastQ = (cid) => S.data.quotes.filter((q) => q.cid === cid && !/Đã thay/.test(q.state)).sort((a, b) => b.v - a.v)[0]?.total || 0;
  const rev = dn.reduce((s, x) => s + (x.quote ? quoteTotal(x.quote) : lastQ(x.cid)), 0);
  const qs = S.data.quotes.filter((q) => vis(q) && q.at >= a && q.at <= b && !/Nháp/.test(q.state));
  const dep = bk.filter((x) => /xn|xong/.test(x.st)).length;
  const cells = [[dn.length, 'đoàn đến'], [le.length, 'đơn khách lẻ'], [bk.reduce((s, x) => s + x.kids + x.adults, 0), 'tổng khách'], [vnd(rev), 'doanh thu đoàn dự kiến'], [qs.length, 'báo giá đã gửi'], [dep, 'đơn đã cọc, đã đến']];
  return `<section class="card kq sec"><div class="kqh"><h2 style="margin:0">📈 Kết quả bán hàng</h2><div class="seg2" role="group" aria-label="Chọn kỳ">${PER.map(([k, l]) => `<button type="button" data-per="${k}" class="${p === k ? 'on' : ''}" aria-pressed="${p === k}">${l}</button>`).join('')}</div><span class="sm muted">${dd(a)}${a !== b ? ' – ' + dd(b) : ''}</span></div>
    <div class="kpis">${cells.map(([n, l]) => `<div><b>${n}</b><span>${esc(l)}</span></div>`).join('')}</div></section>`;
}
V.homnay = () => {
  const ms = S.cfg.metrics, sel = S.tile && ms.find((m) => m.k === S.tile);
  const tile = (m) => { const r = metric(m.k), n = r ? r.length : '–';
    const cls = m.k === 'issue' && n ? 'warn' : m.k === 'appr' && n ? 'amber' : n === 0 ? 'zero' : '';
    return `<button class="tile ${cls} ${S.tile === m.k ? 'sel' : ''}" data-tile="${esc(m.k)}"><b>${n}</b><span class="tn">${esc(m.l)}</span></button>`; };
  const segCards = !S.seg ? `<div class="segcards sec">${SEGS.map(([g, l]) => { const cs = S.data.customers.filter((c) => segOf(c) === g && !/Không tiếp tục/.test(c.stage)); const tk = S.data.tasks.filter((t) => !t.done && segOf(cust(t.cid)) === g); const bk = S.data.bookings.filter((b) => segOf(cust(b.cid)) === g && b.st !== 'huy' && diff(b.date) >= 0 && diff(b.date) <= 14);
    return `<button class="segcard sc-${g}" data-seg="${g}"><span class="t">${SEGICON[g]} ${esc(l)}</span><span class="sm"><b>${cs.length}</b> khách · <b>${tk.length}</b> việc · <b>${bk.length}</b> booking 14 ngày</span></button>`; }).join('')}</div>` : '';
  const work = (metric('work') || []).map((x) => x[1]);
  const people = [...new Set(work.map((t) => t.who))];
  const byWho = people.map((w) => { const ts = work.filter((t) => t.who === w), late = ts.filter((t) => diff(t.due) < 0).length;
    return `<div class="whog"><div class="whoh"><b>${esc(w)}</b><span class="sm muted">${ts.length} việc${late ? ` · <span style="color:var(--red)">${late} quá hạn</span>` : ''}</span></div><ul class="list">${ts.map((t) => itemLi(['t', t])).join('')}</ul></div>`; }).join('');
  const up = metric('book') || [];
  return `${salesKpis()}${segCards}
    <div class="tiles6 sec">${ms.map(tile).join('')}</div>
    ${sel ? `<div class="card sec"><h2>${esc(sel.l)}<span class="r"><button class="btn sm ghost" data-tile="${esc(sel.k)}">Đóng</button></span></h2><p class="sm muted" style="margin-top:-6px">${esc(sel.d || '')}</p>${metric(sel.k) ? list(metric(sel.k)) : '<p class="muted">Ô này chị mới thêm, khi đưa lên em nối dữ liệu theo ghi chú.</p>'}</div>` : ''}
    <div class="grid g2"><div class="card"><h2>✅ Công việc cần làm · ${work.length}<span class="r"><button class="btn sm sun" data-addtask="">＋ Thêm việc</button></span></h2>${byWho || '<p class="muted">Không có việc nào. 👏</p>'}</div>
    <div class="card"><h2>📅 Booking sắp tới · ${up.length}<span class="r"><a href="#lich">Mở lịch</a></span></h2>${up.length ? `<ul class="list">${up.slice(0, 10).map(itemLi).join('')}</ul>` : '<p class="muted">Chưa có booking 14 ngày tới.</p>'}</div></div>
    <div class="row" style="margin-top:12px;justify-content:flex-end">${penV('metrics', 'Sửa ô số')}${noteBtn('homnay')}</div>`;
};

/* ---------- Lịch khách gọn ---------- */
V.lich = () => {
  const bk = S.data.bookings.filter((b) => vis(b) && b.st !== 'huy');
  const by = {}; bk.forEach((b) => (by[b.date] = by[b.date] || []).push(b));
  const segs = S.seg ? [S.seg] : ['truong', 'khach', 'le'];
  const cnt = (ev, g) => ev.filter((b) => segOf(cust(b.cid)) === g);
  const unit = { truong: 'trường', khach: 'đoàn', le: 'lẻ' };
  const cell = (d, off) => { const s = iso(d), ev = by[s] || []; const tot = ev.reduce((a, b) => a + b.kids + b.adults, 0);
    return `<div class="day ${off ? 'off' : ''} ${s === iso(T0) ? 'today' : ''} ${s === S.calDay ? 'sel' : ''}" data-day="${s}" tabindex="0"><div class="n">${d.getDate()}${tot ? `<em>${tot}</em>` : ''}</div>${segs.map((g) => { const n = cnt(ev, g).length; return n ? `<div class="cn sg-${g}" title="${n} ${unit[g]}">${SEGICON[g]} ${n}</div>` : ''; }).join('')}</div>`; };
  const m = pd(S.calM); let cs = [];
  if (S.calMode === 'tuan') { const d0 = pd(S.calDay); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7)); for (let i = 0; i < 7; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); cs.push(cell(d, false)); } }
  else { const st = new Date(m); st.setDate(1 - ((m.getDay() + 6) % 7)); for (let i = 0; i < 42; i++) { const d = new Date(st); d.setDate(st.getDate() + i); if (i >= 35 && d.getMonth() !== m.getMonth()) break; cs.push(cell(d, d.getMonth() !== m.getMonth())); } }
  const grid = `<div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => `<div class="dow">${x}</div>`).join('')}${cs.join('')}</div>`;
  const day = by[S.calDay] || [], tot = dayTotal(S.calDay), cap = R('cap');
  const groups = segs.map((g) => ({ g, ev: cnt(day, g) }));
  const pick = S.dseg && groups.some((x) => x.g === S.dseg && x.ev.length) ? S.dseg : (groups.find((x) => x.ev.length) || {}).g;
  const tiles = groups.map(({ g, ev }) => { const k = ev.reduce((a, b) => a + b.kids, 0), ad = ev.reduce((a, b) => a + b.adults, 0);
    return `<button class="dtile sc-${g} ${pick === g ? 'on' : ''}" data-dseg="${g}" ${ev.length ? '' : 'disabled'}><span class="t">${SEGICON[g]} ${esc(segName(g))}</span><b>${ev.length}</b><span class="sm">${g === 'le' ? 'đơn' : 'đoàn'} · ${k} bé · ${ad} người lớn</span></button>`; }).join('');
  const sel = (groups.find((x) => x.g === pick) || { ev: [] }).ev;
  let detail = '<p class="muted">Ngày này chưa có khách.</p>';
  if (pick === 'le' && sel.length) { const food = {}; sel.forEach((b) => (b.food || []).forEach((f) => (food[f.n] = (food[f.n] || 0) + f.q)));
    detail = `<div class="kitchen"><b>Bếp cần chuẩn bị</b><span>${sel.reduce((a, b) => a + b.adults, 0)} người lớn · ${sel.reduce((a, b) => a + b.kids, 0)} bé</span>${Object.keys(food).length ? Object.entries(food).map(([n, q]) => `<span class="chip brand">${esc(n)} × ${q}</span>`).join('') : '<span class="sm muted">Chưa có món đặt trước</span>'}</div>
      <div class="scroll"><table class="stack"><thead><tr><th>Khách</th><th>Buổi</th><th>Người lớn</th><th>Bé</th><th>Gói</th><th>Món đặt trước</th><th>Cọc</th><th></th></tr></thead><tbody>${sel.map((b) => `<tr><td><a href="#" data-c="${esc(b.cid)}"><b>${esc(cust(b.cid)?.name)}</b></a><div class="sm muted">${esc(cust(b.cid)?.phone || '')} · ${esc(b.src || '')}</div></td><td>${esc(b.slot)}</td><td>${b.adults}</td><td>${b.kids}</td><td>${esc(b.prog)}</td><td>${(b.food || []).map((f) => esc(f.n) + ' × ' + f.q).join(', ') || '—'}${b.special ? `<div class="sm muted">${esc(b.special)}</div>` : ''}</td><td>${esc(b.dep)}</td><td><button class="btn sm ghost" data-bked="${esc(b.id)}">✎</button></td></tr>`).join('')}</tbody></table></div>`; }
  else if (sel.length) detail = `<div class="scroll"><table class="stack jday"><colgroup><col style="width:20%"><col style="width:9%"><col style="width:11%"><col style="width:9%"><col style="width:13%"><col style="width:7%"><col><col style="width:9%"></colgroup><thead><tr><th>${pick === 'truong' ? 'Trường' : 'Đoàn'}</th><th>Số khách</th><th>Chương trình</th><th>Giờ</th><th>Tình trạng</th><th>Cọc</th><th>Lưu ý</th><th>Phụ trách</th></tr></thead><tbody>${sel.map((b) => { const c = cust(b.cid);
    return `<tr class="click" data-c="${esc(b.cid)}" style="cursor:pointer" title="Mở hồ sơ"><td><a href="#" data-c="${esc(b.cid)}"><b>${esc(c?.name)}</b></a>${jWho(c) ? `<div class="sm muted">${esc(jWho(c))}</div>` : ''}</td><td>${b.kids} ${pick === 'truong' ? 'bé' : 'khách'} · ${b.adults} NL</td><td>${esc(b.prog)}</td><td>${esc(b.slot)}</td><td><span class="chip st-${b.st}">${esc(bsName(b.st))}</span></td><td>${esc(b.dep)}</td><td>${esc(b.special || '—')}</td><td>${esc(c?.owner || '')}</td></tr>`; }).join('')}</tbody></table></div>`;
  const up = bk.filter((b) => diff(b.date) >= 0).sort((a, b) => a.date < b.date ? -1 : 1);
  return `<div class="grid lichg"><div class="card"><div class="row" style="margin-bottom:10px">
      <div class="filters" style="margin:0">${[['tuan', 'Tuần'], ['thang', 'Tháng']].map(([k, l]) => `<button data-cal="${k}" class="${S.calMode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${S.calMode === 'tuan' ? `<button class="btn sm ghost" data-dm="-7" aria-label="Tuần trước">‹</button><button class="btn sm ghost" data-dm="7" aria-label="Tuần sau">›</button>` : `<button class="btn sm ghost" data-mm="-1" aria-label="Tháng trước">‹</button><b>Tháng ${m.getMonth() + 1}/${m.getFullYear()}</b><button class="btn sm ghost" data-mm="1" aria-label="Tháng sau">›</button>`}
      <button class="btn sm ghost" data-today="1">Hôm nay</button></div>${grid}<div class="row sm muted" style="margin-top:8px">${segs.map((g) => `<span class="cn sg-${g}">${SEGICON[g]} ${esc(segName(g))}</span>`).join('')}<span>· số góc phải là tổng khách</span></div></div>
    <div class="card"><h2>${dd(S.calDay)} · ${rel(S.calDay)}<span class="r"><a class="btn sm sun" href="#baogia">＋ Đặt chỗ</a></span></h2>
      <div class="sm muted">Cả Vườn: ${tot}/${cap} khách · còn nhận ${Math.max(cap - tot, 0)}</div><div class="cap" style="margin:6px 0 12px"><i style="width:${Math.min(100, tot / cap * 100)}%;background:${tot / cap > .9 ? 'var(--red)' : tot / cap > .7 ? 'var(--amber)' : 'var(--green)'}"></i></div>
      <div class="dtiles">${tiles}</div>${detail}</div></div>
    <details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">Booking sắp tới · ${up.length}</summary>${up.length ? `<ul class="list">${up.map(bkLi).join('')}</ul>` : '<p class="muted">Không có.</p>'}</details>`;
};

/* ---------- Bán sản phẩm ---------- */
V.sanpham = () => {
  const os = S.data.orders || [], [a, b] = perRange('thang'), mo = os.filter((o) => o.date >= a && o.date <= b);
  const chs = [...new Set(os.map((o) => o.ch))];
  return `<div class="note">Theo dõi khách mua sản phẩm của Vườn (tại Vườn, TikTok Shop, Zalo, Shopee). Bản thử ghi tay; sau này nối TikTok Shop để đơn tự về.</div>
    <div class="kpis card sec">${[[mo.length, 'đơn tháng này'], [vnd(mo.reduce((s, o) => s + o.total, 0)), 'doanh thu sản phẩm'], ...chs.map((c) => [mo.filter((o) => o.ch === c).length, 'đơn ' + c])].map(([n, l]) => `<div><b>${n}</b><span>${esc(l)}</span></div>`).join('')}</div>
    <div class="card"><h2>Đơn sản phẩm · ${os.length}<span class="r"><button class="btn sm sun" data-neworder="1">＋ Ghi đơn</button>${penV('products', 'Sửa danh sách sản phẩm')}</span></h2>
    <div class="scroll"><table class="stack"><thead><tr><th>Mã đơn</th><th>Ngày</th><th>Kênh</th><th>Khách</th><th>Sản phẩm</th><th>SL</th><th>Tiền</th><th>Tình trạng</th></tr></thead><tbody>${os.slice().sort((x, y) => x.date < y.date ? 1 : -1).map((o) => `<tr><td>${esc(o.id)}</td><td>${dd(o.date)}</td><td>${esc(o.ch)}</td><td>${esc(o.who)}</td><td>${esc(o.item)}</td><td>${o.qty}</td><td>${vnd(o.total)}</td><td><span class="chip ${o.st === 'Đã giao' ? 'green' : 'amber'}">${esc(o.st)}</span></td></tr>`).join('')}</tbody></table></div></div>`;
};
function orderModal() {
  modal('Ghi đơn sản phẩm', `<div class="fg"><label>Sản phẩm<select id="o-i">${S.cfg.products.map((p) => `<option value="${esc(p.name)}">${esc(p.name)} · ${vnd(p.price)}</option>`).join('')}</select></label><label>Số lượng<input type="number" min="1" id="o-q" value="1"></label>
    <label>Kênh<select id="o-ch"><option>Tại Vườn</option><option>TikTok Shop</option><option>Zalo</option><option>Shopee</option></select></label><label>Khách<input id="o-w"></label></div>`, `<button class="btn sun" data-doorder="1">Lưu đơn</button>`);
}
function doOrder() {
  const p = S.cfg.products.find((x) => x.name === $('#o-i').value) || { price: 0 }, q = +$('#o-q').value || 1, d = ymd(), n = (S.data.orders || []).filter((o) => o.id.includes(d)).length + 1;
  (S.data.orders = S.data.orders || []).push({ id: `SP-${d}-${String(n).padStart(2, '0')}`, date: iso(T0), ch: $('#o-ch').value, item: p.name, qty: q, total: p.price * q, st: 'Chờ giao', who: $('#o-w').value || 'Khách' });
  save(); closeLayer(); render(); toast('Đã ghi đơn');
}
function newCid(ws, kind) {
  const p = ws === 'le' ? 'KL' : ((S.cfg.custTypes.find((t) => t.name === kind) || {}).tpl === 'Trường' ? 'SCH' : 'ORG'), d = ymd();
  const n = S.data.customers.filter((c) => c.id.startsWith(`${p}-${d}`)).length + 1; return `${p}-${d}-${String(n).padStart(2, '0')}`;
}
const leCard = (c) => { const bs = S.data.bookings.filter((b) => b.cid === c.id && b.st !== 'huy');
  return `<div class="card"><h2>🎟️ Vé và email</h2><p class="sm muted" style="margin-top:-6px">Khách lẻ không có tủ hồ sơ. Chỉ gửi vé QR và email xác nhận.</p>${bs.length ? `<ul class="list">${bs.map((b) => `<li><div class="body"><div class="t">${esc(b.id)} · ${dd(b.date)} ${esc(b.slot)}</div><div class="s">${b.email ? '✓ ' + esc(b.email) : 'Chưa gửi email'}</div></div><a class="btn sm ghost" href="https://vuoncuangoai.com/quay/?b=${encodeURIComponent(b.id)}" target="_blank" rel="noopener">Mở vé QR ↗</a></li>`).join('')}</ul>` : '<p class="muted">Chưa có đơn.</p>'}</div>`; };

// Dưới tên trường chỉ ghi người đại diện; ghi chú dài đã nằm ở cột Lưu ý (chị dặn 19/12: không bỏ chung)
function jWho(c) { const t = String((c && c.contact) || '').trim(); if (!t) return ''; const f = t.split(/[.\n;]/)[0].trim(); return f.length > 45 ? f.slice(0, 42) + '…' : f; }

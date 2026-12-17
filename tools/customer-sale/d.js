/* ===== CÁC MÀN HÌNH ===== */
const VIEWS = [['homnay', 'Hôm nay'], ['lich', 'Lịch khách'], ['khach', 'Khách & follow-up'], ['dieuphoi', 'Điều phối'], ['baogia', 'Báo giá & đặt chỗ'], ['hotro', 'Hỗ trợ & khiếu nại'], ['tailieu', 'Tài liệu tư vấn'], ['rasoat', 'Rà soát & dữ liệu'], ['gopy', 'Chỉnh & góp ý']];
const V = {};

const mixBar = (k) => `<div class="mixbar"><span class="sm muted">Đang xem: <b>${esc(S.seg ? segName(S.seg) : 'cả 3 nhóm khách')}</b> · đổi ở nút trên cùng</span><span style="flex:1"></span>${k}</div>`;
V.homnay = () => {
  const ms = S.cfg.metrics;
  const tile = (m) => { const r = metric(m.k); const n = r ? r.length : '–';
    const cls = (m.k === 'issue' || m.k === 'contact') && n ? 'warn' : m.k === 'appr' && n ? 'amber' : n === 0 ? 'zero' : '';
    return `<button class="tile ${cls} ${S.tile === m.k ? 'sel' : ''}" data-tile="${esc(m.k)}"><span class="tl1"><b>${n}</b><span class="tn">${esc(m.l)}</span></span><span class="td">${esc(m.d || '')}</span>${r ? '' : '<span class="sm muted">chưa nối dữ liệu</span>'}</button>`; };
  const sel = S.tile && ms.find((m) => m.k === S.tile);
  const by = (k) => (metric(k) || []);
  const segCount = SEGS.map(([g, l]) => { const cs = S.data.customers.filter((c) => segOf(c) === g); const bk = S.data.bookings.filter((b) => segOf(cust(b.cid)) === g && b.st !== 'huy' && diff(b.date) >= 0 && diff(b.date) <= 14);
    const tk = S.data.tasks.filter((t) => !t.done && segOf(cust(t.cid)) === g); return `<button class="card" data-seg="${g}" style="text-align:left;cursor:pointer"><div class="t"><span class="sg sg-${g}">${esc(l)}</span></div><div class="sm" style="margin-top:6px"><b>${cs.filter((c) => !/Không tiếp tục/.test(c.stage)).length}</b> khách · <b>${tk.length}</b> việc mở · <b>${bk.length}</b> booking 14 ngày</div></button>`; }).join('');
  return mixBar(pen('metrics', 'Sửa ô số') + noteBtn('homnay')) + `
    ${!S.seg ? `<div class="grid g3" style="margin-bottom:12px">${segCount}</div>` : ''}
    <div class="tiles sec">${ms.map(tile).join('')}</div>
    ${sel ? `<div class="card" style="margin-bottom:14px"><h2>${esc(sel.l)}<span class="r"><button class="btn sm ghost" data-tile="${esc(sel.k)}">Đóng</button></span></h2><p class="sm muted" style="margin-top:-6px">${esc(sel.d || '')}</p>${metric(sel.k) ? list(metric(sel.k)) : '<p class="muted">Ô này chị mới thêm. Khi đưa lên hệ thống em nối nguồn dữ liệu theo ghi chú của chị.</p>'}</div>` : ''}
    <div class="grid g2"><div class="card"><h2>📞 Cần liên hệ · ${by('contact').length}<span class="r"><button class="btn sm sun" data-addtask="">＋ Thêm việc</button></span></h2>${list(by('contact'))}</div>
    <div class="card"><h2>📅 Booking sắp tới<span class="r"><a href="#lich">Mở lịch</a></span></h2>${by('book').length ? `<ul class="list">${by('book').slice(0, 8).map(itemLi).join('')}</ul>` : '<p class="muted">Chưa có lịch 14 ngày tới.</p>'}</div></div>
    <h2 style="margin:22px 0 10px;font-size:20px">📈 Kết quả bán hàng ${S.seg ? '· ' + esc(segName(S.seg)) : ''}</h2>${V.ketqua()}`;
};

/* ---------- Lịch khách ---------- */
const dayTotal = (s) => S.data.bookings.filter((b) => b.date === s && !/huy/.test(b.st)).reduce((a, b) => a + b.kids + b.adults, 0);
V.lich = () => {
  const bk = S.data.bookings.filter((b) => vis(b));
  const by = {}; bk.forEach((b) => (by[b.date] = by[b.date] || []).push(b));
  const legend = S.cfg.bookState.map((x) => `<span class="chip st-${esc(x.k)}">${esc(x.name)}</span>`).join(' ');
  const cell = (d, off) => { const s = iso(d), ev = by[s] || []; const tot = ev.filter((b) => b.st !== 'huy').reduce((a, b) => a + b.kids + b.adults, 0);
    return `<div class="day ${off ? 'off' : ''} ${s === iso(T0) ? 'today' : ''} ${s === S.calDay ? 'sel' : ''}" data-day="${s}" tabindex="0"><div class="n">${d.getDate()}${tot ? `<em>${tot}</em>` : ''}</div>${ev.slice(0, 3).map((b) => `<div class="ev st-${b.st}" data-c="${esc(b.cid)}" title="Mở hồ sơ khách">${b.ws === 'le' ? '🏡 ' + (b.adults + b.kids) + ' khách lẻ' : (segOf(cust(b.cid)) === 'khach' ? '👥 ' : '🏫 ') + esc(cust(b.cid)?.name.replace(/^Trường /, ''))}</div>`).join('')}${ev.length > 3 ? `<div class="ev">+${ev.length - 3}</div>` : ''}</div>`; };
  let grid = '';
  const m = pd(S.calM);
  if (S.calMode === 'thang') { const st = new Date(m); st.setDate(1 - ((m.getDay() + 6) % 7)); const cs = [];
    for (let i = 0; i < 42; i++) { const d = new Date(st); d.setDate(st.getDate() + i); if (i >= 35 && d.getMonth() !== m.getMonth()) break; cs.push(cell(d, d.getMonth() !== m.getMonth())); }
    grid = `<div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => `<div class="dow">${x}</div>`).join('')}${cs.join('')}</div>`; }
  else if (S.calMode === 'tuan') { const d0 = pd(S.calDay); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7)); const cs = [];
    for (let i = 0; i < 7; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); cs.push(cell(d, false)); }
    grid = `<div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => `<div class="dow">${x}</div>`).join('')}${cs.join('')}</div>`; }
  const day = by[S.calDay] || [], tot = dayTotal(S.calDay), cap = R('cap');
  const live = day.filter((b) => b.st !== 'huy'); const kids = live.reduce((a, b) => a + b.kids, 0), ad = live.reduce((a, b) => a + b.adults, 0);
  const detail = `<div class="card"><h2>${dd(S.calDay)} · ${rel(S.calDay)}<span class="r">${noteBtn('lich-ngay')}</span></h2>
    <p style="margin:0 0 6px"><b>${live.length}</b> đơn · <b>${kids}</b> bé · <b>${ad}</b> người lớn</p>
    <div class="sm muted">Sức chứa cả Vườn ngày này (gồm đoàn và khách lẻ): ${tot}/${cap} · còn nhận ${Math.max(cap - tot, 0)} khách</div>
    <div class="cap" style="margin:6px 0 12px"><i style="width:${Math.min(100, tot / cap * 100)}%;background:${tot / cap > .9 ? 'var(--red)' : tot / cap > .7 ? 'var(--amber)' : 'var(--green)'}"></i></div>
    ${day.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Khách</th><th>Số khách</th><th>Chương trình</th><th>Khung giờ</th><th>Giữ chỗ</th><th>Cọc</th><th>Yêu cầu riêng</th><th></th></tr></thead><tbody>${day.map((b) => `<tr class="click" data-c="${esc(b.cid)}" style="cursor:pointer" title="Bấm để mở hồ sơ khách"><td>${segTag(cust(b.cid))}<b>${esc(cust(b.cid)?.name)}</b>${b.src ? `<div class="sm muted">${esc(b.src)}</div>` : ''}</td><td>${b.kids} bé · ${b.adults} NL</td><td>${esc(b.prog)}</td><td>${esc(b.slot)}</td><td><span class="chip st-${b.st}">${esc(bsName(b.st))}</span>${b.holdTo ? `<div class="sm muted">giữ tới ${dd(b.holdTo)}</div>` : ''}</td><td>${esc(b.dep)}</td><td>${esc(b.special || '—')}</td><td><button class="btn sm ghost" data-bked="${esc(b.id)}">✎ Sửa</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Chưa có khách ngày này.</p>'}</div>`;
  const up = bk.filter((b) => diff(b.date) >= 0 && b.st !== 'huy').sort((a, b) => a.date < b.date ? -1 : 1);
  const web = up.filter((b) => /Website/.test(b.src || '')), rest = up.filter((b) => !/Website/.test(b.src || ''));
  const booking = `<div class="card sec" style="margin-top:14px"><h2>📌 Đặt chỗ & booking sắp tới · ${up.length}<span class="r"><a class="btn sm sun" href="#baogia">＋ Báo giá, đặt chỗ</a></span></h2>
    <p class="sm muted" style="margin-top:-6px">Bấm vào một dòng để mở hồ sơ khách. Booking chỉ thành Đã xác nhận khi Tài chính đối soát cọc. Giữ chỗ tạm hết hạn sau ${R('hold')} ngày.</p>
    ${rest.length ? `<ul class="list">${rest.map(bkLi).join('')}</ul>` : '<p class="muted">Không có.</p>'}
    ${S.seg !== 'truong' && S.seg !== 'khach' ? `<h2 style="margin-top:14px">🌐 Khách lẻ đặt trên website · ${web.length}</h2><p class="sm muted" style="margin-top:-6px">Đọc thẳng từ Sales OS · Đặt vé Web. "Mở vé" mở trang vé có mã QR của khách.</p>${web.length ? `<ul class="list">${web.map(bkLi).join('')}</ul>` : '<p class="muted">Chưa có đơn web.</p>'}` : ''}</div>`;
  return mixBar(noteBtn('lich')) + `<div class="note">Một lịch chung: đoàn đọc từ Booking Calendar và Nhật ký booking (file báo giá), khách lẻ đọc từ Đặt vé Web cộng đơn nhân viên nhập tay. 🏫 đoàn trường · 👥 đoàn khách · 🏡 khách lẻ. Bấm vào ngày để xem chi tiết.</div>
    <div class="sec card" style="margin-bottom:14px"><div class="row" style="margin-bottom:10px">
      <div class="filters" style="margin:0">${[['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']].map(([k, l]) => `<button data-cal="${k}" class="${S.calMode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${S.calMode === 'thang' ? `<button class="btn sm ghost" data-mm="-1" aria-label="Tháng trước">‹</button><b>Tháng ${m.getMonth() + 1}/${m.getFullYear()}</b><button class="btn sm ghost" data-mm="1" aria-label="Tháng sau">›</button>` : `<button class="btn sm ghost" data-dm="${S.calMode === 'tuan' ? -7 : -1}">‹</button><button class="btn sm ghost" data-dm="${S.calMode === 'tuan' ? 7 : 1}">›</button>`}
      <button class="btn sm ghost" data-today="1">Hôm nay</button><span style="flex:1"></span>${pen('bookState', 'Sửa trạng thái')}</div>
      ${grid}<div class="row sm" style="margin-top:10px">${legend}</div></div>${detail}${booking}`;
};

/* ---------- Khách & follow-up (gộp Khách tôi phụ trách và Chăm sóc) ---------- */
const nextBtns = (c) => { const st = stages(c).find((x) => x.name === c.stage); return (st?.btns || '').split(';').map((x) => x.trim()).filter(Boolean).map((x) => { const [l, a] = x.split('='); const act = (a || '').trim();
  return act.startsWith('st:') ? `<button class="btn sm ghost" data-gost="${esc(act.slice(3))}" data-cid="${esc(c.id)}">${esc(l)}</button>` : `<button class="btn sm ${/quote|close|booking/.test(act) ? 'sun' : 'ghost'}" data-act="${esc(act)}" data-cid="${esc(c.id)}">${esc(l)}</button>`; }).join(''); };
V.khach = () => {
  if (!S.seg) return khachAll();
  return khachOne(S.seg);
};
function khachRows(f, owners) { return f; }
function khachOne(seg, compact) {
  const all = S.data.customers.filter((c) => segOf(c) === seg && (seeAll() || c.owner === me())), q = S.search.toLowerCase();
  const ws = seg === 'le' ? 'le' : 'doan', stg = ws === 'le' ? S.cfg.stagesLe : S.cfg.stagesDoan;
  const openT = (c) => S.data.tasks.filter((t) => !t.done && t.cid === c.id).sort((a, b) => a.due < b.due ? -1 : 1);
  const f = all.filter((c) => (!S.stage || c.stage === S.stage) && (!S.kind || c.kind === S.kind) && (!q || (c.name + c.phone + c.contact + c.id).toLowerCase().includes(q)) && (!S.lateOnly || openT(c).some((t) => diff(t.due) < 0)));
  const owners = [...new Set(S.data.customers.filter((c) => c.ws === ws).map((c) => c.owner).concat(S.cfg.salesTeam.map((x) => x.name), ['CS Linh', 'Chưa giao']))];
  const late = all.filter((c) => openT(c).some((t) => diff(t.due) < 0)).length;
  const kinds = S.cfg.custTypes.filter((t) => seg === 'truong' ? t.tpl === 'Trường' : t.tpl !== 'Trường');

  const table = `<div class="card scroll"><table class="stack"><thead><tr><th>Khách</th><th>Tình trạng</th><th>Việc đang mở (Task OS)</th><th>Bước tiếp theo</th><th>Phụ trách</th></tr></thead><tbody>
    ${f.map((c) => { const ts = openT(c); return `<tr><td><a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.id)} · ${esc(c.channel || c.km || c.kind)}</div><div class="sm muted">Liên hệ: ${c.last ? rel(c.last) : 'chưa'}</div></td><td>${stageSel(c)}</td>
      <td>${ts.length ? ts.slice(0, 2).map((t) => `<div class="sm" style="margin-bottom:4px"><span style="${diff(t.due) < 0 ? 'color:var(--red);font-weight:700' : ''}">${esc(rel(t.due))}</span> · ${esc(t.text)}${t.check ? ` (${t.check.filter((x) => x.done).length}/${t.check.length})` : ''} <button class="btn sm ghost" data-done="${esc(t.id)}" ${t.check || t.key.startsWith('fin:') ? 'disabled title="Tick đủ checklist hoặc chờ Tài chính"' : ''}>✓</button></div>`).join('') + (ts.length > 2 ? `<a href="#" data-c="${esc(c.id)}" class="sm">+${ts.length - 2} việc</a>` : '') : '<span class="sm muted">Chưa có việc</span>'}</td>
      <td><div class="nextb">${nextBtns(c)}</div></td>
      <td>${isBoss() ? `<select data-own="${esc(c.id)}" aria-label="Người phụ trách" style="min-width:7.5em">${owners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Không có khách ở mục này.</td></tr>'}
    </tbody></table></div>`;
  if (compact) return { all, f, table, late };
  return `<div class="row" style="margin-bottom:10px"><input id="srch" type="search" placeholder="Tìm tên, mã khách, số điện thoại" value="${esc(S.search)}" style="flex:1 1 220px">
      <button class="btn sun" data-newc="${ws}">＋ ${ws === 'doan' ? 'Thêm khách' : 'Thêm khách, nhập booking'}</button><button class="btn ghost" data-addtask="">＋ Thêm việc</button>${pen(ws === 'doan' ? 'stagesDoan' : 'stagesLe', 'Sửa tình trạng và nút')}${noteBtn('khach')}</div>
    <div class="filters sec"><button data-stage="" class="${!S.stage ? 'on' : ''}">Tất cả · ${all.length}</button>${stg.map((s) => { const n = all.filter((c) => c.stage === s.name).length; return n || S.stage === s.name ? `<button data-stage="${esc(s.name)}" class="${S.stage === s.name ? 'on' : ''}">${esc(s.name)} · ${n}</button>` : ''; }).join('')}<button data-late="1" class="${S.lateOnly ? 'on' : ''}" style="${late ? 'color:var(--red)' : ''}">Có việc quá hạn · ${late}</button></div>
    ${ws === 'doan' && kinds.length > 1 ? `<div class="filters"><span class="sm muted" style="align-self:center">Loại:</span><button data-kind="" class="${!S.kind ? 'on' : ''}">Tất cả</button>${kinds.map((t) => `<button data-kind="${esc(t.name)}" class="${S.kind === t.name ? 'on' : ''}">${esc(t.name)} · ${all.filter((c) => c.kind === t.name).length}</button>`).join('')}${pen('custTypes', 'Sửa loại khách')}</div>` : ''}
    ${table}
    <p class="sm muted">Mỗi tình trạng có nút bước tiếp riêng. Bấm nút là mở đúng thao tác; đổi tình trạng thì máy tạo việc tiếp theo trong Task OS (Bộ phận Sale, Mã khách) và không tạo trùng.</p>
    ${autoCard()}`;
};

function khachAll() {
  const q = S.search;
  const parts = SEGS.map(([g, l]) => { const r = khachOne(g, true);
    return `<div class="card sec" style="margin-bottom:14px;padding-top:12px"><h2><span class="sg sg-${g}" style="font-size:14px">${esc(l)}</span> ${r.f.length} khách${r.late ? ` · <span style="color:var(--red)">${r.late} có việc quá hạn</span>` : ''}<span class="r"><button class="btn sm ghost" data-seg="${g}">Mở riêng bảng này</button><button class="btn sm sun" data-newc="${g === 'le' ? 'le' : 'doan'}">＋ Thêm</button></span></h2>${r.table.replace('<div class="card scroll">', '<div class="scroll">')}</div>`; }).join('');
  return `<div class="row" style="margin-bottom:10px"><input id="srch" type="search" placeholder="Tìm tên, mã khách, số điện thoại ở cả 3 bảng" value="${esc(q)}" style="flex:1 1 220px"><button class="btn ghost" data-addtask="">＋ Thêm việc</button>${noteBtn('khach')}</div>
    <div class="note">Ba bảng: trường, đoàn khách, khách lẻ. Cột Phụ trách là người phải làm việc của khách đó. Yêu cầu AI không tự xử lý được sẽ tự giao cho người phụ trách (khách chưa có người thì giao CS trực) và hiện ở cột Việc đang mở.</div>${parts}${autoCard()}`;
}

/* ---------- Điều phối (chị giao trường cho Sale theo tháng) ---------- */
V.dieuphoi = () => {
  if (S.seg === 'le') return '<div class="card"><p>Điều phối dùng cho khách đoàn. Chị bấm nút Đoàn trường hoặc Đoàn khách ở trên.</p></div>';
  const F = S.dpF, pool = S.data.pool || [];
  const areas = [...new Set(pool.map((p) => p.area))], kinds = [...new Set(pool.map((p) => p.kind))], kms = [...new Set(pool.map((p) => p.km))].sort();
  const f = pool.filter((p) => (!F.area || p.area === F.area) && (!F.kind || p.kind === F.kind) && (!F.km || p.km === F.km));
  const sel = (id, l, arr, v) => `<label>${l}<select id="${id}" data-dpf="${id.slice(3)}"><option value="">Tất cả</option>${arr.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  const mon = F.month || iso(T0).slice(0, 7);
  const team = S.cfg.salesTeam;
  const asg = S.data.tasks.filter((t) => t.key.startsWith('assign:') && t.key.endsWith(':' + mon));
  return `<div class="note">Chỉ chị thấy. Chị lọc kho trường (Market Intelligence) theo khu vực, loại, khoảng cách rồi giao cho Sale trong tháng. Mỗi Sale nhận <b>một</b> việc "Gọi trường được giao tháng này" có checklist tên trường, không rải nhiều việc.</div>
    <div class="grid g2 sec"><div class="card"><h2>Đội Sale tháng ${esc(mon.slice(5))}/${esc(mon.slice(0, 4))}<span class="r">${pen('salesTeam', 'Sửa đội Sale, vùng')}</span></h2><div class="scroll"><table class="stack"><thead><tr><th>Sale</th><th>Vùng chính</th><th>Đang theo</th><th>Giao tháng này</th><th>Đã gọi</th></tr></thead><tbody>
      ${team.map((m) => { const t = asg.find((x) => x.who === m.name); const mine = S.data.customers.filter((c) => c.owner === m.name && c.ws === 'doan' && !/Không tiếp tục/.test(c.stage)).length;
        return `<tr><td><b>${esc(m.name)}</b><div class="sm muted">${esc(m.kinds)}</div></td><td>${esc(m.area)}</td><td>${mine}</td><td>${t ? t.check.length : 0}</td><td>${t ? t.check.filter((x) => x.done).length : 0}</td></tr>`; }).join('')}</tbody></table></div></div>
    <div class="card"><h2>Giao trường</h2><div class="fg">${sel('dp-area', 'Khu vực', areas, F.area)}${sel('dp-kind', 'Loại', kinds, F.kind)}${sel('dp-km', 'Khoảng cách', kms, F.km)}<label>Tháng<input type="month" id="dp-month" data-dpf="month" value="${esc(mon)}"></label>
      <label>Giao cho<select id="dp-who">${team.map((m) => `<option>${esc(m.name)}</option>`).join('')}</select></label></div>
      <div class="row" style="margin-top:10px"><button class="btn sm ghost" data-dpall="1">Chọn hết ${f.length} trường đang lọc</button><button class="btn sun" data-dpgo="1">Giao các trường đã chọn</button></div></div></div>
    <div class="card scroll"><h2>Kho trường chưa giao · ${f.length}/${pool.length}</h2><table class="stack"><thead><tr><th></th><th>Trường</th><th>Loại</th><th>Khu vực</th><th>Khoảng cách</th><th>Sĩ số</th></tr></thead><tbody>
      ${f.map((p) => `<tr><td><input type="checkbox" class="dpck" value="${esc(p.id)}" style="width:auto" aria-label="Chọn ${esc(p.name)}"></td><td><b>${esc(p.name)}</b><div class="sm muted">${esc(p.id)}</div></td><td>${esc(p.kind)}</td><td>${esc(p.area)}</td><td>${esc(p.km)}</td><td>${p.kids}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Không còn trường nào ở bộ lọc này.</td></tr>'}</tbody></table>
      <p class="sm muted">Bản thật đọc 5.658 hồ sơ ở Market Intelligence. Trường đã giao chuyển sang Sales Pipeline với Phụ trách và tình trạng Chưa liên hệ.</p></div>
    ${asg.length ? `<div class="card" style="margin-top:14px"><h2>Việc giao tháng này trong Task OS</h2>${list(asg.map((o) => ['t', o]))}</div>` : ''}`;
};

/* ---------- Hỗ trợ ---------- */
V.hotro = () => {
  const all = S.data.tickets.filter((t) => t.ws === S.ws && vis(t));
  const f = S.tkf === 'mo' ? all.filter(openTk) : S.tkf === 'ai' ? all.filter((t) => t.ai) : all.filter((t) => t.st === S.tkf);
  return `<div class="row" style="margin-bottom:10px"><button class="btn sun" data-aisim="1">🤖 Thử: AI chuyển giao một yêu cầu</button><button class="btn ghost" data-newtk="1">＋ Ghi yêu cầu, khiếu nại</button><span style="flex:1"></span>${pen('ticketStates', 'Sửa trạng thái')}${pen('handoff', 'Sửa tình huống AI chuyển')}</div>
    <div class="filters"><button data-tkf="mo" class="${S.tkf === 'mo' ? 'on' : ''}">Đang mở · ${all.filter(openTk).length}</button><button data-tkf="ai" class="${S.tkf === 'ai' ? 'on' : ''}">Từ AI · ${all.filter((t) => t.ai).length}</button>${S.cfg.ticketStates.map((s) => `<button data-tkf="${esc(s.name)}" class="${S.tkf === s.name ? 'on' : ''}">${esc(s.name)} · ${all.filter((t) => t.st === s.name).length}</button>`).join('')}</div>
    <div class="card">${list(f.map((o) => ['k', o]), 'Không có yêu cầu ở mục này.')}</div>`;
};

/* ---------- Tài liệu ---------- */
V.tailieu = () => {
  const ds = S.cfg.docs.filter((d) => d.ws === 'Cả hai' || (S.ws === 'doan' ? d.ws === 'Đoàn' : d.ws === 'Lẻ'));
  const isUrl = (u) => /^https?:\/\//.test(u || '');
  return `<div class="row" style="margin-bottom:10px"><span class="muted" style="flex:1">Tài liệu mở thẳng từ Drive, không chép lại.</span>${pen('docs')}</div>
    <div class="card scroll"><table class="stack"><thead><tr><th>Tài liệu</th><th>Dùng cho</th><th>Link</th></tr></thead><tbody>${ds.map((d) => `<tr><td>📄 <b>${esc(d.name)}</b></td><td>${esc(d.ws)}</td><td>${isUrl(d.url) ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.url.replace(/^https?:\/\//, '').slice(0, 48))}…</a>` : '<span class="muted">Chưa có link</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="card" style="margin-top:14px"><h2>Quyền của Sale, nhắc nhanh<span class="r">${pen('rules', 'Sửa quy tắc')}</span></h2><ul class="sm" style="margin:0;padding-left:18px">
    <li>Chiết khấu thêm dưới ${R('disc')}% tự quyết, từ ${R('disc')}% phải hỏi.</li><li>Tự cộng tối đa ${R('maxOffers')} ưu đãi đang chạy. Gói đã giảm riêng không cộng thêm.</li>
    <li>Giá sau ưu đãi phải trên giá sàn (vốn ÷ ${R('floor')}). Dưới giá sàn chỉ chị quyết.</li><li>Giữ ngày chưa cọc tối đa ${R('hold')} ngày.</li><li>Vé Tết không giảm, không cộng ưu đãi. Sơn mài không giảm tới khi chốt với đối tác.</li><li>Không nói khung quyền cho khách.</li></ul></div>`;
};

/* ---------- Kết quả ---------- */
V.ketqua = () => {
  const cs = S.data.customers.filter((c) => inSeg(c)), mx = Math.max(1, ...stages().map((s) => cs.filter((c) => c.stage === s.name).length));
  const bk = S.data.bookings.filter((b) => vis(b) && b.st !== 'huy' && pd(b.date).getMonth() === T0.getMonth());
  const qs = S.data.quotes.filter((q) => vis(q));
  return `<div class="tiles"><div class="tile"><b>${bk.length}</b><span>${S.ws === 'doan' ? 'đoàn' : 'đơn'} trong tháng</span></div><div class="tile"><b>${bk.reduce((a, b) => a + b.kids + b.adults, 0)}</b><span>khách trong tháng</span></div><div class="tile"><b>${qs.length}</b><span>báo giá đã lập</span></div><div class="tile"><b>${cs.filter((c) => /Đồng ý|đã cọc|Đã đến/.test(c.stage)).length}</b><span>khách đã chốt</span></div></div>
    <div class="card sec"><h2>Phễu khách theo tình trạng<span class="r">${noteBtn('ketqua')}</span></h2>${stages().map((s) => { const n = cs.filter((c) => c.stage === s.name).length;
      return `<div style="display:grid;grid-template-columns:minmax(0,12em) minmax(0,1fr) 2.5em;gap:8px;align-items:center;margin:6px 0"><span class="sm">${esc(s.name)}</span><div class="cap" style="height:16px"><i style="width:${n / mx * 100}%;background:var(--brand)"></i></div><b>${n}</b></div>`; }).join('')}
    ${seeCost() ? '<p class="sm muted">Founder thấy thêm: doanh thu dự kiến, lời gộp theo người (lấy từ Sales Performance và Financial OS).</p>' : '<p class="sm muted">Lời, giá vốn chỉ Founder và Finance thấy.</p>'}</div>`;
};

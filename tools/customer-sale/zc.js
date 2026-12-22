// ===== Đợt sửa 18/12 chiều: các chỗ chị chỉ bằng nút "Chỉ lỗi" trên Phòng Sale =====

// ---- Chỗ 1: chỉ người có quyền "Thêm khách" mới thấy nút thêm; người khác thấy lý do ----
const zcPerm = (p) => typeof LIVE === 'undefined' || !LIVE.user || (LIVE.user.perms || []).includes(p);
{ const _n = newCust; newCust = function (ws) { if (!zcPerm('them_khach')) return toast('Tài khoản của bạn chưa có quyền "Thêm khách". Nhờ chị tick quyền này ở Quản trị.'); return _n(ws); }; }
function zcFixNewBtns() { if (zcPerm('them_khach')) return;
  document.querySelectorAll('[data-newc]').forEach((b) => { b.disabled = true; b.title = 'Cần quyền "Thêm khách" (chị tick ở Quản trị)'; }); }

// ---- Chỗ 3, 18: khách vừa tạo đổi sang mã thật của Sales Pipeline thì báo giá, giữ chỗ, việc đi theo mã mới ----
function zcRemap(old, nu) { if (!old || !nu || old === nu) return;
  S.data.quotes.forEach((q) => { if (q.cid === old) { q.cid = nu; if (q.snap) q.snap.cid = nu; if (typeof LIVE !== 'undefined' && LIVE.csrf) { const c = cust(nu); liveApi('quoteSave', { row: Object.assign({}, q, { owner: c ? c.owner : '', cname: c ? c.name : '' }) }).catch(() => {}); } } });
  S.data.bookings.forEach((b) => { if (b.cid === old) b.cid = nu; });
  (S.data.tickets || []).forEach((t) => { if (t.cid === old) t.cid = nu; });
  if (S.q && S.q.cid === old) S.q.cid = nu; save(); }
if (typeof onNewCust === 'function') { onNewCust = function (c, f) { if (!LIVE.csrf) return;
  const t = S.cfg.custTypes.find((x) => x.name === c.kind) || {};
  livePush('Đã lưu khách mới (tự gửi về Sales Pipeline)', async () => { const j = await liveApi('lead', { name: c.name, phone: c.phone, segment: t.tpl === 'Trường' ? (c.kind === 'Trung tâm, CLB kỹ năng' ? 'Trung tâm' : 'Trường học') : c.kind, need: c.need, owner: c.owner === AIO ? 'AI chăm sóc' : c.owner, source: 'Nhập trên noibo · ' + (f.ch || ''), note: [f.rep && 'Đại diện: ' + f.rep, f.web && 'Website: ' + f.web].filter(Boolean).join(' · ') });
    const r = j.result || {}; if (r.code) { const old = c.id; c.id = r.code; c.src = 'pipe'; c.row = r.row; c.pipeSt = 'Mới'; S.data.tasks.forEach((x) => { if (x.cid === old) x.cid = r.code; }); zcRemap(old, r.code); render(true); } return j; }); }; }
// Báo giá cũ còn mang mã tạm: tìm khách cùng tên rồi gắn lại
function zcHeal() { let n = 0; S.data.quotes.forEach((q) => { if (cust(q.cid)) return; const nm = lfoldZ(q.cname || q.snap?.cname || '');
    const c = nm && S.data.customers.find((x) => lfoldZ(x.name) === nm); if (c) { zcRemap(q.cid, c.id); n++; } }); return n; }
const lfoldZ = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
{ const _b = boot; boot = async (x) => { await _b(x); setTimeout(() => { if (zcHeal()) render(); }, 2500); }; }
// Báo giá đang mở mà không thấy khách (khách bị xoá, chưa tải xong): không vỡ trang
{ const _bg = V.baogia; V.baogia = () => { if (S.q && !cust(S.q.cid)) { zcHeal(); if (!cust(S.q.cid)) { const q = S.q; S.q = null;
      return `<div class="flag a" style="margin-bottom:12px"><b>Không mở được báo giá ${esc(q.id)} v${q.v}</b><div class="sm">Không tìm thấy khách ${esc(q.cname || q.cid)} (khách đã xoá hoặc chưa tải xong). Chọn lại khách trong danh sách dưới, hoặc tải lại trang.</div></div>` + _bg(); } }
  return _bg(); }; }

// ---- Chỗ 2: bỏ khung "Khách nào AI xử lý"; thay bằng khách mới tạo và khách AI cần Sale hỗ trợ ----
// Ngày tạo: mã OPP-yyyymmdd-… của Sales Pipeline, hoặc dòng "Tạo hồ sơ" trong lịch sử. Mã khác (CS-SCH-…) không đoán ngày từ chữ số.
const zcBorn = (c) => { const m = String(c.id || '').match(/^OPP-(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`; const t = (c.tl || []).find((x) => /Tạo hồ sơ/.test(x.t || '')); return t && t.d ? String(t.d).slice(0, 10) : ''; };
const zcBornKey = (c) => (zcBorn(c) || '') + '|' + String(c.id || '');
{ const _k = V.khach; V.khach = () => { let h = _k(); const seg = (c) => !S.seg || segOf(c) === S.seg;
  const since = iso(new Date(T0.getTime() - 7 * 864e5));
  const fresh = S.data.customers.filter((c) => seg(c) && !HIDE_ST.includes(c.stage) && zcBorn(c) >= since).sort((a, b) => zcBornKey(b).localeCompare(zcBornKey(a)));
  const zcBot = (c) => isAI(c) && /bé My|Javis/i.test(c.srcRaw || '') && zcBorn(c) >= since; // khách bé My (Javis) báo từ Zalo/TikTok: Sale gọi lại ngay
  const aiNeed = S.data.customers.filter((c) => seg(c) && !HIDE_ST.includes(c.stage) && ((c.fromAI && c.fromAI >= since) || zcBot(c) || (isAI(c) && S.data.tasks.some((t) => t.cid === c.id && !t.done && t.due && t.due <= iso(T0)))));
  const li = (c, extra) => `<li><div class="body"><div class="t">${SEGICON[segOf(c)] || ''} <a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a></div><div class="s">${esc(c.stage)} · ${esc(c.owner === AIO ? 'AI chăm sóc' : c.owner)}${extra ? ' · ' + extra : ''}</div></div><button class="btn sm ghost" data-c="${esc(c.id)}">Mở ›</button></li>`;
  const box = `<div class="grid g2" style="margin-bottom:14px"><div class="card"><h2>🆕 Khách mới tạo · 7 ngày · ${fresh.length}<span class="r sm muted">mới nhất ở trên</span></h2>${fresh.length ? `<ul class="list">${fresh.slice(0, 15).map((c) => li(c, zcBorn(c) ? 'tạo ' + dd(zcBorn(c)) : '')).join('')}</ul>` : '<p class="sm muted">Chưa có khách mới trong 7 ngày.</p>'}</div>
    <div class="card"><h2>🤖 Khách AI cần Sale hỗ trợ · ${aiNeed.length}</h2>${aiNeed.length ? `<ul class="list">${aiNeed.slice(0, 12).map((c) => li(c, c.fromAI ? 'AI chuyển ' + dd(c.fromAI) : zcBot(c) ? '🔔 bé My chuyển · ' + esc((c.srcRaw || '').replace(/\s*·.*$/, '')) + (c.need ? ' · ' + esc(c.need) : '') : 'có việc tới hạn')).join('')}</ul>` : '<p class="sm muted">AI chưa chuyển khách nào cần Sale.</p>'}</div></div>`;
  return h.replace(/<details class="card airules">[^]*?<\/details>/, box); }; }

// ---- Chỗ 5–11: thẻ chương trình hiện đúng hoạt động trong Product OS (Gói & Combo, cấu phần từng gói) ----
const ZC_SKIP = /^(Công hướng dẫn|Ăn trưa|Nghỉ trưa|Chơi tự do)/i;
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); if (!S.q || S.q.mode !== 'preset') return h;
  const n = +S.q.kids || 0, TR = (S.q.tpl || 'Trường') === 'Trường';
  return h.replace(/(<button type="button" class="pc[^"]*" data-prog="([^"]+)"[^>]*>[^]*?<div class="pb">)([^]*?)(<\/div><\/button>)/g, (m, a, code, body, z) => {
    const p = [...S.cfg.programs, ...(S.cfg.groupPrograms || [])].find((x) => x.code === code); if (!p) return m;
    const acts = (typeof yDefActs === 'function' ? yDefActs(code) : []).filter((x) => !ZC_SKIP.test(x));
    const pr = TR ? (n >= 30 ? vnd(tier(p, n)) + '<span class="sm muted"> /bé</span>' : vnd(p.p30) + '<span class="sm muted"> /bé</span>') : vnd(tier(p, Math.max(n, 30))) + '<span class="sm muted"> /người</span>';
    const note = TR ? (n >= 30 ? 'bậc ' + tierName(n) : n ? `đoàn ${n} bé, chưa đủ 30: giá bậc 30, cần chị duyệt` : 'giá bậc 30 bé') : '';
    const tags = (body.match(/<div class="ptags">[^]*?<\/div>/) || [''])[0];
    return a + `${tags}<div class="pr">${pr}</div>${note ? `<div class="sm muted">${note}</div>` : ''}<div class="sm">${esc(p.time || '')}</div>`
      + (acts.length ? `<ul class="zcacts">${acts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<div class="sm" style="color:var(--amber)">Product OS chưa ghi hoạt động cho gói này</div>')
      + (p.nodisc ? `<div class="sm" style="color:var(--red)">${esc(p.nodisc)}</div>` : '') + z; }); }; }

// ---- Chỗ 16: Sale thấy giá vốn, biên lời để thương lượng ----
{ const _sc = seeCost; seeCost = () => _sc() || zcPerm('phong_sale') && typeof LIVE !== 'undefined' && !!LIVE.user; }

// ---- Chỗ 15: thêm hoạt động là ô chọn sổ ra đủ danh sách; hoạt động thêm cộng vào giá vốn ----
const zcAct = (name) => (S.cfg.acts || []).find((a) => a.name === name);
const zcActSum = (a, n) => /lượt/.test(a.per || '') ? (+a.cost || 0) * Math.max(1, Math.ceil(n / 50)) : (+a.cost || 0) * n;
{ const _calc = calc; calc = (q) => { const k = _calc(q); if (q.mode !== 'preset' || !q.pacts || typeof yDefActs !== 'function') return k;
  const base = yDefActs(q.prog), extra = q.pacts.filter((a) => !base.includes(a)).map(zcAct).filter(Boolean), n = +q.kids || 0;
  if (!extra.length || !n) return k;
  const sum = extra.reduce((s, a) => s + zcActSum(a, n), 0);
  k.extraActs = extra.map((a) => a.name); k.extraSum = sum;
  k.costLo = (+k.costLo || 0) + sum; k.costHi = (+k.costHi || 0) + sum; k.margin = k.pre ? (k.pre - k.costHi) / k.pre : 0;
  const hi = (+k.hi || 0) + sum / n; k.floorU = Math.ceil(hi / R('floor') / 100) * 100; k.targetU = Math.ceil(hi / R('target') / 100) * 100;
  return k; }; }
{ const _ct = costTable; costTable = (q, k) => { if (!k || !k.extraSum || q.mode !== 'preset') return _ct(q, k); const n = +q.kids || 1, hi = k.hi; k.hi = hi + k.extraSum / n;
  try { return _ct(q, k).replace('(vốn kế hoạch cả gói)', '(vốn cả gói + hoạt động thêm: ' + esc(k.extraActs.join(', ')) + ')'); } finally { k.hi = hi; } }; }
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); const q = S.q; if (!q || q.mode !== 'preset') return h; const L = q.locked ? 'disabled' : '';
  const acts = q.pacts || [], all = (S.cfg.acts || []).filter((a) => !acts.includes(a.name));
  const sel = `<select id="y-padd" ${L} aria-label="Chọn hoạt động thêm"><option value="">＋ Chọn hoạt động thêm (${all.length} hoạt động trong Product OS)…</option>${all.map((a) => `<option value="${esc(a.name)}">${esc(a.name)}${+a.cost ? ' · vốn ' + vnd(+a.cost) + (/lượt/.test(a.per || '') ? '/lượt' : '/bé') : ' · chưa có giá vốn'}</option>`).join('')}<option value="__go">✎ Hoạt động khác, tự gõ tên…</option></select>`;
  h = h.replace(/<input id="y-padd"[^>]*><datalist id="y-paddl">[^]*?<\/datalist>/, sel + (S.zcType ? `<input id="y-padd2" placeholder="Gõ tên hoạt động" ${L}>` : ''));
  const k = calc(q);
  if (k.extraActs) h = h.replace(/(<p class="sm muted" style="margin:6px 0 0">Danh sách này in trong báo giá)[^]*?(<\/p><\/div><\/details>)/, `<div class="flag a sm" style="margin-top:8px">Hoạt động thêm: <b>${k.extraActs.map(esc).join(', ')}</b>. Giá vốn cả đoàn tăng ${vnd(k.extraSum)}, biên lời còn <b>${Math.round(k.margin * 100)}%</b>. Giá bán gói chưa đổi: muốn tính giá mới theo hoạt động thì bấm "Chuyển sang thiết kế riêng".</div>$1 gửi khách. Hoạt động có trong Product OS được cộng vào giá vốn.$2`);
  else h = h.replace('Thêm, bớt hoạt động ở đây không đổi giá gói;', 'Hoạt động thêm có trong Product OS được cộng vào giá vốn;');
  return h; }; }
document.addEventListener('change', (e) => { if (e.target.id !== 'y-padd' || !S.q) return; const v = e.target.value;
  if (v === '__go') { S.zcType = 1; render(); setTimeout(() => $('#y-padd2')?.focus(), 30); return; }
  if (!v) return; const q = S.q; if (typeof yActs === 'function') { const acts = yActs(q); if (!acts.includes(v)) acts.push(v); q.checked = null; render(); toast('Đã thêm ' + v + (zcAct(v) ? ', giá vốn đã tính lại' : '')); } }, true);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ypadd]'); if (!b || !S.q) return; const v = ($('#y-padd2')?.value || '').trim(); if (!v) return;
  e.stopPropagation(); e.preventDefault(); const acts = yActs(S.q); if (!acts.includes(v)) acts.push(v); S.zcType = 0; S.q.checked = null; render(); toast('Đã thêm ' + v + ' (chưa có giá vốn trong Product OS)'); }, true);

// ---- Chỗ 16: ưu đãi hiện hết, tích chọn; mã chưa áp được ghi lý do ngay dưới, không giấu ----
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); if (!S.q) return h;
  h = h.replace(/<details class="sm qmore"><summary>(\d+) mã chưa áp được \(bấm xem lý do\)<\/summary>([^]*?)<\/details>(\s*<div class="qlab">3\.)/, (m, n, rows, tail) => `<div class="sm muted" style="margin:10px 0 4px"><b>${n} mã chưa áp được cho đoàn này</b>, lý do ghi dưới từng mã:</div>${rows}${tail}`);
  return h.replace('<p class="sm muted qempty">Chưa có mã nào áp được cho đoàn này.</p>', '<p class="sm muted qempty">Chưa có mã nào hợp với đoàn này (xem lý do từng mã bên dưới). Chị tạo mã mới ở Marketing OS · Mã ưu đãi.</p>'); }; }

// ---- Chỗ 12–14, 17: thanh nút báo giá gọn: Lưu, Tạo báo giá (ảnh), Xuất PDF, rồi các bước tiếp theo bấm một chạm ----
const ZC_DONE = ['Đã tạo báo giá', 'Đã gửi khách', 'Đã duyệt'];
{ const _qv = quoteView; quoteView = () => { let h = _qv(); const q = S.q, c = cust(q.cid) || {}, TR = (q.tpl || 'Trường') === 'Trường', ck = q.checked;
  const lc = q.locked ? null : checks(q, calc(q)), red = lc ? lc.items.filter((x) => x.lv === 'r') : [], yel = lc ? lc.items.filter((x) => x.lv === 'y') : [];
  const ok = q.locked || q.state === 'Đã duyệt' || !red.length;
  const saved = q.zcSavedAt ? `<span class="sm" style="color:var(--green)">✓ Đã lưu ${esc(q.zcSavedAt)}</span>` : '';
  const made = ZC_DONE.includes(q.state) || q.locked;
  const bk = S.data.bookings.find((b) => b.cid === q.cid && b.st !== 'huy'), dep = bk && /Đã cọc/.test(bk.dep || ''), hasK = (c.links || []).some((l) => l.type === 'Hợp đồng');
  const why = !made ? 'Tạo file PDF hoặc ảnh PNG báo giá trước' : 'Giữ chỗ trước để có mã booking';
  const step = (n, on, done, label, attrs) => `<button class="btn sm ${done ? 'ghost' : on ? 'sun' : 'ghost'} zcstep" ${attrs} ${on || done ? '' : `disabled title="${why}"`}>${done ? '✓' : n + '.'} ${label}</button>`;
  const bar = `<div class="zcbar"><div class="row" style="margin-top:8px;gap:6px;align-items:center"><button class="btn sm ghost" data-qsave="1" ${q.locked ? 'disabled' : ''}>💾 Lưu</button>${saved}</div>
    <div class="row" style="margin-top:8px;gap:6px"><button class="btn ${made ? 'ghost' : 'sun'}" style="flex:1" data-zcmake="pdf" ${ok ? '' : 'disabled'}>📄 Tạo file PDF</button><button class="btn ${made ? 'ghost' : 'sun'}" style="flex:1" data-zcmake="img" ${ok ? '' : 'disabled'}>🖼 Tạo ảnh PNG</button></div>
    ${ok ? (yel.length && q.state !== 'Đã duyệt' && !made ? `<div class="sm" style="margin-top:4px;color:var(--amber)">Có ${yel.length} mục Vàng: vẫn tạo được, máy tự gửi chị duyệt kèm.</div>` : '') : `<div class="sm" style="margin-top:4px;color:var(--red)"><b>Cần sửa trước khi tạo:</b> ${red.map((x) => esc(x.l + ': ' + x.t)).join(' · ')}${red.some((x) => /đầu mối|số điện thoại/.test(x.t)) ? ` <button class="btn sm ghost" data-editc="${esc(q.cid)}">✎ Điền đầu mối, SĐT</button>` : ''}</div>`}
    <div class="zcsteps"><div class="sm" style="font-weight:700;margin:12px 0 6px">Bước tiếp theo</div>${made ? '' : `<div class="sm" style="margin:-2px 0 6px;color:var(--amber)">🔒 Các nút dưới mở sau khi bấm <b>Tạo file PDF</b> hoặc <b>Tạo ảnh PNG</b> ở trên${ok ? '' : ' (sửa các mục đỏ trước)'}.</div>`}
      ${step(1, made && !q.locked, q.locked, `Đã gửi cho ${TR ? 'trường' : 'khách'}`, 'data-qdo="sent"')}
      <div class="row" style="gap:6px;flex-wrap:nowrap">${step(2, made, !!bk, 'Giữ chỗ (chờ cọc)', `data-act="booking" data-cid="${esc(q.cid)}"`)}${step('2b', made && !!bk, !!q.inv, q.inv ? 'Hoá đơn ' + esc(q.inv.code) : bk ? 'Hoá đơn theo booking' : 'Hoá đơn (sau giữ chỗ)', 'data-zdinv="1"').replace('2b.', '🧾')}</div>
      ${step(3, made, dep, 'Phiếu đặt cọc', `data-act="deposit" data-cid="${esc(q.cid)}"`)}
      ${step(4, made, hasK, 'Hồ sơ hợp đồng', `data-act="contract" data-cid="${esc(q.cid)}"`)}</div></div>`;
  // bỏ hàng nút cũ (Lưu bản nháp, Xem trước, Google Doc, link xem…) và khung "Chuyển giữ chỗ"
  h = h.replace(/<button class="btn sm ghost" data-qsave="1"[^>]*>Lưu bản nháp<\/button>[^]*?data-qdo="sent"[^>]*>[^<]*<\/button><\/div>/, '</div>' + bar);
  h = h.replace(/<div class="gate"><b>Chuyển giữ chỗ<\/b>[^]*?data-qdo="hold"[^>]*>[^<]*<\/button><\/div>/, '');
  h = h.replace(/Trạng thái: <b>Nháp<\/b>/, 'Trạng thái: <b>Đang soạn</b>');
  // Chỗ 17: tên khách là nút rõ ràng để mở hồ sơ
  h = h.replace(/<b style="flex:1">Báo giá cho <a href="#" data-c="([^"]+)">([^<]*)<\/a><\/b>/, (m, id, nm) => `<b style="flex:1">Báo giá cho ${nm}</b><button class="btn sm sun" data-c="${id}">👤 Mở hồ sơ khách ›</button>`);
  h = h.replace('Nội bộ · chỉ chị và Tài chính thấy, không in cho khách', 'Nội bộ · chị, Tài chính và Sale thấy, không in cho khách');
  return h; }; }
{ const _ct = costTable; costTable = (q, k) => _ct(q, k).replace('· chỉ chị và Tài chính thấy', '· nội bộ, không in cho khách'); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-qsave]'); if (!b || !S.q) return;
  const d = new Date(); S.q.zcSavedAt = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, true);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-zcmake]'); if (!b || !S.q) return; e.stopPropagation(); e.preventDefault(); zcMake(b.dataset.zcmake === 'pdf' ? 'pdf' : 'img'); }, true);
// Tạo báo giá thật: lưu bản này là "Đã tạo báo giá", khách chuyển "Đã gửi báo giá" (ghi về Sales Pipeline), ra ảnh gửi Zalo
function zcMake(kind) { const q = S.q; if (!q) return;
  if (!q.locked) { const lc = checks(q, calc(q)); q.checked = lc; const red = lc.items.filter((x) => x.lv === 'r');
    if (red.length && q.state !== 'Đã duyệt') { render(); return toast('Chưa tạo được: ' + red.map((x) => x.t).join('; ')); }
    const yel = lc.items.filter((x) => x.lv === 'y');
    if (yel.length && q.state !== 'Đã duyệt' && !q.zcAsked) { q.zcAsked = 1; q.why = yel.map((x) => x.t).join('; ');
      S.data.approvals.push({ id: uid('AP'), cid: q.cid, what: `Báo giá ${q.id} v${q.v} đã tạo, chị xem lại: ${q.why}`, by: me(), at: iso(T0), st: 'Chờ duyệt' }); } }
  const first = !ZC_DONE.includes(q.state) && !q.locked; if (first) q.state = 'Đã tạo báo giá';
  qStore(); save(); tl(q.cid, `Tạo báo giá ${q.id}-v${q.v}`);
  const c = cust(q.cid); if (c && !/thương lượng|Đồng ý|chốt|Đã đi|Không tiếp tục/i.test(c.stage || '')) setStage(q.cid, 'Đã gửi báo giá');
  render(true); qDo(kind || 'img'); if (first) setTimeout(() => toast('Đã tạo báo giá ' + q.id + ' v' + q.v + ', khách chuyển "Đã gửi báo giá"'), 1200); }

// ---- Chỗ 19: hồ sơ khách: ô Báo giá, Giữ chỗ, Hợp đồng, Cọc bấm một chạm ----
{ const _c = c360; c360 = function (id) { _c(id); const c = cust(id); if (!c || c.ws !== 'doan') return;
  const pills = document.querySelectorAll('.drawer .pills .pill'); if (!pills.length) return;
  const lq = S.data.quotes.filter((q) => q.cid === id && !/Đã thay/.test(q.state || '')).sort((a, b) => b.v - a.v)[0];
  const go = [lq ? { q: lq.id, v: lq.v } : { act: 'quote' }, { act: 'booking' }, { act: 'contract' }, { act: 'deposit' }];
  pills.forEach((p, i) => { const g = go[i]; if (!g) return; p.classList.add('zcpill'); p.setAttribute('role', 'button'); p.tabIndex = 0;
    p.dataset.zcgo = JSON.stringify(Object.assign({ cid: id }, g));
    const b = p.querySelector('b'); if (b && !p.classList.contains('ok')) b.insertAdjacentHTML('beforeend', ' <span class="zcgo">bấm để tạo ›</span>'); else if (b) b.insertAdjacentHTML('beforeend', ' <span class="zcgo">mở ›</span>'); }); }; }

document.addEventListener('click', (e) => { const p = e.target.closest('[data-zcgo]'); if (!p) return; e.stopPropagation(); e.preventDefault();
  const g = JSON.parse(p.dataset.zcgo); if (g.q) openQuote(g.q, g.v, false); else actForm(g.act, g.cid); }, true);
{ const _r = render; render = function (...a) { const out = _r.apply(this, a); zcFixNewBtns(); return out; }; }

/* ===== Vòng 15 (17/12 17:54): tách khách mới / khách cũ, ô theo dõi báo giá, giao khách cũ, khách lẻ thử ===== */
// Khách cũ = đã từng đến Vườn (nguồn khách cũ, Customer Success, có lượt đã đi) hoặc đang ở "Cần chăm sóc lại"
const isOld = (c) => !!c && (c.back || c.stage === 'Cần chăm sóc lại' || c.src === 'care' || S.data.bookings.some((b) => b.cid === c.id && b.st === 'xong'));
const STOP = (c) => /Không tiếp tục/.test(c.stage);
const W_METRICS = [
  { k: 'mnew', l: 'Khách mới phụ trách', d: 'Khách Sale đang theo, chưa từng đến Vườn', ic: '🌱', c: 'c1' },
  { k: 'mold', l: 'Khách cũ cần chăm lại', d: 'Khách đã đi Vườn, cần mời quay lại', ic: '♻️', c: 'c3' },
  { k: 'lienhe', l: 'Cần liên hệ hôm nay', d: 'Khách có hẹn gọi, nhắn đến hôm nay hoặc đã trễ (khách mới trước, khách cũ sau)', ic: '📞', c: 'c2' },
  { k: 'qsent', l: 'Đã gửi báo giá', d: 'Khách đã nhận báo giá, chờ trả lời', ic: '📨', c: 'c4' },
  { k: 'qneg', l: 'Đang thương lượng', d: 'Khách đã xem báo giá, đang bàn giá, ngày, sĩ số', ic: '🤝', c: 'c5' },
  { k: 'meet', l: 'Có lịch hẹn', d: 'Khách đã hẹn gặp, hẹn khảo sát hoặc hẹn gọi lại có ngày', ic: '🗓️', c: 'c8' },
  { k: 'quote', l: 'Báo giá cần xử lý', d: 'Bản nháp, chờ chị duyệt, hoặc gửi 3 ngày chưa trả lời', ic: '🧾', c: 'c4' },
  { k: 'book', l: 'Booking sắp tới', d: 'Khách đến trong 14 ngày tới', ic: '📅', c: 'c5' },
  { k: 'nodep', l: 'Đơn chờ cọc', d: 'Đang giữ chỗ, chưa có cọc', ic: '💰', c: 'c6' },
  { k: 'work', l: 'Công việc cần làm', d: 'Mọi việc đang mở, xếp theo từng người', ic: '✅', c: 'c3' },
  { k: 'web', l: 'Yêu cầu website', d: 'Khách gửi từ website, có lỗi hoặc chưa ai xử lý', ic: '🌐', c: 'c7' },
  { k: 'appr', l: 'Cần chị phê duyệt', d: 'Vượt quyền Sale: giảm từ 8%, dưới 30 bé, hoàn tiền', ic: '✍️', c: 'c8' },
  { k: 'issue', l: 'Vấn đề khách', d: 'Hỗ trợ, khiếu nại từ CS và AI đổ về', ic: '⚠️', c: 'c9' },
];
{ const _b = boot; boot = async (x) => { await _b(x); S.cfg.metrics = clone(W_METRICS); if (S.tile === 'mine' || S.tile === 'contact') S.tile = ''; render(); }; }
{ const _m = metric; metric = function (k) {
  const cs = () => visC().filter((c) => !STOP(c)), C = (arr) => arr.map((o) => ['c', o]);
  const byDate = (a, b) => (a.nextDate || '9') < (b.nextDate || '9') ? -1 : 1;
  switch (k) {
    case 'mnew': return C(cs().filter((c) => c.ws === 'doan' && isSaleOwner(c.owner) && !isOld(c)).sort(byDate));
    case 'mold': return C(cs().filter((c) => c.ws === 'doan' && isOld(c)).sort(byDate));
    case 'lienhe': { const late = new Set(S.data.tasks.filter((t) => !t.done && t.cid && diff(t.due) <= 0 && t.dept !== 'Tài chính').map((t) => t.cid));
      const r = cs().filter((c) => !/Đồng ý đặt đoàn|Đã đến Vườn/.test(c.stage) && ((c.nextDate && diff(c.nextDate) <= 0) || late.has(c.id)));
      return C(r.filter((c) => !isOld(c)).sort(byDate).concat(r.filter(isOld).sort(byDate))); }
    case 'qsent': return C(cs().filter((c) => c.stage === 'Đã gửi báo giá').sort(byDate));
    case 'qneg': return C(cs().filter((c) => c.stage === 'Đang thương lượng').sort(byDate));
    case 'meet': return C(cs().filter((c) => c.stage === 'Đã hẹn gặp' || (/hẹn|gặp|khảo sát/i.test(c.next || '') && c.nextDate && diff(c.nextDate) >= 0)
      || S.data.tasks.some((t) => !t.done && t.cid === c.id && /^meet:/.test(t.key || ''))).sort(byDate));
    default: return _m(k); } }; }
// Ô Cần liên hệ: ghi rõ mới / cũ ngay trên từng dòng
{ const _hn = V.homnay; V.homnay = () => { let h = _hn(); if (!['lienhe', 'mnew', 'mold', 'qsent', 'qneg', 'meet'].includes(S.tile)) return h;
  const r = metric(S.tile) || [], nNew = r.filter(([, c]) => !isOld(c)).length, nOld = r.length - nNew;
  if (S.tile === 'lienhe') h = h.replace(/(<p class="sm muted" style="margin-top:-6px">)([^<]*)(<\/p>)/, `$1<b>${nNew}</b> khách mới · <b>${nOld}</b> khách cũ cần chăm lại$3`);
  r.forEach(([, c]) => { h = h.replace(`data-c="${esc(c.id)}"><div class="body"><div class="t">`, `data-c="${esc(c.id)}"><div class="body"><div class="t"><span class="chip ${isOld(c) ? 'green' : 'blue'}" style="margin-right:6px">${isOld(c) ? 'Khách cũ' : 'Khách mới'}</span>`); });
  return h; }; }

// Điều phối · Khách phụ trách: lọc khách mới / khách cũ
{ const _dp = V.dieuphoi; V.dieuphoi = () => { if ((S.dpTab || 'chuyen') !== 'chuyen') return _dp();
  const all = S.data.customers, o = S.asOld || ''; if (o) S.data.customers = all.filter((c) => (o === 'cu') === isOld(c));
  let h; try { h = _dp(); } finally { S.data.customers = all; }
  return h.replace('<label>Tình trạng<select data-asst="1">', `<label>Khách<select data-asold="1"><option value="">Mới và cũ</option><option value="moi" ${o === 'moi' ? 'selected' : ''}>🌱 Khách mới (chưa đến Vườn)</option><option value="cu" ${o === 'cu' ? 'selected' : ''}>♻️ Khách cũ cần chăm lại</option></select></label><label>Tình trạng<select data-asst="1">`); }; }
document.addEventListener('change', (e) => { if (e.target.dataset.asold !== undefined) { S.asOld = e.target.value; render(); } });

// Điều phối · Giao cho Sale: 2 nguồn, trường mới trong kho hoặc khách cũ cần chăm lại
{ const _dp = V.dieuphoi; V.dieuphoi = () => { let h = _dp(); if (S.dpTab !== 'giao') return h;
  const src = S.dpSrc || 'moi';
  const sw = `<div class="qseg" role="group" aria-label="Nguồn khách"><button type="button" data-dpsrc="moi" class="${src === 'moi' ? 'on' : ''}">🏫 Trường mới trong kho</button><button type="button" data-dpsrc="cu" class="${src === 'cu' ? 'on' : ''}">♻️ Khách cũ, đơn cũ cần chăm lại</button></div>`;
  h = h.replace(/(<\/div>)(<div class="card sec"><div class="kbar")/, `$1${sw}$2`);
  if (src === 'moi') return h;
  const team = S.cfg.salesTeam.map((m) => m.name).filter(isSaleOwner), F = S.dpOld || {};
  const last = (c) => S.data.bookings.filter((b) => b.cid === c.id && b.st === 'xong').map((b) => b.date).sort().pop() || c.last || '';
  const old = S.data.customers.filter((c) => c.ws === 'doan' && inSeg(c) && isOld(c) && !STOP(c));
  const f = old.filter((c) => (!F.own || (F.own === 'none' ? !isSaleOwner(c.owner) : c.owner === F.own)));
  const body = `<div class="card sec"><div class="kbar" style="border:0;padding:0;margin:0">
      <label>Đang ai chăm<select data-dpold="own"><option value="">Tất cả</option><option value="none" ${F.own === 'none' ? 'selected' : ''}>Chưa có Sale (AI, chưa giao)</option>${team.map((m) => `<option ${F.own === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
      <label>Giao cho<select id="dpo-who">${team.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label><label>Hạn liên hệ<input type="date" id="dpo-due" value="${D(7)}"></label><button class="btn sun" data-dpold-go="1">Giao khách cũ đã chọn</button></div></div>
    <div class="card scroll"><h2>Khách cũ, đơn cũ · ${f.length}</h2><table class="stack"><thead><tr><th><input type="checkbox" data-dpoall="1" style="width:auto" aria-label="Chọn hết"></th><th>Khách</th><th>Lần đến gần nhất</th><th>Số khách</th><th>Đang chăm</th><th>Việc tiếp</th></tr></thead><tbody>
      ${f.map((c) => `<tr><td><input type="checkbox" class="dpock" value="${esc(c.id)}" style="width:auto" aria-label="Chọn ${esc(c.name)}"></td><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.phone || '')}</div></td><td>${last(c) ? dd(last(c)) : '—'}</td><td>${c.kids || '—'}</td><td>${esc(c.owner === AIO ? 'AI chăm sóc' : c.owner)}</td><td class="sm">${esc(c.next || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Không có khách cũ ở bộ lọc này.</td></tr>'}</tbody></table>
      <p class="sm muted" style="margin-bottom:0">Lấy từ Customer Success (khách đã đến) và Sales Pipeline (nguồn khách cũ). Giao xong: Sale phụ trách đổi sang người nhận, người nhận có 1 việc "Chăm lại khách cũ" có danh sách để tick, ghi Task OS.</p></div>`;
  return h.replace(/<div class="card sec"><div class="kbar"[^]*$/, body); }; }
function dpOldGo() { const ids = [...document.querySelectorAll('.dpock')].filter((x) => x.checked).map((x) => x.value); if (!ids.length) return toast('Tick chọn khách trước');
  const who = $('#dpo-who').value, due = $('#dpo-due').value || D(7), cs = ids.map(cust).filter(Boolean);
  cs.forEach((c) => { const was = c.owner; c.owner = who; tl(c.id, 'Chị giao chăm lại cho ' + who + (was && was !== who ? ' (trước: ' + (was === AIO ? 'AI chăm sóc' : was) + ')' : ''));
    if (typeof LIVE !== 'undefined' && LIVE.csrf) {
      if (c.src === 'pipe') livePush('Đã lưu Sale phụ trách vào Sales Pipeline', () => liveApi('saleSet', { id: c.id, owner: who }));
      else livePush('Đã đưa ' + c.name + ' vào Sales Pipeline', async () => { const j = await liveApi('lead', { name: c.name, phone: c.phone, segment: segOf(c) === 'truong' ? 'Trường học' : c.kind, need: 'Chăm lại khách cũ, mời quay lại', owner: who, source: 'Khách cũ · chị giao chăm lại', note: 'Customer ID ' + (c.custId || '') + (c.last ? ' · lần đến gần nhất ' + dd(c.last) : '') });
        const r = j.result || {}; if (r.code) { const o = c.id; c.id = r.code; c.src = 'pipe'; c.row = r.row; S.data.tasks.forEach((t) => { if (t.cid === o) t.cid = r.code; }); } return j; }); } });
  const n = Math.max(0, Math.round((pd(due) - T0) / 864e5));
  addTask('manual:care:' + who + ':' + iso(T0) + ':' + ids.length, cs[0].id, `Chăm lại ${cs.length} khách cũ: gọi hỏi thăm, gửi lịch mùa mới, mời quay lại`, n, 'Chị giao', 'Sale', cs.map((c) => ({ name: 'Gọi ' + c.name + (c.phone ? ' · ' + c.phone : ''), done: false })));
  const t = S.data.tasks[S.data.tasks.length - 1]; if (t) t.who = who;
  save(); render(); toast('Đã giao ' + cs.length + ' khách cũ cho ' + who); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-dpsrc],[data-dpold-go],[data-dpoall]'); if (!b) return; e.stopPropagation();
  if (b.dataset.dpsrc) { S.dpSrc = b.dataset.dpsrc; render(); return; }
  if (b.dataset.dpoall !== undefined) { document.querySelectorAll('.dpock').forEach((x) => (x.checked = b.checked)); return; }
  dpOldGo(); }, true);
document.addEventListener('change', (e) => { const d = e.target.dataset; if (d.dpold) { S.dpOld = Object.assign(S.dpOld || {}, { [d.dpold]: e.target.value }); render(); } });

// Lịch khách: đơn khách lẻ thật trên web đang trống (4 đơn đều đã huỷ), thêm 3 đơn [Thử] chỉ hiện trên máy để chị xem cách theo dõi món
const LE_DEMO_UNTIL = '2026-12-31';
{ const _b = boot; boot = async (x) => { await _b(x);
  if (typeof LIVE === 'undefined' || !LIVE.csrf || iso(T0) > LE_DEMO_UNTIL) return;
  if (S.data.bookings.some((b) => b.ws === 'le' && b.st !== 'huy' && !/^THU-/.test(b.id))) return;
  [[1, 'Sáng', '[Thử] Chị Ngân', '0900 000 101', 2, 1, 'Vé lẻ 2 NL 1 bé', 'Cơm lam × 1, Gà nướng × 1', 'Đã cọc', 'xn'],
   [2, 'Trưa', '[Thử] Anh Tuấn', '0900 000 102', 4, 2, 'Combo gia đình 4 lớn + 2 bé', 'Combo ẩm thực 4 · Mâm quê sum vầy gà nướng × 1, Rau chay xào × 1 · có người ăn chay', 'Chưa cọc', 'giu'],
   [3, 'Chiều', '[Thử] Chị My', '0900 000 103', 2, 2, 'Combo gia đình 2 lớn + 2 bé', 'Lẩu cá linh × 1, Cơm lam × 2', 'Đã cọc', 'xn']].forEach(([d, slot, name, phone, ad, kid, prog, food, dep, st], i) => {
    const id = 'THU-LE-0' + (i + 1), cid = 'KL-' + id;
    if (!cust(cid)) S.data.customers.push(C(cid, 'le', name, { kind: 'Gia đình', contact: name, phone, owner: AIO, stage: st === 'xn' ? 'Đã đặt, đã cọc' : 'Đã đặt, chờ cọc', kids: kid, back: false, channel: 'Website', last: '', next: '', nextDate: '', demo: true }));
    S.data.bookings.push({ id, cid, ws: 'le', date: D(d), slot, prog, kids: kid, adults: ad, st, dep, holdTo: '', special: food, src: 'Website · đơn thử, không ghi vào Sheets', demo: true }); });
  render(); }; }

// Khách & follow-up (18:05): Sale vào xem khách mình chăm. Ô "Sale phụ trách" chọn theo tên; khách chưa giao không hiện;
// khách cũ gom riêng một khối "Khách cũ cần chăm lại"; nút Thêm việc chỉ chị thấy.
{ const _k = V.khach; V.khach = () => {
  const all = S.data.customers, who = S.ksale || '', kw = S.kwho; S.kwho = '';
  const owned = (c) => c.owner && c.owner !== 'Chưa giao';
  const pickW = (c) => owned(c) && (!who || c.owner === who);
  S.data.customers = all.filter((c) => pickW(c) && !isOld(c));
  let h; try { h = _k(); } finally { S.data.customers = all; S.kwho = kw; }
  const names = [...new Set(S.cfg.salesTeam.map((m) => m.name).concat(all.map((c) => c.owner)).filter((o) => o && o !== 'Chưa giao' && o !== AIO && isSaleOwner(o)))];
  const sel = seeAll() ? `<label>Sale phụ trách<select data-ksale="1"><option value="">Tất cả Sale</option>${names.map((n) => `<option ${who === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="${esc(AIO)}" ${who === AIO ? 'selected' : ''}>🤖 AI chăm sóc</option></select></label>` : `<label>Sale phụ trách<select disabled><option>${esc(me())}</option></select></label>`;
  h = h.replace(/<label>Ai chăm<select data-kwho="1">[^]*?<\/select><\/label>/, sel);
  if (!isBoss()) h = h.replace(/<button class="btn ghost" data-addtask="">＋ Thêm việc<\/button>/g, '');
  // khối khách cũ
  const q = (S.search || '').toLowerCase();
  const old = all.filter((c) => pickW(c) && isOld(c) && !STOP(c) && (seeAll() || c.owner === me()) && inSeg(c) && (!S.kst || c.stage === S.kst) && (!q || (c.name + c.phone + c.id).toLowerCase().includes(q)));
  const owners = [...new Set(names.concat([AIO]))];
  const last = (c) => S.data.bookings.filter((b) => b.cid === c.id && b.st === 'xong').map((b) => b.date).sort().pop() || c.last || '';
  const card = `<div class="card scroll ksec sc-old"><h2>♻️ Khách cũ cần chăm lại · ${old.length}</h2><table class="stack"><thead><tr><th>Tên khách</th><th>Lần đến gần nhất</th><th>Tình trạng</th><th>Phụ trách</th></tr></thead><tbody>${old.map((c) => `<tr><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.next || '')}${c.nextDate ? ' · ' + rel(c.nextDate) : ''}</div></td><td>${last(c) ? dd(last(c)) : '—'}</td><td>${stageSel(c)}</td><td>${isBoss() ? `<select data-own="${esc(c.id)}" aria-label="Người phụ trách">${owners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Không có khách cũ.</td></tr>'}</tbody></table></div>`;
  return h + card; }; }
document.addEventListener('change', (e) => { if (e.target.dataset.ksale !== undefined) { S.ksale = e.target.value; render(); } });

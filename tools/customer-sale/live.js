/* ===== Bản chạy trên noibo: nạp khách, lịch, việc thật qua api.php (Apps Script → Sheets). Ghi: tình trạng, người phụ trách, cụm việc, tick việc. ===== */
const LIVE = { user: null, csrf: '' };
const LS_LIVE = 'vcn-cs-live-1';
const LIVE_ST = { 'Mới': 'Chưa liên hệ', 'Đã liên hệ': 'Đang tư vấn', 'Đã xác định nhu cầu': 'Đã gửi chương trình', 'Đã gửi báo giá': 'Đã gửi báo giá', 'Đang thương lượng': 'Đang thương lượng', 'Đã thắng': 'Đồng ý đặt đoàn', 'Đã mất': 'Không tiếp tục' };
const LIVE_ST_BACK = { 'Chưa liên hệ': 'Mới', 'Đang tư vấn': 'Đã liên hệ', 'Đã gửi chương trình': 'Đã xác định nhu cầu', 'Đã hẹn gặp': 'Đã xác định nhu cầu', 'Đã gửi báo giá': 'Đã gửi báo giá', 'Đang thương lượng': 'Đang thương lượng', 'Đồng ý đặt đoàn': 'Đã thắng', 'Không tiếp tục': 'Đã mất' };
const lfold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const lnum = (v) => Number(String(v ?? '').replace(/[^\d-]/g, '')) || 0;
const liso = (s) => { s = String(s || '').trim(); let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : ''; };
// Món đặt trước của vé web: "Cơm lam × 1, Gà nướng × 1" → [{n, q}]
const lfood = (s) => String(s || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(.*?)\s*[×x]\s*(\d+)\s*$/); return m ? { n: m[1].trim(), q: +m[2] } : { n: x, q: 1 }; });
const ldmy = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
// Phân loại khách: tên có chữ trường, mầm non, trung tâm… là đoàn trường; còn lại theo Phân khúc (Trường/Tổ chức không đủ để biết)
const SCHOOL_RE = /truong|mam non|mau giao|tieu hoc|thcs|thpt|montessori|preschool|kindergarten|school|nha tre|kids|baby|lop hoc/;
const lkind = (seg, name) => { const f = lfold(seg), n = lfold(name);
  if (/lu hanh|agency|du lich/.test(f)) return 'Công ty lữ hành, agency';
  if (/nuoc ngoai/.test(f)) return 'Đoàn khách nước ngoài';
  if (/trung tam|anh ngu|english|clb|ky nang/.test(n) || /trung tam|clb/.test(f)) return 'Trung tâm, CLB kỹ năng';
  if (/tieu hoc|thcs|thpt/.test(n) || /tieu hoc|thcs|cap/.test(f)) return 'Trường tiểu học';
  if (SCHOOL_RE.test(n) || /truong hoc|mam non/.test(f)) return 'Trường mầm non';
  if (/nguoi lon|hoi nhom|doi tac|gia dinh/.test(f)) return 'Đoàn người lớn (hội nhóm)';
  if (/cong ty|doanh nghiep|to chuc/.test(f)) return 'Công ty, doanh nghiệp';
  return 'Công ty, doanh nghiệp'; };
const lOwner = (v) => /^ai cham soc$/.test(lfold(v).trim()) ? AIO : (String(v || '').trim() || 'Chưa giao');

async function liveApi(a, body, q = '') {
  const r = await fetch('api.php?a=' + a + q, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json', 'X-CSRF': LIVE.csrf } : {}, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lỗi' }));
  if (r.status === 401) { if (window.top === window) location.href = './'; throw new Error('Phiên đăng nhập đã hết, chị tải lại trang noibo giúp em'); }
  if (!j.ok) throw new Error(j.error || 'Lỗi');
  return j;
}

function liveData(d) {
  const customers = [], bookings = [], tasks = [];
  const byName = {};
  (d.pipeline || []).filter((p) => p['Khách hàng'] && p['Opportunity ID']).forEach((p) => {
    const fa = (String(p['Ghi chú'] || '').match(/Nhận từ AI (\d{2}\/\d{2}\/\d{4})/) || [])[1];
    const c = C(p['Opportunity ID'], 'doan', p['Khách hàng'], { kind: lkind(p['Phân khúc'], p['Khách hàng']), contact: '', phone: p['SĐT liên hệ'] || '', addr: p['Tỉnh / thành'] || '', need: p['Nhu cầu / chương trình'] || '', budget: p['Giá trị dự kiến'] ? 'Dự kiến ' + p['Giá trị dự kiến'] : '',
      owner: lOwner(p['Phụ trách']), stage: LIVE_ST[p['Giai đoạn']] || 'Chưa liên hệ', pipeSt: p['Giai đoạn'] || '', last: '', next: p['Hành động tiếp'] || '', nextDate: liso(p['Ngày hành động']), kids: lnum(p['Số khách dự kiến']), back: /khách cũ/i.test(p['Nguồn'] || ''), srcRaw: p['Nguồn'] || '', km: p['Nhóm km'] || '',
      req: p['Ghi chú'] || '', src: 'pipe', row: p._row, custId: p['Customer ID'] || '', fromAI: fa ? liso(fa) : '' });
    customers.push(c); byName[lfold(c.name).replace(/[^a-z0-9]/g, '')] = c;
  });
  (d.care || []).forEach((x) => { const k = lfold(x['Tên đơn vị']).replace(/[^a-z0-9]/g, ''); if (!x['Tên đơn vị'] || byName[k] || customers.some((c) => c.custId && c.custId === x['Customer ID'])) return;
    const c = C('CS-' + x['Customer ID'], 'doan', x['Tên đơn vị'], { kind: lkind(x['Loại khách'], x['Tên đơn vị']), phone: String(x['SĐT ưu tiên'] || '').split('|')[0].trim(), owner: lOwner(x['Phụ trách']), stage: 'Cần chăm sóc lại', last: liso(x['Ngày đến gần nhất']), next: x['Hành động tiếp'] || 'Gọi hỏi thăm, mời quay lại', nextDate: liso(x['Ngày follow tiếp']), kids: lnum(x['Số khách gần nhất']), back: true, req: x['Lưu ý'] || '', src: 'care', row: x._row, custId: x['Customer ID'] });
    customers.push(c); byName[k] = c; });
  const bkSt = (g) => { const f = lfold(g); return /huy/.test(f) ? 'huy' : /da thuc hien|hoan thanh/.test(f) ? 'xong' : /da coc|xac nhan/.test(f) ? 'xn' : /giu|cho coc/.test(f) ? 'giu' : 'yc'; };
  (d.bookings || []).forEach((b) => { const k = lfold(b['Khách / đoàn']).replace(/[^a-z0-9]/g, ''); let c = byName[k];
    if (!c) { c = C('BKC-' + b['Booking ID'], 'doan', b['Khách / đoàn'] || b['Booking ID'], { kind: 'Trường mầm non', owner: lOwner(b['Phụ trách']), stage: 'Đồng ý đặt đoàn', kids: lnum(b['Trẻ em']), src: 'booking' }); customers.push(c); byName[k] = c; }
    bookings.push({ id: b['Booking ID'], cid: c.id, ws: 'doan', date: liso(b['Ngày trải nghiệm']), slot: [b['Giờ đến'], b['Giờ rời']].filter(Boolean).join('–') || b['Ca'] || '', prog: b['Chương trình'] || '', kids: lnum(b['Trẻ em']), adults: lnum(b['Người lớn']), st: bkSt(b['Giai đoạn'] || b['Tình trạng cọc']), dep: b['Tình trạng cọc'] || '', holdTo: '', special: [b['Yêu cầu riêng'], b['Phần ăn']].filter(Boolean).join(' · '), src: b['Kênh booking'] || '' }); });
  (d.walkins || []).forEach((w) => { const code = w['Mã đặt chỗ']; if (!code) return; const paid = /coc|tra|thanh toan/.test(lfold(w['Thanh toán'])) && !/chua/.test(lfold(w['Thanh toán']));
    const c = C('KL-' + code, 'le', w['Họ tên'] || code, { kind: 'Gia đình', contact: w['Họ tên'] || '', phone: w['SĐT'] || '', owner: AIO, stage: w['Check-in lúc'] ? 'Đã đến Vườn' : paid ? 'Đã đặt, đã cọc' : 'Đã đặt, chờ cọc', last: '', next: '', nextDate: '', kids: lnum(w['Bé 3-12']) + lnum(w['Bé dưới 3']), back: false, channel: w['Nguồn'] || 'Website', req: w['Ghi chú khách'] || '', src: 'web' });
    customers.push(c);
    bookings.push({ id: code, cid: c.id, ws: 'le', date: liso(w['Ngày đến']), slot: w['Thứ'] || '', prog: w['Gói'] || '', kids: lnum(w['Bé 3-12']) + lnum(w['Bé dưới 3']), adults: lnum(w['Người lớn']), st: w['Check-in lúc'] ? 'xong' : paid ? 'xn' : 'giu', dep: w['Thanh toán'] || '', holdTo: '', special: w['Ghi chú khách'] || '', food: lfood(w['Món đặt trước']), ci: w['Check-in lúc'] || '', ciBy: w['Nhân viên check-in'] || '', src: w['Nguồn'] || 'Website', total: lnum(w['Tổng']) }); });
  const findC = (txt) => { const f = String(txt || ''); return customers.find((c) => f.includes(c.id) || (c.custId && f.includes(c.custId))) || customers.find((c) => c.name.length > 6 && lfold(f).includes(lfold(c.name))); };
  (d.tasks || []).filter((t) => t['Loại'] === 'Việc giao' && !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái'] || '')).forEach((t) => {
    const note = String(t['Ghi chú'] || ''), c = findC(note + ' ' + (t['Công việc'] || ''));
    if (t['Bộ phận'] !== 'Sale' && !c) return;
    const check = [], rest = []; note.split('\n').forEach((l) => { const m = l.match(/^\s*([☐☑])\s*(.+)$/); if (m) check.push({ name: m[2].trim(), done: m[1] === '☑' }); else if (l.trim()) rest.push(l); });
    tasks.push({ id: t['Mã'], cid: c ? c.id : '', ws: c ? c.ws : 'doan', text: t['Công việc'] || '', due: liso(t['Hạn']), who: t['Người làm'] || '', done: false, src: 'Task OS', key: 'tos:' + t['Mã'], dept: t['Bộ phận'] === 'Quản lý' ? 'Tài chính' : (t['Bộ phận'] === 'Điều hành' ? 'Điều hành' : 'Sale'), check: check.length ? check : null, note: rest.join(' · ').slice(0, 300), why: t['Kết quả cần đạt'] || '', tos: true, row: t._row }); });
  return { customers, bookings, tasks, tickets: [], quotes: [], approvals: [], orders: [], comm: {}, aiSeed: 1 };
}

function liveExtras() { try { return JSON.parse(localStorage.getItem(LS_LIVE) || 'null') || {}; } catch (e) { return {}; } }
// Chỉ phần chưa nối Sheets (báo giá, hoa hồng, đơn sản phẩm, ghi chú, cài đặt) lưu trên máy này.
save = function () {
  const keep = { cfg: S.cfg, quotes: S.data.quotes, comm: S.data.comm, orders: S.data.orders, notes: S.notes, q: S.q, seg: S.seg, view: S.view, as: S.as };
  try { localStorage.setItem(LS_LIVE, JSON.stringify(keep)); } catch (e) {}
  return keep;
};

{ const _b = boot; boot = async () => {
  try { localStorage.removeItem(KEY); } catch (e) {}
  _b(null);
  document.body.insertAdjacentHTML('afterbegin', '<div id="livebar" class="livebar">Đang lấy khách, lịch, việc thật từ Sheets…</div>');
  try {
    const me = await liveApi('me'); LIVE.user = me.user; LIVE.csrf = me.csrf;
    const d = (await liveApi('data')).data || {};
    const ex = liveExtras();
    if (ex.cfg) { S.cfg = Object.assign(clone(S.cfg), ex.cfg); for (const k in CFG0) if (!S.cfg[k]) S.cfg[k] = clone(CFG0[k]); }
    S.data = Object.assign(liveData(d), { quotes: ex.quotes || [], comm: ex.comm || {}, orders: ex.orders || [] });
    if (Array.isArray(d.offers) && d.offers.length) S.cfg.offers = d.offers.map((o) => ({ code: o['Mã'], name: o['Tên ưu đãi'] || o['Mã'], kind: String(o['Loại giảm'] || '').replace('mỗi khách', 'mỗi bé'), val: lnum(o['Mức']), who: o['Áp cho ai'] || 'Tất cả',
      prog: /^tất cả$/i.test(String(o['Gói áp dụng'] || '').trim()) ? '' : String(o['Gói áp dụng'] || '').trim(), from: liso(o['Từ ngày']), to: liso(o['Đến ngày']), minKids: lnum(o['Từ bao nhiêu khách']), stack: o['Cộng dồn'] || 'Không', need: o['Quyền áp'] || '', state: o['Tình trạng'] || '' }));
    S.notes = ex.notes || {}; S.q = ex.q || null; if (ex.seg !== undefined) { S.seg = ex.seg; S.ws = S.seg === 'le' ? 'le' : 'doan'; } if (ex.view && V[ex.view]) S.view = ex.view;
    // đội Sale lấy theo Bộ phận Sale (Task OS) và người đang phụ trách khách
    const dep = (d.depts || []).find((x) => x['Bộ phận'] === 'Sale');
    const names = [...new Set(String(dep ? dep['Nhân sự'] || [dep['Người phụ trách'], dep['Người cùng làm']].filter(Boolean).join(',') : '').split(/\s*,\s*/).concat(S.data.customers.filter((c) => c.ws === 'doan').map((c) => c.owner)).map((x) => String(x || '').trim()).filter((x) => x && x !== AIO && x !== 'Chưa giao'))];
    if (names.length) S.cfg.salesTeam = names.map((n) => (S.cfg.salesTeam.find((m) => m.name === n) || { name: n, area: '', kinds: '' }));
    // quyền theo tài khoản noibo
    const u = LIVE.user, boss = u.role === 'chi';
    const acc = S.cfg.access.filter((a) => a.k !== 'live');
    if (!boss) acc.push(u.role === 'dieuhanh' ? Object.assign(clone(acc.find((a) => a.k === 'vanhanh') || {}), { k: 'live', name: u.name, who: '' })
      : { k: 'live', name: u.name, who: u.name, views: 'homnay, lich, khach, baogia, banggia, sanpham, hotro, tailieu, quytrinh, hoahong', deep: 'Có', cost: 'Không', phone: 'Có' });
    S.cfg.access = acc; S.as = boss ? (ex.as || 'founder') : 'live';
    document.body.classList.toggle('notboss', !boss);
    $('#livebar').innerHTML = `Đang dùng dữ liệu thật: ${S.data.customers.filter((c) => c.ws === 'doan').length} khách đoàn, ${S.data.customers.filter((c) => c.ws === 'le').length} khách lẻ đặt web, ${S.data.tasks.length} việc. Báo giá, hoa hồng, đơn sản phẩm còn là bản thử, chỉ lưu trên máy này. <a href="./">‹ Về noibo</a>`;
  } catch (err) { $('#livebar').innerHTML = 'Chưa lấy được dữ liệu thật: ' + esc(err.message) + '. Đang hiện dữ liệu mẫu. <a href="./">‹ Về noibo</a>'; $('#livebar').classList.add('err'); }
  render();
}; }

// ---- Ghi về Sheets ----
async function livePush(label, fn) { try { const j = await fn(); toast(label); return j; } catch (err) { toast('Chưa lưu vào Sheets: ' + err.message); } }
{ const _ss = setStage; setStage = (cid, st) => { const c = cust(cid), before = c && c.stage; _ss(cid, st);
  if (!LIVE.csrf || !c || c.stage === before) return;
  if (c.src !== 'pipe') return toast('Khách này chưa nằm trong Sales Pipeline, tình trạng chỉ lưu trên máy');
  const ps = LIVE_ST_BACK[st]; if (!ps) return toast('Tình trạng "' + st + '" chưa có trong Sales Pipeline, chỉ lưu trên máy');
  livePush('Đã lưu tình trạng (tự gửi về Sales Pipeline)', async () => { const j = await liveApi('saleSet', { id: cid, stage: ps }); if (j.task && j.task.code) setTimeout(() => toast('Đã tạo cụm việc Chốt đoàn ' + j.task.code), 1800); return j; }); }; }

const PUSH_KEYS = /^(manual|wf|wfm|hhpay|fin|follow|meet):/;
{ const _a = addTask; addTask = function (key, cid, text, dueIn, src, dept, check) { const n = S.data.tasks.length, t = _a(key, cid, text, dueIn, src, dept, check);
  if (LIVE.csrf && S.data.tasks.length > n && PUSH_KEYS.test(key || '')) setTimeout(() => { const c = cust(t.cid);
    livePush('Đã ghi việc vào Task OS', async () => { const j = await liveApi('saleTask', { title: t.text, items: (t.check || []).map((x) => x.name).concat(t.check ? [] : [t.text]), who: t.who, due: ldmy(t.due), dept: t.dept === 'Tài chính' ? 'Quản lý' : t.dept || 'Sale', cust: c ? c.name + ' · ' + c.id : '', custKind: c ? { truong: 'Đoàn trường', khach: 'Đoàn khách', le: 'Khách lẻ' }[segOf(c)] || '' : '', custId: c ? c.id : '', note: t.note || '' });
      if (j.result && j.result.code) { t.id = j.result.code; t.tos = true; } return j; }); }, 0);
  return t; }; }

document.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset; if (!LIVE.csrf) return;
  if (d.own) { const c = cust(d.own); if (c && c.src === 'pipe' && t.value !== c.owner) livePush('Đã lưu người phụ trách (tự gửi về Sales Pipeline)', () => liveApi('saleSet', { id: c.id, owner: t.value === AIO ? 'AI chăm sóc' : t.value === 'Chưa giao' ? '' : t.value })); }
  if (d.ck) { const x = S.data.tasks.find((y) => y.id === d.ck); if (x && x.tos && x.row) setTimeout(() => livePush('Đã tick trong Task OS', () => liveApi('task', { row: x.row, code: x.id, status: x.check.every((z) => z.done) ? 'Hoàn thành' : 'Đang làm', checks: x.check.map((z) => z.done) })), 0); }
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-done]'); if (!b || !LIVE.csrf) return; const x = S.data.tasks.find((y) => y.id === b.dataset.done);
  if (x && x.tos && x.row) livePush('Đã báo xong trong Task OS', () => liveApi('task', { row: x.row, code: x.id, status: 'Hoàn thành', checks: x.check ? x.check.map(() => true) : null })); });

// Khách đoàn mới tạo trên web → Sales Pipeline (Giai đoạn Mới)
function onNewCust(c, f) { if (!LIVE.csrf) return;
  const t = S.cfg.custTypes.find((x) => x.name === c.kind) || {};
  livePush('Đã lưu khách mới (tự gửi về Sales Pipeline)', async () => { const j = await liveApi('lead', { name: c.name, phone: c.phone, segment: t.tpl === 'Trường' ? (c.kind === 'Trung tâm, CLB kỹ năng' ? 'Trung tâm' : 'Trường học') : c.kind, need: c.need, owner: c.owner === AIO ? 'AI chăm sóc' : c.owner, source: 'Nhập trên noibo · ' + (f.ch || ''), note: [f.rep && 'Đại diện: ' + f.rep, f.web && 'Website: ' + f.web].filter(Boolean).join(' · ') });
    const r = j.result || {}; if (r.code) { const old = c.id; c.id = r.code; c.src = 'pipe'; c.row = r.row; c.pipeSt = 'Mới'; S.data.tasks.forEach((x) => { if (x.cid === old) x.cid = r.code; }); render(true); } return j; }); }
function onOwnerChange(c, nv) { if (!LIVE.csrf || c.src !== 'pipe') return;
  livePush('Đã lưu Sale phụ trách (tự gửi về Sales Pipeline)', () => liveApi('saleSet', { id: c.id, row: c.row, owner: nv === AIO ? 'AI chăm sóc' : nv })); }

// Giao thị trường: kho trường thật (_CRM_Backend), chỉ chị
async function loadMarket() { if (S.mkLoading || S.mkDone) return; S.mkLoading = true;
  try { const j = await liveApi('market'); S.data.pool = (j.market || []).filter((r) => !r[8]).map((r) => ({ id: r[0], name: r[1], kind: r[2] || 'Khác', area: [r[4], r[3]].filter(Boolean).join(', ') || 'Chưa rõ', km: r[6] || 'Thiếu km', kids: '', phone: String(r[7] || '').split('|')[0].trim() }));
    S.mkDone = true; render(); } catch (err) { toast('Chưa tải được kho trường: ' + err.message); } finally { S.mkLoading = false; } }
{ const _dp = V.dieuphoi; V.dieuphoi = () => { if (LIVE.csrf && isBoss() && S.dpTab === 'giao' && !S.mkDone) { loadMarket(); S.data.pool = []; return _dp().replace(/Kho trường chưa giao · 0/, 'Đang tải kho trường thật…'); } return _dp(); }; }
{ const _as = dpAssign; dpAssign = () => { if (!LIVE.csrf || !S.mkDone) return _as();
  const ids = [...document.querySelectorAll('.dpck')].filter((x) => x.checked).map((x) => x.value); if (!ids.length) return toast('Tick chọn trường trước');
  const who = $('#dp-who').value, per = S.dpF.per === 'tuan' ? 'tuần từ ' + dd(weekStart()) : 'tháng ' + (S.dpF.month || iso(T0).slice(0, 7)).split('-').reverse().join('/');
  livePush('Đã giao ' + ids.length + ' trường cho ' + who + ', ghi Sales Pipeline và Task OS', async () => { const j = await liveApi('marketAssign', { ids, sale: who, per });
    ((j.result || {}).made || []).forEach((m) => { const p = S.data.pool.find((x) => x.id === m.id) || { name: m.name, area: '', km: '' };
      S.data.customers.push({ id: m.code, ws: 'doan', name: m.name, kind: lkind('Trường học', m.name), contact: '', phone: p.phone || '', addr: p.area, km: p.km, need: '', budget: '', owner: who, stage: 'Chưa liên hệ', last: '', next: 'Gọi làm quen', nextDate: D(2), kids: 0, back: false, links: [], req: '', tl: [{ d: iso(T0), who: 'Chị', t: 'Giao cho ' + who + ' ' + per }], src: 'pipe', row: m.row, pipeSt: 'Mới', custId: m.id }); });
    S.data.pool = S.data.pool.filter((p) => !ids.includes(p.id)); render(); return j; }); }; }

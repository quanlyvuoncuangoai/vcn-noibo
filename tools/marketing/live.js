/* ===== Phòng Marketing trên noibo: đọc và ghi Marketing OS thật qua marketing-api.php =====
 * Mỗi bản ghi ghi vào đúng tab Marketing OS theo tên cột (bảng MAP dưới), kèm cột "Dữ liệu web" (JSON đủ trường).
 * Khi đọc: lấy JSON, rồi cột nào người sửa tay trên Sheet (khác giá trị web ghi lần trước) thì lấy theo Sheet.
 * Không xoá dòng nào. Task OS, Strategy OS, Product OS, Kênh và công cụ chỉ đọc.
 */
(() => {
  const API = 'marketing-api.php';
  let CSRF = '', INFO = {};
  const api = async (a, body) => {
    const r = await fetch(API + '?a=' + a, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json', 'X-CSRF': CSRF } : {}, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lỗi ' + r.status }));
    if (!j.ok) throw new Error(j.error || 'Lỗi');
    return j;
  };
  const pad = (n) => String(n).padStart(2, '0');
  const toYmd = (s) => { s = String(s || '').trim(); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`; m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : ''; };
  const toDmy = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(s || ''); };
  let WF = [], AWF = [];
  const CV = {
    s: { r: (v) => String(v ?? '').trim(), w: (v) => (v === undefined || v === null) ? '' : String(v) },
    d: { r: (v) => toYmd(v) || String(v ?? '').trim(), w: (v) => toDmy(v) },
    n: { r: (v) => { const t = String(v ?? '').trim(); if (!t) return ''; const x = Number(t.replace(/[.\sđ]/g, '').replace(',', '.')); return isNaN(x) ? t : x; }, w: (v) => (v === '' || v === undefined || v === null) ? '' : String(v) },
    a: { r: (v) => String(v ?? '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean), w: (v) => Array.isArray(v) ? v.join(', ') : String(v || '') },
    b: { r: (v) => /^(có|true|bật|x|1)$/i.test(String(v).trim()), w: (v) => v ? 'Có' : 'Không' },
    t: { r: (v) => { const m = String(v ?? '').match(/(\d{1,2}):(\d{2})/); return m ? pad(m[1]) + ':' + m[2] : String(v ?? '').trim(); }, w: (v) => String(v || '') },
    wf: { r: (v) => { const i = WF.indexOf(String(v).trim()); return i < 0 ? undefined : i; }, w: (v) => WF[v] || '' },
    awf: { r: (v) => { const i = AWF.indexOf(String(v).trim()); return i < 0 ? undefined : i; }, w: (v) => AWF[v] || '' },
  };
  const C = (h, t) => [h, t || 's'];
  const MAP = [
    { n: 'camps', tab: 'Chiến dịch', key: 'Mã chiến dịch', cols: { name: C('Chương trình'), aud: C('Khách hàng'), obj: C('Mục tiêu'), prio: C('Ưu tiên'), status: C('Trạng thái'), doc: C('Nguồn / tài liệu'), owner: C('Phụ trách'), month: C('Tháng trọng tâm'), out: C('Đầu ra tháng'), proj: C('Strategy ID'), prods: C('Product ID', 'a'), start: C('Ngày bắt đầu', 'd'), end: C('Ngày kết thúc', 'd'), kpi: C('KPI dự kiến'), type: C('Loại chiến dịch'), msg: C('Thông điệp'), cta: C('CTA'), kw: C('Từ khoá'), insight: C('Insight'), goal: C('Goal'), drive: C('Drive Folder ID'), apAt: C('Chị duyệt lúc'), offers: C('Mã ưu đãi', 'a') } },
    { n: 'nd', tab: 'Nội dung', key: 'Mã nội dung', cols: { cd: C('Mã chiến dịch'), type: C('Định dạng'), title: C('Chủ đề'), body: C('Caption / bài hoàn chỉnh'), hook: C('Hook'), cta: C('CTA nội dung'), owner: C('Phụ trách'), final: C('File đăng cuối'), ch: C('Kênh'), st: C('Bước (web)', 'wf'), date: C('Ngày đăng', 'd'), time: C('Giờ đăng', 't'), purl: C('Link bài đã đăng'), mv: C('Lượt xem', 'n'), ml: C('Lượt thích', 'n'), mc: C('Bình luận', 'n'), ms: C('Chia sẻ', 'n'), mm: C('Tin nhắn', 'n'), md: C('Ngày đo', 'd') } },
    { n: 'bd', tab: 'Dựng video', key: 'Mã bản dựng', cols: { hook: C('Hook'), cta: C('CTA'), story: C('Thứ tự cảnh'), dur: C('Thời lượng (giây)'), osd: C('Phụ đề'), music: C('Âm thanh'), ratio: C('Tỷ lệ'), due: C('Hạn dựng', 'd'), fsrc: C('Footage gốc'), fedit: C('Link bản nháp'), final: C('Link final'), st: C('Bước (web)', 'wf'), purl: C('Link bài đã đăng'), mv: C('Lượt xem', 'n'), ml: C('Lượt thích', 'n'), mc: C('Bình luận', 'n'), ms: C('Chia sẻ', 'n'), mm: C('Tin nhắn', 'n'), md: C('Ngày đo', 'd') } },
    { n: 'scenes', tab: 'Cảnh quay & ảnh cần', key: 'Mã', cols: { name: C('Cảnh quay / ảnh cần'), kind: C('Loại'), cd: C('Chiến dịch'), use: C('Dùng cho'), who: C('Phụ trách'), due: C('Hạn', 'd'), st: C('Trạng thái') } },
    { n: 'assets', tab: 'Kho tư liệu', key: 'Mã tư liệu', cols: { name: C('Tên tư liệu'), kind: C('Loại'), url: C('Link thư mục / file'), prog: C('Chương trình'), right: C('Quyền sử dụng'), prod: C('Product ID / Activity ID'), cd: C('Mã chiến dịch') } },
    { n: 'offers', tab: 'Mã ưu đãi', key: 'Mã', cols: { name: C('Tên ưu đãi'), kind: C('Loại giảm'), val: C('Mức'), who: C('Áp cho ai'), min: C('Từ bao nhiêu khách'), pkg: C('Gói áp dụng'), from: C('Từ ngày', 'd'), to: C('Đến ngày', 'd'), stack: C('Cộng dồn'), right: C('Quyền áp'), st: C('Tình trạng'), note: C('Ghi chú'), by: C('Người tạo'), cd: C('Thuộc chiến dịch'), lt: C('Gắn loại'), lid: C('Gắn mã'), url: C('Link') } },
    { n: 'ads', tab: 'Quảng cáo', key: 'Mã quảng cáo', cols: { ct: C('Mã nội dung'), cd: C('Mã chiến dịch'), ch: C('Kênh'), obj: C('Mục tiêu'), from: C('Bắt đầu', 'd'), to: C('Kết thúc', 'd'), total: C('Dự kiến (đ)', 'n'), spent: C('Thực chi (đ)', 'n'), st: C('Bước (web)', 'awf'), setup: C('Hẹn setup') } },
    { n: 'lib', tab: 'Bài mẫu', key: 'Mã', cols: { kind: C('Loại'), title: C('Tiêu đề'), ch: C('Kênh'), cd: C('Chiến dịch'), hook: C('Hook'), cta: C('CTA'), struct: C('Cấu trúc'), body: C('Nội dung'), why: C('Vì sao hiệu quả') } },
    { n: 'reqs', tab: 'Yêu cầu các phòng', key: 'Mã', cols: { from: C('Phòng gửi'), by: C('Người gửi'), title: C('Cần Marketing làm gì'), why: C('Bối cảnh'), proj: C('Mã dự án'), prods: C('Sản phẩm', 'a'), due: C('Cần trước', 'd'), link: C('Link báo cáo / tài liệu'), st: C('Tình trạng'), cd: C('Chiến dịch'), at: C('Gửi lúc'), srcK: C('Nguồn'), idea: C('Idea ID'), strat: C('Strategy ID'), img: C('Ảnh'), prop: C('Người đề xuất'), prio: C('Ưu tiên'), next: C('Bước tiếp') } },
    { n: 'tclips', tab: 'Trend tuần', key: 'Mã', fixed: { 'Loại': 'Clip' }, cols: { url: C('Link'), plat: C('Nền tảng'), acc: C('Kênh đăng'), views: C('View'), shares: C('Share'), desc: C('Mô tả'), ana: C('AI đọc'), cd: C('Chiến dịch'), st: C('Tình trạng') } },
    { n: 'trends', tab: 'Trend tuần', key: 'Mã', fixed: { 'Loại': 'Tổng hợp tuần' }, cols: { week: C('Tuần', 'd'), text: C('AI đọc') } },
    { n: 'daily', tab: 'Báo cáo Marketing', key: 'Ngày', cols: { at: C('Chạy lúc'), text: C('Phân tích') } },
    { n: 'aiJobs', tab: 'Cài đặt AI', key: 'Việc', cols: { on: C('Bật', 'b'), area: C('Khu vực / phạm vi'), src: C('Đọc từ'), freq: C('Tần suất'), day: C('Ngày'), time: C('Giờ', 't'), out: C('Ghi vào') } },
    { n: 'cfg', tab: 'Cài đặt AI', key: 'Việc', cols: {} },
    { n: 'pb', tab: 'Định hướng dự án', key: 'Mã dự án', cols: { aud: C('Khách mục tiêu'), insight: C('Insight'), msg: C('Thông điệp'), kw: C('Từ khoá'), cta: C('CTA'), prods: C('Sản phẩm', 'a') } },
    { n: 'aiLog', tab: 'Nhật ký AI', key: 'Mã', cols: { at: C('Lúc'), task: C('Việc'), ctx: C('Gắn với'), out: C('Kết quả'), st: C('Ghi chú') } },
  ];
  const M = Object.fromEntries(MAP.map((m) => [m.n, m]));
  const CFG = { 'Khung đọc clip': 'readFw', 'Lịch đăng theo kênh': 'sched', 'Nguồn dò trend': 'trendCfg' };
  const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  // Danh sách [id, bản ghi] hiện có trong DB cho từng nhóm
  const LIST = {
    camps: (DB) => DB.camps.map((c) => [c.id, Object.assign({}, c, { _plan: DB.plans[c.id] || null })]),
    nd: (DB) => DB.contents.concat(DB.trash || []).filter((c) => !/^(BD-|TASK-)/.test(c.id)).map((c) => [c.id, c]),
    bd: (DB) => DB.contents.concat(DB.trash || []).filter((c) => /^BD-/.test(c.id)).map((c) => [c.id, c]),
    scenes: (DB) => DB.scenes.map((c) => [c.id, c]), assets: (DB) => DB.assets.map((c) => [c.id, c]), offers: (DB) => DB.offers.map((c) => [c.id, c]),
    ads: (DB) => DB.ads.map((c) => [c.id, c]), lib: (DB) => DB.lib.map((c) => [c.id, c]), reqs: (DB) => (DB.reqs || []).filter((r) => !r.isDemo).map((c) => [c.id, c]),
    tclips: (DB) => (DB.tclips || []).filter((r) => !r.isDemo).map((c) => [c.id, c]),
    trends: (DB) => (DB.trends || []).map((c) => ['TT-' + c.week, c]),
    daily: (DB) => (DB.daily || []).map((c) => [c.date, c]),
    aiJobs: (DB) => (DB.aiJobs || []).filter((j) => j.job).map((c) => [c.job, c]),
    cfg: (DB) => Object.entries(CFG).filter(([, k]) => DB[k]).map(([id, k]) => [id, { v: DB[k] }]),
    pb: (DB) => Object.entries(DB.pb || {}).map(([id, b]) => [id, b]),
    aiLog: (DB) => (DB.aiLog || []).slice(0, 30).map((j) => { if (!j._id) j._id = 'AI-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); return [j._id, j]; }),
  };
  const SNAP = {};
  const strip = (r) => { const o = Object.assign({}, r); delete o._cols; return JSON.stringify(o); };
  // Đọc 1 dòng Sheet thành bản ghi
  function fromRow(m, row, base) {
    let rec = null;
    try { rec = row['Dữ liệu web'] ? JSON.parse(row['Dữ liệu web']) : null; } catch (e) { rec = null; }
    const had = !!rec; rec = Object.assign({}, base || {}, rec || {});
    const wrote = rec._cols || {};
    Object.entries(m.cols).forEach(([f, [h, t]]) => {
      if (!(h in row)) return;
      const raw = String(row[h] ?? '').trim(); if (raw === '') return;
      const v = CV[t].r(raw); if (v === undefined) return;
      if (had && h in wrote && JSON.stringify(CV[t].r(wrote[h])) === JSON.stringify(v)) return; // web ghi, chưa ai sửa tay
      rec[f] = v;
    });
    delete rec._cols;
    return rec;
  }
  function build(SEED, d, K) {
    WF = K.WF || []; AWF = K.AWF || [];
    const T = d.tabs || {};
    const rows = (m) => (T[m.tab] || []).filter((r) => !m.fixed || !r['Loại'] || r['Loại'] === m.fixed['Loại']);
    const seedBy = (arr) => Object.fromEntries((arr || []).map((x) => [x.id, x]));
    const DB = {};
    // Chiến dịch
    const sc = seedBy(SEED.camps);
    DB.plans = {};
    DB.camps = rows(M.camps).map((r) => {
      const id = String(r['Mã chiến dịch']).trim(); const s = sc[id];
      let base = { id, prods: [], docs: [], demo: [], src: 'that' };
      if (s) { base = Object.assign({}, s); (s.demo || []).filter((k) => k !== 'type').forEach((k) => { base[k] = Array.isArray(s[k]) ? [] : ''; }); if (s.projSrc !== 'Task OS') base.proj = ''; base.demo = []; base.src = 'that'; }
      const c = fromRow(M.camps, r, base); c.id = id;
      DB.plans[id] = c._plan || (SEED.plans && SEED.plans[id] ? JSON.parse(JSON.stringify(SEED.plans[id])) : undefined); delete c._plan;
      if (!DB.plans[id]) delete DB.plans[id];
      c.prods = Array.isArray(c.prods) ? c.prods : []; c.docs = c.docs || []; c.demo = [];
      return c;
    });
    // Nội dung + Dựng video
    const scn = seedBy(SEED.contents);
    const cont = (m, idk) => rows(m).map((r) => { const id = String(r[idk]).trim(); const s = scn[id]; let base = { id, st: 0, src: 'that' };
      if (s) { base = Object.assign({}, s); if (s.dsrc === 'demo') { base.date = ''; base.time = ''; base.dsrc = ''; } }
      const c = fromRow(m, r, base); c.id = id; c.src = 'that'; if (typeof c.st !== 'number') c.st = 0; return c; });
    const tasks = (d.tasks || []).map((t) => ({ id: t['Mã'], dept: t['Bộ phận'], work: t['Công việc'], who: t['Người làm'], st: t['Trạng thái'], due: toYmd(t['Hạn']), cd: ((t['Ghi chú'] || '').match(/CD-[A-Z0-9-]+/) || [''])[0], proj: t['Mã dự án'] || '', src: 'that' }));
    const tk = Object.fromEntries(tasks.map((t) => [t.id, t]));
    const live = (SEED.contents || []).filter((c) => /^TASK-/.test(c.id) && tk[c.id] && tk[c.id].st !== 'Hoàn thành').map((c) => Object.assign({}, c, { owner: tk[c.id].who, due: tk[c.id].due || c.due }));
    DB.contents = cont(M.nd, 'Mã nội dung').concat(cont(M.bd, 'Mã bản dựng'), live);
    // 23/12: nội dung chị xoá không mất dòng trên Sheet, chỉ ghi "Đã xoá" ở cột Bước (web); lấy lại được
    DB.trash = DB.contents.filter((c) => c.del); DB.contents = DB.contents.filter((c) => !c.del);
    DB.tasks = tasks;
    const simple = (m, arr) => { const sb = seedBy(arr); return rows(m).map((r) => { const id = String(r[m.key]).trim(); const c = fromRow(m, r, sb[id] || { id }); c.id = id; return c; }); };
    DB.scenes = simple(M.scenes, SEED.scenes); DB.assets = simple(M.assets, SEED.assets);
    DB.offers = simple(M.offers, SEED.offers).map((o) => Object.assign({ lt: '', lid: '', url: '', cd: '' }, o));
    DB.ads = simple(M.ads, []).map((a) => Object.assign({ st: 0, day: 0, total: 0, spent: 0, m: {} }, a));
    DB.lib = simple(M.lib, []).map((x) => Object.assign({ m: {}, paid: false, c: 'linear-gradient(135deg,#f0e4da,#d7b9a3)' }, x));
    DB.reqs = simple(M.reqs, []).map((x) => Object.assign({ prods: [] }, x));
    DB.tclips = simple(M.tclips, []);
    DB.trends = rows(M.trends).map((r) => { const c = fromRow(M.trends, r, {}); c.week = c.week || String(r['Mã']).replace(/^TT-/, ''); return c; }).sort((a, b) => String(b.week).localeCompare(String(a.week)));
    DB.daily = (T['Báo cáo Marketing'] || []).map((r) => { const c = fromRow(M.daily, r, {}); c.date = toYmd(r['Ngày']) || String(r['Ngày']); return c; }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const cfgRows = T['Cài đặt AI'] || [];
    const jobs = cfgRows.filter((r) => !CFG[String(r['Việc']).trim()]).map((r) => { const c = fromRow(M.aiJobs, r, {}); c.job = String(r['Việc']).trim(); return c; });
    if (jobs.length) DB.aiJobs = jobs;
    cfgRows.filter((r) => CFG[String(r['Việc']).trim()]).forEach((r) => { const c = fromRow(M.cfg, r, {}); if (c.v) DB[CFG[String(r['Việc']).trim()]] = c.v; });
    if (!DB.sched) DB.sched = JSON.parse(JSON.stringify(SEED.sched || []));
    DB.pb = {}; (T['Định hướng dự án'] || []).forEach((r) => { const id = String(r['Mã dự án']).trim(); DB.pb[id] = fromRow(M.pb, r, {}); });
    DB.aiLog = (T['Nhật ký AI'] || []).map((r) => { const c = fromRow(M.aiLog, r, {}); c._id = String(r['Mã']).trim(); return c; }).reverse();
    DB.projs = (d.projects || []).map((p) => ({ id: p['Project ID'], name: p['Tên dự án chiến lược'], obj: p['Mục đích và đầu ra'], kpi: p['KPI'], goal: p['Mức mục tiêu'], start: toYmd(p['Bắt đầu dự kiến']), end: toYmd(p['Kết thúc dự kiến']), status: p['Trạng thái kế hoạch'] || p['Duyệt'] || '', dept: p['Bộ phận đã phân công'], tasks: tasks.filter((t) => t.proj === p['Project ID']).length, budget: Number(String(p['Ngân sách'] || '').replace(/[^\d]/g, '')) || '' }));
    DB.channels = (T['Kênh và công cụ'] || []).filter((r) => r['Nền tảng']).map((r) => ({ id: r['Channel ID'], name: r['Nền tảng'], acc: r['Tài khoản / tài sản'] || '', url: r['URL chính thức'] || '', conn: r['Kết nối'] || r['Tình trạng sử dụng'] || '', kpi: r['KPI chính'] || '' }));
    if (!DB.channels.length) DB.channels = JSON.parse(JSON.stringify(SEED.channels || []));
    DB.prods = JSON.parse(JSON.stringify(SEED.prods || []));
    DB.offerPlan = JSON.parse(JSON.stringify(SEED.offerPlan || []));
    DB.links = [];
    return DB;
  }
  // Ghi: so từng bản ghi với lần đồng bộ trước, chỉ gửi bản ghi đổi
  function snapAll(DB) { Object.keys(LIST).forEach((n) => { SNAP[n] = {}; LIST[n](DB).forEach(([id, r]) => { SNAP[n][id] = strip(r); }); }); }
  let pending = {}, timer = null, busy = false, lastErr = '';
  const blank = (n, r) => n === 'nd' ? !(r.title || r.body || r.hook || r.cd || r.img || r.link) : n === 'ads' ? !(r.cd || r.ct || r.obj || +r.total) : n === 'tclips' ? !(r.url || r.desc || r.acc) : false;
  function collect(DB) {
    Object.keys(LIST).forEach((n) => {
      const m = M[n]; SNAP[n] = SNAP[n] || {};
      LIST[n](DB).forEach(([id, r]) => {
        if (!id) return; const s = strip(r); if (SNAP[n][id] === s) return;
        if (!SNAP[n][id] && blank(n, r)) return; // bấm + rồi đóng, chưa ghi gì thì không lưu dòng trống
        const prev = SNAP[n][id] ? JSON.parse(SNAP[n][id]) : {};
        const cols = Object.assign({}, m.fixed || {}); const all = {};
        Object.entries(m.cols).forEach(([f, [h, t]]) => { const w = CV[t].w(r[f]); all[h] = w; if (JSON.stringify(prev[f]) !== JSON.stringify(r[f])) cols[h] = w; });
        if ((r.del || '') !== (prev.del || '')) { cols['Bước (web)'] = r.del ? 'Đã xoá' : all['Bước (web)']; }
        if (r.del) all['Bước (web)'] = 'Đã xoá';
        const o = JSON.parse(s); o._cols = all; cols['Dữ liệu web'] = JSON.stringify(o);
        pending[m.tab + '|' + id] = { tab: m.tab, id: String(id), cols, n, s };
      });
    });
  }
  async function flush() {
    timer = null; if (busy) { timer = setTimeout(flush, 1500); return; }
    const items = Object.values(pending); if (!items.length) return;
    pending = {}; busy = true; setStatus('Đang lưu…');
    try {
      const j = await api('save', { items: items.map(({ tab, id, cols }) => ({ tab, id, cols })) });
      items.forEach((it) => { SNAP[it.n][it.id] = it.s; });
      lastErr = ''; MKLIVE.pending = j.pending; MKLIVE.last = j.last; showSync('ok');
    } catch (e) {
      items.forEach((it) => { const k = it.tab + '|' + it.id; if (!pending[k]) pending[k] = it; });
      lastErr = e.message; setStatus('Chưa lưu được: ' + e.message + '. Em thử lại sau 20 giây.', 'err'); timer = setTimeout(flush, 20000);
    } finally { busy = false; }
  }
  function setStatus(t, k, html) { const el = document.getElementById('mkSync'); if (el) { if (html) el.innerHTML = t; else el.textContent = t; el.className = 'mksync ' + (k || ''); } }
  const hm = (t) => t ? new Date(t * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
  // Tình trạng gửi về Marketing OS chỉ xem ở trang Quản trị. Ở đây chỉ báo "Đã lưu" thoáng qua.
  function showSync(k) {
    if (k !== 'ok') return setStatus('');
    setStatus('Đã lưu', 'ok'); clearTimeout(showSync.t); showSync.t = setTimeout(() => setStatus(''), 2500);
  }
  document.addEventListener('click', async (e) => {
    if (!e.target || e.target.id !== 'mkSyncNow') return; e.preventDefault();
    setStatus('Đang gửi về Marketing OS, mất khoảng nửa phút…');
    try { const j = await api('sync', {}); MKLIVE.last = j.result; MKLIVE.pending = j.result.left; showSync('ok'); }
    catch (err) { setStatus('Chưa gửi được: ' + err.message, 'err'); }
  });
  addEventListener('beforeunload', (e) => { if (Object.keys(pending).length || busy) { e.preventDefault(); e.returnValue = ''; } });
  const MKLIVE = {
    data: null,
    async boot() {
      const j = await api('data'); CSRF = j.csrf || ''; INFO = { name: j.name, isChi: j.isChi };
      if (!j.data) throw new Error('Không đọc được Marketing OS');
      this.data = j.data; this.kho = j.kho || []; this.strat = j.strat || []; this.ai = !!j.data.ai; this.info = INFO; this.pending = j.pending || 0; this.last = j.last || null; setTimeout(() => showSync(), 0);
      if (!INFO.isChi) document.body.classList.add('notchi');
      this.cat = (j.data.products || []).map((p) => ({ id: p['Mã chuẩn'], name: p['Tên sản phẩm / dịch vụ'], grp: p['Nhóm'], price: String(p['Giá bán tham chiếu'] || '').replace(/[^\d]/g, '') }));
      if (!this.cat.length) this.cat = null;
    },
    db(SEED, K) { const DB = build(SEED, this.data, K || {}); snapAll(DB); return DB; },
    push(DB) { try { collect(DB); } catch (e) { console.error(e); } if (Object.keys(pending).length && !timer) timer = setTimeout(flush, 600); },
    async folder(id) {
      const A = window.MKAPP; const c = A.camp(id); if (!c) return;
      A.toast('Đang tạo thư mục trên Drive…');
      try { const j = await api('folder', { code: c.id, name: c.name }); c.drive = j.result.id; SNAP.camps[c.id] = strip(Object.assign({}, c, { _plan: A.DB.plans[c.id] || null })); A.rr(); A.toast('Đã tạo kho tư liệu: ' + j.result.name, 'ok'); }
      catch (e) { A.toast('Chưa tạo được thư mục: ' + e.message, 'err'); }
    },
    // Định hướng chung của chiến lược/dự án → hàng chờ Phòng Chiến lược → Strategy OS
    async dh(code, f) { const j = await api('dh', { code, f }); this.strat = j.strat || this.strat; return j; },
    async tasks(cd, rows, proj) { const j = await api('task', { cd, proj: proj || '', rows }); return j.codes || []; },
  };
  window.MKLIVE = MKLIVE;
  const ask = async (prompt, json) => { const j = await api('ai', { prompt, json: !!json }); return j.result || {}; };
  const sample = async (prompt) => ({ text: (await ask(prompt, false)).text || '' });
  sample.json = async (prompt) => { const r = await ask(prompt, true); if (!r.json) throw new Error('AI trả về không đúng dạng'); return r.json; };
  window.claude = { use: async (n) => (n === 'sample' ? sample : null) };
})();

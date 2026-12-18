/**
 * VCN Nội bộ · API
 * Apps Script đứng cạnh các OS trên Google Sheets, trả JSON cho noibo.vuoncuangoai.com.
 * Triển khai: Deploy → Web app → Execute as: Me · Who has access: Anyone.
 * Bảo vệ bằng khoá bí mật: Project Settings → Script properties → API_KEY.
 * Ghi: cập nhật task, nhập nhanh thu chi, góp ý, đề nghị chi, sự cố.
 *
 * Lần đầu: chạy hàm taoKhoa() một lần (nút Run), mở Execution log, chép khoá dán vào trang cài đặt noibo.
 */

/** Tạo khoá bí mật API_KEY (chạy tay 1 lần). Chạy lại sẽ đổi khoá: nhớ dán khoá mới vào noibo. */
function taoKhoa() {
  const key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('API_KEY', key);
  Logger.log('KHOÁ CỦA CHỊ (chép dán vào trang cài đặt noibo): ' + key);
}

const IDS = {
  SALES: '1DpPzYJsEtpEmTt31-FygK5CbzsD8qoVsQ6UlEqaZw7g',
  TASK: '1mg4gyCZ2GtAM0qPh2VRbarT777HjBY8k8R1nAKLaYuY',
  STRAT: '1g1CBB5bW-XRzz4LMAOZchw2-w5eqjiw5M7Y0EUawMmA',
  FIN: '1VHsNAKg87wtW_21ty-R6WDT-bZH8D1V3JhpTzQIFoL4',
  OPS: '1RWi0NuqUCgtLEJCVQdOGfjjaRw12zLpXwzfgW5-Erc8',
  FEEDBACK: '1a44HE863B88UlVAGDsHw93N6Iy7YIcSR6nvlJCA_4Vk', // VCN Nội bộ · Góp ý hệ thống
  PEOPLE: '19M3mFaq-9XAl7w0pP-NCs2-8eGt3DwMtXeCrxiyKX5g', // VCN People OS (tab Lịch nghỉ)
  MKT: '13LpPoNJDCXUig1JhU17ctvfCb4AMD5pr_xYN4IDLU1c', // Marketing OS (tab Mã ưu đãi)
  PRODUCT: '1Nj2j6bpiSQYIVGTrzz0tK2kfxNaOhk-ZTDDNSU7TXtg', // Product OS (01_Master)
};

const TASK_STATUS = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại', 'Đã hủy', 'Tạm cất'];
const TASK_TAB = 'Bảng việc'; // Task OS: việc giao theo bộ phận (tiêu đề hàng 1)
const REC_TAB = 'Định kỳ'; // Task OS: việc hằng ngày và định kỳ, cùng cột với Bảng việc
const TASK_COLS = ['Mã', 'Loại', 'Bộ phận', 'Công việc', 'Kết quả cần đạt', 'Người làm', 'Trạng thái', 'Chu kỳ', 'Hạn',
  'Báo cáo kết quả', 'Bằng chứng', 'Cập nhật lúc', 'Ghi chú', 'Người giao', 'Mã dự án', 'Cần chị duyệt', 'Loại khách', 'Mã khách'];

function doGet(e) {
  return handle_(e, () => {
    const what = (e.parameter.what || 'all').split(',');
    const out = { updated: new Date().toISOString() };
    const want = (k) => what.includes('all') || what.includes(k);
    if (what.includes('market')) out.market = market_();
    if (what.includes('mkt')) out.mkt = mkt_();
    if (want('pipeline')) { out.pipeline = pipeline_(); try { out.offers = offers_(); } catch (err) { out.offers = []; } }
    if (want('bookings')) out.bookings = bookings_();
    if (want('walkins')) out.walkins = walkins_();
    if (want('custlog')) { try { out.custlog = custlog_(); } catch (err) { out.custlog = []; } }
    if (want('support')) { try { out.support = support_(); } catch (err) { out.support = {}; } }
    if (want('areas')) out.areas = areas_();
    if (want('care')) out.care = care_();
    if (want('garden')) out.garden = garden_();
    if (want('tasks')) { out.tasks = tasks_(); out.depts = depts_(); try { out.leaves = leaves_(); } catch (err) { out.leaves = []; } }
    if (want('projects')) out.projects = projects_();
    if (want('quick')) out.quick = quick_();
    if (want('feedback')) out.feedback = feedback_();
    if (want('requests')) out.requests = requests_();
    if (want('incidents')) out.incidents = incidents_();
    if (want('strategy')) {
      out.strategy = strategy_(); try { out.ideas = ideas_(); } catch (err) { out.ideas = []; }
      try { out.dh = dinhHuong_(); } catch (err) { out.dh = null; }
      try { out.kho = kho_(); } catch (err) { out.kho = []; }
      try { out.projMoney = projMoney_(); } catch (err) { out.projMoney = []; }
      try { const pp = projPerms_(); out.projPerms = pp.rows; out.people = pp.people; } catch (err) { out.projPerms = []; out.people = []; }
    }
    if (want('fin')) { try { out.fin = fin_(); } catch (err) { out.fin = { err: String(err.message || err) }; } }
    return out;
  });
}

function doPost(e) {
  return handle_(e, () => {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action === 'updateTask') return updateTask_(body);
    if (body.action === 'addTask') return addTask_(body);
    if (body.action === 'editTask') return editTask_(body);
    if (body.action === 'quickEntry') return quickEntry_(body);
    if (body.action === 'feedback') return addFeedback_(body);
    if (body.action === 'leave') return addLeave_(body);
    if (body.action === 'area') return updateArea_(body);
    if (body.action === 'leaveDecide') return decideLeave_(body);
    if (body.action === 'request') return addRequest_(body);
    if (body.action === 'decide') return decideRequest_(body);
    if (body.action === 'paid') return markPaid_(body);
    if (body.action === 'incident') return addIncident_(body);
    if (body.action === 'incidentUpdate') return updateIncident_(body);
    if (body.action === 'taskDecide') return decideTask_(body);
    if (body.action === 'care') return updateCare_(body);
    if (body.action === 'lead') return addLead_(body);
    if (body.action === 'saleSet') return saleSet_(body);
    if (body.action === 'saleEdit') return saleEdit_(body);
    if (body.action === 'checkin') return checkin_(body);
    if (body.action === 'custLog') return custLog_(body);
    if (body.action === 'productAdd') return productAdd_(body);
    if (body.action === 'marketAssign') return marketAssign_(body);
    if (body.action === 'idea') return addIdea_(body);
    if (body.action === 'ideaUpdate') return updateIdea_(body);
    if (body.action === 'stratEdit') return stratEdit_(body);
    if (body.action === 'projEdit') return projEdit_(body);
    if (body.action === 'dhSave') return dhSave_(body);
    if (body.action === 'permSave') return permSave_(body);
    if (body.action === 'fbUpdate') return fbUpdate_(body);
    if (body.action === 'finPlan') return finPlan_(body);
    if (body.action === 'finTag') return finTag_(body);
    if (body.action === 'finAcc') return finAcc_(body);
    // Tạo chiến lược, dự án xong thì tạo luôn thư mục kho tư liệu trên Drive (ghi vào tab Kho tư liệu)
    if (body.action === 'stratAdd' || body.action === 'projAdd') {
      const r = body.action === 'stratAdd' ? stratAdd_(body) : projAdd_(body);
      try { r.kho = khoEnsure_({ code: r.code }); } catch (err) { r.khoErr = String(err.message || err); }
      return r;
    }
    if (body.action === 'khoEnsure') return khoEnsure_(body);
    if (body.action === 'spSync') return spSync_(body);
    if (body.action === 'spFolder') return spFolder_(body);
    if (body.action === 'mktSave') return mktSave_(body);
    if (body.action === 'mktFolder') return mktFolder_(body);
    if (body.action === 'mktAI') return mktAI_(body);
    throw new Error('Thao tác không hợp lệ');
  });
}

/* ---------- khung chung ---------- */

function handle_(e, fn) {
  let res;
  try {
    const key = PropertiesService.getScriptProperties().getProperty('API_KEY');
    if (!key || e.parameter.key !== key) throw new Error('Sai khoá');
    res = { ok: true, data: fn() };
  } catch (err) {
    res = { ok: false, error: String(err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

/** Đọc bảng: dòng tiêu đề headerRow, dữ liệu từ dòng kế tiếp. Trả mảng object theo tên cột, kèm _row. */
function table_(id, tab, headerRow, colFrom, colTo) {
  const sh = SpreadsheetApp.openById(id).getSheetByName(tab);
  const last = sh.getLastRow();
  if (last <= headerRow) return [];
  const c1 = colFrom || 1;
  const width = (colTo || sh.getLastColumn()) - c1 + 1;
  const vals = sh.getRange(headerRow, c1, last - headerRow + 1, width).getDisplayValues();
  const head = vals.shift().map((h) => String(h).trim());
  return vals
    .map((r, i) => {
      const o = { _row: headerRow + 1 + i };
      head.forEach((h, j) => { if (h) o[h] = r[j]; });
      return o;
    })
    .filter((o) => head.some((h, j) => h && String(o[h]).trim() !== ''));
}

function pick_(o, keys) {
  const r = {};
  keys.forEach((k) => (r[k] = o[k] !== undefined ? o[k] : ''));
  r._row = o._row;
  return r;
}

const isTest_ = (o) => /\[TEST\]/i.test(o['Ghi chú'] || '');

/* ---------- đọc ---------- */

function pipeline_() {
  const rows = table_(IDS.SALES, 'Sales Pipeline', 5).filter((o) => o['Opportunity ID'] || o['Khách hàng']);
  const need = rows.some((o) => !String(o['SĐT liên hệ'] || '').trim());
  const book = need ? phoneBook_() : null;
  return rows.map((o) => {
    const r = pick_(o, ['Opportunity ID', 'Customer ID', 'Khách hàng', 'Phân khúc', 'Tỉnh / thành', 'Nhu cầu / chương trình',
      'Số khách dự kiến', 'Giá trị dự kiến', 'Giai đoạn', 'Phụ trách', 'Hành động tiếp', 'Ngày hành động',
      'Ngày dự kiến chốt', 'Nguồn', 'Ghi chú', 'SĐT liên hệ', 'Người liên hệ']);
    if (!String(r['SĐT liên hệ']).trim() && book) {
      r['SĐT liên hệ'] = book.id[r['Customer ID']] || book.name[nameKey_(r['Khách hàng'])] || '';
    }
    return r;
  });
}

/** Danh bạ SĐT trường: Customer Success (SĐT ưu tiên) trước, rồi _CRM_Backend (SĐT theo nguồn). Tra theo mã, không có thì theo tên. */
function phoneBook_() {
  const id = {}, name = {};
  const first = (v) => String(v || '').split('|')[0].trim();
  const ok = (v) => first(v).replace(/\D/g, '').length >= 9;
  const add = (k, n, v) => {
    if (!ok(v)) return;
    if (k && !id[k]) id[k] = first(v);
    const nk = nameKey_(n);
    if (nk) name[nk] = (name[nk] === undefined || name[nk] === first(v)) ? first(v) : '';  // trùng tên khác số thì bỏ, tránh gọi nhầm
  };
  const ss = SpreadsheetApp.openById(IDS.SALES);
  const cs = ss.getSheetByName('Customer Success');
  if (cs && cs.getLastRow() > 5) cs.getRange(6, 1, cs.getLastRow() - 5, 5).getDisplayValues().forEach((r) => add(r[0], r[1], r[4]));
  const be = ss.getSheetByName('_CRM_Backend');
  if (be && be.getLastRow() > 1) be.getRange(2, 1, be.getLastRow() - 1, 10).getDisplayValues().forEach((r) => add(r[0], r[1], r[9]));
  return { id, name };
}

const nameKey_ = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
  .replace(/[^a-z0-9]/g, '');

function bookings_() {
  return table_(IDS.SALES, 'Booking Calendar', 5)
    .filter((o) => o['Booking ID'] && !isTest_(o))
    .map((o) => pick_(o, ['Booking ID', 'Khách / đoàn', 'Ngày trải nghiệm', 'Ca', 'Giờ đến', 'Giờ rời', 'Chương trình',
      'Trẻ em', 'Người lớn', 'Tổng khách', 'Tình trạng cọc', 'Giai đoạn', 'Phụ trách', 'Kênh booking',
      'Phần ăn', 'Yêu cầu riêng', 'Hoạt động', 'Ghi chú', 'Sức chứa', 'Còn lại', 'Link nguồn']));
}

/** Khách lẻ đặt vé qua web (Sales OS · Đặt vé Web): chỉ từ 30 ngày trước trở đi. */
function walkins_() {
  const from = new Date(); from.setDate(from.getDate() - 30);
  return table_(IDS.SALES, 'Đặt vé Web', 1)
    .filter((o) => o['Mã đặt chỗ'] && !/huỷ|hủy/i.test(o['Trạng thái'] || ''))
    .filter((o) => { const d = new Date(String(o['Ngày đến']).slice(0, 10)); return isNaN(d) || d >= from; })
    .map((o) => pick_(o, ['Mã đặt chỗ', 'Ngày đến', 'Thứ', 'Họ tên', 'SĐT', 'Người lớn', 'Bé 3-12', 'Bé dưới 3', 'Gói',
      'Món đặt trước', 'Tổng', 'Cọc', 'Đã trả', 'Còn lại', 'Thanh toán', 'Trạng thái', 'Check-in lúc', 'Nhân viên check-in', 'Ghi chú khách', 'Nguồn']));
}

/** Khu vực và sự cố từ Operation OS · Hạng mục & sự cố. */
function areas_() {
  const items = table_(IDS.OPS, 'Hạng mục & sự cố', 6, 1, 13)
    .filter((o) => o['Operation ID'] && o['Tên hạng mục'])
    .map((o) => Object.assign(pick_(o, ['Operation ID', 'Nhóm hạng mục', 'Tên hạng mục', 'Khu vực', 'Tình trạng', 'Vấn đề hiện tại',
      'Ưu tiên', 'Lần kiểm gần nhất', 'Ghi chú', 'Người phụ trách · từ People']), { _row: o._row }));
  const issues = table_(IDS.OPS, 'Hạng mục & sự cố', 6, 14, 18)
    .filter((o) => o['Issue ID'])
    .map((o) => ({ id: o['Issue ID'], op: o['Operation ID'], text: o['Vấn đề hoặc điểm cần xác minh'], pri: o['Ưu tiên'] || '' }));
  return { items, issues };
}

/**
 * Sửa một khu ở Operation OS · Hạng mục & sự cố (tiêu đề hàng 6): tình trạng, ưu tiên, vấn đề hiện tại, ghi chú, ngày kiểm.
 * b.issue = true: ghi thêm một dòng vào danh sách vấn đề (cột N:Q) với mã ISS mới.
 */
const AREA_STATUS = ['Ổn định', 'Cần theo dõi', 'Cần xử lý', 'Khẩn cấp', 'Ngừng sử dụng'];
const AREA_PRI = ['Thấp', 'Vừa', 'Cao', 'Khẩn cấp'];
function updateArea_(b) {
  if (b.status && !AREA_STATUS.includes(b.status)) throw new Error('Tình trạng không đúng');
  if (b.pri && !AREA_PRI.includes(b.pri)) throw new Error('Ưu tiên không đúng');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.OPS).getSheetByName('Hạng mục & sự cố');
    const idx = headerIndex_(sh, 6); // tên trùng (Operation ID, Ưu tiên) lấy cột đầu = phần hạng mục
    const row = rowByCode_(sh, idx, b.row, b.op, 'Operation ID', 7);
    if (!row) throw new Error('Không tìm thấy khu ' + b.op + ', tải lại trang');
    const today = stampOf_(b).slice(0, 10);
    const set = (k, v) => { if (idx[k] && v !== undefined && v !== null) sh.getRange(row, idx[k]).setValue(v); };
    set('Tình trạng', b.status || null);
    set('Ưu tiên', b.pri || null);
    set('Vấn đề hiện tại', b.problem !== undefined ? String(b.problem).slice(0, 500) : null);
    set('Ghi chú', b.note !== undefined ? String(b.note).slice(0, 500) : null);
    set('Lần kiểm gần nhất', "'" + today + ' · ' + (b.by || 'noibo'));
    let iss = '';
    if (b.issue && String(b.problem || '').trim()) {
      const ids = sh.getRange(7, 14, Math.max(1, sh.getLastRow() - 6), 1).getDisplayValues().map((r) => r[0]);
      let n = 0, free = 0;
      ids.forEach((v, i) => { const m = String(v).match(/^ISS-(\d+)$/); if (m) n = Math.max(n, +m[1]); else if (!v && !free) free = i + 7; });
      const r = free || sh.getLastRow() + 1;
      iss = 'ISS-' + String(n + 1).padStart(3, '0');
      sh.getRange(r, 14, 1, 4).setValues([[iss, b.op, String(b.problem).slice(0, 500) + ' (' + today + ' · ' + (b.by || '') + ')', b.pri || '']]);
    }
    return { op: b.op, issue: iss };
  } finally { lock.releaseLock(); }
}

function care_() {
  return table_(IDS.SALES, 'Customer Success', 5)
    .filter((o) => o['Customer ID'] && o['Trạng thái follow-up'] !== 'Đã xong')
    .map((o) => pick_(o, ['Customer ID', 'Tên đơn vị', 'Loại khách', 'SĐT ưu tiên', 'Số lần đặt thật',
      'Ngày đến gần nhất', 'Số khách gần nhất', 'Phụ trách', 'Trạng thái follow-up', 'Ngày follow tiếp',
      'Hành động tiếp', 'Lưu ý']));
}

function garden_() {
  const days = table_(IDS.SALES, 'Vận hành Vườn', 5, 1, 8)
    .filter((o) => o['Ngày'])
    .map((o) => pick_(o, ['Ngày', 'Thứ', 'Mở cửa', 'Khách tối đa', 'Đã đặt', 'Còn nhận', 'Trái cây hôm đó', 'Ghi chú']));
  const trees = table_(IDS.SALES, 'Vận hành Vườn', 5, 10, 15)
    .filter((o) => o['Cây'])
    .map((o) => pick_(o, ['Cây', 'Số gốc', 'Tình trạng', 'Cho hái?', 'Mùa', 'Ghi chú']));
  return { days, trees };
}

function tasks_() {
  try { archiveDone_(); } catch (err) { /* không chặn việc đọc */ }
  const read = (tab) => { try { return table_(IDS.TASK, tab, 1); } catch (err) { return []; } };
  return read(REC_TAB).concat(read(TASK_TAB))
    .filter((o) => o['Mã'] && o['Công việc'] && o['Trạng thái'] !== 'Tạm cất' && o['Trạng thái'] !== 'Đã hủy')
    .map((o) => Object.assign(pick_(o, TASK_COLS), { _row: o._row }));
}

/**
 * Bảng việc chỉ giữ việc chưa xong và việc hoàn thành trong 3 ngày gần nhất.
 * Việc hoàn thành cũ hơn và việc đã hủy chuyển sang tab Lưu trữ (chép đủ cột theo tên tiêu đề rồi mới xoá dòng ở Bảng việc).
 */
const DONE_KEEP_DAYS = 3;
function archiveDone_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return 0;
  try {
    const ss = SpreadsheetApp.openById(IDS.TASK);
    const sh = ss.getSheetByName(TASK_TAB), ar = ss.getSheetByName('Lưu trữ');
    if (!sh || !ar || sh.getLastRow() < 2) return 0;
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
    const disp = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getDisplayValues();
    const col = (k) => head.indexOf(k);
    const cutoff = new Date(); cutoff.setHours(0, 0, 0, 0); cutoff.setDate(cutoff.getDate() - DONE_KEEP_DAYS);
    const day = (v) => { const m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
    const move = [];
    disp.forEach((r, i) => {
      if (!r[col('Mã')]) return;
      const st = r[col('Trạng thái')];
      if (st === 'Đã hủy') return move.push(i);
      if (st !== 'Hoàn thành') return;
      const d = day(r[col('Cập nhật lúc')]) || day(r[col('Hạn')]);
      if (!d || d < cutoff) move.push(i);
    });
    if (!move.length) return 0;
    // Lưu trữ thiếu cột nào thì thêm tiêu đề cột đó ở cuối
    let ah = ar.getRange(1, 1, 1, Math.max(1, ar.getLastColumn())).getDisplayValues()[0].map((h) => String(h).trim());
    head.forEach((h) => { if (h && ah.indexOf(h) < 0) { if (ar.getMaxColumns() <= ah.length) ar.insertColumnAfter(ar.getMaxColumns()); ar.getRange(1, ah.length + 1).setValue(h); ah.push(h); } });
    const out = move.map((i) => ah.map((h) => { const j = head.indexOf(h); if (j < 0) return ''; const v = rows[i][j]; return h === 'Hạn' && disp[i][j] ? "'" + disp[i][j] : v; }));
    ar.getRange(ar.getLastRow() + 1, 1, out.length, ah.length).setValues(out);
    move.slice().reverse().forEach((i) => sh.deleteRow(i + 2));
    return move.length;
  } finally { lock.releaseLock(); }
}

/* ---------- Lịch nghỉ (People OS · tab Lịch nghỉ): đăng ký trước ít nhất 7 ngày, chị duyệt ---------- */

const LEAVE_TAB = 'Lịch nghỉ';
const LEAVE_COLS = ['Mã', 'Người nghỉ', 'Từ ngày', 'Đến ngày', 'Số ngày', 'Buổi', 'Lý do', 'Trạng thái', 'Gửi lúc', 'Người duyệt', 'Ghi chú duyệt'];
const LEAVE_NOTICE_DAYS = 7;
function leaveSheet_() {
  const ss = SpreadsheetApp.openById(IDS.PEOPLE);
  let sh = ss.getSheetByName(LEAVE_TAB);
  if (!sh) {
    sh = ss.insertSheet(LEAVE_TAB);
    sh.getRange(1, 1, 1, LEAVE_COLS.length).setValues([LEAVE_COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function leaves_() {
  leaveSheet_();
  return table_(IDS.PEOPLE, LEAVE_TAB, 1).filter((o) => o['Mã']).map((o) => Object.assign(pick_(o, LEAVE_COLS), { _row: o._row }));
}
function addLeave_(b) {
  const p = (v) => { const m = String(v || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
  const from = p(b.from), to = p(b.to) || from;
  if (!from) throw new Error('Chọn ngày bắt đầu nghỉ');
  if (to < from) throw new Error('Ngày kết thúc phải sau ngày bắt đầu');
  // Đơn lưu trên web trước: tính báo trước theo ngày người bấm gửi (b.at), không theo giờ gửi đợt
  const at = String(b.at || '').match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const min = at ? new Date(+at[3], +at[2] - 1, +at[1]) : new Date(); min.setHours(0, 0, 0, 0); min.setDate(min.getDate() + LEAVE_NOTICE_DAYS);
  if (from < min) throw new Error('Nghỉ phải báo trước ít nhất ' + LEAVE_NOTICE_DAYS + ' ngày (sớm nhất từ ' + Utilities.formatDate(min, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy') + '). Việc gấp thì nhắn trực tiếp chị.');
  if ((to - from) / 864e5 > 30) throw new Error('Mỗi lần đăng ký tối đa 31 ngày');
  const reason = String(b.reason || '').trim();
  if (reason.length < 3) throw new Error('Ghi lý do nghỉ giúp nha');
  const half = ['Cả ngày', 'Sáng', 'Chiều'].includes(b.half) ? b.half : 'Cả ngày';
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = leaveSheet_();
    const idx = headerIndex_(sh, 1);
    const now = new Date(), tz = 'Asia/Ho_Chi_Minh';
    let code = /^NGHI-\d{6}-\d{6}$/.test(String(b.code || '')) ? b.code : 'NGHI-' + Utilities.formatDate(now, tz, 'yyMMdd-HHmmss');
    if (sh.getLastRow() >= 2 && idx['Mã'] && sh.getRange(2, idx['Mã'], sh.getLastRow() - 1, 1).getDisplayValues().some((v) => v[0] === code)) {
      if (b.code) return { code, dup: true }; // đợt trước đã ghi rồi (mạng rớt lúc nhận kết quả)
      code = 'NGHI-' + Utilities.formatDate(now, tz, 'yyMMdd-HHmmss');
    }
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    const fmt = (d) => "'" + Utilities.formatDate(d, tz, 'dd/MM/yyyy');
    const n = Math.round((to - from) / 864e5) + 1;
    set('Mã', code); set('Người nghỉ', b.by || ''); set('Từ ngày', fmt(from)); set('Đến ngày', fmt(to));
    set('Số ngày', half === 'Cả ngày' ? n : n / 2); set('Buổi', half); set('Lý do', reason.slice(0, 500));
    set('Trạng thái', 'Chờ duyệt'); set('Gửi lúc', stampOf_(b));
    sh.appendRow(row);
    return { code };
  } finally { lock.releaseLock(); }
}
function decideLeave_(b) {
  if (!['Đã duyệt', 'Không duyệt', 'Đã hủy'].includes(b.status)) throw new Error('Trạng thái không đúng');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = leaveSheet_();
    const idx = headerIndex_(sh, 1);
    const row = rowByCode_(sh, idx, b.row, b.code);
    if (!row) throw new Error('Không tìm thấy đơn nghỉ, tải lại trang');
    sh.getRange(row, idx['Trạng thái']).setValue(b.status);
    sh.getRange(row, idx['Người duyệt']).setValue((b.by || '') + ' · ' + stampOf_(b));
    if (b.note) sh.getRange(row, idx['Ghi chú duyệt']).setValue(String(b.note).slice(0, 300));
    return { code: b.code };
  } finally { lock.releaseLock(); }
}

/* ---------- thêm, sửa việc giao (chỉ người có quyền giao việc; máy chủ web đã kiểm quyền) ---------- */

const TASK_EDIT_FIELDS = ['Bộ phận', 'Công việc', 'Kết quả cần đạt', 'Người làm', 'Hạn', 'Ghi chú', 'Mã dự án', 'Loại khách', 'Mã khách'];
const TASK_CUST_KINDS = ['Đoàn trường', 'Đoàn khách', 'Khách lẻ'];
function taskFields_(f) {
  const o = {};
  TASK_EDIT_FIELDS.forEach((k) => { if (f && f[k] !== undefined && f[k] !== null) o[k] = String(f[k]).trim().slice(0, k === 'Ghi chú' || k === 'Kết quả cần đạt' ? 1000 : 300); });
  if (o['Hạn'] && !/^\d{2}\/\d{2}\/\d{4}$/.test(o['Hạn'])) throw new Error('Hạn ghi theo kiểu 25/12/2026');
  if (o['Mã dự án'] && !/^\d{4}-[CS]\d{2,3}$/.test(o['Mã dự án'])) throw new Error('Mã dự án không đúng');
  if (o['Loại khách'] && TASK_CUST_KINDS.indexOf(o['Loại khách']) < 0) throw new Error('Loại khách chỉ là Đoàn trường, Đoàn khách hoặc Khách lẻ');
  return o;
}

function addTask_(b) {
  const f = taskFields_(b.fields);
  if (!f['Công việc'] || f['Công việc'].length < 4) throw new Error('Ghi tên việc rõ ràng giúp nha');
  if (!f['Bộ phận']) throw new Error('Chọn bộ phận');
  if (!f['Người làm']) throw new Error('Chọn người làm');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(IDS.TASK);
    let n = 0;
    [TASK_TAB, REC_TAB, 'Lưu trữ'].forEach((tab) => {
      const sh = ss.getSheetByName(tab);
      if (!sh || sh.getLastRow() < 2) return;
      sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().forEach((v) => {
        const m = String(v[0]).match(/^TASK-(\d+)$/); if (m) n = Math.max(n, Number(m[1]));
      });
    });
    // Web cấp sẵn mã (lưu trên web trước); mã đó đã có người dùng thì cấp số mới, web tự đổi theo
    const want = String(b.code || '').match(/^TASK-(\d+)$/);
    // Đợt trước đã ghi rồi (mạng rớt lúc nhận kết quả): cùng mã, cùng tên việc thì không ghi lần nữa
    if (want) {
      const tsh = ss.getSheetByName(TASK_TAB), ti = headerIndex_(tsh, 1), tr = rowByCode_(tsh, ti, 0, b.code);
      if (tr && ti['Công việc'] && tsh.getRange(tr, ti['Công việc']).getDisplayValue() === f['Công việc']) return { code: b.code, dup: true };
    }
    const code = want && Number(want[1]) > n ? b.code : 'TASK-' + String(n + 1).padStart(4, '0');
    const sh = ss.getSheetByName(TASK_TAB);
    const idx = headerIndex_(sh, 1);
    if (!idx['Người giao']) throw new Error('Tab Bảng việc thiếu cột Người giao');
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    const stamp = stampOf_(b);
    set('Mã', code); set('Loại', 'Việc giao'); set('Trạng thái', 'Chưa làm');
    Object.keys(f).forEach((k) => set(k, k === 'Hạn' && f[k] ? "'" + f[k] : f[k]));
    set('Người giao', b.by || ''); set('Cập nhật lúc', stamp + ' · ' + (b.by || 'noibo') + ' giao việc');
    // Việc mới chèn lên đầu bảng (dòng 2) cho dễ thấy
    sh.insertRowBefore(2);
    sh.getRange(2, 1, 1, row.length).setValues([row]);
    return { code };
  } finally { lock.releaseLock(); }
}

function editTask_(b) {
  const f = taskFields_(b.fields);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.TASK).getSheetByName(TASK_TAB);
    const idx = headerIndex_(sh, 1);
    const row = rowByCode_(sh, idx, b.row, b.code);
    if (!row) throw new Error('Không tìm thấy việc ' + b.code + '. Tải lại trang rồi thử lại.');
    const owner = idx['Người giao'] ? sh.getRange(row, idx['Người giao']).getDisplayValue() : '';
    if (!b.all && owner !== b.by) throw new Error('Việc này do ' + (owner || 'chị') + ' giao, bạn không sửa được');
    Object.keys(f).forEach((k) => { if (idx[k]) sh.getRange(row, idx[k]).setValue(k === 'Hạn' && f[k] ? "'" + f[k] : f[k]); });
    if (b.cancel) sh.getRange(row, idx['Trạng thái']).setValue('Đã hủy');
    const stamp = stampOf_(b);
    sh.getRange(row, idx['Cập nhật lúc']).setValue(stamp + ' · ' + (b.by || 'noibo') + (b.cancel ? ' hủy việc' : ' sửa việc'));
    return { code: b.code };
  } finally { lock.releaseLock(); }
}

/** Tab Bộ phận: mỗi bộ phận trỏ ra nhân sự đảm nhận (cột Nhân sự, tên cách nhau dấu phẩy). */
const DEPT_TAB = 'Bộ phận';
function depts_() {
  try {
    return table_(IDS.TASK, DEPT_TAB, 1)
      .filter((o) => o['Bộ phận'])
      .map((o) => pick_(o, ['Bộ phận', 'Nhân sự', 'Lo việc gì']));
  } catch (err) { return []; }
}

/** Định hướng Marketing dùng chung (Phòng Chiến lược và Phòng Marketing cùng đọc, cùng sửa): 5 cột ở cuối tab, tiêu đề hàng 6. */
const DH_MK = { aud: 'Đối tượng', insight: 'Insight', msg: 'Thông điệp', kw: 'Từ khoá', cta: 'CTA' };
function dhMkRead_(tab) {
  const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName(tab);
  const out = {}; if (!sh || sh.getLastRow() <= 6) return out;
  const idx = headerIndex_(sh, 6); const n = sh.getLastRow() - 6;
  Object.keys(DH_MK).forEach((k) => {
    const c = idx[DH_MK[k]]; if (!c) return;
    sh.getRange(7, c, n, 1).getDisplayValues().forEach((r, i) => { if (r[0] !== '') (out[7 + i] = out[7 + i] || {})[k] = r[0]; });
  });
  return out;
}
function dhMkEnsure_(sh, idx) {
  Object.keys(DH_MK).forEach((k) => { const h = DH_MK[k]; if (!idx[h]) { const c = sh.getLastColumn() + 1; sh.getRange(6, c).setValue(h); idx[h] = c; } });
}

function projects_() {
  // Tên cột mới (12/2026) → tên cũ web đang dùng; đọc được cả hai kiểu
  const v = (o, ...ks) => { for (const k of ks) if (o[k] !== undefined && o[k] !== '') return o[k]; return ''; };
  let dm = {}; try { dm = dhMkRead_('Dự án chiến lược'); } catch (err) { dm = {}; }
  return table_(IDS.STRAT, 'Dự án chiến lược', 6)
    .filter((o) => v(o, 'Mã dự án', 'Project ID') && v(o, 'Tên dự án', 'Tên dự án chiến lược'))
    .map((o) => ({
      'Năm kế hoạch': v(o, 'Năm', 'Năm kế hoạch'), 'Project ID': v(o, 'Mã dự án', 'Project ID'), 'Mã chiến lược': v(o, 'Mã chiến lược'),
      'Tên dự án chiến lược': v(o, 'Tên dự án', 'Tên dự án chiến lược'), 'Mục đích và đầu ra': v(o, 'Mục tiêu và đầu ra', 'Mục đích và đầu ra'),
      'KPI': v(o, 'KPI · Đo bằng gì?', 'KPI'), 'Mức mục tiêu': v(o, 'KPI • Mức cần đạt', 'Mức mục tiêu'), 'Kết quả thực tế': v(o, 'Thực tế', 'Kết quả thực tế'),
      'Bắt đầu dự kiến': v(o, 'Bắt đầu dự kiến'), 'Kết thúc dự kiến': v(o, 'Kết thúc dự kiến'), 'Trạng thái kế hoạch': v(o, 'Trạng thái', 'Trạng thái kế hoạch'),
      'Bộ phận đã phân công': v(o, 'Bộ phận đã phân công'), 'Ngân sách': v(o, 'Ngân sách được duyệt (VND)'), 'Duyệt': v(o, 'Duyệt'),
      'Người chủ trì': v(o, 'Người chủ trì'), _row: o._row,
      'Đối tượng': (dm[o._row] || {}).aud || '', 'Insight': (dm[o._row] || {}).insight || '', 'Thông điệp': (dm[o._row] || {}).msg || '',
      'Từ khoá': (dm[o._row] || {}).kw || '', 'CTA': (dm[o._row] || {}).cta || '',
    }));
}

/** Chỉ trả 60 dòng nhập nhanh gần nhất (máy chủ web lọc theo người xem). */
function quick_() {
  return table_(IDS.FIN, 'Nhập nhanh', 4)
    .filter((o) => o['Mã nhập'])
    .slice(-60)
    .map((o) => pick_(o, ['Mã nhập', 'Thời điểm nhập', 'Ngày giao dịch', 'Thu / Chi', 'Số tiền', 'Nội dung',
      'Mã dự án', 'Hình thức / tài khoản', 'Người nhập', 'Trạng thái']));
}

/* ---------- ghi ---------- */

/**
 * Hàng chờ của noibo gửi về theo đợt (30 phút), nên số dòng web nhớ có thể đã lệch (việc mới chèn dòng 2, việc cũ chuyển Lưu trữ).
 * Đúng dòng mà khớp mã thì dùng; lệch thì tìm theo mã trong cột keyCol. Không thấy trả 0.
 */
function rowByCode_(sh, idx, row, code, keyCol, firstRow) {
  const col = idx[keyCol || 'Mã'];
  const first = firstRow || 2;
  if (!col || !code) return 0;
  row = Number(row);
  if (row >= first && row <= sh.getLastRow() && sh.getRange(row, col).getDisplayValue() === code) return row;
  if (sh.getLastRow() < first) return 0;
  const vals = sh.getRange(first, col, sh.getLastRow() - first + 1, 1).getDisplayValues();
  for (let i = 0; i < vals.length; i++) if (vals[i][0] === code) return first + i;
  return 0;
}

/**
 * Mã do web cấp sẵn (lưu trên web trước). Đúng dạng re và chưa có trong cột thì dùng; đã có thì là đợt trước đã ghi rồi
 * (mạng rớt lúc nhận kết quả), trả dup để không ghi 2 lần. Không có mã web thì dùng mã Apps Script tự cấp (fallback).
 */
function webCode_(sh, col, firstRow, b, re, fallback) {
  const want = String(b.code || '');
  if (!re.test(want)) return { code: fallback };
  const last = sh.getLastRow();
  const dup = last >= firstRow && col && sh.getRange(firstRow, col, last - firstRow + 1, 1).getDisplayValues().some((v) => v[0] === want);
  return { code: want, dup };
}

/** Giờ ghi vào cột Cập nhật lúc: giờ người bấm lưu trên web (b.at, "dd/MM/yyyy HH:mm") nếu có, không thì giờ hiện tại. */
function stampOf_(b) {
  return /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(String(b && b.at || '')) ? b.at : Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
}

function headerIndex_(sh, headerRow) {
  const head = sh.getRange(headerRow, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
  const idx = {};
  head.forEach((h, i) => { if (h && idx[h] === undefined) idx[h] = i + 1; });
  return idx;
}

/**
 * Cập nhật một dòng của tab Bảng việc.
 * Việc giao: đổi trạng thái + báo cáo. Việc hằng ngày/định kỳ: b.status = 'Xong lượt này' → ghi giờ xong và báo cáo, giữ trạng thái.
 * b.depts: danh sách bộ phận người này được cập nhật (rỗng = được hết); b.by: tên người làm.
 */
function updateTask_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Việc giao nằm ở tab Bảng việc, việc hằng ngày/định kỳ ở tab Định kỳ: chọn tab có đúng mã ở dòng đó
    const ss = SpreadsheetApp.openById(IDS.TASK);
    let row = 0, sh = null, idx = null, code = '';
    [TASK_TAB, REC_TAB].some((tab) => {
      const s = ss.getSheetByName(tab);
      if (!s) return false;
      const ix = headerIndex_(s, 1);
      const r = rowByCode_(s, ix, b.row, b.code);
      if (!r) return false;
      sh = s; idx = ix; code = b.code; row = r; return true;
    });
    if (!sh) throw new Error('Không tìm thấy việc ' + b.code + '. Tải lại trang rồi thử lại.');
    const get = (k) => sh.getRange(row, idx[k]).getDisplayValue();
    const loai = get('Loại');
    const depts = b.depts || [];
    if (depts.length) {
      const who = get('Người làm').toLowerCase();
      const last = String(b.by || '').trim().split(/\s+/).pop().toLowerCase();
      // Được sửa khi: bộ phận thuộc vai trò, hoặc tên mình có trong Người làm, hoặc tên mình có ở tab Bộ phận của bộ phận đó
      const dept = get('Bộ phận');
      const named = last && depts_().some((d) => d['Bộ phận'] === dept &&
        String(d['Nhân sự']).toLowerCase().indexOf(last) >= 0);
      if (depts.indexOf(dept) < 0 && !(last && who.indexOf(last) >= 0) && !named) throw new Error('Việc này thuộc bộ phận khác');
    }
    const stamp = stampOf_(b);
    const report = b.report !== undefined && b.report !== null ? String(b.report).trim().slice(0, 1000) : '';
    const repCell = sh.getRange(row, idx['Báo cáo kết quả']);
    if (loai !== 'Việc giao') {
      if (b.status !== 'Xong lượt này') throw new Error('Việc lặp lại chỉ bấm được "Xong lượt này"');
      const line = stamp + ' · ' + (b.by || 'noibo') + (report ? ': ' + report : ': xong');
      repCell.setValue([line].concat(repCell.getDisplayValue().split('\n').filter(String)).slice(0, 15).join('\n'));
    } else {
      if (!TASK_STATUS.includes(b.status)) throw new Error('Trạng thái không hợp lệ');
      sh.getRange(row, idx['Trạng thái']).setValue(b.status);
      if (b.report !== undefined && b.report !== null) repCell.setValue(report);
      // Tổ hợp việc: tick danh sách ở cột Ghi chú (dòng "☐ việc" / "☑ việc"), giữ nguyên chữ, chỉ đổi dấu tick
      if (Array.isArray(b.checks) && idx['Ghi chú']) {
        const nc = sh.getRange(row, idx['Ghi chú']);
        let i = 0;
        nc.setValue(nc.getDisplayValue().split('\n').map((l) => {
          const m = l.match(/^\s*([☐☑])\s*(.*)$/); if (!m) return l;
          const done = i < b.checks.length ? !!b.checks[i] : m[1] === '☑'; i++;
          return (done ? '☑ ' : '☐ ') + m[2];
        }).join('\n'));
      }
    }
    // Ảnh, file báo cáo việc: Drive "Nhân sự · Lưu trữ hình ảnh", mỗi người một thư mục con
    const links = saveFiles_(b.files, code, 'Nhân sự · Lưu trữ hình ảnh', 'PHOTO_FOLDER_ID', b.by);
    if (links.length) {
      const cell = sh.getRange(row, idx['Bằng chứng']);
      cell.setValue([cell.getDisplayValue()].concat(links).filter(String).join('\n'));
    }
    sh.getRange(row, idx['Cập nhật lúc']).setValue(stamp + ' · ' + (b.by || 'noibo'));
    return { code, status: b.status, files: links };
  } finally {
    lock.releaseLock();
  }
}

/** Lưu file đính kèm vào thư mục Drive (mặc định "VCN Nội bộ · Bằng chứng task"). sub: tên thư mục con (ví dụ tên nhân sự). Trả danh sách link. */
function saveFiles_(files, code, folderName, propKey, sub) {
  if (!Array.isArray(files) || !files.length) return [];
  const props = PropertiesService.getScriptProperties();
  propKey = propKey || 'UPLOAD_FOLDER_ID';
  let folderId = props.getProperty(propKey);
  let folder;
  try { folder = folderId && DriveApp.getFolderById(folderId); } catch (e) { folder = null; }
  if (!folder) {
    folder = DriveApp.createFolder(folderName || 'VCN Nội bộ · Bằng chứng task');
    props.setProperty(propKey, folder.getId());
  }
  if (propKey === 'PHOTO_FOLDER_ID') { try { photoHome_(folder); } catch (e) { /* không chuyển được thì vẫn lưu ảnh */ } }
  if (sub) {
    const nm = String(sub).trim().slice(0, 60) || 'Khác';
    const it = folder.getFoldersByName(nm);
    folder = it.hasNext() ? it.next() : folder.createFolder(nm);
  }
  const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmm');
  return files.slice(0, 10).map((f) => {
    const bytes = Utilities.base64Decode(String(f.data || ''));
    if (bytes.length > 10 * 1024 * 1024) throw new Error('File quá 10MB: ' + f.name);
    const name = code + ' · ' + stamp + ' · ' + String(f.name || 'file').slice(0, 80);
    const file = folder.createFile(Utilities.newBlob(bytes, f.mime || 'application/octet-stream', name));
    return file.getUrl();
  });
}

function quickEntry_(b) {
  if (!['Thu', 'Chi'].includes(b.type)) throw new Error('Chọn Thu hoặc Chi');
  const amount = Number(String(b.amount).replace(/[^\d]/g, ''));
  if (!amount) throw new Error('Thiếu số tiền');
  if (!b.content) throw new Error('Thiếu nội dung');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName('Nhập nhanh');
    const idx = headerIndex_(sh, 4);
    const now = new Date();
    const w = webCode_(sh, idx['Mã nhập'], 5, b, /^NN-\d{6}-\d{6}$/, 'NN-' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmmss'));
    if (w.dup) return { code: w.code, dup: true };
    const code = w.code;
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã nhập', code);
    set('Thời điểm nhập', stampOf_(b));
    set('Ngày giao dịch', b.date || stampOf_(b).slice(0, 10));
    set('Thu / Chi', b.type);
    set('Số tiền', amount);
    set('Nội dung', String(b.content).slice(0, 500));
    set('Mã dự án', b.project || '');
    set('Danh mục', String(b.cat || '').slice(0, 60));
    set('Hình thức / tài khoản', b.method || '');
    set('Người nhập', b.by || '');
    set('Câu gốc', 'noibo.vuoncuangoai.com');
    set('Trạng thái', 'Chờ đối soát');
    sh.appendRow(row);
    return { code };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- góp ý hệ thống (file VCN Nội bộ · Góp ý hệ thống) ---------- */

function feedback_() {
  return table_(IDS.FEEDBACK, 'Góp ý', 1)
    .filter((o) => o['Mã góp ý'])
    .slice(-80)
    .map((o) => pick_(o, ['Mã góp ý', 'Thời điểm', 'Người gửi', 'Vai trò', 'Hệ thống', 'Loại', 'Nội dung', 'Mức độ', 'File đính kèm',
      'Trạng thái', 'Phản hồi / cách xử lý', 'Ngày xử lý', 'Thưởng', 'Người xử lý']));
}

/* Chị xử lý góp ý: đổi trạng thái, ghi phản hồi, chấm thưởng (nghìn đồng). Chỉ ghi các ô này, không đụng nội dung người gửi. */
const FB_STATUS = ['Mới', 'Đã xem', 'Đang xử lý', 'Đã nghiệm thu', 'Không áp dụng'];
const FB_REWARD = [0, 10, 20, 50, 100, 150, 200];

function fbUpdate_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FEEDBACK).getSheetByName('Góp ý');
    const idx = headerIndex_(sh, 1);
    ['Thưởng', 'Người xử lý'].forEach((h) => {
      if (!idx[h]) { const c = sh.getLastColumn() + 1; sh.getRange(1, c).setValue(h); idx[h] = c; }
    });
    const row = rowByCode_(sh, idx, b.row, b.code, 'Mã góp ý', 2);
    if (!row) throw new Error('Không tìm thấy góp ý ' + b.code + '. Tải lại trang rồi thử lại.');
    if (FB_STATUS.indexOf(b.status) < 0) throw new Error('Trạng thái không hợp lệ');
    sh.getRange(row, idx['Trạng thái']).setValue(b.status);
    if (b.reply !== undefined && idx['Phản hồi / cách xử lý']) sh.getRange(row, idx['Phản hồi / cách xử lý']).setValue(String(b.reply).trim().slice(0, 2000));
    if (b.reward !== undefined && b.reward !== null && b.reward !== '') {
      const r = Number(b.reward);
      if (FB_REWARD.indexOf(r) < 0) throw new Error('Mức thưởng không hợp lệ');
      sh.getRange(row, idx['Thưởng']).setValue(r);
    }
    const now = stampOf_(b).slice(0, 10);
    if (idx['Ngày xử lý']) sh.getRange(row, idx['Ngày xử lý']).setValue("'" + now);
    sh.getRange(row, idx['Người xử lý']).setValue(String(b.by || '').slice(0, 60));
    return { code: b.code };
  } finally { lock.releaseLock(); }
}

function addFeedback_(b) {
  if (!b.content || String(b.content).trim().length < 3) throw new Error('Viết nội dung góp ý giúp nha');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FEEDBACK).getSheetByName('Góp ý');
    const idx = headerIndex_(sh, 1);
    const now = new Date();
    const w = webCode_(sh, idx['Mã góp ý'], 2, b, /^GY-\d{6}-\d{6}$/, 'GY-' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmmss'));
    if (w.dup) return { code: w.code, dup: true };
    const code = w.code;
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã góp ý', code);
    set('Thời điểm', stampOf_(b));
    set('Người gửi', b.by || '');
    set('Vai trò', b.role || '');
    set('Hệ thống', String(b.system || 'Khác').slice(0, 80));
    set('Loại', String(b.kind || 'Đề xuất').slice(0, 40));
    set('Nội dung', String(b.content).slice(0, 3000));
    set('Mức độ', String(b.level || 'Bình thường').slice(0, 20));
    set('Trạng thái', 'Mới');
    const links = saveFiles_(b.files, code, 'VCN Nội bộ · File góp ý', 'FB_FOLDER_ID');
    if (links.length) {
      if (!idx['File đính kèm']) { sh.getRange(1, sh.getLastColumn() + 1).setValue('File đính kèm'); idx['File đính kèm'] = sh.getLastColumn(); row.push(''); }
      set('File đính kèm', links.join('\n'));
    }
    sh.appendRow(row);
    return { code, files: links };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- đề nghị chi, tạm ứng, đề nghị sửa (Financial OS · YeuCauChi) ----------
 * Web chỉ thêm dòng mới và ghi 4 ô: Quyết định, Ngày quyết định, Thanh toán, Ngày thanh toán.
 * Không bao giờ sửa Số tiền hay Nội dung của phiếu đã có: muốn sửa thì tạo phiếu "Sửa phiếu" trỏ về Phiếu gốc.
 */
const REQ_TYPES = { 'Đề nghị chi': 'YC', 'Tạm ứng': 'TU', 'Sửa phiếu': 'SUA' };

function requests_() {
  return table_(IDS.FIN, 'YeuCauChi', 4)
    .filter((o) => o['Mã yêu cầu'])
    .slice(-120)
    .map((o) => pick_(o, ['Mã yêu cầu', 'Ngày yêu cầu', 'Người yêu cầu', 'Nội dung', 'Số tiền đề nghị', 'Hạn chi',
      'Mã booking / mua hàng', 'Chứng từ', 'Quyết định', 'Ngày quyết định', 'Mã dòng tiền đã chi', 'Kiểm tra', 'Mã dự án',
      'Loại phiếu', 'Thanh toán', 'Ngày thanh toán', 'Phiếu gốc']));
}

function addRequest_(b) {
  const prefix = REQ_TYPES[b.type];
  if (!prefix) throw new Error('Chọn loại phiếu');
  const amount = Number(String(b.amount || '').replace(/[^\d]/g, ''));
  if (!amount) throw new Error('Thiếu số tiền');
  if (!b.content || String(b.content).trim().length < 3) throw new Error('Thiếu nội dung');
  if (b.type === 'Sửa phiếu' && !b.original) throw new Error('Thiếu phiếu gốc cần sửa');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName('YeuCauChi');
    const idx = headerIndex_(sh, 4);
    const now = new Date();
    const tz = 'Asia/Ho_Chi_Minh';
    const w = webCode_(sh, idx['Mã yêu cầu'], 5, b, new RegExp('^' + prefix + '_\\d{8}_\\d{6}$'), prefix + '_' + Utilities.formatDate(now, tz, 'yyyyMMdd_HHmmss'));
    if (w.dup) return { code: w.code, dup: true };
    const code = w.code;
    const links = saveFiles_(b.files, code, 'VCN Nội bộ · Chứng từ đề nghị chi', 'REQ_FOLDER_ID');
    let content = String(b.content).slice(0, 1500);
    if (b.type === 'Sửa phiếu') content = 'Đề nghị sửa ' + b.original + ': ' + content;
    if (!idx['Loại phiếu'] && b.type !== 'Đề nghị chi') content = '[' + b.type + '] ' + content;
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã yêu cầu', code);
    set('Ngày yêu cầu', stampOf_(b).slice(0, 10));
    set('Người yêu cầu', b.by || '');
    set('Nội dung', content);
    set('Số tiền đề nghị', amount);
    set('Hạn chi', b.due || '');
    set('Mã booking / mua hàng', b.ref || '');
    set('Chứng từ', links.join('\n'));
    set('Quyết định', 'Chờ duyệt');
    set('Mã dự án', b.project || '');
    set('Loại phiếu', b.type);
    set('Phiếu gốc', b.original || '');
    sh.appendRow(row);
    const r = sh.getLastRow();
    if (idx['Kiểm tra']) {
      const a = 'A' + r, k = 'K' + r;
      sh.getRange(r, idx['Kiểm tra']).setFormula(
        '=IF(' + a + '="","",IF(' + k + '="","Đã báo trả · chờ TK chi",IF(COUNTIF(\'06_DongTien\'!A$5:A,' + k + ')=1,"Đã có giao dịch","Sai mã giao dịch")))');
    }
    return { code };
  } finally {
    lock.releaseLock();
  }
}

function findRequestRow_(sh, idx, code) {
  const col = sh.getRange(5, idx['Mã yêu cầu'], Math.max(sh.getLastRow() - 4, 1), 1).getDisplayValues();
  for (let i = col.length - 1; i >= 0; i--) if (col[i][0] === code) return i + 5;
  throw new Error('Không tìm thấy phiếu ' + code);
}

function decideRequest_(b) {
  if (!['Đồng ý', 'Từ chối'].includes(b.decision)) throw new Error('Quyết định không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName('YeuCauChi');
    const idx = headerIndex_(sh, 4);
    const r = findRequestRow_(sh, idx, b.code);
    const cur = sh.getRange(r, idx['Quyết định']).getDisplayValue();
    if (cur !== 'Chờ duyệt' && cur !== 'Nháp' && cur !== '') throw new Error('Phiếu đã có quyết định: ' + cur);
    sh.getRange(r, idx['Quyết định']).setValue(b.decision);
    sh.getRange(r, idx['Ngày quyết định']).setValue(stampOf_(b).slice(0, 10));
    return { code: b.code, decision: b.decision };
  } finally {
    lock.releaseLock();
  }
}

function markPaid_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName('YeuCauChi');
    const idx = headerIndex_(sh, 4);
    if (!idx['Thanh toán']) throw new Error('Tab YeuCauChi chưa có cột Thanh toán');
    const r = findRequestRow_(sh, idx, b.code);
    if (sh.getRange(r, idx['Quyết định']).getDisplayValue() !== 'Đồng ý') throw new Error('Phiếu chưa được đồng ý');
    if (sh.getRange(r, idx['Thanh toán']).getDisplayValue() === 'Đã thanh toán') throw new Error('Phiếu đã báo thanh toán rồi');
    const tz = 'Asia/Ho_Chi_Minh';
    sh.getRange(r, idx['Thanh toán']).setValue('Đã thanh toán');
    if (idx['Ngày thanh toán']) sh.getRange(r, idx['Ngày thanh toán']).setValue(stampOf_(b) + ' · ' + (b.by || '') + (b.method ? ' · ' + b.method : ''));
    return { code: b.code, paid: true };
  } finally {
    lock.releaseLock();
  }
}


/* ---------- sổ sự cố (file VCN Nội bộ · tab Sổ sự cố) ----------
 * Sale và Điều hành cùng ghi. Mỗi sự cố luôn vào Sổ sự cố; thêm 1 dòng sang OS đúng chỗ:
 *  - Khách phàn nàn → Customer & Sales OS · Khiếu nại & phản hồi
 *  - Cơ sở vật chất, Cây / khu vườn, An toàn → Operation OS · Hạng mục & sự cố (cột N-R, Issue ID mới)
 * Không ghi SĐT, tên hay ảnh của bé.
 */
const INC_KINDS = ['Khách phàn nàn', 'An toàn', 'Cơ sở vật chất', 'Cây / khu vườn', 'Món / bếp', 'Nhân sự / phối hợp', 'Booking / vé', 'Khác'];
const INC_STATUS = ['Mới', 'Đang xử lý', 'Đã xong', 'Theo dõi thêm'];
const COMPLAINT_GROUP = { 'Món / bếp': 'Món/nước', 'Booking / vé': 'Booking/QR', 'An toàn': 'An toàn', 'Cơ sở vật chất': 'Trải nghiệm' };

function incidentSheet_() {
  const ss = SpreadsheetApp.openById(IDS.FEEDBACK);
  let sh = ss.getSheetByName('Sổ sự cố');
  if (!sh) {
    sh = ss.insertSheet('Sổ sự cố', 0);
    sh.getRange(1, 1, 1, 16).setValues([['Mã sự cố', 'Thời điểm', 'Người ghi', 'Vai trò', 'Loại', 'Khu / hạng mục', 'Mã booking',
      'Chuyện gì xảy ra', 'Mức độ', 'Đã xử lý tại chỗ', 'Trạng thái', 'Người xử lý', 'Cách xử lý / kết quả', 'Cập nhật lúc', 'Đã ghi sang', 'Bằng chứng']]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function incidents_() {
  incidentSheet_();
  return table_(IDS.FEEDBACK, 'Sổ sự cố', 1)
    .filter((o) => o['Mã sự cố'])
    .slice(-150)
    .map((o) => pick_(o, ['Mã sự cố', 'Thời điểm', 'Người ghi', 'Vai trò', 'Loại', 'Khu / hạng mục', 'Mã booking', 'Chuyện gì xảy ra',
      'Mức độ', 'Đã xử lý tại chỗ', 'Trạng thái', 'Người xử lý', 'Cách xử lý / kết quả', 'Cập nhật lúc', 'Đã ghi sang', 'Bằng chứng']));
}

function addIncident_(b) {
  const kind = INC_KINDS.includes(b.kind) ? b.kind : 'Khác';
  const text = String(b.content || '').trim();
  if (text.length < 5) throw new Error('Ghi rõ chuyện gì xảy ra giúp nha');
  const level = ['Khẩn', 'Cao', 'Thường'].includes(b.level) ? b.level : 'Thường';
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const now = new Date();
    const tz = 'Asia/Ho_Chi_Minh';
    const incSh = incidentSheet_();
    const w = webCode_(incSh, headerIndex_(incSh, 1)['Mã sự cố'], 2, b, /^SC-\d{6}-\d{6}$/, 'SC-' + Utilities.formatDate(now, tz, 'yyMMdd-HHmmss'));
    if (w.dup) return { code: w.code, sent: [], dup: true };
    const code = w.code;
    const when = stampOf_(b);
    const links = saveFiles_(b.files, code, 'VCN Nội bộ · Ảnh sự cố', 'INC_FOLDER_ID');
    const sent = [];
    const short = text.length > 300 ? text.slice(0, 297) + '…' : text;

    if (kind === 'Khách phàn nàn') {
      const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('Khiếu nại & phản hồi');
      const r = lastFilled_(sh, 1, 8) + 1;
      sh.getRange(r, 1, 1, 14).setValues([[code, when, ['Tại Quầy', 'Zalo', 'TikTok', 'Google Maps', 'Biểu mẫu'].includes(b.source) ? b.source : 'Khác',
        '', String(b.booking || ''), '', COMPLAINT_GROUP[b.group] || (['Booking/QR', 'Giá/vé/cọc', 'Quầy/phục vụ', 'Món/nước', 'Trải nghiệm', 'Vệ sinh', 'An toàn', 'Khác'].includes(b.group) ? b.group : 'Khác'),
        short, level, '', '', 'Mới', '', 'Ghi từ noibo · ' + (b.by || '') + (b.done ? ' · đã xử lý tại chỗ: ' + String(b.done).slice(0, 200) : '')]]);
      sent.push('Sales OS · Khiếu nại ' + code);
    }
    if (['An toàn', 'Cơ sở vật chất', 'Cây / khu vườn'].includes(kind)) {
      const sh = SpreadsheetApp.openById(IDS.OPS).getSheetByName('Hạng mục & sự cố');
      const last = lastFilled_(sh, 14, 7);
      let n = 0;
      if (last >= 7) sh.getRange(7, 14, last - 6, 1).getValues().forEach((v) => {
        const m = String(v[0]).match(/ISS-(\d+)/); if (m) n = Math.max(n, Number(m[1]));
      });
      const iss = 'ISS-' + String(n + 1).padStart(3, '0');
      sh.getRange(last + 1, 14, 1, 5).setValues([[iss, String(b.area || ''), '[' + kind + '] ' + short + ' · ' + code, level, b.by || '']]);
      sent.push('Operation OS · ' + iss);
    }

    const sh = incidentSheet_();
    const idx = headerIndex_(sh, 1);
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã sự cố', code);
    set('Thời điểm', when);
    set('Người ghi', b.by || '');
    set('Vai trò', b.role || '');
    set('Loại', kind);
    set('Khu / hạng mục', String(b.areaName || b.area || '').slice(0, 120));
    set('Mã booking', String(b.booking || '').slice(0, 40));
    set('Chuyện gì xảy ra', text.slice(0, 3000));
    set('Mức độ', level);
    set('Đã xử lý tại chỗ', String(b.done || '').slice(0, 1000));
    set('Trạng thái', 'Mới');
    set('Cập nhật lúc', when + ' · ' + (b.by || ''));
    set('Đã ghi sang', sent.join(' · '));
    set('Bằng chứng', links.join('\n'));
    sh.appendRow(row);
    return { code, sent };
  } finally {
    lock.releaseLock();
  }
}

function updateIncident_(b) {
  if (!INC_STATUS.includes(b.status)) throw new Error('Trạng thái không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = incidentSheet_();
    const idx = headerIndex_(sh, 1);
    const last = sh.getLastRow();
    if (last < 2) throw new Error('Không tìm thấy sự cố');
    const codes = sh.getRange(2, idx['Mã sự cố'], last - 1, 1).getValues();
    const i = codes.findIndex((v) => v[0] === b.code);
    if (i < 0) throw new Error('Không tìm thấy sự cố ' + b.code);
    const r = i + 2;
    const when = stampOf_(b);
    sh.getRange(r, idx['Trạng thái']).setValue(b.status);
    if (b.result) {
      const cell = sh.getRange(r, idx['Cách xử lý / kết quả']);
      const old = String(cell.getValue() || '');
      cell.setValue((old ? old + '\n' : '') + when + ' ' + (b.by || '') + ': ' + String(b.result).slice(0, 1000));
    }
    const owner = sh.getRange(r, idx['Người xử lý']);
    if (!owner.getValue()) owner.setValue(b.by || '');
    sh.getRange(r, idx['Cập nhật lúc']).setValue(when + ' · ' + (b.by || ''));
    const links = saveFiles_(b.files, b.code, 'VCN Nội bộ · Ảnh sự cố', 'INC_FOLDER_ID');
    if (links.length) {
      const c = sh.getRange(r, idx['Bằng chứng']);
      c.setValue([String(c.getValue() || ''), ...links].filter(String).join('\n'));
    }
    return { code: b.code };
  } finally {
    lock.releaseLock();
  }
}

/** Dòng cuối có chữ ở cột col (tính từ dòng from trở xuống), không tính các cột khác của sheet. */
function lastFilled_(sh, col, from) {
  const last = sh.getLastRow();
  if (last < from) return from - 1;
  const vals = sh.getRange(from, col, last - from + 1, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) if (String(vals[i][0]).trim() !== '') return from + i;
  return from - 1;
}


/* ---------- định hướng (Strategy OS) ----------
 * vision: các dòng Định hướng / Giá trị / Mục tiêu ở tab 00 Tong quan
 * five: tab "Định hướng 5 năm" nếu có (tiêu đề hàng 1)
 * years: tab Chiến lược năm (tiêu đề hàng 6)
 */
function strategy_() {
  const ss = SpreadsheetApp.openById(IDS.STRAT);
  const vision = [];
  const tq = ss.getSheetByName('00 Tong quan');
  if (tq) tq.getRange(1, 1, Math.min(tq.getLastRow(), 80), 3).getDisplayValues().forEach((r) => {
    if (/^(Định hướng|Giá trị|Mục tiêu):/.test(r[0]) && r[2]) vision.push({ topic: r[0].replace(/^[^:]+:\s*/, ''), text: r[2] });
  });
  let five = [];
  if (ss.getSheetByName('Định hướng 5 năm')) five = table_(IDS.STRAT, 'Định hướng 5 năm', 1).map((o) => { delete o._row; return o; });
  let dm = {}; try { dm = dhMkRead_('Chiến lược năm'); } catch (err) { dm = {}; }
  const years = table_(IDS.STRAT, 'Chiến lược năm', 6, 1, 26)
    .filter((o) => o['Mã'] && o['Chiến lược'])
    .map((o) => ({
      year: o['Năm'], id: o['Mã'], name: o['Chiến lược'], goal: o['Nội dung và mục tiêu'], kpi: o['KPI · Đo bằng gì?'],
      target: o['KPI • Mức cần đạt'], actual: o['Kết quả thực tế'], owner: o['Người phụ trách'], status: o['Trạng thái'],
      quarters: o['Outcome • mốc quý'], approve: o['Duyệt'], _row: o._row,
      aud: (dm[o._row] || {}).aud || '', insight: (dm[o._row] || {}).insight || '', msg: (dm[o._row] || {}).msg || '', kw: (dm[o._row] || {}).kw || '', cta: (dm[o._row] || {}).cta || '',
      projects: String(o['Dự án liên quan ↗'] || '').split('\n').map((x) => (x.match(/^\s*(\d{4}-C\d+)/) || [])[1]).filter(Boolean),
    }));
  return { vision, five, years };
}


/* ---------- việc chờ chị duyệt (Task OS · Bảng việc, Loại = Chờ duyệt) ---------- */

/**
 * Chị quyết một việc chờ duyệt. b.ok = true/false; b.who = giao cho ai; b.due = hạn dd/MM/yyyy; b.note = lời chị.
 * Không duyệt → Đã hủy. Duyệt + có người làm → thành Việc giao, Chưa làm. Duyệt mà không cần ai làm (quyết định) → Hoàn thành.
 */
function decideTask_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.TASK).getSheetByName(TASK_TAB);
    const idx = headerIndex_(sh, 1);
    const row = rowByCode_(sh, idx, b.row, b.code);
    if (!row) throw new Error('Không tìm thấy việc ' + b.code + '. Tải lại trang rồi thử lại.');
    const cell = (k) => sh.getRange(row, idx[k]);
    if (cell('Loại').getDisplayValue() !== 'Chờ duyệt') throw new Error('Việc này không còn chờ duyệt');
    const due = String(b.due || '').trim();
    if (due && !/^\d{2}\/\d{2}\/\d{4}$/.test(due)) throw new Error('Hạn ghi theo kiểu 25/12/2026');
    const stamp = stampOf_(b);
    const who = String(b.who || '').trim().slice(0, 120) || cell('Người làm').getDisplayValue();
    const note = String(b.note || '').trim().slice(0, 500);
    let result;
    if (!b.ok) { cell('Trạng thái').setValue('Đã hủy'); result = 'Không duyệt'; }
    else if (who && !/^chị/i.test(who) || b.who) {
      cell('Loại').setValue('Việc giao'); cell('Trạng thái').setValue('Chưa làm'); cell('Người làm').setValue(who);
      if (due) cell('Hạn').setValue("'" + due);
      if (idx['Người giao']) cell('Người giao').setValue(b.by || 'Chị Thương');
      result = 'Duyệt, giao ' + who;
    } else { cell('Trạng thái').setValue('Hoàn thành'); result = 'Đã duyệt'; }
    const g = cell('Ghi chú');
    g.setValue([stamp + ' · ' + (b.by || 'Chị') + ': ' + result + (note ? ' · ' + note : '')].concat(g.getDisplayValue().split('\n').filter(String)).join('\n'));
    cell('Cập nhật lúc').setValue(stamp + ' · ' + (b.by || 'Chị') + ' ' + result.toLowerCase());
    return { code: b.code, result };
  } finally { lock.releaseLock(); }
}

/* ---------- khách cần chăm: sửa SĐT, tình trạng, lưu ý ngay trên web (Sales OS · Customer Success, tiêu đề hàng 5) ---------- */

const CARE_STATUS = ['Cần follow', 'Đã liên hệ', 'Hẹn lại', 'Có nhu cầu', 'Không phản hồi', 'Tạm dừng', 'Đã tái đặt'];
function updateCare_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('Customer Success');
    const idx = headerIndex_(sh, 5);
    const row = rowByCode_(sh, idx, b.row, b.id, 'Customer ID', 6);
    if (!row) throw new Error('Không tìm thấy khách ' + b.id + '. Tải lại trang rồi thử lại.');
    if (b.status !== undefined && b.status !== '' && CARE_STATUS.indexOf(b.status) < 0) throw new Error('Tình trạng không hợp lệ');
    const next = String(b.next || '').trim();
    if (next && !/^\d{2}\/\d{2}\/\d{4}$/.test(next)) throw new Error('Ngày gọi lại ghi theo kiểu 25/12/2026');
    if (!idx['Lưu ý']) { sh.getRange(5, sh.getLastColumn() + 1).setValue('Lưu ý'); idx['Lưu ý'] = sh.getLastColumn(); }
    const set = (k, v) => { if (v !== undefined && v !== null && idx[k]) sh.getRange(row, idx[k]).setValue(v); };
    if (b.phone !== undefined) set('SĐT ưu tiên', b.phone ? "'" + String(b.phone).replace(/[^\d |+]/g, '').slice(0, 40) : '');
    if (b.status) set('Trạng thái follow-up', b.status);
    if (b.next !== undefined) set('Ngày follow tiếp', next ? new Date(+next.slice(6), +next.slice(3, 5) - 1, +next.slice(0, 2)) : '');
    if (b.note !== undefined) set('Lưu ý', String(b.note).trim().slice(0, 500));
    return { id: b.id };
  } finally { lock.releaseLock(); }
}

/* ---------- thêm khách mới vào Sales Pipeline (tiêu đề hàng 5) ---------- */

function addLead_(b) {
  const name = String(b.name || '').trim().slice(0, 150);
  if (name.length < 3) throw new Error('Ghi tên khách hoặc tên trường giúp nha');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('Sales Pipeline');
    const idx = headerIndex_(sh, 5);
    const today = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd');
    let n = 0;
    if (sh.getLastRow() > 5) sh.getRange(6, idx['Opportunity ID'], sh.getLastRow() - 5, 1).getDisplayValues().forEach((v) => {
      const m = String(v[0]).match(new RegExp('^OPP-' + today + '-(\\d+)$')); if (m) n = Math.max(n, Number(m[1]));
    });
    // Web cấp sẵn mã (lưu trên web trước); trùng thì cấp số mới, web đổi theo
    const ids = sh.getLastRow() > 5 ? sh.getRange(6, idx['Opportunity ID'], sh.getLastRow() - 5, 1).getDisplayValues().map((v) => v[0]) : [];
    const at = ids.indexOf(String(b.code || ''));
    if (b.code && at >= 0 && sh.getRange(6 + at, idx['Khách hàng']).getDisplayValue() === name) return { code: b.code, row: 6 + at, dup: true };
    const code = /^OPP-\d{8}-\d+$/.test(String(b.code || '')) && at < 0 ? b.code : 'OPP-' + today + '-' + String(n + 1).padStart(2, '0');
    // ghi vào dòng trống đầu tiên sau dữ liệu (theo cột Khách hàng)
    const names = sh.getRange(6, idx['Khách hàng'], Math.max(sh.getLastRow() - 5, 1), 1).getDisplayValues();
    let last = 5; names.forEach((v, i) => { if (String(v[0]).trim()) last = 6 + i; });
    const row = last + 1;
    const set = (k, v) => { if (idx[k] && v !== undefined && v !== '') sh.getRange(row, idx[k]).setValue(v); };
    set('Opportunity ID', code); set('Khách hàng', name);
    set('Phân khúc', String(b.segment || '').slice(0, 60)); set('Tỉnh / thành', String(b.city || '').slice(0, 60));
    set('Nhu cầu / chương trình', String(b.need || '').slice(0, 300)); set('Giai đoạn', 'Mới');
    set('Phụ trách', String(b.owner || b.by || '').slice(0, 60)); set('Hành động tiếp', String(b.next || '').slice(0, 300));
    set('Nguồn', String(b.source || 'Nhập trên noibo').slice(0, 80));
    set('Ghi chú', String(b.note || '').slice(0, 500));
    if (b.phone) set('SĐT liên hệ', "'" + String(b.phone).replace(/[^\d |+]/g, '').slice(0, 40));
    return { code, row };
  } finally { lock.releaseLock(); }
}

/* ---------- Customer Sale: đổi tình trạng, người phụ trách của khách đoàn (Sales Pipeline, tiêu đề hàng 5) ---------- */

const PIPE_STAGES = ['Mới', 'Đã liên hệ', 'Đã xác định nhu cầu', 'Đã gửi báo giá', 'Đang thương lượng', 'Đã thắng', 'Đã mất'];
const AI_OWNER = 'AI chăm sóc';
function saleSet_(b) {
  if (b.stage && PIPE_STAGES.indexOf(b.stage) < 0) throw new Error('Tình trạng không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('Sales Pipeline');
    const idx = headerIndex_(sh, 5);
    const row = rowByCode_(sh, idx, b.row, b.id, 'Opportunity ID', 6);
    if (!row) throw new Error('Không tìm thấy khách ' + b.id + '. Tải lại trang rồi thử lại.');
    const today = stampOf_(b).slice(0, 10);
    const out = { id: b.id };
    if (b.stage) { sh.getRange(row, idx['Giai đoạn']).setValue(b.stage); out.stage = b.stage; }
    if (b.owner !== undefined && b.owner !== null && b.owner !== '') {
      const cell = sh.getRange(row, idx['Phụ trách']), old = cell.getDisplayValue();
      const owner = String(b.owner).trim().slice(0, 60);
      if (owner !== old) {
        cell.setValue(owner); out.owner = owner;
        // Khách AI chuyển cho người: ghi lại ngày nhận để tính khách, hoa hồng cho Sale từ ngày đó
        if (old === AI_OWNER && owner !== AI_OWNER && idx['Ghi chú']) {
          const g = sh.getRange(row, idx['Ghi chú']);
          const line = 'Nhận từ AI ' + today + ' · ' + owner;
          g.setValue([line].concat(g.getDisplayValue().split('\n').filter(String)).join('\n'));
          out.fromAI = line;
        }
      }
    }
    return out;
  } finally { lock.releaseLock(); }
}

/* ---------- Sửa thông tin khách đoàn (Sales Pipeline, tiêu đề hàng 5): tên, khu vực, nhu cầu, người liên hệ, SĐT ---------- */
const SALE_EDIT_COLS = ['Khách hàng', 'Tỉnh / thành', 'Nhu cầu / chương trình', 'Người liên hệ', 'SĐT liên hệ', 'Phân khúc'];
function saleEdit_(b) {
  const f = b.fields || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('Sales Pipeline');
    const idx = headerIndex_(sh, 5);
    const row = rowByCode_(sh, idx, b.row, b.id, 'Opportunity ID', 6);
    if (!row) throw new Error('Không tìm thấy khách ' + b.id + '. Tải lại trang rồi thử lại.');
    const out = { id: b.id, set: [] };
    SALE_EDIT_COLS.forEach((k) => {
      if (f[k] === undefined || !idx[k]) return;
      let v = String(f[k]).slice(0, k === 'Nhu cầu / chương trình' ? 500 : 120);
      if (k === 'SĐT liên hệ') v = "'" + v.replace(/[^\d |+]/g, '').slice(0, 40);
      if (k === 'Khách hàng' && v.trim().length < 3) return;
      sh.getRange(row, idx[k]).setValue(v); out.set.push(k);
    });
    return out;
  } finally { lock.releaseLock(); }
}

/* ---------- Lịch khách: check-in khách lẻ tại Vườn (Sales OS · Đặt vé Web, tiêu đề hàng 1) ---------- */
function checkin_(b) {
  const code = String(b.code || '').trim();
  if (!/^VCN-[A-Z0-9]{2,8}-[A-Z0-9]{2,8}$/i.test(code)) throw new Error('Mã đặt chỗ không đúng');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('Đặt vé Web');
    const idx = headerIndex_(sh, 1);
    const row = rowByCode_(sh, idx, b.row, code, 'Mã đặt chỗ', 2);
    if (!row) throw new Error('Không tìm thấy đơn ' + code);
    const cell = sh.getRange(row, idx['Check-in lúc']);
    if (cell.getDisplayValue()) return { code, at: cell.getDisplayValue(), already: true };
    const at = stampOf_(b);
    cell.setValue(at);
    if (idx['Nhân viên check-in']) sh.getRange(row, idx['Nhân viên check-in']).setValue(String(b.by || '').slice(0, 60));
    if (idx['Cập nhật lúc']) sh.getRange(row, idx['Cập nhật lúc']).setValue(at);
    return { code, at };
  } finally { lock.releaseLock(); }
}

/* ---------- Hỗ trợ & khiếu nại (Customer & Sales OS): khiếu nại, form góp ý khách lẻ, rút kinh nghiệm sau đoàn, báo cáo AI. Chỉ đọc, 300 dòng mới nhất mỗi tab. ---------- */
function support_() {
  const last = (rows) => rows.slice(-300);
  const safe = (fn) => { try { return fn(); } catch (err) { return []; } };
  return {
    complaints: safe(() => last(table_(IDS.SALES, 'Khiếu nại & phản hồi', 7).filter((o) => o['Mã vụ']))),
    formLe: safe(() => last(table_(IDS.SALES, 'Góp ý khách lẻ (form)', 1).filter((o) => o['Dấu thời gian']))),
    doan: safe(() => last(table_(IDS.SALES, 'Rút kinh nghiệm sau đoàn', 3).filter((o) => o['Booking ID'] || o['Trường']))),
    ai: safe(() => last(table_(IDS.SALES, 'Báo cáo AI', 1).filter((o) => o['Nội dung AI báo']))),
  };
}

/* ---------- Lịch sử tư vấn (Customer & Sales OS · Lịch sử tư vấn, tab ẩn, tiêu đề hàng 1): mỗi thao tác với khách một dòng ---------- */
const CUSTLOG_TAB = 'Lịch sử tư vấn';
function custlog_() {
  const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName(CUSTLOG_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  const from = Math.max(2, sh.getLastRow() - 1499);
  return table_(IDS.SALES, CUSTLOG_TAB, 1).filter((o) => o._row >= from && o['Mã khách']);
}
function custLog_(b) {
  const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
  if (!b.cid || !b.what) throw new Error('Thiếu mã khách hoặc việc đã làm');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName(CUSTLOG_TAB);
    if (!sh) throw new Error('Chưa có tab ' + CUSTLOG_TAB);
    const idx = headerIndex_(sh, 1), row = [];
    const val = { 'Mã ghi': cut(b.code, 30), 'Thời gian': stampOf_(b), 'Mã khách': cut(b.cid, 40), 'Tên khách': cut(b.name, 120), 'Loại khách': cut(b.kind, 20),
      'Việc đã làm': cut(b.what, 60), 'Nội dung': cut(b.text, 1000), 'Link': cut(b.link, 500), 'Người làm': cut(b.by, 60), 'Nguồn': cut(b.src || 'noibo', 40) };
    Object.keys(idx).forEach((h) => { row[idx[h] - 1] = val[h] !== undefined ? val[h] : ''; });
    sh.appendRow(row);
    return { code: val['Mã ghi'], row: sh.getLastRow() };
  } finally { lock.releaseLock(); }
}

/* ---------- Phòng Chiến lược: ý tưởng, emergent, quyết định (Strategy OS · Ý tưởng & Emergent, tiêu đề hàng 1) ---------- */

const IDEA_TAB = 'Ý tưởng & Emergent';
const IDEA_KIND = ['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'];
const IDEA_STATUS = ['Mới', 'Đang cân nhắc', 'Thử nghiệm', 'Đưa vào chiến lược', 'Đã chốt', 'Bỏ'];
function ideas_() {
  return table_(IDS.STRAT, IDEA_TAB, 1).filter((o) => o['Mã'] && o['Nội dung'])
    .map((o) => Object.assign(pick_(o, ['Mã', 'Ngày ghi', 'Loại', 'Nội dung', 'Vì sao / cơ hội', 'Liên quan', 'Trạng thái', 'Bước tiếp', 'Người ghi', 'Cập nhật lúc']), { _row: o._row }));
}
function addIdea_(b) {
  const text = String(b.text || '').trim().slice(0, 1000);
  if (text.length < 4) throw new Error('Ghi nội dung rõ hơn giúp chị nha');
  const kind = IDEA_KIND.indexOf(b.kind) >= 0 ? b.kind : 'Ý tưởng';
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName(IDEA_TAB);
    if (!sh) throw new Error('Strategy OS chưa có tab ' + IDEA_TAB);
    const idx = headerIndex_(sh, 1);
    const now = new Date();
    const code = 'Y-' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmmss');
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã', code); set('Ngày ghi', "'" + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy'));
    set('Loại', kind); set('Nội dung', text); set('Vì sao / cơ hội', String(b.why || '').trim().slice(0, 1000));
    set('Liên quan', String(b.link || '').trim().slice(0, 200));
    set('Trạng thái', kind === 'Quyết định' ? 'Đã chốt' : 'Mới'); set('Bước tiếp', String(b.next || '').trim().slice(0, 500));
    set('Người ghi', b.by || ''); set('Cập nhật lúc', Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'));
    sh.insertRowBefore(2);
    sh.getRange(2, 1, 1, row.length).setValues([row]);
    return { code };
  } finally { lock.releaseLock(); }
}
function updateIdea_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName(IDEA_TAB);
    const idx = headerIndex_(sh, 1);
    const row = Number(b.row);
    if (!row || row < 2 || row > sh.getLastRow() || sh.getRange(row, idx['Mã']).getDisplayValue() !== b.code)
      throw new Error('Không tìm thấy ý tưởng ' + b.code + '. Tải lại trang rồi thử lại.');
    if (b.status && IDEA_STATUS.indexOf(b.status) < 0) throw new Error('Trạng thái không hợp lệ');
    if (b.status) sh.getRange(row, idx['Trạng thái']).setValue(b.status);
    if (b.next !== undefined) sh.getRange(row, idx['Bước tiếp']).setValue(String(b.next).trim().slice(0, 500));
    sh.getRange(row, idx['Cập nhật lúc']).setValue(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm') + ' · ' + (b.by || ''));
    return { code: b.code };
  } finally { lock.releaseLock(); }
}


/* ---------- Trang Định hướng (12/2026): KPI chính, trọng tâm, sửa chiến lược và dự án, thu chi theo dự án ---------- */

const DH_TAB = 'Định hướng web';
const DH_COLS = ['Loại', 'Tên', 'Mục tiêu', 'Đơn vị', 'Thực tế', 'Mốc', 'Mã dự án', 'Lọc', 'Ghi chú'];
const STRAT_STATUS = ['Dự thảo', 'Chờ chị duyệt', 'Đã duyệt', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'];

/** Tab Định hướng web (Strategy OS, tiêu đề hàng 1): Loại = Định hướng | KPI | Trọng tâm. Chưa có tab thì trả null (web dùng mặc định). */
function dinhHuong_() {
  const ss = SpreadsheetApp.openById(IDS.STRAT);
  if (!ss.getSheetByName(DH_TAB)) return null;
  return table_(IDS.STRAT, DH_TAB, 1).filter((o) => o['Loại'] && o['Tên']).map((o) => pick_(o, DH_COLS));
}

/** Chị lưu lại cả nhóm KPI chính hoặc Trọng tâm: ghi đè đúng các dòng cùng Loại trong tab Định hướng web, dòng khác giữ nguyên. */
function dhSave_(b) {
  const kind = String(b.kind || '');
  if (['KPI', 'Trọng tâm', 'Định hướng'].indexOf(kind) < 0) throw new Error('Loại không hợp lệ');
  const rows = (b.rows || []).slice(0, kind === 'Trọng tâm' ? 5 : 8);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(IDS.STRAT);
    let sh = ss.getSheetByName(DH_TAB);
    if (!sh) { sh = ss.insertSheet(DH_TAB); sh.getRange(1, 1, 1, DH_COLS.length).setValues([DH_COLS]).setFontWeight('bold'); sh.setFrozenRows(1); }
    const last = sh.getLastRow();
    const all = last > 1 ? sh.getRange(2, 1, last - 1, DH_COLS.length).getValues() : [];
    const keep = all.filter((r) => String(r[0]) !== kind && r.some((c) => String(c).trim() !== ''));
    const fresh = rows.map((r) => DH_COLS.map((k) => k === 'Loại' ? kind : String(r[k] || '').trim().slice(0, 500)));
    const out = keep.concat(fresh);
    if (all.length) sh.getRange(2, 1, all.length, DH_COLS.length).clearContent();
    if (out.length) sh.getRange(2, 1, out.length, DH_COLS.length).setNumberFormat('@').setValues(out);
    return { kind, n: fresh.length };
  } finally { lock.releaseLock(); }
}

/** Ghi lại vài ô của một dòng: kiểm đúng mã ở dòng đó, lưu giá trị cũ vào ô ghi chú lịch sử (nếu có). */
function editRow_(sh, idx, row, idCol, code, fields, b, logCol) {
  if (!row || row < 2 || row > sh.getLastRow() || sh.getRange(row, idx[idCol]).getDisplayValue() !== code)
    throw new Error('Không tìm thấy ' + code + '. Tải lại trang rồi thử lại.');
  const changed = [];
  Object.keys(fields).forEach((k) => {
    if (b[k] === undefined || !idx[fields[k]]) return;
    const cell = sh.getRange(row, idx[fields[k]]);
    const v = String(b[k]).trim().slice(0, 3000);
    if (cell.getDisplayValue() === v) return;
    cell.setValue(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v) ? "'" + v : v);
    changed.push(fields[k]);
  });
  if (changed.length && logCol && idx[logCol]) {
    const c = sh.getRange(row, idx[logCol]);
    const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
    c.setValue([stamp + ' · ' + (b.by || '') + ' sửa trên web: ' + changed.join(', ')].concat(String(c.getDisplayValue()).split('\n').filter(String)).slice(0, 20).join('\n'));
  }
  return changed;
}

function stratEdit_(b) {
  if (b.status && STRAT_STATUS.indexOf(b.status) < 0) throw new Error('Trạng thái không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName('Chiến lược năm');
    const idx = headerIndex_(sh, 6);
    if (!idx['Lịch sử sửa web']) { const c = sh.getLastColumn() + 1; sh.getRange(6, c).setValue('Lịch sử sửa web'); idx['Lịch sử sửa web'] = c; }
    if (Object.keys(DH_MK).some((k) => b[k] !== undefined)) dhMkEnsure_(sh, idx);
    const changed = editRow_(sh, idx, Number(b.row), 'Mã', b.code, Object.assign({
      name: 'Chiến lược', goal: 'Nội dung và mục tiêu', kpi: 'KPI · Đo bằng gì?', target: 'KPI • Mức cần đạt', actual: 'Kết quả thực tế',
      owner: 'Người phụ trách', status: 'Trạng thái', quarters: 'Outcome • mốc quý',
    }, DH_MK), b, 'Lịch sử sửa web');
    return { code: b.code, changed };
  } finally { lock.releaseLock(); }
}

function projEdit_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName('Dự án chiến lược');
    const idx = headerIndex_(sh, 6);
    ['Người chủ trì', 'Lịch sử sửa web'].forEach((h) => { if (!idx[h]) { const c = sh.getLastColumn() + 1; sh.getRange(6, c).setValue(h); idx[h] = c; } });
    if (Object.keys(DH_MK).some((k) => b[k] !== undefined)) dhMkEnsure_(sh, idx);
    const changed = editRow_(sh, idx, Number(b.row), 'Mã dự án', b.code, Object.assign({
      out: 'Mục tiêu và đầu ra', owner: 'Người chủ trì', start: 'Bắt đầu dự kiến', end: 'Kết thúc dự kiến',
      budget: 'Ngân sách được duyệt (VND)', status: 'Trạng thái', approve: 'Duyệt', actual: 'Thực tế',
      strategy: 'Mã chiến lược', name: 'Tên dự án', kpi: 'KPI · Đo bằng gì?', target: 'KPI • Mức cần đạt',
    }, DH_MK), b, 'Lịch sử sửa web');
    // Chủ trì: ghi luôn mã nhân sự (Mã chủ trì) nếu khớp tên trong Nguồn và mapping, để Dashboard tự cập nhật
    if (b.owner !== undefined && idx['Mã chủ trì']) {
      const ns = nsOf_(b.owner);
      const cell = sh.getRange(Number(b.row), idx['Mã chủ trì']);
      if (ns && cell.getDisplayValue() !== ns) { cell.setValue(ns); changed.push('Mã chủ trì'); }
    }
    return { code: b.code, changed };
  } finally { lock.releaseLock(); }
}

/* ---------- Tạo mới chiến lược, dự án từ web (12/2026) ----------
 * Chèn một dòng ngay dưới dòng cuối có mã, chép công thức và định dạng của dòng trên, xoá chữ nhập tay, rồi ghi ô mới.
 * Không ghi đè dòng nào đã có. Mã tự tăng theo năm: 2027-S05, 2027-C17. */
function appendLike_(sh, idx, codeHead) {
  const n = Math.max(1, sh.getLastRow() - 6);
  const codes = sh.getRange(7, idx[codeHead], n, 1).getDisplayValues();
  let last = 0; codes.forEach((r, i) => { if (String(r[0]).trim()) last = 7 + i; });
  if (!last) throw new Error('Chưa có dòng mẫu để chép');
  const width = sh.getLastColumn();
  sh.insertRowAfter(last);
  const dst = last + 1, d = sh.getRange(dst, 1, 1, width);
  sh.getRange(last, 1, 1, width).copyTo(d);
  const f = d.getFormulas()[0], v = d.getValues()[0];
  v.forEach((x, i) => { if (!f[i] && x !== '' && x !== null) d.getCell(1, i + 1).setValue(typeof x === 'boolean' ? false : ''); });
  return dst;
}
function nextCode_(sh, idx, codeHead, year, letter) {
  const re = new RegExp('^' + year + '-' + letter + '(\\d+)$');
  let max = 0;
  sh.getRange(7, idx[codeHead], Math.max(1, sh.getLastRow() - 6), 1).getDisplayValues().forEach((r) => { const m = String(r[0]).trim().match(re); if (m) max = Math.max(max, +m[1]); });
  return year + '-' + letter + String(max + 1).padStart(2, '0');
}
function setNew_(sh, idx, row, map, b) {
  Object.keys(map).forEach((k) => {
    if (b[k] === undefined || b[k] === null || !idx[map[k]]) return;
    let v = String(b[k]).trim().slice(0, 3000);
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)) v = "'" + v;
    else if (k === 'budget') v = v ? Number(v.replace(/[^\d]/g, '')) || '' : '';
    sh.getRange(row, idx[map[k]]).setValue(v);
  });
}
function stratAdd_(b) {
  const year = String(b.year || '').trim();
  if (!/^20\d\d$/.test(year)) throw new Error('Năm không hợp lệ');
  if (!b.name || String(b.name).trim().length < 3) throw new Error('Ghi tên chiến lược giúp nha');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName('Chiến lược năm');
    const idx = headerIndex_(sh, 6);
    if (!idx['Lịch sử sửa web']) { const c = sh.getLastColumn() + 1; sh.getRange(6, c).setValue('Lịch sử sửa web'); idx['Lịch sử sửa web'] = c; }
    const code = nextCode_(sh, idx, 'Mã', year, 'S');
    const row = appendLike_(sh, idx, 'Mã');
    sh.getRange(row, idx['Năm']).setValue(Number(year));
    sh.getRange(row, idx['Mã']).setValue(code);
    setNew_(sh, idx, row, { name: 'Chiến lược', goal: 'Nội dung và mục tiêu', target: 'KPI • Mức cần đạt', owner: 'Người phụ trách', quarters: 'Outcome • mốc quý' }, b);
    sh.getRange(row, idx['Trạng thái']).setValue('Dự thảo');
    if (idx['Duyệt']) sh.getRange(row, idx['Duyệt']).setValue('Chờ duyệt');
    const ns = b.owner ? nsOf_(b.owner) : '';
    if (ns && idx['Mã chủ trì']) sh.getRange(row, idx['Mã chủ trì']).setValue(ns);
    sh.getRange(row, idx['Lịch sử sửa web']).setValue(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm') + ' · ' + (b.by || '') + ' tạo trên web');
    return { code, row };
  } finally { lock.releaseLock(); }
}
function projAdd_(b) {
  const year = String(b.year || '').trim();
  if (!/^20\d\d$/.test(year)) throw new Error('Năm không hợp lệ');
  if (!b.name || String(b.name).trim().length < 3) throw new Error('Ghi tên dự án giúp nha');
  const ss = SpreadsheetApp.openById(IDS.STRAT);
  const st = ss.getSheetByName('Chiến lược năm'), sidx = headerIndex_(st, 6);
  const sCodes = st.getRange(7, sidx['Mã'], Math.max(1, st.getLastRow() - 6), 1).getDisplayValues().map((r) => String(r[0]).trim());
  if (b.strategy && sCodes.indexOf(String(b.strategy)) < 0) throw new Error('Không có chiến lược ' + b.strategy);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss.getSheetByName('Dự án chiến lược');
    const idx = headerIndex_(sh, 6);
    ['Người chủ trì', 'Lịch sử sửa web'].forEach((h) => { if (!idx[h]) { const c = sh.getLastColumn() + 1; sh.getRange(6, c).setValue(h); idx[h] = c; } });
    const code = nextCode_(sh, idx, 'Mã dự án', year, 'C');
    const row = appendLike_(sh, idx, 'Mã dự án');
    sh.getRange(row, idx['Năm']).setValue(Number(year));
    sh.getRange(row, idx['Mã dự án']).setValue(code);
    setNew_(sh, idx, row, { strategy: 'Mã chiến lược', name: 'Tên dự án', out: 'Mục tiêu và đầu ra', start: 'Bắt đầu dự kiến', end: 'Kết thúc dự kiến',
      budget: 'Ngân sách được duyệt (VND)', owner: 'Người chủ trì', kpi: 'KPI · Đo bằng gì?', target: 'KPI • Mức cần đạt' }, b);
    sh.getRange(row, idx['Trạng thái']).setValue('Dự thảo');
    if (idx['Duyệt']) sh.getRange(row, idx['Duyệt']).setValue('Chờ duyệt');
    const ns = b.owner ? nsOf_(b.owner) : '';
    if (ns && idx['Mã chủ trì']) sh.getRange(row, idx['Mã chủ trì']).setValue(ns);
    sh.getRange(row, idx['Lịch sử sửa web']).setValue(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm') + ' · ' + (b.by || '') + ' tạo trên web');
    return { code, row };
  } finally { lock.releaseLock(); }
}

/** Thu chi có Mã dự án: sổ 06_DongTien (chính thức) + Nhập nhanh chưa vào sổ. Chỉ đọc, phòng Tài chính tự gắn mã. */
function projMoney_() {
  const out = [];
  table_(IDS.FIN, '06_DongTien', 4).forEach((o) => {
    const p = String(o['Mã dự án'] || '').trim();
    if (!p || !o['Số tiền']) return;
    out.push({ p, d: o['Ngày'], t: o['Nội dung'], k: o['Thu / Chi'], v: o['Số tiền'], s: o['Trạng thái'], who: o['Đối tác / người'], src: 'Sổ dòng tiền' });
  });
  try {
    table_(IDS.FIN, 'Nhập nhanh', 4).forEach((o) => {
      const p = String(o['Mã dự án'] || '').trim();
      if (!p || !o['Số tiền'] || /đã (ghi|chuyển|vào|đối soát)/i.test(o['Trạng thái'] || '')) return;
      out.push({ p, d: o['Ngày giao dịch'] || o['Thời điểm nhập'], t: o['Nội dung'], k: o['Thu / Chi'], v: o['Số tiền'], s: o['Trạng thái'] || 'Chờ vào sổ', who: o['Người nhập'], src: 'Nhập nhanh' });
    });
  } catch (err) { /* không có tab thì thôi */ }
  return out;
}


/* ---------- Phân quyền theo dự án: dùng chung bảng PHÂN QUYỀN trong Dashboard (Strategy OS, dòng 170–219) ---------- */

const PERM_TOP = 170, PERM_N = 50; // A Mã liên kết · B Việc cần quyết định · C Mã nhân sự · D Được tự quyết · E Phải trình Founder khi · F Ngày rà soát · G Trạng thái · H Nhắc việc (công thức) · I Tên (công thức)
const PERM_STATUS = ['Dự thảo', 'Đã giao', 'Trình duyệt', 'Tạm dừng', 'Đã đóng'];
function people_() {
  const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName('Nguồn và mapping');
  return sh.getRange(6, 1, 40, 2).getDisplayValues().filter((r) => /^NS-\d+/.test(r[0])).map((r) => ({ ns: r[0], name: r[1] }));
}
function nsOf_(name) {
  const key = (x) => nameKey_(String(x || '').trim().split(/\s+/).slice(-1)[0]);
  const n = String(name || '').trim(); if (!n) return '';
  const ps = people_();
  const hit = ps.find((p) => nameKey_(p.name) === nameKey_(n)) || ps.filter((p) => key(p.name) === key(n));
  return Array.isArray(hit) ? (hit.length === 1 ? hit[0].ns : '') : hit.ns;
}
function projPerms_() {
  const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName('Dashboard');
  const vals = sh.getRange(PERM_TOP, 1, PERM_N, 9).getDisplayValues();
  const rows = vals.map((r, i) => ({ row: PERM_TOP + i, code: r[0], area: r[1], ns: r[2], allow: r[3], ask: r[4], review: r[5], status: r[6], state: r[7], name: r[8] }))
    .filter((o) => o.code);
  return { rows, people: people_() };
}
/** Chị thêm/sửa một dòng quyền. b.row = 0 → thêm vào dòng trống đầu tiên. Không xoá dòng: muốn bỏ thì chọn Đã đóng. */
function permSave_(b) {
  const code = String(b.code || '').trim();
  if (!/^\d{4}-[CS]\d+$/.test(code)) throw new Error('Mã dự án không hợp lệ');
  const ns = String(b.ns || '').trim();
  if (!people_().some((p) => p.ns === ns)) throw new Error('Chọn người trong danh sách nhân sự');
  const status = String(b.status || 'Đã giao');
  if (PERM_STATUS.indexOf(status) < 0) throw new Error('Trạng thái không hợp lệ');
  const m = String(b.review || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) throw new Error('Ngày rà soát ghi kiểu 31/01/2027');
  const review = new Date(+m[3], +m[2] - 1, +m[1]);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.STRAT).getSheetByName('Dashboard');
    let row = Number(b.row) || 0;
    if (row) {
      if (row < PERM_TOP || row >= PERM_TOP + PERM_N || sh.getRange(row, 1).getDisplayValue() !== code) throw new Error('Không tìm thấy dòng quyền này. Tải lại trang rồi thử lại.');
    } else {
      const vals = sh.getRange(PERM_TOP, 1, PERM_N, 7).getDisplayValues();
      const i = vals.findIndex((r) => r.every((c) => String(c).trim() === ''));
      if (i < 0) throw new Error('Bảng phân quyền đã đủ 50 dòng. Đóng bớt dòng cũ rồi thêm.');
      row = PERM_TOP + i;
    }
    const t = (x, n) => String(x || '').trim().slice(0, n);
    sh.getRange(row, 1, 1, 7).setValues([[code, t(b.area, 300), ns, t(b.allow, 1000), t(b.ask, 1000), review, status]]);
    sh.getRange(row, 6).setNumberFormat('dd/MM/yyyy');
    return { row, code };
  } finally { lock.releaseLock(); }
}

/* ---------- Mã ưu đãi (Marketing OS · tab "Mã ưu đãi", tiêu đề hàng 1) ---------- */
function offers_() {
  return table_(IDS.MKT, 'Mã ưu đãi', 1).filter((o) => String(o['Mã'] || '').trim()).map((o) => pick_(o, ['Mã', 'Tên ưu đãi', 'Loại giảm', 'Mức', 'Áp cho ai', 'Từ bao nhiêu khách', 'Gói áp dụng', 'Từ ngày', 'Đến ngày', 'Cộng dồn', 'Quyền áp', 'Tình trạng', 'Ghi chú']));
}

/* ---------- Dịch vụ mới Sale thêm trong báo giá → Product OS · 01_Master, Tình trạng duyệt giá = Chờ chị duyệt ---------- */
function productAdd_(b) {
  const name = String(b.name || '').trim().slice(0, 150), price = Number(b.price) || 0, cost = Number(b.cost) || 0, unit = String(b.unit || 'lần').trim().slice(0, 40);
  if (name.length < 3 || !price) throw new Error('Thiếu tên hoặc giá dịch vụ');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.PRODUCT).getSheetByName('01_Master');
    const last = sh.getLastRow(), codes = sh.getRange(7, 1, Math.max(1, last - 6), 2).getDisplayValues();
    const same = codes.find((r) => String(r[1]).trim().toLowerCase() === name.toLowerCase());
    if (same) return { code: same[0], existed: true };
    let n = 0; codes.forEach((r) => { const m = String(r[0]).match(/^VCN-MOI-(\d+)$/); if (m) n = Math.max(n, Number(m[1])); });
    const code = 'VCN-MOI-' + String(n + 1).padStart(3, '0');
    const row = new Array(37).fill('');
    const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
    row[0] = code; row[1] = name; row[2] = 'Dịch vụ'; row[3] = unit; row[4] = price; if (cost) row[6] = cost;
    row[16] = 'Sale ' + String(b.by || '') + ' thêm trong báo giá ' + String(b.quote || '') + ' ngày ' + stamp + '. Chờ chị duyệt giá.';
    row[23] = 'Thêm từ báo giá noibo ' + stamp; row[36] = 'Chờ chị duyệt';
    sh.getRange(last + 1, 1, 1, 37).setValues([row]);
    return { code, row: last + 1 };
  } finally { lock.releaseLock(); }
}

/* ---------- Ảnh nhân sự: thư mục "Nhân sự · Lưu trữ hình ảnh" nằm cùng chỗ với People OS ---------- */
function photoHome_(folder) {
  const parents = DriveApp.getFileById(IDS.PEOPLE).getParents();
  if (!parents.hasNext()) return;
  const home = parents.next();
  const cur = folder.getParents();
  if (cur.hasNext() && cur.next().getId() === home.getId()) return;
  folder.moveTo(home);
}

/** Chạy một lần (chị bấm Chạy): đưa thư mục ảnh về chỗ People OS, gom ảnh báo cáo cũ ("VCN Nội bộ · Bằng chứng task") vào thư mục con "Ảnh báo cáo trước 17-12". */
function gomAnhVeNhanSu() {
  const props = PropertiesService.getScriptProperties();
  let photo; try { photo = DriveApp.getFolderById(props.getProperty('PHOTO_FOLDER_ID')); } catch (e) { photo = null; }
  if (!photo) { photo = DriveApp.createFolder('Nhân sự · Lưu trữ hình ảnh'); props.setProperty('PHOTO_FOLDER_ID', photo.getId()); }
  photoHome_(photo);
  let moved = 0;
  let old; try { old = props.getProperty('UPLOAD_FOLDER_ID') && DriveApp.getFolderById(props.getProperty('UPLOAD_FOLDER_ID')); } catch (e) { old = null; }
  if (old) {
    const it0 = photo.getFoldersByName('Ảnh báo cáo trước 17-12');
    const dst = it0.hasNext() ? it0.next() : photo.createFolder('Ảnh báo cáo trước 17-12');
    const fs = old.getFiles(); while (fs.hasNext()) { fs.next().moveTo(dst); moved++; }
    const ds = old.getFolders(); while (ds.hasNext()) { ds.next().moveTo(dst); moved++; }
  }
  Logger.log('Thư mục ảnh: ' + photo.getUrl() + ' · đã chuyển ' + moved + ' mục ảnh cũ');
}

/* ---------- Giao thị trường: kho trường _CRM_Backend (A..AO, tiêu đề hàng 1). AN = Giao cho Sale, AO = Ngày giao ---------- */
function market_() {
  const sh = SpreadsheetApp.openById(IDS.SALES).getSheetByName('_CRM_Backend');
  const n = sh.getLastRow() - 1; if (n < 1) return [];
  const v = sh.getRange(2, 1, n, 41).getDisplayValues();
  // [Mã, Tên, Cấp học, Tỉnh, Quận, km, Nhóm km, SĐT, Giao cho Sale, Ngày giao]
  return v.filter((r) => r[0] && r[1]).map((r) => [r[0], r[1], r[2], r[4], r[5], r[20], r[21], r[28] || r[9], r[39], r[40]]);
}
function marketAssign_(b) {
  const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 200), sale = String(b.sale || '').trim().slice(0, 60);
  if (!ids.length || !sale) throw new Error('Chọn trường và người nhận');
  const tz = 'Asia/Ho_Chi_Minh', now = new Date(), dmy = Utilities.formatDate(now, tz, 'dd/MM/yyyy');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let made = [];
  try {
    const ss = SpreadsheetApp.openById(IDS.SALES), cb = ss.getSheetByName('_CRM_Backend');
    const v = cb.getRange(2, 1, cb.getLastRow() - 1, 41).getDisplayValues();
    const pick = []; v.forEach((r, i) => { if (ids.indexOf(r[0]) >= 0 && !r[39]) pick.push({ row: i + 2, r }); });
    if (!pick.length) throw new Error('Các trường này đã được giao rồi');
    pick.forEach((p) => cb.getRange(p.row, 40, 1, 2).setValues([[sale, dmy]]));
    const sh = ss.getSheetByName('Sales Pipeline'), idx = headerIndex_(sh, 5);
    const today = Utilities.formatDate(now, tz, 'yyyyMMdd'); let n = 0;
    if (sh.getLastRow() > 5) sh.getRange(6, idx['Opportunity ID'], sh.getLastRow() - 5, 1).getDisplayValues().forEach((x) => { const m = String(x[0]).match(new RegExp('^OPP-' + today + '-(\\d+)$')); if (m) n = Math.max(n, Number(m[1])); });
    const names = sh.getRange(6, idx['Khách hàng'], Math.max(sh.getLastRow() - 5, 1), 1).getDisplayValues();
    let last = 5; names.forEach((x, i) => { if (String(x[0]).trim()) last = 6 + i; });
    // chỉ ghi các cột có giá trị, từng cột một (cột công thức ARRAYFORMULA như Giá trị trọng số phải để trống)
    const cols = {};
    const rows = pick.map((p, ri) => { const row = {}; const set = (k, val) => { if (idx[k]) { row[k] = val; cols[k] = 1; } };
      const code = 'OPP-' + today + '-' + String(++n).padStart(2, '0'); made.push({ id: p.r[0], code, name: p.r[1], row: 0 });
      set('Opportunity ID', code); set('Customer ID', p.r[0]); set('Khách hàng', p.r[1]); set('Phân khúc', p.r[2] === 'Trung tâm' ? 'Trung tâm' : 'Trường học');
      set('Tỉnh / thành', p.r[4]); set('Nhóm km', p.r[21]); set('Giai đoạn', 'Mới'); set('Phụ trách', sale); set('Hành động tiếp', 'Gọi làm quen');
      set('Nguồn', 'Kho trường · chị giao ' + dmy); set('Ghi chú', 'Giao thị trường ' + (b.per || '') + ' cho ' + sale + ' ngày ' + dmy);
      const ph = p.r[28] || p.r[9]; if (ph) set('SĐT liên hệ', "'" + String(ph).split('|')[0].trim()); return row; });
    Object.keys(cols).forEach((k) => sh.getRange(last + 1, idx[k], rows.length, 1).setValues(rows.map((r) => [r[k] === undefined ? '' : r[k]])));
    made.forEach((m, i) => { m.row = last + 1 + i; });
  } finally { lock.releaseLock(); }
  const due = Utilities.formatDate(new Date(now.getTime() + 7 * 864e5), tz, 'dd/MM/yyyy');
  const items = made.map((m) => '☐ Gọi ' + m.name).join('\n');
  let task = null;
  try { task = addTask_({ fields: { 'Bộ phận': 'Sale', 'Công việc': ('Gọi ' + made.length + ' trường được giao ' + (b.per || '')).slice(0, 300), 'Người làm': sale, 'Hạn': due,
    'Kết quả cần đạt': 'Gọi làm quen hết danh sách, ghi kết quả từng trường trong Khách & follow-up', 'Ghi chú': items.slice(0, 1000) }, by: b.by || 'Chị Thương' }); } catch (e) { task = { error: e.message }; }
  return { made, task };
}

/** Phòng Sản phẩm: web gửi một đợt thay đổi, lưu thành 1 file JSON trong Drive. Chỉ tạo file, không ghi vào OS nào. */
function spSync_(b) {
  const items = Array.isArray(b.items) ? b.items : [];
  if (!items.length) return { n: 0 };
  const props = PropertiesService.getScriptProperties();
  let folder;
  try { const id = props.getProperty('SP_SYNC_FOLDER_ID'); folder = id && DriveApp.getFolderById(id); } catch (e) { folder = null; }
  if (!folder) {
    folder = DriveApp.createFolder('Phòng Sản phẩm · Hàng chờ ghi OS');
    props.setProperty('SP_SYNC_FOLDER_ID', folder.getId());
  }
  const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmm');
  const body = JSON.stringify({ by: String(b.by || ''), at: new Date().toISOString(), n: items.length, items: items }, null, 1);
  const f = folder.createFile(Utilities.newBlob(body, 'application/json', 'SP-' + stamp + ' · ' + items.length + ' thay đổi.json'));
  return { n: items.length, url: f.getUrl() };
}

/* Phòng Sản phẩm · Hồ sơ: mỗi sản phẩm một thư mục trong "05. Hồ sơ từng sản phẩm" (Product OS), có sẵn 6 ngăn.
 * Đã có thư mục (fid, hoặc tên bắt đầu bằng mã) thì dùng lại, chỉ thêm ngăn còn thiếu. Trả link và số file từng ngăn. */
const SP_FOLDER_ROOT = '13pppDMB-6vkwnkrQYGfyOBefXlKvk8d6';
const SP_FOLDER_SUBS = ['01 Ảnh thật', '02 SOP & tiêu chuẩn', '03 Giá & định mức', '04 Marketing', '05 Review & sự cố', '06 Tài liệu & artifact'];
function spFolder_(b) {
  const code = String(b.code || '').trim();
  if (!/^[A-Za-z0-9:_-]{2,40}$/.test(code)) throw new Error('Mã sản phẩm không hợp lệ');
  const clean = (t) => String(t || '').replace(/[\\/:*?"<>|\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let f = null;
    if (b.fid) { try { f = DriveApp.getFolderById(String(b.fid)); if (f.isTrashed()) f = null; } catch (err) { f = null; } }
    const root = DriveApp.getFolderById(SP_FOLDER_ROOT);
    if (!f) {
      const it = root.getFolders();
      while (it.hasNext()) { const x = it.next(); const n = x.getName(); if (n === code || n.indexOf(code + ' ') === 0) { f = x; break; } }
    }
    const made = !f;
    if (!f) f = root.createFolder(code + ' · ' + (clean(b.name) || code));
    const subs = SP_FOLDER_SUBS.map((n) => {
      const s = childFolder_(f, n);
      let k = 0; const fi = s.getFiles(); while (fi.hasNext() && k < 500) { fi.next(); k++; }
      return { name: n, id: s.getId(), url: s.getUrl(), n: k };
    });
    let top = 0; const fi = f.getFiles(); while (fi.hasNext() && top < 500) { fi.next(); top++; }
    return { id: f.getId(), url: f.getUrl(), name: f.getName(), made: made, subs: subs, top: top };
  } finally { lock.releaseLock(); }
}

/* ---------- Phòng Marketing (Marketing OS) ----------
 * mkt_: đọc các tab Marketing OS + dự án (Strategy OS) + danh mục (Product OS) + việc Marketing (Task OS).
 * mktSave_: ghi theo tên tiêu đề, tìm dòng theo cột mã; không có thì thêm dòng mới. Không xoá dòng, không ghi đè ô có công thức.
 *   Tab mới (Yêu cầu các phòng, Bài mẫu, Trend tuần, Báo cáo Marketing, Cài đặt AI, Định hướng dự án, Nhật ký AI) tự tạo khi ghi lần đầu.
 * mktFolder_: tạo thư mục tư liệu chiến dịch trong 06. MARKETING & THƯƠNG HIỆU › Marketing Media › Kho tư liệu.
 * mktAI_: gọi Claude API, khoá để ở Script properties → ANTHROPIC_API_KEY (không để trên web).
 */
const MKT_TABS = {
  'Chiến dịch': { h: 4, key: 'Mã chiến dịch' },
  'Nội dung': { h: 4, key: 'Mã nội dung' },
  'Dựng video': { h: 4, key: 'Mã bản dựng' },
  'Cảnh quay & ảnh cần': { h: 1, key: 'Mã' },
  'Kho tư liệu': { h: 4, key: 'Mã tư liệu' },
  'Mã ưu đãi': { h: 1, key: 'Mã' },
  'Quảng cáo': { h: 4, key: 'Mã quảng cáo' },
  'Kênh và công cụ': { h: 5, key: 'Channel ID', ro: true },
  'Yêu cầu các phòng': { h: 1, key: 'Mã', make: ['Mã', 'Phòng gửi', 'Người gửi', 'Cần Marketing làm gì', 'Bối cảnh', 'Mã dự án', 'Sản phẩm', 'Cần trước', 'Link báo cáo / tài liệu', 'Tình trạng', 'Chiến dịch', 'Gửi lúc', 'Nguồn', 'Idea ID', 'Strategy ID', 'Ảnh', 'Người đề xuất', 'Ưu tiên', 'Bước tiếp'] },
  'Bài mẫu': { h: 1, key: 'Mã', make: ['Mã', 'Nhóm', 'Loại', 'Tiêu đề', 'Kênh', 'Chiến dịch', 'Hook', 'CTA', 'Cấu trúc', 'Nội dung', 'Vì sao hiệu quả'] },
  'Trend tuần': { h: 1, key: 'Mã', make: ['Mã', 'Loại', 'Tuần', 'Link', 'Nền tảng', 'Kênh đăng', 'View', 'Share', 'Mô tả', 'AI đọc', 'Chiến dịch', 'Tình trạng'] },
  'Báo cáo Marketing': { h: 1, key: 'Ngày', make: ['Ngày', 'Chạy lúc', 'Phân tích'] },
  'Cài đặt AI': { h: 1, key: 'Việc', make: ['Việc', 'Bật', 'Khu vực / phạm vi', 'Đọc từ', 'Tần suất', 'Ngày', 'Giờ', 'Ghi vào'] },
  'Định hướng dự án': { h: 1, key: 'Mã dự án', make: ['Mã dự án', 'Khách mục tiêu', 'Insight', 'Thông điệp', 'Từ khoá', 'CTA', 'Sản phẩm'] },
  'Nhật ký AI': { h: 1, key: 'Mã', make: ['Mã', 'Lúc', 'Việc', 'Gắn với', 'Kết quả', 'Ghi chú'] },
};
const MKT_KEEP_LOG = 40;

function mkt_() {
  const ss = SpreadsheetApp.openById(IDS.MKT);
  const tabs = {};
  Object.keys(MKT_TABS).forEach((tab) => {
    const t = MKT_TABS[tab];
    if (!ss.getSheetByName(tab)) { tabs[tab] = []; return; }
    try { tabs[tab] = table_(IDS.MKT, tab, t.h).filter((o) => String(o[t.key] || '').trim()); } catch (err) { tabs[tab] = []; }
  });
  if (tabs['Nhật ký AI'].length > MKT_KEEP_LOG) tabs['Nhật ký AI'] = tabs['Nhật ký AI'].slice(-MKT_KEEP_LOG);
  let products = [];
  try { products = table_(IDS.PRODUCT, '01_Master', 6).filter((o) => o['Mã chuẩn'] && !/Ngừng bán/.test(o['Tên sản phẩm / dịch vụ'] || '')).map((o) => pick_(o, ['Mã chuẩn', 'Tên sản phẩm / dịch vụ', 'Nhóm', 'Giá bán tham chiếu'])); } catch (err) { products = []; }
  let tasks = [];
  try { tasks = tasks_().filter((t) => t['Bộ phận'] === 'Marketing' || /CD-[A-Z0-9]/.test(t['Ghi chú'] || '')); } catch (err) { tasks = []; }
  return { tabs: tabs, projects: projects_(), products: products, tasks: tasks, ai: !!PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY') };
}

function mktSheet_(ss, tab) {
  const t = MKT_TABS[tab];
  if (!t || t.ro) throw new Error('Không ghi được tab ' + tab);
  let sh = ss.getSheetByName(tab);
  if (!sh) {
    if (!t.make) throw new Error('Marketing OS chưa có tab ' + tab);
    sh = ss.insertSheet(tab);
    sh.getRange(1, 1, 1, t.make.length).setValues([t.make]).setFontWeight('bold').setBackground('#f4e9e4');
    sh.setFrozenRows(1);
  }
  return sh;
}

function mktSave_(b) {
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 120);
  if (!items.length) return { n: 0 };
  const ss = SpreadsheetApp.openById(IDS.MKT);
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  const done = [], warn = [];
  try {
    items.forEach((it) => {
      const tab = String(it.tab || ''); const t = MKT_TABS[tab]; const id = String(it.id || '').trim();
      if (!t || t.ro || !id) { warn.push('Bỏ qua ' + tab + ' ' + id); return; }
      const sh = mktSheet_(ss, tab);
      const head = sh.getRange(t.h, 1, 1, Math.max(sh.getLastColumn(), 1)).getDisplayValues()[0].map((h) => String(h).trim());
      const cols = it.cols || {};
      Object.keys(cols).forEach((k) => {
        if (!k || head.indexOf(k) >= 0) return;
        head.push(k);
        if (head.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), 1);
        sh.getRange(t.h, head.length).setValue(k).setFontWeight('bold');
      });
      const kc = head.indexOf(t.key) + 1;
      if (kc < 1) { warn.push(tab + ': không thấy cột ' + t.key); return; }
      const last = lastFilled_(sh, kc, t.h + 1);
      let row = 0;
      if (last > t.h) {
        const ids = sh.getRange(t.h + 1, kc, last - t.h, 1).getDisplayValues();
        const norm = (x) => { const m = String(x).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : String(x).trim(); };
        for (let i = 0; i < ids.length; i++) if (norm(ids[i][0]) === id) { row = t.h + 1 + i; break; }
      }
      if (!row) {
        row = last + 1;
        if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 20);
        sh.getRange(row, kc).setNumberFormat('@').setValue(id);
      }
      Object.keys(cols).forEach((k) => {
        const c = head.indexOf(k) + 1;
        if (c < 1 || c === kc) return;
        const cell = sh.getRange(row, c);
        if (cell.getFormula()) return;
        let v = cols[k];
        if (v === null || v === undefined) v = '';
        if (typeof v === 'object') v = JSON.stringify(v);
        v = String(v).slice(0, 45000);
        try { cell.setValue(v); } catch (err) { warn.push(tab + ' ' + id + ' · ' + k + ': ' + String(err.message || err)); }
      });
      done.push({ tab: tab, id: id, row: row });
    });
  } finally { lock.releaseLock(); }
  return { n: done.length, rows: done, warn: warn };
}

/* ---------- Kho tư liệu chiến lược, dự án: mỗi mã một thư mục Drive ----------
 * Thư mục gốc "Kho chiến lược & dự án" nằm cạnh file Strategy OS. Mỗi chiến lược một thư mục "2027-S01 · Tên",
 * dự án nằm trong thư mục chiến lược của nó. Danh sách ghi ở Strategy OS · tab "Kho tư liệu" (web đọc tab này).
 * Không xoá, không đổi tên thư mục đã có. Dự án đã có thư mục riêng từ trước thì dùng lại thư mục đó.
 */
const KHO_TAB = 'Kho tư liệu';
const KHO_HEAD = ['Mã', 'Loại', 'Tên', 'Mã chiến lược', 'Thư mục Drive', 'Folder ID', 'Tạo lúc', 'Hình ảnh'];
// Thư mục con trong mỗi kho. Phòng Marketing mở "1. Hình ảnh" của chiến lược, dự án.
const KHO_SUBS = ['1. Hình ảnh', '2. Tài liệu chiến lược', '3. Nghiên cứu thị trường', '4. Tài chính', '5. Kế hoạch triển khai', '6. Báo cáo và review'];
const KHO_OLD = { '2026-C01': '1ThdfwvLL-6ttGN3pli7VrOVhy0wNts2w', '2026-C02': '1hrKtlb8hCTQe7FUTnOlEmzrSZWztZGDZ' };
function kho_() {
  if (!SpreadsheetApp.openById(IDS.STRAT).getSheetByName(KHO_TAB)) return [];
  return table_(IDS.STRAT, KHO_TAB, 1).filter((o) => o['Mã']).map((o) => pick_(o, KHO_HEAD.concat('_row')));
}
function khoRoot_() {
  const props = PropertiesService.getScriptProperties();
  try { const id = props.getProperty('CL_KHO_ROOT_ID'); if (id) return DriveApp.getFolderById(id); } catch (err) { /* tạo lại bên dưới */ }
  const ps = DriveApp.getFileById(IDS.STRAT).getParents();
  const root = childFolder_(ps.hasNext() ? ps.next() : DriveApp.getRootFolder(), 'Kho chiến lược & dự án');
  props.setProperty('CL_KHO_ROOT_ID', root.getId());
  return root;
}
/** Thư mục con chuẩn; trả link thư mục Hình ảnh. Thư mục cũ có sẵn (KHO_OLD) giữ nguyên, Hình ảnh = chính thư mục đó. */
function khoSubs_(code, f) {
  if (KHO_OLD[code]) return f.getUrl();
  let img = null;
  KHO_SUBS.forEach((n, i) => { const x = childFolder_(f, n); if (!i) img = x; });
  return img.getUrl();
}
/**
 * Tạo thư mục còn thiếu cho chiến lược, dự án, và thư mục con chuẩn. b.code: chỉ mã đó (và chiến lược của nó).
 * Mỗi lần chạy tối đa ~40 giây; còn thiếu thì trả left > 0, gọi lại.
 */
function khoEnsure_(b) {
  const t0 = Date.now();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(IDS.STRAT);
    let sh = ss.getSheetByName(KHO_TAB);
    if (!sh) { sh = ss.insertSheet(KHO_TAB); sh.getRange(1, 1, 1, KHO_HEAD.length).setValues([KHO_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }
    if (sh.getRange(1, 8).getValue() !== 'Hình ảnh') sh.getRange(1, 8).setValue('Hình ảnh').setFontWeight('bold');
    const rows = kho_(), have = {};
    rows.forEach((o) => { have[o['Mã']] = o['Folder ID']; });
    const only = String((b && b.code) || '').trim();
    const strats = strategy_().years.map((s) => ({ id: String(s.id), name: s.name, kind: 'Chiến lược', sid: '' }));
    const projs = projects_().filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'])).map((p) => ({ id: p['Project ID'], name: p['Tên dự án chiến lược'], kind: 'Dự án', sid: p['Mã chiến lược'] }));
    let todo = strats.concat(projs).filter((x) => !have[x.id]);
    let subs = rows.filter((o) => !o['Hình ảnh'] && o['Folder ID']);
    if (only) { const p = projs.find((x) => x.id === only); const keep = (id) => id === only || (p && id === p.sid); todo = todo.filter((x) => keep(x.id)); subs = subs.filter((o) => keep(o['Mã'])); }
    const now = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
    const clean = (t) => String(t || '').replace(/[\\/:*?"<>|\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    const late = () => Date.now() - t0 > 40000;
    let root = null, n = 0, ns = 0;
    const folderOf = (id) => { try { return have[id] ? DriveApp.getFolderById(have[id]) : null; } catch (err) { return null; } };
    for (const x of todo) {
      if (late()) break;
      let f = null;
      if (KHO_OLD[x.id]) { try { f = DriveApp.getFolderById(KHO_OLD[x.id]); } catch (err) { f = null; } }
      if (!f) {
        root = root || khoRoot_();
        const parent = x.kind === 'Dự án' ? (folderOf(x.sid) || childFolder_(root, x.sid ? x.sid : 'Dự án chưa gắn chiến lược')) : root;
        f = childFolder_(parent, x.id + ' · ' + clean(x.name));
      }
      have[x.id] = f.getId();
      sh.appendRow([x.id, x.kind, x.name, x.sid, f.getUrl(), f.getId(), now, khoSubs_(x.id, f)]);
      n++;
    }
    for (const o of subs) {
      if (late()) break;
      try { sh.getRange(o._row, 8).setValue(khoSubs_(o['Mã'], DriveApp.getFolderById(o['Folder ID']))); ns++; } catch (err) { /* thư mục bị xoá: bỏ qua */ }
    }
    const left = Math.max(0, todo.length - n) + Math.max(0, subs.length - ns);
    return { n: n, subs: ns, left: left };
  } finally { lock.releaseLock(); }
}

const MKT_ROOT_FOLDER = '1stB3ykJxLh0A2q1ItuxFRVeLy1RTxx3y'; // 06. MARKETING & THƯƠNG HIỆU
const MKT_SUBS = ['1. Hình ảnh gốc', '2. Video gốc', '3. Ảnh đã chọn', '4. Hình ảnh AI', '5. Kịch bản và bài viết', '6. Video đang dựng', '7. Thành phẩm đã duyệt', '8. Thiết kế và Canva', '9. Tài liệu tham khảo'];
function childFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function mktFolder_(b) {
  const code = String(b.code || '').trim();
  if (!/^[A-Z0-9-]{3,40}$/.test(code)) throw new Error('Mã chiến dịch không hợp lệ');
  const props = PropertiesService.getScriptProperties();
  let kho = null;
  try { const id = props.getProperty('MKT_KHO_FOLDER_ID'); kho = id && DriveApp.getFolderById(id); } catch (err) { kho = null; }
  if (!kho) {
    kho = childFolder_(childFolder_(DriveApp.getFolderById(MKT_ROOT_FOLDER), 'Marketing Media'), 'Kho tư liệu');
    props.setProperty('MKT_KHO_FOLDER_ID', kho.getId());
  }
  let f = null;
  const all = kho.getFolders();
  while (all.hasNext()) { const x = all.next(); if (x.getName().indexOf(code) === 0) { f = x; break; } }
  if (!f) f = kho.createFolder(code + ' · ' + String(b.name || '').slice(0, 80));
  MKT_SUBS.forEach((s) => childFolder_(f, s));
  mktSave_({ items: [{ tab: 'Chiến dịch', id: code, cols: { 'Drive Folder ID': f.getId() } }] });
  return { id: f.getId(), url: f.getUrl(), name: f.getName() };
}

function mktAsk_(prompt, json) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('Chưa có khoá Claude API (Script properties → ANTHROPIC_API_KEY)');
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: PropertiesService.getScriptProperties().getProperty('ANTHROPIC_MODEL') || 'claude-sonnet-5-5', max_tokens: 3000,
      messages: [{ role: 'user', content: String(prompt).slice(0, 60000) + (json ? '\n\nChỉ trả về JSON hợp lệ, không giải thích, không bọc ```.' : '') }] }),
  });
  const j = JSON.parse(res.getContentText() || '{}');
  if (res.getResponseCode() >= 300) throw new Error('Claude API: ' + ((j.error && j.error.message) || res.getResponseCode()));
  const text = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim();
  if (!json) return text;
  const m = text.match(/[\[{][\s\S]*[\]}]/);
  return JSON.parse(m ? m[0] : text);
}
function mktAI_(b) {
  const r = mktAsk_(b.prompt || '', !!b.json);
  return { text: typeof r === 'string' ? r : '', json: typeof r === 'string' ? null : r };
}

/** Phân tích hằng ngày, chạy theo giờ (cài bằng caiLichMarketing). Ghi tab Báo cáo Marketing. */
function mktDaily() {
  const d = mkt_(); const t = d.tabs;
  const today = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
  const camps = t['Chiến dịch'].filter((c) => /Đang chạy|Chuẩn bị|Chờ chị duyệt/.test(c['Trạng thái'] || '')).map((c) => ({ ma: c['Mã chiến dịch'], ten: c['Chương trình'], trang_thai: c['Trạng thái'], ke_hoach: c['Đầu ra tháng'] }));
  const nd = t['Nội dung'].concat(t['Dựng video']).map((x) => ({ ma: x['Mã nội dung'] || x['Mã bản dựng'], cd: x['Mã chiến dịch'] || '', buoc: x['Bước (web)'] || x['Duyệt nội dung'] || x['Trạng thái'] || '' }));
  const late = d.tasks.filter((x) => x['Trạng thái'] !== 'Hoàn thành' && x['Hạn']).map((x) => x['Mã'] + ' ' + x['Công việc'] + ' · ' + x['Người làm'] + ' · hạn ' + x['Hạn']);
  const reqs = t['Yêu cầu các phòng'].filter((r) => /Mới|Đang xem/.test(r['Tình trạng'] || '')).map((r) => r['Phòng gửi'] + ': ' + r['Cần Marketing làm gì']);
  const text = mktAsk_('Bạn là trợ lý Phòng Marketing của Vườn Của Ngoại (khu vườn trải nghiệm ở Bình Dương). Viết báo cáo hằng ngày cho chị Thương, tiếng Việt, xưng em gọi chị, tối đa 12 dòng, 4 phần: 1) Hôm nay chị cần duyệt gì, 2) Chiến dịch nào thiếu so với kế hoạch, 3) Việc trễ, yêu cầu từ các phòng, 4) Đề xuất ngày mai. Chỉ dùng số liệu dưới đây, không bịa số.\n' + JSON.stringify({ ngay: today, chien_dich: camps, noi_dung: nd, viec: late, yeu_cau: reqs }), false);
  mktSave_({ items: [{ tab: 'Báo cáo Marketing', id: today, cols: { 'Chạy lúc': Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy') + ' (tự chạy)', 'Phân tích': text } }] });
  return text;
}
/** Chạy tay 1 lần: cài lịch phân tích hằng ngày lúc 7 giờ sáng. */
function caiLichMarketing() {
  ScriptApp.getProjectTriggers().filter((x) => x.getHandlerFunction() === 'mktDaily').forEach((x) => ScriptApp.deleteTrigger(x));
  ScriptApp.newTrigger('mktDaily').timeBased().everyDays(1).atHour(7).inTimezone('Asia/Ho_Chi_Minh').create();
}


/* ---------- Phòng Tài chính (12/2026): dự toán theo dự án, gắn dự án và cấu phần cho khoản thu chi ----------
 * Đọc: KeHoach (dự toán, mỗi dòng là một cấu phần thu/chi dự kiến), 06_DongTien (sổ chính thức), Nhập nhanh, AP/AR/TamUng, 04_TaiKhoan (không lấy số tài khoản).
 * Ghi: finPlan thêm/sửa/bỏ dòng KeHoach (không xoá dòng: bỏ thì Tình trạng web = Đã bỏ, Độ chắc chắn = Kịch bản);
 *      finTag chỉ ghi 2 ô Mã dự án, Danh mục của một khoản ở 06_DongTien hoặc Nhập nhanh. Không đụng ô công thức.
 */
const FIN_PLAN_TAB = 'KeHoach';
const FIN_PLAN_EXTRA = ['Tình trạng web', 'Cần chuẩn bị', 'Lịch sử sửa web'];
const FIN_SURE = ['Chắc chắn', 'Dự kiến', 'Kịch bản'];

function fin_() {
  const debt = (tab) => table_(IDS.FIN, tab, 4).filter((o) => o['Mã khoản']).map((o) => pick_(o, ['Mã khoản', 'Ngày ghi nhận', 'Loại khoản', 'Đối tác / người', 'Nội dung', 'Số gốc', 'Đã thu / trả', 'Còn theo sổ', 'Hạn xử lý', 'Tình trạng nguồn', 'Kiểm tra']));
  const out = {};
  out.plan = table_(IDS.FIN, FIN_PLAN_TAB, 4).filter((o) => o['Mã kế hoạch']).map((o) => pick_(o, ['Mã kế hoạch', 'Ngày dự kiến', 'Thu / Chi', 'Danh mục', 'Nội dung', 'Ngân sách / dự kiến', 'Tài khoản',
    'Mã booking / dự án', 'Độ chắc chắn', 'Mã thực chi/thu', 'Thực tế theo mã', 'Chênh lệch', 'Kiểm tra dự báo (tự)', 'Tình trạng web', 'Cần chuẩn bị']));
  out.ledger = table_(IDS.FIN, '06_DongTien', 4).filter((o) => o['Mã dòng tiền'] && o['Số tiền']).map((o) => pick_(o, ['Mã dòng tiền', 'Ngày', 'Nội dung', 'Thu / Chi', 'Số tiền', 'Mã tài khoản',
    'Loại nghiệp vụ', 'Đối tác / người', 'Mã khoản nợ', 'Mã booking', 'Link chứng từ', 'Trạng thái', 'Kiểm tra tự động', 'Danh mục', 'Trung tâm chi phí', 'Mã dự án']));
  out.quick = table_(IDS.FIN, 'Nhập nhanh', 4).filter((o) => o['Mã nhập']).map((o) => pick_(o, ['Mã nhập', 'Thời điểm nhập', 'Ngày giao dịch', 'Thu / Chi', 'Số tiền', 'Nội dung',
    'Mã dự án', 'Danh mục', 'Hình thức / tài khoản', 'Người nhập', 'Trạng thái', 'Mã dòng tiền 06']));
  out.ap = debt('AP_PhaiTra'); out.ar = debt('AR_PhaiThu'); out.tu = debt('TamUng');
  out.acc = table_(IDS.FIN, '04_TaiKhoan', 4).filter((o) => o['Mã tài khoản']).map((o) => pick_(o, ['Mã tài khoản', 'Tên sử dụng', 'Ngân hàng', 'Người đứng tên / giữ', 'Trạng thái',
    'Số dư theo sổ', 'Tiền thuộc VCN?', 'Loại tài khoản', 'Mục đích', 'Số dư đầu kỳ', 'Ngày đầu kỳ', 'Tổng thu', 'Tổng chi', 'Số dư đối chiếu', 'Ngày đối chiếu', 'Chênh lệch so sổ']));
  // Giá và vốn từng gói (Product OS · Gói & Combo, tiêu đề hàng 7): để tạm tính lời lỗ từng đoàn
  try {
    out.pkg = table_(IDS.PRODUCT, 'Gói & Combo', 7).filter((o) => o['Mã gói'] && o['Gói / combo']).map((o) => pick_(o, ['Mã gói', 'Gói / combo', 'ĐVT bán',
      'Vốn thấp / ĐVT', 'Vốn cao / ĐVT', 'Giá trường / đề nghị', 'Mốc giá thấp', 'Mốc giá cao']));
  } catch (err) { out.pkg = []; }
  return out;
}

function finPlanSheet_() {
  const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName(FIN_PLAN_TAB);
  if (!sh) throw new Error('Financial OS chưa có tab KeHoach');
  const idx = headerIndex_(sh, 4);
  FIN_PLAN_EXTRA.forEach((h) => { if (!idx[h]) { const c = sh.getLastColumn() + 1; sh.getRange(4, c).setValue(h).setFontWeight('bold'); idx[h] = c; } });
  return { sh, idx };
}
const finDate_ = (v) => { const m = String(v || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : ''; };

function finPlan_(b) {
  const op = String(b.op || '');
  if (['add', 'edit', 'drop'].indexOf(op) < 0) throw new Error('Thao tác dự toán không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const { sh, idx } = finPlanSheet_();
    const stamp = stampOf_(b) + ' · ' + (b.by || '');
    const setCells = (row, f) => {
      const map = { date: 'Ngày dự kiến', kind: 'Thu / Chi', cat: 'Danh mục', text: 'Nội dung', amount: 'Ngân sách / dự kiến', acc: 'Tài khoản', proj: 'Mã booking / dự án', sure: 'Độ chắc chắn', need: 'Cần chuẩn bị' };
      const changed = [];
      Object.keys(map).forEach((k) => {
        if (f[k] === undefined || !idx[map[k]]) return;
        const cell = sh.getRange(row, idx[map[k]]);
        if (cell.getFormula()) return;
        let v = f[k];
        if (k === 'kind' && ['Thu', 'Chi'].indexOf(v) < 0) throw new Error('Chọn Thu hoặc Chi');
        if (k === 'sure' && FIN_SURE.indexOf(v) < 0) v = 'Dự kiến';
        if (k === 'amount') { v = Number(String(v).replace(/[^\d]/g, '')) || 0; if (!v) throw new Error('Thiếu số tiền'); }
        else if (k === 'date') v = finDate_(v);
        else v = String(v).trim().slice(0, 1000);
        cell.setValue(v); changed.push(map[k]);
      });
      if (idx['Ngày dự kiến']) sh.getRange(row, idx['Ngày dự kiến']).setNumberFormat('dd/MM/yyyy');
      if (idx['Ngân sách / dự kiến']) sh.getRange(row, idx['Ngân sách / dự kiến']).setNumberFormat('#,##0');
      return changed;
    };
    const logTo = (row, what) => { const c = sh.getRange(row, idx['Lịch sử sửa web']); c.setValue([stamp + ' ' + what].concat(String(c.getDisplayValue()).split('\n').filter(String)).slice(0, 15).join('\n')); };
    if (op === 'add') {
      const w = webCode_(sh, idx['Mã kế hoạch'], 5, b, /^KH-\d{6}-\d{6}$/, 'KH-' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmmss'));
      if (w.dup) return { code: w.code, dup: true };
      if (!b.f || !b.f.text || !b.f.amount) throw new Error('Thiếu nội dung hoặc số tiền');
      const row = lastFilled_(sh, idx['Mã kế hoạch'], 5) + 1;
      if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
      sh.getRange(row, idx['Mã kế hoạch']).setValue(w.code);
      setCells(row, b.f);
      sh.getRange(row, idx['Tình trạng web']).setValue('Đang dùng');
      logTo(row, 'tạo trên web');
      return { code: w.code, row };
    }
    const row = rowByCode_(sh, idx, b.row, String(b.code || ''), 'Mã kế hoạch', 5);
    if (!row) throw new Error('Không tìm thấy dòng dự toán ' + b.code);
    if (op === 'drop') {
      sh.getRange(row, idx['Tình trạng web']).setValue('Đã bỏ');
      if (idx['Độ chắc chắn']) sh.getRange(row, idx['Độ chắc chắn']).setValue('Kịch bản');
      logTo(row, 'bỏ trên web' + (b.why ? ': ' + String(b.why).slice(0, 200) : ''));
      return { code: b.code, dropped: true };
    }
    const changed = setCells(row, b.f || {});
    if (b.f && b.f.restore) sh.getRange(row, idx['Tình trạng web']).setValue('Đang dùng');
    if (changed.length) logTo(row, 'sửa trên web: ' + changed.join(', '));
    return { code: b.code, changed };
  } finally { lock.releaseLock(); }
}

/**
 * Quỹ, tài khoản (04_TaiKhoan): chỉ ghi Số dư đầu kỳ, Ngày đầu kỳ (chốt số đầu), Số dư đối chiếu, Ngày đối chiếu (kiểm quỹ),
 * Người đứng tên / giữ; ghi thêm một dòng vào Ghi chú. Không đụng ô công thức (Tổng thu, Tổng chi, Số dư theo sổ, Chênh lệch).
 */
function finAcc_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName('04_TaiKhoan');
    const idx = headerIndex_(sh, 4);
    const row = rowByCode_(sh, idx, b.row, String(b.code || ''), 'Mã tài khoản', 5);
    if (!row) throw new Error('Không tìm thấy tài khoản ' + b.code);
    const changed = [];
    const put = (h, v) => {
      if (v === undefined || !idx[h]) return;
      const cell = sh.getRange(row, idx[h]);
      if (cell.getFormula()) return;
      cell.setValue(v); changed.push(h);
    };
    const n = (v) => v === '' || v === null ? '' : Number(String(v).replace(/[^\d-]/g, '')) || 0;
    if (b.open !== undefined) put('Số dư đầu kỳ', n(b.open));
    if (b.openDate !== undefined) put('Ngày đầu kỳ', finDate_(b.openDate) || '');
    if (b.check !== undefined) put('Số dư đối chiếu', n(b.check));
    if (b.checkDate !== undefined) put('Ngày đối chiếu', finDate_(b.checkDate) || '');
    if (b.holder !== undefined) put('Người đứng tên / giữ', String(b.holder).slice(0, 80));
    if (changed.length && idx['Ghi chú']) {
      const c = sh.getRange(row, idx['Ghi chú']);
      const line = stampOf_(b) + ' web ' + (b.by || '') + ': ' + changed.join(', ') + (b.note ? ' · ' + String(b.note).slice(0, 200) : '');
      c.setValue([String(c.getValue() || ''), line].filter(Boolean).join('\n'));
    }
    return { code: b.code, changed };
  } finally { lock.releaseLock(); }
}

/** Gắn Mã dự án, Danh mục cho một khoản đã có (06_DongTien theo Mã dòng tiền, Nhập nhanh theo Mã nhập). */
function finTag_(b) {
  const src = b.src === 'quick' ? { tab: 'Nhập nhanh', key: 'Mã nhập' } : b.src === 'ledger' ? { tab: '06_DongTien', key: 'Mã dòng tiền' } : null;
  if (!src) throw new Error('Nguồn không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FIN).getSheetByName(src.tab);
    const idx = headerIndex_(sh, 4);
    const row = rowByCode_(sh, idx, b.row, String(b.code || ''), src.key, 5);
    if (!row) throw new Error('Không tìm thấy ' + b.code + ' trong ' + src.tab);
    const changed = [];
    [['proj', 'Mã dự án'], ['cat', 'Danh mục']].forEach(([k, h]) => {
      if (b[k] === undefined || !idx[h]) return;
      const cell = sh.getRange(row, idx[h]);
      if (cell.getFormula()) return;
      const v = String(b[k]).trim().slice(0, 80);
      if (cell.getDisplayValue() !== v) { cell.setValue(v); changed.push(h); }
    });
    return { code: b.code, changed };
  } finally { lock.releaseLock(); }
}

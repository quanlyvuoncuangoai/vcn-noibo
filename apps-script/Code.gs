/**
 * VCN Nội bộ · API
 * Apps Script đứng cạnh các OS trên Google Sheets, trả JSON cho noibo.vuoncuangoai.com.
 * Triển khai: Deploy → Web app → Execute as: Me · Who has access: Anyone.
 * Bảo vệ bằng khoá bí mật: Project Settings → Script properties → API_KEY.
 * Chỉ đọc, trừ 2 thao tác ghi: cập nhật task và nhập nhanh thu chi.
 */

const IDS = {
  SALES: '1DpPzYJsEtpEmTt31-FygK5CbzsD8qoVsQ6UlEqaZw7g',
  TASK: '1mg4gyCZ2GtAM0qPh2VRbarT777HjBY8k8R1nAKLaYuY',
  STRAT: '1g1CBB5bW-XRzz4LMAOZchw2-w5eqjiw5M7Y0EUawMmA',
  FIN: '1VHsNAKg87wtW_21ty-R6WDT-bZH8D1V3JhpTzQIFoL4',
  OPS: '1RWi0NuqUCgtLEJCVQdOGfjjaRw12zLpXwzfgW5-Erc8',
  FEEDBACK: '1a44HE863B88UlVAGDsHw93N6Iy7YIcSR6nvlJCA_4Vk', // VCN Nội bộ · Góp ý hệ thống
};

const TASK_STATUS = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại', 'Đã hủy'];

function doGet(e) {
  return handle_(e, () => {
    const what = (e.parameter.what || 'all').split(',');
    const out = { updated: new Date().toISOString() };
    const want = (k) => what.includes('all') || what.includes(k);
    if (want('pipeline')) out.pipeline = pipeline_();
    if (want('bookings')) out.bookings = bookings_();
    if (want('walkins')) out.walkins = walkins_();
    if (want('areas')) out.areas = areas_();
    if (want('care')) out.care = care_();
    if (want('garden')) out.garden = garden_();
    if (want('tasks')) out.tasks = tasks_();
    if (want('projects')) out.projects = projects_();
    if (want('quick')) out.quick = quick_();
    if (want('feedback')) out.feedback = feedback_();
    if (want('requests')) out.requests = requests_();
    return out;
  });
}

function doPost(e) {
  return handle_(e, () => {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action === 'updateTask') return updateTask_(body);
    if (body.action === 'quickEntry') return quickEntry_(body);
    if (body.action === 'feedback') return addFeedback_(body);
    if (body.action === 'request') return addRequest_(body);
    if (body.action === 'decide') return decideRequest_(body);
    if (body.action === 'paid') return markPaid_(body);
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
  return table_(IDS.SALES, 'Sales Pipeline', 5)
    .filter((o) => o['Opportunity ID'] || o['Khách hàng'])
    .map((o) => pick_(o, ['Opportunity ID', 'Khách hàng', 'Phân khúc', 'Tỉnh / thành', 'Nhu cầu / chương trình',
      'Số khách dự kiến', 'Giá trị dự kiến', 'Giai đoạn', 'Phụ trách', 'Hành động tiếp', 'Ngày hành động',
      'Ngày dự kiến chốt', 'Nguồn', 'Ghi chú']));
}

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
      'Món đặt trước', 'Tổng', 'Cọc', 'Đã trả', 'Còn lại', 'Thanh toán', 'Trạng thái', 'Check-in lúc', 'Ghi chú khách', 'Nguồn']));
}

/** Khu vực và sự cố từ Operation OS · Hạng mục & sự cố. */
function areas_() {
  const items = table_(IDS.OPS, 'Hạng mục & sự cố', 6, 1, 13)
    .filter((o) => o['Operation ID'] && o['Tên hạng mục'])
    .map((o) => pick_(o, ['Operation ID', 'Nhóm hạng mục', 'Tên hạng mục', 'Khu vực', 'Tình trạng', 'Vấn đề hiện tại',
      'Ưu tiên', 'Lần kiểm gần nhất', 'Ghi chú', 'Người phụ trách · từ People']));
  const issues = table_(IDS.OPS, 'Hạng mục & sự cố', 6, 14, 16)
    .filter((o) => o['Issue ID'])
    .map((o) => ({ id: o['Issue ID'], op: o['Operation ID'], text: o['Vấn đề hoặc điểm cần xác minh'] }));
  return { items, issues };
}

function care_() {
  return table_(IDS.SALES, 'Customer Success', 5)
    .filter((o) => o['Customer ID'] && o['Trạng thái follow-up'] !== 'Đã xong')
    .map((o) => pick_(o, ['Customer ID', 'Tên đơn vị', 'Loại khách', 'SĐT ưu tiên', 'Số lần đặt thật',
      'Ngày đến gần nhất', 'Số khách gần nhất', 'Phụ trách', 'Trạng thái follow-up', 'Ngày follow tiếp',
      'Hành động tiếp']));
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
  return table_(IDS.TASK, 'Giao việc', 5)
    .filter((o) => o['Mã công việc'] && !/Ẩn khỏi/.test(o['Trạng thái nguồn'] || ''))
    .map((o) => pick_(o, ['Mã công việc', 'Công việc', 'Nhóm công việc', 'Người phụ trách', 'Người giao việc',
      'Ngày bắt đầu', 'Deadline', 'Mức độ ưu tiên', 'Kết quả cần đạt', 'Trạng thái', 'Báo cáo kết quả', 'Hình ảnh / bằng chứng', 'Cập nhật lúc']));
}

function projects_() {
  return table_(IDS.STRAT, 'Dự án chiến lược', 6)
    .filter((o) => o['Project ID'] && o['Tên dự án chiến lược'])
    .map((o) => pick_(o, ['Năm kế hoạch', 'Project ID', 'Tên dự án chiến lược', 'Mục đích và đầu ra', 'KPI',
      'Mức mục tiêu', 'Kết quả thực tế', 'Bắt đầu dự kiến', 'Kết thúc dự kiến', 'Trạng thái kế hoạch',
      'Bộ phận đã phân công']));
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

function headerIndex_(sh, headerRow) {
  const head = sh.getRange(headerRow, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map((h) => String(h).trim());
  const idx = {};
  head.forEach((h, i) => { if (h && idx[h] === undefined) idx[h] = i + 1; });
  return idx;
}

function updateTask_(b) {
  if (!TASK_STATUS.includes(b.status)) throw new Error('Trạng thái không hợp lệ');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.TASK).getSheetByName('Giao việc');
    const idx = headerIndex_(sh, 5);
    const row = Number(b.row);
    const code = sh.getRange(row, idx['Mã công việc']).getDisplayValue();
    if (!row || row < 6 || code !== b.code) throw new Error('Không tìm thấy công việc ' + b.code);
    if (b.mustOwn) {
      const who = sh.getRange(row, idx['Người phụ trách']).getDisplayValue().toLowerCase();
      const last = String(b.mustOwn).trim().split(/\s+/).pop().toLowerCase();
      if (!last || who.indexOf(last) < 0) throw new Error('Việc này không phải của bạn');
    }
    sh.getRange(row, idx['Trạng thái']).setValue(b.status);
    if (b.report !== undefined && b.report !== null) {
      sh.getRange(row, idx['Báo cáo kết quả']).setValue(String(b.report).slice(0, 2000));
    }
    const links = saveFiles_(b.files, code);
    if (links.length && idx['Hình ảnh / bằng chứng']) {
      const cell = sh.getRange(row, idx['Hình ảnh / bằng chứng']);
      const old = cell.getDisplayValue();
      cell.setValue([old].concat(links).filter(String).join('\n'));
    }
    if (idx['Cập nhật lúc']) {
      sh.getRange(row, idx['Cập nhật lúc']).setValue(
        Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm') + ' · ' + (b.by || 'noibo'));
    }
    return { code, status: b.status, files: links };
  } finally {
    lock.releaseLock();
  }
}

/** Lưu file đính kèm báo cáo task vào thư mục Drive "VCN Nội bộ · Bằng chứng task". Trả danh sách link. */
function saveFiles_(files, code, folderName, propKey) {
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
  const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmm');
  return files.slice(0, 5).map((f) => {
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
    const code = 'NN-' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmmss');
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã nhập', code);
    set('Thời điểm nhập', Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'));
    set('Ngày giao dịch', b.date || Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy'));
    set('Thu / Chi', b.type);
    set('Số tiền', amount);
    set('Nội dung', String(b.content).slice(0, 500));
    set('Mã dự án', b.project || '');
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
    .map((o) => pick_(o, ['Mã góp ý', 'Thời điểm', 'Người gửi', 'Vai trò', 'Hệ thống', 'Loại', 'Nội dung', 'Mức độ',
      'Trạng thái', 'Phản hồi / cách xử lý', 'Ngày xử lý']));
}

function addFeedback_(b) {
  if (!b.content || String(b.content).trim().length < 3) throw new Error('Viết nội dung góp ý giúp nha');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.openById(IDS.FEEDBACK).getSheetByName('Góp ý');
    const idx = headerIndex_(sh, 1);
    const now = new Date();
    const code = 'GY-' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyMMdd-HHmmss');
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã góp ý', code);
    set('Thời điểm', Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'));
    set('Người gửi', b.by || '');
    set('Vai trò', b.role || '');
    set('Hệ thống', String(b.system || 'Khác').slice(0, 80));
    set('Loại', String(b.kind || 'Đề xuất').slice(0, 40));
    set('Nội dung', String(b.content).slice(0, 3000));
    set('Mức độ', String(b.level || 'Bình thường').slice(0, 20));
    set('Trạng thái', 'Mới');
    sh.appendRow(row);
    return { code };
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
    const code = prefix + '_' + Utilities.formatDate(now, tz, 'yyyyMMdd_HHmmss');
    const links = saveFiles_(b.files, code, 'VCN Nội bộ · Chứng từ đề nghị chi', 'REQ_FOLDER_ID');
    let content = String(b.content).slice(0, 1500);
    if (b.type === 'Sửa phiếu') content = 'Đề nghị sửa ' + b.original + ': ' + content;
    if (!idx['Loại phiếu'] && b.type !== 'Đề nghị chi') content = '[' + b.type + '] ' + content;
    const row = new Array(sh.getLastColumn()).fill('');
    const set = (k, v) => { if (idx[k]) row[idx[k] - 1] = v; };
    set('Mã yêu cầu', code);
    set('Ngày yêu cầu', Utilities.formatDate(now, tz, 'dd/MM/yyyy'));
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
    sh.getRange(r, idx['Ngày quyết định']).setValue(Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy'));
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
    if (idx['Ngày thanh toán']) sh.getRange(r, idx['Ngày thanh toán']).setValue(Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm') + ' · ' + (b.by || '') + (b.method ? ' · ' + b.method : ''));
    return { code: b.code, paid: true };
  } finally {
    lock.releaseLock();
  }
}

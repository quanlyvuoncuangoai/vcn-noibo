{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vnd = (n) => Math.round(+n || 0).toLocaleString('vi-VN') + ' đ';
const T0 = new Date(); T0.setHours(0, 0, 0, 0);
const addD = (n) => { const d = new Date(T0); d.setDate(d.getDate() + n); return d; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dd = (s) => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}`; };
const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const diff = (s) => s ? Math.round((pd(s) - T0) / 864e5) : null;
const rel = (s) => { const n = diff(s); if (n === null) return ''; if (n === 0) return 'hôm nay'; if (n === 1) return 'ngày mai'; if (n === -1) return 'hôm qua'; return n > 0 ? `còn ${n} ngày` : `trễ ${-n} ngày`; };
const D = (n) => iso(addD(n));
const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();

/* ===== DANH MỤC CHỈNH ĐƯỢC (mặc định lấy từ các OS) ===== */
const CFG0 = {
  rules: [
    { k: 'disc', l: 'Chiết khấu thêm Sale tự quyết, dưới (%)', v: 8, src: 'Phạm vi quyền Sale mục 2' },
    { k: 'maxOffers', l: 'Số ưu đãi Sale tự cộng tối đa', v: 2, src: 'Phạm vi quyền Sale mục 3' },
    { k: 'floor', l: 'Giá sàn = giá vốn ÷', v: 0.7, src: 'Mục 6: biên tối thiểu 30%' },
    { k: 'target', l: 'Giá mục tiêu = giá vốn ÷', v: 0.6, src: 'Mục 6: biên mục tiêu 40%' },
    { k: 'hold', l: 'Giữ ngày chưa cọc tối đa (ngày)', v: 3, src: 'Mục 7' },
    { k: 'deposit', l: 'Cọc (%)', v: 30, src: 'Nhật ký booking: cọc 30%' },
    { k: 'ref', l: 'Phí giới thiệu từ 30 bé (%)', v: 8, src: 'Báo giá trường · Ưu đãi & giới thiệu' },
    { k: 'cap', l: 'Sức chứa một ngày (khách)', v: 300, src: 'Tạm, chờ Vận hành Vườn ghi Khách tối đa' },
    { k: 'perGroup', l: 'Số bé mỗi nhóm / 1 hoạt náo viên', v: 10, src: 'Product OS · Gói & Combo' },
    { k: 'vat', l: 'Thuế VAT (%), giá đã gồm thuế', v: 8, src: 'Chưa có nguồn, chị chốt' },
    { k: 'mealFree', l: 'Cứ bao nhiêu bé tặng 1 suất thầy cô', v: 20, src: 'Ưu đãi & giới thiệu' },
  ],
  programs: [
    { code: 'VCN-CT-NDN-01', name: 'Nông Dân Nhí', time: 'Cả ngày · 8:00–15:00', perks: 'Trưa, Hội vui, 1 workshop mang về', p30: 259000, p50: 249000, p80: 239000, p120: 229000, lo: 93654, hi: 138763, color: '#3d7a4a', nodisc: '' },
    { code: 'VCN-CT-NQN-01', name: 'Nếp Quê Cùng Ngoại', time: 'Cả ngày · 8:00–15:00', perks: 'Trưa, bánh ít, tranh hạt gạo', p30: 289000, p50: 279000, p80: 269000, p120: 259000, lo: 97607, hi: 141622, color: '#a86a00', nodisc: '' },
    { code: 'VCN-CT-NNA-01', name: 'Nghệ Nhân Nhí tại Vườn', time: 'Cả ngày · 8:00–15:00', perks: 'Trưa, làm gốm', p30: 319000, p50: 299000, p80: 289000, p120: 279000, lo: 107318, hi: 163465, color: '#6e2b2b', nodisc: '' },
    { code: 'VCN-CT-NNA-02', name: 'Nghệ Nhân Nhí · Lò lu', time: 'Cả ngày, có tuyến Tương Bình Hiệp', perks: 'Trưa, tham quan lò lu', p30: 379000, p50: 369000, p80: 359000, p120: 349000, lo: 91750, hi: 181860, color: '#8f3a36', nodisc: '' },
    { code: 'VCN-CT-NNA-03', name: 'Nghệ Nhân Nhí · Sơn mài', time: 'Cả ngày, có tuyến Tương Bình Hiệp', perks: 'Trưa, làm sơn mài', p30: 459000, p50: 439000, p80: 419000, p120: 399000, lo: 231750, hi: 321860, color: '#2c5b86', nodisc: 'Không chiết khấu, không ưu đãi tới khi chị và đối tác chốt' },
    { code: 'VCN-CT-TRE-01', name: 'Hành trình Tre Xanh', time: 'Cả ngày', perks: 'Trưa, tuyến tre', p30: 389000, p50: 379000, p80: 369000, p120: 359000, lo: 91750, hi: 181860, color: '#5a7d2a', nodisc: '' },
  ],
  acts: [
    { name: 'Đón đoàn, đồ bà ba, khởi động', min: 30, lo: 3000, hi: 5000, hnv: 'Có' },
    { name: 'Chăm và thu hoạch rau', min: 45, lo: 6000, hi: 9000, hnv: 'Có' },
    { name: 'Cho gà vịt ăn', min: 30, lo: 2000, hi: 3000, hnv: 'Có' },
    { name: 'Lụm trứng', min: 20, lo: 4000, hi: 6000, hnv: 'Có' },
    { name: 'Bắt cá nông', min: 45, lo: 8000, hi: 12000, hnv: 'Có' },
    { name: 'Trò chơi đồng quê', min: 40, lo: 1000, hi: 2000, hnv: 'Có' },
    { name: 'Ăn trưa, nghỉ trưa', min: 120, lo: 35000, hi: 45000, hnv: 'Không' },
    { name: 'Kẹo bông gòn', min: 20, lo: 3000, hi: 4000, hnv: 'Không' },
    { name: 'Workshop chậu rau mang về', min: 40, lo: 12000, hi: 16000, hnv: 'Có' },
    { name: 'Vẽ túi', min: 40, lo: 5000, hi: 7000, hnv: 'Có' },
    { name: 'Làm bánh ít', min: 45, lo: 9000, hi: 12000, hnv: 'Có' },
    { name: 'Làm gốm', min: 60, lo: 15000, hi: 22000, hnv: 'Có' },
    { name: 'Tổng kết', min: 15, lo: 0, hi: 0, hnv: 'Có' },
  ],
  hnvCost: [{ k: 'Công 1 hoạt náo viên / ngày', v: 350000 }],
  kidMeals: [{ name: 'Đùi gà vàng ươm' }, { name: 'Trứng cút tí hon' }, { name: 'Gà thơm bếp Ngoại' }, { name: 'Sườn kho của Ngoại' }, { name: 'Tôm rim tí tách' }],
  adultMeals: [{ name: 'Thịt kho trứng', price: 69000, cost: 38000 }, { name: 'Thịt kho mắm ruốc', price: 69000, cost: 38000 }, { name: 'Cá nục kho', price: 69000, cost: 36000 }],
  services: [
    { name: 'Xe 16 chỗ', unit: 'chuyến', price: 1600000, cost: 1600000 },
    { name: 'Xe 29 chỗ', unit: 'chuyến', price: 2200000, cost: 2200000 },
    { name: 'Ăn xế thêm', unit: 'bé', price: 15000, cost: 8000 },
    { name: 'Nước uống thêm', unit: 'bé', price: 5000, cost: 2500 },
    { name: 'Team chụp ảnh', unit: 'buổi', price: 800000, cost: 500000 },
    { name: 'Video kỷ niệm / flycam', unit: 'buổi', price: 1200000, cost: 800000 },
    { name: 'Quà lưu niệm nhỏ cho bé', unit: 'bé', price: 20000, cost: 12000 },
  ],
  offers: [
    { code: 'BE-GAP-LAI', name: 'Bé gặp lại Ngoại', kind: 'Giảm mỗi bé (đ)', val: 10000, who: 'Khách quay lại', prog: '', from: '', to: '', minKids: 0, stack: 'Có', need: 'Sale tự áp', state: 'Đang chạy' },
    { code: 'T12-TREXANH', name: 'Hành trình Tre Xanh tháng 12', kind: 'Giảm %', val: 20, who: 'Tất cả', prog: 'VCN-CT-TRE-01', from: '2026-12-01', to: '2026-12-31', minKids: 0, stack: 'Không', need: 'Cần chị duyệt', state: 'Đang chạy' },
    { code: 'TANG-SUAT-CO', name: 'Tặng suất ăn thầy cô', kind: 'Tặng suất cô', val: 1, who: 'Tất cả', prog: '', from: '', to: '', minKids: 20, stack: 'Có', need: 'Sale tự áp', state: 'Đang chạy' },
    { code: 'T12-DONGHANH', name: 'Đồng hành cùng trường', kind: 'Giảm %', val: 5, who: 'Khách quay lại', prog: '', from: '2026-12-01', to: '2026-12-31', minKids: 0, stack: 'Có', need: 'Cần chị duyệt', state: 'Chưa duyệt' },
    { code: 'T12-QUAVELOP', name: 'Ngoại gửi quà về lớp', kind: 'Quà', val: 0, who: 'Tất cả', prog: '', from: '2026-12-01', to: '2026-12-31', minKids: 0, stack: 'Có', need: 'Cần chị duyệt', state: 'Chưa duyệt' },
  ],
  stagesDoan: [
    { name: 'Chưa liên hệ', os: 'Sales Pipeline · Giai đoạn = Mới', tone: '', next: 'Gọi làm quen, hỏi đầu mối', due: 1, btns: 'Gọi làm quen=contact; Hẹn gặp=meet' },
    { name: 'Đang tư vấn', os: 'Giai đoạn = Đã liên hệ', tone: 'blue', next: 'Gửi chương trình phù hợp', due: 2, btns: 'Ghi kết quả gọi=contact; Đã gửi chương trình=st:Đã gửi chương trình; Hẹn gặp=meet' },
    { name: 'Đã gửi chương trình', os: 'Giai đoạn = Đã xác định nhu cầu (cần chị chốt đổi tên)', tone: 'blue', next: 'Hỏi trường chọn chương trình nào', due: 3, btns: 'Ghi trường trả lời=contact; Hẹn gặp=meet; Lập báo giá=quote' },
    { name: 'Đã hẹn gặp', os: 'CHƯA CÓ trong _DanhMuc, cần thêm', tone: 'blue', next: 'Chuẩn bị tài liệu, đi gặp trường', due: 0, btns: 'Ghi kết quả gặp=contact; Lập báo giá=quote' },
    { name: 'Đã gửi báo giá', os: 'Giai đoạn = Đã gửi báo giá', tone: 'amber', next: 'Hỏi trường phản hồi báo giá', due: 3, btns: 'Ghi trường phản hồi=contact; Sửa báo giá=quote; Trường đã chốt=close' },
    { name: 'Đang thương lượng', os: 'Giai đoạn = Đang thương lượng', tone: 'amber', next: 'Trả lời đề nghị của trường (kiểm quyền giảm)', due: 1, btns: 'Xin chị duyệt giảm=boss; Sửa báo giá=quote; Trường đã chốt=close' },
    { name: 'Đồng ý đặt đoàn', os: 'Giai đoạn = Đã thắng', tone: 'green', next: 'CHECKLIST CHỐT ĐOÀN', due: 0, btns: 'Giữ chỗ=booking; Phiếu cọc=deposit; Hợp đồng=contract' },
    { name: 'Cần chăm sóc lại', os: 'Customer Success · Trạng thái follow-up = Cần follow', tone: 'brand', next: 'Gọi hỏi thăm, mời quay lại', due: 7, btns: 'Gọi hỏi thăm=contact; Hẹn lại=follow; Lập báo giá mới=quote' },
    { name: 'Không tiếp tục', os: 'Giai đoạn = Đã mất', tone: 'red', next: '', due: 0, btns: 'Mở lại=st:Cần chăm sóc lại' },
  ],
  stagesLe: [
    { name: 'Khách hỏi thông tin', os: 'Yêu cầu website / tin nhắn, chưa có đơn', tone: 'blue', btns: 'Ghi đã trả lời=contact; Nhập booking=booking' }, { name: 'Đã đặt, chờ cọc', os: 'Đặt vé Web · Thanh toán = Chưa cọc', tone: 'amber', btns: 'Ghi đã nhắc cọc=contact; Phiếu cọc=deposit' }, { name: 'Đã đặt, đã cọc', os: 'Đặt vé Web · Thanh toán = Đã cọc', tone: 'green', btns: 'Nhắn nhắc lịch=contact' },
    { name: 'Đã đến Vườn', os: 'Đặt vé Web · có Check-in lúc', tone: 'brand', btns: 'Xin góp ý=contact; Hẹn mời lại=follow' }, { name: 'Cần hỗ trợ', os: 'Khiếu nại & phản hồi (loại hỗ trợ, cần thêm cột Loại)', tone: 'amber', btns: 'Ghi đã hỗ trợ=contact; Chuyển cho chị=boss' },
    { name: 'Khiếu nại', os: 'Khiếu nại & phản hồi', tone: 'red', btns: 'Ghi đã gọi xin lỗi=contact; Chuyển cho chị=boss' }, { name: 'Cần chăm sóc lại', os: 'Khách lẻ · lịch gọi chăm sóc', tone: 'brand', btns: 'Gọi hỏi thăm=contact; Hẹn lại=follow' },
  ],
  bookState: [
    { k: 'yc', name: 'Yêu cầu đặt chỗ', os: 'Yêu cầu website, chưa vào Booking Calendar' }, { k: 'giu', name: 'Giữ chỗ tạm (chờ cọc)', os: 'Giai đoạn booking = Giữ chỗ / Chờ cọc' },
    { k: 'xn', name: 'Đã xác nhận (đã cọc)', os: 'Giai đoạn booking = Đã cọc / Đã xác nhận' }, { k: 'huy', name: 'Đã hủy', os: 'Giai đoạn booking = Hủy' }, { k: 'xong', name: 'Đã hoàn thành', os: 'Giai đoạn booking = Đã thực hiện' },
  ],
  ticketStates: [{ name: 'Mới tiếp nhận', os: 'CS trạng thái = Mới' }, { name: 'AI đang xử lý', os: 'Cần thêm' }, { name: 'Chờ nhân viên', os: 'Cần thêm' }, { name: 'Nhân viên đang xử lý', os: 'CS trạng thái = Đang xử lý' }, { name: 'Chờ phản hồi của khách', os: 'CS trạng thái = Chờ khách' }, { name: 'Chờ quản lý duyệt', os: 'Cần thêm' }, { name: 'Đã giải quyết', os: 'Cần thêm' }, { name: 'Đã đóng', os: 'CS trạng thái = Đã đóng' }],
  handoff: [
    { name: 'Khách muốn đặt vé nhưng chưa hoàn tất', pri: 'Cao', hrs: 2 }, { name: 'Khách yêu cầu đổi lịch', pri: 'Vừa', hrs: 4 }, { name: 'Khách hỏi ngoài phạm vi tư vấn', pri: 'Vừa', hrs: 8 },
    { name: 'Khách cần ưu đãi đặc biệt', pri: 'Vừa', hrs: 8 }, { name: 'Khách phàn nàn hoặc khiếu nại', pri: 'Cao', hrs: 24 }, { name: 'Khách yêu cầu hoàn tiền', pri: 'Cao', hrs: 24 },
    { name: 'Khách gặp vấn đề thanh toán', pri: 'Cao', hrs: 2 }, { name: 'Yêu cầu đặc biệt về trải nghiệm', pri: 'Vừa', hrs: 24 }, { name: 'An toàn hoặc cần quản lý quyết', pri: 'Khẩn', hrs: 0 },
  ],
  channels: [{ name: 'Website' }, { name: 'Điện thoại' }, { name: 'Zalo' }, { name: 'Facebook' }, { name: 'TikTok' }, { name: 'Tại quầy' }, { name: 'AI Customer Service' }],
  workflows: [
    { id: 'WF-1', name: 'Trường, đoàn đã chốt', when: 'Đồng ý đặt đoàn', mode: 'checklist', steps: [{ t: 'Gửi hợp đồng và phiếu cọc cho trường', due: 0, who: 'Người phụ trách' }, { t: 'Trường chuyển cọc, Tài chính xác nhận', due: 3, who: 'Người phụ trách' }, { t: 'Gửi chính sách, hướng dẫn và welcome pack cho trường', due: 3, who: 'Người phụ trách' }, { t: 'Báo Điều hành sĩ số, món, dị ứng (chốt lại D-3)', due: 5, who: 'Người phụ trách' }] },
    { id: 'WF-2', name: 'Khách lẻ đã đến Vườn', when: 'Đã đến Vườn', mode: 'tasks', steps: [{ t: 'Nhắn cảm ơn, xin góp ý và đánh giá', due: 1, who: 'Người phụ trách' }] },
    { id: 'WF-3', name: 'Khách cần chăm sóc lại', when: 'Cần chăm sóc lại', mode: 'tasks', steps: [{ t: 'Gửi lịch mùa mới, mời quay lại', due: 7, who: 'Người phụ trách' }] },
    { id: 'WF-4', name: 'Sale báo đã nhận cọc', when: 'Sale báo đã nhận cọc', mode: 'tasks', steps: [{ t: 'Đối soát cọc, ghi Financial OS', due: 1, who: 'Chị (Tài chính)' }] },
  ],
  metrics: [
    { k: 'mine', l: 'Khách phụ trách', d: 'Khách đang giao cho Sale, trừ khách đã dừng', ic: '👥', c: 'c1' },
    { k: 'contact', l: 'Cần liên hệ', d: 'Việc gọi, nhắn khách đến hạn hôm nay hoặc đã quá hạn', ic: '📞', c: 'c2' },
    { k: 'work', l: 'Công việc cần làm', d: 'Mọi việc đang mở, xếp theo từng người', ic: '✅', c: 'c3' },
    { k: 'quote', l: 'Báo giá cần xử lý', d: 'Bản nháp, chờ chị duyệt, hoặc gửi 3 ngày chưa trả lời', ic: '🧾', c: 'c4' },
    { k: 'book', l: 'Booking sắp tới', d: 'Khách đến trong 14 ngày tới', ic: '📅', c: 'c5' },
    { k: 'nodep', l: 'Đơn chờ cọc', d: 'Đang giữ chỗ, chưa có cọc', ic: '💰', c: 'c6' },
    { k: 'web', l: 'Yêu cầu website', d: 'Khách gửi từ website, có lỗi hoặc chưa ai xử lý', ic: '🌐', c: 'c7' },
    { k: 'appr', l: 'Cần chị phê duyệt', d: 'Vượt quyền Sale: giảm từ 8%, dưới 30 bé, hoàn tiền', ic: '✍️', c: 'c8' },
    { k: 'issue', l: 'Vấn đề khách', d: 'Hỗ trợ, khiếu nại từ CS và AI đổ về', ic: '⚠️', c: 'c9' },
  ],

  custTypes: [
    { name: 'Trường mầm non', price: 'Theo bé', tpl: 'Trường' }, { name: 'Trường tiểu học', price: 'Theo bé', tpl: 'Trường' }, { name: 'Trung tâm, CLB kỹ năng', price: 'Theo bé', tpl: 'Trường' },
    { name: 'Công ty, doanh nghiệp', price: 'Theo người', tpl: 'Người lớn' }, { name: 'Đoàn người lớn (hội nhóm)', price: 'Theo người', tpl: 'Người lớn' }, { name: 'Đoàn khách nước ngoài', price: 'Theo người', tpl: 'Nước ngoài' },
    { name: 'Công ty lữ hành, agency', price: 'Theo người, có hoa hồng', tpl: 'Người lớn' },
  ],
  closeChecklist: [
    { name: 'Gửi hợp đồng và phiếu cọc cho trường', dept: 'Sale' }, { name: 'Trường chuyển cọc, Tài chính xác nhận', dept: 'Sale' },
    { name: 'Gửi chính sách, hướng dẫn và welcome pack cho trường', dept: 'Sale' }, { name: 'Báo Điều hành sĩ số, món, dị ứng (chốt lại D-3)', dept: 'Sale' },
  ],
  leProducts: [{ name: 'Vé lẻ (người lớn, trẻ em)', note: 'Giá theo bảng vé web' }, { name: 'Combo Gia đình 2+1', note: '' }, { name: 'Combo Gia đình 2+2', note: '' }, { name: 'Combo Ẩm thực 1', note: '' }, { name: 'Vé nhóm từ 10 người', note: '' }, { name: 'Vé Tết', note: 'Không giảm, không cộng ưu đãi' }],
  products: [{ name: 'Chậu rau mầm mang về', price: 45000, ch: 'Tại Vườn, TikTok' }, { name: 'Bánh tráng Ngoại làm', price: 60000, ch: 'TikTok, Shopee' }, { name: 'Mứt dừa non', price: 85000, ch: 'Tại Vườn, TikTok' }, { name: 'Giỏ quà nông sản', price: 250000, ch: 'Tại Vườn, Zalo' }],
  salesTeam: [{ name: 'Ngọc', area: 'Thuận An, Dĩ An, TP. Thủ Đức', kinds: 'Mầm non, Tiểu học' }, { name: 'Sale B', area: 'Thủ Dầu Một, Bến Cát, Tân Uyên', kinds: 'Mầm non, Trung tâm, Công ty' }],
  actions: [
    { k: 'contact', name: 'Ghi nhận liên hệ' }, { k: 'meet', name: 'Đặt lịch hẹn' }, { k: 'quote', name: 'Tạo báo giá' }, { k: 'close', name: 'Trường đã chốt' },
    { k: 'booking', name: 'Giữ chỗ' }, { k: 'contract', name: 'Hồ sơ hợp đồng' }, { k: 'deposit', name: 'Phiếu đặt cọc' }, { k: 'boss', name: 'Chuyển cho chị' },
  ],
  autoTasks: [
    { name: 'Khách đã đến Vườn', when: 'Đã đến Vườn', task: 'Nhắn cảm ơn, xin góp ý và đánh giá', dept: 'Sale', due: 1 },
    { name: 'Đoàn cần chăm sóc lại', when: 'Cần chăm sóc lại', task: 'Gửi lịch mùa mới, mời quay lại', dept: 'Sale', due: 7 },
    { name: 'Có khách mới được phân bổ', task: 'Gọi làm quen khách mới', dept: 'Sale', due: 1 }, { name: 'Có lịch hẹn với khách', task: 'Chuẩn bị và gặp khách', dept: 'Sale', due: 0 },
    { name: 'Đổi tình trạng khách', task: 'Theo cột "Việc tự tạo" ở bảng tình trạng', dept: 'Sale', due: 0 }, { name: 'Báo giá đã gửi khách', task: 'Hỏi trường phản hồi báo giá', dept: 'Sale', due: 3 },
    { name: 'Trường đã chốt', task: 'Một việc "Chốt đoàn" kèm checklist', dept: 'Sale', due: 0 }, { name: 'Giữ chỗ chưa cọc', task: 'Nhắc cọc trước khi hết giữ chỗ', dept: 'Sale', due: 2 },
    { name: 'Sale báo đã nhận cọc', task: 'Đối soát cọc, ghi Financial OS', dept: 'Tài chính', due: 1 }, { name: 'Đoàn đến trong 7 ngày', task: 'Chốt sĩ số, món với Điều hành', dept: 'Sale', due: 0 },
    { name: 'AI chuyển giao hỗ trợ', task: 'Xử lý yêu cầu AI chuyển', dept: 'Sale', due: 0 }, { name: 'Có khiếu nại', task: 'Xác minh và phản hồi khiếu nại', dept: 'Sale', due: 1 },
    { name: 'Đoàn đã hoàn thành', task: 'Gọi cảm ơn, xin góp ý sau đoàn', dept: 'Sale', due: 2 }, { name: 'Đến kỳ tái tiếp cận khách cũ', task: 'Mời khách cũ quay lại', dept: 'Sale', due: 0 },
  ],
  docs: [
    { name: 'Sổ tay tư vấn Sales · Tra mẫu nhanh', url: 'https://docs.google.com/spreadsheets/d/1f-K6pJB8sljvWhQrgJJAHzCgRTmlYdTnQB3kckat_Qo/edit', ws: 'Cả hai' },
    { name: 'Sổ tay · Trường học (câu mẫu tư vấn trường)', url: 'https://docs.google.com/spreadsheets/d/1f-K6pJB8sljvWhQrgJJAHzCgRTmlYdTnQB3kckat_Qo/edit', ws: 'Đoàn' },
    { name: 'Sổ tay · Khách lẻ', url: 'https://docs.google.com/spreadsheets/d/1f-K6pJB8sljvWhQrgJJAHzCgRTmlYdTnQB3kckat_Qo/edit', ws: 'Lẻ' },
    { name: 'Sổ tay · Câu hỏi đặc biệt', url: 'https://docs.google.com/spreadsheets/d/1f-K6pJB8sljvWhQrgJJAHzCgRTmlYdTnQB3kckat_Qo/edit', ws: 'Cả hai' },
    { name: 'Sổ tay · Bộ tài liệu (ảnh, chương trình, thực đơn)', url: 'https://docs.google.com/spreadsheets/d/1f-K6pJB8sljvWhQrgJJAHzCgRTmlYdTnQB3kckat_Qo/edit', ws: 'Cả hai' },
    { name: 'Phạm vi quyền của Sale (chị chốt 08/12)', url: 'https://docs.google.com/spreadsheets/d/1DpPzYJsEtpEmTt31-FygK5CbzsD8qoVsQ6UlEqaZw7g/edit', ws: 'Cả hai' },
    { name: 'VCN Bảng báo giá trường (bảng giá theo sĩ số, thực đơn, ưu đãi)', url: 'https://docs.google.com/spreadsheets/d/1EVDYT2DowJjDfzrrgmhzQpjoYaLHd8DhiYqn_29u5x8/edit', ws: 'Đoàn' },
    { name: 'Tủ hồ sơ & link khách (Customer & Sales OS)', url: 'https://docs.google.com/spreadsheets/d/1DpPzYJsEtpEmTt31-FygK5CbzsD8qoVsQ6UlEqaZw7g/edit#gid=1999404774', ws: 'Cả hai' },
    { name: 'Bảng giá chung · Product OS · Gói & Combo', url: 'https://docs.google.com/spreadsheets/d/1Nj2j6bpiSQYIVGTrzz0tK2kfxNaOhk-ZTDDNSU7TXtg/edit', ws: 'Cả hai' },
  ],
  roles: [
    { k: 'founder', name: 'Founder (chị)', cost: 'Có', approve: 'Có', allCust: 'Có', ref: 'Có' },
    { k: 'dieuhanh', name: 'Điều hành', cost: 'Không', approve: 'Không', allCust: 'Có', ref: 'Không' },
    { k: 'sale', name: 'Sales', cost: 'Không', approve: 'Không', allCust: 'Không', ref: 'Không' },
    { k: 'cs', name: 'Customer Service', cost: 'Không', approve: 'Không', allCust: 'Có', ref: 'Không' },
    { k: 'finance', name: 'Finance', cost: 'Có', approve: 'Không', allCust: 'Có', ref: 'Có' },
    { k: 'ai', name: 'AI Service', cost: 'Không', approve: 'Không', allCust: 'Không', ref: 'Không' },
  ],
};

/* Mô tả cột cho trình sửa danh mục */
const SCHEMA = {
  rules: { t: 'Quy tắc giá, cọc, sức chứa', f: [['l', 'Quy tắc'], ['v', 'Giá trị', 'n'], ['src', 'Nguồn']] },
  programs: { t: 'Chương trình có sẵn (Product OS)', f: [['code', 'Mã'], ['name', 'Tên'], ['time', 'Thời lượng'], ['perks', 'Quyền lợi'], ['p30', '30–49 bé', 'n'], ['p50', '50–79 bé', 'n'], ['p80', '80–119 bé', 'n'], ['p120', 'Từ 120 bé', 'n'], ['lo', 'Vốn thấp/bé', 'n'], ['hi', 'Vốn cao/bé', 'n'], ['nodisc', 'Khoá giảm giá (ghi lý do)'], ['color', 'Màu thẻ']] },
  acts: { t: 'Danh mục hoạt động cho chương trình riêng', f: [['name', 'Hoạt động'], ['min', 'Phút', 'n'], ['lo', 'Vốn thấp/bé', 'n'], ['hi', 'Vốn cao/bé', 'n'], ['hnv', 'Cần HNV (Có/Không)']] },
  hnvCost: { t: 'Chi phí hoạt náo viên', f: [['k', 'Khoản'], ['v', 'Số tiền', 'n']] },
  kidMeals: { t: 'Thực đơn học sinh (đã gồm trong gói)', f: [['name', 'Phần ăn']] },
  adultMeals: { t: 'Suất ăn thầy cô, phụ huynh', f: [['name', 'Món'], ['price', 'Giá bán', 'n'], ['cost', 'Giá vốn', 'n']] },
  services: { t: 'Dịch vụ bổ sung', f: [['name', 'Dịch vụ'], ['unit', 'Đơn vị'], ['price', 'Giá bán', 'n'], ['cost', 'Giá vốn', 'n']] },
  offers: { t: 'Mã ưu đãi', f: [['code', 'Mã'], ['name', 'Tên'], ['kind', 'Loại (Giảm %, Giảm mỗi bé (đ), Tặng suất cô, Quà)'], ['val', 'Mức', 'n'], ['who', 'Áp cho (Tất cả, Khách mới, Khách quay lại)'], ['prog', 'Chỉ gói (mã, để trống = mọi gói)'], ['from', 'Từ ngày (yyyy-mm-dd)'], ['to', 'Đến ngày'], ['minKids', 'Từ bao nhiêu bé', 'n'], ['stack', 'Cộng dồn (Có/Không)'], ['need', 'Quyền (Sale tự áp / Cần chị duyệt)'], ['state', 'Tình trạng (Đang chạy / Chưa duyệt / Ngưng)']] },
  stagesDoan: { t: 'Tình trạng khách đoàn và việc tự tạo', f: [['name', 'Tên trên web'], ['os', 'Giá trị gốc trong Sales OS'], ['next', 'Việc tự tạo khi đổi sang'], ['due', 'Hạn sau (ngày)', 'n'], ['tone', 'Màu (blue, amber, green, red, brand)'], ['btns', 'Nút bước tiếp (Tên=thao tác; …) thao tác: contact, meet, follow, quote, close, booking, deposit, contract, boss, st:Tình trạng']] },
  stagesLe: { t: 'Tình trạng khách lẻ', f: [['name', 'Tên trên web'], ['os', 'Nguồn gốc trong Sales OS'], ['tone', 'Màu'], ['btns', 'Nút bước tiếp (Tên=thao tác; …)']] },
  bookState: { t: 'Trạng thái lịch đặt', f: [['k', 'Mã (yc, giu, xn, huy, xong)'], ['name', 'Tên hiển thị'], ['os', 'Giá trị gốc trong Sales OS']] },
  ticketStates: { t: 'Trạng thái hỗ trợ', f: [['name', 'Trạng thái'], ['os', 'Giá trị gốc (CS trạng thái)']] },
  handoff: { t: 'Tình huống AI chuyển cho nhân viên', f: [['name', 'Tình huống'], ['pri', 'Ưu tiên (Thấp, Vừa, Cao, Khẩn)'], ['hrs', 'Hạn phản hồi (giờ)', 'n']] },
  channels: { t: 'Kênh khách liên hệ', f: [['name', 'Kênh']] },
  metrics: { t: 'Ô số trên bảng Hôm nay (chung cả 3 nhóm khách)', f: [['l', 'Tên ô'], ['d', 'Giải thích'], ['k', 'Cách đếm (mine, contact, quote, book, work, appr, issue, hoặc tên mới)']] },
  leProducts: { t: 'Gói vé khách lẻ (đọc từ bảng vé web)', f: [['name', 'Tên gói'], ['note', 'Ghi chú']] },
  products: { t: 'Sản phẩm bán tại Vườn và online', f: [['name', 'Sản phẩm'], ['price', 'Giá bán', 'n'], ['ch', 'Kênh bán']] },
  salesTeam: { t: 'Đội Sale và vùng phụ trách (dùng ở Điều phối)', f: [['name', 'Tên'], ['area', 'Khu vực chính'], ['kinds', 'Loại khách chính']] },
  custTypes: { t: 'Loại khách đoàn', f: [['name', 'Loại khách'], ['price', 'Tính giá (Theo bé / Theo người)'], ['tpl', 'Mẫu báo giá (Trường / Người lớn / Nước ngoài)']] },
  closeChecklist: { t: 'Checklist khi trường đã chốt (1 việc trong Task OS)', f: [['name', 'Bước'], ['dept', 'Bộ phận']] },
  actions: { t: 'Nút thao tác trong hồ sơ khách', f: [['name', 'Nút'], ['k', 'Việc (contact, meet, follow, quote, close, booking, contract, deposit, boss, hoặc tên mới)']] },
  autoTasks: { t: 'Việc máy tự tạo. Muốn thêm việc khi khách đổi sang một tình trạng, ghi đúng tên tình trạng vào cột "Khi đổi sang"', f: [['name', 'Khi nào (mô tả)'], ['when', 'Khi đổi sang tình trạng (để trống nếu không theo tình trạng)'], ['task', 'Việc tạo ra'], ['dept', 'Bộ phận'], ['due', 'Hạn sau (ngày)', 'n']] },
  docs: { t: 'Tài liệu tư vấn', f: [['name', 'Tài liệu'], ['url', 'Link'], ['ws', 'Dùng cho (Đoàn, Lẻ, Cả hai)']] },
  roles: { t: 'Phân quyền (máy chủ chặn, không chỉ ẩn)', f: [['name', 'Vai trò'], ['cost', 'Thấy giá vốn, lời'], ['approve', 'Duyệt báo giá'], ['allCust', 'Thấy mọi khách'], ['ref', 'Thấy phí giới thiệu']] },
};

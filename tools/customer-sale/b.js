/* ===== DỮ LIỆU MẪU (bản thật đọc từ Customer & Sales OS) ===== */
const C = (id, ws, name, o) => Object.assign({ id, ws, name: String(name || ''), phone: '', tl: [], links: [], req: '' }, o);
const DATA0 = {
  customers: [
    C('SCH-A1', 'doan', 'Trường MN Hướng Dương', { kind: 'Trường mầm non', contact: 'Cô Lan · Hiệu phó', phone: '0274 xxx 101', addr: 'Thuận An, Bình Dương', need: 'Trải nghiệm cả ngày khối lá, khoảng 80 bé', budget: '≈ 250.000/bé', owner: 'Ngọc', stage: 'Đã gửi báo giá', last: D(-6), next: 'Gọi hỏi phản hồi báo giá', nextDate: D(0), kids: 80, back: false, km: '0–15 km' }),
    C('SCH-A2', 'doan', 'Trường MN Sao Mai', { kind: 'Trường mầm non', contact: 'Cô Hạnh · Hiệu trưởng', phone: '0274 xxx 102', addr: 'Thủ Dầu Một', need: 'Đi lại năm 2, muốn đổi chương trình', budget: 'Như năm trước', owner: 'Ngọc', stage: 'Đang thương lượng', last: D(-2), next: 'Gửi phương án Nếp Quê', nextDate: D(0), kids: 64, back: true, km: '0–15 km' }),
    C('SCH-A3', 'doan', 'Trường TH Ban Mai', { kind: 'Trường tiểu học', contact: 'Thầy Phúc · Tổng phụ trách', phone: '0274 xxx 103', addr: 'Dĩ An', need: 'Ngoại khoá khối 2, 120 em', budget: 'Chưa rõ', owner: 'Ngọc', stage: 'Đã hẹn gặp', last: D(-4), next: 'Gặp tại trường 9:00', nextDate: D(1), kids: 120, back: false, km: '15–30 km' }),
    C('SCH-A4', 'doan', 'Trường MN Bông Lúa', { kind: 'Trường mầm non', contact: 'Cô Thu', phone: '0274 xxx 104', addr: 'Tân Uyên', need: '', budget: '', owner: 'Ngọc', stage: 'Chưa liên hệ', last: '', next: 'Gọi làm quen', nextDate: D(-3), kids: 0, back: false, km: '15–30 km' }),
    C('SCH-A5', 'doan', 'Trung tâm kỹ năng Mầm Xanh', { kind: 'Trung tâm, CLB kỹ năng', contact: 'Anh Tú', phone: '0909 xxx 105', addr: 'TP. Thủ Đức', need: 'Trại hè 2 ngày', budget: '≈ 300.000/bé', owner: 'Sale B', stage: 'Đang tư vấn', last: D(-9), next: 'Gửi chương trình riêng', nextDate: D(-1), kids: 45, back: false, km: '30–45 km' }),
    C('SCH-A6', 'doan', 'Trường MN Đồng Xanh', { kind: 'Trường mầm non', contact: 'Cô Mai', phone: '0274 xxx 106', addr: 'Bến Cát', need: 'Đã chốt Nông Dân Nhí', budget: '239.000/bé', owner: 'Ngọc', stage: 'Đồng ý đặt đoàn', last: D(-1), next: 'Nhắc cọc 30%', nextDate: D(1), kids: 92, back: false, km: '15–30 km' }),
    C('SCH-A7', 'doan', 'Trường MN Ánh Dương', { kind: 'Trường mầm non', contact: 'Cô Vy', phone: '0274 xxx 107', addr: 'Thuận An', need: 'Đã đi tháng 6', budget: '', owner: 'Ngọc', stage: 'Cần chăm sóc lại', last: D(-40), next: 'Mời thầy cô về Vườn 27/12', nextDate: D(-2), kids: 39, back: true, km: '0–15 km' }),
    C('SCH-A8', 'doan', 'Trường TH Ngôi Sao', { kind: 'Trường tiểu học', contact: 'Cô Hằng', phone: '0274 xxx 108', addr: 'Dĩ An', need: '', budget: '', owner: 'Chưa giao', stage: 'Chưa liên hệ', last: '', next: '', nextDate: '', kids: 0, back: false, km: '15–30 km' }),
    C('SCH-A9', 'doan', 'Trường MN Thiên Thần Nhỏ', { kind: 'Trường mầm non', contact: 'Cô Nga · Hiệu trưởng', phone: '0274 xxx 109', addr: 'Thủ Dầu Một', need: 'Khối chồi và lá đi Nghệ Nhân Nhí cả ngày', budget: '≈ 280.000/bé', owner: 'Sale B', stage: 'Đồng ý đặt đoàn', last: D(-1), next: 'Chốt đoàn: báo Điều hành', nextDate: D(0), kids: 60, back: false, km: '0–15 km' }),
    C('SCH-A10', 'doan', 'Trường MN Hoa Mai', { kind: 'Trường mầm non', contact: 'Cô Trâm', phone: '0274 xxx 110', addr: 'Tân Uyên', need: 'Không đi năm nay', budget: '', owner: 'Ngọc', stage: 'Không tiếp tục', last: D(-20), next: '', nextDate: '', kids: 0, back: false, km: '30–45 km' }),
    C('ORG-C1', 'doan', 'Công ty May An Phát', { kind: 'Công ty, doanh nghiệp', contact: 'Chị Hiền · Công đoàn', phone: '0274 xxx 111', addr: 'KCN Mỹ Phước', need: 'Đoàn 45 công nhân và 15 con nhỏ, ngày hội gia đình', budget: '≈ 350.000/người', owner: 'Ngọc', stage: 'Đang tư vấn', last: D(-3), next: 'Gửi chương trình người lớn', nextDate: D(0), kids: 45, back: false, km: '15–30 km', req: 'Ăn trưa mâm quê, có trò chơi tập thể, cần xuất hoá đơn công ty' }),
    C('ORG-C2', 'doan', 'Đoàn khách Hàn Quốc (qua công ty lữ hành)', { kind: 'Đoàn khách nước ngoài', contact: 'Anh Minh · điều hành tour', phone: '0903 xxx 112', addr: 'TP.HCM', need: '28 khách, nửa ngày trải nghiệm làm nông, ăn trưa', budget: 'Công ty lữ hành đề nghị', owner: 'Ngọc', stage: 'Đã gửi chương trình', last: D(-4), next: 'Hỏi lại số khách và ngày', nextDate: D(1), kids: 28, back: false, km: '30–45 km', req: 'Cần người hướng dẫn nói tiếng Anh, 3 khách ăn chay, không ăn cay', lang: 'Tiếng Hàn, có phiên dịch đi kèm', diet: '3 chay, không cay' }),
    C('SCH-KT', 'doan', 'Trường MN Khơi Trí', { kind: 'Trường mầm non', contact: 'Cô Phương · Phó hiệu trưởng', phone: '0274 xxx 120', addr: 'Dĩ An, Bình Dương', need: 'Khối lá 95 bé, muốn trải nghiệm làm nông cả ngày, có workshop mang về', budget: '≈ 240.000/bé', owner: 'Ngọc', stage: 'Đã gửi báo giá', last: D(-2), next: 'Hỏi trường phản hồi báo giá', nextDate: D(1), kids: 95, back: false, km: '15–30 km', req: '3 bé dị ứng đậu phộng, trường tự lo xe' }),
    C('ORG-C3', 'doan', 'Saigon Green Travel (agency)', { kind: 'Công ty lữ hành, agency', contact: 'Chị Trâm · Điều hành tour', phone: '0908 xxx 113', addr: 'Quận 1, TP.HCM', need: 'Đưa khách Hàn, Nhật đi nửa ngày làm nông, ăn trưa. Khoảng 4 đoàn mỗi tháng', budget: 'Giá net, hoa hồng 10%', owner: 'Sale B', stage: 'Đang thương lượng', last: D(-1), next: 'Gửi giá net và chính sách hoa hồng', nextDate: D(1), kids: 25, back: false, km: '30–45 km', lang: 'Tiếng Hàn, tiếng Nhật (agency có HDV)', diet: 'Ít cay, có người ăn chay', market: 'Hàn Quốc, Nhật Bản', comm: 10, perYear: 40 }),
    C('KL-B1', 'le', 'Chị Thảo', { kind: 'Gia đình', contact: 'Chị Thảo', phone: '0937 xxx 201', addr: 'Thuận An', need: 'Combo gia đình 2+2 thứ Bảy', budget: '', owner: 'CS Linh', stage: 'Đã đặt, chờ cọc', last: D(0), next: 'Nhắc cọc', nextDate: D(0), kids: 2, back: false, channel: 'TikTok' }),
    C('KL-B2', 'le', 'Anh Khoa', { kind: 'Gia đình', contact: 'Anh Khoa', phone: '0908 xxx 202', addr: 'Thủ Đức', need: 'Hỏi giá vé Tết', budget: '', owner: 'CS Linh', stage: 'Khách hỏi thông tin', last: D(-1), next: 'Gửi giá vé Tết', nextDate: D(0), kids: 1, back: false, channel: 'Zalo' }),
    C('KL-B3', 'le', 'Chị Ngân', { kind: 'Gia đình', contact: 'Chị Ngân', phone: '0912 xxx 203', addr: 'Dĩ An', need: 'Vé lẻ 2 NL 1 bé', budget: '', owner: 'CS Linh', stage: 'Đã đặt, đã cọc', last: D(-3), next: '', nextDate: '', kids: 1, back: true, channel: 'Website' }),
    C('KL-B4', 'le', 'Gia đình anh Bảo', { kind: 'Nhóm bạn', contact: 'Anh Bảo', phone: '0903 xxx 204', addr: 'Bình Dương', need: 'Nhóm 12 người, có 5 bé', budget: '', owner: 'CS Linh', stage: 'Khiếu nại', last: D(-1), next: 'Gọi xin lỗi, xác minh', nextDate: D(0), kids: 5, back: false, channel: 'Facebook' }),
    C('KL-B5', 'le', 'Chị Hoa', { kind: 'Gia đình', contact: 'Chị Hoa', phone: '0977 xxx 205', addr: 'Thủ Dầu Một', need: 'Đã đến 2 lần', budget: '', owner: 'CS Linh', stage: 'Cần chăm sóc lại', last: D(-30), next: 'Gửi lịch hái trái mùa mới', nextDate: D(-1), kids: 2, back: true, channel: 'Điện thoại' }),
    C('KL-B6', 'le', 'Anh Duy', { kind: 'Gia đình', contact: 'Anh Duy', phone: '0918 xxx 206', addr: 'Thuận An', need: 'Đổi ngày đến', budget: '', owner: 'CS Linh', stage: 'Cần hỗ trợ', last: D(0), next: '', nextDate: D(0), kids: 2, back: false, channel: 'AI Customer Service' }),
    C('KL-B7', 'le', 'Chị My', { kind: 'Gia đình', contact: 'Chị My', phone: '0932 xxx 207', addr: 'Dĩ An', need: 'Đã đến hôm qua', budget: '', owner: 'CS Linh', stage: 'Đã đến Vườn', last: D(-1), next: 'Xin góp ý sau trải nghiệm', nextDate: D(1), kids: 1, back: false, channel: 'Website' }),
  ],
  bookings: [
    { id: 'BK-01', cid: 'SCH-A6', ws: 'doan', date: D(9), slot: '8:00–15:00', prog: 'Nông Dân Nhí', kids: 92, adults: 8, st: 'giu', dep: 'Chưa cọc', holdTo: D(2), special: '2 bé dị ứng hải sản' },
    { id: 'BK-02', cid: 'SCH-A2', ws: 'doan', date: D(5), slot: '8:00–15:00', prog: 'Nếp Quê Cùng Ngoại', kids: 64, adults: 6, st: 'yc', dep: 'Chưa cọc', holdTo: '', special: '' },
    { id: 'BK-03', cid: 'SCH-A7', ws: 'doan', date: D(-2), slot: '8:00–15:00', prog: 'Nông Dân Nhí', kids: 39, adults: 4, st: 'xong', dep: 'Đã thanh toán', holdTo: '', special: '' },
    { id: 'BK-04', cid: 'SCH-A1', ws: 'doan', date: D(12), slot: '8:00–11:30', prog: 'Nông Dân Nhí nửa ngày', kids: 80, adults: 6, st: 'yc', dep: 'Chưa cọc', holdTo: '', special: 'Muốn về trước 11:30' },
    { id: 'BK-05', cid: 'SCH-A9', ws: 'doan', date: D(20), slot: '8:00–15:00', prog: 'Nghệ Nhân Nhí tại Vườn', kids: 60, adults: 6, st: 'giu', dep: 'Sale báo đã nhận 5.292.000 đ, chờ Tài chính', depAmt: 5292000, depCode: 'PC-' + D(-1).replace(/-/g, '') + '-01', holdTo: D(2), special: 'Bé Na dị ứng trứng', quote: 'BG-' + D(-8).replace(/-/g, '') + '-01' },
    { id: 'BK-07', cid: 'SCH-KT', ws: 'doan', date: D(16), slot: '8:00–15:00', prog: 'Nông Dân Nhí', kids: 95, adults: 8, st: 'yc', dep: 'Chưa cọc', holdTo: '', special: '3 bé dị ứng đậu phộng' },
    { id: 'BK-06', cid: 'SCH-A5', ws: 'doan', date: D(3), slot: '8:00–15:00', prog: 'Chương trình riêng', kids: 45, adults: 4, st: 'huy', dep: 'Chưa cọc', holdTo: '', special: '' },
    { id: 'VCN-1912-A1', cid: 'KL-B1', ws: 'le', date: D(2), slot: 'Sáng', prog: 'Combo Gia đình 2+2', kids: 2, adults: 2, st: 'giu', dep: 'Chưa cọc', holdTo: D(1), special: '', src: 'TikTok · nhập tay' },
    { id: 'VCN-1912-A2', cid: 'KL-B3', ws: 'le', date: D(0), slot: 'Sáng', prog: 'Vé lẻ 2 NL 1 bé', kids: 1, adults: 2, st: 'xn', dep: 'Đã cọc', holdTo: '', special: '', src: 'Website' },
    { id: 'VCN-1912-A3', cid: 'KL-B4', ws: 'le', date: D(-1), slot: 'Cả ngày', prog: 'Vé nhóm 12 người', kids: 5, adults: 7, st: 'xong', dep: 'Đã thanh toán', holdTo: '', special: '', src: 'Facebook · nhập tay' },
    { id: 'VCN-1912-A4', cid: 'KL-B6', ws: 'le', date: D(2), slot: 'Chiều', prog: 'Combo Gia đình 2+1', kids: 1, adults: 2, st: 'xn', dep: 'Đã cọc', holdTo: '', special: 'Xin đổi sang ' + dd(D(4)), src: 'Website' },
    { id: 'VCN-1912-A5', cid: 'KL-B7', ws: 'le', date: D(0), slot: 'Chiều', prog: 'Combo Ẩm thực 1', kids: 1, adults: 4, st: 'xn', dep: 'Đã cọc', holdTo: '', special: 'Có người ăn chay', src: 'Website' },
    { id: 'VCN-1912-A6', cid: 'KL-B2', ws: 'le', date: D(9), slot: 'Sáng', prog: 'Hỏi vé Tết', kids: 1, adults: 2, st: 'yc', dep: 'Chưa cọc', holdTo: '', special: '', src: 'Zalo · nhập tay' },
  ],
  tickets: [
    { id: 'TK-0012', cid: 'KL-B4', ws: 'le', ch: 'Facebook', at: D(-1), sum: 'Bữa trưa ra chậm 40 phút, khách phàn nàn', reason: 'Khách phàn nàn hoặc khiếu nại', pri: 'Cao', owner: 'CS Linh', due: D(0), st: 'Nhân viên đang xử lý', ai: false, bk: 'VCN-1912-A3', next: 'Gọi xin lỗi, tặng phiếu lần sau', links: ['Facebook'] },
    { id: 'TK-0013', cid: 'KL-B6', ws: 'le', ch: 'AI Customer Service', at: D(0), sum: 'Khách xin đổi ngày đến từ ' + dd(D(2)) + ' sang ' + dd(D(4)), reason: 'Khách yêu cầu đổi lịch', pri: 'Vừa', owner: 'CS Linh', due: D(0), st: 'Chờ nhân viên', ai: true, bk: 'VCN-1912-A4', next: 'Kiểm chỗ ngày mới rồi xác nhận', links: ['Zalo'], told: 'AI đã báo khách: nhân viên sẽ xác nhận trong 4 giờ' },
    { id: 'TK-0014', cid: 'SCH-A7', ws: 'doan', ch: 'Điện thoại', at: D(-1), sum: 'Trường góp ý: thiếu áo bà ba cho 5 bé', reason: 'Khách phàn nàn hoặc khiếu nại', pri: 'Vừa', owner: 'Ngọc', due: D(1), st: 'Chờ quản lý duyệt', ai: false, bk: 'BK-03', next: 'Đề xuất hoàn 5% theo mục 5', links: ['Điện thoại'] },
  ],
  tasks: [
    { id: 'TASK-S01', cid: 'SCH-A1', ws: 'doan', text: 'Gọi hỏi phản hồi báo giá', due: D(0), who: 'Ngọc', done: false, src: 'Báo giá cần phản hồi', key: 'stage:SCH-A1' },
    { id: 'TASK-S02', cid: 'SCH-A2', ws: 'doan', text: 'Gửi phương án Nếp Quê', due: D(0), who: 'Ngọc', done: false, src: 'Đến hạn follow-up', key: 'stage:SCH-A2' },
    { id: 'TASK-S03', cid: 'SCH-A4', ws: 'doan', text: 'Gọi làm quen khách mới', due: D(-3), who: 'Ngọc', done: false, src: 'Có khách mới được phân bổ', key: 'new:SCH-A4' },
    { id: 'TASK-S04', cid: 'SCH-A5', ws: 'doan', text: 'Gửi chương trình riêng', due: D(-1), who: 'Sale B', done: false, src: 'Đến hạn follow-up', key: 'follow:SCH-A5' },
    { id: 'TASK-S05', cid: 'SCH-A6', ws: 'doan', text: 'Nhắc cọc trước khi hết giữ chỗ', due: D(1), who: 'Ngọc', done: false, src: 'Khách chưa đặt cọc', key: 'dep:BK-01' },
    { id: 'TASK-S06', cid: 'SCH-A7', ws: 'doan', text: 'Mời thầy cô về Vườn 27/12', due: D(-2), who: 'Ngọc', done: false, src: 'Đến kỳ tái tiếp cận khách cũ', key: 'back:SCH-A7' },
    { id: 'TASK-S07', cid: 'SCH-A9', ws: 'doan', text: 'Chốt đoàn Trường MN Thiên Thần Nhỏ · ' + dd(D(20)), due: D(0), who: 'Sale B', done: false, src: 'Trường đã chốt', key: 'close:SCH-A9', check: [{ name: 'Gửi hợp đồng và phiếu cọc cho trường', done: true }, { name: 'Trường chuyển cọc, báo Tài chính xác nhận', done: true }, { name: 'Báo Điều hành ngày, sĩ số, món, dị ứng', done: false }, { name: 'D-3 gọi chốt sĩ số, gửi lịch hoạt động', done: false }] },
    { id: 'TASK-S13', cid: 'SCH-A9', ws: 'doan', text: 'Đối soát cọc PC-' + D(-1).replace(/-/g, '') + '-01 5.292.000 đ · Trường MN Thiên Thần Nhỏ, ghi Financial OS', due: D(0), who: 'Chị (Tài chính)', done: false, src: 'Sale báo đã nhận cọc', key: 'fin:PC-' + D(-1).replace(/-/g, '') + '-01', dept: 'Tài chính' },
    { id: 'TASK-S14', cid: 'SCH-KT', ws: 'doan', text: 'Hỏi trường phản hồi báo giá (BG-' + D(-2).replace(/-/g, '') + '-01-v1)', due: D(1), who: 'Ngọc', done: false, src: 'Báo giá đã gửi khách', key: 'stage:SCH-KT' },
    { id: 'TASK-S08', cid: 'KL-B1', ws: 'le', text: 'Nhắc cọc combo 2+2', due: D(0), who: 'CS Linh', done: false, src: 'Khách chưa đặt cọc', key: 'dep:VCN-1912-A1' },
    { id: 'TASK-S09', cid: 'KL-B2', ws: 'le', text: 'Gửi giá vé Tết', due: D(0), who: 'CS Linh', done: false, src: 'Đến hạn follow-up', key: 'follow:KL-B2' },
    { id: 'TASK-S10', cid: 'KL-B6', ws: 'le', text: 'Xử lý yêu cầu AI chuyển: đổi ngày', due: D(0), who: 'CS Linh', done: false, src: 'AI chuyển giao hỗ trợ', key: 'ai:TK-0013' },
    { id: 'TASK-S11', cid: 'KL-B4', ws: 'le', text: 'Xác minh và phản hồi khiếu nại', due: D(0), who: 'CS Linh', done: false, src: 'Có khiếu nại', key: 'issue:TK-0012' },
    { id: 'TASK-S12', cid: 'KL-B5', ws: 'le', text: 'Gửi lịch hái trái mùa mới', due: D(-1), who: 'CS Linh', done: false, src: 'Đến kỳ tái tiếp cận khách cũ', key: 'back:KL-B5' },
  ],
  quotes: [
    { id: 'BG-' + D(-6).replace(/-/g, '') + '-01', cid: 'SCH-A1', v: 1, state: 'Đã gửi khách', at: D(-6), total: 19920000, light: 'g', locked: true, snap: null },
    { id: 'BG-' + D(-2).replace(/-/g, '') + '-01', cid: 'SCH-KT', v: 1, state: 'Đã gửi khách', at: D(-2), total: 22705000, light: 'g', locked: true, snap: null, seed: { date: D(16), kids: 95, teachers: 7, prog: 'VCN-CT-NDN-01', age: 'Khối lá 5 tuổi', special: '3 bé dị ứng đậu phộng, trường tự lo xe', checked: null } },
    { id: 'BG-' + D(-8).replace(/-/g, '') + '-01', cid: 'SCH-A9', v: 1, state: 'Đã thay bản mới', at: D(-8), total: 18900000, light: 'g', locked: true, snap: null, seed: { date: D(20), kids: 60, teachers: 6, prog: 'VCN-CT-NNA-01', age: 'Khối chồi, lá' } },
    { id: 'BG-' + D(-8).replace(/-/g, '') + '-01', cid: 'SCH-A9', v: 2, state: 'Đã chốt', at: D(-3), total: 17640000, light: 'g', locked: true, snap: null, seed: { date: D(20), kids: 60, teachers: 6, prog: 'VCN-CT-NNA-01', age: 'Khối chồi, lá', extra: 5 } },
    { id: 'BG-' + D(-9).replace(/-/g, '') + '-01', cid: 'SCH-A2', v: 2, state: 'Chờ chị duyệt', at: D(-1), total: 16384000, light: 'y', locked: false, snap: null, why: 'Chiết khấu 10%, trên mức 8% Sale tự quyết' },
  ],
  approvals: [
    { id: 'AP-01', cid: 'SCH-A2', what: 'Báo giá BG-' + D(-9).replace(/-/g, '') + '-01 v2: chiết khấu 10%', by: 'Ngọc', at: D(-1), st: 'Chờ duyệt' },
    { id: 'AP-02', cid: 'SCH-A7', what: 'Hoàn 5% cho đoàn ' + dd(D(-2)) + ' (thiếu áo bà ba)', by: 'Ngọc', at: D(-1), st: 'Chờ duyệt' },
  ],
};
DATA0.customers.find((c) => c.id === 'SCH-A1').tl = [
  { d: D(-20), who: 'Ngọc', t: 'Gọi lần đầu, cô Lan quan tâm khối lá' }, { d: D(-14), who: 'Ngọc', t: 'Gửi chương trình 3 gói qua Zalo' },
  { d: D(-8), who: 'Ngọc', t: 'Hẹn gặp tại trường, trường chọn Nông Dân Nhí' }, { d: D(-6), who: 'Ngọc', t: 'Gửi báo giá v1: 80 bé × 239.000' },
];
DATA0.customers.find((c) => c.id === 'SCH-A2').tl = [{ d: D(-30), who: 'Ngọc', t: 'Trường đi lần 2, muốn đổi chương trình' }, { d: D(-2), who: 'Ngọc', t: 'Trường xin giảm 10%, em gửi chị duyệt' }];
DATA0.customers.find((c) => c.id === 'SCH-A1').req = 'Khối lá 80 bé, muốn có workshop mang về, 2 cô đi kèm mỗi lớp';
DATA0.customers.find((c) => c.id === 'SCH-A1').links = [{ type: 'Báo giá', code: 'BG-' + D(-6).replace(/-/g, '') + '-01-v1', name: 'Báo giá PDF', url: '#', at: D(-6) }, { type: 'Chương trình', code: '', name: 'Ảnh chương trình 3 gói đã gửi Zalo', url: '#', at: D(-14) }];
DATA0.customers.find((c) => c.id === 'SCH-A6').links = [{ type: 'Báo giá', code: 'BG-' + D(-5).replace(/-/g, '') + '-02-v1', name: 'Báo giá PDF', url: '#', at: D(-5) }];
DATA0.customers.find((c) => c.id === 'SCH-A6').req = '92 bé khối lá, 2 bé dị ứng hải sản';
DATA0.tasks.forEach((t) => (t.dept = 'Sale'));
const _n = {}; DATA0.bookings.filter((b) => b.ws === 'doan').forEach((b) => { const old = b.id; _n[b.date] = (_n[b.date] || 0) + 1; b.id = 'BK-' + b.date.replace(/-/g, '') + '-' + String(_n[b.date]).padStart(2, '0'); DATA0.tasks.forEach((t) => (t.key = t.key.replace(':' + old, ':' + b.id))); });

const _kt = DATA0.customers.find((c) => c.id === 'SCH-KT'), _a9 = DATA0.customers.find((c) => c.id === 'SCH-A9'), _y = (n) => D(n).replace(/-/g, '');
_kt.tl = [{ d: D(-15), who: 'Ngọc', t: 'Gọi làm quen, cô Phương nhận đầu mối' }, { d: D(-11), who: 'Ngọc', t: 'Gửi chương trình 3 gói qua Zalo' }, { d: D(-6), who: 'Ngọc', t: 'Gặp tại trường, trường chọn Nông Dân Nhí, 95 bé khối lá' }, { d: D(-2), who: 'Ngọc', t: 'Gửi báo giá BG-' + _y(-2) + '-01-v1: 95 bé × 239.000' }];
_kt.links = [{ type: 'Chương trình', code: '', name: 'Ảnh chương trình 3 gói đã gửi Zalo', url: '#', at: D(-11), st: 'Đang dùng' }, { type: 'Báo giá', code: 'BG-' + _y(-2) + '-01-v1', name: 'Báo giá PDF', url: '#', at: D(-2), st: 'Đang dùng' }, { type: 'Báo giá', code: 'BG-' + _y(-2) + '-01-v1', name: 'Link xem báo giá', url: '#', at: D(-2), st: 'Đang dùng' }];
_a9.tl = [{ d: D(-20), who: 'Sale B', t: 'Gửi chương trình 3 gói' }, { d: D(-8), who: 'Sale B', t: 'Gửi báo giá v1: 60 bé Nghệ Nhân Nhí' }, { d: D(-3), who: 'Sale B', t: 'Trường xin giảm, gửi báo giá v2 giảm 5%. Trường đồng ý' }, { d: D(-2), who: 'Sale B', t: 'Trường đã chốt, tạo checklist chốt đoàn' }, { d: D(-2), who: 'Sale B', t: 'Gửi hợp đồng HD v1, trường xin sửa tên pháp lý, gửi lại HD v2' }, { d: D(-1), who: 'Sale B', t: 'Trường đã chuyển cọc 5.292.000 đ, chuyển Tài chính đối soát' }];
_a9.req = 'Bé Na dị ứng trứng. Trường muốn chụp ảnh tập thể cuối buổi';
_a9.links = [
  { type: 'Báo giá', code: 'BG-' + _y(-8) + '-01-v1', name: 'Báo giá PDF', url: '#', at: D(-8), st: 'Đã thay' },
  { type: 'Báo giá', code: 'BG-' + _y(-8) + '-01-v2', name: 'Báo giá PDF (đã chốt)', url: '#', at: D(-3), st: 'Đang dùng' },
  { type: 'Hợp đồng', code: 'HD-' + _y(-2) + '-01-v1', name: 'Hợp đồng (Google Doc)', url: '#', at: D(-2), st: 'Đã thay' },
  { type: 'Hợp đồng', code: 'HD-' + _y(-2) + '-01-v2', name: 'Hợp đồng (Google Doc) · sửa tên pháp lý', url: '#', at: D(-2), st: 'Đang dùng' },
  { type: 'Phiếu cọc', code: 'PC-' + _y(-1) + '-01', name: 'Phiếu đặt cọc 5.292.000 đ', url: '#', at: D(-1), st: 'Đang dùng' },
  { type: 'Chứng từ chuyển khoản', code: '', name: 'Ảnh chuyển khoản trường gửi Zalo', url: '#', at: D(-1), st: 'Đang dùng' },
];
DATA0.customers.forEach((c) => c.links.forEach((l) => (l.st = l.st || 'Đang dùng')));
DATA0.tasks.forEach((t) => { if (t.key.startsWith('fin:')) t.dept = 'Tài chính'; });
DATA0.pool = [
  ['Trường MN Hoa Sen', 'Trường mầm non', 'Thuận An', '0–15 km', 120], ['Trường MN Vành Khuyên', 'Trường mầm non', 'Thuận An', '0–15 km', 85], ['Trường MN Tuổi Thơ', 'Trường mầm non', 'Dĩ An', '15–30 km', 150],
  ['Trường TH Kim Đồng', 'Trường tiểu học', 'Dĩ An', '15–30 km', 300], ['Trường MN Họa Mi', 'Trường mầm non', 'Thủ Dầu Một', '0–15 km', 90], ['Trường MN Măng Non', 'Trường mầm non', 'Thủ Dầu Một', '0–15 km', 70],
  ['Trường TH Phú Hòa', 'Trường tiểu học', 'Thủ Dầu Một', '0–15 km', 260], ['Trường MN Rạng Đông', 'Trường mầm non', 'Bến Cát', '15–30 km', 110], ['Trung tâm kỹ năng Ong Vàng', 'Trung tâm, CLB kỹ năng', 'Bến Cát', '15–30 km', 40],
  ['Trường MN Sơn Ca', 'Trường mầm non', 'Tân Uyên', '15–30 km', 95], ['Trường MN Bé Ngoan', 'Trường mầm non', 'TP. Thủ Đức', '30–45 km', 130], ['Trường TH An Phú', 'Trường tiểu học', 'TP. Thủ Đức', '30–45 km', 280],
  ['Công ty Gỗ Minh Long', 'Công ty, doanh nghiệp', 'Tân Uyên', '15–30 km', 80], ['Trường MN Thỏ Ngọc', 'Trường mầm non', 'Dĩ An', '15–30 km', 60],
].map(([name, kind, area, km, kids], i) => ({ id: 'MI-' + String(1201 + i), name, kind, area, km, kids }));

const _food = { 'VCN-1912-A1': [['Gà ta nướng', 1], ['Cơm lam', 2]], 'VCN-1912-A2': [['Cơm lam', 1]], 'VCN-1912-A4': [['Bánh xèo', 2]], 'VCN-1912-A5': [['Lẩu cá linh', 1], ['Cơm lam', 2], ['Rau chay xào', 1]], 'VCN-1912-A3': [['Gà ta nướng', 2], ['Bánh xèo', 4]] };
DATA0.bookings.forEach((b) => { if (b.ws === 'le') { b.food = (_food[b.id] || []).map(([n, q]) => ({ n, q })); b.phone = (DATA0.customers.find((c) => c.id === b.cid) || {}).phone || ''; b.email = b.src && /Website/.test(b.src) ? 'đã gửi vé QR qua email' : ''; } });
DATA0.tasks.forEach((t) => { if (t.check) { t.check[2].name = 'Gửi chính sách, hướng dẫn và welcome pack cho trường'; t.check[3].name = 'Báo Điều hành sĩ số, món, dị ứng (chốt lại D-3)'; t.check[1].name = 'Trường chuyển cọc, Tài chính xác nhận'; } });
DATA0.orders = [
  { id: 'SP-' + D(0).replace(/-/g, '') + '-01', date: D(0), ch: 'TikTok Shop', item: 'Bánh tráng Ngoại làm', qty: 3, total: 180000, st: 'Chờ giao', who: 'Chị Vy' },
  { id: 'SP-' + D(-1).replace(/-/g, '') + '-01', date: D(-1), ch: 'Tại Vườn', item: 'Chậu rau mầm mang về', qty: 6, total: 270000, st: 'Đã giao', who: 'Đoàn MN Ánh Dương' },
  { id: 'SP-' + D(-1).replace(/-/g, '') + '-02', date: D(-1), ch: 'TikTok Shop', item: 'Mứt dừa non', qty: 2, total: 170000, st: 'Đang giao', who: 'Anh Tài' },
  { id: 'SP-' + D(-3).replace(/-/g, '') + '-01', date: D(-3), ch: 'Zalo', item: 'Giỏ quà nông sản', qty: 1, total: 250000, st: 'Đã giao', who: 'Chị Hoa' },
];

DATA0.customers.find((c) => c.id === 'ORG-C2').market = 'Hàn Quốc';
DATA0.customers.find((c) => c.id === 'ORG-C3').tl = [{ d: D(-10), who: 'Sale B', t: 'Agency liên hệ qua email, gửi profile Vườn' }, { d: D(-1), who: 'Sale B', t: 'Agency xin giá net cho đoàn 25 khách, hoa hồng 10%' }];
DATA0.tasks.push({ id: 'TASK-S15', cid: 'ORG-C3', ws: 'doan', text: 'Gửi giá net và chính sách hoa hồng cho agency', due: D(1), who: 'Sale B', done: false, src: 'Đổi tình trạng: Đang thương lượng', key: 'stage:ORG-C3', dept: 'Sale' });
DATA0.webReqs = [
  { id: 'WEB-0412', at: D(0) + ' 09:12', name: 'Chị Lan', phone: '0938 xxx 301', kind: 'Đặt vé', what: 'Đặt combo 2+2 ngày ' + dd(D(5)) + ', đã bấm thanh toán nhưng chưa nhận vé', problem: 'Thanh toán chưa xác nhận', st: 'Chưa xử lý', ws: 'le', who: '' },
  { id: 'WEB-0411', at: D(0) + ' 08:40', name: 'Trường MN Họa Mi', phone: '0274 xxx 302', kind: 'Hỏi đặt đoàn', what: 'Hỏi chương trình cho 90 bé tháng 3', problem: '', st: 'Chưa xử lý', ws: 'doan', who: '' },
  { id: 'WEB-0409', at: D(-1) + ' 20:05', name: 'Anh Phát', phone: '', kind: 'Đổi ngày', what: 'Xin đổi vé VCN-1912-A1 sang tuần sau', problem: 'Thiếu số điện thoại', st: 'Chưa xử lý', ws: 'le', who: '' },
  { id: 'WEB-0405', at: D(-2) + ' 14:30', name: 'Chị Hương', phone: '0909 xxx 304', kind: 'Đặt vé', what: 'Form báo lỗi khi chọn ngày Tết', problem: 'Lỗi form website', st: 'Đang xử lý', ws: 'le', who: 'CS Linh' },
];

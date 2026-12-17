/* ---------- Rà soát & dữ liệu ---------- */
const MAP = [
  ['Danh sách khách đoàn, tình trạng', 'Sales OS · Sales Pipeline (Giai đoạn, Phụ trách, Hành động tiếp)', 'Khách tôi phụ trách, Cập nhật tình trạng', 'Đã đọc (pipeline_), cần thêm ghi Giai đoạn'],
  ['Khách đã đặt, chăm lại', 'Sales OS · Customer Success', 'Cần chăm sóc lại, Hẹn chăm sóc lại', 'Đã đọc và sửa được (updateCare_)'],
  ['Kho trường thị trường', 'Sales OS · Market Intelligence (5.658 hồ sơ) + _CRM_Backend', 'Chỉ Founder: tìm, phân bổ', 'Chưa có trên web'],
  ['Lịch gọi, gặp trường', 'Sales OS · Sales Workspace', 'Gộp vào Task OS (Bảng việc) có mã khách', 'Đề xuất chuyển, chờ chị duyệt'],
  ['Lịch đoàn', 'Sales OS · Booking Calendar + Báo giá trường · NHẬT KÝ BOOKING', 'Lịch khách · Đoàn', 'Đã đọc (bookings_)'],
  ['Khách lẻ đặt web', 'Sales OS · Đặt vé Web', 'Lịch khách · Khách lẻ, Quét đơn', 'Đã đọc (walkins_)'],
  ['Khách lẻ đặt TikTok, Zalo, điện thoại', 'Chưa có chỗ ghi', 'Nhập booking thủ công → thêm dòng Đặt vé Web, Nguồn = kênh', 'Cần làm'],
  ['Hồ sơ khách lẻ', 'Sales OS · Khách lẻ (mã KL, đồng bộ từ Booking Data Migration)', 'Hồ sơ 360 khách lẻ', 'Chưa có trên web'],
  ['Yêu cầu từ website', 'Sales OS · Yêu cầu website', 'Khách hỏi thông tin, Yêu cầu đặt chỗ', 'Chưa có trên web'],
  ['Khiếu nại, hỗ trợ', 'Sales OS · Khiếu nại & phản hồi (Mã vụ, Trạng thái…)', 'Hỗ trợ & khiếu nại, AI chuyển giao', 'Ghi được 1 dòng qua Sự cố; cần thêm cột Loại, Customer ID, Kênh, AI'],
  ['Đơn, hợp đồng, cọc', 'Sales OS · Orders & Contracts + Financial OS', 'Tạo hồ sơ hợp đồng, phiếu cọc', 'Chưa có trên web'],
  ['Giá theo sĩ số', 'Báo giá trường · BẢNG GIÁ DỊCH VỤ (Mã chương trình, 4 bậc)', 'Khối B thẻ gói', 'Cần đọc'],
  ['Giá vốn gói', 'Product OS · Gói & Combo (vốn thấp, vốn cao)', 'Khối E nội bộ, kiểm giá sàn', 'Cần đọc'],
  ['Hoạt động, định mức', 'Product OS · Định mức, Master Bảng giá', 'Chương trình thiết kế riêng', 'Cần đọc'],
  ['Thực đơn', 'Báo giá trường · THỰC ĐƠN (5 phần bé, suất cô 69.000)', 'Khối C', 'Cần đọc'],
  ['Ưu đãi, phí giới thiệu', 'Báo giá trường · ƯU ĐÃI & GIỚI THIỆU', 'Khối D, phí GT nội bộ', 'Cần đọc'],
  ['Quyền Sale', 'Sales OS · Phạm vi quyền Sale (chị chốt 08/12)', 'Kiểm tra báo giá, quyền duyệt', 'Đưa thành bảng số máy đọc được'],
  ['In báo giá, phiếu cọc', 'Báo giá trường · HỒ SƠ IN, TẢI HỒ SƠ PDF', 'Xuất PDF, link gửi khách', 'Dùng lại mẫu đang có'],
  ['Việc', 'Task OS · Bảng việc (thêm cột Mã khách như Mã dự án, Khóa tự động; checklist ghi ở Ghi chú)', 'Hôm nay, Khách & follow-up, Điều phối', 'Đã đọc, ghi được'],
  ['Tủ hồ sơ, link khách', 'Customer & Sales OS · Hồ sơ & link (tạo 17/12)', 'Tủ hồ sơ trong hồ sơ khách 360', 'Tab đã tạo, chưa nối web'],
];
const FLAGS = [
  ['g', 'Đã chốt 17/12: thống nhất mã ưu đãi', 'Chị đồng ý dùng một bộ mã trong file báo giá · tab ƯU ĐÃI & GIỚI THIỆU. Khi đưa lên, em sửa "Bé gặp lại Ngoại" và T12-LANDAU về một mã, ghi rõ đang chạy hay chưa.'],
  ['g', 'Đã chốt 17/12: quyền giá chỉ ở Customer & Sales OS', 'Mã, giảm giá, món, ưu đãi, quyền Sale nằm ở Customer & Sales OS. Product OS chỉ lưu thông tin sản phẩm và giá vốn, đi theo Sales OS. Bản nháp Quyền giá Sales trong Product OS sẽ đánh dấu "không dùng".'],
  ['g', 'Đã chốt 17/12: 9 tình trạng của chị là chính thức', 'Khi đưa lên, em thêm "Đã gửi chương trình", "Đã hẹn gặp", "Cần chăm sóc lại" vào _DanhMuc (thêm giá trị, không xoá giá trị cũ).'],
  ['g', 'Đã chốt 17/12: đoàn người lớn, khách nước ngoài báo giá riêng', 'Mẫu báo giá riêng (theo người, ngôn ngữ, món). Trước khi có bảng giá, báo giá đoàn khách đi Vàng để chị duyệt.'],
  ['g', 'Đã làm 17/12: tủ hồ sơ trong Customer & Sales OS', 'Tab "Hồ sơ & link" đã tạo (mới, trống, có dòng tiêu đề). Web đọc và gửi link từ đây. Bản cũ ghi "Đã thay" để ẩn, không xoá.'],
  ['r', 'Giá vốn Nông Dân Nhí có 3 con số', 'Phạm vi quyền Sale ghi vốn ~107.350. Product OS · Gói & Combo ghi 93.654 (thấp) – 138.763 (cao) cho đoàn 30 bé. Product OS ghi vốn mã VCN-CT-NDN-01 là 18.334 (nghi thiếu). Bản thử dùng vốn cao 138.763 cho chắc.'],
  ['a', 'Giá dịch vụ bổ sung còn là giá mẫu', 'BẢNG GIÁ DỊCH VỤ ghi "VÍ DỤ" cho chụp ảnh, ăn xế, nước, video, quà; dòng danh mục bên dưới đang báo #REF!.'],
  ['a', 'Chưa rõ giá đã gồm thuế chưa', 'Không thấy nguồn ghi giá trường gồm VAT hay chưa. Bản thử tạm coi giá đã gồm 8%.'],
  ['a', 'Nhật ký booking có mã trùng', 'BK-20261015-01 xuất hiện 2 dòng với 2 số tiền khác nhau (9.929.500 và 8.454.500), đang ghi "Trùng mã · cần đối chiếu".'],
  ['a', 'Booking Calendar thiếu Customer ID và Sức chứa', 'Các dòng hiện có trống Customer ID, Sức chứa trống nên "Còn lại" ra số âm. Lịch khách cần sức chứa thật theo ngày.'],
  ['a', 'Trạng thái hỗ trợ', 'Khiếu nại & phản hồi dùng 4 trạng thái. 8 trạng thái chị muốn cần thêm 4 giá trị vào _DanhMuc.'],
];
const API = [
  ['POST', 'ai/khach', 'Tìm hoặc tạo khách theo SĐT, Zalo ID, email. Kiểm trùng trước khi tạo.', 'Customer ID'],
  ['POST', 'ai/yeu-cau', 'Ghi yêu cầu hỗ trợ: kênh, lúc liên hệ, tóm tắt, đã tư vấn gì, Booking ID, vấn đề, ưu tiên, người chịu trách nhiệm, hạn, hành động tiếp, link hội thoại. Trùng khách + vấn đề đang mở thì gắn vào mã cũ.', 'Ticket ID'],
  ['POST', 'ai/chuyen-giao', 'Chuyển cho nhân viên theo 9 tình huống, tự tạo việc trong Task OS (khóa chống trùng ai:TicketID), khẩn thì báo quản lý.', 'Task ID'],
  ['GET', 'ai/khach/{id}', 'Đọc tên, lịch sử đặt, booking sắp tới. Không trả giá vốn, phí giới thiệu, ghi chú nội bộ.', ''],
  ['GET', 'ai/lich-trong', 'Hỏi ngày còn chỗ, sức chứa còn lại, giá vé lẻ đang bán.', ''],
];

V.rasoat = () => `<div class="card sec" style="margin-bottom:14px"><h2>💡 Gợi ý hướng đi cho chị chọn<span class="r">${noteBtn('rasoat-ideas')}</span></h2>${IDEAS.map(([t, d]) => `<div class="flag g"><b>${esc(t)}</b><div class="sm">${esc(d)}</div></div>`).join('')}</div>
  <div class="note">Kết quả rà soát ngày ${dd(iso(T0))}: đọc Customer & Sales OS, VCN Bảng báo giá trường, Product & Service OS, Sổ tay tư vấn Sales và mã nguồn noibo. Chưa sửa gì trong các file.</div>
  <div class="card sec" style="margin-bottom:14px"><h2>Điểm cần chị chốt · ${FLAGS.length}<span class="r">${noteBtn('rasoat-flags')}</span></h2>${FLAGS.map(([l, t, d]) => `<div class="flag ${l === 'r' ? '' : l}"><b>${esc(t)}</b><div class="sm">${esc(d)}</div></div>`).join('')}</div>
  <div class="card sec" style="margin-bottom:14px"><h2>Bảng ghép nguồn dữ liệu và thao tác web<span class="r">${noteBtn('rasoat-map')}</span></h2><div class="scroll"><table class="stack"><thead><tr><th>Phần việc</th><th>Nguồn gốc (giữ nguyên)</th><th>Thao tác trên web</th><th>noibo hiện nay</th></tr></thead><tbody>${MAP.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
  <div class="card sec" style="margin-bottom:14px"><h2>Cổng cho AI Customer Service<span class="r">${noteBtn('rasoat-api')}</span></h2><p class="sm" style="margin-top:0">AI dùng một khoá riêng, máy chủ noibo kiểm khoá và chỉ cho đọc, ghi đúng các cột được cấp. AI và nhân viên dùng chung hồ sơ trong Sales OS, không có sổ riêng cho AI.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Kiểu</th><th>Đường dẫn</th><th>Làm gì</th><th>Trả về</th></tr></thead><tbody>${API.map((r) => `<tr>${r.map((x, i) => `<td>${i === 1 ? '<code>/api.php?a=' + esc(x) + '</code>' : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="sm muted">Cần kiểm thực tế: Zalo OA, Facebook Messenger có API gửi về được; TikTok chưa chắc có, nên giữ nhập tay.</p></div>
  <div class="card sec"><h2>Thứ tự làm sau khi chị duyệt bản thử<span class="r">${noteBtn('rasoat-plan')}</span></h2><ol class="sm" style="margin:0;padding-left:20px">
  <li>Sao lưu Sales OS và file báo giá, thêm cột mới (không đổi cột cũ): Task OS thêm Mã khách, Khóa tự động; Khiếu nại thêm Loại, Customer ID, Kênh, Từ AI.</li>
  <li>Hồ sơ khách 360 và cập nhật tình trạng trên noibo (nhánh thử, chị xem trước khi lên).</li><li>Công cụ báo giá đọc giá từ file báo giá và Product OS, lưu phiên bản vào Nhật ký booking.</li>
  <li>Lịch khách hai không gian, nhập booking tay cho khách lẻ.</li><li>Cổng AI, việc tự tạo, cảnh báo khẩn.</li></ol>
  <p class="sm muted">Mỗi bước làm trên nhánh thử của repo và bản sao file, có bản sao lưu để quay lại. Production chỉ đổi khi chị duyệt.</p></div>`;

/* ---------- Chỉnh & góp ý ---------- */
const changed = (k) => JSON.stringify(S.cfg[k]) !== JSON.stringify(CFG0[k]);
function summary() {
  const out = ['GÓP Ý BẢN THỬ PHÒNG SALE · ' + dd(iso(T0)), ''];
  Object.entries(S.notes).filter(([, v]) => v.trim()).forEach(([k, v]) => out.push(`[Ghi chú · ${(SCHEMA[k] || {}).t || k}] ${v.trim()}`));
  Object.keys(SCHEMA).filter(changed).forEach((k) => { out.push('', `[Đã sửa danh mục · ${SCHEMA[k].t}]`); S.cfg[k].forEach((r, i) => out.push(`${i + 1}. ` + SCHEMA[k].f.map(([f, l]) => `${l}: ${r[f] ?? ''}`).join(' | '))); });
  return out.join('\n');
}
V.gopy = () => `<div class="note">Bật "✎ Chế độ chỉnh" ở góc trên, rồi bấm nút vàng ở từng phần để sửa, thêm, bỏ, đổi thứ tự hoặc ghi chú. Mọi chỉnh sửa được giữ trên máy chị. Xong chị bấm "Chép bản góp ý" rồi dán vào tin nhắn cho em (hoặc để bình luận ngay trên trang), em đưa vào bản thật.</div>
  <div class="row" style="margin-bottom:14px"><button class="btn sun" data-copy="1">Chép bản góp ý</button><button class="btn ghost" data-resetall="1">Trả mọi thứ về ban đầu</button></div>
  <div class="grid g3">${Object.entries(SCHEMA).map(([k, s]) => `<div class="card"><div class="t">${esc(s.t)}</div><div class="s">${S.cfg[k].length} dòng${changed(k) ? ' · <b style="color:var(--amber)">chị đã sửa</b>' : ''}${S.notes[k] ? ' · có ghi chú' : ''}</div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-edit="${k}">✎ Sửa, thêm</button></div></div>`).join('')}</div>
  <div class="card" style="margin-top:14px"><h2>Bản góp ý hiện tại</h2><pre style="white-space:pre-wrap;font:13px/1.5 inherit;margin:0">${esc(summary())}</pre></div>`;

/* ---------- Lớp nổi ---------- */
const layer = (h) => { $('#layer').innerHTML = h; const f = $('#layer [autofocus]') || $('#layer button'); f?.focus(); };
const closeLayer = () => { $('#layer').innerHTML = ''; };
const modal = (title, body, foot) => layer(`<div class="modal" data-close="1"><div class="mbox" role="dialog" aria-label="${esc(title)}"><div class="row"><h3 style="flex:1">${esc(title)}</h3><button class="btn sm ghost" data-close="1" aria-label="Đóng">✕</button></div>${body}<div class="row" style="margin-top:14px;justify-content:flex-end">${foot || ''}</div></div></div>`);

let EK = null, ED = null;
function editor(k) {
  EK = k; ED = clone(S.cfg[k] || []); drawEditor();
}
function drawEditor() {
  const s = SCHEMA[EK];
  modal(s.t, `<p class="sm muted">Sửa thẳng trong ô, ↑↓ đổi thứ tự, ✕ bỏ dòng, ＋ thêm dòng. Bấm Lưu để thấy thay đổi trên bản thử.</p>
    ${ED.map((r, i) => `<div class="erow">${s.f.map(([f, l, t]) => `<label>${esc(l)}<input id="ed-${i}-${f}" data-ei="${i}" data-ef="${f}" ${t === 'n' ? 'type="number" step="any"' : ''} value="${esc(r[f] ?? '')}"></label>`).join('')}<div class="ctl"><button type="button" data-emv="${i}" data-d="-1" aria-label="Lên">↑</button><button type="button" data-emv="${i}" data-d="1" aria-label="Xuống">↓</button><button type="button" data-erm="${i}" aria-label="Bỏ dòng">✕</button></div></div>`).join('')}
    <button class="btn sm ghost" data-eadd="1">＋ Thêm dòng</button>
    <label class="sm muted" style="display:block;margin-top:12px">Ghi chú của chị cho phần này<textarea id="ed-note">${esc(S.notes[EK] || '')}</textarea></label>`,
    `<button class="btn ghost" data-ereset="1">Về mặc định</button><button class="btn sun" data-esave="1">Lưu</button>`);
}
function noteModal(k) {
  modal('Ghi chú cho phần này', `<p class="sm muted">Chị muốn đổi, thêm gì ở phần này thì ghi lại, em đưa vào bản thật.</p><textarea id="nt" style="min-height:140px" autofocus>${esc(S.notes[k] || '')}</textarea>`, `<button class="btn sun" data-nsave="${esc(k)}">Lưu ghi chú</button>`);
}

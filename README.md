# VCN Nội bộ · noibo.vuoncuangoai.com

Trang nội bộ Vườn Của Ngoại: Hôm nay, Định hướng (dự án chiến lược), Booking, Khách (pipeline + cần chăm), Khu vườn, Việc (cập nhật Task OS), Thu chi (nhập nhanh vào Financial OS), Quản trị người dùng.

## Cách chạy
- PHP 8.1+, không cần cài thêm gì, không cần build.
- Dữ liệu: Google Sheets → Apps Script `apps-script/Code.gs` (Web app) → `api.php` lưu đệm 5 phút ở `data/cache.json`.
- Đăng nhập: số điện thoại + mã PIN (4–8 số), nhớ 30 ngày. Chị tạo người dùng ở trang Quản trị. Sai 5 lần khoá 15 phút.
- Vai trò: `chi` (tất cả + quản trị), `sale`, `dieuhanh`. Sale và Điều hành xem mọi trang; ở Thu chi chỉ thấy khoản mình nhập.

## Triển khai trên Hostinger (Business)
1. Apps Script: tạo project mới "VCN Nội bộ · API", dán `apps-script/Code.gs`. Chọn hàm `taoKhoa` → Run → cấp quyền → mở Execution log, chép khoá. Deploy → New deployment → Web app → Execute as **Me**, Who has access **Anyone** → chép link `/exec`.
2. hPanel → noibo.vuoncuangoai.com → Advanced → Git: nối repo này, nhánh `main`, thư mục `public_html`. Bật Auto deployment (webhook).
3. Mở https://noibo.vuoncuangoai.com → dán link `/exec` và khoá (web tự kiểm với Google, lưu vào `data/config.json`) → tạo tài khoản chị → Quản trị → thêm Sale, Điều hành. Không cần sửa file trên Hostinger. (Vẫn dùng được `config.php` như cũ.)
4. Đổi khoá sau này: chạy lại `taoKhoa`, rồi Quản trị → Kết nối Google.
5. Advanced → Cron Jobs: mỗi 5 phút chạy `php public_html/cron.php`.

## Lưu trên web trước (hàng chờ chung)

Chị chốt 17/12: mọi phòng lưu trên máy chủ web trước (nhân viên thấy ngay), Google Sheets chỉ là bản lưu trữ, nhận theo đợt.
- `app/outbox.php`: hàng chờ `data/outbox.json`. Bấm lưu thì thêm 1 dòng và ghép ngay vào `data/cache.json`; lấy bản mới từ Sheets thì các dòng còn chờ được ghép lại lên trên.
- Tự gửi mỗi 30 phút, không cần cron Hostinger (`app/auto.php`): trang nào đang mở cũng tự làm mới mỗi phút, đến hạn thì máy chủ gửi ngầm sau khi trả lời. Ban đêm: Apps Script `guiHangChoNoibo` (cài bằng `caiLichGuiNoibo`, mỗi 30 phút) gọi `cron-web.php?key=…`. `cron.php` vẫn dùng được nếu có cron. Chị bấm "Gửi ngay" trên trang.
- Lỗi mạng: giữ nguyên, đợt sau gửi lại. Lỗi do dữ liệu: thử 3 đợt rồi để ở "chưa gửi được" cho chị xem, chị bấm Bỏ.
- File đính kèm nằm tạm ở `data/outbox-files/`, lên Drive xong thì xoá. Trần 5 GB: chạm trần thì không nhận file mới, không bao giờ xoá file chưa lên Drive.
- Phòng nào đã chuyển: `OB_ROOMS` trong `app/outbox.php`: `viec` (giao, sửa, cập nhật, duyệt việc, đơn nghỉ), `sale` (tình trạng, phụ trách, khách mới, khách cần chăm), `thuchi` (nhập nhanh, đề nghị chi, duyệt, đã trả), `suco`, `gopy`, `vuon` (tình trạng khu, vấn đề). Còn ghi thẳng: giao thị trường, dịch vụ mới, tạo chiến lược/dự án mới và phân quyền dự án trên trang Định hướng (cần mã, dòng ngay). Mã việc mới do web cấp; Apps Script trùng mã thì cấp số khác và web đổi theo.
- Chiến lược, Định hướng: trang Định hướng và nút 💡 (sửa chiến lược, sửa dự án, ý tưởng, KPI chính, trọng tâm) ghi vào hàng chờ của Phòng Chiến lược (`data/chienluoc.json`, `cl_put`), cùng chỗ với trang Phòng Chiến lược. `cl_overlay` ghép phần chờ vào dữ liệu trang chính; "Gửi ngay" gửi cả hai hàng chờ.
- Apps Script cần bản có `rowByCode_` và `stampOf_` (tìm dòng theo mã, ghi giờ lúc bấm lưu).

## Phòng Sản phẩm (sanpham.php)
- Trang đầy đủ trong khung của phòng 'sanpham', cần quyền `sanpham` (mặc định chỉ chị). Mã nguồn ở `tools/san-pham/src`, ghép bằng `python3 tools/san-pham/build.py` ra `app/san-pham.html`.
- Phát triển 4 bước: Ý tưởng → Cấu phần → Chi phí và giá → Duyệt và ra mắt. Chương trình ra mắt, mã ưu đãi nằm cuối tab Marketing của món; Đo lường làm sau mở bán, nằm cuối tab Review & sự cố.
- Dự án & task: dự án thật (Định hướng) và việc thật (Task OS, ghi chú "SP: mã") đọc qua `sanpham-api.php?a=links`; gắn nhiều dự án (lưu web, `plinks`); giao task đi qua hàng chờ Phòng Việc (`qv_add`).
- Hồ sơ: nút "Tạo thư mục sản phẩm" gọi Apps Script `spFolder` (thư mục `MÃ · Tên` trong 05. Hồ sơ từng sản phẩm, 6 ngăn, đếm file), lưu link ở `folders`.
- Ưu đãi: trang món › Marketing › ＋ Tạo ưu đãi ghi vào ưu đãi chung (tab Mã ưu đãi, qua `mk_put` của Phòng Marketing), Người tạo = Phòng Sản phẩm, Gắn mã = mã món, Thuộc chiến dịch để trống, Tình trạng Chưa duyệt.
- Hàng chờ gửi Drive không còn tab trong phòng: xem ở Quản trị › Lịch sử gửi; Gửi ngay gửi luôn hàng chờ này.
- Sửa trên trang lưu vào `data/sanpham.json` qua `sanpham-api.php` (state + hàng chờ). Cron gửi hàng chờ lên Drive lúc 12:00 và 21:00 (Apps Script `spSync`, thư mục "Phòng Sản phẩm · Hàng chờ ghi OS"), gửi xong xoá hàng chờ. Không ghi thẳng vào Product OS; Claude đọc file đợt rồi ghi sau khi chị xác nhận.

## Phòng Chiến lược (chienluoc.php)
- Trang đầy đủ trong khung phòng 'chienluoc' (quyền `chienluoc`, chị). Mã nguồn `tools/chien-luoc/src`, ghép bằng `python3 tools/chien-luoc/build.py` ra `app/chien-luoc.html`.
- Đọc Strategy OS, Task OS từ bộ đệm chung; sản phẩm (Product OS) và chiến dịch (Marketing OS) qua `what=mkt`, đệm 20 phút ở `data/chienluoc-mkt.json`.
- Sửa, tạo dự án, tạo việc, ý tưởng, yêu cầu Marketing lưu trên web trước (`data/chienluoc.json`, hàng chờ). Cron gửi một đợt mỗi 30 phút (hoặc chị bấm Gửi ngay): Strategy OS (stratEdit, projEdit, projAdd, idea), Task OS (addTask), Marketing OS · Yêu cầu các phòng (mktSave). Gửi xong xoá khỏi hàng chờ; dự án mới mang mã tạm NEW-xxx tới khi có mã thật.
- Ảnh bìa, kho tư liệu (link), sản phẩm chọn cho chiến lược chỉ lưu trên web. Nhờ AI = một việc cho "Trợ lý AI" trong Task OS.

## Phòng Tài chính (taichinh.php)
- Trang đầy đủ trong khung phòng 'taichinh' (quyền `taichinh`, mặc định chỉ chị). Mã nguồn `tools/tai-chinh/src`, ghép bằng `python3 tools/tai-chinh/build.py` ra `app/tai-chinh.html`. API: `taichinh-api.php`.
- Đọc Financial OS qua `what=fin` của Apps Script (`fin_`): KeHoach (dự toán), 06_DongTien, Nhập nhanh, AP/AR/TamUng, 04_TaiKhoan (không lấy số tài khoản). `data_for` bỏ `fin` khỏi trang chính.
- Dự án = Mã dự án. Dự toán: mỗi dòng KeHoach là một cấu phần (Danh mục) thu hoặc chi, cột "Mã booking / dự án". Thực tế: 06_DongTien + Nhập nhanh chưa vào sổ theo cột Mã dự án, Danh mục; phiếu đã trả chưa vào sổ cũng tính. Lời = thu trừ chi.
- Ghi (hàng chờ chung, phòng `taichinh`): `finPlan` thêm/sửa/bỏ dòng KeHoach (bỏ = Tình trạng web "Đã bỏ", không xoá dòng); `finTag` chỉ ghi 2 ô Mã dự án, Danh mục. Duyệt chi, đã trả, đề nghị chi, duyệt đề xuất ngân sách dùng lại api.php.
- Apps Script phải có `fin_`, `finPlan_`, `finTag_` trước khi lên web.
- Tab "Tiền của chị" (`tools/tai-chinh/src/money.js`): số dư tài khoản VCN (04_TaiKhoan), VCN nợ chị (AP_PhaiTra loại "VCN nợ chị"), dòng tiền 30 ngày theo tuần (lịch đoàn × giá gói, vé khách lẻ còn lại, KeHoach, phiếu đã duyệt, AP/AR có hạn). Tab "Lời lỗ": theo tháng/quý/năm, từng đoàn tạm tính bằng số bé × giá trường và vốn cao của gói (Product OS · Gói & Combo, `fin.pkg`); đoàn [THỬ]/[TEST] không cộng.
- Tab "Chờ quyết nhanh" (mặc định): phiếu chi chờ duyệt, cọc đoàn chờ xác nhận (đọc data/close_flow.json: bước hd xong, coc chưa xong; bấm xác nhận gọi api.php closeFlow step coc), đề xuất ngân sách, phiếu đã duyệt chờ trả, việc Tài chính trong Task OS. Menu trái có mục Phòng Tài chính (#taichinh, #taichinh-loilo mở thẳng tab).
- Phần sổ sách (tools/tai-chinh/src/books.js, 18/12):
  - Phiếu thu chi: số phiếu PT-/PC-năm-0001 do web cấp, lưu data/vouchers.json, in khổ A5. Lập phiếu cho khoản đã có chỉ cấp số; lập phiếu mới ghi Nhập nhanh (taichinh-api a=voucherNew → quickEntry, có Danh mục).
  - Công nợ: Trả / Hoàn chị / Thu / Thu hoàn ứng lập phiếu gắn mã khoản nợ; dòng hiện "đang trả" tới khi Nhập nhanh vào sổ 06.
  - Quỹ: chốt số dư đầu kỳ, kiểm quỹ (a=acc → Apps Script finAcc_ ghi 04_TaiKhoan: Số dư đầu kỳ, Ngày đầu kỳ, Số dư đối chiếu, Ngày đối chiếu, Người đứng tên / giữ; ghi thêm Ghi chú).
  - Thuế: tạm tính thuế hộ kinh doanh 2026 (ngưỡng 1 tỷ/năm; GTGT % trên toàn bộ doanh thu khi vượt; TNCN % trên phần vượt hoặc 15% thu nhập), theo quý, hạn khai, quỹ thuế nên để riêng. Cài đặt (đơn vị, MST, tỷ lệ, nhóm ngành từng cấu phần, từng khoản) lưu data/tax.json, chỉ chị sửa (a=taxSave).
- Dự án chưa có dòng dự toán chi thì lấy ngân sách đã duyệt (Strategy OS) làm dự toán chi. Sổ thu chi có "Gắn hàng loạt" (`a=tagMany`, mỗi khoản một dòng finTag), gợi ý dự án theo chữ trùng tên dự án và khoản đã gắn, cấu phần theo từ khoá.

## Phòng Nhân sự (nhansu.php)
- Trang `app/nhan-su.html` (viết tay, không cần build), API `nhansu-api.php`, thư viện `app/nhansu.php`. Ai đăng nhập cũng mở được tab **Của tôi** (menu trái): hồ sơ, đào tạo (tự tích "Em đã học"), đánh giá và lương chị đã duyệt, chấm công tháng, xin nghỉ việc.
- Quyền: `phong_nhansu` (Tổng quan, Hồ sơ, Đánh giá, Chấm công, Đào tạo, Nghỉ phép/nghỉ việc), `nhansu_luong` (Lương bổng, khoản trả thêm, cột lương trong hồ sơ), `nhansu_hnv` (Vận hành: chỉ hoạt náo viên, không thấy lương, hồ sơ người khác; permsVer 9 thêm cho vai trò Điều hành). Duyệt đánh giá, chấm công tháng, lương, khoản trả thêm, đơn nghỉ việc: chỉ chị.
- Đọc People OS riêng qua Apps Script `what=ns` (`ns_`), đệm 10 phút ở `data/nhansu-cache.json`, **không** vào bộ đệm chung (lương không lộ ra trang chính).
- Ghi: hàng chờ chung, phòng `nhansu`, một lệnh `nsSave {kind, key, cols}` (person, eval, att, pay, extra, quit, train). Apps Script tìm dòng theo khoá (Tháng + Mã nhân sự, Mã khoản, Mã), không có thì dòng trống đầu tiên, **không đè ô công thức**. Lương duyệt xong tự chốt cơ sở, mức lương, công chuẩn kỳ (AN:AP). Thay đổi ghép ngay lên bản đọc qua `data/nhansu-pend.json`.
- Tab mới Apps Script tự tạo trong People OS: `Nghỉ việc`, `Tiến độ đào tạo` (Mã = `NS-002|VT04-0`). Mã người: NS- nhân viên, HNV- hoạt náo viên, TV- thời vụ.
- Apps Script phải có `ns_`, `nsSave_` (deploy bản mới) trước khi lên web.
- Tuyển dụng (21/12, chị dặn lại): tab riêng 📢 Tuyển dụng = Đăng tuyển + Lịch phỏng vấn. Đăng tuyển: People OS tab `Đăng tuyển` (khoá `Mã đợt` TD-yymm-nn, `nsSave` kind `tuyen`). Lịch phỏng vấn: Phòng Nhân sự nhập trên web, People OS tab `Lịch phỏng vấn` (khoá `Mã` PV-yymm-nn, `nsSave` kind `pv`, chỉ Phòng Nhân sự thấy vì có SĐT). Bước: Đã hẹn → Đã phỏng vấn → Làm thử 1 tuần (làm vườn) / Train 1 buổi (bộ phận khác, Vận hành) → đánh giá nhanh → Thử việc 1 tháng 85% lương (làm vườn, 8 triệu) → Đã nhận việc (lương cứng). Từ ứng viên tạo hồ sơ nhân viên, gắn `Mã nhân sự`.
- Sắp xếp lại 21/12 (chị duyệt): tab Tổng quan & lịch (ô số + lịch nhân sự tuần/tháng, lọc Cố định/Thời vụ/HNV, nghỉ màu đỏ; ca từ Order nhân công Vận hành, nghỉ từ Lịch nghỉ), Hồ sơ (Cố định · Thời vụ · HNV · Đã nghỉ), Nghỉ việc (xử lý đơn, cột `Xử lý` tab Nghỉ việc, `a=quitStep`), Lương & chế độ theo bộ phận (People OS tab `Chế độ theo bộ phận`, `nsSave` kind `chedo`). Đơn nghỉ ghi kèm `Mã nhân sự` (Lịch nghỉ cột L). Vận hành (`nhansu_hnv`) xem danh sách mọi người (cột NS_BASIC, không lương cố định), thêm/sửa thời vụ + HNV.
- Chấm công & đánh giá (21/12): một tab, 3 phần Chấm công, Đánh giá tháng, Làm thử / thử việc (link cũ `#chamcong`, `#danhgia` vẫn mở đúng phần). People OS vẫn tách tab.

## Trang Việc tiếng Anh (work.php, chị giao 23/12/2026)
- Cho nhân sự nước ngoài, chỉ phần làm việc: Today, Assigned, My week, My score. Chỉ hiện việc có tên người đó. Báo cáo ghi qua `api.php?a=task` như trang chính.
- Bật mặc định: Quản trị › người đó › Ngôn ngữ = Tiếng Anh (hoặc người đó bấm "Always open in English"). Ai mở thẳng `work.php` cũng dùng được.
- Tên việc: ghi "Tiếng Việt / English" trong Task OS thì lấy luôn; không thì `app/viec-en.json`; câu mới nhờ ChatGPT/Gemini dịch bằng khoá ở Phòng AI, lưu `data/viec_en.json`. Chưa có khoá thì hiện tiếng Việt kèm nút mở Google Dịch.
- Kỳ lặp và lịch tuần trong `assets/work.js` (`period`, `planned`, `missed`, `isDone`) phải khớp `assets/app.js` và `app/kpi.php`.

## Bổ sung hình vào báo cáo đã gửi (chị dặn 01/01/2027)
- Việc đã báo xong thì không đòi báo lại. Thêm hình gửi `api.php?a=task` với `bosung`, `day` (việc lặp lại, 14 ngày gần nhất) hoặc giữ nguyên trạng thái (việc giao): `qv_update` giữ ngày giờ báo cũ (`atGoc`), không đổi KPI, không bắt coi lại (`vx_bosung` trong `app/viec.php`).
- Apps Script không đổi: việc lặp lại có thêm một dòng "bổ sung N hình cho ngày …" cùng ngày giờ với lần báo gần nhất. Hình lên Drive xong thì `vx_bosung_link` gắn link vào đúng ngày.

## Nội quy (noi-quy.php, chị dặn 24/12/2026)
- Thêm người ở Quản trị thì bắt buộc chọn Tiếng Việt hay English (`lang`); chọn English thì vào thẳng work.php và nội quy tiếng Anh.
- Mục Nội quy là tab cuối cùng ở menu, ai đăng nhập cũng đọc được; `noi-quy?lang=en` là bản tiếng Anh. Nội dung hai thứ tiếng ở `app/noi-quy.json`, `{days}` và `{max}` lấy theo cài đặt Lịch nghỉ.
- Người làm bấm xác nhận, lưu `data/noiquy.json`. Chưa xác nhận thì Hôm nay, Việc và work.php có dòng nhắc. Tăng `ver` trong file nội dung thì mọi người được nhắc đọc lại.
- Chị và người có quyền `viec_kiem` thấy ai đã đọc. Bạn chưa có tài khoản thì in ra cho đọc; chị không cần ký.

## Lịch sử sửa (app/lichsu.php, chị dặn 19/12)
- Mọi lệnh POST lưu, sửa, xoá, duyệt trả lời thành công tự ghi một dòng (`ls_hook()` cuối lib.php, không cần sửa từng trang): lúc, ai, phòng, sửa gì, chi tiết (bỏ PIN, khoá, ảnh, file). Lưu `data/lichsu/<nhóm>.json`, mỗi nhóm giữ 4.000 dòng mới nhất. Lệnh chỉ đọc nằm trong `LS_SKIP`; trang mới có file `*-api.php` thì thêm vào `LS_SCRIPT`.
- Mỗi phòng có tab 🕘 Lịch sử (`#phong-<phòng>-lichsu`), Quản trị có lịch sử tất cả các phòng. **Chỉ chị thấy** (api `lichsu`, `lichsuDel`). Tích ô từng dòng, Chọn hết, Xoá dòng cũ hơn 30 ngày; xoá chỉ trên web.
- Mỗi 30 phút (auto_run, hoặc Gửi ngay) gửi các dòng mới về tab ẩn "Lịch sử" của từng OS (Apps Script `histLog_`): Việc → Task OS, Sale/Chốt đoàn → Sales OS, Tài chính/Quầy → Financial OS, Vận hành → Operation OS, Kho → Supply OS, Chiến lược → Strategy OS, Marketing, Sản phẩm, Nhân sự → People OS, Chung (góp ý, người dùng, quy trình) → Góp ý hệ thống.

## Không làm
- Không đưa `config.php`, `data/` lên GitHub.
- Sự cố: luôn ghi vào file "VCN Nội bộ · Góp ý hệ thống" tab Sổ sự cố. Khách phàn nàn ghi thêm 1 dòng sang Sales OS · Khiếu nại & phản hồi; An toàn, Cơ sở vật chất, Cây / khu vườn ghi thêm sang Operation OS · Hạng mục & sự cố (cột N–R, ISS mới).
- Ghi vào Sheets chỉ qua các thao tác: cập nhật trạng thái/báo cáo task (Task OS · Giao việc) và thêm dòng Nhập nhanh (Financial OS, trạng thái Chờ đối soát).

## Đào tạo Sale (dao-tao-sale.php, chị dặn 22/12)
- `noibo.vuoncuangoai.com/dao-tao-sale`: 7 mục (clip, bài tập), sơ đồ tình huống, tra câu trả lời, tập báo giá bằng mã trường tập (xong thì xoá mã), trang chấm. Cần đăng nhập và quyền `phong_sale` (học) hoặc `phong_vanhanh` (học và chấm).
- Nội dung khoá ở `app/dts/*.bin` vì kho mã công khai. Chị dán mã mở một lần (`data/dts_key.json`). Đóng gói lại bằng `tools/dao-tao-sale/pack.php`, dùng đúng khoá cũ.
- Đào tạo Sale không có mục riêng ở menu trái (chị dặn 22/12); nhân viên học ở mục Đào tạo, chỉ có bài của vị trí mình (25/12). 7 phần nằm trong Phòng Nhân sự › Đào tạo: lộ trình Sales và từng người (vị trí VT03 hoặc gán thêm lộ trình VT03), kèm tình trạng từng phần; người học vào Của tôi › Học & thưởng. Bộ phận khác có bộ bài mới thì thêm vào `BAI` trong `app/nhan-su.html`. Tình trạng ghép tài khoản với hồ sơ ở `dts_by_ns` (`app/dts.php`). Chị mở khoá bằng link `dao-tao-sale#mo=<mã>`, khỏi dán.
- Bài làm lưu `data/dts.json`, chưa gửi về Sheets. Mã trường tập không tạo khách trong Sales OS.

## Đăng ký ca làm (lichnhansu.php, chị dặn 22/12)
- `noibo.vuoncuangoai.com/lichnhansu`: các bạn xem lịch tháng ca cần người, lương, thưởng, hỗ trợ, yêu cầu rồi đăng ký. Không đăng nhập, không gắn lên website, noindex. Không hiện SĐT, tên đoàn, ghi chú nội bộ.
- Đặt người ở Phòng Vận hành › Điều phối việc (vẫn là order nhân công `data/vhb_glob.json › orders`, thêm open, lock, title, amt, unit, bonus, perks, req, train, job, `reg[]`). Logic ở `app/dangkyca.php`.
- Ai trước được trước. SĐT đã có trong People OS hoặc tài khoản noibo thì nhận ca ngay (vào `names`, ô vai trò, Lịch thời vụ). SĐT mới: tự tạo hồ sơ HNV-/TV- trong People OS và giữ chỗ (`hold`) tới khi Vận hành bấm Nhận (`data/lns_new.json`). Đủ người thì chờ (`wait`), có người bỏ thì tự lên.
- Nhận ca rồi mới thấy link train. Tự bỏ ca trước 24 giờ, chỉ trên máy đã đăng ký (mã máy, máy chủ chỉ lưu bản băm).
- Mẫu từng vị trí (miêu tả, yêu cầu, lương, thưởng, hỗ trợ, link train) lưu về People OS tab `Mô tả ca theo vị trí` (`nsSave` kind `mota`). Apps Script phải có `mota` trước khi lên web.

## Điều phối việc và danh sách hoạt náo viên (chị dặn 28/12)
- Tab con: Tất cả (lịch tháng: mỗi ngày bao nhiêu người, vai trò: tên), Đặt người, Lịch nhân sự hôm nay, Xếp theo vai trò, rồi từng bộ phận (tên bộ phận gọi như trang Việc). Mọi tab dùng chung `vbPool()` và `month` do `cd_staff_month()` gộp từ ô vai trò, ca Đặt người và hoạt náo viên của đoàn.
- Sửa hoạt náo viên (`chotdoan-api.php` op hnvEdit): ghi về People OS qua `ns_save`, bản trên web (`data/hnv.json › ov`) chỉ dùng tới khi People OS đọc về đã có (`cd_hnv_synced`). Ai sửa gì nằm ở `hnv.json › log`. Đổi tên thì ca và vai trò từ hôm nay đổi theo. Số điện thoại phải đủ 10 số và không trùng.

## Phòng Vận hành (vanhanh-bang-api.php)
- Chị chốt 18/12: trưởng Vận hành điều phối mọi nhân sự vườn (xem lịch, khu, lịch nghỉ). Hồ sơ đoàn dùng chung với Sale (meta khung chốt đoàn: món bé, suất cô, ăn riêng, phụ huynh, HNV). Supply dùng chung kho quầy (phiếu nhập, xuất, kiểm kho qua `a=kho`). 7 tab: Hôm nay, Lịch & chốt đoàn, Điều phối nhân sự, Supply, Khu & sự cố, Thu chi, Kết ca.
- Bấm một đoàn (Hôm nay hoặc Lịch) mở trang đoàn: thông tin, Sale bàn giao, hoạt động, định lượng bếp, nguyên vật liệu tự tính (công thức Product OS × sĩ số, so kho quầy), khung chốt đoàn 8 bước, việc Task OS, sự cố.
- Lưu web trước: `data/vhb_YYYY-MM-DD.json` (việc hằng ngày đã tích, kiểm khu, xếp người vào khu/trạm, HNV kết ca từng đoàn, Làm vườn cuối ngày, khoá ca) và `data/vhb_glob.json` (chiến dịch, báo cáo kết ca gửi chị). Chưa đẩy về Sheets.
- Nhân sự chỉ có tên: HNV từ kho HNV (`data/hnv.json`), Làm vườn từ bộ phận Chăm vườn. Không lương, không hồ sơ.

### Kho (Supply)
- Danh mục kho = nguyên vật liệu Product OS (pos_bom) + hàng Vận hành tự thêm (`data/kho_items.json`: items K0001…, over = loại/nhóm/giá ghi đè cho mã Product OS, alerts = giá đổi). Hàm `pos_items()` trong app/pos.php; Quầy (pos-api kho) dùng chung.
- Loại: `nvl` Nguyên vật liệu, `hh` Hàng hoá. Nhóm: KHO_CATS.
- Phiếu `pos_stock_act`: số phiếu PN/PX/PK-yymmdd-nn, lưu giá từng dòng (p), số máy trước kiểm (was). Giá nhập khác giá cũ thì cập nhật giá, ghi alerts và tạo việc Task OS cho chị.
- `vanhanh-bang-api.php` POST a=item thêm/sửa hàng; a=kho kind in/out/huy/check/min; nhập có `paid` thì ghi chi Nhập nhanh chờ Tài chính đối soát.
- 19/12: trang **Kho (Supply)** (`#kho`) là cùng trang kho của Phòng Vận hành, mở cho người có quyền `quay_kho` (Quầy nhập, xuất, huỷ, kiểm như Vận hành). Phiếu ghi `src` quay/vh. Huỷ hàng là phiếu riêng PH-.
- Ghi về Supply OS: `app/supply.php`, mỗi phiếu có số thứ tự `id` (`pos_log_id`), 30 phút một đợt (app/auto.php) gửi Apps Script `supplyLog` → Supply OS tab **Nhật ký kho noibo** (mỗi hàng một dòng, khoá Mã dòng = số phiếu|mã hàng). Không gửi dòng bán tự trừ. Đi riêng, không chặn hàng chờ chung; trạng thái ở data/supply_sync.json.

## Cọc vé web (coc.php, app/vecoc.php)
- Link cho khách `coc.php?b=MÃ&k=chữ ký` (Sale bấm "🔗 Link gửi khách" ở trang đơn): khách thấy QR cọc đúng số tiền, gửi ảnh chuyển khoản (nén ~1400px). Ảnh ở data/vecoc/, trạng thái data/ve_coc.json.
- Lịch khách › Quầy hôm nay có thẻ "Cọc vé web chờ xác nhận"; Sale / Tài chính / chị xem ảnh, bấm Đúng (ghi số tiền) hoặc Chưa đúng (lý do). `vc_overlay` ghép trạng thái vào walkins ngay; Apps Script `veCoc` ghi Sales OS · Đặt vé Web (Đã trả, Còn lại, Thanh toán = Đã cọc, cột Ảnh cọc, Xác nhận cọc).
- Quầy: số tiền trừ trước chỉ lấy "Đã trả" hoặc cọc đã xác nhận (không trừ số cọc yêu cầu khi khách chưa cọc). Quầy có nút 📷 Quét đơn (QR vé, mã vạch món), check-in ngay ở quầy, gắn đoàn trường hôm nay vào hoá đơn.
- Quầy (22/12): mỗi máy ghi "người đứng quầy" (`bill.sell`, localStorage `posNV` theo ngày). Báo cáo quầy › Theo nhân viên có "Quầy tự bán" (`pos_own`: bỏ dòng đơn vé web, tiền trả trước, huỷ, hàng trả, cọc đồ) và Thưởng; mức % và mốc lên mức chị đặt ở đó (`pos_cfg` nvPct, nvGoal, nvPct2).
- Việc › 📸 Việc đã làm (22/12): ai có quyền `viec_kiem` coi lại báo cáo và ảnh, bấm Đạt hoặc Làm lại (bắt buộc ghi lý do). Sổ ở `data/viec_xong.json` giữ 60 ngày (`vx_*` trong app/viec.php), vì Task OS chỉ giữ việc xong 3 ngày. Làm lại việc hằng ngày, định kỳ thì tạo một việc giao mới. Điều hành có Phòng Vận hành được bật quyền này ở permsVer 11.
- Hàng chờ gửi Sheets (22/12): một dòng lỗi dữ liệu không chặn cả hàng nữa (`ob_next` trong app/outbox.php), chỉ các dòng cùng mã đợi. Dòng "chưa gửi được" có nút Gửi lại (`obRetry`). Ô ảnh `.drop` chọn nhiều lần thì cộng dồn, tối đa 10.

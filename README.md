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

## Phòng Sản phẩm (sanpham.php)
- Trang đầy đủ trong khung của phòng 'sanpham', cần quyền `sanpham` (mặc định chỉ chị). Mã nguồn ở `tools/san-pham/src`, ghép bằng `python3 tools/san-pham/build.py` ra `app/san-pham.html`.
- Sửa trên trang lưu vào `data/sanpham.json` qua `sanpham-api.php` (state + hàng chờ). Cron gửi hàng chờ lên Drive lúc 12:00 và 21:00 (Apps Script `spSync`, thư mục "Phòng Sản phẩm · Hàng chờ ghi OS"), gửi xong xoá hàng chờ. Không ghi thẳng vào Product OS; Claude đọc file đợt rồi ghi sau khi chị xác nhận.

## Phòng Chiến lược (chienluoc.php)
- Trang đầy đủ trong khung phòng 'chienluoc' (quyền `chienluoc`, chị). Mã nguồn `tools/chien-luoc/src`, ghép bằng `python3 tools/chien-luoc/build.py` ra `app/chien-luoc.html`.
- Đọc Strategy OS, Task OS từ bộ đệm chung; sản phẩm (Product OS) và chiến dịch (Marketing OS) qua `what=mkt`, đệm 20 phút ở `data/chienluoc-mkt.json`.
- Sửa, tạo dự án, tạo việc, ý tưởng, yêu cầu Marketing lưu trên web trước (`data/chienluoc.json`, hàng chờ). Cron gửi một đợt mỗi 30 phút (hoặc chị bấm Gửi ngay): Strategy OS (stratEdit, projEdit, projAdd, idea), Task OS (addTask), Marketing OS · Yêu cầu các phòng (mktSave). Gửi xong xoá khỏi hàng chờ; dự án mới mang mã tạm NEW-xxx tới khi có mã thật.
- Ảnh bìa, kho tư liệu (link), sản phẩm chọn cho chiến lược chỉ lưu trên web. Nhờ AI = một việc cho "Trợ lý AI" trong Task OS.

## Không làm
- Không đưa `config.php`, `data/` lên GitHub.
- Sự cố: luôn ghi vào file "VCN Nội bộ · Góp ý hệ thống" tab Sổ sự cố. Khách phàn nàn ghi thêm 1 dòng sang Sales OS · Khiếu nại & phản hồi; An toàn, Cơ sở vật chất, Cây / khu vườn ghi thêm sang Operation OS · Hạng mục & sự cố (cột N–R, ISS mới).
- Ghi vào Sheets chỉ qua các thao tác: cập nhật trạng thái/báo cáo task (Task OS · Giao việc) và thêm dòng Nhập nhanh (Financial OS, trạng thái Chờ đối soát).

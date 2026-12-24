const SPACES={A:'Trải nghiệm & dịch vụ',B:'Ẩm thực',C:'Thương mại'};
const KIND={sku:'Bán trực tiếp · SKU tồn kho',made:'Bán trực tiếp · chế biến/dịch vụ',pkg:'Gói, combo, chương trình',comp:'Hoạt động cấu thành gói',partner:'Dịch vụ đối tác',rd:'Đang R&D'};
const CH={V:'Tại Vườn',O:'Online Zite',T:'Đoàn trường',S:'Sàn TMĐT'};
const STAGES=['Ý tưởng','Đánh giá','Thử nghiệm','Chờ duyệt','Sẵn sàng ra mắt','Đang kinh doanh','Đo lường & cải tiến','Tạm ngừng','Loại bỏ'];
const STD=new Set(['VCN-GO-038','VCN-GO-039','VCN-DV-011','VCN-DV-024','VCN-CT-NDN-01','VCN-CT-NQN-01','VCN-CT-NNA-01','VCN-CT-NNA-02','VCN-CT-NNA-03','VCN-GO-008','VCN-CT-TRE-01','VCN-GO-006','VCN-DV-021','VCN-DV-006','VCN-DV-007','VCN-GO-015','VCN-DV-020']);
// id,name,space,group,uom,price,cost,kind,supply,stage,kiot,img,season,channels,owner,note
const R=[
['VCN-MA-018','Cơm quê phần 1 người','B','Món ăn','Phần',129000,75490,'partner','Đặt Hương Đồng Quê + trái cây Vườn','Sẵn sàng ra mắt','','illus1','Quanh năm','V','','Chị duyệt 129.000đ ngày 16/12. Giá đặt đề xuất 60.000đ (trần 68.000đ), chị tự gửi Hương Đồng Quê. Chưa mở bán tới khi lên KiotViet.'],
['VCN-MA-019','Cơm quê phần 2 người','B','Món ăn','Phần',239000,143790,'partner','Đặt Hương Đồng Quê + trái cây Vườn','Sẵn sàng ra mắt','','illus2','Quanh năm','V','','Chị duyệt 239.000đ ngày 16/12. Giá đặt đề xuất 115.000đ (trần 126.000đ).'],
['VCN-MA-009','Cơm quê mẹt','B','Món ăn','Phần',79000,35000,'made','Chưa xác định','Loại bỏ','COMQUE','','—','','','Ngừng bán 16/12, thay bằng VCN-MA-018/019. Đã ghi 08_Ngung_TuChoi.'],
['VCN-GO-038','Gỏi gà măng cụt nguyên con + cháo','B','Món ăn','Mẻ 1,5kg gà',649000,375935,'made','Vườn tự chế biến','Đang kinh doanh','SP000154','kiot','Theo mùa măng cụt','V','','Product Standard v0.2 bản nháp.'],
['VCN-MA-011','Gỏi gà măng cụt nửa con','B','Món ăn','Phần',349000,178000,'made','Vườn tự chế biến','Đang kinh doanh','','','Theo mùa măng cụt','V','',''],
['VCN-GO-039','Gỏi gà không măng cụt','B','Món ăn','Mẻ 1,5kg gà',349000,226650,'made','Vườn tự chế biến','Loại bỏ','SP000232','','—','','','Đã ngừng bán trên KiotViet 08/12.'],
['VCN-MA-010','Mẹt đồng quê','B','Món ăn','Mẹt',349000,180000,'partner','Đặt món bên ngoài','Đang kinh doanh','SP000228','','Quanh năm','V','','Vốn 180.000đ theo giá chị Hạnh giao.'],
['VCN-DV-010','Gà nướng','B','Món ăn','Con',349000,150000,'partner','Đặt món bên ngoài','Đang kinh doanh','GANUONG','drive','Quanh năm','V','',''],
['VCN-DV-009','Cá lóc nướng trui','B','Món ăn','Phần',349000,156500,'partner','Đặt món bên ngoài','Đang kinh doanh','CALOCNUONG','kiot','Quanh năm','V','','Cỡ cá chưa chốt.'],
['VCN-GO-043','Cơm chiên','B','Món ăn','Phần',129000,65000,'partner','Đặt món bên ngoài','Đang kinh doanh','SP000207','drive','Quanh năm','V','','KiotViet gọi là Cơm chiên hải sản.'],
['VCN-GO-042','Mì xào','B','Món ăn','Phần',149000,85000,'partner','Đặt món bên ngoài','Đang kinh doanh','SP000173','kiot','Quanh năm','V','',''],
['VCN-GO-037','Rau luộc/xào thập cẩm','B','Món ăn','Hộp 300g',79000,18000,'partner','Đặt món bên ngoài','Đang kinh doanh','SP000179','kiot','Quanh năm','V','',''],
['VCN-MA-001','Cơm chiên trứng','B','Món ăn','Phần',100000,null,'made','Chưa xác định','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-MA-002','Cơm chiên tỏi','B','Món ăn','Phần',100000,null,'made','Chưa xác định','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-MA-004','Khoai tây chiên','B','Món ăn','Phần',79000,null,'made','Chưa xác định','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-DV-030','Combo ẩm thực 3 · Mâm quê nhỏ gà nướng','B','Combo ẩm thực','Combo 2-3 người',499000,252000,'pkg','Đặt món bên ngoài','Đang kinh doanh','SP000259','','Quanh năm','VO','','Chị duyệt 08/12. Bán thử 2 cuối tuần.'],
['VCN-DV-026','Combo ẩm thực 4 · Mâm quê sum vầy gà nướng','B','Combo ẩm thực','Combo 4-5 người',899000,506000,'pkg','Đặt món bên ngoài','Đang kinh doanh','SP000260','','Quanh năm','VO','','Chị duyệt 08/12.'],
['VCN-DV-028','Combo ẩm thực 5 · Mâm quê nhỏ mẹt đồng quê','B','Combo ẩm thực','Combo 2-3 người',499000,282000,'pkg','Đặt món bên ngoài','Sẵn sàng ra mắt','SP000261','','Quanh năm','VO','','Chị duyệt 08/12. Bán từ 19/12.'],
['VCN-DV-029','Combo ẩm thực 6 · Mâm quê sum vầy mẹt đồng quê','B','Combo ẩm thực','Combo 4-5 người',899000,536000,'pkg','Đặt món bên ngoài','Sẵn sàng ra mắt','SP000262','','Quanh năm','VO','','Chị duyệt 08/12. Bán từ 19/12.'],
['VCN-DV-011','Combo ăn gia đình 1','B','Combo ẩm thực','Combo',1049000,613685,'pkg','Chưa rõ','Đo lường & cải tiến','COMBOAN1','drive','Quanh năm','VO','',''],
['VCN-DV-024','Combo ăn gia đình 2','B','Combo ẩm thực','Combo',799000,495805,'pkg','Chưa rõ','Đo lường & cải tiến','COMBOAN2','drive','Quanh năm','VO','',''],
['VCN-PC-RD-003','Trà tắc (pha chế mới)','B','Pha chế','Ly 450ml',15000,9254,'made','Pha tại Vườn','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-NU-011','Trà tắc (nước pha cũ)','B','Nước pha','Ly',20000,null,'made','Vườn tự pha','Đang kinh doanh','','','Quanh năm','V','','Trùng tên với VCN-PC-RD-003, giá khác.'],
['VCN-YT-026','Nước sâm tại vườn','B','Pha chế','Ly 450ml',15000,9628,'made','Pha tại Vườn','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-NU-016','Nước sâm lạnh','B','Nước pha','Ly',15000,9500,'made','Vườn tự pha','Đang kinh doanh','','','Quanh năm','V','','Có thể trùng VCN-YT-026.'],
['VCN-YT-006','Trà thảo mộc vườn ngoại · bản thử sả lá dứa','B','Pha chế','Ly 450ml',11000,6782,'made','Pha tại Vườn','Thử nghiệm','','','Quanh năm','V','',''],
['VCN-PC-RD-002','Cà phê sữa đá','B','Pha chế','Ly 250ml',25000,15685,'made','Pha tại Vườn','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-NU-001','Nước suối','B','Nước đóng chai','Chai 350ml',10000,2935,'sku','Mua bán lại','Đang kinh doanh','NUOC SUOI','kiot','Quanh năm','VT','',''],
['VCN-NU-006','Coca','B','Nước đóng chai','Chai 390ml',20000,6218,'sku','Mua bán lại','Đang kinh doanh','NUOCNGOT-4','kiot','Quanh năm','V','',''],
['VCN-NU-026','Bia Ken lon','B','Nước đóng chai','Lon',25000,17000,'sku','Mua bán lại','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-AV-001','Kem Celano ốc quế','B','Kem & ăn vặt','Cây',28000,null,'sku','Mua bán lại','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-DV-018','Suất ăn trưa giáo viên','B','Món ăn','Suất',69000,45000,'partner','Đặt món bên ngoài','Đang kinh doanh','COMGIAOVIEN','drive','Quanh năm','T','','KiotViet đang để giá 0.'],
['VCN-HD-056','Ăn trưa + nước cho bé','B','Cấu phần gói trường','Bé',null,35000,'comp','Tổ chức tại Vườn','','','','Quanh năm','T','','Chị xác nhận 35.000đ/bé gồm suất trưa và nước. Không bán lẻ.'],
['VCN-DV-021','Về thăm Ngoại · vé trải nghiệm bé','A','Vé trải nghiệm','Vé/bé',189000,62309,'made','Tổ chức tại Vườn','Đang kinh doanh','VETRAINGHIEM','kiot','Quanh năm','VO','','Một giá lẻ mọi kênh từ 11/12. Bé 159.000đ chỉ trong combo gia đình.'],
['VCN-DV-020','Vé tham quan · tặng nước sâm','A','Vé trải nghiệm','Vé',30000,13628,'made','Tổ chức tại Vườn','Đang kinh doanh','SP000203','drive','Quanh năm','VO','',''],
['VCN-DV-027','Combo gia đình 2+1 · Về thăm Ngoại','A','Combo gia đình','Gói',219000,90000,'pkg','Tổ chức tại Vườn','Chờ duyệt','','','Mùa 12–03','VO','','2 vé tham quan + 1 vé bé 159.000đ, tặng 1 workshop người lớn.'],
['VCN-DV-032','Combo gia đình 2+2 · Về thăm Ngoại','A','Combo gia đình','Gói',378000,152000,'pkg','Tổ chức tại Vườn','Chờ duyệt','','','Mùa 12–03','VO','',''],
['VCN-DV-006','Combo gia đình 2+1 · mùa trái cây','A','Combo gia đình','Gói',419000,222309,'pkg','Tổ chức tại Vườn','Tạm ngừng','COMBO 2','kiot','Mùa trái cây 04–09','VO','','Chỉ bán 01/04–01/09.'],
['VCN-DV-007','Combo gia đình 2+2 · mùa trái cây','A','Combo gia đình','Gói',569000,284618,'pkg','Tổ chức tại Vườn','Tạm ngừng','COMBO 1','kiot','Mùa trái cây 04–09','VO','','Giá vốn chưa gồm suất workshop dùng chung.'],
['VCN-DV-001','Vé hái trái cây người lớn','A','Vé trải nghiệm','Người',150000,72500,'made','Tổ chức tại Vườn','Tạm ngừng','SP000175','kiot','Mùa trái cây 04–09','VO','','Online 130.000đ, tại Vườn 150.000đ.'],
['VCN-CT-NDN-01','Nông Dân Nhí','A','Chương trình trường','Bé / cả ngày',259000,138763,'pkg','Tổ chức tại Vườn','Đang kinh doanh','','','Quanh năm','T','Duy','Không bán trên KiotViet.'],
['VCN-CT-NQN-01','Nếp Quê Cùng Ngoại','A','Chương trình trường','Bé / cả ngày',289000,141622,'pkg','Tổ chức tại Vườn','Đang kinh doanh','','','Quanh năm','T','Duy',''],
['VCN-CT-NNA-01','Nghệ Nhân Nhí · tại Vườn','A','Chương trình trường','Bé / cả ngày',319000,163465,'pkg','Tổ chức tại Vườn','Đang kinh doanh','','','Quanh năm','T','',''],
['VCN-CT-NNA-02','Nghệ Nhân Nhí · Lò lu Tương Bình Hiệp','A','Chương trình trường','Bé / cả ngày',379000,170438,'partner','Làng nghề + Vườn','Đang kinh doanh','','','Quanh năm','T','','Chưa cộng xe.'],
['VCN-CT-NNA-03','Nghệ Nhân Nhí · Sơn mài Tương Bình Hiệp','A','Chương trình trường','Bé / cả ngày',459000,232605,'partner','Làng nghề + Vườn','Đang kinh doanh','','','Quanh năm','T','','Phần làng nghề 80.000–100.000đ/bé dự trù.'],
['VCN-GO-008','Hạt Mầm Xanh','A','Chương trình trường','Bé / cả ngày',259000,140938,'pkg','Tổ chức tại Vườn','Đang kinh doanh','','','Quanh năm','T','',''],
['VCN-CT-TRE-01','Hành trình Tre Xanh','A','Chương trình trường','Bé / cả ngày',389000,null,'partner','Làng tre + Vườn','Đánh giá','','','Quanh năm','T','','Chờ phí điểm đến Phú An. Tách phí điểm đến với phí xe.'],
['VCN-GO-006','Tết Trung Thu · nguyên ngày','A','Chương trình trường','Bé',186000,163405,'pkg','Chưa rõ','Tạm ngừng','','','Trung Thu','T','',''],
['VCN-GO-015','Nông trại + ăn trưa + 2 workshop','A','Chương trình trường','Bé',171000,111317,'pkg','Chưa rõ','Đang kinh doanh','','','Quanh năm','T','',''],
['VCN-CT-CQT-01-NL','Tết Chợ quê · vé người lớn','A','Vé Tết','Vé',180000,125000,'partner','Vườn + Windmill','Sẵn sàng ra mắt','SP000253–256','','Tết 2027','VO','','Phần chia với Windmill chưa chốt.'],
['VCN-CT-CQT-01-BE','Tết Chợ quê · vé bé 3-10 tuổi','A','Vé Tết','Vé',219000,122000,'partner','Vườn + Windmill','Sẵn sàng ra mắt','SP000254','','Tết 2027','VO','',''],
['VCN-CT-CQT-01-GD21','Tết Chợ quê · gia đình 2+1','A','Vé Tết','Vé',549000,null,'pkg','Vườn + Windmill','Chờ duyệt','SP000253–256','','Tết 2027','VO','',''],
['VCN-CT-CQT-02','Bé đón Tết nhà Ngoại (chỉ tại Vườn)','A','Vé Tết','Vé',189000,82000,'made','Tổ chức tại Vườn','Sẵn sàng ra mắt','SP000263','','Tết 2027','VO','','Chạy thử 26–27/12, bán 4 cuối tuần 9/1–31/1/2027.'],
['VCN-HD-022','Workshop làm gốm','A','Workshop','Bé / hoạt động',59000,37834,'comp','Tổ chức tại Vườn','','','','Quanh năm','VT','','Cũng bán lẻ dạng vé trạm VCN-DV-033.'],
['VCN-HD-001','Bắt cá & tắm mưa, tắm sạch lại','A','Hoạt động trải nghiệm','Bé / hoạt động',null,25100,'comp','Tổ chức tại Vườn','','','','Quanh năm','T','',''],
['VCN-HD-034','Đi xe công nông','A','Hoạt động trải nghiệm','Lượt / 2 lớp',null,1600000,'partner','Thuê ngoài · tùy chọn','','','','Quanh năm','T','',''],
['VCN-DV-038','Thuê đồ bà ba','A','Dịch vụ thêm','Bộ',30000,null,'made','Tổ chức tại Vườn','Đang kinh doanh','','','Quanh năm','V','',''],
['R&D-DGMV-INTL','Đám giỗ Miệt Vườn cho khách quốc tế','A','Chương trình','Khách',null,null,'rd','Đối tác lữ hành','Đánh giá','','','—','','','Chưa có giá bán. Lấy báo giá 3 tuyến, chạy thử 12–14 khách.'],
['VCN-KIT-CAY','Kit trồng rau · Bí mật Vườn Ngoại','C','Bộ kit','Hộp',139000,41611,'sku','Vườn mua vật tư, tự đóng gói','Sẵn sàng ra mắt','','','Quanh năm','VOS','Trang','Chị chốt giá 139.000đ ngày 24/12/2026, mua cả hai kit 259.000đ. Mã cũ VCN-YT-005. Vốn theo Product OS 10_DinhMuc KIT-2412-v1 (đơn mua 23/12); công đóng gói 5.000đ còn giả định. Chưa gồm phí sàn, phí giao.'],
['VCN-KIT-GOM','Kit nặn gốm · Gốm nhỏ nhà Ngoại','C','Bộ kit','Hộp',169000,52937,'sku','Vườn mua vật tư, tự đóng gói','Sẵn sàng ra mắt','','','Quanh năm','VOS','Trang','Chị chốt giá 169.000đ ngày 24/12/2026, mua cả hai kit 259.000đ. Mã cũ CHUA-MA-KITGOM; nối Workshop làm gốm VCN-HD-022. Vốn theo Product OS 10_DinhMuc KIT-2412-v1; màu 6 ô 2.500đ và công đóng gói 5.000đ còn giả định, bộ dụng cụ chờ Trang xác nhận (mua lẻ thì vốn tăng 25.620đ).'],
['VCN-KIT-COMBO','Combo 2 kit · rau + gốm','C','Bộ kit','Combo',259000,94549,'sku','Vườn mua vật tư, tự đóng gói','Sẵn sàng ra mắt','','','Quanh năm','VOS','Trang','Chị chốt 259.000đ ngày 24/12/2026 (mua lẻ 308.000đ). Web trang combo 452. Chưa có dòng riêng trong Product OS 01_Master; vốn = 2 kit cộng lại.'],
['CHUA-MA-BOX','Box túi thơm + kit hạt giống','C','Bộ kit','Box',45000,null,'rd','Chưa rõ','Thử nghiệm','','','Quanh năm','T','Trang','Chưa có Product ID. TASK-0137, 0138, 0139 (115 box, CD-TRUONG).'],
['CHUA-MA-MOCUA','Chậu cây, kit trồng cây, kit gốm (ra mắt 27/12)','C','Bộ kit','Bộ',null,null,'rd','Chưa rõ','Đánh giá','','','Quanh năm','VS','Trang','Chưa có Product ID. TASK-0165, 0168 (CD-MOCUA).'],
['CHUA-MA-MCS','Măng cụt sấy','C','Nông sản chế biến','Gói',null,null,'rd','Chưa rõ','Ý tưởng','','','Theo mùa','S','Trang','Chưa có Product ID. TASK-0123, 0124 (CD-MANGCUTSAY).'],
['VCN-NS-003','Xoài','C','Trái cây','Chưa xác nhận',35000,65490,'sku','Chưa rõ','Đang kinh doanh','SP000204','drive','Theo mùa','V','','ĐVT bán chưa xác nhận, giá vốn có thể đang tính theo kg.'],
['VCN-NS-005','Cóc','C','Trái cây','Chưa xác nhận',25000,28750,'sku','Chưa rõ','Đang kinh doanh','TRAICAY-8','drive','Theo mùa','V','',''],
['VCN-NS-001','Mít','C','Trái cây','Chưa xác nhận',30000,29300,'sku','Chưa rõ','Đang kinh doanh','TRAICAY-3','drive','Theo mùa','V','','KiotViet còn SP000171 Mít 30K trùng.'],
['VCN-NS-002','Bưởi','C','Trái cây','Chưa xác nhận',55000,38430,'sku','Chưa rõ','Đang kinh doanh','TRAICAY-6','drive','Theo mùa','V','',''],
['VCN-DV-013','Măng cụt','C','Trái cây','Kg',null,97500,'sku','Nông sản vườn / cần chốt nguồn','Tạm ngừng','SP000208','drive','Theo mùa','V','','KiotViet SP000208 70K và một mã TRAICAY 80K trùng.'],
['VCN-DV-014','Sầu riêng','C','Trái cây','Kg',null,101900,'sku','Nông sản vườn / cần chốt nguồn','Tạm ngừng','SP000180','kiot','Theo mùa','V','','KiotViet SP000180 80K và TRAICAY-1 75K trùng.'],
['VCN-NS-013','Rau sạch','C','Nông sản','Phần',30000,null,'sku','Nông sản vườn','Đang kinh doanh','','','Quanh năm','V','',''],
['VCN-BK-001','Kẹo xí muội','C','Bánh kẹo tuổi thơ','Phần',5000,1444,'sku','Mua bán lại','Đang kinh doanh','BANHKEOTUOITHO-1','drive','Quanh năm','V','',''],
['VCN-BK-002','Bánh bim bim các loại','C','Bánh kẹo tuổi thơ','Phần',5000,1212,'sku','Mua bán lại','Đang kinh doanh','BANHKEOTUOITHO-2','drive','Quanh năm','V','','Nhóm và ĐVT đang báo lỗi #REF!.'],
['VCN-DC-001','Đồ chơi thổi bong bóng','C','Hàng lưu niệm','Phần',5000,2120,'sku','Mua bán lại','Đang kinh doanh','BANHKEOTUOITHO-13','drive','Quanh năm','V','','']
];
const P=R.map(a=>({id:a[0],name:a[1],sp:a[2],grp:a[3],uom:a[4],price:a[5],cost:a[6],kind:a[7],supply:a[8],stage:a[9],kiot:a[10],img:a[11],season:a[12],ch:a[13],owner:a[14]||'',note:a[15]}));
const byId=Object.fromEntries(P.map(p=>[p.id,p]));
const CONF=[
{id:'VCN-CT-CQT-02',t:'Bé đón Tết nhà Ngoại: Master Bảng giá 189.000đ, Product Development ghi "chị duyệt 08/12: vé bé 199.000đ"',src:'Master Bảng giá · Product Development'},
{id:'VCN-DV-021',t:'Về thăm Ngoại: Giá Quầy & Online chốt 189.000đ mọi kênh (11/12), Product Standard vẫn ghi 159.000đ online / 189.000đ tại Vườn',src:'Giá Quầy & Online · Product Standard'},
{id:'VCN-DV-027',t:'Combo Về thăm Ngoại 2+1 / 2+2: Giá Quầy ghi đã chốt 11/12, Product Development vẫn để Chờ duyệt, chưa có mã KiotViet',src:'Giá Quầy & Online · Product Development'},
{id:'VCN-CT-CQT-01-GD21',t:'Vé gia đình Tết Chợ quê: Master 549.000đ / 749.000đ, KiotViet vẫn 529.000đ / 699.000đ',src:'Master Bảng giá · Product Development (ghi chú KiotViet)'},
{id:'VCN-GO-042',t:'Mì xào: Master và KiotViet 149.000đ, cấu phần combo 4/6 ghi giá lẻ 129.000đ',src:'Master · KiotViet · Product Development'},
{id:'VCN-GO-037',t:'Rau luộc/xào: Master và KiotViet 79.000đ, cấu phần combo ghi giá lẻ 69.000đ',src:'Master · KiotViet · Product Development'},
{id:'VCN-DV-009',t:'Cá lóc nướng trui: 20_DB_Products 350.000đ, Master và KiotViet 349.000đ',src:'20_DB_Products · Master'},
{id:'VCN-DV-011',t:'Combo ăn gia đình 1: Master và KiotViet 1.049.000đ, Gói & Combo 999.000đ (Zite), mã nguồn cũ ghi 959K',src:'Master · Gói & Combo · 29_DB_Issues'},
{id:'VCN-DV-024',t:'Combo ăn gia đình 2: Master 799.000đ, Gói & Combo đề nghị 772.000đ, mốc cũ 719.000đ',src:'Master · Gói & Combo'},
{id:'VCN-DV-006',t:'Combo 2+1 mùa trái cây: Master và KiotViet 419.000đ, Gói & Combo đề nghị 389.000đ',src:'Master · Gói & Combo'},
{id:'VCN-NU-011',t:'Trà tắc có hai mã: VCN-PC-RD-003 15.000đ và VCN-NU-011 20.000đ',src:'Master Bảng giá'},
{id:'VCN-DV-018',t:'Suất ăn trưa giáo viên: Master 69.000đ, KiotViet COMGIAOVIEN đang để 0đ',src:'Master · Đồng bộ KiotViet'},
{id:'VCN-DV-013',t:'Măng cụt, sầu riêng, mít, chôm chôm có mã KiotViet trùng với giá khác nhau',src:'Đồng bộ KiotViet & ảnh 08-12'}
];
const conflictIds=new Set(CONF.map(c=>c.id));
conflictIds.add('VCN-DV-032');conflictIds.add('VCN-CT-CQT-01-NL');conflictIds.add('VCN-DV-014');conflictIds.add('VCN-NS-001');
const TASKS=[
['TASK-0165','Chốt 3 sản phẩm ra mắt 27/12: chậu cây, kit trồng cây, kit gốm','Trang','16/12','CHUA-MA-MOCUA'],
['TASK-0168','Kiểm an toàn kit cho bé: giá thể, dụng cụ đầu tròn, nhãn tuổi','Duy','18/12','CHUA-MA-MOCUA'],
['TASK-0138','Làm thử 5 box mẫu, chụp ảnh sản phẩm','Trang','16/12','CHUA-MA-BOX'],
['TASK-0139','Đặt bao bì cho 115 box','Trang','16/12','CHUA-MA-BOX'],
['TASK-0137','Thiết kế box túi thơm + kit hạt giống 45.000đ','Trang','15/12','CHUA-MA-BOX'],
['TASK-0129','Chuẩn bị góc livestream tại vườn','Trang','15/12',''],
['TASK-0147','Thử ngân sách quảng cáo nhỏ cho 1 sản phẩm','Trang','15/12',''],
['TASK-0163','Chụp ảnh thật kit hạt giống, túi thơm, chậu cây cho Bộ gửi trường','Trang','14/12','CHUA-MA-BOX'],
['TASK-0123','Đưa măng cụt sấy, kit hạt giống, túi thơm lên shop (ảnh thật)','Trang','11/12','CHUA-MA-MCS'],
['TASK-0124','Viết mô tả, giá, phí ship cho từng món','Trang','11/12','CHUA-MA-MCS'],
['TASK-0006','Rà chi phí và vận hành 3 gói','Duy','—',''],
['TASK-0038','Hoàn thiện đầu vào chương trình nấm','Duy','—','']
];
const TRIAL={
'VCN-CT-CQT-02':{g:'Chạy thử trạm Tết, kiểm thời lượng 170 phút và nhóm 10–12 bé/HNV',b:'Phần Vườn 82.000đ/bé (dự kiến)',w:'Chưa gán',r:'Chưa chạy (26–27/12)',n:'Bán 4 cuối tuần 9/1–31/1/2027'},
'VCN-CT-CQT-01-NL':{g:'Chạy thử cùng Windmill, đối soát mã vé chung',b:'Chưa ghi',w:'Chưa gán',r:'Chưa chạy',n:'Chốt phần chia Windmill'},
'VCN-CT-TRE-01':{g:'Xác nhận đối tác và vật tư, chạy thử trạm',b:'Chờ phí điểm đến',w:'Chưa gán',r:'—',n:'Cập nhật vốn rồi trình duyệt'},
'CHUA-MA-BOX':{g:'Làm 5 box mẫu, chụp ảnh thật, báo giá bao bì',b:'Chưa ghi',w:'Trang',r:'Chưa làm (quá hạn 16/12)',n:'Đặt bao bì 115 box sau khi chị duyệt'},
'VCN-YT-006':{g:'Bán thử trà thảo mộc sả lá dứa',b:'Chưa ghi',w:'Chưa gán',r:'Chưa có số bán',n:'Đo số ly và góp ý khách'},
'R&D-DGMV-INTL':{g:'Báo giá 3 tuyến, 3 cỡ xe, chạy thử 12–14 khách',b:'Chưa ghi',w:'Chưa gán',r:'Bản nội bộ',n:'Chốt cost, brochure, đối tác lữ hành'},
'VCN-DV-028':{g:'Bán thử 2 cuối tuần từ 19/12',b:'—',w:'Chưa gán',r:'Chưa bán',n:'Xem số bán sau 2 cuối tuần'}
};
const EXTRA_KANBAN=[{id:'TRIAL-BANHXEO',name:'Bánh xèo, bánh khọt, trải nghiệm làm bánh xèo',sp:'B',stage:'Thử nghiệm',note:'Giá thử 79.000đ / 79.000đ / 119.000đ. Chờ thử định lượng và duyệt. Chưa tạo mã bán.'},
{id:'VCN-DV-021-v2',name:'Bé Về Vườn Gặp Ngoại · Nông Dân Nhí nửa ngày v2',sp:'A',stage:'Chờ duyệt',note:'Giá hồ sơ 189.000đ, nấc thử 179.000đ và 169.000đ, sàn nội bộ 159.000đ. Dùng lại mã VCN-DV-021.'}];
const PV=[
['VCN-DV-021','Giá niêm yết','Mọi kênh',189000,'11/12/2026','','Đã duyệt'],
['VCN-DV-021','Giá đặc biệt','Trong combo gia đình',159000,'11/12/2026','','Đã duyệt'],
['VCN-DV-021','Giá niêm yết','Online Zite',159000,'','10/12/2026','Hết hiệu lực'],
['VCN-MA-018','Giá niêm yết','Tại Vườn',129000,'16/12/2026','','Đã duyệt'],
['VCN-MA-019','Giá niêm yết','Tại Vườn',239000,'16/12/2026','','Đã duyệt'],
['VCN-DV-028','Giá niêm yết','Tại Vườn, Zite',499000,'19/12/2026','','Đã duyệt'],
['VCN-DV-001','Giá niêm yết','Online Zite',130000,'01/04/2027','01/09/2027','Đã duyệt'],
['VCN-DV-001','Giá niêm yết','Tại Vườn',150000,'01/04/2027','01/09/2027','Đã duyệt'],
['VCN-CT-CQT-02','Giá niêm yết','Tại Vườn',189000,'','','Xung đột'],
['VCN-CT-CQT-01-NL','Giá niêm yết','Tại Vườn, Zite',180000,'08/12/2026','','Đã duyệt'],
['VCN-DV-027','Giá niêm yết','Tại Vườn, Zite',219000,'19/12/2026','30/03/2027','Chờ duyệt'],
['VCN-DV-021-v2','Giá niêm yết','Đoàn trường',189000,'','','Chờ duyệt'],
['VCN-DV-021-v2','Giá thử nghiệm','Đoàn trường',179000,'','','Chờ duyệt'],
['VCN-DV-021-v2','Giá sàn','Đoàn trường (nội bộ)',159000,'','','Chờ duyệt'],
['TRIAL-BANHXEO','Giá thử nghiệm','Tại Vườn',79000,'','','Chờ duyệt']
];
const READY=[
{id:'VCN-MA-018',c:['ok','ok','unk','miss','miss','unk','miss','miss','miss'],m:['Chị duyệt 16/12','Dự toán 75.490đ','Chưa ghi lần nấu thử với Hương Đồng Quê','Chỉ có ảnh minh họa, chưa có ảnh thật','Chưa có dòng Product Standard','Hương Đồng Quê chưa xác nhận giá đặt','Chưa lên KiotViet','Chưa lên website','Chưa có tài liệu cho Sale, quầy']},
{id:'VCN-MA-019',c:['ok','ok','unk','miss','miss','unk','miss','miss','miss'],m:['Chị duyệt 16/12','Dự toán 143.790đ','Chưa ghi lần nấu thử','Chỉ có ảnh minh họa','Chưa có Product Standard','Chờ Hương Đồng Quê xác nhận','Chưa lên KiotViet','Chưa lên website','Chưa có tài liệu']},
{id:'VCN-DV-028',c:['ok','ok','na','unk','miss','unk','ok','unk','unk'],m:['Chị duyệt 08/12','Vốn khoảng 282.000đ','Món đặt ngoài, đã bán lẻ','Chưa kiểm ảnh combo','Chưa có Product Standard','Phụ thuộc chị Hạnh giao mẹt','SP000261','Chưa kiểm menu Zite','Chưa kiểm']},
{id:'VCN-CT-CQT-02',c:['miss','ok','miss','unk','miss','unk','ok','unk','unk'],m:['Xung đột 189.000đ / 199.000đ','Phần Vườn 82.000đ dự kiến','Chạy thử 26–27/12 chưa diễn ra','Chưa kiểm','Chưa có Product Standard','Chưa kiểm vật tư Tết','SP000263','Chưa kiểm Zite','Chưa kiểm']},
{id:'VCN-CT-CQT-01-NL',c:['ok','ok','miss','unk','miss','miss','unk','unk','unk'],m:['Chị duyệt 180.000đ ngày 08/12','Vốn 125.000đ','Chạy thử 26–27/12 chưa diễn ra','Chưa kiểm','Chưa có Product Standard','Phần chia Windmill chưa chốt','Có mã, vé gia đình còn giá cũ','Chưa kiểm Zite','Chưa kiểm']},
{id:'VCN-DV-027',c:['miss','ok','na','unk','miss','ok','miss','unk','unk'],m:['Trạng thái lệch giữa hai bảng','Vốn 90.000đ','Không cần','Chưa kiểm','Chưa có Product Standard','Dùng vé và workshop có sẵn','Chưa có mã KiotViet','Chưa kiểm Zite','Chưa kiểm']}
];
const CKN=['Đã duyệt nội dung và giá bán','Đã tính giá vốn','Đã thử chất lượng (nếu cần)','Có hình ảnh và mô tả','Có SOP hoặc tiêu chuẩn phục vụ','Có nguyên liệu và khả năng cung ứng','Có mã KiotViet (nếu áp dụng)','Có thông tin bán trên website hoặc kênh','Sale và vận hành đã có tài liệu'];
const MAND=[1,1,0,1,1,1,1,0,1];
const LIB=[['VCN-HD-035','Đón bé, thay đồ bà ba, khởi động',3000,20,0],['VCN-HD-006','Trồng rau, chăm sóc cây',3780,30,1],['VCN-HD-007','Chăm sóc động vật',2040,30,1],['VCN-HD-001','Bắt cá & tắm mưa, tắm sạch lại',25100,45,1],['VCN-HD-008','Lụm trứng gà',7049,20,1],['VCN-HD-009','Trò chơi dân gian',3827,30,1],['VCN-HD-011','Làm kẹo bông gòn',3395,20,1],['VCN-HD-010','Làm đá bào',5454,20,1],['VCN-HD-029','Khu đào khoai',8867,30,1],['VCN-HD-042','Thu hoạch khoai lang, hấp khoai',8761,40,1],['VCN-HD-041','Nông cụ, sàng gạo, xay gạo',2650,30,1],['VCN-HD-004','Trồng lúa',2350,30,1],['VCN-HD-003','Tìm hiểu và thu hoạch nấm',4600,30,1],['VCN-HD-005','Hái trái cây (mùa 04–09)',18867,30,1],['VCN-HD-022','Làm gốm',37834,45,1],['VCN-HD-044','Chậu rau tái chế',10167,40,1],['VCN-HD-027','Bánh ít',10108,40,1],['VCN-HD-050','Tranh dán hạt gạo',9000,40,1],['VCN-HD-013','Trồng sen đá, vẽ chậu',22300,40,1],['VCN-HD-016','Học làm diều, tô màu',17767,40,1],['VCN-HD-061','Trang trí chậu mini',null,30,1],['VCN-HD-062','Đổ khuôn heo đất',null,40,1],['VCN-HD-060','Vui chơi dưới mưa, trò chơi nước',null,30,1],['VCN-HD-056','Ăn trưa + nước',35000,45,0],['VCN-HD-038','Nghỉ trưa',13334,60,0],['VCN-HD-040','Chơi tự do, chuẩn bị về',0,20,0]];
const LIBM=Object.fromEntries(LIB.map(l=>[l[0],l]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vnd=n=>n==null||isNaN(n)?'—':Math.round(n).toLocaleString('vi-VN')+'đ';
const pct=x=>x==null||!isFinite(x)?'—':(x*100).toFixed(1).replace('.',',')+'%';
const mg=p=>p.price&&p.cost!=null?(p.price-p.cost)/p.price:null;
const missing=p=>{const m=[];if(p.kind!=='comp'&&p.kind!=='rd'&&!p.price)m.push('giá bán');if(p.cost==null&&p.kind!=='rd')m.push('giá vốn');if(!p.img&&p.kind!=='comp')m.push('ảnh thật');if(p.img&&p.img.startsWith('illus'))m.push('ảnh thật (đang dùng ảnh minh họa)');if(!STD.has(p.id)&&p.kind!=='comp'&&p.kind!=='sku')m.push('tiêu chuẩn');return m};

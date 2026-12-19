const $=i=>document.getElementById(i);
const enc=encodeURIComponent;
const DRV=id=>'https://drive.google.com/drive/folders/'+id;
const OPEN=id=>'https://drive.google.com/open?id='+id;
const OS='https://docs.google.com/spreadsheets/d/1Nj2j6bpiSQYIVGTrzz0tK2kfxNaOhk-ZTDDNSU7TXtg/edit';
const SUB=['01 Ảnh thật','02 SOP & tiêu chuẩn','03 Giá & định mức','04 Marketing','05 Review & sự cố','06 Tài liệu & artifact'];
const STC={improve:['bad','Cần cải tiến'],dev:['sky','Đang phát triển'],ready:['amb','Sẵn sàng mở bán'],good:['ok','Đang bán ổn'],off:['mute','Tạm ngừng']};
const CC={improve:'var(--bad)',dev:'var(--sky)',ready:'var(--amber)',good:'var(--ok)',off:'light-dark(#a09d8a,#5c5a4c)'};
const stTag=p=>{const k=cls(p);return `<span class="tag ${STC[k][0]}">${k==='off'?esc(p.stage):STC[k][1]}</span>`};
const ini=n=>esc(n.split(/\s|·/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase());
const upPic=id=>S.edits[id]?.pic||S.newprod[id]?.pic||'';
const picOf=(p,tag)=>{const id=p.id,t=tag?`<span class="st">${stTag(p)}</span>`:'';
 if(upPic(id))return `<div class="pc"><img src="${esc(upPic(id))}" alt="${esc(p.name)}" loading="lazy"><small class="real">Ảnh đại diện</small>${t}</div>`;
 if(IMG.has(id))return `<div class="pc"><img src="img/${id}.jpg" alt="${esc(p.name)}" loading="lazy"><small class="${REAL[id]?'real':''}">${REAL[id]||'Ảnh minh họa AI'}</small>${t}</div>`;
 if(p.img==='illus1')return `<div class="pc"><img src="com-que-1.jpg" alt="${esc(p.name)}" loading="lazy"><small>Ảnh minh họa</small>${t}</div>`;
 if(p.img==='illus2')return `<div class="pc"><img src="com-que-2.png" alt="${esc(p.name)}" loading="lazy"><small>Ảnh minh họa</small>${t}</div>`;
 return `<div class="pc none"><span class="ini">${ini(p.name)}</span><small>Chưa có ảnh</small>${t}</div>`};
const pcard=p=>{const k=cls(p),m=mg(p),s=SBY[p.id],why=k==='improve'?reasons(p)[0]:(k==='dev'||k==='ready')?nextOf(p):'';
 return `<a class="pcard" href="#sp/${enc(p.id)}">${picOf(p,1)}<div class="pb"><div class="pn">${esc(p.name)}</div><div class="pi">${esc(p.id)} · ${esc(SPN[p.sp]||'')}</div><div class="pv">${p.price?vnd(p.price):'—'}</div><div class="pm">Biên ${pct(m)}${s&&s.y['2026']?' · 2026: '+tr(s.y['2026'][1]):''}</div>${why?`<div class="why">${esc(why)}</div>`:''}</div></a>`};
const monthBars=m=>{const mx=Math.max(1,...Object.values(m));return `<div class="legend"><span><i style="background:var(--moss2)"></i>2025</span><span><i style="background:var(--moss)"></i>2026</span></div><div class="mc" role="img" aria-label="Doanh thu theo tháng 2025 và 2026">${MON.map((l,i)=>{const k=String(i+1).padStart(2,'0'),a=m['2025-'+k]||0,b=m['2026-'+k]||0;return `<div class="m" title="${l}: 2025 ${tr(a)}, 2026 ${tr(b)}"><i style="height:${a/mx*100}%"></i><i class="y26" style="height:${b/mx*100}%"></i></div>`}).join('')}</div><div class="ml">${MON.map(l=>`<span>${l}</span>`).join('')}</div>`};

/* ---------- Dữ liệu điều phối (theo dữ liệu 17/12/2026) ---------- */
const DOCS={
 'VCN-CT-NDN-01':[['1K0yd2gnR101kgCo0CjnrPtNq-a1PYIO6iKlUSNNuYSs','Hồ sơ chương trình Nông Dân Nhí']],
 'VCN-CT-NNA-01':[['1uMP94IN5NuG4AcVwEjznU5XFZr1-BcwwzZH-yEsKPM8','Hồ sơ chương trình Nghệ Nhân Nhí']],
 'VCN-CT-NNA-02':[['1uMP94IN5NuG4AcVwEjznU5XFZr1-BcwwzZH-yEsKPM8','Hồ sơ chương trình Nghệ Nhân Nhí']],
 'VCN-CT-NNA-03':[['1uMP94IN5NuG4AcVwEjznU5XFZr1-BcwwzZH-yEsKPM8','Hồ sơ chương trình Nghệ Nhân Nhí']],
 'VCN-CT-NQN-01':[['1UtY_QWCpO_fhfoHC322h2YcmRKedd2S-9vuwhevU0Uk','Hồ sơ Nếp quê cho Ngoại']],
 'VCN-CT-TRE-01':[['1d_uLPM_yDYGgZHgMEGFU9q4QILaeJn_ht3Bj5Ee9zj4','Hồ sơ Hành trình Tre Xanh'],['1j6npJgJ-3ssTyqCaSdrSfXk1XXEMHzhnNpr7wwpi5C0','Kịch bản Hành trình Tre Xanh']],
 'VCN-DV-021':[['1MXZ1W9lAgAQ1NI7aN02Z6jKMpb9wpSEACUpXRVQnDT8','Hồ sơ Bé Về Vườn Gặp Ngoại'],['1TVWkJMSxRJyDVcjfLmKKCY-4bvrMEM3ZZrjfZgTGLp4','Chính sách giá nội bộ'],['1ptLMylpj3btlGTNGo6crsz_-wBDnyJP_','Bản PDF giới thiệu']],
 'VCN-CT-CQT-01-NL':[['1icpkAIUuNLOq8NB154rO4LnGB7swYywnKUTaYXboims','Tài liệu hợp tác Windmill']],
 'VCN-CT-CQT-01-BE':[['1icpkAIUuNLOq8NB154rO4LnGB7swYywnKUTaYXboims','Tài liệu hợp tác Windmill']],
 'VCN-CT-CQT-01-GD21':[['1icpkAIUuNLOq8NB154rO4LnGB7swYywnKUTaYXboims','Tài liệu hợp tác Windmill']]};
const COMMON_DOCS=[['1NmvWuIfLcVPLxdcysgWYVs-g9-aM_i1zEu0ZWmElgL0','Bảng giá tại Vườn'],['1lVrkpqB-geV-fpWZFRTsU9jj_EU-lpA_','Mã vạch KiotViet (PDF)']];

const PROJECTS=[
 {code:'CD-MOCUA',t:'Ra mắt cửa hàng 27/12',ids:['CHUA-MA-MOCUA'],tk:['TASK-0165','TASK-0168'],when:'Ra mắt 27/12/2026',next:'Chốt 3 món (chậu cây, kit trồng cây, kit gốm), kiểm an toàn kit cho bé, rồi tạo mã và giá.',risk:'Chưa có Product ID, chưa có giá bán.'},
 {code:'CD-TRUONG',t:'Bộ quà gửi trường',ids:['CHUA-MA-BOX'],tk:['TASK-0137','TASK-0138','TASK-0139','TASK-0163'],when:'Theo lịch đoàn trường',next:'Làm 5 box mẫu, chụp ảnh thật, đặt bao bì 115 box.',risk:'Chưa có Product ID; giá 45.000đ chưa có giá vốn đầy đủ.'},
 {code:'CD-MANGCUTSAY',t:'Măng cụt sấy lên shop',ids:['CHUA-MA-MCS'],tk:['TASK-0123','TASK-0124'],when:'Chưa đặt mốc',next:'Viết mô tả, giá, phí ship; chỉ đăng khi có ảnh thật.',risk:'Còn ở bước ý tưởng, chưa tính giá sàn.'},
 {code:'',t:'Tết 2027 · Chợ quê và Bé đón Tết',ids:['VCN-CT-CQT-01-NL','VCN-CT-CQT-01-BE','VCN-CT-CQT-01-GD21','VCN-CT-CQT-02'],tk:[],when:'Chạy thử 26–27/12 · bán 9/1–31/1/2027',next:'Chốt giá Bé đón Tết, duyệt vé gia đình 2+1, chốt phần chia với Windmill trước chạy thử.',risk:'Giá Bé đón Tết lệch 189.000đ và 199.000đ; vé người lớn biên 31%, dưới mục tiêu.'},
 {code:'',t:'Mùa Về thăm Ngoại 12–03',ids:['VCN-DV-020','VCN-DV-021','VCN-DV-027','VCN-DV-032'],tk:[],when:'Mùa 12/2026 – 03/2027',next:'Duyệt combo 2+1 và 2+2 để Marketing đẩy cho cả mùa.',risk:'Combo đã có giá ở Giá Quầy nhưng Product Development vẫn Chờ duyệt.'},
 {code:'',t:'Cơm quê phần 1 và 2 người',ids:['VCN-MA-018','VCN-MA-019'],tk:[],when:'Mở bán khi lên KiotViet',next:'Chờ Hương Đồng Quê xác nhận giá đặt, nấu thử, rồi lên KiotViet.',risk:'Chưa có ảnh thật chụp riêng, chưa có Product Standard.'},
 {code:'',t:'Combo ẩm thực mâm quê',ids:['VCN-DV-030','VCN-DV-026','VCN-DV-028','VCN-DV-029'],tk:[],when:'Combo mẹt đồng quê từ 19/12',next:'Hoàn tất checklist mở bán cho combo 5 và 6.',risk:'Giá mì xào, rau trong ghi chú combo lệch với Master.'}];
const STEPI={'Ý tưởng':0,'Đánh giá':1,'Thử nghiệm':2,'Chờ duyệt':3,'Sẵn sàng ra mắt':4,'Đang kinh doanh':5,'Đo lường & cải tiến':5};
const STEPN=['Ý tưởng','Đánh giá','Thử nghiệm','Chờ duyệt','Sẵn sàng','Đang bán'];
const projPct=pr=>{const v=pr.ids.map(i=>STEPI[byAll[i]?.stage]??0);return Math.round(v.reduce((a,b)=>a+b,0)/v.length/5*100)};
const projOf=id=>PROJECTS.find(pr=>pr.ids.includes(id));

const PUSH=[
 {k:'now',t:'Cuối năm · 18–31/12/2026',f:'2026-12-18',to:'2026-12-31',d:'Đang bán được, đúng mùa, đủ điều kiện.',c:'var(--ok)',it:[
  {id:'VCN-DV-021',why:'Vào mùa Về thăm Ngoại 12–03. Năm 2026 đã bán 56 triệu, biên 67%.',ch:['Facebook','TikTok','Zite'],idea:'Clip 30 giây "một ngày bé về quê": thay bà ba, cho gà ăn, bắt cá. Chốt giá 189.000đ/bé (đã duyệt 11/12), đặt trên Zite. Trước khi đăng, sửa Product Standard còn ghi 159.000đ online.'},
  {id:'VCN-DV-030',why:'Biên 49%, có ảnh thật gà nướng. Cuối năm nhiều nhóm gia đình, công ty họp mặt.',ch:['Facebook','Zalo OA'],idea:'Bài "mâm quê cuối tuần cho 3–4 người": ảnh thật gà nướng, nêu rõ những món có trong mâm.'},
  {id:'VCN-DV-026',why:'Combo lớn 899.000đ, biên 44%, hợp nhóm 6–8 người dịp cuối năm.',ch:['Facebook','Zalo OA','Sale gọi khách cũ'],idea:'Gửi khách cũ đã ăn gà nướng: "họp mặt cuối năm ở Vườn", đặt trước 1 ngày.'},
  {id:'VCN-CT-NQN-01',why:'Gói trường hợp không khí Tết (nếp, bánh), biên 51%. Trường thường chốt chuyến trước Tết.',ch:['Sale trường','Email trường'],idea:'Thư mời trường: "Bé gói bánh đón Tết cùng Ngoại", kèm lịch trống tháng 1.'}]},
 {k:'prep',t:'Trước Tết · 1/1–31/1/2027',f:'2027-01-01',to:'2027-01-31',d:'Sắp ra mắt; Marketing làm sẵn nội dung, chưa đăng bán.',c:'var(--amber)',it:[
  {id:'VCN-CT-CQT-01-BE',why:'Bán 9/1–31/1/2027, biên 44%. Cần nội dung nhá hàng từ cuối tháng 12.',ch:['Facebook','TikTok','Zite'],idea:'Chuỗi 3 bài nhá hàng "Chợ quê ngày Tết", quay lúc chạy thử 26–27/12. Đăng giá khi chị chốt vé gia đình.'},
  {id:'CHUA-MA-MOCUA',why:'Ra mắt cửa hàng 27/12, chưa có mã và giá.',ch:['Facebook','TikTok Shop'],idea:'Clip mở hộp kit trồng cây cho bé. Chỉ dùng ảnh thật; đăng giá khi có mã sản phẩm.'},
  {id:'CHUA-MA-BOX',why:'Quà Tết gửi trường, giá dự kiến 45.000đ.',ch:['Sale trường'],idea:'Ảnh thật 5 box mẫu, gửi kèm báo giá đoàn trường tháng 1.'},
  {id:'VCN-DV-028',why:'Mở từ 19/12, còn thiếu điều kiện trong checklist mở bán.',ch:['Facebook','Zalo OA'],idea:'Ghép với combo gà nướng thành bài "2 kiểu mâm quê" khi đủ checklist.'}]},
 {k:'upsell',t:'Bán kèm tại quầy · thường xuyên',f:'2026-12-18',to:'',d:'Không cần quảng cáo riêng; nhắc quầy và Sale bán kèm.',c:'var(--sky)',it:[
  {id:'VCN-GO-037',why:'Biên 77% nhưng gần như không bán lẻ.',ch:['Quầy','Thực đơn'],idea:'Câu mời ở quầy: "Thêm dĩa rau luộc chấm kho quẹt cho đủ mâm nha". Đặt ngay dưới các món mặn trên thực đơn.'},
  {id:'VCN-DV-038',why:'Thuê đồ bà ba 30.000đ, hợp chụp ảnh Tết. Chưa có giá vốn.',ch:['Quầy','TikTok'],idea:'Góc chụp ảnh Tết, khách mặc bà ba chụp ảnh và gắn thẻ Vườn.'},
  {id:'VCN-NU-006',why:'Biên 69%, bán ít.',ch:['Quầy'],idea:'Gợi ý kèm mọi combo ăn uống, để sẵn tủ lạnh gần bàn.'},
  {id:'VCN-BK-002',why:'Biên 76%, khách bé đông nhưng bán ít.',ch:['Quầy'],idea:'Kệ bánh kẹo và đồ chơi thổi bong bóng ở lối ra, ngang tầm mắt bé.'}]},
 {k:'hold',t:'Chưa nên đẩy',f:'',to:'',d:'Lệch giá, chờ duyệt hoặc đang lỗ. Xử lý xong mới giao Marketing.',c:'var(--bad)',it:[
  {id:'VCN-CT-CQT-02',why:'Giá lệch 189.000đ (Master) và 199.000đ (Product Development).',ch:[],idea:'Chị chốt 1 giá rồi mới làm nội dung.'},
  {id:'VCN-CT-CQT-01-NL',why:'Biên 31%, dưới mục tiêu 35%; phần chia Windmill chưa chốt.',ch:[],idea:'Tài chính tính lại sau khi chốt phần chia.'},
  {id:'VCN-DV-027',why:'Combo 2+1 còn Chờ duyệt ở Product Development.',ch:[],idea:'Chị duyệt xong là chuyển lên nhóm Đẩy liền.'},
  {id:'VCN-NS-003',why:'Giá vốn cao hơn giá bán, biên âm.',ch:[],idea:'Rà lại giá nhập và giá bán trước mùa sau.'}]}];
const PUSHN=PUSH[0].it.length;

const APPROVE=[
 {g:'Giá và sản phẩm',ids:['VCN-DV-027','VCN-DV-032'],t:'Duyệt combo Về thăm Ngoại 2+1 (219.000đ) và 2+2 (378.000đ)',d:'Giá Quầy & Online ghi đã chốt 11/12, nhưng Product Development vẫn để Chờ duyệt. Mùa 12–03 đã bắt đầu.',r:'Duyệt để Marketing đẩy cả mùa.'},
 {g:'Giá và sản phẩm',ids:['VCN-CT-CQT-02'],t:'Chốt giá Bé đón Tết nhà Ngoại: 189.000đ hay 199.000đ',d:'Master Bảng giá ghi 189.000đ, Product Development ghi chị duyệt 199.000đ ngày 08/12.',r:'Web không tự chọn giá. Chị chọn một, em ghi lại một chỗ.'},
 {g:'Giá và sản phẩm',ids:['VCN-CT-CQT-01-GD21'],t:'Duyệt vé gia đình Tết Chợ quê 2+1 (549.000đ)',d:'Chưa có giá vốn. KiotViet đang ghi 529.000đ / 699.000đ, Master ghi 549.000đ / 749.000đ.',r:'Cần đối chiếu với Windmill trước chạy thử 26–27/12.'},
 {g:'Giá và sản phẩm',ids:['VCN-DV-021-v2'],t:'Bé Về Vườn Gặp Ngoại bản 2 cho đoàn trường',d:'Giá hồ sơ 189.000đ, nấc thử 179.000đ và 169.000đ, sàn nội bộ 159.000đ.',r:'Chị chọn nấc thử cho tháng 1.'},
 {g:'Giá và sản phẩm',ids:['TRIAL-BANHXEO'],t:'Bánh xèo, bánh khọt và trải nghiệm làm bánh xèo',d:'Giá thử 79.000đ / 79.000đ / 119.000đ. Chưa thử định lượng, chưa có mã.',r:'Cho làm thử định lượng trước rồi mới duyệt giá.'},
 {g:'Cách làm việc',ids:[],t:'Tiêu chí "Cần cải tiến"',d:'Đang tạm dùng: từ 2 sự cố hoặc khiếu nại trong 30 ngày, sao TB dưới 4,5, có sự cố an toàn, biên dưới 35%, giá lệch giữa các bảng.',r:'Chị giữ, bỏ hoặc đổi ngưỡng nào thì em sửa.'},
 {g:'Cách làm việc',ids:[],t:'Mẫu ghi chú task theo sản phẩm "SP: mã + tên"',d:'Ví dụ: SP: VCN-MA-018 Cơm quê phần 1 người. Có mẫu này thì trang mỗi món tự gom được task.',r:'Áp dụng cho mọi task mới trong Task OS.'},
 {g:'Cách làm việc',ids:[],t:'6 quy trình nháp ở tab SOP & quy trình',d:'Ra sản phẩm mới, checklist mở bán, đổi giá, xử lý sự cố, ngừng bán, hồ sơ từng món.',r:'Chị duyệt thì em lưu bản chính vào Product OS.',href:'#sop'},
 {g:'Cấu trúc dữ liệu',ids:[],t:'Thêm cột Không gian và Loại mục vào 20_DB_Products',d:'Không gian: Trải nghiệm, Ẩm thực, Thương mại. Hiện web đang tự gán.',r:'Thêm cột, không đổi dữ liệu cũ.'},
 {g:'Cấu trúc dữ liệu',ids:[],t:'Mở rộng 24_DB_Pricing thành sổ phiên bản giá',d:'Mỗi giá có ngày hiệu lực, kênh, người duyệt. Giúp hết cảnh lệch giá giữa các bảng.',r:'Làm sau khi chị chốt các giá đang lệch.'}];
const WAIT=[{t:'Hương Đồng Quê xác nhận giá đặt cơm quê phần (60.000đ và 115.000đ)',ids:['VCN-MA-018','VCN-MA-019'],who:'Chị đã tự gửi bên đó'},{t:'Bản xuất KiotViet từ 13/07/2026 tới nay',ids:[],who:'Chị xuất "Danh sách chi tiết hóa đơn" bỏ vào Drive'},{t:'Bấm "Cho phép truy cập" một lần ở tab Danh mục của Sổ sự cố',ids:[],who:'Chị bấm trong Google Sheets'}];
const DONE=[{t:'Thư mục hồ sơ cho 53 món đang bán và sắp bán, cột Folder_URL trong 20_DB_Products',d:'Chị duyệt 17/12'},{t:'Sổ sự cố & phản hồi khách, ghi chung 3 loại',d:'Chị duyệt 17/12'}];

const SOPS=[
 {t:'Ra sản phẩm mới',d:'Mỗi món đi qua 6 cửa. Qua cửa nào cũng có người xác nhận.',s:[['Ý tưởng','Ghi vào 05_RD_Product_Service; đọc 08_Ngung_TuChoi để không lặp món đã bỏ.'],['Đánh giá','3 phương án; Tài chính tính giá vốn và giá bán đề xuất.'],['Thử nghiệm','Làm thử, ghi kết quả, chụp ảnh thật.'],['Chờ duyệt','Chị duyệt nội dung và giá.'],['Sẵn sàng mở bán','Đủ 7 điều kiện bắt buộc trong checklist mở bán.'],['Đang bán, đo lường','Sau 30 ngày so dự báo với thực tế, ghi bài học.']]},
 {t:'Checklist mở bán',d:'Thiếu điều kiện bắt buộc thì không mở bán.',ck:1},
 {t:'Đổi giá',d:'Không ai tự đổi giá thật.',s:[['Đề xuất','Ghi lý do, giá mới, kênh, ngày áp dụng.'],['Tài chính kiểm','Giá vốn đầy đủ, biên sau đổi.'],['Chị duyệt','Duyệt trong Product OS.'],['Ghi một chỗ','Ghi 24_DB_Pricing có ngày hiệu lực; bảng khác đọc từ đây.'],['Cập nhật kênh','Người được giao sửa KiotViet và web.'],['Báo','Sale, quầy, Marketing biết giá mới.']]},
 {t:'Xử lý sự cố sản phẩm',d:'Mọi sự cố gắn đúng sản phẩm để theo dõi.',s:[['Ghi sổ','Sổ sự cố & phản hồi khách, nhóm Sản phẩm, chọn loại rồi chọn món.'],['Xử lý','Trong ngày; sự cố an toàn báo chị liền.'],['Đóng vụ','Ghi cách xử lý và kết quả.'],['Theo dõi','Vượt ngưỡng thì món tự vào nhóm Cần cải tiến.']]},
 {t:'Ngừng bán',d:'Không xoá dòng nào.',s:[['Chị duyệt','Ghi lý do.'],['Product OS','Đổi tình trạng Ngừng bán, ghi 08_Ngung_TuChoi.'],['KiotViet và web','Ngừng kinh doanh trên KiotViet, gỡ khỏi web.'],['Báo','Sale, quầy, Marketing.']]},
 {t:'Hồ sơ từng món',d:'Mọi file của món nằm trong thư mục riêng ở "05. Hồ sơ từng sản phẩm".',folder:1}];
const SOP_TPL=['Món này là gì, bán cho ai','Thành phần và định mức','Chuẩn bị trước ca','Cách phục vụ hoặc vận hành','Tiêu chuẩn chất lượng và ảnh chuẩn','An toàn, nhất là với trẻ em','Sự cố hay gặp và cách xử lý','Người phụ trách'];


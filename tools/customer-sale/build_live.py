# Bản chạy trên noibo: thêm live.js trước h.js, ghi ra vcn-noibo/app/customer-sale.html
order=['a.js','b.js','c.js','d.js','e.js','f.js','g.js','g2.js','i.js','j.js','k.js','l.js','m.js','n.js','o.js','p.js','q.js','r.js','s.js','t.js','u.js','v.js','live.js','w.js','x.js','y.js','z.js','za.js','zb.js','zc.js','zd.js','ze.js','zf.js','zg.js','h.js']
h=open('head.html',encoding='utf-8').read()
h=h.replace('%%TITLE%%','Customer Sale').replace('%%OTHER%%','#').replace('%%OTHERNAME%%','')
css='''.livebar{background:#fff7e0;border-bottom:1px solid #f0d58a;color:#5b4200;font-size:13px;padding:8px 16px;position:relative;z-index:50}.livebar.err{background:#fde8e8;border-color:#f3b4b4;color:#8a1c1c}.livebar a{margin-left:8px;font-weight:700;color:inherit}
.notboss #editbtn,.notboss #viewas,.notboss label[for=viewas],.notboss .qtab{width:100%;border-collapse:collapse}.qtab th,.qtab td{padding:6px 8px;border-bottom:1px solid #eadfce;text-align:left;vertical-align:middle}.qtab th{font-size:12px;color:#7a6a58;font-weight:600}.qtab td:nth-child(3),.qtab td:nth-child(4){white-space:nowrap}.qtab select{width:100%}.qtab .qn{width:70px}.qtab .qp{width:110px}.qadd{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}.qadd select{flex:1 1 260px}.qnew{margin-top:10px;align-items:end}
.viewas,#editbtn,.editbtn{display:none!important}
/* báo giá vòng 14: 2 cột thẳng hàng */
.pcards{grid-auto-rows:1fr}.pc{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;height:100%}.pc .ph{flex:none;height:64px;line-height:1.25}.pc .pb{flex:1}
.qg2{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;align-items:start}.qg2 input,.qg2 select,.qcust select{height:44px}.qg2>label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted);min-width:0}.qg2>label.full{grid-column:1/-1}.qg2>label>span{font-weight:600}
.qcust{display:grid;grid-template-columns:1fr auto;gap:10px 12px;align-items:end}.qcust>label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted);font-weight:600}.qcbtn{display:flex;gap:6px}
.qcinfo{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 14px;padding:8px 10px;background:var(--sun2);border-radius:10px}
.qlab{font-size:13px;font-weight:700;color:var(--ink);margin:14px 0 6px}.qlab:first-child{margin-top:0}
.qseg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-bottom:14px}.qseg button{border:0;border-right:1px solid var(--line);background:var(--card);padding:8px 16px;min-height:40px;cursor:pointer;font-weight:600}.qseg button:last-child{border-right:0}.qseg button.on{background:var(--bandbg);color:#fff}
.ptags{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}.ptag{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#eef4fb;color:#2c5b86}.ptag.t{background:#fdf0e1;color:#8a4b12}.ptag.f{background:#eaf6ee;color:#1f6b3a}
.qtab td.qm,.qtab th.qm{text-align:right}.qtab td:first-child select{display:block;width:100%;max-width:260px}
.qadd{display:grid;grid-template-columns:1fr 90px auto;gap:8px;margin-top:10px}.qadd select{min-width:0}
.offr{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:8px 12px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;cursor:pointer}.offr input{width:auto}.offr em{font-style:normal;font-weight:800;color:var(--brand);white-space:nowrap}.offr.on{border-color:var(--sun);background:var(--sun2)}.offr.no{opacity:.6;cursor:default}
.qperk{margin:0 0 8px;padding-left:18px;font-size:13px}.qempty{margin:0 0 6px}.qmore summary{cursor:pointer;margin:4px 0 6px;color:var(--muted)}
.sc-old{border-left-color:#7a6a58!important}
.xown{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:6px}.xown select{min-width:8em;padding:4px 6px}.xkit{background:#fff8ec;border:1px solid #f0d9b5;border-radius:12px;padding:10px 12px;margin-bottom:12px}.xkh{font-size:15px}.xkt{margin-top:8px;max-width:420px}.xcol{display:flex;flex-direction:column;gap:6px;align-items:flex-start}.xpn{color:inherit;text-decoration:none;border-bottom:1px dashed #b08a5a}.xpn:hover{color:var(--brand,#7a4b1e)}
.qfor{min-height:28px!important;padding:2px 10px!important;margin-left:6px}
/* đợt 17/12 tối: form sửa rộng, hoạt động chương trình, quét đơn, yêu cầu riêng */
.mbox.ywide{width:min(980px,100%)}.yfg{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;align-items:start}.yfg>label{display:flex;flex-direction:column;gap:4px;min-width:0}.yfg input,.yfg select{height:44px}.yfg textarea{min-height:64px}.yfg .yfull{grid-column:1/-1}
.yam{max-width:none!important;font-weight:600}.ypa{margin:0 0 8px;padding-left:22px}.ypa li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dashed var(--line)}.ypab{display:flex;gap:4px;flex:none}.ypab .btn{min-height:30px;padding:2px 8px}
.yscan{margin-bottom:14px}.yscan input{height:44px}.yscanr{margin-top:10px}.yrq{display:inline-block;background:#fff1d6;border-left:4px solid #e0a43a;color:#5b3a00;font-weight:600;padding:4px 8px;border-radius:6px;margin-top:4px;font-size:13px}
td .yrq{min-width:150px;display:block}@media(min-width:901px){.drop9 ul.list>li.click:has(.zdst){display:grid;grid-template-columns:minmax(0,1fr) 200px 190px 270px;gap:10px;align-items:center}.drop9 ul.list>li.click:has(.zdst)>*{min-width:0;margin:0}.drop9 ul.list>li.click .xq{justify-self:stretch;white-space:normal;text-align:left}}@media(min-width:901px){table.jday{table-layout:fixed;width:100%}table.jday td{vertical-align:top;word-break:break-word}table.jday td .yrq{min-width:0;font-weight:500}}.yreqs{background:#fff8ec;border:1px solid #f0d9b5;border-radius:12px;padding:10px 12px;margin-bottom:12px}.yreqs ul{margin:6px 0 0;padding-left:18px}.yreqs li{margin:3px 0}
/* báo giá nháp */
.zadr{margin-bottom:14px;border-left:4px solid var(--sun,#f5b02e)}.zadr li{display:flex;align-items:center;gap:10px}.zadr .body{flex:1;min-width:0}.zasv{margin:0 0 8px}
.zbup{border-left:4px solid var(--leaf,#3f8f4e)}.zbup h2 .r{margin-left:auto}.zbup h2{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.zbcal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.zbd{border:1px solid #e6dccf;border-radius:10px;padding:6px;min-height:110px;background:#fff;display:flex;flex-direction:column;gap:4px;cursor:pointer}.zbd:hover{border-color:#b9a58f}.zbd.td{border:2px solid var(--leaf,#3f8f4e)}.zbd.past{opacity:.55}.zbd.on{background:#f3f8ef;border-color:var(--leaf,#3f8f4e)}.zbdn{font-size:13px;color:#7a6b63}.zbdn b{color:#2b1d1a}.zbe{font-size:12px;border-radius:6px;padding:3px 5px;background:#eef3fb;border-left:3px solid #4a78c2;display:flex;flex-direction:column;line-height:1.3}.zbe b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.zbe.amber{background:#fff5e0;border-color:#e2a227}.zbe.red{background:#fdecec;border-color:#d05a5a}.zbe.green{background:#eef7ea;border-color:#3f8f4e}.zbe.le{background:#f6f1ea;border-color:#b9a58f}.zbsum{margin-top:auto;font-size:12px;font-weight:700;color:#6e2b2b}.zbdh{font-weight:700;margin-top:10px}@media(max-width:760px){.zbcal{grid-template-columns:repeat(2,minmax(0,1fr))}}.zbl{display:flex;flex-direction:column;gap:8px}.zbi{border:1px solid #e6dccf;border-radius:10px;padding:8px 10px;background:#fff}.zbh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:2px}.zbwrap{margin-top:10px}.zbfin{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#eef7ea;border:1px solid #bfdcb3;border-radius:10px;padding:8px 10px;margin:0 0 10px}.zbfin.off{background:#f6f1ea;border-color:#e6dccf}.zblock{background:#eef7ea;border:1px solid #bfdcb3;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;margin-bottom:8px}.zbarch summary{cursor:pointer;font-weight:700;padding:6px 0}.zbar1{border-top:1px dashed #e6dccf;padding:8px 0}.zbar1 ol{margin:4px 0 0 18px;padding:0}
/* đợt 18/12 chiều */
.zcacts{margin:6px 0 0;padding-left:16px;font-size:12.5px;line-height:1.45;text-align:left}.zcacts li{margin:1px 0}
.zcpill{cursor:pointer}.zcpill:hover{outline:2px solid var(--sun,#f5b02e)}.zcgo{font-weight:600;font-size:12px;color:var(--brand,#7a4b1e);white-space:nowrap}
.zdacts{display:block!important}.zdflow{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:8px}.zdarr{color:var(--muted,#9a8a80);font-weight:700;font-size:18px}
.zdstep{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#e5d9c9);background:var(--card,#fff);border-radius:999px;padding:6px 12px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;color:inherit}
.zdstep .zdn{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#eee5d8;font-size:12px}.zdstep.done{border-color:var(--green,#3d7a4a);background:var(--green2,#e8f3ea)}.zdstep.done .zdn{background:var(--green,#3d7a4a);color:#fff}
.zdstep.cur{border-color:var(--sun,#f5b02e);background:#fff6e0}.zdstep.cur .zdn{background:var(--sun,#f5b02e)}.zdstep.open{box-shadow:0 0 0 2px var(--brand,#7a4b1e) inset}
.zdpanel{border:1px solid var(--line,#e5d9c9);border-radius:12px;padding:10px 12px;background:var(--card,#fff);margin-bottom:8px}
.zcsteps{display:flex;flex-direction:column;gap:6px}.zcsteps .zcstep{justify-content:flex-start;text-align:left;width:100%}
/* checklist chốt đoàn */
.zflow{border:2px solid #c99a5b}.zbar{height:8px;background:var(--line);border-radius:99px;overflow:hidden;margin:4px 0 10px}.zbar i{display:block;height:100%;background:var(--green)}
.zsteps{list-style:none;margin:0;padding:0}.zsteps li{display:grid;grid-template-columns:32px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}.zsteps li:last-child{border-bottom:0}
.zn{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--line);color:var(--muted)}.zsteps li.ok .zn{background:var(--green);color:#fff}.zsteps li.cur .zn{background:var(--sun,#f5b02e);color:#3a2600}
.zsteps li.cur{background:#fffaf0}.zt{font-weight:700}.za{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
@media (max-width:640px){.zsteps li{grid-template-columns:32px 1fr}.za{grid-column:2;justify-content:flex-start}}
@media (max-width:640px){.yfg{grid-template-columns:1fr}}
@media (max-width:560px){.qg2,.qcust{grid-template-columns:1fr}.qadd{grid-template-columns:1fr 80px}.qadd .btn{grid-column:1/-1}}

/* báo giá điện thoại, iPad (19/12): kéo từ trên xuống, tổng hợp ở dưới cùng */
.qmini{display:none}
@media (max-width:900px),(pointer:coarse) and (max-width:1400px){.qwrap{grid-template-columns:minmax(0,1fr)!important}.qsum{position:static!important;scroll-margin-top:12px}
.qmini{display:flex;position:sticky;bottom:8px;z-index:6;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border:2px solid var(--brand);border-radius:14px;padding:8px 12px;margin-top:12px;box-shadow:0 -4px 14px rgba(0,0,0,.08)}.qmini b{font-size:17px;color:var(--brand);white-space:nowrap}}
@media (max-width:700px){.crumb{flex-wrap:wrap}.crumb>b{flex:1 1 100%!important;order:-1}
.qtab thead{display:none}.qtab,.qtab tbody{display:block}.qtab tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;padding:10px 0;border-bottom:1px solid #eadfce;align-items:end}
.qtab td{display:block;padding:0!important;border:0!important;white-space:normal!important}.qtab td:first-child{grid-column:1/-1}.qtab td:first-child select{max-width:none!important}
.qtab td:nth-child(2)::before{content:"Số lượng";display:block;font-size:12px;color:var(--muted)}.qtab td:nth-child(3)::before{content:"Đơn giá";display:block;font-size:12px;color:var(--muted)}
.qtab td:nth-child(2) input{width:calc(100% - 44px)}.qtab td:nth-child(3) input{width:100%}.qtab td.qm{text-align:left!important}.qtab td.qm::before{content:"Thành tiền ";font-size:12px;color:var(--muted)}.qtab td:last-child{text-align:right}.qtab td:last-child:empty{display:none}}
/* hoa hồng chi, tạm ứng */
.hhd{margin-top:10px}.hhd summary{cursor:pointer;font-weight:700;padding:4px 0}.hhxin{border-left:4px solid var(--red)}.hhxin li{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.hhxin .body{flex:1;min-width:180px}
.hhpick{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;cursor:pointer}.hhpick input{width:auto}
.hhact{gap:8px;flex-wrap:wrap;align-items:center}
@media (max-width:700px){.hh-sum{grid-template-columns:1fr 1fr}.hh-sum>div{padding:12px;border-left:1px solid var(--line);border-top:1px solid var(--line)}.hh-sum>div:nth-child(odd){border-left:0}.hh-sum>div:nth-child(-n+2){border-top:0}.hh-sum b{font-size:20px}}
/* noibo: gọn, thẳng hàng. Tiêu đề đã có ở trang ngoài; thanh vàng chỉ hiện khi lỗi */
.livebar{display:none}.livebar.err{display:block}
.hrow h1{display:none}.hrow{row-gap:10px;flex-wrap:nowrap}
.hrow .segs{flex:1;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.segs button{white-space:nowrap;padding:7px 14px;min-height:38px;flex:none}
.viewas{display:none!important}.editbtn{white-space:nowrap;padding:7px 12px;min-height:38px}
@media (max-width:600px){.hrow{flex-wrap:wrap}.hrow .segs{flex-basis:100%}}
/* cột số điện thoại (25/12) */
@media(max-width:900px){.zgph{flex:1 1 100%}}
.zgph{display:flex;flex-direction:column;gap:2px;font-weight:600;white-space:nowrap}.zgph a{color:inherit;text-decoration:none}.zgph a:hover{text-decoration:underline}.zgph .muted{font-weight:400}
@media(min-width:901px){.drop9 ul.list>li.click:has(.zgph){display:grid;grid-template-columns:minmax(0,1fr) 135px 170px 180px 190px;gap:10px;align-items:center}.drop9 ul.list>li.click:has(.zgph)>*{min-width:0;margin:0}}
@media(min-width:1200px){.drop9 ul.list>li.click:has(.zgph){grid-template-columns:minmax(0,1fr) 140px 200px 190px 250px}}
main>section,main>.segcards,main>.tiles9{margin-bottom:14px}
.kpis{grid-template-columns:repeat(6,1fr)}
.segcards{grid-template-columns:repeat(3,1fr)}
.tiles9{grid-template-columns:repeat(3,1fr)}
@media (max-width:900px){.kpis{grid-template-columns:repeat(3,1fr)}.kpis>div:nth-child(3n+1){border-left:0}.kpis>div:nth-child(n+4){border-top:1px solid var(--line)}}
@media (max-width:700px){.segcards{grid-template-columns:1fr}.tiles9{grid-template-columns:repeat(2,1fr)}}
@media (max-width:520px){.kpis{grid-template-columns:repeat(2,1fr)}.kpis>div{border-left:1px solid var(--line)!important;border-top:1px solid var(--line)}.kpis>div:nth-child(odd){border-left:0!important}}
'''
h=h.replace('</style>',css+'</style>',1)
js=''.join(open(f,encoding='utf-8').read() for f in order)
js=js.replace('Bản thử: tên khách, số điện thoại, việc là dữ liệu mẫu. Giá gói, giá vốn, quy tắc lấy từ các file thật ngày ${dd(iso(T0))}. Chưa ghi gì vào hệ thống.','Khách, lịch, việc lấy từ Sales OS và Task OS. Tình trạng, người phụ trách, cụm việc lưu trên web ngay, tự gửi về Sheets mỗi 10 phút. Báo giá, hoa hồng lưu trên web; đơn sản phẩm còn là bản thử, chỉ lưu trên máy này.')
out=h+'<script>\nconst WS = "doan";\n'+js+'</script></body></html>'
import os
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app','customer-sale.html'),'w',encoding='utf-8').write(out)
print(len(out))

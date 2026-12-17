# Bản chạy trên noibo: thêm live.js trước h.js, ghi ra vcn-noibo/app/customer-sale.html
order=['a.js','b.js','c.js','d.js','e.js','f.js','g.js','g2.js','i.js','j.js','k.js','l.js','m.js','n.js','o.js','p.js','q.js','r.js','s.js','t.js','u.js','live.js','h.js']
h=open('head.html',encoding='utf-8').read()
h=h.replace('%%TITLE%%','Customer Sale').replace('%%OTHER%%','#').replace('%%OTHERNAME%%','')
css='''.livebar{background:#fff7e0;border-bottom:1px solid #f0d58a;color:#5b4200;font-size:13px;padding:8px 16px;position:relative;z-index:50}.livebar.err{background:#fde8e8;border-color:#f3b4b4;color:#8a1c1c}.livebar a{margin-left:8px;font-weight:700;color:inherit}
.notboss #editbtn,.notboss #viewas,.notboss label[for=viewas],.notboss .qtab{width:100%;border-collapse:collapse}.qtab th,.qtab td{padding:6px 8px;border-bottom:1px solid #eadfce;text-align:left;vertical-align:middle}.qtab th{font-size:12px;color:#7a6a58;font-weight:600}.qtab td:nth-child(3),.qtab td:nth-child(4){white-space:nowrap}.qtab select{width:100%}.qtab .qn{width:70px}.qtab .qp{width:110px}.qadd{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center}.qadd select{flex:1 1 260px}.qnew{margin-top:10px;align-items:end}
.viewas,#editbtn,.editbtn{display:none!important}
/* noibo: gọn, thẳng hàng. Tiêu đề đã có ở trang ngoài; thanh vàng chỉ hiện khi lỗi */
.livebar{display:none}.livebar.err{display:block}
.hrow h1{display:none}.hrow{row-gap:10px;flex-wrap:nowrap}
.hrow .segs{flex:1;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.segs button{white-space:nowrap;padding:7px 14px;min-height:38px;flex:none}
.viewas{display:none!important}.editbtn{white-space:nowrap;padding:7px 12px;min-height:38px}
@media (max-width:600px){.hrow{flex-wrap:wrap}.hrow .segs{flex-basis:100%}}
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
js=js.replace('Bản thử: tên khách, số điện thoại, việc là dữ liệu mẫu. Giá gói, giá vốn, quy tắc lấy từ các file thật ngày ${dd(iso(T0))}. Chưa ghi gì vào hệ thống.','Khách, lịch, việc lấy từ Sales OS và Task OS. Tình trạng, người phụ trách, cụm việc ghi thẳng vào Sheets. Báo giá, hoa hồng, đơn sản phẩm: bản thử, chỉ lưu trên máy này.')
out=h+'<script>\nconst WS = "doan";\n'+js+'</script></body></html>'
import os
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app','customer-sale.html'),'w',encoding='utf-8').write(out)
print(len(out))

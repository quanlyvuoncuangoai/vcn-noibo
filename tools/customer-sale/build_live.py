# Bản chạy trên noibo: thêm live.js trước h.js, ghi ra vcn-noibo/app/customer-sale.html
order=['a.js','b.js','c.js','d.js','e.js','f.js','g.js','g2.js','i.js','j.js','k.js','l.js','m.js','n.js','o.js','p.js','q.js','r.js','s.js','live.js','h.js']
h=open('head.html',encoding='utf-8').read()
h=h.replace('%%TITLE%%','Customer Sale').replace('%%OTHER%%','#').replace('%%OTHERNAME%%','')
css='''.livebar{background:#fff7e0;border-bottom:1px solid #f0d58a;color:#5b4200;font-size:13px;padding:8px 16px;position:relative;z-index:50}.livebar.err{background:#fde8e8;border-color:#f3b4b4;color:#8a1c1c}.livebar a{margin-left:8px;font-weight:700;color:inherit}
.notboss #editbtn,.notboss #viewas,.notboss label[for=viewas],.notboss .viewas{display:none!important}
@media (max-width:1100px){header h1,.brand h1{font-size:26px!important}}
'''
h=h.replace('</style>',css+'</style>',1)
js=''.join(open(f,encoding='utf-8').read() for f in order)
js=js.replace('Bản thử: tên khách, số điện thoại, việc là dữ liệu mẫu. Giá gói, giá vốn, quy tắc lấy từ các file thật ngày ${dd(iso(T0))}. Chưa ghi gì vào hệ thống.','Khách, lịch, việc lấy từ Sales OS và Task OS. Tình trạng, người phụ trách, cụm việc ghi thẳng vào Sheets. Báo giá, hoa hồng, đơn sản phẩm: bản thử, chỉ lưu trên máy này.')
out=h+'<script>\nconst WS = "doan";\n'+js+'</script></body></html>'
import os
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app','customer-sale.html'),'w',encoding='utf-8').write(out)
print(len(out))

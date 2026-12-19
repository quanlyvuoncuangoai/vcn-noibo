# Bản chạy trên noibo: ghép mã nguồn Phòng Sản phẩm (thư mục SRC) với live.js, ghi ra app/san-pham.html
# Ảnh món: assets/sp-img/<mã>.jpg (ảnh AI có ghi "ảnh minh hoạ" trên trang)
# Cách chạy: python3 tools/san-pham/build.py [thư mục mã nguồn, mặc định tools/san-pham/src]
import os, sys
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
here = os.path.dirname(os.path.abspath(__file__))
order = ['data.js','sales.js','folders.js','stock.js','bom.js','hd.js','daily.js','core.js','consts.js','extra.js','app3.js','app4.js','app5.js','app6.js','app7.js','app8.js','app9.js','app10.js']
rd = lambda p: open(p, encoding='utf-8').read()
h = rd(os.path.join(SRC, 'head.html'))
css = '''
/* noibo: trang ngoài đã có tiêu đề; AI chỉ chạy trên claude.ai nên ẩn nút AI */
/* 18/12: dải nâu tên phòng, tab trên dải nâu như Phòng Sale; trong khung noibo ẩn tên phòng (noibo đã ghi) */
header.top{background:#6e2b2b}html.vp-embed header.top{display:none}header.top .stamp{display:none}
nav.tabs{background:#6e2b2b;border:0;box-shadow:none}nav.tabs .wrap{padding:8px 0 0;gap:2px}
nav.tabs a{color:#fff;opacity:.85;border-radius:12px 12px 0 0;min-height:42px;padding:9px 13px;font-size:14.5px}nav.tabs a:hover{background:rgba(255,255,255,.08);opacity:1}
nav.tabs a[aria-current]{background:var(--bg,#fbf8f3);color:#6e2b2b;opacity:1}
/* thanh doanh thu mỗi nhóm một màu */
.hb>:nth-child(7n+1) :is(.tk,.ht) i{background:#6e2b2b}.hb>:nth-child(7n+2) :is(.tk,.ht) i{background:#e09a1a}.hb>:nth-child(7n+3) :is(.tk,.ht) i{background:#3d7a4a}
.hb>:nth-child(7n+4) :is(.tk,.ht) i{background:#2c5b86}.hb>:nth-child(7n+5) :is(.tk,.ht) i{background:#c0584f}.hb>:nth-child(7n+6) :is(.tk,.ht) i{background:#6b5bb5}.hb>:nth-child(7n+7) :is(.tk,.ht) i{background:#c77a3a}
header.top .logo{display:none}
[data-ai],[data-aiprog]{display:none!important}
'''
h = h.replace('</style>', css + '</style>', 1)
js = ''.join(rd(os.path.join(SRC, f)) for f in order)
js = js.replace('img/${', 'assets/sp-img/${')
js = js.replace('Chưa lưu được: trang chưa kết nối chỗ lưu. Chị mở trang trên claude.ai nhé.', 'Chưa lưu được: chưa nối được chỗ lưu của web nội bộ. Chị tải lại trang.')
js = js.replace('Em sẽ ghi vào Product OS khi chị xác nhận.', 'Gửi lên Drive theo đợt.')
h = h.replace('<span class="brand">Phòng Sản phẩm<small>Vườn Của Ngoại · bản xem thử</small></span>', '<span class="brand">🎁 Phòng Sản phẩm<small>Sản phẩm, phát triển món, bán hàng, dự án</small></span>')
out = h + '<script>\n' + rd(os.path.join(here, 'live.js')) + '\n{' + js + '}</script></body></html>'
for a, b in [('Bản xem thử. ', ''), ('Không ghi Sheet, không đổi giá, không đụng KiotViet hay website. Chỉnh sửa trên trang được lưu lại; em ghi vào Product OS theo đợt sau khi chị xác nhận.', 'Chỉnh sửa lưu ở web nội bộ, gửi lên Drive mỗi ngày 2 đợt; em ghi vào Product OS sau khi chị xác nhận. Không đổi giá thật, không đụng KiotViet.')]:
    out = out.replace(a, b)
open(os.path.join(here, '..', '..', 'app', 'san-pham.html'), 'w', encoding='utf-8').write(out)
print(len(out))

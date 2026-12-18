# Ghép Phòng Tài chính thành một trang: python3 tools/tai-chinh/build.py → app/tai-chinh.html
import os
here = os.path.dirname(os.path.abspath(__file__))
src = lambda f: open(os.path.join(here, 'src', f), encoding='utf-8').read()
html = f'''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Phòng Tài chính · Vườn Của Ngoại</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{src('style.css')}
{src('extra.css')}</style></head><body>
<div class="wrap" id="app"><div class="box"><div class="skel" style="width:40%"></div><div class="skel"></div><div class="skel" style="width:70%"></div><p class="muted sm">Đang mở Phòng Tài chính…</p></div></div>
<script>
{src('app.js')}
{src('money.js')}
{src('books.js')}
{src('kiot.js')}
</script></body></html>'''
out = os.path.join(here, '..', '..', 'app', 'tai-chinh.html')
open(out, 'w', encoding='utf-8').write(html)
print(len(html))

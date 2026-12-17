# Ghép Phòng Chiến lược thành một trang: python3 tools/chien-luoc/build.py → app/chien-luoc.html
import os
here = os.path.dirname(os.path.abspath(__file__))
src = lambda f: open(os.path.join(here, 'src', f), encoding='utf-8').read()
html = f'''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Phòng Chiến lược · Vườn Của Ngoại</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{src('style.css')}</style></head><body>
<div class="wrap" id="app"><div class="box"><div class="skel" style="width:40%"></div><div class="skel"></div><div class="skel" style="width:70%"></div><p class="muted sm">Đang mở Phòng Chiến lược…</p></div></div>
<script>
{src('kho.js')}
{src('routes.js')}
{src('app.js')}
</script></body></html>'''
out = os.path.join(here, '..', '..', 'app', 'chien-luoc.html')
open(out, 'w', encoding='utf-8').write(html)
print(len(html))

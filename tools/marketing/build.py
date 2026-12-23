# Bản chạy trên noibo: ghép mã nguồn Phòng Marketing (thư mục src, chép từ bản thử) với live.js, ghi ra app/marketing.html
# Cách chạy: python3 tools/marketing/build.py
import os
here = os.path.dirname(os.path.abspath(__file__))
src = lambda f: open(os.path.join(here, 'src', f), encoding='utf-8').read()
data, app, css = src('data.js'), src('app.js'), src('style.css')

def rep(s, a, b, n=1):
    assert s.count(a) >= 1, 'Không thấy: ' + a[:80]
    return s.replace(a, b) if n == 0 else s.replace(a, b, n)

app = rep(app, "const KEY = 'vcn-mkt-thu-v3';", "const KEY = 'vcn-mkt-noibo-v1';")
app = rep(app, "DB = saved && saved.DB ? saved.DB : clone(SEED);", "DB = MKLIVE.db(SEED, { WF, AWF });")
app = rep(app, "if (!saved) { try { const o = JSON.parse(localStorage.getItem('vcn-mkt-thu-v2')", "if (false) { try { const o = JSON.parse(localStorage.getItem('vcn-mkt-thu-v2')")
app = rep(app, "const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ DB, UI })); } catch (e) {} };",
          "const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ UI })); } catch (e) {} MKLIVE.push(DB); };")
app = rep(app, "let PRODCAT = PRODCAT0;", "let PRODCAT = MKLIVE.cat || PRODCAT0;")
app = rep(app, "const PEOPLE = ['', 'Chị Thương', 'Trang', 'Duy', 'Ngọc', 'Trọng', 'Anh An', 'Claude', 'Đang chờ người'];", "const PEOPLE = ['', 'Chị Thương', 'Duy', 'Ngọc', 'Trọng', 'Anh An', 'Đang chờ người'];")
# Kho chiến lược, dự án: thư mục Hình ảnh của chiến lược/dự án mà chiến dịch thuộc về
app = rep(app, "    : `<div class=\"row\"><button class=\"btn\" data-mkdrive=\"${esc(c.id)}\">Tạo kho tư liệu</button><span class=\"sm mute\">Chưa có Folder ID trong Marketing OS.</span></div>`) + '';",
          "    : `<div class=\"row\"><button class=\"btn\" data-mkdrive=\"${esc(c.id)}\">Tạo kho tư liệu</button><span class=\"sm mute\">Chưa có Folder ID trong Marketing OS.</span></div>`) + khoImgBox(c);\nfunction khoImgBox(c) { const ids = String(c.proj || '').split(/[,;\\s]+/).filter(Boolean); const ks = (MKLIVE.kho || []).filter((k) => ids.includes(k['Mã']) && (k['Hình ảnh'] || k['Thư mục Drive'])); return ks.length ? sec('cd-kho', 'Hình ảnh trong kho chiến lược, dự án', ks.map((k) => `<div class=\"row\"><a class=\"btn\" href=\"${esc(k['Hình ảnh'] || k['Thư mục Drive'])}\" target=\"_blank\" rel=\"noopener\">🖼 ${esc(k['Mã'])} · Hình ảnh</a><span class=\"sm mute\">${esc(String(k['Tên'] || '').split('\\n')[0].slice(0, 60))}</span></div>`).join('')) : ''; }")
app = rep(app, "if (d.mkdrive) return driveDraft(d.mkdrive);", "if (d.mkdrive) return MKLIVE.folder(d.mkdrive);")
# Tạo việc: ghi thẳng Task OS · Bảng việc (Bộ phận Marketing, ghi chú Chiến dịch CD-…)
app = rep(app, "rows.forEach((x, i) => DB.tasks.unshift({ id: 'MỚI-' + String(Date.now() + i).slice(-4), dept: 'Marketing', work: x.work, who: x.who || 'Chưa giao', st: 'Chờ đẩy Task OS', due: x.due, cd: d.pushtask, src: 'local' })); save(); closeDr(); render(); return toast(`Đã thêm ${rows.length} việc vào danh sách chờ. Chưa ghi Task OS (cần nối Apps Script).`); }",
          "if (!rows.length) return toast('Chưa có việc nào.', 'err'); t.disabled = true; t.textContent = 'Đang ghi Task OS…'; MKLIVE.tasks(d.pushtask, rows, camp(d.pushtask)?.proj).then((codes) => { rows.forEach((x, i) => DB.tasks.unshift({ id: codes[i] || 'TASK-?', dept: 'Marketing', work: x.work, who: x.who || 'Chị Thương', st: 'Chưa làm', due: x.due, cd: d.pushtask, src: 'that' })); save(); closeDr(); render(); toast(`Đã ghi ${codes.length} việc vào Task OS: ${codes.join(', ')}`, 'ok'); }).catch((e) => { t.disabled = false; t.textContent = 'Thử lại'; toast('Chưa ghi được Task OS: ' + e.message, 'err'); }); return; }")
app = rep(app, "Việc sẽ vào danh sách “Chờ đẩy Task OS” trong bản thử. Khi nối Apps Script, việc ghi thẳng vào Task OS · Bảng việc", "Bấm thêm là việc ghi thẳng vào Task OS · Bảng việc")
app = rep(app, "\n  + sec('cfg-reset', 'Bản thử', `<p class=\"sm\" style=\"margin:0 0 10px\">Mọi thay đổi chị làm trên bản thử chỉ lưu trong trình duyệt này, chưa ghi vào Google Sheets.</p><button class=\"btn no\" data-reset>Khôi phục dữ liệu gốc</button>`);", ";")
for a, b in [
    ("'Đã lưu ưu đãi (trên bản thử).'", "'Đã lưu ưu đãi.'"),
    ("AI (bản thử: Claude qua tài khoản của chị)", "AI: Claude API qua Apps Script, khoá để ở Script properties"),
    ("'AI chưa bật ở trang này. Mở bản thử trong Claude để dùng AI.'", "'AI chưa bật: Apps Script chưa có khoá Claude API.'"),
    ("Bản thử không tạo kết quả giả.", "Em không tạo kết quả giả."),
    ("Bài mẫu đang là demo vì Marketing OS chưa có tab Bài mẫu ${S('demo')}. Xếp", "Bài mẫu lưu ở Marketing OS tab Bài mẫu. Xếp"),
    ("AI viết bài mới chạy thật bằng Claude trong bản thử.", "AI viết bài mới chạy bằng Claude."),
    ("${b.paid ? 'Chạy Ads' : 'Organic'} ${S('demo')}", "${b.paid ? 'Chạy Ads' : 'Organic'}"),
    ("Bản thử: Claude chưa xem được video, chỉ đọc link, chỉ số và phần mô tả người xem ghi. Bản thật: Phòng Marketing của Claude đọc file clip (skill phân tích clip), chạy theo Lịch AI ở Cài đặt, ghi vào Marketing OS tab Trend tuần.",
     "Nút AI đọc clip trên web chưa xem được video, chỉ đọc link, chỉ số và mô tả người ghi. Phòng Marketing của Claude đọc file clip theo Lịch AI ở Cài đặt. Kết quả lưu ở Marketing OS tab Trend tuần."),
    ("Bản thật: bảng này nằm ở Marketing OS tab Cài đặt AI (đề xuất).", "Bảng này lưu ở Marketing OS tab Cài đặt AI."),
    ("Bản thử chỉ lưu trên máy, chưa tự chạy theo giờ.", "Phân tích hằng ngày tự chạy lúc 7:00 (Apps Script); việc khác Phòng Marketing của Claude chạy theo bảng này."),
    ("'Đã tạo nội dung mới (lưu trên bản thử).'", "'Ghi tiêu đề hoặc nội dung là tự lưu vào Marketing OS.'"),
    ("'Đã lưu kế hoạch (trên bản thử).'", "'Đã lưu kế hoạch vào Marketing OS.'"),
]:
    app = rep(app, a, b)
# Vòng 4 (17/12 tối): Công việc chỉ việc Marketing, kho dạng bảng, lịch theo chiến dịch có ô chọn, đổi chữ "cần để ý"
app = rep(app, "if (t === 'kho') body = driveBox(c) + sec('cd-tl', 'Tư liệu', gallery(DB.assets.filter((a) => a.cd === id)));", "if (t === 'kho') body = khoTab(c);")
app = rep(app, "if (t === 'viec') { const ts = tasksOf(id); body = sec('cd-viec', 'Công việc (Task OS)', taskTable(ts),", "if (t === 'viec') { const ts = mkTasks(id); body = sec('cd-viec', 'Công việc Marketing (Task OS)', taskTable(ts),")
app = rep(app, "k === 'viec' ? ` <small>${tasksOf(id).length}</small>`", "k === 'viec' ? ` <small>${mkTasks(id).length}</small>`")
app = rep(app, "\n  ${al.length ? `<button class=\"lnk warnlnk\" data-showal=\"${esc(id)}\">${al.length} điều cần để ý</button>` : ''}</div>", "</div>")
app = rep(app, "return `<div class=\"crumb\"><a href=\"#tongquan\">‹ Tổng quan</a></div>", "return `<div class=\"crumb\"><a href=\"#chiendich\">‹ Chiến dịch</a></div>")
app = rep(app, "v === 'camp' ? weekMatrix(mon, 'camp')", "v === 'camp' ? calCamp(mon)")
# Vòng 7: ghi tên dự án, tên chiến dịch thay cho mã; chọn dự án/chiến dịch bằng ô sổ xuống
app = rep(app, "${sel('proj', DB.projs.filter((p) => DB.camps.some((c) => c.proj === p.id)).map((p) => [p.id, p.id]), 'Dự án')}${sel('cd', DB.camps.map((c) => [c.id, c.id]), 'Chiến dịch')}", "${bcSelects()}")
app = rep(app, '<td class="sm">${esc(c.cd)}</td>', '<td class="sm">${esc(cname(c.cd))}</td>')
app = rep(app, '${esc(c.cd)} · ${esc(c.owner', '${esc(cname(c.cd))} · ${esc(c.owner')
app = rep(app, 'sm mute">${esc(c.cd)}', 'sm mute">${esc(cname(c.cd))}')
app = rep(app, '<div class="meta">${esc(c.id)} · ${esc(c.status)}', '<div class="meta">${esc(c.status)}')
app = rep(app, "${c.proj ? ` · dự án ${esc(c.proj)}` : ' · chiến dịch Marketing riêng'}", "${c.proj ? ` · ${esc(pname(c.proj))}` : ' · chiến dịch Marketing riêng'}")
app = rep(app, "return sec('bc', 'Bài & Clip', `${kinds}${filt}", "return sec('bc', 'Bài & Clip', `${bcScope()}${kinds}${filt}")
# Vòng 6 (23/12): v6.js bọc thêm quanh các hàm vòng 4, 5 nên đổi tên bản cũ để không bị ghi đè
v4 = open(os.path.join(here, 'v4.js'), encoding='utf-8').read()
v5 = open(os.path.join(here, 'v5.js'), encoding='utf-8').read()
for f in ('openContent', 'openAd'):
    v4 = rep(v4, f'function {f}(id)', f'function {f}V4(id)')
for f in ('vQuangcao', 'vTrendTab'):
    v4 = rep(v4, f'function {f}()', f'function {f}V4()')
v5 = rep(v5, 'function filteredContents()', 'function filteredContents5()')
# Cho live.js gọi lại app
i = app.rstrip().rfind('render();')
app = app[:i] + v4 + v5 + open(os.path.join(here, 'v6.js'), encoding='utf-8').read() + "\nwindow.MKAPP = { get DB() { return DB; }, save, rr, toast, camp };\n" + app[i:]

css += '''
/* noibo: trang ngoài đã có thanh bên và tiêu đề */
.side,.mtop,.head,.edbar,#fab{display:none!important}
.shell{display:block}.main{margin:0!important;max-width:none}
body.notchi [data-apcamp],body.notchi [data-adok]{display:none!important}
.mksync{font-size:12px;color:#8a6f62;margin:0 0 6px;min-height:16px}.mksync.err{color:#b3261e;font-weight:600}.mksync.warn{color:#9a6700}.mksync.ok{color:#2f6b3a}
.bootmsg{padding:40px 20px;color:#6b5045}.bootmsg.err{color:#b3261e}
.mkname{font-size:20px;font-weight:800;color:#6b2a2a;margin:14px 0 2px;padding:0 28px}
.mkname.vp-band{margin:0;padding:16px 28px 0!important;color:#fff}
/* 18/12: tab trên dải nâu như Phòng Sale */
.stick{background:#6e2b2b;border:0;box-shadow:none;padding-top:6px}.stick .vp-tabs{margin:0!important;padding-top:2px!important}
.stick .mksync{color:#f3d9cf}.stick .mksync.err{color:#ffb4a8}.stick .mksync.warn{color:#ffd98a}.stick .mksync.ok{color:#c5ecc9}
.view .vp-tiles{margin-bottom:18px}
.vp-embed .stick{padding-top:0}.vp-embed .stick .mksync:empty{display:none}
.subh{font-size:14px;margin:16px 0 8px;color:#6b5045}.subh small{font-weight:400;color:#8a6f62}
.picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
.pick{display:flex;gap:8px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:8px 10px;cursor:pointer;background:var(--card)}
.pick input{margin-top:3px}.pick b{display:block;font-size:13px}.pick small{display:block;color:#8a6f62;font-size:12px}.pick.on{border-color:#6b2a2a;background:#fbf1ee}
.pick>span{flex:1;min-width:0}
.cs.wait{color:#b3261e;font-weight:700}
/* 23/12: bỏ mọi nút AI chạy bằng khoá API; Claude vào làm theo lịch */
.btn.ai,[data-ai]{display:none!important}
.qchips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.qchips button{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:7px 14px;font:inherit;font-size:13.5px;cursor:pointer;min-height:36px}.qchips button.on{background:var(--brand);color:#fff;border-color:var(--brand)}
.bulk{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--card)}.bulk.on{border-color:var(--brand)}.bulk label{display:flex;gap:6px;align-items:center;cursor:pointer}.bulk .btn:disabled{opacity:.4}
[data-sel6],[data-selall6]{width:18px;height:18px;cursor:pointer}
.askbox{position:fixed;inset:0;z-index:9999;background:rgba(30,20,15,.45);display:flex;align-items:center;justify-content:center;padding:16px}.askin{background:#fff;border-radius:14px;max-width:460px;width:100%;padding:18px}
.aj th,.aj td{padding-left:6px;padding-right:6px}.dayp{position:relative;width:128px}.dayp summary{cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--card);font-size:14px}.daybox{position:absolute;z-index:20;right:0;top:calc(100% + 4px);background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px;min-width:250px;box-shadow:0 8px 24px rgba(0,0,0,.14)}.daybox label{display:flex;gap:8px;align-items:center;padding:6px 2px}.daybox input{width:18px;height:18px}
.tplbox{white-space:pre-wrap;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;font-family:inherit;font-size:13px;line-height:1.6;margin:0}
'''
logo = src('logo.b64').strip()
html = f'''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Phòng Marketing</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style>
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;const h=c.closest('table').tHead;c.dataset.l=(h&&h.rows[0]&&h.rows[0].cells[i]&&h.rows[0].cells[i].textContent)||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head><body>
<div class="mtop"></div>
<div class="shell"><main class="main">
<div class="head"><button class="btn gh" id="allNotes">Góp ý đã ghi</button><button class="btn" id="edBtn">✎</button></div>
<div class="edbar"></div>
<div class="mkname vp-band"><span class="vp-name">📣 Phòng Marketing</span></div><div class="stick"><div id="mkSync" class="mksync"></div><nav class="tabs vp-tabs" aria-label="Menu Phòng Marketing">{''.join(f'<a href="#{k}" data-t="{k}">{n}' + ('<span class="n" id="tabWait"></span>' if k == 'baiclip' else '') + '</a>' for k, n in [('tongquan','Tổng quan'),('chiendich','Chiến dịch'),('uudai','Ưu đãi'),('baimau','Bài mẫu'),('baiclip','Bài & Clip'),('kho','Kho tư liệu'),('lich','Kênh & Lịch'),('quangcao','Quảng cáo'),('trend','Trend'),('baocao','Báo cáo'),('caidat','Cài đặt')])}</nav></div>
<div class="view" id="view"><p class="bootmsg">Đang mở Phòng Marketing…</p></div>
</main></div>
<div class="ov" id="ov"></div>
<aside class="dr" id="dr" aria-label="Chi tiết"><div class="dh"><h2 id="drT"></h2><button class="x" id="drX" aria-label="Đóng">×</button></div><div class="db" id="drB"></div><div class="df" id="drF"></div></aside>
<button class="btn fab" id="fab">Góp ý · <span id="fabN">0</span></button>
<div class="toasts" id="toasts" aria-live="polite"></div>
<script>
{src('../live.js') if False else open(os.path.join(here, 'live.js'), encoding='utf-8').read()}
MKLIVE.boot().then(() => {{
{data}
{app}
}}).catch((e) => {{ document.getElementById('view').innerHTML = '<p class="bootmsg err">Chưa đọc được Marketing OS: ' + String(e && e.message || e).replace(/</g, '&lt;') + '. Chị tải lại trang; nếu vẫn lỗi báo em.</p>'; console.error(e); }});
</script>
</body></html>'''
open(os.path.join(here, '..', '..', 'app', 'marketing.html'), 'w', encoding='utf-8').write(html)
print(len(html))

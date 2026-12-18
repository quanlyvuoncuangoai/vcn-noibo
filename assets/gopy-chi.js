/* Nút "Chỉ lỗi": bấm nút, chỉ vào chỗ trên trang (cả trong khung phòng), ghi lời góp ý.
   Mỗi góp ý đi vào Góp ý hệ thống (api.php?a=feedback) kèm trang, chỗ chỉ và ảnh chụp có khoanh đỏ.
   Chỉ chạy ở cửa sổ ngoài cùng; khung phòng cùng tên miền được chỉ vào từ đây. */
(function () {
  'use strict';
  if (window.top !== window || window.__gopyChi) return;
  window.__gopyChi = 1;
  const Z = 2147483000, KEY = 'gopyChiPins';
  let csrf = '', me = null, picking = false, hoverEl = null, frames = [];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  const css = `
  #gcBtn{position:fixed;right:0;top:42%;z-index:${Z};background:#c0392b;color:#fff;border:0;border-radius:12px 0 0 12px;padding:10px 8px;font:600 13px/1.2 system-ui,sans-serif;writing-mode:vertical-rl;transform:rotate(180deg);cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);letter-spacing:.3px}
  #gcBtn:hover{padding-right:12px}
  #gcBtn b{display:inline-block;background:#fff;color:#c0392b;border-radius:9px;padding:2px 5px;margin-top:6px;font-size:11px;writing-mode:horizontal-tb;transform:rotate(180deg)}
  #gcBar{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:${Z + 2};background:#2b1d1a;color:#fff;padding:10px 14px;border-radius:12px;font:500 14px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);display:flex;gap:10px;align-items:center;max-width:94vw}
  #gcBar button{background:#fff;color:#2b1d1a;border:0;border-radius:8px;padding:6px 10px;font:600 13px system-ui,sans-serif;cursor:pointer}
  #gcBox{position:fixed;z-index:${Z + 1};pointer-events:none;border:3px solid #e74c3c;background:rgba(231,76,60,.12);border-radius:4px;display:none;transition:all .05s}
  #gcTip{position:fixed;z-index:${Z + 1};pointer-events:none;background:#e74c3c;color:#fff;font:600 12px system-ui,sans-serif;padding:3px 7px;border-radius:6px;display:none;max-width:60vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .gcPin{position:fixed;z-index:${Z - 1};width:22px;height:22px;border-radius:50%;background:#e74c3c;color:#fff;font:700 11px/22px system-ui,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.35);cursor:pointer;border:2px solid #fff}
  #gcDlg{position:fixed;inset:0;z-index:${Z + 3};background:rgba(43,29,26,.45);display:flex;align-items:center;justify-content:center;padding:12px}
  #gcDlg .c{background:#fff;color:#2b1d1a;border-radius:16px;padding:18px;width:min(520px,100%);max-height:92vh;overflow:auto;font:14px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.3)}
  #gcDlg h3{margin:0 0 6px;font-size:18px}
  #gcDlg .w{background:#fdf3ef;border-left:4px solid #e74c3c;padding:8px 10px;border-radius:8px;font-size:13px;margin:8px 0;word-break:break-word}
  #gcDlg .k{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
  #gcDlg .k button{border:1px solid #d9cbc4;background:#fff;border-radius:20px;padding:6px 12px;font:600 13px system-ui,sans-serif;cursor:pointer;color:#2b1d1a}
  #gcDlg .k button.on{background:#c0392b;border-color:#c0392b;color:#fff}
  #gcDlg textarea{width:100%;box-sizing:border-box;min-height:110px;border:1px solid #d9cbc4;border-radius:10px;padding:10px;font:15px/1.4 system-ui,sans-serif;resize:vertical}
  #gcDlg label.ck{display:flex;gap:8px;align-items:center;margin:8px 0;font-size:13px}
  #gcDlg img{max-width:100%;border-radius:8px;border:1px solid #eee;margin-top:6px}
  #gcDlg .r{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  #gcDlg .r button{flex:1;min-width:120px;border:0;border-radius:10px;padding:11px 12px;font:700 14px system-ui,sans-serif;cursor:pointer}
  #gcDlg .p{background:#c0392b;color:#fff}#gcDlg .s{background:#2f5d3a;color:#fff}#gcDlg .g{background:#f1ebe7;color:#2b1d1a}
  #gcDlg .e{color:#c0392b;font-size:13px;margin-top:6px}
  #gcDlg ol{padding-left:20px;margin:6px 0}#gcDlg li{margin:6px 0}
  @media print{#gcBtn,.gcPin{display:none!important}}`;

  /* ---------- dữ liệu người dùng ---------- */
  async function who() {
    try {
      const r = await fetch('api.php?a=me', { credentials: 'same-origin' });
      if (!r.ok) return null;
      const j = await r.json(); if (!j.ok) return null;
      csrf = j.csrf; return j.user;
    } catch (e) { return null; }
  }

  /* ---------- tả chỗ được chỉ ---------- */
  function selectorOf(el) {
    const parts = [];
    for (let n = el, i = 0; n && n.nodeType === 1 && n.tagName !== 'HTML' && i < 7; n = n.parentElement, i++) {
      let p = n.tagName.toLowerCase();
      if (n.id && !/^\d/.test(n.id)) { parts.unshift(p + '#' + n.id); break; }
      const cls = [...n.classList].filter((c) => !/^gc|^on$|^active$|hover/.test(c)).slice(0, 2);
      if (cls.length) p += '.' + cls.join('.');
      const sib = n.parentElement ? [...n.parentElement.children].filter((x) => x.tagName === n.tagName) : [];
      if (sib.length > 1) p += ':nth-of-type(' + (sib.indexOf(n) + 1) + ')';
      parts.unshift(p);
    }
    return parts.join(' > ');
  }
  const ownText = (el) => clip(el.innerText || el.value || el.placeholder || el.getAttribute('aria-label') || el.title || el.alt || '', 90);
  function nearHeading(el) {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      let s = n;
      while ((s = s.previousElementSibling)) { if (/^H[1-4]$/.test(s.tagName) || s.classList.contains('crumb')) return clip(s.innerText, 60); const h = s.querySelector && s.querySelector('h1,h2,h3'); if (h && s.contains(h) && s.tagName !== 'SCRIPT') return clip(h.innerText, 60); }
      const h = n.querySelector && n.querySelector(':scope > h1,:scope > h2,:scope > h3,:scope > .card-h,:scope > header h2');
      if (h && h !== el && !h.contains(el)) return clip(h.innerText, 60);
    }
    return '';
  }
  const KIND_EL = { BUTTON: 'nút', A: 'liên kết', INPUT: 'ô nhập', SELECT: 'ô chọn', TEXTAREA: 'ô ghi', IMG: 'ảnh', TABLE: 'bảng', TD: 'ô bảng', TH: 'tiêu đề cột', TR: 'dòng bảng', LI: 'dòng', H1: 'tiêu đề', H2: 'tiêu đề', H3: 'tiêu đề', LABEL: 'nhãn', CANVAS: 'biểu đồ', SVG: 'hình' };
  // bỏ biểu tượng, số đếm, chữ "Phòng" để đường dẫn trang gọn
  const tidy = (t) => clip(String(t || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/[▸▾›‹]/g, '').replace(/\s+\d+\s*$/, '').replace(/(\D)\d+$/, '$1').replace(/^\s*Phòng\s+/i, ''), 30);
  function activeTabs(doc) {
    const out = [];
    doc.querySelectorAll('nav .on, nav .active, .tabs .on, .tabs .active, [role=tab][aria-selected=true], .tab.on, .tab.active, .side .on, .menu .on, .tabbar .on').forEach((t) => { const s = tidy(t.innerText); if (s && !out.includes(s) && out.length < 3) out.push(s); });
    return out;
  }
  function pageOf(el) {
    const doc = el.ownerDocument, win = doc.defaultView;
    const h1 = document.querySelector('main h1, .main h1, h1');
    const top = [...activeTabs(document), h1 ? tidy(h1.innerText) : ''].filter((x, i, a) => x && a.indexOf(x) === i);
    if (!top.length) top.push(clip(document.title.replace(/·.*$/, ''), 40));
    let place = top.join(' › '), hash = location.hash || '#';
    let frame = null;
    if (doc !== document) {
      frame = frames.find((f) => f.doc === doc);
      const fr = frame && frame.el;
      const inner = [fr ? tidy(fr.title) : '', ...activeTabs(doc)].filter((x, i, a) => x && a.indexOf(x) === i && !top.includes(x));
      if (inner.length) place += ' › ' + inner.join(' › ');
      hash += '  (khung ' + (win.location.pathname.split('/').pop() || '') + (win.location.hash || '') + ')';
    }
    return { place: clip(place, 160), hash, frame };
  }
  function describe(el) {
    const tag = el.tagName;
    const what = (KIND_EL[tag] || (el.closest('button') ? 'nút' : 'chỗ')) + (ownText(el) ? ' “' + ownText(el) + '”' : '');
    const head = nearHeading(el);
    return { what: clip(what, 110), head, sel: selectorOf(el) };
  }

  /* ---------- khung trong trang ---------- */
  function scanFrames() {
    frames = [];
    const walk = (doc, ox, oy, depth) => {
      if (depth > 2) return;
      doc.querySelectorAll('iframe').forEach((f) => {
        let d = null; try { d = f.contentDocument; } catch (e) { d = null; }
        if (!d || !d.documentElement) return;
        frames.push({ el: f, doc: d, parentDoc: doc });
        walk(d, 0, 0, depth + 1);
      });
    };
    walk(document, 0, 0, 0);
  }
  // vị trí của phần tử theo màn hình ngoài cùng
  function screenRect(el) {
    const r = el.getBoundingClientRect();
    let x = r.left, y = r.top, doc = el.ownerDocument;
    while (doc !== document) {
      const f = frames.find((q) => q.doc === doc); if (!f) break;
      const fr = f.el.getBoundingClientRect();
      x += fr.left + f.el.clientLeft; y += fr.top + f.el.clientTop; doc = f.parentDoc;
    }
    return { left: x, top: y, width: r.width, height: r.height };
  }
  const mine = (el) => el && el.closest && el.closest('#gcBtn,#gcBar,#gcDlg,.gcPin');

  /* ---------- chế độ chỉ ---------- */
  function onMove(e) {
    const el = e.target; if (!el || mine(el) || el.nodeType !== 1) return;
    hoverEl = el; const r = screenRect(el);
    const box = document.getElementById('gcBox'), tip = document.getElementById('gcTip');
    Object.assign(box.style, { display: 'block', left: r.left - 3 + 'px', top: r.top - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px' });
    const d = describe(el);
    tip.textContent = d.what; Object.assign(tip.style, { display: 'block', left: Math.max(4, r.left) + 'px', top: (r.top > 30 ? r.top - 26 : r.top + r.height + 6) + 'px' });
  }
  function block(e) { if (mine(e.target)) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  function onPick(e) {
    if (mine(e.target)) return;
    block(e);
    const el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    stopPick(); openDialog(el);
  }
  function onKey(e) { if (e.key === 'Escape') stopPick(); }
  const EVTS = [['mousemove', onMove], ['mouseover', onMove], ['click', onPick], ['mousedown', block], ['mouseup', block], ['pointerdown', block], ['pointerup', block], ['touchstart', onMove], ['submit', block], ['keydown', onKey]];
  function docs() { return [document, ...frames.map((f) => f.doc)]; }
  function startPick() {
    if (picking) return; picking = true; scanFrames();
    docs().forEach((d) => { EVTS.forEach(([t, fn]) => d.addEventListener(t, fn, { capture: true, passive: false })); try { d.documentElement.style.cursor = 'crosshair'; } catch (e) {} });
    const bar = document.createElement('div'); bar.id = 'gcBar';
    bar.innerHTML = '<span>🎯 Bấm vào chỗ bị lỗi hoặc chỗ muốn sửa</span><button type="button">Thôi</button>';
    bar.querySelector('button').onclick = stopPick;
    document.body.append(bar);
    document.getElementById('gcBtn').style.display = 'none';
  }
  function stopPick() {
    if (!picking) return; picking = false;
    docs().forEach((d) => { EVTS.forEach(([t, fn]) => d.removeEventListener(t, fn, { capture: true })); try { d.documentElement.style.cursor = ''; } catch (e) {} });
    ['gcBar'].forEach((id) => { const x = document.getElementById(id); if (x) x.remove(); });
    document.getElementById('gcBox').style.display = 'none'; document.getElementById('gcTip').style.display = 'none';
    document.getElementById('gcBtn').style.display = '';
  }

  /* ---------- ảnh chụp có khoanh đỏ ---------- */
  let h2cP = null;
  function loadH2c() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (!h2cP) h2cP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/html2canvas.min.js'; s.onload = () => ok(window.html2canvas); s.onerror = () => no(new Error('h2c')); document.head.append(s); });
    return h2cP;
  }
  async function snap(el) {
    const h2c = await loadH2c();
    const doc = el.ownerDocument, win = doc.defaultView;
    const r = el.getBoundingClientRect();
    const scale = Math.min(1, 1400 / win.innerWidth);
    const job = h2c(doc.body, { x: win.scrollX, y: win.scrollY, width: win.innerWidth, height: win.innerHeight, windowWidth: win.innerWidth, windowHeight: win.innerHeight, scale, useCORS: true, logging: false, backgroundColor: '#ffffff', ignoreElements: (n) => n.id && /^gc/.test(n.id) || (n.classList && n.classList.contains('gcPin')) });
    const c = await Promise.race([job, new Promise((_, no) => setTimeout(() => no(new Error('chậm')), 12000))]);
    const g = c.getContext('2d');
    g.lineWidth = Math.max(3, 4 * scale); g.strokeStyle = '#e74c3c';
    g.strokeRect((r.left - 4) * scale, (r.top - 4) * scale, (r.width + 8) * scale, (r.height + 8) * scale);
    return c.toDataURL('image/jpeg', 0.8);
  }

  /* ---------- ghi chỗ đã chỉ (trên máy này) ---------- */
  const pins = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter((p) => Date.now() - p.at < 7 * 864e5); } catch (e) { return []; } };
  const savePins = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-60))); } catch (e) {} };

  function findPin(p) {
    scanFrames();
    for (const d of docs()) {
      const path = d === document ? 'top' : (d.defaultView.location.pathname.split('/').pop() + d.defaultView.location.hash);
      if (p.doc !== path) continue;
      if (d === document && p.hash !== location.hash) continue;
      try { const el = d.querySelector(p.sel); if (el && el.getClientRects().length) return el; } catch (e) {}
    }
    return null;
  }
  function drawPins() {
    document.querySelectorAll('.gcPin').forEach((x) => x.remove());
    if (picking || document.getElementById('gcDlg')) return;
    pins().forEach((p, i) => {
      const el = findPin(p); if (!el) return;
      const r = screenRect(el); if (r.top < -10 || r.top > innerHeight) return;
      const d = document.createElement('div'); d.className = 'gcPin'; d.textContent = p.n || i + 1;
      d.title = (p.code ? p.code + ': ' : '') + p.note;
      d.style.left = Math.max(2, r.left + r.width - 12) + 'px'; d.style.top = Math.max(2, r.top - 10) + 'px';
      d.onclick = () => listDialog();
      document.body.append(d);
    });
    const b = document.querySelector('#gcBtn b'); const n = pins().length; if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
  }

  /* ---------- hộp ghi ---------- */
  function openDialog(el) {
    const d = describe(el), pg = pageOf(el);
    const wrap = document.createElement('div'); wrap.id = 'gcDlg';
    const KINDS = [['Lỗi', '🐞 Lỗi, sai'], ['Khó dùng', '😕 Khó dùng'], ['Đề xuất', '✏️ Muốn sửa thành'], ['Khác', 'Khác']];
    wrap.innerHTML = `<div class="c"><h3>Ghi góp ý cho chỗ này</h3>
      <div class="w"><b>${esc(d.what)}</b>${d.head ? '<br>Ở mục: ' + esc(d.head) : ''}<br><span style="color:#7a6a64">Trang: ${esc(pg.place)}</span></div>
      <div class="k">${KINDS.map(([k, t], i) => `<button type="button" data-k="${k}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}</div>
      <textarea placeholder="Đang thấy gì, muốn sửa thành sao…"></textarea>
      <label class="ck"><input type="checkbox" class="u"> Gấp, ảnh hưởng việc hằng ngày</label>
      <label class="ck"><input type="checkbox" class="sh" checked> Kèm ảnh chụp màn hình, khoanh đỏ chỗ này</label>
      <div class="pv"></div><div class="e"></div>
      <div class="r"><button type="button" class="p">Lưu, chỉ tiếp chỗ khác</button><button type="button" class="s">Lưu</button><button type="button" class="g">Thôi</button></div></div>`;
    document.body.append(wrap);
    let kind = 'Lỗi', shot = null;
    const ta = wrap.querySelector('textarea'); setTimeout(() => ta.focus(), 30);
    wrap.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { kind = b.dataset.k; wrap.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b)); }));
    const close = () => { wrap.remove(); drawPins(); };
    wrap.querySelector('.g').onclick = close;
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    // chụp sẵn trong lúc chị gõ (hộp ghi, nút đỏ không lọt vào ảnh)
    const shotP = snap(el).then((u) => { shot = u; const pv = wrap.querySelector('.pv'); if (pv && wrap.querySelector('.sh').checked) pv.innerHTML = `<img alt="Ảnh chụp" src="${u}">`; }).catch(() => { shot = null; });
    wrap.querySelector('.sh').onchange = (e) => { wrap.querySelector('.pv').innerHTML = e.target.checked && shot ? `<img alt="Ảnh chụp" src="${shot}">` : ''; };
    const save = async (again, btn) => {
      const note = ta.value.trim();
      if (note.length < 3) { wrap.querySelector('.e').textContent = 'Chị ghi vài chữ chỗ này sai gì nha'; ta.focus(); return; }
      wrap.querySelectorAll('.r button').forEach((b) => (b.disabled = true)); const old = btn.textContent; btn.textContent = 'Đang lưu…';
      try {
        if (wrap.querySelector('.sh').checked && !shot) await Promise.race([shotP, new Promise((ok) => setTimeout(ok, 6000))]);
        const content = note + '\n\n— Trang: ' + pg.place + '\n— Đường dẫn: ' + pg.hash + '\n— Chỗ chỉ: ' + d.what + (d.head ? ' · ở mục “' + d.head + '”' : '') +
          '\n— Mã chỗ: ' + d.sel + '\n— Màn hình: ' + innerWidth + '×' + innerHeight + (/Mobi|Android|iPhone/i.test(navigator.userAgent) ? ' (điện thoại)' : '');
        const files = wrap.querySelector('.sh').checked && shot ? [{ name: 'cho-loi.jpg', mime: 'image/jpeg', data: shot.split(',')[1] }] : [];
        const r = await fetch('api.php?a=feedback', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf },
          body: JSON.stringify({ system: 'Trang noibo', kind, level: wrap.querySelector('.u').checked ? 'Gấp' : 'Bình thường', content, files }) });
        const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lỗi' }));
        if (!j.ok) throw new Error(j.error || 'Chưa lưu được');
        const doc = el.ownerDocument;
        const all = pins();
        all.push({ n: all.length + 1, code: (j.result && j.result.code) || '', note: clip(note, 140), what: d.what, place: pg.place, sel: d.sel, hash: location.hash,
          doc: doc === document ? 'top' : doc.defaultView.location.pathname.split('/').pop() + doc.defaultView.location.hash, at: Date.now() });
        savePins(all);
        wrap.remove(); toast('Đã lưu góp ý ' + ((j.result && j.result.code) || ''));
        if (again) startPick(); else drawPins();
      } catch (err) {
        wrap.querySelector('.e').textContent = err.message; btn.textContent = old; wrap.querySelectorAll('.r button').forEach((b) => (b.disabled = false));
      }
    };
    wrap.querySelector('.p').onclick = (e) => save(true, e.target);
    wrap.querySelector('.s').onclick = (e) => save(false, e.target);
  }

  function listDialog() {
    const a = pins();
    const wrap = document.createElement('div'); wrap.id = 'gcDlg';
    wrap.innerHTML = `<div class="c"><h3>Các chỗ đã chỉ trên máy này · ${a.length}</h3>
      <p style="margin:0;color:#7a6a64;font-size:13px">Chấm đỏ có số hiện ngay trên chỗ đã chỉ, giữ 7 ngày. Tất cả góp ý nằm ở mục Góp ý.</p>
      ${a.length ? '<ol>' + a.map((p) => `<li><b>${esc(p.code || '')}</b> ${esc(p.note)}<br><span style="color:#7a6a64;font-size:12px">${esc(p.what)} · ${esc(p.place)}</span></li>`).join('') + '</ol>' : '<p>Chưa chỉ chỗ nào.</p>'}
      <div class="r"><button type="button" class="p">🎯 Chỉ thêm chỗ</button><button type="button" class="s">Mở mục Góp ý</button><button type="button" class="g">Đóng</button></div>
      ${a.length ? '<p style="margin:10px 0 0;font-size:12px"><a href="#" class="clr" style="color:#7a6a64">Ẩn các chấm đỏ trên máy này</a></p>' : ''}</div>`;
    document.body.append(wrap);
    const close = () => { wrap.remove(); drawPins(); };
    wrap.onclick = (e) => { if (e.target === wrap) close(); };
    wrap.querySelector('.g').onclick = close;
    wrap.querySelector('.p').onclick = () => { wrap.remove(); startPick(); };
    wrap.querySelector('.s').onclick = () => { wrap.remove(); if (/index\.php$|\/$/.test(location.pathname)) location.hash = '#gopy'; else location.href = './#gopy'; drawPins(); };
    const clr = wrap.querySelector('.clr'); if (clr) clr.onclick = (e) => { e.preventDefault(); savePins([]); close(); };
  }

  function toast(t) {
    const d = document.createElement('div');
    d.textContent = t; Object.assign(d.style, { position: 'fixed', left: '50%', bottom: '90px', transform: 'translateX(-50%)', zIndex: Z + 4, background: '#2f5d3a', color: '#fff', padding: '10px 16px', borderRadius: '10px', font: '600 14px system-ui,sans-serif', boxShadow: '0 6px 20px rgba(0,0,0,.25)' });
    document.body.append(d); setTimeout(() => d.remove(), 2600);
  }

  async function boot() {
    me = await who();
    if (!me || !(me.perms || []).includes('gopy')) { setTimeout(boot, 20000); return; } // chưa đăng nhập: thử lại sau
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const btn = document.createElement('button'); btn.id = 'gcBtn'; btn.type = 'button'; btn.title = 'Bấm rồi chỉ vào chỗ bị lỗi để ghi góp ý';
    btn.innerHTML = '🎯 Chỉ lỗi <b></b>';
    btn.onclick = (e) => { if (e.target.tagName === 'B') listDialog(); else startPick(); };
    document.body.append(btn);
    const box = document.createElement('div'); box.id = 'gcBox'; const tip = document.createElement('div'); tip.id = 'gcTip';
    document.body.append(box, tip);
    drawPins();
    setInterval(drawPins, 1500);
    let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawPins(); }); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

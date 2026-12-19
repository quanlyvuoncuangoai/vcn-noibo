/* Việc trong các phòng (chị dặn 19/12 10:39): đổi tình trạng ngay trong danh sách, bấm vào việc để báo cáo (ảnh, file).
 * Trang phòng đánh dấu dòng việc bằng data-vtask="TASK-…" và data-vst="<tình trạng>" (thêm data-vnost nếu không cho đổi).
 * Trong khung noibo: gửi lên trang ngoài (index.php) mở hộp báo cáo / ghi tình trạng. Mở toàn màn hình: tự gọi api.php. */
(() => {
  const ST = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại'];
  const inFrame = window.top !== window;
  let csrf = '';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const toast = (m) => { let t = document.getElementById('vtask-toast'); if (!t) { t = document.createElement('div'); t.id = 'vtask-toast'; document.body.appendChild(t); } t.textContent = m; t.className = 'on'; clearTimeout(t._h); t._h = setTimeout(() => (t.className = ''), 2600); };
  const css = document.createElement('style');
  css.textContent = '[data-vtask]{cursor:pointer}.vtst{font:inherit;font-size:12.5px;min-height:30px;padding:2px 6px;border-radius:999px;border:1px solid #e6dccf;background:#fffaf2;color:#3b2a22;margin-left:6px;max-width:140px}.vtst.ok{background:#eaf6ee;border-color:#bfdcb3;color:#1f6b3a}.vtst.w{background:#fff5e0;border-color:#f0d58a}.vtbox{display:inline-flex;align-items:center;gap:6px;margin-left:auto;flex:none}.vtbox .vtst{margin-left:0}.vtrep{font-size:12px;margin-left:6px;color:#6e2b2b;text-decoration:underline;white-space:nowrap}#vtask-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#3b1f1a;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:9999}#vtask-toast.on{opacity:1}';
  document.head.appendChild(css);
  const ask = (msg) => new Promise((ok, no) => {
    const id = Math.random().toString(36).slice(2);
    const h = (e) => { if (e.origin !== location.origin || !e.data || e.data.vtaskAck !== id) return; removeEventListener('message', h); e.data.ok ? ok(e.data) : no(new Error(e.data.error || 'Lỗi')); };
    addEventListener('message', h); window.top.postMessage(Object.assign({ id }, msg), location.origin);
    setTimeout(() => { removeEventListener('message', h); no(new Error('Trang ngoài không trả lời, tải lại trang')); }, 20000);
  });
  async function setStatus(code, status) {
    if (inFrame) return ask({ vtask: 'status', code, status });
    if (!csrf) csrf = (await (await fetch('api.php?a=me', { credentials: 'same-origin' })).json()).csrf || '';
    const r = await fetch('api.php?a=task', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf }, body: JSON.stringify({ code, status, report: '' }) });
    const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lỗi ' + r.status })); if (!j.ok) throw new Error(j.error || 'Lỗi');
  }
  const open = (code) => { if (inFrame) window.top.postMessage({ vtask: 'open', code }, location.origin); else window.open('index.php?task=' + encodeURIComponent(code), '_blank', 'noopener'); };
  const cls = (s) => (s === 'Hoàn thành' ? 'ok' : /Chờ|Cần làm lại/.test(s) ? 'w' : '');
  function enhance(root) {
    (root || document).querySelectorAll('[data-vtask]:not([data-vtb])').forEach((el) => {
      el.dataset.vtb = '1';
      if (el.hasAttribute('data-vnost')) return;
      const s = el.dataset.vst || 'Chưa làm', list = ST.includes(s) ? ST : [s].concat(ST);
      const sel = `<span class="vtbox"><select class="vtst ${cls(s)}" aria-label="Tình trạng việc" title="Đổi tình trạng">${list.map((x) => `<option${x === s ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><a href="#" class="vtrep" title="Báo cáo kèm ảnh, file">📎 Báo cáo</a></span>`;
      const slot = el.querySelector('[data-vslot]') || el;
      slot.insertAdjacentHTML('beforeend', sel);
    });
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-vtask]'); if (!el) return;
    if (e.target.closest('select.vtst')) { e.stopPropagation(); return; }
    if (e.target.closest('.vtrep') || !e.target.closest('a,button,input,select,textarea,label,summary')) { e.preventDefault(); e.stopPropagation(); open(el.dataset.vtask); }
  }, true);
  document.addEventListener('change', async (e) => {
    const sel = e.target.closest('select.vtst'); if (!sel) return; e.stopPropagation();
    const el = sel.closest('[data-vtask]'), old = el.dataset.vst || 'Chưa làm', s = sel.value;
    sel.disabled = true;
    try { await setStatus(el.dataset.vtask, s); el.dataset.vst = s; sel.className = 'vtst ' + cls(s); toast('Đã đổi sang "' + s + '"'); }
    catch (err) { sel.value = old; toast('Chưa đổi được: ' + err.message); }
    finally { sel.disabled = false; }
  }, true);
  new MutationObserver(() => enhance()).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') enhance(); else document.addEventListener('DOMContentLoaded', () => enhance());
})();

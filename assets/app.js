/* VCN Nội bộ · giao diện (không cần build) */
(() => {
  'use strict';
  const $app = document.getElementById('app');
  const LOGO = (document.querySelector('meta[name="vcn-logo"]') || {}).content || 'assets/logo.png';
  const OPS_URL = 'https://docs.google.com/spreadsheets/d/1RWi0NuqUCgtLEJCVQdOGfjjaRw12zLpXwzfgW5-Erc8/edit';
  const S = { user: null, csrf: '', data: null, loading: false, err: '', taskView: 'mine', custView: 'pipeline', calView: 'doan', q: '', month: null };

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    homnay: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    dinhhuong: svg('<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>'),
    lich: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
    vuon: svg('<path d="M12 22V12"/><path d="M12 12C12 7 8 4 3 4c0 5 4 8 9 8z"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/>'),
    viec: svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
    nghi: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 15l2 2 4-4"/>'),
    thuchi: svg('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
    quay: svg('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>'),
    taichinh: svg('<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>'),
    suco: svg('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
    gopy: svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>'),
    phong: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    kho: svg('<path d="M21 8 12 3 3 8v13h18z"/><path d="M7 21v-8h10v8M7 17h10"/>'),
    quet: svg('<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="4" height="4"/><path d="M13 7h4v4M7 13h4v4M13 13h4v4h-4z"/>'),
    noiquy: svg('<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/>'),
    daotaosale: svg('<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>'),
    daotao: svg('<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>'),
    toi: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/>'),
    quantri: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
  };
  const PAGES = [
    { id: 'homnay', name: 'Hôm nay' },
    { id: 'dinhhuong', name: 'Định hướng', perm: 'dinhhuong' },
    { id: 'lich', name: 'Lịch khách', perm: ['lich_doan', 'lich_le', 'khach', 'cham_khach', 'quet_don'] },
    { id: 'vuon', name: 'Khu vườn', perm: 'vuon' },
    { id: 'viec', name: 'Việc', perm: 'viec' },
    { id: 'daotao', name: 'Đào tạo', nhansu: 1 }, // 25/12 chị dặn: bạn Duy không thấy chỗ đào tạo. Bài học của vị trí mình; chị xem cả nhà ở Phòng Nhân sự › Đào tạo
    { id: 'nghi', name: 'Lịch nghỉ' },
    { id: 'taichinh', name: 'Phòng Tài chính', perm: 'taichinh', nav: false }, // nằm trong Các phòng (menu xổ), giữ đường #taichinh
    { id: 'quay', name: 'Quầy bán hàng', perm: 'quay_ban' },
    { id: 'kho', name: 'Kho (Supply)', perm: ['quay_kho', 'phong_vanhanh'] }, // 19/12: Quầy và Vận hành nhập, xuất, huỷ, kiểm chung một kho
    { id: 'thuchi', name: 'Thu chi', perm: ['thuchi', 'thuchi_all', 'denghi', 'denghi_all', 'duyetchi', 'thanhtoan'] },
    { id: 'suco', name: 'Sự cố', perm: ['suco', 'suco_all'] },
    { id: 'gopy', name: 'Góp ý', perm: ['gopy', 'gopy_all'] },
    { id: 'daotaosale', name: 'Đào tạo Sale', perm: ['phong_sale', 'phong_vanhanh'], nav: false }, // 22/12 chị dặn: nằm trong Phòng Nhân sự › Đào tạo và Đào tạo, không ở menu trái; giữ đường #daotaosale cho link cũ
    { id: 'toi', name: 'Của tôi', nhansu: 1 }, // chỉ ai vào được Phòng Nhân sự (ns_vao); hồ sơ, đánh giá, lương đã duyệt, đào tạo, xin nghỉ việc (Phòng Nhân sự, phần của mình)
    { id: 'phong', name: 'Các phòng', perm: ['phong_sale', 'phong_vanhanh', 'phongban', 'chienluoc', 'sanpham', 'marketing', 'taichinh', 'phong_nhansu', 'nhansu_hnv'] },
    { id: 'quantri', name: 'Quản trị', perm: 'quantri' },
    { id: 'noiquy', name: 'Nội quy' }, // 24/12 chị dặn: tab cuối cùng, ai cũng đọc được, xem noi-quy.php
  ];
  let ADMIN = null; // danh mục quyền, vai trò: lấy từ máy chủ khi mở Quản trị

  /* ---------- tiện ích ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => Number(String(v ?? '').replace(/[^\d-]/g, '')) || 0;
  const money = (v) => num(v).toLocaleString('vi-VN') + ' đ';
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  function pdate(s) {
    s = String(s || '').trim();
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    return null;
  }
  const key = (d) => d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : '';
  const days = (d) => (d ? Math.round((d - today()) / 864e5) : null);
  /** Đơn đã xoá hoặc đã sửa (thành đơn mới) thì ẩn khỏi mọi danh sách */
  const leaveGone = (l) => l['Trạng thái'] === 'Đã hủy' && /^Đã (xoá|sửa)/.test(l['Ghi chú duyệt'] || '');
  /** Nghỉ sát ngày: gửi khi còn dưới số ngày chị đặt (23/12: báo động đỏ, mỗi người chỉ được mấy lần một năm; app/viec.php qv_leave_late tính giống). */
  const lvCfg = () => (S.data && S.data.nghi) || { days: 7, max: 3, used: {} };
  const leaveLate = (l) => { const g = pdate(l['Gửi lúc']), f = pdate(l['Từ ngày']); return !!(g && f && Math.round((f - new Date(g.getFullYear(), g.getMonth(), g.getDate())) / 864e5) < lvCfg().days); };
  const lateUsed = (who) => (lvCfg().used || {})[who] || 0;
  const lateChip = (l) => leaveLate(l) ? `<span class="chip red" title="Gửi khi còn dưới ${lvCfg().days} ngày">🔴 Sát ngày${lateUsed(l['Người nghỉ']) ? ` · năm nay ${lateUsed(l['Người nghỉ'])}/${lvCfg().max} lần` : ''}</span> ` : '';
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const WDL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const fdate = (d) => d ? `${WDL[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}` : '';
  const whenBox = (d) => d ? `<div class="when">${WD[d.getDay()]}<b>${d.getDate()}</b>th${d.getMonth() + 1}</div>` : '<div class="when">?</div>';
  const rel = (d) => { const n = days(d); if (n === null) return ''; if (n === 0) return 'hôm nay'; if (n === 1) return 'ngày mai'; if (n === -1) return 'hôm qua'; return n > 0 ? `còn ${n} ngày` : `${-n} ngày trước`; };
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const has = (s, q) => fold(s).includes(fold(q));
  const matchQ = (o) => !S.q || Object.values(o).some((v) => has(v, S.q));
  const pkey = (n) => fold(String(n || '').trim().split(/\s+/).slice(-1)[0]);
  const whoList = (who) => String(who || '').split(/[,;/+&]| và | [-–] /).map((x) => x.trim()).filter(Boolean);
  const isMine = (who) => !!(S.user && who && whoList(who).some((p) => pkey(p) === pkey(S.user.name)));
  const initials = (n) => String(n || '?').trim().split(/\s+/).slice(-1)[0].slice(0, 1).toUpperCase();
  const can = (p) => !!(S.user && (S.user.perms || []).includes(p));
  const canAny = (ps) => [].concat(ps).some(can);
  const canSale = () => can('cham_khach');
  const phoneLinks = (p) => (p && String(p).replace(/\D/g, '').length >= 9) ? `<a href="tel:${esc(p)}">${esc(p)}</a> · <a href="https://zalo.me/${esc(String(p).replace(/\D/g, ''))}" target="_blank" rel="noopener">Zalo</a>` : esc(p || '');

  function tone(s) {
    s = String(s || '');
    if (/khẩn|cần xử lý|hủy|huỷ|thua|làm lại|trễ|^không$|không duyệt|tạm dừng|ngừng/i.test(s)) return 'red';
    if (/đã thanh toán|đã duyệt|đồng ý|hoàn thành|đã cọc|đã xác nhận|xong|thắng|ổn định|trái chín|^có$|check/i.test(s)) return 'green';
    if (/chờ|đang|gửi|cần|follow|non|ra hoa|chưa/i.test(s)) return 'amber';
    return 'blue';
  }
  const chip = (s) => (s ? `<span class="chip ${tone(s)}">${esc(s)}</span>` : '');

  async function api(a, body, q = '') {
    const r = await fetch('api.php?a=' + a + q, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json', 'X-CSRF': S.csrf } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
    const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lỗi' }));
    if (r.status === 401 && a !== 'login' && a !== 'setup') { S.user = null; S.needSetup = j.needSetup; renderLogin(); throw new Error(j.error); }
    if (!j.ok) throw new Error(j.error || 'Lỗi');
    if (body && !['login', 'setup', 'logout', 'conn', 'saveUser', 'users'].includes(a)) S.wroteAt = Date.now();
    return j;
  }

  /* ---------- đăng nhập ---------- */
  function renderLogin(msg = '') {
    schoolDemo.reset();
    ++vh.seq;vh.doc=null;vh.err='';vh.saving=false;S.data=null;
    document.querySelectorAll('.sheet').forEach(e=>e.remove());
    const setup = S.needSetup;
    $app.innerHTML = `<div class="login"><form class="card form" id="lf">
      <img src="${LOGO}" alt="Vườn Của Ngoại">
      <h1>Hệ thống nội bộ</h1>
      <p>${setup ? 'Cài đặt lần đầu: tạo tài khoản của chị.' : 'Đăng nhập bằng số điện thoại và mã PIN.'}</p>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ''}
      ${setup ? `<div class="banner" style="margin:0">Bước 1: dán link Apps Script (kết thúc bằng /exec) và khoá chị vừa chép.<br>Bước 2: tạo tài khoản của chị.</div>
        <label>Link Apps Script<input name="url" required autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></label>
        <label>Khoá<input name="key" type="password" required autocomplete="off"></label>
        <label>Tên hiển thị<input name="name" required></label>` : ''}
      <label>Số điện thoại<input name="phone" inputmode="tel" autocomplete="username" required></label>
      <label>Mã PIN${setup ? ' (4–8 số)' : ''}<input name="pin" class="pin" type="password" inputmode="numeric" pattern="\\d{4,8}" autocomplete="current-password" required></label>
      <button class="btn">${setup ? 'Tạo và vào' : 'Vào vườn'}</button>
      <p class="small" style="margin:0;text-align:center">Máy này nhớ đăng nhập 30 ngày. Quên PIN thì nhắn chị đặt lại.</p>
    </form></div>`;
    document.getElementById('lf').onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const b = e.target.querySelector('.btn'); b.disabled = true; b.textContent = setup ? 'Đang kiểm kết nối Google…' : 'Đang vào…';
      try { await api(setup ? 'setup' : 'login', f); S.needSetup = false; boot(); } catch (err) { renderLogin(err.message); }
    };
  }

  /* ---------- khung trang ---------- */
  const route = () => (location.hash.slice(1) || 'homnay').split('-')[0];
  const pagesFor = () => PAGES.filter((p) => (!p.perm || canAny(p.perm)) && (!p.nhansu || S.user?.nhansu));

  function frame(title, content) {
    const cur = route();
    const nav = pagesFor().filter((p) => p.nav !== false && !(['toi', 'daotao'].includes(p.id) && S.user?.role === 'chi')).map((p) => `<a href="#${p.id}" class="${p.id === cur ? 'on' : ''}"><span class="ic">${IC[p.id]}</span>${p.name}</a>`).join('');
    // 19/12 14:04 chị dặn: menu Của tôi chị không cần (nhân viên vẫn có)
    // Menu trái: "Các phòng" xổ xuống danh sách phòng người này được vào, mỗi phòng có số việc cần xử lý
    const sideNav = pagesFor().filter((p) => p.nav !== false && !(['toi', 'daotao'].includes(p.id) && S.user?.role === 'chi')).map((p) => {
      if (p.id !== 'phong') { const n = topBadge(p.id); return `<a href="#${p.id}" class="${p.id === cur ? 'on' : ''}"><span class="ic">${IC[p.id]}</span>${p.name}${n ? `<span class="navn">${n}</span>` : ''}</a>`; }
      const open = S.navPhong !== undefined ? S.navPhong : cur === 'phong';
      const sub = location.hash.slice(1).split('-')[1] || '';
      const rs = ROOMS.filter((r) => (can(r.perm) || (r.alt && can(r.alt))) && (r.key !== 'nhansu' || S.user?.nhansu));
      return `<a href="#phong" class="${cur === 'phong' && !sub ? 'on' : ''}" data-navphong="1"><span class="ic">${IC.phong}</span>${p.name}<span class="navcar">${open ? '▾' : '▸'}</span></a>
        ${open ? `<div class="navsub">${rs.map((r) => { const n = roomBadge(r); return `<a href="#phong-${r.key}" class="${cur === 'phong' && sub === r.key ? 'on' : ''}"><span class="ic">${r.ic}</span>${esc(r.name.replace('Phòng ', ''))}${n ? `<span class="navn">${n}</span>` : ''}</a>`; }).join('')}</div>` : ''}`;
    }).join('');
    const d = S.data;
    const at = d && d._at ? new Date(d._at * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="mtop"><img src="${LOGO}" alt=""><b>Nội bộ Vườn Của Ngoại</b><div class="av" title="${esc(S.user.name)}">${esc(initials(S.user.name))}</div></div>
    <div class="shell">
      <aside class="side"><div class="brand"><img src="${LOGO}" alt="Vườn Của Ngoại"><small>Hệ thống nội bộ</small></div>
        <nav class="nav">${sideNav}</nav>
        <div class="me"><div class="av">${esc(initials(S.user.name))}</div><div>${esc(S.user.name)}<br><small style="opacity:.75">${esc(S.user.roleName)}</small><br><button id="out">Đăng xuất</button></div></div></aside>
      <main class="main">
        <div class="top"><h1>${title}</h1><div class="sync">${at ? 'Cập nhật ' + at : ''}<button id="rf">${S.loading ? 'Đang lấy…' : '↻ Làm mới'}</button></div></div>
        ${d && d._demo ? '<div class="banner">Đang xem bằng dữ liệu mẫu. Khi nối Google Sheets, số liệu thật sẽ hiện ở đây.</div>' : ''}
        ${d && d._stale ? `<div class="banner">Chưa lấy được dữ liệu mới (${esc(d._stale)}). Đang hiện bản gần nhất.</div>` : ''}
        ${S.err ? `<div class="msg err">${esc(S.err)}</div>` : ''}
        ${route() === 'quantri' ? obLine() : ''}
        ${S.user.noiquy && ['homnay', 'viec'].includes(route()) ? '<div class="banner"><b>Bạn chưa đọc nội quy của Vườn.</b> <a href="#noiquy">Mở ra đọc, khoảng 7 phút</a></div>' : ''}
        ${content}
        <p class="small muted monly" style="margin-top:22px;text-align:center"><button id="out2" class="btn ghost" style="min-height:0;padding:6px 14px;font-weight:500">Đăng xuất</button></p>
      </main>
      <nav class="tabbar">${nav}</nav></div>`;
  }

  /* Hàng chờ chung: lưu trên web trước, tự gửi về Google Sheets mỗi 10 phút. Dòng nhỏ báo còn bao nhiêu thay đổi chờ gửi. */
  function obLine() {
    const o = S.outbox; if (!o || !(o.rooms || []).length) return '';
    const hm = (t) => t ? new Date(t * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
    const L = o.last || {}, chi = S.user.role === 'chi', failed = o.failed || [];
    if (!o.pending && !failed.length && !(chi && L.err)) return '';
    let t = o.pending ? `Đã lưu trên web. ${o.pending} thay đổi chờ gửi về Google Sheets (tự gửi mỗi 10 phút; khoản tiền gửi ngay).` : 'Google Sheets đã khớp với web.';
    if (chi && L.at) t += ` Lần gửi gần nhất ${hm(L.at)}${L.err ? ', bị lỗi: ' + L.err : ''}.`;
    if (chi && o.stuck) t += ` Đang vướng: ${o.stuck}.`;
    const late = chi && o.pending && o.oldest && Date.now() / 1000 - o.oldest > (o.every || 1800) + 900;
    if (late) t += ` ⚠️ Đã quá ${Math.round((Date.now() / 1000 - o.oldest) / 60)} phút chưa tự gửi: lịch tự động (Cron Jobs trên Hostinger) có thể chưa chạy.`;
    const fl = chi && failed.length ? `<details style="margin-top:6px"><summary>${failed.length} thay đổi chưa gửi được, chị xem</summary><ul style="margin:6px 0 0;padding-left:18px">${failed.map((f) =>
      `<li>${esc(f.action)} ${esc(f.code || '')} · ${esc(f.by)} · ${hm(f.t)}: ${esc(f.err)} ${/^cl:/.test(f.id) ? '' : `<a href="#" data-obretry="${esc(f.id)}"${f.newer ? ' data-newer="1"' : ''}>Gửi lại</a> · `}<a href="#" data-obdrop="${esc(f.id)}">Bỏ</a></li>`).join('')}</ul>${failed.filter((f) => !/^cl:/.test(f.id) && !f.newer).length > 1 ? '<a href="#" data-obretry="*">Gửi lại tất cả</a>' : ''}</details>` : '';
    return `<div class="small muted" id="obLine" style="margin:0 0 12px">${esc(t)}${chi && o.pending ? ' <a href="#" id="obNow">Gửi ngay</a>' : ''}${chi ? ' · <a href="#quantri">Lịch sử</a>' : ''}${fl}</div>`;
  }
  document.addEventListener('click', async (e) => {
    const np = e.target.closest && e.target.closest('[data-navphong]');
    if (np) { if (e.target.closest('.navcar')) { e.preventDefault(); S.navPhong = !(S.navPhong !== undefined ? S.navPhong : route() === 'phong'); return render(); } S.navPhong = true; }
    const el = e.target; if (!el || !el.closest) return;
    if (el.id === 'obNow') { e.preventDefault(); if (el.dataset.busy) return; el.dataset.busy = 1;
      const n0 = (S.outbox || {}).pending || '', t0 = Date.now(), iv = setInterval(() => { el.textContent = `⏳ Đang gửi ${n0 ? n0 + ' thay đổi ' : ''}về Google Sheets… ${Math.round((Date.now() - t0) / 1000)} giây (thường 30–60 giây)`; }, 1000);
      el.textContent = 'Đang gửi về Google Sheets…';
      try { const j = await api('obSync', {}).finally(() => clearInterval(iv)); S.outbox = j.outbox; S.toast = 'Đã gửi ' + (j.result.n || 0) + ' thay đổi về Google Sheets'; render(); toast(); load(); }
      catch (err) { alertMsg(err.message); render(); } }
    const rt = el.closest('[data-obretry]');
    if (rt) { e.preventDefault(); if (rt.dataset.newer && !rt.dataset.sure) { rt.dataset.sure = 1; rt.textContent = 'Mã này đã có bản mới hơn ở Sheets. Bấm lần nữa để ghi đè'; return; }
      try { const j = await api('obRetry', { id: rt.dataset.obretry }); S.outbox = j.outbox; S.toast = 'Đã đưa ' + j.n + ' thay đổi về hàng chờ, bấm Gửi ngay để gửi liền'; render(); toast(); } catch (err) { alertMsg(err.message); }
      return; }
    const dr = el.closest('[data-obdrop]');
    if (dr) { e.preventDefault(); if (!dr.dataset.sure) { dr.dataset.sure = 1; dr.textContent = 'Bấm lần nữa để bỏ (không ghi vào Sheets)'; return; }
      try { const j = await api('obDrop', { id: dr.dataset.obdrop }); S.outbox = j.outbox; render(); } catch (err) { alertMsg(err.message); } }
  });

  function render() {
    // Chị dặn 17/12: bỏ trang Quét đơn riêng, quét mã nằm luôn trong Lịch khách. Link cũ #quet, #quet-MÃ chuyển sang #lich.
    if (/^#quet/.test(location.hash)) { const h = decodeURIComponent(location.hash.slice(1)).replace(/^quet-?/, ''); if (h) S.donAsk = h; S.calView = 'quay'; history.replaceState(null, '', '#lich'); }
    if (route() !== 'lich') camStop();
    if (!S.user) return renderLogin();
    if (!S.data) { $app.innerHTML = frame('Đang mở…', '<div class="empty">Đang lấy dữ liệu từ Google Sheets…</div>'); bindFrame(); return; }
    const p = pagesFor().find((x) => x.id === route()) || PAGES[0];
    // Khung Customer Sale đang mở: không vẽ lại trang (vẽ lại làm khung tải lại, nhảy về Hôm nay)
    const csf = document.querySelector('iframe.csframe');
    if (csf && csf.dataset.hash === location.hash && csf.isConnected) return;
    // Trong một phòng thì đầu trang ghi tên phòng (Phòng Sale…), không ghi "Các phòng"
    const rm = p.id === 'phong' && ROOMS.find((r) => r.key === location.hash.slice(1).split('-')[1]);
    $app.innerHTML = frame(rm ? `${rm.ic} ${esc(rm.name)}` : p.name, VIEWS[p.id]());
    bindFrame();
    (BIND[p.id] || (() => {}))();
  }

  function bindFrame() {
    const out = async () => { await api('logout', {}).catch(() => {}); S.user = null; renderLogin(); };
    ['out', 'out2'].forEach((id) => { const o = document.getElementById(id); if (o) o.onclick = out; });
    const r = document.getElementById('rf');
    if (r) r.onclick = () => load(true);
    document.querySelectorAll('[data-open]').forEach((el) => (el.onclick = (e) => { e.stopPropagation(); openEvent(el.dataset.open); }));
    document.querySelectorAll('[data-task]').forEach((li) => (li.onclick = (e) => { if (e.target.closest('.tstq')) return; openTask(li.dataset.task); }));
    document.querySelectorAll('[data-inc]').forEach((li) => (li.onclick = () => openInc(li.dataset.inc)));
    document.querySelectorAll('[data-sc]').forEach((b) => (b.onclick = () => runShortcut(b.dataset.sc)));
    document.querySelectorAll('[data-dec]').forEach((li) => (li.onclick = () => openDecide(li.dataset.dec)));
    document.querySelectorAll('[data-care]').forEach((li) => (li.onclick = (e) => { if (e.target.closest('a')) return; openCare(li.dataset.care); }));
    document.querySelectorAll('[data-leave]').forEach((li) => (li.onclick = () => openLeave(li.dataset.leave)));
    document.querySelectorAll('[data-req]').forEach((li) => (li.onclick = () => openReq(li.dataset.req)));
    document.querySelectorAll('[data-qx]').forEach((li) => (li.onclick = () => { if (li.dataset.qx) openQuickItem(li.dataset.qx); }));
    document.querySelectorAll('[data-nopfall]').forEach((b) => (b.onclick = () => { S.tcF = 'nopf'; S.tcMine = true; }));
    const hw = document.getElementById('hnWho'); if (hw) hw.onchange = () => { S.hnWho = hw.value; render(); };
    document.querySelectorAll('[data-aptab]').forEach((b) => (b.onclick = () => { S.apTab = b.dataset.aptab; render(); }));
    sxBind(document);
    document.querySelectorAll('[data-aproom]').forEach((b) => (b.onclick = () => { S.apRoom = b.dataset.aproom; render(); }));
  }

  /**
   * Lấy dữ liệu. mode: '' = bấm Làm mới (vẽ lại ngay), 'nav' = vừa chuyển trang (vẽ lại khi có số mới),
   * 'bg' = lấy ngầm, không vẽ lại (để trang không tự nhảy khi chị đang xem; số mới hiện ở lần chuyển trang tới).
   */
  async function load(force, mode) {
    mode = mode || '';
    S.loading = true; S.err = ''; if (S.data && !mode) render();
    let d = null;
    const before = S.data ? (S.data._at || 0) + '|' + JSON.stringify(S.outbox || {}) : '';
    try { const j = await api('data', null, force ? '&refresh=1' : ''); d = j.data; S.outbox = j.outbox || null; }
    catch (e) { S.err = mode === 'bg' ? '' : e.message; if (!S.data) S.data = {}; }
    // Máy chủ trả bản đang có ngay rồi lấy bản mới ngầm. Bản cũ hơn lần mình vừa ghi thì giữ số trên màn hình (đã sửa tại chỗ).
    const older = d && d._refreshing && S.data && S.wroteAt && (d._at || 0) * 1000 < S.wroteAt;
    const first = !S.data || !Object.keys(S.data).length;
    if (d && !older) S.data = d;
    S.loading = false; S.loadedAt = Date.now();
    const changed = before !== (S.data ? (S.data._at || 0) + '|' + JSON.stringify(S.outbox || {}) : '');
    if (!mode || first || (mode === 'nav' && changed)) render();
    clearTimeout(S.reloadT);
    if (d && d._refreshing && !force) { S.reloadN = (S.reloadN || 0) + 1; if (S.reloadN <= 6) S.reloadT = setTimeout(() => { if (!S.loading) load(false, 'bg'); }, 12000); }
    else S.reloadN = 0;
  }

  /* ---------- dữ liệu dẫn xuất ---------- */
  const D = {
    events() {
      const doan = (S.data.bookings || []).map((b) => ({ kind: 'doan', id: 'd:' + b['Booking ID'], d: pdate(b['Ngày trải nghiệm']), name: b['Khách / đoàn'], n: num(b['Tổng khách']), status: b['Tình trạng cọc'] || b['Giai đoạn'], raw: b }));
      const le = (S.data.walkins || []).map((w) => ({ kind: 'le', id: 'l:' + w['Mã đặt chỗ'], d: pdate(w['Ngày đến']), name: w['Họ tên'], n: num(w['Người lớn']) + num(w['Bé 3-12']) + num(w['Bé dưới 3']), status: w['Thanh toán'] || w['Trạng thái'], raw: w }));
      return doan.concat(le).sort((a, b) => (a.d || 0) - (b.d || 0) || (a.kind < b.kind ? -1 : 1));
    },
    between: (a, b) => D.events().filter((e) => { const k = days(e.d); return k !== null && k >= a && k <= b; }),
    tasks: () => (S.data.tasks || []).map(normTask),
    giao: () => D.tasks().filter((t) => t['Loại'] === 'Việc giao'),
    openTasks: () => D.giao().filter((t) => !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái'])),
    myTasks: () => D.openTasks().filter((t) => myDepts().length ? inMyDept(t) : (isMine(t['Người làm']) || t['Bộ phận'] === 'Quản lý')),
    myDaily: () => D.tasks().filter((t) => t['Loại'] === 'Hằng ngày' && (!myDepts().length || inMyDept(t))),
    careMonth: () => (S.data.care || []).filter((c) => { const d = pdate(c['Ngày follow tiếp']); if (!d) return /cần/i.test(c['Trạng thái follow-up']); const t = today(); return d.getFullYear() < t.getFullYear() || (d.getFullYear() === t.getFullYear() && d.getMonth() <= t.getMonth()); }),
    pipeOpen: () => (S.data.pipeline || []).filter((p) => p['Khách hàng'] && !/thắng|thua|mất|hủy|huỷ|hoàn tất|đã chốt/i.test(p['Giai đoạn'])),
    // Gọi tình trạng cùng tên với Phòng Sale (chị báo 23/12: Lịch khách ghi "Đã xác định nhu cầu", bên Sale lại là "Đã gửi chương trình")
    stage: (p) => ({ 'Mới': 'Chưa liên hệ', 'Đã liên hệ': 'Đang tư vấn', 'Đã xác định nhu cầu': 'Đã gửi chương trình', 'Đã thắng': 'Đồng ý đặt đoàn', 'Đã mất': 'Không tiếp tục' })[p['Giai đoạn']] || p['Giai đoạn'] || 'Chưa phân loại',
    stageIdx: (n) => { const i = ['Chưa liên hệ', 'Đang tư vấn', 'Đã gửi chương trình', 'Đã gửi báo giá', 'Đang thương lượng'].indexOf(n); return i < 0 ? 9 : i; },
    requests: () => (S.data.requests || []).filter((r) => r['Quyết định'] !== 'Đã xoá' && !isSua(r)).map((r) => ({ ...r, _st: reqStatus(r) })).reverse(),
    incidents: () => (S.data.incidents || []).slice().reverse(),
    incOpen: () => D.incidents().filter((x) => !/Đã xong/.test(x['Trạng thái'])),
    projects: () => (S.data.projects || []).filter((p) => !/hoàn thành|tạm dừng|hủy/i.test(p['Trạng thái kế hoạch'])),
  };

  const evLi = (e) => `<li class="click" data-open="${esc(e.id)}">${whenBox(e.d)}<div class="body">
      <div class="t">${e.kind === 'doan' ? '🚌 ' : '👨‍👩‍👧 '}${esc(e.name)}</div>
      <div class="s">${e.kind === 'doan' ? 'Đoàn' : 'Khách lẻ'} · <b>${e.n}</b> khách · ${esc(e.kind === 'doan' ? e.raw['Chương trình'] : e.raw['Gói'])}${e.kind === 'doan' && e.raw['Giờ đến'] ? ' · đến ' + esc(e.raw['Giờ đến']) : ''}</div>
      ${e.kind === 'doan' && e.raw['Yêu cầu riêng'] ? `<div class="s">⚠️ ${esc(e.raw['Yêu cầu riêng'])}</div>` : ''}
    </div>${chip(e.status)}</li>`;

  /* ---------- Việc: Bảng việc (hằng ngày · định kỳ · việc giao theo bộ phận) ---------- */
  const DEPTS_DEFAULT = ['Điều hành', 'Chăm vườn', 'Kho & mua hàng', 'Sale', 'Sản phẩm', 'Marketing', 'Quản lý'];
  /** Tab Bộ phận trong Task OS: tên bộ phận → người phụ trách, người cùng làm. */
  const deptTable = () => (S.data && S.data.depts) || [];
  const DEPT_LIST = () => { const a = deptTable().map((d) => d['Bộ phận']).filter(Boolean); return a.length ? a : DEPTS_DEFAULT; };
  const deptInfo = (name) => deptTable().find((d) => d['Bộ phận'] === name);
  const OLD_DEPT = { Operations: 'Điều hành', Sales: 'Sale', Product: 'Sản phẩm', Supply: 'Kho & mua hàng', Marketing: 'Marketing', Management: 'Quản lý', Training: 'Điều hành', 'Vận hành': 'Điều hành' };
  /** Tên nhân sự của bộ phận (cột Nhân sự; bảng cũ: Người phụ trách + Người cùng làm). */
  const deptPeople = (d) => d ? (d['Nhân sự'] || [d['Người phụ trách'], d['Người cùng làm']].filter(Boolean).join(', ')) : '';
  /** Bộ phận của tôi = theo vai trò + bộ phận có tên mình ở cột Nhân sự. Chị (rỗng) = tất cả. */
  const myDepts = () => {
    const role = (S.user && S.user.depts) || [];
    if (!role.length) return role;
    const byName = deptTable().filter((d) => deptPeople(d).split(/\s*,\s*/).some(isMine)).map((d) => d['Bộ phận']);
    return [...new Set(role.map((d) => OLD_DEPT[d] || d).concat(byName))];
  };
  const inMyDept = (t) => myDepts().includes(t['Bộ phận']) || isMine(t['Người làm']);
  /** Kỳ lặp tính bằng ngày; 'w' = trong tuần, 'm' = trong tháng, 'q' = trong quý; 0 = không đều (trước mỗi đoàn, chưa chốt). */
  function period(cyc) {
    const c = fold(cyc);
    if (/(truoc|sau) moi doan/.test(c) && !/hang /.test(c)) return 0; // chỉ theo đoàn, xem cycDoan()
    if (/hang ngay/.test(c)) return 1;
    const m = c.match(/(\d)\s*[–-]?\s*(\d)?\s*ngay/); if (m) return +(m[2] || m[1]);
    if (/hai tuan/.test(c)) return 14;
    if (/hang tuan|cuoi tuan/.test(c)) return 'w';
    if (/hang quy|3 thang/.test(c)) return 'q';
    if (/6 thang/.test(c)) return 182;
    if (/hang thang/.test(c)) return 'm';
    if (/hai lan\/nam/.test(c)) return 182;
    if (/hang nam/.test(c)) return 365;
    return 0;
  }
  /** Thứ hẹn trong ngoặc của cột Chu kỳ: "Hằng tuần (thứ Năm, trễ nhất thứ Sáu)" → [4, 5]; Chủ nhật = 7. */
  const DOW = { hai: 1, ba: 2, tu: 3, nam: 4, sau: 5, bay: 6 };
  const cycIn = (c) => (fold(c).match(/\(([^)]*)\)/) || [])[1] || '';
  const cycDays = (c) => cycIn(c).split(/,| va /).map((x) => { x = x.trim(); if (/chu nhat/.test(x)) return 7; const m = x.match(/(?:^|thu )(hai|ba|tu|nam|sau|bay)$/); return m ? DOW[m[1]] : 0; }).filter(Boolean);
  const REC0 = new Date(2026, 11, 24), BLK0 = new Date(2026, 11, 21), dowOf = (d) => d.getDay() || 7;
  const dayN = (a, b) => Math.round((a - b) / 864e5), addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  /** Việc gắn với đoàn: "Trước mỗi đoàn trường (2 ngày)" (không ghi số thì trước 1 ngày), "Sau mỗi đoàn trường" (ngay ngày đoàn tới). null = không gắn. */
  const cycDoan = (c) => { const f = fold(c); return /truoc moi doan/.test(f) ? { k: 'truoc', n: +((f.match(/truoc moi doan[^(,]*\((\d+) ngay/) || [])[1] || 1) } : /sau moi doan/.test(f) ? { k: 'sau', n: 0 } : null; };
  /** Ngày d phải làm vì có đoàn: theo cycDoan, hoặc chữ "ngày có đoàn" trong ngoặc. Ngày có đoàn do máy chủ gửi, không kèm tên khách. */
  const doanDay = (c, d) => { const g = cycDoan(c); return (!!g || /co doan/.test(cycIn(c))) && (S.data && S.data.doan || []).includes(isoOf(addD(d, g ? g.n : 0))); };
  /** Lần hẹn theo đoàn gần nhất tính tới hôm nay; trễ thì còn nhắc tới ngày đoàn tới (việc trước đoàn) hoặc hai ngày sau (việc sau đoàn). */
  const nearDoan = (t) => { const c = t['Chu kỳ'], g = cycDoan(c), back = g ? g.n || 2 : 0; if (t['Loại'] === 'Việc giao') return null; for (let i = 0; i <= back; i++) { const x = addD(today(), -i); if (doanDay(c, x)) return x; } return null; };
  /** Việc lặp lại có hẹn làm đúng ngày d không (giống kp_plan ở app/kpi.php). */
  function planned(t, d) {
    const c = t['Chu kỳ'], p = period(c), ds = cycDays(c), inn = cycIn(c);
    if (t['Loại'] === 'Việc giao') return false;
    if (doanDay(c, d)) return true;
    if (!p) return false;
    if (typeof p === 'number' && p <= 3) return !ds.length || ds.includes(dowOf(d));
    // "Hằng tháng (ngày 15)", "Hằng quý (đầu quý, ngày 15)": hẹn theo ngày lịch, tháng thiếu ngày thì làm ngày cuối tháng
    const nd = (inn.match(/(?:^|, *)ngay (\d{1,2})/) || [])[1];
    if (nd && (p === 'm' || p === 'q')) {
      if (d.getDate() !== Math.min(+nd, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())) return false;
      return p === 'm' || d.getMonth() % 3 === (/dau quy/.test(inn) ? 0 : /giua quy/.test(inn) ? 1 : 2);
    }
    if (!ds.includes(dowOf(d))) return false;
    if (p === 'w') return true;
    if (p === 14) return ((dayN(d, BLK0) % 14) + 14) % 14 >= 7;
    const w = inn.match(/tuan (\d)/); if (!w || Math.ceil(d.getDate() / 7) !== +w[1]) return false;
    if (p === 'm') return true;
    if (p === 182 || p === 365) return ((inn.match(/thang ([\d, va]+)/) || [])[1] || '').split(/\D+/).filter(Boolean).map(Number).includes(d.getMonth() + 1);
    const q = /dau quy/.test(inn) ? 0 : /giua quy/.test(inn) ? 1 : /cuoi quy/.test(inn) ? 2 : -1;
    return p === 'q' && d.getMonth() % 3 === q;
  }
  /** Ngày hẹn gần nhất trong kỳ này đã qua mà chưa làm, để nhắc tiếp; không có thì null. */
  function missed(t) {
    if (t['Loại'] === 'Việc giao' || t._done || planned(t, today())) return null;
    const p = period(t['Chu kỳ']), d = today(); if (p === 1) return null; const nd = nearDoan(t);
    const born = /giao việc$/.test(t['Cập nhật lúc'] || '') ? pdate(t['Cập nhật lúc']) : null; // việc mới giao không nhắc ngày hẹn trước lúc giao
    const back = p === 'w' || p === 14 ? dowOf(d) - 1 : p === 'm' ? d.getDate() - 1 : p === 'q' ? 91 : p === 182 || p === 365 ? 30 : 0;
    if (!p) return nd && nd >= REC0 && !(born && nd < born) ? nd : null;
    for (let i = 1; i <= back; i++) { const x = addD(d, -i); if (x < REC0 || (born && x < born) || (p === 'q' && Math.floor(x.getMonth() / 3) !== Math.floor(d.getMonth() / 3))) return null; if (planned(t, x)) return x; }
    return null;
  }
  /** Khung giờ (chị dặn 23/12): tên việc bắt đầu bằng giờ "08:00 Checklist mở cửa" thì tách ra cột giờ và xếp theo giờ. */
  const taskHour = (t) => { const m = String(t['Công việc'] || '').match(/^\s*(\d{1,2})[:hg](\d{2})\s*[·:\-–]?\s+(.+)$/s); return m && +m[1] < 24 ? { h: m[1].padStart(2, '0') + ':' + m[2], n: m[3].replace(/(\/\s*)\d{1,2}[:hg]\d{2}\s+/, '$1') } : null; };
  /** 30/12 chị dặn: Hằng ngày chỉ gồm việc ngày nào cũng làm; việc theo tuần nằm ở Trong tuần, người làm tự xếp ngày, xong trong tuần là đạt. */
  const everyDay = (c) => { const p = period(c); return typeof p === 'number' && p >= 1 && p <= 3 && !cycDays(c).length; };
  const forToday = (t) => t['Loại'] !== 'Việc giao' && t['Trạng thái'] !== 'Tạm cất' && everyDay(t['Chu kỳ']);
  /** Số lần phải làm mỗi kỳ của việc tuần tự chọn ngày (giống kp_flex ở app/kpi.php); 0 = không phải loại này. */
  const flexN = (c) => { const p = period(c); return p === 'w' || p === 14 ? 1 : p === 1 && !/co doan/.test(cycIn(c)) && !cycDoan(c) ? cycDays(c).length : 0; };
  const monOf = (d) => addD(d, 1 - dowOf(d));
  /** Số ngày đã báo xong trong tuần bắt đầu từ thứ Hai mon. */
  const wkDone = (t, mon) => [...repDays(t)].filter((x) => x >= +mon && x <= +addD(mon, 6)).length;
  /** Việc của mục Trong tuần: việc tuần, vài lần một tuần, hai tuần (đúng tuần làm), và việc tháng, quý, theo đoàn hẹn trong tuần này hoặc còn sót. */
  const forWeek = (t) => {
    const c = t['Chu kỳ'], p = period(c); if (t['Loại'] === 'Việc giao' || t['Trạng thái'] === 'Tạm cất' || everyDay(c)) return false;
    if (p !== 14 && flexN(c)) return true;
    return planned(t, today()) || !!missed(t) || (p !== 0 && p !== 1 && [...Array(7)].some((_, i) => planned(t, addD(monOf(today()), i))));
  };
  /** Chu kỳ hiện ở danh sách: việc tuần không ghi thứ, việc nhiều lần một tuần ghi đã làm mấy lần. */
  const cycRow = (t) => { const c = t['Chu kỳ'], n = flexN(c); return !n ? cycShow(c) : n > 1 ? `${n} lần một tuần, đã làm ${Math.min(n, wkDone(t, monOf(today())))}/${n}` : String(c).replace(/\s*\([^)]*\)/, ''); };
  /** Nhắc ngày hẹn chỉ còn cho việc theo đoàn và việc tháng, quý sót từ tuần trước. */
  const lateDay = (t) => { const m = missed(t); return m && (doanDay(t['Chu kỳ'], m) || m < monOf(today())) ? m : null; };
  function doneNow(t) {
    if (t['Loại'] === 'Việc giao') return /Hoàn thành/.test(t['Trạng thái']);
    const last = t._last, p = period(t['Chu kỳ']), d = today();
    const near = nearDoan(t); if (near && (!p || +near === +d)) return !!last && last >= near;
    if (!last || !p) return false;
    const n = flexN(t['Chu kỳ']); if (n > 1) return wkDone(t, monOf(d)) >= n;
    if (p === 'q') return Math.floor(last.getMonth() / 3) === Math.floor(d.getMonth() / 3) && last.getFullYear() === d.getFullYear();
    if (p === 'm') return last.getMonth() === d.getMonth() && last.getFullYear() === d.getFullYear();
    if (p === 'w') { const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return last >= mon; }
    if ((p === 182 || p === 365) && cycDays(t['Chu kỳ']).length) return last.getFullYear() === d.getFullYear() && (p === 365 || (last.getMonth() < 6) === (d.getMonth() < 6));
    if (p === 14 && cycDays(t['Chu kỳ']).length) return last >= addD(BLK0, Math.floor(dayN(d, BLK0) / 14) * 14);
    return (d - last) / 864e5 < p;
  }
  /** Ngày báo xong gần nhất của việc lặp lại. Sửa tên, đổi người làm cũng ghi "Cập nhật lúc" nhưng không phải báo xong. */
  const repDay = (t) => pdate(/· .*(sửa|giao|tạo|chia lại)/.test(t['Cập nhật lúc'] || '') ? String(t['Báo cáo kết quả'] || '').split('\n')[0] : t['Cập nhật lúc']);
  function normTask(t) {
    if (!t['Mã'] && t['Mã công việc']) {
      t = { 'Mã': t['Mã công việc'], 'Loại': 'Việc giao', 'Bộ phận': OLD_DEPT[t['Nhóm công việc']] || 'Điều hành', 'Công việc': t['Công việc'], 'Kết quả cần đạt': t['Kết quả cần đạt'],
        'Người làm': t['Người phụ trách'], 'Trạng thái': t['Trạng thái'], 'Chu kỳ': '', 'Hạn': t['Deadline'], 'Báo cáo kết quả': t['Báo cáo kết quả'],
        'Bằng chứng': t['Hình ảnh / bằng chứng'], 'Cập nhật lúc': t['Cập nhật lúc'], _row: t._row, _old: true };
    }
    if (t['Bộ phận'] === 'Vận hành') t = { ...t, 'Bộ phận': 'Điều hành' };
    const o = { ...t, _d: pdate(t['Hạn']), _last: t['Loại'] !== 'Việc giao' ? repDay(t) : null };
    o._done = doneNow(o);
    return o;
  }
  const ddmm = (d) => d ? `${d.getDate()}/${d.getMonth() + 1}` : '';
  function dueBox(t) {
    if (t['Loại'] !== 'Việc giao') {
      const p = period(t['Chu kỳ']);
      const st = t._done ? '<span class="chip green">✓ Đã xong</span>' : p ? '<span class="chip amber">Chưa làm</span>' : '';
      return `<div class="due">${st}<span class="small muted">${esc(cycShow(t['Chu kỳ']))}</span>${t._last ? `<span class="small muted">lần cuối ${ddmm(t._last)}</span>` : ''}</div>`;
    }
    const open = !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái']);
    const late = open && t._d && days(t._d) < 0;
    return `<div class="due">${chip(late ? 'Trễ hạn' : t['Trạng thái'])}${t._d ? `<b class="${late ? 'late' : ''}">${ddmm(t._d)}</b><span class="small muted">${open ? rel(t._d) : ''}</span>` : '<span class="small muted">chưa có hạn</span>'}</div>`;
  }
  const taskLi = (t) => `<li class="click task${inFocus(t['Mã dự án']) ? ' focus' : ''}" data-task="${esc(t['Mã'])}"><div class="body">
      <div class="t">${inFocus(t['Mã dự án']) ? '<span class="tstar" title="Việc thuộc trọng tâm chị đánh dấu">★</span> ' : ''}${t['Loại khách'] ? `<span class="ckind k-${{ 'Đoàn trường': 'tr', 'Đoàn khách': 'dk', 'Khách lẻ': 'le' }[t['Loại khách']] || 'x'}">${esc(t['Loại khách'])}</span> ` : ''}${(String(t['Ghi chú'] || '').match(/(^|\n)Bên ngoài:\s*([^\n]*)/) || [])[2] !== undefined ? `<span class="chip amber" title="Việc chờ bên ngoài">⏳ ${esc(String(t['Ghi chú']).match(/(^|\n)Bên ngoài:\s*([^\n]*)/)[2].slice(0, 30))}</span> ` : ''}${esc(t['Công việc'])}</div>
      <div class="s">${esc(t['Người làm'] || '')}${t['Người làm'] && t['Kết quả cần đạt'] ? ' · ' : ''}${t['Kết quả cần đạt'] ? '🎯 ' + esc(String(t['Kết quả cần đạt']).slice(0, 90)) : ''}${t['Trạng thái'] === 'Chờ duyệt' ? ' · <i>chờ chị duyệt</i>' : ''}</div>
    </div>${tstQuick(t)}${dueBox(t)}</li>`;
  // 19/12: đổi tình trạng việc ngay trong danh sách (việc giao, của bộ phận mình); bấm vào việc để báo cáo kèm ảnh, file
  const TST = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại'];
  // 19/12 chị dặn: chỉ chị hoặc Vận hành thấy và được chọn "Đã hủy"
  const canCancel = () => S.user && (S.user.role === 'chi' || can('phong_vanhanh'));
  const tstQuick = (t) => {
    if (t['Loại'] !== 'Việc giao' || t._old || t['Trạng thái'] === 'Chờ duyệt') return '';
    const full = can('viec_sua_khac') || inMyDept(t);
    if (!full && !canCancel()) return '';
    let opts = full ? TST.concat(canCancel() ? ['Đã hủy'] : []) : ['Đã hủy'];
    if (!opts.includes(t['Trạng thái'])) opts = [t['Trạng thái']].concat(opts);
    return `<select class="tstq" data-tst="${esc(t['Mã'])}" aria-label="Tình trạng việc">${opts.map((x) => `<option ${x === t['Trạng thái'] ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  };
  /** Việc đã nộp (Hôm nay): hiện báo cáo, ảnh/file và 2 nút Duyệt / Làm lại ngay trên thẻ (chạy thử 19/12). */
  const checkLi = (t) => {
    const r = repOf(t), files = (String(t['Bằng chứng'] || '').match(/https?:\/\/\S+/g) || []).slice(0, 6);
    return `<li class="task" style="display:block"><div class="body click" data-task="${esc(t['Mã'])}"><div class="t">${esc(t['Công việc'])} <span class="small muted">${esc(t['Mã'])} · ${esc(t['Bộ phận'] || '')}</span></div>
      <div class="s">${esc(t['Người làm'] || '')}${t['Kết quả cần đạt'] ? ' · 🎯 ' + esc(String(t['Kết quả cần đạt']).slice(0, 90)) : ''}</div></div>
      <div class="msg" style="margin:6px 0">${r.r.length ? r.r.slice(0, 3).map((x) => esc(x)).join('<br>') : `<span class="muted">Đã báo xong${r.nf ? '' : ', chưa có hình'}</span>`}
        ${files.length ? '<div style="margin-top:4px">' + files.map((u, i) => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Ảnh ${i + 1}" style="height:64px;border-radius:8px;margin-right:4px;object-fit:cover"></a>` : `<a href="${esc(u)}" target="_blank" rel="noopener">📎 file ${i + 1}</a> `).join('') + '</div>' : r.nf ? `<div class="small muted">${r.nf} file đính kèm · bấm vào việc để xem</div>` : ''}</div>
      <div class="row" style="gap:6px"><button class="btn" data-ckok="${esc(t['Mã'])}">✓ Duyệt · Hoàn thành</button><button class="btn ghost" data-ckredo="${esc(t['Mã'])}">↩ Làm lại</button></div></li>`;
  };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('[data-ckok],[data-ckredo]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const code = b.dataset.ckok || b.dataset.ckredo, ok = !!b.dataset.ckok;
    b.closest('li').querySelectorAll('button').forEach((x) => (x.disabled = true)); b.textContent = '⏳ Đang lưu…';
    try { await taskQuickStatus(code, ok ? 'Hoàn thành' : 'Cần làm lại'); S.toast = ok ? 'Đã duyệt ' + code : 'Đã trả ' + code + ' về làm lại'; toast(); render(); }
    catch (err) { alertMsg(err.message); render(); }
  }, true);
  async function taskQuickStatus(code, status) {
    const t = D.tasks().find((x) => x['Mã'] === code); if (!t) throw new Error('Không thấy việc ' + code + ' trên web, tải lại trang');
    await api('task', { row: t._row, code, status });
    const raw = (S.data.tasks || []).find((x) => x['Mã'] === code); if (raw) raw['Trạng thái'] = status;
    S.wroteAt = Date.now();
  }
  document.addEventListener('change', async (e) => {
    const sel = e.target.closest('select.tstq'); if (!sel) return;
    if (sel.value === 'Đã hủy' && !(await askOk('Hủy việc này? Việc sẽ không còn trong danh sách cần làm.', 'Hủy việc'))) { render(); return; }
    sel.disabled = true;
    try { await taskQuickStatus(sel.dataset.tst, sel.value); S.toast = 'Đã đổi sang "' + sel.value + '"'; toast(); render(); }
    catch (err) { S.toast = (S.toastBad = 1, err.message); toast(); render(); }
  });
  document.addEventListener('click', (e) => { if (e.target.closest('select.tstq')) e.stopPropagation(); }, true);
  // Trang phòng trong khung (assets/vtask.js) nhờ mở hộp báo cáo việc hoặc đổi tình trạng
  window.addEventListener('message', async (e) => {
    if (e.origin !== location.origin || !e.data || !e.data.vtask || !S.user) return;
    const { vtask, code, status, id } = e.data, reply = (o) => { try { e.source.postMessage(Object.assign({ vtaskAck: id }, o), location.origin); } catch (_) {} };
    if (vtask === 'open') {
      if (!D.tasks().some((x) => x['Mã'] === code)) await load(false, 'bg');
      if (D.tasks().some((x) => x['Mã'] === code)) openTask(code); else { S.toast = 'Việc ' + code + ' chưa có trên web, chờ ít phút rồi thử lại'; toast(); }
      return;
    }
    if (vtask === 'status') {
      try { if (!D.tasks().some((x) => x['Mã'] === code)) await load(false, 'bg'); await taskQuickStatus(code, status); reply({ ok: true }); }
      catch (err) { reply({ ok: false, error: err.message }); }
    }
  });
  /** Hạn chót: việc giao lấy cột Hạn; việc lặp lại là ngày cuối của kỳ hiện tại. */
  function deadline(t) {
    if (t['Loại'] === 'Việc giao') return t._d;
    const p = period(t['Chu kỳ']), d = today();
    if (!p) return null;
    if (p === 'w') { const e = new Date(d); e.setDate(d.getDate() + (7 - d.getDay()) % 7); return e; }
    if (p === 'm') return new Date(d.getFullYear(), d.getMonth() + 1, 0);
    if (p === 'q') return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 0);
    if (t._last && !t._done) return d;
    if (t._last) { const e = new Date(t._last); e.setHours(0, 0, 0, 0); e.setDate(e.getDate() + p); return e; }
    return d;
  }
  function deadlineCell(t) {
    const dl = deadline(t);
    if (!dl) return `<td class="dl"><span class="small muted">${t['Loại'] === 'Việc giao' ? 'chưa có hạn' : esc(cycShow(t['Chu kỳ']))}</span></td>`;
    const late = days(dl) < 0;
    return `<td class="dl"><b class="${late ? 'late' : ''}">${WD[dl.getDay()]} ${ddmm(dl)}</b><span class="small muted">${late ? 'trễ ' + -days(dl) + ' ngày' : rel(dl)}</span></td>`;
  }
  const taskTr = (t) => {
    const late = t['Loại'] === 'Việc giao' && t._d && days(t._d) < 0;
    const ck = checksOf(t['Ghi chú']).items, nd = ck.filter((x) => x.done).length;
    return `<tr class="click${ck.length ? ' combo' : ''}" data-task="${esc(t['Mã'])}"><td><div class="t">${esc(t['Công việc'])}${ck.length ? ` <span class="ckp${nd === ck.length ? ' ok' : ''}">☑ ${nd}/${ck.length}</span>` : ''}</div>${t['Kết quả cần đạt'] ? `<div class="small muted">🎯 ${esc(String(t['Kết quả cần đạt']).slice(0, 90))}</div>` : ''}</td>
      <td class="who">${esc(t['Người làm'] || '')}</td>${deadlineCell(t)}<td class="st">${tstQuick(t) ? tstQuick(t) + (late ? ' ' + chip('Trễ hạn') : '') : t['Loại'] === 'Việc giao' ? chip(late ? 'Trễ hạn' : t['Trạng thái']) : chip(t['Trạng thái'] === 'Chờ duyệt' ? 'Chờ duyệt' : 'Chưa làm')}</td></tr>`;
  };
  /** 19/12 chị dặn: danh sách mọi việc giao, kể cả đã làm, để kiểm người làm có báo cáo không. */
  const repOf = (t) => {
    const r = String(t['Báo cáo kết quả'] || '').split('\n').filter((x) => x.trim()), f = String(t['Bằng chứng'] || '').trim();
    const nf = f ? (f.match(/https?:\/\//g) || []).length || (+(f.match(/(\d+) file/) || [])[1] || 1) : 0;
    return { r, nf, has: !!(r.length || nf) };
  };
  /* ---------- Việc đã làm (chị duyệt 22/12): ảnh báo cáo, ai làm, lúc nào, coi lại Đạt / Làm lại ---------- */
  const vxCho = (x) => !x.minh && !x.qua && (x.moi || !(x.xem || []).length);
  const vxAnh = (u, i) => { const m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*?id=)([\w-]{15,})/.exec(u), src = m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w500` : /\.(jpe?g|png|webp|gif)(\?|$)/i.test(u) ? u : '';
    return `<a class="vx-a" href="${esc(u)}" target="_blank" rel="noopener">${src ? `<img src="${esc(src)}" alt="Ảnh ${i + 1}" loading="lazy" data-vximg>` : ''}<span${src ? ' hidden' : ''}>📎 file ${i + 1}</span></a>`; };
  const vxLi = (x) => { const r = (x.xem || [])[(x.xem || []).length - 1], cho = vxCho(x), n = (x.xem || []).filter((k) => !k.ok).length;
    return `<li class="vx"><div class="vx-h"><div><b>${esc(x.ten)}</b><div class="small muted">${esc([x.by || x.lam || 'chưa rõ ai', x.at.slice(11) !== '00:00' ? x.at.slice(11) : '', x.bp, x.loai].filter(Boolean).join(' · '))}</div></div>${chip(cho ? 'Chờ coi lại' : !r ? (x.minh && !x.qua ? 'Chờ người khác coi' : 'Đã xong') : x.moi ? 'Chờ người khác coi' : r.ok ? 'Đạt' : 'Cần làm lại')}</div>
      ${x.can ? `<div class="small">🎯 ${esc(x.can.slice(0, 160))}</div>` : ''}<div class="vx-r">${x.rep ? esc(x.rep).replace(/\n/g, '<br>') : '<span class="muted">Đã báo xong, không ghi thêm</span>'}</div>
      ${x.anh.length ? `<div class="vx-g">${x.anh.slice(0, 20).map(vxAnh).join('')}</div>` : ''}${x.cho ? `<div class="small muted">${x.cho} ảnh, file đang gửi lên Drive, vài phút nữa sẽ hiện</div>` : x.anh.length ? '' : '<div class="small muted">Chưa có hình</div>'}
      ${(x.them || []).map((m) => `<div class="small muted">📷 ${esc(m.by)} bổ sung ${m.n} hình lúc ${esc(m.at.slice(8, 10) + '/' + m.at.slice(5, 7) + ' ' + m.at.slice(11))}</div>`).join('')}
      ${r ? `<div class="small muted">${r.ok ? '✓' : '↩'} ${esc(r.by)} coi lúc ${esc(r.at.slice(8, 10) + '/' + r.at.slice(5, 7) + ' ' + r.at.slice(11))}${r.why ? ': ' + esc(r.why) : ''}${r.viec ? ' · đã tạo ' + esc(r.viec) : ''}${n > 1 ? ' · trả lại ' + n + ' lần' : ''}</div>` : ''}
      ${cho && can('viec_kiem') ? `<div class="vx-b"><button class="btn" data-vxok="${esc(x.id)}">✓ Đạt</button><input data-vxw aria-label="Chỗ cần làm lại" placeholder="Chưa đạt thì ghi chỗ cần làm lại"><button class="btn ghost" data-vxno="${esc(x.id)}">↩ Làm lại</button></div>` : ''}</li>`; };
  function vxView() {
    if (!S.vx) return `<div class="card"><p class="muted">${S.vxErr ? esc(S.vxErr) : 'Đang lấy việc đã làm…'}</p></div>`;
    const F = S.vxF || 'cho', G = { cho: ['Chờ coi lại', vxCho], dat: ['Đạt', (x) => !vxCho(x) && !x.moi && (x.xem.slice(-1)[0] || {}).ok], lai: ['Làm lại', (x) => !x.moi && x.xem.length && !x.xem.slice(-1)[0].ok], het: ['Tất cả', () => true] };
    const who = [...new Set(S.vx.map((x) => x.by || x.lam).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), L = S.vx.filter((x) => G[F][1](x) && (!S.vxW || (x.by || x.lam) === S.vxW)).slice(0, 150);
    const days = [...new Set(L.map((x) => x.at.slice(0, 10)))], thu = (d) => d === isoOf(today()) ? 'Hôm nay' : new Date(d + 'T00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });
    return `<div class="row" style="gap:8px;margin-bottom:10px;align-items:center"><div class="seg">${Object.entries(G).map(([k, [n, f]]) => `<button data-vxf="${k}" class="${F === k ? 'on' : ''}">${n} <b class="cnt">${S.vx.filter(f).length}</b></button>`).join('')}</div>
      <select id="vxw" style="width:auto" aria-label="Người làm"><option value="">Mọi người</option>${who.map((w) => `<option ${S.vxW === w ? 'selected' : ''}>${esc(w)}</option>`).join('')}</select></div>
      ${days.map((d) => `<div class="card" style="margin-bottom:12px"><h2>${esc(thu(d))}</h2><ul class="vxl">${L.filter((x) => x.at.slice(0, 10) === d).map(vxLi).join('')}</ul></div>`).join('') || `<div class="card"><div class="empty">${F === 'cho' ? 'Không còn việc nào chờ coi lại. 👏' : 'Chưa có việc nào.'}</div></div>`}`;
  }
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  async function vxLoad() { if (S.vxBusy) return; S.vxBusy = 1; try { S.vx = (await api('viecXong')).list; S.vxErr = ''; } catch (e) { S.vxErr = e.message; } S.vxAt = Date.now(); S.vxBusy = 0; if (location.hash.slice(1) === 'viec') render(); }
  function vxBind() {
    if (!can('viec_kiem') && !can('viec_all')) return;
    if (!S.vxAt || Date.now() - S.vxAt > 60000 || (S.wroteAt || 0) > S.vxAt) { S.vxAt = Date.now(); vxLoad(); }
    document.querySelectorAll('[data-vxf]').forEach((b) => (b.onclick = () => { S.vxF = b.dataset.vxf; render(); }));
    const w = document.getElementById('vxw'); if (w) w.onchange = () => { S.vxW = w.value; render(); };
    document.querySelectorAll('[data-vximg]').forEach((i) => (i.onerror = () => { i.nextElementSibling.hidden = false; i.remove(); }));
    document.querySelectorAll('[data-vxok],[data-vxno]').forEach((b) => (b.onclick = async () => {
      const good = b.dataset.vxok !== undefined, box = b.closest('.vx-b'), inp = box.querySelector('[data-vxw]'), why = inp.value.trim();
      if (!good && !why) { inp.focus(); inp.placeholder = 'Ghi chỗ cần làm lại rồi bấm Làm lại'; return; }
      box.querySelectorAll('button').forEach((x) => (x.disabled = true));
      try { const j = await api('viecXem', { id: b.dataset.vxok || b.dataset.vxno, good, why: good ? '' : why }); S.vx = j.list; S.vxAt = Date.now() + 1; S.toast = good ? 'Đã ghi Đạt' : 'Đã trả về làm lại'; toast(); render(); load(); }
      catch (e) { box.querySelectorAll('button').forEach((x) => (x.disabled = false)); alertMsg(e.message); }
    }));
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-vxmo]')) S.taskKind = 'xong'; }, true);
  function taskAllList(giao) {
    const F = S.taskAllF || 'all';
    const grp = { all: () => true, xong: (t) => /Hoàn thành/.test(t['Trạng thái']), thieu: (t) => /Hoàn thành|Chờ kiểm tra/.test(t['Trạng thái']) && !repOf(t).nf && !/^chị /i.test(t['Người làm'] || ''),
      mo: (t) => !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái']), huy: (t) => /Đã hủy|Tạm cất/.test(t['Trạng thái']) };
    const segs = [['all', 'Tất cả'], ['mo', 'Chưa xong'], ['xong', 'Đã xong'], ['thieu', '📷 Đã báo, chưa có hình'], ['huy', 'Đã hủy']];
    const upd = (t) => pdate(String(t['Cập nhật lúc'] || '').split(' · ')[0]) || t._d || 0;
    const ts = giao.filter(grp[F]).sort((a, b) => upd(b) - upd(a));
    const row = (t) => { const o = repOf(t), done = /Hoàn thành|Chờ kiểm tra/.test(t['Trạng thái']);
      const rc = o.has ? `<span class="rep ok">✓ ${o.r.length ? esc(o.r[0].replace(/^[^:]*:\s*/, '').slice(0, 60)) : 'có file'}</span>${o.nf ? ` <span class="small muted">📎 ${o.nf}</span>` : ''}${o.r.length > 1 ? ` <span class="small muted">· ${o.r.length} lần</span>` : ''}`
        : `<span class="rep ${done ? 'ok' : 'na'}">${done ? '✓ Đã báo xong' : '—'}</span>${done ? ' <span class="small muted">chưa có hình</span>' : ''}`;
      return `<tr class="click" data-task="${esc(t['Mã'])}"><td><div class="t">${esc(t['Công việc'])}</div><div class="small muted">${esc([t['Mã'], taskGroup(t)].filter(Boolean).join(' · '))}</div></td>
        <td class="who">${esc(t['Người làm'] || '')}</td><td class="dl">${t._d ? `<b>${ddmm(t._d)}</b>` : '<span class="small muted">—</span>'}${t['Cập nhật lúc'] ? `<span class="small muted">sửa ${esc(String(t['Cập nhật lúc']).split(' · ')[0])}</span>` : ''}</td>
        <td class="st">${tstQuick(t) || chip(t['Trạng thái'] || 'Chưa làm')}</td><td class="rp">${rc}</td></tr>`; };
    return `<div class="dtabs" style="margin-bottom:10px">${segs.map(([k, l]) => `<button class="chipb ${F === k ? 'on' : ''}" data-taf="${k}">${l} · ${giao.filter(grp[k]).length}</button>`).join('')}</div>
      ${ts.length ? `<div class="card"><div class="tscroll"><table class="ttable tall"><thead><tr><th>Công việc</th><th>Người làm</th><th>Hạn · sửa lúc</th><th>Trạng thái</th><th>Báo cáo</th></tr></thead><tbody>${ts.slice(0, 300).map(row).join('')}</tbody></table></div>${ts.length > 300 ? `<div class="small muted">Hiện 300 việc mới nhất trong ${ts.length}.</div>` : ''}</div>` : '<div class="card"><div class="empty">Không có việc nào ở mục này.</div></div>'}`;
  }
  /** Bảng theo bộ phận: Công việc · Người làm · Hạn chót · Trạng thái. */
  function taskTable(ts, empty) {
    const g = byDept(ts.slice().sort((a, b) => (deadline(a) || 9e15) - (deadline(b) || 9e15)));
    return g.map(([d, a]) => `<div class="card" style="margin-bottom:14px">${groupHead(d, a)}
      <div class="tscroll"><table class="ttable"><thead><tr><th>Công việc</th><th>Người làm</th><th>Hạn chót</th><th>Trạng thái</th></tr></thead><tbody>${a.map(taskTr).join('')}</tbody></table></div></div>`).join('')
      || `<div class="card"><div class="empty">${empty}</div></div>`;
  }
  /* ---------- KPI tự tính (chị dặn 23/12), máy chủ tính ở app/kpi.php ---------- */
  const KP_R = { bo: 'Không báo cáo', tre: 'Nộp trễ', lai: 'Bị trả làm lại', dat: 'Đúng hẹn' };
  const KP_DAT = 80; // từ 80% trở lên là đạt
  const kpDat = (n) => n === null ? '<span class="chip">Chưa chấm</span>' : n >= KP_DAT ? '<span class="chip green">Đạt</span>' : '<span class="chip red">Chưa đạt</span>';
  const kpBar = (n) => n === null ? '–' : `<div class="kp-r"><b>${n}%</b><i><em class="${n >= KP_DAT ? 'green' : 'red'}" style="width:${n}%"></em></i></div>`;
  /** Tên người này trong cột Người làm: tài khoản "Duy Lê" mà bảng Bộ phận ghi "Duy" thì là "Duy"; đã có đúng họ tên ("Duy Huỳnh") thì giữ. */
  const taskName = (p) => { const W = uniqWho(deptTable().flatMap((d) => whoList(deptPeople(d)))), w = String(p || '').trim().split(/\s+/);
    return W.some((y) => fold(y) === fold(p)) || w.length < 2 ? p : W.find((y) => fold(y) === fold(w[0])) || W.find((y) => pkey(y) === pkey(p)) || p; };
  /** Lượt đã báo cáo trên lượt tới hẹn trong tuần này, tính ngay lúc bấm Báo cáo (không chờ chấm sau 0 giờ). */
  const kpWeek = (p0) => { const p = taskName(p0), mon = addD(today(), 1 - dowOf(today())), me = D.tasks().filter((t) => t['Trạng thái'] === 'Đang áp dụng' && whoHas(t['Người làm'], p));
    const c = [...Array(7)].flatMap((_, i) => me.map((t) => wkCell(t, addD(mon, i), mon))).filter((x) => ['ok', 'go', 'bo'].includes(x)), n = c.filter((x) => x === 'ok').length;
    return c.length ? `<b>${Math.round(n / c.length * 100)}%</b> <span class="small muted">${n}/${c.length}</span>` : '–'; };
  const KP_KY = { w: 'tuần này', m: 'tháng này', q: 'quý này', t: 'tháng trước' };
  /** Đầu tab Định kỳ: người này hôm nay còn gì, tuần này còn gì, tỷ lệ đạt bao nhiêu. */
  function kpMe(p0, ts) {
    const p = taskName(p0), me = ts.filter((t) => t['Trạng thái'] === 'Đang áp dụng' && whoHas(t['Người làm'], p));
    const td = me.filter(forToday), left = td.filter((t) => !t._done).length, wl = me.filter((t) => forWeek(t) && !t._done).length;
    const r = ((S.kp || {}).rows || []).find((x) => pkey(x.p) === pkey(p0) || pkey(taskName(x.p)) === pkey(p)), ky = KP_KY[S.kpKy || 'm'];
    return `<div class="kp-me"><button data-recp="d"><span>Việc hằng ngày</span><b class="${left ? 'red' : 'green'}">${td.length ? left ? 'Còn ' + left + ' việc' : 'Xong hết ' + td.length + ' việc' : 'Không có việc'}</b></button>
      <button data-recp="w"><span>Việc trong tuần</span><b>${wl ? 'Còn ' + wl + ' việc' : 'Xong hết'}</b></button>
      <button data-tk="kpi"><span>${r && r.score !== null ? 'Tỷ lệ đạt ' + ky : 'Đã báo cáo tuần này'}</span><b>${r && r.score !== null ? r.score + '% ' + kpDat(r.score) : kpWeek(p)}</b></button></div>`;
  }
  const kpDay = (d) => d.slice(8) + '/' + d.slice(5, 7);
  async function kpLoad(ky) {
    if (S.kpBusy) return; S.kpBusy = 1;
    try { S.kp = (await api('kpi', null, '&ky=' + ky)).kpi; S.kpErr = S.kp ? '' : 'Chưa có dữ liệu.'; } catch (e) { S.kpErr = e.message; }
    S.kpAt = Date.now(); S.kpKy = ky; S.kpBusy = 0; if (/^(viec|phong-lamvuon)/.test(location.hash.slice(1))) render();
  }
  /** only: chỉ hiện người của một đội (tên trong cột Người làm). */
  function kpView(only) {
    const k = S.kp, ky = S.kpT || 'm';
    const seg = `<div class="seg" style="margin-bottom:10px">${[['w', 'Tuần này'], ['m', 'Tháng này'], ['q', 'Quý này'], ['t', 'Tháng trước']].map(([v, n]) => `<button data-kpt="${v}" class="${ky === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (!k) return seg + `<div class="card"><p class="muted">${esc(S.kpErr || 'Đang tính…')}</p></div>`;
    const rows = k.rows.filter((r) => !only || only.some((n) => pkey(n) === pkey(r.p)));
    const early = isoOf(today()) <= k.start;
    // 23/12 chị dặn: bảng từng nhân sự, nhìn là biết đạt hay chưa đạt, tỷ lệ bao nhiêu
    const tb = rows.length ? `<div class="card" style="margin-bottom:12px"><div class="tscroll"><table class="ttable kpt"><thead><tr><th>Nhân sự</th><th>Tình trạng</th><th>Tỷ lệ đạt</th><th>Đã báo cáo tuần này</th><th>Đúng hẹn</th><th>Trễ, làm lại</th><th>Không báo cáo</th><th>Bị trừ</th><th>Hôm nay</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="t">${esc(r.p)}</td><td>${kpDat(r.score)}</td><td>${kpBar(r.score)}</td><td data-l="Đã báo cáo tuần này">${kpWeek(r.p)}</td><td data-l="Đúng hẹn">${r.n ? r.dat + '/' + r.n : '–'}</td><td data-l="Trễ, làm lại">${r.n ? r.tre + r.lai : '–'}</td><td data-l="Không báo cáo">${r.n ? r.bo : '–'}</td><td data-l="Bị trừ">${r.tru ? `<b class="late">-${r.tru} điểm</b>` : '–'}</td><td data-l="Hôm nay">${r.off ? 'Nghỉ' : r.today[1] ? r.today[0] + '/' + r.today[1] : '–'}</td></tr>`).join('')}</tbody></table></div><p class="small muted" style="margin:8px 0 0">Từ ${KP_DAT}% trở lên là đạt.</p>${S.user.role === 'chi' ? '<button class="btn ghost" data-kptru style="margin-top:8px">➖ Trừ điểm</button>' : ''}</div>` : '';
    const card = (r) => { const open = S.kpO === r.p || (rows.length === 1 && S.kpO !== '');
      return `<div class="card kp"><div class="kp-h"><div class="kp-b"><b>${esc(r.p)}</b> · ${r.miss.length} lượt chưa đạt</div>
          <button class="btn ghost" data-kpo="${esc(r.p)}" aria-expanded="${open}">${open ? 'Thu gọn' : 'Xem'}</button></div>
        ${open && r.miss.length ? `<ul class="kp-l">${r.miss.map((m) => `<li><div><b>${esc(m.t)}</b><div class="small muted">${kpDay(m.d)} · ${m.mien ? `Bỏ tính, ${esc(m.mien.by)}: ${esc(m.mien.why)}` : m.k === 'tru' ? `<span class="late">Trừ ${m.pt} điểm</span> · ${esc(m.by)}` : `<span class="${m.r === 'bo' ? 'late' : ''}">${KP_R[m.r]}</span>`}</div></div>
          ${k.boss && (S.user.role === 'chi' || (r.p !== k.me && m.k !== 'tru')) ? `<button class="btn ghost" data-kpm="${esc(m.id)}" data-undo="${m.mien ? 1 : ''}">${m.mien ? 'Tính lại' : 'Bỏ tính'}</button>` : ''}</li>`).join('')}</ul>` : ''}</div>`; };
    return seg + (early ? `<div class="banner" style="margin:0 0 10px">Bắt đầu chấm từ ngày <b>${kpDay(k.start)}</b>. Điểm đầu tiên hiện sáng hôm sau. Từ giờ tới đó mọi người tập xem việc và báo cáo mỗi ngày cho quen.</div>` : '')
      + tb + (rows.length ? rows.filter((r) => r.miss.length).map(card).join('') : '<div class="card"><div class="empty">Chưa có ai để tính.</div></div>')
      + `<details class="card"><summary>Cách tính tỷ lệ đạt</summary><ul class="small" style="margin:8px 0 0;padding-left:18px"><li>Báo cáo đúng hẹn: đủ điểm.</li><li>Nộp trễ hoặc bị trả làm lại: nửa điểm.</li><li>Hết hạn mà không báo cáo: 0 điểm.</li><li>Việc tuần tự chọn ngày, xong trong tuần là đúng hẹn. Việc vài lần một tuần thì tính theo số lần làm được. Việc tháng, quý xong trong tháng, trong quý là đúng hẹn.</li><li>Việc hằng ngày tính 1 phần. Việc tuần, tháng, quý và việc được giao tính 2 phần.</li><li>Ngày nghỉ đã duyệt không tính việc hằng ngày.</li><li>Lỗi an toàn hoặc lỗi nặng: chị trừ thẳng vào tỷ lệ đạt, có ghi lý do.</li></ul></details>`;
  }
  function kpBind() {
    const ky = S.kpT || 'm';
    if ((S.taskKind === 'kpi' || document.querySelector('.kp-me') || /^phong-lamvuon/.test(location.hash.slice(1))) && (S.kpKy !== ky || Date.now() - (S.kpAt || 0) > 60000)) kpLoad(ky);
    document.querySelectorAll('[data-kpt]').forEach((b) => (b.onclick = () => { S.kpT = b.dataset.kpt; S.kp = null; render(); }));
    document.querySelectorAll('[data-kpo]').forEach((b) => (b.onclick = () => { S.kpO = b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.kpo; render(); }));
    document.querySelectorAll('[data-kptru]').forEach((b) => (b.onclick = () => {
      const key = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d0 = isoOf(today());
      const el = sheet(`<form class="form" id="ktf"><h2>Trừ điểm KPI</h2><label>Người bị trừ<select name="p" required><option value="">Chọn người</option>${((S.kp || {}).rows || []).map((r) => `<option>${esc(r.p)}</option>`).join('')}</select></label>
        <label>Trừ mấy điểm<input name="pt" type="number" inputmode="numeric" min="1" max="100" required></label><label>Ngày xảy ra<input name="d" type="date" value="${d0}" min="${(S.kp || {}).start || ''}" max="${d0}" required></label>
        <label>Lý do (người bị trừ đọc được)<textarea name="why" rows="3" required minlength="3" maxlength="300"></textarea></label><div id="ktmsg"></div><button class="btn">Trừ điểm</button></form>`);
      el.querySelector('#ktf').onsubmit = async (e) => { e.preventDefault(); const f = e.target, bt = f.querySelector('.btn'); bt.disabled = true;
        try { S.kp = (await api('kpiTru', { p: f.p.value, pt: +f.pt.value, d: f.d.value, why: f.why.value, key, ky })).kpi; el.remove(); render(); }
        catch (err) { el.querySelector('#ktmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; bt.disabled = false; } };
    }));
    document.querySelectorAll('[data-kpm]').forEach((b) => (b.onclick = () => {
      const send = async (why, el) => { const j = await api('kpiMien', { id: b.dataset.kpm, why, undo: b.dataset.undo ? 1 : 0, ky, t: Date.now() }); S.kp = j.kpi; if (el) el.remove(); render(); };
      if (b.dataset.undo) { b.disabled = true; send('').catch((e) => { S.toast = (S.toastBad = 1, e.message); toast(); b.disabled = false; }); return; }
      const el = sheet('<form class="form" id="kmf"><h2>Bỏ tính lượt này</h2><label>Lý do<input name="why" required minlength="3" maxlength="200" placeholder="Ví dụ: trời mưa, không cần tưới"></label><div id="kmsg"></div><button class="btn">Bỏ tính</button></form>');
      el.querySelector('#kmf').onsubmit = async (e) => { e.preventDefault(); const bt = e.target.querySelector('.btn'); bt.disabled = true;
        try { await send(e.target.why.value, el); } catch (err) { el.querySelector('#kmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; bt.disabled = false; } };
    }));
  }
  /* ---------- Lịch tuần từng người (chị dặn 23/12): thứ nào làm việc gì ---------- */
  /** Những ngày đã báo xong của việc lặp lại, đọc từ cột Báo cáo kết quả (mỗi lượt một dòng, có ngày ở đầu). */
  const repDays = (t) => new Set(String(t['Báo cáo kết quả'] || '').split('\n').map((l) => +(pdate(l) || 0)).concat(+(t._last || 0)).filter(Boolean));
  /** Ô của việc t ở ngày d: '' không hẹn · ok đã làm · go chưa làm (hôm nay hoặc việc tuần còn sót) · bo bỏ lỡ · next chưa tới · na trước ngày bắt đầu. */
  function wkCell(t, d, mon) {
    if (!planned(t, d)) return '';
    const day = +d, t0 = +today(), days = repDays(t), daily = period(t['Chu kỳ']) === 1;
    if (doanDay(t['Chu kỳ'], d) && !daily) { if ([...days].some((x) => x >= day && x <= +addD(d, 2))) return 'ok'; }
    else if (daily ? days.has(day) : [...days].some((x) => x >= +mon && x <= +addD(mon, 6))) return 'ok';
    const n = flexN(t['Chu kỳ']);
    if (n > 1) { // lần thứ mấy trong tuần, không gắn với thứ
      const i = [...Array(7)].map((_, k) => +addD(mon, k)).filter((x) => planned(t, new Date(x))).indexOf(day);
      if (i < wkDone(t, mon)) return 'ok';
      if (day > t0) return 'next';
      return d < REC0 ? 'na' : t0 <= +addD(mon, 6) ? 'go' : 'bo';
    }
    if (day === t0) return t._done ? 'ok' : 'go';
    if (day > t0) return 'next';
    const born = /giao việc$/.test(t['Cập nhật lúc'] || '') ? pdate(t['Cập nhật lúc']) : null;
    if (d < REC0 || (born && d < born)) return 'na';
    return !daily && +(missed(t) || 0) === day ? 'go' : 'bo';
  }
  /** 23/12 chị dặn gom cho dễ nhìn: mỗi việc một hàng, mỗi ngày một ô. Nhiều người thì bấm tên để mở. Việc tuần nằm ở thứ gợi ý trong Task OS. */
  function weekPlan(ts, only) {
    const t0 = today(), mon = addD(t0, 1 - dowOf(t0) + 7 * (S.wkN || 0)), ds = [...Array(7)].map((_, i) => addD(mon, i));
    const a = ts.filter((t) => t['Trạng thái'] === 'Đang áp dụng');
    const ppl = only ? [only] : uniqWho(a.flatMap((t) => taskWho(t))).filter((p) => p && p !== NO_ONE && !/^(đang chờ|chị )/i.test(p) && a.some((t) => whoHas(t['Người làm'], p)));
    const kind = (t) => ({ m: 'Tháng', q: 'Quý' })[period(t['Chu kỳ'])] || (period(t['Chu kỳ']) === 14 ? '2 tuần' : '');
    const hr = (t) => (taskHour(t) || { h: '99' }).h, SAY = { ok: 'đã làm', go: 'chưa làm', bo: 'không báo cáo', next: 'chưa tới', na: 'chưa tính' }, IC = { ok: '✓', bo: '✕', next: '○', na: '–' };
    const nav = `<div class="calnav"><button class="btn ghost" data-wkn="-1" aria-label="Tuần trước">‹</button><b>${S.wkN ? '' : 'Tuần này · '}${ddmm(ds[0])} – ${ddmm(ds[6])}</b><button class="btn ghost" data-wkn="1" aria-label="Tuần sau">›</button>${S.wkN ? '<button class="btn ghost" data-wkn="0">Về tuần này</button>' : ''}</div>`;
    const cards = ppl.map((p) => {
      const rows = a.filter((t) => whoHas(t['Người làm'], p)).map((t) => ({ t, c: ds.map((d) => wkCell(t, d, mon)) })).filter((x) => x.c.some(Boolean))
        .sort((x, y) => (y.c.filter(Boolean).length === 7) - (x.c.filter(Boolean).length === 7) || hr(x.t).localeCompare(hr(y.t)));
      const due = rows.flatMap((x) => x.c).filter((c) => ['ok', 'go', 'bo'].includes(c)), ok = due.filter((c) => c === 'ok').length, all = rows.flatMap((x) => x.c).filter(Boolean).length;
      const one = ppl.length === 1, open = one || (S.wkO || {})[p];
      const sum = `<div class="wt-h"><b>👤 ${esc(p)}</b><span class="small">${due.length ? `đã làm <b>${ok}/${due.length}</b> lượt tới hẹn` : 'chưa có lượt tới hẹn'} · cả tuần ${all} lượt</span></div>`;
      const cols = ds.map((d, i) => { const c = rows.map((x) => x.c[i]).filter((v) => v && v !== 'na'), k = c.filter((v) => v === 'ok').length; return `<span class="wt-c${+d === +t0 ? ' now' : ''}">${open ? `<b>${WD[d.getDay()]}</b><i>${ddmm(d)}</i>` : `<b>${WD[d.getDay()]}</b><i>${c.length ? k + '/' + c.length : '–'}</i>`}</span>`; }).join('');
      return `<div class="card wt">${one ? `<div class="wt-r wt-top">${sum}${cols}</div>` : `<button class="wt-r wt-top" data-wko="${esc(p)}" aria-expanded="${!!open}">${sum}${cols}</button>`}
        ${open ? rows.map((x) => `<div class="wt-r"><button class="wt-n" data-task="${esc(x.t['Mã'])}">${taskHour(x.t) ? `<span class="thour">${taskHour(x.t).h}</span>${esc(taskHour(x.t).n)}` : esc(x.t['Công việc'])}${kind(x.t) ? ` <span class="wk-k">${kind(x.t)}</span>` : ''}</button>${x.c.map((c, i) => {
          const say = `${WD[ds[i].getDay()]} ${ddmm(ds[i])}: ${SAY[c] || 'không hẹn'}`;
          return `<span class="wt-c ${c}${+ds[i] === +t0 ? ' now' : ''}" title="${esc(say)}">${c === 'go' ? '□' : IC[c] || ''}</span>`; }).join('')}</div>`).join('') : ''}</div>`;
    }).join('');
    return nav + (cards ? cards + '<p class="small muted" style="margin:0 0 10px">✓ đã làm · □ chưa làm · ○ chưa tới ngày · ✕ không báo cáo</p>' : '<div class="card"><div class="empty">Chưa có việc lặp lại nào.</div></div>');
  }
  function wkBind() {
    document.querySelectorAll('[data-handcopy]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(handText()); S.toast = 'Đã chép, dán vào Zalo'; } catch (e) { S.toast = 'Máy chưa cho chép'; } toast(); }));
    document.querySelectorAll('[data-wko]').forEach((b) => (b.onclick = () => { S.wkO = S.wkO || {}; S.wkO[b.dataset.wko] = !S.wkO[b.dataset.wko]; render(); }));
    document.querySelectorAll('[data-wkg]').forEach((b) => (b.onclick = () => { S.wkGrid = !S.wkGrid; render(); }));
    document.querySelectorAll('[data-wkn]').forEach((b) => (b.onclick = () => { const n = +b.dataset.wkn; S.wkN = n ? (S.wkN || 0) + n : 0; render(); }));
  }
  /* ---------- Phòng Làm vườn (chị dặn 23/12): tách khỏi Vận hành, chia theo công việc ---------- */
  const LV_NHOM = [['🐔 Con vật, hồ cá', /động vật|chuồng|máng|(^|\s)cá(\s|$)|cho chó|dogs?\b|nhà ong|rào khu/i], ['🧹 Dọn dẹp, vệ sinh', /dọn|quét|vệ sinh|lau|rác|giặt|rửa|mạng nhện|thông thoáng|mương/i], ['🥬 Cây, rau, nấm', /tưới|rau|cây|nấm|cỏ|gieo|bón|tỉa|đất|thuốc nam|mùa trái|giống/i], ['🔧 Kiểm tra, an toàn', /./]];
  const lvNhom = (t) => (LV_NHOM.find(([, re]) => re.test(t['Công việc'])) || LV_NHOM[3])[0];
  function lvRoom(r) {
    const all = D.tasks().filter((t) => taskGroup(t) === 'Làm vườn'), rec = all.filter((t) => t['Loại'] !== 'Việc giao');
    const pk = (t) => { const p = period(t['Chu kỳ']); return p === 'w' || p === 14 ? 'w' : p === 'm' ? 'm' : p === 'q' ? 'q' : 'k'; };
    const P = [['d', 'Hằng ngày'], ['w', 'Trong tuần'], ['l', 'Bảng 7 ngày'], ['m', 'Tháng'], ['q', 'Quý'], ['k', 'Theo đoàn, năm']], cur = S.lvP || 'd';
    const of = (k) => k === 'd' || k === 'w' ? rec.filter(k === 'd' ? forToday : forWeek).sort((x, y) => (taskHour(x) || { h: '99' }).h.localeCompare((taskHour(y) || { h: '99' }).h)) : rec.filter((t) => t['Loại'] !== 'Hằng ngày' && pk(t) === k), fin = (a) => a.filter((t) => t._done).length;
    const ppl = uniqWho(whoList(deptPeople(deptInfo('Chăm vườn')))), open = all.filter((t) => t['Loại'] === 'Việc giao' && !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái'])).sort((a, b) => (a._d || 9e15) - (b._d || 9e15)), late = lateOf(open).length;
    const src = of(cur).filter((t) => !S.lvW || whoHas(t['Người làm'], S.lvW));
    const li = (t) => `<li class="click" data-task="${esc(t['Mã'])}"><div class="body"><div class="t">${esc(t['Công việc'])}</div><div class="s">👤 ${esc(t['Người làm'] || NO_ONE)} · ${esc(cycRow(t))}${t._last ? ' · lần cuối ' + ddmm(t._last) : ''}</div></div>${t['Trạng thái'] === 'Chờ duyệt' ? chip('Chờ duyệt') : cur === 'k' && !t._done ? '' : chip(t._done ? 'Đã xong' : 'Chưa làm')}</li>`;
    return roomHead(r) + statCards([[fin(of('d')) + '/' + of('d').length, 'việc hằng ngày đã báo cáo', fin(of('d')) === of('d').length ? 'green' : 'amber'], [fin(of('w')) + '/' + of('w').length, 'việc tuần này', 'blue'], [open.length, 'việc giao đang mở', 'amber'], [late, 'việc giao trễ hạn', late ? 'red' : 'green']])
      + `<div class="filters"><div class="seg">${P.map(([k, n]) => `<button data-lvp="${k}" class="${k === cur ? 'on' : ''}">${n}${k === 'l' ? '' : ` <b class="cnt">${of(k).length}</b>`}</button>`).join('')}</div>
        <select id="lvw" style="width:auto" aria-label="Người làm"><option value="">Mọi người</option>${ppl.map((p) => `<option ${S.lvW === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>${can('giao_viec') ? '<button class="btn sun" id="lvadd">＋ Giao việc</button>' : ''}</div>
      ${cur === 'l' ? weekPlan(rec, S.lvW) : `<div class="grid g2">${LV_NHOM.map(([n]) => [n, src.filter((t) => lvNhom(t) === n)]).filter(([, a]) => a.length).map(([n, a]) => `<div class="card"><h2>${n} · ${fin(a)}/${a.length}</h2><ul class="list">${a.map(li).join('')}</ul></div>`).join('') || '<div class="card"><div class="empty">Không có việc nào ở mục này.</div></div>'}</div>`}
      <div class="card" style="margin:14px 0"><h2>✅ Việc giao · ${open.length}</h2>${list(open, taskLi, 'Không còn việc giao đang mở.')}</div>
      <h2 style="margin:18px 0 8px">📊 KPI đội làm vườn</h2>${kpView(ppl)}`;
  }
  function lvBind() {
    kpBind(); wkBind();
    document.querySelectorAll('[data-lvp]').forEach((b) => (b.onclick = () => { S.lvP = b.dataset.lvp; render(); }));
    const w = document.getElementById('lvw'); if (w) w.onchange = () => { S.lvW = w.value; render(); };
    const a = document.getElementById('lvadd'); if (a) a.onclick = () => { openTaskForm(null, ''); const s = document.querySelector('#nf [name=dept]'); if (s && [...s.options].some((o) => o.value === 'Chăm vườn')) s.value = 'Chăm vườn'; };
  }
  /** Lịch tuần: mỗi hàng một bộ phận, mỗi cột một ngày; việc nằm ở ngày hạn chót. Cột đầu: việc trễ. */
  function taskCal(ts) {
    const t0 = today(), mon = new Date(t0); mon.setDate(t0.getDate() - ((t0.getDay() + 6) % 7) + 7 * (S.taskWeek || 0));
    const ds = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
    const end = new Date(ds[6]); end.setDate(end.getDate() + 1);
    const cur = !S.taskWeek;
    const late = cur ? ts.filter((t) => t._d && t._d < t0) : [];
    const inWeek = ts.filter((t) => t._d && t._d >= (cur ? t0 : mon) && t._d < end);
    const later = ts.filter((t) => t._d && t._d >= end).length, before = !cur ? ts.filter((t) => t._d && t._d < mon).length : 0;
    const noDate = ts.filter((t) => !t._d);
    const same = (a, b) => a && b && a.getTime() === b.getTime();
    const chipT = (t) => `<div class="tchip click${t._d && t._d < t0 ? ' late' : ''}${checksOf(t['Ghi chú']).items.length ? ' combo' : ''}" data-task="${esc(t['Mã'])}"><b>${esc(t['Công việc'])}${(() => { const c = checksOf(t['Ghi chú']).items; return c.length ? ` · ☑ ${c.filter((x) => x.done).length}/${c.length}` : ''; })()}</b><span>${esc(t['Người làm'] || '')}${t['Trạng thái'] !== 'Chưa làm' ? ' · ' + esc(t['Trạng thái']) : ''}</span></div>`;
    const depts = byDept(late.concat(inWeek)).map(([d]) => d);
    const label = `${ddmm(ds[0])} – ${ddmm(ds[6])}`;
    const nav = `<div class="calnav"><button class="btn ghost" data-tw="-1">‹</button><b>${cur ? 'Tuần này · ' : ''}${label}</b><button class="btn ghost" data-tw="1">›</button>${cur ? '' : '<button class="btn ghost" data-tw="0">Về tuần này</button>'}
      <span class="small muted" style="margin-left:auto">${later ? `${later} việc hạn sau tuần này` : ''}${before ? ` · ${before} việc hạn trước tuần này` : ''}</span></div>`;
    const head = `<div class="tcal-h">Bộ phận</div>${cur ? '<div class="tcal-h late">Trễ hạn</div>' : ''}${ds.map((d) => `<div class="tcal-h${same(d, t0) ? ' today' : ''}">${WD[d.getDay()]} ${ddmm(d)}</div>`).join('')}`;
    const rows = depts.map((dep) => {
      const mine = (a) => a.filter((t) => taskGroup(t) === dep);
      return `<div class="tcal-d">${esc(dep)}</div>${cur ? `<div class="tcal-c late">${mine(late).map(chipT).join('')}</div>` : ''}${ds.map((d) => `<div class="tcal-c${same(d, t0) ? ' today' : ''}">${mine(inWeek).filter((t) => same(t._d, d)).map(chipT).join('')}</div>`).join('')}`;
    }).join('');
    // Điện thoại: xếp theo ngày, trong ngày chia bộ phận
    const day = (title, a, cls = '') => a.length ? `<div class="card tday ${cls}"><h2>${title} · ${a.length}</h2>${byDept(a).map(([d, x]) => `<div class="small muted" style="margin:6px 0 4px">${esc(d)}</div>${x.map(chipT).join('')}`).join('')}</div>` : '';
    const mobile = (cur ? day('⚠️ Trễ hạn', late, 'late') : '') + ds.map((d) => day(`${WD[d.getDay()]} ${ddmm(d)}${same(d, t0) ? ' · hôm nay' : ''}`, inWeek.filter((t) => same(t._d, d)))).join('');
    // 19/12 chị chỉ lỗi: tuần trống chỉ ghi "không có việc" dễ hiểu lầm là hết việc → nói rõ còn bao nhiêu việc, hiện việc sắp tới
    const soon = ts.filter((t) => t._d && t._d >= end).sort((a, b) => a._d - b._d);
    const soonChip = (t) => chipT(t).replace('<b>', `<b><span class="tdue">${WD[t._d.getDay()]} ${ddmm(t._d)}</span> `);
    const empty = !depts.length ? `<div class="card tempty"><div class="empty" style="padding:14px 6px">${cur ? 'Tuần này' : 'Tuần ' + label} chưa có việc nào tới hạn.${ts.length ? `<br><span class="small">Vẫn còn <b>${ts.length}</b> việc chưa xong${soon.length ? ` · ${soon.length} việc hạn sau` : ''}${noDate.length ? ` · ${noDate.length} việc chưa có hạn` : ''}.</span>` : ' 👏'}</div>
      <div class="tempty-b">${soon.length ? '<button class="btn ghost" data-tw="1">Tuần sau ›</button>' : ''}<button class="btn ghost" data-tl="bang">☰ Xem dạng bảng</button></div>
      ${soon.length ? `<h2 style="margin-top:12px">Sắp tới · ${soon.length}</h2><div class="tchips">${soon.slice(0, 8).map(soonChip).join('')}</div>${soon.length > 8 ? `<div class="small muted" style="margin-top:6px">… và ${soon.length - 8} việc nữa, xem ở dạng bảng.</div>` : ''}` : ''}</div>` : '';
    return `${nav}${empty || `<div class="card tcal-wrap"><div class="tcal" style="grid-template-columns:120px repeat(${cur ? 8 : 7},minmax(110px,1fr))">${head}${rows}</div></div><div class="tcal-m">${mobile}</div>`}
      ${noDate.length ? `<div class="card" style="margin-top:14px"><h2>Chưa có hạn · ${noDate.length}</h2><div class="tchips">${noDate.map(chipT).join('')}</div></div>` : ''}`;
  }
  /* Hôm nay theo người: mỗi người chỉ thấy việc, khách của mình. Chị chọn nhân sự để xem Hôm nay của người đó. */
  const hnSelf = () => (S.user.role === 'chi' ? 'Thương' : S.user.name);
  const hnName = () => (S.user.role === 'chi' && S.hnWho) || hnSelf();
  const hnIsSelf = () => hnName() === hnSelf();
  const whoHas = (who, name) => whoList(who).some((p) => pkey(p) === pkey(name));
  const hnTasks = () => D.openTasks().filter((t) => whoHas(t['Người làm'], hnName()) || (hnIsSelf() && S.user.role === 'chi' && t['Bộ phận'] === 'Quản lý' && !String(t['Người làm'] || '').trim()));
  const hnDaily = () => D.tasks().filter((t) => forToday(t) && whoHas(t['Người làm'], hnName()));
  const hnCare = () => D.careMonth().filter((c) => whoHas(c['Phụ trách'], hnName()));
  // 19/12 chị dặn: Hôm nay không còn ô "Xem Hôm nay của"; xem việc theo người ở trang Việc
  const hnPick = () => '';
  const dailyLine = () => { const a = hnDaily(), n = a.filter((t) => t._done).length; return a.length ? `<a class="banner" href="#viec" style="display:block;margin:0 0 8px">🔁 Việc hằng ngày: <b>${n}/${a.length}</b> xong hôm nay</a>` : ''; };
  // 19/12 chị duyệt: trang Việc chia theo tên phòng mới (Vận hành gồm Điều hành + Chăm vườn, Supply = Kho & mua hàng), cột Bộ phận ở Task OS giữ nguyên
  /* 22/12 chị dặn: việc xem và lọc theo bộ phận rồi tới người làm. Duy là Quản lý vận hành, tách riêng với Làm vườn.
     Tên bộ phận trong Task OS giữ nguyên, web chỉ đổi cách gọi. */
  const TEAM = { 'Điều hành': 'Quản lý vận hành', 'Kho & mua hàng': 'Quản lý vận hành', 'Chăm vườn': 'Làm vườn', 'Sản phẩm': 'Quản lý sản phẩm' };
  const TEAM_ORDER = ['Quản lý vận hành', 'Làm vườn', 'Sale', 'Quản lý sản phẩm', 'Marketing', 'Tài chính', 'Kế hoạch', 'Nhân sự', 'Quản lý'];
  const teamName = (d) => TEAM[d] || d || 'Chưa rõ bộ phận';
  const deptLabel = (d) => (d === 'Kho & mua hàng' ? d : teamName(d));
  const NO_ONE = 'Chưa có người';
  const taskWho = (t) => { const a = whoList(t['Người làm']).filter((w) => !/^đang chờ$/i.test(w)); return a.length ? a : [NO_ONE]; };
  /** Bộ phận chính của một người: bộ phận đầu tiên trong tab Bộ phận có tên người đó ở cột Nhân sự. */
  const homeTeam = (name) => { const d = deptTable().find((x) => whoList(deptPeople(x)).some((p) => pkey(p) === pkey(name))); return d ? teamName(d['Bộ phận']) : ''; };
  /** Bộ phận của một việc. Việc Vận hành xếp theo người làm: chỉ có Duy → Quản lý vận hành, chỉ có người làm vườn → Làm vườn. */
  const taskGroup = (t) => {
    const d = t['Bộ phận'], g = teamName(d), VH = ['Quản lý vận hành', 'Làm vườn'];
    if (!VH.includes(g) && d !== 'Quản lý') return g;
    const hs = [...new Set(whoList(t['Người làm']).map(homeTeam).filter(Boolean))];
    return hs.length === 1 && hs[0] !== g && (d === 'Quản lý' ? hs[0] === VH[0] : VH.includes(hs[0])) ? hs[0] : g;
  };
  /** Lọc theo bộ phận; việc chung nhiều người (như báo cáo cuối ngày) hiện ở bộ phận của từng người. */
  const inTeam = (t, g) => { if (taskGroup(t) === g) return true; const w = whoList(t['Người làm']); return t['Bộ phận'] === 'Quản lý' && w.length > 1 && w.some((p) => homeTeam(p) === g); };
  const teamSort = (a) => TEAM_ORDER.filter((x) => a.includes(x)).concat(a.filter((x) => !TEAM_ORDER.includes(x)));
  const byDept = (ts) => teamSort([...new Set(ts.map(taskGroup))]).map((d) => [d, ts.filter((t) => taskGroup(t) === d)]);
  const uniqWho = (a) => a.filter((p, i) => a.findIndex((x) => pkey(x) === pkey(p)) === i);
  /** Đầu mỗi bảng: tên bộ phận, số việc, những người làm. */
  /** 08:50 bàn giao (chị dặn 23/12): hôm nay từng người làm gì, gồm việc hằng ngày, việc trong tuần chưa xong và việc giao tới hạn. Trừ Sale, Marketing. */
  const handData = () => {
    const by = {}, end = +addD(today(), 1), w1 = (n) => fold(String(n || '').trim().split(/\s+/)[0]);
    // Người đi giao (làm việc "Bàn giao việc từng người") thì không nằm trong danh sách được giao
    const lead = new Set([S.user.name].concat(D.tasks().filter((t) => /bàn giao việc/i.test(t['Công việc'])).flatMap(taskWho)).map(w1));
    D.tasks().filter((t) => ['Làm vườn', 'Quản lý vận hành'].includes(taskGroup(t)) && !t._done && (t['Loại'] === 'Việc giao' ? !/Hoàn thành|Đã hủy|Tạm cất|Chờ kiểm tra/.test(t['Trạng thái']) && t._d && +t._d < end : forToday(t) || forWeek(t)))
      .forEach((t) => taskWho(t).forEach((w) => { if (lead.has(w1(w)) || w === 'Điều hành') return; const k = Object.keys(by).find((x) => pkey(x) === pkey(w)) || w; (by[k] = by[k] || []).push(t); }));
    Object.values(by).forEach((a) => a.sort((x, y) => (taskHour(x) || { h: '99' }).h.localeCompare((taskHour(y) || { h: '99' }).h)));
    return Object.entries(by).sort((a, b) => a[0] === NO_ONE ? 1 : b[0] === NO_ONE ? -1 : a[0].localeCompare(b[0], 'vi'));
  };
  const handName = (t) => { const h = taskHour(t); return (h ? h.h + ' ' + h.n : String(t['Công việc'] || '')) + (forWeek(t) ? ' (trong tuần)' : ''); };
  const handOver = () => { const L = handData(); return `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;gap:8px"><h2 style="margin:0">🤝 Bàn giao hôm nay</h2>${L.length ? '<button class="btn ghost sm" data-handcopy>Chép gửi nhóm</button>' : ''}</div>
      ${L.map(([w, a]) => `<details class="hand"><summary><b>${esc(w)}</b> · ${a.length} việc</summary><ul class="list">${a.map((t) => `<li class="click" data-task="${esc(t['Mã'])}"><div class="body"><div class="t">${esc(handName(t))}</div>${t['Loại'] === 'Việc giao' ? `<div class="s">Việc giao · hạn ${esc(t['Hạn'])}</div>` : ''}</div></li>`).join('')}</ul></details>`).join('') || '<div class="empty">Mọi người đã xong việc hôm nay.</div>'}
      <p class="small muted" style="margin:8px 0 0">Giao thêm việc thì bấm ＋ Thêm việc ở trên.</p></div>`; };
  const handText = () => 'Việc hôm nay ' + ddmm(today()) + '\n' + handData().map(([w, a]) => '\n' + w + ':\n' + a.map((t) => '- ' + handName(t)).join('\n')).join('\n');
  const groupHead = (d, a) => `<h2>${esc(d)} · ${a.length}</h2><div class="small muted" style="margin:-6px 0 8px">👤 Người làm: <b>${esc(uniqWho(a.flatMap(taskWho)).join(', '))}</b></div>`;

  const LVL = { 'Khẩn': 'red', 'Cao': 'sun', 'Thường': '' };
  /** Góp ý, sự cố gửi từ trang tiếng Anh (work.js MARK): kèm link mở Google Dịch sang tiếng Việt. */
  const EN_MARK = '— Gửi từ trang tiếng Anh';
  const enLink = (s) => String(s || '').includes(EN_MARK) ? `<a class="small" target="_blank" rel="noopener" onclick="event.stopPropagation()" href="${esc('https://translate.google.com/?sl=auto&tl=vi&op=translate&text=' + encodeURIComponent(String(s).replace(EN_MARK, '').trim()))}">🌐 Dịch sang tiếng Việt</a>` : '';
  const incLi = (x) => `<li class="click" data-inc="${esc(x['Mã sự cố'])}"><div class="body">
      <div class="row"><span class="chip ${x['Loại'] === 'Khách phàn nàn' ? 'blue' : x['Loại'] === 'An toàn' ? 'red' : 'sun'}">${esc(x['Loại'])}</span>${x['Mức độ'] && x['Mức độ'] !== 'Thường' ? `<span class="chip ${LVL[x['Mức độ']] || ''}">${esc(x['Mức độ'])}</span>` : ''}<span class="small muted">${esc(x['Thời điểm'])} · ${esc(x['Người ghi'])}${x['Khu / hạng mục'] ? ' · ' + esc(x['Khu / hạng mục']) : ''}</span></div>
      <div class="t" style="margin-top:3px;white-space:pre-line">${esc(x['Chuyện gì xảy ra'])}</div>${enLink(x['Chuyện gì xảy ra'])}
      ${x['Cách xử lý / kết quả'] ? `<div class="s" style="white-space:pre-line">💬 ${esc(String(x['Cách xử lý / kết quả']).split('\n').slice(-1)[0])}</div>` : x['Đã xử lý tại chỗ'] ? `<div class="s">Tại chỗ: ${esc(x['Đã xử lý tại chỗ'])}</div>` : ''}
    </div>${chip(x['Trạng thái'] || 'Mới')}</li>`;

  function reqStatus(r) {
    const q = r['Quyết định'] || 'Chờ duyệt';
    if (q === 'Từ chối' || q === 'Hủy') return q;
    if (q !== 'Đồng ý') return 'Chờ duyệt';
    return r['Thanh toán'] === 'Đã thanh toán' || r['Mã dòng tiền đã chi'] ? 'Đã thanh toán' : 'Chờ thanh toán';
  }
  /* Chờ chi (chị dặn 20/12): phiếu chờ duyệt có số tiền vượt mức quản lý được chi (hạn mức cao nhất ở Phòng Nhân sự › Trao quyền), phải chờ chị duyệt.
     myOver: vượt hạn mức của chính người đang xem (quản lý có hạn mức). */
  const spendLim = () => (S.user && S.user.spendLimit != null && S.user.spendLimit !== '' ? num(S.user.spendLimit) : null);
  const reqOver = (r) => r._st === 'Chờ duyệt' && (r['Quyết định'] === 'Chờ chi' || (spendLim() != null && num(r['Số tiền đề nghị']) > spendLim()));
  const myOver = (r) => S.user && S.user.role !== 'chi' && (r['Quyết định'] === 'Chờ chi' || (S.user.limit != null && S.user.limit !== '' && num(r['Số tiền đề nghị']) > num(S.user.limit)));
  /* Chứng từ của khoản Nhập nhanh: cột Chứng từ (link Drive hoặc "N ảnh chờ gửi") + link dán trong nội dung (Duy ghi "| Chứng từ: link") */
  const qProof = (x) => {
    const links = [...new Set((String(x['Chứng từ'] || '') + ' ' + String(x['Nội dung'] || '')).match(/https?:\/\/[^\s|]+/g) || [])];
    return { links, wait: /chờ gửi/.test(x['Chứng từ'] || ''), has: links.length > 0 || /chờ gửi/.test(x['Chứng từ'] || '') };
  };
  /* 30/12 chị dặn: ghi chi, xin chi phải chọn tiền mặt hay chuyển khoản. Bảng YeuCauChi không có cột hình thức nên ghi ở đuôi Nội dung "| Hình thức: …"
     (cùng kiểu Duy đã ghi từ sổ cũ); ô sửa tách đuôi này ra thành mục chọn. */
  const HOWS = ['Tiền mặt', 'Chuyển khoản'];
  const splitHow = (t) => { let how = ''; const text = String(t || '').replace(/\s*\|\s*Hình thức:\s*([^|\n]*)/i, (m, h) => { how = h.trim(); return ''; }).trim(); return { text, how: HOWS.find((h) => h.toLowerCase() === how.toLowerCase()) || how }; };
  /** Ghép lại nội dung; không đổi gì thì trả đúng nguyên văn cũ để khỏi thành một lần sửa. */
  const joinHow = (text, how, old) => { const o = splitHow(old); text = String(text || '').trim(); return old && o.text === text && o.how === how ? String(old).trim() : text + (how ? ' | Hình thức: ' + how : ''); };
  const howBtns = (list = HOWS) => `<div><div class="small muted" style="margin-bottom:4px">Hình thức (bắt buộc chọn)</div><div class="tt" style="grid-template-columns:repeat(${list.length},1fr)">${list.map((h) => `<button type="button" data-how="${h}" class="thu">${h === 'Tiền mặt' ? '💵 ' : h === 'Chuyển khoản' ? '🏦 ' : ''}${h}</button>`).join('')}</div></div>`;
  /** Gắn nút hình thức; trả hàm lấy hình thức đang chọn ('' nếu chưa chọn). */
  const howBind = (f) => { let how = ''; f.querySelectorAll('[data-how]').forEach((b) => (b.onclick = () => { how = b.dataset.how; f.querySelectorAll('[data-how]').forEach((x) => x.classList.toggle('on', x === b)); })); return () => how; };
  const HOW_MISS = '<div class="msg err">Chọn tiền mặt hay chuyển khoản rồi gửi.</div>';
  /* Khoản nào phải có hình chứng từ: khoản thu chi đã ghi (trừ dòng tổng thu quầy web tự ghi lúc chốt quầy, đã có hoá đơn quầy),
     phiếu trả lại tiền đã chi, và phiếu xin chi đã trả tiền. Phiếu xin chi chưa trả thì chưa cần. */
  const isPosSum = (x) => /^NN-\d{6}-99\d{4}$/.test(x['Mã nhập'] || '') && /Doanh thu quầy ngày/.test(x['Nội dung'] || '');
  const qNoPf = (x) => !/^loại/i.test(x['Trạng thái'] || '') && !isPosSum(x) && !qProof(x).has;
  const rNoPf = (r) => !['Từ chối', 'Hủy'].includes(r._st) && (r._st === 'Đã thanh toán' || reqType(r) === 'Tạm ứng') && !qProof(r).has;
  /** Khoản của chính người đang xem còn thiếu hình, mới nhất trước. */
  const myNoPf = () => {
    const me = String(S.user.name || '').trim(), mine = (n) => String(n || '').trim() === me, at = (s) => +(pdate(String(s || '').slice(0, 10)) || 0);
    return (S.data.quick || []).filter((x) => mine(x['Người nhập']) && qNoPf(x)).map((x) => ({ d: at(x['Ngày giao dịch']), day: x['Ngày giao dịch'], q: x['Mã nhập'] || '', t: qText(x), k: x['Thu / Chi'] === 'Thu' ? 'Đã thu' : 'Đã chi', v: num(x['Số tiền']) }))
      .concat(D.requests().filter((r) => mine(r['Người yêu cầu']) && rNoPf(r)).map((r) => ({ d: at(r['Ngày yêu cầu']), day: r['Ngày yêu cầu'], r: r['Mã yêu cầu'], t: cleanT(r['Nội dung']).t, k: typeN(reqType(r)), v: num(r['Số tiền đề nghị']) })))
      .sort((a, b) => b.d - a.d);
  };
  /** Thẻ ở Hôm nay: báo người ghi còn khoản nào chưa có hình; bấm một khoản là mở ra thêm ảnh. */
  function noPfCard() {
    const a = myNoPf(); if (!a.length) return '';
    return `<div class="card" style="margin-bottom:14px;border:2px solid var(--red)"><h2>📷 ${a.length} khoản chưa có hình chứng từ<a class="more" href="#thuchi" data-nopfall>Xem hết</a></h2>
      <p class="small muted" style="margin:0 0 6px">Bấm vào khoản để thêm hình hoá đơn hoặc ảnh chuyển khoản. Thêm xong khoản đó tự hết báo.</p>
      <ul class="list">${a.slice(0, 5).map((x) => `<li class="click" ${x.r ? `data-req="${esc(x.r)}"` : `data-qx="${esc(x.q)}"`}><div class="when">${esc(String(x.day || '').slice(0, 5))}</div><div class="body"><div class="t">${esc(x.t)}</div><div class="s">${esc(x.k)}</div></div><div style="text-align:right"><div class="num">${money(x.v)}</div><span class="chip red">＋ Thêm hình</span></div></li>`).join('')}</ul></div>`;
  }
  const qText = (x) => String(x['Nội dung'] || '').replace(/\s*\|?\s*Chứng từ:\s*https?:\/\/\S+/g, '').trim();
  const driveId = (u) => (String(u).match(/\/d\/([\w-]{20,})/) || String(u).match(/[?&]id=([\w-]{20,})/) || [])[1];
  const proofView = (links) => links.map((l, i) => { const id = driveId(l); return `<a href="${esc(l)}" target="_blank" rel="noopener" style="display:inline-block;margin:4px 6px 0 0">${id ? `<img src="https://drive.google.com/thumbnail?id=${esc(id)}&sz=w400" alt="chứng từ ${i + 1}" style="max-width:150px;max-height:150px;border-radius:8px;border:1px solid var(--line)" onerror="this.replaceWith(document.createTextNode('📎 chứng từ ${i + 1}'))">` : '📎 chứng từ ' + (i + 1)}</a>`; }).join('');
  function openQuickItem(code) {
    const x = (S.data.quick || []).find((o) => o['Mã nhập'] === code); if (!x) return;
    const pf = qProof(x), mine = x['Người nhập'] === S.user.name, fin = can('taichinh') || S.user.role === 'chi', ask = mine || fin || can('thuchi_all'), gone = /^loại/i.test(x['Trạng thái'] || '');
    const el = sheet(`<div class="row"><span class="chip ${x['Thu / Chi'] === 'Thu' ? 'green' : 'sun'}">${esc(x['Thu / Chi'])}</span>${chip(x['Trạng thái'])}${qNoPf(x) ? '<span class="chip red">Thiếu chứng từ</span>' : ''}</div>
      <h2 style="margin-top:8px" class="${x['Thu / Chi'] === 'Thu' ? 'in' : 'out'}">${x['Thu / Chi'] === 'Thu' ? '+' : '−'}${money(x['Số tiền'])}</h2><div>${esc(qText(x))}</div>
      ${kv([['Mã', esc(x['Mã nhập'])], ['Ngày giao dịch', esc(x['Ngày giao dịch'])], ['Người nhập', esc(x['Người nhập'])], ['Lúc nhập', esc(x['Thời điểm nhập'])], ['Hình thức', esc(x['Hình thức / tài khoản'])], ['Dự án', esc(x['Mã dự án'])]])}
      <div style="margin-top:10px"><b>Chứng từ</b><div>${pf.links.length ? proofView(pf.links) : ''}${pf.wait ? '<div class="small muted">Ảnh mới đang chờ gửi lên Drive (đợt gửi tới).</div>' : ''}${pf.has ? '' : isPosSum(x) ? '<div class="small muted">Tổng thu quầy web tự ghi lúc chốt quầy, xem hoá đơn quầy.</div>' : '<div class="msg err" style="margin-top:6px">Chưa có ảnh chứng từ.</div>'}</div></div>
      ${mine || fin ? `<div class="form" style="margin-top:10px"><label class="drop">📷 Thêm ảnh chứng từ<input type="file" data-max="20" id="qpf" multiple accept="image/*,application/pdf"></label><div id="qpmsg"></div><button class="btn" id="qpok">Lưu ảnh chứng từ</button></div>` : ''}
      ${sxWaitFor(code) ? `<div class="msg" style="margin-top:10px">⏳ Đang có yêu cầu ${sxWaitFor(code).op === 'delete' ? 'xoá' : 'sửa'} của ${esc(sxWaitFor(code).by)} chờ chị duyệt.</div>` : ''}
      ${ask && x['Trạng thái'] !== 'Loại · xoá' ? `<div class="row" style="margin-top:12px"><button class="btn ghost" id="qed">✏️ ${S.user.role === 'chi' ? 'Sửa, đổi trạng thái' : 'Xin sửa, đổi trạng thái'}</button>${gone ? '' : `<button class="btn ghost" id="qdel" style="color:var(--red)">🗑 ${S.user.role === 'chi' ? 'Xoá khoản' : 'Xin xoá'}</button>`}</div><div id="qdmsg"></div>` : ''}`);
    const qed = el.querySelector('#qed'); if (qed) qed.onclick = () => { el.remove(); openQuickEdit(x); };
    const qdel = el.querySelector('#qdel');
    if (qdel) qdel.onclick = async () => {
      let why = '';
      if (S.user.role === 'chi') { if (!await askOk('Xoá khoản ' + code + ' (' + money(x['Số tiền']) + ')?\nKhoản ẩn khỏi sổ, dòng Sheets ghi "Loại · xoá".', 'Xoá')) return; }
      else { why = await askText('Xin chị xoá khoản ' + code + '. Vì sao xoá?', 'Gửi chị duyệt'); if (why === null) return; }
      qdel.disabled = true;
      try { const j = await api('quickEdit', { code, delete: 1, why }); el.remove(); sxAfter(j, code, () => { x['Trạng thái'] = 'Loại · xoá'; }); render(); toast(); load(); }
      catch (err) { qdel.disabled = false; el.querySelector('#qdmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    };
    const ok = el.querySelector('#qpok'); if (!ok) return;
    ok.onclick = async () => {
      const inp = el.querySelector('#qpf'); if (!inp.files.length) { el.querySelector('#qpmsg').innerHTML = '<div class="msg err">Chọn ảnh trước.</div>'; return; }
      ok.disabled = true;
      try {
        const files = await packAll(inp, ok);
        await api('quickProof', { code, files });
        x['Chứng từ'] = (String(x['Chứng từ'] || '') + '\n' + files.length + ' ảnh chờ gửi lên Drive').trim();
        el.remove(); S.toast = 'Đã thêm chứng từ cho ' + code; render(); toast();
      } catch (err) { el.querySelector('#qpmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; ok.disabled = false; ok.textContent = 'Lưu ảnh chứng từ'; }
    };
  }
  /* 21/12: phiếu "Sửa phiếu" kiểu cũ (SUA_) không phải tiền ra; nằm ở mục Yêu cầu sửa, không ở danh sách đề nghị chi, tạm ứng */
  /* Nội dung phiếu Duy chuyển từ sổ cũ có đuôi "| Ngày ghi sổ gốc: … | Hình thức: …": tên ngắn ở trên, phần đuôi để dòng nhỏ */
  const isSua = (r) => /^SUA_/.test(r['Mã yêu cầu'] || '') || r['Loại phiếu'] === 'Sửa phiếu';
  const cleanT = (t) => { const a = String(t || '').split(/\s*\|\s*/); return { t: a[0] || String(t || ''), more: a.slice(1).filter((x) => !/^Chứng từ:/.test(x)).join(' · ') }; };
  /* 23/12 chị dặn: phiếu TU_ là vườn trả lại tiền nhân viên đã bỏ ra, không gọi là tạm ứng (trên sổ vẫn giữ loại cũ) */
  const typeN = (t) => t === 'Tạm ứng' ? 'Trả lại tiền đã chi' : t;
  const reqType = (r) => r['Loại phiếu'] || (/^TU_/.test(r['Mã yêu cầu']) ? 'Tạm ứng' : /^SUA_/.test(r['Mã yêu cầu']) ? 'Sửa phiếu' : 'Đề nghị chi');
  const sxWaitFor = (code) => (S.data.sx || []).find((x) => x.st === 'wait' && x.code === code);
  const reqLi = (r) => { const c = cleanT(r['Nội dung']), sw = sxWaitFor(r['Mã yêu cầu']); return `<li class="click" data-req="${esc(r['Mã yêu cầu'])}"><div class="when">${esc(String(r['Ngày yêu cầu'] || '').slice(0, 5))}</div><div class="body">
      <div class="t">${esc(c.t)} ${rNoPf(r) ? '<span class="chip red">Thiếu chứng từ</span>' : ''}${sw ? '<span class="chip red">⏳ chờ chị duyệt ' + (sw.op === 'delete' ? 'xoá' : 'sửa') + '</span>' : ''}</div>
      <div class="s">${esc([typeN(reqType(r)), r['Người yêu cầu'], r['Hạn chi'] ? 'cần trước ' + r['Hạn chi'] : '', c.more].filter(Boolean).join(' · '))}</div></div>
      <div style="text-align:right"><div class="num out">${money(r['Số tiền đề nghị'])}</div>${reqOver(r) ? '<span class="chip red" title="Vượt mức quản lý được chi, chờ chị duyệt">Chờ chi</span>' : chip(r._st === 'Chờ thanh toán' ? 'Đã duyệt · chờ chuyển tiền' : r._st)}</div></li>`; };
  /** Yêu cầu sửa, xoá thu chi (21/12): người khác sửa → chờ chị duyệt. Chị bấm Đồng ý là web đổi khoản đó. */
  const SXL = { type: 'Loại', amount: 'Số tiền', content: 'Nội dung', due: 'Hạn chi', project: 'Dự án', ref: 'Mã booking', decision: 'Trạng thái', status: 'Trạng thái', date: 'Ngày', method: 'Hình thức' };
  /** Đổi hình thức nằm ở đuôi Nội dung: tách thành một dòng riêng cho chị dễ thấy. */
  const sxRows = (diff) => Object.entries(diff || {}).flatMap(([k, [o, n]]) => { if (k !== 'content') return [[k, [o, n]]]; const a = splitHow(o), b = splitHow(n); return (a.text !== b.text ? [[k, [a.text, b.text]]] : []).concat(a.how !== b.how ? [['method', [a.how, b.how]]] : []); });
  const sxLi = (x) => `<li><div class="body"><div class="row"><span class="chip ${x.op === 'delete' ? 'red' : 'sun'}">${x.op === 'delete' ? '🗑 Xin xoá' : '✏️ Xin sửa'}</span><span class="small muted">${esc(x.kind === 'req' ? typeN(x.tk || 'Phiếu') : (x.tk || '') + ' đã ghi')} · ${esc(x.code)} · ${esc(x.by)} · ${esc(x.at)}</span></div>
      <div class="t" style="margin-top:3px">${esc(cleanT(x.title).t)} · <b>${money(x.amt)}</b></div>
      ${x.op === 'delete' ? '' : sxRows(x.diff).map(([k, [o, n]]) => `<div class="s">${esc(SXL[k] || k)}: <s>${esc(String(o || '(trống)').slice(0, 80))}</s> → <b>${esc(String(n || '(trống)').slice(0, 80))}</b></div>`).join('')}
      ${x.why ? `<div class="s">💬 ${esc(x.why)}</div>` : ''}</div>
      <div style="text-align:right;display:flex;flex-direction:column;gap:6px;align-items:flex-end">${x.st === 'wait' && S.user.role === 'chi' ? `<button class="btn" style="min-height:34px;padding:5px 12px" data-sxok="${esc(x.id)}">Đồng ý</button><button class="btn ghost" style="min-height:34px;padding:5px 12px" data-sxno="${esc(x.id)}">Không</button>` : chip(x.st === 'wait' ? 'Chờ chị duyệt' : x.st === 'ok' ? 'Chị đã đồng ý' : 'Chị không duyệt')}</div></li>`;
  const suaOld = (r) => `<li><div class="body"><div class="row"><span class="chip red">Yêu cầu sửa kiểu cũ</span><span class="small muted">${esc(r['Mã yêu cầu'])} · ${esc(r['Người yêu cầu'])} · ${esc(r['Ngày yêu cầu'])}</span></div>
      <div class="t" style="margin-top:3px">${esc(r['Nội dung'])}</div><div class="s">Lần trước bấm Đồng ý chưa đổi phiếu gốc. Mở phiếu gốc sửa tay, xong bấm Đã xử lý.</div></div>
      <div style="text-align:right;display:flex;flex-direction:column;gap:6px;align-items:flex-end">${r['Phiếu gốc'] ? `<button class="btn ghost" style="min-height:34px;padding:5px 12px" data-req="${esc(r['Phiếu gốc'])}">Mở phiếu gốc</button>` : ''}<button class="btn" style="min-height:34px;padding:5px 12px" data-suadone="${esc(r['Mã yêu cầu'])}">Đã xử lý</button></div></li>`;

  /** Khách cần chăm: gọn còn tên, điện thoại (bấm gọi), tình trạng, lưu ý. Bấm dòng để sửa ngay. */
  const careLi = (c) => `<li class="click" data-care="${esc(c['Customer ID'])}"><div class="body">
      <div class="t">${esc(c['Tên đơn vị'])}</div>
      <div class="s">📞 ${c['SĐT ưu tiên'] && String(c['SĐT ưu tiên']).replace(/\D/g, '').length >= 9 ? phoneLinks(String(c['SĐT ưu tiên']).split('|')[0].trim()) : '<span class="muted">chưa có số, bấm để thêm</span>'}${c['Ngày follow tiếp'] ? ' · gọi lại ' + esc(c['Ngày follow tiếp']) : ''}</div>
      ${c['Lưu ý'] ? `<div class="s">📝 ${esc(c['Lưu ý'])}</div>` : ''}
    </div>${chip(c['Trạng thái follow-up'] || 'Cần follow')}</li>`;

  const list = (items, fn, empty = 'Chưa có gì.') => (items.length ? `<ul class="list">${items.map(fn).join('')}</ul>` : `<div class="empty">${empty}</div>`);

  /* ---------- nút tắt & việc chờ chị duyệt ---------- */
  const SHORTCUTS = [
    ['quet', '📷', 'Quét đơn', 'quet_don'], ['giao', '📝', 'Giao việc', 'giao_viec'], ['khach', '🤝', 'Thêm khách', 'them_khach'], ['quick', '💵', 'Ghi thu chi', 'thuchi'],
    ['denghi', '🧾', 'Đề nghị chi', 'denghi'], ['duyetchi', '✅', 'Duyệt chi', 'duyetchi'], ['suco', '⚠️', 'Báo sự cố', 'suco'],
    ['nghi', '🗓️', 'Xin nghỉ', ''], ['ytuong', '💡', 'Ghi ý tưởng', 'chienluoc'], ['gopy', '💬', 'Góp ý', 'gopy'],
  ];
  function shortcuts() {
    const pend = can('duyetchi') ? D.requests().filter((r) => r._st === 'Chờ duyệt' && !myOver(r)).length : 0;
    const a = SHORTCUTS.filter(([k, , , p]) => !p || can(p));
    // 23/12: người chỉ làm một hai phòng, đứng quầy thì có nút vào thẳng phòng (điện thoại khỏi kéo menu dưới tới Các phòng)
    const my = S.user.role === 'chi' ? [] : ROOMS.filter((r) => ['sale', 'vanhanh', 'lamvuon'].includes(r.key) && can(r.perm));
    return `<div class="shortcuts">${S.user.role !== 'chi' && can('quay_ban') ? '<a class="sc" href="#quay" style="text-decoration:none;color:inherit"><span>🛒</span>Mở Quầy</a>' : ''}${my.map((r) => `<a class="sc" href="#phong-${r.key}" style="text-decoration:none;color:inherit"><span>${r.ic}</span>${esc(r.name)}</a>`).join('')}${a.map(([k, ic, n]) => `<button class="sc" data-sc="${k}"><span>${ic}</span>${n}${k === 'duyetchi' && pend ? ` <b class="cnt">${pend}</b>` : ''}</button>`).join('')}</div>`;
  }
  function runShortcut(k) {
    if (k === 'quet') { S.calView = 'quay'; S.focusScan = true; if (location.hash === '#lich') render(); else location.hash = '#lich'; return; }
    if (k === 'giao') return openTaskForm();
    if (k === 'khach') return openLeadForm();
    if (k === 'quick') return openQuick();
    if (k === 'denghi') return openRequest();
    if (k === 'duyetchi') { S.tcF = 'wait'; location.hash = '#thuchi'; return; }
    if (k === 'suco') return openIncident();
    if (k === 'nghi') return openLeaveForm();
    if (k === 'ytuong') return openIdeaForm('Ý tưởng');
    if (k === 'gopy') return openFeedback();
  }
  /** Mọi thứ đang chờ chị: việc Loại "Chờ duyệt" (Trợ lý, nhân viên đề xuất), việc đã nộp chờ kiểm tra, đơn nghỉ, đề nghị chi. */
  function approvals() {
    const dec = (S.data.tasks || []).filter((t) => t['Loại'] === 'Chờ duyệt' && !/Đã hủy|Hoàn thành/.test(t['Trạng thái'])).map(normTask);
    const check = D.openTasks().filter((t) => /Chờ kiểm tra|Chờ duyệt/.test(t['Trạng thái']));
    const leaves = (S.data.leaves || []).filter((l) => l['Trạng thái'] === 'Chờ duyệt');
    const reqs = can('duyetchi') ? D.requests().filter((r) => r._st === 'Chờ duyệt' && !myOver(r)) : [];
    const sx = S.user.role === 'chi' ? (S.data.sx || []).filter((x) => x.st === 'wait') : []; // yêu cầu sửa, xoá thu chi (21/12)
    return { dec, check, leaves, reqs, sx, n: dec.length + check.length + leaves.length + reqs.length + sx.length };
  }
  const decLi = (t) => `<li class="click" data-dec="${esc(t['Mã'])}"><div class="body">
      <div class="t">${esc(t['Công việc'])}</div>
      <div class="s">${[t['Bộ phận'], t['Người làm'] ? 'đề xuất: ' + t['Người làm'] : '', t['Người giao'] ? 'từ ' + t['Người giao'] : '', t['Hạn'] ? 'hạn ' + t['Hạn'] : ''].filter(Boolean).map(esc).join(' · ')}</div>
      ${t['Kết quả cần đạt'] ? `<div class="s">🎯 ${esc(String(t['Kết quả cần đạt']).slice(0, 120))}</div>` : ''}
    </div><div class="due">${chip(t['Cần chị duyệt'] || 'Chờ duyệt')}</div></li>`;

  /* Ô Chờ chị duyệt: chia cụm; cụm Các phòng có tab từng phòng (việc chờ chị của phòng đó + nút mở phòng ở đúng mục duyệt). */
  const AP_ROOM = { chienluoc: 'chienluoc', sanpham: 'sanpham-duyet', marketing: 'marketing-tongquan', sale: 'sale', vanhanh: 'vanhanh', lamvuon: 'lamvuon', taichinh: 'taichinh', kehoach: 'kehoach' };
  const roomOfDept = (d) => (ROOMS.find((r) => r.depts.includes(d)) || {}).key || 'kehoach';
  function apMkt() {
    if (S.apMkt || S.apMktLoading || !can('marketing')) return S.apMkt;
    S.apMktLoading = true;
    fetch('marketing-api.php?a=data', { credentials: 'same-origin' }).then((r) => r.json()).then((j) => {
      const t = (j.data && j.data.tabs) || {};
      S.apMkt = { camps: (t['Chiến dịch'] || []).filter((c) => /Nháp|Chờ/i.test(c['Trạng thái'])), content: (t['Nội dung'] || []).filter((c) => /Chưa duyệt|Chờ/i.test(c['Duyệt nội dung'])),
        offers: (t['Mã ưu đãi'] || []).filter((c) => /Chưa duyệt|Chờ/i.test(c['Tình trạng'])) };
    }).catch(() => { S.apMkt = { err: 1, camps: [], content: [], offers: [] }; }).finally(() => { S.apMktLoading = false; if (route() === 'homnay') render(); });
    return null;
  }
  /* SOS (chị dặn 19/12): bộ phận bấm SOS trong hồ sơ trường khi cần Founder vào xử lý; hiện ở Hôm nay của chị và Phòng Vận hành. */
  function sosLoad() {
    if (S.sos || S.sosLoading) return S.sos;
    S.sosLoading = true;
    fetch('chotdoan-api.php?op=sos', { credentials: 'same-origin' }).then((r) => r.json()).then((j) => { S.sos = j.ok ? j.sos || [] : []; })
      .catch(() => { S.sos = []; }).finally(() => { S.sosLoading = false; if (['homnay', 'phong'].includes(route())) render(); });
    return null;
  }
  /* Đoàn mới cọc (chị dặn 19/12): Sale nhận cọc là Vận hành thấy liền, số đỏ ở Phòng Vận hành, đoàn đến sớm nhất lên đầu. */
  function vhNewLoad() {
    if (!can('phong_vanhanh')) return [];
    if ((S.vhNewL && Date.now() - (S.vhNewAt || 0) < 120000) || S.vhNewLoading) return S.vhNewL;
    S.vhNewLoading = true;
    fetch('chotdoan-api.php?op=vhnew', { credentials: 'same-origin' }).then((r) => r.json()).then((j) => { S.vhNewL = j.ok ? j.rows || [] : []; S.vhHold = j.ok ? j.holds || 0 : 0; })
      .catch(() => { S.vhNewL = S.vhNewL || []; }).finally(() => { S.vhNewLoading = false; S.vhNewAt = Date.now(); const n = (S.vhNewL || []).filter((x) => !x.ack).length; const ch = n !== S.vhNew || S.vhHold !== S.vhHoldSeen; S.vhNew = n; S.vhHoldSeen = S.vhHold; if (ch || ['homnay', 'phong'].includes(route())) render(); });
    return S.vhNewL;
  }
  function vhNewCard() {
    const L = vhNewLoad() || [];
    if (!L.length) return '';
    const nw = L.filter((x) => !x.ack).length;
    const dd = (x) => x.date ? x.date.slice(8, 10) + '/' + x.date.slice(5, 7) : 'chưa có ngày';
    return `<div class="card" style="border:2px solid ${nw ? '#e2a29b;background:#fff6f5' : '#e8dccb'}"><h2>💰 Đoàn đã cọc chờ Vận hành chuẩn bị · ${L.length}${nw ? ` <span class="chip red">${nw} mới</span>` : ''}</h2>`
      + L.map((x) => `<div class="vh-line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${esc(x.name)}</b><span class="small muted">${esc(dd(x))}${x.kids ? ' · ' + x.kids + ' bé' : ''}${x.owner ? ' · ' + esc(x.owner) : ''} · ${x.coc ? 'Tài chính đã nhận cọc' : 'Sale báo đã cọc'}</span>`
        + (x.ack ? `<span class="chip green">Đã nhận · ${esc(x.ack.by || '')}</span>` : `<span class="chip red">Mới</span><button class="btn sm" data-vhack="${esc(x.cid)}">Đã nhận</button>`)
        + `<a class="btn sm ghost" href="chotdoan.php?cid=${encodeURIComponent(x.cid)}">Mở hồ sơ</a></div>`).join('')
      + '<p class="small muted" style="margin:8px 0 0">Ưu tiên đoàn đến sớm nhất. Đoàn tự rời ô này khi Vận hành tích xong bước chuẩn bị.</p></div>';
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vhack]'); if (!b) return; e.preventDefault(); const cid = b.dataset.vhack; b.disabled = true;
    try { const r = await fetch('chotdoan-api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': S.csrf }, body: JSON.stringify({ op: 'vhAck', cid }) });
      const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Lỗi'); S.vhNewAt = 0; S.vhNewL = (S.vhNewL || []).map((x) => x.cid === cid ? { ...x, ack: { by: S.user.name } } : x); S.vhNew = Math.max(0, (S.vhNew || 1) - 1); render(); }
    catch (err) { b.disabled = false; S.toast = 'Chưa lưu được: ' + err.message; toast(); }
  });
  /* 23/12 chị dặn: ngày có đoàn thì Vận hành phải nhớ xuất kho và ghi thu chi. Hôm qua còn thiếu thì nhắc tiếp. */
  function doanNhac() {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    return [addD(t0, -1), t0].map((d) => {
      const L = (S.data.bookings || []).filter((b) => { const x = pdate(b['Ngày trải nghiệm']); return x && +x === +d && !/huỷ|hủy|mất/i.test((b['Giai đoạn'] || '') + (b['Tình trạng cọc'] || '')); });
      if (!L.length) return '';
      const same = (v) => { const x = pdate(v); return x && +x === +d; };
      const out = (S.data.khoOut || []).some(same), n = (S.data.quick || []).filter((x) => same(x['Ngày giao dịch'])).length;
      if (+d !== +t0 && out && n) return '';
      const row = (ok, t, s, href, b) => `<div class="vh-line" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="chip ${ok ? 'green' : 'red'}">${ok ? '✓ Đã ghi' : 'Chưa ghi'}</span><b>${t}</b><span class="small muted" style="flex:1">${s}</span><a class="btn sm${ok ? ' ghost' : ''}" href="${href}">${b}</a></div>`;
      return `<div class="card" style="border:2px solid #f4ab1f"><h2>🚌 ${+d === +t0 ? 'Hôm nay' : 'Hôm qua'} có đoàn: nhớ xuất kho, ghi thu chi</h2><p class="small muted" style="margin:0 0 6px">${esc(L.map((b) => `${b['Khách / đoàn']} · ${num(b['Tổng khách'])} khách`).join('; '))}</p>
        ${row(out, 'Xuất kho', 'Nguyên vật liệu, đồ hoạt động dùng cho đoàn', '#kho', 'Mở kho')}${row(n > 0, 'Thu chi', n ? n + ' khoản trong ngày, còn thiếu thì ghi thêm' : 'Mọi khoản thu, chi của đoàn, có ảnh hoá đơn', '#thuchi', 'Ghi thu chi')}</div>`;
    }).join('');
  }
  function sosCard() {
    const L = sosLoad() || [];
    if (!L.length) return '';
    const boss = S.user.role === 'chi';
    return `<div class="card" style="border:2px solid #e2a29b;background:#fff6f5"><h2>🆘 SOS cần chị xử lý · ${L.length}</h2>${L.map((x) => `<div class="vh-line"><b>${esc(x.name || x.cid)}</b> <span class="small muted">${esc(x.dept)} · ${esc(x.by)} · ${esc(String(x.at || '').slice(11, 16))} ${esc(String(x.at || '').slice(8, 10) + '/' + String(x.at || '').slice(5, 7))}</span><div>${esc(x.t)}</div>`
      + (boss ? `<div class="row" style="gap:6px;margin-top:6px"><input id="sosFix-${esc(x.code)}" placeholder="Chị xử lý thế nào (không bắt buộc)" style="flex:1;min-width:160px"><button class="btn sm" data-sosdone="${esc(x.code)}">Đã xử lý</button></div>` : '')
      + '</div>').join('')}<p class="small muted" style="margin:8px 0 0">Ghi cả vào Founder OS, tab SOS.</p></div>`;
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sosdone]'); if (!b) return; e.preventDefault(); const code = b.dataset.sosdone; b.disabled = true;
    try { const r = await fetch('chotdoan-api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': S.csrf }, body: JSON.stringify({ op: 'sosDone', code, fix: (document.getElementById('sosFix-' + code) || {}).value || '' }) });
      const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Lỗi'); S.sos = (S.sos || []).filter((x) => x.code !== code); render(); }
    catch (err) { b.disabled = false; S.toast = 'Chưa đóng được SOS: ' + err.message; toast(); }
  });
  /* Phòng Tài chính: tóm tắt cọc chờ xác nhận, chờ chuyển tiền, ngân sách chờ duyệt (taichinh-api.php?a=sum), lấy khi mở trang. */
  function apFin() {
    if (S.apFin || S.apFinLoading || !can('taichinh')) return S.apFin;
    S.apFinLoading = true;
    fetch('taichinh-api.php?a=sum', { credentials: 'same-origin' }).then((r) => r.json()).then((j) => { S.apFin = j.ok ? j.data : { err: 1 }; })
      .catch(() => { S.apFin = { err: 1 }; }).finally(() => { S.apFinLoading = false; if (['homnay', 'phong'].includes(route())) render(); });
    return null;
  }
  function apRoomBody(key, ap) {
    const tk = ap.dec.concat(ap.check).filter((t) => roomOfDept(t['Bộ phận']) === key);
    const tasks = tk.length ? `<div class="sec" style="margin-top:0">Việc chờ chị · ${tk.length}</div>${list(tk, (t) => (t['Loại'] === 'Chờ duyệt' ? decLi(t) : taskLi(t)))}` : '';
    let more = '';
    if (key === 'chienluoc') {
      const pj = D.projects().filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || '') && (/chờ/i.test(p['Duyệt']) || /dự thảo/i.test(p['Trạng thái kế hoạch'])));
      const id = (S.data.ideas || []).filter((x) => /Mới|Đang cân nhắc/.test(x['Trạng thái']));
      more = (pj.length ? `<div class="sec">Dự án chờ chị duyệt · ${pj.length}</div>${list(pj, (p) => `<li class="click" onclick="location.hash='#dinhhuong-da:${esc(p['Project ID'])}'"><div class="body"><div class="t">${esc(p['Tên dự án chiến lược'])}</div><div class="s">${esc([p['Project ID'], p['Người chủ trì'], p['Ngân sách'] ? money(p['Ngân sách']) : ''].filter(Boolean).join(' · '))}</div></div>${chip('Chờ duyệt')}</li>`)}` : '')
        + (id.length ? `<div class="sec">Ý tưởng mới · ${id.length}</div>${list(id, (x) => `<li><div class="body"><div class="t">${esc(x['Nội dung'] || x['Tên'] || x['Mã'])}</div></div>${chip(x['Trạng thái'])}</li>`)}` : '');
    } else if (key === 'marketing') {
      const m = apMkt();
      if (!m) more = '<div class="empty">Đang lấy dữ liệu Marketing OS…</div>';
      else if (m.err) more = '<div class="empty">Chưa đọc được Marketing OS, bấm Mở phòng để xem.</div>';
      else {
        const li = (t, s, st) => `<li><div class="body"><div class="t">${esc(t)}</div><div class="s">${esc(s)}</div></div>${chip(st)}</li>`;
        more = (m.camps.length ? `<div class="sec">Chiến dịch chờ duyệt · ${m.camps.length}</div>${list(m.camps, (c) => li(c['Chương trình'], c['Mã chiến dịch'], c['Trạng thái']))}` : '')
          + (m.content.length ? `<div class="sec">Bài, clip chờ duyệt · ${m.content.length}</div>${list(m.content, (c) => li(c['Chủ đề'] || c['Mã nội dung'], [c['Mã nội dung'], c['Định dạng'], c['Mã chiến dịch']].filter(Boolean).join(' · '), c['Duyệt nội dung']))}` : '')
          + (m.offers.length ? `<div class="sec">Mã ưu đãi chờ duyệt · ${m.offers.length}</div>${list(m.offers, (c) => li(c['Tên ưu đãi'] || c['Mã'], c['Mã'], c['Tình trạng']))}` : '');
      }
    } else if (key === 'taichinh') {
      const f = apFin() || {};
      const go = (h, t, s, n, c) => `<li class="click" onclick="location.hash='#phong-taichinh-${h}'"><div class="body"><div class="t">${esc(t)}</div><div class="s">${esc(s)}</div></div>${chip(n + ' mục', c)}</li>`;
      const rows = [];
      if (f.coc && f.coc.length) rows.push(go('cho', 'Tiền cọc đoàn chờ Tài chính xác nhận', f.coc.map((c) => c.name + (c.amt ? ' ' + money(c.amt) : '')).slice(0, 3).join(' · '), f.coc.length));
      if (f.req && f.req.ok[0]) rows.push(go('cho', 'Chị đã duyệt, chờ chuyển tiền', money(f.req.ok[1]), f.req.ok[0]));
      if (f.bud) rows.push(go('duyet', 'Đề xuất ngân sách dự án chờ chị duyệt', 'Duyệt hoặc không duyệt trong Phòng Tài chính', f.bud));
      if (f.kiot) rows.push(go('kiot', 'Hoá đơn quầy bị sửa, xoá, huỷ chưa ai xem', 'Quầy bán hàng', f.kiot));
      more = (rows.length ? `<div class="sec">Tiền cần xử lý</div><ul class="list">${rows.join('')}</ul>` : (S.apFinLoading ? '<div class="empty">Đang lấy số Phòng Tài chính…</div>' : ''))
        + (ap.reqs.length ? `<div class="sec">Đề nghị chi · ${ap.reqs.length}</div>${list(ap.reqs, reqLi)}` : '');
    } else if (key === 'kehoach') {
      more = ap.leaves.length ? `<div class="sec">Đơn nghỉ · ${ap.leaves.length}</div>${list(ap.leaves, leaveLi)}` : '';
    } else if (key === 'sanpham') {
      more = '<p class="small muted" style="margin:8px 0 0">Món, giá, combo chờ chị duyệt nằm ở mục Cần xử lý của Phòng Sản phẩm.</p>';
    } else if (key === 'sale') {
      more = '<p class="small muted" style="margin:8px 0 0">Hoa hồng, báo giá cần xử lý nằm trong Phòng Sale.</p>';
    }
    return (tasks + more) || `<div class="empty">Phòng này không có việc chờ chị.</div>`;
  }
  const apRoomCount = (key, ap) => {
    let n = ap.dec.concat(ap.check).filter((t) => roomOfDept(t['Bộ phận']) === key).length;
    if (key === 'chienluoc') n += D.projects().filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || '') && (/chờ/i.test(p['Duyệt']) || /dự thảo/i.test(p['Trạng thái kế hoạch']))).length;
    if (key === 'marketing' && S.apMkt && !S.apMkt.err) n += S.apMkt.camps.length + S.apMkt.content.length + S.apMkt.offers.length;
    if (key === 'taichinh') { const f = S.apFin && !S.apFin.err ? S.apFin : null; n += ap.reqs.length + (f ? f.coc.length + f.bud : 0); }
    if (key === 'kehoach') n += ap.leaves.length;
    return n;
  };
  const leaveLi = (l) => `<li class="click" data-leave="${esc(l['Mã'])}"><div class="body"><div class="t">${esc(l['Người nghỉ'])} xin nghỉ ${esc(l['Từ ngày'])}${l['Đến ngày'] && l['Đến ngày'] !== l['Từ ngày'] ? ' – ' + esc(l['Đến ngày']) : ''}</div><div class="s">${esc(l['Lý do'])}</div></div>${chip('Chờ duyệt')}</li>`;
  function apCard(ap) {
    apMkt(); apFin();
    const rooms = ROOMS.map((r) => [r.key, r, apRoomCount(r.key, ap)]);
    const roomN = rooms.reduce((a, x) => a + x[2], 0) - ap.dec.length - ap.check.length - ap.reqs.length - ap.leaves.length - ap.sx.length;
    const tabs = [['dec', 'Cần chị quyết', ap.dec.length], ['check', 'Việc đã nộp', ap.check.length], ['leave', 'Đơn nghỉ', ap.leaves.length], ['req', 'Đề nghị chi', ap.reqs.length]].concat(ap.sx.length ? [['sx', 'Xin sửa thu chi', ap.sx.length]] : []).concat([['room', 'Các phòng', rooms.reduce((a, x) => a + x[2], 0)]]);
    if (!S.apTab || !tabs.some((t) => t[0] === S.apTab)) S.apTab = (tabs.find((t) => t[2]) || tabs[tabs.length - 1])[0];
    const total = ap.n + Math.max(0, roomN);
    const seg = `<div class="seg apseg">${tabs.map(([k, l, n]) => `<button data-aptab="${k}" class="${S.apTab === k ? 'on' : ''}">${l}${n ? ` <b class="cnt">${n}</b>` : ''}</button>`).join('')}</div>`;
    let body;
    if (S.apTab === 'dec') body = list(ap.dec, (t) => decLi(t), 'Không có việc nào chờ chị quyết.');
    else if (S.apTab === 'check') body = list(ap.check, checkLi, 'Không có việc nào đã nộp chờ chị xem.');
    else if (S.apTab === 'leave') body = list(ap.leaves, leaveLi, 'Không có đơn nghỉ chờ duyệt.');
    else if (S.apTab === 'req') body = list(ap.reqs, reqLi, 'Không có đề nghị chi chờ duyệt.');
    else if (S.apTab === 'sx') body = list(ap.sx, sxLi, 'Không có yêu cầu sửa, xoá thu chi.');
    else {
      if (!S.apRoom) S.apRoom = (rooms.find((x) => x[2]) || rooms[0])[0];
      body = `<div class="seg apseg apsub">${rooms.map(([k, r, n]) => `<button data-aproom="${k}" class="${S.apRoom === k ? 'on' : ''}">${r.ic} ${esc(r.name.replace('Phòng ', ''))}${n ? ` <b class="cnt">${n}</b>` : ''}</button>`).join('')}</div>${apRoomBody(S.apRoom, ap)}
        <a class="btn ghost" style="margin-top:10px" href="#phong-${AP_ROOM[S.apRoom]}">Mở ${esc(ROOMS.find((x) => x.key === S.apRoom).name)} ↗</a>`;
    }
    return `<div class="card approve" style="margin-bottom:14px"><h2>🗳 Chờ chị duyệt · ${total}</h2>${seg}<div class="apbody">${body}</div></div>`;
  }
  /* ---------- các trang ---------- */
  /* ---------- cọc vé web: khách gửi ảnh chuyển khoản qua link, Sale / Tài chính / chị xác nhận (19/12) ---------- */
  const cocMay = () => S.user.role === 'chi' || can('khach') || can('taichinh');
  function cocBlock(w) {
    const code = w['Mã đặt chỗ'], st = w._coc || '', paid = /^đã/i.test(w['Thanh toán'] || '');
    const img = `<a href="coc.php?img=${encodeURIComponent(code)}" target="_blank" rel="noopener"><img src="coc.php?img=${encodeURIComponent(code)}" alt="Ảnh chuyển khoản cọc" style="max-width:100%;max-height:420px;border-radius:12px;border:1px solid var(--line);margin-top:8px"></a>`;
    if (st === 'cho') return `<div class="banner" style="margin:10px 0 0"><b>📸 Khách đã gửi ảnh cọc lúc ${esc(w._cocAt || '')}</b>${w._cocAmt ? ' · khách ghi ' + money(w._cocAmt) : ''}<div class="small">Mở app ngân hàng xem tiền đã vào chưa, đúng số tiền thì xác nhận.</div>${img}
      ${cocMay() ? `<div class="row" style="margin-top:8px;gap:8px"><button class="btn sun" data-cocok="${esc(code)}">✓ Đúng, xác nhận cọc</button><button class="btn ghost" data-cocbad="${esc(code)}">Chưa đúng</button></div>` : '<div class="small muted">Sale, Tài chính hoặc chị xác nhận.</div>'}</div>`;
    if (st === 'ok') return `<div class="row" style="margin-top:8px"><span class="chip green">✓ Vườn đã xác nhận cọc ${w._cocAmt ? money(w._cocAmt) : ''}</span><a class="small" href="coc.php?img=${encodeURIComponent(code)}" target="_blank" rel="noopener">Xem ảnh cọc</a></div>`;
    return (st === 'sai' ? `<div class="msg err" style="margin-top:10px">Ảnh cọc trước chưa đúng: ${esc(w._cocWhy || '')}. Chờ khách gửi lại.</div>` : '') +
      (!paid && (cocMay() || can('quet_don')) ? `<div class="row" style="margin-top:10px;gap:8px"><button class="btn ghost" data-coclink="${esc(code)}">🔗 Link gửi khách: quét QR cọc + gửi ảnh chuyển khoản</button></div>` : '');
  }
  async function cocLoad(force) {
    if (!(cocMay() || can('quet_don')) || (S.cocAt && !force && Date.now() - S.cocAt < 60000)) return;
    S.cocAt = Date.now();
    try { const j = await api('veCocList'); S.cocList = j.list; if (['lich', 'homnay'].includes(route())) render(); } catch (e) { /* phụ */ }
  }
  function cocPending() {
    cocLoad();
    const L = (S.cocList || []).filter((x) => x.st === 'cho');
    if (!L.length) return '';
    return `<div class="card" style="margin-bottom:14px;border-left:5px solid var(--sun)"><h2>📸 Cọc vé web chờ xác nhận · ${L.length}</h2><ul class="list">${L.map((x) => `<li class="click" data-don="${esc(x.code)}"><div class="body"><b>${esc(x.name || x.code)}</b> · ${esc(x.code)}<div class="s">Gửi ảnh ${esc(x.at)}${x.amt ? ' · ghi ' + money(x.amt) : ''}${x.want ? ' · cọc cần ' + money(x.want) : ''}${x.day ? ' · ngày đến ' + esc(x.day) : ''}</div></div><span class="chip amber">Xem ảnh</span></li>`).join('')}</ul></div>`;
  }
  function cocBind() {
    document.querySelectorAll('[data-coclink]').forEach((b) => (b.onclick = async () => {
      try { const j = await api('veCocLink', null, '&code=' + encodeURIComponent(b.dataset.coclink));
        try { await navigator.clipboard.writeText(j.link); } catch (e) { /* máy không cho chép */ }
        const el = sheet(`<h2>Link gửi khách</h2><p class="small muted">Đã chép link. Dán vào Zalo / tin nhắn cho khách. Khách mở link thấy mã QR cọc đúng số tiền, chuyển xong gửi ảnh, vườn xác nhận ở đây.</p><input readonly value="${esc(j.link)}" style="width:100%" onclick="this.select()">`);
        const i = el.querySelector('input'); if (i) i.select();
      } catch (e) { alertMsg(e.message); }
    }));
    document.querySelectorAll('[data-cocok]').forEach((b) => (b.onclick = () => {
      const code = b.dataset.cocok, w = (S.don && S.don.rows || []).find((x) => x['Mã đặt chỗ'] === code) || {};
      const el = sheet(`<h2>Xác nhận cọc ${esc(code)}</h2><form class="form"><label>Số tiền cọc đã vào tài khoản<input name="amt" inputmode="numeric" value="${num(w._cocAmt) || num(w['Cọc']) || ''}"></label><p class="small muted">Chỉ bấm khi app ngân hàng báo tiền đã vào. Xác nhận xong vé chuyển "Đã cọc", ghi về Sales OS · Đặt vé Web.</p><button class="btn">Xác nhận đã nhận cọc</button></form>`);
      el.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target);
        try { await api('veCoc', { code, ok: 1, amt: f.get('amt') }); el.remove(); S.toast = 'Đã xác nhận cọc ' + code; S.cocAt = 0; await cocLoad(true); donLookup(code); toast(); } catch (er) { alertMsg(er.message); } };
    }));
    document.querySelectorAll('[data-cocbad]').forEach((b) => (b.onclick = () => {
      const code = b.dataset.cocbad;
      const el = sheet(`<h2>Ảnh cọc chưa đúng</h2><form class="form"><label>Lý do (khách sẽ thấy khi mở lại link)<input name="why" placeholder="Chưa thấy tiền vào / sai số tiền / ảnh mờ"></label><button class="btn">Lưu</button></form>`);
      el.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target);
        try { await api('veCoc', { code, ok: 0, why: f.get('why') }); el.remove(); S.toast = 'Đã báo khách gửi lại'; S.cocAt = 0; await cocLoad(true); donLookup(code); toast(); } catch (er) { alertMsg(er.message); } };
    }));
  }
  /* ---------- quét QR đơn khách (vé web: vuoncuangoai.com/quay/?b=VCN-…) ---------- */
  async function donLookup(raw) {
    const q = String(raw || '').trim(); if (!q) return;
    const m = q.match(/[?&]b=([^&#\s]+)/); const code = m ? decodeURIComponent(m[1]) : q;
    S.don = { q: code, loading: true };
    camStop(); render();
    try { const j = await api('don', null, '&q=' + encodeURIComponent(code)); S.don = { q: code, rows: j.rows, byCode: !!j.code }; }
    catch (e) { S.don = { q: code, err: e.message }; }
    if (route() === 'lich') render();
  }
  function donResult() {
    const r = S.don;
    if (!r || !r.q) return '';
    if (r.loading) return '<div class="card"><div class="empty">Đang tìm đơn…</div></div>';
    if (r.err) return `<div class="msg err">${esc(r.err)}</div>`;
    if (!r.rows || !r.rows.length) return `<div class="card"><div class="empty">Không thấy đơn <b>${esc(r.q)}</b>. Đơn đặt trên web trong 30 ngày gần đây mới có ở đây. Kiểm lại mã, hoặc hỏi số điện thoại của khách rồi gõ vào ô trên.</div></div>`;
    if (r.rows.length > 1) return `<div class="card"><h2>${r.rows.length} đơn của số này</h2><ul class="list">${r.rows.map((w) => `<li class="click" data-don="${esc(w['Mã đặt chỗ'])}"><div class="body"><b>${esc(w['Mã đặt chỗ'])}</b> · ${esc(w['Họ tên'])}<div class="s">${esc(fdate(pdate(w['Ngày đến'])))} · ${esc(w['Gói'])}</div></div>${chip(w['Trạng thái'])}</li>`).join('')}</ul></div>`;
    const w = r.rows[0], d = pdate(w['Ngày đến']), n = days(d);
    const huy = /huỷ|hủy/i.test(w['Trạng thái'] || '');
    const items = String(w['Món đặt trước'] || '').split(/\n|;|\s\|\s/).map((x) => x.trim()).filter(Boolean);
    const warn = huy ? 'Đơn này đã huỷ.' : n === null ? '' : n !== 0 ? `Vé cho ngày ${d.getDate()}/${d.getMonth() + 1}, không phải hôm nay (${rel(d)}).` : '';
    return `<div class="card don${huy ? ' huy' : ''}">
      <div class="row">${chip(w['Trạng thái'])}${chip(w['Thanh toán'])}${w['Check-in lúc'] ? '<span class="chip green">Đã check-in</span>' : ''}</div>
      <h2 style="margin-top:8px;font-size:20px">${esc(w['Họ tên'])}</h2>
      <div class="s"><b>${esc(w['Mã đặt chỗ'])}</b> · ${esc(fdate(d))}${n === 0 ? ' · <b>hôm nay</b>' : ''}</div>
      ${warn ? `<div class="msg err" style="margin-top:10px">⚠️ ${esc(warn)}</div>` : ''}
      ${huy ? '' : cocBlock(w)}
      <div class="sec">Khách gồm</div>
      <div class="donppl"><span><b>${num(w['Người lớn'])}</b> người lớn</span><span><b>${num(w['Bé 3-12'])}</b> bé 3–12</span><span><b>${num(w['Bé dưới 3'])}</b> bé dưới 3</span></div>
      <div class="sec">Đơn gồm</div>
      <ul class="acts">${w['Gói'] ? `<li>🎟️ ${esc(w['Gói'])}</li>` : ''}${items.map((x) => `<li>🍲 ${esc(x)}</li>`).join('')}${!w['Gói'] && !items.length ? '<li class="muted">Chưa có món hay gói nào</li>' : ''}</ul>
      ${w['Ghi chú khách'] ? `<div class="banner" style="margin:10px 0 0">📝 ${esc(w['Ghi chú khách'])}</div>` : ''}
      ${kv([['Tổng', w['Tổng'] ? money(w['Tổng']) : ''], ['Đã trả', w['Đã trả'] ? money(w['Đã trả']) : ''], ['Còn lại', w['Còn lại'] ? `<b>${money(w['Còn lại'])}</b>` : ''],
        ['Điện thoại', phoneLinks(w['SĐT'])], ['Check-in', esc([w['Check-in lúc'], w['Nhân viên check-in']].filter(Boolean).join(' · '))], ['Nguồn', esc(w['Nguồn'])]])}
      ${!huy && n === 0 && !w['Check-in lúc'] && can('quet_don') ? `<button class="btn sun" style="margin-top:12px;width:100%" data-qci="${esc(w['Mã đặt chỗ'])}">✓ Check-in khách đã đến</button>` : ''}
      <p class="small muted" style="margin:12px 0 0">Lấy từ Sales OS · Đặt vé Web. Check-in ở đây ghi về Sales OS (trang Quầy trên website chưa thấy lượt này).</p></div>`;
  }
  /* ---------- Quầy: lịch khách trong ngày (người, món cho bếp, check-in) ---------- */
  const foodOf = (s) => String(s || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(.*?)\s*[×x]\s*(\d+)\s*$/); return m ? [m[1].trim(), +m[2]] : [x, 1]; });
  function quayDay() {
    if (!can('lich_le') && !can('lich_doan')) return '';
    const off = S.qOff || 0, day = new Date(today()); day.setDate(day.getDate() + off);
    const same = (d) => d && d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate();
    const le = (S.data.walkins || []).filter((w) => !/huỷ|hủy/i.test(w['Trạng thái'] || '') && same(pdate(w['Ngày đến'])));
    const doan = (S.data.bookings || []).filter((b) => same(pdate(b['Ngày trải nghiệm'])) && !/huỷ|hủy|mất/i.test((b['Giai đoạn'] || '') + (b['Tình trạng cọc'] || '')));
    const ad = le.reduce((a, w) => a + num(w['Người lớn']), 0), kd = le.reduce((a, w) => a + num(w['Bé 3-12']) + num(w['Bé dưới 3']), 0);
    const food = {}; le.forEach((w) => foodOf(w['Món đặt trước']).forEach(([n, q]) => (food[n] = (food[n] || 0) + q)));
    const fl = Object.entries(food).sort((a, b) => b[1] - a[1]), done = le.filter((w) => w['Check-in lúc']).length;
    const ciCell = (w) => w['Check-in lúc'] ? `<span class="chip green">✓ Đã đến ${esc(String(w['Check-in lúc']).slice(-5))}</span>${w['Nhân viên check-in'] ? `<div class="small muted">${esc(w['Nhân viên check-in'])}</div>` : ''}`
      : can('quet_don') && off === 0 ? `<button class="btn sm sun" data-qci="${esc(w['Mã đặt chỗ'])}">✓ Check-in</button>` : '<span class="small muted">Chưa đến</span>';
    return `<div class="card qday"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><h2 style="margin:0">📅 Khách ${off === 0 ? 'hôm nay' : off === 1 ? 'ngày mai' : off === -1 ? 'hôm qua' : ''} · ${day.getDate()}/${day.getMonth() + 1}</h2>
        <span class="row" style="gap:6px"><button class="btn sm ghost" data-qday="-1" aria-label="Ngày trước">‹</button>${off ? '<button class="btn sm ghost" data-qday="0">Hôm nay</button>' : ''}<button class="btn sm ghost" data-qday="1" aria-label="Ngày sau">›</button></span></div>
      ${doan.length ? `<div class="sec">Đoàn · ${doan.length}</div><ul class="list">${doan.map((b) => `<li><div class="body"><b>${esc(b['Khách / đoàn'])}</b><div class="s">${num(b['Trẻ em'])} bé · ${num(b['Người lớn'])} người lớn · ${esc([b['Giờ đến'], b['Giờ rời']].filter(Boolean).join('–') || b['Ca'] || '')}${b['Phần ăn'] ? ' · ' + esc(b['Phần ăn']) : ''}</div></div>${chip(b['Tình trạng cọc'] || b['Giai đoạn'])}</li>`).join('')}</ul>` : ''}
      <div class="sec">Khách lẻ · ${le.length} đơn · đã check-in ${done}/${le.length}</div>
      ${le.length ? `<div class="qkit">🍲 Bếp cần chuẩn bị cho <b>${ad} người lớn</b> và <b>${kd} bé</b>${fl.length ? `<table class="qkt"><thead><tr><th>Món đặt trước</th><th>Số phần</th></tr></thead><tbody>${fl.map(([n, q]) => `<tr><td>${esc(n)}</td><td><b>${q}</b></td></tr>`).join('')}</tbody></table>` : '<div class="small muted">Chưa có món đặt trước.</div>'}</div>
      <div class="scroll"><table class="qlt"><thead><tr><th>Khách</th><th>Người lớn</th><th>Bé</th><th>Gói, món</th><th>Check-in</th></tr></thead><tbody>${le.map((w) => `<tr><td><a href="#" data-don="${esc(w['Mã đặt chỗ'])}"><b>${esc(w['Họ tên'])}</b></a><div class="small muted">${esc(w['Mã đặt chỗ'])}${w['Thanh toán'] ? ' · ' + esc(w['Thanh toán']) : ''}</div></td><td>${num(w['Người lớn'])}</td><td>${num(w['Bé 3-12']) + num(w['Bé dưới 3'])}</td><td>${esc(w['Gói'] || '')}${w['Món đặt trước'] ? `<div class="small">🍲 ${esc(w['Món đặt trước'])}</div>` : ''}${w['Ghi chú khách'] ? `<div class="small muted">📝 ${esc(w['Ghi chú khách'])}</div>` : ''}</td><td>${ciCell(w)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Ngày này chưa có đơn khách lẻ.</div>'}</div>`;
  }
  async function quayCheckin(code, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu…'; }
    try {
      const j = await api('checkin', { code });
      const w = (S.data.walkins || []).find((x) => x['Mã đặt chỗ'] === code);
      const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      if (w) { w['Check-in lúc'] = (j.result && j.result.at) || (now.getDate() + '/' + (now.getMonth() + 1) + '/' + now.getFullYear() + ' ' + hm); w['Nhân viên check-in'] = w['Nhân viên check-in'] || (S.user && S.user.name) || ''; }
      if (S.don && S.don.rows) S.don.rows.forEach((r) => { if (r['Mã đặt chỗ'] === code && w) { r['Check-in lúc'] = w['Check-in lúc']; r['Nhân viên check-in'] = w['Nhân viên check-in']; } });
      S.toast = 'Đã check-in ' + ((w && w['Họ tên']) || code); render(); toast();
    } catch (e) { if (btn) { btn.disabled = false; btn.textContent = '✓ Check-in'; } alertMsg('Chưa check-in được: ' + e.message); }
  }
  function camStop() {
    clearTimeout(S.camT);
    if (S.cam) { S.cam.getTracks().forEach((t) => t.stop()); S.cam = null; }
  }
  async function camStart() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return alertMsg('Máy này không mở được camera trên trình duyệt. Gõ mã vé vào ô.');
    try { S.cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
    catch (e) { return alertMsg('Chưa mở được camera. Cho phép trình duyệt dùng camera rồi bấm lại.'); }
    render();
  }
  let qrReader = null;
  async function qrDecoder() {
    if (qrReader) return qrReader;
    if ('BarcodeDetector' in window) {
      try {
        const fm = await window.BarcodeDetector.getSupportedFormats();
        if (fm.includes('qr_code')) { const bd = new window.BarcodeDetector({ formats: ['qr_code'] }); return (qrReader = async (v) => { const r = await bd.detect(v); return r[0] && r[0].rawValue; }); }
      } catch (e) { /* dùng jsQR */ }
    }
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/jsqr.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    return (qrReader = async (v) => {
      const w = v.videoWidth, h = v.videoHeight; if (!w) return null;
      const k = Math.min(1, 640 / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k);
      x.drawImage(v, 0, 0, c.width, c.height);
      const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      return r && r.data;
    });
  }
  async function camAttach() {
    const v = document.querySelector('#qvid video'); if (!v || !S.cam) return;
    v.srcObject = S.cam; v.play().catch(() => {});
    let read;
    try { read = await qrDecoder(); } catch (e) { camStop(); render(); return alertMsg('Chưa tải được bộ đọc QR. Gõ mã vé vào ô.'); }
    const tick = async () => {
      if (!S.cam || !document.body.contains(v)) return;
      let t = null; try { t = v.readyState >= 2 ? await read(v) : null; } catch (e) { /* khung lỗi, thử lại */ }
      if (t && /VCN-[A-Z0-9]+-[A-Z0-9]+/i.test(t)) { if (navigator.vibrate) navigator.vibrate(80); return donLookup(t); }
      S.camT = setTimeout(tick, 200);
    };
    tick();
  }

  /** Làm vườn: hôm nay có bao nhiêu khách, đoàn tới lúc mấy giờ. Máy chủ chỉ gửi số, không có tên, số điện thoại, tiền. */
  function guestCard() {
    const g = S.data.guestsToday; if (!Array.isArray(g)) return '';
    const doan = g.filter((x) => x.k === 'doan'), le = g.filter((x) => x.k === 'le'), sum = (a) => a.reduce((t, x) => t + (+x.n || 0), 0);
    return `<div class="card" style="margin-bottom:14px"><h2>🚌 Khách tới vườn hôm nay${g.length ? ` · ${sum(g)} người` : ''}</h2>${g.length
      ? `<ul style="margin:0;padding-left:20px;line-height:1.8">${doan.map((x) => `<li>Đoàn <b>${+x.n || '?'} người</b>${x.at ? `, tới lúc <b>${esc(x.at)}</b>` : ', chưa có giờ tới'}</li>`).join('')}${le.length ? `<li>Khách lẻ đặt trước: <b>${le.length} nhóm, ${sum(le)} người</b></li>` : ''}</ul>`
      : '<p class="muted" style="margin:0">Hôm nay chưa có khách đặt trước.</p>'}</div>`;
  }

  const VIEWS = {
    homnay() {
      const now = D.between(0, 0), week = D.between(1, 7);
      const doanToday = now.filter((e) => e.kind === 'doan'), leToday = now.filter((e) => e.kind === 'le');
      const guestsToday = now.reduce((a, e) => a + e.n, 0);
      const mine = hnTasks().sort((a, b) => (a._d || 9e15) - (b._d || 9e15)), self = hnIsSelf(), who = self ? 'của tôi' : 'của ' + hnName();
      const late = mine.filter((t) => t._d && days(t._d) < 0).length;
      const care = canSale() || S.user.role === 'chi' ? hnCare() : [];
      const hi = new Date().getHours();
      const boss = S.user.role === 'chi';
      const ap = boss && self ? approvals() : null;
      return `<div class="hero"><div style="position:relative;z-index:1"><h2>${self ? 'Chào ' + esc(S.user.role === 'chi' ? 'chị Thương' : S.user.name) : 'Hôm nay của ' + esc(hnName())} ${hi < 11 ? '☀️' : hi < 17 ? '🌿' : '🌙'}</h2><p>${fdate(today())}</p>${hnPick()}</div>
        <div class="stats">
          ${can('lich_doan') ? `<a class="st" href="#lich"><b>${doanToday.length}</b><span>đoàn hôm nay</span></a>` : ''}
          ${can('lich_le') ? `<a class="st" href="#lich"><b>${leToday.length}</b><span>khách lẻ hôm nay</span></a>` : ''}
          ${can('lich_doan') && can('lich_le') ? `<a class="st" href="#lich"><b>${guestsToday}</b><span>người đến hôm nay</span></a>` : ''}
          <a class="st" href="#viec"><b>${mine.length}</b><span>việc ${esc(who)}${late ? ` · ${late} trễ` : ''}</span></a>
        </div></div>
      ${self ? guestCard() : ''}${shortcuts()}${self ? noPfCard() : ''}
      ${boss && self ? sosCard() : ''}${self && can('phong_vanhanh') ? (boss ? '' : doanNhac()) + vhNewCard() : ''}
      ${ap ? apCard(ap) : ''}
      ${!boss && self && can('viec_kiem') ? (() => { const L = D.openTasks().filter((t) => /Chờ kiểm tra/.test(t['Trạng thái'])); return `<div class="card"><h2>🔎 Việc chờ kiểm tra (${L.length})<a class="more" href="#viec" data-vxmo>Mở Việc đã làm</a></h2><p class="small muted" style="margin:0 0 6px">Nhân viên nộp việc thì vào đây. Xem báo cáo, ảnh rồi duyệt Hoàn thành hoặc trả Làm lại.</p>${list(L, checkLi, 'Không có việc nào đang chờ kiểm tra.')}</div>`; })() : ''}
      ${cocMay() ? (cocLoad(), (S.cocList || []).filter((x) => x.st === 'cho').length ? `<a class="banner" style="display:block;margin-bottom:14px" href="#quet">📸 <b>${(S.cocList || []).filter((x) => x.st === 'cho').length} ảnh cọc vé web</b> khách đã gửi, chờ xác nhận. Bấm để xem.</a>` : '') : ''}
      <div class="grid g2">
        ${can('lich_doan') ? `<div class="card"><h2>🚌 Đoàn<a class="more" href="#lich">Mở lịch</a></h2>
          <div class="sec" style="margin-top:0">Hôm nay</div>${list(doanToday, evLi, 'Hôm nay không có đoàn.')}
          <div class="sec">7 ngày tới</div>${list(week.filter((e) => e.kind === 'doan'), evLi, 'Không có đoàn trong 7 ngày tới.')}</div>` : ''}
        ${can('lich_le') ? `<div class="card"><h2>👨‍👩‍👧 Khách lẻ<a class="more" href="#lich">Mở lịch</a></h2>
          <div class="sec" style="margin-top:0">Hôm nay</div>${list(leToday, evLi, 'Hôm nay chưa có khách lẻ đặt trước.')}
          <div class="sec">7 ngày tới</div>${list(week.filter((e) => e.kind === 'le').slice(0, 8), evLi, 'Chưa có khách lẻ đặt trước.')}</div>` : ''}
        ${can('viec') ? `<div class="card"><h2>✅ Việc cần làm${self ? '' : ' · ' + esc(hnName())}<a class="more" href="#viec">Xem hết</a></h2>${dailyLine()}${list(mine.slice(0, 10), taskLi, self ? 'Không có việc giao đang mở. 👏' : esc(hnName()) + ' không có việc giao đang mở.')}</div>` : ''}
        ${canAny(['suco', 'suco_all']) && D.incOpen().length ? `<div class="card"><h2>⚠️ Sự cố đang mở<a class="more" href="#suco">Xem hết</a></h2>${list(D.incOpen().slice(0, 5), incLi)}</div>` : ''}
        ${care.length ? `<div class="card"><h2>🤝 Khách cần chăm · ${care.length}<a class="more" href="#lich-care">Xem hết</a></h2>${list(care.slice(0, 8), careLi, 'Tháng này chưa có khách cần chăm.')}<p class="small muted" style="margin:8px 0 0">Bấm số để gọi. Bấm vào khách để sửa số, tình trạng, lưu ý.</p></div>` : ''}
      </div>`;
    },

    dinhhuong() { return dhView(); },

    lich() {
      if (location.hash === '#lich-care') S.calView = 'care';
      const tabs = [can('quet_don') && ['quay', '📷 Quầy hôm nay'], can('lich_doan') && ['doan', '🚌 Đoàn trường'], can('lich_le') && ['le', '👨‍👩‍👧 Khách lẻ & gia đình'], canAny(['lich_doan', 'lich_le']) && ['list', 'Danh sách'],
        can('khach') && ['pipe', 'Đang theo đuổi'], can('cham_khach') && ['care', 'Cần chăm lại']].filter(Boolean);
      if (!tabs.some((t) => t[0] === S.calView)) S.calView = tabs[0][0];
      const seg = `<div class="seg">${tabs.map(([k, n]) => `<button data-cv="${k}" class="${S.calView === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
      const v = S.calView;
      // Ô quét đơn nằm luôn đầu Lịch khách: quét QR hoặc gõ mã vé, SĐT là ra ngay đơn của khách đó, check-in tại chỗ
      const scan = can('quet_don') ? VIEWS.quet() : '';
      if (v === 'quay') return scan + `<div class="filters">${seg}</div>` + cocPending() + quayDay();
      if (v === 'doan' || v === 'le') return scan + `<div class="filters">${seg}</div>` + calendar(v);
      const filt = scan + `<div class="filters">${seg}<input id="q" placeholder="Tìm tên khách, trường, chương trình…" value="${esc(S.q)}"></div>`;
      if (v === 'list') {
        const ev = D.events().filter((e) => matchQ({ n: e.name, ...e.raw }));
        const fut = ev.filter((e) => days(e.d) === null || days(e.d) >= 0), past = ev.filter((e) => days(e.d) < 0).reverse();
        return filt + `<div class="card" style="margin-bottom:14px"><h2>Sắp tới · ${fut.length} lượt · ${fut.reduce((a, e) => a + e.n, 0)} khách</h2>${list(fut, evLi, 'Chưa có lượt sắp tới.')}</div>
          <div class="card"><h2>Đã qua gần đây</h2>${list(past.slice(0, 15), evLi, 'Chưa có.')}</div>`;
      }
      if (v === 'care') {
        const m = D.careMonth().filter(matchQ), c = (S.data.care || []).filter(matchQ);
        return filt + `<div class="card" style="margin-bottom:14px"><h2>Cần chăm tháng này · ${m.length}</h2>${list(m, careLi)}</div>
          <div class="card"><h2>Tất cả khách cũ cần theo dõi · ${c.length}</h2>${list(c.slice(0, 40), careLi)}</div>`;
      }
      const ps = D.pipeOpen().filter(matchQ);
      const stages = [...new Set(ps.map(D.stage))].sort((a, b) => D.stageIdx(a) - D.stageIdx(b));
      return filt + `<div class="kanban">${stages.map((s) => {
        const items = ps.filter((p) => D.stage(p) === s);
        return `<div class="col"><h3>${esc(s)}<span>${items.length}</span></h3>${items.map((p) => `<div class="mini">
          <div class="t">${esc(p['Khách hàng'])}</div>
          <div class="s">${p['Phụ trách'] ? 'Sale: <b>' + esc(p['Phụ trách']) + '</b> · ' : ''}${esc(D.stage(p))}</div>
          ${p['SĐT liên hệ'] ? `<div class="s">📞 ${phoneLinks(p['SĐT liên hệ'])}</div>` : can('lien_he') ? '<div class="s muted">📞 chưa có số</div>' : ''}</div>`).join('')}</div>`;
      }).join('') || '<div class="empty">Chưa có cơ hội đang mở.</div>'}</div>`;
    },

    quet() {
      const r = S.don || {};
      return `<div class="card quet"><form id="qf" class="filters" style="margin:0">
          <input id="qin" name="q" autocomplete="off" autocapitalize="characters" placeholder="Mã vé (VCN-…) hoặc SĐT khách" value="${esc(r.q || '')}">
          <button class="btn">Xem đơn</button>
          <button type="button" class="btn sun" id="qcam">${S.cam ? '■ Tắt camera' : '📷 Quét QR'}</button></form>
        <div id="qvid" class="qvid"${S.cam ? '' : ' hidden'}><video playsinline muted></video><i></i></div>
        <p class="small muted" style="margin:8px 0 0">Đưa mã QR trong vé của khách vào khung, hoặc gõ mã vé / số điện thoại. Máy quét cầm tay cắm vào máy tính cũng dùng được: bấm vào ô rồi quét.</p></div>
        <div id="qres">${donResult()}</div>`;
    },
    vuon() {
      const a = S.data.areas || { items: [], issues: [] };
      const order = (s) => ({ red: 0, amber: 1, blue: 2, green: 3 }[tone(s)]);
      const items = (a.items || []).slice().sort((x, y) => order(x['Tình trạng']) - order(y['Tình trạng']));
      const cnt = (re) => items.filter((x) => re.test(x['Tình trạng'] || '')).length;
      return `<div class="sum">
          <div class="card"><b style="color:var(--green)">${cnt(/ổn định/i)}</b><span class="small muted">khu ổn định</span></div>
          <div class="card"><b style="color:var(--amber)">${cnt(/theo dõi|chưa/i)}</b><span class="small muted">cần theo dõi</span></div>
          <div class="card"><b style="color:var(--red)">${cnt(/xử lý|khẩn/i)}</b><span class="small muted">cần xử lý</span></div>
        </div>
        <div class="card" style="padding:6px 8px">${items.map((x) => { const iss = (a.issues || []).filter((i) => i.op === x['Operation ID']);
          return `<div class="arow ${tone(x['Tình trạng'] || 'Chưa đánh giá')}${can('vuon_sua') ? ' click' : ''}" ${can('vuon_sua') ? `data-area="${esc(x['Operation ID'])}"` : ''}>
          <div class="body"><div class="t">${esc(x['Tên hạng mục'])}</div>
          <div class="s">${esc(x['Khu vực'])}${x['Vấn đề hiện tại'] ? ' · ⚠️ ' + esc(x['Vấn đề hiện tại']) : x['Ghi chú'] ? ' · ' + esc(x['Ghi chú']) : ''}</div>
          ${iss.length ? `<div class="s">📌 ${iss.length} vấn đề: ${iss.slice(0, 2).map((i) => esc(String(i.text).slice(0, 70))).join(' · ')}${iss.length > 2 ? '…' : ''}</div>` : ''}
          ${x['Lần kiểm gần nhất'] ? `<div class="s">Kiểm gần nhất: ${esc(x['Lần kiểm gần nhất'])}</div>` : ''}</div>
          ${chip(x['Tình trạng'] || 'Chưa đánh giá')}${can('vuon_sua') ? '<span class="small muted" style="margin-left:8px">✏️</span>' : ''}</div>`; }).join('') || '<div class="empty">Chưa có dữ liệu khu vực.</div>'}</div>
        <p class="small muted">Lấy từ Operation OS · Hạng mục & sự cố. ${can('vuon_sua') ? 'Bấm một khu để đổi tình trạng, ghi vấn đề; web ghi thẳng vào Operation OS.' : 'Chỉ chị và Duy được sửa tình trạng khu.'}</p>`;
    },

    viec() {
      const boss = can('viec_all');               // chỉ chị (hoặc người chị bật quyền) thấy việc cả nhà và bộ lọc
      const seen = D.tasks().filter(matchQ), teams = teamSort([...new Set(D.tasks().map(taskGroup))]);
      // Mở trang: chị thấy tất cả bộ phận, người khác vào thẳng bộ phận của mình (Duy: Quản lý vận hành)
      const uName = String(S.user.name || '').trim(), uT = [...new Set((S.user.depts || []).map(teamName))];
      const myTeam = boss ? '' : homeTeam(uName) || homeTeam(uName.split(/\s+/)[0]) || (uT.length === 1 ? uT[0] : '');
      const want = S.taskDept === undefined ? myTeam : S.taskDept;
      const dsel = teams.length === 1 ? teams[0] : teams.includes(want) ? want : '';
      const hasWho = (t, p) => taskWho(t).some((w) => pkey(w) === pkey(p));
      // 23/12: người làm mở trang là thấy việc hằng ngày của chính mình, tích rồi báo cáo
      // 23/12 tối: ai có tên trong việc lặp lại cũng vậy, kể cả Quản lý vận hành (tài khoản "Duy Lê", cột Người làm ghi "Duy")
      const me = taskName(uName), doer = !boss && D.tasks().some((t) => t['Loại'] !== 'Việc giao' && t['Trạng thái'] === 'Đang áp dụng' && hasWho(t, me));
      // Mục Định kỳ: Hằng ngày · Trong tuần · Tháng · Quý · Theo đoàn, năm. 'ngay' = Hằng ngày
      const tab = S.taskKind === 'ngay' ? 'dinhky' : S.taskKind || (doer ? 'dinhky' : 'giao'), recSub = ['d', 'w', 'm', 'q', 'khac'].includes(S.recP) ? S.recP : 'd';
      const kind = tab === 'dinhky' && recSub === 'd' ? 'ngay' : tab;
      const psel = dsel ? (S.taskWho === undefined ? (doer && (tab === 'dinhky' || !can('giao_viec')) ? me : '') : S.taskWho) : '';
      const all = seen.filter((t) => !dsel || inTeam(t, dsel)).filter((t) => !psel || hasWho(t, psel));
      const daily = all.filter(forToday), weekly = all.filter(forWeek), rec = all.filter((t) => t['Loại'] === 'Định kỳ');
      const giao = all.filter((t) => t['Loại'] === 'Việc giao');
      const open = giao.filter((t) => !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái'])).sort((a, b) => (a._d || 9e15) - (b._d || 9e15));
      const done = giao.filter((t) => /Hoàn thành/.test(t['Trạng thái']));
      const left = (a) => a.filter((t) => !t._done && period(t['Chu kỳ'])).length;
      const tabs = [['giao', 'Việc giao', open.length], ['dinhky', 'Định kỳ', left(daily) + weekly.filter((t) => !t._done).length], ['kpi', '📊 KPI', 0], ['tatca', '📋 Danh sách', 0]].concat(can('viec_kiem') || boss ? [['xong', '📸 Việc đã làm', S.vx ? S.vx.filter(vxCho).length : 0]] : []);
      if (doer) tabs.unshift(tabs.splice(1, 1)[0]); // người làm: việc hôm nay đứng đầu
      const view = kind === 'giao' ? (S.taskLayout || 'lich') : 'bang';
      const rank = (t) => { const p = period(t['Chu kỳ']); return ({ w: 7, m: 30, q: 91 })[p] || p || 9999; };
      const sortRec = (a) => a.slice().sort((x, y) => (x._done - y._done) || (taskHour(x) || { h: '99' }).h.localeCompare((taskHour(y) || { h: '99' }).h) || (rank(x) - rank(y)) || String(x['Chu kỳ']).localeCompare(String(y['Chu kỳ'])));
      let body, doneN;
      const recPk = (t) => { const p = period(t['Chu kỳ']); return p === 'm' || p === 'q' ? p : p === 'w' || p === 7 || p === 14 ? 'w' : 'khac'; };
      const recOf = (k) => (t) => k === 'd' ? forToday(t) : k === 'w' ? forWeek(t) : t['Loại'] === 'Định kỳ' && recPk(t) === k;
      const REC_P = [['d', 'Hằng ngày'], ['w', 'Trong tuần'], ['m', 'Tháng'], ['q', 'Quý'], ['khac', 'Theo đoàn, năm']].filter(([k]) => k !== 'khac' || recSub === k || rec.some((t) => recPk(t) === k));
      const recSeg = `<div class="seg seg-l" style="margin-bottom:10px">${REC_P.map(([k, n]) => { const a = all.filter(recOf(k)); return `<button data-recp="${k}" class="${recSub === k ? 'on' : ''}">${n}${!a.length ? '' : k === 'khac' ? ` <b class="cnt">${a.length}</b>` : ` <b class="cnt">${a.filter((t) => t._done).length}/${a.length}</b>`}</button>`; }).join('')}</div>`;
      S.recTick = S.recTick || {};
      // Việc chị khó biết làm thật hay chưa thì ghi "chụp ảnh" ở Kết quả cần đạt, web hiện nút chụp cạnh việc. Không chụp vẫn báo cáo được.
      const solo = !!psel, wantPic = (t) => can('dinh_kem') && /chụp ảnh/i.test(t['Kết quả cần đạt'] || '');
      // Việc vài lần một tuần: mỗi ngày báo một lần, hôm nay báo rồi thì chờ ngày khác
      const dayOk = (t) => !t._done && flexN(t['Chu kỳ']) > 1 && repDays(t).has(+today());
      const recRow = (t) => `<tr class="rtr${solo && !wantPic(t) && !t._done && taskWho(t).length < 2 ? ' slim' : solo && wantPic(t) && !t._done ? ' pic' : ''}"><td class="rt">${t._done || dayOk(t) ? '✓' : `<input type="checkbox" data-rtick="${esc(t['Mã'])}" ${S.recTick[t['Mã']] ? 'checked' : ''} aria-label="Đã xong: ${esc(t['Công việc'])}">`}</td>
          <td class="click" data-task="${esc(t['Mã'])}"><div class="t">${taskHour(t) ? `<span class="thour">${taskHour(t).h}</span>${esc(taskHour(t).n)}` : esc(t['Công việc'])}</div><div class="small muted">${(() => { const m = lateDay(t); return m ? `<b class="late">Hẹn ${WD[m.getDay()]} ${ddmm(m)}, chưa làm</b> · ` : ''; })()}${esc(cycRow(t))}${t._last ? ' · lần cuối ' + ddmm(t._last) : ''}</div></td>
          <td class="who">${solo && taskWho(t).length < 2 ? '' : esc(t['Người làm'] || '')}</td><td class="st">${t._done || dayOk(t) ? chip(t._done ? 'Xong kỳ này' : 'Xong hôm nay') + addPic(t) : wantPic(t) ? `<button class="btn ghost sm rcam" data-rcam="${esc(t['Mã'])}" aria-label="Chụp ảnh: ${esc(t['Công việc'])}">📷 Chụp</button>` : solo ? '' : chip('Chưa làm')}</td></tr>`;
      // 01/01/2027 chị dặn: đã báo cáo rồi thì thôi, cần thì thêm hình vào chính báo cáo đó
      const addPic = (t) => can('dinh_kem') && inMyDept(t) ? ` <button class="btn ghost sm rcam" data-rthem="${esc(t['Mã'])}" aria-label="Bổ sung hình: ${esc(t['Công việc'])}">📷 Thêm hình</button>` : '';
      const recCard = (d, a) => `<div class="card" style="margin-bottom:12px">${d ? groupHead(d, a) : ''}
            <div class="tscroll"><table class="ttable rtab"><thead><tr><th></th><th>Công việc</th><th>Người làm</th><th>Trạng thái</th></tr></thead><tbody>${a.map(recRow).join('')}</tbody></table></div></div>`;
      if (kind === 'xong') { doneN = 0; body = vxView(); }
      else if (kind === 'kpi') { doneN = 0; body = kpView(); }
      else if (kind === 'giao') { doneN = done.length; body = view === 'lich' ? taskCal(open) : taskTable(open, 'Không còn việc giao nào chưa làm. 👏'); }
      else if (kind === 'tatca') { doneN = 0; body = taskAllList(giao); }
      else if (kind === 'dinhky') {
        const cur = recSub, src = all.filter(recOf(cur)), lab = { w: 'tuần', m: 'tháng', q: 'quý' }[cur] || 'khác';
        doneN = 0;
        const todo = sortRec(src.filter((t) => !t._done)), fin = src.filter((t) => t._done);
        const nT = todo.filter((t) => S.recTick[t['Mã']]).length;
        const grid = cur === 'w' ? `<p style="margin:12px 0 10px"><button class="btn ghost sm" data-wkg aria-expanded="${!!S.wkGrid}">📅 ${S.wkGrid ? 'Ẩn bảng 7 ngày' : 'Xem bảng 7 ngày'}</button></p>${S.wkGrid ? weekPlan(all.filter((t) => t['Loại'] !== 'Việc giao'), psel) : ''}` : '';
        body = `${recSeg}${cur === 'w' ? '<p class="small muted" style="margin:0 0 10px">Tự chọn ngày làm, miễn xong trong tuần. Việc theo đoàn thì làm đúng ngày đoàn.</p>' : ''}
          ${solo && todo.length ? recCard('', todo) : byDept(todo).map(([d, a]) => recCard(d, a)).join('')}
          <div class="card">
          ${todo.length ? `<p class="row" style="margin:0;gap:8px;align-items:center"><button class="btn sun" id="recrep" ${nT ? '' : 'disabled'}>📤 Báo cáo tổng${nT ? ' · ' + nT + ' việc' : ''}</button><span class="small muted">Còn ${todo.length} việc. Tick các việc đã xong ${lab === 'khác' ? 'kỳ này' : lab + ' này'} rồi bấm một lần để báo cáo.</span></p>`
            : `<div class="empty">${src.length ? `Xong hết việc ${lab === 'khác' ? 'kỳ này' : lab + ' này'} rồi. 👏` : 'Không có việc định kỳ nào ở mục này.'}</div>`}
          ${fin.length ? `<details style="margin-top:10px"><summary>Đã xong ${lab === 'khác' ? 'kỳ này' : lab + ' này'} · ${fin.length}</summary><div class="tscroll"><table class="ttable rtab"><tbody>${fin.map(recRow).join('')}</tbody></table></div></details>` : ''}</div>${grid}`;
      }
      else {
        // 23/12 chị dặn: việc hằng ngày bấm vào từng việc rồi bấm Báo cáo
        const todo = sortRec(daily.filter((t) => !t._done)), fin = daily.filter((t) => t._done), nT = todo.filter((t) => S.recTick[t['Mã']]).length;
        doneN = fin.length;
        // 08:50 giao việc: Vận hành thấy hôm nay từng người phải làm gì, chép một lần gửi nhóm
        const isVH = dsel === 'Quản lý vận hành' && (boss || can('giao_viec'));
        const hand = isVH ? handOver() : '';
        // Việc được giao tới hạn hôm nay (hoặc trễ) nằm trên cùng, để mở trang là thấy, khỏi qua mục Việc giao
        const due = solo ? open.filter((t) => t._d && days(t._d) <= 0 && !/Chờ kiểm tra/.test(t['Trạng thái'])) : [];
        const giaoBox = due.length ? `<div class="card" style="margin-bottom:12px"><h2>📌 Việc được giao hôm nay · ${due.length}</h2><ul class="list">${due.map((t) => `<li class="click" data-task="${esc(t['Mã'])}"><div class="body"><div class="t">${esc(t['Công việc'])}</div>${days(t._d) < 0 ? `<div class="s"><b class="late">Trễ hạn ${ddmm(t._d)}</b></div>` : ''}</div></li>`).join('')}</ul><p class="small muted" style="margin:8px 0 0">Bấm vào việc để gửi ảnh và báo xong.</p></div>` : '';
        body = recSeg + giaoBox + ((solo && todo.length ? recCard('', todo) : byDept(todo).map(([d, a]) => recCard(d, a)).join('')) + hand + (todo.length
          ? `<div class="card rbar"><button class="btn sun" id="recrep" ${nT ? '' : 'disabled'}>📤 Báo cáo${nT ? ' · ' + nT + ' việc' : ''}</button><span class="small muted">Tích việc đã làm rồi bấm Báo cáo, trước 21 giờ. Muốn gửi ảnh thì bấm vào tên việc.</span></div>`
          : `<div class="card"><div class="empty">${daily.length ? 'Xong hết việc hằng ngày rồi. 👏' : 'Không có việc hằng ngày nào.'}</div></div>`)
          + (fin.length ? `<details class="card" style="margin-top:10px"><summary>Đã báo cáo hôm nay · ${fin.length}</summary><div class="tscroll"><table class="ttable rtab"><tbody>${fin.map(recRow).join('')}</tbody></table></div></details>` : ''));
        const sent = solo ? giao.filter((t) => /Hoàn thành|Chờ kiểm tra/.test(t['Trạng thái'])) : [];
        if (sent.length) body += `<details class="card" style="margin-top:10px"><summary>Việc được giao đã báo xong · ${sent.length}</summary><div class="tscroll"><table class="ttable rtab"><tbody>${sent.map((t) => { const n = repOf(t).nf; return `<tr class="rtr"><td class="rt">✓</td><td class="click" data-task="${esc(t['Mã'])}"><div class="t">${esc(t['Công việc'])}</div><div class="small muted">Báo lúc ${esc(String(t['Cập nhật lúc'] || '').split(' · ')[0])} · ${n ? '📎 ' + n + ' hình' : 'chưa có hình'}</div></td><td class="who"></td><td class="st">${chip(t['Trạng thái']) + addPic(t)}</td></tr>`; }).join('')}</tbody></table></div></details>`;
      }
      const showMe = tab === 'dinhky' && (psel || !boss);
      const doneLine = doneN && !(showMe && kind === 'ngay') ? `<div class="banner" style="margin:0 0 10px">✓ Đã xong <b>${doneN}</b> việc${kind === 'giao' ? ' trong 3 ngày qua' : kind === 'ngay' ? ' hôm nay' : ' trong kỳ này'}</div>` : '';
      // Hàng trên chọn bộ phận, hàng dưới là những người thuộc bộ phận đó. Số = việc chưa xong của mục đang mở.
      const inTab = (t) => kind === 'ngay' || kind === 'dinhky' ? recOf(recSub)(t) && !t._done
        : t['Loại'] === 'Việc giao' && (kind === 'tatca' || !/Hoàn thành|Đã hủy|Tạm cất/.test(t['Trạng thái']));
      const cntT = seen.filter(inTab), inSel = cntT.filter((t) => inTeam(t, dsel));
      const people = dsel ? uniqWho(deptTable().flatMap((d) => whoList(deptPeople(d))).filter((p) => homeTeam(p) === dsel)
        .concat(inSel.filter((t) => taskGroup(t) === dsel).flatMap(taskWho))).concat(psel).filter((p, i, a) => p && a.findIndex((x) => pkey(x) === pkey(p)) === i) : [];
      const fchip = (attr, v, label, n, on) => `<button ${attr}="${esc(v)}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(label)} · ${n}</button>`;
      const filters = teams.length > 1 || people.length > 1 ? `<div class="tfil"><div class="tfil-r"${teams.length > 1 ? '' : ' hidden'}><span class="tfil-l">Bộ phận</span><div class="dtabs">${fchip('data-tteam', '', 'Tất cả', cntT.length, !dsel)}${teams.map((d) => fchip('data-tteam', d, d, cntT.filter((t) => inTeam(t, d)).length, d === dsel)).join('')}</div></div>
        ${dsel && people.length ? `<div class="tfil-r"><span class="tfil-l">Người làm</span><div class="dtabs">${fchip('data-twho', '', 'Cả bộ phận', inSel.length, !psel)}${people.map((p) => fchip('data-twho', p, p, inSel.filter((t) => hasWho(t, p)).length, !!psel && pkey(p) === pkey(psel))).join('')}</div></div>` : ''}</div>` : '';
      const layout = kind === 'giao' ? `<div class="seg"><button data-tl="lich" class="${view === 'lich' ? 'on' : ''}">📅 Lịch</button><button data-tl="bang" class="${view === 'bang' ? 'on' : ''}">☰ Bảng</button></div>` : '';
      // Người làm: tìm và lọc nằm trong một nút, điểm nằm dưới danh sách, để việc hôm nay lên đầu màn hình
      const plain = kind === 'xong' || kind === 'kpi', find = !boss && !plain, opened = !find || !!S.q || !!S.taskFind;
      const meBox = showMe ? kpMe(psel || uName, D.tasks().filter((t) => t['Loại'] !== 'Việc giao')) : '';
      return `<div class="filters"><div class="seg seg-l">${tabs.map(([k, n, c]) => `<button data-tk="${k}" class="${tab === k ? 'on' : ''}">${n}${c ? ` <b class="cnt">${c}</b>` : ''}</button>`).join('')}</div>
        ${layout}
        ${find ? `<button class="btn ghost sm" id="tfind" aria-expanded="${opened}">🔎 ${can('giao_viec') ? 'Tìm, xem người khác' : 'Tìm việc'}</button>` : ''}
        <input id="q" ${plain || !opened ? 'hidden' : ''} placeholder="Tìm việc…" value="${esc(S.q)}">${can('giao_viec') ? '<button class="btn sun" id="addt">＋ Thêm việc</button>' : ''}</div>
        ${plain || !opened ? '' : filters}
        ${boss ? meBox : ''}${doneLine}${body}${boss ? '' : meBox && `<div style="margin-top:12px">${meBox}</div>`}
        <p class="small muted">${kind === 'kpi' ? 'Điểm chốt sau 0 giờ mỗi ngày.' : kind === 'xong' ? 'Giữ 60 ngày. Trả làm lại việc hằng ngày, định kỳ thì web tạo một việc làm lại cho người đó.' : kind === 'tatca' ? 'Mọi việc giao, kể cả đã xong và đã hủy. Cột Báo cáo cho biết người làm đã ghi kết quả hoặc gửi ảnh, file chưa; bấm một việc để xem.' : kind === 'giao' ? 'Lịch xếp việc theo hạn chót, mỗi hàng một bộ phận. Bấm một việc để đổi trạng thái và báo cáo.' : 'Hết kỳ việc tự hiện lại “Chưa làm”.'} Mọi thay đổi lưu trên web ngay, tự gửi về Task OS mỗi 10 phút.</p>`;
    },

    nghi() {
      const boss = S.user.role === 'chi';
      const ls = (S.data.leaves || []).filter((l) => !leaveGone(l)).map((l) => ({ ...l, _f: pdate(l['Từ ngày']), _t: pdate(l['Đến ngày']) || pdate(l['Từ ngày']) }))
        .sort((a, b) => (a._f || 0) - (b._f || 0));
      const t0 = today();
      const mine = (l) => boss || l['Người nghỉ'] === S.user.name;
      const up = ls.filter((l) => l._t && l._t >= t0 && !/Đã hủy|Không duyệt/.test(l['Trạng thái']));
      const wait = up.filter((l) => l['Trạng thái'] === 'Chờ duyệt');
      const past = ls.filter((l) => !up.includes(l) && mine(l)).reverse().slice(0, 20);
      const act = ls.filter((l) => l._f && !/Đã hủy|Không duyệt/.test(l['Trạng thái']));
      const offOn = (d) => act.filter((l) => d >= l._f && d <= l._t);
      const half = (l) => l['Buổi'] && l['Buổi'] !== 'Cả ngày' ? ' (' + esc(l['Buổi']).toLowerCase() + ')' : '';
      const li = (l) => `<li class="click" data-leave="${esc(l['Mã'])}">${whenBox(l._f)}<div class="body">
          <div class="t">${boss || l._other ? esc(l['Người nghỉ']) + ' · ' : ''}${l._f ? WD[l._f.getDay()] + ' ' + ddmm(l._f) : ''}${l._t && l._f && l._t > l._f ? ' – ' + WD[l._t.getDay()] + ' ' + ddmm(l._t) : ''} <span class="small muted">· ${esc(l['Số ngày'])} ngày${half(l)}</span></div>
          <div class="s">${esc(l['Lý do'])}${l['Ghi chú duyệt'] ? ' · 💬 ' + esc(l['Ghi chú duyệt']) : ''}</div></div>${lateChip(l)}${chip(l['Trạng thái'])}</li>`;
      const lc = lvCfg(), min = addD(t0, lc.days), usedMe = lateUsed(S.user.name), hot = wait.filter(leaveLate);
      const note = `<span class="small muted">Đăng ký trước <b>${lc.days} ngày</b> (từ ${WD[min.getDay()]} ${ddmm(min)}). Nghỉ sát ngày mỗi người chỉ được <b>${lc.max} lần một năm</b>${boss ? ' <button class="btn ghost sm" id="lvcfg">Đổi</button>' : `, bạn đã dùng <b>${usedMe}/${lc.max}</b>`}.</span>`;
      const alarm = boss && hot.length ? `<div class="msg err" style="margin:0 0 10px"><b>🔴 ${hot.length} đơn nghỉ sát ngày chờ chị duyệt:</b> ${hot.map((l) => `<button class="btn ghost sm" data-leave="${esc(l['Mã'])}">${esc(l['Người nghỉ'])} · ${WD[l._f.getDay()]} ${ddmm(l._f)} · ${lateUsed(l['Người nghỉ'])}/${lc.max} lần</button>`).join(' ')}</div>` : '';
      // Tuần này ai nghỉ: 7 ô T2 → CN, ai cũng xem được để tránh xin trùng
      const wo = S.leaveWeek || 0;
      const wk = new Date(t0); wk.setDate(wk.getDate() - ((wk.getDay() + 6) % 7) + wo * 7);
      const wdays = [...Array(7)].map((_, i) => { const d = new Date(wk); d.setDate(wk.getDate() + i); return d; });
      const week = `<div class="card" style="margin-bottom:14px"><div class="cal-head"><button class="nb" data-lwk="-1" aria-label="Tuần trước">‹</button><h2>👥 ${wo === 0 ? 'Tuần này' : wo === 1 ? 'Tuần sau' : wo === -1 ? 'Tuần trước' : 'Tuần ' + ddmm(wdays[0]) + ' – ' + ddmm(wdays[6])} ai nghỉ</h2><button class="nb" data-lwk="1" aria-label="Tuần sau">›</button>${wo !== 1 ? '<button class="btn ghost" data-lwk="' + (1 - wo) + '" style="min-height:38px;padding:6px 14px">Tuần sau</button>' : ''}${wo ? '<button class="btn ghost" data-lwk="0" style="min-height:38px;padding:6px 14px">Tuần này</button>' : ''}</div><div class="lvweek">${wdays.map((d) => { const on = offOn(d);
          return `<div class="lvd ${days(d) === 0 ? 'today' : ''} ${days(d) < 0 ? 'past' : ''}"><div class="lvh">${WD[d.getDay()]} ${ddmm(d)}</div>${on.length ? on.map((l) => `<div class="ev ${l['Trạng thái'] === 'Đã duyệt' ? 'ok' : 'wait'}" data-leave="${esc(l['Mã'])}">${esc(l['Người nghỉ'])}${half(l)}</div>`).join('') : '<div class="small muted">Đủ người</div>'}</div>`; }).join('')}</div></div>`;
      const lv = S.leaveView || 'lich';
      const seg = `<div class="seg"><button data-lv="lich" class="${lv === 'lich' ? 'on' : ''}">📅 Lịch tháng</button><button data-lv="ds" class="${lv === 'ds' ? 'on' : ''}">☰ Danh sách</button></div>`;
      const head = `<div class="filters">${seg}${note}<button class="btn sun" id="addl" style="margin-left:auto">＋ Đăng ký nghỉ</button></div>${alarm}`;
      const foot = `<p class="small muted">Lưu ở People OS · tab Lịch nghỉ. Ai cũng thấy lịch nghỉ của mọi người (chỉ tên và ngày, không hiện lý do). ${boss ? 'Bấm tên để duyệt hoặc không duyệt.' : 'Đơn của mình còn chờ duyệt thì bấm vào để hủy.'}</p>`;
      if (lv === 'lich') {
        const m = S.leaveMonth || (S.leaveMonth = new Date(t0.getFullYear(), t0.getMonth(), 1));
        const start = new Date(m); start.setDate(1 - ((m.getDay() + 6) % 7));
        const cells = [];
        for (let i = 0; i < 42; i++) {
          const d = new Date(start); d.setDate(start.getDate() + i);
          if (i >= 35 && d.getMonth() !== m.getMonth()) break;
          const inM = d.getMonth() === m.getMonth();
          const on = offOn(d), key = ddmm(d) + '/' + d.getFullYear();
          cells.push(`<div class="day ${inM ? '' : 'off'} ${days(d) < 0 ? 'past' : ''} ${days(d) === 0 ? 'today' : ''} ${S.leaveDay === key ? 'sel' : ''}" ${inM ? `data-lday="${key}"` : ''}>
            ${inM ? `<div class="n">${d.getDate()}${on.length ? `<em>${on.length} nghỉ</em>` : ''}</div>${on.length ? `<div class="dots">${on.map((l) => `<i class="${l['Trạng thái'] === 'Đã duyệt' ? 'lv' : 'lw'}"></i>`).join('')}</div>` : ''}${on.map((l) => `<div class="ev ${l['Trạng thái'] === 'Đã duyệt' ? 'ok' : 'wait'}" data-leave="${esc(l['Mã'])}" title="${esc(l['Lý do'] || l['Buổi'] || '')}">${esc(l['Người nghỉ'])}${half(l)}</div>`).join('')}` : ''}</div>`);
        }
        const inMonth = act.filter((l) => l._f <= new Date(m.getFullYear(), m.getMonth() + 1, 0) && l._t >= m);
        const sd = S.leaveDay && pdate(S.leaveDay), sdOn = sd ? offOn(sd) : [];
        const dayBox = sd ? `<div class="card" style="margin-top:10px"><h2>${WD[sd.getDay()]} ${ddmm(sd)} · ${sdOn.length ? sdOn.length + ' người nghỉ' : 'đủ người'}</h2>${sdOn.length ? `<ul class="list">${sdOn.map(li).join('')}</ul>` : '<div class="empty">Không ai nghỉ ngày này.</div>'}</div>` : '';
        return `${head}
          ${boss && wait.length ? `<div class="banner" style="margin:0 0 10px">⏳ Có <b>${wait.length}</b> đơn nghỉ chờ chị duyệt · bấm tên trên lịch để duyệt</div>` : ''}
          ${week}
          <div class="card"><div class="cal-head"><button class="nb" data-lm="-1" aria-label="Tháng trước">‹</button><h2>Tháng ${m.getMonth() + 1}/${m.getFullYear()}</h2><button class="nb" data-lm="1" aria-label="Tháng sau">›</button>
            <button class="btn ghost" data-lm="0" style="min-height:38px;padding:6px 14px">Tháng này</button>
            <div class="legend"><span><i style="background:var(--green-2);border:1px solid var(--green)"></i>Đã duyệt</span><span><i style="background:var(--amber-2);border:1px solid var(--amber)"></i>Chờ duyệt</span><span>${inMonth.length} đơn trong tháng</span></div></div>
          <div class="cal lvcal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => `<div class="dow">${x}</div>`).join('')}${cells.join('')}</div>
          <p class="small muted" style="margin:8px 0 0">Bấm một ngày để xem ai nghỉ ngày đó.</p></div>${dayBox}
          ${foot}`;
      }
      return `${head}
        ${boss && wait.length ? `<div class="card" style="margin-bottom:14px"><h2>⏳ Chờ chị duyệt · ${wait.length}</h2>${list(wait, li)}</div>` : ''}
        ${week}
        <div class="card" style="margin-bottom:14px"><h2>Lịch nghỉ sắp tới của mọi người</h2>${list(up, li, 'Chưa có ai đăng ký nghỉ.')}</div>
        ${past.length ? `<div class="card"><h2>Đã qua, đã hủy, không duyệt</h2>${list(past, li)}</div>` : ''}
        ${foot}`;
    },

    /* Thu chi (21/12 làm gọn): một nút "Ghi khoản tiền", một danh sách chung (phiếu xin tiền + khoản đã chi/thu), lọc bằng ô màu.
       Yêu cầu sửa, xoá đứng riêng ở trên (chỉ chị duyệt), không lẫn vào phiếu đề nghị chi, tạm ứng. */
    thuchi() {
      const canPhieu = canAny(['denghi', 'denghi_all', 'duyetchi', 'thanhtoan']), canNhanh = canAny(['thuchi', 'thuchi_all']);
      const boss = S.user.role === 'chi', fin = can('taichinh') || boss;
      const out = (x) => /^loại/i.test(x['Trạng thái'] || '');
      const qs = canNhanh ? (S.data.quick || []).filter((x) => !/^loại · xoá/i.test(x['Trạng thái'] || '')) : [];
      const live = qs.filter((x) => !out(x));
      // 19/12: khoản giống hệt nhau (cùng người, thu/chi, số tiền, nội dung) báo "Có thể trùng"
      const dk = (x) => [x['Người nhập'], x['Thu / Chi'], num(x['Số tiền']), fold(String(x['Nội dung'] || '')).replace(/\s+/g, ' ').trim()].join('|');
      const dn = {}; live.forEach((x) => { dn[dk(x)] = (dn[dk(x)] || 0) + 1; });
      const dup = (x) => !out(x) && dn[dk(x)] > 1, dupN = live.filter(dup).length;
      const rs = canPhieu ? D.requests() : [], L = spendLim();
      const over = rs.filter(reqOver), wait = rs.filter((r) => r._st === 'Chờ duyệt' && !reqOver(r)), topay = rs.filter((r) => r._st === 'Chờ thanh toán');
      const isMe = (n) => String(n || '').trim() === String(S.user.name || '').trim();
      const sumv = (a, k) => money(a.reduce((t, r) => t + num(r[k]), 0));
      const qLi = (x) => `<li class="click" data-qx="${esc(x['Mã nhập'] || '')}" style="${out(x) ? 'opacity:.55;' : ''}${qNoPf(x) ? 'background:#fdecea;border-left:4px solid var(--red);' : ''}"><div class="when">${esc(String(x['Ngày giao dịch']).slice(0, 5))}</div><div class="body"><div class="t">${out(x) ? `<s>${esc(qText(x))}</s>` : esc(qText(x))}${qNoPf(x) ? ' <span class="chip red">Thiếu chứng từ</span>' : qProof(x).links.length ? ' <span class="small">📎' + qProof(x).links.length + '</span>' : ''}${sxWaitFor(x['Mã nhập']) ? ' <span class="chip red">⏳ chờ chị duyệt ' + (sxWaitFor(x['Mã nhập']).op === 'delete' ? 'xoá' : 'sửa') + '</span>' : ''}</div>
          <div class="s">${esc([x['Thu / Chi'] === 'Thu' ? 'Đã thu' : 'Đã chi', x['Người nhập'], x['Hình thức / tài khoản'], x['Mã dự án'], dup(x) || out(x) ? x['Ngày giao dịch'] : ''].filter(Boolean).join(' · '))}</div>
          ${fin && x['Mã nhập'] && (dup(x) || out(x)) ? `<button class="btn ghost" style="min-height:32px;padding:4px 10px;margin-top:6px" data-qdup="${esc(x['Mã nhập'])}" data-qst="${out(x) ? 'Chờ đối soát' : 'Loại · trùng'}">${out(x) ? '↩ Tính lại khoản này' : '✕ Bỏ khoản trùng'}</button>` : ''}</div>
          <div style="text-align:right"><div class="num ${x['Thu / Chi'] === 'Thu' ? 'in' : 'out'}">${x['Thu / Chi'] === 'Thu' ? '+' : '−'}${money(x['Số tiền'])}</div>${dup(x) ? '<span class="chip red">Có thể trùng</span>' : chip(x['Trạng thái'])}</div></li>`;
      // Một danh sách chung, mới nhất trên đầu
      const dOf = (s) => pdate(String(s || '').slice(0, 10));
      const all = rs.map((r) => ({ d: dOf(r['Ngày yêu cầu']), c: r['Mã yêu cầu'], html: () => reqLi(r), f: reqOver(r) ? 'over' : r._st === 'Chờ duyệt' ? 'wait' : r._st === 'Chờ thanh toán' ? 'pay' : rNoPf(r) ? 'nopf' : 'done', np: rNoPf(r), me: isMe(r['Người yêu cầu']) }))
        .concat(qs.map((x) => ({ d: dOf(x['Ngày giao dịch']) || dOf(x['Thời điểm nhập']), c: x['Mã nhập'] || '', html: () => qLi(x), f: qNoPf(x) ? 'nopf' : 'done', np: qNoPf(x), me: isMe(x['Người nhập']), q: 1 })))
        .sort((x, y) => (y.d || 0) - (x.d || 0) || String(y.c).localeCompare(String(x.c)));
      const F = { all: ['Tất cả', all], wait: ['Chờ duyệt', all.filter((x) => x.f === 'wait')], over: ['Chờ chi', all.filter((x) => x.f === 'over')], pay: ['Chờ chuyển tiền', all.filter((x) => x.f === 'pay')],
        nopf: ['Thiếu chứng từ', all.filter((x) => x.np)], done: ['Xong, đã ghi', all.filter((x) => x.f === 'done')] };
      const fv = F[S.tcF] ? S.tcF : 'all', noPf = F.nopf[1], pfMine = noPf.filter((x) => x.me), rows = fv === 'nopf' && S.tcMine ? pfMine : F[fv][1];
      const tile = (k, cls, ic, n, t, sub) => `<button class="vp-tile ${cls} ${fv === k ? 'sel' : ''} ${n ? '' : 'zero'}" data-tcf="${k}"><span class="ic">${ic}</span><span class="tn">${t}</span><b>${n}</b><span class="td">${sub}</span></button>`;
      // Yêu cầu sửa, xoá: mục riêng
      const sx = (S.data.sx || []).slice().reverse(), sxW = sx.filter((x) => x.st === 'wait'), sxDone = sx.filter((x) => x.st !== 'wait').slice(0, 10);
      const suaOlds = boss ? (S.data.requests || []).filter((r) => isSua(r) && !['Đã xoá', 'Hủy', 'Từ chối'].includes(r['Quyết định'] || '')) : [];
      const sxBox = sxW.length || suaOlds.length ? `<div class="card" style="margin-bottom:14px;border:2px solid var(--red)"><h2>✏️ Yêu cầu sửa, xoá chờ chị duyệt · ${sxW.length + suaOlds.length}</h2>
          <ul class="list">${sxW.map(sxLi).join('')}${suaOlds.map(suaOld).join('')}</ul>
          <p class="small muted" style="margin:6px 0 0">${boss ? 'Chị bấm Đồng ý thì khoản đó đổi ngay, Sheets nhận ở đợt gửi tới. Không thì khoản giữ nguyên.' : 'Chỉ chị sửa, xoá là đổi ngay. Yêu cầu của bạn chờ chị duyệt.'}</p></div>` : '';
      const add = can('thuchi') || can('denghi') ? '<button class="btn sun" id="addtc">＋ Ghi khoản tiền</button>' : '';
      return `<div class="filters"><span class="small muted">Thu, chi, đề nghị chi: ghi ở một chỗ</span><div class="row" style="margin-left:auto">${add}</div></div>
        ${sxBox}
        <div class="vp-tiles">${canPhieu ? tile('wait', 'vc4', '⏳', wait.length, 'Chờ duyệt', sumv(wait, 'Số tiền đề nghị')) + tile('over', 'vc9', '⚠️', over.length, 'Chờ chi · chị duyệt', sumv(over, 'Số tiền đề nghị')) + tile('pay', 'vc5', '💸', topay.length, 'Duyệt rồi, chờ chuyển tiền', sumv(topay, 'Số tiền đề nghị')) : ''}
          ${canNhanh || canPhieu ? tile('nopf', 'vc2', '📷', noPf.length, 'Thiếu ảnh chứng từ', 'bấm khoản để thêm ảnh') : ''}</div>
        ${fv === 'over' ? `<div class="banner" style="margin:0 0 10px">${L != null ? `<b>Chờ chi</b>: phiếu lớn hơn <b>${money(L)}</b>, mức cao nhất quản lý được tự duyệt chi. Các khoản này chờ chị duyệt.` : 'Chưa đặt hạn mức chi cho quản lý nào, nên chưa có khoản Chờ chi. Chị đặt ở Phòng Nhân sự › Trao quyền › Hạn mức duyệt chi.'}</div>` : ''}
        ${dupN ? `<div class="banner" style="margin:0 0 10px">⚠️ Có <b>${dupN}</b> khoản giống hệt nhau (cùng người ghi, cùng số tiền, cùng nội dung), có thể bị ghi 2 lần. ${fin ? 'Kiểm lại sao kê, khoản nào thừa thì bấm "Bỏ khoản trùng".' : 'Báo Tài chính kiểm lại giúp.'}</div>` : ''}
        <div class="dtabs">${Object.entries(F).map(([k, [l, a]]) => `<button data-tcf="${k}" class="${fv === k ? 'on' : ''}">${l} · ${a.length}</button>`).join('')}</div>
        ${fv === 'nopf' && pfMine.length < noPf.length ? `<div class="seg" style="margin-bottom:10px"><button data-tcme="" class="${S.tcMine ? '' : 'on'}">Cả nhà · ${noPf.length}</button><button data-tcme="1" class="${S.tcMine ? 'on' : ''}">Tôi ghi · ${pfMine.length}</button></div>` : ''}
        <div class="card">${rows.length ? `<ul class="list">${rows.slice(0, 80).map((x) => x.html()).join('')}</ul>${rows.length > 80 ? '<p class="small muted">Hiện 80 khoản mới nhất.</p>' : ''}` : '<div class="empty">Không có khoản nào ở mục này.</div>'}</div>
        ${sxDone.length ? `<div class="card" style="margin-top:14px"><h2>Yêu cầu sửa, xoá đã xử lý</h2><ul class="list">${sxDone.map(sxLi).join('')}</ul></div>` : ''}
        <p class="small muted">${can('thuchi_all') ? 'Của cả nhà.' : 'Chỉ các khoản của bạn.'} Bấm vào khoản để xem chi tiết, thêm ảnh chứng từ, sửa hoặc xoá. Chỉ chị sửa, xoá là đổi ngay; người khác sửa thì gửi chị duyệt.</p>`;
    },

    suco() {
      const all = D.incidents().filter(matchQ);
      const v = S.incView || 'open';
      const rows = v === 'open' ? all.filter((x) => !/Đã xong/.test(x['Trạng thái'])) : v === 'done' ? all.filter((x) => /Đã xong/.test(x['Trạng thái'])) : all;
      const open = D.incOpen();
      const cnt = (re) => open.filter((x) => re.test(x['Loại'])).length;
      return `<div class="filters"><div class="seg">${[['open', 'Đang mở'], ['done', 'Đã xong'], ['all', 'Tất cả']].map(([k, n]) => `<button data-iv="${k}" class="${v === k ? 'on' : ''}">${n}</button>`).join('')}</div>
          <input class="search" id="q" placeholder="Tìm sự cố…" value="${esc(S.q)}">${can('suco') ? '<button class="btn sun" id="addi">＋ Ghi sự cố</button>' : ''}</div>
        <div class="sum"><div class="card"><b style="color:var(--red)">${open.filter((x) => x['Mức độ'] === 'Khẩn').length}</b><span class="small muted">khẩn đang mở</span></div>
          <div class="card"><b>${cnt(/Khách/)}</b><span class="small muted">khách phàn nàn</span></div>
          <div class="card"><b>${cnt(/An toàn|Cơ sở|Cây/)}</b><span class="small muted">khu vườn, cơ sở, an toàn</span></div>
          <div class="card"><b>${open.length - cnt(/Khách|An toàn|Cơ sở|Cây/)}</b><span class="small muted">bếp, booking, nội bộ</span></div></div>
        <div class="card">${list(rows, incLi, v === 'open' ? 'Không có sự cố đang mở. 👏' : 'Chưa có gì.')}</div>
        <p class="small muted">Mọi sự cố ghi vào sổ chung. Khách phàn nàn tự ghi thêm sang Sales OS · Khiếu nại; khu vườn, cơ sở, an toàn tự ghi sang Operation OS · Hạng mục & sự cố. Không ghi số điện thoại, tên hay ảnh của bé.</p>`;
    },

    gopy() {
      const all = (S.data.feedback || []).slice().reverse(), boss = can('chienluoc');
      const v = S.fbView || 'all';
      const st = (x) => x['Trạng thái'] || 'Mới';
      const doneF = (x) => /nghiệm thu|Không áp dụng/.test(st(x));
      const groups = { all: ['Tất cả', () => true], new: ['Chưa xem', (x) => st(x) === 'Mới'], doing: ['Đang xử lý', (x) => /Đã xem|Đang xử lý/.test(st(x))], done: ['Đã xong', doneF] };
      const f = all.filter(groups[v][1]);
      const tone = { 'Mới': 'amber', 'Đã xem': 'blue', 'Đang xử lý': 'blue', 'Đã nghiệm thu': 'green', 'Không áp dụng': '' };
      const label = { 'Mới': 'Chưa xem', 'Đã nghiệm thu': 'Đã xong' };
      const rw = (x) => boss && x['Thưởng'] !== '' && x['Thưởng'] !== undefined && num(x['Thưởng']) > 0 ? `<span class="small muted">· thưởng ${money(num(x['Thưởng']) * 1000)}</span>` : '';
      const item = (x) => `<li ${boss ? `class="click" data-fbx="${esc(x['Mã góp ý'])}"` : ''}><div class="av">${esc(initials(x['Người gửi']))}</div><div class="body">
          <div class="row"><span class="chip sun">${esc(x['Hệ thống'])}</span><span class="chip">${esc(x['Loại'])}</span>${/gấp/i.test(x['Mức độ']) ? '<span class="chip red">Gấp</span>' : ''}<span class="small muted">${esc(x['Người gửi'])} · ${esc(x['Thời điểm'])}</span>${rw(x)}</div>
          <div style="margin-top:4px;white-space:pre-line">${esc(x['Nội dung'])}</div>${enLink(x['Nội dung'])}
          ${evidence(x['File đính kèm'])}
          ${x['Phản hồi / cách xử lý'] ? `<div class="fbre">💬 ${esc(x['Phản hồi / cách xử lý'])}</div>` : ''}
          </div><span class="chip ${tone[st(x)] || ''}">${esc(label[st(x)] || st(x))}</span></li>`;
      return `<div class="filters"><span class="muted" style="flex:1">Thấy chỗ nào thiếu sót, khó dùng, sai ở noibo, các file OS, Drive, website… thì ghi lại đây. Góp ý có ích sẽ được thưởng.</span>${can('gopy') ? '<button class="btn sun" id="addf">＋ Gửi góp ý</button>' : ''}</div>
        <div class="dtabs">${Object.entries(groups).map(([k, [l, fn]]) => `<button data-fbv="${k}" class="${v === k ? 'on' : ''}">${l} · ${all.filter(fn).length}</button>`).join('')}</div>
        <div class="card"><h2>${can('gopy_all') ? 'Góp ý của cả nhà' : 'Góp ý của tôi'} · ${f.length}</h2>${boss ? '<p class="small muted" style="margin:-4px 0 8px">Bấm vào một góp ý để đổi tình trạng, trả lời và chấm thưởng.</p>' : ''}${list(f, item, 'Chưa có góp ý nào ở mục này.')}</div>`;
    },

    // Phòng Tài chính ra menu trái (chị 18/12 tìm không thấy trong Các phòng). #taichinh-loilo mở thẳng tab Lời lỗ.
    taichinh() {
      const x = location.hash.slice(1).split('-')[1];
      return `<div class="crumb csbar"><span class="muted small">Chờ quyết nhanh, tiền, lời lỗ, dự án, phiếu chi, sổ thu chi, công nợ</span><a href="taichinh.php${x ? '#' + esc(x) : ''}" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="taichinh.php${x ? '#' + esc(x) : ''}" data-hash="${esc(location.hash)}" title="Phòng Tài chính"></iframe>`;
    },

    // Đào tạo Sale (chị dặn 22/12). Link gửi nhân viên: noibo.vuoncuangoai.com/dao-tao-sale
    daotaosale() {
      return `<div class="crumb csbar"><span class="muted small">Xem clip, làm bài tập, tập báo giá. Quản lý vận hành chấm bài ở đây.</span><a href="dao-tao-sale.php" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="dao-tao-sale.php" data-hash="#daotaosale" allowfullscreen title="Đào tạo Sale"></iframe>`;
    },

    // Đào tạo: bài học, bài test, lộ trình của vị trí mình (Phòng Nhân sự, tab Đào tạo & thưởng của người đang đăng nhập)
    daotao() {
      return `<div class="crumb csbar"><span class="muted small">Bài học, bài test và lộ trình của vị trí mình</span><a href="nhansu.php#hoc" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="nhansu.php#hoc" data-hash="${esc(location.hash)}" allowfullscreen title="Đào tạo"></iframe>`;
    },

    // Nội quy nhân sự: nội dung ở app/noi-quy.json
    noiquy() {
      return `<iframe class="csframe" src="noi-quy.php" data-hash="${esc(location.hash)}" title="Nội quy"></iframe>`;
    },

    // Của tôi: phần của mình trong Phòng Nhân sự (hồ sơ, đánh giá, lương đã duyệt, chấm công, đào tạo, đơn nghỉ việc)
    toi() {
      return `<div class="crumb csbar"><span class="muted small">Hồ sơ, đánh giá, lương đã duyệt, chấm công, đào tạo, xin nghỉ việc</span><a href="nhansu.php#toi" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="nhansu.php#toi" data-hash="${esc(location.hash)}" title="Của tôi"></iframe>`;
    },

    // Kho chung (Supply): cùng trang kho trong Phòng Vận hành. Người Quầy có quyền kho cũng nhập, xuất, huỷ, kiểm như nhau (chị dặn 19/12)
    kho() {
      vb.src = can('phong_vanhanh') ? '' : 'quay';
      return vhStyle + `<div id="vh"><div class="crumb csbar"><span class="muted small">Kho chung của Quầy và Vận hành. Mỗi phiếu nhập, xuất, huỷ, kiểm tự ghi về Supply OS · Nhật ký kho noibo.</span>${can('quay_ban') ? '<a href="#quay">‹ Về quầy</a>' : ''}</div>` + vbSupplyView() + '</div>';
    },

    // Quầy bán hàng (thay KiotViet, chị chốt 18/12): bán món, QR chuyển khoản, in bill 80mm, chốt quầy
    quay() {
      const x = location.hash.slice(1).split('-')[1];
      return `<div class="crumb csbar"><span class="muted small">Bán món, thu tiền mặt hoặc QR, in bill, chốt quầy cuối ngày</span><a href="quay.php${x ? '#' + esc(x) : ''}" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="quay.php${x ? '#' + esc(x) : ''}" data-hash="${esc(location.hash)}" title="Quầy bán hàng"></iframe>`;
    },

    phong() {
      const sub = (location.hash.slice(1).split('-')[1] || '');
      const rooms = ROOMS.filter((r) => (can(r.perm) || (r.alt && can(r.alt))) && (r.key !== 'nhansu' || S.user?.nhansu));
      const r = rooms.find((x) => x.key === sub);
      if (r && r.key === 'lamvuon') return lvRoom(r);
      if (r) {
        // 19/12: mỗi phòng có tab Quy trình riêng (#phong-<phòng>-quytrinh), nút tab nằm cạnh "‹ Các phòng"
        // Phòng Sale, Chiến lược đã có tab Quy trình riêng phía trên nên không thêm tab (chị dặn 19/12 10:24)
        const own = QT_OWN.includes(r.key), tab = location.hash.slice(1).split('-')[2], back = '<a href="#phong">‹ Các phòng</a>';
        const qt = !own && tab === 'quytrinh', ls = isChiLs() && tab === 'lichsu';
        if (qt || ls) return `<div class="crumb csbar"><span class="rtwrap">${back}${roomTabs(r, qt ? 'qt' : 'ls')}</span><span class="small muted">${esc(r.desc)}</span></div>` + (qt ? qtView(r) : lsView(r.key));
        const h = r.key === 'chienluoc' ? strategyRoom() : roomPage(r);
        if (own && !isChiLs()) return h;
        return h.includes(back) ? h.replace(back, `<span class="rtwrap">${back}${roomTabs(r, 'p')}</span>`) : `<div class="crumb csbar"><span class="rtwrap">${back}${roomTabs(r, 'p')}</span></div>` + h;
      }
      return `<p class="muted" style="margin-top:-6px">Mỗi phòng một trang riêng: việc của phòng, số liệu chính, dự án và KPI. Dữ liệu lấy thẳng từ các OS.</p>
        <div class="grid g3 rooms">${rooms.map((x) => { const st = roomStats(x);
          return `<a class="card room" href="#phong-${x.key}"><div class="ric">${x.ic}</div><div class="t">${esc(x.name)}</div><div class="s">${esc(x.desc)}</div>
            <div class="row" style="margin-top:8px">${st.map(([n, l, c]) => `<span class="chip ${c || ''}">${n} ${esc(l)}</span>`).join('')}</div></a>`; }).join('')}</div>`;
    },

    quantri() {
      // 19/12 14:06 chị dặn: Quản trị chia tab cho dễ nhìn (các phần vẫn vẽ sẵn, chỉ ẩn phần chưa chọn)
      const boss = S.user.role === 'chi';
      const T = [['nguoi', '👥 Người dùng'], ['phong', '🚪 Ai vào phòng nào'], ['vaitro', '🔑 Quyền theo vai trò']].concat(boss ? [['gui', '🔄 Lịch sử gửi Sheets'], ['sua', '🕘 Lịch sử sửa'], ['ketnoi', '🔗 Kết nối Google']] : []);
      const cur = T.some(([k]) => k === S.qtTab) ? S.qtTab : 'nguoi';
      const P = (k, html) => `<div data-qtp="${k}"${k === cur ? '' : ' hidden'}>${html}</div>`;
      return `<div class="filters"><div class="seg">${T.map(([k, n]) => `<button data-qtab="${k}" class="${k === cur ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        ${P('nguoi', `<div class="filters"><span class="muted" style="flex:1">Ai được vào hệ thống, vai trò gì. Bấm vào một người để sửa, đặt lại PIN hoặc khoá.</span><button class="btn sun" id="add">＋ Thêm người</button></div>
        <div id="ul" class="users"><div class="card empty">Đang tải…</div></div>`)}
        ${P('phong', `<p class="small muted" style="margin-top:0">Ai thuộc bộ phận nào, vào được phòng nào</p><div id="roommap" class="card" style="overflow-x:auto"><div class="empty">Đang tải…</div></div>`)}
        ${P('vaitro', `<p class="small muted" style="margin-top:0">Quyền mặc định theo vai trò (tick riêng cho từng người khi bấm vào thẻ ở tab Người dùng)</p><div class="roles" id="roles"></div>`)}
        ${boss ? P('gui', `<div id="synclog" class="card"><div class="empty">Đang tải…</div></div>`) + P('sua', `<div>${lsView('all')}</div>`) + P('ketnoi', `<form class="card form" id="cf" style="max-width:560px">
          <p class="small muted" style="margin:0">Chỉ dùng khi đổi khoá hoặc triển khai lại Apps Script. Web kiểm với Google trước khi lưu.</p>
          <label>Link Apps Script<input name="url" required autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec"></label>
          <label>Khoá<input name="key" type="password" required autocomplete="off"></label>
          <div id="cmsg"></div><button class="btn">Lưu kết nối</button></form>`) : ''}`;
    },
  };

  /* ---------- lịch tháng ---------- */
  const people = (evs) => evs.reduce((a, e) => {
    const r = e.raw;
    if (e.kind === 'le') { a.nl += num(r['Người lớn']); a.be += num(r['Bé 3-12']); a.nho += num(r['Bé dưới 3']); }
    else { a.be += num(r['Trẻ em']); a.nl += num(r['Người lớn']); if (!num(r['Trẻ em']) && !num(r['Người lớn'])) a.chua += num(r['Tổng khách']); }
    return a;
  }, { nl: 0, be: 0, nho: 0, chua: 0 });
  const peopleTxt = (p) => [p.nl && `${p.nl} người lớn`, p.be && `${p.be} bé`, p.nho && `${p.nho} bé dưới 3`, p.chua && `${p.chua} khách chưa tách lớn/bé`].filter(Boolean).join(' · ') || '0 khách';

  /** Gộp món: "Mâm quê × 2, Gà nướng × 1" → { 'Mâm quê': 2, 'Gà nướng': 1 }. */
  function dishes(evs, field) {
    const out = {};
    evs.forEach((e) => String(e.raw[field] || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const m = x.match(/^(.*?)\s*[×x]\s*(\d+)\s*$/);
      const name = (m ? m[1] : x).replace(/^bé:\s*/i, 'Bé: ').trim(), n = m ? +m[2] : 1;
      out[name] = (out[name] || 0) + n;
    }));
    return Object.entries(out).sort((a, b) => b[1] - a[1]);
  }
  const countBy = (evs, field) => { const o = {}; evs.forEach((e) => { const k = e.raw[field] || 'Chưa rõ'; o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const tally = (rows) => rows.length ? `<ul class="tally">${rows.map(([k, n]) => `<li><span>${esc(k)}</span><b>${n}</b></li>`).join('')}</ul>` : '<div class="empty">Chưa có.</div>';

  function calendar(kind) {
    const m = S.month || (S.month = new Date(today().getFullYear(), today().getMonth(), 1));
    const start = new Date(m);
    start.setDate(1 - ((m.getDay() + 6) % 7)); // bắt đầu từ thứ Hai
    const all = D.events().filter((e) => e.kind === kind);
    const byDay = {};
    all.forEach((e) => { (byDay[key(e.d)] = byDay[key(e.d)] || []).push(e); });
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      if (i >= 35 && d.getMonth() !== m.getMonth()) break;
      const evs = byDay[key(d)] || [], inM = d.getMonth() === m.getMonth();
      const p = people(evs);
      const pills = kind === 'doan'
        ? evs.slice(0, 3).map((e) => `<div class="ev doan" data-open="${esc(e.id)}">${esc(e.name)} · ${e.n}</div>`).join('') + (evs.length > 3 ? `<div class="ev more">+${evs.length - 3} đoàn</div>` : '')
        : (evs.length ? `<div class="ev le">${p.nl} NL · ${p.be + p.nho} bé</div><div class="ev le">${evs.length} nhóm</div>` : '');
      cells.push(`<div class="day ${inM ? '' : 'off'} ${days(d) < 0 ? 'past' : ''} ${days(d) === 0 ? 'today' : ''}" ${inM ? `data-day="${key(d)}"` : ''}>
        ${inM ? `<div class="n">${d.getDate()}${evs.length ? `<em>${p.nl + p.be + p.nho + p.chua} khách</em>` : ''}</div>${pills}
        <div class="dots">${evs.slice(0, 8).map((e) => `<i class="${e.kind}"></i>`).join('')}</div>` : ''}
      </div>`);
    }
    const mm = all.filter((e) => e.d && e.d.getMonth() === m.getMonth() && e.d.getFullYear() === m.getFullYear());
    const pm = people(mm);
    return `<div class="card"><div class="cal-head"><button class="nb" id="pm" aria-label="Tháng trước">‹</button><h2>Tháng ${m.getMonth() + 1}/${m.getFullYear()}</h2><button class="nb" id="nm" aria-label="Tháng sau">›</button>
        <button class="btn ghost" id="tm" style="min-height:38px;padding:6px 14px">Hôm nay</button>
        <div class="legend"><span><i style="background:${kind === 'doan' ? 'var(--brand)' : 'var(--sun)'}"></i>${mm.length} ${kind === 'doan' ? 'đoàn' : 'nhóm khách lẻ'}</span><span>${peopleTxt(pm)}</span></div></div>
      <div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => `<div class="dow">${x}</div>`).join('')}${cells.join('')}</div>
      <p class="small muted" style="margin:10px 0 0">Bấm vào một ngày để xem ${kind === 'doan' ? 'các đoàn, phần ăn và yêu cầu riêng' : 'tổng người lớn, bé, gói và món cần chuẩn bị'}. Bấm vào tên để xem đầy đủ thông tin.</p></div>`;
  }

  /* ---------- Các phòng ---------- */
  const ROOMS = [
    { key: 'chienluoc', perm: 'chienluoc', ic: '🧭', name: 'Phòng Chiến lược', desc: 'Ý tưởng, emergent, chiến lược và dự án chờ chị chốt', depts: ['Quản lý'] },
    { key: 'kehoach', perm: 'phongban', ic: '🗂️', name: 'Phòng Kế hoạch', desc: 'Tải việc từng bộ phận, việc trễ, lịch nghỉ', depts: [] },
    { key: 'taichinh', perm: 'taichinh', ic: '💰', name: 'Phòng Tài chính', desc: 'Dự toán từng dự án, thực chi, duyệt chi, lợi nhuận', depts: ['Tài chính'] },
    { key: 'sanpham', perm: 'sanpham', ic: '🎁', name: 'Phòng Sản phẩm', desc: 'Sản phẩm, kit, combo, shop online', depts: ['Sản phẩm'] },
    { key: 'marketing', perm: 'marketing', ic: '📣', name: 'Phòng Marketing', desc: 'Nội dung, live, quảng cáo', depts: ['Marketing'] },
    { key: 'sale', perm: 'phong_sale', ic: '🤝', name: 'Phòng Sale', desc: 'Khách đang theo đuổi, khách cần chăm, booking', depts: ['Sale'] },
    { key: 'vanhanh', perm: 'phong_vanhanh', ic: '🌿', name: 'Phòng Vận hành', desc: 'Phần quản lý: lịch, chốt đoàn, khu, điều phối, kho, kết ca', depts: ['Điều hành', 'Kho & mua hàng'] },
    // 23/12 chị dặn: tách Làm vườn khỏi Vận hành, chia theo công việc
    { key: 'lamvuon', perm: 'phong_vanhanh', ic: '🌱', name: 'Phòng Làm vườn', desc: 'Nhân sự làm vườn: việc ngày, tuần, tháng, quý theo từng loại việc, ai làm, điểm KPI', depts: ['Chăm vườn'] },
    // Phòng Nhân sự (18/12): Vận hành vào được phần hoạt náo viên (nhansu_hnv), không thấy lương, hồ sơ người khác
    { key: 'nhansu', perm: 'phong_nhansu', alt: 'nhansu_hnv', ic: '👥', name: 'Phòng Nhân sự', desc: 'Hồ sơ, đánh giá, chấm công, lương, đào tạo, nghỉ phép, nghỉ việc', depts: ['Nhân sự'] },
    // Phòng AI (19/12): yêu cầu cho Claude chạy mỗi sáng, hỏi ChatGPT / Gemini
    { key: 'ai', perm: 'phong_ai', ic: '🤖', name: 'Phòng AI', desc: 'Giao việc, đặt lịch cho Claude, ChatGPT, Gemini và xem kết quả', depts: ['AI'] },
  ];
  const roomTasks = (r) => D.openTasks().filter((t) => !r.depts.length || r.depts.includes(t['Bộ phận']));
  const lateOf = (a) => a.filter((t) => t._d && days(t._d) < 0);
  /** Số trên menu trái cho từng phòng: chị thấy việc chờ chị của phòng; người khác thấy việc trễ của phòng. Tài chính cộng cọc, chờ chuyển, ngân sách. */
  // Số báo ở menu trái (chị dặn 19/12): sự cố đang mở, góp ý chưa xem
  function topBadge(id) {
    try {
      if (id === 'noiquy') return S.user.noiquy ? 1 : 0;
      if (id === 'suco') return D.incOpen().length;
      if (id === 'thuchi') return myNoPf().length;
      if (id === 'gopy') return !can('gopy_all') ? 0 : (S.data.feedback || []).filter((x) => (x['Trạng thái'] || 'Mới') === 'Mới').length;
    } catch (e) { /* */ }
    return 0;
  }
  function roomBadge(r) {
    try {
      if (r.key === 'vanhanh') vhNewLoad();
      if (r.key === 'vanhanh' && (S.vhNew || S.vhHold)) return (S.vhNew || 0) + (S.vhHold || 0) + lateOf(roomTasks(r)).length;
      if (r.key === 'taichinh') { const f = apFin(); return f && !f.err ? f.coc.length + f.req.wait[0] + f.req.ok[0] + f.bud + f.kiot : 0; }
      if (S.user.role === 'chi' && AP_ROOM[r.key]) return apRoomCount(r.key, approvals());
      return lateOf(roomTasks(r)).length;
    } catch (e) { return 0; }
  }
  // 19/12 chị dặn: dự án chỉ hiện cho phòng liên quan. Phòng liên quan ghi ở Strategy OS › Dự án chiến lược, cột "Bộ phận đã phân công"
  // (tên phòng: Sản phẩm, Marketing, Sale, Vận hành, Supply, Tài chính, Kế hoạch, Nhân sự; cách nhau dấu phẩy). Cột trống thì theo việc đã gắn mã dự án.
  const ROOM_PH = { kehoach: ['Kế hoạch'], taichinh: ['Tài chính'], sanpham: ['Sản phẩm'], marketing: ['Marketing'], sale: ['Sale'], vanhanh: ['Vận hành', 'Supply'], lamvuon: ['Làm vườn', 'Chăm vườn'], nhansu: ['Nhân sự'] };
  const projRooms = (p) => String(p['Bộ phận đã phân công'] || '').split(/[,;\/]/).map((x) => x.trim()).filter(Boolean);
  const projOf = (r) => D.projects().filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || '')).filter((p) => {
    const own = projRooms(p), ph = ROOM_PH[r.key] || [];
    if (own.length) return ph.some((x) => own.includes(x)) || r.depts.some((d) => own.includes(d));
    return !!r.depts.length && D.giao().some((t) => t['Mã dự án'] === p['Project ID'] && r.depts.includes(t['Bộ phận']));
  });
  /** #phong-marketing-tongquan → mở khung phòng ở #tongquan */
  const subHash = () => { const x = location.hash.slice(1).split('-').slice(2).join('-'); return x && x !== 'mau' ? '#' + x : ''; }; // #phong-marketing-cd-CD-MOCUA → #cd-CD-MOCUA
  function roomStats(r) {
    if (r.key === 'chienluoc') { const ap = approvals(); const id = (S.data.ideas || []).filter((x) => /Mới|Đang cân nhắc/.test(x['Trạng thái'])).length; return [[ap.dec.length, 'chờ chốt', ap.dec.length ? 'amber' : ''], [id, 'ý tưởng mới'], [D.projects().length, 'dự án']]; }
    if (r.key === 'taichinh') {
      const f = apFin(), w = D.requests().filter((x) => x._st === 'Chờ duyệt').length, p = D.requests().filter((x) => x._st === 'Chờ thanh toán').length;
      const out = [[w, 'chờ duyệt chi', w ? 'amber' : ''], [p, 'chờ chuyển tiền', p ? 'blue' : '']];
      if (f && !f.err) { out.unshift([f.coc.length, 'cọc chờ xác nhận', f.coc.length ? 'amber' : 'green']); if (f.bud) out.push([f.bud, 'ngân sách chờ duyệt', 'amber']); }
      return out;
    }
    const a = roomTasks(r), l = lateOf(a).length;
    const out = [[a.length, 'việc mở'], [l, 'trễ', l ? 'red' : 'green']];
    if (r.key === 'sale') out.push([D.pipeOpen().length, 'khách theo đuổi']);
    if (r.key === 'vanhanh') out.push([D.incOpen().length, 'sự cố mở', D.incOpen().length ? 'amber' : '']);
    return out;
  }
  // 18/12: đầu trang đã ghi tên phòng, ở đây chỉ còn dòng mô tả (bỏ khối nâu trùng tên)
  const roomHead = (r, extra = '') => `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><span class="small muted">${esc(r.desc)}</span></div>${extra}`;
  // 18/12: ô chỉ số nền màu như Phòng Sale (assets/phong.css). [số, nhãn, màu red|amber|green|blue, biểu tượng]
  const SC_C = { red: 9, amber: 8, green: 3, blue: 5, brand: 1 };
  const SC_IC = [[/trễ|lệch/i, '⏰'], [/chưa có hạn|chưa hạn/i, '❓'], [/nghỉ/i, '🌴'], [/tới hạn|7 ngày/i, '📅'], [/dự án/i, '📁'], [/duyệt/i, '✍️'], [/thu\b|đã thu/i, '💵'], [/chi\b|đã chi/i, '💸'], [/thanh toán|chuyển/i, '🏦'], [/khách/i, '🤝'], [/sự cố/i, '⚠️'], [/việc/i, '📋']];
  const statCards = (a) => `<div class="vp-tiles">${a.map(([n, l, c, ic], i) => { const k = ic || (SC_IC.find(([re]) => re.test(l)) || [])[1];
    return `<div class="vp-tile vc${SC_C[c] || [1, 7, 5, 6][i % 4]}${k ? '' : ' noic'}" style="cursor:default">${k ? `<span class="ic">${k}</span>` : ''}<b>${n}</b><span class="tn">${esc(l)}</span></div>`; }).join('')}</div>`;
  function roomPage(r) {
    if(r.key==='vanhanh'){
      if(S.user.role==='chi'&&location.hash==='#phong-vanhanh-mau')return vhStyle+schoolDemo.view();
      return vhStyle+vhView();
    }
    const open = roomTasks(r).sort((a, b) => (a._d || 9e15) - (b._d || 9e15)), late = lateOf(open);
    const week = open.filter((t) => t._d && days(t._d) >= 0 && days(t._d) <= 7);
    const projs = projOf(r);
    const projLi = (p) => { const n = D.openTasks().filter((t) => t['Mã dự án'] === p['Project ID']).length;
      return `<li><div class="body"><div class="t">${esc(p['Tên dự án chiến lược'])} <span class="small muted">${esc(p['Project ID'])}</span></div>
        ${p['KPI'] ? `<div class="s">🎯 ${esc(String(p['KPI']).split('\n').filter(Boolean).join(' · '))}${p['Mức mục tiêu'] ? ' · cần ' + esc(String(p['Mức mục tiêu']).split('\n')[0]) : ''}</div>` : ''}</div>
        <div class="due">${chip(p['Trạng thái kế hoạch'])}${n ? `<span class="small muted">còn ${n} việc</span>` : ''}</div></li>`; };
    let body = '';
    if (r.key === 'kehoach') {
      const rows = DEPT_LIST().map((d) => { const a = D.openTasks().filter((t) => t['Bộ phận'] === d); return [d, a.length, lateOf(a).length, a.filter((t) => !t._d).length]; }).filter((x) => x[1]);
      const ppl = {}; D.openTasks().forEach((t) => whoList(t['Người làm']).forEach((p) => { const k = p.trim(); if (k) ppl[k] = (ppl[k] || 0) + 1; }));
      const lv = (S.data.leaves || []).filter((l) => /Đã duyệt|Chờ duyệt/.test(l['Trạng thái']) && (days(pdate(l['Đến ngày']) || pdate(l['Từ ngày'])) ?? -1) >= 0);
      body = `${statCards([[D.openTasks().length, 'việc đang mở'], [lateOf(D.openTasks()).length, 'việc trễ hạn', 'red'], [D.openTasks().filter((t) => !t._d).length, 'việc chưa có hạn', 'amber'], [lv.length, 'lượt nghỉ sắp tới']])}
        <div class="grid g2"><div class="card"><h2>📊 Tải việc theo bộ phận</h2><table class="ttable"><thead><tr><th>Bộ phận</th><th>Đang mở</th><th>Trễ</th><th>Chưa hạn</th></tr></thead><tbody>${rows.map(([d, n, l, nd]) => `<tr><td>${esc(d)}</td><td>${n}</td><td>${l ? `<b class="late">${l}</b>` : '0'}</td><td>${nd}</td></tr>`).join('')}</tbody></table></div>
        <div class="card"><h2>👥 Việc trên vai từng người</h2><ul class="tally">${Object.entries(ppl).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><span>${esc(k)}</span><b>${n}</b></li>`).join('')}</ul></div></div>
        <div class="grid g2" style="margin-top:14px"><div class="card"><h2>⚠️ Việc trễ hạn · ${lateOf(D.openTasks()).length}</h2>${list(lateOf(D.openTasks()).slice(0, 15), taskLi, 'Không có việc trễ. 👏')}</div>
        <div class="card"><h2>🗓️ Lịch nghỉ sắp tới<a class="more" href="#nghi">Mở lịch nghỉ</a></h2>${list(lv, (l) => `<li class="click" data-leave="${esc(l['Mã'])}"><div class="body"><div class="t">${esc(l['Người nghỉ'])}</div><div class="s">${esc(l['Từ ngày'])}${l['Đến ngày'] && l['Đến ngày'] !== l['Từ ngày'] ? ' – ' + esc(l['Đến ngày']) : ''} · ${esc(l['Buổi'] || '')}</div></div>${chip(l['Trạng thái'])}</li>`, 'Chưa có ai xin nghỉ.')}</div></div>`;
      return roomHead(r) + body;
    }
    if (r.key === 'taichinh' && can('taichinh')) {
      // Phòng Tài chính thật (cùng trang với menu): Chờ quyết nhanh, tiền, lời lỗ, dự án, thu chi, quầy, công nợ, quỹ, thuế
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="taichinh.php${subHash()}" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="taichinh.php${subHash()}" data-hash="${esc(location.hash)}" title="Phòng Tài chính"></iframe>`;
    }
    if (r.key === 'taichinh') {
      const rs = D.requests(), wait = rs.filter((x) => x._st === 'Chờ duyệt'), pay = rs.filter((x) => x._st === 'Chờ thanh toán');
      const q = S.data.quick || [], m = today(); const inM = q.filter((x) => { const d = pdate(x['Ngày giao dịch']); return d && d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); });
      const sum = (t) => inM.filter((x) => x['Thu / Chi'] === t).reduce((a, x) => a + num(x['Số tiền']), 0);
      const bud = D.projects().filter((p) => num(p['Ngân sách']));
      body = `${statCards([[money(sum('Thu')), 'thu tháng này (nhập nhanh)', 'green'], [money(sum('Chi')), 'chi tháng này (nhập nhanh)', 'red'], [wait.length, 'đề nghị chờ duyệt · ' + money(wait.reduce((a, x) => a + num(x['Số tiền đề nghị']), 0)), 'amber'], [pay.length, 'chờ thanh toán', 'blue']])}
        <div class="grid g2"><div class="card"><h2>🧾 Đề nghị chi chờ duyệt<a class="more" href="#thuchi">Mở thu chi</a></h2>${list(wait, reqLi, 'Không có phiếu chờ duyệt.')}</div>
        <div class="card"><h2>📁 Ngân sách dự án đã duyệt</h2>${bud.length ? `<ul class="tally">${bud.map((p) => `<li><span>${esc(p['Project ID'] + ' · ' + p['Tên dự án chiến lược'])}</span><b>${money(p['Ngân sách'])}</b></li>`).join('')}</ul>` : '<div class="empty">Dự án chưa ghi ngân sách được duyệt trong Strategy OS.</div>'}</div></div>`;
      return roomHead(r) + body;
    }
    const extra = [];
    if (r.key === 'marketing' && can('marketing')) {
      // Phòng Marketing: một khung trang đầy đủ, đọc ghi Marketing OS
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="marketing.php" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="marketing.php${subHash()}" data-hash="${esc(location.hash)}" title="Phòng Marketing"></iframe>`;
    }
    if (r.key === 'taichinh' && can('taichinh')) {
      // Phòng Tài chính: một khung trang đầy đủ (dự toán dự án, thực chi, duyệt chi, sổ thu chi, công nợ)
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="taichinh.php" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="taichinh.php${subHash()}" data-hash="${esc(location.hash)}" title="Phòng Tài chính"></iframe>`;
    }
    if (r.key === 'sanpham' && can('sanpham')) {
      // Phòng Sản phẩm: một khung trang đầy đủ, giống Phòng Sale
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="sanpham.php" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="sanpham.php${subHash()}" data-hash="${esc(location.hash)}" title="Phòng Sản phẩm"></iframe>`;
    }
    if (r.key === 'ai') {
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="ai.php${subHash()}" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="ai.php${subHash()}" data-hash="${esc(location.hash)}" title="Phòng AI"></iframe>`;
    }
    if (r.key === 'nhansu') {
      // Phòng Nhân sự: một khung trang đầy đủ, đọc ghi People OS
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="nhansu.php${subHash()}" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="nhansu.php${subHash()}" data-hash="${esc(location.hash)}" title="Phòng Nhân sự"></iframe>`;
    }
    if (r.key === 'sale') {
      // Phòng Sale: chỉ một khung Customer Sale, không thêm tab hay tiêu đề trùng
      return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="customer-sale.php" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="customer-sale.php${subHash()}" title="Customer Sale" data-hash="${esc(location.hash)}"></iframe>`;
    }
    if (r.key === 'sale') {
      const ps = D.pipeOpen(), st = {}; ps.forEach((p) => { const k = D.stage(p); st[k] = (st[k] || 0) + 1; });
      const care = D.careMonth(), bk = D.between(0, 30).filter((e) => e.kind === 'doan');
      extra.push(`<div class="grid g2" style="margin-top:14px"><div class="card"><h2>🎯 Khách đang theo đuổi · ${ps.length}<a class="more" href="#lich">Mở</a></h2><ul class="tally">${Object.entries(st).sort((a, b) => D.stageIdx(a[0]) - D.stageIdx(b[0])).map(([k, n]) => `<li><span>${esc(k)}</span><b>${n}</b></li>`).join('')}</ul></div>
        <div class="card"><h2>🚌 Đoàn 30 ngày tới · ${bk.length}</h2>${list(bk.slice(0, 8), evLi, 'Chưa có đoàn.')}</div></div>
        ${canSale() ? `<div class="card" style="margin-top:14px"><h2>🤝 Khách cần chăm · ${care.length}</h2>${list(care.slice(0, 10), careLi, 'Chưa có.')}</div>` : ''}`);
    }
    if (r.key === 'vanhanh') {
      const ar = ((S.data.areas || {}).items || []).filter((x) => /xử lý|khẩn|theo dõi/i.test(x['Tình trạng'] || ''));
      extra.push(`<div class="grid g2" style="margin-top:14px"><div class="card"><h2>📅 Khách 7 ngày tới · ${D.between(0, 7).length} lượt</h2>${list(D.between(0, 7).slice(0, 10), evLi, 'Chưa có khách đặt trước.')}</div>
        <div class="card"><h2>🌳 Khu cần để ý · ${ar.length}<a class="more" href="#vuon">Mở khu vườn</a></h2>${list(ar, (x) => `<li><div class="body"><div class="t">${esc(x['Tên hạng mục'])}</div><div class="s">${esc(x['Vấn đề hiện tại'] || x['Khu vực'] || '')}</div></div>${chip(x['Tình trạng'])}</li>`, 'Khu nào cũng ổn.')}</div></div>
        ${D.incOpen().length ? `<div class="card" style="margin-top:14px"><h2>⚠️ Sự cố đang mở · ${D.incOpen().length}</h2>${list(D.incOpen().slice(0, 8), incLi)}</div>` : ''}`);
    }
    body = (body || '') + `${statCards([[open.length, 'việc đang mở'], [late.length, 'việc trễ hạn', late.length ? 'red' : 'green'], [week.length, 'việc tới hạn 7 ngày', 'amber'], [projs.length, 'dự án có phần của phòng']])}
      <div class="grid g2"><div class="card"><h2>✅ Việc của phòng · ${open.length}<a class="more" href="#viec">Mở bảng việc</a></h2>${list(open.slice(0, 12), taskLi, 'Phòng không còn việc mở. 👏')}</div>
      <div class="card"><h2>🎯 Dự án và KPI</h2>${list(projs, projLi, 'Chưa có dự án nào gắn với phòng.')}</div></div>${extra.join('')}`;
    return roomHead(r) + body;
  }

  /* ---------- Quy trình từng phòng (chị dặn 19/12) ----------
   * Mỗi phòng một tab Quy trình (#phong-<phòng>-quytrinh). Bộ quy trình dùng chung data/workflows.json (Phòng Sale, Chiến lược cùng đọc),
   * lưu xong máy chép sang Operation OS tab "Quy trình các phòng". SOP và link file workflow gốc đọc từ Operation OS (api.php?a=sop).
   * Tạo việc: chọn quy trình là các bước vào thẳng danh sách việc (tổ hợp việc trong Task OS). */
  const QT_DEPT = { chienluoc: 'Chiến lược', kehoach: 'Kế hoạch', taichinh: 'Tài chính', sanpham: 'Sản phẩm', marketing: 'Marketing', sale: 'Sale', vanhanh: 'Vận hành', nhansu: 'Nhân sự' };
  const QT_WF_DEPT = { 'WF-1': 'Sale', 'WF-2': 'Sale', 'WF-3': 'Sale', 'WF-4': 'Tài chính', 'WF-5': 'Vận hành', 'WF-6': 'Vận hành' };
  // Phòng của quy trình → bộ phận trong Task OS
  const QT_TASK_DEPT = { 'Vận hành': 'Điều hành', 'Chiến lược': 'Quản lý', 'Kế hoạch': 'Quản lý', 'Tài chính': 'Quản lý', 'Nhân sự': 'Quản lý', 'Chung': 'Quản lý' };
  const QT_OWN = ['sale', 'chienluoc'];
  // Chủ quản (quyền quytrinh_sua) sửa, cho chạy hoặc tạm dừng quy trình của bộ phận mình; chị sửa tất cả
  const QT_USER_DEPT = { 'Điều hành': 'Vận hành', 'Chăm vườn': 'Vận hành', 'Kho & mua hàng': 'Vận hành', 'Quản lý': 'Chung' };
  const qtMyDepts = () => (S.user.role === 'chi' ? null : can('quytrinh_sua') ? (S.user.depts || []).map((d) => QT_USER_DEPT[d] || d) : []);
  const qtCan = (dept) => { const m = qtMyDepts(); return m === null || m.includes(dept); };
  const qtDept = (w) => w.dept || QT_WF_DEPT[w.id] || 'Sale';
  const qtWhen = (w) => w.when ? (w.when === 'Tài chính xác nhận cọc' ? 'Tài chính xác nhận cọc' : 'Khách đổi sang "' + w.when + '"') : (w.use || 'Tạo tay khi cần');
  const sopRoom = (s) => /sale|tư vấn|báo giá|chăm sóc khách/i.test((s.group || '') + ' ' + (s.title || '')) ? 'sale' : 'vanhanh';
  const linkRooms = (l) => {
    const c = [l.code, l.name, l.when, l.group].join(' ');
    if (/^(MASTER|LIÊN PB|FOLDER)$/.test(l.code)) return Object.keys(QT_DEPT);
    if (/WF-0?[45]\b|sản phẩm/i.test(c)) return ['sanpham', 'sale'];
    if (/^B0?1[–-]0?6$|^B14|Sales|tái booking/i.test(l.code + ' ' + l.name)) return ['sale'];
    if (/^WF-0?[1236]\b|^B01[–-]B16/.test(l.code)) return ['sale', 'vanhanh'];
    return ['vanhanh'];
  };
  function qtLoad(force) {
    if (S.qtP && !force) return S.qtP;
    S.qtP = Promise.all([api('workflows'), api('sop', null, force ? '&refresh=1' : '').catch((e) => ({ sop: null, err: e.message }))])
      .then(([w, s]) => { S.qt = { list: w.list, sop: s.sop || { sops: [], links: [] }, err: s.err || '', at: s.at || 0 }; })
      .catch((e) => { S.qt = { list: null, sop: { sops: [], links: [] }, err: e.message, fail: 1 }; })
      .finally(() => { if (/-quytrinh$/.test(location.hash)) render(); });
    return S.qtP;
  }
  // Tab phòng: Trang phòng · 📋 Quy trình (trừ Sale, Chiến lược đã có sẵn) · 🕘 Lịch sử (chỉ chị thấy, chị dặn 19/12)
  const isChiLs = () => S.user && S.user.role === 'chi';
  const roomTabs = (r, m) => `<span class="rtabs"><a href="#phong-${r.key}" class="${m === 'p' ? 'on' : ''}">${r.ic} Trang phòng</a>${QT_OWN.includes(r.key) ? '' : `<a href="#phong-${r.key}-quytrinh" class="${m === 'qt' ? 'on' : ''}">📋 Quy trình</a>`}${isChiLs() ? `<a href="#phong-${r.key}-lichsu" class="${m === 'ls' ? 'on' : ''}">🕘 Lịch sử</a>` : ''}</span>`;

  /* ---------- Lịch sử sửa (chị dặn 19/12) ----------
   * Mọi lần lưu, sửa, xoá trên noibo máy tự ghi một dòng (app/lichsu.php). Mỗi phòng một tab Lịch sử, chỉ chị thấy.
   * Chị tích ô từng dòng hoặc "Chọn hết" để xoá bớt; xoá trên web thôi, tab ẩn "Lịch sử" trong từng OS vẫn giữ bản lưu trữ. */
  function lsLoad(room, force) {
    if (S.ls && S.ls.room === room && !force) return;
    if (S.lsBusy === room) return;
    S.lsBusy = room;
    if (!S.ls || S.ls.room !== room) { S.lsSel = {}; S.lsQ = ''; S.lsMore = 0; }
    api('lichsu', null, '&room=' + room)
      .then((j) => { S.ls = { room, rows: j.rows, total: j.total, names: j.names, sync: j.sync, at: Date.now() }; })
      .catch((e) => { S.ls = { room, rows: [], total: 0, names: {}, err: e.message }; })
      .finally(() => { S.lsBusy = ''; if (/-lichsu$|^#quantri/.test(location.hash)) render(); });
  }
  function lsView(room) {
    if (!S.ls || S.ls.room !== room) { lsLoad(room); return '<div class="card empty">Đang tải lịch sử…</div>'; }
    // Trang tự làm mới mỗi phút: lấy lại lịch sử mới (giữ ô đã tích)
    if (Date.now() - (S.ls.at || 0) > 60000) lsLoad(room, true);
    const L = S.ls, sel = S.lsSel || (S.lsSel = {}), q = (S.lsQ || '').toLowerCase();
    const rows = L.rows.filter((x) => !q || (x.what + ' ' + x.by + ' ' + (x.detail || '')).toLowerCase().includes(q));
    const nSel = rows.filter((x) => sel[x.id]).length, allOn = rows.length && nSel === rows.length;
    const today = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const nToday = L.rows.filter((x) => String(x.at).startsWith(today)).length, wait = L.rows.filter((x) => !x.s).length;
    const ago = (t) => { const d = Math.round((Date.now() / 1000 - t) / 60); return d < 1 ? 'vừa xong' : d < 60 ? d + ' phút trước' : d < 1440 ? Math.round(d / 60) + ' giờ trước' : Math.round(d / 1440) + ' ngày trước'; };
    return `${statCards([[L.total, 'lần sửa đang lưu', 'brand', '🕘'], [nToday, 'lần sửa hôm nay', 'green', '📅'], [wait, 'chờ gửi về Sheets', wait ? 'amber' : 'blue', '⏳']])}
      <div class="card ls"><h2>🕘 Lịch sử sửa${room === 'all' ? ' · tất cả các phòng' : ''}</h2>
        <p class="small muted" style="margin-top:0">Mỗi lần ai đó lưu, sửa, xoá, duyệt trên noibo, máy ghi một dòng ở đây. Mỗi OS trên Google Sheets có tab ẩn "Lịch sử" nhận các dòng này mỗi 10 phút${L.sync && L.sync.at ? ' (lần gửi gần nhất ' + ago(L.sync.at) + ')' : ''}. Xoá ở đây chỉ xoá trên web, tab Lịch sử trong Sheets vẫn giữ.</p>
        ${L.err ? `<div class="msg err">${esc(L.err)}</div>` : ''}${L.sync && L.sync.err ? `<div class="msg err">Gửi về Sheets chưa được: ${esc(L.sync.err)}</div>` : ''}
        <div class="row ls-bar" style="flex-wrap:wrap;gap:8px;margin:8px 0">
          <label class="ls-all"><input type="checkbox" data-lsall="1" ${allOn ? 'checked' : ''}> Chọn hết${q ? ' (đang lọc)' : ''}</label>
          <button type="button" class="btn sm" data-lsdel="sel" ${nSel ? '' : 'disabled'}>🗑 Xoá ${nSel || ''} dòng đã chọn</button>
          <button type="button" class="btn sm ghost" data-lsdel="old">Xoá dòng cũ hơn 30 ngày</button>
          <input type="search" data-lsq="1" placeholder="Tìm: người, việc, mã…" value="${esc(S.lsQ || '')}" style="flex:1;min-width:160px">
          <a href="#" data-lsre="1" class="small">Tải lại</a>
        </div>
        ${rows.length ? `<div class="tscroll"><table class="ttable ls-t"><thead><tr><th style="width:28px"></th><th>Lúc</th><th>Ai</th>${room === 'all' || (L.rows.some((x) => x.room !== L.rows[0].room)) ? '<th>Nhóm</th>' : ''}<th>Sửa gì</th><th>Sheets</th></tr></thead><tbody>
          ${rows.slice(0, S.lsMore || 300).map((x) => `<tr><td><input type="checkbox" data-lsid="${esc(x.id)}" ${sel[x.id] ? 'checked' : ''}></td><td class="small" style="white-space:nowrap">${esc(x.at)}</td><td>${esc(x.by)}</td>${room === 'all' || (L.rows.some((y) => y.room !== L.rows[0].room)) ? `<td class="small">${esc((L.names || {})[x.room] || x.room)}</td>` : ''}
            <td><div>${esc(x.what)}</div>${x.detail && x.detail !== '[]' && x.detail !== '{}' ? `<details class="small muted"><summary>Chi tiết</summary><code style="white-space:pre-wrap;word-break:break-word">${esc(x.detail)}</code></details>` : ''}</td>
            <td>${x.s ? '<span class="chip green">Đã lưu</span>' : '<span class="chip amber">Chờ gửi</span>'}</td></tr>`).join('')}</tbody></table></div>
          ${rows.length > (S.lsMore || 300) ? `<div style="text-align:center;margin-top:8px"><button type="button" class="btn sm ghost" data-lsmore="1">Xem thêm (${rows.length - (S.lsMore || 300)} dòng)</button></div>` : ''}`
        : `<div class="empty">${q ? 'Không có dòng nào khớp.' : 'Chưa có lần sửa nào được ghi.'}</div>`}</div>`;
  }
  const lsRoom = () => (/^#quantri/.test(location.hash) ? 'all' : location.hash.slice(1).split('-')[1]);
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t.closest || !t.closest('.card.ls') || !S.ls) return;
    const sel = S.lsSel || (S.lsSel = {});
    if (t.dataset.lsid) { if (t.checked) sel[t.dataset.lsid] = 1; else delete sel[t.dataset.lsid]; render(); }
    else if (t.dataset.lsall) { const q = (S.lsQ || '').toLowerCase(); S.ls.rows.filter((x) => !q || (x.what + ' ' + x.by + ' ' + (x.detail || '')).toLowerCase().includes(q)).forEach((x) => { if (t.checked) sel[x.id] = 1; else delete sel[x.id]; }); render(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t.dataset || !t.dataset.lsq) return;
    S.lsQ = t.value; clearTimeout(S.lsQt);
    S.lsQt = setTimeout(() => { render(); const i = document.querySelector('[data-lsq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300);
  });
  document.addEventListener('click', async (e) => {
    const t = e.target.closest && e.target.closest('[data-lsdel],[data-lsre],[data-lsmore]'); if (!t || !t.closest('.card.ls')) return;
    e.preventDefault();
    const room = lsRoom();
    if (t.dataset.lsre) { S.ls = null; S.lsSel = {}; lsLoad(room, true); render(); return; }
    if (t.dataset.lsmore) { S.lsMore = (S.lsMore || 300) + 300; render(); return; }
    const ids = Object.keys(S.lsSel || {});
    const body = t.dataset.lsdel === 'old' ? { room, days: 30 } : { room, ids };
    if (t.dataset.lsdel === 'sel' && !ids.length) return;
    t.disabled = true;
    try {
      const j = await api('lichsuDel', body);
      S.ls = { room, rows: j.rows, total: j.total, names: j.names, sync: S.ls && S.ls.sync, at: Date.now() };
      S.lsSel = {}; S.toast = j.deleted ? 'Đã xoá ' + j.deleted + ' dòng lịch sử' : 'Không có dòng nào để xoá'; toast(); render();
    } catch (err) { t.disabled = false; S.toast = (S.toastBad = 1, err.message); toast(); }
  });
  function qtView(r) {
    if (!S.qt) { qtLoad(); return '<div class="card empty">Đang tải quy trình của phòng…</div>'; }
    const dept = QT_DEPT[r.key], boss = qtCan(dept), all = S.qt.list || [];
    const mine = all.filter((w) => qtDept(w) === dept);
    const sops = (S.qt.sop.sops || []).filter((s) => sopRoom(s) === r.key), links = (S.qt.sop.links || []).filter((l) => l.url && linkRooms(l).includes(r.key));
    const sopName = (id) => { const s = (S.qt.sop.sops || []).find((x) => x.id === id) || (S.qt.sop.links || []).find((x) => x.code === id); return s ? (s.title || s.name) : ''; };
    return `${statCards([[mine.length, 'quy trình của phòng', 'brand', '📋'], [mine.reduce((a, w) => a + (w.steps || []).length, 0), 'bước việc', 'amber', '🪜'], [sops.length, 'SOP từ Operation OS', 'green', '📘'], [links.length, 'file workflow gốc', 'blue', '🔗']])}
      <div class="card"><h2>📋 Quy trình ${esc(r.name.replace('Phòng ', 'phòng '))} · ${mine.length}${boss ? '<button type="button" class="btn sm" data-qtedit="new" style="margin-left:auto">＋ Tạo quy trình</button>' : ''}</h2>
        <p class="small muted" style="margin-top:0">Bấm một quy trình để xem các bước và tạo việc theo đúng các bước đó. Khi thêm việc ở trang Việc cũng chọn được quy trình. Quy trình lưu trên web, máy chép sang Operation OS tab "Quy trình các phòng".</p>
        ${S.qt.list === null && !S.qt.fail ? '<div class="msg">Chưa có bộ quy trình trên web. Chị mở Phòng Sale › Quy trình một lần để máy nạp bộ quy trình gốc.</div>' : ''}
        ${mine.length ? `<div class="tscroll"><table class="ttable"><thead><tr><th>Quy trình</th><th>Dùng khi</th><th>Giao cho</th><th>Số bước</th><th>Gắn SOP Operation OS</th><th>Chạy</th></tr></thead><tbody>${mine.map((w) => `<tr class="click" data-qtview="${esc(w.id)}"><td><b>${esc(w.name)}</b> <span class="small muted">${esc(w.id)}</span></td><td>${esc(qtWhen(w))}</td><td>${esc(w.who || 'Người phụ trách')}</td><td>${(w.steps || []).length} bước ›</td><td>${w.sop ? `<span class="chip green">${esc(w.sop)}</span> <span class="small muted">${esc(sopName(w.sop))}</span>` : '<span class="small muted">—</span>'}</td><td>${w.off ? '<span class="chip red">⏸ Tạm dừng</span>' : '<span class="chip green">▶ Đang chạy</span>'}</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">Phòng chưa có quy trình nào.${boss ? ' Bấm “＋ Tạo quy trình”, hoặc chép một SOP của Operation OS bên dưới.' : ''}</div>`}</div>
      <div class="card" style="margin-top:14px"><h2>📘 SOP từ Operation OS · ${sops.length}<a class="more" href="${OPS_URL}" target="_blank" rel="noopener">Mở Operation OS ↗</a></h2>
        ${S.qt.err ? `<div class="msg err">${esc(S.qt.err)}</div>` : ''}
        ${sops.length ? `<div class="tscroll"><table class="ttable"><thead><tr><th>SOP</th><th>Nhóm</th><th>Dùng khi</th><th>Workflow</th></tr></thead><tbody>${sops.map((s) => `<tr class="click" data-qtsop="${esc(s.id)}"><td><b>${esc(s.title)}</b> <span class="small muted">${esc(s.id)}</span></td><td>${esc(s.group)}</td><td class="small">${esc(String(s.when).slice(0, 140))}</td><td class="small">${esc(s.wf || '')}</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">${S.qt.err ? 'Chưa đọc được.' : 'Operation OS chưa có SOP nào cho phòng này.'}</div>`}
        ${links.length ? `<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px">${links.map((l) => `<a class="chip blue" href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.when)}">🔗 ${esc(l.code)} · ${esc(l.name)}</a>`).join('')}</div>` : ''}
        <p class="small muted" style="margin:10px 0 0">Lấy từ Operation OS · Operations Playbook và Workflow & SOP${S.qt.at ? ', lúc ' + new Date(S.qt.at * 1000).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : ''}. <a href="#" data-qtre="1">Lấy lại</a></p></div>`;
  }
  const sopSteps = (s) => String(s.body || '').split(/(?<=[.;])\s+(?=[A-ZÀ-Ỹ])/u).map((x) => x.replace(/[.;]\s*$/, '').trim()).filter((x) => x.length > 2).slice(0, 30);
  const sopAsWf = (s, room) => ({ id: s.id, name: s.title, dept: QT_DEPT[room] || 'Vận hành', sop: s.id, use: s.when, steps: sopSteps(s).map((t) => ({ t, who: '', due: 0 })) });
  function qtOpen(w, room) {
    const isSop = !(S.qt.list || []).some((x) => x.id === w.id), boss = qtCan(isSop ? (QT_DEPT[room] || 'Vận hành') : qtDept(w));
    const s = (S.qt.sop.sops || []).find((x) => x.id === (isSop ? w.id : w.sop));
    const el = sheet(`<h2>${esc(w.name)}</h2>
      <div class="row" style="margin:-4px 0 10px;flex-wrap:wrap"><span class="chip brand">${esc(qtDept(w))}</span><span class="chip">${esc(qtWhen(w))}</span>${w.who ? `<span class="chip">Giao cho: ${esc(w.who)}</span>` : ''}${w.sop ? `<span class="chip green">SOP ${esc(w.sop)}</span>` : ''}${isSop ? '' : w.off ? '<span class="chip red">⏸ Đang tạm dừng: máy không tự tạo việc, không hiện khi thêm việc</span>' : '<span class="chip green">▶ Đang chạy</span>'}</div>
      <ol class="qtsteps">${(w.steps || []).map((x) => `<li><span>${esc(x.t)}</span>${x.who || x.due ? `<span class="small muted">${esc(x.who || 'Người phụ trách')}${x.due ? ' · sau ' + (+x.due) + ' ngày' : ''}</span>` : ''}</li>`).join('')}</ol>
      ${s ? `<details class="small" ${isSop ? 'open' : ''}><summary>Hướng dẫn trong Operation OS (${esc(s.id)})</summary>${kv([['Ai làm', esc(s.who)], ['Dùng khi', esc(s.when)], ['Nội dung', esc(s.body)], ['Đạt khi', esc(s.ok)], ['An toàn', esc(s.safe)], ['Trạng thái', esc(s.st)]])}${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">Mở SOP nguồn ↗</a>` : ''}</details>` : ''}
      <div class="row" style="margin-top:14px;flex-wrap:wrap">${w.off ? '' : `<button type="button" class="btn" data-qtgo="1">＋ Tạo việc theo ${isSop ? 'SOP' : 'quy trình'} này</button>`}
      ${boss ? (isSop ? '<button type="button" class="btn ghost" data-qtcopy="1">Chép thành quy trình của phòng</button>' : `<button type="button" class="btn ghost" data-qted="1">✎ Sửa</button><button type="button" class="btn ${w.off ? '' : 'ghost'}" data-qtoff="1">${w.off ? '▶ Cho chạy lại' : '⏸ Tạm dừng'}</button><button type="button" class="btn ghost" data-qtdel="1">Xoá</button>`) : ''}</div><div id="qtmsg"></div>`);
    const go = el.querySelector('[data-qtgo]'); if (go) go.onclick = () => { el.remove(); openTaskForm(null, '', w); };
    const off = el.querySelector('[data-qtoff]'); if (off) off.onclick = async () => {
      off.disabled = true;
      try { await qtSave((S.qt.list || []).map((x) => (x.id === w.id ? Object.assign({}, x, { off: !w.off }) : x))); el.remove(); S.toast = w.off ? 'Quy trình chạy lại' : 'Đã tạm dừng quy trình'; toast(); render(); }
      catch (err) { el.querySelector('#qtmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; off.disabled = false; }
    };
    const ed = el.querySelector('[data-qted]'); if (ed) ed.onclick = () => { el.remove(); qtEdit(w, room); };
    const cp = el.querySelector('[data-qtcopy]'); if (cp) cp.onclick = () => { el.remove(); qtEdit(Object.assign({}, w, { id: '' }), room); };
    const del = el.querySelector('[data-qtdel]'); if (del) del.onclick = async () => {
      if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Bấm lần nữa để xoá'; return; }
      try { await qtSave((S.qt.list || []).filter((x) => x.id !== w.id)); el.remove(); S.toast = 'Đã xoá quy trình'; toast(); render(); }
      catch (err) { el.querySelector('#qtmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    };
  }
  async function qtSave(list) {
    if (S.qt.list === null) throw new Error('Chưa có bộ quy trình trên web. Chị mở Phòng Sale › Quy trình một lần rồi làm lại.');
    const j = await api('workflows', { list }); S.qt.list = Array.isArray(j.list) ? j.list : list;
  }
  function qtEdit(w0, room) {
    const neu = !w0 || !w0.id, list = S.qt.list || [];
    const w = neu ? Object.assign({ name: '', dept: QT_DEPT[room] || 'Chung', when: '', mode: 'tasks', who: '', use: '', sop: '', steps: [{ t: '', who: '', due: 0 }] }, w0 || {}, { id: '' }) : JSON.parse(JSON.stringify(w0));
    if (!w.steps || !w.steps.length) w.steps = [{ t: '', who: '', due: 0 }];
    const sops = (S.qt.sop.sops || []).map((s) => [s.id, s.title]).concat((S.qt.sop.links || []).filter((l) => /^(WF|B|Q)/.test(l.code)).map((l) => [l.code, l.name]));
    const row = (x) => `<div class="qtrow"><input class="qt-t" maxlength="200" value="${esc(x.t)}" placeholder="Việc cần làm" aria-label="Việc"><input class="qt-who" maxlength="60" value="${esc(x.who || '')}" placeholder="Ai làm" aria-label="Ai làm"><input class="qt-d" type="number" min="0" max="365" value="${+x.due || 0}" aria-label="Sau mấy ngày" title="Sau mấy ngày"><button type="button" class="btn ghost sm" data-qtrm aria-label="Bỏ bước">✕</button></div>`;
    const el = sheet(`<form class="form" id="qtf"><h2>${neu ? 'Tạo quy trình' : 'Sửa quy trình ' + esc(w.id)}</h2>
      <label>Tên quy trình<input name="name" required maxlength="120" value="${esc(w.name)}" placeholder="Ví dụ: Đóng quầy cuối ngày"></label>
      <div class="row2"><label>Phòng<select name="dept">${Object.values(QT_DEPT).concat('Chung').filter((d) => qtCan(d) || d === qtDept(w)).map((d) => `<option ${d === qtDept(w) ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
      <label>Giao cả việc cho<input name="who" maxlength="60" value="${esc(w.who || '')}" placeholder="Để trống: người phụ trách"></label></div>
      ${w.when ? `<div class="s">Máy tự tạo việc khi ${esc(qtWhen(w))} (sửa ở Phòng Sale › Quy trình).</div>` : `<label>Dùng khi<input name="use" maxlength="200" value="${esc(w.use || '')}" placeholder="Ví dụ: Cuối mỗi ngày bán"></label>`}
      <label>Gắn SOP Operation OS<select name="sop"><option value="">Không gắn</option>${sops.map(([id, t]) => `<option value="${esc(id)}" ${id === w.sop ? 'selected' : ''}>${esc(id + ' · ' + t)}</option>`).join('')}</select></label>
      <div class="sec" style="margin:8px 0 4px">Các bước <span class="small muted">(việc · ai làm · sau mấy ngày)</span></div><div id="qtrows">${w.steps.map(row).join('')}</div>
      <button type="button" class="btn ghost sm" id="qtadd">＋ Thêm bước</button>
      <div id="qtmsg"></div><button class="btn">Lưu quy trình</button></form>`);
    const f = el.querySelector('#qtf'), rows = el.querySelector('#qtrows');
    el.querySelector('#qtadd').onclick = () => { rows.insertAdjacentHTML('beforeend', row({ t: '', who: '', due: 0 })); rows.lastElementChild.querySelector('input').focus(); };
    rows.onclick = (e) => { const b = e.target.closest('[data-qtrm]'); if (b && rows.children.length > 1) b.parentElement.remove(); };
    f.onsubmit = async (e) => {
      e.preventDefault(); const btn = f.querySelector('.btn:last-child'); btn.disabled = true;
      const steps = [...rows.children].map((d) => ({ t: d.querySelector('.qt-t').value.trim(), who: d.querySelector('.qt-who').value.trim(), due: Math.max(0, +d.querySelector('.qt-d').value || 0) })).filter((x) => x.t);
      if (!steps.length) { el.querySelector('#qtmsg').innerHTML = '<div class="msg err">Ghi ít nhất một bước</div>'; btn.disabled = false; return; }
      let id = w.id;
      if (neu) { let n = 1; list.forEach((x) => { const m = String(x.id || '').match(/^WF-(\d+)$/); if (m) n = Math.max(n, +m[1] + 1); }); id = 'WF-' + n; }
      const nw = Object.assign({}, w, { id, name: f.name.value.trim(), dept: f.dept.value, who: f.who.value.trim(), sop: f.sop.value, steps });
      if (f.use) nw.use = f.use.value.trim();
      if (!nw.mode) nw.mode = 'tasks';
      try { await qtSave(neu ? list.concat(nw) : list.map((x) => (x.id === id ? nw : x))); el.remove(); S.toast = 'Đã lưu quy trình · Operation OS nhận ở đợt gửi tới'; toast(); render(); }
      catch (err) { el.querySelector('#qtmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-qtview],[data-qtsop],[data-qtedit],[data-qtre]'); if (!t || !S.qt) return;
    const room = location.hash.slice(1).split('-')[1];
    if (t.dataset.qtre) { e.preventDefault(); S.qt = null; qtLoad(true); render(); return; }
    if (t.dataset.qtedit) return qtEdit(null, room);
    if (t.dataset.qtview) { const w = (S.qt.list || []).find((x) => x.id === t.dataset.qtview); if (w) qtOpen(w, room); return; }
    const s = (S.qt.sop.sops || []).find((x) => x.id === t.dataset.qtsop); if (s) qtOpen(sopAsWf(s, room), room);
  });

  /* ---------- Customer Sale (Phòng Sale): khách đoàn từ Sales Pipeline, khách lẻ từ Đặt vé Web ---------- */
  const AI_OWNER = 'AI chăm sóc';
  const PIPE_ST = ['Mới', 'Đã liên hệ', 'Đã xác định nhu cầu', 'Đã gửi báo giá', 'Đang thương lượng', 'Đã thắng', 'Đã mất'];
  const PIPE_TONE = { 'Mới': '', 'Đã liên hệ': 'blue', 'Đã xác định nhu cầu': 'blue', 'Đã gửi báo giá': 'amber', 'Đang thương lượng': 'amber', 'Đã thắng': 'green', 'Đã mất': 'red' };
  const isAIown = (v) => fold(v).trim() === fold(AI_OWNER);
  const pipeSeg = (p) => /cong ty|doanh nghiep|agency|lu hanh|du lich|nuoc ngoai|nguoi lon|doi tac|to chuc/.test(fold(p['Phân khúc'])) ? 'khach' : 'truong';
  const fromAI = (p) => (String(p['Ghi chú'] || '').match(/Nhận từ AI (\d{2}\/\d{2}\/\d{4})/) || [])[1] || '';
  const salePeople = () => [...new Set(deptPeople(deptInfo('Sale')).split(/\s*,\s*/).concat((S.data.pipeline || []).map((p) => p['Phụ trách'])).map((x) => String(x || '').trim()).filter((x) => x && !isAIown(x)))];
  const saleBoss = () => S.user.role === 'chi';
  const pipeMine = (p) => saleBoss() || !p['Phụ trách'] || isAIown(p['Phụ trách']) || isMine(p['Phụ trách']);
  const CLOSE_ITEMS = ['Gửi hợp đồng và phiếu cọc', 'Khách chuyển cọc, báo Tài chính xác nhận', 'Gửi chính sách, hướng dẫn, welcome pack', 'Báo Điều hành ngày đi, sĩ số, món, dị ứng', 'D-3 gọi chốt sĩ số, gửi lịch hoạt động'];

  function saleCustomers() {
    const f = S.sf || (S.sf = { seg: '', st: '', who: '', q: '' });
    const all = (S.data.pipeline || []).filter((p) => p['Khách hàng'] && pipeMine(p));
    const pass = (p) => (f.st ? p['Giai đoạn'] === f.st : p['Giai đoạn'] !== 'Đã mất')
      && (!f.who || (f.who === 'ai' ? isAIown(p['Phụ trách']) : !isAIown(p['Phụ trách'])))
      && (!f.q || has([p['Khách hàng'], p['Opportunity ID'], p['Customer ID'], p['SĐT liên hệ']].join(' '), f.q));
    const order = (p) => { const i = PIPE_ST.indexOf(p['Giai đoạn']); return i < 0 ? 99 : i; };
    const owners = salePeople().concat([AI_OWNER]);
    const row = (p) => { const fa = fromAI(p), ai = isAIown(p['Phụ trách']), late = pdate(p['Ngày hành động']) && days(pdate(p['Ngày hành động'])) < 0 && !/Đã thắng|Đã mất/.test(p['Giai đoạn']);
      return `<tr><td><a href="#" data-opp="${esc(p['Opportunity ID'])}"><b>${esc(p['Khách hàng'])}</b></a>${fa ? ` <span class="chip aich">nhận từ AI ${esc(fa.slice(0, 5))}</span>` : ''}
        <div class="small muted">${esc([p['Phân khúc'], p['Hành động tiếp']].filter(Boolean).join(' · ').slice(0, 140))}${late ? ' · <b class="late">trễ hẹn</b>' : ''}</div></td>
        <td><select data-sst="${esc(p['Opportunity ID'])}" class="ssel t-${PIPE_TONE[p['Giai đoạn']] || 'x'}" aria-label="Tình trạng">${PIPE_ST.concat(PIPE_ST.includes(p['Giai đoạn']) ? [] : [p['Giai đoạn'] || '']).map((x) => `<option ${x === p['Giai đoạn'] ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></td>
        <td>${saleBoss() ? `<select data-sown="${esc(p['Opportunity ID'])}" aria-label="Người phụ trách">${owners.concat(owners.includes(p['Phụ trách']) || !p['Phụ trách'] ? [] : [p['Phụ trách']]).map((o) => `<option value="${esc(o)}" ${o === p['Phụ trách'] ? 'selected' : ''}>${isAIown(o) ? '🤖 ' : ''}${esc(o)}</option>`).join('')}${p['Phụ trách'] ? '' : '<option selected value="">Chưa giao</option>'}</select>` : `${ai ? '🤖 ' : ''}${esc(p['Phụ trách'] || 'Chưa giao')}`}</td></tr>`; };
    const sec = (g, ic, name) => { const a = all.filter((p) => pipeSeg(p) === g && pass(p)).sort((x, y) => order(x) - order(y) || (x['Khách hàng'] > y['Khách hàng'] ? 1 : -1));
      return `<div class="card ksec sc-${g}"><h2>${ic} ${name} · ${a.length}</h2><div class="tscroll"><table class="ttable ktab"><thead><tr><th>Tên khách</th><th>Tình trạng</th><th>Phụ trách</th></tr></thead><tbody>${a.map(row).join('') || '<tr><td colspan="3" class="muted">Không có khách.</td></tr>'}</tbody></table></div></div>`; };
    const wk = can('lich_le') ? (S.data.walkins || []).filter((w) => (!f.who || f.who === 'ai') && !f.st && (!f.q || has([w['Họ tên'], w['Mã đặt chỗ'], w['SĐT']].join(' '), f.q))).sort((a, b) => String(a['Ngày đến']) < String(b['Ngày đến']) ? -1 : 1) : [];
    const leSec = can('lich_le') ? `<div class="card ksec sc-le"><h2>🏡 Khách lẻ đặt vé web · ${wk.length}</h2><div class="tscroll"><table class="ttable ktab"><thead><tr><th>Tên khách</th><th>Tình trạng</th><th>Phụ trách</th></tr></thead><tbody>${wk.map((w) => `<tr><td><a href="#" data-open="l:${esc(w['Mã đặt chỗ'])}"><b>${esc(w['Họ tên'])}</b></a><div class="small muted">${esc(w['Mã đặt chỗ'])} · ${esc(fdate(pdate(w['Ngày đến'])))} · ${esc(w['Gói'] || '')}</div></td><td>${chip(w['Thanh toán'] || w['Trạng thái'])}</td><td>🤖 AI · web</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Không có đơn.</td></tr>'}</tbody></table></div><p class="small muted" style="margin:8px 0 0">Khách lẻ đặt qua web do AI lo (gửi QR, nhắc lịch). Khách cần người hỗ trợ thì ghi vào Hỗ trợ.</p></div>` : '';
    const segs = f.seg ? [f.seg] : ['truong', 'khach', 'le'];
    const nAI = all.filter((p) => isAIown(p['Phụ trách'])).length;
    return `<div class="card kbar"><label>Loại khách<select data-sf="seg"><option value="">Tất cả</option>${[['truong', 'Đoàn trường'], ['khach', 'Đoàn khách'], ['le', 'Khách lẻ']].map(([k, l]) => `<option value="${k}" ${f.seg === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Tình trạng<select data-sf="st"><option value="">Đang theo (trừ Đã mất)</option>${PIPE_ST.map((x) => `<option ${f.st === x ? 'selected' : ''}>${x} (${all.filter((p) => p['Giai đoạn'] === x).length})</option>`).join('')}</select></label>
        <label>Ai chăm<select data-sf="who"><option value="">Tất cả</option><option value="ai" ${f.who === 'ai' ? 'selected' : ''}>🤖 AI xử lý</option><option value="sale" ${f.who === 'sale' ? 'selected' : ''}>👤 Sale chăm</option></select></label>
        <label class="grow">Tìm<input id="sfq" type="search" placeholder="Tên, mã, số điện thoại" value="${esc(f.q)}"></label>
        ${can('them_khach') ? '<button class="btn ghost" id="slead" type="button">＋ Thêm khách</button>' : ''}</div>
      <details class="card airules"><summary>🤖 Khách nào AI xử lý, khách nào Sale chăm? (${nAI} khách đoàn đang để AI)</summary><ul class="small">
        <li><b>AI tự làm:</b> trả lời hỏi giá, giờ mở cửa, đường đi; nhận đặt vé web, gửi QR; nhắc cọc, nhắc lịch; xin góp ý.</li>
        <li><b>AI chuyển cho người:</b> đoàn từ 15 người, khiếu nại, hoàn tiền, đổi lịch, xin giảm giá, khách hỏi 2 lần chưa xong.</li>
        <li><b>Khi chuyển:</b> chị đổi ô Phụ trách từ "AI chăm sóc" sang tên Sale. Máy ghi "Nhận từ AI" kèm ngày vào Ghi chú của Sales Pipeline.</li>
        <li><b>Hoa hồng:</b> khách AI lo trọn không tính cho ai. Khách Sale chăm (kể cả nhận từ AI) tính cho Sale đó.</li></ul></details>
      ${segs.map((g) => g === 'truong' ? sec('truong', '🏫', 'Đoàn trường') : g === 'khach' ? sec('khach', '👥', 'Đoàn khách') : leSec).join('')}
      <p class="small muted">Đổi tình trạng sang "Đã thắng" thì máy tự tạo 1 cụm việc "Chốt đoàn" cho người phụ trách (hợp đồng, cọc, chính sách, báo Điều hành). Bấm tên khách để xem và tạo cụm việc khác.</p>`;
  }

  async function saleSave(id, body) {
    const p = (S.data.pipeline || []).find((x) => x['Opportunity ID'] === id); if (!p) return;
    try {
      const j = await api('saleSet', Object.assign({ id }, body));
      if (body.stage) p['Giai đoạn'] = body.stage;
      if (body.owner !== undefined) { if (isAIown(p['Phụ trách']) && !isAIown(body.owner)) p['Ghi chú'] = 'Nhận từ AI ' + toDMY(new Date().toISOString().slice(0, 10)) + ' · ' + body.owner + '\n' + (p['Ghi chú'] || ''); p['Phụ trách'] = body.owner; }
      S.wroteAt = Date.now(); render();
      S.toast = j.task && j.task.code ? `Đã lưu. Đã tạo cụm việc Chốt đoàn ${j.task.code}` : 'Đã lưu ' + p['Khách hàng']; toast(); load();
    } catch (err) { alertMsg(err.message); render(); }
  }

  function openOpp(id) {
    const p = (S.data.pipeline || []).find((x) => x['Opportunity ID'] === id); if (!p) return;
    const fa = fromAI(p);
    const el = sheet(`<h2>${esc(p['Khách hàng'])}</h2>
      <div class="row" style="margin:-4px 0 10px">${chip(p['Giai đoạn'] || 'Chưa có tình trạng')}<span class="chip">${isAIown(p['Phụ trách']) ? '🤖 AI chăm sóc' : '👤 ' + esc(p['Phụ trách'] || 'Chưa giao')}</span>${fa ? `<span class="chip aich">nhận từ AI ${esc(fa)}</span>` : ''}</div>
      ${kv([['Mã', esc([p['Opportunity ID'], p['Customer ID']].filter(Boolean).join(' · '))], ['Loại khách', esc(p['Phân khúc'] || '')], ['Khu vực', esc(p['Tỉnh / thành'] || '')], ['Nhu cầu', esc(p['Nhu cầu / chương trình'] || '')],
        ['Số khách dự kiến', esc(p['Số khách dự kiến'] || '')], ['Giá trị dự kiến', p['Giá trị dự kiến'] ? money(p['Giá trị dự kiến']) : ''], ['Việc làm tiếp', esc(p['Hành động tiếp'] || '')], ['Ngày hẹn', esc(p['Ngày hành động'] || '')],
        ['Điện thoại', can('lien_he') ? phoneLinks(p['SĐT liên hệ']) : ''], ['Nguồn', esc(p['Nguồn'] || '')], ['Ghi chú', esc(p['Ghi chú'] || '').replace(/\n/g, '<br>')]])}
      <h3 style="margin-top:14px">＋ Tạo cụm việc cho khách này</h3>
      <form class="form" id="stf"><label>Tên cụm việc<input name="title" required maxlength="300" value="${esc(p['Giai đoạn'] === 'Đã thắng' ? 'Chốt đoàn ' + p['Khách hàng'] : 'Chăm khách ' + p['Khách hàng'])}"></label>
        <label>Danh sách việc (mỗi dòng một việc)<textarea name="items" rows="5">${esc((p['Giai đoạn'] === 'Đã thắng' ? CLOSE_ITEMS : ['Gọi hỏi phản hồi', 'Gửi chương trình hoặc báo giá', 'Hẹn ngày gặp hoặc ngày đi']).join('\n'))}</textarea></label>
        <label>Người làm<input name="who" maxlength="120" value="${esc(isAIown(p['Phụ trách']) ? S.user.name : p['Phụ trách'] || S.user.name)}"></label>
        <label>Hạn<input name="due" type="date"></label>
        <div class="s">Lưu thành 1 việc trong Task OS (Bộ phận Sale), danh sách tick nằm ở cột Ghi chú, có gắn mã khách.</div>
        <div id="stmsg"></div><button class="btn">Tạo cụm việc</button></form>`);
    const f = el.querySelector('#stf');
    f.onsubmit = async (e) => { e.preventDefault(); const btn = f.querySelector('.btn'); btn.disabled = true;
      try { const j = await api('saleTask', { title: f.title.value, items: f.items.value.split('\n'), who: f.who.value, due: toDMY(f.due.value), cust: p['Khách hàng'] + ' · ' + id });
        el.remove(); S.toast = 'Đã tạo cụm việc ' + ((j.result || {}).code || ''); toast(); load();
      } catch (err) { el.querySelector('#stmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; } };
  }

  /* ---------- Phòng Chiến lược (chỉ chị) ---------- */
  function strategyRoom() {
    // Phòng Chiến lược: một khung trang đầy đủ (chienluoc.php), lưu trên web, Sheets nhận theo đợt 30 phút
    return `<div class="crumb csbar"><a href="#phong">‹ Các phòng</a><a href="chienluoc.php" target="_blank" rel="noopener">Mở toàn màn hình ↗</a></div><iframe class="csframe" src="chienluoc.php" data-hash="${esc(location.hash)}" title="Phòng Chiến lược"></iframe>`;
  }
  function strategyRoomOld() {
    const r = ROOMS[0], tab = S.slTab || 'tq';
    const st = S.data.strategy || { years: [], five: [] }, ideas = S.data.ideas || [];
    const projs = D.projects().filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || ''));
    const ap = approvals();
    const pend = ideas.filter((x) => /Mới|Đang cân nhắc/.test(x['Trạng thái']));
    const projT = (p) => D.openTasks().filter((t) => t['Mã dự án'] === p['Project ID']);
    const projLate = (p) => { const e = pdate(p['Kết thúc dự kiến']); return (e && days(e) < 0) || lateOf(projT(p)).length > 0; };
    const yNow = String(today().getFullYear() + (today().getMonth() >= 10 ? 1 : 0));
    const years = st.years.filter((x) => String(x.year) === yNow);
    const hit = years.filter((x) => String(x.actual || '').trim()).length;
    const budget = projs.reduce((a, p) => a + num(p['Ngân sách']), 0);
    const stratT = D.openTasks().filter((t) => t['Mã dự án']);
    const tabs = [['tq', 'Tổng quan'], ['cl', 'Chiến lược'], ['da', 'Dự án'], ['em', 'Ý tưởng & Emergent'], ['rv', 'Review']];
    const nav = `<div class="filters"><div class="seg">${tabs.map(([k, n]) => `<button data-sl="${k}" class="${tab === k ? 'on' : ''}">${n}${k === 'em' && pend.length ? ` <b class="cnt">${pend.length}</b>` : ''}</button>`).join('')}</div></div>`;
    const card = (ic, label, val, sub, c) => `<div class="card kcard"><div class="kic">${ic}</div><div class="small muted">${esc(label)}</div><b style="color:var(--${c || 'brand'})">${val}</b><div class="small muted">${sub}</div></div>`;
    const projRow = (p) => { const a = projT(p), l = lateOf(a).length;
      return `<li><div class="body"><div class="t">${esc(p['Tên dự án chiến lược'])} <span class="small muted">${esc(p['Project ID'])}</span></div>
        <div class="s">${[p['Bộ phận đã phân công'], p['Kết thúc dự kiến'] ? 'hạn ' + p['Kết thúc dự kiến'] : '', num(p['Ngân sách']) ? 'ngân sách ' + money(p['Ngân sách']) : ''].filter(Boolean).map(esc).join(' · ')}</div>
        ${p['KPI'] ? `<div class="s">🎯 ${esc(String(p['KPI']).split('\n').filter(Boolean).join(' · '))}${p['Mức mục tiêu'] ? ' → ' + esc(String(p['Mức mục tiêu']).split('\n')[0]) : ''}${p['Kết quả thực tế'] ? ' · đạt ' + esc(p['Kết quả thực tế']) : ''}</div>` : ''}</div>
        <div class="due">${chip(projLate(p) ? 'Trễ' : p['Trạng thái kế hoạch'])}<span class="small muted">${a.length} việc mở${l ? ` · <b class="late">${l} trễ</b>` : ''}</span></div></li>`; };
    const ideaLi = (x) => `<li class="click" data-idea="${esc(x['Mã'])}"><div class="body"><div class="row"><span class="chip ${x['Loại'] === 'Emergent' ? 'blue' : x['Loại'] === 'Quyết định' ? 'brand' : x['Loại'] === 'Chiến lược mới' ? 'sun' : ''}">${esc(x['Loại'])}</span><span class="small muted">${esc(x['Ngày ghi'])}${x['Liên quan'] ? ' · ' + esc(x['Liên quan']) : ''}</span></div>
        <div class="t" style="margin-top:3px">${esc(x['Nội dung'])}</div>${x['Vì sao / cơ hội'] ? `<div class="s">${esc(x['Vì sao / cơ hội'])}</div>` : ''}${x['Bước tiếp'] ? `<div class="s">👉 ${esc(x['Bước tiếp'])}</div>` : ''}</div>${chip(x['Trạng thái'])}</li>`;
    const actions = `<div class="grid g2 sl-actions"><button class="card sc-big" data-ik="Ý tưởng">💡<span>Thêm ý tưởng</span></button><button class="card sc-big" data-ik="Chiến lược mới">＋<span>Tạo chiến lược</span></button>
      <button class="card sc-big" data-ik="Quyết định">📝<span>Ghi quyết định</span></button><button class="card sc-big" data-sl="rv">📊<span>Review chiến lược</span></button></div>`;
    // Founder review: trả lời 5 câu bằng số liệu hiện có
    const off = projs.filter(projLate), noTask = projs.filter((p) => !projT(p).length && !/hoàn thành/i.test(p['Trạng thái kế hoạch']));
    const tryIt = ideas.filter((x) => /Mới|Đang cân nhắc|Thử nghiệm/.test(x['Trạng thái']) && x['Loại'] !== 'Quyết định');
    const pause = projs.filter((p) => projLate(p) && !projT(p).length);
    const review = [
      ['Chiến lược nào đang lệch mục tiêu?', off, (p) => `${p['Project ID']} · ${p['Tên dự án chiến lược']}${lateOf(projT(p)).length ? ` (${lateOf(projT(p)).length} việc trễ)` : ' (quá hạn kết thúc)'}`],
      ['Chiến lược nào cần thêm nguồn lực?', noTask, (p) => `${p['Project ID']} · ${p['Tên dự án chiến lược']} (chưa có việc nào đang chạy)`],
      ['Cơ hội nào đáng thử nghiệm?', tryIt, (x) => `${x['Loại']} · ${x['Nội dung']}`],
      ['Dự án nào nên tạm dừng?', pause, (p) => `${p['Project ID']} · ${p['Tên dự án chiến lược']} (quá hạn, không còn việc)`],
      ['Quyết định nào cần Founder xử lý?', ap.dec, (t) => `${t['Mã']} · ${t['Công việc']}`],
    ];
    const reviewBox = (full) => `<div class="card review"><h2>Founder Strategic Review</h2>${review.map(([q, a, f]) => `<div class="rq"><div class="t">❓ ${esc(q)} <span class="chip ${a.length ? 'amber' : 'green'}">${a.length}</span></div>
        ${full || a.length ? `<ul class="rql">${a.slice(0, full ? 20 : 3).map((x) => `<li>${esc(f(x))}</li>`).join('') || '<li class="muted">Chưa có.</li>'}</ul>` : ''}</div>`).join('')}</div>`;
    let body = '';
    if (tab === 'tq') {
      body = `<div class="grid g2">${card('🎯', 'Mức độ đạt mục tiêu ' + yNow, years.length ? `${hit}/${years.length}` : '—', years.length ? 'chiến lược đã ghi kết quả thực tế' : 'chưa có chiến lược năm')}
        ${card('📈', 'Hiệu quả chiến lược', `${projs.length - off.length}/${projs.length}`, `dự án đúng tiến độ · ${lateOf(stratT).length} việc chiến lược trễ`, off.length ? 'amber' : 'green')}
        ${card('💼', 'Ngân sách chiến lược', budget ? money(budget) : '—', budget ? 'tổng ngân sách dự án đang chạy' : 'dự án chưa ghi ngân sách')}
        ${card('📋', 'Quyết định chờ xử lý', ap.dec.length + pend.length, `${ap.dec.length} việc chờ chốt · ${pend.length} ý tưởng chưa xử lý`, ap.dec.length + pend.length ? 'amber' : 'green')}</div>
        <div class="sec">Ba luồng hoạch định chiến lược</div>
        <div class="card flows"><a data-sl="cl"><span>🗺️</span><div><b>Chiến lược dài hạn</b><small>Định hướng 3–5 năm · ${(st.five || []).length} mục</small></div>›</a>
          <a data-sl="cl"><span>📅</span><div><b>Chiến lược năm ${yNow}</b><small>${years.length} chiến lược · ${projs.length} dự án đang chạy</small></div>›</a>
          <a data-sl="em"><span>💡</span><div><b>Emergent Strategy</b><small>Đánh giá cơ hội mới · ${pend.length} chờ xem</small></div>›</a></div>
        ${ap.dec.length ? `<div class="card" style="margin-top:14px"><h2>📌 Chờ chị chốt · ${ap.dec.length}</h2>${list(ap.dec, decLi)}</div>` : ''}
        <div style="margin-top:14px">${reviewBox(false)}</div>${actions}`;
    } else if (tab === 'cl') {
      const lines = (t) => String(t || '').split(/\n|→/).map((x) => x.replace(/^[-•\s]+/, '').trim()).filter(Boolean);
      const all = st.years.slice().sort((a, b) => String(b.year).localeCompare(String(a.year)));
      body = `${(st.five || []).length ? `<div class="card"><h2>🗺️ Định hướng dài hạn</h2><ul class="list">${st.five.map((x) => { const v = Object.values(x); return `<li><div class="body"><div class="t">${esc(v[0])}</div><div class="s" style="white-space:pre-line">${esc(v.slice(1).filter(Boolean).join(' · '))}</div></div></li>`; }).join('')}</ul></div>` : ''}
        ${all.map((x) => { const ps = projs.filter((p) => x.projects.includes(p['Project ID']) || p['Mã chiến lược'] === x.id);
          return `<div class="card strat" style="margin-top:14px"><div class="row"><span class="chip brand">${esc(x.id)}</span>${chip(x.status)}${x.approve ? chip(x.approve) : ''}${x.owner ? `<span class="small muted">👤 ${esc(x.owner)}</span>` : ''}</div>
          <h2 style="margin:8px 0 4px">${esc(String(x.name).split('\n')[0])}</h2>
          ${x.target ? `<div class="sec">🎯 Cần đạt</div><div style="white-space:pre-line">${esc(x.target)}</div>` : ''}
          <div class="s" style="margin-top:6px">Đã đạt: <b>${esc(x.actual || 'chưa ghi')}</b></div>
          ${x.quarters ? `<div class="sec">Mốc theo quý</div><div class="qs">${lines(x.quarters).map((q) => `<div class="q">${esc(q)}</div>`).join('')}</div>` : ''}
          <div class="sec">Dự án đang chạy (${ps.length})</div>${list(ps, projRow, 'Chưa có dự án đang chạy.')}</div>`; }).join('')}`;
    } else if (tab === 'da') {
      body = `${statCards([[projs.length, 'dự án đang chạy'], [off.length, 'lệch tiến độ', off.length ? 'red' : 'green'], [stratT.length, 'việc chiến lược đang mở'], [budget ? money(budget) : '—', 'ngân sách']])}
        <div class="card">${list(projs.slice().sort((a, b) => projLate(b) - projLate(a)), projRow, 'Chưa có dự án.')}</div>`;
    } else if (tab === 'em') {
      const grp = ['Mới', 'Đang cân nhắc', 'Thử nghiệm', 'Đưa vào chiến lược', 'Đã chốt', 'Bỏ'];
      body = `<div class="row" style="margin-bottom:12px"><button class="btn sun" data-ik="Ý tưởng">💡 Thêm ý tưởng</button><button class="btn ghost" data-ik="Emergent">🌱 Ghi cơ hội emergent</button><button class="btn ghost" data-ik="Quyết định">📝 Ghi quyết định</button></div>
        ${grp.map((g) => { const a = ideas.filter((x) => (x['Trạng thái'] || 'Mới') === g); return a.length ? `<div class="card" style="margin-bottom:14px"><h2>${esc(g)} · ${a.length}</h2>${list(a, ideaLi)}</div>` : ''; }).join('') || '<div class="card empty">Chưa có ý tưởng nào. Bấm “Thêm ý tưởng” để ghi cái đầu tiên.</div>'}
        <p class="small muted">Lưu ở Strategy OS · tab Ý tưởng & Emergent. Bấm một ý để đổi trạng thái, ghi bước tiếp.</p>`;
    } else {
      body = reviewBox(true) + actions;
    }
    return roomHead(r) + nav + body;
  }

  /* ---------- Định hướng (12/2026): tổng quan năm, trọng tâm, chiến lược, dự án, KPI, việc ---------- */
  // Nguồn: Strategy OS (Chiến lược năm, Dự án chiến lược, Định hướng web) · Task OS (Bảng việc) · Financial OS (06_DongTien, Nhập nhanh)
  const DH = { edit: '', pedit: '', sub: '', vopen: '', dp: '', day: '', cal: 'mine', mon: null };
  const DIC = {
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    door: '<path d="M5 21h14M7 21V4h10v17M14 12h.01"/>',
    box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    school: '<path d="M4 21V10l8-5 8 5v11M9 21v-5h6v5M12 9v.01M2 21h20"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M21.5 20c0-2.6-1.5-4.6-3.7-5.5"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    folder: '<path d="M3 6h6l2 2h10v11H3z"/><path d="M8 13v2M12 12v3M16 13v2"/>',
    list: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  };
  const dsvg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${DIC[k] || DIC.star}</svg>`;
  const FOCUS_IC = [[/mở cửa|mở lại/i, 'door'], [/sản phẩm|kit|thương mại/i, 'box'], [/trường/i, 'school'], [/thầy cô|giáo viên/i, 'users'], [/live|nội dung|clip|video/i, 'video']];
  const DH_STATUS = ['Dự thảo', 'Chờ chị duyệt', 'Đã duyệt', 'Đang chạy', 'Tạm dừng', 'Hoàn thành'];
  const TASK_ST = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại', 'Đã hủy'];
  const dhBoss = () => can('chienluoc');
  const canNew = () => can('dh_tao') || can('chienluoc');
  const dhYear = () => { const ys = [...new Set(((S.data.strategy || {}).years || []).map((x) => String(x.year)))].sort(); const n = String(new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0)); return ys.includes(n) ? n : ys[ys.length - 1] || n; };
  const dhCfg = (kind) => ((S.data.dh || [])).filter((r) => r['Loại'] === kind);
  const shortName = (n) => { const l = String(n || '').split('\n').map((x) => x.trim()).filter(Boolean); let s = l.join(' '); const m = s.match(/\s–\s*(.+)$/) || s.match(/·\s*(.+)$/); if (m && /^SP-\d/.test(s)) s = m[1]; s = s.replace(/^SP-\d+\s*[·–-]?\s*/, '').split(/(?<=\S)\s+Không chỉ/)[0].trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  const dLines = (t) => String(t || '').split(/\n|\s→\s/).map((x) => x.replace(/^[-•\s]+/, '').trim()).filter(Boolean);
  // Việc: chỉ việc giao + việc chờ chị duyệt (không tính việc hằng ngày, định kỳ, đã hủy)
  const dTasks = () => D.tasks().filter((t) => (t['Loại'] === 'Việc giao' || t['Loại'] === 'Chờ duyệt') && !/Đã hủy|Tạm cất/.test(t['Trạng thái']));
  const tDone = (t) => t['Loại'] !== 'Chờ duyệt' && /Hoàn thành/.test(t['Trạng thái']);
  const tWait = (t) => !tDone(t) && (t['Loại'] === 'Chờ duyệt' || /Chờ kiểm tra|Chờ duyệt/.test(t['Trạng thái']));
  const tLate = (t) => !tDone(t) && !tWait(t) && t._d && days(t._d) < 0;
  const cnt = (a) => ({ n: a.length, x: a.filter(tDone).length, l: a.filter(tLate).length, w: a.filter(tWait).length });
  const nums = (c) => `<div class="nums"><span class="num g">${c.x}/${c.n} xong</span><span class="num ${c.l ? 'r' : ''}">${c.l} trễ</span><span class="num ${c.w ? 'y' : ''}">${c.w} cần duyệt</span></div>`;
  const tasksOf = (id) => dTasks().filter((t) => t['Mã dự án'] === id);
  const dhProjects = () => (S.data.projects || []).filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || ''));
  const dhStrats = () => (((S.data.strategy || {}).years) || []).filter((x) => String(x.year) === dhYear());
  /** Trọng tâm: Mã dự án (nhiều mã cách dấu phẩy) + Lọc "chỉ: a, b" hoặc "trừ: a, b" theo bộ phận / tên việc. */
  function focusTasks(f) {
    const ids0 = String(f['Mã dự án'] || '').split(/[,;\s]+/).filter(Boolean);
    const ids = ids0.concat(dhProjects().filter((p) => ids0.includes(p['Mã chiến lược'])).map((p) => p['Project ID']));
    let a = dTasks().filter((t) => ids.includes(t['Mã dự án']));
    const m = String(f['Lọc'] || '').match(/^\s*(chỉ|trừ)\s*:\s*(.+)$/i);
    if (m) { const ws = m[2].split(',').map((w) => fold(w.trim())).filter(Boolean); const hit = (t) => ws.some((w) => fold(t['Bộ phận'] + ' ' + t['Công việc']).includes(w)); a = a.filter((t) => (/^chỉ/i.test(m[1]) ? hit(t) : !hit(t))); }
    return a;
  }
  /** ⭐ Trọng tâm: chiến lược hoặc dự án chị muốn dồn sức. Bấm sao để thêm/bỏ, ghi vào tab Định hướng web (Loại Trọng tâm). */
  const FOCUS_MAX = 8;
  /** Mã dự án (hoặc chiến lược) có thuộc trọng tâm không: dự án được đánh sao, hoặc nằm trong chiến lược được đánh sao. */
  function inFocus(code) {
    if (!code || !S.data) return false;
    const ids = new Set(dhCfg('Trọng tâm').flatMap((f) => String(f['Mã dự án'] || '').split(/[,;\s]+/).filter(Boolean)));
    if (ids.has(code)) return true;
    const p = (S.data.projects || []).find((x) => x['Project ID'] === code);
    return !!(p && ids.has(p['Mã chiến lược']));
  }
  const isFocus = (id) => dhCfg('Trọng tâm').some((f) => String(f['Mã dự án'] || '').split(/[,;\s]+/).includes(id));
  const star = (id) => dhBoss() ? `<button class="dstar ${isFocus(id) ? 'on' : ''}" data-focus="${esc(id)}" title="${isFocus(id) ? 'Bỏ khỏi trọng tâm' : 'Đánh dấu trọng tâm'}" aria-label="Trọng tâm">${isFocus(id) ? '★' : '☆'}</button>` : (isFocus(id) ? '<span class="dstar on" title="Trọng tâm">★</span>' : '');
  async function toggleFocus(id, btn) {
    const rows = dhCfg('Trọng tâm').map((r) => { const o = {}; ['Tên', 'Mục tiêu', 'Đơn vị', 'Thực tế', 'Mốc', 'Mã dự án', 'Lọc', 'Ghi chú'].forEach((k) => (o[k] = r[k] || '')); return o; });
    let out;
    if (isFocus(id)) out = rows.filter((r) => { const ids = String(r['Mã dự án'] || '').split(/[,;\s]+/).filter(Boolean); return !(ids.length === 1 && ids[0] === id); }).map((r) => ({ ...r, 'Mã dự án': String(r['Mã dự án'] || '').split(/[,;\s]+/).filter((x) => x && x !== id).join(', ') })).filter((r) => r['Mã dự án']);
    else {
      if (rows.length >= FOCUS_MAX) { alertMsg(`Đã có ${FOCUS_MAX} trọng tâm. Chị bỏ bớt một cái rồi đánh dấu cái mới nha.`); return; }
      const st = (((S.data.strategy || {}).years) || []).find((x) => x.id === id), p = dhProjects().find((x) => x['Project ID'] === id);
      out = rows.concat([{ 'Tên': st ? shortName(st.name) : p ? p['Tên dự án chiến lược'] : id, 'Mốc': p ? (p['Kết thúc dự kiến'] || '') : (st ? 'Năm ' + st.year : ''), 'Mã dự án': id, 'Lọc': '' }]);
    }
    btn.disabled = true;
    try { await api('dhSave', { kind: 'Trọng tâm', rows: out }); S.data.dh = (S.data.dh || []).filter((r) => r['Loại'] !== 'Trọng tâm').concat(out.map((o) => ({ ...o, 'Loại': 'Trọng tâm' }))); S.toast = isFocus(id) ? 'Đã thêm vào trọng tâm' : 'Đã bỏ khỏi trọng tâm'; render(); toast(); }
    catch (err) { btn.disabled = false; alertMsg(err.message); }
  }
  function pstat(p) {
    const c = cnt(tasksOf(p['Project ID']));
    if (/hoàn thành/i.test(p['Trạng thái kế hoạch'])) return ['g', 'Hoàn thành'];
    if (/tạm dừng/i.test(p['Trạng thái kế hoạch'])) return ['x', 'Tạm dừng'];
    if (/chờ/i.test(p['Duyệt']) || /dự thảo/i.test(p['Trạng thái kế hoạch'])) return ['x', 'Chờ duyệt'];
    if (c.l >= 4) return ['r', 'Trễ'];
    if (c.l || !p['Người chủ trì']) return ['y', 'Có nguy cơ'];
    if (!c.n) return ['x', 'Chưa bắt đầu'];
    return ['g', 'Đúng tiến độ'];
  }
  const dhHead = (t, sub, ic, back) => `${back !== undefined ? `<a class="dback" href="#dinhhuong${back ? '-' + back : ''}">‹ ${back ? 'Quay lại' : 'Tổng quan'}</a>` : ''}
    <div class="dhd"><div class="dlogo">${dsvg(ic)}</div><div><h2>${esc(t)}</h2><small>${esc(sub)}</small></div><span class="dq">${esc(dhYear())}</span></div>`;
  const editBtn = (k) => dhBoss() ? `<button class="dedit" data-dhedit="${esc(k)}">Sửa</button>` : '';
  const dd = (d) => d ? `${d.getDate()}/${d.getMonth() + 1}` : '—';

  function dhHome() {
    const dir = dhCfg('Định hướng')[0];
    const kpis = dhCfg('KPI'), focus = dhCfg('Trọng tâm').slice(0, FOCUS_MAX);
    const ps = dhProjects(), all = dTasks();
    const areas = [['cl', 'compass', 'Chiến lược', dhStrats().length + ' chiến lược'], ['da', 'folder', 'Dự án triển khai', ps.filter((p) => !/hoàn thành|tạm dừng/i.test(p['Trạng thái kế hoạch'])).length + ' dự án'],
      ['kpi', 'target', 'Mục tiêu & KPI', 'theo chiến lược'], ['viec', 'list', 'Việc', all.filter(tLate).length + ' việc trễ']];
    return dhHead('Định hướng', 'Vườn Của Ngoại · tổng quan năm ' + dhYear(), 'compass') + `
      <div class="ddir"><div class="k">Định hướng năm ${esc(dhYear())} ${editBtn('dir')}</div><h3>${esc(dir ? dir['Tên'] : 'Chưa ghi định hướng năm')}</h3>${dir && dir['Ghi chú'] ? `<p>${esc(dir['Ghi chú'])}</p>` : ''}</div>
      <div class="dsech"><h3>KPI chính</h3><span>${editBtn('kpi')}</span></div>
      <div class="dg2">${kpis.slice(0, 3).map((k, i) => `<div class="dkc"><div class="n">${esc(k['Tên'])}</div><div class="v ${i === 0 ? 'gr' : ''}">${esc(k['Mục tiêu'] || '—')}</div><div class="u">${esc(k['Đơn vị'])}</div>
        <div class="a">${k['Thực tế'] ? `<span class="dtag g">Thực tế: ${esc(k['Thực tế'])}</span>` : '<span class="dtag x">Thực tế: chưa cập nhật</span>'}</div></div>`).join('')}${kpiOther(kpis)}</div>
      <div class="dsech"><h3>Trọng tâm hiện tại</h3>${editBtn('focus')}</div>${dhBoss() ? '<p class="dwho" style="margin:-4px 0 8px">Bấm ☆ cạnh chiến lược hoặc dự án để đánh dấu trọng tâm.</p>' : ''}
      ${focus.length ? focus.map((f) => { const ic = (FOCUS_IC.find(([r]) => r.test(f['Tên'])) || [0, 'star'])[1]; const pj = String(f['Mã dự án'] || '').split(/[,;\s]+/)[0], isS = /-S\d+$/.test(pj);
        return `<a class="dfc" href="#dinhhuong-${isS ? 'cl' : 'da'}:${esc(pj)}"><div class="dic">${dsvg(ic)}</div><div class="t"><b>${esc(f['Tên'])}</b>${nums(cnt(focusTasks(f)))}</div>${f['Mốc'] ? `<span class="dtag">${esc(f['Mốc'])}</span>` : ''}</a>`; }).join('') : '<div class="empty">Chưa chọn trọng tâm.</div>'}
      <hr class="dhr"><h3>Các khu vực làm việc</h3>
      <div class="dg2">${areas.map((a) => `<a class="darea" href="#dinhhuong-${a[0]}">${dsvg(a[1])}<span>${esc(a[2])}</span><span class="c">${esc(a[3])}</span></a>`).join('')}</div>`;
  }

  /** Ô "Mục tiêu, KPI khác" cạnh KPI chính: dẫn vào bảng KPI theo chiến lược, dự án. */
  function kpiOther(kpis) {
    const st = dhStrats(), ps = dhProjects().filter((p) => !/hoàn thành|tạm dừng/i.test(p['Trạng thái kế hoạch']));
    const nS = st.reduce((a, s) => a + Math.max(dLines(s.kpi).length, dLines(s.target).length), 0), nP = ps.reduce((a, p) => a + Math.max(dLines(p['KPI']).length, dLines(p['Mức mục tiêu']).length), 0);
    const more = kpis.slice(3);
    return `<a class="dkc dko" href="#dinhhuong-kpi"><div class="n">Mục tiêu, KPI khác</div>
      ${more.map((k) => `<div class="ko"><span>${esc(k['Tên'])}</span><b>${esc(k['Mục tiêu'] || '—')}${k['Đơn vị'] ? ' <small>' + esc(k['Đơn vị']) + '</small>' : ''}</b></div>`).join('')}
      <div class="ko"><span>KPI theo chiến lược</span><b>${nS}</b></div><div class="ko"><span>KPI theo dự án</span><b>${nP}</b></div>
      <div class="a"><span class="dtag">Xem bảng KPI ›</span></div></a>`;
  }

  /** Nút Sửa, Xoá ngay trên dòng chiến lược / dự án (chị dặn 23/12), chỉ chị thấy. */
  const rowActs = (k, id) => S.user.role === 'chi' ? `<span class="dacts"><button type="button" class="dedit" data-${k}sua="${esc(id)}">Sửa</button><button type="button" class="dedit" data-${k}del="${esc(id)}" style="color:var(--red)">Xoá</button></span>` : '';

  function dhStratList() {
    const ps = dhProjects(), st = dhStrats();
    const waitP = ps.filter((p) => /chờ/i.test(p['Duyệt']) || /dự thảo/i.test(p['Trạng thái kế hoạch']));
    const noP = st.filter((s) => !ps.some((p) => p['Mã chiến lược'] === s.id));
    const dec = dhBoss() ? (S.data.tasks || []).filter((t) => t['Loại'] === 'Chờ duyệt' && !/Đã hủy|Hoàn thành/.test(t['Trạng thái'])).length : 0;
    const ideas = (S.data.ideas || []).filter((x) => !/Bỏ|Đã chốt|Đưa vào/.test(x['Trạng thái']));
    return dhHead('Chiến lược', st.length + ' chiến lược năm ' + dhYear() + ' · bấm để xem và sửa', 'compass', '') + (canNew() ? `<div class="dnew"><button class="btn sun" data-new="st">+ Tạo chiến lược mới</button></div>` : '') +
      (st.length ? st.map((s) => { const n = ps.filter((p) => p['Mã chiến lược'] === s.id).length;
        return `<a class="dfc" href="#dinhhuong-cl:${esc(s.id)}"><div class="dic">${dsvg('compass')}</div><div class="t"><b>${esc(shortName(s.name))}</b><span class="s">${esc(s.owner || 'Chưa có người phụ trách')} · ${n ? n + ' dự án' : 'chưa có dự án'}</span></div>${star(s.id)}${s.status ? `<span class="dtag ${/duyệt|chạy|hoàn/i.test(s.status) && !/chờ/i.test(s.status) ? 'g' : 'y'}">${esc(s.status)}</span>` : ''}${rowActs('st', s.id)}</a>`; }).join('') : '<div class="empty">Strategy OS chưa có chiến lược năm này.</div>') +
      `<div class="dsec"><h4>Chờ chị chốt</h4><ul>${[waitP.length && `${waitP.length} dự án đang chờ duyệt: ${waitP.map((p) => esc(p['Tên dự án chiến lược'])).join(', ')}`,
        noP.length && `${noP.map((s) => esc(shortName(s.name))).join(', ')} chưa có dự án nào`, dec && `${dec} việc đang chờ chị duyệt (xem ở Hôm nay)`].filter(Boolean).map((x) => `<li>${x}</li>`).join('') || '<li>Không có gì đang chờ.</li>'}</ul></div>
      ${dhBoss() ? `<div class="dsec"><h4>Ý tưởng & chiến lược phát sinh <a href="#phong-chienluoc" class="dedit">Mở</a></h4><p class="dwho">${ideas.length ? ideas.length + ' ý tưởng đang mở. Ý tưởng chỉ thành dự án khi chị duyệt.' : 'Chưa có ý tưởng nào đang mở.'}</p></div>` : ''}`;
  }

  function dhStratOne(id) {
    const s = dhStrats().find((x) => x.id === id) || (((S.data.strategy || {}).years) || []).find((x) => x.id === id);
    if (!s) return dhStratList();
    const ps = dhProjects().filter((p) => p['Mã chiến lược'] === id), e = DH.edit === 'st:' + id;
    const ul = (t) => dLines(t).length ? `<ul>${dLines(t).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="dwho">Chưa ghi.</p>';
    const sec = (label, body) => `<div class="dsec"><h4>${label}${e ? '' : editBtn('st:' + id)}</h4>${body}</div>`;
    const kp = dLines(s.target);
    const view = sec('Nội dung chi tiết', ul(s.goal)) + sec('Mốc theo quý', ul(s.quarters)) +
      sec('Người phụ trách & trạng thái', `<div class="dkv"><span>Phụ trách</span><span>${esc(s.owner || 'Chưa có')}</span><span>Trạng thái</span><span>${esc(s.status || '—')}</span><span>Mã</span><span>${esc(s.id)}</span></div>`);
    const fld = (k, l, v, area) => `<label class="dlab" for="sf-${k}">${l}</label>${area ? `<textarea id="sf-${k}">${esc(v)}</textarea>` : `<input type="text" id="sf-${k}" value="${esc(v)}">`}`;
    const form = `<div class="dsec"><h4>Sửa chiến lược</h4>
      ${fld('name', 'Tên chiến lược', s.name, true)}${fld('goal', 'Nội dung chi tiết (mỗi dòng một ý)', s.goal, true)}
      ${fld('target', 'KPI cần đạt (mỗi dòng một KPI)', s.target, true)}${fld('actual', 'Kết quả thực tế', s.actual, true)}
      ${fld('owner', 'Người phụ trách', s.owner)}
      <label class="dlab" for="sf-status">Trạng thái</label><select id="sf-status">${[...new Set([s.status, ...DH_STATUS].filter(Boolean))].map((o) => `<option ${o === s.status ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
      ${fld('quarters', 'Mốc theo quý (mỗi dòng một mốc)', s.quarters, true)}
      <div class="dbtns"><button class="btn" data-stsave="${esc(id)}">Lưu</button><button class="btn ghost" data-dhedit="">Thôi</button></div><div id="dmsg"></div>
      <p class="dwho">Lưu sẽ ghi vào Strategy OS › Chiến lược năm › dòng ${esc(id)}. Sửa trong Sheets thì trang này cũng tự cập nhật.</p></div>`;
    const own = tasksOf(id), allT = ps.flatMap((p) => tasksOf(p['Project ID'])).concat(own), c = cnt(allT);
    const kpiBox = `<div class="dsec"><h4>KPI của chiến lược${e || !dhBoss() ? '' : `<button class="dedit dadd" data-dhedit="st:${esc(id)}">+ Thêm KPI</button>`}</h4>${kp.length ? `<table class="dkt"><tbody>${kp.map((k) => `<tr><td>${esc(k)}</td></tr>`).join('')}</tbody></table>
        <p class="dwho" style="margin-top:8px">Thực tế: ${s.actual ? esc(s.actual) : '<span class="dtag x">Chưa cập nhật</span>'}</p>` : '<p class="dwho">Chưa ghi KPI.</p>'}</div>`;
    const projCards = `<div class="dsec"><h4><span>Dự án đi kèm <span class="dwho">· ${ps.length}</span></span>${canNew() ? `<button class="dedit dadd" data-new="pj:${esc(id)}">+ Tạo dự án</button>` : ''}</h4>${ps.length ? `<div class="dpcards">${ps.map((p) => { const [pc, pl] = pstat(p), x = cnt(tasksOf(p['Project ID']));
        return `<a class="dpc" href="#dinhhuong-da:${esc(p['Project ID'])}"><div class="r"><b>${esc(p['Tên dự án chiến lược'])}</b>${star(p['Project ID'])}<span class="dtag ${pc}">${pl}</span></div>
          <small>${esc(p['Người chủ trì'] || 'Chưa có chủ trì')} · ${p['Kết thúc dự kiến'] ? 'đến ' + esc(p['Kết thúc dự kiến']) : 'chưa có hạn'}</small>
          <div class="dbar"><i style="width:${x.n ? Math.round(x.x / x.n * 100) : 0}%"></i></div>${nums(x)}</a>`; }).join('')}</div>` : '<p class="dwho">Chưa có dự án nào.</p>'}</div>`;
    return dhHero({ back: '#dinhhuong-cl', backLabel: 'Chiến lược', title: shortName(s.name),
        chips: [['sun', 'Chiến lược năm ' + s.year], ['gl', s.id], ['st x', s.status || 'Chưa có trạng thái']],
        sub: `Phụ trách: <b>${esc(s.owner || 'chưa có')}</b> · ${ps.length} dự án · ${own.length} việc riêng ${star(s.id)}`,
        tiles: [[ps.length, 'dự án đi kèm'], ...dTile(c).slice(0, 3)], pct: c.n ? Math.round(c.x / c.n * 100) : 0 }) + `
      <div class="dlay"><div class="dmain">${dWaitBox(allT)}${e ? form : sec('Nội dung chi tiết', ul(s.goal)) + sec('Mốc theo quý', ul(s.quarters))}</div>
        <div class="dside">${kpiBox}${e ? '' : sec('Người phụ trách & trạng thái', `<div class="dkv"><span>Phụ trách</span><span>${esc(s.owner || 'Chưa có')}</span><span>Trạng thái</span><span>${esc(s.status || '—')}</span><span>Mã</span><span>${esc(s.id)}</span></div>`)}${dhPerms({ 'Project ID': id }, allT, 'chiến lược')}</div></div>
      ${projCards}
      ${S.user.role === 'chi' ? `<div class="dsec"><button type="button" class="dedit" data-stdel="${esc(id)}" style="color:var(--red)">🗑 Xoá chiến lược</button></div>` : ''}
      ${dBoard(own, id, 'Việc riêng của chiến lược (không thuộc dự án nào)', 'Chưa có việc nào gắn thẳng vào chiến lược này. Bấm "+ Thêm việc" để giao việc không thuộc dự án.')}`;
  }

  function dhKpi() {
    const kpis = dhCfg('KPI');
    const row = (n, v, a) => `<tr><td>${esc(n)}</td><td><b>${esc(v)}</b></td><td>${a ? `<span class="dtag g">${esc(a)}</span>` : '<span class="dtag x">Chưa cập nhật</span>'}</td></tr>`;
    const seg = `<div class="seg" style="margin:0 0 12px">${[['nam', 'KPI năm'], ['cl', 'KPI chiến lược'], ['da', 'KPI dự án']].map(([k, l]) => `<button data-ksub="${k}" class="${(DH.ksub || 'nam') === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const v = ['nam', 'cl', 'da'].includes(DH.ksub) ? DH.ksub : 'nam';
    let body;
    if (v === 'nam') body = `<div class="dsec"><h4>KPI chính năm ${esc(dhYear())}<span>${canNew() ? `<button class="dedit dadd" data-dhedit="kpi">+ Thêm KPI</button> ` : ''}${editBtn('kpi')}</span></h4><table class="dkt"><tbody>${kpis.map((k) => row(k['Tên'], k['Mục tiêu'] + (k['Đơn vị'] ? ' ' + k['Đơn vị'] : ''), k['Thực tế'])).join('') || '<tr><td>Chưa có KPI năm.</td></tr>'}</tbody></table>
      <p class="dwho" style="margin:8px 0 0">Trang Định hướng hiện 3 KPI đầu thành ô lớn, KPI thứ 4 trở đi nằm trong ô "Mục tiêu, KPI khác".</p></div>`;
    else if (v === 'cl') {
      const ps = dhProjects();
      const rows = dhStrats().map((st) => { const k = dLines(st.kpi), m = dLines(st.target), n = Math.max(k.length, m.length, 1), act = dLines(st.actual);
        const sp = ps.filter((p) => p['Mã chiến lược'] === st.id), bud = sp.reduce((a, p) => a + num(p['Ngân sách']), 0);
        const t0 = sp.map((p) => pdate(p['Bắt đầu dự kiến'])).filter(Boolean).sort((a, b) => a - b)[0], t1 = sp.map((p) => pdate(p['Kết thúc dự kiến'])).filter(Boolean).sort((a, b) => b - a)[0];
        const time = t0 || t1 ? `${t0 ? dd(t0) : '…'} – ${t1 ? dd(t1) + '/' + t1.getFullYear() : '…'}` : 'Năm ' + st.year;
        return Array.from({ length: n }, (_, i) => `<tr>${i === 0 ? `<td rowspan="${n}"><a href="#dinhhuong-cl:${esc(st.id)}"><b>${esc(shortName(st.name))}</b></a><div class="dwho">${esc(st.id)} · ${sp.length} dự án</div></td>` : ''}<td>${esc(k[i] || (i === 0 && !k.length ? '—' : ''))}</td><td><b>${esc(m[i] || '')}</b></td><td>${act[i] ? `<span class="dtag g">${esc(act[i])}</span>` : '<span class="dtag x">Chưa có</span>'}</td>${i === 0 ? `<td rowspan="${n}">${esc(time)}</td><td rowspan="${n}" style="white-space:nowrap">${bud ? money(bud) : '—'}</td>` : ''}</tr>`).join(''); }).join('');
      body = rows ? `<div class="dsec dscroll"><table class="dkt dkpi"><thead><tr><th>Chiến lược</th><th>KPI · đo bằng gì</th><th>Mức cần đạt</th><th>Thực tế</th><th>Thời gian</th><th>Ngân sách</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="dwho" style="margin:8px 0 0">Mỗi dòng một KPI. Sửa trong trang chiến lược (KPI và mức cần đạt ghi mỗi dòng một ý). Ngân sách cộng từ các dự án của chiến lược.</p></div>` : '<div class="empty">Chưa có chiến lược năm này.</div>';
    } else {
      const ps = dhProjects().filter((p) => !/hoàn thành|tạm dừng/i.test(p['Trạng thái kế hoạch']));
      const names = Object.fromEntries((((S.data.strategy || {}).years) || []).map((x) => [x.id, shortName(x.name)]));
      const rows = ps.map((p) => { const k = dLines(p['KPI']), m = dLines(p['Mức mục tiêu']), act = dLines(p['Kết quả thực tế']), out = dLines(p['Mục đích và đầu ra']);
        const kk = k.length ? k : out.slice(0, 3), n = Math.max(kk.length, m.length, 1);
        const time = `${p['Bắt đầu dự kiến'] || '…'} – ${p['Kết thúc dự kiến'] || '…'}`;
        return Array.from({ length: n }, (_, i) => `<tr>${i === 0 ? `<td rowspan="${n}"><a href="#dinhhuong-da:${esc(p['Project ID'])}"><b>${esc(p['Tên dự án chiến lược'])}</b></a><div class="dwho">${esc(p['Project ID'])} · ${esc(names[p['Mã chiến lược']] || p['Mã chiến lược'] || '')}</div></td>` : ''}<td>${esc(kk[i] || (i === 0 ? '—' : ''))}</td><td><b>${esc(m[i] || '')}</b></td><td>${act[i] ? `<span class="dtag g">${esc(act[i])}</span>` : '<span class="dtag x">Chưa có</span>'}</td>${i === 0 ? `<td rowspan="${n}">${esc(time)}</td><td rowspan="${n}" style="white-space:nowrap">${num(p['Ngân sách']) ? money(num(p['Ngân sách'])) : '—'}</td>` : ''}</tr>`).join(''); }).join('');
      body = rows ? `<div class="dsec dscroll"><table class="dkt dkpi"><thead><tr><th>Dự án</th><th>KPI · đầu ra</th><th>Mức cần đạt</th><th>Thực tế</th><th>Thời gian</th><th>Ngân sách</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="empty">Chưa có dự án đang chạy.</div>';
    }
    return dhHead('Mục tiêu & KPI', 'KPI năm → KPI từng chiến lược → KPI, kết quả đầu ra từng dự án', 'target', '') + seg + body;
  }

  function dhProjList() {
    const g = {}; dhProjects().forEach((p) => (g[p['Mã chiến lược']] = g[p['Mã chiến lược']] || []).push(p));
    const names = Object.fromEntries((((S.data.strategy || {}).years) || []).map((s) => [s.id, shortName(s.name)]));
    const order = [...dhStrats().map((s) => s.id), ...Object.keys(g).filter((k) => !dhStrats().some((s) => s.id === k))].filter((k) => g[k]);
    return dhHead('Dự án triển khai', 'Bấm một dự án để xem chi tiết', 'folder', '') + (canNew() ? `<div class="dnew"><button class="btn sun" data-new="pj">+ Tạo dự án mới</button></div>` : '') + order.map((k) => `<p class="dgrp">${esc(names[k] || (/S\d/.test(k) ? 'Chiến lược đã xoá hoặc chưa có (' + k + ')' : 'Chưa gắn chiến lược'))}</p>` +
      g[k].sort((a, b) => (/hoàn thành|tạm dừng/i.test(a['Trạng thái kế hoạch']) - /hoàn thành|tạm dừng/i.test(b['Trạng thái kế hoạch']))).map((p) => { const [c, l] = pstat(p);
        return `<a class="drow" href="#dinhhuong-da:${esc(p['Project ID'])}"><div class="t"><b>${esc(p['Tên dự án chiến lược'])}</b><small>${esc(p['Người chủ trì'] || 'Chưa có chủ trì')} · ${p['Kết thúc dự kiến'] ? 'đến ' + esc(p['Kết thúc dự kiến']) : 'chưa có hạn'}</small>${nums(cnt(tasksOf(p['Project ID'])))}</div>${star(p['Project ID'])}<span class="dtag ${c}">${l}</span>${rowActs('pj', p['Project ID'])}</a>`; }).join('')).join('');
  }

  /** Thu chi dự án: chỉ theo dõi, đọc từ Financial OS theo Mã dự án. Phòng Tài chính gắn mã. */
  function dhMoney(p) {
    if (!Array.isArray(S.data.projMoney)) return '';
    const id = p['Project ID'];
    const rows = S.data.projMoney.filter((m) => m.p === id).map((m) => ({ ...m, _d: pdate(m.d), _v: num(m.v), _in: /thu/i.test(m.k) })).sort((a, b) => (b._d || 0) - (a._d || 0));
    const bud = num(p['Ngân sách']), spent = rows.filter((m) => !m._in).reduce((a, m) => a + m._v, 0), inc = rows.filter((m) => m._in).reduce((a, m) => a + m._v, 0);
    const months = {}; rows.forEach((m) => { const k = m._d ? `Tháng ${m._d.getMonth() + 1}/${m._d.getFullYear()}` : 'Chưa có ngày'; (months[k] = months[k] || []).push(m); });
    const vnd = (n) => n.toLocaleString('vi-VN') + ' đ';
    return `<div class="dsec"><h4>Thu chi dự án</h4>
      <div class="dg3"><div><div class="dwho">Ngân sách duyệt</div><b>${bud ? vnd(bud) : 'Chưa có'}</b></div><div><div class="dwho">Đã chi</div><b style="color:${bud && spent > bud ? 'var(--red)' : 'inherit'}">${vnd(spent)}</b></div><div><div class="dwho">Đã thu</div><b>${vnd(inc)}</b></div></div>
      ${bud ? `<div class="dbar"><i style="width:${Math.min(100, spent / bud * 100)}%;background:${spent > bud ? 'var(--red)' : 'var(--green)'}"></i></div><small class="dwho">${spent > bud ? 'Vượt ngân sách ' + vnd(spent - bud) : 'Còn lại ' + vnd(bud - spent)}</small>` : ''}
      <details class="dmoney"><summary>Xem danh sách thu chi · ${rows.length} khoản</summary>
        ${rows.length ? Object.entries(months).map(([k, a]) => `<p class="dgrp">${esc(k)} · chi ${vnd(a.filter((m) => !m._in).reduce((s, m) => s + m._v, 0))}${a.some((m) => m._in) ? ' · thu ' + vnd(a.filter((m) => m._in).reduce((s, m) => s + m._v, 0)) : ''}</p>
          <table class="dkt"><tbody>${a.map((m) => `<tr><td style="width:64px">${dd(m._d)}</td><td>${esc(m.t)}<div class="dwho">${esc([m.who, m.src === 'Nhập nhanh' ? 'Nhập nhanh, chờ vào sổ' : m.s].filter(Boolean).join(' · '))}</div></td><td style="white-space:nowrap;text-align:right;color:${m._in ? 'var(--green)' : 'inherit'}">${m._in ? '+' : '−'}${vnd(m._v)}</td></tr>`).join('')}</tbody></table>`).join('')
          : '<p class="dwho">Financial OS chưa có khoản thu chi nào gắn mã dự án này.</p>'}
        <p class="dwho">Chỉ để theo dõi. Phòng Tài chính ghi Mã dự án ${esc(id)} cho từng khoản trong Financial OS (06_DongTien, Nhập nhanh) thì khoản đó tự hiện ở đây.</p>
      </details></div>`;
  }

  /** Ai làm gì trong dự án: đọc/ghi bảng PHÂN QUYỀN trong Dashboard của Strategy OS (một dòng = một người trong một dự án). */
  const PERM_ST = ['Đã giao', 'Dự thảo', 'Trình duyệt', 'Tạm dừng', 'Đã đóng'];
  const nameOfNs = (ns) => ((S.data.people || []).find((p) => p.ns === ns) || {}).name || ns;
  function dhPerms(p, ts, what = 'dự án') {
    if (!Array.isArray(S.data.projPerms)) return '';
    const id = p['Project ID'], boss = dhBoss();
    const rows = S.data.projPerms.filter((r) => r.code === id && r.status !== 'Đã đóng');
    const mineOf = (name) => ts.filter((t) => whoList(t['Người làm']).some((w) => pkey(w) === pkey(name)));
    const seen = new Set(rows.map((r) => pkey(r.name || nameOfNs(r.ns))));
    const others = [...new Set(ts.flatMap((t) => whoList(t['Người làm'])))].filter((w) => !/đang chờ|^vườn$/i.test(w) && !seen.has(pkey(w)));
    const card = (r) => { const nm = r.name || nameOfNs(r.ns), c = cnt(mineOf(nm));
      return `<div class="dperm"><div class="dph"><b>${esc(nm)}</b><span class="dtag ${/Đang giao/.test(r.state) ? 'g' : /Đến hạn|Chưa đủ/.test(r.state) ? 'y' : 'x'}">${esc(r.state || r.status)}</span>${boss ? `<button class="dedit" data-perm="${r.row}">Sửa</button>` : ''}</div>
        ${r.area ? `<div class="dwho" style="margin:4px 0 2px">🎯 Nhiệm vụ trọng yếu, kết quả cần đạt</div><div class="dpre">${esc(r.area)}</div>` : ''}
        ${nums(c)}
        <div class="dpg"><div><div class="dwho">✅ Được tự làm</div><div class="dpre">${esc(r.allow || 'Chưa ghi')}</div></div><div><div class="dwho">✋ Phải hỏi chị khi</div><div class="dpre">${esc(r.ask || 'Chưa ghi')}</div></div></div>
        ${r.review ? `<div class="dwho">Rà lại quyền: ${esc(r.review)}</div>` : ''}</div>`; };
    return `<div class="dsec"><h4>Ai làm gì trong ${what}${boss ? `<button class="dedit" data-perm="0">+ Thêm người</button>` : ''}</h4>
      ${rows.length ? rows.map(card).join('') : `<p class="dwho">Chưa phân quyền ai trong ${what} này.</p>`}
      ${others.length ? `<p class="dwho" style="margin-top:10px">Có việc trong ${what} nhưng chưa phân quyền: ${others.map((w) => `<b>${esc(w)}</b> (${cnt(mineOf(w)).n} việc)`).join(', ')}</p>` : ''}
      <p class="dwho">Lưu chung với bảng Phân quyền trong Dashboard của Strategy OS, sửa bên nào cũng cập nhật bên kia.</p></div>`;
  }
  /** Tạo chiến lược / dự án mới: chèn dòng mới vào Strategy OS (Dự thảo, chờ chị duyệt). */
  function openStratNew() {
    const ppl = (S.data.people || []).map((p) => p.name);
    const el = sheet(`<form class="form" id="snf"><h2>Tạo chiến lược mới</h2><div class="s">Ghi vào Strategy OS › Chiến lược năm. Mã tự cấp, trạng thái Dự thảo, chờ chị duyệt.</div>
      <label>Năm<input name="year" value="${esc(dhYear())}" inputmode="numeric" required></label>
      <label>Tên chiến lược<input name="name" required maxlength="300" placeholder="Ví dụ: Mở rộng khách gia đình cuối tuần"></label>
      <label>Nội dung và mục tiêu (mỗi dòng một ý)<textarea name="goal"></textarea></label>
      <label>KPI cần đạt (mỗi dòng một KPI)<textarea name="target" placeholder="Ví dụ: 300 khách gia đình mỗi tháng"></textarea></label>
      <label>Mốc theo quý (mỗi dòng một mốc)<textarea name="quarters"></textarea></label>
      <label>Người phụ trách<input name="owner" list="snp"><datalist id="snp">${ppl.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <div id="dmsg2"></div><button class="btn">Tạo chiến lược</button></form>`);
    dNewSubmit(el, '#snf', 'stratAdd', (f, r) => { ((S.data.strategy = S.data.strategy || {}).years = S.data.strategy.years || []).push({ year: f.year, id: r.code, name: f.name, goal: f.goal, target: f.target, quarters: f.quarters, owner: f.owner, status: 'Dự thảo', _row: r.row }); return '#dinhhuong-cl:' + r.code; });
  }
  function openProjNew(sid) {
    const st = (((S.data.strategy || {}).years) || []).filter((x) => String(x.year) === dhYear() || x.id === sid);
    const ppl = (S.data.people || []).map((p) => p.name);
    const el = sheet(`<form class="form" id="pnf"><h2>Tạo dự án mới</h2><div class="s">Ghi vào Strategy OS › Dự án chiến lược. Mã tự cấp, trạng thái Dự thảo, chờ chị duyệt.</div>
      <label>Thuộc chiến lược<select name="strategy" required>${sid ? '' : '<option value="">Chọn chiến lược</option>'}${st.map((x) => `<option value="${esc(x.id)}" ${x.id === sid ? 'selected' : ''}>${esc(x.id + ' · ' + shortName(x.name))}</option>`).join('')}</select></label>
      <label>Năm<input name="year" value="${esc(dhYear())}" inputmode="numeric" required></label>
      <label>Tên dự án<input name="name" required maxlength="300"></label>
      <label>Kết quả đầu ra cần đạt (mỗi dòng một ý)<textarea name="out"></textarea></label>
      <div class="tt"><label>Bắt đầu<input name="start" type="date"></label><label>Kết thúc<input name="end" type="date"></label></div>
      <label>Ngân sách (VND)<input name="budget" inputmode="numeric" placeholder="Để trống nếu chưa có"></label>
      <label>Người chủ trì<input name="owner" list="pnp"><datalist id="pnp">${ppl.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <div id="dmsg2"></div><button class="btn">Tạo dự án</button></form>`);
    dNewSubmit(el, '#pnf', 'projAdd', (f, r) => { (S.data.projects = S.data.projects || []).push({ 'Năm kế hoạch': f.year, 'Project ID': r.code, 'Mã chiến lược': f.strategy, 'Tên dự án chiến lược': f.name, 'Mục đích và đầu ra': f.out,
      'Bắt đầu dự kiến': f.start, 'Kết thúc dự kiến': f.end, 'Ngân sách': f.budget, 'Người chủ trì': f.owner, 'Trạng thái kế hoạch': 'Dự thảo', 'Duyệt': 'Chờ duyệt', _row: r.row }); return '#dinhhuong-da:' + r.code; });
  }
  function dNewSubmit(el, sel, action, after) {
    const form = el.querySelector(sel);
    form.onsubmit = async (e) => {
      e.preventDefault(); const btn = form.querySelector('.btn'); btn.disabled = true; btn.textContent = 'Đang tạo…';
      const f = Object.fromEntries(new FormData(form));
      ['start', 'end'].forEach((k) => { if (f[k]) f[k] = toDMY(f[k]); });
      try {
        const res = await api(action, f); const r = res.result || {};
        el.remove(); const h = after(f, r); S.toast = 'Đã tạo ' + r.code + ' trong Strategy OS'; location.hash = h; render(); toast(); load();
      } catch (err) { el.querySelector('#dmsg2').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Thử lại'; }
    };
  }

  function openPerm(id, row) {
    const r = row ? (S.data.projPerms || []).find((x) => x.row === row) : null;
    const d = new Date(); d.setDate(d.getDate() + 30);
    const def = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const ppl = S.data.people || [];
    const el = sheet(`<form class="form" id="pmf"><h2>${r ? 'Sửa nhiệm vụ, quyền' : 'Thêm người'}</h2><div class="s">${esc(id)}</div>
      <label>Người<select name="ns" required>${r ? '' : '<option value="">Chọn người</option>'}${ppl.map((p) => `<option value="${esc(p.ns)}" ${r && r.ns === p.ns ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>Nhiệm vụ trọng yếu, kết quả cần đạt<textarea name="area" maxlength="300" placeholder="Ví dụ: Chủ trì gọi trường · đạt 20 trường hẹn gặp trước 31/01">${esc(r ? r.area : '')}</textarea></label>
      <label>Được tự làm (mỗi dòng một ý)<textarea name="allow" placeholder="Giao việc, đổi hạn trong tuần, chi tới 2 triệu">${esc(r ? r.allow : '')}</textarea></label>
      <label>Phải hỏi chị khi (mỗi dòng một ý)<textarea name="ask" placeholder="Đổi giá, giảm giá, ký đối tác, chi trên 2 triệu">${esc(r ? r.ask : '')}</textarea></label>
      <label>Ngày rà lại quyền<input name="review" value="${esc(r && r.review ? r.review : def)}" placeholder="31/01/2027"></label>
      <label>Trạng thái<select name="status">${PERM_ST.map((x) => `<option ${(r ? r.status : 'Đã giao') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <p class="small muted" style="margin:0">Muốn bỏ người này khỏi dự án thì chọn "Đã đóng". Dòng vẫn giữ trong Dashboard để tra lại.</p>
      <div id="dmsg"></div><button class="btn">Lưu</button></form>`);
    el.querySelector('#pmf').onsubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const btn = el.querySelector('#pmf .btn');
      dhSaveBtn(btn, async () => {
        const res = await api('permSave', { row: r ? r.row : 0, code: id, ...f });
        const nr = { row: r ? r.row : (res.result && res.result.row) || -Date.now(), code: id, ...f, name: nameOfNs(f.ns), state: f.status === 'Đã giao' ? 'Đang giao' : f.status };
        S.data.projPerms = (S.data.projPerms || []).filter((x) => x.row !== nr.row).concat([nr]);
        el.remove(); S.toast = 'Đã lưu vào Strategy OS'; render(); toast(); load();
      }).catch(() => {}); };
  }

  /* Bố cục trang chi tiết (mẫu A, 12/2026): khung đầu màu nâu + 4 ô số, cột chính + cột phụ, bảng việc chia cột. */
  function dhHero(o) {
    return `<a class="dback" href="${o.back}">‹ ${esc(o.backLabel)}</a>
      <div class="dhero"><div class="dhero-l"><div class="dchips">${o.chips.filter(Boolean).map(([c, t]) => `<span class="${c}">${esc(t)}</span>`).join('')}</div>
        <h2>${esc(o.title)}</h2><div class="dhsub">${o.sub}</div></div>
        <div class="dtiles">${o.tiles.map(([n, l, c]) => `<div class="dtile ${c || ''}"><b>${n}</b><span>${esc(l)}</span></div>`).join('')}</div>
        <div class="dhbar"><i style="width:${o.pct || 0}%"></i></div></div>`;
  }
  const dTile = (c) => [[`${c.x}/${c.n}`, 'việc đã xong'], [c.l, 'việc trễ', c.l ? 'w' : ''], [c.w, 'cần chị duyệt', c.w ? 's' : ''], [c.n - c.x - c.l - c.w > 0 ? c.n - c.x - c.l - c.w : 0, 'việc sắp tới']];
  function dWaitBox(ts) {
    const w = ts.filter(tWait); if (!w.length) return '';
    return `<div class="dwait"><div class="k">Chờ chị duyệt · ${w.length}</div>${w.map((t) => `<div class="dwr"><div class="t click" data-task="${esc(t['Mã'])}"><b>${esc(t['Công việc'])}</b><small>${esc(t['Người làm'] || 'Chưa có người')} · ${esc(t['Bộ phận'])}${t._d ? ' · hạn ' + dd(t._d) : ''}</small></div>
      ${dhBoss() ? `<button class="btn" data-dec2="${esc(t['Mã'])}">Duyệt</button>` : '<span class="dtag y">Chờ duyệt</span>'}</div>`).join('')}</div>`;
  }
  function dDeptBars(ts) {
    const bd = {}; ts.forEach((t) => { const b = bd[t['Bộ phận'] || 'Khác'] = bd[t['Bộ phận'] || 'Khác'] || { n: 0, x: 0, l: 0 }; b.n++; if (tDone(t)) b.x++; if (tLate(t)) b.l++; });
    const e = Object.entries(bd).sort((a, b) => b[1].n - a[1].n); if (!e.length) return '';
    return `<div class="dsec"><h4>Tiến độ từng phòng</h4><div class="ddept">${e.map(([d, b]) => `<div><div class="r"><b>${esc(d)}</b><span>${b.x}/${b.n}${b.l ? ` · <em>${b.l} trễ</em>` : ''}</span></div><div class="dbar"><i style="width:${Math.round(b.x / b.n * 100)}%"></i></div></div>`).join('')}</div></div>`;
  }
  /** Việc chia 4 cột: Cần duyệt, Trễ, Sắp tới, Đã xong. code = mã dự án hoặc mã chiến lược để nút Thêm việc điền sẵn. */
  function dBoard(ts, code, title, empty) {
    const canT = (t) => t['Loại'] === 'Việc giao' && !t._old && (can('viec_sua_khac') || inMyDept(t));
    const order = (a) => a.slice().sort((x, y) => (x._d || 9e15) - (y._d || 9e15));
    const card = (t) => `<div class="dkc2 ${tDone(t) ? 'done' : ''}"><div class="t click" data-task="${esc(t['Mã'])}"><b>${esc(t['Công việc'])}</b><small class="${tLate(t) ? 'late' : ''}">${t._d ? dd(t._d) + ' · ' : ''}${esc(t['Người làm'] || 'Chưa có người')}</small></div>
      ${t['Loại'] === 'Chờ duyệt' ? (dhBoss() ? `<button class="btn" data-dec2="${esc(t['Mã'])}">Duyệt</button>` : '')
        : canT(t) ? `<select class="dss" data-ts="${esc(t['Mã'])}" aria-label="Tình trạng việc">${[...new Set([t['Trạng thái'] || 'Chưa làm', ...TASK_ST])].map((x) => `<option ${x === (t['Trạng thái'] || 'Chưa làm') ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}</div>`;
    const cols = [['wait', 'Cần duyệt', ts.filter(tWait)], ['late', 'Trễ', ts.filter(tLate)], ['next', 'Sắp tới', ts.filter((t) => !tDone(t) && !tWait(t) && !tLate(t))], ['done', 'Đã xong', ts.filter(tDone)]];
    const more = DH.kmore || {};
    const add = can('giao_viec') ? `<button class="dedit dadd" data-addtask="${esc(code)}">+ Thêm việc</button>` : '';
    return `<div class="dsec dboard"><h4><span>${esc(title)} <span class="dwho">· ${ts.length} việc</span></span>${add}</h4>
      ${ts.length ? `<div class="dcols">${cols.map(([k, l, a]) => { const o = k === 'done' ? order(a).reverse() : order(a), lim = more[k] ? 999 : 6;
        return `<div class="dcol ${k}"><div class="h"><span>${l}</span><b>${a.length}</b></div>${o.slice(0, lim).map(card).join('') || '<p class="dwho" style="margin:4px 2px">Không có.</p>'}
          ${o.length > lim ? `<button class="dmore" data-kmore="${k}">+ ${o.length - lim} việc nữa</button>` : ''}</div>`; }).join('')}</div>
        <p class="dwho" style="margin:10px 0 0">Đổi tình trạng lưu ngay trên web, tự gửi về Task OS. Bấm tên việc để xem, báo cáo, đính kèm.</p>` : `<p class="dwho" style="margin:0">${esc(empty)}</p>`}</div>`;
  }

  function dhProjOne(id) {
    const p = dhProjects().find((x) => x['Project ID'] === id);
    if (!p) return dhProjList();
    const ts = tasksOf(id), c = cnt(ts), [sc, sl] = pstat(p), e = DH.pedit, boss = dhBoss();
    const st = (((S.data.strategy || {}).years) || []).find((s) => s.id === p['Mã chiến lược']);
    const bd = {}; ts.forEach((t) => { const b = bd[t['Bộ phận']] = bd[t['Bộ phận']] || { n: 0, x: 0, l: 0, w: 0 }; b.n++; if (tDone(t)) b.x++; if (tLate(t)) b.l++; if (tWait(t)) b.w++; });
    // 19/12 chị dặn: chỉ chị (founder) sửa và xoá dự án
    const pboss = S.user.role === 'chi';
    const btn = (k) => pboss && e !== k ? `<button class="dedit" data-pedit="${k}">Sửa</button>` : '';
    const canT = (t) => t['Loại'] === 'Việc giao' && !t._old && (can('viec_sua_khac') || inMyDept(t));
    const trow = (t) => `<div class="drow"><span class="dd ${tLate(t) ? 'w' : ''}">${dd(t._d)}</span><div class="t click" data-task="${esc(t['Mã'])}"><b>${esc(t['Công việc'])}</b><small>${esc(t['Người làm'] || 'Chưa có người')} · ${esc(t['Bộ phận'])}</small></div>
      ${t['Loại'] === 'Chờ duyệt' ? (boss ? `<button class="dedit" data-dec2="${esc(t['Mã'])}">Duyệt</button>` : '<span class="dtag y">Chờ duyệt</span>')
        : canT(t) ? `<select class="dss" data-ts="${esc(t['Mã'])}" aria-label="Tình trạng việc">${[...new Set([t['Trạng thái'] || 'Chưa làm', ...TASK_ST])].map((s) => `<option ${s === (t['Trạng thái'] || 'Chưa làm') ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>` : `<span class="dtag ${tDone(t) ? 'g' : tLate(t) ? 'r' : 'x'}">${esc(t['Trạng thái'] || 'Chưa làm')}</span>`}</div>`;
    const order = (a) => a.slice().sort((x, y) => (x._d || 9e15) - (y._d || 9e15));
    const grp = (l, a) => a.length ? `<p class="dgrp">${l} · ${a.length}</p>` + order(a).map(trow).join('') : '';
    const info = e === 'info' ? `<div class="dkv">${[['name', 'Tên dự án', p['Tên dự án chiến lược']], ['owner', 'Chủ trì', p['Người chủ trì']], ['start', 'Bắt đầu', p['Bắt đầu dự kiến']], ['end', 'Kết thúc', p['Kết thúc dự kiến']], ['budget', 'Ngân sách (VND)', p['Ngân sách']], ['approve', 'Duyệt', p['Duyệt']]].map(([k, l, v]) => `<span>${l}</span><input type="text" id="pf-${k}" value="${esc(v)}">`).join('')}
        <span>Trạng thái</span><select id="pf-status">${[...new Set([p['Trạng thái kế hoạch'], ...DH_STATUS].filter(Boolean))].map((o) => `<option ${o === p['Trạng thái kế hoạch'] ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>
        <div class="dbtns"><button class="btn" data-psave="info">Lưu</button><button class="btn ghost" data-pedit="">Thôi</button></div><div id="dmsg"></div>`
      : `<div class="dkv"><span>Chủ trì</span><span>${p['Người chủ trì'] ? esc(p['Người chủ trì']) : '<span style="color:var(--red)">Chưa có</span>'}</span><span>Thời gian</span><span>${esc(p['Bắt đầu dự kiến'] || 'Chưa có')} → ${esc(p['Kết thúc dự kiến'] || 'chưa có')}</span>
        <span>Ngân sách</span><span>${p['Ngân sách'] ? money(p['Ngân sách']) : 'Chưa cập nhật'}</span><span>Trạng thái</span><span>${esc(p['Trạng thái kế hoạch'] || '—')}</span><span>Duyệt</span><span>${esc(p['Duyệt'] || '—')}</span>
        <span>Chiến lược</span><span>${st ? `<a href="#dinhhuong-cl:${esc(st.id)}">${esc(shortName(st.name))}</a>` : esc(p['Mã chiến lược'] || '—')}</span><span>Mã</span><span>${esc(id)}</span></div>`;
    const out = e === 'out' ? `<textarea id="pf-out" style="min-height:200px">${esc(p['Mục đích và đầu ra'])}</textarea><label class="dlab" for="pf-actual">Kết quả thực tế</label><textarea id="pf-actual">${esc(p['Kết quả thực tế'])}</textarea>
        <div class="dbtns"><button class="btn" data-psave="out">Lưu</button><button class="btn ghost" data-pedit="">Thôi</button></div><div id="dmsg"></div>`
      : `<div class="dpre" ${pboss ? 'data-pedit="out" title="Bấm để sửa" style="cursor:pointer"' : ''}>${esc(p['Mục đích và đầu ra'] || 'Chưa ghi kết quả đầu ra.')}</div>
        <p class="dwho" style="margin:8px 0 0">Thực tế: ${p['Kết quả thực tế'] ? esc(p['Kết quả thực tế']) : '<span class="dtag x">Chưa cập nhật</span>'}</p>`;
    const left = p['Kết thúc dự kiến'] ? days(pdate(p['Kết thúc dự kiến'])) : null;
    return dhHero({ back: '#dinhhuong-da', backLabel: 'Dự án', title: p['Tên dự án chiến lược'],
        chips: [st ? ['sun', shortName(st.name)] : null, ['gl', id + (p['Duyệt'] ? ' · ' + p['Duyệt'] : '')], ['st ' + sc, sl]],
        sub: `${esc(p['Bắt đầu dự kiến'] || 'chưa có')} → ${esc(p['Kết thúc dự kiến'] || 'chưa có')}${left !== null && left >= 0 ? ` · còn ${left} ngày` : ''} · Chủ trì: <b>${esc(p['Người chủ trì'] || 'chưa chọn')}</b> ${star(id)}`,
        tiles: dTile(c), pct: c.n ? Math.round(c.x / c.n * 100) : 0 }) + `
      <div class="dlay"><div class="dmain">
        ${dWaitBox(ts)}
        <div class="dsec"><h4>Kết quả đầu ra cần đạt ${btn('out')}</h4>${out}</div>
        ${dDeptBars(ts)}
        ${dhMoney(p)}
      </div><div class="dside">
        <div class="dsec"><h4>Thông tin ${btn('info')}${pboss && !e ? ` <button class="dedit" data-pjdel="${esc(id)}" style="color:var(--red)">🗑 Xoá dự án</button>` : ''}</h4>${info}</div>
        ${dhPerms(p, ts)}
      </div></div>
      ${dBoard(ts, id, 'Việc của dự án', 'Chưa giao việc nào gắn mã dự án này trong Task OS.')}`;
  }

  function dhAgenda(a) {
    const t0 = today();
    const b = [['Trễ', (t) => tLate(t)], ['Hôm nay', (t) => t._d && days(t._d) === 0], ['Ngày mai', (t) => t._d && days(t._d) === 1], ['Sắp tới', (t) => t._d && days(t._d) > 1], ['Chưa có hạn', (t) => !t._d]];
    const pn = Object.fromEntries(dhProjects().map((p) => [p['Project ID'], p['Tên dự án chiến lược']]));
    const open = a.filter((t) => !tDone(t));
    const used = new Set();
    const out = b.map(([l, f]) => { const x = open.filter((t) => !used.has(t) && f(t)).sort((p, q) => (p._d || 9e15) - (q._d || 9e15)); x.forEach((t) => used.add(t));
      return x.length ? `<p class="dgrp">${l} · ${x.length}</p>` + x.map((t) => `<div class="drow click" data-task="${esc(t['Mã'])}"><span class="dd ${tLate(t) ? 'w' : ''}">${dd(t._d)}</span><div class="t"><b>${esc(t['Công việc'])}</b><small>${esc(t['Người làm'] || 'Chưa có người')} · ${esc(pn[t['Mã dự án']] || t['Bộ phận'])}</small></div>${tWait(t) ? '<span class="dtag y">Cần duyệt</span>' : ''}</div>`).join('') : ''; }).join('');
    return out || '<div class="empty">Không có việc đang mở. 👏</div>';
  }
  function dhCal(a) {
    const t0 = today(); const m = DH.mon || new Date(t0.getFullYear(), t0.getMonth(), 1);
    const y = m.getFullYear(), mo = m.getMonth(), n = new Date(y, mo + 1, 0).getDate(), off = (new Date(y, mo, 1).getDay() + 6) % 7;
    const sel = DH.day || key(t0);
    const cells = []; for (let d = 1; d <= n; d++) { const dt = new Date(y, mo, d), k = key(dt); const x = a.filter((t) => key(t._d) === k); const l = x.filter(tLate).length, o = x.filter((t) => !tDone(t)).length;
      cells.push(`<button class="${k === key(t0) ? 'td' : ''} ${k === sel ? 'sel' : ''}" data-day="${k}"><span>${d}</span>${l ? `<i class="num r">${l}<span class="lg"> trễ</span></i>` : ''}${o - l ? `<i class="num">${o - l}<span class="lg"> việc</span></i>` : ''}${x.length && !o ? '<i class="num g">xong</i>' : ''}</button>`); }
    const list = a.filter((t) => key(t._d) === sel);
    const [sy, sm, sd] = sel.split('-');
    return `<div class="dcalnav"><button class="btn ghost" data-mon="-1">‹</button><b>Tháng ${mo + 1}/${y}</b><button class="btn ghost" data-mon="1">›</button></div>
      <div class="dcal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((h) => `<div class="h">${h}</div>`).join('')}${'<div class="e"></div>'.repeat(off)}${cells.join('')}</div>
      <p class="dgrp">Ngày ${+sd}/${+sm}</p>${list.map((t) => `<div class="drow click" data-task="${esc(t['Mã'])}"><div class="t"><b>${esc(t['Công việc'])}</b><small>${esc(t['Người làm'] || 'Chưa có người')} · ${esc(t['Bộ phận'])}</small></div><span class="dtag ${tDone(t) ? 'g' : tLate(t) ? 'r' : tWait(t) ? 'y' : 'x'}">${tDone(t) ? 'Xong' : tLate(t) ? 'Trễ' : tWait(t) ? 'Cần duyệt' : 'Chưa xong'}</span></div>`).join('') || '<p class="dwho">Không có việc.</p>'}`;
  }
  /* Việc (chị quản): tổng quan theo chiến lược → dự án, theo phòng ban, theo nhân sự; sửa nhanh người làm, hạn, trạng thái ngay trên dòng */
  const vcPeople = () => [...new Set(deptTable().flatMap((d) => deptPeople(d).split(/\s*,\s*/)).filter(Boolean))];
  const vcHead = '<thead><tr><th>Việc</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th><th></th></tr></thead>';
  function vcRows(a, ctx) {
    const pn = Object.fromEntries(dhProjects().map((p) => [p['Project ID'], p['Tên dự án chiến lược']]));
    const ed = can('giao_viec');
    const open = a.filter((t) => !tDone(t)).sort((p, q) => (tLate(q) - tLate(p)) || ((p._d || 9e15) - (q._d || 9e15)));
    if (!open.length) return '<p class="dwho">Không có việc đang mở. 👏</p>';
    return `<div class="dscroll"><table class="dkt vct">${vcHead}<tbody>${open.map((t) => `<tr data-vrow="${esc(t['Mã'])}" class="${tLate(t) ? 'late' : ''}"><td><a href="#" data-task="${esc(t['Mã'])}"><b>${esc(t['Công việc'])}</b></a><div class="dwho">${esc(t['Mã'])} · ${esc(ctx === 'pj' ? t['Bộ phận'] : (pn[t['Mã dự án']] || t['Bộ phận'] || ''))}${tWait(t) ? ' · <span class="dtag y">Cần duyệt</span>' : ''}</div></td>
      ${ed ? `<td><input name="who" list="vcppl" value="${esc(t['Người làm'] || '')}" placeholder="Chưa có người"></td><td><input name="due" type="date" value="${esc(toISO(t['Hạn']))}"></td>
      <td><select name="st">${TASK_ST.map((x) => `<option ${x === t['Trạng thái'] ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td><button class="btn sm" data-vsave="${esc(t['Mã'])}" disabled>Lưu</button></td>`
      : `<td>${esc(t['Người làm'] || '—')}</td><td class="${tLate(t) ? 'red' : ''}">${dd(t._d)}</td><td>${esc(t['Trạng thái'])}</td><td></td>`}</tr>`).join('')}</tbody></table></div>`;
  }
  const vcSum = (a) => { const c = cnt(a); return `<td>${c.n - c.x}</td><td style="color:${c.l ? 'var(--red)' : 'inherit'}">${c.l || '—'}</td><td>${c.w || '—'}</td><td>${c.x}/${c.n}</td>`; };
  const vcTh = (l) => `<thead><tr><th>${l}</th><th>Đang mở</th><th>Trễ</th><th>Cần duyệt</th><th>Xong</th></tr></thead>`;
  function vcGroup(key, label, a, ctx, sub) {
    const on = DH.vopen === key;
    return `<tr class="vg ${on ? 'on' : ''}" data-vopen="${esc(key)}"><td><b>${on ? '▾' : '▸'} ${label}</b>${sub ? `<div class="dwho">${sub}</div>` : ''}</td>${vcSum(a)}</tr>${on ? `<tr class="vgx"><td colspan="5">${vcRows(a, ctx)}</td></tr>` : ''}`;
  }
  function dhViec() {
    const all = dTasks(), mine = all.filter((t) => isMine(t['Người làm']));
    const boss = dhBoss();
    const TABS = (boss ? [['tq', 'Theo chiến lược, dự án'], ['phong', 'Theo phòng ban'], ['ns', 'Theo nhân sự']] : []).concat([['toi', 'Việc của tôi'], ['lich', 'Lịch']]);
    if (!TABS.some(([k]) => k === DH.sub)) DH.sub = TABS[0][0];
    const tabs = `<div class="dtabs">${TABS.map(([k, l]) => `<button class="${DH.sub === k ? 'on' : ''}" data-sub="${k}">${l}</button>`).join('')}</div>`;
    const c = cnt(all);
    const top = `<div class="dg4 vcnum"><div><b>${c.n - c.x}</b><span>việc đang mở</span></div><div class="${c.l ? 'r' : ''}"><b>${c.l}</b><span>trễ hạn</span></div><div class="${c.w ? 'y' : ''}"><b>${c.w}</b><span>chờ duyệt</span></div><div><b>${all.filter((t) => !tDone(t) && !String(t['Người làm'] || '').trim()).length}</b><span>chưa có người</span></div></div>`;
    let body;
    if (DH.sub === 'lich') body = `<div class="dtabs">${[['mine', 'Của tôi'], ['all', 'Tất cả']].map(([k, l]) => `<button class="chipb ${DH.cal === k ? 'on' : ''}" data-cal="${k}">${l}</button>`).join('')}</div>` + dhCal(DH.cal === 'all' ? all : mine);
    else if (DH.sub === 'toi') body = dhAgenda(mine);
    else if (DH.sub === 'tq') {
      const ps = dhProjects(), st = (((S.data.strategy || {}).years) || []);
      const sOf = (t) => { const p = ps.find((x) => x['Project ID'] === t['Mã dự án']); return p ? p['Mã chiến lược'] : /-S\d+$/.test(t['Mã dự án'] || '') ? t['Mã dự án'] : ''; };
      const sids = [...new Set(all.map(sOf))].sort((a, b) => (a === '') - (b === '') || a.localeCompare(b));
      body = sids.map((sid) => { const s = st.find((x) => x.id === sid), sa = all.filter((t) => sOf(t) === sid);
        const pids = [...new Set(sa.map((t) => t['Mã dự án'] || ''))];
        const pRows = pids.map((pid) => { const p = ps.find((x) => x['Project ID'] === pid), pa = sa.filter((t) => (t['Mã dự án'] || '') === pid);
          return vcGroup('p:' + sid + ':' + pid, esc(p ? p['Tên dự án chiến lược'] : pid === sid && pid ? 'Việc chung của chiến lược' : 'Chưa gắn dự án'), pa, 'pj', p ? esc(pid + ' · ' + (p['Người chủ trì'] || 'chưa có chủ trì') + (p['Kết thúc dự kiến'] ? ' · đến ' + p['Kết thúc dự kiến'] : '')) : ''); }).join('');
        const cc = cnt(sa);
        return `<div class="dsec"><h4>${s ? `<a href="#dinhhuong-cl:${esc(sid)}">${esc(shortName(s.name))}</a>` : 'Việc không thuộc chiến lược nào'}<span class="dwho">${cc.n - cc.x} mở · ${cc.l} trễ · ${cc.w} chờ duyệt</span></h4>
          <div class="dscroll"><table class="dkt vcg">${vcTh('Dự án')}<tbody>${pRows}</tbody></table></div></div>`; }).join('') || '<div class="empty">Chưa có việc.</div>';
    } else if (DH.sub === 'phong') {
      const depts = [...new Set([...DEPT_LIST(), ...all.map((t) => t['Bộ phận'])].filter(Boolean))].filter((d) => all.some((t) => t['Bộ phận'] === d));
      body = `<div class="dsec"><div class="dscroll"><table class="dkt vcg">${vcTh('Phòng ban')}<tbody>${depts.map((d) => { const a = all.filter((t) => t['Bộ phận'] === d);
        const ppl = {}; a.filter((t) => !tDone(t)).forEach((t) => whoList(t['Người làm']).concat(String(t['Người làm'] || '').trim() ? [] : ['Chưa có người']).forEach((w) => (ppl[w] = (ppl[w] || 0) + 1)));
        return vcGroup('d:' + d, esc(d), a, 'dp', Object.entries(ppl).map(([w, n]) => esc(w) + ' ' + n).join(' · ')); }).join('')}</tbody></table></div></div>`;
    } else {
      const ppl = {}; all.forEach((t) => { const ws = whoList(t['Người làm']); (ws.length ? ws : ['Chưa có người']).forEach((w) => (ppl[w] = ppl[w] || []).push(t)); });
      const order = Object.keys(ppl).sort((a, b) => (b === 'Chưa có người') - (a === 'Chưa có người') || cnt(ppl[b]).l - cnt(ppl[a]).l || (cnt(ppl[b]).n - cnt(ppl[b]).x) - (cnt(ppl[a]).n - cnt(ppl[a]).x));
      body = `<div class="dsec"><div class="dscroll"><table class="dkt vcg">${vcTh('Nhân sự')}<tbody>${order.map((w) => vcGroup('n:' + w, esc(w), ppl[w], 'ns', [...new Set(ppl[w].map((t) => t['Bộ phận']).filter(Boolean))].map(esc).join(', '))).join('')}</tbody></table></div></div>`;
    }
    return dhHead('Việc', boss ? 'Chị quản việc theo chiến lược, dự án, phòng ban, nhân sự · sửa nhanh ngay trên dòng' : 'Của tôi · lấy từ Task OS', 'list', '') + (can('giao_viec') ? `<div class="dnew"><button class="btn sun" data-addtask="">+ Thêm việc</button></div>` : '') + (boss ? top : '') + tabs + body
      + `<datalist id="vcppl">${vcPeople().map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;
  }
  // Sửa nhanh một dòng việc: người làm, hạn (taskEdit), trạng thái (task)
  document.addEventListener('input', (e) => { const r = e.target.closest && e.target.closest('[data-vrow]'); if (r) { const b = r.querySelector('[data-vsave]'); if (b) b.disabled = false; } });
  document.addEventListener('change', (e) => { const r = e.target.closest && e.target.closest('[data-vrow]'); if (r) { const b = r.querySelector('[data-vsave]'); if (b) b.disabled = false; } });
  document.addEventListener('click', async (e) => {
    const g = e.target.closest && e.target.closest('[data-vopen]');
    if (g && !e.target.closest('a,button,input,select')) { DH.vopen = DH.vopen === g.dataset.vopen ? '' : g.dataset.vopen; return render(); }
    const b = e.target.closest && e.target.closest('[data-vsave]'); if (!b) return;
    const tr = b.closest('[data-vrow]'), code = b.dataset.vsave, t = D.tasks().find((x) => x['Mã'] === code); if (!t) return;
    const who = tr.querySelector('[name=who]').value.trim(), due = toDMY(tr.querySelector('[name=due]').value), st = tr.querySelector('[name=st]').value;
    b.disabled = true; b.textContent = 'Đang lưu…';
    try {
      const fields = {}; if (who !== String(t['Người làm'] || '')) fields['Người làm'] = who; if (due !== String(t['Hạn'] || '')) fields['Hạn'] = due;
      if (Object.keys(fields).length) { await api('taskEdit', { row: t._row, code, fields }); Object.assign(t, fields); t._d = pdate(t['Hạn']); }
      if (st !== t['Trạng thái']) { await api('task', { row: t._row, code, status: st, report: null }); t['Trạng thái'] = st; }
      S.toast = 'Đã lưu ' + code; render(); toast();
    } catch (err) { b.disabled = false; b.textContent = 'Lưu'; alertMsg(err.message); }
  });

  function dhView() {
    const h = location.hash.slice(1), sub = h.startsWith('dinhhuong-') ? h.slice(10) : '';
    const [a, b] = sub.split(':');
    if (DH.h !== h) { DH.h = h; DH.edit = DH.gost || ''; DH.pedit = DH.goedit || ''; DH.goedit = DH.gost = ''; DH.kmore = {}; window.scrollTo(0, 0); }
    const page = a === 'cl' ? (b ? dhStratOne(b) : dhStratList()) : a === 'da' ? (b ? dhProjOne(b) : dhProjList()) : a === 'kpi' ? dhKpi() : a === 'viec' ? dhViec() : dhHome();
    return `<div class="dh${b && (a === 'cl' || a === 'da') ? ' dx' : ''}">${page}</div>`;
  }

  function dhMsg(err) { const m = document.getElementById('dmsg'); if (m) m.innerHTML = `<div class="msg err">${esc(err)}</div>`; }
  async function dhSaveBtn(btn, fn) { btn.disabled = true; const l = btn.textContent; btn.textContent = 'Đang lưu…'; try { await fn(); } catch (err) { dhMsg(err.message); btn.disabled = false; btn.textContent = l; } }
  const val = (id) => { const x = document.getElementById(id); return x ? x.value.trim() : undefined; };

  /** Sửa KPI chính, Trọng tâm, Định hướng năm: ghi tab Định hướng web của Strategy OS. */
  function openDhCfg(kind) {
    const rows = dhCfg(kind);
    const cols = kind === 'KPI' ? [['Tên', 'Tên KPI'], ['Mục tiêu', 'Mục tiêu'], ['Đơn vị', 'Ghi dưới số'], ['Thực tế', 'Thực tế (để trống = chưa cập nhật)']]
      : kind === 'Trọng tâm' ? [['Tên', 'Tên trọng tâm'], ['Mốc', 'Mốc'], ['Mã dự án', 'Mã dự án (vd 2026-C19, nhiều mã cách dấu phẩy)'], ['Lọc', 'Lọc việc (vd: chỉ: kit, gốm · trừ: kit)']]
      : [['Tên', 'Định hướng năm'], ['Ghi chú', 'Dòng phụ']];
    const max = kind === 'Trọng tâm' ? FOCUS_MAX : kind === 'KPI' ? 6 : 1;
    const list = rows.slice(0, max); while (list.length < max) list.push({});
    const el = sheet(`<form class="form" id="dcf"><h2>Sửa ${kind === 'Định hướng' ? 'định hướng năm' : kind === 'KPI' ? 'KPI chính' : 'trọng tâm hiện tại'}</h2>
      <p class="small muted" style="margin:0">${kind === 'Trọng tâm' ? `Tối đa ${FOCUS_MAX} trọng tâm. Mã có thể là dự án (2026-C19) hoặc chiến lược (2027-S01). Số việc tự đếm từ Task OS.` : kind === 'KPI' ? 'Chỉ giữ vài KPI chính. Để trống dòng nào thì bỏ dòng đó.' : ''}</p>
      ${list.map((r, i) => `<div class="card" style="padding:10px 12px;margin:6px 0">${cols.map(([k, l]) => `<label>${l}<input data-r="${i}" data-k="${esc(k)}" value="${esc(r[k] || '')}"></label>`).join('')}</div>`).join('')}
      <div id="dmsg"></div><button class="btn">Lưu</button></form>`);
    el.querySelector('#dcf').onsubmit = (e) => { e.preventDefault(); const btn = el.querySelector('#dcf .btn');
      dhSaveBtn(btn, async () => {
        const out = list.map((_, i) => { const o = {}; el.querySelectorAll(`[data-r="${i}"]`).forEach((x) => (o[x.dataset.k] = x.value.trim())); return o; }).filter((o) => o['Tên']);
        await api('dhSave', { kind, rows: out });
        S.data.dh = (S.data.dh || []).filter((r) => r['Loại'] !== kind).concat(out.map((o) => ({ ...o, 'Loại': kind })));
        el.remove(); S.toast = 'Đã lưu trên web · Strategy OS nhận ở đợt gửi tới'; render(); toast(); load();
      }).catch(() => {}); };
  }

  function dhBind() {
    const root = document.querySelector('.dh'); if (!root) return;
    root.onclick = (e) => {
      const fz = e.target.closest('[data-focus]'); if (fz) { e.preventDefault(); e.stopPropagation(); return toggleFocus(fz.dataset.focus, fz); }
      // Chị dặn 23/12: bấm Sửa ngay trên dòng dự án là mở thẳng ô sửa
      const sua = e.target.closest('[data-pjsua]'); if (sua) { e.preventDefault(); DH.goedit = 'info'; location.hash = '#dinhhuong-da:' + sua.dataset.pjsua; return; }
      const suaS = e.target.closest('[data-stsua]'); if (suaS) { e.preventDefault(); DH.gost = 'st:' + suaS.dataset.stsua; location.hash = '#dinhhuong-cl:' + suaS.dataset.stsua; return; }
      if (e.target.closest('[data-stdel],[data-pjdel]')) e.preventDefault();
      const t = e.target.closest('[data-dhedit],[data-pedit],[data-stsave],[data-psave],[data-sub],[data-dp],[data-day],[data-cal],[data-mon],[data-dec2],[data-perm],[data-addtask],[data-kmore],[data-new],[data-ksub],[data-pjdel],[data-stdel]'); if (!t) return;
      const d = t.dataset;
      if (d.stdel) {
        if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Bấm lần nữa để xoá'; return; }
        t.disabled = true;
        const yrs = (S.data.strategy || {}).years || [], s = yrs.find((x) => x.id === d.stdel), nm = s ? s.name || '' : '';
        return api('stratDel', { code: d.stdel, name: nm }).then(() => {
          S.data.strategy.years = yrs.filter((x) => x.id !== d.stdel);
          S.toast = 'Đã xoá chiến lược ' + (shortName(nm) || d.stdel) + ' · dự án bên trong vẫn giữ'; if (location.hash === '#dinhhuong-cl') render(); else location.hash = '#dinhhuong-cl'; toast(); load();
        }).catch((err) => { t.disabled = false; S.toast = (S.toastBad = 1, err.message); toast(); });
      }
      if (d.pjdel) {
        if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Bấm lần nữa để xoá'; return; }
        t.disabled = true;
        const p = (S.data.projects || []).find((x) => x['Project ID'] === d.pjdel);
        return api('projDel', { code: d.pjdel, name: p ? p['Tên dự án chiến lược'] || '' : '' }).then(() => {
          S.data.projects = (S.data.projects || []).filter((x) => x['Project ID'] !== d.pjdel);
          if (location.hash === '#dinhhuong-da') render(); else location.hash = '#dinhhuong-da'; S.toast = 'Đã xoá dự án ' + (p ? p['Tên dự án chiến lược'] || d.pjdel : d.pjdel); toast(); load();
        }).catch((err) => { t.disabled = false; S.toast = (S.toastBad = 1, err.message); toast(); });
      }
      if (d.new) return d.new === 'st' ? openStratNew() : openProjNew(d.new.split(':')[1] || '');
      if (d.addtask !== undefined) return openTaskForm(null, d.addtask);
      if (d.kmore) { DH.kmore = { ...(DH.kmore || {}), [d.kmore]: 1 }; return render(); }
      if ((d.pedit === '' || d.dhedit === '') ) dDraftClear();
      if (d.perm !== undefined) return openPerm(location.hash.split(':')[1] || '', +d.perm);
      if (d.dec2) return openDecide(d.dec2);
      if (d.dhedit !== undefined) { if (['kpi', 'focus', 'dir'].includes(d.dhedit)) return openDhCfg({ kpi: 'KPI', focus: 'Trọng tâm', dir: 'Định hướng' }[d.dhedit]); DH.edit = d.dhedit; return render(); }
      if (d.pedit !== undefined) { DH.pedit = d.pedit; return render(); }
      if (d.sub) { DH.sub = d.sub; return render(); }
      if (d.ksub) { DH.ksub = d.ksub; return render(); }
      if (d.dp) { DH.dp = d.dp; return render(); }
      if (d.cal) { DH.cal = d.cal; return render(); }
      if (d.day) { DH.day = d.day; return render(); }
      if (d.mon) { const m = DH.mon || new Date(today().getFullYear(), today().getMonth(), 1); DH.mon = new Date(m.getFullYear(), m.getMonth() + +d.mon, 1); return render(); }
      if (d.stsave) {
        const s = ((S.data.strategy || {}).years || []).find((x) => x.id === d.stsave); if (!s) return;
        const b = { row: s._row, code: s.id }; ['name', 'goal', 'target', 'actual', 'owner', 'status', 'quarters'].forEach((k) => (b[k] = val('sf-' + k)));
        return dhSaveBtn(t, async () => { await api('stratEdit', b); dDraftClear(); Object.assign(s, b); delete s.row; DH.edit = ''; S.toast = 'Đã lưu trên web · Strategy OS nhận ở đợt gửi tới'; render(); toast(); load(); });
      }
      if (d.psave) {
        const id = (location.hash.split(':')[1] || ''); const p = (S.data.projects || []).find((x) => x['Project ID'] === id); if (!p) return;
        const keys = d.psave === 'out' ? ['out', 'actual'] : ['name', 'owner', 'start', 'end', 'budget', 'approve', 'status'];
        const b = { row: p._row, code: id }; keys.forEach((k) => (b[k] = val('pf-' + k)));
        if (b.name === '') return dhMsg('Chưa ghi tên dự án');
        const MAP = { name: 'Tên dự án chiến lược', out: 'Mục đích và đầu ra', actual: 'Kết quả thực tế', owner: 'Người chủ trì', start: 'Bắt đầu dự kiến', end: 'Kết thúc dự kiến', budget: 'Ngân sách', approve: 'Duyệt', status: 'Trạng thái kế hoạch' };
        return dhSaveBtn(t, async () => { await api('projEdit', b); dDraftClear(); keys.forEach((k) => (p[MAP[k]] = b[k])); DH.pedit = ''; S.toast = 'Đã lưu trên web · Strategy OS nhận ở đợt gửi tới'; render(); toast(); load(); });
      }
    };
    root.querySelectorAll('[data-ts]').forEach((sel) => (sel.onchange = async () => {
      const code = sel.dataset.ts, raw = (S.data.tasks || []).find((x) => x['Mã'] === code); if (!raw) return;
      const old = raw['Trạng thái']; sel.disabled = true;
      try { await api('task', { row: raw._row, code, status: sel.value, report: null }); raw['Trạng thái'] = sel.value; S.toast = 'Đã lưu: ' + sel.value; render(); toast(); load(); }
      catch (err) { sel.value = old; sel.disabled = false; S.toast = ''; alertMsg(err.message); }
    }));
    // Nháp tạm: chữ đang sửa lưu trên máy này tới khi bấm Lưu (ghi về Google Sheets) hoặc Thôi
    const fields = root.querySelectorAll('[id^="pf-"],[id^="sf-"]'); let got = 0;
    fields.forEach((x) => {
      const k = dDraftKey(x.id), v = localStorage.getItem(k);
      if (v !== null && v !== x.value) { x.value = v; got++; }
      x.addEventListener('input', () => { try { localStorage.setItem(k, x.value); } catch (e) {} });
    });
    if (fields.length) { const m = document.getElementById('dmsg'); if (m) m.insertAdjacentHTML('beforebegin', `<p class="dwho dnote">${got ? '📝 Đã lấy lại phần chị sửa dở lần trước (chưa lưu). ' : ''}Đang sửa: chữ được giữ tạm trên máy này, bấm "Lưu vào Strategy OS" mới ghi về Google Sheets.</p>`); }
  }
  const dDraftKey = (id) => 'dhdraft:' + location.hash + ':' + id;
  function dDraftClear() { Object.keys(localStorage).filter((k) => k.startsWith('dhdraft:' + location.hash + ':')).forEach((k) => localStorage.removeItem(k)); }
  const alertMsg = (m) => { const t = document.createElement('div'); t.className = 'msg err toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 6000); };


  /* ---------- hộp thoại ---------- */
  /** Hỏi lại ngay trên trang (khung trình duyệt trong app Claude, iPad có khi chặn confirm() nên bấm Hủy không ăn). */
  function askOk(msg, ok = 'Đồng ý') {
    return new Promise((res) => {
      const el = sheet(`<h2 style="margin-top:0">${esc(msg).replace(/\n/g, '<br>')}</h2><div class="row"><button type="button" class="btn sun" data-askok>${esc(ok)}</button></div>`);
      let done = false; const fin = (v) => { if (done) return; done = true; el.remove(); res(v); };
      el.querySelector('[data-askok]').onclick = () => fin(true);
      new MutationObserver((_, mo) => { if (!el.isConnected) { mo.disconnect(); fin(false); } }).observe(document.body, { childList: true });
    });
  }
  /** Hỏi một câu có ô ghi, ngay trên trang. App Claude trên máy tính không mở được khung prompt() nên nút bấm như bị đơ (chị báo 23/12). Đóng = null. */
  function askText(msg, ok = 'Gửi', ph = '') {
    return new Promise((res) => {
      const el = sheet(`<h2 style="margin-top:0">${esc(msg).replace(/\n/g, '<br>')}</h2><div class="form"><textarea rows="3" data-asktx placeholder="${esc(ph)}"></textarea><button type="button" class="btn sun" data-askok>${esc(ok)}</button></div>`);
      let done = false; const fin = (v) => { if (done) return; done = true; el.remove(); res(v); };
      el.querySelector('[data-askok]').onclick = () => fin(el.querySelector('[data-asktx]').value.trim());
      new MutationObserver((_, mo) => { if (!el.isConnected) { mo.disconnect(); fin(null); } }).observe(document.body, { childList: true });
      setTimeout(() => el.querySelector('[data-asktx]').focus(), 30);
    });
  }
  function sheet(html) {
    const el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML = `<div class="card">${html}<div class="row" style="margin-top:16px"><button type="button" class="btn ghost" data-close>Đóng</button></div></div>`;
    document.body.appendChild(el);
    el.onclick = (e) => { if (e.target === el || e.target.hasAttribute('data-close')) el.remove(); };
    const esc_ = (e) => { if (e.key === 'Escape') { el.remove(); document.removeEventListener('keydown', esc_); } };
    document.addEventListener('keydown', esc_);
    el.querySelectorAll('[data-open]').forEach((x) => (x.onclick = () => { el.remove(); openEvent(x.dataset.open); }));
    return el;
  }
  const kv = (rows) => `<dl class="kv">${rows.filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== 0).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;

  function openDay(k, kind) {
    kind = kind || (S.calView === 'le' ? 'le' : 'doan');
    const evs = D.events().filter((e) => key(e.d) === k && e.kind === kind);
    const [y, mo, dd] = k.split('-'); const d = new Date(+y, mo - 1, +dd);
    const g = ((S.data.garden || {}).days || []).find((x) => key(pdate(x['Ngày'])) === k);
    const p = people(evs);
    const head = `<h2>${fdate(d)}</h2><div class="s">${kind === 'doan' ? evs.length + ' đoàn' : evs.length + ' nhóm khách lẻ'}${g ? ` · Vườn ${g['Mở cửa'] === 'Có' ? 'mở cửa' : 'nghỉ'}` : ''}</div>
      <div class="prep"><div><b>${p.nl}</b><span>người lớn</span></div><div><b>${p.be}</b><span>${kind === 'doan' ? 'bé / học sinh' : 'bé 3–12 tuổi'}</span></div>${kind === 'le' ? `<div><b>${p.nho}</b><span>bé dưới 3</span></div>` : ''}<div><b>${p.nl + p.be + p.nho + p.chua}</b><span>tổng${p.chua ? ` (${p.chua} chưa tách)` : ''}</span></div></div>`;
    if (kind === 'le') {
      sheet(head + `<div class="grid g2" style="gap:10px"><div><div class="sec">Gói đã đặt</div>${tally(countBy(evs, 'Gói'))}</div>
        <div><div class="sec">Món đặt trước (cho bếp)</div>${tally(dishes(evs, 'Món đặt trước'))}</div></div>
        <div class="sec">Từng nhóm</div>${list(evs, evLi, 'Ngày này chưa có khách lẻ đặt.')}`);
    } else {
      const req = evs.filter((e) => e.raw['Yêu cầu riêng']);
      sheet(head + `<div class="sec">Phần ăn (cho bếp)</div>${tally(dishes(evs, 'Phần ăn'))}
        ${req.length ? `<div class="sec">Yêu cầu riêng</div>${req.map((e) => `<div class="iss" style="margin-bottom:6px">⚠️ <b>${esc(e.name)}</b>: ${esc(e.raw['Yêu cầu riêng'])}</div>`).join('')}` : ''}
        <div class="sec">Các đoàn</div>${list(evs, evLi, 'Ngày này chưa có đoàn.')}`);
    }
  }

  function openEvent(id) {
    const e = D.events().find((x) => x.id === id);
    if (!e) return;
    const r = e.raw;
    if (e.kind === 'doan') {
      const care = (S.data.care || []).find((c) => fold(c['Tên đơn vị']) === fold(r['Khách / đoàn']));
      const acts = String(r['Hoạt động'] || '').split('·').map((s) => s.trim()).filter(Boolean);
      sheet(`<div class="row"><span class="chip brand">Đoàn</span>${chip(r['Tình trạng cọc'])}${r['Giai đoạn'] !== r['Tình trạng cọc'] ? chip(r['Giai đoạn']) : ''}</div>
        <h2 style="margin-top:8px">${esc(r['Khách / đoàn'])}</h2><div class="s">${fdate(e.d)} (${rel(e.d)})</div>
        ${kv([['Mã booking', esc(r['Booking ID'])], ['Ca · giờ', esc([r['Ca'], r['Giờ đến'] && 'đến ' + r['Giờ đến'], r['Giờ rời'] && 'rời ' + r['Giờ rời']].filter(Boolean).join(' · '))],
          ['Chương trình', esc(r['Chương trình'])], ['Số khách', `<b>${num(r['Tổng khách'])}</b>${r['Trẻ em'] ? ` · ${num(r['Trẻ em'])} bé` : ''}${r['Người lớn'] ? ` · ${num(r['Người lớn'])} người lớn` : ''}`],
          ['Phụ trách', esc(r['Phụ trách'])], ['Kênh', esc(r['Kênh booking'])], ['Phần ăn', esc(r['Phần ăn'])],
          ['Yêu cầu riêng', r['Yêu cầu riêng'] ? `<span style="color:var(--red)">⚠️ ${esc(r['Yêu cầu riêng'])}</span>` : ''],
          ['Điện thoại', care ? phoneLinks(care['SĐT ưu tiên']) : ''], ['Đã đặt trước', care ? `${num(care['Số lần đặt thật'])} lần, gần nhất ${esc(care['Ngày đến gần nhất'])}` : ''],
          ['Sức chứa', r['Sức chứa'] ? `${esc(r['Sức chứa'])} (còn ${esc(r['Còn lại'])})` : ''],
          ['Hồ sơ', /^https:\/\//.test(r['Link nguồn'] || '') ? `<a href="${esc(r['Link nguồn'])}" target="_blank" rel="noopener">Mở báo giá / hồ sơ đoàn</a>` : ''],
          ['Ghi chú', esc(r['Ghi chú'])]])}
        ${acts.length ? `<div class="sec">Hoạt động</div><ul class="acts">${acts.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}`);
    } else {
      sheet(`<div class="row"><span class="chip sun">Khách lẻ</span>${chip(r['Thanh toán'])}${chip(r['Trạng thái'])}</div>
        <h2 style="margin-top:8px">${esc(r['Họ tên'])}</h2><div class="s">${fdate(e.d)} (${rel(e.d)})</div>
        ${kv([['Mã đặt chỗ', esc(r['Mã đặt chỗ'])], ['Điện thoại', phoneLinks(r['SĐT'])],
          ['Số khách', `<b>${e.n}</b> · ${num(r['Người lớn'])} người lớn${num(r['Bé 3-12']) ? ` · ${num(r['Bé 3-12'])} bé 3–12` : ''}${num(r['Bé dưới 3']) ? ` · ${num(r['Bé dưới 3'])} bé dưới 3` : ''}`],
          ['Gói', esc(r['Gói'])], ['Món đặt trước', esc(r['Món đặt trước'])],
          ['Tổng', r['Tổng'] ? money(r['Tổng']) : ''], ['Đã trả', r['Đã trả'] ? money(r['Đã trả']) : ''], ['Còn lại', r['Còn lại'] ? `<b>${money(r['Còn lại'])}</b>` : ''],
          ['Check-in', esc(r['Check-in lúc'])], ['Ghi chú khách', esc(r['Ghi chú khách'])], ['Nguồn', esc(r['Nguồn'])]])}`);
    }
  }

  /** Việc đếm kho Quản lý vận hành giao (kiemkho.php ghi link này ở Ghi chú). */
  const kiemLink = (t) => (String(t['Ghi chú'] || '').match(/kiemkho\.php\?p=\w+(?:&k=[\w-]+)?/) || [''])[0];
  function openTask(code, old) {
    const t = D.tasks().find((x) => x['Mã'] === code);
    if (!t) return;
    const rep = t['Loại'] !== 'Việc giao';
    const own = canEditTask(t);
    // Đã báo rồi thì form này chỉ để bổ sung hình vào báo cáo cũ; old = mở để bổ sung cho ngày trước
    const lim = +addD(today(), -14), sentDays = rep ? [...new Set(String(t['Báo cáo kết quả'] || '').split('\n').map((l) => +(pdate(l) || 0)))].filter((x) => x && x >= lim).sort((a, b) => b - a) : [];
    const bs = rep && sentDays.length > 0 && can('dinh_kem') && (old || t._done || sentDays[0] === +today()), sentJob = !rep && /Hoàn thành|Chờ kiểm tra/.test(t['Trạng thái'] || '');
    const ST = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại'].concat(!rep && canCancel() ? ['Đã hủy'] : []);
    let st = t['Trạng thái'] || 'Chưa làm';
    const editable = !t._old && (can('viec_sua_khac') || inMyDept(t));
    const hist = rep ? String(t['Báo cáo kết quả'] || '').split('\n').filter(String).slice(0, 5) : [];
    // tổ hợp việc định kỳ: hiện danh sách để làm theo, lượt nào cũng tích lại từ đầu
    const cl = rep ? { items: checksOf(t['Ghi chú']).items.map((x) => ({ t: x.t, done: !!t._done })), rest: '' } : checksOf(t['Ghi chú']);
    const picker = photoPicker();
    const el = sheet(`<form class="form" id="tf"><h2>${esc(t['Công việc'])}</h2>
      <div class="s">${esc([t['Mã'], t['Bộ phận'], t['Người làm']].filter(Boolean).join(' · '))}${rep ? ' · ' + esc(cycShow(t['Chu kỳ'])) : t['Hạn'] ? ' · <b>hạn ' + esc(t['Hạn']) + '</b>' : ''}</div>
      ${t['Kết quả cần đạt'] ? `<div>🎯 ${esc(t['Kết quả cần đạt'])}</div>` : ''}
      ${cl.items.length ? `<div class="cklist"><div class="sec" style="margin:0 0 4px">Danh sách việc · <span id="ckn">${cl.items.filter((x) => x.done).length}/${cl.items.length}</span></div>${cl.items.map((x, i) => `<label class="ckrow"><input type="checkbox" data-ck="${i}" ${x.done ? 'checked' : ''}><span>${esc(x.t)}</span></label>`).join('')}<div class="small muted">${rep ? 'Làm theo danh sách này rồi bấm Xong lượt này.' : 'Tick đủ hết thì việc tự chuyển Hoàn thành.'}</div></div>` : ''}
      ${cl.rest ? `<div class="small" style="white-space:pre-line">📝 ${esc(cl.rest)}</div>` : ''}
      ${kiemLink(t) ? `<a class="btn" style="text-align:center;text-decoration:none" href="${kiemLink(t)}">🔢 Đếm ngay</a>` : ''}
      ${!rep && t['Người giao'] ? `<div class="s">Người giao: <b>${esc(t['Người giao'])}</b>${own ? ' · <a href="#" id="tedit">✏️ Sửa việc</a>' : ''}</div>` : own ? '<div class="s"><a href="#" id="tedit">✏️ Sửa việc</a></div>' : ''}
      ${rep ? `<div class="banner" style="margin:0">${bs ? '✓ Đã báo cáo, không cần báo lại. Cần thì thêm hình ở dưới' : t._done ? '✓ Lượt này đã xong' : 'Lượt này chưa xong'}${t._last ? ' · lần cuối ' + ddmm(t._last) : ''}</div>
        ${hist.length ? `<div class="s" style="white-space:pre-line">${esc(hist.join('\n'))}</div>` : ''}
        ${bs && sentDays.length > 1 ? `<label>Hình của báo cáo ngày<select name="day">${sentDays.map((x) => `<option value="${isoOf(new Date(x))}">${WD[new Date(x).getDay()]} ${ddmm(new Date(x))}${x === +today() ? ' (hôm nay)' : ''}</option>`).join('')}</select></label>` : ''}
        ${!bs && sentDays.length && editable && can('dinh_kem') ? '<div class="s"><a href="#" id="tbs">📷 Bổ sung hình cho báo cáo ngày trước</a></div>' : ''}`
        : `<label>Trạng thái</label><div class="status-pick">${ST.map((s) => `<button type="button" data-s="${s}" class="${s === st ? 'on' : ''}">${s}</button>`).join('')}</div>${sentJob && editable && can('dinh_kem') ? '<div class="banner" style="margin:0">✓ Đã báo cáo, không cần báo lại. Cần thì thêm hình ở dưới rồi bấm Lưu.</div>' : ''}`}
      <label>${rep ? 'Ghi chú ngắn (không bắt buộc)' : 'Báo cáo kết quả'}<textarea name="report" placeholder="${rep ? 'Ví dụ: đã tưới, thiếu 1 vòi…' : 'Làm được gì, còn vướng gì…'}">${rep ? '' : esc(t['Báo cáo kết quả'])}</textarea></label>
      ${evidence(t['Bằng chứng'])}
      ${can('dinh_kem') ? picker.html : ''}
      <div id="tmsg"></div>
      ${t._old ? '<div class="banner" style="margin:0">Đang chờ Google cập nhật bảng mới. Tải lại trang sau ít phút.</div>' : editable ? `<button class="btn">${bs ? '📷 Gửi hình bổ sung' : rep ? '✓ Xong lượt này' : 'Lưu'}</button>` : '<div class="banner" style="margin:0">Việc của bộ phận khác: bạn chỉ xem được.</div>'}</form>`);
    const te = el.querySelector('#tedit'); if (te) te.onclick = (e) => { e.preventDefault(); el.remove(); rep ? openRecForm(t) : openTaskForm(t); };
    const tb = el.querySelector('#tbs'); if (tb) tb.onclick = (e) => { e.preventDefault(); el.remove(); openTask(code, 1); };
    picker.bind(el);
    if (!editable) el.querySelectorAll('[data-s], textarea, [data-ck]').forEach((x) => (x.disabled = true));
    const cks = () => [...el.querySelectorAll('[data-ck]')].map((x) => x.checked);
    el.querySelectorAll('[data-ck]').forEach((x) => (x.onchange = () => { const c = cks(); el.querySelector('#ckn').textContent = c.filter(Boolean).length + '/' + c.length;
      if (c.every(Boolean) && /Chưa làm|Đang làm|Cần làm lại/.test(st)) { st = 'Hoàn thành'; el.querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('on', b.dataset.s === st)); }
      else if (!c.every(Boolean) && st === 'Hoàn thành') { st = 'Đang làm'; el.querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('on', b.dataset.s === st)); } }));
    el.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { st = b.dataset.s; el.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); }));
    el.querySelector('#tf').onsubmit = async (e) => {
      e.preventDefault();
      const btn = el.querySelector('#tf .btn'); if (!btn) return; btn.disabled = true;
      const label = btn.textContent;
      try {
        const files = await picker.pack(btn);
        if (bs && !files.length && !e.target.report.value.trim()) throw new Error('Chọn hình cần bổ sung trước đã');
        btn.textContent = 'Đang lưu…';
        const body = { row: t._row, code, status: rep ? 'Xong lượt này' : st, report: e.target.report.value, files };
        if (cl.items.length) body.checks = cks();
        if (bs) { body.bosung = 1; body.day = e.target.day ? e.target.day.value : isoOf(new Date(sentDays[0])); }
        await api('task', body);
        el.remove();
        // Hiện ngay trên máy, rồi lấy bản mới từ Task OS ở nền
        const now = new Date(), stamp = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const raw = (S.data.tasks || []).find((x) => x['Mã'] === code);
        if (raw && body.checks) raw['Ghi chú'] = joinChecks(cl.items.map((x, i) => ({ t: x.t, done: body.checks[i] })), cl.rest);
        const keep = bs || (sentJob && st === t['Trạng thái']);
        if (raw && keep && files.length) raw['Bằng chứng'] = ((raw['Bằng chứng'] || '') + '\n' + files.length + ' file chờ gửi lên Drive').trim();
        if (raw && keep && !rep) raw['Báo cáo kết quả'] = e.target.report.value.trim();
        if (raw && !keep) { if (!rep) raw['Trạng thái'] = st; raw['Cập nhật lúc'] = stamp + ' · ' + S.user.name; if (e.target.report.value.trim()) raw['Báo cáo kết quả'] = e.target.report.value.trim() + (raw['Báo cáo kết quả'] ? '\n' + raw['Báo cáo kết quả'] : ''); }
        render(); S.toast = keep && files.length ? `Đã thêm ${files.length} hình vào báo cáo` : bs ? 'Đã ghi thêm vào báo cáo' : rep ? 'Đã ghi xong lượt này' : 'Đã lưu'; toast(); load();
      } catch (err) { el.querySelector('#tmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = label; }
    };
  }

  /* ---------- Khu vườn: sửa tình trạng, ghi vấn đề (quyền vuon_sua) ---------- */
  function openArea(op) {
    const a = (S.data.areas || {}), x = (a.items || []).find((i) => i['Operation ID'] === op); if (!x) return;
    const iss = (a.issues || []).filter((i) => i.op === op);
    const opt = (list, cur) => list.map((v) => `<option ${v === cur ? 'selected' : ''}>${v}</option>`).join('');
    const el = sheet(`<form class="form" id="af"><h2>${esc(x['Tên hạng mục'])}</h2><div class="s">${esc(x['Khu vực'])} · ${esc(op)}</div>
      <label>Tình trạng<select name="status">${opt(['Ổn định', 'Cần theo dõi', 'Cần xử lý', 'Khẩn cấp', 'Ngừng sử dụng'], x['Tình trạng'])}</select></label>
      <label>Ưu tiên<select name="pri">${opt(['Thấp', 'Vừa', 'Cao', 'Khẩn cấp'], x['Ưu tiên'])}</select></label>
      <label>Vấn đề hiện tại<textarea name="problem" placeholder="Ví dụ: cỏ mọc cao lối vào, 3 cây chết cần dặm">${esc(x['Vấn đề hiện tại'] || '')}</textarea></label>
      <label class="perm" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="issue"><span>Ghi thêm vào danh sách vấn đề cần xử lý</span></label>
      <label>Ghi chú<textarea name="note">${esc(x['Ghi chú'] || '')}</textarea></label>
      ${iss.length ? `<div class="sec">Vấn đề đã ghi</div><ul class="list">${iss.map((i) => `<li><div class="body"><div class="s"><b>${esc(i.id)}</b> · ${esc(i.text)}</div></div>${chip(i.pri)}</li>`).join('')}</ul>` : ''}
      <div id="amsg"></div><button class="btn">Lưu vào Operation OS</button>
      ${can('viec') ? `<button type="button" class="btn ghost" id="atask" style="margin-top:8px">＋ Giao việc xử lý khu này (Task OS)</button>` : ''}</form>`);
    const f = el.querySelector('#af');
    const at = el.querySelector('#atask');
    if (at) at.onclick = () => {
      const prob = f.problem.value.trim() || x['Vấn đề hiện tại'] || '';
      el.remove(); openTaskForm(null, '');
      const nf = document.querySelector('#nf'); if (!nf) return;
      const ds = nf.querySelector('[name=dept]'); if (ds && [...ds.options].some((o) => o.value === 'Chăm vườn')) ds.value = 'Chăm vườn';
      nf.querySelector('[name=title]').value = ('Xử lý ' + x['Tên hạng mục'] + (prob ? ': ' + prob : '')).slice(0, 300);
      nf.querySelector('[name=result]').value = 'Khu ' + x['Tên hạng mục'] + ' hết vấn đề, chụp ảnh trước và sau gửi lại.';
      nf.querySelector('[name=note]').value = 'Khu vườn: ' + x['Tên hạng mục'] + ' (' + (x['Khu vực'] || '') + ' · ' + op + ')' + (prob ? '\nVấn đề: ' + prob : '');
      const w = nf.querySelector('[name=who]'); if (w) w.focus();
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true; btn.textContent = 'Đang lưu…';
      try {
        await api('area', { row: x._row, op, status: f.status.value, pri: f.pri.value, problem: f.problem.value, note: f.note.value, issue: f.issue.checked });
        Object.assign(x, { 'Tình trạng': f.status.value, 'Ưu tiên': f.pri.value, 'Vấn đề hiện tại': f.problem.value, 'Ghi chú': f.note.value });
        el.remove(); render(); S.toast = 'Đã lưu ' + x['Tên hạng mục']; toast(); load();
      } catch (err) { el.querySelector('#amsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Lưu vào Operation OS'; }
    };
  }

  /* ---------- Lịch nghỉ ---------- */
  /** Đăng ký nghỉ, hoặc sửa đơn cũ (old). Chị ghi hộ được người khác. */
  function openLeaveForm(old) {
    const t0 = today(), soon = new Date(t0); soon.setDate(soon.getDate() + 7);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const boss = S.user.role === 'chi';
    const d0 = old ? pdate(old['Từ ngày']) : soon, d1 = old ? (pdate(old['Đến ngày']) || d0) : soon;
    const lo = d0 && d0 < t0 ? d0 : t0;
    const names = boss ? [...new Set(deptTable().flatMap((d) => deptPeople(d).split(/\s*,\s*/)).concat((S.data.leaves || []).map((l) => l['Người nghỉ'])).map((x) => String(x || '').trim()).filter(Boolean))].sort() : [];
    const who0 = old ? old['Người nghỉ'] : S.user.name;
    const el = sheet(`<form class="form" id="lf"><h2>${old ? 'Sửa đơn nghỉ' : 'Đăng ký nghỉ'}</h2>
      ${boss ? `<label>Người nghỉ (chị ghi hộ thì đơn tự duyệt)<input name="who" list="lwho" required maxlength="60" value="${esc(who0)}"><datalist id="lwho">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>`
        : `<div class="s">Người nghỉ: <b>${esc(S.user.name)}</b>. Đăng ký trước ${lvCfg().days} ngày để chị kịp xếp người.</div>`}
      ${old ? '<div class="s">Sửa xong, đơn cũ được thay bằng đơn mới' + (boss ? '.' : ' và chờ chị duyệt lại.') + '</div>' : ''}
      <label>Từ ngày<input name="from" type="date" required min="${iso(lo)}" value="${iso(d0)}"></label>
      <label>Đến ngày<input name="to" type="date" required min="${iso(lo)}" value="${iso(d1)}"></label>
      <div id="lwarn"></div><div id="loff"></div>
      <label>Nghỉ<select name="half">${['Cả ngày', 'Sáng', 'Chiều'].map((x) => `<option ${old && old['Buổi'] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Lý do<textarea name="reason" required placeholder="Ví dụ: về quê đám cưới em gái">${old ? esc(old['Lý do'] || '') : ''}</textarea></label>
      <div id="lmsg"></div><button class="btn">${old ? 'Lưu đơn đã sửa' : boss ? 'Lưu đơn nghỉ' : 'Gửi chị duyệt'}</button></form>`);
    const f = el.querySelector('#lf');
    const ymd = (v) => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
    const check = () => {
      const a = ymd(f.from.value), b = ymd(f.to.value) || a;
      const n = a ? Math.round((a - t0) / 864e5) : 99;
      const lc = lvCfg(), left = lc.max - lateUsed(S.user.name) + (old && leaveLate(old) && old['Trạng thái'] !== 'Không duyệt' ? 1 : 0), red = a && n < lc.days;
      el.querySelector('#lwarn').innerHTML = red ? `<div class="msg err">🔴 ${n === 0 ? 'Xin nghỉ ngay hôm nay' : 'Còn ' + n + ' ngày là tới ngày nghỉ'}, tính là nghỉ sát ngày. ${boss ? '' : left > 0 ? `Mỗi năm chỉ được ${lc.max} lần, gửi đơn này là còn <b>${left - 1} lần</b>.` : `Bạn đã hết <b>${lc.max} lần</b> trong năm nay. Chọn ngày xa hơn, hoặc gọi thẳng cho chị.`}</div>` : '';
      f.querySelector('.btn').disabled = !boss && red && left <= 0;
      // Ai đã nghỉ trùng những ngày này
      const me = f.who ? f.who.value.trim() : S.user.name;
      const who = a ? [...new Set((S.data.leaves || []).filter((l) => !/Đã hủy|Không duyệt/.test(l['Trạng thái']) && l['Người nghỉ'] !== me && (!old || l['Mã'] !== old['Mã']))
        .filter((l) => { const x = pdate(l['Từ ngày']), y = pdate(l['Đến ngày']) || x; return x && x <= b && y >= a; }).map((l) => l['Người nghỉ']))] : [];
      el.querySelector('#loff').innerHTML = who.length ? `<div class="s">👥 Những ngày này đã có <b>${esc(who.join(', '))}</b> xin nghỉ.</div>` : '';
    };
    f.from.onchange = () => { f.to.min = f.from.value; if (f.to.value < f.from.value) f.to.value = f.from.value; check(); };
    f.to.onchange = check; if (f.who) f.who.onchange = check; check();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); if (btn.disabled) return; const label = btn.textContent; btn.disabled = true; btn.textContent = 'Đang gửi…';
      try {
        const body = { from: toDMY(f.from.value), to: toDMY(f.to.value), half: f.half.value, reason: f.reason.value };
        if (f.who) body.who = f.who.value.trim();
        if (old) body.code = old['Mã'];
        await api(old ? 'leaveEdit' : 'leave', body);
        el.remove(); S.toast = old ? 'Đã sửa đơn nghỉ' : boss ? 'Đã ghi đơn nghỉ' : 'Đã gửi đơn nghỉ, chờ chị duyệt'; toast(); load();
      } catch (err) { el.querySelector('#lmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = label; }
    };
  }
  function openLeave(code) {
    const l = (S.data.leaves || []).find((x) => x['Mã'] === code); if (!l) return;
    const boss = S.user.role === 'chi', mine = l['Người nghỉ'] === S.user.name;
    const canEd = (boss || mine) && !l._other && l['Trạng thái'] !== 'Đã hủy';
    const el = sheet(`<h2>Đơn nghỉ · ${esc(l['Người nghỉ'])}</h2>
      <div class="s">${esc(l['Từ ngày'])}${l['Đến ngày'] && l['Đến ngày'] !== l['Từ ngày'] ? ' – ' + esc(l['Đến ngày']) : ''} · ${esc(l['Số ngày'])} ngày · ${esc(l['Buổi'])}</div>
      ${l['Lý do'] ? `<p>${esc(l['Lý do'])}${boss && /^[\x00-\x7F]{4,}$/.test(l['Lý do']) ? ` <a class="small" target="_blank" rel="noopener" href="${esc('https://translate.google.com/?sl=auto&tl=vi&op=translate&text=' + encodeURIComponent(l['Lý do']))}">🌐 Dịch sang tiếng Việt</a>` : ''}</p>` : ''}<div class="s">${l['Gửi lúc'] ? 'Gửi lúc ' + esc(l['Gửi lúc']) + ' · ' : ''}${lateChip(l)}${chip(l['Trạng thái'])}${l['Người duyệt'] ? ' · ' + esc(l['Người duyệt']) : ''}</div>
      ${boss && !/Đã hủy/.test(l['Trạng thái']) ? `<label class="form" style="margin-top:12px">Ghi chú (không bắt buộc)<input id="lnote" maxlength="300"></label>
        <div class="row" style="margin-top:12px"><button class="btn" data-ld="Đã duyệt">✓ Duyệt</button><button class="btn ghost" data-ld="Không duyệt">Không duyệt</button></div>` : ''}
      ${canEd ? '<div class="row" style="margin-top:12px"><button class="btn ghost" data-led="1">✏️ Sửa đơn</button><button class="btn ghost" data-ldel="1">🗑 Xoá đơn</button></div>' : ''}
      ${!canEd && !boss ? '<div class="s" style="margin-top:10px">Đơn của người khác: bạn chỉ xem được.</div>' : ''}
      <div id="ldmsg"></div>`);
    const ed = el.querySelector('[data-led]'); if (ed) ed.onclick = () => { el.remove(); openLeaveForm(l); };
    const del = el.querySelector('[data-ldel]');
    if (del) del.onclick = async () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Bấm lần nữa để xoá'; del.classList.add('danger'); return; }
      del.disabled = true; del.textContent = 'Đang xoá…';
      try { await api('leaveDel', { code }); l['Trạng thái'] = 'Đã hủy'; l['Ghi chú duyệt'] = 'Đã xoá'; el.remove(); render(); S.toast = 'Đã xoá đơn nghỉ'; toast(); load(); }
      catch (err) { el.querySelector('#ldmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; del.disabled = false; del.textContent = '🗑 Xoá đơn'; }
    };
    el.querySelectorAll('[data-ld]').forEach((b) => (b.onclick = async () => {
      el.querySelectorAll('[data-ld]').forEach((x) => (x.disabled = true));
      try {
        const note = el.querySelector('#lnote');
        await api('leaveDecide', { code, status: b.dataset.ld, note: note ? note.value : '' });
        l['Trạng thái'] = b.dataset.ld; el.remove(); render(); S.toast = 'Đã ghi: ' + b.dataset.ld; toast(); load();
      } catch (err) { el.querySelector('#ldmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; el.querySelectorAll('[data-ld]').forEach((x) => (x.disabled = false)); }
    }));
  }

  /* ---------- chị duyệt việc ---------- */
  function openDecide(code) {
    const t = (S.data.tasks || []).find((x) => x['Mã'] === code && x['Loại'] === 'Chờ duyệt'); if (!t) return;
    const names = [...new Set(deptTable().flatMap((d) => deptPeople(d).split(/\s*,\s*/)).filter(Boolean))];
    const el = sheet(`<form class="form" id="df"><h2>${esc(t['Công việc'])}</h2>
      <div class="s">${esc(t['Mã'])} · ${esc(t['Bộ phận'] || '')}${t['Người giao'] ? ' · đề xuất từ ' + esc(t['Người giao']) : ''} · cần chị: <b>${esc(t['Cần chị duyệt'] || 'duyệt')}</b></div>
      ${t['Kết quả cần đạt'] ? `<p>🎯 ${esc(t['Kết quả cần đạt'])}</p>` : ''}${t['Ghi chú'] ? `<p class="small" style="white-space:pre-line">${esc(t['Ghi chú'])}</p>` : ''}
      <label>Giao cho<input name="who" list="dppl" value="${esc(t['Người làm'] || '')}" placeholder="Để trống nếu chỉ cần chị quyết"><datalist id="dppl">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <label>Hạn<input name="due" type="date" value="${toISO(t['Hạn'])}"></label>
      <label>Lời chị (không bắt buộc)<input name="note" maxlength="500"></label>
      <div id="dmsg"></div>
      <div class="row"><button class="btn" data-ok="1">✓ Duyệt</button><button type="button" class="btn ghost" data-ok="0">✗ Không duyệt</button></div>
      <p class="small muted">Duyệt + có người làm: thành việc giao cho người đó. Duyệt mà để trống: ghi là chị đã quyết. Không duyệt: việc bị hủy.</p></form>`);
    const f = el.querySelector('#df');
    const go = async (ok) => {
      f.querySelectorAll('[data-ok]').forEach((b) => (b.disabled = true));
      try {
        await api('taskDecide', { row: t._row, code, ok, who: f.who.value, due: toDMY(f.due.value), note: f.note.value });
        t['Loại'] = ok && f.who.value ? 'Việc giao' : t['Loại']; t['Trạng thái'] = ok ? (f.who.value ? 'Chưa làm' : 'Hoàn thành') : 'Đã hủy';
        el.remove(); render(); S.toast = ok ? 'Đã duyệt ' + code : 'Đã ghi không duyệt'; toast(); load();
      } catch (err) { el.querySelector('#dmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; f.querySelectorAll('[data-ok]').forEach((b) => (b.disabled = false)); }
    };
    f.onsubmit = (e) => { e.preventDefault(); go(true); };
    f.querySelector('[data-ok="0"]').onclick = () => go(false);
  }

  /* ---------- khách: sửa khách cần chăm, thêm khách mới ---------- */
  const CARE_ST = ['Cần follow', 'Đã liên hệ', 'Hẹn lại', 'Có nhu cầu', 'Không phản hồi', 'Tạm dừng', 'Đã tái đặt'];
  function openCare(id) {
    const c = (S.data.care || []).find((x) => x['Customer ID'] === id); if (!c) return;
    const el = sheet(`<form class="form" id="cfm"><h2>${esc(c['Tên đơn vị'])}</h2>
      <div class="s">Lần gần nhất ${esc(c['Ngày đến gần nhất'] || '?')} · ${num(c['Số khách gần nhất'])} khách · ${num(c['Số lần đặt thật'])} lần đặt${c['Phụ trách'] ? ' · ' + esc(c['Phụ trách']) : ''}</div>
      ${can('lien_he') ? `<label>Điện thoại<input name="phone" inputmode="tel" value="${esc(c['SĐT ưu tiên'] || '')}"></label>` : ''}
      <label>Tình trạng<select name="status">${CARE_ST.map((v) => `<option ${v === c['Trạng thái follow-up'] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Gọi lại ngày<input name="next" type="date" value="${toISO(c['Ngày follow tiếp'])}"></label>
      <label>Lưu ý<textarea name="note" placeholder="Ví dụ: cô Hằng phụ trách, gọi sau 15h; trường muốn đi tháng 3">${esc(c['Lưu ý'] || '')}</textarea></label>
      <div id="cmsg2"></div><button class="btn">Lưu</button></form>`);
    const f = el.querySelector('#cfm');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true; btn.textContent = 'Đang lưu…';
      const body = { row: c._row, id, status: f.status.value, next: toDMY(f.next.value), note: f.note.value };
      if (f.phone) body.phone = f.phone.value;
      try {
        await api('care', body);
        Object.assign(c, { 'Trạng thái follow-up': body.status, 'Ngày follow tiếp': body.next, 'Lưu ý': body.note }, f.phone ? { 'SĐT ưu tiên': body.phone } : {});
        el.remove(); render(); S.toast = 'Đã lưu ' + c['Tên đơn vị']; toast(); load();
      } catch (err) { el.querySelector('#cmsg2').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Lưu'; }
    };
  }
  function openLeadForm() {
    const el = sheet(`<form class="form" id="kf"><h2>Thêm khách mới</h2>
      <label>Tên khách / trường<input name="name" required maxlength="150" placeholder="Ví dụ: Trường mầm non Hoa Sen"></label>
      ${can('lien_he') ? '<label>Điện thoại<input name="phone" inputmode="tel" placeholder="0912 345 678"></label>' : ''}
      <label>Loại khách<select name="segment"><option>Trường học</option><option>Gia đình</option><option>Đoàn công ty</option><option>Đối tác</option><option>Khác</option></select></label>
      <label>Tỉnh / thành<input name="city" maxlength="60" value="Bình Dương"></label>
      <label>Khách cần gì<textarea name="need" placeholder="Ví dụ: ngoại khóa 120 bé tháng 3, hỏi gói Nông dân nhí"></textarea></label>
      <label>Việc làm tiếp<input name="next" maxlength="300" placeholder="Ví dụ: gửi báo giá qua Zalo thứ 5"></label>
      <label>Nguồn<input name="source" maxlength="80" placeholder="Zalo, Facebook, người quen giới thiệu…"></label>
      <label>Ghi chú<textarea name="note"></textarea></label>
      <div id="kmsg"></div><button class="btn">Thêm vào Sales Pipeline</button></form>`);
    const f = el.querySelector('#kf'); let dupOk = '';
    f.onsubmit = async (e) => {
      e.preventDefault();
      // 23/12: số điện thoại đã có trong Sales Pipeline hoặc khách cũ thì hỏi lại, tránh hai Sale chăm một trường
      const d9 = (x) => String(x || '').split('|').map((y) => y.replace(/\D/g, '').slice(-9)).filter((y) => y.length === 9), ph = d9(f.phone ? f.phone.value : '')[0];
      const old = ph && ph !== dupOk && ((S.data.pipeline || []).map((x) => ({ n: x['Khách hàng'], p: x['SĐT liên hệ'], w: x['Phụ trách'] })).concat((S.data.care || []).map((x) => ({ n: x['Tên đơn vị'], p: x['SĐT ưu tiên'], w: '' })))).find((x) => d9(x.p).includes(ph));
      if (old) { dupOk = ph; el.querySelector('#kmsg').innerHTML = `<div class="msg err">Số này đã có: <b>${esc(old.n)}</b>${old.w ? ', ' + esc(old.w) + ' phụ trách' : ''}. Đúng là khách khác thì bấm Thêm lần nữa.</div>`; return; }
      const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true; btn.textContent = 'Đang thêm…';
      const body = Object.fromEntries(new FormData(f)); body.owner = S.user.role === 'chi' ? '' : S.user.name;
      try { const r = await api('lead', body); el.remove(); S.toast = 'Đã thêm khách ' + ((r.result && r.result.code) || ''); toast(); load(); }
      catch (err) { el.querySelector('#kmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Thêm vào Sales Pipeline'; }
    };
  }

  /* ---------- Phòng Chiến lược: ghi ý tưởng, đổi trạng thái ---------- */
  const IDEA_HINT = { 'Ý tưởng': 'Ví dụ: làm tour đêm đom đóm mùa mưa', Emergent: 'Cơ hội mới xuất hiện, ví dụ: đường bê tông mới làm xong, xe 45 chỗ vào được', 'Chiến lược mới': 'Tên chiến lược và điều muốn đạt', 'Quyết định': 'Chị đã quyết gì, ví dụ: dừng tuyến Làng tre tới quý 2' };
  function openIdeaForm(kind) {
    kind = kind || 'Ý tưởng';
    const projs = D.projects().filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || ''));
    const el = sheet(`<form class="form" id="yf"><h2>${kind === 'Quyết định' ? '📝 Ghi quyết định' : kind === 'Chiến lược mới' ? '＋ Tạo chiến lược' : kind === 'Emergent' ? '🌱 Cơ hội emergent' : '💡 Thêm ý tưởng'}</h2>
      <label>Loại<select name="kind">${['Ý tưởng', 'Emergent', 'Chiến lược mới', 'Quyết định'].map((k) => `<option ${k === kind ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <label>Nội dung<textarea name="text" required placeholder="${esc(IDEA_HINT[kind] || '')}"></textarea></label>
      <label>${kind === 'Quyết định' ? 'Vì sao quyết vậy' : 'Vì sao / cơ hội'}<textarea name="why"></textarea></label>
      <label>Liên quan dự án<select name="link"><option value="">Không gắn</option>${projs.map((p) => `<option value="${esc(p['Project ID'])}">${esc(p['Project ID'] + ' · ' + p['Tên dự án chiến lược'])}</option>`).join('')}</select></label>
      <label>Bước tiếp<input name="next" maxlength="500" placeholder="Ví dụ: nhờ Phòng Tài chính tính lời lỗ"></label>
      <div id="ymsg"></div><button class="btn">Lưu</button></form>`);
    const f = el.querySelector('#yf');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true; btn.textContent = 'Đang lưu…';
      try { await api('idea', Object.fromEntries(new FormData(f))); el.remove(); S.slTab = 'em'; S.toast = 'Đã lưu trên web · Strategy OS nhận ở đợt gửi tới'; toast(); if (route() === 'phong') render(); load(true); }
      catch (err) { el.querySelector('#ymsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Lưu'; }
    };
  }
  function openIdea(code) {
    const x = (S.data.ideas || []).find((i) => i['Mã'] === code); if (!x) return;
    const el = sheet(`<form class="form" id="yu"><h2>${esc(x['Loại'])}</h2><p style="white-space:pre-line">${esc(x['Nội dung'])}</p>
      ${x['Vì sao / cơ hội'] ? `<div class="s" style="white-space:pre-line">${esc(x['Vì sao / cơ hội'])}</div>` : ''}<div class="s">${esc(x['Mã'])} · ${esc(x['Ngày ghi'])}${x['Liên quan'] ? ' · ' + esc(x['Liên quan']) : ''}</div>
      <label>Trạng thái<select name="status">${['Mới', 'Đang cân nhắc', 'Thử nghiệm', 'Đưa vào chiến lược', 'Đã chốt', 'Bỏ'].map((v) => `<option ${v === x['Trạng thái'] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Bước tiếp<input name="next" maxlength="500" value="${esc(x['Bước tiếp'] || '')}"></label>
      <div id="yumsg"></div><button class="btn">Lưu</button></form>`);
    const f = el.querySelector('#yu');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true;
      try { await api('ideaUpdate', { row: x._row, code, status: f.status.value, next: f.next.value }); Object.assign(x, { 'Trạng thái': f.status.value, 'Bước tiếp': f.next.value }); el.remove(); render(); S.toast = 'Đã lưu'; toast(); load(); }
      catch (err) { el.querySelector('#yumsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }

  /** Chị sửa được mọi việc giao; người có quyền giao việc chỉ sửa việc do chính mình giao. */
  const giverName = () => (S.user && S.user.role === 'chi' ? 'Chị Thương' : (S.user || {}).name);
  const kpBoss = () => S.user.role === 'chi' || (can('viec_kiem') && can('giao_viec'));
  /** Việc hằng ngày, định kỳ: chị sửa hết; Quản lý vận hành sửa của đội vườn, trừ việc của mình (máy chủ kiểm lại). */
  const canEditTask = (t) => t['Loại'] !== 'Việc giao' ? !t._old && (S.user.role === 'chi' || (kpBoss() && can('phong_vanhanh') && ['Điều hành', 'Chăm vườn', 'Kho & mua hàng'].includes(t['Bộ phận']) && !isMine(t['Người làm']))) : t['Loại'] === 'Việc giao' && !t._old && (S.user.role === 'chi' || (can('giao_viec') && !!t['Người giao'] && t['Người giao'] === giverName()));
  /** Tổ hợp việc: danh sách nằm ở cột Ghi chú, mỗi dòng "☐ việc" hoặc "☑ việc". Phần còn lại là ghi chú thường. */
  const checksOf = (v) => { const items = [], rest = [];
    String(v || '').split('\n').forEach((l) => { const m = l.match(/^\s*([☐☑])\s*(.+)$/); if (m) items.push({ t: m[2].trim(), done: m[1] === '☑' }); else if (l.trim()) rest.push(l); });
    return { items, rest: rest.join('\n') }; };
  const joinChecks = (items, rest) => items.map((x) => (x.done ? '☑ ' : '☐ ') + x.t).join('\n') + (rest ? '\n' + rest : '');
  const toDMY = (v) => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const toISO = (v) => { const m = String(v || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };

  /* ---------- Chọn việc lặp lại (chị dặn 23/12): ngày, tuần mấy lần thứ nào, tháng, quý ngày nào ---------- */
  const DOWN = ['', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy'];
  const dowText = (a) => { const w = a.filter((n) => n < 7).map((n) => DOWN[n]).join(', '); return [w ? 'thứ ' + w : '', a.includes(7) ? 'Chủ nhật' : ''].filter(Boolean).join(', '); };
  /** "Hằng ngày (thứ Hai, Tư, Sáu)" trong Task OS → "3 lần một tuần (thứ Hai, Tư, Sáu)" cho dễ đọc. */
  function cycShow(c) { const n = period(c) === 1 ? cycDays(c).length : 0; return n ? String(c).replace(/^[^(]*/, n + ' lần một tuần ') : String(c || ''); }
  const cycNd = (c) => +((cycIn(c).match(/(?:^|, *)ngay (\d{1,2})/) || [])[1] || 0);
  /** Chu kỳ mà ô chọn này sửa được; kiểu khác (theo đoàn, 6 tháng…) thì giữ nguyên. */
  const cycCan = (c) => !/doan/.test(fold(c)) && [1, 'w', 'm', 'q'].includes(period(c));
  const cycKind = (c) => { const p = period(c); return p === 1 ? (cycDays(c).length ? 'w' : 'd') : p || ''; };
  const cycSel = (c, must) => { const k = c ? cycKind(c) : ''; return `<label>Việc định kỳ<select name="cyk">${must ? '' : '<option value="">Không, làm một lần</option>'}${[['d', 'Hằng ngày'], ['w', 'Theo tuần'], ['m', 'Theo tháng'], ['q', 'Theo quý']].map(([v, n]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`; };
  function cycBind(el, c0, onch, edit) {
    const sel = el.querySelector('[name=cyk]'), box = el.querySelector('#cycBox'), k0 = c0 ? cycKind(c0) : '';
    let days = c0 ? cycDays(c0) : [], date = '', touched = false;
    if (c0 && cycNd(c0)) {
      const n = today(), q = /giua quy/.test(cycIn(c0)) ? 1 : /cuoi quy/.test(cycIn(c0)) ? 2 : 0, mo = period(c0) === 'q' ? Math.floor(n.getMonth() / 3) * 3 + q : n.getMonth();
      const z = (v) => String(v).padStart(2, '0'); date = `${n.getFullYear()}-${z(mo + 1)}-${z(Math.min(cycNd(c0), new Date(n.getFullYear(), mo + 1, 0).getDate()))}`;
    }
    const val = () => {
      const k = sel.value, h = (box.querySelector('[name=cyh]') || {}).value || '';
      if (k === 'd') return { cyc: 'Hằng ngày', h };
      if (k === 'w') { const a = days.slice().sort(); return !a.length ? { err: 'Bấm chọn thứ trong tuần' } : { cyc: a.length === 7 ? 'Hằng ngày' : `${a.length === 1 ? 'Hằng tuần' : 'Hằng ngày'} (${dowText(a)})`, h }; }
      if (!date) return k === k0 ? { cyc: c0, h } : { err: 'Chọn ngày làm trên lịch' };
      const [, m, d] = date.split('-').map(Number);
      return { cyc: k === 'm' ? `Hằng tháng (ngày ${d})` : `Hằng quý (${['đầu', 'giữa', 'cuối'][(m - 1) % 3]} quý, ngày ${d})`, h };
    };
    const say = () => { const v = val(), b = box.querySelector('[data-say]'); if (b) b.textContent = v.err || '🔁 ' + cycShow(v.cyc); };
    const draw = () => {
      const k = sel.value;
      box.innerHTML = !k ? '' : `<div class="cycbox">${k === 'w' ? `<div class="small"><b>Mấy lần một tuần: bấm chọn thứ</b></div><div class="cycd">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-cyd="${n}" aria-pressed="${days.includes(n)}" class="${days.includes(n) ? 'on' : ''}">${n === 7 ? 'CN' : 'T' + (n + 1)}</button>`).join('')}</div>` : ''}
        ${k === 'm' || k === 'q' ? `<label>Chọn ngày trên lịch<input type="date" name="cyn" value="${date}"></label>` : ''}
        ${edit ? '' : '<label>Giờ làm (không bắt buộc)<input type="time" name="cyh"></label>'}
        <div class="small" data-say></div></div>`;
      box.querySelectorAll('[data-cyd]').forEach((b) => (b.onclick = () => { const n = +b.dataset.cyd; days = days.includes(n) ? days.filter((x) => x !== n) : days.concat(n); touched = true; b.classList.toggle('on', days.includes(n)); b.setAttribute('aria-pressed', days.includes(n)); say(); }));
      const dn = box.querySelector('[name=cyn]'); if (dn) dn.onchange = () => { date = dn.value; touched = true; say(); };
      if (k) say(); if (onch) onch();
    };
    sel.onchange = () => { touched = true; draw(); };
    setTimeout(draw, 0);
    return { on: () => !!sel.value, val, changed: () => touched };
  }
  function openRecForm(t) {
    const names = [...new Set(deptTable().flatMap((d) => whoList(deptPeople(d))))];
    const el = sheet(`<form class="form" id="rf"><h2>Sửa ${esc(t['Loại'].toLowerCase())}</h2><div class="s">${esc(t['Mã'])} · ${esc(teamName(t['Bộ phận']))} · ${esc(cycShow(t['Chu kỳ']))}</div>
      <label>Công việc<input name="title" required maxlength="300" value="${esc(t['Công việc'])}"></label>
      <label>Người làm<input name="who" required list="rwho" value="${esc(t['Người làm'])}"><datalist id="rwho">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
      ${cycCan(t['Chu kỳ']) ? cycSel(t['Chu kỳ'], true) + '<div id="cycBox"></div>' : ''}
      <label>Kết quả cần đạt<textarea name="result">${esc(t['Kết quả cần đạt'])}</textarea></label>
      <div id="rmsg"></div><button class="btn">Lưu</button>
      ${canCancel() ? '<button type="button" class="btn ghost" id="rcancel" style="margin-top:8px">Ngưng việc định kỳ này</button>' : ''}</form>`);
    const cyc = cycCan(t['Chu kỳ']) ? cycBind(el, t['Chu kỳ'], null, true) : null;
    const rc = el.querySelector('#rcancel'); if (rc) rc.onclick = async () => {
      if (!rc.dataset.sure) { rc.dataset.sure = 1; rc.textContent = 'Bấm lần nữa để ngưng việc này'; return; }
      rc.disabled = true;
      try { await api('taskEdit', { row: t._row, code: t['Mã'], fields: {}, cancel: true }); S.data.tasks = (S.data.tasks || []).filter((x) => x['Mã'] !== t['Mã']); el.remove(); render(); S.toast = 'Đã ngưng ' + t['Công việc']; toast(); load(); }
      catch (err) { el.querySelector('#rmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; rc.disabled = false; }
    };
    el.querySelector('#rf').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, btn = f.querySelector('.btn'); btn.disabled = true;
      const fields = { 'Công việc': f.title.value.trim(), 'Người làm': f.who.value.trim(), 'Kết quả cần đạt': f.result.value.trim() };
      if (cyc && cyc.changed()) { const c = cyc.val(); if (c.err) { el.querySelector('#rmsg').innerHTML = `<div class="msg err">${esc(c.err)}</div>`; btn.disabled = false; return; } fields['Chu kỳ'] = c.cyc; }
      try { await api('taskEdit', { row: t._row, code: t['Mã'], fields }); const raw = (S.data.tasks || []).find((x) => x['Mã'] === t['Mã']); if (raw) Object.assign(raw, fields, fields['Chu kỳ'] ? { 'Loại': period(fields['Chu kỳ']) === 1 ? 'Hằng ngày' : 'Định kỳ' } : {}); el.remove(); render(); S.toast = 'Đã lưu ' + t['Mã']; toast(); load(); }
      catch (err) { el.querySelector('#rmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }
  function openTaskForm(t, preProj, preWf) {
    const mine = (S.user.depts || []).length ? S.user.depts : DEPT_LIST();
    const dept0 = t ? t['Bộ phận'] : (mine[0] || '');
    const names = [...new Set(deptTable().flatMap((d) => deptPeople(d).split(/\s*,\s*/)).filter(Boolean))];
    const v = (k) => esc(t ? t[k] || '' : '');
    const cur = t ? t['Mã dự án'] : (preProj || '');
    const projs = (S.data.projects || []).filter((p) => /^\d{4}-C\d+$/.test(p['Project ID'] || '') && (/Đã duyệt|Đang/i.test(p['Trạng thái kế hoạch'] || '') || p['Project ID'] === cur))
      .concat((((S.data.strategy || {}).years) || []).filter((x) => String(x.year) === dhYear() || x.id === cur).map((x) => ({ 'Project ID': x.id, 'Tên dự án chiến lược': 'Chiến lược · ' + shortName(x.name) })));
    // 19/12 chị dặn: việc có loại nội bộ và bên ngoài; bên ngoài ghi dòng "Bên ngoài: ai" ở Ghi chú Task OS
    const xm = String(t ? t['Ghi chú'] || '' : '').match(/(^|\n)Bên ngoài:\s*([^\n]*)/), xw0 = xm ? xm[2].trim() : '';
    const cl0 = checksOf(t ? String(t['Ghi chú'] || '').replace(/(^|\n)Bên ngoài:[^\n]*/, '') : '');
    let combo = cl0.items.length > 0, whoOk = '';
    const el = sheet(`<form class="form" id="nf"><h2>${t ? 'Sửa việc ' + esc(t['Mã']) : 'Thêm việc mới'}</h2>
      <div class="status-pick" id="kind"><button type="button" data-k="0" class="${combo ? '' : 'on'}">Việc đơn</button><button type="button" data-k="1" class="${combo ? 'on' : ''}">Tổ hợp việc (có danh sách)</button></div>
      ${t ? '' : `<label id="wfBox" style="display:none">Theo quy trình (các bước vào thẳng danh sách việc)<select name="wf" id="nfwf"><option value="">Không theo quy trình</option></select></label>`}
      <label>Bộ phận<select name="dept">${mine.map((d) => `<option value="${esc(d)}" ${d === dept0 ? 'selected' : ''}>${esc(deptLabel(d))}</option>`).join('')}</select></label>
      <label id="tbox" style="${combo ? 'display:none' : ''}">Công việc<input name="title" ${combo ? '' : 'required'} maxlength="300" value="${v('Công việc')}" placeholder="Ví dụ: Tưới luống rau mới gieo khu B"></label>
      <label>Người làm<input name="who" required list="ppl" value="${v('Người làm')}" placeholder="Một người là rõ nhất"><datalist id="ppl">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <label id="itemsBox" style="${combo ? '' : 'display:none'}">Danh sách việc (mỗi dòng một việc)<textarea name="items" rows="6" placeholder="Tưới khu A\nNhổ cỏ luống rau B\nCho gà ăn\nChụp ảnh báo cáo">${esc(cl0.items.map((x) => x.t).join('\n'))}</textarea><span class="small muted">Lưu thành một việc trong Task OS, danh sách nằm ở cột Ghi chú. Người làm tick từng dòng, tick đủ thì việc tự hoàn thành.</span></label>
      <div class="row2"><label>Nội bộ hay bên ngoài<select name="xk"><option value="">Việc nội bộ</option><option value="1" ${xw0 ? 'selected' : ''}>Chờ bên ngoài (NCC, đối tác…)</option></select></label>
      ${t ? '' : cycSel('')}</div>
      ${t ? '' : '<div id="cycBox"></div>'}
      <label id="xwbox" style="${xw0 ? '' : 'display:none'}">Chờ ai<input name="xw" maxlength="80" value="${esc(xw0)}" placeholder="Xưởng gốm, nhà in, đối tác…"></label>
      <label>Kết quả cần đạt<textarea name="result" placeholder="Làm xong thì thấy gì, nộp gì (ảnh, số liệu…)">${v('Kết quả cần đạt')}</textarea></label>
      <label id="dueBox">Hạn<input name="due" type="date" value="${t ? toISO(t['Hạn']) : ''}"></label>
      ${cur && projs.length ? `<label>Thuộc dự án / chiến lược<select name="proj"><option value="">Không thuộc dự án nào</option>${projs.map((p) => `<option value="${esc(p['Project ID'])}" ${p['Project ID'] === cur ? 'selected' : ''}>${esc(p['Project ID'] + ' · ' + p['Tên dự án chiến lược'])}</option>`).join('')}</select></label>` : ''}
      <label>Ghi chú<textarea name="note">${esc(cl0.rest)}</textarea></label>
      <div class="s">Người giao: <b>${esc(t ? t['Người giao'] || giverName() : giverName())}</b>. Việc này chỉ người giao${S.user.role === 'chi' ? '' : ' và chị'} mới sửa, hủy được.</div>
      <div id="nmsg"></div><button class="btn">${t ? 'Lưu thay đổi' : 'Giao việc'}</button>
      ${t && canCancel() ? '<button type="button" class="btn ghost" id="ncancel" style="margin-top:8px">Hủy việc này</button>' : ''}</form>`);
    const send = async (cancel) => {
      const f = el.querySelector('#nf'), btn = f.querySelector('.btn'); btn.disabled = true;
      // 23/12: gõ sai tên thì việc không tới ai, nên hỏi lại một lần
      const la = cancel ? [] : f.who.value.split(/[,;]/).map((x) => x.trim()).filter((x) => x && !names.some((n) => fold(n).split(' ').pop() === fold(x).split(' ').pop()) && fold(x) !== fold(t ? t['Người làm'] : ''));
      if (la.length && whoOk !== f.who.value) { whoOk = f.who.value; el.querySelector('#nmsg').innerHTML = `<div class="msg err">Chưa có ai tên <b>${esc(la.join(', '))}</b> trong danh sách nhân sự, việc có thể không tới ai. Chọn lại tên, hoặc bấm Giao lần nữa nếu đúng.</div>`; btn.disabled = false; return; }
      let note = f.note.value.trim();
      if (combo) { const items = f.items.value.split('\n').map((x) => x.trim()).filter(Boolean);
        if (!items.length) { el.querySelector('#nmsg').innerHTML = '<div class="msg err">Ghi ít nhất một việc trong danh sách</div>'; btn.disabled = false; return; }
        note = joinChecks(items.map((x) => ({ t: x, done: cl0.items.some((o) => o.t === x && o.done) })), note);
        f.title.value = wfPick ? wfPick.name + ' (' + items.length + ' bước)' : 'Tổ hợp ' + items.length + ' việc: ' + items.slice(0, 2).join(', ') + (items.length > 2 ? '…' : ''); }
      if (f.xk.value === '1') { if (!f.xw.value.trim()) { el.querySelector('#nmsg').innerHTML = '<div class="msg err">Ghi bên ngoài là ai</div>'; btn.disabled = false; return; } note = 'Bên ngoài: ' + f.xw.value.trim() + (note ? '\n' + note : ''); }
      if (wfPick) note = (note ? note + '\n' : '') + 'Theo quy trình ' + wfPick.id + ' · ' + wfPick.name + (wfPick.sop && wfPick.sop !== wfPick.id ? ' · SOP Operation OS ' + wfPick.sop : '');
      const fields = { 'Bộ phận': f.dept.value, 'Công việc': f.title.value, 'Kết quả cần đạt': f.result.value, 'Người làm': f.who.value, 'Hạn': toDMY(f.due.value), 'Ghi chú': note };
      if (f.proj) fields['Mã dự án'] = f.proj.value;
      if (cyc && cyc.on()) {
        const c = cyc.val(); if (c.err) { el.querySelector('#nmsg').innerHTML = `<div class="msg err">${esc(c.err)}</div>`; btn.disabled = false; return; }
        fields['Chu kỳ'] = c.cyc; fields['Hạn'] = ''; if (c.h) fields['Công việc'] = c.h + ' ' + fields['Công việc'].replace(/^\s*\d{1,2}[:hg]\d{2}\s*[·:\-–]?\s+/, '');
      }
      try {
        await api(t ? 'taskEdit' : 'taskAdd', t ? { row: t._row, code: t['Mã'], fields, cancel } : { fields });
        el.remove(); S.taskKind = 'giao';
        if (fields['Chu kỳ']) { const n = { 'Loại': 'Định kỳ', 'Chu kỳ': fields['Chu kỳ'] }, p = period(n['Chu kỳ']); S.taskKind = 'dinhky'; S.recP = p === 'm' || p === 'q' ? p : everyDay(n['Chu kỳ']) ? 'd' : 'w'; }
        render(); load();
        S.toast = cancel ? 'Đã hủy việc' : t ? 'Đã lưu việc' : fields['Chu kỳ'] ? 'Đã giao việc định kỳ · ' + cycShow(fields['Chu kỳ']) : 'Đã giao việc'; toast();
      } catch (err) { el.querySelector('#nmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
    el.querySelectorAll('#kind [data-k]').forEach((b) => (b.onclick = () => { combo = b.dataset.k === '1';
      el.querySelectorAll('#kind [data-k]').forEach((x) => x.classList.toggle('on', x === b));
      el.querySelector('#itemsBox').style.display = combo ? '' : 'none'; el.querySelector('#tbox').style.display = combo ? 'none' : ''; el.querySelector('#nf').title.required = !combo; wfShow(); }));
    // 23/12 chị dặn: việc đơn không theo quy trình, chỉ tổ hợp việc mới có
    const wfShow = () => { const w = el.querySelector('#wfBox'); if (!w) return; w.style.display = combo ? '' : 'none'; if (!combo) { wfPick = null; el.querySelector('#nfwf').value = ''; } };
    const cyc = t ? null : cycBind(el, '', () => { el.querySelector('#dueBox').style.display = cyc && cyc.on() ? 'none' : ''; });
    el.querySelector('#nf').onsubmit = (e) => { e.preventDefault(); send(false); };
    { const f0 = el.querySelector('#nf'); f0.xk.onchange = () => { el.querySelector('#xwbox').style.display = f0.xk.value ? '' : 'none'; }; }
    // Chọn quy trình: chuyển sang tổ hợp việc, các bước vào danh sách, bộ phận theo phòng của quy trình
    let wfPick = null;
    const wsel = el.querySelector('#nfwf');
    const useWf = (w) => {
      wfPick = w || null; const f = el.querySelector('#nf'); if (!w) return;
      el.querySelector('#kind [data-k="1"]').click();
      f.items.value = (w.steps || []).map((x) => x.t + (x.who && x.who !== 'Người phụ trách' ? ' · ' + x.who : '') + (+x.due ? ' · sau ' + (+x.due) + ' ngày' : '')).join('\n');
      const td = QT_TASK_DEPT[qtDept(w)] || qtDept(w); if ([...f.dept.options].some((o) => o.value === td)) f.dept.value = td;
      if (w.who && !f.who.value) f.who.value = w.who;
    };
    if (wsel) {
      const fill = () => {
        const list = ((S.qt && S.qt.list) || []).filter((w) => !w.off); if (preWf && !list.some((x) => x.id === preWf.id)) list.unshift(preWf);
        const by = {}; list.forEach((w) => { (by[qtDept(w)] = by[qtDept(w)] || []).push(w); });
        wsel.innerHTML = '<option value="">Không theo quy trình</option>' + Object.entries(by).map(([d, a]) => `<optgroup label="${esc(d)}">${a.map((w) => `<option value="${esc(w.id)}" ${preWf && preWf.id === w.id ? 'selected' : ''}>${esc(w.name)} · ${(w.steps || []).length} bước</option>`).join('')}</optgroup>`).join('');
        wsel.onchange = () => useWf(list.find((x) => x.id === wsel.value));
      };
      fill(); if (!S.qt) qtLoad().then(() => { if (wsel.isConnected) fill(); });
      if (preWf) useWf(preWf);
    }
    const c = el.querySelector('#ncancel'); if (c) c.onclick = () => { if (c.dataset.sure) send(true); else { c.dataset.sure = 1; c.textContent = 'Bấm lần nữa để hủy việc'; } };
  }

  const evidence = (v) => {
    const links = String(v || '').split(/\s+/).filter((x) => /^https:\/\//.test(x));
    return links.length ? `<div class="s">Đã đính kèm: ${links.map((l, i) => `<a href="${esc(l)}" target="_blank" rel="noopener">file ${i + 1}</a>`).join(' · ')}</div>` : '';
  };

  /**
   * Ô ảnh báo cáo (chị dặn 19/12): bấm "Chụp thêm ảnh" nhiều lần, chọn nhiều ảnh, gắn file riêng; xem trước, bỏ ảnh chụp hỏng.
   * Ảnh nén nhẹ (cạnh dài 1280px) trước khi gửi; Drive xếp vào thư mục Báo cáo theo năm, tháng.
   */
  const PICK_MAX = 20;
  function photoPicker() {
    const list = [];
    const html = `<div class="pick"><div class="pick-h">📷 Ảnh báo cáo, file đính kèm <span class="small muted" data-pn>(tối đa ${PICK_MAX})</span></div>
      <div class="pick-b"><label class="pbtn">📷 Chụp thêm ảnh<input type="file" accept="image/*" capture="environment" data-pk="cam" hidden></label>
      <label class="pbtn">🖼️ Chọn ảnh có sẵn<input type="file" accept="image/*" multiple data-pk="img" hidden></label>
      <label class="pbtn">📎 Gắn file<input type="file" accept="application/pdf,.doc,.docx,.xls,.xlsx,image/*" multiple data-pk="doc" hidden></label></div>
      <div class="pick-g" data-pg></div><div class="small muted">Ảnh tự nén nhẹ trước khi gửi, lưu vào thư mục Báo cáo theo đúng năm, tháng trên Drive.</div></div>`;
    let root = null;
    const draw = () => {
      if (!root) return;
      root.querySelector('[data-pn]').textContent = list.length ? `· ${list.length}/${PICK_MAX}` : `(tối đa ${PICK_MAX})`;
      root.querySelector('[data-pg]').innerHTML = list.map((x, i) => `<div class="pk">${x.url ? `<img src="${x.url}" alt="">` : `<div class="pk-f">📄<span>${esc(x.f.name)}</span></div>`}<button type="button" data-rm="${i}" aria-label="Bỏ">×</button></div>`).join('');
      root.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { const [x] = list.splice(+b.dataset.rm, 1); if (x && x.url) URL.revokeObjectURL(x.url); draw(); }));
    };
    return {
      html,
      bind(el) {
        root = el.querySelector('.pick'); if (!root) return;
        root.querySelectorAll('[data-pk]').forEach((inp) => (inp.onchange = () => {
          for (const f of [...inp.files]) {
            if (list.length >= PICK_MAX) { S.toast = `Tối đa ${PICK_MAX} ảnh, file mỗi lần báo cáo`; toast(); break; }
            list.push({ f, url: /^image\//.test(f.type) ? URL.createObjectURL(f) : '' });
          }
          inp.value = ''; draw();
        }));
      },
      async pack(btn) {
        const out = [];
        for (let i = 0; i < list.length; i++) { btn.textContent = `Đang nén ảnh ${i + 1}/${list.length}…`; out.push(await packFile(list[i].f)); }
        return out;
      },
    };
  }

  /** Ảnh: nén nhẹ còn cạnh dài 1280px, JPEG chất lượng 0.7 (chị dặn 19/12: ảnh thật nhẹ). File khác: giữ nguyên. Trả {name, mime, data base64}. */
  async function packFile(f) {
    if (f.size > 10 * 1024 * 1024 && !/^image\//.test(f.type)) throw new Error('File quá 10MB: ' + f.name);
    if (/^image\/(jpeg|png|webp|heic|heif)/.test(f.type)) {
      try {
        const bmp = await createImageBitmap(f);
        const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas');
        c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        const url = c.toDataURL('image/jpeg', 0.7);
        return { name: f.name.replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg', data: url.split(',')[1] };
      } catch (e) { /* trình duyệt không đọc được ảnh: gửi nguyên file */ }
    }
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(new Error('Không đọc được ' + f.name)); r.readAsDataURL(f); });
    // Máy tính Windows không báo loại file cho ảnh iPhone (.heic): lấy theo đuôi file
    const ext = (f.name.match(/\.(\w+)$/) || [])[1], byExt = { heic: 'image/heic', heif: 'image/heif', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };
    return { name: f.name, mime: f.type || byExt[String(ext || '').toLowerCase()] || 'application/octet-stream', data };
  }

  const INC_KINDS = [['Khách phàn nàn', '🙋'], ['An toàn', '🩹'], ['Cơ sở vật chất', '🔧'], ['Cây / khu vườn', '🌳'], ['Món / bếp', '🍲'], ['Booking / vé', '🎟️'], ['Nhân sự / phối hợp', '👥'], ['Khác', '•']];
  const fileBox = () => can('dinh_kem') ? '<label class="drop">📷 Ảnh hiện trường (nếu có)<input type="file" name="files" multiple accept="image/*,application/pdf"></label>' : '';
  /**
   * Ô chọn ảnh chứng từ, ảnh sự cố, góp ý (.drop): chọn hay chụp nhiều lần thì cộng dồn, không mất ảnh chọn trước (22/12).
   * Danh sách cộng dồn được gán ngược vào input.files nên các form đọc input.files như cũ.
   */
  const DROP_MAX = 10; // thu chi, phiếu: data-max="20" trên ô chọn
  const dropMax = (inp) => +((inp && inp.dataset.max) || DROP_MAX);
  document.addEventListener('change', (e) => {
    const inp = e.target;
    if (!inp || inp.type !== 'file' || !inp.multiple || !inp.closest('.drop') || typeof DataTransfer !== 'function') return;
    const list = inp._list || (inp._list = []);
    const same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
    let over = false;
    for (const f of [...inp.files]) { if (list.some((x) => same(x, f))) continue; if (list.length >= dropMax(inp)) { over = true; break; } list.push(f); }
    if (over) { S.toast = `Tối đa ${dropMax(inp)} ảnh, file mỗi lần gửi`; toast(); }
    const box = inp.closest('.drop');
    let g = box.nextElementSibling;
    if (!g || !g.classList.contains('drop-g')) { g = document.createElement('div'); g.className = 'drop-g'; box.after(g); }
    const draw = () => {
      const dt = new DataTransfer(); list.forEach((f) => dt.items.add(f)); inp.files = dt.files;
      g.querySelectorAll('img').forEach((im) => URL.revokeObjectURL(im.src));
      g.innerHTML = list.length ? `<div class="small muted">Đã chọn ${list.length}/${dropMax(inp)}. Bấm ô trên để thêm nữa.</div><div class="pick-g">${list.map((f, i) => `<div class="pk">${/^image\//.test(f.type) ? `<img src="${URL.createObjectURL(f)}" alt="">` : `<div class="pk-f">📄<span>${esc(f.name)}</span></div>`}<button type="button" data-rm="${i}" aria-label="Bỏ">×</button></div>`).join('')}</div>` : '';
      g.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { list.splice(+b.dataset.rm, 1); draw(); }));
    };
    draw();
  }, true);

  async function packAll(input, btn) {
    const files = [];
    for (const f of [...((input && input.files) || [])].slice(0, dropMax(input))) { btn.textContent = 'Đang gửi ' + f.name + '…'; files.push(await packFile(f)); }
    return files;
  }

  function openIncident() {
    const items = ((S.data.areas || {}).items || []);
    const opt = (a) => a.map((x) => `<option>${esc(x)}</option>`).join('');
    const el = sheet(`<form class="form" id="if"><h2>Ghi sự cố, vấn đề</h2>
      <div class="tt" style="grid-template-columns:repeat(4,1fr)">${INC_KINDS.map(([k, ic], i) => `<button type="button" data-k="${esc(k)}" class="thu ${i === 0 ? 'on' : ''}" style="font-size:13px">${ic} ${esc(k)}</button>`).join('')}</div>
      <label>Chuyện gì xảy ra<textarea name="content" required placeholder="Ở đâu, lúc nào, ai bị ảnh hưởng, đang thấy gì…"></textarea></label>
      <div id="ck"><label>Khách báo qua<select name="source">${opt(['Tại Quầy', 'Zalo', 'TikTok', 'Google Maps', 'Biểu mẫu', 'Khác'])}</select></label>
        <label>Về chuyện gì<select name="group">${opt(['Quầy/phục vụ', 'Món/nước', 'Trải nghiệm', 'Vệ sinh', 'Giá/vé/cọc', 'Booking/QR', 'An toàn', 'Khác'])}</select></label></div>
      <label>Khu / hạng mục (nếu có)<select name="area"><option value="">—</option>${items.map((a) => `<option value="${esc(a['Operation ID'])}">${esc(a['Tên hạng mục'])}${a['Khu vực'] ? ' · ' + esc(a['Khu vực']) : ''}</option>`).join('')}</select></label>
      <label>Mã booking / tên đoàn (nếu có)<input name="booking" placeholder="Không ghi số điện thoại, tên bé"></label>
      <label>Đã làm gì ngay tại chỗ<input name="done" placeholder="Ví dụ: rào lối đi, xin lỗi khách, đổi món"></label>
      <div class="tt">${['Thường', 'Cao', 'Khẩn'].map((k, i) => `<button type="button" data-l="${k}" class="thu ${i === 0 ? 'on' : ''}">${k}</button>`).join('')}</div>
      ${fileBox()}
      <div id="imsg"></div><button class="btn">Ghi lại</button></form>`);
    const f = el.querySelector('#if');
    let kind = INC_KINDS[0][0], level = 'Thường';
    const ck = f.querySelector('#ck');
    f.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { kind = b.dataset.k; ck.style.display = kind === 'Khách phàn nàn' ? '' : 'none'; f.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b)); }));
    // 23/12: người không tiếp khách (làm vườn…) mở form thì chọn sẵn Cây / khu vườn, khỏi lẫn vào sổ khách phàn nàn
    if (!canAny(['lich_doan', 'lich_le', 'khach', 'quay_ban'])) f.querySelector('[data-k="Cây / khu vườn"]').click();
    f.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { level = b.dataset.l; f.querySelectorAll('[data-l]').forEach((x) => x.classList.toggle('on', x === b)); }));
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); btn.disabled = true;
      try {
        const files = await packAll(f.files, btn);
        btn.textContent = 'Đang ghi…';
        const sel = f.area.selectedOptions[0];
        const j = await api('incident', { kind, level, content: f.content.value, source: f.source.value, group: f.group.value, area: f.area.value,
          areaName: f.area.value ? sel.textContent : '', booking: f.booking.value, done: f.done.value, files });
        el.remove(); render(); load();
        const sent = (j.result && j.result.sent) || [];
        S.toast = 'Đã ghi ' + (j.result.code || '') + (sent.length ? ' · ghi thêm sang ' + sent.join(', ') : '');
        toast();
      } catch (err) { f.querySelector('#imsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Ghi lại'; }
    };
  }

  function toast() {
    if (!S.toast) return;
    const t = document.createElement('div'); t.className = 'msg ' + (S.toastBad ? 'err' : 'ok') + ' toast'; t.textContent = S.toast; S.toast = ''; S.toastBad = 0;
    document.body.appendChild(t); setTimeout(() => t.remove(), 4500);
  }

  function openInc(code) {
    const x = D.incidents().find((i) => i['Mã sự cố'] === code); if (!x) return;
    const ed = can('suco_xuly');
    const links = String(x['Bằng chứng'] || '').split(/\s+/).filter((l) => /^https:\/\//.test(l));
    const el = sheet(`<form class="form" id="xf"><h2>${esc(x['Loại'])} · ${esc(x['Mã sự cố'])}</h2>
      <div class="row">${chip(x['Trạng thái'] || 'Mới')}${x['Mức độ'] ? `<span class="chip ${LVL[x['Mức độ']] || ''}">${esc(x['Mức độ'])}</span>` : ''}<span class="small muted">${esc(x['Thời điểm'])} · ${esc(x['Người ghi'])} (${esc(x['Vai trò'])})</span></div>
      <div style="white-space:pre-line">${esc(x['Chuyện gì xảy ra'])}</div>${enLink(x['Chuyện gì xảy ra'])}
      ${x['Khu / hạng mục'] ? `<div class="s">📍 ${esc(x['Khu / hạng mục'])}</div>` : ''}
      ${x['Mã booking'] ? `<div class="s">🎟️ ${esc(x['Mã booking'])}</div>` : ''}
      ${x['Đã xử lý tại chỗ'] ? `<div class="s">Tại chỗ: ${esc(x['Đã xử lý tại chỗ'])}</div>` : ''}
      ${x['Cách xử lý / kết quả'] ? `<div class="banner" style="margin:0;white-space:pre-line">${esc(x['Cách xử lý / kết quả'])}</div>` : ''}
      ${links.length ? `<div class="s">Ảnh: ${links.map((l, i) => `<a href="${esc(l)}" target="_blank" rel="noopener">ảnh ${i + 1}</a>`).join(' · ')}</div>` : ''}
      ${x['Đã ghi sang'] ? `<div class="s small muted">Đã ghi sang: ${esc(x['Đã ghi sang'])}</div>` : ''}
      ${ed ? `<div class="sec">Cập nhật xử lý</div>
        <div class="tt" style="grid-template-columns:repeat(4,1fr)">${['Mới', 'Đang xử lý', 'Theo dõi thêm', 'Đã xong'].map((k) => `<button type="button" data-s="${k}" class="thu ${(x['Trạng thái'] || 'Mới') === k ? 'on' : ''}">${k}</button>`).join('')}</div>
        <label>Đã làm gì, kết quả<textarea name="result" placeholder="Ví dụ: đã thay bóng đèn, khách đồng ý, đã kiểm lại 13/12"></textarea></label>
        ${fileBox()}<div id="xmsg"></div><button class="btn">Lưu</button>` : ''}</form>`);
    if (!ed) return;
    const f = el.querySelector('#xf');
    let st = x['Trạng thái'] || 'Mới';
    f.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { st = b.dataset.s; f.querySelectorAll('[data-s]').forEach((y) => y.classList.toggle('on', y === b)); }));
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); btn.disabled = true;
      try {
        const files = await packAll(f.files, btn);
        btn.textContent = 'Đang lưu…';
        await api('incidentUpdate', { code, status: st, result: f.result.value, files });
        el.remove(); render(); load();
      } catch (err) { f.querySelector('#xmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Lưu'; }
    };
  }

  const FB_TIERS = [[0, 'Không có giá trị: trùng, chưa rõ, không dùng được'], [10, 'Lỗi nhỏ, sai chữ, sai hiển thị'], [20, 'Chỗ khó dùng, có cách sửa rõ'],
    [50, 'Lỗi làm sai số liệu hoặc sai quy trình'], [100, 'Cải tiến giúp cả nhóm đỡ mất thời gian'], [150, 'Cải tiến lớn áp dụng cho cả Vườn'], [200, 'Giúp tăng doanh thu hoặc tiết kiệm tiền rõ ràng']];
  const FB_ST = ['Mới', 'Đã xem', 'Đang xử lý', 'Đã nghiệm thu', 'Không áp dụng'];

  function openFbFix(code) {
    const x = (S.data.feedback || []).find((y) => y['Mã góp ý'] === code); if (!x) return;
    const cur = x['Thưởng'] === '' || x['Thưởng'] === undefined ? '' : String(num(x['Thưởng']));
    const el = sheet(`<form class="form" id="fbf"><h2>Xử lý góp ý</h2><div class="s">${esc(x['Người gửi'])} · ${esc(x['Hệ thống'])}</div>
      <div class="banner" style="margin:0;white-space:pre-line">${esc(x['Nội dung'])}</div>${enLink(x['Nội dung'])}
      <label>Tình trạng<select name="status">${FB_ST.map((t) => `<option value="${t}" ${t === (x['Trạng thái'] || 'Mới') ? 'selected' : ''}>${{ 'Mới': 'Chưa xem', 'Đã nghiệm thu': 'Đã xong (nghiệm thu)' }[t] || t}</option>`).join('')}</select></label>
      <label>Trả lời, cách xử lý (người gửi đọc được)<textarea name="reply" placeholder="Ví dụ: đã sửa, từ mai bấm nút Lưu là ghi luôn">${esc(x['Phản hồi / cách xử lý'] || '')}</textarea></label>
      <label>Có thưởng không<select name="reward"><option value="" ${cur === '' ? 'selected' : ''}>Chưa chấm</option>${FB_TIERS.map(([k]) => `<option value="${k}" ${cur === String(k) ? 'selected' : ''}>${k ? k + '.000 đ' : 'Không thưởng'}</option>`).join('')}</select></label>
      <div id="fbm"></div><button class="btn">Lưu</button></form>`);
    const f = el.querySelector('#fbf');
    f.onsubmit = async (e) => {
      e.preventDefault(); const btn = f.querySelector('.btn'); btn.disabled = true;
      try {
        await api('fbUpdate', { row: x._row, code, status: f.status.value, reply: f.reply.value, reward: f.reward.value });
        x['Trạng thái'] = f.status.value; x['Phản hồi / cách xử lý'] = f.reply.value; if (f.reward.value !== '') x['Thưởng'] = f.reward.value;
        x['Ngày xử lý'] = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
        el.remove(); S.toast = 'Đã lưu góp ý'; render(); toast(); load();
      } catch (err) { el.querySelector('#fbm').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }

  function openFeedback() {
    const SYS = ['Trang noibo', 'Sales OS', 'Task OS', 'Financial OS', 'Operation OS', 'Product OS', 'Marketing OS', 'People OS', 'Strategy OS', 'Báo giá trường', 'Website / Hostinger', 'Thư mục Drive', 'SOP / quy trình', 'Khác'];
    const opt = (a) => a.map((x) => `<option>${esc(x)}</option>`).join('');
    const el = sheet(`<form class="form" id="ff"><h2>Gửi góp ý</h2>
      <label>Về hệ thống nào<select name="system">${opt(SYS)}</select></label>
      <div class="tt" style="grid-template-columns:repeat(4,1fr)">${['Lỗi', 'Khó dùng', 'Đề xuất', 'Khác'].map((k, i) => `<button type="button" data-k="${k}" class="thu ${i === 2 ? 'on' : ''}">${k}</button>`).join('')}</div>
      <label>Nội dung<textarea name="content" placeholder="Chỗ nào, đang thấy gì, muốn sửa thành sao…" required></textarea></label>
      <label class="perm"><input type="checkbox" name="urgent"><span>Gấp, ảnh hưởng việc hằng ngày</span></label>
      <label class="drop">📎 Ảnh chụp màn hình, file (nếu có)<input type="file" name="files" multiple accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx"></label>
      <div id="fmsg"></div><button class="btn">Gửi</button></form>`);
    const f = el.querySelector('#ff');
    let kind = 'Đề xuất';
    f.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { kind = b.dataset.k; f.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('on', x === b)); }));
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('.btn'); btn.disabled = true;
      try {
        const files = await packAll(f.files, btn);
        await api('feedback', { system: f.system.value, kind, content: f.content.value, level: f.urgent.checked ? 'Gấp' : 'Bình thường', files });
        el.remove(); render(); S.toast = 'Đã gửi góp ý, cảm ơn bạn'; toast(); load();
      } catch (err) { el.querySelector('#fmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }

  function openRequest(orig) {
    const pj = D.projects();
    const types = orig ? ['Sửa phiếu'] : ['Đề nghị chi', 'Tạm ứng', 'Chờ chi'];
    const el = sheet(`<form class="form" id="rf2"><h2>${orig ? 'Đề nghị sửa phiếu ' + esc(orig['Mã yêu cầu']) : 'Đề nghị chi'}</h2>
      ${orig ? `<div class="banner" style="margin:0">Phiếu gốc: ${esc(orig['Nội dung'])} · <b>${money(orig['Số tiền đề nghị'])}</b>. Phiếu gốc giữ nguyên, phiếu sửa này chờ chị duyệt.</div>` : ''}
      <div class="tt" ${types.length > 2 ? 'style="grid-template-columns:repeat(3,1fr)"' : ''}>${types.map((t, i) => `<button type="button" data-y="${t}" class="thu ${i === 0 ? 'on' : ''}">${typeN(t)}</button>`).join('')}</div>
      ${orig ? '' : '<div class="small muted" id="rtip" style="display:none">Chờ chi: khoản vượt mức quản lý được chi, chỉ chị duyệt.</div>'}
      <label>${orig ? 'Số tiền đúng (sau khi sửa)' : 'Số tiền'}<input name="amount" inputmode="numeric" placeholder="Ví dụ 1.500.000" required></label>
      <label>${orig ? 'Sửa gì, vì sao' : 'Nội dung, chi cho việc gì'}<textarea name="content" required placeholder="${orig ? 'Ví dụ: ghi nhầm 1.500.000, đúng là 1.050.000 theo hoá đơn' : 'Ví dụ: mua 20 bao phân bón cho vườn rau'}"></textarea></label>
      ${orig ? '' : howBtns()}
      ${orig ? '' : `<label>Cần chi trước ngày<input name="due" type="date"></label>
      <label>Mã booking / đơn mua (nếu có)<input name="ref"></label>
      <label>Dự án (nếu có)<select name="project"><option value="">—</option>${pj.map((p) => `<option value="${esc(p['Project ID'])}">${esc(p['Project ID'])}${p['Tên dự án chiến lược'] ? ' · ' + esc(String(p['Tên dự án chiến lược']).slice(0, 60)) : ''}</option>`).join('')}</select></label>`}
      <label class="drop">📎 Chứng từ, hoá đơn, báo giá (ảnh hoặc PDF, tối đa 20)<input type="file" data-max="20" name="files" multiple accept="image/*,application/pdf"></label>
      <div id="rmsg"></div><button class="btn">Gửi chị duyệt</button></form>`);
    const f = el.querySelector('#rf2'), getHow = howBind(f);
    let type = types[0];
    f.querySelectorAll('[data-y]').forEach((b) => (b.onclick = () => { type = b.dataset.y; f.querySelectorAll('[data-y]').forEach((x) => x.classList.toggle('on', x === b)); const t = f.querySelector('#rtip'); if (t) t.style.display = type === 'Chờ chi' ? '' : 'none'; }));
    f.amount.oninput = () => { const n = num(f.amount.value); f.amount.value = n ? n.toLocaleString('vi-VN') : ''; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!orig && !getHow()) { el.querySelector('#rmsg').innerHTML = HOW_MISS; return; }
      const btn = f.querySelector('.btn'); btn.disabled = true;
      try {
        const files = await packAll(f.files, btn);
        btn.textContent = 'Đang gửi…';
        const due = f.due && f.due.value ? f.due.value.split('-').reverse().join('/') : '';
        await api('request', { type, amount: f.amount.value, content: orig ? f.content.value : joinHow(f.content.value, getHow()), due, ref: f.ref ? f.ref.value : '', project: f.project ? f.project.value : '', original: orig ? orig['Mã yêu cầu'] : '', files });
        el.remove(); S.tcView = 'phieu'; render(); S.toast = 'Đã gửi chị duyệt · ' + type + ' ' + f.amount.value + ' đ'; toast(); load();
      } catch (err) { el.querySelector('#rmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }

  const canTouchReq = (r) => S.user.role === 'chi' || can('taichinh') || (can('denghi') && r['Người yêu cầu'] === S.user.name);
  /* 28/12 chị dặn: bên Vận hành xem được phiếu thì cũng xin xoá, xin sửa, xin đổi trạng thái được (gửi chị duyệt, chị thấy ở Việc cần xử lý) */
  const canAskReq = (r) => canTouchReq(r) || can('denghi_all') || can('duyetchi') || can('thanhtoan');
  const QUICK_ST = ['Chờ đối soát', 'Loại · trùng', 'Loại · ghi nhầm'];
  const REQ_ST = ['Chờ duyệt', 'Chờ chi', 'Đồng ý', 'Từ chối', 'Hủy'];
  /** Sau khi bấm sửa/xoá: chị thì đổi ngay; người khác thì báo đã gửi chị duyệt, ghi tạm vào danh sách yêu cầu. */
  function sxAfter(j, code, applied) {
    const r = (j && j.result) || {};
    if (r.proposed) { S.toast = 'Đã gửi chị duyệt. Chị đồng ý thì khoản ' + code + ' mới đổi.'; }
    else { applied(); S.toast = 'Đã lưu ' + code; }
  }
  /** Nút trên mục Yêu cầu sửa, xoá (Thu chi, Hôm nay): chị Đồng ý / Không; phiếu sửa kiểu cũ: Đã xử lý (ẩn). */
  function sxBind(root) {
    root.querySelectorAll('[data-sxok],[data-sxno]').forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation(); if (b.disabled) return;
      const id = b.dataset.sxok || b.dataset.sxno, ok = !!b.dataset.sxok;
      let note = '';
      if (!ok) { note = await askText('Không duyệt yêu cầu này. Ghi lý do (không bắt buộc)', 'Không duyệt'); if (note === null) return; }
      root.querySelectorAll('[data-sxok],[data-sxno]').forEach((x) => (x.disabled = true)); b.textContent = '⏳';
      // Đổi ngay trên màn hình: trước đây vẽ lại bằng danh sách cũ, nút Đồng ý hiện lại y như chưa bấm
      const mark = (st) => { const x = (S.data.sx || []).find((o) => o.id === id); if (x) x.st = st; };
      try { await api('sxDecide', { id, ok: ok ? 1 : 0, note }); mark(ok ? 'ok' : 'no'); S.toast = ok ? 'Đã đồng ý, khoản đã đổi' : 'Đã không duyệt, khoản giữ nguyên'; render(); toast(); load(); }
      catch (err) { if (/đã xử lý rồi/.test(err.message)) mark('ok'); render(); alertMsg(err.message); load(); }
    }));
    root.querySelectorAll('[data-suadone]').forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation(); if (b.disabled) return; b.disabled = true;
      try { await api('reqEdit', { code: b.dataset.suadone, decision: 'Đã xoá' }); const o = (S.data.requests || []).find((x) => x['Mã yêu cầu'] === b.dataset.suadone); if (o) o['Quyết định'] = 'Đã xoá'; S.toast = 'Đã ẩn yêu cầu sửa cũ'; render(); toast(); }
      catch (err) { b.disabled = false; alertMsg(err.message); }
    }));
  }
  /** Nút "＋ Ghi khoản tiền": hỏi một câu rồi mở đúng mẫu. */
  function openAddMoney() {
    const q = can('thuchi'), r = can('denghi');
    if (q && !r) return openQuick();
    if (r && !q) return openRequest();
    const el = sheet(`<h2>Ghi khoản tiền gì?</h2><div class="form">
      <button class="btn" data-am="q" style="justify-content:flex-start;text-align:left;min-height:64px;background:#e3efd9;color:var(--ink)"><span style="font-size:22px;margin-right:10px">🧾</span><span><b>Đã chi, đã thu rồi</b><br><span class="small">Có hoá đơn, chụp ảnh chứng từ luôn. Vào sổ, chờ Tài chính đối soát.</span></span></button>
      <button class="btn" data-am="r" style="justify-content:flex-start;text-align:left;min-height:64px;background:#fbecc4;color:var(--ink)"><span style="font-size:22px;margin-right:10px">🙋</span><span><b>Xin vườn chuyển tiền</b><br><span class="small">Xin tiền để đi chi, hoặc xin trả lại tiền mình đã chi. Chờ duyệt rồi mới chuyển.</span></span></button></div>`);
    el.querySelectorAll('[data-am]').forEach((b) => (b.onclick = () => { el.remove(); if (b.dataset.am === 'q') openQuick(); else openRequest(); }));
  }
  const projSel = (cur) => { const pj = D.projects(); return `<option value="">—</option>${pj.map((p) => `<option value="${esc(p['Project ID'])}" ${p['Project ID'] === cur ? 'selected' : ''}>${esc(p['Project ID'])}${p['Tên dự án chiến lược'] ? ' · ' + esc(String(p['Tên dự án chiến lược']).slice(0, 60)) : ''}</option>`).join('')}${cur && !pj.some((p) => p['Project ID'] === cur) ? `<option selected>${esc(cur)}</option>` : ''}`; };
  const isoOfVN = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  const vnOfIso = (s) => s ? s.split('-').reverse().join('/') : '';
  /** Sửa phiếu đề nghị chi / tạm ứng. Chị: lưu ngay. Người khác: gửi chị duyệt. */
  function openReqEdit(r) {
    const boss = S.user.role === 'chi', paid = r._st === 'Đã thanh toán', code = r['Mã yêu cầu'], h0 = splitHow(r['Nội dung']);
    const el = sheet(`<form class="form" id="ref"><h2>${boss ? 'Sửa' : 'Xin sửa'} phiếu ${esc(code)}</h2>
      ${boss ? '' : '<div class="banner" style="margin:0">Sửa xong bấm gửi: chị duyệt thì phiếu mới đổi.</div>'}
      ${paid ? '<div class="msg">Phiếu đã trả: không đổi số tiền được. Lệch tiền thì ghi khoản thu/chi bù.</div>' : ''}
      <div class="tt">${['Đề nghị chi', 'Tạm ứng'].map((t) => `<button type="button" data-y="${t}" class="thu ${(reqType(r) === t) ? 'on' : ''}">${typeN(t)}</button>`).join('')}</div>
      <label>Số tiền<input name="amount" inputmode="numeric" value="${num(r['Số tiền đề nghị']).toLocaleString('vi-VN')}" ${paid ? 'disabled' : ''}></label>
      <label>Nội dung, chi cho việc gì<textarea name="content">${esc(h0.text)}</textarea></label>
      <label>Hình thức<select name="how">${(h0.how ? [] : ['']).concat(HOWS, h0.how && !HOWS.includes(h0.how) ? [h0.how] : []).map((h) => `<option value="${esc(h)}" ${h === h0.how ? 'selected' : ''}>${esc(h || 'Chưa ghi')}</option>`).join('')}</select></label>
      <label>Cần chi trước ngày<input name="due" type="date" value="${isoOfVN(r['Hạn chi'])}"></label>
      <label>Dự án<select name="project">${projSel(r['Mã dự án'] || '')}</select></label>
      <label>Mã booking / đơn mua<input name="ref" value="${esc(r['Mã booking / mua hàng'] || '')}"></label>
      <label>Trạng thái${paid ? ' (phiếu đã trả, không đổi được)' : ''}<select name="decision" ${paid ? 'disabled' : ''}>${REQ_ST.concat(REQ_ST.includes(r['Quyết định'] || 'Chờ duyệt') ? [] : [r['Quyết định']]).map((t) => `<option ${t === (r['Quyết định'] || 'Chờ duyệt') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      ${boss ? '' : '<label>Vì sao sửa<input name="why" placeholder="Ví dụ: ghi nhầm số tiền theo hoá đơn"></label>'}
      <label class="drop">📷 Bổ sung ảnh chứng từ: hoá đơn, ảnh chuyển khoản (không bắt buộc, chọn được nhiều ảnh, tối đa 20)<input type="file" data-max="20" id="repf" multiple accept="image/*,application/pdf"></label>
      <div id="remsg"></div><button class="btn">${boss ? 'Lưu' : 'Gửi chị duyệt'}</button></form>`);
    const f = el.querySelector('#ref');
    let type = reqType(r);
    f.querySelectorAll('[data-y]').forEach((b) => (b.onclick = () => { type = b.dataset.y; f.querySelectorAll('[data-y]').forEach((x) => x.classList.toggle('on', x === b)); }));
    f.amount.oninput = () => { const n = num(f.amount.value); f.amount.value = n ? n.toLocaleString('vi-VN') : ''; };
    f.onsubmit = async (e) => {
      e.preventDefault(); const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true;
      const b = { code, content: joinHow(f.content.value, f.how.value, r['Nội dung']), due: vnOfIso(f.due.value), project: f.project.value, ref: f.ref.value, why: f.why ? f.why.value : '' };
      if (!paid) b.amount = f.amount.value;
      if (!paid && f.decision.value !== (r['Quyết định'] || 'Chờ duyệt')) b.decision = f.decision.value;
      if (reqType(r) !== 'Sửa phiếu') b.type = type;
      try {
        // 28/12 góp ý Duy: xin sửa phiếu kèm bổ sung ảnh. Ảnh gắn thẳng vào phiếu (thêm ảnh không cần chị duyệt), phần sửa vẫn chờ chị.
        const inp = f.querySelector('#repf');
        if (inp && inp.files.length) {
          const files = await packAll(inp, btn);
          const pj = await api('reqProof', { code, files });
          if (pj.result) r['Chứng từ'] = pj.result.proof;
        }
        const j = await api('reqEdit', b); el.remove(); sxAfter(j, code, () => {}); render(); toast(); load();
      } catch (err) { el.querySelector('#remsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = boss ? 'Lưu' : 'Gửi chị duyệt'; }
    };
  }
  /** Sửa khoản thu chi đã ghi (Nhập nhanh). Chị: lưu ngay. Người khác: gửi chị duyệt. */
  function openQuickEdit(x) {
    const boss = S.user.role === 'chi', code = x['Mã nhập'];
    const el = sheet(`<form class="form" id="qef"><h2>${boss ? 'Sửa' : 'Xin sửa'} khoản ${esc(code)}</h2>
      ${boss ? '' : '<div class="banner" style="margin:0">Sửa xong bấm gửi: chị duyệt thì khoản mới đổi.</div>'}
      <div class="tt"><button type="button" data-t="Thu" class="thu ${x['Thu / Chi'] === 'Thu' ? 'on' : ''}">＋ Thu</button><button type="button" data-t="Chi" class="chi ${x['Thu / Chi'] !== 'Thu' ? 'on' : ''}">－ Chi</button></div>
      <label>Số tiền<input name="amount" inputmode="numeric" value="${num(x['Số tiền']).toLocaleString('vi-VN')}"></label>
      <label>Nội dung<input name="content" value="${esc(x['Nội dung'])}"></label>
      <label>Ngày<input name="date" type="date" value="${isoOfVN(x['Ngày giao dịch'])}"></label>
      <label>Hình thức<select name="method">${['Tiền mặt', 'Chuyển khoản', 'Khác'].concat(['Tiền mặt', 'Chuyển khoản', 'Khác'].includes(x['Hình thức / tài khoản'] || 'Tiền mặt') ? [] : [x['Hình thức / tài khoản']]).map((m) => `<option ${m === (x['Hình thức / tài khoản'] || '') ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
      <label>Dự án<select name="project">${projSel(x['Mã dự án'] || '')}</select></label>
      <label>Trạng thái<select name="status">${QUICK_ST.concat(QUICK_ST.includes(x['Trạng thái'] || 'Chờ đối soát') ? [] : [x['Trạng thái']]).map((t) => `<option ${t === (x['Trạng thái'] || 'Chờ đối soát') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="small muted">"Loại…" là không tính khoản này vào sổ.</span></label>
      ${boss ? '' : '<label>Vì sao sửa<input name="why" placeholder="Ví dụ: ghi nhầm ngày"></label>'}
      <div id="qemsg"></div><button class="btn">${boss ? 'Lưu' : 'Gửi chị duyệt'}</button></form>`);
    const f = el.querySelector('#qef');
    let type = x['Thu / Chi'] === 'Thu' ? 'Thu' : 'Chi';
    f.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { type = b.dataset.t; f.querySelectorAll('[data-t]').forEach((o) => o.classList.toggle('on', o === b)); }));
    f.amount.oninput = () => { const n = num(f.amount.value); f.amount.value = n ? n.toLocaleString('vi-VN') : ''; };
    f.onsubmit = async (e) => {
      e.preventDefault(); const btn = f.querySelector('.btn'); if (btn.disabled) return; btn.disabled = true;
      const b = { code, type, amount: f.amount.value, content: f.content.value, date: vnOfIso(f.date.value), method: f.method.value, project: f.project.value, why: f.why ? f.why.value : '' };
      if (f.status.value !== (x['Trạng thái'] || 'Chờ đối soát')) b.status = f.status.value;
      try {
        const j = await api('quickEdit', b); el.remove();
        sxAfter(j, code, () => Object.assign(x, { 'Thu / Chi': type, 'Số tiền': num(b.amount), 'Nội dung': b.content, 'Ngày giao dịch': b.date, 'Hình thức / tài khoản': b.method, 'Mã dự án': b.project }, b.status ? { 'Trạng thái': b.status } : {}));
        render(); toast(); load();
      } catch (err) { el.querySelector('#qemsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }

  function openReq(code) {
    const r = D.requests().find((x) => x['Mã yêu cầu'] === code);
    if (!r) return;
    const pf = qProof(r), hw = splitHow(r['Nội dung']);
    const acts = [];
    if (can('duyetchi') && r._st === 'Chờ duyệt') acts.push(myOver(r) ? `<div class="msg" style="flex-basis:100%">Chờ chi: khoản này vượt mức quản lý được chi${S.user.limit != null && S.user.limit !== '' ? ' (' + money(S.user.limit) + ')' : ''}, để chị duyệt.</div><button class="btn ghost" data-act="Từ chối">Từ chối</button>` : '<button class="btn" data-act="Đồng ý">✓ Đồng ý</button><button class="btn ghost" data-act="Từ chối">Từ chối</button>');
    if (can('thanhtoan') && r._st === 'Chờ thanh toán') acts.push('<select id="pm2" style="border:1px solid var(--line);border-radius:12px;padding:10px"><option>Chuyển khoản</option><option' + (hw.how === 'Tiền mặt' ? ' selected' : '') + '>Tiền mặt</option></select><button class="btn sun" data-act="paid">💸 Đã thanh toán</button>');
    // 21/12 chị dặn: chỉ chị sửa/xoá là đổi ngay; Tài chính, người lập phiếu bấm sửa/xoá thì gửi chị duyệt (mục Yêu cầu sửa riêng)
    const sw = sxWaitFor(code);
    if (sw) acts.push(`<div class="msg" style="flex-basis:100%">⏳ Đang có yêu cầu ${sw.op === 'delete' ? 'xoá' : 'sửa'} của ${esc(sw.by)} chờ chị duyệt.</div>`);
    if (canAskReq(r)) {
      acts.push(`<button class="btn ghost" data-act="sua">✏️ ${S.user.role === 'chi' ? 'Sửa' : 'Xin sửa'}</button>`);
      if (r._st !== 'Đã thanh toán') acts.push(`<button class="btn ghost" data-act="xoa" style="color:var(--red)">🗑 ${S.user.role === 'chi' ? 'Xoá phiếu' : 'Xin xoá'}</button>`);
    }
    const el = sheet(`<div class="row"><span class="chip sun">${esc(typeN(reqType(r)))}</span>${reqOver(r) ? '<span class="chip red">Chờ chi · vượt mức quản lý, chờ chị</span>' : chip(r._st === 'Chờ thanh toán' ? 'Đã duyệt · chờ thanh toán' : r._st)}</div>
      <h2 style="margin-top:8px">${money(r['Số tiền đề nghị'])}</h2><div style="white-space:pre-line">${esc(hw.text)}</div>
      ${kv([['Hình thức', esc(hw.how || 'Chưa ghi')], ['Mã phiếu', esc(r['Mã yêu cầu'])], ['Người đề nghị', esc(r['Người yêu cầu'])], ['Ngày', esc(r['Ngày yêu cầu'])], ['Hạn chi', esc(r['Hạn chi'])],
        ['Booking / đơn', esc(r['Mã booking / mua hàng'])], ['Dự án', esc(r['Mã dự án'])], ['Phiếu gốc', esc(r['Phiếu gốc'])],
        ['Quyết định', esc([r['Quyết định'], r['Ngày quyết định']].filter(Boolean).join(' · '))], ['Thanh toán', esc([r['Thanh toán'], r['Ngày thanh toán']].filter(Boolean).join(' · '))],
        ['Sổ dòng tiền', esc([r['Mã dòng tiền đã chi'], r['Kiểm tra']].filter(Boolean).join(' · '))]])}
      <div style="margin-top:10px"><b>Chứng từ</b><div>${proofView(pf.links)}${pf.wait ? '<div class="small muted">Ảnh mới đang chờ gửi lên Drive.</div>' : ''}${pf.has ? '' : rNoPf(r) ? '<div class="msg err" style="margin-top:6px">Chưa có ảnh chứng từ.</div>' : '<div class="small muted">Chưa có ảnh chứng từ.</div>'}</div></div>
      ${canTouchReq(r) ? '<div class="form" style="margin-top:10px"><label class="drop">📷 Thêm ảnh chứng từ: hoá đơn, ảnh chuyển khoản (chọn được nhiều ảnh, tối đa 20)<input type="file" data-max="20" id="rpf" multiple accept="image/*,application/pdf"></label><div id="rpmsg"></div><button class="btn" id="rpok">Lưu ảnh chứng từ</button></div>' : ''}
      ${reqBudget(r)}
      <div id="amsg" style="margin-top:10px"></div><div class="row" style="margin-top:12px">${acts.join('')}</div>`);
    // 22/12 Vận hành: phiếu đã lập cũng thêm ảnh được; chỉ thêm ảnh nên không cần chị duyệt
    const rpok = el.querySelector('#rpok');
    if (rpok) rpok.onclick = async () => {
      const inp = el.querySelector('#rpf'), msg = (t) => { el.querySelector('#rpmsg').innerHTML = `<div class="msg err">${esc(t)}</div>`; };
      if (!inp.files.length) return msg('Chọn ảnh trước.');
      rpok.disabled = true;
      try {
        const files = await packAll(inp, rpok);
        const j = await api('reqProof', { code, files });
        const o = (S.data.requests || []).find((x) => x['Mã yêu cầu'] === code); if (o && j.result) o['Chứng từ'] = j.result.proof;
        el.remove(); S.toast = 'Đã thêm chứng từ cho ' + code; render(); toast(); load();
      } catch (err) { msg(err.message); rpok.disabled = false; rpok.textContent = 'Lưu ảnh chứng từ'; }
    };
    el.querySelectorAll('a[href^="#taichinh"]').forEach((x) => (x.onclick = () => el.remove()));
    el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
      const act = b.dataset.act;
      if (act === 'sua') { el.remove(); openReqEdit(r); return; }
      let why = '';
      if (act === 'xoa') {
        if (S.user.role === 'chi') { if (!await askOk('Xoá phiếu ' + code + ' (' + money(r['Số tiền đề nghị']) + ')?\nPhiếu ẩn khỏi web, dòng trên Sheets ghi "Đã xoá".', 'Xoá')) return; }
        else { why = await askText('Xin chị xoá phiếu ' + code + '. Vì sao xoá?', 'Gửi chị duyệt'); if (why === null) return; }
      }
      // Bấm xong có dấu đang xử lý, khoá cả hàng nút (chạy thử 19/12: chờ ~5 giây, dễ bấm 2 lần)
      el.querySelectorAll('[data-act]').forEach((x) => (x.disabled = true)); const t0 = b.textContent; b.textContent = '⏳ Đang lưu…';
      el.querySelector('#amsg').innerHTML = '<div class="msg">Đang ghi vào sổ, chị chờ vài giây…</div>';
      try {
        if (act === 'xoa') { const j = await api('reqEdit', { code, delete: 1, why }); sxAfter(j, code, () => { const o = (S.data.requests || []).find((x) => x['Mã yêu cầu'] === code); if (o) o['Quyết định'] = 'Đã xoá'; }); }
        else if (act === 'paid') await api('paid', { code, method: el.querySelector('#pm2').value });
        else await api('decide', { code, decision: act });
        el.remove(); render(); load();
      } catch (err) { el.querySelector('#amsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; b.textContent = t0; el.querySelectorAll('[data-act]').forEach((x) => (x.disabled = false)); }
    }));
  }
  /** Phiếu đề nghị chi gắn dự án: hiện đã chi / ngân sách trước khi duyệt (chị OK 19/12). Vượt hoặc chưa có ngân sách thì tô đỏ. */
  function reqBudget(r) {
    const id = r['Mã dự án']; if (!id || !can('duyetchi')) return '';
    const p = D.projects().find((x) => x['Project ID'] === id), bud = p ? num(p['Ngân sách']) : 0, amt = num(r['Số tiền đề nghị']);
    const spent = Array.isArray(S.data.projMoney) ? S.data.projMoney.filter((m) => m.p === id && !/thu/i.test(m.k)).reduce((a, m) => a + num(m.v), 0) : null;
    const wait = D.requests().filter((x) => x !== r && x['Mã dự án'] === id && x._st === 'Chờ thanh toán').reduce((a, x) => a + num(x['Số tiền đề nghị']), 0);
    const after = (spent || 0) + wait + (r._st === 'Chờ duyệt' ? amt : 0), red = !bud || after > bud;
    return `<div class="msg ${red ? 'err' : ''}" style="margin-top:10px"><b>${esc(id)}${p ? ' · ' + esc(p['Tên dự án chiến lược']) : ''}</b><br>
      Ngân sách: <b>${bud ? money(bud) : 'chưa có'}</b> · Đã chi: <b>${spent == null ? '—' : money(spent)}</b>${wait ? ' · Đã duyệt chờ chi: <b>' + money(wait) + '</b>' : ''}<br>
      ${r._st === 'Chờ duyệt' ? 'Nếu duyệt phiếu này: ' : 'Tổng sau phiếu này: '}<b>${money(after)}</b>${bud ? (after > bud ? ' · <b>vượt ' + money(after - bud) + '</b>' : ' · còn ' + money(bud - after)) : ' · dự án chưa có ngân sách, nên hỏi Tài chính trước'}</div>`;
  }

  function openQuick() {
    const pj = D.projects();
    const d = today(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const el = sheet(`<form class="form" id="qf"><h2>Nhập thu chi</h2>
      <div class="tt" ${can('denghi') ? 'style="grid-template-columns:repeat(3,1fr)"' : ''}><button type="button" data-t="Thu" class="thu">＋ Thu</button><button type="button" data-t="Chi" class="chi on">－ Chi</button>${can('denghi') ? '<button type="button" data-t="Chờ chi" class="chi">⏳ Chờ chi</button>' : ''}</div>
      <div class="small muted" id="qtip" style="display:none">Chờ chi: khoản cần chi nhưng chưa chi (vượt mức quản lý được chi, hoặc chờ chị duyệt). Ghi thành phiếu Chờ chi, chị duyệt rồi mới chi.</div>
      <label>Số tiền<input name="amount" inputmode="numeric" placeholder="Ví dụ 350.000" required></label>
      <label>Nội dung<input name="content" placeholder="Mua phân bón, thu cọc trường ABC…" required></label>
      <label>Ngày<input name="date" type="date" value="${iso}"></label>
      ${howBtns(['Tiền mặt', 'Chuyển khoản', 'Khác'])}
      <label>Dự án (nếu có)<select name="project"><option value="">—</option>${pj.map((p) => `<option value="${esc(p['Project ID'])}">${esc(p['Project ID'])}${p['Tên dự án chiến lược'] ? ' · ' + esc(String(p['Tên dự án chiến lược']).slice(0, 60)) : ''}</option>`).join('')}</select></label>
      <label class="drop">📷 Ảnh chứng từ: hoá đơn, biên lai, ảnh chuyển khoản (bắt buộc)<input type="file" data-max="20" name="files" multiple accept="image/*,application/pdf"></label>
      <div id="qmsg"></div><button class="btn">Gửi</button></form>`);
    const f = el.querySelector('#qf'), getHow = howBind(f);
    let type = 'Chi', force = false, noProofOk = false;
    f.files.onchange = () => { noProofOk = false; }; // force: đã báo "ghi rồi", bấm Gửi lần nữa là ghi thật
    f.oninput = () => { force = false; };
    f.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { type = b.dataset.t; f.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); f.querySelector('#qtip').style.display = type === 'Chờ chi' ? '' : 'none'; }));
    f.amount.oninput = () => { const n = num(f.amount.value); f.amount.value = n ? n.toLocaleString('vi-VN') : ''; };
    setTimeout(() => f.amount.focus(), 50);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f)); delete v.files;
      v.method = getHow(); if (!v.method) { el.querySelector('#qmsg').innerHTML = HOW_MISS; return; }
      const [y, m, dd] = (v.date || '').split('-');
      const btn = f.querySelector('.btn'); if (btn.disabled) return;
      // 21/12 Duy góp ý: nhập được khoản Chờ chi ngay ở Nhập thu chi → ghi thành phiếu Chờ chi (YeuCauChi), chị duyệt
      if (type === 'Chờ chi') {
        btn.disabled = true; btn.textContent = 'Đang ghi…';
        try {
          const files = await packAll(f.files, btn);
          const note = joinHow(v.content, v.method);
          await api('request', { type: 'Chờ chi', amount: v.amount, content: note, due: dd ? `${dd}/${m}/${y}` : '', ref: '', project: v.project || '', original: '', files });
          el.remove(); S.tcF = 'over'; render(); S.toast = 'Đã ghi phiếu Chờ chi ' + money(num(v.amount)); toast(); load();
        } catch (err) { el.querySelector('#qmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = 'Gửi'; }
        return;
      }
      // 21/12 chị dặn: khoản nào cũng phải có ảnh chứng từ; chưa có vẫn cho gửi nhưng hỏi lại và khoản đó tô đỏ
      if (!f.files.files.length && !noProofOk) { noProofOk = true; el.querySelector('#qmsg').innerHTML = '<div class="msg err">Chưa có ảnh chứng từ. Chụp hoá đơn hoặc ảnh chuyển khoản rồi gửi. Chưa có thật thì bấm <b>Gửi, bổ sung ảnh sau</b>: khoản này sẽ tô đỏ tới khi thêm ảnh.</div>'; btn.textContent = 'Gửi, bổ sung ảnh sau'; return; }
      btn.disabled = true; const label = btn.textContent; btn.textContent = 'Đang ghi…';
      try {
        const files = await packAll(f.files, btn);
        const qj = await api('quick', { ...v, type, date: dd ? `${dd}/${m}/${y}` : '', force: force ? 1 : 0, files });
        const t0 = new Date();
        (S.data.quick = S.data.quick || []).push({ 'Mã nhập': (qj.result && qj.result.code) || '', 'Ngày giao dịch': dd ? `${dd}/${m}/${y}` : `${String(t0.getDate()).padStart(2, '0')}/${String(t0.getMonth() + 1).padStart(2, '0')}/${t0.getFullYear()}`,
          'Nội dung': v.content, 'Số tiền': num(v.amount), 'Thu / Chi': type, 'Người nhập': S.user.name, 'Hình thức / tài khoản': v.method || '', 'Mã dự án': v.project || '', 'Trạng thái': 'Chờ đối soát', 'Chứng từ': files.length ? files.length + ' ảnh chờ gửi lên Drive' : '' });
        el.remove(); S.tcView = 'nhanh'; render(); S.toast = 'Đã ghi ' + type.toLowerCase() + ' ' + money(num(v.amount)); toast(); load();
      } catch (err) { el.querySelector('#qmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; btn.textContent = label; if (/đã ghi khoản này rồi/.test(err.message)) { force = true; btn.textContent = 'Vẫn gửi'; } }
    };
  }

  function openUser(u, onSaved) {
    const isNew = !u;
    u = u || { phone: '', name: '', role: 'sale', active: true, perms: ADMIN.rolePerms.sale };
    const permBoxes = (sel, role) => {
      const groups = {};
      Object.entries(ADMIN.perms).forEach(([k, v]) => { const [g, n] = v.split('|'); (groups[g] = groups[g] || []).push([k, n]); });
      return Object.entries(groups).map(([g, items]) => `<div class="pgroup"><div class="pg">${esc(g)}</div><div class="perms">${items.map(([k, n]) => `<label class="perm"><input type="checkbox" name="p_${k}" ${sel.includes(k) ? 'checked' : ''} ${role === 'chi' ? 'disabled' : ''}><span>${esc(n)}</span></label>`).join('')}</div></div>`).join('');
    };
    const deptBoxes = (sel, role) => role === 'chi' ? '<span class="small muted">Chị thấy mọi bộ phận.</span>'
      : [...new Set(DEPT_LIST().concat(sel))].map((d) => `<label class="perm"><input type="checkbox" value="${esc(d)}" data-dept ${sel.includes(d) ? 'checked' : ''}><span>${esc(d)}</span></label>`).join('');
    const el = sheet(`<form class="form" id="uf"><div class="row"><div class="av lg">${esc(initials(u.name || '+'))}</div><h2 style="margin:0">${isNew ? 'Thêm người dùng' : esc(u.name)}</h2></div>
      <label>Số điện thoại<input name="phone" inputmode="tel" value="${esc(u.phone)}" ${isNew ? '' : 'readonly'} required></label>
      <label>Tên<input name="name" value="${esc(u.name)}" required></label>
      <label>Vai trò<select name="role">${Object.entries(ADMIN.roles).filter(([k]) => k !== 'chi' || S.user.role === 'chi').map(([k, n]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label>Ngôn ngữ<select name="lang" required>${isNew ? '<option value="">Chọn Tiếng Việt hay English</option>' : ''}<option value="vi" ${!isNew && u.lang !== 'en' ? 'selected' : ''}>Tiếng Việt</option><option value="en" ${u.lang === 'en' ? 'selected' : ''}>English</option></select><span class="small muted">Chọn English thì người này vào là thấy trang việc và nội quy bằng tiếng Anh.</span></label>
      <div><b class="small">Bộ phận</b><p class="small muted" style="margin:2px 0 6px">Người này nhận và giao việc của bộ phận nào. Chọn Sale thì nhớ tick thêm "Vào Phòng Sale" ở phần Quyền.</p>
        <div class="perms" id="db">${deptBoxes(u.depts || ADMIN.roleDepts[u.role] || [], u.role)}</div></div>
      <div><div class="row"><b class="small">Quyền</b><button type="button" class="btn ghost" id="rp" style="min-height:0;padding:4px 10px;font-size:12px;margin-left:auto">Đặt lại theo vai trò</button></div>
        <div id="pb">${permBoxes(u.perms || [], u.role)}</div></div>
      <label>${isNew ? 'Mã PIN (4–8 số)' : 'Mã PIN mới (để trống nếu không đổi)'}<input name="pin" class="pin" inputmode="numeric" pattern="\\d{4,8}" ${isNew ? 'required' : ''}></label>
      <label class="perm"><input type="checkbox" name="active" ${u.active ? 'checked' : ''}><span>Cho phép đăng nhập</span></label>
      <div id="umsg"></div><button class="btn">Lưu</button>
      <p class="small muted" style="margin:0">Đổi PIN hoặc khoá thì máy cũ của người đó tự đăng xuất. Quyền mới có hiệu lực khi người đó tải lại trang.</p>
      ${isNew || u.phone === S.user.phone ? '' : '<button type="button" class="btn ghost" id="udel" style="color:var(--red);border-color:var(--red-2)">Xóa người này</button>'}</form>`);
    const del = el.querySelector('#udel');
    if (del) del.onclick = async () => {
      if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Bấm lần nữa để xóa hẳn ' + (u.name || u.phone); return; }
      del.disabled = true;
      try { await api('deleteUser', { phone: u.phone }); el.remove(); onSaved(); }
      catch (err) { el.querySelector('#umsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; del.disabled = false; }
    };
    const f = el.querySelector('#uf');
    const reset = () => { el.querySelector('#pb').innerHTML = permBoxes(ADMIN.rolePerms[f.role.value] || [], f.role.value); el.querySelector('#db').innerHTML = deptBoxes(ADMIN.roleDepts[f.role.value] || [], f.role.value); };
    f.role.onchange = reset;
    el.querySelector('#rp').onclick = reset;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const perms = Object.keys(ADMIN.perms).filter((k) => f['p_' + k] && f['p_' + k].checked);
      const depts = [...el.querySelectorAll('[data-dept]:checked')].map((x) => x.value);
      if (f.role.value !== 'chi' && !depts.length) { el.querySelector('#umsg').innerHTML = '<div class="msg err">Chọn ít nhất một bộ phận cho người này</div>'; return; }
      try { await api('saveUser', { phone: f.phone.value, name: f.name.value, role: f.role.value, pin: f.pin.value, active: f.active.checked, perms, depts, lang: f.lang.value }); el.remove(); onSaved(); }
      catch (err) { el.querySelector('#umsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
    };
  }

  /* ---------- gắn sự kiện ---------- */
  function bindSearch() {
    const q = document.getElementById('q');
    if (!q) return;
    q.oninput = () => { S.q = q.value; const pos = q.selectionStart; render(); const n = document.getElementById('q'); n.focus(); n.setSelectionRange(pos, pos); };
  }

  const BIND = {
    quet() {
      const f = document.getElementById('qf'), inp = document.getElementById('qin');
      f.onsubmit = (e) => { e.preventDefault(); donLookup(inp.value); };
      document.getElementById('qcam').onclick = () => (S.cam ? (camStop(), render()) : camStart());
      if (S.cam) camAttach();
      if (S.donAsk) { const h = S.donAsk; S.donAsk = ''; donLookup(h); }
      if (S.focusScan) { S.focusScan = false; inp.focus(); }
      document.querySelectorAll('[data-don]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); donLookup(b.dataset.don); window.scrollTo(0, 0); }));
      document.querySelectorAll('[data-qday]').forEach((b) => (b.onclick = () => { S.qOff = b.dataset.qday === '0' ? 0 : (S.qOff || 0) + +b.dataset.qday; render(); }));
      document.querySelectorAll('[data-qci]').forEach((b) => (b.onclick = () => quayCheckin(b.dataset.qci, b)));
      cocBind();
    },
    vuon() {
      document.querySelectorAll('[data-area]').forEach((r) => (r.onclick = () => openArea(r.dataset.area)));
    },
    nghi() {
      const a = document.getElementById('addl'); if (a) a.onclick = () => openLeaveForm();
      const c = document.getElementById('lvcfg'); if (c) c.onclick = () => {
        const k = lvCfg(), el = sheet(`<form class="form" id="lcf"><h2>Luật nghỉ sát ngày</h2><label>Dưới mấy ngày thì tính là sát ngày<input name="days" type="number" min="1" max="30" required value="${k.days}"></label><label>Mỗi người được mấy lần một năm<input name="max" type="number" min="0" max="50" required value="${k.max}"></label><div class="s">Hết số lần thì web không cho gửi đơn sát ngày nữa. Chị vẫn ghi hộ được.</div><div id="lcm"></div><button class="btn">Lưu</button></form>`);
        el.querySelector('#lcf').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { const j = await api('leaveCfg', { days: +f.days.value, max: +f.max.value }); Object.assign(S.data.nghi, j.result); el.remove(); S.toast = 'Đã lưu luật nghỉ sát ngày'; toast(); load(true); } catch (err) { el.querySelector('#lcm').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; } };
      };
      document.querySelectorAll('[data-lwk]').forEach((b) => (b.onclick = () => { const v = +b.dataset.lwk; S.leaveWeek = v ? (S.leaveWeek || 0) + v : 0; render(); }));
      document.querySelectorAll('[data-lv]').forEach((b) => (b.onclick = () => { S.leaveView = b.dataset.lv; render(); }));
      document.querySelectorAll('[data-lm]').forEach((b) => (b.onclick = () => { const v = +b.dataset.lm, m = S.leaveMonth; S.leaveMonth = v ? new Date(m.getFullYear(), m.getMonth() + v, 1) : null; render(); }));
      document.querySelectorAll('[data-lday]').forEach((b) => (b.onclick = () => { S.leaveDay = S.leaveDay === b.dataset.lday ? null : b.dataset.lday; render(); }));
      document.querySelectorAll('[data-leave]').forEach((li) => (li.onclick = (e) => { e.stopPropagation(); openLeave(li.dataset.leave); }));
    },
    lich() {
      if (document.getElementById('qf')) BIND.quet();
      bindSearch();
      document.querySelectorAll('[data-cv]').forEach((b) => (b.onclick = () => { S.calView = b.dataset.cv; S.q = ''; if (location.hash !== '#lich') history.replaceState(null, '', '#lich'); render(); }));
      const mv = (n) => { S.month = new Date(S.month.getFullYear(), S.month.getMonth() + n, 1); render(); };
      const pm = document.getElementById('pm'); if (pm) pm.onclick = () => mv(-1);
      const nm = document.getElementById('nm'); if (nm) nm.onclick = () => mv(1);
      const tm = document.getElementById('tm'); if (tm) tm.onclick = () => { S.month = null; render(); };
      document.querySelectorAll('[data-day]').forEach((c) => (c.onclick = () => openDay(c.dataset.day, S.calView)));
    },
    viec() {
      bindSearch(); vxBind(); kpBind();
      document.querySelectorAll('[data-tk]').forEach((b) => (b.onclick = () => { S.taskKind = b.dataset.tk; render(); }));
      document.querySelectorAll('[data-tl]').forEach((b) => (b.onclick = () => { S.taskLayout = b.dataset.tl; render(); }));
      document.querySelectorAll('[data-taf]').forEach((b) => (b.onclick = () => { S.taskAllF = b.dataset.taf; render(); }));
      document.querySelectorAll('[data-tw]').forEach((b) => (b.onclick = () => { const v = +b.dataset.tw; S.taskWeek = v ? (S.taskWeek || 0) + v : 0; render(); }));
      document.querySelectorAll('[data-tteam]').forEach((b) => (b.onclick = () => { S.taskDept = b.dataset.tteam; S.taskWho = ''; render(); }));
      document.querySelectorAll('[data-twho]').forEach((b) => (b.onclick = () => { S.taskWho = b.dataset.twho; render(); }));
      const add = document.getElementById('addt'); if (add) add.onclick = () => openTaskForm();
      const tf = document.getElementById('tfind'); if (tf) tf.onclick = () => { const on = tf.getAttribute('aria-expanded') !== 'true'; S.taskFind = on; if (!on) S.q = ''; render(); };
      document.querySelectorAll('[data-rthem]').forEach((b) => (b.onclick = () => openTask(b.dataset.rthem)));
      document.querySelectorAll('[data-rcam]').forEach((b) => (b.onclick = () => { openTask(b.dataset.rcam); const c = [...document.querySelectorAll('[data-pk=cam]')].pop(); if (c) c.click(); }));
      wkBind();
      document.querySelectorAll('[data-recp]').forEach((b) => (b.onclick = () => { S.recP = b.dataset.recp; render(); }));
      document.querySelectorAll('[data-rtick]').forEach((c) => (c.onchange = () => { S.recTick = S.recTick || {}; if (c.checked) S.recTick[c.dataset.rtick] = 1; else delete S.recTick[c.dataset.rtick]; render(); }));
      const rr = document.getElementById('recrep');
      if (rr) rr.onclick = async () => {
        // chỉ báo cáo việc đang thấy trên màn hình, việc tick ở bộ phận khác hoặc kỳ khác giữ lại
        const shown = new Set([...document.querySelectorAll('[data-rtick]')].map((c) => c.dataset.rtick));
        const codes = Object.keys(S.recTick || {}).filter((c) => shown.has(c)), ngay = !['m', 'q', 'khac'].includes(S.recP), lab = ngay ? S.recP === 'w' ? 'tuần này' : 'hôm nay' : ({ m: 'tháng', q: 'quý' }[S.recP] || 'kỳ') + ' này', rep = ngay ? 'xong' : 'Báo cáo tổng ' + lab;
        rr.disabled = true; rr.textContent = 'Đang gửi…';
        const bad = [];
        for (const code of codes) {
          const t = (S.data.tasks || []).find((x) => x['Mã'] === code); if (!t) continue;
          try { await api('task', { row: t._row, code, status: 'Xong lượt này', report: rep }); t['Báo cáo kết quả'] = rep + (t['Báo cáo kết quả'] ? '\n' + t['Báo cáo kết quả'] : ''); { const n = new Date(), z = (v) => String(v).padStart(2, '0'); t['Cập nhật lúc'] = z(n.getDate()) + '/' + z(n.getMonth() + 1) + '/' + n.getFullYear() + ' ' + z(n.getHours()) + ':' + z(n.getMinutes()) + ' · ' + S.user.name; } delete S.recTick[code]; }
          catch (e) { bad.push(code + ': ' + e.message); }
        }
        S.toast = bad.length ? 'Chưa gửi được ' + bad.length + ' việc: ' + bad[0] : 'Đã báo cáo ' + codes.length + ' việc ' + lab;
        toast(); S.kpAt = 0; load(true);
      };
    },
    thuchi() {
      document.querySelectorAll('[data-tcme]').forEach((b) => (b.onclick = () => { S.tcMine = !!b.dataset.tcme; render(); }));
      const add = document.getElementById('addtc'); if (add) add.onclick = openAddMoney;
      document.querySelectorAll('[data-tcf]').forEach((b) => (b.onclick = () => { S.tcMine = false; S.tcF = S.tcF === b.dataset.tcf && b.classList.contains('vp-tile') ? 'all' : b.dataset.tcf; render(); }));
      document.querySelectorAll('[data-req]').forEach((li) => (li.onclick = () => openReq(li.dataset.req)));
      document.querySelectorAll('[data-qx]').forEach((li) => (li.onclick = (e) => { if (!e.target.closest('button,a') && li.dataset.qx) openQuickItem(li.dataset.qx); }));
      sxBind(document);
      // 19/12: Tài chính bỏ khoản Nhập nhanh bị ghi trùng (Trạng thái "Loại · trùng", sổ không cộng) hoặc tính lại
      document.querySelectorAll('[data-qdup]').forEach((b) => (b.onclick = async () => {
        if (b.disabled) return; b.disabled = true; const code = b.dataset.qdup, st = b.dataset.qst;
        try {
          const r = await fetch('taichinh-api.php?a=tag', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': S.csrf }, credentials: 'same-origin', body: JSON.stringify({ src: 'quick', code, st }) });
          const j = await r.json().catch(() => ({ ok: false, error: 'Máy chủ trả lỗi' }));
          if (!j.ok) throw new Error(j.error || 'Lỗi');
          const x = (S.data.quick || []).find((o) => o['Mã nhập'] === code); if (x) x['Trạng thái'] = st;
          S.wroteAt = Date.now(); S.toast = st === 'Chờ đối soát' ? 'Đã tính lại khoản ' + code : 'Đã bỏ khoản trùng ' + code; render(); toast();
        } catch (err) { b.disabled = false; alert(err.message); }
      }));
    },
    dinhhuong() { dhBind(); },
    suco() {
      bindSearch();
      const a = document.getElementById('addi'); if (a) a.onclick = openIncident;
      document.querySelectorAll('[data-iv]').forEach((b) => (b.onclick = () => { S.incView = b.dataset.iv; render(); }));
    },
    gopy() {
      const f = document.getElementById('addf'); if (f) f.onclick = openFeedback;
      document.querySelectorAll('[data-fbv]').forEach((b) => (b.onclick = () => { S.fbView = b.dataset.fbv; render(); }));
      document.querySelectorAll('[data-fbx]').forEach((b) => (b.onclick = (e) => { if (!e.target.closest('a')) openFbFix(b.dataset.fbx); }));
    },
    kho() { const r = document.getElementById('vh'); if (r) vbBind(r); },
    phong() {
      if (/^#phong-lamvuon/.test(location.hash)) lvBind();
      if(document.getElementById('vh')){
        if(S.user.role==='chi'&&location.hash==='#phong-vanhanh-mau')return schoolDemo.bind();
        vhBind();
      }
      document.querySelectorAll('[data-stab]').forEach((b) => (b.onclick = () => { S.saleTab = b.dataset.stab; render(); }));
      document.querySelectorAll('[data-sf]').forEach((x) => (x.onchange = () => { S.sf[x.dataset.sf] = x.dataset.sf === 'st' ? x.value.replace(/ \(\d+\)$/, '') : x.value; render(); }));
      const q = document.getElementById('sfq'); if (q) q.oninput = () => { S.sf.q = q.value; const pos = q.selectionStart; render(); const n = document.getElementById('sfq'); n.focus(); n.setSelectionRange(pos, pos); };
      document.querySelectorAll('[data-sst]').forEach((x) => (x.onchange = () => saleSave(x.dataset.sst, { stage: x.value })));
      document.querySelectorAll('[data-sown]').forEach((x) => (x.onchange = () => saleSave(x.dataset.sown, { owner: x.value })));
      document.querySelectorAll('[data-opp]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); openOpp(a.dataset.opp); }));
      const sl = document.getElementById('slead'); if (sl) sl.onclick = () => openLeadForm();
      document.querySelectorAll('[data-sl]').forEach((b) => (b.onclick = () => { S.slTab = b.dataset.sl; render(); window.scrollTo(0, 0); }));
      document.querySelectorAll('[data-ik]').forEach((b) => (b.onclick = () => openIdeaForm(b.dataset.ik)));
      document.querySelectorAll('[data-idea]').forEach((li) => (li.onclick = () => openIdea(li.dataset.idea)));
    },
    quantri() {
      document.querySelectorAll('[data-qtab]').forEach((b) => (b.onclick = () => { S.qtTab = b.dataset.qtab;
        document.querySelectorAll('[data-qtab]').forEach((x) => x.classList.toggle('on', x === b));
        document.querySelectorAll('[data-qtp]').forEach((x) => { x.hidden = x.dataset.qtp !== S.qtTab; }); }));
      const sl = document.getElementById('synclog');
      if (sl) {
        const hm = (t) => t ? new Date(t * 1000).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '';
        const ROOMN = { viec: 'Việc', sale: 'Sale', thuchi: 'Thu chi', suco: 'Sự cố', gopy: 'Góp ý', vuon: 'Khu vườn', sanpham: 'Phòng Sản phẩm' };
        const drawLog = (h) => {
          const f = S.logF || 'cho', L = h.log || [];
          const pick = { cho: (x) => x.st === 'Chờ gửi', gui: (x) => x.st === 'Đã gửi', loi: (x) => /Lỗi|Chưa gửi/.test(x.st), all: () => true };
          const n = (k) => L.filter(pick[k]).length, rows = L.filter(pick[f]).slice(0, 300);
          const tone2 = (st) => st === 'Đã gửi' ? 'g' : st === 'Chờ gửi' ? 'y' : st === 'Chị đã bỏ' ? '' : 'r';
          sl.innerHTML = `<table class="tbl synct"><thead><tr><th>Hàng chờ</th><th>Đang chờ</th><th>Lần gửi gần nhất</th></tr></thead><tbody>${(h.rooms || []).map((r) => `<tr><td>${esc(r.name)}</td><td><b>${r.pending}</b>${r.failed ? ` · <span style="color:var(--red)">${r.failed} chưa gửi được</span>` : ''}</td><td>${r.last ? hm(r.last) : '<span style="color:var(--red)">chưa gửi lần nào</span>'}${r.err ? ' · lỗi: ' + esc(r.err) : ''}${r.url ? ` · <a href="${esc(r.url)}" target="_blank" rel="noopener">file đợt trước</a>` : ''}${r.export && r.pending ? ` · <a href="${esc(r.export)}">tải hàng chờ</a>` : ''}</td></tr>`).join('')}</tbody></table>
            ${h.oldest && Date.now() / 1000 - h.oldest > (h.every || 1800) + 900 ? `<div class="msg err" style="margin:10px 0">Có thay đổi chờ từ ${hm(h.oldest)} mà chưa tự gửi. Lịch tự động (hPanel → Advanced → Cron Jobs, mỗi 5 phút chạy cron.php) có thể chưa bật. Trong lúc chờ, chị bấm Gửi ngay.</div>` : ''}
            <div class="filters" style="margin:12px 0 8px"><div class="seg">${[['cho', 'Chờ gửi'], ['gui', 'Đã gửi'], ['loi', 'Lỗi'], ['all', 'Tất cả']].map(([k, l]) => `<button data-logf="${k}" class="${f === k ? 'on' : ''}">${l} · ${n(k)}</button>`).join('')}</div>${n('cho') ? '<button class="btn sun" id="obNow2">Gửi ngay</button>' : ''}</div>
            ${rows.length ? `<ul class="list">${rows.map((x) => `<li><div class="body"><div class="t">${esc(x.what || x.action)}${x.code ? ` <span class="small muted">${esc(x.code2 && x.code2 !== x.code ? x.code + ' → ' + x.code2 : x.code)}</span>` : ''}</div>
              <div class="s">${esc([ROOMN[x.room] || x.room, x.by, 'lưu ' + hm(x.t), x.sentAt ? (x.st === 'Đã gửi' ? 'gửi ' : '') + hm(x.sentAt) : ''].filter(Boolean).join(' · '))}</div>${x.err ? `<div class="s" style="color:var(--red)">${esc(x.err)}</div>` : ''}</div><span class="chip ${tone2(x.st)}">${esc(x.st)}</span></li>`).join('')}</ul>` : '<div class="empty">Không có dòng nào.</div>'}
            <p class="small muted" style="margin:8px 0 0">Mọi thay đổi bấm lưu trên web đều ghi ở đây. Dòng đã gửi giữ ${h.days} ngày rồi tự xoá; dòng chưa gửi, dòng lỗi không bao giờ tự xoá.</p>`;
          sl.querySelectorAll('[data-logf]').forEach((b) => (b.onclick = () => { S.logF = b.dataset.logf; drawLog(h); }));
          const nb = sl.querySelector('#obNow2'); if (nb) nb.onclick = async () => { nb.disabled = true; nb.textContent = 'Đang gửi…'; const t0 = Date.now(), iv = setInterval(() => { nb.textContent = '⏳ Đang gửi… ' + Math.round((Date.now() - t0) / 1000) + ' giây'; }, 1000); try { const j = await api('obSync', {}).finally(() => clearInterval(iv)); S.outbox = j.outbox; S.toast = 'Đã gửi ' + (j.result.n || 0) + ' thay đổi về Google Sheets'; toast(); } catch (err) { alertMsg(err.message); } loadLog(); };
        };
        const loadLog = () => api('obLog').then((j) => drawLog(j.history || {})).catch((err) => (sl.innerHTML = `<div class="msg err">${esc(err.message)}</div>`));
        loadLog();
      }
      const box = document.getElementById('ul');
      const draw = async () => {
        const j = await api('users');
        ADMIN = j;
        document.getElementById('roles').innerHTML = Object.entries(j.roles).map(([k, n]) => `<div class="card"><h3>${esc(n)}</h3><ul>${(j.rolePerms[k] || []).map((p) => `<li>${esc(String(j.perms[p]).split('|')[1])}</li>`).join('')}</ul></div>`).join('');
        box.innerHTML = j.users.length ? j.users.map((u, i) => `<div class="card ucard ${u.active ? '' : 'off'}" data-i="${i}"><div class="av lg">${esc(initials(u.name))}</div>
          <div class="body"><div class="t">${esc(u.name)}</div><div class="s">${esc(u.phone)}</div><div class="row" style="margin-top:4px"><span class="chip ${u.role === 'chi' ? 'brand' : 'sun'}">${esc(j.roles[u.role])}</span><span class="chip">${u.perms.length} quyền</span>${u.active ? '' : '<span class="chip red">Đã khoá</span>'}</div></div></div>`).join('') : '<div class="card empty">Chưa có ai.</div>';
        box.querySelectorAll('[data-i]').forEach((c) => (c.onclick = () => openUser(j.users[+c.dataset.i], draw)));
        // Bảng phòng: mỗi người một dòng, mỗi phòng một cột. Bấm tên để tick lại quyền.
        const rm = document.getElementById('roommap');
        if (rm) {
          const act = j.users.map((u, i) => [u, i]).filter(([u]) => u.active);
          rm.innerHTML = `<table class="ttable"><thead><tr><th>Người</th><th>Bộ phận</th>${ROOMS.map((r) => `<th title="${esc(r.name)}">${r.ic} ${esc(r.name.replace('Phòng ', ''))}</th>`).join('')}</tr></thead>
            <tbody>${act.map(([u, i]) => `<tr><td><a href="javascript:void 0" data-ri="${i}">${esc(u.name)}</a><div class="small muted">${esc(j.roles[u.role] || u.role)}</div></td><td class="small">${u.role === 'chi' ? 'Tất cả' : esc((u.depts || []).join(', '))}</td>${ROOMS.map((r) => `<td style="text-align:center">${(u.perms || []).includes(r.perm) ? '<b style="color:var(--green)">✓</b>' : '<span class="muted">·</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>
            <p class="small muted" style="margin:8px 0 0">✓ là vào được. Muốn đổi bộ phận, mở hay khoá phòng cho ai thì bấm tên người đó, tick lại rồi lưu. Người đã khoá không hiện ở đây.</p>`;
          rm.querySelectorAll('[data-ri]').forEach((a) => (a.onclick = () => openUser(j.users[+a.dataset.ri], draw)));
        }
      };
      draw().catch((e) => (box.innerHTML = `<div class="msg err">${esc(e.message)}</div>`));
      document.getElementById('add').onclick = () => ADMIN && openUser(null, draw);
      const cf = document.getElementById('cf');
      if (cf) cf.onsubmit = async (e) => {
        e.preventDefault();
        const btn = cf.querySelector('.btn'); btn.disabled = true; btn.textContent = 'Đang kiểm…';
        try { await api('conn', { url: cf.url.value.trim(), key: cf.key.value.trim() }); cf.querySelector('#cmsg').innerHTML = '<div class="msg ok">Đã nối Google. Đang lấy số liệu thật…</div>'; load(true); }
        catch (err) { cf.querySelector('#cmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
        btn.disabled = false; btn.textContent = 'Lưu kết nối';
      };
    },
  };

  // Vận hành – chỉ lưu checklist khi người dùng chủ động tạo. Task OS là bước riêng.
  // Owner-only rehearsal. No API, real booking, staff identifier or shared store.
  const schoolDemo=(()=>{
    const names=['Hà · Điều phối','Minh · Cổng','An · Bếp','Bình · Kho','Vy · Trải nghiệm','Lan · Nhà ăn'];
    const labels=['Lịch khách','Checklist SOP','Bếp & tồn','Task OS','Khu & sự cố','Kết ca'];
    const fresh=()=>({extra:0,day:19,tab:0,done:[0,1,2],owners:[0,1,3,2,5,4,0,1,4,2,1,0],tasks:[3,5],stock:[84,82,95,92,4],issue:true,report:'',closed:false,actual:'',filter:-1});
    let s=fresh();
    const btn=(a,t,on=false)=>'<button class="btn '+(on?'':'ghost')+'" type="button" data-sim="'+a+'">'+esc(t)+'</button>';
    const row=(a,b)=>'<div class="vh-line"><b>'+esc(a)+'</b><div>'+esc(b)+'</div></div>';
    const card=(t,b)=>'<div class="card"><h2>'+esc(t)+'</h2>'+b+'</div>';
    const select=(i)=>'<select aria-label="Người nhận bước '+(i+1)+'" data-person="'+i+'" '+(s.closed?'disabled':'')+'>'+names.map((name,j)=>'<option value="'+j+'" '+(s.owners[i]===j?'selected':'')+'>'+name+'</option>').join('')+'</select>';
    function data(){
      const kids=80+s.extra,n=kids+10,groups=Array.from({length:4},(_,i)=>Math.floor(kids/4)+(i<kids%4?1:0));
      const supplies=[['Áo bà ba',kids],['Bộ gốm',kids],['Vòng tay',n],['Cơm gà',n-4],['Cơm chay',4]];
      const steps=[
        ['B07','17/12','Sale → Điều phối','Nhận lịch và chương trình Nông dân nhí từ cô Mai'],
        ['B08','07:00','Cổng','Xếp 3 xe 35 chỗ tại bãi A, đón '+n+' khách'],
        ['B08','07:15','Kho → Khu chơi','Bàn giao '+kids+' áo, '+kids+' bộ gốm và '+n+' vòng tay'],
        ['GUEST-06','07:20','Bếp','Chốt '+(n-4)+' cơm gà và 4 cơm chay có nhãn riêng'],
        ['B08','07:30','Nhà lá','Chuẩn bị 10 bàn, '+n+' chỗ và nước uống'],
        ['B09','07:40','Khu nước','Xử lý lối trơn, xác nhận rào và người trực trước khi mở khu'],
        ['B08B','07:50','Điều phối','Chốt với cô Mai 4 nhóm gồm '+groups.join(' / ')+' bé'],
        ['B10','08:00','Cổng → Dẫn đoàn','Kiểm đếm '+kids+' bé và 10 người lớn, phát vòng tay'],
        ['B11','08:30','Trạm trải nghiệm','Luân phiên làm nông, vẽ gốm, bắt cá và chăm vật nuôi'],
        ['GUEST-06','10:45','Bếp → Nhà lá','Bàn giao '+n+' suất, đối chiếu 4 suất riêng với cô Mai'],
        ['B12','11:30','Cổng','Điểm danh khi lên xe và xác nhận với giáo viên'],
        ['B13','12:00','Điều phối → Sale','Thu hồi vật tư, nhận bàn giao các khu và ghi phản hồi']
      ];
      return {kids,n,groups,supplies,steps,missing:supplies.filter((x,i)=>s.stock[i]<x[1])};
    }
    function view(){
      const {kids,n,groups,supplies,steps,missing}=data();
      const blocked=missing.length||s.issue||s.done.length!==steps.length;
      const summary=n+' khách · '+kids+' bé · 8 cô · 2 phụ huynh';
      const active=s.day===19;
      const count=s.done.length+'/'+steps.length;
      const head='<div id="vh"><style>#vh [data-sim]{cursor:pointer}#vh select,#vh textarea,#vh input[type=number]{max-width:100%;border:1px solid var(--line);border-radius:10px;padding:9px;font:inherit;color:var(--ink);background:white}#vh progress{width:100%;accent-color:var(--green)}#vh .vh-week{grid-template-columns:repeat(7,minmax(0,1fr))}#vh .vh-week button{font-size:12px}#vh .vh-week b{font-size:16px}</style>'+
       '<div class="vh-row"><a href="#phong-vanhanh">‹ Về lịch thật</a> · GIẢ LẬP · Chỉ quản trị · Tải lại để đặt lại</div>'+
       '<div class="hero room-hero"><div><small>SALE → VẬN HÀNH　 /　 MẪU-1912</small><h2>Trường Mầm non Mây Nhỏ</h2><p>Thứ Bảy, 19/12/2026　08:00 – 11:30</p><b>'+summary+'</b></div></div>'+
       '<div class="vh-row">Không ghi lịch, gửi việc, trừ kho hay tính doanh thu thật. '+btn('reset','Làm lại')+(!s.closed?btn('change',s.extra?'Trở về 80 bé':'Thử Sale báo thêm 5 bé',true):'')+'</div>'+
       '<div class="vh-week">'+Array.from({length:7},(_,i)=>'<button data-sim="day:'+ (14+i)+'" class="'+(s.day===14+i?'sel':'')+'">'+WD[(i+1)%7]+'<b>'+(14+i)+'/12</b><small>'+(i===5?'1 đoàn':'—')+'</small></button>').join('')+'</div>';
      if(!active)return head+card('Ngày '+s.day+'/12 · Chưa có lịch mẫu',btn('day:19','Xem đoàn ngày 19/12',true))+'</div>';
      const tabs='<div class="vh-row">'+labels.map((x,i)=>btn('tab:'+i,x+(i===3?' ('+s.tasks.length+')':''),s.tab===i)).join('')+'</div>';
      const side=card('Tiến độ bàn giao','<b>'+count+' bước</b><progress value="'+s.done.length+'" max="12"></progress>'+
        row('Trạng thái',s.closed?'Đã kết ca':blocked?'Đang chuẩn bị':'Chờ kết ca')+
        (s.extra?'<p class="iss">Sale đổi từ 80 lên 85 bé. Các bước liên quan cần xác nhận lại.</p>':'')+
        (missing.length?btn('tab:2','Thiếu '+missing.length+' loại vật tư'):row('Kho','Đủ theo kế hoạch'))+
        (s.issue?btn('tab:4','1 sự cố cần xử lý'):row('Khu nước','Đã xử lý'))+
        row('Phụ trách',new Set(s.owners).size+' người · '+s.tasks.length+' việc riêng')+btn('tab:1','Mở checklist',true));
      let body='';
      if(s.tab===0)body=card('Sale bàn giao · Đã chốt lịch',
        row('Đầu mối','Cô Mai · Khối Lá, 5–6 tuổi · Sale phụ trách Ngân')+
        row('Nông dân nhí · Nửa ngày',summary+' · 3 xe 35 chỗ · bãi A')+
        row('Chia 4 nhóm','Lúa, Sen, Bưởi, Tre · '+groups.join(' / ')+' bé · mỗi nhóm 2 cô')+
        row('Ăn tại nhà lá · 10:45',(n-4)+' cơm gà và 4 cơm chay. Ghi nhãn và bàn giao suất riêng cho cô Mai.')+
        row('Yêu cầu của trường','Không đăng ảnh nhận diện trẻ. Nếu mưa chuyển vào nhà lá làm gốm và gieo hạt.')+
        btn('tab:2','Xem định lượng bếp'))+
        card('Lịch trình tại Vườn',[['08:00','Đón đoàn tại cổng, điểm danh và thay áo'],['08:30 – 10:30','4 trạm × 30 phút · làm nông, vẽ gốm, bắt cá, chăm vật nuôi'],['10:30','Rửa tay và thay đồ'],['10:45','Ăn trưa tại nhà lá'],['11:30','Bàn giao đoàn tại bãi A']].map(a=>row(...a)).join(''));
      if(s.tab===1||s.tab===3){
        const task=s.tab===3;
        body=card(task?'Task OS · Việc đích danh giả lập':'Checklist từ SOP · '+count,
          '<p>'+(task?'Chỉ những bước đã bấm giao việc mới vào đây.':'Đổi người trực tiếp trên mỗi bước. Chọn Giao việc mẫu nếu cần theo dõi riêng.')+'</p>'+
          '<div class="vh-row">'+btn('filter:-1','Tất cả',s.filter===-1)+names.map((x,i)=>btn('filter:'+i,x,s.filter===i)).join('')+'</div>'+
          (steps.map(([code,time,area,text],i)=>{
            if((task&&!s.tasks.includes(i))||(s.filter!==-1&&s.owners[i]!==s.filter))return '';
            return '<div class="vh-line"><small>'+(task?'VH-MẪU-'+(i+1)+' · ':'')+code+' · '+time+' · '+area+'</small><label class="vh-check"><input type="checkbox" data-step="'+i+'" '+(s.done.includes(i)?'checked ':'')+(s.closed?'disabled':'')+'><span>'+text+'</span></label><div class="vh-row">'+select(i)+(s.tasks.includes(i)?'Đã giao mẫu':s.closed||s.done.includes(i)?'':btn('task:'+i,'Giao việc mẫu'))+'</div></div>';
          }).join('')||'<p>Chưa có việc theo bộ lọc này.</p>'));
      }
      if(s.tab===2)body=card('Bếp · '+n+' suất lúc 10:45',row('Nhà lá · 10 bàn',(n-4)+' cơm gà + 4 cơm chay · An bàn giao cho Lan')+row('Nước uống',n+' phần · đối chiếu theo số người'))+
        card('Kiểm kê trước giờ đón','<p>Điền số có sẵn hoặc bấm bổ sung phần thiếu.</p>'+supplies.map(([name,need],i)=>'<div class="vh-line"><b>'+name+' · cần '+need+'</b><div class="vh-row"><label>Đang có <input type="number" min="0" max="9999" value="'+s.stock[i]+'" data-stock="'+i+'" '+(s.closed?'disabled':'')+'></label>'+(s.stock[i]>=need?'✓ Đủ':btn('add:'+i,'Bổ sung '+(need-s.stock[i]),true))+'</div></div>').join(''));
      if(s.tab===4)body=card('Bàn giao từng khu',steps.map((a,i)=>row(a[1]+' · '+a[2],names[s.owners[i]]+' · '+(s.done.includes(i)?'Đã xác nhận':'Chờ kiểm tra'))).join(''));
      if(s.tab===4)body=card('Sự cố mẫu · Lối vào khu nước',s.issue?'<p>Tạm đóng khu. Chờ làm khô lối đi, đặt biển và kiểm tra lại trước khi đón.</p>'+btn('resolve','Xác nhận đã xử lý mẫu',true):'Đã xử lý · kiểm tra lại bước B09 trong checklist.')+body;
      if(s.tab===5)body=card('Báo cáo bàn giao cho Sale · Giả lập',row('Dự kiến',summary)+row('Tiến độ',count+' bước · '+missing.length+' loại thiếu · '+Number(s.issue)+' sự cố mở')+
        (s.closed?row('Thực tế',s.actual+' khách')+row('Ghi nhận',s.report):blocked?'<p>Hoàn thành checklist, bổ sung vật tư và xử lý sự cố trước khi khóa ca.</p>':'<form class="form" id="simClose"><label>Số khách thực tế<input name="actual" required type="number" min="0" value="'+n+'"></label><label>Ghi chú bàn giao<textarea name="report" required>Đã bàn giao đoàn. Sale liên hệ cô Mai để nhận phản hồi.</textarea></label><button class="btn">Khóa ca mẫu</button></form>'));
      return head+tabs+'<div class="vh-layout"><div>'+side+'</div><div>'+body+'</div></div></div>';
    }
    function bind(){
      const root=document.querySelector('#vh');
      const uncheck=ids=>s.done=s.done.filter(i=>!ids.includes(i));
      root.onclick=e=>{
        const el=e.target.closest('[data-sim]');if(!el)return;
        const [a,b]=el.dataset.sim.split(':'),i=Number(b);
        if(a==='tab'){s.tab=i;s.filter=-1}
        if(a==='day')s.day=i;
        if(a==='reset')s=fresh();
        if(!s.closed){
          if(a==='change'){s.extra=s.extra?0:5;s.day=19;uncheck([1,2,3,4,6,7,9,10,11])}
          if(a==='task'&&!s.tasks.includes(i)){s.tasks.push(i);s.tab=3;s.filter=-1}
          if(a==='add')s.stock[i]=data().supplies[i][1];
          if(a==='resolve')s.issue=false;
        }
        render();
      };
      root.onchange=e=>{
        if(s.closed)return;
        const el=e.target,k=el.dataset;
        if(k.person!==undefined){s.owners[+k.person]=+el.value;uncheck([+k.person])}
        if(k.stock!==undefined){if(!el.value||!el.validity.valid)return render();s.stock[+k.stock]=+el.value;uncheck([2,3,9])}
        if(k.step!==undefined){
          const i=+k.step;
          if(el.checked&&i===5&&s.issue){alert('Xử lý sự cố khu nước trước khi xác nhận B09.');s.tab=4}
          else if(el.checked&&[2,3,9].includes(i)&&data().missing.length){alert('Cần kiểm tra phần thiếu trong Bếp & tồn.');s.tab=2}
          else if(el.checked)s.done.push(i);else uncheck([i]);
        }
        if(k.person!==undefined||k.stock!==undefined||k.step!==undefined)render();
      };
      const form=root.querySelector('#simClose');
      if(form)form.onsubmit=e=>{e.preventDefault();s.actual=form.elements.actual.value;s.report=form.elements.report.value;s.closed=true;render()};
    }
    return {view,bind,reset:()=>{s=fresh()}};
  })();

  const vh = {day:null, tab:'Lịch khách', pick:'', doc:null, seq:0, saving:false};
  const vhIso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const vhSteps = retail => retail ? [
    'Quầy · Q01 · Kiểm kê vé, vòng tay, áo bà ba, nước và dụng cụ đầu ca',
    'Khu đón · Q02 · Kiểm tra lịch đặt, máy quét và bảng chỉ dẫn',
    'Quầy · Q03 · Bàn giao món đặt trước và giờ phục vụ cho bếp',
    'Bếp · GUEST-06 · Đối chiếu định lượng, tồn sẵn và phần thiếu',
    'Khu chơi · Kiểm tra vệ sinh, lối đi và bố trí người trực khu nước',
    'Điều hành · Q04 · Rà các trường hợp đổi vé, sự cố và việc còn treo',
    'Quầy · Q05 · Kiểm tồn thực tế cuối ca và giải thích chênh lệch',
    'Quầy · Q06 · Thu dụng cụ, khóa quầy và bàn giao chìa khóa'
  ] : [
    'Điều hành · B07 · Nhận lịch, đầu mối, chương trình và các yêu cầu từ Sale',
    'Cổng · B08 · Chốt giờ xe, bãi đậu, chia nhóm và người đón',
    'Kho · B08 · Đếm áo, dụng cụ, vật tư theo số nhóm và hoạt động',
    'Bếp · GUEST-06 · Xác nhận suất ăn, giờ phục vụ và suất riêng với đầu mối',
    'Khu ăn · Bàn giao bàn ghế, nước uống và vệ sinh cho người trực',
    'Khu trải nghiệm · Kiểm tra dụng cụ, lối đi, khu nước và phương án mưa',
    'Điều hành · B08B · Xác nhận kế hoạch với trường và chuyển lưu ý cho đúng người',
    'Điều hành · B09 · Đối chiếu ảnh từng khu, người và giờ xác nhận sẵn sàng',
    'Dẫn đoàn · B10 · Điểm danh khi đón, nhận nhóm và phổ biến quy tắc',
    'Điều hành · B11 · Theo dõi chương trình, ghi mã sự cố nếu phát sinh',
    'Cổng · B12 · Đếm người rời, đối chiếu trẻ về sớm, xác nhận với giáo viên',
    'Điều hành · B13 · Thu hồi dụng cụ, bàn giao khu và chuyển kết quả cho Sale'
  ];
  function vhBookings(d){
    return D.events().filter(e=>key(e.d)===key(d)&&e.d&&!/huỷ|hủy|cancel/i.test(e.raw['Giai đoạn']||e.raw['Trạng thái']||''));
  }
  function vhGroups(d){
    const ev=vhBookings(d);
    const groups=ev.filter(e=>e.kind==='doan').map(e=>({id:e.id,title:e.name,ev:[e],retail:false}));
    if(can('lich_le'))groups.push({id:'le:'+vhIso(d),title:'Khách lẻ · '+ddmm(d),ev:ev.filter(e=>e.kind==='le'),retail:true});
    return groups;
  }
  function vhSig(g){
    const rows=g.ev.map(e=>[e.id,e.n,...['Ngày trải nghiệm','Ca','Giờ đến','Giờ rời','Trẻ em','Người lớn','Bé 3-12','Bé dưới 3','Chương trình','Gói','Phần ăn','Món đặt trước','Yêu cầu riêng','Ghi chú','Ghi chú khách','Hoạt động'].map(k=>e.raw[k])]).sort((a,b)=>a[0].localeCompare(b[0]));
    return JSON.stringify(rows).split('').reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261).toString(36);
  }
  function vhBtn(t,a,main=false){return '<button type="button" class="btn '+(main?'':'ghost')+'" data-vh="'+esc(a)+'">'+esc(t)+'</button>';}
  function vhDay(d,n){let x=new Date(d);x.setDate(x.getDate()+n);return x}
  function vhMeals(ev){
    const rows=ev.map(e=>e.raw[e.kind==='le'?'Món đặt trước':'Phần ăn']).filter(Boolean);
    const totals=new Map(),unknown=[];
    rows.flatMap(v=>String(v).split(/[,;\n]/)).map(x=>x.trim()).filter(Boolean).forEach(x=>{
      let m=x.match(/^(.+?)\s*[×x]\s*(\d+)$/i);
      if(m){let k=m[1].trim();totals.set(k,(totals.get(k)||0)+Number(m[2]))}else unknown.push(x);
    });
    return (totals.size?tally([...totals]):'')+(unknown.length?'<div class="iss">Cần chốt số lượng · '+esc(unknown.join(' · '))+'</div>':'')+(rows.length<ev.length?'<p class="muted small">'+(ev.length-rows.length)+' lượt chưa ghi món. Đối chiếu với Sale.</p>':'');
  }
  function vhPlan(){
    const gs=vhGroups(vh.day);
    return gs.find(g=>g.id===vh.pick)||gs[0];
  }
  function vhSource(g){
    return g.ev.map(e=>{
      let r=e.raw;
      return '<div class="vh-line"><button class="vh-link" data-open="'+esc(e.id)+'">'+esc(e.name||e.id)+'</button> · '+esc(peopleTxt(people([e])))+
        '<div class="small">'+esc([e.id.slice(2),r['Ca'],r['Giờ đến'],r['Giờ rời'],r['Phụ trách'],r['Chương trình']||r['Gói'],r['Hoạt động'],r['Phần ăn']||r['Món đặt trước']||'Chưa ghi món'].filter(Boolean).join(' · '))+'</div>'+
        [r['Yêu cầu riêng'],r['Ghi chú khách'],r['Ghi chú']].filter(Boolean).map(s=>'<div class="iss">'+esc(s)+'</div>').join('')+'</div>';
    }).join('')||'<p>Chưa có đơn web. Có thể chuẩn bị quầy cho khách đến trực tiếp.</p>';
  }
  function vhTick(x,i,k,disabled){
    return '<label class="vh-check"><input type="checkbox" data-vht="'+esc(k)+'" data-i="'+i+'" '+(x.done?'checked ':'')+(disabled?'disabled':'')+'><span>'+esc(x.text)+'</span></label>';
  }
  function vhPanel(g){
    if(!g)return '<div class="card">Chưa có lịch được phép xem.</div>';
    const doc=vh.doc,p=doc.plans[g.id],stale=p&&p.sig!==vhSig(g);
    const src='<div class="card"><h2>'+esc(g.title)+'</h2>'+vhSource(g)+'</div>';
    if(!p)return src+'<div class="card"><h2>'+(g.retail?'WF-02 · Q01–Q06':'WF-01 · B07–B13')+'</h2><p>Kiểm tra khu bàn giao và bộ phận trước khi tạo. Chưa phát sinh Task OS.</p>'+vhBtn('Tạo checklist từ SOP','create',true)+'</div>';
    const names=[...new Set(p.items.map(x=>x.uid).filter(Boolean))];
    let body='<div class="card"><h2>Phân công · '+names.length+' người</h2>'+names.map(u=>{
      let other=vhGroups(vh.day).filter(h=>h.id!==g.id&&doc.plans[h.id]?.items.some(x=>x.uid===u));
      return '<div class="vh-line"><b>'+esc(doc.staff[u]||'Cần phân lại')+'</b> · '+p.items.filter(x=>x.uid===u).length+' bước'+(other.length?'<div class="iss">Cũng được xếp ở '+esc(other.map(h=>h.title).join(', '))+'. Kiểm tra giờ giao nhau.</div>':'')+'</div>';
    }).join('')+'<small>Chọn người ngay trên từng bước. Để trống nếu chỉ cần kiểm tra chung.</small></div>';
    if(stale)body+='<div class="card iss">Thông tin Sale đã thay đổi. '+(p.closed?'Hồ sơ đã khóa, cần đối chiếu lại với Sale.':vhBtn('Kiểm lại toàn bộ bước','ack'))+'</div>';
    body+='<div class="card"><h2>Checklist · '+p.items.filter(x=>x.done).length+'/'+p.items.length+'</h2>'+p.items.map((x,i)=>
      '<div class="vh-line">'+vhTick(x,i,g.id,stale||p.closed)+
      '<div class="vh-row">'+(x.uid?esc(doc.staff[x.uid]||'Cần phân lại'):'Chung')+(x.at?' · '+esc(x.at)+' · '+esc(doc.staff[x.by]||'Đã ghi'):'')+
      (x.task?'<button class="vh-link" data-task="'+esc(x.task)+'">'+esc(x.task)+'</button>':!p.closed&&!stale?vhBtn('Phân công','assign:'+i)+(x.uid&&!x.done?vhBtn('Giao Task OS','task:'+i):''):'')+'</div></div>').join('')+'</div>';
    return src+body;
  }
  function vhStock(g){
    if(!g)return '';
    const p=vh.doc.plans[g.id];
    return '<div class="card"><h2>Kiểm kê · '+esc(g.title)+'</h2>'+vhMeals(g.ev)+(p?Object.values(p.stock).map((x,i)=>{
      let delta=+x.end-(+x.start + +x.in - x.out);
      return '<div class="vh-line">'+(p.closed?esc(x.item):vhBtn(x.item,'stock:'+i))+' · Đầu '+x.start+' · Nhập '+x.in+' · Dùng '+x.out+' · Cuối '+x.end+' '+(delta?'<b class="late">Lệch '+delta+'</b>':'✓')+'</div>';
    }).join('')+(p.closed?'':vhBtn('Thêm món / vật tư','stock',true)):'Tạo checklist trong Lịch khách trước khi kiểm kê.')+'</div>';
  }
  // Phòng Vận hành làm lại (chị chốt 18/12): bộ phận Làm vườn + Hoạt náo viên.
  // Lưu web trước ở vanhanh-bang-api.php. Đoàn và khách lẻ lấy từ lịch (Sales OS, Đặt vé web), khung 8 bước từ chotdoan.js.
  const PEOPLE_URL='https://docs.google.com/spreadsheets/d/19M3mFaq-9XAl7w0pP-NCs2-8eGt3DwMtXeCrxiyKX5g/edit';
  const VB_TABS=['Hôm nay','Lịch & chốt đoàn','Khu & sự cố','Điều phối nhân sự','Supply','Thu chi','Kết ca','Thưởng'];
  const vbTabs=()=>VB_TABS.filter(t=>t!=='Thưởng'||S.user?.role==='chi');
  // Tên hiện cho người dùng (chị chốt 18/12: Vận hành = báo cáo khu, điều phối việc, kiểm kho, việc chị Thương giao, lên kế hoạch tổ chức)
  const VB_LABEL={'Khu & sự cố':'Khu vườn','Điều phối nhân sự':'Điều phối việc','Supply':'Kho'};
  // Việc Task OS của Vận hành: bộ phận Điều hành, Vận hành, Chăm vườn, Hoạt náo, hoặc người trong đội; chưa xong
  function vbTeamTasks(){const team=new Set((vb.data?.staff||[]).map(p=>fold(p.name)));
    return D.tasks().filter(t=>!/hoàn thành|đã hủy|đã huỷ/i.test(t['Trạng thái']||'')&&(/điều hành|vận hành|chăm vườn|hoạt náo|làm vườn/i.test(t['Bộ phận']||'')||team.has(fold(t['Người làm']||''))));}
  const vbHuong=t=>/hương/i.test(t['Người giao']||'');
  // Chị dặn 19/12: Vận hành không làm việc vật nuôi; thứ tự: kiểm khu → bàn giao việc → việc của mình → báo cáo, đón đoàn
// Việc hằng ngày của Vận hành = các bước ở tab Hôm nay. Bước 5 là chính việc kết ca nên khoá ca chỉ cần bước 1–4
  const VB_STEP=['B1 Kiểm khu','B2 Bàn giao việc','B3 Công việc hôm nay','B4 Báo cáo','B5 Kết ca'],VB_DAILY=VB_STEP.slice(0,4);
  const VB_GEND=['Đóng khu nước, thu rào, phao về kho','Khoá kho, tắt điện, nước các khu','Dụng cụ làm nông về kho, đếm đủ','Rau thu cho bếp đã cân, ghi vào kết ca'];
  // Kết ca khách lẻ (chị dặn 19/12: kết ca cả đoàn lẫn khách lẻ)
  const VB_LEND=['Đối chiếu khách lẻ đã check-in với danh sách đặt trước','Món đặt trước đã phục vụ đủ, báo bếp phần dư','Quầy chốt doanh thu, bàn giao tiền cho Tài chính','Ghi góp ý, đánh giá của khách lẻ (nếu có) vào chuyện cần chị biết'];
  const VB_TRAM=['Dẫn đoàn','Trạm làm nông','Trạm vẽ gốm','Trạm bắt cá','Trạm vật nuôi','Trạm trò chơi dân gian'];
  // Xếp người theo vai trò trong ngày, không chia nhỏ từng khu (chị dặn 19/12): HNV dẫn nhóm đi các hoạt động
  const VB_ROLE=['Quầy','Bếp','Phụ bếp','HNV cho bé','HNV cho đoàn','Nhân sự workshop','Hướng dẫn','Hỗ trợ','Nhà vệ sinh'];
  // Loại việc đặt người (22/12): thêm livestream, đi trường, làm vườn; loại tự thêm nhớ theo mẫu đã lưu (vb.data.tpl)
  const LO_ROLE=()=>[...new Set(['Livestream','Đi trường','Làm vườn',...VB_ROLE,...Object.keys(vb.data?.tpl||{})])];
  const LO_C=[[/live/i,'#f7b3a4'],[/quầy/i,'#f9cf73'],[/hnv|hoạt náo/i,'#b7dba6'],[/trường/i,'#d9c8f0'],[/vườn/i,'#cfe0ef']],LO_P=['#f4b6d2','#a9dcd6','#e3d0a4','#f5bd94','#c3c9d6'];
  const loColor=x=>{const l=LO_C.find(c=>c[0].test(x));if(l)return l[1];let h=0;for(const c of String(x))h=(h*31+c.charCodeAt(0))>>>0;return LO_P[h%LO_P.length];}; // cùng màu với lichnhansu.php
  const LNS_URL='https://noibo.vuoncuangoai.com/lichnhansu';
  const vb={tab:'Hôm nay',open:'',team:'Tất cả',show:'',supDay:'',form:null,date:'',data:null,err:'',busy:false,sup:null,supErr:'',supLoading:false};
  const vbDate=()=>vh.day||(vh.day=today());
  const vbIso=()=>vhIso(vbDate());
  const vbStamp=x=>x?' · '+x.by+' '+x.at:'';
  const vbVuon=()=>{const z=[...new Set(((S.data.areas||{}).items||[]).map(x=>String(x['Khu vực']||'').trim()).filter(Boolean))];return z.length?z:['Cổng & bãi xe','Vườn rau','Khu nước','Chuồng vật nuôi','Nhà lá'];};
  const vbGardeners=()=>[...new Set(deptPeople(deptInfo('Chăm vườn')).split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean))];
  const vbHnv=()=>(vb.data?.hnv||[]).filter(h=>h.active!==false).map(h=>h.name);
  // Danh sách hoạt náo viên: Vận hành thêm, sửa tên/SĐT/kỹ năng, cho nghỉ hoặc dùng lại (chị dặn 19/12)
  function vbHnvCard(){
    const L=(vb.data?.hnv||[]).slice().sort((a,b)=>(b.active!==false)-(a.active!==false)||String(a.id).localeCompare(String(b.id))),log=vb.data?.hnvLog||[],bad=h=>h.active!==false&&!h.telOk;
    // Chữ đang gõ giữ ở vb.hnvF để trang tự vẽ lại không mất
    const v=(h,k)=>esc((vb.hnvF?.[h.id]||{})[k]??h[k]??''),on=h=>(vb.hnvF?.[h.id]||{}).active??(h.active!==false);
    const row=h=>'<details class="vb-slip" data-hnvrow="'+esc(h.id)+'"'+(vb.hnvOpen===h.id?' open':'')+'><summary class="click"><b>'+esc(h.id)+'</b> · '+esc(h.name)+(h.phone?' · '+esc(h.phone):'')+(bad(h)?' <span class="chip red">'+(h.phone?'số chưa đúng':'chưa có số')+'</span>':'')+(h.skill?' · <span class="muted">'+esc(h.skill)+'</span>':'')+(h.active===false?' <span class="chip">đã nghỉ</span>':'')+'</summary>'+
      '<div class="vb-form"><label>Tên<input data-hf="name" value="'+v(h,'name')+'"></label><label>Số điện thoại (10 số)<input data-hf="phone" inputmode="tel" value="'+v(h,'phone')+'"></label><label>Kỹ năng, ghi chú<input data-hf="skill" value="'+v(h,'skill')+'" placeholder="vẽ gốm, tiếng Anh…"></label><label class="vb-ck2"><input type="checkbox" data-hf="active" '+(on(h)?'checked':'')+'> Đang làm</label><button type="button" class="btn" data-hnvsave="'+esc(h.id)+'">Lưu</button></div></details>';
    const nw={id:'new'},nb=L.filter(bad).length;
    return '<div class="card" id="hnvCard"><h2>Danh sách hoạt náo viên · '+L.filter(h=>h.active!==false).length+' đang làm</h2><p class="small muted">Bấm tên để sửa rồi bấm Lưu. Bản sửa ghi luôn về People OS. Bỏ tích "Đang làm" khi bạn nghỉ.</p>'+
      (nb?'<p class="small" style="color:var(--red);font-weight:700">'+nb+' bạn cần sửa số điện thoại. Số sai thì bạn đó đăng ký ca sẽ bị coi là người mới.</p>':'')+
      (L.length?L.map(row).join(''):'<div class="empty">Chưa có hoạt náo viên.</div>')+
      '<details class="vb-slip"'+(vb.hnvOpen==='new'?' open':'')+' data-hnvrow="new"><summary class="click"><b>＋ Thêm hoạt náo viên</b></summary><div class="vb-form"><label>Tên<input data-hf="name" value="'+v(nw,'name')+'" placeholder="Nguyễn Văn A"></label><label>Số điện thoại (10 số)<input data-hf="phone" inputmode="tel" value="'+v(nw,'phone')+'"></label><label>Kỹ năng, ghi chú<input data-hf="skill" value="'+v(nw,'skill')+'"></label><button type="button" class="btn" data-hnvsave="new">Thêm</button></div></details>'+
      '<details class="vb-slip" data-hnvlog'+(vb.hnvLogOpen?' open':'')+'><summary class="click"><b>Đã sửa gì, ai sửa · '+log.length+'</b></summary>'+(log.length?log.map(x=>'<div class="vh-line"><b>'+esc(x.name)+'</b> <span class="small muted">'+esc(x.id)+' · '+esc(x.by)+' · '+esc(x.at)+'</span><div class="small">'+esc(x.t)+'</div></div>').join(''):'<div class="empty">Chưa có lần sửa nào được ghi.</div>')+'</details></div>';
  }
  async function vbHnvSave(id,box){
    const g=k=>box.querySelector('[data-hf="'+k+'"]'),name=(g('name')?.value||'').trim();
    if(name.length<2){S.toast='Ghi tên hoạt náo viên';toast();g('name')?.focus();return;}
    const body=id==='new'?{op:'hnvAdd',name,phone:g('phone')?.value||'',skill:g('skill')?.value||''}:{op:'hnvEdit',id,name,phone:g('phone')?.value||'',skill:g('skill')?.value||'',active:g('active')?.checked?1:0};
    try{const r=await fetch('chotdoan-api.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF':S.csrf},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw Error(j.error||'Chưa lưu được');
      S.toast=j.warn||(id==='new'?'Đã thêm '+name:j.same?'Chưa có gì thay đổi':'Đã lưu '+name);toast();vb.hnvOpen='';if(vb.hnvF)delete vb.hnvF[id];
      if(window.ChotDoan?.reload)try{window.ChotDoan.reload();}catch(e){}
      await vbLoad(true);}catch(e){S.toast=(S.toastBad = 1, e.message);toast();}
  }
  const vbDayEv=d=>vhBookings(d);
  const vbBooking=e=>e.kind==='doan'?e.raw['Booking ID']:e.raw['Mã đặt chỗ'];
  async function vbLoad(force){
    const iso=vbIso();
    if(vb.busy||(!force&&vb.date===iso&&(vb.data||vb.err)))return;
    vb.busy=true;vb.date=iso;
    try{const r=await fetch('vanhanh-bang-api.php?a=day&date='+iso,{credentials:'same-origin'});const j=await r.json();if(!j.ok)throw Error(j.error||'Chưa lấy được');vb.data=j;vb.err='';}
    catch(e){vb.data=null;vb.err=e.message||'Chưa lấy được dữ liệu Vận hành';}
    finally{vb.busy=false;if(document.getElementById('vh'))render();}
  }
  async function vbSend(a,args){
    if(vb.busy)return;vb.busy=true;
    try{const r=await fetch('vanhanh-bang-api.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF':S.csrf},body:JSON.stringify({a,date:vbIso(),...args})});const j=await r.json();if(!j.ok)throw Error(j.error||'Chưa lưu được');vb.data=j;vb.date=vbIso();return true;}
    catch(e){S.toast=(S.toastBad = 1, e.message);toast();return false;}
    finally{vb.busy=false;render();}
  }
  async function vbSupply(){
    if(vb.sup||vb.supLoading)return;vb.supLoading=true;
    try{const r=await fetch('vanhanh-bang-api.php?a=supply',{credentials:'same-origin'});const j=await r.json();if(!j.ok)throw Error(j.error);vb.sup=j;vb.supErr=j.err||'';}
    catch(e){vb.supErr=e.message||'Chưa đọc được kho';}
    finally{vb.supLoading=false;if(document.getElementById('vh'))render();}
  }
  // Nguyên vật liệu cần cho các lượt khách: món (Phần ăn / Món đặt trước) và hoạt động × sĩ số, theo công thức Product OS
  const vbU=x=>x.su||x.u||'',vbK=x=>x.f||1;
  function vbNeeds(evs,actOnly){
    const s=vb.sup;if(!s)return null;
    const names=Object.entries(s.names||{}).map(([c,n])=>[c,fold(n)]);
    const find=t=>{t=fold(t);if(!t)return '';const hit=names.find(([,n])=>n===t)||names.find(([,n])=>n.length>3&&(t.includes(n)||n.includes(t)));return hit?hit[0]:'';};
    const need={},miss=new Set();
    const add=(code,q)=>(s.bom[code]||[]).forEach(l=>need[l.m]=(need[l.m]||0)+l.q*q);
    evs.forEach(e=>{
      if(!actOnly)dishes([e],e.kind==='le'?'Món đặt trước':'Phần ăn').forEach(([n,q])=>{const c=find(n);c?add(c,q):miss.add(n);});
      if(e.kind==='doan'){const kids=num(e.raw['Trẻ em'])||num(e.raw['Tổng khách']);String(e.raw['Hoạt động']||'').split('·').map(x=>x.trim()).filter(Boolean).forEach(a=>{const c=find(a);if(c)add(c,kids);});}
    });
    // Kho hiện theo kg, lít (sổ ghi g, ml). Món mua trong ngày, đặt ngoài: chỉ báo cần bao nhiêu, không so với kho
    return {rows:Object.entries(need).map(([m,q])=>{const sk=(s.skip||{})[m],mt=s.mats[m]||sk||{name:m,u:''},f=vbK(mt);const have=+(s.qty[m]||0)/f;return {m,name:mt.name,u:vbU(mt),q:q/f,have,fresh:!!sk,short:sk?0:Math.max(0,q/f-have)};}).sort((a,b)=>b.short-a.short||a.name.localeCompare(b.name)),miss:[...miss]};
  }
  const vbQ=n=>(Math.round(n*1000)/1000).toLocaleString('vi-VN',{maximumFractionDigits:3});
  function vbNeedTable(evs,actOnly){
    if(!vb.sup){vbSupply();return '<p class="muted small">'+esc(vb.supErr||'Đang đọc công thức Product OS và kho…')+'</p>';}
    const r=vbNeeds(evs,actOnly);
    return (r.rows.length?'<div class="scroll"><table class="vbt"><thead><tr><th>Nguyên vật liệu</th><th>Cần</th><th>Kho còn</th><th></th></tr></thead><tbody>'+r.rows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+vbQ(x.q)+' '+esc(x.u)+'</td><td>'+(x.fresh?'':vbQ(x.have)+' '+esc(x.u))+'</td><td>'+(x.fresh?'<span class="chip">Mua, đặt trong ngày</span>':x.short>0?'<span class="chip red">Thiếu '+vbQ(x.short)+'</span>':'<span class="chip green">Đủ</span>')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted small">Chưa tính được nguyên vật liệu: món, hoạt động chưa có công thức trong Product OS.</p>')+
      (r.miss.length?'<p class="small muted">Chưa khớp công thức: '+esc(r.miss.join(' · '))+'. Phòng Sản phẩm thêm công thức hoặc Sale ghi đúng tên món.</p>':'');
  }
  function vbCid(e){
    const rows=window.ChotDoan?.state?.rows;if(!rows)return '';
    const nm=fold(e.name),iso=e.d?vhIso(e.d):'';
    const hit=Object.entries(rows).find(([cid,r])=>{const m=r.meta||{};return fold(m.name||'')===nm&&(!m.date||String(m.date).slice(0,10)===iso);})||Object.entries(rows).find(([cid,r])=>{const m=r.meta||{};const n=fold(m.name||'');return n&&(n.includes(nm)||nm.includes(n));});
    return hit?hit[0]:'';
  }
  function vbStage(e){const cid=vbCid(e),r=cid&&window.ChotDoan.state.rows[cid];if(!r)return '';const K=['hd','coc','cb','ngay','ky','tt','csk','rv'],T=['Bước 4 · Cọc: Sale báo cọc','Bước 4 · Cọc: Tài chính nhận cọc','Bước 5 · Chuẩn bị','Bước 6 · Ngày đón','Bước 6 · Cô ký','Bước 7 · Thu đủ','Bước 8 · Chăm sóc','Bước 8 · Cô review'];const i=K.findIndex(k=>!(r[k]&&r[k].done));return i<0?'Xong 8 bước':T[i];}
  const vbIsKid=e=>e.kind==='doan'&&(num(e.raw['Trẻ em'])>0||/trường|mầm non|tiểu học|thcs|mn |th /i.test(e.name));
  const vbTag=e=>e.kind==='le'?'<span class="vb-tag le">👨‍👩‍👧 Khách lẻ</span>':vbIsKid(e)?'<span class="vb-tag doan">🚌 Đoàn trường</span>':'<span class="vb-tag nl">🚌 Đoàn người lớn</span>';
  const vbOff=(name,iso)=>(vb.data?.leaves||[]).some(l=>fold(l.name)===fold(name)&&l.from<=iso&&l.to>=iso);
  function vbWeek(target){
    const d=vbDate(),week=vhDay(d,-((d.getDay()+6)%7));
    return '<div class="vh-week vb-wk">'+Array.from({length:7},(_,i)=>{const day=vhDay(week,i),x=vbDayEv(day),dn=x.filter(y=>y.kind==='doan'),le=x.filter(y=>y.kind==='le'),p=people(le);
      return '<button data-vbday="'+vhIso(day)+'|'+target+'" class="'+(key(day)===key(d)?'sel':'')+'">'+WD[day.getDay()]+'<b>'+ddmm(day)+'</b>'+(dn.length?'<span class="vb-dot doan">🚌 '+dn.length+' đoàn</span>':'')+(le.length?'<span class="vb-dot le">👨‍👩‍👧 '+(p.nl+p.be+p.nho)+'</span>':'')+(!dn.length&&!le.length?'<small>Trống</small>':'')+'</button>';}).join('')+'</div>';
  }
  const vbGroupBtn=e=>{const st=vbStage(e);return '<button class="vb-pick '+(vbIsKid(e)?'doan':'nl')+'" data-vbo="'+esc(e.id)+'"><span>'+vbTag(e)+' <b>'+esc(e.raw['Booking ID']||'')+'</b> · '+esc(e.name)+'<small>'+esc([ddmm(e.d),e.raw['Giờ đến']&&'đến '+e.raw['Giờ đến'],peopleTxt(people([e])),e.raw['Chương trình']].filter(Boolean).join(' · '))+'</small></span>'+(vbKy(e)?'<span class="chip green">✍ Cô đã ký</span> ':'')+(st?'<span class="chip '+(/Chuẩn bị|Ngày đón|Cô ký/.test(st)?'sun':'')+'">'+esc(st)+'</span>':chip(e.status))+'</button>';};
  const vbKy=e=>{const cid=vbCid(e),r=cid&&window.ChotDoan?.state?.rows?.[cid];return !!(r&&r.ky&&r.ky.done);};
  const vbSvc=evs=>{const o={};evs.forEach(e=>{const g=e.raw['Gói'];if(g)o[g]=(o[g]||0)+(e.n||1);});return Object.entries(o).sort((a,b)=>b[1]-a[1]);};
  const vbWalk=evs=>evs.length?'<div class="sec">Danh sách khách · '+evs.length+' đơn</div><div class="vb-le">'+evs.map(e=>'<button class="vb-pick le" data-open="'+esc(e.id)+'"><span>'+vbTag(e)+' <b>'+esc(e.name)+'</b><small>'+esc([e.raw['Mã đặt chỗ'],peopleTxt(people([e])),e.raw['Gói'],e.raw['Món đặt trước']].filter(Boolean).join(' · '))+'</small></span>'+chip(e.status)+'</button>').join('')+'</div>'+'<div class="vb-g2"><div><div class="sec">Dịch vụ, gói (số người)</div>'+tally(vbSvc(evs))+'</div><div><div class="sec">Món đặt trước</div>'+tally(dishes(evs,'Món đặt trước'))+'</div></div>':'<div class="empty">Chưa có khách lẻ đặt trước. Có khách là hiện danh sách khách và dịch vụ, món đã đặt ở đây.</div>';
  function vbDetail(e){
    const r=e.raw,cid=vbCid(e),bid=r['Booking ID']||'';
    if(!window.ChotDoan?.state?.loaded)window.ChotDoan?.reload?.().then(()=>{if(vb.open)render();});
    const m=cid?(window.ChotDoan.state.rows[cid].meta||{}):{};
    const acts=(Array.isArray(m.acts)&&m.acts.length?m.acts.map(a=>typeof a==='string'?a:(a.name||a.n||JSON.stringify(a))):String(r['Hoạt động']||'').split('·')).map(x=>String(x).trim()).filter(Boolean);
    const kids=+m.kids||num(r['Trẻ em']),adults=+m.teachers||num(r['Người lớn']);
    const tasksAll=D.tasks().filter(t=>{const h=fold([t['Công việc'],t['Ghi chú'],t['Mã dự án'],t['Kết quả cần đạt']].join(' '));return (bid&&h.includes(fold(bid)))||h.includes(fold(e.name));});
    // Chị dặn 19/12 13:00: việc của trường ở phòng nào chỉ hiện việc của phòng đó (Vận hành = bộ phận Điều hành)
    const tasks=tasksAll.filter(t=>/Điều hành|Vận hành/.test(t['Bộ phận']||''));
    const inc=D.incidents().filter(x=>{const h=fold((x['Mã booking']||'')+' '+(x['Chuyện gì xảy ra']||''));return (bid&&h.includes(fold(bid)))||h.includes(fold(e.name));});
    const hand=[['Yêu cầu riêng',m.special||r['Yêu cầu riêng']],['Ăn uống riêng (chay, dị ứng)',m.diet],['Ghi chú của Sale',r['Ghi chú']]].filter(x=>x[1]);
    const food=[m.kidMeal&&['Món của bé: '+m.kidMeal,kids],m.adultMeal&&['Suất thầy cô: '+m.adultMeal,adults],+m.parents&&['Suất phụ huynh',+m.parents]].filter(Boolean);
    const boss=S.user.role==='chi'&&vh.doc&&key(vh.day)===key(e.d);
    vh.pick=e.id;
    // Chị dặn 19/12: hồ sơ đoàn chia tab cho dễ nhìn: thông tin đoàn (một box), khung 8 bước, việc chuẩn bị, NVL và nhân công, sự cố
    const T=[['info','Thông tin đoàn'],['khung','Khung chốt đoàn 8 bước'],['prep','Việc cần chuẩn bị'],['bep','Bếp, món ăn'],['nvl','Nguyên vật liệu, nhân công'],['inc','Sự cố · '+inc.length]];
    const tab=T.some(x=>x[0]===vb.dtab)?vb.dtab:'info';
    const row=cid&&window.ChotDoan?.state?.rows?.[cid],cbd=(row&&row.cb&&row.cb.d)||{},hnv=cbd.hnv||[],plan=cbd.plan||{};
    const body={
      info:()=>'<div class="card"><div class="vb-g2"><div><div class="sec">Thông tin đoàn</div>'+kv([['Mã booking',esc(bid)],['Ngày đến',esc(fdate(e.d))],['Giờ',esc([m.from||r['Giờ đến'],m.to||r['Giờ rời']].filter(Boolean).join(' đến '))],['Chương trình',esc(m.prog||r['Chương trình'])],
        ['Sĩ số','<b>'+(kids+adults+(+m.parents||0)||num(r['Tổng khách']))+'</b>'+(kids?' · '+kids+' bé':'')+(adults?' · '+adults+' thầy cô':'')+(+m.parents?' · '+m.parents+' phụ huynh':'')],['Tỉ lệ HNV',kids?'1 HNV / 25 bé → cần '+Math.ceil(kids/25)+' HNV':''],
        ['Cô / thầy liên hệ',esc(m.contact||'')],['Sale phụ trách',esc(m.owner||r['Phụ trách']||'')],['Tình trạng cọc',esc(r['Tình trạng cọc'])]])+
        '<div class="sec">Đoàn yêu cầu gì</div>'+(hand.length?hand.map(x=>'<div class="iss" style="margin-bottom:6px"><b>'+esc(x[0])+':</b> '+esc(x[1])+'</div>').join(''):'<div class="empty">Sale chưa ghi yêu cầu riêng.</div>')+'</div>'+
        '<div><div class="sec">Chương trình tổng quát</div>'+(acts.length?(()=>{/* Duy góp ý 19/12: ở đây chỉ để chương trình tổng quát, hoạt động cụ thể mỗi nhóm có lịch riêng (tab Nguyên vật liệu, nhân công) */
          const FX=/^(đón|chào|khai mạc|ăn|suất|bữa|nghỉ|tổng kết|bế mạc|chơi tự do|tập trung|lên xe|về)/i,tm=a=>(String(a).match(/^\s*(\d{1,2}:\d\d)/)||[])[1]||'',nm=a=>String(a).replace(/^\s*\d{1,2}:\d\d\s*[·\-–:]?\s*/,'');
          const out=[];let st=null;acts.forEach(a=>{if(FX.test(nm(a))){st=null;out.push('<li>'+esc(a)+'</li>');}else if(st){st.n++;st.l.push(nm(a));}else{st={at:tm(a),n:1,l:[nm(a)]};out.push(st);}});
          return '<ol class="vb-acts">'+out.map(x=>typeof x==='string'?x:'<li>'+esc(x.at?x.at+' · ':'')+'<b>Các trạm hoạt động ('+x.n+' trạm)</b><div class="small muted">'+esc(x.l.join(', '))+'. Mỗi nhóm đi theo lịch riêng của hoạt náo viên, không trùng trạm cùng giờ.</div></li>').join('')+'</ol>';})():'<div class="empty">Chưa ghi hoạt động.</div>')+
        '<div class="sec">Món ăn, định lượng</div>'+(food.length?tally(food):'')+(dishes([e],'Phần ăn').length?tally(dishes([e],'Phần ăn')):food.length?'':'<div class="empty">Sale chưa chọn món.</div>')+'</div></div></div>',
      khung:()=>'<div class="card"><p class="small muted">Cùng khung Sale, Tài chính đang dùng. Bấm từng bước để xổ ra, chỉ bấm được phần của Vận hành.</p>'+(cid?'<div data-chotdoan="'+esc(cid)+'"></div>':'<div class="empty">Đoàn chưa vào bước cọc.</div>')+'</div>',
      prep:()=>'<div class="card"><h2>Chuẩn bị đoàn</h2><p class="small muted">Hoạt náo viên và lịch hoạt động, phiếu gửi bếp, nguyên vật liệu, xuất file, checklist chuẩn bị.</p>'+(cid?'<div data-chotdoan="'+esc(cid)+'" data-steps="cb"></div>':'<div class="empty">Đoàn chưa vào bước cọc: Sale tạo phiếu cọc thì phần chuẩn bị hiện ra.</div>')+'</div>'+
        '<div class="card"><h2>Việc Vận hành cho đoàn · '+tasks.length+'</h2>'+list(tasks,taskLi,'Chưa có việc Vận hành nào cho đoàn này.')+(tasksAll.length>tasks.length?'<p class="small muted">Còn '+(tasksAll.length-tasks.length)+' việc của Sale, Tài chính… cho đoàn này, mỗi phòng tự xem ở phòng mình.</p>':'')+'<p><button type="button" class="btn ghost" data-vbgiao="1">＋ Giao việc cho đoàn</button></p></div>',
      // Chị dặn 19/12 13:02: hồ sơ đoàn thiếu bếp + món ăn chuẩn bị
      bep:()=>'<div class="card"><h2>Bếp, món ăn chuẩn bị</h2><p class="small muted">Món Sale đã chốt trong báo giá × sĩ số. Ăn riêng (chay, dị ứng) ghi bên dưới.</p>'+(food.length?tally(food):'')+(dishes([e],'Phần ăn').length?tally(dishes([e],'Phần ăn')):food.length?'':'<div class="empty">Sale chưa chọn món.</div>')+
        (m.diet?'<div class="iss" style="margin-top:8px"><b>Ăn uống riêng:</b> '+esc(m.diet)+'</div>':'')+((Array.isArray(m.menu)?m.menu.length:m.menu)?'<div class="sec">Menu món</div><pre class="cd-bep" style="white-space:pre-wrap">'+esc(Array.isArray(m.menu)?m.menu.join('\n'):String(m.menu))+'</pre>':'')+
        '<p class="small muted">Phiếu gửi bếp (in, gửi Zalo) nằm ở tab Việc cần chuẩn bị › Phiếu gửi bếp.</p><p><button type="button" class="btn ghost" data-vbdtab="prep">Mở phiếu gửi bếp</button></p></div>',
      nvl:()=>'<div class="vb-g2"><div class="card"><h2>Nguyên vật liệu hoạt động</h2><p class="small muted">Cấu phần từng hoạt động trong Product OS × sĩ số, so với kho.</p>'+vbNeedTable([e],1)+'<p><button type="button" class="btn ghost" data-vbsupday="'+vhIso(e.d)+'">Mở kho, cần cho đoàn</button></p></div>'+
        '<div class="card"><h2>Nhân công · '+hnv.length+'/'+(kids?Math.ceil(kids/25):'?')+' hoạt náo viên</h2>'+(hnv.length?'<div class="scroll"><table class="vbt"><thead><tr><th>Mã</th><th>Hoạt náo viên</th><th>Số hoạt động</th></tr></thead><tbody>'+hnv.map(id=>{const h=(window.ChotDoan?.state?.hnv||[]).find(x=>x.id===id)||{};return '<tr><td>'+esc(id)+'</td><td>'+esc(h.name||'')+'</td><td class="num">'+((plan[id]||[]).length||'theo lịch chương trình')+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty">Chưa xếp hoạt náo viên.</div>')+
        '<p class="small muted">Chỉnh hoạt náo viên, lịch từng bạn ở tab Việc cần chuẩn bị › Hoạt náo viên.</p><p><button type="button" class="btn ghost" data-vbdtab="prep">Xếp hoạt náo viên</button> <button type="button" class="btn ghost" data-vbtab="Điều phối nhân sự">Thêm, sửa hoạt náo viên</button></p></div></div>',
      inc:()=>'<div class="card"><h2>Sự cố của đoàn · '+inc.length+'</h2>'+list(inc,incLi,'Chưa có sự cố.')+'<p><button type="button" class="btn" data-vbinc="1">Báo sự cố</button></p></div>'
    }[tab];
    return '<div class="vh-row"><button class="btn ghost" data-vbback="1">‹ Về lịch ngày '+esc(ddmm(e.d))+'</button>'+'</div>'+
      '<div class="card vb-head '+(vbIsKid(e)?'doan':'nl')+'">'+vbTag(e)+'<h2 style="font-size:24px;margin:6px 0 2px">'+esc(m.name||e.name)+'</h2><div class="small muted">'+esc(bid)+' · '+esc(fdate(e.d))+(m.from?' · '+esc(m.from)+(m.to?'–'+m.to:''):r['Giờ đến']?' · đến '+esc(r['Giờ đến']):'')+'</div>'+
      (vbKy(e)?(()=>{const k=window.ChotDoan.state.rows[vbCid(e)].ky;return '<p class="vb-signed">✍ <b>'+esc(k.by||'Cô')+' đã ký biên bản</b> lúc '+esc(k.at||'')+(k.kids?' · xác nhận '+esc(k.kids)+' bé':'')+(k.doc?' · <a href="'+esc(k.doc)+'" target="_blank" rel="noopener">xem ảnh</a>':'')+'</p>';})():'')+(vbStage(e)?'<p style="margin:8px 0 0">Đang ở bước <b>'+esc(vbStage(e))+'</b></p>':'<p class="muted" style="margin:8px 0 0">Đoàn chưa vào bước cọc: Sale tạo phiếu cọc trong hồ sơ khách thì khung 8 bước hiện ra.</p>')+'</div>'+
      '<div class="vb-dtabs">'+T.map(([k,n])=>'<button type="button" class="'+(k===tab?'on':'')+'" data-vbdtab="'+k+'">'+esc(n)+'</button>').join('')+'</div>'+body();
  }
  function vbToday(){
    const d=vbDate(),iso=vbIso(),ev=vbDayEv(d),doan=ev.filter(e=>e.kind==='doan'),le=ev.filter(e=>e.kind==='le'),day=vb.data?.day||{daily:{}};
    const done=VB_DAILY.filter(x=>day.daily[x]).length,items=(S.data.areas||{}).items||[],ar=items.filter(x=>/xử lý|khẩn|theo dõi/i.test(x['Tình trạng']||'')),inc=D.incOpen();
    const off=(vb.data?.staff||[]).filter(p=>vbOff(p.name,iso)),pl=people(le);
    const VC={brand:1,sun:8,amber:8,green:3,red:9,blue:5};
    const stat=(n,l,c,k)=>'<button type="button" class="card vb-stat vc'+(VC[c]||1)+(vb.show===k?' on':'')+'" '+(k?'data-vbshow="'+k+'"':'')+'><b style="color:var(--'+(c||'brand')+')">'+n+'</b><span class="small muted">'+esc(l)+'</span>'+(k?'<small>'+(vb.show===k?'Thu gọn ▲':'Bấm xem ▼')+'</small>':'')+'</button>';
    // Chị dặn 19/12 13:01: bấm ô đoàn hiện các đoàn Sale đã chốt để xử lý
    const chot=D.between(0,30).filter(e=>e.kind==='doan'&&(vbCid(e)||/cọc|chốt|xác nhận/i.test((e.raw['Tình trạng cọc']||'')+' '+(e.status||''))));
    const more=vb.show==='doan'?'<div class="card vb-band doan"><h2>🚌 Đoàn Sale đã chốt, 30 ngày tới · '+chot.length+'</h2>'+(chot.length?chot.map(vbGroupBtn).join(''):'<div class="empty">Chưa có đoàn nào chốt.</div>')+'</div>':vb.show==='khu'?'<div class="card"><h2>Khu cần xử lý · '+ar.length+'</h2>'+(ar.length?ar.map(x=>'<div class="vh-line click" '+(can('vuon_sua')?'data-area="'+esc(x['Operation ID'])+'"':'')+'><b>'+esc(x['Tên hạng mục'])+'</b> '+chip(x['Tình trạng'])+'<div class="small muted">'+esc([x['Khu vực'],x['Vấn đề hiện tại']||x['Ghi chú']].filter(Boolean).join(' · '))+'</div></div>').join(''):'<div class="empty">Khu nào cũng ổn.</div>')+'</div>':
      vb.show==='inc'?'<div class="card"><h2>Sự cố đang mở · '+inc.length+'</h2>'+list(inc,incLi,'Không còn sự cố mở.')+'</div>':
      vb.show==='off'?'<div class="card"><h2>Nghỉ hôm nay · '+off.length+'</h2>'+(off.length?off.map(p=>'<div class="vh-line"><b>'+esc(p.name)+'</b> <span class="small muted">'+esc((p.depts||[]).join(', '))+'</span></div>').join(''):'<div class="empty">Hôm nay không ai nghỉ.</div>')+'</div>':'';
    // Chị dặn 19/12: Hôm nay đi theo thứ tự công việc của Vận hành
    const zones=vbVuon(),kd=day.khu||{},kn=zones.filter(z=>kd[z]).length,kbad=zones.filter(z=>kd[z]&&kd[z].st!=='Ổn').length;
    const st=vb.data?.staff||[],work=st.filter(p=>!vbOff(p.name,iso));
    // Chỉ việc hằng ngày và việc giao tới hạn hoặc trễ; việc trong tuần xem ở trang Việc (chị dặn 30/12)
    const TA=vbTeamTasks(),TT=TA.filter(t=>t['Loại']==='Việc giao'?t._d&&days(t._d)<=0:forToday(t)&&!t._done).sort((a,b)=>vbHuong(b)-vbHuong(a)||(a._d||9e15)-(b._d||9e15)),hg=TT.filter(vbHuong).length;
    const SK=VB_STEP,sDone=SK.slice(0,4).filter(k=>day.daily[k]).length;
    const stepBox=(n,t,sub,btns,body)=>{const k=SK[n-1],ok=!!day.daily[k];return '<div class="card vb-sbox'+(ok?' ok':'')+'"><div class="vb-step" style="margin:0 0 8px"><span>'+(ok?'✓':n)+'</span><div><b>'+esc(t)+'</b><small>'+sub+'</small></div>'+
      '<label class="vb-sdone"><input type="checkbox" data-vbtick="'+esc(k)+'" '+(ok?'checked ':'')+(day.closed?'disabled':'')+'> Xong bước'+(ok?'<small>'+esc(vbStamp(day.daily[k]).replace(/^ · /,''))+'</small>':'')+'</label></div>'+(btns?'<p class="vh-row" style="margin:0">'+btns+'</p>':'')+(body?'<div style="margin-top:10px">'+body+'</div>':'')+'</div>';};
    const step=(n,t,sub,ok)=>'<div class="vb-step'+(ok?' ok':'')+'"><span>'+(ok?'✓':n)+'</span><div><b>'+esc(t)+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div></div>';
    return '<div class="sec">Lịch tuần này: bấm một ngày để xem đoàn, khách lẻ ngày đó</div>'+vbWeek('Hôm nay')+
      '<div class="vb-stats">'+stat(doan.length,'🚌 đoàn · '+peopleTxt(people(doan)),'brand','doan')+stat(pl.nl+pl.be+pl.nho,'👨‍👩‍👧 khách lẻ · '+le.length+' đơn','sun')+stat(SK.filter(k=>day.daily[k]).length+'/5','bước hôm nay đã xong',SK.every(k=>day.daily[k])?'green':'amber')+
        stat(ar.length,'khu cần xử lý',ar.length?'amber':'green','khu')+stat(inc.length,'sự cố đang mở',inc.length?'red':'green','inc')+stat(off.length,'người nghỉ hôm nay',off.length?'amber':'green','off')+'</div>'+more+vhNewCard()+sosCard()+
      // Chị dặn 19/12 10:30: 5 bước, mỗi bước một ô tích "Xong bước"; không liệt kê hết khu, hết nhân viên, bỏ thẻ việc mỗi ngày
      stepBox(1,'Kiểm tình trạng từng khu vực','Đã kiểm '+kn+'/'+zones.length+' khu'+(kbad?' · <b style="color:var(--red)">'+kbad+' khu cần xử lý</b>':''),
        '<button type="button" class="btn" data-vbtab="Khu &amp; sự cố">Vào kiểm khu</button>')+
      stepBox(2,'Bàn giao việc cho nhân sự',work.length+' người đi làm'+(off.length?' · '+off.length+' người nghỉ':'')+(()=>{const O=(vb.data?.orders||[]).filter(o=>o.date===iso&&o.st!=='Huỷ'),miss=O.reduce((a,o)=>a+Math.max(0,o.qty-(o.names||[]).length),0);return O.length?' · '+O.length+' order nhân công'+(miss?' · <b style="color:var(--red)">thiếu '+miss+' người</b>':' đủ người'):'';})(),
        '<button type="button" class="btn" data-vbgiao="1">＋ Giao việc</button><button type="button" class="btn ghost" data-vbtab="Điều phối nhân sự">Đặt người, xếp ca</button>')+
      stepBox(3,'Công việc hôm nay',TT.length+' việc cần làm hôm nay'+(hg?' · '+hg+' việc chị Thương giao':''),
        '',list(TT.slice(0,8),taskLi,'Hôm nay không còn việc nào phải làm.')+(TT.length>8?'<p class="small muted">Còn '+(TT.length-8)+' việc, xem ở trang Việc.</p>':''))+
      (vh.doc&&!vh.doc.boss&&vh.doc.mine?.length?'<div class="card"><h2>Bước được giao cho bạn</h2>'+vh.doc.mine.map(x=>'<div class="vh-line">'+vhTick(x,x.i,x.plan,false)+'</div>').join('')+'</div>':'')+
      stepBox(4,'Báo cáo','Kiểm kê kho, tiếp nhận đoàn và khách lẻ, báo cáo khu '+(day.khuRep?'đã gửi':'chưa gửi'),
        '<button type="button" class="btn" data-vbgo="Supply|check">Kiểm kê kho</button><button type="button" class="btn ghost" data-vbkhurep="1" '+(kn?'':'disabled')+'>Gửi báo cáo khu</button>',
        '<div class="vb-g2"><div class="card vb-band doan" style="margin:0"><h2>🚌 Tiếp nhận đoàn · '+doan.length+'</h2>'+(doan.length?doan.map(vbGroupBtn).join(''):'<div class="empty">Ngày này không có đoàn.</div>')+'</div>'+
        '<div class="card vb-band le" style="margin:0"><h2>👨‍👩‍👧 Khách lẻ · '+peopleTxt(pl)+'</h2>'+vbWalk(le)+'</div></div>')+
      stepBox(5,'Kết ca','Tổng kết ngày cho đoàn và khách lẻ',
        '<button type="button" class="btn" data-vbtab="Kết ca">Vào kết ca</button>'+(day.done?'<span class="vb-ok">✓ Đã báo hoàn thành'+esc(vbStamp(day.done))+'</span>':'<button type="button" class="btn ghost" data-vbdone="1" '+(sDone>=4&&!day.closed?'':'disabled')+'>Báo hoàn thành hôm nay</button>'+(sDone<4?' <span class="small muted">Tích xong bước 1–4 trước</span>':'')));
  }
  function vbLich(){
    if(vb.open){const e=D.events().find(x=>x.id===vb.open);if(e)return vbDetail(e);vb.open='';}
    const d=vbDate(),ev=vbDayEv(d),doan=ev.filter(e=>e.kind==='doan'),le=ev.filter(e=>e.kind==='le');
    const next=D.between(0,30).filter(e=>e.kind==='doan');
    return vbWeek('Lịch & chốt đoàn')+
      '<div class="vb-g2"><div class="card vb-band doan"><h2>🚌 Đoàn ngày '+esc(ddmm(d))+' · '+doan.length+'</h2>'+(doan.length?doan.map(vbGroupBtn).join(''):'<div class="empty">Ngày này chưa có đoàn.</div>')+'</div>'+
      '<div class="card vb-band le"><h2>👨‍👩‍👧 Khách lẻ ngày '+esc(ddmm(d))+' · '+peopleTxt(people(le))+'</h2>'+vbWalk(le)+'</div></div>'+
      '<div class="card"><h2>Đoàn 30 ngày tới · '+next.length+'</h2><p class="small muted">Để biết sắp tới cần chuẩn bị gì. Bấm vào đoàn để mở hồ sơ.</p>'+(next.length?next.map(vbGroupBtn).join(''):'<div class="empty">Chưa có đoàn.</div>')+'</div>'+vbSigned();
  }
  // Bảng biên bản cô ký (chị dặn 18/12): số bé đã xác nhận, cô ký chưa, link ảnh biên bản
  document.addEventListener('chotdoan:changed',()=>{if(/^#phong-vanhanh/.test(location.hash))render();});
  function vbSigned(){
    const CD=window.ChotDoan?.state;if(!CD?.loaded){if(!vb.sgTry){vb.sgTry=1;window.ChotDoan?.reload?.().then(()=>{if(vb.tab==='Lịch & chốt đoàn')render();}).catch(()=>{});}return '';}
    const L=Object.entries(CD.rows||{}).filter(([,r])=>r.coc&&r.coc.done).map(([cid,r])=>({cid,r,m:r.meta||{}})).sort((a,b)=>String(b.m.date||'').localeCompare(String(a.m.date||'')));
    if(!L.length)return '';
    return '<div class="card"><h2>Biên bản cô ký · '+L.filter(x=>x.r.ky&&x.r.ky.done).length+'/'+L.length+'</h2><p class="small muted">Ký xong, ảnh biên bản tự vào tủ hồ sơ của trường và ghi Lịch sử tư vấn ở Customer OS.</p><div class="scroll"><table class="vbt"><thead><tr><th>Đoàn</th><th>Ngày</th><th>Bé dự kiến</th><th>Bé đã xác nhận</th><th>Cô ký</th><th>Ảnh biên bản</th></tr></thead><tbody>'+
      L.map(({cid,r,m})=>{const k=r.ky||{},dn=r.ngay&&r.ngay.done;return '<tr><td><b>'+esc(m.name||cid)+'</b></td><td>'+esc(m.date?ddmm(new Date(m.date)):'')+'</td><td class="num">'+esc(m.kids||'')+'</td><td class="num">'+(k.done?'<b>'+esc(k.kids??'')+'</b>':'')+'</td><td>'+(k.done?'<span class="chip green">✓ '+esc(k.by||'Đã ký')+' · '+esc(k.at||'')+'</span>':dn?'<span class="chip red">Chờ cô ký</span>':'<span class="muted small">Chưa tới ngày đón</span>')+'</td><td>'+(k.doc?'<a href="'+esc(k.doc)+'" target="_blank" rel="noopener">Xem ảnh ↗</a>':'')+'</td></tr>';}).join('')+'</tbody></table></div></div>';
  }
  /* Điều phối việc (chị dặn 28/12): bỏ thẻ việc đang mở, thay bằng lịch tháng ngày nào có ai; Đặt người, Lịch nhân sự hôm nay,
     Xếp theo vai trò thành tab cạnh "Tất cả"; các tab bộ phận dùng cùng một danh sách người và cùng một lịch. */
  const VB_ST=[['Tất cả','Tất cả'],['@dat','Đặt người'],['@ngay','Lịch nhân sự hôm nay'],['@vai','Xếp theo vai trò']];
  const vbHnvRole=r=>/hnv|hoạt náo/i.test(r),vbRole=r=>vbHnvRole(r)?'Hoạt náo viên':r;
  const vbMDay=iso=>(vb.data?.month||{})[iso]||{};
  /** Nghỉ trong ngày: đơn nghỉ hoặc ngày nghỉ cố định trong tuần (People OS). */
  const vbFix=(p,iso)=>String(p.off||'').toUpperCase().split(/[,;\s]+/).includes(['CN','T2','T3','T4','T5','T6','T7'][new Date(iso+'T00:00:00').getDay()]);
  const vbOut=(p,iso)=>vbOff(p.name,iso)?'Nghỉ':vbFix(p,iso)?'Nghỉ cố định':'';
  /** Mọi người Vận hành điều phối, mỗi người một dòng, kèm (các) nhóm: bộ phận gọi như trang Việc, hoạt náo viên, và người chỉ có trong ca là Thời vụ. */
  function vbPool(){
    const st=vb.data?.staff||[],hnv=vbHnv(),P=st.map(p=>({name:p.name,off:p.off,teams:[...new Set((p.depts||[]).map(teamName))]}));
    P.forEach(p=>{if(hnv.some(n=>fold(n)===fold(p.name)))p.teams.push('Hoạt náo viên');if(!p.teams.length)p.teams=['Chưa có bộ phận'];});
    const has=n=>P.some(p=>fold(p.name)===fold(n));
    hnv.forEach(n=>{if(!has(n))P.push({name:n,teams:['Hoạt náo viên']});});
    Object.values(vb.data?.month||{}).forEach(d=>(d.p||[]).forEach(x=>{if(!has(x.n))P.push({name:x.n,teams:[vbHnvRole(x.r)?'Hoạt náo viên':'Thời vụ']});}));
    return P;
  }
  /** Người trong ngày theo vai trò: [[vai trò, [người…]], …], hoạt náo viên lên đầu. */
  function vbByRole(iso,ok){const o={};(vbMDay(iso).p||[]).filter(x=>!ok||ok(x)).forEach(x=>{const k=vbRole(x.r);(o[k]=o[k]||[]).push(x);});
    return Object.entries(o).sort((a,b)=>vbHnvRole(b[0])-vbHnvRole(a[0])||LO_ROLE().indexOf(a[0])-LO_ROLE().indexOf(b[0]));}
  const vbNames=L=>[...new Set(L.map(x=>x.n))];
  const vbCount=(iso,ok)=>vbNames((vbMDay(iso).p||[]).filter(x=>!ok||ok(x))).length;
  /** Tên gọi trong ô lịch: chữ cuối; hai bạn trùng tên gọi thì lấy hai chữ. */
  function vbShort(){const c={};vbPool().forEach(p=>{const k=fold(p.name.trim().split(/\s+/).pop());c[k]=(c[k]||0)+1;});return n=>{const w=n.trim().split(/\s+/);return c[fold(w[w.length-1])]>1?w.slice(-2).join(' '):w[w.length-1];};}
  function vbMonthCard(ok,label){
    const sh=vbShort(),now=vhIso(today()),P=vbPool().filter(p=>!label||p.teams.includes(label));
    return '<div class="card"><h2>Lịch nhân sự'+(label?' · '+esc(label):'')+'</h2><p class="small muted">Mỗi ngày: bao nhiêu người đã xếp, ai làm gì. Gộp cả ca Đặt người, người xếp theo vai trò và hoạt náo viên của đoàn. Bấm vào ngày để xem đủ.</p>'+
      loGrid(k=>{const R=vbByRole(k,ok),n=vbCount(k,ok),lack=label?0:Object.values(vbMDay(k).lack||{}).reduce((a,x)=>a+x,0),off=P.filter(p=>vbOff(p.name,k));
        return {t:n+' người'+(lack?', thiếu '+lack:''),h:(n?'<em class="lo-n">'+n+'<u> người</u></em>':'')+R.slice(0,5).map(([r,L])=>'<span class="lo-r" style="border-color:'+loColor(r)+'"><b>'+esc(r)+':</b> '+esc(vbNames(L).map(sh).join(', '))+'</span>').join('')+(R.length>5?'<span class="lo-r">và '+(R.length-5)+' vai trò nữa</span>':'')+
          (lack?'<span class="lo-r bad"><b>Thiếu '+lack+'</b></span>':'')+(off.length?'<span class="lo-r off"><b>Nghỉ:</b> '+esc(off.map(p=>sh(p.name)).join(', '))+'</span>':'')};},'lo-ns')+'</div>';
  }
  /** Danh sách tổng một ngày: vai trò, hai chấm, tên các bạn. */
  function vbDayCard(ok,label){
    const iso=vbIso(),m=vbMDay(iso),R=vbByRole(iso,ok),P=vbPool().filter(p=>!label||p.teams.includes(label)),busy=new Set((m.p||[]).map(x=>fold(x.n))),off=P.filter(p=>vbOut(p,iso)),free=P.filter(p=>!busy.has(fold(p.name))&&!vbOut(p,iso)),lack=label?[]:Object.entries(m.lack||{}),hold=label&&label!=='Hoạt náo viên'?[]:(m.hold||[]).filter(h=>!label||vbHnvRole(h.r));
    const line=(k,c,h)=>'<div class="lo-d" style="border-color:'+c+'"><b>'+k+'</b><div>'+h+'</div></div>';
    return '<div class="card" id="nsDay"><h2>'+(iso===vhIso(today())?'Hôm nay, ':'')+esc(fdate(vbDate()))+' · '+vbCount(iso,ok)+' người'+(label?' '+esc(label):'')+'</h2>'+
      (R.length?R.map(([r,L])=>line(esc(r)+': '+vbNames(L).length,loColor(r),vbNames(L).map(n=>{const X=L.filter(x=>x.n===n),d=X.map(x=>[x.r!==r?x.r:'',x.f?x.f+(x.t?' đến '+x.t:''):'',x.d].filter(Boolean).join(', ')).filter(Boolean).join(' · ');return '<span class="lo-who"><b>'+esc(n)+'</b>'+(d?' <small>'+esc(d)+'</small>':'')+(vbOff(n,iso)?' <span class="chip red">có đơn nghỉ</span>':'')+'</span>';}).join(''))).join(''):'<div class="empty">Ngày này chưa xếp ai'+(label?' ở '+esc(label):'')+'.</div>')+
      (hold.length?line('Bạn mới chờ gọi: '+hold.length,'#e2a29b',esc(hold.map(h=>h.n+' ('+h.r+')').join(', '))):'')+
      (lack.length?line('Còn thiếu: '+lack.reduce((a,x)=>a+x[1],0),'var(--red)',esc(lack.map(([r,n])=>r+' '+n+' bạn').join(', '))):'')+
      (off.length?line('Nghỉ: '+off.length,'#c9bfb4',esc(off.map(p=>p.name+(vbFix(p,iso)&&!vbOff(p.name,iso)?' (nghỉ cố định)':'')).join(', '))):'')+
      (free.length?line('Chưa xếp việc: '+free.length,'#efe7dc','<span class="muted">'+esc(free.map(p=>p.name).join(', '))+'</span>'):'')+
      '<p class="vh-row" style="margin-bottom:0"><button type="button" class="btn ghost sm" data-vbteam="@dat">Đặt người ngày này</button><button type="button" class="btn ghost sm" data-vbteam="@vai">Xếp theo vai trò</button></p></div>';
  }
  function vbWeekCard(){
    const P=vbPool(),w0=vhDay(vbDate(),-((vbDate().getDay()+6)%7)),days=Array.from({length:7},(_,i)=>vhDay(w0,i)),sel=vbIso(),rows=P.map(p=>({p,c:days.map(x=>{const k=vhIso(x),L=(vbMDay(k).p||[]).filter(y=>fold(y.n)===fold(p.name));return {k,r:[...new Set(L.map(y=>y.r))],o:vbOut(p,k)};})})).filter(x=>x.c.some(y=>y.r.length||y.o));
    return '<div class="card"><h2>Tuần này · ai làm ngày nào</h2>'+(rows.length?'<div class="scroll"><table class="vbt"><thead><tr><th>Người</th>'+days.map(x=>'<th'+(vhIso(x)===sel?' style="color:var(--brand)"':'')+'>'+WD[x.getDay()]+' '+ddmm(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(({p,c})=>'<tr><td><b>'+esc(p.name)+'</b><div class="small muted">'+esc(p.teams.join(', '))+'</div></td>'+c.map(y=>'<td>'+y.r.map(r=>'<span class="lo-t" style="background:'+loColor(r)+'">'+esc(r)+'</span>').join(' ')+(y.o?'<span class="chip red">'+esc(y.o)+'</span>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<div class="empty">Tuần này chưa xếp ai và chưa ai nghỉ.</div>')+'</div>';
  }
  function vbPeopleCard(P,label){const iso=vbIso();
    return '<div class="card"><h2>'+esc(label||'Nhân sự')+' · '+P.length+' người</h2><div class="scroll"><table class="vbt"><thead><tr><th>Tên</th><th>Bộ phận</th><th>'+esc(ddmm(vbDate()))+'</th></tr></thead><tbody>'+P.map(p=>{const L=[...new Set((vbMDay(iso).p||[]).filter(x=>fold(x.n)===fold(p.name)).map(x=>x.r))],o=vbOut(p,iso);return '<tr><td>'+esc(p.name)+'</td><td>'+esc(p.teams.join(', '))+'</td><td>'+(o?'<span class="chip red">'+esc(o)+'</span> ':'')+(L.length?'<span class="chip green">'+esc(L.join(', '))+'</span>':o?'':'<span class="chip">Chưa xếp</span>')+'</td></tr>';}).join('')+'</tbody></table></div></div>';}
  function vbRoleCard(){
    const iso=vbIso(),day=vb.data?.day||{slot:{}},zones=[...new Set([...VB_ROLE,...Object.keys(day.slot||{}).filter(z=>(day.slot[z]||[]).length)])],placed=new Set(zones.flatMap(z=>day.slot[z]||[])),free=vbPool().filter(p=>!placed.has(p.name)&&!vbOut(p,iso));
    return '<div class="card"><h2>Xếp người theo vai trò · '+esc(fdate(vbDate()))+'</h2><div class="vb-map">'+zones.map(z=>'<div class="vb-zone '+((day.slot[z]||[]).length?'ok':'')+'"><b>'+esc(z)+' <button type="button" class="btn ghost" style="padding:0 8px;min-height:0;font-size:12px" aria-label="Xếp người làm '+esc(z)+'" data-vbzone="'+esc(z)+'">＋</button></b><div>'+((day.slot[z]||[]).map(n=>'<span class="vb-person">'+esc(n)+'<button type="button" aria-label="Bỏ '+esc(n)+'" data-vbun="'+esc(z)+'|'+esc(n)+'">×</button></span>').join('')||'<small class="muted">Chưa có ai</small>')+'</div></div>').join('')+'</div>'+
      '<div class="vb-form"><label>Người<input id="vbP" list="vbPL" placeholder="Gõ tên hoặc chọn" autocomplete="off"><datalist id="vbPL">'+free.map(p=>'<option value="'+esc(p.name)+'">'+esc(p.teams.join(', '))+'</option>').join('')+'</datalist></label><label>Làm<select id="vbZ">'+zones.map(z=>'<option>'+esc(z)+'</option>').join('')+'</select></label><button type="button" class="btn" data-vbplace="1">Xếp</button></div>'+
      (free.length?'<p class="small muted" style="margin:6px 0 0">Chưa xếp (bấm để chọn): '+free.map(p=>'<button type="button" class="chip" style="cursor:pointer;border:0" data-vbpick="'+esc(p.name)+'">'+esc(p.name)+'</button>').join(' ')+'</p>':'')+
      '<p class="small muted" style="margin:6px 0 0">Xếp theo ngày đang xem. Bấm ＋ ở vai trò, chọn hoặc gõ tên (người ngoài danh sách cũng được), rồi bấm Xếp. Người nghỉ ngày đó không có trong gợi ý.</p></div>';
  }
  function vbStaff(){
    const P=vbPool(),all=P.flatMap(p=>p.teams),teams=['Hoạt náo viên',...teamSort([...new Set(all)].filter(t=>t!=='Hoạt náo viên'))];
    if(!VB_ST.some(([k])=>k===vb.team)&&!teams.includes(vb.team))vb.team='Tất cả';
    const t=vb.team,hold=new Set((vb.data?.orders||[]).filter(o=>o.st!=='Huỷ'&&o.date>=vhIso(today())).flatMap(o=>(o.reg||[]).filter(r=>r.st==='hold').map(r=>r.p))).size;
    const bar='<div class="vb-tabs vb-ks vb-st" role="tablist">'+[...VB_ST,...teams.map(x=>[x,x])].map(([k,l])=>{const n=k==='@dat'?hold:k[0]==='@'||k==='Tất cả'?0:P.filter(p=>p.teams.includes(k)).length;return '<button type="button" role="tab" aria-selected="'+(k===t)+'" class="'+(k===t?'on':'')+'" data-vbteam="'+esc(k)+'">'+esc(l)+(n?' <i>'+n+'</i>':'')+'</button>';}).join('')+'</div>';
    if(t==='@dat')return bar+vbOrderCard();
    if(t==='@ngay')return bar+vbDayCard()+vbWeekCard();
    if(t==='@vai')return bar+vbRoleCard();
    const links='<div class="vh-row"><a class="btn ghost" href="'+PEOPLE_URL+'" target="_blank" rel="noopener">Mở People OS</a><a class="btn ghost" href="#nghi">Lịch nghỉ</a></div>';
    if(t==='Tất cả')return bar+vbMonthCard()+vbDayCard()+vbPeopleCard(P)+vbCampCard()+links;
    const team=P.filter(p=>p.teams.includes(t)),set=new Set(team.map(p=>fold(p.name))),ok=x=>set.has(fold(x.n));
    return bar+(t==='Hoạt náo viên'?vbHnvCard():'')+vbMonthCard(ok,t)+vbDayCard(ok,t)+vbPeopleCard(team,t)+links;
  }
  // Đặt người (order nhân công 19/12, làm lại 22/12): lịch tháng, đặt cần mấy người kèm lương, thưởng, hỗ trợ, yêu cầu, link train.
  // Mở đăng ký thì ca hiện ở /lichnhansu cho các bạn tự đăng ký (app/dangkyca.php). Xếp tên vào ca là tự vào ô vai trò của ngày.
  const loTaken=o=>(o.names||[]).length+(o.reg||[]).filter(r=>r.st==='hold').length;
  /** Lưới một tháng; cell(iso) trả {h: nội dung ô, t: lời đọc cho trình đọc màn hình}. */
  function loGrid(cell,cls){
    const cur=vbDate(),y=cur.getFullYear(),m=cur.getMonth(),lead=(new Date(y,m,1).getDay()+6)%7,len=new Date(y,m+1,0).getDate(),now=vhIso(today()),sel=vbIso();
    let c='';
    for(let i=0;i<Math.ceil((lead+len)/7)*7;i++){const n=i-lead+1;if(n<1||n>len){c+='<span class="lo-c out"></span>';continue;}
      const k=vhIso(new Date(y,m,n)),x=cell(k);
      c+='<button type="button" class="lo-c'+(k===sel?' sel':'')+(k<now?' old':'')+(k===now?' now':'')+'" data-logo="'+k+'" aria-label="Ngày '+n+', '+esc(x.t)+'"><b>'+n+'</b>'+x.h+'</button>';}
    return '<div class="lo-cal '+(cls||'')+'"><div class="lo-h"><button type="button" data-lomv="-1" aria-label="Tháng trước">‹</button><b>Tháng '+(m+1)+'/'+y+'</b><button type="button" data-lomv="1" aria-label="Tháng sau">›</button></div><div class="lo-g">'+['T2','T3','T4','T5','T6','T7','CN'].map(t=>'<span class="lo-w">'+t+'</span>').join('')+c+'</div></div>';
  }
  const loCal=all=>loGrid(k=>{const L=all.filter(o=>o.date===k);return {t:L.length+' ca',h:L.map(o=>{const f=o.qty-loTaken(o);return '<span class="lo-e'+(f>0?'':' no')+'" style="background:'+loColor(o.role)+'"><span>'+esc(o.role)+'</span><i>'+(f>0?'thiếu '+f:'đủ')+'</i></span>';}).join('')};});
  function loForm(f,o){
    const doan=vbDayEv(vbDate()).filter(e=>e.kind==='doan').map(e=>e.name||''),v=k=>esc(f[k]??''),ta=(k,l,ph)=>'<label class="w2">'+l+'<textarea data-lf="'+k+'" rows="3" placeholder="'+ph+'">'+v(k)+'</textarea></label>';
    return '<div class="vb-form lo-f" data-loform="'+(o?esc(o.id):'')+'">'+
      (o?'':'<label>Loại việc<select data-lf="role" id="loR">'+LO_ROLE().map(r=>'<option'+(f.role===r?' selected':'')+'>'+esc(r)+'</option>').join('')+'<option value="+"'+(f.role==='+'?' selected':'')+'>＋ Loại việc khác</option></select></label>'+
        (f.role==='+'?'<label>Tên loại việc mới<input data-lf="newRole" maxlength="30" placeholder="Chụp ảnh, giữ xe…" value="'+v('newRole')+'"></label>':''))+
      '<label>Tên ca<input data-lf="title" maxlength="80" placeholder="Để trống thì lấy loại việc" value="'+v('title')+'"></label>'+
      '<label>Cần mấy bạn<input data-lf="qty" type="number" min="1" max="50" inputmode="numeric" value="'+esc(f.qty||1)+'"></label>'+
      '<label>Từ giờ<input data-lf="from" type="time" value="'+esc(f.from||'07:30')+'"></label><label>Đến giờ<input data-lf="to" type="time" value="'+esc(f.to||'16:00')+'"></label>'+
      '<label>Lương (đồng)<input data-lf="amt" inputmode="numeric" placeholder="250.000" value="'+(+f.amt?num(f.amt).toLocaleString('vi-VN'):'')+'"></label><label>Tính theo<select data-lf="unit"><option'+(f.unit==='giờ'?'':' selected')+'>buổi</option><option'+(f.unit==='giờ'?' selected':'')+'>giờ</option></select></label>'+
      ta('job','Miêu tả công việc','Bạn đó làm gì trong ca')+ta('req','Yêu cầu, mỗi dòng một ý','Mang giày thể thao, có mặt trước 15 phút…')+ta('bonus','Thưởng, mỗi dòng một ý','Thưởng theo đơn chốt…')+ta('perks','Quyền lợi, hỗ trợ, mỗi dòng một ý','Cơm trưa, xe đưa đón, áo vườn…')+
      '<label class="w4">Link train (hiện sau khi bạn đó nhận ca)<input data-lf="train" type="url" inputmode="url" placeholder="https://" value="'+v('train')+'"></label>'+
      '<label>Cho đoàn (chỉ nội bộ thấy)<input data-lf="doan" list="loDL" placeholder="Để trống nếu cả ngày" value="'+v('doan')+'"></label><datalist id="loDL">'+doan.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist><label>Ghi chú nội bộ<input data-lf="note" value="'+v('note')+'"></label>'+
      '<label class="lo-ck w4"><input type="checkbox" data-lf="open"'+(f.open===false?'':' checked')+'><span>Mở đăng ký ở trang lichnhansu<small class="muted">Bỏ tích thì chỉ Vận hành tự xếp người, các bạn không thấy ca này.</small></span></label>'+
      '<button type="button" class="btn" data-losave="1">'+(o?'Lưu ca':'Đặt người')+'</button>'+(o?'<button type="button" class="btn ghost" data-loedit="">Thôi</button>':'')+'</div>';
  }
  // Chị báo 24/12: phải thấy lịch của các bạn đã nhận ca. Bảng 14 ngày tới: ngày nào, ca nào, ai làm (bạn mới chưa gọi xác nhận ghi riêng).
  function loRoster(all){
    const now=vhIso(today()),end=vhIso(vhDay(today(),13)),L=all.filter(o=>o.date>=now&&o.date<=end&&((o.names||[]).length||(o.reg||[]).some(r=>r.st==='hold'))).sort((a,b)=>(a.date+(a.from||'')).localeCompare(b.date+(b.from||'')));
    const ppl=new Set();L.forEach(o=>(o.names||[]).forEach(n=>ppl.add(n)));
    const wd=k=>{const d=new Date(k+'T00:00:00');return WD[d.getDay()]+' '+k.slice(8,10)+'/'+k.slice(5,7);};
    const rows=L.map(o=>{const ok=o.names||[],hold=(o.reg||[]).filter(r=>r.st==='hold').map(r=>r.sys||r.n);
      return '<tr><td><button type="button" class="btn ghost sm" data-logo="'+esc(o.date)+'">'+esc(wd(o.date))+'</button></td><td><b>'+esc(o.title||o.role)+'</b><div class="small muted">'+esc(o.from?o.from+(o.to?'–'+o.to:''):'')+(o.doan?' · '+esc(o.doan):'')+'</div></td>'+
        '<td>'+(ok.map(n=>'<span class="chip green">'+esc(n)+'</span>').join(' ')||'<span class="small muted">chưa ai</span>')+(hold.length?' '+hold.map(n=>'<span class="chip red">'+esc(n)+' · chờ gọi</span>').join(' '):'')+'</td><td class="num">'+ok.length+'/'+o.qty+'</td></tr>';}).join('');
    return '<details class="vb-slip"'+(vb.loRos===false?'':' open')+' data-loros="1"><summary class="click"><b>📋 Lịch các bạn đã nhận ca · 14 ngày tới</b> · '+L.length+' ca · '+ppl.size+' người</summary>'+
      (L.length?'<div class="scroll"><table class="vbt"><thead><tr><th>Ngày</th><th>Ca</th><th>Ai làm</th><th class="num">Đủ</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="empty">14 ngày tới chưa có bạn nào nhận ca.</div>')+'</details>';
  }
  document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.loros)vb.loRos=d.open;},true);
  function vbOrderCard(){
    const iso=vbIso(),all=(vb.data?.orders||[]).filter(o=>o.st!=='Huỷ'),day=all.filter(o=>o.date===iso),past=iso<vhIso(today());
    const st=vb.data?.staff||[],hnv=vbHnv(),pool=[...new Set([...hnv,...st.map(p=>p.name)])].filter(n=>!vbOff(n,iso));
    const holds=[];all.filter(o=>o.date>=vhIso(today())).forEach(o=>(o.reg||[]).forEach(r=>{if(r.st==='hold')holds.push([o,r]);}));
    const tel=p=>'<a href="tel:'+esc(p)+'">'+esc(p)+'</a> · <a href="https://zalo.me/'+esc(p)+'" target="_blank" rel="noopener">Zalo</a>';
    const card=o=>{const reg=o.reg||[],n=loTaken(o),full=n>=o.qty,id=esc(o.id);
      if(vb.loEdit===o.id)return '<div class="vb-slip" style="padding:10px 12px"><b>Sửa ca '+esc(o.title||o.role)+'</b>'+loForm(vb.loE||o,o)+'</div>';
      const row=(nm,r)=>'<div class="lo-p"><span><b>'+esc(nm)+'</b> '+(r?tel(r.p)+(r.st==='hold'?' <span class="chip red">Bạn mới'+(r.code?' '+esc(r.code):'')+', gọi xác nhận</span>':r.st==='wait'?' <span class="chip">Đang chờ chỗ</span>':o.train?' <span class="chip '+(r.tr?'green">Đã xem train':'amber">Chưa xem train')+'</span>':''):'<span class="small muted">Vận hành xếp</span>')+'</span><span class="vh-row" style="gap:6px">'+
        (r&&r.st==='hold'?'<button type="button" class="btn sm" data-loreg="'+id+'|'+esc(r.p)+'|nhan">Nhận</button>':'')+
        (r?'<button type="button" class="btn ghost sm" data-loreg="'+id+'|'+esc(r.p)+'|bo">Bỏ</button>':'<button type="button" class="btn ghost sm" data-lorm="'+id+'|'+esc(nm)+'">Bỏ</button>')+'</span></div>';
      return '<div class="vb-slip" style="padding:10px 12px;border-left:6px solid '+loColor(o.role)+'"><div class="vh-row" style="justify-content:space-between;gap:8px"><div><b>'+esc(o.title||o.role)+'</b> <span class="chip '+(full?'green':'red')+'">'+n+'/'+o.qty+(full?' đủ người':' còn thiếu '+(o.qty-n))+'</span> '+(o.open?(o.lock?'<span class="chip amber">Đã khoá đăng ký</span>':'<span class="chip blue">Đang mở đăng ký</span>'):'<span class="chip">Chỉ nội bộ</span>')+
        '<div class="small muted">'+esc(o.role)+(o.from?' · '+esc(o.from)+(o.to?' đến '+esc(o.to):''):'')+(+o.amt?' · '+money(o.amt)+' mỗi '+esc(o.unit||'buổi'):'')+(o.doan?' · cho '+esc(o.doan):'')+(o.note?' · '+esc(o.note):'')+' · '+esc(o.by||'')+'</div></div>'+
        '<div class="vh-row" style="gap:6px"><button type="button" class="btn ghost sm" data-loedit="'+id+'">Sửa</button>'+(o.open?'<button type="button" class="btn ghost sm" data-lolock="'+id+'|'+(o.lock?0:1)+'">'+(o.lock?'Mở lại':'Khoá đăng ký')+'</button>':'')+'<button type="button" class="btn ghost sm" data-lox="'+id+'">Huỷ ca</button></div></div>'+
        (o.names||[]).map(x=>row(x,reg.find(r=>r.st==='ok'&&r.sys===x))).join('')+reg.filter(r=>r.st!=='ok').map(r=>row(r.sys||r.n,r)).join('')+
        (full?'':'<div class="vh-row" style="gap:6px;margin-top:8px"><input id="loN-'+id+'" class="lo-in" list="loPL" placeholder="Tự xếp: gõ hoặc chọn tên" style="min-width:160px;flex:1;max-width:320px"><button type="button" class="btn sm" data-loadd="'+id+'">Xếp</button></div>')+'</div>';};
    const f=vb.lo||{role:LO_ROLE()[0],...((vb.data?.tpl||{})[LO_ROLE()[0]]||{})};
    return '<div class="card" id="loCard"><div class="vh-row" style="justify-content:space-between"><h2 style="margin:0">🧑‍🌾 Đặt người</h2><div class="vh-row" style="gap:6px"><button type="button" class="btn ghost sm" data-locopy="1">Chép link gửi các bạn</button><a class="btn ghost sm" href="lichnhansu.php" target="_blank" rel="noopener">Xem trang đăng ký</a></div></div>'+
      '<p class="small muted">Bấm vào ngày rồi đặt cần mấy bạn. Ca mở đăng ký hiện ở '+LNS_URL.replace('https://','')+', ai đăng ký trước được trước.</p>'+
      (holds.length?'<div class="vb-box" style="border-color:#e2a29b;background:#fff6f5"><b>'+new Set(holds.map(([,r])=>r.p)).size+' bạn mới chờ gọi xác nhận</b>'+holds.map(([o,r])=>'<div class="lo-p"><span><b>'+esc(r.sys||r.n)+'</b> '+tel(r.p)+' <span class="small muted">'+esc(o.title||o.role)+', '+o.date.slice(8,10)+'/'+o.date.slice(5,7)+'</span></span><button type="button" class="btn ghost sm" data-logo="'+esc(o.date)+'">Mở ngày</button></div>').join('')+'</div>':'')+
      '<datalist id="loPL">'+pool.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+loCal(all)+loRoster(all)+
      '<div class="sec">'+esc(fdate(vbDate()))+'</div>'+(day.length?day.map(card).join(''):'<div class="empty">Ngày này chưa đặt người.</div>')+
      (past?'':'<details class="vb-slip"'+(vb.loOpen?' open':'')+' data-lonew="1"><summary class="click"><b>＋ Đặt người cho '+esc(fdate(vbDate()))+'</b></summary>'+loForm(f)+'</details>')+'</div>';
  }
  // Thưởng Vận hành (chị dặn 19/12): 1% doanh thu mỗi đoàn tới thành công, ghi People OS › Khoản trả thêm; chị ghi thêm thưởng, bonus
  function vbBonLoad(force){
    if(vb.bonLoading||(!force&&vb.bon&&Date.now()-(vb.bonAt||0)<120000))return vb.bon;
    vb.bonLoading=true;vb.bonAt=Date.now();
    fetch('chotdoan-api.php?op=vhbonus',{credentials:'same-origin'}).then(r=>r.json()).then(j=>{vb.bon=j.ok?j:{err:j.error||'Chưa lấy được'};}).catch(e=>{vb.bon={err:e.message};}).finally(()=>{vb.bonLoading=false;if(document.getElementById('vh'))render();});
    return vb.bon;
  }
  const vbM=n=>{n=+n||0;return n>=1e9?(n/1e9).toLocaleString('vi-VN',{maximumFractionDigits:1})+' tỷ':n>=1e6?(n/1e6).toLocaleString('vi-VN',{maximumFractionDigits:1})+' tr':Math.round(n).toLocaleString('vi-VN')+'đ';};
  // Chị dặn 23/12: không để ở Hôm nay; tab Thưởng chỉ chị thấy, Vận hành xem phần của mình ở Phòng Nhân sự › Của tôi (my.vhb)
  function vbBonusMini(){
    const B=vbBonLoad();if(!B||B.err)return '';
    const ym=vbIso().slice(0,7),mon=(B.done||[]).filter(x=>String(x.at||x.date).slice(0,7)===ym),got=mon.reduce((a,x)=>a+x.amt,0),soon=(B.soon||[]).reduce((a,x)=>a+x.amt,0);
    return '<div class="card" style="border:2px solid #cfe3c4;background:#f6fbf2"><div style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between"><h2 style="margin:0">💵 Thưởng Quản lý vận hành '+(B.cfg.rate||1)+'% mỗi đoàn chạy đủ chương trình</h2>'+'</div>'+
      '<p style="margin:8px 0 0">Tháng này: <b>'+mon.length+' đoàn</b> · thưởng <b>'+vbM(got)+'</b>'+((B.soon||[]).length?' · sắp có <b>'+vbM(soon)+'</b> từ '+B.soon.length+' đoàn đã cọc':'')+(B.cfg.name?' · người nhận: '+esc(B.cfg.name):' · <span style="color:var(--red)">chị chưa chọn người nhận</span>')+'</p></div>';
  }
  // Chị chốt 22/12: Quản lý vận hành 1% khi đoàn chạy đủ chương trình; hoạt náo viên 1% khi cô khen (chị tích), chia đều. Người nhận thưởng không thấy điểm cô chấm: máy chủ đã bỏ trước khi gửi về.
  function vbBonusMonths(B){
    const L=(B.done||[]).filter(x=>!x.test),T=(B.done||[]).filter(x=>x.test),by={};L.forEach(x=>{const k=String(x.at||x.date).slice(0,7);(by[k]=by[k]||[]).push(x);});
    const dd=x=>x.date?x.date.slice(8,10)+'/'+x.date.slice(5,7):'';
    const ST=B.chi?{dat:['green','Đạt · chờ chị duyệt'],giu:['red','Tạm giữ'],cho:['amber','Chờ cô đánh giá']}:{dat:['amber','Chờ chị duyệt'],giu:['amber','Chờ chị duyệt'],cho:['amber','Chờ chị duyệt']},PAY={du:'Trả đủ',nua:'Trả một nửa',khong:'Không trả'};
    const row=x=>{const g=x.g||{st:'cho'},d=x.dec||{},paid=x.pt||d.pt,mul={du:1,nua:.5,khong:0}[d.pay||(g.st==='dat'?'du':'')];
      const pick=B.chi&&!paid&&g.st!=='cho'?'<div class="vh-row" style="gap:4px;flex-wrap:wrap"><select data-vbbpay="'+esc(x.key)+'">'+(g.st==='giu'&&!d.pay?'<option value="">Chị chọn…</option>':'')+Object.entries(PAY).map(([k,l])=>'<option value="'+k+'"'+((d.pay||(g.st==='dat'?'du':''))===k?' selected':'')+'>'+l+'</option>').join('')+'</select><input data-vbbwhy="'+esc(x.key)+'" placeholder="Lý do (khi không trả đủ)" value="'+esc(d.why||'')+'" style="min-width:140px"><label style="display:flex;gap:8px;align-items:center;min-height:36px;white-space:nowrap"><input type="checkbox" style="width:20px;height:20px;min-height:0;flex:none" data-vbbkh="'+esc(x.key)+'"'+(x.kh?' checked':'')+'> Cô khen hoạt náo viên</label><button type="button" class="btn ghost sm" data-vbbdec="'+esc(x.key)+'">Lưu</button></div>':(d.pay?esc(PAY[d.pay])+(d.why?'<div class="small muted">'+esc(d.why)+'</div>':''):'');
      return '<tr><td style="min-width:130px"><b>'+esc(x.name)+'</b><div class="small muted">'+esc(dd(x))+((x.hnvN||[]).length?' · '+esc(x.hnvN.join(', ')):' · chưa gán hoạt náo viên')+'</div></td><td class="num">'+vbM(x.rev)+'</td><td class="num"><b>'+(mul===undefined?vbM(x.amt):vbM(x.amt*mul))+'</b></td>'+(B.chi?'<td class="num">'+(x.kh?'<b>'+vbM(x.amtH)+'</b><div class="small muted">'+((x.hnv||[]).length?'chia '+x.hnv.length+' bạn':'chưa gán bạn nào')+'</div>':'<span class="small muted">chưa có</span>')+'</td>':'')+
        '<td>'+(g.s!=null?'<b>'+g.s+'★</b> ':'')+'<span class="chip '+ST[g.st][0]+'">'+ST[g.st][1]+'</span>'+(g.st==='giu'?'<div class="small" style="color:var(--red)">'+esc(g.why)+'</div>':'')+'</td>'+(B.chi?'<td>'+pick+'</td>':'')+'<td>'+(paid?'<span class="chip green">'+esc(paid)+'</span>':'<span class="small muted">chưa ghi</span>')+'</td></tr>';};
    const months=Object.keys(by).sort().reverse();
    return (months.length?months.map(ym=>{const a=by[ym],done=(B.months||{})[ym],cho=a.filter(x=>(x.g||{}).st==='cho'&&!x.pt).length,giu=a.filter(x=>(x.g||{}).st==='giu'&&!(x.dec||{}).pay&&!x.pt).length,todo=a.filter(x=>!x.pt&&!(x.dec||{}).pt).length;
      return '<div class="card"><div class="vh-row" style="justify-content:space-between;flex-wrap:wrap"><h2 style="margin:0">Thưởng tháng '+ym.slice(5)+'/'+ym.slice(0,4)+' · '+a.length+' đoàn</h2>'+
        (B.chi&&todo?'<button type="button" class="btn" data-vbbmonth="'+ym+'">✓ Duyệt thưởng tháng '+ym.slice(5)+'</button>':done?'<span class="chip green">Chị đã duyệt '+esc(done.at)+'</span>':'')+'</div>'+
        '<p class="small muted">'+(B.chi?'Quản lý vận hành 1% khi đoàn chạy đủ chương trình: đánh giá trung bình từ 4★, không mục nào dưới 3★, không sự cố Khẩn thì tự vào chờ chị duyệt; đoàn tạm giữ chị chọn trả đủ, một nửa hoặc không. Hoạt náo viên 1% chỉ khi cô khen: máy tích sẵn đoàn cô chấm hoạt náo viên 5★, chị bỏ tích hoặc tích thêm được, các bạn trực đoàn chia đều. Duyệt xong mới ghi People OS.':'Chị xem từng đoàn rồi duyệt một lần mỗi tháng. Duyệt xong thì khoản thưởng hiện ở Nhân sự › Học & thưởng.')+(B.chi&&cho?' <b>'+cho+' đoàn chờ cô đánh giá</b> sẽ sang lần duyệt sau.':'')+(giu?' <b style="color:var(--red)">'+giu+' đoàn tạm giữ chờ chị chọn.</b>':'')+'</p>'+
        '<div class="scroll"><table class="vbt"><thead><tr><th>Đoàn · hoạt náo viên</th><th class="num">Doanh thu</th><th class="num">'+(B.chi?'Quản lý vận hành':'Thưởng')+'</th>'+(B.chi?'<th class="num">Hoạt náo viên</th>':'')+'<th>'+(B.chi?'Đánh giá':'Tình trạng')+'</th>'+(B.chi?'<th>Chị chọn</th>':'')+'<th style="min-width:76px">People OS</th></tr></thead><tbody>'+a.map(row).join('')+'</tbody></table></div></div>';}).join(''):'<div class="card"><div class="empty">Chưa có đoàn nào Tài chính xác nhận thu đủ.</div></div>')+
      (T.length?'<p class="small muted">'+T.length+' đoàn [THỬ] không tính thưởng.</p>':'');
  }
  const vbbPost=async body=>{const r=await fetch('chotdoan-api.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF':S.csrf},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw Error(j.error||'Chưa lưu được');return j;};
  document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-vbbdec],[data-vbbmonth]');if(!b)return;e.preventDefault();b.disabled=true;
    try{if(b.dataset.vbbdec){const k=b.dataset.vbbdec,q=s=>document.querySelector('['+s+'="'+CSS.escape(k)+'"]');await vbbPost({op:'vhbDec',key:k,pay:(q('data-vbbpay')||{}).value||'',why:(q('data-vbbwhy')||{}).value||'',kh:(q('data-vbbkh')||{}).checked?1:0});S.toast='Đã lưu';}
      else{const ym=b.dataset.vbbmonth;if(!(await askOk('Duyệt thưởng tháng '+ym.slice(5)+'/'+ym.slice(0,4)+'? Các khoản sẽ ghi vào People OS, đã duyệt.','Duyệt')))return void(b.disabled=false);b.textContent='⏳ Đang ghi People OS…';const j=await vbbPost({op:'vhbMonth',ym});S.toast='Đã duyệt '+j.n+' đoàn · '+vbM(j.sum)+(j.wait&&j.wait.length?' · còn chờ: '+j.wait.join('; '):'');}
      toast();vbBonLoad(true);}catch(err){b.disabled=false;S.toast=(S.toastBad = 1, err.message);toast();}});
  function vbBonus(){
    const B=vbBonLoad();
    if(!B)return '<div class="card"><div class="empty">Đang lấy số thưởng…</div></div>';
    if(B.err)return '<div class="card"><div class="empty">'+esc(B.err)+'</div></div>';
    const rate=B.cfg.rate||1,tot=(B.done||[]).reduce((a,x)=>a+x.amt,0);
    const dd=x=>x.date?x.date.slice(8,10)+'/'+x.date.slice(5,7)+'/'+x.date.slice(0,4):'';
    const opt=(sel)=>(B.staff||[]).map(p=>'<option value="'+esc(p.id)+'"'+(p.id===sel?' selected':'')+'>'+esc(p.name)+' · '+esc(p.id)+'</option>').join('');
    return vbBonusMini()+
      (B.chi?'<div class="card"><h2>Cài thưởng theo đoàn</h2><p class="small muted">Ghi vào People OS › Thưởng theo bộ phận (TB-901). Đây là phần của Quản lý vận hành. Hoạt náo viên tính riêng 1% khi cô khen, chị duyệt ở bảng bên dưới.</p><div class="vb-form">'+
        '<label>Người nhận thưởng Quản lý vận hành<select id="vbbNs"><option value="">Chọn người</option>'+opt(B.cfg.ns)+'</select></label><label>% doanh thu mỗi đoàn<input id="vbbRate" inputmode="decimal" value="'+esc(rate)+'"></label><button type="button" class="btn" data-vbbcfg="1">Lưu</button></div></div>':'')+
      vbBonusMonths(B)+
      ((B.soon||[]).length?'<div class="card"><h2>Sắp có · đoàn đã cọc</h2><p class="small muted">Tạm tính theo báo giá × '+rate+'%. Số thật chốt khi Tài chính xác nhận thu đủ.</p>'+B.soon.map(x=>'<div class="vh-line"><b>'+esc(x.name)+'</b> <span class="small muted">'+esc(dd(x))+'</span> · tạm '+vbM(x.amt)+'</div>').join('')+'</div>':'')+
      '<div class="card"><h2>Thưởng, bonus đã ghi · '+(B.extra||[]).length+'</h2><p class="small muted">Lấy từ People OS › Khoản trả thêm (mục Vận hành, hoạt náo viên). Chị duyệt ở Phòng Nhân sự › Lương.</p>'+
        ((B.extra||[]).length?'<div class="scroll"><table class="vbt"><thead><tr><th>Mã</th><th>Kỳ</th><th>Người</th><th>Loại</th><th>Nội dung</th><th class="num">Số tiền</th><th>Duyệt</th></tr></thead><tbody>'+
          B.extra.map(x=>'<tr><td>'+esc(x.pt)+'</td><td>'+esc(x.ky)+'</td><td>'+esc(x.who||x.ns)+'</td><td>'+esc(x.kind==='Trả thêm'?'Bonus':x.kind)+'</td><td>'+esc(x.detail||x.big)+'</td><td class="num">'+vbM(x.amt)+'</td><td><span class="chip '+(/Đã duyệt/.test(x.st)?'green':'amber')+'">'+esc(x.st||'Chờ duyệt')+'</span></td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Chưa có khoản nào.</div>')+
        (B.canAdd?'<details class="vb-slip"><summary class="click"><b>＋ Ghi thưởng / bonus</b></summary><div class="vb-form"><label>Người<select id="vbxNs"><option value="">Chọn người</option>'+opt('')+'</select></label><label>Loại<select id="vbxK"><option>Thưởng</option><option>Bonus</option></select></label><label>Số tiền<input id="vbxA" inputmode="numeric" placeholder="500000"></label><label>Lý do<input id="vbxW" placeholder="Đoàn ABC khen, làm thêm giờ…"></label><label>Mã đoàn (nếu có)<input id="vbxR"></label><button type="button" class="btn" data-vbxadd="1">Ghi</button></div></details>':'')+'</div>';
  }
  function vbCampCard(){
    const camps=vb.data?.camps||[],nH=vbHnv().length,nV=vbGardeners().length;
    return '<div class="card"><h2>Kế hoạch tổ chức: sự kiện, chiến dịch</h2><p class="small muted">Ghi sự kiện, chiến dịch sắp tổ chức và cần bao nhiêu người; trang tự so với số người đang có.</p>'+
      '<div class="scroll"><table class="vbt"><thead><tr><th>Sự kiện, chiến dịch</th><th>Từ</th><th>Đến</th><th>Cần HNV</th><th>Cần Làm vườn</th><th>Thiếu</th><th></th></tr></thead><tbody>'+
      camps.map((c,i)=>{const lack=Math.max(0,c.hnv-nH)+Math.max(0,c.vuon-nV);return '<tr><td>'+esc(c.name)+'</td><td>'+esc(c.from)+'</td><td>'+esc(c.to)+'</td><td>'+c.hnv+' (có '+nH+')</td><td>'+c.vuon+' (có '+nV+')</td><td>'+(lack?'<span class="chip red">'+lack+' người</span>':'<span class="chip green">Đủ</span>')+'</td><td><button type="button" class="btn ghost" data-vbcampdel="'+i+'">Bỏ</button></td></tr>';}).join('')+
      '<tr><td><input id="vbCn" placeholder="Tết trong vườn"></td><td><input id="vbCf" type="date"></td><td><input id="vbCt" type="date"></td><td><input id="vbCh" type="number" min="0" inputmode="numeric"></td><td><input id="vbCv" type="number" min="0" inputmode="numeric"></td><td colspan="2"><button type="button" class="btn" data-vbcamp="1">Thêm</button></td></tr></tbody></table></div></div>';
  }
  // Supply (chị dặn 18/12: làm như KiotViet nhưng dễ hơn): tồn kho, nhập, xuất, kiểm kho lẻ hoặc hàng loạt, lịch sử phiếu, tách NVL và hàng hoá, báo chị khi giá đổi
  const VB_KS=[['ton','Tồn kho'],['in','Nhập hàng'],['out','Xuất kho'],['huy','Huỷ hàng'],['check','Kiểm kho'],['log','Lịch sử phiếu'],['doan','Cần cho đoàn'],['tem','In tem mã']];
  const VB_KN={in:'Phiếu nhập kho',out:'Phiếu xuất kho',huy:'Phiếu huỷ hàng',check:'Phiếu kiểm kho',ban:'Quầy bán',hoan:'Quầy hoàn',min:'Mức tối thiểu'};
  const vbVnd=n=>Math.round(+n||0).toLocaleString('vi-VN')+'đ';
  const vbF=k=>{vb.forms=vb.forms||{};return vb.forms[k]||(vb.forms[k]={lines:[]});};
  const vbType=x=>x.type==='hh'?'<span class="chip blue">Hàng hoá</span>':'<span class="chip green">NVL</span>';
  function vbItems(){const s=vb.sup;if(!s)return [];const f=vb.kf||{};const q=fold(f.q||'');
    return Object.entries(s.mats).filter(([m,x])=>(!f.type||x.type===f.type)&&(f.khu?x.khu===f.khu||((s.chung||{})[f.khu]||[]).includes(m):!((s.khu||{})[x.khu]||[])[4])&&(!q||fold(x.name+' '+m).includes(q))).sort((a,b)=>(a[1].type+a[1].cat+a[1].name).localeCompare(b[1].type+b[1].cat+b[1].name));}
  const vbKho=k=>((vb.sup?.khu||{})[k]||[k])[0];
  const vbKhoN=k=>Object.entries(vb.sup.mats).filter(([m,x])=>x.khu===k||((vb.sup.chung||{})[k]||[]).includes(m)).length;
  /** Chọn kho: kho chính trước, kho riêng (decor, máy móc, quần áo) sau. */
  function vbKhoChips(on,attr,all){const K=Object.entries(vb.sup.khu||{}).filter(([k,x])=>x[4]||k!=='khac'||vbKhoN(k)),b=([k,x])=>'<button type="button" class="btn '+(on===k?'':'ghost')+'" '+attr+'="'+k+'">'+esc(x[0])+' ('+vbKhoN(k)+')</button>';
    return '<div class="vb-grp">'+(all?'<button type="button" class="btn '+(on?'ghost':'')+'" '+attr+'="">Kho chính</button>':'')+K.filter(([,x])=>!x[4]).map(b).join('')+'</div><div class="vb-grp" style="margin-top:6px"><span class="small muted" style="align-self:center">Kho riêng</span>'+K.filter(([,x])=>x[4]).map(b).join('')+'</div>';}
  function vbFilters(){const s=vb.sup,f=vb.kf||{};
    return '<div class="vb-form"><label>Tìm hàng<input id="vbKq" value="'+esc(f.q||'')+'" placeholder="Tên hoặc mã"></label><label>Loại<select id="vbKt"><option value="">Tất cả</option>'+Object.entries(s.types||{nvl:'Nguyên vật liệu',hh:'Hàng hoá'}).map(([k,t])=>'<option value="'+k+'" '+(f.type===k?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label></div>'+vbKhoChips(f.khu||'','data-vbkk',1);}
  function vbItemForm(it,id){const s=vb.sup;it=it||{};
    return '<div class="vb-form vb-item" data-vbitemf="'+esc(id||'')+'">'+(id&&it.src==='pos'?'<label>Tên<input value="'+esc(it.name)+'" disabled></label>':'<label>Tên hàng<input data-vbi="name" value="'+esc(it.name||'')+'" placeholder="Nước suối 500ml"></label>')+
      '<label>Loại<select data-vbi="type">'+Object.entries(s.types||{}).map(([k,t])=>'<option value="'+k+'" '+((it.type||'nvl')===k?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'+
      '<label>Để ở kho<select data-vbi="cat">'+Object.entries(s.khu||{}).map(([k,x])=>'<option value="'+esc(x[2])+'" '+((it.khu||(vb.kf||{}).khu||'ws')===k?'selected':'')+'>'+esc(x[0])+'</option>').join('')+'</select></label>'+
      (id?'':'<label data-vbsize '+((vb.kf||{}).khu==='ao'?'':'hidden')+'>Size (mỗi size một mã)<input data-vbi="size" placeholder="S, M, L, XL"></label>')+
      (id&&it.src==='pos'?'<label>Đơn vị<input value="'+esc(vbU(it))+'" disabled></label>':'<label>Đơn vị tính<input data-vbi="u" value="'+esc(it.u||'')+'" placeholder="chai, kg, gói"></label>')+
      '<label>Giá nhập / đơn vị<input data-vbi="price" type="number" min="0" step="any" inputmode="decimal" value="'+esc(it.price?Math.round(it.price*vbK(it)*100)/100:'')+'"></label>'+
      '<label>Nhà cung cấp<input data-vbi="sup" value="'+esc(it.sup||'')+'"></label>'+(id?'<label>Tồn tối thiểu<input data-vbi="min" type="number" min="0" step="any" value="'+esc(s.min[id]===undefined?'':s.min[id]/vbK(it))+'"></label>':'')+
      '<button type="button" class="btn" data-vbisave="'+esc(id||'')+'">'+(id?'Lưu':'＋ Thêm vào kho')+'</button>'+(id?'<button type="button" class="btn ghost" data-vbiedit="">Đóng</button>':'')+'</div>'+
      (id&&it.src==='pos'?'<p class="small muted">Tên, đơn vị của nguyên vật liệu này lấy từ Product OS (Phòng Sản phẩm sửa).</p>':'');}
  function vbTon(){const s=vb.sup,L=vbItems();let val=0;
    const rows=L.map(([m,x])=>{const q=+(s.qty[m]||0),mn=s.min[m],low=mn!==undefined&&q<+mn;val+=Math.max(0,q)*(+x.price||0);
      const fk=vbK(x);return '<tr class="'+(low?'vb-low':'')+'"><td><small class="muted">'+esc(m)+'</small></td><td><b>'+esc(x.name)+'</b>'+(x.sup?'<div class="small muted">'+esc(x.sup)+'</div>':'')+'</td><td>'+vbType(x)+'</td><td>'+esc(vbKho(x.khu))+'</td><td class="num"><b>'+vbQ(q/fk)+'</b> '+esc(vbU(x))+(low?'<div class="small" style="color:var(--red)">dưới mức '+vbQ(+mn/fk)+'</div>':'')+'</td><td class="num">'+(x.price?vbVnd(x.price*fk):'')+'</td><td style="white-space:nowrap"><button type="button" class="btn ghost sm" data-vbiedit="'+esc(m)+'" title="Sửa" aria-label="Sửa '+esc(x.name)+'">✏️</button> <button type="button" class="btn ghost sm" data-vbidel="'+esc(m)+'" title="Xoá" aria-label="Xoá '+esc(x.name)+'">🗑</button></td></tr>'+
        (vb.iedit===m?'<tr><td colspan="7">'+vbItemForm(x,m)+'</td></tr>':'');}).join('');
    const nN=L.filter(([,x])=>x.type!=='hh').length;
    return '<div class="card"><div class="vh-row" style="justify-content:space-between"><h2 style="margin:0">'+(vb.kf?.khu?esc(vbKho(vb.kf.khu)):'Tồn kho')+' · '+L.length+' mã</h2><button type="button" class="btn" data-vbinew="1">＋ Thêm hàng mới</button></div>'+
      (vb.inew?'<div class="vb-box"><b>Hàng mới</b>'+vbItemForm(vb.inew===1?{}:vb.inew)+'</div>':'')+vbFilters()+
      '<p class="small muted">'+nN+' nguyên vật liệu · '+(L.length-nN)+' hàng hoá · giá trị tồn ước tính <b>'+vbVnd(val)+'</b>. Nước và bánh kẹo bán ở quầy là tự trừ. Nguyên vật liệu chỉ trừ khi xuất kho.</p>'+
      (L.length?'<div class="scroll"><table class="vbt vb-ton"><thead><tr><th>Mã</th><th>Tên</th><th>Loại</th><th>Kho</th><th>Tồn</th><th>Giá nhập</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="empty">'+(vb.kf?.khu&&!vb.kf.q?'Kho này chưa có mã nào. Bấm ＋ Thêm hàng mới.':'Không có hàng khớp bộ lọc.')+'</div>')+'</div>';}
  function vbSlip(k){const s=vb.sup,f=vbF(k),M=s.mats;
    const opts=Object.entries(M).map(([m,x])=>'<option value="'+esc(x.name+' · '+m)+'">').join('');
    let tot=0;
    const rows=f.lines.map((l,i)=>{const x=M[l.m]||{name:l.m,u:''},have=+(s.qty[l.m]||0)/vbK(x),old=(x.price||0)*vbK(x),q=l.qty===''?NaN:+l.qty;const pr=+l.price||0;if(k==='in'&&q>0)tot+=q*pr;
      const pw=k==='in'&&pr&&old&&Math.abs(pr-old)>=0.5?'<div class="small" style="color:var(--red)">Giá cũ '+vbVnd(old)+' · lưu là báo chị</div>':'';
      return '<tr><td><b>'+esc(x.name)+'</b> '+vbType(x)+'<div class="small muted">'+esc(l.m)+' · '+esc(vbKho(x.khu))+'</div></td><td class="num">'+vbQ(have)+' '+esc(vbU(x))+'</td>'+
        '<td><input data-vbl="'+i+'|qty" type="number" min="0" step="any" inputmode="decimal" value="'+esc(l.qty)+'" placeholder="'+(k==='check'?'Đếm được':'Số lượng')+' '+esc(vbU(x))+'"></td>'+
        (k==='in'?'<td><input data-vbl="'+i+'|price" type="number" min="0" step="any" inputmode="decimal" value="'+esc(l.price??'')+'" placeholder="'+esc(old?Math.round(old):'Đơn giá')+'">'+pw+'</td><td class="num">'+(q>0&&pr?vbVnd(q*pr):'')+'</td>':'')+
        (k==='check'?'<td class="num">'+(isNaN(q)?'':'<b style="color:var(--'+(q-have<0?'red':q-have>0?'green':'muted')+')">'+(q-have>0?'+':'')+vbQ(q-have)+'</b>')+'</td>':'')+
        (k==='out'||k==='huy'?'<td class="num">'+(q>have?'<span style="color:var(--red)">Kho chỉ còn '+vbQ(have)+'</span>':'còn '+vbQ(have-(q||0)))+'</td>':'')+
        '<td><button type="button" class="btn ghost" data-vblx="'+i+'" aria-label="Bỏ dòng">×</button></td></tr>';}).join('');
    const head='<tr><th>Hàng</th><th>Tồn máy</th><th>'+(k==='check'?'Đếm thực tế':'Số lượng')+'</th>'+(k==='in'?'<th>Đơn giá</th><th>Thành tiền</th>':'')+(k==='check'?'<th>Lệch</th>':'')+(k==='out'||k==='huy'?'<th>Sau xuất</th>':'')+'<th></th></tr>';
    const hint={in:'Mua gì cũng nhập kho ở đây. Đường, bột, đồ cân thì nhập theo kg, nước theo lít. Giá khác lần trước thì máy báo chị.',out:'Lấy bao nhiêu ra khỏi kho thì xuất bấy nhiêu, coi như dùng hết. Bán lẻ ở quầy không trừ nguyên vật liệu nữa.',huy:'Hàng hư, hết hạn, đổ vỡ, mất. Ghi rõ lý do, phiếu tự ghi về Supply OS.',check:'Chọn kho cần kiểm, đếm hoặc cân thực tế, máy tính phần lệch và chỉnh tồn.'}[k];
    // Chị dặn 19/12: kiểm kho chỉ cần chọn nhóm → xổ danh sách với tồn → đếm
    const grp=k==='check'?'<div class="sec">Bấm kho cần kiểm</div>'+vbKhoChips('','data-vbgrpb')+'<div class="sec">Đếm thực tế từng món, máy tính lệch</div>':'';
    return (k==='check'?vbKK():'')+(k==='check'?'<details class="vb-slip"'+(f.lines.length||vb.ckOpen||vb.saved==='check'?' open':'')+' data-vbck><summary class="click"><b>▸ Kiểm lẻ vài món, không cần phiếu</b></summary>':'')+'<div class="card"><h2>'+(k==='check'?'Kiểm lẻ':VB_KN[k])+'</h2><p class="small muted">'+hint+'</p>'+grp+
      '<div class="vb-form"><label>Thêm hàng (gõ tên hoặc mã)<input id="vbAdd" list="vbDl" autocomplete="off" placeholder="Gõ để tìm…"><datalist id="vbDl">'+opts+'</datalist></label>'+
      '<label>Quét mã (máy quét rồi Enter)<input id="vbScan" autocomplete="off" placeholder="NVL:…"></label><button type="button" class="btn ghost" data-vbcam="1">'+(vb.cam?'■ Tắt camera':'📷 Camera')+'</button></div>'+(vb.cam?'<div class="vb-vid"><video id="vbVid" playsinline muted></video></div>':'')+
      '<div class="vb-form">'+'<details class="vb-bulk"'+(vb.bulkOpen?' open':'')+'><summary class="click">Nhập hàng loạt (dán từ Excel, Zalo)</summary><p class="small muted">Mỗi dòng: <b>tên hoặc mã ; số lượng'+(k==='in'?' ; đơn giá':'')+'</b>. Dán từ Excel thì các cột cách nhau bằng tab, vẫn được.</p><textarea id="vbBulk" rows="5" placeholder="'+(k==='in'?'Nước suối 500ml; 48; 4000\nĐất sét; 10; 25000':'Nước suối 500ml; 48\nĐất sét; 10')+'"></textarea><p><button type="button" class="btn ghost" data-vbbulk="1">Đưa vào phiếu</button></p>'+
        ((vb.bulkMiss||[]).length?'<div class="vb-box"><b>Chưa có trong kho · '+vb.bulkMiss.length+'</b><p class="small muted">Thêm vào kho (chọn nguyên vật liệu hay hàng hoá) rồi máy đưa vào phiếu.</p>'+vb.bulkMiss.map((x,i)=>'<div class="vh-line">'+esc(x.name)+' · '+esc(x.qty)+(x.price?' · '+vbVnd(x.price):'')+' <button type="button" class="btn ghost" data-vbmiss="'+i+'">＋ Thêm hàng này</button></div>').join('')+'</div>':'')+'</details></div>'+
      (vb.inew&&vb.inewFor===k?'<div class="vb-box"><b>Hàng mới</b>'+vbItemForm(vb.inew)+'</div>':'<p><button type="button" class="btn ghost" data-vbinew="'+k+'">＋ Hàng chưa có mã? Thêm hàng mới</button></p>')+
      (f.lines.length?'<div class="scroll"><table class="vbt"><thead>'+head+'</thead><tbody>'+rows+'</tbody></table></div>':'<div class="empty">Chưa có dòng nào.</div>')+
      (k==='in'?'<div class="vb-form"><label>Nhà cung cấp<input id="vbSup" value="'+esc(f.sup||'')+'"></label><label>Tổng tiền<input id="vbCost" inputmode="numeric" value="'+esc(f.cost||'')+'" placeholder="'+esc(tot?Math.round(tot):'')+'"></label><label class="vb-ck2"><input type="checkbox" id="vbPaid" '+(f.paid?'checked':'')+'> Đã trả tiền (ghi chi chờ Tài chính đối soát)</label></div>':'')+
      (k==='out'||k==='huy'?'<div class="vb-form"><label>Lý do<select id="vbWhy">'+(k==='huy'?['Hư hỏng','Hết hạn','Đổ vỡ','Mất, thiếu','Khác']:['Dùng cho đoàn','Chuyển ra quầy','Dùng cho workshop khách lẻ','Khác']).map(x=>'<option '+(f.why===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div>':'')+
      '<label class="vb-lb">'+(k==='out'||k==='huy'?'Ghi rõ (đoàn nào, hư gì…)':k==='check'?'Ai kiểm, kiểm khu nào':'Ghi chú (đơn mua, cho đoàn nào)')+'<input id="vbNote" value="'+esc(f.note||'')+'"></label>'+
      '<p class="vh-row"><button type="button" class="btn" data-vbkho="'+k+'" '+(f.lines.length?'':'disabled')+'>Lưu '+VB_KN[k].toLowerCase()+'</button>'+(k==='in'&&tot?'<span class="small muted">Tạm tính '+vbVnd(tot)+'</span>':'')+(f.lines.length?'<button type="button" class="btn ghost" data-vbclr="'+k+'">Xoá hết dòng</button>':'')+'</p>'+
      (s.last&&vb.saved===k?'<p class="small" style="color:var(--green)">✓ Đã lưu '+esc(s.last)+'. Xem ở Lịch sử phiếu.</p>':'')+'</div>'+(k==='check'?'</details>':'');}
  /** Phiếu kiểm kho (chị dặn 23/12): chọn khu, người kiểm; mỗi tuần một khu, xoay vòng. */
  function vbKK(){const kk=vb.sup.kk||{},W=kk.wait||[],D0=kk.done||[],R=kk.rot||{},boss=kk.boss,today=vhIso(new Date()),dm=d=>d.split('-').reverse().slice(0,2).join('/');
    const khuOpt=v=>Object.entries(vb.sup.khu||{}).filter(([k,x])=>k!=='khac'||vbKhoN(k)).map(([k,x])=>'<option value="'+k+'" '+(k===v?'selected':'')+'>'+esc(x[0])+' ('+vbKhoN(k)+' món)</option>').join(''),whoOpt=v=>(kk.people||[]).map(p=>'<option '+(p===v?'selected':'')+'>'+esc(p)+'</option>').join('');
    const nx=kk.next||[],rot=R.on?'Mỗi tuần một kho, '+esc(R.who||'chưa có người')+' kiểm, thứ Hai máy tự tạo phiếu. '+(nx[0]?'Tuần này <b>'+esc(vbKho(nx[0].khu))+'</b>'+(nx.length>1?', tiếp theo '+nx.slice(1).map(x=>esc(vbKho(x.khu))+' ('+dm(x.from)+')').join(', '):'')+'.':''):'Lịch kiểm mỗi tuần đang tắt.';
    return '<div class="card"><div class="vh-row" style="justify-content:space-between"><h2 style="margin:0">Phiếu kiểm kho</h2>'+(boss?'<button type="button" class="btn" data-vbkknew="1">＋ Tạo phiếu kiểm kho</button>':'')+'</div>'+
      (vb.kkNew&&boss?'<div class="vb-box"><b>Phiếu mới</b><div class="vb-form"><label>Kiểm kho nào<select id="kkKhu">'+khuOpt(nx[0]?.khu)+'</select></label><label>Người kiểm<select id="kkWho">'+whoOpt(R.who)+'</select></label><label>Kiểm xong trước<input type="date" id="kkDue" min="'+today+'" value="'+today+'"></label><button type="button" class="btn" data-vbkkadd="1">Tạo và giao</button><button type="button" class="btn ghost" data-vbkknew="">Đóng</button></div></div>':'')+
      (W.length?'<div class="scroll"><table class="vbt"><thead><tr><th>Phiếu</th><th>Kho</th><th>Người kiểm</th><th>Hạn</th><th></th></tr></thead><tbody>'+W.map(x=>'<tr class="'+(x.due<today?'vb-low':'')+'"><td><b>'+esc(x.id)+'</b><div class="small muted">'+esc(x.by)+'</div></td><td>'+esc(vbKho(x.khu))+'</td><td>'+esc(x.who)+'</td><td>'+dm(x.due)+(x.due<today?' <span class="chip red">Trễ</span>':'')+'</td><td style="white-space:nowrap"><a class="btn sm" style="text-decoration:none" href="kiemkho.php?p='+x.khu+'&k='+esc(x.id)+'">🔢 Đếm</a>'+(boss?' <button type="button" class="btn ghost sm" data-vbkkdel="'+esc(x.id)+'">Huỷ</button>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="empty">Không có phiếu nào đang chờ kiểm.</div>')+
      '<p class="small muted" style="margin:10px 0 0">'+rot+(boss?' <button type="button" class="btn ghost sm" data-vbkkrot="1">Đổi lịch</button>':'')+'</p>'+
      (vb.kkRot&&boss?'<div class="vb-box"><b>Lịch kiểm mỗi tuần</b><label class="vb-ck2"><input type="checkbox" id="kkOn" '+(R.on?'checked':'')+'><span>Tự tạo phiếu mỗi tuần</span></label><div class="vb-form"><label>Người kiểm<select id="kkRw">'+whoOpt(R.who)+'</select></label></div>'+'<div class="vb-kkr">'+Object.entries(vb.sup.khu||{}).filter(([k])=>k!=='khac').map(([k,x])=>'<label class="vb-ck2"><input type="checkbox" data-kkr="'+k+'" '+((R.khu||[]).includes(k)?'checked':'')+'><span>'+esc(x[0])+'</span></label>').join('')+'</div><p><button type="button" class="btn" data-vbkkrots="1">Lưu lịch</button> <button type="button" class="btn ghost" data-vbkkrot="">Đóng</button></p></div>':'')+
      (D0.length?'<details class="vb-slip" style="margin-top:10px"><summary class="click"><b>Đã kiểm · '+D0.length+'</b></summary><div class="scroll"><table class="vbt"><thead><tr><th>Phiếu</th><th>Kho</th><th>Ai kiểm, lúc nào</th><th>Kết quả</th></tr></thead><tbody>'+D0.map(x=>'<tr><td><b>'+esc(x.id)+'</b><div class="small muted">'+esc(x.code)+'</div></td><td>'+esc(vbKho(x.khu))+'</td><td>'+esc(x.done)+'</td><td>'+x.n+'/'+x.all+' món'+((x.lech||[]).length?' · <span style="color:var(--red)">'+x.lech.length+' lệch</span>':' · khớp')+'</td></tr>').join('')+'</tbody></table></div></details>':'')+'</div>';}
  function vbLog(){const s=vb.sup,M=s.mats,f=vb.lf||'';const q=fold(vb.lq||'');
    const L=(s.log||[]).filter(x=>(!f||x.k===f||(f==='quay'&&(x.k==='ban'||x.k==='hoan')))&&(!q||fold([x.code,x.by,x.ref,x.sup,...Object.keys(x.d||{}).map(m=>(M[m]||{}).name||m)].join(' ')).includes(q)));
    const sy=s.sync||{};
    return '<div class="card"><h2>Lịch sử nhập, xuất, huỷ, kiểm kho</h2><p class="small muted">Mỗi phiếu tự ghi về Supply OS · tab <b>Nhật ký kho noibo</b> (mỗi hàng một dòng: ai làm, ở Quầy hay Vận hành, lúc nào, lý do). '+(sy.err?'<span style="color:var(--red)">Chưa ghi được: '+esc(sy.err)+'</span>':sy.ok?'Lần ghi gần nhất '+new Date(sy.ok*1000).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})+'.':'')+(sy.left?' Còn '+sy.left+' phiếu chờ ghi (10 phút một đợt).':'')+'</p><div class="vb-grp">'+[['','Tất cả'],['in','Nhập hàng'],['out','Xuất kho'],['huy','Huỷ hàng'],['check','Kiểm kho'],['quay','Quầy bán, hoàn']].map(([k,t])=>'<button type="button" class="btn '+(f===k?'':'ghost')+'" data-vblf="'+k+'">'+t+' ('+(s.log||[]).filter(x=>!k||x.k===k||(k==='quay'&&(x.k==='ban'||x.k==='hoan'))).length+')</button>').join('')+'</div><div class="vb-form"><label>Tìm (số phiếu, hàng, người)<input id="vbLq" value="'+esc(vb.lq||'')+'"></label></div>'+
      (L.length?L.slice(0,150).map((x,i)=>{const d=Object.entries(x.d||{});return '<details class="vb-slip"><summary class="click"><b>'+esc(x.code||VB_KN[x.k]||x.k)+'</b> <span class="chip '+({in:'green',out:'red',huy:'red',check:'blue'}[x.k]||'')+'">'+esc(VB_KN[x.k]||x.k)+'</span> · '+esc(x.at)+' · '+esc(x.by)+' · '+d.length+' dòng'+(x.cost?' · '+vbVnd(x.cost):'')+'<div class="small muted">'+esc([x.sup,x.ref].filter(Boolean).join(' · '))+'</div></summary>'+
        '<div class="scroll"><table class="vbt"><thead><tr><th>Hàng</th><th>'+(x.k==='check'?'Máy ghi':'')+'</th><th>'+(x.k==='check'?'Lệch':'Số lượng')+'</th>'+(x.p?'<th>Đơn giá</th>':'')+'</tr></thead><tbody>'+d.map(([m,v])=>{const it=M[m]||{name:m,u:''};return '<tr><td>'+esc(it.name)+'</td><td>'+(x.was&&x.was[m]!==undefined?vbQ(x.was[m]/vbK(it)):'')+'</td><td class="num" style="color:var(--'+(v<0?'red':'green')+')">'+(v>0?'+':'')+vbQ(v/vbK(it))+' '+esc(vbU(it))+'</td>'+(x.p?'<td class="num">'+(x.p[m]?vbVnd(x.p[m]*vbK(it)):'')+'</td>':'')+'</tr>';}).join('')+'</tbody></table></div><p><button type="button" class="btn ghost" data-vbprint="'+i+'">🖨 In phiếu</button></p></details>';}).join(''):'<div class="empty">Chưa có phiếu nào.</div>')+'</div>';}
  function vbDoan(){const d=vbDate(),evs=vbDayEv(d),s=vb.sup,need=vbNeeds(evs,1),low=Object.entries(s.mats).filter(([m])=>s.min[m]!==undefined&&+(s.qty[m]||0)<+s.min[m]);
    return '<div class="sec">Chọn ngày đoàn đến</div>'+vbWeek('Supply')+'<div class="vb-g2"><div class="card"><h2>Nguyên vật liệu hoạt động ngày '+esc(ddmm(d))+'</h2><p class="small muted">'+evs.filter(e=>e.kind==='doan').length+' đoàn. Cấu phần hoạt động trong Product OS × sĩ số.</p>'+vbNeedTable(evs,1)+
      (need&&need.rows.length?'<p class="vh-row">'+(need.rows.some(x=>x.short>0)?'<button type="button" class="btn" data-vbfill="in">Tạo phiếu nhập phần thiếu</button>':'')+'<button type="button" class="btn ghost" data-vbfill="out">Tạo phiếu xuất cho đoàn</button></p>':'')+'</div>'+
      '<div><div class="card"><h2>Bếp ngày '+esc(ddmm(d))+' · theo đơn</h2>'+vhMeals(evs)+'</div><div class="card"><h2>Dưới mức tối thiểu · '+low.length+'</h2>'+(low.length?'<ul class="tally">'+low.map(([m,x])=>'<li><span>'+esc(x.name)+'</span><b>'+vbQ(+(s.qty[m]||0)/vbK(x))+' / '+vbQ(+s.min[m]/vbK(x))+' '+esc(vbU(x))+'</b></li>').join('')+'</ul>':'<div class="empty">Không có hàng nào dưới mức tối thiểu.</div>')+'</div></div></div>';}
  function vbTem(){const s=vb.sup,L=vbItems();
    return '<div class="card"><h2>In tem mã</h2><p class="small muted">Mỗi mã có QR và mã vạch, dán lên kệ, thùng hàng. Quét bằng camera điện thoại hoặc máy quét khi nhập, xuất, kiểm kho.</p>'+vbFilters()+'<label class="vb-ck"><input type="checkbox" id="vbLbAll"><span>Chọn tất cả ('+L.length+')</span></label>'+L.map(([m,x])=>'<label class="vb-ck"><input type="checkbox" data-vblb="'+esc(m)+'"><span>'+esc(x.name)+'<small>NVL:'+esc(m)+' · '+esc(vbKho(x.khu))+' · tồn '+vbQ(+(s.qty[m]||0)/vbK(x))+' '+esc(vbU(x))+'</small></span></label>').join('')+'<p><button type="button" class="btn" data-vblabel="1">🖨 In tem đã chọn</button></p></div>';}
  function vbSupplyView(){
    if(!vb.sup){vbSupply();return '<div class="card">'+esc(vb.supErr||'Đang đọc kho…')+'</div>';}
    const s=vb.sup,ks=vb.ks||'ton',al=s.alerts||[];
    return (S.user.role==='chi'&&al.length?'<div class="card vb-alert"><h2>Giá nhập thay đổi · '+al.length+'</h2>'+al.slice(0,vb.allAl?40:4).map(a=>'<div class="vh-line"><b>'+esc(a.name)+'</b>: '+vbVnd(a.old)+' → <b style="color:var(--'+(a.new>a.old?'red':'green')+')">'+vbVnd(a.new)+'</b>/'+esc(a.u)+' <span class="small muted">· '+esc(a.ref)+' · '+esc(a.by)+' · '+esc(a.at)+'</span></div>').join('')+(al.length>4&&!vb.allAl?'<button type="button" class="btn ghost" data-vballal="1">Xem tất cả</button>':'')+'</div>':'')+
      '<div class="vb-tabs vb-ks">'+VB_KS.map(([k,t])=>'<button type="button" class="'+(k===ks?'on':'')+'" data-vbks="'+k+'">'+t+(k!=='ton'&&k!=='log'&&k!=='doan'&&k!=='tem'&&vbF(k).lines.length?' ('+vbF(k).lines.length+')':'')+'</button>').join('')+'</div>'+
      (s.err?'<p class="small muted">Product OS: '+esc(s.err)+'</p>':'')+
      ({ton:vbTon,log:vbLog,doan:vbDoan,tem:vbTem}[ks]||(()=>vbSlip(ks)))();
  }
  function vbKhu(){
    const items=(S.data.areas||{}).items||[],day=vb.data?.day||{khu:{}},zones=vbVuon(),ev=vbDayEv(vbDate()).filter(e=>e.kind==='doan');
    return '<div class="vh-row">'+(canAny(['suco','suco_all'])?'<button type="button" class="btn" data-vbinc="1">Ghi sự cố</button>':'')+'<a class="btn ghost" href="#vuon">Mở bảng khu vườn</a><a class="btn ghost" href="#suco">Sổ sự cố</a></div>'+
      '<p class="small muted">Mỗi khu: tình trạng trong Operation OS, ai đứng khu hôm nay, sự cố đang mở. Làm vườn kiểm khu xong thì bấm, ghi tên và giờ.'+(ev.length?' Hôm nay có '+ev.length+' đoàn: '+esc(ev.map(e=>e.name+(e.raw['Giờ đến']?' ('+e.raw['Giờ đến']+')':'')).join(', '))+'.':'')+'</p>'+
      // Chị dặn 19/12: khu vườn làm thành bảng, màu theo tình trạng, có nút nhanh; Cần xử lý thì mở luôn form giao việc
      '<div class="scroll"><table class="vbt vbk"><thead><tr><th>Khu</th><th>Tình trạng</th><th>Đứng khu</th><th>Vấn đề, sự cố đang mở</th><th>Hôm nay</th><th>Bấm nhanh</th></tr></thead><tbody>'+zones.map(z=>{
        const its=items.filter(x=>String(x['Khu vực']||'').trim()===z),bad=its.filter(x=>/xử lý|khẩn|theo dõi/i.test(x['Tình trạng']||'')),ops=new Set(its.map(x=>x['Operation ID']));
        const inc=D.incOpen().filter(x=>ops.has(x['Khu / hạng mục'])||fold(x['Khu / hạng mục']||'').includes(fold(z))),k=day.khu[z],who=Object.entries(day.slot||{}).filter(([zz])=>zz===z).flatMap(([,L])=>L);
        const st=k?k.st:bad.length||inc.length?'Cần để ý':'Chưa kiểm',cls=st==='Ổn'?'ok':/Cần|Đóng/.test(st)?'bad':'wait';
        return '<tr class="'+cls+'"><td><b>'+esc(z)+'</b></td><td>'+chip(st)+'</td><td class="small">'+esc(who.join(', ')||'chưa xếp')+'</td><td class="small">'+
          (bad.map(x=>'<div class="'+(can('vuon_sua')?'click':'')+'" '+(can('vuon_sua')?'data-area="'+esc(x['Operation ID'])+'"':'')+'>⚠️ '+esc(x['Tên hạng mục'])+(x['Vấn đề hiện tại']?': '+esc(x['Vấn đề hiện tại']):'')+'</div>').join('')+
          inc.map(x=>'<div class="click" data-inc="'+esc(x['Mã sự cố'])+'">🔴 '+esc(String(x['Chuyện gì xảy ra']).slice(0,80))+'</div>').join('')||'<span class="muted">Không có</span>')+'</td>'+
          '<td class="small">'+(k?esc(vbStamp(k).replace(/^ · /,'')+(k.note?' · '+k.note:'')):'<span class="muted">Chưa ai kiểm</span>')+'</td>'+
          '<td><div class="vh-row" style="margin:0;gap:4px">'+[['Ổn','✓ Đã kiểm, ổn'],['Cần xử lý','⚠ Cần xử lý'],['Đóng','Đóng']].map(([v,n])=>'<button type="button" class="btn '+(k&&k.st===v?'':'ghost')+'" data-vbkhu="'+esc(z)+'|'+v+'">'+n+'</button>').join('')+'</div></td></tr>';
      }).join('')+'</tbody></table></div>'+
      vbKhuReport(zones,day)+
      '<div class="card" style="margin-top:14px"><h2>Sự cố đang mở · '+D.incOpen().length+'</h2>'+list(D.incOpen(),incLi,'Không còn sự cố mở.')+'</div>';
  }
  // Báo cáo công việc các khu trong ngày: ai kiểm, giờ, tình trạng, việc đã làm; chép gửi Zalo, báo lên noibo
  function vbKhuText(zones,day){const d=vbDate();return 'BÁO CÁO KHU VƯỜN '+ddmm(d)+'\n'+zones.map(z=>{const k=day.khu[z];return '• '+z+': '+(k?k.st+(k.note?' · '+k.note:'')+vbStamp(k):'chưa kiểm');}).join('\n');}
  function vbKhuReport(zones,day){const n=zones.filter(z=>day.khu[z]).length,bad=zones.filter(z=>day.khu[z]&&day.khu[z].st!=='Ổn').length;
    return '<div class="card" style="margin-top:14px"><h2>Báo cáo các khu hôm nay · đã kiểm '+n+'/'+zones.length+(bad?' · <span style="color:var(--red)">'+bad+' khu cần xử lý</span>':'')+'</h2>'+
      '<div class="scroll"><table class="vbt"><thead><tr><th>Khu</th><th>Tình trạng</th><th>Việc đã làm, ghi chú</th><th>Ai kiểm, giờ</th></tr></thead><tbody>'+zones.map(z=>{const k=day.khu[z];return '<tr><td><b>'+esc(z)+'</b></td><td>'+(k?chip(k.st):'<span class="muted small">Chưa kiểm</span>')+'</td><td>'+esc(k?.note||'')+'</td><td class="small muted">'+esc(k?vbStamp(k):'')+'</td></tr>';}).join('')+'</tbody></table></div>'+
      '<p class="vh-row"><button type="button" class="btn" data-vbkhurep="1" '+(n?'':'disabled')+'>Báo cáo lên noibo</button><button type="button" class="btn ghost" data-vbkhucopy="1">Chép báo cáo gửi Zalo</button>'+(day.khuRep?'<span class="vb-ok">✓ Đã báo cáo'+esc(vbStamp(day.khuRep))+'</span>':'')+'</p></div>';}
  function vbThuchi(){
    const team=new Set([...vbGardeners(),S.user.name,...deptPeople(deptInfo('Điều hành')).split(/\s*,\s*/)].map(fold));
    const q=(S.data.quick||[]).filter(x=>can('thuchi_all')?team.has(fold(x['Người nhập']||'')):true).slice().reverse().slice(0,40);
    const sum=t=>q.filter(x=>x['Thu / Chi']===t).reduce((a,x)=>a+num(x['Số tiền']),0);
    return '<div class="vh-row">'+(can('thuchi')?'<button type="button" class="btn" data-vbquick="1">＋ Ghi thu chi</button>':'')+(can('denghi')?'<button type="button" class="btn sun" data-vbreq="1">＋ Đề nghị chi</button>':'')+'</div>'+
      statCards([[money(sum('Chi')),'đã chi (40 khoản gần nhất)'],[money(sum('Thu')),'đã thu','green'],[q.filter(x=>/Chờ/.test(x['Trạng thái']||'')).length,'khoản chờ Tài chính đối soát','amber']])+
      '<div class="card"><h2>Thu chi của Vận hành</h2>'+(q.length?'<ul class="list">'+q.map(x=>'<li><div class="when">'+esc(String(x['Ngày giao dịch']).slice(0,5))+'</div><div class="body"><div class="t">'+esc(x['Nội dung'])+'</div><div class="s">'+esc([x['Người nhập'],x['Hình thức / tài khoản'],x['Mã dự án']].filter(Boolean).join(' · '))+'</div></div><div style="text-align:right"><div class="num '+(x['Thu / Chi']==='Thu'?'in':'out')+'">'+(x['Thu / Chi']==='Thu'?'+':'−')+money(x['Số tiền'])+'</div>'+chip(x['Trạng thái'])+'</div></li>').join('')+'</ul>':'<div class="empty">Chưa có khoản nào.</div>')+
      '<p class="small muted">Khoản mới vào Phòng Tài chính ở trạng thái Chờ đối soát. Gắn mã dự án hoặc ghi tên đoàn trong nội dung để Tài chính tính đúng.</p></div>';
  }
  function vbKetca(){
    const day=vb.data?.day||{daily:{},hend:{},gend:{}},doan=vbDayEv(vbDate()).filter(e=>e.kind==='doan'),boss=S.user.role==='chi';
    const dn=VB_DAILY.filter(x=>day.daily[x]).length,hn=doan.filter(e=>day.hend[e.raw['Booking ID']]).length,gn=VB_GEND.filter(x=>day.gend[x]).length,le=vbDayEv(vbDate()).filter(e=>e.kind==='le'),ln=le.length?VB_LEND.filter(x=>day.gend[x]).length:VB_LEND.length;
    const ok=dn===VB_DAILY.length&&hn===doan.length&&gn===VB_GEND.length&&ln===VB_LEND.length,reps=vb.data?.reports||[];
    return statCards([[dn+'/'+VB_DAILY.length,'bước ở tab Hôm nay',dn===VB_DAILY.length?'green':'amber'],[hn+'/'+doan.length,'đoàn HNV đã kết ca',hn===doan.length?'green':'amber'],[gn+'/'+VB_GEND.length,'việc Làm vườn cuối ngày',gn===VB_GEND.length?'green':'amber']])+
      '<div class="vb-g2"><div><div class="card"><h2>Hoạt náo viên kết ca theo đoàn</h2>'+(doan.length?doan.map(e=>{const c=e.raw['Booking ID'],x=day.hend[c],kids=num(e.raw['Trẻ em'])||num(e.raw['Tổng khách']),hv=(vb.data?.day?.slot?Object.entries(vb.data.day.slot).filter(([z])=>VB_TRAM.includes(z)).flatMap(([,L])=>L):[]);
        return '<div class="vb-zone" style="margin-bottom:10px"><b>'+esc(c)+' · '+esc(e.name)+'</b>'+(x?'<p><span class="chip green">Đã kết ca</span> <small>Đếm '+x.kin+'/'+x.kout+' trẻ'+esc(vbStamp(x))+(x.note?'. '+esc(x.note):'')+'</small></p>':
        '<div class="vb-form"><label>Trẻ đếm lúc đến<input type="number" min="0" inputmode="numeric" id="vbI'+esc(c)+'" value="'+kids+'"></label><label>Trẻ đếm lúc về<input type="number" min="0" inputmode="numeric" id="vbO'+esc(c)+'" placeholder="Đếm lại"></label></div>'+
        '<label class="vb-ck"><input type="checkbox" id="vbT'+esc(c)+'"><span>Đủ trạm theo lịch hoạt động</span></label><label class="vb-ck"><input type="checkbox" id="vbD'+esc(c)+'"><span>Dụng cụ trạm đã trả kho, đếm đủ</span></label><label class="vb-ck"><input type="checkbox" id="vbB'+esc(c)+'"><span>Đã bàn giao trẻ cho cô, cô ký biên bản</span></label>'+
        '<label class="vb-lb">HNV đứng đoàn<input id="vbH'+esc(c)+'" value="'+esc(hv.join(', '))+'"></label><label class="vb-lb">Bé trầy, khóc, mất đồ, cô góp ý (không có thì để trống)<textarea id="vbN'+esc(c)+'" rows="2"></textarea></label>'+
        '<p><button type="button" class="btn" data-vbhend="'+esc(c)+'" '+(day.closed?'disabled':'')+'>Kết ca đoàn này</button></p>')+'</div>';}).join(''):'<div class="empty">Hôm nay không có đoàn.</div>')+'</div>'+
      (le.length?'<div class="card"><h2>Khách lẻ kết ca · '+le.length+' đơn · '+esc(peopleTxt(people(le)))+'</h2>'+VB_LEND.map(x=>'<label class="vb-ck"><input type="checkbox" data-vbgend="'+esc(x)+'" '+(day.gend[x]?'checked ':'')+(day.closed?'disabled':'')+'><span>'+esc(x)+'<small>'+esc(vbStamp(day.gend[x]).replace(/^ · /,''))+'</small></span></label>').join('')+'</div>':'')+'<div class="card"><h2>Làm vườn cuối ngày</h2>'+VB_GEND.map(x=>'<label class="vb-ck"><input type="checkbox" data-vbgend="'+esc(x)+'" '+(day.gend[x]?'checked ':'')+(day.closed?'disabled':'')+'><span>'+esc(x)+'<small>'+esc(vbStamp(day.gend[x]).replace(/^ · /,''))+'</small></span></label>').join('')+'</div></div>'+
      '<div><div class="card"><h2>Khoá ca '+esc(ddmm(vbDate()))+'</h2>'+(day.closed?'<p><span class="chip green">Đã khoá ca</span> '+esc(vbStamp(day.closed).replace(/^ · /,''))+'</p><p>'+esc(day.closed.guests+' khách. '+day.closed.note)+'</p>'+(boss?'<button type="button" class="btn ghost" data-vbreopen="1">Mở lại ca</button>':''):
        '<label class="vb-lb">Khách thực tế cả ngày<input id="vbG" type="number" min="0" inputmode="numeric" value="'+vbDayEv(vbDate()).reduce((a,e)=>a+e.n,0)+'"></label><label class="vb-lb">Chuyện cần chị biết (rau thu, đồ hư, khách góp ý…)<textarea id="vbR" rows="3"></textarea></label>'+
        '<p><button type="button" class="btn" data-vbclose="1" '+(ok?'':'disabled')+'>Khoá ca và gửi báo cáo</button></p>'+(ok?'':'<p class="small muted">Còn thiếu: '+[dn<VB_DAILY.length&&'bước 1–4 ở tab Hôm nay',ln<VB_LEND.length&&'kết ca khách lẻ',hn<doan.length&&'HNV kết ca đoàn',gn<VB_GEND.length&&'việc Làm vườn cuối ngày'].filter(Boolean).join(', ')+'.</p>'))+'</div>'+
      '<div class="card"><h2>Báo cáo Vận hành gửi chị</h2><p class="small muted">Mỗi lần khoá ca thành một dòng, lưu trên noibo.</p>'+(reps.length?reps.map(r=>'<div class="vh-line"><b>'+esc(r.date.split('-').reverse().join('/'))+'</b> · '+r.guests+' khách · '+esc(r.by)+' khoá lúc '+esc(r.at)+(r.note?'<div class="small">'+esc(r.note)+'</div>':'')+Object.entries(r.hend||{}).map(([c,t])=>'<div class="small muted">'+esc(c)+': '+esc(t)+'</div>').join('')+Object.entries(r.khu||{}).map(([z,t])=>'<div class="small muted">Khu '+esc(z)+': '+esc(t)+'</div>').join('')+'</div>').join(''):'<div class="empty">Chưa có báo cáo nào.</div>')+'</div></div></div>';
  }
  // Mã kho: "NVL:<mã nguyên vật liệu Product OS>" in thành QR + Code128, quét để thêm dòng phiếu
  const VB_C128='212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(',');
  function vbCode128(txt){const v=[104].concat([...txt].map(c=>Math.max(0,Math.min(94,c.charCodeAt(0)-32))));let sum=104;v.slice(1).forEach((x,i)=>sum+=x*(i+1));v.push(sum%103,106);let x=10,bars='';v.forEach(c=>[...VB_C128[c]].forEach((w,k)=>{w=+w;if(k%2===0)bars+='<rect x="'+x+'" y="0" width="'+w+'" height="50"/>';x+=w;}));return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(x+10)+' 50" preserveAspectRatio="none">'+bars+'</svg>';}
  function vbScanCode(t){
    const s=vb.sup;if(!s)return;const raw=String(t||'').trim(),id=raw.replace(/^NVL:/i,'');
    const m=s.mats[id]?id:Object.keys(s.mats).find(k=>fold(s.mats[k].name)===fold(raw));
    if(!m){S.toast='Không thấy mã '+raw+' trong kho';toast();return;}
    if(!['in','out','huy','check'].includes(vb.ks))vb.ks='in';
    const f=vbF(vb.ks),l=f.lines.find(x=>x.m===m);
    if(l)l.qty=String((+l.qty||0)+1);else f.lines.push({m,qty:'1',price:''});
    if(navigator.vibrate)navigator.vibrate(60);S.toast='+1 '+s.mats[m].name;toast();render();
    setTimeout(()=>document.getElementById('vbScan')?.focus(),30);
  }
  async function vbLabels(ids){
    const w=window.open('','_blank');if(!w){S.toast='Trình duyệt chặn cửa sổ in';toast();return;}
    try{if(!window.qrcode)await new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='assets/qrcode.js';sc.onload=ok;sc.onerror=no;document.head.appendChild(sc);});}catch(e){w.close();S.toast='Chưa tải được bộ tạo mã QR';toast();return;}
    const s=vb.sup,qr=t=>{const q=window.qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag(3,1);};
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Tem mã kho</title><style>@page{size:A4;margin:8mm}body{font:11px Arial,sans-serif;margin:0}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}.l{border:1px dashed #999;padding:2mm;text-align:center;break-inside:avoid}.l .q svg{width:22mm;height:22mm}.l .b svg{width:100%;height:10mm}.l b{display:block;font-size:11px}</style></head><body><div class="g">'+
      ids.map(m=>{const c='NVL:'+m,x=s.mats[m]||{};return '<div class="l"><b>'+esc(x.name||m)+'</b><div class="q">'+qr(c)+'</div><div class="b">'+vbCode128(c)+'</div><div>'+esc(c)+(x.u?' · '+esc(x.u):'')+'</div></div>';}).join('')+'</div><script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>');w.document.close();
  }
  async function vbCamToggle(){
    if(vb.cam){vb.cam.getTracks().forEach(t=>t.stop());vb.cam=null;render();return;}
    if(!navigator.mediaDevices?.getUserMedia){S.toast='Máy này không mở được camera, dùng ô quét mã';toast();return;}
    try{vb.cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});}catch(e){S.toast='Chưa mở được camera, cho phép trình duyệt dùng camera';toast();return;}
    render();
    const v=document.getElementById('vbVid');if(!v)return;v.srcObject=vb.cam;v.play().catch(()=>{});
    let read;try{read=await qrDecoder();}catch(e){S.toast='Chưa tải được bộ đọc QR';toast();return;}
    let last='',lastAt=0;
    const tick=async()=>{const vv=document.getElementById('vbVid');if(!vb.cam||!vv)return;if(vv.srcObject!==vb.cam){vv.srcObject=vb.cam;vv.play().catch(()=>{});}
      let t=null;try{t=vv.readyState>=2?await read(vv):null;}catch(e){}
      if(t&&/^NVL:/i.test(t)&&(t!==last||Date.now()-lastAt>1500)){last=t;lastAt=Date.now();vbScanCode(t);}
      setTimeout(tick,250);};
    tick();
  }
  function vhView(){
    const d=vbDate();
    if(!vbTabs().includes(vb.tab))vb.tab=VB_TABS[0];
    if(vb.date!==vbIso())vbLoad();
    const body=vb.tab==='Lịch & chốt đoàn'?vbLich():!vb.data?'<div class="card">'+esc(vb.err||'Đang lấy dữ liệu Vận hành…')+'</div>':
      vb.tab==='Điều phối nhân sự'?vbStaff():vb.tab==='Supply'?vbSupplyView():vb.tab==='Khu & sự cố'?vbKhu():vb.tab==='Thu chi'?vbThuchi():vb.tab==='Kết ca'?vbKetca():vb.tab==='Thưởng'?vbBonus():vbToday();
    const badge=t=>{const day=vb.data?.day;if(!day)return 0;if(t==='Hôm nay')return VB_DAILY.filter(x=>!day.daily[x]).length;if(t==='Khu & sự cố')return D.incOpen().length;if(t==='Điều phối nhân sự'){const t0=vhIso(today());return new Set((vb.data?.orders||[]).filter(o=>o.st!=='Huỷ'&&o.date>=t0).flatMap(o=>(o.reg||[]).filter(r=>r.st==='hold').map(r=>r.p))).size;}return 0;};
    return '<div id="vh"><div class="crumb"><a href="#phong">‹ Các phòng</a></div><div class="vh-band"><p>Trưởng vận hành điều phối nhân sự vườn · '+esc(fdate(d))+'</p>'+
      '<div class="vb-tabs">'+vbTabs().map(t=>{const n=badge(t);return '<button type="button" class="'+(t===vb.tab?'on':'')+'" data-vbtab="'+esc(t)+'">'+esc(VB_LABEL[t]||t)+(n?' <i>'+n+'</i>':'')+'</button>';}).join('')+'</div></div>'+
      (vb.tab==='Lịch & chốt đoàn'&&vb.open?'':'<div class="vh-row"><input type="date" aria-label="Ngày" id="vhDate" value="'+vbIso()+'"><button type="button" class="btn ghost" data-vh="sync" title="Lấy lại dữ liệu" aria-label="Làm mới">↻</button></div>')+
      body+'</div>';
  }
  const vhStyle=`<style>
#vh .vb-tag{display:inline-block;border-radius:99px;padding:1px 9px;font-size:12px;font-weight:700;white-space:nowrap}#vh .vb-tag.doan{background:#e6eef7;color:#2c5b86}#vh .vb-tag.nl{background:#efe6f7;color:#6a3d8f}#vh .vb-tag.le{background:#fff2d3;color:#8a5a00}
#vh .vb-pick.doan{border-left:5px solid #2c5b86}#vh .vb-pick.nl{border-left:5px solid #6a3d8f}#vh .vb-pick.le{border-left:5px solid var(--sun)}#vh .vb-band.doan{border-top:4px solid #2c5b86}#vh .vb-band.le{border-top:4px solid var(--sun)}#vh .vb-head.doan{border-left:6px solid #2c5b86}#vh .vb-head.nl{border-left:6px solid #6a3d8f}
#vh .vb-wk button{display:flex;flex-direction:column;align-items:center;gap:3px}#vh .vb-dot{display:block;font-size:11px;font-weight:700;border-radius:99px;padding:1px 6px}#vh .vb-dot.doan{background:#e6eef7;color:#2c5b86}#vh .vb-dot.le{background:#fff2d3;color:#8a5a00}
#vh .vb-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}#vh .vb-stat{text-align:left;font:inherit;cursor:default;display:flex;flex-direction:column;gap:2px;margin:0}#vh .vb-stat[data-vbshow]{cursor:pointer}#vh .vb-stat.on{outline:2px solid var(--sun)}#vh .vb-stat b{font-size:26px}#vh .vb-stat small{color:var(--brand);font-size:12px;font-weight:600}
#vh .vb-ok{background:#e6f2e7;color:#2d6b3a;font-weight:700;border-radius:10px;padding:10px 12px}#vh .vb-sbox{padding:14px 16px}#vh .vb-sbox.ok{border-color:#bcdcc1;background:#f6fbf6}#vh .vb-sdone{margin-left:auto;display:flex;align-items:center;gap:6px;font-weight:700;white-space:nowrap;cursor:pointer;border:1.5px solid var(--line);border-radius:12px;padding:8px 12px;background:#fff}#vh .vb-sdone input{width:20px;height:20px}#vh .vb-sdone small{display:block;font-weight:400;color:var(--muted);font-size:11px}#vh .vb-step{display:flex;gap:12px;align-items:center;margin:18px 0 8px}#vh .vb-step>span{flex:none;width:34px;height:34px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;font-weight:800}#vh .vb-step.ok>span{background:var(--green)}#vh .vb-step b{font-size:17px;display:block}#vh .vb-step small{color:var(--muted);font-size:13px}#vh .vb-chips{display:flex;flex-wrap:wrap;gap:6px}#vh .vb-dtabs{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}#vh .vb-dtabs button{font:inherit;font-weight:700;padding:10px 14px;border-radius:12px;border:1.5px solid var(--line);background:#fff;cursor:pointer}#vh .vb-dtabs button.on{background:var(--brand);color:#fff;border-color:var(--brand)}#vh .vbk tr.ok td{background:#eef7ef}#vh .vbk tr.bad td{background:#fdeceb}#vh .vbk tr.wait td{background:#fff7e6}#vh .vbk td{vertical-align:top}#vh .vbk .btn{padding:6px 10px;min-height:36px;font-size:13px}#vh .vb-grp{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#vh .vb-acts{margin:0;padding-left:22px}#vh .vb-acts li{padding:4px 0}
#vh .vb-line{display:grid;grid-template-columns:minmax(0,2fr) minmax(80px,1fr) auto auto;gap:6px;align-items:center;margin-bottom:6px}#vh .vb-line select,#vh .vb-line input{font:inherit;font-size:16px;min-height:44px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:white;width:100%}
#vh .click{cursor:pointer}#vh .vb-vid video{width:100%;max-width:420px;border-radius:12px;background:#000}
#vh .vb-tabs{display:flex;gap:6px;overflow-x:auto;margin:14px 0 4px;padding-bottom:4px}#vh .vb-tabs button{flex:none;min-height:44px;padding:8px 14px;border-radius:12px;border:1.5px solid var(--line);background:white;color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
#vh .vb-tabs button.on{background:var(--brand);border-color:var(--brand);color:white}#vh .vb-tabs i{font-style:normal;background:var(--sun);color:#2b1d1a;border-radius:99px;padding:0 7px;font-size:12px;margin-left:4px}
/* 18/12: dải nâu chứa tab như Phòng Sale */
#vh .vh-band{background:#6e2b2b;color:#fff;border-radius:18px;padding:14px 16px 0;margin-bottom:14px;overflow:hidden}#vh .vh-band p{margin:0;opacity:.85;font-size:14px}
#vh .vh-band .vb-tabs{margin:10px 0 0;padding:0;gap:2px;scrollbar-width:none}#vh .vh-band .vb-tabs button{border:0;border-radius:12px 12px 0 0;background:none;color:#fff;opacity:.85;min-height:40px;padding:9px 13px;font-size:14.5px}#vh .vh-band .vb-tabs button:hover{opacity:1;background:rgba(255,255,255,.08)}#vh .vh-band .vb-tabs button.on{background:var(--bg,#fbf8f3);color:#6e2b2b;opacity:1}
#vh .vb-stat[class*=vc] small{color:#6e2b2b}
#vh .vb-g2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px;align-items:start}#vh .vb-g4{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;align-items:start;margin-bottom:14px}@media(max-width:820px){#vh .vb-g2{grid-template-columns:minmax(0,1fr)}}
#vh .vb-pick{display:flex;gap:10px;align-items:center;justify-content:space-between;width:100%;text-align:left;border:1px solid var(--line);background:white;color:var(--ink);border-radius:14px;padding:12px;margin:6px 0;cursor:pointer;font:inherit;min-height:44px}#vh .vb-pick:hover{border-color:var(--sun)}#vh .vb-pick small{display:block;color:var(--muted)}
#vh .vb-ck{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);cursor:pointer;font-size:15px}#vh .vb-ck input{width:22px;height:22px;flex:none;accent-color:var(--green);margin:1px 0 0}#vh .vb-ck small{display:block;color:var(--muted);font-size:12px}#vh .vb-ck input:checked+span{color:var(--green)}
#vh .vb-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}#vh .vb-zone{border:2px solid var(--line);border-radius:14px;padding:12px;background:white;display:flex;flex-direction:column;gap:4px}#vh .vb-zone.ok{border-color:var(--green)}#vh .vb-zone.bad{border-color:var(--red)}#vh .vb-zone small{display:block;font-size:13px}
#vh .vb-person{display:inline-flex;align-items:center;gap:2px;background:#fff2d3;border-radius:99px;padding:2px 2px 2px 10px;margin:2px;font-size:14px}#vh .vb-person button{border:0;background:none;cursor:pointer;min-width:30px;min-height:30px;font-size:16px}
#vh .vb-signed{margin:8px 0 0;padding:8px 12px;border-radius:10px;background:#e6f2e7;color:#2d5e37}#vh .vb-ks{margin:0 0 12px}#vh .vb-box{border:1px dashed var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;background:#fffaf2}#vh tr.vb-low td{background:#fdf0ee}#vh .vb-slip{border-bottom:1px solid var(--line);padding:8px 0}#vh .vb-slip summary{list-style:none}#vh .vb-alert{border-left:5px solid var(--red)}#vh .vb-ck2{display:flex;flex-direction:row!important;align-items:center;gap:8px;padding:6px 0}#vh .vb-kkr{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:0 14px}#vh .vb-ck2 input{width:auto!important;min-height:0!important}#vh .vb-bulk{flex:1 1 100%}#vh .vb-bulk textarea{width:100%;font:inherit;font-size:15px;padding:8px;border:1px solid var(--line);border-radius:10px}#vh .vbt td.num{white-space:nowrap}#vh .vbt input{min-width:90px}#vh .vb-form{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin:10px 0}#vh .vb-form label,#vh .vb-lb{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted);flex:1 1 140px;margin:6px 0}
#vh .vb-form select,#vh .vb-form input,#vh .vb-lb input,#vh .vb-lb textarea,#vh .vbt input{font:inherit;font-size:16px;min-height:44px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:white;color:var(--ink);width:100%}
#vh .vbt{width:100%;border-collapse:collapse;font-size:14px}#vh .vbt th,#vh .vbt td{text-align:left;padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:middle}#vh .vbt th{font-size:13px;color:var(--muted)}#vh .scroll{overflow-x:auto}
#vh .vb-pick>span:first-child{min-width:0;flex:1 1 auto}#vh .vb-pick>.chip{flex:none}
@media(max-width:640px){#vh .vb-ton,#vh .vb-ton tbody{display:block}#vh .vb-ton thead{display:none}#vh .vb-ton tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:10px 0;border-bottom:1px solid var(--line)}#vh .vb-ton td{display:block;border:0;padding:0}#vh .vb-ton td:nth-child(1){grid-column:1;grid-row:2}#vh .vb-ton td:nth-child(2){grid-column:1;grid-row:1}#vh .vb-ton td:nth-child(3){display:none}#vh .vb-ton td:nth-child(4){grid-column:1;grid-row:3;font-size:13px;color:var(--muted)}#vh .vb-ton td:nth-child(5){grid-column:2;grid-row:1}#vh .vb-ton td:nth-child(6){grid-column:2;grid-row:2}#vh .vb-ton td:nth-child(7){grid-column:2;grid-row:3}#vh .vb-ton td[colspan]{grid-column:1/-1;grid-row:1}#vh .vb-sbox .vb-step{flex-wrap:wrap}#vh .vb-sbox .vb-step>div{flex:1 1 0;min-width:0}#vh .vb-sdone{flex:1 0 100%;margin-left:0;justify-content:center;box-sizing:border-box}}
#vh{overflow-wrap:anywhere}#vh .vh-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0;font-size:13px}
#vh .lo-cal{border:1px solid var(--line);border-radius:14px;overflow:hidden;margin:10px 0}#vh .lo-h{display:flex;align-items:center;justify-content:space-between;background:var(--sun);color:#2b1d1a;padding:6px 8px}#vh .lo-h b{font-size:17px}#vh .lo-h button{width:44px;height:40px;border:0;border-radius:10px;background:rgba(43,29,26,.12);color:#2b1d1a;font-size:20px;cursor:pointer}
#vh .lo-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}#vh .lo-w{text-align:center;font-size:13px;font-weight:700;color:var(--muted);padding:6px 0}#vh .lo-c{border:0;border-top:1px solid var(--line);border-left:1px solid var(--line);background:white;color:var(--ink);font:inherit;text-align:left;min-height:78px;padding:5px;display:flex;flex-direction:column;gap:3px;cursor:pointer}#vh .lo-c:nth-child(7n+1){border-left:0}#vh .lo-c b{font-size:14px}#vh .lo-c.old,#vh .lo-c.out{min-height:40px;color:var(--muted);cursor:default}#vh .lo-c.old{cursor:pointer}#vh .lo-c.now>b{background:var(--brand);color:white;border-radius:99px;width:26px;height:26px;display:grid;place-items:center}#vh .lo-c.sel{background:#fff2d3;box-shadow:inset 0 0 0 3px var(--sun)}
#vh .lo-e{display:flex;justify-content:space-between;gap:4px;border-radius:6px;padding:2px 5px;font-size:12.5px;font-weight:600;color:#2b1d1a;white-space:nowrap}#vh .lo-e span{overflow:hidden;text-overflow:ellipsis}#vh .lo-e i{font-style:normal;font-weight:800;flex:none}#vh .lo-e.no{background:#efe7dc!important;color:var(--muted)}
#vh .lo-ns .lo-c{position:relative;min-height:92px}#vh .lo-ns .lo-c.out,#vh .lo-ns .lo-c.old{min-height:44px}#vh .vb-st{flex-wrap:wrap;overflow:visible}#vh .lo-n{position:absolute;top:5px;right:5px;font-style:normal;font-weight:800;font-size:12px;color:var(--brand)}#vh .lo-n u{text-decoration:none}#vh .lo-r{display:block;border-left:4px solid transparent;padding-left:5px;font-size:12px;line-height:1.35;overflow-wrap:anywhere}#vh .lo-c .lo-r b{font-size:12px}#vh .lo-r.bad{color:var(--red);border-color:var(--red)}#vh .lo-r.off{color:var(--muted);border-color:#c9bfb4}
#vh .lo-d{display:grid;grid-template-columns:minmax(130px,190px) minmax(0,1fr);gap:4px 14px;border-left:6px solid;padding:8px 12px;margin:8px 0}#vh .lo-who{display:inline-block;margin:0 16px 4px 0}#vh .lo-who small{display:inline;color:var(--muted)}#vh .lo-t{display:inline-block;border-radius:6px;padding:2px 7px;font-size:12.5px;font-weight:600;color:#2b1d1a}
@media(max-width:740px){#vh .vb-tabs.vb-st button{padding:6px 11px;font-size:14px}#vh .lo-ns .lo-c{min-height:58px}#vh .lo-ns .lo-r{display:none}#vh .lo-ns .lo-r.bad{display:block;border:0;padding:0;font-size:11px}#vh .lo-ns .lo-r.bad b{font-size:11px}#vh .lo-n{position:static;font-size:15px}#vh .lo-n u{display:none}#vh .lo-d{grid-template-columns:1fr}}
#vh .vb-zone>.vb-lb{flex:0 0 auto}
#vh .lo-p{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding:7px 0;margin-top:7px}#vh .lo-p+.lo-p{margin-top:0}#vh .vb-form textarea{font:inherit;font-size:16px;width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:white;color:var(--ink)}#vh .lo-f{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:end;padding:6px 0 10px}#vh .lo-f .w2{grid-column:span 2}#vh .lo-f .w4{grid-column:1/-1}#vh .lo-f .lo-ck{display:flex;gap:10px;align-items:flex-start;cursor:pointer}#vh .lo-f .lo-ck input{width:22px;min-height:22px;height:22px;padding:0;flex:none;accent-color:var(--green)}#vh .lo-ck small{display:block}#vh .lo-ck input:checked+span{color:inherit;text-decoration:none}#vh .lo-in{font:inherit;font-size:16px;min-height:44px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:white;color:var(--ink)}#vh a.btn.sm{display:inline-flex;align-items:center;text-decoration:none}
@media(max-width:740px){#vh .lo-f{grid-template-columns:repeat(2,minmax(0,1fr))}#vh .lo-c{padding:4px 2px;align-items:center}#vh .lo-e{width:100%;justify-content:center;padding:2px 0;font-size:11.5px}#vh .lo-e span{display:none}}
#vh .btn,#vh input[type=date]{width:auto;padding:8px 12px;font-size:14px;border-radius:12px}#vh input[type=date]{background:white;border:1px solid var(--line)}
#vh .vh-week{display:grid;grid-template-columns:repeat(7,minmax(93px,1fr));overflow:auto;gap:6px;margin:15px 0}
#vh .vh-week button,#vh .vh-pick{border:1px solid var(--line);background:white;color:var(--ink);border-radius:14px;padding:12px 4px;cursor:pointer;font:inherit}
#vh .vh-pick{width:100%;text-align:left;margin:4px 0;padding:12px}#vh .vh-week b{display:block;font-size:18px}#vh small{display:block;margin-top:4px;font-size:12px}
#vh .vh-week .sel,#vh .vh-pick.sel{background:#fff2d3;color:var(--brand);border-color:var(--sun)}
#vh .vh-layout{display:grid;grid-template-columns:minmax(210px,29%) minmax(0,1fr);align-items:start;gap:16px}
#vh .card{margin-bottom:14px}#vh .vh-line{padding:12px 0;border-top:1px solid var(--line)}#vh .vh-check{display:flex;gap:10px;align-items:start;cursor:pointer}
#vh .vh-check input{width:21px;height:21px;accent-color:var(--green);flex:none;margin:0}#vh input:checked+span{color:var(--green);text-decoration:line-through}
#vh .vh-link{background:none;color:var(--brand);font:inherit;border:none;cursor:pointer;font-weight:bold;text-decoration:underline}
@media(max-width:740px){#vh .vh-layout{grid-template-columns:1fr}#vh .vh-week .sel{border-width:2px}}
</style>`;
  async function vhSend(op,args={}){
    if(vh.saving)return;
    const seq=++vh.seq;
    vh.saving=true;
    try{
      const res=await fetch('vanhanh-api.php',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':S.csrf},body:JSON.stringify({date:vhIso(vh.day),op,rev:vh.doc?.rev,...args})});
      const doc=await res.json();
      if(seq!==vh.seq)return;
      if(!res.ok||doc.boss!==(S.user.role==='chi'))throw Error(doc.error||'Cần đăng nhập lại.');
      vh.doc=doc;vh.err='';
    }catch(e){if(seq===vh.seq){vh.doc=null;vh.err=e.message||'Chưa lưu được. Bấm Làm mới.'}}
    finally{if(seq===vh.seq){vh.saving=false;render()}}
  }
  function vhForm(title,body,save){
    const el=sheet('<h2>'+esc(title)+'</h2><form class="form">'+body+'<button class="btn">Xác nhận</button></form>');
    const form=el.querySelector('form'),rev=vh.seq;
    form.onsubmit=e=>{e.preventDefault();el.remove();if(rev===vh.seq)save(Object.fromEntries(new FormData(form)));else alert('Dữ liệu đã đổi, vui lòng mở lại.')};
  }
  function vbBind(root){
    const on=(sel,fn,ev='onclick')=>root.querySelectorAll(sel).forEach(el=>el[ev]=()=>fn(el));
    on('[data-vbtab]',el=>{vb.tab=el.dataset.vbtab;vb.open='';render();});
    on('[data-vbo]',el=>{const e=D.events().find(x=>x.id===el.dataset.vbo);if(!e)return;vb.open=e.id;vb.dtab='info';vb.tab='Lịch & chốt đoàn';if(e.d&&key(e.d)!==key(vh.day)){vh.day=e.d;vh.doc=null;vh.err='';}render();scrollTo(0,0);});
    on('[data-vbback]',()=>{vb.open='';render();});
    on('[data-vbdtab]',el=>{vb.dtab=el.dataset.vbdtab;render();});
    on('[data-vbtick]',el=>vbSend('tick',{k:el.dataset.vbtick,done:el.checked}).then(ok=>{if(!ok)el.checked=!el.checked;}),'onchange');
    on('[data-vbgend]',el=>vbSend('tick',{list:'gend',k:el.dataset.vbgend,done:el.checked}),'onchange');
    on('[data-vbteam]',el=>{const t=el.dataset.vbteam;vb.team=t;if(t==='@ngay'&&vbIso()!==vhIso(today())){vh.day=today();vb.date='';vbLoad(true);}render();});
    const vbPlace=()=>{const p=root.querySelector('#vbP'),n=(p?.value||'').trim(),z=root.querySelector('#vbZ')?.value;if(!n){S.toast='Gõ hoặc chọn tên người trước.';toast();p?.focus();return;}if(z)vbSend('slot',{z,n,add:1});};
    on('[data-vbplace]',vbPlace);
    const cdPost=async body=>{const r=await fetch('chotdoan-api.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF':S.csrf},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw Error(j.error||'Chưa lưu được');return j;};
    on('[data-vbbcfg]',async el=>{const s=root.querySelector('#vbbNs'),ns=s?.value||'',name=ns?(s.selectedOptions[0]?.textContent||'').split(' · ')[0]:'';el.disabled=true;
      try{await cdPost({op:'vhbCfg',ns,name,rate:root.querySelector('#vbbRate')?.value||'1'});S.toast='Đã lưu cài thưởng Vận hành';toast();vbBonLoad(true);}catch(e){el.disabled=false;S.toast=(S.toastBad = 1, e.message);toast();}});
    on('[data-vbxadd]',async el=>{const g=id=>root.querySelector(id)?.value||'';el.disabled=true;
      try{const j=await cdPost({op:'vhbAdd',ns:g('#vbxNs'),kind:g('#vbxK'),amt:g('#vbxA'),why:g('#vbxW'),ref:g('#vbxR')});S.toast='Đã ghi '+j.pt+' vào People OS';toast();vbBonLoad(true);}catch(e){el.disabled=false;S.toast=(S.toastBad = 1, e.message);toast();}});
    // Đặt người: giữ chữ đang gõ khi trang vẽ lại; đổi loại việc thì điền mẫu đã lưu của loại đó
    const loRead=box=>{const f={};box.querySelectorAll('[data-lf]').forEach(e=>f[e.dataset.lf]=e.type==='checkbox'?e.checked:e.value);return f;};
    root.querySelectorAll('[data-loform]').forEach(box=>{const ed=box.dataset.loform,keep=()=>{if(ed)vb.loE=loRead(box);else vb.lo=loRead(box);};box.oninput=keep;
      const sel=box.querySelector('#loR');if(sel)sel.onchange=e=>{e.stopPropagation();const o=vb.lo||{};vb.lo={role:sel.value,qty:o.qty||1,doan:o.doan||'',open:o.open,...((vb.data?.tpl||{})[sel.value]||{})};vb.loOpen=true;render();};
      box.querySelector('[data-losave]').onclick=async()=>{const f=loRead(box);
        if(ed){if(await vbSend('lordEdit',{id:ed,...f})){vb.loEdit='';vb.loE=null;render();S.toast='Đã lưu ca';toast();}return;}
        vb.lo=f;const role=f.role==='+'?(f.newRole||'').trim():f.role;if(!role){S.toast='Ghi tên loại việc mới';toast();return;}
        if(await vbSend('lord',{...f,role})){vb.lo=null;vb.loOpen=false;render();S.toast='Đã đặt người';toast();}};});
    on('[data-loedit]',el=>{vb.loEdit=el.dataset.loedit;vb.loE=null;render();});
    on('[data-lolock]',el=>{const [id,l]=el.dataset.lolock.split('|');vbSend('lordLock',{id,lock:+l});});
    on('[data-loreg]',el=>{const [id,p,d]=el.dataset.loreg.split('|');if(d==='bo'&&!el.dataset.sure){el.dataset.sure=1;el.textContent='Bấm lần nữa để bỏ';return;}vbSend('lordReg',{id,p,do:d}).then(ok=>{if(ok)S.vhNewAt=0;});});
    on('[data-locopy]',async()=>{try{await navigator.clipboard.writeText(LNS_URL);S.toast='Đã chép link, dán vào Zalo gửi các bạn';}catch(e){S.toast=LNS_URL;}toast();});
    on('[data-lomv]',el=>{const d=vbDate(),t=today(),n=new Date(d.getFullYear(),d.getMonth()+ +el.dataset.lomv,1);vh.day=n.getFullYear()===t.getFullYear()&&n.getMonth()===t.getMonth()?t:n;vb.date='';vbLoad(true);});
    root.querySelectorAll('[data-lonew]').forEach(d=>d.ontoggle=()=>{vb.loOpen=d.open;});
    on('[data-loadd]',el=>{const id=el.dataset.loadd,n=(root.querySelector('#loN-'+CSS.escape(id))?.value||'').trim();if(!n){S.toast='Gõ hoặc chọn tên';toast();return;}vbSend('lordSet',{id,n,add:1});});
    on('[data-lorm]',el=>{const i=el.dataset.lorm.indexOf('|');vbSend('lordSet',{id:el.dataset.lorm.slice(0,i),n:el.dataset.lorm.slice(i+1),add:0});});
    on('[data-lox]',el=>{if(!el.dataset.sure){el.dataset.sure=1;el.textContent='Bấm lần nữa để huỷ';return;}vbSend('lordSet',{id:el.dataset.lox,cancel:1});});
    on('[data-logo]',el=>{vb.loEdit='';const [y,m,d]=el.dataset.logo.split('-').map(Number);vh.day=new Date(y,m-1,d);vb.date='';vbLoad(true);});
    on('[data-hnvsave]',el=>vbHnvSave(el.dataset.hnvsave,el.closest('[data-hnvrow]')));
    root.querySelectorAll('[data-hnvrow]').forEach(d=>d.ontoggle=()=>{if(d.open)vb.hnvOpen=d.dataset.hnvrow;else if(vb.hnvOpen===d.dataset.hnvrow)vb.hnvOpen='';});
    root.querySelectorAll('[data-hnvrow]').forEach(d=>d.oninput=e=>{const k=e.target.dataset.hf;if(!k)return;vb.hnvF=vb.hnvF||{};(vb.hnvF[d.dataset.hnvrow]=vb.hnvF[d.dataset.hnvrow]||{})[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;});
    root.querySelectorAll('[data-hnvlog]').forEach(d=>d.ontoggle=()=>{vb.hnvLogOpen=d.open;});
    on('[data-vbzone]',el=>{const s=root.querySelector('#vbZ');if(s)s.value=el.dataset.vbzone;const p=root.querySelector('#vbP');if(p){p.scrollIntoView({block:'center',behavior:'smooth'});p.focus();}});
    on('[data-vbpick]',el=>{const p=root.querySelector('#vbP');if(p){p.value=el.dataset.vbpick;root.querySelector('#vbZ')?.focus();}});
    {const pi=root.querySelector('#vbP');if(pi)pi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();vbPlace();}};}
    on('[data-vbun]',el=>{const[z,n]=el.dataset.vbun.split('|');vbSend('slot',{z,n,add:0});});
    on('[data-vbkhucopy]',async()=>{const t=vbKhuText(vbVuon(),vb.data?.day||{khu:{}});try{await navigator.clipboard.writeText(t);S.toast='Đã chép, dán vào Zalo';}catch(e){S.toast='Máy chưa cho chép';}toast();});
    on('[data-vbkhurep]',()=>{const day=vb.data?.day||{khu:{}},z=vbVuon();vbSend('khurep',{text:vbKhuText(z,day),n:z.filter(x=>day.khu[x]).length+'/'+z.length}).then(ok=>{if(ok){S.toast='Đã báo cáo khu lên noibo';toast();}});});
    on('[data-vbkhu]',async el=>{const[z,st]=el.dataset.vbkhu.split('|');const note=await askText(st==='Ổn'?'Việc đã làm ở '+z+' (không bắt buộc)':'Ghi ngắn vấn đề ở '+z+' (không bắt buộc)','Lưu');if(note===null)return;vbSend('khu',{z,st,note}).then(ok=>{if(ok&&st==='Cần xử lý'){openTaskForm();setTimeout(()=>{const t=document.querySelector('#nf input[name=title]');if(t)t.value='Xử lý '+z+(note?': '+note:'');},50);}});});
    on('[data-vbinc]',()=>openIncident());
    on('[data-vbquick]',()=>openQuick());
    on('[data-area]',el=>openArea(el.dataset.area));
    on('[data-vbcamp]',()=>{const g=id=>root.querySelector(id)?.value||'';const name=g('#vbCn').trim();if(!name){S.toast='Ghi tên chiến dịch';toast();return;}
      vbSend('camp',{camps:[...(vb.data?.camps||[]),{name,from:g('#vbCf'),to:g('#vbCt'),hnv:+g('#vbCh')||0,vuon:+g('#vbCv')||0}]});});
    on('[data-vbcampdel]',el=>{const L=(vb.data?.camps||[]).slice();L.splice(+el.dataset.vbcampdel,1);vbSend('camp',{camps:L});});
    on('[data-vbhend]',el=>{const c=el.dataset.vbhend,v=p=>root.querySelector('#vb'+p+CSS.escape(c));
      if(!v('O').value){S.toast='Đếm số trẻ lúc về';toast();return;}
      vbSend('hend',{code:c,kin:+v('I').value,kout:+v('O').value,tram:v('T').checked?1:0,dungcu:v('D').checked?1:0,bangiao:v('B').checked?1:0,hnv:v('H').value,note:v('N').value});});
    on('[data-vbclose]',async()=>{if(!await askOk('Khoá ca '+ddmm(vbDate())+' và gửi báo cáo cho chị? Khoá rồi không sửa được.'))return;const day=vb.data.day;vbSend('close',{guests:+root.querySelector('#vbG').value||0,note:root.querySelector('#vbR').value,daily:VB_DAILY.filter(x=>day.daily[x]).length+'/'+VB_DAILY.length});});
    on('[data-vbday]',el=>{const[iso,t]=el.dataset.vbday.split('|');const [y,m,d]=iso.split('-');vh.day=new Date(+y,m-1,+d);vh.doc=null;vh.err='';vh.pick='';vb.open='';if(t==='Supply'){vb.supDay='';vb.ks='doan';}vb.tab=t;render();});
    on('[data-vbshow]',el=>{vb.show=vb.show===el.dataset.vbshow?'':el.dataset.vbshow;render();});
    on('[data-vbgo]',el=>{const[t,k]=el.dataset.vbgo.split('|');vb.tab=t;if(k)vb.ks=k;vb.open='';render();scrollTo(0,0);});
    on('[data-vbdone]',()=>vbSend('done',{n:'5 bước'}).then(ok=>{if(ok){S.toast='Đã báo hoàn thành việc hôm nay';toast();}}));
    on('[data-vbgiao]',()=>openTaskForm());
    on('[data-vbreq]',()=>openRequest());
    on('[data-vbsupday]',el=>{const[y,m,d]=el.dataset.vbsupday.split('-');vh.day=new Date(+y,m-1,+d);vb.tab='Supply';vb.ks='doan';vb.open='';render();scrollTo(0,0);});
    const SK=()=>['in','out','huy','check'].includes(vb.ks)?vb.ks:'in';
    const F=()=>vbF(SK());
    const keep=()=>{const f=F(),g=id=>root.querySelector(id);if(g('#vbSup'))f.sup=g('#vbSup').value;if(g('#vbCost'))f.cost=g('#vbCost').value;if(g('#vbNote'))f.note=g('#vbNote').value;if(g('#vbPaid'))f.paid=g('#vbPaid').checked;if(g('#vbWhy'))f.why=g('#vbWhy').value;
      root.querySelectorAll('[data-vbl]').forEach(el=>{const[i,k]=el.dataset.vbl.split('|');if(f.lines[+i])f.lines[+i][k]=el.value;});};
    const addLine=(m,qty,price)=>{const f=F(),l=f.lines.find(x=>x.m===m);if(l){if(qty!=='')l.qty=String((+l.qty||0)+(+qty||0));if(price)l.price=price;}else f.lines.push({m,qty:qty??'',price:price||''});};
    const findItem=t=>{const M=vb.sup?.mats||{};t=String(t||'').trim();const id=t.replace(/^NVL:/i,'').split(' · ').pop();if(M[id])return id;const n=fold(t.split(' · ')[0]);return Object.keys(M).find(k=>fold(M[k].name)===n)||'';};
    on('[data-vbks]',el=>{keep();vb.ks=el.dataset.vbks;vb.saved='';vb.inew=null;vb.bulkOpen=0;vb.bulkMiss=[];render();});
    on('[data-vballal]',()=>{vb.allAl=1;render();});
    const kf=()=>{vb.kf={q:root.querySelector('#vbKq')?.value||'',type:root.querySelector('#vbKt')?.value||'',khu:(vb.kf||{}).khu||''};render();};
    on('[data-vbkk]',el=>{kf();vb.kf.khu=el.dataset.vbkk;vb.iedit='';render();});
    on('#vbKt',kf,'onchange');on('#vbKq',kf,'onchange');
    on('[data-vblf]',el=>{vb.lf=el.dataset.vblf;render();});
    on('[data-vbi="cat"]',el=>{const z=el.closest('[data-vbitemf]').querySelector('[data-vbsize]');if(z)z.hidden=el.value!=='Quần áo';},'onchange');
    on('#vbLq',el=>{vb.lq=el.value;render();},'onchange');
    on('[data-vbiedit]',el=>{vb.iedit=el.dataset.vbiedit;render();});
    on('[data-vbinew]',el=>{keep();vb.inew={};vb.inewFor=el.dataset.vbinew==='1'?'':el.dataset.vbinew;render();});
    on('[data-vbmiss]',el=>{keep();const x=vb.bulkMiss[+el.dataset.vbmiss];vb.bulkOpen=1;vb.inew={name:x.name,price:x.price,_q:x.qty,_i:+el.dataset.vbmiss};vb.inewFor=SK();render();});
    const post=async body=>{const r=await fetch('vanhanh-bang-api.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF':S.csrf},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw Error(j.error||'Chưa lưu được');vb.sup=j;return j;};
    on('[data-vbidel]',async el=>{if(vb.busy)return;const id=el.dataset.vbidel,nm=(vb.sup.mats[id]||{}).name||id;if(!await askOk('Xoá '+nm+' khỏi kho? Phiếu nhập, xuất cũ vẫn giữ.','Xoá'))return;vb.busy=true;
      try{await post({a:'itemDel',id});S.toast='Đã xoá '+nm+' khỏi kho';toast();}catch(e){S.toast=(S.toastBad = 1, e.message);toast();}finally{vb.busy=false;render();}});
    on('[data-vbisave]',async el=>{if(vb.busy)return;keep();const id=el.dataset.vbisave,box=el.closest('[data-vbitemf]'),v=k=>box.querySelector('[data-vbi="'+k+'"]')?.value;
      const item={id,name:v('name')||'',type:v('type'),cat:v('cat'),u:v('u')||'',price:(+v('price')||0)/vbK(vb.sup.mats[id]||{}),sup:v('sup')||'',size:v('size')||''};vb.busy=true;
      try{const before=new Set(Object.keys(vb.sup.mats));await post({a:'item',item});
        if(id&&v('min')!==undefined&&v('min')!==''&&+v('min')*vbK(vb.sup.mats[id])!==+(vb.sup.min[id]??-1))await post({a:'kho',kind:'min',lines:[{m:id,qty:+v('min')*vbK(vb.sup.mats[id])}]});
        const nids=id?[]:Object.keys(vb.sup.mats).filter(k=>!before.has(k)),nid=nids[0];nids.slice(1).forEach(k=>vb.inewFor&&addLine(k,'',item.price));
        if(nid&&vb.inewFor){const x=vb.inew||{};addLine(nid,x._q??'',x.price||item.price);if(x._i!==undefined)vb.bulkMiss.splice(x._i,1);}
        S.toast=id?'Đã lưu':'Đã thêm '+item.name+' vào kho';vb.inew=null;vb.iedit='';toast();}
      catch(e){S.toast=(S.toastBad = 1, e.message);toast();}finally{vb.busy=false;render();}});
    on('#vbAdd',el=>{const m=findItem(el.value);if(!m){S.toast='Chưa có hàng này, bấm Thêm hàng mới';toast();return;}keep();addLine(m,'');render();setTimeout(()=>root.querySelector('[data-vbl$="|qty"]:last-of-type')?.focus(),30);},'onchange');
    on('[data-vbgrpb]',el=>{const g=el.dataset.vbgrpb;keep();const M=vb.sup.mats,ch=(vb.sup.chung||{})[g]||[];Object.keys(M).filter(m=>M[m].khu===g||ch.includes(m)).forEach(m=>{if(!F().lines.find(x=>x.m===m))F().lines.push({m,qty:''});});vb.ckOpen=1;render();});
    root.querySelectorAll('[data-vbck]').forEach(d=>d.ontoggle=()=>{vb.ckOpen=d.open;});
    on('[data-vbkknew]',el=>{vb.kkNew=!!el.dataset.vbkknew;render();});
    on('[data-vbkkrot]',el=>{vb.kkRot=!!el.dataset.vbkkrot;render();});
    const kkSend=async(body,ok)=>{if(vb.busy)return;vb.busy=true;try{await post(body);vb.kkNew=vb.kkRot=false;S.toast=ok;toast();load(false,'nav');}catch(e){S.toast=(S.toastBad = 1, e.message);toast();}finally{vb.busy=false;render();}};
    on('[data-vbkkadd]',()=>{const v=i=>root.querySelector(i).value;kkSend({a:'kkNew',khu:v('#kkKhu'),who:v('#kkWho'),due:v('#kkDue')},'Đã tạo phiếu và giao '+v('#kkWho'));});
    on('[data-vbkkdel]',async el=>{if(await askOk('Huỷ phiếu '+el.dataset.vbkkdel+'? Việc giao kèm cũng huỷ.','Huỷ phiếu'))kkSend({a:'kkDel',id:el.dataset.vbkkdel},'Đã huỷ phiếu');});
    on('[data-vbkkrots]',()=>kkSend({a:'kkRot',on:root.querySelector('#kkOn').checked?1:0,who:root.querySelector('#kkRw').value,khu:[...root.querySelectorAll('[data-kkr]:checked')].map(x=>x.dataset.kkr)},'Đã lưu lịch kiểm'));
    on('[data-vbbulk]',()=>{keep();const t=root.querySelector('#vbBulk')?.value||'';vb.bulkMiss=[];let n=0;
      t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).forEach(line=>{const p=line.includes('\t')||line.includes(';')||line.includes('|')?line.split(/\t|;|\|/).map(x=>x.trim()):(/^(.*?),\s*([\d.,]+)\s*(?:,\s*([\d.,]+))?\s*$/.exec(line)||[null,line]).slice(1);
        const name=p[0]||'',qty=String(p[1]||'').replace(',','.'),price=String(p[2]||'').replace(/\./g,'').replace(',','.');if(!name)return;const m=findItem(name);
        if(m){addLine(m,qty,price);n++;}else vb.bulkMiss.push({name,qty,price});});
      vb.bulkOpen=1;S.toast='Đã đưa '+n+' dòng vào phiếu'+(vb.bulkMiss.length?', '+vb.bulkMiss.length+' hàng chưa có mã':'');toast();render();});
    on('[data-vbl]',el=>{const[i,k]=el.dataset.vbl.split('|');if(F().lines[+i])F().lines[+i][k]=el.value;keep();setTimeout(()=>{const fa=document.activeElement?.dataset?.vbl;render();if(fa)document.querySelector('[data-vbl="'+fa+'"]')?.focus();},0);},'onchange');
    on('[data-vblx]',el=>{keep();F().lines.splice(+el.dataset.vblx,1);render();});
    on('[data-vbclr]',()=>{F().lines=[];render();});
    on('[data-vbfill]',el=>{const r=vbNeeds(vbDayEv(vbDate()),1);if(!r)return;const k=el.dataset.vbfill;vb.forms=vb.forms||{};
      vb.forms[k]={lines:r.rows.filter(x=>!x.fresh&&(k==='out'||x.short>0)).map(x=>({m:x.m,qty:String(Math.ceil((k==='out'?x.q:x.short)*1000)/1000),price:''})),note:'Cho đoàn ngày '+ddmm(vbDate()),why:'Dùng cho đoàn'};vb.ks=k;render();scrollTo(0,0);});
    on('[data-vbkho]',async el=>{keep();const k=el.dataset.vbkho,f=vbF(k);if(vb.busy)return;
      if(f.lines.some(l=>l.qty===''||isNaN(+l.qty))){S.toast=k==='check'?'Ghi số đếm thực tế cho mọi dòng (đếm 0 thì ghi 0)':'Ghi số lượng cho mọi dòng';toast();return;}
      vb.busy=true;
      try{await post({a:'kho',kind:k,src:vb.src||'',lines:f.lines.map(l=>{const n=vbK(vb.sup.mats[l.m]||{});return {m:l.m,qty:String(Math.round(+l.qty*n*1000)/1000),price:+l.price>0?String(+l.price/n):''};}),note:k==='out'||k==='huy'?[f.why||(k==='huy'?'Hư hỏng':'Dùng cho đoàn'),f.note].filter(Boolean).join(' · '):f.note||'',sup:f.sup||'',cost:f.cost||'',paid:!!f.paid});vb.forms[k]={lines:[]};vb.saved=k;vb.bulkMiss=[];S.toast='Đã lưu '+(vb.sup.last||'phiếu');toast();}
      catch(e){S.toast=(S.toastBad = 1, e.message);toast();}finally{vb.busy=false;render();}});
    on('[data-vbprint]',el=>{const s=vb.sup,M=s.mats,L=(s.log||[]).filter(x=>(!vb.lf||x.k===vb.lf||(vb.lf==='quay'&&(x.k==='ban'||x.k==='hoan')))&&(!vb.lq||fold([x.code,x.by,x.ref,x.sup,...Object.keys(x.d||{}).map(m=>(M[m]||{}).name||m)].join(' ')).includes(fold(vb.lq))));const x=L[+el.dataset.vbprint];if(!x)return;
      const w=window.open('','_blank');if(!w)return;w.document.write('<!DOCTYPE html><meta charset="utf-8"><title>'+esc(x.code||'Phiếu kho')+'</title><style>body{font:13px Arial;margin:16mm}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:4px 6px;text-align:left}</style><h2>'+esc(VB_KN[x.k]||x.k)+' '+esc(x.code||'')+'</h2><p>Vườn Của Ngoại · '+esc(x.at)+' · '+esc(x.by)+(x.sup?' · NCC: '+esc(x.sup):'')+'</p><p>'+esc(x.ref||'')+'</p><table><tr><th>Hàng</th><th>Số lượng</th><th>Đơn giá</th></tr>'+Object.entries(x.d||{}).map(([m,v])=>'<tr><td>'+esc((M[m]||{}).name||m)+'</td><td>'+vbQ(v/vbK(M[m]||{}))+' '+esc(vbU(M[m]||{}))+'</td><td>'+(x.p&&x.p[m]?vbVnd(x.p[m]*vbK(M[m]||{})):'')+'</td></tr>').join('')+'</table>'+(x.cost?'<p>Tổng: <b>'+vbVnd(x.cost)+'</b></p>':'')+'<p style="margin-top:40px">Người lập ký: ____________ &nbsp; Người nhận/giao ký: ____________</p><script>onload=()=>print()<\/script>');w.document.close();});
    on('[data-vbtool]',el=>{const i=el.dataset.vbtool.indexOf('|'),t=el.dataset.vbtool.slice(0,i),cid=el.dataset.vbtool.slice(i+1);if(window.ChotDoan?.openTool)window.ChotDoan.openTool(cid,t);});
    const sc=root.querySelector('#vbScan');if(sc)sc.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const v=sc.value;sc.value='';keep();vbScanCode(v);}};
    on('[data-vbcam]',()=>{keep();vbCamToggle();});
    const v0=root.querySelector('#vbVid');if(v0&&vb.cam&&v0.srcObject!==vb.cam){v0.srcObject=vb.cam;v0.play().catch(()=>{});}
    const la=root.querySelector('#vbLbAll');if(la)la.onchange=()=>root.querySelectorAll('[data-vblb]').forEach(x=>x.checked=la.checked);
    on('[data-vblabel]',()=>{const ids=[...root.querySelectorAll('[data-vblb]:checked')].map(x=>x.dataset.vblb);if(!ids.length){S.toast='Chọn nguyên vật liệu cần in tem';toast();return;}vbLabels(ids);});
    on('[data-vbreopen]',async()=>{if(await askOk('Mở lại ca đã khoá?'))vbSend('reopen',{});});
  }
  function vhBind(){
    const root=document.getElementById('vh');
    if(!vh.doc&&!vh.err&&!vh.saving)vhSend('read');
    const move=d=>{if(!d||vh.saving)return;vh.day=d;vh.pick='';vh.doc=null;vh.err='';vb.open='';render()};
    const dt=root.querySelector('#vhDate');if(dt)dt.onchange=e=>move(pdate(e.target.value));
    vbBind(root);
    root.querySelectorAll('[data-vht]').forEach(el=>el.onchange=()=>{
      if(vh.saving){el.checked=!el.checked;return}
      vhSend('tick',{plan:el.dataset.vht,i:+el.dataset.i,done:el.checked});
    });
    root.querySelectorAll('[data-vh]').forEach(el=>el.onclick=()=>{
      if(vh.saving)return;
      const [a,b]=el.dataset.vh.split(':'),i=+b;
      if(a==='day')return move(vhDay(vh.day,i-(vh.day.getDay()+6)%7));
      if(a==='sync'){vb.date='';vb.sup=null;move(vh.day);load(true);window.ChotDoan?.reload?.();return}
      if(a==='tab'){vh.tab=b;render();return}
      if(!vh.doc?.boss)return;
      if(a==='pick'){vh.pick=vhGroups(vh.day)[i].id;render();return}
      const g=vhPlan(),plan=g.id,p=vh.doc.plans[plan],x=p?.items[i],sig=vhSig(g);
      const send=fields=>vhSend(a,{plan,i,sig,...fields});
      if(a==='create'){
        const lines=vhSteps(g.retail);
        if(g.ev.some(e=>e.raw['Yêu cầu riêng']||e.raw['Ghi chú khách']))lines.splice(2,0,'Điều hành · Xác nhận yêu cầu riêng và bàn giao trực tiếp cho người phụ trách');
        vhForm('Chuẩn bị · '+g.title,'<p>Mỗi dòng là một bước. Bổ sung khu, giờ và yêu cầu bàn giao. Chỉ ghi nội dung có thể chia sẻ với người nhận.</p><textarea style="width:100%;min-height:38vh" name="steps" required>'+esc(lines.join('\n'))+'</textarea>',v=>send({items:v.steps.split('\n').map(s=>s.trim()).filter(Boolean)}));
      }
      if(a==='ack'&&confirm('Bỏ toàn bộ dấu hoàn thành để kiểm lại? Các Task OS đã giao vẫn giữ nguyên.'))send({});
      if(a==='assign')vhForm('Người phụ trách','<p>'+esc(x.text)+'</p><select name="uid"><option value="">Chung · quản trị kiểm tra</option>'+Object.entries(vh.doc.staff).map(([u,n])=>'<option value="'+esc(u)+'" '+(u===x.uid?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select><p>Người nhận thấy dòng này. Phân lại sẽ bỏ dấu hoàn thành.</p>',send);
      if(a==='task'&&confirm('Tạo việc trên Task OS cho '+vh.doc.staff[x.uid]+'? Người có quyền Task OS cũng có thể xem nội dung này.\n'+x.text))send({});
      if(a==='stock'){
        const r=Object.values(p.stock)[i]||{};
        vhForm('Kiểm kê tại khu','<label>Món hoặc vật tư và đơn vị<input name="item" required '+(r.item?'readonly':'')+' value="'+esc(r.item||'')+'"></label>'+['start','in','out','end'].map((k,j)=>'<label>'+['Tồn đầu','Nhập','Đã dùng','Thực đếm cuối'][j]+'<input name="'+k+'" required type="number" min="0" step="any" value="'+(r[k]||0)+'"></label>').join(''),send);
      }
      if(a==='close'){
        if(p.sig!==sig||p.items.some(y=>!y.done))return alert('Vào Lịch khách kiểm lại các bước trước khi kết ca.');
        vhForm('Khóa ca · '+g.title,'<label>Khách thực tế<input name="actual" type="number" required min="0"></label><label>Bàn giao khu, chênh lệch và việc cần Sale theo dõi<textarea name="report" required></textarea></label><p>Chỉ quản trị xem báo cáo. Khóa xong không thể sửa.</p>',v=>send({...v,actual:+v.actual}));
      }
    });
  }

  /* ---------- khởi động ---------- */
  async function boot() {
    try {
      const me = await api('me');
      if (me.user.lang === 'en') { location.replace('work.php' + location.search); return; }
      S.user = me.user; S.csrf = me.csrf;
      render(); await load(false);
      const tq = new URLSearchParams(location.search).get('task'); if (tq) { history.replaceState(null, '', location.pathname + location.hash); if (D.tasks().some((x) => x['Mã'] === tq)) openTask(tq); }
    } catch (e) { if (!S.user) renderLogin(); }
  }
  // Không tự làm mới theo giờ (trang tự nhảy khi đang xem). Số mới lấy khi chị bấm chuyển trang, chuyển tab, hoặc bấm ↻ Làm mới.
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data === 'noiquy-ok' && S.user) S.user.noiquy = false; });
  window.addEventListener('hashchange', () => { S.q = ''; render(); if (S.user && !S.loading && Date.now() - (S.loadedAt || 0) > 15000) load(false, 'nav'); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.user && !S.loading && Date.now() - (S.loadedAt || 0) > 60000) load(false, 'bg'); });
  boot();
})();

/* VCN Nội bộ · giao diện (không cần build) */
(() => {
  'use strict';
  const $app = document.getElementById('app');
  const S = { user: null, csrf: '', data: null, loading: false, err: '', taskView: 'mine', custView: 'pipeline', q: '' };

  const PAGES = [
    { id: 'homnay', ic: '☀️', name: 'Hôm nay' },
    { id: 'dinhhuong', ic: '🧭', name: 'Định hướng' },
    { id: 'booking', ic: '📅', name: 'Booking' },
    { id: 'khach', ic: '🤝', name: 'Khách' },
    { id: 'vuon', ic: '🌳', name: 'Khu vườn' },
    { id: 'viec', ic: '✅', name: 'Việc' },
    { id: 'thuchi', ic: '💵', name: 'Thu chi' },
    { id: 'quantri', ic: '⚙️', name: 'Quản trị', only: 'chi' },
  ];

  /* ---------- tiện ích ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = (strings, ...vals) => strings.reduce((a, s, i) => a + s + (i < vals.length ? vals[i] : ''), '');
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
  const days = (d) => (d ? Math.round((d - today()) / 864e5) : null);
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const whenBox = (d) => d ? h`<div class="when">${WD[d.getDay()]}<b>${d.getDate()}</b>th${d.getMonth() + 1}</div>` : '<div class="when">?</div>';
  const rel = (d) => { const n = days(d); if (n === null) return ''; if (n === 0) return 'hôm nay'; if (n === 1) return 'ngày mai'; if (n === -1) return 'hôm qua'; return n > 0 ? `còn ${n} ngày` : `${-n} ngày trước`; };
  const has = (s, q) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .includes(q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'));
  const matchQ = (o) => !S.q || Object.values(o).some((v) => has(v, S.q));
  const isMine = (who) => S.user && who && has(who, S.user.name.split(' ').slice(-1)[0]);

  function chipFor(s) {
    s = String(s || '');
    if (/hoàn thành|đã cọc|đã xác nhận|xong|thắng|có trái chín|^có$/i.test(s)) return 'green';
    if (/chờ|đang|gửi|cần|follow|non|ra hoa/i.test(s)) return 'amber';
    if (/hủy|huỷ|thua|làm lại|trễ|không|tạm dừng/i.test(s)) return 'red';
    return 'blue';
  }
  const chip = (s) => (s ? h`<span class="chip ${chipFor(s)}">${esc(s)}</span>` : '');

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
    return j;
  }

  /* ---------- đăng nhập ---------- */
  function renderLogin(msg = '') {
    const setup = S.needSetup;
    $app.innerHTML = h`<div class="login"><form class="card form" id="lf">
      <h1>🌿 Vườn Của Ngoại</h1>
      <p>${setup ? 'Cài đặt lần đầu: tạo tài khoản của chị.' : 'Hệ thống nội bộ. Đăng nhập bằng số điện thoại và mã PIN.'}</p>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ''}
      ${setup ? '<label>Mã cài đặt<input name="code" required autocomplete="off"></label><label>Tên hiển thị<input name="name" required></label>' : ''}
      <label>Số điện thoại<input name="phone" inputmode="tel" autocomplete="username" required></label>
      <label>Mã PIN${setup ? ' (4–8 số)' : ''}<input name="pin" class="pin" type="password" inputmode="numeric" pattern="\\d{4,8}" autocomplete="current-password" required></label>
      <button class="btn">${setup ? 'Tạo và vào' : 'Vào'}</button>
      <p style="margin:0;font-size:12px">Máy này sẽ nhớ đăng nhập 30 ngày. Quên PIN thì nhắn chị đặt lại.</p>
    </form></div>`;
    document.getElementById('lf').onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      try { await api(setup ? 'setup' : 'login', f); S.needSetup = false; boot(); } catch (err) { renderLogin(err.message); }
    };
  }

  /* ---------- khung trang ---------- */
  const route = () => (location.hash.slice(1) || 'homnay').split('?')[0];
  const pagesFor = () => PAGES.filter((p) => !p.only || p.only === S.user.role);

  function frame(title, content) {
    const cur = route();
    const nav = pagesFor().map((p) => h`<a href="#${p.id}" class="${p.id === cur ? 'on' : ''}"><span class="ic">${p.ic}</span>${p.name}</a>`).join('');
    const d = S.data;
    const at = d && d._at ? new Date(d._at * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
    return h`<div class="shell">
      <aside class="side"><div class="brand">🌿 Vườn Của Ngoại<small>Hệ thống nội bộ</small></div>
        <nav class="nav">${nav}</nav>
        <div class="me">${esc(S.user.name)}<br><small>${esc(S.user.roleName)}</small><br><button id="out">Đăng xuất</button></div></aside>
      <main class="main">
        <div class="top"><h1>${title}</h1><div class="sync">${at ? 'Cập nhật ' + at : ''}<button id="rf">${S.loading ? 'Đang lấy…' : '↻ Làm mới'}</button></div></div>
        ${d && d._demo ? '<div class="banner">Đang xem bằng dữ liệu mẫu. Khi nối Google Sheets, số liệu thật sẽ hiện ở đây.</div>' : ''}
        ${d && d._stale ? `<div class="banner">Chưa lấy được dữ liệu mới (${esc(d._stale)}). Đang hiện bản gần nhất.</div>` : ''}
        ${S.err ? `<div class="msg err">${esc(S.err)}</div>` : ''}
        ${content}
      </main>
      <nav class="tabbar">${nav}</nav></div>`;
  }

  function render() {
    if (!S.user) return renderLogin();
    if (!S.data) { $app.innerHTML = frame('Đang mở…', '<div class="empty">Đang lấy dữ liệu từ Google Sheets…</div>'); bindFrame(); return; }
    const id = route();
    const p = pagesFor().find((x) => x.id === id) || PAGES[0];
    const fn = VIEWS[p.id];
    $app.innerHTML = frame(p.ic + ' ' + p.name, fn());
    bindFrame();
    (BIND[p.id] || (() => {}))();
  }

  function bindFrame() {
    const o = document.getElementById('out');
    if (o) o.onclick = async () => { await api('logout', {}).catch(() => {}); S.user = null; renderLogin(); };
    const r = document.getElementById('rf');
    if (r) r.onclick = () => load(true);
  }

  async function load(force) {
    S.loading = true; S.err = ''; if (S.data) render();
    try { S.data = (await api('data', null, force ? '&refresh=1' : '')).data; }
    catch (e) { S.err = e.message; if (!S.data) S.data = {}; }
    S.loading = false; render();
  }

  /* ---------- dữ liệu dẫn xuất ---------- */
  const D = {
    bookings: () => (S.data.bookings || []).map((b) => ({ ...b, _d: pdate(b['Ngày trải nghiệm']) })).sort((a, b) => (a._d || 0) - (b._d || 0)),
    upcoming: (n = 7) => D.bookings().filter((b) => { const k = days(b._d); return k !== null && k >= 0 && k <= n; }),
    tasks: () => (S.data.tasks || []).map((t) => ({ ...t, _d: pdate(t['Deadline']) })),
    openTasks: () => D.tasks().filter((t) => !/Hoàn thành|Đã hủy/.test(t['Trạng thái'])),
    myTasks: () => D.openTasks().filter((t) => isMine(t['Người phụ trách'])),
    careMonth: () => (S.data.care || []).filter((c) => { const d = pdate(c['Ngày follow tiếp']); if (!d) return /cần/i.test(c['Trạng thái follow-up']); const t = today(); return d.getFullYear() === t.getFullYear() && d.getMonth() <= t.getMonth(); }),
    pipeOpen: () => (S.data.pipeline || []).filter((p) => !/thắng|thua|hủy|huỷ|hoàn tất|đã chốt/i.test(p['Giai đoạn'])),
    projects: () => (S.data.projects || []).filter((p) => !/hoàn thành|tạm dừng|hủy/i.test(p['Trạng thái kế hoạch'])),
  };

  const bookingLi = (b) => h`<li>${whenBox(b._d)}<div class="body">
      <div class="t">${esc(b['Khách / đoàn'])}</div>
      <div class="s">${esc(b['Chương trình'])}${b['Ca'] ? ' · ca ' + esc(b['Ca']) : ''}${b['Giờ đến'] ? ' · đến ' + esc(b['Giờ đến']) : ''} · <b>${num(b['Tổng khách'])}</b> khách${b['Phụ trách'] ? ' · ' + esc(b['Phụ trách']) : ''}</div>
      ${b['Phần ăn'] ? `<div class="s">🍚 ${esc(b['Phần ăn'])}</div>` : ''}
      ${b['Yêu cầu riêng'] ? `<div class="s">⚠️ ${esc(b['Yêu cầu riêng'])}</div>` : ''}
    </div>${chip(b['Tình trạng cọc'] || b['Giai đoạn'])}</li>`;

  const taskLi = (t) => h`<li class="task" data-task="${esc(t['Mã công việc'])}"><div class="body">
      <div class="t">${esc(t['Công việc'])}</div>
      <div class="s">${esc(t['Người phụ trách'] || 'Chưa giao')}${t['Deadline'] ? ' · hạn ' + esc(t['Deadline']) + (t._d ? ' (' + rel(t._d) + ')' : '') : ''}${t['Mức độ ưu tiên'] ? ' · ' + esc(t['Mức độ ưu tiên']) : ''}</div>
      ${t['Kết quả cần đạt'] ? `<div class="s">🎯 ${esc(t['Kết quả cần đạt'])}</div>` : ''}
    </div>${chip(t._d && days(t._d) < 0 && !/Hoàn thành/.test(t['Trạng thái']) ? 'Trễ hạn' : t['Trạng thái'])}</li>`;

  const careLi = (c) => h`<li><div class="body">
      <div class="t">${esc(c['Tên đơn vị'])}</div>
      <div class="s">Lần gần nhất ${esc(c['Ngày đến gần nhất'] || '?')} · ${num(c['Số khách gần nhất'])} khách · ${num(c['Số lần đặt thật'])} lần đặt${c['Phụ trách'] ? ' · ' + esc(c['Phụ trách']) : ''}</div>
      <div class="s">👉 ${esc(c['Hành động tiếp'] || 'Gọi hỏi kế hoạch')}${c['SĐT ưu tiên'] && String(c['SĐT ưu tiên']).length >= 9 ? ` · <a href="tel:${esc(c['SĐT ưu tiên'])}">${esc(c['SĐT ưu tiên'])}</a> · <a href="https://zalo.me/${esc(c['SĐT ưu tiên'])}" target="_blank" rel="noopener">Zalo</a>` : ''}</div>
    </div>${chip(c['Trạng thái follow-up'])}</li>`;

  const list = (items, fn, empty = 'Chưa có gì.') => (items.length ? `<ul class="list">${items.map(fn).join('')}</ul>` : `<div class="empty">${empty}</div>`);

  /* ---------- các trang ---------- */
  const VIEWS = {
    homnay() {
      const up = D.upcoming(7), guests = up.reduce((a, b) => a + num(b['Tổng khách']), 0);
      const mine = D.myTasks(), care = D.careMonth(), g = (S.data.garden || {}).days || [];
      const hi = new Date().getHours();
      return h`<p style="margin:-8px 0 16px;color:var(--muted)">Chào ${esc(S.user.name)}, ${hi < 11 ? 'chúc buổi sáng nhẹ nhàng' : hi < 17 ? 'chiều làm việc vui' : 'cuối ngày rồi, xem lại việc nha'} 🌿</p>
      <div class="grid g4" style="margin-bottom:14px">
        <a class="card stat go" href="#booking" style="text-decoration:none;color:inherit"><b>${up.length}</b><span>đoàn trong 7 ngày</span></a>
        <a class="card stat go" href="#booking" style="text-decoration:none;color:inherit"><b>${guests}</b><span>khách sắp đến</span></a>
        <a class="card stat go" href="#viec" style="text-decoration:none;color:inherit"><b>${mine.length}</b><span>việc của tôi đang mở</span></a>
        <a class="card stat go" href="#khach?care" style="text-decoration:none;color:inherit"><b>${care.length}</b><span>khách cần chăm tháng này</span></a>
      </div>
      <div class="grid g2">
        <div class="card"><h2>📅 Đoàn sắp tới<a class="more" href="#booking">Xem hết</a></h2>${list(up.slice(0, 6), bookingLi, 'Không có đoàn trong 7 ngày tới.')}</div>
        <div class="card"><h2>✅ Việc của tôi<a class="more" href="#viec">Xem hết</a></h2>${list(mine.sort((a, b) => (a._d || 9e15) - (b._d || 9e15)).slice(0, 6), taskLi, 'Không có việc đang mở. 👏')}</div>
        <div class="card"><h2>🌳 Vườn mấy ngày tới<a class="more" href="#vuon">Chi tiết</a></h2>${list(g.slice(0, 5), (x) => h`<li>${whenBox(pdate(x['Ngày']))}<div class="body"><div class="t">${x['Mở cửa'] === 'Có' ? 'Mở cửa' : 'Nghỉ'} · đã đặt ${num(x['Đã đặt'])}${x['Khách tối đa'] ? '/' + num(x['Khách tối đa']) : ''}</div><div class="s">${esc(x['Trái cây hôm đó'] || x['Ghi chú'] || '')}</div></div></li>`, 'Chưa có lịch.')}</div>
        <div class="card"><h2>🤝 Khách cần chăm<a class="more" href="#khach?care">Xem hết</a></h2>${list(care.slice(0, 5), careLi, 'Tháng này chưa có khách cần chăm.')}</div>
      </div>`;
    },

    dinhhuong() {
      const ps = D.projects(), all = S.data.projects || [];
      return h`<p style="margin:-8px 0 16px;color:var(--muted)">Các dự án chiến lược đang chạy. Mỗi bạn xem mình đóng góp vào đâu.</p>
      <div class="grid g2">${ps.length ? ps.map((p) => h`<div class="card proj">
          <div class="row">${chip(p['Trạng thái kế hoạch'])}<span class="chip">${esc(p['Project ID'])}</span>${p['Bộ phận đã phân công'] ? `<span class="chip blue">${esc(p['Bộ phận đã phân công'])}</span>` : ''}</div>
          <div class="t">${esc(p['Tên dự án chiến lược'])}</div>
          <p>${esc(String(p['Mục đích và đầu ra'] || '').split('\n')[0])}</p>
          ${p['KPI'] ? `<div class="kpi">🎯 ${esc(p['KPI'])}${p['Mức mục tiêu'] ? ' · mục tiêu ' + esc(p['Mức mục tiêu']) : ''}${p['Kết quả thực tế'] ? ' · đạt ' + esc(p['Kết quả thực tế']) : ''}</div>` : ''}
          ${p['Kết thúc dự kiến'] ? `<div class="kpi">⏱ ${esc(p['Bắt đầu dự kiến'])} → ${esc(p['Kết thúc dự kiến'])}</div>` : ''}
        </div>`).join('') : '<div class="card empty">Chưa có dự án đang chạy.</div>'}</div>
      <p style="color:var(--muted);font-size:13px">${all.length - ps.length} dự án đã xong hoặc tạm dừng không hiện ở đây.</p>`;
    },

    booking() {
      const bs = D.bookings().filter(matchQ);
      const fut = bs.filter((b) => days(b._d) === null || days(b._d) >= 0), past = bs.filter((b) => days(b._d) < 0).reverse();
      const total = fut.reduce((a, b) => a + num(b['Tổng khách']), 0);
      return h`<div class="filters"><input id="q" placeholder="Tìm trường, chương trình, người phụ trách…" value="${esc(S.q)}"></div>
      <div class="card" style="margin-bottom:14px"><h2>Sắp tới · ${fut.length} đoàn · ${total} khách</h2>${list(fut, bookingLi, 'Chưa có booking sắp tới.')}</div>
      <div class="card"><h2>Đã qua (gần nhất)</h2>${list(past.slice(0, 15), bookingLi, 'Chưa có.')}</div>`;
    },

    khach() {
      const care = location.hash.includes('care') || S.custView === 'care';
      const seg = h`<div class="seg"><button data-cv="pipeline" class="${care ? '' : 'on'}">Đang theo đuổi</button><button data-cv="care" class="${care ? 'on' : ''}">Cần chăm lại</button></div>`;
      const filt = h`<div class="filters">${seg}<input id="q" placeholder="Tìm khách…" value="${esc(S.q)}"></div>`;
      if (care) {
        const c = (S.data.care || []).filter(matchQ);
        const m = D.careMonth().filter(matchQ);
        return filt + h`<div class="card" style="margin-bottom:14px"><h2>Cần chăm tháng này · ${m.length}</h2>${list(m, careLi)}</div>
          <div class="card"><h2>Tất cả khách cũ cần theo dõi · ${c.length}</h2>${list(c.slice(0, 40), careLi)}</div>`;
      }
      const ps = D.pipeOpen().filter(matchQ);
      const stages = [...new Set(ps.map((p) => p['Giai đoạn'] || 'Chưa phân loại'))];
      return filt + h`<div class="kanban">${stages.map((s) => {
        const items = ps.filter((p) => (p['Giai đoạn'] || 'Chưa phân loại') === s);
        return h`<div class="col"><h3>${esc(s)}<span>${items.length}</span></h3>${items.map((p) => h`<div class="mini">
          <div class="t">${esc(p['Khách hàng'])}</div>
          <div class="s">${esc(p['Nhu cầu / chương trình'])}</div>
          ${p['Hành động tiếp'] ? `<div class="s">👉 ${esc(p['Hành động tiếp'])}${p['Ngày hành động'] ? ' · ' + esc(p['Ngày hành động']) : ''}</div>` : ''}
          <div class="s">${esc([p['Phụ trách'], p['Tỉnh / thành'], p['Nguồn']].filter(Boolean).join(' · '))}</div></div>`).join('')}</div>`;
      }).join('') || '<div class="empty">Chưa có cơ hội đang mở.</div>'}</div>`;
    },

    vuon() {
      const g = S.data.garden || { days: [], trees: [] };
      return h`<div class="grid g2">
        <div class="card"><h2>📅 Lịch mở cửa</h2><table class="tbl"><tr><th>Ngày</th><th>Mở</th><th class="num">Đã đặt</th><th class="num">Còn nhận</th><th class="hide-sm">Ghi chú</th></tr>
          ${(g.days || []).map((x) => h`<tr><td>${esc(x['Thứ'])} ${esc(x['Ngày'])}</td><td>${chip(x['Mở cửa'])}</td><td class="num">${esc(x['Đã đặt'])}</td><td class="num">${esc(x['Còn nhận'])}</td><td class="hide-sm">${esc(x['Trái cây hôm đó'] || x['Ghi chú'])}</td></tr>`).join('')}</table></div>
        <div class="card"><h2>🌳 Cây trái</h2><table class="tbl"><tr><th>Cây</th><th>Tình trạng</th><th>Cho hái</th><th class="hide-sm">Mùa</th></tr>
          ${(g.trees || []).map((x) => h`<tr><td><b>${esc(x['Cây'])}</b></td><td>${chip(x['Tình trạng'])}</td><td>${esc(x['Cho hái?'])}</td><td class="hide-sm">${esc(x['Mùa'])}</td></tr>`).join('')}</table></div>
      </div><p style="color:var(--muted);font-size:13px">Sửa tình trạng khu vườn tại vuoncuangoai.com/quay → tab Vận hành.</p>`;
    },

    viec() {
      const mine = S.taskView === 'mine';
      let ts = (mine ? D.myTasks() : D.openTasks()).filter(matchQ);
      ts.sort((a, b) => (a._d || 9e15) - (b._d || 9e15));
      const done = D.tasks().filter((t) => /Hoàn thành/.test(t['Trạng thái']) && (!mine || isMine(t['Người phụ trách']))).filter(matchQ);
      return h`<div class="filters"><div class="seg"><button data-tv="mine" class="${mine ? 'on' : ''}">Việc của tôi</button><button data-tv="all" class="${mine ? '' : 'on'}">Cả nhà</button></div>
        <input id="q" placeholder="Tìm việc…" value="${esc(S.q)}"></div>
        <div class="card" style="margin-bottom:14px"><h2>Đang mở · ${ts.length}</h2>${list(ts, taskLi, 'Không có việc đang mở.')}</div>
        <div class="card"><h2>Đã xong gần đây</h2>${list(done.slice(-10).reverse(), taskLi, 'Chưa có.')}</div>
        <p style="color:var(--muted);font-size:13px">Bấm vào một việc để cập nhật trạng thái và báo cáo. Thay đổi ghi thẳng vào Task OS.</p>`;
    },

    thuchi() {
      const q = S.data.quick || [];
      const pj = D.projects();
      return h`<div class="grid g2">
        <form class="card form" id="qf"><h2>Nhập nhanh</h2>
          <div class="tt"><button type="button" data-t="Thu" class="thu">＋ Thu</button><button type="button" data-t="Chi" class="chi on">－ Chi</button></div>
          <label>Số tiền<input name="amount" inputmode="numeric" placeholder="Ví dụ 350000" required></label>
          <label>Nội dung<input name="content" placeholder="Mua phân bón, thu cọc trường ABC…" required></label>
          <label>Ngày<input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
          <label>Hình thức<select name="method"><option>Tiền mặt</option><option>Chuyển khoản</option><option>Khác</option></select></label>
          <label>Dự án (nếu có)<select name="project"><option value="">—</option>${pj.map((p) => `<option>${esc(p['Project ID'])}</option>`).join('')}</select></label>
          <div id="qmsg"></div>
          <button class="btn">Gửi</button>
          <p style="margin:0;font-size:12px;color:var(--muted)">Khoản này vào tab Nhập nhanh ở trạng thái Chờ đối soát. Tài chính đối soát chứng từ rồi mới ghi sổ.</p>
        </form>
        <div class="card"><h2>${S.user.role === 'chi' ? 'Nhập nhanh gần đây (tất cả)' : 'Khoản tôi đã nhập'}</h2>
          ${q.length ? h`<table class="tbl"><tr><th>Ngày</th><th>Nội dung</th><th class="num">Số tiền</th><th class="hide-sm">Trạng thái</th></tr>
          ${q.slice().reverse().map((x) => h`<tr><td>${esc(x['Ngày giao dịch'])}</td><td>${esc(x['Nội dung'])}<div class="s" style="font-size:12px;color:var(--muted)">${esc(x['Người nhập'])}</div></td>
            <td class="num ${x['Thu / Chi'] === 'Thu' ? 'in' : 'out'}">${x['Thu / Chi'] === 'Thu' ? '+' : '−'}${money(x['Số tiền'])}</td><td class="hide-sm">${chip(x['Trạng thái'])}</td></tr>`).join('')}</table>` : '<div class="empty">Chưa có khoản nào.</div>'}
        </div></div>`;
    },

    quantri() {
      return h`<div class="grid g2"><div class="card"><h2>Người dùng</h2><div id="ul" class="empty">Đang tải…</div></div>
        <form class="card form" id="uf"><h2>Thêm hoặc sửa người dùng</h2>
          <label>Số điện thoại<input name="phone" inputmode="tel" required></label>
          <label>Tên<input name="name" required></label>
          <label>Vai trò<select name="role"><option value="sale">Sale · Phát triển SP</option><option value="dieuhanh">Điều hành · Vận hành</option><option value="chi">Chị (quản trị)</option></select></label>
          <label>Mã PIN mới (4–8 số, để trống nếu không đổi)<input name="pin" inputmode="numeric" pattern="\\d{4,8}"></label>
          <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="active" checked style="width:auto"> Cho phép đăng nhập</label>
          <div id="umsg"></div><button class="btn">Lưu</button>
          <p style="margin:0;font-size:12px;color:var(--muted)">Đổi PIN hoặc khoá thì máy cũ của người đó tự đăng xuất.</p>
        </form></div>`;
    },
  };

  /* ---------- gắn sự kiện ---------- */
  function bindSearch() {
    const q = document.getElementById('q');
    if (!q) return;
    q.oninput = () => { S.q = q.value; const pos = q.selectionStart; render(); const n = document.getElementById('q'); n.focus(); n.setSelectionRange(pos, pos); };
  }

  const BIND = {
    booking: bindSearch,
    khach() {
      bindSearch();
      document.querySelectorAll('[data-cv]').forEach((b) => (b.onclick = () => { S.custView = b.dataset.cv; if (location.hash !== '#khach') history.replaceState(null, '', '#khach'); render(); }));
    },
    viec() {
      bindSearch();
      document.querySelectorAll('[data-tv]').forEach((b) => (b.onclick = () => { S.taskView = b.dataset.tv; render(); }));
      bindTasks();
    },
    homnay: () => bindTasks(),
    thuchi() {
      const f = document.getElementById('qf');
      let type = 'Chi';
      f.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { type = b.dataset.t; f.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); }));
      f.amount.oninput = () => { const n = num(f.amount.value); f.amount.value = n ? n.toLocaleString('vi-VN') : ''; };
      f.onsubmit = async (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(f));
        const [y, m, d] = (v.date || '').split('-');
        const btn = f.querySelector('.btn'); btn.disabled = true;
        try {
          await api('quick', { ...v, type, date: d ? `${d}/${m}/${y}` : '' });
          S.data = (await api('data')).data; render();
          document.getElementById('qmsg').innerHTML = '<div class="msg ok">Đã gửi. Cảm ơn nha!</div>';
        } catch (err) { document.getElementById('qmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
      };
    },
    async quantri() {
      const box = document.getElementById('ul'), f = document.getElementById('uf');
      const draw = async () => {
        const j = await api('users');
        box.className = '';
        box.innerHTML = j.users.length ? `<ul class="list">${j.users.map((u) => h`<li data-u='${esc(JSON.stringify(u))}' style="cursor:pointer"><div class="body"><div class="t">${esc(u.name)}</div><div class="s">${esc(u.phone)} · ${esc(j.roles[u.role])}</div></div>${u.active ? chip('Đang dùng') : '<span class="chip red">Đã khoá</span>'}</li>`).join('')}</ul>` : '<div class="empty">Chưa có ai.</div>';
        box.querySelectorAll('[data-u]').forEach((li) => (li.onclick = () => { const u = JSON.parse(li.dataset.u); f.phone.value = u.phone; f.name.value = u.name; f.role.value = u.role; f.active.checked = u.active; f.pin.value = ''; f.name.focus(); }));
      };
      draw().catch((e) => (box.textContent = e.message));
      f.onsubmit = async (e) => {
        e.preventDefault();
        try { await api('saveUser', { phone: f.phone.value, name: f.name.value, role: f.role.value, pin: f.pin.value, active: f.active.checked }); f.reset(); f.active.checked = true; document.getElementById('umsg').innerHTML = '<div class="msg ok">Đã lưu.</div>'; draw(); }
        catch (err) { document.getElementById('umsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; }
      };
    },
  };

  function bindTasks() {
    document.querySelectorAll('[data-task]').forEach((li) => (li.onclick = () => openTask(li.dataset.task)));
  }

  function openTask(code) {
    const t = D.tasks().find((x) => x['Mã công việc'] === code);
    if (!t) return;
    const ST = ['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành', 'Cần làm lại', 'Đã hủy'];
    let st = t['Trạng thái'] || 'Chưa làm';
    const el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML = h`<form class="card form"><h2>${esc(t['Công việc'])}</h2>
      <div class="s" style="color:var(--muted);font-size:13px">${esc(t['Mã công việc'])} · ${esc(t['Người phụ trách'] || 'Chưa giao')}${t['Deadline'] ? ' · hạn ' + esc(t['Deadline']) : ''}</div>
      ${t['Kết quả cần đạt'] ? `<div>🎯 ${esc(t['Kết quả cần đạt'])}</div>` : ''}
      <label>Trạng thái</label><div class="status-pick">${ST.map((s) => `<button type="button" data-s="${s}" class="${s === st ? 'on' : ''}">${s}</button>`).join('')}</div>
      <label>Báo cáo kết quả<textarea name="report" placeholder="Làm được gì, còn vướng gì…">${esc(t['Báo cáo kết quả'])}</textarea></label>
      <div id="tmsg"></div>
      <div class="row"><button class="btn">Lưu vào Task OS</button><button type="button" class="btn ghost" data-close>Đóng</button></div></form>`;
    document.body.appendChild(el);
    const close = () => el.remove();
    el.onclick = (e) => { if (e.target === el || e.target.hasAttribute('data-close')) close(); };
    el.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { st = b.dataset.s; el.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); }));
    el.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const btn = el.querySelector('.btn'); btn.disabled = true;
      try {
        await api('task', { row: t._row, code, status: st, report: e.target.report.value });
        close(); S.data = (await api('data')).data; render();
      } catch (err) { el.querySelector('#tmsg').innerHTML = `<div class="msg err">${esc(err.message)}</div>`; btn.disabled = false; }
    };
  }

  /* ---------- khởi động ---------- */
  async function boot() {
    try {
      const me = await api('me');
      S.user = me.user; S.csrf = me.csrf;
      render(); load(false);
    } catch (e) { if (!S.user) renderLogin(); }
  }
  window.addEventListener('hashchange', () => { S.q = ''; if (route() !== 'khach' || location.hash.includes('care')) S.custView = location.hash.includes('care') ? 'care' : S.custView; render(); });
  boot();
})();

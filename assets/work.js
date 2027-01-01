/* Trang Việc tiếng Anh cho nhân sự nước ngoài (chị giao 23/12/2026). Máy chủ ghép câu tiếng Anh ở app/viec-en.php.
   Báo cáo ghi qua api.php a=task, giống trang tiếng Việt, nên chị và Duy xem như bình thường. */
(() => {
  const $app = document.getElementById('app');
  const S = { user: null, csrf: '', tasks: [], reports: [], leave: null, missing: 0, tab: '', tick: {}, open: '', kpi: null, ky: 'm' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()).split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
  const pdate = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; };
  const fmt = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  /* ---------- máy chủ ---------- */
  const ERR = [[/Số điện thoại hoặc mã PIN/, 'Wrong phone number or PIN.'], [/Nhập sai nhiều lần/, 'Too many wrong tries. Please wait 15 minutes.'], [/Phiên đã cũ/, 'Please reload the page and try again.'],
    [/Cần đăng nhập/, 'Please sign in again.'], [/Không tìm thấy việc/, 'This task has changed. Please reload the page.'], [/quá 10MB/, 'This file is too big (over 10 MB).'],
    [/Loại file/, 'This file type cannot be sent. Please send a photo.'], [/đính kèm/, 'Your account cannot send photos yet. Please tell Duy.'], [/lần nghỉ sát ngày/, 'You have used all your short-notice days off this year. Pick a later date, or call the owner.'], [/Ngày nghỉ đã qua/, 'This date has passed. Please pick another day.'], [/tối đa 31 ngày/, 'You can ask for up to 31 days at a time.'], [/Không tìm thấy đơn nghỉ|Đơn này đã huỷ/, 'This request has changed. Please reload the page.'],
    [/chưa có quyền|bộ phận khác/, 'Your account cannot do this. Please tell Duy.']];
  const enErr = (m) => { const x = ERR.find(([r]) => r.test(m || '')); return x ? x[1] : 'It did not work. Please try again, or tell Duy.'; };
  async function api(a, body, q = '') {
    let r, j;
    try {
      r = await fetch('api.php?a=' + a + q, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json', 'X-CSRF': S.csrf } : {}, body: body ? JSON.stringify(body) : undefined });
      j = await r.json();
    } catch (_) { throw new Error('No connection. Please check the internet and try again.'); }
    if (r.status === 401 && a !== 'login') { S.user = null; login(); }
    if (!j.ok) throw new Error(enErr(j.error));
    return j;
  }
  function toast(t) { document.querySelectorAll('.w-toast').forEach((x) => x.remove()); const d = document.createElement('div'); d.className = 'w-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3500); }

  /* ---------- kỳ lặp: giống period(), planned(), missed(), doneNow() ở assets/app.js và app/kpi.php, sửa bên đó thì sửa bên này ---------- */
  function period(cyc) {
    const c = fold(cyc);
    if (/(truoc|sau) moi doan/.test(c) && !/hang /.test(c)) return 0; // chỉ theo đoàn, xem cycDoan()
    if (/hang ngay/.test(c)) return 1;
    const m = c.match(/(\d)\s*[–-]?\s*(\d)?\s*ngay/); if (m) return +(m[2] || m[1]);
    if (/hai tuan/.test(c)) return 14;
    if (/hang tuan|cuoi tuan/.test(c)) return 'w';
    if (/hang quy|3 thang/.test(c)) return 'q';
    if (/6 thang|hai lan\/nam/.test(c)) return 182;
    if (/hang thang/.test(c)) return 'm';
    if (/hang nam/.test(c)) return 365;
    return 0;
  }
  /** Thứ hẹn trong ngoặc của Chu kỳ: 1 = thứ Hai … 7 = Chủ nhật. */
  const DOW = { hai: 1, ba: 2, tu: 3, nam: 4, sau: 5, bay: 6 };
  const cycIn = (c) => (fold(c).match(/\(([^)]*)\)/) || [])[1] || '';
  const cycDays = (c) => cycIn(c).split(/,| va /).map((x) => { x = x.trim(); if (/chu nhat/.test(x)) return 7; const m = x.match(/(?:^|thu )(hai|ba|tu|nam|sau|bay)$/); return m ? DOW[m[1]] : 0; }).filter(Boolean);
  const REC0 = new Date(2026, 11, 24), BLK0 = new Date(2026, 11, 21), dowOf = (d) => d.getDay() || 7;
  const dayN = (a, b) => Math.round((a - b) / 864e5), addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  /** Việc gắn với đoàn: "Trước mỗi đoàn trường (2 ngày)" (không ghi số thì trước 1 ngày), "Sau mỗi đoàn trường" (ngay ngày đoàn tới). null = không gắn. */
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const cycDoan = (c) => { const f = fold(c); return /truoc moi doan/.test(f) ? { k: 'truoc', n: +((f.match(/truoc moi doan[^(,]*\((\d+) ngay/) || [])[1] || 1) } : /sau moi doan/.test(f) ? { k: 'sau', n: 0 } : null; };
  /** Ngày d phải làm vì có đoàn: theo cycDoan, hoặc chữ "ngày có đoàn" trong ngoặc. Ngày có đoàn do máy chủ gửi, không kèm tên khách. */
  const doanDay = (c, d) => { const g = cycDoan(c); return (!!g || /co doan/.test(cycIn(c))) && (S.doan || []).includes(isoOf(addD(d, g ? g.n : 0))); };
  /** Lần hẹn theo đoàn gần nhất tính tới hôm nay; trễ thì còn nhắc tới ngày đoàn tới (việc trước đoàn) hoặc hai ngày sau (việc sau đoàn). */
  const nearDoan = (t) => { const c = t.cycle, g = cycDoan(c), back = g ? g.n || 2 : 0; if (t.kind === 'job') return null; for (let i = 0; i <= back; i++) { const x = addD(today(), -i); if (doanDay(c, x)) return x; } return null; };
  function planned(t, d) {
    const p = period(t.cycle), ds = cycDays(t.cycle), inn = cycIn(t.cycle);
    if (t.kind === 'job') return false;
    if (doanDay(t.cycle, d)) return true;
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
  /** Ngày hẹn gần nhất trong kỳ này đã qua mà chưa làm. */
  function missed(t) {
    if (t.kind === 'job' || isDone(t) || planned(t, today())) return null;
    const p = period(t.cycle), d = today(); if (p === 1) return null; const nd = nearDoan(t);
    const born = /giao việc$/.test(t.upd) ? pdate(t.upd) : null; // việc mới giao không nhắc ngày hẹn trước lúc giao
    const back = p === 'w' || p === 14 ? dowOf(d) - 1 : p === 'm' ? d.getDate() - 1 : p === 'q' ? 91 : p === 182 || p === 365 ? 30 : 0;
    if (!p) return nd && nd >= REC0 && !(born && nd < born) ? nd : null;
    for (let i = 1; i <= back; i++) { const x = addD(d, -i); if (x < REC0 || (born && x < born) || (p === 'q' && Math.floor(x.getMonth() / 3) !== Math.floor(d.getMonth() / 3))) return null; if (planned(t, x)) return x; }
    return null;
  }
  const forToday = (t) => t.kind !== 'job' && (planned(t, today()) || !!missed(t));
  function lastDone(t) { return pdate(/· .*(sửa|giao|tạo|chia lại)/.test(t.upd) ? t.hist[0] : t.upd); }
  function isDone(t) {
    if (t.kind === 'job') return /Hoàn thành|Chờ kiểm tra/.test(t.status);
    const last = lastDone(t), p = period(t.cycle), d = today();
    const near = nearDoan(t); if (near && (!p || +near === +d)) return !!last && last >= near;
    if (!last || !p) return false;
    if (p === 'q') return Math.floor(last.getMonth() / 3) === Math.floor(d.getMonth() / 3) && last.getFullYear() === d.getFullYear();
    if (p === 'm') return last.getMonth() === d.getMonth() && last.getFullYear() === d.getFullYear();
    if (p === 'w') { const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return last >= mon; }
    if ((p === 182 || p === 365) && cycDays(t.cycle).length) return last.getFullYear() === d.getFullYear() && (p === 365 || (last.getMonth() < 6) === (d.getMonth() < 6));
    if (p === 14 && cycDays(t.cycle).length) return last >= addD(BLK0, Math.floor(dayN(d, BLK0) / 14) * 14);
    return Math.round((d - last) / 864e5) < p;
  }
  const MON = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], NTH = ['', '1st', '2nd', '3rd', '4th', '5th'];
  /** "Hằng tháng (tuần 2, thứ Ba)" → "Every month · 2nd Tuesday". */
  function cycleEn(cyc) {
    const c = fold(cyc), p = period(cyc), inn = cycIn(cyc), m = c.match(/(\d)\s*[–-]\s*(\d)\s*ngay/), ds = cycDays(cyc).map((n) => DAY[n]), w = inn.match(/tuan (\d)/);
    const base = m ? `Every ${m[1]}–${m[2]} days` : p === 1 && ds.length ? '' : ({ 1: 'Every day', w: /cuoi tuan/.test(c) ? 'Every weekend' : 'Every week', 14: 'Every 2 weeks', m: 'Every month', q: 'Every 3 months', 182: 'Every 6 months', 365: 'Every year' })[p]
      || (p ? `Every ${p} days` : /truoc moi doan/.test(c) ? (cycDoan(cyc).n > 1 ? cycDoan(cyc).n + ' days before each school group' : 'The day before each school group') : /sau moi doan/.test(c) ? 'After each school group' : 'When needed');
    const last = inn.match(/tre nhat (.*)$/), at = c.match(/truoc (\d{1,2}[:h]\d{2})/), nd = (inn.match(/(?:^|, *)ngay (\d{1,2})$/) || [])[1];
    const day = last ? (ds[0] || '') + (ds[1] ? ', ' + ds[1] + ' at the latest' : '') : (w ? NTH[w[1]] + ' ' : '') + ds.join(', ') + (nd ? 'day ' + nd : '') + (/dau quy/.test(inn) ? ' of the first month' : /giua quy/.test(inn) ? ' of the second month' : /cuoi quy/.test(inn) ? ' of the third month' : '');
    const mo = p === 182 || p === 365 ? ((inn.match(/thang ([\d, va]+)/) || [])[1] || '').split(/\D+/).filter(Boolean).map((n) => MON[n]).join(' and ') : '';
    return [base, (ds.length || nd ? day : '') + (mo ? ' of ' + mo : '') + (/co doan/.test(inn) ? ', and school group days' : ''), at ? 'before ' + at[1].replace('h', ':') : ''].filter(Boolean).join(' · ');
  }

  /* ---------- chữ ---------- */
  const ST = { 'Chưa làm': 'To do', 'Đang làm': 'In progress', 'Chờ kiểm tra': 'Waiting for check', 'Hoàn thành': 'Done', 'Cần làm lại': 'Please redo' };
  const gt = (vi) => 'https://translate.google.com/?sl=vi&tl=en&op=translate&text=' + encodeURIComponent(vi);
  /** Câu tiếng Anh to, câu gốc tiếng Việt nhỏ bên dưới. link: cho bấm Google Dịch khi chưa có bản dịch. */
  const two = (x, link) => x.en ? `<b>${esc(x.en)}</b>${x.vi ? `<span class="w-vi" lang="vi">${esc(x.vi)}</span>` : ''}`
    : `<b lang="vi">${esc(x.vi)}</b>${link ? `<a class="w-vi" target="_blank" rel="noopener" href="${esc(gt(x.vi))}">Translate with Google</a>` : '<span class="w-vi">Not translated yet</span>'}`;
  const chip = (t, c) => `<span class="chip ${c}">${esc(t)}</span>`;
  const by = (k) => S.tasks.filter((t) => t.kind === k);
  const G = [['w', 'This week'], ['m', 'This month'], ['q', 'This quarter'], ['o', 'Other']];
  const grp = (t) => { const p = period(t.cycle); return p === 'w' || p === 14 ? 'w' : p === 'm' || p === 'q' ? p : 'o'; };

  /* ---------- trang ---------- */
  function row(t) {
    const done = isDone(t), job = t.kind === 'job', d = job ? pdate(t.due) : null, late = d && !done && d < today(), miss = job ? null : missed(t);
    const sub = job ? [(late && /làm lại/.test(t.status) ? chip('Late', 'red') + ' ' : '') + chip(late && !/làm lại/.test(t.status) ? 'Late' : ST[t.status] || t.status, late || /làm lại/.test(t.status) ? 'red' : done ? 'green' : 'amber'), d ? `<span class="${late ? 'w-late' : ''}">Due ${fmt(d)}</span>` : ''].join(' ')
      : (miss ? `<span class="w-late">Planned ${fmt(miss)}, not done</span> · ` : '') + `<span class="muted">${esc(cycleEn(t.cycle))}</span>`;
    return `<li>${done ? '<span class="w-ok" aria-label="Done">✓</span>' : job ? '' : `<input type="checkbox" data-tick="${esc(t.code)}" ${S.tick[t.code] ? 'checked' : ''} aria-label="Done: ${esc(t.title.en || t.title.vi)}">`}
      <button class="w-t" data-open="${esc(t.code)}">${two(t.title)}<span class="small">${sub}</span></button>
      <button class="w-more" data-open="${esc(t.code)}">${job ? 'Open' : '📷 Photo'}</button></li>`;
  }
  const card = (h, a) => a.length ? `<div class="card" style="margin-bottom:12px"><h2>${h}</h2><ul class="w-list">${a.map(row).join('')}</ul></div>` : '';
  const doneBox = (h, a) => a.length ? `<details class="card" style="margin-bottom:12px"><summary>${h} · ${a.length}</summary><ul class="w-list">${a.map(row).join('')}</ul></details>` : '';
  const empty = (t) => `<div class="card"><div class="empty">${t}</div></div>`;
  function repeatList(a, groups, none) {
    const todo = a.filter((t) => !isDone(t));
    return (groups ? G.map(([k, n]) => card(n, todo.filter((t) => grp(t) === k))).join('') : card('To do today', todo.sort((a, b) => !!missed(b) - !!missed(a))))
      + (todo.length ? '' : empty(a.length ? 'All done. Great job! 👏' : none)) + doneBox('Already reported', a.filter(isDone));
  }
  /** Lịch tuần này: ngày nào làm việc gì; việc ngày nào cũng làm gom một chỗ. */
  function weekView(a) {
    const t0 = today(), mon = addD(t0, 1 - dowOf(t0)), ev = a.filter((t) => { const p = period(t.cycle); return p >= 1 && p <= 3 && !cycDays(t.cycle).length; }), rest = a.filter((t) => !ev.includes(t));
    const li = (t) => `<li><button class="w-t" data-open="${esc(t.code)}">${two(t.title)}</button></li>`;
    const days = [...Array(7)].map((_, i) => addD(mon, i)).map((d) => [d, rest.filter((t) => planned(t, d))]);
    return `<div class="card" style="margin-bottom:12px"><h2>This week</h2>${ev.length ? `<details><summary>Daily tasks · ${ev.length}</summary><ul class="w-list">${ev.map(li).join('')}</ul></details>` : ''}
      ${days.map(([d, x]) => `<div class="w-day${+d === +t0 ? ' on' : ''}"><p class="w-lab">${fmt(d)}${+d === +t0 ? ' · Today' : ''}</p>${x.length ? `<ul class="w-list">${x.map(li).join('')}</ul>` : `<p class="small muted" style="margin:0">${ev.length ? 'Daily tasks only' : 'No tasks'}</p>`}</div>`).join('')}</div>`;
  }
  const RES = { bo: 'Not reported', tre: 'Reported late', lai: 'Sent back to redo', dat: 'On time' };
  function kpiView() {
    const seg = `<div class="seg" style="margin-bottom:10px">${[['w', 'This week'], ['m', 'This month'], ['t', 'Last month']].map(([v, n]) => `<button data-ky="${v}" class="${S.ky === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const k = S.kpi; if (!k) return seg + empty(S.kpiErr || 'Loading…');
    const r = k.row, st = new Date(k.start + 'T00:00');
    return seg + (today() <= st ? `<div class="banner" style="margin:0 0 10px">Scoring starts on <b>${fmt(st)}</b>. You will see your first score the next morning.</div>` : '')
      + (r ? `<div class="card" style="margin-bottom:12px"><div class="w-score">${r.score === null ? '–' : r.score}<span class="small muted"> / 100</span></div>
        <p style="margin:8px 0 0">${r.off ? 'You are off today.' : r.today[1] ? `Today you have reported <b>${r.today[0]} of ${r.today[1]}</b> tasks.` : 'No tasks planned today.'}</p>
        ${r.n ? `<p class="small muted" style="margin:4px 0 0">${r.dat} on time · ${r.tre} late · ${r.lai} to redo · ${r.bo} not reported</p>` : ''}</div>
        ${r.miss.length ? `<div class="card" style="margin-bottom:12px"><h2>Where you lost points</h2><ul class="w-list">${r.miss.map((m) => `<li><div class="w-t" style="cursor:default">${two(m.title)}<span class="small">${fmt(new Date(m.d + 'T00:00'))} · ${m.mien ? 'Not counted' : m.k === 'tru' ? `−${m.pt} points, by ${esc(m.by)}` : RES[m.r]}</span></div></li>`).join('')}</ul></div>` : ''}` : empty('No score yet.'))
      + `<div class="card"><h2>How the score works</h2><ul style="margin:0;padding-left:18px"><li>Report on time: full points.</li><li>Report late, or sent back to redo: half points.</li><li>No report: 0 points.</li><li>A weekly task is on time on any day of that week. Monthly tasks are on time if done within the month.</li><li>Weekly, monthly and assigned tasks count double.</li><li>Approved days off do not count.</li><li>Serious or safety mistakes: the owner takes points off directly, with a reason.</li></ul></div>`;
  }
  function render() {
    if (!S.user) return;
    if (S.open === '!inc' || S.open === '!fb') return reportForm(S.open.slice(1));
    if (S.open === '!add') return addForm();
    if (S.open === '!off') return leaveForm();
    if (S.open) return detail();
    const day = todays(), job = by('job'), rec = by('rec'), left = (a) => a.filter((t) => !isDone(t)).length;
    if (!S.tab) S.tab = day.length || !job.length ? 'day' : 'job';
    const tabs = [['day', 'Today', left(day)], ['job', 'Assigned', left(job)], ['rec', 'My week', null], ['kpi', 'My score', null]];
    const jobs = job.slice().sort((a, b) => (pdate(a.due) || 9e15) - (pdate(b.due) || 9e15));
    const body = S.tab === 'day' ? (left(job) ? `<div class="banner" style="margin:0 0 10px">You also have <b>${left(job)}</b> assigned ${left(job) === 1 ? 'task' : 'tasks'}. <a href="#" data-tab="job">Open</a></div>` : '') + repeatList(day, false, 'No tasks planned for today.')
      : S.tab === 'job' ? card('To do', jobs.filter((t) => !isDone(t))) + (left(job) ? '' : empty('No assigned tasks left. 👏')) + doneBox('Finished', jobs.filter(isDone))
      : S.tab === 'rec' ? weekView(S.tasks.filter((t) => t.kind !== 'job')) + (rec.length ? '<p class="w-lab" style="margin:18px 0 8px">My other repeating tasks</p>' + repeatList(rec, true, '') : '') : kpiView();
    const g = S.tab === 'day' && Array.isArray(S.guests) ? S.guests : null, sum = (a) => a.reduce((t, x) => t + (+x.n || 0), 0), walk = g ? g.filter((x) => x.k === 'le') : [];
    const visit = !g ? '' : `<div class="card"><p class="w-lab">Visitors today</p>${g.length ? g.filter((x) => x.k === 'doan').map((x) => `<p style="margin:4px 0">Group: <b>${+x.n || '?'} people</b>${x.at ? `, arriving at <b>${esc(x.at)}</b>` : ', time not set'}</p>`).join('') + (walk.length ? `<p style="margin:4px 0">Families: <b>${sum(walk)} people</b> in ${walk.length} booking${walk.length === 1 ? '' : 's'}</p>` : '') : '<p style="margin:0">No visitors booked today.</p>'}</div>`;
    const n = picked().length, bar = S.tab === 'day' || (S.tab === 'rec' && rec.length);
    $app.innerHTML = `<main class="w"><div class="w-top"><img src="assets/logo.png" alt=""><h1>Hi ${esc(S.user.name)}<small>${fmt(today())}</small></h1><button class="btn ghost" id="wr">Refresh</button></div>
      <div class="w-tabs">${tabs.map(([k, t, c]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}">${t}<b>${c === null ? '' : c + ' left'}</b></button>`).join('')}</div>
      ${canSend('inc') || canSend('fb') || S.leave ? `<div class="w-say">${canSend('inc') ? '<button data-open="!inc">⚠️ Report a problem</button>' : ''}${canSend('fb') ? '<button data-open="!fb">💬 Send feedback</button>' : ''}${S.leave ? '<button data-open="!off">🌴 Ask for a day off</button>' : ''}</div>` : ''}
      ${S.user.noiquy ? '<div class="banner"><b>Please read the garden rules.</b> <a href="noi-quy.php?lang=en">Open, about 7 minutes</a></div>' : ''}
      ${bar ? '<p class="small muted" style="margin:0 0 10px">Tick what you have done, then press <b>Send report</b> before 9 pm. To add a photo, open the task.</p>' : ''}${visit}${S.tab !== 'kpi' && canAdd() ? '<button class="btn ghost w-add" data-open="!add">＋ Add a task</button>' : ''}${body}
      <div class="w-foot">${S.user.lang === 'en' ? '' : '<button id="wdef">Always open in English</button>'}<button id="wnq">Garden rules</button><button id="wvi">Vietnamese version</button><button id="wout">Sign out</button></div></main>
      ${bar && n ? `<div class="w-bar"><button class="btn sun" id="wsend">Send report · ${n} ${n === 1 ? 'task' : 'tasks'}</button></div>` : ''}`;
    bind();
  }
  const todays = () => S.tasks.filter(forToday);
  const picked = () => (S.tab === 'rec' ? by('rec') : todays()).filter((t) => S.tick[t.code] && !isDone(t));
  const on = (sel, fn) => document.querySelectorAll(sel).forEach((b) => (b.onclick = (e) => { e.preventDefault(); fn(b, e); }));
  const openTask = (code) => { S.y = scrollY; history.pushState({ open: code }, ''); S.open = code; render(); scrollTo(0, 0); };
  function bind() {
    on('[data-tab]', (b) => { S.tab = b.dataset.tab; if (S.tab === 'kpi') loadKpi(); render(); });
    on('[data-ky]', (b) => { S.ky = b.dataset.ky; loadKpi(); render(); });
    on('[data-open]', (b) => openTask(b.dataset.open));
    on('#wr', (b) => { b.disabled = true; b.textContent = 'Loading…'; load(true); });
    on('#wout', async () => { try { await api('logout', {}); } catch (_) {} S.user = null; login(); });
    on('#wnq', () => { location.href = 'noi-quy.php?lang=en'; });
    on('#wvi', () => { location.href = './?vi=1'; });
    on('#wdef', async () => { try { await api('lang', { lang: 'en' }); S.user.lang = 'en'; toast('Saved. The site will open in English.'); render(); } catch (e) { toast(e.message); } });
    on('#wsend', sendTicks);
    document.querySelectorAll('[data-tick]').forEach((c) => (c.onchange = () => { if (c.checked) S.tick[c.dataset.tick] = 1; else delete S.tick[c.dataset.tick]; const y = scrollY; render(); scrollTo(0, y); }));
  }
  /** Hiện ngay trên máy, không chờ tải lại. */
  function mark(t, status, report) {
    const n = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
    t.upd = n + ' · ' + S.user.name;
    if (t.kind === 'job') { t.status = status; t.report = report; t.redo = null; } else t.hist.unshift(t.upd + ': ' + (report || 'done'));
  }
  async function sendTicks(b) {
    const a = picked(); b.disabled = true; let ok = 0, err = '';
    for (const t of a) {
      b.textContent = `Sending ${ok + 1} of ${a.length}…`;
      try { await api('task', { row: t.row, code: t.code, status: 'Xong lượt này', report: 'done' }); mark(t, '', ''); delete S.tick[t.code]; ok++; } catch (e) { err = e.message; break; }
    }
    if (!S.user) return;
    render(); toast(err ? `${ok} of ${a.length} sent. ${err}` : 'Report sent. Thank you!'); if (ok) load();
  }

  /* ---------- chọn ảnh ---------- */
  const photoBox = `<div class="w-pick"><label>📷 Take photo<input type="file" accept="image/*" capture="environment" hidden data-ph></label><label>🖼️ Choose photos<input type="file" accept="image/*" multiple hidden data-ph></label></div>
        <div class="w-ph" id="wph"></div>`;
  function bindPhotos(ph, max) {
    const draw = () => { document.getElementById('wph').innerHTML = ph.map((x, i) => `<div><img src="${x.url}" alt="Photo ${i + 1}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join(''); on('[data-rm]', (b) => { URL.revokeObjectURL(ph.splice(+b.dataset.rm, 1)[0].url); draw(); }); };
    document.querySelectorAll('[data-ph]').forEach((inp) => (inp.onchange = () => { for (const f of inp.files) { if (ph.length >= max) { toast(`You can send up to ${max} photos.`); break; } ph.push({ f, url: URL.createObjectURL(f) }); } inp.value = ''; draw(); }));
  }
  const packPhotos = async (ph, b) => { const files = []; for (const x of ph) { b.textContent = `Preparing photo ${files.length + 1} of ${ph.length}…`; files.push(await pack(x.f)); } return files; };

  /* ---------- báo sự cố, góp ý (chị dặn 28/12). Giá trị gửi đi là tiếng Việt, khớp QC_KINDS và form góp ý ở app.js ---------- */
  const MARK = '\n— Gửi từ trang tiếng Anh'; // khớp VE_MARK ở app/viec-en.php
  const KIND = { inc: [['An toàn', '🩹 Safety, someone hurt'], ['Cây / khu vườn', '🌳 Plants, garden'], ['Cơ sở vật chất', '🔧 Something broken'], ['Khách phàn nàn', '🙋 Guest complaint'], ['Món / bếp', '🍲 Food, kitchen'], ['Booking / vé', '🎟️ Booking, tickets'], ['Nhân sự / phối hợp', '👥 Team, staff'], ['Khác', 'Other']],
    fb: [['Đề xuất', '💡 New idea'], ['Khó dùng', '🤔 Hard to use'], ['Lỗi', '🐞 Not working'], ['Khác', 'Other']] };
  const LEVEL = [['Thường', 'Normal'], ['Cao', 'High'], ['Khẩn', 'Urgent']];
  const ABOUT = [['SOP / quy trình', 'How we work'], ['Trang noibo', 'This website'], ['Khác', 'Something else']];
  const RST = { 'Mới': ['Sent', 'amber'], 'Đã xem': ['Seen', 'blue'], 'Đang xử lý': ['In progress', 'blue'], 'Theo dõi thêm': ['Watching', 'blue'], 'Đã xong': ['Fixed', 'green'], 'Đã nghiệm thu': ['Done', 'green'], 'Không áp dụng': ['Not used', ''] };
  const can = (p) => (S.user.perms || []).includes(p), canSend = (k) => S.user.lang === 'en' || can(k === 'inc' ? 'suco' : 'gopy');
  const plain = (s) => s.replace(/^[^\w]+/, '');
  function reportForm(k) {
    const inc = k === 'inc', ph = [], v = { kind: '', level: 'Thường', system: ABOUT[0][0] }, photos = !inc || can('dinh_kem');
    const opts = (name, a) => `<div class="w-st" role="group">${a.map(([x, n]) => `<button type="button" data-v="${name}" data-x="${esc(x)}" class="${v[name] === x ? 'on' : ''}" aria-pressed="${v[name] === x}">${n}</button>`).join('')}</div>`;
    const sent = S.reports.filter((r) => r.k === k);
    $app.innerHTML = `<main class="w w-det"><button class="w-back" id="wb">‹ Back</button>
      <div class="card"><h2>${inc ? '⚠️ Report a problem' : '💬 Send feedback'}</h2><p class="small muted" style="margin:8px 0 0">${inc ? 'Tell us what happened in the garden. If someone is hurt, call Duy first.' : 'Tell us what is hard, what is missing, or what we can do better.'} You can write in English. Please do not write phone numbers or children's names.</p></div>
      <form id="wf"><div class="card">
        <p class="w-lab">What kind?</p>${opts('kind', KIND[k])}
        <label class="w-lab" for="wtx" style="display:block;margin-top:14px">${inc ? 'What happened?' : 'Your feedback'}</label>
        <textarea id="wtx" maxlength="2000" placeholder="${inc ? 'What do you see? When did it start?' : 'What is it about? What should we change?'}"></textarea>
        ${inc ? `<label class="w-lab" for="wpl" style="display:block;margin-top:12px">Where? (optional)</label><input id="wpl" class="w-in" maxlength="100" placeholder="For example: pond, kitchen, gate">
        <label class="w-lab" for="wdn" style="display:block;margin-top:12px">What did you do about it? (optional)</label><input id="wdn" class="w-in" maxlength="500" placeholder="For example: closed the path, told Duy">
        <p class="w-lab" style="margin-top:12px">How urgent?</p>${opts('level', LEVEL).replace('w-st', 'w-st w-st3')}`
        : `<p class="w-lab" style="margin-top:12px">About</p>${opts('system', ABOUT).replace('w-st', 'w-st w-st3')}`}
        ${photos ? `<p class="w-lab" style="margin-top:12px">Photos (optional)</p>${photoBox}` : ''}
      </div><div id="wmsg" role="alert"></div>
      <div class="w-bar"><button class="btn sun" id="wsave">Send</button></div></form>
      ${sent.length ? `<div class="card"><h2>What you sent</h2><ul class="w-list">${sent.map((r) => { const s = RST[r.status] || [r.status, '']; return `<li><div class="w-t" style="cursor:default"><span class="small">${chip(s[0], s[1])} <span class="muted">${esc(plain((KIND[k].find(([x]) => x === r.kind) || ['', 'Other'])[1]))} · ${esc(r.at)}</span></span><div style="white-space:pre-line">${esc(r.text)}</div>${r.reply ? `<div class="w-re"><p class="w-lab">Reply</p>${two(r.reply, true)}</div>` : ''}</div></li>`; }).join('')}</ul></div>` : ''}</main>`;
    on('#wb', () => history.back());
    on('[data-v]', (b) => { v[b.dataset.v] = b.dataset.x; document.querySelectorAll(`[data-v="${b.dataset.v}"]`).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
    if (photos) bindPhotos(ph, 10);
    document.getElementById('wf').onsubmit = async (e) => {
      e.preventDefault(); const b = document.getElementById('wsave'), val = (id) => document.getElementById(id).value.trim(), text = val('wtx');
      const fail = (t) => { const m = document.getElementById('wmsg'); if (!m) return; m.innerHTML = `<div class="msg err">${esc(t)}</div>`; m.scrollIntoView({ block: 'center' }); b.disabled = false; b.textContent = 'Send'; };
      document.getElementById('wmsg').innerHTML = '';
      if (!v.kind) return fail('Please choose what kind it is.');
      if (text.length < 5) return fail('Please write a few words first.');
      b.disabled = true;
      try {
        const files = await packPhotos(ph, b); b.textContent = 'Sending…';
        const body = { kind: v.kind, content: text + MARK, files };
        if (inc) await api('incident', { ...body, level: v.level, areaName: val('wpl'), done: val('wdn'), source: 'Khác', group: 'Khác' });
        else await api('feedback', { ...body, level: 'Bình thường', system: v.system });
        history.back(); toast(inc ? 'Problem reported. Thank you!' : 'Feedback sent. Thank you!'); load();
      } catch (err) { fail(err.message); }
    };
  }

  /* ---------- tự thêm việc cho mình (chị dặn 28/12): một lần, hằng ngày, theo tuần. Chữ Chu kỳ viết giống cycBind() ở app.js ---------- */
  const canAdd = () => S.user.lang === 'en' || can('giao_viec');
  const cycText = (k, days) => {
    if (k === 'day' || days.length === 7) return 'Hằng ngày';
    const a = days.slice().sort(), w = a.filter((n) => n < 7).map((n) => ['', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy'][n]).join(', ');
    return `${a.length === 1 ? 'Hằng tuần' : 'Hằng ngày'} (${[w ? 'thứ ' + w : '', a.includes(7) ? 'Chủ nhật' : ''].filter(Boolean).join(', ')})`;
  };
  function addForm() {
    let k = 'one', days = [];
    $app.innerHTML = `<main class="w w-det"><button class="w-back" id="wb">‹ Back</button>
      <div class="card"><h2>＋ Add a task</h2><p class="small muted" style="margin:8px 0 0">This task is for you. The owner and Duy can see it too. To change or stop it later, tell Duy.</p></div>
      <form id="wf"><div class="card">
        <label class="w-lab" for="wtx">What will you do?</label><input id="wtx" class="w-in" maxlength="250" placeholder="For example: Water the new seedlings">
        <p class="w-lab" style="margin-top:14px">How often?</p><div class="w-st w-st3" role="group">${[['one', 'One time'], ['day', 'Every day'], ['week', 'Every week']].map(([v, n]) => `<button type="button" data-k="${v}" class="${v === k ? 'on' : ''}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>
        <div id="wdays" hidden><p class="w-lab" style="margin-top:12px">Which days?</p><div class="w-st w-st7" role="group">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-d="${n}" aria-pressed="false" aria-label="${DAY[n]}">${DAY[n].slice(0, 3)}</button>`).join('')}</div></div>
        <label id="wdue" class="w-lab" style="display:block;margin-top:12px">Finish by<input id="wdt" class="w-in" type="date" min="${isoOf(today())}" value="${isoOf(today())}"></label>
        <label id="whr" class="w-lab" style="display:block;margin-top:12px" hidden>What time? (optional)<input id="wtm" class="w-in" type="time"></label>
        <label class="w-lab" for="wnt" style="display:block;margin-top:12px">Notes (optional)</label><textarea id="wnt" maxlength="800"></textarea>
      </div><div id="wmsg" role="alert"></div><div class="w-bar"><button class="btn sun" id="wsave">Add task</button></div></form></main>`;
    const $ = (id) => document.getElementById(id);
    on('#wb', () => history.back());
    on('[data-k]', (b) => { k = b.dataset.k; document.querySelectorAll('[data-k]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('wdays').hidden = k !== 'week'; $('wdue').style.display = k === 'one' ? 'block' : 'none'; $('whr').style.display = k === 'one' ? 'none' : 'block'; });
    $('whr').style.display = 'none'; $('whr').hidden = false;
    on('[data-d]', (b) => { const n = +b.dataset.d; days = days.includes(n) ? days.filter((x) => x !== n) : days.concat(n); b.classList.toggle('on', days.includes(n)); b.setAttribute('aria-pressed', days.includes(n)); });
    $('wf').onsubmit = async (e) => {
      e.preventDefault(); const b = $('wsave'), m = $('wmsg'), t = $('wtx').value.trim();
      const fail = (x) => { m.innerHTML = `<div class="msg err">${esc(x)}</div>`; m.scrollIntoView({ block: 'center' }); b.disabled = false; b.textContent = 'Add task'; };
      m.innerHTML = ''; if (t.length < 4) return fail('Please write what you will do.');
      if (k === 'week' && !days.length) return fail('Please choose at least one day.');
      b.disabled = true; b.textContent = 'Adding…';
      const d = (S.user.depts || []), f = { 'Công việc': (k !== 'one' && $('wtm').value ? $('wtm').value + ' ' : '') + t, 'Người làm': S.user.name, 'Bộ phận': d.includes('Chăm vườn') || !d.length ? 'Chăm vườn' : d[0], 'Ghi chú': $('wnt').value.trim() };
      if (k === 'one') f['Hạn'] = $('wdt').value.split('-').reverse().join('/'); else f['Chu kỳ'] = cycText(k, days);
      try { await api('taskAdd', { fields: f }); S.tab = k === 'one' ? 'job' : k === 'day' || days.includes(dowOf(today())) ? 'day' : 'rec'; history.back(); toast('Task added.'); load(); } catch (err) { fail(err.message); }
    };
  }

  /* ---------- xin nghỉ (chị giao 28/12). Luật giống openLeaveForm() ở app.js; máy chủ chặn ở qv_late_guard, qv_leave ---------- */
  const HALF = [['Cả ngày', 'All day'], ['Sáng', 'Morning'], ['Chiều', 'Afternoon']];
  const LST = { 'Chờ duyệt': ['Waiting for approval', 'amber'], 'Đã duyệt': ['Approved', 'green'], 'Không duyệt': ['Not approved', 'red'] };
  const dIso = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const span = (x) => fmt(dIso(x.from)) + (x.to > x.from ? ' – ' + fmt(dIso(x.to)) : '') + (x.half && x.half !== 'Cả ngày' ? ', ' + ((HALF.find(([v]) => v === x.half) || [])[1] || x.half).toLowerCase() : '');
  const times = (n) => n === 1 ? '1 time' : n + ' times';
  function leaveForm() {
    const L = S.leave || { mine: [], off: [], days: 7, max: 3, used: 0 }, t0 = today(), soon = isoOf(addD(t0, L.days)), now = isoOf(t0); let half = 'Cả ngày';
    $app.innerHTML = `<main class="w w-det"><button class="w-back" id="wb">‹ Back</button>
      <div class="card"><h2>🌴 Ask for a day off</h2><p class="small muted" style="margin:8px 0 0">Please ask at least ${L.days} days before. If you ask later, it is short notice: you can do that ${times(L.max)} a year, and you have used ${L.used}.</p></div>
      <form id="wf"><div class="card">
        <div class="w-two"><label class="w-lab">First day<input id="wfr" class="w-in" type="date" required min="${now}" value="${soon}"></label>
        <label class="w-lab">Last day<input id="wto" class="w-in" type="date" required min="${soon}" value="${soon}"></label></div>
        <div id="wwarn" role="status"></div>
        <p class="w-lab" style="margin-top:12px">How long each day?</p><div class="w-st w-st3" role="group">${HALF.map(([v, n]) => `<button type="button" data-half="${v}" class="${v === half ? 'on' : ''}" aria-pressed="${v === half}">${n}</button>`).join('')}</div>
        <label class="w-lab" for="wtx" style="display:block;margin-top:14px">Why?</label><textarea id="wtx" maxlength="500" placeholder="For example: I need to see a doctor"></textarea>
      </div><div id="wmsg" role="alert"></div>
      <div class="w-bar"><button class="btn sun" id="wsave">Send request</button></div></form>
      ${L.mine.length ? `<div class="card"><h2>My days off</h2><ul class="w-list">${L.mine.map((x) => { const s = LST[x.status] || [x.status, '']; return `<li><div class="w-t" style="cursor:default"><b>${esc(span(x))}</b><span class="small">${chip(s[0], s[1])}</span><div class="small">${esc(x.reason)}</div>${x.note ? `<div class="w-re"><p class="w-lab">Reply</p>${two(x.note, true)}</div>` : ''}</div>${x.to >= now && x.status !== 'Không duyệt' ? `<button class="w-more" data-cancel="${esc(x.code)}">Cancel</button>` : ''}</li>`; }).join('')}</ul></div>` : ''}</main>`;
    const fr = document.getElementById('wfr'), to = document.getElementById('wto'), save = document.getElementById('wsave');
    /** Báo nghỉ sát ngày và ai đã xin nghỉ trùng; trả true nếu không gửi được. */
    const check = () => {
      const n = fr.value ? dayN(dIso(fr.value), t0) : 99, late = n < L.days, left = L.max - L.used, end = to.value || fr.value;
      const same = [...new Set(L.off.filter((x) => x.from <= end && x.to >= fr.value).map((x) => x.name))];
      document.getElementById('wwarn').innerHTML = (late ? `<div class="msg err">${n <= 0 ? 'This is today' : n === 1 ? 'This is tomorrow' : `This is only ${n} days away`}, so it is short notice. ${left > 0 ? `After this you have <b>${times(left - 1)}</b> left this year.` : 'You have none left this year. Pick a later date, or call the owner.'}</div>` : '')
        + (same.length ? `<p class="small" style="margin:8px 0 0">👥 Also off on these days: <b>${esc(same.join(', '))}</b></p>` : '');
      save.disabled = late && left <= 0; return save.disabled;
    };
    fr.onchange = () => { to.min = fr.value; if (to.value < fr.value) to.value = fr.value; check(); };
    to.onchange = check; check();
    on('#wb', () => history.back());
    on('[data-half]', (b) => { half = b.dataset.half; document.querySelectorAll('[data-half]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
    on('[data-cancel]', async (b) => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to cancel'; return; }
      b.disabled = true; b.textContent = 'Cancelling…';
      try { await api('leaveDel', { code: b.dataset.cancel }); history.back(); toast('Your day off was cancelled.'); load(); } catch (e) { b.disabled = false; b.textContent = 'Cancel'; delete b.dataset.sure; toast(e.message); }
    });
    document.getElementById('wf').onsubmit = async (e) => {
      e.preventDefault(); if (check()) return; const m = document.getElementById('wmsg'), reason = document.getElementById('wtx').value.trim(), dmy = (v) => v.split('-').reverse().join('/');
      const fail = (t) => { m.innerHTML = `<div class="msg err">${esc(t)}</div>`; m.scrollIntoView({ block: 'center' }); save.disabled = false; save.textContent = 'Send request'; };
      m.innerHTML = ''; if (reason.length < 3) return fail('Please write why you need the day off.');
      save.disabled = true; save.textContent = 'Sending…';
      try { await api('leave', { from: dmy(fr.value), to: dmy(to.value), half, reason }); history.back(); toast('Request sent. Please wait for approval.'); load(); } catch (err) { fail(err.message); }
    };
  }

  /* ---------- một việc ---------- */
  function detail() {
    const t = S.tasks.find((x) => x.code === S.open); if (!t) { S.open = ''; return render(); }
    const job = t.kind === 'job', d = job ? pdate(t.due) : null, done = isDone(t), ph = [];
    let st = /làm lại/.test(t.status) ? 'Đang làm' : t.status || 'Chưa làm';
    $app.innerHTML = `<main class="w w-det"><button class="w-back" id="wb">‹ Back</button>
      <div class="card">${`<h2>${two(t.title, true)}</h2>`}
        <p class="small muted" style="margin:8px 0 0">${esc([job ? (d ? 'Due ' + fmt(d) : 'No due date') : cycleEn(t.cycle), t.who.includes(',') ? 'With: ' + t.who : '', job && t.from ? 'From: ' + t.from : '', t.code].filter(Boolean).join(' · '))}</p></div>
      ${t.redo ? `<div class="card" style="border:1px solid var(--red)"><p class="w-lab w-late">Please redo (${esc(t.redo.by)})</p>${two(t.redo, true)}</div>` : ''}
      ${t.want.en || t.want.vi ? `<div class="card"><p class="w-lab">🎯 What good looks like</p>${two(t.want, true)}</div>` : ''}
      ${(() => { const k = t.note.map((x) => (x.vi || '') + (x.en || '')).join(' ').match(/kiemkho\.php\?p=\w+/); return k ? `<a class="btn" style="display:block;text-align:center;text-decoration:none;margin-bottom:12px" href="${k[0]}">🔢 Start counting</a>` : ''; })()}
      <form id="wf">
      ${t.checks.length ? `<div class="card"><p class="w-lab">Checklist</p>${t.checks.map((c, i) => `<label class="w-ck"><input type="checkbox" data-ck="${i}" ${c.done ? 'checked' : ''}><span>${two(c)}</span></label>`).join('')}</div>` : ''}
      ${t.note.length ? `<div class="card"><p class="w-lab">Notes</p>${t.note.map((x) => `<div style="margin-bottom:6px">${two(x, true)}</div>`).join('')}</div>` : ''}
      ${!job && done ? '<div class="banner" style="margin:0 0 12px">✓ Already reported. You can still add photos to this report.</div>' : ''}
      <div class="card">
        ${job ? `<p class="w-lab">Status</p><div class="w-st">${['Chưa làm', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành'].map((s) => `<button type="button" data-st="${s}" class="${s === st ? 'on' : ''}">${ST[s]}</button>`).join('')}</div>` : ''}
        <label class="w-lab" for="wrep" style="display:block;margin-top:${job ? 14 : 0}px">Your report${job ? '' : ' (optional)'}</label>
        <textarea id="wrep" maxlength="1000" placeholder="What did you do? Any problem?">${esc(job ? t.report : '')}</textarea>
        <p class="w-lab" style="margin-top:12px">Photos</p>
        ${photoBox}
        ${t.files.length ? `<p class="small" style="margin:10px 0 0">Sent before: ${t.files.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">photo ${i + 1}</a>`).join(', ')}</p>` : ''}
      </div>
      ${t.hist.length ? `<details class="card"><summary>Past reports</summary><div class="small" style="white-space:pre-line">${esc(t.hist.join('\n'))}</div></details>` : ''}
      <div id="wmsg" role="alert"></div>
      <div class="w-bar"><button class="btn sun" id="wsave">${!job && done ? 'Add photos' : 'Send report'}</button></div></form></main>`;
    on('#wb', () => history.back());
    const pick = (s) => { st = s; document.querySelectorAll('[data-st]').forEach((b) => b.classList.toggle('on', b.dataset.st === s)); };
    on('[data-st]', (b) => pick(b.dataset.st));
    const cks = () => [...document.querySelectorAll('[data-ck]')].map((x) => x.checked);
    document.querySelectorAll('[data-ck]').forEach((x) => (x.onchange = () => { const c = cks(); if (c.every(Boolean) && !/Chờ kiểm tra/.test(st)) pick('Hoàn thành'); else if (!c.every(Boolean) && c.some(Boolean) && /Hoàn thành|Chưa làm/.test(st)) pick('Đang làm'); }));
    bindPhotos(ph, 20);
    document.getElementById('wf').onsubmit = async (e) => {
      e.preventDefault(); const b = document.getElementById('wsave'), rep = document.getElementById('wrep').value.trim(); b.disabled = true;
      try {
        const files = await packPhotos(ph, b);
        b.textContent = 'Sending…';
        const body = { row: t.row, code: t.code, status: job ? st : 'Xong lượt này', report: job ? rep : rep || 'done', files };
        // đã báo rồi: chỉ bổ sung hình vào báo cáo cũ, không tính là báo lại
        const add = !job && done && /^\d{2}\/\d{2}\/\d{4}/.test(t.hist[0] || ''); if (add) { if (!files.length && !rep) throw new Error('Please choose photos to add.'); body.bosung = 1; }
        if (t.checks.length) { body.checks = cks(); }
        await api('task', body);
        if (body.checks) t.checks.forEach((c, i) => { c.done = body.checks[i]; });
        if (!add) mark(t, st, rep); delete S.tick[t.code]; history.back(); toast('Report sent. Thank you!'); load();
      } catch (err) { const m = document.getElementById('wmsg'); if (!m) return; m.innerHTML = `<div class="msg err">${esc(err.message)}</div>`; b.disabled = false; b.textContent = !job && done ? 'Add photos' : 'Send report'; }
    };
  }
  /** Nén ảnh như trang chính: cạnh dài 1280px, JPEG 0.7. */
  async function pack(f) {
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return { name: f.name.replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.7).split(',')[1] };
    } catch (_) {
      if (f.size > 10 * 1024 * 1024) throw new Error('This photo is too big (over 10 MB).');
      const d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('Cannot read this photo.')); r.readAsDataURL(f); });
      return { name: f.name, mime: f.type || 'image/jpeg', data: d.split(',')[1] };
    }
  }

  /* ---------- tải ---------- */
  async function load(force) {
    try {
      const d = await api('viecEn', null, force ? '&refresh=1' : ''); S.tasks = d.tasks; S.reports = d.reports || []; S.leave = d.leave; S.guests = d.guests; S.doan = d.doan; S.missing = d.missing; S.at = Date.now();
      if (!S.open) render();
      // Câu chưa có tiếng Anh: nhờ máy chủ dịch ở nền, xong thì hiện lại
      if (S.missing && !S.asked) { S.asked = 1; const e = await api('viecEn', null, '&ai=1'); if (e.missing < S.missing) { S.tasks = e.tasks; S.reports = e.reports || []; S.leave = e.leave; S.missing = e.missing; if (!S.open) render(); } }
    } catch (e) { if (S.user) { if (!S.tasks.length) $app.innerHTML = `<main class="w">${empty(esc(e.message))}<button class="btn" id="wr">Try again</button></main>`, on('#wr', () => load()); else { render(); toast(e.message); } } }
  }
  async function loadKpi() {
    const ky = S.ky; S.kpi = null; S.kpiErr = '';
    try { const k = (await api('viecEn', null, '&kpi=' + ky)).kpi; if (ky !== S.ky) return; S.kpi = k; if (!k) S.kpiErr = 'No score yet.'; } catch (e) { S.kpiErr = e.message; }
    if (S.tab === 'kpi' && !S.open) render();
  }
  function login(msg) {
    S.open = ''; S.tasks = []; S.reports = []; S.leave = null; S.kpi = null; S.tick = {}; S.asked = 0; S.tab = '';
    $app.innerHTML = `<div class="login"><form class="card form" id="lf"><img src="assets/logo.png" alt="Vườn Của Ngoại"><h1>Staff sign in</h1>
      <label>Phone number<input name="phone" type="tel" autocomplete="username" required></label><label>PIN<input name="pin" class="pin" type="password" inputmode="numeric" autocomplete="current-password" required></label>
      ${msg ? `<div class="msg err" role="alert">${esc(msg)}</div>` : ''}<button class="btn">Sign in</button></form></div>`;
    document.getElementById('lf').onsubmit = async (e) => { e.preventDefault(); const f = e.target; f.querySelector('.btn').disabled = true; try { await api('login', { phone: f.phone.value, pin: f.pin.value }); boot(); } catch (err) { login(err.message); } };
  }
  async function boot() {
    try { const me = await api('me'); S.user = me.user; S.csrf = me.csrf; } catch (e) { if (S.user !== null || !document.getElementById('lf')) login(/sign in/.test(e.message) ? '' : e.message); return; }
    await load();
    const q = new URLSearchParams(location.search).get('task'); if (q) { history.replaceState(null, '', location.pathname); if (S.tasks.some((t) => t.code === q)) openTask(q); }
  }
  window.addEventListener('popstate', () => { if (!S.user) return; S.open = (history.state && history.state.open) || ''; render(); if (!S.open) scrollTo(0, S.y || 0); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.user && !S.open && Date.now() - (S.at || 0) > 60000) load(); });
  boot();
})();

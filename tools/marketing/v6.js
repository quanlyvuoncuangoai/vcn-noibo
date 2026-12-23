
/* ===== Phòng Marketing vòng 6 (góp ý chị 23/12 tối) =====
 * Ghép sau v5.js. Hàm khai báo lại ở đây thay hàm cùng tên ở trước.
 * - Bài & Clip: duyệt xong thì đóng luôn; chọn nhiều để duyệt, yêu cầu sửa, xoá (bảng và Kanban); mục đã xoá lấy lại được.
 * - Đo: bài đã đăng ghi link và số đo; quá 3 ngày chưa có số thì vào "Cần đo".
 * - Quảng cáo: hẹn giờ lên setup với chị, tạo việc nhắc ở Hôm nay.
 * - Trend: bảng nguồn để Claude dò theo.
 * - Bỏ các nút AI chạy bằng khoá API; Claude vào làm theo Lịch AI. Ngày trong Lịch AI chọn bằng ô tích.
 */
const ND_X = ['Chưa có tiêu đề', 'Chờ chị duyệt', 'Cần đo'];
const MEA_F = [['mv', 'Lượt xem'], ['ml', 'Lượt thích'], ['mc', 'Bình luận'], ['ms', 'Chia sẻ'], ['mm', 'Tin nhắn, khách hỏi']];
const hasMea = (c) => MEA_F.some(([k]) => c[k] !== undefined && c[k] !== '' && c[k] !== null);
/** Bài đã đăng, qua 3 ngày mà chưa có số đo. Chưa ghi ngày đăng thì cần đo luôn. */
const needMea = (c) => (c.st === 11 || c.st === 12) && !hasMea(c) && (!c.date || c.date <= ymd(addD(TODAY, -3)));
const noTitle = (c) => !String(c.title || '').trim();
const quickOf = { 'Chưa có tiêu đề': noTitle, 'Chờ chị duyệt': (c) => isAppr(c.st), 'Cần đo': needMea };

/** Hỏi lại ngay trên trang (app Claude không hiện hộp hỏi của trình duyệt). */
function askBox(title, body, okLabel, danger) {
  return new Promise((res) => {
    const el = document.createElement('div'); el.className = 'askbox';
    el.innerHTML = `<div class="askin"><b>${esc(title)}</b><div class="sm">${body}</div><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn gh" data-askno>Thôi</button><button class="btn ${danger ? 'no' : ''}" data-askyes>${esc(okLabel)}</button></div></div>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); const y = e.target.closest('[data-askyes]'), n = e.target === el || e.target.closest('[data-askno]'); if (y || n) { el.remove(); res(!!y); } });
    document.body.appendChild(el); el.querySelector('[data-askyes]').focus();
  });
}

/* ---------- Bài & Clip ---------- */
const baseFiltered = filteredContents5;
function filteredContents() { const q = quickOf[UI.bcQ]; const a = baseFiltered(); return q ? a.filter(q) : a; }
/** Chỉ tính mục đang chọn mà còn thấy trên màn hình: lọc khác đi thì không xoá nhầm mục bị ẩn. */
const selShown = () => { const s = new Set(UI.sel || []); return filteredContents().filter((c) => s.has(c.id)); };
function vBaiclip() {
  const f = UI.f.bc || {}; const K = UI.bcKind || 'all'; const Q = UI.bcQ || '';
  if (UI.bcView === 'xoa') return vTrash();
  const arr = filteredContents(), S1 = selShown(), on = new Set(S1.map((c) => c.id));
  const sel = (k, opts, ph) => `<select data-f="bc.${k}" aria-label="${ph}"><option value="">${ph}</option>${opts.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(f[k] ?? '') === String(v) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  const cnt = (k) => DB.contents.filter((c) => k === 'all' ? true : k === 'live' ? isLive(c) : k === 'clip' ? isClip(c) && !isLive(c) : !isClip(c) && !isLive(c)).length;
  const kinds = `<div class="gtabs" style="margin-bottom:12px">${[['all', 'Tất cả'], ['bai', 'Bài'], ['clip', 'Clip'], ['live', 'Livestream']].map(([k, l]) => `<button data-bck="${k}" class="${K === k ? 'on' : ''}">${l} <small>${cnt(k)}</small></button>`).join('')}</div>`;
  const quick = `<div class="qchips">${ND_X.map((l) => { const n = DB.contents.filter(quickOf[l]).length; return `<button data-bcq="${esc(l)}" class="${Q === l ? 'on' : ''}">${esc(l)} <b>${n}</b></button>`; }).join('')}</div>`;
  const filt = `<div class="filters"><input type="search" placeholder="Tìm tiêu đề, mã" data-f="bc.q" value="${esc(f.q || '')}">
    ${bcSelects()}${sel('prod', DB.prods.map((p) => [p.id, p.name]), 'Sản phẩm')}${sel('ch', CHS, 'Kênh')}${sel('type', TYPES, 'Loại')}${sel('st', WF.map((w, i) => [String(i), `${i + 1}. ${w}`]), 'Trạng thái')}
    <input type="date" data-f="bc.date" value="${esc(f.date || '')}" aria-label="Ngày đăng"><button class="btn sm gh" data-clearf6>Bỏ lọc</button></div>`;
  const ap = S1.filter((c) => isAppr(c.st)).length;
  const bulk = `<div class="bulk${S1.length ? ' on' : ''}"><label class="sm"><input type="checkbox" data-selall6${arr.length && S1.length === arr.length ? ' checked' : ''}> Chọn hết ${arr.length}</label><b class="sm">${S1.length} đang chọn</b><span style="flex:1"></span>
    <button class="btn sm ok" data-bulk6="ok"${ap && isChi() ? '' : ' disabled'}>Duyệt${ap ? ' ' + ap : ''}</button><button class="btn sm gh" data-bulk6="no"${ap && isChi() ? '' : ' disabled'}>Yêu cầu sửa</button><button class="btn sm no" data-bulk6="del"${S1.length ? '' : ' disabled'}>Xoá${S1.length ? ' ' + S1.length : ''}</button></div>`;
  const sortTh = (k, l) => `<th class="sort" data-sort="${k}">${l}${UI.sortK === k ? (UI.sortD > 0 ? ' ↑' : ' ↓') : ''}</th>`;
  const cb = (c) => `<input type="checkbox" data-sel6="${esc(c.id)}"${on.has(c.id) ? ' checked' : ''} aria-label="Chọn">`;
  const when = (c) => c.date ? `${vd(c.date)} ${esc(c.time || '')}` : c.due ? `<span class="mute">hạn ${vd(c.due)}</span>` : '—';
  const stp = (c) => NEXT[c.st] !== undefined ? `<button class="btn sm ${isAppr(c.st) ? '' : 'gh'}" data-next="${esc(c.id)}">${esc(NEXTL[c.st])}</button>` : '';
  const table = `<div class="tw"><table class="stack"><thead><tr><th></th>${sortTh('title', 'Nội dung')}${sortTh('cd', 'Chiến dịch')}${sortTh('type', 'Loại')}${sortTh('ch', 'Kênh')}${sortTh('date', 'Ngày đăng')}${sortTh('st', 'Trạng thái')}<th></th></tr></thead><tbody>
    ${arr.map((c) => `<tr class="click" data-ct="${esc(c.id)}"><td>${cb(c)}</td><td><b>${ctitle(c)}</b>${needMea(c) ? ' <span class="tag r">Cần đo</span>' : ''}${hasMea(c) ? `<div class="sm mute">${meaText(c)}</div>` : ''}</td><td class="sm">${esc(cname(c.cd))}</td><td class="sm">${esc(c.type)}</td><td>${chT(c.ch)}</td><td class="sm">${when(c)}</td><td>${stTag(c.st)}</td><td>${stp(c)}</td></tr>`).join('')}</tbody></table></div>`;
  const kan = `<div class="kb">${WF.map((w, i) => { const cs = arr.filter((c) => c.st === i); return `<div class="kc" data-col="${i}"><h4 class="${isAppr(i) ? 'ap' : ''}"><span>${i + 1}. ${esc(w)}</span><span>${cs.length}</span></h4>${cs.map((c) => `<div class="kcard ch-${esc(c.ch)}" draggable="true" data-ct="${esc(c.id)}" data-drag="${esc(c.id)}">${cb(c)} ${chT(c.ch)} <span class="sm mute">${esc(c.type)}</span><b>${ctitle(c)}</b><span class="sm mute">${esc(cname(c.cd))}${c.date ? ' · ' + vd(c.date) : ''}</span></div>`).join('')}</div>`; }).join('')}</div><p class="sm mute">Kéo thẻ sang cột khác để đổi trạng thái. Cột đỏ là bước chị duyệt.</p>`;
  const tn = (DB.trash || []).length;
  return sec('bc', 'Bài & Clip', `${kinds}${quick}${filt}${arr.length ? bulk + (UI.bcView === 'kanban' ? kan : table) : '<div class="empty"><b>Không có nội dung khớp bộ lọc</b>Bấm “Bỏ lọc”.</div>'}`,
    `<div class="seg"><button data-bcv="bang" class="${UI.bcView !== 'kanban' ? 'on' : ''}">Bảng</button><button data-bcv="kanban" class="${UI.bcView === 'kanban' ? 'on' : ''}">Kanban</button></div>${tn ? `<button class="btn sm gh" data-bcv="xoa">🗑 Đã xoá ${tn}</button>` : ''}<button class="btn" data-newct="|Bài Facebook">+ Thêm nội dung</button>`, `${arr.length} nội dung`);
}
function vTrash() {
  const a = DB.trash || [];
  return sec('bc-xoa', 'Nội dung đã xoá', a.length ? `<div class="tw"><table class="stack"><thead><tr><th>Nội dung</th><th>Chiến dịch</th><th>Xoá lúc</th><th></th></tr></thead><tbody>${a.map((c) => `<tr><td><b>${ctitle(c)}</b><div class="sm mute">${esc(c.type)}</div></td><td class="sm">${esc(cname(c.cd))}</td><td class="sm">${esc(c.del)}</td><td><button class="btn sm gh" data-undel="${esc(c.id)}">Lấy lại</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa xoá nội dung nào.</div>', '<button class="btn sm gh" data-bcv="bang">‹ Về Bài & Clip</button>');
}
async function bulkDel(list) {
  const tk = list.filter((c) => /^TASK-/.test(c.id)), arr = list.filter((c) => !/^TASK-/.test(c.id));
  if (!arr.length) return toast('Mục này là việc ở Task OS, xoá ở trang Việc.', 'err');
  const names = arr.slice(0, 6).map((c) => `<li>${c.title ? esc(short(c.title, 70)) : 'Chưa có tiêu đề'}</li>`).join('');
  if (!await askBox(`Xoá ${arr.length} nội dung?`, `<ul style="margin:8px 0;padding-left:18px">${names}${arr.length > 6 ? `<li>và ${arr.length - 6} nội dung nữa</li>` : ''}</ul>Lấy lại được ở nút Đã xoá.${tk.length ? `<br>${tk.length} mục là việc ở Task OS nên giữ nguyên.` : ''}`, 'Xoá', true)) return;
  const ids = new Set(arr.map((c) => c.id)), at = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  arr.forEach((c) => { c.del = at; });
  DB.contents = DB.contents.filter((c) => !ids.has(c.id)); DB.trash = arr.concat(DB.trash || []);
  UI.sel = []; closeDr(); rr(); toast(`Đã xoá ${arr.length} nội dung.`, 'ok');
}

/* ---------- Đo bài đã đăng ---------- */
const meaText = (c) => MEA_F.filter(([k]) => c[k] !== undefined && c[k] !== '').map(([k, l]) => `${fmt(+c[k])} ${l.toLowerCase()}`).join(' · ') + (c.md ? ` (đo ${vd(c.md)})` : '');
function meaBox(c) {
  if (c.st < 10) return '';
  const inp = (k, l, t, ph) => `<label>${l}<input data-k="${k}" type="${t}" value="${esc(c[k] ?? '')}" placeholder="${esc(ph || '')}"${t === 'number' ? ' min="0"' : ''}></label>`;
  const h = (c.mh || []).slice(0, 5);
  return `<h3>Đo kết quả</h3><p class="hint" style="margin:0 0 8px">Đăng xong dán link bài. Sau 3 ngày mở bài trên Facebook, TikTok xem số, ghi vào đây rồi bấm Lưu.</p>
    <div class="fld"><label class="w">Link bài đã đăng<input data-k="purl" type="url" value="${esc(c.purl || '')}" placeholder="https://…"></label>${MEA_F.map(([k, l]) => inp(k, l, 'number')).join('')}${inp('md', 'Ngày đo', 'date')}</div>
    ${h.length ? `<p class="sm mute">Các lần đo trước: ${h.map((x) => esc(meaText(x))).join(' | ')}</p>` : ''}`;
}
const openContent4 = openContentV4;
function openContent(id) {
  openContent4(id);
  const c = DB.contents.find((x) => x.id === id); if (!c) return;
  const m = meaBox(c); if (m) $('#drB').insertAdjacentHTML('beforeend', m);
  if (!/^TASK-/.test(id)) $('#drF').insertAdjacentHTML('beforeend', `<button class="btn no" style="margin-left:auto" data-del6="${esc(id)}">Xoá</button>`);
}
/** Lần đo mới khác lần trước thì cất lần trước vào lịch sử. */
function meaKeep(c, was) {
  const now = MEA_F.map(([k]) => c[k] ?? '').join('|');
  if (now === MEA_F.map(([k]) => was[k] ?? '').join('|')) return;
  if (hasMea(was)) { const o = { md: was.md || '' }; MEA_F.forEach(([k]) => { o[k] = was[k] ?? ''; }); c.mh = [o].concat(c.mh || []).slice(0, 20); }
  if (hasMea(c) && (!c.md || c.md === was.md)) c.md = TD;
  if (hasMea(c) && c.st === 11) c.st = 12;
}

/* ---------- Quảng cáo: hẹn giờ lên setup với chị ---------- */
const setupOf = (a) => { const m = String(a.setup || '').match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/); return m ? { d: m[1], t: m[2] } : null; };
const adNeed = (a) => [[a.cd, 'chiến dịch'], [adCts(a).length, 'bài chạy'], [+a.total, 'tổng ngân sách'], [a.from, 'ngày bắt đầu']].filter(([ok]) => !ok).map(([, l]) => l);
function openAd(id) {
  openAdV4(id);
  const a = DB.ads.find((x) => x.id === id); if (!a) return; const s = setupOf(a), nd = adNeed(a);
  $('#drB').insertAdjacentHTML('beforeend', `<h3>3. Hẹn giờ lên setup</h3><p class="hint" style="margin:0 0 8px">Claude đọc đề xuất này, soạn sẵn bài, đối tượng, ngân sách. Tới giờ hẹn chị mở Trình quản lý quảng cáo, cùng Claude điền và chị là người bấm chạy.</p>
    <div class="row"><input type="datetime-local" id="adSetup" value="${esc(a.setup || ymd(addD(TODAY, 1)) + 'T14:00')}" style="border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--card)"><button class="btn sm" data-adsetup="${esc(id)}">${s ? 'Đổi giờ hẹn' : 'Hẹn giờ, nhắc chị'}</button>${s ? `<span class="tag g">Đã hẹn ${s.t} ngày ${vd(s.d)}</span>` : ''}</div>
    ${nd.length ? `<p class="hint">Còn thiếu: ${nd.join(', ')}.</p>` : ''}`);
}
function vQuangcao() {
  const up = DB.ads.filter((a) => setupOf(a) && setupOf(a).d >= TD && a.st < 6).sort((x, y) => String(x.setup).localeCompare(String(y.setup)));
  return (up.length ? sec('qc-hen', 'Giờ hẹn lên setup', `<ul class="plain">${up.map((a) => { const s = setupOf(a), nd = adNeed(a); return `<li data-ad="${esc(a.id)}"><b>${s.t} · ${s.d === TD ? 'hôm nay' : vdy(s.d)} · ${esc(a.obj || 'Quảng cáo')}</b><small>${esc(a.ch)} · ${esc(a.cd ? cname(a.cd) : 'chưa chọn chiến dịch')} · ${money(a.total)}${nd.length ? ' · còn thiếu ' + nd.join(', ') : ' · đủ thông tin'}</small></li>`; }).join('')}</ul>`) : '') + vQuangcaoV4();
}

/* ---------- Trend: nguồn để Claude dò theo ---------- */
const TREND_F = [['kw', 'Chủ đề, từ khoá', 'Mỗi dòng một ý. Ví dụ: chơi gì cuối tuần Bình Dương, dã ngoại mầm non, làm bánh dân gian'], ['src', 'Trang, kênh, đối thủ cần theo dõi', 'Dán link hoặc tên kênh, mỗi dòng một kênh'], ['aud', 'Nhắm tới ai, ở đâu', ''], ['plat', 'Nền tảng', ''], ['skip', 'Không lấy', 'Ví dụ: trend nhảy, nội dung phản cảm, nơi không có vườn'], ['ask', 'Chị muốn Claude trả lời gì mỗi tuần', '']];
function trendCfg() {
  if (!DB.trendCfg || typeof DB.trendCfg !== 'object') { const j = aiJobs().find((x) => x.job === 'Đọc clip trend') || {}; DB.trendCfg = { kw: '', src: '', aud: j.area || '', plat: j.src || 'TikTok, Facebook Reels', skip: '', ask: 'Tuần này trend nào đang lên, vì sao lên, Vườn làm lại được cách nào.' }; }
  return DB.trendCfg;
}
function vTrendTab() {
  const g = trendCfg();
  return sec('tr-cfg', 'Claude dò trend theo thông tin này', `<p class="hint" style="margin:0 0 10px">Chị sửa ở đây lúc nào cũng được, lần dò sau Claude làm theo. Tự lưu.</p><div class="fld">${TREND_F.map(([k, l, ph]) => `<label class="w">${l}<textarea data-trc="${k}" rows="${k === 'kw' || k === 'src' ? 3 : 2}" placeholder="${esc(ph)}">${esc(g[k] || '')}</textarea></label>`).join('')}</div>${g.kw || g.src ? '' : '<p class="note">Chưa có chủ đề và kênh nào, Claude chỉ dò chung theo khu vực. Chị ghi vài dòng là đủ.</p>'}`)
    + vTrendTabV4();
}

/* ---------- Lịch AI: chọn ngày bằng ô tích ---------- */
const THU = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
function daysOf(s) {
  s = String(s || ''); if (/mọi ngày|hằng ngày/i.test(s)) return THU.slice();
  const m = s.split(/\s*[–—-]\s*|\s+đến\s+/); const i = THU.indexOf(m[0]), j = THU.indexOf(m[1]);
  if (m.length === 2 && i >= 0 && j > i) return THU.slice(i, j + 1);
  return THU.filter((d) => s.includes(d));
}
function daysText(a) {
  const ix = THU.map((d, i) => a.includes(d) ? i : -1).filter((i) => i >= 0);
  if (ix.length === 7) return 'Mọi ngày'; if (!ix.length) return 'Chưa chọn';
  return ix.length > 2 && ix[ix.length - 1] - ix[0] === ix.length - 1 ? `${THU[ix[0]]} – ${THU[ix[ix.length - 1]]}` : ix.map((i) => THU[i]).join(', ');
}
/** Việc Claude làm mỗi ngày trong Phòng Marketing. Thiếu thì thêm vào Lịch AI, có rồi giữ theo chị sửa. */
const AIJOB6 = [
  { on: true, job: 'Đọc Bài & Clip, làm bước kế', area: 'Bài chưa có tiêu đề, bài chị vừa duyệt, bài có nội dung mà chưa duyệt, bài cần đo', src: 'Marketing OS · Nội dung, Dựng video', freq: 'Hằng ngày', day: 'Mọi ngày', time: '08:00', out: 'Marketing OS · Nội dung' },
  { on: true, job: 'Chuẩn bị quảng cáo', area: 'Đề xuất đã duyệt hoặc đã hẹn giờ setup', src: 'Marketing OS · Quảng cáo', freq: 'Hằng ngày', day: 'Mọi ngày', time: '13:00', out: 'Marketing OS · Quảng cáo, nhắn chị trước giờ hẹn' },
];
function vAiJobs() {
  const J = aiJobs(); AIJOB6.forEach((x) => { if (!J.some((j) => j.job === x.job)) J.unshift({ ...x }); });
  const inp = (i, k, w) => `<input data-aj="${i}|${k}" value="${esc(J[i][k])}" style="width:${w}">`;
  const dayCell = (j, i) => j.freq === 'Hằng tháng'
    ? `<select data-aj="${i}|day" aria-label="Ngày trong tháng">${Array.from({ length: 28 }, (_, n) => 'Ngày ' + (n + 1)).map((x) => `<option${x === j.day ? ' selected' : ''}>${x}</option>`).join('')}</select>`
    : `<details class="dayp"><summary data-dtx="${i}">${esc(daysText(daysOf(j.day)))}</summary><div class="daybox"><div class="row"><button type="button" class="btn sm gh" data-dset="${i}|all">Mọi ngày</button><button type="button" class="btn sm gh" data-dset="${i}|wd">Thứ Hai – Thứ Sáu</button></div>${THU.map((d) => `<label><input type="checkbox" data-dday="${i}|${d}"${daysOf(j.day).includes(d) ? ' checked' : ''}> ${d}</label>`).join('')}</div></details>`;
  return sec('cfg-aijob', 'Lịch Claude làm việc', `<div class="tw" style="overflow:visible"><table class="stack aj"><thead><tr><th>Bật</th><th>Việc</th><th>Phạm vi</th><th>Đọc từ</th><th>Tần suất</th><th>Ngày</th><th>Giờ</th><th>Ghi vào</th></tr></thead><tbody>${J.map((j, i) => `<tr>
    <td><input type="checkbox" data-aj="${i}|on"${j.on ? ' checked' : ''} aria-label="Bật ${esc(j.job)}"></td><td>${inp(i, 'job', '136px')}</td><td>${inp(i, 'area', '150px')}</td><td>${inp(i, 'src', '118px')}</td>
    <td><select data-ajf="${i}">${['Hằng ngày', 'Hằng tuần', 'Hằng tháng'].map((x) => `<option${x === j.freq ? ' selected' : ''}>${x}</option>`).join('')}</select></td><td>${dayCell(j, i)}</td><td><input type="time" data-aj="${i}|time" value="${esc(j.time)}"></td><td>${inp(i, 'out', '130px')}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Mọi kết quả ghi vào Marketing OS, chị thấy lại ở đây. Claude không tự đăng bài, không tự chạy quảng cáo.</p>`, `<button class="btn sm gh" data-ajadd>+ Việc</button>`);
}

/* ---------- Báo cáo: Claude viết theo lịch, không có nút chạy bằng khoá ---------- */
function vBaocao() {
  const reps = DB.daily || [], run = DB.camps.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status)), mea = DB.contents.filter(hasMea).sort((a, b) => (+b.mv || 0) - (+a.mv || 0)), nm = DB.contents.filter(needMea);
  const [r0, ...old] = reps;
  return sec('bc-today', r0 ? `Phân tích mới nhất · ${vdy(r0.date)}` : 'Phân tích hằng ngày', r0 ? `<div class="quote">${esc(r0.text).replace(/\n/g, '<br>')}</div>` : '<div class="empty">Chưa có bài phân tích. Claude viết theo lịch ở Cài đặt.</div>')
  + `<div class="g2">${sec('bc-do', 'Bài đã đo', (nm.length ? `<p class="note"><a href="#baiclip" data-bcq="Cần đo">${nm.length} bài đã đăng chưa có số</a></p>` : '') + (mea.length ? `<ul class="plain">${mea.slice(0, 10).map((c) => `<li data-ct="${esc(c.id)}"><b>${ctitle(c)}</b><small>${meaText(c)}</small></li>`).join('')}</ul>` : '<div class="empty">Chưa có bài nào ghi số đo.</div>'))}
    ${sec('bc-prog', 'Tiến độ so với yêu cầu', `<ul class="plain">${run.map((c) => { const n = counts(c.id); const p = n.postsPlan + n.clipsPlan + n.livesPlan; return `<li data-go="cd-${esc(c.id)}"><b>${esc(c.name)}</b><small>Bài ${n.posts}/${n.postsPlan || '—'} · Clip ${n.clips}/${n.clipsPlan || '—'} · Live ${n.lives}/${n.livesPlan || '—'} · ${n.wait} chờ duyệt</small>${p ? `<span class="bar" style="margin-top:6px"><i style="width:${Math.min(100, Math.round(n.done / p * 100))}%"></i></span>` : ''}</li>`; }).join('') || '<li>Chưa có chiến dịch đang chạy.</li>'}</ul>`)}</div>`
  + (old.length ? sec('bc-old', 'Các ngày trước', old.slice(0, 7).map((r) => `<details class="more"><summary>${vdy(r.date)}</summary><div class="quote">${esc(r.text).replace(/\n/g, '<br>')}</div></details>`).join('')) : '');
}

/* ---------- sự kiện ---------- */
document.addEventListener('click', (e) => {
  const cb = e.target.closest('[data-sel6],[data-selall6]');
  if (cb) {
    e.stopImmediatePropagation();
    if (cb.dataset.sel6) UI.sel = cb.checked ? [...new Set([...(UI.sel || []), cb.dataset.sel6])] : (UI.sel || []).filter((x) => x !== cb.dataset.sel6);
    else UI.sel = cb.checked ? filteredContents().map((c) => c.id) : [];
    const kb = $('.kb'), x = kb ? kb.scrollLeft : 0; render(); if (kb && $('.kb')) $('.kb').scrollLeft = x; return;
  }
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset; const stop = () => e.stopImmediatePropagation();
  if (d.next) {
    const c = DB.contents.find((x) => x.id === d.next);
    if (c && isAppr(c.st)) { stop(); if ($('#dr').classList.contains('on') && $(`[data-savect="${d.next}"]`)) readFields(c); nextStep(d.next); closeDr(); return render(); } // duyệt xong đóng luôn
  }
  if (d.savect) { const c = DB.contents.find((x) => x.id === d.savect); if (c) { const was = Object.assign({}, c); setTimeout(() => { const st = c.st; meaKeep(c, was); if (c.st !== st || c.mh !== was.mh || c.md !== was.md) { save(); render(); openContent(c.id); } }, 0); } return; }
  if (d.bcq !== undefined) { UI.bcQ = UI.bcQ === d.bcq && route().v === 'baiclip' ? '' : d.bcq; UI.sel = []; if (route().v === 'baiclip') { stop(); return rr(); } save(); return; }
  if (d.clearf6 !== undefined) { stop(); UI.f.bc = {}; UI.bcQ = ''; UI.bcKind = 'all'; return rr(); }
  if (d.bulk6) {
    stop(); const arr = selShown(); if (d.bulk6 === 'del') return void bulkDel(arr);
    const ap = arr.filter((c) => isAppr(c.st)); if (!ap.length) return toast('Không có mục nào đang chờ duyệt trong số đã chọn.', 'err');
    ap.forEach((c) => { c.st = d.bulk6 === 'ok' ? NEXT[c.st] : 6; }); UI.sel = []; rr();
    return toast(`${d.bulk6 === 'ok' ? 'Đã duyệt' : 'Đã yêu cầu sửa'} ${ap.length} nội dung.`, 'ok');
  }
  if (d.del6) { stop(); const c = DB.contents.find((x) => x.id === d.del6); if (c) bulkDel([c]); return; }
  if (d.undel) { stop(); const c = (DB.trash || []).find((x) => x.id === d.undel); if (!c) return; delete c.del; DB.trash = DB.trash.filter((x) => x !== c); DB.contents.unshift(c); if (!DB.trash.length) UI.bcView = 'bang'; rr(); return toast('Đã lấy lại.', 'ok'); }
  if (d.dset) { stop(); const [i, k] = d.dset.split('|'); setDays(+i, k === 'all' ? THU : THU.slice(0, 5)); return; }
  if (d.adsetup) {
    stop(); const a = DB.ads.find((x) => x.id === d.adsetup), v = ($('#adSetup') || {}).value; if (!a || !v) return toast('Chọn ngày giờ trước.', 'err');
    if (v.slice(0, 10) < TD) return toast('Ngày hẹn đã qua, chọn ngày khác.', 'err');
    readFields(a); if (a.setup === v) return toast('Đã hẹn giờ này rồi.', 'ok');
    const [dd, tt] = [v.slice(0, 10), v.slice(11, 16)]; t.disabled = true; t.textContent = 'Đang ghi…';
    return void MKLIVE.tasks(a.cd || '', [{ work: `${tt} Lên setup quảng cáo với Claude: ${short(a.obj || a.id, 60)} (${a.ch})`, who: 'Chị Thương', due: dd, out: 'Quảng cáo đủ bài, đối tượng, ngân sách; chị xem lại rồi bấm chạy' }], (camp(a.cd) || {}).proj)
      .then(() => { a.setup = v; save(); render(); openAd(a.id); toast(`Đã hẹn ${tt} ngày ${vd(dd)}. Việc này hiện ở Hôm nay của chị.`, 'ok'); }).catch((err) => { t.disabled = false; t.textContent = 'Thử lại'; toast('Chưa hẹn được: ' + err.message, 'err'); });
  }
}, true);
function setDays(i, a) { const j = aiJobs()[i]; j.day = daysText(a); save(); const s = $(`[data-dtx="${i}"]`); if (s) s.textContent = j.day; $$('[data-dday]').forEach((el) => { const [n, k] = el.dataset.dday.split('|'); if (+n === i) el.checked = a.includes(k); }); }
document.addEventListener('change', (e) => {
  const el = e.target, d = el.dataset || {};
  if (d.dday) { const [i, k] = d.dday.split('|'); const a = daysOf(aiJobs()[+i].day); setDays(+i, el.checked ? a.concat(k) : a.filter((x) => x !== k)); }
  if (d.ajf) { const j = aiJobs()[+d.ajf]; j.freq = el.value; j.day = el.value === 'Hằng tháng' ? 'Ngày 1' : el.value === 'Hằng tuần' ? 'Thứ Hai' : 'Mọi ngày'; rr(); }
});
document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.trc; if (k) { trendCfg()[k] = e.target.value; clearTimeout(window._trc); window._trc = setTimeout(save, 500); } });
document.addEventListener('click', (e) => { $$('details.dayp[open]').forEach((x) => { if (!x.contains(e.target)) x.open = false; }); });

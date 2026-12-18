/* ===== Phòng Marketing vòng 5 (góp ý chị 17/12 18:28) =====
 * Ghép sau v4.js. Hàm khai báo lại ở đây thay hàm cùng tên ở trước.
 * - Tổng quan: lịch tháng; "Chờ chị duyệt" chỉ gồm việc của Marketing (nội dung, chiến dịch, mã ưu đãi).
 * - Chiến dịch và Dự án tách riêng, không lồng chiến dịch dưới dự án. Bấm dự án xem tiến độ, nội dung, việc Marketing.
 * - Ưu đãi: tạo mới, lọc mã do Phòng Sản phẩm tạo (mã chung), kế hoạch xem theo tháng, quý, năm.
 * - Bài & Clip: chọn theo chiến dịch hoặc dự án, đang chạy hoặc nháp.
 */
const RUN_C = /Đang chạy|Chuẩn bị/, DRAFT_C = /Nháp|Chờ chị duyệt/;
const RUN_P = /Đã duyệt|Đang chạy|Đang triển khai/, DRAFT_P = /Dự thảo|Chờ duyệt|Nháp/;
const projIds = (c) => String(c.proj || '').split(/[,;\s]+/).filter(Boolean);
function projList() {
  const m = new Map();
  DB.projs.filter((p) => p.kind !== 'Chiến lược').forEach((p) => m.set(p.id, Object.assign({}, p)));
  STRAT().filter((s) => s.kind !== 'Chiến lược').forEach((s) => { const p = m.get(s.id) || { id: s.id, name: s.name }; if (!p.status) p.status = s.status; m.set(s.id, p); });
  return [...m.values()].sort((a, b) => String(a.id).localeCompare(String(b.id)));
}
function pStats(pid) {
  const cs = DB.camps.filter((c) => projIds(c).includes(pid)); const ids = cs.map((c) => c.id);
  const conts = DB.contents.filter((x) => ids.includes(x.cd));
  const plan = ids.reduce((a, id) => { const n = counts(id); return a + n.postsPlan + n.clipsPlan + n.livesPlan; }, 0);
  const tasks = DB.tasks.filter((t) => /Marketing/i.test(t.dept || '') && (t.proj === pid || ids.includes(t.cd)));
  return { cs, conts, plan, done: conts.filter((x) => x.st >= 9).length, wait: conts.filter((x) => isAppr(x.st)).length, tasks, open: tasks.filter((t) => t.st !== 'Hoàn thành') };
}
function projLine(p) {
  const s = pStats(p.id); const need = Math.max(s.plan, s.conts.length); const pct = need ? Math.min(100, Math.round(s.done / need * 100)) : 0;
  const st = RUN_P.test(p.status || '') ? 'run' : DRAFT_P.test(p.status || '') ? 'draft' : 'prep';
  return `<button class="cl" data-proj="${esc(p.id)}" style="width:100%;text-align:left;font:inherit;cursor:pointer"><span class="dot st-${st}"></span>
    <span class="cn"><b>${esc(p.name)}</b><small>${esc(p.id)}${p.start ? ` · ${vd(p.start)}–${vd(p.end)}` : ''} · ${s.cs.length} chiến dịch · ${s.open.length} việc Marketing đang mở</small></span>
    <span class="cp">${need ? `<span class="bar"><i style="width:${pct}%"></i></span><small>${s.done}/${need} nội dung xong</small>` : '<small class="mute">Chưa có nội dung Marketing</small>'}</span>
    <span class="cw">${s.wait ? `<b>${s.wait}</b> chờ duyệt` : ''}</span><span class="cs">${esc(p.status || '—')}</span><span class="chev">›</span></button>`;
}
// Dòng chiến dịch: ghi tên dự án (không lồng dưới dự án)
function campLine(c) {
  const n = counts(c.id); const plan = (n.postsPlan + n.clipsPlan + n.livesPlan) || 0; const pct = plan ? Math.min(100, Math.round(n.done / plan * 100)) : 0;
  const st = c.status === 'Đang chạy' ? 'run' : c.status === 'Chuẩn bị' ? 'prep' : 'draft';
  const pj = projIds(c).map((id) => { const p = proj(id) || sItem(id); return p ? `${id} ${short(p.name, 28)}` : id; }).join(', ');
  return `<a class="cl" href="#cd-${esc(c.id)}"><span class="dot st-${st}"></span>
    <span class="cn"><b>${esc(c.name)}</b><small>${esc(c.id)}${pj ? ' · ' + esc(pj) : ''}${c.start ? ` · ${vd(c.start)}–${vd(c.end)}` : ''}</small></span>
    <span class="cp">${plan ? `<span class="bar"><i style="width:${pct}%"></i></span><small>${n.done}/${plan} nội dung xong</small>` : '<small class="mute">Chưa lên kế hoạch số lượng</small>'}</span>
    <span class="cw">${n.wait ? `<b>${n.wait}</b> chờ duyệt` : ''}</span><span class="cs ${c.status === 'Chờ chị duyệt' ? 'wait' : ''}">${esc(c.status)}</span><span class="chev">›</span></a>`;
}

/* ---------- Tổng quan ---------- */
function vTongquan() {
  const by = UI.tqBy || 'cd';
  const line = (c) => `<div class="wrow">${campLine(c)}${c.status === 'Chờ chị duyệt' && isChi() ? `<button class="btn ok sm" data-apcamp="${esc(c.id)}">Duyệt</button>` : ''}</div>`;
  const seg = `<div class="seg">${[['cd', 'Chiến dịch'], ['da', 'Dự án']].map(([k, l]) => `<button data-tqby="${k}" class="${by === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  let left;
  if (by === 'cd') {
    const run = DB.camps.filter((c) => RUN_C.test(c.status)), draft = DB.camps.filter((c) => DRAFT_C.test(c.status));
    left = `<div class="clist">${run.map(line).join('') || '<div class="empty">Chưa có chiến dịch đang chạy.</div>'}</div>`
      + (draft.length ? `<h3 class="subh">Chiến dịch nháp, chờ chị duyệt <small>${draft.length}</small></h3><div class="clist">${draft.map(line).join('')}</div>` : '');
  } else {
    const ps = projList(); const has = (p) => { const s = pStats(p.id); return s.cs.length || s.tasks.length; };
    const run = ps.filter((p) => RUN_P.test(p.status || '')), draft = ps.filter((p) => DRAFT_P.test(p.status || ''));
    const runA = run.filter(has), runB = run.filter((p) => !has(p));
    left = `<div class="clist">${runA.map(projLine).join('') || '<div class="empty">Chưa có dự án đang chạy nào có việc Marketing.</div>'}</div>`
      + (runB.length ? `<details class="more"><summary>${runB.length} dự án đang chạy chưa có việc Marketing</summary><div class="clist">${runB.map(projLine).join('')}</div></details>` : '')
      + (draft.length ? `<h3 class="subh">Dự án nháp, chờ duyệt <small>${draft.length}</small></h3><div class="clist">${draft.map(projLine).join('')}</div>` : '');
  }
  const wc = DB.contents.filter((c) => isAppr(c.st)), wcamp = DB.camps.filter((c) => c.status === 'Chờ chị duyệt'), woff = DB.offers.filter((o) => o.st === 'Chưa duyệt');
  const li = [...wcamp.map((c) => `<li><a href="#cd-${esc(c.id)}"><b>${esc(c.name)}</b></a><small>Chiến dịch chờ duyệt · ${esc(c.id)}</small></li>`),
    ...wc.map((c) => `<li data-ct="${esc(c.id)}"><b>${ctitle(c)}</b><small>${esc(WF[c.st])} · ${esc(c.cd)}</small></li>`),
    ...woff.map((o) => `<li data-off="${esc(o.id)}"><b>${esc(o.id)} · ${esc(o.name)}</b><small>Mã ưu đãi chưa duyệt${o.by ? ' · ' + esc(o.by) + ' tạo' : ''}</small></li>`)];
  const sc = DB.scenes.filter((x) => !/Xong|Đã có/.test(x.st || '')).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
  const scBox = sc.length ? `<div class="tw"><table class="stack"><thead><tr><th>Cần quay, cần chụp</th><th>Dùng cho</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>${sc.slice(0, 10).map((x) => `<tr class="click" data-scene="${esc(x.id)}"><td><b>${esc(short(x.name || '—', 80))}</b><div class="sm mute">${esc(x.id)} · ${esc(x.kind || '')}</div></td><td class="sm">${esc(x.use || '')}<div class="mute">${esc(x.cd || '')}</div></td><td class="sm">${esc(x.who || 'Chưa giao')}</td><td class="sm${x.due && x.due < TD ? ' red' : ''}">${x.due ? vd(x.due) : '—'}</td><td class="sm">${esc(x.st || '')}</td></tr>`).join('')}</tbody></table></div>${sc.length > 10 ? `<a class="lnk sm" href="#kho">Xem hết ${sc.length}</a>` : ''}` : '<div class="empty">Không có cảnh nào đang chờ quay, chụp.</div>';
  const mon = monday(TODAY);
  // 18/12: hàng ô chỉ số màu như Phòng Sale (assets/phong.css)
  const wi = (n) => WF.indexOf(n), inSt = (...ns) => DB.contents.filter((c) => ns.map(wi).includes(c.st)).length;
  const tiles = [['🚀', DB.camps.filter((c) => c.status === 'Đang chạy').length, 'Chiến dịch đang chạy', '#chiendich', 3],
    ['✍️', li.length, 'Chờ chị duyệt', '#baiclip', 8],
    ['💡', inSt('Chưa có tiêu đề', 'AI đang tạo tiêu đề', 'AI đang soạn nội dung'), 'Nội dung đang lên ý', '#baiclip', 1],
    ['🎬', sc.length, 'Cảnh cần quay, chụp', '#kho', 5],
    ['✂️', inSt('Đang sản xuất ảnh/video', 'Yêu cầu chỉnh sửa'), 'Clip, ảnh cần edit', '#baiclip', 6],
    ['📤', inSt('Đã duyệt'), 'Đã duyệt, cần lên bài', '#lich', 7],
    ['📅', inSt('Đã lên lịch'), 'Đã lên lịch đăng', '#lich', 4],
    ['🏷️', woff.length, 'Mã ưu đãi chưa duyệt', '#uudai', 9]];
  return `<div class="vp-tiles">${tiles.map(([ic, n, l, h, c]) => `<a class="vp-tile vc${c}${n ? '' : ' zero'}" href="${h}"><span class="ic">${ic}</span><b>${n}</b><span class="tn">${esc(l)}</span></a>`).join('')}</div>
  <div class="ov2">
    <div>${sec('tq-run', 'Đang chạy', left, `${seg}${by === 'cd' ? '<button class="btn sm" data-newcamp="">+ Chiến dịch</button>' : ''}`)}</div>
    <div>${reqBox()}${sec('tq-wait', 'Bài chờ chị duyệt', li.length ? `<ul class="plain">${li.slice(0, 10).join('')}</ul>${li.length > 10 ? `<a class="lnk sm" href="#baiclip">Xem hết ${li.length}</a>` : ''}` : '<div class="empty">Không có gì của Marketing chờ duyệt.</div>', '', 'chỉ việc Marketing')}</div></div>
    ${sec('tq-scene', 'Nội dung cần quay, chụp', scBox, '<a class="lnk sm" href="#kho">Kho tư liệu</a>', `${sc.length} cảnh`)}
    ${sec('tq-week', `Lịch lên bài tuần này · ${vd(ymd(mon))} – ${vd(ymd(addD(mon, 6)))}`, weekMatrix(mon, 'ch', null, true), '<a class="lnk sm" href="#lich">Mở lịch tháng</a>')}`;
}

/* ---------- Dự án: bấm vào xem tiến độ ---------- */
function openProj(id) {
  const p = projList().find((x) => x.id === id) || proj(id) || { id, name: id }; const s = sItem(id) || {}; const st = pStats(id);
  const b = (DB.pb = DB.pb || {})[id] || (DB.pb[id] = { prods: [...new Set(st.cs.flatMap((c) => c.prods || []))] });
  const fld = ([k, l, ph, w]) => w ? `<label class="w">${l}<textarea data-dh="${k}" rows="2" placeholder="${esc(ph || '')}">${esc(s[k] || '')}</textarea></label>` : `<label>${l}<input data-dh="${k}" value="${esc(s[k] || '')}" placeholder="${esc(ph || '')}"></label>`;
  const kind = (f) => st.conts.filter(f); const dn = (a) => a.filter((x) => x.st >= 9).length;
  const bai = kind((c) => !isClip(c) && !isLive(c)), clip = kind((c) => isClip(c) && !isLive(c)), live = kind(isLive);
  const camps = st.cs.length ? `<div class="tw"><table class="stack"><thead><tr><th>Chiến dịch</th><th>Tình trạng</th><th>Nội dung</th><th>Chờ duyệt</th></tr></thead><tbody>${st.cs.map((c) => { const n = counts(c.id); const plan = n.postsPlan + n.clipsPlan + n.livesPlan; return `<tr><td><a href="#cd-${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm mute">${esc(c.id)}</div></td><td class="sm">${esc(c.status)}</td><td class="sm">${n.done}/${plan || n.total} xong</td><td class="sm">${n.wait || ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="hint">Chưa có chiến dịch Marketing nào gắn dự án này.</p>';
  const tasks = st.tasks.length ? `<div class="tw"><table class="stack"><thead><tr><th>Việc</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>${st.tasks.map((t) => `<tr><td class="sm">${esc(t.work)}<div class="mute">${esc(t.id)}</div></td><td class="sm">${esc(t.who || '—')}</td><td class="sm${t.due && t.due < TD && t.st !== 'Hoàn thành' ? ' red' : ''}">${t.due ? vd(t.due) : '—'}</td><td class="sm">${esc(t.st || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Task OS chưa có việc Marketing gắn dự án này.</p>';
  drawer(`${esc(p.name)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(s.kind || 'Dự án')} ${esc(p.id)} · ${esc(p.status || s.status || '')} · Strategy OS</div>`,
    `<div class="kv2"><span>Tình trạng</span><span>${esc(p.status || s.status || '—')}</span><span>Thời gian</span><span>${p.start ? `${vdy(p.start)} – ${vdy(p.end)}` : '—'}</span><span>Ngân sách</span><span>${p.budget ? money(p.budget) : 'Chưa ghi trong Strategy OS'}</span></div>
    <h3>Tiến độ Marketing</h3><div class="need" style="margin-bottom:10px"><span class="ok">Chiến dịch <b>${st.cs.length}</b></span><span class="ok">Bài <b>${dn(bai)}/${bai.length}</b></span><span class="ok">Clip <b>${dn(clip)}/${clip.length}</b></span><span class="ok">Live <b>${dn(live)}/${live.length}</b></span><span class="${st.wait ? 'm' : 'ok'}">Chờ chị duyệt <b>${st.wait}</b></span><span class="${st.open.length ? 'm' : 'ok'}">Việc đang mở <b>${st.open.length}/${st.tasks.length}</b></span></div>
    ${camps}<h3>Việc Marketing (Task OS)</h3>${tasks}
    <h3>Định hướng chung</h3><p class="hint">Dùng chung cho Phòng Chiến lược và mọi chiến dịch Marketing của ${esc(p.id)}. Lưu ở Strategy OS.${s.pending ? ' Có thay đổi đang chờ gửi.' : ''}</p><div class="fld">${DH_F.map(fld).join('')}</div>
    <h3>Sản phẩm</h3>${prodRows(b.prods, 'proj:' + id)}`,
    `${sItem(id) ? `<button class="btn" data-savedh="${esc(id)}">Lưu định hướng</button>` : ''}<button class="btn gh" data-newcamp="${esc(id)}">+ Chiến dịch</button>`);
}

/* ---------- Chiến dịch: 3 phần, danh sách phẳng ---------- */
function vChiendich() {
  ensureReq(); const f = UI.f.cd || {};
  const ok = (c) => (!f.st || c.status === f.st) && (!f.q || (c.id + c.name).toLowerCase().includes(f.q.toLowerCase()));
  const list = DB.camps.filter(ok);
  const line = (c) => `<div class="wrow">${campLine(c)}${c.status === 'Chờ chị duyệt' && isChi() ? `<button class="btn ok sm" data-apcamp="${esc(c.id)}">Duyệt</button>` : ''}</div>`;
  const openReq = DB.reqs.filter((r) => /Mới|Đang xem/.test(r.st));
  const hint = { chung: 'Chiến dịch chung của cả Vườn (thương hiệu, mùa vụ). Có thể gắn một chiến lược.', duan: 'Gắn Strategy ID. Định hướng (đối tượng, thông điệp, CTA, từ khoá, insight) dùng chung với chiến lược, dự án trong Strategy OS. Xem dự án ở Tổng quan › Dự án.', rieng: 'Không thuộc dự án nào. Marketing tự đề xuất, chị duyệt rồi mới làm.' };
  return (openReq.length ? `<a class="reqbar" href="#yeucau"><b>${openReq.length} yêu cầu từ các phòng</b><span>${esc(openReq.map((r) => r.from).filter((x, i, a) => a.indexOf(x) === i).join(', '))} đang cần Marketing</span><span class="chev">›</span></a>` : '')
  + `<div class="filters"><input type="search" placeholder="Tìm tên hoặc mã" data-f="cd.q" value="${esc(f.q || '')}">
    <select data-f="cd.st"><option value="">Mọi trạng thái</option>${CSTS.map((x) => `<option${f.st === x ? ' selected' : ''}>${x}</option>`).join('')}</select><span style="flex:1"></span><button class="btn" data-newcamp="">+ Tạo chiến dịch</button></div>`
  + ['chung', 'duan', 'rieng'].map((k) => { const cs = list.filter((c) => ctypeOf(c) === k); return sec('cd-' + k, CT_LBL[k], `<p class="hint" style="margin:0 0 10px">${hint[k]}</p>${cs.length ? `<div class="clist">${cs.map(line).join('')}</div>` : '<div class="empty">Chưa có chiến dịch nào ở phần này.</div>'}`, '', `${cs.length} chiến dịch`); }).join('');
}

/* ---------- Ưu đãi ---------- */
if (!OFF_F.some((x) => x.k === 'by')) OFF_F.splice(OFF_F.length - 1, 0, { k: 'by', l: 'Phòng tạo', t: 'sel', o: ['Chị', 'Marketing', 'Phòng Sản phẩm'] });
const isSP = (o) => /Sản phẩm/i.test(o.by || '');
function udRange() {
  const P = UI.udP || (UI.udP = { v: 'thang', d: TD.slice(0, 7) + '-01' }); const d = pd(P.d); const y = d.getFullYear(), m = d.getMonth();
  if (P.v === 'nam') return [new Date(y, 0, 1), new Date(y, 11, 31), `Năm ${y}`];
  if (P.v === 'quy') { const q = Math.floor(m / 3); return [new Date(y, q * 3, 1), new Date(y, q * 3 + 3, 0), `Quý ${q + 1}/${y}`]; }
  return [new Date(y, m, 1), new Date(y, m + 1, 0), `Tháng ${m + 1}/${y}`];
}
function vUudai() {
  const f = UI.udF || 'all';
  const arr = DB.offers.filter((o) => f === 'all' || (f === 'chung' ? !o.cd : f === 'sp' ? isSP(o) : !!o.cd));
  const [a, b, lbl] = udRange(); const A = ymd(a), B = ymd(b); const v = UI.udP.v;
  const offs = DB.offers.filter((o) => (!o.from || o.from <= B) && (!o.to || o.to >= A));
  const plan = DB.offerPlan.filter((r) => { const mm = String(r[0]).match(/(\d{1,2})\/(\d{4})/); if (!mm) return false; const k = `${mm[2]}-${mm[1].padStart(2, '0')}`; return k >= A.slice(0, 7) && k <= B.slice(0, 7); });
  const rows = [...offs.map((o) => ({ t: o.from ? `${vd(o.from)} – ${o.to ? vd(o.to) : '…'}` : 'Không hạn', k: o.from || '0', who: o.who, name: `${o.id} · ${o.name}`, val: offerVal(o), st: o.st, src: `Mã ưu đãi${o.cd ? ' · ' + o.cd : ' chung'}${isSP(o) ? ' · Phòng Sản phẩm' : ''}`, off: o.id })),
    ...plan.map((r) => { const mm = String(r[0]).match(/(\d{1,2})\/(\d{4})/); return { t: r[0], k: `${mm[2]}-${mm[1].padStart(2, '0')}`, who: r[1], name: r[2], val: r[3], st: r[4], src: 'Kế hoạch' }; })].sort((x, y) => String(x.k).localeCompare(String(y.k)));
  const step = v === 'nam' ? 12 : v === 'quy' ? 3 : 1;
  return sec('ud', 'Mã ưu đãi', `<div class="row" style="margin-bottom:14px"><div class="seg">${[['all', 'Tất cả'], ['chung', 'Mã chung'], ['cd', 'Theo chiến dịch'], ['sp', 'Phòng Sản phẩm tạo']].map(([k, l]) => `<button data-udf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div><span class="hint" style="margin:0">Một nguồn chung: tab Mã ưu đãi (Marketing OS). Sale đọc khi báo giá; Phòng Sản phẩm tạo được mã chung.</span></div>
    <div class="tw"><table class="stack"><thead><tr><th>Mã</th><th>Ưu đãi</th><th>Áp dụng</th><th>Thuộc</th><th>Thời gian</th><th>Phòng tạo</th><th>Tình trạng</th></tr></thead><tbody>
    ${arr.map((o) => `<tr class="click" data-off="${esc(o.id)}"><td><b>${esc(o.id)}</b></td><td>${esc(o.name)}<small class="d">${esc(offerVal(o))}${o.stack === 'Có' ? ' · cộng dồn' : ''}</small></td><td class="sm">${esc(o.who)}${Number(o.min) ? ` · từ ${esc(o.min)} khách` : ''}${o.lid ? `<small class="d">${esc(prod(o.lid)?.name || o.lid)}</small>` : ''}</td>
    <td class="sm">${o.cd ? `<a href="#cd-${esc(o.cd)}">${esc(o.cd)}</a>` : '<span class="chung">Chung</span>'}</td><td class="sm">${o.from ? `${vd(o.from)} – ${vd(o.to)}` : 'Không hạn'}</td><td class="sm">${esc(o.by || '—')}</td><td><span class="tag ${o.st === 'Đang chạy' ? 'g' : 'y'}">${esc(o.st)}</span></td></tr>`).join('') || '<tr><td colspan="7"><div class="empty">Không có mã.</div></td></tr>'}
    </tbody></table></div>`, `<button class="btn" data-newoff="">+ Tạo mã ưu đãi</button>`)
  + sec('ud-plan', `Kế hoạch ưu đãi · ${lbl}`, `<div class="row" style="margin-bottom:12px;justify-content:space-between"><div class="seg">${[['thang', 'Tháng'], ['quy', 'Quý'], ['nam', 'Năm']].map(([k, l]) => `<button data-udv="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="row"><button class="btn sm gh" data-udnav="-${step}" aria-label="Trước">‹</button><b class="sm">${lbl}</b><button class="btn sm gh" data-udnav="${step}" aria-label="Sau">›</button><button class="btn sm gh" data-udnav="0">Hiện tại</button></div></div>
    ${rows.length ? `<div class="tw"><table class="stack"><thead><tr><th>Thời gian</th><th>Khách</th><th>Chương trình / mã</th><th>Quyền lợi</th><th>Tình trạng</th><th>Nguồn</th></tr></thead><tbody>${rows.map((r) => `<tr${r.off ? ` class="click" data-off="${esc(r.off)}"` : ''}><td class="sm">${esc(r.t)}</td><td class="sm">${esc(r.who || '')}</td><td><b>${esc(r.name)}</b></td><td class="sm">${esc(r.val || '')}</td><td class="sm">${esc(r.st || '')}</td><td class="sm mute">${esc(r.src)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty"><b>${esc(lbl)} chưa có ưu đãi nào</b>Bấm “+ Tạo mã ưu đãi” để thêm.</div>`}
    <p class="hint" style="margin-top:10px">Gồm mã đang có hiệu lực trong kỳ và các chương trình trong kế hoạch ưu đãi (bản nội bộ, chưa công bố).</p>`);
}

/* ---------- Bài & Clip: theo chiến dịch hoặc dự án ---------- */
function bcScope() {
  const by = UI.bcBy || 'cd', st = UI.bcSt || 'run', f = UI.f.bc || {};
  const okC = (c) => st === 'all' || (st === 'run' ? RUN_C : DRAFT_C).test(c.status);
  const okP = (p) => st === 'all' || (st === 'run' ? RUN_P : DRAFT_P).test(p.status || '');
  const chips = by === 'cd'
    ? DB.camps.filter(okC).map((c) => [c.id, c.name, contOf(c.id).length, f.cd === c.id])
    : projList().filter(okP).map((p) => [p.id, p.name, pStats(p.id).conts.length, f.proj === p.id]).filter((x) => x[2]);
  return `<div class="row" style="margin-bottom:10px;gap:10px;flex-wrap:wrap"><span class="sm mute">Xem theo</span><div class="seg">${[['cd', 'Chiến dịch'], ['da', 'Dự án']].map(([k, l]) => `<button data-bcby="${k}" class="${by === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="seg">${[['run', 'Đang chạy'], ['draft', 'Nháp'], ['all', 'Tất cả']].map(([k, l]) => `<button data-bcst="${k}" class="${st === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="fchips" style="margin-bottom:12px"><button data-bcpick="" class="all ${!f.cd && !f.proj ? 'on' : ''}">Tất cả ${by === 'cd' ? 'chiến dịch' : 'dự án'} ${st === 'run' ? 'đang chạy' : st === 'draft' ? 'nháp' : ''}</button>${chips.map(([id, name, n, on]) => `<button data-bcpick="${by}|${esc(id)}" class="${on ? 'on' : ''}" title="${esc(id)}">${esc(short(name, 36))} <small>${n}</small></button>`).join('') || `<span class="sm mute">Không có ${by === 'cd' ? 'chiến dịch' : 'dự án'} nào ${st === 'run' ? 'đang chạy' : 'nháp'} có nội dung.</span>`}</div>`;
}
function bcInScope(c) {
  const st = UI.bcSt || 'run'; if (st === 'all') return true; const cp = camp(c.cd); if (!cp) return st === 'draft';
  if ((UI.bcBy || 'cd') === 'cd') return (st === 'run' ? RUN_C : DRAFT_C).test(cp.status);
  return projIds(cp).some((id) => { const p = projList().find((x) => x.id === id); return p && (st === 'run' ? RUN_P : DRAFT_P).test(p.status || ''); });
}
function filteredContents() {
  const f = UI.f.bc || {}; const K = UI.bcKind || 'all';
  let a = DB.contents.filter((c) => (K === 'all' || (K === 'live' ? isLive(c) : K === 'clip' ? isClip(c) && !isLive(c) : !isClip(c) && !isLive(c)))
    && (f.cd || f.proj || bcInScope(c)) && (!f.proj || projIds(camp(c.cd) || {}).includes(f.proj)) && (!f.cd || c.cd === f.cd) && (!f.ch || c.ch === f.ch) && (!f.type || c.type === f.type)
    && (f.st === undefined || f.st === '' || String(c.st) === f.st) && (!f.owner || c.owner === f.owner) && (!f.prod || (c.prods || camp(c.cd)?.prods || []).includes(f.prod)) && (!f.date || c.date === f.date)
    && (!f.q || `${c.id} ${c.title} ${c.body || ''}`.toLowerCase().includes(f.q.toLowerCase())));
  if (UI.sortK) a = [...a].sort((x, y) => String(x[UI.sortK] ?? '').localeCompare(String(y[UI.sortK] ?? ''), 'vi', { numeric: true }) * UI.sortD);
  return a;
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if (d.udv) { UI.udP = { v: d.udv, d: (UI.udP || {}).d || TD }; return rr(); }
  if (d.udnav !== undefined) { const n = Number(d.udnav); const P = UI.udP; if (!n) P.d = TD.slice(0, 7) + '-01'; else { const x = pd(P.d); P.d = ymd(new Date(x.getFullYear(), x.getMonth() + n, 1)); } return rr(); }
  if (d.bcby) { UI.bcBy = d.bcby; UI.f.bc = Object.assign(UI.f.bc || {}, { cd: '', proj: '' }); return rr(); }
  if (d.bcst) { UI.bcSt = d.bcst; UI.f.bc = Object.assign(UI.f.bc || {}, { cd: '', proj: '' }); return rr(); }
  if (d.bcpick !== undefined) { const [k, id] = d.bcpick.split('|'); UI.f.bc = Object.assign(UI.f.bc || {}, { cd: k === 'cd' ? id : '', proj: k === 'da' ? id : '' }); return rr(); }
});

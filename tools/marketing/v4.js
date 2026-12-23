/* ===== Phòng Marketing vòng 4 (góp ý chị 17/12 tối) =====
 * Ghép vào cuối app.js (build.py). Hàm khai báo lại ở đây thay hàm cùng tên trong app.js.
 * - Tổng quan: xem theo Chiến dịch hoặc Dự án, bỏ "Cần để ý".
 * - Chiến dịch chia 3 phần: Chung doanh nghiệp, Theo chiến lược/dự án, Riêng Marketing.
 * - Định hướng (đối tượng, mục tiêu, thông điệp, CTA, từ khoá, KPI, insight) của chiến dịch gắn Strategy ID
 *   là định hướng CHUNG của chiến lược/dự án đó trong Strategy OS (đọc và ghi qua hàng chờ Phòng Chiến lược).
 * - Chiến dịch, livestream chọn nhiều mã ưu đãi; live có sản phẩm đẩy kèm khung giờ.
 * - Kế hoạch: danh sách bài/clip/live (chọn loại, sửa đủ), cảnh quay lấy từ kịch bản đã duyệt.
 * - Kho tư liệu dạng bảng, theo kho của chiến lược/dự án. Công việc chỉ việc Marketing.
 * - Quảng cáo: chọn chiến dịch, chọn nhiều bài, mẫu đề xuất, chép, nhân bản.
 * - Trend chỉ còn báo cáo; khung đọc clip, kết nối, phân quyền gom về Cài đặt.
 */
const STRAT = () => (window.MKLIVE && MKLIVE.strat) || [];
const sItem = (id) => STRAT().find((s) => s.id === id);
// Đưa chiến lược (2027-S01…) vào danh sách chọn Strategy ID cùng dự án
(() => { STRAT().filter((s) => s.kind === 'Chiến lược' && !DB.projs.some((p) => p.id === s.id)).forEach((s) => DB.projs.push({ id: s.id, name: s.name, obj: s.out, kpi: s.kpi, goal: s.target, status: s.status, kind: 'Chiến lược', budget: '' })); DB.projs.sort((a, b) => String(a.id).localeCompare(String(b.id))); })();
// Chiến dịch gắn chiến lược/dự án dùng định hướng chung: chép sang chiến dịch để AI và Marketing OS dùng đúng một bản
function mirrorDH() { DB.camps.forEach((c) => { const s = c.proj && sItem(c.proj); if (!s) return; [['aud', 'aud'], ['out', 'obj'], ['msg', 'msg'], ['cta', 'cta'], ['kw', 'kw'], ['kpi', 'kpi'], ['target', 'goal'], ['insight', 'insight']].forEach(([k, ck]) => { if (s[k]) c[ck] = s[k]; }); }); }
mirrorDH();
const ctypeOf = (c) => c.type === 'Chung của doanh nghiệp' ? 'chung' : c.proj ? 'duan' : 'rieng';
const CT_LBL = { chung: 'Chung doanh nghiệp', duan: 'Theo chiến lược, dự án', rieng: 'Riêng Marketing' };
const mkTasks = (cd) => tasksOf(cd).filter((t) => /Marketing/i.test(t.dept || ''));
const isChi = () => !(window.MKLIVE && MKLIVE.info && MKLIVE.info.isChi === false);

/* ---------- Tổng quan ---------- */
function vTongquan() {
  const by = UI.tqBy || 'cd';
  const run = DB.camps.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status));
  const draft = DB.camps.filter((c) => /Chờ chị duyệt|Nháp/.test(c.status));
  const wait = DB.contents.filter((c) => isAppr(c.st));
  const seg = `<div class="seg">${[['cd', 'Chiến dịch'], ['da', 'Dự án']].map(([k, l]) => `<button data-tqby="${k}" class="${by === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const line = (c) => `<div class="wrow">${campLine(c)}${c.status === 'Chờ chị duyệt' && isChi() ? `<button class="btn ok sm" data-apcamp="${esc(c.id)}">Duyệt</button>` : ''}</div>`;
  let left;
  if (by === 'cd') {
    left = `<div class="clist">${run.map(line).join('') || '<div class="empty">Chưa có chiến dịch đang chạy.</div>'}</div>`
      + (draft.length ? `<h3 class="subh">Nháp, chờ chị duyệt <small>${draft.length}</small></h3><div class="clist">${draft.map(line).join('')}</div>` : '');
  } else {
    const ids = [...new Set(DB.camps.filter((c) => c.proj).map((c) => c.proj))];
    left = ids.length ? ids.map((pid) => { const p = proj(pid) || sItem(pid) || { id: pid, name: pid }; const cs = DB.camps.filter((c) => c.proj === pid); const nRun = cs.filter((c) => /Đang chạy|Chuẩn bị/.test(c.status)).length;
      return `<div class="pgrp"><button class="pgh" data-proj="${esc(pid)}"><span><b>${esc(p.name)}</b><small>${esc((p.kind || 'Dự án') + ' ' + p.id)} · ${cs.length} chiến dịch, ${nRun} đang chạy</small></span><span class="lnk sm">Định hướng</span></button><div class="clist">${cs.map(line).join('')}</div></div>`; }).join('')
      : '<div class="empty">Chưa có chiến dịch nào gắn chiến lược, dự án.</div>';
    const own = DB.camps.filter((c) => !c.proj);
    if (own.length) left += `<h3 class="subh">Không gắn dự án <small>${own.length}</small></h3><div class="clist">${own.map(line).join('')}</div>`;
  }
  return `<div class="ov2">
    <div>${sec('tq-run', 'Đang chạy', left, `${seg}<button class="btn sm" data-newcamp="">+ Chiến dịch</button>`)}</div>
    <div>${reqBox()}${sec('tq-wait', 'Chờ chị duyệt', wait.length ? `<ul class="plain">${wait.slice(0, 8).map((c) => `<li data-ct="${esc(c.id)}"><b>${ctitle(c)}</b><small>${esc(WF[c.st])} · ${esc(c.cd)}</small></li>`).join('')}</ul>${wait.length > 8 ? `<a class="lnk sm" href="#baiclip">Xem hết ${wait.length}</a>` : ''}` : '<div class="empty">Không có gì chờ duyệt.</div>')}</div></div>
    ${sec('tq-week', 'Lịch tuần này', weekMatrix(monday(TODAY), 'camp', null, true), `<a class="lnk sm" href="#lich">Mở lịch</a>`)}`;
}

/* ---------- Chiến dịch: 3 phần ---------- */
function vChiendich() {
  ensureReq(); const f = UI.f.cd || {};
  const ok = (c) => (!f.st || c.status === f.st) && (!f.q || (c.id + c.name).toLowerCase().includes(f.q.toLowerCase()));
  const list = DB.camps.filter(ok);
  const line = (c) => `<div class="wrow">${campLine(c)}${c.status === 'Chờ chị duyệt' && isChi() ? `<button class="btn ok sm" data-apcamp="${esc(c.id)}">Duyệt</button>` : ''}</div>`;
  const openReq = DB.reqs.filter((r) => /Mới|Đang xem/.test(r.st));
  const pblock = (pid, cs) => { const p = proj(pid) || sItem(pid) || { id: pid, name: pid };
    return `<div class="pgrp"><button class="pgh" data-proj="${esc(pid)}"><span><b>${esc(p.name)}</b><small>${esc((p.kind || 'Dự án') + ' ' + p.id)}${p.obj || p.goal ? ' · ' + esc(short(p.obj || p.goal, 70)) : ''}</small></span><span class="lnk sm">Định hướng chung</span></button><div class="clist">${cs.map(line).join('')}</div></div>`; };
  const part = (k) => { const cs = list.filter((c) => ctypeOf(c) === k); if (k !== 'duan') return cs.map(line).join(''); const ids = [...new Set(cs.map((c) => c.proj))]; return ids.map((pid) => pblock(pid, cs.filter((c) => c.proj === pid))).join(''); };
  const hint = { chung: 'Chiến dịch chung của cả Vườn (thương hiệu, mùa vụ). Có thể gắn một chiến lược.', duan: 'Gắn Strategy ID. Định hướng (đối tượng, thông điệp, CTA, từ khoá, insight) dùng chung với chiến lược, dự án trong Strategy OS.', rieng: 'Không thuộc dự án nào. Marketing tự đề xuất, chị duyệt rồi mới làm.' };
  return (openReq.length ? `<a class="reqbar" href="#yeucau"><b>${openReq.length} yêu cầu từ các phòng</b><span>${esc(openReq.map((r) => r.from).filter((x, i, a) => a.indexOf(x) === i).join(', '))} đang cần Marketing</span><span class="chev">›</span></a>` : '')
  + `<div class="filters"><input type="search" placeholder="Tìm tên hoặc mã" data-f="cd.q" value="${esc(f.q || '')}">
    <select data-f="cd.st"><option value="">Mọi trạng thái</option>${CSTS.map((x) => `<option${f.st === x ? ' selected' : ''}>${x}</option>`).join('')}</select><span style="flex:1"></span><button class="btn" data-newcamp="">+ Tạo chiến dịch</button></div>`
  + ['chung', 'duan', 'rieng'].map((k) => { const n = list.filter((c) => ctypeOf(c) === k).length; return sec('cd-' + k, CT_LBL[k], `<p class="hint" style="margin:0 0 10px">${hint[k]}</p>${n ? `<div class="clist">${part(k)}</div>` : '<div class="empty">Chưa có chiến dịch nào ở phần này.</div>'}`, '', `${n} chiến dịch`); }).join('');
}
// Dòng chiến dịch: thêm nhãn trạng thái rõ cho nháp, chờ duyệt
function campLine(c) {
  const n = counts(c.id); const plan = (n.postsPlan + n.clipsPlan + n.livesPlan) || 0; const pct = plan ? Math.min(100, Math.round(n.done / plan * 100)) : 0;
  const st = c.status === 'Đang chạy' ? 'run' : c.status === 'Chuẩn bị' ? 'prep' : 'draft';
  return `<a class="cl" href="#cd-${esc(c.id)}"><span class="dot st-${st}"></span>
    <span class="cn"><b>${esc(c.name)}</b><small>${esc(c.id)}${c.proj ? ' · ' + esc(c.proj) : ''}${c.start ? ` · ${vd(c.start)}–${vd(c.end)}` : ''}</small></span>
    <span class="cp">${plan ? `<span class="bar"><i style="width:${pct}%"></i></span><small>${n.done}/${plan} nội dung xong</small>` : '<small class="mute">Chưa lên kế hoạch số lượng</small>'}</span>
    <span class="cw">${n.wait ? `<b>${n.wait}</b> chờ duyệt` : ''}</span><span class="cs ${c.status === 'Chờ chị duyệt' ? 'wait' : ''}">${esc(c.status)}</span><span class="chev">›</span></a>`;
}

/* ---------- Định hướng chung với Strategy OS ---------- */
const DH_F = [['aud', 'Đối tượng khách hàng', 'Ai sẽ mua?'], ['out', 'Mục tiêu', 'Để làm gì, đầu ra là gì?'], ['msg', 'Thông điệp cần truyền tải', '', 1], ['cta', 'CTA', 'Khách cần làm gì?'], ['kw', 'Từ khoá', 'cách nhau bằng dấu phẩy'], ['kpi', 'KPI', 'Đo bằng con số nào?'], ['target', 'Mức cần đạt (Goal)', 'Đạt gì, đến khi nào?'], ['insight', 'Insight khách hàng', 'Khách đang nghĩ gì, lo gì?', 1]];
const CAMP_DH = { out: 'obj', target: 'goal' }; // tên ô trên chiến dịch (cũ)
function dhBox(c) {
  const s = c.proj ? sItem(c.proj) : null;
  const val = (k) => { const ck = CAMP_DH[k] || k; return s ? (s[k] || c[ck] || '') : (c[ck] || ''); };
  const fill = s && DH_F.some(([k]) => !s[k] && c[CAMP_DH[k] || k]);
  const fld = ([k, l, ph, w]) => w ? `<label class="w">${l}<textarea ${s ? 'data-dh' : 'data-ck'}="${s ? k : CAMP_DH[k] || k}" rows="2" placeholder="${esc(ph || '')}">${esc(val(k))}</textarea></label>`
    : `<label>${l}<input ${s ? 'data-dh' : 'data-ck'}="${s ? k : CAMP_DH[k] || k}" value="${esc(val(k))}" placeholder="${esc(ph || '')}"></label>`;
  const note = s ? `<p class="note">Định hướng dùng chung với ${esc(s.kind.toLowerCase())} <b>${esc(s.id)} · ${esc(short(s.name, 60))}</b> trong Strategy OS. Sửa ở đây là Phòng Chiến lược thấy ngay; Strategy OS nhận trong vòng 10 phút.${s.pending ? ' <b>Có thay đổi đang chờ gửi Strategy OS.</b>' : ''}${fill ? ' Ô nào Strategy OS còn trống thì đang hiện nội dung cũ của chiến dịch; bấm Lưu để đưa lên.' : ''}</p>`
    : `<p class="hint" style="margin:0 0 10px">Chiến dịch chưa gắn chiến lược, dự án nên định hướng lưu riêng ở chiến dịch (Marketing OS).</p>`;
  return sec('cd-dh', s ? 'Định hướng chung' : 'Định hướng', `${note}<div class="fld">${DH_F.map(fld).join('')}</div>`,
    `${s ? `<button class="btn sm" data-savedh="${esc(s.id)}">Lưu định hướng</button>` : ''}<button class="btn sm ai" data-aifill2="${esc(c.id)}">AI điền</button>`);
}
function offPick(sel, attr) {
  const all = DB.offers; if (!all.length) return '<p class="hint" style="margin:0">Chưa có mã ưu đãi nào. Tạo ở trang Ưu đãi.</p>';
  return `<div class="picks">${all.map((o) => `<label class="pick${sel.includes(o.id) ? ' on' : ''}"><input type="checkbox" ${attr}="${esc(o.id)}"${sel.includes(o.id) ? ' checked' : ''}><span><b>${esc(o.id)}</b><small>${esc(o.name)} · ${esc(offerVal(o))} · ${esc(o.st)}</small></span></label>`).join('')}</div>`;
}
function infoTab(c) {
  const sum = planSum(c.id); const pj = proj(c.proj);
  const inp = (k, l, ph = '', type = 'text') => `<label>${l}<input data-ck="${k}" type="${type}" value="${esc(c[k] ?? '')}" placeholder="${esc(ph)}"></label>`;
  c.offers = Array.isArray(c.offers) ? c.offers : DB.offers.filter((o) => o.cd === c.id).map((o) => o.id);
  const need = sum.reduce((a, x) => a + x.need, 0), have = sum.reduce((a, x) => a + Math.min(x.have, x.need), 0); const pct = need ? Math.round(have / need * 100) : 0;
  const n = counts(c.id);
  return `<div class="state">
    <div><span class="lbl">Tình trạng</span><b>${esc(c.status)}</b><small>${c.status === 'Chờ chị duyệt' ? 'Chưa duyệt' : c.apAt ? 'Chị duyệt ' + esc(c.apAt) : 'Đã qua duyệt'}</small></div>
    <div><span class="lbl">Thời gian</span><b>${c.start ? `${vd(c.start)} – ${vd(c.end)}` : '—'}</b><small>${c.end && c.end >= TD ? `còn ${Math.max(0, Math.round((new Date(c.end) - TODAY) / 864e5))} ngày` : c.end ? 'đã hết' : 'chưa đặt ngày'}</small></div>
    <div class="grow"><span class="lbl">Tiến độ nội dung</span><span class="bar"><i style="width:${pct}%"></i></span><small>${have}/${need || '—'} xong theo kế hoạch · ${n.wait} chờ chị duyệt</small></div>
    <div class="need">${sum.map((x) => `<span class="${x.miss ? 'm' : 'ok'}">${esc(x.name)} <b>${x.have}/${x.need}</b></span>`).join('')}<button class="lnk sm" data-dtab="kh">Kế hoạch ›</button></div></div>
  <div class="det"><div class="dmain">
    ${dhBox(c)}
    ${sec('cd-sp', 'Sản phẩm của chiến dịch', prodRows(c.prods, 'camp:' + c.id))}
    ${sec('cd-ud', 'Mã ưu đãi dùng cho chiến dịch', `<p class="hint" style="margin:0 0 8px">Tick nhiều mã. Sale, nội dung, quảng cáo, live của chiến dịch dùng đúng các mã này.</p>${offPick(c.offers, 'data-campoff')}`, `<button class="btn sm gh" data-newoff="${esc(c.id)}">+ Mã mới</button>`)}
  </div><div class="dside">
    ${sec('cd-ng', 'Thiết lập', `<div class="fld one"><label>Loại chiến dịch<select data-ck="type">${CTYPES.map((x) => `<option${x === c.type ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Chiến lược / dự án (Strategy ID)<select data-ck="proj">${optProjs().map(([v, t]) => `<option value="${esc(v)}"${v === c.proj ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <div class="fld" style="grid-template-columns:1fr 1fr">${inp('start', 'Bắt đầu', '', 'date')}${inp('end', 'Kết thúc', '', 'date')}</div>
      <label>Trạng thái<select data-ck="status">${CSTS.map((x) => `<option${x === c.status ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Phụ trách<input value="${esc(OWNER)}" disabled></label></div>`)}
    ${sec('cd-ns', 'Ngân sách', pj ? `<div class="big">${pj.budget ? money(pj.budget) : '—'}</div><p class="hint">${pj.budget ? `Ngân sách duyệt của ${esc(pj.id)} (Strategy OS).` : `${esc(pj.id)} chưa ghi ngân sách.`} Chỉ đọc.</p>` : '<p class="hint" style="margin:0">Gắn chiến lược, dự án để lấy ngân sách.</p>')}
    ${sec('cd-doc', 'Tài liệu bắt buộc', docsBox(c))}
    <div class="savebar"><button class="btn" data-savecamp="${esc(c.id)}">Lưu chiến dịch</button></div>
  </div></div>`;
}

function openProj(id) {
  const p = proj(id) || { id, name: id }; const s = sItem(id) || {}; const b = (DB.pb = DB.pb || {})[id] || (DB.pb[id] = { prods: [...new Set(DB.camps.filter((c) => c.proj === id).flatMap((c) => c.prods || []))] });
  const cs = DB.camps.filter((c) => c.proj === id);
  const fld = ([k, l, ph, w]) => w ? `<label class="w">${l}<textarea data-dh="${k}" rows="2" placeholder="${esc(ph || '')}">${esc(s[k] || '')}</textarea></label>` : `<label>${l}<input data-dh="${k}" value="${esc(s[k] || '')}" placeholder="${esc(ph || '')}"></label>`;
  drawer(`${esc(p.name)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(s.kind || 'Dự án')} ${esc(p.id)} · ${esc(p.status || s.status || '')} · Strategy OS</div>`,
    `<div class="kv2"><span>Thời gian</span><span>${p.start ? `${vdy(p.start)} – ${vdy(p.end)}` : '—'}</span><span>Ngân sách</span><span>${p.budget ? money(p.budget) : 'Chưa ghi trong Strategy OS'}</span><span>Chiến dịch</span><span>${cs.map((c) => `<a href="#cd-${esc(c.id)}">${esc(c.id)}</a>`).join(', ') || '—'}</span></div>
    <h3>Định hướng chung</h3><p class="hint">Dùng chung cho Phòng Chiến lược và mọi chiến dịch Marketing của ${esc(p.id)}. Lưu ở Strategy OS.${s.pending ? ' Có thay đổi đang chờ gửi.' : ''}</p><div class="fld">${DH_F.map(fld).join('')}</div>
    <h3>Sản phẩm</h3>${prodRows(b.prods, 'proj:' + id)}`,
    `${sItem(id) ? `<button class="btn" data-savedh="${esc(id)}">Lưu định hướng</button>` : ''}<button class="btn gh" data-newcamp="${esc(id)}">+ Chiến dịch</button>`);
}

/* ---------- Kế hoạch: danh sách bài, clip, live ---------- */
const PI_TYPES = [['Bài viết', 'Bài Facebook'], ['Clip', 'Short/Reels'], ['Livestream', 'Livestream'], ['Bài đăng nhóm', 'Bài đăng nhóm']];
const piType = (ct) => isLive(ct) ? 'Livestream' : isClip(ct) ? 'Clip' : /nhóm/.test(ct.type) ? 'Bài đăng nhóm' : 'Bài viết';
function planItems(id) {
  const p = campPlan(id);
  if (!Array.isArray(p.items)) { const RX = /^(Bài viết|Clip|Livestream|Bài đăng nhóm):\s*/; p.items = (p.titles || []).filter(Boolean).map((x) => { const m = String(x).match(RX); return { t: String(x).replace(RX, ''), type: m ? m[1] : 'Bài viết' }; }); }
  return p.items;
}
function vPlan(id) {
  const c = camp(id); const p = campPlan(id); const items = planItems(id); const cs = contOf(id);
  const inS = 'border:1px solid var(--line);border-radius:8px;padding:6px 8px;width:100%;background:var(--card)';
  const sc = DB.scenes.filter((s) => s.cd === id);
  const kind = UI.piKind || 'all';
  const shown = cs.filter((x) => kind === 'all' || piType(x) === kind);
  return sec('kh', '1. Cần bao nhiêu', `<p class="hint" style="margin:0 0 12px">Số lượng bài, clip, live, bài đăng nhóm chiến dịch cần. AI đọc bảng này để lên danh sách.</p>
    <div class="tw"><table class="plan"><thead><tr><th>Hạng mục</th><th>Kênh phân phối</th><th>Cần</th><th>Đã có</th><th>Thiếu</th><th>Yêu cầu riêng</th><th></th></tr></thead><tbody>
    ${p.rows.map((r, i) => { const have = haveOf(id, r[0]); const miss = Math.max(0, (+r[1] || 0) - have); return `<tr><td><input data-pr="${i}|0" value="${esc(r[0])}" style="${inS};font-weight:600"></td><td><input data-pr="${i}|2" value="${esc(r[2] || '')}" placeholder="Facebook, TikTok…" style="${inS}"></td>
      <td><input type="number" min="0" data-pr="${i}|1" value="${esc(r[1])}" style="${inS};width:70px"></td><td><b>${have}</b></td><td>${miss ? `<span class="tag r">${miss}</span>` : '<span class="tag g">đủ</span>'}</td><td><input data-pr="${i}|3" value="${esc(r[3] || '')}" placeholder="vd: có mã ưu đãi" style="${inS}"></td><td><button class="x sm" data-delrow="${esc(id)}|${i}" aria-label="Bỏ hạng mục">×</button></td></tr>`; }).join('')}
    </tbody></table></div><div class="row" style="margin:10px 0 6px"><button class="btn sm gh" data-addrow="${esc(id)}">+ Thêm hạng mục</button></div>
    <div class="fld"><label class="w">Yêu cầu nội dung<textarea data-pt="req" rows="2" placeholder="Giọng Ngoại kể, có ảnh thật, không hứa giá…">${esc(p.req || '')}</textarea></label></div>
    <div class="row"><button class="btn" data-saveplan="${esc(id)}">Lưu</button></div>`)
  + sec('kh-list', '2. Danh sách AI lên, chị duyệt tiêu đề', `<p class="hint" style="margin:0 0 10px">AI đọc số lượng còn thiếu, định hướng chung, sản phẩm, mã ưu đãi rồi lên đủ danh sách. Chị sửa tiêu đề, đổi loại, bỏ dòng; xong bấm “Đưa vào Bài, clip, live” để AI viết tiếp.</p>
    ${items.length ? `<div class="tw"><table class="stack"><thead><tr><th style="width:150px">Loại</th><th>Tiêu đề</th><th style="width:170px">Tình trạng</th><th></th></tr></thead><tbody>${items.map((x, i) => { const ct = x.ct && cs.find((k) => k.id === x.ct); return `<tr><td><select data-pi="${i}|type" style="${inS}">${PI_TYPES.map(([k]) => `<option${k === x.type ? ' selected' : ''}>${k}</option>`).join('')}</select></td><td><input data-pi="${i}|t" value="${esc(x.t)}" style="${inS};font-size:15px"></td><td>${ct ? `${stTag(ct.st)}` : '<span class="tag">Chưa đưa vào</span>'}</td><td style="white-space:nowrap">${ct ? `<button class="btn sm gh" data-ct="${esc(ct.id)}">Sửa đủ</button>` : ''} <button class="x sm" data-pidel="${esc(id)}|${i}" aria-label="Bỏ">×</button></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">Chưa có danh sách. Bấm “AI lên danh sách”.</div>'}
    <div class="row" style="margin-top:10px"><button class="btn sm gh" data-piadd="${esc(id)}">+ Thêm dòng</button><button class="btn sm ai" data-aiplan="${esc(id)}" data-lbl="AI lên danh sách bài, clip, live">AI lên danh sách</button><button class="btn sm" data-pimk="${esc(id)}">Đưa vào Bài, clip, live</button></div>`)
  + sec('kh-nd', '3. Bài, clip, live của chiến dịch', `<div class="row" style="margin-bottom:10px"><div class="seg">${[['all', 'Tất cả'], ['Bài viết', 'Bài'], ['Clip', 'Clip'], ['Livestream', 'Livestream'], ['Bài đăng nhóm', 'Bài đăng nhóm']].map(([k, l]) => `<button data-pikind="${esc(k)}" class="${kind === k ? 'on' : ''}">${l} <small>${k === 'all' ? cs.length : cs.filter((x) => piType(x) === k).length}</small></button>`).join('')}</div></div>${contentTable(shown)}<p class="hint">Bấm một dòng để sửa đủ: tiêu đề, loại, kịch bản, cảnh, file, ngày đăng.</p>`,
    `<button class="btn sm" data-newct="${esc(id)}|Bài Facebook">+ Bài</button><button class="btn sm gh" data-newct="${esc(id)}|Short/Reels">+ Clip</button><button class="btn sm gh" data-newct="${esc(id)}|Livestream">+ Live</button>`)
  + sec('kh-cq', '4. Cảnh cần quay, ảnh cần có', `<p class="hint" style="margin:0 0 10px">Khi kịch bản clip, live đã duyệt, bấm “Lấy từ kịch bản” để ra đủ danh sách cảnh cần quay. Bấm một dòng để sửa, giao việc cho người quay.</p>${sceneTable2(sc)}`,
    `<button class="btn sm" data-mkscenes="${esc(id)}">Lấy từ kịch bản đã duyệt</button><button class="btn sm gh" data-newscene="${esc(id)}">+ Cảnh</button>`);
}
function sceneTable2(arr) {
  if (!arr.length) return '<div class="empty"><b>Chưa có cảnh nào cần quay</b></div>';
  return `<div class="tw"><table class="stack"><thead><tr><th>Mã</th><th>Cảnh quay / ảnh cần</th><th>Loại</th><th>Dùng cho</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th><th></th></tr></thead><tbody>${arr.map((s) => { const late = s.due && s.due < TD && !/Xong|Đã/.test(s.st); return `<tr class="click" data-scene="${esc(s.id)}"><td class="sm">${esc(s.id)}</td><td>${esc(s.name)}</td><td class="sm">${esc(s.kind)}</td><td class="sm">${esc(s.use)}</td><td class="sm">${esc(s.who || '—')}</td><td class="sm" style="${late ? 'color:var(--red);font-weight:600' : ''}">${s.due ? vd(s.due) : 'theo lịch'}${late ? ' · trễ' : ''}</td><td><span class="tag ${/Xong|Đã/.test(s.st) ? 'g' : 'y'}">${esc(s.st)}</span></td><td style="white-space:nowrap"><button class="btn sm gh" data-scdone="${esc(s.id)}">${/Xong|Đã/.test(s.st) ? 'Mở lại' : 'Đã có'}</button> <button class="btn sm gh" data-sctask="${esc(s.id)}">Giao việc</button></td></tr>`; }).join('')}</tbody></table></div>`;
}
const SC_F = [{ k: 'name', l: 'Cảnh quay / ảnh cần', w: 1 }, { k: 'kind', l: 'Loại', t: 'sel', o: ['Cảnh quay', 'Ảnh chụp', 'Ảnh AI', 'Video ngắn', 'Thiết kế'] }, { k: 'use', l: 'Dùng cho (mã bài, clip)' }, { k: 'who', l: 'Người làm', t: 'sel', o: () => PEOPLE.map((x) => [x, x || '— Chọn —']) }, { k: 'due', l: 'Hạn', t: 'date' }, { k: 'st', l: 'Trạng thái', t: 'sel', o: ['Cần quay', 'Cần chụp', 'Cần tạo', 'Đã giao', 'Đã có', 'Xong'] }, { k: 'note', l: 'Ghi chú cho người quay', t: 'area' }];
function nextScId() { const n = DB.scenes.map((s) => +(String(s.id).match(/^CQ-(\d+)$/) || [0, 0])[1]).reduce((a, b) => Math.max(a, b), 0); return 'CQ-' + String(n + 1).padStart(2, '0'); }
function openScene(id) { const s = DB.scenes.find((x) => x.id === id); if (!s) return; drawer(`${esc(s.id)} · Cảnh cần quay<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(cname(s.cd))}</div>`, fieldsHTML(SC_F, s), `<button class="btn" data-savescene="${esc(id)}">Lưu</button><button class="btn gh" data-sctask="${esc(id)}">Giao việc (Task OS)</button>`); }

/* ---------- Kho tư liệu: bảng, theo kho chiến lược/dự án ---------- */
const driveUrl2 = (d) => /^https?:/.test(d) ? d : 'https://drive.google.com/drive/folders/' + d;
function stratKho(c) { const ids = String(c.proj || '').split(/[,;\s]+/).filter(Boolean); return (MKLIVE.kho || []).filter((k) => ids.includes(k['Mã']) && (k['Hình ảnh'] || k['Thư mục Drive'])); }
function driveBox(c) {
  const ks = stratKho(c);
  const rows = ks.map((k) => `<tr><td><b>${esc(k['Mã'])}</b><div class="sm mute">${esc(String(k['Tên'] || '').split('\n')[0].slice(0, 70))}</div></td><td class="sm">Kho của ${/-S\d/.test(k['Mã']) ? 'chiến lược' : 'dự án'} (Strategy OS)</td><td style="white-space:nowrap">${k['Hình ảnh'] ? `<a class="btn sm" href="${esc(k['Hình ảnh'])}" target="_blank" rel="noopener">🖼 Hình ảnh</a>` : ''} ${k['Thư mục Drive'] ? `<a class="btn sm gh" href="${esc(k['Thư mục Drive'])}" target="_blank" rel="noopener">Cả kho</a>` : ''}</td></tr>`);
  if (c.drive) rows.push(`<tr><td><b>${esc(c.id)}</b><div class="sm mute">Thư mục riêng của chiến dịch</div></td><td class="sm">Marketing Media · Kho tư liệu</td><td><a class="btn sm gh" href="${esc(driveUrl2(c.drive))}" target="_blank" rel="noopener">Mở thư mục</a></td></tr>`);
  const body = rows.length ? `<div class="tw"><table class="stack"><thead><tr><th>Kho</th><th>Thuộc</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    : `<div class="empty">${c.proj ? `${esc(pname(c.proj))} chưa có kho trong Strategy OS. Phòng Chiến lược tạo kho cho chiến lược, dự án (6 thư mục con, có thư mục Hình ảnh).` : 'Chiến dịch chưa gắn chiến lược, dự án nên chưa có kho chung.'}</div>`;
  return sec('cd-drive', 'Kho tư liệu', body + (!c.drive && !ks.length ? `<div class="row" style="margin-top:10px"><button class="btn sm gh" data-mkdrive="${esc(c.id)}">Tạo thư mục ảnh riêng cho chiến dịch</button></div>` : ''));
}
function assetTable(arr) {
  if (!arr.length) return '<div class="empty"><b>Chưa có tư liệu</b>Bấm “+ Tư liệu” để ghi link ảnh, video.</div>';
  return `<div class="tw"><table class="stack"><thead><tr><th>Mã</th><th>Tư liệu</th><th>Loại</th><th>Chương trình</th><th>Quyền dùng</th><th></th></tr></thead><tbody>${arr.map((a) => `<tr><td class="sm">${esc(a.id)}</td><td><b>${esc(a.name)}</b>${a.cd ? `<div class="sm mute">${esc(a.cd)}</div>` : ''}</td><td class="sm">${esc(a.kind)}</td><td class="sm">${esc(a.prog || '—')}</td><td><span class="tag ${a.right === 'Đã kiểm tra' ? 'g' : 'y'}">${esc(a.right)}</span></td><td style="white-space:nowrap">${a.url ? `<a class="btn sm gh" href="${esc(a.url)}" target="_blank" rel="noopener">Mở</a>` : ''} <button class="btn sm gh" data-right="${esc(a.id)}">${a.right === 'Đã kiểm tra' ? 'Bỏ đánh dấu' : 'Đã kiểm quyền'}</button></td></tr>`).join('')}</tbody></table></div>`;
}
function khoTab(c) {
  return driveBox(c) + sec('cd-tl', 'Tư liệu đã có', assetTable(DB.assets.filter((a) => a.cd === c.id)), `<button class="btn sm gh" data-newasset>+ Tư liệu</button>`)
    + sec('cd-cq2', 'Cảnh cần quay, ai đang làm', sceneTable2(DB.scenes.filter((s) => s.cd === c.id)), `<button class="btn sm gh" data-newscene="${esc(c.id)}">+ Cảnh</button>`);
}
function vKho() {
  const by = UI.khoBy || 'cd';
  const rowsCd = DB.camps.map((c) => { const ks = stratKho(c); const as = DB.assets.filter((a) => a.cd === c.id); const sc = DB.scenes.filter((s) => s.cd === c.id && !/Xong|Đã/.test(s.st));
    return `<tr><td><a href="#cd-${esc(c.id)}"><b>${esc(c.name)}</b></a>${c.proj ? `<div class="sm mute">${esc(pname(c.proj))}</div>` : ''}</td><td>${ks.map((k) => `<a class="btn sm" href="${esc(k['Hình ảnh'] || k['Thư mục Drive'])}" target="_blank" rel="noopener">🖼 ${esc(k['Mã'])}</a>`).join(' ')}${c.drive ? ` <a class="btn sm gh" href="${esc(driveUrl2(c.drive))}" target="_blank" rel="noopener">Thư mục ${esc(c.id)}</a>` : ''}${!ks.length && !c.drive ? '<span class="sm mute">Chưa có kho</span>' : ''}</td><td class="sm">${as.length} tư liệu</td><td class="sm">${sc.length ? `<span class="tag y">${sc.length} cảnh còn cần</span>` : '—'}</td></tr>`; }).join('');
  const kho = (MKLIVE.kho || []);
  const rowsDa = kho.map((k) => { const cs = DB.camps.filter((c) => String(c.proj || '').split(/[,;\s]+/).includes(k['Mã'])); return `<tr><td><b>${esc(k['Mã'])}</b><div class="sm mute">${esc(String(k['Tên'] || '').split('\n')[0].slice(0, 70))}</div></td><td class="sm">${cs.map((c) => `<a href="#cd-${esc(c.id)}">${esc(c.id)}</a>`).join(', ') || '—'}</td><td style="white-space:nowrap">${k['Hình ảnh'] ? `<a class="btn sm" href="${esc(k['Hình ảnh'])}" target="_blank" rel="noopener">🖼 Hình ảnh</a>` : ''} ${k['Thư mục Drive'] ? `<a class="btn sm gh" href="${esc(k['Thư mục Drive'])}" target="_blank" rel="noopener">Cả kho</a>` : ''}</td></tr>`; }).join('');
  const body = by === 'cd' ? `<div class="tw"><table class="stack"><thead><tr><th>Chiến dịch</th><th>Kho ảnh</th><th>Tư liệu</th><th>Cảnh còn cần</th></tr></thead><tbody>${rowsCd}</tbody></table></div>`
    : by === 'da' ? (rowsDa ? `<div class="tw"><table class="stack"><thead><tr><th>Kho chiến lược, dự án</th><th>Chiến dịch dùng</th><th></th></tr></thead><tbody>${rowsDa}</tbody></table></div>` : '<div class="empty">Strategy OS chưa có kho nào.</div>')
    : assetTable(DB.assets);
  return sec('kho', 'Kho tư liệu', `<div class="row" style="margin-bottom:14px"><div class="seg">${[['cd', 'Theo chiến dịch'], ['da', 'Theo chiến lược, dự án'], ['tl', 'Tất cả tư liệu']].map(([k, l]) => `<button data-khoby="${k}" class="${by === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <a class="lnk sm" href="https://drive.google.com/drive/folders/1stB3ykJxLh0A2q1ItuxFRVeLy1RTxx3y" target="_blank" rel="noopener">Thư mục Marketing trên Drive ↗</a></div>${body}
    <p class="hint" style="margin-top:12px">Ảnh của chiến dịch nằm trong kho của chiến lược, dự án mà chiến dịch gắn (Strategy OS · Kho tư liệu, thư mục “1. Hình ảnh”), nên không tạo thư mục trùng. Chiến dịch không gắn dự án mới tạo thư mục riêng.</p>`, `<button class="btn sm" data-newasset>+ Tư liệu</button>`)
  + sec('kho-cq', 'Cảnh cần quay, ảnh cần có', sceneTable2(DB.scenes));
}

/* ---------- Bài & live: mở để sửa đủ ---------- */
const LIVE_F2 = [{ k: 'title', l: 'Tiêu đề buổi live', w: 1 }, { k: 'cd', l: 'Chiến dịch', t: 'sel', o: optCamps }, { k: 'type', l: 'Loại', t: 'sel', o: TYPES }, { k: 'date', l: 'Ngày live', t: 'date' }, { k: 'time', l: 'Giờ bắt đầu', t: 'time' }, { k: 'idea', l: 'Ý tưởng chính', t: 'area' }, { k: 'tl', l: 'Kịch bản theo phút (mỗi dòng một mốc)', t: 'area' }, { k: 'gifts', l: 'Mã quà tặng (nhiều mã, cách nhau dấu phẩy)', w: 1 }, { k: 'cta', l: 'CTA', w: 1 }];
function openContent(id) {
  const c = DB.contents.find((x) => x.id === id); if (!c) return;
  if (!c.owner) c.owner = OWNER;
  const live = isLive(c), clip = isClip(c) && !live;
  if (live) { if (!Array.isArray(c.offers)) c.offers = c.offer ? [c.offer] : []; if (!c.push || typeof c.push !== 'object') c.push = {}; if (c.gift && !c.gifts) c.gifts = c.gift; }
  const steps = `<div class="steps">${WF.map((w, i) => `<span class="${i === c.st ? 'on' : i < c.st ? 'dn' : ''}" title="${esc(w)}">${i + 1}. ${esc(w)}</span>`).join('')}</div>`;
  const pushRows = live ? `<div class="prows">${(c.prods || []).map((pid, i) => { const p = prodInfo(pid); return `<div class="prow"><span><b>${esc(p.name)}</b><small>${esc(p.id)} · ${esc(priceTx(p.price))}</small></span><label class="sm" style="display:flex;gap:6px;align-items:center">Khung giờ đẩy<input data-push="${esc(c.id)}|${esc(pid)}" value="${esc(c.push[pid] || '')}" placeholder="20:15–20:25" style="width:120px;border:1px solid var(--line);border-radius:8px;padding:4px 6px"></label><button type="button" class="x sm" data-prodrm="ct:${esc(c.id)}|${i}" aria-label="Bỏ">×</button></div>`; }).join('') || '<p class="hint" style="margin:0 0 6px">Chưa chọn sản phẩm đẩy.</p>'}</div><select class="padd" data-prodadd="ct:${esc(c.id)}" aria-label="Thêm sản phẩm"><option value="">+ Thêm sản phẩm đẩy trong live…</option>${catAll().filter((x) => !(c.prods || []).includes(x.id)).map((x) => `<option value="${esc(x.id)}">${esc(x.name)} · ${esc(priceTx(x.price))}</option>`).join('')}</select>` : '';
  const body = live ? `${fieldsHTML(LIVE_F2, c)}<h3>Mã ưu đãi dùng trong live <span class="sm mute" style="font-weight:400">chọn nhiều</span></h3>${offPick(c.offers, 'data-ctoff')}<h3 style="margin-top:14px">Sản phẩm đẩy trong live và khung giờ</h3>${pushRows}`
    : clip ? `${fieldsHTML(CLIP_F, c)}<h3>Kịch bản</h3>${scenesBox(c)}<h3>File</h3>${fieldsHTML(CLIP_FILES, c)}<p class="hint">Duyệt kịch bản xong, vào Kế hoạch của chiến dịch bấm “Lấy từ kịch bản đã duyệt” để ra danh sách cảnh cần quay.</p>`
    : fieldsHTML(POST_F, c);
  drawer(`${ctitle(c)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(c.id)} · ${esc(c.type)} · ${esc(cname(c.cd))} · ${esc(WF[c.st])}</div>`,
    `${steps}${c.os ? `<p class="note">Trong OS: ${esc(c.os)}${c.due ? ` · hạn ${vdy(c.due)}` : ''}</p>` : ''}${body}`,
    `<button class="btn" data-savect="${esc(id)}">Lưu</button>${NEXT[c.st] !== undefined ? `<button class="btn ${isAppr(c.st) ? 'ok' : 'gh'}" data-next="${esc(id)}">${esc(NEXTL[c.st])}</button>` : ''}${isAppr(c.st) ? `<button class="btn no" data-reject="${esc(id)}">Yêu cầu sửa</button>` : ''}
    <button class="btn ai" data-aiwrt="${esc(id)}">${live ? 'AI viết kịch bản live' : clip ? 'AI viết kịch bản' : 'AI viết bài'}</button>`);
}

/* ---------- Bài mẫu: gắn tư liệu ---------- */
function openLib(id) {
  const b = DB.lib.find((x) => x.id === id); if (!b) return; const m = libCalc(b);
  const show = MET.filter(([k]) => m[k] !== undefined && m[k] !== '' && m[k] !== 0);
  drawer(`${esc(b.title)}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(b.grp || '')} · ${esc(b.kind)} · ${b.paid ? 'Chạy Ads' : 'Organic'}</div>`,
    `<div class="kv2"><span>Hook</span><span>${esc(b.hook || '—')}</span><span>CTA</span><span>${esc(b.cta || '—')}</span><span>Cấu trúc</span><span>${esc(b.struct || '—')}</span><span>Đối tượng</span><span>${esc(b.aud || '—')}</span><span>Kênh</span><span>${esc(b.ch)} · ${esc(b.cd)}</span></div>
    <h3>Nội dung</h3><div class="quote">${esc(b.body || '—').replace(/\n/g, '<br>')}</div>
    <h3>Tư liệu của bài mẫu</h3><p class="hint" style="margin:0 0 6px">Ảnh, video bài này dùng. Dán link thư mục hoặc file trong kho tư liệu để lần sau dùng lại.</p>
    <div class="row"><input id="libKho" value="${esc(b.kho || '')}" placeholder="https://drive.google.com/…" style="flex:1;border:1px solid var(--line);border-radius:8px;padding:8px 10px">${b.kho ? `<a class="btn sm gh" href="${esc(b.kho)}" target="_blank" rel="noopener">Mở</a>` : ''}<button class="btn sm" data-libkho="${esc(b.id)}">Lưu link</button></div>
    ${show.length ? `<h3>Chỉ số</h3><div class="stats">${show.map(([k, l]) => `<div><b>${k === 'rev' || k === 'cpb' ? money(m[k]) : fmt(m[k])}</b><span>${l}</span></div>`).join('')}</div>` : ''}
    <h3>Vì sao hiệu quả</h3><p>${esc(b.why || '—')}</p><h3>Bài học</h3><p>${esc(b.lesson || '—')}</p><div id="aiOut"></div>`,
    `<button class="btn" data-uselib="${b.id}">Dùng mẫu này</button><button class="btn ai" data-aian="${b.id}">AI phân tích</button><button class="btn ai" data-aiwrite="${b.id}">AI viết bài mới</button>`);
}

/* ---------- Quảng cáo ---------- */
const AD_TPL = { obj: 'Tin nhắn đặt chỗ', ch: 'Facebook', aud: 'Ba mẹ có con 3–10 tuổi, quan tâm vui chơi cuối tuần, giáo dục trải nghiệm', geo: 'Bình Dương, TP.HCM bán kính 30 km', age: '25–45', day: 200000, total: 2000000, cta: 'Nhắn tin đặt chỗ' };
const adCts = (a) => Array.isArray(a.cts) ? a.cts : String(a.ct || '').split(/[,;\s]+/).filter(Boolean);
function adText(a) {
  const cts = adCts(a).map((id) => { const c = DB.contents.find((x) => x.id === id); return `- ${id}${c ? ' · ' + (c.title || '') : ''}`; }).join('\n');
  return `ĐỀ XUẤT QUẢNG CÁO ${a.id}\nChiến dịch: ${a.cd || '—'} ${cname(a.cd)}\nBài chạy:\n${cts || '- (chưa chọn)'}\nMục tiêu: ${a.obj || ''}\nKênh: ${a.ch || ''}\nĐối tượng: ${a.aud || ''}\nKhu vực: ${a.geo || ''}\nĐộ tuổi: ${a.age || ''}\nNgân sách: ${money(a.day)}/ngày, tổng ${money(a.total)} (trần chi)\nThời gian: ${a.from ? vdy(a.from) : '—'} – ${a.to ? vdy(a.to) : '—'}\nCTA: ${a.cta || ''}\nTrang đích: ${a.lp || ''}`;
}
function adForm(a) {
  const sel = (k, opts) => `<select data-k="${k}"${k === 'cd' ? ' data-adcd' : ''}>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(a[k] ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const inp = (k, l, type = 'text', ph = '') => `<label>${l}<input data-k="${k}" type="${type}" value="${esc(a[k] ?? '')}" placeholder="${esc(ph)}"></label>`;
  a.cts = adCts(a); const cts = DB.contents.filter((c) => a.cd && c.cd === a.cd);
  return `<div class="steps">${AWF.map((w, i) => `<span class="${i === a.st ? 'on' : i < a.st ? 'dn' : ''}">${i + 1}. ${esc(w)}</span>`).join('')}</div>
  <h3>1. Chiến dịch và bài chạy</h3><div class="fld"><label class="w">Chiến dịch${sel('cd', optCamps())}</label></div>
  ${a.cd ? (cts.length ? `<div class="picks">${cts.map((c) => `<label class="pick${a.cts.includes(c.id) ? ' on' : ''}"><input type="checkbox" data-adct="${esc(c.id)}"${a.cts.includes(c.id) ? ' checked' : ''}><span><b>${esc(short(c.title || c.body || c.id, 60))}</b><small>${esc(c.id)} · ${esc(c.type)} · ${esc(WF[c.st])}</small></span></label>`).join('')}</div>` : '<p class="hint">Chiến dịch chưa có bài, clip nào.</p>') : '<p class="hint">Chọn chiến dịch để chọn bài.</p>'}
  <h3>2. Yêu cầu</h3><div class="fld">${inp('obj', 'Mục tiêu', 'text', 'Tin nhắn, booking, đơn giỏ hàng…')}<label>Kênh${sel('ch', ['Facebook', 'TikTok', 'YouTube', 'Google'].map((x) => [x, x]))}</label>${inp('aud', 'Đối tượng')}${inp('geo', 'Khu vực')}${inp('age', 'Độ tuổi')}${inp('cta', 'CTA')}${inp('day', 'Ngân sách / ngày (đ)', 'number')}${inp('total', 'Tổng ngân sách, trần chi (đ)', 'number')}${inp('from', 'Bắt đầu', 'date')}${inp('to', 'Kết thúc', 'date')}${inp('lp', 'Trang đích', 'url', 'https://vuoncuangoai.com/…')}<label>Phụ trách${sel('owner', PEOPLE.map((x) => [x, x || '— Chọn —']))}</label></div>
  <p class="hint">AI không tự tăng ngân sách, không chạy vượt trần chi. Quảng cáo chỉ chạy khi chị duyệt.</p>`;
}
function openAd(id) {
  const a = DB.ads.find((x) => x.id === id); if (!a) return;
  if (!a.st && !a.obj && !a.aud && !a._tpl) { Object.entries(AD_TPL).forEach(([k, v]) => { if (a[k] === '' || a[k] === undefined || a[k] === 0) a[k] = v; }); a._tpl = 1; }
  drawer(`${esc(a.obj || 'Đề xuất quảng cáo')}<div class="sm mute" style="font-weight:400;margin-top:4px">${esc(a.id)} · ${esc(AWF[a.st])}</div>`, adForm(a),
    `<button class="btn" data-savead2="${esc(id)}">Lưu</button><button class="btn gh" data-adtpl="${esc(id)}">Điền theo mẫu</button><button class="btn gh" data-adcopy="${esc(id)}">Chép đề xuất</button><button class="btn gh" data-addup="${esc(id)}">Nhân bản</button>${a.st < 3 ? `<button class="btn gh" data-adsend2="${esc(id)}">Gửi chị duyệt</button>` : ''}${a.st === 3 && isChi() ? `<button class="btn ok" data-adok="${esc(id)}">Duyệt ngân sách</button>` : ''}`);
}
function adsTable(arr) {
  if (!arr.length) return '<div class="empty"><b>Chưa có đề xuất quảng cáo</b>Bấm “+ Đề xuất quảng cáo”, chọn chiến dịch và bài muốn chạy.</div>';
  return `<div class="tw"><table class="stack"><thead><tr><th>Đề xuất</th><th>Kênh</th><th>Bài chạy</th><th>Ngân sách</th><th>Thời gian</th><th>Trạng thái</th></tr></thead><tbody>${arr.map((a) => `<tr class="click" data-ad="${esc(a.id)}"><td><b>${esc(a.obj || 'Chưa ghi mục tiêu')}</b><div class="sm mute">${esc(a.id)} · ${esc(a.cd || 'chưa chọn chiến dịch')}</div></td><td>${chT(a.ch)}</td><td class="sm">${adCts(a).length} bài</td><td class="sm">${money(a.day)}/ngày<br><b>${money(a.total)}</b> tổng</td><td class="sm">${a.from ? `${vd(a.from)} – ${vd(a.to)}` : '—'}</td><td><span class="tag ${a.st === 3 ? 'r' : a.st >= 4 ? 'g' : ''}">${esc(AWF[a.st])}</span></td></tr>`).join('')}</tbody></table></div>`;
}
function vQuangcao() {
  const a = DB.ads; const appr = a.filter((x) => x.st >= 4).reduce((s, x) => s + Number(x.total || 0), 0);
  const tpl = adText(Object.assign({ id: '(mẫu)', cd: '', cts: [] }, AD_TPL));
  return sec('qc', 'Đề xuất quảng cáo', `<div class="stats"><div><b>${a.length}</b><span>Đề xuất</span></div><div><b>${a.filter((x) => x.st === 3).length}</b><span>Chờ chị duyệt</span></div><div><b>${money(appr)}</b><span>Ngân sách đã duyệt</span></div></div>
    <div style="margin-top:14px">${adsTable(a)}</div>`, `<button class="btn" data-newad="">+ Đề xuất quảng cáo</button>`)
  + sec('qc-tpl', 'Mẫu đề xuất', `<p class="hint" style="margin:0 0 8px">Tạo đề xuất mới là có sẵn mẫu này, chị sửa lại. Hoặc chép mẫu dán vào nơi khác.</p><pre class="tplbox">${esc(tpl)}</pre>`, `<button class="btn sm gh" data-tplcopy>Chép mẫu</button>`);
}

/* ---------- Lịch: theo chiến dịch phải chọn chiến dịch ---------- */
function calCamp(mon) {
  const sel = `<div class="row" style="margin-bottom:10px"><label class="sm" style="display:flex;gap:8px;align-items:center">Chiến dịch<select data-calcd style="border:1px solid var(--line);border-radius:8px;padding:6px 8px;background:var(--card)"><option value="">Tất cả chiến dịch</option>${DB.camps.map((c) => `<option value="${esc(c.id)}"${UI.calCd === c.id ? ' selected' : ''}>${esc(c.id)} · ${esc(short(c.name, 50))}</option>`).join('')}</select></label></div>`;
  return sel + (UI.calCd ? weekMatrix(mon, 'ch', UI.calCd) : weekMatrix(mon, 'camp'));
}

/* ---------- Trend: chỉ báo cáo ---------- */
function vTrendTab() {
  ensureTrend(); const tr = DB.trends || []; const read = (DB.tclips || []).filter((r) => r.ana && !r.isDemo), wait = (DB.tclips || []).filter((r) => !r.ana && !r.isDemo && (r.url || r.desc || r.acc));
  return sec('tr-rep', 'Báo cáo trend tuần, tháng', tr.length ? `<div class="quote">${esc(tr[0].text || '').replace(/\n/g, '<br>')}</div><p class="hint">Tuần từ ${vd(tr[0].week)}${tr[0].at ? ' · gom lúc ' + esc(tr[0].at) : ''}${tr[0].n ? ` · ${tr[0].n} clip` : ''}</p>${tr.slice(1, 8).map((x) => `<details class="more"><summary>Tuần từ ${vd(x.week)}</summary><div class="quote">${esc(x.text || '').replace(/\n/g, '<br>')}</div></details>`).join('')}`
    : '<div class="empty"><b>Chưa có báo cáo trend</b>AI (Gemini) dò trend theo Lịch AI ở Cài đặt, ghi vào Marketing OS tab Trend tuần, hiện ở đây.</div>')
  + sec('tr-clip', 'AI đọc clip hằng ngày', read.length ? `<div class="tw"><table class="stack"><thead><tr><th>Clip</th><th>Nền tảng</th><th>AI đọc</th></tr></thead><tbody>${read.map((r) => `<tr class="click" data-tc="${esc(r.id)}"><td><b>${esc(short(r.desc || r.url || r.id, 60))}</b><div class="sm mute">${esc(r.id)}${r.date ? ' · ' + vd(r.date) : ''}</div></td><td class="sm">${esc(r.plat)}</td><td class="sm">${esc(short(r.ana, 160))}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty"><b>Chưa có clip nào được đọc</b>AI đọc clip theo khung ở Cài đặt, chạy hằng ngày.</div>', `<button class="btn sm gh" data-newtc>+ Gửi clip cho AI đọc</button>`)
  + (wait.length ? sec('tr-wait', `Clip đang chờ AI đọc · ${wait.length}`, `<div class="tw"><table class="stack"><thead><tr><th>Clip</th><th>Nền tảng</th><th>Chiến dịch</th></tr></thead><tbody>${wait.map((r) => `<tr class="click" data-tc="${esc(r.id)}"><td><b>${esc(short(r.desc || r.url || r.id, 60))}</b><div class="sm mute">${esc(r.id)}${r.acc ? ' · ' + esc(r.acc) : ''}</div></td><td class="sm">${esc(r.plat)}</td><td class="sm">${esc(r.cd || '')}</td></tr>`).join('')}</tbody></table></div>`) : '')
  + `<p class="hint">Cách AI đọc clip và giờ chạy chỉnh ở <a href="#caidat">Cài đặt</a>.</p>`;
}

/* ---------- Cài đặt: kết nối, phân quyền, lịch AI ---------- */
function vCaidat() {
  ensureTrend(); const L = window.MKLIVE || {}; const last = L.last || null;
  const okT = (b, t1, t0) => `<span class="tag ${b ? 'g' : 'y'}">${b ? t1 : t0}</span>`;
  const conn = [
    ['Marketing OS', 'Chiến dịch, nội dung, kho, ưu đãi, quảng cáo. Web lưu trước, gửi về mỗi 10 phút.', okT(true, 'Đã nối', ''), `${L.pending ? L.pending + ' thay đổi chờ gửi' : 'Đã khớp'}${last && last.when ? ' · gửi lần cuối ' + esc(last.when) : ''}`, `<a class="lnk sm" href="${MKT_OS}" target="_blank" rel="noopener">Mở ↗</a>`],
    ['Strategy OS', 'Chiến lược, dự án, định hướng chung, kho tư liệu chiến lược. Ghi qua hàng chờ Phòng Chiến lược.', okT(STRAT().length, 'Đã nối', 'Chưa đọc được'), `${STRAT().length} chiến lược, dự án · ${(L.kho || []).length} kho`, ''],
    ['Task OS', 'Việc Marketing (Bộ phận Marketing). Tạo việc ghi thẳng Bảng việc.', okT(DB.tasks.length, 'Đã nối', 'Chưa đọc được'), `${DB.tasks.filter((t) => /Marketing/.test(t.dept || '')).length} việc Marketing`, ''],
    ['Product OS', 'Sản phẩm, giá để gắn vào chiến dịch, live.', okT(L.cat, 'Đã nối', 'Chưa đọc được'), `${(L.cat || []).length} sản phẩm`, ''],
    ['Google Drive', 'Tạo thư mục ảnh riêng cho chiến dịch không gắn dự án.', okT(true, 'Đã nối', ''), 'Qua Apps Script', ''],
    ['Claude API', 'Nút AI viết, AI lên danh sách, phân tích 7:00.', okT(L.ai, 'Đã có khoá', 'Chưa có khoá'), L.ai ? 'Khoá để ở Apps Script, không để trên web' : 'Chị tạo khoá, dán vào Script properties ANTHROPIC_API_KEY', ''],
    ['Gemini, ChatGPT', 'Dò trend, tạo ảnh.', okT(false, '', 'Chưa nối'), 'Đang làm ngoài web', ''],
    ['Meta Ads, TikTok Ads', 'Chạy và đo quảng cáo.', okT(false, '', 'Chưa nối'), 'Đề xuất trên web, chạy tay sau khi chị duyệt', ''],
  ];
  const perm = [['Chị Thương (quản lý)', 'Xem, sửa mọi thứ; duyệt chiến dịch, tiêu đề, thành phẩm, ngân sách quảng cáo', 'Có'], ['Nhân viên Marketing', 'Xem chiến dịch, sửa bài, clip, cảnh quay, tư liệu; không duyệt', 'Chưa mở'], ['Phòng Sale', 'Đọc mã ưu đãi (qua báo giá)', 'Có, ở Phòng Sale'], ['Phòng Chiến lược', 'Gửi yêu cầu cho Marketing, đọc kết quả duyệt chiến dịch, sửa định hướng chung', 'Có, ở Phòng Chiến lược'], ['AI', 'Đọc, viết nháp; không tự đăng, không tự tăng ngân sách', 'Theo Lịch AI']];
  return sec('cfg-conn', 'Kết nối', `<div class="tw"><table class="stack"><thead><tr><th>Hệ thống</th><th>Dùng để</th><th>Tình trạng</th><th>Chi tiết</th><th></th></tr></thead><tbody>${conn.map(([a, b, c, d, e]) => `<tr><td><b>${a}</b></td><td class="sm">${b}</td><td>${c}</td><td class="sm">${d}</td><td>${e}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Không có ô nào báo “đã nối” khi chưa nối thật. Kênh đăng (Facebook, TikTok…) xem ở bảng dưới.</p>`)
  + sec('cfg-perm', 'Phân quyền', `<div class="tw"><table class="stack"><thead><tr><th>Ai</th><th>Được làm gì</th><th>Hiện nay</th></tr></thead><tbody>${perm.map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="sm">${b}</td><td><span class="tag ${/^Có/.test(c) ? 'g' : ''}">${c}</span></td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Phòng Marketing trên web hiện chỉ chị mở được (quyền “marketing”). Muốn mở cho nhân viên Marketing, chị báo em để thêm quyền chỉ xem, sửa, không duyệt.</p>`)
  + vAiJobs()
  + `<div class="g2">${sec('cfg-fw', 'AI đọc mỗi clip theo các ý này', `<ol class="fw">${DB.readFw.map(([a, b], i) => `<li><input data-fw="${i}|0" value="${esc(a)}" aria-label="Mục ${i + 1}"><textarea data-fw="${i}|1" rows="2" aria-label="Cách đọc mục ${i + 1}">${esc(b)}</textarea></li>`).join('')}</ol>`, `<button class="btn sm gh" data-fwadd>+ Mục</button>`)}
    ${sec('cfg-ch', 'Kênh đăng', `<div class="tw"><table class="stack"><tbody>${DB.channels.map((c) => `<tr><td><b>${esc(c.name)}</b><div class="sm mute">${esc(c.acc)}</div></td><td class="sm">${esc(c.kpi)}</td><td><span class="tag">${esc(c.conn || '—')}</span></td></tr>`).join('')}</tbody></table></div><p class="hint">Lấy từ Marketing OS tab Kênh và công cụ. Giờ đăng tự động chỉnh ở Kênh & Lịch.</p>`)}</div>`;
}

/* ---------- sự kiện mới ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('button,a,tr,label'); if (!t) return; const d = t.dataset;
  if (e.target.matches('input[type=checkbox][data-campoff],input[type=checkbox][data-ctoff],input[type=checkbox][data-adct]')) return; // xử lý ở change
  if (d.tqby) { UI.tqBy = d.tqby; return rr(); }
  if (d.pikind) { UI.piKind = d.pikind; return rr(); }
  if (d.savedh) {
    const f = {}; $$('[data-dh]').forEach((el) => { f[el.dataset.dh] = el.value; });
    t.disabled = true; t.textContent = 'Đang lưu…';
    return MKLIVE.dh(d.savedh, f).then(() => { mirrorDH(); if ($('#dr').classList.contains('on')) closeDr(); toast('Đã lưu định hướng chung. Phòng Chiến lược thấy ngay, Strategy OS nhận trong 10 phút.', 'ok'); rr(); }).catch((err) => { t.disabled = false; t.textContent = 'Lưu định hướng'; toast('Chưa lưu được: ' + err.message, 'err'); });
  }
  if (d.aifill2) {
    const c = camp(d.aifill2); const s = c.proj ? sItem(c.proj) : null; const prods = (c.prods || []).map(prodInfo); const offs = (c.offers || []).map((id) => DB.offers.find((o) => o.id === id)).filter(Boolean);
    UI._ctx = c.id; const attr = s ? 'data-dh' : 'data-ck';
    askAI(t, `${BRAND}\nChiến dịch: ${c.name} (${c.type || ''}). ${s ? `Thuộc ${s.kind} ${s.id}: ${s.name}. Mục tiêu: ${s.out || ''}. KPI: ${s.kpi || ''} ${s.target || ''}.` : ''}\nSản phẩm: ${prods.map((x) => `${x.name} (${priceTx(x.price)})`).join('; ') || 'chưa chọn'}. Mã ưu đãi: ${offs.map((o) => `${o.id} ${o.name}`).join('; ') || 'không'}.\nViết định hướng Marketing bằng tiếng Việt, ngắn gọn, không bịa số liệu hay giá mới. Trả JSON {"aud":"","out":"","msg":"","cta":"","kw":"5-8 từ khoá cách nhau dấu phẩy","kpi":"","target":"","insight":"2-3 câu"}`, true)
      .then((r) => { if (!r) return; DH_F.forEach(([k]) => { const el = $(`[${attr}="${s ? k : CAMP_DH[k] || k}"]`); if (el && r[k] && !el.value.trim()) el.value = Array.isArray(r[k]) ? r[k].join(', ') : r[k]; }); toast(`AI đã điền ô còn trống. Chị sửa rồi bấm ${s ? 'Lưu định hướng' : 'Lưu chiến dịch'}.`, 'ok'); });
    return;
  }
  if (d.piadd) { planItems(d.piadd).push({ t: '', type: 'Bài viết' }); return rr(); }
  if (d.pidel) { const [id, i] = d.pidel.split('|'); planItems(id).splice(+i, 1); return rr(); }
  if (d.aiplan) {
    const id = d.aiplan; syncPlan(id); const c = camp(id); const items = planItems(id); const s = c.proj ? sItem(c.proj) : null;
    const pend = (ty) => items.filter((x) => !x.ct && x.type === ty).length;
    const miss = planSum(id).map((x) => { const ty = /Clip|Short/.test(x.name) ? 'Clip' : /Live/.test(x.name) ? 'Livestream' : /nhóm/.test(x.name) ? 'Bài đăng nhóm' : 'Bài viết'; return [ty, Math.max(0, x.miss - pend(ty))]; }).filter(([, n]) => n > 0);
    if (!miss.length) return toast('Danh sách đã đủ so với số lượng cần. Tăng số ở bảng “Cần bao nhiêu” nếu muốn thêm.', 'ok');
    const dh = s || c; const have = [...items.map((x) => x.t), ...contOf(id).map((x) => x.title)].filter(Boolean);
    UI._ctx = id;
    askAI(t, `${BRAND}\nChiến dịch: ${c.name}. Đối tượng: ${dh.aud || ''}. Mục tiêu: ${dh.out || c.obj || ''}. Thông điệp: ${dh.msg || ''}. CTA: ${dh.cta || ''}. Từ khoá: ${dh.kw || ''}. Insight: ${dh.insight || ''}.\nSản phẩm: ${(c.prods || []).map((x) => prodInfo(x).name).join(', ') || 'chưa chọn'}. Mã ưu đãi: ${(c.offers || []).join(', ') || 'không'}. Yêu cầu nội dung: ${campPlan(id).req || ''}.\nĐã có: ${have.join(' | ') || 'chưa có'}.\nCần thêm đúng: ${miss.map(([ty, n]) => `${n} ${ty}`).join(', ')}. Không trùng tiêu đề đã có. Trả JSON mảng [{"type":"Bài viết|Clip|Livestream|Bài đăng nhóm","t":"tiêu đề"}]`, true)
      .then((r) => { if (!Array.isArray(r)) return; r.forEach((x) => { const ty = PI_TYPES.some(([k]) => k === x.type) ? x.type : 'Bài viết'; if (x.t) items.push({ t: String(x.t), type: ty }); }); rr(); toast(`AI lên ${r.length} dòng. Chị sửa, bỏ bớt rồi bấm “Đưa vào Bài, clip, live”.`, 'ok'); });
    return;
  }
  if (d.pimk) {
    const id = d.pimk; const items = planItems(id); const map = Object.fromEntries(PI_TYPES); let n = 0;
    items.forEach((x, i) => { if (x.ct || !String(x.t).trim()) return; const ty = map[x.type] || 'Bài Facebook'; const cid = 'ND-T' + String(Date.now() + i).slice(-5);
      DB.contents.unshift({ id: cid, cd: id, type: ty, ch: ty === 'Livestream' ? 'Livestream' : ty === 'Short/Reels' ? 'TikTok' : 'Facebook', title: x.t.trim(), st: 2, owner: OWNER, src: 'local', prods: [...(camp(id).prods || [])] }); x.ct = cid; n++; });
    rr(); return toast(n ? `Đã đưa ${n} dòng vào Bài, clip, live, chờ chị duyệt tiêu đề.` : 'Không có dòng mới để đưa vào.', 'ok');
  }
  if (d.mkscenes) {
    const id = d.mkscenes; let n = 0;
    contOf(id).filter((c) => (isClip(c) || isLive(c)) && c.st >= 5 && c.st !== 6).forEach((c) => {
      (c.scenes || []).filter((s) => String(s.msg || s.line || '').trim()).forEach((s) => { const name = String(s.msg || s.line).trim().slice(0, 200);
        if (DB.scenes.some((x) => x.use === c.id && x.name === name)) return;
        const due = c.date ? ymd(addD(pd(c.date), -3)) : ''; DB.scenes.push({ id: nextScId(), name, kind: 'Cảnh quay', cd: id, use: c.id, who: '', due, st: 'Cần quay' }); n++; });
    });
    rr(); return toast(n ? `Đã thêm ${n} cảnh cần quay từ kịch bản đã duyệt.` : 'Chưa có kịch bản clip, live nào đã duyệt có cảnh mới.', n ? 'ok' : '');
  }
  if (d.newscene) { const s = { id: nextScId(), name: '', kind: 'Cảnh quay', cd: d.newscene, use: '', who: '', due: '', st: 'Cần quay' }; DB.scenes.push(s); save(); return openScene(s.id); }
  if (d.scene && t.tagName === 'TR' && !e.target.closest('button')) return openScene(d.scene);
  if (d.savescene) { const s = DB.scenes.find((x) => x.id === d.savescene); readFields(s); if (!String(s.name).trim()) return toast('Cần ghi cảnh quay / ảnh cần.', 'err'); closeDr(); rr(); return toast('Đã lưu cảnh.', 'ok'); }
  if (d.libkho) { const b = DB.lib.find((x) => x.id === d.libkho); b.kho = $('#libKho').value.trim(); save(); openLib(b.id); return toast('Đã lưu link tư liệu.', 'ok'); }
  if (d.savead2 || d.adsend2) { const a = DB.ads.find((x) => x.id === (d.savead2 || d.adsend2)); readFields(a); a.ct = adCts(a).join(', '); if (d.adsend2) { if (!a.cd || !adCts(a).length || !Number(a.total)) return toast('Cần chọn chiến dịch, ít nhất 1 bài và tổng ngân sách.', 'err'); a.st = 3; } save(); render(); openAd(a.id); return toast(d.adsend2 ? 'Đã gửi chị duyệt.' : 'Đã lưu đề xuất.', 'ok'); }
  if (d.adtpl) { const a = DB.ads.find((x) => x.id === d.adtpl); readFields(a); Object.entries(AD_TPL).forEach(([k, v]) => { if (!a[k]) a[k] = v; }); save(); openAd(a.id); return toast('Đã điền ô còn trống theo mẫu.', 'ok'); }
  if (d.adcopy || d.tplcopy !== undefined) { const a = d.adcopy ? DB.ads.find((x) => x.id === d.adcopy) : Object.assign({ id: '(mẫu)', cd: '', cts: [] }, AD_TPL); if (d.adcopy) readFields(a); const txt = adText(a); navigator.clipboard.writeText(txt).then(() => toast('Đã chép. Chị dán vào nơi cần.', 'ok')).catch(() => toast('Trình duyệt chặn chép.', 'err')); return; }
  if (d.addup) { const o = DB.ads.find((x) => x.id === d.addup); readFields(o); const a = Object.assign(JSON.parse(JSON.stringify(o)), { id: 'QC-' + String(Date.now()).slice(-4), st: 0, spent: 0, m: {} }); DB.ads.unshift(a); save(); render(); openAd(a.id); return toast('Đã nhân bản. Chị sửa bài, ngân sách cho bản mới.', 'ok'); }
});
document.addEventListener('change', (e) => {
  const el = e.target; const d = el.dataset;
  if (d.campoff) { const c = camp(route().id); if (!c) return; c.offers = Array.isArray(c.offers) ? c.offers : []; c.offers = el.checked ? [...new Set([...c.offers, d.campoff])] : c.offers.filter((x) => x !== d.campoff); el.closest('.pick').classList.toggle('on', el.checked); save(); return; }
  if (d.ctoff) { const id = $('[data-savect]') && $('[data-savect]').dataset.savect; const c = DB.contents.find((x) => x.id === id); if (!c) return; c.offers = el.checked ? [...new Set([...(c.offers || []), d.ctoff])] : (c.offers || []).filter((x) => x !== d.ctoff); el.closest('.pick').classList.toggle('on', el.checked); save(); return; }
  if (d.adct) { const id = $('[data-savead2]') && $('[data-savead2]').dataset.savead2; const a = DB.ads.find((x) => x.id === id); if (!a) return; a.cts = el.checked ? [...new Set([...adCts(a), d.adct])] : adCts(a).filter((x) => x !== d.adct); a.ct = a.cts.join(', '); el.closest('.pick').classList.toggle('on', el.checked); save(); return; }
  if (d.adcd !== undefined) { const id = $('[data-savead2]') && $('[data-savead2]').dataset.savead2; const a = DB.ads.find((x) => x.id === id); if (!a) return; readFields(a); a.cts = []; a.ct = ''; save(); return openAd(a.id); }
  if (d.calcd !== undefined) { UI.calCd = el.value; return rr(); }
  if (d.pi) { const [i, k] = d.pi.split('|'); const it = planItems(route().id)[+i]; if (it) { it[k] = el.value; save(); } return; }
  if (d.push) { const [cid, pid] = d.push.split('|'); const c = DB.contents.find((x) => x.id === cid); if (c) { c.push = c.push || {}; c.push[pid] = el.value; save(); } }
});

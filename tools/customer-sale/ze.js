
// ===== Hoa hồng thật (chị dặn 19/12): chỗ CHI hoa hồng và TẠM ỨNG hoa hồng, nối Finance OS dạng thu chi =====
// Hoa hồng được hưởng lấy từ khung chốt đoàn (chốt lúc Tài chính xác nhận thu đủ). Mỗi lần chi, tạm ứng lưu trên web
// (data/hoahong.json) và lập phiếu chi PC vào Nhập nhanh của Financial OS, danh mục "Hoa hồng Sale". Sale xin tạm ứng, chị duyệt.
let HH = null, HHbusy = false, HHerr = '';
async function hhLoad() { if (HHbusy) return; HHbusy = true;
  try { HH = await liveApi('hoahong'); HHerr = ''; } catch (e) { HHerr = e.message; }
  HHbusy = false; if (S.view === 'hoahong') render(); }
const HHK = { chi: ['Đã chi', 'green'], tam: ['Tạm ứng', 'amber'], xin: ['Xin tạm ứng · chờ chị duyệt', 'red'], tuchoi: ['Chị không duyệt', ''], huy: ['Đã huỷ', ''] };
const hhKey = (s) => lfold(s).trim().split(/\s+/).pop() || '';
const hhD = (s) => s ? dd(s) + '/' + String(s).slice(0, 4) : '';
/** Gom theo từng Sale: đã chốt, sắp có, đã chi, tạm ứng còn giữ, còn phải chi. */
function hhPeople() {
  const live = HH.pays.filter((p) => p.st !== 'huy' && p.st !== 'tuchoi'), by = {};
  const P = (name) => { const k = hhKey(name); return by[k] = by[k] || { name, k, earned: [], pays: [], xin: [] }; };
  HH.earned.forEach((e) => P(e.owner || 'Chưa giao').earned.push(e));
  live.forEach((p) => (p.st === 'xin' ? P(p.who).xin : P(p.who).pays).push(p));
  if (HH.boss) S.cfg.salesTeam.forEach((m) => P(m.name));
  else P(HH.me);
  return Object.values(by).map((x) => {
    const paidKeys = new Set(x.pays.filter((p) => p.kind === 'chi').flatMap((p) => p.keys || []));
    const sum = (a) => a.reduce((s, v) => s + (+v || 0), 0);
    const chot = sum(x.earned.filter((e) => e.st === 'chot').map((e) => e.amt)), sap = sum(x.earned.filter((e) => e.st === 'sap').map((e) => e.amt));
    const chi = sum(x.pays.filter((p) => p.kind === 'chi').map((p) => p.amt)), ded = sum(x.pays.filter((p) => p.kind === 'chi').map((p) => p.ded));
    const tam = sum(x.pays.filter((p) => p.kind === 'tam').map((p) => p.amt)), tamOut = Math.max(0, tam - ded);
    const unpaid = x.earned.filter((e) => e.st === 'chot' && !paidKeys.has(e.k));
    return Object.assign(x, { paidKeys, chot, sap, chi, tam, tamOut, con: chot - chi - tam, unpaid });
  }).filter((x) => x.name !== 'Chưa giao' || x.earned.length).sort((a, b) => (b.con - a.con) || a.name.localeCompare(b.name));
}

V.hoahong = () => {
  if (!HH) { if (!HHerr) hhLoad(); return HHerr ? `<div class="flag r">Chưa lấy được hoa hồng: ${esc(HHerr)} <button class="btn sm" data-hhre="1">Thử lại</button></div>` : '<p class="muted">Đang lấy hoa hồng từ khung chốt đoàn…</p>'; }
  const boss = HH.boss, ppl = hhPeople(), tot = (k) => ppl.reduce((s, p) => s + p[k], 0);
  const xin = HH.pays.filter((p) => p.st === 'xin');
  const erow = (p) => (e) => `<tr><td>${hhD(e.date)}</td><td><b>${esc(e.name)}</b>${e.round > 1 ? ` <span class="sm muted">lượt ${e.round}</span>` : ''}</td><td>${vnd(e.rev)}${e.st === 'sap' ? '<div class="sm muted">theo báo giá</div>' : ''}</td><td>${esc(e.rate)}%</td><td><b>${vnd(e.amt)}</b></td>
    <td>${e.st === 'sap' ? '<span class="chip blue">Đã cọc, chờ đoàn đi</span>' : p.paidKeys.has(e.k) ? '<span class="chip green">Đã chi</span>' : '<span class="chip red">Chưa chi</span>'}</td></tr>`;
  const prow = (p) => { const [l, tone] = HHK[p.st] || [p.st, ''];
    return `<tr><td>${hhD(p.date)}</td><td><span class="chip ${tone}">${esc(l)}</span></td><td><b>${vnd(p.amt)}</b>${p.ded ? `<div class="sm muted">+ trừ tạm ứng ${vnd(p.ded)}</div>` : ''}</td>
      <td>${p.names && p.names.length ? esc(p.names.join(', ')) : ''}${p.note ? `<div class="sm muted">${esc(p.note)}</div>` : ''}${p.why ? `<div class="sm" style="color:var(--red)">${esc(p.why)}</div>` : ''}</td>
      <td>${p.pc ? `<b>${esc(p.pc)}</b>` : p.st === 'xin' || p.st === 'tuchoi' ? '' : '<span class="sm muted">chưa lập phiếu</span>'}${p.acc ? `<div class="sm muted">${esc(p.acc)}</div>` : ''}</td>
      <td>${boss && ['chi', 'tam'].includes(p.st) ? `<button class="btn sm ghost" data-hhhuy="${esc(p.id)}">Huỷ</button>` : ''}</td></tr>`; };
  const card = (p) => { const info = S.cfg.salesTeam.find((m) => hhKey(m.name) === p.k) || { area: '' };
    const hist = HH.pays.filter((x) => hhKey(x.who) === p.k).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return `<div class="hhcard hhp"><div class="hh-top"><div class="hh-av">${esc(p.name.split(' ').map((w) => w[0]).join('').slice(0, 2))}</div><div class="hh-n"><b>${esc(p.name)}</b><span>${esc(info.area || '')}</span></div>
      <div class="hh-earn"><span>Còn phải chi</span><b style="${p.con < 0 ? 'color:var(--amber,#b45309)' : ''}">${vnd(Math.max(0, p.con))}</b>${p.con < 0 ? `<em>đang ứng trước ${vnd(-p.con)}</em>` : ''}</div></div>
      <div class="hh4"><div class="g"><span>Đã chốt (đoàn thu đủ)</span><b>${vnd(p.chot)}</b></div><div><span>Đã chi</span><b>${vnd(p.chi)}</b></div><div class="r"><span>Tạm ứng chưa trừ</span><b>${vnd(p.tamOut)}</b></div><div class="m"><span>Sắp có (đã cọc)</span><b>${vnd(p.sap)}</b></div></div>
      <div class="row hhact">${boss ? `<button class="btn sm sun" data-hhchi="${esc(p.k)}">💸 Chi hoa hồng</button><button class="btn sm" data-hhtam="${esc(p.k)}">👛 Tạm ứng</button>` : `<button class="btn sm sun" data-hhxin="1">🙋 Xin tạm ứng</button>`}${p.xin.length ? `<span class="chip red">${p.xin.length} khoản xin tạm ứng chờ chị duyệt</span>` : ''}</div>
      ${p.earned.length ? `<details class="hhd" ${boss ? '' : 'open'}><summary>Hoa hồng từng đoàn · ${p.earned.length}</summary><div class="scroll"><table class="stack hhtab"><thead><tr><th>Ngày đi</th><th>Đoàn</th><th>Doanh thu</th><th>%</th><th>Hoa hồng</th><th>Tình trạng</th></tr></thead><tbody>${p.earned.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map(erow(p)).join('')}</tbody></table></div></details>` : '<p class="sm muted" style="margin:8px 0 0">Chưa có đoàn nào cọc.</p>'}
      ${hist.length ? `<details class="hhd"><summary>Lịch sử chi, tạm ứng · ${hist.length}</summary><div class="scroll"><table class="stack hhtab"><thead><tr><th>Ngày</th><th>Loại</th><th>Số tiền</th><th>Đoàn, ghi chú</th><th>Phiếu chi</th><th></th></tr></thead><tbody>${hist.map(prow).join('')}</tbody></table></div></details>` : ''}</div>`; };
  const xinBox = boss && xin.length ? `<div class="card hhxin"><h2>🙋 Sale xin tạm ứng · ${xin.length}</h2><ul class="list">${xin.map((p) => `<li><div class="body"><div class="t"><b>${esc(p.who)}</b> xin <b>${vnd(p.amt)}</b></div><div class="s">${hhD(p.date)}${p.note ? ' · ' + esc(p.note) : ''}</div></div><div class="row" style="gap:6px"><button class="btn sm sun" data-hhyes="${esc(p.id)}">✓ Duyệt, chi</button><button class="btn sm ghost" data-hhno="${esc(p.id)}">Không duyệt</button></div></li>`).join('')}</ul></div>` : '';
  return `${HH.fin ? '' : '<div class="flag a">Chưa nối Apps Script Thu chi: chi, tạm ứng vẫn lưu trên web nhưng chưa lập phiếu chi vào Financial OS. Tài chính lập tay ở Phòng Tài chính.</div>'}
    ${boss ? `<div class="hh-sum card sec"><div class="r"><span>Còn phải chi</span><b>${vnd(ppl.reduce((s, p) => s + Math.max(0, p.con), 0))}</b><em>hoa hồng đã chốt trừ đã chi, tạm ứng</em></div><div class="g"><span>Đã chốt</span><b>${vnd(tot('chot'))}</b><em>đoàn đã thu đủ</em></div><div><span>Đã chi + tạm ứng</span><b>${vnd(tot('chi') + tot('tam'))}</b><em>tạm ứng chưa trừ ${vnd(tot('tamOut'))}</em></div><div><span>Sắp có</span><b>${vnd(tot('sap'))}</b><em>đoàn đã cọc, chưa đi</em></div></div>` : ''}
    ${xinBox}
    <ol class="hhflow"><li><b>Đoàn thu đủ</b><span>hoa hồng tự chốt theo % nguồn khách</span></li><li><b>Chị bấm Chi hoặc Tạm ứng</b><span>Sale xin tạm ứng thì chị duyệt</span></li><li><b>Máy lập phiếu chi</b><span>ghi Nhập nhanh · Financial OS, danh mục Hoa hồng Sale</span></li><li><b>Tạm ứng tự trừ</b><span>vào lần chi hoa hồng sau</span></li></ol>
    <div class="hhcards hh1">${ppl.map(card).join('') || '<p class="muted">Chưa có hoa hồng nào.</p>'}</div>
    <p class="sm muted">% hoa hồng theo nguồn khách: Sale tự tìm 4% · khách cũ quay lại 3% · từ data của vườn 2%, tính trên doanh thu thực tế lúc Tài chính xác nhận thu đủ. Chị chỉnh % riêng từng đoàn ở bước Sale chăm sóc trong khung chốt đoàn.</p>`;
};

const hhFind = (k) => hhPeople().find((p) => p.k === k);
const hhAccSel = () => `<label>Hình thức<select id="hh-acc"><option>Chuyển khoản</option><option>Tiền mặt</option></select></label>`;
function hhChiModal(k) { const p = hhFind(k); if (!p) return;
  const list = p.unpaid.map((e) => `<label class="hhpick"><input type="checkbox" data-hhpick="${esc(e.k)}" data-amt="${e.amt}" checked> <span><b>${esc(e.name)}</b> · ${hhD(e.date)}</span><b>${vnd(e.amt)}</b></label>`).join('');
  const s0 = p.unpaid.reduce((s, e) => s + e.amt, 0), d0 = Math.min(p.tamOut, s0);
  modal('Chi hoa hồng cho ' + p.name, `<div class="hhm">${list ? `<div class="qlab">Đoàn chưa chi hoa hồng</div>${list}` : '<p class="sm muted">Không còn đoàn nào chưa chi. Vẫn chi được một khoản tự ghi số.</p>'}
    <div class="yfg" style="margin-top:10px"><label>Cộng hoa hồng các đoàn<input id="hh-sum" readonly value="${vnd(s0)}"></label><label>Trừ tạm ứng (đang giữ ${vnd(p.tamOut)})<input type="number" min="0" step="1000" id="hh-ded" value="${d0}"></label>
    <label>Số tiền chi lần này<input type="number" min="0" step="1000" id="hh-amt" value="${s0 - d0}"></label><label>Ngày chi<input type="date" id="hh-date" value="${iso(new Date())}"></label>
    ${hhAccSel()}<label>Ghi chú<input id="hh-note" maxlength="200"></label></div>
    <p class="sm muted">Bấm Chi: máy lập phiếu chi PC, ghi 1 dòng Chi vào Nhập nhanh (Financial OS), danh mục Hoa hồng Sale, người nhận ${esc(p.name)}.</p></div>`,
    `<button class="btn ghost" data-close="1">Huỷ</button><button class="btn sun" data-hhgo="chi" data-k="${esc(k)}">💸 Chi, lập phiếu</button>`); }
function hhTamModal(k, xin) { const p = xin ? null : hhFind(k);
  modal(xin ? 'Xin tạm ứng hoa hồng' : 'Tạm ứng hoa hồng cho ' + p.name, `<div class="yfg"><label>Số tiền<input type="number" min="0" step="1000" id="hh-amt" autofocus></label>
    ${xin ? '' : `<label>Ngày<input type="date" id="hh-date" value="${iso(new Date())}"></label>${hhAccSel()}`}<label class="${xin ? '' : 'yfull'}">${xin ? 'Lý do' : 'Ghi chú'}<input id="hh-note" maxlength="200"></label></div>
    <p class="sm muted">${xin ? 'Chị duyệt thì máy lập phiếu chi. Tạm ứng tự trừ vào lần chi hoa hồng sau.' : `Máy lập phiếu chi PC, ghi Nhập nhanh (Financial OS). Lần chi hoa hồng sau tự gợi ý trừ khoản này. Hiện ${esc(p.name)} còn phải chi ${vnd(Math.max(0, p.con))}, sắp có ${vnd(p.sap)}.`}</p>`,
    `<button class="btn ghost" data-close="1">Huỷ</button><button class="btn sun" data-hhgo="${xin ? 'xin' : 'tam'}" data-k="${esc(k || '')}">${xin ? 'Gửi chị duyệt' : '👛 Tạm ứng, lập phiếu'}</button>`); }
async function hhSend(body, msg) {
  try { HH = await liveApi('hhSave', body); closeLayer(); render(); const pc = HH.result && HH.result.pc; toast(msg + (pc ? ' · phiếu ' + pc : '')); }
  catch (e) { toast(e.message); } }
document.addEventListener('input', (e) => { if (!e.target.closest('.hhm')) return;
  if (e.target.matches('[data-hhpick],#hh-ded')) { const s = $$('[data-hhpick]').filter((x) => x.checked).reduce((a, x) => a + +x.dataset.amt, 0);
    const d = $('#hh-ded'); if (e.target.matches('[data-hhpick]')) d.value = Math.min(+d.value || 0, s); $('#hh-sum').value = vnd(s); $('#hh-amt').value = Math.max(0, s - (+d.value || 0)); } }, true);
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-hhre],[data-hhchi],[data-hhtam],[data-hhxin],[data-hhgo],[data-hhyes],[data-hhno],[data-hhhuy]'); if (!t) return;
  e.stopImmediatePropagation(); e.preventDefault(); const d = t.dataset;
  if (d.hhre) { HHerr = ''; hhLoad(); return; }
  if (d.hhchi) return hhChiModal(d.hhchi);
  if (d.hhtam) return hhTamModal(d.hhtam, false);
  if (d.hhxin) return hhTamModal('', true);
  if (d.hhyes) { const p = HH.pays.find((x) => x.id === d.hhyes); if (!p) return;
    return modal('Duyệt tạm ứng cho ' + p.who, `<div class="yfg"><label>Số tiền chi<input type="number" min="0" step="1000" id="hh-amt" value="${p.amt}"></label>${hhAccSel()}</div><p class="sm muted">${esc(p.note || '')}</p>`,
      `<button class="btn ghost" data-close="1">Huỷ</button><button class="btn sun" data-hhgo="duyet" data-k="${esc(p.id)}">✓ Duyệt, lập phiếu chi</button>`); }
  if (d.hhno || d.hhhuy) { const id = d.hhno || d.hhhuy;
    return modal(d.hhno ? 'Không duyệt tạm ứng' : 'Huỷ khoản chi hoa hồng', `<label>Lý do<input id="hh-note" maxlength="200" autofocus></label>${d.hhhuy ? '<p class="sm muted">Đã lập phiếu chi thì máy tạo 1 việc cho Tài chính bỏ dòng đó trong sổ.</p>' : ''}`,
      `<button class="btn ghost" data-close="1">Thôi</button><button class="btn" data-hhgo="${d.hhno ? 'tuchoi' : 'huy'}" data-k="${esc(id)}">Xác nhận</button>`); }
  if (d.hhgo) { const op = d.hhgo, v = (id) => ($('#' + id) || {}).value || '';
    if (op === 'chi') { const p = hhFind(d.k); return hhSend({ op, who: p.name, amt: v('hh-amt'), ded: v('hh-ded'), date: v('hh-date'), acc: v('hh-acc'), note: v('hh-note'), keys: $$('[data-hhpick]').filter((x) => x.checked).map((x) => x.dataset.hhpick) }, 'Đã chi hoa hồng ' + p.name); }
    if (op === 'tam') { const p = hhFind(d.k); return hhSend({ op, who: p.name, amt: v('hh-amt'), date: v('hh-date'), acc: v('hh-acc'), note: v('hh-note') }, 'Đã tạm ứng cho ' + p.name); }
    if (op === 'xin') return hhSend({ op, amt: v('hh-amt'), note: v('hh-note') }, 'Đã gửi chị duyệt tạm ứng');
    if (op === 'duyet') return hhSend({ op, id: d.k, amt: v('hh-amt'), acc: v('hh-acc') }, 'Đã duyệt tạm ứng');
    return hhSend({ op, id: d.k, note: v('hh-note') }, op === 'huy' ? 'Đã huỷ khoản chi' : 'Đã báo không duyệt'); }
}, true);
// Vào trang Hoa hồng là lấy số mới
document.addEventListener('click', (e) => { if (e.target.closest('a[href="#hoahong"]')) { HH = null; HHerr = ''; } }, true);

// ===== Báo giá trên điện thoại, iPad (chị dặn 19/12): kéo từ trên xuống, bảng tổng hợp nằm dưới cùng =====
// Điện thoại, iPad (màn cảm ứng) và khổ dưới 900px bỏ cột phải dính trên màn hình; tổng hợp xuống cuối. Thanh nhỏ dính đáy hiện tổng khách trả, bấm là cuộn xuống tổng hợp.
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); if (!S.q || !h.includes('<div class="qsum">')) return h;
  const m = h.match(/<tr class="tot"><td>[^<]*<\/td><td>([^<]*)<\/td>/);
  h = h.replace('<div class="qsum">', '<div class="qsum" id="qsum">');
  return h + `<div class="qmini"><span>Tổng khách trả <b>${m ? m[1] : ''}</b></span><button class="btn sm sun" data-qmini="1">Xem tổng hợp ↓</button></div>`; }; }
document.addEventListener('click', (e) => { if (!e.target.closest('[data-qmini]')) return; e.preventDefault(); e.stopImmediatePropagation(); const q = $('#qsum'); if (q) q.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, true);

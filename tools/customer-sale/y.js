
// ===== Đợt chị nhắn tối 17/12: đầu mối + SĐT, form sửa rộng, khối lớp, suất thầy cô, hoạt động chương trình,
// tủ hồ sơ có file thật (ảnh, bản in PDF, phiếu cọc), phiếu cọc tự nhập tiền, lịch khách có ô quét đơn, yêu cầu riêng hiện rõ.
const yLive = () => typeof LIVE !== 'undefined' && !!LIVE.csrf;
const yQuoteOf = (q) => (q && q.snap) ? Object.assign({ offers: [], svc: {}, acts: [], items: [], kids: 0, teachers: 0, parents: 0 }, q.snap) : null;

// ---- 1. Đầu mối (Người liên hệ) đọc từ Sales Pipeline cột "Người liên hệ"; khách cũ ghi "Đại diện: …" trong Ghi chú ----
{ const _ld = liveData; liveData = function (d) { const r = _ld(d); const by = {};
  (d.pipeline || []).forEach((p) => { if (p['Opportunity ID']) by[p['Opportunity ID']] = p; });
  r.customers.forEach((c) => { const p = by[c.id]; if (!p || c.contact) return;
    c.contact = String(p['Người liên hệ'] || '').trim() || (String(p['Ghi chú'] || '').match(/Đại diện:\s*([^·\n]+)/) || [])[1]?.trim() || ''; });
  return r; }; }

// ---- 2. Form Sửa thông tin: rộng 2 cột, thẳng hàng; lưu thì ghi Sales Pipeline (tên, khu vực, nhu cầu, đầu mối, SĐT) ----
{ const _e = editCust; editCust = function (cid) { _e(cid); const box = document.querySelector('.mbox'); if (!box) return; box.classList.add('ywide');
  const fg = box.querySelector('.fg'); if (fg) fg.classList.add('yfg');
  const req = box.querySelector('#ec-req'); if (req && req.tagName === 'INPUT') { const ta = document.createElement('textarea'); ta.id = 'ec-req'; ta.rows = 2; ta.value = req.value; req.replaceWith(ta); ta.parentElement.classList.add('yfull'); }
  const c = cust(cid); const p = box.querySelector('p.sm.muted');
  if (p && c) p.textContent = c.src === 'pipe' ? 'Lưu là ghi luôn về Sales Pipeline (tên, tỉnh, nhu cầu, đầu mối, SĐT). Báo giá, hợp đồng tạo sau lấy thông tin mới.' : 'Khách này chưa có trong Sales Pipeline nên chỉ lưu trên web.'; }; }
{ const _d = doEditCust; doEditCust = function (cid) { const c = cust(cid); const before = c ? { name: c.name, addr: c.addr, need: c.need, contact: c.contact, phone: c.phone } : null; _d(cid);
  if (!c || !before || !yLive() || c.src !== 'pipe') return;
  const map = { name: 'Khách hàng', addr: 'Tỉnh / thành', need: 'Nhu cầu / chương trình', contact: 'Người liên hệ', phone: 'SĐT liên hệ' }, fields = {};
  Object.entries(map).forEach(([k, col]) => { if ((c[k] || '') !== (before[k] || '')) fields[col] = c[k] || ''; });
  if (Object.keys(fields).length) livePush('Đã ghi thông tin khách về Sales Pipeline', () => liveApi('saleEdit', { id: c.id, fields })); }; }

// ---- 3. Báo giá: khối lớp chọn nhanh (vẫn gõ được), suất thầy cô thành món "… thầy cô" ----
const Y_AGES = ['Nhà trẻ 2–3 tuổi', 'Mầm 3–4 tuổi', 'Chồi 4–5 tuổi', 'Lá 5–6 tuổi', 'Mầm non nhiều khối', 'Lớp 1–2', 'Lớp 3–5', 'Tiểu học nhiều khối', 'THCS'];
const yMealSfx = (q) => ((q.tpl || 'Trường') === 'Trường' ? 'thầy cô' : 'HDV');
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); if (!S.q) return h; const q = S.q, sfx = yMealSfx(q);
  // Độ tuổi: ô chọn sổ xuống (datalist không hiện gợi ý trên Safari/iPad); chọn "Khác" thì gõ tay
  if ((q.tpl || 'Trường') === 'Trường' && !S.yAgeFree) h = h.replace(/<input([^>]*?)id="q-age"([^>]*)>/, (m, a, b) => { const v = q.age || '', L = /\bdisabled\b/.test(a + b) ? 'disabled' : '';
    const opts = ['<option value="">— Chọn độ tuổi, khối lớp —</option>', ...Y_AGES.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`), v && !Y_AGES.includes(v) ? `<option selected>${esc(v)}</option>` : '', '<option value="__khac">Khác (gõ tay)…</option>'].join('');
    return `<select id="q-age" data-q="age" ${L}>${opts}</select>`; });
  else h = h.replace(/<input([^>]*?)id="q-age"([^>]*)>/, (m, a, b) => `<input${a}id="q-age"${b} list="y-ages"><datalist id="y-ages">${Y_AGES.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`);
  h = h.replace(/<tr><td>Suất (?:thầy cô|HDV, trưởng đoàn)<select id="q-adultMeal"([^>]*)>([^]*?)<\/select><\/td>/, (m, at, opts) =>
    `<tr><td><select id="q-adultMeal"${at.replace(/style="[^"]*"/, '')} class="yam" aria-label="Món suất ${sfx}">${opts.replace(/(<option[^>]*>)([^<]*)<\/option>/g, `$1$2 ${sfx}</option>`)}</select><div class="sm muted">Suất ăn ${sfx === 'HDV' ? 'HDV, trưởng đoàn' : 'thầy cô'} · VCN-DV-018</div></td>`);
  if (q.adultMeal) h = h.replace('<tr><td>Suất ăn thầy cô', `<tr><td>${esc(q.adultMeal)} ${sfx}`);
  return h; }; }

// ---- 4. Hoạt động của chương trình có sẵn: hiện trong báo giá, Sale chỉnh theo từng báo giá, chị lưu làm mặc định ----
// Lấy từ Product OS · Gói & Combo (cấu phần từng gói, 23_DB_Package_Components). Gói chưa ghi cấu phần thì để trống, chị bổ sung.
const Y_PACTS0 = {
  // Product OS · Gói & Combo, khối "CẤU PHẦN GIÁ THEO GÓI / COMBO" (đọc lại 18/12 18:20). Nông Dân Nhí là NGUYÊN NGÀY 8:00–15:00.
  'VCN-CT-NDN-01': ['08:00 · Đón đoàn, đồ bà ba, khởi động', '08:30 · Chăm và thu hoạch rau', '08:30 · Cho gà vịt ăn', '09:30 · Bắt cá nông', '10:15 · Trò chơi đồng quê', '11:00 · Suất trưa và nước', '11:00 · Nghỉ trưa', '13:30 · Hội vui: kẹo bông gòn', '14:10 · Workshop chậu rau mang về', '14:50 · Tổng kết, bàn giao sản phẩm'],
  'VCN-CT-NQN-01': ['Đón bé, thay đồ bà ba, khởi động', 'Nhận biết hạt lúa, thử sàng, giã', 'Hội làng mùa gặt', 'Một nhánh vườn', 'Chuẩn bị mâm cơm', 'Ăn trưa, nước cho bé', 'Nghỉ trưa', 'Làm bánh ít', 'Tranh dán hạt gạo hoặc tô tranh', 'Trao chứng nhận'],
  'VCN-CT-NNA-01': ['Đón bé, thay đồ bà ba, khởi động', 'Bí mật của đất', 'Khám phá tre', 'Trò chơi dân gian', 'Ăn trưa, nước cho bé', 'Nghỉ trưa', 'Bé tự tay làm gốm', 'Triển lãm và bàn giao tác phẩm', 'Lễ tốt nghiệp, chứng nhận'],
  'VCN-CT-NNA-02': ['Đón đoàn, phổ biến lịch trình', 'Lò lu Tương Bình Hiệp: tham quan và trải nghiệm', 'Ăn trưa và nước tại Vườn', 'Nghỉ trưa', 'Bé tự tay làm gốm tại Vườn', 'Trưng bày, chứng nhận và bàn giao'],
  'VCN-CT-NNA-03': ['Đón đoàn, phổ biến lịch trình', 'Làng sơn mài Tương Bình Hiệp: trải nghiệm', 'Ăn trưa và nước tại Vườn', 'Nghỉ trưa', 'Workshop bảng họa tiết sơn mài tại Vườn', 'Trưng bày, chứng nhận và bàn giao'],
  'VCN-CT-TRE-01': ['Đón đoàn, thám tử tre, vòng đời măng, bức tranh trên tre', 'Vũ điệu tre tại Làng tre', 'Bữa trưa tại Vườn', 'Nghỉ trưa', 'Bếp tre: làm cơm lam', 'Dựng ngôi nhà tre', 'Dẫn nước về vườn', 'Tổng kết và chứng nhận'],
};
// Danh sách cũ (trước 18/12 18:20) còn lưu trên web thì bỏ qua, dùng danh sách mới đọc từ Product OS
const Y_PACTS_OLD = { 'VCN-CT-NDN-01': 'Đón bé, thay đồ bà ba, khởi động|Chăm cây, quan sát vườn|Ghép thẻ rau củ quả vào giỏ|Ăn trưa, nghỉ trưa|Chơi tự do, chuẩn bị về trường',
  'VCN-CT-NNA-01': 'Đón bé, thay đồ bà ba, khởi động|Bí mật của đất|Khám phá tre|Trò chơi dân gian|Ăn trưa, nước cho bé|Làm gốm|Triển lãm và bàn giao|Nghỉ trưa' };
const yProg = (code) => [...(S.cfg.programs || []), ...(S.cfg.groupPrograms || [])].find((p) => p.code === code);
const yDefActs = (code) => { const m = (S.cfg.progActs || {})[code]; return clone(m && m.length && m.join('|') !== Y_PACTS_OLD[code] ? m : (Y_PACTS0[code] || [])); };
const yActs = (q) => { if (q.mode !== 'preset') return q.acts || []; if (!q.pacts || q.pactsFor !== q.prog || q.pacts.join('|') === Y_PACTS_OLD[q.prog]) { q.pacts = yDefActs(q.prog); q.pactsFor = q.prog; } return q.pacts; };
{ const _bg = V.baogia; V.baogia = () => { let h = _bg(); if (!S.q || S.q.mode !== 'preset') return h; const q = S.q, L = q.locked ? 'disabled' : '', p = yProg(q.prog);
  if (!p) return h; const acts = yActs(q), same = JSON.stringify(acts) === JSON.stringify(yDefActs(q.prog));
  const opts = [...new Set([...(S.cfg.acts || []).map((a) => a.name), ...Object.values(Object.assign({}, Y_PACTS0, S.cfg.progActs || {})).flat()])].filter((n) => !acts.includes(n));
  const blk = `<details class="blk sec" open id="y-pacts"><summary>B2 · Hoạt động trong chương trình ${esc(p.name)}</summary><div class="in">
    <ol class="ypa">${acts.map((a, i) => `<li><span>${esc(a)}</span><span class="ypab"><button type="button" class="btn sm ghost" data-ypmv="${i}:-1" ${L || (i ? '' : 'disabled')} aria-label="Lên">↑</button><button type="button" class="btn sm ghost" data-ypmv="${i}:1" ${L || (i < acts.length - 1 ? '' : 'disabled')} aria-label="Xuống">↓</button><button type="button" class="btn sm ghost" data-yprm="${i}" ${L} aria-label="Bỏ hoạt động">✕</button></span></li>`).join('') || '<li class="muted">Product OS chưa ghi hoạt động cho chương trình này. Thêm ở ô dưới.</li>'}</ol>
    <div class="qadd" style="grid-template-columns:1fr auto"><input id="y-padd" list="y-paddl" placeholder="＋ Chọn hoặc gõ hoạt động thêm…" ${L}><datalist id="y-paddl">${opts.map((n) => `<option value="${esc(n)}">`).join('')}</datalist><button type="button" class="btn sun sm" data-ypadd="1" ${L}>Thêm</button></div>
    <div class="row" style="margin-top:8px;gap:6px">${same ? '' : `<button type="button" class="btn sm ghost" data-ypreset="1" ${L}>↺ Về hoạt động gốc</button>`}<button type="button" class="btn sm ghost" data-ypchg="1" ${L}>⇄ Đổi chương trình</button><button type="button" class="btn sm ghost" data-ypcustom="1" ${L}>✎ Chuyển sang thiết kế riêng (tính lại giá vốn)</button>${isBoss() && !same ? `<button type="button" class="btn sm sun" data-ypdef="1">Lưu làm hoạt động mặc định của ${esc(p.name)}</button>` : ''}</div>
    <p class="sm muted" style="margin:6px 0 0">Danh sách này in trong báo giá gửi khách. Thêm, bớt hoạt động ở đây không đổi giá gói; muốn tính lại giá theo hoạt động thì bấm "Chuyển sang thiết kế riêng".${same ? '' : ' <b>Đã chỉnh so với gói gốc.</b>'}</p></div></details>`;
  return h.replace(/(<details class="blk sec" open><summary>B · Chương trình<\/summary>[^]*?<\/details>)/, `$1${blk}`); }; }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ypmv],[data-yprm],[data-ypadd],[data-ypreset],[data-ypchg],[data-ypcustom],[data-ypdef]'); if (!b || !S.q) return; e.stopPropagation(); e.preventDefault();
  const q = S.q, d = b.dataset; if (q.locked && d.ypdef === undefined) return; const acts = yActs(q);
  if (d.ypmv) { const [i, s] = d.ypmv.split(':').map(Number), j = i + s; if (j < 0 || j >= acts.length) return; [acts[i], acts[j]] = [acts[j], acts[i]]; }
  else if (d.yprm !== undefined) acts.splice(+d.yprm, 1);
  else if (d.ypadd) { const v = ($('#y-padd')?.value || '').trim(); if (!v) return toast('Chọn hoặc gõ tên hoạt động trước'); if (!acts.includes(v)) acts.push(v); }
  else if (d.ypreset) { q.pacts = yDefActs(q.prog); }
  else if (d.ypchg) { document.querySelector('.pcards')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return toast('Bấm vào thẻ chương trình khác để đổi'); }
  else if (d.ypcustom) { const known = acts.filter((a) => (S.cfg.acts || []).some((x) => x.name === a)); q.mode = 'custom'; q.acts = known; q.checked = null;
    toast(known.length < acts.length ? `Đã chuyển ${known.length}/${acts.length} hoạt động có giá vốn trong Product OS; còn lại chọn thêm ở thiết kế riêng` : 'Đã chuyển sang thiết kế riêng, giá tính lại theo hoạt động'); }
  else if (d.ypdef) { if (!isBoss()) return; const map = Object.assign(clone(Y_PACTS0), clone(S.cfg.progActs || {})); map[q.prog] = clone(acts); S.cfg.progActs = map; save();
    if (yLive()) livePush('Đã lưu hoạt động mặc định, mọi Sale cùng thấy', () => liveApi('progActs', { map })); else toast('Đã lưu hoạt động mặc định'); }
  q.checked = null; render(); }, true);
{ const _b = boot; boot = async (x) => { await _b(x); if (!yLive()) return;
  try { const j = await liveApi('progActs'); if (j.map) { S.cfg.progActs = j.map; render(); } } catch (err) { /* dùng danh sách gốc */ }
  try { const j = await liveApi('docs'); yMergeDocs(j.rows || []); render(); } catch (err) { /* tủ hồ sơ chỉ có link trên máy */ } }; }

// ---- 5. Bản báo giá gửi khách (xem trước, ảnh, bản in PDF): đủ đầu mối, SĐT, khối lớp, hoạt động, món, cọc ----
function yQuoteBody(q) { const c = cust(q.cid) || {}, k = calc(q), TR = (q.tpl || 'Trường') === 'Trường', U = TR ? 'bé' : 'khách', sfx = yMealSfx(q);
  const p = q.mode === 'preset' ? yProg(q.prog) : null, acts = yActs(q), n = +q.kids || 0;
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || {}; const aQty = typeof qAdultQty === 'function' ? qAdultQty(q) : (+q.teachers || 0), paid = Math.max(0, aQty - (k.free || 0));
  const r = (a, b, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${a}</td><td style="text-align:right;white-space:nowrap">${b}</td></tr>`;
  const ppl = TR ? `${n} bé${+q.parents ? ', ' + q.parents + ' phụ huynh' : ''}${aQty ? ', ' + aQty + ' thầy cô' : ''}` : `${n} người lớn${+q.parents ? ', ' + q.parents + ' trẻ em' : ''}${aQty ? ', ' + aQty + ' HDV, trưởng đoàn' : ''}`;
  let rows = r(`<b>${esc(k.name || p?.name || 'Chương trình')}</b><br><span class="sm">${n} ${U} × ${vnd(k.unit || 0)}</span>`, vnd(k.base || 0));
  if (k.offerOff) rows += r('Ưu đãi' + (q.offers?.length ? ' (' + esc(q.offers.join(', ')) + ')' : ''), '−' + vnd(k.offerOff));
  if (k.extraOff) rows += r('Giảm thêm', '−' + vnd(k.extraOff));
  if (k.extraVnd) rows += r('Giảm thêm', '−' + vnd(k.extraVnd));
  if (aQty) rows += r(`${esc(am.name || q.adultMeal || 'Suất ăn')} ${sfx}<br><span class="sm">${aQty} suất${k.free ? `, tặng ${k.free}, tính ${paid}` : ''}</span>`, vnd(k.meals || 0));
  (k.svcLines || []).forEach((s) => { rows += r(`${esc(s.k)}<br><span class="sm">${s.v} ${esc(s.unit || '')}</span>`, vnd(s.sum)); });
  rows += r('<b>Tổng cộng</b>', `<b>${vnd(k.total)}</b>`, 'tot') + r('Đặt cọc', vnd(k.dep || 0)) + r('Còn lại thanh toán ngày đi', vnd(k.total - (k.dep || 0)));
  const info = [['Đơn vị', esc(c.name || '')], ['Đầu mối', esc(c.contact || '—')], ['Điện thoại', esc(c.phone || '—')], ['Ngày tổ chức', q.date ? dd(q.date) + '/' + q.date.slice(0, 4) : 'Chưa chốt'],
    ['Thời gian', esc([q.slot, q.from && q.to ? q.from + '–' + q.to : ''].filter(Boolean).join(' · ') || '—')], ['Số khách', esc(ppl)], [TR ? 'Khối lớp' : 'Đối tượng', esc(q.age || '—')]];
  if (q.lang) info.push(['Ngôn ngữ', esc(q.lang)]); if (q.diet) info.push(['Ăn uống', esc(q.diet)]);
  return `<style>.ypv h5,.p h5{margin:14px 0 6px;font-size:15px;color:#6b3f1d;border-bottom:2px solid #c99a5b;padding-bottom:3px}.yinfo td:first-child{width:130px;color:#7a6b63}.yinfo td,.ymoney td{padding:5px 4px;border-bottom:1px solid #eadfcd;vertical-align:top}.ymoney tr.tot td{font-weight:700;border-top:2px solid #c99a5b}.yacts{margin:0;padding-left:22px}.yreq{background:#fff1d6;border-left:4px solid #e0a43a;padding:8px 10px;border-radius:6px}</style><h4>Vườn Của Ngoại · Báo giá trải nghiệm</h4><div class="sm" style="color:#7a6b63">Mã ${esc(q.id)} · bản ${q.v}</div>
    <table class="yinfo">${info.map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</table>
    ${acts.length ? `<h5>Hoạt động trong chương trình</h5><ol class="yacts">${acts.map((a) => `<li>${esc(a)}</li>`).join('')}</ol>` : ''}
    ${p?.perks && !/ước tính/i.test(p.perks) ? `<p class="sm"><b>Quyền lợi:</b> ${esc(p.perks)}</p>` : ''}
    ${TR && q.kidMeal ? `<p class="sm"><b>Thực đơn bé:</b> ${esc(q.kidMeal)}</p>` : ''}
    <h5>Chi phí</h5><table class="ymoney">${rows}</table>
    ${q.special ? `<p class="yreq"><b>Yêu cầu riêng:</b> ${esc(q.special)}</p>` : ''}`; }
const Y_DOC_CSS = `*{box-sizing:border-box}body{margin:0;background:#f3efe7}.p{font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#2b2420;background:#fffdf8;padding:28px 32px;max-width:760px;margin:0 auto}
h4{margin:0;font-size:22px;color:#6b3f1d}h5{margin:16px 0 6px;font-size:15px;color:#6b3f1d;border-bottom:2px solid #c99a5b;padding-bottom:3px}table{width:100%;border-collapse:collapse}td{padding:6px 4px;border-bottom:1px solid #eadfcd;vertical-align:top}
.yinfo{margin-top:10px}.yinfo td:first-child{width:130px;color:#7a6b63}.ymoney tr.tot td{font-size:17px;border-top:2px solid #c99a5b}.sm{font-size:13px;color:#7a6b63}.yacts{margin:0;padding-left:22px}.yacts li{padding:2px 0}
.yreq{background:#fff1d6;border-left:4px solid #e0a43a;padding:8px 10px;border-radius:6px}.ft{margin-top:16px;padding-top:10px;border-top:2px solid #c99a5b;font-size:13px;color:#7a6b63}
.bar{max-width:760px;margin:12px auto;display:flex;gap:8px}.bar button{font:inherit;padding:8px 16px;border-radius:10px;border:0;background:#6b3f1d;color:#fff;cursor:pointer}@media print{.bar{display:none}body{background:#fff}.p{padding:0}}`;
function yDocHtml(title, inner) { return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${Y_DOC_CSS}</style></head><body>
<div class="bar"><button onclick="window.print()">🖨 In hoặc lưu PDF</button></div><div class="p">${inner}<div class="ft">🌿 Vườn Của Ngoại · vuoncuangoai.com · Lập ngày ${dd(iso(T0))}/${iso(T0).slice(0, 4)}</div></div></body></html>`; }
qPreview = function () { const q = S.q; if (!q) return;
  modal('Xem trước báo giá gửi khách', `<div class="preview ypv">${yQuoteBody(q)}</div><p class="sm muted">Bản gửi khách không có giá vốn, giá sàn, lời và phí giới thiệu.</p>`, ''); };

// ---- 6. Tủ hồ sơ khách: file lưu trên web, bấm Mở được ----
function yMergeDocs(rows) { rows.forEach((r) => { const c = cust(r.cid) || S.data.customers.find((x) => x.custId && r.cid.includes(x.custId)); if (!c) return; c.links = c.links || [];
  let l = c.links.find((x) => x.k === r.k) || c.links.find((x) => x.url === '#' && x.code === r.code && x.name === r.name);
  if (l) Object.assign(l, { url: r.url, k: r.k, st: r.st, at: (r.at || '').slice(0, 10) || l.at }); else c.links.push({ type: r.type, name: r.name, code: r.code, url: r.url, k: r.k, at: (r.at || '').slice(0, 10), st: r.st }); }); }
async function ySaveDoc(cid, type, name, code, payload) { const c = cust(cid); if (!c) return null;
  let l = c.links.find((x) => x.code === code && x.name === name && x.st !== 'Đã thay'); if (!l) { addLink(cid, type, name, code); l = c.links[c.links.length - 1]; }
  if (!yLive()) { save(); return l; }
  try { const j = await liveApi('docSave', Object.assign({ cid, type, name, code }, payload)); c.links.forEach((x) => { if (x !== l && x.code === code && x.name === name && x.k) x.st = 'Đã thay'; });
    Object.assign(l, { url: j.row.url, k: j.row.k, st: 'Đang dùng' }); save(); return l; }
  catch (err) { toast('Chưa lưu được file vào tủ hồ sơ: ' + err.message); return null; } }
// Link chưa có file thật (url '#') thì ghi rõ, không để nút Mở chết
{ const _c = c360; c360 = function (id) { _c(id); document.querySelectorAll('.drawer a[href="#"][target="_blank"]').forEach((a) => { const s = document.createElement('span'); s.className = 'sm muted'; s.textContent = 'Chưa có file'; a.replaceWith(s); }); }; }
{ const _qd = qDo; qDo = function (a) { const q = S.q; if (!q) return _qd(a); const code = `${q.id}-v${q.v}`;
  if (a === 'pdf' || a === 'link') { const nm = a === 'pdf' ? 'Báo giá PDF' : 'Link xem báo giá'; const w = window.open('', '_blank');
    qStore(); save(); toast('Đang lưu bản báo giá vào tủ hồ sơ…');
    ySaveDoc(q.cid, 'Báo giá', nm, code, { html: yDocHtml('Báo giá ' + code, yQuoteBody(q)) }).then((l) => { render(); if (l && l.url !== '#') { if (w) w.location.href = l.url; toast('Đã lưu ' + nm + ' ' + code + ' vào tủ hồ sơ khách. Trang mở ra có nút In hoặc lưu PDF.'); } else if (w) w.close(); });
    return; }
  if (a === 'img') { qStore(); save();
    xQuoteImg().then(async (url) => { if (!url || !/^data:image\/png/.test(url)) return; const l = await ySaveDoc(q.cid, 'Báo giá', 'Ảnh báo giá (gửi Zalo)', code, { png: url });
      if (l && l.url !== '#') { toast('Đã lưu ảnh báo giá ' + code + ' vào tủ hồ sơ khách'); document.querySelector('.xqimg p')?.insertAdjacentHTML('beforeend', ` · <a href="${esc(l.url)}" target="_blank" rel="noopener">Mở từ tủ hồ sơ ↗</a>`); } });
    return; }
  return _qd(a); }; }

// ---- 7. Phiếu đặt cọc: tự nhập số tiền (gợi ý 30%), không cần giữ chỗ trước, chọn hình thức, lưu phiếu vào tủ hồ sơ, báo Tài chính xác nhận ----
depositForm = function (cid) { const c = cust(cid), b = S.data.bookings.find((x) => x.cid === cid && /giu|yc/.test(x.st));
  const qr = S.data.quotes.filter((x) => x.cid === cid && !/Đã thay/.test(x.state || '')).sort((a, z) => z.v - a.v)[0], qs = qr ? yQuoteOf(qr) : null, k = qs ? calc(qs) : null;
  const tot = k ? k.total : (qr?.total || 0), sug = k ? k.dep : 0, hint = Math.round(tot * R('deposit') / 100 / 1000) * 1000;
  modal('Phiếu đặt cọc · ' + c.name, `<dl class="kv"><dt>Đơn vị</dt><dd>${esc(c.name)} · ${esc(c.contact || 'chưa có đầu mối')} · ${esc(c.phone || 'chưa có SĐT')}</dd><dt>Báo giá</dt><dd>${qr ? esc(qr.id + ' v' + qr.v) + ' · ' + vnd(tot) + (qs && qs.date ? ' · ngày ' + dd(qs.date) : '') : '<span style="color:var(--amber)">Chưa có báo giá (vẫn tạo phiếu được)</span>'}</dd><dt>Giữ chỗ</dt><dd>${b ? esc(b.id + ' · ' + dd(b.date) + ' · ' + b.kids + ' khách') : 'Chưa giữ chỗ (không bắt buộc)'}</dd></dl>
    <div class="fg yfg" style="margin-top:10px"><label>Số tiền cọc (đồng)<input type="number" min="0" step="100000" id="dp-a" value="${sug || ''}" placeholder="Ví dụ 2000000"><span class="sm muted">${tot ? `Gợi ý ${R('deposit')}% = ${vnd(hint)}. Nhập số khác được.` : 'Nhập số tiền khách cọc.'}</span></label>
      <label>Hạn cọc<input type="date" id="dp-d" value="${esc(b?.holdTo || D(3))}"></label>
      <div class="yfull"><div class="sm muted" style="margin-bottom:4px">Hình thức</div><div class="qseg" role="radiogroup" aria-label="Hình thức cọc" style="margin:0">${['Chuyển khoản', 'Tiền mặt'].map((x, i) => `<button type="button" role="radio" aria-checked="${i ? 'false' : 'true'}" class="${i ? '' : 'on'}" data-ydph="${x}">${x}</button>`).join('')}</div></div>
      <label class="yfull">Ghi chú cho Tài chính<input id="dp-n" placeholder="Ví dụ: trường chuyển trước 2 triệu, phần còn lại ngày đi"></label></div>
    <p class="sm muted">Lưu sẽ tạo phiếu cọc (PC-${ymd()}-NN) trong tủ hồ sơ khách, mở xem và in được, và tạo 1 việc cho Tài chính xác nhận đã nhận tiền.</p>`, `<button class="btn sun" data-dodep="${esc(cid)}">Tạo phiếu cọc</button>`); };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ydph]'); if (!b) return; e.stopPropagation(); e.preventDefault();
  b.parentElement.querySelectorAll('button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on ? 'true' : 'false'); }); }, true);
doDeposit = function (cid) { const c = cust(cid), a = +($('#dp-a')?.value || 0), due = $('#dp-d')?.value || D(3), how = document.querySelector('[data-ydph].on')?.dataset.ydph || 'Chuyển khoản', note = ($('#dp-n')?.value || '').trim();
  if (!(a > 0)) return toast('Nhập số tiền cọc trước');
  const b = S.data.bookings.find((x) => x.cid === cid && /giu|yc/.test(x.st)), code = nextCode('PC');
  const qr = S.data.quotes.filter((x) => x.cid === cid && !/Đã thay/.test(x.state || '')).sort((x, z) => z.v - x.v)[0], qs = qr ? yQuoteOf(qr) : null, tot = qs ? calc(qs).total : (qr?.total || 0);
  if (b) { b.dep = `Chờ cọc ${vnd(a)}`; b.depAmt = a; b.depCode = code; b.holdTo = due; }
  c.dep = { code, amt: a, due, how, note, quote: qr ? qr.id + ' v' + qr.v : '', at: iso(T0), st: 'Chờ Tài chính xác nhận' };
  const nm = `Phiếu đặt cọc ${vnd(a)} · hạn ${dd(due)}`;
  const inner = `<h4>Vườn Của Ngoại · Phiếu đặt cọc</h4><div class="sm">Mã ${esc(code)}</div><table class="yinfo">${[['Đơn vị', c.name], ['Đầu mối', c.contact || '—'], ['Điện thoại', c.phone || '—'], ['Theo báo giá', qr ? qr.id + ' bản ' + qr.v + (qs && qs.date ? ' · ngày tổ chức ' + dd(qs.date) + '/' + qs.date.slice(0, 4) : '') : '—'], ['Tổng giá trị', tot ? vnd(tot) : '—'], ['Số tiền cọc', vnd(a)], ['Còn lại', tot ? vnd(Math.max(0, tot - a)) : '—'], ['Hạn cọc', dd(due) + '/' + due.slice(0, 4)], ['Hình thức', how]].map(([x, y]) => `<tr><td>${esc(x)}</td><td><b>${esc(y)}</b></td></tr>`).join('')}</table>${note ? `<p class="yreq">${esc(note)}</p>` : ''}<p class="sm">${how === 'Chuyển khoản' ? 'Thông tin tài khoản nhận cọc: Phòng Tài chính Vườn Của Ngoại gửi kèm phiếu này.' : 'Nộp tiền mặt tại Vườn, có biên nhận.'} Phiếu có giá trị khi Vườn xác nhận đã nhận tiền.</p>`;
  ySaveDoc(cid, 'Phiếu cọc', nm, code, { html: yDocHtml('Phiếu cọc ' + code, inner) }).then(() => { c360(cid); });
  tickByName(cid, /phiếu đặt cọc/i); tl(cid, `Tạo phiếu cọc ${code}: ${vnd(a)}, ${how.toLowerCase()}, hạn ${dd(due)}${note ? ' · ' + note : ''}`);
  addTask('dep:' + code, cid, `Xác nhận đã nhận cọc ${vnd(a)} của ${c.name} (${code}, ${how.toLowerCase()}, hạn ${dd(due)})`, Math.max(0, diff(due)), 'Phiếu cọc', 'Tài chính');
  save(); closeLayer(); c360(cid); render(true); toast('Đã tạo ' + code + ', đã báo Tài chính xác nhận'); };

// ---- 8. Lịch khách: ô quét đơn ngay trong lịch (máy quét hoặc gõ mã vé, SĐT, tên), yêu cầu riêng hiện rõ ----
const Y_MK = '\u2063';
function yScanFind(raw) { const s = String(raw || '').trim(); if (!s) return [];
  const code = (s.match(/VCN-[A-Z0-9]+-[A-Z0-9]+/i) || [])[0], low = (code || s).toLowerCase(), digits = s.replace(/\D/g, '');
  return S.data.bookings.filter((b) => b.st !== 'huy' && vis(b)).filter((b) => { const c = cust(b.cid) || {};
    return String(b.id).toLowerCase().includes(low) || String(b.cid).toLowerCase().includes(low) || (digits.length >= 6 && String(c.phone || '').replace(/\D/g, '').includes(digits)) || (!code && s.length >= 2 && String(c.name || '').toLowerCase().includes(low)); })
    .sort((a, b) => Math.abs(diff(a.date)) - Math.abs(diff(b.date))).slice(0, 8); }
function yReqOf(b) { const c = cust(b.cid) || {}, out = []; if (b.special) out.push(String(b.special).replace(Y_MK, ''));
  if (segOf(c) !== 'le' && typeof xLastQ === 'function') { const lq = xLastQ(b.cid), q = lq && yQuoteOf(lq);
    if (q) { if (q.special && !out.includes(q.special)) out.push(q.special); const its = (typeof qItems === 'function' ? qItems(q) : []).filter((x) => +x.qty > 0);
      if (its.length) out.push('Món, dịch vụ thêm: ' + its.map((x) => x.name + ' × ' + x.qty + ' ' + (x.unit || '')).join(', ')); } }
  return out.join(' · '); }
{ const _l = V.lich; V.lich = () => { const day = S.data.bookings.filter((b) => vis(b) && b.st !== 'huy' && b.date === S.calDay && (!S.seg || segOf(cust(b.cid)) === S.seg));
  const keep = day.map((b) => [b, b.special]); day.forEach((b) => { const t = yReqOf(b); b.special = t ? Y_MK + t : ''; });
  let h; try { h = _l(); } finally { keep.forEach(([b, v]) => (b.special = v)); }
  h = h.replace(new RegExp(`<td>${Y_MK}([^<]*)</td>`, 'g'), '<td><div class="yrq">📌 $1</div></td>').replace(new RegExp(`<div class="sm muted">${Y_MK}([^<]*)</div>`, 'g'), '<div class="yrq">📌 $1</div>').replace(new RegExp(Y_MK, 'g'), '');
  const reqs = day.map((b) => [b, yReqOf(b)]).filter(([, t]) => t);
  const sum = reqs.length ? `<div class="yreqs"><b>📌 Yêu cầu riêng ngày ${dd(S.calDay)}</b><ul>${reqs.map(([b, t]) => `<li><a href="#" data-c="${esc(b.cid)}"><b>${esc(cust(b.cid)?.name || b.id)}</b></a> <span class="sm muted">(${SEGICON[segOf(cust(b.cid))] || ''} ${b.kids + b.adults} khách)</span>: ${esc(t)}</li>`).join('')}</ul></div>` : '';
  h = h.replace('<div class="dtiles">', sum + '<div class="dtiles">');
  const res = S.yScan ? yScanFind(S.yScan) : [];
  const list = !S.yScan ? '' : res.length ? `<ul class="list yscanr">${res.map((b) => { const c = cust(b.cid) || {}, le = segOf(c) === 'le';
    return `<li><div class="body"><div class="t">${SEGICON[segOf(c)] || ''} <b>${esc(c.name || b.id)}</b> · ${dd(b.date)} (${esc(rel(b.date))})</div><div class="s">${esc(b.id)} · ${b.adults} người lớn, ${b.kids} bé · ${esc(bsName(b.st))}${c.phone ? ' · ' + esc(c.phone) : ''}</div>${yReqOf(b) ? `<div class="yrq">📌 ${esc(yReqOf(b))}</div>` : ''}</div>
      <div class="xcol"><button class="btn sm ghost" data-c="${esc(b.cid)}">Mở hồ sơ</button><button class="btn sm ghost" data-yday="${esc(b.date)}">Xem ngày</button>${le && b.st !== 'xong' ? `<button class="btn sm sun" data-xci="${esc(b.id)}">✓ Check-in</button>` : le ? '<span class="sm" style="color:var(--green)">✓ Đã đến</span>' : ''}</div></li>`; }).join('')}</ul>` : `<p class="sm muted" style="margin:8px 0 0">Không thấy đơn nào khớp "${esc(S.yScan)}". Thử mã vé, số điện thoại hoặc tên khách.</p>`;
  const scan = `<div class="card yscan"><form id="y-scanf" class="row" style="gap:8px;flex-wrap:nowrap"><input id="y-scan" value="${esc(S.yScan || '')}" placeholder="📷 Quét mã vé hoặc gõ mã, SĐT, tên khách…" aria-label="Quét đơn" autocomplete="off" style="flex:1;min-width:0"><button class="btn sun">Tìm</button>${S.yScan ? '<button type="button" class="btn ghost" data-yscanx="1">Xoá</button>' : ''}<a class="btn ghost" href="index.php#quet" target="_top" title="Mở camera điện thoại để quét QR (trang Quầy)">Camera</a></form>${list}</div>`;
  return scan + h; }; }
document.addEventListener('submit', (e) => { if (e.target.id !== 'y-scanf') return; e.preventDefault(); e.stopPropagation(); const v = $('#y-scan').value.trim(); S.yScan = v;
  const r = yScanFind(v); if (r.length === 1) { S.calDay = r[0].date; S.calM = r[0].date.slice(0, 7) + '-01'; } render(); if (r.length === 1) c360(r[0].cid); else setTimeout(() => $('#y-scan')?.focus(), 30); }, true);
document.addEventListener('click', (e) => { const b = e.target.closest('[data-yscanx],[data-yday]'); if (!b) return; e.stopPropagation(); e.preventDefault();
  if (b.dataset.yscanx) S.yScan = ''; else { S.calDay = b.dataset.yday; S.calM = b.dataset.yday.slice(0, 7) + '-01'; } render(); }, true);

/* ===== Vòng 14 (17/12 17:44): báo giá gọn, 2 cột thẳng hàng ===== */
// Khách: thả xuống các khách đang theo (trường + đoàn khách), hoặc tạo khách mới ngay tại đây.
// Mẫu: Đoàn trường / Người lớn / Nước ngoài (bấm nút). Chương trình có sẵn ghi rõ dành cho ai.
// Món: số lượng mọi dòng sửa được; đơn giá chỉ chị sửa. Ưu đãi: theo chương trình → mã ưu đãi → giảm thêm, cọc.
const QTPL = [['Trường', '🏫 Đoàn trường'], ['Người lớn', '👥 Người lớn'], ['Nước ngoài', '🌏 Nước ngoài']];
const qAdultQty = (q) => (q.adultQty !== undefined && q.adultQty !== null && q.adultQty !== '' ? +q.adultQty : +q.teachers || 0);
{ const _calc = calc; calc = (q) => { const t = q.teachers; q.teachers = qAdultQty(q); try { return _calc(q); } finally { q.teachers = t; } }; }

{ const _qv = quoteView; quoteView = () => { const q = S.q, TR = (q.tpl || 'Trường') === 'Trường', FX = q.tpl === 'Nước ngoài', L = q.locked ? 'disabled' : '', boss = isBoss();
  let h = _qv(); const c = cust(q.cid) || {}, k = calc(q), n = +q.kids || 0;
  const F = (lab, inner, cls) => `<label class="${cls || ''}"><span>${lab}</span>${inner}</label>`;
  const inp = (key, type, ph) => `<input ${type ? `type="${type}"` : ''} ${type === 'number' ? 'min="0"' : ''} id="q-${key}" data-q="${key}" value="${esc(q[key] ?? '')}" ${ph ? `placeholder="${esc(ph)}"` : ''} ${L}>`;
  // ---- A · Thông tin đoàn ----
  const mine = S.data.customers.filter((x) => x.ws === 'doan' && (seeAll() || x.owner === me()) && (!/Không tiếp tục/.test(x.stage) || x.id === q.cid));
  const og = (g, l) => { const cs = mine.filter((x) => segOf(x) === g); return cs.length ? `<optgroup label="${l}">${cs.map((x) => `<option value="${esc(x.id)}" ${x.id === q.cid ? 'selected' : ''}>${esc(x.name)} · ${esc(x.stage)}</option>`).join('')}</optgroup>` : ''; };
  const ppl = TR ? [F('Số trẻ em (học sinh)', inp('kids', 'number')), F('Số người lớn (phụ huynh đi cùng)', inp('parents', 'number'))] : [F('Số người lớn', inp('kids', 'number')), F('Số trẻ em đi kèm', inp('parents', 'number'))];
  const A = `<details class="blk sec" open><summary>A · Thông tin khách và đoàn</summary><div class="in">
    <div class="qcust"><label><span>Khách đang theo</span><select id="q-cust" data-qcust="1" ${L}>${og('truong', '🏫 Trường')}${og('khach', '👥 Đoàn khách')}</select></label>
      <div class="qcbtn"><button type="button" class="btn sm ghost" data-editc="${esc(c.id)}" ${L}>✎ Sửa thông tin</button><button type="button" class="btn sm sun" data-newc="doan" data-qnewc="1" ${L}>＋ Khách mới</button></div></div>
    <div class="qcinfo sm"><span>👤 ${esc(c.contact || 'Chưa có người đại diện')}</span><span>📞 ${esc(c.phone || 'Chưa có SĐT')}</span>${c.web ? `<span>🌐 ${esc(c.web)}</span>` : ''}<span>Phụ trách: ${esc(c.owner === AIO ? 'AI chăm sóc' : c.owner || '')}</span>${c.need ? `<span>Nhu cầu: ${esc(c.need)}</span>` : ''}</div>
    <div class="qlab">Mẫu báo giá</div><div class="qseg" role="group" aria-label="Mẫu báo giá">${QTPL.map(([v, l]) => `<button type="button" data-qtpl="${v}" class="${(q.tpl || 'Trường') === v ? 'on' : ''}" ${L}>${l}</button>`).join('')}</div>
    <div class="qg2">
      ${F('Ngày tổ chức', inp('date', 'date'))}
      ${F('Khung giờ', `<select id="q-slot" data-q="slot" ${L}>${['Cả ngày', 'Nửa ngày sáng', 'Nửa ngày chiều'].map((x) => `<option ${q.slot === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}
      ${F('Giờ đến', inp('from', 'time'))}${F('Giờ rời', inp('to', 'time'))}
      ${ppl.join('')}
      ${F(TR ? 'Thầy cô, trưởng đoàn' : 'Trưởng đoàn, hướng dẫn viên', inp('teachers', 'number'))}
      ${F(TR ? 'Độ tuổi, khối lớp' : 'Đối tượng', inp('age', '', TR ? 'Khối 4-5 tuổi' : 'Nhân viên công ty'))}
      ${FX ? F('Ngôn ngữ, phiên dịch', inp('lang', '', 'Tiếng Anh, cần phiên dịch')) + F('Ăn uống (chay, halal, không cay…)', inp('diet')) : ''}
      ${F('Yêu cầu đặc biệt (dị ứng, lưu ý, xe)', `<textarea id="q-special" data-q="special" rows="2" ${L}>${esc(q.special || '')}</textarea>`, 'full')}
    </div></div></details>`;
  h = h.replace(/<details class="blk sec" open><summary>A · [^]*?<\/details>/, A);
  // ---- B · Chương trình ----
  const progs = TR ? S.cfg.programs.filter((p) => progFor(p) === 'Trường') : (S.cfg.groupPrograms || []);
  const tag = TR ? '<span class="ptag t">🏫 Trường</span>' : '<span class="ptag k">👥 Đoàn khách</span><span class="ptag f">🌏 Quốc tế</span>';
  const card = (p) => { const pr = TR ? (n >= 30 ? vnd(tier(p, n)) : 'Báo giá riêng') : vnd(tier(p, Math.max(n, 30)));
    return `<button type="button" class="pc ${q.mode === 'preset' && q.prog === p.code ? 'on' : ''}" data-prog="${esc(p.code)}" ${L}><div class="ph" style="background:${esc(p.color || '#6e2b2b')}">${esc(p.name)}</div><div class="pb"><div class="ptags">${tag}</div><div class="pr">${pr}</div><div class="sm muted">${TR ? (n >= 30 ? 'mỗi bé · bậc ' + tierName(n) : 'dưới 30 bé') : 'mỗi người'}</div><div class="sm">${esc(p.time || '')}</div>${p.perks && !/ước tính/.test(p.perks) ? `<div class="sm muted">${esc(p.perks)}</div>` : ''}${p.nodisc ? `<div class="sm" style="color:var(--red)">${esc(p.nodisc)}</div>` : ''}</div></button>`; };
  const modes = `<div class="qseg" role="group" aria-label="Loại chương trình"><button type="button" data-qmode="preset" class="${q.mode === 'preset' ? 'on' : ''}" ${L}>Chương trình có sẵn</button><button type="button" data-qmode="custom" class="${q.mode === 'custom' ? 'on' : ''}" ${L}>Thiết kế riêng</button></div>`;
  h = h.replace(/<p class="sm muted" style="margin:0 0 8px">Chọn 1 trong 2[^]*?<\/p>/, '');
  if (q.mode === 'preset') h = h.replace(/<details class="blk sec" open><summary>B · [^]*?<\/details>/, `<details class="blk sec" open><summary>B · Chương trình</summary><div class="in">${modes}<div class="pcards">${progs.map(card).join('')}</div></div></details>`);
  else h = h.replace(/(<summary>B · Chương trình<\/summary><div class="in">)[^]*?<div class="filters">[^]*?<\/div>/, `$1${modes}`);
  // ---- C · Món ăn và dịch vụ bổ sung ----
  const am = S.cfg.adultMeals.find((m) => m.name === q.adultMeal) || { price: 0 };
  const aPrice = (q.adultPrice ?? '') !== '' ? +q.adultPrice : am.price, aQty = qAdultQty(q), paid = Math.max(0, aQty - (k.free || 0));
  const cat = catAll(), groups = [...new Set(cat.map((x) => x.g))];
  const price = (val, attrs) => boss ? `<input type="number" min="0" class="qp" ${attrs} value="${esc(val)}" ${L} aria-label="Đơn giá">` : `<span>${vnd(+val || 0)}</span>`;
  const rows = qItems(q).map((x, i) => `<tr><td>${esc(x.name)}${x.custom ? ' <span class="chip amber">mới, chờ chị duyệt</span>' : ''}<div class="sm muted">${esc(x.code || 'Chưa có mã Product OS')}</div></td>
    <td><input type="number" min="0" class="qn" data-qit="${i}" data-f="qty" value="${esc(x.qty)}" ${L} aria-label="Số lượng ${esc(x.name)}"><span class="sm muted"> ${esc(x.unit)}</span></td>
    <td>${price(x.price, `data-qit="${i}" data-f="price"`)}</td><td class="qm"><b>${vnd(x.price * x.qty)}</b></td>
    <td><button type="button" class="btn sm ghost" data-qitrm="${i}" ${L} aria-label="Bỏ dòng">✕</button></td></tr>`).join('');
  const C = `<details class="blk sec" open><summary>C · Món ăn và dịch vụ bổ sung</summary><div class="in">
    ${TR ? `<div class="qg2" style="margin-bottom:10px">${F('Thực đơn học sinh (gồm trong gói)', `<select id="q-kidMeal" data-q="kidMeal" ${L}>${S.cfg.kidMeals.map((m) => `<option ${q.kidMeal === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>`)}</div>` : ''}
    <div class="scroll"><table class="qtab"><thead><tr><th>Món, dịch vụ</th><th>Số lượng</th><th>Đơn giá</th><th class="qm">Thành tiền</th><th></th></tr></thead><tbody>
    <tr><td>Suất ${TR ? 'thầy cô' : 'HDV, trưởng đoàn'}<select id="q-adultMeal" data-q="adultMeal" ${L} style="margin-top:4px">${S.cfg.adultMeals.map((m) => `<option value="${esc(m.name)}" ${q.adultMeal === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></td>
      <td><input type="number" min="0" class="qn" id="q-adultQty" data-q="adultQty" value="${aQty}" ${L} aria-label="Số suất"><span class="sm muted"> suất</span>${k.free ? `<div class="sm muted">tặng ${k.free}, tính ${paid}</div>` : ''}</td>
      <td>${price(aPrice, 'id="q-adultPrice" data-q="adultPrice"')}</td><td class="qm"><b>${vnd(paid * aPrice)}</b></td><td></td></tr>
    ${rows}</tbody></table></div>
    <div class="qadd"><select id="q-additem" ${L} aria-label="Chọn món, dịch vụ"><option value="">＋ Chọn món, dịch vụ, sản phẩm…</option>${groups.map((g) => `<optgroup label="${esc(g)}">${cat.filter((x) => x.g === g).map((x) => `<option value="${esc(x.name)}">${esc(x.name)} · ${vnd(x.price)}/${esc(x.unit)}</option>`).join('')}</optgroup>`).join('')}<option value="__new">✎ Dịch vụ khác (tự ghi tên, giá)…</option></select>
      <input type="number" min="1" id="q-addqty" value="${esc(S.qAddQty || 1)}" ${L} aria-label="Số lượng"><button type="button" class="btn sun sm" data-qitadd="1" ${L}>Thêm</button></div>
    ${S.qNewSvc ? `<div class="qg2 qnew">${F('Tên dịch vụ', '<input id="qn-name" placeholder="Múa lân, MC, xe 45 chỗ…">')}${F('Đơn vị', '<input id="qn-unit" value="lần">')}${F('Giá bán', '<input type="number" min="0" id="qn-price">')}${F('Giá vốn (nếu biết)', '<input type="number" min="0" id="qn-cost">')}</div><div class="row" style="margin-top:8px"><button type="button" class="btn sun sm" data-qitnew="1">Thêm vào báo giá</button><span class="sm muted">Dịch vụ mới báo chị duyệt và ghi vào Product OS.</span></div>` : ''}
    <p class="sm muted" style="margin:8px 0 0">Giá lấy từ Product OS. ${boss ? 'Chị sửa được đơn giá ngay trong bảng.' : 'Chỉ chị sửa được đơn giá.'}</p></div></details>`;
  h = h.replace(/<details class="blk sec" open><summary>C · [^]*?<\/details>/, C);
  // ---- D · Ưu đãi ----
  const p = q.mode === 'preset' ? (TR ? S.cfg.programs : (S.cfg.groupPrograms || [])).find((x) => x.code === q.prog) : null;
  const offs = S.cfg.offers.map((o) => ({ o, why: offerOk(o, q), on: q.offers.includes(o.code) }));
  const val = (o) => o.val ? (/%/.test(o.kind) ? o.val + '%' : /mỗi bé|cả đoàn/i.test(o.kind) ? vnd(o.val) : o.val) : '';
  const offRow = ({ o, why, on }) => `<label class="offr ${why && !on ? 'no' : ''} ${on ? 'on' : ''}"><input type="checkbox" data-offer="${esc(o.code)}" ${on ? 'checked' : ''} ${(why && !on) || q.locked ? 'disabled' : ''}><span><b>${esc(o.name)}</b> <span class="sm muted">${esc(o.code)}</span><br><span class="sm muted">${esc(o.kind)} · ${o.stack === 'Có' ? 'cộng dồn được' : 'không cộng dồn'}</span>${why ? `<br><span class="sm" style="color:var(--red)">${esc(why)}</span>` : ''}</span><em>${esc(val(o))}</em></label>`;
  const byProg = offs.filter((x) => x.o.prog), codes = offs.filter((x) => !x.o.prog);
  const progOk = byProg.filter((x) => p && x.o.prog === p.code);
  const codeOk = codes.filter((x) => !x.why || x.on), codeNo = codes.filter((x) => x.why && !x.on);
  const perk = [p && p.perks && !/ước tính/.test(p.perks) ? esc(p.perks) : '', TR ? `Cứ ${R('mealFree')} bé tặng 1 suất thầy cô${k.free ? ` (đoàn này được tặng ${k.free})` : ''}` : ''].filter(Boolean);
  const D = `<details class="blk sec" open><summary>D · Ưu đãi</summary><div class="in">
    <div class="qlab">1. Ưu đãi theo chương trình${p ? ': ' + esc(p.name) : ''}</div>
    ${perk.length ? `<ul class="qperk">${perk.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${progOk.map(offRow).join('') || `<p class="sm muted qempty">${p ? 'Chương trình này chưa có mã ưu đãi riêng.' : 'Chọn chương trình có sẵn để thấy ưu đãi kèm theo.'}</p>`}
    <div class="qlab">2. Mã ưu đãi áp dụng được</div>
    ${codeOk.map(offRow).join('') || '<p class="sm muted qempty">Chưa có mã nào áp được cho đoàn này.</p>'}
    ${codeNo.length ? `<details class="sm qmore"><summary>${codeNo.length} mã chưa áp được (bấm xem lý do)</summary>${codeNo.map(offRow).join('')}</details>` : ''}
    <div class="qlab">3. Giảm thêm và tiền cọc</div>
    <div class="qg2">${F('Giảm thêm (%)', `<input type="number" min="0" max="30" id="q-extra" data-q="extra" value="${esc(q.extra || '')}" placeholder="0" ${L}>`)}${F('Giảm bằng tiền (đồng)', `<input type="number" min="0" step="1000" id="q-extraVnd" data-q="extraVnd" value="${esc(q.extraVnd || '')}" placeholder="0" ${L}>`)}
      ${F('Tiền cọc (đồng)', `<input type="number" min="0" step="100000" id="q-depAmt" data-q="depAmt" value="${esc(q.depAmt ?? '')}" placeholder="${k.depAuto}" ${L}>`)}${role().ref === 'Có' ? F('Người giới thiệu (nội bộ)', `<input id="q-referrer" data-q="referrer" value="${esc(q.referrer || '')}" ${L}>`) : '<span></span>'}</div>
    <p class="sm muted" style="margin:6px 0 0">Mã ưu đãi chị tạo ở Marketing OS, tab "Mã ưu đãi". Để trống ô cọc thì máy tính ${R('deposit')}% tổng.</p></div></details>`;
  // bảng vốn (chỉ chị, Tài chính) dời xuống cuối cho khối A–D liền mạch
  let cost = ''; h = h.replace(/<div class="costbox">[^]*?<\/p><\/div>/, (m) => { cost = m; return ''; });
  h = h.replace(/<details class="blk sec" open><summary>D · [^]*?<\/details>\s*<\/div>(?=<div class="qsum">)/, D + cost + '</div>');
  h = h.replace(/<div class="note">Tên trường, đầu mối[^]*?<\/div>/, '');
  return h; }; }

// Bấm mẫu báo giá
document.addEventListener('click', (e) => { const b = e.target.closest('[data-qtpl],[data-qfor]'); if (!b) return; e.stopPropagation(); e.preventDefault();
  if (b.dataset.qfor) { const c = cust(b.dataset.qfor); S.bkType = segOf(c); S.q = newQuote(c.id); S.view = 'baogia'; history.replaceState(null, '', '#baogia'); render(); window.scrollTo(0, 0); return; }
  if (!S.q || S.q.locked) return; const v = b.dataset.qtpl; S.q.tpl = v; S.q.mode = 'preset';
  S.q.prog = v === 'Trường' ? (S.cfg.programs.find((p) => progFor(p) === 'Trường') || S.cfg.programs[0]).code : (S.cfg.groupPrograms || [])[0]?.code;
  S.q.checked = null; render(); }, true);

// Khách mới: thêm ô Website; tạo từ trang báo giá thì mở báo giá cho khách đó luôn
{ const _n = newCust; newCust = function (ws) { _n(ws); const ph = $('#n-phone'); if (ph && !$('#n-web')) ph.closest('label').insertAdjacentHTML('afterend', '<label>Website, fanpage<input id="n-web" placeholder="https://…"></label>'); }; }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-nsave2]'); if (!b || !$('#n-rep')) return;
  const web = ($('#n-web')?.value || '').trim(), fromQ = !!S.q && S.view === 'baogia', n0 = S.data.customers.length;
  setTimeout(() => { if (S.data.customers.length <= n0) return; const c = S.data.customers[S.data.customers.length - 1]; if (web) { c.web = web; save(); }
    if (fromQ) { closeLayer(); S.bkType = segOf(c); S.q = newQuote(c.id); S.view = 'baogia'; history.replaceState(null, '', '#baogia'); render(); window.scrollTo(0, 0); toast('Đã tạo khách ' + c.name + ' và mở báo giá. Khách cũng nằm ở Khách & follow-up.'); } }, 0); }, true);

// Khách & follow-up: nút Báo giá ngay trên từng khách đoàn
{ const _k = V.khach; V.khach = () => _k().replace(/(<a href="#" data-c="([^"]+)"><b>[^<]*<\/b><\/a>)/g, (m, a, id) => { const c = cust(id); return c && c.ws === 'doan' && !/Không tiếp tục/.test(c.stage) ? `${a} <button type="button" class="btn sm ghost qfor" data-qfor="${esc(id)}">Báo giá</button>` : m; }); }
// Bảng vốn tính theo số suất HDV/thầy cô đã sửa
{ const _ct = costTable; costTable = (q, k) => { const t = q.teachers; q.teachers = qAdultQty(q); try { return _ct(q, k); } finally { q.teachers = t; } }; }

/* ===== Vòng 13 (17/12 17:09): gọn lại theo ý chị ===== */
const SALE_OFF = ['Chưa giao', 'CS Linh', ''];
const isSaleOwner = (o) => !!o && o !== AIO && !SALE_OFF.includes(o);
const SCHOOL_KINDS = ['Trường mầm non', 'Trường tiểu học', 'Trung tâm, CLB kỹ năng'];

// Ô "Khách phụ trách": chỉ khách đang có Sale phụ trách (không tính khách AI, khách chưa giao)
{ const _m = metric; metric = function (k) { const r = _m(k); return k === 'mine' ? r.filter(([, c]) => isSaleOwner(c.owner)) : r; }; }

// Bấm ô Khách phụ trách: mở Điều phối, tab Khách phụ trách
document.addEventListener('click', (e) => { const b = e.target.closest('[data-tile="mine"]'); if (!b) return;
  e.stopImmediatePropagation(); e.preventDefault(); S.tile = null; S.view = 'dieuphoi'; S.dpTab = 'chuyen'; try { history.replaceState(null, '', '#dieuphoi'); } catch (er) {} render(); }, true);

// Điều phối · Khách phụ trách: lọc theo Sale, theo tình trạng; sửa người phụ trách ngay; chọn nhiều để chuyển giao
{ const _dp = V.dieuphoi; V.dieuphoi = () => { const tab = S.dpTab || 'chuyen'; if (tab !== 'chuyen') return _dp().replace('Chuyển giao khách', 'Khách phụ trách');
  const team = S.cfg.salesTeam.map((m) => m.name).filter(isSaleOwner);
  const owners = [...new Set(team.concat(S.data.customers.map((c) => c.owner).filter(isSaleOwner)))];
  const all = S.data.customers.filter((c) => inSeg(c) && isSaleOwner(c.owner) && !/Không tiếp tục/.test(c.stage));
  const sts = [...new Set(all.map((c) => c.stage))];
  const cs = all.filter((c) => (!S.asF || c.owner === S.asF) && (!S.asSt || c.stage === S.asSt));
  const tabs = _dp().split('</div>')[0] + '</div>';
  const boss = isBoss(), pick = [AIO, ...owners];
  return tabs.replace('Chuyển giao khách', 'Khách phụ trách') + `<div class="card"><div class="kbar" style="border:0;padding:0;margin-bottom:12px">
    <label>Sale<select data-asf="1"><option value="">Tất cả Sale</option>${owners.map((o) => `<option ${S.asF === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
    <label>Tình trạng<select data-asst="1"><option value="">Mọi tình trạng</option>${sts.map((s) => `<option ${S.asSt === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
    ${boss ? `<label>Chuyển các khách đã chọn cho<select id="as-who">${owners.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label><button class="btn sun" data-asgo="1">Chuyển</button>` : ''}</div>
    <p class="sm muted" style="margin-top:0">${cs.length} khách đang có Sale phụ trách. Khách AI chăm và khách chưa giao không hiện ở đây.</p>
    <div class="scroll"><table class="stack"><thead><tr>${boss ? '<th><input type="checkbox" data-asall="1" style="width:auto" aria-label="Chọn hết"></th>' : ''}<th>Khách</th><th>Tình trạng</th><th>Sale phụ trách</th></tr></thead><tbody>${cs.map((c) => `<tr>${boss ? `<td><input type="checkbox" class="asck" value="${esc(c.id)}" style="width:auto" aria-label="Chọn ${esc(c.name)}"></td>` : ''}<td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.next || '')}${c.nextDate ? ' · ' + rel(c.nextDate) : ''}</div></td><td>${stageSel(c)}</td><td>${boss ? `<select data-own="${esc(c.id)}" aria-label="Sale phụ trách">${pick.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td></tr>`).join('') || `<tr><td colspan="4" class="muted">Không có khách ở bộ lọc này.</td></tr>`}</tbody></table></div></div>`;
}; }
document.addEventListener('change', (e) => { if (e.target.dataset.asst) { S.asSt = e.target.value; render(); } });

// Thêm khách đoàn: trường hoặc tổ chức. Chỉ cần tên, người đại diện, SĐT, kênh, loại khách, nhu cầu ngắn
{ const _n = newCust; newCust = function (ws) { if (ws) S.ws = ws; if (S.ws !== 'doan') return _n(ws);
  const grp = (tpl) => S.cfg.custTypes.filter((t) => (tpl === 'Trường') === (t.tpl === 'Trường'));
  modal('Thêm khách đoàn (trường hoặc tổ chức)', `<p class="sm muted">Khách đoàn gồm trường học và tổ chức khác (công ty, hội nhóm, khách nước ngoài, agency). Máy kiểm trùng theo số điện thoại và tên trước khi tạo.</p>
    <div class="fg"><label>Tên trường hoặc tổ chức<input id="n-name" autofocus></label><label>Người đại diện<input id="n-rep" placeholder="Ví dụ: Cô Lan, hiệu phó"></label><label>Số điện thoại<input id="n-phone" inputmode="tel"></label>
    <label>Kênh<select id="n-ch">${S.cfg.channels.map((x) => `<option>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Loại khách<select id="n-kind"><optgroup label="Đoàn trường">${grp('Trường').map((t) => `<option>${esc(t.name)}</option>`).join('')}</optgroup><optgroup label="Đoàn khách (không phải trường)">${grp('x').map((t) => `<option>${esc(t.name)}</option>`).join('')}</optgroup></select></label></div>
    <label class="sm muted" style="display:block;margin-top:8px">Nhu cầu (viết ngắn)<input id="n-need" placeholder="Ví dụ: ngoại khoá cuối tháng 1, hỏi giá trọn gói"></label><div id="n-dup"></div>`,
    `<button class="btn ghost" data-ncheck="1">Kiểm trùng</button><button class="btn sun" data-nsave2="1">Tạo</button>`); }; }
// Sau khi tạo: ghi người đại diện, nhu cầu vào hồ sơ (bản noibo ghi thêm vào Sales Pipeline)
document.addEventListener('click', (e) => { const b = e.target.closest('[data-nsave2]'); if (!b || !$('#n-rep')) return;
  const f = { name: $('#n-name').value.trim(), rep: $('#n-rep').value.trim(), need: $('#n-need').value.trim(), kind: $('#n-kind').value, phone: $('#n-phone').value.trim(), ch: $('#n-ch').value, web: ($('#n-web')?.value || '').trim() };
  const n0 = S.data.customers.length;
  setTimeout(() => { if (S.data.customers.length <= n0) return; const c = S.data.customers[S.data.customers.length - 1];
    if (f.rep) c.contact = f.rep; if (f.need) c.need = f.need; save(); if (typeof c360 === "function") c360(c.id); /* hồ sơ vừa mở hiện ngay đầu mối, nhu cầu */
    if (typeof onNewCust === 'function') onNewCust(c, f); }, 0); }, true);

// Sửa thông tin khách: có ô Sale phụ trách (chị chuyển giao ở đây)
{ const _e = editCust; editCust = function (cid) { _e(cid); const c = cust(cid); if (!c || c.ws !== 'doan') return;
  const lab = [...document.querySelectorAll('.fg label')].find((l) => l.querySelector('#ec-contact')); if (lab) lab.firstChild.textContent = 'Người đại diện';
  const owners = [...new Set([AIO, ...S.cfg.salesTeam.map((m) => m.name), ...S.data.customers.map((x) => x.owner)].filter((o) => o && o !== 'Chưa giao'))];
  const box = document.querySelector('.fg'); if (box && isBoss()) box.insertAdjacentHTML('afterbegin', `<label>Sale phụ trách<select id="ec-owner">${['Chưa giao', ...owners].map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`); }; }
{ const _d = doEditCust; doEditCust = function (cid) { const c = cust(cid), sel = $('#ec-owner'), nv = sel && sel.value, old = c && c.owner; _d(cid);
  if (c && nv && nv !== old) { c.owner = nv; tl(cid, 'Chuyển giao: ' + old + ' → ' + nv); save(); render(true); if (typeof onOwnerChange === 'function') onOwnerChange(c, nv); toast('Đã chuyển ' + c.name + ' cho ' + nv); } }; }

// Hồ sơ đoàn: hiện rõ Sale phụ trách
{ const _c = c360; c360 = function (id) { _c(id); const c = cust(id); if (!c) return;
  const s = [...document.querySelectorAll('.drawer .dh .sm')].find((x) => /^Phụ trách:/.test(x.textContent));
  if (s) { s.innerHTML = `👤 Sale phụ trách: <b>${esc(c.owner === AIO ? 'AI chăm sóc' : c.owner)}</b>${isBoss() && c.ws === 'doan' ? ' · <a href="#" data-editc="' + esc(id) + '" style="color:inherit">chuyển giao</a>' : ''}`; s.style.cssText = 'background:rgba(255,255,255,.18);padding:4px 12px;border-radius:999px;font-size:14px'; } }; }

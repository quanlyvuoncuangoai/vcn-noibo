/* ===== Vòng 10 (16:06): Điều phối 2 tab gọn ===== */
V.dieuphoi = () => {
  const tab = S.dpTab || 'chuyen', team = S.cfg.salesTeam.map((m) => m.name), owners = [...new Set([...team, 'CS Linh'])];
  const tabs = `<div class="qtabs sec" role="tablist">${[['chuyen', '🔁', 'Chuyển giao khách', 'Khách đang chăm, chuyển sang Sale khác'], ['giao', '🗺️', 'Giao thị trường cho Sale', 'Chọn trường mới trong kho, giao theo tuần hoặc tháng']].map(([k, ic, l, d]) => `<button role="tab" data-dptab="${k}" class="${tab === k ? 'on' : ''}" style="border-left-color:var(--brand)"><span class="ic">${ic}</span><span><b>${l}</b><em>${d}</em></span></button>`).join('')}</div>`;
  if (tab === 'chuyen') {
    const cs = S.data.customers.filter((c) => inSeg(c) && !/Không tiếp tục/.test(c.stage) && c.owner !== 'Chưa giao' && (!S.asF || c.owner === S.asF));
    return tabs + `<div class="card"><div class="kbar" style="border:0;padding:0;margin-bottom:12px"><label>Đang chăm bởi<select data-asf="1"><option value="">Mọi người</option>${owners.map((o) => `<option ${S.asF === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
      <label>Chuyển cho<select id="as-who">${owners.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label><button class="btn sun" data-asgo="1">Chuyển các khách đã chọn</button></div>
      <div class="scroll"><table class="stack"><thead><tr><th><input type="checkbox" data-asall="1" style="width:auto" aria-label="Chọn hết"></th><th>Khách</th><th>Tình trạng</th><th>Đang chăm</th></tr></thead><tbody>${cs.map((c) => `<tr><td><input type="checkbox" class="asck" value="${esc(c.id)}" style="width:auto" aria-label="Chọn ${esc(c.name)}"></td><td>${segTag(c)}<a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a></td><td>${chip(c.stage, toneOf(c.stage))}</td><td><b>${esc(c.owner)}</b></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Không có khách.</td></tr>'}</tbody></table></div>
      <p class="sm muted" style="margin-bottom:0">Người nhận có 1 việc "Liên hệ khách mới được giao" kèm danh sách, ghi Task OS. Lịch sử khách ghi lại ai chuyển cho ai.</p></div>`;
  }
  const F = S.dpF, pool = S.data.pool || [];
  const areas = [...new Set(pool.map((p) => p.area))], kinds = [...new Set(pool.map((p) => p.kind))], kms = [...new Set(pool.map((p) => p.km))].sort();
  const f = pool.filter((p) => (!F.area || p.area === F.area) && (!F.kind || p.kind === F.kind) && (!F.km || p.km === F.km));
  const sel = (id, l, arr, v) => `<label>${l}<select id="${id}" data-dpf="${id.slice(3)}"><option value="">Tất cả</option>${arr.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  const mon = F.month || iso(T0).slice(0, 7);
  const asg = S.data.tasks.filter((t) => t.key.startsWith('assign:') && (t.key.endsWith(':' + mon) || t.key.includes(':W')));
  return tabs + `<div class="card sec"><div class="kbar" style="border:0;padding:0;margin:0">${sel('dp-area', 'Khu vực', areas, F.area)}${sel('dp-kind', 'Loại trường', kinds, F.kind)}${sel('dp-km', 'Khoảng cách', kms, F.km)}
      <label>Giao theo<select data-dpf="per"><option value="tuan" ${F.per === 'tuan' ? 'selected' : ''}>Tuần này</option><option value="thang" ${F.per !== 'tuan' ? 'selected' : ''}>Tháng</option></select></label>${F.per === 'tuan' ? '' : `<label>Tháng<input type="month" id="dp-month" data-dpf="month" value="${esc(mon)}"></label>`}
      <label>Giao cho<select id="dp-who">${team.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label><button class="btn sun" data-dpgo="1">Giao các trường đã chọn</button></div></div>
    <div class="card scroll"><h2>Kho trường chưa giao · ${f.length}${f.length > 300 ? ' (hiện 300 trường đầu, lọc thêm để thấy trường khác)' : ''}</h2><table class="stack"><thead><tr><th><input type="checkbox" data-dpall="1" style="width:auto" aria-label="Chọn hết"></th><th>Trường</th><th>Loại</th><th>Khu vực</th><th>Khoảng cách</th><th>SĐT</th></tr></thead><tbody>
      ${f.slice(0, 300).map((p) => `<tr><td><input type="checkbox" class="dpck" value="${esc(p.id)}" style="width:auto" aria-label="Chọn ${esc(p.name)}"></td><td><b>${esc(p.name)}</b></td><td>${esc(p.kind)}</td><td>${esc(p.area)}</td><td>${esc(p.km)}</td><td>${esc(p.phone || p.kids || '')}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Không còn trường nào ở bộ lọc này.</td></tr>'}</tbody></table>
      <p class="sm muted" style="margin-bottom:0">Đọc kho trường Customer & Sales OS (_CRM_Backend, cột Giao cho Sale). Trường đã giao vào Khách & follow-up của Sale đó (Chưa liên hệ), Sale nhận 1 việc có danh sách trường để tick.</p></div>
    <details class="card" style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">Việc đã giao · ${asg.length}</summary>${asg.length ? list(asg.map((o) => ['t', o])) : '<p class="muted">Chưa giao việc nào.</p>'}</details>`;
};

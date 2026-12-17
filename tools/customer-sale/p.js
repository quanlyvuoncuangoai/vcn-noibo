/* ===== Vòng 9 (16:01): Khách & follow-up gọn: 2 ô thả xuống, danh sách chia 3 phần ===== */
const HIDE_ST = ['Không tiếp tục', 'Khách hỏi thông tin'];
V.khach = () => {
  const seg = S.seg, q = S.search.toLowerCase();
  const segs = seg ? [seg] : ['truong', 'khach', 'le'];
  const stAll = [...S.cfg.stagesDoan, ...S.cfg.stagesLe.filter((s) => !S.cfg.stagesDoan.some((d) => d.name === s.name))].filter((s) => !HIDE_ST.includes(s.name));
  const stOpts = seg === 'le' ? S.cfg.stagesLe.filter((s) => !HIDE_ST.includes(s.name)) : seg ? S.cfg.stagesDoan.filter((s) => !HIDE_ST.includes(s.name)) : stAll;
  if (S.kst && !stOpts.some((s) => s.name === S.kst)) S.kst = '';
  const base = S.data.customers.filter((c) => (seeAll() || c.owner === me()) && !HIDE_ST.includes(c.stage));
  const owners = [...new Set(S.data.customers.map((c) => c.owner).concat(S.cfg.salesTeam.map((x) => x.name), ['CS Linh', AIO, 'Chưa giao']))];
  const late = (c) => S.data.tasks.some((t) => !t.done && t.cid === c.id && diff(t.due) < 0);
  const sec = (g) => { const stg = stages({ ws: g === 'le' ? 'le' : 'doan' }), order = (c) => stg.findIndex((s) => s.name === c.stage);
    const f = base.filter((c) => segOf(c) === g && (!S.kst || c.stage === S.kst) && (!q || (c.name + c.phone + c.contact + c.id).toLowerCase().includes(q))).sort((a, b) => order(a) - order(b) || (a.name > b.name ? 1 : -1));
    return `<div class="card scroll ksec sc-${g}"><h2>${SEGICON[g]} ${esc(segName(g))} · ${f.length}<span class="r"><button class="btn sm ghost" data-newc="${g === 'le' ? 'le' : 'doan'}">＋ Thêm khách</button></span></h2><table class="stack"><thead><tr><th>Tên khách</th><th>Tình trạng</th><th>Phụ trách</th></tr></thead><tbody>${f.map((c) => `<tr class="${late(c) ? 'late' : ''}"><td><a href="#" data-c="${esc(c.id)}"><b>${esc(c.name)}</b></a><div class="sm muted">${esc(c.id)} · ${esc(c.kind || '')}${late(c) ? ' · <span style="color:var(--red);font-weight:700">có việc trễ</span>' : ''}</div></td><td>${stageSel(c)}</td>
      <td>${isBoss() ? `<select data-own="${esc(c.id)}" aria-label="Người phụ trách" style="min-width:8em">${owners.map((o) => `<option ${o === c.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` : esc(c.owner)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Không có khách.</td></tr>'}</tbody></table></div>`; };
  return `<div class="kbar"><label>Loại khách<select data-kseg="1">${[['', 'Tất cả'], ...SEGS].map(([g, l]) => `<option value="${g}" ${(seg || '') === g ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label>Tình trạng<select data-kstsel="1"><option value="">Tất cả tình trạng</option>${stOpts.map((s) => `<option ${S.kst === s.name ? 'selected' : ''}>${esc(s.name)} (${base.filter((c) => c.stage === s.name && (!seg || segOf(c) === seg)).length})</option>`).join('')}</select></label>
      <label class="grow">Tìm<input id="srch" type="search" placeholder="Tên, mã khách, số điện thoại" value="${esc(S.search)}"></label><button class="btn ghost" data-addtask="">＋ Thêm việc</button></div>
    ${segs.map(sec).join('')}`;
};

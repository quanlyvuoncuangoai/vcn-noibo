/* ===== 25/12: cột số điện thoại ở ô Khách mới phụ trách và Cần liên hệ hôm nay ===== */
const ZG_TILES = ['mnew', 'lienhe'];
// Một ô có thể ghi nhiều số ("0901… | 0274…"); Sheets hay rụng số 0 đầu của số di động
function zgPhones(raw) { return (String(raw || '').match(/\+?\d[\d .-]{7,}\d/g) || []).map((s) => { let n = s.replace(/[^\d+]/g, ''); if (/^[35789]\d{8}$/.test(n)) n = '0' + n; return n; }); }
function zgPhoneCell(c) { const raw = String(c.phone || '').trim(), ps = [...new Set(zgPhones(raw))];
  return `<span class="zgph xstop">${ps.length ? ps.map((n) => `<a href="tel:${esc(n)}" title="Bấm để gọi">📞 ${esc(n.replace(/^(\d{4})(\d{3})(\d{3,4})$/, '$1 $2 $3'))}</a>`).join('') : raw ? esc(raw) : '<span class="muted">Chưa có số</span>'}</span>`; }
{ const _li = itemLi; itemLi = (x) => { const h = _li(x); if (x[0] !== 'c' || S.view !== 'homnay' || !ZG_TILES.includes(S.tile)) return h;
  return h.replace('</div></div>', () => '</div></div>' + zgPhoneCell(x[1])); }; }

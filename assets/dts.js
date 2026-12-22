// Trang Đào tạo Sale viết theo kho dữ liệu của Artifact (claude.use). Ở noibo thì nối vào dao-tao-sale-api.php.
(() => {
  const V = window.VCN, API = 'dao-tao-sale-api.php?a=', D = { bai: {}, duyet: {}, ten: {} }, L = [];
  let got = false;
  const fire = () => L.forEach((f) => f());
  const load = async () => {
    const r = await fetch(API + 'get', { credentials: 'same-origin' });
    if (r.status === 401) { (window.top || window).location.href = './#daotaosale'; return; }
    const j = await r.json();
    if (j.ok) { D.bai = j.bai; D.duyet = j.duyet; D.ten = j.ten; got = true; fire(); }
  };
  const send = async (a, b) => {
    const r = await fetch(API + a, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF': V.csrf }, body: JSON.stringify(b) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error);
  };
  const snap = (c, id) => ({ id, exists: !!D[c][id], data: () => D[c][id], metadata: { fromCache: false } });
  const on = (g) => { L.push(g); if (got) g(); };
  const db = {
    doc(p) { const [c, id] = p.split('/'); return { onSnapshot(f) { on(() => f(snap(c, id))); }, async set(v) { await send(c, c === 'duyet' ? { ...v, id } : v); D[c][id] = JSON.parse(JSON.stringify(v)); fire(); } }; },
    collection(c) { return { onSnapshot(f) { on(() => f({ docs: Object.keys(D[c]).map((id) => snap(c, id)) })); } }; },
  };
  const user = { id: async () => V.uid, canEdit: async () => V.admin, profiles: async () => Object.fromEntries(Object.entries(D.ten).map(([k, name]) => [k, { name }])) };
  window.claude = { use: async (n) => (n === 'db' ? db : user) };
  load().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load().catch(() => {}); });
})();

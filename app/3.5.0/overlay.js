let cfg = null, ovm = '', game = null, info = {}; const boxes = new Map();
function draw() {
  if (!cfg) return; const demo = ovm && !game, g = game || (ovm ? DEMO() : null), inf = demo ? { ...DEMO_INFO, ...Object.fromEntries(Object.entries(info).filter(([, v]) => v)) } : info; document.body.classList.toggle('edit', ovm === 'edit');
  for (const [id, w] of Object.entries(WIDGETS)) {
    const s = cfg.w[id] || {}, on = s.on !== false, el = g && on ? drawWidget(id, ovm === 'edit' ? { ...DEMO(), ...(game || {}), demo: true } : g, cfg, ovm === 'edit' ? { ...DEMO_INFO, ...inf } : inf) : null, old = boxes.get(id);
    if (old?.dataset.drag) continue; if (!el) { old?.remove(); boxes.delete(id); continue; }
    const same = el.innerHTML + JSON.stringify([s, cfg.size, cfg.alpha]); if (old && old.same === same) continue; el.same = same; // rien n'a changé : on évite tout clignotement
    el.dataset.id = id; const [x, y] = s.x != null ? [s.x, s.y] : w.pos; el.style.zoom = cfg.size; el.style.opacity = cfg.alpha; old ? old.replaceWith(el) : $('ov').append(el); boxes.set(id, el); place(el, x, y);
  }
}
function place(el, x, y) { const r = el.getBoundingClientRect(), L = Math.min(x * innerWidth, innerWidth - r.width - 4), T = Math.min(y * innerHeight, innerHeight - r.height - 4); el.style.left = Math.max(0, L) / cfg.size + 'px'; el.style.top = Math.max(0, T) / cfg.size + 'px'; }
let grab = null;
addEventListener('pointerdown', e => { const el = e.target.closest?.('.ow'); if (ovm !== 'edit' || !el) return; const r = el.getBoundingClientRect(); grab = { el, dx: e.clientX - r.left, dy: e.clientY - r.top }; el.dataset.drag = 1; e.preventDefault(); });
addEventListener('pointermove', e => { if (grab) place(grab.el, (e.clientX - grab.dx) / innerWidth, (e.clientY - grab.dy) / innerHeight); });
addEventListener('pointerup', () => { if (!grab) return; const { el } = grab, r = el.getBoundingClientRect(), id = el.dataset.id; grab = null; delete el.dataset.drag; cfg.w[id] = { on: true, ...cfg.w[id], x: Math.min(1, Math.max(0, r.left / innerWidth)), y: Math.min(1, Math.max(0, r.top / innerHeight)) }; window.api.ovSet(cfg); });
$('done').onclick = () => window.api.ovMode(''); $('reset').onclick = () => { for (const k in cfg.w) cfg.w[k] = { on: cfg.w[k].on }; window.api.ovSet(cfg); };
const take = s => { cfg = s.cfg; ovm = s.mode; if (!s.live) game = null; draw(); };
window.api.onOv(take); window.api.onGame(d => { game = readGame(d); draw(); }); window.api.onInfo(i => { info = i; draw(); }); onInfo = draw;
(async () => { const d = await window.api.cached(); if (d?.champs) { D = { ...d, live: true }; champs = d.champs.map(c => ({ ...c, lanes: known.get(c.id) || ['M'] })); } info = await window.api.ovInfoGet(); take(await window.api.ovGet()); loadInfo(); cleanMeta(await window.api.meta()); draw(); })();

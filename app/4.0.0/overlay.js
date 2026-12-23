let cfg = null, hud = null, ovm = '', game = null, info = {}; const boxes = new Map(), ORDER = Object.keys(WIDGETS);
function draw() {
  if (!cfg) return; const demo = ovm && !game, g = game || (ovm ? DEMO() : null), dem = DEMO_INFO(), inf = demo ? { ...dem, ...Object.fromEntries(Object.entries(info).filter(([, v]) => v)) } : info; document.body.classList.toggle('edit', ovm === 'edit');
  for (const [id, w] of Object.entries(WIDGETS)) {
    const s = cfg.w[id] || {}, on = isOn(cfg, id), el = g && on ? drawWidget(id, ovm === 'edit' ? { ...DEMO(), ...(game || {}), demo: true } : g, cfg, ovm === 'edit' ? { ...dem, ...inf } : inf) : null, old = boxes.get(id);
    if (old?.dataset.drag) continue; if (!el) { old?.remove(); boxes.delete(id); continue; }
    const same = el.innerHTML + JSON.stringify([s, cfg.w[id + 'b'], cfg.size, cfg.alpha, ovm, hud]); if (old && old.same === same) continue; el.same = same; // rien n'a changé : on évite tout clignotement
    el.dataset.id = id; el.style.order = ORDER.indexOf(id); el.style.opacity = cfg.alpha; old?.remove(); boxes.set(id, el);
    if (w.frame) { const [x, y, wd] = frameOf(id); if (ovm === 'edit') el.append(h('div', { className: 'tip' }, w.frame.tip), h('i', { className: 'grip' })); $('ov').append(el); frame(el, x, y, wd, w.frame.ratio); continue; }
if (w.row) { el.style.opacity = ''; const n = ORDER.indexOf(id); $('stack').insertBefore(el, [...$('stack').children].find(c => ORDER.indexOf(c.dataset.id) > n) || null); continue; }
    el.style.zoom = cfg.size; $('ov').append(el); place(el, ...(s.x != null ? [s.x, s.y] : w.pos));
  }
  const st = $('stack'), b = cfg.w.bloc; st.style.zoom = cfg.size; st.style.opacity = cfg.alpha; st.hidden = !st.childElementCount; if (!st.dataset.drag) place(st, b?.x ?? 8 / innerWidth, b?.y ?? 8 / innerHeight);
}
const frameOf = id => { const s = cfg.w[id] || {}, b = cfg.w[id + 'b'], h = innerHeight; if (s.x != null && b?.x > s.x) return [s.x * innerWidth, s.y * h, (b.x - s.x) * innerWidth]; return hudFrame(id, innerWidth, h + 1, hud); }; // la fenêtre fait 1 pixel de moins que l'écran
const frame = (el, x, y, w, ratio) => { w = Math.min(Math.max(w, 60), innerWidth * .5, innerHeight * .8 * ratio); Object.assign(el.style, { left: Math.min(Math.max(0, x), innerWidth - w) + 'px', top: Math.min(Math.max(0, y), innerHeight - w / ratio) + 'px', width: w + 'px', height: w / ratio + 'px' }); };
function place(el, x, y) { const r = el.getBoundingClientRect(), L = Math.min(x * innerWidth, innerWidth - r.width - 4), T = Math.min(y * innerHeight, innerHeight - r.height - 4); el.style.left = Math.max(0, L) / cfg.size + 'px'; el.style.top = Math.max(0, T) / cfg.size + 'px'; }
let grab = null; const at = (el, x, y) => WIDGETS[el.dataset.id]?.frame ? frame(el, x, y, el.offsetWidth, WIDGETS[el.dataset.id].frame.ratio) : place(el, x / innerWidth, y / innerHeight);
addEventListener('pointerdown', e => { const el = e.target.closest?.('#stack') || e.target.closest?.('.ow'); if (ovm !== 'edit' || !el) return; const r = el.getBoundingClientRect(); grab = { el, dx: e.clientX - r.left, dy: e.clientY - r.top, x: r.left, y: r.top, size: !!e.target.closest('.grip') }; el.dataset.drag = 1; e.preventDefault(); });
addEventListener('pointermove', e => { if (!grab) return; const { el, dx, dy, x, y } = grab; if (grab.size) { const q = WIDGETS[el.dataset.id].frame.ratio; frame(el, x, y, Math.min(Math.max(e.clientX - x, (e.clientY - y) * q), innerWidth - x, (innerHeight - y) * q), q); } else at(el, e.clientX - dx, e.clientY - dy); });
addEventListener('pointerup', () => { if (!grab) return; const { el } = grab, r = el.getBoundingClientRect(), id = el.dataset.id, u = v => Math.min(1, Math.max(0, v)); grab = null; delete el.dataset.drag; cfg.w[id] = { on: true, ...cfg.w[id], x: u(r.left / innerWidth), y: u(r.top / innerHeight) }; if (WIDGETS[id]?.frame) cfg.w[id + 'b'] = { on: true, x: u(r.right / innerWidth), y: u(r.bottom / innerHeight) }; window.api.ovSet(cfg); });
$('done').onclick = () => window.api.ovMode(''); $('reset').onclick = () => { for (const k in cfg.w) cfg.w[k] = { on: cfg.w[k].on }; window.api.ovSet(cfg); };
const take = s => { cfg = migrate(s.cfg); hud = s.hud; ovm = s.mode; if (!s.live) game = null; draw(); };
window.api.onOv(take); window.api.onGame(d => { game = readGame(d); draw(); }); window.api.onInfo(i => { info = i; draw(); }); onInfo = draw;
(async () => { const d = await window.api.cached(); if (d?.champs) { D = { ...d, live: true }; champs = d.champs.map(c => ({ ...c, lanes: known.get(c.id) || ['M'] })); } info = await window.api.ovInfoGet(); take(await window.api.ovGet()); loadInfo().then(draw); draw(); })();

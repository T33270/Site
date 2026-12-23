let cfg = null, ovm = '', game = null, info = {}; const boxes = new Map(), ORDER = Object.keys(WIDGETS);
function draw() {
  if (!cfg) return; const demo = ovm && !game, g = game || (ovm ? DEMO() : null), dem = DEMO_INFO(), inf = demo ? { ...dem, ...Object.fromEntries(Object.entries(info).filter(([, v]) => v)) } : info; document.body.classList.toggle('edit', ovm === 'edit');
  for (const [id, w] of Object.entries(WIDGETS)) {
    const s = cfg.w[id] || {}, on = s.on !== false, el = g && on ? drawWidget(id, ovm === 'edit' ? { ...DEMO(), ...(game || {}), demo: true } : g, cfg, ovm === 'edit' ? { ...dem, ...inf } : inf) : null, old = boxes.get(id);
    if (old?.dataset.drag) continue; if (!el) { old?.remove(); boxes.delete(id); continue; }
    const same = el.innerHTML + JSON.stringify([s, cfg.w[id + 'b'], cfg.size, cfg.alpha, ovm]); if (old && old.same === same) continue; el.same = same; // rien n'a changé : on évite tout clignotement
    el.dataset.id = id; el.style.order = ORDER.indexOf(id); el.style.opacity = cfg.alpha; old?.remove(); boxes.set(id, el);
    if (w.frame) { const [x, y, wd] = frameOf(id); if (ovm === 'edit') el.append(h('div', { className: 'tip' }, w.frame.tip), h('i', { className: 'grip' })); $('ov').append(el); frame(el, x, y, wd, w.frame.ratio); continue; }
    el.style.zoom = cfg.size; const at = s.x != null ? [s.x, s.y] : w.pos; if (at) { $('ov').append(el); place(el, ...at); } else $('stack').append(el); // sans place choisie : la petite colonne en haut à gauche
  }
}
const frameOf = id => { const f = WIDGETS[id].frame, s = cfg.w[id] || {}, b = cfg.w[id + 'b'], h = innerHeight, base = f.w * h * 16 / 9; if (s.x != null && b?.x > s.x) return [s.x * innerWidth, s.y * h, (b.x - s.x) * innerWidth]; // d'origine : calé sur le bord droit ou le centre, quel que soit l'écran
  return [f.pos[0] > .7 ? innerWidth - (1 - f.pos[0]) * h * 16 / 9 : innerWidth / 2 + (f.pos[0] - .5) * h * 16 / 9, f.pos[1] * h, base]; };
const frame = (el, x, y, w, ratio) => { w = Math.min(Math.max(w, 60), innerWidth * .5, innerHeight * .8 * ratio); Object.assign(el.style, { left: Math.min(Math.max(0, x), innerWidth - w) + 'px', top: Math.min(Math.max(0, y), innerHeight - w / ratio) + 'px', width: w + 'px', height: w / ratio + 'px' }); };
function place(el, x, y) { const r = el.getBoundingClientRect(), L = Math.min(x * innerWidth, innerWidth - r.width - 4), T = Math.min(y * innerHeight, innerHeight - r.height - 4); el.style.left = Math.max(0, L) / cfg.size + 'px'; el.style.top = Math.max(0, T) / cfg.size + 'px'; }
let grab = null; const at = (el, x, y) => WIDGETS[el.dataset.id].frame ? frame(el, x, y, el.offsetWidth, WIDGETS[el.dataset.id].frame.ratio) : place(el, x / innerWidth, y / innerHeight);
addEventListener('pointerdown', e => { const el = e.target.closest?.('.ow'); if (ovm !== 'edit' || !el) return; const r = el.getBoundingClientRect(); grab = { el, dx: e.clientX - r.left, dy: e.clientY - r.top, x: r.left, y: r.top, size: !!e.target.closest('.grip') }; el.dataset.drag = 1; if (el.parentNode.id === 'stack') { $('ov').append(el); at(el, r.left, r.top); } e.preventDefault(); });
addEventListener('pointermove', e => { if (!grab) return; const { el, dx, dy, x, y } = grab; if (grab.size) { const q = WIDGETS[el.dataset.id].frame.ratio; frame(el, x, y, Math.min(Math.max(e.clientX - x, (e.clientY - y) * q), innerWidth - x, (innerHeight - y) * q), q); } else at(el, e.clientX - dx, e.clientY - dy); });
addEventListener('pointerup', () => { if (!grab) return; const { el } = grab, r = el.getBoundingClientRect(), id = el.dataset.id, u = v => Math.min(1, Math.max(0, v)); grab = null; delete el.dataset.drag; cfg.w[id] = { on: true, ...cfg.w[id], x: u(r.left / innerWidth), y: u(r.top / innerHeight) }; if (WIDGETS[id].frame) cfg.w[id + 'b'] = { on: true, x: u(r.right / innerWidth), y: u(r.bottom / innerHeight) }; window.api.ovSet(cfg); });
$('done').onclick = () => window.api.ovMode(''); $('reset').onclick = () => { for (const k in cfg.w) cfg.w[k] = { on: cfg.w[k].on }; window.api.ovSet(cfg); };
const take = s => { cfg = migrate(s.cfg); ovm = s.mode; if (!s.live) game = null; draw(); };
window.api.onOv(take); window.api.onGame(d => { game = readGame(d); draw(); }); window.api.onInfo(i => { info = i; draw(); }); onInfo = draw;
(async () => { const d = await window.api.cached(); if (d?.champs) { D = { ...d, live: true }; champs = d.champs.map(c => ({ ...c, lanes: known.get(c.id) || ['M'] })); } info = await window.api.ovInfoGet(); take(await window.api.ovGet()); draw(); })();

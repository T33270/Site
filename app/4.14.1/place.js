// ---- Place du panneau selon l'écran : à côté du client s'il y a la place, plus étroit s'il en manque, sinon un petit onglet. Jamais sur tes alliés ----
const FULL_W = 316, MIN_W = 130, TAB_W = 46; let tight = false, folded = false, opened = false, base = null, want = null, since = 0, tries = 0;
const box = () => ({ x: window.screenX, y: window.screenY, w: window.outerWidth, h: window.outerHeight }), area = () => ({ x: screen.availLeft || 0, y: screen.availTop || 0, w: screen.availWidth, h: screen.availHeight });
const near = (a, b) => a && b && ['x', 'y', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 2);
const clientW = (h, a) => Math.min(a.w, Math.round(h * 16 / 9)); // le client LoL est toujours en 16/9, et le panneau prend sa hauteur
function fitPlan(b, a, { folded, opened }) { // b : l'onglet posé par le lanceur, contre le client. Rend la place à prendre
  const cw = clientW(b.h, a), end = a.x + a.w, onLeft = b.x > a.x + 1 && b.x + TAB_W + 4 + cw <= end + 2 || b.x <= a.x + 1 && Math.abs(a.w - cw - 50) <= 2 && b.x + 50 + cw <= end + 2, onRight = !onLeft && b.x - 4 - cw >= a.x - 2;
  const cx = onLeft ? b.x + TAB_W + 4 : onRight ? b.x - 4 - cw : a.x + Math.max(0, (a.w - cw) / 2), L = cx - a.x, R = end - cx - cw, left = L >= FULL_W + 4 || L >= R, room = Math.floor(left ? L : R) - 4, put = (w, x) => ({ x: Math.round(x), y: b.y, w, h: b.h });
  if (!folded && room >= MIN_W) { const w = Math.min(FULL_W, room); return put(w, left ? cx - 4 - w : cx + cw + 4); }
  if (!folded && opened) return put(FULL_W, cx + cw - FULL_W); // ouvert exprès : du côté des ennemis
  return room >= TAB_W ? put(TAB_W, left ? cx - 4 - TAB_W : cx + cw + 4) : put(TAB_W, end - TAB_W);
}
const covers = (b, a) => b.w > 100 && b.x <= a.x + 1 && clientW(b.h, a) > a.w - 2 * (FULL_W + 4);
function apply(p) { want = p; since = Date.now(); if (p.w > TAB_W) window.resizeTo(p.w, p.h); window.moveTo(p.x, p.y); if (p.w > TAB_W) setTimeout(() => { if (want === p) window.moveTo(p.x, p.y); }, 60); }
function rebase() { base = want = null; since = Date.now(); window.api.panel('wide'); window.api.panel('thin'); } // le lanceur repose l'onglet contre le client
function fit() {
  const b = box(), a = area(); if (!b.w || Date.now() - since < 350) return;
  if (!tight) { if (!folded && covers(b, a)) { tight = true; rebase(); } return; }
  if (near(b, want)) { tries = 0; return; }
  if (b.w <= 100) { base = b; const p = fitPlan(b, a, { folded, opened }); if (near(p, b)) want = p; else if (tries++ < 6) apply(p); return; } // nouvelle position du client
  if (want && tries++ < 6) apply(want); else if (!want) rebase();
}
function fold(on) { folded = on; opened = !on; tries = 0; if (tight) rebase(); else { window.api.panel(on ? 'thin' : 'wide'); since = Date.now(); } }
const isTab = () => window.innerWidth <= 100;
function scaleUp() { const w = window.innerWidth; document.documentElement.style.zoom = w > 100 && w < FULL_W ? Math.max(.8, w / FULL_W) : 1; document.body.classList.toggle('mini', w > 100 && w < 210); document.body.classList.toggle('serre', w > 209 && w < 300); document.body.classList.toggle('bord', w > TAB_W + 4 && w <= 100); }
if (typeof document !== 'undefined' && document.getElementById('p')) { setInterval(fit, 300); addEventListener('resize', () => { scaleUp(); draw(); }); }

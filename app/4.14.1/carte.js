// ---- La mini-carte, retrouvée à l'écran : l'appli compare le coin de l'écran à la carte officielle de Riot, une fois par partie.
// L'image reste en mémoire le temps du calcul : rien n'est enregistré ni envoyé. Sans résultat sûr, on garde le calcul fait avec les réglages de LoL.
let mapFix = null, mapKey = '', mapTry = 0, mapBusy = false, mapNext = 0, tplP = null;
const keyOfMap = h => [screen.width, screen.height, h?.map ?? 1, h?.flip ? 1 : 0].join('|');
const grayOf = d => { const o = new Float32Array(d.data.length / 4); for (let i = 0; i < o.length; i++) o[i] = d.data[i * 4] * .299 + d.data[i * 4 + 1] * .587 + d.data[i * 4 + 2] * .114; return o; };
const canvasOf = (src, sx, sy, sw, sh, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); return c; };
const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height);
function loadTpl() { return tplP ||= (async () => { const r = await fetch(`${DD}/${D.version}/img/map/map11.png`); if (!r.ok) throw new Error('carte ' + r.status); return createImageBitmap(await r.blob()); })().catch(e => { tplP = null; throw e; }); }
async function grabScreen() { // une seule image de l'écran de jeu ; avec plusieurs écrans, l'essai suivant commence par le suivant
  const ids = [0, 1, 2], first = Math.max(0, mapTry - 1) % 3; for (const n of [...ids.slice(first), ...ids.slice(0, first)]) { const id = `screen:${n}:0`; let s; try {
    s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: id, maxWidth: 7680, maxHeight: 4320, maxFrameRate: 5 } } });
    const v = document.createElement('video'); v.muted = true; v.srcObject = s; await v.play(); await new Promise(r => setTimeout(r, 250)); const W = v.videoWidth, H = v.videoHeight; if (!W || Math.abs(W / H - screen.width / screen.height) > .02) continue;
    const c = canvasOf(v, 0, 0, W, H, W, H); return c; } catch {} finally { s?.getTracks().forEach(t => t.stop()); } }
  return null;
}
function likeness(img, w, h, t, n, x0, y0) { // ressemblance entre -1 et 1, sans tenir compte de la luminosité
  let a = 0, b = 0, aa = 0, bb = 0, ab = 0; for (let y = 0; y < n; y++) for (let x = 0, i = (y0 + y) * w + x0, j = y * n; x < n; x++, i++, j++) { const p = img[i], q = t[j]; a += p; b += q; aa += p * p; bb += q * q; ab += p * q; }
  const N = n * n, va = aa - a * a / N, vb = bb - b * b / N; return va > N * 4 && vb > 0 ? (ab - a * b / N) / Math.sqrt(va * vb) : 0;
}
function seek(screenImg, W, H, tpl, flip) { // rend [côté, marge de côté, marge du bas], en parts de la hauteur
  const pass = (S, range, slack) => { const q = Math.round(S * .56), k = H / S, src = Math.round(q * k), g = grayOf(pixels(canvasOf(screenImg, flip ? 0 : W - src, H - src, src, src, q, q))); let best = { v: -1 }, all = [];
    for (const n of range) { if (n + 4 > q) continue; const t = grayOf(pixels(canvasOf(tpl, 0, 0, tpl.width, tpl.height, n, n))), mx = n * .0405, my = n * .043; let top = -1;
      for (let dy = -slack; dy <= slack; dy++) for (let dx = -slack; dx <= slack; dx++) { const m = Math.round(mx + dx), b = Math.round(my + dy); if (m < 0 || b < 0 || m + n > q || b + n > q) continue; const v = likeness(g, q, q, t, n, flip ? m : q - n - m, q - n - b); if (v > top) top = v; if (v > best.v) best = { v, n, m, b }; } all.push([n, top]); }
    return { ...best, all }; };
  const R = (a, b, s) => { const o = []; for (let n = a; n <= b; n += s) o.push(n); return o; };
  const a = pass(270, R(40, 148, 1), 3); if (a.v < .3) return { v: a.v }; const far = Math.max(...a.all.filter(([n]) => Math.abs(n - a.n) > 6).map(x => x[1])); // le meilleur doit sortir du lot
  const b = pass(1080, R(a.n * 4 - 4, a.n * 4 + 4, 1), 6); return { v: b.v, gap: a.v - far, f: [b.n / 1080, b.m / 1080, b.b / 1080] };
}
const goodFix = r => r?.f && r.v >= .4 && r.gap >= .12;
async function findMap(h) { // appelée pendant la partie, quand le parcours est affiché
  const k = keyOfMap(h); if (k !== mapKey) { mapKey = k; mapFix = null; mapTry = 0; mapNext = 0; try { const o = JSON.parse(localStorage.getItem('pentapick-carte') || '{}')[k]; if (Array.isArray(o) && o.length === 3 && o.every(Number.isFinite)) mapFix = o; } catch {} }
  if (mapBusy || mapTry >= 8 || Date.now() < mapNext) return false; mapBusy = true; mapTry++; mapNext = Date.now() + 6000;
  try { const tpl = await loadTpl(), c = await grabScreen(); if (!c) { if (mapTry === 1) window.api.ovNote?.('Mini-carte : écran non lisible, calcul avec les réglages'); return false; }
    const r = seek(c, c.width, c.height, tpl, h?.flip); if (!goodFix(r)) { if (mapTry === 8) window.api.ovNote?.(`Mini-carte : pas trouvée (${r.v.toFixed(2)}), calcul avec les réglages`); return false; }
    mapFix = r.f; mapTry = 99; const u = screen.height, f = hudFrame('jungle', screen.width, u, h, true); window.api.ovNote?.(`Mini-carte trouvée (${r.v.toFixed(2)}) : côté ${Math.round(r.f[0] * u)}, marges ${Math.round(r.f[1] * u)} et ${Math.round(r.f[2] * u)}. Calcul : côté ${Math.round(f[2])}, bas ${Math.round(u - f[1] - f[2])}`);
    try { const o = JSON.parse(localStorage.getItem('pentapick-carte') || '{}'); o[k] = r.f; localStorage.setItem('pentapick-carte', JSON.stringify(Object.fromEntries(Object.entries(o).slice(-12)))); } catch {} return true;
  } catch (e) { if (mapTry === 1) window.api.ovNote?.('Mini-carte : ' + e.message); return false; } finally { mapBusy = false; }
}
const newGameMap = () => { mapTry = 0; mapNext = 0; };

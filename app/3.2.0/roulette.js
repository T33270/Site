const NS = 'http://www.w3.org/2000/svg';
let spinning = false, angle = 0, slots = [];
function el(tag, at, parent) { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); parent?.append(e); return e; }
function fillSlots(p, winner) {
  const N = 20; if (!p.length) return [];
  if (p.length >= N) { const s = shuffle(p.filter(c => c !== winner)).slice(0, winner ? N - 1 : N); if (winner) s.splice(rand(N), 0, winner); return s; }
  const k = Math.ceil(10 / p.length), once = shuffle(p); return Array.from({ length: p.length * k }, (_, i) => once[i % p.length]);
}
function drawWheel() {
  const w = $('wheel'); w.replaceChildren(); const n = slots.length;
  el('circle', { r: 494, fill: INK }, w); el('circle', { r: 470, fill: '#fff' }, w); el('circle', { r: 442, fill: INK }, w);
  if (!n) return;
  const step = 360 / n, half = step / 2 * Math.PI / 180, r = 434, m = Math.min(350 * Math.sin(half) * .97, 66), y = -r + m + 14;
  const cp = el('clipPath', { id: 'med' }, w); el('circle', { cy: y, r: m - 6 }, cp);
  slots.forEach((c, i) => {
    const g = el('g', { transform: `rotate(${i * step})` }, w), x = r * Math.sin(half), yy = -r * Math.cos(half);
    // Deux cases voisines n'ont jamais la même couleur, même quand la roue se referme
    const col = COLORS[n % 5 === 1 && i === n - 1 ? 2 : i % 5];
    el('path', { d: `M0 0L${-x} ${yy}A${r} ${r} 0 0 1 ${x} ${yy}Z`, fill: col }, g);
    el('path', { d: `M0 0L${x * .5} ${-r * Math.cos(half / 2) * .99}L${x} ${yy}Z`, fill: '#fff', opacity: .14 }, g);
    el('circle', { cy: y + 5, r: m, fill: INK, opacity: .25 }, g); el('circle', { cy: y, r: m, fill: '#fff' }, g); el('circle', { cy: y, r: m - 6, fill: '#e9e4ff' }, g);
    const t = el('text', { y: y + 6, 'text-anchor': 'middle', fill: INK, 'font-size': 20, 'font-weight': 800 }, g); t.textContent = c.name.slice(0, 7);
    const im = el('image', { href: icon(c.id), x: -m + 4, y: y - m + 4, width: 2 * m - 8, height: 2 * m - 8, 'clip-path': 'url(#med)', preserveAspectRatio: 'xMidYMid slice' }, g);
    im.addEventListener('load', () => t.remove()); im.addEventListener('error', () => im.remove());
    const l = el('text', { transform: `translate(0 ${y + m + 12}) rotate(90)`, 'dominant-baseline': 'central', fill: INK, 'font-size': c.name.length > 8 ? 18 : 21, 'font-weight': 700 }, g); l.textContent = c.name.length > 11 ? c.name.slice(0, 10) + '…' : c.name;
  });
  for (let i = 0; i < n; i++) el('circle', { transform: `rotate(${(i + .5) * step})`, cy: -456, r: 11, fill: COLORS[i % 5], stroke: INK, 'stroke-width': 5 }, w);
}
const setAngle = a => { angle = a; $('wheel').style.transform = `rotate(${a}deg)`; };
const hubLogo = () => $('hub').innerHTML = logo('#fff');

function roll(picks) {
  R.rolling = new Set(Object.keys(picks)); const c = find(picks[R.me]);
  if (c) startSpin(c); else if (R.me in picks) $('sub').textContent = 'Aucun champion libre pour toi : élargis ta sélection.';
  setTimeout(() => { R.rolling = new Set(); seats(); refresh(); }, ROLL);
}
function startSpin(winner) {
  if (spinning) return; spinning = true;
  const p = pool(); if (!p.includes(winner)) p.push(winner);
  slots = fillSlots(p, winner); drawWheel(); hubLogo(); $('toguide').hidden = true; $('name').textContent = 'Ça tourne !'; $('sub').textContent = '\u00a0';
  new Image().src = splashUrl(winner.id);
  const step = 360 / slots.length, slot = pick(slots.flatMap((c, i) => c === winner ? [i] : []));
  const from = ((angle % 360) + 360) % 360, target = 2520 - slot * step + (rand(1001) / 1000 - .5) * step * .7, dur = calm() ? 600 : 5600, t0 = performance.now();
  let last = Math.floor(from / step + .5), kick = 0, over = false;
  const end = () => { if (over) return; over = true; setAngle(target); $('pointer').style.rotate = '0deg'; landed(winner); };
  setTimeout(end, dur + 60);
  (function frame(now) {
    if (over) return;
    const t = Math.min(Math.max((now - t0) / dur, 0), 1), a = from + (target - from) * (1 - (1 - t) ** 4); setAngle(a);
    const k = Math.floor(a / step + .5); if (k !== last) { last = k; kick = -24; beep(1100, .025, .1, 0, 'square'); }
    kick *= .84; $('pointer').style.rotate = kick + 'deg';
    t < 1 ? requestAnimationFrame(frame) : end();
  })(t0);
}
function showChamp(id) {
  const c = find(id); if (!c) return;
  const s = h('img', { src: splashUrl(id), alt: '' }); s.onerror = () => { s.onerror = () => { if ($('hub').contains(s)) hubLogo(); }; s.src = icon(id); };
  $('toguide').hidden = false; $('toguide').onclick = e => openGuide(id, e);
  $('hub').replaceChildren(s); $('name').textContent = c.name;
  const l = c.lanes.map(x => LANES[x]).join(', '); $('sub').textContent = c.title ? `${c.title[0].toUpperCase()}${c.title.slice(1)} (${l})` : l;
}
function landed(c) {
  spinning = false; state.hist.push(c.id); state.hist = state.hist.slice(-400); addLog(c.id); showChamp(c.id);
  if (!calm()) $('name').animate([{ scale: .6 }, { scale: 1.12, offset: .6 }, { scale: 1 }], 380);
  jingle(); confetti(); count('spin'); refresh();
}
function refresh() {
  const n = pool().length, busy = spinning || R.rolling.size > 0, rr = mine()?.rr ?? 0;
  $('count').textContent = `${n} champion${n > 1 ? 's' : ''} en jeu`;
  $('spin').textContent = R.online ? 'Lancer pour l’équipe' : 'Lancer la roulette';
  $('spin').disabled = busy || !(R.online ? R.players.some(p => p.n || p.pool?.length) : n);
  $('solo').textContent = rr ? `Relancer pour moi (${rr})` : 'Plus de relance'; $('solo').disabled = busy || !n || !rr;
  if (!busy && !n) $('sub').textContent = 'Plus aucun champion en jeu : remets-en ou change de poste.';
  const drawn = new Set(state.norepeat ? state.hist : []);
  for (const b of $('grid').querySelectorAll('.champ')) { const o = off.has(b.dataset.id) || drawn.has(b.dataset.id); b.classList.toggle('off', o); b.setAttribute('aria-pressed', !o); }
  for (const i of $('lanes').querySelectorAll('input')) i.checked = i.value === state.lane;
  sync();
}
function drawGrid() {
  const q = plain($('search').value), list = inLane().filter(c => plain(c.name).includes(q));
  $('grid').replaceChildren(...list.map(c => { const b = h('button', { className: 'champ', title: c.name }, face2(c.id)); b.dataset.id = c.id; b.onclick = () => {
    if (off.has(c.id) || state.norepeat && state.hist.includes(c.id)) { off.delete(c.id); state.hist = state.hist.filter(i => i !== c.id); } else off.add(c.id); changed(); }; return b; }));
  if (!list.length) $('grid').append(h('p', { className: 'hint' }, 'Aucun champion de ce nom à ce poste.'));
}
const resetWheel = () => { if (!spinning) { slots = fillSlots(pool()); drawWheel(); } };
function changed() { save(); refresh(); resetWheel(); }
function setLane(k) { state.lane = k; drawGrid(); changed(); }
function drawLists() {
  $('lists').replaceChildren(...[0, 1, 2].map(i => h('button', { 'aria-pressed': i === state.list, title: 'Chaque liste garde ses propres champions retirés', onclick: () => { save(); state.list = i; off = new Set(state.lists[i]); drawLists(); changed(); } }, `Liste ${i + 1}`)));
}

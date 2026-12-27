const $ = id => document.getElementById(id);
const DD = 'https://ddragon.leagueoflegends.com/cdn';
let saved = {}; try { saved = JSON.parse(localStorage.getItem('pentapick')) || {}; } catch {}
const state = { nick: '', lane: '*', lists: [[], [], []], list: 0, hist: [], norepeat: false, sound: true, pin: false, log: [], tro: [], rank: 'emerald', records: {}, game: null, ask: true, comp: null, ...saved,
  n: { spin: 0, full: 0, impWin: 0, caught: 0, best: 0, build: 0, guide: 0, swap: 0, ...saved.n } };
let off = new Set(state.lists[state.list]);
const save = () => { state.lists[state.list] = [...off]; try { localStorage.setItem('pentapick', JSON.stringify(state)); } catch {} };

const known = new Map(CHAMPIONS.map(c => [c.id, c.lanes])), byClass = { Fighter: 'T', Tank: 'T', Assassin: 'M', Mage: 'M', Marksman: 'A', Support: 'S' };
let D = { version: '16.24.1', items: [], boots: [], spells: [], runes: [], chibi: {}, live: false }, champs = CHAMPIONS.slice();

// Tirage uniforme (rejet des valeurs qui créeraient un biais)
function rand(n) { const lim = Math.floor(2 ** 32 / n) * n, b = new Uint32Array(1); do crypto.getRandomValues(b); while (b[0] >= lim); return b[0] % n; }
const pick = a => a[rand(a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const find = id => champs.find(c => c.id === id);
const nameOf = id => find(id)?.name || id;
const inLane = () => champs.filter(c => state.lane === '*' || c.lanes.includes(state.lane));
const pool = () => { const d = new Set(state.norepeat ? state.hist : []); return inLane().filter(c => !off.has(c.id) && !d.has(c.id)); };
const plain = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();

// Fabrique d'éléments : tout texte passe par textContent
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'html' ? e.innerHTML = v : k.startsWith('--') ? e.style.setProperty(k, v) : k in e ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
}
const icon = id => D.chibi[id] ? `${DD}/${D.version}/img/tft-tactician/${D.chibi[id]}` : `${DD}/${D.version}/img/champion/${id}.png`;
const splashUrl = id => `${DD}/img/champion/centered/${id}_0.jpg`;
function img(src, alt, cls = '') {
  const e = h('img', { src, alt, title: alt, className: cls, draggable: false, loading: 'lazy' });
  e.onerror = () => e.replaceWith(h('i', { title: alt, className: cls + ' noimg' }, alt.slice(0, 6))); return e;
}
const face2 = id => img(icon(id), nameOf(id));

function toast(msg, ...btns) {
  const t = h('div', { className: 'toast' }, h('span', {}, msg)), kill = () => t.remove();
  btns.forEach(([l, f]) => t.append(h('button', { className: 'mid', onclick: () => { kill(); f?.(); } }, l)));
  $('toasts').append(t); setTimeout(kill, btns.length ? 20000 : 4000);
}
let ac;
function beep(f, len, vol, at = 0, type = 'triangle') {
  if (!state.sound) return;
  ac ||= new AudioContext();
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const jingle = () => [523, 659, 784, 1047].forEach((f, i) => beep(f, .3, .16, i * .09));
const pop = () => beep(660, .09, .14);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function confetti() {
  if (calm()) return;
  const box = h('div', { className: 'confetti' }); document.body.append(box);
  for (let i = 0; i < 60; i++) {
    const p = h('b'); p.style.background = COLORS[i % 5]; box.append(p);
    const x = (Math.random() - .5) * innerWidth * .8;
    p.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${x * .8}px,${-180 - Math.random() * 260}px) rotate(300deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${x}px,${innerHeight * .7}px) rotate(900deg)` }],
      { duration: 1500 + Math.random() * 900, easing: 'ease-out', fill: 'forwards' });
  }
  setTimeout(() => box.remove(), 2500);
}
function trophies() {
  for (const [id, name, , ok] of TROPHIES) if (!state.tro.includes(id) && ok(state)) { state.tro.push(id); toast(`Trophée gagné : ${name}`); }
  save();
}
const count = k => { state.n[k]++; trophies(); };
function addLog(id) { state.log.push({ id, t: Date.now(), r: 0 }); state.log = state.log.slice(-200); save(); }

// ---- Navigation ----
const TITLES = { hub: '', roulette: 'Roulette des champions', imp: 'Imposteur', build: 'Build du chaos', meta: 'La méta', theme: 'Équipe à thème', guide: 'Guides', quiz: 'Salle de quiz', stuff: 'Runes et objets', counters: 'Counters', duos: 'Synergies', select: 'Sélection', start: '', tft: 'Teamfight Tactics', overlays: 'Overlays', carnet: 'Historique', profil: 'Profils', bilan: 'Bilan', partie: 'Partie en cours', trophees: 'Trophées' };
let mode = 'hub', onShow = null; const RENDER = {};
function show(m, ev) {
  if (mode === 'quiz' && m !== 'quiz' && !R.online) quizStop();
  if (RENDER[m]) RENDER[m]();
  if (m === mode) return;
  $('s-' + mode).hidden = true; $('s-' + m).hidden = false; mode = m; document.body.dataset.mode = m; $('title').textContent = TITLES[m]; onShow?.(m);
  if (ev?.clientX && !calm()) $('screen').animate([{ clipPath: `circle(0 at ${ev.clientX}px ${ev.clientY}px)` }, { clipPath: `circle(150% at ${ev.clientX}px ${ev.clientY}px)` }], { duration: 420, easing: 'cubic-bezier(.3,0,.2,1)' });
}

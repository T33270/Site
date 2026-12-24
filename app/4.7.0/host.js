// L'arbitre. Hors ligne, il tourne pour toi seul ; dans un salon, il tourne chez le créateur et envoie les résultats aux autres.
const MAX = 5, ROLL = 5700, REROLLS = 2;
const R = { online: false, host: true, me: 'hote', code: '', players: [{ id: 'hote', name: 'Toi', lane: '*', pool: [], off: [], champ: null, rr: REROLLS }], rolling: new Set() };
let busyUntil = 0, offers = new Map(), quiz = null, game = null, impScore = {}, lastReact = {};
const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Joueur';
const who = id => R.players.find(p => p.id === id);
const mine = () => who(R.me);
const seat = id => Math.max(0, R.players.findIndex(p => p.id === id));
function setInfo(p, d) {
  p.name = cleanName(d.name); p.lane = Object.hasOwn(LANES, d.lane) ? d.lane : '*';
  const list = a => Array.isArray(a) ? [...new Set(a.slice(0, 400).filter(okId))] : [];
  p.pool = list(d.pool); p.off = list(d.off);
}
const publicList = () => R.players.map(p => ({ id: p.id, name: p.name, lane: p.lane, champ: p.champ, rr: p.rr, n: p.pool.length, song: p.song || null }));
const cleanSong = s => { const f = x => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, 80); return s && typeof s === 'object' && f(s.title) ? { title: f(s.title), artist: f(s.artist) } : null; };
function pushRoom() { emit({ t: 'room', players: publicList() }); }

// Une équipe sans doublon, à partir de la liste de chacun
function drawFor(entries, kept = []) {
  let best = {}, bestN = -1;
  for (let i = 0; i < 200; i++) {
    const taken = new Set(kept), picks = {}; let n = 0;
    for (const [id, list] of shuffle(entries)) { const free = list.filter(c => !taken.has(c)); picks[id] = free.length ? pick(free) : null; if (picks[id]) { taken.add(picks[id]); n++; } }
    if (n > bestN) { best = picks; bestN = n; }
    if (n === entries.length) break;
  }
  return best;
}
const DRAW = {
  build() {
    if (D.items.length < 6 || D.spells.length < 2) return 'Les objets arrivent des serveurs de Riot. Vérifie ta connexion, puis réessaie.';
    const need = R.players.filter(p => !p.champ), got = drawFor(need.map(p => [p.id, p.pool]), R.players.map(p => p.champ));
    need.forEach(p => p.champ = got[p.id]);
    return { rows: R.players.filter(p => p.champ).map(p => {
      const jungle = p.lane === 'J', smite = 'SummonerSmite', sp = shuffle(D.spells.filter(s => s.id !== smite)).slice(0, 2).map(s => s.id); if (jungle) sp[1] = smite;
      const boots = p.champ !== 'Cassiopeia' && D.boots.length ? [pick(D.boots).id] : [];
      return { id: p.id, champ: p.champ, spells: sp, items: [...boots, ...shuffle(D.items).slice(0, 6 - boots.length).map(i => i.id)], rune: D.runes.length ? pick(D.runes).id : null, max: shuffle(['A', 'Z', 'E']).join('') };
    }) };
  },
  theme() {
    const slots = R.online ? R.players.map(p => [p.id, p.off]) : [1, 2, 3, 4, 5].map(i => ['x' + i, mine().off]);
    for (const th of shuffle(THEMES)) {
      let list, name = th.name;
      if (th.letter) { const L = shuffle([...new Set(champs.map(c => c.name[0]))]).find(l => champs.filter(c => c.name[0] === l).length >= 8); if (!L) continue; list = champs.filter(c => c.name[0] === L); name = `Tout en ${L}`; }
      else list = champs.filter(th.set ? c => th.set.includes(c.id) : th.by);
      const all = list.map(c => c.id), picks = drawFor(slots.map(([id, o]) => [id, all.filter(c => !o.includes(c))]));
      if (Object.values(picks).every(Boolean)) { if (R.online) R.players.forEach(p => p.champ = picks[p.id]); return { name, rows: slots.map(([id]) => ({ id, champ: picks[id] })) }; }
    }
    return 'Trop de champions retirés pour former une équipe à thème.';
  }
};
function handle(from, m) {
  const p = who(from), now = Date.now(); if (!p || !m) return;
  const busy = now < busyUntil;
  if (m.t === 'me') { setInfo(p, m); if (R.online) pushRoom(); }
  else if (m.t === 'song') { if (now - (p.songAt || 0) < 300) return; p.songAt = now; p.song = cleanSong(m.song); if (R.online) pushRoom(); }
  else if (m.t === 'spin' && !busy) {
    const all = !!m.all; if (!all && R.online && p.rr < 1) return;
    const ids = all ? R.players : [p], picks = drawFor(ids.map(q => [q.id, q.pool]), R.players.filter(q => !ids.includes(q)).map(q => q.champ));
    if (!Object.values(picks).some(Boolean)) return;
    ids.forEach(q => { q.champ = picks[q.id]; q.rr = all ? REROLLS : q.rr - 1; });
    busyUntil = now + ROLL + 200; offers.clear(); emit({ t: 'go', picks, players: publicList() });
  } else if (m.t === 'play' && !busy && Object.hasOwn(DRAW, m.mode)) {
    const data = DRAW[m.mode](m.o);
    if (typeof data === 'string') return emit({ t: 'err', msg: data }, from);
    busyUntil = now + 700; emit({ t: 'play', mode: m.mode, data, players: publicList() });
  } else if (m.t === 'react' && Number.isInteger(m.k) && REACTS[m.k] && now - (lastReact[from] || 0) > 700) { lastReact[from] = now; emit({ t: 'react', id: from, k: m.k }); }
  else if (m.t === 'swap' && who(m.to)?.champ && p.champ && m.to !== from && !busy) { offers.set(m.to, from); emit({ t: 'offer', from, name: p.name, give: p.champ, take: who(m.to).champ }, m.to); }
  else if (m.t === 'swapok' && offers.get(from) === m.from && who(m.from) && !busy) {
    const q = who(m.from); offers.delete(from); [p.champ, q.champ] = [q.champ, p.champ]; emit({ t: 'swapped', a: p.id, b: q.id, players: publicList() });
  } else if (m.t === 'quiz-start') quizStart(m.kind);
  else if (m.t === 'quiz-stop') quizStop(R.online ? `${p.name} a arrêté le quiz.` : '');
  else if (m.t === 'answer') quizAnswer(from, m.i);
  else if (m.t.startsWith?.('imp')) impHandle(from, m, p);
}
// ---- Salle de quiz : manches de 10 questions, plus on répond vite plus on marque ----
const Q_TIME = 15000, Q_ROUND = 10; let round = null;
const quizPoints = ms => Math.round((1000 - 700 * Math.min(ms / Q_TIME, 1)) / 10) * 10;
const MIXED_RANGE = ['Gnar', 'Nidalee', 'Jayce', 'Elise', 'Kayle', 'Samira', 'Nilah', 'Rakan', 'Lillia', 'Urgot', 'Graves', 'Kled'];
function quizStart(kind) {
  if (round || !Object.hasOwn(QUIZZES, kind)) return; round = { kind, n: 0, used: [], score: {}, timer: null };
  emit({ t: 'quiz-start', kind }); nextQ();
}
function quizStop(msg) { if (!round) return; clearTimeout(round.timer); clearTimeout(quiz?.timer); round = quiz = null; emit({ t: 'quiz-stop', msg }); }
async function makeQ(r) {
  let kind = r.kind; if (kind === 'mix') { const all = Object.keys(QUIZZES).filter(k => k !== 'mix' && (!r.offline || k === 'lettres')); kind = pick(all.filter(k => k !== r.last)) || 'lettres'; } r.last = kind;
  const fresh = champs.filter(c => !r.used.includes(c.id)), right = pick(fresh.length > 8 ? fresh : champs), others = (n, f = () => true) => shuffle(champs.filter(c => c !== right && f(c))).slice(0, n);
  const champQ = (clue, list) => { const o = shuffle([right, ...(list || others(3))]); return { kind, ...clue, opts: o.map(c => ({ c: c.id })), right: o.indexOf(right) }; };
  r.used.push(right.id);
  if (kind === 'lettres') { const l = [...right.name.toUpperCase().replace(/[^A-ZÀ-Ý]/g, '')]; let s; do s = shuffle(l).join(' '); while (s === l.join(' ')); return champQ({ text: s }); }
  if (!D.live) return null;
  if (kind === 'zoom') return champQ({ pic: right.id, x: 25 + rand(51), y: 15 + rand(45) });
  if (kind === 'titre') return right.title ? champQ({ text: right.title }) : null;
  if (kind === 'intrus') {
    const sure = champs.filter(c => c.range && !MIXED_RANGE.includes(c.id)), far = sure.filter(c => c.range >= 450), near = sure.filter(c => c.range <= 250), odd = rand(2); if (far.length < 3 || near.length < 3) return null;
    const one = pick(odd ? far : near), o = shuffle([one, ...shuffle(odd ? near : far).slice(0, 3)]); return { kind, text: odd ? 'Un seul attaque à distance. Lequel ?' : 'Un seul attaque au corps à corps. Lequel ?', opts: o.map(c => ({ c: c.id })), right: o.indexOf(one) };
  }
  if (kind === 'objet') { if (D.items.length < 4) return null; const o = shuffle(D.items).slice(0, 4), k = rand(4); return { kind, item: o[k].id, opts: o.map(i => ({ l: i.name })), right: k }; }
  const kit = await window.api.kit(right.id); if (!kit) return null;
  const all = [kit.passive, ...kit.spells], k = rand(all.length), s = all[k], ic = [k ? 'spell' : 'passive', s.img];
  if (kind === 'sort') return champQ({ ic, reveal: s.name });
  if (kind === 'touche') { const j = 1 + rand(4); return { kind, ic: ['spell', all[j].img], text: `${all[j].name}, de ${right.name}`, opts: ['A', 'Z', 'E', 'R'].map(l => ({ l })), right: j - 1 }; }
  if (kind === 'desc') { let d = strip(s.desc); for (const w of [right.name, ...right.name.split(/[ .]+/)].filter(w => w.length > 2)) d = d.replaceAll(w, '…'); return champQ({ text: d.slice(0, 320), reveal: s.name }); }
  return null;
}
async function nextQ() {
  const r = round; if (!r) return;
  if (r.n >= Q_ROUND) { round = quiz = null; return emit({ t: 'quiz-over', kind: r.kind, score: r.score }); }
  let q = null; for (let i = 0; i < 4 && !q; i++) { q = await makeQ(r); if (round !== r) return; if (!q && !D.live) r.offline = true; }
  if (!q) return quizStop('Ce quiz a besoin d’Internet pour charger les données de Riot.');
  r.n++; const { right, reveal, ...pub } = q; quiz = { right, reveal, n: q.opts.length, ans: {}, got: {}, t0: Date.now(), done: false, timer: setTimeout(endQuiz, Q_TIME + 400) };
  emit({ t: 'quiz', ...pub, no: r.n, of: Q_ROUND, score: r.score });
}
function quizAnswer(from, i) {
  if (!quiz || quiz.done || from in quiz.ans || !Number.isInteger(i) || i < 0 || i >= quiz.n) return;
  quiz.ans[from] = i; quiz.got[from] = i === quiz.right ? quizPoints(Date.now() - quiz.t0) : 0;
  if (R.players.every(q => q.id in quiz.ans)) endQuiz(); else emit({ t: 'quiz-n', n: Object.keys(quiz.ans).length });
}
function endQuiz() {
  if (!quiz || quiz.done || !round) return; quiz.done = true; clearTimeout(quiz.timer);
  for (const id in quiz.got) round.score[id] = (round.score[id] || 0) + quiz.got[id];
  emit({ t: 'quiz-end', right: quiz.right, reveal: quiz.reveal, ans: quiz.ans, got: quiz.got, score: round.score }); round.timer = setTimeout(nextQ, 3500);
}
// ---- Imposteur ----
function impHandle(from, m, p) {
  if (m.t === 'imp-start' && !game) {
    if (R.players.length < 3) return emit({ t: 'err', msg: 'Il faut au moins 3 joueurs dans le salon.' }, from);
    const imp = pick(R.players).id, q = shuffle(QUIRKS), s = shuffle(SABOTAGE).slice(0, 3); game = { phase: 'play', imp, roles: {}, votes: {}, done: {} };
    R.players.forEach((x, i) => { const missions = x.id === imp ? s : [q[i]]; game.roles[x.id] = { name: x.name, missions }; emit({ t: 'imp', phase: 'play', isImp: x.id === imp, missions }, x.id); });
  } else if (m.t === 'imp-stop' && game) { game = null; emit({ t: 'imp', phase: 'off', msg: `${p.name} a annulé la partie.` }); }
  else if (m.t === 'imp-open' && game?.phase === 'play' && game.roles[from]) { game.phase = 'vote'; emit({ t: 'imp', phase: 'vote', list: Object.entries(game.roles).map(([id, r]) => ({ id, name: r.name })), n: 0 }); }
  else if (m.t === 'imp-vote' && game?.phase === 'vote' && game.roles[from] && !(from in game.votes) && game.roles[m.to] && m.to !== from) {
    game.votes[from] = m.to; game.done[from] = Array.isArray(m.done) ? game.roles[from].missions.map((_, i) => !!m.done[i]) : []; impCheck();
  }
}
function impCheck() {
  const ids = Object.keys(game.roles), n = Object.keys(game.votes).length;
  if (n < ids.length) return emit({ t: 'imp-n', n, total: ids.length });
  const tally = {}; Object.values(game.votes).forEach(v => tally[v] = (tally[v] || 0) + 1);
  const top = Math.max(...Object.values(tally)), caught = tally[game.imp] === top && Object.values(tally).filter(v => v === top).length === 1, pts = {};
  for (const id of ids) {
    const ok = (game.done[id] || []).filter(Boolean).length;
    pts[id] = id === game.imp ? (caught ? 0 : 3) + ok : (caught ? 2 : 0) + (game.votes[id] === game.imp ? 1 : 0) + ok;
    impScore[id] = (impScore[id] || 0) + pts[id];
  }
  emit({ t: 'imp', phase: 'result', imp: game.imp, caught, rows: ids.map(id => ({ id, name: game.roles[id].name, missions: game.roles[id].missions, done: game.done[id] || [], vote: game.roles[game.votes[id]]?.name || '', pts: pts[id], total: impScore[id] })) });
  game = null;
}
function gone(id) {
  if (quiz && !quiz.done && R.players.length && R.players.every(q => q.id in quiz.ans)) endQuiz();
  if (!game?.roles[id]) return;
  const name = game.roles[id].name;
  if (id === game.imp || Object.keys(game.roles).length <= 3) { game = null; emit({ t: 'imp', phase: 'off', msg: `${name} est parti, la partie est annulée.` }); }
  else { delete game.roles[id]; delete game.votes[id]; for (const v in game.votes) if (game.votes[v] === id) delete game.votes[v]; if (game.phase === 'vote') { emit({ t: 'imp', phase: 'vote', list: Object.entries(game.roles).map(([i, r]) => ({ id: i, name: r.name })), revote: Object.keys(game.roles).filter(i => !(i in game.votes)), n: 0 }); impCheck(); } }
}

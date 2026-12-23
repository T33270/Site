// L'arbitre. Hors ligne, il tourne pour toi seul ; dans un salon, il tourne chez le créateur et envoie les résultats aux autres.
const MAX = 5, ROLL = 5700, REROLLS = 2;
const R = { online: false, host: true, me: 'hote', code: '', players: [{ id: 'hote', name: 'Toi', lane: '*', pool: [], off: [], champ: null, rr: REROLLS }], rolling: new Set() };
let busyUntil = 0, offers = new Map(), quiz = null, game = null, score = {}, impScore = {}, lastReact = {};
const okId = s => typeof s === 'string' && /^[A-Za-z0-9]{1,30}$/.test(s);
const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Joueur';
const who = id => R.players.find(p => p.id === id);
const mine = () => who(R.me);
const seat = id => Math.max(0, R.players.findIndex(p => p.id === id));
function setInfo(p, d) {
  p.name = cleanName(d.name); p.lane = Object.hasOwn(LANES, d.lane) ? d.lane : '*';
  const list = a => Array.isArray(a) ? [...new Set(a.slice(0, 400).filter(okId))] : [];
  p.pool = list(d.pool); p.off = list(d.off);
}
const publicList = () => R.players.map(p => ({ id: p.id, name: p.name, lane: p.lane, champ: p.champ, rr: p.rr, n: p.pool.length }));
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
  postes() { const l = shuffle(['T', 'J', 'M', 'A', 'S']), lanes = {}; R.players.forEach((p, i) => lanes[p.id] = l[i]); return { lanes }; },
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
  } else if (m.t === 'quiz') nextQuiz();
  else if (m.t === 'answer' && quiz && !quiz.done && !(from in quiz.ans) && quiz.opts.includes(m.c)) { quiz.ans[from] = m.c; if (R.players.every(q => q.id in quiz.ans)) endQuiz(); else emit({ t: 'quiz-n', n: Object.keys(quiz.ans).length }); }
  else if (m.t.startsWith?.('imp')) impHandle(from, m, p);
}
// ---- Quiz ----
function nextQuiz() {
  if (quiz && !quiz.done) return;
  const opts = shuffle(champs).slice(0, 4).map(c => c.id), right = pick(opts), c = find(right), kinds = ['lettres'];
  if (D.live) kinds.push('image', 'image', 'image'); if (c.title) kinds.push('titre', 'titre');
  const kind = pick(kinds); let clue = null;
  if (kind === 'titre') clue = c.title;
  if (kind === 'lettres') { const l = [...c.name.toUpperCase().replace(/[^A-ZÀ-Ý]/g, '')]; do clue = shuffle(l).join(' '); while (clue === l.join(' ') && l.length > 2); }
  quiz = { opts, right, ans: {}, done: false, timer: setTimeout(endQuiz, 20000) };
  emit({ t: 'quiz', kind, clue, pic: kind === 'image' ? right : null, x: 25 + rand(51), y: 15 + rand(45), opts });
}
function endQuiz() {
  if (!quiz || quiz.done) return; quiz.done = true; clearTimeout(quiz.timer);
  let first = true;
  for (const [id, a] of Object.entries(quiz.ans)) if (a === quiz.right) { score[id] = (score[id] || 0) + (first && R.players.length > 1 ? 2 : 1); first = false; }
  emit({ t: 'quiz-end', right: quiz.right, ans: quiz.ans, score });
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

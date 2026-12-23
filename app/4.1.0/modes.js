const V = {}; let imp = { phase: 'off' }, impTimer = null, qz = null, streak = 0;
const tag = id => { const p = who(id); return h('span', { className: 'tag', '--c': COLORS[seat(id)] }, p ? p.name : ''); };
const btn = (label, fn, cls = 'big') => h('button', { className: cls, onclick: fn }, label);
const play = (m, o) => request({ t: 'play', mode: m, o });
const intro = (art, text, ...b) => h('div', { className: 'intro' }, h('div', { className: 'art', html: ART[art]() }), h('p', {}, text), ...b);
const put = (m, ...k) => $('s-' + m).replaceChildren(...k.flat().filter(x => x != null && x !== false && x !== ''));
function clearViews() { for (const k in V) delete V[k]; imp = { phase: 'off' }; qz = null; streak = 0; clearInterval(impTimer); }

const GAMES = [['roulette', 'Roulette', 'Un champion au hasard, pour toi ou pour toute l’équipe'], ['imp', 'Imposteur', 'L’un de vous sabote la partie, trouvez qui'], ['quiz', 'Salle de quiz', 'Neuf quiz chronométrés. Plus tu réponds vite, plus tu marques.'], ['build', 'Build du chaos', 'Objets, sorts et rune au hasard'], ['theme', 'Équipe à thème', 'Que des yordles, zéro mana…']];
const SERIOUS = [['meta', 'Méta', 'Les S-tier selon ton rang'], ['counters', 'Counters', 'Qui bat qui, et comment jouer contre'], ['stuff', 'Runes et objets', 'Le build de ton champion'], ['guide', 'Guides', 'Combos et sorts à monter'], ['carnet', 'Historique', 'Tes parties et tes progrès']];
const tile = ([m, t, d]) => h('button', { className: 'tile t-' + m, onclick: e => { pop(); show(m, e); } }, h('div', { className: 'art', html: ART[m]() }), h('div', {}, h('strong', {}, t), h('span', {}, d)));
function hub() { $('tiles').replaceChildren(h('div', { className: 'zone' }, h('h2', {}, 'Mini-jeux'), h('div', { className: 'games' }, GAMES.map(tile))), h('div', { className: 'zone' }, h('h2', {}, 'Sérieux'), h('div', { className: 'serious' }, SERIOUS.map(tile)))); }

function onPlay(m) {
  V[m.mode] = m.data; pop();
  if (m.mode === 'build') count('build');
  if (m.mode === 'theme' && R.online) { const r = m.data.rows.find(x => x.id === R.me); if (r) { addLog(r.champ); showChamp(r.champ); } }
  show(m.mode);
}
RENDER.build = () => {
  const d = V.build; if (!d) return put('build', intro('build', 'Un build complet tiré au hasard. L’ordre des objets compte : achète-les de gauche à droite.', btn('Tirer un build', () => play('build'))));
  const get = (l, id) => D[l].find(x => x.id === id), pic = (l, id, u) => { const x = get(l, id); return img(`${DD}/${u(x || {})}`, x?.name || '?'); };
  put('build', h('div', { className: 'rows' }, d.rows.map(r => h('div', { className: 'card build' }, h('div', { className: 'portrait' }, face2(r.champ)),
    h('div', { className: 'who' }, h('strong', {}, nameOf(r.champ)), R.online && tag(r.id)),
    h('div', { className: 'set' }, h('small', {}, 'Invocateur'), h('div', {}, r.spells.map(s => pic('spells', s, () => `${D.version}/img/spell/${s}.png`)))),
    r.rune && h('div', { className: 'set rune' }, h('small', {}, 'Rune'), h('div', {}, pic('runes', r.rune, x => `img/${x.icon}`))),
    h('div', { className: 'set items' }, h('small', {}, 'Objets, dans l’ordre'), h('div', {}, r.items.map(i => pic('items', i, () => `${D.version}/img/item/${i}.png`)).map((e, k) => { const b = D.boots.find(x => x.id === r.items[k]); if (b) e.alt = e.title = b.name; return e; }))),
    h('div', { className: 'set' }, h('small', {}, 'Ordre des sorts'), h('div', { className: 'keys' }, [...r.max].map(k => h('kbd', {}, k))))))),
    h('div', { className: 'go' }, btn('Tirer d’autres builds', () => play('build'))), h('p', { className: 'note' }, 'Si le jeu refuse deux objets ensemble, passe au suivant.'));
};
RENDER.theme = () => {
  const d = V.theme; if (!d) return put('theme', intro('theme', R.online ? 'Un thème pour l’équipe, un champion pour chacun. Les postes choisis ne comptent pas ici.' : 'Un thème et cinq champions qui vont avec.', btn('Tirer un thème', () => play('theme'))));
  put('theme', h('h2', { className: 'shout' }, d.name), h('div', { className: 'team' }, d.rows.map((r, i) => h('div', { className: 'card mate', '--c': COLORS[i] }, h('div', { className: 'portrait' }, face2(r.champ)), h('strong', {}, nameOf(r.champ)), R.online && tag(r.id)))), h('div', { className: 'go' }, btn('Tirer un autre thème', () => play('theme'))));
};
// ---- Méta et guides ----
let metaLane = 'T', guideId = null; const kits = {};
const rankNow = () => META.ranks.find(r => r.k === state.rank) || META.ranks.find(r => r.k === 'emerald') || META.ranks[0];
function laneMeta(l) { const r = rankNow(); if (r.tiers[l]) return [r.tiers[l], r]; const e = META.ranks.find(x => x.tiers[l]); return [e?.tiers[l] || [], e, true]; }
RENDER.meta = () => {
  const [rows, from, other] = laneMeta(metaLane);
  put('meta', h('div', { className: 'ranks', role: 'group', 'aria-label': 'Rang' }, META.ranks.map(r => h('button', { className: 'r-' + r.k, 'aria-pressed': r === rankNow(), onclick: () => { state.rank = r.k; save(); pop(); RENDER.meta(); } }, h('i'), r.label))),
    h('div', { className: 'tabs' }, ['T', 'J', 'M', 'A', 'S'].map(l => h('button', { 'aria-pressed': l === metaLane, onclick: () => { metaLane = l; pop(); RENDER.meta(); } }, LANES[l]))),
    other && h('p', { className: 'warn' }, `Pas encore de chiffres ${LANES[metaLane]} pour ce rang : voici ceux de « ${from?.label} ».`),
    h('div', { className: 'metas' }, ['S+', 'S'].map(t => { const l = rows.filter(r => r[1] === t); return l.length && h('div', { className: 'tier' + (t === 'S' ? ' s' : '') }, h('strong', { className: 'badge' }, t),
      h('div', { className: 'mgrid' }, l.map(([id, , w]) => h('button', { className: 'card mc', title: `Voir le guide de ${nameOf(id)}`, onclick: e => openGuide(id, e) }, h('div', { className: 'portrait' }, face2(id)), h('div', {}, h('strong', {}, nameOf(id)), h('span', {}, `${w.toFixed(1).replace('.', ',')} % de victoires`)))))); }).filter(Boolean)),
    h('p', { className: 'note' }, `Patch ${META.patch}, ${from?.label}. Source : ${from?.source}, relevé le ${new Date(META.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Clique sur un champion pour son guide.`));
};
function openGuide(id, ev) { guideId = id; count('guide'); show('guide', ev); if (mode === 'guide') RENDER.guide(); }
const keys = s => h('div', { className: 'combo' }, s.split(' ').map(t => h('span', {}, t.split('+').flatMap((k, i) => [i ? h('em', {}, '+') : null, k === '.' ? h('kbd', { className: 'aa' }, 'Auto') : h('kbd', { className: 'k' + k[0] }, k[0], k[1] ? h('sub', {}, k[1]) : null)]))));
RENDER.guide = () => {
  const old = $('gsearch'), q = plain(old?.value || ''), focus = document.activeElement === old, top = $('s-guide').querySelector('.glist')?.scrollTop || 0;
  const input = h('input', { type: 'search', id: 'gsearch', placeholder: 'Chercher un champion', 'aria-label': 'Chercher un champion', value: old?.value || '', oninput: () => RENDER.guide() });
  const list = h('div', { className: 'glist' }, champs.filter(c => plain(c.name).includes(q)).map(c => h('button', { className: 'champ' + (c.id === guideId ? ' cur' : ''), title: c.name, onclick: () => openGuide(c.id) }, face2(c.id))));
  put('guide', h('div', { className: 'gside' }, input, list), guideId ? guideCard(guideId) : h('div', { className: 'intro' }, h('div', { className: 'art', html: ART.guide() }), h('p', {}, 'Choisis un champion : ordre des sorts, enchaînements et conseil pour bien débuter.'), mine()?.champ && btn(`Guide de ${nameOf(mine().champ)}`, () => openGuide(mine().champ))));
  list.scrollTop = top; if (focus) { input.focus(); input.setSelectionRange(99, 99); }
};
function guideCard(id) {
  const g = GUIDES[id], c = find(id), kit = kits[id], txt = s => new DOMParser().parseFromString(String(s || ''), 'text/html').body.textContent;
  if (kit === undefined) { kits[id] = null; window.api.kit(id).then(k => { kits[id] = k || undefined; if (k && mode === 'guide' && guideId === id) RENDER.guide(); }); }
  const lanes = ['T', 'J', 'M', 'A', 'S'].flatMap(l => { const r = laneMeta(l)[0].find(x => x[0] === id); return r ? [`${r[1]} ${LANES[l]}`] : []; });
  return h('div', { className: 'guide' }, h('div', { className: 'ghead' }, h('div', { className: 'portrait' }, face2(id)), h('div', {}, h('h2', {}, nameOf(id)), h('span', {}, c?.lanes.map(l => LANES[l]).join(', ') || ''), lanes.map(l => h('span', { className: 'tag', '--c': '#ffc938' }, l))), h('span', { className: 'gbtns' }, btn('Ses counters', e => openCounters(id, e), 'mid'), btn('Runes et objets', e => openStuff(id, e), 'mid'), btn('Voir sur u.gg', () => window.api.ugg(id), 'mid'))),
    g ? [h('div', { className: 'gtop' }, h('div', { className: 'card' }, h('h3', {}, `Monte ton ${g[0][0]} en premier`), h('div', { className: 'combo max' }, [...g[0]].map((k, i) => h('span', {}, i ? h('em', {}, 'puis') : null, h('kbd', { className: 'k' + k }, k)))), h('p', {}, 'Et un point dans R aux niveaux 6, 11 et 16.')), h('div', { className: 'card' }, h('h3', {}, 'À retenir'), h('p', {}, g[3]))),
      h('div', { className: 'card' }, h('h3', {}, 'Échange rapide'), keys(g[1])), h('div', { className: 'card' }, h('h3', {}, 'Combat complet'), keys(g[2]), h('p', { className: 'legend' }, '« Auto » : attaque de base. Un petit 2 ou 3 : relance du même sort.'))] : h('div', { className: 'card' }, h('p', {}, 'Ce champion est trop récent : sa fiche arrive dans une prochaine version. Regarde son build sur u.gg en attendant.')),
    kit && h('div', { className: 'card kit' }, h('h3', {}, 'Ses sorts'), [['P', kit.passive, 'passive'], ...kit.spells.map((s, i) => ['AZER'[i], s, 'spell'])].map(([k, s, d]) => h('div', { className: 'sp' }, img(`${DD}/${D.version}/img/${d}/${s.img}`, s.name), h('kbd', { className: 'k' + k }, k), h('p', {}, h('strong', {}, s.name), ' ', txt(s.desc))))));
}
// ---- Salle de quiz ----
let qTick = null;
const ASK = { zoom: 'Qui est-ce ?', sort: 'À qui appartient ce sort ?', touche: 'Quelle touche ?', desc: 'De quel champion parle-t-on ?', titre: 'Qui porte ce surnom ?', objet: 'Comment s’appelle cet objet ?', intrus: 'Trouve l’intrus', lettres: 'Remets les lettres dans l’ordre' };
function onQuiz(m) {
  if (m.t === 'quiz-start') { qz = { kind: m.kind, score: {}, wait: true }; streak = 0; pop(); show('quiz'); return; }
  if (m.t === 'quiz-stop') { qz = null; clearInterval(qTick); if (m.msg) toast(String(m.msg).slice(0, 120)); }
  else if (m.t === 'quiz') qz = { kind: qz?.kind || 'mix', q: m, score: m.score || {}, t0: Date.now(), n: 0, mine: null, end: null };
  else if (!qz) return;
  else if (m.t === 'quiz-n') { qz.n = m.n; const e = $('qcount'); if (e) e.textContent = `${m.n} réponse${m.n > 1 ? 's' : ''} sur ${R.players.length}`; return; }
  else if (m.t === 'quiz-end') { qz.end = m; qz.score = m.score; const ok = m.ans[R.me] === m.right; streak = ok ? streak + 1 : 0; if (streak > state.n.best) state.n.best = streak; trophies(); if (mode === 'quiz') ok ? jingle() : beep(180, .35, .16, 0, 'sawtooth'); }
  else if (m.t === 'quiz-over') { const me = m.score[R.me] || 0, old = state.records[m.kind] || 0; qz = { over: true, kind: m.kind, score: m.score, best: me > old }; if (me > old) { state.records[m.kind] = me; save(); } if (mode === 'quiz') { jingle(); confetti(); } }
  if (mode === 'quiz') RENDER.quiz();
}
const startQuiz = k => request({ t: 'quiz-start', kind: k });
function answer(i) { if (!qz?.q || qz.mine != null || qz.end || !qz.q.opts[i]) return; qz.mine = i; pop(); request({ t: 'answer', i }); if (!qz.end) RENDER.quiz(); }
addEventListener('keydown', e => { if (mode === 'quiz' && /^[1-4]$/.test(e.key) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) answer(+e.key - 1); });
RENDER.quiz = () => {
  clearInterval(qTick);
  if (!qz) return put('quiz', h('p', { className: 'lead' }, `10 questions, 15 secondes chacune. Réponds vite : de 1 000 points au départ à 300 à la fin.`),
    h('div', { className: 'qmenu' }, Object.entries(QUIZZES).map(([k, [t, d]], i) => h('button', { className: 'qtile' + (k === 'mix' ? ' wide' : ''), '--c': ['#ffc938', '#ff6b5e', '#5cbcff', '#3fd6a6', '#b99bff', '#ff9fc4', '#ff8a6b', '#8f9dff', '#ffe08a'][i], onclick: () => startQuiz(k) }, h('strong', {}, t), h('span', {}, d), h('em', {}, state.records[k] ? `Record : ${fmt(state.records[k])}` : 'Pas encore joué')))),
    R.online ? h('p', { className: 'note' }, 'Le quiz se lance pour tout le salon.') : '');
  const board = () => h('div', { className: 'scores' }, [...R.players].sort((a, b) => (qz.score[b.id] || 0) - (qz.score[a.id] || 0)).map(p => h('div', {}, R.online ? tag(p.id) : h('span', {}, 'Score'), h('strong', {}, fmt(qz.score[p.id])), qz.end?.got[p.id] ? h('b', {}, `+${fmt(qz.end.got[p.id])}`) : null)));
  if (qz.over) { const rank = [...R.players].sort((a, b) => (qz.score[b.id] || 0) - (qz.score[a.id] || 0));
    return put('quiz', h('h2', { className: 'shout' }, R.online ? `${rank[0].name} gagne !` : `${fmt(qz.score[R.me])} points`), qz.best ? h('p', { className: 'tag big-tag', '--c': '#ffc938' }, 'Nouveau record !') : h('p', { className: 'lead' }, `Ton record : ${fmt(state.records[qz.kind])}`),
      R.online ? h('div', { className: 'podium' }, rank.map((p, i) => h('div', { className: 'card', '--c': COLORS[seat(p.id)] }, h('strong', {}, String(i + 1)), tag(p.id), h('span', {}, `${fmt(qz.score[p.id])} points`)))) : '',
      h('div', { className: 'go' }, btn('Rejouer', () => startQuiz(qz.kind)), btn('Autres quiz', () => { qz = null; RENDER.quiz(); }, 'mid'))); }
  if (qz.wait || !qz.q) return put('quiz', h('h2', { className: 'shout' }, QUIZZES[qz.kind]?.[0] || ''), h('p', { className: 'lead' }, 'Prépare-toi…'));
  const q = qz.q, e = qz.end; let clue;
  if (q.pic) { clue = h('div', { className: 'zoom' + (e ? ' full' : '') }); const i = h('img', { src: splashUrl(q.pic), alt: '' }); i.style.transformOrigin = `${q.x}% ${q.y}%`; i.onerror = () => clue.replaceChildren(h('p', {}, 'Image indisponible, tente ta chance !')); clue.append(i); }
  else if (q.item) clue = h('div', { className: 'bigicon' }, img(`${DD}/${D.version}/img/item/${q.item}.png`, '?'));
  else if (q.ic) clue = h('div', { className: 'bigicon' }, img(`${DD}/${D.version}/img/${q.ic[0] === 'passive' ? 'passive' : 'spell'}/${q.ic[1]}`, '?'), q.text || e?.reveal ? h('strong', {}, q.text || e.reveal) : null);
  else clue = h('div', { className: 'clue' + (q.kind === 'desc' ? ' long' : '') }, h('strong', {}, q.text));
  const fill = h('i'), num = h('strong'), left = () => Math.max(0, Q_TIME - (Date.now() - qz.t0));
  let beeped = 9; const tick = () => { const l = left(), s = Math.ceil(l / 1000); num.textContent = qz.mine != null || e ? '' : `${fmt(quizPoints(Q_TIME - l))} points`; fill.parentNode?.classList.toggle('hot', l < 5000); if (s < beeped && s <= 3 && s > 0 && qz.mine == null && !e) { beeped = s; beep(880, .06, .12, 0, 'square'); } };
  const bar = h('div', { className: 'timebar' + (e ? ' off' : '') }, fill);
  if (!e) { fill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: Q_TIME, fill: 'forwards' }).currentTime = Date.now() - qz.t0; qTick = setInterval(tick, 100); }
  put('quiz', h('div', { className: 'qhead' }, h('span', {}, `Question ${q.no} sur ${q.of}`), h('h2', {}, ASK[q.kind] || ''), num), bar, clue,
    h('div', { className: 'answers' + (q.kind === 'touche' ? ' four' : '') }, q.opts.map((o, i) => h('button', { className: 'ans' + (e ? i === e.right ? ' good' : i === qz.mine ? ' bad' : ' dim' : i === qz.mine ? ' sel' : ''), disabled: qz.mine != null || !!e, onclick: () => answer(i) }, o.c && q.kind !== 'zoom' ? h('span', { className: 'portrait' }, face2(o.c)) : null, o.c ? nameOf(o.c) : o.l))),
    board(), h('div', { className: 'qfoot' }, h('span', { id: 'qcount' }, e ? (qz.mine === e.right ? 'Bien joué !' : qz.mine == null ? 'Trop tard !' : 'Raté !') : R.online ? `${qz.n} réponse${qz.n > 1 ? 's' : ''} sur ${R.players.length}` : 'Touches 1 à 4 pour répondre'), btn('Arrêter', () => request({ t: 'quiz-stop' }), 'link')));
  tick();
};
// ---- Imposteur ----
function onImp(m) {
  if (m.t === 'imp-n') { imp.n = m.n; const e = $('icount'); if (e) e.textContent = `${m.n} vote${m.n > 1 ? 's' : ''} sur ${m.total}`; return; }
  if (m.phase === 'off') { imp = { phase: 'off' }; if (m.msg) toast(m.msg); }
  else if (m.phase === 'play') { imp = { ...m, t0: Date.now(), done: [] }; }
  else if (m.phase === 'vote') { const voted = imp.voted && !(m.revote?.includes(R.me)); imp = { ...imp, ...m, voted, sel: null }; }
  else if (m.phase === 'result') { const was = imp.isImp; imp = { ...m }; if (was != null) { if (was && !m.caught) count('impWin'); if (!was && m.caught) count('caught'); if (was !== m.caught) { jingle(); confetti(); } } }
  window.api.ovInfo?.({ mission: m.phase === 'play' ? { imp: !!m.isImp, list: m.missions } : null });
  if (m.phase !== 'off') show('imp'); else if (mode === 'imp') RENDER.imp();
}
RENDER.imp = () => {
  clearInterval(impTimer);
  if (imp.phase === 'off') {
    const n = R.online ? R.players.length : 1, ok = n >= 3;
    return put('imp', h('div', { className: 'split' }, h('div', { className: 'art', html: ART.imp() }), h('div', {}, h('ol', { className: 'rules' }, ['Chacun reçoit un rôle secret. Un seul joueur est l’imposteur.', 'L’imposteur a 3 sabotages à placer. Les autres ont une consigne bizarre, pour brouiller les pistes.', 'Après la partie de LoL, tout le monde vote et les rôles sont révélés.'].map(t => h('li', {}, t))),
      ok ? btn(`Distribuer les rôles (${n} joueurs)`, () => request({ t: 'imp-start' })) : h('p', { className: 'need' }, R.online ? `Encore ${3 - n} joueur${3 - n > 1 ? 's' : ''} à attendre dans le salon.` : 'Crée un salon en bas de l’écran et invite au moins 2 amis.'),
      h('p', { className: 'note' }, 'À jouer entre vous, en partie personnalisée ou en normale à 5. Pas en classée, ni avec des inconnus dans l’équipe.'))));
  }
  if (imp.phase === 'play') {
    const card = h('button', { className: 'secret', 'aria-label': 'Maintenir pour voir ton rôle' }), hide = () => { card.classList.remove('open'); card.replaceChildren(h('div', { className: 'art', html: ART.happy('#fff') }), h('strong', {}, 'Maintiens pour voir ton rôle'), h('span', {}, 'Vérifie que personne ne regarde ton écran.')); };
    const open = () => { card.classList.add('open'); card.replaceChildren(h('strong', { className: imp.isImp ? 'bad' : '' }, imp.isImp ? 'Tu es l’imposteur' : 'Tu es équipier'), h('span', {}, imp.isImp ? 'Tes sabotages :' : 'Ta consigne bizarre :'), h('ul', {}, imp.missions.map(x => h('li', {}, x)))); };
    hide(); card.onpointerdown = open; card.onpointerup = card.onpointerleave = card.onpointercancel = card.onblur = hide; card.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) open(); } }; card.onkeyup = hide;
    const time = h('strong', { className: 'timer' }), tick = () => { const s = Math.floor((Date.now() - imp.t0) / 1000); time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }; tick(); impTimer = setInterval(tick, 1000);
    let sure = false; const vote = btn('Partie finie, on vote', () => { if (sure) request({ t: 'imp-open' }); else { sure = true; vote.textContent = 'Clique encore pour ouvrir le vote'; } });
    return put('imp', h('div', { className: 'split' }, card, h('div', {}, h('p', { className: 'lead' }, 'Partie en cours'), time, h('p', { className: 'note' }, 'Relis ta carte quand tu veux. Elle se cache dès que tu relâches.'), vote, btn('Annuler la partie', () => request({ t: 'imp-stop' }), 'link'))));
  }
  if (imp.phase === 'vote') {
    if (!imp.missions) return put('imp', h('h2', { className: 'shout' }, 'Un vote est en cours'), h('p', { className: 'note' }, 'Tu pourras jouer à la prochaine partie.'));
    if (imp.voted) return put('imp', h('h2', { className: 'shout' }, 'A voté !'), h('p', { className: 'lead', id: 'icount' }, `${imp.n} vote${imp.n > 1 ? 's' : ''} sur ${imp.list.length}`), btn('Annuler la partie', () => request({ t: 'imp-stop' }), 'link'));
    return put('imp', h('h2', { className: 'shout' }, 'Qui est l’imposteur ?'), h('div', { className: 'suspects' }, imp.list.filter(p => p.id !== R.me).map(p => h('button', { className: 'suspect', 'aria-pressed': imp.sel === p.id, '--c': COLORS[seat(p.id)], onclick: () => { imp.sel = p.id; pop(); RENDER.imp(); } }, h('div', { className: 'art', html: ART.happy(COLORS[seat(p.id)]) }), h('strong', {}, p.name)))),
      h('div', { className: 'card did' }, h('strong', {}, imp.isImp ? 'Quels sabotages as-tu réussis ?' : 'As-tu suivi ta consigne ?'), imp.missions.map((x, i) => h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: !!imp.done[i], onchange: e => imp.done[i] = e.target.checked }), x))),
      h('div', { className: 'go' }, h('button', { className: 'big', disabled: !imp.sel, onclick: () => { imp.voted = true; request({ t: 'imp-vote', to: imp.sel, done: [0, 1, 2].map(i => !!imp.done[i]) }); if (imp.phase === 'vote') RENDER.imp(); } }, 'Voter')));
  }
  const im = imp.rows.find(r => r.id === imp.imp);
  put('imp', h('h2', { className: 'shout' }, imp.caught ? `${im.name} est démasqué !` : `${im.name} vous a bien eus !`), h('div', { className: 'rows' }, imp.rows.map(r => h('div', { className: 'card res' + (r.id === imp.imp ? ' isimp' : '') }, h('div', { className: 'who' }, h('strong', {}, r.name), h('span', {}, r.id === imp.imp ? 'Imposteur' : 'Équipier')),
    h('ul', {}, r.missions.map((x, i) => h('li', { className: r.done[i] ? 'ok' : '' }, x + (r.done[i] ? ' Fait.' : '')))), h('span', { className: 'v' }, `A voté ${r.vote}`), h('strong', { className: 'pts' }, `+${r.pts}`), h('span', { className: 'tot' }, `${r.total} au total`)))),
    h('div', { className: 'go' }, btn('Rejouer', () => request({ t: 'imp-start' }))));
};
// ---- Carnet et trophées ----
RENDER.carnet = () => {
  const L = state.log, done = L.filter(l => l.r), w = done.filter(l => l.r === 1).length, by = {};
  done.forEach(l => { (by[l.id] ||= [0, 0])[l.r === 1 ? 0 : 1]++; }); const best = Object.entries(by).filter(([, v]) => v[0]).sort((a, b) => b[1][0] - a[1][0] || a[1][1] - b[1][1])[0];
  if (!L.length) return put('carnet', h('div', { className: 'intro' }, h('div', { className: 'art', html: ART.happy('#5cbcff') }), h('p', {}, 'Tes tirages arrivent ici. Note ensuite si tu as gagné ou perdu.'), btn('Aller à la roulette', e => show('roulette', e))));
  const mark = (l, v) => { l.r = l.r === v ? 0 : v; trophies(); RENDER.carnet(); };
  put('carnet', h('p', { className: 'lead' }, done.length ? `${w} victoire${w > 1 ? 's' : ''} sur ${done.length} partie${done.length > 1 ? 's' : ''} (${Math.round(w / done.length * 100)} %).` + (best ? ` Ton porte-bonheur : ${nameOf(best[0])}.` : '') : 'Note tes parties pour voir tes statistiques.'),
    h('div', { className: 'rows log' }, L.slice(-40).reverse().map(l => h('div', { className: 'card entry' }, h('div', { className: 'portrait' }, face2(l.id)), h('div', { className: 'who' }, h('strong', {}, nameOf(l.id)), h('span', {}, new Date(l.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))),
      h('button', { className: 'mid win', 'aria-pressed': l.r === 1, onclick: () => mark(l, 1) }, 'Gagné'), h('button', { className: 'mid lose', 'aria-pressed': l.r === 2, onclick: () => mark(l, 2) }, 'Perdu')))));
};
RENDER.trophees = () => put('trophees', h('p', { className: 'lead' }, `${state.tro.length} sur ${TROPHIES.length}`), h('div', { className: 'cups' }, TROPHIES.map(([id, n, d]) => { const on = state.tro.includes(id); return h('div', { className: 'cup' + (on ? ' on' : '') }, h('div', { className: 'art', html: ART.cup(on) }), h('div', {}, h('strong', {}, n), h('span', {}, d))); })));

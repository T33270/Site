// Panneau collé au client pendant la sélection des champions
let S = null, tab = '', laneSet = '', msg = '', seen = ''; const key = n => champs.find(c => c.key === n)?.id || null;
const small = (id, k = '') => h('div', { className: 'pt ' + k }, face2(id)), ico = (src, n, k = '') => img(src, n, k), head = (t, sub) => h('h2', {}, t, sub ? h('small', {}, sub) : null);
const vsRow = (x, good) => h('button', { className: 'vr', title: `${nameOf(x.id)} : ${fmt(x.d[1])} parties. ${tipVs(x.id)}`, onclick: () => window.api.openMain('counters', x.id) }, small(x.id), h('span', {}, nameOf(x.id)), bar(x.d[0]), h('b', { className: good ? 'up' : 'down' }, pct(x.d[0])));
function draw() {
  const thin = isTab(); document.body.classList.toggle('thin', thin); if (thin) return $('p').replaceChildren(h('button', { className: 'openit', title: 'Ouvrir Pentapick', onclick: () => fold(false) }, h('i', { html: logo('#fff') }), h('span', {}, 'Pentapick')));
  if (isAram(S)) return drawAram();
  const me = S?.mine.find(p => p.me), id = me && key(me.champ), lane = laneSet || me?.lane || (id && lanesOf(id)[0]) || 'M', foes = (S?.foes || []).map(p => key(p.champ)).filter(Boolean), taken = [...foes, ...(S?.mine || []).filter(p => !p.me).map(p => key(p.champ)), ...(S?.bans || []).map(key)].filter(Boolean);
  const mates = (S?.mine || []).filter(p => !p.me).map(p => key(p.champ)).filter(Boolean);
  const now = `${id || ''}|${S?.step}`; if (now !== seen) { seen = now; tab = S?.step === 'ban' ? 'bans' : id ? 'fiche' : 'picks'; msg = ''; }
  const tabs = [['picks', 'Picks'], ['bans', 'Bans'], ['fiche', id ? nameOf(id) : 'Ma fiche'], ['bot', 'Duos'], ['equipes', 'Équipes']];
  $('p').replaceChildren(h('header', {}, h('i', { html: logo('#fff') }), h('strong', {}, 'Pentapick'), h('button', { title: 'Réduire', 'aria-label': 'Réduire', onclick: () => fold(true) }, '–'), h('button', { title: 'Fermer', 'aria-label': 'Fermer', onclick: () => window.api.panel('close') }, '×')),
    face2face(lane),
    h('nav', { className: 'tabs' }, tabs.map(([k, t]) => h('button', { 'aria-pressed': k === tab, disabled: k === 'fiche' && !id, onclick: () => { tab = k; draw(); } }, t))),
    h('main', {}, ({ picks, bans, fiche, bot, equipes })[tab === 'fiche' && !id ? 'picks' : tab]({ id, lane, foes, taken, mates }).flat().filter(Boolean)), h('footer', {}, CT.patch ? `Duels ${CT.source}, patch ${CT.patch}, Émeraude et plus` : 'Chargement des duels…'));
}
let arMsg = ['', ''];
function arPanel() { // objets et sorts de ton champion
  const id = byKey(S.mine.find(p => p.me)?.champ)?.id, b = arBuild(id, S.aram, S.reco); if (!b) return null; const pic = i => img(`${DD}/${D.version}/img/item/${i}.png`, itemName(i) || '?');
  return [head(`Pour ${nameOf(id)}`, ''), h('div', { className: 'items' }, orderOf(id, b, true).map(pic)), h('div', { className: 'items' }, b.spells ? [...b.spells.map(x => img(`${DD}/${D.version}/img/spell/Summoner${x}.png`, spellName(x)))] : null), canAram() ? h('button', { className: 'go', disabled: !!S.demo, onclick: async () => { arMsg = [id, 'Un instant…']; draw(); arMsg = [id, await sendAram(id, b, true)]; draw(); } }, 'Importer dans LoL') : null, h('p', { className: 'src' }, arMsg[0] === id ? arMsg[1] : b.note)];
}
function drawAram() { // ARAM : le banc classé et ton équipe, sans postes
  const v = versus(S), L = benchOf(S), tip = benchTip(L), src = AR[S.aram], miss = lacks(v.us.map(x => x.id).filter(Boolean)), t = team(v.us.map(x => x.id).filter(Boolean));
  $('p').replaceChildren(h('header', {}, h('i', { html: logo('#fff') }), h('strong', {}, 'Pentapick'), h('button', { title: 'Réduire', 'aria-label': 'Réduire', onclick: () => fold(true) }, '–'), h('button', { title: 'Fermer', 'aria-label': 'Fermer', onclick: () => window.api.panel('close') }, '×')),
    h('section', { className: 'duels' }, h('div', { className: 'hd un' }, h('b', {}, arName(S))), v.us.map(x => h('button', { className: 'rw', disabled: !x.id, title: x.id ? `Guide de ${nameOf(x.id)}` : '', onclick: () => window.api.openMain('guide', x.id) }, h('span', { className: 'hf l un' + (x.id ? '' : ' q') }, x.id ? h('i', { '--p': wide(x.id) }) : null, h('span', {}, x.me ? 'Toi' : '', h('strong', {}, x.id ? nameOf(x.id) : '?'))), h('b', { className: 'aw' }, arWin(x.id, S) ? pct(arWin(x.id, S)) : ''))), t ? h('div', { className: 'vst sm' }, dmgBar(t)) : null),
    h('main', {}, tip ? h('p', { className: 'alert' }, tip) : null, arPanel(), miss.map(([, x]) => h('p', { className: 'tip' }, x)), head('Champions disponibles', L.length > 1 ? '' : 'Aucun pour l’instant'),
      L.map((x, i) => h('button', { className: 'pk' + (i < 3 ? ' top' : ''), onclick: () => window.api.openMain('guide', x.id) }, small(x.id), h('div', {}, h('strong', {}, nameOf(x.id)), h('small', {}, x.fill ? 'Comble ce qui vous manque' : x.me ? 'Ton champion' : '')), x.w ? h('b', { className: x.w >= 50 ? 'up' : 'down' }, pct(x.w)) : null))),
    h('footer', {}, src ? `Victoires en ${arName(S)}, ${src.source}, patch ${src.patch}` : 'Chargement des chiffres ARAM…'));
}
const WHO = { T: 'tops', J: 'junglers', M: 'mids', A: 'ADC', S: 'supports' }, wide = id => `url(${splashUrl(id)})`;
function face2face(lane) { // une ligne par poste : ton équipe à gauche, les ennemis à droite. Un clic choisit le poste
  const v = versus(S), cell = (x, l, side) => h('span', { className: 'hf ' + side + (x.id ? '' : ' q') }, x.id ? h('i', { '--p': wide(x.id) }) : null, h('span', {}, LETTER(l), h('strong', {}, x.id ? nameOf(x.id) : '?')));
  return h('section', { className: 'duels' }, h('div', { className: 'hd' }, h('b', {}, 'Ton équipe'), h('b', {}, 'En face')), ['T', 'J', 'M', 'A', 'S'].map((l, i) => h('button', { className: 'rw', 'aria-pressed': l === lane, title: `Voir les conseils ${LETTER(l)}`, onclick: () => { laneSet = l; draw(); } }, cell(v.us[i], l, 'l'), cell(v.them[i], l, 'r'), v.us[i].me ? h('em', { className: 'moi' }, 'Toi') : null)), vsStats(v, true));
}
const alerts = l => l.map(([, t]) => h('p', { className: 'alert' }, t));
const askRows = (a, n) => [head(askTitle(a)), ...a.list.slice(0, n).map((x, i) => h('button', { className: 'pk' + (i < 3 ? ' top' : ''), title: why(x, a.ally, a.foe), onclick: () => window.api.openMain('counters', x.id) }, small(x.id), h('div', {}, h('strong', {}, nameOf(x.id)), h('small', {}, x.p && x.d ? `${pct(x.d[0])} contre ${nameOf(a.foe)}` : x.p ? `${fmt(x.p.g)} parties` : 'En duel')), h('b', { className: (x.p ? x.p.w : x.d[0]) >= 50 ? 'up' : 'down' }, pct(x.p ? x.p.w : x.d[0]))))];
const teamRows = (a, n) => [head(a.mine ? 'Pour toi, avec ton équipe' : `${WHO[a.lane][0].toUpperCase()}${WHO[a.lane].slice(1)} avec ${nameOf(a.ally)}`), ...a.list.slice(0, n).map((x, i) => h('button', { className: 'pk' + (i < 3 ? ' top' : ''), onclick: () => window.api.openMain('counters', x.id) }, small(x.id), h('div', {}, h('strong', {}, nameOf(x.id)), h('small', {}, `${a.mine ? `avec ${nameOf(x.who)}, ` : ''}${fmt(x.p.g)} parties`)), h('b', { className: x.p.w >= 50 ? 'up' : 'down' }, pct(x.p.w))))];
function bot() { // la bot, puis tes alliés aux autres postes
  if (!S) return [h('p', {}, 'Les conseils arrivent dès que toi ou un allié choisit son champion.')]; const b = botState(S), vs = l => b.them[l] ? answers(b.them[l], l).filter(x => !b.taken.includes(x.id)).sort((x, y) => y.n - x.n).slice(0, 4) : [], sum = [b.ours && ['Vous', b.us.A.id, b.us.S.id, b.ours], b.theirs && ['En face', b.them.A, b.them.S, b.theirs]].filter(Boolean);
  const t = teamState(S, b.asks.map(a => a.lane)), mine = byKey(S.mine.find(p => p.me)?.champ)?.id;
  const out = [...t.with.filter(w => !b.ours || t.lane + w.lane !== 'AS' && t.lane + w.lane !== 'SA').map(w => h('p', { className: 'tip' }, `${duoLine(mine, w.id, w.p)}.`)), ...sum.map(([t, x, y, p]) => h('p', { className: 'tip' }, `${t} : ${duoLine(x, y, p)}.`)), ...b.asks.flatMap(a => askRows(a, 5)), ...t.asks.flatMap(a => teamRows(a, 4)), ...['A', 'S'].flatMap(l => { const r = vs(l); return r.length ? [head(`${l === 'A' ? 'ADC' : 'Supports'} forts contre ${nameOf(b.them[l])}`), ...r.map(x => vsRow(x, true))] : []; })];
  return out.length ? [...out, h('p', { className: 'src' }, `Le grand pourcentage est celui du duo ensemble, ou du duel s’il n’y a pas de partenaire. ${syNote()}`)] : [h('p', {}, 'Les conseils arrivent dès que toi ou un allié choisit son champion.')];
}
function picks({ lane, foes, taken, mates }) {
  const need = lacks(mates), ba = 'AS'.includes(lane) && S ? botState(S).asks.find(a => a.lane === lane) : null, ta = S && !ba ? teamState(S).asks.find(a => a.lane === lane) : null, l = bestPicks(lane, foes, taken, need).slice(0, 9); return [...alerts(need), ...(ba ? askRows(ba, 5) : ta ? teamRows(ta, 5) : []), head(`Meilleurs ${WHO[lane]}`, foes.length ? 'Méta et ennemis visibles' : 'Selon la méta'),
    l.map((x, i) => h('button', { className: 'pk' + (i < 3 ? ' top' : ''), onclick: () => window.api.openMain('counters', x.id) }, small(x.id), h('div', {}, h('strong', {}, nameOf(x.id)), h('small', {}, x.fill ? 'Comble ce qui vous manque' : x.ds.length ? x.ds.slice(0, 2).map(d => `${nameOf(d.id)} ${pct(d.d[0])}`).join(', ') : x.t ? `${pct(x.t[2])} de victoires` : '')), x.t ? h('em', { className: x.t[1] === 'S+' ? 'sp' : '' }, x.t[1]) : null)), l.length ? null : h('p', {}, 'Pas encore de chiffres pour ce poste.')];
}
function bans({ id, lane, taken }) {
  const mine = id ? byPct(matchups(id, lane).filter(x => x.s < 50 && !taken.includes(x.id)).slice(0, 5)) : [], meta = bestPicks(lane, [], [...taken, id]).filter(x => x.t).slice(0, mine.length ? 4 : 8);
  return [mine.length ? [head(`Les pires pour ${nameOf(id)}`), mine.map(x => vsRow(x))].flat() : null, head('Les plus forts du moment', LANES[lane]), meta.map(x => h('button', { className: 'pk', onclick: () => window.api.openMain('counters', x.id) }, small(x.id), h('div', {}, h('strong', {}, nameOf(x.id)), h('small', {}, `${pct(x.t[2])} de victoires`)), h('em', { className: x.t[1] === 'S+' ? 'sp' : '' }, x.t[1])))].flat();
}
function fiche({ id, lane, foes }) {
  const b = buildOf(id, lane), all = matchups(id, lane), t = tierOf(id, lane), vs = foes.map(f => ({ id: f, d: duel(id, f, lane) })).filter(x => x.d), bad = byPct(all.filter(x => x.s < 50).slice(0, vs.length ? 4 : 5)), good = byPct(all.filter(x => x.s > 50).slice(-3), true);
  const rune = (r, k) => { const x = riotInfo?.runes[r], n = x?.name || RUNE_NAMES[r] || ''; return x?.icon ? ico(`${DD}/img/${x.icon}`, n, k) : h('i', { className: 'noimg ' + k, title: n }, n.slice(0, 2)); }, item = i => ico(`${DD}/${D.version}/img/item/${i}.png`, itemName(i) || '?');
  return [h('div', { className: 'me' }, small(id, 'lg'), h('div', {}, h('strong', {}, nameOf(id)), h('small', {}, t ? `${LANES[lane]}, ${pct(t[2])} de victoires` : LANES[lane])), t ? h('em', { className: t[1] === 'S+' ? 'sp' : '' }, t[1]) : null),
    b && FULL.test(msg) && window.api.runesList ? fullBox(id, b, t => { msg = t; draw(); }) : null,
    vs.length ? [head('Contre les ennemis visibles'), vs.map(x => vsRow(x, x.d[0] >= 50)), h('p', { className: 'tip' }, tipVs(vs.slice().sort((a, b) => a.d[0] - b.d[0])[0].id))].flat() : null,
    b ? [head('Runes'), h('div', { className: 'runes' }, rune(b.runes[0], 'key'), b.runes.slice(1, 4).map(r => rune(r, '')), h('u'), b.runes.slice(4).map(r => rune(r, ''))), h('button', { className: 'go', disabled: !!S?.demo, onclick: async () => { msg = 'Un instant…'; draw(); msg = await sendAll(id, b); draw(); } }, 'Tout importer dans LoL'), msg ? h('p', { className: 'tip' }, msg) : null, planOf(id, b, foes).filter(x => ['order', 'sup', 'hot', 'rest'].includes(x.k)).flatMap(x => [head(x.name), h('div', { className: 'items' }, x.items.slice(0, 7).map(item))])].flat() : null,
    bad.length ? [head('Difficile contre'), bad.map(x => vsRow(x))].flat() : null, good.length ? [head('Facile contre'), good.map(x => vsRow(x, true))].flat() : null, !all.length ? h('p', {}, 'Pas encore de duels relevés pour ce champion.') : null].flat();
}
function equipes({ id, foes, mates }) {
  const us = [...mates, id].filter(Boolean), side = (t, l) => { const x = team(l); return x ? [head(t), h('div', { className: 'foes' }, l.map(i => small(i, 'sm'))), dmgBar(x)] : []; }, them = team(foes), miss = lacks(us);
  return [...side('Ton équipe', us), ...(miss.length ? alerts(miss) : us.length >= 3 ? [h('p', { className: 'tip' }, 'Votre équipe est équilibrée.')] : []), ...side('En face', foes), them ? h('p', { className: 'tip' }, armor(them.magic)) : h('p', { className: 'tip' }, 'Les ennemis s’affichent dès que LoL les montre.')];
}
function load(d) { if (!d?.champs) return; D = { ...d, live: true }; champs = d.champs.map(c => ({ ...c, lanes: known.get(c.id) || [...new Set((c.tags || []).map(t => byClass[t]).filter(Boolean))] })); duelMemo.clear(); draw(); }
onInfo = draw; window.api.onCs(s => { autoImport(s, false, t => { const a = S?.mine.find(p => p.me); msg = t; arMsg = [a && key(a.champ), t]; draw(); }); if (!s) { S = null; laneSet = ''; seen = ''; return; } S = s; draw(); });
(async () => { load(await window.api.cached()); S = await window.api.csGet(); if (!champs[0].key) load(await window.api.latest()); draw(); loadInfo(); loadCt().then(draw); loadSy().then(draw); loadEq().then(draw); loadAr().then(draw); window.api.meta().then(m => { cleanMeta(m); draw(); }); })();

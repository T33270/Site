// ---- Bot : duos ADC et support, et réponses à la bot adverse (page Synergies, sélection, panneau) ----
let SY = { patch: '', date: '', list: {} };
function cleanSy(d) {
  try { const list = {}; for (const [a, x] of Object.entries(d.list)) if (okId(a)) { const w = {}; for (const [s, r] of Object.entries(x.with)) if (okId(s) && Array.isArray(r) && r[0] > 30 && r[0] < 75 && r[1] >= 300 && Math.abs(r[2]) <= 12) w[s] = [+r[0], +r[1], +r[2]]; list[a] = { src: String(x.src).slice(0, 30), rank: String(x.rank).slice(0, 30), w }; }
    if (Object.keys(list).length) { SY = { patch: String(d.patch).slice(0, 8), date: String(d.date).slice(0, 10), list }; return true; } } catch {}
}
async function loadSy() {
  try { cleanSy(JSON.parse(localStorage.getItem('pentapick-duos'))); } catch {}
  try { const r = await fetch('https://t33270.github.io/Site/synergies.json?t=' + Date.now()); if (!r.ok) return; const d = await r.json(); if (cleanSy(d)) try { localStorage.setItem('pentapick-duos', JSON.stringify(d)); } catch {} } catch {}
}
const OTHER = { A: 'S', S: 'A' }, BOT = { A: 'ADC', S: 'support' };
// Un duo : % ensemble, parties, bonus de synergie, et note prudente quand il y a peu de parties
const pairOf = (a, s) => { const r = SY.list[a]?.w[s]; return r ? { w: r[0], g: r[1], l: r[2], n: r[0] - r[2] + r[2] * r[1] / (r[1] + 600) } : null; };
const edge = ([w, g]) => (w - 50) * g / (g + 400); // un duel vu peu de fois pèse peu
const duoAny = (x, y) => pairOf(x, y) || pairOf(y, x);
const partners = (id, lane) => { const l = lane === 'S' ? Object.keys(SY.list[id]?.w || {}) : Object.keys(SY.list).filter(a => SY.list[a].w[id]); return l.map(o => ({ id: o, p: lane === 'S' ? pairOf(id, o) : pairOf(o, id) })).filter(x => find(x.id)).sort((a, b) => b.p.n - a.p.n); }; // lane : le poste du partenaire cherché
const isBot = (id, lane) => !!tierOf(id, lane) || find(id)?.lanes.includes(lane) || (lane === 'A' ? !!SY.list[id] : Object.values(SY.list).some(x => x.w[id])); // pas de choix exotiques vus sur quelques parties
const answers = (foe, lane) => matchups(foe, lane).filter(x => x.s < 50 && x.d[1] >= 100 && isBot(x.id, lane)).map(x => ({ id: x.id, d: [100 - x.d[0], x.d[1]], n: 50 - edge(x.d) })); // qui bat ce champion
// Le meilleur choix : avec ton partenaire et contre l'ennemi du même poste. L'un des deux suffit
function botPicks(lane, ally, foe, taken = []) {
  const P = ally ? partners(ally, lane) : [], avg = P.reduce((s, x) => s + x.p.n, 0) / (P.length || 1), ids = new Set([...P.map(x => x.id), ...(foe ? matchups(foe, lane).map(x => x.id) : [])]);
  return [...ids].filter(id => id !== ally && id !== foe && !taken.includes(id) && isBot(id, lane)).map(id => {
    const p = P.find(x => x.id === id)?.p || null, d = foe ? duel(id, foe, lane) : null, t = tierOf(id, lane); if (!p && !d) return null;
    return { id, p, d, n: (p ? p.n - avg : (t ? t[2] - 50 : -.5) - (P.length ? 2.5 : 0)) + (d ? edge(d) : 0) };
  }).filter(Boolean).sort((a, b) => b.n - a.n);
}
function bestDuos(fa, fs, taken = []) { // les duos les plus forts, corrigés par la bot adverse. Une estimation : les vrais 2 contre 2 sont trop rares pour être mesurés
  const out = []; for (const a of Object.keys(SY.list)) for (const s of Object.keys(SY.list[a].w)) { if ([a, s].some(x => x === fa || x === fs || taken.includes(x) || !find(x))) continue; const p = pairOf(a, s); if (p.g < 1000) continue;
    const da = fa ? duel(a, fa, 'A') : null, ds = fs ? duel(s, fs, 'S') : null; if ((fa || fs) && !da && !ds) continue; out.push({ a, s, p, da, ds, n: p.n + (da ? edge(da) : 0) + (ds ? edge(ds) : 0) }); }
  return out.sort((x, y) => y.n - x.n);
}
const why = (x, ally, foe) => [x.p && `${pct(x.p.w)} avec ${nameOf(ally)}`, x.d && `${pct(x.d[0])} contre ${nameOf(foe)}`].filter(Boolean).join(', ');
// Ce que la sélection en cours demande : quels postes de la bot sont encore ouverts, avec qui et contre qui
function botState(s) {
  const v = versus(s), k = n => byKey(n)?.id, us = { A: v.us[3], S: v.us[4] }, them = { A: v.them[3].id, S: v.them[4].id }, me = s.mine.find(p => p.me), taken = [...s.mine.filter(p => !p.me), ...s.foes].map(p => k(p.champ)).concat((s.bans || []).map(k)).filter(Boolean);
  const open = ['A', 'S'].filter(l => !us[l].id || us[l].me && !me?.lock), mine = ['A', 'S'].find(l => us[l].me); if (mine) open.sort((a, b) => (b === mine) - (a === mine)); // ton poste d'abord
  const asks = open.map(l => { const o = us[OTHER[l]], ally = o.id && !(o.me && !me?.lock) ? o.id : null; return { lane: l, ally, foe: them[l], list: ally || them[l] ? botPicks(l, ally, them[l], taken) : [] }; }).filter(x => x.list.length);
  const duo = (a, b) => a && b ? duoAny(a, b) : null; return { us, them, asks, ours: duo(us.A.id, us.S.id), theirs: duo(them.A, them.S), taken };
}
const askTitle = x => `${x.lane === 'A' ? 'ADC' : 'Support'}${x.ally ? ` avec ${nameOf(x.ally)}` : ''}${x.foe ? `${x.ally ? ',' : ''} contre ${nameOf(x.foe)}` : ''}`;
const duoLine = (a, b, p) => `${nameOf(a)} et ${nameOf(b)} : ${pct(p.w)} ensemble`;
const syNote = () => `Duos : lolstats.gg et metabot.gg, patch ${SY.patch}. Duels : ${CT.source}, patch ${CT.patch}.`;
// ---- Page Synergies ----
if (typeof RENDER !== 'undefined' && document.getElementById('s-duos')) {
  let side = 'J', cur = null, fa = null, fs = null, ask = null; const redo = () => RENDER.duos(), PLUR = { T: 'tops', J: 'junglers', M: 'mids', A: 'ADC', S: 'supports' };
  window.openDuos = (id, lane, ev) => { cur = id; side = lanesFor(id).includes(lane) ? lane : firstLane(id); ask = null; show('duos', ev); };
  const sign = l => `${l > 0 ? '+' : l < 0 ? '−' : ''}${Math.abs(l).toFixed(1).replace('.', ',')}`, face = id => h('div', { className: 'portrait' }, face2(id)), go = (id, l) => { cur = id; side = l; ask = null; redo(); };
  const few = g => `${fmt(g)} parties${g < 300 ? ', à prendre avec prudence' : ''}`;
  const row = (x, l) => h('button', { className: 'crow c3', title: `Voir les alliés de ${nameOf(x.id)}`, onclick: () => go(x.id, l) }, face(x.id), h('div', { className: 'cn' }, h('strong', {}, nameOf(x.id)), h('small', {}, `Synergie ${sign(x.p.l)}, ${few(x.p.g)}`)), h('b', { className: x.p.w >= 50 ? 'up' : 'down' }, pct(x.p.w)));
  const drow = x => h('button', { className: 'crow', title: `Voir ${nameOf(x.id)}`, onclick: e => openCounters(x.id, e) }, face(x.id), h('div', { className: 'cn' }, h('strong', {}, nameOf(x.id)), h('small', {}, `${fmt(x.d[1])} parties`)), bar(x.d[0]), h('b', { className: 'up' }, pct(x.d[0])));
  const duoRow = x => h('button', { className: 'duo', title: `Voir les alliés de ${nameOf(x.a)}`, onclick: () => go(x.a, x.la || 'A') }, face(x.a), face(x.s), h('div', { className: 'cn' }, h('strong', {}, `${nameOf(x.a)} et ${nameOf(x.s)}`), h('small', {}, [x.da && `${pct(x.da[0])} contre ${nameOf(fa)}`, x.ds && `${pct(x.ds[0])} contre ${nameOf(fs)}`].filter(Boolean).join(', ') || `${x.la ? `${POSTE[x.la]} et ${POSTE[x.ls].toLowerCase().replace('adc', 'ADC')}, ` : ''}${fmt(x.p.g)} parties`)), h('b', {}, pct(x.p.w)));
  const pool = lane => ask ? champs.filter(c => lane === 'A' ? SY.list[c.id] : Object.values(SY.list).some(x => x.w[c.id])) : champs.filter(c => lanesFor(c.id).includes(lane));
  const mateCard = l => { const good = goodMates(cur, side, l).slice(0, 5), bad = badMates(cur, side, l).slice(0, 2), meta = good.length ? [] : bestPicks(l, [], [cur]).filter(x => x.t).slice(0, 3);
    return h('div', { className: 'card' }, h('h3', {}, `${PLUR[l][0].toUpperCase()}${PLUR[l].slice(1)}`), good.map(x => row(x, l)),
      meta.length ? [h('p', { className: 'note' }, 'Pas encore de duo relevé ici. Les plus forts du moment à ce poste :'), ...meta.map(x => h('button', { className: 'crow c3', onclick: () => go(x.id, l) }, face(x.id), h('div', { className: 'cn' }, h('strong', {}, nameOf(x.id)), h('small', {}, `Rang ${x.t[1]}`)), h('b', {}, pct(x.t[2]))))] : null, bad.length ? [h('h4', {}, 'À éviter ensemble'), ...bad.map(x => row(x, l))] : null); };
  const slot = (lane, id) => h('button', { className: 'fslot' + (ask === lane ? ' on' : ''), 'aria-pressed': ask === lane, onclick: () => { ask = ask === lane ? null : lane; redo(); } }, id ? face(id) : h('div', { className: 'portrait vide' }, '?'), h('span', {}, h('small', {}, `${lane === 'A' ? 'ADC' : 'Support'} en face`), h('strong', {}, id ? nameOf(id) : 'Choisir')));
  const versusCard = () => { const ra = fa ? answers(fa, 'A').sort((a, b) => b.n - a.n).slice(0, 5) : [], rs = fs ? answers(fs, 'S').sort((a, b) => b.n - a.n).slice(0, 5) : [], best = fa || fs ? bestDuos(fa, fs).slice(0, 6) : [], none = id => h('p', {}, `Pas encore assez de duels relevés contre ${nameOf(id)}.`), them = fa && fs && duoAny(fa, fs);
    return [h('div', { className: 'card' }, h('h3', {}, 'Contre la bot adverse'), h('div', { className: 'fslots' }, slot('A', fa), slot('S', fs), fa || fs ? h('button', { className: 'link', onclick: () => { fa = fs = ask = null; redo(); } }, 'Effacer') : null), h('p', { className: 'note' }, ask ? `Clique sur ${ask === 'A' ? 'l’ADC' : 'le support'} d’en face dans la liste à gauche.` : them ? `En face : ${duoLine(fa, fs, them)}.` : 'Indique leur ADC et leur support pour voir quoi jouer contre eux.')),
      best.length ? h('div', { className: 'card' }, h('h3', {}, 'Les duos à jouer contre eux'), h('div', { className: 'duos' }, best.map(duoRow)), h('p', { className: 'note' }, 'Classement estimé : force du duo, puis duel de chaque poste. Le pourcentage à droite est celui du duo en général.')) : null,
      fa || fs ? h('div', { className: 'gtop two' }, fa ? h('div', { className: 'card' }, h('h3', {}, `ADC forts contre ${nameOf(fa)}`), ra.length ? ra.map(drow) : none(fa)) : null, fs ? h('div', { className: 'card' }, h('h3', {}, `Supports forts contre ${nameOf(fs)}`), rs.length ? rs.map(drow) : none(fs)) : null) : null]; };
  RENDER.duos = () => {
    const old = $('dsearch'), q = plain(old?.value || ''), focus = document.activeElement === old, top = $('s-duos').querySelector('.glist')?.scrollTop || 0, gt = $('s-duos').querySelector('.guide')?.scrollTop || 0, lane = ask || side, key = `${cur}|${side}`, same = $('s-duos').dataset.k === key; $('s-duos').dataset.k = key;
    const input = h('input', { type: 'search', id: 'dsearch', placeholder: 'Chercher un champion', 'aria-label': 'Chercher un champion', value: old?.value || '', oninput: redo });
    const pick = c => { if (ask === 'A') { fa = c.id; ask = fs ? null : 'S'; } else if (ask === 'S') { fs = c.id; ask = null; } else { cur = c.id; if (!lanesFor(cur).includes(side)) side = firstLane(cur); } const s = $('dsearch'); if (s) s.value = ''; redo(); };
    const list = h('div', { className: 'glist' }, h('strong', {}, ask ? `Leur ${BOT[ask]}` : q ? 'Tous les postes' : `Tu joues ${POSTE[side].toLowerCase().replace('adc', 'ADC')}`), (q && !ask ? champs : pool(lane)).filter(c => plain(c.name).includes(q)).map(c => h('button', { className: 'champ' + (c.id === (ask === 'A' ? fa : ask === 'S' ? fs : cur) ? ' cur' : ''), title: c.name, onclick: () => pick(c) }, face2(c.id))));
    const tabs = h('div', { className: 'tabs five' }, L5.map(k => h('button', { 'aria-pressed': !ask && side === k, title: `Je joue ${POSTE[k]}`, 'aria-label': `Je joue ${POSTE[k]}`, onclick: () => { side = k; ask = null; if (cur && !lanesFor(cur).includes(k)) cur = null; redo(); } }, { T: 'Top', J: 'Jgl', M: 'Mid', A: 'ADC', S: 'Sup' }[k])));
    const roles = cur ? lanesFor(cur) : [], dream = cur && dreamTeam(cur, side), some = cur && L5.some(l => l !== side && mates(cur, side, l).length);
    const main = cur ? [h('div', { className: 'ghead', '--art': `url(${splashUrl(cur)})` }, face(cur), h('div', {}, h('h2', {}, nameOf(cur)), roles.length > 1 ? h('div', { className: 'tabs' }, roles.map(l => h('button', { 'aria-pressed': l === side, onclick: () => go(cur, l) }, POSTE[l]))) : h('span', {}, POSTE[side])), h('span', { className: 'gbtns' }, btn('Runes et objets', e => openStuff(cur, e), 'mid'), btn('Ses counters', e => openCounters(cur, e), 'mid'))),
      dream && some ? h('div', { className: 'card' }, h('h3', {}, `L’équipe idéale autour de ${nameOf(cur)}`), h('div', { className: 'dream' }, dream.map(x => h('button', { className: x.id === cur ? 'moi' : '', title: `Voir les alliés de ${nameOf(x.id)}`, onclick: () => go(x.id, x.lane) }, face(x.id), h('small', {}, POSTE[x.lane]), h('strong', {}, nameOf(x.id))))), h('p', { className: 'note' }, 'Une estimation : les duos qui marchent le mieux ensemble, avec un tank, du contrôle et des dégâts variés si possible.')) : null,
      h('div', { className: 'gtop two' }, L5.filter(l => l !== side).map(mateCard)),
      h('p', { className: 'note' }, `Le pourcentage : victoires des deux ensemble. La synergie : ce que le duo gagne en plus de la force de chacun. Source : ${eqNote()}.`)] :
      [h('div', { className: 'card' }, h('h3', {}, `Les duos les plus forts, poste ${POSTE[side].toLowerCase().replace('adc', 'ADC')}`), Object.keys(EQ.pairs).length || Object.keys(SY.list).length ? h('div', { className: 'duos' }, topDuos(side).slice(0, 12).map(duoRow)) : h('p', {}, 'Chargement des duos…'), h('p', { className: 'note' }, 'Choisis ton poste puis ton champion à gauche pour voir ses meilleurs alliés à chaque poste.'))];
    put('duos', h('div', { className: 'gside' }, tabs, input, list), h('div', { className: 'guide' }, ...main.filter(Boolean), ...(!cur || 'AS'.includes(side) || fa || fs || ask ? versusCard().filter(Boolean) : [])));
    list.scrollTop = top; if (same) $('s-duos').querySelector('.guide').scrollTop = gt; if (focus) { input.focus(); input.setSelectionRange(99, 99); }
  };
  Promise.all([loadSy(), loadEq()]).then(() => { if (mode === 'duos') redo(); });
}
// Bandeau de la page Sélection : la bot, puis tes alliés aux autres postes
function botRow(s) {
  const b = botState(s), t = teamState(s, b.asks.map(a => a.lane)), chip = (x, a, i) => h('button', { className: 'pk' + (i ? '' : ' top'), title: a.who ? `${pct(x.p.w)} avec ${nameOf(x.who)}, ${fmt(x.p.g)} parties` : why(x, a.ally, a.foe), onclick: e => openCounters(x.id, e) }, img(icon(x.id), ''), h('span', {}, nameOf(x.id), h('b', {}, a.mine ? `${pct(x.p.w)} avec ${nameOf(x.who)}` : x.p ? `${pct(x.p.w)} ensemble` : `${pct(x.d[0])} en duel`)));
  const sum = [b.ours && duoLine(b.us.A.id, b.us.S.id, b.ours), b.theirs && `En face, ${duoLine(b.them.A, b.them.S, b.theirs)}`].filter(Boolean), cols = [...b.asks.map(a => ({ a, t: askTitle(a) })), ...t.asks.map(a => ({ a: { ...a, who: true }, t: teamTitle(a) }))].slice(0, 4);
  if (!cols.length && !sum.length) return null; const n = cols.length; if (n > 2) sum.length = 0; // la place d'abord aux conseils
  return h('div', { className: 'vfoot botr' + (n > 2 ? ' many' : '') }, cols.map(({ a, t }) => h('div', { className: 'bask' }, h('strong', {}, t), h('div', { className: 'bl' }, a.list.slice(0, n === 1 ? 6 : 3).map((x, i) => chip(x, a, i))))), sum.length ? h('p', {}, sum.map(t => h('span', {}, `${t}.`))) : null);
}

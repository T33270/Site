// ---- Runes et objets ----
// Vraies statistiques quand on les a (META.builds). Sinon, une base selon le type de champion, signalée comme telle.
const runePic = (id, big) => { const r = riotInfo?.runes[id] || D.runes.find(x => +x.id === id) || {}, n = r.name || RUNE_NAMES[id] || ''; return h('div', { className: 'rune1' + (big ? ' key' : ''), title: r.tip || n }, r.icon ? img(`${DD}/img/${r.icon}`, n) : h('i', { className: 'noimg' }, n.slice(0, 3)), h('span', {}, n)); };
const spellPic = s => { const id = 'Summoner' + s, n = spellName(s); return h('figure', { title: n }, img(`${DD}/${D.version}/img/spell/${id}.png`, n), h('figcaption', {}, n)); };
function openStuff(id, ev, ar = null) { stuffAr = ar; stuffId = id; stuffLane = 0; show('stuff', ev); if (mode === 'stuff') RENDER.stuff(); }
let stuffAr = null, stuffId = null, stuffLane = 0; onInfo = () => { if (mode === 'stuff') RENDER.stuff(); };
RENDER.stuff = () => {
  loadInfo(); const old = $('ssearch'), q = plain(old?.value || ''), focus = document.activeElement === old, top = $('s-stuff').querySelector('.glist')?.scrollTop || 0, real = META.builds.list;
  const input = h('input', { type: 'search', id: 'ssearch', placeholder: 'Chercher un champion', 'aria-label': 'Chercher un champion', value: old?.value || '', oninput: () => RENDER.stuff() });
  const item = c => h('button', { className: 'champ' + (c.id === stuffId ? ' cur' : ''), title: c.name, onclick: () => openStuff(c.id) }, face2(c.id)), hit = champs.filter(c => plain(c.name).includes(q)), yes = hit.filter(c => real[c.id]), no = hit.filter(c => !real[c.id]);
  const list = h('div', { className: 'glist' }, yes.length ? h('strong', {}, 'Avec statistiques') : null, yes.map(item), no.length ? h('strong', {}, 'Base par type') : null, no.map(item));
  put('stuff', h('div', { className: 'gside' }, input, list), stuffId ? stuffCard(stuffId) : h('div', { className: 'intro' }, h('h2', {}, 'Runes et objets'), h('p', {}, 'Choisis un champion : page de runes, sorts d’invocateur et objets dans l’ordre.'), mine()?.champ && btn(`Équiper ${nameOf(mine().champ)}`, () => openStuff(mine().champ))));
  list.scrollTop = top; if (focus) { input.focus(); input.setSelectionRange(99, 99); }
};
const PLAN_NOTE = { first: 'Les composants de ton premier gros objet, à prendre selon ton or.', rest: 'Seulement des objets qui vont à ton champion. Pendant la sélection, la ligne s’adapte aux ennemis visibles.' };
function planCards(id, b, aram) { // les mêmes lignes que dans la boutique
  const p = planOf(id, b, [], aram), of = k => p.find(x => x.k === k), arrows = l => l.flatMap((e, i) => i ? [h('em', {}, 'puis'), e] : [e]), card = (x, cls = '') => x && h('div', { className: 'card' }, h('h3', {}, x.name), h('div', { className: 'figs' + cls }, cls ? arrows(x.items.map(itemPic)) : x.items.map(i => x.tag?.[i] ? h('div', { className: 'sit' }, itemPic(i), h('small', {}, x.tag[i])) : itemPic(i))), x.note || PLAN_NOTE[x.k] ? h('p', { className: 'note' }, x.note ? `${x.note}. Le premier est celui à prendre en général.` : aram && x.k === 'rest' ? 'Seulement des objets qui vont à ton champion.' : PLAN_NOTE[x.k]) : null), o = of('order');
  const oc = card(o, ' core'); if (o.items.length > o.known + 1) oc.append(h('p', { className: 'note' }, `Ordre relevé pour les ${o.known} premiers gros objets. Les suivants sont les plus joués ensuite.`));
  return [h('div', { className: 'gtop even' }, card(of('start')), card(of('first'))), oc, card(of('sup')), card(of('rest'))];
}
function aramCard(id) { // la fiche ARAM : objets, bottes, sorts
  const b = arBuild(id, stuffAr); if (!b) return h('p', { className: 'warn' }, 'Les chiffres ARAM ne sont pas encore chargés. Vérifie ta connexion, puis relance Pentapick.');
  return [...planCards(id, b, true), h('div', { className: 'card' }, h('h3', {}, 'Sorts d’invocateur'), b.spells ? h('div', { className: 'figs' }, b.spells.map(spellPic)) : h('p', {}, 'Pas encore de chiffres pour ce champion. Pendant la sélection, Pentapick affiche ceux que LoL conseille.')), h('p', { className: 'note' }, b.note)];
}
function stuffCard(id) {
  const c = find(id) || { id, name: id, lanes: ['M'] }, all = META.builds.list[id], b = all?.[Math.min(stuffLane, all.length - 1)], jg = c.lanes[0] === 'J';
  const [who, runes, spells, start, boots, core, next] = b ? ['', b.runes, b.spells, b.start, b.boots, b.core, b.next] : BASES[kindOf(c)];
  const plan = b || { lane: c.lanes[0], start: jg ? [1101] : start, boots, core, next };
  return h('div', { className: 'guide' }, h('div', { className: 'ghead', '--art': `url(${splashUrl(id)})` }, h('div', { className: 'portrait' }, face2(id)), h('div', {}, h('h2', {}, c.name), h('span', {}, b ? LANES[b.lane] : c.lanes.map(l => LANES[l]).join(', '))), h('span', { className: 'gbtns' }, stuffAr ? (canAram() && arBuild(id, stuffAr) ? h('button', { className: 'mid imp', onclick: async e => { const t = e.currentTarget, n = $('impmsg'); t.disabled = true; n.hidden = false; n.textContent = 'Un instant…'; n.textContent = await sendAram(id, arBuild(id, stuffAr), false); t.disabled = false; } }, 'Importer dans LoL') : null) : b && window.api.itemsSet ? h('button', { className: 'mid imp', onclick: async e => { const t = e.currentTarget, n = $('impmsg'); t.disabled = true; n.hidden = false; n.textContent = 'Un instant…'; n.textContent = await sendAll(id, b, false); t.disabled = false; } }, 'Importer dans LoL') : null, btn('Ses counters', e => openCounters(id, e), 'mid'), btn('Son guide', e => openGuide(id, e), 'mid'), btn('Voir sur u.gg', () => window.api.ugg(id), 'mid'))),
    h('p', { className: 'warn', id: 'impmsg', hidden: true }),
    h('div', { className: 'tabs' }, (all || [{ lane: c.lanes[0] }]).map((x, i) => h('button', { 'aria-pressed': !stuffAr && i === Math.min(stuffLane, (all?.length || 1) - 1), onclick: () => { stuffAr = null; stuffLane = i; RENDER.stuff(); } }, LANES[x.lane])), [['aram', 'ARAM'], ['kiwi', 'ARAM du chaos']].map(([k, t]) => h('button', { 'aria-pressed': stuffAr === k, onclick: () => { stuffAr = k; RENDER.stuff(); } }, t))),
    stuffAr ? aramCard(id) : [b ? null : h('p', { className: 'warn' }, `Pas encore de statistiques pour ${c.name}. Voici une base qui convient à la plupart ${who.replace(/^les /, 'des ')}. Pour son build exact, regarde u.gg.`),
    h('div', { className: 'gtop even' }, h('div', { className: 'card' }, h('h3', {}, 'Runes'), h('div', { className: 'runepage' }, h('div', {}, runes.slice(0, 4).map((r, i) => runePic(r, !i))), h('div', {}, h('small', {}, 'Arbre secondaire'), runes.slice(4).map(r => runePic(r))))),
      h('div', { className: 'card' }, h('h3', {}, 'Sorts d’invocateur'), h('div', { className: 'figs' }, (b || !jg ? spells : ['Flash', 'Smite']).map(spellPic)), GUIDES[id] ? [h('h3', {}, 'Sorts à monter'), h('div', { className: 'combo' }, [...GUIDES[id][0]].map((k, i) => h('span', {}, i ? h('em', {}, 'puis') : null, h('kbd', { className: 'k' + k }, k))))] : null)),
    ...planCards(id, plan), (b?.lane || c.lanes[0]) === 'J' || TRAJ.list[id] && !(all || []).some(x => x.lane === 'J') ? trajCard(id) : null,
    b ? h('p', { className: 'note' }, `Patch ${b.patch}, sur ${fmt(b.games)} parties. Source : ${META.builds.source}.`) : null]);
}

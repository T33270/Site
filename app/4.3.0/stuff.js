// ---- Runes et objets ----
// Vraies statistiques quand on les a (META.builds). Sinon, une base selon le type de champion, signalée comme telle.
const runePic = (id, big) => { const r = riotInfo?.runes[id] || D.runes.find(x => +x.id === id) || {}, n = r.name || RUNE_NAMES[id] || ''; return h('div', { className: 'rune1' + (big ? ' key' : ''), title: r.tip || n }, r.icon ? img(`${DD}/img/${r.icon}`, n) : h('i', { className: 'noimg' }, n.slice(0, 3)), h('span', {}, n)); };
const spellPic = s => { const id = 'Summoner' + s, n = D.spells.find(x => x.id === id)?.name || s; return h('figure', { title: n }, img(`${DD}/${D.version}/img/spell/${id}.png`, n), h('figcaption', {}, n)); };
function openStuff(id, ev) { stuffId = id; stuffLane = 0; show('stuff', ev); if (mode === 'stuff') RENDER.stuff(); }
let stuffId = null, stuffLane = 0; onInfo = () => { if (mode === 'stuff') RENDER.stuff(); };
RENDER.stuff = () => {
  loadInfo(); const old = $('ssearch'), q = plain(old?.value || ''), focus = document.activeElement === old, top = $('s-stuff').querySelector('.glist')?.scrollTop || 0, real = META.builds.list;
  const input = h('input', { type: 'search', id: 'ssearch', placeholder: 'Chercher un champion', 'aria-label': 'Chercher un champion', value: old?.value || '', oninput: () => RENDER.stuff() });
  const item = c => h('button', { className: 'champ' + (c.id === stuffId ? ' cur' : ''), title: c.name, onclick: () => openStuff(c.id) }, face2(c.id)), hit = champs.filter(c => plain(c.name).includes(q)), yes = hit.filter(c => real[c.id]), no = hit.filter(c => !real[c.id]);
  const list = h('div', { className: 'glist' }, yes.length ? h('strong', {}, 'Avec statistiques') : null, yes.map(item), no.length ? h('strong', {}, 'Base par type') : null, no.map(item));
  put('stuff', h('div', { className: 'gside' }, input, list), stuffId ? stuffCard(stuffId) : h('div', { className: 'intro' }, h('h2', {}, 'Runes et objets'), h('p', {}, 'Choisis un champion : page de runes, sorts d’invocateur et objets dans l’ordre.'), mine()?.champ && btn(`Équiper ${nameOf(mine().champ)}`, () => openStuff(mine().champ))));
  list.scrollTop = top; if (focus) { input.focus(); input.setSelectionRange(99, 99); }
};
function stuffCard(id) {
  const c = find(id) || { id, name: id, lanes: ['M'] }, all = META.builds.list[id], b = all?.[Math.min(stuffLane, all.length - 1)], jg = c.lanes[0] === 'J';
  const [who, runes, spells, start, boots, core, next] = b ? ['', b.runes, b.spells, b.start, b.boots, b.core, b.next] : BASES[kindOf(c)];
  const ok = l => l.filter(i => !riotInfo?.items[i]?.gone && (!Object.keys(riotInfo?.items || {}).length || riotInfo.items[i])), arrows = l => l.flatMap((e, i) => i ? [h('em', {}, 'puis'), e] : [e]);
  return h('div', { className: 'guide' }, h('div', { className: 'ghead', '--art': `url(${splashUrl(id)})` }, h('div', { className: 'portrait' }, face2(id)), h('div', {}, h('h2', {}, c.name), h('span', {}, b ? LANES[b.lane] : c.lanes.map(l => LANES[l]).join(', '))), h('span', { className: 'gbtns' }, b && window.api.itemsSet ? h('button', { className: 'mid imp', onclick: async e => { const t = e.currentTarget, n = $('impmsg'); t.disabled = true; n.hidden = false; n.textContent = 'Un instant…'; n.textContent = await sendAll(id, b, false); t.disabled = false; } }, 'Importer dans LoL') : null, btn('Ses counters', e => openCounters(id, e), 'mid'), btn('Son guide', e => openGuide(id, e), 'mid'), btn('Voir sur u.gg', () => window.api.ugg(id), 'mid'))),
    h('p', { className: 'warn', id: 'impmsg', hidden: true }),
    all?.length > 1 ? h('div', { className: 'tabs' }, all.map((x, i) => h('button', { 'aria-pressed': x === b, onclick: () => { stuffLane = i; RENDER.stuff(); } }, LANES[x.lane]))) : null,
    b ? null : h('p', { className: 'warn' }, `Pas encore de statistiques pour ${c.name}. Voici une base qui convient à la plupart ${who.replace(/^les /, 'des ')}. Pour son build exact, regarde u.gg.`),
    h('div', { className: 'gtop even' }, h('div', { className: 'card' }, h('h3', {}, 'Runes'), h('div', { className: 'runepage' }, h('div', {}, runes.slice(0, 4).map((r, i) => runePic(r, !i))), h('div', {}, h('small', {}, 'Arbre secondaire'), runes.slice(4).map(r => runePic(r))))),
      h('div', { className: 'card' }, h('h3', {}, 'Sorts d’invocateur'), h('div', { className: 'figs' }, (b || !jg ? spells : ['Flash', 'Smite']).map(spellPic)), h('h3', {}, 'Au départ'), h('div', { className: 'figs' }, ok(b || !jg ? start : [1101]).map(itemPic)), GUIDES[id] ? [h('h3', {}, 'Sorts à monter'), h('div', { className: 'combo' }, [...GUIDES[id][0]].map((k, i) => h('span', {}, i ? h('em', {}, 'puis') : null, h('kbd', { className: 'k' + k }, k))))] : null)),
    h('div', { className: 'card' }, h('h3', {}, 'Objets, dans l’ordre'), h('div', { className: 'figs core' }, arrows(ok(core).map(itemPic)), h('span', { className: 'bootsbox' }, h('small', {}, 'Bottes'), itemPic(boots)))),
    h('div', { className: 'card' }, h('h3', {}, 'Ensuite, au choix'), h('div', { className: 'figs' }, ok(next).map(itemPic))),
    b ? h('p', { className: 'note' }, `Patch ${b.patch}, sur ${fmt(b.games)} parties. Source : ${META.builds.source}.`) : null);
}

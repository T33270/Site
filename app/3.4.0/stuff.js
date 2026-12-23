// ---- Runes et objets ----
// Vraies statistiques quand on les a (META.builds). Sinon, une base selon le type de champion, signalée comme telle.
const BASES = {
  adc: ['les tireurs', [8008, 8009, 9103, 8017, 8321, 8313], ['Flash', 'Barrier'], [1055, 2003], 3006, [3031, 3085, 3036], [3026, 3072]],
  mage: ['les mages', [8112, 8139, 8140, 8106, 8226, 8210], ['Flash', 'Dot'], [1056, 2003], 3020, [3118, 4645, 3157], [3089, 3135, 3102]],
  apAssassin: ['les assassins de magie', [8112, 8143, 8140, 8106, 8226, 8210], ['Flash', 'Dot'], [1056, 2003], 3020, [3100, 4645, 3157], [3089, 3135]],
  assassin: ['les assassins', [8112, 8143, 8140, 8135, 9111, 8014], ['Flash', 'Dot'], [1055, 2003], 3158, [3142, 6697, 3814], [6676, 3026, 3156]],
  apFighter: ['les combattants de magie', [8010, 9111, 9105, 8014, 8444, 8451], ['Flash', 'Teleport'], [1056, 2003], 3020, [6653, 4633, 3157], [3116, 3089]],
  fighter: ['les combattants', [8010, 9111, 9104, 8014, 8444, 8451], ['Flash', 'Teleport'], [1055, 2003], 3047, [3071, 6333, 3053], [3156, 3026, 3110]],
  tank: ['les tanks', [8437, 8401, 8429, 8451, 8345, 8347], ['Flash', 'Teleport'], [1054, 2003], 3047, [3068, 2502, 3075], [3065, 3143, 2504]],
  engage: ['les supports de contact', [8439, 8463, 8473, 8242, 8345, 8347], ['Flash', 'Dot'], [2003], 3009, [3190, 3109, 3050], [3075, 3110]],
  soin: ['les supports de soutien', [8214, 8226, 8210, 8237, 8473, 8453], ['Flash', 'Heal'], [2003], 3158, [6620, 6617, 3504], [3222, 3107]]
};
const AP = 'Akali Ekko Evelynn Fizz Katarina Kassadin Leblanc Diana Elise Nidalee Sylas Gwen Mordekaiser Rumble Lillia Singed Locke Volibear Shyvana'.split(' ');
const KIND = { Karma: 'soin', Morgana: 'mage', Rakan: 'engage', Ivern: 'soin', Yasuo: 'adc', Yone: 'adc', Tryndamere: 'adc', Teemo: 'mage', Kayle: 'adc', Gangplank: 'fighter', Pyke: 'assassin', Senna: 'adc', Swain: 'mage', Chogath: 'tank', Elise: 'apAssassin', Gragas: 'mage', Galio: 'mage', Shyvana: 'fighter', Volibear: 'tank' };
function kindOf(c) {
  if (KIND[c.id]) return KIND[c.id]; const t = c.tags || [], l = c.lanes[0];
  if (l === 'A') return 'adc'; if (l === 'S') return t[0] === 'Tank' || t[1] === 'Tank' ? 'engage' : t[0] === 'Mage' ? 'mage' : 'soin';
  if (t[0] === 'Marksman') return 'adc'; if (t[0] === 'Mage') return 'mage'; if (t[0] === 'Tank') return 'tank';
  return t[0] === 'Assassin' ? AP.includes(c.id) ? 'apAssassin' : 'assassin' : AP.includes(c.id) ? 'apFighter' : 'fighter';
}
let riotInfo = null, stuffId = null, stuffLane = 0;
async function loadInfo() { // noms français et icônes, chez Riot
  if (riotInfo) return; riotInfo = { runes: {}, items: {} };
  const get = f => fetch(`${DD}/${D.version}/data/fr_FR/${f}.json`).then(r => r.ok ? r.json() : Promise.reject()).catch(() => null), [ru, it] = await Promise.all([get('runesReforged'), get('item')]);
  if (!ru || !it) { const keep = riotInfo; setTimeout(() => { if (riotInfo === keep) riotInfo = null; }, 20000); }
  for (const t of ru || []) for (const s of t.slots) for (const r of s.runes) riotInfo.runes[r.id] = { name: r.name, icon: r.icon, tree: t.name, tip: strip(r.shortDesc) };
  for (const [id, i] of Object.entries(it?.data || {})) riotInfo.items[id] = { name: i.name, gold: i.gold?.total, gone: i.gold?.purchasable === false && !(i.from || []).length && !i.specialRecipe };
  if (mode === 'stuff') RENDER.stuff();
}
const itemName = id => riotInfo?.items[id]?.name || [...D.items, ...D.boots].find(i => +i.id === id)?.name || '';
const itemPic = id => { const n = itemName(id), g = riotInfo?.items[id]?.gold; return h('figure', { title: g ? `${n} (${fmt(g)} or)` : n }, img(`${DD}/${D.version}/img/item/${id}.png`, n || '?'), h('figcaption', {}, n)); };
const runePic = (id, big) => { const r = riotInfo?.runes[id] || D.runes.find(x => +x.id === id) || {}, n = r.name || RUNE_NAMES[id] || ''; return h('div', { className: 'rune1' + (big ? ' key' : ''), title: r.tip || n }, r.icon ? img(`${DD}/img/${r.icon}`, n) : h('i', { className: 'noimg' }, n.slice(0, 3)), h('span', {}, n)); };
const spellPic = s => { const id = 'Summoner' + s, n = D.spells.find(x => x.id === id)?.name || s; return h('figure', { title: n }, img(`${DD}/${D.version}/img/spell/${id}.png`, n), h('figcaption', {}, n)); };
function openStuff(id, ev) { stuffId = id; stuffLane = 0; show('stuff', ev); if (mode === 'stuff') RENDER.stuff(); }
RENDER.stuff = () => {
  loadInfo(); const old = $('ssearch'), q = plain(old?.value || ''), focus = document.activeElement === old, top = $('s-stuff').querySelector('.glist')?.scrollTop || 0, real = META.builds.list;
  const input = h('input', { type: 'search', id: 'ssearch', placeholder: 'Chercher un champion', 'aria-label': 'Chercher un champion', value: old?.value || '', oninput: () => RENDER.stuff() });
  const item = c => h('button', { className: 'champ' + (c.id === stuffId ? ' cur' : ''), title: c.name, onclick: () => openStuff(c.id) }, face2(c.id)), hit = champs.filter(c => plain(c.name).includes(q)), yes = hit.filter(c => real[c.id]), no = hit.filter(c => !real[c.id]);
  const list = h('div', { className: 'glist' }, yes.length ? h('strong', {}, 'Avec statistiques') : null, yes.map(item), no.length ? h('strong', {}, 'Base par type') : null, no.map(item));
  put('stuff', h('div', { className: 'gside' }, input, list), stuffId ? stuffCard(stuffId) : h('div', { className: 'intro' }, h('div', { className: 'art', html: ART.stuff() }), h('p', {}, 'Choisis un champion : page de runes, sorts d’invocateur et objets dans l’ordre.'), mine()?.champ && btn(`Équiper ${nameOf(mine().champ)}`, () => openStuff(mine().champ))));
  list.scrollTop = top; if (focus) { input.focus(); input.setSelectionRange(99, 99); }
};
function stuffCard(id) {
  const c = find(id) || { id, name: id, lanes: ['M'] }, all = META.builds.list[id], b = all?.[Math.min(stuffLane, all.length - 1)], jg = c.lanes[0] === 'J';
  const [who, runes, spells, start, boots, core, next] = b ? ['', b.runes, b.spells, b.start, b.boots, b.core, b.next] : BASES[kindOf(c)];
  const ok = l => l.filter(i => !riotInfo?.items[i]?.gone && (!Object.keys(riotInfo?.items || {}).length || riotInfo.items[i])), arrows = l => l.flatMap((e, i) => i ? [h('em', {}, 'puis'), e] : [e]);
  return h('div', { className: 'guide' }, h('div', { className: 'ghead' }, h('div', { className: 'portrait' }, face2(id)), h('div', {}, h('h2', {}, c.name), h('span', {}, b ? LANES[b.lane] : c.lanes.map(l => LANES[l]).join(', '))), h('span', { className: 'gbtns' }, btn('Son guide', e => openGuide(id, e), 'mid'), btn('Voir sur u.gg', () => window.api.ugg(id), 'mid'))),
    all?.length > 1 ? h('div', { className: 'tabs' }, all.map((x, i) => h('button', { 'aria-pressed': x === b, onclick: () => { stuffLane = i; RENDER.stuff(); } }, LANES[x.lane]))) : null,
    b ? null : h('p', { className: 'warn' }, `Pas encore de statistiques pour ${c.name}. Voici une base qui convient à la plupart ${who.replace(/^les /, 'des ')}. Pour son build exact, regarde u.gg.`),
    h('div', { className: 'gtop even' }, h('div', { className: 'card' }, h('h3', {}, 'Runes'), h('div', { className: 'runepage' }, h('div', {}, runes.slice(0, 4).map((r, i) => runePic(r, !i))), h('div', {}, h('small', {}, 'Arbre secondaire'), runes.slice(4).map(r => runePic(r))))),
      h('div', { className: 'card' }, h('h3', {}, 'Sorts d’invocateur'), h('div', { className: 'figs' }, (b || !jg ? spells : ['Flash', 'Smite']).map(spellPic)), h('h3', {}, 'Au départ'), h('div', { className: 'figs' }, ok(b || !jg ? start : [1101]).map(itemPic)), GUIDES[id] ? [h('h3', {}, 'Sorts à monter'), h('div', { className: 'combo' }, [...GUIDES[id][0]].map((k, i) => h('span', {}, i ? h('em', {}, 'puis') : null, h('kbd', { className: 'k' + k }, k))))] : null)),
    h('div', { className: 'card' }, h('h3', {}, 'Objets, dans l’ordre'), h('div', { className: 'figs core' }, arrows(ok(core).map(itemPic)), h('span', { className: 'bootsbox' }, h('small', {}, 'Bottes'), itemPic(boots)))),
    h('div', { className: 'card' }, h('h3', {}, 'Ensuite, au choix'), h('div', { className: 'figs' }, ok(next).map(itemPic))),
    b ? h('p', { className: 'note' }, `Patch ${b.patch}, sur ${fmt(b.games)} parties. Source : ${META.builds.source}.`) : null);
}

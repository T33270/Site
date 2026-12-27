// Partagé entre l'appli et l'overlay
const okId = s => typeof s === 'string' && /^[A-Za-z0-9]{1,30}$/.test(s);
const strip = s => new DOMParser().parseFromString(String(s || ''), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
const fmt = n => (n || 0).toLocaleString('fr-FR');
let onInfo = null;
function cleanMeta(m) { // ne garde que des données bien formées et plus récentes
  try {
    if (!m || m.date < META.date || m.date === META.date && !((m.rev || 0) > (META.rev || 0)) || !/^\d{4}-\d\d-\d\d$/.test(m.date) || !Array.isArray(m.ranks)) return;
    const ranks = m.ranks.slice(0, 8).map(r => { const tiers = {}; for (const l of ['T', 'J', 'M', 'A', 'S']) { const a = (r.tiers[l] || []).filter(x => okId(x[0]) && ['S+', 'S'].includes(x[1]) && x[2] > 30 && x[2] < 70).slice(0, 30); if (a.length) tiers[l] = a; } return { k: String(r.k).replace(/[^a-z]/g, ''), label: String(r.label).slice(0, 30), source: String(r.source).slice(0, 30), tiers }; });
    if (!['T', 'J', 'M', 'A', 'S'].every(l => ranks.some(r => r.tiers[l]))) return;
    const nums = (x, n) => Array.isArray(x) && x.length <= n && x.every(Number.isInteger) ? x : null, list = {};
    for (const [id, all] of Object.entries(m.builds?.list || {})) { // builds : seulement les fiches complètes
      const good = (Array.isArray(all) ? all : []).slice(0, 5).filter(b => Object.hasOwn(LANES, b.lane) && nums(b.runes, 6)?.length === 6 && nums(b.start, 4) && Number.isInteger(b.boots) && nums(b.core, 6)?.length && nums(b.next, 8) && Array.isArray(b.spells) && b.spells.slice(0, 2).every(okId))
        .map(b => ({ lane: b.lane, patch: String(b.patch).slice(0, 8), games: +b.games || 0, runes: b.runes, spells: b.spells.slice(0, 2), start: b.start, boots: b.boots, core: b.core, next: b.next }));
      if (okId(id) && good.length) list[id] = good;
    }
    META = { patch: String(m.patch).slice(0, 8), date: m.date, rev: +m.rev || 0, ranks, builds: Object.keys(list).length ? { source: String(m.builds.source).slice(0, 30), list } : META.builds }; return true;
  } catch {}
}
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
let riotInfo = null;
async function loadInfo() { // noms français et icônes, chez Riot
  if (riotInfo) return; riotInfo = { runes: {}, items: {} };
  const get = f => fetch(`${DD}/${D.version}/data/fr_FR/${f}.json`).then(r => r.ok ? r.json() : Promise.reject()).catch(() => null), [ru, it] = await Promise.all([get('runesReforged'), get('item')]);
  if (!ru || !it) { const keep = riotInfo; setTimeout(() => { if (riotInfo === keep) riotInfo = null; }, 20000); }
  for (const t of ru || []) t.slots.forEach((s, slot) => { for (const r of s.runes) riotInfo.runes[r.id] = { treeId: t.id, slot, name: r.name, icon: r.icon, tree: t.name, tip: strip(r.shortDesc) }; });
  for (const [id, i] of Object.entries(it?.data || {})) riotInfo.items[id] = { name: i.name, gold: i.gold?.total, from: (i.from || []).map(Number), tags: i.tags || [], rift: !!i.maps && !i.maps[12], gone: i.gold?.purchasable === false && !(i.from || []).length && !i.specialRecipe };
  onInfo?.();
}
const spellName = s => ({ Snowball: 'Marque', Mana: 'Clarté' })[s] || D.spells.find(x => x.id === 'Summoner' + s)?.name || s;
const itemName = id => riotInfo?.items[id]?.name || [...D.items, ...D.boots].find(i => +i.id === id)?.name || '';
const itemPic = id => { const n = itemName(id), g = riotInfo?.items[id]?.gold; return h('figure', { title: g ? `${n} (${fmt(g)} or)` : n }, img(`${DD}/${D.version}/img/item/${id}.png`, n || '?'), h('figcaption', {}, n)); };

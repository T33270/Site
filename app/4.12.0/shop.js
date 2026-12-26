// ---- La page d'objets de la boutique, ligne par ligne ----
// Départ, premier retour, les 6 objets dans l'ordre avec les bottes à leur place, l'objet de support, puis les objets à choisir selon les ennemis visibles.
const BOOT_UP = { 3170: 3009, 3171: 3158, 3172: 3006, 3173: 3111, 3174: 3047, 3175: 3020 }; // bottes améliorées : on achète d'abord la paire normale
// Objets qui ne vont pas ensemble (même effet unique)
const APART = [[3036, 3033, 6694, 3302], [3135, 3137, 3302], [3156, 3053, 6673], [3074, 3748, 6698], [3078, 3100, 6662, 3508], [3003, 3004, 3119]];
// Objet de support : choix des joueurs par champion (op.gg), le plus pris d'abord. Le premier nombre est le patch du relevé.
const SUPS = { Karma: [16.24, 3870, 3871, 3869], Zac: [16.23, 3869, 3876, 3871], Blitzcrank: [16.24, 3869, 3876, 3877], Rakan: [16.24, 3869, 3876], Taric: [16.24, 3876, 3870, 3869], Zilean: [16.24, 3876, 3869, 3871], Neeko: [16.24, 3869, 3871, 3876], Senna: ['16.20', 3877, 3869], Seraphine: ['16.20', 3870, 3871, 3869], Pyke: [16.12, 3869, 3877, 3876], Poppy: ['16.02', 3869, 3877, 3876], Morgana: ['16.01', 3871, 3869, 3876], Shaco: [15.21, 3871, 3877], Renata: [15.19, 3869, 3876, 3870] };
const SUP_KIND = { engage: [3869, 3876], tank: [3869, 3876], soin: [3870, 3876, 3869], mage: [3871, 3869], apAssassin: [3871, 3869], apFighter: [3871, 3869], assassin: [3877, 3869], fighter: [3877, 3869], adc: [3877, 3869] };
const supOf = (id, c) => SUPS[id] ? { items: SUPS[id].slice(1), note: `Choix des joueurs, patch ${SUPS[id][0]}, op.gg` } : { items: ['Thresh', 'Bard'].includes(id) ? [3876, 3869] : SUP_KIND[kindOf(c)] || SUP_KIND.engage, note: 'Conseillé pour son type de champion' };
// Objets de situation, par besoin puis par façon de jouer
const SIT = {
  heal: { t: 'anti-heal', part: { ap: 3916, ench: 3916, tank: 3076, crit: 3123, hit: 3123, leth: 3123, brawl: 3123 }, ap: [3165], ench: [3165], tank: [3075], crit: [3033], hit: [], leth: [6609], brawl: [6609] },
  tank: { t: 'anti-tank', ap: [3135, 3137, 6653], ench: [], tank: [], crit: [3036], hit: [3153, 3302], leth: [6694], brawl: [3071, 6694] },
  ap: { t: 'anti-AP', b: 3111, ap: [3102], ench: [], tank: [2504, 4401, 3065], crit: [3156, 3139], hit: [3091, 3156], leth: [3156, 3814], brawl: [3156, 4401] },
  ad: { t: 'anti-AD', b: 3047, ap: [3157], ench: [], tank: [3143, 3110, 3075], crit: [3026], hit: [3026], leth: [3026, 6333], brawl: [6333, 3026] },
  shield: { t: 'anti-bouclier', ap: [], ench: [], tank: [], crit: [6695], hit: [], leth: [6695], brawl: [6695] }
};
const SIT_ALL = Object.fromEntries(Object.entries(SIT).map(([k, v]) => [k, [...new Set(Object.values(v).filter(Array.isArray).flat())]]));
const HEALERS = { Soraka: 1, Yuumi: 1, Vladimir: 1, Aatrox: 1, DrMundo: 1, Swain: 1, Sona: .8, Nami: .7, Warwick: .8, Briar: .9, Sylas: .7, Fiddlesticks: .7, Illaoi: .7, Olaf: .6, Belveth: .5, Seraphine: .5, Milio: .5, Taric: .5, Senna: .5, Zac: .6, Trundle: .5, Fiora: .5, Kayn: .5, Nasus: .5, Volibear: .5, Maokai: .5, Renekton: .4, Viego: .4, Samira: .4, Gwen: .4 };
const SHIELDS = { Janna: 1, Lulu: 1, Karma: 1, Ivern: .8, Shen: .6, Sett: .7, Milio: .8, Seraphine: .6, Renata: .5, Riven: .5, TahmKench: .5, Mordekaiser: .5, Rell: .3, Diana: .4, Lux: .4, Skarner: .4, Nautilus: .4 };
function needsOf(foes) { // ce que l'équipe d'en face demande, du plus pressant au moins pressant
  const l = (foes || []).map(find).filter(Boolean); if (!l.length) return []; const out = [], t = team(l.map(c => c.id)), sum = T => l.reduce((s, c) => s + (T[c.id] || 0), 0), top = (T, min) => l.filter(c => (T[c.id] || 0) >= min).sort((a, b) => T[b.id] - T[a.id]).slice(0, 2).map(c => c.name).join(' et ');
  const he = sum(HEALERS), sh = sum(SHIELDS), big = l.filter(c => frontOf(c) >= 1);
  if (he >= .9) out.push(['heal', he, `Contre ${top(HEALERS, .4)}`]); if (big.length >= 2) out.push(['tank', big.length * .55, `Contre ${big.slice(0, 2).map(c => c.name).join(' et ')}`]);
  if (l.length >= 3 && t.magic > .62) out.push(['ap', t.magic * 1.5, 'Beaucoup de dégâts magiques']); if (l.length >= 3 && t.magic < .32) out.push(['ad', (1 - t.magic) * 1.3, 'Beaucoup de dégâts physiques']); if (sh >= .8) out.push(['shield', sh * .8, `Contre ${top(SHIELDS, .4)}`]);
  return out.sort((a, b) => b[1] - a[1]);
}
function styleOf(id, b) { // façon de jouer, lue dans les objets les plus pris
  const T = i => riotInfo?.items[i]?.tags || [], l = [...b.core, ...b.next || []], n = f => l.filter(f).length / l.length, k = kindOf(find(id) || { id, lanes: [b.lane || 'M'], tags: [] });
  if (!l.some(i => T(i).length)) return ({ adc: 'crit', mage: 'ap', apAssassin: 'ap', apFighter: 'ap', soin: 'ench', assassin: 'leth', fighter: 'brawl' })[k] || 'tank';
  if (l.filter(i => [6617, 3504, 6620, 6616, 3107, 3222, 6621, 2065].includes(i)).length >= 2) return 'ench'; if (n(i => T(i).includes('SpellDamage')) >= .5) return 'ap';
  if (n(i => T(i).includes('CriticalStrike')) >= .34) return 'crit'; if (n(i => T(i).includes('Damage')) < .5) return 'tank';
  if (l.filter(i => [3142, 6701, 6699, 6698, 3814, 6696, 6697, 3179, 6695, 6676, 2520].includes(i)).length >= 2) return 'leth'; if (k === 'adc' || n(i => T(i).includes('OnHit') && T(i).includes('AttackSpeed')) >= .4) return 'hit'; return 'brawl';
}
function planOf(id, b, foes = [], aram = false) {
  const I = riotInfo?.items || {}, live = Object.keys(I).length > 0, ok = i => i && (!live || I[i] && !I[i].gone && !(aram && I[i].rift)), uniq = l => [...new Set(l)].filter(ok), c = find(id) || { id, lanes: [b.lane || 'M'], tags: [] }, sup = !aram && b.lane === 'S';
  const boots = BOOT_UP[b.boots] || b.boots, clash = (i, l) => APART.some(g => g.includes(i) && l.some(x => x !== i && g.includes(x))), max = sup ? 5 : 6, next = uniq(b.next || []);
  const core = uniq(b.core), order = [core[0], boots, ...core.slice(1)].filter(ok); for (const i of next) if (order.length < max && !order.includes(i) && !clash(i, order)) order.push(i);
  const from = I[core[0]]?.from || [], first = uniq([...from].sort((x, y) => (I[y]?.gold || 0) - (I[x]?.gold || 0))); if (boots && boots !== 1001) first.push(1001); if (sup || b.lane === 'J') first.push(2055);
  const start = uniq(sup && !b.start.includes(3865) ? [3865, ...b.start] : b.start), out = [];
  if (start.length) out.push({ k: 'start', name: 'Départ', items: start }); if (from.length) out.push({ k: 'first', name: 'Premier retour', items: first.filter(ok) });
  out.push({ k: 'order', name: 'Ton build, dans l’ordre', items: order.slice(0, max), known: core.length });
  if (sup) { const s = supOf(id, c); out.push({ k: 'sup', name: 'Objet de support, au choix', items: uniq(s.items), note: s.note }); }
  const st = styleOf(id, b), seen = new Set(core), tag = {}, pick = k => { const s = SIT[k], mine = next.filter(i => SIT_ALL[k].includes(i)), l = uniq([...mine, ...s[st]]).filter(i => !seen.has(i) && !clash(i, core)).slice(0, 3); if (s.b && s.b !== boots && ok(s.b)) l.push(s.b); return l; };
  const needs = needsOf(foes), hot = needs.map(([k, , why]) => { const covered = core.some(i => SIT_ALL[k].includes(i)); let l = pick(k); if (k === 'heal' && !covered && ok(SIT.heal.part[st])) l = [SIT.heal.part[st], ...l]; return { k, why, l }; }).filter(x => x.l.length);
  const used = new Set(), rest = [], done = new Set();
  for (const x of hot.slice(0, sup ? 1 : 2)) { // une ligne par menace, la plus pressante d'abord
    const l = x.l.filter(i => !used.has(i)), t = ` : ${SIT[x.k].t}`; if (!l.length) continue; done.add(x.k); l.forEach(i => used.add(i)); out.push({ k: 'hot', name: (x.why.length + t.length > 40 ? x.why.split(' et ')[0] : x.why) + t, items: l });
  }
  const cats = [...hot.map(x => x.k), ...Object.keys(SIT).filter(k => !hot.some(x => x.k === k))].filter(k => !done.has(k));
  for (const k of cats) for (const i of pick(k)) if (!used.has(i)) { used.add(i); rest.push(i); tag[i] = SIT[k].t; }
  for (const i of next) if (!used.has(i) && !order.includes(i) && !seen.has(i)) { used.add(i); rest.push(i); } if (!aram && BOOT_UP[b.boots] && ok(b.boots)) { rest.length = Math.min(rest.length, 9); rest.push(b.boots); tag[b.boots] = 'bottes améliorées'; }
  if (rest.length) out.push({ k: 'rest', name: 'À choisir selon la partie', items: rest.slice(0, 10), tag }); return out;
}
let shopS = null; const foesNow = () => (shopS?.foes || []).map(p => byKey(p.champ)?.id).filter(Boolean);
const orderOf = (id, b, aram) => planOf(id, b, [], aram).find(x => x.k === 'order').items;
async function sendItems(id, b, inSelect, aram) { // seulement la page d'objets
  await loadInfo(); const p = planOf(id, b, inSelect ? foesNow() : [], !!aram); return { r: await window.api.itemsSet({ champ: find(id)?.key, name: nameOf(id), ...(aram ? { aram: true } : {}), blocks: p.map(x => ({ name: x.name, items: x.items })) }), p, sig: JSON.stringify(p.map(x => [x.name, x.items])) };
}

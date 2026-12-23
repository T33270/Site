// ---- Écran de départ et TFT ----
RENDER.start = () => { $('game').hidden = true; const go = (g, m) => e => { state.game = g; save(); pop(); $('game').hidden = false; show(m, e); };
  $('s-start').replaceChildren(h('h2', { className: 'shout' }, 'On joue à quoi ?'), h('div', { className: 'pick' }, h('button', { className: 'tile pk-lol', onclick: go('lol', 'hub') }, h('div', { className: 'art', html: ART.imp() }), h('div', {}, h('strong', {}, 'League of Legends'), h('span', {}, 'Mini-jeux, méta, runes, guides'))), h('button', { className: 'tile pk-tft', onclick: go('tft', 'tft') }, h('div', { className: 'art', html: ART.tft() }), h('div', {}, h('strong', {}, 'Teamfight Tactics'), h('span', {}, 'Les compos fortes du moment, étape par étape')))),
    h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: !state.ask, onchange: e => { state.ask = !e.target.checked; save(); } }), 'Ouvrir directement mon dernier choix la prochaine fois')); };
let tftInfo = null, compOpen = null;
async function loadTft() {
  if (tftInfo) return; tftInfo = { u: {}, i: {} }; const get = f => fetch(`${DD}/${D.version}/data/fr_FR/${f}.json`).then(r => r.ok ? r.json() : null).catch(() => null), [a, b] = await Promise.all([get('tft-champion'), get('tft-item')]);
  if (!a || !b) { const k = tftInfo; setTimeout(() => { if (tftInfo === k) tftInfo = null; }, 20000); }
  const S = String(TFT.set); for (const c of Object.values(a?.data || {})) if (new RegExp(`${S}(_|$)`).test(c.id)) { const k = plain(c.id.replace(/^DA_/, '').replace(new RegExp(`^${S}_|${S}.*$`, 'g'), '')); tftInfo.u[k] ||= { name: c.name, cost: c.cost, pic: `${DD}/${D.version}/img/tft-champion/${c.image.full}` }; }
  for (const i of Object.values(b?.data || {})) if (i.id.startsWith('DA_') && !/Component/.test(i.id)) tftInfo.i[plain(i.id.slice(3))] ||= { name: i.name, pic: `${DD}/${D.version}/img/tft-item/${i.image.full}` };
  if (mode === 'tft') RENDER.tft(); if (state.comp) sendComp();
}
const COST = ['', '#c9c3d9', '#3fd6a6', '#5cbcff', '#d77bff', '#ffc938'];
const tUnit = n => tftInfo?.u[plain(n)] || { name: n }, tItem = n => tftInfo?.i[plain(n)] || { name: n };
const unitPic = ([n, stars], big) => { const u = tUnit(n), lol = champs.find(c => plain(c.id) === plain(n) || plain(c.name) === plain(n)); return h('div', { className: 'tu' + (big ? ' big2' : ''), '--k': COST[Math.min(u.cost || 1, 5)], title: u.name }, h('div', { className: 'tupic' }, u.pic ? img(u.pic, u.name) : lol ? img(`${DD}/${D.version}/img/champion/${lol.id}.png`, u.name) : h('i', { className: 'noimg' }, n.slice(0, 5))), stars ? h('em', {}, '★'.repeat(stars)) : null, big ? null : h('span', {}, u.name)); };
const pin = c => { state.comp = c.name; save(); sendComp(); toast(`${c.name} est épinglée. Tu la verras en overlay pendant ta partie de TFT.`); RENDER.tft(); };
const rel = x => ({ name: x.name, pic: x.pic?.slice(DD.length + 1) });
const sendComp = () => { if (state.comp) loadTft(); const c = TFT.comps.find(x => x.name === state.comp); window.api.ovInfo?.({ comp: c ? { name: c.name, units: c.units.map(([n, s, it]) => { const l = champs.find(x => plain(x.id) === plain(n) || plain(x.name) === plain(n)), u = tUnit(n); return { ...rel(l ? { name: u.name, pic: `${DD}/${D.version}/img/champion/${l.id}.png` } : u), stars: s, items: it.map(x => rel(tItem(x))) }; }) } : null }); };
RENDER.tft = () => {
  loadTft(); const c = TFT.comps.find(x => x.name === compOpen), pc = n => `${dec(n)} %`;
  if (c) return put('tft', h('div', { className: 'ghead' }, h('button', { className: 'mid', onclick: () => { compOpen = null; RENDER.tft(); } }, 'Toutes les compos'), h('div', {}, h('h2', {}, c.name), h('span', {}, `${c.style}, ${c.diff.toLowerCase()}`), h('span', { className: 'tag', '--c': c.tier === 'S' ? '#ffc938' : '#b99bff' }, `${c.tier}-tier`)), h('span', { className: 'gbtns' }, btn(state.comp === c.name ? 'Épinglée' : 'Épingler en overlay', () => pin(c), 'mid'))),
    h('div', { className: 'card tboard' }, c.units.map(u => h('div', { className: 'tcol' }, unitPic(u), h('div', { className: 'titems' }, u[2].map(i => { const x = tItem(i); return x.pic ? img(x.pic, x.name) : h('i', { className: 'noimg', title: x.name }, x.name); }))))),
    h('div', { className: 'tplan' }, c.plan.map((p, i) => h('div', { className: 'card' }, h('h3', {}, `Étape ${i + 2}`), h('p', {}, p)))), h('p', { className: 'warn' }, c.tip), h('p', { className: 'note' }, `Place moyenne ${dec(c.avg, 2)}, top 4 dans ${pc(c.top4)} des parties, première place dans ${pc(c.win)}.`));
  put('tft', h('div', { className: 'thead' }, h('p', { className: 'lead' }, `Les compos fortes du set ${TFT.set}`), btn('Tire-moi une compo', () => { compOpen = pick(TFT.comps).name; jingle(); confetti(); RENDER.tft(); })),
    h('div', { className: 'metas' }, ['S', 'A'].map(t => { const l = TFT.comps.filter(x => x.tier === t); return l.length ? h('div', { className: 'tier' + (t === 'A' ? ' s' : '') }, h('strong', { className: 'badge' }, t), h('div', { className: 'tgrid' }, l.map(x => h('button', { className: 'card tcomp', onclick: () => { compOpen = x.name; pop(); RENDER.tft(); $('s-tft').scrollTop = 0; } }, h('div', { className: 'tname' }, h('strong', {}, x.name), h('span', {}, `${x.style}, top 4 : ${pc(x.top4)}`)), h('div', { className: 'trow' }, x.units.map(u => unitPic(u, true))))))) : null; })),
    h('p', { className: 'note' }, `Patch ${TFT.patch}. Source : ${TFT.source}, relevé le ${new Date(TFT.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.`));
};
function cleanTft(m) {
  try {
    if (!/^\d{4}-\d\d-\d\d$/.test(m.date) || m.date < TFT.date || m.date === TFT.date && !((m.rev || 0) > (TFT.rev || 0))) return; const s = (x, n) => String(x ?? '').slice(0, n);
    const comps = m.comps.slice(0, 30).filter(c => ['S', 'A'].includes(c.tier) && Array.isArray(c.units) && c.units.length >= 5 && Array.isArray(c.plan)).map(c => ({ name: s(c.name, 40), tier: c.tier, avg: +c.avg || 0, top4: +c.top4 || 0, win: +c.win || 0, style: s(c.style, 20), carry: s(c.carry, 30), diff: s(c.diff, 20), tip: s(c.tip, 300), plan: c.plan.slice(0, 4).map(p => s(p, 400)), units: c.units.slice(0, 11).map(u => [s(u[0], 30), Math.min(3, +u[1] || 0), (u[2] || []).slice(0, 3).map(i => s(i, 40))]) }));
    if (comps.length < 4) return; TFT = { set: +m.set || TFT.set, patch: s(m.patch, 8), date: m.date, rev: +m.rev || 0, source: s(m.source, 30), comps }; tftInfo = null; if (mode === 'tft') RENDER.tft(); sendComp();
  } catch {}
}
fetch('https://t33270.github.io/Site/tft.json', { cache: 'no-store' }).then(r => r.json()).then(cleanTft).catch(() => {}); sendComp();

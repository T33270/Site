// ---- Écrans « films » : hub, accueil LoL, champions, sélection ----
const PIC = { roulette: 'TwistedFate', imp: 'Shaco', quiz: 'Zoe', build: 'Ziggs', theme: 'Lulu', meta: 'Yasuo', counters: 'Katarina', stuff: 'Ornn', guide: 'Ryze', select: 'Zed', carnet: 'Draven', bilan: 'Draven', partie: 'Rengar', overlays: 'Jinx', tft: 'Vex', trophees: 'Jayce', hub: 'Lillia' };
const urlOf = id => `url(${splashUrl(id)})`, setArt = id => $('screen').style.setProperty('--art', urlOf(id));
onShow = m => { setArt(PIC[m] || 'Lillia'); document.querySelectorAll('.links [data-go]').forEach(b => b.dataset.go === ({ stuff: 'meta', guide: 'meta', counters: 'meta', bilan: 'carnet' }[m] || m) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('more').open = false; };
const poster = (id, label, extra, o) => { const { cls = '', ...p } = o; return h('button', { className: 'poster ' + cls, ...p }, img(splashUrl(id), ''), extra?.tier ? h('em', {}, extra.tier) : null, h('div', {}, h('strong', {}, label, extra?.sub ? h('small', {}, extra.sub) : null), extra?.pct ? h('b', {}, extra.pct) : null)); };
const rail = (title, kids, flat) => kids.length ? h('section', { className: 'rail' }, h('h3', {}, title), h('div', { className: flat ? 'g' : 'x', '--n': kids.length }, kids)) : null;
const IN = { T: 'top', J: 'jungle', M: 'mid', A: 'ADC', S: 'support' };
const rowsOf = l => laneMeta(l)[0].slice().sort((a, b) => (a[1] === b[1] ? b[2] - a[2] : a[1] === 'S+' ? -1 : 1));
const heroOf = (id, sub, ...b) => h('section', { className: 'hero', '--art': urlOf(id) }, h('div', { className: 'ph' }), h('div', { className: 'in' }, h('h2', {}, nameOf(id)), h('p', { className: 'hsub' }, sub), h('div', { className: 'bt' }, b)));
const importBtn = (id, lane) => { const b = buildOf(id, lane); return b && window.api.itemsSet ? btn('Importer dans LoL', async e => { const t = e.currentTarget, p = t.closest('.in').querySelector('.hsub'); t.disabled = true; p.textContent = 'Un instant…'; p.textContent = await sendAll(id, b, false); t.disabled = false; }) : btn('Runes et objets', e => openStuff(id, e)); };

// Deux mondes
RENDER.start = () => {
  $('game').hidden = true; const go = (g, m, f) => e => { e.stopPropagation(); state.game = g; save(); pop(); $('game').hidden = false; show(m, e); f?.(); }, j = rowsOf('J')[0];
  const half = (side, cls, k, pic, title, sub, main, ...b) => h('div', { className: `half ${side} ${cls}`, '--k': k, '--p': urlOf(pic), onclick: main }, h('div', { className: 'ph' }), h('div', { className: 'in' }, h('h2', {}, h('button', { onclick: main }, title)), h('p', {}, sub), h('div', { className: 'bt' }, b.map(([t, f], i) => h('button', { className: 'mid' + (i ? '' : ' on'), onclick: f }, t)))));
  put('start', h('div', { className: 'worlds' },
    half('l', 'pk-lol', '#0b2f8f', 'Yasuo', 'League of Legends', `Patch ${META.patch}${j ? `, ${nameOf(j[0])} en tête de la jungle` : ''}`, go('lol', 'hub'), ['Champions', go('lol', 'meta')], ['Sélection', go('lol', 'select')], ['Overlays', go('lol', 'overlays')]),
    half('r', 'pk-tft', '#056a5f', 'Vex', 'Teamfight Tactics', `Les compos fortes du set ${TFT.set}`, go('tft', 'tft', () => { compOpen = null; RENDER.tft(); }), ['Compos', go('tft', 'tft', () => { compOpen = null; RENDER.tft(); })], ['Tire-moi une compo', go('tft', 'tft', () => { compOpen = pick(TFT.comps).name; jingle(); confetti(); RENDER.tft(); })]),
    h('label', { className: 'check askme' }, h('input', { type: 'checkbox', checked: !state.ask, onchange: e => { state.ask = !e.target.checked; save(); } }), 'La prochaine fois, ouvrir directement mon dernier choix')));
};

// Accueil LoL : tout Pentapick sur une page
function favs() { const by = {}; for (const g of PA.list.slice(0, 60)) { const c = byKey(g.champ); if (c) { const b = by[c.id] ||= { id: c.id, n: 0, w: 0 }; b.n++; b.w += !!g.win; } } return Object.values(by).sort((a, b) => b.n - a.n || b.w - a.w); }
function hub() {
  const f = favs(), mainOne = f.find(x => x.n >= 3), top = rowsOf('J')[0], id = mainOne?.id || top?.[0] || 'Lillia', lane = lanesOf(id)[0], y = $('s-hub').scrollTop, card = ([m, t, d]) => poster(PIC[m], t, { sub: d }, { cls: 'tile t-' + m, title: d, onclick: e => { pop(); show(m, e); } });
  put('hub', heroOf(id, mainOne ? `Ton champion du moment : ${mainOne.n} parties récentes, ${Math.round(mainOne.w / mainOne.n * 100)} % de victoires` : `Le plus fort en jungle au patch ${META.patch}, ${pct(top?.[2] || 50)} de victoires`, importBtn(id, lane), btn('Son guide', e => openGuide(id, e), 'mid'), btn('Ses counters', e => openCounters(id, e), 'mid')),
    rail('Jouer mieux', SERIOUS.map(card), true), rail('Mini-jeux, seul ou à 5', GAMES.map(card), true),
    rail('Tes champions', f.slice(0, 12).map(x => poster(x.id, nameOf(x.id), { pct: `${Math.round(x.w / x.n * 100)} %`, sub: `${x.n} partie${x.n > 1 ? 's' : ''}` }, { title: `Runes et objets de ${nameOf(x.id)}`, onclick: e => openStuff(x.id, e) }))),
    rail('Les plus forts de chaque poste', ['T', 'J', 'M', 'A', 'S'].flatMap(l => rowsOf(l).slice(0, 2).map(r => [l, r])).map(([l, r]) => poster(r[0], nameOf(r[0]), { tier: r[1], pct: pct(r[2]), sub: LANES[l] }, { onclick: e => { metaLane = l; metaPick = r[0]; show('meta', e); } }))));
  $('s-hub').scrollTop = y;
}
RENDER.hub = hub; window.api.onParties?.(() => { if (mode === 'hub') hub(); }); window.api.partiesGet?.().then(() => { if (mode === 'hub') hub(); });

// Champions : une rangée par poste
let metaPick = null, metaFind = '';
RENDER.meta = () => {
  const [mine0, from, other] = laneMeta(metaLane), all = Object.fromEntries(['T', 'J', 'M', 'A', 'S'].map(l => [l, rowsOf(l)])), id = metaPick || all[metaLane][0]?.[0] || 'Lillia', t = all[metaLane].find(r => r[0] === id), sec = $('s-meta'), y = sec.scrollTop, xs = {}; sec.querySelectorAll('.rail').forEach(r => { xs[r.dataset.k] = r.querySelector('.x')?.scrollLeft; });
  const hadFocus = document.activeElement?.id === 'msearch', choose = (l, c) => { metaLane = l; metaPick = c; pop(); setArt(c); RENDER.meta(); sec.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); };
  const line = (k, title, l, rows) => { const r = rail(title, rows.map(x => poster(x[0], nameOf(x[0]), { tier: x[1], pct: x[2] ? pct(x[2]) : '' }, { cls: 'mc' + (x[0] === id && l === metaLane ? ' cur' : ''), title: nameOf(x[0]), onclick: () => choose(l || lanesOf(x[0])[0] || 'M', x[0]) }))); if (r) r.dataset.k = k; return r; };
  const q = plain(metaFind), hits = q ? champs.filter(c => plain(c.name).includes(q)).slice(0, 14).map(c => { const l = lanesOf(c.id)[0]; return tierOf(c.id, l) || [c.id]; }) : [], input = h('input', { type: 'search', id: 'msearch', placeholder: 'Chercher', 'aria-label': 'Chercher un champion', value: metaFind, oninput: e => { metaFind = e.target.value; RENDER.meta(); } });
  put('meta', heroOf(id, t ? `${LANES[metaLane]}, niveau ${t[1]}, ${pct(t[2])} de victoires au patch ${META.patch}` : LANES[metaLane], importBtn(id, metaLane), btn('Runes et objets', e => openStuff(id, e), 'mid'), btn('Son guide', e => openGuide(id, e), 'mid'), btn('Ses counters', e => openCounters(id, e), 'mid')),
    h('div', { className: 'mbar' }, h('div', { className: 'tabs' }, ['T', 'J', 'M', 'A', 'S'].map(l => h('button', { 'aria-pressed': l === metaLane, onclick: () => { metaLane = l; metaPick = null; pop(); RENDER.meta(); } }, LANES[l]))), h('div', { className: 'ranks', role: 'group', 'aria-label': 'Rang' }, META.ranks.map(r => h('button', { className: 'r-' + r.k, 'aria-pressed': r === rankNow(), onclick: () => { state.rank = r.k; save(); pop(); RENDER.meta(); } }, h('i'), r.label))), input),
    other && h('p', { className: 'warn' }, `Pas encore de chiffres ${LANES[metaLane]} pour ce rang : voici ceux de « ${from?.label} ».`),
    q ? line('q', hits.length ? 'Résultats' : 'Aucun champion', '', hits) || h('section', { className: 'rail' }, h('h3', {}, 'Aucun champion trouvé')) : null,
    [metaLane, ...['T', 'J', 'M', 'A', 'S'].filter(l => l !== metaLane)].map(l => line(l, `Les plus forts en ${IN[l]}`, l, all[l])),
    h('p', { className: 'note' }, `Patch ${META.patch}, ${from?.label}. Source : ${from?.source}, relevé le ${new Date(META.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.`));
  sec.scrollTop = y; sec.querySelectorAll('.rail').forEach(r => { const x = r.querySelector('.x'); if (x && xs[r.dataset.k]) x.scrollLeft = xs[r.dataset.k]; }); if (hadFocus) { input.focus(); input.setSelectionRange(99, 99); }
};

// Sélection : ton équipe contre celle d'en face, en direct
let CS = null;
function band(l, x, k, me, sub) { const i = x && h('i', { '--p': urlOf(x) }); return x ? h('button', { className: 'st', '--k': k, title: `Counters de ${nameOf(x)}`, onclick: e => openCounters(x, e) }, i, me ? h('em', { className: 'me' }, 'Toi') : null, h('span', {}, LANES[l], h('strong', {}, nameOf(x)), h('b', {}, sub[0]), sub[1] ? h('small', {}, sub[1]) : null)) : h('div', { className: 'st q', '--k': k }, me ? h('em', { className: 'me' }, 'Toi') : null, h('span', {}, '?', h('small', {}, LANES[l]))); }
RENDER.select = () => {
  const live = CS && !CS.demo, v = live ? versus(CS) : null, roles = ['T', 'J', 'M', 'A', 'S'], wr = (id, l) => { const t = id && tierOf(id, l); return t ? t[2].toFixed(1).replace('.', ',') : ''; }, col = n => roles.map(l => rowsOf(l)[n]?.[0]), us = v ? v.us : roles.map((l, i) => ({ id: col(0)[i] })), them = v ? v.them : roles.map((l, i) => ({ id: col(1)[i] }));
  const me = v && v.us.findIndex(x => x.me), myId = v && me >= 0 ? v.us[me].id : null, myLane = v && me >= 0 ? roles[me] : null, foes = v ? v.them.map(x => x.id).filter(Boolean) : [], duo = i => { const a = us[i]?.id, b = them[i]?.id; const d = live && a && b && duel(a, b, roles[i]); return d ? [d[0], 100 - d[0]].map(n => [n.toFixed(1).replace('.', ','), 'en duel']) : [[wr(a, roles[i])], [wr(b, roles[i])]]; };
  const b = myId && buildOf(myId, myLane), msg = h('p', {});
  put('select', h('div', { className: 'vtitle' }, h('div', {}, live ? 'Ton équipe' : 'Les numéros 1'), h('div', {}, live ? 'En face' : 'Les numéros 2')),
    h('div', { className: 'arena' }, h('div', { className: 'sd b' }, roles.map((l, i) => band(l, us[i]?.id, '#0c3bc4', us[i]?.me, duo(i)[0]))), h('div', { className: 'sd r' }, roles.map((l, i) => band(l, them[i]?.id, '#b81227', false, duo(i)[1]))), h('div', { className: 'vs' }, 'VS')),
    h('div', { className: 'vfoot' }, !live ? h('p', {}, 'En attente d’une sélection. Dès que tu choisis ton champion dans LoL, les deux équipes s’affichent ici et dans le panneau à côté du client.') :
      b ? [img(icon(myId), nameOf(myId)), h('strong', {}, `${nameOf(myId)}, ${LANES[myLane]}`), h('div', { className: 'its' }, [...b.core, b.boots].map(i => img(`${DD}/${D.version}/img/item/${i}.png`, itemName(i) || '?'))), msg, btn('Tout importer dans LoL', async e => { const t = e.currentTarget; t.disabled = true; msg.textContent = 'Un instant…'; msg.textContent = await sendAll(myId, b); t.disabled = false; })] :
        myLane ? [h('strong', {}, 'Bons choix pour toi'), ...bestPicks(myLane, foes, [...us, ...them].map(x => x.id).filter(Boolean)).slice(0, 5).map(x => h('button', { className: 'pk', onclick: e => openCounters(x.id, e) }, img(icon(x.id), ''), nameOf(x.id)))] : h('p', {}, 'Les champions s’affichent au fur et à mesure.')));
};
window.api.onCs?.(s => { CS = s; if (mode === 'select') RENDER.select(); }); window.api.csGet?.().then(s => { CS = s; if (mode === 'select') RENDER.select(); });

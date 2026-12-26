// ---- Écrans « films » : hub, accueil LoL, champions, sélection ----
const MINI = window.MINI_PICS || {}, PIC = { roulette: 'TwistedFate', imp: 'Shaco', quiz: 'Zoe', build: 'Ziggs', theme: 'Lulu', meta: 'Yasuo', counters: 'Katarina', stuff: 'Ornn', guide: 'Ryze', select: 'Zed', carnet: 'Draven', bilan: 'Draven', partie: 'Rengar', overlays: 'Jinx', tft: 'Vex', trophees: 'Jayce', hub: 'Lillia' };
const urlOf = id => `url(${splashUrl(id)})`, setArt = id => $('screen').style.setProperty('--art', urlOf(id));
onShow = m => { if (MINI[m]) $('screen').style.setProperty('--art', `url(${MINI[m]})`); else setArt(PIC[m] || 'Lillia'); document.querySelectorAll('.links [data-go]').forEach(b => b.dataset.go === ({ stuff: 'meta', guide: 'meta', counters: 'meta', bilan: 'carnet' }[m] || m) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('more').open = false; };
const poster = (id, label, extra, o) => { const { cls = '', ...p } = o; return h('button', { className: 'poster ' + cls, ...p }, img(splashUrl(id), ''), extra?.tier ? h('em', {}, extra.tier) : null, h('div', {}, h('strong', {}, label, extra?.sub ? h('small', {}, extra.sub) : null), extra?.pct ? h('b', {}, extra.pct) : null)); };
const rail = (title, kids, flat) => kids.length ? h('section', { className: 'rail' }, h('h3', {}, title, flat ? null : h('small', {}, `${kids.length}`)), flat ? h('div', { className: 'g', '--n': kids.length }, kids) : h('div', { className: 'xw' }, h('button', { className: 'arr l', 'aria-label': 'Précédents', onclick: e => slide(e.currentTarget.nextSibling, -1) }, '‹'), h('div', { className: 'x' }, kids), h('button', { className: 'arr r', 'aria-label': 'Suivants', onclick: e => slide(e.currentTarget.previousSibling, 1) }, '›'))) : null;
const IN = { T: 'top', J: 'jungle', M: 'mid', A: 'ADC', S: 'support' };
const rowsOf = l => laneMeta(l)[0].slice().sort((a, b) => (a[1] === b[1] ? b[2] - a[2] : a[1] === 'S+' ? -1 : 1));
const allOf = l => { const top = rowsOf(l), has = new Set(top.map(r => r[0])); return [...top, ...champs.filter(c => !has.has(c.id) && lanesOf(c.id).includes(l)).map(c => [c.id])]; }; // la méta d'abord, puis tous les autres du poste
const slide = (x, k) => x.scrollBy({ left: k * x.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth' });
const heroOf = (id, sub, ...b) => h('section', { className: 'hero', '--art': urlOf(id) }, h('div', { className: 'ph' }), h('div', { className: 'in' }, h('h2', {}, nameOf(id)), h('p', { className: 'hsub' }, sub), h('div', { className: 'bt' }, b)));
const importBtn = (id, lane) => { const b = buildOf(id, lane); return b && window.api.itemsSet ? btn('Importer dans LoL', async e => { const t = e.currentTarget, p = t.closest('.in').querySelector('.hsub'); t.disabled = true; p.textContent = 'Un instant…'; p.textContent = await sendAll(id, b, false); t.disabled = false; }) : btn('Runes et objets', e => openStuff(id, e)); };

// Deux mondes
RENDER.start = () => {
  $('game').hidden = true; const go = (g, m, f) => e => { e.stopPropagation(); state.game = g; save(); pop(); $('game').hidden = false; show(m, e); f?.(); }, j = rowsOf('J')[0];
  const half = (side, cls, k, pic, title, sub, main, ...b) => h('div', { className: `half ${side} ${cls}`, '--k': k, '--p': urlOf(pic), onclick: main }, h('div', { className: 'ph' }), h('div', { className: 'in' }, h('h2', {}, h('button', { onclick: main }, title)), h('p', {}, sub), h('div', { className: 'bt' }, b.map(([t, f], i) => h('button', { className: 'mid' + (i ? '' : ' on'), onclick: f }, t)))));
  put('start', h('div', { className: 'worlds' },
    half('l', 'pk-lol', '#0b2f8f', 'Yasuo', 'League of Legends', `Patch ${META.patch}${j ? `, ${nameOf(j[0])} en tête de la jungle` : ''}`, go('lol', 'hub'), ['Champions', go('lol', 'meta')], ['Mes parties', go('lol', 'carnet')], ['Overlays', go('lol', 'overlays')]),
    half('r', 'pk-tft', '#056a5f', 'Vex', 'Teamfight Tactics', `Les compos fortes du set ${TFT.set}`, go('tft', 'tft', () => { compOpen = null; RENDER.tft(); }), ['Compos', go('tft', 'tft', () => { compOpen = null; RENDER.tft(); })], ['Tire-moi une compo', go('tft', 'tft', () => { compOpen = pick(TFT.comps).name; jingle(); confetti(); RENDER.tft(); })]),
    h('img', { className: 'emb', src: 'icon.png', alt: '' }),
    h('label', { className: 'check askme' }, h('input', { type: 'checkbox', checked: !state.ask, onchange: e => { state.ask = !e.target.checked; save(); } }), 'La prochaine fois, ouvrir directement mon dernier choix')));
};

// Accueil LoL façon console : les images en petit en bas, celle choisie en grand derrière
let menuAt = 0; const MENU = () => [...SERIOUS, ...GAMES], big = m => MINI[m] ? `url(${MINI[m]})` : urlOf(PIC[m]);
function hub() {
  const L = MENU(), [m, t, d] = L[menuAt] || L[0], sec = $('s-hub'), old = sec.querySelector('.crow2')?.scrollLeft || 0, focus = sec.contains(document.activeElement) && document.activeElement.dataset.i;
  put('hub', h('div', { className: 'cbg' + (MINI[m] ? ' obj' : ''), '--art': big(m) }), h('div', { className: 'ctx' }, h('h2', {}, t), h('p', {}, d), h('div', { className: 'go' }, btn('Ouvrir', e => { pop(); show(m, e); }))),
    h('div', { className: 'crow2' }, L.map(([k, n, s], i) => { const b = h('button', { className: `sq t-${k}` + (i === menuAt ? ' on' : ''), title: s, onclick: e => { if (i === menuAt) { pop(); show(k, e); } else { menuAt = i; hub(); } }, ondblclick: e => show(k, e), onfocus: () => { if (i !== menuAt && b.matches(':focus-visible')) { menuAt = i; hub(); } } }, h('i', { '--p': big(k) }), h('span', {}, n)); b.dataset.i = i; return b; })));
  const row = sec.querySelector('.crow2'); row.scrollLeft = old; const on = row.children[menuAt]; if (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = on.offsetLeft - 60; if (focus) on.focus({ preventScroll: true });
}
RENDER.hub = hub;
addEventListener('keydown', e => { if (mode !== 'hub' || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const n = MENU().length; if (e.key === 'ArrowRight') menuAt = (menuAt + 1) % n; else if (e.key === 'ArrowLeft') menuAt = (menuAt + n - 1) % n; else if (e.key === 'Enter' && document.activeElement === document.body) return show(MENU()[menuAt][0]); else return; e.preventDefault(); hub(); });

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
    [metaLane, ...['T', 'J', 'M', 'A', 'S'].filter(l => l !== metaLane)].map(l => line(l, `Champions ${IN[l]}`, l, allOf(l))),
    h('p', { className: 'note' }, `Patch ${META.patch}, ${from?.label}. Source : ${from?.source}, relevé le ${new Date(META.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.`));
  sec.scrollTop = y; sec.querySelectorAll('.rail').forEach(r => { const x = r.querySelector('.x'); if (x && xs[r.dataset.k]) x.scrollLeft = xs[r.dataset.k]; }); if (hadFocus) { input.focus(); input.setSelectionRange(99, 99); }
};

// Sélection : ton équipe contre celle d'en face, en direct
let CS = null;
function band(l, x, k, me, sub) { const i = x && h('i', { '--p': urlOf(x) }); return x ? h('button', { className: 'st', '--k': k, title: l ? `Counters de ${nameOf(x)}` : `Guide de ${nameOf(x)}`, onclick: e => l ? openCounters(x, e) : openGuide(x, e) }, i, me ? h('em', { className: 'me' }, 'Toi') : null, h('span', {}, LANES[l] || '', h('strong', {}, nameOf(x)), h('b', {}, sub[0]), sub[1] ? h('small', {}, sub[1]) : null)) : h('div', { className: 'st q', '--k': k }, me ? h('em', { className: 'me' }, 'Toi') : null, h('span', {}, '?', h('small', {}, LANES[l] || ''))); }
let arMsg = ['', ''];
function arRow(s) { // ton champion : objets dans l'ordre, bottes, sorts, et l'import
  const id = byKey(s.mine.find(p => p.me)?.champ)?.id, b = arBuild(id, s.aram, s.reco); if (!b) return null; const pic = i => img(`${DD}/${D.version}/img/item/${i}.png`, itemName(i) || '?'), sel = !!s.bench, out = h('small', {}, arMsg[0] === id ? arMsg[1] : b.note);
  return h('div', { className: 'vfoot arb' }, h('div', { className: 'arn' }, h('strong', {}, nameOf(id)), out), h('div', { className: 'its' }, b.core.map(pic), b.boots ? [h('u'), pic(b.boots)] : null), b.spells ? h('div', { className: 'its sp' }, b.spells.map(x => img(`${DD}/${D.version}/img/spell/Summoner${x}.png`, spellName(x)))) : null,
    btn('Voir la fiche', e => { stuffAr = s.aram; openStuff(id, e, s.aram); }), canAram() ? btn(sel ? 'Importer dans LoL' : 'Importer les objets', async e => { const t = e.currentTarget; t.disabled = true; out.textContent = 'Un instant…'; arMsg = [id, await sendAram(id, b, sel)]; out.textContent = arMsg[1]; t.disabled = false; }) : null);
}
function selAram(s) { // ARAM : ton équipe, le banc classé, puis les ennemis dès que LoL les montre
  const v = versus(s), n = x => { const w = arWin(x.id, s); return [w ? w.toFixed(1).replace('.', ',') : '', w ? '% de victoires' : '']; }, side = (l, k) => l.map(x => band('', x.id, k, x.me, n(x))), L = s.bench ? benchOf(s) : [], tip = benchTip(L), src = AR[s.aram], miss = lacks(v.us.map(x => x.id).filter(Boolean)), them = team(v.them.map(x => x.id).filter(Boolean));
  put('select', h('div', { className: 'vtitle' }, h('div', {}, 'Ton équipe'), h('div', {}, 'En face')), h('div', { className: 'arena' }, h('div', { className: 'sd b' }, side(v.us, '#0c3bc4')), h('div', { className: 'sd r' }, side(v.them, '#b81227')), h('div', { className: 'vs ar' }, arName(s))), vsStats(v), arRow(s),
    s.bench ? h('div', { className: 'vfoot banc' }, h('div', { className: 'btip' }, h('strong', {}, tip || 'Champions disponibles'), h('small', {}, L.length > 1 ? `Champions disponibles, du plus fort au moins fort${src ? `. Patch ${src.patch}, ${src.source}` : ''}` : 'Le banc est vide pour l’instant.')), h('div', { className: 'bl' }, L.slice(0, 12).map((x, i) => h('button', { className: 'pk' + (x.me ? ' moi' : i === 0 ? ' top' : ''), title: `Guide de ${nameOf(x.id)}${x.fill ? '. Comble ce qui vous manque' : ''}`, onclick: e => openGuide(x.id, e) }, img(icon(x.id), ''), h('span', {}, x.me ? 'Toi' : nameOf(x.id), h('b', {}, x.w ? pct(x.w) : '')))))) :
      h('div', { className: 'vfoot' }, h('p', {}, them ? armor(them.magic) : 'Les ennemis s’affichent dès que LoL les montre.'), miss.length ? h('p', {}, miss[0][1].replace('il vous faut', 'il vous manque')) : null));
}
RENDER.select = () => {
  const ap = PA.partie, as = CS && !CS.demo ? CS : ap?.aram && ap.me ? { aram: ap.aram, reco: null, mine: [{ ...ap.me, me: true }, ...ap.mates], foes: ap.foes } : null; if (isAram(as)) return selAram(as);
  const p = PA.partie, on = CS && !CS.demo ? CS : p && !p.none && p.me ? { mine: [{ ...p.me, me: true }, ...p.mates], foes: p.foes } : null, live = !!on, v = live ? versus(on) : null, roles = ['T', 'J', 'M', 'A', 'S'], wr = (id, l) => { const t = id && tierOf(id, l); return t ? t[2].toFixed(1).replace('.', ',') : ''; }, col = n => roles.map(l => rowsOf(l)[n]?.[0]), us = v ? v.us : roles.map((l, i) => ({ id: col(0)[i] })), them = v ? v.them : roles.map((l, i) => ({ id: col(1)[i] }));
  const me = v && v.us.findIndex(x => x.me), myId = v && me >= 0 ? v.us[me].id : null, myLane = v && me >= 0 ? roles[me] : null, foes = v ? v.them.map(x => x.id).filter(Boolean) : [], duo = i => { const a = us[i]?.id, b = them[i]?.id; const d = live && a && b && duel(a, b, roles[i]); return d ? [d[0], 100 - d[0]].map(n => [n.toFixed(1).replace('.', ','), 'en duel']) : [[wr(a, roles[i])], [wr(b, roles[i])]]; };
  const b = myId && buildOf(myId, myLane), msg = h('p', {});
  put('select', h('div', { className: 'vtitle' }, h('div', {}, live ? 'Ton équipe' : 'Les numéros 1'), h('div', {}, live ? 'En face' : 'Les numéros 2')),
    h('div', { className: 'arena' }, h('div', { className: 'sd b' }, roles.map((l, i) => band(l, us[i]?.id, '#0c3bc4', us[i]?.me, duo(i)[0]))), h('div', { className: 'sd r' }, roles.map((l, i) => band(l, them[i]?.id, '#b81227', false, duo(i)[1]))), h('div', { className: 'vs' }, 'VS')), live ? vsStats(v) : null,
    h('div', { className: 'vfoot' }, !live ? h('p', {}, 'En attente d’une sélection. Dès que tu choisis ton champion dans LoL, les deux équipes s’affichent ici et dans le panneau à côté du client.') :
      b ? [img(icon(myId), nameOf(myId)), h('strong', {}, `${nameOf(myId)}, ${LANES[myLane]}`), h('div', { className: 'its' }, [...b.core, b.boots].map(i => img(`${DD}/${D.version}/img/item/${i}.png`, itemName(i) || '?'))), msg, btn('Tout importer dans LoL', async e => { const t = e.currentTarget; t.disabled = true; msg.textContent = 'Un instant…'; msg.textContent = await sendAll(myId, b); t.disabled = false; })] :
        myLane ? [h('strong', {}, 'Bons choix pour toi'), ...bestPicks(myLane, foes, [...us, ...them].map(x => x.id).filter(Boolean)).slice(0, 5).map(x => h('button', { className: 'pk', onclick: e => openCounters(x.id, e) }, img(icon(x.id), ''), nameOf(x.id)))] : h('p', {}, 'Les champions s’affichent au fur et à mesure.')));
};
const csNow = s => { // la page s'ouvre seule quand une sélection démarre, et le bouton rouge n'existe que pendant ce temps
  const was = CS && !CS.demo; CS = s; const on = s && !s.demo; $('livecs').hidden = !on; if (on && !was) { state.game = 'lol'; $('game').hidden = false; show('select'); } if (mode === 'select') RENDER.select(); autoImport(on ? s : null, true, t => toast(t));
  if (on && !was && isAram(s) && !AR[s.aram]) loadAr().then(() => { if (mode === 'select') RENDER.select(); }); // réseau absent au lancement
};
window.api.onCs?.(csNow); window.api.csGet?.().then(csNow); window.api.onPartie?.(() => { if (mode === 'select') setTimeout(RENDER.select); }); loadCt().then(() => { if (mode === 'select') RENDER.select(); }); loadAr().then(() => { if (mode === 'select') RENDER.select(); }); $('livecs').onclick = e => show('select', e);

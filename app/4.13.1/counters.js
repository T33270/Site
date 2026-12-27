// ---- Duels entre champions : partagé entre la page Counters et le panneau de sélection ----
let CT = { patch: '', date: '', source: '', list: {} };
const pct = w => `${w.toFixed(1).replace('.', ',')} %`;
function cleanCt(d) {
  try { const list = {}; for (const [id, x] of Object.entries(d.list)) if (okId(id) && 'TJMAS'.includes(x.lane)) { const vs = {}; for (const [o, r] of Object.entries(x.vs)) if (okId(o) && Array.isArray(r) && r[0] > 0 && r[0] < 100 && r[1] >= 30) vs[o] = [+r[0], +r[1]]; list[id] = { lane: x.lane, vs }; }
    if (Object.keys(list).length) { CT = { patch: String(d.patch).slice(0, 8), date: String(d.date).slice(0, 10), source: String(d.source).slice(0, 30), list }; duelMemo.clear(); return true; } } catch {}
}
const duelMemo = new Map();
async function loadCt() { // la dernière version reste en mémoire si le réseau manque
  try { cleanCt(JSON.parse(localStorage.getItem('pentapick-duels'))); } catch {}
  try { const r = await fetch('https://t33270.github.io/Site/counters.json?t=' + Date.now()); if (!r.ok) return; const d = await r.json(); if (cleanCt(d)) try { localStorage.setItem('pentapick-duels', JSON.stringify(d)); } catch {} } catch {}
}
function duel(a, b, lane) { // [% de victoires de a contre b, parties] ; la fiche de b sert aussi, à l'envers
  const x = CT.list[a], y = CT.list[b], p = x?.lane === lane ? x.vs[b] : null, q = y?.lane === lane && y.vs[a] ? [100 - y.vs[a][0], y.vs[a][1]] : null;
  return !p ? q : !q ? p : p[1] >= q[1] ? p : q;
}
const sure = ([w, g]) => (w * g + 50 * 150) / (g + 150); // peu de parties : on se rapproche de 50 %
function matchups(id, lane) { const k = id + lane; if (!duelMemo.has(k)) duelMemo.set(k, champs.filter(c => c.id !== id).map(c => ({ id: c.id, d: duel(id, c.id, lane) })).filter(x => x.d).map(x => ({ ...x, s: sure(x.d) })).sort((a, b) => a.s - b.s)); return duelMemo.get(k); }
const byPct = (l, down) => l.slice().sort((a, b) => down ? b.d[0] - a.d[0] : a.d[0] - b.d[0]); // affichage dans l'ordre des pourcentages
const lanesOf = id => { const m = CT.list[id]?.lane, l = find(id)?.lanes || []; return [...new Set([...(m ? [m] : []), ...l])]; };
// ---- ARAM : force de chaque champion dans ce mode, et choix sur le banc ----
let AR = {}; const isAram = s => !!s?.aram;
function cleanAr(d) { try { const out = {}; for (const k of ['aram', 'kiwi']) { const m = d.modes[k], list = {}; if (!m) continue; for (const [id, w] of Object.entries(m.list)) if (okId(id) && w > 30 && w < 70) list[id] = +w; if (Object.keys(list).length > 100) out[k] = { patch: String(m.patch).slice(0, 8), source: String(m.source).slice(0, 30), list }; } if (Object.keys(out).length) { AR = out; AR.builds = cleanAb(d.builds); return true; } } catch {} }
function cleanAb(b) { // fiches ARAM : objets, bottes et sorts, seulement si tout est bien formé
  const out = { aram: {}, kiwi: {} }, it = (l, a, z) => Array.isArray(l) && l.length >= a && l.length <= z && l.every(i => Number.isInteger(i) && i >= 1000 && i <= 9999), tx = s => String(s || '').slice(0, 30);
  for (const m of ['aram', 'kiwi']) for (const [id, e] of Object.entries(b?.[m] || {})) { if (!okId(id) || !e) continue; const x = {}; if (it(e.core, 2, 4)) Object.assign(x, { core: e.core, games: +e.games || 0, patch: tx(e.patch), source: tx(e.source) }); if (it([e.boots], 1, 1)) x.boots = e.boots; if (it(e.start, 1, 4)) x.start = e.start; if (it(e.next, 1, 6)) x.next = e.next; if (Array.isArray(e.spells) && e.spells.length === 2 && e.spells.every(s => SPELL[s])) { x.spells = e.spells; x.sp = tx(e.sp); } if (Object.keys(x).length) out[m][id] = x; }
  return out;
}
const BYSPELL = { 4: 'Flash', 14: 'Dot', 7: 'Heal', 21: 'Barrier', 3: 'Exhaust', 6: 'Haste', 1: 'Boost', 32: 'Snowball', 13: 'Mana' };
function arBuild(id, md, reco) { // ce mode d'abord, puis le client LoL, puis l'autre ARAM ; l'origine reste affichée
  if (!id || !AR.builds) return null; const o = AR.builds[md]?.[id] || {}, md2 = md === 'kiwi' ? 'aram' : 'kiwi', x = AR.builds[md2]?.[id] || {}, c = o.core ? o : x.core ? x : null; if (!c) return null;
  const lol = reco && byKey(reco.champ)?.id === id && reco.spells.map(s => BYSPELL[s]), rift = buildOf(id), un = md2 === 'kiwi' ? 'l’ARAM du chaos' : 'l’ARAM normal', notes = [`Objets : ${c === x ? `chiffres de ${un}, ` : ''}${fmt(c.games)} parties, patch ${c.patch}, ${c.source}.`];
  const boots = o.boots || x.boots || rift?.boots || null; if (!o.boots && !x.boots && boots) notes.push('Bottes : celles de la Faille.');
  let spells = o.spells || (lol && lol.length === 2 && lol.every(Boolean) ? lol : null); if (o.spells) notes.push(`Sorts : ${o.sp}.`); else if (spells) notes.push('Sorts conseillés par LoL.'); else if (x.spells) { spells = x.spells; notes.push(`Sorts : chiffres de ${un}, ${x.sp}.`); } else notes.push('Sorts : pas encore de chiffres pour ce champion.');
  let next = o.next || x.next || [], start = o.start || x.start || []; if (c.core.length + next.length < 5 && rift) { next = [...new Set([...next, ...rift.next, ...rift.core])].filter(i => !c.core.includes(i)); notes.push('Derniers objets : les plus joués sur la Faille.'); }
  if (!start.length && typeof styleOf !== 'undefined') { start = [{ ap: 3112, ench: 3112, tank: 2051, brawl: 3184 }[styleOf(id, { core: c.core, next })] || 3177]; notes.push('Départ : conseillé pour son type.'); }
  return { core: c.core, start, next, boots, spells, note: notes.join(' ') };
}
const canAram = () => !!window.api.itemsSet && window.api.shell >= 11;
async function sendAram(id, b, inSelect) { // objets et sorts dans LoL, sur clic seulement
  const { r } = await sendItems(id, b, inSelect, true); if (r === 'ferme') return 'Le client LoL n’est pas ouvert.';
  const sp = !inSelect || !b.spells ? '' : await window.api.spellsSet(b.spells.map(s => SPELL[s])); return [r === 'ok' ? `C’est dans LoL : objets${sp === 'ok' ? ' et sorts' : ''}. En jeu, la page de la boutique s’appelle « Pentapick ARAM ${nameOf(id)} ».` : 'LoL a refusé la page d’objets.', inSelect && sp !== 'ok' ? 'Choisis tes sorts toi-même.' : ''].filter(Boolean).join(' ');
}
async function loadAr() {
  try { cleanAr(JSON.parse(localStorage.getItem('pentapick-aram'))); } catch {}
  try { const r = await fetch('https://t33270.github.io/Site/aram.json?t=' + Date.now()); if (!r.ok) return; const d = await r.json(); if (cleanAr(d)) try { localStorage.setItem('pentapick-aram', JSON.stringify(d)); } catch {} } catch {}
}
const arName = s => s?.aram === 'kiwi' ? 'ARAM du chaos' : 'ARAM', arWin = (id, s) => id && AR[s.aram]?.list[id] || null;
function benchOf(s) { // champions du banc et le tien, du meilleur au moins bon : force du mode, puis ce qui manque à l'équipe
  const k = n => byKey(n)?.id, me = k(s.mine.find(p => p.me)?.champ), mates = s.mine.filter(p => !p.me).map(p => k(p.champ)).filter(Boolean), need = lacks(mates);
  return [...new Set([me, ...(s.bench || []).map(k)])].filter(Boolean).map(id => { const w = arWin(id, s), fill = need.length > 0 && fills(find(id), need); return { id, w, fill, me: id === me, s: (w ?? 49) + (fill ? 1.5 : 0) }; }).sort((a, b) => b.s - a.s);
}
function benchTip(l) { // un conseil seulement si l'écart est net
  const me = l.find(x => x.me), top = l[0]; if (!top || !top.w) return ''; if (!me) return `Le plus fort du lot : ${nameOf(top.id)}.`; if (top === me || top.s - me.s < 1.5) return l.length > 1 ? `Garde ${nameOf(me.id)} : rien de nettement mieux.` : ''; return top.w > (me.w || 0) + .5 ? `Prends ${nameOf(top.id)} : ${pct(top.w)} de victoires${me.w ? `, contre ${pct(me.w)} pour ${nameOf(me.id)}` : ''}.` : `Prends ${nameOf(top.id)} : il comble ce qui vous manque.`;
}
const tierOf = (id, lane) => { const r = META.ranks.find(r => r.k === state.rank) || META.ranks[0]; return (r?.tiers[lane] || META.ranks.find(x => x.tiers[lane])?.tiers[lane] || []).find(x => x[0] === id) || null; };
function bestPicks(lane, foes, taken = [], need = []) { // méta du poste, corrigée par les ennemis déjà visibles
  const out = []; for (const c of champs) { if (taken.includes(c.id)) continue; const t = tierOf(c.id, lane); if (!t && !(c.lanes.includes(lane) || CT.list[c.id]?.lane === lane)) continue; const ds = foes.map(f => ({ id: f, d: duel(c.id, f, lane) })).filter(x => x.d); if (!t && !ds.length) continue;
    out.push({ id: c.id, t, ds, s: (t ? t[2] - 50 + (t[1] === 'S+' ? 1.5 : .7) : -.6) + ds.reduce((n, x) => n + (sure(x.d) - 50) * 1.4, 0) + (need.length && fills(c, need) ? 1.6 : 0), fill: need.length > 0 && fills(c, need) }); }
  return out.sort((a, b) => b.s - a.s);
}
const TIPS = { adc: 'Il est fragile : engage-le quand il s’avance pour un sbire.', mage: 'Bouge sur les côtés et attends qu’il rate son sort principal pour avancer.', apAssassin: 'Garde ta fuite pour son combo et achète un objet de résistance magique tôt.', assassin: 'Reste à pleine vie près de ta tour et achète un peu d’armure tôt.', apFighter: 'Évite les longs combats au début : échange vite, puis recule.', fighter: 'Frappe vite puis recule : il gagne quand le combat dure.', tank: 'Il te fera peu de dégâts au début : prends l’avantage avant ses premiers objets.', engage: 'Reste derrière tes sbires et garde un sort pour esquiver son accroche.', soin: 'Punis-le quand il s’avance, et pense aux objets qui réduisent les soins.' };
const tipVs = id => { const c = find(id); return c ? TIPS[kindOf(c)] : ''; };
const LETTER = l => ({ T: 'Top', J: 'Jungle', M: 'Mid', A: 'ADC', S: 'Support' })[l];
const bar = w => h('i', { className: 'wrb', '--w': `${Math.max(4, Math.min(100, (w - 35) / 30 * 100))}%` });
// Plus de place dans LoL : le joueur choisit lui-même la page à remplacer. Ensuite Pentapick garde cette place.
const FULL = /pages de runes sont prises/; let fullPages = [];
function fullBox(id, b, done) {
  const box = h('div', { className: 'full' }), fill = () => box.replaceChildren(h('strong', {}, 'Plus de place pour tes runes'), h('p', {}, 'Choisis la page à remplacer. Elle sera effacée de LoL. À faire une seule fois : Pentapick garde ensuite sa place.'), ...fullPages.map(p => h('button', { onclick: async () => { box.querySelectorAll('button').forEach(x => x.disabled = true); const t = await sendRunes(id, b, p.id); try { const c = readLs(IMP); if (c.k) localStorage.setItem(IMP, JSON.stringify({ ...c, text: t })); } catch {} done(t); } }, `Remplacer « ${p.name} »`)));
  if (fullPages.length) fill(); window.api.runesList?.().then(l => { l.sort((x, y) => /^(blitz|dpm)/i.test(y.name) - /^(blitz|dpm)/i.test(x.name)); if (JSON.stringify(l) !== JSON.stringify(fullPages) || !box.childNodes.length) { fullPages = l; if (l.length) fill(); } }); return box;
}
async function sendRunes(id, b, replace) { // envoie la page dans le client
  await loadInfo(); const R = riotInfo?.runes || {}, main = b.runes.slice(0, 4), sub = b.runes.slice(4), by = l => l.slice().sort((x, y) => R[x].slot - R[y].slot); if (![...main, ...sub].every(x => R[x]?.treeId)) return 'Les runes ne sont pas encore chargées. Réessaie dans un instant.';
  const kind = kindOf(find(id) || { id, lanes: [b.lane], tags: [] }), sh = [kind === 'adc' ? 5005 : 5008, ['tank', 'engage'].includes(kind) ? 5001 : 5008, 5001], r = await window.api.runesSet({ name: nameOf(id), main: R[main[0]].treeId, sub: R[sub[0]].treeId, ids: [...by(main), ...by(sub), ...sh], ...(replace ? { replace } : {}) });
  if (r?.startsWith('ok:')) return `Page de runes prête dans LoL, à la place de « ${r.slice(3)} ».`;
  return { ok: 'Page de runes prête dans LoL.', plein: 'Toutes tes pages de runes sont prises. Supprimes-en une dans LoL, puis réessaie.', ferme: 'Le client LoL n’est pas ouvert.', attente: 'Un instant…' }[r] || 'LoL a refusé cette page de runes.';
}
const SPELL = { Flash: 4, Dot: 14, Teleport: 12, Heal: 7, Barrier: 21, Smite: 11, Exhaust: 3, Haste: 6, Ghost: 6, Boost: 1, Cleanse: 1, Ignite: 14, Snowball: 32, Mana: 13 };
async function sendAll(id, b, inSelect = true) { // runes, objets et sorts, sur clic seulement
  const runes = await sendRunes(id, b); if (!window.api.itemsSet) return runes; if (/pas ouvert/.test(runes)) return runes;
  const items = (await sendItems(id, b, inSelect)).r, sp = b.spells.map(s => SPELL[s]), spells = !inSelect ? 'ok' : sp.length === 2 && sp.every(Boolean) ? await window.api.spellsSet(sp) : 'erreur';
  const ok = [/prête/.test(runes) && 'runes', items === 'ok' && 'objets', inSelect && spells === 'ok' && 'sorts'].filter(Boolean), no = [!/prête/.test(runes) && runes, items !== 'ok' && 'LoL a refusé la page d’objets.', spells !== 'ok' && 'Choisis tes sorts d’invocateur toi-même.'].filter(Boolean);
  const list = ok.length > 1 ? ok.slice(0, -1).join(', ') + ' et ' + ok.at(-1) : ok[0]; return [list ? `C’est dans LoL : ${list}.${items === 'ok' ? ` En jeu, ouvre la boutique : la page s’appelle « Pentapick ${nameOf(id)} ».` : ''}` : '', runes.match(/à la place de (« .* »)/) ? `Runes mises à la place de ${runes.match(/à la place de (« .* »)/)[1]}.` : '', ...no].filter(Boolean).join(' ');
}
const buildOf = (id, lane) => { const l = META.builds?.list[id]; return l ? l.find(b => b.lane === lane) || l[0] : null; };
// ---- Page Counters ----
if (typeof RENDER !== 'undefined' && document.getElementById('s-counters')) {
  let ctId = null, ctLane = null; const open = (id, ev) => { ctId = id; ctLane = lanesOf(id)[0] || 'M'; show('counters', ev); if (mode === 'counters') RENDER.counters(); }; window.openCounters = open;
  const row = (x, good) => h('button', { className: 'crow', title: `Voir ${nameOf(x.id)}`, onclick: () => open(x.id) }, h('div', { className: 'portrait' }, face2(x.id)), h('div', { className: 'cn' }, h('strong', {}, nameOf(x.id)), h('small', {}, `${fmt(x.d[1])} parties`)), bar(x.d[0]), h('b', { className: good ? 'up' : 'down' }, pct(x.d[0])));
  const card = id => { const all = matchups(id, ctLane), bad = byPct(all.filter(x => x.s < 50).slice(0, 8)), good = byPct(all.filter(x => x.s > 50).slice(-8), true), t = tierOf(id, ctLane), ls = lanesOf(id).filter(l => l === ctLane || matchups(id, l).length);
    return h('div', { className: 'guide' }, h('div', { className: 'ghead', '--art': `url(${splashUrl(id)})` }, h('div', { className: 'portrait' }, face2(id)), h('div', {}, h('h2', {}, nameOf(id)), h('span', {}, LANES[ctLane]), t && h('span', { className: 'tag', '--c': '#ffc938' }, `${t[1]}, ${pct(t[2])}`)), h('span', { className: 'gbtns' }, btn('Runes et objets', e => openStuff(id, e), 'mid'), 'AS'.includes(ctLane) ? btn('Ses duos', e => openDuos(id, ctLane, e), 'mid') : null, btn('Son guide', e => openGuide(id, e), 'mid'))),
      ls.length > 1 ? h('div', { className: 'tabs' }, ls.map(l => h('button', { 'aria-pressed': l === ctLane, onclick: () => { ctLane = l; RENDER.counters(); } }, LANES[l]))) : null,
      all.length < 12 && h('p', { className: 'warn' }, all.length ? `Encore peu de duels relevés pour ${nameOf(id)} : la liste se remplit avec les mises à jour.` : `Pas encore de duels relevés pour ${nameOf(id)}. Ils arrivent avec les mises à jour.`),
      all.length ? h('div', { className: 'gtop two' }, h('div', { className: 'card' }, h('h3', {}, 'Il a du mal contre'), bad.length ? bad.map(x => row(x)) : h('p', {}, 'Personne pour l’instant.')), h('div', { className: 'card' }, h('h3', {}, 'Il est fort contre'), good.length ? good.map(x => row(x, true)) : h('p', {}, 'Personne pour l’instant.'))) : null,
      bad.length ? h('div', { className: 'card' }, h('h3', {}, `Si tu joues ${nameOf(id)}`), h('div', { className: 'ctips' }, bad.slice(0, 3).map(x => h('p', {}, h('strong', {}, `Contre ${nameOf(x.id)} : `), tipVs(x.id))))) : null,
      all.length ? h('p', { className: 'note' }, `Pourcentage de victoires de ${nameOf(id)} dans chaque duel, Émeraude et plus. Classement prudent quand il y a peu de parties. Source : ${CT.source}, patch ${CT.patch}.`) : null); };
  RENDER.counters = () => {
    const old = $('csearch'), q = plain(old?.value || ''), focus = document.activeElement === old, top = $('s-counters').querySelector('.glist')?.scrollTop || 0;
    const input = h('input', { type: 'search', id: 'csearch', placeholder: 'Chercher un champion', 'aria-label': 'Chercher un champion', value: old?.value || '', oninput: () => RENDER.counters() }), list = h('div', { className: 'glist' }, champs.filter(c => plain(c.name).includes(q)).map(c => h('button', { className: 'champ' + (c.id === ctId ? ' cur' : ''), title: c.name, onclick: () => open(c.id) }, face2(c.id))));
    put('counters', h('div', { className: 'gside' }, input, list), ctId ? card(ctId) : h('div', { className: 'intro' }, h('h2', {}, 'Counters'), h('p', {}, 'Choisis un champion : tu vois qui le bat, qui il bat, et comment jouer contre.')));
    list.scrollTop = top; if (focus) { input.focus(); input.setSelectionRange(99, 99); }
  };
  loadCt().then(() => { if (mode === 'counters') RENDER.counters(); });
  window.api.onOpen?.(({ m, id }) => ({ stuff: openStuff, guide: openGuide, counters: open, bilan: openBilan })[m]?.(id));
}

// ---- Import tout seul : dès que tu choisis un champion, puis à chaque changement. Le panneau et la page peuvent être ouverts ensemble : un seul envoie ----
let autoKey = '', autoTimer = null, autoOut = null, foeSig = '', foeTimer = null; const IMP = 'pentapick-import', readLs = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
function autoImport(s, late, out, n = 0) {
  autoOut = out; shopS = s; if (!s) { autoKey = foeSig = ''; clearTimeout(autoTimer); clearTimeout(foeTimer); return; } if (s.demo || !window.api.itemsSet || readLs('pentapick').noAuto) return;
  const me = s.mine?.find(p => p.me), id = byKey(me?.champ)?.id, ar = isAram(s); if (!id || ar && !canAram()) return;
  const lane = me.lane || lanesOf(id)[0] || 'M', k = `${id}|${ar ? s.aram : lane}`; if (k === autoKey && !n) return foesMoved(k, id, lane, ar, late, out); autoKey = k; foeSig = foesNow().sort().join(); clearTimeout(autoTimer);
  autoTimer = setTimeout(async () => {
    if (autoKey !== k) return; const c = readLs(IMP); if (c.k === k && Date.now() - c.t < 9000) { if (c.text) out(c.text); return; } const b = ar ? arBuild(id, s.aram, s.reco) : buildOf(id, lane), again = () => { if (n < 6 && autoKey === k) autoImport(s, late, out, n + 1); };
    if (!b) return again(); const put = o => { try { localStorage.setItem(IMP, JSON.stringify({ k, t: Date.now(), ...o })); } catch {} }; put({}); const text = ar ? await sendAram(id, b, true) : await sendAll(id, b); if (/Réessaie|Un instant/.test(text)) { put({ k: '' }); return again(); }
    put({ text }); if (autoKey === k) out(text);
  }, (ar ? 2000 : me.lock ? 400 : 1300) + (late ? 1200 : 0) + n * 1500);
}
// Un ennemi vient d'apparaître : on refait seulement la page d'objets. Les runes et les sorts que tu as pu changer ne bougent plus.
function foesMoved(k, id, lane, ar, late, out, n = 0) {
  const f = foesNow().sort().join(); if (f === foeSig && !n) return; foeSig = f; clearTimeout(foeTimer);
  foeTimer = setTimeout(async () => {
    const c = readLs(IMP); if (autoKey !== k || !shopS) return; if (c.k !== k || !c.text) { if (n < 6) foesMoved(k, id, lane, ar, late, out, n + 1); return; } if (c.f === f) return;
    const b = ar ? arBuild(id, shopS.aram, shopS.reco) : buildOf(id, lane); if (!b) return; try { localStorage.setItem(IMP, JSON.stringify({ ...c, f })); } catch {}
    const { r, p } = await sendItems(id, b, true, ar), hot = p.filter(x => x.k === 'hot').map(x => x.name).join('. '); if (r !== 'ok') return; const text = FULL.test(c.text) ? c.text : `Page d’objets mise à jour${hot ? `. ${hot}` : ' avec les ennemis visibles'}.`;
    try { localStorage.setItem(IMP, JSON.stringify({ ...readLs(IMP), f, text })); } catch {} if (autoKey === k) out(text);
  }, 1200 + (late ? 1000 : 0));
}
addEventListener('storage', e => { if (e.key !== IMP) return; const c = readLs(IMP); if (c.text && c.k === autoKey) autoOut?.(c.text); }); // l'autre fenêtre l'a fait : même message ici

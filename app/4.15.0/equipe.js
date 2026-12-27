// ---- Synergies d'équipe : pour un champion à son poste, les meilleurs alliés à chacun des quatre autres postes ----
let EQ = { patch: '', date: '', from: '', pairs: {}, lanes: {} };
const L5 = ['T', 'J', 'M', 'A', 'S'];
function cleanEq(d) {
  try { const pairs = {}, lanes = {}, n = {}; for (const k of Object.keys(d.pairs)) { if (!/^[TJMAS]{2}$/.test(k) || L5.indexOf(k[0]) >= L5.indexOf(k[1])) continue; pairs[k] = {};
    for (const [a, x] of Object.entries(d.pairs[k])) if (okId(a)) for (const [b, r] of Object.entries(x)) if (okId(b) && Array.isArray(r) && r[0] >= 25 && r[0] <= 80 && r[1] >= 80 && Math.abs(r[2]) <= 25) { (pairs[k][a] ||= {})[b] = [+r[0], +r[1], +r[2]]; if (r[1] >= 500) for (const q of [a + k[0], b + k[1]]) n[q] = (n[q] || 0) + 1; } }
    for (const [q, c] of Object.entries(n)) if (c >= 3) (lanes[q.slice(0, -1)] ||= []).push(q.slice(-1));
    if (Object.keys(pairs).length) { EQ = { patch: String(d.patch).slice(0, 8), date: String(d.date).slice(0, 10), from: String(d.from).slice(0, 10), pairs, lanes }; return true; } } catch {}
}
async function loadEq() {
  try { cleanEq(JSON.parse(localStorage.getItem('pentapick-equipe'))); } catch {}
  try { const r = await fetch('https://t33270.github.io/Site/equipe.json?t=' + Date.now()); if (!r.ok) return; const d = await r.json(); if (cleanEq(d)) try { localStorage.setItem('pentapick-equipe', JSON.stringify(d)); } catch {} } catch {}
}
const plays = (id, l) => !!tierOf(id, l) || !!find(id)?.lanes.includes(l) || !!EQ.lanes[id]?.includes(l);
const lanesFor = id => L5.filter(l => plays(id, l) || (l === 'A' && SY.list[id]) || (l === 'S' && Object.values(SY.list).some(x => x.w[id])));
const firstLane = id => { const c = CT.list[id]?.lane, l = lanesFor(id), p = find(id)?.lanes[0]; return l.includes(c) ? c : l.includes(p) ? p : l[0] || 'T'; };
const noteOf = r => ({ w: r[0], g: r[1], l: r[2], n: r[0] - r[2] + r[2] * r[1] / (r[1] + 600) - 300 / (r[1] + 150) }); // peu de parties : le duo compte moins
const shy = p => p.l * p.g / (p.g + 600);
function mate(a, la, b, lb) { // ce duo précis, chacun à son poste
  if (L5.indexOf(la) > L5.indexOf(lb)) [a, la, b, lb] = [b, lb, a, la]; const r = EQ.pairs[la + lb]?.[a]?.[b]; return (la === 'A' && lb === 'S' ? pairOf(a, b) : null) || (r ? noteOf(r) : null);
}
function mates(id, la, lb) { // tous les alliés relevés à ce poste, du meilleur au moins bon
  const up = L5.indexOf(la) < L5.indexOf(lb), t = EQ.pairs[up ? la + lb : lb + la] || {}, ids = new Set(up ? Object.keys(t[id] || {}) : Object.keys(t).filter(x => t[x][id])); if (la + lb === 'AS' || la + lb === 'SA') partners(id, lb).forEach(x => ids.add(x.id));
  return [...ids].filter(o => o !== id && find(o)).map(o => ({ id: o, p: mate(id, la, o, lb) })).filter(x => x.p && (x.p.g >= 500 || plays(x.id, lb))).sort((a, b) => b.p.n - a.p.n);
}
const goodMates = (id, la, lb, taken = []) => mates(id, la, lb).filter(x => x.p.l > 0 && !taken.includes(x.id));
const badMates = (id, la, lb) => mates(id, la, lb).filter(x => x.p.l < 0).sort((a, b) => shy(a.p) - shy(b.p));
function dreamTeam(id, lane) { // les cinq qui vont le mieux ensemble, avec tous les rôles couverts. Une estimation
  const others = L5.filter(l => l !== lane), opts = others.map(l => { const g = goodMates(id, lane, l).slice(0, 5); return g.length ? g.map(x => ({ id: x.id, n: shy(x.p) + (x.p.n - 50) / 2 })) : bestPicks(l, [], [id]).filter(x => x.t).slice(0, 3).map(x => ({ id: x.id, n: 0 })); }); if (opts.some(o => !o.length)) return null;
  let best = null; const go = (i, team, n) => { if (i === others.length) { const m = n - 1.5 * lacks([id, ...team]).length; if (!best || m > best.n) best = { n: m, team }; return; }
    for (const o of opts[i]) { if (team.includes(o.id)) continue; let k = n + o.n; team.forEach((t, j) => { const p = mate(t, others[j], o.id, others[i]); if (p) k += shy(p); }); go(i + 1, [...team, o.id], k); } }; go(0, [], 0);
  return best && L5.map(l => ({ lane: l, id: l === lane ? id : best.team[others.indexOf(l)] }));
}
function topDuos(lane) { // les duos les plus forts où ce poste joue
  const out = []; for (const o of L5) { if (o === lane) continue; const k = L5.indexOf(o) > L5.indexOf(lane) ? lane + o : o + lane; if (k === 'AS') { for (const a of Object.keys(SY.list)) for (const s of Object.keys(SY.list[a].w)) out.push([a, s, k]); } else for (const [a, x] of Object.entries(EQ.pairs[k] || {})) for (const b of Object.keys(x)) out.push([a, b, k]); }
  return out.map(([a, s, k]) => ({ a, s, la: k[0], ls: k[1], p: mate(a, k[0], s, k[1]) })).filter(x => x.p.g >= 500 && x.p.l > 0 && find(x.a) && find(x.s)).sort((x, y) => y.p.n - x.p.n).filter((seen => x => { const me = x.la === lane ? x.a : x.s; return (seen[me] = (seen[me] || 0) + 1) <= 2; })({})); // deux duos par champion au plus, pour varier
}
// En sélection : avec ton champion, qui prendre aux postes encore libres. Sans champion, quoi prendre avec tes alliés
function teamState(s, skip = []) {
  const v = versus(s), me = v.us.findIndex(x => x.me), lane = L5[me], out = { lane, asks: [], with: [] }; if (me < 0) return out;
  const k = n => byKey(n)?.id, my = v.us[me].id, lock = s.mine.find(p => p.me)?.lock, allies = v.us.map((x, i) => ({ id: x.id, lane: L5[i], me: x.me })).filter(x => x.id && !x.me), taken = [...v.us, ...v.them].map(x => x.id).concat((s.bans || []).map(k)).filter(Boolean);
  if (my) { out.with = allies.map(a => ({ ...a, p: mate(my, lane, a.id, a.lane) })).filter(x => x.p);
    out.asks = L5.filter((l, i) => !v.us[i].id && !skip.includes(l)).map(l => ({ lane: l, ally: my, list: goodMates(my, lane, l, taken).map(x => ({ ...x, who: my })) })).filter(x => x.list.length); }
  if (!lock && !skip.includes(lane)) { const sum = new Map(), free = taken.filter(x => x !== my); for (const a of allies) for (const x of goodMates(a.id, a.lane, lane, free)) { const o = sum.get(x.id) || { id: x.id, n: (tierOf(x.id, lane)?.[2] || 49) - 50, p: x.p, who: a.id, more: 0 }; if (sum.has(x.id)) { o.more++; if (x.p.n > o.p.n) { o.p = x.p; o.who = a.id; } } o.n += shy(x.p); sum.set(x.id, o); }
    const foe = v.them[me]?.id, list = [...sum.values()].map(o => { const d = foe && duel(o.id, foe, lane); return { ...o, n: o.n + (d ? edge(d) : 0) }; }).sort((a, b) => b.n - a.n); if (list.length) out.asks.unshift({ lane, mine: true, ally: null, list }); }
  return out;
}
const POSTE = { T: 'Top', J: 'Jungle', M: 'Mid', A: 'ADC', S: 'Support' };
const teamTitle = a => a.mine ? `Pour toi, avec ton équipe` : `${POSTE[a.lane]} avec ${nameOf(a.ally)}`;
const eqDay = d => { const t = new Date(d + 'T12:00:00'); return isNaN(t) ? '' : t.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); };
const eqNote = () => `lolstats.gg et metabot.gg, patch ${EQ.patch || SY.patch}${EQ.from ? `, certains relevés datent de ${eqDay(EQ.from)}` : ''}`;

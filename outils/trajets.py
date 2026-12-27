#!/usr/bin/env python3
"""Trajets de jungle : lit trajets.txt, choisit le meilleur ordre par jungler et par côté, écrit trajets.js pour l'appli.
  python3 outils/trajets.py SORTIE.js
Un trajet peu joué est ramené vers la moyenne de ce même trajet chez tous les junglers, pour ne pas suivre le hasard."""
import sys, re, collections, pathlib, json
R = pathlib.Path(__file__).resolve().parent; D = collections.defaultdict(dict); patch = '26.24'; ORD = set('BGWPRK')
for l in (R/'trajets.txt').read_text(encoding='utf8').splitlines():
    if l.startswith('#') or not l.strip(): continue
    c, s, r = l.split('|'); assert s in 'br'; rows = [(o, float(p), float(w)) for o, p, w in (x.split() for x in r.split(','))]
    assert all(set(o) == ORD and len(o) == 6 and 0 < p < 100 and 30 < w < 75 for o, p, w in rows), l; D[c][s] = rows
def games(c):  # combien de parties pour 1 % : le total qui rend tous les pourcentages possibles à la fois
    best = None
    for N in range(250, 6001, 10):
        e = 0
        for l in D[c].values():
            for o, p, w in l:
                if p < 4: n = N*p/100; e += min(abs(round(m*w/100)/m*100-w) for m in range(max(1, int(n*.96)), int(n*1.04)+2))
        if best is None or e < best[0]-.05: best = (e, N)
    return best[1]/100
G = {c: games(c) for c in D}; fam = collections.defaultdict(lambda: [0, 0])  # environ 40 parties pour 1 % de popularité (deux jours de parties)
mean = lambda l: sum(p*w for _, p, w in l)/sum(p for _, p, _ in l)
for c in D:
    for s, l in D[c].items():
        for o, p, w in l: fam[s, o][0] += p*(w-mean(l))*G[c]; fam[s, o][1] += p*G[c]
prior = {k: a/(b+1500) for k, (a, b) in fam.items()}; out = {}
for c in D:
    out[c] = {}
    for s, l in D[c].items():
        m = mean(l); sc = lambda x: (prior[s, x[0]]*500+(x[2]-m)*x[1]*G[c])/(500+x[1]*G[c])
        pop = max(l, key=lambda x: x[1]); best = max([x for x in l if x is pop or x[1] >= 2 and x[1]*G[c] >= 40 and x[2] >= pop[2]+1], key=sc)  # le plus joué, sauf si un autre assez joué gagne au moins 1 point de plus
        out[c][s] = [best[0], best[2], best[1], pop[0], pop[2], pop[1]]; print(c, s, round(G[c], 1), best, 'le plus joué', pop)
gen = {s: max(('BGWPRK', 'RKPWBG', 'RKPWGB'), key=lambda o: prior[s, o]) for s in 'br'}; print(gen, {k: round(v, 2) for k, v in prior.items()})
if len(sys.argv) > 1: pathlib.Path(sys.argv[1]).write_text('// Fait par outils/trajets.py : [meilleur ordre, % de victoires, % de popularité, ordre le plus joué, victoires, popularité]\nconst TRAJ = ' + json.dumps({'patch': patch, 'gen': gen, 'list': out}, separators=(',', ':')) + ';\n', encoding='utf8')

#!/usr/bin/env python3
"""Objets et sorts d'invocateur en ARAM (partie « builds » de aram.json).
  python3 outils/aram_objets.py reste <aram|kiwi>                    champions sans sorts ou sans bottes mesurés
  python3 outils/aram_objets.py ajoute <aram|kiwi> <source> FICHIER  une ligne par champion :
    Nom anglais|patch|parties|objets clés (3, dans l'ordre)|bottes|sorts (2)|départ|ensuite
Noms anglais, séparés par des virgules. Une case vide garde l'ancienne valeur. Une ligne refusée n'est jamais publiée."""
import json, re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; F = R/'aram.json'; k = lambda s: re.sub('[^a-z0-9]', '', s.lower()); O = json.loads((R/'outils/objets.json').read_text())
IDS = [l.split()[0] for l in (R/'outils/champions.txt').read_text().splitlines() if l.strip()]; CH = {k(i): i for i in IDS}; CH.update(wukong='MonkeyKing', renataglasc='Renata', nunuwillump='Nunu', nunuandwillump='Nunu')
SP = {'flash': 'Flash', 'mark': 'Snowball', 'snowball': 'Snowball', 'ghost': 'Haste', 'heal': 'Heal', 'barrier': 'Barrier', 'exhaust': 'Exhaust', 'ignite': 'Dot', 'cleanse': 'Boost', 'clarity': 'Mana'}
BO = {'berserkersgreaves', 'sorcerersshoes', 'platedsteelcaps', 'mercurystreads', 'ionianbootsoflucidity', 'bootsofswiftness', 'gluttonousgreaves', 'symbioticsoles', 'synchronizedsouls'}
# formes finales : la boutique vend l'objet de base
BASE = {'muramana': 'manamune', 'seraphsembrace': 'archangelsstaff', 'fimbulwinter': 'wintersapproach', 'diademofsongs': 'whisperingcirclet'}
def need(o, w):
    if not o: raise ValueError(w)
def items(s, lo, hi):
    out = []
    for x in filter(None, (k(y) for y in s.split(','))):
        x = BASE.get(x, x); need(x in O and x not in BO, 'objet inconnu ' + x); i = O[x]
        if i not in out: out.append(i)
    need(lo <= len(out) <= hi, f'{len(out)} objets'); return out
d = json.loads(F.read_text()); B = d.setdefault('builds', {}); cmd, mode = sys.argv[1:3]; need(mode in ('aram', 'kiwi'), 'mode'); L = B.setdefault(mode, {})
if cmd == 'reste': r = [i for i in IDS if not (L.get(i, {}).get('spells') and L[i].get('boots') and L[i].get('core'))]; print(len(r), 'à compléter'); print('\n'.join(r))
elif cmd == 'ajoute':
    src, f = sys.argv[3:5]; ok = 0
    for l in open(f, encoding='utf8'):
        l = l.rstrip('\n')
        if not l.strip() or l[0] == '#': continue
        try:
            c, patch, g, core, bo, sp, st, ne = [x.strip() for x in (l + '|' * 7).split('|')[:8]]; i = CH.get(k(c)); need(i, 'champion inconnu'); need(re.fullmatch(r'\d\d\.\d{1,2}', patch), 'patch'); e = dict(L.get(i, {})); n = int(re.sub(r'\D', '', g) or 0)
            if core: need(n >= 100, 'trop peu de parties'); e.update(core=items(core.replace("Jak'Sho, The", "Jak'Sho The"), 2, 4), games=n, patch=patch, source=src)
            if bo: need(k(bo) in BO, 'bottes'); e['boots'] = O[k(bo)]
            if sp: s = [SP.get(k(x)) for x in sp.split(',')]; need(len(s) == 2 and all(s) and s[0] != s[1], 'sorts'); e['spells'] = sorted(s, key=lambda x: x != 'Flash'); e['sp'] = src
            if st: e['start'] = [O[k(x)] for x in st.split(',')]
            if ne: e['next'] = [x for x in items(ne, 1, 6) if x not in e.get('core', [])]
            L[i] = e; ok += 1
        except Exception as x: print('REFUSÉ', l[:80], '->', x)
    B[mode] = dict(sorted(L.items())); F.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':'))); print(ok, 'fiches ;', len(L), 'champions,', sum('spells' in e for e in L.values()), 'avec sorts,', sum('boots' in e for e in L.values()), 'avec bottes')

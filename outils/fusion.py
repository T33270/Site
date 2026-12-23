#!/usr/bin/env python3
"""Ajoute des données vérifiées à meta.json (lu par l'appli Pentapick).
  python3 outils/fusion.py reste                 champions sans fiche : Id et poste (URL metabot)
  python3 outils/fusion.py vieux                 fiches à rafraîchir, les plus utiles d'abord
  python3 outils/fusion.py builds FICHIER        ajoute ou remplace des fiches runes et objets
  python3 outils/fusion.py rangs FICHIER PATCH   remplace des listes de S-tier
Une ligne refusée est affichée et n'est jamais publiée."""
import sys, json, re, datetime, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; F = R/'meta.json'; m = json.loads(F.read_text())
CH = dict(l.split() for l in (R/'outils/champions.txt').read_text().split('\n') if l)
SLOTS = {'Domination': ['Electrocute,Dark Harvest,Hail of Blades', 'Cheap Shot,Taste of Blood,Sudden Impact', 'Sixth Sense,Grisly Mementos,Deep Ward', 'Treasure Hunter,Relentless Hunter,Ultimate Hunter'],
 'Inspiration': ['Glacial Augment,Unsealed Spellbook,First Strike', 'Hextech Flashtraption,Magical Footwear,Cash Back', 'Triple Tonic,Time Warp Tonic,Biscuit Delivery', 'Cosmic Insight,Approach Velocity,Jack Of All Trades'],
 'Precision': ['Press the Attack,Lethal Tempo,Fleet Footwork,Conqueror', 'Absorb Life,Triumph,Presence of Mind', 'Legend: Alacrity,Legend: Haste,Legend: Bloodline', 'Coup de Grace,Cut Down,Last Stand'],
 'Resolve': ['Grasp of the Undying,Aftershock,Guardian', 'Demolish,Font of Life,Shield Bash', 'Conditioning,Second Wind,Bone Plating', 'Overgrowth,Revitalize,Unflinching'],
 'Sorcery': ["Summon Aery,Arcane Comet,Stormraider's Surge,Deathfire Touch", 'Axiom Arcanist,Manaflow Band,Nimbus Cloak', 'Transcendence,Celerity,Absolute Focus', 'Scorch,Waterwalking,Gathering Storm']}
IDS = {'Domination': '8112,8128,9923 8126,8139,8143 8137,8140,8141 8135,8105,8106', 'Inspiration': '8351,8360,8369 8306,8304,8321 8313,8352,8345 8347,8410,8316', 'Precision': '8005,8008,8021,8010 9101,9111,8009 9104,9105,9103 8014,8017,8299', 'Resolve': '8437,8439,8465 8446,8463,8401 8429,8444,8473 8451,8453,8242', 'Sorcery': '8214,8229,8230,8992 8224,8226,8275 8210,8234,8233 8237,8232,8236'}
key = lambda s: re.sub('[^a-z]', '', s.lower())
RUNES = {key(n): (int(i), t, k) for t in SLOTS for k, (ns, xs) in enumerate(zip(SLOTS[t], IDS[t].split())) for n, i in zip(ns.split(','), xs.split(','))}
SPELLS = {'flash': 'Flash', 'ignite': 'Dot', 'teleport': 'Teleport', 'smite': 'Smite', 'exhaust': 'Exhaust', 'ghost': 'Haste', 'heal': 'Heal', 'barrier': 'Barrier', 'cleanse': 'Boost'}
BOOTS = {3006, 3008, 3009, 3020, 3047, 3111, 3158, 3168, 3170, 3171, 3172, 3173, 3174, 3175, 3176, 3013, 3010, 2422}
def need(ok, why):
    if not ok: raise ValueError(why)
def items(s, lo, hi, boots=False):
    x = [int(i) for i in s.split(',') if i.strip()]; need(lo <= len(x) <= hi, f'{len(x)} objets'); need(all(1000 <= i <= 9999 for i in x), 'identifiant hors limites'); need(len(set(x)) == len(x), 'objet en double')
    if not boots: need(not set(x) & BOOTS, 'bottes parmi les objets')
    return x
def build(l):
    p = [x.strip() for x in l.split('|')]; need(len(p) == 10, '10 colonnes attendues'); cid, lane, patch, games, ru, sp, st, bo, co, ne = p
    need(cid in CH, 'champion inconnu'); need(lane in 'TJMAS' and len(lane) == 1, 'poste'); need(re.fullmatch(r'\d\d\.\d{1,2}', patch), 'patch'); need(int(games) >= 300, 'trop peu de parties')
    names = [key(x) for x in ru.split(',')]; need(len(names) == 6 and all(n in RUNES for n in names), 'runes inconnues : ' + ru); r = [RUNES[n] for n in names]
    need(len({t for _, t, _ in r[:4]}) == 1 and sorted(k for _, _, k in r[:4]) == [0, 1, 2, 3], 'arbre principal incohérent'); need(r[4][1] == r[5][1] != r[0][1] and r[4][2] != r[5][2] and 0 not in (r[4][2], r[5][2]), 'arbre secondaire incohérent')
    r[:4] = sorted(r[:4], key=lambda x: x[2]); s = [SPELLS.get(key(x)) for x in sp.split(',')]; need(len(s) == 2 and all(s) and s[0] != s[1], 'sorts d’invocateur'); need((lane == 'J') == ('Smite' in s), 'Châtiment et poste ne vont pas ensemble')
    need(int(bo) in BOOTS, 'bottes'); c = items(co, 2, 4); need(not set(c) & {1101, 1102, 1103}, 'familier de jungle parmi les objets'); n = [i for i in items(ne, 1, 8) if i not in c]; need(n, 'choix suivants')
    return cid, {'lane': lane, 'patch': patch, 'games': int(games), 'runes': [x[0] for x in r], 'spells': s, 'start': items(st, 1, 4), 'boots': int(bo), 'core': c, 'next': n[:6]}
def rang(l, new):
    k, lane, t, lst = [x.strip() for x in l.split('|')]; need(k in {r['k'] for r in m['ranks']}, 'rang'); need(lane in 'TJMAS' and t in ('S+', 'S'), 'poste ou niveau'); out = []
    for e in lst.split(','): cid, w = e.strip().split(':'); need(cid in CH, 'champion inconnu ' + cid); need(40 < float(w) < 62, 'taux'); out.append([cid, t, float(w)])
    new.setdefault((k, lane), []).extend(out)
def done():
    today = datetime.date.today().isoformat(); m['rev'] = m.get('rev', 0) + 1 if m['date'] == today else 1; m['date'] = max(m['date'], today); F.write_text(json.dumps(m, ensure_ascii=False, indent=1))
cmd = sys.argv[1] if len(sys.argv) > 1 else ''; L = m['builds']['list']
if cmd == 'reste':
    U = dict(T='TOP', J='JUNGLE', M='MIDDLE', A='BOTTOM', S='UTILITY'); print('\n'.join(f'{c} {l} {U[l]}' for c, l in CH.items() if c not in L))
elif cmd == 'vieux':
    U = dict(T='TOP', J='JUNGLE', M='MIDDLE', A='BOTTOM', S='UTILITY'); top = {(x[0], l) for r in m['ranks'] for l, z in r['tiers'].items() for x in z}
    rows = [((c, b['lane']) not in top, [int(x) for x in b['patch'].split('.')], c, b['lane']) for c, z in L.items() for b in z if b['patch'] != m['patch']]
    print('\n'.join(f'{c} {l} {U[l]}' for _, _, c, l in sorted(rows)))
elif cmd in ('builds', 'rangs'):
    ok = bad = 0; new = {}
    for l in open(sys.argv[2], encoding='utf8'):
        l = l.strip()
        if not l or l[0] == '#': continue
        try:
            if cmd == 'builds': cid, b = build(l); L[cid] = [x for x in L.get(cid, []) if x['lane'] != b['lane']] + [b]
            else: rang(l, new)
            ok += 1
        except Exception as e: bad += 1; print('REFUSÉ', l[:90], '->', e)
    for (k, lane), v in new.items():
        ids = [x[0] for x in v]
        same = [ln for ln in 'TJMAS' if ln != lane for r in m['ranks'] if r['k'] == k for z in [new.get((k, ln)) or r['tiers'].get(ln) or []] if len(set(ids) & {x[0] for x in z}) > len(ids) * .7]
        if len(ids) < 6 or len(set(ids)) < len(ids) or same: print('REFUSÉ', k, lane, 'liste trop courte, en double, ou copie du poste', same); bad += 1; continue
        next(r for r in m['ranks'] if r['k'] == k)['tiers'][lane] = v
        if k == 'emerald': m['tiers'][lane] = v
    if cmd == 'rangs' and new and re.fullmatch(r'\d\d\.\d{1,2}', sys.argv[3]): m['patch'] = sys.argv[3]
    if ok: done()
    print(ok, 'lignes gardées,', bad, 'refusées,', len(L), 'champions avec fiche')
else: print(__doc__)

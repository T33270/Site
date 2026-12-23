#!/usr/bin/env python3
"""Duels entre champions (counters.json, lu par l'appli Pentapick).
  python3 outils/counters.py reste            champions sans duels : Id et poste (URL metabot)
  python3 outils/counters.py vieux            les plus anciens d'abord
  python3 outils/counters.py ajoute FICHIER   ajoute ou remplace des fiches
Une ligne par champion :  Braum|S|26.24|Galio:71.74:46,Xerath:63.41:41,...   (adversaire en anglais : % de victoires du champion : parties)"""
import json, sys, datetime, pathlib, re, statistics
R = pathlib.Path(__file__).resolve().parent.parent; F = R/'counters.json'
CH = {}
for l in (R/'outils/champions.txt').read_text().splitlines():
    p = re.split(r'[|\s]+', l.strip())
    if len(p) > 1: CH[p[0]] = p[1][0]
ROLE = dict(T='TOP', J='JUNGLE', M='MIDDLE', A='BOTTOM', S='UTILITY')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
NAME = {norm(i): i for i in CH}; NAME.update(wukong='MonkeyKing', renataglasc='Renata', nunuwillump='Nunu', nunuandwillump='Nunu')
d = json.loads(F.read_text()) if F.exists() else {'v': 1, 'patch': '', 'date': '2026-01-01', 'rev': 0, 'source': 'metabot.gg', 'list': {}}
cmd = sys.argv[1] if len(sys.argv) > 1 else ''
if cmd == 'reste':
    for i, l in CH.items():
        if i not in d['list']: print(i, l, ROLE[l])
elif cmd == 'vieux':
    for i in sorted(d['list'], key=lambda i: d['list'][i]['le']): print(i, d['list'][i]['lane'], ROLE[d['list'][i]['lane']], d['list'][i]['le'])
elif cmd == 'ajoute':
    t = datetime.date.today().isoformat(); ok = 0; bad = []
    for l in open(sys.argv[2], encoding='utf8'):
        l = l.strip()
        if not l: continue
        try:
            i, lane, patch, rows = l.split('|'); i = NAME.get(norm(i)); assert i, 'champion inconnu'; assert lane in ROLE, 'poste'; assert re.fullmatch(r'\d\d\.\d{1,2}', patch), 'patch'
            vs = {}
            for r in rows.split(','):
                n, w, g = r.rsplit(':', 2); n = NAME.get(norm(n)); assert n, 'adversaire inconnu ' + r; assert n != i and n not in vs, 'doublon ' + n
                dec = len(w.split('.')[1]) if '.' in w else 0; w, g = float(w), int(g); assert 5 <= w <= 95 and 1 <= g < 1e6, 'chiffres ' + r; assert abs(w * g / 100 - round(w * g / 100)) < .02 + g * .006 * 10 ** -dec, f'{r} : ce pourcentage est impossible avec ce nombre de parties'; vs[n] = [round(w, 1), g]
            assert len(vs) >= 12, 'moins de 12 adversaires'
            gap = [abs(w + o['vs'][i][0] - 100) for n, (w, g) in vs.items() if (o := d['list'].get(n)) and o['lane'] == lane and o['patch'] == patch and i in o['vs'] and min(g, o['vs'][i][1]) >= 30]
            assert len(gap) < 3 or statistics.median(gap) < 4, f'contredit les autres fiches (écart {statistics.median(gap) if gap else 0:.1f})'
            d['list'][i] = {'lane': lane, 'patch': patch, 'le': t, 'vs': vs}; ok += 1
        except Exception as e: bad.append((l[:30], str(e) or repr(e)))
    if ok:
        d['rev'] = d['rev'] + 1 if d['date'] == t else 1; d['date'] = t; d['patch'] = max((x['patch'] for x in d['list'].values()), key=lambda p: tuple(map(int, p.split('.'))))
        F.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"'))
    print(ok, 'fiches ajoutées,', len(d['list']), 'sur', len(CH))
    for b in bad: print('REFUSÉ', *b)
else: print(__doc__)

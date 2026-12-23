#!/usr/bin/env python3
"""python3 outils/tft.py FICHIER.json : vérifie des compos TFT puis remplace tft.json. Même format que tft.json."""
import json, sys, datetime, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; F = R/'tft.json'; old = json.loads(F.read_text()); d = json.loads(open(sys.argv[1], encoding='utf8').read()); bad = []
for c in d.get('comps', []):
    try:
        assert c['tier'] in ('S', 'A') and 3 <= len(c['name']) <= 40, 'nom ou tier'; assert 1 < c['avg'] < 8 and 0 < c['win'] < c['top4'] < 100, 'chiffres'
        assert 7 <= len(c['units']) <= 11 and all(len(u) == 3 and u[1] in (0, 2, 3) and len(u[2]) <= 3 for u in c['units']), 'champions'; assert sum(len(u[2]) == 3 for u in c['units']) >= 1, 'objets du porteur'
        assert len(c['plan']) == 3 and all(20 < len(p) < 400 for p in c['plan']) and 10 < len(c['tip']) < 300 and c['style'] and c['diff'] in ('Facile', 'Moyen', 'Difficile'), 'texte'
    except Exception as e: bad.append((c.get('name'), repr(e)))
if bad or len(d.get('comps', [])) < 6 or not re.fullmatch(r'\d\d\.\d\w?', str(d.get('patch'))): sys.exit(f'REFUSÉ {bad or "moins de 6 compos ou patch illisible"}')
t = datetime.date.today().isoformat(); out = {'v': 1, 'set': int(d['set']), 'patch': d['patch'], 'date': max(t, old['date']), 'rev': old['rev'] + 1 if t <= old['date'] else 1, 'source': d['source'], 'comps': d['comps']}
F.write_text(json.dumps(out, ensure_ascii=False, indent=1)); print(len(d['comps']), 'compos publiées, patch', d['patch'])

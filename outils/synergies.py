#!/usr/bin/env python3
"""Duos ADC + support (synergies.json, lu par l'appli Pentapick).
  python3 outils/synergies.py ajoute lolstats 26.24 FICHIER   Jinx|Lulu 52.5 13228 1.5,...    support, % de victoires ensemble, parties, synergie affichée
  python3 outils/synergies.py ajoute metabot 26.24 FICHIER    Ashe|Sona 53.3 51.0 1768,...    support, % de victoires ensemble, % attendu, parties
Une ligne par ADC, une seule source par ADC. Remplace la fiche existante."""
import json, sys, datetime, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; F = R/'synergies.json'
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
NAME = {norm(i): i for i in (re.split(r'[|\s]+', l.strip())[0] for l in (R/'outils/champions.txt').read_text().splitlines() if l.strip())}; NAME.update(wukong='MonkeyKing', renataglasc='Renata')
SRC = {'lolstats': ['lolstats.gg', 'Platine et plus'], 'metabot': ['metabot.gg', 'tous rangs']}
d = json.loads(F.read_text()) if F.exists() else {'v': 1, 'patch': '', 'date': '2026-01-01', 'rev': 0, 'list': {}}
if len(sys.argv) == 5 and sys.argv[1] == 'ajoute' and sys.argv[2] in SRC and re.fullmatch(r'\d\d\.\d{1,2}', sys.argv[3]):
    t = datetime.date.today().isoformat(); ok = 0; bad = []
    for l in open(sys.argv[4], encoding='utf8'):
        if not l.strip(): continue
        try:
            i, rows = l.strip().split('|'); i = NAME.get(norm(i)); assert i, 'champion inconnu'; w = {}
            for r in rows.split(','):
                n, a, b, c = r.split(); n = NAME.get(norm(n)); assert n and n != i and n not in w, 'support inconnu ou en double : ' + r
                a, b, c = float(a), float(b), float(c); g, lift = (int(b), c) if sys.argv[2] == 'lolstats' else (int(c), round(a - b, 1))
                assert 35 <= a <= 70 and 300 <= g < 1e7 and abs(lift) <= 12, 'chiffres étranges : ' + r; w[n] = [a, g, lift]
            assert len(w) >= 4, 'moins de 4 supports'; d['list'][i] = {'src': SRC[sys.argv[2]][0], 'rank': SRC[sys.argv[2]][1], 'patch': sys.argv[3], 'le': t, 'with': w}; ok += 1
        except Exception as e: bad.append((l[:30], str(e) or repr(e)))
    if ok:
        d['rev'] = d['rev'] + 1 if d['date'] == t else 1; d['date'] = t; d['patch'] = max((x['patch'] for x in d['list'].values()), key=lambda p: tuple(map(int, p.split('.'))))
        F.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"'))
    print(ok, 'ADC ajoutés,', len(d['list']), 'en tout,', sum(len(x['with']) for x in d['list'].values()), 'duos')
    for b in bad: print('REFUSÉ', *b)
else: print(__doc__)

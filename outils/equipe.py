#!/usr/bin/env python3
"""Duos d'équipe, toutes paires de postes sauf ADC + support (voir synergies.py) : écrit equipe.json, lu par l'appli.
  python3 outils/equipe.py
Lit duos/lolstats.txt (lolstats.gg/en/duo-synergy, Platine et plus, 100 meilleurs duos par paire) :
  une ligne « JM » pour la paire, puis Hecarim:Annie 57.2 507 6.8,... ;   victoires ensemble, parties, synergie
et duos/metabot.txt (metabot.gg/en/league/champion/<Id>/synergies, tous rangs), une ligne par champion, poste et poste de l'allié :
  Sion|J|M|Lux 59.1 3.4 399,...   victoires ensemble, synergie, parties
Une ligne « @ 2026-12-15 » donne la date de la copie lue pour les lignes qui suivent. Moins de 80 parties : ignoré.
Si un duo est dans les deux, lolstats gagne (plus de parties)."""
import json, re, datetime, pathlib, collections
R = pathlib.Path(__file__).resolve().parent; P = 'TJMAS'; norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
NAME = {norm(i): i for i in (re.split(r'[|\s]+', l.strip())[0] for l in (R/'champions.txt').read_text().splitlines() if l.strip())}
NAME.update(wukong='MonkeyKing', renataglasc='Renata', nunuwillump='Nunu'); out = {}; bad = []; n = collections.Counter(); DATES = []
def add(la, a, lb, b, w, g, l, src):
    x, y = NAME.get(norm(a)), NAME.get(norm(b))
    if not x or not y or x == y or la == lb or not (30 <= w <= 76 and abs(l) <= 25): bad.append((la, a, lb, b, w, g, l)); return
    if src and g < 80: return
    if P.index(la) > P.index(lb): la, x, lb, y = lb, y, la, x
    k = out.setdefault(la+lb, {}).setdefault(x, {})
    if y not in k or not src: k[y] = [w, g, l] + ([1] if src else []); n[src] += 1
for f, src in (('metabot.txt', 1), ('lolstats.txt', 0)):
    if not (R/'duos'/f).exists(): continue
    pair = ''
    for line in (R/'duos'/f).read_text(encoding='utf8').splitlines():
        line = line.strip()
        if not line or line[0] == '#': continue
        if line[0] == '@': DATES.append(line[1:].strip())
        elif src:
            a, la, lb, rows = line.split('|')
            for r in filter(None, rows.split(',')):
                m = re.fullmatch(r"\s*(.+?) ([\d.]+) ([+\-−]?[\d.]+) (\d+)\s*", r)
                if m and la != lb: add(la, a, lb, m[1], float(m[2]), int(m[4]), float(m[3].replace('−', '-')), 1)
                elif not m: bad.append((line[:20], r))
        elif re.fullmatch('[TJMAS]{2}', line): pair = line
        else:
            for c in line.split(';'):
                a, rows = c.split(':')
                for r in rows.split(','): b, w, g, l = r.split(); add(pair[0], a, pair[1], b, float(w), int(g), float(l), 0)
(R.parent/'equipe.json').write_text(json.dumps({'v': 1, 'patch': '26.24', 'date': datetime.date.today().isoformat(), 'from': min(DATES or [datetime.date.today().isoformat()]), 'pairs': out}, separators=(',', ':')).replace('},"', '},\n"'))
print({k: sum(map(len, v.values())) for k, v in out.items()}, dict(n)); [print('REFUSÉ', *b) for b in bad]

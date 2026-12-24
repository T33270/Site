#!/usr/bin/env python3
"""Force des champions en ARAM (aram.json, lu par l'appli Pentapick).
  python3 outils/aram.py <aram|kiwi> <patch> FICHIER      une ligne par champion : Nom anglais|% de victoires|parties
kiwi = ARAM du chaos (Mayhem). Refuse une liste incomplète ou des chiffres impossibles."""
import json, sys, datetime, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; F = R/'aram.json'; SRC = {'aram': 'metabot.gg', 'kiwi': 'playaram.gg'}
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
IDS = [re.split(r'[|\s]+', l.strip())[0] for l in (R/'outils/champions.txt').read_text().splitlines() if l.strip()]
NAME = {norm(i): i for i in IDS}; NAME.update(wukong='MonkeyKing', renataglasc='Renata', nunuwillump='Nunu', nunuandwillump='Nunu')
mode, patch, f = sys.argv[1:4]; assert mode in SRC and re.fullmatch(r'\d\d\.\d{1,2}', patch); out = {}; bad = []
for l in open(f, encoding='utf8'):
    p = l.strip().split('|')
    if len(p) < 2: continue
    i = NAME.get(norm(p[0])); w = float(p[1].strip(' %')); g = re.sub(r'\D', '', p[2]) if len(p) > 2 else ''
    if not i or not 35 < w < 65: bad.append(l.strip()); continue
    if g and int(g) < 3000: bad.append(l.strip() + '  (trop peu de parties)'); continue
    out[i] = round(w, 1)
m = sum(out.values()) / max(1, len(out)); assert len(out) >= 160, f'liste incomplète : {len(out)}'; assert 48 < m < 52, f'moyenne étrange : {m}'
d = json.loads(F.read_text()) if F.exists() else {'v': 1, 'modes': {}}; t = datetime.date.today().isoformat(); d['date'] = t; d['modes'][mode] = {'patch': patch, 'date': t, 'source': SRC[mode], 'list': dict(sorted(out.items()))}
F.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':'))); print(mode, len(out), 'champions, moyenne', round(m, 2)); print('refusés', bad); print('absents', [i for i in IDS if i not in out])

# Mettre à jour la méta de Pentapick

L'appli lit `meta.json` à chaque lancement. On ne le modifie jamais à la main : on passe par `outils/fusion.py`, qui refuse les lignes incohérentes.

## Runes et objets
Page : `https://metabot.gg/en/league/champion/<Id>/build?role=<TOP|JUNGLE|MIDDLE|BOTTOM|UTILITY>` (Émeraude et plus).
Une ligne par champion, 10 colonnes :

    Syndra|M|26.24|46062|Arcane Comet,Manaflow Band,Transcendence,Scorch,Triple Tonic,Cosmic Insight|Flash,Teleport|1056,2003|3175|2503,4629,3089|3157,3135,3137

Id, poste (T J M A S), patch affiché, nombre de parties, 6 runes en anglais (principale, 3 du même arbre, 2 du second), 2 sorts, objets de départ, bottes, 2 à 4 objets clés dans l'ordre (sans bottes ni familier de jungle), choix suivants.
Les identifiants d'objets sont dans les adresses des images de la page. Ne rien deviner : s'il manque une information, on saute le champion.

## S-tier par rang
Émeraude : `https://u.gg/lol/<top-lane|jungle|mid-lane|adc|support>-tier-list`. Autres rangs : `https://lolstats.gg/tier-list/<poste>/<gold|platinum|diamond>`.
Vérifier que la page annonce bien le bon poste : une mauvaise adresse renvoie la liste des mid.

    diamond|T|S|Camille:51.3,Malphite:50.7

## TFT
Source : `https://tftanalytics.com/en/` (liste, puis une page par compo). Prendre toutes les compos S et les meilleures A, 10 à 12 en tout, une page chacune.
Écrire un fichier au format de `tft.json` puis `python3 outils/tft.py fichier.json`.
`units` : [nom anglais, étoiles visées (3, 2, ou 0 si non précisé), objets en anglais]. `plan` : 3 textes courts en français (étapes 2, 3 et 4), rédigés avec nos propres mots, jamais une traduction phrase par phrase. `tip` : un conseil court. `diff` : Facile, Moyen ou Difficile.
Ne jamais afficher de taux de victoire d'optimisations (augments) : Riot l'interdit.

## Duels (counters)
Fichier `counters.json`. Page : `https://metabot.gg/en/league/champion/<Id>/counters?role=<TOP|JUNGLE|MIDDLE|BOTTOM|UTILITY>`, tableau des adversaires.
Une ligne par champion, avec tous les adversaires affichés (nom anglais, % de victoires du champion, parties) :

    Darius|T|26.24|Zaahen:42.9:399,Akali:43.4:205,Renekton:46.7:488

Attention au sens : si la colonne s'appelle « Their win rate » (« Win rate shown is the OPPONENT's »), c'est le taux de l'adversaire, il faut noter 100 moins le chiffre. Si elle s'appelle « Win Rate », c'est celui du champion, on le garde tel quel. Vérifier l'intitulé sur chaque page : les deux existent.

`python3 outils/counters.py reste` (manquants), `vieux` (à rafraîchir), `ajoute FICHIER`. L'outil refuse les chiffres impossibles et les fiches qui se contredisent. Ne rien deviner : si le tableau manque, on saute le champion.

## ARAM
Fichier `aram.json`, deux listes complètes (nom anglais, % de victoires, parties si affichées), une ligne par champion :
- ARAM du chaos : `https://playaram.gg/en/tuong` puis `python3 outils/aram.py kiwi <patch> FICHIER`
- ARAM normal : `https://metabot.gg/en/league/aram/tier-list` puis `python3 outils/aram.py aram <patch> FICHIER`

L'outil refuse une liste incomplète ou étrange. Jamais de taux de victoire d'optimisations (augments) : Riot l'interdit.

### Objets et sorts en ARAM (partie `builds` de `aram.json`)
Une page par champion :
- ARAM normal : `https://mid.gg/champion/<Id>/aram` (sorts, objets de départ, bottes, objets clés, nombre de parties), source `mid.gg`
- ARAM du chaos : `https://playaram.gg/en/tuong/<id en minuscules>` (sorts et bottes les plus joués, premier build complet et ses parties), source `playaram.gg`

`python3 outils/aram_objets.py reste <aram|kiwi>` donne les champions à compléter, puis `python3 outils/aram_objets.py ajoute <aram|kiwi> <source> FICHIER`. Format en tête de l'outil. Prendre les sorts et les bottes les plus joués, pas ceux qui gagnent le plus sur très peu de parties. Ne rien inventer : une case inconnue reste vide.

## Synergies (duos de bot)
Fichier `synergies.json`, une seule source par ADC :
- Jinx, Kaisa, Caitlyn, Ezreal, Jhin : `https://lolstats.gg/en/bot-synergy` (Platine et plus, 100 premiers duos), puis `python3 outils/synergies.py ajoute lolstats <patch> FICHIER`
- Les autres ADC : `https://metabot.gg/en/league/duos` (tous rangs, demander tous les duos d'une dizaine d'ADC à la fois), puis `python3 outils/synergies.py ajoute metabot <patch> FICHIER`

Format en tête de l'outil. Recopier les chiffres tels quels, ne rien deviner.

## Trajets de jungle
`outils/trajets.txt` : relevés par jungler et par côté, page `https://www.leagueofgraphs.com/champions/jungle-paths/<champion>` (Platine et plus). Garder les trajets complets de 6 camps, sans ceux qui refont un camp ; si un ordre apparaît deux fois, garder le premier.
`python3 outils/trajets.py SORTIE.js` choisit le meilleur ordre et écrit `trajets.js`, un fichier de l'appli (il part avec une version de l'appli, pas avec la mise à jour des données).

## Synergies d'équipe (equipe.json)
`python3 outils/equipe.py` refait `equipe.json` depuis `outils/duos/lolstats.txt` (9 pages lolstats.gg/en/duo-synergy : `/`, `/top-jungle`, `/top-middle`, `/top-bottom`, `/top-utility`, `/jungle-bottom`, `/jungle-utility`, `/middle-bottom`, `/middle-utility`) et `outils/duos/metabot.txt` (une fiche par champion, metabot.gg/en/league/champion/<Id>/synergies).
Format metabot : `Sion|J|M|Zoe 63.4 +8.3 265,...` (champion, son poste, poste de l'allié, puis allié, % ensemble, synergie, parties), après une ligne `@ date de la copie`. Ne garder que les postes réellement joués. Moins de 80 parties : ignoré. ADC avec support : c'est `synergies.json`.

// ---- Onglet Overlays ----
let ovs = null; const newShell = !!window.api.ovGet;
const ovSave = () => { window.api.ovSet(ovs.cfg); RENDER.overlays(); };
if (newShell) { window.api.onOv(s => { ovs = { ...s, cfg: migrate(s.cfg) }; if (mode === 'overlays') RENDER.overlays(); }); window.api.ovGet().then(s => { ovs = { ...s, cfg: migrate(s.cfg) }; }); }
let auto = null; const setAuto = p => { auto = { ...auto, ...p }; window.api.autoSet(auto); RENDER.overlays(); };
function autoBox() { // panneau de sélection et lancement avec Windows
  if (!window.api.autoGet) return h('p', { className: 'warn' }, 'Le panneau de sélection des champions demande la dernière version de Pentapick. ', h('button', { className: 'link', onclick: () => window.api.site() }, 'La télécharger'));
  if (!auto) { window.api.autoGet().then(a => { auto = a; RENDER.overlays(); }); return null; }
  const chk = (k, t, d) => h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: auto[k], onchange: e => setAuto({ [k]: e.target.checked }) }), h('span', {}, h('strong', {}, t), h('small', {}, d)));
  return [h('h2', { className: 'ovh' }, 'Pendant la sélection des champions'), h('div', { className: 'card ovauto' }, h('div', {}, chk('panel', 'Panneau à côté du client LoL', 'Meilleurs picks, bans, counters, runes et objets'), chk('auto', 'Lancer Pentapick avec Windows', 'Il attend en petit près de l’horloge et s’ouvre tout seul')), btn('Essayer le panneau', () => window.api.panel('demo'), 'mid'))];
}
RENDER.overlays = () => {
  if (!newShell) return put('overlays', h('div', { className: 'intro' }, h('div', { className: 'art', html: ART.overlay() }), h('p', {}, 'Les overlays ont besoin de la dernière version de Pentapick. Il faut la retélécharger une fois.'), btn('Télécharger la nouvelle version', () => window.api.site())));
  if (!ovs) { window.api.ovGet().then(s => { ovs = { ...s, cfg: migrate(s.cfg) }; RENDER.overlays(); }); return; }
  loadInfo(); const c = ovs.cfg, y = $('s-overlays').scrollTop, demo = DEMO(), range = (label, k, a, b, st, f) => h('label', { className: 'ovrange' }, h('span', {}, `${label} : ${f(c[k])}`), h('input', { type: 'range', min: a, max: b, step: st, value: c[k], onchange: e => { c[k] = +e.target.value; ovSave(); } }));
  put('overlays', h('div', { className: 'ovtop' }, h('button', { className: 'big switch', 'aria-pressed': c.on, onclick: () => { c.on = !c.on; ovSave(); } }, c.on ? 'Overlays activés' : 'Overlays désactivés'),
    h('button', { className: 'mid', disabled: !c.on, onclick: () => window.api.ovMode(ovs.mode === 'demo' ? '' : 'demo') }, ovs.mode === 'demo' ? 'Arrêter l’essai' : 'Essayer sur le bureau'), h('button', { className: 'mid', disabled: !c.on, onclick: () => window.api.ovMode('edit') }, 'Déplacer'), h('strong', { className: 'ovlive' + (ovs.live ? ' on' : '') }, ovs.live ? 'Partie détectée' : 'En attente d’une partie')),
    ovs.hud?.win === 2 ? null : h('p', { className: 'warn' }, 'Dans LoL, choisis « Fenêtré sans bordure » dans les options vidéo, sinon les overlays restent cachés derrière le jeu.'),
    h('p', { className: 'note' }, ovs.hud ? 'Les camps et le sort à monter se placent tout seuls, d’après tes réglages d’interface de LoL.' : ovs.hud === null ? 'Je n’ai pas trouvé tes réglages LoL. En partie, fais Alt + O pour poser les camps sur ta mini-carte et les cases sur tes sorts.' : 'Avec la dernière version de Pentapick, les camps et les sorts se placent tout seuls. ', ovs.hud === undefined ? btn('La télécharger', () => window.api.site()) : null),
    ...[autoBox()].flat(), h('h2', { className: 'ovh' }, 'Pendant la partie'),
    h('div', { className: 'ovgrid' }, Object.entries(WIDGETS).map(([id, w]) => { const on = isOn(c, id); return h('div', { className: 'ovcard' + (on ? '' : ' off') }, h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: e => { c.w[id] = { ...c.w[id], on: e.target.checked }; ovSave(); } }), h('span', {}, h('strong', {}, w.name), h('small', {}, w.desc))), h('div', { className: 'ovprev' }, drawWidget(id, demo, c, DEMO_INFO())),
      id === 'jungle' ? h('div', { className: 'ovroutes' }, Object.entries(ROUTES).map(([k, r]) => h('button', { 'aria-pressed': c.route === k, onclick: () => { c.route = k; ovSave(); } }, r[0]))) : null); })),
    h('div', { className: 'card ovopts' }, range('Objectif de CS par minute', 'goal', 4, 10, .5, v => dec(v)), c.gold ? range('Objectif d’or par minute', 'gold', 250, 600, 25, v => v) : null, c.kda ? range('Objectif de KDA', 'kda', 1, 8, .5, v => dec(v)) : null, range('Taille', 'size', .7, 1.5, .1, v => Math.round(v * 100) + ' %'), range('Opacité', 'alpha', .4, 1, .1, v => Math.round(v * 100) + ' %')),
    h('p', { className: 'note' }, `Raccourcis en jeu : Alt + P pour cacher ou afficher, Alt + O pour déplacer.${ovs.keys.hide && ovs.keys.edit ? '' : ' Un autre logiciel utilise déjà l’un de ces raccourcis.'} Les overlays lisent les données que LoL met à disposition des applis, et ne suivent jamais les sorts ennemis. Pentapick n’est pas approuvé par Riot Games.`));
  $('s-overlays').scrollTop = y;
};

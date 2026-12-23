// ---- Onglet Overlays ----
let ovs = null; const newShell = !!window.api.ovGet;
const ovSave = () => { window.api.ovSet(ovs.cfg); RENDER.overlays(); };
if (newShell) { window.api.onOv(s => { ovs = { ...s, cfg: migrate(s.cfg) }; if (mode === 'overlays') RENDER.overlays(); }); window.api.ovGet().then(s => { ovs = { ...s, cfg: migrate(s.cfg) }; }); }
RENDER.overlays = () => {
  if (!newShell) return put('overlays', h('div', { className: 'intro' }, h('div', { className: 'art', html: ART.overlay() }), h('p', {}, 'Les overlays ont besoin de la dernière version de Pentapick. Il faut la retélécharger une fois.'), btn('Télécharger la nouvelle version', () => window.api.site())));
  if (!ovs) { window.api.ovGet().then(s => { ovs = { ...s, cfg: migrate(s.cfg) }; RENDER.overlays(); }); return; }
  const c = ovs.cfg, y = $('s-overlays').scrollTop, demo = DEMO(), range = (label, k, a, b, st, f) => h('label', { className: 'ovrange' }, h('span', {}, `${label} : ${f(c[k])}`), h('input', { type: 'range', min: a, max: b, step: st, value: c[k], onchange: e => { c[k] = +e.target.value; ovSave(); } }));
  put('overlays', h('div', { className: 'ovtop' }, h('button', { className: 'big switch', 'aria-pressed': c.on, onclick: () => { c.on = !c.on; ovSave(); } }, c.on ? 'Overlays activés' : 'Overlays désactivés'),
    h('button', { className: 'mid', disabled: !c.on, onclick: () => window.api.ovMode(ovs.mode === 'demo' ? '' : 'demo') }, ovs.mode === 'demo' ? 'Arrêter l’essai' : 'Essayer sur le bureau'), h('button', { className: 'mid', disabled: !c.on, onclick: () => window.api.ovMode('edit') }, 'Déplacer'), h('strong', { className: 'ovlive' + (ovs.live ? ' on' : '') }, ovs.live ? 'Partie détectée' : 'En attente d’une partie')),
    h('p', { className: 'warn' }, 'Dans LoL, choisis « Fenêtré sans bordure » dans les options vidéo, sinon les overlays restent cachés derrière le jeu. Puis, en partie, fais Alt + O une fois pour caler les camps sur ta mini-carte et les cases sur tes sorts.'),
    h('div', { className: 'ovgrid' }, Object.entries(WIDGETS).map(([id, w]) => { const on = c.w[id]?.on !== false; return h('div', { className: 'ovcard' + (on ? '' : ' off') }, h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: e => { c.w[id] = { ...c.w[id], on: e.target.checked }; ovSave(); } }), h('span', {}, h('strong', {}, w.name), h('small', {}, w.desc))), h('div', { className: 'ovprev' }, drawWidget(id, demo, c, DEMO_INFO())),
      id === 'jungle' ? h('div', { className: 'ovroutes' }, Object.entries(ROUTES).map(([k, r]) => h('button', { 'aria-pressed': c.route === k, onclick: () => { c.route = k; ovSave(); } }, r[0]))) : null); })),
    h('div', { className: 'card ovopts' }, range('Objectif de CS par minute', 'goal', 4, 10, .5, v => dec(v)), range('Taille', 'size', .7, 1.5, .1, v => Math.round(v * 100) + ' %'), range('Opacité', 'alpha', .4, 1, .1, v => Math.round(v * 100) + ' %')),
    h('p', { className: 'note' }, `Raccourcis en jeu : Alt + P pour cacher ou afficher, Alt + O pour déplacer.${ovs.keys.hide && ovs.keys.edit ? '' : ' Un autre logiciel utilise déjà l’un de ces raccourcis.'} Les overlays lisent les données que LoL met à disposition des applis, et ne suivent jamais les sorts ennemis. Pentapick n’est pas approuvé par Riot Games.`));
  $('s-overlays').scrollTop = y;
};

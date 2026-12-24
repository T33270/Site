// Lecteur en bas à droite : le son en cours sur le PC, avec précédent, pause et suivant
(() => {
  if (!window.api.musicGet) return; const box = h('div', { className: 'music', role: 'group', 'aria-label': 'Musique' }); document.querySelector('footer').append(box); let cur = null, off = false;
  const I = { prev: '<path d="M6 5h2.4v14H6zM19 5v14L9.4 12z"/>', next: '<path d="M15.6 5H18v14h-2.4zM5 5l9.6 7L5 19z"/>', play: '<path d="M7 4.5l12.5 7.5L7 19.5z"/>', pause: '<path d="M6.5 5h4v14h-4zM13.500 5h4v14h-4z"/>', note: '<path d="M9 4.500l10-2v13.200a3 3 0 1 1-2-2.830V7.100l-6 1.200v9.400a3 3 0 1 1-2-2.830z"/>' }, ico = k => h('i', { html: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${I[k]}</svg>` });
  const key = (k, t, c) => h('button', { className: 'mk ' + (c || ''), title: t, 'aria-label': t, onclick: () => window.api.musicCmd(k === 'pause' ? 'play' : k) }, ico(k));
  function draw() {
    box.hidden = off; if (off) return; const old = document.activeElement?.closest?.('.music') ? [...box.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    box.replaceChildren(...(cur ? [h('span', { className: 'mc0' }, cur.cover ? img(cur.cover, '') : ico('note')), h('div', { className: 'mt' }, h('strong', { title: cur.title }, cur.title), h('span', { title: cur.artist }, cur.artist || cur.app || 'Sur ton PC')), key('prev', 'Son précédent'), key(cur.play ? 'pause' : 'play', cur.play ? 'Pause' : 'Lecture', 'big'), key('next', 'Son suivant')] : [h('span', { className: 'mc0' }, ico('note')), h('div', { className: 'mt' }, h('strong', {}, 'Rien en lecture'), h('span', {}, 'Lance un son sur ton PC')), h('button', { className: 'mid', onclick: () => window.api.musicCmd('open') }, 'Ouvrir Spotify')]));
    if (old >= 0) box.querySelectorAll('button')[Math.min(old, box.querySelectorAll('button').length - 1)]?.focus();
  }
  const take = s => { cur = s?.now || null; off = !!s?.off; draw(); }; window.api.onMusic(take); window.api.musicGet().then(take);
})();

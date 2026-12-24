$('home').innerHTML = logo() + '<b>Pentapick</b>'; hubLogo(); hub(); drawLists();
for (const k in LANES) $('lanes').append(h('label', {}, h('input', { type: 'radio', name: 'lane', value: k, checked: k === state.lane, onchange: () => setLane(k) }), h('span', {}, LANES[k])));
const goHome = e => show(state.game === 'tft' ? 'tft' : 'hub', e); onShow(mode); $('home').onclick = goHome; $('game').onclick = e => show('start', e);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { if (b.dataset.go === 'tft') state.game = 'tft'; else if (state.game === 'tft') state.game = 'lol'; $('game').hidden = false; show(b.dataset.go, e); });
const press = (id, v) => $(id).setAttribute('aria-pressed', v);
press('sound', state.sound); $('sound').onclick = () => { state.sound = !state.sound; press('sound', state.sound); save(); pop(); };
press('pin', state.pin); window.api.pin(state.pin); $('pin').onclick = () => { state.pin = !state.pin; press('pin', state.pin); window.api.pin(state.pin); save(); };
$('full').onclick = () => window.api.full(); addEventListener('keydown', e => { if (e.key === 'F11') { e.preventDefault(); window.api.full(); } else if (e.key === 'Escape') goHome(); });
$('norepeat').checked = state.norepeat; $('norepeat').onchange = e => { state.norepeat = e.target.checked; changed(); };
$('clear').onclick = e => { e.preventDefault(); state.hist = []; changed(); toast('Tirages oubliés : tous les champions reviennent en jeu.'); };
$('search').oninput = () => { drawGrid(); refresh(); };
$('allout').onclick = () => { inLane().forEach(c => off.add(c.id)); changed(); }; $('allin').onclick = () => { inLane().forEach(c => off.delete(c.id)); changed(); };
$('spin').onclick = () => { sync(); request({ t: 'spin', all: true }); }; $('solo').onclick = () => request({ t: 'spin', all: false });
$('nick').value = state.nick; $('create').onclick = createRoom; $('joinform').onsubmit = e => { e.preventDefault(); joinRoom(); }; $('leave').onclick = () => leave('Tu as quitté le salon.');
$('copy').onclick = () => { window.api.copy(R.code); toast('Code copié.'); };
$('share').onclick = () => { window.api.copy('**Pentapick**\n' + R.players.map(p => `${p.name} (${p.lane === '*' ? 'tous postes' : LANES[p.lane]}) : ${p.champ ? nameOf(p.champ) : 'pas encore tiré'}`).join('\n')); toast('Équipe copiée. Colle-la dans Discord.'); };
REACTS.forEach((r, k) => $('reacts').append(h('button', { onclick: () => request({ t: 'react', k }) }, r)));
function load(d) {
  if (!d?.champs) return; D = { ...d, live: true };
  champs = d.champs.map(c => ({ ...c, lanes: known.get(c.id) || [...new Set((c.tags || []).map(t => byClass[t]).filter(Boolean))] })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  drawGrid(); refresh(); resetWheel(); seats(); if (['hub', 'meta', 'guide', 'stuff', 'select', 'start', 'tft'].includes(mode)) RENDER[mode]();
}
drawGrid(); refresh(); resetWheel();
const loadMeta = m => { if (cleanMeta(m) && ['hub', 'meta', 'stuff', 'select', 'start'].includes(mode)) RENDER[mode](); };
window.api.meta().then(loadMeta);
(async () => { load(await window.api.cached()); const d = await window.api.latest(); (function wait() { spinning ? setTimeout(wait, 500) : load(d); })(); })();

// ---- Mises à jour : vérifiées au démarrage puis toutes les heures ----
window.api.ready().then(v => { document.title = `Pentapick ${v}`; });
let told = '';
async function lookForUpdate() {
  const u = await window.api.updateCheck(); if (!u) return;
  const k = u.exe ? 'exe' : u.version; if (k === told) return; told = k;
  if (u.exe) sticky('Une grosse mise à jour est sortie. Il faut retélécharger Pentapick.', 'Ouvrir le site', () => window.api.site());
  else sticky(`Pentapick ${u.version} est prêt.`, 'Mettre à jour', () => window.api.updateApply());
}
function sticky(msg, label, go) { // reste affiché jusqu'au choix ; sinon la mise à jour s'applique au prochain lancement
  const t = h('div', { className: 'toast' }, h('span', {}, msg), h('button', { className: 'mid', onclick: () => { if (R.online && !t.sure) { t.sure = 1; t.firstChild.textContent = 'Tu vas quitter le salon. On y va ?'; } else go(); } }, label), h('button', { className: 'link', onclick: () => t.remove() }, 'Plus tard'));
  $('toasts').append(t);
}
setTimeout(lookForUpdate, 1500); setInterval(lookForUpdate, 3600000);

if (state.ask || !state.game) show('start'); else if (state.game === 'tft') show('tft');
$('game').hidden = mode === 'start';

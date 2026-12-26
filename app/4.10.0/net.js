// Salon en ligne : connexion directe entre les PC (WebRTC, mise en relation par PeerJS)
const PREFIX = 'pentapick-v4-', ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let peer = null, hostConn = null, guests = new Map(), beat = null, lastSync = '';
const rid = n => Array.from({ length: n }, () => ALPHA[rand(ALPHA.length)]).join('');
const myInfo = () => ({ name: $('nick').value.trim() || (R.online ? 'Joueur' : 'Toi'), lane: state.lane, pool: pool().map(c => c.id), off: [...off] });
const send = (c, m) => { if (c?.open) c.send(m); };
function emit(m, only) {
  if (only && only !== R.me) return send(guests.get(only)?.conn, m);
  if (!only) guests.forEach(g => send(g.conn, m));
  receive(m);
}
const request = m => R.host ? handle(R.me, m) : send(hostConn, m);
function sync() { const i = myInfo(), s = JSON.stringify(i); if (s === lastSync) return; lastSync = s; request({ t: 'me', ...i }); }

function receive(m) {
  if (!R.host && Array.isArray(m.players)) R.players = m.players.slice(0, MAX).map(p => ({ id: String(p.id), name: cleanName(p.name), lane: Object.hasOwn(LANES, p.lane) ? p.lane : '*', champ: okId(p.champ) ? p.champ : null, rr: +p.rr || 0, n: +p.n || 0, song: cleanSong(p.song) }));
  if (m.t === 'go') { show('roulette'); roll(m.picks); }
  else if (m.t === 'play') onPlay(m);
  else if (m.t === 'err') toast(String(m.msg).slice(0, 200));
  else if (m.t === 'react') bubble(m.id, REACTS[m.k]);
  else if (m.t === 'offer') toast(`${cleanName(m.name)} te propose ${nameOf(m.give)} contre ${nameOf(m.take)}.`, ['Échanger', () => request({ t: 'swapok', from: m.from })], ['Non merci']);
  else if (m.t === 'swapped') { toast(`${who(m.a)?.name} et ${who(m.b)?.name} ont échangé leurs champions.`); if (m.a === R.me || m.b === R.me) { const l = state.log.at(-1); if (l && !l.r) l.id = mine().champ; count('swap'); showChamp(mine().champ); } }
  else if (m.t.startsWith('quiz')) onQuiz(m);
  else if (m.t.startsWith('imp')) onImp(m);
  if (R.online && R.players.length === 5 && !state.n.full) count('full');
  seats(); refresh();
}
function openPeer(id) {
  return new Promise((ok, ko) => {
    const p = new Peer(id, { debug: 0, ...(window.PEER_OPTS || {}) }), timer = setTimeout(() => { p.destroy(); ko({ type: 'network' }); }, 12000);
    p.on('open', () => { clearTimeout(timer); ok(p); }); p.on('error', e => { clearTimeout(timer); ko(e); });
    p.on('disconnected', () => setTimeout(() => { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); }, 3000));
  });
}
const explain = e => ({ 'peer-unavailable': 'Aucun salon avec ce code. Vérifie-le, et vérifiez que vous avez tous la dernière version.', full: 'Ce salon est déjà complet (5 joueurs).', direct: 'Salon trouvé, mais la connexion est bloquée. Essaie sans VPN ou sur un autre réseau.' })[e.type] || 'Service en ligne injoignable. Vérifie ta connexion Internet et réessaie.';
const say = t => $('netmsg').textContent = t;
const lock = b => ['create', 'join', 'code', 'nick'].forEach(i => $(i).disabled = b);
function resetGames() { clearTimeout(quiz?.timer); clearTimeout(round?.timer); round = quiz = game = null; impScore = {}; offers.clear(); busyUntil = 0; clearViews(); }
function entered() {
  R.online = true; state.nick = $('nick').value.trim(); save(); say('');
  document.body.classList.add('online'); $('roomcode').textContent = R.code; seats(); refresh(); RENDER[mode]?.(); window.shareSong?.(true);
}
async function createRoom() {
  lock(true); say('Création du salon…');
  try {
    for (let i = 0; ; i++) { R.code = rid(5); try { peer = await openPeer(PREFIX + R.code); break; } catch (e) { if (e.type !== 'unavailable-id' || i > 3) throw e; } }
    resetGames(); R.host = true; R.me = 'hote'; R.players = [{ id: 'hote', champ: null, rr: REROLLS }]; setInfo(R.players[0], myInfo());
    peer.on('connection', accept);
    beat = setInterval(() => { guests.forEach((g, id) => { send(g.conn, { t: 'ping' }); if (Date.now() - g.seen > 15000) drop(id); }); }, 3000);
    entered(); sync();
  } catch (e) { leave(explain(e)); }
  lock(false);
}
function drop(id) { const g = guests.get(id); if (!g) return; guests.delete(id); g.conn.close(); R.players = R.players.filter(p => p.id !== id); offers.delete(id); pushRoom(); gone(id); }
function accept(conn) {
  const id = conn.peer;
  conn.on('data', m => {
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    let g = guests.get(id);
    if (!g) {
      if (m.t !== 'me') return;
      if (R.players.length >= MAX) { send(conn, { t: 'full' }); setTimeout(() => conn.close(), 800); return; }
      g = { conn }; guests.set(id, g); R.players.push({ id, champ: null, rr: REROLLS, pool: [], off: [] });
    }
    g.seen = Date.now(); if (m.t !== 'ping') handle(id, m);
  });
  conn.on('close', () => { if (guests.get(id)?.conn === conn) drop(id); });
}
async function joinRoom() {
  const code = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 5) { say('Le code du salon fait 5 caractères.'); $('code').focus(); return; }
  lock(true); say('Connexion au salon…');
  try {
    peer = await openPeer('pp-' + rid(16));
    await new Promise((ok, ko) => {
      const timer = setTimeout(() => ko({ type: 'direct' }), 20000);
      peer.on('error', e => { clearTimeout(timer); ko(e); });
      const conn = hostConn = peer.connect(PREFIX + code, { reliable: true }); let seen = Date.now(), inside = false;
      conn.on('open', () => send(conn, { t: 'me', ...myInfo() }));
      conn.on('data', m => {
        if (!m || typeof m !== 'object' || typeof m.t !== 'string' || conn !== hostConn) return;
        seen = Date.now();
        if (m.t === 'full') { clearTimeout(timer); return ko({ type: 'full' }); }
        if (!inside) { if (m.t !== 'room') return; inside = true; clearTimeout(timer); resetGames(); R.host = false; R.me = peer.id; R.code = code; receive(m); entered(); sync(); return ok(); }
        if (m.t !== 'ping') receive(m);
      });
      conn.on('close', () => { if (conn === hostConn && inside) leave('Le salon a été fermé ou la connexion est coupée.'); });
      beat = setInterval(() => { send(conn, { t: 'ping' }); if (inside && Date.now() - seen > 15000) leave('Connexion au salon perdue.'); }, 3000);
    });
  } catch (e) { leave(explain(e)); }
  lock(false);
}
function leave(msg = '') {
  clearInterval(beat); const p = peer; peer = hostConn = null; guests = new Map();
  const champ = mine()?.champ || null; resetGames();
  Object.assign(R, { online: false, host: true, me: 'hote', rolling: new Set(), players: [{ id: 'hote', name: 'Toi', lane: '*', pool: [], off: [], champ, rr: REROLLS }] }); lastSync = '';
  p?.destroy(); document.body.classList.remove('online'); window.shareSong?.(true); say(msg); refresh(); RENDER[mode]?.();
}
function seats() {
  if (!R.online) return;
  $('seats').replaceChildren(...Array.from({ length: MAX }, (_, i) => {
    const p = R.players[i]; if (!p) return h('div', { className: 'seat free' }, h('strong', {}, 'Place libre'));
    const rolling = R.rolling.has(p.id), c = !rolling && p.champ, me = p.id === R.me, can = c && !me && mine()?.champ;
    return h(can ? 'button' : 'div', { className: 'seat' + (me ? ' me' : ''), '--c': COLORS[i], id: 'seat-' + p.id, title: can ? `Proposer un échange à ${p.name}` : '', onclick: can ? () => { request({ t: 'swap', to: p.id }); toast(`Échange proposé à ${p.name}.`); } : null },
      h('div', { className: 'pic' }, c ? face2(c) : '?'),
      h('div', {}, h('strong', {}, c ? nameOf(c) : rolling ? 'Ça tourne' : 'À tirer'), h('span', {}, `${p.name}, ${p.lane === '*' ? 'tous postes' : LANES[p.lane]}`), p.song ? h('span', { className: 'song', title: `${p.name} écoute ${p.song.title}${p.song.artist ? ', ' + p.song.artist : ''}` }, h('i', { html: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 4.500l10-2v13.200a3 3 0 1 1-2-2.830V7.100l-6 1.200v9.400a3 3 0 1 1-2-2.830z"/></svg>' }), p.song.title) : null));
  }));
}
function bubble(id, text) {
  const s = document.getElementById('seat-' + id); if (!s || !text) return; const r = s.getBoundingClientRect();
  const b = h('div', { className: 'bubble' }, text); b.style.left = r.left + r.width / 2 + 'px'; b.style.bottom = innerHeight - r.top + 6 + 'px'; document.body.append(b); pop(); setTimeout(() => b.remove(), 2200);
}

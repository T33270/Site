// Petit processus à part : lit le son en cours dans Windows (Spotify, navigateur…), lecture seule. S'il s'arrête, Pentapick continue.
const out = m => process.parentPort.postMessage(m); let lib, last = '', bad = 0;
try { lib = process.env.PENTAPICK_MUSIC ? require(process.env.PENTAPICK_MUSIC) : require('@coooookies/windows-smtc-monitor-win32-x64-msvc'); out({ log: 'Musique : prête' }); } catch (e) { out({ log: 'Musique indisponible : ' + e.message, off: true }); }
const tx = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const pic = b => { if (!b || b.length < 100 || b.length > 1500000) return ''; b = Buffer.from(b); const t = b[0] === 0x89 ? 'png' : b[0] === 0xff ? 'jpeg' : b.slice(8, 12).toString() === 'WEBP' ? 'webp' : ''; return t ? `data:image/${t};base64,${b.toString('base64')}` : ''; };
function look() {
  if (!lib) return; let d = null;
  try { const s = lib.getCurrentSession(); if (s?.media?.title) d = { title: tx(s.media.title, 120), artist: tx(s.media.artist, 120), play: s.playback?.playbackStatus === 4, app: /spotify/i.test(s.sourceAppId || '') ? 'Spotify' : '', n: s.media.thumbnail?.length || 0, raw: s.media.thumbnail }; bad = 0; } catch (e) { if (++bad === 3) out({ log: 'Musique : ' + e.message }); }
  const k = d ? [d.title, d.artist, d.play, d.app, d.n].join('|') : ''; if (k === last) return; last = k; if (d) { d.cover = pic(d.raw); delete d.raw; delete d.n; } out({ now: d });
}
process.parentPort.on('message', () => setTimeout(look, 250)); setInterval(look, 1000); look();

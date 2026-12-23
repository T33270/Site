// Mascotte et logo originaux de Pentapick, dessinés en SVG
const INK = '#24143f';
const pt = (r, i, cy = 0) => { const a = (i * 72 - 90) * Math.PI / 180; return [(r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]; };
const penta = r => 'M' + [0, 1, 2, 3, 4].map(i => pt(r, i).join(' ')).join('L') + 'Z';
function face(o = {}) {
  const eye = x => `<ellipse cx="${x}" cy="0" rx="7" ry="10" fill="${INK}"/><circle cx="${x + 2.5}" cy="-4" r="3" fill="#fff"/>`;
  return (o.wink ? eye(-17) + `<path d="M9 1q8 -9 16 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : eye(-17) + eye(17)) +
    `<ellipse cx="-29" cy="14" rx="6" ry="4" fill="#fff" opacity=".45"/><ellipse cx="29" cy="14" rx="6" ry="4" fill="#fff" opacity=".45"/>` +
    (o.smirk ? `<path d="M-8 18q10 6 18 -5" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` : `<path d="M-9 13q9 14 18 0z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
}
const body = (color, f = face()) => `<g><path d="M-17 48v12M17 48v12" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="${penta(46)}" fill="${color}" stroke="${color}" stroke-width="26" stroke-linejoin="round"/>${f}</g>`;
const at = (x, y, s, g, r = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})">${g}</g>`;
const slices = (r, n = 5) => Array.from({ length: n }, (_, i) => { const [a, b] = pt(r, i), [c, d] = pt(r, (i + 1) % 5); return `<path d="M0 0L${a} ${b}L${c} ${d}Z" fill="${COLORS[i]}" stroke="${COLORS[i]}" stroke-width="1"/>`; }).join('');
const logoArt = (rim = INK) => `<path d="${penta(74)}" fill="${rim}" stroke="${rim}" stroke-width="42" stroke-linejoin="round"/><path d="${penta(74)}" fill="#fff" stroke="#fff" stroke-width="22" stroke-linejoin="round"/>${slices(80)}<circle r="37" fill="#fff"/><g transform="scale(.8) translate(0 -3)">${face({ wink: 1 })}</g>`;
const svg = (vb, g, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${g}</svg>`;
const logo = rim => svg('-102 -102 204 204', logoArt(rim), 'logo');
function miniWheel(r) {
  let s = `<circle r="${r + 9}" fill="${INK}"/>`;
  for (let i = 0; i < 10; i++) { const h = Math.PI / 10, x = r * Math.sin(h), y = -r * Math.cos(h); s += `<path transform="rotate(${i * 36})" d="M0 0L${-x} ${y}A${r} ${r} 0 0 1 ${x} ${y}Z" fill="${COLORS[i % 5]}"/>`; }
  for (let i = 0; i < 10; i++) s += `<circle transform="rotate(${i * 36 + 18})" cy="${-r - 1}" r="4.5" fill="#fff"/>`;
  return s;
}
const ART = {
  roulette: () => svg('-150 -150 300 300', at(0, -8, 1, miniWheel(122)) + at(0, 40, 1.25, body('#fff')) + `<path d="M0 -112l-15 -34h30z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`),
  imp: () => svg('-150 -90 300 180', at(-92, 18, .85, body('#5cbcff')) + at(92, 18, .85, body('#3fd6a6')) + at(0, 2, 1.12, body('#ff6b5e', face({ smirk: 1 }) +
    `<g fill="none" stroke="${INK}" stroke-width="6"><circle cx="-17" cy="0" r="15" fill="#fff" fill-opacity=".5"/><circle cx="17" cy="0" r="15" fill="#fff" fill-opacity=".5"/></g><path d="M-32 -20l22 6M32 -20l-22 6" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M0 6q9 3 6 11h-12q-3 -8 6 -11z" fill="#ffb7a8"/><path d="M0 19c10 -8 24 -2 27 8c-10 -3 -18 4 -27 -2c-9 6 -17 -1 -27 2c3 -10 17 -16 27 -8z" fill="${INK}"/>`))),
  build: () => svg('-110 -100 220 200', at(0, 18, 1.05, body('#ffe08a')) + `<g transform="rotate(-9 0 -34)"><path d="M-46 -30a46 40 0 0 1 92 0z" fill="#7b8794"/><rect x="-56" y="-36" width="112" height="13" rx="6" fill="#55606c"/><rect x="50" y="-36" width="48" height="11" rx="5" fill="${INK}"/></g><g transform="translate(70 40) rotate(28)"><rect x="-6" y="-62" width="12" height="66" rx="6" fill="#c98a4b"/><rect x="-18" y="-2" width="36" height="10" rx="5" fill="#8a5a2b"/><rect x="-5" y="6" width="10" height="20" rx="5" fill="#8a5a2b"/></g>`),
  meta: () => svg('-110 -100 220 200', `<rect x="-84" y="34" width="52" height="46" rx="8" fill="#b99bff"/><rect x="-28" y="4" width="56" height="76" rx="8" fill="#ffc938"/><rect x="32" y="46" width="52" height="34" rx="8" fill="#ff6b5e"/>` + at(0, -42, .72, body('#fff')) + `<path d="M-20 -88l5 -15l9 8l6 -12l6 12l9 -8l5 15z" fill="#ffc938" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`),
  theme: () => svg('-130 -80 260 160', at(-76, 20, .72, body('#ff6b5e')) + at(76, 20, .72, body('#3fd6a6')) + at(0, 8, .98, body('#ffc938')) + `<path d="M-30 -50l7 -23l14 13l9 -19l9 19l14 -13l7 23z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>`),
  guide: () => svg('-110 -100 220 200', at(0, -14, 1.05, body('#fff')) + `<path d="M0 30c-22 -14 -52 -14 -74 -6v50c22 -8 52 -8 74 6c22 -14 52 -14 74 -6v-50c-22 -8 -52 -8 -74 6z" fill="#5cbcff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M0 30v50" stroke="${INK}" stroke-width="6"/><path d="M-58 40q22 -5 42 3M-58 55q22 -5 42 3M58 40q-22 -5 -42 3M58 55q-22 -5 -42 3" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  stuff: () => svg('-110 -100 220 200', at(-14, 6, 1.05, body('#fff')) + `<path d="M30 -58l26 -16l26 16v30l-26 16l-26 -16z" fill="#b99bff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M56 -56v28M45 -46l11 -10l11 10" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 14h52v26q0 24 -26 36q-26 -12 -26 -36z" fill="#ff6b5e" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M60 26v36M46 40h28" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`),
  carnet: () => svg('-110 -100 220 200', at(-20, 0, 1, body('#fff')) + `<rect x="26" y="-34" width="64" height="100" rx="9" fill="#ff6b5e" stroke="${INK}" stroke-width="6"/><path d="M40 -10h36M40 10h36M40 30h22" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M36 -44v18M58 -44v18M80 -44v18" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`),
  quiz: () => svg('-110 -100 220 200', at(-8, 10, 1.1, body('#fff')) + `<path d="M34 34l34 40" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><circle cx="13" cy="8" r="29" fill="#d9f1ff" stroke="${INK}" stroke-width="8"/><ellipse cx="13" cy="8" rx="11" ry="16" fill="${INK}"/><circle cx="18" cy="1" r="5" fill="#fff"/>`),
  happy: c => svg('-70 -68 140 140', body(c || '#ffc938')),
  cup: on => svg('-60 -60 120 120', on ? `<path d="M-40 -34q-14 34 22 36M40 -34q14 34 -22 36" fill="none" stroke="#e39a12" stroke-width="9"/><path d="M-32 -44h64q2 58 -32 58t-32 -58z" fill="#ffc938"/><path d="M-8 12h16v20h-16z" fill="#e39a12"/><rect x="-25" y="30" width="50" height="15" rx="6" fill="${INK}"/><g transform="translate(0 -20) scale(.62)">${face()}</g>` : `<path d="M-32 -44h64q2 58 -32 58t-32 -58z" fill="#d8b98a"/><path d="M-8 12h16v20h-16z" fill="#c9a873"/><rect x="-25" y="30" width="50" height="15" rx="6" fill="#c9a873"/>`)
};

// The moving background of the front page: boss fights with made-up raiders, played by the Replay
// tab's own player (replay/boot.js, `show`) with nothing over them, a new one every ten seconds. A
// sharp picture stands there until the first is ready, and instead of them on phones and slow
// computers and for who asked for less motion. For 3D put '3d' in LOOK.
(function (WDW) {
'use strict';

const start = document.getElementById('start'), stage = document.getElementById('live-fights'), name = document.getElementById('live-name');
if (!stage) return;
// Each has art/front/fights/<id>.json: that pull from `from` for 14 seconds. `near`: how many yards fill half the height.
const FIGHTS = [
  { id: 'gharalis', name: 'Gharalis the Abyssal' },
  { id: 'nythus', name: 'Nythus the Dreambound' },
  { id: 'priestess', name: 'Priestess of the Eclipse', near: 15 },
  { id: 'wild-king', name: 'The Wild King', near: 13 },
  { id: 'kathris', name: 'Kathris the Haunted' },
  { id: 'council', name: 'Council of Thorns' },
  { id: 'bandalar', name: 'Bandalar, Summit Guardian', near: 13 },
];
const LOOK = '2d', LONG = 10, FADE = 1, SLOW = 24; // seconds, and the frames a second under which the picture is better
const version = new URL(document.currentScript.src).search, root = new URL('.', document.baseURI).href;
const title = name.querySelector('b'), stop = name.querySelector('button'), small = matchMedia('(max-width: 860px), (pointer: coarse)');
let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData);
let seen = false, given = false, at = -1, now = null, next = null, left = LONG, last = 0, count = null, going = false;

WDW.showPull = async (id) => {
  const got = await fetch(`art/front/fights/${id}.json${version}`), { pull, pictures, face, faces, from } = await got.json(), { near } = FIGHTS.find((f) => f.id === id);
  return { pull, pictures: pictures.map((file) => root + file), face: root + face, faces: Object.fromEntries(faces.map((icon) => [icon, `${root}art/icons/${icon}.webp`])),
    keep: { t: from, foe: -1, speed: 1, fits: [false, false], lens: [null, near ? Math.log(near * 3.43) : null] } };
};
const runs = () => wanted && seen && !given && !small.matches && !document.hidden;
const player = (one) => { const w = one && one.frame.contentWindow; return w && w.REPLAY && w.REPLAY.ready && w.REPLAY.debug; };
function make(n) {
  const frame = document.createElement('iframe');
  Object.assign(frame, { tabIndex: -1, title: '', src: `replay/index.html${version}&show=${LOOK}&fight=${FIGHTS[n].id}` });
  stage.append(frame);
  return { n, frame };
}
function drop(one) { if (one) one.frame.remove(); }
function swap() {
  const old = now;
  now = next; next = null; at = now.n; left = LONG; count = null;
  player(now).play(true);
  now.frame.classList.add('on');
  title.textContent = FIGHTS[at].name;
  name.hidden = false;
  if (old) setTimeout(drop, FADE * 1000, old);
}
// Too slow for it: the picture comes back and stays.
function giveUp() { given = true; drop(now); drop(next); now = next = null; name.hidden = true; }

function tick(t) {
  if (!runs()) { going = false; for (const one of [now, next]) { const p = player(one); if (p) p.play(false); } return; }
  requestAnimationFrame(tick);
  const d = Math.min(.25, (t - last) / 1000); last = t;
  if (now) left -= d;
  // Counted while nothing else loads.
  if (now && !next && left < LONG - 1.5) { count = count || { from: t, n: 0 }; count.n++; if (t - count.from > 2000) { if (count.n / (t - count.from) * 1000 < SLOW) return giveUp(); next = make((at + 1) % FIGHTS.length); } }
  if (!now && !next) next = make(0);
  if (next && (!now || left <= 0) && player(next)) swap();
}
function run() {
  stop.textContent = wanted ? 'Pause' : 'Play';
  if (going || !runs()) return;
  going = true; last = performance.now(); count = null;
  const p = player(now); if (p) p.play(true);
  requestAnimationFrame(tick);
}
stop.addEventListener('click', () => { wanted = !wanted; run(); });
small.addEventListener('change', run);
document.addEventListener('visibilitychange', run);
// Who has less motion set can still start it.
if (!wanted && !small.matches) name.hidden = false;
// The page comes first.
const begin = () => new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(start);
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(begin));
})(globalThis.WDW = globalThis.WDW || {});

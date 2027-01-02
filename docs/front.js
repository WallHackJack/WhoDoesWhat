// The moving background of the front page: boss fights with made-up raiders, played by the Replay
// tab's own player (replay/boot.js, `show`) with nothing over them, a new one every ten seconds. A
// sharp picture stands there until the first is ready, and instead of them on phones and slow
// computers and for who asked for less motion. For 3D put '3d' in LOOK.
(function (WDW) {
'use strict';

const start = document.getElementById('start'), stage = document.getElementById('live-fights'), name = document.getElementById('live-name');
if (!stage) return;
// Each has art/front/fights/<id>.json: that pull from `from` for 14 seconds. `near`: how many yards from the boss one sees up and down.
const FIGHTS = [
  { id: 'chillhowl', name: 'Chillhowl', near: 15 },
  { id: 'onyxia', name: 'Onyxia', near: 28 },
  { id: 'sonya', name: 'Sonya Darkhallow', near: 15 },
  { id: 'gharalis', name: 'Gharalis the Abyssal', near: 19 },
  { id: 'khalith', name: 'Khalith the Dreadspinner', near: 15 },
  { id: 'dellynar', name: "Del'lynar Songwood", near: 15 },
  { id: 'bandalar', name: 'Bandalar, Summit Guardian', near: 13 },
  { id: 'sayaad', name: 'Darlissa and Ravus', near: 15 },
  { id: 'amethrax', name: 'Amethrax', near: 15 },
  { id: 'council', name: 'Council of Thorns', near: 16 },
  { id: 'tangleclaw', name: 'Elder Tangleclaw', near: 15 },
  { id: 'umbrinoth', name: 'Umbrinoth', near: 18 },
  { id: 'kathris', name: 'Kathris the Haunted', near: 14 },
  { id: 'well-of-sorrow', name: 'Well of Sorrow', near: 15 },
];
// By encounter, for the guild page's own fights: how near one looks at each that is good enough to show.
Object.defineProperty(WDW, 'GOOD_FIGHTS', { get: () => Object.fromEntries(Object.entries(WDW.REPLAYS).flatMap(([enc, { id }]) => FIGHTS.filter((f) => f.id === id).map((f) => [enc, f.near]))) });
const LOOK = '2d', LONG = 10, FADE = 1, SLOW = 24; // seconds, and the frames a second under which the picture is better
const version = new URL(document.currentScript.src).search, root = new URL('.', document.baseURI).href;
const title = name.querySelector('b'), [watch, stop] = name.querySelectorAll('button'), small = matchMedia('(max-width: 860px), (pointer: coarse)');
let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData);
const shown = document.getElementById('whole'), AWAY = 60; // seconds on another page of the site after which its fights are let go
let seen = false, given = false, at = -1, now = null, next = null, left = LONG, last = 0, count = null, going = false;

WDW.showPull = async (id, bar) => {
  const got = await fetch(`art/front/fights/${bar ? 'bar' : id}.json${version}`), { pull, pictures, face, faces, from } = await got.json(), { near } = bar ? {} : FIGHTS.find((f) => f.id === id);
  // The boss stands in the middle of what the boxes leave free, and is as large as if that were all there is.
  const all = Math.min(stage.offsetHeight, stage.offsetWidth * 1.15), free = start.offsetHeight - 50;
  return { pull, low: bar ? 44 : stage.offsetHeight - free, pictures: pictures.map((file) => root + file), face: root + face, faces: Object.fromEntries(faces.map((icon) => [icon, `${root}art/icons/${icon}.webp`])),
    keep: { t: from, foe: -1, speed: 1, fits: [false, false], lens: [null, near ? Math.log(near * 3.43 * Math.max(1, all / free)) : null] } };
};
const runs = () => wanted && seen && !shown.open && !given && !small.matches && !document.hidden;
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
// The fight behind the title, whole, in the player as a raid's own Replay tab has it. The made-up pull is art/front/whole/<id>.json.
watch.addEventListener('click', async () => {
  const fight = FIGHTS[Math.max(0, at)], { from } = now ? await (await fetch(`art/front/fights/${fight.id}.json${version}`)).json() : { from: 0 }, t = now ? from + LONG - left : 0;
  const frame = document.createElement('iframe'), got = fetch(`art/front/whole/${fight.id}.json${version}`).then((r) => r.text()).then((text) => JSON.parse(text.replaceAll('"@/', `"${root}`), (k, v) => (v && v.set ? new Set(v.set) : v)));
  const { replayPull, replayOver } = WDW;
  WDW.replayPull = async (w) => (w === frame.contentWindow ? { ...await got, keep: { t, play: true } } : replayPull(w));
  WDW.replayOver = (w) => { if (w !== frame.contentWindow) replayOver(w); };
  shown.addEventListener('close', () => { frame.remove(); Object.assign(WDW, { replayPull, replayOver }); run(); }, { once: true });
  Object.assign(frame, { title: fight.name, src: `replay/index.html${version}&fight=${fight.id}` });
  shown.querySelector('div').replaceChildren(frame);
  shown.querySelector('b').textContent = fight.name;
  shown.showModal();
  // Given a moment, the player waits there.
  const go = setInterval(() => { if (!frame.isConnected) clearInterval(go); else if (player({ frame })) { clearInterval(go); player({ frame }).play(true); } }, 200);
});
shown.querySelector('button').addEventListener('click', () => shown.close());
// Too slow for it: the picture comes back and stays.
function giveUp() { given = true; letGo(); }
function letGo() { drop(now); drop(next); now = next = null; name.hidden = true; }

function tick(t) {
  if (!runs()) { going = false; for (const one of [now, next]) { const p = player(one); if (p) p.play(false); } return; }
  requestAnimationFrame(tick);
  const d = Math.min(.25, (t - last) / 1000); last = t;
  if (now) left -= d;
  // Counted while nothing else loads.
  if (now && !next && left < LONG - 1.5) { count = count || { from: t, n: 0 }; count.n++; if (t - count.from > 2000) { if (count.n / (t - count.from) * 1000 < SLOW) return giveUp(); next = make((at + 1) % FIGHTS.length); } }
  if (!now && !next) next = make((at + 1) % FIGHTS.length);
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
// On another page of the site the fights wait where they were, some hundred megabytes of them, and after a while they go.
let away = 0;
new ResizeObserver(() => {
  clearTimeout(away);
  if (!start.getClientRects().length) away = setTimeout(() => { letGo(); drop(one); one = null; on = false; box.classList.remove('live'); }, AWAY * 1000);
}).observe(start);
addEventListener('load', () => (window.requestIdleCallback || setTimeout)(begin));

// The beat bar further down: one raider after another in the same pull (art/front/fights/bar.json),
// each from just before their spec's big moment. It shuts down between them like an old screen and boots
// up again (`REPLAY.show` in replay/boot.js). `who` is the raider's place in that pull, `from` and `long` are seconds.
const MOMENTS = [
  { who: 4, spec: 'Enhancement Shaman', what: 'Maelstrom Weapon', from: 57.8, long: 9.6 },
  { who: 17, spec: 'Subtlety Rogue', what: 'Death Mark', from: 28.8, long: 8.6 },
  { who: 19, spec: 'Balance Druid', what: 'Eclipse', from: 35.4, long: 9.7 },
  { who: 22, spec: 'Arcane Mage', what: 'Pyroblast', from: 40.6, long: 9 },
  { who: 23, spec: 'Shadow Priest', what: 'Mind Blast', from: 21.5, long: 8.4 },
  { who: 15, spec: 'Combat Rogue', what: 'Blade Flurry', from: 23.6, long: 9.2 },
  { who: 20, spec: 'Marksmanship Hunter', what: 'Sniper Shot', from: 39.4, long: 8.4 },
  { who: 9, spec: 'Fury Warrior', what: 'Death Wish', from: 17.6, long: 9 },
  { who: 26, spec: 'Affliction Warlock', what: 'Wrack', from: 48.6, long: 8.6 },
];
const SPECS = { 'Subtlety Rogue': 'ability_stealth', 'Balance Druid': 'spell_nature_starfall', 'Enhancement Shaman': 'ability_shaman_stormstrike', 'Arcane Mage': 'spell_holy_magicalsentry', 'Shadow Priest': 'spell_shadow_shadowwordpain', 'Combat Rogue': 'ability_rogue_slicedice', 'Marksmanship Hunter': 'ability_marksmanship', 'Fury Warrior': 'ability_warrior_innerrage', 'Affliction Warlock': 'spell_shadow_deathcoil' };
const box = document.getElementById('beat'), picks = document.getElementById('beat-picks'), tell = document.getElementById('beat-name');
// `turn` is on or boots up next; `rest` seconds until it shuts down, then `gone` seconds of nothing.
let near = false, on = false, hold = false, play = wanted, one = null, turn = 0, asked = true, rest = 0, gone = 0, before = 0, rate = null;
const buttons = MOMENTS.map((m, n) => {
  const b = document.createElement('button'), pic = document.createElement('img');
  Object.assign(b, { type: 'button', className: 'quiet' });
  pic.src = `art/icons/${SPECS[m.spec]}.webp`; pic.alt = ''; pic.width = pic.height = 26;
  b.append(pic, m.spec.replace(/ \S+$/, ''));
  b.title = `${m.spec}: ${m.what}`;
  b.addEventListener('click', () => { play = asked = true; turn = n; rest = 0; mark(); wake(); });
  picks.append(b);
  return b;
});
function mark() {
  buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === turn));
  tell.querySelector('b').textContent = MOMENTS[turn].what;
  tell.querySelector('span').textContent = MOMENTS[turn].spec;
}
mark();
const live = () => play && near && !shown.open && !hold && !small.matches && !document.hidden;
function beat(t) {
  const p = player(one);
  if (!live()) { on = false; if (p) p.play(false); return; }
  requestAnimationFrame(beat);
  const d = Math.min(.25, (t - before) / 1000); before = t;
  if (!p) return;
  const show = one.frame.contentWindow.REPLAY.show;
  rest -= d;
  if (rest > 0) { // one is on: is it smooth?
    if (rate && (rate.n++, rate.s += d) > 2.5) { if (rate.n / rate.s < SLOW) { hold = true; drop(one); one = null; box.classList.remove('live'); } rate = null; }
    return;
  }
  if (!gone) {
    show.off();
    gone = one.ran ? .6 : .01;
    if (!asked) { turn = (turn + 1) % MOMENTS.length; mark(); }
    asked = true;
    return;
  }
  gone -= d;
  if (gone > 0) return;
  const m = MOMENTS[turn];
  show.on(m.who, m.from);
  one.frame.classList.add('on'); box.classList.add('live');
  if (!one.ran) rate = { n: 0, s: 0 };
  one.ran = true; rest = m.long; gone = 0; asked = false;
}
function wake() {
  if (on || !live()) return;
  if (!one) { const frame = document.createElement('iframe'); Object.assign(frame, { tabIndex: -1, title: '', src: `replay/index.html${version}&show=2d&bar&fight=onyxia` }); box.append(frame); one = { frame }; rest = gone = 0; asked = true; }
  on = true; before = performance.now(); rate = null;
  const p = player(one); if (p && one.ran) p.play(true);
  requestAnimationFrame(beat);
}
small.addEventListener('change', wake);
document.addEventListener('visibilitychange', wake);
addEventListener('load', () => new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }, { rootMargin: '120px' }).observe(box));
})(globalThis.WDW = globalThis.WDW || {});

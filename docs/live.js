// The moving background of the guild's page: fights out of the guild's own raids, picked at random and
// played by the Replay tab's own player (replay/boot.js, `show`) with nothing over them, a new one every
// quarter of a minute. Nothing of it leaves the browser. Where there is none to play, and on phones, slow
// computers and for who asked for less motion, the front page's still picture stands there. front.js does
// the same with made-up fights.
(function (WDW) {
'use strict';

const { el } = WDW, version = new URL(document.currentScript.src).search, root = new URL('.', document.baseURI).href;
// [encounter]: how many yards from the boss one sees up and down. front.js may have better ones (WDW.GOOD_FIGHTS).
const NEAR = { 3483: 15, 3491: 16, 3489: 17, 3484: 19, 3486: 15, 3485: 16, 3487: 18, 3488: 16, 3490: 18, 1084: 26, 3338: 18, 3339: 18, 3344: 16, 3345: 19, 3346: 14, 3347: 16, 3337: 13 }, USUAL = 17;
// Never these: their replays aren't ready to be looked at (Priestess, The Wild King, Nythus).
const NEVER = [3341, 3349, 3348];
// Of one raid in a row, before another raid's.
const ROW = 3;
const LONG = 15, FADE = 1, SLOW = 24, LEAST = 35; // seconds a fight is on, of the fade, the frames a second under which the picture is better, and how long a pull must be
const stage = el('div'), stop = el('button', '', 'Pause'), what = el('button'), name = el('b'), said = el('p', 'hero-fight', name, what, stop);
stage.id = 'guild-fights';
stop.type = what.type = 'button';
const small = matchMedia('(max-width: 860px), (pointer: coarse)');
let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData);
let raids = [], known = '', fights = null, seen = false, given = false, now = null, next = null, asking = false, left = LONG, last = 0, count = null, going = false;

const shuffled = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const near = (enc) => (WDW.GOOD_FIGHTS || {})[enc] || NEAR[enc] || USUAL, fits = (enc) => WDW.hasReplay(enc) && !NEVER.includes(enc);
const isTen = (enc) => enc >= 3483 && enc <= 3491; // the Barrow Deeps, whose replays are the most polished
// One fight after another, for ever, from every raid in turn and no fight twice until all were on. A 10-man raid goes first.
async function* fightsOf(list) {
  const some = list.filter(({ sums }) => sums.pulls.some((p) => fits(p.enc))), empty = new Set(), been = new Set();
  let first = true;
  while (empty.size < some.length) {
    const round = shuffled(some);
    if (first) round.sort((a, b) => b.sums.pulls.some((p) => isTen(p.enc)) - a.sums.pulls.some((p) => isTen(p.enc)));
    first = false;
    for (const { raid } of round) {
      if (empty.has(raid)) continue;
      let good = [];
      try {
        const bytes = await WDW.keptReplays(raid.id);
        if (bytes) {
          const all = await WDW.unpackReplays(bytes), { result } = await WDW.unpackRaid(await WDW.keptBytes(raid.id));
          good = result.pulls.map((pull, at) => ({ raid, result, pull, at, kept: all[WDW.pullKey(pull)], key: `${raid.id} ${at}` })).filter(({ pull, kept }) => kept && kept.len >= LEAST && fits(pull.enc));
        }
      } catch (e) { console.error('No fights of this raid for the background', e); }
      if (!good.length) { empty.add(raid); continue; }
      if (good.every(({ key }) => been.has(key))) for (const { key } of good) been.delete(key);
      const row = [];
      for (const one of shuffled(good)) if (row.length < ROW && !been.has(one.key) && !row.some((o) => o.pull.enc === one.pull.enc)) row.push(one);
      for (const one of row) { been.add(one.key); yield one; }
    }
  }
}
// What the player asks the frame for (replay/boot.js). A wipe's last part is mostly people lying about.
function pullOf({ result, pull, kept }) {
  const got = WDW.pullToPlay(result, pull, kept), end = Math.max(1, kept.len * (pull.kill ? 1 : 0.7) - LONG - 3);
  return { ...got, low: 130 /* what the button covers */, keep: { t: Math.min(8, end) + Math.random() * Math.max(0, end - 8), foe: -1, speed: 1, fits: [false, false], lens: [null, Math.log(near(pull.enc) * 3.43)] } };
}

const runs = () => wanted && seen && !given && raids.length && !small.matches && !document.hidden;
const player = (one) => { const w = one && one.frame.contentWindow; return w && w.REPLAY && w.REPLAY.ready && w.REPLAY.debug; };
const drop = (one) => { if (one) one.frame.remove(); };
async function prepare() {
  asking = true;
  const mine = fights, { value: fight } = await mine.next();
  if (mine !== fights) return;
  asking = false;
  if (!fight) { // none to play: read by an older page, their logs still have them
    given = !now;
    if (given && raids.some(({ raid }) => WDW.isOldRaid(raid))) line('', 'Reimport your raids to see their fights here', '', () => document.getElementById('whole-raids').click());
    return;
  }
  const frame = el('iframe');
  frame.pull = () => pullOf(fight);
  Object.assign(frame, { tabIndex: -1, title: '', src: `replay/index.html${version}&show=2d&fight=${WDW.REPLAYS[fight.pull.enc].id}` });
  stage.append(frame);
  next = { fight, frame };
}
// What it says under the header, and what its link does.
function line(boss, text, title, act) {
  name.textContent = boss;
  Object.assign(what, { textContent: text, title, onclick: act });
  stop.hidden = !boss;
  said.hidden = false;
}
function swap() {
  const old = now, { pull, raid, at } = next.fight;
  now = next; next = null; left = LONG; count = null;
  player(now).play(true);
  now.frame.classList.add('on');
  line(`${pull.boss}, ${new Date(pull.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })}`, 'Watch this replay', 'Opens this replay at this moment', () => {
    let t = 0;
    try { t = now.frame.contentWindow.REPLAY.place().t; } catch { /* From its start then. */ }
    WDW.openKept(raid.id, { tab: 'replay', tempo: {}, stats: {}, replay: { at, keep: { t } } });
  });
  if (old) setTimeout(drop, FADE * 1000, old);
}
// Nothing plays and nothing is shown of it.
function clear() { drop(now); drop(next); now = next = count = null; asking = false; said.hidden = true; }
function tick(t) {
  if (!runs()) { going = false; for (const one of [now, next]) { const p = player(one); if (p) p.play(false); } return; }
  requestAnimationFrame(tick);
  const d = Math.min(.25, (t - last) / 1000); last = t;
  if (now) left -= d;
  // Is it smooth? Counted while nothing else loads; then the next one gets ready.
  if (now && !next && !asking && left < LONG - 1.5) {
    count = count || { from: t, n: 0 }; count.n++;
    if (t - count.from > 2000) { if (count.n / (t - count.from) * 1000 < SLOW) { given = true; return clear(); } prepare(); }
  }
  if (!now && !next && !asking) prepare();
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

// The page is drawn again at every change; the fights go on behind it. `list` is [{ raid, sums }], `top` the header
// they are as high as. Returns the line that says which fight it is.
const size = new ResizeObserver(([e]) => { stage.style.height = `${e.target.offsetHeight}px`; });
WDW.guildFights = function (top, list) {
  size.disconnect();
  size.observe(top);
  const ids = list.map(({ raid }) => raid.id).sort().join();
  if (list.length && ids !== known) { clear(); known = ids; raids = list; given = false; fights = fightsOf(list); }
  // The page comes first.
  (window.requestIdleCallback || setTimeout)(run);
  return said;
};
said.hidden = true;
document.getElementById('guild-top').before(stage);
// Scrolled away it waits. On another page of the site it makes room for what plays there.
new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; if (!seen && !stage.getClientRects().length) { clear(); if (raids.length) fights = fightsOf(raids); } run(); }).observe(stage);
})(globalThis.WDW = globalThis.WDW || {});

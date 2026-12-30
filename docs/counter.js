// "1,234 reports generated!": how many raids people have read here, in all. GitHub only hands
// out files, so Abacus (https://v2.jasoncameron.dev/abacus) keeps the number. It is only ever
// told "one more", nothing of the raid. Without an answer there is no ticker, and nothing else changes.
//
// A raid counts once in each browser, whatever it was read from and however often. Which ones
// have is kept there, as [encounter, time] of their pulls. Shared files and links never count.
(function (WDW) {
'use strict';

const COUNTER = 'https://abacus.jasoncameron.dev/', NAME = '/wallhackjack.github.io/whodoeswhat-reports';
const COUNTED = 'wdw.counted', MOST_PULLS = 3000, SAME_PULL_SECONDS = 60, ROLL_MS = 900;
// Copies of the site being worked on don't count, nor do saved files, which can't reach it.
const live = location.hostname === 'wallhackjack.github.io' && !WDW.saved;

let shown = 0;
function draw(total) {
  if (!(total > 0)) return;
  const from = shown || Math.max(0, total - 40), begun = performance.now();
  const write = (n) => {
    for (const place of document.querySelectorAll('.ticker')) {
      place.hidden = false;
      place.replaceChildren(WDW.el('b', '', n.toLocaleString()), n === 1 ? ' report generated!' : ' reports generated!');
    }
  };
  shown = total;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return write(total);
  // Rolls up to where it is.
  requestAnimationFrame(function roll(now) {
    if (shown !== total) return;
    const done = Math.min(1, Math.max(0, now - begun) / ROLL_MS);
    write(Math.round(from + (total - from) * (1 - (1 - done) ** 3)));
    if (done < 1) requestAnimationFrame(roll);
  });
}

async function ask(what) {
  const answer = await fetch(COUNTER + what + NAME, { credentials: 'omit', cache: 'no-store' });
  if (!answer.ok) throw new Error(`The counter answered ${answer.status}.`);
  const { value } = await answer.json();
  if (!Number.isSafeInteger(value)) throw new Error('The counter gave no number.');
  draw(value);
}

const counted = () => { try { return JSON.parse(localStorage.getItem(COUNTED)) || []; } catch { return []; } };

// One more for each of these results that is new to this browser. Never holds the report up.
let last = Promise.resolve();
WDW.countReports = function (results) {
  if (!live) return;
  last = last.then(async () => {
    for (const { pulls } of results) {
      const before = counted(), mine = pulls.map((p) => [p.enc, Math.round(p.at)]);
      if (!mine.length || mine.some(([enc, at]) => before.some((b) => b[0] === enc && Math.abs(b[1] - at) <= SAME_PULL_SECONDS))) continue;
      await ask('hit');
      localStorage.setItem(COUNTED, JSON.stringify([...before, ...mine].slice(-MOST_PULLS)));
    }
  }).catch((e) => console.warn(e));
};

if (live) ask('get').catch((e) => console.warn(e));
})(globalThis.WDW = globalThis.WDW || {});

// The moving picture on the front page: three boss fights as the Replay tab shows them in 3D. It is
// only fetched while the front page is open, and stands still for who asked their computer for less motion.
(function () {
'use strict';

const film = document.getElementById('film'), name = document.getElementById('film-name'), start = document.getElementById('start');
if (!film) return;
// Who is on from which second. The film fades from one to the next.
const BOSSES = [[0, 'Nythus the Dreambound'], [3.9, 'Gharalis the Abyssal'], [8, 'Kathris the Haunted'], [12.1, 'Nythus the Dreambound']];
const title = name.querySelector('b'), stop = name.querySelector('button'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let wanted = !calm.matches, here = false;

function run() {
  if (wanted && here && !film.src) film.src = film.dataset.src;
  if (wanted && here) film.play().catch(() => { /* Not allowed here: the first picture stays. */ });
  else film.pause();
  stop.textContent = wanted ? 'Pause' : 'Play';
}
film.addEventListener('timeupdate', () => {
  const [, who] = BOSSES.findLast(([from]) => film.currentTime >= from);
  if (title.textContent !== who) title.textContent = who;
});
// No film in this browser: nothing to pause then.
film.addEventListener('error', () => { stop.hidden = true; });
stop.addEventListener('click', () => { wanted = !wanted; run(); });
new IntersectionObserver(([seen]) => { here = seen.isIntersecting; run(); }).observe(start);
})();

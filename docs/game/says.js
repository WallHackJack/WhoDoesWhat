// What the game says about the player's own presses and blows.
//   G.says(g) = { update() }: why a press did nothing, right above the combo points, the resource bar or the cast bar, whichever is the highest there. What only has to wait for a cooldown is said small and pale.
//     Short of energy, rage or mana: that bar flashes and shows how much is missing.
//   G.slip(f) = how a word in the air looks that tells how a blow failed (Miss, Dodge, Parry, Resist, Immune ...), or null for any other word. hud.js draws it.
(function (G) {
const SHORT = { 'Target needs to be in front of you': 'Not facing the target', 'You must be behind your target': 'Get behind the target', 'Ability is not ready yet': 'Not ready yet', 'That ability requires combo points': 'No combo points' };
const QUIET = /not ready|in progress|^Not yet$/i, LACKS = /^Not enough (\w+)/, GAP = 10, SAME = .9;
G.says = (g) => {
  const $ = (id) => document.getElementById(id), e = $('error'), power = $('power'), bar = power.querySelector('.bar'), need = document.createElement('em'); need.id = 'need'; let last = null, text = '', at = -9, off = 0;
  bar.append(need);
  const again = (o, name) => { o.classList.remove(name); void o.offsetWidth; o.classList.add(name); };
  function place() { const cast = $('mycast'), low = e.parentNode.getBoundingClientRect().bottom, top = Math.min(power.getBoundingClientRect().top, cast ? cast.getBoundingClientRect().top : 1e9); e.style.bottom = low - top + GAP + 'px'; }
  function flash(kind, cost) {
    const main = kind === g.main(), thin = power.querySelector('.thin'), on = main ? bar : thin; if (!on) return; again(on, 'short'); off = g.now + .7;
    const full = g.most(kind), have = g.P[kind]; need.hidden = !main || !(cost > have); if (!need.hidden) { const a = have / full * 100; need.style.left = a + '%'; need.style.width = Math.min(100, cost / full * 100) - a + '%'; }
  }
  return { update() {
    const q = g.error; if (off && (g.now > off || g.now < off - 1)) { off = 0; for (const o of power.querySelectorAll('.short')) o.classList.remove('short'); }
    if (q === last) return; last = q; if (!q || !q.s.trim()) { e.className = ''; e.textContent = ''; text = ''; return; }
    const s = SHORT[q.s] || q.s, now = performance.now() / 1e3, quiet = QUIET.test(s), same = s === text && now - at < SAME;
    if (quiet && !same && now - at < .6 && text && !QUIET.test(text)) return; // never over something one can do something about
    text = s; at = now; e.textContent = s; place(); e.className = quiet ? 'quiet' : ''; again(e, same ? 'again' : 'say'); const l = LACKS.exec(q.s); if (l) flash(l[1], q.cost);
  } };
};
const INK = { Miss: '#e9edf5', Dodge: '#ffe08a', Parry: '#ffb86a', Block: '#cfd6e2', Resist: '#c9a2ff', Immune: '#ff9a8a', Absorb: '#9fd8ff' }; let side = 1;
G.slip = (f) => { const c = INK[f.word]; if (!c) return null; if (!f.slip) { side = -side; f.slip = { c: f.me ? '#a8e4ff' : c, size: f.name === 'Melee' && !f.me ? 21 : 29, dx: side * 74 }; } return f.slip; };
})(globalThis.GAME = globalThis.GAME || {});

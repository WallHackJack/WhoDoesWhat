// The second screen: what can change in the middle of a fight without starting it anew (g.change in sim.js). The opening screen has it behind its Settings button (menu.js), pause has it as Settings (boot.js); both are drawn from ROWS.
// A raid from a log and a made-up one have some values of their own: what stands for the log is only there with one, and the log's own takes the place of chance.
// Whatever needs a new fight (boss, spec, raid, healers, tanks) stays on the first screen.
(function (G) {
'use strict';
const KEEP = 'wdw.game', el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// [name, heading, for bosses only (true) or the training dummies only ('yard'), [value, words, what it means, where: 'log' = only for a raid from a log, 'made' = only for a made-up one]]
const ROWS = [
  ['gear', 'Gear', false, [['bis', 'BiS', 'The best pieces that the top raiders of your spec wear'], ['top', 'Guild 10%', 'Geared like the best tenth of your guild'], ['guild', 'Guild average', 'Geared like the average of your guild'], ['log', 'Spec in log', 'About the damage that the raider of your spec did in the chosen log, if you play well. Healers get that raider\'s gear', 'log']]],
  ['parse', 'Raid damage', true, [['99', '99', 'The whole raid plays like the best 1 in 100 of their specs on this boss, healers too'], ['95', '95', 'The whole raid plays like the best 1 in 20 of their specs on this boss, healers too'], ['80', '80', 'The whole raid plays like the best 1 in 5 of their specs on this boss, healers too'], ['50', '50', 'The whole raid plays like the middle of their specs on this boss, healers too'], ['10', '10', '9 in 10 of their specs do better than this raid on this boss, healers too']]],
  ['mates', 'Mechanics', true, [['flawless', 'Nail them', 'Nobody else makes a mistake'], ['slips', 'A few slips', 'Now and then somebody else is late or stands in the wrong place, in any raid and differently each time', 'made'], ['sloppy', 'Many slips', 'A raid that is still learning the boss. Somebody gets it wrong nearly every time, and it can cost you the fight', 'made'], ['log', "Log's mistakes", 'The others get wrong what they got wrong in the log', 'log']]],
  ['aims', 'Targets', true, [['log', 'As the log', 'The boss picks whom he picked in the log', 'log'], ['random', 'Random', 'The boss picks somebody else each time', 'made'], ['lucky', 'Parse', 'For your best damage: what picks raiders at random passes you by, unless it helps you, like the Well of Sorrow\'s Power Overwhelming. Kept apart in your records']]],
  ['span', 'Fight length', 'yard', [['0', 'No limit', 'A fight goes on until you stop'], ...[[30, '30 s', '30 seconds'], [60, '1 min', 'a minute'], [120, '2 min', '2 minutes'], [180, '3 min', '3 minutes'], [300, '5 min', '5 minutes']].map(([n, s, l]) => [String(n), s, `A fight ends by itself after ${l}, with its report`])]],
  ['hints', 'Damage hints', false, [['off', 'Off', 'Only what the game itself shows'], ['on', 'On', 'Circles where something will hit and how far it reaches, and a line on what to do about it']]],
];
const PARSES = [99, 95, 80, 50, 10], chosen = (box, name) => { const r = box.querySelector(`input[name=${name}]:checked`); return r ? r.value : ''; };
G.settings = {
  // Fills box with the rows; trinkets go under the gear (trinkets.js fills that, not in pause: they can't change in a fight)
  draw(box) {
    box.classList.add('settings'); let into = el('div', 'wear'); box.append(into); // what one wears, then how the fight plays, each on a panel of its own
    for (const [name, title, fights, list] of ROWS) {
      const s = el('section', (fights === 'yard' ? 'yard' : fights ? 'pulls' : '') + (name === 'aims' || name === 'hints' ? ' half' : '')), row = el('div', 'crew'), h = el('h3', '', title), l = el('div', name === 'parse' ? 'either parses' : 'either'), say = el('p'); h.id = `h-${name}`; l.id = `set-${name}`; l.setAttribute('role', 'group'); l.setAttribute('aria-labelledby', h.id); if (name === 'gear') { say.id = 'worn'; say.setAttribute('role', 'status'); } else say.className = 'about';
      l.all = []; for (const [value, words, about, where] of list) { const b = el('label'), r = Object.assign(el('input'), { type: 'radio', name, value }); b.title = about; b.append(r, el('span', '', words)); l.append(b); l.all.push([b, where]); } row.append(h, l); s.append(row, say); into.append(s);
      if (name === 'gear') { const t = el('section'); t.id = 'trinkets'; into.append(t); into = el('div', 'play'); box.append(into); }
    }
  },
  // What is kept, put into the rows; what was never chosen or is from an old version gets the usual
  fill(box, kept, log) { if (kept.mates === 'lucky') { kept.mates = 'flawless'; kept.aims = 'lucky'; } /* parse mode once stood under Mechanics */ const now = { gear: ['bis', 'top', 'guild'].includes(kept.gear) ? kept.gear : log ? 'log' : 'guild', parse: PARSES.includes(kept.parse) ? kept.parse : 50, mates: kept.mates, aims: kept.aims, span: kept.span || 0, hints: G.hints.on ? 'on' : 'off' }; for (const k in now) { const l = box.querySelector('#set-' + k), all = l.all.filter(([, where]) => !where || where === (log ? 'log' : 'made')).map(([b]) => b); l.replaceChildren(...all); (all.map((b) => b.firstChild).find((r) => r.value === String(now[k])) || all[0].firstChild).checked = true; } /* the first is the usual one, also for what is kept from the other kind of raid */ G.settings.tell(box); },
  // The line under each row
  tell(box) { for (const [name, , , list] of ROWS) { const p = box.querySelector(`#set-${name}`).closest('section').querySelector('.about'); if (p) p.textContent = (list.find((q) => q[0] === chosen(box, name)) || [])[2] || ''; } },
  // How the raid plays, as G.sim wants it
  how: (box) => ({ mates: chosen(box, 'mates'), parse: +chosen(box, 'parse'), aims: chosen(box, 'aims') }),
  span: (box) => +chosen(box, 'span'), // how long a fight at the dummies lasts, 0 = no limit
  // In pause: every choice counts at once and is kept for the next fight. dress(kind) = { outfit, says } (menu.js)
  live(g, dress) {
    const box = el('form'), read = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (_) { return {}; } }, seat = !!G.boss.seat; let asked = 0; G.settings.draw(box); G.settings.fill(box, { ...read(), gear: g.how.gear && g.how.gear.kind, ...(seat && { span: g.how.span }), ...(!seat && { parse: g.how.parse, mates: g.how.mates, aims: g.how.aims }) }, !!g.how.log);
    for (const s of box.querySelectorAll('.pulls')) s.hidden = seat; for (const s of box.querySelectorAll('.yard')) s.hidden = !seat; box.addEventListener('submit', (e) => e.preventDefault());
    const worn = box.querySelector('#worn'), clothes = async (put) => { const mine = ++asked, q = await dress(chosen(box, 'gear')); if (mine !== asked || !q) return; worn.textContent = q.says; if (put) g.change({ gear: q.outfit }); }; clothes(false);
    box.addEventListener('change', (e) => { const n = e.target.name; if (!ROWS.some((r) => r[0] === n)) return; G.settings.tell(box); if (n === 'hints') { G.hints.on = chosen(box, n) === 'on'; return; } const kept = read(); kept[n] = n === 'parse' || n === 'span' ? +chosen(box, n) : chosen(box, n); try { localStorage.setItem(KEEP, JSON.stringify(kept)); } catch (_) { } if (n === 'gear') clothes(true); else g.change(n === 'span' ? { span: G.settings.span(box) } : G.settings.how(box)); });
    return box;
  },
};
})(globalThis.GAME = globalThis.GAME || {});

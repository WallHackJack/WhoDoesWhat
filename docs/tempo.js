// The Tempo tab: each fight as bars against its clock. What was kept up on the boss and
// the raid, when cooldowns and potions went off, and for the specs with a sheet
// (sheets.js) a grade, what to fix first, the opener and every Death Mark or Bite.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el, percent, clock } = WDW, { length, inside } = WDW.spans;

let shown = null, fight = -1, kits = {};

// Why there is nothing to show, or nothing if there is.
WDW.nothingIn = (result) => (!result.pulls.length ? 'There are no boss fights in the part of the log that counts.'
  : result.pulls.some((p) => p.detail) ? '' : 'This link holds the consumes only. Read the combat log file or the Warcraft Logs report, and every cast, buff and debuff is here.');
const whole = (n) => Math.round(n).toLocaleString();
const isShort = (n) => (n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(Math.round(n)));

// "Restore Mana" is a potion's spell; people know the potion.
const spellName = WDW.spellName = (detail, id) => (WDW.SPELLS[id] || [])[1] || detail.spells[id] || 'Spell ' + id;

// The sheets for every spec a raider played that night, each with those specs of theirs: Map(sheet -> Set(spec)).
function sheetsOf(result, who) {
  const usual = result.specs[who], out = new Map();
  for (const spec of new Set([usual, ...result.pulls.filter((p) => p.detail).map((p) => WDW.specIn(p.detail, who, usual))])) for (const sheet of WDW.sheetsFor(result.classes[who], spec)) out.set(sheet, (out.get(sheet) || new Set()).add(spec));
  return out;
}
// Raiders with a sheet, best first: [{ who, sheet, pulls: [grade or null], score, seconds }].
// The score is the pulls' own, by how long each lasted. A druid can be here as cat and bear.
WDW.gradedRaiders = function (result) {
  const out = [], all = WDW.kits(result.pulls);
  for (const who in result.classes) for (const [sheet, specs] of sheetsOf(result, who)) {
    const pulls = result.pulls.map((p) => (p.detail && specs.has(WDW.specIn(p.detail, who, result.specs[who])) ? WDW.grade(sheet, p.detail, who, all[who]) : null)), real = pulls.filter(Boolean);
    if (!real.length) continue;
    const seconds = real.reduce((sum, g) => sum + g.seconds, 0);
    const score = real.reduce((sum, g) => sum + g.score * g.seconds, 0) / seconds;
    out.push({ who, sheet, pulls, score, seconds, letter: WDW.letter(score) });
  }
  return out.sort((a, b) => b.score - a.score);
};

// Who was in a raid and what as, [[name, 'tank', 'healer' or 'damage']], tanks first. Each is there
// once, as what they were for longest.
const ROLES = ['tank', 'healer', 'damage'];
WDW.rosterOf = function (result) {
  const all = WDW.kits(result.pulls);
  return Object.keys(result.classes).map((who) => {
    const time = { tank: 0, healer: 0, damage: 0 }, usual = result.specs[who];
    for (const p of result.pulls) if (p.detail) {
      const could = WDW.sheetsFor(result.classes[who], WDW.specIn(p.detail, who, usual));
      // Only a grade tells a cat from a bear.
      const sheet = could.length > 1 ? could.map((s) => [s, WDW.grade(s, p.detail, who, all[who])]).filter(([, g]) => g).sort((a, b) => b[1].seconds - a[1].seconds).map(([s]) => s)[0] : could[0];
      if (sheet) time[sheet.role] += p.seconds || 1;
    }
    const most = [...ROLES].sort((a, b) => time[b] - time[a])[0], known = WDW.sheetsFor(result.classes[who], usual)[0];
    return [WDW.displayName(who), time[most] ? most : known ? known.role : 'damage'];
  }).sort((a, b) => ROLES.indexOf(a[1]) - ROLES.indexOf(b[1]) || a[0].localeCompare(b[0]));
};

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

// The letter in a ring that fills with the score.
WDW.badge = function (letter, score, big) {
  const box = el('div', `badge q-${letter}${big ? ' big' : ''}`, el('b', '', letter), el('span', '', String(Math.round(score))));
  box.style.setProperty('--score', score.toFixed(1));
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `Grade ${letter}, ${Math.round(score)} out of 100`);
  return box;
};

const at = (node, from, to, seconds) => {
  node.style.left = from / seconds * 100 + '%';
  if (to !== undefined) node.style.width = Math.max(0, to - from) / seconds * 100 + '%';
  return node;
};
// What the game says about the first of these that is an item or an ability it describes.
const itemIds = new Map(Object.values(WDW.SPELLS).map(([id, name]) => [name, id]));
const described = (names) => {
  const item = names.map((n) => itemIds.get(n)).find(Boolean);
  return item && WDW.TIPS[item] ? { item } : { about: names.map(WDW.about).find(Boolean) || '' };
};
function piece(className, from, to, seconds, name, line) {
  const node = at(el('i', className), from, to, seconds);
  if (className === 'press') node.dataset.at = from;
  if (name) WDW.tip(node, { name, line, ...described([name]) });
  return node;
}

// An empty track. Only what is kept on the boss has the times it couldn't be hit marked
// (`reach`): elsewhere they say nothing about the bars.
function track(look, className = '', reach = false, lasting = false) {
  const { seconds } = look.detail, box = el('div', 'track ' + className);
  const uncounted = lasting ? 'so a gap here is not held against anyone. While it was up it still did damage, and that counts' : "so this isn't counted";
  // A raider's own rows have only the phases with a name; the gray stripes are for the whole raid's.
  if (reach) {
    const phases = WDW.phasesOf(look.detail), away = WDW.spans.without(WDW.spans.without([[0, seconds]], reach === 'afar' ? look.afar : look.open), look.brief);
    if (!look.who) for (const [a, b] of WDW.spans.without(away, phases.map((p) => [p.from, p.to]))) if (b - a > 1.5) box.append(piece('away', a, b, seconds, 'Boss out of reach', `${reach === 'afar' ? 'Nobody' : 'Nobody in melee'} could hit it ${clock(a)} to ${clock(b)}, ${uncounted}`));
    for (const p of phases) for (const [a, b] of WDW.spans.cross(away, [[p.from, p.to]])) box.append(piece('off', a, b, seconds, p.name, `${p.says}, ${clock(p.from)} to ${clock(p.to)}, ${uncounted}`));
  }
  if (reach && !look.who) for (const [a, b] of look.adds) box.append(piece('away adds', a, b, seconds, 'On something else', `Hitting adds ${clock(a)} to ${clock(b)}, so not graded`));
  for (const [a, b] of look.spirits) box.append(piece('angel', a, b, seconds, 'Spirit of Redemption', `Died at ${clock(a)} and could heal on as a spirit until ${clock(b)}. This time isn't graded`));
  for (const [a, b] of WDW.spans.without(look.dead, look.spirits)) box.append(piece('dead', a, b, seconds, 'Dead', `${clock(a)} to ${clock(b)}`));
  // Another main target has a row of its own that says so (`whoseLane`): stretches through every
  // row were too much (Jack).
  for (const m of look.marked) box.append(piece(m.look, m.from, m.to, seconds, m.name, `${clock(m.from)} to ${clock(m.to)}, ${m.to - m.from < 0.5 ? 'under a second' : m.to - m.from < 1.5 ? '1 second' : `${Math.round(m.to - m.from)} seconds`}: ${m.says}. ${m.graded || 'Graded as usual'}`));
  // Channeled area damage goes through every row too (Jack).
  for (const { g, from, to } of look.who ? WDW.channeled(look) : []) {
    const lit = piece('channeled', from, to, seconds, g.spell, `Channeled ${clock(from)} to ${clock(to)}: ${g.hits ? `${g.hits} hit${g.hits === 1 ? '' : 's'} on ${g.foes.size === 1 ? 'one enemy' : g.foes.size + ' enemies'}, ${whole(g.amount)} damage` : 'it hit nothing'}`);
    lit.style.setProperty('--lit', WDW.spellHue([g.spell]) || '#8aa');
    box.append(lit);
  }
  for (const h of look.held) box.append(piece('held', h.from, h.to, seconds, h.says, `${h.spell}, ${clock(h.from)} to ${clock(h.to)}, ${h.graded ? 'and it can be dodged, so this time is graded' : "so this time isn't graded"}`));
  return box;
}

// An ability's picture, an item's for what an item does, or a gap as wide so names line up.
const front = (names, size = 22) => {
  const item = Object.values(WDW.SPELLS).find(([, name]) => names.includes(name)), picture = WDW.spellPicture(names, size) || (item && WDW.picture(item[2], '', size)) || el('span');
  picture.classList.add('spell');
  return picture;
};
// A track in its ability's color: the bar's own `hue`, or the one its picture gives.
const colored = (box, bar) => {
  const hue = bar.hue || WDW.spellHue([bar.name, ...bar.spells]);
  if (hue && !bar.potion) box.style.setProperty('--hue', hue);
  return box;
};
// `key`, what its colors mean, goes under the name.
const withKey = (row, key) => {
  const label = row.firstChild, text = [...label.childNodes].filter((n) => n.nodeType === 3), named = el('div', 'named');
  label.append(named);
  named.append(...text, key);
  label.classList.add('keyed');
  return row;
};
// Bars that step up and down along a row have square corners where one step meets the next.
function squared(box) {
  const steps = [...box.children].filter((n) => n.classList.contains('up') && !n.classList.contains('crit')).map((node) => ({ node, from: parseFloat(node.style.left), to: parseFloat(node.style.left) + parseFloat(node.style.width) })).sort((a, b) => a.from - b.from);
  steps.forEach((s, i) => {
    const next = steps[i + 1];
    if (!next || next.from - s.to > 0.15 || !(s.node.style.height || next.node.style.height)) return;
    s.node.classList.add('runs-on');
    next.node.classList.add('runs-in');
  });
}
const lane = (label, value, box, says, spells = [], key) => {
  if (box.classList && box.classList.contains('track')) squared(box);
  const name = typeof label === 'string' ? el('div', label ? 'label ability' : 'label', label && front([label, ...spells]), label) : label;
  if (typeof label === 'string' && label) {
    const more = described([label, ...spells.filter((s) => spells.length === 1 || String(s).startsWith(label))]);
    if (says || more.item || more.about) WDW.tip(name, { name: label, line: says, ...more });
  } else if (says) name.title = says;
  const row = el('div', 'row lane', name, el('div', 'cost', value), box);
  return key ? withKey(row, key) : row;
};

// What a row's number leaves out of the fight and why, told by pointing at the number: a bar with
// gaps in it can still say 90%. `counted` is the time it covers, `within` what the spec answers for.
function leavingOut(row, look, name, counted, within = look.spans) {
  const { seconds } = look.detail, { cross, without } = WDW.spans, whole = [[0, seconds]], all = length(counted), why = [];
  let out = without(whole, counted);
  if (!all || length(out) < 2) return row;
  const take = (says, spans) => { const n = length(cross(out, spans)); out = without(out, spans); if (n >= 1) why.push(`${Math.round(n)} second${Math.round(n) === 1 ? '' : 's'} ${says}`); };
  const brief = look.focus.filter((f) => f.brief), names = [...new Set(brief.map((f) => f.name))], kind = names[0] && names[0].split(' ').at(-1);
  if (look.who) {
    take('dead', look.dead);
    const held = look.held.filter((h) => !h.graded);
    take([...new Set(held.map((h) => h.says.toLowerCase()))].join(' or '), held.map((h) => [h.from, h.to]));
  }
  // Getting back from a target, or to the next, takes a moment too.
  take(names.length > 1 && names.every((n) => n.endsWith(kind)) ? `with a ${kind} up` : `for ${names.join(' and ')}`, WDW.spans.union(brief.map((f) => [f.from, f.to + WDW.SWITCH])));
  take('to get to a new main target', look.switches);
  take('with the boss out of reach', without(whole, look.open));
  if (look.who) {
    take('on other targets', WDW.spans.union([...look.adds, ...without(look.elsewhere, within)]));
    take('on area damage that was worth it', without(look.graded ? WDW.worthIt(look) : [], within));
    take('in another form or stance', without(whole, within));
    take('to get it up again', whole);
  }
  const cost = row.querySelector('.cost');
  if (why.length) WDW.tip(cost, { name: `${name}: ${cost.textContent}`, line: `Counted over ${clock(all)} of the ${clock(seconds)} fight. Left out: ${why.join(', ')}.` });
  return row;
}

// A press shown as its picture, which stays inside the track at the very end.
function iconed(press) {
  press.classList.add('iconed');
  press.style.left = `min(${press.style.left}, 100% - 25px)`;
}

// What spends combo points, for any spec.
const SPENDERS = ['Rupture', 'Slice and Dice', 'Death Mark', 'Eviscerate', 'Expose Armor', 'Kidney Shot', 'Rip', 'Ferocious Bite'], spends = (bar) => SPENDERS.includes(bar.name);
// A finisher's combo points, where the log could tell.
const sent = (c) => (c.points > 0 ? el('b', 'sent', String(c.points)) : '');
const withPoints = (c) => (c.points > 0 && !WDW.SPELLS[c.spell] ? ` with ${c.points} combo point${c.points === 1 ? '' : 's'}${c.worth ? `, counted as ${c.worth} while everything is free` : ''}` : '');
// A press that came to nothing: gray, smaller and in front of the ones beside it. One that hit
// critically has a yellow border.
const FAILED = { MISS: 'Missed', DODGE: 'Dodged', PARRY: 'Parried', IMMUNE: 'Immune', EVADE: 'Evaded', RESIST: 'Resisted', DEFLECT: 'Deflected', REFLECT: 'Reflected' };
// What it did, where the fight says so for each press: only fights from the game do (game/grade.js). `dealt` and `ticked` = [amount, times], `healed` = it was healing.
const didAll = (c) => (c.failed ? 0 : (c.dealt ? c.dealt[0] : 0) + (c.ticked ? c.ticked[0] : 0));
const alone = (c) => !!c.dealt && c.dealt[1] === 1;
const what = (c) => (c.failed || !(c.dealt || c.ticked) ? '' : (c.dealt ? `. ${c.healed ? 'Healed' : alone(c) ? 'Hit for' : `${c.dealt[1]} hits for`} ${whole(c.dealt[0])}${alone(c) && c.crit ? ', a critical' : ''}` : '') + (c.ticked ? `. ${c.ticked[1]} tick${c.ticked[1] === 1 ? '' : 's'} for ${whole(c.ticked[0])}` : ''));
const how = (c) => cutting(c) + what(c) + (c.foes > 1 ? `. Hit ${c.foes} enemies` : '') + (c.clash ? `. Wasted: ${c.clash}` : '') + (c.failed ? `. ${FAILED[c.failed]}` : c.crit && !alone(c) ? (c.crits > 1 ? `. ${c.crits} critical hits, the biggest for ${whole(c.crit)}` : `. Critical for ${whole(c.crit)}`) : '');
// What it cut off of the one before.
function cutting(c) {
  if (!c.cut) return '';
  const n = c.cut.left < 10 ? c.cut.left.toFixed(1) : Math.round(c.cut.left);
  return `. Replaced the last one with ${n} seconds left${c.cut.was ? `, ${c.cut.was} point${c.cut.was === 1 ? '' : 's'} replaced by ${c.points}` : ''}${c.cut.clip ? ', cutting a tick short' : ''}`;
}
const asMissed = (node, c) => { if (didAll(c) >= 1) node.dataset.did = Math.round(didAll(c)); if (c.failed) node.classList.add('failed'); else if (c.crit) node.classList.add('crit'); if (c.clash || (c.cut && (c.cut.clip || c.cut.left > WDW.CUT))) node.classList.add('cut'); return node; };

// About how many pixels long the bars are.
let rail = 0; // set by whoever shows a report in a page of its own
const railWidth = () => rail || (innerWidth > 960 ? Math.max(Math.min(1500, innerWidth - 160), Math.min(1000, innerWidth - 40)) - 380 : innerWidth - 66);

// Kept up: solid while it was, as tall as its stacks.
// Whether this raid could have had Faerie Fire or Curse of Recklessness on the boss: a druid, or
// a second warlock, as the first has Curse of the Elements to see to (Jack).
function couldArmor(detail) {
  const count = (name) => raidersOf(detail).filter((who) => shown.classes[who] === name).length;
  return count('Druid') > 0 || count('Warlock') > 1;
}
// What is kept on somebody, and all red where that one was never put up by a raid that could.
// The number is how much of the raid's damage went into something with it on, and none at all is red,
// paladin or not (Jack).
function damagedUnder(look, bar, on, row) {
  const { detail } = look, got = WDW.damageUnder(detail, bar.spells, { guid: on === 'boss' ? undefined : on }), cost = el('div', 'cost', percent(got.share)), most = got.missed.slice(0, 3).map(([name, n]) => `${name} ${percent(n / got.all)}`);
  row.querySelector('.cost').replaceWith(cost);
  WDW.tip(cost, { name: `${bar.name}: ${percent(got.share)}`, line: `Of all the damage the raid did${on === 'boss' ? '' : ' to this boss'}, this much went into something that had it on.${on === 'boss' ? ' The bar shows the main target only.' : ''}${on === 'boss' && most.length ? ` Damage without it, out of all of it: ${most.join(', ')}.` : ''}` });
  if (!bar.wanted || look.up(bar.spells, on, 'anyone').length) return row;
  const paladins = raidersOf(detail).some((who) => shown.classes[who] === 'Paladin');
  row.querySelector('.track').append(el('b', 'unpressed', WDW.damageUnder(detail, bar.spells).share > 0.005 ? `Never on ${on === 'boss' ? 'the main target' : 'this boss'}` : paladins ? 'Nobody judged it' : 'No paladin in the raid to judge it'));
  return problem(row);
}
function keptLane(look, bar, on, ...rest) {
  // A warrior's own row counts them as well, unless a rogue's Expose Armor, which has none, was up.
  if (bar.name === 'Sunder Armor' && !bar.stacks && !look.up(['Expose Armor'], on, 'anyone').length) bar = { ...bar, stacks: 5 };
  const row = keptRow(look, bar, on, ...rest);
  if (bar.byDamage) return damagedUnder(look, bar, on, row);
  if (bar.name !== WDW.LESS_ARMOR.name || look.up(bar.spells, on, 'anyone').length || !couldArmor(look.detail) || WDW.unsaid(look, bar.spells, on)) return row;
  // Where a fight has several bosses, this may be about just one of them.
  const others = on === 'boss' ? [] : look.bosses.filter((b) => b.guid !== on && look.up(bar.spells, b.guid, 'anyone').length).map((b) => b.name);
  row.querySelector('.track').append(el('b', 'unpressed', others.length ? `Only on ${others.join(' and ')}` : 'Nobody put it up'));
  return problem(row);
}
// Whose it was, written at the front of a stretch with room for it.
function ownerOf(box, seconds, a, b, text, after = 0) {
  const room = (b - a) / seconds * railWidth() - 10 - after;
  if (room < text.length * 7.5) return;
  const node = el('span', 'owner', text);
  node.style.left = `calc(${a / seconds * 100}% + ${after}px)`;
  box.append(node);
}
// Windfury over the stretches given, with whose it was written in it. A totem from before the pull is
// paler, as a report from Warcraft Logs leaves it to be worked out.
function windfuryOn(box, seconds, spans, auras) {
  const stood = WDW.spans.union(spans), whose = [...new Set(auras.map((a) => a.by))];
  let done = [];
  for (const who of whose) for (const guess of [false, true]) {
    const theirs = auras.filter((a) => a.by === who && !!(a.likely || !a.by) === guess);
    const mine = WDW.spans.without(WDW.spans.cross(WDW.spans.union(theirs.map((a) => [a.from, a.to])), stood), done);
    for (const [a, b] of mine) {
      const why = (theirs.find((x) => x.from < b && x.to > a) || {}).likely, lines = `${clock(a)} to ${clock(b)}, ${Math.round(b - a)} seconds`;
      const up = piece(guess ? 'up likely' : 'up', a, b, seconds, 'Windfury Totem', who ? `${lines}, ${why ? `most likely ${WDW.displayName(who)}'s: ${why}. ` : `from ${WDW.displayName(who)}`}${why ? NOT_IN_REPORT : ''}` : `${lines}. Several shamans could have put it down. ${NOT_IN_REPORT}`);
      box.append(up);
    }
    // Once for each, where there is the most room.
    const [a, b] = [...mine].sort((x, y) => y[1] - y[0] - x[1] + x[0])[0] || [0, 0];
    ownerOf(box, seconds, a, b, who ? WDW.displayName(who) + (guess ? '?' : '') : 'Can\u2019t tell whose');
    done = WDW.spans.union([...done, ...mine]);
  }
}
const NOT_IN_REPORT = 'Warcraft Logs leaves out totems put down before the pull, so this is worked out from its hits. The combat log file would say';
function keptRow(look, bar, on, within = bar.afar && on !== 'self' ? look.afarSpans : look.spans, known) {
  const { seconds } = look.detail, bosses = look.bosses.map((b) => b.guid);
  // Their own presses that put it there: as pictures, or as lines where they come too fast for those.
  const mine = look.who && !bar.each && !((bar.stacks || bar.by === 'anyone') && on !== 'self') && !bar.presses && !bar.proc && !spends(bar) && on !== 'raid' && WDW.spellPicture([bar.name, ...bar.spells]) ? look.casts(bar.spells).filter((c) => c.t >= 0 && (on === 'self' || bosses.includes(c.on))) : [];
  const pressed = mine, often = mine.length > seconds / 8;
  const box = colored(track(look, (bar.proc && !/ Form$/.test(bar.name) ? 'proc' : 'kept') + (bar.presses || spends(bar) ? ' marked' : pressed.length ? ' marked' : ''), !['self', 'raid'].includes(on) && (bar.afar || (look.far && WDW.farOff(bar.spells, 'boss')) ? 'afar' : true), WDW.lasts(bar.spells, on)), bar);
  const auras = bar.passed ? look.passed(bar.spells) : look.auras(bar.spells, on, bar.by || 'me');
  // Every press by anybody that put it up again, and where it came from no press the log has.
  // What others gave a raider, like Battle Shout, is marked beside the raider's own presses of it.
  const given = on === 'self' && bar.by === 'anyone' && !!look.who;
  // One that anybody could have pressed has icons for theirs, not a mark for each.
  const marks = bar.presses && bar.by !== 'anyone';
  const strokes = marks || bar.proc || spends(bar) || on === 'raid' || (given ? false : mine.length || on === 'self') ? [] : look.detail.casts.filter((c) => c.t >= 0 && c.t <= seconds && !(given && c.who === look.who) && (bar.by === 'anyone' || !look.who || c.who === look.who) && bar.spells.includes(look.name(c.spell))).flatMap((c) => {
    // One that hits all around has no target of its own.
    const a = auras.find((x) => (c.on ? x.on === c.on : x.by === c.who) && look.name(x.spell) === look.name(c.spell) && x.from <= c.t + 0.3 && x.to > c.t + 0.1);
    return a ? [{ t: c.t, name: look.name(c.spell), by: c.who, c, n: bar.stacks ? (a.steps.filter(([t]) => t <= c.t + 0.3).at(-1) || a.steps[0])[1] : 0 }] : [];
  });
  // What goes up without a press shows each time it was renewed, unless that goes on all the time.
  const pressless = !['self', 'raid'].includes(on) && !look.detail.casts.some((c) => c.on && bar.spells.includes(look.name(c.spell))), renewed = pressless ? auras.flatMap((a) => (a.again || []).filter((t) => t >= a.from && t <= a.to).map((t) => ({ t, name: look.name(a.spell), by: a.by, n: 0 }))) : [];
  if (renewed.length && renewed.length <= seconds / 10) strokes.push(...renewed, ...auras.filter((a) => a.from > 0.1).map((a) => ({ t: a.from, name: look.name(a.spell), by: a.by, n: 0 })));
  if (strokes.length) box.classList.add('marked');
  if (bar.each) {
    // Several that do one job: a stretch for whichever was there first, in its own color.
    const turns = [];
    for (const a of [...auras].sort((x, y) => x.from - y.from || y.to - x.to)) {
      const last = turns.at(-1), name = look.name(a.spell);
      if (last && a.to <= last.to) continue;
      if (last && last.name === name && a.from <= last.to + 0.5 && !(bar.passed && !last.by.has(a.by))) { last.to = a.to; last.by.add(a.by); }
      else turns.push({ name, from: last ? Math.max(a.from, last.to) : a.from, to: a.to, by: new Set([a.by]) });
    }
    for (const { name, from, to, by } of turns) {
      const line = `${clock(from)} to ${clock(to)}, from ${[...by].map(WDW.displayName).join(' and ')}`, up = piece(bar.passed && !by.has(look.who) ? 'up elsewhere' : 'up', from, to, seconds, name, line + (bar.passed && !by.has(look.who) ? ', who cast it over theirs' : ''));
      up.style.setProperty('--hue', WDW.spellHue([name]) || 'var(--up)');
      box.append(up);
      if ((to - from) / seconds * railWidth() >= 14 && !strokes.some((s) => Math.abs(s.t - from) < 1)) strokes.push({ t: from, name, by: [...by][0], n: 0 });
    }
  } else if (bar.stacks) {
    const counts = [], changes = [];
    for (const a of auras) a.steps.forEach(([from, n], i) => {
      const to = Math.min(a.to, (a.steps[i + 1] || [a.to])[0]), node = piece('up', from, to, seconds, bar.name, `${n} of ${bar.stacks}, ${clock(from)} to ${clock(to)}`);
      node.style.height = Math.max(20, n / bar.stacks * (box.classList.contains('marked') ? 80 : 100)) + '%';
      if (!i || a.steps[i - 1][1] !== n) changes.push([from, n]);
      box.append(node);
    });
    // The count at every change, then at every press that only kept it up, where there is room.
    // They are laid over the bars, so that pointing at a bar never covers one.
    const kept = look.detail.casts.filter((c) => c.t >= 0 && !c.failed && (bar.by === 'anyone' || c.who === look.who) && bar.spells.includes(look.name(c.spell))).flatMap((c) => {
      const a = auras.find((x) => x.on === c.on && x.from <= c.t && x.to > c.t + 0.3);
      return a && !a.steps.some(([t]) => Math.abs(t - c.t) < 0.5) ? [[c.t, a.steps.filter(([t]) => t <= c.t).at(-1)[1]]] : [];
    });
    const ends = [...changes.map(([t]) => t), ...auras.map((a) => a.to)], room = 12 / railWidth() * seconds;
    if (!strokes.length) {
    for (const [t, n] of changes) if (ends.every((e) => e <= t || e - t > room)) counts.push([t, n]);
    for (const [t, n] of kept) if (counts.every(([o]) => Math.abs(o - t) > room) && ends.every((e) => e <= t || e - t > room)) counts.push([t, n]);
    for (const [t, n] of counts) { const count = el('b', 'sent count', String(n)); count.style.left = `min(${t / seconds * 100}%, 100% - 27px)`; box.append(count); }
    }
  } else if (on === 'raid') windfuryOn(box, seconds, auras.map((x) => [x.from, x.to]), auras);
  else for (const [a, b] of WDW.spans.union(auras.map((x) => [x.from, x.to]))) {
    // Whose it was, where it could be anybody's.
    const by = bar.by === 'anyone' ? [...new Set(auras.filter((x) => x.from < b && x.to > a && shown.classes[x.by]).map((x) => WDW.displayName(x.by)))] : [];
    if (bar.by === 'anyone' && !mine.length && !bar.proc && !bar.presses && !['self', 'raid'].includes(on) && (b - a) / seconds * railWidth() >= 28 && !strokes.some((s) => Math.abs(s.t - a) < 1)) {
      const first = auras.filter((x) => x.from <= a + 0.1 && x.to > a)[0];
      if (first) strokes.push({ t: a, name: look.name(first.spell), by: first.by, n: 0 });
    }
    box.append(piece('up', a, b, seconds, bar.name, `${clock(a)} to ${clock(b)}, ${Math.round(b - a)} seconds` + (by.length ? `, from ${by.join(' and ')}` : '')));
  }
  // Every tick that was critical, over the seconds it stands for.
  const crits = look.who && on !== 'self' ? look.detail.crits.filter((c) => c.who === look.who && [bar.name, ...bar.spells].includes(c.spell) && bosses.includes(c.on)) : [];
  for (const c of crits) for (const [a, b] of WDW.spans.cross([[Math.max(0, c.t - WDW.BLEED_TICKS[c.spell]), c.t]], WDW.spans.union(auras.map((x) => [x.from, x.to])))) {
    const tick = piece('up crit', a, b, seconds, bar.name, `Critical tick at ${clock(c.t)}: ${whole(c.amount)} damage`), on = bar.stacks && auras.find((x) => x.on === c.on && x.from <= b && x.to >= a);
    // As tall as the stacks it was for.
    if (on) tick.style.height = Math.max(20, (on.steps.filter(([t]) => t < b).at(-1) || on.steps[0])[1] / bar.stacks * (box.classList.contains('marked') ? 80 : 100)) + '%';
    box.append(tick);
  }
  // Their icons where there is room for them: the first of a quick few, or the last where stacks
  // count up, whose steps show anyway. Then the ones that missed.
  // On a raider's own page only theirs are icons, and everybody else's are pips.
  const px = seconds / railWidth(), wide = 28 * px, placed = [], pips = [], ours = (s) => !look.who || s.by === look.who, missed = (s) => !!(s.c && s.c.failed), landed = strokes.filter((s) => !missed(s)).sort((a, b) => a.t - b.t);
  const tells = (s) => `${WDW.displayName(s.by)} at ${clock(s.t)}${s.n && !missed(s) ? `, ${s.n} of ${bar.stacks} on it` : ''}${s.c ? how(s.c) : ''}`;
  for (const s of [...(bar.stacks ? landed.reverse() : landed), ...strokes.filter(missed)].filter(ours)) {
    const face = WDW.spellPicture([s.name, bar.name]);
    if (!face || placed.some((t) => Math.abs(t - s.t) < wide)) continue;
    placed.push(s.t);
    const press = piece('press', s.t, undefined, seconds, s.name, tells(s));
    if (s.c) asMissed(press, s.c);
    iconed(press);
    press.append(face, !missed(s) && (s.n || (s.c && s.c.foes > 1)) ? el('b', 'sent', String(s.n || s.c.foes)) : '');
    box.append(press);
  }
  // Each pip where it can be told from the next, its stacks where there is room to read them.
  for (const s of landed.concat(strokes.filter(missed)).filter((s) => !ours(s)).sort((a, b) => b.t - a.t)) {
    if (placed.some((t) => s.t > t - 5 * px && s.t < t + wide) || pips.some((t) => Math.abs(t - s.t) < 6 * px)) continue;
    const pip = piece('mark-at other', s.t, undefined, seconds, s.name, tells(s)), next = Math.min(...[...placed, ...pips].filter((t) => t > s.t), seconds);
    if (s.c) asMissed(pip, s.c);
    if (s.n && !missed(s) && next - s.t > 15 * px) pip.append(el('b', 'sent', String(s.n)));
    pips.push(s.t);
    box.prepend(pip);
  }
  const shareOf = (spells) => { const time = look.counted(spells, on, bar.by || 'me', within), all = length(time); return !bar.passed ? look.share(spells, on, bar.by || 'me', within) || 0 : all ? length(WDW.spans.cross(WDW.spans.union(auras.filter((a) => spells.includes(look.name(a.spell))).map((a) => [a.from, a.to])), time)) / all : 0; };
  const share = shareOf(bar.spells);
  const telling = (row) => leavingOut(row, look, bar.name, (known && known.counted) || look.counted(bar.spells, on, bar.by || 'me', within), within);
  if (bar.named) {
    // Which of them it was, the longest first: mostly one by its name, several as what they are.
    const which = bar.spells.map((s) => [s, shareOf([s])]).filter(([, n]) => n >= 0.01).sort((a, b) => b[1] - a[1]);
    if (which.length) return telling(lane(which.filter(([, n]) => n >= 0.05).length < 2 ? which[0][0] : bar.named[0], percent(known ? known.value : share), box, `Time with any ${bar.named[1]} up: ${which.map(([s, n]) => `${s} ${percent(n)}`).join(', ')}` + (bar.says ? `. ${bar.says}` : ''), which.map(([s]) => s)));
  }
  // Pressed for its own sake too: a mark for every time.
  const presses = bar.presses ? look.casts(bar.spells).filter((c) => c.t >= 0) : [];
  if (often) for (const c of mine) box.append(asMissed(piece('mark-at', c.t, undefined, seconds, bar.name, `Pressed at ${clock(c.t)}${how(c)}`), c));
  else for (const c of spends(bar) ? look.casts(bar.spells).filter((x) => x.t >= 0) : mine) {
    const press = piece('press', c.t, undefined, seconds, bar.name, `Pressed at ${clock(c.t)}${spends(bar) ? withPoints(c) : ''}${how(c)}`);
    asMissed(press, c);
    iconed(press);
    press.append(WDW.spellPicture([bar.name, ...bar.spells]), spends(bar) ? sent(c) : '');
    box.append(press);
  }
  if (marks) for (const c of presses) {
    box.append(asMissed(piece('mark-at', c.t, undefined, seconds, bar.name, `Pressed at ${clock(c.t)}${how(c)}`), c));
  }
  // A form's picture where each stretch in it starts.
  if (bar.proc && / Form$/.test(bar.name)) for (const { from, to } of auras) if (to > 0) {
    const face = WDW.spellPicture([bar.name, ...bar.spells]), press = piece('press', Math.max(0, from), undefined, seconds, bar.name, from <= 0 ? 'On from before the pull' : `Shifted at ${clock(from)}, until ${clock(to)}`);
    if (!face) break;
    iconed(press);
    press.append(face);
    box.append(press);
  }
  // Where its stacks ran out on them.
  const drops = bar.drops ? bar.drops(look) : [];
  for (const d of drops) {
    const mark = piece('lost-points', d.t, undefined, seconds, `${bar.name} fell off`, `At ${clock(d.t)}, with ${d.stacks} stack${d.stacks === 1 ? '' : 's'} on the boss`);
    mark.append(el('b', '', '\u2715'), el('span', '', String(d.stacks)));
    box.append(mark);
  }
  // A form to stay in: red wherever they were out of it.
  if (bar.out) {
    const out = bar.out(look), all = bar.over ? bar.over(look) : look.alive;
    if (!out) return lane(bar.name, "can't tell", box, `${bar.says}. The log never shows it here: it may have been on since before the log began, so this isn't graded`, bar.spells);
    for (const [a, b] of out) box.append(piece('up unspent', a, b, seconds, `Out of ${bar.name}`, `${clock(a)} to ${clock(b)}, ${Math.round(b - a)} seconds`));
    return leavingOut(lane(bar.name, percent(known ? known.value : length(all) ? 1 - length(out) / length(all) : 0), box, bar.says, bar.spells), look, bar.name, all, all);
  }
  if (WDW.unsaid(look, bar.spells, on)) return lane(bar.name, "can't tell", box, `${bar.says ? bar.says + '. ' : ''}Warcraft Logs doesn't list it at the pull and nothing happened to it in this fight, so this isn't graded`, bar.spells);
  if (bar.counted) return lane(bar.name, `${auras.length} time${auras.length === 1 ? '' : 's'}`, box, bar.says, bar.spells);
  return telling(lane(bar.name, percent(known ? known.value : share) + (bar.presses ? `, ${presses.length}x` : ''), box, bar.says, bar.spells));
}

// The buff a press left on them, if it left one that lasted.
const beganAt = (from) => (a) => Math.abs(a.from - from) < 1.5;
function buffFrom(look, c) {
  const from = Math.max(0, c.t), names = [spellName(look.detail, c.spell), look.name(c.spell)];
  if (c.to) return look.detail.auras.find((a) => a.on === c.to && a.by === look.who && names.includes(look.name(a.spell)) && beganAt(from)(a));
  return look.auras(names, 'self', 'anyone').find((a) => beganAt(from)(a) && a.to - a.from > 3);
}

// Who one was cast on, where that could be anybody.
const onWhom = (look, c) => (c.to ? ` on ${WDW.displayName(c.to)}` : WDW.GIVEN.test(look.name(c.spell)) ? ' on themselves' : '');

// Cooldowns as a thin gray line, on potions and runes too. Jack took them out on Dec 29 2026 and
// may want them back: true draws them all again.
const COOLING = false;
const cooling = (...of) => (COOLING ? [piece('cooling', ...of)] : []);
// A thin gold line for as long as it was ready again and not pressed. Nothing before the first
// press, and words where there never was one.
function idleLines(look, bar, u) {
  const { seconds } = look.detail, first = Math.min(...u.all.map((c) => c.t));
  if (!u.all.length) return u.possible && (!bar.saved || bar.burst) ? [el('b', 'unpressed', 'Not pressed')] : [];
  if (bar.saved) return [];
  return u.idle.filter(([a, b]) => a > first && b - a > 1).map(([a, b]) => {
    const away = b - a - length(WDW.spans.cross([[a, b]], look.open));
    return piece('waiting', a, b, seconds, 'Ready, not pressed', `${clock(a)} to ${clock(b)}, ${Math.round(b - a)} seconds` + (away > 1.5 ? `. The boss was out of reach for ${Math.round(away)} of them` : ''));
  });
}

// What a mana potion had no room for, for its hover text.
const thousands = (n) => n.toLocaleString('en-US');
const spilt = (m) => (m && m.over ? `. ${thousands(m.over)} of its ${thousands(m.given)} mana went over full${m.lucky ? `, ${m.lucky < m.over ? `${thousands(m.lucky)} of that` : 'but only'} because it gave more than usual` : ''}` : '');
// Pressed: the press, a full bar only for as long as it left a buff or a debuff, and the time
// it was ready again.
// What a Blade Flurry did against the rest of the fight.
const doubled = (look, c) => { const f = look.name(c.spell) === 'Blade Flurry' && WDW.flurried(look, c.t); return f ? `. ${whole(f.rate)} damage a second while it lasted, ${f.times.toFixed(1)} times the usual ${whole(f.usual)}${f.big ? ': worth it on its own' : ''}` : ''; };
function pressedLane(look, bar, label = bar.name) {
  const { seconds } = look.detail, box = colored(track(look, bar.potion ? 'pressed potion' : 'pressed'), bar);
  const u = look.uses(bar.spells, bar.cooldown, bar.resets, bar.shared);
  box.append(...idleLines(look, bar, u));
  // Still coming back from before the pull.
  const wait = bar.cooldown - look.before(bar.spells), back = Math.min(wait, seconds, ...u.all.map((c) => c.t), ...u.ready.map(([a]) => a));
  if (wait > 0 && back > 0) box.append(...cooling(0, back, seconds, bar.name, `Pressed ${Math.round(bar.cooldown - wait)} seconds before the pull, so on cooldown until ${wait > seconds ? 'after the fight' : clock(wait)}`));
  // Something else on the same cooldown was used instead.
  for (const c of u.all) if (!u.casts.includes(c)) box.append(...cooling(Math.max(0, c.t), Math.min(seconds, c.t + bar.cooldown), seconds, spellName(look.detail, c.spell), 'Used instead, on the same cooldown'));
  u.casts.forEach((c, i) => {
    const from = Math.max(0, c.t), next = u.casts[i + 1], name = spellName(look.detail, c.spell);
    const begun = beganAt(from), left = (a) => begun(a) && a.to - a.from > 3;
    const buff = (bar.lasts && look.auras(bar.lasts, 'self', 'anyone').find(begun)) || (!bar.window && (buffFrom(look, c) || look.auras([name], 'boss', 'me').find(left)));
    const until = Math.min(seconds, buff ? buff.to : from + (bar.window || 0));
    // Something may have brought it back early.
    const back = Math.min(...u.ready.map(([a]) => a).filter((a) => a > from + 0.5), Infinity);
    const cooled = Math.min(seconds, c.t + bar.cooldown, next ? next.t : Infinity, back);
    box.append(...cooling(from, cooled, seconds, name, `On cooldown ${clock(from)} to ${clock(cooled)}`));
    const full = until > from && piece('up', from, until, seconds, name, `${clock(from)} to ${clock(until)}${onWhom(look, c)}${withPoints(c)}`);
    const brew = full && bar.potion && WDW.potionHue(name);
    if (brew) full.style.setProperty('--hue', brew);
    if (full) box.append(full);
    const filled = WDW.overfilled(look, c), mana = WDW.overMana(look, c);
    const press = piece('press', from, undefined, seconds, name, c.t < 0 ? `${Math.round(-c.t)} seconds before the pull` : `At ${clock(c.t)}${onWhom(look, c)}${withPoints(c)}${how(c)}${filled && filled.over ? `. ${filled.over} of its ${filled.given} energy went over the cap` : ''}${spilt(mana)}${doubled(look, c)}`);
    asMissed(press, c);
    if ((filled && filled.bad) || (mana && mana.bad)) press.classList.add('over');
    const item = WDW.SPELLS[c.spell];
    const face = item ? WDW.picture(item[2], item[1], 26) : (bar.cooldown >= 20 || spends(bar) || bar.cooldown / seconds * railWidth() >= 25) && WDW.spellPicture(name);
    if (face) { iconed(press); press.append(face, spends(bar) ? sent(c) : ''); }
    box.append(press);
    // Whom it was for, or the energy a tea had no room for: after it, or before it where the fight
    // ends too soon, if there is room.
    const lost = !c.to && filled && filled.over ? `${filled.over} energy wasted` : '', need = lost ? 124 : 70;
    if ((c.to || lost) && bar.cooldown >= BIG) {
      const px = railWidth() / seconds, end = Math.max(until, from + 28 / px), after = (Math.min(seconds, next ? next.t : Infinity) - end) * px, before = (from - (i ? u.casts[i - 1].t + 60 / px : 0)) * px, named = el('span', 'given', lost || WDW.displayName(c.to));
      if (after >= need) { named.style.left = `calc(${end / seconds * 100}% + 6px)`; named.style.maxWidth = `${after - 10}px`; }
      else if (before >= need) { named.style.right = `calc(${100 - from / seconds * 100}% + 6px)`; named.style.maxWidth = `${before - 10}px`; }
      if (after >= need || before >= need) box.append(named);
    }
  });
  const row = lane(label, bar.saved && !(bar.burst && !u.used && u.possible) ? String(u.used) : !u.possible && wait > 0 ? 'on cooldown' : `${u.used} of ${u.possible}`, box, bar.says, bar.spells);
  // A potion or a big button of theirs with nothing at all in it is a big problem. One they were
  // never seen to use in this log they may not have.
  const theirs = bar.potion || bar.always || bar.spells.some((s) => kits[look.who] && kits[look.who].has(s));
  return (!bar.saved || bar.burst) && !bar.core && bar.cooldown >= BIG && !u.all.length && u.possible && theirs ? problem(row) : row;
}
const problem = (row) => { row.classList.add('problem'); return row; };

// A raider beside a row, as the spec they played in the fight shown: a druid may be a cat in one
// and a bear in the next.
let played = new Map();
const named = (who) => WDW.raiderLabel(who, played.get(who));

WDW.pieces = { named, piece, track, lane, timed, colored, iconed, railWidth };

// Clearcasting on a cat: each from when it came to the press it paid for, whose picture is at its end.
function freedLane(look, bar) {
  const { seconds } = look.detail, all = WDW.freed(look), box = colored(track(look, 'kept marked'), bar), judged = all.filter((f) => f.good !== null);
  for (const f of all) {
    const name = f.c && look.name(f.c.spell), when = `${clock(f.from)} to ${clock(f.to)}`;
    const up = piece('up' + (f.c || f.good === null ? '' : ' unspent'), f.from, f.to, seconds, bar.name, `${when}. ${name ? `Spent on ${name}` : f.good === false ? 'It ran out unused' : 'What it went to is not in the log'}`);
    box.append(up);
    if (!name) continue;
    const press = piece('press', Math.max(0, f.c.t), undefined, seconds, name, `Clearcasting went to it at ${clock(f.c.t)}${how(f.c)}${f.good === false ? '. Better on Shred, Ferocious Bite or Hurricane' : f.good === null ? ', as a bear: not judged' : ''}`);
    if (f.good === false) press.classList.add('over');
    const face = WDW.spellPicture(name);
    if (face) { iconed(press); press.append(face); }
    box.append(press);
  }
  return lane(bar.name, judged.length ? `${judged.filter((f) => f.good).length} of ${judged.length} good` : `${all.length}x`, box, 'Your next ability is free. The picture is what it went to, with a red border where that was not Shred, Ferocious Bite or Hurricane', bar.spells);
}
function ticksLane(look, bar) {
  const box = colored(track(look, 'pressed'), bar), casts = WDW.pressed(look.casts(bar.spells), (c) => look.name(c.spell)).filter((c) => c.t >= 0);
  const bare = (c) => bar.wants && !c.failed && bar.wants.spells.includes(spellName(look.detail, c.spell)) && WDW.unbled(look.detail, c) && !(bar.wants.last && WDW.isLast(look, c));
  const claw = (c) => spellName(look.detail, c.spell) === 'Claw';
  for (const c of casts) {
    const press = asMissed(piece('press', c.t, undefined, look.detail.seconds, claw(c) ? 'Claw' : bar.name, `At ${clock(c.t)}` + withPoints(c) + (c.energy === null ? '' : `${spends(bar) && c.points > 0 ? ' and' : ' with'} ${c.energy} energy`) + how(c) + (claw(c) ? '. Should have been a Shred' : '') + (bare(c) ? '. No bleed on the target' : '')), c);
    if (claw(c) || bare(c)) press.classList.add('bare');
    box.append(press);
  }
  if (spends(bar) || bar.charged) [...box.querySelectorAll('.press')].forEach((press, i) => {
    const face = WDW.spellPicture([bar.name, ...bar.spells]);
    if (face) { iconed(press); press.append(face); }
    press.append(bar.charged ? el('b', 'sent', String(WDW.buffStacks(look, bar.charged, casts[i].begun - 0.05))) : sent(casts[i]));
  });
  return lane(bar.name, String(casts.length), box, bar.says, bar.spells);
}

const SVG = 'http://www.w3.org/2000/svg';
function svg(tag, attributes, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  node.append(...children);
  return node;
}
const PLOT = 100;
// A line over the fight, `points` being [[t, 0 to 1]], and the same filled to the floor.
function curve(points, seconds, className) {
  const xy = points.map(([t, y]) => `${(t / seconds * 1000).toFixed(1)},${((1 - y) * PLOT).toFixed(1)}`).join(' L');
  return svg('g', { class: className }, svg('path', { class: 'fill', d: `M0,${PLOT} L${xy} L1000,${PLOT} Z` }), svg('path', { class: 'line', d: `M${xy}` }));
}
function plot(look, className, ...curves) {
  const box = track(look, 'plot ' + className);
  box.append(svg('svg', { viewBox: `0 0 1000 ${PLOT}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ...curves));
  return box;
}

// Damage a second, evened out over five.
function pace(detail, who) {
  const rate = detail.dps[who] || [];
  return Array.from({ length: Math.ceil(detail.seconds) }, (_, t) => {
    let sum = 0, n = 0;
    for (let i = Math.max(0, t - 2); i <= t + 2; i++) { sum += rate[i] || 0; n++; }
    return sum / n;
  });
}

function bossLane(look) {
  const boss = look.bosses[0];
  if (!boss || !boss.hp.length) return [];
  const box = plot(look, 'health', curve([[0, 1], ...boss.hp, [look.detail.seconds, boss.hp.at(-1)[1]]], look.detail.seconds, 'health'));
  for (const d of look.detail.deaths) {
    const skull = piece('skull', d.t, undefined, look.detail.seconds, WDW.displayName(d.who), `Died at ${clock(d.t)}`);
    skull.append(WDW.picture('inv_misc_bone_humanskull_01', '', 14));
    box.append(skull);
  }
  const notes = WDW.focusOverlay(look, box, svg).map((n) => n.textContent);
  return [lane(look.focus.some((f) => f.shared) ? shown.pulls[fight].boss : boss.name, boss.died === undefined && !shown.pulls[fight].kill ? percent(boss.hp.at(-1)[1]) + ' left' : 'Killed', box, ['Its health, and who died when.', ...notes].join(' '))];
}

// The clock over some lanes, a line under the pointer through all of them, and the time it is at.
// The first heading shares its row with the times.
function timed(look, ...lanes) {
  const { seconds } = look.detail, axis = el('div', 'track axis');
  const step = [15, 30, 60, 120].find((s) => seconds / s <= 9) || 180;
  for (let t = 0; t < seconds - step / 3; t += step) axis.append(at(el('span', '', clock(t)), t, undefined, seconds));
  const now = el('span', 'now'), line = el('div', 'cross', now);
  const title = lanes[0] && lanes[0].matches('h5') ? lanes.shift() : el('span');
  const box = el('div', 'timed', el('div', 'row lane times', title, axis), ...lanes, line);
  line.hidden = true;
  box.addEventListener('pointermove', (e) => {
    const frame = box.getBoundingClientRect(), rail = axis.getBoundingClientRect(), x = e.clientX - rail.left;
    // The same moment in every box of bars at once.
    for (const other of document.querySelectorAll('#tempo .timed > .cross')) {
      other.hidden = x < 0 || x > rail.width;
      other.style.left = e.clientX - frame.left + 'px';
      other.firstChild.textContent = clock(x / rail.width * seconds);
    }
  });
  box.addEventListener('pointerleave', () => { for (const other of document.querySelectorAll('#tempo .timed > .cross')) other.hidden = true; });
  return box;
}

// ---------------------------------------------------------------------------
// One raider with a sheet, in one fight
// ---------------------------------------------------------------------------

// Seconds a cooldown lasts to count as a big one, unless the sheet calls it `core` to the rotation.
const BIG = 60;
const RANKS = [['Poor', 'F'], ['Fine', 'C'], ['Good', 'A'], ['Perfect', 'S']];
// Ground that burns: a block for each, as wide as it burned and as tall as it hit often.
const BURNS = 8;
function groundLane(look, bar) {
  const { seconds } = look.detail, all = (bar.ice ? WDW.frosted(look) : (look.detail.ground || {})[look.who] || []).filter((g) => bar.spells.includes(g.spell) && (g.t >= 0 || g.hits)), u = bar.cooldown ? look.uses(bar.spells, bar.cooldown) : null;
  const held = u ? [] : look.auras(bar.spells, 'self', 'me'), ends = (g) => { const a = held.find((x) => Math.abs(x.from - g.t) < 0.5); return /Trap$|^Cloud/.test(bar.name) ? (g.hits ? g.last : g.t + 1.5) : u ? g.t + BURNS : a ? a.to : WDW.CHANNELS.includes(bar.name) && g.hits ? g.last : ['Arcane Explosion', 'Cone of Cold', 'Blast Wave', 'Frost Nova', 'Holy Wrath', 'Holy Nova'].includes(bar.name) ? g.t + 1.5 : g.t + (bar.name === 'Flamestrike' ? 8 : 10); };
  const box = colored(track(look, 'blocks ground'), bar), most = Math.max(...all.map((g) => g.hits), 1), scale = railWidth() / seconds;
  // Whether it was worth what else they could have done.
  const trips = look.graded && !u ? WDW.trips(look) : [], tripOf = (g) => trips.find((h) => g.t >= h.from - 0.1 && g.t <= h.to), mine = trips.filter((h) => all.some((g) => tripOf(g) === h));
  const verdict = (g) => { const h = tripOf(g); return bar.ice ? (h && h.worth ? '. Slowing a pack is for the raid, so nothing else is asked for around the press' : '') : h ? `. ${clock(h.from)} to ${clock(h.to)}${(h.traps || []).length ? ', with what the trap burned after it,' : ''} did ${whole(h.rate)} damage a second, against ${whole(h.usual)} on the boss: ${h.worth ? 'worth it, so nothing else is asked for meanwhile' : 'less than that, so graded as usual'}` : ''; };
  if (u) box.append(...idleLines(look, bar, u));
  all.forEach((g, i) => {
    const from = Math.max(0, g.t), to = Math.min(seconds, ends(g), all[i + 1] ? all[i + 1].t : Infinity), px = (to - from) * scale, foes = g.foes.size;
    const block = piece('block', from, to, seconds, bar.ice ? (g.hits ? `${g.hits} ${g.hits === 1 ? 'enemy' : 'enemies'} slowed` : 'It slowed nobody') : g.hits ? `${g.hits} hit${g.hits === 1 ? '' : 's'}, ${whole(g.amount)} damage` : 'It hit nothing',
      `${g.t < 0 ? 'Put down before the pull' : `Pressed at ${clock(g.t)}`}${u || !WDW.CHANNELS.includes(bar.name) ? '' : `, channeled for ${(to - from).toFixed(1)} seconds`}${g.first > g.t + 2 ? `, set off at ${clock(g.first)}` : ''}${g.hits && !bar.ice ? `, hit ${foes === 1 ? 'one enemy' : foes + ' enemies'}${g.crits ? `, ${g.crits} critical` : ''}` : ''}${verdict(g)}`);
    block.style.height = `calc(18px + (100% - 18px) * ${(g.hits / most).toFixed(3)})`;
    if (!g.hits) block.classList.add('unhit');
    const face = px >= FACE + 4 && WDW.spellPicture(bar.name, FACE);
    if (face) block.append(el('b', 'tile', face));
    if (px >= 9) block.append(el('b', 'sent', String(g.hits)));
    box.append(block);
  });
  const hits = all.reduce((n, g) => n + g.hits, 0);
  if (bar.ice) return lane(bar.name, `${all.length}x, ${whole(hits)} slowed`, box, 'Each block is one Frost Trap, from the press until its ice was gone, and as tall as the enemies it slowed. The number is how many. Where it slowed two or more, nothing else is asked for around the press', [bar.name]);
  if (!u) return lane(bar.name, `${all.length}x, ${whole(hits)} hits`, box, `Each block is one ${bar.name}, as wide as it lasted and as tall as the hits it landed. The number is its hits. ${trips.length ? `Where that time did at least as much damage a second as the rest of the fight, nothing else is asked for meanwhile: ${mine.filter((h) => h.worth).length} of ${mine.length} here` : 'Shown only where it was cast, never graded'}`, [bar.name]);
  return lane(bar.name, `${u.used} of ${u.possible}, ${whole(hits)} hits`, box, 'Each block is one Consecration, as wide as it burned and as tall as the hits it landed. The number is its hits', [bar.name]);
}

// Dispels and cures: every press with its picture, who it was for and how long it stayed. They come
// a second apart, so each takes the first line with room for it, with the names where that
// leaves the row a fair height.
function curesLane(look, bar) {
  const { seconds } = look.detail, scale = railWidth() / seconds, casts = look.casts(bar.spells).filter((c) => c.t >= 0), box = track(look, 'cures'), LINE = 22;
  const all = casts.map((c) => {
    const name = look.name(c.spell), foe = c.on && look.detail.foes.get(c.on), on = foe ? foe.name : c.to || look.who, aura = look.detail.auras.find((a) => a.on === on && a.by === look.who && a.spell === c.spell && Math.abs(a.from - c.t) < 0.5);
    return { c, name, on, foe, until: aura ? aura.to : c.t };
  });
  // The first free line for each, left to right: `wide` is how far one reaches, `before` how far back.
  const lines = (wide, before = () => 0) => {
    const ends = [];
    return all.map((x) => {
      const from = x.c.t * scale, free = ends.findIndex((e) => e <= from - before(x)), line = free < 0 ? ends.length : free;
      ends[line] = from + wide(x) + 3;
      return line;
    });
  };
  const poison = all.every((x) => x.name.endsWith(' Poison'));
  const bars = (x) => Math.max(20, (x.until - x.c.t) * scale), short = (x) => (x.foe ? x.on : WDW.displayName(x.on)).split(' ')[0], called = (x) => 6 + short(x).length * 7.5;
  // At the very end the name goes in front.
  const late = (x) => x.c.t * scale + bars(x) + called(x) > seconds * scale;
  let at = lines((x) => bars(x) + (late(x) ? 0 : called(x)), (x) => (late(x) ? called(x) : 0)), named = true;
  if (Math.max(...at) > 5) { at = lines(bars); named = false; }
  box.style.height = (Math.max(...at) + 1) * LINE + 2 + 'px';
  all.forEach((x, i) => {
    const { c, name } = x, lasted = x.until - c.t, what = c.cured || [], kinds = [...new Set(what)].map((k) => (what.filter((w) => w === k).length > 1 ? `${k} ${what.filter((w) => w === k).length} times` : k));
    const says = `At ${clock(c.t)}${x.foe ? ` on ${x.on}` : onWhom(look, c)}${lasted > 0.5 ? `, on them for ${Math.round(lasted)} seconds` : ''}. ${kinds.length ? `${poison ? 'Cured' : 'Removed'} ${kinds.join(' and ')}` : poison ? 'Cured nothing' : 'Removed nothing'}`;
    const press = piece('cure', c.t, undefined, seconds, name, says), face = WDW.spellPicture(name, 18);
    press.style.left = `min(${c.t / seconds * 100}%, 100% - 20px)`;
    press.style.top = at[i] * LINE + 2 + 'px';
    press.style.setProperty('--long', `${Math.min(seconds - c.t, lasted) * scale}px`);
    press.style.setProperty('--hue', WDW.spellHue([name]) || 'var(--up)');
    if (!kinds.length) press.classList.add('idle');
    if (face) press.append(face);
    if (named) press.append(el('span', late(x) ? 'late' : '', short(x)));
    box.append(press);
  });
  const cured = all.reduce((n, x) => n + (x.c.cured || []).length, 0);
  return lane(poison ? 'Poison cures' : bar.name, `${casts.length}x, ${cured} ${poison ? 'cured' : 'removed'}`, box, `Each icon is one press, with who it was for. ${all.some((x) => x.until - x.c.t > 0.5) ? 'The bar is how long it stayed on them. ' : ''}A red border means it ${poison ? 'cured' : 'removed'} nothing. Shown only where one was cast, never graded`, bar.spells.filter((s) => all.some((x) => x.name === s)));
}

// Shots on one cooldown: a block for every press in its own color, as tall as all it did, with
// how many a Multi-Shot hit. The picture is as wide as there is room for.
function volleyLane(look, bar) {
  const { seconds } = look.detail, u = look.uses(bar.spells, bar.cooldown, bar.resets, bar.shared), box = track(look, 'blocks volley'), scale = railWidth() / seconds;
  box.append(...idleLines(look, bar, u));
  const all = u.casts.map((c) => {
    const name = look.name(c.spell), next = u.casts.find((x) => x.t > c.t && look.name(x.spell) === name);
    return { c, name, hits: look.detail.hits.filter((h) => h.who === look.who && h.spell === name && h.t >= c.t - 0.05 && h.t < Math.min(c.t + 3, next ? next.t : Infinity)) };
  });
  const did = (x) => x.hits.reduce((n, h) => n + h.amount, 0), most = Math.max(...all.map(did), 1);
  all.forEach((x, i) => {
    const from = Math.max(0, x.c.t), px = Math.max(5, Math.min(FACE + 4, (all[i + 1] ? all[i + 1].c.t - from : Infinity) * scale - 1)), size = Math.min(FACE, Math.floor(px)), many = x.name === 'Multi-Shot' && x.hits.length, crits = x.hits.filter((h) => h.crit).length;
    const block = piece('block', from, undefined, seconds, x.name, `Pressed at ${clock(x.c.t)}: ` + (x.hits.length ? `${whole(did(x))} damage${many ? ` to ${many === 1 ? 'one enemy' : many + ' enemies'}` : ''}${crits ? `, ${many > 1 ? `${crits} critical` : 'a critical'}` : ''}` : `it hit nothing${how(x.c)}`));
    block.style.setProperty('--q', WDW.spellHue([x.name]) || 'var(--up)');
    block.style.width = px + 'px';
    block.style.left = `min(${from / seconds * 100}%, 100% - ${Math.ceil(px)}px)`;
    const foot = (size >= 12 ? size + 2 : 6) + (many ? 13 : 0);
    block.style.height = `calc(${foot}px + (100% - ${foot}px) * ${(did(x) / most).toFixed(3)})`;
    if (!x.hits.length) block.classList.add('unhit');
    if (crits) block.classList.add('crit');
    const face = size >= 12 && WDW.spellPicture(x.name, size);
    if (face) block.append(el('b', 'tile', face));
    if (many && px >= 9) { const n = el('b', 'many', String(many)); n.style.bottom = (face ? size + 2 : 1) + 'px'; block.append(n); }
    box.append(block);
  });
  const each = bar.spells.map((s) => [s, all.filter((x) => x.name === s)]).filter(([, l]) => l.length);
  return lane(bar.name, `${u.used} of ${u.possible}`, box, `${each.map(([s, l]) => `${s} ${l.length}x, ${whole(Math.round(l.reduce((n, x) => n + did(x), 0) / l.length))} damage each`).join('. ')}${each.length ? '. ' : ''}They share one cooldown, so the thin gold line means neither was pressed. Each block is as tall as the damage it did, and the number is how many a Multi-Shot hit`, bar.spells);
}

// What hits everything around as part of the rotation: a block a press, as tall as the enemies it hit.
function crowdLane(look, bar) {
  const { seconds } = look.detail, u = bar.cooldown ? look.uses(bar.spells, bar.cooldown, bar.resets, bar.shared) : null, all = (u ? u.casts : WDW.pressed(look.casts(bar.spells), (c) => look.name(c.spell))).filter((c) => c.t >= 0);
  const box = colored(track(look, 'blocks volley'), bar), scale = railWidth() / seconds, foes = (c) => c.foes || 0, most = Math.max(...all.map(foes), 2);
  if (u) box.append(...idleLines(look, bar, u));
  all.forEach((c, i) => {
    const name = look.name(c.spell), px = Math.max(4, Math.min(FACE + 4, (all[i + 1] ? all[i + 1].t - c.t : Infinity) * scale - 1)), size = Math.min(FACE, Math.floor(px)), face = size >= 14 && WDW.spellPicture(name, size), many = foes(c) > 1 && px >= 9;
    const block = asMissed(piece('block', c.t, undefined, seconds, name, `Pressed at ${clock(c.t)}${how(c)}${foes(c) || c.failed ? '' : '. It hit nothing'}${foes(c) === 1 ? '. One enemy hit' : ''}`), c), foot = (face ? size + 2 : 6) + (many ? 13 : 0);
    block.style.setProperty('--q', WDW.spellHue([name]) || 'var(--up)');
    block.style.width = px + 'px';
    block.style.left = `min(${c.t / seconds * 100}%, 100% - ${Math.ceil(px)}px)`;
    block.style.height = `calc(${foot}px + (100% - ${foot}px) * ${(Math.max(0, foes(c) - 1) / (most - 1)).toFixed(3)})`;
    if (!foes(c)) block.classList.add('unhit');
    if (face) block.append(el('b', 'tile', face));
    if (many) { const n = el('b', 'many', String(foes(c))); n.style.bottom = (face ? size + 2 : 1) + 'px'; block.append(n); }
    box.append(block);
  });
  const several = all.filter((c) => foes(c) > 1).length;
  return lane(bar.name, u ? `${u.used} of ${u.possible}` : String(all.length), box, `${bar.says ? bar.says + '. ' : ''}Each block is as tall as the enemies it hit, and the number is how many. ${several} of ${all.length} hit more than one`, bar.spells);
}

// Everything they blew up: a block for each, as tall as the enemies it hit.
const CHILI = 15852;
const blastLane = (look) => [...blastRow(look, 'Explosives', look.mine.filter((c) => WDW.BLASTS.includes(c.spell) && (c.t >= 0 || (c.blast && c.blast.hits.length))),
  'Each block is one explosive, as tall as the enemies it hit. The number is how many. A red outline damaged nobody: nothing was in reach, or only what is immune. Shown, never graded'),
...blastRow(look, 'Dragonbreath Chili', (look.detail.breaths[look.who] || []).filter((b) => b.t >= 0).map((b) => ({ t: b.t, spell: CHILI, blast: b })),
  'Each block is one time its fire went off, as tall as the enemies it hit. The number is how many. Shown, never graded')];
// Blocks as tall as the enemies hit, for what hits everyone around at once.
function blastRow(look, label, all, says) {
  const { seconds } = look.detail;
  if (!all.length) return [];
  const none = { hits: [], not: [], self: 0 }, box = track(look, 'blocks ground'), most = Math.max(...all.map((c) => (c.blast || none).hits.length), 1);
  const enemies = (n) => (n === 1 ? 'one enemy' : n + ' enemies');
  for (const c of all) {
    const { hits, not, self } = c.blast || none, name = spellName(look.detail, c.spell), item = WDW.SPELLS[c.spell], amount = hits.reduce((n, h) => n + h[1], 0), crits = hits.filter((h) => h[2]).length;
    // Alike enemies share a line.
    const each = new Map();
    for (const [foe, dealt] of hits) { const e = each.get(foe) || [0, 0]; each.set(foe, [e[0] + 1, e[1] + dealt]); }
    const lines = [`${c.t < 0 ? 'Used just before the pull' : `At ${clock(c.t)}`}. ${hits.length ? `Hit ${enemies(hits.length)} for ${whole(amount)} damage${crits ? `, ${crits} critical` : ''}` : not.length ? (c.spell === CHILI ? 'It damaged nobody' : 'Wasted: it damaged nobody') : 'Wasted: nobody was in reach'}`,
      ...[...each].sort((a, b) => b[1][1] - a[1][1]).map(([foe, [n, dealt]]) => `${n > 1 ? n + 'x ' : ''}${foe}: ${whole(dealt)}`),
      ...[...new Set(not.map(([foe, how]) => (how === 'IMMUNE' ? `${foe} is immune` : `${foe}: ${(FAILED[how] || 'Absorbed').toLowerCase()}`)))],
      ...(self ? [`It also did ${whole(self)} to them`] : [])];
    const block = piece('block blast', Math.max(0, c.t), undefined, seconds);
    WDW.tip(block, { name, line: lines.join('. '), ...described([name]), draw: () => lines.map((text) => el('p', 'blast-line', text)) });
    block.style.left = `min(${block.style.left}, 100% - 29px)`;
    block.style.height = `calc(28px + (100% - 28px) * ${(hits.length / most).toFixed(3)})`;
    block.style.setProperty('--hue', WDW.spellHue([name]) || '#cc7738');
    if (!hits.length) block.classList.add('unhit');
    if (crits) block.classList.add('crit');
    block.append(el('b', 'tile', item ? WDW.picture(item[2], '', 24) : WDW.spellPicture(name, 24) || ''), el('b', 'sent', String(hits.length)));
    box.append(block);
  }
  const hits = all.reduce((n, c) => n + (c.blast || none).hits.length, 0);
  const row = lane(label, `${all.length}x, ${whole(hits)} hit${hits === 1 ? '' : 's'}`, box, says, all.map((c) => spellName(look.detail, c.spell)));
  return [all.some((c) => !c.blast && unread.has(spellName(look.detail, c.spell))) ? crossed(row, `${all.length}x`) : row];
}

// Every one of the sheet's strikes where it hit. Where the sheet has a row for the presses it
// is a mark on that row, colored by how good it was; else a bar as tall as it hit hard.
// A proc in the row of the press it is for, from when it came until it was used or ran out, in
// steps where it stacks. A `loose` one can go to other spells too, so is never called unused;
// `wait` is how long after it ends its spell shows in the log. Gives back what to say under the row's name.
function tuck(look, box, proc) {
  const { seconds } = look.detail, name = proc.tuck, presses = look.casts([name]), procs = look.auras(proc.spells, 'self', 'anyone').filter((a) => a.to > 0), hue = WDW.spellHue([proc.name]) || 'var(--up)', tall = !box.classList.contains('hits');
  if (!procs.length) return null;
  let wasted = 0;
  const parts = [];
  for (const a of procs) {
    const used = presses.some((c) => c.t > a.from - 0.1 && Math.min(c.t, c.begun) < a.to + (proc.wait || 0.5)), over = !used && !proc.loose && a.to < seconds - 2, lasted = `${clock(Math.max(0, a.from))} to ${clock(a.to)}, ${(a.to - Math.max(0, a.from)).toFixed(1)} seconds`;
    if (over) wasted++;
    const steps = proc.stacks ? a.steps.map(([from, n], i) => [from, (a.steps[i + 1] || [a.to])[0], n]).filter(([from, to]) => to > Math.max(0, from)) : [[a.from, a.to, 0]];
    for (const [from, to, n] of steps) {
      const bar = piece('behind' + (over ? ' wasted' : '') + (n ? ' step' : '') + (tall ? ' tall' : ''), Math.max(0, from), to, seconds, proc.name, `${n ? `${n} of ${proc.stacks}. ` : ''}${lasted}. ${used ? `Used on ${name}` : over ? `No ${name} used it` : proc.loose ? `No ${name} in it` : 'The fight ended first'}`);
      bar.style.setProperty('--hue', hue);
      if (n) { bar.style.height = n / proc.stacks * (tall ? 100 : 34) + '%'; if ((to - Math.max(0, from)) / seconds * railWidth() >= 11) bar.append(el('b', '', String(n))); }
      parts.push(bar);
    }
  }
  box.prepend(...parts);
  const dot = el('i', 'behind'), said = el('span', '', dot, `${proc.name}: ${procs.length}${wasted ? `, ${wasted} unused` : ''}`), about = WDW.about(proc.name);
  dot.style.setProperty('--hue', hue);
  WDW.tip(said, { name: proc.name, line: `Each stretch is one, from the proc to the ${name} that used it or until it ran out${proc.stacks ? `, as tall as its stacks, up to ${proc.stacks}` : ''}. ${proc.loose ? 'Other spells can use it too' : wasted ? 'A red one went unused' : 'None went unused'}`, ...(about ? { about } : {}) });
  return said;
}
function hitsLane(look, sheet, under, behind = []) {
  const all = sheet.strikes ? sheet.strikes.all(look) : [], { seconds } = look.detail;
  if (!all.length) return [];
  const box = under ? under.querySelector('.track') : track(look, 'hits'), most = Math.max(...all.map((m) => m.burst), 1), name = sheet.strikes.spell, ranked = all.some((m) => m.rank !== null);
  const pressed = [...box.querySelectorAll('.press')];
  if (under) box.classList.add('marked');
  for (const m of all) {
    const [word, letter] = m.rank === null ? ['', 'B'] : RANKS[m.rank];
    const bar = piece('hit q-' + letter, m.t, undefined, seconds, `${word} ${name}`.trim(), `Pressed at ${clock(m.t)}${m.has.length ? `: ${m.has.join(', ')}` : ''}. ` + (m.burst ? `Hit for ${whole(m.burst)}${m.crit ? ', a critical' : ''}.` : 'No hit was logged.'));
    if (m.burst) bar.dataset.did = Math.round(m.burst);
    if (under) {
      if (m.rank === null) bar.classList.add('plain');
      const press = pressed.find((p) => Math.abs(parseFloat(p.dataset.at) - m.t) < 0.001);
      if (press) press.remove();
      if (m.crit) bar.classList.add('crit');
    } else {
      bar.style.height = Math.max(12, m.burst / most * 100) + '%';
      if (m.crit) bar.classList.add('crit');
    }
    box.append(bar);
  }
  const key = hitsKey(all, !!under);
  for (const proc of behind) { const said = tuck(look, box, proc); if (said) key.prepend(said); }
  return [under ? withKey(under, key) : lane(sheet.strikes.name, ranked ? `${all.filter((m) => m.rank === 3).length} of ${all.length} perfect` : String(all.length), box, '', [name], key)];
}
function hitsKey(all, counted) {
  // Death Marks go by the percent of the most they could do, not by words.
  const tiers = all.some((m) => m.tier) && WDW.TIERS.map(([from, color], i) => [from ? `at ${from}%+` : `under ${WDW.TIERS[i - 1][0]}%`, color, all.filter((m) => m.tier === color).length]).filter(([, , n]) => n);
  const best = all.reduce((a, b) => (b.burst > a.burst ? b : a)), count = (rank) => all.filter((m) => m.rank === rank && !m.never).length, unseen = all.filter((m) => m.never === 'unseen').length, nevers = all.filter((m) => m.never).length - unseen;
  return el('p', 'note key', ...(tiers ? tiers.map(([word, color, n]) => el('span', '', el('i', 'q-' + color), `${n} ${word}`)) : RANKS.map(([word, letter], i) => [word, letter, count(i)]).filter(([, , n]) => n).reverse().map(([word, letter, n]) => el('span', '', el('i', 'q-' + letter), counted ? `${n} ${word.toLowerCase()}` : word))),
    ...(counted && !tiers && count(null) ? [el('span', '', el('i', 'q-B'), `${count(null)} not judged`)] : []),
    ...(nevers ? [el('span', '', el('i', 'never'), `${nevers} never went off`)] : []),
    ...(unseen ? [el('span', '', el('i', 'unseen'), `${unseen} missing from the log`)] : []),
    best.burst ? ` Biggest: ${whole(best.burst)} at ${clock(best.t)}.` : '');
}

// A finisher's own row: a block for each, as wide as it lasted, colored by how good it was,
// and as far over its picture as it hit hard. Only the picture tells what the ability does.
const FACE = 24;
// Or just its presses, at the height of any other row, with how good each was in the words.
function lowLane(look, sheet, bar) {
  const all = sheet.strikes.all(look), row = ticksLane(look, bar), pressed = [...row.querySelectorAll('.press')];
  for (const m of all) {
    const press = pressed.find((p) => Math.abs(parseFloat(p.dataset.at) - m.t) < 0.001);
    if (press) WDW.tip(press, { name: `${m.rank === null ? '' : RANKS[m.rank][0]} ${sheet.strikes.spell}`.trim(), line: `Pressed at ${clock(m.t)}: ${m.has.join(', ')}. ${m.burst ? `${m.crit ? 'Critical' : 'Hit'} for ${whole(m.burst)}` : 'No hit was logged'}` });
  }
  if (all.length) row.querySelector('.cost').textContent = bar.charged ? `${all.filter((m) => m.rank === 3).length} of ${all.length} perfect` : `${all.filter((m) => m.rank !== 0).length} of ${all.length} good`;
  return row;
}
function blocksLane(look, sheet, bar) {
  const all = sheet.strikes.all(look), { seconds } = look.detail, name = sheet.strikes.spell, caps = sheet.strikes.caps ? sheet.strikes.caps(look) : [], most = Math.max(...all.map((m) => m.burst), ...caps.map(([, , cap]) => cap), 1);
  const box = track(look, 'blocks'), scale = railWidth() / seconds, u = bar && bar.cooldown ? look.uses(bar.spells, bar.cooldown, bar.resets, bar.shared) : null;
  if (u) {
    box.append(...idleLines(look, bar, u));
    u.casts.forEach((c, i) => {
      const to = Math.min(seconds, c.t + bar.cooldown, ...(u.casts[i + 1] ? [u.casts[i + 1].t] : []));
      box.append(...cooling(Math.max(0, c.t), to, seconds, 'On cooldown', `${clock(c.t)} to ${clock(to)}`));
    });
  }
  // The most one could deal as attack power and crit came and went: a block that reaches it is capped.
  for (const [a, b, cap] of caps) {
    const line = piece('cap-line', a, b, seconds);
    line.style.bottom = `calc(${(cap / most * 100).toFixed(1)}% - 1px)`;
    box.append(line);
  }
  all.forEach((m, i) => {
    const [word, letter] = m.rank === null ? ['', 'B'] : m.tier ? ['', m.tier] : RANKS[m.rank], gap = all[i + 1] ? (all[i + 1].t - m.t) * scale : Infinity, lasted = m.landed ? m.landed - m.t : 0, wide = Math.max(FACE + 4, lasted * scale);
    const block = sheet.strikes.tip ? piece('block q-' + letter, m.t, undefined, seconds) : piece('block q-' + letter, m.t, undefined, seconds, m.burst ? `${word ? word + ': ' : ''}${whole(m.burst)} damage${m.crit ? ', a critical' : ''}` : 'No hit was logged',
      `${m.has.length ? m.has.join(', ') + '. ' : ''}Pressed at ${clock(m.t)}${m.landed ? `, hit at ${clock(m.landed)}` : ''}`);
    if (sheet.strikes.tip) WDW.tip(block, sheet.strikes.tip(look, m));
    const px = Math.max(5, Math.min(wide, gap - 1));
    block.style.width = lasted && px === lasted * scale ? `${lasted / seconds * 100}%` : px + 'px';
    block.style.left = `min(${m.t / seconds * 100}%, 100% - ${Math.ceil(px)}px)`;
    block.style.height = m.burst ? `${(m.burst / most * 100).toFixed(1)}%` : `${FACE + 5}px`;
    if (!m.burst) block.classList.add('unhit');
    // One that never went off: red, as tall as the row and as wide as it was up. One whose end
    // the log lost: only an outline.
    if (m.never) {
      block.classList.add(m.never === 'unseen' ? 'unseen' : 'never');
      block.style.height = '100%';
      block.style.width = Math.max(5, Math.min(gap - 1, Math.max(FACE + 4, Math.min(6, m.left, seconds - m.t) * scale))) + 'px';
    }
    if (m.crit) block.classList.add('crit');
    // As tall as its share of the cap from the floor up, so a short one gets a smaller picture.
    const face = px >= FACE - 2 && WDW.spellPicture(name, FACE), size = m.burst && !m.never ? Math.max(14, Math.min(FACE, Math.floor(m.burst / most * 60) - 3)) : FACE;
    if (face) {
      if (size < FACE) face.style.width = face.style.height = size + 'px';
      const holder = el('b', 'tile', face);
      WDW.tip(holder, { name, line: '', ...described([name]) });
      // Back from the picture onto the block: the block's own text again.
      holder.addEventListener('pointerleave', (e) => { if (e.relatedTarget === block) block.dispatchEvent(new PointerEvent('pointerenter', { pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY })); });
      block.append(holder);
    }
    if (m.points > 0 && px >= 9) {
      const sent = el('b', 'sent', String(m.points));
      if (face && size < FACE) sent.style.left = size - 7 + 'px';
      block.append(sent);
    }
    box.append(block);
  });
  for (const c of look.casts([name])) if (c.t >= 0 && WDW.wasted(look, c)) {
    const press = asMissed(piece('press', c.t, undefined, seconds, name, `At ${clock(c.t)}${withPoints(c)}${how(c)}`), c), face = WDW.spellPicture(name);
    if (face) { iconed(press); press.append(face, sent(c)); }
    box.append(press);
  }
  const value = u ? `${u.used} of ${u.possible}` : String(all.length);
  return [lane(name, value, box, `Each block is as wide as it lasted and as tall as it hit hard${caps.length ? '. The dotted line is the cap, which moves with attack power and crit' : ''}`, [name], hitsKey(all, true))];
}

// Energy as a line and combo points as steps under it. The log has both at every press, and
// in between energy is drawn as it comes back, dashed over a long wait, when it is only worked out.
const LONG = 12;
function energyLane(look) {
  // The log leaves a Shifting Power's energy out, so that is worked out from the press before it.
  const { seconds } = look.detail, casts = [];
  for (const c of look.mine) {
    if (c.t < 0 || c.t > seconds) continue;
    const last = casts.at(-1), shift = c.energy === null && last && look.name(c.spell) === 'Shifting Power' && WDW.overfilled(look, c);
    if (c.energy !== null) casts.push(c);
    else if (shift) casts.push({ ...c, cap: last.cap, cost: 0, energy: shift.over ? last.cap : Math.min(last.cap, Math.round(Math.max(0, last.energy - last.cost) + (c.t - last.t) * 10 + shift.given)) });
  }
  if (casts.length < 5) return [];
  const box = track(look, 'plot energy'), cap = Math.max(...casts.map((c) => c.cap)), x = (t) => (t / seconds * 1000).toFixed(1), y = (e) => ((1 - Math.max(0, Math.min(1, e / cap))) * (PLOT - 4) + 2).toFixed(1);
  let line = '', guess = '', steps = '', idle = '';
  const marks = [], teaFace = (c) => { const item = WDW.SPELLS[c.spell]; return item ? WDW.picture(item[2], item[1], 18) : WDW.spellPicture(spellName(look.detail, c.spell), 18); };
  const died = (a, b) => look.dead.some(([from]) => from > a && from <= b), phases = WDW.phasesOf(look.detail);
  for (const p of phases) box.append(piece('phase-tint', p.from, p.to, seconds, p.name, `${clock(p.from)} to ${clock(p.to)}`));
  casts.forEach((c, i) => {
    // What gives energy is logged with what it left them, so the line stands up from what they had.
    const tea = WDW.overfilled(look, c), had = tea ? Math.max(0, c.energy - tea.given + tea.over) : c.energy;
    const next = casts[i + 1], after = Math.max(0, c.energy - c.cost), left = !c.failed && WDW.FINISHER.test(spellName(look.detail, c.spell)) ? c.kept || 0 : c.points;
    const on = next ? !died(c.t, next.t) : false, until = on ? next.t : Math.min(seconds, c.t + 1, ...look.dead.map(([from]) => from).filter((t) => t > c.t)), waited = on && next.t - c.t > LONG;
    line += `${line ? 'L' : 'M'}${x(c.t)},${y(had)} L${x(c.t)},${y(after)} `;
    if (tea) {
      const name = look.name(c.spell) === 'Restore Energy' ? 'Thistle Tea' : look.name(c.spell);
      marks.push({ t: c.t, face: teaFace(c), first: tea.bad || name === 'Thistle Tea', bad: tea.bad, mark: piece('lifted', c.t, undefined, seconds, name, `At ${clock(c.t)}, with ${had} of ${c.cap} energy. It gave ${tea.given - tea.over}${tea.over ? `, and ${tea.over} more had no room, so ${tea.over} energy was wasted` : ''}`) });
    }
    if (on) {
      // Up at ten a second, then flat if it was full before the next press.
      const full = Math.min(next.t, c.t + (next.cap - after) / 10), drunk = WDW.overfilled(look, next), then = drunk ? Math.max(0, next.energy - drunk.given + drunk.over) : next.energy, way = (then >= next.cap || waited ? `L${x(full)},${y(Math.min(next.cap, after + (full - c.t) * 10))} ` : '') + `L${x(next.t)},${y(then)} `;
      if (waited) { guess += `M${x(c.t)},${y(after)} ${way}`; line += `M${x(next.t)},${y(then)} `; } else line += way;
    } else if (next) line += `M${x(next.t)},${y(next.energy)} `;
    if (left) { const step = `M${x(c.t)},${PLOT} V${PLOT - left * PLOT / 5} H${x(until)} V${PLOT} Z `; if (waited) idle += step; else steps += step; }
    if (!tea) box.append(piece('read', c.t, until, seconds, spellName(look.detail, c.spell), `${clock(c.t)}: pressed at ${c.energy} of ${c.cap} energy${c.cost ? `, cost ${c.cost}` : ''}. ${left ? `${left} combo point${left === 1 ? '' : 's'} after it` : c.points ? `Spent ${c.points} combo point${c.points === 1 ? '' : 's'}` : 'No combo points'}.`));
  });
  box.prepend(svg('svg', { viewBox: `0 0 1000 ${PLOT}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { class: 'points', d: steps }), svg('path', { class: 'points idle', d: idle }), svg('path', { class: 'line', d: line }), svg('path', { class: 'line guess', d: guess })));
  // Icons where they fit, what was wasted first, and a tick for the rest.
  const room = 19 * seconds / railWidth(), placed = [];
  for (const m of marks.sort((a, b) => b.first - a.first || a.t - b.t)) {
    if (m.bad) m.mark.classList.add('over');
    if (m.face && (m.first || !placed.some((t) => Math.abs(t - m.t) < room))) {
      placed.push(m.t);
      m.mark.style.left = `min(${m.mark.style.left}, 100% - 20px)`;
      m.mark.append(m.face);
    } else m.mark.classList.add('tick');
    box.append(m.mark);
  }
  const wasted = casts.reduce((n, c) => { const got = WDW.overfilled(look, c); return n + (got && got.bad ? got.over : 0); }, 0);
  const lost = (look.detail.dropped || []).filter((d) => d.who === look.who && d.t >= 0 && d.t <= seconds);
  for (const d of lost) {
    const mark = piece('lost-points', d.t, undefined, seconds, `${d.points} combo point${d.points === 1 ? '' : 's'} lost`, `At ${clock(d.t)}, by building on a new target while the last one was alive`);
    mark.append(el('b', '', '\u2715'), el('span', '', String(d.points)));
    box.append(mark);
  }
  const full = length(look.spans) ? length(WDW.spans.cross(look.capped, look.spans)) / length(look.spans) : 0;
  return [lane('Energy, combo points', `full ${percent(full)}`, box, 'The log has both at every press. Between presses the line shows energy coming back at its usual pace, dashed over a long wait. The number is how long energy sat full, which wastes it', [],
    el('p', 'note key', el('span', '', el('i', 'is-energy'), 'Energy'), el('span', '', el('i', 'is-points'), 'Combo points, up to five'),
      ...(wasted ? [el('span', '', el('i', 'is-over'), `Energy wasted, with no room for it: ${wasted}`)] : []),
      ...(lost.length ? [el('span', '', el('b', 'is-lost', '\u2715'), `Points lost switching target: ${lost.reduce((sum, d) => sum + d.points, 0)}`)] : [])))];
}

// Rage as steps: it only comes with blows and goes with presses, so it stays level in between.
// When they were in weapon range and swinging, as far as their own blows tell. Out of the time a
// boss could be hit; something else in reach counts too.
function meleeLane(look) {
  const { seconds } = look.detail, { boss, other } = look.swinging, { cross, without, union } = WDW.spans, could = without(look.open, look.lost);
  if (!length(could) || !length(union([...boss, ...other]))) return [];
  const box = track(look, 'kept'), up = cross(union([...boss, ...other]), could), gaps = without(could, up).filter(([a, b]) => b - a >= 1).sort((a, b) => b[1] - b[0] - a[1] + a[0]);
  box.style.setProperty('--hue', '#b9a27c');
  for (const [a, b] of other) if (b - a > 0.3) box.append(piece('up elsewhere', a, b, seconds, 'On something else', `${clock(a)} to ${clock(b)}`));
  for (const [a, b] of boss) box.append(piece('up', a, b, seconds, 'In melee', `${clock(a)} to ${clock(b)}`));
  for (const [a, b] of gaps) box.append(piece('gap', a, b, seconds, 'Not swinging', `${Math.round(b - a)} second${Math.round(b - a) === 1 ? '' : 's'}, ${clock(a)} to ${clock(b)}, with a boss in reach`));
  return [leavingOut(lane('Melee uptime', percent(length(up) / length(could)), box, `In weapon range and swinging, going by their own swings and strikes, missed ones too. Counted while they were alive and a boss could be hit. Paler is on something else. Shown, not graded${gaps.length ? `. The longest gap was ${Math.round(gaps[0][1] - gaps[0][0])} seconds, at ${clock(gaps[0][0])}` : ''}`), look, 'Melee uptime', could, could)];
}
function rageLane(look) {
  const { seconds } = look.detail, all = (look.detail.rage || {})[look.who] || [];
  if (all.filter(([, n]) => n !== null).length < 10) return [];
  const box = track(look, 'plot rage'), x = (t) => (Math.min(t, seconds) / seconds * 1000).toFixed(1), y = (n) => ((1 - Math.min(100, n) / 100) * (PLOT - 4) + 2).toFixed(1);
  for (const p of WDW.phasesOf(look.detail)) box.append(piece('phase-tint', p.from, p.to, seconds, p.name, `${clock(p.from)} to ${clock(p.to)}`));
  let line = '', fill = '', open = false;
  const full = [];
  all.forEach(([t, n, cost], i) => {
    const next = all[i + 1], dies = Math.min(...look.dead.map(([from]) => from).filter((from) => from > t), seconds), until = Math.min(next ? next[0] : seconds, dies);
    if (n === null || until <= t) { open = false; return; }
    const left = Math.max(0, n - cost);
    line += `${open ? 'L' : 'M'}${x(t)},${y(n)} ${cost ? `L${x(t)},${y(left)} ` : ''}L${x(until)},${y(left)} `;
    fill += `M${x(t)},${PLOT} V${y(left)} H${x(until)} V${PLOT} Z `;
    open = !!next && until === next[0];
    if (left >= 100) full.push([t, until]);
  });
  const wasted = WDW.spans.without(WDW.spans.cross(WDW.spans.union(full), look.spans), look.up(['Power Overwhelming'], 'self', 'anyone'));
  for (const [a, b] of wasted) if (b - a > 0.5) box.append(piece('brim', a, b, seconds, 'Full rage', `${clock(a)} to ${clock(b)}: what came in was wasted`));
  for (const c of look.mine) {
    const at = c.t >= 0 && all.find(([t, , cost]) => cost && Math.abs(t - c.t) < 0.01);
    if (at) box.append(piece('read', c.t, Math.min(seconds, c.t + 1), seconds, spellName(look.detail, c.spell), `${clock(c.t)}: pressed at ${at[1]} rage, cost ${at[2]}`));
  }
  box.prepend(svg('svg', { viewBox: `0 0 1000 ${PLOT}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { class: 'fill', d: fill }), svg('path', { class: 'line', d: line })));
  const share = length(look.spans) ? length(wasted) / length(look.spans) : 0;
  return [lane('Rage', `full ${percent(share)}`, box, 'As the log has it at every swing, press and blow taken. The number is how long it sat at 100, where more is wasted')];
}

// Mana as a line from one time the log has it to the next, since it comes back all the time.
// With their health over it where one pays for the other, as a warlock's does: both as a share of full.
function manaLane(look, cat, health) {
  const { seconds } = look.detail, mana = (look.detail.mana || {})[look.who];
  if (!mana || mana.at.length < (cat ? 2 : 5)) return [];
  const box = track(look, 'plot mana'), all = mana.at, x = (t) => (Math.min(t, seconds) / seconds * 1000).toFixed(1), y = (n) => ((1 - Math.min(1, n / mana.cap)) * (PLOT - 4) + 2).toFixed(1), share = (n) => percent(Math.min(1, n / mana.cap));
  for (const p of WDW.phasesOf(look.detail)) box.append(piece('phase-tint', p.from, p.to, seconds, p.name, `${clock(p.from)} to ${clock(p.to)}`));
  // One line for each time alive, with what it was at any second.
  const alive = WDW.spans.without([[0, seconds]], look.dead), runs = alive.map(([a, b]) => all.filter(([t]) => t >= a && t <= b).flatMap(([t, n, cost]) => (cost ? [[t, n], [t, Math.max(0, n - cost)]] : [[t, n]]))).filter((r) => r.length);
  if (!runs.length) return [];
  // Over half a minute with nothing to tell, a cat's is only a guess.
  let line = '', fill = '', guess = '';
  for (const run of runs) {
    // The first and last known hold to the ends of that life.
    const [a, b] = alive.find(([from, to]) => run[0][0] >= from && run[0][0] <= to), points = [[a, run[0][1]], ...run, [b, run.at(-1)[1]]], path = points.map(([t, n]) => `${x(t)},${y(n)}`).join(' L');
    if (cat) points.forEach(([t, n], i) => { const last = points[i - 1], to = `${x(t)},${y(n)}`; if (last && t - last[0] > 30) guess += `M${x(last[0])},${y(last[1])} L${to} `; if (!last || t - last[0] > 30) line += `M${to} `; else line += `L${to} `; });
    else line += `M${path} `;
    fill += `M${x(a)},${PLOT} L${path} L${x(b)},${PLOT} Z `;
  }
  const was = (t) => {
    const run = runs.find((r) => t >= r[0][0] && t <= r.at(-1)[0]), i = run ? run.findLastIndex(([at]) => at <= t) : -1, one = run && run[i], next = run && run[i + 1];
    return !one ? null : next && next[0] > one[0] ? one[1] + (next[1] - one[1]) * (t - one[0]) / (next[0] - one[0]) : one[1];
  };
  const full = (health && (look.detail.health || {})[look.who]) || [], fullness = (t) => { const i = full.findLastIndex(([at]) => at <= t); return i < 0 ? 1 : full[i][1]; };
  const lived = full.length ? alive.map(([a, b]) => `M${[[a, fullness(a)], ...full.filter(([t]) => t > a && t < b), [b, fullness(b)]].map(([t, n]) => `${x(t)},${y(n * mana.cap)}`).join(' L')}`).join(' ') : '';
  const wide = seconds / Math.max(20, Math.min(90, railWidth() / 10));
  for (let t = 0; t < seconds - wide / 2; t += wide) {
    const n = was(t + wide / 2);
    if (n !== null) box.append(piece('read', t, Math.min(seconds, t + wide), seconds, `${whole(Math.round(n))} mana, ${share(n)}`, `At ${clock(t + wide / 2)}${lived ? `, with ${percent(fullness(t + wide / 2))} health` : ''}`));
  }
  // What filled it back up.
  const gave = (names) => look.auras(names, 'self', 'anyone').filter((a) => a.to > 0).map((a) => ({ t: Math.max(0, a.from), to: Math.min(seconds, a.to), spell: a.spell, line: `${clock(Math.max(0, a.from))} to ${clock(a.to)}` + (a.by && a.by !== look.who ? `, from ${WDW.displayName(a.by)}` : '') }));
  const lifts = [...gave(['Innervate']), ...look.casts(['Evocation']).filter((c) => c.t >= 0).map((c) => ({ t: c.t, spell: c.spell, line: `At ${clock(c.t)}` })),
    ...mana.got.filter(([t]) => t >= 0).map(([t, spell, amount]) => ({ t, spell, line: `At ${clock(t)}: ${whole(amount)} mana` }))].sort((a, b) => a.t - b.t);
  for (const l of lifts) {
    const name = spellName(look.detail, l.spell), item = WDW.SPELLS[l.spell], face = item ? WDW.picture(item[2], item[1], 18) : WDW.spellPicture(name, 18);
    if (l.to) box.append(piece('lift', l.t, l.to, seconds, name, l.line));
    if (!face) continue;
    const mark = piece('lifted', l.t, undefined, seconds, name, l.line);
    mark.style.left = `min(${mark.style.left}, 100% - 20px)`;
    mark.append(face);
    box.append(mark);
  }
  // A warlock's Life Taps: a line each, and a picture for every few too close to tell apart.
  const taps = health ? look.casts(['Life Tap']).filter((c) => c.t >= 0) : [], gaveBack = (look.detail.taps || {})[look.who] || [], groups = [];
  for (const { t } of taps) {
    const group = groups.at(-1);
    box.append(piece('tap', t, undefined, seconds));
    if (group && (t - group[0]) / seconds * railWidth() < 22) group.push(t); else groups.push([t]);
  }
  for (const group of groups) {
    const got = gaveBack.filter(([t]) => t >= group[0] - 0.5 && t <= group.at(-1) + 0.5), given = got.reduce((n, g) => n + g[1], 0), over = got.reduce((n, g) => n + g[2], 0), first = clock(group[0]), last = clock(group.at(-1));
    const mark = piece('lifted tapped', group[0], undefined, seconds, 'Life Tap', `${group.length > 1 ? `${group.length} from ${first} to ${last}` : `At ${first}`}${given ? `: ${whole(given)} mana` : ''}${over ? `, and ${whole(over)} more there was no room for` : ''}${lived ? `. ${percent(fullness(group.at(-1) + 0.1))} health after` : ''}`);
    mark.style.left = `min(${mark.style.left}, 100% - 20px)`;
    mark.append(WDW.spellPicture('Life Tap', 18) || '', ...(group.length > 1 ? [el('b', 'taps', String(group.length))] : []));
    box.append(mark);
  }
  box.prepend(svg('svg', { viewBox: `0 0 1000 ${PLOT}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { class: 'fill', d: fill }), svg('path', { class: 'line', d: line }), ...(lived ? [svg('path', { class: 'line life', d: lived })] : []), ...(guess ? [svg('path', { class: 'line guess', d: guess })] : [])));
  const low = Math.min(...runs.flat().map(([, n]) => n));
  const key = (lived || taps.length > 0) && el('p', 'note key', ...['Mana', ...(lived ? ['Health'] : [])].map((name) => el('span', '', el('i', name.toLowerCase()), name)), ...(taps.length ? [el('span', '', el('i', 'tap'), `${taps.length} Life Tap${taps.length === 1 ? '' : 's'}`)] : []));
  return [lane(lived ? 'Mana and health' : 'Mana', `lowest ${share(low)}`, box, `Out of ${whole(mana.cap)}, as the log has it at every ${cat ? 'shift and every spell that costs mana, with an even line in between, dashed over a long wait' : 'spell'}. The pictures are what gave a lot back at once. Shown, not graded`, undefined, key || undefined)];
}

// The first presses as pictures with their times, and the guide's under them. Where the
// sheet says what ends an opener: how long it took, beside this raider's other pulls. Told, never graded.
function openerStrip(look, sheet, others) {
  const near = look.mine.filter((c) => c.t > -25 && c.t < 25), { hit } = WDW.followed(look, sheet.opener);
  const right = new Set(hit.map(([, j]) => near[j])), seen = new Set(hit.map(([i]) => i)), run = sheet.opened && sheet.opened(look);
  const pressed = run ? look.mine.filter((c) => (c.t < run.from ? right.has(c) : c.t <= run.to)) : near.slice(0, Math.max(9, ...hit.map(([, j]) => j)) + 1);
  const step = (name, className, under, line, size = 34) => {
    const picture = front([name], size), li = el('li', className, picture.matches('img') ? picture : el('b', '', name), ...(under ? [el('span', '', under)] : []));
    WDW.tip(li, { name, line, ...described([name]) });
    return li;
  };
  const out = [], zero = run ? run.from : 0;
  const presses = pressed.map((c) => step(spellName(look.detail, c.spell), right.has(c) ? 'match' : '', c.t < 0 ? 'before' : (c.t - zero).toFixed(1), `${c.t < 0 ? 'Before the pull' : `${c.t.toFixed(1)} seconds after the pull`}${right.has(c) ? ", in the guide's order" : ''}`));
  if (run) {
    const took = run.to - run.from, rest = others.map((o) => sheet.opened(o)).filter(Boolean).map((r) => r.to - r.from).sort((a, b) => a - b);
    presses.push(step(run.spell, 'landed', took.toFixed(1), `Hit for ${whole(run.amount)}, ${took.toFixed(1)} seconds after the first press`));
    out.push(el('p', 'note', `From the first press to ${run.until}.` + (rest.length < 2 ? '' : took <= rest[0] ? ` The fastest of ${rest.length + 1} pulls.` : ` Fastest ${rest[0].toFixed(1)} s, usually ${rest[rest.length >> 1].toFixed(1)} s.`)));
  }
  return el('div', 'opener', el('h5', '', 'Opener ', ...(run ? [el('b', '', `${(run.to - run.from).toFixed(1)} s`)] : [])), ...out, el('ol', '', ...presses),
    el('div', 'guide', el('span', 'note', 'Guide'), el('ol', '', ...sheet.opener.map((s, i) => step(s.name, seen.has(i) ? '' : 'missed', '', seen.has(i) ? 'Done in order' : 'Late, missing or out of order', 22)))));
}

function marksList(grade) {
  return el('div', 'marks', ...grade.marks.map((m) => {
    const bar = el('div', 'meter', el('i'));
    bar.firstChild.style.width = m.points * 100 + '%';
    const row = el('div', 'mark', el('span', '', m.name), el('b', '', m.show(m.value)), bar, el('span', 'worth', `${Math.round(m.of - m.lost)}/${Math.round(m.of)}`));
    row.title = `Full marks at ${m.show(m.full)}`;
    return row;
  }));
}
// The addon shows these too (ingame.js).
const fixes = WDW.fixes = (grade, count) => [...grade.marks].sort((a, b) => b.lost - a.lost).filter((m) => m.lost >= 1.5).slice(0, count);

// What a healer healed and shielded with, the most first: what was needed, and paler what went on
// somebody already full. Never graded, since two healers often land on the same raider. A shield
// that ran out unused leaves nothing in the log.
// What this raid was read too early to have (READINGS in fights.js) is crossed out, not left to
// look like nothing happened. `unread` holds the abilities whose rows lack something.
let unread = new Set();
const NEEDS = 'This raid was read by an older version of this site, which kept less. Read its log again to fill this in';
const reimport = () => { const tag = el('b', 'reimport', 'Needs reimport'); WDW.tip(tag, { name: 'Needs reimport', about: NEEDS + '.' }); return tag; };
function crossed(row, value) {
  row.classList.add('unread');
  const box = row.querySelector('.track');
  if (box) box.append(reimport());
  if (value !== undefined) row.querySelector('.cost').textContent = value;
  return row;
}
const isUnread = (look, bar) => (bar.ground || bar.crowd) && unread.size > 0 && look.casts(bar.spells).some((c) => unread.has(look.name(c.spell)));

function healingBox(look) {
  const t = look.detail.tally[look.who], { seconds } = look.detail;
  if (!t) return [];
  const spells = new Set([...Object.keys(t.healing), ...Object.keys(t.over || {})]), row = (name, did, over, shield) => ({ name, did, over, shield });
  const all = [...[...spells].map((name) => row(name, (t.healing[name] || [0, 0])[1], (t.over || {})[name] || 0, false)), ...Object.entries(t.shields || {}).map(([name, d]) => row(name, d[1], 0, true))]
    .filter((r) => r.did + r.over > 0).sort((a, b) => b.did - a.did || b.over - a.over);
  const sum = (list, of) => list.reduce((n, r) => n + of(r), 0), total = sum(all, (r) => r.did);
  if (!total) return [];
  // The crumbs share a row.
  const small = all.filter((r, i) => i >= 4 && r.did + r.over < total * 0.015), main = small.length > 1 ? all.filter((r) => !small.includes(r)) : all;
  const rows = small.length > 1 ? [...main, { name: `${small.length} smaller ones`, did: sum(small, (r) => r.did), over: sum(small, (r) => r.over), rest: small }] : main;
  const healed = sum(all, (r) => (r.shield ? 0 : r.did)), held = total - healed, over = sum(all, (r) => r.over);
  const each = (n) => whole(Math.round(n / seconds));
  // Bars to the scale of the longest of theirs; `face` makes the name, `tip` what pointing at it says.
  const table = (rows, first, face, hue, tip) => {
    const most = Math.max(...rows.map((r) => r.did + r.over)), wide = (n) => n / most * 100 + '%';
    return [el('div', 'heal heal-head', el('span', '', first), el('span', '', ''), el('span', '', 'A second'), el('span', '', 'Share'), el('span', '', 'Overheal')), ...rows.map((r) => {
      const bar = el('div', 'heal-bar', el('i'), el('i', 'over')), color = hue(r);
      bar.firstChild.style.width = wide(r.did);
      bar.lastChild.style.width = wide(r.over);
      if (color) bar.style.setProperty('--hue', color);
      const made = el('div', 'heal', face(r), bar, el('b', '', each(r.did)), el('span', '', percent(r.did / total)), el('span', 'heal-over', r.shield ? 'absorbed' : r.did + r.over ? percent(r.over / (r.did + r.over)) : ''));
      WDW.tip(made, tip(r));
      return made;
    })];
  };
  const bySpell = table(rows, '', (r) => el('span', 'heal-name', r.rest ? '' : WDW.spellPicture(r.name, 22), el('span', '', r.name)), (r) => (r.rest ? '' : WDW.spellHue([r.name]) || 'var(--up)'),
    (r) => ({ name: r.name, line: r.rest ? r.rest.map((x) => `${x.name} ${whole(Math.round(x.did))}`).join(', ') : `${whole(Math.round(r.did))} ${r.shield ? 'damage absorbed' : 'healed'}${r.over ? `, and ${whole(Math.round(r.over))} more on raiders already full` : ''}`, ...(r.rest ? {} : described([r.name])) }));
  // Who it went to, shields and all.
  const mended = Object.entries(t.mended || {}).map(([who, by]) => {
    const each = Object.entries(by).map(([name, [did, over, held]]) => ({ name, did: did + held, over }));
    return { who, by: each.sort((a, b) => b.did - a.did), did: sum(each, (r) => r.did), over: sum(each, (r) => r.over) };
  }).filter((r) => r.did + r.over > 0).sort((a, b) => b.did - a.did || b.over - a.over);
  const byRaider = mended.length ? table(mended, '', (r) => el('span', 'heal-name', el('span', '', r.who ? named(r.who) : 'Pets and others')), (r) => (WDW.CLASSES[shown.classes[r.who]] || {}).color,
    (r) => ({ name: r.who ? WDW.displayName(r.who) : 'Pets and others', line: `${whole(Math.round(r.did))} healed and absorbed${r.over ? `, and ${whole(Math.round(r.over))} more while already full` : ''}. ${r.by.filter((x) => x.did).slice(0, 5).map((x) => `${x.name} ${whole(Math.round(x.did))}`).join(', ')}` }))
    : [el('div', 'unread unread-box', reimport())];
  const says = [`${each(healed)} healed`, ...(held ? [`${each(held)} absorbed`] : [])].join(' and ') + ' a second';
  return [el('div', 'graded wide heals', el('h5', 'part', 'Healing', el('span', 'note', `${says}. ${percent(over / (healed + over || 1))} of the healing cast was overhealing`)), ...bySpell,
    el('h5', 'part', 'Healing by target'), ...byRaider,
    el('p', 'note', 'The pale end of a bar is overhealing. It is shown, never graded: two healers often land on the same raider.'))];
}

// Every totem a shaman put down, an element to a row since only one of each can stand.
function totemLanes(look) {
  const { seconds } = look.detail, mine = (look.detail.totems || []).filter((x) => x.who === look.who && x.to > 0).sort((a, b) => a.t - b.t), alive = WDW.spans.without([[0, seconds]], look.dead);
  return ['Air', 'Earth', 'Fire', 'Water'].map((slot) => {
    const all = mine.filter((x) => x.slot === slot), names = [...new Set(all.map((x) => x.name))];
    // Windfury from before the pull that is most likely theirs. An air totem is worth a row even
    // where there was none: it helps the whole raid.
    const gusts = slot === 'Air' ? look.auras(['Windfury Totem'], 'raid', 'anyone').filter((a) => !a.by || (a.likely && a.by === look.who)) : [], likely = gusts.filter((a) => a.by);
    if (!all.length && !likely.length) {
      if (slot !== 'Air') return null;
      const blank = track(look, 'kept'), blind = !!look.detail.gaps;
      blank.append(el('b', 'unpressed' + (blind ? ' blind' : ''), gusts.length ? 'Can\u2019t tell if the Windfury up was theirs' : blind ? 'None put down during the pull' : 'None put down'));
      const row = lane('Air totem', blind ? '?' : '0x', blank, 'Windfury, Grace of Air or a resistance totem' + (blind ? '. Warcraft Logs leaves out totems put down before the pull, so one of those may be missing here' : ''));
      return blind ? row : problem(row);
    }
    const box = track(look, 'kept'), stood = WDW.spans.union([...all.map((x) => [Math.max(0, x.t), Math.min(seconds, x.to)]), ...likely.map((a) => [a.from, a.to])]);
    if (likely.length) { box.style.setProperty('--hue', WDW.spellHue(['Windfury Totem']) || 'var(--up)'); windfuryOn(box, seconds, likely.map((a) => [a.from, a.to]), likely); names.push(...(names.includes('Windfury Totem') ? [] : ['Windfury Totem'])); }
    const said = (x) => `${x.t < 0 ? 'Put down before the pull' : `Put down at ${clock(x.t)}`}, stood ${Math.round(x.to - x.t)} seconds${x.t < 0 ? ' in all' : ''}: ${x.why}` + (x.moved.length ? `. Moved with Totemic Call at ${x.moved.map(clock).join(', ')}` : '');
    for (const x of all) {
      const up = piece('up', Math.max(0, x.t), Math.min(seconds, x.to), seconds, x.name, said(x));
      up.style.setProperty('--hue', WDW.spellHue([x.name]) || 'var(--up)');
      box.append(up);
    }
    // Every one shows its picture, over the last where they come fast.
    for (const x of all) {
      const from = Math.max(0, x.t), face = WDW.spellPicture(x.name);
      if (!face) continue;
      const press = piece('press', from, undefined, seconds, x.name, said(x));
      iconed(press);
      press.append(face);
      box.append(press);
    }
    const count = all.filter((x) => x.t >= 0).length;
    return leavingOut(lane(names.length === 1 ? names[0] : `${slot} totems`, percent(length(alive) ? length(WDW.spans.cross(stood, alive)) / length(alive) : 0) + (all.length ? `, ${count}x` : ''), box,
      `${likely.length ? 'The striped part was up before the pull and is most likely theirs. ' : ''}${names.length === 1 ? '' : names.map((n) => `${n} ${all.filter((x) => x.name === n).length}x`).join(', ') + '. '}How much of the fight one stood, and how many were put down in it`, names), look, `${slot} totems`, alive);
  }).filter(Boolean);
}

// What others gave this raider: Windfury for those who swing, and what else helps them.
const FOR = { 'Leader of the Pack': 'physical', 'Battle Shout': 'melee', 'Trueshot Aura': 'ranged', 'Moonkin Aura': 'caster' };
// Crusader on their weapons: half as tall with one up, taller with both, a line at every proc.
function crusaderLane(look, sheet) {
  const { detail } = look, { seconds } = detail, mine = detail.holy && detail.holy[look.who], has = (detail.gear[look.who] || []).filter((g) => g[2] === 1900).length;
  if (sheet.role === 'healer' || !(sheet.melee || sheet.className === 'Hunter') || (!mine && !has)) return [];
  const { procs, up } = mine || { procs: [], up: [] }, box = colored(track(look, 'kept marked'), { name: 'Holy Strength', spells: ['Holy Strength'] }), stood = [];
  up.forEach(([from, n], i) => {
    const to = up[i + 1] ? up[i + 1][0] : Math.min(seconds, from + 15);
    if (!n || to <= from) return;
    stood.push([from, to]);
    const bar = piece('up', from, to, seconds, n > 1 ? 'Crusader on both weapons' : 'Crusader', `${clock(from)} to ${clock(to)}, ${n * 100} Strength`);
    bar.style.height = n > 1 ? '80%' : '45%';
    box.append(bar);
  });
  for (const t of procs) box.append(piece('press', t, undefined, seconds, 'Crusader proc', `At ${clock(t)}`));
  const alive = WDW.spans.without([[0, seconds]], look.dead), share = length(alive) ? length(WDW.spans.cross(WDW.spans.union(stood), alive)) / length(alive) : 0;
  return [leavingOut(lane('Crusader', `${percent(share)}, ${procs.length}x`, box, 'Every line is a proc: 100 Strength for 15 seconds. The bar is taller while both weapons have one up', ['Holy Strength']), look, 'Crusader', alive)];
}

// Strength of Earth and Grace of Air while they stood, for a raider while alive or for the raid.
const STATS_TOTEMS = ['Strength of Earth Totem', 'Grace of Air Totem'];
function statTotem(look, name) {
  const { detail } = look, { seconds } = detail, up = WDW.totemUp(detail, name);
  // A shaman could always have had Strength up; Grace of Air takes Windfury's place.
  if (!up.length && (name !== STATS_TOTEMS[0] || !raidersOf(detail).some((who) => shown.classes[who] === 'Shaman'))) return [];
  const box = colored(track(look, 'kept marked'), { name, spells: [name] }), stood = WDW.spans.without(up, look.dead || []);
  for (const [a, b] of stood) {
    const whose = [...new Set(detail.totems.filter((x) => x.name === name && x.t < b && x.to > a).map((x) => WDW.displayName(x.who)))];
    box.append(piece('up', a, b, seconds, name, `${clock(a)} to ${clock(b)}, from ${whose.join(' and ')}`));
    ownerOf(box, seconds, a, b, whose.join(' and '), detail.totems.some((x) => x.name === name && x.t >= 0 && Math.abs(x.t - a) < 1 && (!look.who || x.who === look.who)) ? 27 : 0);
  }
  // Their own as pictures and everybody else's as pips; the whole raid's all as pictures.
  const wide = 28 / railWidth() * seconds, put = [];
  for (const x of detail.totems.filter((x) => x.name === name && x.t >= 0 && x.t < seconds).sort((a, b) => a.t - b.t)) {
    if (put.some((t) => x.t - t < wide)) continue;
    const ours = !look.who || x.who === look.who, mark = piece(ours ? 'press' : 'mark-at other', x.t, undefined, seconds, name, `${WDW.displayName(x.who)} at ${clock(x.t)}`);
    if (ours) { iconed(mark); mark.append(WDW.spellPicture([name]) || ''); put.push(x.t); }
    box.append(mark);
  }
  // None during the pull says nothing about one from before it, where the report leaves those out.
  if (!up.length && detail.gaps) {
    box.append(el('b', 'unpressed blind', 'None put down during the pull'));
    return [lane(name.replace(' Totem', ''), '?', box, 'Warcraft Logs leaves out totems put down before the pull, so one may have stood here all the same', [name])];
  }
  const share = length(look.spans) ? length(WDW.spans.cross(stood, look.spans)) / length(look.spans) : 0;
  return [leavingOut(lane(name.replace(' Totem', ''), percent(share), box, `The totem standing${look.who ? ' while this raider was alive' : ''}. It reaches anyone in the raid within 30 yards, which the log can't show, so this takes everyone as near enough. ${name === STATS_TOTEMS[1] ? 'A shaman has either this or Windfury up, never both. ' : ''}Shown, never graded`, [name]), look, name, look.spans)];
}

function nearLanes(look, sheet) {
  const { detail } = look, hunter = sheet.className === 'Hunter', healer = sheet.role === 'healer', kind = sheet.melee ? ['melee', 'physical'] : hunter ? ['physical', 'ranged'] : ['caster'];
  const own = new Set(sheet.bars.map((bar) => bar.name)), out = [];
  const totem = look.up(['Windfury Totem'], 'raid', 'anyone');
  if (sheet.melee && totem.length) {
    const hits = detail.gusts.filter(([, who]) => who === look.who), box = colored(track(look, 'kept marked'), { name: 'Windfury Totem', spells: [] }), stood = WDW.spans.without(WDW.spans.without(totem, look.dead), detail.still.filter(([, , who]) => who === look.who));
    windfuryOn(box, detail.seconds, stood, look.auras(['Windfury Totem'], 'raid', 'anyone'));
    for (const [t] of hits) box.append(piece('press', t, undefined, detail.seconds, 'Windfury hit', `At ${clock(t)}`));
    const share = length(look.spans) ? length(WDW.spans.cross(stood, look.spans)) / length(look.spans) : 0;
    out.push(leavingOut(lane('Windfury Totem', `${percent(share)}, ${hits.length}x`, box, 'The totem standing while this raider was alive, less any long stretch in which none of their swings set it off. Every line is one of their own Windfury hits', []), look, 'Windfury Totem', look.spans));
  }
  // Strength does nothing for a bow.
  if (sheet.role !== 'healer' && (sheet.melee || hunter)) for (const name of STATS_TOTEMS) if (!hunter || name !== STATS_TOTEMS[0]) out.push(...statTotem(look, name));
  for (const buff of WDW.RAID_BUFFS) {
    if (buff.on === 'raid' || (own.has(buff.name) && !buff.single)) continue;
    // Their own on themselves shows where they pressed it.
    const got = look.auras(buff.spells, 'self', 'anyone').some((a) => !own.has(buff.name) || a.by !== look.who);
    if (buff.single ? !got : !kind.includes(FOR[buff.name]) || healer || !detail.auras.some((a) => buff.spells.includes(detail.spells[a.spell]) && shown.classes[a.on])) continue;
    out.push(keptLane(look, { ...buff, by: 'anyone', proc: buff.single, counted: buff.single }, 'self', look.spans));
  }
  return out;
}

// What others keep on the boss that makes this raider hit harder, there or not: missing is
// the point. On whoever the main target is. Shadow Weaving, Improved Scorch and the like
// only help the one who cast them on Forever, so those stay with their own.
const WISDOM = 'Judgement of Wisdom';
function helpsOf(sheet, look) {
  const judged = [];
  // Whichever a paladin's Judgement left on it, each on a row of its own.
  if (sheet.className === 'Paladin' && look) judged.push(...WDW.JUDGED.filter((name) => look.up([name], 'boss', 'anyone').length));
  // For everyone with mana who hits the boss, there or not. A healer only if they did.
  if (!['Rogue', 'Warrior'].includes(sheet.className) && !judged.includes(WISDOM) && (!look || (look.bosses.length > 0 && (sheet.role !== 'healer' || look.bosses.some((b) => ((look.detail.tally[look.who] || {}).to || {})[b.guid] > 0))))) judged.unshift(WISDOM);
  if (sheet.role === 'healer') return judged;
  const physical = sheet.melee || sheet.className === 'Hunter', names = physical ? ['Sunder Armor', WDW.LESS_ARMOR.name] : ['Curse of the Elements'];
  if (sheet.className === 'Hunter') names.push("Hunter's Mark");
  if (sheet.className === 'Paladin') names.push(...new Set(['Judgement of the Crusader', ...judged])); else names.push(...judged);
  if (sheet.className === 'Shaman' && physical) names.push('Curse of the Elements');
  // One that is this raider's own job is with their rotation, graded.
  // A warlock's own Curse of the Elements has its row there already.
  const own = (name) => look && sheet.className === 'Warlock' && look.up([name], 'boss', 'me').length > 0;
  return names.filter((name) => !own(name) && !sheet.marks.some((m) => m.name === name) && !sheet.bars.some((bar) => bar.name === name && bar.presses));
}
function helpLanes(look, names) {
  const used = (name) => look.up([name], 'boss', 'anyone').length > 0;
  return names.map((name) => {
    let bar = WDW.RAID_DEBUFFS.find((d) => d.name === name) || { name, spells: [name], byDamage: WDW.JUDGED.includes(name) };
    // A rogue's Expose Armor does the same job.
    if (name === 'Sunder Armor' && used('Expose Armor')) bar = used(name) ? { name: 'Sunder, Expose Armor', spells: [name, 'Expose Armor'] } : { name: 'Expose Armor', spells: ['Expose Armor'] };
    return keptLane(look, { ...bar, by: 'anyone', says: `${bar.each ? bar.says : "Anyone's counts"}, on whoever is the main target. An icon is this raider's own cast, a plain mark somebody else's. ${WDW.JUDGED.includes(name) ? "A paladin's grade asks for any one judgement" : 'Shown, not graded'}` }, 'boss');
  });
}

// Under each row's number: the damage a second it came to over the whole fight, so that the rows and what has none add up to all of it. With a ~ it is an estimate of what a consumable or a big cooldown added (worth.js),
// which is in the abilities' numbers already. Gives the row for the damage that has no row of its own.
function worths(look, sheet, rows) {
  const worth = WDW.worth(look, sheet), had = new Set(), rate = (n) => (n >= 9.95 ? whole(n) : n.toFixed(1)); if (!worth.total) return [];
  for (const [row, bars] of rows) {
    const names = [...new Set(bars.flatMap((bar) => [bar.name, ...bar.spells]))].filter((n) => typeof n === 'string' && !had.has(n)), cost = row.querySelector('.cost'); if (!cost) continue;
    const mine = worth.of(names), gave = mine.n ? null : worth.gave([...names, ...bars.flatMap((bar) => bar.spells)]); if (!mine.n && !gave) continue;
    names.forEach((n) => had.add(n));
    const e = el('small', gave ? 'gave guess' : 'gave', `${gave ? '~' : ''}${rate(gave ? gave.dps : mine.dps)} dps`); cost.append(e);
    WDW.tip(e, gave ? { name: `${bars[0].name}: about ${rate(gave.dps)} DPS`, line: `${gave.line}. An estimate, and already in the abilities' own numbers, so don't add it to them` } : { name: `${bars[0].name}: ${rate(mine.dps)} DPS`, line: `${whole(mine.n)} damage over the whole fight, ${percent(mine.share)} of all you did` });
  }
  const rest = worth.rest([...had]); if (!rest.length) return [];
  const sum = rest.reduce((s, [, n]) => s + n, 0), list = el('div', 'others', ...rest.map(([name, n]) => { const face = WDW.spellPicture(name, 18); return el('span', '', face || '', `${name} `, el('b', '', rate(n))); }));
  const row = lane('Everything else', `${rate(sum)} dps`, list, 'Damage a second of what has no row of its own. With the rows above it makes all of the damage'); row.classList.add('rest'); return [row];
}
function raiderFight(raider, index) {
  const { who, sheet, pulls } = raider, { detail } = shown.pulls[index], look = WDW.look(detail, who), grade = pulls[index];
  // Whether area damage has a say in this sheet's grade (specs.js).
  look.graded = sheet.role === 'damage';
  if (!look.mine.some((c) => c.t >= 0)) return [];
  const kit = kits[who] || new Set(), has = (bar) => !look.lacks(bar.spells) && (!bar.ifSeen || bar.spells.some((s) => kit.has(s))) && (!bar.optional || look.casts(bar.spells).length > 0);
  const within = sheet.within ? sheet.within(look) : look.spans;
  // What comes back rarely enough to plan around: the sheet's own, then the rest they have.
  const known = new Set(sheet.bars.flatMap((bar) => [bar.name, ...bar.spells])), isBig = (bar) => bar.cooldown >= BIG && !bar.core;
  const isItem = (bar) => bar.potion || look.casts(bar.spells).some((c) => WDW.SPELLS[c.spell]) || bar.name === 'Rune' || bar.name === 'Thistle Tea';
  const rest = WDW.cooldownsOf(kit).filter((c) => !look.lacks(c.spells) && !known.has(c.name) && !c.spells.some((s) => known.has(s)) && (!c.saved || look.casts(c.spells).some((c) => c.t >= 0)));
  const strike = sheet.strikes && sheet.strikes.spell, struck = (bar) => (!bar.on || bar.holds) && bar.spells.includes(strike);
  // Everybody's Windfury has its own place on a fighter's page.
  const helps = helpsOf(sheet, look), help = helpLanes(look, helps);
  const drawn = sheet.bars.filter((bar) => has(bar) && !(bar.by === 'anyone' && helps.includes(bar.name)) && !(sheet.melee && bar.on === 'raid') && ((bar.on !== 'self' && !bar.maybe) || (bar.out && !bar.told) || (bar.told && look.detail[bar.told][look.who] !== undefined) || look.up(bar.spells, bar.on, 'anyone').length));
  // Rows that show their own hits need none drawn for them.
  const low = (sheet.strikes && sheet.strikes.low) || drawn.some((bar) => (bar.volley || bar.crowd) && struck(bar));
  const valued = [], value = (row, ...bars) => { valued.push([row, bars]); return row; }; // which row is whose, for what each was worth
  const draws = (bar) => value(isUnread(look, bar) ? crossed(drawsIt(bar), String(look.casts(bar.spells).filter((c) => c.t >= 0).length || '')) : drawsIt(bar), bar);
  const drawsIt = (bar) =>
    (bar.volley ? volleyLane(look, bar) : bar.crowd ? crowdLane(look, bar) : low && struck(bar) ? lowLane(look, sheet, bar) : bar.ground ? groundLane(look, bar) : bar.cures ? curesLane(look, bar) : bar.freed ? freedLane(look, bar) : bar.cooldown ? pressedLane(look, bar) : bar.ticks ? ticksLane(look, bar) : keptLane(look, bar.on === 'self' ? { ...bar, by: 'anyone' } : bar, bar.on, bar.proc ? look.spans : within, grade && grade.marks.find((m) => m.name === bar.name)));
  // A proc goes in the row of what it is for, where that has one.
  const onHits = strike && !low && sheet.strikes.all(look).length > 0, hostOf = (proc) => drawn.find((bar) => !bar.tuck && !bar.on && bar.spells.includes(proc.tuck) && look.casts(bar.spells).some((c) => c.t >= 0));
  const behind = drawn.filter((bar) => bar.tuck && onHits && bar.tuck === strike), tucked = drawn.filter((bar) => bar.tuck && !behind.includes(bar) && hostOf(bar));
  const hosted = (bar) => {
    const row = draws(bar), said = tucked.filter((proc) => hostOf(proc) === bar).map((proc) => tuck(look, row.querySelector('.track'), proc)).filter(Boolean);
    return said.length ? withKey(row, el('p', 'note key', ...said)) : row;
  };
  // The finisher's presses share a row with its hits.
  const finisher = !low && WDW.FINISHER.test(strike) && sheet.strikes.all(look).length > 0, [below, ...more] = (finisher || low ? [undefined] : drawn.filter(struck).map(draws));
  const strikes = finisher ? blocksLane(look, sheet, drawn.find(struck)) : low ? [] : hitsLane(look, sheet, below, behind), bars = [...(strikes.length ? strikes : below ? [below] : []), ...more, ...drawn.filter((bar) => (low || !struck(bar)) && !isBig(bar) && !behind.includes(bar) && !tucked.includes(bar)).map(hosted)];
  // A holy priest's death, and what was left of them after it.
  if (look.spirits.length) {
    const box = colored(track(look, 'proc'), { name: 'Spirit of Redemption', spells: [], hue: '#e8cf7a' });
    for (const [a, b] of look.spirits) {
      const heals = look.mine.filter((c) => c.t > a && c.t <= b && !WDW.SPELLS[c.spell]).length;
      box.append(piece('up', a, b, detail.seconds, 'Spirit of Redemption', `Died at ${clock(a)}, and pressed ${heals} spell${heals === 1 ? '' : 's'} as a spirit until ${clock(b)}`));
    }
    bars.push(lane('Spirit of Redemption', `died ${look.spirits.map(([a]) => clock(a)).join(', ')}`, box, "A holy priest who dies can heal on for 15 seconds. That time isn't graded"));
  }
  const near = nearLanes(look, sheet), energy = sheet.className === 'Rogue' || sheet.key === 'cat' ? [...energyLane(look), ...(sheet.key === 'cat' ? manaLane(look, true) : [])] : sheet.className === 'Warrior' || sheet.key === 'bear' ? rageLane(look) : manaLane(look, false, sheet.className === 'Warlock');
  const big = [...drawn.filter((bar) => isBig(bar) && !struck(bar) && !isItem(bar)), ...rest].map(draws);
  // What they drank, ate and threw: the sheet's rows, then whatever those leave out.
  const drinks = drawn.filter((bar) => isBig(bar) && isItem(bar)), listed = new Set(drinks.flatMap((bar) => look.casts(bar.spells)));
  if (!drinks.some((bar) => bar.potion)) drinks.unshift(POTION);
  const items = [['Potions', WDW.potionSpells], ['Runes', WDW.runeSpells], ['Healthstones', WDW.stoneSpells]].map(([name, spells]) => [name === 'Potions' ? 'Other potions' : name, look.casts(spells)]);
  const named = new Set(items.flatMap(([, casts]) => casts));
  items.push(['Other consumables', look.mine.filter((c) => WDW.SPELLS[c.spell] && c.t >= 0 && !named.has(c) && !WDW.BLASTS.includes(c.spell))]);
  const used = [...drinks.map(draws), ...items.map(([name, casts]) => [name, casts.filter((c) => !listed.has(c) && !(name === 'Other potions' && drinks.includes(POTION)))]).filter(([, casts]) => casts.length)
    .map(([name, casts]) => iconsLane(look, [...new Set(casts.map((c) => c.spell))], name))];
  const part = (title, lanes) => (lanes.length ? [el('h5', 'part', title), ...lanes] : []);

  const mine = pace(detail, who), most = Math.max(...mine, 1);
  const line = (rates) => rates.slice(0, Math.ceil(detail.seconds)).map((d, t) => [Math.min(t + 0.5, detail.seconds), d / most]);
  const healer = sheet.role === 'healer';
  const damage = lane('Damage', isShort(look.damage / detail.seconds) + ' a sec', plot(look, 'pace', curve(line(mine), detail.seconds, 'mine')), 'Over the whole fight, pets included, as damage meters count it. The line is evened out over five seconds');

  // What the boss did to them, and what everybody plays around.
  const did = WDW.mechanicLanes(look, who), mechanics = part('Boss mechanics', did);
  big.push(...crusaderLane(look, sheet));
  const box = (...lanes) => (lanes.length ? [el('div', 'graded wide', timed(look, ...lanes))] : []);
  if (strikes.length) value(strikes[0], { name: strike, spells: [strike], struck: true });
  const blasts = blastLane(look); if (blasts.length) value(blasts[0], { name: 'Explosives', spells: WDW.BLASTS.map((id) => (WDW.SPELLS[id] || [])[1]).filter(Boolean) });
  const other = healer || rail ? [] : worths(look, sheet, valued);

  const first = grade && fixes(grade, 3);
  // A druid who tanked as a bear for some of it: what that did to the grade.
  const twin = WDW.otherForm(sheet, detail, who, kit), served = sheet.key === 'cat' && WDW.asBear(look).tanked ? WDW.spans.length(WDW.asBear(look).bear) : 0;
  const instead = !grade && twin && twin.instead ? `Not counted. They were a ${twin.sheet.key} in this fight too and did better at that (${twin.grade.letter}, ${Math.round(twin.grade.score)}), so only that grade counts.` : '';
  const others = pulls.map((g, i) => (g && i !== index ? { g, look: WDW.look(shown.pulls[i].detail, who) } : null)).filter(Boolean);
  // Nothing they plan around went without a press it had time for, whether the grade asks for it or not.
  const spent = [...drawn.filter((bar) => isBig(bar) && !struck(bar)), ...rest].every((bar) => { if (bar.saved && !bar.burst) return true; const u = look.uses(bar.spells, bar.cooldown, bar.resets, bar.shared); return bar.saved ? u.used || !u.possible : u.used >= u.possible; });
  const medals = WDW.medals(sheet, look, grade, { pulls: others.length, score: Math.max(0, ...others.map((o) => o.g.score)), spent,
    burst: Math.max(0, ...(sheet.strikes ? others.flatMap((o) => sheet.strikes.all(o.look).map((m) => m.burst)) : [])) });
  return [el('article', 'graded', el('div', 'graded-head',
    grade ? WDW.badge(grade.letter, grade.score, true) : el('div', 'badge big none', el('b', '', '?')),
    el('div', 'graded-name', WDW.raiderLabel(who, sheet.specs[0]), el('p', 'note', sheet.title + (detail.spec && detail.spec[who] === 'Feral' && sheet.role === 'healer' ? ' in Feral talents' : '') + (look.deaths.length ? `, died at ${look.deaths.map((d) => clock(d.t)).join(' and ')}` : '')), ...(grade && served ? [el('p', 'note', `Tanked as a bear for ${clock(served)}: left out of this grade`)] : [])),
    grade ? el('div', 'fixes', el('h5', '', first.length ? 'Fix this first' : 'Nothing to fix'), first.length ? el('ol', '', ...first.map((m) => el('li', '', m.fix(m), el('span', 'worth', `${Math.round(m.lost)} points`))))
      : el('p', 'note', 'Full marks nearly everywhere. Go again!'))
      : el('p', 'note', instead || sheet.short || 'Too short to grade.')),
  ...(medals.length ? [el('ul', 'medals', ...medals.map((m) => el('li', '', el('b', '', m.name), el('span', '', m.line))))] : []),
  ...(grade ? [marksList(grade)] : []),
  ...WDW.readyPanel(sheet, detail, who),
  ...(sheet.opener ? [openerStrip(look, sheet, others.map((o) => o.look))] : [])),
  ...(healer ? healingBox(look) : []),
  ...box(...part('Big cooldowns', [...big, ...used]), ...part('Special', blasts), ...part('Raid buffs', near), ...part('Boss debuffs', help)),
  el('div', 'graded wide', timed(look, ...part(healer ? 'Casts' : 'Rotation', [...(!healer && (look.focus.some((f) => !f.brief && f.unit) || WDW.visitsOf(detail).length) ? whoseLane(look, WDW.visitsOf(detail).length ? 'Who to be on. Point at a stretch for more.' : 'What is kept on a target is judged on this one, with a few seconds to get to the next.') : []), ...(healer ? [] : [damage]), ...energy, ...(sheet.melee ? meleeLane(look) : []), ...bars, ...other]), ...(sheet.className === 'Shaman' ? part('Totems', totemLanes(look)) : [])),),
  ...box(...mechanics)];
}

// ---------------------------------------------------------------------------
// The whole raid, in one fight
// ---------------------------------------------------------------------------

const nobody = (detail) => WDW.look(detail, '');

// How much of the raid had it, as a rolling height.
const gets = (buff, who) => (buff.only ? shown.classes[who] === buff.only : !!shown.classes[who]);
function sharedLane(look, buff) {
  const { detail } = look, { seconds } = detail;
  if (buff.on === 'raid') return keptLane(look, { ...buff, by: 'anyone' }, 'raid');
  // Power Infusion on somebody else gives its caster one too.
  const all = detail.auras.filter((a) => buff.spells.includes(detail.spells[a.spell]) && gets(buff, a.on)), auras = buff.single ? all.filter((a) => a.on !== a.by || !all.some((o) => o.on !== a.on && o.by === a.by && Math.abs(o.from - a.from) < 1)) : all;
  if (!auras.length) return null;
  const box = colored(track(look, buff.single ? 'proc' : 'kept'), buff);
  if (buff.single) {
    for (const a of auras) box.append(piece('up', a.from, a.to, seconds, `${buff.name} on ${WDW.displayName(a.on)}`, `${clock(a.from)} to ${clock(a.to)}, from ${WDW.displayName(a.by)}`));
    return lane(buff.name, `${auras.filter((a) => a.from > 0).length} given`, box, '', buff.spells);
  }
  const wearers = new Set(auras.map((a) => a.on)).size, edges = [...new Set([0, seconds, ...auras.flatMap((a) => [a.from, a.to])])].sort((a, b) => a - b);
  let covered = 0;
  for (let i = 1; i < edges.length; i++) {
    const [a, b] = [edges[i - 1], edges[i]], n = new Set(auras.filter((x) => x.from <= a && x.to >= b).map((x) => x.on)).size;
    covered += n / wearers * (b - a);
    if (!n || b - a < 0.05) continue;
    const node = piece('up', a, b, seconds, buff.name, `On ${n} of the ${wearers} who ever had it, ${clock(a)} to ${clock(b)}`);
    node.style.height = n / wearers * 100 + '%';
    box.append(node);
  }
  return lane(buff.name, percent(covered / seconds), box, buff.says || 'Across everyone who had it at some point in the fight', buff.spells);
}

// One report at a time, by the raider picked here, who stays picked from fight to fight and
// is the first one shown next time.
const CHOSEN = 'wdw.raider', idOf = (r) => `${WDW.displayName(r.who)} ${r.sheet.key}`;
let chosen = '';
// Chosen instead of a raider.
const RAID = '*';
// A saved file opens on the raider it was saved on, whoever its viewer looked at before.
try { chosen = localStorage.getItem(CHOSEN) || ''; } catch { /* off: the best is shown */ }
function choose(raider) {
  chosen = idOf(raider);
  try { localStorage.setItem(CHOSEN, chosen); } catch { /* off: until the page closes */ }
}
// A raider to pick: spec icon, name in the class's color, the spec or `note`, and the grade.
const TEAM_ORDER = ['tank', 'damage', 'healer'];
function raiderFace(r, grade, note = r.sheet.title) {
  const { className, specs } = r.sheet, name = el('b', '', WDW.displayName(r.who)), icon = WDW.picture(WDW.specIcon(className, specs[0]), '', 34);
  icon.className = 'spec';
  name.style.color = WDW.CLASSES[className].color;
  return [icon, el('span', '', name, el('small', '', note)), ...(grade ? [WDW.badge(grade.letter, grade.score)] : [])];
}
const raidFace = (n) => [el('div', 'badge none', el('b', '', String(n))), el('span', '', el('b', '', 'Whole raid'), el('small', '', 'Buffs, debuffs, deaths'))];
// The arrows go through a list of buttons as Tab does.
function arrows(list) {
  list.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], all = [...list.querySelectorAll('button')], to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : step && all.indexOf(document.activeElement) + step;
    if (to === undefined || !all.length) return;
    e.preventDefault();
    all[(to + all.length) % all.length].focus();
  });
}
// A page that only borrows one raider's report has no list (WDW.raiderReport).
if ($('raider-list')) arrows($('raider-list'));
$('raider-list')?.addEventListener('toggle', (e) => { if (e.newState === 'open') $('raider-list').querySelector('[aria-pressed=true]')?.focus(); });
function reports(index) {
  const { detail } = shown.pulls[index], score = (r) => (r.pulls[index] ? r.pulls[index].score : -1);
  // Whoever has two sheets shows here with the one they were playing.
  const here = graded.filter((r) => WDW.look(detail, r.who).mine.some((c) => c.t >= 0) && (r.pulls[index] || !graded.some((o) => o !== r && o.who === r.who && (o.pulls[index] || o.seconds > r.seconds))))
    .sort((a, b) => score(b) - score(a));
  played = new Map(here.map((r) => [r.who, r.sheet.specs[0]]));
  if (!here.length) return null;
  const raid = chosen === RAID, open = raid ? null : here.find((r) => idOf(r) === chosen) || here.find((r) => chosen.startsWith(WDW.displayName(r.who) + ' ')) || here[0];
  const all = el('button', 'raider-pick', ...raidFace(raidersOf(detail).length));
  all.type = 'button';
  all.setAttribute('aria-pressed', raid);
  const pick = (choosing) => () => {
    const was = chosen === RAID;
    choosing(); $('raider-list').hidePopover(); draw(); $('raider-now').focus({ preventScroll: true });
    // One raider after another stays at the same rows; the whole raid's page has others.
    if (was !== (chosen === RAID)) WDW.toTop();
  };
  all.addEventListener('click', pick(() => { chosen = RAID; }));
  const tile = (r) => {
    const b = el('button', 'raider-pick', ...raiderFace(r, r.pulls[index]));
    b.type = 'button';
    b.setAttribute('aria-pressed', r === open);
    b.addEventListener('click', pick(() => choose(r)));
    return b;
  };
  // The one shown stands in the bar, and the list hangs from it.
  $('raider-list').replaceChildren(el('div', 'raider-picks', all),
    ...TEAM_ORDER.map((role) => here.filter((r) => r.sheet.role === role)).filter((list) => list.length).map((list) => el('div', 'raider-picks', ...list.map(tile))));
  $('raider-now').replaceChildren(...(raid ? all.cloneNode(true) : tile(open)).childNodes);
  $('raider-now').hidden = false;
  return [...(raid ? raidFight(detail, new Map(here.map((r) => [r.who, r.sheet.role]))) : [...raiderFight(open, index), ...deathSection(detail, open.who)])];
}

const POTION = { name: 'Potions', get spells() { return WDW.potionSpells; }, cooldown: WDW.POTION_SECONDS, potion: true };
const raidersOf = (detail) => Object.keys(shown.classes).filter((who) => detail.casts.some((c) => c.who === who && c.t >= 0))
  .sort((a, b) => shown.classes[a].localeCompare(shown.classes[b]) || a.localeCompare(b));

let target = null;

// Whatever of these a raider used, as its picture where it was used.
function iconsLane(look, spells, label = named(look.who)) {
  const { seconds } = look.detail, box = track(look, 'pressed potion'), casts = look.casts(spells);
  // What keeps the next one waiting, one from another row included.
  for (const [group, wait] of [[WDW.potionSpells, WDW.POTION_SECONDS], [[...WDW.runeSpells, ...WDW.stoneSpells], WDW.LOCKOUT]]) {
    if (!spells.some((id) => group.includes(id))) continue;
    for (const c of look.casts(group)) if (c.t + wait > 0) box.append(...cooling(Math.max(0, c.t), Math.min(seconds, c.t + wait), seconds, spellName(look.detail, c.spell), `On cooldown ${clock(c.t)} to ${clock(Math.min(seconds, c.t + wait))}`));
  }
  for (const c of casts) {
    const buff = buffFrom(look, c), from = Math.max(0, c.t);
    if (buff) {
      const name = WDW.SPELLS[c.spell][1], until = Math.min(seconds, buff.to), up = piece('up', from, until, seconds, name, `${clock(from)} to ${clock(until)}`), brew = WDW.potionHue(name);
      if (brew) up.style.setProperty('--hue', brew);
      box.append(up);
    }
  }
  for (const c of casts) {
    const item = WDW.SPELLS[c.spell], mana = WDW.overMana(look, c), press = piece('press iconed', Math.max(0, c.t), undefined, seconds, item[1], c.t < 0 ? `${Math.round(-c.t)} seconds before the pull` : `At ${clock(c.t)}${spilt(mana)}`);
    iconed(press);
    if (mana && mana.bad) press.classList.add('over');
    press.append(WDW.picture(item[2], item[1], 20));
    box.append(press);
  }
  return lane(label, String(casts.length), box);
}

// Everyone's big buttons and combat potions, a row for each raider and as many lines in it as
// what they pressed at the same time takes.
const TEAMS = [['tank', 'Tanks'], ['damage', 'DPS'], ['healer', 'Healers']];
function cooldownSection(look, raiders, roles) {
  const { seconds } = look.detail, room = Math.max(4, seconds * 0.03);
  const row = (who) => {
    const mine = WDW.look(look.detail, who), bars = WDW.cooldownsOf(kits[who]).filter((c) => !mine.lacks(c.spells) && !WDW.SMALL_COOLDOWNS.includes(c.name)), uses = bars.map((bar) => [bar, mine.uses(bar.spells, bar.cooldown, bar.resets)]);
    const others = WDW.potionSpells.filter((id) => !WDW.combatPotions.includes(id)), drunk = mine.uses(WDW.combatPotions, WDW.POTION_SECONDS, [], others);
    const all = [...uses.flatMap(([bar, u]) => u.casts.map((c) => ({ c, bar }))), ...drunk.casts.map((c) => ({ c, bar: null }))].sort((a, b) => a.c.t - b.c.t);
    const lines = [];
    for (const { c, bar } of all) {
      const name = spellName(look.detail, c.spell), from = Math.max(0, c.t), buff = !(bar && bar.window) && (buffFrom(mine, c) || mine.auras([name], 'boss', 'me').find((a) => beganAt(from)(a) && a.to - a.from > 3));
      const until = Math.min(seconds, buff ? buff.to : from + ((bar && bar.window) || 0)), item = WDW.SPELLS[c.spell];
      let line = lines.find((l) => l.free <= from);
      if (!line) lines.push(line = { box: track(mine, 'pressed'), free: 0 });
      line.free = Math.max(until, from + room);
      if (until > from) {
        const up = piece('up', from, until, seconds, name, `${clock(from)} to ${clock(until)}${onWhom(look, c)}`), hue = bar ? bar.hue || WDW.spellHue([bar.name, ...bar.spells]) : WDW.potionHue(name) || 'var(--potion)';
        if (hue) up.style.setProperty('--hue', hue);
        line.box.append(up);
      }
      const press = piece('press', from, undefined, seconds, name, c.t < 0 ? `${Math.round(-c.t)} seconds before the pull` : `At ${clock(c.t)}${onWhom(look, c)}${how(c)}`), face = item ? WDW.picture(item[2], item[1], 26) : WDW.spellPicture(name);
      asMissed(press, c);
      if (face) { iconed(press); press.append(face); }
      line.box.append(press);
    }
    // Buttons kept for trouble don't count as missed.
    const due = uses.filter(([bar]) => !bar.saved), used = due.reduce((n, [, u]) => n + u.used, 0), possible = due.reduce((n, [, u]) => n + u.possible, 0);
    const says = [...uses.map(([bar, u]) => `${bar.name} ${bar.saved ? u.used : `${u.used} of ${u.possible}`}`), `Combat potions ${drunk.used}`].join(', ');
    const none = !all.length && possible > 0, blank = track(mine, 'pressed');
    if (none) blank.append(el('b', 'unpressed', 'Nothing pressed'));
    const box = el('div', 'stack', ...(lines.length ? lines.map((l) => l.box) : [blank])), out = lane(named(who), possible ? `${used} of ${possible}` : '', box, says);
    out.title = '';
    return none ? problem(out) : out;
  };
  const teams = TEAMS.map(([role, title]) => [title, raiders.filter((who) => (roles.get(who) || 'damage') === role)]).filter(([, list]) => list.length);
  return [raidBox(look, 'Big cooldowns', teams.flatMap(([title, list]) => [el('h5', 'part team', title), ...list.map(row)]),
    'Everyone, with the potions that raise damage or healing. The count is how many cooldowns were used out of how many there was time for, potions aside. Hover a name for each one.')];
}

// Who died when, and to what.
function deathSection(detail, who) {
  const mine = detail.deaths.filter((d) => !who || d.who === who);
  if (!mine.length) return [];
  const deaths = mine.sort((a, b) => a.t - b.t);
  return [el('section', 'graded wide', el('h5', '', 'Deaths'), el('ol', 'deaths', ...deaths.map((d) => {
    const hits = [...d.hits].reverse(), [last] = hits;
    return el('li', '', el('time', '', clock(d.t)), named(d.who), el('div', '', last ? el('b', '', WDW.spellPicture(last.spell), last.spell + (last.by ? ` from ${shown.classes[last.by] ? WDW.displayName(last.by) : last.by}` : '')) : el('span', 'note', 'No hit was logged just before.'),
      ...(hits.length ? [el('span', 'note', hits.map((h) => (h.amount ? `${whole(h.amount)} ${h.spell}` : `${h.spell}, which kills at once`)).join(', '))] : [])));
  })), el('p', 'note', 'The last hits before each death, newest first.'))];
}
function fightView(index) {
  const pull = shown.pulls[index], { detail } = pull;
  if (!detail || !detail.units.size) return [el('p', 'note', 'Too short to show anything.')];
  return (reports(index) || raidFight(detail)).filter(Boolean);
}

// A box of bars for the whole raid, with what there is to say about it underneath.
const raidBox = (look, title, lanes, note) => el('section', 'graded wide', timed(look, el('h5', 'part', title), ...lanes), ...(note ? [el('p', 'note', note)] : []));

// One slim row that names the main target all through the fight.
function whoseLane(look, says) {
  const { seconds } = look.detail, turns = look.focus.filter((f) => !f.brief && f.unit), rail = el('div', 'track whose');
  // The boss is plain, and whoever else takes a turn has a color each.
  const others = [...new Set(turns.map((f) => f.unit))].filter((u) => u !== look.bosses[0]), kindOf = (u) => ['', ' add', ' add two'][others.indexOf(u) + 1] || '';
  const visits = WDW.visitsOf(look.detail);
  const parts = turns.length && turns[0].shared ? look.stages.map((s) => ({ name: s.names.join(' and '), kind: s.units.length > 1 ? '' : kindOf(s.units[0]), from: s.from, to: s.to }))
    : look.bosses.flatMap((b) => look.main(b).map(([from, to]) => ({ name: b.name, kind: kindOf(b), from, to }))).sort((x, y) => x.from - y.from);
  // Adds the raid turns to for a while cut into the boss's own time.
  const cut = visits.length ? [...parts.flatMap((p) => WDW.spans.without([[p.from, p.to]], visits.map((v) => [v.from, v.to])).map(([from, to]) => ({ ...p, from, to }))), ...visits.map((v) => ({ ...v, kind: ' add' }))].sort((x, y) => x.from - y.from) : parts;
  for (const { name, kind, from, to, short, faces = [], says: about } of cut) {
    const part = piece('turn' + kind, from, to, seconds, name, about || `The main target ${clock(from)} to ${clock(to)}`);
    // Short enough to fit: which Huntress it is, or just Avatar or Tangleclaw.
    part.append(...faces.map((face) => WDW.addFace(face, 16)), el('span', '', short || name.replace(/^Huntress |^Elder (?=Tangle)| of Vengeance$/, '')));
    rail.append(part);
  }
  return [lane('Main target', '', rail, says)];
}

// Who has what kept on them: whoever the main target is at the time, or one of them alone.
function debuffBox(look) {
  const { detail } = look, { seconds } = detail, turns = look.focus.filter((f) => !f.brief && f.unit), follow = turns.length > 0;
  const boss = look.bosses[target] || (follow ? null : look.bosses[0]), on = boss ? boss.guid : 'boss';
  const reach = (afar) => (boss && look.bosses.length > 1 ? WDW.spans.cross(WDW.spans.cross(afar ? WDW.spans.union([...boss.melee, ...(boss.shot || [])]) : boss.melee.length ? boss.melee : look.open, [[0, boss.died ?? seconds]]), look.main(boss)) : afar ? look.afar : look.open);
  const seen = (d) => look.up(d.spells, on, 'anyone').length > 0;
  const lanes = WDW.RAID_DEBUFFS.filter((d) => seen(d) || d.wanted || (d === WDW.LESS_ARMOR && couldArmor(detail))).map((d) => keptLane(look, { ...d, by: 'anyone' }, on, reach(d.afar)));
  const missing = WDW.RAID_DEBUFFS.filter((d) => ['Sunder Armor', WDW.LESS_ARMOR.name, 'Curse of the Elements'].includes(d.name) && !seen(d) && !(d === WDW.LESS_ARMOR && couldArmor(detail))).map((d) => d.name);
  const button = (index, text) => {
    const pick = el('button', 'quiet', text);
    pick.type = 'button';
    pick.setAttribute('aria-pressed', index === (boss ? look.bosses.indexOf(boss) : null));
    // Only this box changes, so the rest of the page stays as it is.
    pick.addEventListener('click', () => {
      target = index;
      const next = debuffBox(look);
      box.replaceWith(next);
      next.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    });
    return pick;
  };
  const picks = look.bosses.length > 1 ? [el('div', 'picks', ...(follow ? [button(null, 'Main target')] : []), ...look.bosses.map((b, i) => button(i, b.name)))] : [];
  // Whose turn it is, over the bars that follow it.
  const whose = boss ? (boss === look.bosses[0] && WDW.visitsOf(detail).length ? whoseLane(look, `The bars below are what was on ${boss.name}.`) : []) : whoseLane(look, 'The bars below are what was on it at the time, and the shares are out of the time it was in reach.');
  const box = raidBox(look, boss ? `Debuffs on ${boss.name}` : 'Debuffs on the main target', [...picks, ...whose, ...lanes], missing.length ? `Never on it: ${missing.map((n) => (n === WDW.LESS_ARMOR.name ? 'Faerie Fire or Curse of Recklessness' : n)).join(', ')}.` : '');
  return box;
}

// Everything that is about the raid and not one raider.
function raidFight(detail, roles = new Map()) {
  const look = nobody(detail), out = [];
  const mechanics = WDW.mechanicLanes(look);
  const prepared = WDW.readySection(graded, detail);
  if (prepared) out.push(prepared);
  if (look.bosses.length) out.push(debuffBox(look));
  const buffs = WDW.RAID_BUFFS.flatMap((b) => [b.on !== 'raid' || look.up(b.spells, 'raid', 'anyone').length ? sharedLane(look, b) : null, ...(b.on === 'raid' ? STATS_TOTEMS.flatMap((name) => statTotem(look, name)) : [])]).filter(Boolean);
  if (buffs.length) out.push(raidBox(look, 'Buffs on the raid', buffs));
  const raiders = raidersOf(detail);
  out.push(...cooldownSection(look, raiders, roles));
  const runes = raiders.filter((who) => WDW.look(detail, who).casts([...WDW.runeSpells, ...WDW.stoneSpells]).length);
  out.push(raidBox(look, 'Potions', [...raiders.map((who) => pressedLane(WDW.look(detail, who), POTION, named(who))),
    ...(runes.length ? [el('h5', 'part', 'Runes and healthstones'), ...runes.map((who) => iconsLane(WDW.look(detail, who), [...WDW.runeSpells, ...WDW.stoneSpells]))] : [])], 'Out of how many there was time for. All potions share a two-minute cooldown.'));
  const boxed = [...bossLane(look), ...mechanics];
  if (boxed.length) out.push(raidBox(look, 'Boss mechanics', boxed, mechanics.length ? 'Bars are as tall as how many raiders or adds at once. Hover one for who and when.' : ''));
  out.push(...deathSection(detail));
  return out;
}

// ---------------------------------------------------------------------------
// Picking a raider and a fight
// ---------------------------------------------------------------------------

// Says so when pulls were left out, so the count of fights here explains itself.
function leftOut() {
  const { resets } = shown;
  if (!resets.length) return [];
  const each = resets.map((p) => `${p.boss} after ${Math.max(1, Math.round(p.detail ? p.detail.seconds : p.seconds))} s`).join(', ');
  return [el('p', 'note', `Not counted here or in Stats, because the boss was pulled and reset: ${each}.`)];
}

// Where the tab opens: every raider beside every fight. One picked stays lit and asks for
// the other, whichever came first, and both together open the report. Until then the grades
// are for the fight picked, or the raider's in each fight.
let wanted = '', first = -1;
const wasIn = (r, i) => !!r.pulls[i] || (!!shown.pulls[i].detail && WDW.look(shown.pulls[i].detail, r.who).mine.some((c) => c.t >= 0));
function settle() {
  if (wanted && first >= 0) return open(first);
  WDW.redraw($('tempo'), draw);
  // Where the two are one under the other, on to what is still to pick.
  const next = wanted ? $('tempo').querySelector('.choose-fights') : first >= 0 && $('tempo').querySelector('.choose-raiders');
  if (next && next.getBoundingClientRect().left === next.parentNode.getBoundingClientRect().left && matchMedia('(max-width: 960px)').matches) next.scrollIntoView({ behavior: 'smooth' });
}
function pickButton(className, on, act, ...inside) {
  const b = el('button', className, ...inside);
  b.type = 'button';
  b.setAttribute('aria-pressed', on);
  b.addEventListener('click', act);
  return b;
}
function chooser() {
  const raider = graded.find((r) => idOf(r) === wanted), pull = shown.pulls[first];
  const someone = (id, ...inside) => pickButton('raider-pick', wanted === id, () => {
    if (wanted === id) wanted = '';
    else {
      wanted = id;
      if (id === RAID) chosen = RAID; else choose(graded.find((r) => idOf(r) === id));
    }
    settle();
  }, ...inside);
  const tile = (r) => {
    const there = !pull || wasIn(r, first), g = pull ? r.pulls[first] : r;
    const b = someone(idOf(r), ...raiderFace(r, g, there ? undefined : 'Not in this fight'));
    b.disabled = !there;
    return b;
  };
  const score = (r) => (pull ? (r.pulls[first] || { score: -1 }).score : r.score);
  const groups = [['tank', 'Tanks'], ['damage', 'Damage'], ['healer', 'Healers']].map(([key, title]) => [title, key, graded.filter((r) => r.sheet.role === key).sort((a, b) => score(b) - score(a))]).filter(([, , list]) => list.length);
  const raiders = el('section', 'choose-raiders' + (pull ? ' next' : ''), el('h3', '', 'Raiders'),
    el('div', 'raider-picks', someone(RAID, ...raidFace(pull && pull.detail ? raidersOf(pull.detail).length : Object.keys(shown.classes).length))),
    ...groups.flatMap(([title, key, list]) => [el('h4', '', WDW.picture('../ui/' + key, '', 18), title), el('div', 'raider-picks', ...list.map(tile))]));
  const fights = el('section', 'choose-fights' + (wanted ? ' next' : ''), el('h3', '', 'Fights'), el('div', 'fight-cards', ...shown.pulls.map((p, i) => {
    const boss = p.detail && WDW.bossesOf(p.detail)[0], g = raider && raider.pulls[i], deaths = p.detail ? p.detail.deaths.length : 0;
    const left = !p.kill && boss && boss.hp.length ? ` at ${percent(boss.hp.at(-1)[1])}` : '', there = !raider || wasIn(raider, i);
    const b = pickButton(`fight-card ${p.kill ? 'kill' : 'wipe'}`, i === first, () => { first = first === i ? -1 : i; settle(); }, WDW.faceOf(p.enc),
      el('span', '', el('b', '', p.boss), el('small', '', el('i', '', (p.kill ? 'Kill' : 'Wipe') + left), there ? `${p.detail ? ` in ${clock(p.detail.seconds)}` : ''}${deaths ? `, ${deaths} death${deaths === 1 ? '' : 's'}` : ''}` : ', not there')),
      ...(g ? [WDW.badge(g.letter, g.score)] : []));
    b.disabled = !there;
    return b;
  })));
  const ask = el('p', 'choose-ask', wanted ? `Now pick a fight for ${raider ? WDW.displayName(raider.who) : 'the whole raid'}` : pull ? `Now pick a raider for ${pull.boss}` : 'Pick a raider and a fight');
  ask.setAttribute('role', 'status');
  return [ask, el('div', 'choose', raiders, fights),
    el('p', 'note', 'Grades are a first try at how each spec was played, not how much it did. Healers are graded on time casting, cooldowns and potions alone, since how much there was to heal is not theirs to choose.'), ...leftOut()];
}

// ---------------------------------------------------------------------------
// The tab
// ---------------------------------------------------------------------------

function strip() {
  const button = (i, ...inside) => {
    const b = el('button', 'fight-pick', ...inside);
    b.type = 'button';
    b.setAttribute('aria-pressed', i === fight);
    b.addEventListener('click', () => (i < 0 ? back() : open(i)));
    return b;
  };
  const all = button(-1, el('b', '', 'All'));
  all.title = 'All raiders and fights';
  const faces = el('div', 'faces' + (shown.pulls.length > 16 ? ' many' : ''), ...shown.pulls.map((p, i) => {
    const boss = p.detail && WDW.bossesOf(p.detail)[0], left = boss && boss.hp.length ? ` ${percent(boss.hp.at(-1)[1])}` : '';
    const b = button(i, WDW.faceOf(p.enc), ...(p.kill ? [] : [el('span', '', left.trim())]));
    b.classList.add(p.kill ? 'kill' : 'wipe');
    b.title = `${i + 1}. ${p.boss}` + (p.detail ? `, ${clock(p.detail.seconds)}` : '');
    b.setAttribute('aria-label', `${b.title}, ${p.kill ? 'kill' : 'wipe' + left}`);
    b.title = b.getAttribute('aria-label');
    return b;
  }));
  return [all, faces];
}
// The fight on screen, brought into sight among the faces.
function toPicked() {
  const faces = $('fight-picks').querySelector('.faces'), picked = faces?.querySelector('[aria-pressed=true]');
  if (!picked) return;
  faces.scrollLeft = picked.offsetLeft - (faces.clientWidth - picked.offsetWidth) / 2;
  faces.scrollTop = picked.offsetTop - (faces.clientHeight - picked.offsetHeight) / 2;
}

function draw() {
  const pull = shown.pulls[fight];
  $('fight-picks').replaceChildren(...(pull ? strip() : []));
  $('raider-now').hidden = true;
  $('tempo').replaceChildren(...(pull ? [el('div', 'fight-title', el('h3', '', `${fight + 1}. ${pull.boss}`), el('p', '', el('span', pull.kill ? 'kill' : 'wipe', pull.kill ? 'Kill' : 'Wipe'), pull.detail ? ` in ${clock(pull.detail.seconds)}` : ''))] : []),
    ...(pull ? fightView(fight) : chooser()));
  $('switch').hidden = !pull || $('tempo').hidden;
}
// Draws a panel again with the keyboard still on the same button.
WDW.redraw = function (panel, draw) {
  const buttons = () => [...panel.querySelectorAll('button')], at = buttons().indexOf(document.activeElement);
  draw();
  if (at >= 0) buttons()[at]?.focus({ preventScroll: true });
};
let graded = [];
// To the raiders and fights again, with the raider still picked.
function back() {
  WDW.hideTip();
  wanted = chosen === RAID || graded.some((r) => idOf(r) === chosen) ? chosen : '';
  first = fight = -1;
  draw();
  $('tempo').querySelector('[aria-pressed=true], button')?.focus({ preventScroll: true });
  WDW.toTop();
}
function open(i) {
  WDW.hideTip();
  fight = i;
  target = null;
  draw();
  $('fight-picks').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  toPicked();
  WDW.toTop();
}
WDW.openFight = (i) => { WDW.openTab('tempo'); open(i); };

// What is on the screen here, for a saved file to open on, and back to it.
WDW.tempoPlace = function (place) {
  if (!place) return { fight, first, wanted, chosen: chosen === RAID || graded.some((r) => chosen.startsWith(WDW.displayName(r.who) + ' ')) ? chosen : '' };
  if (WDW.nothingIn(shown)) return;
  ({ fight, first, wanted, chosen } = place);
  draw();
  toPicked();
};

// The same for an address: { pull, who }, `who` with the sheet they are graded by, as `Name.sheet`.
const RAIDER = /^(.*)\.(\w+)$/;
WDW.tempoHere = function () {
  if (!shown || WDW.nothingIn(shown)) return {};
  const one = fight >= 0 ? chosen : wanted, i = fight >= 0 ? fight : first;
  return { pull: shown.pulls[i], who: one === RAID || !one ? one : one.replace(/ (\w+)$/, '.$1') };
};
// One raider's report on one fight, if that is what is open.
WDW.tempoOne = () => (shown && !WDW.nothingIn(shown) && fight >= 0 && chosen && chosen !== RAID ? WDW.tempoHere() : {});
WDW.tempoGo = function (boss, who) {
  if (!shown || WDW.nothingIn(shown)) return;
  const i = WDW.pullAt(shown.pulls, boss), one = who.replace(RAIDER, '$1 $2');
  WDW.tempoPlace(i >= 0 && who ? { fight: i, first: -1, wanted: '', chosen: one } : { fight: -1, first: i, wanted: one, chosen: one || chosen });
};
// One raider's report without the rest of the page, for the end of a fight in game/ (game/ending.js):
// { look, sheet, grade, parts: what raiderFight draws, pace: damage a second }. `kit` is what they are asked for, `wide` how many pixels long the bars are.
// What each press did, written beside it where there is room before the next one.
function numbered(parts) {
  const from = (e) => parseFloat((/([\d.]+)%/.exec(e.style.left) || [0, 0])[1]) / 100 * railWidth();
  for (const box of new Set(parts.flatMap((p) => [...p.querySelectorAll('.track > [data-did]')].map((e) => e.parentNode)))) {
    const all = [...box.children].filter((e) => e.matches('.press, .mark-at, .hit, .block, .count, .owner')).map((e) => [from(e), e]).sort((a, b) => a[0] - b[0]);
    all.forEach(([x, e], i) => {
      if (!e.dataset.did) return;
      const text = whole(+e.dataset.did), next = all.slice(i + 1).find(([y]) => y > x + 1), room = (next ? next[0] : railWidth()) - x - (e.matches('.block') ? parseFloat(e.style.width) || 30 : e.matches('.iconed') ? 30 : 6);
      if (room >= text.length * 7 + 5) e.append(el('b', 'did', text));
    });
  }
}
WDW.raiderReport = function (result, who, kit, wide) {
  const { detail } = result.pulls[0], sheet = WDW.sheetsFor(result.classes[who], result.specs[who])[0];
  WDW.lend(result); shown = result; fight = 0; unread = new Set(); kits = { [who]: kit }; rail = wide; played = new Map([[who, result.specs[who]]]);
  WDW.markCuts(result.pulls);
  const grade = WDW.grade(sheet, detail, who, kit), parts = raiderFight({ who, sheet, pulls: [grade] }, 0);
  numbered(parts);
  return { look: WDW.look(detail, who), sheet, grade, parts, pace: pace(detail, who) };
};
// Everyone's grade in one pull: [{ name, className, letter, score, who }], `who` as above. No pull of a reset boss has any.
WDW.pullGrades = function (pull) {
  const i = shown ? shown.pulls.indexOf(pull) : -1;
  return i < 0 ? [] : graded.filter((r) => r.pulls[i]).sort((a, b) => b.pulls[i].seconds - a.pulls[i].seconds)
    .map((r) => ({ name: WDW.displayName(r.who), className: r.sheet.className, letter: r.pulls[i].letter, score: r.pulls[i].score, who: idOf(r).replace(/ (\w+)$/, '.$1') }));
};

WDW.showTempo = function (all) {
  const result = WDW.fightsOnly(all);
  shown = result;
  wanted = '';
  unread = new Set(WDW.lacking(all).flatMap((r) => r.spells || []));
  first = fight = -1;
  const nothing = WDW.nothingIn(result);
  if (nothing) { graded = []; $('fight-picks').replaceChildren(); $('tempo').replaceChildren(el('p', 'note', nothing)); return; }
  kits = WDW.kits(result.pulls);
  WDW.markCuts(result.pulls);
  WDW.ownWindfury(result);
  graded = WDW.gradedRaiders(result);
  draw();
};
})(globalThis.WDW = globalThis.WDW || {});

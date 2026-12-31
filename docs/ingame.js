// The Tempo tab's grades, the Enchants tab and the Stats tab as text for the addon, which only
// shows them (FightReports.lua takes them apart). Added to a raid's import text as it is
// exported, so a raid kept in the browser or a saved file goes out graded as the page grades
// it now.
//
// In the import text, after a raid's own lines:
//   G version time            when it was exported, in seconds
//   H part packed             a part: f the fights, e the enchants, s the stats
//   H g number packed         the grades of the raider with that number on the N line
// Each part is packed by itself, because the addon saves and sends it as it is and opens it
// only to show it. Grades are apart for each raider so that everyone can be sent just their
// own. A part is lines with a tab between fields:
//   f   F encounter time boss kill seconds left    `left`: the boss's health at a wipe, in percent
//   e   S slot name slot name ...
//       R raider enchanted able
//       C column state text item quality item-name enchant effect line line ...
//                                       column: which of S's names. state: best, weak, bare, free.
//                                       A line is what the page's tooltip adds.
//   s   K class raider raider ...
//       T title
//       L name icon                     icon: s123 a spell's, i123 an item's, or empty
//       V column text share best more   share: 0 to 100, or empty for no bar
//   g   S title role score letter       a spec they played
//       F fight score letter ready soaked   fight: its place in part f
//       X points text                   what to fix first
//       M name value points of          a part of the grade: points of so many
(function (WDW) {
'use strict';

const VERSION = 1;
// One line, whatever is in the fields. Trailing empty ones go.
const line = (...fields) => fields.map((f) => String(f ?? '').replace(/[\x00-\x1f]+/g, ' ')).join('\t').replace(/\t+$/, '');
const tenth = (n) => Math.round(n * 10) / 10;

function fights(result) {
  return result.pulls.map((p) => {
    const boss = p.detail && WDW.bossesOf(p.detail)[0];
    return line('F', p.enc, p.at, p.boss, p.kill ? 1 : 0, p.detail ? Math.round(p.detail.seconds) : '', !p.kill && boss && boss.hp.length ? Math.round(boss.hp.at(-1)[1] * 100) : '');
  });
}

function enchants(result) {
  const pulls = result.pulls.filter((p) => p.detail), raiders = WDW.enchantsOf(result, pulls).sort(WDW.mostToFix);
  if (!raiders.length) return [];
  const slots = WDW.slotsShown(raiders), itemName = (o) => (o.item ? o.item.name : 'an unknown item');
  return [line('S', ...slots.map(([, name]) => name)), ...raiders.flatMap((r) => [line('R', r.who, r.able - r.bare, r.able), ...slots.flatMap(([, , i], column) => {
    const s = r.slots[i], worn = pulls.filter((p) => p.detail.gear[r.who]).length;
    if (!s || (s.state === 'free' && !s.others.some((o) => o.enchant))) return [];
    const on = s.enchant ? WDW.enchantNamed(s.enchant, s.place) : null, better = s.better ? WDW.enchantNamed(s.better, s.place) : null;
    return [line('C', column + 1, s.state, on ? on.short : s.state === 'free' ? '-' : 'None', s.id, s.item ? s.item.quality : 1, itemName(s), on ? on.name : 'No enchant', on ? on.full : '',
      ...(better ? [`${s.state === 'bare' ? 'Could have' : 'Better:'} ${better.name}${better.full ? ` (${better.full})` : ''}`] : []),
      ...s.others.map((o) => `${o.enchant ? WDW.enchantNamed(o.enchant, o.place).name : 'No enchant'} on ${itemName(o)}, worn at ${o.pulls} of ${worn} pulls`))];
  })])];
}

// Without the grades, which not everybody gets to see.
function stats(result) {
  return WDW.statsFor(result).flatMap(({ className, people, groups }) => [line('K', className, ...people), ...groups.flatMap(({ title, rows }) => {
    const shown = rows.filter((r) => r.name !== 'Grade');
    return shown.length ? [line('T', title), ...shown.flatMap((r) => [line('L', r.name, r.spell ? 's' + r.spell : r.item ? 'i' + r.item : ''),
      ...r.cells.flatMap((c, i) => (c ? [line('V', i + 1, c.text, c.share === null ? '' : Math.round(c.share * 100), c.best ? 1 : '', c.more)] : []))])] : [];
  })]);
}

function grades(result) {
  const all = new Map();
  for (const r of WDW.gradedRaiders(result)) {
    const lines = [line('S', r.sheet.title, r.sheet.role, tenth(r.score), r.letter)];
    r.pulls.forEach((g, i) => {
      if (!g) return;
      lines.push(line('F', i + 1, tenth(g.score), g.letter, tenth(g.ready || 0), tenth(g.soaked || 0)));
      for (const m of WDW.fixes(g, 3)) lines.push(line('X', Math.round(m.lost), m.fix(m)));
      for (const m of g.marks) lines.push(line('M', m.name, m.show(m.value), tenth(m.of - m.lost), tenth(m.of)));
    });
    all.set(r.who, [...(all.get(r.who) || []), ...lines]);
  }
  return all;
}

// `text`, one raid's import text, with what the other tabs say of `result` added. As it was if
// there are no fights to tell of, or they can't be read.
WDW.withReport = async function (text, all) {
  const result = WDW.fightsOnly(all);
  if (!text || !result.pulls.some((p) => p.detail)) return text;
  WDW.markCuts(result.pulls);
  WDW.ownWindfury(result);
  const lines = (await WDW.decodeLines(text)).split('\n'), at = lines.findIndex((l) => l.startsWith('N\t')), names = lines[at].split('\t').slice(1);
  if (lines.pop() !== 'END' || lines.filter((l) => l.startsWith('R\t')).length !== 1) return text;
  const number = (who) => { if (!names.includes(who)) names.push(who); return names.indexOf(who) + 1; };
  lines.push(line('G', VERSION, Math.floor(Date.now() / 1000)));
  for (const [part, own] of [['f', fights], ['e', enchants], ['s', stats]]) {
    const inside = own(result);
    if (inside.length) lines.push(line('H', part, await WDW.packText(inside.join('\n'))));
  }
  for (const [who, inside] of grades(result)) lines.push(line('H', 'g', number(who), await WDW.packText(inside.join('\n'))));
  lines[at] = ['N', ...names].join('\t');
  return WDW.encodeLines([...lines, 'END'].join('\n'));
};
})(globalThis.WDW = globalThis.WDW || {});

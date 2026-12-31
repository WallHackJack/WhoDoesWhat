// The Spell Ranks tab: who pressed something at a lower rank than they could have, and which
// ranks. Every rank has its own number in the log and a pull keeps the number of every press,
// so raids read before this tab was there have it too. The ranks are ranks-data.js's.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id);
const { el } = WDW;

// A lower rank of these saves mana, so healers choose one for how much healing is needed.
const HEALS = /^(?:Lesser Heal|Heal|Greater Heal|Flash Heal|Renew|Prayer of Healing|Prayer of Mending|Penance|Holy Nova|Power Word: Shield|Desperate Prayer|Healing Touch|Regrowth|Rejuvenation|Wild Growth|Tranquility|Holy Light|Flash of Light|Holy Shock|Light's Vigil|Healing Wave|Lesser Healing Wave|Chain Heal|Riptide|Healing Stream Totem|Mend Pet|Health Funnel)$/;
// What stays on people. Mostly cast before the fight, so these go by who had them, not by presses.
const BUFFS = /^(?:Mark of the Wild|Gift of the Wild|Thorns|Power Word: Fortitude|Prayer of Fortitude|Divine Spirit|Shadow Protection|Inner Fire|Arcane Intellect|Mage Armor|Ice Armor|Frost Armor|Demon Armor|Demon Skin|Battle Shout|Trueshot Aura|Aspect of the Hawk|Aspect of the Wild|(?:Greater )?Blessing of (?:Might|Wisdom)|(?:Devotion|Retribution|Fire Resistance|Frost Resistance|Shadow Resistance) Aura|Lightning Shield)$/;
// Never better for being low.
const NEVER_LOW = /^Rebirth$/;
// Nobody forgets to train something for thirty levels: a rank this old is on the bar for its slow,
// its interrupt or its price.
const OLD = 30;
const TOP_LEVEL = 60, GROWN = 50;

const byNumber = {};
function rankOf(className, spell) {
  const all = byNumber[className] = byNumber[className] || new Map(Object.entries(WDW.RANKS[className] || {}).flatMap(([name, ranks]) => ranks.flatMap(([rank, level, grows, book, ...ids]) => ids.map((id) => [id, { name, rank, level, grows, book }]))));
  return all.get(spell);
}
// The highest rank a trainer has for them. One out of a book is never asked for, but counts as the top for whoever has it.
const topOf = (className, name, level) => WDW.RANKS[className][name].filter((r) => !r[3] && r[1] <= level).at(-1);

// The share of a priest's bonus healing a low rank still gets at level 60, as measured from
// logs by the wowsims/forever simulator (its EV-0243). Not known for other healers.
const bonusShare = (grows) => (grows ? Math.max(0.1, Math.min(1, (32 + grows - TOP_LEVEL) / 20)) : 1);

// Every raider's lower ranks over these pulls: [{ who, all: [{ name, state, heal, buff, top, times, low, ranks: [{ rank, level, grows, times }] }] }].
// `state`: 'bare' never at the top rank, 'weak' at times lower, 'free' most likely chosen, healing too.
// `times` are presses, or for a buff how many raiders had it.
WDW.lowRanksOf = (result, pulls) => WDW.lowRanksIn(WDW.ranksSeen(result, pulls), result.classes);

// Every rank they used, the top ones too: { [who]: { [spell]: [{ rank, level, grows, book, times, on }] } }, `on`
// being the raiders who had a buff. Plain enough to keep, for the guild's week (week.js).
WDW.ranksSeen = function (result, pulls) {
  const found = {};
  const add = (who, spell, one) => {
    const r = rankOf(result.classes[who], spell);
    if (!r || (one !== undefined) !== BUFFS.test(r.name)) return;
    const mine = found[who] = found[who] || {}, ranks = mine[r.name] = mine[r.name] || new Map(), known = ranks.get(r.rank) || { ...r, times: 0, on: new Set() };
    ranks.set(r.rank, known);
    if (one === undefined) known.times++; else known.times = known.on.add(one).size;
  };
  for (const { detail } of pulls) {
    const by = {};
    for (const c of detail.casts) if (result.classes[c.who]) (by[c.who] = by[c.who] || []).push(c);
    for (const who in by) for (const c of WDW.pressed(by[who].sort((a, b) => a.t - b.t), (c) => detail.spells[c.spell])) add(who, c.spell);
    for (const a of detail.auras) if (result.classes[a.by] && result.classes[a.on]) add(a.by, a.spell, a.on);
  }
  for (const mine of Object.values(found)) for (const name in mine) mine[name] = [...mine[name].values()].map(({ rank, level, grows, book, times, on }) => ({ rank, level, grows, book, times, on: [...on] }));
  return found;
};
WDW.lowRanksIn = function (found, classes) {
  return Object.keys(found).map((who) => {
    const mine = found[who], highest = Math.max(...Object.values(mine).flatMap((ranks) => ranks.map((r) => r.level)));
    // The log doesn't say what level anyone is. Someone still on the way up isn't asked for more than they have shown.
    const level = highest >= GROWN ? TOP_LEVEL : highest;
    const all = Object.entries(mine).map(([name, seen]) => {
      const [top, topLevel] = topOf(classes[who], name, level) || [0], ranks = [...seen].sort((a, b) => b.rank - a.rank), low = ranks.filter((r) => r.rank < top);
      if (!low.length) return null;
      const heal = HEALS.test(name), buff = BUFFS.test(name), sum = (list) => list.reduce((n, r) => n + r.times, 0);
      const chosen = heal || (!buff && !NEVER_LOW.test(name) && topLevel > OLD && low.every((r) => r.level < OLD));
      return { name, heal, buff, top, topLevel, ranks, low, times: sum(ranks), lower: sum(low), state: chosen ? 'free' : low.length === ranks.length ? 'bare' : 'weak' };
    }).filter(Boolean);
    const order = ['bare', 'weak', 'free'];
    all.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || b.lower - a.lower);
    return { who, all };
  });
};

const times = (n, one) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`;
function chip(s) {
  const what = s.buff ? 'raider' : 'cast', every = s.low.length === s.ranks.length;
  const box = el('span', 'enchant ' + s.state, WDW.spellPicture(s.name, 18), `${s.name} ${s.low.map((r) => r.rank).join(', ')}`, el('small', '', s.buff ? `on ${s.lower}` : every ? `all ${s.lower}` : `${s.lower} of ${s.times}`));
  const why = s.heal ? (every ? 'Never cast at the top rank here. Healers often pick a lower one to save mana.' : 'Healers often pick a lower rank to save mana.')
    : s.state === 'free' ? 'A rank this low is most likely picked on purpose.'
    : s.state === 'bare' ? 'Never at the top rank here. It may not be trained yet, or an old button is still on the bar.'
    : 'Both ranks were used, so an old button may still be on a bar.';
  const lines = [...(s.ranks[0].rank < s.top ? [`Rank ${s.top}, level ${s.topLevel}: never`] : []),
    ...s.ranks.map((r) => { const share = s.heal ? bonusShare(r.grows) : 1; return `Rank ${r.rank}, level ${r.level}: ${s.buff ? 'on ' : ''}${times(r.times, what)}${share < 1 ? `, gets ${Math.round(share * 100)}% of bonus healing` : ''}`; }), ...(s.more || [])];
  WDW.tip(box, { name: s.name, line: [...lines, why].join('. '), draw: () => [...lines.map((l) => el('p', '', l)), el('p', '', why)] });
  return box;
}

WDW.showRanks = function (all) {
  const result = WDW.fightsOnly(all), nothing = WDW.nothingIn(result), panel = $('ranks');
  if (nothing) { panel.replaceChildren(el('p', 'note', nothing)); return; }
  panel.replaceChildren(...WDW.rankTable(WDW.lowRanksOf(result, result.pulls.filter((p) => p.detail)), (r) => WDW.raiderLabel(r.who)));
};

// The table with its key, then who had only top ranks. `nameOf(raider)` is how a raider is shown. A spell's
// `more` are lines for its tooltip. The guild's week (week.js) has it too.
WDW.rankTable = function (raiders, nameOf) {
  const count = (r, state) => r.all.filter((s) => s.state === state).length;
  const low = raiders.filter((r) => r.all.length).sort((a, b) => count(b, 'bare') - count(a, 'bare') || count(b, 'weak') - count(a, 'weak') || b.all.length - a.all.length || WDW.displayName(a.who).localeCompare(WDW.displayName(b.who)));
  const best = raiders.filter((r) => !r.all.length).sort((a, b) => WDW.displayName(a.who).localeCompare(WDW.displayName(b.who)));
  const key = (state, text, says) => el('li', '', el('span', 'enchant ' + state, text), says);
  const heading = (name) => { const th = el('th', '', name); th.scope = 'col'; return th; };
  const chips = (list) => el('td', '', el('div', 'rank-chips', ...list.map(chip)));
  const parts = [['Damage, buffs and others', false], ['Healing', true]].filter(([, heal]) => low.some((r) => r.all.some((s) => s.heal === heal)));
  const rows = low.map((r) => {
    const name = el('th', '', nameOf(r));
    name.scope = 'row';
    return el('tr', '', name, ...parts.map(([, heal]) => chips(r.all.filter((s) => s.heal === heal))));
  });
  return [
    ...(low.length ? [el('ul', 'enchant-key', key('bare', 'Red', 'Never at the top rank'), key('weak', 'Yellow', 'Sometimes at a lower rank'), key('free', 'Grey', 'Likely on purpose, like healing')),
      el('div', 'enchant-table rank-table', el('table', '', el('thead', '', el('tr', '', el('td'), ...parts.map(([name]) => heading(name)))), el('tbody', '', ...rows)))] : []),
    ...(best.length ? [el('div', 'rank-best', el('h3', '', low.length ? 'Only top ranks' : 'Everyone used only top ranks'), el('div', '', ...best.map(nameOf)))] : []),
    el('p', 'note', 'From boss fights only. Ranks that only a book teaches are never asked for.')];
};
})(globalThis.WDW = globalThis.WDW || {});

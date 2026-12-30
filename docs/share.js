// Raids packed into the page's own address, after the #. The page made such links until
// Dec 30, 2026, and still opens them. One holds the finished result and what each item cost, and
// nothing about how it was read: no log, report, client ID or sign-in.
//
// Bytes, deflated, then in base64 as addresses spell it:
//   2, flags (1 = read from Warcraft Logs), start, zone
//   raiders: count, then name and class number
//   items: count, then spell (from the one before) and copper + 1, 0 if unknown
//   bosses: count, then names
//   pulls: count, then boss * 2 + kill
//   a count for each item, raider and fight in turn, between pulls coming last
//   an encounter id for each boss
//   a spec for each raider, by its place in CLASSES' list, 0 for none
//   what deaths took: how many entries, then fight (between pulls last), raider, item, count
//   flasks brought in half used: how many, then raider, spell, seconds each ran in the raid
// Older links stop before one of those last four.
// where numbers are 7 bits a byte, low ones first, and text is its length, then UTF-8.
(function (WDW) {
'use strict';

const VERSION = 2, MOST = 5000;
const CLASSES = ['', 'Warrior', 'Paladin', 'Hunter', 'Rogue', 'Priest', 'Shaman', 'Mage', 'Warlock', 'Druid'];

const through = WDW.through = async (bytes, stream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

WDW.unpackResult = async function (packed) {
  const bytes = await through(Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
    new DecompressionStream('deflate-raw'));
  let at = 0;
  const byte = () => { if (at >= bytes.length) throw new Error('cut short'); return bytes[at++]; };
  const number = () => { let n = 0, unit = 1, b; do { b = byte(); n += b % 128 * unit; unit *= 128; } while (b > 127); return n; };
  const count = () => { const n = number(); if (n > MOST) throw new Error('too many'); return n; };
  const text = () => { const n = count(); at += n; return new TextDecoder().decode(bytes.subarray(at - n, at)); };
  const list = (read) => Array.from({ length: count() }, read);
  if (number() !== VERSION) throw new Error('another version');
  const result = { wcl: number() === 1, at: number(), zone: text(), classes: {}, specs: {}, prices: {}, all: {}, trash: {}, trashLost: {} };
  const raiders = list(() => { const who = text(); result.classes[who] = CLASSES[number()] || ''; return who; });
  let spell = 0;
  const spells = list(() => {
    spell += number();
    const price = number();
    if (WDW.SPELLS[spell] && price) result.prices[WDW.SPELLS[spell][0]] = price - 1;
    return spell;
  });
  const bosses = list(text);
  result.pulls = list(() => { const n = number(); return { boss: bosses[n >> 1] || '', kill: n % 2 === 1, uses: {}, lost: {} }; });
  const add = (into, who, id, n) => { into[who] = into[who] || {}; into[who][id] = (into[who][id] || 0) + n; };
  for (const id of spells) for (const who of raiders) for (const uses of [...result.pulls.map((p) => p.uses), result.trash]) {
    const n = number();
    if (!n || !WDW.SPELLS[id]) continue;
    add(uses, who, id, n);
    add(result.all, who, id, n);
  }
  if (at < bytes.length) {
    const encs = new Map(bosses.map((boss) => [boss, number()]));
    for (const p of result.pulls) p.enc = encs.get(p.boss);
  }
  if (at < bytes.length) {
    for (const who of raiders) {
      const spec = Object.keys((WDW.CLASSES[result.classes[who]] || { specs: {} }).specs)[number() - 1];
      if (spec) result.specs[who] = spec;
    }
    for (let n = count(); n > 0; n--) {
      const [i, who, id, times] = [number(), raiders[number()], number(), number()];
      const uses = i < result.pulls.length ? result.pulls[i].lost : result.trashLost;
      if (who !== undefined && WDW.SPELLS[id]) add(uses, who, id, times);
    }
    for (let n = count(); n > 0; n--) {
      const id = number(), price = number();
      if (WDW.SPELLS[id] && price) result.prices[WDW.SPELLS[id][0]] = price - 1;
    }
  }
  if (at < bytes.length) {
    result.carried = {};
    for (let n = count(); n > 0; n--) {
      const [who, id, seconds] = [raiders[number()], number(), number()];
      if (who !== undefined && WDW.SPELLS[id] && seconds < WDW.FLASK_SECONDS) (result.carried[who] = result.carried[who] || {})[id] = seconds;
    }
  }
  return result;
};
})(globalThis.WDW = globalThis.WDW || {});

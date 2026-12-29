// A raid packed into the page's own address, after the #, which browsers never send
// anywhere. It holds the finished result and what each item cost, and nothing about
// how it was read: no log, report, client ID or sign-in.
//
// Bytes, deflated, then in base64 as addresses spell it:
//   2, flags (1 = read from Warcraft Logs), start, zone
//   raiders: count, then name and class number
//   items: count, then spell (from the one before) and copper + 1, 0 if unknown
//   bosses: count, then names
//   pulls: count, then boss * 2 + kill
//   a count for each item, raider and fight in turn, between pulls coming last
//   an encounter id for each boss, which the first links lack
// where numbers are 7 bits a byte, low ones first, and text is its length, then UTF-8.
(function (WDW) {
'use strict';

const VERSION = 2, MOST = 5000;
const CLASSES = ['', 'Warrior', 'Paladin', 'Hunter', 'Rogue', 'Priest', 'Shaman', 'Mage', 'Warlock', 'Druid'];

const through = async (bytes, stream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

WDW.packResult = async function (result) {
  const out = [];
  const number = (n) => { while (n > 127) { out.push(n % 128 | 128); n = Math.floor(n / 128); } out.push(n); };
  const text = (s) => { const b = new TextEncoder().encode(s); number(b.length); out.push(...b); };
  const raiders = Object.keys(result.all);
  const spells = [...new Set(raiders.flatMap((who) => Object.keys(result.all[who]).map(Number)))].sort((a, b) => a - b);
  const bosses = [...new Set(result.pulls.map((p) => p.boss))];
  number(VERSION);
  number(result.wcl ? 1 : 0);
  number(Math.floor(result.at));
  text(result.zone);
  number(raiders.length);
  for (const who of raiders) {
    text(WDW.displayName(who));
    number(Math.max(0, CLASSES.indexOf(result.classes[who] || '')));
  }
  number(spells.length);
  spells.forEach((spell, i) => {
    const price = WDW.priceOf(WDW.SPELLS[spell][0], result.prices);
    number(spell - (spells[i - 1] || 0));
    number(price === undefined ? 0 : price + 1);
  });
  number(bosses.length);
  bosses.forEach(text);
  number(result.pulls.length);
  for (const p of result.pulls) number(bosses.indexOf(p.boss) * 2 + (p.kill ? 1 : 0));
  for (const spell of spells) for (const who of raiders) {
    for (const uses of [...result.pulls.map((p) => p.uses), result.trash]) number((uses[who] || {})[spell] || 0);
  }
  for (const boss of bosses) number(result.pulls.find((p) => p.boss === boss).enc || 0);
  const packed = await through(new Uint8Array(out), new CompressionStream('deflate-raw'));
  return btoa(String.fromCharCode(...packed)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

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
  const result = { wcl: number() === 1, at: number(), zone: text(), classes: {}, prices: {}, all: {}, trash: {} };
  const raiders = list(() => { const who = text(); result.classes[who] = CLASSES[number()] || ''; return who; });
  let spell = 0;
  const spells = list(() => {
    spell += number();
    const price = number();
    if (WDW.SPELLS[spell] && price) result.prices[WDW.SPELLS[spell][0]] = price - 1;
    return spell;
  });
  const bosses = list(text);
  result.pulls = list(() => { const n = number(); return { boss: bosses[n >> 1] || '', kill: n % 2 === 1, uses: {} }; });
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
  return result;
};
})(globalThis.WDW = globalThis.WDW || {});

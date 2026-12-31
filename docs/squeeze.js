// Raids packed far tighter than deflate does it, for the files people send around (save.js).
// `WDW.squeeze(value)` takes anything JSON can hold and gives bytes, and `WDW.unsqueeze(bytes)`
// gives back exactly that, number for number.
//
// The value is walked piece by piece. Every piece is told apart by where it stands (its `spot`:
// the same place in every pull, cast or buff), and coded bit by bit with an arithmetic coder.
// How likely each bit is comes from several guesses, each from what followed the same
// surroundings before, weighed by how well each has done. Both ways learn from the same pieces in
// the same order, so nothing of what they learned has to go along. Browsers don't agree on the last
// digit of Math.exp and Math.log, so only sums, products and quotients are used: those they do agree on.
//
// CHANGING ANYTHING HERE makes files already sent around unreadable. Give a changed way of
// packing another mark in save.js, and keep this one to read the old ones.
//
// Also runs as a worker (`WDW.squeezing`), which is why nothing here touches the page.
(function (WDW) {
'use strict';

const SIZE = 22, GUESSES = 7, STEPS = 4096;

// exp(x) and the odds of a chance, by plain arithmetic.
const exp = (x) => { let sum = 1, term = 1; const y = x / 1024; for (let i = 1; i < 12; i++) sum += term *= y / i; for (let i = 0; i < 10; i++) sum *= sum; return sum; };
const chanceOf = new Float64Array(STEPS + 1), oddsOf = new Float64Array(STEPS + 1);
for (let i = 0; i <= STEPS; i++) chanceOf[i] = 1 / (1 + exp(-(i - STEPS / 2) / (STEPS / 24)));
for (let i = 1, at = 0; i < STEPS; i++) {
  while (chanceOf[at + 1] < i / STEPS) at++;
  oddsOf[i] = (at + (i / STEPS - chanceOf[at]) / (chanceOf[at + 1] - chanceOf[at]) - STEPS / 2) / (STEPS / 24);
}
oddsOf[0] = oddsOf[1];
oddsOf[STEPS] = oddsOf[STEPS - 1];
const PACE = new Float64Array(256), TRUST = new Float64Array(256);
for (let n = 0; n < 256; n++) {
  PACE[n] = Math.max(1 / (n + 1.6), 1 / 90);
  TRUST[n] = n === 0 ? 0 : n > 12 ? 1.15 : 0.35 + n * 0.065;
}

// Codes bits into bytes, or back out of `from` if it is given: `bit(b)` returns the bit either way.
class Bits {
  constructor(from) {
    this.from = from;
    this.at = 0;
    this.out = from ? null : new Uint8Array(1 << 16);
    this.low = 0;
    this.high = 0xffffffff;
    this.read = 0;
    if (from) for (let i = 0; i < 4; i++) this.read = this.read * 256 + this.next();
    this.chances = new Float32Array(1 << SIZE).fill(0.5);
    this.seen = new Uint8Array(1 << SIZE);
    this.weights = new Map();
    this.around = new Int32Array(GUESSES);
    this.slots = new Int32Array(GUESSES);
    this.odds = new Float64Array(GUESSES);
  }
  next() { return this.at < this.from.length ? this.from[this.at++] : (this.at++, 0); }
  put(byte) {
    if (this.at === this.out.length) { const more = new Uint8Array(this.at * 2); more.set(this.out); this.out = more; }
    this.out[this.at++] = byte;
  }
  // Which weights count for what comes now.
  weighing(key) {
    let mine = this.weights.get(key);
    if (!mine) this.weights.set(key, mine = new Float64Array(GUESSES).fill(0.3));
    this.mine = mine;
  }
  // `node`: which question about the piece this bit answers.
  bit(b, node) {
    const { slots, odds, around, chances, seen, mine } = this;
    let sum = 0;
    for (let i = 0; i < GUESSES; i++) {
      let h = Math.imul(around[i] ^ Math.imul(node + 1, 0x2545f491), 0x9e3779b1);
      h = (h ^ (h >>> 15)) >>> (32 - SIZE);
      slots[i] = h;
      const p = chances[h] * STEPS, whole = p | 0;
      sum += (odds[i] = (oddsOf[whole] + (oddsOf[whole + 1] - oddsOf[whole]) * (p - whole)) * TRUST[seen[h]]) * mine[i];
    }
    const x = sum > 11.9 ? 11.9 : sum < -11.9 ? -11.9 : sum, place = (x + 12) * (STEPS / 24), whole = place | 0;
    const chance = chanceOf[whole] + (chanceOf[whole + 1] - chanceOf[whole]) * (place - whole);
    const part = Math.min(65500, Math.max(36, Math.floor(chance * 65536)));
    const middle = this.low + Math.floor((this.high - this.low) * part / 65536);
    if (this.from) b = this.read <= middle ? 1 : 0;
    if (b) this.high = middle; else this.low = middle + 1;
    while (((this.low ^ this.high) >>> 24) === 0) {
      if (this.from) this.read = ((this.read << 8) | this.next()) >>> 0; else this.put(this.high >>> 24);
      this.low = (this.low << 8) >>> 0;
      this.high = ((this.high << 8) | 255) >>> 0;
    }
    const off = (b - chance) * 0.02;
    for (let i = 0; i < GUESSES; i++) {
      const h = slots[i], n = seen[h];
      mine[i] += off * odds[i];
      chances[h] += (b - chances[h]) * PACE[n];
      if (n < 255) seen[h] = n + 1;
    }
    return b;
  }
  // `count` bits of `value`, the highest first, each known by those before it.
  bits(value, count, node) {
    let got = 1;
    for (let i = count - 1; i >= 0; i--) got = got * 2 + this.bit((value >>> i) & 1, node * 4099 + got);
    return got - (1 << count);
  }
  // A whole number from 0 up to 2^52: how many bits it has, and then those, of which only the first few are worth guessing.
  whole(value, node) {
    let size = 0;
    if (!this.from) for (let v = value; v >= 1; v = Math.floor(v / 2)) size++;
    size = this.bits(size, 6, node);
    if (size < 2) return size;
    let got = 1;
    for (let i = size - 2, k = 0; i >= 0; i--, k++) {
      const b = this.from ? 0 : Math.floor(value / 2 ** i) % 2;
      got = got * 2 + this.bit(b, k < 11 ? (node + 1) * 65537 + size * 8191 + got : 77777 + i);
    }
    return got;
  }
  done() {
    if (this.from) return null;
    for (let i = 0, v = this.high; i < 4; i++) { this.put(v >>> 24); v = (v << 8) >>> 0; }
    return this.out.slice(0, this.at);
  }
}

// What a piece is. The numbers past TEXT are by how they are written down.
const NULL = 0, FALSE = 1, TRUE = 2, OBJECT = 3, ARRAY = 4, TEXT = 5, WHOLE = 6, MINUS = 7, HUNDREDTHS = 8, THOUSANDTHS = 9,
  CLOCK = 10, CLOCK_UP = 11, CLOCK_DOWN = 12, SHARE = 13, GRID = 14, RAW = 15, DATE = 16;
// Times in a log are thousandths of a second since 1970, but in numbers that fine only to TICK
// there. A time since the pull is one of those less another.
const TICK = 2 ** -22, LONG_AGO = 1e9;
const mix = (a, b) => { const h = Math.imul(a ^ Math.imul(b, 0x85ebca6b), 0xc2b2ae35); return h ^ (h >>> 13); };

class Walk {
  constructor(from) {
    this.back = !!from;
    this.bits = new Bits(from);
    this.spots = [];
    this.texts = [];
    this.numbers = new Map();
    this.shapes = new Map();
    this.start = 0;
    this.most = 1;
    this.before = this.before2 = this.time = this.time2 = this.symbol = 0;
    this.top = this.spot();
    this.raw = new DataView(new ArrayBuffer(8));
  }
  spot() {
    const spot = { id: this.spots.length + 1, under: new Map(), kind: 0, last: 0, last2: 0, whole: 0, cents: 0, time: 0, costs: [4, 4, 4], texts: null, known: null, by: new Map(), rule: 0, all: null, parts: null };
    this.spots.push(spot);
    return spot;
  }
  below(spot, key) {
    let next = spot.under.get(key);
    if (!next) {
      spot.under.set(key, next = this.spot());
      if (!this.back) next.all = this.partsOf(spot).get(key);
    }
    return next;
  }
  // Everything that will come at the spots under this one, for the rules about those.
  partsOf(spot) {
    if (spot.parts) return spot.parts;
    const parts = spot.parts = new Map(), add = (key, v) => { const there = parts.get(key); if (there) there.push(v); else parts.set(key, [v]); };
    for (const v of spot.all) {
      if (Array.isArray(v)) v.forEach((x, i) => add(spot.rule & 2 ? i : -1, x));
      else if (v && typeof v === 'object') for (const key of Object.keys(v)) if (spot.rule & 4) { add(-1, v[key]); add(-2, key); } else add(key, v[key]);
    }
    return parts;
  }
  // The surroundings the guesses go by. `mine`: what the thing it is in is about.
  look(spot, stage, mine) {
    const { around } = this.bits, base = mix(spot.id * 16 + stage, 0x1234567);
    around[0] = base;
    around[1] = mix(base + 1, spot.last);
    around[2] = mix(mix(base + 2, spot.last), spot.last2);
    around[3] = mix(base + 3, this.before);
    around[4] = mix(mix(base + 4, this.before), this.before2);
    around[5] = mix(base + 5, mine);
    around[6] = mix(mix(base + 6, spot.by.get(mine) | 0), mine);
    this.bits.weighing(spot.id * 16 + stage);
  }
  was(spot, value, mine) {
    spot.last2 = spot.last;
    spot.last = value | 0;
    spot.by.set(mine, value | 0);
    this.before2 = this.before;
    this.before = value | 0;
  }
  // Number `index` in a list that grows: `size` stands for a new one.
  pick(spot, stage, index, size, mine) {
    this.look(spot, stage, mine);
    return this.bits.bits(index, 32 - Math.clz32(size), 3);
  }
  text(spot, text, mine) {
    const here = spot.texts || (spot.texts = []), known = spot.known || (spot.known = new Map());
    let at = this.back ? 0 : known.get(text) ?? here.length;
    at = this.pick(spot, 1, at, here.length, mine);
    if (at === here.length) {
      const numbers = this.numbers, all = this.texts;
      let number = this.back ? 0 : numbers.get(text) ?? all.length;
      number = this.pick(this.top, 2, number, all.length, 0);
      if (number === all.length) {
        text = this.spell(text);
        all.push(text);
        numbers.set(text, number);
      }
      text = all[number];
      here.push(text);
      known.set(text, at);
    }
    text = here[at];
    this.symbol = this.numbers.get(text) + 1;
    this.was(spot, this.symbol, mine);
    return text;
  }
  // The letters of one not seen before.
  spell(text) {
    const { bits } = this, bytes = this.back ? null : new TextEncoder().encode(text), out = [], { around } = bits;
    around.fill(7);
    bits.weighing(-1);
    const length = bits.whole(bytes ? bytes.length : 0, 1);
    let a = 0, b = 0, c = 0;
    bits.weighing(-2);
    for (let i = 0; i < length; i++) {
      around[0] = 11;
      around[1] = mix(12, a);
      around[2] = mix(13, a * 256 + b);
      around[3] = mix(14, (a * 256 + b) * 256 + c);
      around[4] = mix(15, i);
      around[5] = mix(16, length);
      around[6] = mix(17, (a >> 5) * 64 + (b >> 5) * 8 + (c >> 5));
      const byte = bits.bits(bytes ? bytes[i] : 0, 8, 5);
      out.push(byte);
      c = b; b = a; a = byte;
    }
    return bytes ? text : new TextDecoder().decode(new Uint8Array(out));
  }
  // `value` as the difference from whichever of `from` has lately been the nearest.
  near(spot, stage, value, from, mine) {
    const { costs } = spot;
    let best = 0;
    for (let i = 1; i < from.length; i++) if (costs[i] < costs[best]) best = i;
    const off = value - from[best], { bits } = this;
    this.look(spot, stage + best, mine);
    const under = bits.bit(off < 0 ? 1 : 0, 9), size = bits.whole(Math.abs(off), 20 + under);
    value = from[best] + (under ? -size : size);
    for (let i = 0; i < from.length; i++) {
      let far = Math.abs(value - from[i]), cost = 0;
      while (far >= 1) { far /= 2; cost++; }
      costs[i] += (cost - costs[i]) * 0.1;
    }
    return value;
  }
  // The start of a pull, to the thousandth, of which the times in it were taken.
  startOf(pull) {
    const times = ((pull.detail || {}).casts || []).map((c) => c && c.t).filter((t) => typeof t === 'number' && !Number.isInteger(t)).slice(0, 25);
    let best = 0, start = Math.round(pull.at * 1000) || 0;
    if (times.length) for (let i = -1000, base = start; i < 2000; i++) {
      const s = (base + i) / 1000;
      let n = 0;
      for (const t of times) if (Math.round((t + s) * 1000) / 1000 - s === t) n++;
      if (n > best) { best = n; start = base + i; }
    }
    return start;
  }
  kindOf(v) {
    if (v === null || v === undefined) return NULL;
    if (typeof v === 'boolean') return v ? TRUE : FALSE;
    if (typeof v === 'string') return TEXT;
    if (typeof v === 'object') return Array.isArray(v) ? ARRAY : OBJECT;
    if (!Number.isFinite(v)) return NULL;
    if (Object.is(v, -0)) return RAW;
    if (Number.isSafeInteger(v) && Math.abs(v) < LONG_AGO) return v < 0 ? MINUS : WHOLE;
    const thousand = Math.round(v * 1000), s = this.start / 1000, size = Math.abs(v);
    if (size >= LONG_AGO) return size < 1e11 && thousand / 1000 === v ? DATE : RAW;
    if (Math.round(v * 100) / 100 === v) return HUNDREDTHS;
    if (thousand / 1000 === v) return THOUSANDTHS;
    if (this.most > 1 && size < 10 && Math.round(v * this.most) / this.most === v) return SHARE;
    const then = (thousand + this.start) / 1000;
    if (then - s === v) return CLOCK;
    if (then + TICK - s === v) return CLOCK_UP;
    if (then - TICK - s === v) return CLOCK_DOWN;
    const ticks = v / TICK;
    return Number.isInteger(ticks) && Math.abs(ticks - Math.round(thousand / 1000 / TICK)) < 1000 ? GRID : RAW;
  }
  number(spot, kind, v, mine) {
    const { bits } = this;
    if (kind === WHOLE || kind === MINUS) {
      // One of a few numbers that keep coming back, or an amount: whoever packs it says which.
      if (spot.rule & 1) {
        const here = spot.whats || (spot.whats = []), known = spot.which || (spot.which = new Map());
        let at = this.back ? 0 : known.get(v) ?? here.length;
        at = this.pick(spot, 3, at, here.length, mine);
        if (at === here.length) {
          this.look(spot, 4, mine);
          if (!this.back) at = Math.abs(v);
          v = bits.whole(at, 30);
          if (kind === MINUS) v = -v;
          known.set(v, here.length);
          here.push(v);
        } else v = here[at];
        this.symbol = v;
      } else v = this.near(spot, 5, v, [spot.whole, 0], mine);
      spot.whole = v;
      this.was(spot, v, mine);
      return v;
    }
    if (kind === HUNDREDTHS) {
      const cents = this.near(spot, 7, Math.round(v * 100), [spot.cents, 0], mine);
      spot.cents = cents;
      this.was(spot, cents, mine);
      this.pass(spot, cents * 10);
      return cents / 100;
    }
    if (kind === SHARE) {
      const part = this.near(spot, 7, Math.round(v * this.most), [spot.whole, this.most], mine);
      spot.whole = part;
      this.was(spot, part, mine);
      return part / this.most;
    }
    if (kind === RAW) {
      this.look(spot, 9, mine);
      if (!this.back) this.raw.setFloat64(0, v);
      for (let i = 0; i < 8; i++) this.raw.setUint8(i, bits.bits(this.raw.getUint8(i), 8, 40 + i));
      this.was(spot, 0, mine);
      return this.raw.getFloat64(0);
    }
    const thousand = this.near(spot, 10, Math.round(v * 1000) - (kind === DATE ? this.start : 0), [spot.time, this.time, this.time2], mine);
    let got;
    if (kind === THOUSANDTHS) got = thousand / 1000;
    else if (kind === DATE) got = (thousand + this.start) / 1000;
    else if (kind === GRID) {
      const near = Math.round(thousand / 1000 / TICK);
      this.look(spot, 13, mine);
      const off = bits.whole(this.back ? 0 : v / TICK - near + 1000, 50);
      got = (near + off - 1000) * TICK;
    } else got = (thousand + this.start) / 1000 + (kind === CLOCK_UP ? TICK : kind === CLOCK_DOWN ? -TICK : 0) - this.start / 1000;
    this.was(spot, thousand - this.time, mine);
    this.pass(spot, thousand);
    return got;
  }
  pass(spot, time) {
    spot.time = time;
    this.time2 = this.time;
    this.time = time;
  }
  // Whether something holds about a spot, said once, when it is first come to.
  rule(spot, which, holds) {
    if (!(spot.rule & (which << 4))) {
      this.look(this.top, 14, 0);
      spot.rule |= which << 4 | (this.bits.bit(!this.back && holds() ? 1 : 0, which) ? which : 0);
    }
    return !!(spot.rule & which);
  }
  piece(spot, v, mine) {
    const { bits } = this;
    this.look(spot, 0, mine);
    bits.around[2] = mix(mix(spot.id, spot.kind), 99);
    const kind = spot.kind = bits.bits(this.back ? 0 : this.kindOf(v), 5, 1);
    if (kind === NULL) return null;
    if (kind <= TRUE) { this.was(spot, kind, mine); return kind === TRUE; }
    if (kind === TEXT) return this.text(spot, v, mine);
    if (kind > TEXT) {
      if (kind <= MINUS) this.rule(spot, 1, () => fewIn(spot.all));
      return this.number(spot, kind, v, mine);
    }
    return kind === ARRAY ? this.array(spot, v, mine) : this.object(spot, v, mine);
  }
  array(spot, v, mine) {
    this.look(spot, 15, mine);
    const length = this.bits.whole(this.back ? 0 : v.length, 60), out = this.back ? new Array(length) : v;
    // One of a fixed length has a spot for each place.
    const fixed = this.rule(spot, 2, () => { const sizes = new Set(spot.all.filter(Array.isArray).map((x) => x.length)); return sizes.size === 1 && v.length <= 32 && spot.all.length > 1; });
    let about = mine;
    for (let i = 0; i < length; i++) {
      const next = this.below(spot, fixed ? i : -1), got = this.piece(next, this.back ? 0 : v[i], about);
      if (this.back) out[i] = got;
      if (fixed && i === 0 && typeof got === 'string') about = this.symbol;
    }
    return out;
  }
  object(spot, v, mine) {
    const { back } = this, out = back ? {} : v;
    const keys = back ? null : Object.keys(v).filter((key) => v[key] !== undefined);
    // Things of a kind have the same few keys. The keys of a list by name or number say something themselves.
    if (this.rule(spot, 4, () => new Set(spot.all.filter((x) => x && !Array.isArray(x) && typeof x === 'object').map((x) => Object.keys(x).join())).size > 40 || keys.some((key) => /^\d+$|^[A-Z][^ ]*-/.test(key)))) {
      this.look(spot, 15, mine);
      const count = this.bits.whole(back ? 0 : keys.length, 60), name = this.below(spot, -2), next = this.below(spot, -1);
      for (let i = 0; i < count; i++) {
        const key = this.text(name, back ? '' : keys[i], mine), about = mix(this.symbol, mine), got = this.piece(next, back ? 0 : v[key], about);
        if (back) set(out, key, got);
      }
      return out;
    }
    const shapes = spot.shapes || (spot.shapes = []);
    let which = shapes.length;
    if (!back) { const at = shapes.findIndex((s) => s.length === keys.length && s.every((key, i) => key === keys[i])); if (at >= 0) which = at; }
    which = this.pick(spot, 6, which, shapes.length, mine);
    if (which === shapes.length) {
      this.look(spot, 15, mine);
      const count = this.bits.whole(back ? 0 : keys.length, 61), mineOf = [];
      for (let i = 0; i < count; i++) mineOf.push(this.text(this.top, back ? '' : keys[i], 0));
      shapes.push(mineOf);
    }
    if (shapes[which].includes('detail')) {
      this.look(spot, 8, 0);
      this.start = this.bits.whole(back ? 0 : this.startOf(v), 62);
    }
    let about = mine, told = 0;
    for (const key of shapes[which]) {
      const next = this.below(spot, key);
      const got = this.piece(next, back ? 0 : v[key], about);
      if (back) set(out, key, got);
      if (key === 'max' && Number.isSafeInteger(got) && got > 1) this.most = got;
      // What it is about: whose it is, and which spell.
      if (told < 2 && (typeof got === 'string' || next.rule & 1)) { about = mix(this.symbol + 1, told ? about : 5); told++; }
    }
    return out;
  }
}
const set = (out, key, value) => { if (key === '__proto__') Object.defineProperty(out, key, { value, enumerable: true, configurable: true, writable: true }); else out[key] = value; };

// Whether the whole numbers among these are a few that keep coming back, like spells.
function fewIn(all) {
  const there = new Set();
  let count = 0;
  for (const v of all) if (Number.isSafeInteger(v) && Math.abs(v) < LONG_AGO) { count++; there.add(v); }
  return count >= 8 && there.size * 4 < count && there.size < 4096;
}

WDW.squeeze = function (value) {
  const walk = new Walk();
  walk.top.all = [];
  const first = walk.spot();
  first.all = [value];
  walk.piece(first, value, 0);
  return walk.bits.done();
};
WDW.unsqueeze = function (bytes) {
  const walk = new Walk(bytes), value = walk.piece(walk.spot(), 0, 0);
  // Reading a little past the end is how it ends. Further is a file cut short.
  if (walk.bits.at > bytes.length + 4) throw new Error('cut short');
  return value;
};
// ---------------------------------------------------------------------------
// Off the page's own thread, since a raid takes seconds
// ---------------------------------------------------------------------------

// Raids go in and come out as the browser keeps them (packRaid in save.js): JSON, deflated.
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const WAYS = {
  squeeze: async (bytes) => WDW.squeeze(JSON.parse(new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw'))))),
  unsqueeze: async (bytes) => through(new TextEncoder().encode(JSON.stringify(WDW.unsqueeze(bytes))), new CompressionStream('deflate-raw')),
};
if (typeof document === 'undefined') {
  if (typeof importScripts === 'function') addEventListener('message', async ({ data: { way, bytes } }) => {
    try { const got = await WAYS[way](bytes); postMessage({ got }, [got.buffer]); } catch (e) { postMessage({ error: String(e && e.message || e) }); }
  });
  return;
}

const SELF = document.currentScript.src, MOST = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
const waiting = [], idle = [];
let out = 0;
// `way` is a name in WAYS. Several at once each get a worker of their own, up to MOST.
WDW.squeezing = (way, bytes) => new Promise((done, failed) => { waiting.push({ way, bytes, done, failed }); next(); });
function next() {
  // They hold a lot of memory, so none stays without work.
  if (!waiting.length) { while (idle.length) idle.pop().terminate(); return; }
  let worker = idle.pop();
  if (!worker) {
    if (out >= MOST) return;
    try { worker = new Worker(SELF); } catch (e) { console.warn(e); }
  }
  const { way, bytes, done, failed } = waiting.shift();
  out++;
  const over = (end, what) => { out--; end(what); next(); };
  const here = () => WAYS[way](bytes).then((got) => over(done, got), (e) => over(failed, e));
  if (!worker) return here();
  worker.onmessage = ({ data }) => { idle.push(worker); if (data.got) over(done, data.got); else over(failed, new Error(data.error)); };
  worker.onerror = (e) => { console.warn(e.message); worker.terminate(); here(); };
  worker.postMessage({ way, bytes });
}
})(globalThis.WDW = globalThis.WDW || {});

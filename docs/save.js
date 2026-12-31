// Raids as files, to send to people or upload to Discord. A file is a small page with a few numbers
// about what is in it, and a button that opens the site and hands the raids over (the end of this
// file), which shows them in full and keeps them (kept.js). Nothing of a sign-in goes in, nor the
// visitor's grades, client ID or price list, but for the price of what these raids used.
//
// What a file holds is packed by squeeze.js: a `head` with what is known of each raid, and then the
// raids. Discord takes DISCORD_TAKES from people who don't pay for it, so size matters.
//
// Files from before Dec 31, 2026 had the whole site inside, and their raids only deflated, as
// base64. Those still run by themselves, and `WDW.openData` reads them too.
(function (WDW) {
'use strict';

const base64 = (bytes) => new Promise((done, failed) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1));
  reader.onerror = () => failed(reader.error);
  reader.readAsDataURL(new Blob([bytes]));
});

// Maps and Sets as { $map: [...] } and { $set: [...] }.
const plain = (key, value) => (value instanceof Map ? { $map: [...value] } : value instanceof Set ? { $set: [...value] }
  : value);
const lively = (key, value) => (value && value.$map ? new Map(value.$map) : value && value.$set ? new Set(value.$set) : value);

const pack = (what) => WDW.through(new TextEncoder().encode(JSON.stringify(what, plain)), new CompressionStream('deflate-raw'));
const unpack = async (bytes) => JSON.parse(new TextDecoder().decode(await WDW.through(bytes, new DecompressionStream('deflate-raw'))), lively);

// A raid as bytes: what the browser keeps (kept.js), and what goes into squeeze.js for a file.
WDW.packRaid = async function (result, note, place, importText) {
  const prices = {}, used = [result.all, result.trashLost, ...result.pulls.map((p) => p.lost)];
  for (const uses of used) for (const who in uses) for (const spell in uses[who]) {
    if (!WDW.SPELLS[spell]) continue;
    const item = WDW.SPELLS[spell][0], price = WDW.priceOf(item, result.prices);
    if (price !== undefined) prices[item] = price;
  }
  // The fights of a log share one list of ability names.
  const spells = Object.assign({}, ...result.pulls.map((p) => p.detail && p.detail.spells));
  const pulls = result.pulls.map((p) => (p.detail ? { ...p, detail: { ...p.detail, spells: undefined } } : p));
  return pack({ note, place, importText, made: Date.now(), spells, result: { ...result, prices, pulls } });
};
WDW.unpackRaid = async function (bytes) {
  const { note, place, importText, made, spells, result } = await unpack(bytes);
  if (!result || !Array.isArray(result.pulls) || !result.all || !result.classes || !Number.isFinite(result.at)) throw new Error('not a raid');
  for (const p of result.pulls) if (p.detail) p.detail = { ...WDW.wholeDetail(p.detail), spells };
  return { note, result, importText, made, place };
};

// ---------------------------------------------------------------------------
// What a file holds
// ---------------------------------------------------------------------------

// MARK, a sum over the rest, how long the squeezed head is, that, and each of `parts`, squeezed
// already. A part can be null. A change to squeeze.js needs another mark.
const MARK = 'WDW2';
const marked = (bytes, mark) => [...mark].every((c, i) => bytes[i] === c.charCodeAt(0));
function sumOf(bytes) {
  let sum = 0x811c9dc5;
  for (let i = 8; i < bytes.length; i++) sum = Math.imul(sum ^ bytes[i], 0x01000193);
  return sum >>> 0;
}
function together(head, parts) {
  const first = WDW.squeeze(JSON.parse(JSON.stringify({ ...head, made: Date.now(), sizes: parts.map((p) => (p ? p.length : 0)) }, plain)));
  const there = [first, ...parts.filter(Boolean)], bytes = new Uint8Array(12 + there.reduce((sum, p) => sum + p.length, 0)), view = new DataView(bytes.buffer);
  bytes.set([...MARK].map((c) => c.charCodeAt(0)));
  view.setUint32(8, first.length);
  let at = 12;
  for (const p of there) { bytes.set(p, at); at += p.length; }
  view.setUint32(4, sumOf(bytes));
  return bytes;
}
// { head, parts }, or an error for a file cut short or changed on its way.
function apart(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  if (bytes.length < 13 || view.getUint32(4) !== sumOf(bytes)) throw new Error('damaged');
  let at = 12 + view.getUint32(8);
  const head = JSON.parse(JSON.stringify(WDW.unsqueeze(bytes.subarray(12, at))), lively);
  return { head, parts: head.sizes.map((size) => (size ? bytes.slice(at, at += size) : null)) };
}

// Bytes as text that may stand in a page: one letter each, as the page is windows-1252, which is
// what browsers take Latin-1 for. The few that a page would change are written as "=" and another.
const NOT_IN_PAGE = new Set([0, 13, 60, 61]);
function forPage(bytes) {
  const out = new Uint8Array(bytes.length + bytes.reduce((n, b) => n + NOT_IN_PAGE.has(b), 0));
  let at = 0;
  for (const b of bytes) if (NOT_IN_PAGE.has(b)) { out[at++] = 61; out[at++] = b + 64; } else out[at++] = b;
  return out;
}
const LETTERS = new TextDecoder('windows-1252').decode(Uint8Array.from({ length: 256 }, (_, i) => i));
function fromPage(text) {
  const byteOf = new Map([...LETTERS].map((c, i) => [c.charCodeAt(0), i])), out = new Uint8Array(text.length);
  let at = 0;
  for (let i = 0; i < text.length; i++) {
    let c = text.charCodeAt(i);
    if (c === 61) c = text.charCodeAt(++i) - 64; else if (c > 127) c = byteOf.get(c);
    out[at++] = c;
  }
  return out.slice(0, at);
}
function fromBase64(text) {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

// The data of a saved file, as `openData` takes it, or null if it isn't one. That of the small
// pages begins with NEW, which base64 can't.
const NEW = '~', IDS = [['wdw-data', NEW], ['saved-raid', ''], ['saved-totals', '']];
WDW.dataIn = async function (file) {
  const page = new TextDecoder('windows-1252').decode(await file.arrayBuffer());
  for (const [id, mark] of IDS) {
    const opening = `<script type="text/plain" id="${id}">`, from = page.indexOf(opening) + opening.length, to = page.indexOf('<', from);
    if (from >= opening.length && to > from) return mark + page.slice(from, to).replace(mark ? '' : /\s+/g, '');
  }
  return null;
};

// What is in there: { raid: { bytes, result, note, place } } or { guild }, which is { guild, raids,
// extras, husks, prices, packs } as totals.js makes it. `packs` are functions that give a raid's
// bytes, null for one without its fights.
WDW.openData = async function (text) {
  if (!text.startsWith(NEW)) return openOld(fromBase64(text));
  const bytes = fromPage(text.slice(NEW.length));
  if (!marked(bytes, MARK)) throw new Error('from a newer site');
  const { head, parts } = apart(bytes);
  if (head.kind === 'guild') return { guild: { ...head, packs: parts.map((part) => part && (() => WDW.squeezing('unsqueeze', part))) } };
  const raid = await WDW.squeezing('unsqueeze', parts[0]);
  return { raid: { ...await WDW.unpackRaid(raid), place: head.place, bytes: raid } };
};
// Older ones: the packed raid, or the packed totals with "WDWG", their length and the raids around
// them, or without in the first few.
async function openOld(bytes) {
  if (marked(bytes, 'WDWG')) {
    let at = 8 + new DataView(bytes.buffer).getUint32(4);
    const { sizes, ...guild } = await unpack(bytes.subarray(8, at));
    const parts = sizes.map((size) => (size ? bytes.slice(at, at += size) : null));
    if (at !== bytes.length) throw new Error('cut short');
    return { guild: { ...guild, packs: parts.map((part) => part && (async () => part)) } };
  }
  const what = await unpack(bytes);
  if (what.husks) return { guild: { ...what, packs: [] } };
  return { raid: { ...await WDW.unpackRaid(bytes), bytes } };
}

// ---------------------------------------------------------------------------
// The page around it
// ---------------------------------------------------------------------------

// `facts` is { title, about, lines: [[name, value]], list: [[name, more, value]], listed: the list's
// heading, button, says: what the button does }.
const STYLE = `body{margin:0;background:#0e0f12;color:#e8e6df;font:16px/1.5 system-ui,"Segoe UI",sans-serif}
main{max-width:640px;margin:0 auto;padding:32px 16px 48px}
header{display:flex;gap:14px;align-items:center}
h1{margin:0;font-size:26px;line-height:1.2;color:#ffd100}
h2{margin:28px 0 8px;font-size:17px;color:#ffd100}
p{margin:0}
.soft,small{color:#a5a29a}
.does{margin:24px 0 0;padding:18px;background:#16181d;border:1px solid #3a3a3a;border-radius:6px}
button{font:600 18px/1.3 inherit;font-family:inherit;padding:10px 20px;color:#ffd100;background:#7a0c0c;border:1px solid #c9302c;border-radius:5px;cursor:pointer}
button:hover{background:#9a1212}
.does p{margin-top:12px;font-size:14px}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:24px 0 0}
dl div{padding:10px 12px;background:#16181d}
dt{font-size:13px;color:#a5a29a}
dd{margin:0;font-size:20px}
ul{margin:0;padding:0;list-style:none}
li{display:flex;gap:12px;align-items:baseline;padding:7px 12px;margin-bottom:3px;background:#16181d}
li b{font-weight:400}
li span{margin-left:auto;text-align:right}
a{color:#ffd100}`;
// Runs in the file. The site says when it is there, and gets the data then.
const SCRIPT = `(function(){
var site=document.baseURI.replace(/[#?].*/,''),say=document.getElementById('say'),origin=new URL(site).origin;
document.getElementById('open').addEventListener('click',function(){
var tab=window.open(site+'#keep');
if(!tab){say.textContent='Your browser blocked the new tab. Allow pop-ups for this page and try again.';return}
say.textContent='Opening in a new tab. Nothing there? Check your connection, or drop this file on the page at the link below.';
addEventListener('message',function give(e){
if(e.source!==tab||e.origin!==origin||e.data!=='wdw-ready')return;
removeEventListener('message',give);
tab.postMessage({wdwRaid:'${NEW}'+document.getElementById('wdw-data').textContent},origin);
say.textContent='It is open in the other tab.';
})})})()`;

// Letters outside ASCII as numbers, as the page's own way of writing knows few of them.
const inPage = (text) => String(text).replace(/[&<>"]|[^\x20-\x7e]/gu, (c) => `&#${c.codePointAt(0)};`);
const hashOf = async (text) => `'sha256-${await base64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))}'`;

// Downloads a page with `bytes` inside. Returns how big the file is.
async function savePage(facts, fileName, bytes) {
  const site = new URL('.', location.origin + location.pathname).href;
  const start = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="windows-1252">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${await hashOf(SCRIPT)}; style-src ${await hashOf(STYLE)}; img-src ${location.origin}; base-uri ${location.origin}; form-action 'none'">
<base href="${inPage(site)}">
<title>${inPage(facts.title)}</title>
<link rel="icon" href="logo.png">
<style>${STYLE}</style>
</head>
<body>
<main>
<header><img src="logo.png" alt="" width="56" height="56"><div><h1>${inPage(facts.title)}</h1><p class="soft">${inPage(facts.about)}</p></div></header>
<div class="does"><button id="open" type="button">${inPage(facts.button)}</button><p id="say" role="status">${inPage(facts.says)}</p>
<p class="soft">Doesn't work? Go to <a href="./" target="_blank">${inPage(site.replace(/^https?:\/\//, ''))}</a> and drop this file there.</p></div>
<dl>${facts.lines.map(([name, value]) => `<div><dt>${inPage(name)}</dt><dd>${inPage(value)}</dd></div>`).join('')}</dl>
<h2>${inPage(facts.listed)}</h2>
<ul>${facts.list.map(([name, more, value]) => `<li><b>${inPage(name)}</b> <small>${inPage(more)}</small><span>${inPage(value)}</span></li>`).join('\n')}</ul>
</main>
<script type="text/plain" id="wdw-data">`;
  const file = new Blob([start, forPage(bytes), `</script>\n<script>${SCRIPT}</script>\n</body>\n</html>\n`], { type: 'text/html' }), link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  // Discord shows .html as text, and .htm as a file to download.
  link.download = `${fileName.replace(/[^\p{L}\p{N}' -]+/gu, '').trim()}.htm`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return file.size;
}

const some = (n, one) => `${n.toLocaleString()} ${n === 1 ? one : one + 's'}`;
const goldText = (copper) => (copper >= 10000 ? `${Math.round(copper / 10000).toLocaleString()} gold` : `${Math.round(copper / 100)} silver`);
WDW.goldText = goldText;
const lostIn = (result) => WDW.costIn({ ...result, prices: result.prices || null }, WDW.mergeUses(result.trashLost || {}, ...result.pulls.map((p) => p.lost || {})));

// One raid. `place`: what was on the screen, for it to open on.
WDW.saveFile = async function (result, note, place, importText) {
  const kills = result.pulls.filter((p) => p.kill).length, bosses = new Map();
  for (const p of result.pulls) {
    const boss = bosses.get(p.boss) || { kills: 0, wipes: 0 };
    boss[p.kill ? 'kills' : 'wipes']++;
    bosses.set(p.boss, boss);
  }
  const title = WDW.raidName(result), { guild } = WDW.labelIn(result.label), day = new Date(result.at * 1000);
  const facts = {
    title, about: [guild && `<${guild}>`, day.toLocaleDateString([], { dateStyle: 'full' })].filter(Boolean).join(', '),
    button: 'Open the full report', says: 'Every fight, grade, consumable and enchant, on the WhoDoesWhat site. It is kept in your own browser and nowhere else.',
    lines: [['Raiders', Object.keys(result.classes).length], ['Boss kills', kills], ['Wipes', result.pulls.length - kills], ['Spent on consumables', goldText(WDW.raidCost(result))], ['Lost to deaths', goldText(lostIn(result))]],
    listed: 'Bosses', list: [...bosses].map(([name, b]) => [name, '', [b.kills && (b.kills > 1 ? `Killed ${b.kills} times` : 'Killed'), b.wipes && some(b.wipes, 'wipe')].filter(Boolean).join(', ')]),
  };
  const raid = await WDW.squeezing('squeeze', await WDW.packRaid(result, note, null, importText));
  return savePage(facts, `${title} ${day.toLocaleDateString('en-CA')}`, together({ kind: 'raid', place }, [raid]));
};
// Several, as totals.js puts them together. `parts` are squeezed.
WDW.saveGuildFile = (facts, fileName, data, parts) => savePage(facts, `${fileName} ${new Date().toLocaleDateString('en-CA')}`, together({ kind: 'guild', ...data }, parts));

// What to say of a file of `size` bytes. Discord's limit without paying, since Aug 13, 2026.
const DISCORD_TAKES = 20e6;
WDW.sizeSaid = (size) => `${size >= 1e6 ? (size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(size / 1000)) + ' KB'}`;
WDW.tooBig = (size) => size > DISCORD_TAKES;
WDW.BIG = "That's more than Discord's 20 MB limit without Nitro, so send it another way, like Google Drive.";

// On the site: the data of the file that opened it, or null if none comes.
WDW.receiveData = () => new Promise((done) => {
  if (!window.opener) return done(null);
  const from = window.opener, wait = setTimeout(() => done(null), 10000);
  addEventListener('message', function take(e) {
    if (e.source !== from || !e.data || typeof e.data.wdwRaid !== 'string') return;
    clearTimeout(wait);
    removeEventListener('message', take);
    done(e.data.wdwRaid);
  });
  from.postMessage('wdw-ready', '*');
});
})(globalThis.WDW = globalThis.WDW || {});

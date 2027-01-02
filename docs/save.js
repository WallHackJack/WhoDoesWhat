// Raids as files, to send to people or upload to Discord. A file is a small page with a few numbers
// about what is in it, and a big button that opens the site and hands the raids over (the end of this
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
// Its boss replays (replays.js), if the pulls it was made from have any: { [encounter:time] = one }.
WDW.packReplays = async (pulls) => {
  const there = pulls.filter((p) => p.replay);
  return there.length ? pack(Object.fromEntries(there.map((p) => [WDW.pullKey(p), p.replay]))) : undefined;
};
WDW.pullKey = (pull) => `${pull.enc}:${pull.at}`;
WDW.unpackReplays = unpack;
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

// What is in there: { raid: { bytes, replays, result, note, place } } or { guild }, which is { guild, raids,
// extras, husks, prices, packs, replays } as totals.js makes it. `packs` are functions that give a raid's
// bytes, null for one without its fights, and `replays` the same for its replays. Those come after all
// the raids, and files made before there were any don't have them.
WDW.openData = async function (text) {
  if (!text.startsWith(NEW)) return openOld(fromBase64(text));
  const bytes = fromPage(text.slice(NEW.length));
  if (!marked(bytes, MARK)) throw new Error('from a newer site');
  const { head, parts } = apart(bytes);
  if (head.kind === 'guild') {
    const gives = parts.map((part) => part && (() => WDW.squeezing('unsqueeze', part))), raids = head.raids.length + (head.extras || []).length;
    return { guild: { ...head, packs: gives.slice(0, raids), replays: gives.slice(raids) } };
  }
  const [raid, replays] = await Promise.all(parts.map((part) => (part ? WDW.squeezing('unsqueeze', part) : undefined)));
  return { raid: { ...await WDW.unpackRaid(raid), place: head.place, bytes: raid, replays } };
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

// `facts` is { title, about, stats: [[value, name]], what: a sentence or two on what is in it, button,
// says: what comes of the button, listed: the list's heading, list: [[name, more, value]] }. A value
// is a number or { copper }.
const STYLE = `body{margin:0;min-height:100vh;background:radial-gradient(1100px 620px at 50% 0,#14204a66,transparent) no-repeat,#060914;color:#e8eaf2;font:17px/1.5 system-ui,"Segoe UI",sans-serif}
.top{display:flex;flex-wrap:wrap;align-items:stretch;min-height:60px;padding:0 20px;background:linear-gradient(#222941,#151a2b);border-bottom:1px solid #b38c2b;box-shadow:inset 0 1px 0 #ffffff14,0 2px 12px #000a}
.top a{display:flex;align-items:center;padding:8px 18px;font:700 19px/1.1 Barlow,"Segoe UI",system-ui,sans-serif;color:#e3e8f5;text-decoration:none;text-shadow:0 2px 3px #000c;border-left:1px solid #0006;box-shadow:inset 1px 0 #ffffff12}
.top a:hover{color:#fff;background:linear-gradient(#2f478a,#1c2e5c)}
.top a:first-child{gap:11px;margin-right:auto;padding-left:0;font:400 27px/1 "New Rocker",serif;letter-spacing:.035em;color:#ffd100;background:none;border:0;box-shadow:none}
.top img{border-radius:5px;box-shadow:0 0 12px #2f8dff73}
main{max-width:760px;margin:0 auto;padding:44px 20px 60px;text-align:center}
h1{margin:0 0 4px;font:700 44px/1.12 Barlow,"Segoe UI",system-ui,sans-serif;color:#ffd100;text-shadow:0 2px 3px #000;overflow-wrap:anywhere}
p{margin:0}
.soft,small{color:#a3adc8}
dl{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 44px;margin:28px 0 0}
dl div{display:flex;flex-direction:column-reverse}
dt{font-size:14px;color:#a3adc8}
dd{margin:0;font-size:32px;font-weight:600;line-height:1.25;font-variant-numeric:tabular-nums}
.kills dd{color:#4dd959}.wipes dd{color:#ff5c50}
dd img{width:.8em;height:.8em;margin:0 .2em 0 .12em;vertical-align:-.06em}
.does{margin:36px 0 0;padding:34px 28px 28px;background:linear-gradient(#151d35,#0e1424 90px);border:1px solid #29345a;border-radius:8px;box-shadow:0 10px 34px #000a}
.does .what{font-size:20px}
button{display:block;width:100%;max-width:520px;margin:26px auto 18px;padding:24px 20px;font:700 36px/1.2 Barlow,"Segoe UI",system-ui,sans-serif;color:#fff;background:linear-gradient(#2a8a3a,#17602a 55%,#1e7431);border:1px solid #7fc98b;border-radius:8px;box-shadow:0 0 0 1px #000,inset 0 1px 0 #ffffff26;text-shadow:1px 1px 0 #000;cursor:pointer}
button:hover{background:linear-gradient(#33a146,#1c7333 55%,#248a3b)}
.does p+p{margin-top:10px;font-size:15px}
details{margin:28px 0 0;text-align:left}
summary{width:fit-content;margin:0 auto 10px;color:#a3adc8;cursor:pointer}
ul{margin:0;padding:0;list-style:none;border:1px solid #29345a;border-radius:6px;overflow:hidden}
li{display:flex;gap:12px;align-items:baseline;padding:7px 14px;background:#0e1424;font-size:15px}
li:nth-child(odd){background:#131a2e}
li b{font-weight:600}
li span{margin-left:auto;text-align:right}
a{color:#ffd100}
:focus-visible{outline:2px solid #ffd100;outline-offset:3px}
@media(max-width:560px){.top{padding:0 12px}.top a{flex:1;justify-content:center;padding:9px 8px;font-size:16px;border-top:1px solid #0006}.top a:first-child{flex:1 0 100%;justify-content:start;font-size:22px;border:0}main{padding-top:28px}h1{font-size:31px}dl{gap:12px 28px}dd{font-size:25px}.does{padding:24px 16px 20px}button{font-size:28px;padding:20px 12px}}`;
// Runs in the file. The site says when it is there, and gets the data then.
const SCRIPT = `(function(){
var site=document.baseURI.replace(/[#?].*/,''),say=document.getElementById('say'),origin=new URL(site).origin;
document.getElementById('open').addEventListener('click',function(){
var tab=window.open(site+'#keep');
if(!tab){say.textContent='Your browser blocked the new tab. Allow pop-ups for this page and try again.';return}
say.textContent='Opening in a new tab.';
addEventListener('message',function give(e){
if(e.source!==tab||e.origin!==origin||e.data!=='wdw-ready')return;
removeEventListener('message',give);
tab.postMessage({wdwRaid:'${NEW}'+document.getElementById('wdw-data').textContent},origin);
say.textContent='It is open in the other tab.';
})})})()`;

// Letters outside ASCII as numbers, as the page's own way of writing knows few of them.
const inPage = (text) => String(text).replace(/[&<>"]|[^\x20-\x7e]/gu, (c) => `&#${c.codePointAt(0)};`);
const hashOf = async (text) => `'sha256-${await base64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))}'`;

// The site's pictures that go along, as text, so that the page needs nothing to look right.
async function pictureOf(path, size) {
  const img = new Image();
  img.src = path;
  await img.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  canvas.getContext('2d').drawImage(img, 0, 0, size, size);
  return canvas.toDataURL('image/webp', 0.9);
}
// The fonts of the site's name and of headings, which go along too: a saved file opens anywhere. Both hold
// only what is needed of them, the first just the letters of "WhoDoesWhat" (pyftsubset).
const FONTS = [['New Rocker', 400, 'new-rocker-name.woff2'], ['Barlow', 700, 'barlow-file.woff2']];
const fontOf = async ([name, weight, path]) => {
  const answer = await fetch(path);
  if (!answer.ok) throw new Error('no font');
  return `@font-face{font-family:"${name}";font-weight:${weight};src:url(data:font/woff2;base64,${await base64(await answer.arrayBuffer())}) format("woff2")}`;
};
const ADDON = 'https://www.curseforge.com/wow/addons/whodoeswhat';
const coin = (picture, name) => (picture ? `<img src="${picture}" alt=" ${name}">` : ` ${name}`);
function valueOf(value, gold, silver) {
  if (typeof value !== 'object') return inPage(value.toLocaleString());
  const whole = Math.floor(value.copper / 10000), rest = Math.round((value.copper % 10000) / 100);
  return [whole && whole.toLocaleString() + coin(gold, 'gold'), whole < 1000 && rest < 100 && (rest || !whole) && rest + coin(silver, 'silver')].filter(Boolean).join('');
}

// Downloads a page with `bytes` inside. Returns how big the file is.
async function savePage(facts, fileName, bytes) {
  const site = new URL('.', location.origin + location.pathname).href;
  const [logo, gold, silver] = await Promise.all([['logo.png', 96], ['art/ui/gold.webp', 48], ['art/ui/silver.webp', 48]].map(([path, size]) => pictureOf(path, size).catch(() => '')));
  const style = STYLE + (await Promise.all(FONTS.map((font) => fontOf(font).catch(() => '')))).join('');
  const away = 'target="_blank" rel="noopener"';
  const start = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="windows-1252">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${await hashOf(SCRIPT)}; style-src ${await hashOf(style)}; img-src data:; font-src data:; base-uri ${location.origin}; form-action 'none'">
<base href="${inPage(site)}">
<title>${inPage(facts.title)}</title>
${logo && `<link rel="icon" href="${logo}">`}
<style>${style}</style>
</head>
<body>
<div class="top"><a href="./" ${away}>${logo && `<img src="${logo}" alt="" width="40" height="40">`}WhoDoesWhat</a><a href="about.html" ${away}>About</a><a href="${ADDON}" ${away}>Get the addon</a></div>
<main>
<h1>${inPage(facts.title)}</h1>
<p class="soft">${inPage(facts.about)}</p>
<dl>${facts.stats.map(([value, name]) => `<div${/^(Boss )?kills?$/i.test(name) ? ' class="kills"' : name === 'Wipes' ? ' class="wipes"' : ''}><dt>${inPage(name)}</dt><dd>${valueOf(value, gold, silver)}</dd></div>`).join('')}</dl>
<div class="does"><p class="what">${inPage(facts.what)}</p>
<button id="open" type="button">${inPage(facts.button)}</button>
<p id="say" role="status">${inPage(facts.says)}</p>
<p class="soft">Doesn't work? Drop this file on <a href="./" ${away}>${inPage(site.replace(/^https?:\/\//, ''))}</a></p></div>
<details><summary>${inPage(facts.listed)}</summary>
<ul>${facts.list.map(([name, more, value]) => `<li><b>${inPage(name)}</b> <small>${inPage(more)}</small><span>${inPage(value)}</span></li>`).join('\n')}</ul></details>
</main>
<script type="text/plain" id="wdw-data">`;
  const file = new Blob([start, forPage(bytes), `</script>\n<script>${SCRIPT}</script>\n</body>\n</html>\n`], { type: 'text/html' }), link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  // Discord shows .html as text, and .htm as a file to download.
  link.download = `${fileName.replace(/[^\p{L}\p{N}' ,.()+&-]+/gu, '').replace(/^[ .]+|[ .]+$/g, '') || 'WhoDoesWhat'}.htm`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return file.size;
}
// A name nobody chose gets the day as well, to tell two files of it apart.
WDW.fileName = (name, own, at = Date.now()) => (name === own ? `${name} ${new Date(at).toLocaleDateString('en-CA')}` : name);

// Under the button. What is in the file and what the button does, each said once.
const KEPT = WDW.keptSaid = (n) => (n === 1 ? 'It opens on the website and is kept only in your browser.' : 'They open on the website and are kept only in your browser.');
const some = (n, one) => `${n.toLocaleString()} ${n === 1 ? one : one + 's'}`;
// One raid. `place`: what was on the screen, for it to open on. `named`: the page's title, if not the
// raid's own. `replays`: its packed ones, if it has any.
WDW.saveFile = async function (result, note, place, importText, named, replays) {
  const kills = result.pulls.filter((p) => p.kill).length, bosses = new Map();
  for (const p of result.pulls) {
    const boss = bosses.get(p.boss) || { kills: 0, wipes: 0 };
    boss[p.kill ? 'kills' : 'wipes']++;
    bosses.set(p.boss, boss);
  }
  const own = WDW.raidName(result), title = named || own, { guild } = WDW.labelIn(result.label), day = new Date(result.at * 1000);
  const facts = {
    title, about: [title !== own && own, guild && `<${guild}>`, day.toLocaleDateString([], { dateStyle: 'full' })].filter(Boolean).join(', '),
    stats: [[Object.keys(result.classes).length, 'Raiders'], [kills, kills === 1 ? 'Boss kill' : 'Boss kills'], [result.pulls.length - kills, 'Wipes'], [{ copper: WDW.raidCost(result) }, 'Spent on consumables']],
    what: 'The full report: every fight, grade, consumable and enchant.',
    button: 'Add this raid', says: KEPT(1),
    listed: `See the ${some(bosses.size, 'boss').replace('bosss', 'bosses')}`, list: [...bosses].map(([name, b]) => [name, '', [b.kills && (b.kills > 1 ? `Killed ${b.kills} times` : 'Killed'), b.wipes && some(b.wipes, 'wipe')].filter(Boolean).join(', ')]),
  };
  const parts = await Promise.all([await WDW.packRaid(result, note, null, importText), replays].filter(Boolean).map((bytes) => WDW.squeezing('squeeze', bytes)));
  return savePage(facts, WDW.fileName(title, own, day), together({ kind: 'raid', place }, parts));
};
// Several, as totals.js puts them together. `parts` are squeezed.
WDW.saveGuildFile = (facts, fileName, data, parts) => savePage(facts, fileName, together({ kind: 'guild', ...data }, parts));

// What to say of a file of `size` bytes. Discord's limit without paying, since Aug 13, 2026.
const DISCORD_TAKES = 20e6;
WDW.sizeSaid = (size) => `${size >= 1e6 ? (size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(size / 1000)) + ' KB'}`;
WDW.DISCORD_TAKES = DISCORD_TAKES;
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

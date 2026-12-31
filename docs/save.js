// The raid on the page as one HTML file, to send to people or upload to Discord. It
// carries this page's own scripts and styles as they are now, so it keeps working however
// the site changes later, and the raid's results with every fight in full. Pictures come
// from the site. Left out: wcl.js, so nothing of a sign-in, and the visitor's kept grades,
// client ID and price list, but for the price of what this raid used. The text the addon
// imports goes in too, ready made.
//
// The guild totals go in a file the same way (`saveTotals`), with totals.js's own data in place
// of a raid, and every raid of it in full behind that (`packGuild`).
//
// Every script and style index.html loads goes in by itself. A new picture needs nothing
// either: addresses in the file start from the site (its <base>).
(function (WDW) {
'use strict';

const LEFT_OUT = /\/(wcl|totals|mass)\.js$/, NOT_IN_TOTALS = /\/(wcl|mass)\.js$/;
// The page before anything was drawn on it.
const blank = [...document.querySelectorAll('body > :not(script)')].map((part) => part.outerHTML).join('\n');
const box = document.getElementById('saved-raid'), totals = document.getElementById('saved-totals');

const base64 = (bytes) => new Promise((done, failed) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1));
  reader.onerror = () => failed(reader.error);
  reader.readAsDataURL(new Blob([bytes]));
});

// The copy the browser already has, so what is saved is what is running.
async function own(url) {
  const answer = await fetch(url, { cache: 'force-cache' });
  if (!answer.ok) throw new Error(`Couldn't load ${url} to put it in the file.`);
  return answer;
}
const textOf = async (url) => (await (await own(url)).text()).replace(/\r\n?/g, '\n');

// Maps and Sets as { $map: [...] } and { $set: [...] }.
const plain = (key, value) => (value instanceof Map ? { $map: [...value] } : value instanceof Set ? { $set: [...value] }
  : value);
const lively = (key, value) => (value && value.$map ? new Map(value.$map) : value && value.$set ? new Set(value.$set) : value);

const pack = (what) => WDW.through(new TextEncoder().encode(JSON.stringify(what, plain)), new CompressionStream('deflate-raw'));
const unpack = async (bytes) => JSON.parse(new TextDecoder().decode(await WDW.through(bytes, new DecompressionStream('deflate-raw'))), lively);

// The guild totals as bytes: MARK, how long the packed totals are, those, and then each raid as
// `packRaid` made it. `sizes` in the totals says how long each of `packs` is; 0 has none. Files from
// before Dec 31, 2026 are the packed totals alone, and no packed data starts like MARK.
const MARK = [...'WDWG'].map((c) => c.charCodeAt(0));
async function packGuild(data, packs) {
  const head = await pack({ ...data, made: Date.now(), sizes: packs.map((p) => (p ? p.length : 0)) });
  const long = new Uint8Array(4);
  new DataView(long.buffer).setUint32(0, head.length);
  return new Blob([new Uint8Array(MARK), long, head, ...packs.filter(Boolean)]);
}
// `packs` comes back beside the rest, null for a raid that is there in short.
WDW.unpackGuild = async function (bytes) {
  if (!MARK.every((c, i) => bytes[i] === c)) return { ...await unpack(bytes), packs: [] };
  let at = 8 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(4);
  const { sizes, ...data } = await unpack(bytes.subarray(8, at));
  const packs = sizes.map((size) => (size ? bytes.subarray(at, at += size) : null));
  if (at !== bytes.length) throw new Error('cut short');
  return { ...data, packs };
};

// A raid as bytes: what a saved file holds, and what the browser keeps (kept.js).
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

// What a saved file holds: { note, result, importText, made: when it was saved, place: what was on the screen }.
WDW.saved = !!(box || totals);
WDW.savedTotals = totals ? () => totals.textContent.trim() : null;
WDW.savedText = () => box.textContent.trim();
WDW.bytesOfText = (text) => {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
};
// The same out of a saved file somebody gives the page, or null if it isn't one.
async function dataIn(file, id) {
  const page = await file.text(), opening = `<script type="text/plain" id="${id}">`, from = page.indexOf(opening) + opening.length;
  const to = page.indexOf('<', from);
  return from < opening.length || to <= from ? null : page.slice(from, to);
}
WDW.textInFile = (file) => dataIn(file, 'saved-raid');
WDW.totalsInFile = (file) => dataIn(file, 'saved-totals');
WDW.unpackRaid = async function (bytes) {
  const { note, place, importText, made, spells, result } = await unpack(bytes);
  if (!result || !Array.isArray(result.pulls) || !result.all || !result.classes || !Number.isFinite(result.at)) throw new Error('not a raid');
  for (const p of result.pulls) if (p.detail) p.detail = { ...WDW.wholeDetail(p.detail), spells };
  return { note, result, importText, made, place };
};

WDW.saveFile = async (result, note, place, importText) => savePage(`${WDW.raidName(result)}, ${new Date(result.at * 1000).toLocaleDateString([], { dateStyle: 'medium' })}`,
  `${WDW.raidName(result)} ${new Date(result.at * 1000).toLocaleDateString('en-CA')}`, 'saved-raid', await WDW.packRaid(result, note, place, importText), LEFT_OUT);
WDW.saveTotals = async (name, data, packs) => savePage(name, `${name} ${new Date().toLocaleDateString('en-CA')}`, 'saved-totals', await packGuild(data, packs), NOT_IN_TOTALS);

// Downloads a page with `bytes` inside, under `id`.
async function savePage(heading, fileName, id, bytes, leftOut) {
  const site = new URL('.', location.origin + location.pathname).href, { origin } = location;
  const title = heading.replace(/[&<]/g, (c) => ({ '&': '&amp;', '<': '&lt;' })[c]);
  // Only these very scripts and styles may run in the file.
  const hashes = { script: [], style: [] };
  const inline = async (tag, text) => {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    hashes[tag].push(`'sha256-${await base64(hash)}'`);
    return `<${tag}>${text}</${tag}>\n`;
  };

  let css = '';
  for (const link of document.querySelectorAll('link[rel=stylesheet]')) css += await textOf(link.href) + '\n';
  // Fonts go inside: browsers are strict about fetching those for a file.
  for (const [whole, name] of css.matchAll(/url\(([\w-]+\.woff2)\)/g)) {
    css = css.replace(whole, `url(data:font/woff2;base64,${await base64(await (await own(new URL(name, site))).blob())})`);
  }
  const style = await inline('style', css);

  let scripts = '';
  for (const script of document.querySelectorAll('script[src]')) {
    if (leftOut.test(new URL(script.src).pathname)) continue;
    // Neither may stand in a script inside a page.
    scripts += await inline('script', (await textOf(script.src)).replace(/<(?=\/script|!--)/gi, '\\x3c'));
  }

  const file = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hashes.script.join(' ')}; style-src ${hashes.style.join(' ')}; img-src ${origin}; font-src data:; base-uri ${origin}; form-action 'none'">
<meta name="referrer" content="no-referrer">
<base href="${site}">
<title>${title}</title>
<link rel="icon" href="logo.png">
${style}</head>
<body class="shared saved">
${blank}
<script type="text/plain" id="${id}">${await base64(bytes)}</script>
${scripts}</body>
</html>
`;

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([file], { type: 'text/html' }));
  // Discord shows .html as text, and .htm as a file to download.
  link.download = `${fileName.replace(/[^\p{L}\p{N}' -]+/gu, '').trim()}.htm`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
})(globalThis.WDW = globalThis.WDW || {});

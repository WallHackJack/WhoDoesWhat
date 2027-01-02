// The header that every page has, on pages without the rest of the scripts as well. The guild's
// tab says the last known guild at once: totals.js writes it down.
(function () {
'use strict';

const NAMED = 'wdw.guildTab';
let name = '';
try { name = localStorage.getItem(NAMED) || ''; } catch { /* It says Guild. */ }
const tab = document.getElementById('to-guild');
if (name) tab.textContent = name;
globalThis.WDW = globalThis.WDW || {};
// How many raids and own characters there are, and one of theirs by the picture of their spec: characters.js counts them.
const COUNTED = 'wdw.tabCounts', raids = document.getElementById('to-raids'), people = document.getElementById('to-characters');
function mark(link, n, face) {
  for (const old of link.querySelectorAll('small, img')) old.remove();
  if (face) { const img = new Image(34, 34); img.alt = ''; img.src = `art/icons/${face}.webp`; link.prepend(img); }
  if (n) { const pin = document.createElement('small'); pin.textContent = n; link.append(pin); }
}
const show = (c) => { mark(raids, c.raids); mark(people, c.people, /^\w+$/.test(c.face || '') && c.face); };
try { show(JSON.parse(localStorage.getItem(COUNTED)) || {}); } catch { /* Without numbers. */ }
globalThis.WDW.countTabs = (counts) => {
  show(counts);
  try { localStorage.setItem(COUNTED, JSON.stringify(counts)); } catch { /* as above */ }
};
globalThis.WDW.nameGuildTab = (text) => {
  tab.textContent = text || 'Guild';
  try { if (text) localStorage.setItem(NAMED, text); else localStorage.removeItem(NAMED); } catch { /* as above */ }
};
})();

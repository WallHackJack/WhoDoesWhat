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
globalThis.WDW.nameGuildTab = (text) => {
  tab.textContent = text || 'Guild';
  try { if (text) localStorage.setItem(NAMED, text); else localStorage.removeItem(NAMED); } catch { /* as above */ }
};
})();

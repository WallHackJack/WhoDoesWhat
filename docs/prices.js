// What one of each consumable costs: item id -> copper. Taken from Auctionator's last
// seen prices on Jack's realm on the date below, priced the way Data.lua does it
// (jujus as their E'ko, Demonic Runes as Dark Runes, Blasted Lands buffs and Crystal
// Charges as what they are made from). Nothing here updates by itself; prices
// pasted from WhoDoesWhat's Import window go over these in that browser.
(function (WDW) {
WDW.PRICES_DATE = '2026-12-28';
WDW.PRICES = {
  118: 5, 858: 25, 929: 78, 954: 88, 955: 75, 1180: 90, 1181: 25, 1477: 322,
  1478: 239, 1710: 319, 1711: 200, 1712: 90, 2289: 300, 2290: 269, 2454: 64, 2455: 10,
  2456: 15, 2458: 35, 2459: 250, 2862: 3, 2863: 166, 2871: 395, 3012: 160, 3013: 27,
  3239: 3, 3240: 149, 3241: 410, 3383: 100, 3385: 30, 3387: 6950, 3388: 248, 3390: 343,
  3824: 1197, 3825: 325, 3826: 459, 3827: 140, 3829: 1960, 3928: 345, 4390: 358, 4419: 200,
  4421: 1231, 4422: 445, 4424: 594, 4425: 185, 4426: 679, 4623: 650, 5206: 218, 5631: 56,
  5633: 160, 5634: 830, 6048: 349, 6049: 3500, 6050: 1450, 6051: 62, 6052: 300, 6149: 200,
  6373: 75, 7676: 205, 7964: 271, 7965: 272, 8410: 15767, 8412: 69510, 8949: 638, 8951: 596,
  8956: 1694, 9036: 900, 9088: 4294, 9155: 3347, 9179: 2371, 9187: 1300, 9206: 5002, 9224: 7102,
  9264: 5790, 10305: 311, 10306: 290, 10307: 1112, 10308: 489, 10309: 1096, 10310: 3363, 10507: 693,
  10646: 5799, 11566: 2497, 12190: 250, 12217: 3100, 12404: 597, 12450: 1290, 12451: 7860, 12455: 1288,
  12457: 1290, 12458: 1400, 12459: 4200, 12460: 28800, 12643: 605, 12662: 13900, 13442: 7760,
  13443: 3495, 13444: 8999, 13445: 1350, 13446: 2295, 13452: 3724, 13453: 13488, 13454: 8718, 13455: 3369,
  13456: 4095, 13457: 5787, 13458: 12499, 13459: 5994, 13461: 6988, 13506: 79990, 13510: 169000, 13511: 178879,
  13512: 171146, 13513: 109095, 15993: 4939, 16005: 19900, 17708: 3100, 18253: 22500, 18262: 34999, 18588: 1698,
  18641: 2215, 19440: 719, 20520: 13900, 20744: 378, 20745: 550, 20746: 1978, 20747: 1300, 20750: 6000,
  21114: 320, 21151: 1250, 21546: 3198, 241650: 1869, 246948: 12228, 247754: 200, 250328: 15661, 250329: 5099, 250330: 125,
  250331: 719, 250332: 4910, 250333: 4078, 250334: 1810, 250335: 3788, 250336: 9099, 250337: 12495, 250338: 13499,
  250339: 150, 250340: 431, 250341: 7150, 250342: 400, 250343: 6193, 250344: 312, 250345: 417, 250346: 1186,
  250347: 5347, 250348: 11880, 250349: 1105, 250350: 9996, 250351: 9698, 250353: 404, 250354: 898, 250932: 60,
  250933: 196, 250934: 444, 250935: 975, 250936: 3930, 250937: 8715, 250938: 115, 250939: 315, 250940: 1200,
  250941: 2999, 250942: 8617, 250943: 8555, 250944: 160, 250945: 350, 250946: 1399, 250947: 42, 250948: 4414,
  250949: 8901, 250954: 5892, 250955: 1293, 260798: 5034, 260814: 17998, 260816: 37500, 274273: 266969, 274274: 369990,
  274275: 280000, 274276: 309475,
  13928: 221, 13932: 390, 13935: 620, 249870: 1047, 249876: 1342, 250069: 1447, 250070: 1425, 250075: 1500, 250081: 840, 267341: 1336,
};
// One enchanting oil does five weapons, so a use costs a fifth of one. Prices, here, pasted
// or in a shared link, are always for the whole oil; only what a use costs is split.
WDW.CHARGES = { 20744: 5, 20745: 5, 20746: 5, 20747: 5, 20748: 5, 20749: 5, 20750: 5 };
// Conjured, so free rather than unpriced.
WDW.FREE = [5509, 5510, 5511, 5512, 9421];

// WhoDoesWhat's ExportConsumePrices: "WDWPRICES1 2026-12-29 118=5 929=78".
const OWN = 'wdw.prices';
const read = (text) => {
  const m = /^\s*WDWPRICES1 (\d{4}-\d\d-\d\d)((?: \d{1,7}=\d{1,10})+)\s*$/.exec(text || '');
  return m && { date: m[1], prices: Object.fromEntries(m[2].trim().split(' ').map((p) => p.split('=').map(Number))) };
};
let own = read(localStorage.getItem(OWN));
// The date of the visitor's own prices, or null.
WDW.ownPrices = () => own && own.date;
// Takes the pasted text, or '' to go back to the list above; false if it isn't prices.
WDW.setOwnPrices = (text) => {
  const got = read(text);
  if (text && !got) return false;
  own = got;
  // A saved file may have nowhere to keep them past this visit.
  try { if (got) localStorage.setItem(OWN, text.trim()); else localStorage.removeItem(OWN); } catch (e) { console.warn(e); }
  return true;
};
WDW.ownPrice = (item) => (own ? own.prices[item] : undefined);
WDW.listPrice = (item) => (own && own.prices[item]) ?? WDW.PRICES[item];
})(globalThis.WDW = globalThis.WDW || {});

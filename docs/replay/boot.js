// Starts a boss replay inside the site's Replay tab (../replay-tab.js). Everything else in this
// folder comes from the replay engine by Tools/SyncReplays.py; this file is the site's own.
//
// The address has `fight`, the folder in fights/, and `v`, the site's version. The page around this
// one gives the pull: `WDW.replayPull(window)`, see replay-tab.js. This file's own address never
// changes, so keep it working with the engine before and after a change.
globalThis.REPLAY = globalThis.REPLAY || {};
(async () => {
  'use strict';
  const R = globalThis.REPLAY, asked = new URLSearchParams(location.search), v = `?v=${asked.get('v') || ''}`, fight = asked.get('fight') || '', plain = asked.has('plain'), LOOK = 'wdw.replay-look';
  const kept = (value) => { try { if (value === undefined) return localStorage.getItem(LOOK); localStorage.setItem(LOOK, value); } catch (_) { } return null; };
  const load = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src + v; e.onload = ok; e.onerror = () => no(new Error('could not load ' + src)); document.body.append(e); });
  // When the fight is left, its pictures go at once: a big room takes some hundred megabytes, more so in 3D,
  // and the browser may take its time to clear up after a frame.
  const made = new Set(), make = document.createElement;
  document.createElement = function (...a) { const e = make.apply(this, a); if (e instanceof HTMLCanvasElement) made.add(new WeakRef(e)); return e; };
  addEventListener('pagehide', (e) => {
    if (e.persisted) return;
    const three = document.getElementById('map3d'), gl = three && globalThis.THREE && three.getContext('webgl2'), lose = gl && gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    for (const c of [...[...made].map((r) => r.deref()).filter(Boolean), ...document.querySelectorAll('canvas:not(#map3d)')]) c.width = c.height = 0;
  });
  try {
    if (parent === window || !/^[a-z-]+$/.test(fight)) { parent === window && location.replace('../'); return; }
    await load('util.js');
    const { pull, pictures, face, faces, keep, grades } = await parent.WDW.replayPull(window), own = {};
    R.load = load;
    R.pull = pull;
    R.keep = keep;
    R.grades = grades;
    R.over = () => parent.WDW.replayOver(window);
    // What the game says about a buff, debuff or ability (tips.js): its own text, or that of the item it comes from.
    R.about = (name) => { const W = parent.WDW, text = W.about(name).replace(/^<\d+>$/, '') /* the game had none */, item = !text && Object.values(W.SPELLS).find((q) => q[1] === name); return text ? { text } : item && W.TIPS[item[0]] ? { rows: W.TIPS[item[0]].slice(1) } : null; };
    // Its ability icons, on one sheet as the engine wants them.
    const sheet = document.createElement('canvas'), c = sheet.getContext('2d');
    sheet.width = 768;
    sheet.height = 48 * pull.rows;
    await Promise.all(pictures.map((src, i) => new Promise((done) => { const img = new Image(); img.onload = () => { c.drawImage(img, i % 16 * 48, (i / 16 | 0) * 48, 48, 48); done(); }; img.onerror = done; img.src = src; })));
    own[`fights/${pull.id}/icons.webp`] = URL.createObjectURL(await new Promise((done) => sheet.toBlob(done)));
    own[`fights/${pull.id}/face.webp`] = face;
    for (const icon in faces) own[`art/${icon}.webp`] = faces[icon];
    R.file = (path) => own[path] || path + v;
    // 2D or 3D, as the visitor had it the last time.
    history.replaceState(null, '', `#${fight}${kept() === '3d' ? '/3d' : ''}`);
    document.getElementById('looks').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) kept(b.dataset.v); });
    // The whole screen, with the fights to pick from: that is the page around this one.
    const outer = parent.document, whole = document.createElement('button');
    if (outer.fullscreenEnabled) {
      const tell = () => { whole.textContent = outer.fullscreenElement ? 'Leave full screen' : 'Full screen'; };
      whole.id = 'whole';
      whole.addEventListener('click', () => { outer.fullscreenElement ? outer.exitFullscreen() : frameElement.parentElement.requestFullscreen().catch(() => {}); });
      outer.addEventListener('fullscreenchange', tell);
      addEventListener('pagehide', () => outer.removeEventListener('fullscreenchange', tell));
      tell();
      document.querySelector('.row').append(whole);
    }
    const at = `fights/${fight}/`;
    await load('core.js');
    for (const file of ['model.js', 'sprites.js', 'fight.js']) await load(at + file);
    // Without what is special to the boss: when that can't make sense of this pull.
    if (plain) R.setup = () => ({ bars: [0] });
    R.fight.start();
    // A mistake in one picture must not stop the rest.
    const said = new Set(), careful = (name, otherwise) => { const f = R.fight[name]; if (f) R.fight[name] = (...a) => { try { return f(...a); } catch (e) { if (!said.has(name + e.message)) { said.add(name + e.message); console.error(`${fight}, ${name}:`, e); } return otherwise; } }; };
    for (const [name, otherwise] of [['effects', undefined], ['tint', null], ['lift', 0], ['dragged', false], ['raised', 0]]) careful(name, otherwise);
    for (const file of ['ground.js', 'hunters.js', 'owed.js', 'slashes.js', 'gadgets.js', 'shields.js', 'pump.js', 'warn.js', 'tips.js']) await load(file).catch(console.error);
    for (const file of ['beat.js', 'raidfx.js', 'room2d.js', 'view2d.js', 'main.js']) await load(file);
    if (!R.debug) throw new Error('main.js did not run');
    // How far down the fights to pick from reach, for what the player puts in the same corner (deaths.js).
    Object.defineProperty(R, 'above', { get() { const row = outer.querySelector('#boss-picks > div'), f = frameElement.getBoundingClientRect(); return row ? (row.getBoundingClientRect().bottom - f.top) * innerWidth / f.width + 12 : 0; } });
  } catch (e) {
    console.error(`${fight}:`, e);
    if (!plain && R.pull) return location.replace(location.pathname + location.search + '&plain');
    const box = document.getElementById('load');
    if (box) box.textContent = 'This replay could not start.';
  }
})();

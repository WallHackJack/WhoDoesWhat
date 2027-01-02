// Starts a boss replay inside the site's Replay tab (../replay-tab.js). Everything else in this
// folder comes from the replay engine by Tools/SyncReplays.py; this file is the site's own.
//
// The address has `fight`, the folder in fights/, and `v`, the site's version. The page around this
// one gives the pull: `WDW.replayPull(window)`, see replay-tab.js. This file's own address never
// changes, so keep it working with the engine before and after a change.
//
// With `show` (`show=3d` for 3D) it is the moving background of the front page (../front.js) instead:
// only the fight, nothing to press, and it waits for the page to start it. With `bar` too it is the
// front page's beat bar: the fight dimmed behind it, and `REPLAY.show` shuts the bar down and boots it
// up again with another raider. A frame with a `pull` of its own gives that (../live.js).
globalThis.REPLAY = globalThis.REPLAY || {};
(async () => {
  'use strict';
  const R = globalThis.REPLAY, asked = new URLSearchParams(location.search), v = `?v=${asked.get('v') || ''}`, fight = asked.get('fight') || '', plain = asked.has('plain'), show = asked.has('show'), bar = asked.has('bar'), LOOK = 'wdw.replay-look';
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
  // On a page that hides the player it asks for no frames either, it only looks now and then whether it is seen again.
  const real = requestAnimationFrame.bind(window), ask = (f) => (frameElement.offsetWidth ? real(f) : setTimeout(ask, 250, f)); // `innerWidth` stays what it was
  globalThis.requestAnimationFrame = ask;
  try {
    if (parent === window || !/^[a-z-]+$/.test(fight)) { parent === window && location.replace('../'); return; }
    await load('util.js');
    const { pull, pictures, face, faces, keep, grades, low } = await (frameElement.pull ? frameElement.pull() : show ? parent.WDW.showPull(fight, bar) : parent.WDW.replayPull(window)), own = {};
    // The parts about one raider's play aren't seen there.
    R.load = show ? (src) => (bar ? /^(meter|deaths|finale|warn|tips)\b/ : /^(spec|moments?|meter|deaths|finale|warn|tips)\b/).test(src) ? Promise.resolve() : load(src) : load;
    R.pull = pull;
    R.keep = keep;
    R.grades = grades;
    R.over = () => { if (!show) parent.WDW.replayOver(window); };
    if (show) document.documentElement.append(Object.assign(document.createElement('style'), { textContent: '#stage > :not(#map2d, #map3d, #over), #load { display: none !important; } #stage { pointer-events: none; }'
      + `#stage > #foot { display: block !important; visibility: hidden; height: ${low}px; padding: 0; } #foot > * { display: none; }` /* what the page lays over the lower edge */ + (bar ? '#stage > #wasted { display: block !important; visibility: visible; background: linear-gradient(#060a1420, #060a1496); transition: background-color .4s; } #wasted.off { background-color: #060a14; } #wasted b { display: none; }' : '') }));
    // The list of raiders is folded in or out as the page wants it, not as the visitor left it in the Replay tab.
    if (show) { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'replay-raid' ? bar ? '0' : '1' : get.call(this, k); }; }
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
    history.replaceState(null, '', `#${fight}${(show ? asked.get('show') : kept()) === '3d' ? '/3d' : ''}`);
    document.getElementById('looks').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) kept(b.dataset.v); });
    // The whole screen, with the fights to pick from: that is the page around this one.
    const outer = parent.document, whole = document.createElement('button');
    if (outer.fullscreenEnabled && !show) {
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
    if (/^(nythus|council)$/.test(fight)) await load('hall.js'); // the room those two share
    for (const file of ['model.js', 'sprites.js', 'fight.js']) { await load(at + file); if (file === 'model.js' && fight === 'council') await load('fights/nythus/model.js'); } // he looms behind them
    // Without what is special to the boss: when that can't make sense of this pull.
    if (plain) R.setup = () => ({ bars: [0] });
    R.fight.start();
    // A mistake in one picture must not stop the rest.
    const said = new Set(), careful = (name, otherwise) => { const f = R.fight[name]; if (f) R.fight[name] = (...a) => { try { return f(...a); } catch (e) { if (!said.has(name + e.message)) { said.add(name + e.message); console.error(`${fight}, ${name}:`, e); } return otherwise; } }; };
    for (const [name, otherwise] of [['effects', undefined], ['tint', null], ['lift', 0], ['dragged', false], ['raised', 0]]) careful(name, otherwise);
    for (const file of ['ground.js', 'hunters.js', 'owed.js', 'slashes.js', 'gadgets.js', 'shields.js', 'pump.js', 'warn.js', 'tips.js']) await R.load(file).catch(console.error);
    for (const file of ['beat.js', 'raidfx.js', 'room2d.js', 'view2d.js']) await load(file);
    if (show) { // no compass, which goes away when the camera is taken somewhere (`k`), and no beat bar, or one that can be switched off
      const view2d = R.view2d, { draw } = R.beat;
      R.view2d = async (...a) => { const view = await view2d(...a), { draw } = view; view.draw = (t, ctx, o) => draw.call(view, t, ctx, { ...o, cam: { ...o.cam, k: 1 } }); return view; };
      if (!bar) R.beat = { height: () => 0, draw() { } };
      else {
        let on = false, since = -1e9; const dark = document.getElementById('wasted'), { cl, ease } = R; dark.className = 'off';
        // Like an old screen: a bright line runs out to both sides and opens, or falls shut and runs in.
        R.beat.draw = function (c, t, who, box, more) {
          const s = (performance.now() - since) / 1000, p = on ? cl(s / .7) : 1 - cl(s / .45); if (p <= 0) return;
          const wide = ease(cl(p / .45)), high = Math.max(.012, ease(cl((p - .35) / .65))), h = this.height(box.w), x = box.x + box.w / 2, y = box.y + h * .6;
          c.save(); c.translate(x, y); c.scale(wide, high); c.translate(-x, -y); draw.call(this, c, t, who, box, more); c.restore();
          if (p < 1) { const w = box.w * wide, g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0), k = h * .5 * high; for (const [at, col] of [[0, '#8fd0ff00'], [.15, '#8fd0ff'], [.5, '#fff'], [.85, '#8fd0ff'], [1, '#8fd0ff00']]) g.addColorStop(at, col); c.save(); c.fillStyle = g; c.globalAlpha = (1 - p) * .8; c.fillRect(x - w / 2, y - k, w, k * 2); c.globalAlpha = 1 - p * p; c.shadowColor = '#6fc0ff'; c.shadowBlur = 24; c.fillRect(x - w / 2, y - 2, w, 4); c.restore(); }
        };
        R.show = { on(who, t) { on = true; since = performance.now() + 120; dark.className = ''; R.fight.raid.forEach((r, i) => { r.called = r.called || r.name; r.name = i === who ? r.called : ''; }); R.debug.draw(t, who); R.debug.play(true); }, off() { if (on) { on = false; since = performance.now(); dark.className = 'off'; } } };
      }
    }
    await load('main.js');
    if (!R.debug) throw new Error('main.js did not run');
    if (show) R.debug.calm(!frameElement.pull); // a guild's own raiders have their names over them
    // How far down the fights to pick from reach, for what the player puts in the same corner (deaths.js).
    Object.defineProperty(R, 'above', { get() { const row = outer.querySelector('#boss-picks > div'), f = frameElement.getBoundingClientRect(); return row ? (row.getBoundingClientRect().bottom - f.top) * innerWidth / f.width + 12 : 0; } });
  } catch (e) {
    console.error(`${fight}:`, e);
    if (!plain && R.pull) return location.replace(location.pathname + location.search + '&plain');
    const box = document.getElementById('load');
    if (box) box.textContent = 'This replay could not start.';
  }
})();

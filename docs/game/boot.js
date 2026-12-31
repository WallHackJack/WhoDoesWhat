// A boss of the site's replays to play against: the menu, then the engine, then the game.
globalThis.REPLAY = globalThis.REPLAY || {};
(async () => {
  'use strict';
  const G = globalThis.GAME = globalThis.GAME || {}, R = globalThis.REPLAY, v = document.currentScript.src.split('?')[1] || '', $ = (id) => document.getElementById(id), KEEP = 'wdw.game', form = $('setup'), go = $('go');
  // GitHub lets a browser keep the page for ten minutes, so ask for the page itself: if it is a newer one, load that.
  const mine = v.replace('v=', ''); $('version').textContent = mine;
  fetch('./', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((s) => { const now = (s.match(/boot\.js\?v=(\d+)/) || [])[1]; if (!now || +now <= +mine || G.game || sessionStorage.getItem('wdw.game-new') === now) return; sessionStorage.setItem('wdw.game-new', now); location.reload(); }).catch(() => {});
  // Full screen: the button in the corner, or Alt+Enter. Once on, a new pull goes back to it by itself.
  const FULL = 'wdw.game-full', page = document.documentElement, likes = () => { try { return localStorage.getItem(FULL) === '1'; } catch (_) { return false; } }, fill = () => { if (!document.fullscreenElement && page.requestFullscreen) page.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
  const full = () => { const on = !document.fullscreenElement; try { localStorage.setItem(FULL, on ? '1' : '0'); } catch (_) { } if (on) fill(); else { G.left = true; document.exitFullscreen(); } };
  $('full').addEventListener('click', (e) => { e.currentTarget.blur(); full(); }); addEventListener('keydown', (e) => { if (e.altKey && e.code === 'Enter') { e.preventDefault(); if (!e.repeat) full(); } });
  const load = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = `${src}?${v}`; e.onload = ok; e.onerror = () => no(new Error('could not load ' + src)); document.body.append(e); });
  let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (_) { }
  form.mates.value = kept.mates || 'flawless'; form.aims.value = kept.aims || 'log'; form.boss.value = kept.boss || 'sonya';
  for (const f of ['../classes.js', '../spells.js', '../abilities.js', '../replays.js', '../replay/fights.js', '../replay/util.js', '../replay/deaths.js', 'pull.js', 'specs.js']) await load(f); for (const f of [...G.SPECFILES, 'sonya.js', 'chillhowl.js']) await load(f);
  G.use(kept.spec || 'subtlety'); // the menu may choose another with G.use(id) before the pull starts

  // ---- the menu ----
  let kills = [], pull = null, asked = 0;
  const day = (at) => new Date(at * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const pick = async () => {
    const mine = ++asked, k = kills[form.pull.value]; go.disabled = true; let got; try { got = k ? await G.keptPull(G.boss, k) : G.boss.practice(); } catch (e) { console.error(e); if (mine === asked && k) { form.pull.value = 'none'; return pick(); } return null; } if (mine !== asked) return null; pull = got;
    form.who.textContent = ''; const l = pull.raid.map((r, i) => ({ r, i })).filter((q) => q.r.role !== 'tank'), rank = ({ r }) => (r.cls === 'Rogue' ? r.spec === 'Subtlety' ? 0 : 1 : r.role === 'melee' ? 2 : r.role === 'ranged' ? 3 : 4); l.sort((a, b) => rank(a) - rank(b)); for (const { r, i } of l) { const s = `${r.spec} ${r.cls}`; form.who.add(new Option(r.name.includes(r.cls) ? r.name : `${r.name}, ${s}`, i)); } go.disabled = false; return pull;
  };
  // Another boss: its face, its name and its kills
  const face = async () => {
    const mine = ++asked, B = G.boss = G.BOSSES[form.boss.value] || G.BOSSES.sonya; go.disabled = true; document.title = $('title').textContent = B.name; let l = []; try { l = await G.kills(B); } catch (e) { console.error(e); } if (mine !== asked) return;
    kills = l; form.pull.textContent = ''; kills.forEach((k, i) => form.pull.add(new Option(`${B.raid}, ${day(k.at)}`, i))); form.pull.add(new Option('Practice pull', 'none')); await pick();
  };
  form.pull.addEventListener('change', pick); for (const e of form.boss) e.addEventListener('change', face); await face();
  await new Promise((ok) => form.addEventListener('submit', (e) => { e.preventDefault(); if (!pull) return; if (likes()) fill(); ok(); }));
  const B = G.boss, how = { spec: G.spec.id, boss: B.id, mates: form.mates.value, aims: form.aims.value }, me = +form.who.value; try { localStorage.setItem(KEEP, JSON.stringify(how)); } catch (_) { }
  go.disabled = true; go.textContent = 'Loading…'; await new Promise((ok) => setTimeout(ok, 30));

  // ---- the engine, as the replays load it ----
  try {
    G.ground = B.ground; G.sight = () => 1; $('target').querySelector('img').src = `../art/bosses/${B.enc}.webp`; const { D, plan } = G.prepare(pull, me); R.pull = D; R.file = (p) => `../replay/${p}?${v}`; const E = '../replay/';
    await load(E + 'core.js'); for (const f of ['model.js', 'sprites.js', 'fight.js']) await load(`${E}fights/${B.id}/${f}`); R.fight.start(); await load(E + 'room2d.js'); await load(E + 'raidfx.js');
    for (const f of ['three.min.js', 'kit3d.js', 'scene.js', 'raiders.js', 'fig-kit.js', 'fig-alliance.js', 'fig-horde.js', 'fig-weapons.js', 'fig-plate.js', 'fig-cloth.js', 'fig-forms.js', 'fig-priest.js', 'figures.js']) await load(E + f);
    for (const f of ['sim.js', ...(G.spec.files || []), ...B.files, 'view.js', 'hud.js', 'grade.js', 'mark.js', 'death.js']) await load(f); for (const f of G.gradeNeeds) await load('../' + f); for (const f of G.spec.late || []) await load(f); $('stage').classList.add('spec-' + G.spec.id, 'role-' + G.spec.role); $('hud').hidden = false; $('menu').remove(); play(plan, how);
  } catch (e) { console.error(e); go.textContent = 'This pull could not start.'; }

  function play(plan, how) {
    const g = G.sim(plan, how), world = $('world'), view = G.view(world, g), hud = G.hud(g, view), grade = G.grade(g), mark = G.mark(g), death = G.death(g, view, hud), keys = {}, held = new Set(), mouse = { l: false, r: false, x: 0, y: 0, far: 0, side: 0, rise: 0 }, shade = $('shade'), card = $('card'); let paused = false, ended = false, fell = 0; G.game = g; G.see = view; G.live = grade;
    const size = () => view.size(innerWidth, innerHeight); size(); addEventListener('resize', size);
    const fresh = () => { g.reset(); view.look.yaw = g.P.f; view.look.pitch = .34; Object.assign(view.look, { x: g.P.x, y: 0, z: g.P.z }); shade.hidden = true; paused = ended = false; }; fresh();
    const steer = () => { const h = (k) => +held.has(k); keys.fwd = Math.max(h('KeyW'), h('ArrowUp'), +(mouse.l && mouse.r)); keys.back = Math.max(h('KeyS'), h('ArrowDown')); keys.left = h('KeyA'); keys.right = h('KeyD'); };
    const show = (title, cls, line, list) => { card.textContent = ''; const add = (t, s, c) => { const e = document.createElement(t); if (s) e.textContent = s; if (c) e.className = c; card.append(e); return e; }; add('h2', title, cls); if (line) add('p', line); const row = add('div'); list.forEach(([s, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; if (!i) b.className = 'main'; b.addEventListener('click', f); row.append(b); }); shade.hidden = false; drop(); };
    const drop = () => { mouse.l = mouse.r = false; mouse.side = mouse.rise = 0; $('stage').classList.remove('turning'); }, leave = () => location.reload(), pause = () => { if (ended) return; paused = true; held.clear(); hud.bind(false); show('Paused', 'won', '', [['Go on', () => { paused = false; shade.hidden = true; if (likes()) fill(); }], ['Change keys', change], ['Restart', fresh], ['Menu', leave]]); };
    function change() { hud.bind(true); show('Keys', 'won', 'Point at a button and press a key or a mouse button, or turn the wheel', [['Done', pause], ['Back to the first layout', () => hud.unset()]]); shade.style.pointerEvents = 'none'; card.style.pointerEvents = 'auto'; }
    // Esc leaves full screen before the page hears of it, so leaving opens the menu, as Esc does without it.
    $('open').hidden = false; $('open').addEventListener('click', (e) => { e.currentTarget.blur(); if (hud.binding || !paused) pause(); }); document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) return; if (G.left) G.left = false; else if (!paused) pause(); });
    addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.preventDefault(); if (hud.binding) pause(); else if (paused) { paused = false; shade.hidden = true; } else pause(); return; } if (e.ctrlKey || e.altKey || e.metaKey) return; if (death.on && e.code === 'Enter') { e.preventDefault(); if (!e.repeat) fresh(); return; } if (e.code === 'Tab') { if (shade.hidden) { e.preventDefault(); if (!e.repeat) g.tab(); } return; }
      if (hud.binding) { if (hud.key(e.code, e.shiftKey)) e.preventDefault(); return; } if (paused || ended) return; if (/^(Key|Digit|Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.code === 'Space') { keys.jump = !e.repeat; return; } held.add(e.code); if (!e.repeat && hud.key(e.code, e.shiftKey)) return; if (/^(Equal|NumpadAdd)$/.test(e.code)) zoom(.89); else if (/^(Minus|NumpadSubtract)$/.test(e.code)) zoom(1.12); });
    addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => { held.clear(); drop(); });
    // The mouse: left looks round, right turns the player along, both run. The side buttons never leave the page.
    const side = (e) => { if (e.button === 1 || e.button > 2) e.preventDefault(); }; /* not pointerdown: that would keep the press itself from the page */ for (const k of ['mousedown', 'mouseup', 'auxclick']) addEventListener(k, side, true); addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousedown', (e) => { if (e.button === 1 || e.button > 2) { if (!paused && !ended || hud.binding) hud.key('M' + (e.button === 1 ? 3 : e.button + 1), e.shiftKey); return; } if (paused || ended || e.target !== world) return; if (e.button === 0) mouse.l = true; else { mouse.r = true; if (!g.P.dead) g.P.f = view.look.yaw; } mouse.far = 0; mouse.x = e.clientX; mouse.y = e.clientY; });
    addEventListener('mouseup', (e) => { if (e.button === 0 && mouse.l || e.button === 2 && mouse.r) { if (mouse.far < 6 && !paused && !ended) { const u = at(mouse.x, mouse.y); if (u) { g.P.foe = u.i; if (e.button === 2) g.P.auto = true; } } } if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; if (!mouse.l && !mouse.r) drop(); });
    // No pointer lock: Firefox puts a big notice over the game each time. At the edge of the screen, where the mouse can't go on, the camera does.
    const turn = (dx, dy) => { view.look.yaw -= dx * .005; view.look.pitch = R.cl(view.look.pitch + dy * .004, -.25, 1.35); if (mouse.r && !g.P.dead) g.P.f = view.look.yaw; };
    addEventListener('mousemove', (e) => { if (!mouse.l && !mouse.r) return; mouse.far += Math.abs(e.movementX) + Math.abs(e.movementY); if (mouse.far > 6) $('stage').classList.add('turning'); const l = screen.availLeft || 0, t = screen.availTop || 0, near = (a, b) => Math.abs(a - b) < 2; mouse.side = near(e.screenX, l) ? -1 : near(e.screenX, l + screen.width - 1) ? 1 : 0; mouse.rise = near(e.screenY, t) ? -1 : near(e.screenY, t + screen.height - 1) ? 1 : 0; turn(e.movementX, e.movementY); });
    // One notch of the wheel is one press. With Ctrl, or if no button has the wheel, it moves the camera; so do + and -. Shift turns the wheel sideways in some browsers.
    const zoom = (k) => { view.look.dist = R.cl(view.look.dist * k, 4, 40); }, roll = { sum: 0, at: 0 };
    addEventListener('wheel', (e) => { if (e.target.closest && e.target.closest('#card')) return; e.preventDefault(); const d = (e.deltaY || e.deltaX) * (e.deltaMode ? 33 : 1); if (!d) return; if (e.ctrlKey) return zoom(d > 0 ? 1.12 : .89); if (performance.now() - roll.at > 250 || d * roll.sum < 0) roll.sum = 0; roll.at = performance.now(); roll.sum += d; if (Math.abs(roll.sum) < 40) return; roll.sum = 0; if (!hud.binding && (paused || ended)) return; if (!hud.key(d < 0 ? 'WU' : 'WD', e.shiftKey) && !hud.binding) zoom(d > 0 ? 1.12 : .89); }, { passive: false });
    const at = (x, y) => { let best = null, d = 90; for (const u of g.foes()) { const p = g.state(u, g.t), [a, b, ok] = view.proj(p.x, view.tall(u) * .5, p.z); if (!ok) continue; const [, top] = view.proj(p.x, view.tall(u), p.z), q = Math.hypot(a - x, (b - y) * .6) - Math.abs(b - top) * .5; if (q < d) { d = q; best = u; } } return best && d < 40 ? best : null; };
    const end = () => { const dead = death.on; ended = true; held.clear(); drop(); const won = g.over === 'won', time = Math.max(1, won ? g.won : g.P.dead ? g.P.dead.t : g.t), n = g.done[g.me], verdict = grade.verdict(), again = ['Again', fresh]; const line = `${won || dead ? '' : g.P.dead ? `${g.P.dead.by}, ` : ''}${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}. ${Math.round(n / time).toLocaleString('en-US')} damage a second${verdict ? `. Grade ${verdict.letter}, ${verdict.score}` : ''}`, add = (s, c) => { const p = document.createElement('p'); if (c) p.className = c; p.textContent = s; card.insertBefore(p, card.lastChild); }; if (dead) add(line); else show(won ? 'Victory' : 'Wasted', won ? 'won' : 'lost', line, [again, ['Menu', leave]]); if (verdict) for (const s of verdict.tips) add(s, 'tips'); };
    let was = performance.now(); const frame = (now) => { requestAnimationFrame(frame);
      const dt = Math.min(.05, Math.max(0, now - was) / 1000); was = now; shade.style.pointerEvents = hud.binding ? 'none' : '';
      if (!paused) { steer(); if (mouse.side || mouse.rise) turn(mouse.side * 550 * dt, mouse.rise * 250 * dt); const spin = (held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0); if (spin && !g.P.dead) { g.P.f += spin * 3 * dt; view.look.yaw += spin * 3 * dt; } else if ((keys.fwd || keys.left || keys.right) && !mouse.l && !mouse.r) view.look.yaw = R.turn(view.look.yaw, g.P.f, 1 - Math.exp(-dt * 3)); g.step(dt * death.pace(), keys); death.update(dt); if (g.P.dead && !death.on) { fell = now; death.begin(); ended = true; held.clear(); show('Wasted', 'lost', '', [['Again', fresh], ['Menu', leave]]); } /* the buttons at once, the grade a moment later */ if (fell && death.on && now - fell > 1200) { fell = 0; end(); } if (g.over && !ended && g.now - g.ended > (g.over === 'won' ? 3.2 : 1.4)) end(); }
      view.draw(dt); hud.update(); hud.numbers(G.ctx); death.draw(); grade.update(paused ? 0 : dt); mark.update();
    }; requestAnimationFrame(frame);
  }
})().catch((e) => { console.error(e); const b = document.getElementById('go'); if (b) b.textContent = 'This could not start.'; });

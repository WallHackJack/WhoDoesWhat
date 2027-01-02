// The opening screen: which boss, whose place the player takes, who else comes along and how they do. All of it is remembered, so a visit can start with one press of Pull.
(function (G) {
'use strict';
const KEEP = 'wdw.game', $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// A select with a list of our own over it. The select stays what the form knows; the page fills it as ever.
let drops = 0; const drop = (s) => {
  const box = el('div', 'drop'), b = el('button'), ul = el('ul'), id = `drop${++drops}`; let at = 0; b.type = 'button'; ul.id = id; ul.hidden = true; s.before(box); box.append(s, b, ul); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
  for (const [k, v] of [['role', 'combobox'], ['aria-haspopup', 'listbox'], ['aria-controls', id], ['aria-expanded', 'false']]) b.setAttribute(k, v); ul.setAttribute('role', 'listbox'); for (const k of ['aria-label', 'aria-labelledby']) if (s.hasAttribute(k)) { b.setAttribute(k, s.getAttribute(k)); ul.setAttribute(k, s.getAttribute(k)); }
  const write = (to, o) => { to.textContent = ''; to.title = o.title; to.append(el('b', '', o.dataset.name || o.text)); if (o.dataset.when) to.append(el('i', '', o.dataset.when)); };
  const mark = (i) => { at = Math.max(0, Math.min(s.length - 1, i)); [...ul.children].forEach((l, k) => l.classList.toggle('at', k === at)); const l = ul.children[at]; if (l) { b.setAttribute('aria-activedescendant', l.id); if (!ul.hidden) l.scrollIntoView({ block: 'nearest' }); } };
  const shut = () => { ul.hidden = true; b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); }, open = () => { ul.hidden = false; b.setAttribute('aria-expanded', 'true'); mark(s.selectedIndex); };
  const draw = () => { box.hidden = s.hidden; shut(); ul.textContent = ''; [...s.options].forEach((o, i) => { const l = el('li'); l.id = `${id}-${i}`; l.setAttribute('role', 'option'); l.setAttribute('aria-selected', i === s.selectedIndex); write(l, o); ul.append(l); }); const o = s.options[s.selectedIndex]; if (o) write(b, o); else b.textContent = ''; };
  const take = (i) => { shut(); if (i === s.selectedIndex) return; s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); };
  new MutationObserver(draw).observe(s, { childList: true, attributes: true, attributeFilter: ['hidden'] }); s.addEventListener('change', draw); draw();
  b.addEventListener('click', (e) => (ul.hidden ? open() : e.detail ? shut() : take(at))); b.addEventListener('blur', shut); // a click by key has no detail
  ul.addEventListener('mousedown', (e) => e.preventDefault()); ul.addEventListener('click', (e) => { const l = e.target.closest('li'); if (l) take([...ul.children].indexOf(l)); }); ul.addEventListener('mousemove', (e) => { const l = e.target.closest('li'); if (l && !l.classList.contains('at')) mark([...ul.children].indexOf(l)); });
  b.addEventListener('keydown', (e) => { const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: s.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); if (ul.hidden) open(); else mark(to); } else if (e.key === 'Escape' && !ul.hidden) { e.preventDefault(); e.stopPropagation(); shut(); } });
};
// The raids with their bosses in order, by encounter. Those with a file of their own (G.BOSSES) can be played, the rest wait in their place with a padlock. A boss of no raid here makes a group of its own, by its `raid`.
const RAIDS = [
  ['Barrow Deeps', [[3483, 'Well of Sorrow'], [3491, 'Chillhowl'], [3489, 'Khalith the Dreadspinner'], [3484, 'Amethrax'], [3486, 'Elder Tangleclaw'], [3485, 'Torment of the Sayaad'], [3487, "Del'lynar Songwood"], [3488, 'Umbrinoth'], [3490, 'Sonya Darkhallow']]],
  ["Onyxia's Lair", [[1084, 'Onyxia']]],
  ['Hyjal Summit', [[3337, 'Bandalar, Summit Guardian'], [3338, 'Old Gloomlurker'], [3345, 'Gharalis the Abyssal'], [3346, 'Kathris the Haunted'], [3341, 'Priestess of the Eclipse'], [3342, "The Restoration of Ala'ro"], [3343, 'Tracker Stillwind'], [3344, 'Ancient of Decay'], [3339, 'Time-Lost Battalion'], [3340, 'Sylvestris and Stormwraith'], [3347, 'Council of Thorns'], [3348, 'Nythus the Dreambound'], [3349, 'The Wild King']]],
];
const icon = (cls, spec) => `../art/icons/${WDW.CLASSES[cls].specs[spec]}.webp`, img = (src) => Object.assign(el('img'), { src, alt: '', draggable: false });

// Shows it and waits for Pull: { pull, me, how }
G.menu = async (load) => {
  const form = $('setup'), go = $('go'), stage = G.stage($('scene'), load, (id) => { $('menu').dataset.glow = id; }); G.shown = stage.state; let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (_) { }
  const save = () => { try { localStorage.setItem(KEEP, JSON.stringify(kept)); } catch (_) { } };

  // ---- the second screen (settings.js) ----
  const rows = $('rows'); G.settings.draw(rows);
  // Two screens: who one is and whom one fights, then the raid and how it goes. All of it is kept.
  const turn = (on) => { $('first').hidden = on; $('second').hidden = !on; $('menu').classList.toggle('two', on); (on ? go : $('play')).focus({ preventScroll: true }); };
  $('play').addEventListener('click', () => turn(true)); $('less').addEventListener('click', () => turn(false)); if (G.inside) $('play').textContent = 'Next'; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('.drop ul:not([hidden])') && $('second') && !$('second').hidden && !$('menu').classList.contains('going') && !document.querySelector('#import,#guide')) { e.preventDefault(); e.stopImmediatePropagation(); turn(false); } }, true);

  // ---- the bosses ----
  // A boss as it was before its nerf is one of its own in G.BOSSES (early: true, kin: the id of today's). It has no picture of its own: the switch above the pictures turns all of them into their early selves, and those without one get a padlock for that long.
  const early = {}; for (const B of Object.values(G.BOSSES)) if (B.early && G.BOSSES[B.kin]) early[B.kin] = B.id; if (G.BOSSES[kept.boss] && G.BOSSES[kept.boss].early) { kept.boss = G.BOSSES[kept.boss].kin; kept.early = true; }
  const version = (id) => (form.early.checked && early[id]) || id, open = Object.values(G.BOSSES).filter((B) => !(B.early && G.BOSSES[B.kin])), raids = RAIDS.map(([name, list]) => [name, list.flatMap(([enc, name]) => { const l = open.filter((B) => B.enc === enc); return l.length ? l : [{ enc, name, locked: true }]; })]), placed = new Set(raids.flatMap((r) => r[1]));
  for (const B of open) if (!placed.has(B)) { const r = raids.find((q) => q[0] === B.raid); if (r) r[1].push(B); else raids.push([B.raid, [B]]); }
  for (const [name, list] of raids) {
    const box = el('div', list.length > 9 ? 'raid long' : 'raid'), row = el('div'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); box.append(el('h3', '', name), row); $('bosses').append(box);
    for (const B of list) { const l = el(B.locked ? 'span' : 'label', B.locked ? 'locked' : ''); l.title = B.name + (B.locked ? ': locked' : ''); if (!B.locked) { const r = Object.assign(el('input'), { type: 'radio', name: 'boss', value: B.id }); r.setAttribute('aria-label', B.name); l.append(r); } l.append(img(B.face || `../art/bosses/${B.enc}.webp`)); if (B.tag) l.append(el('i', 'tag', B.tag)); row.append(l); }
  }

  // ---- the specs: those in G.SPECS can be played ----
  G.use(kept.spec || 'subtlety');
  const all = Object.entries(WDW.CLASSES).flatMap(([cls, { specs }]) => Object.keys(specs).map((spec) => ({ cls, spec, id: Object.keys(G.SPECS).find((q) => G.SPECS[q].cls === cls && G.SPECS[q].spec === spec) })));
  for (const { cls, spec, id } of [...all.filter((q) => q.id), ...all.filter((q) => !q.id)]) {
    const l = el(id ? 'label' : 'span', id ? '' : 'locked'); l.title = WDW.specName(cls, spec) + (id ? '' : ': locked'); if (id) { const r = Object.assign(el('input'), { type: 'radio', name: 'spec', value: id, checked: id === G.spec.id }); r.setAttribute('aria-label', l.title); l.append(r); }
    const coin = img(`../art/icons/classicon_${cls.toLowerCase()}.webp`); coin.className = 'coin'; l.append(img(icon(cls, spec)), coin); $('specs').append(l);
  }
  const named = () => { $('chosen').textContent = WDW.specName(G.spec.cls, G.spec.spec); $('chosen').style.color = G.spec.color; $('how').hidden = !G.GUIDES[G.spec.id]; G.trinkets.show($('trinkets'), G.spec); $('gist').textContent = (G.GUIDES[G.spec.id] || {}).gist || ''; }; named(); $('how').addEventListener('click', () => G.guide.open(G.spec.id)); $('keys').addEventListener('click', () => G.keys.open(named)); // the trinkets say their keys

  const best = () => G.scores.show($('best'), G.boss, G.spec.id, icon, form.gear.value, lucky()), lucky = () => form.aims.value === 'lucky', badges = () => { for (const r of document.querySelectorAll('#bosses input')) { const q = (G.scores.of(version(r.value), lucky())[G.spec.id] || {}).score, e = r.parentNode.querySelector('b') || r.parentNode.appendChild(el('b')); e.hidden = !q; e.className = q ? `q-${G.scores.letter(q.n)}` : ''; e.textContent = q ? G.scores.letter(q.n) : ''; } }; badges(); // the highest grade with this spec on each boss's picture
  // With the switch on: who can be picked, and another one if the chosen boss has no early self. Off again, it is the one from before.
  let left = null; const age = () => {
    const on = form.early.checked, has = (r) => !on || early[r.value] || G.BOSSES[r.value].endless, all = [...document.querySelectorAll('#bosses input')], now = all.find((r) => r.checked);
    for (const r of all) { const ok = !!has(r), l = r.parentNode; r.disabled = !ok; l.classList.toggle('locked', !ok); l.title = G.BOSSES[r.value].name + (ok ? '' : ': no pre-nerf version'); }
    if (now && now.disabled) { const near = [...now.closest('.raid').querySelectorAll('input')].concat(all).find((r) => !r.disabled && early[r.value]); if (near) { left = now.value; near.checked = true; } } else if (!on && left) { form.boss.value = left; left = null; }
  }; if (!Object.keys(early).length) form.early.disabled = true;
  setTimeout(() => G.scores.past().then((more) => { if (more && !go.disabled) { best(); badges(); } }).catch((e) => console.warn(e)), 300);

  // ---- the player's character (looks.js), before the boss ----
  const look = () => G.looks.of(G.spec, kept.looks), hero = () => { const l = look(); $('race').textContent = l.race; form.sex.value = l.sex; stage.hero(G.spec, l); }, wear = (o) => { kept.looks = { ...kept.looks, [G.spec.cls]: { ...look(), ...o } }; save(); hero(); };
  for (const [id, by] of [['race-back', -1], ['race-on', 1]]) $(id).addEventListener('click', () => wear({ race: G.looks.next(G.spec, look().race, by) }));
  // A long name gets smaller letters, never a second line: that would move everything over it.
  const letters = () => { const t = $('title'); if (!t) return; t.style.removeProperty('--fit'); t.style.setProperty('--fit', Math.min(1, t.clientWidth / (t.scrollWidth + 2))); }; addEventListener('resize', letters); document.fonts.ready.then(letters);
  const looks = (on) => { $('looks').hidden = !on; $('gear').setAttribute('aria-expanded', on); }; $('gear').addEventListener('click', () => looks($('looks').hidden)); addEventListener('pointerdown', (e) => { if (!$('looks') || $('looks').hidden || $('hero').contains(e.target)) return; looks(false); });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !$('looks') || $('looks').hidden) return; e.preventDefault(); e.stopImmediatePropagation(); looks(false); $('gear').focus({ preventScroll: true }); }, true);

  // ---- how hard the player hits: in BiS, as the guild's best tenth or its average is geared, or as the same spec did in the chosen log (wearer.js) ----
  let outfit = null, tried = 0; const more = (f) => { const n = Math.round(f * 100 - 100), what = G.spec.role === 'healer' ? 'heal' : 'hit'; return n ? `You ${what} ${Math.abs(n)}% ${n > 0 ? 'harder' : 'softer'} than in average gear` : `You ${what} as in average gear`; };
  // { outfit: for G.sim, says } of the chosen kind, or null
  const fit = async (kind) => {
    const S = G.spec, k = chosen(), P = own; if (!P) return null; let q; try { q = await G.gear.choose(kind, S, { P, enc: G.boss.enc, raid: k && k.raid, seat }); } catch (e) { console.warn(e); q = { f: 1, lacks: 'The gear could not be read:' }; }
    return { outfit: { kind, f: q.f, ...(q.name ? { name: q.name } : {}) }, says: q.rate ? `${q.name} did ${Math.round(q.rate).toLocaleString('en-US')} a second here. Play well and you do about the same.` : `${q.lacks ? q.lacks + ' ' : ''}${q.lacks ? more(q.f).replace('You', 'you') : more(q.f)}${q.name ? `, like ${q.name}` : ''}.` };
  };
  let seat = -1; const dress = async () => { const mine = ++tried; seat = place; const q = await fit(form.gear.value); if (mine !== tried || !q) return; outfit = q.outfit; $('worn').textContent = q.says; };
  let dressed = null; const clothes = () => (dressed = dress());

  // ---- the raid ----
  // A raid is from a log, which then says who is in it, or made up, and then one says so oneself
  const chosen = () => (form.from.value === 'log' ? kills[form.pull.value] : undefined), show = (log) => { $('second').dataset.from = log ? 'log' : 'made'; G.settings.fill(rows, kept, log); };
  let place = -1, kills = [], own = null, pull = null, asked = 0, guild = null;
  const day = (at) => new Date(at * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  // The place offered first: of one of the same spec, else class and role, else role
  const rank = (r) => { const s = G.spec, role = r.role === s.role; return role && r.cls === s.cls ? (r.spec === s.spec ? 0 : 1) : role ? 2 : r.role === 'healer' || s.role === 'healer' ? 4 : 3; };
  // How many healers come along: one or two, and any number up to MANY in a raid of 20 or more. What was chosen is kept for the next big raid while a small one is on show.
  const big = () => own.raid.length >= 20, most = (k) => (G.crewLimits ? G.crewLimits(own.raid.length)[k].to : k === 'healers' && big() ? 10 : 2), some = (k) => { const n = kept[k] | 0; return n > 0 && n <= most(k) ? n : 0; }, healers = () => some('healers'), tanks = () => some('tanks');
  // How many come along, where the boss's file leaves one the choice (sizes: { from, to, by, usual })
  const size = () => { const z = G.boss.sizes, n = kept.size; return !z ? undefined : n >= z.from && n <= z.to ? n : z.usual; }, sizes = () => { const z = G.boss.sizes, box = $('size'), l = box.lastChild; box.hidden = !z; if (z && box.contains(document.activeElement)) return; l.textContent = ''; if (z) for (let n = z.from; n <= z.to; n += z.by) { const b = el('label'); b.append(Object.assign(el('input'), { type: 'radio', name: 'size', value: n, checked: n === size() }), el('span', '', n)); l.append(b); } };
  // The raiders as they will be, with the one whose place it is in gold
  const people = () => {
    // Whose place it is comes first, as the others make up for it: with the log's names, which stay whoever fills the raid
    if (G.boss.seat) { pull = own; go.disabled = false; clothes(); return; } // a boss's file can say for itself where the player stands
    // With a log and its own raid one picks whom to replace, among those who do what the chosen spec does. Nobody moves: the player is a token on that raider's place. A raid that is made up has the player in it from the start.
    const o = own.raid, log = chosen(), want = log ? { healers: 0, tanks: 0 } : { healers: healers(), tanks: tanks() }, job = (r) => (/tank|healer/.test(r.role) ? r.role : 'damage'), all = o.map((r, i) => i), same = all.filter((i) => job(o[i]) === job(G.spec)), first = (same.length ? same : all).slice().sort((a, b) => rank(o[a]) - rank(o[b]))[0], swaps = !!log, open = !swaps ? [] : same.length ? same : [first];
    const at = place = open.includes(kept.slot) && o[kept.slot].name === kept.name ? kept.slot : open.find((i) => o[i].name === kept.name) ?? first;
    const crew = G.muster(own, want, at, G.spec.role); pull = !log && form.fill.value === 'guild' && guild && guild.people.length ? G.fillWith(crew, guild.people, kept.seed, first) : crew; const l = pull.raid; // the raid of guild members is made around the player
    const count = (k) => o.filter((r) => r.role === k).length, mend = count('healer'); form.count.textContent = ''; for (let n = 0; n <= most('healers'); n++) form.count.add(new Option(n || `Usual (${mend})`, n)); form.count.value = want.healers; form.count.hidden = !big(); form.healers[0].closest('.either').hidden = big();
    for (const [k, n] of [['healers', mend], ['tanks', count('tank')]]) { const usual = form[k][0].parentNode; usual.lastChild.textContent = `Usual (${n})`; usual.hidden = n > 0 && n <= (k === 'tanks' ? most(k) : 2); if (form[k][3]) form[k][3].parentNode.hidden = most(k) < 3; form[k].value = want[k] || (usual.hidden ? n : 0); } // no third button for a number that has one
    const so = (n, k) => `${n} ${k}${n === 1 ? '' : 's'}`; $('fixed').textContent = log ? `${so(o.length, 'raider')}, ${so(count('tank'), 'tank')}, ${so(mend, 'healer')}` : '';
    const box = $('raiders'), S = G.spec, token = () => { const t = el('span', 'token'); t.style.setProperty('--you', S.color); t.append(img(`../art/icons/classicon_${S.cls.toLowerCase()}.webp`), img(icon(S.cls, S.spec)), el('b', '', 'You')); return t; }; box.textContent = ''; box.classList.toggle('many', l.length > 10); box.classList.toggle('crowd', l.length > 20); box.classList.toggle('swaps', swaps); $('h-who').textContent = swaps ? 'You replace' : 'Your raid';
    l.forEach((now, i) => {
      const you = i === at, r = you && swaps ? o[i] : you ? { ...S, name: 'You' } : now, can = open.includes(i), t = el(can ? 'label' : 'span', can ? '' : you ? 'you' : 'stays'), what = `${r.name}, ${WDW.specName(r.cls, r.spec)}`; t.style.setProperty('--c', r.color); t.title = can ? you ? `You replace ${what}` : `Replace ${what}` : swaps ? `${what}: only somebody who does what you do can be replaced` : what;
      if (can) { const q = Object.assign(el('input'), { type: 'radio', name: 'who', value: i, checked: you }); q.setAttribute('aria-label', `Replace ${what}`); t.append(q); } t.append(img(WDW.CLASSES[r.cls].specs[r.spec] ? icon(r.cls, r.spec) : `../art/icons/${WDW.specIcon(r.cls, Object.keys(WDW.CLASSES[r.cls].specs)[0])}.webp`), el('b', '', r.name)); if (r.role === 'tank') t.append(Object.assign(img('../art/ui/tank.webp'), { className: 'job' })); if (can || you) t.append(token()); box.append(t);
    });
    $('again').hidden = !!log || form.fill.value !== 'guild'; go.disabled = false; clothes();
    // What the raid does for the player's spec, and what nobody in it brings
  };
  const pick = async () => {
    const mine = ++asked, k = chosen(); show(!!k); sizes(); best(); badges(); go.disabled = true; let got; try { got = k ? await G.keptPull(G.boss, k) : G.boss.practice(size()); } catch (e) { console.error(e); if (mine === asked && k) { form.from.value = 'made'; return pick(); } return; }
    if (mine !== asked) return; own = got; if (!k && form.fill.value === 'guild') await members(); if (mine === asked) people();
  };
  const members = async () => { if (guild) return; try { guild = await G.guildies(); } catch (e) { console.error(e); guild = { people: [] }; } if (!guild.people.length) { form.fill.value = 'made'; form.fill[1].disabled = true; form.fill[1].parentNode.title = 'No raids kept in this browser yet'; } };
  const face = async () => {
    const mine = ++asked, B = G.boss = G.BOSSES[version(form.boss.value)] || G.BOSSES.sonya; go.disabled = true; document.title = B.name; $('title').textContent = (B.early && G.BOSSES[B.kin] || B).name; letters(); $('place').textContent = B.raid + (B.early ? ', pre-nerf' : ''); best(); go.textContent = G.inside ? 'Restart with these' : B.go || 'Pull'; $('menu').dataset.boss = B.id; stage.show(B); let l = []; try { l = await G.kills(B); } catch (e) { console.error(e); } if (mine !== asked) return;
    kills = l; form.pull.textContent = ''; const called = (k) => `${k.name}, ${new Date(k.at * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })}`; // two on one day get the time as well
    kills.forEach((k, i) => { const e = new Option(kills.some((q) => q !== k && called(q) === called(k)) ? `${k.name}, ${day(k.at)}` : called(k), i); [e.dataset.name, e.dataset.when] = [k.name, e.text.slice(k.name.length + 2)]; e.title = [k.name, k.guild && `<${k.guild}>`, day(k.at)].filter(Boolean).join('\n'); form.pull.add(e); });
    const last = kept.pulls && kept.pulls[B.id], i = kills.findIndex((k) => k.key === last || Math.abs(k.at - +String(last).split(':')[1]) < 60); if (i >= 0) form.pull.value = i;
    // Before there were two ways the list of logs had an entry for none, and guild members could stand in for those of a log
    const real = form.from[1]; real.disabled = !kills.length; real.parentNode.title = kills.length ? 'The raid of one of your logs. You take the place of somebody in it' : `None of your logs has a kill of ${B.name}`; form.from.value = kills.length && (kept.from ? kept.from === 'log' : last !== 'none' && kept.fill !== 'guild') ? 'log' : 'made'; await pick();
  };

  // Until version 89 there was one choice for both, then words instead of numbers
  if (kept.mates === 'best') { kept.mates = 'flawless'; kept.damage = 'top'; } if (!kept.parse) kept.parse = { top: 95, own: 80 }[kept.damage] || 50; delete kept.damage; try { localStorage.removeItem('wdw.game-bests'); } catch (_) { }
  // Guild members come along unless one says otherwise. Before version 246 it was the other way round, so what was kept then is asked anew, once.
  if (!kept.mates2) { if (!kept.from && kept.fill === 'guild') kept.from = 'made'; delete kept.fill; kept.mates2 = 1; }
  G.settings.fill(rows, kept, false); delete kept.wearer; form.health.value = kept.health === 'low' ? 'low' : 'full'; form.fill.value = kept.fill === 'made' ? 'made' : 'guild'; form.boss.value = G.BOSSES[kept.boss] ? kept.boss : 'sonya'; form.early.checked = !!kept.early; age(); kept.seed = kept.seed || 1;
  badges();
  drop(form.pull); drop(form.count);
  form.pull.addEventListener('change', () => { kept.pulls = { ...kept.pulls, [G.boss.id]: kills[form.pull.value].key }; save(); pick(); });
  form.addEventListener('change', (e) => {
    const n = e.target.name; if (n === 'boss') { left = null; kept.boss = form.boss.value; face(); }
    if (n === 'early') { kept.early = form.early.checked; age(); badges(); if (kept.boss !== form.boss.value || early[form.boss.value]) { kept.boss = form.boss.value; face(); } }
    if (n === 'gear') { kept.gear = form.gear.value; best(); clothes(); }
    if (n === 'spec') { kept.spec = G.use(form.spec.value).id; named(); hero(); best(); badges(); delete kept.name; delete kept.slot; if (G.boss.seat) pick(); else if (own && !go.disabled) people(); }
    if (n === 'sex') wear({ sex: form.sex.value });
    if (n === 'hints') G.hints.on = form.hints.value === 'on';
    if (n === 'health') kept.health = form.health.value;
    if (n === 'from') { kept.from = form.from.value; save(); pick(); }
    if (n === 'size') { kept.size = +form.size.value; save(); pick(); }
    if (n === 'fill') { kept.fill = form.fill.value; const mine = ++asked; if (form.fill.value === 'guild') { go.disabled = true; members().then(() => { if (mine === asked) own ? people() : pick(); }); } else if (own) people(); else pick(); }
    if (n === 'who') { kept.slot = +form.who.value; kept.name = own.raid[kept.slot].name; people(); $('raiders').querySelector(':checked').focus(); }
    if (n === 'healers' || n === 'tanks' || n === 'count') { kept[n === 'count' ? 'healers' : n] = +form[n].value; if (own && !go.disabled) people(); } if (n === 'mates' || n === 'aims' ) kept[n] = form[n].value; if (n === 'aims') { best(); badges(); } if (n === 'span') kept.span = G.settings.span(rows); if (n === 'parse') kept.parse = +form.parse.value; G.settings.tell(rows); save();
  });
  $('again').addEventListener('click', () => { kept.seed = 1 + Math.floor(Math.random() * 1e6); delete kept.name; delete kept.slot; if (pull) people(); save(); });
  hero(); await face(); $('play').focus({ preventScroll: true }); if (!G.inside) stage.begin(); G.guide.asked();
  await new Promise((ok) => form.addEventListener('submit', (e) => { e.preventDefault(); if (pull && !go.disabled) ok(); })); save(); go.disabled = true; go.textContent = 'Loading…'; $('menu').classList.add('going'); go.blur(); const own1 = G.boss.seat, me = own1 ? own1() : place; stage.end(); await Promise.race([dressed, new Promise((ok) => setTimeout(ok, 8000))]); G.closePacks();
  return { pull, me, dress: fit, how: { spec: G.spec.id, look: look(), boss: G.boss.id, gear: outfit, ...(own1 ? { mates: 'log', aims: 'log', healers: 0, tanks: 0, low: form.health.value === 'low', span: G.settings.span(rows) } : { ...G.settings.how(rows), ...(chosen() ? { log: true, healers: 0, tanks: 0 } : { healers: healers(), tanks: tanks() }) }) } };
};
})(globalThis.GAME = globalThis.GAME || {});

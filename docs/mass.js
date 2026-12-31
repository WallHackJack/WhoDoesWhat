// Many combat logs at once, from any nights: every raid in them, sorted into the ones the list
// still needs, new ones and ones it has, for the visitor to pick from. No parts of a raid to choose.
(function (WDW) {
'use strict';

const $ = (id) => document.getElementById(id), { el, reading } = WDW, HOUR = 3600;

// More than one night's: too far apart for one raid.
WDW.areNights = async function (files) {
  const starts = (await Promise.all(files.map(WDW.logStart))).filter((at) => at !== null).sort((a, b) => a - b);
  return starts.length > 1 && starts.at(-1) - starts[0] > 18 * HOUR;
};

// The raids in the logs read this way before, so that a whole folder can be chosen again and only
// what is new gets read: { [file]: { until, raids: [{ zone, pulls: [[encounter, time, killed]], people }] } }.
const READ_BEFORE = 'wdw.logs', MOST_REMEMBERED = 300;
const keyOf = (file) => [file.name, file.size, file.lastModified].join('|');
function readBefore() {
  try { return JSON.parse(localStorage.getItem(READ_BEFORE)) || {}; } catch { return {}; }
}
function remember(log) {
  const all = readBefore();
  delete all[keyOf(log.file)];
  all[keyOf(log.file)] = { until: log.until, raids: log.raids };
  try { localStorage.setItem(READ_BEFORE, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-MOST_REMEMBERED)))); } catch (e) { console.warn(e); }
}

const isHad = (copies) => copies.some((c) => c.sure && c.all && !c.old);

// Which of `logs`, earliest first, needn't be read: all their raids are in the list from a
// combat log already, and no log to be read could have the rest of one.
async function doneLogs(logs) {
  const before = readBefore(), done = new Set();
  for (const log of logs) {
    const was = before[keyOf(log.file)];
    if (!was) continue;
    Object.assign(log, was);
    let all = true;
    for (const raid of was.raids) all = all && (WDW.isDungeon(raid) || isHad(await WDW.copiesOf(raid)));
    if (all) done.add(log); else log.raids = [];
  }
  for (let size = -1; size !== done.size;) {
    size = done.size;
    logs.forEach((log, i) => {
      if (!done.has(log)) return;
      const last = logs[i - 1], next = logs[i + 1];
      if ((last && !done.has(last) && log.at - (last.until ?? last.at + 12 * HOUR) < WDW.SAME_RAID_SECONDS)
        || (next && !done.has(next) && next.at - log.until < WDW.SAME_RAID_SECONDS)) { done.delete(log); log.raids = []; }
    });
  }
  return done;
}

// Reads `logs`, earliest first, and hands each raid with pulls to `onRaid(raid, its logs)` once no
// log to come can add to it. Then it is let go: a night's worth of fights is a lot to hold.
async function readThrough(logs, onRaid, tell, onBad) {
  const all = logs.reduce((sum, { file }) => sum + file.size, 0);
  let bytes = 0, reader = null, chain = [];
  const settle = async (next) => {
    for (const raid of [...reader.raids]) {
      if (next - raid.last < WDW.SAME_RAID_SECONDS) continue;
      reader.raids.splice(reader.raids.indexOf(raid), 1);
      if (!raid.pulls.length) continue;
      const from = chain.filter((log) => log.at <= raid.last && log.until >= raid.first);
      try { await onRaid(raid, from); } catch (e) { console.error(e); from.forEach(onBad); }
    }
    if (!reader.raids.length) { chain = []; reader = null; }
  };
  for (const [i, log] of logs.entries()) {
    tell(i, log);
    reader = reader || WDW.logReader();
    reader.next();
    try {
      await WDW.readLogFile(log.file, reader, (share) => reading.progress((bytes + share * log.file.size) / all));
      log.until = reader.until();
      chain.push(log);
    } catch (e) {
      console.error(e);
      onBad(log);
      if (!reader.until()) reader = null;
    }
    bytes += log.file.size;
    // One from the same time as this is another raider's, maybe of another group, so it is read
    // by itself.
    const next = logs[i + 1];
    if (reader) await settle(next && next.at > reader.until() - 60 ? next.at : Infinity);
  }
}

const gist = (raid) => ({ zone: raid.zone, pulls: raid.pulls.map((p) => [p.enc, p.at, p.kill]), people: Object.keys(raid.classes).map((guid) => raid.names[guid]).filter(Boolean) });

WDW.readMany = async function (files) {
  const bad = new Set(), found = [], onBad = (log) => { bad.add(log.file.name); log.bad = true; };
  // The raid on the page, to go back to if nothing is added.
  const open = (/^#raid=(.+)/.exec(location.hash) || [])[1], fromGuild = WDW.totalsOpen();
  let dungeons = 0;

  // `found` gets { zone, pulls, people, logs, copies, had, worked, roster }: `had` if the list has it in
  // full from a log, else `worked` is the report itself, waiting to be kept. `roster` is for new ones.
  async function add(one, logs, raid) {
    if (WDW.isDungeon(one)) { dungeons++; return; }
    // The same log twice, or two raiders' logs of one raid: the one with more of it.
    for (const other of found) {
      const same = WDW.compareRaids(one, other);
      if (same && same.all) return;
      if (same && !same.more) found.splice(found.indexOf(other), 1);
    }
    const copies = await WDW.copiesOf(one), had = isHad(copies);
    const worked = had || !raid ? null : await reading.workOut(raid, 'The whole raid');
    found.push({ ...one, logs, copies, had, worked, roster: worked && !copies.length ? WDW.rosterOf(worked.result) : [] });
  }

  await reading.run(`Looking through ${files.length > 1 ? files.length + ' logs' : files[0].name}…`, async () => {
    const logs = [];
    for (const file of files) {
      if (logs.some((log) => reading.sameFile(log.file, file))) continue;
      const at = reading.isLog(file) ? await WDW.logStart(file) : null;
      if (at === null) bad.add(file.name); else logs.push({ file, at, raids: [] });
    }
    if (!logs.length) throw new Error('None of those are WoW combat logs. Their names start with WoWCombatLog.');
    logs.sort((a, b) => a.at - b.at);
    const done = await doneLogs(logs), todo = logs.filter((log) => !done.has(log));
    await readThrough(todo, async (raid, from) => {
      const one = gist(raid);
      for (const log of from) log.raids.push(one);
      await add(one, from, raid);
    }, (i, log) => reading.say(`Reading log ${i + 1} of ${todo.length}, ${log.file.name}…`), onBad);
    for (const log of todo) if (!log.bad) remember(log);
    // Those that needn't be read, from what they held the last time.
    for (const log of done) for (const one of log.raids) {
      const there = found.find((other) => other.logs.some((l) => done.has(l)) && WDW.compareRaids(one, other));
      if (there) { if (!there.logs.includes(log)) there.logs.push(log); } else await add(one, [log], null);
    }
    if (!found.length && !bad.size) throw new Error(dungeons ? "Only the Barrow Deeps, Hyjal Summit and Onyxia's Lair are added here, and none of those is in there. Choose one of those logs by itself to see it." : 'There are no boss pulls in there, so there is nothing to add.');
  });
  if (!found.length) return bad.size && !$('status').classList.contains('bad') ? tellHow({ bad }) : undefined;
  const picked = await choose(found, dungeons);
  if (!picked) return open && await WDW.openKept(open) ? undefined : (fromGuild && await WDW.openTotals('raids'), reading.say('Nothing was added.'));
  await keep(picked, bad, onBad, fromGuild);
};

// Puts those in the list. The ones it had already are read again now.
async function keep(picked, bad, onBad, fromGuild) {
  const count = { filled: 0, added: 0, again: 0 };
  let back = null;
  await reading.run(`Adding ${picked.length} raid${picked.length > 1 ? 's' : ''}…`, async () => {
    const put = async (one, worked) => {
      if (one.guild !== undefined) worked.result.label = { guild: one.guild };
      const [{ id }] = await reading.keep(worked);
      if (!id) throw new Error("A raid couldn't be kept.");
      count[one.had || one.copies.some((c) => c.sure && c.all) ? 'again' : one.copies.length ? 'filled' : 'added']++;
      if (one.copies.some((c) => c.id === WDW.askedFrom)) back = id;
      // The Warcraft Logs copy has nothing that this one lacks.
      await WDW.dropRaids(one.copies.filter((c) => c.wcl && !c.more).map((c) => c.id));
    };
    const ready = picked.filter((one) => one.worked), rest = new Set(picked.filter((one) => !one.worked));
    for (const [i, one] of ready.entries()) {
      try { await put(one, one.worked); } catch (e) { console.error(e); one.logs.forEach(onBad); }
      reading.progress((i + 1) / picked.length);
    }
    const logs = [...new Set([...rest].flatMap((one) => one.logs))].sort((a, b) => a.at - b.at);
    await readThrough(logs, async (raid) => {
      const mine = gist(raid), one = [...rest].find((other) => WDW.compareRaids(other, mine)?.all);
      if (!one) return;
      rest.delete(one);
      await put(one, await reading.workOut(raid, 'The whole raid'));
    }, (i, log) => reading.say(`Reading log ${i + 1} of ${logs.length} again, ${log.file.name}…`), onBad);
  });
  // To the raid whose Replay tab asked for its log, there now.
  WDW.askedFrom = null;
  if (back && !WDW.requestHash() && await WDW.openKept(back)) return WDW.openTab('replay');
  // To the list with them in it, but not off the page of who asked for them.
  if (!WDW.requestHash() && Object.values(count).some(Boolean)) await (fromGuild ? WDW.openTotals('raids') : WDW.toRaids());
  tellHow({ count, bad });
}

function tellHow({ count = {}, bad }) {
  const raids = (n) => `${n} raid${n === 1 ? '' : 's'}`, status = $('status'), still = WDW.lesserRaids(), lines = [];
  const said = [count.filled && `${raids(count.filled)} filled in from the log`, count.added && `${raids(count.added)} added`, count.again && `${raids(count.again)} read again`].filter(Boolean).join(', ');
  if (said) lines.push(el('span', 'line had', `Done: ${said}.`));
  if (bad.size) lines.push(el('span', 'line unread', `Couldn't read ${[...bad].join(', ')}.`));
  if (still && said) lines.push(el('span', 'line', `${raids(still)} in your list still ${still === 1 ? 'needs its' : 'need their'} combat log.`));
  status.classList.remove('bad');
  status.replaceChildren(...lines);
  status.hidden = !lines.length;
  status.scrollIntoView({ block: 'nearest' });
}

// ---------------------------------------------------------------------------
// Picking
// ---------------------------------------------------------------------------

const when = (at) => new Date(at * 1000).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const plain = (zone) => zone.replace(/^The /, '');

// Who was in a raid (`rosterOf` in tempo.js), each with the icon of what they were there as.
WDW.rosterList = (roster) => el('ul', 'roster', ...roster.map(([name, role]) => {
  const img = el('img');
  Object.assign(img, { src: `art/ui/${role}.webp`, alt: { tank: 'Tank', healer: 'Healer', damage: 'Damage' }[role], width: 14, height: 14 });
  return el('li', '', img, el('span', '', name));
}));

// The window. Resolves to the raids picked, with a `guild` each where one was set, or null.
// On the page that asks for logs (request.js), the raids nobody asked for stand folded and unticked,
// without those that whoever asks has.
function choose(found, dungeons) {
  const by = WDW.askedBy(), isNew = (one) => !one.had && !one.copies.length, had = found.filter((one) => isNew(one) && WDW.askedFor(one) === 'had');
  const box = $('mass'), sorted = found.filter((one) => !had.includes(one)).sort((a, b) => b.pulls[0][1] - a.pulls[0][1]);
  const names = new Set([...WDW.keptGuilds(), ...(by ? [by] : [])]), selects = [];
  const fill = (select, value) => {
    select.replaceChildren(new Option('No guild set', ''), ...[...names].map((name) => new Option(`<${name}>`, '=' + name)), new Option('Pug', 'pug'), new Option('Another guild…', '+'));
    select.value = value;
  };
  const guildOf = (one) => {
    const set = one.copies.map((c) => c.raid.guild).find((guild) => guild !== undefined);
    if (set !== undefined) return el('span', 'mass-guild', set ? `<${set}>` : 'Pug');
    if (one.had) return el('span', 'mass-guild');
    const select = el('select'), other = el('input');
    let guess = WDW.guessGuild(one.people);
    select.setAttribute('aria-label', 'Guild');
    if (by && !guess && WDW.askedFor(one) === 'other') guess = by;
    fill(select, guess ? '=' + guess : '');
    selects.push(select);
    Object.assign(other, { type: 'text', maxLength: 40, placeholder: 'Guild name', hidden: true, autocomplete: 'off', spellcheck: false });
    other.setAttribute('aria-label', 'Guild name');
    one.guildNow = () => (select.value === '' ? undefined : select.value === 'pug' ? '' : select.value === '+' ? cleaned(other) || undefined : select.value.slice(1));
    select.addEventListener('change', () => { if (select.value === '+') { select.hidden = true; other.hidden = false; other.focus(); } });
    // A name typed once is there for the others to pick.
    const typed = () => {
      const name = cleaned(other);
      if (name) names.add(name);
      for (const s of selects) if (s !== select) fill(s, s.value);
      fill(select, name ? '=' + name : '');
      select.hidden = false;
      other.hidden = true;
    };
    other.addEventListener('blur', typed);
    other.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); other.blur(); select.focus(); } });
    return el('span', 'mass-guild', select, other);
  };
  const cleaned = (input) => WDW.labelIn({ guild: input.value.replace(/[<>]/g, '') }).guild;

  const parts = [
    ['Raids that need this log', 'In your list already, but only from Warcraft Logs, only by name, without all their bosses, or read by an older version of this site. They keep their name, guild and icon.', (one) => !one.had && one.copies.length],
    ...(WDW.isAsking() ? [
      ['Maybe asked for', 'From the same night as one of those, but begun later.', (one) => isNew(one) && WDW.askedFor(one) === 'maybe'],
      ['Other raids in these logs', `Nobody asked for these. Tick any that were ${by ? `<${by}>` : 'guild'} raids to send them too.`, (one) => isNew(one) && WDW.askedFor(one) === 'other', true],
    ] : [['New raids', 'The guild is a guess, from who was in your other raids.', isNew]]),
    ['Raids you already have', 'From a combat log, with the same bosses. Tick one to read it again with the latest changes to this site.', (one) => one.had],
  ];
  const ticks = [];
  const count = () => {
    const n = ticks.filter(([tick]) => tick.checked).length;
    $('mass-add').textContent = n ? `Add ${n} raid${n > 1 ? 's' : ''}` : 'Add';
    $('mass-add').disabled = !n;
  };
  const list = [];
  for (const [title, says, is, folded] of parts) {
    const mine = sorted.filter(is);
    if (!mine.length) continue;
    const every = el('input'), own = [];
    every.type = 'checkbox';
    const sum = () => { const n = own.filter((t) => t.checked).length; every.checked = n === own.length; every.indeterminate = n > 0 && n < own.length; count(); };
    every.addEventListener('change', () => { for (const t of own) t.checked = every.checked; sum(); });
    const heading = `${title} (${mine.length})`, rows = folded ? el('details', 'mass-more', el('summary', '', heading)) : null, put = (row) => { if (rows) rows.append(row); else list.push(row); };
    if (rows) list.push(rows);
    put(el('label', 'mass-head', every, folded ? el('span') : el('h3', '', heading), el('small', '', says)));
    mine.forEach((one) => {
      const tick = el('input'), kills = one.pulls.filter((p) => p[2]).length, wipes = one.pulls.length - kills, top = (one.copies[0] || {}).raid;
      Object.assign(tick, { type: 'checkbox', checked: !one.had && !folded, id: 'mass-' + ticks.length });
      tick.addEventListener('change', sum);
      own.push(tick);
      ticks.push([tick, one]);
      const name = el('label', '', el('b', '', top && top.name || plain(one.zone)), el('small', '', `${top && top.name ? plain(one.zone) + ' · ' : ''}${when(one.pulls[0][1])}`));
      name.htmlFor = tick.id;
      name.title = one.logs.map((log) => log.file.name).join('\n');
      put(el('div', 'mass-row', tick, top ? WDW.keptIcon(top, 36) : WDW.faceOf((one.pulls.findLast((p) => p[2]) || one.pulls.at(-1))[0]), name,
        el('span', '', ...(kills ? [el('i', '', `${kills} K`)] : [el('i')]), ...(wipes ? [el('i', '', `${wipes} W`)] : [])), guildOf(one), ...(one.roster.length ? [WDW.rosterList(one.roster)] : [])));
    });
    // Drawn before its ticks were known.
    sum();
  }
  $('mass-list').replaceChildren(...list);
  $('mass-note').textContent = [WDW.isAsking() && !sorted.some((one) => !isNew(one) || WDW.askedFor(one) === 'maybe') && 'None of the raids asked for are in these logs.',
    had.length && `${had.length} raid${had.length > 1 ? 's were' : ' was'} left out: whoever sent the link has ${had.length > 1 ? 'them' : 'it'} already.`,
    dungeons && `${dungeons} dungeon${dungeons > 1 ? 's were' : ' was'} left out: only the Barrow Deeps, Hyjal Summit and Onyxia's Lair are added here. To see one, choose its log by itself.`].filter(Boolean).join(' ');
  $('mass-note').hidden = !$('mass-note').textContent;
  count();
  box.returnValue = '';
  box.showModal();
  $('mass-list').scrollTop = 0;
  return new Promise((done) => box.addEventListener('close', () => {
    const picked = ticks.filter(([tick]) => tick.checked).map(([, one]) => ({ ...one, guild: one.guildNow ? one.guildNow() : undefined }));
    $('mass-list').replaceChildren();
    done(box.returnValue === 'add' && picked.length ? picked : null);
  }, { once: true }));
}
$('mass-cancel').addEventListener('click', () => $('mass').close());
$('mass-add').addEventListener('click', () => $('mass').close('add'));
})(globalThis.WDW = globalThis.WDW || {});

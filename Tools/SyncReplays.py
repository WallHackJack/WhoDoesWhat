#!/usr/bin/env python3
"""SyncReplays.py <engine folder>: brings the boss replay engine and its fights into docs/replay.

The engine and the fights are made elsewhere (ENGINE.md there), each fight around one pull of one
raid. The site plays the visitor's own pulls (docs/replays.js reads them), so of each fight only
what it is drawn with comes along: fight.js, model.js, sprites.js and the pictures baked from the
models. pull.js holds raiders' names, and icons.webp and face.webp are the site's own pictures
already: those stay out. Run it again after any change of the engine; it writes the same files each time.

Every fight's middle and outline are the ones of the pull it was drawn on, since its room is drawn
around those: they go into docs/replay/fights.js with the encounter's number.
"""
import json, os, re, shutil, sys

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs', 'replay')
SHARED = ['util.js', 'core.js', 'hall.js', 'beat.js', 'hunters.js', 'raidfx.js', 'raiders.js', 'room2d.js', 'view2d.js', 'view3d.js', 'kit3d.js', 'scene.js', 'main.js', 'three.min.js']
SHARED += sorted(f for f in os.listdir(SRC) if f in ('deaths.js', 'finale.js', 'meter.js', 'owed.js', 'slashes.js', 'gadgets.js', 'shields.js', 'ground.js', 'warn.js', 'tips.js', 'pump.js', 'moments.js', 'figures.js') or re.fullmatch(r'(spec|fig|moment)-[a-z]+\.js', f))  # those for each class, the death report and the raid's meter, loaded by main.js, the raiders' 3D figures (main.js too), the empty slots for debuffs, the slashes, the shields, the ground under area spells, the raid warnings, the tooltips and the DPS by the beat bar, by boot.js
POLICY = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; base-uri 'none'; form-action 'none'"
read = lambda path: open(os.path.join(SRC, path), encoding='utf8').read()

def write(path, text):
    path = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf8', newline='\n') as f: f.write(text)

page = read('index.html')
page, n = re.subn(r'<script src="util\.js">.*</body>', '<script src="boot.js"></script>\n</body>', page, flags=re.S)
page = re.sub(r'<select id="fights".*?</select>', '', page)
page = re.sub(r'<meta name="claude:search".*?>\n', f'<meta http-equiv="Content-Security-Policy" content="{POLICY}">\n<meta name="robots" content="noindex">\n', page)
page = page.replace('art/philosopher-bold.woff2', '../philosopher-bold.woff2')
# The player is as large as the window leaves it, and on narrow ones the fights to pick from are a row over it (docs/replay.css).
page, m = re.subn(r'min-height:420px;(?=overflow:hidden\})', '', page)
page = page.replace('</style>', '#whole{margin-left:auto}\n@media(max-width:912px){#top{top:68px}}\n@media(max-width:1190px){label{font-size:13px;gap:5px}label input{width:18px;height:18px;margin:0}.row button{min-width:36px;padding:4px 5px}#again{width:36px}#play{width:42px}#speeds,#looks{gap:3px}}\n@media(max-width:1190px){.row{column-gap:7px}#whole{width:44px;font-size:0;display:grid;place-items:center}#whole::before{content:"";width:18px;height:18px;background:linear-gradient(var(--gold) 0 0) 0 0/7px 2px,linear-gradient(var(--gold) 0 0) 0 0/2px 7px,linear-gradient(var(--gold) 0 0) 100% 0/7px 2px,linear-gradient(var(--gold) 0 0) 100% 0/2px 7px,linear-gradient(var(--gold) 0 0) 0 100%/7px 2px,linear-gradient(var(--gold) 0 0) 0 100%/2px 7px,linear-gradient(var(--gold) 0 0) 100% 100%/7px 2px,linear-gradient(var(--gold) 0 0) 100% 100%/2px 7px;background-repeat:no-repeat}}\n@media(max-width:480px){.row{column-gap:4px}.row button{min-width:27px;padding:4px 2px}#speeds,#looks{gap:2px}#again,#play{width:34px}#whole{width:38px}#clock{font-size:13px}label{min-height:30px}}\n@media(max-width:930px){#clock,label{order:1}.row::after{content:"";flex-basis:100%}}\n</style>', 1)
assert m == 1, 'the stage has changed'
assert n == 1 and 'Content-Security-Policy' in page and 'woff2' in page, 'index.html has changed'
write('index.html', page)
for f in SHARED: write(f, read(f))

numbers, fights, names = json.loads(read('build/fights.json')), {}, set()
for id, (enc, *_) in numbers.items():
    d = f'fights/{id}/'
    if not os.path.exists(os.path.join(SRC, d, 'fight.js')): continue
    pull = json.loads(read(d + 'pull.js').split('REPLAY.pull=', 1)[1].rsplit(';', 1)[0])
    names |= {r['name'] for r in pull['raid']}
    fights[enc] = {'id': id, 'c': pull['c'], 'room': [round(q) for q in pull['room']], 'units': [u['name'] for u in pull['units'][:5] if u['max'] > 200000]}
    shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
    for f in ('fight.js', 'model.js', 'sprites.js'): write(d + f, read(d + f))
    for f in sorted(os.listdir(os.path.join(SRC, d))):
        if re.fullmatch(r'above-[\w-]+\.webp', f): shutil.copyfile(os.path.join(SRC, d, f), os.path.join(OUT, d, f))
rows = ',\n'.join(f'  {enc}: {json.dumps(f, separators=(",", ":"))}' for enc, f in sorted(fights.items()))
write('fights.js', f'''// The bosses that have a replay, by encounter: their folder in replay/fights, and the middle and
// outline of the room it was drawn around, and its bosses in the order
// their fight counts them in. Written by Tools/SyncReplays.py.
(function (WDW) {{
WDW.REPLAYS = {{
{rows},
}};
WDW.hasReplay = (enc) => enc in WDW.REPLAYS;
}})(globalThis.WDW = globalThis.WDW || {{}});
''')
# No raider's name may end up on the public site. "Holy" is a school of magic as well, "Warrior" a class.
for root, _, files in os.walk(OUT):
    for f in files:
        if f.endswith(('.js', '.html')) and f != 'three.min.js':
            text = open(os.path.join(root, f), encoding='utf8').read()
            for name in names - {'Holy', 'Warrior'}:
                if re.search(rf'\b{re.escape(name)}\b', text): sys.exit(f"{f} holds the name of a raider from a log")
size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(OUT) for f in fs)
print(len(fights), 'fights,', round(size / 1e6, 1), 'MB in docs/replay')

# Fills in WhoDoesWhat's Consumes tab from World of Warcraft's combat log files.
#
# An addon can't open a file, so this reads the logs and writes what the raid cast
# into a small addon of its own, WhoDoesWhat_CombatLog, beside WhoDoesWhat. The
# game loads that, and ConsumeLedger.lua ("The combat log") corrects the saved
# raids from it. Nothing else is touched. Run it with ReadCombatLog.cmd.
#
# With no files given (or dropped on the .cmd), it reads every log written to in
# the last $Days days, or failing that the newest one.
#
# Written for the PowerShell that comes with Windows (5.1, so C# 5).
[CmdletBinding(PositionalBinding = $false)]
param(
    [Parameter(Position = 0, ValueFromRemainingArguments = $true)][string[]]$Logs,
    [int]$Days = 2,
    [string]$OutDir
)
$ErrorActionPreference = 'Stop'

$addon = Split-Path -Parent $PSScriptRoot
$addons = Split-Path -Parent $addon
if (-not $OutDir) { $OutDir = Join-Path $addons 'WhoDoesWhat_CombatLog' }

if (-not $Logs) {
    $logDir = Join-Path (Split-Path -Parent (Split-Path -Parent $addons)) 'Logs'
    $found = @(Get-ChildItem -Path $logDir -Filter 'WoWCombatLog*.txt' -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime)
    if (-not $found) { throw "No combat logs in $logDir. Type /combatlog in game to record one." }
    $recent = @($found | Where-Object { $_.LastWriteTime -gt (Get-Date).AddDays(-$Days) })
    if (-not $recent) { $recent = @($found[-1]) }
    $Logs = $recent | ForEach-Object { $_.FullName }
}

# Windows PowerShell has to be told where Linq is.
$references = @{}
if ($PSVersionTable.PSVersion.Major -lt 6) { $references.ReferencedAssemblies = 'System', 'System.Core' }

Add-Type @references -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

// { [name or guid] = { [spell or enchant] = count } }
public class WdwUses : SortedDictionary<string, SortedDictionary<int, int>> {
    public WdwUses() : base(StringComparer.Ordinal) { }
    public void Add(string who, int id, int count) {
        SortedDictionary<int, int> mine;
        if (!TryGetValue(who, out mine)) this[who] = mine = new SortedDictionary<int, int>();
        int n; mine.TryGetValue(id, out n); mine[id] = n + count;
    }
    public string Lua() {
        return "{" + string.Join(",", this.Select(p => "[" + WdwLog.Quote(p.Key) + "]={"
            + string.Join(",", p.Value.Select(s => "[" + s.Key + "]=" + s.Value)) + "}")) + "}";
    }
}

public class WdwPull {
    public int Encounter; public double At, End = -1;
    // Each raider (guid) as the pull began: { caster guid, spell } worn, and their
    // weapons' temporary enchants.
    public Dictionary<string, HashSet<KeyValuePair<string, int>>> Worn =
        new Dictionary<string, HashSet<KeyValuePair<string, int>>>();
    public Dictionary<string, List<int>> Enchants = new Dictionary<string, List<int>>();
}

public class WdwCast { public double At; public string Guid; public int Spell; }

public class WdwRaid {
    public string Map, Zone; public double Last;
    public List<WdwPull> Pulls = new List<WdwPull>();
    public List<WdwCast> Casts = new List<WdwCast>();
    public List<KeyValuePair<double, string>> Deaths = new List<KeyValuePair<double, string>>();
    // Each raider's (guid's) latest Dragonbreath Chili: when its first proc was.
    public Dictionary<string, double> Chili = new Dictionary<string, double>();
    public Dictionary<string, string> Names = new Dictionary<string, string>();
}

public static class WdwLog {
    // A use this soon before a pull was for that pull, as in ConsumeLedger.lua.
    const double PrepullSeconds = 20;
    // Back in the same instance within this long is the same raid.
    const double SameRaidSeconds = 6 * 3600;
    // The game logs neither eating a Dragonbreath Chili nor its buff, only the
    // fire it breathes. So one is counted at the first proc, and another at the
    // first after its ten minutes or a death: the fewest that explain them all.
    const int ChiliEaten = 15852;
    const string ChiliProc = ",15851,\"";
    const double ChiliSeconds = 600;

    public static string Quote(string s) {
        return "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
    }

    // "12/28/2026 20:06:31.111-5", the last part being hours from UTC.
    static bool Time(string s, out double t) {
        t = 0;
        int dot = s.LastIndexOf('.');
        int zone = dot < 0 ? -1 : s.IndexOfAny(new[] { '+', '-' }, dot);
        if (zone < 0) {
            // The offset may itself have a decimal point ("+5.5").
            zone = s.LastIndexOfAny(new[] { '+', '-' });
            if (zone < 0) return false;
        }
        DateTime at; double offset;
        if (!DateTime.TryParseExact(s.Substring(0, zone),
                new[] { "M/d/yyyy H:mm:ss.fff", "M/d/yyyy H:mm:ss.ffff" },
                CultureInfo.InvariantCulture, DateTimeStyles.None, out at)) return false;
        if (!double.TryParse(s.Substring(zone), NumberStyles.Float,
                CultureInfo.InvariantCulture, out offset)) return false;
        t = (at - new DateTime(1970, 1, 1)).TotalSeconds - offset * 3600;
        return true;
    }

    // The first `count` fields; a quoted name may hold a comma.
    static List<string> Fields(string line, int start, int count) {
        var fields = new List<string>();
        var field = new StringBuilder();
        bool quoted = false;
        for (int i = start; i < line.Length && fields.Count < count; i++) {
            char c = line[i];
            if (c == '"') quoted = !quoted;
            else if (c == ',' && !quoted) { fields.Add(field.ToString()); field.Clear(); }
            else field.Append(c);
        }
        if (fields.Count < count) fields.Add(field.ToString());
        return fields;
    }

    static void ReadCombatant(string line, string guid, WdwPull pull) {
        // The auras are the last [...]: caster guid, spell, stacks, over and over.
        var worn = new HashSet<KeyValuePair<string, int>>();
        int open = line.LastIndexOf('['), close = line.LastIndexOf(']');
        if (open >= 0 && close > open) {
            var auras = line.Substring(open + 1, close - open - 1).Split(',');
            int spell;
            for (int i = 0; i + 1 < auras.Length; i += 3)
                if (int.TryParse(auras[i + 1], out spell))
                    worn.Add(new KeyValuePair<string, int>(auras[i], spell));
        }
        pull.Worn[guid] = worn;
        // Gear reads (item,level,(permanent,temporary,on use),(),()).
        var enchants = new List<int>();
        foreach (System.Text.RegularExpressions.Match m in
            System.Text.RegularExpressions.Regex.Matches(line, @"\(\d+,\d+,\(\d+,(\d+),\d+\)")) {
            int id = int.Parse(m.Groups[1].Value);
            if (id != 0) enchants.Add(id);
        }
        pull.Enchants[guid] = enchants;
    }

    static readonly string[] Wanted = { "SPELL_CAST_SUCCESS,Player-", "ZONE_CHANGE,",
        "ENCOUNTER_START,", "ENCOUNTER_END,", "COMBATANT_INFO,", "UNIT_DIED,",
        "SPELL_DAMAGE,Player-", "SPELL_MISSED,Player-" };

    public static void Read(string path, List<WdwRaid> raids) {
        WdwRaid raid = null;
        bool readable = false;
        // The game may still have the file open.
        using (var stream = new FileStream(path, FileMode.Open, FileAccess.Read,
                FileShare.ReadWrite | FileShare.Delete))
        using (var reader = new StreamReader(stream, Encoding.UTF8)) {
            string line;
            while ((line = reader.ReadLine()) != null) {
                int gap = line.IndexOf("  ", StringComparison.Ordinal);
                if (gap < 0) continue;
                int start = gap + 2, kind = -1;
                for (int i = 0; i < Wanted.Length && kind < 0; i++)
                    if (string.CompareOrdinal(line, start, Wanted[i], 0, Wanted[i].Length) == 0) kind = i;
                if (kind >= 6 && line.IndexOf(ChiliProc, start, StringComparison.Ordinal) < 0) continue;
                double t;
                if (kind < 0 || !Time(line.Substring(0, gap), out t)) continue;
                readable = true;
                var f = Fields(line, start, 10);
                if (kind == 1) {
                    // A zone's last field is its difficulty: 0 is the open world.
                    raid = null;
                    if (f.Count < 4 || f[3] == "0") continue;
                    raid = raids.FirstOrDefault(r => r.Map == f[1] && t - r.Last < SameRaidSeconds);
                    if (raid == null) raids.Add(raid = new WdwRaid { Map = f[1], Zone = f[2] });
                    if (f[2] != "UNKNOWN AREA") raid.Zone = f[2];
                    raid.Last = t;
                    continue;
                }
                if (raid == null) continue;
                raid.Last = t;
                WdwPull pull = raid.Pulls.Count > 0 ? raid.Pulls[raid.Pulls.Count - 1] : null;
                if (kind == 0) {
                    raid.Names[f[1]] = f[2];
                    raid.Casts.Add(new WdwCast { At = t, Guid = f[1], Spell = int.Parse(f[9]) });
                } else if (kind == 2) raid.Pulls.Add(new WdwPull { Encounter = int.Parse(f[1]), At = t });
                else if (kind == 3) { if (pull != null) pull.End = t; }
                else if (kind == 4) { if (pull != null) ReadCombatant(line, f[1], pull); }
                else if (kind == 5) {
                    raid.Deaths.Add(new KeyValuePair<double, string>(t, f[5]));
                    raid.Chili.Remove(f[5]);
                } else {
                    double eaten;
                    if (raid.Chili.TryGetValue(f[1], out eaten) && t - eaten <= ChiliSeconds) continue;
                    raid.Chili[f[1]] = t;
                    raid.Names[f[1]] = f[2];
                    raid.Casts.Add(new WdwCast { At = t, Guid = f[1], Spell = ChiliEaten });
                }
            }
        }
        if (!readable) Console.WriteLine("  Nothing readable in it.");
    }

    // One raid as the table ConsumeLedger.lua's "The combat log" describes.
    static void Write(WdwRaid raid, TextWriter o) {
        var group = new HashSet<string>(raid.Pulls.SelectMany(p => p.Worn.Keys));
        var names = raid.Names;
        var uses = raid.Pulls.Select(p => new WdwUses()).ToList();
        WdwUses trash = new WdwUses(), worn = new WdwUses(), early = new WdwUses(), enchants = new WdwUses();
        var firstCast = new Dictionary<KeyValuePair<string, int>, double>();
        foreach (var c in raid.Casts) {
            if (!group.Contains(c.Guid)) continue;
            var key = new KeyValuePair<string, int>(c.Guid, c.Spell);
            if (!firstCast.ContainsKey(key)) firstCast[key] = c.At;
            int i = raid.Pulls.FindIndex(p => p.At - PrepullSeconds <= c.At
                && c.At <= (p.End < 0 ? p.At : p.End));
            (i < 0 ? trash : uses[i]).Add(names[c.Guid], c.Spell, 1);
        }
        // Buffs worn at a pull and not seen cast before it. One the log never sees
        // cast counts again whenever it is back after a gap or a death.
        var lastWorn = new Dictionary<string, int>();
        for (int i = 0; i < raid.Pulls.Count; i++) {
            var pull = raid.Pulls[i];
            foreach (var wearer in pull.Worn) foreach (var aura in wearer.Value) {
                string name;
                if (!group.Contains(aura.Key) || !names.TryGetValue(aura.Key, out name)) continue;
                string key = wearer.Key + " " + aura.Key + " " + aura.Value;
                double cast; int last;
                bool before = lastWorn.TryGetValue(key, out last);
                if (firstCast.TryGetValue(aura, out cast)) {
                    if (cast <= pull.At || aura.Key != wearer.Key || before) continue;
                    worn.Add(name, aura.Value, 1);
                } else if (!before || last != i - 1 || raid.Deaths.Any(d => d.Value == wearer.Key
                        && d.Key > raid.Pulls[last].At && d.Key < pull.At)) {
                    worn.Add(name, aura.Value, 1);
                }
                lastWorn[key] = i;
            }
        }
        // Weapon enchants at each raider's first pull, and what they cast before it.
        var firstPull = new Dictionary<string, double>();
        foreach (var pull in raid.Pulls) foreach (var e in pull.Enchants) {
            if (firstPull.ContainsKey(e.Key) || !names.ContainsKey(e.Key)) continue;
            firstPull[e.Key] = pull.At;
            foreach (int id in e.Value) enchants.Add(names[e.Key], id, 1);
        }
        foreach (var c in raid.Casts) {
            double at;
            if (firstPull.TryGetValue(c.Guid, out at) && c.At < at) early.Add(names[c.Guid], c.Spell, 1);
        }
        o.WriteLine("{ zone=" + Quote(raid.Zone) + ", pulls={");
        for (int i = 0; i < raid.Pulls.Count; i++)
            o.WriteLine(" { enc=" + raid.Pulls[i].Encounter + ", at=" + (long)raid.Pulls[i].At
                + ", uses=" + uses[i].Lua() + " },");
        o.WriteLine("}, trash=" + trash.Lua() + ",");
        o.WriteLine(" worn=" + worn.Lua() + ",");
        o.WriteLine(" early=" + early.Lua() + ",");
        o.WriteLine(" enchants=" + enchants.Lua() + " },");
    }

    // Returns how many raids it wrote.
    public static int Save(List<WdwRaid> raids, string path) {
        var withPulls = raids.Where(r => r.Pulls.Count > 0).ToList();
        if (withPulls.Count == 0) return 0;
        using (var o = new StreamWriter(path, false, new UTF8Encoding(false))) {
            o.WriteLine("WhoDoesWhatCombatLog = { version = 1, raids = {");
            foreach (var raid in withPulls) Write(raid, o);
            o.WriteLine("} }");
        }
        foreach (var r in withPulls)
            Console.WriteLine("  " + r.Zone + ": " + r.Pulls.Count + " boss pulls");
        return withPulls.Count;
    }
}
'@

$raids = New-Object 'System.Collections.Generic.List[WdwRaid]'
foreach ($log in $Logs) {
    Write-Host "Reading $(Split-Path -Leaf $log)..."
    [WdwLog]::Read((Resolve-Path -LiteralPath $log).ProviderPath, $raids)
}

$isNew = -not (Test-Path -LiteralPath $OutDir)
if ($isNew) { New-Item -ItemType Directory -Path $OutDir | Out-Null }
if ([WdwLog]::Save($raids, (Join-Path $OutDir 'Data.lua')) -eq 0) {
    if ($isNew) { Remove-Item -LiteralPath $OutDir }
    Write-Host 'No boss pulls in there, so there is nothing to hand over.'
    exit 1
}
# The same game versions as WhoDoesWhat itself.
$interface = Get-Content -LiteralPath (Join-Path $addon 'WhoDoesWhat.toc') |
    Where-Object { $_ -like '## Interface:*' } | Select-Object -First 1
@($interface, '## Title: WhoDoesWhat Combat Log',
    '## Notes: What the raid used, read from your combat log for the Consumes tab.',
    '## Dependencies: WhoDoesWhat', '', 'Data.lua') |
    Set-Content -LiteralPath (Join-Path $OutDir 'WhoDoesWhat_CombatLog.toc') -Encoding ASCII

Write-Host ''
if ($isNew) { Write-Host 'Done. Restart the game this once, so it finds the new addon.' }
else { Write-Host 'Done. Log in, or type /reload if you are in the game.' }

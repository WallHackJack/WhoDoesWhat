local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L
local Fill = select(2, ...).Fill
local Assign = WhoDoesWhat.Assign
-- At Lua's limit of 200 locals in the main chunk: group new file-level
-- values into a table (as GLOW_DEFAULTS, paint, weapons) rather than adding locals.
local Prof = WhoDoesWhat.Profiling

-- The Buff Checklist: a movable grid of every buff YOUR character should be
-- wearing -- the blessings the active plan gives you, the class buffs and food
-- Buff Tracking checks for, your party's shouts (Assign.GetPlayerBuffChecklist
-- decides which), a battle and a guardian elixir (TBC), and a temporary
-- enchant on each weapon you wield. An icon in full colour is on you; a grey
-- one glowing amber is missing; a blue glow with a countdown is about to drop.
--
-- Shift-click asks for a missing buff: a whisper to whoever should cast it, or
-- party chat for a shout. Food, elixirs and weapon enchants are yours to
-- supply, so instead they carry a picker -- the "trundle": left-click opens it
-- to choose which food, elixir, flask, oil, stone or poison from your bags,
-- and right-click uses that choice (eats or drinks it, or applies it to that
-- weapon). Flasks are offered for both elixir slots and fill both. Physical
-- damage roles also get a Scroll of Agility and a Scroll of Strength slot,
-- and tanks a Scroll of Protection one, each picking a rank. One more slot
-- (TBC, off unless asked for) holds a Bloodmyst crystal. An elixir, scroll or
-- crystal that is up but isn't the pick wears the expiring glow. A weapon can
-- also be told to
-- stay bare, for melee hoping for Windfury: right-click then strips whatever
-- enchant is on it, and Windfury itself counts as bare. A picked consumable's
-- icon carries how many are left in its corner.
--
-- A paladin gets an aura swapper, a hunter an aspect swapper, and a mage or
-- warlock an armor swapper: left-click opens a secure menu where picking one
-- casts it, right-click recasts the pick. Self-buffs cast by hand get an icon
-- each, right-click to cast: Omen of Clarity and Trueshot Aura for whoever has
-- the talent, Inner Fire for priests, Righteous Fury for a tanking paladin.
--
-- A hunter's grid gains a second section for the pet (Assign.
-- GetPetBuffChecklist) under a divider reading "Pet (covered/total)", or a red
-- "Pet Not Summoned". Clicking the divider collapses the pet's icons.
--
-- Below all that, on Forever, a Raid Prep bar opens and closes a section of
-- on-use consumables for your spec (Data.lua's RaidPrepSlots and
-- RaidPrepByRole): the same icons and pickers, full colour while you hold any
-- of the kind, the red X with none. While it is open the icons above show as
-- they would in a raid, and it closes itself after 30 seconds left alone.
--
-- Right-click using an item is a protected action, so the grid's icons are
-- secure buttons. That brings the Shout Bar's combat discipline with it: a
-- secure button cannot be created, shown, hidden, moved or re-pointed mid-
-- fight, so in combat this file repaints icons, glows and countdowns only, and
-- PLAYER_REGEN_ENABLED settles the layout. The item pickers' rows use items on
-- right-click too, so they are secure as well: one per slot, laid out ahead of
-- time out of combat and opened by a secure snippet, so they work mid-fight.
--
-- Wraps into rows at the configured column count. With "Hide buffs I have" on
-- the grid shrinks to what is still missing or expiring, and with nothing left
-- to show the window hides altogether. "Hide others' buffs in combat" lays
-- the grid out without them as the fight starts.
--
-- Where the client hides auras in combat (WoW Forever), every icon holds the
-- last state it read, timers still running (a "?" once a timed one has run
-- out), with no glow until the fight ends (IsHeld).

local frame = nil
-- Defined in the picker section, used by the button section after it.
local ItemUseAction
-- Defined in the swap menu section, needed by the pickers before it.
local EnsureSwapMenu
-- Defined by the button section, used by the sort before it.
local DeadEnd
-- Set by the loader at the bottom of the file: a refresh a moment from now.
local RequestChecklistRefresh = nil
-- Set there too: note a weapon item a button just used (HoldWeaponUse).
local RememberWeaponUse = nil
local swapMenu = nil
local divider = nil
-- From PLAYER_REGEN_DISABLED to PLAYER_REGEN_ENABLED.
local fighting = false

local INSET = 3
-- The pop-out menus' icon gap; the grid's own comes from the spacing preset.
local GAP = 4
-- The optional header strip, the Paladin Bar's height and colour.
local TITLE_H = 12
local TITLE_TEXT_PAD = 6
WhoDoesWhat.BUFF_CHECKLIST_ICON_SIZE = { min = 16, max = 64, default = 28 }
WhoDoesWhat.BUFF_CHECKLIST_COLUMNS = { min = 1, max = 12, default = 6 }

-- A buff this close to dropping glows in the expiring colour and counts down
-- on its icon. Minutes, from the same choices as the Paladin Bar's "Warn
-- below" (BuffingWarnMinutes); 6 unless set.
local DEFAULT_WARN_MINUTES = 6

function WhoDoesWhat:GetBuffChecklistWarnMinutes()
    local saved = self.db.profile.settings.buffChecklistWarnMinutes
    for _, minutes in ipairs(self.BuffingWarnMinutes) do
        if minutes == saved then return saved end
    end
    return DEFAULT_WARN_MINUTES
end

-- An entry may warn earlier than the setting (its warnSeconds), never later.
local function WarnSeconds(entry)
    return math.max(WhoDoesWhat:GetBuffChecklistWarnMinutes() * 60,
        entry and entry.warnSeconds or 0)
end

-- The glow is the status bars' highlight styles in this checklist's own two
-- colours, all three settings. These are only reached if one has gone missing
-- from the profile. "Missing" is a buff that wants fixing; "expiring" is one
-- inside the warning time above.
local GLOW_DEFAULTS = {
    style = "flash",
    missing = { r = 0.949, g = 0.71, b = 0 },
    expiring = { r = 0.157, g = 0.561, b = 1 },
}

-- The wing styles aren't offered here (the grid has no room beside its
-- icons), so one saved before that was the case falls back to the default.
function WhoDoesWhat:GetBuffChecklistGlowStyle()
    local saved = self.db.profile.settings.buffChecklistGlowStyle
    local styles = self:GetStatusBarHighlightStyles()
    if not saved or not styles[saved] or styles[saved].wings then
        return GLOW_DEFAULTS.style
    end
    return saved
end

function WhoDoesWhat:GetBuffChecklistGlowColor(which)
    local settings = self.db.profile.settings
    if which == "expiring" then
        return settings.buffChecklistGlowExpiringColor or GLOW_DEFAULTS.expiring
    end
    return settings.buffChecklistGlowMissingColor or GLOW_DEFAULTS.missing
end
local TIMER_FONT_RATIO = 16 / 28
local FALLBACK_FONT = "Fonts\\FRIZQT__.TTF"

local function Clamp(value, range)
    value = tonumber(value) or range.default
    return math.floor(math.max(range.min, math.min(range.max, value)) + 0.5)
end

function WhoDoesWhat:GetBuffChecklistIconSize()
    return Clamp(self.db.profile.settings.buffChecklistIconSize,
        self.BUFF_CHECKLIST_ICON_SIZE)
end

function WhoDoesWhat:GetBuffChecklistColumns()
    return Clamp(self.db.profile.settings.buffChecklistColumns,
        self.BUFF_CHECKLIST_COLUMNS)
end

-- How tightly the grid packs, as three presets: the padding inside the frame
-- edge, the gap between icons, and the pet divider's height, label font size
-- (nil: GameFontNormalSmall as it comes) and arrow. Roomy is the original
-- layout.
WhoDoesWhat.BuffChecklistSpacings = {
    { key = "roomy",   labelKey = "CHECKLIST_SPACING_ROOMY", pad = 3, gap = 4, dividerH = 14,
      dividerFont = nil, arrow = 10 },
    { key = "snug",    labelKey = "CHECKLIST_SPACING_SNUG", pad = 2, gap = 2, dividerH = 11,
      dividerFont = 9, arrow = 8 },
    { key = "compact", labelKey = "CHECKLIST_SPACING_COMPACT", pad = 1, gap = 1, dividerH = 9,
      dividerFont = 7, arrow = 6 },
}

function WhoDoesWhat:GetBuffChecklistSpacing()
    local saved = self.db.profile.settings.buffChecklistSpacing
    for _, spacing in ipairs(self.BuffChecklistSpacings) do
        if spacing.key == saved then return spacing end
    end
    return self.BuffChecklistSpacings[1]
end

-- ---------------------------------------------------------------------------
-- Position (Alt-drag)
-- ---------------------------------------------------------------------------

-- Left or Right: which top corner holds still as the grid changes width, and
-- which corner the grid starts from (Right mirrors it, filling leftwards from
-- the top-right). Encoded as the saved anchor point, like
-- the Shout Bar's anchor, so a stored position describes itself.
local ALIGN_POINTS = { LEFT = "TOPLEFT", RIGHT = "TOPRIGHT" }
WhoDoesWhat.BuffChecklistAligns = {
    { key = "LEFT", labelKey = "CHECKLIST_ALIGN_LEFT" },
    { key = "RIGHT", labelKey = "CHECKLIST_ALIGN_RIGHT" },
}

function WhoDoesWhat:GetBuffChecklistAlign()
    local align = self.db.profile.settings.buffChecklistAlign
    return ALIGN_POINTS[align] and align or "RIGHT"
end

function WhoDoesWhat:GetBuffChecklistAlignLabel(align)
    for _, entry in ipairs(self.BuffChecklistAligns) do
        if entry.key == align then return L[entry.labelKey] end
    end
end

local function SavePosition()
    local pos = UI.SavePoint(frame, ALIGN_POINTS[WhoDoesWhat:GetBuffChecklistAlign()])
    if pos then WhoDoesWhat.db.profile.settings.buffChecklistPos = pos end
end

-- Moving a frame that parents secure buttons is forbidden mid-fight; the
-- callers that could land in combat check before calling this.
local function LoadPosition()
    local pos = WhoDoesWhat.db.profile.settings.buffChecklistPos
    if pos then pos.point = pos.point == "TOPRIGHT" and "TOPRIGHT" or "TOPLEFT" end
    UI.RestorePoint(frame, pos)
end

-- Re-anchor to the new corner without visually moving the window: save the
-- current rect under the new point, then load it straight back.
function WhoDoesWhat:SetBuffChecklistAlign(align)
    self.db.profile.settings.buffChecklistAlign = align
    if frame and frame:IsShown() and frame:GetLeft() and not InCombatLockdown() then
        SavePosition()
        LoadPosition()
    end
    self:RepaintBuffChecklist()
end

-- Where the pop-out menus (the item picker and the aura/aspect menu) open
-- against the icon that opened them. The four straight directions centre on
-- the icon; the diagonals meet it corner to corner, which is what keeps a menu
-- off the rest of the grid when the checklist sits against a screen edge.
-- x and y say which way the small gap goes.
local POPOUT_GAP = 2
WhoDoesWhat.BuffChecklistPopoutDirections = {
    { key = "ABOVE", labelKey = "CHECKLIST_POPOUT_ABOVE", point = "BOTTOM", rel = "TOP", x = 0, y = 1 },
    { key = "BELOW", labelKey = "CHECKLIST_POPOUT_BELOW", point = "TOP", rel = "BOTTOM", x = 0, y = -1 },
    { key = "LEFT", labelKey = "CHECKLIST_POPOUT_LEFT", point = "RIGHT", rel = "LEFT", x = -1, y = 0 },
    { key = "RIGHT", labelKey = "CHECKLIST_POPOUT_RIGHT", point = "LEFT", rel = "RIGHT", x = 1, y = 0 },
    { key = "ABOVELEFT", labelKey = "CHECKLIST_POPOUT_ABOVE_LEFT", point = "BOTTOMRIGHT", rel = "TOPLEFT",
      x = -1, y = 1 },
    { key = "ABOVERIGHT", labelKey = "CHECKLIST_POPOUT_ABOVE_RIGHT", point = "BOTTOMLEFT", rel = "TOPRIGHT",
      x = 1, y = 1 },
    { key = "BELOWLEFT", labelKey = "CHECKLIST_POPOUT_BELOW_LEFT", point = "TOPRIGHT", rel = "BOTTOMLEFT",
      x = -1, y = -1 },
    { key = "BELOWRIGHT", labelKey = "CHECKLIST_POPOUT_BELOW_RIGHT", point = "TOPLEFT", rel = "BOTTOMRIGHT",
      x = 1, y = -1 },
}
local DEFAULT_POPOUT_DIRECTION = "BELOWLEFT"

function WhoDoesWhat:GetBuffChecklistPopoutDirection()
    local saved = self.db.profile.settings.buffChecklistPopoutDirection
    local fallback
    for _, direction in ipairs(self.BuffChecklistPopoutDirections) do
        if direction.key == saved then return direction end
        if direction.key == DEFAULT_POPOUT_DIRECTION then fallback = direction end
    end
    return fallback
end

-- ---------------------------------------------------------------------------
-- Items: bags, weapons, tooltips
-- ---------------------------------------------------------------------------

local GetContainerNumSlots = C_Container and C_Container.GetContainerNumSlots
    or GetContainerNumSlots
local GetContainerItemID = C_Container and C_Container.GetContainerItemID
    or GetContainerItemID
local GetItemInfoInstant = C_Item and C_Item.GetItemInfoInstant or GetItemInfoInstant
local GetItemInfo = GetItemInfo or C_Item.GetItemInfo
local GetItemIcon = GetItemIcon or C_Item.GetItemIconByID
local GetItemCount = GetItemCount or C_Item.GetItemCount
local GetItemSpell = GetItemSpell or C_Item.GetItemSpell
local GetItemCooldown = C_Container and C_Container.GetItemCooldown or GetItemCooldown

-- Put an item's cooldown on a cooldown swipe, or clear it with no item: its
-- own (a mana gem's two minutes, a juju's one), or the short delay the game
-- puts on the others after you use one (3 seconds between elixirs, the global
-- cooldown between scrolls). The swipe carries no numbers of its own -- the
-- grid's countdown text says how long (UpdateTimerAndGlow). Returns when the
-- cooldown ends, or nil with none running; a delay of a few seconds doesn't
-- count, the swipe says enough. `delayOnly` leaves out anything longer.
local function ShowItemCooldown(cooldown, itemId, delayOnly)
    local ok, start, duration, enable = true, 0, 0, 0
    -- Blizzard's Forever documentation hides spell cooldowns in combat but not
    -- item ones, so the values are asked rather than the switch. One hidden
    -- after all can't be compared: the swipe keeps whatever it was showing.
    if itemId then ok, start, duration, enable = pcall(GetItemCooldown, itemId) end
    if not ok or WhoDoesWhat:IsSecret(start) or WhoDoesWhat:IsSecret(duration)
        or WhoDoesWhat:IsSecret(enable) then
        return nil
    end
    start, duration = start or 0, duration or 0
    local long = duration > 5
    if long and delayOnly then start, duration = 0, 0 end
    CooldownFrame_Set(cooldown, start, duration, enable)
    if long and start > 0 then return start + duration end
    return nil
end
local ITEM_CLASS_WEAPON = 2
local WINDFURY_ICON = "Interface\\Icons\\Spell_Nature_Windfury"

-- hand is GetWeaponEnchantInfo's 1 or 2; slot is the inventory slot, which the
-- secure "cancelaura" action takes as target-slot.
local WEAPON_SLOTS = {
    { key = "mainHand", slot = 16, hand = 1, nameKey = "CHECKLIST_MAIN_HAND",
        shortLabelKey = "CHECKLIST_MH" },
    { key = "offHand", slot = 17, hand = 2, nameKey = "CHECKLIST_OFF_HAND",
        shortLabelKey = "CHECKLIST_OH" },
}

-- Item id -> the weapon pickers' entry: "sharp" / "blunt" for a stone that
-- only takes on that edge, true for anything else. And the enchant id each
-- puts on a weapon -> its item id.
local weaponItems, itemByEnchant, enchantByItem = {}, {}, {}
-- Poisons get their own slot per weapon where they sit beside a stone
-- (separatePoisons), and leave the weapon slot's own picker there.
local separatePoisons = WhoDoesWhat.ClientFeatures.separatePoisons
local poisonItems = {}
for _, pair in ipairs(WhoDoesWhat.PoisonItems) do poisonItems[pair[1]] = true end
-- Picker kind -> the items it offers. A warlock's stone (Forever) sits beside
-- an oil the same way, and uses the poison slot's machinery throughout; so does
-- a shaman's imbue there, which is a spell and offers no items.
local POISON_SLOT = { mainHandPoison = poisonItems, offHandPoison = poisonItems,
    mainHandStone = {}, offHandStone = {}, mainHandImbue = {}, offHandImbue = {} }
for _, pair in ipairs(WhoDoesWhat.WeaponEnchantItems) do
    weaponItems[pair[1]] = pair[3] or true
    itemByEnchant[pair[2]] = pair[1]
    enchantByItem[pair[1]] = pair[2]
end

for _, pair in ipairs(WhoDoesWhat.WarlockStones and WhoDoesWhat.WarlockStones.items or {}) do
    POISON_SLOT.mainHandStone[pair[1]] = true
    POISON_SLOT.offHandStone[pair[1]] = true
    itemByEnchant[pair[2]] = pair[1]
    enchantByItem[pair[1]] = pair[2]
end

-- Weapon subclass (GetItemInfoInstant's 7th return) -> its edge, for the
-- stones: sharpening stones for axes, swords, polearms and daggers,
-- weightstones for maces, staves and fist weapons.
local WEAPON_EDGE = {
    [0] = "sharp", [1] = "sharp", -- One- and two-handed axes
    [6] = "sharp",                -- Polearms
    [7] = "sharp", [8] = "sharp", -- One- and two-handed swords
    [15] = "sharp",               -- Daggers
    [4] = "blunt", [5] = "blunt", -- One- and two-handed maces
    [10] = "blunt",               -- Staves
    [13] = "blunt",               -- Fist weapons
}

-- The edge of the weapon in a picker's slot ("mainHand" / "offHand"), or nil.
local function WieldedEdge(kind)
    for _, weapon in ipairs(WEAPON_SLOTS) do
        if weapon.key == kind then
            local id = GetInventoryItemID("player", weapon.slot)
            local subclassID = id and select(7, GetItemInfoInstant(id))
            return subclassID and WEAPON_EDGE[subclassID]
        end
    end
    return nil
end

local function Picks()
    return WhoDoesWhat.db.char.buffChecklistItems
end

-- Item ids whose names were asked for and haven't arrived; the checklist
-- repaints when one does (GET_ITEM_INFO_RECEIVED).
local pendingItemNames = {}

local function KnownItemName(id)
    return GetItemInfo(id)
        or (C_Item and C_Item.GetItemNameByID and C_Item.GetItemNameByID(id))
end

local function ItemName(id)
    local name = KnownItemName(id)
    if name then return name end
    if not pendingItemNames[id] then
        pendingItemNames[id] = true
        if C_Item and C_Item.RequestLoadItemDataByID then
            C_Item.RequestLoadItemDataByID(id)
        end
    end
    return L.CHECKLIST_GATHERING:format(id)
end

-- The consumable slots that fill from an aura: two elixir slots (TBC only;
-- ElixirItems is nil on Classic Era), whose pickers list their own category
-- plus flasks, which fill both; the scroll slots (ScrollItems), one per
-- scroll family, each picker listing that family's ranks; and one crystal
-- slot (CrystalItems, TBC only) shared by the three Bloodmyst crystals.
local ELIXIR_SLOTS = {
    { key = "battleElixir", category = "battle", nameKey = "CHECK_BATTLE_ELIXIR",
      defaultIcon = 22831 }, -- Elixir of Major Agility
    { key = "guardianElixir", category = "guardian", nameKey = "CHECK_GUARDIAN_ELIXIR",
      defaultIcon = 32067 }, -- Elixir of Draenic Wisdom
}
-- petKey is the pick for the pet section's copy of the slot. tankOnly is a
-- slot for whoever is marked as a tank (Righteous Fury's rule) rather than
-- for the physical damage roles, and has no pet copy.
--
-- Where there are no battle/guardian elixirs (Classic Era, Forever:
-- StatElixirItems), each is a stat slot instead: that stat's scrolls and
-- elixirs, any one of which fills it, named by its stat (statNameKey). The
-- stamina, intellect and spirit slots exist only there. everyone is a slot for
-- all, manaOnly one for mana users; classBuff is the raid buff of the same
-- stat, which a scroll won't stack with, so having it fills the slot too.
local statSlots = WhoDoesWhat.StatElixirItems ~= nil
local SCROLL_SLOTS = {}
for _, slot in ipairs({
    { key = "agilityScroll", petKey = "petAgilityScroll", category = "agility",
      nameKey = "CHECKLIST_SCROLL_AGILITY", statNameKey = "CHECKLIST_STAT_AGILITY",
      defaultIcon = 3012 }, -- Scroll of Agility
    -- meleeOnly: a hunter only in a melee role (StatElixirWants.strength).
    { key = "strengthScroll", petKey = "petStrengthScroll", category = "strength",
      meleeOnly = true, nameKey = "CHECKLIST_SCROLL_STRENGTH", statNameKey = "CHECKLIST_STAT_STRENGTH",
      defaultIcon = 954 }, -- Scroll of Strength
    { key = "protectionScroll", category = "protection", tankOnly = true,
      nameKey = "CHECKLIST_SCROLL_PROTECTION", statNameKey = "CHECKLIST_STAT_ARMOR",
      defaultIcon = 3013 }, -- Scroll of Protection
    { key = "staminaScroll", category = "stamina", everyone = true, classBuff = "fortitude",
      yields = true, statNameKey = "CHECKLIST_STAT_STAMINA", defaultIcon = 1180 }, -- Scroll of Stamina
    -- Max-health elixirs, only while you're in a group.
    { key = "healthElixir", category = "health", everyone = true, grouped = true,
      statNameKey = "CHECKLIST_STAT_HEALTH", defaultIcon = 3825 }, -- Elixir of Fortitude
    -- yields (here and on stamina): gone while a mage or priest is here to
    -- cast it (ClassBuffSupersedes).
    { key = "intellectScroll", category = "intellect", manaOnly = true, classBuff = "intellect",
      yields = true,
      statNameKey = "CHECKLIST_STAT_INTELLECT", defaultIcon = 955 }, -- Scroll of Intellect
    { key = "spiritScroll", category = "spirit", manaOnly = true, classBuff = "spirit",
      yields = true,
      statNameKey = "CHECKLIST_STAT_SPIRIT", defaultIcon = 1181 }, -- Scroll of Spirit
    -- No scroll gives attack power; its elixirs are for hitters and tanks.
    { key = "attackPowerElixir", category = "attackPower", physicalOrTank = true,
      statNameKey = "CHECKLIST_STAT_ATTACK_POWER", defaultIcon = 12820 }, -- Winterfall Firewater
    -- Elixir-only stats; wants: who gets them is StatElixirWants's call, the
    -- same rule as their status rows.
    { key = "spellPowerElixir", category = "spellPower", wants = true,
      statNameKey = "CHECKLIST_STAT_SPELL_POWER", defaultIcon = 13454 }, -- Greater Arcane Elixir
    { key = "firePowerElixir", category = "firePower", wants = true,
      statNameKey = "CHECKLIST_STAT_FIRE_POWER", -- Greater Firepower, whose id is Holy Power on Forever
      defaultIcon = WhoDoesWhat.ClientFeatures.isForever and 6373 or 21546 },
    { key = "shadowPowerElixir", category = "shadowPower", wants = true,
      statNameKey = "CHECKLIST_STAT_SHADOW_POWER", defaultIcon = 9264 }, -- Shadow Power
    { key = "frostPowerElixir", category = "frostPower", wants = true,
      statNameKey = "CHECKLIST_STAT_FROST_POWER", defaultIcon = 17708 }, -- Frost Power
    { key = "naturePowerElixir", category = "naturePower", wants = true,
      statNameKey = "CHECKLIST_STAT_NATURE_POWER", defaultIcon = 250343 }, -- Forever's Nature Power
    { key = "holyPowerElixir", category = "holyPower", wants = true,
      statNameKey = "CHECKLIST_STAT_HOLY_POWER", defaultIcon = 21546 }, -- Forever's Holy Power
    { key = "healingElixir", category = "healing", wants = true,
      statNameKey = "CHECKLIST_STAT_HEALING", defaultIcon = 250333 }, -- Greater Cleric's Elixir
    { key = "manaRegenElixir", category = "manaRegen", wants = true,
      statNameKey = "CHECKLIST_STAT_MANA_REGEN", defaultIcon = 20007 }, -- Mageblood Potion
    { key = "flaskSlot", category = "flask", wants = true,
      statNameKey = "CHECKLIST_STAT_FLASK", defaultIcon = 13512 }, -- Flask of Supreme Power
    { key = "giftOfArthas", category = "giftOfArthas", tankOnly = true,
      statNameKey = "CHECKLIST_GIFT_OF_ARTHAS", defaultIcon = 9088 },
    -- rowScope: shown where its status row's scope says (raid by default).
    { key = "blastedLands", category = "blastedLands", wants = true, rowScope = true,
      statNameKey = "CHECKLIST_STAT_BLASTED_LANDS", defaultIcon = 8410 }, -- R.O.I.D.S.
}) do
    local items = WhoDoesWhat.ScrollItems and WhoDoesWhat.ScrollItems[slot.category]
        or WhoDoesWhat.StatElixirItems and WhoDoesWhat.StatElixirItems[slot.category]
    if items then
        if statSlots then slot.nameKey = slot.statNameKey end
        SCROLL_SLOTS[#SCROLL_SLOTS + 1] = slot
    end
end
local CRYSTAL_SLOTS = {
    { key = "crystal", category = "crystal", nameKey = "CHECKLIST_CRYSTAL",
      defaultIcon = 23985 }, -- Crystal of Vitality
}

-- item id -> category ("battle" / "guardian" / "flask" / "agility" /
-- "strength" / "protection" / "crystal"), and per picker which ids it offers.
local consumableCategory, consumableChoices = {}, {}
for category, ids in pairs(WhoDoesWhat.ElixirItems or {}) do
    for _, id in ipairs(ids) do consumableCategory[id] = category end
end
for category, ids in pairs(WhoDoesWhat.ScrollItems or {}) do
    for _, id in ipairs(ids) do consumableCategory[id] = category end
end
-- An elixir listed under two stats (Phalanx: armor and health) keeps its
-- first as its category and fills the second too (alsoCategory).
local statElixir, alsoCategory = {}, {}
for category, ids in pairs(WhoDoesWhat.StatElixirItems or {}) do
    for _, id in ipairs(ids) do
        if statElixir[id] then
            alsoCategory[id] = category
        else
            consumableCategory[id] = category
        end
        statElixir[id] = true
    end
end
for _, id in ipairs(WhoDoesWhat.CrystalItems or {}) do
    consumableCategory[id] = "crystal"
end
for _, slots in ipairs({ ELIXIR_SLOTS, SCROLL_SLOTS, CRYSTAL_SLOTS }) do
    for _, slot in ipairs(slots) do
        consumableChoices[slot.key] = {}
        for id, category in pairs(consumableCategory) do
            if category == slot.category or alsoCategory[id] == slot.category
                or (category == "flask" and slots == ELIXIR_SLOTS) then
                consumableChoices[slot.key][id] = true
            end
        end
        -- The pet's copy reads scrolls only: a pet drinks no elixir.
        if slot.petKey then
            consumableChoices[slot.petKey] = {}
            for id in pairs(consumableChoices[slot.key]) do
                if not statElixir[id] then consumableChoices[slot.petKey][id] = true end
            end
        end
    end
end

-- Raid Prep's pickers. Kept out of consumableCategory: these are counted in
-- your bags, never matched to a buff.
for _, slot in ipairs(WhoDoesWhat.RaidPrepSlots or {}) do
    slot.pick = "prep_" .. slot.key
    consumableChoices[slot.pick] = {}
    for _, id in ipairs(slot.items) do consumableChoices[slot.pick][id] = true end
end

-- A consumable's aura is its use-spell, so the category of an aura on you is
-- found by resolving each listed item's spell. Item data loads on demand, so
-- ids not answered yet are asked for again on the next pass.
--
-- Matched by spell id. Names are only a fallback for a client that hands out
-- no ids, because they collide: Elixir of Agility's aura and every Scroll of
-- Agility's are all just "Agility", which is how scrolls were landing in the
-- battle elixir slot.
local consumableBySpellId, consumableBySpellName = {}, {}
-- Use-spell -> item id, for these and the alcohol drinks: which item a cast
-- made while auras are hidden came from (UseSeconds).
local itemBySpellId = {}
for auraId, itemId in pairs(WhoDoesWhat.ConsumableAuraItems) do
    consumableBySpellId[auraId] = consumableCategory[itemId]
    itemBySpellId[auraId] = itemId
end
local unresolvedConsumables = {}
for id in pairs(consumableCategory) do unresolvedConsumables[id] = true end
local alcoholItems = {}
for _, id in ipairs(WhoDoesWhat.AlcoholItems or {}) do
    alcoholItems[id] = true
    unresolvedConsumables[id] = true
end

local function ResolveConsumableSpells()
    for id in pairs(unresolvedConsumables) do
        local name, spellId = GetItemSpell(id)
        if name then
            if consumableCategory[id] then
                consumableBySpellName[name] = consumableCategory[id]
                if spellId then consumableBySpellId[spellId] = consumableCategory[id] end
            end
            if spellId then itemBySpellId[spellId] = id end
            unresolvedConsumables[id] = nil
        elseif C_Item and C_Item.RequestLoadItemDataByID then
            C_Item.RequestLoadItemDataByID(id)
        end
    end
end

-- Durations seen on readable buffs, by spell id and by name, kept across
-- sessions. Only a client that can hide auras ever needs them.
local learnDurations = C_Secrets ~= nil
local function LearnedDurations()
    local global = WhoDoesWhat.db.global
    global.buffDurations = global.buffDurations or {}
    return global.buffDurations
end

-- Which ConsumableDurations kind an item is.
local function ItemKind(id)
    local category = consumableCategory[id]
    if category == "flask" or category == "crystal" then return category end
    if category == "battle" or category == "guardian" or statElixir[id] then
        return "elixir"
    end
    if category then return "scroll" end
    if alcoholItems[id] then return "alcohol" end
    if poisonItems[id] then return "poison" end
    if weaponItems[id] then return "weapon" end
    return nil
end

-- How long the buff from using this item lasts: the duration last read off it
-- (`key`, its spell id or aura name), else Data's figure. Nil for an item the
-- checklist doesn't offer.
local function UseSeconds(key, itemId)
    local durations = WhoDoesWhat.ConsumableDurations
    return key and LearnedDurations()[key] or durations.items[itemId]
        or durations[ItemKind(itemId) or ""]
end

-- The aura you sit in while eating (the base Food spell's name, so every food
-- shares it), and how long it takes to become Well Fed.
local FOOD_AURA_NAME = GetSpellInfo(433) or "Food"
local EAT_SECONDS = 11
local WELL_FED_NAME = GetSpellInfo(19705) or "Well Fed"

-- Files the Well Fed that eating since `startedAt` earns into a frozen aura
-- list (OwnBuffs below), replacing any older one, and repaints when it lands.
-- ponytail: assumes you keep eating; standing up early still predicts it.
local function PredictWellFed(frozen, startedAt, icon)
    local fed = { name = WELL_FED_NAME, icon = icon, used = true,
        startsAt = startedAt + EAT_SECONDS,
        expirationTime = startedAt + EAT_SECONDS
            + (UseSeconds(WELL_FED_NAME) or WhoDoesWhat.ConsumableDurations.food) }
    for i = #frozen.list, 1, -1 do
        if frozen.list[i].name == WELL_FED_NAME then table.remove(frozen.list, i) end
    end
    frozen.list[#frozen.list + 1] = fed
    frozen.byName[WELL_FED_NAME] = fed
    C_Timer.After(math.max(0, fed.startsAt - GetTime()) + 0.1, function()
        if RequestChecklistRefresh then RequestChecklistRefresh() end
    end)
end

-- Your own buffs (or your pet's, with unit "pet"), scanned once per pass for
-- everything here that BuffTracking doesn't follow (elixirs, scrolls, aura,
-- aspect, Omen of Clarity): an array of { name, icon, remaining, spellId },
-- plus the same records by name.
local GetBuffDataByIndex = C_UnitAuras and C_UnitAuras.GetBuffDataByIndex

-- Last readable pass per unit, which is what the checklist shows while the
-- client is hiding auras. Reading them then is not a nil to check for -- the
-- call raises "Auras cannot be accessed when secret" -- so the only way to
-- paint anything is to remember. Empty after a reload mid-fight, which reads
-- as "nothing known yet" rather than "you have nothing". Each record's
-- `remaining` is recounted off its expiry, so a held buff keeps counting down.
local frozenOwnBuffs = {}

local function OwnBuffs(unit)
    unit = unit or "player"
    if WhoDoesWhat:AurasSecret() then
        local frozen = frozenOwnBuffs[unit]
        if not frozen then return {}, {} end
        local now = GetTime()
        -- Sat down to eat before the auras went dark (combat): the Well Fed
        -- it is about to earn never gets read, so predict it once.
        local eating = frozen.byName[FOOD_AURA_NAME]
        if eating and not eating.used and not frozen.fedPredicted
            and eating.duration and eating.duration > 0 and eating.expirationTime
            and eating.expirationTime - eating.duration + EAT_SECONDS > now then
            frozen.fedPredicted = true
            PredictWellFed(frozen, eating.expirationTime - eating.duration, eating.icon)
        end
        -- A held buff whose time is up has faded: dropped, not kept untimed,
        -- or it reads as still on you for the rest of the instance.
        for i = #frozen.list, 1, -1 do
            local buff = frozen.list[i]
            local left = buff.expirationTime and buff.expirationTime > 0
                and buff.expirationTime - now
            if left and left <= 0 then
                table.remove(frozen.list, i)
                if frozen.byName[buff.name] == buff then frozen.byName[buff.name] = nil end
            else
                buff.remaining = left or nil
            end
        end
        return frozen.list, frozen.byName
    end
    local list, byName = {}, {}
    for i = 1, 40 do
        local name, icon, count, duration, expirationTime, spellId, source
        if GetBuffDataByIndex then
            local aura = GetBuffDataByIndex(unit, i)
            if not aura then break end
            name, icon, count, duration, expirationTime, spellId, source = aura.name,
                aura.icon, aura.applications, aura.duration, aura.expirationTime,
                aura.spellId, aura.sourceUnit
        else
            local _
            name, icon, count, _, duration, expirationTime, source, _, _, spellId =
                UnitBuff(unit, i)
            if not name then break end
        end
        -- Put on you by someone else (a juju thrown by a friend): kept by
        -- name, since a unit token means nothing once the auras are frozen.
        local fromOther = source and not UnitIsUnit(source, "player")
            and not UnitIsUnit(source, "pet") and UnitName(source) or nil
        local buff = {
            name = name, icon = icon, spellId = spellId, count = count,
            duration = duration, expirationTime = expirationTime,
            remaining = expirationTime and expirationTime > 0
                and expirationTime - GetTime() or nil,
            fromOther = fromOther,
        }
        list[#list + 1] = buff
        byName[name] = buff
        if learnDurations and duration and duration > 0 then
            local learned = LearnedDurations()
            if spellId then learned[spellId] = duration end
            learned[name] = duration
        end
    end
    frozenOwnBuffs[unit] = { list = list, byName = byName }
    return list, byName
end

-- category -> the OwnBuffs record filling it. A flask fills both "battle"
-- and "guardian", and Classic Era's own "flask" slot.
local function ActiveConsumables(buffs)
    if next(unresolvedConsumables) then ResolveConsumableSpells() end
    local byIds = next(consumableBySpellId) ~= nil
    local active = {}
    for _, buff in ipairs(buffs) do
        local category
        if buff.spellId and byIds then
            category = consumableBySpellId[buff.spellId]
        else
            category = consumableBySpellName[buff.name]
        end
        if category == "flask" then
            active.battle, active.guardian, active.flask = buff, buff, buff
        elseif category then
            active[category] = buff
            local also = buff.spellId and alsoCategory[itemBySpellId[buff.spellId] or 0]
            if also then active[also] = buff end
        end
    end
    return active
end

-- The options in a spell list this character can cast, less any a known
-- later spell `replaces` (Ice Armor over Frost Armor). A name lookup only
-- answers for spells in your spellbook.
local function KnownSpells(list)
    local known, superseded = {}, {}
    for _, spell in ipairs(list) do
        if GetSpellInfo(spell.name) then
            known[#known + 1] = spell
            if spell.replaces then superseded[spell.replaces] = true end
        end
    end
    local out = {}
    for _, spell in ipairs(known) do
        if not superseded[spell.key] then out[#out + 1] = spell end
    end
    return out
end

-- Which demon is out, as a WhoDoesWhat.WarlockDemons entry: matched by the
-- creature id in the pet's GUID, which no locale changes. Nil with no pet, a
-- dead one, or anything else (an enslaved demon).
local function RunningDemon(options)
    if not UnitExists("pet") or UnitIsDead("pet") then return nil end
    local guid = UnitGUID("pet")
    local npcId = guid and tonumber((select(6, strsplit("-", guid))))
    for _, demon in ipairs(options) do
        if demon.npcId == npcId then return demon end
    end
    return nil
end

-- The mana gems this mage can conjure, best first, so the menu's left-most
-- gem is the best one.
local function KnownManaGems()
    local known, out = KnownSpells(WhoDoesWhat.ManaGems), {}
    for i = #known, 1, -1 do out[#out + 1] = known[i] end
    return out
end

-- The best mana gem in your bags, as a WhoDoesWhat.ManaGems entry: the first
-- one held of the best-first list, so a used-up Emerald falls back to the
-- Ruby behind it. Nil with none.
local function HeldManaGem(options)
    for _, gem in ipairs(options) do
        if GetItemCount(gem.itemId) > 0 then return gem end
    end
    return nil
end

-- The swappers a class gets, in grid order: one self-buff out of a set, where
-- picking one casts it. `List` is what this character can cast right now.
-- `Running` says which option is up when that isn't just a buff of the
-- option's name (a demon is a pet, a gem is in the bags).
--
-- `conjures` marks a swapper whose options are made rather than kept up: the
-- mana gems. Any one held counts as done. Right-click uses the best gem held,
-- or conjures the best gem known while there is none. In the menu, left-click
-- conjures a gem and right-click uses it if held, conjuring it otherwise.
local SWAPPERS = {
    PALADIN = { {
        key = "aura", nameKey = "CHECKLIST_SWAP_AURA", nounKey = "CHECKLIST_SWAP_AURA_NOUN",
        pluralKey = "CHECKLIST_SWAP_AURAS",
        List = function() return WhoDoesWhat:GetKnownPaladinAuras() end,
    } },
    HUNTER = { {
        key = "aspect", nameKey = "CHECKLIST_SWAP_ASPECT", nounKey = "CHECKLIST_SWAP_ASPECT_NOUN",
        pluralKey = "CHECKLIST_SWAP_ASPECTS",
        List = function() return KnownSpells(WhoDoesWhat.HunterAspects) end,
    } },
    MAGE = { {
        key = "mageArmor", nameKey = "CHECKLIST_SWAP_ARMOR", nounKey = "CHECKLIST_SWAP_ARMOR_NOUN",
        pluralKey = "CHECKLIST_SWAP_ARMORS",
        List = function() return KnownSpells(WhoDoesWhat.MageArmors) end,
    }, {
        key = "manaGem", nameKey = "CHECKLIST_SWAP_GEM", nounKey = "CHECKLIST_SWAP_GEM_NOUN",
        pluralKey = "CHECKLIST_SWAP_GEMS",
        List = KnownManaGems,
        Running = HeldManaGem,
        conjures = true,
    } },
    WARLOCK = { {
        key = "warlockArmor", nameKey = "CHECKLIST_SWAP_ARMOR", nounKey = "CHECKLIST_SWAP_ARMOR_NOUN",
        pluralKey = "CHECKLIST_SWAP_ARMORS",
        List = function() return KnownSpells(WhoDoesWhat.WarlockArmors) end,
    }, {
        key = "demon", nameKey = "CHECKLIST_SWAP_DEMON", nounKey = "CHECKLIST_SWAP_DEMON_NOUN",
        pluralKey = "CHECKLIST_SWAP_DEMONS",
        List = function() return KnownSpells(WhoDoesWhat.WarlockDemons) end,
        Running = RunningDemon,
    } },
}
-- Swappers every class gets, after its own. Like any swapper, one shows only
-- while this character knows at least one of its options.
local ALL_CLASS_SWAPPERS = { {
    key = "tracking", nameKey = "CHECKLIST_SWAP_TRACKING", nounKey = "CHECKLIST_SWAP_TRACKING_NOUN",
    pluralKey = "CHECKLIST_SWAP_TRACKINGS",
    List = function() return KnownSpells(WhoDoesWhat.TrackingSpells) end,
    -- Whatever you last switched to is the pick: any tracker running is
    -- right, and none (after a death) brings back the last one.
    adoptsRunning = true,
} }
local classSwappers = {}
-- A class's swappers, then everyone's.
local function SwappersFor(class)
    local list = classSwappers[class]
    if not list then
        list = {}
        for _, swapper in ipairs(SWAPPERS[class] or {}) do list[#list + 1] = swapper end
        for _, swapper in ipairs(ALL_CLASS_SWAPPERS) do list[#list + 1] = swapper end
        classSwappers[class] = list
    end
    return list
end
WhoDoesWhat:LocalizeOnInit(ALL_CLASS_SWAPPERS)
-- Names, nouns and plurals are filled in once the player's Language is known.
WhoDoesWhat:LocalizeOnInit(WEAPON_SLOTS)
WhoDoesWhat:LocalizeOnInit(ELIXIR_SLOTS)
WhoDoesWhat:LocalizeOnInit(SCROLL_SLOTS)
WhoDoesWhat:LocalizeOnInit(CRYSTAL_SLOTS)
for _, swappers in pairs(SWAPPERS) do WhoDoesWhat:LocalizeOnInit(swappers) end
WhoDoesWhat:LocalizeOnInit(WhoDoesWhat.RaidPrepSlots or {})

-- Item id sets for the food, pet food and alcohol pickers.
local function ItemSet(ids)
    local set = {}
    for _, id in ipairs(ids or {}) do set[id] = true end
    return set
end
local pickerItems = {
    food = ItemSet(WhoDoesWhat.BuffFoodItems),
    petFood = ItemSet(WhoDoesWhat.PetBuffFoodItems),
    alcohol = ItemSet(WhoDoesWhat.AlcoholItems),
}

-- Distinct item ids in your bags a picker offers, by name. `kind` is "food",
-- "petFood", "alcohol", an elixir slot key, or a weapon slot key for the
-- weapon enchant list.
--
-- The bags themselves are walked once and kept (bagItems) until they change:
-- every picker is refilled on every refresh, and walking every slot once per
-- picker per refresh was the costly part. BAG_UPDATE_DELAYED clears it.
local bagItems = nil
local function BagItems()
    if bagItems then return bagItems end
    bagItems = {}
    local seen = {}
    -- Forever's reagent bag comes after the ordinary ones, and holds runes.
    for bag = 0, NUM_TOTAL_EQUIPPED_BAG_SLOTS or NUM_BAG_SLOTS do
        for slot = 1, GetContainerNumSlots(bag) or 0 do
            local id = GetContainerItemID(bag, slot)
            if id and not seen[id] then
                seen[id] = true
                bagItems[#bagItems + 1] = { id = id, bag = bag, slot = slot }
            end
        end
    end
    return bagItems
end

local function BagChoices(kind)
    local out = {}
    -- A weapon picker leaves out the stones that won't take on the weapon.
    local edge = not pickerItems[kind] and not consumableChoices[kind]
        and WieldedEdge(kind)
    for _, item in ipairs(BagItems()) do
        local id = item.id
        local wanted
        if pickerItems[kind] then
            wanted = pickerItems[kind][id]
        elseif consumableChoices[kind] then
            wanted = consumableChoices[kind][id] and not WhoDoesWhat:IsElixirUselessToYou(id)
        elseif POISON_SLOT[kind] then
            wanted = POISON_SLOT[kind][id] and GetItemSpell(id) ~= nil
        else
            local fits = weaponItems[id]
            wanted = fits and (fits == true or fits == edge)
                and not (separatePoisons and poisonItems[id])
                and GetItemSpell(id) ~= nil
        end
        if wanted then out[#out + 1] = id end
    end
    table.sort(out, function(a, b) return ItemName(a) < ItemName(b) end)
    return out
end

-- Holding an actual weapon there -- not empty, not a shield or an off-hand
-- frill, neither of which takes an oil.
local function WieldsWeapon(slot)
    local id = GetInventoryItemID("player", slot)
    if not id then return false end
    local _, _, _, _, _, classID = GetItemInfoInstant(id)
    return classID == ITEM_CLASS_WEAPON
end

-- Enchant id -> the shaman imbue it is.
local imbueByEnchant = {}
for _, imbue in ipairs(WhoDoesWhat.ShamanImbues or {}) do
    for _, id in ipairs(imbue.enchantIDs) do imbueByEnchant[id] = imbue end
end

-- C_Item.GetWeaponEnchantInfo's enchantType for a rogue poison (the client
-- calls it an imbue); a stone or oil reports 2.
local POISON_ENCHANT_TYPE = 3

-- Forever: one weapon's enchants, as the weapon's own slot (stone, oil,
-- Windfury Totem) and its poison, warlock stone or shaman imbue. Stones and
-- imbues are matched by enchant id too, in case one reports as an oil would.
local function ReadWeaponSlot(weaponSlot)
    local weapon, poison = {}, {}
    for _, e in ipairs(C_Item.GetWeaponEnchantInfo(weaponSlot) or {}) do
        if e.hasEnchant then
            local state = { true, e.timeLeft, e.enchantID, e.charges }
            if e.enchantType == POISON_ENCHANT_TYPE
                or POISON_SLOT.mainHandStone[itemByEnchant[e.enchantID] or 0]
                or imbueByEnchant[e.enchantID] then
                poison = state
            else
                weapon = state
            end
        end
    end
    return weapon, poison
end

-- Per hand { enchanted, expirationMs, enchantID, charges }: main, off, then
-- main and off hand poisons where those sit apart (separatePoisons). Clients
-- before the enchant ids were added return six values rather than eight.
local frozenWeaponEnchants
local function WeaponEnchantState()
    -- A weapon imbue is an aura by another name, so it is frozen the same way
    -- the buff rows are: last readable answer, or nothing known. The time
    -- left was read as a span, so what has passed since comes off it.
    if WhoDoesWhat:AurasSecret() then
        local frozen = frozenWeaponEnchants
        if not frozen then return {}, {} end
        local elapsedMs = (GetTime() - frozen.at) * 1000
        local aged = {}
        for i, hand in ipairs(frozen) do
            local ms = hand[2] and math.max(0, hand[2] - elapsedMs)
            aged[i] = { hand[1], ms, hand[3], hand[4] }
        end
        return unpack(aged)
    end
    local states
    if WhoDoesWhat.ClientFeatures.separatePoisons then
        local main, mainPoison = ReadWeaponSlot(0)
        local off, offPoison = ReadWeaponSlot(1)
        states = { main, off, mainPoison, offPoison }
    else
        local count = select("#", GetWeaponEnchantInfo())
        local a, b, c, d, e, f, g, h = GetWeaponEnchantInfo()
        if count >= 8 then
            states = { { a, b, d, c }, { e, f, h, g } }
        else
            states = { { a, b, nil, c }, { d, e, nil, f } }
        end
    end
    frozenWeaponEnchants = states
    states.at = GetTime()
    return unpack(states)
end

-- A stone, oil or poison applied from the checklist while enchants are held:
-- the hand it went on (WeaponEnchantState's index) starts a full timer.
local function HoldWeaponUse(index, itemId)
    local frozen = frozenWeaponEnchants
    if not frozen then
        frozen = { {}, {}, {}, {}, at = GetTime() }
        frozenWeaponEnchants = frozen
    end
    local seconds = UseSeconds(nil, itemId) or 0
    frozen[index] = { true, (seconds + GetTime() - frozen.at) * 1000,
        enchantByItem[itemId] }
end

-- Enchant id -> true for the totem's and the shaman's own Windfury.
local windfuryEnchants = {}
for _, id in ipairs(WhoDoesWhat.WindfuryEnchantIDs) do windfuryEnchants[id] = true end

-- Whether a shaman is in your party -- your raid subgroup, or the whole group
-- outside a raid -- the same scope the Shout Bar counts warriors in.
local function PartyHasShaman()
    local party = Assign.PartyNames()
    for _, name in ipairs(Assign.MembersOfClass("Shaman")) do
        if not party or party[name] then return true end
    end
    return false
end

-- The pick a slot's picker marks: your own, and for a weapon of the other edge
-- the stone you last picked for that edge (kept as "mainHand:blunt").
local function SavedPick(kind)
    local pick = Picks()[kind]
    local fits = weaponItems[pick or 0]
    local edge = fits and fits ~= true and WieldedEdge(kind)
    if edge and edge ~= fits then return Picks()[kind .. ":" .. edge] end
    return pick
end

-- Fill the entry's use from your pick, and return the item it settled on.
-- With nothing picked, or the pick used up and the buff gone, whatever of its
-- kind is in your bags stands in. The stand-in is kept beside the pick
-- ("food:standIn"), never over it: only a click in a picker changes a pick,
-- so having the picked item again brings it straight back. `preferred` is the
-- stand-in to use where the caller knows better (a weapon's other edge).
local function ApplyPick(entry, pick, preferred)
    local picks, key = Picks(), entry.pick .. ":standIn"
    if WhoDoesWhat:IsElixirUselessToYou(pick) then pick = nil end
    if WhoDoesWhat:IsElixirUselessToYou(picks[key]) then picks[key] = nil end
    if pick and (GetItemCount(pick) > 0
        or (entry.has == true and entry.activeItem == pick)) then
        -- In stock, or the last of it is what's on you.
        picks[key] = nil
    else
        local standIn = preferred or picks[key]
        local fits = weaponItems[standIn or 0]
        if fits and fits ~= true and fits ~= WieldedEdge(entry.pick) then standIn = nil end
        -- It stays while its buff is up, even once the last one is used.
        if entry.has ~= true and (not standIn or GetItemCount(standIn) == 0) then
            -- ponytail: the first by name, not the newest in the bags.
            local first = BagChoices(entry.pick)[1]
            if first then
                standIn = first
                picks[key] = first
            elseif pick then
                standIn = nil
            end
        end
        pick = standIn or pick
    end
    if not pick then return end
    entry.useItem = pick
    entry.useCount = GetItemCount(pick)
    entry.icon = GetItemIcon(pick) or entry.icon
    return pick
end

-- Grid order: what you cast on yourself (aura, aspect, Omen of Clarity), then
-- weapon enchants, food, elixirs, scrolls and the crystal, blessings, and
-- everything else (class buffs, shouts). Within a group the order things were
-- collected in stands, so main hand stays ahead of off hand.
local function EntryGroup(entry)
    if entry.swap or entry.castSpell then return 1 end
    if entry.slot then return 2 end
    if entry.key == "food" or entry.key == "alcohol" then return 3 end
    if entry.id:find("elixir:", 1, true) then return 4 end
    if entry.id:find("scroll:", 1, true) then return 5 end
    if entry.id:find("crystal:", 1, true) then return 5 end
    if entry.id:find("blessing:", 1, true) then return 6 end
    return 7
end

local function SortEntries(list)
    for i, entry in ipairs(list) do
        -- Red X icons (DeadEnd) go after everything else.
        entry.sortGroup, entry.sortIndex = DeadEnd(entry) and 99 or EntryGroup(entry), i
    end
    table.sort(list, function(a, b)
        if a.sortGroup ~= b.sortGroup then return a.sortGroup < b.sortGroup end
        return a.sortIndex < b.sortIndex
    end)
end

-- The self-buffs a class casts by hand, one icon each: right-click casts it.
--   talent    granted by a talent of the same name, so the talent tree is
--             asked (a name lookup would find it talented or not)
--   toggles   a form or aura a second cast might cancel: cast as "/cast !Name",
--             which only ever turns it on
--   tankOnly  only while you're marked as a tank -- the Paladin Bar's
--             Righteous Fury rule
-- Anything else shows once the spell is in your spellbook.
local SELF_CASTS = {
    DRUID = { { key = "omen", spell = WhoDoesWhat.OmenOfClarity, talent = true } },
    PRIEST = {
        { key = "innerFire", spell = WhoDoesWhat.InnerFire },
        { key = "shadowform", spell = WhoDoesWhat.Shadowform, talent = true,
          toggles = true },
    },
    PALADIN = { { key = "righteousFury", spell = WhoDoesWhat.RighteousFury, tankOnly = true } },
    HUNTER = { { key = "trueshot", spell = WhoDoesWhat.TrueshotAura, talent = true,
        toggles = true } },
}

-- Self-cast key -> whether this character has its talent; asked once, and
-- forgotten when the spellbook changes (SPELLS_CHANGED on the loader).
local talentedSelfCasts = {}

local function WantsSelfCast(cast)
    local name = cast.spell.name
    if cast.talent then
        if talentedSelfCasts[cast.key] == nil then
            talentedSelfCasts[cast.key] =
                (WhoDoesWhat:GetOwnTalentRankByName(name) or 0) > 0
        end
        if not talentedSelfCasts[cast.key] then return false end
    elseif not GetSpellInfo(name) then
        return false
    end
    return not cast.tankOnly or WhoDoesWhat:IsMarkedTank(WhoDoesWhat:PlayerKey())
end

local function IsHunter()
    local _, class = UnitClass("player")
    return class == "HUNTER"
end

-- Cozy Sleeping Bag (Forever): the first stack lands a minute in, then one a
-- minute to the third. bagStackAt is when the last one landed, so the tile
-- counts down to full; reaching it, or re-laying the bag at three, is
-- announced (General settings). Read on every aura refresh whether the
-- checklist is on or not, so a bag laid by hand counts too. nil until the
-- first read, so a reload at full stacks stays quiet.
local BAG_FULL, BAG_STACK_SECONDS = 3, 60
-- The alert watchers' state, in one table: this file is near Lua's 200-local
-- limit. bagStacks, bagStackAt, bagExpires: the sleeping bag (below).
local watch = { wasUp = {} }

local function BagStackCount(buffs)
    local bag = WhoDoesWhat.SleepingBag
    for _, buff in ipairs(buffs) do
        if buff.spellId == bag.spellId then return math.max(buff.count or 0, 1), buff end
    end
    return 0, nil
end

-- Well Fed's expiry at the last read, so a meal that renews or lengthens it
-- is announced too (General settings). nil until a readable read, and again
-- while auras are hidden, so neither a reload nor leaving an instance sounds.
-- ponytail: matched by the "Well Fed" name only; Classic Era foods with other
-- buff names (Increased Stamina, Mana Regeneration) stay quiet.

-- The on-screen line: half the stock 10-second hold, and a quick fade. The
-- fade is the raid warning slot's own (FadingFrame's fadeOutTime), so it is
-- shortened for our line only and put back once that line is gone.
local NOTICE_SECONDS, NOTICE_FADE = 5, 0.5

local function Notice(line, color)
    RaidNotice_AddMessage(RaidWarningFrame, line, color, NOTICE_SECONDS)
    for _, slot in ipairs({ RaidWarningFrame.slot1, RaidWarningFrame.slot2 }) do
        if slot and slot.fadeOutTime and slot:GetText() == line then
            -- Kept on the slot, so two lines close together can't save our
            -- short fade as the stock one.
            slot.wdwStockFade = slot.wdwStockFade or slot.fadeOutTime
            slot.fadeOutTime = NOTICE_FADE
            C_Timer.After(NOTICE_SECONDS + NOTICE_FADE + (slot.fadeInTime or 0) + 0.1,
                function() slot.fadeOutTime = slot.wdwStockFade end)
            return
        end
    end
end

-- `prefix` names the settings: <prefix>Text, <prefix>Sound, <prefix>Chat.
local function Announce(prefix, line, noticeColor, sound)
    local settings = WhoDoesWhat.db.profile.settings
    line = "[WDW] " .. line
    if settings[prefix .. "Text"] then Notice(line, noticeColor) end
    if settings[prefix .. "Sound"] then PlaySound(sound, "Master") end
    if settings[prefix .. "Chat"] then
        local c = ChatTypeInfo["SYSTEM"]
        DEFAULT_CHAT_FRAME:AddMessage(line, c.r, c.g, c.b)
    end
end


-- Checklist icon id -> up at the last refresh, for a red line per buff lost.
-- Only an icon that was on and is now missing counts: one that comes or goes
-- (a priest leaving the group) says nothing, and a swapper or a bare weapon
-- goes off by a change of pick, not a loss. Forgotten while auras are hidden,
-- so leaving an instance doesn't replay the dungeon's losses.

local function AnnounceLost(entries)
    if WhoDoesWhat:AurasSecret() then
        watch.wasUp = {}
        return
    end
    -- Just through a loading screen: say nothing and keep the last good
    -- read, so a buff really gone is still told once things settle.
    if GetTime() < (watch.quietUntil or 0) then return end
    local up = {}
    for _, entry in ipairs(entries) do
        -- quietLoss: going off is good news (the tent ready again), told green.
        if not entry.swap and not entry.bare and not entry.quietLoss then
            -- has, not missing: a weaker rank or an outsider's cast is still
            -- on you (missing yet has), and would re-announce every refresh.
            if entry.missing == true and not entry.has and watch.wasUp[entry.id] then
                Announce("lostAlert", L.ALERT_BUFF_LOST:format(entry.alertName or entry.name), { r = 1, g = 0.25, b = 0.25 })
            end
            up[entry.id] = entry.has == true or nil
        end
    end
    watch.wasUp = up
end

-- Camp Tent (Forever): its rested debuff's expiry, nil while it's off. Kept
-- while auras are hidden, so a tent that comes back inside a dungeon is
-- announced on the way out. tentSeen is false until the first read, so a
-- login with the debuff already gone stays quiet.

-- The expiry of your debuff `spellId` (0 for none), or nil when it's off.
local function OwnDebuffExpiry(spellId)
    for i = 1, 40 do
        local id, expirationTime
        if C_UnitAuras and C_UnitAuras.GetDebuffDataByIndex then
            local aura = C_UnitAuras.GetDebuffDataByIndex("player", i)
            if not aura then return nil end
            id, expirationTime = aura.spellId, aura.expirationTime
        else
            local name, _, _, _, _, exp, _, _, _, sid = UnitDebuff("player", i)
            if not name then return nil end
            id, expirationTime = sid, exp
        end
        if id == spellId then return expirationTime or 0 end
    end
end

local function WatchSelfBuffs()
    if WhoDoesWhat:AurasSecret() then
        watch.wellFedExpires, watch.bagStacks, watch.bagExpires = nil, nil, nil
        return
    end
    local buffs, byName = OwnBuffs()

    local tent = WhoDoesWhat.CampingTent
    if tent and tent.debuffSpellId then
        local readyAt = OwnDebuffExpiry(tent.debuffSpellId)
        if watch.tentSeen and watch.tentReadyAt and not readyAt then
            Announce("tentAlert", L.ALERT_TENT_READY, { r = 0.25, g = 1, b = 0.25 })
        end
        watch.tentReadyAt, watch.tentSeen = readyAt, true
    end

    local wellFed = byName[WELL_FED_NAME]
    local expires = wellFed and wellFed.expirationTime or 0
    if watch.wellFedExpires and expires > watch.wellFedExpires + 1 then
        -- ponytail: whisper sound stands in until the custom file arrives.
        Announce("foodAlert", L.ALERT_FOOD_RENEWED,
            ChatTypeInfo["SYSTEM"], SOUNDKIT and SOUNDKIT.TELL_MESSAGE or 3081)
    end
    watch.wellFedExpires = expires

    local bag = WhoDoesWhat.SleepingBag
    if not bag or UnitLevel("player") >= 60 then return end
    local count, bagBuff = BagStackCount(buffs)
    local bagExpiry = bagBuff and bagBuff.expirationTime or 0
    -- Re-laid at full stacks: the count holds, the time jumps back up.
    local renewed = watch.bagExpires and bagExpiry > watch.bagExpires + 1
    watch.bagExpires = bagExpiry
    if watch.bagStacks and (count > watch.bagStacks or renewed) then
        if count > watch.bagStacks then watch.bagStackAt = GetTime() end
        if count >= BAG_FULL then
            Announce("sleepingBagAlert", L.CHECKLIST_SLEEPING_BAG_FULL:format(
                GetSpellInfo(bag.spellId) or L.CHECKLIST_SLEEPING_BAG),
                ChatTypeInfo["RAID_WARNING"], SOUNDKIT and SOUNDKIT.RAID_WARNING or 8959)
        end
    end
    if count == 0 then watch.bagStackAt = nil end
    watch.bagStacks = count
end

-- The model's list plus what only this character's bags and gear can say: the
-- picked food on the food entry, a battle and a guardian elixir, and one
-- entry per wielded weapon.
--
-- Extra fields on those entries:
--   pick      "food" / "petFood" / "alcohol" / an elixir slot key /
--             "mainHand" / "offHand": left-click opens a picker
--   pickNoun, useVerb   how the tooltip names the pick and its right-click
--   useItem   the picked item id, useCount how many are in your bags
--   useSummon, useName  the companion pet to summon on right-click (done in
--             PostClick, not a secure action), and what the tooltip calls it
--   activeName          the elixir or flask on you, when it isn't the pick
--   slot, hand     the weapon's inventory slot and enchant hand
--   bare      the weapon is meant to stay unenchanted; enchanted / windfury
--             say what is on it
--   forPet    one of the pet section's entries
--
-- Returns your entries, then the pet's: nil for anyone but a hunter, false
-- for a hunter with no pet out, otherwise the pet's list.
--
-- (Methods rather than locals below: this file is at Lua's 200-local limit.)
--
-- A companion pet's name and icon, by its journal GUID; nil once it has left
-- the collection.
function WhoDoesWhat:CompanionInfo(guid)
    local journal = self.CompanionJournal
    if not (journal and guid) then return nil end
    local _, customName, _, _, _, _, _, name, icon = journal.GetPetInfoByPetID(guid)
    if not name then return nil end
    return (customName and customName ~= "") and customName or name, icon
end

-- Summon it, called from a click's PostClick. Unprotected, so plain Lua will
-- do; a /run macro would trip the client's "allow custom scripts" prompt.
-- Summoning the pet already out dismisses it: the tile wants that (`toggle`),
-- a picker row doesn't, so a row skips a pet that's already out.
function WhoDoesWhat:SummonCompanion(guid, toggle)
    local journal = self.CompanionJournal
    if journal and guid and (toggle or journal.GetSummonedPetGUID() ~= guid) then
        journal.SummonPetByGUID(guid)
    end
end

-- The companion picker's rows: the pets last summoned first, then the rest
-- of the collection in the journal's order, 12 at most.
-- ponytail: read through the journal's own filters and search, so a pet
-- filtered out there is missing here too; clear them first if that bites.
function WhoDoesWhat:CompanionChoices()
    local journal = self.CompanionJournal
    local out, seen = {}, {}
    local function Add(guid)
        if #out >= 12 or not guid or seen[guid] then return end
        local name, icon = self:CompanionInfo(guid)
        if not name then return end
        seen[guid] = true
        out[#out + 1] = { value = guid, text = name, icon = icon }
    end
    for _, guid in ipairs(Picks().companionRecent or {}) do Add(guid) end
    for i = 1, journal and (journal.GetNumPets()) or 0 do
        if #out >= 12 then break end
        local guid, _, owned = journal.GetPetInfoByIndex(i)
        if owned then Add(guid) end
    end
    return out
end

-- Whether this warlock can conjure a Firestone or Spellstone (Forever).
function WhoDoesWhat:KnowsWarlockStones()
    for _, id in ipairs(self.WarlockStones and self.WarlockStones.creates or {}) do
        local name = GetSpellInfo(id)
        -- By name: that only answers for spells in the spellbook.
        if name and GetSpellInfo(name) then return true end
    end
    return false
end

-- The demon slot of a warlock with a Demonic Sacrifice buff up (`buffs`, from
-- OwnBuffs): the right sacrifice for their spec counts as the demon, or, with
-- Demonic Pact, as well as the one out. A wrong one glows as a wrong pick does.
function WhoDoesWhat:ApplyDemonicSacrifice(entry, buffs)
    local info = self.DemonicSacrifice
    -- Remembered for a sacrifice made while auras are hidden (OnEvent).
    if entry.running then watch.demonOut = entry.running.key end
    local index, buff, key
    for i, b in ipairs(buffs) do
        key = b.spellId and info.auras[b.spellId]
        if key then index, buff = i, b break end
    end
    if not buff then return end
    local pact = info.pact and WantsSelfCast(info.pact)
    if entry.running and not pact then
        -- Any summon cancels it. Only a held list can still show it: drop it,
        -- so the demon dying later doesn't read as sacrificed.
        table.remove(buffs, index)
        return
    end

    local demon, usual
    local right = info.right[self:GetAssignedRole(self:PlayerKey()) or ""]
    for _, d in ipairs(self.WarlockDemons) do
        if d.key == key then demon = d end
        if right and d.key == right[1] then usual = d end
    end
    local wrong = right ~= nil
    for _, k in ipairs(right or {}) do
        if k == key then wrong = false end
    end
    entry.sacrificed = demon
    entry.remaining = buff.remaining
    if wrong then
        entry.otherActive, entry.usualSacrifice = true, usual
        entry.eitherSacrifice = info.either and right[2] ~= nil
        -- Right-click brings your own pick, unless none is saved or it is already
        -- out (`selected` is the demon out when nothing is picked).
        if not entry.selected or entry.selected == entry.running
            or entry.selected.key ~= Picks().demon then
            entry.selected = usual
        end
        entry.has = not pact or entry.running ~= nil
    elseif not pact then
        -- No right-click: summoning anything would cancel the buff.
        entry.selected, entry.has = nil, true
    elseif entry.selected and (entry.selected.key == key
        or key == "succubus" and entry.selected.key == "incubus") then
        -- The pick is the demon given up; bringing it back cancels the buff.
        entry.selected, entry.has = entry.running, entry.running ~= nil
    end
    if not entry.running and not pact and demon then entry.icon = demon.icon end
end

-- Forever: a shaman's imbue on one weapon, beside its stone or oil. `state` is
-- what WeaponEnchantState read for it. `wanted` shows the slot empty; otherwise
-- (a caster or healer) it shows only once an imbue is picked or on.
function WhoDoesWhat:ImbueEntry(weapon, state, wanted)
    local kind = weapon.key .. "Imbue"
    local pick = Picks()[kind]
    local on = state[1] and true or false
    local entry = {
        id = "imbue:" .. weapon.key, key = kind, pick = kind,
        slot = weapon.slot, poison = true, selfSupplied = true,
        pickNoun = "imbue", useVerb = "Apply", enchanted = on, has = on, missing = not on,
        name = L.CHECKLIST_WEAPON_IMBUE:format(weapon.name),
        icon = GetInventoryItemTexture("player", weapon.slot),
        handLabel = weapon.shortLabel,
        remaining = on and state[2] and state[2] > 0 and state[2] / 1000 or nil,
    }
    local known = false
    for _, imbue in ipairs(self.ShamanImbues or {}) do
        -- By name: that only answers for spells in the spellbook.
        if GetSpellInfo(imbue.name) then
            known = true
            if pick == "imbue:" .. imbue.key then
                entry.useSpell, entry.icon = imbue.name, imbue.icon
            end
        end
    end
    if not known or not (wanted or pick or on) then return nil end
    local running = on and imbueByEnchant[state[3]]
    if running then
        entry.icon, entry.activeName = running.icon, running.name
        entry.otherActive = pick ~= nil and pick ~= "imbue:" .. running.key
    end
    return entry
end

local function CollectEntries()
    local entries = Assign.GetPlayerBuffChecklist()
    local picks = Picks()
    for _, entry in ipairs(entries) do
        if entry.key == "food" then
            entry.pick, entry.pickNoun, entry.useVerb = "food", "food", "Eat"
            ApplyPick(entry, picks.food)
        elseif entry.key == "alcohol" then
            entry.pick, entry.pickNoun, entry.useVerb = "alcohol", "drink", "Drink"
            ApplyPick(entry, picks.alcohol)
        end
    end

    local pet = nil
    if IsHunter() and WhoDoesWhat.ClientFeatures.petBuffs then
        pet = Assign.GetPetBuffChecklist() or false
        for _, entry in ipairs(pet or {}) do
            entry.forPet = true
            if entry.key == "food" then
                entry.name = L.CHECKLIST_PET_FOOD
                entry.pick, entry.pickNoun, entry.useVerb = "petFood", "pet food", "Feed"
                ApplyPick(entry, picks.petFood)
            end
        end
    end

    local buffs, buffsByName = OwnBuffs()
    local _, class = UnitClass("player")

    -- Sitting eating: the food entry counts down to the moment Well Fed lands,
    -- EAT_SECONDS after the eating aura started (not the aura's own 30
    -- seconds -- you are Well Fed long before you are done chewing). Read off
    -- when the "Food" aura began, like NovaConsumesHelper's eating timer.
    local eating = buffsByName[FOOD_AURA_NAME]
    watch.eatingUntil = nil
    if eating and eating.duration and eating.duration > 0 and eating.expirationTime then
        local startedAt = eating.expirationTime - eating.duration
        local wellFedAt = startedAt + EAT_SECONDS
        -- Landed already: a food buff put on you since you sat down.
        local foodBuffs = WhoDoesWhat.StatusBarChecks.food.buffSpellIds
        for _, buff in ipairs(buffs) do
            if (buff.name == WELL_FED_NAME or foodBuffs[buff.spellId or 0])
                and buff.duration and buff.duration > 0 and buff.expirationTime
                and buff.expirationTime - buff.duration > startedAt - 0.5 then
                wellFedAt = 0
            end
        end
        if wellFedAt > GetTime() then
            -- Also what puts the red X on the rest (watch.StopsEating).
            watch.eatingUntil = wellFedAt
            for _, entry in ipairs(entries) do
                if entry.key == "food" then entry.eatingUntil = wellFedAt end
            end
        end
    end

    -- Food or a drink used while auras are hidden: the board's tracking can't
    -- see it, so the timer started by OnAssumedCast below fills the slot.
    -- Well Fed only counts once the eating time is up.
    if WhoDoesWhat:AurasSecret() then
        for _, entry in ipairs(entries) do
            local used
            if entry.key == "food" then
                used = buffsByName[WELL_FED_NAME]
            elseif entry.key == "alcohol" and entry.useItem then
                used = buffsByName[GetItemSpell(entry.useItem) or ""]
            end
            if used and used.used and GetTime() >= (used.startsAt or 0) then
                entry.has, entry.missing = true, false
                entry.remaining = used.remaining
            end
        end
    end

    -- Aura (paladin), aspect (hunter), armor (mage, warlock) or demon
    -- (warlock): shows what is running, glows while that isn't the one you
    -- picked. Nothing picked yet adopts what is up.
    for _, swapper in ipairs(SwappersFor(class)) do
        local swapOptions = swapper.List()
        if #swapOptions > 0 then
            local running, selected
            if swapper.Running then running = swapper.Running(swapOptions) end
            for _, option in ipairs(swapOptions) do
                if not swapper.Running and buffsByName[option.name] then
                    running = option
                end
                if option.key == picks[swapper.key] then selected = option end
            end
            selected = selected or running
            if swapper.adoptsRunning and running then
                selected = running
                picks[swapper.key] = running.key
            end
            -- Gems: the best one known is what right-click conjures, and any
            -- gem held will do.
            if swapper.conjures then selected = swapOptions[1] end
            local entry = {
                id = "swap:" .. swapper.key, key = swapper.key, swap = swapper,
                swapOptions = swapOptions, name = swapper.name, selfSupplied = true,
                running = running, selected = selected,
                has = running ~= nil and (swapper.conjures or running == selected),
                icon = (running or selected or swapOptions[1]).icon,
            }
            if swapper.conjures and running then
                entry.useItem = running.itemId
                entry.useCount = GetItemCount(running.itemId, false, true)
            end
            if swapper.key == "demon" then
                WhoDoesWhat:ApplyDemonicSacrifice(entry, buffs)
            end
            entry.missing = not entry.has
            entries[#entries + 1] = entry
        end
    end

    -- Omen of Clarity, Inner Fire, Righteous Fury, Trueshot Aura (SELF_CASTS).
    for _, cast in ipairs(SELF_CASTS[class] or {}) do
        if WantsSelfCast(cast) then
            local spell = cast.spell
            local buff = buffsByName[spell.name]
            entries[#entries + 1] = {
                id = "self:" .. cast.key, key = cast.key, name = spell.name,
                icon = spell.icon, selfSupplied = true, castSpell = spell.name,
                castToggles = cast.toggles,
                has = buff ~= nil, missing = buff == nil,
                remaining = buff and buff.remaining,
            }
        end
    end

    -- Cozy Sleeping Bag (Forever): its experience buff, stacks in the corner;
    -- right-click lays the bag down. Nothing to gain at 60.
    local bag = WhoDoesWhat.SleepingBag
    local bagMode = WhoDoesWhat.db.char.buffChecklistSleepingBag
    if bag and bagMode ~= "never" and UnitLevel("player") < 60 then
        local stacks, buff = BagStackCount(buffs)
        local held = GetItemCount(bag.itemId) > 0
        if buff or (bagMode == "bag" and held) then
            local spellName, _, spellIcon = GetSpellInfo(bag.spellId)
            entries[#entries + 1] = {
                id = "self:sleepingBag", key = "sleepingBag",
                name = spellName or ItemName(bag.itemId),
                -- The buff's icon while it is on you, the bag's while it is not.
                icon = buff and spellIcon or GetItemIcon(bag.itemId) or spellIcon,
                selfSupplied = true, warnSeconds = 15 * 60,
                has = buff ~= nil, missing = buff == nil,
                remaining = buff and buff.remaining,
                charges = stacks > 1 and stacks or nil,
                countdownUntil = buff and watch.bagStackAt and stacks < BAG_FULL
                    and watch.bagStackAt + (BAG_FULL - stacks) * BAG_STACK_SECONDS or nil,
                useItem = held and bag.itemId or nil, useCount = held and 1 or 0,
                useVerb = "Use",
            }
        end
    end

    -- Arcane Censer (Forever): its buff, only while the censer is in your
    -- bags; right-click uses it.
    local censer = WhoDoesWhat.ArcaneCenser
    if censer and WhoDoesWhat.db.char.buffChecklistCenser then
        local held = GetItemCount(censer.itemId) > 0
        local buff
        for _, b in ipairs(buffs) do
            if b.spellId == censer.spellId then buff = b break end
        end
        if held then
            local spellName, _, spellIcon = GetSpellInfo(censer.spellId)
            entries[#entries + 1] = {
                id = "self:arcaneCenser", key = "arcaneCenser",
                warnSeconds = 30 * 60,
                name = spellName or ItemName(censer.itemId),
                icon = buff and spellIcon or GetItemIcon(censer.itemId) or spellIcon,
                selfSupplied = true,
                has = buff ~= nil, missing = buff == nil,
                remaining = buff and buff.remaining,
                useItem = held and censer.itemId or nil, useCount = held and 1 or 0,
                useVerb = "Use",
            }
        end
    end

    -- Companion pet (Forever): any pet out counts. One summoned by any means
    -- becomes the pick and moves to the top of the picker.
    local journal = WhoDoesWhat.db.char.buffChecklistCompanion
        and WhoDoesWhat.CompanionJournal
    if journal then
        local out = journal.GetSummonedPetGUID()
        if out then
            picks.companion = out
            local recent = picks.companionRecent or {}
            if recent[1] ~= out then
                for i = #recent, 1, -1 do
                    if recent[i] == out then table.remove(recent, i) end
                end
                table.insert(recent, 1, out)
                recent[13] = nil
                picks.companionRecent = recent
            end
        end
        local pickName, pickIcon = WhoDoesWhat:CompanionInfo(picks.companion)
        local _, owned = journal.GetNumPets()
        if out or (owned or 0) > 0 then
            entries[#entries + 1] = {
                id = "self:companion", key = "companion", quietLoss = true,
                pick = "companion", pickNoun = "companion", useVerb = "Summon",
                name = L.CHECKLIST_COMPANION, selfSupplied = true,
                icon = pickIcon or "Interface\\Icons\\INV_Box_PetCarrier_01",
                has = out ~= nil, missing = out == nil,
                activeName = out and WhoDoesWhat:CompanionInfo(out) or nil,
                useSummon = pickName and picks.companion or nil,
                useName = pickName,
            }
        end
    end

    -- Camp Tent (Forever): wears its rested debuff's icon. Glows while the
    -- tent is ready to pitch, right-click pitches it; while the debuff is on
    -- it counts down to the next pitch, by the buffs' warning-window rule.
    -- Rested experience is moot at 60.
    local tent = WhoDoesWhat.CampingTent
    if tent and tent.debuffSpellId and UnitLevel("player") < 60 then
        local held = GetItemCount(tent.itemId) > 0
        if held or watch.tentReadyAt then
            local _, _, debuffIcon = GetSpellInfo(tent.debuffSpellId)
            local cooling = watch.tentReadyAt ~= nil
            entries[#entries + 1] = {
                id = "self:campingTent", key = "campingTent", quietLoss = true,
                name = ItemName(tent.itemId),
                icon = debuffIcon or GetItemIcon(tent.itemId), selfSupplied = true,
                has = cooling, missing = not cooling,
                remaining = cooling and watch.tentReadyAt > 0
                    and watch.tentReadyAt - GetTime() or nil,
                useItem = held and tent.itemId or nil, useCount = held and 1 or 0,
                useVerb = "Use",
            }
        end
    end


    local consumables = ActiveConsumables(buffs)
    local petConsumables = pet and ActiveConsumables((OwnBuffs("pet"))) or {}
    -- `forPet` builds the pet's copy of a slot: its own pick (slot.petKey),
    -- read off the pet's auras, and added to the pet's list.
    local function AddConsumableSlot(slot, prefix, noun, verb, forPet)
        local active = (forPet and petConsumables or consumables)[slot.category]
        -- The raid buff of the slot's stat fills it as well as any scroll would.
        local classBuff = not forPet and slot.classBuff
            and WhoDoesWhat.StatusBarChecks[slot.classBuff]
        if not active and classBuff
            and WhoDoesWhat:HasBuff(WhoDoesWhat:PlayerKey(), slot.classBuff) then
            active = { name = classBuff.name, icon = classBuff.icon, classBuff = true,
                remaining = WhoDoesWhat:GetBuffTimeRemaining(WhoDoesWhat:PlayerKey(),
                    slot.classBuff) }
        end
        local pickKey = forPet and slot.petKey or slot.key
        local entry = {
            id = prefix .. slot.key, key = pickKey, pick = pickKey,
            pickNoun = noun, useVerb = verb, forPet = forPet,
            -- A scroll reads onto a friendly target, so it is aimed (unit2): onto
            -- the pet for its copy, onto you otherwise -- never whoever you target.
            useUnit = forPet and "pet" or "player",
            name = slot.name, selfSupplied = true,
            has = active ~= nil, missing = active == nil,
            remaining = active and active.remaining,
            activeName = active and active.name,
            icon = active and active.icon or GetItemIcon(slot.defaultIcon),
        }
        entry.activeItem = active and active.spellId and itemBySpellId[active.spellId] or nil
        ApplyPick(entry, picks[pickKey])
        -- What is on you outranks what you would drink next.
        if active and active.icon then entry.icon = active.icon end
        -- Up, but not the one picked -- another elixir, a lower scroll rank.
        -- The slot is full so it isn't missing, but it glows as expiring: it
        -- wants replacing. Compared by spell id where both have one, since a
        -- scroll's ranks all share a name.
        --
        -- Unless someone else put it on you: a juju a friend threw is one you
        -- can't drink over (Juju Power blocks the weaker Strength elixirs), so
        -- it simply fills the slot until it fades and the pick comes back.
        entry.appliedBy = active and active.fromOther
        if active and entry.useItem and not active.classBuff and not entry.appliedBy then
            local pickedName, pickedSpellId = GetItemSpell(entry.useItem)
            if pickedSpellId and active.spellId then
                entry.otherActive = pickedSpellId ~= active.spellId
                    and itemBySpellId[active.spellId] ~= entry.useItem
            elseif pickedName then
                entry.otherActive = pickedName ~= active.name
            end
        end
        local list = forPet and pet or entries
        list[#list + 1] = entry
        return entry
    end

    if WhoDoesWhat.ElixirItems and WhoDoesWhat.db.char.buffChecklistElixirs then
        for _, slot in ipairs(ELIXIR_SLOTS) do
            AddConsumableSlot(slot, "elixir:", "elixir", "Drink")
        end
    end

    -- Scrolls of Agility and Strength, for the physical damage roles: whoever
    -- the raid would give Battle Shout, plus every hunter (whose ranged roles
    -- don't stand in a shout, but do want the agility). A Scroll of
    -- Protection instead goes to whoever is marked as a tank.
    local member = Assign.FindMember(WhoDoesWhat:PlayerKey())
    local physical = member
        and (class == "HUNTER" or WhoDoesWhat:WantsBattleShout(member))
    local tank = WhoDoesWhat:IsMarkedTank(WhoDoesWhat:PlayerKey())
    local manaUser = member and not WhoDoesWhat.ManaExcludedClasses[member.classInfo.name]
    -- A stat slot takes a scroll or an elixir, so it is "used", not "read".
    local noun, verb = "scroll", "Read"
    if statSlots then noun, verb = "consumable", "Use" end
    -- A melee extra that is on and up (Dragonbreath Chili) adds the elixir
    -- slots that feed it (its `elixirs`), whatever the role.
    local extraElixirs = {}
    for _, extra in ipairs(WhoDoesWhat.MeleeExtras) do
        if extra.elixirs and WhoDoesWhat.db.char[extra.setting] then
            for _, b in ipairs(buffs) do
                if b.spellId == extra.spellId then
                    for category in pairs(extra.elixirs) do
                        extraElixirs[category] = true
                    end
                    break
                end
            end
        end
    end
    if WhoDoesWhat.ScrollItems and WhoDoesWhat.db.char.buffChecklistScrolls then
        for _, slot in ipairs(SCROLL_SLOTS) do
            local wanted, rangedAP = physical, false
            if slot.tankOnly then wanted = tank end
            if slot.everyone then wanted = member ~= nil end
            if slot.manaOnly then wanted = manaUser end
            if slot.physicalOrTank then
                wanted = physical or tank
                -- Only Juju Might helps a ranged hunter, so the slot shows
                -- while one is in your bags or on you.
                if member and WhoDoesWhat:IsRangedHunter(member) then
                    local on = consumables[slot.category]
                    if on and WhoDoesWhat:IsElixirUselessToYou(itemBySpellId[on.spellId or 0]) then
                        consumables[slot.category], on = nil, nil
                    end
                    rangedAP = true
                    wanted = on ~= nil or GetItemCount(WhoDoesWhat.JUJU_MIGHT) > 0
                end
            end
            if slot.meleeOnly then
                wanted = member ~= nil and WhoDoesWhat:WantsBattleShout(member)
            end
            if slot.wants then
                wanted = member ~= nil and WhoDoesWhat.StatElixirWants[slot.category](member)
                if extraElixirs[slot.category] then wanted = true end
            end
            if slot.rowScope then
                local scope = WhoDoesWhat:GetStatusBarCheckOptions(
                    "elixir_" .. slot.category).scope
                local inRaid = IsInRaid() or watch.asInRaid
                if scope == "raid" and not inRaid then wanted = false end
                if scope == "party" and (inRaid or not IsInGroup()) then
                    wanted = false
                end
            end
            if slot.grouped and not (IsInGroup() or watch.asInRaid) then wanted = false end
            if slot.yields and WhoDoesWhat:ClassBuffSupersedes(slot.classBuff) then
                wanted = false
            end
            if wanted then
                local entry = AddConsumableSlot(slot, "scroll:", noun, verb)
                if rangedAP then entry.name = L.CHECKLIST_STAT_RANGED_AP end
            end
        end
    end
    -- Bogling Root and the like, for tanks and physical damage, while some is
    -- in your bags -- or, while Raid Prep is open, with none left too.
    for _, extra in ipairs(WhoDoesWhat.MeleeExtras) do
        local count = GetItemCount(extra.itemId)
        if WhoDoesWhat.db.char[extra.setting] and (physical or tank)
            and (count > 0 or watch.asInRaid) then
            local buff
            for _, b in ipairs(buffs) do
                if b.spellId == extra.spellId then buff = b break end
            end
            local spellName, _, spellIcon = GetSpellInfo(extra.spellId)
            entries[#entries + 1] = {
                id = "self:" .. extra.key, key = extra.key, warnSeconds = 2 * 60,
                name = spellName or ItemName(extra.itemId),
                icon = buff and spellIcon or GetItemIcon(extra.itemId) or spellIcon,
                selfSupplied = true,
                has = buff ~= nil, missing = buff == nil,
                remaining = buff and buff.remaining,
                useItem = extra.itemId, useCount = count,
                useVerb = "Use",
            }
        end
    end

    -- And the pet's: a scroll reads onto a friendly target, and every hunter
    -- pet fights in melee.
    if pet and WhoDoesWhat.ScrollItems and WhoDoesWhat.db.char.buffChecklistScrolls then
        for _, slot in ipairs(SCROLL_SLOTS) do
            if slot.petKey then
                AddConsumableSlot(slot, "pet:scroll:", "scroll", "Read", true)
            end
        end
    end

    -- A Bloodmyst crystal: one slot, whichever of the three is picked.
    if WhoDoesWhat.CrystalItems and WhoDoesWhat.db.char.buffChecklistCrystals then
        for _, slot in ipairs(CRYSTAL_SLOTS) do
            AddConsumableSlot(slot, "crystal:", "crystal", "Use")
        end
    end

    local weapons = WhoDoesWhat.db.char.buffChecklistWeapons
    local states = weapons and { WeaponEnchantState() }
    -- Poisons go in as they're built, the weapons' own slots after them, so
    -- both poisons sit together ahead of the stones.
    local weaponEntries = {}
    local stone = class == "WARLOCK" and WhoDoesWhat:KnowsWarlockStones()
    local shamanImbues = class == "SHAMAN" and separatePoisons
    -- The weapon slot is named by what this class puts in it. Forever stacks
    -- poisons and imbues with a stone or oil, so they are not in the name there.
    local weaponNoun, weaponName = "enchant", L.CHECKLIST_WEAPON_ENCHANT
    if class == "ROGUE" and not separatePoisons then
        weaponNoun, weaponName = "enchantRogue", L.CHECKLIST_WEAPON_ENCHANT_ROGUE
    elseif class == "SHAMAN" and not separatePoisons then
        weaponNoun, weaponName = "enchantShaman", L.CHECKLIST_WEAPON_ENCHANT_SHAMAN
    elseif stone then
        weaponNoun, weaponName = "enchantOil", L.CHECKLIST_WEAPON_ENCHANT_OIL
    end
    for _, weapon in ipairs(WEAPON_SLOTS) do
        if weapons and WieldsWeapon(weapon.slot) then
            local state = states[weapon.hand]
            local enchanted = state[1] and true or false
            local pick = picks[weapon.key]
            -- A poison picked here before poisons got their own slot: drop
            -- it, so the weapon's picker stops offering it.
            if separatePoisons and poisonItems[pick] then
                picks[weapon.key], pick = nil, nil
            end
            -- Likewise an imbue, which moves to its own slot (Forever).
            if shamanImbues and type(pick) == "string" and pick:find("^imbue:") then
                picks[weapon.key .. "Imbue"] = picks[weapon.key .. "Imbue"] or pick
                picks[weapon.key], pick = nil, nil
            end
            local entry = {
                id = "weapon:" .. weapon.key, key = weapon.key, pick = weapon.key,
                slot = weapon.slot, hand = weapon.hand, selfSupplied = true,
                pickNoun = weaponNoun, useVerb = "Apply", enchanted = enchanted,
                icon = GetInventoryItemTexture("player", weapon.slot),
                handLabel = weapon.shortLabel,
            }
            if pick == "none" then
                entry.bare = true
                entry.name = L.CHECKLIST_WEAPON_BARE:format(weapon.name)
                entry.windfury = enchanted and windfuryEnchants[state[3]] == true
                -- Windfury Totem reaches the shaman's party and no further, like
                -- a shout: with no shaman in yours, a bare weapon waits for
                -- nothing, so it reads as wrong until Windfury is actually on.
                entry.noShaman = not entry.windfury and not PartyHasShaman()
                entry.has = entry.windfury or (not enchanted and not entry.noShaman)
            else
                entry.name = weaponName:format(weapon.name)
                entry.has = enchanted
                local ms = state[2]
                entry.remaining = enchanted and ms and ms > 0 and ms / 1000 or nil
                -- Poisons carry charges; stones and oils report 0.
                local charges = enchanted and state[4]
                entry.charges = charges and charges > 0 and charges or nil
                local imbueKey = type(pick) == "string" and pick:match("^imbue:(.+)$")
                if imbueKey then
                    -- A shaman's own imbue: right-click casts it (useSpell).
                    for _, imbue in ipairs(WhoDoesWhat.ShamanImbues or {}) do
                        if imbue.key == imbueKey then
                            entry.useSpell, entry.icon = imbue.name, imbue.icon
                        end
                    end
                elseif type(pick) == "number" then
                    -- A stone picked for the weapon you held before (a sword
                    -- swapped for a mace) can't go on this one. The pick is
                    -- left alone, and kept as that edge's own ("mainHand:
                    -- sharp") for when you pick another here. This edge uses
                    -- the stone you last picked for it; out of that, the one
                    -- already on it, then the best of that edge in your bags.
                    -- With none of those it stays, marked as the wrong edge.
                    local fits = weaponItems[pick]
                    local edge = WieldedEdge(weapon.key)
                    local preferred
                    if fits ~= nil and fits ~= true and edge and fits ~= edge then
                        picks[weapon.key .. ":" .. fits] = pick
                        local own = picks[weapon.key .. ":" .. edge]
                        local onItem = enchanted and itemByEnchant[state[3]]
                        local bestRank
                        for rank, pair in ipairs(WhoDoesWhat.WeaponEnchantItems) do
                            if pair[3] == edge and GetItemCount(pair[1]) > 0
                                and (not bestRank or rank > bestRank) then
                                preferred, bestRank = pair[1], rank
                            end
                        end
                        if onItem and weaponItems[onItem] == edge then preferred = onItem end
                        pick = own or preferred or pick
                    end
                    entry.activeItem = enchanted and itemByEnchant[state[3]] or nil
                    pick = ApplyPick(entry, pick, preferred)
                    fits = weaponItems[pick]
                    entry.wrongEdge = fits ~= nil and fits ~= true and fits ~= edge
                end
                -- What is on the weapon shows as itself, and glows when it
                -- isn't the pick: a second Flametongue lands on the off hand
                -- you meant for Windfury, a lesser oil is still running. An
                -- enchant id we don't list just counts as enchanted.
                local enchantID = enchanted and state[3]
                local onImbue = enchantID and imbueByEnchant[enchantID]
                local onItem = enchantID and itemByEnchant[enchantID]
                if onImbue then
                    entry.icon, entry.activeName = onImbue.icon, onImbue.name
                    entry.otherActive = pick ~= nil and onImbue.key ~= imbueKey
                elseif onItem then
                    entry.icon = GetItemIcon(onItem) or entry.icon
                    entry.activeName = ItemName(onItem)
                    entry.otherActive = pick ~= nil and onItem ~= pick
                end
            end
            entry.missing = not entry.has
            weaponEntries[#weaponEntries + 1] = entry

            if shamanImbues then
                local entryImbue = WhoDoesWhat:ImbueEntry(weapon, states[weapon.hand + 2] or {},
                    physical or tank or not WhoDoesWhat:GetAssignedRole(WhoDoesWhat:PlayerKey()))
                if entryImbue then entries[#entries + 1] = entryImbue end
            end

            if separatePoisons and (class == "ROGUE" or stone) then
                local poison = states[weapon.hand + 2] or {}
                local kind = weapon.key .. (stone and "Stone" or "Poison")
                local p = {
                    id = "poison:" .. weapon.key, key = kind, pick = kind,
                    slot = weapon.slot, poison = true, selfSupplied = true,
                    pickNoun = stone and "stone" or "poison", useVerb = "Apply",
                    enchanted = poison[1] and true or false,
                    name = (stone and L.CHECKLIST_WEAPON_STONE
                        or L.CHECKLIST_WEAPON_POISON):format(weapon.name),
                    icon = GetInventoryItemTexture("player", weapon.slot),
                    handLabel = weapon.shortLabel,
                }
                p.has = p.enchanted
                local ms = poison[2]
                p.remaining = p.enchanted and ms and ms > 0 and ms / 1000 or nil
                p.charges = p.enchanted and poison[4] and poison[4] > 0 and poison[4] or nil
                local pick = picks[kind]
                p.activeItem = p.enchanted and itemByEnchant[poison[3]] or nil
                if type(pick) == "number" then pick = ApplyPick(p, pick) end
                local onItem = p.enchanted and itemByEnchant[poison[3]]
                if onItem then
                    p.icon = GetItemIcon(onItem) or p.icon
                    p.activeName = ItemName(onItem)
                    p.otherActive = pick ~= nil and onItem ~= pick
                end
                p.missing = not p.has
                entries[#entries + 1] = p
            end
        end
    end
    for _, entry in ipairs(weaponEntries) do entries[#entries + 1] = entry end
    SortEntries(entries)
    if pet then SortEntries(pet) end
    return entries, pet
end

-- Raid Prep (Forever): one entry per kind of on-use consumable your role gets
-- (RaidPrepByRole), in RaidPrepSlots' order. `prep` marks them; `has` is
-- holding any of the kind. With none, at level 60, it is `empty` (the red X);
-- a needed kind is also `missing`, which turns the bar red.
-- `prepHeld` remembers what each icon's click was last set to use: it can't
-- change in a fight, so in one the icon keeps showing that item.
watch.prepHeld = {}

function watch.PrepRole()
    local roleId = WhoDoesWhat:GetAssignedRole(WhoDoesWhat:PlayerKey())
    if WhoDoesWhat.RaidPrepByRole[roleId or ""] then return roleId end
    local _, token = UnitClass("player")
    local class = Assign.GetClassInfoByToken(token)
    local byGroupRole = class and WhoDoesWhat.RaidPrepFallback[class.name]
    if not byGroupRole then return nil end
    local _, role
    if roleId then _, role = WhoDoesWhat:FindRoleById(roleId) end
    return role and byGroupRole[role.wowRole or ""] or byGroupRole.dps
end

function watch.PrepEntries()
    local out = {}
    if not WhoDoesWhat.RaidPrepSlots
        or not WhoDoesWhat.db.profile.settings.buffChecklistRaidPrep then
        return out
    end
    local kinds = WhoDoesWhat.RaidPrepByRole[watch.PrepRole() or ""]
    if not kinds then return out end
    -- Slot key -> needed (true) or only offered (false).
    local wanted, needed = {}, true
    for word in kinds:gmatch("%S+") do
        if word == "|" then needed = false else wanted[word] = needed end
    end
    -- The lists are for level 60 raids: nothing is marked while levelling.
    local raiding = UnitLevel("player") >= 60
    local held = {}
    for _, item in ipairs(BagItems()) do held[item.id] = true end
    local combat = InCombatLockdown()
    for _, slot in ipairs(WhoDoesWhat.RaidPrepSlots) do
        if wanted[slot.key] ~= nil then
            local best
            for _, id in ipairs(slot.items) do
                if held[id] and GetItemCount(id) > 0 then best = id break end
            end
            local entry = {
                id = "prep:" .. slot.key, key = slot.pick, pick = slot.pick, prep = true,
                pickNoun = "prep", useVerb = slot.drink and "Drink" or "Use",
                useUnit = slot.onSelf and "player" or nil,
                name = slot.name, selfSupplied = true, icon = GetItemIcon(slot.items[1]),
            }
            if combat and watch.prepHeld[slot.key] then
                local id = watch.prepHeld[slot.key]
                entry.useItem, entry.useCount = id, GetItemCount(id)
                entry.icon = GetItemIcon(id) or entry.icon
            elseif best then
                ApplyPick(entry, Picks()[slot.pick], best)
            end
            if not combat then watch.prepHeld[slot.key] = entry.useItem end
            entry.has = best ~= nil
            entry.empty = best == nil and raiding
            entry.missing = entry.empty and wanted[slot.key]
            entry.keepColor = slot.keepColor
            out[#out + 1] = entry
        end
    end
    return out
end

-- ---------------------------------------------------------------------------
-- Asking
-- ---------------------------------------------------------------------------

-- One request per buff every few seconds, so an impatient hand posts once.
local REQUEST_COOLDOWN = 10
local lastRequest = {}

-- Whisper the caster the checklist named, or party chat for a shout, which
-- reaches exactly the warriors whose shout reaches you. Anyone who can't be
-- whispered -- a fake raider, nobody named, not in a group -- gets the line
-- printed instead, the way the Shout Bar's request does solo.
local function AskFor(entry)
    local now = GetTime()
    if lastRequest[entry.id] and now - lastRequest[entry.id] < REQUEST_COOLDOWN then
        return
    end
    lastRequest[entry.id] = now
    -- In `S`: party chat's strings, or the whispered caster's.
    local function Request(S)
        local name = entry.NameIn and entry.NameIn(S) or entry.name
        local line = entry.forPet
            and Fill(S.CHECKLIST_ASK_PET, { buff = name, pet = UnitName("pet") or "" })
            or S.CHECKLIST_ASK:format(name)
        return S.CHAT_TAGGED:format(line)
    end
    if entry.isShout then
        if IsInGroup() then
            SendChatMessage(Request(WhoDoesWhat:ChatLocale()), "PARTY")
        else
            WhoDoesWhat:Print(Request(L))
        end
        return
    end
    local target = entry.askName
    local member = target and Assign.FindMember(target)
    if member and not member.isFake and IsInGroup() then
        SendChatMessage(Request(WhoDoesWhat:WhisperLocale(target)), "WHISPER", nil,
            WhoDoesWhat:WhisperName(target))
    elseif target then
        WhoDoesWhat:Print(Fill(L.CHECKLIST_ASK_TO,
            { request = Request(L), name = WhoDoesWhat:DisplayName(target) }))
    else
        WhoDoesWhat:Print(L.CHECKLIST_NOBODY_TO_ASK:format(entry.name))
    end
end

-- ---------------------------------------------------------------------------
-- Picker (the trundle)
-- ---------------------------------------------------------------------------

local PICKER_W = 230
local PICKER_ROW_H = 20

-- Both pop-outs (this picker and the aura/aspect menu below) wear the main
-- window's dress: gold edge, its blue title strip as a header, the Paladin
-- Bar's near-black navy inside.
local POPOUT_HEADER_H = 18
-- Alternating rows, a faint lift over the dark fill.
local POPOUT_ROW_COLORS = { { 1, 1, 1, 0.025 }, { 1, 1, 1, 0.07 } }

local function StylePopout(f)
    f:SetFrameStrata("DIALOG")
    f:SetClampedToScreen(true)
    f:EnableMouse(true)
    f:SetBackdrop({
        bgFile = "Interface\\Buttons\\WHITE8x8",
        edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
        tile = false, edgeSize = 16,
        insets = { left = INSET, right = INSET, top = INSET, bottom = INSET },
    })
    local fill, edge = WhoDoesWhat.Theme.paladinBarFill, WhoDoesWhat.Theme.mainBorder
    f:SetBackdropColor(fill[1], fill[2], fill[3], fill[4])
    f:SetBackdropBorderColor(edge[1], edge[2], edge[3])
    -- On the frame's BACKGROUND, over the fill and under the gold edge, like
    -- the window headers.
    local header = f:CreateTexture(nil, "BACKGROUND", nil, 1)
    header:SetPoint("TOPLEFT", INSET, -INSET)
    header:SetPoint("TOPRIGHT", -INSET, -INSET)
    header:SetHeight(POPOUT_HEADER_H)
    header:SetColorTexture(unpack(WhoDoesWhat.Theme.window.titleBarColor))
    local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    title:SetPoint("LEFT", header, "LEFT", 6, 0)
    local gold = WhoDoesWhat.Theme.gold
    title:SetTextColor(gold[1], gold[2], gold[3])
    f.title = title
    local hint = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    hint:SetPoint("RIGHT", header, "RIGHT", -6, 0)
    hint:SetTextColor(0.62, 0.66, 0.75)
    f.hint = hint
end

-- How right-click uses an item for this entry: a macro for a weapon (an oil is
-- used, then aimed at the slot -- "/use item" + "/use 16"), a plain item use
-- otherwise. Consumables add unit2 on top of this (entry.useUnit): "pet" for
-- a pet scroll, "player" for yours, so a scroll never lands on your target.
function ItemUseAction(entry, itemID)
    if entry.slot then
        return "macro", string.format("/use item:%d\n/use %d", itemID, entry.slot)
    end
    return "item", "item:" .. itemID
end

-- String keys, by picker kind.
local PICKER_TITLES = {
    food = "CHECKLIST_PICKER_FOOD", alcohol = "CHECKLIST_PICKER_ALCOHOL",
    mainHand = "CHECKLIST_MAIN_HAND", offHand = "CHECKLIST_OFF_HAND",
    mainHandPoison = "CHECKLIST_MAIN_HAND_POISON", offHandPoison = "CHECKLIST_OFF_HAND_POISON",
    mainHandImbue = "CHECKLIST_MAIN_HAND_IMBUE", offHandImbue = "CHECKLIST_OFF_HAND_IMBUE",
    mainHandStone = "CHECKLIST_WARLOCK_STONE", offHandStone = "CHECKLIST_WARLOCK_STONE",
    battleElixir = "CHECK_BATTLE_ELIXIR", guardianElixir = "CHECK_GUARDIAN_ELIXIR",
    petFood = "CHECKLIST_PET_FOOD",
    agilityScroll = "CHECKLIST_SCROLL_AGILITY", strengthScroll = "CHECKLIST_SCROLL_STRENGTH",
    petAgilityScroll = "CHECKLIST_PET_SCROLL_AGILITY",
    petStrengthScroll = "CHECKLIST_PET_SCROLL_STRENGTH",
    crystal = "CHECKLIST_CRYSTAL",
    companion = "CHECKLIST_COMPANION",
}
-- A scroll slot's picker wears the slot's own name (a stat on Classic Era).
for _, slot in ipairs(SCROLL_SLOTS) do PICKER_TITLES[slot.key] = slot.nameKey end
for _, slot in ipairs(WhoDoesWhat.RaidPrepSlots or {}) do
    PICKER_TITLES[slot.pick] = slot.nameKey
end
-- By the entry's pickNoun, an English id: the noun as the tooltips say it,
-- and what an empty picker says.
local PICK_NOUN_KEYS = {
    food = "CHECKLIST_NOUN_FOOD", drink = "CHECKLIST_NOUN_DRINK",
    ["pet food"] = "CHECKLIST_NOUN_PET_FOOD", scroll = "CHECKLIST_NOUN_SCROLL",
    elixir = "CHECKLIST_NOUN_ELIXIR", enchant = "CHECKLIST_NOUN_ENCHANT",
    enchantRogue = "CHECKLIST_NOUN_ENCHANT_ROGUE",
    enchantShaman = "CHECKLIST_NOUN_ENCHANT_SHAMAN",
    enchantOil = "CHECKLIST_NOUN_ENCHANT_OIL",
    poison = "CHECKLIST_NOUN_POISON", stone = "CHECKLIST_NOUN_STONE",
    imbue = "CHECKLIST_NOUN_IMBUE",
    crystal = "CHECKLIST_NOUN_CRYSTAL",
    consumable = "CHECKLIST_NOUN_CONSUMABLE",
    companion = "CHECKLIST_NOUN_COMPANION",
}
local PICKER_EMPTY = {
    food = "CHECKLIST_EMPTY_FOOD", drink = "CHECKLIST_EMPTY_DRINK",
    ["pet food"] = "CHECKLIST_EMPTY_PET_FOOD", scroll = "CHECKLIST_EMPTY_SCROLL",
    elixir = "CHECKLIST_EMPTY_ELIXIR", enchant = "CHECKLIST_EMPTY_ENCHANT",
    enchantRogue = "CHECKLIST_EMPTY_ENCHANT_ROGUE",
    enchantShaman = "CHECKLIST_EMPTY_ENCHANT",
    enchantOil = "CHECKLIST_EMPTY_ENCHANT_OIL",
    poison = "CHECKLIST_EMPTY_POISON", stone = "CHECKLIST_EMPTY_STONE",
    crystal = "CHECKLIST_EMPTY_CRYSTAL",
    consumable = "CHECKLIST_EMPTY_STAT",
    companion = "CHECKLIST_EMPTY_COMPANION",
    prep = "CHECKLIST_EMPTY_PREP",
}
-- By the entry's useVerb, also an English id: its right-click hint.
local USE_VERB_KEYS = {
    Eat = "CHECKLIST_HINT_EAT", Drink = "CHECKLIST_HINT_DRINK",
    Feed = "CHECKLIST_HINT_FEED", Read = "CHECKLIST_HINT_READ",
    Apply = "CHECKLIST_HINT_APPLY", Use = "CHECKLIST_HINT_USE",
    Summon = "CHECKLIST_HINT_SUMMON",
}

local function PickNoun(entry)
    if entry.prep then return entry.name end
    return L[PICK_NOUN_KEYS[entry.pickNoun]]
end

-- One picker per slot kind ("food", "mainHand", "battleElixir", ...), each a
-- secure frame of secure rows: a right-click on a row uses what it picks, and
-- that is protected. They work in combat the way the Paladin Bar's menus do --
-- everything a picker holds is laid out ahead of time, out of combat, on every
-- refresh (FillPickers), and a fight only ever shows, hides and repaints them.
-- Opening one is the grid button's secure OnClick snippet (the swap menu's
-- toggle, below), which also closes every other pop-out. A bag change mid-fight
-- updates the counts but can't add or drop a row until the fight ends. Not in
-- UISpecialFrames: Escape would try to hide a protected frame mid-fight.
local pickers = {}
local pickerCount = 0
-- Swapper key -> its swap menu (EnsureSwapper). Registered on the hub the same
-- way, so the grid's snippet closes them along with the pickers.
local swapMenus = {}

local function AnyPickerShown()
    for _, p in pairs(pickers) do
        if p:IsShown() then return true end
    end
    for _, menu in pairs(swapMenus) do
        if menu:IsShown() then return true end
    end
    return false
end

-- Out of combat only: they are protected frames.
local function HidePickers()
    if InCombatLockdown() then return end
    for _, p in pairs(pickers) do p:Hide() end
    for _, menu in pairs(swapMenus) do menu:Hide() end
end

-- A shaman's own weapon imbues, offered in the weapon pickers beside the oils.
-- `entry` is the slot asking: on Forever its own imbue slot, elsewhere the
-- weapon's one slot.
local function KnownImbues(entry)
    local _, class = UnitClass("player")
    local out = {}
    if class ~= "SHAMAN" or not entry.slot
        or (entry.pickNoun == "imbue") ~= separatePoisons then
        return out
    end
    for _, imbue in ipairs(WhoDoesWhat.ShamanImbues or {}) do
        if GetSpellInfo(imbue.name) then out[#out + 1] = imbue end
    end
    return out
end

-- Post body on each row: close the picker once the click (and any use) has
-- gone out. The hint row picks nothing, so it leaves the picker up.
local PICKER_ROW_POST_SNIPPET = [==[
    if not down then owner:Hide() end
]==]

-- A wrapped OnClick only runs its post body when the pre body hands back a
-- message (its second return; the first, nil, leaves the button alone). The
-- hint row picks nothing, so it sends none and the picker stays up. The close
-- waits for the release: hiding on the press would take the row away before a
-- client that acts on key-up ever used anything.
local PICKER_ROW_PRE_SNIPPET = [==[
    if self:GetAttribute("choosable") then return nil, "close" end
]==]

local function PickerRow(p, index)
    local row = p.rows[index]
    if row then return row end
    row = CreateFrame("Button", p:GetName() .. "Row" .. index, p,
        "SecureActionButtonTemplate")
    row:SetHeight(PICKER_ROW_H)
    row:RegisterForClicks("AnyUp", "AnyDown")
    local y = -(INSET + POPOUT_HEADER_H + 1 + (index - 1) * PICKER_ROW_H)
    row:SetPoint("TOPLEFT", INSET, y)
    row:SetPoint("TOPRIGHT", -INSET, y)
    row:SetHighlightTexture("Interface\\QuestFrame\\UI-QuestTitleHighlight", "ADD")

    local stripe = row:CreateTexture(nil, "BACKGROUND")
    stripe:SetAllPoints()
    local color = POPOUT_ROW_COLORS[index % 2 == 1 and 1 or 2]
    stripe:SetColorTexture(color[1], color[2], color[3], color[4])

    local selected = row:CreateTexture(nil, "BACKGROUND", nil, 1)
    selected:SetAllPoints()
    selected:SetColorTexture(1, 0.82, 0, 0.18)
    row.selected = selected

    local icon = row:CreateTexture(nil, "ARTWORK")
    icon:SetSize(16, 16)
    icon:SetPoint("LEFT", 2, 0)
    icon:SetTexCoord(0.07, 0.93, 0.07, 0.93)
    row.icon = icon

    local count = row:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    count:SetPoint("RIGHT", -4, 0)
    row.count = count

    local text = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    text:SetPoint("LEFT", icon, "RIGHT", 5, 0)
    text:SetPoint("RIGHT", count, "LEFT", -4, 0)
    text:SetJustifyH("LEFT")
    text:SetWordWrap(false)
    row.text = text

    -- The use is the row's own secure action (a right-click on "No enchant"
    -- strips the weapon, see FillPicker); this remembers the pick.
    row:SetScript("PostClick", function(self, mouseButton, down)
        if down or not self.spec then return end
        Picks()[p.kind] = self.spec.value
        Picks()[p.kind .. ":standIn"] = nil
        -- A pet row summons on either button: there is nothing to stock up on.
        if p.kind == "companion" then WhoDoesWhat:SummonCompanion(self.spec.value) end
        -- Belt and braces on the post body: out of combat, where hiding the
        -- picker is ours to do, it closes whatever the snippet got.
        if not InCombatLockdown() then p:Hide() end
        GameTooltip:Hide()
        WhoDoesWhat:RefreshBuffChecklist()
        if mouseButton == "RightButton" and RequestChecklistRefresh then
            RequestChecklistRefresh(0.3)
        end
    end)
    row:SetScript("OnEnter", function(self)
        local spec = self.spec
        if not spec or not (spec.itemID or spec.spell) then return end
        GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
        if spec.itemID then
            GameTooltip:SetItemByID(spec.itemID)
        elseif GameTooltip.SetSpellByID then
            GameTooltip:SetSpellByID(select(7, GetSpellInfo(spec.spell.name))
                or spec.spell.spellId)
        else
            GameTooltip:SetText(spec.spell.name, 1, 1, 1)
        end
        GameTooltip:Show()
    end)
    row:SetScript("OnLeave", function() GameTooltip:Hide() end)
    -- Only ever there to close the picker mid-fight; the PostClick above does
    -- it out of combat, which is all a client without snippets can offer.
    if WhoDoesWhat:SecureSnippetsWork() then
        SecureHandlerWrapScript(row, "OnClick", p, PICKER_ROW_PRE_SNIPPET,
            PICKER_ROW_POST_SNIPPET)
    end
    p.rows[index] = row
    return row
end

-- Out of combat only. Each picker is registered on the swap menu, which the
-- grid's snippet reaches as `owner`, so that snippet can close them all.
local function EnsurePicker(kind)
    local p = pickers[kind]
    if p then return p end
    local header = EnsureSwapMenu()
    p = CreateFrame("Frame", "WhoDoesWhatBuffChecklistPicker_" .. kind, frame,
        "SecureHandlerShowHideTemplate, BackdropTemplate")
    StylePopout(p)
    p:SetWidth(PICKER_W)
    p.title:SetText(PICKER_TITLES[kind] and L[PICKER_TITLES[kind]] or kind)
    p.hint:SetText(L.CHECKLIST_RIGHT_CLICK_TO_USE)
    p.kind = kind
    p.rows = {}
    p:Hide()
    pickerCount = pickerCount + 1
    SecureHandlerSetFrameRef(header, "picker" .. pickerCount, p)
    header:SetAttribute("pickerCount", pickerCount)
    pickers[kind] = p
    return p
end

-- What a slot's picker lists: for a weapon, "No enchant" and (for a shaman)
-- the imbues first; then whatever of that kind is in your bags, and the pick
-- itself if you have run out of it, so it can still be seen and changed.
local function PickerSpecs(entry)
    local kind = entry.pick
    local current = SavedPick(kind)
    if kind == "companion" then
        local pets = WhoDoesWhat:CompanionChoices()
        return pets, #pets == 0
    end
    local specs = {}
    if entry.slot and not entry.poison then
        specs[#specs + 1] = { value = "none", text = L.CHECKLIST_NO_ENCHANT_WINDFURY,
            icon = WINDFURY_ICON }
    end
    for _, imbue in ipairs(KnownImbues(entry)) do
        specs[#specs + 1] = { value = "imbue:" .. imbue.key, spell = imbue,
            text = imbue.name, icon = imbue.icon }
    end
    if entry.pickNoun == "imbue" then return specs, false end
    local listed = {}
    local choices = BagChoices(kind)
    for _, id in ipairs(choices) do
        listed[id] = true
        specs[#specs + 1] = { value = id, itemID = id }
    end
    if type(current) == "number" and not listed[current]
        and not WhoDoesWhat:IsElixirUselessToYou(current) then
        specs[#specs + 1] = { value = current, itemID = current }
    end
    return specs, #choices == 0
end

-- The part of a picker that can change any time, combat included: bag counts
-- and which row is the pick.
local function PaintPicker(p)
    local current = SavedPick(p.kind)
    for _, row in ipairs(p.rows) do
        local spec = row:IsShown() and row.spec
        if spec then
            if spec.itemID then
                local count = GetItemCount(spec.itemID)
                row.count:SetText(count)
                if count > 0 then
                    row.count:SetTextColor(1, 0.82, 0)
                else
                    row.count:SetTextColor(1, 0.3, 0.3)
                end
                row.icon:SetDesaturated(count == 0)
            end
            row.selected:SetShown(current == spec.value)
        end
    end
end

-- Lay a slot's picker out and bake each row's right-click. Out of combat
-- only, and a no-op unless what it lists has changed.
local function FillPicker(entry)
    local p = EnsurePicker(entry.pick)
    p.entry = entry
    -- Named by role: Attack Power, or Ranged AP for a hunter who shoots.
    if entry.pick == "attackPowerElixir" then p.title:SetText(entry.name) end
    local specs, empty = PickerSpecs(entry)
    -- A right-click on "No enchant" strips the weapon, when there is something
    -- other than Windfury on it to strip (the secure "cancelaura" action).
    local stripSlot = entry.hand and entry.enchanted and not entry.windfury
        and tostring(entry.slot) or nil
    local parts = { tostring(entry.useUnit), tostring(empty), tostring(stripSlot) }
    for _, spec in ipairs(specs) do
        spec.usable = spec.spell ~= nil
            or (spec.itemID ~= nil and GetItemCount(spec.itemID) > 0)
        -- "?" while the item's name is still loading, so the rows are
        -- relaid once it arrives.
        parts[#parts + 1] = tostring(spec.value) .. (spec.usable and "+" or "-")
            .. ((spec.itemID and not KnownItemName(spec.itemID)) and "?" or "")
    end
    local stamp = table.concat(parts, ",")
    if p.stamp ~= stamp then
        p.stamp = stamp
        for i, spec in ipairs(specs) do
            local row = PickerRow(p, i)
            row.spec = spec
            row:SetAttribute("choosable", true)
            local kind, value
            if spec.spell then
                kind, value = "spell", spec.spell.name
            elseif spec.itemID and spec.usable then
                kind, value = ItemUseAction(entry, spec.itemID)
            elseif spec.value == "none" and stripSlot then
                kind, value = "cancelaura", stripSlot
            end
            row:SetAttribute("type2", kind)
            row:SetAttribute("target-slot2", kind == "cancelaura" and value or nil)
            row:SetAttribute("macrotext2", kind == "macro" and value or nil)
            row:SetAttribute("item2", kind == "item" and value or nil)
            row:SetAttribute("spell2", kind == "spell" and value or nil)
            row:SetAttribute("unit2", kind == "item" and entry.useUnit or nil)
            if spec.itemID then
                row.icon:SetTexture(GetItemIcon(spec.itemID))
                row.text:SetText(ItemName(spec.itemID))
            else
                row.icon:SetTexture(spec.icon)
                row.icon:SetDesaturated(false)
                row.text:SetText(spec.text)
                row.count:SetText("")
            end
            row:Show()
        end
        local shown = #specs
        if empty then
            shown = shown + 1
            local row = PickerRow(p, shown)
            row.spec = nil
            row:SetAttribute("choosable", nil)
            row:SetAttribute("type2", nil)
            row.icon:SetTexture(nil)
            row.text:SetText("|cff999999" .. L[PICKER_EMPTY[entry.pickNoun]] .. "|r")
            row.count:SetText("")
            row.selected:Hide()
            row:Show()
        end
        for i = shown + 1, #p.rows do
            p.rows[i].spec = nil
            p.rows[i]:Hide()
        end
        p:SetHeight(INSET * 2 + POPOUT_HEADER_H + 1 + shown * PICKER_ROW_H + 2)
    end
    PaintPicker(p)
end

-- Every slot on the grid gets its picker brought up to date. Out of combat;
-- in a fight the refresh only repaints them. A picker whose slot has gone, or
-- whose icon now shows a different slot, is closed.
local function FillPickers(lists)
    local present = {}
    for _, list in ipairs(lists) do
        for _, entry in ipairs(list) do
            if entry.pick then
                present[entry.pick] = true
                FillPicker(entry)
            end
        end
    end
    for kind, p in pairs(pickers) do
        if p:IsShown() then
            local _, anchor = p:GetPoint(1)
            if not present[kind] or not (anchor and anchor.entry
                and anchor.entry.pick == kind) then
                p:Hide()
            end
        end
    end
end

-- ---------------------------------------------------------------------------
-- Buttons
-- ---------------------------------------------------------------------------

local function IsExpiring(entry)
    return entry.has == true and entry.remaining ~= nil
        and entry.remaining < WarnSeconds(entry)
end

-- While the client hides auras every icon shows the last state it could read
-- (or a cast taken at its word), so none of it is known. A conjured stone or
-- gem, or a Raid Prep item, is counted in your bags instead, and stays known.
local function IsHeld(entry)
    return WhoDoesWhat:AurasSecret() and not entry.prep
        and not (entry.swap and entry.swap.conjures)
end

local function CanUse(entry)
    return entry.useSpell ~= nil or entry.useSummon ~= nil
        or (entry.useItem ~= nil and (entry.useCount or 0) > 0
            and not entry.wrongEdge)
end

-- Whether a right-click takes the weapon's enchant off rather than using
-- anything: a weapon kept bare for Windfury with something else on it, or a
-- shaman imbue picked where another enchant sits (an imbue can't land over
-- one, so the next right-click casts). Done with the secure "cancelaura"
-- action -- CancelItemTempEnchantment is protected, and from our own click
-- scripts it was silently blocked.
local function StripsEnchant(entry)
    return entry.hand ~= nil and entry.enchanted
        and ((entry.bare and not entry.windfury)
            or (entry.useSpell ~= nil and entry.otherActive))
end

-- Whether right-clicking this now would cost you the food buff you are sitting
-- down for: you are eating, Well Fed hasn't landed, and using the item makes
-- you stand up. The eating aura only breaks on standing, and the client's
-- spell data says what can be used sitting ("allow while sitting"): elixirs,
-- flasks and Zanza can, less Data's StandingElixirs; scrolls, weapon stones,
-- oils and poisons, alcohol, crystals and everything else here can't.
-- ponytail: plain bread wears the same "Food" aura, so it counts as well.
function watch.StopsEating(entry)
    if not watch.eatingUntil or watch.eatingUntil <= GetTime() then return false end
    local item = entry.useItem
    if not item or not CanUse(entry) or StripsEnchant(entry) then return false end
    if entry.key == "food" then return false end -- yours or your pet's
    if WhoDoesWhat.SittingPrepItems[item] then return false end
    local kind = ItemKind(item)
    return WhoDoesWhat.StandingElixirs[item] == true
        or (kind ~= "elixir" and kind ~= "flask")
end

-- Whether a right-click tries to make this poison: the one you use is X'd out,
-- with none left in your bags (PoisonCrafting.lua).
function watch.Crafts(entry)
    return entry.slot ~= nil and not entry.bare and entry.has ~= true
        and (entry.useCount or 0) == 0
        and WhoDoesWhat:PoisonRecipe(entry.useItem) ~= nil
end

local function AddTimeLeftLine(btn, text)
    local remaining = btn.expiresAt and (btn.expiresAt - GetTime())
    if remaining and remaining > 0 then
        GameTooltip:AddLine(Fill(L.CHECKLIST_TIME_LEFT, { state = text,
            time = string.format("%d:%02d", math.floor(remaining / 60),
                math.floor(remaining % 60)) }), 0.3, 1, 0.3)
    else
        GameTooltip:AddLine(L.CHECKLIST_STATE:format(text), 0.3, 1, 0.3)
    end
end

local function ShowTooltip(btn)
    local entry = btn.entry
    if not entry then return end
    -- A pop-out open over the grid wants the space: no tooltip, and not one
    -- left behind from before it opened.
    if AnyPickerShown() then
        if GameTooltip:GetOwner() == btn then GameTooltip:Hide() end
        return
    end
    GameTooltip:SetOwner(btn, "ANCHOR_NONE")
    GameTooltip:SetPoint("TOPLEFT", frame, "BOTTOMLEFT", 0, 0)
    GameTooltip:SetText(entry.forPet and L.CHECKLIST_PET_ENTRY:format(entry.name)
        or entry.name, 1, 1, 1)
    if entry.swap and entry.swap.conjures then
        if entry.running then
            GameTooltip:AddLine(Fill(entry.useCount == 1 and L.CHECKLIST_IN_BAGS_ONE
                or L.CHECKLIST_IN_BAGS_MANY, { item = ItemName(entry.running.itemId),
                count = entry.useCount or 0 }), 0.3, 1, 0.3)
        else
            GameTooltip:AddLine(L.CHECKLIST_NONE_IN_BAGS:format(entry.swap.noun), 1, 0.3, 0.3)
        end
    elseif entry.swap then
        if entry.running then
            GameTooltip:AddLine(L.CHECKLIST_RUNNING:format(entry.running.name), 0.3, 1, 0.3)
        elseif not (entry.sacrificed and entry.has) then
            GameTooltip:AddLine(L.CHECKLIST_NONE_RUNNING:format(entry.swap.noun), 1, 0.3, 0.3)
        end
        if entry.sacrificed then
            AddTimeLeftLine(btn, L.CHECKLIST_SACRIFICED:format(entry.sacrificed.name))
        end
        if entry.usualSacrifice then
            local c = WhoDoesWhat:GetBuffChecklistGlowColor("expiring")
            GameTooltip:AddLine(entry.eitherSacrifice and L.CHECKLIST_SACRIFICE_WRONG_EITHER
                or L.CHECKLIST_SACRIFICE_WRONG:format(entry.usualSacrifice.name),
                c.r, c.g, c.b, true)
        elseif entry.selected and entry.selected ~= entry.running then
            GameTooltip:AddLine(L.CHECKLIST_PICKED:format(entry.selected.name), 1, 0.6, 0.2)
        end
    elseif entry.bare then
        if entry.windfury then
            GameTooltip:AddLine(L.CHECKLIST_WINDFURY_ON, 0.3, 1, 0.3)
        elseif entry.enchanted then
            GameTooltip:AddLine(L.CHECKLIST_WINDFURY_BLOCKED, 1, 0.3, 0.3)
        elseif entry.noShaman then
            GameTooltip:AddLine(L.CHECKLIST_WINDFURY_NO_SHAMAN, 1, 0.3, 0.3)
        else
            GameTooltip:AddLine(L.CHECKLIST_WINDFURY_READY, 0.3, 1, 0.3)
        end
        if entry.noShaman and entry.enchanted then
            GameTooltip:AddLine(L.CHECKLIST_NO_SHAMAN_EITHER, 1, 0.3, 0.3)
        end
    elseif entry.slot then
        if entry.enchanted then
            AddTimeLeftLine(btn, entry.activeName
                and L.CHECKLIST_ON_WEAPON:format(entry.activeName) or L.CHECKLIST_ENCHANTED)
            if entry.otherActive then
                local c = WhoDoesWhat:GetBuffChecklistGlowColor("expiring")
                GameTooltip:AddLine(L.CHECKLIST_NOT_PICKED:format(PickNoun(entry)),
                    c.r, c.g, c.b)
            end
        else
            GameTooltip:AddLine(entry.pickNoun == "stone" and L.CHECKLIST_NO_STONE_ON
                or entry.pickNoun == "imbue" and L.CHECKLIST_NO_IMBUE_ON
                or entry.poison and L.CHECKLIST_NO_POISON_ON
                or L.CHECKLIST_NO_ENCHANT_ON:format(PickNoun(entry)), 1, 0.3, 0.3)
        end
    elseif entry.prep then
        -- What it uses, and how many, is the line below.
        if entry.empty then
            GameTooltip:AddLine(L.CHECKLIST_EMPTY_PREP, 1, 0.3, 0.3)
        elseif not entry.has then
            GameTooltip:AddLine(L.CHECKLIST_EMPTY_PREP, 0.6, 0.6, 0.6)
        end
    elseif entry.has == nil then
        GameTooltip:AddLine(L.CHECKLIST_NOT_SCANNED, 0.6, 0.6, 0.6)
    elseif entry.eatingUntil and entry.eatingUntil > GetTime() then
        local c = WhoDoesWhat:GetBuffChecklistGlowColor("expiring")
        GameTooltip:AddLine(L.CHECKLIST_EATING:format(
            math.ceil(entry.eatingUntil - GetTime())), c.r, c.g, c.b)
    elseif entry.has == false then
        GameTooltip:AddLine(L.CHECKLIST_MISSING, 1, 0.3, 0.3)
    else
        local onWho = entry.forPet and L.CHECKLIST_ON_PET or L.CHECKLIST_ON_YOU
        AddTimeLeftLine(btn, entry.activeName
            and Fill(L.CHECKLIST_ON_WHO, { who = onWho, name = entry.activeName }) or onWho)
        if entry.otherActive then
            local c = WhoDoesWhat:GetBuffChecklistGlowColor("expiring")
            GameTooltip:AddLine(L.CHECKLIST_NOT_PICKED:format(PickNoun(entry)),
                c.r, c.g, c.b)
        end
        if entry.appliedBy then
            GameTooltip:AddLine(L.CHECKLIST_FROM:format(entry.appliedBy), 0.8, 0.8, 0.8)
        end
        local source = not entry.selfSupplied
            and WhoDoesWhat:GetBuffSource(entry.target or WhoDoesWhat:PlayerKey(), entry.key)
        if source then
            GameTooltip:AddLine(L.CHECKLIST_FROM:format(WhoDoesWhat:DisplayName(source)),
                0.8, 0.8, 0.8)
        end
        if entry.note then GameTooltip:AddLine(entry.note, 1, 0.6, 0.2, true) end
    end
    if IsHeld(entry) then
        GameTooltip:AddLine(L.CHECKLIST_NOTE_HELD, 0.6, 0.6, 0.6, true)
    end
    if watch.StopsEating(entry) then
        GameTooltip:AddLine(L.CHECKLIST_STOPS_EATING, 1, 0.3, 0.3, true)
    end

    if entry.pick and not entry.bare and not (entry.prep and not entry.useItem) then
        if entry.useSpell then
            GameTooltip:AddLine(L.CHECKLIST_USING:format(entry.useSpell), 0.8, 0.8, 0.8)
        elseif entry.useName then
            GameTooltip:AddLine(L.CHECKLIST_USING:format(entry.useName), 0.8, 0.8, 0.8)
        elseif entry.useItem then
            local name = ItemName(entry.useItem)
            if CanUse(entry) then
                GameTooltip:AddLine(Fill(L.CHECKLIST_USING_COUNT,
                    { item = name, count = entry.useCount }),
                    0.8, 0.8, 0.8)
            else
                GameTooltip:AddLine(entry.wrongEdge
                    and L.CHECKLIST_WRONG_EDGE:format(name)
                    or L.CHECKLIST_OUT_OF:format(name), 1, 0.3, 0.3)
                local problem = watch.Crafts(entry)
                    and WhoDoesWhat:PoisonCraftProblem(entry.useItem, name)
                if problem then GameTooltip:AddLine(problem, 1, 0.3, 0.3, true) end
            end
        else
            GameTooltip:AddLine(L.CHECKLIST_NONE_PICKED:format(PickNoun(entry)),
                0.6, 0.6, 0.6)
        end
    end

    GameTooltip:AddLine(" ")
    if entry.swap then
        UI.AddTooltipHint(GameTooltip, L.HINT_LEFT_CLICK, entry.swap.conjures
            and L.CHECKLIST_HINT_CONJURE:format(entry.swap.noun)
            or L.CHECKLIST_HINT_PICK_CASTS:format(entry.swap.noun))
        if entry.swap.conjures and entry.running then
            UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK,
                L.CHECKLIST_HINT_USE:format(ItemName(entry.running.itemId)))
        elseif entry.selected then
            UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK,
                L.CHECKLIST_HINT_CAST:format(entry.selected.name))
        end
    elseif entry.castSpell then
        UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK,
            L.CHECKLIST_HINT_CAST:format(entry.castSpell))
    elseif not entry.pick and CanUse(entry) then
        UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK,
            L.CHECKLIST_HINT_USE:format(ItemName(entry.useItem)))
    end
    if entry.pick then
        UI.AddTooltipHint(GameTooltip, L.HINT_LEFT_CLICK,
            L.CHECKLIST_HINT_PICK:format(PickNoun(entry)))
        if StripsEnchant(entry) then
            UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK,
                L.CHECKLIST_HINT_REMOVE:format(entry.activeName or PickNoun(entry)))
        elseif CanUse(entry) and not entry.bare then
            UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK, entry.useSpell
                and L.CHECKLIST_HINT_CAST:format(entry.useSpell)
                or L[USE_VERB_KEYS[entry.useVerb]]:format(entry.useName
                    or ItemName(entry.useItem)))
        elseif watch.Crafts(entry)
            and not WhoDoesWhat:PoisonCraftProblem(entry.useItem, ItemName(entry.useItem)) then
            UI.AddTooltipHint(GameTooltip, L.HINT_RIGHT_CLICK,
                L.CHECKLIST_HINT_CRAFT:format(ItemName(entry.useItem)))
        end
    end
    local ask = not entry.selfSupplied and (entry.isShout and L.CHECKLIST_HINT_ASK_PARTY
        or entry.askName and L.CHECKLIST_HINT_ASK:format(WhoDoesWhat:DisplayName(entry.askName)))
    if ask then UI.AddTooltipHint(GameTooltip, L.HINT_SHIFT_CLICK, ask) end
    UI.AddTooltipHint(GameTooltip, L.HINT_ALT_DRAG, L.HINT_MOVE)
    UI.AddTooltipHint(GameTooltip, L.HINT_SHIFT_RIGHT_CLICK, L.CHECKLIST_SETTINGS)
    GameTooltip:Show()
end

local STOCK_FONT_RATIO = 11 / 28
local HAND_FONT_RATIO = 8 / 28

local function SizeButton(btn, size)
    if btn.sizedAt == size then return end
    btn.sizedAt = size
    btn:SetSize(size, size)
    local face, _, flags = btn.timer:GetFont()
    btn.timer:SetFont(face or FALLBACK_FONT,
        math.max(9, math.floor(size * TIMER_FONT_RATIO + 0.5)), flags)
    local stockFace = btn.stock:GetFont()
    btn.stock:SetFont(stockFace or FALLBACK_FONT,
        math.max(8, math.floor(size * STOCK_FONT_RATIO + 0.5)), "OUTLINE")
    btn.charges:SetFont(stockFace or FALLBACK_FONT,
        math.max(8, math.floor(size * STOCK_FONT_RATIO + 0.5)), "OUTLINE")
    btn.hand:SetFont(stockFace or FALLBACK_FONT,
        math.max(7, math.floor(size * HAND_FONT_RATIO + 0.5)), "OUTLINE")
end

-- ---------------------------------------------------------------------------
-- Swap menus (aura / aspect / armor / demon)
-- ---------------------------------------------------------------------------

-- Unlike the item picker, choosing here CASTS, and a cast is protected -- so
-- each menu is a secure frame of secure buttons, opened by a restricted
-- snippet wrapped round the grid button's OnClick (it has to open mid-fight,
-- which is when aspects get swapped). One menu per swapper, since a warlock
-- carries two (armor and demon). Built like the Paladin Bar's aura picker,
-- whose notes explain the template order and the post body.
local SWAP_OPTION_SIZE = 28
local SWAP_COLUMNS = 7
local SWAP_PAD = 5

-- Pre body on every grid button's OnClick, and the one place any pop-out opens
-- or closes -- here, in the secure snippet, because none of them can be shown
-- or hidden from ordinary code in combat. `owner` is the hub every pop-out is
-- registered on (EnsureSwapMenu).
--
-- The button's attributes (set out of combat, ConfigureUse) say what it opens:
-- a "swapper" opens its swap menu (the "swapMenu" frame ref) on left-click; a
-- "picks" button opens its
-- own picker (the "picker" frame ref) on left-click, and on right-click too
-- while there is nothing to use ("pickOnRight"). Every click closes every
-- pop-out first, so opening one closes the rest, and clicking the same icon
-- again closes its own. A held Shift or Alt means settings or dragging.
local SWAP_TOGGLE_SNIPPET = [==[
    if down or IsShiftKeyDown() or IsAltKeyDown() then return end
    local target
    if self:GetAttribute("swapper") then
        if button == "LeftButton" then target = self:GetFrameRef("swapMenu") end
    elseif self:GetAttribute("picks") then
        if button == "LeftButton"
            or (button == "RightButton" and self:GetAttribute("pickOnRight")) then
            target = self:GetFrameRef("picker")
        end
    end
    local wasShown = target and target:IsShown()
    for i = 1, owner:GetAttribute("pickerCount") or 0 do
        local p = owner:GetFrameRef("picker" .. i)
        if p then p:Hide() end
    end
    if not target or wasShown then return end
    target:ClearAllPoints()
    target:SetPoint(self:GetAttribute("swapPoint"), self,
        self:GetAttribute("swapRelPoint"), self:GetAttribute("swapX"),
        self:GetAttribute("swapY"))
    target:Show()
    target:RegisterAutoHide(1.5)
    target:AddToAutoHide(self)
]==]

-- Post body on each option: close once the cast has gone out.
local SWAP_OPTION_POST_SNIPPET = [==[
    if not down then owner:Hide() end
]==]
-- The pre body only exists to send the message that lets the post body run
-- (see PICKER_ROW_PRE_SNIPPET).
local SWAP_OPTION_PRE_SNIPPET = [==[
    return nil, "close"
]==]

local function CreateSwapOption(menu, index)
    local option = CreateFrame("Button", menu:GetName() .. "Option" .. index,
        menu, "SecureActionButtonTemplate")
    option:SetSize(SWAP_OPTION_SIZE, SWAP_OPTION_SIZE)
    option:RegisterForClicks("AnyUp", "AnyDown")
    option:SetAttribute("type1", "macro")

    local border = option:CreateTexture(nil, "BACKGROUND")
    border:SetPoint("TOPLEFT", -1, 1)
    border:SetPoint("BOTTOMRIGHT", 1, -1)
    border:SetColorTexture(0, 0, 0, 0.9)
    option.border = border

    local icon = option:CreateTexture(nil, "ARTWORK")
    icon:SetAllPoints()
    icon:SetTexCoord(0.07, 0.93, 0.07, 0.93)
    option.icon = icon
    local cooldown = CreateFrame("Cooldown", nil, option, "CooldownFrameTemplate")
    cooldown:SetAllPoints(icon)
    cooldown:SetHideCountdownNumbers(true)
    option.cooldown = cooldown

    local highlight = option:CreateTexture(nil, "OVERLAY")
    highlight:SetAllPoints()
    highlight:SetColorTexture(1, 1, 1, 0.2)
    option:SetHighlightTexture(highlight)

    UI.AddTooltip(option, function(self)
        if not self.spell then return end
        local spellId = select(7, GetSpellInfo(self.spell.name)) or self.spell.spellId
        if GameTooltip.SetSpellByID then
            GameTooltip:SetSpellByID(spellId)
        else
            GameTooltip:SetHyperlink("spell:" .. spellId)
        end
        return true
    end)
    -- The cast is the option's own macro; this only remembers the pick.
    option:SetScript("PostClick", function(self, _, down)
        if down == true or not self.spell then return end
        Picks()[menu.kind] = self.spell.key
        if not InCombatLockdown() then menu:Hide() end
        WhoDoesWhat:RefreshBuffChecklist()
    end)
    if WhoDoesWhat:SecureSnippetsWork() then
        SecureHandlerWrapScript(option, "OnClick", menu,
            SWAP_OPTION_PRE_SNIPPET, SWAP_OPTION_POST_SNIPPET)
    end
    menu.options[index] = option
    return option
end

-- The hub every pop-out hangs its secure refs off: never shown itself, the
-- grid's snippet runs with it as `owner`, and each picker (EnsurePicker) and
-- swap menu (EnsureSwapper) registers here so that snippet can close them all.
function EnsureSwapMenu()
    if swapMenu then return swapMenu end
    swapMenu = CreateFrame("Frame", "WhoDoesWhatBuffChecklistPopouts", frame,
        "SecureHandlerBaseTemplate")
    return swapMenu
end

-- One swapper's menu. Out of combat only.
local function EnsureSwapper(kind)
    local menu = swapMenus[kind]
    if menu then return menu end
    local hub = EnsureSwapMenu()
    menu = CreateFrame("Frame", "WhoDoesWhatBuffChecklistSwap_" .. kind, frame,
        "SecureHandlerShowHideTemplate, BackdropTemplate")
    StylePopout(menu)
    menu.hint:SetText(L.CHECKLIST_CLICK_TO_CAST)
    menu.kind = kind
    menu.options = {}
    menu:Hide()
    pickerCount = pickerCount + 1
    SecureHandlerSetFrameRef(hub, "picker" .. pickerCount, menu)
    hub:SetAttribute("pickerCount", pickerCount)
    swapMenus[kind] = menu
    return menu
end

-- Lay the swapper's spells out and bake each option's cast. Out of combat
-- only; mid-fight the menu keeps what it last had.
local function ConfigureSwapMenu(entry)
    if InCombatLockdown() then return end
    local menu = EnsureSwapper(entry.swap.key)
    local conjures = entry.swap.conjures
    local keys = {}
    for i, spell in ipairs(entry.swapOptions) do
        -- A gem's right-click depends on whether it is held, so that is part
        -- of what the menu was laid out for.
        keys[i] = spell.key
            .. ((conjures and GetItemCount(spell.itemId) > 0) and "+" or "")
    end
    local stamp = table.concat(keys, ",")
    if menu.stamp == stamp then return end
    menu.stamp = stamp
    menu.title:SetText(entry.swap.plural)
    local count = #entry.swapOptions
    for i, spell in ipairs(entry.swapOptions) do
        local option = menu.options[i] or CreateSwapOption(menu, i)
        option.spell = spell
        option.icon:SetTexture(spell.icon)
        option:SetAttribute("macrotext1", "/cast " .. spell.name)
        -- Gems only: right-click uses the gem if held, or conjures it.
        local held = conjures and GetItemCount(spell.itemId) > 0
        option:SetAttribute("type2", conjures and "macro" or nil)
        option:SetAttribute("macrotext2", conjures and (held
            and ("/use item:" .. spell.itemId) or ("/cast " .. spell.name)) or nil)
        local col, row = (i - 1) % SWAP_COLUMNS, math.floor((i - 1) / SWAP_COLUMNS)
        option:ClearAllPoints()
        option:SetPoint("TOPLEFT", INSET + SWAP_PAD + col * (SWAP_OPTION_SIZE + GAP),
            -(INSET + POPOUT_HEADER_H + SWAP_PAD + row * (SWAP_OPTION_SIZE + GAP)))
        option:Show()
    end
    for i = count + 1, #menu.options do
        menu.options[i].spell = nil
        menu.options[i]:Hide()
    end
    local columns = math.min(count, SWAP_COLUMNS)
    local rows = math.ceil(count / SWAP_COLUMNS)
    menu:SetSize(math.max(INSET * 2 + SWAP_PAD * 2 + columns * SWAP_OPTION_SIZE
            + (columns - 1) * GAP, math.ceil(menu.title:GetStringWidth()
            + menu.hint:GetStringWidth()) + INSET * 2 + 24),
        INSET * 2 + POPOUT_HEADER_H + SWAP_PAD * 2 + rows * SWAP_OPTION_SIZE
            + (rows - 1) * GAP)
end

-- Repaint the menu's icons: full colour on what is running, a gold border on
-- the pick. Safe in combat.
local function PaintSwapMenu(entry)
    local menu = swapMenus[entry.swap.key]
    if not menu then return end
    for _, option in ipairs(menu.options) do
        if option.spell and entry.swap.conjures then
            -- Gems: full colour on every gem in the bags, no pick to mark.
            local held = GetItemCount(option.spell.itemId) > 0
            option.icon:SetDesaturated(not held)
            ShowItemCooldown(option.cooldown, held and option.spell.itemId)
            option.border:SetColorTexture(0, 0, 0, 0.9)
        elseif option.spell then
            option.icon:SetDesaturated(option.spell ~= entry.running)
            if option.spell == entry.selected then
                option.border:SetColorTexture(1, 0.82, 0.2, 1)
            else
                option.border:SetColorTexture(0, 0, 0, 0.9)
            end
        end
    end
end

-- Point the button's secure actions at its entry. Right-click: the picked
-- item (a macro for a weapon, since an oil has to be used and then aimed at
-- the slot -- "/use item" + "/use 16"; food, pet food and elixirs are a plain
-- use), the picked aura or aspect, or a self-buff spell. Left-click opens the
-- swap menu when the entry is a swapper. Out of combat only, and only written
-- when it changed -- the same button can be any entry from one repaint to the
-- next.
local function ConfigureUse(btn, entry)
    -- Painted in a fight, so the click may lag the icon: paint.Same lets the
    -- first refresh after it through.
    btn.useStale = InCombatLockdown()
    if btn.useStale then return end
    local kind, value
    if StripsEnchant(entry) then
        kind, value = "cancelaura", tostring(entry.slot)
    elseif entry.castSpell then
        if entry.castToggles then
            kind, value = "macro", "/cast !" .. entry.castSpell
        else
            kind, value = "spell", entry.castSpell
        end
    elseif entry.swap and entry.swap.conjures and entry.running then
        kind, value = "macro", "/use item:" .. entry.running.itemId
    elseif entry.swap then
        if entry.selected then kind, value = "macro", "/cast " .. entry.selected.name end
    elseif entry.useSummon then
        -- No secure action: PostClick summons it.
    elseif entry.useSpell then
        kind, value = "spell", entry.useSpell
    elseif watch.Crafts(entry) then
        -- PreClick drops this while Poisons is open; PostClick crafts.
        kind, value = "macro", WhoDoesWhat:OpenPoisonsMacro()
    elseif CanUse(entry) and consumableCategory[entry.useItem] ~= "flask" then
        -- A flask has no secure action here: PostClick asks first.
        kind, value = ItemUseAction(entry, entry.useItem)
    end
    local direction = WhoDoesWhat:GetBuffChecklistPopoutDirection()
    local stamp = (kind and (kind .. value) or "") .. (entry.swap and ("|swap:" .. entry.swap.key) or "")
        .. (entry.pick and ("|pick:" .. entry.pick) or "")
        .. (entry.useUnit and ("|" .. entry.useUnit) or "")
        .. "|" .. direction.key
    if btn.useStamp == stamp then return end
    btn.useStamp = stamp
    btn:SetAttribute("type2", kind)
    btn:SetAttribute("macrotext2", kind == "macro" and value or nil)
    btn:SetAttribute("item2", kind == "item" and value or nil)
    btn:SetAttribute("spell2", kind == "spell" and value or nil)
    btn:SetAttribute("unit2", kind == "item" and entry.useUnit or nil)
    btn:SetAttribute("target-slot2", kind == "cancelaura" and value or nil)
    btn:SetAttribute("swapper", entry.swap and true or nil)
    -- The plain field beside the frame ref is for the no-snippet fallback
    -- (TogglePopoutPlainly), which cannot reach a restricted-environment ref.
    btn.swapMenuFrame = entry.swap and EnsureSwapper(entry.swap.key) or nil
    if entry.swap then
        SecureHandlerSetFrameRef(btn, "swapMenu", btn.swapMenuFrame)
    end
    -- A slot with a picker: the snippet opens it on left-click, and on
    -- right-click while there is nothing to use (a bare weapon's right-click
    -- strips its enchant instead, and an X'd out poison's crafts one). Its
    -- contents are filled at the end of the same refresh (FillPickers).
    btn:SetAttribute("picks", entry.pick and true or nil)
    btn:SetAttribute("pickOnRight",
        (entry.pick and not entry.bare and not CanUse(entry)
            and not watch.Crafts(entry)) and true or nil)
    btn.pickerFrame = entry.pick and EnsurePicker(entry.pick) or nil
    if entry.pick then
        SecureHandlerSetFrameRef(btn, "picker", btn.pickerFrame)
    end
    -- Where the swap menu opens, read by SWAP_TOGGLE_SNIPPET.
    btn:SetAttribute("swapPoint", direction.point)
    btn:SetAttribute("swapRelPoint", direction.rel)
    btn:SetAttribute("swapX", direction.x * POPOUT_GAP)
    btn:SetAttribute("swapY", direction.y * POPOUT_GAP)
end

-- What SWAP_TOGGLE_SNIPPET does, in plain Lua, for a client that cannot
-- compile it (ClientFeatures' SecureSnippetsWork). Same rules -- Shift and Alt
-- are for settings and dragging, a second click on the same icon closes it --
-- minus the one thing only a snippet can do: these are protected frames, so in
-- combat it leaves them alone rather than showing one.
local function TogglePopoutPlainly(btn, button, down)
    if down or IsShiftKeyDown() or IsAltKeyDown() then return end
    if InCombatLockdown() then return end
    local target
    if btn:GetAttribute("swapper") then
        if button == "LeftButton" then target = btn.swapMenuFrame end
    elseif btn:GetAttribute("picks") then
        if button == "LeftButton"
            or (button == "RightButton" and btn:GetAttribute("pickOnRight")) then
            target = btn.pickerFrame
        end
    end
    local wasShown = target and target:IsShown()
    HidePickers()
    if not target or wasShown then return end
    target:ClearAllPoints()
    target:SetPoint(btn:GetAttribute("swapPoint"), btn,
        btn:GetAttribute("swapRelPoint"), btn:GetAttribute("swapX"),
        btn:GetAttribute("swapY"))
    target:Show()
end

-- Right-click on a flask asks first: two hours of it is too dear for a stray
-- click. Not a StaticPopup, since using an item is protected: Drink is a secure
-- button of our own, aimed at the flask before the box shows. Out of combat
-- only (its attributes can't be set in a fight), and closed when one starts.
function WhoDoesWhat:ConfirmFlask(itemID)
    if InCombatLockdown() then
        UIErrorsFrame:AddMessage(ERR_NOT_IN_COMBAT, 1, 0.1, 0.1)
        return
    end
    local box = self.flaskConfirm
    if not box then
        box = CreateFrame("Frame", "WhoDoesWhatFlaskConfirm", UIParent, "BackdropTemplate")
        box:SetSize(300, 92)
        box:SetPoint("CENTER", 0, 160)
        box:SetFrameStrata("DIALOG")
        box:EnableMouse(true)
        UI.StylePanel(box, "popup")
        box.text = box:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
        box.text:SetPoint("TOPLEFT", 14, -16)
        box.text:SetPoint("TOPRIGHT", -14, -16)
        -- Both edges, as the grid's buttons: a client set to act on key down
        -- never fires an up-only secure button. The close waits for the up.
        box.drink = CreateFrame("Button", nil, box,
            "SecureActionButtonTemplate, UIPanelButtonTemplate")
        box.drink:SetSize(100, 22)
        box.drink:SetPoint("BOTTOMRIGHT", box, "BOTTOM", -4, 14)
        box.drink:RegisterForClicks("LeftButtonUp", "LeftButtonDown")
        box.drink:SetAttribute("type", "item")
        box.drink:SetScript("PostClick", function(_, _, down)
            if down then return end
            if not InCombatLockdown() then box:Hide() end
            RequestChecklistRefresh(0.3)
        end)
        local cancel = CreateFrame("Button", nil, box, "UIPanelButtonTemplate")
        cancel:SetSize(100, 22)
        cancel:SetPoint("BOTTOMLEFT", box, "BOTTOM", 4, 14)
        cancel:SetText(CANCEL)
        cancel:SetScript("OnClick", function() box:Hide() end)
        box:RegisterEvent("PLAYER_REGEN_DISABLED")
        box:SetScript("OnEvent", box.Hide)
        tinsert(UISpecialFrames, box:GetName())
        self.flaskConfirm = box
    end
    box.drink:SetAttribute("item", "item:" .. itemID)
    box.drink:SetText(L.CHECKLIST_FLASK_DRINK)
    box.text:SetText(L.CHECKLIST_FLASK_CONFIRM:format(ItemName(itemID)))
    box:Show()
end

local function CreateButton(index)
    local btn = CreateFrame("Button", nil, frame, "SecureActionButtonTemplate")
    WhoDoesWhat:CreateIconHighlightHost(btn)
    -- Both edges, as the other bars do: a secure button obeys
    -- ActionButtonUseKeyDown, and an up-only registration never fires on a
    -- client set to act on key down. PostClick drops the second pass.
    btn:RegisterForClicks("AnyUp", "AnyDown")
    -- Shift-right-click is the settings shortcut, so it must not also eat the
    -- food: a type with no handler behind it does nothing.
    btn:SetAttribute("shift-type2", "none")
    if WhoDoesWhat:SecureSnippetsWork() then
        SecureHandlerWrapScript(btn, "OnClick", EnsureSwapMenu(),
            SWAP_TOGGLE_SNIPPET)
    else
        btn:HookScript("OnClick", TogglePopoutPlainly)
    end

    -- How many of the picked consumable are left, in the corner.
    local stock = btn:CreateFontString(nil, "OVERLAY", "NumberFontNormalSmall")
    stock:SetPoint("BOTTOMRIGHT", -1, 2)
    stock:SetJustifyH("RIGHT")
    stock:Hide()
    btn.stock = stock

    local border = btn:CreateTexture(nil, "BACKGROUND")
    border:SetAllPoints()
    border:SetColorTexture(0, 0, 0, 0.9)

    local icon = btn:CreateTexture(nil, "ARTWORK")
    icon:SetPoint("TOPLEFT", 1, -1)
    icon:SetPoint("BOTTOMRIGHT", -1, 1)
    icon:SetTexCoord(0.07, 0.93, 0.07, 0.93)
    btn.icon = icon

    -- Nothing picked and nothing in your bags to pick (NothingToPick), a
    -- picked stone that won't take on the weapon in hand (wrongEdge), or an
    -- item that would interrupt your eating (paint.Cross).
    local nothing = btn:CreateTexture(nil, "OVERLAY")
    nothing:SetPoint("TOPLEFT", 3, -3)
    nothing:SetPoint("BOTTOMRIGHT", -3, 3)
    nothing:SetTexture("Interface\\RaidFrame\\ReadyCheck-NotReady")
    nothing:Hide()
    btn.nothing = nothing

    -- The item's cooldown, swiping over the icon (paint.Cooldown). No flash at
    -- the end: one elixir would set it off on every icon at once.
    local cooldown = CreateFrame("Cooldown", nil, btn, "CooldownFrameTemplate")
    cooldown:SetAllPoints(icon)
    cooldown:SetHideCountdownNumbers(true)
    cooldown:SetDrawBling(false)
    btn.cooldown = cooldown

    -- The countdown and the stock count sit on a layer above the swipe, which
    -- as a child frame would otherwise draw over them.
    local textLayer = CreateFrame("Frame", nil, btn)
    textLayer:SetAllPoints()
    textLayer:SetFrameLevel(cooldown:GetFrameLevel() + 1)
    btn.stock:SetParent(textLayer)

    -- Top sublevel: the countdown draws over the stock, charges and hand text.
    local timer = textLayer:CreateFontString(nil, "OVERLAY", "NumberFontNormal", 7)
    timer:SetPoint("CENTER")
    timer:SetFont(GameFontNormal:GetFont() or FALLBACK_FONT, 16, "OUTLINE")
    timer:Hide()
    btn.timer = timer

    -- A poison's charges left, in orange so it doesn't read as the stock count.
    local charges = textLayer:CreateFontString(nil, "OVERLAY", "NumberFontNormalSmall")
    charges:SetPoint("TOPLEFT", 2, -1)
    charges:SetTextColor(1, 0.5, 0)
    charges:Hide()
    btn.charges = charges

    -- Which hand a weapon icon is for ("M" / "O").
    local hand = textLayer:CreateFontString(nil, "OVERLAY", "NumberFontNormalSmall")
    hand:SetPoint("BOTTOMLEFT", 2, 2)
    hand:SetTextColor(0.85, 0.85, 0.85)
    hand:Hide()
    btn.hand = hand

    btn:SetScript("OnEnter", ShowTooltip)
    btn:SetScript("OnLeave", function() GameTooltip:Hide() end)
    UI.AttachDrag(btn, frame)
    btn:SetScript("PreClick", function(self, mouseButton)
        if mouseButton == "RightButton" and self.entry and watch.Crafts(self.entry) then
            WhoDoesWhat:ArmPoisonCraft(self)
        end
    end)
    btn:SetScript("PostClick", function(self, mouseButton, down)
        local entry = self.entry
        if down or not entry or IsAltKeyDown() then return end
        local plainRight = mouseButton == "RightButton" and not IsShiftKeyDown()
        if plainRight and consumableCategory[entry.useItem] == "flask" and CanUse(entry) then
            WhoDoesWhat:ConfirmFlask(entry.useItem)
        elseif plainRight and watch.Crafts(entry) then
            -- The new poison reaches your bags as its own refresh.
            WhoDoesWhat:CraftPoison(entry.useItem, ItemName(entry.useItem))
        elseif plainRight then
            -- Whatever that used lands shortly; follow it, then once more in
            -- case the aura or the bag count took its time.
            RequestChecklistRefresh(0.3)
            C_Timer.After(1.5, function() WhoDoesWhat:RefreshBuffChecklist() end)
            RememberWeaponUse(entry)
            if entry.useSummon then WhoDoesWhat:SummonCompanion(entry.useSummon, true) end
        end
        if mouseButton == "RightButton" then
            if IsShiftKeyDown() then
                WhoDoesWhat:OpenAddonSettingsView("Checklist")
            end
        elseif IsShiftKeyDown() then
            if not entry.selfSupplied and (entry.missing or IsExpiring(entry)) then
                AskFor(entry)
            end
        end
        -- Pickers open and close in the secure snippet (SWAP_TOGGLE_SNIPPET).
        if entry.pick or entry.swap then GameTooltip:Hide() end
    end)
    btn:Hide()
    frame.buttons[index] = btn
    return btn
end

-- The countdown over the icon, off the stored expiry, and the glow that goes
-- with it. Split out so the tick can run it between repaints.
local function UpdateTimerAndGlow(btn)
    local entry = btn.entry
    -- A held icon keeps its countdown but not its glow: a guess shouldn't
    -- call for a recast.
    local held = IsHeld(entry)
    -- Eating: an 11-to-0 countdown in the expiring colour, glowing the same,
    -- until Well Fed lands (the aura change repaints it away).
    local eatLeft = entry.eatingUntil and (entry.eatingUntil - GetTime())
    if eatLeft and eatLeft > 0 then
        local c = WhoDoesWhat:GetBuffChecklistGlowColor("expiring")
        btn.timer:SetFormattedText("%d", math.ceil(eatLeft))
        btn.timer:SetTextColor(c.r, c.g, c.b)
        btn.timer:Show()
        WhoDoesWhat:ApplyStatusBarHighlight(btn.highlightHost, true,
            WhoDoesWhat:GetBuffChecklistGlowStyle(), c)
        return
    end
    -- A white countdown to the sleeping bag's third stack:
    -- "2m", then 60 to 0. Nothing is wrong, so no glow.
    local stackLeft = entry.countdownUntil and (entry.countdownUntil - GetTime())
    if stackLeft and stackLeft > 0 then
        if stackLeft > 60 then
            btn.timer:SetFormattedText("%dm", math.ceil(stackLeft / 60))
        else
            btn.timer:SetFormattedText("%d", math.ceil(stackLeft))
        end
        btn.timer:SetTextColor(1, 1, 1)
        btn.timer:Show()
        WhoDoesWhat:ApplyStatusBarHighlight(btn.highlightHost, false,
            WhoDoesWhat:GetBuffChecklistGlowStyle(), nil)
        return
    end
    local remaining = btn.expiresAt and (btn.expiresAt - GetTime())
    local expiring = entry.has == true and remaining ~= nil and remaining > 0
        and remaining < WarnSeconds(entry)
    -- A mana gem on cooldown counts down in the same text, in white: nothing
    -- is wrong, it just can't be used yet.
    local cooldownLeft = btn.cooldownEnds and (btn.cooldownEnds - GetTime())
    local cooling = cooldownLeft ~= nil and cooldownLeft > 0
    -- A held buff keeps counting off its last read expiry, and shows that
    -- countdown by the usual rule: only inside the warning window.
    local left = expiring and remaining or cooling and cooldownLeft
    -- "?" only once a timed buff's predicted time has run out. Untimed ones
    -- (tracking, aspects, auras) just hold their last state.
    local guess = held and remaining ~= nil and remaining <= 0
    local c = WhoDoesWhat:GetBuffChecklistGlowColor("expiring")
    if left then
        -- Minutes while there are any, so a six-minute warning fits the icon.
        if left >= 60 then
            btn.timer:SetFormattedText("%dm", math.ceil(left / 60))
        else
            btn.timer:SetFormattedText("%d", math.ceil(left))
        end
        if expiring then
            -- The countdown wears the expiring colour, like the Paladin Bar's.
            btn.timer:SetTextColor(c.r, c.g, c.b)
        else
            btn.timer:SetTextColor(1, 1, 1)
        end
    elseif guess then
        -- Its predicted time has run out: a guess.
        btn.timer:SetText("?")
        btn.timer:SetTextColor(c.r, c.g, c.b)
    end
    btn.timer:SetShown((left or guess) and true or false)
    -- The wrong elixir or scroll rank up wears the expiring glow too, without
    -- a countdown: it wants replacing, but nothing is missing.
    local color = not held and not btn.deadEnd and (entry.missing
        and WhoDoesWhat:GetBuffChecklistGlowColor("missing")
        or (expiring or entry.otherActive) and WhoDoesWhat:GetBuffChecklistGlowColor("expiring"))
        or nil
    WhoDoesWhat:ApplyStatusBarHighlight(btn.highlightHost, color ~= nil,
        WhoDoesWhat:GetBuffChecklistGlowStyle(), color)
end

-- A picker slot that is down with nothing picked and nothing in your bags
-- the picker could offer (for a weapon, no oils or stones and no imbue of
-- your own either): there is nothing to do about it from here.
local function NothingToPick(entry)
    if not entry.pick or entry.has == true or Picks()[entry.pick] ~= nil then
        return false
    end
    if #BagChoices(entry.pick) > 0 then return false end
    return #KnownImbues(entry) == 0
end

-- The red X: nothing to do about this one from here -- nothing to pick, a
-- stone that won't take on the weapon, or the pick missing with none left in
-- your bags. It shows no glow and no count, and sorts last.
function DeadEnd(entry)
    -- Raid Prep: any kind with none of it held.
    if entry.prep then return entry.empty end
    return NothingToPick(entry) or entry.wrongEdge == true
        or (entry.useItem ~= nil and (entry.useCount or 0) == 0 and entry.has ~= true
            -- Eating the last one is not a dead end: Well Fed is on its way.
            and not (entry.eatingUntil and entry.eatingUntil > GetTime()))
end

-- A refresh mostly rebuilds the same list -- countdowns run on the frame's
-- own tick, not here -- so a button whose fresh entry matches the one it is
-- showing is left as it is. Matched field by field, all but `remaining`,
-- which counts down between reads and is compared as the expiry it gives
-- (a buff re-applied moves that). A table field rebuilt on every collect never
-- matches, which only costs the repaint. Settings live outside the entry, so
-- a settings change bumps paint.epoch (RepaintBuffChecklist) and repaints all.
local paint = { epoch = 0 }
function paint.Same(btn, entry)
    local old = btn.entry
    if not old or btn.paintEpoch ~= paint.epoch then return false end
    if btn.useStale and not InCombatLockdown() then return false end
    for k, v in pairs(entry) do
        if k ~= "remaining" and old[k] ~= v then return false end
    end
    for k in pairs(old) do
        if entry[k] == nil and k ~= "remaining" then return false end
    end
    local expiresAt = entry.remaining and (GetTime() + entry.remaining) or nil
    if (expiresAt == nil) ~= (btn.expiresAt == nil)
        or (expiresAt and math.abs(expiresAt - btn.expiresAt) > 1) then
        return false
    end
    return DeadEnd(entry) == btn.deadEnd
end

-- The cooldown swipe of what right-click would use, the one thing
-- BAG_UPDATE_COOLDOWN changes. A slot already filled has nothing to wait for:
-- it shows only the short delay between consumables, and in a fight, where
-- every spell cast sets the scrolls' global cooldown off, nothing.
function paint.Cooldown(btn, entry)
    local item = CanUse(entry) and entry.useItem or nil
    local filled = entry.has == true and not entry.otherActive
        and not IsExpiring(entry) and not (entry.swap and entry.swap.conjures)
        and not entry.prep
    if filled and InCombatLockdown() then item = nil end
    btn.cooldownEnds = ShowItemCooldown(btn.cooldown, item, filled)
end

-- The red X, for a dead end or for what would interrupt your eating. The
-- second is only a warning, so the icon keeps its colour and its click. On the
-- tick too: eating starts and ends without the entry itself changing.
function paint.Cross(btn, entry)
    btn.nothing:SetShown(btn.deadEnd or watch.StopsEating(entry))
end

local function PaintButton(btn, entry)
    if paint.Same(btn, entry) then
        btn.entry = entry
        return
    end
    -- Timed under /wdw perf: its count against view.checklist's shows how
    -- often the cache above saves the repaint.
    Prof.Begin("checklist.paint")
    btn.entry = entry
    btn.paintEpoch = paint.epoch
    btn.deadEnd = DeadEnd(entry)
    paint.Cross(btn, entry)
    paint.Cooldown(btn, entry)
    btn.expiresAt = entry.remaining and (GetTime() + entry.remaining) or nil
    btn.icon:SetTexture(entry.icon)
    -- Grey unless it is actually on you; unknown reads as not-yet rather than
    -- as missing, so it greys without glowing.
    -- Under the red X the grey goes red-scale, but for an icon too dark to
    -- read that way (keepColor), which has only the X.
    local keepColor = btn.deadEnd and entry.keepColor
    btn.icon:SetDesaturated((entry.has ~= true or entry.missing) and not keepColor)
    local shade = btn.deadEnd and not keepColor and 0.35 or 1
    btn.icon:SetVertexColor(1, shade, shade)
    if entry.useItem and not btn.deadEnd then
        btn.stock:SetText(entry.useCount or 0)
        if (entry.useCount or 0) > 0 then
            btn.stock:SetTextColor(1, 1, 1)
        else
            btn.stock:SetTextColor(1, 0.3, 0.3)
        end
        btn.stock:Show()
    else
        btn.stock:Hide()
    end
    btn.charges:SetText(entry.charges or "")
    btn.charges:SetShown(entry.charges ~= nil)
    btn.hand:SetText(entry.handLabel or "")
    btn.hand:SetShown(entry.handLabel ~= nil)
    ConfigureUse(btn, entry)
    if entry.swap then
        ConfigureSwapMenu(entry)
        PaintSwapMenu(entry)
    end
    UpdateTimerAndGlow(btn)
    if GameTooltip:IsShown() and GameTooltip:GetOwner() == btn then
        ShowTooltip(btn)
    end
    Prof.End("checklist.paint")
end

-- ---------------------------------------------------------------------------
-- Frame
-- ---------------------------------------------------------------------------

-- While the client hides auras the window turns red and adds "(Restricted)":
-- what it shows then is held and predicted, not read.
local RESTRICTED_FILL = { 0.22, 0.03, 0.03 }
local RESTRICTED_TITLE = { 0.5, 0.08, 0.08, 1 }

local function TitleTag()
    if WhoDoesWhat:AurasSecret() then
        return " |cffff7070" .. L.CHECKLIST_RESTRICTED .. "|r"
    end
    return ""
end

local function PaintRestricted(restricted)
    local fill = WhoDoesWhat.Theme.paladinBarFill
    local tint = restricted and RESTRICTED_FILL or fill
    -- "Show background" off: no fill and no edge, just the icons (and the
    -- header strip, which has its own).
    local bg = WhoDoesWhat.db.profile.settings.buffChecklistShowBackground ~= false
    local edge = WhoDoesWhat.Theme.mainBorder
    frame:SetBackdropColor(tint[1], tint[2], tint[3], bg and fill[4] or 0)
    frame:SetBackdropBorderColor(edge[1], edge[2], edge[3], bg and 1 or 0)
    frame.titleBg:SetColorTexture(unpack(restricted and RESTRICTED_TITLE
        or WhoDoesWhat.Theme.window.titleBarColor))
    frame.title.text:SetText(L.CHECKLIST_TITLE .. TitleTag())
end

local function EnsureFrame()
    if frame then return frame end
    frame = CreateFrame("Frame", "WhoDoesWhatBuffChecklist", UIParent, "BackdropTemplate")
    frame:SetFrameStrata("MEDIUM")
    frame:SetFrameLevel(20)
    frame:SetBackdrop({
        bgFile = "Interface\\Buttons\\WHITE8x8",
        edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
        tile = false, edgeSize = 16,
        insets = { left = INSET, right = INSET, top = INSET, bottom = INSET },
    })
    local fill, edge = WhoDoesWhat.Theme.paladinBarFill, WhoDoesWhat.Theme.mainBorder
    frame:SetBackdropColor(fill[1], fill[2], fill[3], fill[4])
    frame:SetBackdropBorderColor(edge[1], edge[2], edge[3])
    frame.buttons = {}
    -- The gaps between icons are the window too: Shift-Right-Click opens its
    -- settings and Alt-drag moves it, as on the icons and the header.
    UI.AttachDrag(frame, frame)
    frame:SetScript("OnMouseUp", function(_, button)
        if button == "RightButton" and IsShiftKeyDown() then
            WhoDoesWhat:OpenAddonSettingsView("Checklist")
        end
    end)

    -- Header strip (a setting): the window's name, a drag handle, and the
    -- one spot on it that isn't a buff, so its tooltip is about the window.
    local title = CreateFrame("Frame", nil, frame)
    title:SetHeight(TITLE_H)
    title:SetPoint("TOPLEFT", INSET, -INSET)
    title:SetPoint("TOPRIGHT", -INSET, -INSET)
    -- The fill is the window's, not the strip's: a child frame draws above
    -- its parent's backdrop, which laid the header over the gold edge. On
    -- the window's BACKGROUND it sits over the fill and under the edge
    -- (BORDER). Being off the strip, it's shown and hidden alongside it.
    local titleBg = frame:CreateTexture(nil, "BACKGROUND", nil, 1)
    titleBg:SetAllPoints(title)
    titleBg:Hide()
    frame.titleBg = titleBg
    titleBg:SetColorTexture(unpack(WhoDoesWhat.Theme.window.titleBarColor))
    local titleText = title:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    titleText:SetPoint("CENTER")
    titleText:SetText(L.CHECKLIST_TITLE)
    title.text = titleText
    UI.AttachDrag(title, frame)
    title:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_NONE")
        GameTooltip:SetPoint("TOPLEFT", frame, "BOTTOMLEFT", 0, 0)
        GameTooltip:SetText("|T" .. WhoDoesWhat.ADDON_ICON .. ":16:16:0:0|t "
            .. L.CHECKLIST_TOOLTIP_TITLE .. TitleTag(), 1, 1, 1)
        GameTooltip:AddLine(L.CHECKLIST_TOOLTIP_TIP, 0.6, 0.6, 0.6)
        GameTooltip:AddLine(" ")
        UI.AddTooltipHint(GameTooltip, L.HINT_ALT_DRAG, L.HINT_MOVE)
        UI.AddTooltipHint(GameTooltip, L.HINT_SHIFT_RIGHT_CLICK, L.CHECKLIST_SETTINGS)
        GameTooltip:Show()
    end)
    title:SetScript("OnLeave", function() GameTooltip:Hide() end)
    title:SetScript("OnMouseUp", function(_, button)
        if button == "RightButton" and IsShiftKeyDown() then
            WhoDoesWhat:OpenAddonSettingsView("Checklist")
        end
    end)
    title:Hide()
    frame.title = title
    UI.MakeMovable(frame, {
        noCombat = true,
        OnStart = HidePickers,
        OnStop = function()
            SavePosition()
            LoadPosition()
        end,
    })

    -- Countdowns tick without an event to hang off. With "Hide buffs I have"
    -- on, a hidden buff entering its warning window has to come back, which is
    -- a re-layout, so the tick asks for one at the moment the first does.
    frame.tick = 0
    frame:SetScript("OnUpdate", function(self, elapsed)
        self.tick = self.tick + elapsed
        if self.tick < 0.25 then return end
        self.tick = 0
        paint.PrepAutoClose()
        if self.revealAt and GetTime() >= self.revealAt and not InCombatLockdown() then
            WhoDoesWhat:RefreshBuffChecklist()
            return
        end
        -- Auras readable again: rebuild off a real read, not the held one,
        -- whether or not the end of combat already came by.
        local secret = WhoDoesWhat:AurasSecret()
        if self.wasSecret and not secret then RequestChecklistRefresh() end
        if secret ~= self.wasSecret then PaintRestricted(secret) end
        self.wasSecret = secret
        Prof.Begin("checklist.tick")
        for _, btn in ipairs(self.buttons) do
            if btn:IsShown() then
                UpdateTimerAndGlow(btn)
                paint.Cross(btn, btn.entry)
                -- A held buff ran out: no aura event will say so while auras
                -- are hidden, so ask once per expiry for the rebuild that
                -- drops it (OwnBuffs).
                if secret and btn.expiresAt and btn.expiresAt <= GetTime()
                    and btn.expiryAsked ~= btn.expiresAt then
                    btn.expiryAsked = btn.expiresAt
                    RequestChecklistRefresh()
                end
            end
        end
        Prof.End("checklist.tick")
    end)
    LoadPosition()
    return frame
end

-- ---------------------------------------------------------------------------
-- Pet divider (hunters)
-- ---------------------------------------------------------------------------

-- A rule across the grid between your buffs and your pet's, carrying the
-- pet's coverage -- "Pet (2/4)" -- or a red "Pet Not Summoned". Clicking it
-- collapses the pet's icons away (per character), leaving the count. An
-- ordinary frame, so it repaints in combat; the collapse itself moves secure
-- buttons, so it lands when the fight ends.
-- Its height, label size and arrow come from the spacing preset
-- (SizeDivider).
local DIVIDER_LINE_MIN = 10

-- A rule with a label on it, and a +/- arrow before the label: the pet
-- divider and the split divider below are both one of these.
local function CreateDividerFrame()
    local d = CreateFrame("Button", nil, frame)
    d:RegisterForClicks("LeftButtonUp", "RightButtonUp")

    local label = d:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    d.label = label
    local arrow = d:CreateTexture(nil, "ARTWORK")
    arrow:SetPoint("RIGHT", label, "LEFT", -3, 0)
    d.arrow = arrow

    local edge = WhoDoesWhat.Theme.mainBorder
    local leftLine = d:CreateTexture(nil, "ARTWORK")
    leftLine:SetHeight(1)
    leftLine:SetColorTexture(edge[1], edge[2], edge[3], 0.6)
    leftLine:SetPoint("LEFT", 0, 0)
    leftLine:SetPoint("RIGHT", arrow, "LEFT", -4, 0)
    local rightLine = d:CreateTexture(nil, "ARTWORK")
    rightLine:SetHeight(1)
    rightLine:SetColorTexture(edge[1], edge[2], edge[3], 0.6)
    rightLine:SetPoint("LEFT", label, "RIGHT", 4, 0)
    rightLine:SetPoint("RIGHT", 0, 0)
    UI.AttachDrag(d, frame)
    d:Hide()
    return d
end

local function EnsureDivider()
    if divider then return divider end
    divider = CreateDividerFrame()

    divider:SetScript("OnClick", function(_, button)
        if button == "RightButton" then
            if IsShiftKeyDown() then
                GameTooltip:Hide()
                WhoDoesWhat:OpenAddonSettingsView("Checklist")
            end
            return
        end
        local char = WhoDoesWhat.db.char
        char.buffChecklistPetCollapsed = not char.buffChecklistPetCollapsed
        GameTooltip:Hide()
        WhoDoesWhat:RefreshBuffChecklist()
    end)
    divider:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_NONE")
        GameTooltip:SetPoint("TOPLEFT", frame, "BOTTOMLEFT", 0, 0)
        GameTooltip:SetText(L.CHECKLIST_PET_BUFFS, 1, 1, 1)
        GameTooltip:AddLine(L.CHECKLIST_PET_BUFFS_TIP, 0.6, 0.6, 0.6)
        GameTooltip:AddLine(" ")
        UI.AddTooltipHint(GameTooltip, L.HINT_LEFT_CLICK,
            WhoDoesWhat.db.char.buffChecklistPetCollapsed and L.CHECKLIST_EXPAND or L.CHECKLIST_COLLAPSE)
        UI.AddTooltipHint(GameTooltip, L.HINT_ALT_DRAG, L.HINT_MOVE)
        UI.AddTooltipHint(GameTooltip, L.HINT_SHIFT_RIGHT_CLICK, L.CHECKLIST_SETTINGS)
        GameTooltip:Show()
    end)
    divider:SetScript("OnLeave", function() GameTooltip:Hide() end)
    return divider
end

-- The optional line between the buffs you see to yourself (listed first) and
-- the ones raiders cast on you. Nothing to click but the settings shortcut.
local splitDivider = nil
local function EnsureSplitDivider()
    if splitDivider then return splitDivider end
    splitDivider = CreateDividerFrame()
    splitDivider.label:SetText(L.CHECKLIST_FROM_OTHERS)
    splitDivider.label:SetTextColor(0.62, 0.66, 0.75)
    splitDivider.arrow:Hide()
    splitDivider:SetScript("OnClick", function(_, button)
        if button == "RightButton" and IsShiftKeyDown() then
            GameTooltip:Hide()
            WhoDoesWhat:OpenAddonSettingsView("Checklist")
        end
    end)
    splitDivider:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_NONE")
        GameTooltip:SetPoint("TOPLEFT", frame, "BOTTOMLEFT", 0, 0)
        GameTooltip:SetText(L.CHECKLIST_FROM_OTHERS, 1, 1, 1)
        GameTooltip:AddLine(L.CHECKLIST_FROM_OTHERS_TIP, 0.6, 0.6, 0.6, true)
        GameTooltip:AddLine(" ")
        UI.AddTooltipHint(GameTooltip, L.HINT_ALT_DRAG, L.HINT_MOVE)
        UI.AddTooltipHint(GameTooltip, L.HINT_SHIFT_RIGHT_CLICK, L.CHECKLIST_SETTINGS)
        GameTooltip:Show()
    end)
    splitDivider:SetScript("OnLeave", function() GameTooltip:Hide() end)
    return splitDivider
end

-- Fit a divider to a spacing preset: its height, the label's font size, and
-- the arrow, which the label is offset by so the pair stays centred (a divider
-- without one centres its label outright).
local function SizeDivider(d, spacing)
    d:SetHeight(spacing.dividerH)
    if spacing.dividerFont then
        local font, _, flags = GameFontNormalSmall:GetFont()
        d.label:SetFont(font or FALLBACK_FONT, spacing.dividerFont, flags)
    else
        d.label:SetFontObject(GameFontNormalSmall)
    end
    local arrowShown = d ~= splitDivider
    d.label:ClearAllPoints()
    d.label:SetPoint("CENTER", arrowShown and spacing.arrow / 2 or 0, 0)
    d.arrow:SetSize(arrowShown and spacing.arrow or 1, arrowShown and spacing.arrow or 1)
end

-- `pet` is CollectEntries' second return: false for no pet out.
local function PaintDivider(pet, collapsed)
    if pet == false then
        divider.label:SetText(L.CHECKLIST_PET_NOT_SUMMONED)
        divider.label:SetTextColor(1, 0.25, 0.25)
        divider.arrow:Hide()
        return
    end
    local covered = 0
    for _, entry in ipairs(pet) do
        if entry.has == true and not entry.missing then covered = covered + 1 end
    end
    divider.label:SetText(Fill(L.CHECKLIST_PET_COUNT, { have = covered, total = #pet }))
    if covered >= #pet then
        divider.label:SetTextColor(0.3, 1, 0.3)
    else
        local c = WhoDoesWhat:GetBuffChecklistGlowColor("missing")
        divider.label:SetTextColor(c.r, c.g, c.b)
    end
    divider.arrow:SetTexture(collapsed and "Interface\\Buttons\\UI-PlusButton-Up"
        or "Interface\\Buttons\\UI-MinusButton-Up")
    divider.arrow:Show()
end

-- The Raid Prep bar: a thin button the width of the window, with an arrow,
-- opening and closing the on-use consumables. It is always the last row: they
-- open above it, under a plain line (paint.prepRule). An ordinary frame, but
-- what it opens is secure buttons, so a click in a fight is remembered and
-- lands when the fight ends (paint.prepLaid is what is laid out now).
function paint.EnsurePrepBar()
    if paint.prepBar then return paint.prepBar end
    local bar = CreateFrame("Button", nil, frame)
    bar:RegisterForClicks("LeftButtonUp", "RightButtonUp")
    local edge = WhoDoesWhat.Theme.mainBorder
    paint.prepRule = frame:CreateTexture(nil, "ARTWORK")
    paint.prepRule:SetHeight(1)
    paint.prepRule:SetColorTexture(edge[1], edge[2], edge[3], 0.6)
    local fill = bar:CreateTexture(nil, "BACKGROUND")
    fill:SetAllPoints()
    fill:SetColorTexture(unpack(WhoDoesWhat.Theme.window.titleBarColor))
    local highlight = bar:CreateTexture(nil, "HIGHLIGHT")
    highlight:SetAllPoints()
    highlight:SetColorTexture(1, 1, 1, 0.12)
    bar.label = bar:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
    bar.arrow = bar:CreateTexture(nil, "ARTWORK")
    UI.AttachDrag(bar, frame)
    bar:SetScript("OnClick", function(self, button)
        if button == "RightButton" then
            if IsShiftKeyDown() then
                GameTooltip:Hide()
                WhoDoesWhat:OpenAddonSettingsView("Checklist")
            end
            return
        end
        local char = WhoDoesWhat.db.char
        char.buffChecklistPrepOpen = not char.buffChecklistPrepOpen
        paint.prepTouched = GetTime()
        -- The bar moves with the list, so its tooltip may no longer be under
        -- the mouse.
        GameTooltip:Hide()
        WhoDoesWhat:RefreshBuffChecklist()
        if self:IsVisible() and self:IsMouseOver() then self:GetScript("OnEnter")(self) end
    end)
    bar:SetScript("OnEnter", function(self)
        GameTooltip:SetOwner(self, "ANCHOR_NONE")
        GameTooltip:SetPoint("TOPLEFT", frame, "BOTTOMLEFT", 0, 0)
        GameTooltip:SetText(L.PREP_TITLE, 1, 1, 1)
        GameTooltip:AddLine(L.PREP_TIP, 0.6, 0.6, 0.6, true)
        if #self.missing > 0 then
            GameTooltip:AddLine(" ")
            GameTooltip:AddLine(L.PREP_NONE_LEFT, 1, 0.3, 0.3)
            for _, name in ipairs(self.missing) do GameTooltip:AddLine(name, 1, 1, 1) end
        end
        if InCombatLockdown() then
            GameTooltip:AddLine(" ")
            GameTooltip:AddLine(L.PREP_AFTER_COMBAT_TIP, 0.6, 0.6, 0.6, true)
        end
        GameTooltip:AddLine(" ")
        UI.AddTooltipHint(GameTooltip, L.HINT_LEFT_CLICK,
            WhoDoesWhat.db.char.buffChecklistPrepOpen and L.CHECKLIST_COLLAPSE or L.CHECKLIST_EXPAND)
        UI.AddTooltipHint(GameTooltip, L.HINT_ALT_DRAG, L.HINT_MOVE)
        UI.AddTooltipHint(GameTooltip, L.HINT_SHIFT_RIGHT_CLICK, L.CHECKLIST_SETTINGS)
        GameTooltip:Show()
    end)
    bar:SetScript("OnLeave", function() GameTooltip:Hide() end)
    paint.prepBar = bar
    return bar
end

-- Closes the open section once it has been left alone for 30 seconds: no mouse
-- on the checklist and no pop-out open. Off the frame's tick. Nothing secure
-- can move in a fight, so time that runs out in one closes it at the end.
function paint.PrepAutoClose()
    if not paint.prepLaid then
        paint.prepTouched = nil
        return
    end
    local now = GetTime()
    if not paint.prepTouched or frame:IsMouseOver() or AnyPickerShown() then
        paint.prepTouched = now
    elseif now - paint.prepTouched >= 30 and not InCombatLockdown() then
        paint.prepTouched = nil
        WhoDoesWhat.db.char.buffChecklistPrepOpen = false
        WhoDoesWhat:RefreshBuffChecklist()
    end
end

-- Its arrow and label, red while a kind your spec needs is out. Safe in combat.
function paint.PrepBar(entries)
    local bar = paint.prepBar
    bar.missing = {}
    for _, entry in ipairs(entries) do
        if entry.missing then bar.missing[#bar.missing + 1] = entry.name end
    end
    local waiting = paint.prepLaid ~= (WhoDoesWhat.db.char.buffChecklistPrepOpen and true or false)
    bar.label:SetText(waiting and L.PREP_AFTER_COMBAT or L.PREP_TITLE)
    if #bar.missing > 0 then
        bar.label:SetTextColor(1, 0.25, 0.25)
    else
        local gold = WhoDoesWhat.Theme.gold
        bar.label:SetTextColor(gold[1], gold[2], gold[3])
    end
    bar.arrow:SetTexture(paint.prepLaid and "Interface\\Buttons\\Arrow-Up-Up"
        or "Interface\\Buttons\\Arrow-Down-Up")
    -- The art sits off-centre in its texture (UI.CreateArrowButton's nudge).
    bar.arrow:ClearAllPoints()
    bar.arrow:SetPoint("RIGHT", bar.label, "LEFT", -3,
        bar.arrow:GetHeight() * (paint.prepLaid and 2 or -4) / 12)
end

-- When the hidden-frame reveal timer below is due, or nil with none waiting.
local pendingReveal = nil

-- Out of combat only: it hides secure buttons and the frame parenting them.
local function HideFrame()
    HidePickers()
    if not frame then return end
    for _, btn in ipairs(frame.buttons) do
        WhoDoesWhat:ApplyStatusBarHighlight(btn.highlightHost, false,
            WhoDoesWhat:GetBuffChecklistGlowStyle())
        btn:Hide()
    end
    frame:Hide()
end

-- A setting changed: repaint every icon, matching entries included
-- (paint.Same can't see settings).
function WhoDoesWhat:RepaintBuffChecklist()
    paint.epoch = paint.epoch + 1
    self:RefreshBuffChecklist()
end

-- Recompute the list and lay the grid out. Rides RefreshBoardViews (buff
-- tracking, roster, plan changes), so it bails first thing while switched off.
function WhoDoesWhat:RefreshBuffChecklist()
    if not self.db then return end
    local settings = self.db.profile.settings
    local combat = InCombatLockdown()
    if not settings.buffChecklistEnabled then
        if not combat then HideFrame() end
        return
    end

    Prof.Begin("checklist.collect")
    local prep = watch.PrepEntries()
    -- In a fight the layout stands, whatever the bar was clicked to since.
    local prepOpen = self.db.char.buffChecklistPrepOpen
    if combat then prepOpen = paint.prepLaid end
    watch.asInRaid = #prep > 0 and prepOpen or false
    local entries, pet = CollectEntries()
    Prof.End("checklist.collect")
    AnnounceLost(entries)
    local collapsed = self.db.char.buffChecklistPetCollapsed and true or false

    -- Mid-fight nothing secure can be shown, hidden or moved, so whatever is
    -- on screen stays where it is and just repaints from the fresh list;
    -- anything that came or went waits for PLAYER_REGEN_ENABLED.
    if combat then
        if not frame or not frame:IsShown() then return end
        local byId = {}
        for _, entry in ipairs(entries) do byId[entry.id] = entry end
        for _, entry in ipairs(pet or {}) do byId[entry.id] = entry end
        for _, entry in ipairs(prep) do byId[entry.id] = entry end
        for _, btn in ipairs(frame.buttons) do
            local entry = btn:IsShown() and btn.entry and byId[btn.entry.id]
            if entry then PaintButton(btn, entry) end
        end
        if divider and divider:IsShown() and pet ~= nil then
            PaintDivider(pet, collapsed)
        end
        if paint.prepBar and paint.prepBar:IsShown() then paint.PrepBar(prep) end
        for _, p in pairs(pickers) do PaintPicker(p) end
        return
    end

    local revealAt = nil
    -- "Hide completed buffs from other classes": a done buff somebody else
    -- casts goes, while your own class's buffs and everything you supply
    -- yourself (food, elixirs, weapons, aura/aspect) stay.
    local _, classToken = UnitClass("player")
    local myClass = Assign.GetClassInfoByToken(classToken)
    myClass = myClass and myClass.name
    local function Hideable(entry)
        if settings.buffChecklistHideHave then return true end
        return settings.buffChecklistHideOthersHave and not entry.selfSupplied
            and entry.className ~= nil and entry.className ~= myClass
    end
    -- "Hide others' buffs in combat": laid out as the fight starts (see
    -- PLAYER_REGEN_DISABLED below), so anyone else's buff just isn't there
    -- until it ends. Not a quiet buff, so it sets no reveal timer.
    local hideOthers = fighting and settings.buffChecklistHideRaidInCombat
    local function Visible(list)
        local out = {}
        for _, entry in ipairs(list) do
            local quiet = Hideable(entry) and entry.has == true
                and not entry.missing and not IsExpiring(entry) and not entry.otherActive
                and not entry.countdownUntil
            if hideOthers and not entry.selfSupplied then
                -- Hidden for the fight.
            elseif not quiet then
                out[#out + 1] = entry
            elseif entry.remaining then
                local at = GetTime() + entry.remaining - WarnSeconds(entry)
                if not revealAt or at < revealAt then revealAt = at end
            end
        end
        return out
    end
    local shown = Visible(entries)
    local petShown = pet and Visible(pet) or {}
    local petLaid = collapsed and {} or petShown
    -- A hunter's divider stays up while it has something to say: no pet out,
    -- or pet buffs on the list -- collapsed or not, it carries the count.
    local showDivider = pet == false or #petShown > 0
    -- The closed bar alone doesn't keep the window up; an open section does.
    paint.prepLaid = self.db.char.buffChecklistPrepOpen and true or false
    local prepLaid = paint.prepLaid and prep or {}
    if #shown == 0 and not showDivider and #prepLaid == 0 then
        HideFrame()
        -- Nothing is on screen to tick, so a hidden buff running down would
        -- never be noticed: wait for it on a timer instead. One at a time --
        -- this runs on every buff-tracking repaint.
        if revealAt and not (pendingReveal and pendingReveal <= revealAt) then
            pendingReveal = revealAt
            C_Timer.After(math.max(0.25, revealAt - GetTime()), function()
                if pendingReveal ~= revealAt then return end
                pendingReveal = nil
                WhoDoesWhat:RefreshBuffChecklist()
            end)
        end
        return
    end

    local f = EnsureFrame()
    f.revealAt = revealAt
    local size = self:GetBuffChecklistIconSize()
    local spacing = self:GetBuffChecklistSpacing()
    local pad, gap = spacing.pad, spacing.gap
    local columns = math.max(1, math.min(self:GetBuffChecklistColumns(),
        math.max(#shown, #petLaid, #prepLaid)))
    local header = settings.buffChecklistShowHeader and true or false
    f.title:SetShown(header)
    f.titleBg:SetShown(header)
    local background = settings.buffChecklistShowBackground ~= false
    if f.background ~= background then
        f.background = background
        PaintRestricted(f.wasSecret == true)
    end
    local y = INSET + (header and (TITLE_H + 2) or pad)
    local right = self:GetBuffChecklistAlign() == "RIGHT"

    -- One grid block, starting at y; the button pool runs straight on through
    -- both sections.
    local used = 0
    local function PlaceGrid(list)
        for i, entry in ipairs(list) do
            used = used + 1
            local btn = f.buttons[used] or CreateButton(used)
            SizeButton(btn, size)
            local col, row = (i - 1) % columns, math.floor((i - 1) / columns)
            local by = -(y + row * (size + gap))
            -- Mirrored: the first icon takes the top-right corner and rows
            -- fill leftwards, so a short last row hugs the right.
            local corner = right and "TOPRIGHT" or "TOPLEFT"
            local bx = INSET + pad + col * (size + gap)
            if right then bx = -bx end
            -- Re-anchored only when the spot moved: a refresh mostly lays
            -- every icon back where it already is.
            if btn.placedX ~= bx or btn.placedY ~= by or btn.placedCorner ~= corner then
                btn:ClearAllPoints()
                btn:SetPoint(corner, f, corner, bx, by)
                btn.placedX, btn.placedY, btn.placedCorner = bx, by, corner
            end
            btn:Show()
            PaintButton(btn, entry)
        end
        local rows = math.ceil(#list / columns)
        if rows > 0 then y = y + rows * (size + gap) - gap end
    end

    local dividerW = 0
    -- Split (a setting): your own buffs, a "From Others" line, then what
    -- raiders cast on you. The list is already in that order (EntryGroup), so
    -- the split is where the self-supplied run ends; only drawn when both
    -- sides have something.
    local own, others = shown, {}
    if settings.buffChecklistSplitOthers then
        own = {}
        for _, entry in ipairs(shown) do
            if entry.selfSupplied then
                own[#own + 1] = entry
            else
                others[#others + 1] = entry
            end
        end
    end
    PlaceGrid(own)
    if #own > 0 and #others > 0 then
        y = y + gap
        local d = EnsureSplitDivider()
        SizeDivider(d, spacing)
        d:ClearAllPoints()
        d:SetPoint("TOPLEFT", f, "TOPLEFT", INSET + pad, -y)
        d:SetPoint("TOPRIGHT", f, "TOPRIGHT", -(INSET + pad), -y)
        d:Show()
        y = y + spacing.dividerH + gap
        dividerW = INSET * 2 + pad * 2 + math.ceil(d.label:GetStringWidth())
            + 8 + DIVIDER_LINE_MIN * 2
    elseif splitDivider then
        splitDivider:Hide()
    end
    PlaceGrid(others)
    if showDivider then
        if #shown > 0 then y = y + gap end
        local d = EnsureDivider()
        SizeDivider(d, spacing)
        d:ClearAllPoints()
        d:SetPoint("TOPLEFT", f, "TOPLEFT", INSET + pad, -y)
        d:SetPoint("TOPRIGHT", f, "TOPRIGHT", -(INSET + pad), -y)
        PaintDivider(pet, collapsed)
        d:Show()
        y = y + spacing.dividerH
        dividerW = math.max(dividerW, INSET * 2 + pad * 2
            + math.ceil(d.label:GetStringWidth()) + spacing.arrow + 7
            + DIVIDER_LINE_MIN * 2)
        if #petLaid > 0 then
            y = y + gap
            PlaceGrid(petLaid)
        end
    elseif divider then
        divider:Hide()
    end
    if #prep > 0 then
        local bar = paint.EnsurePrepBar()
        local above = #shown > 0 or showDivider
        paint.prepRule:SetShown(above and #prepLaid > 0)
        if above then y = y + gap end
        if #prepLaid > 0 then
            if above then
                -- As tall as the other breaks, the line through its middle.
                local ruleY = -(y + math.floor(spacing.dividerH / 2))
                paint.prepRule:ClearAllPoints()
                paint.prepRule:SetPoint("TOPLEFT", f, "TOPLEFT", INSET + pad, ruleY)
                paint.prepRule:SetPoint("TOPRIGHT", f, "TOPRIGHT", -(INSET + pad), ruleY)
                y = y + spacing.dividerH + gap
            end
            PlaceGrid(prepLaid)
            y = y + gap
        end
        SizeDivider(bar, spacing)
        bar:ClearAllPoints()
        bar:SetPoint("TOPLEFT", f, "TOPLEFT", INSET + pad, -y)
        bar:SetPoint("TOPRIGHT", f, "TOPRIGHT", -(INSET + pad), -y)
        paint.PrepBar(prep)
        bar:Show()
        y = y + spacing.dividerH
        dividerW = math.max(dividerW, INSET * 2 + pad * 2
            + math.ceil(bar.label:GetStringWidth()) + spacing.arrow + 7)
    elseif paint.prepBar then
        paint.prepBar:Hide()
        paint.prepRule:Hide()
    end

    for i = used + 1, #f.buttons do
        self:ApplyStatusBarHighlight(f.buttons[i].highlightHost, false,
            WhoDoesWhat:GetBuffChecklistGlowStyle())
        f.buttons[i].entry = nil
        f.buttons[i]:Hide()
    end
    -- A grid narrower than the header's name or the divider's label widens to
    -- fit it; the icons stay against the aligned edge.
    local width = INSET * 2 + pad * 2 + columns * size + (columns - 1) * gap
    if header then
        width = math.max(width, INSET * 2
            + math.ceil(f.title.text:GetStringWidth()) + TITLE_TEXT_PAD * 2)
    end
    width = math.max(width, dividerW)
    f:SetSize(width, y + pad + INSET)
    f:Show()
    if not f.moving then LoadPosition() end

    -- Now the icons carry their slots, an open picker whose icon moved on can
    -- be told apart and closed.
    FillPickers({ entries, pet or {}, prepLaid })
end

local RESET_SETTINGS = {
    "buffChecklistEnabled", "buffChecklistColumns", "buffChecklistIconSize",
    "buffChecklistHideHave", "buffChecklistAlign", "buffChecklistShowHeader",
    "buffChecklistShowBackground", "buffChecklistRaidPrep",
    "buffChecklistPopoutDirection", "buffChecklistSpacing", "buffChecklistSplitOthers",
    "buffChecklistHideOthersHave", "buffChecklistHideRaidInCombat",
    "buffChecklistGlowStyle", "buffChecklistWarnMinutes",
    "buffChecklistGlowMissingColor", "buffChecklistGlowExpiringColor",
}

-- Picks are left alone: they are this character's stock, not an option.
function WhoDoesWhat:ResetBuffChecklistSettings()
    self:RestoreDefaultSettings(RESET_SETTINGS)
    self.db.char.buffChecklistWeapons = true
    self.db.char.buffChecklistElixirs = true
    self.db.char.buffChecklistScrolls = true
    self.db.char.buffChecklistCrystals = false
    self.db.char.buffChecklistSleepingBag = "bag"
    self.db.char.buffChecklistCenser = true
    self.db.char.buffChecklistCompanion = true
    for _, extra in ipairs(self.MeleeExtras) do self.db.char[extra.setting] = false end
    self.db.profile.settings.buffChecklistPos = nil
    if frame and not InCombatLockdown() then LoadPosition() end
    self:RepaintBuffChecklist()
end

-- Buff arrivals ride RefreshBoardViews. Caught here: the roster changing
-- under you (a warrior joining your party), a weapon enchant landing or
-- lapsing or a weapon swapped (UNIT_INVENTORY_CHANGED), bag counts moving,
-- and the end of combat settling whatever the fight deferred.
local loader = CreateFrame("Frame")
loader:RegisterEvent("PLAYER_ENTERING_WORLD")
loader:RegisterEvent("GROUP_ROSTER_UPDATE")
loader:RegisterEvent("PLAYER_REGEN_ENABLED")
-- Where snippets do not compile, a pop-out left open when the pull starts is
-- stuck there: it holds secure buttons, so insecure code may not hide it in
-- combat, and RegisterAutoHide -- which would have -- lives in the restricted
-- environment we cannot reach either. PLAYER_REGEN_DISABLED still runs before
-- the lockdown takes hold, so closing them here is the last chance anyone has.
-- It is also the last layout before the fight, which "Hide others' buffs in
-- combat" lays out without them.
loader:RegisterEvent("PLAYER_REGEN_DISABLED")
loader:RegisterEvent("BAG_UPDATE_DELAYED")
loader:RegisterUnitEvent("UNIT_INVENTORY_CHANGED", "player")
-- Elixirs, flasks, auras, aspects and Omen of Clarity aren't BuffTracking
-- auras, so nothing else repaints when one lands or drops; and the pet's own
-- changes (BuffTracking scans your pet on its UNIT_AURA) otherwise wait out
-- the board's once-a-second notify. Auras churn in a fight, so a burst
-- collapses into one refresh a moment later -- late enough that BuffTracking
-- has already rescanned whatever fired it.
loader:RegisterUnitEvent("UNIT_AURA", "player", "pet")
-- A pet summoned, dismissed, dead or revived.
loader:RegisterUnitEvent("UNIT_PET", "player")
loader:RegisterUnitEvent("UNIT_HEALTH", "pet")
-- A respec or a new rank: which auras, aspects and talents you have.
loader:RegisterEvent("SPELLS_CHANGED")
-- An item name the pickers are showing "Gathering Data..." for.
loader:RegisterEvent("GET_ITEM_INFO_RECEIVED")
-- A consumable used: its cooldown starts on the icon, and the delay it puts on
-- the others starts on theirs.
loader:RegisterEvent("BAG_UPDATE_COOLDOWN")
-- Herbs swapped for minerals: the client says so here as well as by aura.
loader:RegisterEvent("MINIMAP_UPDATE_TRACKING")
-- A stone, oil or poison from the checklist finished applying (HoldWeaponUse).
loader:RegisterUnitEvent("UNIT_SPELLCAST_SUCCEEDED", "player")
-- A companion pet summoned or dismissed, and the collection loading or
-- changing (Forever). pcall: a client without them refuses the name.
if WhoDoesWhat.CompanionJournal then
    pcall(loader.RegisterEvent, loader, "COMPANION_UPDATE")
    pcall(loader.RegisterEvent, loader, "PET_JOURNAL_LIST_UPDATE")
end
local AURA_REFRESH_DELAY = 0.15
local auraRefreshPending = false

-- Also asked for by a click on the grid: the item or spell a right-click used
-- lands a beat later, and the checklist should follow it without waiting.
local function RefreshSoon(delay)
    if auraRefreshPending then return end
    auraRefreshPending = true
    C_Timer.After(delay or AURA_REFRESH_DELAY, function()
        auraRefreshPending = false
        WatchSelfBuffs()
        WhoDoesWhat:RefreshBuffChecklist()
    end)
end
RequestChecklistRefresh = RefreshSoon

-- A spell you finish on yourself or your pet while auras are secret (see
-- BuffTracking's OnAssumedCast) goes into the frozen list OwnBuffs is reading
-- until auras are readable and a real scan replaces it -- timed when its
-- duration is known (UseSeconds), untimed otherwise. An aura, aspect
-- or armor pushes out the other options of its swapper, as it does in game.
WhoDoesWhat.BuffTracking:OnAssumedCast(function(unit, spellId)
    local name, _, icon = GetSpellInfo(spellId)
    if not name then return end
    -- Nothing read yet (a reload inside an instance) still takes the cast.
    local frozen = frozenOwnBuffs[unit] or { list = {}, byName = {} }
    frozenOwnBuffs[unit] = frozen
    local rivals = {}
    local _, class = UnitClass("player")
    for _, swapper in ipairs(unit == "player" and SwappersFor(class) or {}) do
        if not swapper.Running then
            local options, isOption = swapper.List(), false
            for _, option in ipairs(options) do
                if option.name == name then isOption = true end
            end
            for _, option in ipairs(isOption and options or {}) do
                if option.name ~= name then rivals[option.name] = true end
            end
        end
    end
    -- Scroll ranks and an elixir can share a name, so only the same spell, or
    -- a swapper's rival, is replaced.
    for i = #frozen.list, 1, -1 do
        local buff = frozen.list[i]
        if buff.spellId == spellId or rivals[buff.name] then
            table.remove(frozen.list, i)
            if frozen.byName[buff.name] == buff then frozen.byName[buff.name] = nil end
        end
    end
    local buff = { name = name, icon = icon, spellId = spellId }
    local now = GetTime()
    -- An item from the checklist starts its buff's full timer. Sitting down to
    -- eat also files the Well Fed to come, EAT_SECONDS from now; the Food aura
    -- itself gets a 30-second span so CollectEntries runs the eating countdown.
    local seconds = UseSeconds(spellId, itemBySpellId[spellId])
    if name == FOOD_AURA_NAME then
        seconds = 30
        PredictWellFed(frozen, now, icon)
    end
    if seconds then
        buff.used, buff.duration, buff.expirationTime = true, seconds, now + seconds
    end
    frozen.list[#frozen.list + 1] = buff
    frozen.byName[name] = buff
    RefreshSoon()
end)

-- A stone, oil or poison right-clicked from the checklist, until its cast
-- finishes (UNIT_SPELLCAST_SUCCEEDED below): { index, item }.
local pendingWeaponUse = nil
RememberWeaponUse = function(entry)
    if not entry.slot or not entry.useItem then return end
    pendingWeaponUse = {
        index = (entry.slot == 16 and 1 or 2) + (entry.poison and 2 or 0),
        item = entry.useItem,
    }
end

-- UNIT_INVENTORY_CHANGED also fires on every durability tick, which in a raid
-- is every couple of seconds of a fight, each one a full refresh. Only a
-- weapon swapped or an enchant landing, lapsing or losing a charge changes
-- the checklist, so this is what it compares: the weapons' item ids and every
-- weapon-enchant field but the expiries (each fourth from the second), which
-- count down. Nil when the client hides any of it: then always refresh.
local weapons = { key = nil }
function weapons.Key()
    local parts = {}
    for slot = 16, 18 do
        local id = GetInventoryItemID("player", slot)
        if WhoDoesWhat:IsSecret(id) then return nil end
        parts[#parts + 1] = tostring(id)
    end
    local enchant = { GetWeaponEnchantInfo() }
    for i = 1, select("#", GetWeaponEnchantInfo()) do
        local value = enchant[i]
        if WhoDoesWhat:IsSecret(value) then return nil end
        if i % 4 ~= 2 then parts[#parts + 1] = tostring(value) end
    end
    return table.concat(parts, ":")
end

function WhoDoesWhat:HoldSacrifice(demonKey)
    if demonKey == "incubus" then demonKey = "succubus" end
    local frozen = frozenOwnBuffs.player or { list = {}, byName = {} }
    frozenOwnBuffs.player = frozen
    local auras = self.DemonicSacrifice.auras
    for i = #frozen.list, 1, -1 do
        if auras[frozen.list[i].spellId or 0] then table.remove(frozen.list, i) end
    end
    for spellId, key in pairs(auras) do
        if key == demonKey then
            -- Untimed: only Forever hides auras, and there it lasts 2 hours.
            frozen.list[#frozen.list + 1] = { name = GetSpellInfo(spellId), spellId = spellId }
        end
    end
end

local lastPetDead = nil
local function OnEvent(_, event, arg1, _, arg3)
    if event == "UNIT_INVENTORY_CHANGED" then
        local key = weapons.Key()
        if key and key == weapons.key then return end
        weapons.key = key
        RefreshSoon()
        return
    end
    if event == "UNIT_SPELLCAST_SUCCEEDED" then
        -- Demonic Sacrifice with auras hidden: file the buff of the demon that
        -- was out, which no read will show until they are back.
        if watch.demonOut and WhoDoesWhat:AurasSecret() and not WhoDoesWhat:IsSecret(arg3)
            and arg3 == WhoDoesWhat.DemonicSacrifice.spellId then
            WhoDoesWhat:HoldSacrifice(watch.demonOut)
            RefreshSoon()
            return
        end
        -- (unit, castGUID, spellId). Only while held: a readable read follows
        -- the real enchant anyway.
        local use = pendingWeaponUse
        if use and WhoDoesWhat:AurasSecret() and not WhoDoesWhat:IsSecret(arg3)
            and arg3 == select(2, GetItemSpell(use.item)) then
            pendingWeaponUse = nil
            HoldWeaponUse(use.index, use.item)
            RefreshSoon()
        end
        return
    end
    if event == "PLAYER_REGEN_DISABLED" then
        fighting = true
        if not WhoDoesWhat:SecureSnippetsWork() then HidePickers() end
        if WhoDoesWhat.db and WhoDoesWhat.db.profile.settings.buffChecklistHideRaidInCombat then
            WhoDoesWhat:RefreshBuffChecklist()
        end
        return
    end
    if event == "PLAYER_REGEN_ENABLED" then fighting = false end
    if event == "GET_ITEM_INFO_RECEIVED" then
        -- A burst of names on login collapses into one repaint.
        if pendingItemNames[arg1] then
            pendingItemNames[arg1] = nil
            RefreshSoon()
        end
        return
    end
    if event == "SPELLS_CHANGED" then wipe(talentedSelfCasts) end
    if event == "BAG_UPDATE_DELAYED" or event == "PLAYER_ENTERING_WORLD" then
        bagItems = nil
    end
    -- A loading screen leaves auras and the roster half-read for a moment:
    -- hold the lost alerts until it settles (AnnounceLost).
    if event == "PLAYER_ENTERING_WORLD" then watch.quietUntil = GetTime() + 5 end
    if event == "UNIT_HEALTH" then
        -- Only a death or a revive matters here, not every tick of damage.
        local dead = UnitIsDead("pet") and true or false
        if dead == lastPetDead then return end
        lastPetDead = dead
        RefreshSoon()
        return
    end
    if event == "BAG_UPDATE_COOLDOWN" then
        -- Fires for any cooldown touching an item, about once a second in a
        -- fight, and only the swipes read it: just those, no refresh.
        for _, btn in ipairs(frame and frame.buttons or {}) do
            if btn:IsShown() and btn.entry then paint.Cooldown(btn, btn.entry) end
        end
        return
    end
    if event == "UNIT_AURA"
        or event == "MINIMAP_UPDATE_TRACKING" or event == "COMPANION_UPDATE"
        or event == "PET_JOURNAL_LIST_UPDATE" then
        RefreshSoon()
        return
    end
    WhoDoesWhat:RefreshBuffChecklist()
    if event ~= "PLAYER_ENTERING_WORLD" then return end
    C_Timer.After(2, function() WhoDoesWhat:RefreshBuffChecklist() end)
    -- And once the lost alerts' hold is over, to tell what really went.
    C_Timer.After(5.5, function() WhoDoesWhat:RefreshBuffChecklist() end)
    -- Into a raid instance: offer the melee extras in your bags (below).
    C_Timer.After(5, function() WhoDoesWhat:OfferMeleeExtras() end)
end

-- Text set when shown: the Language is only known once the addon is up.
StaticPopupDialogs["WHODOESWHAT_MELEE_EXTRAS"] = {
    text = "",
    button1 = YES or "Yes",
    button2 = NO or "No",
    OnAccept = function(_, extras)
        for _, extra in ipairs(extras or {}) do
            WhoDoesWhat.db.char[extra.setting] = true
        end
        WhoDoesWhat:RepaintBuffChecklist()
    end,
    timeout = 0,
    whileDead = true,
    hideOnEscape = true,
    preferredIndex = 3,
}

-- In a raid instance as a tank or physical damage, with a melee extra in your
-- bags whose icon is off and that hasn't been offered: ask once to turn them
-- on. Asked or not answered, each is offered only once per character.
function WhoDoesWhat:OfferMeleeExtras()
    if not self.db or select(2, IsInInstance()) ~= "raid" then return end
    local member = Assign.FindMember(self:PlayerKey())
    local _, class = UnitClass("player")
    if not (self:IsMarkedTank(self:PlayerKey())
        or member and (class == "HUNTER" or self:WantsBattleShout(member))) then
        return
    end
    local asked, offer, names = self.db.char.extrasAsked, {}, {}
    for _, extra in ipairs(self.MeleeExtras) do
        if not self.db.char[extra.setting] and not asked[extra.key]
            and GetItemCount(extra.itemId) > 0 then
            asked[extra.key] = true
            offer[#offer + 1] = extra
            names[#names + 1] = ItemName(extra.itemId)
        end
    end
    if #offer == 0 then return end
    StaticPopupDialogs["WHODOESWHAT_MELEE_EXTRAS"].text =
        L.CHECKLIST_EXTRAS_PROMPT:format(table.concat(names, ", "))
    local dialog = StaticPopup_Show("WHODOESWHAT_MELEE_EXTRAS")
    if dialog then dialog.data = offer end
end
-- Per event under /wdw perf, so the report shows which ones drive the refreshes.
loader:SetScript("OnEvent", function(self, event, ...)
    if not WhoDoesWhat.Profiling.IsEnabled() then return OnEvent(self, event, ...) end
    local section = "checklist.on." .. event
    Prof.Begin(section)
    OnEvent(self, event, ...)
    Prof.End(section)
end)

local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")

-- Making a poison you have run out of, from a right-click on its red X in the
-- Buff Checklist. No frames here: the checklist owns the button.
--
-- A craft needs the Poisons window open and a real mouse click behind it. The
-- click itself opens the window (a secure /cast, ArmPoisonCraft) and the same
-- click's release makes the poison (CraftPoison). Where the window isn't ready
-- by then nothing may craft later on its own, so it asks for a second click.

local L = select(2, ...).L
local Fill = select(2, ...).Fill

local POISONS_SPELL = 2842 -- "Poisons", which opens the window
local POISONS_SKILL_LINE = 40
-- Learned along with Poisons itself, so every rogue who can make any knows it.
local FIRST_RECIPE = 8681

local function PoisonsName()
    return (GetSpellInfo(POISONS_SPELL))
end

local function Knows(spellID)
    if C_SpellBook and C_SpellBook.IsSpellKnown then
        return C_SpellBook.IsSpellKnown(spellID) == true
    end
    return IsPlayerSpell ~= nil and IsPlayerSpell(spellID) == true
end

-- The recipe for a poison (Data.lua's PoisonRecipes), for a rogue only.
function WhoDoesWhat:PoisonRecipe(itemID)
    if not itemID or select(2, UnitClass("player")) ~= "ROGUE" then return nil end
    return self.PoisonRecipes[itemID]
end

-- What each poison click casts while the Poisons window is closed.
function WhoDoesWhat:OpenPoisonsMacro()
    return "/cast [nocombat] " .. (PoisonsName() or "Poisons")
end

-- Whether your own Poisons are what the game has open.
local function PoisonsOpen()
    local api = C_TradeSkillUI
    if api and api.CraftRecipe then
        if api.IsTradeSkillLinked and api.IsTradeSkillLinked() then return false end
        if api.IsTradeSkillGuild and api.IsTradeSkillGuild() then return false end
        local info = api.GetBaseProfessionInfo()
        return info ~= nil and (info.professionID == POISONS_SKILL_LINE
            or info.parentProfessionID == POISONS_SKILL_LINE)
    end
    if IsTradeSkillLinked and IsTradeSkillLinked() then return false end
    return GetTradeSkillLine() == PoisonsName()
end

-- Classic Era and TBC craft by row: the row that makes this item, and how many
-- your reagents allow. Headers are opened first, since a folded one hides its
-- rows.
local function FindRow(itemID)
    for i = GetNumTradeSkills(), 1, -1 do
        local _, kind, _, expanded = GetTradeSkillInfo(i)
        if kind == "header" and not expanded then ExpandTradeSkillSubClass(i) end
    end
    for i = 1, GetNumTradeSkills() do
        local link = GetTradeSkillItemLink(i)
        if link and tonumber(link:match("item:(%d+)")) == itemID then
            local _, _, available = GetTradeSkillInfo(i)
            return i, available or 0
        end
    end
end

-- Why this poison can't be made, as a line to show, or nil when nothing is
-- known to be in the way.
function WhoDoesWhat:PoisonCraftProblem(itemID, itemName)
    local recipe = self:PoisonRecipe(itemID)
    if not recipe then return nil end
    -- Asked of the first recipe too: a client that doesn't answer for recipes
    -- at all says no to both, which is not the same as not learned.
    if Knows(FIRST_RECIPE) and not Knows(recipe.spell) then
        return L.POISON_NOT_LEARNED:format(itemName)
    end
    local short = {}
    for _, reagent in ipairs(recipe.reagents) do
        local need = reagent[2] - GetItemCount(reagent[1])
        if need > 0 then
            short[#short + 1] = Fill(L.POISON_REAGENT, { count = need,
                item = GetItemInfo(reagent[1])
                    or L.CHECKLIST_GATHERING:format(reagent[1]) })
        end
    end
    if #short > 0 then return L.POISON_MISSING:format(table.concat(short, ", ")) end
end

local function Say(text)
    UIErrorsFrame:AddMessage(text, 1, 0.3, 0.3)
end

-- Before the click: cast Poisons only while it isn't open, since casting it
-- again closes the window.
function WhoDoesWhat:ArmPoisonCraft(button)
    if InCombatLockdown() then return end
    local open = PoisonsOpen()
    button.useStamp = nil -- the next refresh writes the attributes afresh
    button:SetAttribute("type2", not open and "macro" or nil)
    button:SetAttribute("macrotext2", not open and self:OpenPoisonsMacro() or nil)
end

-- On the click's release: make one, or say why not. The open window has the
-- last word on what is learned and what the reagents allow.
function WhoDoesWhat:CraftPoison(itemID, itemName)
    local recipe = self:PoisonRecipe(itemID)
    if not recipe then return end
    if InCombatLockdown() then
        Say(ERR_NOT_IN_COMBAT)
        return
    end
    local problem = self:PoisonCraftProblem(itemID, itemName)
    if not PoisonsOpen() then
        if problem then
            Say(problem)
            return
        end
        C_Timer.After(0.5, function()
            Say((PoisonsOpen() and L.POISON_CLICK_AGAIN or L.POISON_NO_WINDOW)
                :format(itemName))
        end)
        return
    end
    if C_TradeSkillUI and C_TradeSkillUI.CraftRecipe then
        local info = C_TradeSkillUI.GetRecipeInfo(recipe.spell)
        if not info then
            -- Open, but its list hasn't arrived yet.
            Say(problem or L.POISON_CLICK_AGAIN:format(itemName))
        elseif not info.learned then
            Say(L.POISON_NOT_LEARNED:format(itemName))
        elseif problem and C_TradeSkillUI.GetCraftableCount(recipe.spell) == 0 then
            Say(problem)
        else
            C_TradeSkillUI.CraftRecipe(recipe.spell, 1)
        end
        return
    end
    local row, available = FindRow(itemID)
    if not row then
        Say(problem or L.POISON_NOT_LISTED:format(itemName))
    elseif problem and available == 0 then
        Say(problem)
    else
        DoTradeSkill(row, 1)
    end
end

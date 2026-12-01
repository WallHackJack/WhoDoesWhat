local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local L = select(2, ...).L

-- Points a healthstone tooltip at the warlocks who can conjure that exact
-- stone. Aimed at the action-bar button that has run dry: the line only
-- appears while you carry none (GetItemCount is the client's own count, no
-- bag scan), and only when the group has a warlock to name.
--
-- Improved Healthstone rank decides which item a warlock makes, so a stone
-- is matched against each warlock's known rank. Warlocks whose rank we
-- haven't learned yet are left out.

local A = WhoDoesWhat.Assign

local function AddHealthstoneLine(tooltip, itemId)
    local healthstone = WhoDoesWhat.WarlockHealthstone
    local wantRank = itemId and healthstone and healthstone.talentRankByItemId[itemId]
    if not wantRank or GetItemCount(itemId) > 0 then return end

    local names = {}
    for _, name in ipairs(A.MembersOfClass("Warlock")) do
        if WhoDoesWhat:GetWarlockHealthstoneTalent(name) == wantRank then
            names[#names + 1] = A.PlayerText(name)
        end
    end
    if #names == 0 then return end

    tooltip:AddLine(L.TOOLTIP_PROVIDED_BY:format(table.concat(names, ", ")), 1, 1, 1, true)
    tooltip:Show()
end

-- The id line itself: dev garnish for filling in the data tables, off unless
-- WhoDoesWhat:ShowTooltipIds() says otherwise (on by default on Forever), and
-- even then only while Shift is held as the tooltip is drawn.
-- Anything on the tooltip already has its id in hand by the time we are
-- called, so this only ever formats what the caller found.
local function AddIdLine(tooltip, label, id)
    if not (id and IsShiftKeyDown() and WhoDoesWhat:ShowTooltipIds()) then return end
    tooltip:AddLine(" ")
    tooltip:AddLine("|cff888888" .. label .. " " .. id .. "|r")
    tooltip:Show()
end

-- Pressing or releasing Shift over an open tooltip redraws it, so the id line
-- comes and goes without hovering again: the owner's UpdateTooltip (bag and
-- buff buttons have one) or else its OnEnter is run again.
local shiftWatch = CreateFrame("Frame")
shiftWatch:RegisterEvent("MODIFIER_STATE_CHANGED")
shiftWatch:SetScript("OnEvent", function(_, key)
    if key ~= "LSHIFT" and key ~= "RSHIFT" then return end
    if not (GameTooltip:IsShown() and WhoDoesWhat:ShowTooltipIds()) then return end
    local owner = GameTooltip:GetOwner()
    if not owner or (owner.IsForbidden and owner:IsForbidden()) then return end
    local redraw = owner.UpdateTooltip or owner:GetScript("OnEnter")
    if redraw then redraw(owner) end
end)

if GameTooltip:HasScript("OnTooltipSetItem") then
    GameTooltip:HookScript("OnTooltipSetItem", function(tooltip)
        local _, link = tooltip:GetItem()
        local itemId = link and tonumber(link:match("item:(%d+)"))
        AddHealthstoneLine(tooltip, itemId)
        AddIdLine(tooltip, "Item", itemId)
    end)
    -- Aura tooltips are spell tooltips on this client, so one hook covers both
    -- a buff on a unit frame and a spell in the book.
    if GameTooltip:HasScript("OnTooltipSetSpell") then
        GameTooltip:HookScript("OnTooltipSetSpell", function(tooltip)
            local _, spellId = tooltip:GetSpell()
            AddIdLine(tooltip, "Spell", spellId)
        end)
    end
elseif TooltipDataProcessor then
    TooltipDataProcessor.AddTooltipPostCall(Enum.TooltipDataType.Item, function(tooltip, data)
        if tooltip == GameTooltip then
            AddHealthstoneLine(tooltip, data and data.id)
            AddIdLine(tooltip, "Item", data and data.id)
        end
    end)
    -- Two separate types here: a spell tooltip carries the spell's own id,
    -- while an aura's carries the aura's -- which for a buff off a consumable
    -- is the id the data tables want.
    TooltipDataProcessor.AddTooltipPostCall(Enum.TooltipDataType.Spell, function(tooltip, data)
        if tooltip == GameTooltip then
            AddIdLine(tooltip, "Spell", data and data.id)
        end
    end)
    TooltipDataProcessor.AddTooltipPostCall(Enum.TooltipDataType.UnitAura, function(tooltip, data)
        if tooltip == GameTooltip then
            AddIdLine(tooltip, "Aura", data and (data.spellID or data.id))
        end
    end)
end

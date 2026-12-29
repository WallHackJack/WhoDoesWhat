local WhoDoesWhat = LibStub("AceAddon-3.0"):GetAddon("WhoDoesWhat")
local UI = select(2, ...).UI
local L = select(2, ...).L

-- The Consumes tab's Import window: the address of the web page (docs/) that turns
-- a combat log or a Warcraft Logs report into text, and a box to paste that text
-- into, and this client's prices as text for that page. An addon can neither read the log file nor open a browser, so both ends are
-- copy and paste. ConsumeLedger.lua's ImportConsumes does the rest.

local PAGE_URL = "https://wallhackjack.github.io/WhoDoesWhat/"

local WIDTH, HEIGHT = 480, 370
local PAD = 16
local GREEN, RED, GREY = { 0.30, 0.85, 0.35 }, { 1, 0.32, 0.28 }, { 0.62, 0.62, 0.62 }

local window

local function Label(f, text, anchor, gap)
    local fs = f:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    fs:SetPoint("TOPLEFT", anchor, "BOTTOMLEFT", 0, -gap)
    fs:SetWidth(WIDTH - 2 * PAD)
    fs:SetJustifyH("LEFT")
    fs:SetText(text)
    return fs
end

local function Box(f, anchor, height)
    local box = CreateFrame("Frame", nil, f, UI.TEMPLATE)
    box:SetPoint("TOPLEFT", anchor, "BOTTOMLEFT", 0, -6)
    box:SetSize(WIDTH - 2 * PAD, height)
    box:SetBackdrop(UI.BACKDROP)
    box:SetBackdropColor(0, 0, 0, 0.6)
    box:SetBackdropBorderColor(0.4, 0.4, 0.4)
    local edit = CreateFrame("EditBox", nil, box)
    edit:SetPoint("TOPLEFT", 8, -4)
    edit:SetPoint("BOTTOMRIGHT", -8, 4)
    edit:SetAutoFocus(false)
    edit:SetFontObject(ChatFontNormal)
    edit:SetScript("OnEscapePressed", function() f:Hide() end)
    return edit
end

-- A box to copy `text` out of: typing in it changes nothing.
local function CopyBox(f, anchor)
    local edit = Box(f, anchor, 26)
    edit:SetScript("OnTextChanged", function(self, userInput)
        if userInput then self:SetText(self.copy); self:HighlightText() end
    end)
    edit:SetScript("OnEditFocusGained", function(self) self:HighlightText() end)
    function edit:SetCopyText(text)
        self.copy = text
        self:SetText(text)
        self:SetCursorPosition(0)
    end
    return edit
end

local function Import(text)
    local ok, message, raid = WhoDoesWhat:ImportConsumes(text)
    window.status:SetText(message)
    window.status:SetTextColor(unpack(ok and GREEN or RED))
    if raid then WhoDoesWhat:SelectConsumeRaid(raid) end
end

local function Build()
    local f = UI.CreateWindow("WhoDoesWhatConsumesImport", WIDTH, HEIGHT, L.LEDGER_IMPORT_TITLE)
    window = f

    local top = CreateFrame("Frame", nil, f)
    top:SetPoint("TOPLEFT", PAD, -(f.titleBarHeight + 8))
    top:SetSize(1, 1)
    local step1 = Label(f, L.LEDGER_IMPORT_STEP_PAGE, top, 4)
    local link = CopyBox(f, step1)
    link:SetCopyText(PAGE_URL)
    f.link = link

    local step2 = Label(f, L.LEDGER_IMPORT_STEP_PASTE, link:GetParent(), 14)
    local paste = Box(f, step2, 26)
    local hint = paste:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    hint:SetPoint("LEFT")
    hint:SetTextColor(unpack(GREY))
    hint:SetText(L.LEDGER_IMPORT_PASTE_HERE)
    -- A paste is thousands of characters, which an edit box is slow to draw. It
    -- arrives as one OnChar for each, all in one frame, whether or not the box has
    -- room: so gather those, and leave the box itself nearly empty.
    paste:SetMaxBytes(2500)
    local chars = {}
    paste:SetScript("OnChar", function(self, char)
        chars[#chars + 1] = char
        if #chars > 1 then return end
        self:SetScript("OnUpdate", function()
            self:SetScript("OnUpdate", nil)
            local text = table.concat(chars)
            wipe(chars)
            self:SetText("")
            -- One character is a key press, not a paste.
            if #text > 1 then
                self:ClearFocus()
                Import(text)
            end
        end)
    end)
    paste:SetScript("OnEditFocusGained", function() hint:Hide() end)
    paste:SetScript("OnEditFocusLost", function() hint:Show() end)
    f.paste = paste

    f.status = Label(f, "", paste:GetParent(), 8)
    f.status:SetHeight(28)
    f.status:SetJustifyV("TOP")

    f.prices = CopyBox(f, Label(f, L.LEDGER_IMPORT_PRICES, f.status, 8))
end

function WhoDoesWhat:ShowConsumesImport()
    if not window then Build() end
    window.status:SetText("")
    window.prices:SetCopyText(self:ExportConsumePrices() or L.LEDGER_IMPORT_NO_PRICES)
    window:Show()
    window.link:SetFocus()
end

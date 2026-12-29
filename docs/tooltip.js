// Item tooltips. The real ones are Wowhead's, from the script it offers other sites.
// That script runs in a frame of its own, tips.html, sandboxed so it can't touch this page
// or the Warcraft Logs sign-in it keeps. The frame lies over the window, lets every
// click through and only ever hears which item to show and where. Until it answers,
// or if Wowhead can't be reached, a plain one of our own shows instead.
(function (WDW) {
'use strict';

let frame = null, ready = false, asked = 0, own = null, current = null, timer = 0;

WDW.loadTips = function () {
  if (frame) return;
  frame = WDW.el('iframe', 'tips');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.src = 'tips.html?v=14';
  document.body.append(frame);
};

window.addEventListener('message', (e) => {
  if (!frame || e.source !== frame.contentWindow || !e.data) return;
  if (e.data.ready) frame.classList.toggle('ready', ready = true);
  if (e.data.shown && e.data.shown === asked) hideOwn();
});

const send = (message) => frame.contentWindow.postMessage(message, '*');
function hideOwn() {
  clearTimeout(timer);
  if (own) own.hidden = true;
}

function showOwn(box, tip) {
  if (!own) document.body.append(own = WDW.el('div', 'tip'));
  own.replaceChildren(WDW.el('b', '', tip.name), WDW.el('span', '', tip.line));
  own.hidden = false;
  const at = box.getBoundingClientRect(), size = own.getBoundingClientRect();
  own.style.left = Math.max(4, Math.min(at.right + 6, document.documentElement.clientWidth - size.width - 4)) + 'px';
  own.style.top = Math.max(4, at.top - size.height - 4) + 'px';
}

function show(box, tip) {
  if (current === box) return;
  hide();
  current = box;
  asked += 1;
  const at = box.getBoundingClientRect();
  if (ready) send({ show: asked, item: tip.item, line: tip.line, at: { x: at.left, y: at.top, w: at.width, h: at.height } });
  timer = setTimeout(() => showOwn(box, tip), ready ? 700 : 0);
}
function hide() {
  if (!current) return;
  current = null;
  asked += 1;
  hideOwn();
  if (ready) send({ hide: true });
}

// `tip`: { item, name, line }, the line being ours, under the game's own words.
WDW.tip = function (box, tip) {
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `${tip.name}. ${tip.line}`);
  box.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(box, tip); });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  // A tap on a touch screen shows it, and another anywhere puts it away.
  box.addEventListener('click', (e) => {
    if (e.pointerType !== 'touch') return;
    e.stopPropagation();
    if (current === box) hide(); else show(box, tip);
  });
};
document.addEventListener('click', hide);
document.addEventListener('scroll', hide, { passive: true, capture: true });
})(globalThis.WDW = globalThis.WDW || {});

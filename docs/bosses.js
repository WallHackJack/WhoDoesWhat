// Boss pictures: encounter id -> [creature display id, middle across, middle down,
// width], the last three saying which part of the picture shows the face, as shares
// of it. The pictures are Wowhead's, from the same place as the item icons.
(function (WDW) {
const FACES = {
  // The Barrow Deeps
  3483: [144287, 0.47, 0.33, 0.45], 3484: [144670, 0.51, 0.45, 0.75], 3485: [105317, 0.54, 0.18, 0.3],
  3486: [145087, 0.49, 0.36, 0.6], 3487: [142070, 0.5, 0.17, 0.3], 3488: [144614, 0.48, 0.39, 0.42],
  3489: [144154, 0.5, 0.52, 0.5], 3490: [142071, 0.5, 0.18, 0.35], 3491: [141938, 0.5, 0.43, 0.6],
  // Hyjal Summit
  3337: [136071, 0.5, 0.33, 0.42], 3338: [140148, 0.46, 0.25, 0.42], 3339: [136165, 0.49, 0.15, 0.28],
  3340: [140306, 0.49, 0.15, 0.28], 3343: [136167, 0.5, 0.17, 0.32], 3344: [137771, 0.5, 0.3, 0.5],
  3345: [138177, 0.5, 0.55, 0.42], 3346: [136184, 0.46, 0.3, 0.34], 3348: [137726, 0.49, 0.38, 0.26],
  3349: [139553, 0.49, 0.38, 0.4],
};
WDW.bossFace = (enc) => {
  const face = FACES[enc];
  return face && { url: `https://wow.zamimg.com/modelviewer/classicplus/webthumbs/npc/${face[0] % 256}/${face[0]}.webp`,
    across: face[1], down: face[2], width: face[3] };
};
})(globalThis.WDW = globalThis.WDW || {});

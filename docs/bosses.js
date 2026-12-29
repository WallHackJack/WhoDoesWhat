// Bosses with a picture of their own, by encounter id. The pictures are the game's, taken
// with its own screenshots.
(function (WDW) {
const FACES = [1084, 3483, 3484, 3485, 3486, 3487, 3488, 3489, 3490, 3491, 3337, 3338, 3339, 3340, 3341, 3342, 3343, 3344, 3345, 3346, 3347, 3348, 3349];
WDW.bossFace = (enc) => FACES.includes(enc) && `art/bosses/${enc}.webp`;
})(globalThis.WDW = globalThis.WDW || {});

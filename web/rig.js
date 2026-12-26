// AgentPal rig: a small 3D skeleton, posed by numbers, drawn as one smooth sticker.
// Rig space: x forward, y to the animal's right, z up. One unit is roughly the animal's height.
// Every pose is a flat object of numbers, so any two poses can be blended.

const { PI, sin, cos, sqrt, min, max, abs, hypot, ceil, floor, exp, atan2 } = Math;
const RAD = PI / 180, TAU = PI * 2;
const CY = .42, CZ = .91;               // camera tilt: how much ground depth and height show
const clamp = (v, a, b) => max(a, min(b, v));
const ease = t => t * t * (3 - 2 * t);

/* ---------- animals ---------- */

// How each kind is built. The poses were made for a cat, and `fit` bends them to bodies that give `legs`.
//   z: how high a resting body lies. legs: leg length, long: body length, neck, reach: head above and ahead of the chest, wide: stance, limb: leg thickness (a cat has 1 of each)
//   ear: base x y z, tip x y z, thickness at both, blend, twitch x y z. tail: links, their length, thickness and taper, `lock`: a shape of its own (lift, curl)
//   out: how far ahead things stand, so a long nose clears them. icon: height and size of the head in the customizer. top, low: how tall it is awake and asleep. hit: half its width and its height for the pointer
const CAT = { family: 'cat', hip: .2, chest: .17, throat: [.155, .145], skull: [.06, .27, .14], ear: [-.01, .165, .13, -.02, .235, .51, .12, .024, .06, 0, 1, -1], tail: { n: 13, sl: .068, r: [.066, .022], k: .08 },
  eye: { look: 'ring', at: [.245, .125, .01], n: [.93, .36, .04], r: 1 }, mouth: [.26, -.14], out: 0, icon: [27, 36], top: 1.5, low: 1.02, hit: [.56, 1.42], view: 1, word: 'Meow!' };
const DOT = { look: 'dot', at: [.245, .15, .01], n: [.93, .36, .04], r: 1 };
const DOG = { ...CAT, family: 'dog', skull: [.085, .28, .12], snout: [.12, .3, -.1, .17, .13, .09], ear: [-.02, .27, .2, .02, .39, -.12, .09, .125, .02, 1, 0, 1], tail: { n: 6, sl: .072, r: [.08, .035], k: .08 },
  eye: DOT, mouth: [.4, -.14], nose: [.43, -.065, .048, .036], chin: .15, icon: [25, 36], word: 'Woof!' };
const BODY = {
  cat: CAT,
  pup: DOG,
  pug: { ...DOG, z: .25, legs: .78, long: .85, neck: .84, reach: .95, wide: 1.12, hip: .235, chest: .22, throat: [.2, .2], skull: [.09, .285, .12], snout: [.15, .19, -.1, .165, .15, .07], ear: [-.01, .25, .19, .07, .35, .03, .075, .06, .02, 1, 0, 1],
    tail: { n: 7, sl: .05, r: [.055, .02], k: .05, lock: [70, 330], back: .16, up: .16 }, eye: { look: 'dot', at: [.262, .165, .03], n: [.9, .42, .06], r: 1.32, shine: 1 }, mouth: [.35, -.19], nose: [.345, -.035, .042, .03], chin: .06, icon: [24, 36], top: 1.4, word: 'Snort!' },
  husky: { ...DOG, chest: .185, throat: [.18, .165], skull: [.075, .275, .12], snout: [.12, .32, -.1, .15, .105, .09], ear: [-.02, .175, .14, -.03, .225, .47, .115, .035, .05, 0, 1, -1], tail: { n: 10, sl: .07, r: [.08, .03], k: .06, lock: [88, 165], back: .15, up: .12 },
    eye: { look: 'ring', at: [.25, .135, .02], n: [.93, .36, .04], r: .74 }, nose: [.43, -.06, .046, .034], out: .03, icon: [27, 35], word: 'Awooo!' },
  corgi: { ...DOG, z: .22, legs: .46, long: 1.15, neck: .95, reach: 1, wide: 1.05, hip: .215, chest: .2, throat: [.18, .16], skull: [.075, .265, .12], snout: [.12, .3, -.1, .145, .1, .09], ear: [-.03, .18, .13, -.05, .3, .5, .125, .055, .05, 0, 1, -1],
    tail: { n: 1, sl: .06, r: [.1, -.02], k: .06, back: .16, up: .04 }, nose: [.405, -.06, .046, .034], out: .04, icon: [28, 33], top: 1.36, word: 'Yip!' },
  dalmatian: { ...DOG, hip: .185, chest: .175, skull: [.075, .26, .12], snout: [.12, .32, -.1, .155, .12, .09], ear: [-.05, .24, .19, -.06, .375, -.1, .08, .1, .02, 1, 0, 1], tail: { n: 9, sl: .068, r: [.055, .035], k: .06 }, nose: [.44, -.06, .048, .036], out: .02 },
  dachshund: { ...DOG, z: .2, legs: .42, long: 1.6, neck: .98, reach: 1.05, wide: .95, hip: .185, chest: .18, throat: [.16, .145], skull: [.055, .235, .12], snout: [.1, .4, -.07, .145, .085, .1], ear: [-.05, .2, .15, -.04, .315, -.17, .075, .1, .02, 1, 0, 1],
    tail: { n: 9, sl: .066, r: [.05, .034], k: .06, back: .15, up: .02 }, mouth: [.46, -.12], nose: [.485, -.045, .042, .032], chin: .2, out: .14, top: 1.3, view: .9, word: 'Arf!' },
  bunny: { ...CAT, family: 'bunny', skull: [.085, .28, .12], ear: [-.02, .12, .2, -.12, .19, .78, .085, .07, .06, -1, 0, -1], tail: { n: 1, sl: .072, r: [.11, -.02], k: .04 }, eye: DOT, icon: [33, 27], top: 1.72, word: 'Squeak!' },
  hamster: { ...CAT, family: 'hamster', z: .27, legs: .32, long: .6, neck: .64, reach: .8, wide: 1.15, limb: .72, swell: .4, hip: .3, chest: .27, belly: [-.35, .55, .62, 1], throat: [.27, .255], skull: [.1, .27, .14], snout: [.15, .21, -.07, .13, .1, .08], cheek: [.1, .2, -.1, .12],
    ear: [-.03, .2, .17, -.04, .275, .27, .07, .085, .03, 0, 1, -1], tail: { n: 1, sl: .05, r: [.05, .02], k: .05, back: .3, up: -.08 }, eye: { ...DOT, at: [.25, .15, .03], r: 1.12, shine: 1 }, nose: [.315, -.035, .026, .02], out: -.06, icon: [24, 36], top: 1.12, low: .9, hit: [.5, 1.05], word: 'Eek!' },
  bird: { ...CAT, family: 'bird', z: .31, legs: .5, long: .3, level: .3, tilt: .12, neck: .7, reach: .5, wide: .5, swell: .3, hip: .235, chest: .225, throat: [.21, .2], skull: [.03, .25, .12], beak: 1, ear: null, tail: { n: 4, sl: .085, r: [.1, .05], k: .05, lock: [-24, 0], back: .14, up: -.02 },
    belly: [.1, .5, .76, 0], eye: { look: 'dot', at: [.155, .178, .045], n: [.68, .72, .12], r: 1, shine: 1 }, mouth: null, out: -.08, icon: [24, 40], top: 1.3, low: .95, hit: [.5, 1.2], word: 'Tweet!' },
  gator: { ...CAT, family: 'gator', z: .18, legs: .42, long: 1.25, neck: .46, reach: 1, wide: 1.55, limb: .88, swell: .3, hip: .205, chest: .19, belly: [-.5, .5, .6, 1], throat: [.185, .175], skull: [.08, .165, .1], jaws: [.1, .54], arm: .16, lump: [.03, .115, .15, .08], ear: null, tail: { n: 12, sl: .085, r: [.155, .13], k: .1, lock: [-10, 10], back: .06, up: -.02 },
    eye: { look: 'slit', at: [.098, .122, .175], n: [.82, .36, .42], r: .66 }, mouth: null, out: .36, icon: [17, 40], top: .92, low: .72, hit: [.75, .85], view: .84, word: 'Chomp!' },
  gecko: { ...CAT, family: 'gecko', z: .16, legs: .4, long: 1.05, neck: .56, reach: .95, wide: 1.6, limb: .68, swell: .2, toes: 1, dots: 1, hip: .15, chest: .145, belly: [-.5, .5, .6, 1], throat: [.135, .145], skull: [.08, .18, .1], snout: [.1, .22, -.03, .155, .125, .08], lump: [.05, .15, .09, .1], ear: null, tail: { n: 11, sl: .076, r: [.1, .08], k: .06, lock: [-5, 22], back: .08, up: 0 },
    eye: { look: 'slit', at: [.118, .205, .12], n: [.66, .72, .22], r: .95 }, mouth: null, out: .08, icon: [22, 38], top: .95, low: .72, hit: [.62, .85], view: .92, word: 'Chirp!' },
  capybara: { ...CAT, family: 'capybara', z: .27, legs: .5, long: 1, neck: .74, reach: .95, wide: 1.08, limb: .8, swell: .3, hip: .265, chest: .235, throat: [.215, .2], skull: [.06, .205, .12], snout: [.1, .3, -.045, .19, .165, .12], ear: [-.07, .125, .15, -.1, .165, .235, .055, .05, .03, 0, 1, -1], tail: { n: 1, sl: .03, r: [.05, .02], k: .05, back: .24, up: -.06 },
    eye: { look: 'dot', at: [.16, .178, .075], n: [.72, .66, .16], r: .92, shine: 1 }, mouth: [.46, -.12], nose: [.455, -.005, .066, .036], out: .04, icon: [25, 35], top: 1.24, low: .92, hit: [.56, 1.15], view: .96, word: 'No rush.' },
  wombat: { ...CAT, family: 'wombat', z: .29, legs: .4, long: .82, neck: .68, reach: .8, wide: 1.18, limb: .92, swell: .4, hip: .3, chest: .27, throat: [.25, .24], skull: [.12, .235, .14], snout: [.12, .25, -.07, .175, .155, .1], ear: [-.03, .215, .13, -.04, .275, .25, .085, .06, .03, 0, 1, -1], tail: { n: 1, sl: .03, r: [.05, .02], k: .05, back: .3, up: -.08 },
    eye: { ...DOT, at: [.235, .155, .035], r: 1, shine: 1 }, nose: [.4, -.03, .095, .066], mouth: [.38, -.175], out: -.04, icon: [25, 36], top: 1.2, low: .95, hit: [.54, 1.1], word: 'Hrmf!' },
  frog: { ...CAT, family: 'frog', z: .22, legs: .42, long: .62, neck: .5, reach: .8, wide: 1.4, limb: .74, swell: .3, toes: 1, hip: .225, chest: .2, belly: [-.2, .5, .68, 2], throat: [.2, .2], skull: [.15, .2, .12], lump: [.02, .165, .175, .105], dots: 1, grin: [.07, .165, .285, -.045], ear: null, tail: { n: 1, sl: .01, r: [.06, 0], k: .04, back: .02, up: 0 },
    eye: { look: 'bar', at: [.1, .185, .2], n: [.86, .46, .2], r: .88 }, mouth: null, nostrils: [.205, .035, .06], out: .02, icon: [25, 36], top: 1.05, low: .82, hit: [.54, .95], view: .94, word: 'Ribbit!' },
  axolotl: { ...CAT, family: 'axolotl', z: .17, legs: .38, long: 1.12, neck: .54, reach: .9, wide: 1.5, limb: .62, swell: .2, toes: 1, hip: .16, chest: .155, belly: [-.5, .5, .6, 1], throat: [.145, .16], skull: [.15, .195, .12], snout: [.03, .11, -.03, .2, .185, .1], dots: 1, grin: [.12, .165, .22, -.065], ear: null, tail: { n: 9, sl: .08, r: [.115, .085], k: .06, lock: [2, 16], back: .08, up: .02 },
    eye: { ...DOT, at: [.19, .235, .045], n: [.8, .58, .1], r: .95, shine: 1 }, mouth: [.3, -.12], out: .06, icon: [22, 34], top: .98, low: .74, hit: [.62, .88], view: .92, word: 'Blub!' },
  yippee: { ...CAT, family: 'yippee', z: .25, legs: .6, long: .82, neck: 1.02, reach: .7, wide: .95, limb: .84, swell: .3, hip: .185, chest: .175, throat: [.15, .17], skull: [.13, .37, .1], point: 1, stands: 1, blank: 1, arm: .26, ear: null, tail: { n: 1, sl: .01, r: [.06, 0], k: .04, back: -.06, up: 0 },
    eye: { look: 'big', at: [.335, .19, .055], n: [.93, .36, .04], r: 1.8 }, mouth: [.385, -.12], line: 1, out: .1, over: .62, turn: 34, icon: [23, 27], top: 1.36, low: .95, hit: [.6, 1.3], cheer: 'cheer', word: 'Yippee!' },
};
// What the customizer offers for each kind. marks: its options, on: the ones it starts with, mark: colour of its markings, extra: one more colour, for a thing it wears or has.
const PLAIN = ['socks', 'chin', 'chest', 'tip', 'stripes'];
const KINDS = {
  cat:       { name: 'Cat', marks: [...PLAIN, 'points'] },
  pup:       { name: 'Puppy', marks: PLAIN },
  pug:       { name: 'Pug', marks: ['mask', 'wrinkles', 'tongue', 'bowtie', 'socks', 'chest'], on: ['mask', 'wrinkles'], extra: ['Bow tie colour', '#e5484d', 'bowtie'] },
  husky:     { name: 'Husky', marks: ['facemask', 'brows', 'odd', 'socks', 'chest', 'tip'], on: ['facemask', 'brows', 'socks', 'chest'] },
  corgi:     { name: 'Corgi', marks: ['blaze', 'pants', 'bandana', 'socks', 'chest'], on: ['blaze', 'pants', 'socks', 'chest'], extra: ['Bandana colour', '#3350e8', 'bandana'] },
  dalmatian: { name: 'Dalmatian', marks: ['spots', 'lots', 'patch', 'collar'], on: ['spots', 'patch', 'collar'], mark: '#26222a', extra: ['Collar colour', '#e5484d', 'collar'] },
  dachshund: { name: 'Dachshund', marks: ['tan', 'jumper', 'hat'], on: ['tan'], mark: '#c98443', extra: ['Jumper and hat colour', '#e5484d', 'jumper', 'hat'] },
  bunny:     { name: 'Bunny', marks: PLAIN },
  hamster:   { name: 'Hamster', marks: ['belly', 'backstripe', 'cheeks', 'blush', 'socks'], on: ['belly', 'cheeks', 'blush'] },
  bird:      { name: 'Bird', marks: ['belly', 'crest', 'wingbars', 'cheekdots'], on: ['belly', 'cheekdots'], mark: '#fdf6e3', extra: ['Wing colour', '#2f7fd6'] },
  gator:     { name: 'Alligator', marks: ['belly', 'teeth', 'ridges', 'bands', 'shades'], on: ['belly', 'teeth', 'ridges'], mark: '#e6e2a4', extra: ['Spike colour', '#3f7a3a', 'ridges'] },
  gecko:     { name: 'Gecko', marks: ['spots', 'bands', 'fat', 'smile', 'belly'], on: ['spots', 'bands', 'smile'], mark: '#7b4a26' },
  capybara:  { name: 'Capybara', marks: ['muzzle', 'orange', 'towel', 'blush', 'socks'], on: ['muzzle'], mark: '#74503a', extra: ['Towel colour', '#57b4ff', 'towel'] },
  wombat:    { name: 'Wombat', marks: ['muzzle', 'backstripe', 'blush', 'socks', 'helmet'], on: ['muzzle'], mark: '#c3b0a2', extra: ['Helmet colour', '#ffc93c', 'helmet'] },
  frog:      { name: 'Frog', marks: ['belly', 'smile', 'blush', 'spots', 'crown'], on: ['belly', 'smile', 'blush'], mark: '#eef3b8', extra: ['Crown colour', '#ffc93c', 'crown'] },
  axolotl:   { name: 'Axolotl', marks: ['smile', 'blush', 'belly', 'spots'], on: ['smile', 'blush'], mark: '#fdeef0', extra: ['Gill colour', '#ee6a8c'] },
  yippee:    { name: 'Yippee', marks: [], fixed: 1, secret: 1 },    // fixed: it comes as it is, so the customizer leaves it out. secret: not in the menu until you find it
};

// eye: the ring. pupil: inside it. lid: the stroke for closed, happy and dizzy eyes.
const COATS = {
  ink:    { name: 'Black cat',   kind: 'cat',   base: '#0f0d13', line: '#3b3645', eye: '#c4f26b', pupil: '#0f0d13', lid: '#c4f26b' },
  ginger: { name: 'Ginger cat',  kind: 'cat',   base: '#f28c33', line: '#c9651a', eye: '#fff2df', pupil: '#2c1a10', lid: '#2c1a10', stripe: '#cf681c' },
  latte:  { name: 'Siamese cat', kind: 'cat',   base: '#f2e2ca', line: '#cbb193', eye: '#57b4ff', pupil: '#17222e', lid: '#3a2a25', points: '#5a4038' },
  smoke:  null,   // Huey, made from LOOKS below
  biscuit:{ name: 'Puppy',       kind: 'pup',   base: '#d49a5f', line: '#a8713c', eye: '#2b1a12', pupil: '#2b1a12', lid: '#2b1a12', ears: '#7d4a28', nose: '#2b1a12' },
  pug: null, husky: null, corgi: null, dalmatian: null, dachshund: null,
  clover: { name: 'Bunny',       kind: 'bunny', base: '#b79a86', line: '#8f7463', eye: '#2a1c18', pupil: '#2a1c18', lid: '#2a1c18' },
  hamster: null, bird: null, gator: null, gecko: null, capybara: null, wombat: null, frog: null, axolotl: null,
  yippee: { name: 'Yippee',      kind: 'yippee', base: '#fbf9fb', line: '#17151c', eye: '#17151c', pupil: '#17151c', lid: '#17151c', outline: '#17151c' },   // drawn with a dark line around it
};
// A made-to-order coat: pick a fur and eye colour and some markings, and the rest is worked out.
// o: { name, kind, fur, eye, mark, extra, and any of the marks its kind has in KINDS }
function makeCoat(o) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = v => '#' + v.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  const toward = (h, to, k) => hex(rgb(h).map((v, i) => v + (to[i] - v) * k)), light = h => { const [r, g, b] = rgb(h); return (.3 * r + .59 * g + .11 * b) / 255; };
  const dark = light(o.fur) < .28, deep = [22, 18, 28], K = KINDS[o.kind], has = k => o[k] && K.marks.includes(k), mark = o.mark || K.mark || '#f1eeea', extra = K.extra && (o.extra || K.extra[1]), c = { name: o.name, kind: o.kind, base: o.fur, eye: o.eye };
  c.line = dark ? toward(o.fur, [255, 255, 255], .22) : toward(o.fur, deep, .3);
  c.pupil = dark ? toward(o.fur, [0, 0, 0], .3) : '#1d1f2a';
  c.lid = dark ? o.eye : '#1d1f2a';
  if (BODY[o.kind].eye.look === 'dot') c.pupil = c.lid = dark ? o.eye : '#2b1a12';
  if (BODY[o.kind].family === 'dog') c.nose = dark ? '#000000' : '#2b1a12';
  if (o.kind === 'hamster') c.nose = '#e58f93';
  if (o.kind === 'capybara' || o.kind === 'wombat') c.nose = dark ? '#000000' : '#33241f';
  if (o.kind === 'axolotl') c.gills = extra;
  if (o.kind === 'pup' || o.kind === 'dachshund') c.ears = dark ? toward(o.fur, [255, 255, 255], .14) : toward(o.fur, deep, .38);
  if (has('stripes') || has('backstripe')) c.stripe = dark ? toward(o.fur, [255, 255, 255], .2) : toward(o.fur, deep, .26);
  if (has('points')) c.points = dark ? toward(o.fur, [255, 255, 255], .16) : toward(o.fur, [58, 40, 36], .72);
  for (const k of ['socks', 'chin', 'chest', 'tip', 'facemask', 'brows', 'blaze', 'pants', 'spots', 'lots', 'patch', 'tan', 'belly', 'bands', 'muzzle']) if (has(k)) c[k] = mark;
  for (const k of ['bowtie', 'bandana', 'collar', 'jumper', 'hat', 'ridges', 'towel', 'helmet', 'crown']) if (has(k)) c[k] = extra;
  for (const k of ['wrinkles', 'tongue', 'cheeks', 'blush', 'wingbars', 'cheekdots', 'teeth', 'shades', 'fat', 'smile', 'backstripe', 'crest', 'orange']) if (has(k)) c[k] = 1;
  if (has('mask')) { c.mask = c.ears = dark ? '#0c0b0f' : '#2f272b'; c.nose = '#0b090b'; }
  if (o.kind === 'dalmatian' && has('spots')) c.ears = mark;
  if (has('tan')) c.socks = c.chest = mark;
  if (o.kind === 'bird') { c.wing = extra; c.beak = '#f39a2d'; }
  if (has('odd')) c.eye2 = light(o.eye) < .45 ? '#8fd3f5' : '#7a4a22';
  return c;
}
// Every animal as choices the customizer can show. Huey is real: grey, green eyes, white socks and a white chin.
const LOOKS = {
  ink:     { name: 'Black cat',   kind: 'cat',   fur: '#0f0d13', eye: '#c4f26b' },
  ginger:  { name: 'Ginger cat',  kind: 'cat',   fur: '#f28c33', eye: '#fff2df', stripes: 1 },
  latte:   { name: 'Siamese cat', kind: 'cat',   fur: '#f2e2ca', eye: '#57b4ff', points: 1 },
  smoke:   { name: 'Huey',        kind: 'cat',   fur: '#8a8f9b', eye: '#7ddc5c', socks: 1, chin: 1 },
  biscuit: { name: 'Puppy',       kind: 'pup',   fur: '#d49a5f', eye: '#2b1a12' },
  pug:     { name: 'Pug',         kind: 'pug',   fur: '#dfc09a', eye: '#1c1418' },
  husky:   { name: 'Husky',       kind: 'husky', fur: '#6f7787', eye: '#8fd3f5' },
  corgi:   { name: 'Corgi',       kind: 'corgi', fur: '#e39a4f', eye: '#2b1a12', bandana: 1 },
  dalmatian: { name: 'Dalmatian', kind: 'dalmatian', fur: '#f4f2ee', eye: '#26222a' },
  dachshund: { name: 'Dachshund', kind: 'dachshund', fur: '#6b3f28', eye: '#1c1210' },
  clover:  { name: 'Bunny',       kind: 'bunny', fur: '#b79a86', eye: '#2a1c18' },
  hamster: { name: 'Hamster',     kind: 'hamster', fur: '#e2a860', eye: '#1f1512' },
  bird:    { name: 'Bird',        kind: 'bird',  fur: '#57b4ff', eye: '#17151c' },
  gator:   { name: 'Alligator',   kind: 'gator', fur: '#6fae54', eye: '#ffd447' },
  gecko:   { name: 'Gecko',       kind: 'gecko', fur: '#f0c04e', eye: '#e8862e' },
  capybara: { name: 'Capybara',   kind: 'capybara', fur: '#b07d4f', eye: '#1f1512' },
  wombat:  { name: 'Wombat',      kind: 'wombat', fur: '#8d786c', eye: '#1f1614' },
  frog:    { name: 'Frog',        kind: 'frog',  fur: '#7cc35a', eye: '#ffd447' },
  axolotl: { name: 'Axolotl',     kind: 'axolotl', fur: '#f9bccb', eye: '#2b1c28' },
  yippee:  { name: 'Yippee',      kind: 'yippee', fur: '#fbf9fb', eye: '#17151c' },
};
for (const k in LOOKS) for (const m of KINDS[LOOKS[k].kind].on || []) LOOKS[k][m] ??= 1;
for (const k in COATS) COATS[k] ??= makeCoat(LOOKS[k]);
const STOCK = { ...COATS };
// Put someone's own animals, and their changes to ours, in place of the stock ones. list: [{ id, ...look }]
function useLooks(list) {
  for (const k in COATS) if (!STOCK[k]) delete COATS[k];
  Object.assign(COATS, STOCK);
  for (const o of list || []) COATS[o.id] = makeCoat(o);
}

/* ---------- poses ---------- */

const BASE = {
  hx: -.31, hz: .49, cx: .2, cz: .5,                  // hip, chest
  dx: .38, dy: 0, dz: .87, hy: 0, hp: 0, hr: 0,         // head position, yaw, pitch, roll
  ax: .27, ay: .14, az: 0, bx: .27, by: -.14, bz: 0,   // front right paw, front left paw
  mx: -.31, my: .15, mz: 0, nx: -.31, ny: -.15, nz: 0, // hind right paw, hind left paw
  ta: 62, tc: 55, ts: 0, tw: 0, sweep: 0,                       // tail: lift, curl, swing, wrap
  roll: 0, pit: 0, yaw: 0, lift: 0, shift: 0, sq: 1, br: 0, ear: 0, cheek: 0,
  eye: 1, happy: 0, dizzy: 0, mouth: 0, gx: 0, gy: 0,
  zzz: 0, star: 0, heart: 0, spin: 0, say: 0, buzz: 0,
  desk: 0, yarn: 0, pad: 0, bowl: 0,                    // things to do while waiting: laptop, ball of yarn, cushion, fish bowl,
  ball: 0, dirt: 0, bone: 0, fly: 0, carrot: 0, plant: 0, egg: 0,      // tennis ball, digging, bone, butterfly, carrot, seedling, painted egg
  donut: 0, snot: 0, moon: 0, snow: 0, notes: 0, disc: 0, hydrant: 0, soap: 0, bun: 0, links: 0, wheel: 0, seeds: 0, orb: 0,   // the rest are in zoo.js
  swing: 0, bath: 0, pond: 0, wren: 0, balloon: 0, duck: 0, gnat: 0, wall: 0, leaf: 0, lick: 0, party: 0, bouncer: 0, disco: 0, cake: 0,
  onsen: 0, perch: 0, melon: 0, burrow: 0, cubes: 0, grass: 0, lily: 0, croak: 0, banjo: 0, tank: 0, blow: 0, floaty: 0,
};
const KEYS = Object.keys(BASE), SHOWN = KEYS.slice(KEYS.indexOf('zzz'));   // SHOWN: everything drawn around the animal
const pose = (...p) => Object.assign({}, BASE, ...p);
const mix = (a, b, t, o = {}) => { for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
function keyed(t, ks) {
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1][0]) i++;
  const [t0, a] = ks[i], [t1, b] = ks[i + 1];
  return mix(a, b, ease(clamp((t - t0) / (t1 - t0), 0, 1)));
}

const STAND = pose();
const SIT = pose({ hx: -.15, hz: .25, cx: .07, cz: .5, dx: .17, dz: .91, ax: .16, ay: .075, bx: .16, by: -.075, mx: .06, my: .17, nx: .06, ny: -.17, ta: -38, tc: 44, sweep: -62, tw: 0 });
const LOAF = pose({ hx: -.25, hz: .22, cx: .16, cz: .23, dx: .33, dz: .56, ax: .36, ay: .12, bx: .36, by: -.12, mx: -.08, my: .22, nx: -.08, ny: -.22, ta: -20, tc: 20, ts: 25, tw: 105 });
const CURL = pose(LOAF, { dx: .36, dy: .06, dz: .33, hp: 8, hr: 10, hy: 14, eye: 0, tw: 150, ts: 40 });
const BOW = pose({ hz: .5, cx: .26, cz: .24, dx: .46, dz: .5, hp: -12, ax: .6, bx: .6, ta: 95, tc: -25, eye: 0 });
const REAR = pose({ hx: -.16, hz: .31, cx: -.04, cz: .68, dx: .07, dz: 1.03, ax: .24, az: 1.02, ay: .5, bx: .24, bz: 1.02, by: -.5, mx: -.06, nx: -.06, my: .18, ny: -.18, ta: -20, tc: 50 });
const BACK = pose({ roll: 180, lift: -.12, dx: .5, dz: .4, ax: .24, az: .06, bx: .3, bz: .12, mx: -.3, mz: .1, nx: -.26, nz: .04, ay: .17, by: -.17, my: .19, ny: -.19, ta: 10, tc: 0, ts: 15, tw: 85, dizzy: 1 });
const TUCK = pose({ hx: -.15, hz: .36, cx: .13, cz: .36, dx: .24, dz: .56, hp: 25, ax: .26, az: .16, bx: .26, bz: .16, mx: .02, mz: .08, nx: .02, nz: .08, ta: -60, tc: -60, happy: 1 });

const step = (p, k, x0, ph, amp, high) => { p[k + 'x'] = x0 - amp * cos(ph); p[k + 'z'] = max(0, sin(ph)) * high; };
const blink = (t, at, w = .035) => abs(t - at) < w ? abs(t - at) / w : 1;

function walkAt(t, from = STAND) {
  const p = pose(from), a = t * TAU;
  step(p, 'm', from.mx + .01, a, .16, .13); step(p, 'a', from.ax, a + PI * .55, .16, .13);
  step(p, 'n', from.nx + .01, a + PI, .16, .13); step(p, 'b', from.bx, a + PI * 1.55, .16, .13);
  p.hz += .015 * cos(2 * a); p.cz += .015 * cos(2 * a + 1); p.dz += .02 * cos(2 * a + .6);
  p.hr = 3 * sin(a); p.ts = 16 * sin(a); p.tw = 14 * sin(a - 1);
  return p;
}
function swipe(t, k) {
  const m = k === 'a' ? 1 : -1;
  const up = pose({ [k + 'x']: .36, [k + 'z']: .8, [k + 'y']: .74 * m, cz: .52, dz: .85, hr: -13 * m, cx: .15, roll: -7 * m });
  const hit = pose({ [k + 'x']: .9, [k + 'z']: .4, [k + 'y']: .36 * m, cz: .42, cx: .26, dx: .5, dz: .76, hr: 6 * m, hp: 10 });
  return keyed(t, [[0, STAND], [.34, up], [.54, hit], [.7, hit], [1, STAND]]);
}

// Where the butterfly is (side, height) and how far the seedling has come: the pose and the drawing both need to know.
const FLY = t => { const a = t * TAU; return [.66 * cos(a), .86 + .72 * sin(a) ** 2 + .05 * sin(a * 7)]; };
const GROW = t => ({ leaf: ease(clamp(t / .66, 0, 1)) * (t > .97 ? (1 - t) / .03 : 1), up: t > .97 ? (1 - t) / .03 : ease(clamp((t - .7) / .08, 0, 1)) });

// Each clip maps 0..1 to a pose. `n` is its frame count, `s` its length in seconds.
const CLIPS = {
  idle:    { name: 'Idle', n: 32, s: 3.6, loop: 1, f(t) { const a = t * TAU, p = pose(); p.br = .01 * sin(a); p.dz += .012 * sin(a - .5); p.ts = 18 * sin(a); p.tw = 26 * sin(a - .9); p.eye = min(blink(t, .3), blink(t, .8)); p.ear = max(0, sin(a * 4)) * (t > .55 && t < .7 ? 1 : 0); return p; } },
  walk:    { name: 'Walk', n: 16, s: .68, loop: 1, f: t => walkAt(t) },
  run:     { name: 'Run', n: 12, s: .42, loop: 1, f(t) { const a = t * TAU, p = pose({ dx: .5, dz: .74, ta: 18, tc: 25 }); step(p, 'a', .3, a, .3, .2); step(p, 'b', .3, a + .7, .3, .2); step(p, 'm', -.26, a + PI, .3, .2); step(p, 'n', -.26, a + PI + .6, .3, .2); p.lift = .07 * (1 + sin(a - .6)) / 2; p.hz += .05 * sin(a); p.cz -= .05 * sin(a); p.dz -= .03 * sin(a); p.tc = 25 + 22 * sin(a); return p; } },
  sit:     { name: 'Sit', n: 32, s: 4, loop: 1, f(t) { const a = t * TAU, p = pose(SIT); p.br = .012 * sin(a * 2); p.hy = 20 * sin(a); p.hr = 5 * sin(a + .6); p.tw = 16 * sin(a * 2); p.eye = min(blink(t, .22), blink(t, .72)); return p; } },
  loading: { name: 'Dots', n: 32, s: 3, loop: 1, wait: 1, fps: 12, f(t) { const a = t * TAU, p = pose(SIT, { spin: 1, hp: -14 }); p.hy = 14 * cos(a * 2); p.hr = 7 * sin(a * 2); p.gx = .8 * cos(a * 2); p.gy = -.8; p.tw = 12 * sin(a * 2); return p; } },
  // More ways to wait. `only` says which kinds of animal do it, `aim` is the way it likes to face, `fps` how often it needs drawing, `big` that it moves too much for someone who asked for less motion.
  typing:  { name: 'Laptop', n: 32, s: 2.4, loop: 1, wait: 1, fps: 20, aim: 44, f(t) {
    const p = pose(SIT, { desk: 1, cx: .12, cz: .47, dx: .27, dz: .85, hp: 16, gx: .5, gy: .6, ax: .47, bx: .47, ay: .09, by: -.09 }), on = t < .42 || t > .55 && t < .9, k = t * TAU * 8;
    p.az = .05 + (on ? .09 * max(0, sin(k)) : 0); p.bz = .05 + (on ? .09 * max(0, -sin(k)) : 0); p.dz += on ? .008 * sin(k) : 0;
    p.hr = 4 * sin(t * TAU); p.eye = blink(t, .48, .03); p.tw = 14 * sin(t * TAU); return p; } },
  yarn:    { name: 'Yarn ball', n: 32, s: 2.2, loop: 1, wait: 1, only: ['cat'], fps: 24, f(t) {
    const a = t * TAU, c = cos(a), p = pose(SIT, { yarn: 1, cx: .11, cz: .45, dx: .26, dz: .83, hp: 16 }), hitA = max(0, c) ** 5, hitB = max(0, -c) ** 5;
    p.ax += .24 * hitA; p.ay += .15 * hitA; p.az = .16 * hitA; p.bx += .24 * hitB; p.by -= .15 * hitB; p.bz = .16 * hitB;
    p.hy = 26 * c; p.hr = -7 * c; p.dy = .05 * c; p.gx = -.9 * c; p.gy = .8; p.tw = 24 * sin(a); return p; } },
  chase:   { name: 'Tail chase', n: 48, s: 4.2, loop: 1, wait: 1, big: 1, only: ['cat', 'dog'], fps: 30, f(t) {
    const go = .62, q = min(1, t / go), e = ease(clamp(min(q / .12, (1 - q) / .12), 0, 1)), run = pose({ dx: .24, dy: .2, dz: .7, hy: 62, hp: 14, cx: .16, ta: 14, tc: 14, ts: 48, tw: 50, gx: .6, gy: .5 });
    const p = mix(pose({ hr: 10 * sin((t - go) * 14), eye: blink(t, .82) }), run, t < go ? e : 0), w = walkAt(q * 6 % 1);
    if (t < go) for (const k of ['ax', 'az', 'bx', 'bz', 'mx', 'mz', 'nx', 'nz']) p[k] += (w[k] - BASE[k]) * e;
    p.yaw = 720 * ease(q); if (t >= go) { p.ts = 20 * sin(t * 30); p.dz -= .03; } return p; } },
  knead:   { name: 'Kneading', n: 32, s: 2, loop: 1, wait: 1, only: ['cat'], fps: 15, f(t) {
    const a = t * TAU, k = sin(a), p = pose(SIT, { pad: 1, cx: .12, cz: .42, dx: .24, dz: .79, hp: 8, happy: 1, ax: .37, bx: .37, ay: .13, by: -.13 });
    p.az = .13 + .07 * k; p.bz = .13 - .07 * k; p.hr = 7 * k; p.dy = .025 * k; p.roll = 1.6 * k; p.tw = 14 * sin(a); return p; } },
  fish:    { name: 'Fish bowl', n: 40, s: 3.6, loop: 1, wait: 1, only: ['cat'], fps: 15, aim: 38, f(t) {
    const a = t * TAU, tap = max(0, sin((t - .62) / .26 * PI)) * (t > .62 && t < .88 ? 1 : 0), p = pose(SIT, { bowl: 1, cx: .11, dx: .25, dz: .85, hp: 14 });
    p.gx = .3 + .6 * cos(a * 2); p.gy = .5 + .3 * sin(a * 2); p.hy = 6 * sin(a * 2); p.hp += 4 * sin(a * 2); p.az = .4 * tap; p.ax += .3 * tap; p.tw = 26 * sin(a); p.ear = max(0, sin(a * 2)) * .6; p.eye = blink(t, .5, .025); return p; } },
  // Puppies
  ball:    { name: 'Tennis ball', n: 32, s: 1.5, loop: 1, wait: 1, only: ['dog'], fps: 30, aim: 40, f(t) {
    const h = 1 - (2 * t - 1) ** 2, p = pose(SIT, { ball: 1, cx: .1, dx: .24 }), pop = max(0, 1 - abs(t - .5) / .14);
    p.hp = 20 - 34 * h; p.gx = .5; p.gy = .8 - 1.5 * h; p.dz += .03 * h + .05 * pop; p.dx += .05 * pop; p.mouth = pop > .3 ? .5 : 0; p.tw = 34 * sin(t * TAU * 3); return p; } },
  dig:     { name: 'Digging', n: 24, s: .9, loop: 1, wait: 1, only: ['dog'], fps: 30, aim: 34, f(t) {
    const a = t * TAU * 2, p = pose({ dirt: 1, hx: -.27, hz: .5, cx: .2, cz: .34, dx: .42, dz: .56, hp: 26, gx: .4, gy: .8, ta: 84, tc: 20 });
    p.ax = .46 + .15 * cos(a); p.az = .02 + .13 * max(0, sin(a)); p.bx = .46 - .15 * cos(a); p.bz = .02 + .13 * max(0, -sin(a)); p.ay = .1; p.by = -.1;
    p.hz += .012 * sin(a * 2); p.dz += .02 * sin(a * 2 + 1); p.hr = 4 * sin(a); p.ts = 30 * sin(a); return p; } },
  bone:    { name: 'Bone', n: 32, s: 2.4, loop: 1, wait: 1, only: ['dog'], fps: 15, f(t) {
    const a = t * TAU, g = sin(a * 4), p = pose(LOAF, { bone: 1, dx: .34, dz: .52, hp: 14, ax: .42, bx: .42, ay: .17, by: -.17, az: .05, bz: .05, tw: 40 });
    p.hr = 9 * sin(a) + 3 * g; p.hp += 5 * g; p.dz += .012 * g; p.happy = t > .5 ? 1 : 0; p.ts = 25 + 22 * sin(a * 3); return p; } },
  flutter: { name: 'Butterfly', n: 48, s: 4, loop: 1, wait: 1, only: ['dog'], fps: 24, f(t) {
    const [y, z] = FLY(t), p = pose(SIT, { fly: 1 }); p.hy = 34 * y; p.hp = -24 * (z - .95) - 4; p.hr = -8 * y; p.gx = -.9 * y; p.gy = -.9 * (z - .8); p.ear = max(0, sin(t * TAU * 3)) * .6; p.tw = 30 * sin(t * TAU * 4); return p; } },
  // Bunnies
  carrot:  { name: 'Carrot', n: 48, s: 4, loop: 1, wait: 1, only: ['bunny'], fps: 20, f(t) {
    const chew = sin(t * TAU * 9), eat = t < .86, up = eat ? min(1, t / .06) : 0, p = pose(SIT, { carrot: 1, cx: .05, dx: .18, ax: .16 + .16 * up, bx: .16 + .16 * up, az: .36 * up, bz: .36 * up, ay: .07, by: -.07, hp: 6 * up });
    p.dz += .012 * chew; p.hp += 2.5 * chew; p.happy = eat ? 0 : 1; p.eye = blink(t, .4); p.ear = max(0, chew) * .35; return p; } },
  hop:     { name: 'Hopping', n: 40, s: 2.4, loop: 1, wait: 1, big: 1, only: ['bunny'], fps: 30, f(t) {
    const q = t * 3 % 1, air = clamp((q - .22) / .6, 0, 1), up = 4 * air * (1 - air), p = pose({ dz: .84 }), low = q < .22 ? sin(q / .22 * PI) : q > .82 ? sin((q - .82) / .18 * PI) : 0;
    p.lift = .3 * up; p.sq = 1 - .13 * low; p.mx += .1 * up; p.nx += .1 * up; p.ax -= .06 * up; p.bx -= .06 * up; p.mz = p.nz = .06 * up; p.az = p.bz = .1 * up; p.ear = up; p.hp = -8 * up + 6 * low; p.yaw = t > 1 / 3 && t < 2 / 3 ? 360 * ease(air) : 0; p.happy = up > .25 ? 1 : 0; return p; } },
  plant:   { name: 'Growing a carrot', n: 48, s: 5, loop: 1, wait: 1, only: ['bunny'], fps: 15, aim: 40, f(t) {
    const g = GROW(t), p = pose(SIT, { plant: 1, cx: .1, dx: .24, dz: .87, hp: 18 - 14 * g.up, gx: .5, gy: .7 - .7 * g.up }); p.hr = 5 * sin(t * TAU * 2); p.happy = g.up > .5 ? 1 : 0; p.ear = g.up * abs(sin(t * 40)); p.dz += .03 * g.up; p.eye = blink(t, .3, .02); return p; } },
  egg:     { name: 'Painting an egg', n: 48, s: 5, loop: 1, wait: 1, only: ['bunny'], fps: 20, aim: 42, f(t) {
    const on = t < .8, k = on ? sin(t / .8 * TAU * 6) : 0, p = pose(SIT, { egg: 1, cx: .11, dx: .24, dz: .86, hp: 14, gx: .5, gy: .4, ax: .38, ay: .06 }); p.az = on ? .3 - .16 * (t / .8) + .035 * k : .02; p.ax = on ? .42 + .02 * k : .16; p.hr = 4 * k; p.hp -= on ? 0 : 8; p.happy = t > .84 ? 1 : 0; return p; } },
  lie:     { name: 'Lie down', n: 28, s: 1.9, f: t => keyed(t, [[0, STAND], [.28, SIT], [.6, LOAF], [.72, pose(LOAF, { eye: .4 })], [1, CURL]]) },
  sleep:   { name: 'Sleep', n: 32, s: 3.8, loop: 1, f(t) { const a = t * TAU, p = pose(CURL, { zzz: 1 }); p.br = .009 * (1 - cos(a)); return p; } },   // breathing and nothing else
  wake:    { name: 'Wake up', n: 40, s: 2.6, f: t => keyed(t, [[0, CURL], [.18, pose(LOAF, { eye: .3 })], [.28, pose(LOAF, { eye: 1, hr: 10 })], [.34, pose(LOAF, { eye: .1 })], [.4, pose(LOAF)], [.6, pose(BOW, { mouth: .9 })], [.76, pose(BOW)], [1, STAND]]) },
  pawL:    { name: 'Left paw', n: 16, s: .5, f: t => swipe(t, 'b') },
  pawR:    { name: 'Right paw', n: 16, s: .5, f: t => swipe(t, 'a') },
  both:    { name: 'Both paws', n: 20, s: .56, f: t => keyed(t, [[0, STAND], [.36, REAR], [.5, REAR], [.68, pose({ ax: .62, bx: .62, ay: .1, by: -.1, cz: .36, dx: .5, dz: .68, sq: .93, eye: .3 })], [1, STAND]]) },
  dizzy:   { name: 'Spin and fall', n: 48, s: 3.4, f(t) {
    const turn = pose({ dizzy: 1, ta: 20, dz: .79 });
    if (t < .36) { const p = mix(STAND, turn, ease(min(1, t / .1))); const q = t / .36; p.yaw = 720 * q * q * (1.6 - .6 * q); p.hr = 14 * sin(q * 12); p.dizzy = q > .3 ? 1 : 0; return p; }
    if (t < .88) { const p = keyed(t, [[.36, pose(turn, { yaw: 720 })], [.42, pose(turn, { yaw: 720, lift: .16, roll: 70 })], [.5, pose(BACK, { yaw: 720 })], [.53, pose(BACK, { yaw: 720, lift: -.07 })], [.57, pose(BACK, { yaw: 720 })], [.88, pose(BACK, { yaw: 720 })]]); const w = ease(clamp((t - .5) / .1, 0, 1)); p.star = w; p.dizzy = 1; for (const [k, o] of [['a', 0], ['b', 2], ['m', 4], ['n', 1]]) p[k + 'x'] += .05 * w * sin(t * 60 + o); return p; }
    return keyed(t, [[.88, pose(BACK, { yaw: 720 })], [.94, pose(LOAF, { yaw: 720, roll: 330, dizzy: 0 })], [1, pose({ yaw: 720, roll: 360 })]]);
  } },
  purr:    { name: 'Purr and turn', n: 40, s: 2.6, f(t) { const e = ease(min(1, min(t, 1 - t) / .12)), p = walkAt(t * 4 % 1); p.yaw = 360 * ease(t); p.happy = e > .5 ? 1 : 0; p.hr += 12 * e * sin(t * TAU * 2); p.ta = 62 + 30 * e; p.tc = 55 - 20 * e; p.heart = e; p.buzz = e; p.dx += .006 * sin(t * 260) * e; return p; } },
  stretch: { name: 'Stretch', n: 24, s: 2.4, f: t => keyed(t, [[0, STAND], [.3, BOW], [.5, pose(BOW, { mouth: 1, hp: -20 })], [.66, BOW], [1, STAND]]) },
  meow:    { name: 'Meow', n: 28, s: 1.1, f: t => keyed(t, [[0, STAND], [.14, pose({ dz: .76, hp: 8, sq: .97, eye: .6 })], [.3, pose({ dz: .87, hp: -20, mouth: 1, eye: .1, say: 1 })], [.7, pose({ dz: .86, hp: -18, mouth: .8, eye: .1, say: 1 })], [.86, pose({ say: 0 })], [1, STAND]]) },
  roll:    { name: 'Roll', n: 24, s: .7, f(t) { const p = keyed(t, [[0, STAND], [.18, TUCK], [.84, TUCK], [1, STAND]]); p.pit = 360 * ease(clamp((t - .06) / .86, 0, 1)); p.lift = .1 * sin(PI * t); return p; } },
  drag:    { name: 'Drag', n: 16, s: .7, loop: 1, hidden: 1, f(t) { const p = walkAt(t, pose({ cz: .33, dx: .44, dz: .62, hz: .5, hp: 14, ta: 80, tc: 15 })); p.bx = .66; p.bz = .16 + .04 * sin(t * TAU * 2); p.by = -.08; return p; } },
};
// The tail sweeps to whichever side of the screen is behind the animal.
const posed = (name, t, yaw) => { const p = CLIPS[name].f(t); if (cos(yaw * RAD) > .01) p.sweep *= -1; return p; };
// Ways to pass the time while an agent works, and where in "lie down" to begin: a sitting animal has no need to stand up first.
// The animals and the loading animations, for the app's menu.
const catalog = () => ({ animals: Object.keys(LOOKS).map(id => [id, LOOKS[id].name, LOOKS[id].kind]), secret: Object.keys(LOOKS).filter(id => KINDS[LOOKS[id].kind].secret), waits: Object.fromEntries(Object.keys(KINDS).map(k => [k, waitsFor(k).map(w => [w, CLIPS[w].name])])) });
const waitsFor = kind => Object.keys(CLIPS).filter(k => CLIPS[k].wait && (!CLIPS[k].only || CLIPS[k].only.includes(kind) || CLIPS[k].only.includes(BODY[kind].family)));
const lieFrom = clip => clip === 'sit' || CLIPS[clip].wait ? .28 : 0;
const frameTime = (clip, i) => clip.loop ? i / clip.n : i / (clip.n - 1);

/* ---------- smooth outline: a distance field on a small grid, traced into curves ---------- */

let full = new Float32Array(0), part = new Float32Array(0), next = new Int32Array(0);
function makeGrid(prims, c, m) {
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  for (const p of prims) {
    x0 = min(x0, p.a[0] - p.ra, p.b[0] - p.rb); x1 = max(x1, p.a[0] + p.ra, p.b[0] + p.rb);
    y0 = min(y0, p.a[1] - p.ra, p.b[1] - p.rb); y1 = max(y1, p.a[1] + p.ra, p.b[1] + p.rb);
  }
  x0 -= m; y0 -= m;
  const w = ceil((x1 + m - x0) / c) + 2, h = ceil((y1 + m - y0) / c) + 2, n = w * h;
  if (full.length < n) { full = new Float32Array(n); part = new Float32Array(n); next = new Int32Array(n * 2); }
  return { x0, y0, w, h, c, m };
}
function field(arr, g, prims) {
  const { x0, y0, w, h, c, m } = g;
  arr.fill(9, 0, w * h);
  for (const { a, b, ra, rb, k } of prims) {
    const e = m + k, dx = b[0] - a[0], dy = b[1] - a[1], q = 1 / (dx * dx + dy * dy + 1e-9), dr = rb - ra;
    const i0 = max(0, floor((min(a[0] - ra, b[0] - rb) - e - x0) / c)), i1 = min(w - 1, ceil((max(a[0] + ra, b[0] + rb) + e - x0) / c));
    const j0 = max(0, floor((min(a[1] - ra, b[1] - rb) - e - y0) / c)), j1 = min(h - 1, ceil((max(a[1] + ra, b[1] + rb) + e - y0) / c));
    for (let j = j0; j <= j1; j++) {
      const py = y0 + j * c - a[1];
      for (let i = i0, id = j * w + i0; i <= i1; i++, id++) {
        const px = x0 + i * c - a[0];
        let t = (px * dx + py * dy) * q; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = px - dx * t, ey = py - dy * t, d = sqrt(ex * ex + ey * ey) - ra - dr * t, o = arr[id];
        const s = k - abs(o - d);
        arr[id] = (o < d ? o : d) - (s > 0 ? s * s / k * .25 : 0);
      }
    }
  }
}
// Marching squares, with the inside always on the left, so each crossing leads to exactly one other.
const SEG = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];
function trace(arr, g, lv) {
  const { x0, y0, w, h, c } = g, starts = [], loops = [];
  next.fill(-1, 0, w * h * 2);
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const id = j * w + i;
    const s = SEG[(arr[id] < lv ? 1 : 0) | (arr[id + 1] < lv ? 2 : 0) | (arr[id + w + 1] < lv ? 4 : 0) | (arr[id + w] < lv ? 8 : 0)];
    for (let q = 0; q < s.length; q += 2) {
      const e = n => n === 0 ? id * 2 : n === 1 ? id * 2 + 3 : n === 2 ? (id + w) * 2 : id * 2 + 1;
      next[e(s[q])] = e(s[q + 1]); starts.push(e(s[q]));
    }
  }
  for (const s of starts) {
    if (next[s] < 0) continue;
    const loop = []; let e = s;
    while (e >= 0 && next[e] >= 0) {
      const id = e >> 1, i = id % w, j = floor(id / w), v = arr[id], u = arr[e & 1 ? id + w : id + 1], t = (lv - v) / (u - v || 1e-9);
      loop.push(e & 1 ? [x0 + i * c, y0 + (j + t) * c] : [x0 + (i + t) * c, y0 + j * c]);
      const n = next[e]; next[e] = -1; e = n;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}
function toPath(loops) {
  const p = new Path2D();
  for (const l of loops) {
    const n = l.length;
    p.moveTo((l[0][0] + l[n - 1][0]) / 2, (l[0][1] + l[n - 1][1]) / 2);
    for (let i = 0; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    p.closePath();
  }
  return p;
}

/* ---------- skeleton ---------- */

const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const flat = v => [v[0], v[1] * CY - v[2] * CZ];
const facing = n => n[1] * CZ + n[2] * CY;     // above 0 when a surface looks at the camera

// The same pose for a body with other proportions.
function fit(p, B) {
  if (!B.legs) return p;
  if (B.stands) { const q = clamp((p.cz - p.hz) * 5, 0, 1) * clamp((.64 - p.cz) * 9, 0, 1); if (q) p = { ...p, hz: p.hz + (.48 - p.hz) * q, hx: p.hx - .14 * q, mx: p.mx - .34 * q, nx: p.nx - .34 * q, my: p.my - .02 * q, ny: p.ny + .02 * q, ax: p.ax + .06 * q, bx: p.bx + .06 * q, ay: p.ay + .05 * q, by: p.by - .05 * q }; }   // never sits, it only ever stands there
  const o = { ...p }, hi = .35 + .65 * B.legs, up = v => B.z + max(0, v - .22) * B.legs + min(0, v - .22);
  o.hz = up(p.hz); o.cz = B.level ? o.hz + B.tilt + (p.cz - p.hz) * B.level : up(p.cz); o.hx = p.hx * B.long; o.cx = p.cx * B.long;
  o.dz = max(B.skull[1] + .02, o.cz + (p.dz - p.cz) * B.neck); o.dx = o.cx + (p.dx - p.cx) * B.reach;
  for (const k of 'abmn') { const at = k < 'c' ? 'cx' : 'hx'; o[k + 'x'] = o[at] + (p[k + 'x'] - p[at]) * (B.level ? .5 : .5 + .5 * hi); o[k + 'y'] = p[k + 'y'] * B.wide; o[k + 'z'] = p[k + 'z'] * hi; }
  if (B.toes) { const q = clamp((p.cz - p.hz) * 5, 0, 1); o.mx -= .2 * q; o.nx -= .2 * q; o.my += .05 * q; o.ny -= .05 * q; o.ax += .05 * q; o.bx += .05 * q; }   // sits with its hind feet out to the sides
  return o;
}
function skeleton(p0, yaw, coat) {
  const B = BODY[coat.kind], p = fit(p0, B), P = B.legs ? B.z + .135 * B.legs + .06 : .42, limb = B.limb || 1, bone = .235 * (B.legs ? .35 + .65 * B.legs : 1);
  const y = (yaw + p.yaw) * RAD, cy = cos(y), sy = sin(y), cr = cos(p.roll * RAD), sr = sin(p.roll * RAD), cp = cos(p.pit * RAD), sp = sin(p.pit * RAD);
  const dir = (a, b, c) => { const x = a * cp + c * sp, z = c * cp - a * sp, l = b * cr - z * sr; return [x * cy - l * sy, x * sy + l * cy, b * sr + z * cr]; };
  const pt = (a, b, c) => { const d = dir(a, b, c - P); d[0] -= sy * p.shift; d[1] += cy * p.shift; d[2] = (d[2] + P + p.lift) * p.sq; return d; };
  const hip = pt(p.hx, 0, p.hz), chest = pt(p.cx, 0, p.cz), H = pt(p.dx, p.dy, p.dz);

  const a = p.hy * RAD, b = p.hp * RAD, r = p.hr * RAD;
  const f = [cos(b) * cos(a), cos(b) * sin(a), -sin(b)], l0 = [-sin(a), cos(a), 0], u0 = cross(f, l0);
  const l = add(l0.map(v => v * cos(r)), u0, sin(r)), u = add(u0.map(v => v * cos(r)), l0, -sin(r));
  const F = dir(...f), L = dir(...l), U = dir(...u);
  const onHead = (x, s, v) => add(add(add(H, F, x), L, s), U, v);

  const leg = (k, tx, tz, bend, r0, side) => {
    const T = [tx, side * .13 * (B.legs ? .4 + .6 * B.wide : 1), tz], P = [p[k + 'x'], p[k + 'y'], p[k + 'z'] + .085 * limb];
    const d = hypot(P[0] - T[0], P[1] - T[1], P[2] - T[2]), h = sqrt(max(0, bone ** 2 - (d / 2) ** 2)) * (bend < 0 ? .35 : .6);
    const vx = P[0] - T[0], vz = P[2] - T[2], vl = hypot(vx, vz) || 1;
    const K = [(T[0] + P[0]) / 2 - vz / vl * h * bend, (T[1] + P[1]) / 2, (T[2] + P[2]) / 2 + vx / vl * h * bend];
    return { top: pt(...T), knee: pt(...K), ankle: pt(...P), toe: pt(P[0] + .07 * limb, P[1], P[2] - .005), out: pt(P[0] + .03, P[1] + side * (B.toes ? .1 : .075), P[2] - .01), in: pt(P[0] + .06, P[1] - side * (B.toes ? .085 : .06), P[2] - .01), r0: r0 * limb, limb };
  };
  const legs = [leg('a', p.cx + .03, p.cz - .06, -1, .105, 1), leg('b', p.cx + .03, p.cz - .06, -1, .105, -1), leg('m', p.hx - .01, p.hz - .04, 1, .14, 1), leg('n', p.hx - .01, p.hz - .04, 1, .14, -1)];

  const T = B.tail, tail = [], n = T.n, [lift, curl] = T.lock || [p.ta, p.tc], low = T.lock || B.legs ? T.r[0] * .7 : .07;
  let q = B.legs || T.lock ? [p.hx - T.back, 0, p.hz + T.up] : [p.hx - .13, 0, p.hz + .07 - max(0, .4 - p.hz) * 1.45];
  for (let i = 0; i <= n; i++) {
    const w = pt(...q); w[2] = max(w[2], low); tail.push(w);
    const el = (lift + curl * i / n) * RAD, az = (p.ts + (T.lock ? p.sweep * .5 : p.sweep) + p.tw * i / n) * RAD;
    q = add(q, [-cos(el) * cos(az), sin(az) * (T.lock ? max(.35, abs(cos(el))) : 1), sin(el) * cos(az)], T.sl);
  }

  const tw = p.ear * .07, e = B.ear;
  const ears = e ? [1, -1].map(s => ({ base: onHead(e[0], e[1] * s, e[2]), tip: onHead(e[3] + e[9] * tw, (e[4] + e[10] * tw) * s, e[5] + e[11] * tw), ra: e[6], rb: e[7] })) : [];
  return { B, coat, pt, at: (a, b, c) => pt(a + B.out, b, c), hipR: B.hip + clamp(.49 - p0.hz, 0, .24) * .29 * (B.swell ?? 1) + p.br, chestR: B.chest + p.br, wing: [p0.az, p0.bz], hip, chest, H, F, L, U, legs, tail, ears, onHead, side: dir(0, 1, 0), fore: dir(1, 0, 0), up: dir(0, 0, 1) };
}

// Reaching for a spot on the screen, (X, Y) from its feet. Gives the pose at full stretch, the way to face, and the hop it takes when its paw is too short.
const LUNGE = pose({ hz: .47, cx: .27, cz: .43, dx: .5, dz: .77, ta: 75 }), TIPTOE = pose({ hx: -.18, hz: .37, cx: .02, cz: .72, dx: .13, dz: 1.06, ax: .22, az: .46, ay: .1, bx: .22, bz: .46, by: -.1, mx: -.14, nx: -.14, my: .17, ny: -.17, ta: 15, tc: 60 });
function grab(coat, X, Y, paws) {
  const B = BODY[coat.kind], small = B.legs ? .35 + .65 * B.legs : 1, wide = B.legs ? B.wide : 1, near = .3;
  const high = clamp((near * CY - Y) / CZ, .06, 1.9), depth = clamp((Y + high * CZ) / CY, near, 1.4), yaw = B.beak ? 90 + clamp(-26 * X, -26, 26) : atan2(depth, X) / RAD;
  const e = ease(clamp((high - .5 * small) / .55, 0, 1)), p = mix(LUNGE, TIPTOE, e), lean = .14 * min(1, abs(X));
  p.cx += lean; p.dx += lean * 1.3; p.ear = .5; p.mouth = B.jaws ? .7 : 0; if (B.legs < .5 && B.long > 1) p.pit = -30 * e;
  if (B.beak) { const w = clamp((high - .45) / .9, .64, 1), k = X < 0 ? 'a' : 'b', s = X < 0 ? 1 : -1; for (const q of paws.length > 1 ? 'ab' : k) p[q + 'z'] = .16 + .7 * w; p.roll = -s * 14 * (1 - e); p.hr = -6 * s; }
  let S = skeleton(p, yaw, coat); p.lift = -min(S.legs[2].ankle[2], S.legs[3].ankle[2]) + .085 * (B.limb || 1);
  p.hp = -clamp(atan2(high - S.H[2], max(.3, hypot(X, depth) - .2)) / RAD * .6, -24, 34);
  if (!B.beak) {
    const o = fit(p, B), a = yaw * RAD, b = p.pit * RAD, P = B.legs ? B.z + .135 * B.legs + .06 : .42, x = X * cos(a) + depth * sin(a), l = depth * cos(a) - X * sin(a), z = high - P - p.lift, wideUp = e * max(0, sin(a)) ** 1.5, at = [x * cos(b) - z * sin(b), l, x * sin(b) + z * cos(b) + P];
    for (const k of paws) {
      const s = k === 'a' ? 1 : -1, from = [o.cx + .03, s * .13 * (B.legs ? .4 + .6 * wide : 1), o.cz - .06], to = [at[0], at[1] + s * ((paws.length > 1 ? .1 : .03) + .66 * wideUp), at[2]], far = hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1, v = lerp3(from, to, min(1, (max(.46, .74 * small) + (B.arm || B.chest - .17) + .24 * wideUp) / far));
      p[k + 'x'] += (v[0] - o[k + 'x']) / (B.legs ? .5 + .5 * small : 1); p[k + 'y'] = v[1] / wide; p[k + 'z'] = (v[2] - .085 * (B.limb || 1)) / small;
    }
  }
  S = skeleton(p, yaw, coat); const tips = [...paws].map(k => flat(B.beak ? wingAt(S, X < 0 ? 0 : 1).tip : lerp3(S.legs[k === 'a' ? 0 : 1].ankle, S.legs[k === 'a' ? 0 : 1].toe, .5))), n = tips.length, dx = X - tips.reduce((q, v) => q + v[0], 0) / n, dy = Y - tips.reduce((q, v) => q + v[1], 0) / n;
  return { p, yaw, paws, dx: clamp(dx, -1, 1), dy: clamp(dy, 0, .8), up: clamp(-dy / CZ, 0, 1) };
}
// ...and the whole movement: out fast, two pats, and back. Gives the pose and how far along the hop it is.
function reaching(t, g, calm) {
  const e = ease(clamp(t / .2, 0, 1)) * (1 - ease(clamp((t - .62) / .38, 0, 1))), hop = calm ? 0 : sin(PI * clamp(t / .66, 0, 1)) ** .6, tap = t > .26 && t < .62 ? abs(sin((t - .26) / .36 * TAU)) : 0, p = mix(STAND, g.p, e);
  for (const k of g.paws) p[k + 'z'] -= .09 * tap; p.lift += (g.up + .12 * abs(g.dx)) * hop; p.sq = 1 - .09 * max(0, 1 - abs(t - .7) / .08) * min(1, g.up * 3); return { p, hop };
}

const wingAt = (S, i) => {                         // wings: folded along the back, or as high as a paw would be
  const w = clamp((S.wing[i] - .16) / .7, 0, 1), side = i % 2 ? -1 : 1;
  return { root: add(add(S.chest, S.side, .15 * side), S.up, .02), tip: lerp3(add(add(add(S.hip, S.fore, -.24), S.side, .2 * side), S.up, -.06), add(add(add(S.chest, S.fore, -.08), S.side, .66 * side), S.up, .08 + .5 * w), min(1, w * 1.6)) };
};
function prim(a, b, ra, rb, k) { return { a: flat(a), b: flat(b), ra, rb, k, a3: a, b3: b }; }

function bodyGroups(p, S, coat) {
  const order = v => v[1] + .2 * v[2], out = [];
  const B = S.B, T = B.tail, along = k => lerp3(S.hip, S.chest, k), spike = (v, r) => prim(v, add(v, S.up, r * 1.9), r, r * .3, .02);
  const torso = [prim(S.hip, S.chest, S.hipR, S.chestR, .1), prim(S.chest, S.H, ...B.throat, .16)], spikes = [];
  if (B.toes) { const q = clamp((S.chest[2] - S.hip[2]) * 14, 0, 1) * (S.up[2] > .5 ? 1 : 0); if (q) torso.push(prim(add(S.chest, S.up, -.1), add(S.hip, S.up, -.04), .13 * q, .12 * q, .05), prim(S.legs[0].ankle, S.legs[1].ankle, .06 * q, .06 * q, .03)); }   // it sits on its belly
  if (coat.ridges) for (const k of [0, .36, .72]) spikes.push(spike(add(along(k), S.up, S.hipR * .86), .058));
  out.push({ id: 'torso', at: order(along(.5)), prims: [...torso, ...spikes], spikes });
  S.legs.forEach((g, i) => {
    const at = order(lerp3(g.top, g.ankle, .65)), k = g.limb, side = i % 2 ? -1 : 1;
    if (B.beak && i < 2) {
      const { root, tip } = wingAt(S, i);
      return out.push({ id: 'wing', fill: coat.wing, at: order(lerp3(root, tip, .5)) + .06, anchor: flat(root), quiet: .05, prims: [prim(root, lerp3(root, tip, .5), .1, .135, .04), prim(lerp3(root, tip, .5), tip, .135, .05, .04)] });
    }
    if (B.beak) return out.push({ id: 'foot', fill: coat.beak, at, prims: [prim(g.knee, g.ankle, .034, .032, .01), ...[g.toe, g.out, g.in].map(v => prim(g.ankle, v, .032, .028, .01))] });
    const p = [prim(g.top, g.knee, g.r0, .086 * k, .12 * k), prim(g.knee, g.ankle, .086 * k, .076 * k, .06), prim(g.ankle, g.toe, .078 * k, .07 * k, .07 * k)];
    if (B.toes) p.push(prim(g.ankle, g.out, .034, .036, .01), prim(g.ankle, g.in, .034, .036, .01));
    out.push({ id: 'leg', leg: g, front: i < 2, at, anchor: flat(g.top), quiet: g.r0 * 1.55, prims: p });
  });
  const t = S.tail, tp = [], ts = [], r = j => T.r[0] - T.r[1] * j / t.length + (coat.fat ? .062 * sin(PI * min(1, j / T.n * 1.15)) : 0);
  for (let i = 0; i < t.length - 1; i++) tp.push(prim(t[i], t[i + 1], r(i), r(i + 1), i ? .004 : T.k));
  if (coat.ridges) for (const i of [1, 3, 5, 7]) ts.push(spike(add(t[i], S.up, r(i) * .8), .055 - .004 * i));
  out.push({ id: 'tail', at: order(t[min(t.length - 1, 4)]) - .02, anchor: flat(t[0]), quiet: T.r[0] > .09 ? T.r[0] * 1.7 : .16, prims: [...tp, ...ts], links: tp, spikes: ts });
  const headAt = order(S.H) + .08;
  if (coat.collar || coat.bandana || coat.bowtie) out.push({ id: 'neck', prims: [], at: S.F[1] > -.1 ? headAt - .002 : max(order(along(.5)), order(S.chest)) + .02 });
  out.push(...headGroups(p, S, coat, headAt));
  return out;
}
function headGroups(p, S, coat, at = 0) {
  const B = S.B, on = S.onHead, [w, r, k] = B.skull, h = [prim(on(0, -w, 0), on(0, w, 0), r, r, k)], n = B.snout, out = [], ahead = S.F[1] > -.1 ? .01 : -.01;
  if (n) h.push(prim(on(n[0], 0, n[2]), on(n[1], 0, n[2]), n[3], n[4], n[5]));
  if (B.lump) for (const s of [1, -1]) { const [x, y, z, q] = B.lump, v = on(x, y * s, z); h.push(prim(v, v, q, q, .03)); }
  if (B.point) h.push(prim(on(-.01, 0, .05), on(-.01, 0, .05), .385, .385, .1));
  if (B.point) for (const s of [1, -1]) { const q = clamp(.5 - s * S.F[0] * 2.5, 0, 1); if (q) h.push(prim(on(.02, .3 * s, -.1), on(.05, (.38 + .17 * q) * s, -.12), .14, .02, .05)); }   // the point on the side of its head, always on the side it faces
  if (B.cheek) for (const s of [1, -1]) { const [x, y, z, q] = B.cheek, f = (coat.cheeks ? .035 : 0) + p.cheek * .07, v = on(x, (y + f * .6) * s, z - f * .2); h.push(prim(v, v, q + f, q + f, .06)); }
  if (B.jaws) {
    const [a, b] = B.jaws, m = p.mouth * .62, l = b - a - .03;
    h.push(prim(on(a, 0, -.02), on(b, 0, -.035), .135, .098, .06), prim(on(b, .045, .035), on(b, -.045, .035), .05, .05, .03), prim(on(a, 0, -.075), on(a + l * cos(m), 0, -.085 - l * sin(m)), .105, .075, .02));
    if (p.mouth > .1) out.push({ id: 'gape', fill: '#e8536b', at: at - .005, prims: [prim(on(a, 0, -.05), on(a + l * .8 * cos(m / 2), 0, -.06 - l * .8 * sin(m / 2)), .1, .05 + .05 * p.mouth, .01)] });
  }
  if (coat.crest) for (const [x, z, y, u] of [[.02, .2, -.05, .47], [-.06, .2, -.2, .42], [-.13, .15, -.32, .3]]) h.push(prim(on(x, 0, z), on(y, 0, u), .06, .026, .03));
  for (const e of S.ears) h.push(prim(e.base, e.tip, e.ra, e.rb, B.ear[8]));
  out.push({ id: 'head', at, prims: h });
  if (B.beak) { const m = p.mouth * .1; out.push({ id: 'beak', fill: coat.beak, at: at + ahead, prims: [prim(on(.22, 0, -.045 + m * .3), on(.37, 0, -.08 + m * .8), .064, .02, .01), prim(on(.22, 0, -.07 - m * .4), on(.33, 0, -.1 - m), .052, .022, .01)] }); }
  if (coat.gills) {                                // three feathery ones on each side
    const g = [1, -1].map(s => [[.13, .36, .3], [.05, .47, .14], [-.05, .45, -.05]].map(([z, y, h]) => [on(-.07, .27 * s, z), on(-.16 - p.ear * .06, (y + .03 * p.ear) * s, h + .06 * p.ear)]));
    g.forEach((v, i) => out.push({ id: 'gill', fill: coat.gills, at: at - .02 + (S.L[1] * (i ? -1 : 1) > .35 ? .03 : 0), stalks: v, prims: v.map(([a, b]) => prim(a, b, .035, .058, .012)) }));
  }
  const worn = at + .012 + (S.U[2] > .3 ? .6 * max(0, -S.F[1]) : 0);   // from behind, what it wears on its head is in front of its neck
  if (coat.orange) out.push({ id: 'orange', fill: '#f79a2b', at: worn, prims: [prim(on(-.04, 0, .3), on(-.04, 0, .3), .125, .125, .01)] }, { id: 'leaf', fill: '#4f9f4a', at: worn + .001, prims: [prim(on(-.04, .01, .43), on(-.04, .1, .47), .022, .038, .01)] });
  if (coat.towel) out.push({ id: 'towel', fill: coat.towel, at: worn, prims: [.03, -.05, -.13].map(x => prim(on(x, -.1, .2), on(x, .1, .2), .05, .05, .03)) });
  if (coat.helmet) out.push({ id: 'helmet', fill: coat.helmet, at: worn, prims: [prim(on(-.07, -.05, .2), on(-.07, .05, .2), .18, .18, .04), prim(on(.08, -.1, .2), on(.08, .1, .2), .042, .042, .03)] }, { id: 'lamp', fill: '#fff3b8', at: worn + (S.F[1] > -.1 ? .001 : -.001), prims: [prim(on(.08, 0, .31), on(.1, 0, .31), .058, .058, .01)] });
  if (coat.crown) out.push({ id: 'crown', fill: coat.crown, at: worn, prims: [prim(on(-.07, -.06, .23), on(-.07, .06, .23), .042, .042, .01), ...[-1, 0, 1].map(k => prim(on(-.07, .065 * k, .25), on(-.07, .09 * k, .35 + (k ? 0 : .03)), .038, .016, .008))] });
  if (coat.hat) out.push({ id: 'hat', fill: coat.hat, at: worn, prims: [prim(on(-.05, -.07, .15), on(-.05, .07, .15), .165, .165, .05), prim(on(-.05, 0, .2), on(-.07, 0, .3), .14, .09, .05)] }, { id: 'bobble', fill: '#fff6e6', at: worn + .001, prims: [prim(on(-.08, 0, .41), on(-.08, 0, .41), .075, .075, .01)] });
  return out;
}

/* ---------- drawing ---------- */

function blob(c, a, b, ra, rb, fill) {
  c.fillStyle = fill;
  for (const [q, r] of [[a, ra], [b, rb]]) { c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); }
  const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  c.beginPath(); c.moveTo(a[0] + nx * ra, a[1] + ny * ra); c.lineTo(b[0] + nx * rb, b[1] + ny * rb); c.lineTo(b[0] - nx * rb, b[1] - ny * rb); c.lineTo(a[0] - nx * ra, a[1] - ny * ra); c.fill();
}
// Draws in the plane that touches the surface at `pos`, so decals foreshorten as the animal turns.
function decal(c, pos, n, S, fn, least = .04) {
  if (facing(n) < least) return;
  const top = abs(dot(S.U, n)) > .92 ? S.F : S.U, t2 = unit(add(top, n, -dot(top, n))), t1 = cross(t2, n), q = flat(pos), a = flat(t1), b = flat(t2);
  c.save(); c.transform(a[0], a[1], -b[0], -b[1], q[0], q[1]); fn(c); c.restore();
}
const oval = (c, x, y, rx, ry, fill) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); };
// A line across a rounded surface: only the part that looks at the camera is drawn.
function band(c, pts, w, col) {
  c.beginPath(); let on = false;
  for (const [v, n] of pts) { if (facing(n) < -.06) { on = false; continue; } const q = flat(v); on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; }
  c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke();
}
const arcPts = (at, e1, e2, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, d = add(e1.map(v => v * cos(a)), e2, sin(a)); return [add(at, d, r), d]; });

function headMarks(c, S, coat) {
  const { B, onHead: at, F, L, U } = S, N = (a, b, d) => unit(add(add(F.map(v => v * a), L, b), U, d)), seen = (n, k = 2.4) => clamp(facing(n) * k + .1, 0, 1);
  const patch = (a, b, ra, rb, n, col) => { const w = seen(N(...n)); if (w) blob(c, flat(at(...a)), flat(at(...b)), ra * w, rb * w, col); };
  const dab = (x, y, z, n, rx, ry, col) => decal(c, at(x, y, z), N(...n), S, k => oval(k, 0, 0, rx, ry, col), .02);
  if (coat.facemask) {                             // white from the brow down, leaving a dark cap
    for (const s of [1, -1]) patch([.13, .13 * s, -.08], [.02, .1 * s, -.2], .12, .13, [.7, .6 * s, -.15], coat.facemask);
    patch([.34, 0, -.1], [.1, 0, -.18], .13, .2, [.95, 0, -.2], coat.facemask); patch([.27, 0, 0], [.25, 0, .07], .06, .035, [.95, 0, .1], coat.facemask);
  }
  if (coat.mask) { patch([.3, 0, -.09], [.14, 0, -.15], .175, .15, [.95, 0, -.1], coat.mask); for (const s of [1, -1]) dab(.26, .165 * s, .03, [.9, .42 * s, .06], .095, .1, coat.mask); }
  if (coat.blaze) { patch([.36, 0, -.1], [.14, 0, -.17], .125, .16, [.95, 0, -.15], coat.blaze); patch([.29, 0, -.02], [.17, 0, .22], .06, .036, [.9, 0, .35], coat.blaze); }
  if (coat.tan) { patch([.44, 0, -.1], [.2, 0, -.15], .1, .13, [.9, 0, -.3], coat.tan); for (const s of [1, -1]) dab(.2, .09 * s, .135, [.8, .3 * s, .5], .036, .028, coat.tan); }
  if (coat.brows) for (const s of [1, -1]) dab(.225, .11 * s, .145, [.8, .35 * s, .45], .04, .03, coat.brows);
  if (coat.patch) dab(.25, -.155, .03, [.9, -.42, .06], .115, .125, coat.patch);
  if (coat.muzzle) patch([.36, 0, -.02], [.3, 0, -.13], .15, .15, [.95, 0, -.1], coat.muzzle);
  if (coat.spots && !B.dots) for (const [x, y, z, q] of [[.1, .06, .24, .042], [.2, .15, .15, .03], [-.12, -.1, .22, .05], [-.2, .12, .1, .05], ...(coat.lots ? [[.02, -.16, .2, .04], [.12, .23, -.08, .035], [-.24, -.1, -.02, .045], [.2, -.02, .17, .026], [.3, .1, -.1, .02]] : [])]) dab(x, y, z, [x, y, z], q, q, coat.spots);
  if (coat.points || coat.ears) for (const e of S.ears) blob(c, flat(lerp3(e.base, e.tip, coat.points ? .34 : 0)), flat(e.tip), coat.points ? .1 : e.ra + .004, e.rb + .01, coat.points || coat.ears);
  if (coat.chin) {                                 // follows the jaw: the head's own outline cuts it off below
    const k = B.chin || 0, w = seen(N(.93, 0, -.36)), a = flat(at(.24 + k, 0, -.115)), b = flat(at(.17 + k, 0, -.235));
    if (w) blob(c, a, b, .05 * w, .105 * w, coat.chin);
  }
  if (B.family === 'hamster') {
    if (coat.belly) patch([.24, 0, -.12], [.1, 0, -.2], .13, .2, [.95, 0, -.25], coat.belly);
    if (coat.belly) for (const s of [1, -1]) patch([.16, .2 * s, -.13], [.1, .22 * s, -.17], .1, .1, [.7, .65 * s, -.2], coat.belly);
    for (const e of S.ears) blob(c, flat(lerp3(e.base, e.tip, .7)), flat(e.tip), .03, .045, '#eeb0a6');
  }
  if (coat.backstripe) band(c, Array.from({ length: 9 }, (_, i) => { const a = (.5 + i * .3); return [at(.27 * cos(a), 0, .27 * sin(a)), N(cos(a), 0, sin(a))]; }), .06, coat.stripe);
  else if (coat.stripe) for (const s of [-.09, 0, .09]) band(c, [.75, .95, 1.15].map(a => [at(.28 * cos(a), s, .28 * sin(a)), N(cos(a), s * 1.5, sin(a))]), .036, coat.stripe);
  if (coat.wrinkles) for (const [z, w] of [[.135, .1], [.19, .07]]) band(c, [-1, -.5, 0, .5, 1].map(k => [at(.25 - (z - .135) * .8, k * w, z - .022 * abs(k)), N(.8, k * .3, .5)]), .02, coat.line);
  if (coat.spots && B.dots) for (const [x, y, z, q] of [[0, 0, .18, .034], [.1, .06, .14, .024], [.1, -.06, .14, .024], [-.1, .1, .13, .032], [-.1, -.1, .13, .032], [.2, 0, .1, .02]]) dab(x, y, z, [x * .5, y, z], q, q, coat.spots);
  if (coat.belly && B.jaws) { const w = clamp(facing(F) * 2 + 1, 0, 1), m = flat(at(B.jaws[1] - .08, 0, -.185)), t = flat(at(.05, 0, -.215)); if (w) blob(c, m, t, .066 * w, .1 * w, coat.belly); }
}
function face(c, p, S, coat) {
  const { B, onHead: at, F, L, U } = S, N = (a, b, d) => unit(add(add(F.map(v => v * a), L, b), U, d));
  const E = B.eye, [ex, ey, ez] = E.at, [na, nb, nd] = E.n, cool = coat.shades;
  if (coat.blush) for (const s of [1, -1]) decal(c, at(.2, .235 * s, -.07), N(.72, .7 * s, -.05), S, k => oval(k, 0, 0, .05, .036, '#f59a94'), .05);
  if (coat.cheekdots) for (const s of [1, -1]) decal(c, at(.17, .185 * s, -.075), N(.65, .75 * s, -.1), S, k => oval(k, 0, 0, .046, .042, '#f58a5c'), .05);
  if (cool) {
    const lens = s => at(ex + .02, ey * 1.04 * s, ez), a = flat(lens(1)), b = flat(lens(-1));
    if (facing(F) > -.2) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = .03; c.lineCap = 'round'; c.strokeStyle = '#17151c'; c.stroke(); }
    for (const s of [1, -1]) decal(c, lens(s), N(na, nb * .6 * s, .1), S, k => { k.beginPath(); k.roundRect(-.095, -.062, .19, .125, .05); k.fillStyle = '#17151c'; k.fill(); k.beginPath(); k.moveTo(-.05, .02); k.lineTo(-.005, -.03); k.lineWidth = .018; k.lineCap = 'round'; k.strokeStyle = 'rgba(255,255,255,.7)'; k.stroke(); }, -.1);
  } else if (B.blank && p.eye < .2) {                 // asleep: two level lines, so it doesn't look cross
    const a = flat(at(ex, ey, ez)), b = flat(at(ex, -ey, ez)), n = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / n, y = (b[1] - a[1]) / n;
    for (const [v, s] of [[a, 1], [b, -1]]) { const w = .1 * facing(N(na, nb * s, nd)); if (w > .01) { c.beginPath(); c.moveTo(v[0] - x * w, v[1] - y * w); c.lineTo(v[0] + x * w, v[1] + y * w); c.lineWidth = .04; c.lineCap = 'round'; c.strokeStyle = coat.lid; c.stroke(); } }
  } else for (const s of [1, -1]) decal(c, at(ex, ey * s, ez), N(na, nb * s, nd), S, k => {
    k.translate(p.gx * .026 * E.r, p.gy * .022 * E.r); k.scale(E.r, E.r);
    const dark = coat.mask || coat.patch && s < 0, lid = dark ? '#cbb7a0' : coat.lid, iris = s < 0 && coat.eye2 || coat.eye;
    k.lineCap = 'round'; k.strokeStyle = lid; k.lineWidth = .026;
    if (p.dizzy > .5) { k.beginPath(); for (const m of [1, -1]) { k.moveTo(-.045, -.045 * m); k.lineTo(.045, .045 * m); } k.stroke(); return; }
    if (p.happy > .5) { k.beginPath(); k.arc(0, .03, .06, PI * 1.12, PI * 1.88); k.stroke(); return; }
    if (p.eye < .2) { k.beginPath(); k.arc(0, -.025, .06, PI * .14, PI * .86); k.stroke(); return; }
    if (E.look === 'big') { oval(k, 0, 0, .066, .083 * p.eye, coat.eye); oval(k, -.016, -.036 * p.eye, .023, .025 * p.eye, '#fff'); oval(k, .022, .03 * p.eye, .009, .01 * p.eye, 'rgba(255,255,255,.75)'); return; }
    if (E.look === 'dot') { oval(k, 0, 0, .052, .058 * p.eye, coat.eye); if (E.shine || coat.patch) oval(k, .017, -.02 * p.eye, .015, .015 * p.eye, '#fff'); return; }
    if (E.look === 'bar') { oval(k, 0, 0, .088, .09 * p.eye, iris); oval(k, 0, 0, .058, max(.008, .034 * p.eye), coat.pupil); return; }
    oval(k, 0, 0, .086, .09 * p.eye, iris);
    if (E.look === 'slit') oval(k, 0, 0, .024, max(.008, .074 * p.eye), coat.pupil); else oval(k, 0, 0, .061, max(.008, .09 * p.eye - .025), coat.pupil);
  }, .02);
  if (coat.tongue && p.mouth <= .12) decal(c, at(B.mouth[0], 0, B.mouth[1]), N(1, 0, -.2), S, k => { k.beginPath(); k.roundRect(-.038, -.015, .076, .105, [.01, .01, .038, .038]); k.fillStyle = '#f07f90'; k.fill(); }, .05);
  if (p.mouth > .12 && B.mouth) decal(c, at(B.mouth[0], 0, B.mouth[1]), N(1, 0, -.3), S, k => oval(k, 0, .01, .036 + .012 * p.mouth, .02 + .045 * p.mouth, '#e8536b'), .1);
  if (B.line && p.mouth <= .12) decal(c, at(B.mouth[0], 0, B.mouth[1]), N(1, 0, -.2), S, k => { k.beginPath(); k.moveTo(-.045, 0); k.lineTo(.045, 0); k.lineCap = 'round'; k.lineWidth = .034; k.strokeStyle = coat.line; k.stroke(); }, .05);
  if (coat.nose && B.nose) decal(c, at(B.nose[0], 0, B.nose[1]), N(1, 0, .1), S, k => oval(k, 0, 0, B.nose[2], B.nose[3], coat.nose), -.16);
  if (coat.smile) { const [x, rx, ry, z] = B.grin || [.19, .155, .15, -.055]; band(c, Array.from({ length: 11 }, (_, i) => { const a = -1.5 + i * .3, d = [cos(a), sin(a)]; return [at(x + rx * d[0], ry * d[1], z + .04 * a * a / 2.2), N(d[0], d[1], -.1)]; }), .018, coat.line); }
  if (B.nostrils) for (const s of [1, -1]) { const [x, y, z] = B.nostrils; decal(c, at(x, y * s, z), N(.9, .2 * s, .3), S, k => oval(k, 0, 0, .012, .01, coat.line), .05); }
  if (B.jaws) {
    const [a, b] = B.jaws, side = k => [1, -1].forEach(s => k(s, N(.12, s, -.05)));
    side((s, n) => { if (p.mouth < .1 && facing(n) > .22) band(c, [[a - .06, .125, -.02], [a + .06, .125, -.075], [b - .14, .108, -.095], [b + .02, .08, -.09]].map(([x, y, z]) => [at(x, y * s, z), n]), .018, coat.line); });
    if (coat.teeth) { side((s, n) => { for (let i = 0; i < 5; i++) decal(c, at(a + .09 + i * .082, (.124 - i * .008) * s, -.09), n, S, k => { k.beginPath(); k.moveTo(-.021, -.012); k.lineTo(.021, -.012); k.lineTo(0, .042); k.closePath(); k.fillStyle = '#fff'; k.fill(); }, .1); });
      for (const y of [-.055, 0, .055]) decal(c, at(b + .095, y, -.08), N(1, 0, 0), S, k => { k.beginPath(); k.moveTo(-.02, -.01); k.lineTo(.02, -.01); k.lineTo(0, .04); k.closePath(); k.fillStyle = '#fff'; k.fill(); }, .1); }
    for (const s of [1, -1]) decal(c, at(b + .07, .042 * s, .045), N(.8, .1 * s, .5), S, k => oval(k, 0, 0, .014, .011, coat.line), .05);
  }
}
const pants = (c, S, coat) => { const n = unit(add(S.fore.map(v => -v), S.up, -.3)), w = clamp(facing(n) * 1.3 + .62, 0, 1), m = flat(add(S.hip, n, .15)); if (w) blob(c, [m[0], m[1] - .03], [m[0], m[1] + .1], .19 * w, .2 * w, coat.pants); };
// Markings and clothes on the body. The caller has already cut the drawing to the part's own outline.
function bodyMarks(c, S, coat) {
  const { B } = S, along = k => lerp3(S.hip, S.chest, k), ring = a => unit(add(S.side.map(v => v * cos(a)), S.up, sin(a))), R = k => S.hipR + (S.chestR - S.hipR) * k;
  if (coat.belly) {                                // up the front when it sits up, and along the underside of the low ones
    const [lean, off, fat, under] = B.belly, n = unit(add(S.fore, S.up, lean)), w = clamp(under ? (facing(S.fore) - .72) * 6 : facing(n) * 2.2, 0, 1) * (under > 1 ? clamp((S.chest[2] - B.z) * 12, 0, 1) : 1), low = k => flat(add(along(k), S.up, -R(k)));
    const side = clamp((.68 - abs(facing(S.fore))) * 5, 0, 1); if (under === 1 && side) blob(c, low(.05), low(1.1), S.hipR * .5 * side, S.chestR * .5 * side, coat.belly);
    if (w) blob(c, flat(add(along(.25), n, S.hipR * off)), flat(add(along(1), n, S.chestR * off)), S.hipR * fat * w, S.chestR * (fat + .06) * w, coat.belly);
  }
  if (coat.chest) {
    const n = unit(add(S.fore, S.up, .15)), look = facing(n);
    if (look > -.05) { const m = flat(add(lerp3(S.chest, S.H, .16), n, .13)), z = flat(add(lerp3(S.chest, S.H, .62), n, .1)), h = flat(S.H), k = clamp(look * 1.6 + .25, 0, 1) * clamp((hypot(m[0] - h[0], m[1] - h[1]) - .23) / .07, 0, 1); if (k) blob(c, m, z, .12 * k, .115 * k, coat.chest); }
  }
  if (coat.pants) pants(c, S, coat);
  if (coat.backstripe) band(c, [-.4, 0, .4, .8, 1.1].map(k => [add(along(k), S.up, R(k) * .97), S.up]), .07, coat.stripe);
  if (coat.spots) for (const [k, a, q] of B.dots ? [[-.1, 1.57, .04], [.12, 1.1, .036], [.12, 2.04, .036], [.38, 1.57, .042], [.62, 1.05, .036], [.62, 2.09, .036], [.88, 1.57, .04], [.3, .5, .03], [.3, 2.64, .03], [.8, .5, .03], [.8, 2.64, .03]]
    : [[.05, .9, .05], [.3, .2, .058], [.62, .75, .046], [.95, .1, .04], [.1, 2.3, .055], [.42, 2.9, .05], [.75, 2.2, .044], [.5, 1.5, .04], [-.35, 1.7, .05], ...(coat.lots ? [[.18, -.3, .036], [.48, .5, .034], [.8, -.3, .034], [.25, 3.4, .036], [.6, 2.6, .036], [.88, 3.3, .032], [.24, 1.2, .034], [.7, 1.2, .03], [-.1, .1, .034], [-.1, 3, .036]] : [])]) decal(c, add(along(k), ring(a), R(k) * .98), ring(a), S, g => oval(g, 0, 0, q, q * .94, coat.spots), .02);
  if (coat.jumper) {
    const a = add(S.hip, S.fore, .02), b = lerp3(S.chest, S.H, .3), pale = 'rgba(255,255,255,.75)'; blob(c, flat(a), flat(S.chest), S.hipR + .02, S.chestR + .02, coat.jumper); blob(c, flat(S.chest), flat(b), S.chestR + .02, B.throat[1] + .03, coat.jumper);
    for (const k of [.12, .38, .64, .9]) band(c, Array.from({ length: 15 }, (_, i) => { const d = ring(-.6 + i * .31); return [add(along(k), d, R(k)), d]; }), .042, pale);
  }
}
function neckwear(c, S, coat) {
  const { B } = S;
  const neck = unit(add(S.H, S.chest, -1)), out = unit(add(S.fore, neck, -dot(S.fore, neck))), loop = (t, r) => Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU, d = add(out.map(v => v * cos(a)), S.side, sin(a)); return [add(lerp3(S.chest, S.H, t), d, r), d]; });
  if (coat.collar) { band(c, loop(.2, B.throat[0] + .015), .055, coat.collar); decal(c, add(lerp3(S.chest, S.H, .12), out, B.throat[0] + .02), out, S, k => oval(k, 0, .015, .036, .036, '#ffc93c'), .1); }
  if (coat.bandana) { band(c, loop(.22, B.throat[0] + .015), .07, coat.bandana); decal(c, add(lerp3(S.chest, S.H, .2), out, B.throat[0] + .02), out, S, k => { k.beginPath(); k.moveTo(-.16, -.03); k.lineTo(.16, -.03); k.lineTo(0, .2); k.closePath(); k.lineJoin = 'round'; k.lineWidth = .03; k.strokeStyle = k.fillStyle = coat.bandana; k.fill(); k.stroke(); for (const [x, y] of [[-.06, .02], [.06, .02], [0, .09]]) oval(k, x, y, .015, .015, '#fff'); }, .1); }
  if (coat.bowtie) decal(c, add(lerp3(S.chest, S.H, .1), out, B.throat[0] + .02), out, S, k => { k.beginPath(); for (const m of [1, -1]) { k.moveTo(0, 0); k.lineTo(.12 * m, -.065); k.lineTo(.12 * m, .065); k.closePath(); } k.lineJoin = 'round'; k.lineWidth = .03; k.strokeStyle = k.fillStyle = coat.bowtie; k.fill(); k.stroke(); oval(k, 0, 0, .032, .036, '#fff'); oval(k, 0, 0, .022, .026, coat.bowtie); }, .1);
}
function bones(c, S) {
  const chain = (pts, col) => {
    const q = pts.map(flat); c.lineCap = c.lineJoin = 'round';
    c.beginPath(); q.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.strokeStyle = col; c.lineWidth = .024; c.stroke();
    for (const v of q) { c.beginPath(); c.arc(v[0], v[1], .021, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = .011; c.stroke(); }
  };
  chain(S.tail, '#b07cff'); S.legs.forEach((l, i) => chain([l.top, l.knee, l.ankle, l.toe], i < 2 ? '#22b7f2' : '#ff5b78'));
  chain([S.tail[0], S.hip, lerp3(S.hip, S.chest, .5), S.chest, S.H, S.onHead(.24, 0, -.1)], '#ffb521'); S.ears.forEach(e => chain([S.H, e.base, e.tip], '#2fce86'));
}

const line2 = (c, a, b, w, col) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
function star(c, x, y, r, a, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * PI / 5, s = i % 2 ? r * .48 : r; c.lineTo(x + s * sin(q), y - s * cos(q)); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * .9; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = fill; c.fill(); }
// Things on the ground around the animal, placed in its own space so they turn with it.
const ringed = (c, col, w = .11) => { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = w; c.stroke(); c.fillStyle = col; c.fill(); };
const shape = (c, S, pts) => { c.beginPath(); pts.forEach((v, i) => { const q = flat(S.at(...v)); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); };
const BEHIND = {}, FRONT = {};                      // zoo.js adds to these: what to draw for each thing in a pose, on either side of the animal
function propsBehind(c, p, S, t, ink) {
  if (p.desk > .05) {                              // a laptop: this is the keyboard half, the lid goes on after the animal
    const w = .27, x0 = .36, x1 = .7, z = .035;
    shape(c, S, [[x0, -w, 0], [x0, w, 0], [x1, w, 0], [x1, -w, 0]]); ringed(c, '#8d93a3');
    shape(c, S, [[x0, -w, z], [x0, w, z], [x1, w, z], [x1, -w, z]]); c.fillStyle = '#c3c8d4'; c.fill();
    shape(c, S, [[x0 + .08, -w + .04, z], [x0 + .08, w - .04, z], [x1 - .05, w - .04, z], [x1 - .05, -w + .04, z]]); c.fillStyle = '#6d7384'; c.fill();
  }
  if (p.dirt > .05) {                              // a hole, with what came out of it heaped behind
    const h = flat(S.at(.62, 0, 0)); c.beginPath(); c.ellipse(h[0], h[1] + .01, .3 * p.dirt, .13 * p.dirt, 0, 0, TAU); ringed(c, '#a8764a'); c.beginPath(); c.ellipse(h[0], h[1] + .02, .21 * p.dirt, .08 * p.dirt, 0, 0, TAU); c.fillStyle = '#5b3a22'; c.fill();
    for (let i = 0; i < 7; i++) {                  // clods flying out behind
      const q = (t * 2 + i / 7) % 1, side = (i % 3 - 1) * .16, v = flat(S.pt(-.3 - (.62 + .12 * (i % 2)) * q, side + side * q, .16 + 1.9 * q * (1 - q) * (.7 + .14 * (i % 3)))), z = (.036 + .012 * (i % 3)) * p.dirt * min(1, (1 - q) * 5);
      oval(c, v[0], v[1], z + .026, z + .026, '#fff'); oval(c, v[0], v[1], z, z, i % 2 ? '#7a4f2e' : '#a8764a');
    }
  }
  if (p.pad > .05) {                               // a cushion that gives under each paw
    const m = flat(S.at(.36, 0, .05)), k = p.pad, l = flat(S.at(.36, .2, 0)), d = Math.sign(l[0] - m[0]) || 1, A = (p.az - .13) * d, x = m[0], y = m[1];
    c.beginPath(); c.moveTo(x - .5 * k, y + .02); c.bezierCurveTo(x - .5 * k, y - .17 - A, x - .16, y - .13 + A * .6, x, y - .1); c.bezierCurveTo(x + .16, y - .13 - A * .6, x + .5 * k, y - .17 + A, x + .5 * k, y + .02);
    c.bezierCurveTo(x + .5 * k, y + .2, x - .5 * k, y + .2, x - .5 * k, y + .02); c.closePath(); ringed(c, '#ff8fa3');
    c.beginPath(); c.moveTo(x - .43 * k, y + .05); c.quadraticCurveTo(x, y + .17, x + .43 * k, y + .05); c.strokeStyle = '#e0657e'; c.lineWidth = .018; c.stroke();
  }
  for (const k in BEHIND) if (p[k] > .05) BEHIND[k](c, p, S, t, ink, p[k]);
}
const carrotShape = (c, len, w) => { c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w, len * .5, -w * .45, len, 0, len); c.bezierCurveTo(w * .45, len, w, len * .5, w, 0); c.bezierCurveTo(w, -w * .8, -w, -w * .8, -w, 0); c.closePath(); };
const greens = (c, k, sway = 0) => { c.beginPath(); for (const [a, l] of [[-.62, .17], [0, .23], [.62, .17]]) { const x = sin(a + sway) * l * k, y = -cos(a + sway) * l * k; c.moveTo(0, 0); c.quadraticCurveTo(x * .3 - y * .25, y * .5, x, y); c.quadraticCurveTo(x * .7 + y * .25, y * .5, 0, 0); } c.closePath(); ringed(c, '#3fae5a', .09); };
function propsFront(c, p, S, t, ink) {
  if (p.ball > .05) {
    const h = 1 - (2 * t - 1) ** 2, q = flat(S.at(.6, 0, .11 + .72 * h)), g = flat(S.at(.6, 0, 0)), R = .115 * p.ball, sq = h < .06 ? .82 : 1;
    c.globalAlpha = .35 * (1 - h * .7); oval(c, g[0], g[1] + .02, R * (1.1 - .4 * h), R * .4, ink.ink); c.globalAlpha = 1;
    c.save(); c.translate(q[0], q[1]); c.scale(1 / sq, sq); c.beginPath(); c.arc(0, 0, R, 0, TAU); ringed(c, '#d3e640'); c.clip(); c.rotate(t * TAU); c.strokeStyle = '#fff'; c.lineWidth = .022; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * R * 1.25, 0, R * .85, 0, TAU); c.stroke(); } c.restore();
  }
  if (p.bone > .05) {
    const a = flat(S.at(.56, .24, .09)), b = flat(S.at(.56, -.24, .09)), k = p.bone, tip = .03 * sin(t * TAU); a[1] += tip; b[1] -= tip;
    const dx = (b[0] - a[0]) || .01, dy = b[1] - a[1], l = hypot(dx, dy), nx = -dy / l * .05, ny = dx / l * .05, ends = [a, b].flatMap(v => [[v[0] + nx, v[1] + ny], [v[0] - nx, v[1] - ny]]);
    const draw = (w, col) => { c.strokeStyle = c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = .085 * k + w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); for (const v of ends) { c.beginPath(); c.arc(v[0], v[1], .062 * k + w / 2, 0, TAU); c.fill(); } };
    draw(.15, '#fff'); draw(.03, '#d9c7a4'); draw(0, '#f6ebd3');
  }
  if (p.fly > .05) {
    const [y, z] = FLY(t), v = flat(S.at(.34, y, z)), flap = .35 + .65 * abs(sin(t * TAU * 12)), k = p.fly;
    c.save(); c.translate(v[0], v[1]); c.rotate(.25 * sin(t * TAU * 2)); c.scale(k, k); c.beginPath(); for (const s of [1, -1]) { c.moveTo(0, 0); c.ellipse(s * .085 * flap, -.05, .085 * flap, .075, s * -.5, 0, TAU); c.moveTo(0, 0); c.ellipse(s * .06 * flap, .055, .058 * flap, .052, s * .5, 0, TAU); } ringed(c, '#ff8a2b', .085);
    for (const s of [1, -1]) oval(c, s * .09 * flap, -.055, .03 * flap, .028, '#ffd447'); c.beginPath(); c.moveTo(0, -.07); c.lineTo(0, .075); c.strokeStyle = '#25101b'; c.lineWidth = .026; c.lineCap = 'round'; c.stroke(); c.restore();
  }
  if (p.carrot > .05 && t < .86) {
    const m = flat(S.onHead(.3, 0, -.17)), full = .4, len = max(.07, full * (1 - floor(t / .86 * 7) / 7.6)) * p.carrot * min(1, t / .05 + .2);
    c.save(); c.translate(m[0], m[1] + len + .01); c.rotate(PI + .12 * sin(t * TAU * 2)); carrotShape(c, len, .072); ringed(c, '#ff8a2b'); c.save(); c.translate(0, -.045); greens(c, 1.05, .1 * sin(t * TAU * 9)); c.restore(); c.beginPath(); for (const k of [.25, .5, .72]) if (len > .2 || k < .5) { c.moveTo(k === .5 ? .06 : -.06, len * k); c.lineTo(k === .5 ? .02 : -.02, len * k + .01); } c.strokeStyle = '#d9661a'; c.lineWidth = .014; c.stroke(); c.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 7 + i / 3) % 1; c.globalAlpha = 1 - q; oval(c, m[0] + (i - 1) * .1 * (1 + q), m[1] + .04 + .3 * q * q, .016, .016, '#ff8a2b'); c.globalAlpha = 1; }
  }
  if (p.plant > .05) {
    const g = GROW(t), m = flat(S.at(.66, 0, 0)), k = p.plant, y = m[1] - .05 - .36 * g.up;
    if (g.up > .02) { c.save(); c.translate(m[0], y); carrotShape(c, .3, .08); ringed(c, '#ff8a2b'); c.beginPath(); c.moveTo(-.06, .08); c.lineTo(-.015, .09); c.moveTo(.055, .15); c.lineTo(.015, .16); c.strokeStyle = '#d9661a'; c.lineWidth = .014; c.stroke(); c.restore(); }
    if (g.leaf > .02) { c.save(); c.translate(m[0], y - .03); greens(c, (.25 + .95 * g.leaf) * k, .12 * sin(t * TAU * 3)); c.restore(); }
    c.beginPath(); c.moveTo(m[0] - .24 * k, m[1] + .05); c.bezierCurveTo(m[0] - .18 * k, m[1] - .13 * k, m[0] + .18 * k, m[1] - .13 * k, m[0] + .24 * k, m[1] + .05); c.bezierCurveTo(m[0] + .12, m[1] + .1, m[0] - .12, m[1] + .1, m[0] - .24 * k, m[1] + .05); c.closePath(); ringed(c, '#8a5a36');
    if (g.up > .5) for (let i = 0; i < 3; i++) star(c, m[0] + (i - 1) * .24, y - .24 - .07 * (i % 2), .045 * g.up, t * 9 + i, '#ffc93c');
  }
  if (p.egg > .05) {
    const m = flat(S.at(.62, 0, 0)), k = p.egg * (t < .04 ? t / .04 : t > .96 ? (1 - t) / .04 : 1), x = m[0], y = m[1] - .2 * k, done = clamp(t / .8, 0, 1) * 4;
    if (k > .05) { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.moveTo(0, -.27); c.bezierCurveTo(.13, -.27, .2, -.06, .2, .05); c.bezierCurveTo(.2, .17, .11, .23, 0, .23); c.bezierCurveTo(-.11, .23, -.2, .17, -.2, .05); c.bezierCurveTo(-.2, -.06, -.13, -.27, 0, -.27); c.closePath(); ringed(c, '#ffe9c9'); c.clip();
      [['#ff8fa3', -.13], ['#3350e8', -.03], ['#ffc93c', .07], ['#3fae5a', .16]].forEach(([col, v], i) => { const q = clamp(done - i, 0, 1); if (!q) return; c.beginPath(); for (let j = 0; j <= 16 * q; j++) { const X = -.22 + .0275 * j, Y = v + (j % 4 < 2 ? 0 : .025) * (i % 2 ? 1 : 0) + .02 * cos(X * 7); j ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.strokeStyle = col; c.lineWidth = .056; c.lineCap = c.lineJoin = 'round'; c.stroke(); }); c.restore(); }
    if (t < .8) { const l = S.legs[0], a = flat(l.toe), i = min(3, floor(done)), X = x + (-.2 + .4 * (done - i)) * .8, Y = y + [-.13, -.03, .07, .16][i]; c.beginPath(); c.moveTo(a[0], a[1] - .02); c.lineTo(X, Y); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .085; c.stroke(); c.strokeStyle = '#b9854f'; c.lineWidth = .034; c.stroke(); oval(c, X, Y, .034, .034, ['#ff8fa3', '#3350e8', '#ffc93c', '#3fae5a'][i]); }
  }
  if (p.desk > .05) {
    const w = .27, x = .7, z = .035, tx = x + .12 * p.desk, tz = z + .4 * p.desk, m = (y, k) => [x + (tx - x) * k, y, z + (tz - z) * k];
    shape(c, S, [m(-w, 0), m(w, 0), m(w, 1), m(-w, 1)]); ringed(c, '#d3d7e0'); c.strokeStyle = '#a9afbd'; c.lineWidth = .016; c.stroke();
    const paw = (y, k, r) => { const a = Array.from({ length: 14 }, (_, i) => m(y + r * cos(i / 14 * TAU), k + r / .42 * sin(i / 14 * TAU))); shape(c, S, a); c.fillStyle = ink.accent; c.fill(); };
    paw(0, .42, .062); for (const [y, k] of [[-.085, .56], [-.032, .67], [.032, .67], [.085, .56]]) paw(y, k, .029);
  }
  if (p.desk > .5) for (let i = 0; i < 3; i++) {   // lines of work floating up from the screen
    const q = (t * 1.5 + i / 3) % 1, m = flat(S.at(.8, 0, .56 + .42 * q)), w = [.17, .11, .14][i]; c.globalAlpha = sin(PI * q) * p.desk;
    c.beginPath(); c.moveTo(m[0] - w / 2, m[1]); c.lineTo(m[0] + w / 2, m[1]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .085; c.stroke(); c.strokeStyle = ink.accent; c.lineWidth = .036; c.stroke(); c.globalAlpha = 1;
  }
  if (p.yarn > .05) {
    const a = t * TAU, y = .31 * cos(a), R = .135 * p.yarn, q = flat(S.at(.5, y, .12)), o = flat(S.at(.5, 0, .12)), sx = q[0] - o[0], turn = sx / .135, e = flat(S.at(.62, -.52, 0));
    c.beginPath(); c.moveTo(q[0], q[1] + R * .8); c.bezierCurveTo(q[0] + (e[0] - q[0]) * .35, q[1] + R * 1.9, e[0] - .1, e[1] - .12 + .03 * sin(a), e[0], e[1]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .085; c.stroke(); c.strokeStyle = ink.accent; c.lineWidth = .03; c.stroke();
    c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); ringed(c, ink.accent); c.save(); c.clip(); c.translate(q[0], q[1]); c.rotate(turn); c.strokeStyle = '#9fb0ff'; c.lineWidth = .016;
    for (const k of [-.09, -.045, 0, .045, .09]) { c.beginPath(); c.ellipse(k, 0, .05, R * 1.1, .5, 0, TAU); c.stroke(); } c.restore();
  }
  if (p.bowl > .05) {
    const m = flat(S.at(.66, 0, 0)), R = .235 * p.bowl, x = m[0], y = m[1] - R * .86, a = t * TAU * 2, lip = R * .62, fx = x + R * .52 * cos(a), fy = y + R * .2 + R * .16 * sin(a), back = sin(a) < 0, dir = -sin(a);
    c.beginPath(); c.arc(x, y, R, -PI / 2 + .72, -PI / 2 - .72 + TAU); c.closePath(); ringed(c, '#dff1fb');
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); c.fillStyle = '#8fd0f2'; c.fillRect(x - R, y - R * .38, R * 2, R * 2); c.fillStyle = '#f0d9a8'; c.beginPath(); c.ellipse(x, y + R, R * .9, R * .3, 0, 0, TAU); c.fill();
    const s = back ? .8 : 1; c.save(); c.translate(fx, fy); c.scale((dir >= 0 ? 1 : -1) * s * (.55 + .45 * abs(dir)), s); c.fillStyle = '#ff8a2b'; c.beginPath(); c.ellipse(0, 0, .07, .046, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-.05, 0); c.lineTo(-.115, -.045); c.lineTo(-.115, .045); c.closePath(); c.fill(); oval(c, .035, -.01, .011, .011, '#25101b'); c.restore();
    for (const k of [0, .5]) { const q = (t * 2 + k) % 1; c.globalAlpha = .9 * (1 - q); oval(c, fx + .02 * sin(q * 12), fy - .06 - .16 * q, .014, .014, '#fff'); c.globalAlpha = 1; } c.restore();
    c.beginPath(); c.ellipse(x, y - R * .76, lip, R * .13, 0, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = .036; c.stroke(); c.beginPath(); c.arc(x, y, R * .76, PI * 1.02, PI * 1.3); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .03; c.lineCap = 'round'; c.stroke();
  }
  for (const k in FRONT) if (p[k] > .05) FRONT[k](c, p, S, t, ink, p[k]);
}
function effects(c, p, S, coat, t, ink) {
  const [x, y] = flat(S.H), top = y - (S.B.over ? S.B.over : S.B.top > 1.6 ? .86 : S.B.ear ? .6 : .42);
  if (p.zzz > .05) for (let i = 0; i < 3; i++) {
    const q = (t + i / 3) % 1, s = .07 + .07 * q, zx = x + .2 + .22 * q + .03 * sin(q * 9), zy = y - .42 - .5 * q;
    c.globalAlpha = p.zzz * sin(PI * q); c.beginPath(); c.moveTo(zx, zy); c.lineTo(zx + s, zy); c.lineTo(zx, zy + s); c.lineTo(zx + s, zy + s);
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .085; c.stroke(); c.strokeStyle = ink.accent; c.lineWidth = .035; c.stroke(); c.globalAlpha = 1;
  }
  if (p.star > .05) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + t * 16; star(c, x + .36 * cos(a) * p.star, y - .42 + .12 * sin(a), .062 * p.star, a, '#ffc93c'); }
  if (p.heart > .05) for (let i = 0; i < 3; i++) {
    const q = (t * 2.2 + i / 3) % 1, s = .075 * p.heart * sin(PI * min(1, q * 1.4 + .15)), hx = x + (i - 1) * .3 + .05 * sin(q * 8), hy = y - .42 - .42 * q;
    c.save(); c.translate(hx, hy); c.scale(s, s); c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-1.7, -.2, -.9, -1.5, 0, -.6); c.bezierCurveTo(.9, -1.5, 1.7, -.2, 0, 1); c.lineJoin = 'round'; c.lineWidth = .9; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#ff4f6d'; c.fill(); c.restore();
  }
  if (p.buzz > .05) for (const s of [1, -1]) for (const r of [.0, .09]) { const j = .012 * sin(t * 300 + r * 40), m = flat(lerp3(S.hip, S.chest, .5)); c.beginPath(); c.arc(m[0] + s * (.3 + r + j), m[1] + .04, .34, s > 0 ? -.35 : PI - .35, s > 0 ? .35 : PI + .35); c.globalAlpha = p.buzz * (r ? .45 : .8); c.strokeStyle = ink.ink; c.lineWidth = .02; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1; }
  if (p.spin > .05) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * TAU * 2, q = i / 8; oval(c, x + .17 * cos(a), top - .24 + .17 * sin(a), .05 + .014 * q, .05 + .014 * q, '#fff'); } if (p.spin > .05) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * TAU * 2, q = i / 8; oval(c, x + .17 * cos(a), top - .24 + .17 * sin(a), .02 + .024 * q, .02 + .024 * q, ink.accent); }
  if (p.say > .05) {
    const s = p.say, w = S.B.word, left = S.F[0] < 0;
    c.save(); c.translate(x + (left ? -.3 : .3), top - .1); c.scale(s, s); c.font = '800 .22px Gabarito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const m = c.measureText(w).width / 2 + .12;
    c.beginPath(); c.roundRect(-m, -.17, m * 2, .34, .17); c.moveTo(left ? .1 : -.1, .14); c.lineTo(left ? .2 : -.2, .3); c.lineTo(left ? .24 : -.24, .1); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#25101b'; c.fillText(w, 0, .012); c.restore();
  }
}

// Is this point behind that leg? A paw that only peeks out from behind another keeps its sock hidden.
const covers = (l, v) => [[l.top, l.knee], [l.knee, l.ankle], [l.ankle, l.toe]].some(([a, b]) => { a = flat(a); b = flat(b); const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); return hypot(v[0] - a[0] - dx * t, v[1] - a[1] - dy * t) < .07; });

// x, y: the spot on the ground in canvas pixels. u: pixels per rig unit. yaw: 0 faces right, 90 faces you.
const WET = ['pond', 'onsen', 'burrow', 'lily', 'tank', 'floaty'];
function drawAnimal(c, p, o) {
  const coat = COATS[o.coat];
  if (BODY[coat.kind].blank) p = { ...p, happy: 0, dizzy: 0, mouth: 0, cheek: 0, gx: 0, gy: 0, eye: p.dz < .5 && p.eye < .5 ? 0 : 1 };   // the same blank stare whatever it does; its eyes only close when it's curled up asleep
  const S = skeleton(p, o.yaw, coat), groups = o.head ? headGroups(p, S, coat) : bodyGroups(p, S, coat);
  const prims = groups.flatMap(g => g.prims), edge = coat.outline ? .044 : 0, rim = max(.058, 2 / o.u) + edge, g = makeGrid(prims, clamp(3.4 / o.u, .017, .045), rim + .06);
  c.save(); c.translate(o.x, o.y); c.scale(o.u, o.u);
  if (o.head) { const h = flat(S.H); c.translate(-h[0], -h[1]); }
  else if (o.ink && !WET.some(k => p[k] > .5)) {    // the shadow; on water there is none
    c.beginPath();
    for (const { a3, b3, ra, rb } of prims) { const n = max(1, ceil(hypot(b3[0] - a3[0], b3[1] - a3[1]) / clamp(min(ra, rb) * .7, .02, .09))); for (let i = 0; i <= n; i++) { const v = lerp3(a3, b3, i / n), r = (ra + (rb - ra) * i / n) * .95, x = v[0] + v[2] * .3, y = (v[1] - v[2] * .12) * CY + .02; c.moveTo(x + r, y); c.ellipse(x, y, r, r * .5, 0, 0, TAU); } }
    c.fillStyle = o.ink.shadow; c.fill();
  }
  if (o.ink && !o.head) propsBehind(c, p, S, o.t || 0, o.ink);
  if (S.water) { const [x, y, rx, ry] = S.water; c.save(); c.beginPath(); c.rect(x - 9, y - 9, 18, 9); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); }   // in water, nothing shows below the edge
  field(full, g, prims);
  c.fillStyle = '#fff'; c.fill(toPath(trace(full, g, rim)));
  if (edge) { c.fillStyle = coat.outline; c.fill(toPath(trace(full, g, edge))); }   // the dark line, inside the white one
  const whole = toPath(trace(full, g, 0).filter(l => !edge || l.length > 16)); c.fillStyle = coat.base; c.fill(whole);
  const depth = (x, y) => { const i = clamp(floor((x - g.x0) / g.c + .5), 0, g.w - 1), j = clamp(floor((y - g.y0) / g.c + .5), 0, g.h - 1); return full[j * g.w + i]; };
  for (const q of groups.sort((a, b) => a.at - b.at)) {
    if (q.id === 'neck') { c.save(); c.clip(whole); neckwear(c, S, coat); c.restore(); continue; }
    field(part, g, q.prims);
    const loops = trace(part, g, 0), path = toPath(loops);
    c.fillStyle = q.fill || coat.base; c.fill(path);
    c.save(); c.clip(path);
    if (q.id === 'head') headMarks(c, S, coat);
    if (q.id === 'leg' && coat.points) { const l = q.leg, m = lerp3(l.knee, l.ankle, .75); blob(c, flat(m), flat(l.ankle), .11, .12, coat.points); blob(c, flat(l.ankle), flat(l.toe), .12, .12, coat.points); }
    if (q.id === 'torso') bodyMarks(c, S, coat);
    if (q.id === 'leg' && coat.pants && !q.front) pants(c, S, coat);
    if (q.id === 'leg' && coat.socks && !groups.some(o => o.leg && o.at > q.at && covers(o.leg, flat(q.leg.ankle)))) { const l = q.leg, m = lerp3(l.knee, l.ankle, .9); blob(c, flat(m), flat(l.ankle), .085, .105, coat.socks); blob(c, flat(l.ankle), flat(l.toe), .12, .12, coat.socks); }
    if (q.id === 'tail') {
      const n = q.links.length, across = (b, w, col) => { const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], l = hypot(dx, dy) || 1, k = b.ra + .04; c.beginPath(); c.moveTo(b.a[0] - dy / l * k, b.a[1] + dx / l * k); c.lineTo(b.a[0] + dy / l * k, b.a[1] - dx / l * k); c.strokeStyle = col; c.lineCap = 'butt'; c.lineWidth = w; c.stroke(); };
      if (coat.tip) q.links.slice(-(n > 7 ? 3 : 1)).forEach(b => blob(c, b.a, b.b, b.ra + .02, b.rb + .02, coat.tip));
      if (coat.points) q.links.slice(1).forEach(b => blob(c, b.a, b.b, b.ra + .02, b.rb + .02, coat.points));
      if (coat.stripe && !coat.backstripe) for (const i of [5, 8, 11]) if (q.links[i] && !(coat.tip && i > n - 5)) across(q.links[i], .04, coat.stripe);
      if (coat.bands) for (let i = 3; i < n; i += 2) across(q.links[i], S.B.jaws ? .05 : .066, coat.bands);
      if (coat.spots && S.B.family === 'dog') for (const i of [2, 5, 7]) if (q.links[i]) oval(c, q.links[i].a[0], q.links[i].a[1], .026, .026, coat.spots);
    }
    if (q.id === 'leg' && coat.spots && S.B.family === 'dog') { const v = flat(lerp3(q.leg.knee, q.leg.ankle, .45)); oval(c, v[0] + .02, v[1], .032, .032, coat.spots); }
    if (q.id === 'leg' && coat.jumper && q.front) blob(c, flat(q.leg.top), flat(lerp3(q.leg.top, q.leg.knee, .6)), .13, .1, coat.jumper);
    if (q.id === 'wing' && coat.wingbars) for (const k of [.35, .62]) { const [a, b] = [q.prims[1].a, q.prims[1].b], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, l = hypot(b[0] - a[0], b[1] - a[1]) || 1; c.beginPath(); c.moveTo(x - (b[1] - a[1]) / l * .16, y + (b[0] - a[0]) / l * .16); c.lineTo(x + (b[1] - a[1]) / l * .16, y - (b[0] - a[0]) / l * .16); c.lineWidth = .036; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); }
    if (q.stalks) for (const [a, b] of q.stalks) line2(c, flat(lerp3(a, b, .2)), flat(lerp3(a, b, .92)), .018, 'rgba(120,20,60,.28)');
    if (q.spikes && coat.ridges) for (const b of q.spikes) blob(c, b.a, b.b, b.ra, b.rb + .01, coat.ridges);
    c.restore();
    c.beginPath();
    if (q.anchor || edge && q.id === 'head') for (const l of loops) {      // a faint line where a leg or the tail crosses the body, nothing else
      const ok = l.map(v => depth(v[0], v[1]) < (!edge ? -.045 : q.anchor ? -.03 : -.024) && !(q.anchor && hypot(v[0] - q.anchor[0], v[1] - q.anchor[1]) < q.quiet * (edge && !q.front ? 1.35 : 1)));
      const from = max(0, ok.indexOf(false)), n = l.length; let run = [];
      for (let i = 0; i <= n; i++) {
        const j = (from + i) % n; if (ok[j]) run.push(l[j]);
        if ((!ok[j] || i === n) && run.length) { if (run.length * g.c > (edge ? .17 : .13)) run.forEach((v, r) => r ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); run = []; }
      }
    }
    c.strokeStyle = q.fill ? 'rgba(20,16,28,.28)' : coat.line; c.lineWidth = edge ? q.anchor ? .034 : edge : .014; c.lineCap = c.lineJoin = 'round'; c.stroke();
    if (q.id === 'head') face(c, p, S, coat);
  }
  if (S.water) c.restore();
  if (o.bones) bones(c, S);
  if (o.ink && !o.head) propsFront(c, p, S, o.t || 0, o.ink);
  if (o.ink && !o.head) effects(c, p, S, coat, o.t || 0, o.ink);
  c.restore();
}

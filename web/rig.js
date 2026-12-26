// AgentPal rig: a small 3D skeleton, posed by numbers, drawn as one smooth sticker.
// Rig space: x forward, y to the animal's right, z up. One unit is roughly the animal's height.
// Every pose is a flat object of numbers, so any two poses can be blended.

const { PI, sin, cos, sqrt, min, max, abs, hypot, ceil, floor, exp, atan2 } = Math;
const RAD = PI / 180, TAU = PI * 2;
const CY = .42, CZ = .91;               // camera tilt: how much ground depth and height show
const clamp = (v, a, b) => max(a, min(b, v));
const ease = t => t * t * (3 - 2 * t);

/* ---------- animals ---------- */

// eye: the ring. pupil: inside it. lid: the stroke for closed, happy and dizzy eyes.
const COATS = {
  ink:    { name: 'Black cat',   kind: 'cat',   base: '#0f0d13', line: '#3b3645', eye: '#c4f26b', pupil: '#0f0d13', lid: '#c4f26b' },
  ginger: { name: 'Ginger cat',  kind: 'cat',   base: '#f28c33', line: '#c9651a', eye: '#fff2df', pupil: '#2c1a10', lid: '#2c1a10', stripe: '#cf681c' },
  latte:  { name: 'Siamese cat', kind: 'cat',   base: '#f2e2ca', line: '#cbb193', eye: '#57b4ff', pupil: '#17222e', lid: '#3a2a25', points: '#5a4038' },
  smoke:  null,   // Huey, made from LOOKS below
  biscuit:{ name: 'Puppy',       kind: 'pup',   base: '#d49a5f', line: '#a8713c', eye: '#2b1a12', pupil: '#2b1a12', lid: '#2b1a12', ears: '#7d4a28', nose: '#2b1a12' },
  clover: { name: 'Bunny',       kind: 'bunny', base: '#b79a86', line: '#8f7463', eye: '#2a1c18', pupil: '#2a1c18', lid: '#2a1c18' },
};
// A made-to-order coat: pick a fur and eye colour and some markings, and the rest is worked out.
// o: { name, kind, fur, eye, mark, socks, chin, chest, tip, stripes, points }
function makeCoat(o) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = v => '#' + v.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  const toward = (h, to, k) => hex(rgb(h).map((v, i) => v + (to[i] - v) * k)), light = h => { const [r, g, b] = rgb(h); return (.3 * r + .59 * g + .11 * b) / 255; };
  const dark = light(o.fur) < .28, deep = [22, 18, 28], cat = o.kind === 'cat', c = { name: o.name, kind: o.kind, base: o.fur, eye: o.eye };
  c.line = dark ? toward(o.fur, [255, 255, 255], .22) : toward(o.fur, deep, .3);
  c.pupil = dark ? toward(o.fur, [0, 0, 0], .3) : '#1d1f2a';
  c.lid = dark ? o.eye : '#1d1f2a';
  if (!cat) c.pupil = c.lid = dark ? o.eye : '#2b1a12';
  if (o.kind === 'pup') { c.ears = dark ? toward(o.fur, [255, 255, 255], .14) : toward(o.fur, deep, .38); c.nose = dark ? '#000000' : '#2b1a12'; }
  if (o.stripes) c.stripe = dark ? toward(o.fur, [255, 255, 255], .2) : toward(o.fur, deep, .26);
  if (o.points) c.points = dark ? toward(o.fur, [255, 255, 255], .16) : toward(o.fur, [58, 40, 36], .72);
  for (const k of ['socks', 'chin', 'chest', 'tip']) if (o[k]) c[k] = o.mark || '#f1eeea';
  return c;
}
// Every animal as choices the customizer can show. Huey is real: grey, green eyes, white socks and a white chin.
const LOOKS = {
  ink:     { name: 'Black cat',   kind: 'cat',   fur: '#0f0d13', eye: '#c4f26b' },
  ginger:  { name: 'Ginger cat',  kind: 'cat',   fur: '#f28c33', eye: '#fff2df', stripes: 1 },
  latte:   { name: 'Siamese cat', kind: 'cat',   fur: '#f2e2ca', eye: '#57b4ff', points: 1 },
  smoke:   { name: 'Huey',        kind: 'cat',   fur: '#8a8f9b', eye: '#7ddc5c', socks: 1, chin: 1 },
  biscuit: { name: 'Puppy',       kind: 'pup',   fur: '#d49a5f', eye: '#2b1a12' },
  clover:  { name: 'Bunny',       kind: 'bunny', fur: '#b79a86', eye: '#2a1c18' },
};
COATS.smoke = makeCoat(LOOKS.smoke);
const STOCK = { ...COATS };
// Put someone's own animals, and their changes to ours, in place of the stock ones. list: [{ id, ...look }]
function useLooks(list) {
  for (const k in COATS) if (!STOCK[k]) delete COATS[k];
  Object.assign(COATS, STOCK);
  for (const o of list || []) COATS[o.id] = makeCoat(o);
}
const WORD = { cat: 'Meow!', pup: 'Woof!', bunny: 'Squeak!' };

/* ---------- poses ---------- */

const BASE = {
  hx: -.31, hz: .49, cx: .2, cz: .5,                  // hip, chest
  dx: .38, dy: 0, dz: .87, hy: 0, hp: 0, hr: 0,         // head position, yaw, pitch, roll
  ax: .27, ay: .14, az: 0, bx: .27, by: -.14, bz: 0,   // front right paw, front left paw
  mx: -.31, my: .15, mz: 0, nx: -.31, ny: -.15, nz: 0, // hind right paw, hind left paw
  ta: 62, tc: 55, ts: 0, tw: 0, sweep: 0,                       // tail: lift, curl, swing, wrap
  roll: 0, pit: 0, yaw: 0, lift: 0, sq: 1, br: 0, ear: 0,
  eye: 1, happy: 0, dizzy: 0, mouth: 0, gx: 0, gy: 0,
  zzz: 0, star: 0, heart: 0, spin: 0, say: 0, buzz: 0,
  desk: 0, yarn: 0, pad: 0, bowl: 0,                    // things to do while waiting: laptop, ball of yarn, cushion, fish bowl,
  ball: 0, dirt: 0, bone: 0, fly: 0, carrot: 0, plant: 0, egg: 0,      // tennis ball, digging, bone, butterfly, carrot, seedling, painted egg
};
const KEYS = Object.keys(BASE);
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
  loading: { name: 'Loading', n: 32, s: 3, loop: 1, wait: 1, fps: 12, f(t) { const a = t * TAU, p = pose(SIT, { spin: 1, hp: -14 }); p.hy = 14 * cos(a * 2); p.hr = 7 * sin(a * 2); p.gx = .8 * cos(a * 2); p.gy = -.8; p.tw = 12 * sin(a * 2); return p; } },
  // More ways to wait. `only` says which kinds of animal do it, `aim` is the way it likes to face, `fps` how often it needs drawing.
  typing:  { name: 'Laptop', n: 32, s: 2.4, loop: 1, wait: 1, fps: 20, aim: 44, f(t) {
    const p = pose(SIT, { desk: 1, cx: .12, cz: .47, dx: .27, dz: .85, hp: 16, gx: .5, gy: .6, ax: .47, bx: .47, ay: .09, by: -.09 }), on = t < .42 || t > .55 && t < .9, k = t * TAU * 8;
    p.az = .05 + (on ? .09 * max(0, sin(k)) : 0); p.bz = .05 + (on ? .09 * max(0, -sin(k)) : 0); p.dz += on ? .008 * sin(k) : 0;
    p.hr = 4 * sin(t * TAU); p.eye = blink(t, .48, .03); p.tw = 14 * sin(t * TAU); return p; } },
  yarn:    { name: 'Yarn ball', n: 32, s: 2.2, loop: 1, wait: 1, only: ['cat'], fps: 24, f(t) {
    const a = t * TAU, c = cos(a), p = pose(SIT, { yarn: 1, cx: .11, cz: .45, dx: .26, dz: .83, hp: 16 }), hitA = max(0, c) ** 5, hitB = max(0, -c) ** 5;
    p.ax += .24 * hitA; p.ay += .15 * hitA; p.az = .16 * hitA; p.bx += .24 * hitB; p.by -= .15 * hitB; p.bz = .16 * hitB;
    p.hy = 26 * c; p.hr = -7 * c; p.dy = .05 * c; p.gx = -.9 * c; p.gy = .8; p.tw = 24 * sin(a); return p; } },
  chase:   { name: 'Tail chase', n: 48, s: 4.2, loop: 1, wait: 1, only: ['cat', 'pup'], fps: 30, f(t) {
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
  ball:    { name: 'Tennis ball', n: 32, s: 1.5, loop: 1, wait: 1, only: ['pup'], fps: 30, aim: 40, f(t) {
    const h = 1 - (2 * t - 1) ** 2, p = pose(SIT, { ball: 1, cx: .1, dx: .24 }), pop = max(0, 1 - abs(t - .5) / .14);
    p.hp = 20 - 34 * h; p.gx = .5; p.gy = .8 - 1.5 * h; p.dz += .03 * h + .05 * pop; p.dx += .05 * pop; p.mouth = pop > .3 ? .5 : 0; p.tw = 34 * sin(t * TAU * 3); return p; } },
  dig:     { name: 'Digging', n: 24, s: .9, loop: 1, wait: 1, only: ['pup'], fps: 30, aim: 34, f(t) {
    const a = t * TAU * 2, p = pose({ dirt: 1, hx: -.27, hz: .5, cx: .2, cz: .34, dx: .42, dz: .56, hp: 26, gx: .4, gy: .8, ta: 84, tc: 20 });
    p.ax = .46 + .15 * cos(a); p.az = .02 + .13 * max(0, sin(a)); p.bx = .46 - .15 * cos(a); p.bz = .02 + .13 * max(0, -sin(a)); p.ay = .1; p.by = -.1;
    p.hz += .012 * sin(a * 2); p.dz += .02 * sin(a * 2 + 1); p.hr = 4 * sin(a); p.ts = 30 * sin(a); return p; } },
  bone:    { name: 'Bone', n: 32, s: 2.4, loop: 1, wait: 1, only: ['pup'], fps: 15, f(t) {
    const a = t * TAU, g = sin(a * 4), p = pose(LOAF, { bone: 1, dx: .34, dz: .52, hp: 14, ax: .42, bx: .42, ay: .17, by: -.17, az: .05, bz: .05, tw: 40 });
    p.hr = 9 * sin(a) + 3 * g; p.hp += 5 * g; p.dz += .012 * g; p.happy = t > .5 ? 1 : 0; p.ts = 25 + 22 * sin(a * 3); return p; } },
  flutter: { name: 'Butterfly', n: 48, s: 4, loop: 1, wait: 1, only: ['pup'], fps: 24, f(t) {
    const [y, z] = FLY(t), p = pose(SIT, { fly: 1 }); p.hy = 34 * y; p.hp = -24 * (z - .95) - 4; p.hr = -8 * y; p.gx = -.9 * y; p.gy = -.9 * (z - .8); p.ear = max(0, sin(t * TAU * 3)) * .6; p.tw = 30 * sin(t * TAU * 4); return p; } },
  // Bunnies
  carrot:  { name: 'Carrot', n: 48, s: 4, loop: 1, wait: 1, only: ['bunny'], fps: 20, f(t) {
    const chew = sin(t * TAU * 9), eat = t < .86, up = eat ? min(1, t / .06) : 0, p = pose(SIT, { carrot: 1, cx: .05, dx: .18, ax: .16 + .16 * up, bx: .16 + .16 * up, az: .36 * up, bz: .36 * up, ay: .07, by: -.07, hp: 6 * up });
    p.dz += .012 * chew; p.hp += 2.5 * chew; p.happy = eat ? 0 : 1; p.eye = blink(t, .4); p.ear = max(0, chew) * .35; return p; } },
  hop:     { name: 'Hopping', n: 40, s: 2.4, loop: 1, wait: 1, only: ['bunny'], fps: 30, f(t) {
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
const waitsFor = kind => Object.keys(CLIPS).filter(k => CLIPS[k].wait && (!CLIPS[k].only || CLIPS[k].only.includes(kind)));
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

function skeleton(p, yaw, coat) {
  const y = (yaw + p.yaw) * RAD, cy = cos(y), sy = sin(y), cr = cos(p.roll * RAD), sr = sin(p.roll * RAD), cp = cos(p.pit * RAD), sp = sin(p.pit * RAD);
  const dir = (a, b, c) => { const x = a * cp + c * sp, z = c * cp - a * sp, l = b * cr - z * sr; return [x * cy - l * sy, x * sy + l * cy, b * sr + z * cr]; };
  const pt = (a, b, c) => { const d = dir(a, b, c - .42); d[2] = (d[2] + .42 + p.lift) * p.sq; return d; };
  const hip = pt(p.hx, 0, p.hz), chest = pt(p.cx, 0, p.cz), H = pt(p.dx, p.dy, p.dz);

  const a = p.hy * RAD, b = p.hp * RAD, r = p.hr * RAD;
  const f = [cos(b) * cos(a), cos(b) * sin(a), -sin(b)], l0 = [-sin(a), cos(a), 0], u0 = cross(f, l0);
  const l = add(l0.map(v => v * cos(r)), u0, sin(r)), u = add(u0.map(v => v * cos(r)), l0, -sin(r));
  const F = dir(...f), L = dir(...l), U = dir(...u);
  const onHead = (x, s, v) => add(add(add(H, F, x), L, s), U, v);

  const leg = (k, tx, tz, bend, r0, side) => {
    const T = [tx, side * .13, tz], P = [p[k + 'x'], p[k + 'y'], p[k + 'z'] + .085];
    const d = hypot(P[0] - T[0], P[1] - T[1], P[2] - T[2]), h = sqrt(max(0, .235 ** 2 - (d / 2) ** 2)) * (bend < 0 ? .35 : .6);
    const vx = P[0] - T[0], vz = P[2] - T[2], vl = hypot(vx, vz) || 1;
    const K = [(T[0] + P[0]) / 2 - vz / vl * h * bend, (T[1] + P[1]) / 2, (T[2] + P[2]) / 2 + vx / vl * h * bend];
    return { top: pt(...T), knee: pt(...K), ankle: pt(...P), toe: pt(P[0] + .07, P[1], P[2] - .005), r0 };
  };
  const legs = [leg('a', p.cx + .03, p.cz - .06, -1, .105, 1), leg('b', p.cx + .03, p.cz - .06, -1, .105, -1), leg('m', p.hx - .01, p.hz - .04, 1, .14, 1), leg('n', p.hx - .01, p.hz - .04, 1, .14, -1)];

  const tail = [], n = coat.kind === 'cat' ? 13 : coat.kind === 'pup' ? 6 : 1, sl = coat.kind === 'cat' ? .068 : .072;
  let q = [p.hx - .13, 0, p.hz + .07 - max(0, .4 - p.hz) * 1.45];
  for (let i = 0; i <= n; i++) {
    const w = pt(...q); w[2] = max(w[2], .07); tail.push(w);
    const el = (p.ta + p.tc * i / n) * RAD, az = (p.ts + p.sweep + p.tw * i / n) * RAD;
    q = add(q, [-cos(el) * cos(az), sin(az), sin(el) * cos(az)], sl);
  }

  const ears = [1, -1].map(s => {
    const tw = p.ear * .07;
    if (coat.kind === 'bunny') return { base: onHead(-.02, .12 * s, .2), tip: onHead(-.12 - tw, .19 * s, .78 - tw), ra: .085, rb: .07 };
    if (coat.kind === 'pup') return { base: onHead(-.02, .27 * s, .2), tip: onHead(.02 + tw, .39 * s, -.12 + tw), ra: .09, rb: .125 };
    return { base: onHead(-.01, .165 * s, .13), tip: onHead(-.02, (.235 + tw) * s, .51 - tw), ra: .12, rb: .024 };
  });
  return { pt, hip, chest, H, F, L, U, legs, tail, ears, onHead, side: dir(0, 1, 0), fore: dir(1, 0, 0), up: dir(0, 0, 1) };
}

function prim(a, b, ra, rb, k) { return { a: flat(a), b: flat(b), ra, rb, k, a3: a, b3: b }; }

function bodyGroups(p, S, coat) {
  const order = v => v[1] + .2 * v[2], out = [];
  out.push({ id: 'torso', at: order(lerp3(S.hip, S.chest, .5)), prims: [prim(S.hip, S.chest, (.2 + clamp(.49 - p.hz, 0, .24) * .29) + p.br, .17 + p.br, .1), prim(S.chest, S.H, .155, .145, .16)] });
  S.legs.forEach((g, i) => out.push({ id: 'leg', leg: g, front: i < 2, at: order(lerp3(g.top, g.ankle, .65)), anchor: flat(g.top), quiet: g.r0 * 1.55, prims: [prim(g.top, g.knee, g.r0, .086, .12), prim(g.knee, g.ankle, .086, .076, .06), prim(g.ankle, g.toe, .078, .07, .07)] }));
  const t = S.tail, tp = [];
  if (coat.kind === 'bunny') tp.push(prim(t[0], t[1], .11, .12, .04));
  else for (let i = 0; i < t.length - 1; i++) { const r = j => coat.kind === 'cat' ? .066 - .022 * j / t.length : .08 - .035 * j / t.length; tp.push(prim(t[i], t[i + 1], r(i), r(i + 1), i ? .004 : .08)); }
  out.push({ id: 'tail', at: order(t[min(t.length - 1, 4)]) - .02, anchor: flat(t[0]), quiet: .16, prims: tp });
  out.push(headGroup(S, coat, order(S.H) + .08));
  return out;
}
function headGroup(S, coat, at = 0) {
  const h = [coat.kind === 'cat' ? prim(S.onHead(0, -.06, 0), S.onHead(0, .06, 0), .27, .27, .14) : prim(S.onHead(0, -.085, 0), S.onHead(0, .085, 0), .28, .28, .12)];
  if (coat.kind === 'pup') h.push(prim(S.onHead(.12, 0, -.1), S.onHead(.3, 0, -.1), .17, .13, .09));
  for (const e of S.ears) h.push(prim(e.base, e.tip, e.ra, e.rb, coat.kind === 'pup' ? .02 : .06));
  return { id: 'head', at, prims: h };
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
  const t1 = unit(add(S.L, n, -dot(S.L, n))), t2 = unit(add(S.U, n, -dot(S.U, n))), q = flat(pos), a = flat(t1), b = flat(t2);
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
  const { onHead: at, F, L, U } = S, N = (a, b, d) => unit(add(add(F.map(v => v * a), L, b), U, d));
  if (coat.points || coat.ears) for (const e of S.ears) blob(c, flat(lerp3(e.base, e.tip, coat.points ? .34 : 0)), flat(e.tip), coat.points ? .1 : e.ra, e.rb + .01, coat.points || coat.ears);
  if (coat.chin) {                                 // follows the jaw: the head's own outline cuts it off below
    const k = coat.kind === 'pup' ? .15 : 0, w = clamp(facing(N(.93, 0, -.36)) * 2.4 + .1, 0, 1), a = flat(at(.24 + k, 0, -.115)), b = flat(at(.17 + k, 0, -.235));
    if (w) blob(c, a, b, .05 * w, .105 * w, coat.chin);
  }
  if (coat.stripe) for (const s of [-.09, 0, .09]) band(c, [.75, .95, 1.15].map(a => [at(.28 * cos(a), s, .28 * sin(a)), N(cos(a), s * 1.5, sin(a))]), .036, coat.stripe);
}
function face(c, p, S, coat) {
  const { onHead: at, F, L, U } = S, N = (a, b, d) => unit(add(add(F.map(v => v * a), L, b), U, d));
  const cat = coat.kind === 'cat', wide = cat ? .125 : .15;
  for (const s of [1, -1]) decal(c, at(.245, wide * s, .01), N(.93, .36 * s, .04), S, k => {
    k.translate(p.gx * .026, p.gy * .022);
    k.lineCap = 'round'; k.strokeStyle = coat.lid; k.lineWidth = .026;
    if (p.dizzy > .5) { k.beginPath(); for (const m of [1, -1]) { k.moveTo(-.045, -.045 * m); k.lineTo(.045, .045 * m); } k.stroke(); return; }
    if (p.happy > .5) { k.beginPath(); k.arc(0, .03, .06, PI * 1.12, PI * 1.88); k.stroke(); return; }
    if (p.eye < .2) { k.beginPath(); k.arc(0, -.025, .06, PI * .14, PI * .86); k.stroke(); return; }
    if (!cat) { oval(k, 0, 0, .052, .058 * p.eye, coat.eye); return; }
    oval(k, 0, 0, .086, .09 * p.eye, coat.eye); oval(k, 0, 0, .061, max(.008, .09 * p.eye - .025), coat.pupil);
  }, .02);
  if (p.mouth > .12) decal(c, at(coat.kind === 'pup' ? .4 : .26, 0, -.14), N(1, 0, -.3), S, k => oval(k, 0, .01, .036 + .012 * p.mouth, .02 + .045 * p.mouth, '#e8536b'), .1);
  if (coat.nose) decal(c, at(.43, 0, -.065), N(1, 0, .1), S, k => oval(k, 0, 0, .048, .036, coat.nose), -.16);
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

function star(c, x, y, r, a, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * PI / 5, s = i % 2 ? r * .48 : r; c.lineTo(x + s * sin(q), y - s * cos(q)); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * .9; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = fill; c.fill(); }
// Things on the ground around the animal, placed in its own space so they turn with it.
const ringed = (c, col, w = .11) => { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = w; c.stroke(); c.fillStyle = col; c.fill(); };
const shape = (c, S, pts) => { c.beginPath(); pts.forEach((v, i) => { const q = flat(S.pt(...v)); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); };
function propsBehind(c, p, S, t, ink) {
  if (p.desk > .05) {                              // a laptop: this is the keyboard half, the lid goes on after the animal
    const w = .27, x0 = .36, x1 = .7, z = .035;
    shape(c, S, [[x0, -w, 0], [x0, w, 0], [x1, w, 0], [x1, -w, 0]]); ringed(c, '#8d93a3');
    shape(c, S, [[x0, -w, z], [x0, w, z], [x1, w, z], [x1, -w, z]]); c.fillStyle = '#c3c8d4'; c.fill();
    shape(c, S, [[x0 + .08, -w + .04, z], [x0 + .08, w - .04, z], [x1 - .05, w - .04, z], [x1 - .05, -w + .04, z]]); c.fillStyle = '#6d7384'; c.fill();
  }
  if (p.dirt > .05) {                              // a hole, with what came out of it heaped behind
    const h = flat(S.pt(.62, 0, 0)); c.beginPath(); c.ellipse(h[0], h[1] + .01, .3 * p.dirt, .13 * p.dirt, 0, 0, TAU); ringed(c, '#a8764a'); c.beginPath(); c.ellipse(h[0], h[1] + .02, .21 * p.dirt, .08 * p.dirt, 0, 0, TAU); c.fillStyle = '#5b3a22'; c.fill();
    for (let i = 0; i < 7; i++) {                  // clods flying out behind
      const q = (t * 2 + i / 7) % 1, side = (i % 3 - 1) * .16, v = flat(S.pt(-.3 - (.62 + .12 * (i % 2)) * q, side + side * q, .16 + 1.9 * q * (1 - q) * (.7 + .14 * (i % 3)))), z = (.036 + .012 * (i % 3)) * p.dirt * min(1, (1 - q) * 5);
      oval(c, v[0], v[1], z + .026, z + .026, '#fff'); oval(c, v[0], v[1], z, z, i % 2 ? '#7a4f2e' : '#a8764a');
    }
  }
  if (p.pad > .05) {                               // a cushion that gives under each paw
    const m = flat(S.pt(.36, 0, .05)), k = p.pad, l = flat(S.pt(.36, .2, 0)), d = Math.sign(l[0] - m[0]) || 1, A = (p.az - .13) * d, x = m[0], y = m[1];
    c.beginPath(); c.moveTo(x - .5 * k, y + .02); c.bezierCurveTo(x - .5 * k, y - .17 - A, x - .16, y - .13 + A * .6, x, y - .1); c.bezierCurveTo(x + .16, y - .13 - A * .6, x + .5 * k, y - .17 + A, x + .5 * k, y + .02);
    c.bezierCurveTo(x + .5 * k, y + .2, x - .5 * k, y + .2, x - .5 * k, y + .02); c.closePath(); ringed(c, '#ff8fa3');
    c.beginPath(); c.moveTo(x - .43 * k, y + .05); c.quadraticCurveTo(x, y + .17, x + .43 * k, y + .05); c.strokeStyle = '#e0657e'; c.lineWidth = .018; c.stroke();
  }
}
const carrotShape = (c, len, w) => { c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w, len * .5, -w * .45, len, 0, len); c.bezierCurveTo(w * .45, len, w, len * .5, w, 0); c.bezierCurveTo(w, -w * .8, -w, -w * .8, -w, 0); c.closePath(); };
const greens = (c, k, sway = 0) => { c.beginPath(); for (const [a, l] of [[-.62, .17], [0, .23], [.62, .17]]) { const x = sin(a + sway) * l * k, y = -cos(a + sway) * l * k; c.moveTo(0, 0); c.quadraticCurveTo(x * .3 - y * .25, y * .5, x, y); c.quadraticCurveTo(x * .7 + y * .25, y * .5, 0, 0); } c.closePath(); ringed(c, '#3fae5a', .09); };
function propsFront(c, p, S, t, ink) {
  if (p.ball > .05) {
    const h = 1 - (2 * t - 1) ** 2, q = flat(S.pt(.6, 0, .11 + .72 * h)), g = flat(S.pt(.6, 0, 0)), R = .115 * p.ball, sq = h < .06 ? .82 : 1;
    c.globalAlpha = .35 * (1 - h * .7); oval(c, g[0], g[1] + .02, R * (1.1 - .4 * h), R * .4, ink.ink); c.globalAlpha = 1;
    c.save(); c.translate(q[0], q[1]); c.scale(1 / sq, sq); c.beginPath(); c.arc(0, 0, R, 0, TAU); ringed(c, '#d3e640'); c.clip(); c.rotate(t * TAU); c.strokeStyle = '#fff'; c.lineWidth = .022; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * R * 1.25, 0, R * .85, 0, TAU); c.stroke(); } c.restore();
  }
  if (p.bone > .05) {
    const a = flat(S.pt(.56, .24, .09)), b = flat(S.pt(.56, -.24, .09)), k = p.bone, tip = .03 * sin(t * TAU); a[1] += tip; b[1] -= tip;
    const dx = (b[0] - a[0]) || .01, dy = b[1] - a[1], l = hypot(dx, dy), nx = -dy / l * .05, ny = dx / l * .05, ends = [a, b].flatMap(v => [[v[0] + nx, v[1] + ny], [v[0] - nx, v[1] - ny]]);
    const draw = (w, col) => { c.strokeStyle = c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = .085 * k + w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); for (const v of ends) { c.beginPath(); c.arc(v[0], v[1], .062 * k + w / 2, 0, TAU); c.fill(); } };
    draw(.15, '#fff'); draw(.03, '#d9c7a4'); draw(0, '#f6ebd3');
  }
  if (p.fly > .05) {
    const [y, z] = FLY(t), v = flat(S.pt(.34, y, z)), flap = .35 + .65 * abs(sin(t * TAU * 12)), k = p.fly;
    c.save(); c.translate(v[0], v[1]); c.rotate(.25 * sin(t * TAU * 2)); c.scale(k, k); c.beginPath(); for (const s of [1, -1]) { c.moveTo(0, 0); c.ellipse(s * .085 * flap, -.05, .085 * flap, .075, s * -.5, 0, TAU); c.moveTo(0, 0); c.ellipse(s * .06 * flap, .055, .058 * flap, .052, s * .5, 0, TAU); } ringed(c, '#ff8a2b', .085);
    for (const s of [1, -1]) oval(c, s * .09 * flap, -.055, .03 * flap, .028, '#ffd447'); c.beginPath(); c.moveTo(0, -.07); c.lineTo(0, .075); c.strokeStyle = '#25101b'; c.lineWidth = .026; c.lineCap = 'round'; c.stroke(); c.restore();
  }
  if (p.carrot > .05 && t < .86) {
    const m = flat(S.onHead(.3, 0, -.17)), full = .4, len = max(.07, full * (1 - floor(t / .86 * 7) / 7.6)) * p.carrot * min(1, t / .05 + .2);
    c.save(); c.translate(m[0], m[1] + len + .01); c.rotate(PI + .12 * sin(t * TAU * 2)); carrotShape(c, len, .072); ringed(c, '#ff8a2b'); c.save(); c.translate(0, -.045); greens(c, 1.05, .1 * sin(t * TAU * 9)); c.restore(); c.beginPath(); for (const k of [.25, .5, .72]) if (len > .2 || k < .5) { c.moveTo(k === .5 ? .06 : -.06, len * k); c.lineTo(k === .5 ? .02 : -.02, len * k + .01); } c.strokeStyle = '#d9661a'; c.lineWidth = .014; c.stroke(); c.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 7 + i / 3) % 1; c.globalAlpha = 1 - q; oval(c, m[0] + (i - 1) * .1 * (1 + q), m[1] + .04 + .3 * q * q, .016, .016, '#ff8a2b'); c.globalAlpha = 1; }
  }
  if (p.plant > .05) {
    const g = GROW(t), m = flat(S.pt(.66, 0, 0)), k = p.plant, y = m[1] - .05 - .36 * g.up;
    if (g.up > .02) { c.save(); c.translate(m[0], y); carrotShape(c, .3, .08); ringed(c, '#ff8a2b'); c.beginPath(); c.moveTo(-.06, .08); c.lineTo(-.015, .09); c.moveTo(.055, .15); c.lineTo(.015, .16); c.strokeStyle = '#d9661a'; c.lineWidth = .014; c.stroke(); c.restore(); }
    if (g.leaf > .02) { c.save(); c.translate(m[0], y - .03); greens(c, (.25 + .95 * g.leaf) * k, .12 * sin(t * TAU * 3)); c.restore(); }
    c.beginPath(); c.moveTo(m[0] - .24 * k, m[1] + .05); c.bezierCurveTo(m[0] - .18 * k, m[1] - .13 * k, m[0] + .18 * k, m[1] - .13 * k, m[0] + .24 * k, m[1] + .05); c.bezierCurveTo(m[0] + .12, m[1] + .1, m[0] - .12, m[1] + .1, m[0] - .24 * k, m[1] + .05); c.closePath(); ringed(c, '#8a5a36');
    if (g.up > .5) for (let i = 0; i < 3; i++) star(c, m[0] + (i - 1) * .24, y - .24 - .07 * (i % 2), .045 * g.up, t * 9 + i, '#ffc93c');
  }
  if (p.egg > .05) {
    const m = flat(S.pt(.62, 0, 0)), k = p.egg * (t < .04 ? t / .04 : t > .96 ? (1 - t) / .04 : 1), x = m[0], y = m[1] - .2 * k, done = clamp(t / .8, 0, 1) * 4;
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
    const q = (t * 1.5 + i / 3) % 1, m = flat(S.pt(.8, 0, .56 + .42 * q)), w = [.17, .11, .14][i]; c.globalAlpha = sin(PI * q) * p.desk;
    c.beginPath(); c.moveTo(m[0] - w / 2, m[1]); c.lineTo(m[0] + w / 2, m[1]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .085; c.stroke(); c.strokeStyle = ink.accent; c.lineWidth = .036; c.stroke(); c.globalAlpha = 1;
  }
  if (p.yarn > .05) {
    const a = t * TAU, y = .31 * cos(a), R = .135 * p.yarn, q = flat(S.pt(.5, y, .12)), o = flat(S.pt(.5, 0, .12)), sx = q[0] - o[0], turn = sx / .135, e = flat(S.pt(.62, -.52, 0));
    c.beginPath(); c.moveTo(q[0], q[1] + R * .8); c.bezierCurveTo(q[0] + (e[0] - q[0]) * .35, q[1] + R * 1.9, e[0] - .1, e[1] - .12 + .03 * sin(a), e[0], e[1]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .085; c.stroke(); c.strokeStyle = ink.accent; c.lineWidth = .03; c.stroke();
    c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); ringed(c, ink.accent); c.save(); c.clip(); c.translate(q[0], q[1]); c.rotate(turn); c.strokeStyle = '#9fb0ff'; c.lineWidth = .016;
    for (const k of [-.09, -.045, 0, .045, .09]) { c.beginPath(); c.ellipse(k, 0, .05, R * 1.1, .5, 0, TAU); c.stroke(); } c.restore();
  }
  if (p.bowl > .05) {
    const m = flat(S.pt(.66, 0, 0)), R = .235 * p.bowl, x = m[0], y = m[1] - R * .86, a = t * TAU * 2, lip = R * .62, fx = x + R * .52 * cos(a), fy = y + R * .2 + R * .16 * sin(a), back = sin(a) < 0, dir = -sin(a);
    c.beginPath(); c.arc(x, y, R, -PI / 2 + .72, -PI / 2 - .72 + TAU); c.closePath(); ringed(c, '#dff1fb');
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); c.fillStyle = '#8fd0f2'; c.fillRect(x - R, y - R * .38, R * 2, R * 2); c.fillStyle = '#f0d9a8'; c.beginPath(); c.ellipse(x, y + R, R * .9, R * .3, 0, 0, TAU); c.fill();
    const s = back ? .8 : 1; c.save(); c.translate(fx, fy); c.scale((dir >= 0 ? 1 : -1) * s * (.55 + .45 * abs(dir)), s); c.fillStyle = '#ff8a2b'; c.beginPath(); c.ellipse(0, 0, .07, .046, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-.05, 0); c.lineTo(-.115, -.045); c.lineTo(-.115, .045); c.closePath(); c.fill(); oval(c, .035, -.01, .011, .011, '#25101b'); c.restore();
    for (const k of [0, .5]) { const q = (t * 2 + k) % 1; c.globalAlpha = .9 * (1 - q); oval(c, fx + .02 * sin(q * 12), fy - .06 - .16 * q, .014, .014, '#fff'); c.globalAlpha = 1; } c.restore();
    c.beginPath(); c.ellipse(x, y - R * .76, lip, R * .13, 0, 0, TAU); c.strokeStyle = '#fff'; c.lineWidth = .036; c.stroke(); c.beginPath(); c.arc(x, y, R * .76, PI * 1.02, PI * 1.3); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .03; c.lineCap = 'round'; c.stroke();
  }
}
function effects(c, p, S, coat, t, ink) {
  const [x, y] = flat(S.H), top = y - (coat.kind === 'bunny' ? .86 : .6);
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
    const s = p.say, w = WORD[coat.kind], left = S.F[0] < 0;
    c.save(); c.translate(x + (left ? -.3 : .3), top - .1); c.scale(s, s); c.font = '800 .22px Gabarito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const m = c.measureText(w).width / 2 + .12;
    c.beginPath(); c.roundRect(-m, -.17, m * 2, .34, .17); c.moveTo(left ? .1 : -.1, .14); c.lineTo(left ? .2 : -.2, .3); c.lineTo(left ? .24 : -.24, .1); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#25101b'; c.fillText(w, 0, .012); c.restore();
  }
}

// Is this point behind that leg? A paw that only peeks out from behind another keeps its sock hidden.
const covers = (l, v) => [[l.top, l.knee], [l.knee, l.ankle], [l.ankle, l.toe]].some(([a, b]) => { a = flat(a); b = flat(b); const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); return hypot(v[0] - a[0] - dx * t, v[1] - a[1] - dy * t) < .07; });

// x, y: the spot on the ground in canvas pixels. u: pixels per rig unit. yaw: 0 faces right, 90 faces you.
function drawAnimal(c, p, o) {
  const coat = COATS[o.coat], S = skeleton(p, o.yaw, coat), groups = o.head ? [headGroup(S, coat)] : bodyGroups(p, S, coat);
  const prims = groups.flatMap(g => g.prims), rim = max(.058, 2 / o.u), g = makeGrid(prims, clamp(3.4 / o.u, .017, .045), rim + .06);
  c.save(); c.translate(o.x, o.y); c.scale(o.u, o.u);
  if (o.head) { const h = flat(S.H); c.translate(-h[0], -h[1]); }
  else if (o.ink) {
    c.beginPath();
    for (const { a3, b3, ra, rb } of prims) { const n = max(1, ceil(hypot(b3[0] - a3[0], b3[1] - a3[1]) / .09)); for (let i = 0; i <= n; i++) { const v = lerp3(a3, b3, i / n), r = (ra + (rb - ra) * i / n) * .95, x = v[0] + v[2] * .3, y = (v[1] - v[2] * .12) * CY + .02; c.moveTo(x + r, y); c.ellipse(x, y, r, r * .5, 0, 0, TAU); } }
    c.fillStyle = o.ink.shadow; c.fill();
  }
  if (o.ink && !o.head) propsBehind(c, p, S, o.t || 0, o.ink);
  field(full, g, prims);
  c.fillStyle = '#fff'; c.fill(toPath(trace(full, g, rim)));
  c.fillStyle = coat.base; c.fill(toPath(trace(full, g, 0)));
  const depth = (x, y) => { const i = clamp(floor((x - g.x0) / g.c + .5), 0, g.w - 1), j = clamp(floor((y - g.y0) / g.c + .5), 0, g.h - 1); return full[j * g.w + i]; };
  for (const q of groups.sort((a, b) => a.at - b.at)) {
    field(part, g, q.prims);
    const loops = trace(part, g, 0), path = toPath(loops);
    c.fillStyle = coat.base; c.fill(path);
    c.save(); c.clip(path);
    if (q.id === 'head') headMarks(c, S, coat);
    if (q.id === 'leg' && coat.points) { const l = q.leg, m = lerp3(l.knee, l.ankle, .75); blob(c, flat(m), flat(l.ankle), .11, .12, coat.points); blob(c, flat(l.ankle), flat(l.toe), .12, .12, coat.points); }
    if (q.id === 'torso' && coat.chest) {
      const n = unit(add(S.fore, S.up, .15)), look = facing(n);
      if (look > -.05) { const m = flat(add(lerp3(S.chest, S.H, .16), n, .13)), z = flat(add(lerp3(S.chest, S.H, .62), n, .1)), h = flat(S.H), k = clamp(look * 1.6 + .25, 0, 1) * clamp((hypot(m[0] - h[0], m[1] - h[1]) - .23) / .07, 0, 1); if (k) blob(c, m, z, .12 * k, .115 * k, coat.chest); }
    }
    if (q.id === 'leg' && coat.socks && !groups.some(o => o.leg && o.at > q.at && covers(o.leg, flat(q.leg.ankle)))) { const l = q.leg, m = lerp3(l.knee, l.ankle, .9); blob(c, flat(m), flat(l.ankle), .085, .105, coat.socks); blob(c, flat(l.ankle), flat(l.toe), .12, .12, coat.socks); }
    if (q.id === 'tail') {
      if (coat.tip) q.prims.slice(-(coat.kind === 'cat' ? 3 : 1)).forEach(b => blob(c, b.a, b.b, b.ra + .02, b.rb + .02, coat.tip));
      if (coat.points) q.prims.slice(1).forEach(b => blob(c, b.a, b.b, b.ra + .02, b.rb + .02, coat.points));
      if (coat.stripe) for (const i of [5, 8, 11]) { const b = q.prims[i]; if (!b || coat.tip && i > q.prims.length - 5) continue; const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], l = hypot(dx, dy) || 1; c.beginPath(); c.moveTo(b.a[0] - dy / l * .1, b.a[1] + dx / l * .1); c.lineTo(b.a[0] + dy / l * .1, b.a[1] - dx / l * .1); c.strokeStyle = coat.stripe; c.lineWidth = .04; c.stroke(); }
    }
    c.restore();
    c.beginPath();
    if (q.anchor) for (const l of loops) {      // a faint line where a leg or the tail crosses the body, nothing else
      const ok = l.map(v => depth(v[0], v[1]) < -.045 && !(q.anchor && hypot(v[0] - q.anchor[0], v[1] - q.anchor[1]) < q.quiet));
      const from = max(0, ok.indexOf(false)), n = l.length; let run = [];
      for (let i = 0; i <= n; i++) {
        const j = (from + i) % n; if (ok[j]) run.push(l[j]);
        if ((!ok[j] || i === n) && run.length) { if (run.length * g.c > .13) run.forEach((v, r) => r ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); run = []; }
      }
    }
    c.strokeStyle = coat.line; c.lineWidth = .014; c.lineCap = c.lineJoin = 'round'; c.stroke();
    if (q.id === 'head') face(c, p, S, coat);
  }
  if (o.bones) bones(c, S);
  if (o.ink && !o.head) propsFront(c, p, S, o.t || 0, o.ink);
  if (o.ink && !o.head) effects(c, p, S, coat, o.t || 0, o.ink);
  c.restore();
}

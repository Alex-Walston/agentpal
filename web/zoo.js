// AgentPal zoo: what the dog breeds, the hamster, the bird, the alligator and the gecko do while an agent works.
// Each one is a clip, as in rig.js, plus the thing it plays with: BEHIND is drawn before the animal and FRONT after it.
// A drawing gets (canvas, pose, skeleton, t, colours). S.at(x, y, z) is a spot ahead of the animal, S.onHead(...) one that moves with its head.
{
const ramp = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1)), bump = (t, a, b) => t < a || t > b ? 0 : sin((t - a) / (b - a) * PI);
const near = S => S.side[1] > 0 ? 1 : -1;                 // which side of the animal is turned to the camera
const line = (c, pts, w, col, rim = .075) => { c.beginPath(); pts.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.lineCap = c.lineJoin = 'round'; if (rim) { c.strokeStyle = '#fff'; c.lineWidth = w + rim; c.stroke(); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const dot = (c, x, y, r, col, rim = .03) => { if (rim) oval(c, x, y, r + rim, r + rim, '#fff'); oval(c, x, y, r, r, col); };
const faded = (c, a, fn) => { if (a <= .01) return; c.save(); c.globalAlpha *= a; fn(); c.restore(); };
const drops = (c, x, y, t, n, wide, high, col = '#5db7ef') => { for (let i = 0; i < n; i++) { const q = (t + i / n) % 1, a = (i / (n - 1) - .5) * 2; faded(c, 1 - q * q, () => dot(c, x + a * wide * q, y - high * 4 * q * (1 - q) * (1 - .4 * abs(a)), .026, col, .022)); } };
const waiter = (name, only, s, fps, f, more) => ({ name, n: Math.round(s * 12), s, loop: 1, wait: 1, only: [only], fps, f, ...more });

Object.assign(CLIPS, {
  /* ---------- pug ---------- */
  donut: waiter('Doughnut', 'pug', 4.4, 20, t => {
    const eat = t < .86, chew = sin(t * TAU * 9), p = pose(SIT, { donut: 1, cx: .05, dx: .18, hp: 2 }); if (eat) { p.hp += 3 * chew; p.dz += .014 * chew; p.hr = 4 * sin(t * TAU * 2); } p.happy = eat ? 0 : 1; p.eye = blink(t, .4, .025); return p; }),
  snooze: waiter('Dozing off', 'pug', 5, 20, t => {
    const d = t < .8 ? ramp(t, 0, .7) : 1 - ramp(t, .8, .84), p = pose(SIT, { snot: 1 }); p.hp = 26 * d; p.dz -= .1 * d; p.dx += .03 * d; p.hr = 7 * d * sin(t * TAU * 2); p.eye = t > .07 && t < .8 ? 0 : 1; p.zzz = t > .14 && t < .78 ? 1 : 0; p.ear = bump(t, .8, .95); p.br = .01 * sin(t * TAU * 3); return p; }),
  /* ---------- husky ---------- */
  howl: waiter('Howling', 'husky', 4, 20, t => {
    const h = ramp(t, .1, .24) * (1 - ramp(t, .76, .88)), p = pose(SIT, { moon: 1 }); p.hp = -40 * h; p.dz += .03 * h; p.mouth = .9 * h; p.eye = 1 - .95 * h; p.say = h; p.hr = 4 * h * sin(t * TAU * 5); p.br = .012 * h * sin(t * TAU * 6); return p; }),
  snow: waiter('Snowfall', 'husky', 5, 20, t => {
    const a = t * TAU, p = pose(SIT, { snow: 1, hp: -16 }), up = bump(t, .42, .58), shake = bump(t, .84, .97); p.hy = 22 * sin(a) * (1 - shake); p.gx = -.7 * sin(a); p.gy = -.7; p.hp -= 14 * up; p.dz += .05 * up; p.mouth = up > .3 ? .8 : 0; p.hr = 5 * sin(a * 2) + 20 * shake * sin(t * 150); p.eye = shake > .1 ? 0 : 1; p.ear = max(0, sin(a * 5)) * .8; return p; }),
  /* ---------- corgi ---------- */
  wiggle: waiter('Happy dance', 'corgi', 2.4, 30, t => {
    const a = t * TAU * 4, s = sin(a), p = pose({ notes: 1, hz: .52, cz: .36, dx: .42, dz: .72, ax: .42, bx: .42, happy: 1 }); p.yaw = 152 + 9 * s; p.roll = 7 * s; p.shift = .045 * s; p.hy = -26 * s; p.hr = 8 * s; p.ts = 40 * s; p.hz += .03 * abs(s); return p; }, { big: 1, aim: 84 }),
  disc: waiter('Frisbee', 'corgi', 3.4, 30, t => {
    const up = bump(t, .28, .5), has = t > .4 && t < .78, p = pose(t < .22 || t > .84 ? {} : { happy: has ? 1 : 0 }, { disc: 1 }); p.lift = .34 * up; p.pit = -16 * bump(t, .28, .42); p.hp = -18 * bump(t, .1, .46); p.hy = t < .4 ? -50 * (1 - ramp(t, .05, .36)) : t > .78 ? 50 * bump(t, .78, 1) : 14 * sin((t - .4) * 40); p.mouth = t > .26 && t < .4 ? .8 : 0; p.ts = 34 * sin(t * TAU * 6); p.ax += .1 * up; p.bx += .1 * up; p.az = p.bz = .16 * up; return p; }),
  /* ---------- dalmatian ---------- */
  hydrant: waiter('Fire hydrant', 'dalmatian', 3, 24, t => {
    const a = t * TAU, lap = bump(t, .3, .7), p = pose(SIT, { hydrant: 1, dz: .89 }); p.hy = 8 * sin(a); p.hr = 5 * sin(a); p.hp = -6 + 8 * lap; p.mouth = lap > .2 ? .5 + .3 * sin(a * 8) : 0; p.happy = lap > .2 ? 0 : 1; p.tw = 30 * sin(a * 4); return p; }, { aim: 38 }),
  soap: waiter('Bubbles', 'dalmatian', 4, 24, t => {
    const a = t * TAU, snap = bump(t, .4, .56), p = pose(SIT, { soap: 1 }); p.hy = 24 * sin(a) * (1 - snap); p.gx = -.8 * sin(a); p.gy = -.6; p.hp = -14 - 12 * snap; p.dz += .06 * snap; p.dx += .06 * snap; p.mouth = snap > .15 && t < .48 ? .9 : 0; p.happy = t > .5 && t < .7 ? 1 : 0; p.tw = 28 * sin(a * 3); return p; }),
  /* ---------- dachshund ---------- */
  hotdog: waiter('Hot dog', 'dachshund', 3, 20, t => {
    const a = t * TAU, p = pose(LOAF, { bun: 1, happy: t > .4 && t < .9 ? 1 : 0 }); p.hr = 7 * sin(a * 2); p.hp = 2 + 4 * sin(a * 2 + 1); p.tw = 20; p.ts = 26 * sin(a * 5); p.ta = 30; p.roll = 2.5 * sin(a * 2); p.eye = blink(t, .2); return p; }, { aim: 22 }),
  sausages: waiter('Sausages', 'dachshund', 3.6, 24, t => {
    const a = t * TAU * 6, p = pose(SIT, { links: 1, dz: .88, hp: 6 }); p.hp += 5 * sin(a); p.dz += .014 * sin(a); p.dx -= .02 * max(0, sin(a)); p.eye = blink(t, .45); p.ts = 24 * sin(a / 2); p.gy = .6; return p; }, { aim: 34 }),
  /* ---------- hamster ---------- */
  wheel: waiter('Wheel', 'hamster', 2.4, 30, t => { const p = CLIPS.run.f(t * 6 % 1); p.wheel = 1; p.lift = .1; p.dz = .8; p.dx = .42; p.eye = blink(t, .5, .03); return p; }, { big: 1, aim: 10 }),
  seeds: waiter('Sunflower seeds', 'hamster', 5, 20, t => {
    const q = t / .14 % 1, on = t < .84, up = on ? ramp(q, .15, .4) * (1 - ramp(q, .9, 1)) : 0, nib = sin(t * 230) * (on && q > .4 ? 1 : 0), p = pose(SIT, { seeds: 1, hp: 10, ax: .24, bx: .24, ay: .05, by: -.05 }); p.az = p.bz = .12 + .62 * up; p.hp += 14 * (1 - up) * (on ? 1 : 0) + 2 * nib; p.dz += .008 * nib; p.cheek = on ? t / .84 : 1 - ramp(t, .9, .98); p.happy = t > .86 ? 1 : 0; p.eye = blink(t, .3, .02); return p; }),
  orb: waiter('Hamster ball', 'hamster', 3, 30, t => { const a = t * TAU, p = walkAt(t * 4 % 1); p.orb = 1; p.shift = .06 * sin(a); p.dz += .015 * sin(a * 8); p.eye = blink(t, .6); return p; }, { big: 1, aim: 46 }),
  /* ---------- bird ---------- */
  sing: waiter('Singing', 'bird', 3.2, 24, t => {
    const b = max(0, sin(t * TAU * 4)), on = t < .88, p = pose({ notes: 1, hp: -14 }); p.mouth = on ? .15 + .8 * b : 0; p.az = p.bz = on ? .16 + .24 * b : 0; p.dz += .03 * b; p.roll = 5 * sin(t * TAU * 2); p.hr = 9 * sin(t * TAU * 2); p.happy = on ? 0 : 1; p.sq = 1 - .03 * b; return p; }),
  swing: waiter('Swing', 'bird', 3, 30, t => {
    const g = 15 * sin(t * TAU), r = g * RAD, p = pose(SIT, { swing: 1 }); p.roll = g; p.shift = 1.4 * sin(r); p.lift = .2 + 1.4 * (1 - cos(r)); p.hr = -g * .6; p.az = p.bz = .16 + .16 * abs(cos(t * TAU)); p.happy = abs(g) > 9 ? 1 : 0; return p; }, { big: 1, aim: 88 }),
  bath: waiter('Bird bath', 'bird', 3.6, 30, t => {
    const on = ramp(t, .14, .2) * (1 - ramp(t, .66, .74)), f = .5 + .5 * sin(t * TAU * 16), p = pose(SIT, { bath: 1, lift: .2 }); p.az = p.bz = on * (.28 + .5 * f); p.sq = 1 - .05 * on * f; p.hr = 8 * on * sin(t * TAU * 8); p.hp = 22 * bump(t, .02, .16); p.happy = on > .5 || t > .8 ? 1 : 0; p.br = .02 * ramp(t, .74, .82) * (1 - ramp(t, .92, 1)); return p; }, { aim: 80 }),
  /* ---------- alligator ---------- */
  swim: waiter('Swimming', 'gator', 4, 20, t => { const a = t * TAU, p = pose({ pond: 1, lift: -.1, hp: -5 }); p.ts = 16 * sin(a * 2); p.tw = 34 * sin(a * 2 - 1); p.hy = 7 * sin(a * 2 + 2); p.lift += .012 * sin(a * 2); p.eye = blink(t, .35); return p; }, { aim: 24 }),
  leap: waiter('Catching fish', 'gator', 3.6, 24, t => {
    const open = ramp(t, .14, .36) * (1 - ramp(t, .45, .49)), chew = t > .52 && t < .8 ? sin(t * 90) : 0, p = pose(SIT, { leap: 1 }); p.mouth = open + .12 * max(0, chew); p.hp = -20 * ramp(t, .14, .36) * (1 - ramp(t, .5, .6)) + 2 * chew; p.dz += .08 * open; p.happy = t > .62 && t < .96 ? 1 : 0; p.tw = 24 * sin(t * TAU * 2); return p; }, { aim: 48 }),
  sunbathe: waiter('Sunbathing', 'gator', 4, 12, t => { const a = t * TAU, p = pose(LOAF, { sun: 1, shades: 1 }); p.hr = 4 * sin(a * 2); p.hp = -4 + 3 * sin(a * 4); p.tw = 40 + 16 * sin(a); p.ts = 10; p.br = .008 * sin(a); return p; }, { aim: 38 }),
  brush: waiter('Brushing teeth', 'gator', 4, 24, t => { const on = t < .8, k = sin(t * TAU * 10), p = pose(SIT, { brush: 1 }); p.mouth = on ? .3 : 0; p.hr = on ? 3 * k : 0; p.hp = on ? -6 : -10; p.happy = on ? 0 : 1; p.eye = blink(t, .3); return p; }, { aim: 54 }),
  /* ---------- gecko ---------- */
  bug: waiter('Catching flies', 'gecko', 4, 30, t => {
    const [y, z] = GNAT(t), hunt = t < .6, p = pose(SIT, { gnat: 1 }); p.hy = hunt ? 36 * y : 36 * GNAT(.6)[0] * (1 - ramp(t, .68, .76)); p.hp = hunt ? -34 * (z - .55) : -34 * (GNAT(.6)[1] - .55) * (1 - ramp(t, .68, .76)); p.gx = hunt ? -y * 1.2 : 0; p.gy = hunt ? -.6 : 0; p.happy = t > .74 && t < .94 ? 1 : 0; p.dz += t > .7 && t < .9 ? .012 * sin(t * 120) : 0; p.tw = 20 * sin(t * TAU * 2); return p; }),
  climb: waiter('Climbing', 'gecko', 3, 24, t => { const a = t * TAU, p = walkAt(t * 3 % 1); Object.assign(p, { wall: 1, yaw: 180, pit: -90, lift: .74 }); p.hy = 16 * sin(a * 3); p.ts = 18 * sin(a * 3 + 1); p.tw = 22 * sin(a * 3); return p; }, { big: 1, aim: 90 }),
  shelter: waiter('Out of the rain', 'gecko', 4, 24, t => { const a = t * TAU, p = pose(SIT, { leaf: 1, hp: -12 }); p.hy = 20 * sin(a); p.gy = -.7; p.gx = -.6 * sin(a); p.eye = min(blink(t, .3), blink(t, .7)); p.tw = 14 * sin(a); return p; }),
  lick: waiter('Licking an eye', 'gecko', 4, 24, t => { const s = t < .5 ? 1 : -1, u = t * 2 % 1, k = bump(u, .22, .78), p = pose(SIT, { lick: 1 }); p.hy = -12 * s * k; p.hr = 9 * s * k; p.eye = k > .75 ? .5 : u > .86 && u < .92 ? 0 : 1; p.gy = -.4 * k; p.tw = 14 * sin(t * TAU); return p; }),
});
function GNAT(t) { const a = t * TAU; return [.6 * cos(a * 2.5), .78 + .2 * sin(a * 4) + .03 * sin(a * 31)]; }

/* ---------- the things ---------- */
const note = (c, x, y, k, col, two) => { c.save(); c.translate(x, y); c.scale(k, k); for (const [w, q] of [[.1, '#fff'], [0, col]]) { c.strokeStyle = c.fillStyle = q; c.lineCap = c.lineJoin = 'round'; c.lineWidth = .035 + w; c.beginPath(); c.moveTo(.05, 0); c.lineTo(.05, -.22); if (two) { c.lineTo(.23, -.26); c.lineTo(.23, -.04); } else c.quadraticCurveTo(.07, -.14, .15, -.11); c.stroke(); for (const X of two ? [0, .18] : [0]) { c.beginPath(); c.ellipse(X, two && X ? -.035 : .005, .058 + w / 2, .044 + w / 2, -.35, 0, TAU); c.fill(); } } c.restore(); };
const flake = (c, x, y, r, a) => { for (const [w, col] of [[.05, '#fff'], [.018, '#5aaeea']]) { c.beginPath(); for (let i = 0; i < 3; i++) { const q = a + i * PI / 3; c.moveTo(x - r * cos(q), y - r * sin(q)); c.lineTo(x + r * cos(q), y + r * sin(q)); } c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = w; c.stroke(); } };
const snowing = (c, t, odd) => { for (let i = odd; i < 14; i += 2) { const q = (t * (1 + i % 3) + i * .377) % 1; faded(c, min(1, q * 8, (1 - q) * 8), () => flake(c, -.85 + 1.7 * (i * .618 % 1) + .05 * sin(q * 9 + i), -1.7 + 1.74 * q, .045 + .012 * (i % 3), q * 3 + i)); } };
const raining = (c, t, odd, dry) => { for (let i = odd; i < 16; i += 2) { const q = (t * (3 + i % 3) + i * .377) % 1, x = -.85 + 1.7 * (i * .618 % 1), y0 = -1.75, y1 = abs(x - dry[0]) < .55 ? dry[1] : .05, y = y0 + (y1 - y0) * q; faded(c, min(1, q * 6), () => line(c, [[x, y - .09], [x, y]], .024, '#4d9fe0', .04)); if (q > .9) faded(c, (1 - q) * 8, () => { dot(c, x - .05, y1 - .03, .014, '#4d9fe0', .015); dot(c, x + .05, y1 - .03, .014, '#4d9fe0', .015); }); } };
const ringAt = (S, x, z, R, y, n = 80) => Array.from({ length: n + 1 }, (_, i) => flat(S.pt(x + R * cos(i / n * TAU), y, z + R * sin(i / n * TAU))));

Object.assign(BEHIND, {
  moon(c, p, S, t, ink, k) {
    const h = flat(S.H), x = S.F[0] < 0 ? .56 : -.56, y = h[1] - .5, R = .25 * k; c.beginPath(); c.arc(x, y, R, 0, TAU); ringed(c, '#ffdf7a'); for (const [a, b, q] of [[-.09, -.06, .05], [.08, .05, .065], [-.05, .11, .035]]) oval(c, x + a * k, y + b * k, q * k, q * k, '#f2c653');
    for (const [a, b, i] of [[-.42, -.12, 0], [.36, -.26, 1], [-.3, .3, 2]]) star(c, x + a, y + b, .03 + .012 * sin(t * TAU * 2 + i * 2), 0, '#ffdf7a');
  },
  snow(c, p, S, t) { snowing(c, t, 0); },
  bun(c, p, S, t, ink, k) { const n = near(S); line(c, [flat(S.pt(-.56, -.17 * n, .2)), flat(S.pt(.27, -.17 * n, .2))], .36 * k, '#d9964a', .13); },
  wheel(c, p, S, t, ink, k) {
    const y = -.25 * near(S), Z = .7, R = .68, hub = flat(S.pt(.04, y, Z)); for (const x of [-.5, .58]) line(c, [hub, flat(S.pt(x, y, -.02))], .06, '#8d93a3', .09);
    line(c, ringAt(S, .04, Z, R, y), .06, '#ff7d95', .09); for (let i = 0; i < 6; i++) { const a = i * PI / 3 - t * TAU * 2; line(c, [hub, flat(S.pt(.04 + R * cos(a), y, Z + R * sin(a)))], .022, '#ffc4ce', 0); }
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18 - t * TAU * 2, z = sin(a); if (z < .25) line(c, [flat(S.pt(.04 + R * cos(a), y, Z + R * z)), flat(S.pt(.04 + R * cos(a), -y, Z + R * z))], .034, '#ffb0be', .03); } dot(c, hub[0], hub[1], .06, '#ff7d95', .03);
  },
  swing(c, p, S, t, ink, k) { const Y = -1.92; line(c, [[-.52, Y], [.52, Y]], .07, '#9a6a44', .09); const ends = [-.36, .36].map(y => flat(S.pt(0, y, .03))).sort((a, b) => a[0] - b[0]); ends.forEach((e, i) => line(c, [[i ? .36 : -.36, Y], e], .022, '#c9a27a', .05)); line(c, ends, .06, '#9a6a44', .09); },
  bath(c, p, S, t, ink, k) { c.beginPath(); c.ellipse(0, -.27, .64 * k, .2 * k, 0, 0, TAU); ringed(c, '#aeb6c4'); oval(c, 0, -.265, .57 * k, .155 * k, '#7cc6f0'); },
  pond(c, p, S, t, ink, k) { const [x, y] = flat(S.pt(-.15, 0, .16)); c.beginPath(); c.ellipse(x, y, 1.42 * k, .36 * k, 0, 0, TAU); ringed(c, '#63b7e8'); oval(c, x - .75, y - .2, .13, .042, '#4f9f4a'); oval(c, x - .75, y - .225, .035, .025, '#ff9fb5'); },
  leap(c, p, S, t, ink, k) { const [x, y] = flat(S.at(.85, .4 * near(S), 0)); c.beginPath(); c.ellipse(x, y, .24 * k, .085 * k, 0, 0, TAU); ringed(c, '#63b7e8'); oval(c, x, y + .008, .16, .05, '#8fd0f2'); },
  sun(c, p, S, t, ink, k) {
    const e = .5, a = -1.25, b = .78, at = (x, y) => flat(S.pt(x, y, 0)), quad = (x0, x1, col, rim) => { c.beginPath(); [[x0, -e], [x1, -e], [x1, e], [x0, e]].forEach(([x, y], i) => { const v = at(x, y); i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]); }); c.closePath(); if (rim) ringed(c, col); else { c.fillStyle = col; c.fill(); } };
    quad(a, b, '#ffd9df', 1); for (let i = 0; i < 5; i++) quad(a + .08 + i * .41, a + .27 + i * .41, '#ff7d95');
    const X = S.F[0] < 0 ? .72 : -.72, Y = -1.32, R = .17 * k; for (const [w, col] of [[.12, '#fff'], [.05, '#ffc93c']]) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + t * TAU / 8; c.moveTo(X + (R + .07) * cos(q), Y + (R + .07) * sin(q)); c.lineTo(X + (R + .14) * cos(q), Y + (R + .14) * sin(q)); } c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = w; c.stroke(); } dot(c, X, Y, R, '#ffc93c', .04);
  },
  wall(c, p, S, t, ink, k) {
    const w = .4 * k, top = -2.1, end = .1; c.beginPath(); c.roundRect(-w, top, w * 2, end - top, .1); ringed(c, '#b98556'); c.save(); c.clip();
    for (let i = 0; i < 9; i++) { const y = top + ((i / 9 + t) % 1) * (end - top + .2), x = -w + .12 + (i * .37 % 1) * (w * 2 - .24); line(c, [[x, y - .08], [x + .012, y + .08]], .028, '#96683f', 0); } c.restore();
    for (let i = 0; i < 3; i++) { const q = (i / 3 + t) % 1, y = top + .12 + q * (end - top - .3), s = i % 2 ? 1 : -1; faded(c, min(1, q * 9, (1 - q) * 9), () => { c.save(); c.translate(s * (w + .02), y); c.scale(s, 1); c.rotate(-.35); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.1, -.13, .27, 0); c.quadraticCurveTo(.1, .11, 0, 0); c.closePath(); ringed(c, '#58a852', .08); c.restore(); }); }
  },
  leaf(c, p, S, t, ink, k) { const h = flat(S.H), n = [h[0], h[1] - .62]; raining(c, t, 0, n); const g = flat(S.pt(-.2, -.5 * near(S), 0)); c.beginPath(); c.moveTo(g[0], g[1]); c.quadraticCurveTo(g[0] - .1 * near(S), n[1] + .2, n[0], n[1]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .13; c.stroke(); c.strokeStyle = '#3f8f45'; c.lineWidth = .05; c.stroke(); },
});
Object.assign(FRONT, {
  donut(c, p, S, t, ink, k) {
    if (t > .86) return; const eaten = floor(t / .86 * 7) / 7, m = flat(S.onHead(.38, 0, -.2)), R = .15 * k * min(1, t / .05 + .2), h = PI * eaten * .96 + .001, y = m[1] + R * (.95 - .9 * eaten), arc = (w, col, over) => { const g = max(.001, h - over); if (PI - g < .02) return; c.beginPath(); c.arc(m[0], y, R, -PI / 2 + g, -PI / 2 - g + TAU); c.lineCap = 'butt'; c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    arc(.25, '#fff', .32); arc(.15, '#d99a56', 0); arc(.105, '#ff8fb4', 0); for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i + .5) / 9 * TAU, off = abs(((a + PI / 2 + PI) % TAU) - PI); if (min(i + .5, 8.5 - i) / 9 * TAU < h + .1) continue; c.save(); c.translate(m[0] + R * cos(a), y + R * sin(a)); c.rotate(i * 1.9); c.fillStyle = ['#fff', '#3350e8', '#ffd447'][i % 3]; c.fillRect(-.018, -.006, .036, .012); c.restore(); }
    for (let i = 0; i < 3; i++) { const q = (t * 7 + i / 3) % 1; faded(c, 1 - q, () => oval(c, m[0] + (i - 1) * .1 * (1 + q), m[1] + .06 + .3 * q * q, .015, .015, '#d99a56')); }
  },
  snot(c, p, S, t, ink, k) {
    const [x, y] = flat(S.onHead(S.B.nose[0] + .03, .05, S.B.nose[1] - .02)), r = t > .1 && t < .8 ? .15 * abs(sin((t - .1) / .7 * PI * 2.5)) * k : 0; if (r > .012) { oval(c, x, y + r * .6, r + .02, r + .02, '#fff'); oval(c, x, y + r * .6, r, r, '#bfe6fb'); oval(c, x - r * .35, y + r * .25, r * .24, r * .24, '#fff'); }
    const pop = bump(t, .8, .88); if (pop > .05) for (let i = 0; i < 6; i++) { const a = i * TAU / 6; line(c, [[x + .1 * cos(a), y + .08 + .1 * sin(a)], [x + (.1 + .07 * pop) * cos(a), y + .08 + (.1 + .07 * pop) * sin(a)]], .022, '#5db7ef', .04); }
  },
  snow(c, p, S, t, ink, k) { const s = ramp(t, .05, .8) * (1 - ramp(t, .86, .92)), [x, y] = flat(S.onHead(-.02, 0, S.B.skull[1] - .005)); if (s > .05) { c.beginPath(); c.ellipse(x, y + .02, .15, .075 * s + .01, 0, PI, TAU); c.quadraticCurveTo(x, y + .05, x - .15, y + .02); c.closePath(); c.fillStyle = '#eef7ff'; c.fill(); c.strokeStyle = '#a9d3f3'; c.lineWidth = .014; c.stroke(); } const f = bump(t, .84, .97); if (f) drops(c, x, y, (t - .84) / .13 * .9, 7, .5, .2, '#d6ebfb'); snowing(c, t, 1); },
  notes(c, p, S, t, ink, k) { const h = flat(S.H), s = S.F[0] < 0 ? -1 : 1; for (let i = 0; i < 3; i++) { const q = (t * 2 + i / 3) % 1; faded(c, sin(PI * q) * k, () => note(c, h[0] + s * (.34 + .24 * q + .05 * sin(q * 9 + i)), h[1] - .02 - .72 * q, .85 + .25 * (i % 2), i === 1 ? '#ff5a78' : ink.accent, i % 2)); } },
  disc(c, p, S, t, ink, k) {
    const m = flat(S.onHead(S.B.snout[1] + .1, 0, -.12)), from = flat(S.at(.75, 1.15, .8)), to = flat(S.at(.7, -1.15, .9)), mix2 = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
    const q = t < .4 ? ramp(t, 0, .4) : ramp(t, .78, 1), v = t < .4 ? mix2(from, m, t / .4) : t < .78 ? m : mix2(m, to, (t - .78) / .22), up = t < .4 ? .3 * sin(PI * t / .4) : t < .78 ? 0 : .22 * sin(PI * (t - .78) / .22), tilt = t < .4 ? -.25 : t < .78 ? 0 : .25;
    faded(c, min(1, t * 9, (1 - t) * 9) * k, () => { c.save(); c.translate(v[0], v[1] - up); c.rotate(tilt); c.beginPath(); c.ellipse(0, 0, .2, .07, 0, 0, TAU); ringed(c, '#ff5a5f'); oval(c, 0, -.012, .125, .036, '#ff8d8f'); c.restore(); });
  },
  hydrant(c, p, S, t, ink, k) {
    const [x, y] = flat(S.at(.74, 0, 0)), red = '#e5484d', deep = '#b92f38'; c.save(); c.translate(x, y); c.scale(k, k);
    c.beginPath(); c.roundRect(-.17, -.08, .34, .1, .03); c.roundRect(-.125, -.5, .25, .46, .03); c.moveTo(-.15, -.47); c.arc(0, -.47, .15, PI, TAU); c.closePath(); c.roundRect(-.21, -.38, .42, .12, .04); c.roundRect(-.04, -.68, .08, .1, .02); ringed(c, red); c.fillStyle = deep; c.fillRect(-.15, -.485, .3, .035); oval(c, 0, -.32, .062, .062, deep); oval(c, 0, -.32, .03, .03, '#ffb3b0'); c.restore();
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const q = (t * 3 + i / 7) % 1; faded(c, (1 - q * q) * k, () => dot(c, x + s * (.22 + .34 * q), y - .32 - .5 * q * (1.15 - q) * 1.7 + .32 * q * q, .034 - .008 * q, '#5db7ef', .025)); }
    const h = flat(S.onHead(-.02, 0, S.B.skull[1] - .06)), L = flat(S.onHead(-.02, .2, S.B.skull[1] - .06)), a = atan2(L[1] - h[1], L[0] - h[0]); c.save(); c.translate(h[0], h[1]); c.rotate(cos(a) < 0 ? a + PI : a); c.scale(k, k);
    c.beginPath(); c.moveTo(-.22, 0); c.bezierCurveTo(-.2, -.25, .2, -.25, .22, 0); c.closePath(); c.ellipse(0, .01, .31, .075, 0, 0, TAU); ringed(c, red, .1); c.beginPath(); c.moveTo(0, -.18); c.quadraticCurveTo(.03, -.1, 0, 0); c.strokeStyle = deep; c.lineWidth = .03; c.stroke(); c.beginPath(); c.moveTo(0, -.13); c.lineTo(.062, -.1); c.lineTo(.045, -.025); c.lineTo(0, .005); c.lineTo(-.045, -.025); c.lineTo(-.062, -.1); c.closePath(); c.fillStyle = '#ffd447'; c.fill(); c.restore();
  },
  soap(c, p, S, t, ink, k) {
    for (let i = 0; i < 7; i++) { const q = (t + i * .143) % 1, x = -.75 + 1.5 * (i * .618 % 1) + .07 * sin(q * 8 + i), y = .02 - 1.65 * q, r = (.06 + .03 * (i % 3)) * min(1, q * 7); faded(c, min(1, (1 - q) * 7) * k, () => { oval(c, x, y, r + .012, r + .012, 'rgba(255,255,255,.95)'); oval(c, x, y, r, r, '#c9ebfb'); c.beginPath(); c.arc(x, y, r * .68, PI * 1.05, PI * 1.5); c.strokeStyle = '#fff'; c.lineWidth = .022; c.lineCap = 'round'; c.stroke(); c.beginPath(); c.arc(x, y, r * .75, .1, .9); c.strokeStyle = '#f5b8dc'; c.lineWidth = .018; c.stroke(); }); }
    const f = flat(S.onHead(S.B.snout[1] + .14, 0, -.06)), pop = bump(t, .47, .56); if (t < .47 && t > .2) { const r = .085; faded(c, ramp(t, .2, .26), () => { oval(c, f[0], f[1] - .02, r + .012, r + .012, '#fff'); oval(c, f[0], f[1] - .02, r, r, '#c9ebfb'); oval(c, f[0] - .03, f[1] - .05, .018, .018, '#fff'); }); } if (pop > .05) for (let i = 0; i < 7; i++) { const a = i * TAU / 7; line(c, [[f[0] + .1 * cos(a), f[1] + .1 * sin(a)], [f[0] + (.1 + .08 * pop) * cos(a), f[1] + (.1 + .08 * pop) * sin(a)]], .022, '#5db7ef', .04); }
  },
  bun(c, p, S, t, ink, k) {
    const n = near(S), a = flat(S.pt(-.56, .25 * n, .05)), b = flat(S.pt(.27, .25 * n, .05)); line(c, [a, b], .27 * k, '#e8ae66', .12); line(c, [[a[0], a[1] - .06], [b[0], b[1] - .06]], .035, '#f6cf98', 0);
    line(c, Array.from({ length: 41 }, (_, i) => flat(S.pt(-.5 + .72 * i / 40, .06 * sin(i * .95) + .05 * n, .2 + S.hipR * .95))), .045 * k, '#ffd23f', 0);
  },
  links(c, p, S, t, ink, k) {
    const m = flat(S.onHead(S.B.mouth[0] + .01, 0, S.B.mouth[1] + .02)), path = [m, [m[0] + (S.F[0] < 0 ? -.05 : .05), m[1] + .2], flat(S.at(.68, .02, .06)), flat(S.at(1.0, .3, .05)), flat(S.at(1.28, .34, .05))], seg = path.slice(1).map((v, i) => hypot(v[0] - path[i][0], v[1] - path[i][1]));
    const spot = d => { let i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const q = clamp(d / seg[i], 0, 1); return [path[i][0] + (path[i + 1][0] - path[i][0]) * q, path[i][1] + (path[i + 1][1] - path[i][1]) * q]; }, total = seg.reduce((a, b) => a + b), go = t * 3 % 1, step = .25;
    line(c, Array.from({ length: 14 }, (_, i) => spot(total * i / 13)), .02, '#a5402d', .06);
    for (let i = ceil(total / step); i >= 0; i--) { const d = (i + 1 - go) * step - .1, a = max(0, d - .075), b = d + .075; if (b <= 0 || a > total - .05) continue; faded(c, min(1, (total - d) * 9) * k, () => { const A = spot(a), B = spot(min(b, total)); line(c, [A, B], .1, '#c9553c', .08); line(c, [[A[0] - .018, A[1] - .022], [B[0] - .018, B[1] - .022]], .018, '#ec9478', 0); }); }
  },
  wheel(c, p, S, t, ink, k) { line(c, ringAt(S, .04, .7, .68, .25 * near(S)), .05, '#ff7d95', .08); },
  seeds(c, p, S, t, ink, k) {
    const seed = (x, y, a, q) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(q, q); c.beginPath(); c.moveTo(0, -.085); c.bezierCurveTo(.06, -.02, .05, .06, 0, .065); c.bezierCurveTo(-.05, .06, -.06, -.02, 0, -.085); c.closePath(); ringed(c, '#2e2a27', .06); c.beginPath(); c.moveTo(0, -.05); c.lineTo(0, .045); c.moveTo(-.022, -.01); c.lineTo(-.02, .035); c.moveTo(.022, -.01); c.lineTo(.02, .035); c.strokeStyle = '#d9d3c7'; c.lineWidth = .01; c.stroke(); c.restore(); };
    const left = t < .84 ? 5 - floor(t / .14) : t > .96 ? 5 : 0, q = t / .14 % 1; for (let i = 0; i < left; i++) { const v = flat(S.at(.66 + .05 * (i % 2), (i - 2) * .15, .02)); faded(c, t > .96 ? (t - .96) * 25 : 1, () => seed(v[0], v[1], i * 1.3, 1)); }
    if (t < .84 && q > .32) { const v = flat(S.onHead(.34, 0, -.17)); seed(v[0], v[1] + .03, .1 * sin(t * 200), 1 - .75 * ramp(q, .45, 1)); }
  },
  orb(c, p, S, t, ink, k) {
    const [x, y] = flat(S.pt(.02, 0, .5)), R = .76 * k, a = -t * TAU; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = 'rgba(150,214,250,.2)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .075; c.stroke(); c.strokeStyle = '#6fbdea'; c.lineWidth = .028; c.stroke();
    c.save(); c.translate(x, y); c.rotate(a); for (let i = 0; i < 6; i++) { const q = i * PI / 3; for (const r of [.86, .93]) oval(c, R * r * cos(q), R * r * sin(q), .017, .017, '#6fbdea'); } c.beginPath(); c.arc(0, 0, R * .2, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .02; c.stroke(); c.restore();
    c.beginPath(); c.arc(x, y, R * .8, PI * 1.12, PI * 1.36); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .055; c.lineCap = 'round'; c.stroke(); c.beginPath(); c.arc(x, y, R * .8, PI * 1.42, PI * 1.46); c.stroke();
  },
  bath(c, p, S, t, ink, k) {
    c.save(); c.scale(k, k); c.beginPath(); c.moveTo(-.64, -.27); c.bezierCurveTo(-.6, .02, -.3, .1, -.2, .13); c.lineTo(.2, .13); c.bezierCurveTo(.3, .1, .6, .02, .64, -.27); c.bezierCurveTo(.5, -.02, -.5, -.02, -.64, -.27); c.closePath(); ringed(c, '#c3cad6'); c.beginPath(); c.moveTo(-.54, -.22); c.bezierCurveTo(-.4, -.06, .4, -.06, .54, -.22); c.strokeStyle = '#aeb6c4'; c.lineWidth = .03; c.stroke(); c.restore();
    if (p.az > .2) { drops(c, -.3, -.3, t * 5 % 1, 6, .5, .5); drops(c, .3, -.3, (t * 5 + .5) % 1, 6, .5, .5); }
  },
  pond(c, p, S, t, ink, k) {
    const [x, y] = flat(S.pt(-.15, 0, .16)), rx = 1.42 * k, ry = .36 * k, wave = i => .022 * sin(i * .9 + t * TAU * 2); c.beginPath(); c.moveTo(x - rx, y); for (let i = 0; i <= 24; i++) c.lineTo(x - rx + 2 * rx * i / 24, y + .02 + wave(i) * sin(PI * i / 24)); c.ellipse(x, y, rx, ry, 0, 0, PI); c.closePath(); c.fillStyle = '#74c2ee'; c.fill();
    for (const [a, b, w] of [[-.7, .15, .18], [.1, .24, .26], [.75, .12, .16], [-.25, .1, .12]]) { const d = .05 * sin(t * TAU * 2 + a * 5); c.beginPath(); c.moveTo(x + a - w + d, y + b); c.quadraticCurveTo(x + a + d, y + b + .035, x + a + w + d, y + b); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .024; c.stroke(); }
  },
  leap(c, p, S, t, ink, k) {
    const s = flat(S.at(.85, .4 * near(S), 0)), m = flat(S.onHead(S.B.jaws[1] - .06, 0, -.06)), q = clamp((t - .12) / .34, 0, 1); drops(c, s[0], s[1] - .02, clamp((t - .1) / .24, 0, .99), t > .1 && t < .34 ? 6 : 0, .22, .16);
    if (t > .1 && t < .47) { const at = z => [s[0] + (m[0] - s[0]) * z, s[1] + (m[1] - s[1]) * z - 1.1 * z * (1 - z)], v = at(q), w = at(min(1, q + .03)), a = atan2(w[1] - v[1], w[0] - v[0]); c.save(); c.translate(v[0], v[1]); c.rotate(q > .97 ? 0 : a); const z = min(1, q * 8 + .2) * (q > .9 ? 1 - (q - .9) * 5 : 1); c.scale(z, cos(a) < 0 ? -z : z); c.beginPath(); c.ellipse(0, 0, .12, .072, 0, 0, TAU); c.moveTo(-.09, 0); c.lineTo(-.2, -.075 + .02 * sin(t * 160)); c.lineTo(-.2, .075 + .02 * sin(t * 160)); c.closePath(); ringed(c, '#ff8a2b', .08); oval(c, .055, -.02, .016, .016, '#25101b'); c.restore(); }
    if (t > .6 && t < .95) { const z = (t - .6) / .35; faded(c, sin(PI * z), () => { const X = m[0], Y = m[1] - .2 - .4 * z; oval(c, X, Y, .062, .062, '#fff'); oval(c, X, Y, .048, .048, '#bfe6fb'); oval(c, X - .015, Y - .016, .013, .013, '#fff'); }); }
  },
  sun(c, p, S, t, ink, k) { const [x, y] = flat(S.pt(.5, .72 * near(S), 0)); line(c, [[x + .03, y - .2], [x + .12, y - .43], [x + .19, y - .45]], .026, '#ff5a78', .05); c.beginPath(); c.moveTo(x - .11, y - .3); c.lineTo(x + .11, y - .3); c.lineTo(x + .08, y); c.lineTo(x - .08, y); c.closePath(); ringed(c, '#e8f5fc', .09); c.beginPath(); c.moveTo(x - .102, y - .22); c.lineTo(x + .102, y - .22); c.lineTo(x + .078, y - .015); c.lineTo(x - .078, y - .015); c.closePath(); c.fillStyle = '#ffab3d'; c.fill(); dot(c, x - .1, y - .3, .06, '#ffd447', .025); oval(c, x - .1, y - .3, .035, .035, '#ffe98f'); },
  brush(c, p, S, t, ink, k) {
    const n = near(S), on = t < .8, x = .26 + .26 * (.5 + .5 * sin(t * TAU * 10)), v = flat(S.onHead(x, .15 * n, -.085)), d = S.F[0] < 0 ? -1 : 1;
    if (on) { for (let i = 0; i < 7; i++) { const q = flat(S.onHead(.16 + .07 * i, .14 * n, -.1)), r = (.026 + .014 * sin(t * 40 + i * 2)) * ramp(t, .04 + i * .05, .2 + i * .05); if (r > .01) dot(c, q[0], q[1] + .02, r, '#eef7ff', .012); } line(c, [[v[0] - .05 * d, v[1] + .035], [v[0] + .46 * d, v[1] + .16]], .05, ink.accent, .07); line(c, [[v[0] - .04 * d, v[1]], [v[0] + .06 * d, v[1] + .02]], .06, '#fff', 0); line(c, [[v[0] - .04 * d, v[1] - .012], [v[0] + .06 * d, v[1] + .008]], .022, '#9fd8f7', 0); }
    else { const q = flat(S.onHead(S.B.jaws[1] + .06, .06 * n, -.06)), z = bump(t, .82, .99); if (z > .05) star(c, q[0], q[1], .085 * z, t * 8, '#ffe27a'); }
  },
  gnat(c, p, S, t, ink, k) {
    const m = flat(S.onHead(.34, 0, -.085)), g = GNAT(min(t, .6)), f = flat(S.at(.62, g[0], g[1])), out = t < .6 ? 0 : t < .64 ? (t - .6) / .04 : t < .7 ? 1 - (t - .64) / .06 : 0, tip = [m[0] + (f[0] - m[0]) * out, m[1] + (f[1] - m[1]) * out];
    if (out > .02) { line(c, [m, tip], .042, '#f0708a', .05); dot(c, tip[0], tip[1], .042, '#f0708a', .02); } if (t < .7) { const v = t < .64 ? f : tip; faded(c, min(1, t * 12) * k, () => { const w = t < .62 ? sin(t * 700) : 0; for (const s of [1, -1]) { c.save(); c.translate(v[0], v[1] - .02); c.rotate(s * (.7 + .3 * w)); c.beginPath(); c.ellipse(0, -.055, .028, .055, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.fillStyle = 'rgba(120,170,210,.5)'; c.fill(); c.restore(); } dot(c, v[0], v[1], .038, '#25202b', .022); }); }
  },
  leaf(c, p, S, t, ink, k) {
    const h = flat(S.H), x = h[0], y = h[1] - .62; c.save(); c.translate(x, y); c.rotate(.04 * sin(t * TAU * 2)); c.scale(k, k); c.beginPath(); c.moveTo(-.66, .12); c.bezierCurveTo(-.5, -.24, .3, -.3, .7, .08); c.bezierCurveTo(.4, .02, .2, .12, .02, .06); c.bezierCurveTo(-.2, .14, -.4, .04, -.66, .12); c.closePath(); ringed(c, '#58b356'); c.beginPath(); c.moveTo(-.55, .08); c.quadraticCurveTo(0, -.16, .6, .05); for (const [a, b, d, e] of [[-.25, -.03, -.33, -.09], [0, -.06, -.06, -.14], [.25, -.05, .24, -.12]]) { c.moveTo(a, b); c.lineTo(d, e); } c.strokeStyle = '#3f8f45'; c.lineWidth = .022; c.lineCap = 'round'; c.stroke(); c.restore(); raining(c, t, 1, [x, y - .08]);
  },
  lick(c, p, S, t, ink, k) {
    const s = t < .5 ? 1 : -1, q = bump(t * 2 % 1, .22, .78); if (q < .04) return; const E = S.B.eye.at, a = flat(S.onHead(.34, .02 * s, -.085)), m = flat(S.onHead(.46, .3 * s, -.04)), b = flat(S.onHead(E[0] + .05, (E[1] + .02) * s, E[2] + .01)), z = min(1, q * 1.25);
    line(c, Array.from({ length: 13 }, (_, i) => { const u = i / 12 * z; return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]]; }), .062, '#f0708a', .045);
  },
});
}

// AgentPal zoo: what the dog breeds, the hamster, the bird, the alligator, the gecko, the capybara, the wombat, the frog, the axolotl and Yippee do while an agent works.
// Each one is a clip, as in rig.js, plus the thing it plays with: BEHIND is drawn before the animal and FRONT after it.
// A drawing gets (canvas, pose, skeleton, t, colours). S.at(x, y, z) is a spot ahead of the animal, S.onHead(...) one that moves with its head.
{
const ramp = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1)), bump = (t, a, b) => t < a || t > b ? 0 : sin((t - a) / (b - a) * PI);
const near = S => S.side[1] > 0 ? 1 : -1;                 // which side of the animal is turned to the camera
const inPlace = (S, x, y, z) => { const [a, b] = unit([S.fore[0], S.fore[1], 0]); return flat([a * x - b * y, b * x + a * y, z]); };   // a spot that stays put when the animal rolls, sinks or jumps
const line = (c, pts, w, col, rim = .075) => { c.beginPath(); pts.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.lineCap = c.lineJoin = 'round'; if (rim) { c.strokeStyle = '#fff'; c.lineWidth = w + rim; c.stroke(); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const dot = (c, x, y, r, col, rim = .03) => { if (rim) oval(c, x, y, r + rim, r + rim, '#fff'); oval(c, x, y, r, r, col); };
const faded = (c, a, fn) => { if (a <= .01) return; c.save(); c.globalAlpha *= a; fn(); c.restore(); };
const drops = (c, x, y, t, n, wide, high, col = '#5db7ef') => { for (let i = 0; i < n; i++) { const q = (t + i / n) % 1, a = (i / (n - 1) - .5) * 2; faded(c, 1 - q * q, () => dot(c, x + a * wide * q, y - high * 4 * q * (1 - q) * (1 - .4 * abs(a)), .026, col, .022)); } };
const waiter = (name, only, s, fps, f, more) => ({ name, n: Math.round(s * 12), s, loop: 1, wait: 1, only: [only], fps, f, ...more });

// One big "yippee": down, up with everything in the air, a smaller hop, and done. It does the same once when an agent finishes.
const YAY = t => {
  const down = bump(t, .06, .2) + .5 * bump(t, .46, .54), up = bump(t, .17, .47), hop = bump(t, .52, .7), air = max(up, .5 * hop), p = pose({ party: 1 }); p.sq = 1 - .12 * down; p.dz -= .05 * down; p.lift = .62 * up + .26 * hop; p.pit = -12 * air;
  p.ax += .12 * air; p.bx += .12 * air; p.az = p.bz = .34 * air; p.ay += .14 * air; p.by -= .14 * air; p.mz = p.nz = .05 * air; p.mx -= .06 * air; p.nx -= .06 * air; p.hr = 9 * sin(t * TAU * 5) * bump(t, .5, .95); p.hp = -10 * air; return p;
};
CLIPS.cheer = { name: 'Cheer', n: 30, s: 2.4, hidden: 1, f: YAY };
const PAPER = ['#ff4f6d', '#ffc93c', '#3fc46b', '#4d7dff', '#b86bff', '#ff8a2b'];
function confetti(c, t, at, n, seed = 0, front = 2) {               // t: 0 to 1, from two poppers on the ground. It falls and fades.
  if (t <= 0 || t >= 1) return;
  for (let i = 0; i < n; i++) {
    if (front < 2 && (i % 7 < 2) !== !!front) continue;     // most of it falls behind, so the face stays clear
    const r = v => { const x = sin((i + 1) * 12.9898 * v + seed) * 43758.5453; return x - floor(x); }, side = i % 2 ? 1 : -1, T = t * 1.75, vx = -side * (.25 + 1.35 * r(1)), vy = -2.9 - 1.6 * r(2), drag = (1 - exp(-1.7 * T)) / 1.7, x = clamp(at[0] + side * .95 + vx * drag * 1.25, -1.95, 1.95), y = min(at[1] + .08 * r(3), at[1] + vy * drag * 1.15 + 1.15 * T * T * (.6 + .5 * r(4)) + .04 * sin(T * 9 + i)), rest = y >= at[1], spin = rest ? 1 : cos(T * (7 + 7 * r(5)) + i);
    faded(c, min(1, (1 - t) * 4) * min(1, t * 14), () => { c.save(); c.translate(x, y); c.rotate(r(6) * TAU + (rest ? 0 : T * 3)); c.scale(1, .35 + .65 * abs(spin)); const w = i % 5 ? .036 : .024; c.beginPath(); if (i % 3 === 2) c.arc(0, 0, w, 0, TAU); else c.roundRect(-w * 1.25, -w * .8, w * 2.5, w * 1.6, .01); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .034; c.stroke(); c.fillStyle = PAPER[i % 6]; c.fill(); c.restore(); });
  }
}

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
  wheel: waiter('Wheel', 'hamster', 2.4, 30, t => {       // seven strides for each turn of the wheel, so its feet move as fast as the rungs
    const p = pose({ wheel: 1, lift: .17, dx: .42, dz: .82, ay: .15, by: -.15, my: .16, ny: -.16 }), a = t * 7 * TAU, s = sin(a);
    p.hx -= .05 * s; p.cx += .04 * s; p.hz += .16 * s; p.cz -= .13 * s; p.lift += .035 * abs(cos(a)); p.dz -= .05 * s; p.hp = 5 * s - 4; p.hr = 3 * sin(t * TAU * 2); p.ear = .5 + .5 * cos(a); p.cheek = .12 + .12 * cos(a * 2); p.eye = blink(t, .5, .03);
    for (const [k, at, lead] of [['a', 'cx', 0], ['b', 'cx', .5], ['m', 'hx', .54], ['n', 'hx', .04]]) {
      const q = (t * 7 + lead) % 1, down = q < .5, x = down ? .2 - .8 * q : -.2 * cos((q - .5) * TAU), world = p[at] * .6 + (at === 'cx' ? .06 : -.03) + x;
      p[k + 'x'] = p[at] + (world - p[at] * .6) / .78; p[k + 'z'] = (WHEEL.track(world) - p.lift + (down ? 0 : .13 * sin((q - .5) * TAU))) / .558;
    }
    return p; }, { big: 1, aim: 14 }),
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
  spin: waiter('Barrel roll', 'gator', 4.4, 30, t => {   // over once, a rest, and back again
    const a = t * TAU, p = pose({ pond: 1, lift: -.07, hp: -5 }); p.roll = 360 * (ramp(t, .12, .38) - ramp(t, .62, .88)); const go = bump(t, .1, .4) + bump(t, .6, .9); p.lift += .07 * go; p.ts = 14 * sin(a * 2); p.tw = 26 * sin(a * 2 - 1); p.happy = t > .4 && t < .58 || t > .9 ? 1 : 0; p.eye = go > .3 ? 0 : 1; p.ax += .06 * go; p.bx += .06 * go; return p; }, { big: 1, aim: 22 }),
  dentist: waiter('Tooth check', 'gator', 6, 24, t => {
    const open = ramp(t, .02, .1) * (1 - ramp(t, .87, .92)), p = pose(SIT, { wren: 1 }); p.mouth = 1.35 * open; p.hp = -24 * open; p.dz += .2 * open; p.gx = -.5 * open; p.gy = .5 * open; p.eye = blink(t, .34, .02) * blink(t, .62, .02); p.happy = t > .92 ? 1 : 0; p.hr = 1.5 * sin(t * TAU * 3) * open; p.tw = 24 * sin(t * TAU * 2); return p; }, { aim: 40 }),
  balloons: waiter('Popping balloons', 'gator', 5.4, 30, t => {
    const q = t * 3 % 1, open = ramp(q, .22, .5) * (1 - ramp(q, .56, .6)), jump = bump(q, .44, .74), p = pose(SIT, { balloon: 1 }); p.mouth = 1.25 * open; p.hp = -24 * ramp(q, .1, .5) * (1 - ramp(q, .62, .8)); p.dz += .1 * open + .13 * jump; p.dx += .1 * jump; p.az = p.bz = .1 * jump; p.happy = q > .66 && q < .95 ? 1 : 0; p.gy = -.6 * (1 - jump); p.ts = 22 * sin(t * TAU * 6); p.tw = 14; return p; }, { aim: 44 }),
  duck: waiter('Rubber duck', 'gator', 6, 24, t => {     // creeps up with only its eyes showing, then comes up under the duck
    const a = t * TAU, up = ramp(t, .4, .5) * (1 - ramp(t, .86, .96)), creep = -.12 * (1 - ramp(t, .06, .4)) - .12 * ramp(t, .88, .99), p = pose({ pond: 1, duck: 1, lift: -.17 + .14 * up, hp: 2 - 9 * up }); for (const k of ['hx', 'cx', 'dx', 'ax', 'bx', 'mx', 'nx']) p[k] += creep; p.lift += .01 * sin(a * 3); p.ts = 10 * sin(a * 3); p.tw = 22 * sin(a * 3 - 1); p.happy = t > .5 && t < .86 ? 1 : 0; p.hr = 5 * up * sin(a * 4); p.eye = blink(t, .22, .02); return p; }, { aim: 24 }),
  /* ---------- yippee ---------- */
  yay: waiter('Yippee!', 'yippee', 3.4, 30, t => YAY(t), { big: 1, aim: 62 }),
  bouncer: waiter('Trampoline', 'yippee', 5.2, 30, t => {   // four bounces: up, a somersault, up, and a somersault back
    const i = floor(t * 4), q = t * 4 % 1, air = 4 * q * (1 - q), p = pose({ bouncer: 1 }), turn = ramp(q, .16, .84); p.lift = .3 + (i % 2 ? .95 : .55) * air - .1 * (1 - ramp(air, 0, .25)); p.pit = i === 1 ? 360 * turn : i === 3 ? 360 * (1 - turn) : i === 2 ? 360 : 0;
    p.sq = 1 - .13 * (1 - ramp(air, 0, .22)); const k = ramp(air, .2, .8); p.ax += .1 * k; p.bx += .1 * k; p.az = p.bz = .14 * k; p.mx -= .1 * k; p.nx -= .1 * k; p.mz = p.nz = .08 * k; p.hp = -8 * k; return p; }, { big: 1, aim: 58 }),
  disco: waiter('Disco', 'yippee', 4, 30, t => {
    const a = t * TAU * 4, s = sin(a), b = abs(sin(a)), up = t > .5 ? 1 : 0, p = pose({ disco: 1 }); p.shift = .07 * s; p.roll = 8 * s; p.hr = -14 * s; p.hy = 14 * sin(a / 2); p.lift = .07 * b; p.dz -= .03 * (1 - b); p.yaw = 22 * sin(t * TAU);
    const k = max(0, s), m = max(0, -s); p.az = (up ? .34 : .16) * k; p.bz = (up ? .34 : .16) * m; p.ax += .12 * k; p.bx += .12 * m; p.ay += .08 * k; p.by -= .08 * m; return p; }, { big: 1, aim: 80 }),
  cake: waiter('Birthday cake', 'yippee', 5, 24, t => {     // looks, leans back, puffs the candles out, and hops
    const inn = bump(t, .3, .46), out = bump(t, .44, .62), glad = t > .64 && t < .94 ? 1 : 0, h = glad ? abs(sin((t - .64) / .3 * TAU)) : 0, p = pose({ cake: 1 }); p.hp = 8 - 14 * inn + 10 * out; p.dx += -.05 * inn + .07 * out; p.dz += .03 * inn - .03 * out; p.lift = .16 * h; p.hr = 5 * sin(t * TAU) * (1 - glad); return p; }, { aim: 56 }),
  /* ---------- capybara ---------- */
  onsen: waiter('Hot spring', 'capybara', 6, 20, t => {
    const a = t * TAU, p = pose(SIT, { onsen: 1, lift: -.2, hp: 2 }); p.lift += .018 * sin(a * 2); p.hy = 10 * sin(a); p.hr = 3 * sin(a + 1); p.happy = t > .46 && t < .62 ? 0 : 1; p.eye = blink(t, .54, .02); return p; }),
  perch: waiter('Birds', 'capybara', 6, 24, t => {        // one lands on its head and one on its nose. It does not mind.
    const p = pose(SIT, { perch: 1 }), a = bump(t, .13, .19), b = bump(t, .35, .41); p.dz -= .025 * a + .012 * b; p.hp = 3 * b + 1.5 * sin(t * TAU); p.gy = t > .38 && t < .8 ? .5 : -.4; p.gx = .3; p.eye = blink(t, .3, .02) * blink(t, .6, .02); p.happy = t > .66 && t < .78 ? 1 : 0; return p; }, { aim: 58 }),
  melon: waiter('Watermelon', 'capybara', 5, 20, t => {
    const eat = t < .84, a = t * TAU * 8, chew = sin(a), p = pose(SIT, { melon: 1, ax: .3, bx: .3, ay: .1, by: -.1 }); p.az = p.bz = .5 * ramp(t, 0, .07) * (1 - ramp(t, .84, .92)); if (eat) { p.hp = 4 + 3 * chew; p.dz += .012 * chew; } p.happy = t > .84 ? 1 : 0; p.eye = blink(t, .36, .02); return p; }, { aim: 78 }),
  /* ---------- wombat ---------- */
  burrow: waiter('Burrowing', 'wombat', 5.2, 30, t => {    // has a look, dives, digs, and pops up again
    const down = ramp(t, .32, .4) * (1 - ramp(t, .6, .67)), pop = bump(t, .64, .76), p = pose(SIT, { burrow: 1, lift: -.3 - 1.05 * down + .16 * pop, ax: .3, bx: .3, az: .24, bz: .24, ay: .17, by: -.17 }); p.sq = 1 - .1 * bump(t, .27, .34) + .05 * pop; p.hy = 34 * sin(ramp(t, .02, .28) * TAU); p.hp = -6; p.happy = t > .7 && t < .92 ? 1 : 0; p.eye = blink(t, .15, .02); p.ear = pop; return p; }, { big: 1, aim: 90 }),
  cubes: waiter('Stacking cubes', 'wombat', 5.6, 24, t => {  // four of them. Wombats are known for their cubes.
    const on = t < .8, q = on ? t / .8 * 4 % 1 : 0, put = on ? bump(q, .1, .6) : 0, p = pose(SIT, { cubes: 1 }); p.az = .1 + .5 * put; p.ax += .16 * put; p.hp = 8 - 12 * (on ? floor(t / .8 * 4) / 4 + put * .2 : 1); p.hr = 4 * put; p.dz -= .02 * bump(q, .5, .7); p.happy = t > .8 && t < .92 ? 1 : 0; p.eye = blink(t, .33, .02); p.gx = .4; return p; }, { aim: 42 }),
  grass: waiter('Munching grass', 'wombat', 4.4, 20, t => {
    const q = t * 2 % 1, low = ramp(q, .02, .14) * (1 - ramp(q, .24, .38)), chew = q > .36 ? sin(q * TAU * 7) : 0, p = pose({ grass: 1 }); p.dz -= .4 * low; p.dx += .1 * low; p.cz -= .1 * low; p.hp = 26 * low + 3 * chew; p.dz += .01 * chew; p.hr = 5 * sin(q * TAU) * (1 - low); p.happy = q > .7 && t > .5 ? 1 : 0; p.eye = blink(q, .52, .03); p.ear = max(0, chew) * .3; return p; }, { aim: 46 }),
  /* ---------- frog ---------- */
  lily: waiter('Lily pads', 'frog', 3.6, 30, t => {       // over to the other pad, and back
    const [x, air] = LEAP(t), q = t * 2 % 1, p = pose(SIT, { lily: 1 }); p.shift = x; p.lift = .06 + .72 * air; p.sq = 1 - .14 * bump(q, .22, .4) - .12 * bump(q, .76, .9) + .06 * air; p.az = p.bz = .2 * air; p.ay += .16 * air; p.by -= .16 * air; p.my += .12 * air; p.ny -= .12 * air; p.mz = p.nz = .04 * air; p.roll = (t < .5 ? -1 : 1) * 9 * sin(q * TAU) * (air > 0 ? air : 0); p.hy = (t < .5 ? -1 : 1) * 14 * (1 - ramp(q, .6, .8)); p.eye = blink(q, .12, .03); p.happy = q > .84 ? 1 : 0; return p; }, { big: 1, aim: 90 }),
  croak: waiter('Croaking', 'frog', 3.4, 24, t => {
    const f = CROAK(t), p = pose(SIT, { croak: 1 }); p.hp = -9 * f; p.dz += .03 * f; p.say = ramp(f, .6, .9); p.sq = 1 + .02 * f; p.happy = f > .5 ? 1 : 0; p.eye = blink(t, .06, .03); p.br = .012 * f; return p; }, { aim: 72 }),
  banjo: waiter('Playing the banjo', 'frog', 3.2, 24, t => {
    const a = t * TAU, p = pose(SIT, { banjo: 1, notes: 1, dz: .92, ax: .3, bx: .3 }); p.az = p.bz = .3; p.roll = 4 * sin(a * 2); p.hr = 8 * sin(a * 2 + .5); p.hy = 10 * sin(a); p.dz += .02 * abs(sin(a * 4)); p.happy = t > .5 ? 1 : 0; p.eye = blink(t, .25, .03); return p; }, { aim: 82 }),
  /* ---------- axolotl ---------- */
  tank: waiter('Swimming', 'axolotl', 6, 30, t => {        // one way, a turn towards you, and back the other way
    const a = t * TAU, s = sin(a), p = walkAt(t * 5 % 1, pose({ dz: .8 })); p.tank = 1; p.yaw = 68 * ease(clamp(.5 + 1.1 * s, 0, 1)) * 2 - 68; p.lift = .52 + .1 * sin(a * 2); p.pit = -7 * cos(a * 2); p.ts = 20 * sin(a * 8); p.tw = 30 * sin(a * 8 - 1); p.ear = .5 + .5 * sin(a * 4); p.eye = blink(t, .4, .015); p.happy = t > .7 && t < .8 ? 1 : 0; return p; }, { big: 1, aim: 90 }),
  blow: waiter('Blowing bubbles', 'axolotl', 4.4, 24, t => {
    const on = bump(t, .06, .5), p = pose(SIT, { blow: 1 }); p.mouth = on > .05 ? .16 + .12 * on : 0; p.hp = -8 * on; p.dz += .03 * on; p.ear = on; p.gy = t > .5 && t < .84 ? -.9 : 0; p.gx = t > .5 && t < .84 ? .4 : 0; p.hp -= 12 * bump(t, .5, .9); p.happy = t > .84 && t < .97 ? 1 : 0; p.eye = blink(t, .03, .02); p.tw = 16 * sin(t * TAU * 2); return p; }, { aim: 58 }),
  floaty: waiter('Pool ring', 'axolotl', 5, 24, t => {
    const a = t * TAU, p = pose(SIT, { floaty: 1, lift: .02, hp: -6 }); p.roll = 4 * sin(a); p.lift += .03 * sin(a * 2); p.shift = .1 * sin(a + .8); p.hr = -5 * sin(a); p.ear = .4 + .4 * sin(a * 2); p.ay = .3; p.by = -.3; p.az = p.bz = .3; return p; }, { aim: 80 }),
  /* ---------- gecko ---------- */
  bug: waiter('Catching flies', 'gecko', 4, 30, t => {
    const [y, z] = GNAT(t), hunt = t < .6, p = pose(SIT, { gnat: 1 }); p.hy = hunt ? 36 * y : 36 * GNAT(.6)[0] * (1 - ramp(t, .68, .76)); p.hp = hunt ? -34 * (z - .55) : -34 * (GNAT(.6)[1] - .55) * (1 - ramp(t, .68, .76)); p.gx = hunt ? -y * 1.2 : 0; p.gy = hunt ? -.6 : 0; p.happy = t > .74 && t < .94 ? 1 : 0; p.dz += t > .7 && t < .9 ? .012 * sin(t * 120) : 0; p.tw = 20 * sin(t * TAU * 2); return p; }),
  climb: waiter('Climbing', 'gecko', 3, 24, t => { const a = t * TAU, p = walkAt(t * 3 % 1); Object.assign(p, { wall: 1, yaw: 180, pit: -90, lift: .74 }); p.hy = 16 * sin(a * 3); p.ts = 18 * sin(a * 3 + 1); p.tw = 22 * sin(a * 3); return p; }, { big: 1, aim: 90 }),
  shelter: waiter('Out of the rain', 'gecko', 4, 24, t => { const a = t * TAU, p = pose(SIT, { leaf: 1, hp: -12 }); p.hy = 20 * sin(a); p.gy = -.7; p.gx = -.6 * sin(a); p.eye = min(blink(t, .3), blink(t, .7)); p.tw = 14 * sin(a); return p; }),
  lick: waiter('Licking an eye', 'gecko', 4, 24, t => { const s = t < .5 ? 1 : -1, u = t * 2 % 1, k = bump(u, .22, .78), p = pose(SIT, { lick: 1 }); p.hy = -12 * s * k; p.hr = 9 * s * k; p.eye = k > .75 ? .5 : u > .86 && u < .92 ? 0 : 1; p.gy = -.4 * k; p.tw = 14 * sin(t * TAU); return p; }),
});
const WHEEL = { x: .04, r: .86, z: .89, track: x => WHEEL.z - sqrt(WHEEL.r ** 2 - (x - WHEEL.x) ** 2) + .015 };   // track: how high the inside of the wheel is under a foot
// Where the frog is on its way between the two pads (side, how high), and how full its throat is.
const LEAP = t => { const q = t * 2 % 1, go = clamp((q - .38) / .38, 0, 1), x = .6 * (1 - 2 * ease(go)) * (t < .5 ? 1 : -1); return [x, sin(PI * go)]; };
const CROAK = t => max(bump(t, .14, .48), bump(t, .52, .9)) ** .6;
function GNAT(t) { const a = t * TAU; return [.6 * cos(a * 2.5), .78 + .2 * sin(a * 4) + .03 * sin(a * 31)]; }

/* ---------- the things ---------- */
function birdie(c, x, y, size, fly, peck, t, col = '#ffd447', wing = '#e0a51f') {   // its feet are at x, y. A size below 0 looks left.
  c.save(); c.translate(x, y); c.scale(size, abs(size)); if (!fly) line(c, [[-.012, -.04], [-.012, 0]], .016, '#f39a2d', .03);
        c.save(); c.translate(0, -.03); c.rotate(.75 * peck); c.beginPath(); c.ellipse(-.01, -.06, .088, .066, -.25, 0, TAU); c.moveTo(-.07, -.06); c.lineTo(-.185, -.075); c.lineTo(-.08, -.02); c.closePath(); c.moveTo(.115, -.125); c.arc(.058, -.125, .058, 0, TAU); c.moveTo(.1, -.15); c.lineTo(.178, -.118); c.lineTo(.1, -.095); c.closePath(); ringed(c, col, .07);
        c.beginPath(); c.moveTo(.104, -.148); c.lineTo(.178, -.118); c.lineTo(.104, -.097); c.closePath(); c.fillStyle = '#f08a24'; c.fill(); oval(c, .072, -.135, .012, .013, '#25202b');
        c.save(); c.translate(-.02, -.075); c.rotate(fly ? 1.1 * sin(t * 260) : .1); c.beginPath(); c.ellipse(-.045, 0, .06, .032, .15, 0, TAU); c.fillStyle = wing; c.fill(); c.restore(); c.restore(); c.restore();
}
const note = (c, x, y, k, col, two) => { c.save(); c.translate(x, y); c.scale(k, k); for (const [w, q] of [[.1, '#fff'], [0, col]]) { c.strokeStyle = c.fillStyle = q; c.lineCap = c.lineJoin = 'round'; c.lineWidth = .035 + w; c.beginPath(); c.moveTo(.05, 0); c.lineTo(.05, -.22); if (two) { c.lineTo(.23, -.26); c.lineTo(.23, -.04); } else c.quadraticCurveTo(.07, -.14, .15, -.11); c.stroke(); for (const X of two ? [0, .18] : [0]) { c.beginPath(); c.ellipse(X, two && X ? -.035 : .005, .058 + w / 2, .044 + w / 2, -.35, 0, TAU); c.fill(); } } c.restore(); };
const flake = (c, x, y, r, a) => { for (const [w, col] of [[.05, '#fff'], [.018, '#5aaeea']]) { c.beginPath(); for (let i = 0; i < 3; i++) { const q = a + i * PI / 3; c.moveTo(x - r * cos(q), y - r * sin(q)); c.lineTo(x + r * cos(q), y + r * sin(q)); } c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = w; c.stroke(); } };
const snowing = (c, t, odd) => { for (let i = odd; i < 14; i += 2) { const q = (t * (1 + i % 3) + i * .377) % 1; faded(c, min(1, q * 8, (1 - q) * 8), () => flake(c, -.85 + 1.7 * (i * .618 % 1) + .05 * sin(q * 9 + i), -1.7 + 1.74 * q, .045 + .012 * (i % 3), q * 3 + i)); } };
const raining = (c, t, odd, dry) => { for (let i = odd; i < 16; i += 2) { const q = (t * (3 + i % 3) + i * .377) % 1, x = -.85 + 1.7 * (i * .618 % 1), y0 = -1.75, y1 = abs(x - dry[0]) < .55 ? dry[1] : .05, y = y0 + (y1 - y0) * q; faded(c, min(1, q * 6), () => line(c, [[x, y - .09], [x, y]], .024, '#4d9fe0', .04)); if (q > .9) faded(c, (1 - q) * 8, () => { dot(c, x - .05, y1 - .03, .014, '#4d9fe0', .015); dot(c, x + .05, y1 - .03, .014, '#4d9fe0', .015); }); } };

const steam = (c, t, spots, k) => { for (const [x, o] of spots) for (let i = 0; i < 2; i++) { const q = (t * 2 + o + i / 2) % 1, y = -.35 - .95 * q; faded(c, sin(PI * q) * .85 * k, () => line(c, Array.from({ length: 9 }, (_, j) => [x + .2 * i * Math.sign(x) + .055 * sin(j * .9 + q * 7), y - .055 * j]), .055, '#fff', 0)); } };
const stones = (c, x, y, k, from, to) => { for (let i = 0; i < 15; i++) { const a = (i + .5) / 15 * TAU; if (a < from || a > to) continue; const r = .135 + .035 * (i * .618 % 1), X = x + 1.18 * k * cos(a), Y = y + .39 * k * sin(a); c.beginPath(); c.ellipse(X, Y, r * 1.25, r, .2 * sin(i * 5), 0, TAU); ringed(c, ['#8d94a3', '#a3a9b6', '#7c8392'][i % 3], .08); oval(c, X - .03, Y - r * .4, r * .5, r * .2, 'rgba(255,255,255,.3)'); } };
const ripples = (c, x, y, t) => { for (const [a, b, w] of [[-1.15, -.06, .14], [1.1, .08, .16], [-.55, .33, .2], [.5, .36, .16]]) { const d = .05 * sin(t * TAU * 2 + a * 5); c.beginPath(); c.moveTo(x + a - w + d, y + b); c.quadraticCurveTo(x + a + d, y + b + .035, x + a + w + d, y + b); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .024; c.stroke(); } };
function swimRing(c, p, S, k, from, to) {              // red and white, half of it behind the animal and half in front
  const [x, y] = flat(S.pt(.08, 0, .14)), rx = .72 * k, ry = .27 * k; c.save(); c.translate(x, y); c.rotate(p.roll * RAD * (S.F[1] > 0 ? -1 : 1) * .8); c.lineCap = 'butt';
  const arc = (a, b, w, col) => { c.beginPath(); c.ellipse(0, 0, rx, ry, 0, a, b); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }; arc(from - .06, to + .06, .37, '#fff'); arc(from - .04, to + .04, .27, '#ff5a5f'); for (let i = 0; i < 8; i++) { const a = (i + .25) / 8 * TAU; if (a >= from && a + .39 <= to + .01) arc(a, a + .39, .27, '#fff6f0'); } c.restore();
}
Object.assign(BEHIND, {
  onsen(c, p, S, t, ink, k) {
    const [x, y] = inPlace(S, 0, 0, .1); S.water = [x, y, 1.12, .36]; steam(c, t, [[-.75, .1], [.72, .5]], k);
    c.beginPath(); c.ellipse(x, y, 1.16 * k, .38 * k, 0, 0, TAU); ringed(c, '#8fd3dd', .1); stones(c, x, y, k, PI, TAU);
  },
  burrow(c, p, S, t, ink, k) {
    const [x, y] = inPlace(S, 0, 0, .06), n = t < .5 ? 0 : 1; S.water = [x, y, .66, .19];
    c.beginPath(); c.moveTo(x - 1.2 * k, y + .24); c.bezierCurveTo(x - 1.05 * k, y - .05, x - .8 * k, y - .24 * k, x, y - .25 * k); c.bezierCurveTo(x + .8 * k, y - .24 * k, x + 1.05 * k, y - .05, x + 1.2 * k, y + .24); c.quadraticCurveTo(x, y + .38, x - 1.2 * k, y + .24); c.closePath(); ringed(c, '#b98556'); oval(c, x, y, .68 * k, .2 * k, '#4a2f1d');
    for (const [a, b, r] of [[-.86, .14, .035], [.9, .1, .03], [.5, .24, .04], [-.4, .25, .028]]) oval(c, x + a * k, y + b, r, r * .7, '#96683f');
  },
  lily(c, p, S, t, ink, k) {
    const [x, y] = inPlace(S, 0, 0, 0), [at] = LEAP(t), q = t * 2 % 1; c.beginPath(); c.ellipse(x, y + .02, 1.55 * k, .46 * k, 0, 0, TAU); ringed(c, '#63b7e8');
    for (const [a, b, w] of [[-.1, -.24, .2], [.15, .3, .24], [-1.2, .02, .1], [1.22, -.06, .1]]) { c.beginPath(); c.moveTo(x + a - w, y + b); c.quadraticCurveTo(x + a, y + b + .035, x + a + w, y + b); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .024; c.stroke(); }
    for (const s of [1, -1]) {                       // it sits on one of them; that one rides lower, and rings run out when it lands
      const m = inPlace(S, 0, .6 * s, 0), here = clamp(1 - abs(at - .6 * s) / .3, 0, 1), dip = .03 * here + .05 * here * bump(q, .74, .9), ring = here * ramp(q, .74, 1) * (1 - ramp(q, .9, 1)); if (ring > .02) { c.beginPath(); c.ellipse(m[0], m[1] + .02, .5 + .24 * ramp(q, .74, 1), .17 + .08 * ramp(q, .74, 1), 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,' + .9 * ring + ')'; c.lineWidth = .03; c.stroke(); }
      c.beginPath(); c.ellipse(m[0], m[1] + dip, .5 * k, .175 * k, 0, .35 + (s > 0 ? PI * .8 : 0), TAU - .1 + (s > 0 ? PI * .8 : 0)); c.lineTo(m[0], m[1] + dip); c.closePath(); ringed(c, '#4f9f4a', .06); oval(c, m[0], m[1] + dip - .01, .36 * k, .11 * k, '#62b45a');
    }
    const f = [x - .05, y - .3]; for (const a of [-.9, .9, -.45, .45, 0]) { c.save(); c.translate(...f); c.rotate(a); c.beginPath(); c.ellipse(0, -.09 * k, .045 * k, .1 * k, 0, 0, TAU); ringed(c, a ? '#ff9fc0' : '#ffc3d8', .05); c.restore(); }
  },
  tank(c, p, S, t, ink, k) {
    const w = 1.72 * k, top = -1.78, end = .1; c.beginPath(); c.roundRect(-w, top, 2 * w, end - top, .14); ringed(c, '#d9f0fa', .1); c.save(); c.clip(); c.fillStyle = '#9ad6f2'; c.fillRect(-w, top + .2, 2 * w, 3);
    c.fillStyle = '#efd9a6'; c.beginPath(); c.moveTo(-w, end - .16); c.quadraticCurveTo(-.7, end - .3, 0, end - .17); c.quadraticCurveTo(.8, end - .08, w, end - .24); c.lineTo(w, end + .1); c.lineTo(-w, end + .1); c.fill();
    for (const [x, h, col] of [[-1.42, .95, '#4f9f4a'], [-1.2, .62, '#6cbf63'], [1.4, .8, '#4f9f4a'], [1.18, .5, '#6cbf63']]) { const b = .07 * sin(t * TAU * 2 + x * 3); c.beginPath(); c.moveTo(x * k, end - .14); c.bezierCurveTo(x * k - .12, end - .14 - h * .4, x * k + .12 + b, end - .14 - h * .7, x * k + b, end - .14 - h); c.lineCap = 'round'; c.lineWidth = .1; c.strokeStyle = col; c.stroke(); }
    c.restore();
  },
  floaty(c, p, S, t, ink, k) { c.beginPath(); c.ellipse(0, .02, 1.6 * k, .46 * k, 0, 0, TAU); ringed(c, '#63b7e8'); ripples(c, 0, .02, t); swimRing(c, p, S, k, PI, TAU); },
  party(c, p, S, t) { confetti(c, (t - .16) / .8, [0, .06], 56, 0, 0); },
  cake(c, p, S, t) { confetti(c, (t - .6) / .36, [0, .06], 34, 3); },
  bouncer(c, p, S, t, ink, k) {
    const m = inPlace(S, 0, 0, .3), g = inPlace(S, 0, 0, 0), q = t * 4 % 1, dip = .11 * (1 - ramp(4 * q * (1 - q), 0, .3)), rx = .86 * k, ry = .34 * k;
    for (const a of [.5, 1.15, 2, 2.65, 3.6, 5.8]) line(c, [[m[0] + rx * .94 * cos(a), m[1] + ry * .94 * sin(a)], [g[0] + rx * .98 * cos(a), g[1] + ry * .98 * sin(a) + .01]], .05, '#7d8496', .08);
    c.beginPath(); c.ellipse(m[0], m[1], rx, ry, 0, 0, TAU); ringed(c, '#5b7cff', .12); oval(c, m[0], m[1] + .012, rx * .86, ry * .83, '#3a57d8'); oval(c, m[0], m[1] + .015 + dip * .5, rx * .8, ry * .76, '#2b2f3d'); c.beginPath(); c.ellipse(m[0], m[1] + .015 + dip, rx * .42, ry * .4, 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .02; c.stroke();
    const w = max(0, 1 - (p.lift - .2) / 1.3); oval(c, m[0], m[1] + .015 + dip, rx * .46 * (.55 + .45 * w), ry * .42 * (.55 + .45 * w), 'rgba(0,0,0,.3)');
  },
  disco(c, p, S, t, ink, k) {                              // a floor of soft coloured squares, and the light on them
    const beat = floor(t * 8), n = 3, z = .42; c.beginPath(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = [(x - y) * z * n * .5 * k, (x + y) * z * n * .5 * CY * k + .02]; x === -1 && y === -1 ? c.moveTo(...v) : c.lineTo(...v); } c.closePath(); ringed(c, '#2b2438', .13);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = t * 8 % 1, col = b => PAPER[(i * 2 + j * 3 + b * (1 + (i + j) % 2)) % 6], cell = (fill, a) => faded(c, a * k, () => { c.beginPath(); [[.05, .05], [.95, .05], [.95, .95], [.05, .95]].forEach(([u, v], e) => { const X = (i + u - n / 2) * z, Y = (j + v - n / 2) * z; e ? c.lineTo(X - Y, (X + Y) * CY + .02) : c.moveTo(X - Y, (X + Y) * CY + .02); }); c.closePath(); c.fillStyle = fill; c.fill(); }); cell(col(beat), .8); cell(col(beat + 1), .8 * ramp(q, .55, 1)); }
  },
  moon(c, p, S, t, ink, k) {
    const h = flat(S.H), x = S.F[0] < 0 ? .56 : -.56, y = h[1] - .5, R = .25 * k; c.beginPath(); c.arc(x, y, R, 0, TAU); ringed(c, '#ffdf7a'); for (const [a, b, q] of [[-.09, -.06, .05], [.08, .05, .065], [-.05, .11, .035]]) oval(c, x + a * k, y + b * k, q * k, q * k, '#f2c653');
    for (const [a, b, i] of [[-.42, -.12, 0], [.36, -.26, 1], [-.3, .3, 2]]) star(c, x + a, y + b, .03 + .012 * sin(t * TAU * 2 + i * 2), 0, '#ffdf7a');
  },
  snow(c, p, S, t) { snowing(c, t, 0); },
  bun(c, p, S, t, ink, k) { const n = near(S); line(c, [flat(S.pt(-.56, -.17 * n, .2)), flat(S.pt(.27, -.17 * n, .2))], .36 * k, '#d9964a', .13); },
  wheel(c, p, S, t, ink, k) {
    const { x: X, r: R, z: Z } = WHEEL, y = -.3 * near(S), front = .37 * near(S), hub = inPlace(S, X, y, Z), rim = (a, y, r = R) => inPlace(S, X + r * cos(a), y, Z + r * sin(a)), turn = -t * TAU;
    line(c, [inPlace(S, X - .5, y, 0), hub, inPlace(S, X + .5, y, 0)], .06, '#8d93a3', .09);
    line(c, Array.from({ length: 81 }, (_, i) => rim(i / 80 * TAU, y)), .06, '#ff7d95', .09);
    for (let i = 0; i < 6; i++) line(c, [hub, rim(i * PI / 3 + turn, y)], .026, '#ffb0be', 0);
    c.beginPath(); for (let i = 0; i <= 30; i++) { const v = rim(-PI + .25 + i / 30 * (PI - .5), y); i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]); } for (let i = 30; i >= 0; i--) { const v = rim(-PI + .25 + i / 30 * (PI - .5), front); c.lineTo(v[0], v[1]); } c.closePath(); c.fillStyle = '#ffe3e8'; c.fill();   // the track it runs on
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + turn; if (sin(a) < .3) line(c, [rim(a, y), rim(a, front)], .042, '#ff9db0', 0); } dot(c, hub[0], hub[1], .06, '#ff7d95', .03);
  },
  swing(c, p, S, t, ink, k) { const Y = -1.92; line(c, [[-.52, Y], [.52, Y]], .07, '#9a6a44', .09); const ends = [-.36, .36].map(y => flat(S.pt(0, y, .03))).sort((a, b) => a[0] - b[0]); ends.forEach((e, i) => line(c, [[i ? .36 : -.36, Y], e], .022, '#c9a27a', .05)); line(c, ends, .06, '#9a6a44', .09); },
  bath(c, p, S, t, ink, k) { c.beginPath(); c.ellipse(0, -.27, .64 * k, .2 * k, 0, 0, TAU); ringed(c, '#aeb6c4'); oval(c, 0, -.265, .57 * k, .155 * k, '#7cc6f0'); },
  pond(c, p, S, t, ink, k) { const [x, y] = inPlace(S, -.15, 0, .16); if (k > .9) S.water = [x, y, 1.5 * k, .36 * k]; c.beginPath(); c.ellipse(x, y, 1.5 * k, .36 * k, 0, 0, TAU); ringed(c, '#63b7e8'); oval(c, x - .75, y - .2, .13, .042, '#4f9f4a'); oval(c, x - .75, y - .225, .035, .025, '#ff9fb5'); },
  wall(c, p, S, t, ink, k) {
    const w = .4 * k, top = -2.1, end = .1; c.beginPath(); c.roundRect(-w, top, w * 2, end - top, .1); ringed(c, '#b98556'); c.save(); c.clip();
    for (let i = 0; i < 9; i++) { const y = top + ((i / 9 + t) % 1) * (end - top + .2), x = -w + .12 + (i * .37 % 1) * (w * 2 - .24); line(c, [[x, y - .08], [x + .012, y + .08]], .028, '#96683f', 0); } c.restore();
    for (let i = 0; i < 3; i++) { const q = (i / 3 + t) % 1, y = top + .12 + q * (end - top - .3), s = i % 2 ? 1 : -1; faded(c, min(1, q * 9, (1 - q) * 9), () => { c.save(); c.translate(s * (w + .02), y); c.scale(s, 1); c.rotate(-.35); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.1, -.13, .27, 0); c.quadraticCurveTo(.1, .11, 0, 0); c.closePath(); ringed(c, '#58a852', .08); c.restore(); }); }
  },
  leaf(c, p, S, t, ink, k) { const h = flat(S.H), n = [h[0], h[1] - .62]; raining(c, t, 0, n); const g = flat(S.pt(-.2, -.5 * near(S), 0)); c.beginPath(); c.moveTo(g[0], g[1]); c.quadraticCurveTo(g[0] - .1 * near(S), n[1] + .2, n[0], n[1]); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .13; c.stroke(); c.strokeStyle = '#3f8f45'; c.lineWidth = .05; c.stroke(); },
});
function orange(c, x, y, r, tilt) { c.save(); c.translate(x, y); c.rotate(tilt); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.moveTo(.02, -r * .9); c.ellipse(r * .55, -r * 1.12, r * .5, r * .24, -.35, 0, TAU); ringed(c, '#f79a2b', .07); c.beginPath(); c.ellipse(r * .55, -r * 1.12, r * .5, r * .24, -.35, 0, TAU); c.fillStyle = '#4f9f4a'; c.fill(); oval(c, -r * .35, -r * .35, r * .2, r * .14, 'rgba(255,255,255,.55)'); c.restore(); }
function cube(c, x, y, s) {
  const w = s * .82, d = s * .36, h = s * .86, P = v => { c.beginPath(); v.forEach(([a, b], i) => i ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b)); c.closePath(); }; P([[0, d], [w, 0], [w, -h], [0, -h - d], [-w, -h], [-w, 0]]); ringed(c, '#7d5335', .1);
  P([[0, d], [w, 0], [w, -h], [0, -h + d]]); c.fillStyle = '#8f6340'; c.fill(); P([[0, -h + d], [w, -h], [0, -h - d], [-w, -h]]); c.fillStyle = '#ad7e54'; c.fill();
}
Object.assign(FRONT, {
  onsen(c, p, S, t, ink, k) {
    const [x, y] = inPlace(S, 0, 0, .1), rx = 1.12 * k, ry = .36 * k; c.beginPath(); c.moveTo(x - rx, y); for (let i = 0; i <= 24; i++) c.lineTo(x - rx + 2 * rx * i / 24, y + .015 * sin(i * .9 + t * TAU * 2) * sin(PI * i / 24)); c.ellipse(x, y, rx, ry, 0, 0, PI); c.closePath(); c.fillStyle = '#a5dfe6'; c.fill();
    for (const [a, b, w] of [[-.3, .2, .16], [.35, .25, .14]]) { c.beginPath(); c.moveTo(x + a - w, y + b); c.quadraticCurveTo(x + a, y + b + .03, x + a + w, y + b); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .024; c.stroke(); }
    for (const [a, b, o] of [[-.72, .06, 0], [.66, .1, 2]]) orange(c, x + a + .03 * sin(t * TAU + o), y + b + .018 * sin(t * TAU * 2 + o), .105 * k, .3 * sin(t * TAU + o));
    if (!S.coat.orange && !S.coat.towel) { const h = flat(S.onHead(-.03, 0, .285)); orange(c, h[0], h[1] - .01, .12 * k, .06 * sin(t * TAU)); }
    stones(c, x, y, k, 0, PI); steam(c, t, [[-.35, .3], [.42, .8]], k * .8);
  },
  perch(c, p, S, t, ink, k) {
    const d = S.F[0] < 0 ? -1 : 1, top = S.coat.orange ? .41 : S.coat.towel ? .24 : .19;
    for (const [seat, from, a, b, col, wing, look] of [[[-.03, 0, top], [-1.3 * d, -1.0], .04, .84, '#ffd447', '#e0a51f', 1], [[.36, 0, .135], [1.35 * d, -.9], .26, .78, '#6fc3f5', '#3f93cf', -1]]) {
      const inn = ramp(t, a, a + .12), out = ramp(t, b, b + .12), air = 1 - inn + out; if (air >= 1) continue; const m = flat(S.onHead(...seat)), rest = (t - a - .12) * 9, hop = air < .02 && rest % 2 < .5 ? sin(PI * (rest % 2) / .5) : 0, side = out > 0 ? -1 : 1;
      faded(c, min(1, (1.02 - air) * 6) * k, () => birdie(c, m[0] + from[0] * air, m[1] + from[1] * air * (1.3 - .3 * air) - .06 * hop, .95 * d * look * side, air > .03, 0, t, col, wing));
    }
    const q = clamp((t - .5) / .26, 0, 1); if (q > 0 && q < 1) { const m = flat(S.onHead(-.03, 0, top)); faded(c, sin(PI * q) * k, () => note(c, m[0] - d * (.2 + .12 * q), m[1] - .2 - .36 * q, .8, '#ff5a78', 1)); }
  },
  melon(c, p, S, t, ink, k) {                              // held in both paws, with a bite out of the top every so often
    if (t > .86) return; const n = floor(t / .84 * 7), e = n / 7, m = flat(S.onHead(.44, 0, -.16)), R = .34 * k * ramp(t, .01, .08), x = m[0], y = m[1] - .02 - R * .82 * e, cut = R * .86 * e, w = sqrt(max(0, R * R - cut * cut));
    const half = r => { c.beginPath(); c.arc(x, y, r, 0, PI); c.closePath(); }, edge = () => { c.beginPath(); c.moveTo(x - R - .2, y + cut); if (e) { const s = 4, z = 2 * w / s; c.lineTo(x - w, y + cut); for (let i = 0; i < s; i++) c.quadraticCurveTo(x - w + z * (i + .5), y + cut + .075, x - w + z * (i + 1), y + cut); } c.lineTo(x + R + .2, y + cut); c.lineTo(x + R + .2, y + R + .2); c.lineTo(x - R - .2, y + R + .2); c.closePath(); };
    c.save(); c.beginPath(); c.rect(x - 1, y + cut - .055, 2, 2); c.clip(); half(R); c.lineJoin = 'round'; c.lineWidth = .11; c.strokeStyle = '#fff'; c.stroke(); if (e) { c.beginPath(); c.moveTo(x - w, y + cut); c.lineTo(x + w, y + cut); c.stroke(); } c.restore();
    c.save(); edge(); c.clip(); half(R); c.fillStyle = '#3f9a4b'; c.fill(); half(R * .88); c.fillStyle = '#e9f7d0'; c.fill(); half(R * .79); c.fillStyle = '#ff5f6d'; c.fill(); for (const [a, r] of [[.5, .5], [1.05, .58], [1.6, .3], [2.1, .58], [2.65, .5], [1.57, .66]]) { c.beginPath(); c.ellipse(x + R * r * cos(a), y + R * r * sin(a), .014, .022, a + PI / 2, 0, TAU); c.fillStyle = '#33202a'; c.fill(); } c.restore();
    for (const s of [1, -1]) { const a = PI / 2 - .85 * s; oval(c, x + R * cos(a), y + R * sin(a), .085, .075, S.coat.base); c.beginPath(); c.arc(x + R * cos(a), y + R * sin(a), .08, a - 1.1 + PI, a + 1.1 + PI); c.strokeStyle = S.coat.line; c.lineWidth = .016; c.stroke(); }
    const q = t / .84 * 7 % 1; if (e && q < .3) for (const s of [-1, 0, 1]) dot(c, x + s * .13 + s * .3 * q, y + cut - .02 - .3 * q * (1 - q * 2), .02, s ? '#ff5f6d' : '#33202a', .02);
  },
  burrow(c, p, S, t, ink, k) {
    const [x, y] = inPlace(S, 0, 0, .06); if (t > .36 && t < .68) for (let i = 0; i < 12; i++) { const q = ((t - .36) * 5 + i * .137) % 1, on = min(1, (t - .36) * 14, (.68 - t) * 14), a = (i * .618 % 1 - .5) * 2, z = .04 + .018 * (i % 3); faded(c, on * min(1, (1 - q) * 5), () => dot(c, x + a * (.2 + .95 * q), y + .02 - (1.6 + .7 * (i % 4)) * q * (1 - q), z, i % 2 ? '#7a4f2e' : '#a8764a', .03)); }
  },
  cubes(c, p, S, t, ink, k) {
    const g = inPlace(S, 1.0, 0, 0), s = .27, H = s * .86, fall = ramp(t, .92, .99), done = t < .8 ? t / .8 * 4 : 4;
    for (let i = 0; i < 4; i++) { const q = clamp((done - i - .1) / .5, 0, 1); if (q <= 0) continue; const drop = (1 - q * q) * .55, wob = t > .8 ? .02 * i * sin(t * 90) * (1 - fall) : 0; faded(c, min(1, q * 5) * (1 - fall) * k, () => cube(c, g[0] + (i % 2 ? .018 : -.012) + wob, g[1] - i * H - drop - .1 * fall * i, s)); if (q >= 1 && done - i < .95 && done < 4) for (const a of [-1, 1]) dot(c, g[0] + a * (s * .9 + .1 * (done - i - .6)), g[1] - i * H - .04, .02, '#d9c7b2', .018); }
    const z = bump(t, .8, .9); if (z > .05) star(c, g[0], g[1] - 4 * H - .2, .09 * z, t * 8, '#ffc93c');
  },
  grass(c, p, S, t, ink, k) {
    const q = t * 2 % 1, g = inPlace(S, .98, 0, 0), eaten = t > .5 ? .35 : 0, blade = (x, y, a, h, col, w = .045) => { const v = [x + h * sin(a), y - h * cos(a)]; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .4 + h * .5 * sin(a * .4), y - h * .6, v[0], v[1]); c.quadraticCurveTo(x + w + h * .5 * sin(a * .4), y - h * .5, x + w, y); c.closePath(); ringed(c, col, .06); };
    for (const [x, a, h, i] of [[-.24, -.5, .3, 0], [.24, .5, .32, 1], [-.12, -.2, .4, 2], [.13, .22, .42, 3], [0, .02, .46, 4]]) blade(g[0] + x, g[1] + .03, a + .06 * sin(t * TAU * 2 + i), h * k * (i > 1 ? 1 - eaten : 1), i % 2 ? '#58a852' : '#6cbf63');
    const left = q > .2 ? 1 - ramp(q, .4, .9) : 0; if (left > .05) { const m = flat(S.onHead(.38, 0, -.17)), d = S.F[0] < 0 ? -1 : 1; for (const [a, i] of [[1.2, 0], [1.75, 1], [2.3, 2]]) blade(m[0] + .02 * d, m[1], a * d, .3 * left, i % 2 ? '#58a852' : '#6cbf63', .026); }
  },
  croak(c, p, S, t, ink, k) {                              // the throat fills up under its chin
    const f = CROAK(t); if (f < .04) return; const m = flat(S.onHead(.2, 0, -.235)), r = .06 + .2 * f; faded(c, k, () => { c.beginPath(); c.ellipse(m[0], m[1] + r * .5, r * 1.15, r * .92, 0, 0, TAU); c.fillStyle = S.coat.belly || '#eef3b8'; c.fill(); c.strokeStyle = S.coat.line; c.lineWidth = .02; c.stroke(); oval(c, m[0] - r * .45, m[1] + r * .2, r * .22, r * .15, 'rgba(255,255,255,.75)'); });
    if (f > .8) for (const s of [1, -1]) for (const q of [0, .1]) { c.beginPath(); c.arc(m[0], m[1] + .05, .56 + q, s > 0 ? -.3 : PI - .3, s > 0 ? .3 : PI + .3); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .06; c.stroke(); c.strokeStyle = ink.accent; c.lineWidth = .024; c.stroke(); }
  },
  banjo(c, p, S, t, ink, k) {
    const m = flat(lerp3(S.hip, S.chest, .55)), d = S.F[0] < 0 ? -1 : 1, str = sin(t * TAU * 8), x = m[0] - .1 * d, y = m[1] + .06; c.save(); c.translate(x, y); c.scale(d * k, k); c.rotate(-.42);
    c.beginPath(); c.roundRect(.1, -.036, .72, .072, .02); ringed(c, '#8a5a34', .08); c.beginPath(); c.roundRect(.76, -.062, .17, .124, .03); ringed(c, '#6b4226', .08); for (const a of [.8, .88]) for (const b of [-.085, .085]) dot(c, a, b, .017, '#f1eeea', .012);
    c.beginPath(); c.arc(0, 0, .225, 0, TAU); ringed(c, '#c98443', .09); oval(c, 0, 0, .175, .175, '#fff4dc'); c.beginPath(); c.roundRect(-.1, -.05, .025, .1, .008); c.fillStyle = '#6b4226'; c.fill(); for (const b of [-.022, 0, .022]) { c.beginPath(); c.moveTo(-.09, b); c.lineTo(.8, b * .8); c.lineWidth = .007; c.strokeStyle = 'rgba(60,40,30,.7)'; c.stroke(); }
    for (const [a, b] of [[.03, .06 * str], [.5 + .09 * sin(t * TAU * 2), .015]]) { oval(c, a, b, .078, .068, '#fff'); oval(c, a, b, .066, .056, S.coat.base); c.beginPath(); c.arc(a, b, .06, .4, 2.4); c.strokeStyle = S.coat.line; c.lineWidth = .014; c.stroke(); } c.restore();
  },
  tank(c, p, S, t, ink, k) {
    const w = 1.72 * k, top = -1.78, end = .1; c.save(); c.beginPath(); c.roundRect(-w, top, 2 * w, end - top, .14); c.clip(); c.fillStyle = 'rgba(120,200,240,.08)'; c.fillRect(-w, top + .2, 2 * w, 3); c.beginPath(); c.moveTo(-w, top + .2); for (let i = 0; i <= 24; i++) c.lineTo(-w + 2 * w * i / 24, top + .2 + .015 * sin(i * .8 + t * TAU * 3)); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .035; c.stroke();
    for (let i = 0; i < 7; i++) { const q = (t * 2 + i * .143) % 1, x = [-.95, 1.0, -.2, .55, -1.3, .85, .1][i], r = .028 + .014 * (i % 3), y = end - .2 - 1.4 * q; faded(c, min(1, q * 6, (1 - q) * 8), () => { c.beginPath(); c.arc(x + .04 * sin(q * 11 + i), y, r, 0, TAU); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); c.lineWidth = .015; c.strokeStyle = '#fff'; c.stroke(); }); } c.restore();
    c.beginPath(); c.roundRect(-w, top, 2 * w, end - top, .14); c.strokeStyle = '#6fbdea'; c.lineWidth = .035; c.stroke(); c.lineCap = 'round'; for (const [a, b] of [[-1.05, -.8], [-.7, -.62]]) { c.beginPath(); c.moveTo(a * k, top + .52); c.lineTo(b * k, top + .3); c.lineWidth = .05; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); }
  },
  blow(c, p, S, t, ink, k) {
    const m = flat(S.onHead(.36, 0, -.11)), d = S.F[0] < 0 ? -1 : 1, bub = (x, y, r) => { oval(c, x, y, r + .014, r + .014, 'rgba(255,255,255,.95)'); oval(c, x, y, r, r, 'rgba(190,230,250,.85)'); c.beginPath(); c.arc(x, y, r * .7, PI * 1.05, PI * 1.5); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .02 + r * .06; c.stroke(); c.beginPath(); c.arc(x, y, r * .76, .1, .9); c.strokeStyle = '#f5b8dc'; c.lineWidth = .012 + r * .05; c.stroke(); };
    const g = ramp(t, .08, .48), up = clamp((t - .5) / .34, 0, 1), r = .04 + .23 * g, x = m[0] + d * (r * .95 + .02 + .22 * up + .05 * sin(up * 8)), y = m[1] - r * .1 - 1.05 * up * (.4 + .6 * up); if (t > .08 && t < .84) faded(c, k, () => bub(x, y, r));
    const pop = bump(t, .84, .92); if (pop > .05) { const X = m[0] + d * (.27 * .95 + .24 + .05 * sin(8)), Y = m[1] - .027 - 1.05; for (let i = 0; i < 9; i++) { const a = i * TAU / 9, z = .24 + .14 * ramp(t, .84, .92); line(c, [[X + z * cos(a), Y + z * sin(a)], [X + (z + .07 * pop) * cos(a), Y + (z + .07 * pop) * sin(a)]], .024, '#5db7ef', .04); } }
    for (let i = 0; i < 4; i++) { const q = (t * 2 + i / 4) % 1; faded(c, sin(PI * q) * k, () => bub(-d * (.45 + .14 * (i % 2)) + .05 * sin(q * 9 + i), -.35 - .9 * q, .035 + .015 * (i % 3))); }
  },
  floaty(c, p, S, t, ink, k) {
    swimRing(c, p, S, k, 0, PI); const E = S.B.eye.at, v = [1, -1].map(s => flat(S.onHead(E[0] + .03, E[1] * s, E[2]))); c.save(); c.globalAlpha *= k; line(c, v, .03, '#17151c', 0);
    for (const [i, s] of [[0, 1], [1, -1]]) { const n = unit(add(add(S.F.map(q => q * .8), S.L, .5 * s), S.U, .1)), w = clamp(facing(n) * 1.1, .25, 1); c.save(); c.translate(v[i][0], v[i][1]); c.scale(w, 1); c.beginPath(); c.roundRect(-.1, -.06, .2, .13, .055); c.fillStyle = '#17151c'; c.fill(); c.beginPath(); c.moveTo(-.05, .025); c.lineTo(-.005, -.025); c.lineCap = 'round'; c.lineWidth = .018; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke(); c.restore(); } c.restore();
  },
  party(c, p, S, t, ink, k) {
    confetti(c, (t - .16) / .8, [0, .06], 56, 0, 1);
    const [x, y] = flat(S.H), word = 'YIPPEE!', cols = ['#ffc93c', '#ff8a2b', '#7ddc3c', '#ff5ab4', '#3fd0e8', '#a96bff', '#ffc93c']; c.font = '800 .3px Gabarito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 7; i++) { const q = ramp(t, .17 + i * .018, .25 + i * .018) * (1 - ramp(t, .78 + i * .012, .86 + i * .012)), a = (i - 3) * .27; if (q < .03) continue; const R = .81, X = x + R * 1.12 * sin(a), Y = y - R * cos(a) + .03 * sin(t * TAU * 4 + i); c.save(); c.translate(X, Y); c.rotate(a * .8 + .08 * sin(t * TAU * 3 + i * 2)); c.scale(q * k * (1 + .35 * bump(t, .2 + i * .018, .3 + i * .018)), q * k); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .11; c.strokeText(word[i], 0, 0); c.strokeStyle = '#17151c'; c.lineWidth = .045; c.strokeText(word[i], 0, 0); c.fillStyle = cols[i]; c.fillText(word[i], 0, 0); c.restore(); }
  },
  disco(c, p, S, t, ink, k) {
    const x = 0, y = -2.35 + .5 * (1 - k), r = .2, spin = t * TAU; line(c, [[x, y - .75], [x, y - r]], .018, '#8d93a3', .035);
    for (let i = 0; i < 4; i++) { const a = PI / 2 + (i - 1.5) * .42 + .16 * sin(spin * 2 + i * 1.7), l = 1.35, w = .07; faded(c, .2 * k, () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * cos(a - w), y + l * sin(a - w)); c.lineTo(x + l * cos(a + w), y + l * sin(a + w)); c.closePath(); const g = c.createLinearGradient(x, y, x + l * cos(a), y + l * sin(a)); g.addColorStop(.1, PAPER[(i * 2 + 1) % 6]); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fill(); }); }
    c.beginPath(); c.arc(x, y, r, 0, TAU); ringed(c, '#b9c2d6', .09); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
    for (let j = -3; j <= 3; j++) { const v = j / 3.6, R = r * sqrt(1 - v * v); for (let i = 0; i < 10; i++) { const a = (i / 10 * TAU + spin) % TAU; if (cos(a) < .05) continue; const X = x + R * sin(a), g = (i * 7 + j * 5 + 40) % 9; oval(c, X, y + r * v, .026 * cos(a), .024, g < 2 ? '#fff' : g < 4 ? PAPER[(i + j + 6) % 6] : g < 7 ? '#dfe5f1' : '#8b95ad'); } } c.restore();
    const s = bump(t * 4 % 1, 0, .5); if (s > .1) star(c, x + .09, y - .09, .055 * s, .3, '#fff');
  },
  cake(c, p, S, t, ink, k) {
    const m = inPlace(S, .98, 0, 0), x = m[0], y = m[1], w = .3 * k, h = .27 * k, lit = (t < .5 || t > .97) ? 1 : 0;
    c.beginPath(); c.ellipse(x, y + .02, w * 1.32, w * .42, 0, 0, TAU); ringed(c, '#dfe4ee', .11);
    c.beginPath(); c.moveTo(x - w, y - h); c.lineTo(x - w, y - .02); c.ellipse(x, y - .02, w, w * .32, 0, PI, 0, true); c.lineTo(x + w, y - h); c.ellipse(x, y - h, w, w * .32, 0, 0, PI, true); c.closePath(); ringed(c, '#f7a8c4', .11);
    c.beginPath(); c.ellipse(x, y - h * .5, w, w * .32, 0, 0, PI); c.strokeStyle = '#fff3e0'; c.lineWidth = .045 * k; c.stroke(); oval(c, x, y - h, w, w * .32, '#fff6ea');
    c.beginPath(); c.moveTo(x - w, y - h); for (let i = 0; i < 6; i++) { const a = PI - i / 6 * PI, b = PI - (i + 1) / 6 * PI, d = (i % 2 ? .05 : .1) * k; c.bezierCurveTo(x + w * cos(a), y - h + w * .32 * sin(a) + d, x + w * cos(b), y - h + w * .32 * sin(b) + d, x + w * cos(b), y - h + w * .32 * sin(b)); } c.ellipse(x, y - h, w, w * .32, 0, 0, PI, true); c.closePath(); c.fillStyle = '#fff6ea'; c.fill();
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3; oval(c, x + w * .8 * cos(a), y - h + w * .25 * sin(a), .019, .015, PAPER[i % 6]); }
    for (const [i, dx, dy] of [[0, -.14, 0], [1, 0, .035], [2, .14, 0]]) {
      const X = x + dx * k, Y = y - h + dy, T = Y - .17 * k; line(c, [[X, Y], [X, T]], .036, ['#4d7dff', '#3fc46b', '#ffb52e'][i], .04); const off = .5 + i * .02, f = t < off || lit && t > .9 ? 1 : 0;
      if (f) { const e = .9 + .12 * sin(t * 160 + i * 2), b = .05 * bump(t, .44, .52); c.beginPath(); c.moveTo(X + b, T - .125 * e); c.quadraticCurveTo(X + .055, T - .03, X, T - .004); c.quadraticCurveTo(X - .055, T - .03, X + b, T - .125 * e); ringed(c, '#ff9d2e', .045); oval(c, X, T - .035, .014, .026, '#ffe88a'); }
      else for (let j = 0; j < 3; j++) { const q = (t - off) / .2 - j * .16; if (q > 0 && q < 1) faded(c, .75 * (1 - q), () => dot(c, X + .04 * sin(q * 9 + i), T - .05 - .36 * q, .02 + .02 * q, '#c3c8d3', .015)); }
    }
  },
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
  wheel(c, p, S, t, ink, k) {
    const { x: X, r: R, z: Z } = WHEEL, y = .37 * near(S), rim = a => inPlace(S, X + R * cos(a), y, Z + R * sin(a)); line(c, Array.from({ length: 81 }, (_, i) => rim(i / 80 * TAU)), .055, '#ff7d95', .08);
    for (const a of [0, PI]) { const v = rim(a - t * TAU + .4); dot(c, v[0], v[1], .05, '#ffd447', .022); }   // two stickers, to see it turn
    const h = flat(S.H), d = S.F[0] < 0 ? -1 : 1; for (let i = 0; i < 2; i++) { const q = (t * 4 + i / 2) % 1; faded(c, sin(PI * q) * k, () => dot(c, h[0] - d * (.2 + .34 * q), h[1] - .3 - .5 * q * (1 - q) - .05 * i, .028, '#5db7ef', .022)); }
  },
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
    const roll = abs(sin(p.roll * RAD / 2)), [x, y] = inPlace(S, -.15, 0, .16), rx = 1.5 * k, ry = .36 * k, wave = i => .022 * sin(i * .9 + t * TAU * 2); c.beginPath(); c.moveTo(x - rx, y); for (let i = 0; i <= 24; i++) c.lineTo(x - rx + 2 * rx * i / 24, y + .02 + wave(i) * sin(PI * i / 24)); c.ellipse(x, y, rx, ry, 0, 0, PI); c.closePath(); c.fillStyle = '#74c2ee'; c.fill();
    for (const [a, b, w] of [[-.7, .15, .18], [.1, .24, .26], [.75, .12, .16], [-.25, .1, .12]]) { const d = .05 * sin(t * TAU * 2 + a * 5); c.beginPath(); c.moveTo(x + a - w + d, y + b); c.quadraticCurveTo(x + a + d, y + b + .035, x + a + w + d, y + b); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .024; c.stroke(); }
    if (roll > .08) faded(c, min(1, roll * 3), () => { for (const [q, o] of [[-.62, 0], [.02, .4], [.6, .7]]) drops(c, x + q, y + .06, (t * 9 + o) % 1, 6, .36, .4 + .3 * roll); });
  },
  wren(c, p, S, t, ink, k) {                               // a small bird that hops about in the open mouth
    const d = S.F[0] < 0 ? -1 : 1, [a, b] = S.B.jaws, m = p.mouth * .62, l = b - a - .03, spot = q => flat(S.onHead(a + q * l * cos(m), .07 * near(S), -.05 - q * l * sin(m)));
    const inn = ramp(t, .1, .2), out = ramp(t, .78, .88), hops = clamp((t - .22) / .54, 0, 1) * 6, h = floor(hops), f = clamp((hops - h) * 3, 0, 1), at = [.95, .7, .5, .74, .5, .72, .95], q = at[h] + ((at[h + 1] ?? 1) - at[h]) * ease(f);
    if (inn > 0 && out < 1) {
      const land = spot(q), air = (1 - inn) + out, x = land[0] + d * .75 * air, y = land[1] - .08 * sin(PI * f) * (h < 6 ? 1 : 0) - 1.0 * air * (1 - .25 * air), fly = air > .03, peck = fly || f < 1 ? 0 : max(0, sin((hops - h) * TAU * 3)), look = out > .02 ? d : -d;
      faded(c, min(1, (1.02 - air) * 6) * k, () => birdie(c, x, y, look * .82, fly, peck, t));
      if (peck > .6) { const v = spot(q); star(c, v[0] - d * .2, v[1] - .02, .035, t * 30, '#fff'); }
    }
    const z = bump(t, .91, 1); if (z > .05) { const v = flat(S.onHead(b + .04, .06 * near(S), -.06)); star(c, v[0], v[1], .085 * z, t * 8, '#ffe27a'); }
  },
  balloon(c, p, S, t, ink, k) {                            // three in a loop, each caught on the way down
    const i = floor(t * 3) % 3, q = t * 3 % 1, d = S.F[0] < 0 ? -1 : 1, cols = ['#ff5a78', '#ffc93c', '#5b7cff'], m = flat(S.onHead(S.B.jaws[1] + .02, 0, -.05)), POP = .57;
    if (q < POP) {
      const z = q / POP, e = z * z, x = m[0] + d * .1 + d * .5 * (1 - e) * (i === 1 ? .45 : 1) + .07 * sin(z * 7 + i) * (1 - z), y = m[1] - .1 - 1.25 * (1 - e), tilt = .16 * sin(z * 8 + i);
      faded(c, min(1, z * 7) * k, () => { c.save(); c.translate(x, y); c.rotate(tilt); c.beginPath(); for (let j = 0; j <= 10; j++) c.lineTo(.02 * sin(j * .9 + t * 40) * j / 10, .19 + .034 * j); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = .06; c.stroke(); c.strokeStyle = '#8d93a3'; c.lineWidth = .014; c.stroke();
        c.beginPath(); c.moveTo(0, .18); c.bezierCurveTo(-.09, .13, -.165, .04, -.155, -.045); c.bezierCurveTo(-.145, -.23, .145, -.23, .155, -.045); c.bezierCurveTo(.165, .04, .09, .13, 0, .18); c.closePath(); c.moveTo(-.03, .215); c.lineTo(0, .17); c.lineTo(.03, .215); c.closePath(); ringed(c, cols[i], .09); c.save(); c.rotate(.5); oval(c, -.085, -.04, .022, .05, 'rgba(255,255,255,.75)'); c.restore(); c.restore(); });
    } else {
      const z = (q - POP) / (1 - POP), x = m[0] + d * .08, y = m[1] - .08, o = bump(z, 0, .3);
      if (o > .03) for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + .2, r = .12 + .13 * z / .3; line(c, [[x + r * cos(a), y + r * sin(a)], [x + (r + .08 * o) * cos(a), y + (r + .08 * o) * sin(a)]], .026, cols[i], .045); }
      for (let j = 0; j < 9; j++) { const a = j * 2.4 + i, v = .22 + .2 * (j * .618 % 1), px = x + v * cos(a) * (1 - (1 - z) ** 3) * 1.3, py = y + v * sin(a) * (1 - (1 - z) ** 3) - .18 * sin(PI * min(1, z * 1.6)) + .5 * z * z; faded(c, 1 - z ** 3, () => { c.save(); c.translate(px, min(py, .06)); c.rotate(j + z * 9); c.beginPath(); c.roundRect(-.046, -.028, .092, .056, .014); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.roundRect(-.034, -.016, .068, .032, .006); c.fillStyle = cols[(i + j % 2) % 3]; c.fill(); c.restore(); }); }
    }
  },
  duck(c, p, S, t, ink, k) {
    const d = S.F[0] < 0 ? -1 : 1, bob = sin(t * TAU * 5), on = ramp(t, .42, .48) * (1 - ramp(t, .9, .955)), w = inPlace(S, 1.02, .1 * near(S), .16), h = flat(S.onHead(S.B.jaws[1] - .12, 0, .045)), x = w[0] + (h[0] - w[0]) * on, y = w[1] + .02 + .012 * bob * (1 - on) + (h[1] - w[1] - .02) * on - .1 * bump(t, .42, .5), tilt = .09 * sin(t * TAU * 5 + 1) + (p.hr * RAD) * on;
    if (on < .5) for (const q of [0, .5]) { const z = (t * 5 + q) % 1; faded(c, (1 - z) * (1 - on * 2) * k, () => { c.beginPath(); c.ellipse(w[0], w[1] + .03, .15 + .14 * z, .035 + .035 * z, 0, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .02; c.stroke(); }); }
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(-d * k * 1.12, k * 1.12); c.beginPath(); c.moveTo(-.16, -.15); c.bezierCurveTo(-.17, .02, -.08, .03, 0, .03); c.bezierCurveTo(.12, .03, .15, -.04, .125, -.1); c.bezierCurveTo(.06, -.12, -.06, -.06, -.16, -.15); c.closePath(); c.moveTo(.15, -.17); c.arc(.07, -.17, .08, 0, TAU); c.moveTo(.13, -.185); c.lineTo(.212, -.165); c.lineTo(.13, -.13); c.closePath(); ringed(c, '#ffd92e', .085);
    c.beginPath(); c.moveTo(.138, -.19); c.quadraticCurveTo(.2, -.19, .212, -.165); c.quadraticCurveTo(.18, -.135, .135, -.137); c.closePath(); c.fillStyle = '#ff8a2b'; c.fill(); oval(c, .09, -.19, .014, .016, '#25202b'); c.beginPath(); c.moveTo(-.07, -.055); c.quadraticCurveTo(-.01, .0, .045, -.05); c.lineCap = 'round'; c.strokeStyle = '#e8b400'; c.lineWidth = .018; c.stroke(); c.restore();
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

// AgentPal on the desktop. The app calls tick() for every frame and moves its small window to wherever this says the cat is.
// All positions are in screen points, measured from the top left of the main screen.
{
const WIN = { w: 540, h: 520, fx: 270, fy: 360 };   // window size, and where the feet stand in it
const SIZES = { s: 44, m: 60, l: 84 };
const INK = { ink: '#0f0d13', accent: '#3350e8', shadow: 'rgba(15,13,19,.16)' };
const TONE = { approval: '#f2a100', question: '#3350e8', done: '#1fa35b', error: '#e5484d' };
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)');

// Held by the scruff: only used while you drag the cat around.
CLIPS.held = { name: 'Held', n: 16, s: 1.5, loop: 1, hidden: 1, f(t) { const a = t * TAU, p = pose({ hx: -.12, hz: .34, cx: 0, cz: .64, dx: .1, dz: .98, ax: .16, az: .3, ay: .15, bx: .16, bz: .3, by: -.15, mx: .02, mz: .02, my: .14, nx: .02, nz: .02, ny: -.14, ta: -62, tc: 20, eye: 1 }); p.roll = 5 * sin(a); p.az += .03 * sin(a); p.bz -= .03 * sin(a); p.tw = 24 * sin(a - .8); return p; } };

// In cursor mode: a click makes it reach for the pointer, wherever that is, and follow it with its paw.
const paw = { which: 'b', aim: null, want: 0, x: 0, y: 0 };   // want: seconds left to still answer a click it could not answer at once
CLIPS.reach = { name: 'Reach', n: 16, s: .78, hidden: 1, f(t) { const r = reaching(t, paw.aim, still.matches); paw.hop = r.hop; return r.p; } };
const aimed = () => paw.aim = grab(COATS[S.coat], clamp((point.x - cat.x) / S.u, -3, 3), clamp((point.y - cat.y) / S.u, -3, 2), paw.which);
function reach() {
  const near = point.x < cat.x ? 'b' : 'a', far = near === 'a' ? 'b' : 'a', again = cat.clip === 'reach' && cat.once;
  paw.which = paw.button === 'middle' ? 'ab' : again ? (paw.which === near ? far : near) : paw.button === 'right' ? far : near;   // quick clicks: one paw after the other
  paw.want = 0; aimed(); cat.moving = false; act('reach');
}

const S = { mode: 'agent', coat: 'ink', u: SIZES.m, home: null, screen: [0, 0, 1440, 900], alerts: [], working: 0, open: true, wait: 'surprise', show: 0, low: 0 };
const cat = { x: 700, y: 500, face: 125, clip: 'idle', t: 0, cur: pose(), since: 0, speed: 1, once: false, idle: 0, moving: false, drop: 0, vy: 0, hold: 0 };
const point = { x: 0, y: 0, still: 0 };
let task = '', taskFor = 0, nap = null;                   // what it does while an agent works, and where the pointer was when it dozed off
let pats = 0, patted = 0;                                 // clicks in a row; seven quick ones bring out the secret animal
let held = null, nag = 0, bubble = null, hover = false;

function setClip(name, { once = false, speed = 1, from = 0 } = {}) {
  if (cat.clip === name && !once && !cat.once) { cat.speed = speed; return; }
  for (const k of ['roll', 'pit', 'yaw']) cat.cur[k] = ((cat.cur[k] + 180) % 360 + 360) % 360 - 180;
  Object.assign(cat, { clip: name, once, speed, t: from, since: 0 });
}
function act(name, speed = 1) { if (still.matches && (name === 'dizzy' || name === 'roll')) name = 'meow'; setClip(name, { once: true, speed }); cat.idle = 0; }
const turn = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;
const onRight = () => cat.x > (S.screen[0] + S.screen[2]) / 2;
const facingYou = () => CLIPS[cat.clip].aim ? (onRight() ? 180 - CLIPS[cat.clip].aim : CLIPS[cat.clip].aim) : S.mode === 'agent' ? 90 + (S.home[0] > (S.screen[0] + S.screen[2]) / 2 ? 1 : -1) * (BODY[COATS[S.coat].kind].turn || 16) : abs(((cat.face - 90 + 540) % 360) - 180) < 55 ? cat.face : cos(cat.face * RAD) < 0 ? 124 : 56;
const asleep = () => cat.clip === 'sleep' || cat.clip === 'lie';

// Something to do while an agent works. "Surprise me" picks another one every half minute or so.
function waiting(dt) {
  taskFor -= dt;
  const own = waitsFor(COATS[S.coat].kind), list = own.filter(k => !(still.matches && CLIPS[k].big));
  if (!CLIPS[cat.clip].wait) taskFor = max(taskFor, 20);   // no quick switch right after it starts
  if (own.includes(S.wait)) task = S.wait;                 // a choice meant for another animal counts as "Surprise me"
  else if (!list.includes(task) || taskFor <= 0 && cat.t < .1) { const other = list.filter(k => k !== task); task = other[floor(Math.random() * other.length)]; taskFor = 24 + Math.random() * 14; }
  setClip(task);
}
function wakeUp(speed) { setClip('wake', { once: true, speed }); cat.idle = 0; }

function goal() {
  const [l, t, r, b] = S.screen, u = S.u;
  if (S.mode === 'agent') return [clamp(S.home[0], l + u * .7, r - u * .7), clamp(S.home[1], t + u * 1.7, b - 8)];
  const side = point.x + u * 1.6 > r ? -1 : 1;           // beside and a little below the pointer, so it stays off what you are reading
  return [clamp(point.x + side * u * .95, l + u * .6, r - u * .6), clamp(point.y + u * 1.05, t + u * 1.6, b - 8)];
}

/* ---------- shaking the mouse, in cursor mode ---------- */
let shakes = [], lastDir = 0, turnX = 0, turnAt = 0, calm = 0;
function watchShake(x, now) {
  const dx = x - point.x; if (abs(dx) < 1) return;
  const dir = Math.sign(dx);
  if (lastDir && dir !== lastDir) { const far = abs(point.x - turnX), v = far / max(1, now - turnAt); if (far > 50) shakes.push({ at: now, v }); turnX = point.x; turnAt = now; }
  if (!lastDir) { turnX = x; turnAt = now; }
  lastDir = dir; shakes = shakes.filter(s => now - s.at < 900);
  if (shakes.length >= 6 && now > calm && !cat.once) { const v = shakes.reduce((a, s) => a + s.v, 0) / shakes.length; act(v > 2.4 ? 'dizzy' : 'purr'); shakes = []; calm = now + 5000; }
}

/* ---------- alerts ---------- */
const top = () => S.alerts[0];
function layout() {
  const a = top(), el = $('bubble'), tail = $('tail'), show = a && !held;
  if (!show) { if (bubble) { el.className = tail.className.baseVal = ''; bubble = null; } return; }
  const pill = !S.open && !hover, more = S.alerts.length - 1, key = JSON.stringify([a.id, a.kind, a.title, a.text, a.from, pill, more, S.u]);
  if (!bubble || bubble.key !== key) {
    el.style.setProperty('--c', TONE[a.kind]);
    el.querySelector('span').textContent = pill && more ? `${more + 1} waiting` : a.title;
    el.querySelector('p').textContent = a.text || '';
    el.querySelector('small').textContent = [a.from, more ? `${more} more waiting` : ''].filter(Boolean).join(' · ');
    el.className = pill ? 'on pill' : 'on';
    bubble = { key, w: el.offsetWidth, h: el.offsetHeight };
  }
  const [l, t, r] = S.screen, u = S.u, B = BODY[COATS[S.coat].kind], ear = ((B.top || 1.5) * (1 - S.low) + (B.low || 1.02) * S.low) * u, { w, h } = bubble;
  const above = cat.y - ear - 12 - h > t + 4, y = above ? WIN.fy - ear - 12 - h : WIN.fy + 22;
  const x = clamp(WIN.fx - w / 2, max(4, l + 8 - cat.x + WIN.fx), min(WIN.w - w - 4, r - 8 - cat.x + WIN.fx - w)), tx = clamp(WIN.fx - 8, x + 14, x + w - 30);
  Object.assign(bubble, { x, y });
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  tail.style.transform = `translate(${tx.toFixed(1)}px,${(above ? y + h - 1 : y - 8).toFixed(1)}px)${above ? '' : ' scaleY(-1)'}`;
  tail.className.baseVal = 'on';
}
const inBubble = (x, y) => { if (!bubble) return false; const bx = x - cat.x + WIN.fx - bubble.x, by = y - cat.y + WIN.fy - bubble.y; return bx > -2 && by > -2 && bx < bubble.w + 2 && by < bubble.h + 10; };
const onCat = (x, y) => { const u = S.u, low = asleep() || cat.clip === 'wake', B = BODY[COATS[S.coat].kind], [wide, high] = B.hit || [.56, 1.42]; return abs(x - cat.x) < u * wide && y < cat.y + u * .12 && y > cat.y - u * (low ? min(high, .95) : high); };

/* ---------- one frame ---------- */
function move(dt) {
  const u = S.u, clip = CLIPS[cat.clip], agent = S.mode === 'agent', a = top();
  cat.since += dt; paw.want = max(0, paw.want - dt);
  if (paw.want && !held && hypot(point.x - cat.x, point.y - cat.y + u * .6) < u * 2.4 && (cat.clip === 'wake' ? cat.t > .3 : !(asleep() && !cat.once))) reach();
  if (cat.clip === 'reach') aimed();
  let dx = 0, dy = 0, d = 0;
  if (held && held.moved) {
    cat.x = held.x; cat.y = held.y; cat.drop = 0; setClip('held'); cat.once = false; cat.idle = 0;
    cat.face = turn(cat.face, 90, 1 - exp(-dt * 9));
  } else {
    const [gx, gy] = goal(); dx = gx - cat.x; dy = gy - cat.y; d = hypot(dx, dy);
    const busy = S.show > 0 || agent && S.working > 0, urgent = a && S.open;
    S.show = max(0, S.show - dt);
    if (busy || urgent) cat.idle = 0;
    if (cat.clip === 'lie' && (busy || urgent)) { cat.once = false; setClip('sit'); }
    // Once asleep it stays asleep. Only new work, an alert, being moved, or the pointer going well away wakes it.
    if (!cat.once && asleep()) {
      if (urgent || busy) wakeUp(2);
      else if (agent ? d > u * 1.6 : hypot(point.x - nap.x, point.y - nap.y) > u * 4) wakeUp(2);
    } else if (!cat.once && d > (cat.moving ? 4 : agent ? 3 : u * .9)) {
      const v = clamp(d * 5, 70, 1700) * (still.matches ? .5 : 1), s = min(d, v * dt);
      cat.x += dx / d * s; cat.y += dy / d * s; cat.moving = true; cat.idle = 0;
      if (d > 3) cat.face = turn(cat.face, atan2(dy / CY, dx) / RAD, 1 - exp(-dt * 11));
      const run = v > u * 5.4;
      setClip(run ? 'run' : 'walk', { speed: clamp(v / u / (run ? 5.2 : 2), .7, run ? 1.7 : 2.3) });
    } else if (!cat.once) {
      if (cat.moving) { cat.moving = false; setClip('idle'); }
      cat.face = turn(cat.face, facingYou(), 1 - exp(-dt * 5)); cat.idle += dt;
      const asks = a && (a.kind === 'approval' || a.kind === 'question');
      if (urgent && asks && (nag += dt) > 14 && !still.matches) { nag = 0; act(cat.x > (S.screen[0] + S.screen[2]) / 2 ? 'pawL' : 'pawR', .8); }
      else if (busy && !urgent) waiting(dt);
      else if (cat.idle > (agent ? 75 : 40)) { nap = { x: point.x, y: point.y }; setClip('lie', { once: true, from: lieFrom(cat.clip) }); }
      else if (cat.idle > 1.2 || agent) setClip('sit'); else setClip('idle');
    } else cat.face = cat.clip === 'reach' ? turn(cat.face, paw.aim.yaw, 1 - exp(-dt * 26)) : turn(cat.face, { pawL: 52, pawR: 128 }[cat.clip] || facingYou(), 1 - exp(-dt * 12));
  }
  // Like a real cat, mostly keep still: one small movement, then a pause. It also saves power.
  const calmly = !cat.once && !cat.moving && !held && (cat.clip === 'sit' || cat.clip === 'sleep');
  if (calmly && cat.hold > 0) cat.hold -= dt; else { cat.hold = 0; cat.t += dt * cat.speed / clip.s; }
  if (cat.t >= 1) {
    if (calmly) { cat.t = 0; cat.hold = cat.clip === 'sleep' ? 1.5 : 5 + Math.random() * 6; }
    else if (!cat.once) cat.t %= 1;
    else { const was = cat.clip; cat.once = false; setClip(was === 'lie' ? 'sleep' : d > u ? 'walk' : S.mode === 'agent' ? 'sit' : 'idle'); }
  }
  if (cat.drop) { cat.vy += 2600 * dt; cat.drop = max(0, cat.drop - cat.vy * dt); if (!cat.drop) { cat.vy = 0; cat.land = 1; } }
  const p = posed(cat.clip, clamp(cat.t, 0, 1), cat.face);
  if (bubble) p.say = p.spin = p.zzz = 0;
  if (cat.hold > 0) p.zzz = 0;
  S.low += ((asleep() ? 1 : 0) - S.low) * (1 - exp(-dt * 5));
  if (cat.land) { cat.land = max(0, cat.land - dt * 5); p.sq = 1 - .16 * sin(PI * cat.land); }
  if (a && a.kind === 'done' && S.open && !cat.moving && !cat.once) p.happy = 1;
  if (!clip.wait && p.eye > .2 && !(held && held.moved)) {
    p.gx = clamp((point.x - cat.x) / 160, -1, 1); p.gy = clamp((point.y - cat.y + u) / 160, -1, 1);
    if (!cat.once && !cat.moving && point.still < 6) { p.hy += -18 * p.gx * (sin(cat.face * RAD) > 0 ? 1 : -1); p.hp += 10 * p.gy; }
  }
  if (!cat.once) cat.cur.yaw += 360 * Math.round((p.yaw - cat.cur.yaw) / 360);   // the short way round
  mix(cat.cur, p, 1 - exp(-dt * (cat.since < .16 ? cat.clip === 'reach' ? 30 : 15 : cat.moving || cat.once ? 55 : clip.wait && cat.since > .5 ? 40 : 14)), cat.cur);
  for (const k of ['dizzy', 'happy']) cat.cur[k] = p[k];
  const hop = cat.clip === 'reach' ? paw.hop * u : 0, q = 1 - exp(-dt * 30);   // the hop towards the pointer, and back
  paw.x += ((hop && paw.aim.dx * hop) - paw.x) * q; paw.y += ((hop && paw.aim.dy * hop) - paw.y) * q; if (!hop && hypot(paw.x, paw.y) < .3) paw.x = paw.y = 0;
}
let drawn = null;
function draw() {
  const u = S.u, c0 = cat.cur, fx = SHOWN.some(k => c0[k] > .05), up = held && held.moved;
  const now = [S.coat, u, up, fx ? cat.t : 0, cat.drop, Math.round(cat.face * 4)].join();
  if (drawn && drawn.now === now && KEYS.every(k => abs(drawn.p[k] - c0[k]) < (k === 'gx' || k === 'gy' ? .03 : abs(c0[k]) > 2 ? .15 : .002))) return;
  drawn = { now, p: { ...c0 } };
  const cv = $('cat'), k = devicePixelRatio || 1, w = Math.ceil(u * 4.2), h = Math.ceil(u * 4.4), x = w / 2, y = Math.ceil(u * 3.2), W = Math.round(w * k), H = Math.round(h * k);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: WIN.fx - x + 'px', top: WIN.fy - y + 'px' }); }
  const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, w, h);
  drawAnimal(c, c0, { coat: S.coat, x, y: y - cat.drop, u, yaw: cat.face, ink: up ? { ...INK, shadow: 'transparent' } : INK, t: cat.t });
}

/* ---------- called by the app ---------- */
Object.assign(globalThis, {
  setup(o) {                                              // mode, coat, looks, size, home; only what changed
    if (o.looks) { useLooks(o.looks); drawn = null; if (!COATS[S.coat]) S.coat = 'ink'; }
    if (o.coat && COATS[o.coat]) { const first = !S.ready; S.coat = o.coat; if (!first && !o.quiet) act('meow'); }
    if (o.size) S.u = SIZES[o.size] || S.u;
    if (o.home) S.home = o.home;
    if ('found' in o) S.found = o.found;
    if (o.wait) { S.wait = CLIPS[o.wait] ? o.wait : 'surprise'; taskFor = 0; if (!o.quiet) { S.show = 7; if (o.wait === 'surprise') task = ''; } }   // show the choice for a moment
    if (o.mode && o.mode !== S.mode) { S.mode = o.mode; cat.idle = 0; shakes = []; if (S.ready && asleep()) wakeUp(2); }
    if (!S.ready && S.home) { S.ready = true; [cat.x, cat.y] = goal(); }
    if (bubble) bubble.key = '';
  },
  alerts(list, working, open) {
    const had = new Set(S.alerts.map(a => a.id + a.kind + a.at)), fresh = list.find(a => !had.has(a.id + a.kind + a.at));
    S.alerts = list; S.working = working; S.open = open;
    if (fresh) { nag = 0; cat.idle = 0; if (!asleep() && !held) act(fresh.kind !== 'done' ? 'meow' : BODY[COATS[S.coat].kind].cheer || 'purr'); }
  },
  tick(dt, x, y, screen) {
    dt = min(dt, .1); if (screen) { S.screen = screen; }
    if (S.mode === 'cursor') watchShake(x, performance.now());
    point.still = hypot(x - point.x, y - point.y) > .5 ? 0 : point.still + dt; point.x = x; point.y = y;
    move(dt); hover = !!bubble && inBubble(x, y); layout(); draw();
    const hot = held ? 2 : S.mode === 'agent' && (hover || onCat(x, y)) ? 1 : 0;
    const lively = held || cat.moving || cat.once || cat.drop || cat.land || cat.since < .4 || paw.want || paw.x || paw.y;
    return [cat.x + paw.x - WIN.fx, cat.y + paw.y - WIN.fy, hot, lively ? 60 : CLIPS[cat.clip].wait ? CLIPS[cat.clip].fps : point.still < 1 && (S.mode === 'cursor' || hypot(x - cat.x, y - cat.y) < 340) ? 20 : cat.hold > 0 ? (point.still < 1 ? 10 : 5) : asleep() ? 12 : 20];
  },
  press(x, y) { held = { sx: x, sy: y, dx: cat.x - x, dy: cat.y - y, x: cat.x, y: cat.y, bubble: inBubble(x, y), moved: false }; },
  pull(x, y) {
    if (!held || held.bubble) return;
    if (!held.moved && hypot(x - held.sx, y - held.sy) > 4) { held.moved = true; held.dx = 0; held.dy = S.u * 1.12; }
    if (held.moved) { held.x = x + held.dx; held.y = y + held.dy; }
  },
  release() {                                             // says what the press turned out to be
    const h = held; held = null; if (!h) return null;
    if (h.bubble) return ['open', top() ? top().id : ''];
    if (h.moved) {
      const lift = 26, [l, t, r, b] = S.screen; S.home = [clamp(h.x, l + S.u * .7, r - S.u * .7), clamp(h.y + lift, t + S.u * 1.7, b - 8)];
      cat.x = S.home[0]; cat.drop = max(0, S.home[1] - h.y); cat.y = S.home[1]; cat.vy = 0; cat.moving = false; setClip('sit'); return ['home', ...S.home];
    }
    const now = performance.now(), secret = catalog().secret[0]; pats = now - patted < 700 ? pats + 1 : 1; patted = now;
    if (pats >= 7 && !S.found) { pats = 0; S.found = true; S.coat = secret; act(BODY[COATS[secret].kind].cheer); return ['found', secret]; }
    act(asleep() ? 'wake' : S.alerts.length ? 'meow' : 'purr'); return ['pet'];
  },
  mouse(button, x, y) {                                   // a click anywhere, in cursor mode
    if (S.mode !== 'cursor' || held) return;
    point.x = x; point.y = y; point.still = 0; paw.button = button; paw.want = 1.2; cat.idle = 0;
    if (cat.clip === 'sleep') { setClip('wake', { once: true, speed: 2.6, from: .08 }); }
  },
  scrolled() { if (S.mode === 'cursor' && !cat.once && !asleep() && !cat.moving && performance.now() > calm) { calm = performance.now() + 8000; act('roll'); } },
  peek: () => ({ mode: S.mode, clip: cat.clip, paw: { which: paw.which, x: paw.x, y: paw.y, want: paw.want }, x: cat.x, y: cat.y, home: S.home, bubble: bubble && { x: bubble.x, y: bubble.y, w: bubble.w, h: bubble.h, title: $('bubble').querySelector('span').textContent, text: $('bubble').querySelector('p').textContent, from: $('bubble').querySelector('small').textContent, pill: $('bubble').classList.contains('pill') }, alerts: S.alerts.length, working: S.working }),
  icon(size, coat) {                                      // the app icon: the head on a plain tile
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'), k = size / 1024; c.scale(k, k);
    c.beginPath(); c.roundRect(100, 100, 824, 824, 186); c.fillStyle = '#dedee1'; c.fill(); c.save(); c.clip();
    drawAnimal(c, pose(), { coat, head: 1, x: 512, y: 600, u: 740, yaw: 90 }); c.restore();
    return cv.toDataURL('image/png');
  },
});
}

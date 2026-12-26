// The customizer. Every change is applied and saved at once; the app passes it on to the animal on your screen.
{
const $ = id => document.getElementById(id), INK = { ink: '#0f0d13', accent: '#3350e8', shadow: 'rgba(15,13,19,.16)' };
const FUR = [['Black', '#17151c'], ['Charcoal', '#4a4b54'], ['Grey', '#8a8f9b'], ['Silver', '#b9bec8'], ['White', '#f3f1ed'], ['Cream', '#ecd9ba'], ['Ginger', '#ee8b36'], ['Cinnamon', '#a9683c'], ['Brown', '#5f4232']];
const EYE = [['Green', '#7ddc5c'], ['Lime', '#c4f26b'], ['Gold', '#ffd447'], ['Amber', '#f59a23'], ['Blue', '#57b4ff'], ['Ice blue', '#b5e6f7'], ['Brown', '#2b1a12']];
const MARK = [['White', '#f1eeea'], ['Cream', '#f0d9b5'], ['Ginger', '#ee8b36'], ['Grey', '#8a8f9b'], ['Black', '#1d1a22']];
const KINDS = [['cat', 'Cat'], ['pup', 'Puppy'], ['bunny', 'Bunny']];
const MARKS = [['socks', 'Socks'], ['chin', 'Chin'], ['chest', 'Chest'], ['tip', 'Tail tip'], ['stripes', 'Stripes'], ['points', 'Siamese points']];
const POSES = [['sit', 'Sit'], ['walk', 'Walk'], ['sleep', 'Sleep'], ['roll', 'Roll over']];

let looks = [], coat = 'smoke', undo = null, due = 0;
const look = id => looks.find(l => l.id === id) || { id, ...LOOKS[id] }, mine = id => !LOOKS[id], changed = id => !mine(id) && looks.some(l => l.id === id);

function save() { useLooks(looks); if (!due) due = requestAnimationFrame(() => { due = 0; globalThis.webkit?.messageHandlers?.studio?.postMessage({ looks, coat }); }); }
function edit(patch) {
  const o = { ...look(coat), ...patch }, i = looks.findIndex(l => l.id === coat);
  looks = i < 0 ? [...looks, o] : looks.map((l, j) => j === i ? o : l);
  undo = null; save(); paint();
}
function choose(id) { coat = id; undo = null; save(); paint(); }

/* ---------- controls ---------- */
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
function swatches(key, list) {
  for (const [n, c] of list) { const s = el(`<label class="sw" style="--c:${c}" title="${n}"><input type="radio" name="${key}" value="${c}" aria-label="${n}"><i></i></label>`); s.firstChild.onchange = () => edit({ [key]: c }); $(key).append(s); }
  const own = el(`<label class="sw own" title="Any colour"><input type="color" aria-label="Any colour"><i></i></label>`); own.firstChild.oninput = e => edit({ [key]: e.target.value }); $(key).append(own);
}
swatches('fur', FUR); swatches('eye', EYE); swatches('mark', MARK);
for (const [k, n] of KINDS) { const s = el(`<label class="pill"><input type="radio" name="kind" value="${k}"><span>${n}</span></label>`); s.firstChild.onchange = () => edit({ kind: k }); $('kind').append(s); }
for (const [k, n] of MARKS) { const s = el(`<label class="pill"><input type="checkbox" value="${k}"><span>${n}</span></label>`); s.firstChild.onchange = e => edit({ [k]: e.target.checked ? 1 : 0 }); $('marks').append(s); }
for (const [k, n] of POSES) { const b = el(`<button type="button" value="${k}">${n}</button>`); b.onclick = () => { act.clip = k; act.t = 0; act.wait = 0; poses(); }; $('poses').append(b); }
const poses = () => { for (const b of $('poses').children) b.setAttribute('aria-pressed', b.value === act.clip); };
$('name').oninput = e => edit({ name: e.target.value });
document.querySelector('form').onsubmit = e => e.preventDefault();
$('reset').onclick = () => { const was = { looks, coat }; looks = looks.filter(l => l.id !== coat); save(); undo = { ...was, said: 'Changes removed.' }; paint(); };
$('remove').onclick = () => { const was = { looks, coat }, n = look(coat).name.trim() || 'Animal'; looks = looks.filter(l => l.id !== coat); coat = 'smoke'; save(); undo = { ...was, said: `${n} deleted.` }; paint(); };
$('undo').onclick = () => { ({ looks, coat } = undo); undo = null; save(); paint(); };
function addNew() {
  const from = look(coat), id = 'my' + Date.now().toString(36);
  looks = [...looks, { ...from, id, name: '' }]; choose(id); $('name').focus();
}

function paint() {
  const o = look(coat), box = $('animals'), ids = Object.keys(COATS);
  if (box.dataset.ids !== ids.join()) {
    box.dataset.ids = ids.join(); box.replaceChildren(...ids.map(id => { const b = el('<button type="button"><canvas width="132" height="132"></canvas><span></span></button>'); b.value = id; b.onclick = () => choose(id); return b; }));
    const n = el('<button type="button"><i></i><span>New</span></button>'); n.onclick = addNew; box.append(n);
  }
  for (const b of box.querySelectorAll('button[value]')) {
    const on = b.value === coat, n = look(b.value).name.trim() || 'No name', key = JSON.stringify(look(b.value));
    if (on && b.getAttribute('aria-pressed') !== 'true') b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    b.setAttribute('aria-pressed', on); b.lastChild.textContent = n; b.title = n;
    if (b.dataset.key !== key) {
      b.dataset.key = key; const c = b.firstChild.getContext('2d'), k = COATS[b.value].kind; c.setTransform(3, 0, 0, 3, 0, 0); c.clearRect(0, 0, 44, 44);
      drawAnimal(c, pose(), { coat: b.value, head: 1, x: 22, y: k === 'bunny' ? 33 : k === 'pup' ? 25 : 27, u: k === 'bunny' ? 27 : 36, yaw: 90, ink: INK });
    }
  }
  if ($('name') !== document.activeElement || $('name').value !== o.name) $('name').value = o.name;
  $('name').placeholder = 'Give it a name';
  for (const k of ['fur', 'eye', 'mark']) {
    const v = (o[k] || '#f1eeea').toLowerCase(); let hit = false;
    for (const i of $(k).querySelectorAll('[type=radio]')) hit = (i.checked = i.value === v) || hit;
    const own = $(k).querySelector('.own'); own.classList.toggle('on', !hit); own.style.setProperty('--c', v); own.firstChild.value = v;
  }
  for (const i of $('kind').querySelectorAll('input')) i.checked = i.value === o.kind;
  for (const i of $('marks').querySelectorAll('input')) { i.checked = !!o[i.value]; i.parentNode.hidden = i.value === 'points' && o.kind !== 'cat'; }
  $('markBox').hidden = !(o.socks || o.chin || o.chest || o.tip);
  $('reset').hidden = !changed(coat); $('remove').hidden = !mine(coat);
  $('undo').hidden = !undo; $('said').textContent = undo ? undo.said : '';
  act.fresh = true;
}

/* ---------- preview ---------- */
const act = { clip: 'sit', t: 0, wait: 0, yaw: 74, cur: pose(), last: 0, fresh: true, drag: null };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = min(.05, (now - act.last) / 1000 || 0); act.last = now;
  const calm = act.clip === 'sit' || act.clip === 'sleep', c = CLIPS[act.clip], cv = $('view');
  if (act.wait > 0) act.wait -= dt; else if ((act.t += dt / c.s) >= 1) { act.t = calm ? 0 : act.t % 1; if (calm) act.wait = 3; else if (act.clip === 'roll') { act.t = 0; act.wait = 1.2; } }
  const p = posed(act.clip, clamp(act.t, 0, 1), act.yaw), was = { ...act.cur }; mix(act.cur, p, 1 - exp(-dt * 16), act.cur); for (const k of ['dizzy', 'happy']) act.cur[k] = p[k];
  const W = cv.clientWidth, H = cv.clientHeight, k = devicePixelRatio || 1, size = [W, H, k, act.yaw].join();
  if (!act.fresh && act.size === size && !(act.clip === 'sleep') && KEYS.every(q => abs(was[q] - act.cur[q]) < .0005)) return;
  act.fresh = false; act.size = size;
  if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
  const g = cv.getContext('2d'), u = min(W / 2.3, H / 2.5); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  drawAnimal(g, act.cur, { coat, x: W / 2, y: H * .5 + u * .72, u, yaw: act.yaw, ink: INK, t: act.t });
}
$('view').onpointerdown = e => { act.drag = [e.clientX, act.yaw]; $('view').setPointerCapture(e.pointerId); };
$('view').onpointermove = e => { if (act.drag) act.yaw = act.drag[1] - (e.clientX - act.drag[0]) * .8; };
$('view').onpointerup = $('view').onpointercancel = () => { act.drag = null; };
$('view').onkeydown = e => { const d = { ArrowLeft: 15, ArrowRight: -15 }[e.key]; if (d) { act.yaw += d; e.preventDefault(); } };

globalThis.begin = o => { looks = o.looks || []; useLooks(looks); coat = COATS[o.coat] ? o.coat : 'smoke'; poses(); paint(); requestAnimationFrame(frame); };
globalThis.now = () => ({ looks, coat });
if (!globalThis.webkit?.messageHandlers?.studio) begin({});
}

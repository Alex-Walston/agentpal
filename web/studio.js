// The customizer. Every change is applied and saved at once; the app passes it on to the animal on your screen.
{
const $ = id => document.getElementById(id), INK = { ink: '#0f0d13', accent: '#3350e8', shadow: 'rgba(15,13,19,.16)' };
const FUR = [['Black', '#17151c'], ['Charcoal', '#4a4b54'], ['Grey', '#8a8f9b'], ['Silver', '#b9bec8'], ['White', '#f3f1ed'], ['Cream', '#ecd9ba'], ['Ginger', '#ee8b36'], ['Cinnamon', '#a9683c'], ['Brown', '#5f4232']];
const EYE = [['Green', '#7ddc5c'], ['Lime', '#c4f26b'], ['Gold', '#ffd447'], ['Amber', '#f59a23'], ['Blue', '#57b4ff'], ['Ice blue', '#b5e6f7'], ['Brown', '#2b1a12']];
const MARK = [['White', '#f1eeea'], ['Cream', '#f0d9b5'], ['Ginger', '#ee8b36'], ['Grey', '#8a8f9b'], ['Black', '#1d1a22']];
const SKIN = [['Green', '#6fae54'], ['Dark green', '#3f7a3a'], ['Mint', '#8fd9b0'], ['Yellow', '#f0c04e'], ['Orange', '#ee8b36'], ['Blue', '#5aa9d6'], ['Pink', '#f2a3b5'], ['Grey', '#8a8f9b'], ['White', '#f3f1ed']];
const FEATHER = [['Blue', '#57b4ff'], ['Yellow', '#ffd95a'], ['Red', '#e5534b'], ['Green', '#6cc26a'], ['Orange', '#f59a3c'], ['Pink', '#f7a8bd'], ['Brown', '#8a5b3c'], ['Black', '#22202a'], ['White', '#f3f1ed']];
const EXTRA = [['Red', '#e5484d'], ['Yellow', '#ffd447'], ['Green', '#3f7a3a'], ['Blue', '#3350e8'], ['Sky blue', '#2f7fd6'], ['Purple', '#7a5bd0'], ['Pink', '#f07fa0'], ['Black', '#1d1a22'], ['White', '#f1eeea']];
const MARKS = { socks: 'Socks', chin: 'Chin', chest: 'Chest', tip: 'Tail tip', stripes: 'Stripes', points: 'Siamese points', mask: 'Black mask', wrinkles: 'Wrinkles', tongue: 'Tongue out', bowtie: 'Bow tie', facemask: 'Face mask', brows: 'Eyebrows', odd: 'Odd eyes', blaze: 'White muzzle', pants: 'Fluffy pants', bandana: 'Bandana', spots: 'Spots', lots: 'Extra spots', patch: 'Eye patch', collar: 'Collar', tan: 'Tan points', jumper: 'Jumper', hat: 'Bobble hat', belly: 'Pale belly', backstripe: 'Back stripe', cheeks: 'Full cheeks', blush: 'Rosy cheeks', crest: 'Crest', wingbars: 'Wing bars', cheekdots: 'Cheek spots', teeth: 'Toothy grin', ridges: 'Spikes', bands: 'Tail bands', shades: 'Sunglasses', fat: 'Chubby tail', smile: 'Smile', muzzle: 'Muzzle', orange: 'Orange on its head', helmet: 'Digging helmet', crown: 'Crown' };
// The marks that are drawn in the marking colour.
const COLOURED = ['socks', 'chin', 'chest', 'tip', 'facemask', 'brows', 'blaze', 'pants', 'spots', 'lots', 'patch', 'tan', 'belly', 'bands', 'muzzle'];
const POSES = [['sit', 'Sit'], ['walk', 'Walk'], ['sleep', 'Sleep'], ['roll', 'Roll over']];

let looks = [], coat = 'smoke', undo = null, due = 0;
const look = id => looks.find(l => l.id === id) || { id, ...LOOKS[id] }, mine = id => !LOOKS[id], changed = id => !mine(id) && looks.some(l => l.id === id);

function save() { useLooks(looks); due ||= setTimeout(() => { due = 0; globalThis.webkit?.messageHandlers?.studio?.postMessage({ looks, coat }); }, 20); }
function edit(patch) {
  const o = { ...look(coat), ...patch }, i = looks.findIndex(l => l.id === coat);
  looks = i < 0 ? [...looks, o] : looks.map((l, j) => j === i ? o : l);
  undo = null; save(); paint();
}
function choose(id) { coat = id; undo = null; save(); paint(); }

/* ---------- controls ---------- */
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
function swatches(key, list) {
  if ($(key).dataset.list === list[0] + list.length) return;
  $(key).dataset.list = list[0] + list.length; $(key).replaceChildren();
  for (const [n, c] of list) { const s = el(`<label class="sw" style="--c:${c}" title="${n}"><input type="radio" name="${key}" value="${c}" aria-label="${n}"><i></i></label>`); s.firstChild.onchange = () => edit({ [key]: c }); $(key).append(s); }
  const own = el(`<label class="sw own" title="Any colour"><input type="color" aria-label="Any colour"><i></i></label>`); own.firstChild.oninput = e => edit({ [key]: e.target.value }); $(key).append(own);
}
// Another animal: it starts with the marks it is known for, and with its own colours when fur, feathers and skin would not suit each other.
const coated = k => ({ bird: 'Feathers', gator: 'Skin', gecko: 'Skin', frog: 'Skin', axolotl: 'Skin' })[k] || 'Fur', typical = k => Object.values(LOOKS).find(l => l.kind === k);
const kept = {};                                          // the colours it had as each animal, so going back brings them back
function become(kind) {
  const o = look(coat), from = typical(o.kind), to = typical(kind), plain = v => (v || '').toLowerCase(), patch = { kind };
  if (coated(kind) !== coated(o.kind) || plain(o.fur) === from.fur) { patch.fur = to.fur; patch.eye = to.eye; }
  if (KINDS[kind].mark !== KINDS[o.kind].mark) patch.mark = KINDS[kind].mark || '#f1eeea';
  if (KINDS[kind].extra) patch.extra = KINDS[kind].extra[1];
  kept[coat + o.kind] = { fur: o.fur, eye: o.eye, mark: o.mark || KINDS[o.kind].mark || '#f1eeea', ...(o.extra && { extra: o.extra }) }; Object.assign(patch, kept[coat + kind]);
  for (const k of KINDS[kind].on || []) if (o[k] === undefined) patch[k] = 1;
  edit(patch);
}
swatches('eye', EYE); swatches('extra', EXTRA);
for (const k in KINDS) if (!KINDS[k].fixed) $('kind').append(new Option(KINDS[k].name, k));
$('kind').onchange = e => become(e.target.value);
for (const [k, n] of Object.entries(MARKS)) { const s = el(`<label class="pill"><input type="checkbox" value="${k}"><span>${n}</span></label>`); s.firstChild.onchange = e => edit({ [k]: e.target.checked ? 1 : 0 }); $('marks').append(s); }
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
  const o = look(coat), box = $('animals'), ids = Object.keys(COATS).filter(id => !KINDS[COATS[id].kind].fixed);
  if (box.dataset.ids !== ids.join()) {
    box.dataset.ids = ids.join(); box.replaceChildren(...ids.map(id => { const b = el('<button type="button"><canvas width="132" height="132"></canvas><span></span></button>'); b.value = id; b.onclick = () => choose(id); return b; }));
    const n = el('<button type="button"><i></i><span>New</span></button>'); n.onclick = addNew; box.append(n);
  }
  for (const b of box.querySelectorAll('button[value]')) {
    const on = b.value === coat, n = look(b.value).name.trim() || 'No name', key = JSON.stringify(look(b.value));
    if (on && b.getAttribute('aria-pressed') !== 'true') b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    b.setAttribute('aria-pressed', on); b.lastChild.textContent = n; b.title = n;
    if (b.dataset.key !== key) {
      b.dataset.key = key; const c = b.firstChild.getContext('2d'), [y, u] = BODY[COATS[b.value].kind].icon; c.setTransform(3, 0, 0, 3, 0, 0); c.clearRect(0, 0, 44, 44);
      drawAnimal(c, pose(), { coat: b.value, head: 1, x: 22, y, u, yaw: 90, ink: INK });
    }
  }
  if ($('name') !== document.activeElement || $('name').value !== o.name) $('name').value = o.name;
  $('name').placeholder = 'Give it a name';
  const K = KINDS[o.kind], fur = coated(o.kind), used = K.marks.filter(k => o[k]);
  swatches('fur', fur === 'Fur' ? FUR : fur === 'Skin' ? SKIN : FEATHER); swatches('mark', K.mark ? [['Usual', K.mark], ...MARK] : MARK); $('furName').textContent = fur; $('marksName').textContent = K.extra || K.marks.includes('orange') ? 'Markings and extras' : 'Markings';
  for (const [k, usual] of [['fur'], ['eye'], ['mark', K.mark || '#f1eeea'], ['extra', K.extra ? K.extra[1] : '#e5484d']]) {
    const v = (o[k] || usual).toLowerCase(); let hit = false;
    for (const i of $(k).querySelectorAll('[type=radio]')) hit = (i.checked = i.value === v) || hit;
    const own = $(k).querySelector('.own'); own.classList.toggle('on', !hit); own.style.setProperty('--c', v); own.firstChild.value = v;
  }
  $('kind').value = o.kind;
  for (const i of $('marks').querySelectorAll('input')) { i.checked = !!o[i.value]; i.parentNode.hidden = !K.marks.includes(i.value); }
  $('markBox').hidden = !used.some(k => COLOURED.includes(k));
  $('extraBox').hidden = !K.extra || K.extra.length > 2 && !K.extra.slice(2).some(k => o[k]); if (K.extra) $('extraName').textContent = K.extra[0];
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
  const g = cv.getContext('2d'), u = min(W / 2.3, H / 2.5) * (BODY[COATS[coat].kind].view || 1); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  drawAnimal(g, act.cur, { coat, x: W / 2, y: H * .5 + u * .72, u, yaw: act.yaw, ink: INK, t: act.t });
}
$('view').onpointerdown = e => { act.drag = [e.clientX, act.yaw]; $('view').setPointerCapture(e.pointerId); };
$('view').onpointermove = e => { if (act.drag) act.yaw = act.drag[1] - (e.clientX - act.drag[0]) * .8; };
$('view').onpointerup = $('view').onpointercancel = () => { act.drag = null; };
$('view').onkeydown = e => { const d = { ArrowLeft: 15, ArrowRight: -15 }[e.key]; if (d) { act.yaw += d; e.preventDefault(); } };

globalThis.begin = o => { looks = o.looks || []; useLooks(looks); coat = COATS[o.coat] && !KINDS[COATS[o.coat].kind].fixed ? o.coat : 'smoke'; poses(); paint(); requestAnimationFrame(frame); };
globalThis.now = () => ({ looks, coat });
if (!globalThis.webkit?.messageHandlers?.studio) begin({});
}

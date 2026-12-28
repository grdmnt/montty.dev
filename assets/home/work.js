{
const {lerp, seg, smooth, inOut, out, clamp} = M, $ = (i) => document.getElementById(i), root = document.documentElement, all = (q, e = document) => [...e.querySelectorAll(q)];
/* Opened over the front page, it closes by asking for the front page back. On its own, the links just work. */
const inside = parent !== window; if (location.hash === '#dark') { root.dataset.theme = 'dark'; M.late(); }
all('[data-home]').forEach((a) => a.addEventListener('click', (e) => { if (!inside) return; e.preventDefault(); parent.postMessage('montty:home', '*'); }));
if (inside) addEventListener('keydown', (e) => { if (e.key === 'Escape') parent.postMessage('montty:home', '*'); });

const A = M.pin($('arrive')), I = M.pin($('inside')), S = M.pin($('stark')), E = M.pin($('end'));
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/* ---- the blocks. One is held up to read; the rest lie in a pile that has weight and can be thrown about ---- */
const {Engine, Bodies, Body, Composite} = Matter, engine = Engine.create({positionIterations: 10, velocityIterations: 8}), world = engine.world; engine.gravity.scale = .0017;
const blocks = all('.block:not(.extra)').map((el, i) => ({el, i, word: el.querySelector('.mini'), body: null, mode: 'off', x: 0, y: -400, z: 0, a: 0, k: .2, read: 0, v: {x: 0, y: 0, a: 0, k: 0}})), extra = all('.block.extra').map((el, i) => ({el, i}));
const seed = {x: 0, y: 0, size: 100, tilt: 0, turn: 0, swell: 0, deep: 1500}; /* where the cube is, for the hologram that takes over from it */
let B = 400, b = 100, walls = [], held = null, thrown = false, clock = 0, side = -1, sway = 0, nod = 0, stood = false;
M.onSize(() => { const {vw, vh, small} = M, was = b; seed.deep = parseFloat(getComputedStyle($('yard')).perspective) || 1500; B = Math.round(Math.min(vw * (small ? .86 : .9), 540, (vh - 90) * .68)); b = small ? Math.min(vw * .235, 96) : Math.min(120, vh * .145); $('yard').style.setProperty('--w', B + 'px');
  for (const n of blocks) { const band = n.el.querySelector('.art').offsetHeight, w = n.word.offsetWidth, s = Math.min(band * .68, B * .21) / parseFloat(getComputedStyle(n.word).fontSize); n.top = {s, x: B * .066 + w * s / 2 - B / 2, y: band * .48 - B / 2}; }
  Composite.remove(world, walls); const o = {isStatic: true, friction: .8}; walls = [Bodies.rectangle(vw / 2, M.tall + 100, vw * 3, 200, o), Bodies.rectangle(-100, -vh, 200, vh * 6, o), Bodies.rectangle(vw + 100, -vh, 200, vh * 6, o)]; Composite.add(world, walls);
  for (const n of blocks) if (n.body) { Body.scale(n.body, b / was, b / was); Body.setPosition(n.body, {x: clamp(n.body.position.x, b, vw - b), y: Math.min(n.body.position.y, M.tall - b)}); } });
M.onTall(() => { if (walls[0]) Body.setPosition(walls[0], {x: M.vw / 2, y: M.tall + 100}); for (const n of blocks) if (n.body && n.body.position.y > M.tall - b / 2) Body.setPosition(n.body, {x: n.body.position.x, y: M.tall - b / 2}); });
const loosen = (n, x, y, a = 0, v = {x: 0, y: 0}) => { if (n.body) return; n.body = Bodies.rectangle(x, y, b, b, {angle: a, restitution: .22, friction: .7, frictionStatic: 1.2, density: .002, slop: .02}); Body.setVelocity(n.body, v); Composite.add(world, n.body); n.mode = 'loose'; };
const lift = (n) => { if (n.body) { n.x = n.body.position.x; n.y = n.body.position.y; n.a = n.body.angle % (Math.PI * 2); if (n.a > Math.PI) n.a -= Math.PI * 2; if (n.a < -Math.PI) n.a += Math.PI * 2; Composite.remove(world, n.body); n.body = null; if (held?.n === n) letGo(); } };
const pour = (to) => blocks.forEach((n, i) => { lift(n); const {vw, vh, small} = M; n.k = b / B; n.read = 0; loosen(n, small ? vw * (.3 + (i % 3) * .2) : vw * (to + (i % 2) * .085 + rnd(i + 4) * .05), M.calm ? vh - b * (.5 + (i / 2 | 0)) : -b * (1 + i * 1.7), M.calm ? 0 : (rnd(i + 8) - .5) * .7); });
/* picking one up: it follows the mouse, and keeps its speed when let go */
/* where the page being read hangs: far enough left that the pointer has room to talk beside it */
const desk = () => M.small ? M.vw / 2 : Math.max(B / 2 + 24, Math.min(M.vw / 2, M.vw - 336 - B / 2));
const letGo = () => { held?.n.el.classList.remove('held'); held = null; };
blocks.forEach((n) => { n.el.addEventListener('pointerdown', (e) => { if (!n.body || e.button) return; if (e.pointerType !== 'mouse') return; e.preventDefault(); held = {n, dx: n.body.position.x - e.clientX, dy: n.body.position.y - e.clientY, x: e.clientX, y: e.clientY, far: 0}; n.el.classList.add('held'); });
  n.el.addEventListener('click', (e) => { if (n.body && (e.pointerType !== 'mouse' || !thrown)) { Body.setVelocity(n.body, {x: (rnd(M.t) - .5) * 7, y: -11}); Body.setAngularVelocity(n.body, (rnd(M.t + 1) - .5) * .3); } }); });
addEventListener('pointermove', (e) => { if (held) { held.far += Math.hypot(e.clientX - held.x, e.clientY - held.y); held.x = e.clientX; held.y = e.clientY; } });
addEventListener('pointerup', () => { if (!held) return; thrown = held.far > 8; letGo(); }); addEventListener('blur', letGo);
function physics() { clock = Math.min(clock + M.dt, 50); while (clock >= 16.6) { clock -= 16.6; if (held) { const o = held.n.body, tx = held.x + held.dx, ty = held.y + held.dy; let vx = (tx - o.position.x) * .32, vy = (ty - o.position.y) * .32; const s = Math.hypot(vx, vy), m = Math.min(1, 38 / (s || 1)); Body.setVelocity(o, {x: vx * m, y: vy * m}); Body.setAngularVelocity(o, o.angularVelocity * .9 - Math.sin(o.angle * 2) * .02); } Engine.update(engine, 16.6); } }

const at = (i) => I.p * 6 - i; /* 0 to 1 while principle i is being read */
/* Safari and phones keep scrolling on their own while a script tries to hold the page still, and the two fight over it.
   There, the same resting places are ordinary scroll snap points instead. */
const native = M.touch || /Apple/.test(navigator.vendor), rests = [...[native ? .5 : .15, 1.5, 2.5, 3.5, 4.5, 5.5].map((n) => [I, n / 6]), [S, .27], [S, .47], [S, .72], [S, .92]];
/* Every block, and every part of Stark, catches the scroll once, so a hard flick can't run past several of them. What's left of a flick is
   ignored; a new one (or a finger that keeps pushing) moves on to the next block. */
if (native) {
  root.classList.add('snap'); const apple = /Apple/.test(navigator.vendor); let now = null, down = false;
  const marks = [[A, 0], ...rests.slice(0, 6), ...[.04, .42, .8, 1.18, 1.56].map((n) => [S, n / 1.72]), [E, .7875]].map(([pin, q]) => { const m = document.createElement('i'); m.className = 'rest'; m.style.setProperty('--q', q); pin.el.append(m); return {m, y: () => pin.top + q * pin.len}; });
  /* Chrome doesn't reliably honour "stop at every one" on a hard flick, so there only the neighbours of the current stop are switched on.
     Safari does honour it, and must keep them all: it remembers stops by number, and jumps to another one when the list changes. */
  const reach = (i) => { if (apple) i = -1; if (i === now) return; now = i; marks.forEach(({m}, k) => m.classList.toggle('live', i < 0 || Math.abs(k - i) < 2)); };
  const here = () => { let b = 0; marks.forEach((n, k) => { if (Math.abs(n.y() - scrollY) < Math.abs(marks[b].y() - scrollY)) b = k; }); return b; };
  reach(-1);
  addEventListener('touchstart', () => { down = true; reach(here()); }, {passive: true});
  for (const e of ['touchend', 'touchcancel']) addEventListener(e, (v) => { down = v.touches.length > 0; }, {passive: true});
  let far = false; for (const e of ['keydown', 'mousedown']) addEventListener(e, () => { far = true; reach(-1); }); for (const e of ['touchstart', 'wheel']) addEventListener(e, () => { far = false; }, {passive: true});
  M.tick(() => { if (!down && !far && M.settled()) reach(here()); });
}
else {
  let was = scrollY, stop = null, since = 0, free = false, touched = false, lastWheel = 0, rate = 0, first = 0, low = 0, way = 0;
  const catchAt = (i, now) => { stop = i; since = now; touched = false; first = low = rate; };
  const line = (i) => { const [pin, q] = rests[i]; return Math.round(pin.top + q * pin.len); };
  addEventListener('wheel', (e) => { if (e.ctrlKey) return; const now = performance.now(), gap = now - lastWheel, d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? M.vh : 1), dir = Math.sign(d); if (!d) return;
    const fresh = gap > 140 || dir !== way; lastWheel = now; way = dir; rate = fresh ? Math.abs(d) / 16 : lerp(rate, Math.abs(d) / clamp(gap, 8, 60), .35);
    if (stop === null) return; low = Math.min(low, rate); const held = now - since;
    if (held > 450 && (fresh || rate > low * 1.6 + .6 || (held > 900 && rate > first * .7))) stop = null; else if (e.cancelable) e.preventDefault(); }, {passive: false});
  addEventListener('touchstart', () => { touched = true; }, {passive: true});
  addEventListener('keydown', (e) => { if (e.key === 'Home' || e.key === 'End') { free = true; stop = null; } else if (performance.now() - since > 250) stop = null; });
  M.gate = (y, now) => {
    const driven = now - lastWheel < 400 || touched; if (M.gliding || free || (!driven && Math.abs(y - was) > M.vh * 1.5)) { if (free && now - M.lastScroll > 300) free = false; stop = null; return was = y; }
    if (stop !== null && now - since > 250 && touched) stop = null;
    if (stop === null) { const down = y > was; for (let n = 0; n < rests.length; n++) { const i = down ? n : rests.length - 1 - n, s = line(i); if (down ? was < s && y >= s : was > s && y <= s) { catchAt(i, now); break; } } }
    if (stop === null) return was = y;
    const s = line(stop); if (Math.abs(y - s) > 1) { if (now - since > 700 && now - lastWheel > 400 && !touched) { stop = null; return was = y; } scrollTo(0, s); } return was = s;
  };
}
const slots = [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, 1], [1, -1, -1]];
/* every block is its own little 3D scene, so the page has to be told which ones are nearer */
const near3 = ([x, y, z], rx, ry) => { const a = rx * Math.PI / 180, b = ry * Math.PI / 180; return 50 + Math.round((y * Math.sin(a) + (z * Math.cos(b) - x * Math.sin(b)) * Math.cos(a)) * 10); };
/* the word on a block is one thing: it darts from the middle to the top of the page, and the text only shows up once it's out of the way */
const word = (n) => { const v = out(seg(n.read, .02, .5)), {s, x, y} = n.top; n.word.style.transform = `translate(${x * v}px,${y * v}px) scale(${lerp(1, s, v)})`; n.el.style.setProperty('--text', smooth(seg(n.read, .5, .95)).toFixed(3)); };
const set = (el, transform, k, read) => { el.style.transform = transform; el.style.visibility = 'visible'; el.style.setProperty('--o', (2.6 / Math.max(.05, k)).toFixed(2)); if (read !== undefined) el.style.setProperty('--read', read.toFixed(3)); };
function stack() {
  const {vw, vh, small, calm, t} = M, fun = calm ? 0 : 1, q = S.near, done = E.p > .3 && !small, away = q > .42;
  if (!stood && M.intro >= .1) { stood = true; pour(.6); }
  side = -1; for (let i = 0; i < 6; i++) if ((i ? at(i) > .06 : M.y > vh * (small ? .3 : .5)) && at(i) < .9 && q < -.8) side = i; /* the first one comes up as the introduction leaves */
  const e = 1 - Math.exp(-M.dt / 220), mx = M.mouse.on && !held ? M.mouse.x / vw - .5 : 0, my = M.mouse.on && !held ? M.mouse.y / vh - .5 : 0; sway = lerp(sway, mx * 14, e); nod = lerp(nod, -my * 10, e);
  const cube = q > -.72 && !done, join = calm ? (cube ? 1 : 0) : inOut(seg(q, -.72, -.05)), swell = calm ? (q > .72 ? 1 : 0) : inOut(native ? seg(q, .5, .82) : seg(q, .7, 1.25)), [tx, ty] = [lerp(vw / 2, cx || vw / 2, swell), lerp(vh / 2, cy || vh / 2, swell)], size = Math.min(vw * .27, vh * .22), [gx, gy] = [-22 + Math.sin(t * .7) * 3 * fun, -34 + (q * 22) * fun];
  if (!cube && blocks[0].mode === 'cube') blocks.forEach((n) => { if (done) return; n.mode = 'off'; loosen(n, n.x, n.y, n.a); n.k = b / B; });
  if (done && blocks[0].mode === 'cube') pour(.66); if (away && !done && blocks[0].mode !== 'cube') blocks.forEach((n) => { lift(n); n.mode = 'cube'; });
  physics();
  blocks.forEach((n) => {
    if (cube) { if (n.mode !== 'cube') { lift(n); n.mode = 'cube'; n.k0 = n.k; } n.el.classList.remove('loose', 'reading'); const ghost = away && q < .6 && slots[n.i][2] > 0; n.el.classList.toggle('ghost', ghost); if (ghost) n.word.style.opacity = 1 - seg(q, .42, .56); if (away && !ghost) { n.el.style.visibility = 'hidden'; return; }
      const [sx, sy, sz] = slots[n.i], k = lerp(n.k0 ?? b / B, size / B, join) , h = size / 2, X = lerp(n.x, tx, join), Y = lerp(n.y, ty, join) - Math.sin(join * Math.PI) * vh * .12 * rnd(n.i + 3), g = lerp(1, unit * 1.5 / size, swell);
      n.read *= .8; n.el.style.zIndex = near3(slots[n.i], gx, gy); set(n.el, `translate3d(${X}px,${Y}px,${lerp(-n.k0 * B / 2 || 0, -size, join)}px) scale3d(${g},${g},${g}) rotateX(${gx * join}deg) rotateY(${gy * join}deg) translate3d(${sx * h * join}px,${sy * h * join}px,${sz * h * join}px) rotateZ(${n.a * (1 - join)}rad) scale3d(${k},${k},${k})`, k * g, n.read); return; }
    n.el.classList.remove('ghost'); if (n.mode === 'off') { n.el.style.visibility = 'hidden'; return; }
    const up = n.i === side; if (up && n.mode !== 'read') { if (n.body) { n.v = {x: n.body.velocity.x * 60, y: n.body.velocity.y * 60, a: 0, k: 0}; lift(n); } n.mode = 'read'; } if (!up && n.mode === 'read') { loosen(n, n.x, n.y, n.a + (n.i % 2 ? .1 : -.1), {x: n.v.x / 60 + (rnd(n.i + 60) - .5) * 5, y: 2}); }
    n.el.classList.toggle('loose', !!n.body); n.el.classList.toggle('reading', up); const f = 1 - Math.exp(-M.dt / 90); let rx = 0, ry = 0;
    if (n.body) { n.x = n.body.position.x; n.y = n.body.position.y; n.a = n.body.angle; n.k = lerp(n.k, b / B, f); n.read = lerp(n.read, 0, 1 - Math.exp(-M.dt / 45)); n.tilt = lerp(n.tilt || 0, 0, f); }
    else { const to = {x: desk(), y: (small ? 84 : 90) + B / 2, a: 0, k: 1}, s = Math.min(M.dt, 32) / 1000; for (const c in to) { if (calm) { n[c] = to[c]; continue; } for (let r = 0; r < 2; r++) { n.v[c] += ((to[c] - n[c]) * 120 - n.v[c] * 17) * s / 2; n[c] += n.v[c] * s / 2; } } n.read = lerp(n.read, 1, 1 - Math.exp(-M.dt / 110)); n.tilt = lerp(n.tilt || 0, 1, f); }
    rx = nod * .3 * n.tilt; ry = sway * .3 * n.tilt; n.el.style.zIndex = up ? 9 : 1;
    set(n.el, `translate3d(${n.x}px,${n.y}px,${-n.k * B / 2 }px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${n.a}rad) scale3d(${n.k},${n.k},${n.k})`, n.k, n.read);
  });
  blocks.forEach((n) => { if (!n.el.classList.contains('ghost')) n.word.style.opacity = ''; word(n); });
  /* the last two are carried in by the pointer, and they aren't solid */
  Object.assign(seed, {x: tx, y: ty, size: size * lerp(1, unit * 1.5 / size, swell), tilt: gx, turn: gy, swell, depth: size});
  extra.forEach((n) => { if (!cube || away || q < .02) { n.el.style.visibility = 'hidden'; return; } const [sx, sy, sz] = slots[6 + n.i], k = calm ? 1 : inOut(seg(q, .04 + n.i * .1, .3 + n.i * .1)), g = lerp(1, unit * 1.5 / size, swell), h = size / 2; n.el.classList.add('holo'); n.el.style.zIndex = near3(slots[6 + n.i], gx, gy); set(n.el, `translate3d(${tx}px,${ty}px,${-size}px) scale3d(${g},${g},${g}) rotateX(${gx}deg) rotateY(${gy}deg) translate3d(${sx * h + (1 - k) * vw * .7}px,${sy * h - (1 - k) * vh * .35}px,${sz * h}px) rotateZ(${(1 - k) * 200}deg) scale3d(${size / B},${size / B},${size / B})`, size / B * g); });
}

/* ---- Project Stark: one hologram in the same painted sky, at night ---- */
const sky = all('#sky img'), night = sky[1], air = $('air'), g = air.getContext('2d'), heard = $('heard'), told = heard.querySelector('span'), visor = $('visor'), monitor = $('monitor'), grab = visor.querySelector('.grab'), dot = {x: null, y: 0, tap: -9}; let drawn = false, dpr = 1, deep = 1, grabW = 92; M.onSize(() => { dpr = Math.min(2, devicePixelRatio || 1); deep = air.offsetHeight || M.vh; grabW = grab.offsetWidth; air.width = M.vw * dpr; air.height = deep * dpr; });
let yaw = 0, unit = 50, cx = 0, cy = 0; const eight = [0, 1, 2, 3, 4, 5, 6, 7], F = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]], shade = [.8, .8, .62, 1.14, .92, .92];
const centre = () => { const {vw, vh, small} = M; unit = small ? Math.min(vw * .115, vh * .056) : Math.min(vh * .09, vw * .052); return [vw * (small ? .5 : .755), vh * (small ? .3 : .47)]; };
const project = ([x, y, z], u = unit) => { const c = Math.cos(yaw), s = Math.sin(yaw), X = x * c + z * s, Z = -x * s + z * c, Y = y * .94 + Z * .34, D = Z * .94 - y * .34, d = 1 / (1 + D * .045); return [cx + X * u * d, cy - Y * u * d, D]; };
function cube(list, [x, y, z], size, hue, solid, alpha, spin = 0, u) { if (alpha < .01 || size < .02) return; const h = size / 2, c = Math.cos(spin), s = Math.sin(spin), v = eight.map((i) => { const a = i & 1 ? h : -h, b = i & 2 ? h : -h, d = i & 4 ? h : -h, a2 = a * c - b * s; return project([x + a2 * c + d * s, y + a * s + b * c, z - a2 * s + d * c], u); }); F.forEach((f, k) => list.push({z: f.reduce((n, j) => n + v[j][2], 0) / 4, p: f.map((j) => v[j]), hue, l: shade[k], solid, alpha})); }
const paint = (list) => { list.sort((a, b) => b.z - a.z); for (const f of list) { g.beginPath(); f.p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.globalAlpha = f.alpha; g.fillStyle = `hsl(${f.hue} 90% ${60 * f.l}% / ${lerp(.1, .96, f.solid)})`; g.fill(); g.lineWidth = 1.5; g.strokeStyle = `hsl(${f.hue} 100% 84% / ${lerp(.9, .7, f.solid)})`; g.stroke(); } g.globalAlpha = 1; };
const write = (text, x, y, size, color, a = 1) => { g.globalAlpha = a; g.font = `700 ${size}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.fillStyle = color; g.fillText(text, x, y); g.globalAlpha = 1; };
function floor(a) { const {vw, vh: tall} = M, vh = Math.max(tall, deep), y0 = tall * .7, go = M.calm ? 0 : (M.t * .12 + M.sy / tall * .8) % 1; g.lineWidth = 1.2; g.strokeStyle = 'rgb(130,170,255)';
  for (let i = -16; i <= 16; i++) { g.globalAlpha = a * .2; g.beginPath(); g.moveTo(vw / 2 + i * vw * .035, y0); g.lineTo(vw / 2 + i * vw * .34, vh); g.stroke(); }
  for (let i = 0; i < 11; i++) { const d = (i + go) / 11, y = y0 + (vh - y0) * d ** 2.6; g.globalAlpha = a * .3 * d ** .6; g.beginPath(); g.moveTo(0, y); g.lineTo(vw, y); g.stroke(); }
  g.globalAlpha = a * .45; g.beginPath(); g.moveTo(0, y0); g.lineTo(vw, y0); for (const [w, c] of [[14, 'rgba(255,79,154,.12)'], [7, 'rgba(255,79,154,.25)'], [2, '#ff8abd']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.globalAlpha = 1; }

const arrow = '<svg viewBox="0 0 30 32"><path d="M5.2 3.6 25 14.400c1.900 1 1.600 3.800-.5 4.400l-7.600 2.100c-.6.2-1.100.6-1.400 1.100l-3.700 6.700c-1 1.900-3.900 1.500-4.300-.6L2.200 6.300C1.800 4.300 3.500 2.700 5.200 3.600Z"/></svg>';
const crew = [['claude', '#c3adff', 1], ['also claude', '#ffe14d', 0], ['claude again', '#aff47c', 1], ['claude, first day', '#ffb27a', 0], ['AI, grading AI', '#7fd6ff', 0]].map(([name, c, flip]) => { const m = document.createElement('div'); m.className = 'mate' + (flip ? ' flip' : ''); m.style.setProperty('--m', c); m.innerHTML = arrow + '<em></em>'; m.lastChild.textContent = name; $('crew').append(m); return {el: m, x: null, y: 0}; });
const block = Array.from({length: 27}, (_, i) => ({i, at: [i % 3 - 1, (i / 3 | 0) % 3 - 1, (i / 9 | 0) - 1], hue: 214, to: 214, size: .94, sizeTo: .94, push: 0, pushTo: 0}));
const asks = [['can this one be pink', (b) => { b.to = 332; }], ['this one is a bit much', (b) => { b.sizeTo = .5; }], ['and move this one', (b) => { b.pushTo = .22; }], ['this one, but yellow', (b) => { b.to = 48; }]];
let played = false, aim = 25, asked = 0, since = 0, acted = false, own = false;
const nearest = (x, y) => { let best = null, d = unit * .8; for (const b of block) { const [px, py, pz] = project(b.at.map((v) => v * (1 + b.push))); const e = Math.hypot(px - x, py - y) + pz * unit * .22; if (Math.hypot(px - x, py - y) < unit * .75 && e < d) { d = e; best = b; } } return best; };
const pick = (b) => { aim = b.i; asked++; since = M.t; acted = false; };
const pointing = () => S.near > 0 && S.p > .37 && S.p < .57;
document.addEventListener('click', (e) => { if (!pointing() || e.target.closest('a,button,.paper')) return; const b = nearest(e.clientX, e.clientY); if (b) { own = played = true; pick(b); } });
const kits = all('#kit button'); let kit = 0, kitAt = 0; kits.forEach((b, i) => b.addEventListener('click', () => { kit = i; kits.forEach((x, j) => x.setAttribute('aria-pressed', j === i)); M.co.say(i ? 'less cool, but your neck will thank you.' : 'very cool. mind the furniture.'); }));
const bar = $('bar'); let barSaid = ''; bar.addEventListener('input', () => { const v = +bar.value; $('bar-out').textContent = v; const l = v < 45 ? 'brave.' : v > 98 ? 'so, never, then.' : ''; if (l && l !== barSaid) M.co.say(l); barSaid = l; });
const tries = [[.5, 54, 'first try: 54'], [.2, 78, 'second try: 78'], [0, 93, 'third try: 93']]; let mess = .5, mark = 0, sure = 0;
const town = Array.from({length: 25}, (_, i) => ({x: i % 5 - 2, z: (i / 5 | 0) - 2, h: 1 + Math.floor(rnd(i + 3) * 3.6 * (1.15 - Math.hypot(i % 5 - 2, (i / 5 | 0) - 2) * .26))}));

/* The painted cube turns to light here. It's drawn exactly where the page's own 3D had it, then eases into this canvas's
   way of seeing, so there is only ever one cube on screen. */
const rgb = ['255,179,209', '255,232,138', '169,212,255', '198,242,168', '255,200,156', '217,204,255'].map((c) => c.split(',').map(Number)), glass = [80, 140, 255], ink = [21, 18, 74], line1 = [165, 220, 255], shadow = [.25, 0, .06, .42, .3, .2];
function handover(fine) {
  const w = M.calm ? 1 : smooth(seg(S.near, .42, .64)), {x, y, size, tilt, turn, swell, deep, depth} = seed, a = turn * Math.PI / 180, b = tilt * Math.PI / 180, ox = M.vw / 2, oy = M.vh / 2;
  const point = (v) => { const [X, Y, Z] = v.map((n) => n * size), x1 = X * Math.cos(a) + Z * Math.sin(a), z1 = Z * Math.cos(a) - X * Math.sin(a), y2 = Y * Math.cos(b) - z1 * Math.sin(b), z2 = Y * Math.sin(b) + z1 * Math.cos(b), f = deep / (deep - z2 + depth), one = [ox + (x + x1 - ox) * f, oy + (y + y2 - oy) * f, z2]; if (!swell) return one; const two = project([v[0], -v[1], -v[2]], size); return [lerp(one[0], two[0], swell), lerp(one[1], two[1], swell), z2]; };
  /* two rows become three by the middle seam splitting in two, so no second cube has to fade in */
  const cut = [-1, -fine / 3, fine / 3, 1], span = (n) => [(cut[n] + cut[n + 1]) / 2, (cut[n + 1] - cut[n]) / 2], full = .985 - .045 * fine;
  const cells = fine > 0 ? block.map((_, i) => ({i: 9, s: [span(i % 3), span((i / 3 | 0) % 3), span(i / 9 | 0)]})) : slots.map((s, i) => ({i, s: s.map((n) => [n / 2, .5])}));
  g.globalAlpha = 1; g.lineJoin = 'round'; cells.map((c) => ({...c, z: point(c.s.map((n) => n[0]))[2]})).sort((m, n) => m.z - n.z).forEach(({i, s}) => {
    const k = i > 5 ? 1 : w, h = lerp(1, full, k), v = eight.map((n) => point(s.map(([mid, half], d) => mid + (n >> d & 1 ? half : -half) * h))), base = rgb[i] || glass, clear = mix(glass, [32, 121, 243], fine);
    F.map((f, n) => ({f, n, z: f.reduce((q, m) => q + v[m][2], 0)})).sort((m, n) => m.z - n.z).forEach(({f, n}) => { const c = mix(mix(base, ink, shadow[n]), clear, k).map(Math.round); g.beginPath(); f.forEach((m, q) => q ? g.lineTo(v[m][0], v[m][1]) : g.moveTo(v[m][0], v[m][1])); g.closePath(); g.fillStyle = `rgba(${c},${lerp(1, .16 + .11 * fine, k)})`; g.fill(); g.lineWidth = lerp(.8, lerp(2.4, 1.5, swell), k); g.strokeStyle = `rgba(${mix(c, line1, k).map(Math.round)},${lerp(1, .9, k)})`; g.stroke(); }); });
  g.globalAlpha = 1;
}
function stark(p) {
  const {vw, vh, small, calm, t} = M; [cx, cy] = centre(); const dawn = seg(E.p, 0, .2), live = S.near > .4 && dawn < 1; if (live || drawn) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, deep); } drawn = live; $('crew').style.visibility = live ? '' : 'hidden'; if (!live) { heard.style.opacity = visor.style.opacity = monitor.style.opacity = 0; return; }
  floor(smooth(seg(S.near, .4, 1)) * (1 - dawn)); if (!calm) cy += Math.sin(t * .9) * 5;
  /* on the monitor the block is drawn smaller, so a piece that gets moved still fits on the screen */
  const full = unit; unit *= lerp(1, .78, kitAt * seg(p, .37, .395) * (1 - seg(p, .555, .575)));
  const list = [], e = 1 - Math.exp(-M.dt / 130), born = p >= .26 ? 1 : 0, test = inOut(seg(p, .575, .605)), away = inOut(seg(p, .79, .82)), grow = seg(p, .815, .93); yaw = -.6 + (calm ? 0 : Math.sin(t * .22) * .3) + (p > .81 && !calm ? t * .05 : 0);
  /* the cube of blocks, now made of light, and then a finer one */
  const fine = inOut(seg(p, .2, .26)); if (S.near > .42) yaw = lerp(-seed.turn * Math.PI / 180, yaw, inOut(seg(p, .2, .34))); if (S.near > .42 && fine < 1) handover(fine);
  /* point at a piece and say what should change: the visitor's own mouse if it's there, otherwise it wanders */
  const on = pointing(), over = on && M.mouse.on ? nearest(M.mouse.x, M.mouse.y) : null; if (over && over.i !== aim && acted) { own = true; pick(over); } else if (on && t - since > (over ? 5 : 3.4)) { own = false; const front = block.filter((b) => project(b.at)[2] < -.35 && b.i !== aim); if (!over) pick(front[Math.floor(rnd(t) * front.length)]); else since = t; }
  const ask = asks[asked % asks.length]; if (on && !acted && t - since > 1.3) { acted = true; dot.tap = t; ask[1](block[aim]); if (block.filter((b) => b.to !== 214 || b.sizeTo < .9 || b.pushTo).length > 9) block.forEach((b) => { if (b.i !== aim) { b.to = 214; b.sizeTo = .94; b.pushTo = 0; } }); }
  /* three tries, each a little tidier; the last one is good enough, if the bar says so */
  const n = p < .645 ? 0 : p < .695 ? 1 : 2, scoring = p > .6 && p < .795, pass = tries[n][1] >= +bar.value; mess = lerp(mess, tries[n][0], e * .6); mark = lerp(mark, scoring ? tries[n][1] : 0, e * .5); sure = lerp(sure, scoring && pass ? 1 : 0, e * .7);
  if (p < .83) block.forEach((b) => { b.hue = lerp(b.hue, b.to, e); b.size = lerp(b.size, b.sizeTo, e); b.push = lerp(b.push, b.pushTo, e); const hot = on && b.i === aim ? 1 : 0, r = test * mess, k = seg(born, b.i / 60, b.i / 60 + .5); let v = b.at.map((c) => c * (1 + b.push * (1 - test))); v = [v[0] + (rnd(b.i) - .5) * 2.4 * r, v[1] + (rnd(b.i + 40) - .5) * 2 * r, v[2] + (rnd(b.i + 80) - .5) * 2.4 * r];
    cube(list, v.map((c) => c * (1 - away)), lerp(b.size + hot * .06, .96, test) * (1 - away), lerp(hot && b.to === 214 ? 190 : b.hue, lerp(214, 332, sure), test), lerp(hot ? .85 : b.to !== 214 ? .6 : .2, .3 + .5 * sure, test), k, (rnd(b.i + 9) - .5) * 1.4 * r); });
  /* and then it carries on by itself */
  if (grow > 0) { const u = unit * .74; cy += unit * .9; town.forEach((b, i) => { for (let k = 0; k < b.h; k++) { const o = i / 25 * .55 + k * .1, v = out(seg(grow, o, o + .22)); cube(list, [b.x * 1.12, k - 1.4 + (1 - v) * 3, b.z * 1.12], .96 * v, [332, 214, 214, 190][(i * 7 + k) % 4], .7, v * (1 - dawn), 0, u); } }); }
  paint(list);
  /* pointing. In the headset it's a soft glowing dot; on the monitor it's an ordinary mouse arrow */
  const wear = seg(p, .37, .395) * (1 - seg(p, .555, .575)); kitAt = lerp(kitAt, kit, e); const vr = wear * (1 - kitAt);
  if (wear > 0) { const mineNow = own && over, to = mineNow ? [M.mouse.x, M.mouse.y] : project(block[aim].at.map((v) => v * (1 + block[aim].push))), f = calm ? 1 : 1 - Math.exp(-M.dt / (mineNow ? 45 : 190)); if (dot.x === null) [dot.x, dot.y] = to; dot.x = lerp(dot.x, to[0], f); dot.y = lerp(dot.y, to[1], f); const {x, y} = dot, press = Math.max(0, 1 - (t - dot.tap) / .45);
    if (vr > .01) { g.globalAlpha = vr;
      const R = unit * (.5 + press * .22), s = g.createRadialGradient(x, y, 0, x, y, R); s.addColorStop(0, `rgba(255,255,255,${.55 + press * .3})`); s.addColorStop(.35, 'rgba(255,255,255,.2)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, unit * (.105 - press * .03), 0, 7); g.fill(); g.globalAlpha = 1; }
    if (wear * kitAt > .01 && !mineNow) { g.save(); g.globalAlpha = wear * kitAt; g.translate(x, y); g.scale(1 - press * .15, 1 - press * .15); g.beginPath(); [[0, 0], [0, 23], [5.6, 18], [9.6, 26.5], [13.4, 24.7], [9.5, 16.5], [17, 16]].forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#101012'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore(); }
  } else { dot.x = null; }
  if (test > 0 && away < 1) { const a = test * (1 - away), r = unit * 3.05, dial = (v) => -Math.PI / 2 + Math.PI * 2 * v / 100; g.globalAlpha = a; g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(190,215,255,.28)'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.strokeStyle = `hsl(${lerp(205, 334, sure)} 100% 72%)`; g.beginPath(); g.arc(cx, cy, r, dial(0), dial(mark)); g.stroke(); const w = dial(+bar.value); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + Math.cos(w) * (r - 15), cy + Math.sin(w) * (r - 15)); g.lineTo(cx + Math.cos(w) * (r + 15), cy + Math.sin(w) * (r + 15)); g.stroke(); g.globalAlpha = 1; g.lineCap = 'butt'; }
  const words = scoring ? tries[n][2] + (pass ? ', so it goes in' : n < 2 ? ', so it tries again' : ', so it waits for me') : '“' + ask[0].slice(0, Math.max(0, Math.floor((t - since) * 26))) + '”'; heard.classList.toggle('score', scoring); if (told.textContent !== words) told.textContent = words; const hw = heard.offsetWidth; const card = small && document.querySelector('#stark .say.on'); heard.style.opacity = on || scoring ? 1 : 0; heard.style.transform = `translate(${clamp(cx - hw / 2, 10, vw - hw - 10)}px,${Math.min(cy + full * (scoring ? 3.55 : 3.7), card ? card.offsetTop - heard.offsetHeight - 8 : vh)}px)`;
  heard.classList.toggle('vr', on && kit === 0); visor.style.opacity = vr; visor.style.visibility = vr > .001 ? '' : 'hidden'; visor.style.transform = `scale(${lerp(1.25, 1, out(wear))})`; grab.style.transform = `translate(${cx - grabW / 2}px,${cy + full * 2.75}px)`;
  { const w = Math.min(full * 6.7, vw * .84), h = full * 4.9; monitor.style.width = w + 'px'; monitor.style.height = h + 'px'; monitor.style.opacity = wear * kitAt; monitor.style.transform = `translate(${cx - w / 2}px,${cy - h / 2}px) scale(${lerp(1.3, 1, out(wear)) * lerp(.85, 1, kitAt)})`; }
  crew.forEach((c, j) => { let to, a; if (j === 4) { to = [cx + unit * 1.5, cy - unit * 2.5]; a = test * (1 - away); } else { const w = j * Math.PI / 2 + t * (calm ? 0 : .25), u = unit * .74; to = project([Math.cos(w) * 3.3, .4 + j * .55, Math.sin(w) * 3.3], u); a = seg(p, .84 + j * .012, .855 + j * .012) * (1 - dawn); }
    const w = c.w ||= c.el.lastChild.offsetWidth; if (c.x === null || a < .02) { c.x = to[0]; c.y = to[1]; } const f = 1 - Math.exp(-M.dt / 90); c.x = lerp(c.x, to[0], f); c.y = lerp(c.y, to[1], f); c.el.classList.toggle('flip', c.x + w + 36 > vw); c.el.style.opacity = a; c.el.style.transform = `translate(${c.x}px,${c.y}px)`; });
}

const cards = {arrive: all('#arrive .say'), stark: all('#stark .say'), end: all('#end .say')}, was = {};
const turnTo = (name, i) => { if (was[name] === i) return; was[name] = i; cards[name].forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('past', k < i); }); };
const T = [.17, .36, .575, .81, .985];
/* With snapping, the stops are spaced differently from the scenes, so the way through them is mapped here. */
const track = [[0, 0], [.42, .27], [.8, .47], [1.18, .72], [1.56, .92], [1.72, 1]];
const remap = () => { const r = S.near / 2; E.p = clamp(E.near / 1.8); S.near = r < 0 ? r * 2.6 : r < .42 ? r * 2.057 : r + .444; let k = 1; while (k < track.length - 1 && r > track[k][0]) k++; const [[a, u], [b, v]] = [track[k - 1], track[k]]; S.p = lerp(u, v, seg(r, a, b)); };
M.tick(() => {
  if (native) remap();
  const {vh} = M, s = S.near > 0 ? S.p : 0, all2 = clamp(M.sy / Math.max(1, M.docH - vh)), dusk = smooth(seg(S.near, .2, .8)) * (1 - smooth(seg(E.p, .02, .26)));
  sky.forEach((n) => { n.style.transform = `translateY(${-all2 * 2.35 * vh}px)`; }); const dark = root.dataset.theme === 'dark' ? 1 : dusk; night.style.opacity = dark; night.style.visibility = dark > .001 ? '' : 'hidden'; $('void').style.opacity = dusk;
  turnTo('arrive', M.y < vh * .42 ? 0 : 1); stack(); stark(s); let k = -1; T.forEach((t, i) => { if (s >= t) k = i; }); turnTo('stark', k); turnTo('end', E.p > .2 ? 0 : -1);
});

/* The pointer from the front page comes along, and has opinions about the stacking. */
const step = (a, b) => () => S.near > 0 && S.p > a && S.p < b, rect = (el, fx, fy) => () => { const r = (typeof el === 'string' ? document.querySelector(el) : el).getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; };
const berth = () => { const {vw, vh, small} = M; if (M.y < vh * .42) return small ? [vw * .8, vh * .22] : [vw * .56, vh * .3]; if (E.p > .1) return [vw * .84, vh * (small ? .2 : .36)]; if (S.near > .5) return small ? [vw * .86, vh * .13] : [vw * .92, vh * .17]; if (S.near > -.5) return [vw / 2 + Math.min(vw * .36, 220), vh * .3]; return small ? [vw - 46, 90 + B + 16] : [desk() + B / 2 + 24, 90 + B * .3]; };
M.introMs = 500; M.introHold = 300;
M.companion({
  html: '<i>' + arrow + '</i>', strict: true, near: 'after you.', poke: ['this again.', 'you’re quite good at this.', 'I have to be on every page, you know.'],
  override(c) {
    const dy = M.y - (c.ly ?? M.y), left = performance.now() - M.lastScroll < 200; c.ly = M.y; if (c.busy) { c.vx = c.vy = 0; return; } c.held = null;
    if (left) { const room = Math.max(0, dy > 0 ? c.y - 96 : M.vh - 90 - c.y); c.y -= Math.sign(dy) * Math.min(room, Math.abs(dy) * .25 * clamp(room / (M.vh * .3))); c.vx = c.vy = 0; }
    else { const [x, y] = berth(), s = Math.min(M.dt, 34) / 1000; for (const [a, v, to] of [['x', 'vx', clamp(x, 16, M.vw - 40)], ['y', 'vy', clamp(y, 70, M.vh - 60)]]) { c[v] = (c[v] || 0) + ((to - c[a]) * 24 - (c[v] || 0) * 8.2) * s; c[a] += c[v] * s; } }
  },
  beats: [
    {id: 'hi', once: true, thru: true, rest: 900, when: () => M.y < M.vh * .12, async run(c) { await c.wait(500); await c.go(rect('#roughly', .8, .72), 1000, .2); await c.say('Isn’t this our next app we’re building?', 2600); await c.go(berth, 700, .2); }},
    {id: 'throw', when: () => M.y < M.vh * .12, async run(c) { await c.go(() => { const n = blocks.reduce((a, b) => b.y < a.y ? b : a); return [n.x, n.y - b * .3]; }, 800, .2); c.tap(); const n = blocks.reduce((a, b) => b.y < a.y ? b : a); if (n.body) { Body.setVelocity(n.body, {x: M.small ? 3 : -6, y: -8}); Body.setAngularVelocity(n.body, -.12); } }},
    {id: 'mine', when: step(.2, .35), async run(c) { await c.say('oh, this part’s about me.'); }},
    /* shows that the cubes can be played with: hovers over one, pokes it, then invites */
    {id: 'nudge', still: true, when: () => step(.4, .55)() && !played, async run(c) { const front = () => block.filter((b) => project(b.at)[2] < -.35).sort((a, b) => project(a.at)[0] - project(b.at)[0]).at(-1), on = (b, dx, dy) => () => { const [x, y] = project(b.at.map((v) => v * (1 + b.push))); return [x + dx, y + dy]; };
      const b = front(); own = false; pick(b); await c.go(on(b, unit * .5, unit * .4), 900, .2); await c.go(on(b, -unit * .3, unit * .2), 380, .3); await c.go(on(b, 0, 0), 380, .3); c.tap(); await c.say(matchMedia('(hover: hover)').matches ? 'go on, click one.' : 'go on, tap one.', 2600); await c.go(berth, 700, .2); }},
    {id: 'trust', when: step(.73, .795), async run(c) { await c.say('I’m still on probation.'); }},
    {id: 'crew', when: step(.89, .985), async run(c) { await c.say('oh good, there’s more of me.'); }}
  ]
});
M.start(); if (inside) parent.postMessage('montty:ready', '*');
}

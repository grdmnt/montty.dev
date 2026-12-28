{
let onSky = () => {};
const {lerp, seg, smooth, inOut, out, clamp} = M, $ = (i) => document.getElementById(i), root = document.documentElement;
document.querySelector('.theme-toggle').addEventListener('click', () => { const t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; M.late(); dress(t === 'dark'); onSky(t); });
/* Farcast's screens follow the theme. The night ones are only fetched when someone asks for them, and swapped in once they can be drawn. */
const nights = [['#far img:nth-child(1)', '/home/farcast-today.webp', '/home/farcast-midnight.webp'], ['.time > img', '/home/farcast-today-sky.webp', '/home/farcast-midnight-today-sky.webp'], ['#later', '/home/farcast-5-years-sky.webp', '/home/farcast-midnight-5-years-sky.webp']];
const dress = (dark) => nights.forEach(([q, day, night]) => { const im = new Image(); im.src = dark ? night : day; im.decode().catch(() => {}).then(() => { if ((root.dataset.theme === 'dark') === dark) document.querySelector(q).src = im.src; }); });

const page = $('page'), bar = document.querySelector('.top'), icons = [...$('icons').children], slots = [...document.querySelectorAll('.slot')], tray = [...document.querySelectorAll('.tray a')];
const apps = [...document.querySelectorAll('.scene')].map((el) => ({pin: M.pin(el), card: el.querySelector('.app'), land: el.querySelector('.land'), a: el.id === 'dinnit' ? el.querySelector('.float').children : el.querySelectorAll('.float img'), float: el.querySelector('.float')}));
const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width]; }, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
apps.forEach((s) => { s.pin.el.dataset.at = .3; });
M.introMs = 2600; M.introHold = 200;
const T = M.pin($('about')), sky = [...document.querySelectorAll('#sky img')], far = [...$('far').children], ends = [...document.querySelectorAll('.gather i')];

/* Where an icon can rest: its line in the headline, the header, its card, and the end of the page. There is a copy at each place,
   living in that part of the page, so it scrolls and pins with it. Scrolling only decides where the icon should be; the flight
   there is one timed animation that the browser runs by itself, so it stays smooth however slowly or unevenly you scroll. */
const perch = (host, anchor, j) => { const el = icons[j].cloneNode(); el.className = 'perch'; host.append(el); return {el, host, anchor, x: 0, y: 0, w: 1}; };
const last = $('about').querySelector('.hold'), rest = apps.map((s, j) => { const t = perch(bar, tray[j], j); return [perch(document.querySelector('.hero'), slots[j], j), t, perch(s.pin.el.querySelector('.hold'), s.land, j), t, perch(last, ends[j], j)]; });
const pose = (x, y, w, turn = 0) => `translate(${x - 64}px,${y - 64}px) rotate(${turn}deg) scale(${w / 128})`, middle = (r) => [r.left + r.width / 2, r.top + r.height / 2, r.width];
const phase = [-1, -1, -1]; apps.forEach((s) => M.watch(s.card));
M.onSize(() => { rest.flat().forEach((p) => { const a = p.anchor.getBoundingClientRect(), h = p.host.getBoundingClientRect(); p.x = a.left - h.left + a.width / 2; p.y = a.top - h.top + (p.host === bar ? 22 : a.width / 2); p.w = a.width; p.el.style.transform = pose(p.x, p.y, p.w); }); apps.forEach((s) => { const c = s.card.getBoundingClientRect(), l = s.land.getBoundingClientRect(); s.fold = [l.top - c.top, c.right - l.right, c.bottom - l.bottom, l.left - c.left, l.width]; }); });
const fly = (j, to) => {
  const old = phase[j] < 0 ? {el: icons[j]} : rest[j][phase[j]], p = rest[j][to], [x0, y0, w0] = middle(old.el.getBoundingClientRect()), h = p.host.getBoundingClientRect(), x = x0 - h.left, y = y0 - h.top, far = Math.hypot(p.x - x, p.y - y), arc = to === 2 ? 1 : 0; phase[j] = to;
  if (old !== p) { old.el.style.visibility = 'hidden'; old.go?.cancel(); } p.go?.cancel(); p.el.style.visibility = 'visible'; if (M.calm || far < 3) return;
  const frames = []; for (let n = 0; n <= 40; n++) { const e = 1 - (1 - smooth(n / 40)) ** 1.7, b = Math.sin(e * Math.PI) * arc; frames.push({transform: pose(lerp(x, p.x, e) + b * M.vw * .05, lerp(y, p.y, e), lerp(w0, p.w, e), b * -9)}); }
  /* the place it is flying to moves with the page, so in a fast scroll there is no time for the trip: it grows out of its own slot instead */
  const quick = p.host !== bar && M.vh * ROOM / Math.max(.01, Math.abs(M.vel)) < 260;
  p.go = quick ? p.el.animate([{transform: pose(p.x, p.y, p.w * .4), opacity: 0}, {transform: pose(p.x, p.y, p.w), opacity: 1}], {duration: 180, easing: 'ease-out'}) : p.el.animate(frames, {duration: clamp(420 + far * .5, 480, 820)}); p.from = quick || p.host === bar ? null : M.y;
};
/* If the scroll speeds up mid-flight, the scroll carries the icon the rest of the way, so it is home before its card opens. */
const ROOM = .22, hurry = (p) => { if (!p?.go || p.from == null || p.go.playState !== 'running') return; const all = p.go.effect.getTiming().duration, due = clamp(Math.abs(M.y - p.from) / (M.vh * ROOM)) * all; if (due > (p.go.currentTime || 0) + 8) { if (due >= all) p.go.finish(); else p.go.currentTime = due; } };
/* A little slack when going back, so an icon on the edge doesn't flutter between two places. */
const flock = () => { const {vh, y} = M, end = (y - T.top) / vh; apps.forEach((s, j) => { const n = (y - s.pin.top) / vh, L = s.pin.len / vh, marks = [[y / vh, .13 + j * .05], [n, -.74], [n, L + .46], [end, -.44 + j * .07]]; let to = 0; marks.forEach(([v, m], k) => { if (v > m - (phase[j] > k ? .05 : 0)) to = k + 1; }); if (to !== phase[j]) fly(j, to); else hurry(rest[j][to]); tray[j].classList.toggle('out', to === 2); }); const open = phase.some((p) => p > 0 && p < 4); tray[0].parentNode.classList.toggle('open', open); };

let docLen = 1, px = 0, py = 0; M.onSize(() => { docLen = Math.max(1, root.scrollHeight - M.vh); });

M.tick(() => {
  const {vw, vh, small} = M, i = M.intro;
  sky.forEach((s) => { s.style.transform = `translateY(${-(M.sy / docLen) * 2.4 * vh}px)`; });
  /* 1. the three app icons land in a small window of sky, and it opens out into the page */
  const S0 = small ? 58 : 76, G0 = 18, P0 = 24;
  if (i < 1) {
    const o = inOut(seg(i, .46, .92)), born = out(seg(i, 0, .16)), w = lerp((S0 * 3 + G0 * 2 + P0 * 2) * lerp(.5, 1, born), vw, o), h = lerp((S0 + P0 * 2) * lerp(.5, 1, born), M.tall, o), x = (vw - w) / 2, y = (M.tall - h) / 2, r = lerp(30, 0, o);
    $('sky').style.clipPath = $('far').style.clipPath = `inset(${y}px ${x}px round ${r}px)`; page.style.opacity = seg(i, .8, .92); bar.style.opacity = seg(i, .82, .92); if (i > .8) root.classList.add('ready');
  } else if ($('desk').style.display !== 'none') { bar.style.opacity = page.style.opacity = $('sky').style.clipPath = $('far').style.clipPath = ''; $('desk').style.display = 'none'; }

  /* real screens hang in the sky at three depths; scrolling flies you past them */
  if (M.mouse.on && !M.calm) { px += ((M.mouse.x / vw - .5) - px) * .06; py += ((M.mouse.y / vh - .5) - py) * .06; }
  const go = seg(M.sy, 0, vh * .95), came = out(seg(i, .6, 1));
  if (go < 1 || far[0].style.visibility !== 'hidden') far.forEach((el, j) => { const d = [.45, .7, 1][j], W = small ? vw * [.17, .22, .3][j] : Math.min(vw * [.085, .12, .175][j], vh * [.15, .21, .3][j]), X = small ? [.2, .47, .78][j] : [.75, .61, .87][j], Y = small ? [.5, .6, .53][j] : [.27, .8, .55][j], bob = M.calm ? 0 : Math.sin(M.t * (.6 + j * .13) + j * 2.1), g = go * go;
    el.style.width = W + 'px'; el.style.visibility = go >= 1 ? 'hidden' : ''; el.style.opacity = 1 - seg(go, .75, 1);
    el.style.transform = `translate(${(X + (X - .45) * g * 1.6 * d) * vw - W / 2 - px * 60 * d}px,${(Y - go * d * .9) * vh - W * 1.08 + bob * 10 * d - py * 40 * d}px) scale(${lerp(.2, 1, came) * (1 + g * d * 1.1)}) rotate(${[-10, 7, 9][j] + bob * 1.5 + (1 - came) * 40 + go * [-14, 10, 16][j]}deg)`; });

  /* 2. the icons leave the headline for the header, and each one opens into its own card */
  if (i >= 1) flock();
  apps.forEach((s, j) => {
    const n = s.pin.near, L = s.pin.len / vh;
    /* at the very start they hop in and find their lines */
    if (i < 1) { const hop = seg(i, .1 + j * .08, .3 + j * .08), k = inOut(seg(i, .5 + j * .04, .88 + j * .04)), at = mix([vw / 2 + (j - 1) * (S0 + G0) - S0 / 2, M.tall / 2 - S0 / 2 + (1 - out(hop)) * S0 * 1.6 - Math.sin(hop * Math.PI) * 26, S0], box(slots[j]), k); icons[j].style.transform = `translate(${at[0]}px,${at[1]}px) scale(${at[2] / 128})`; icons[j].style.opacity = seg(i, .1 + j * .08, .16 + j * .08); }
    if (n < -1.1 || n > L + 1.1) return;
    const open = inOut(seg(n, -.54, -.12)), q = 1 - open, [ft, fr, fb, fl, fw] = s.fold;
    s.card.style.clipPath = open >= 1 ? '' : `inset(${ft * q}px ${fr * q}px ${fb * q}px ${fl * q}px round ${lerp(fw * .22, small ? 24 : 32, open)}px)`; s.card.style.visibility = open <= .01 ? 'hidden' : '';
    s.card.classList.toggle('open', n > -.3);
    /* the screens arrive from far off, hang beside the card, then go past you */
    const come = out(seg(n, -.62, .06)), gone = smooth(seg(n, L + .02, L + .9)), side = j === 1 ? -1 : 1, bobb = M.calm ? 0 : Math.sin(M.t * .8 + j * 2);
    s.float.style.transform = `translate(${(1 - come) * -side * (small ? 10 : 34) + gone * side * 22 - px * 3}%,${(1 - come) * -12 + bobb * 1.3 - py * 3}%) scale(${lerp(.14, 1, come) * (1 + gone * .7)}) rotate(${(1 - come) * side * 34 + gone * side * 12 + bobb * .7}deg)`; s.float.style.opacity = seg(come, 0, .25) * (1 - seg(gone, .7, 1));
    /* 3. the real screens come up, then move with the scroll */
    const p = s.pin.p, inn = out(seg(n, -.45, .02)), [a, b] = s.a;
    /* Dinnit: the receipt gets read, the bill steps forward, and the table fills in as everyone taps */
    if (j === 0) { const sw = smooth(seg(p, .06, .3)), g = small ? 4 : 6, [, two, three] = b.children;
      a.style.transform = `translate(${sw * -g * .4}%,${(1 - inn) * 90 + lerp(0, 6, sw)}%) scale(${lerp(1, .88, sw)}) rotate(${(1 - inn) * -8 - sw * 3}deg)`; b.style.transform = `translate(${sw * -g}%,${(1 - out(seg(n, -.3, .15))) * 110 + lerp(8, 0, sw)}%) scale(${lerp(.88, 1, sw)}) rotate(${(1 - inn) * 8 + sw * 1.2}deg)`;
      two.style.opacity = seg(p, .34, .4); three.style.opacity = seg(p, .56, .62); }
    if (j === 1) { const ph = out(seg(p, .08, .36)); a.style.transform = `translate(${(1 - inn) * 70}%,${lerp(0, -3, p)}%)`; b.style.transform = `translate(0,${(1 - ph) * 150 - p * 5}%) rotate(${(1 - ph) * 10}deg)`; }
    /* Farcast: the app's own sun comes up from behind its hills while five years go by */
    if (j === 2) { const up2 = smooth(seg(n, -.1, L * .72)); a.parentNode.style.transform = `translateY(${(1 - inn) * 90}%) rotate(${(1 - inn) * 7}deg)`; $('sun').style.transform = `translateY(${lerp(238, 83, up2)}%)`; b.style.opacity = smooth(seg(p, .4, .62)); }
  });
});


/* The word that was left out of the headline. The pointer writes it in; without the pointer it writes itself. */
const ink = (() => {
  /* Nobody writes the same word twice: every visit each letter gets its own tilt, size, height and wobble. */
  const svg = $('fun'), letters = [...svg.children], ns = svg.namespaceURI, any = (r) => (Math.random() * 2 - 1) * r, edge = [], top = [];
  letters.forEach((g, n) => { const b = g.getBBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, caret = n === letters.length - 1, turn = any(caret ? .2 : .27), k = 1 + any(caret ? .12 : .19), dx = any(3), dy = caret ? any(2) : any(8.5), slant = any(.12), w = 8.6 + any(1.1), p1 = any(3), p2 = any(3);
    [...g.children].forEach((p) => { const L = p.getTotalLength(), m = Math.ceil(L / 4); let d = '';
      for (let i = 0; i <= m; i++) { const q = p.getPointAtLength(L * i / m), y = (q.y - cy) * k, x = (q.x - cx) * k - y * slant, t = L * i / m / 13, wx = Math.sin(t + p1) * .9 + Math.sin(t * .43 + p2) * 1.1, wy = Math.cos(t * .8 + p2) * .9;
        d += `${i ? 'L' : 'M'}${(cx + dx + x * Math.cos(turn) - y * Math.sin(turn) + wx).toFixed(1)} ${(cy + dy + x * Math.sin(turn) + y * Math.cos(turn) + wy).toFixed(1)}`; }
      for (const [set, extra] of [[edge, 9.5], [top, 0]]) { const e = document.createElementNS(ns, 'path'); e.setAttribute('d', d); if (extra) e.setAttribute('class', 'edge'); e.style.strokeWidth = w + extra; set.push(e); } }); });
  svg.replaceChildren(...edge, ...top); svg.style.rotate = any(4) - 4 + 'deg';
  const len = top.map((p) => p.getTotalLength()), lift = 26, all = len.reduce((a, b) => a + b + lift, -lift); let q = 0, t0 = 0;
  [top, edge].forEach((set) => set.forEach((p, i) => { p.style.strokeDasharray = `${len[i]} 999`; }));
  const draw = () => { let d = q * all; len.forEach((L, i) => { const k = clamp(d / L); for (const p of [top[i], edge[i]]) { p.style.strokeDashoffset = L * (1 - k); p.style.visibility = k ? '' : 'hidden'; } d -= L + lift; }); };
  const spot = () => { let d = q * all, i = 0, pt; while (i < len.length - 1 && d > len[i] + lift) d -= len[i++] + lift;
    const m = svg.getScreenCTM(), on = (p) => { const s = p.matrixTransform(m); return [s.x, s.y]; };
    if (d <= len[i] || i === len.length - 1) return on(top[i].getPointAtLength(d)); const k = (d - len[i]) / lift; return mix(on(top[i].getPointAtLength(len[i])), on(top[i + 1].getPointAtLength(0)), k); };
  draw();
  const o = {spot, live: false, get done() { return q >= 1; }, start() { o.live = true; t0 = performance.now(); }, finish() { o.live = false; q = 1; draw(); }};
  M.tick((_, now) => { if (q >= 1 || M.intro < 1) return; if (M.calm) return o.finish(); if (!M.co.on && !o.live) o.start(); if (o.live) { q = clamp((now - t0) / 2100); draw(); if (q >= 1) o.live = false; } });
  return o;
})();

/* A sentence in the introduction gets selected, the way you would drag across it: along a line, back in one curve, along the next.
   Each line has its own bar that only stretches, so it stays smooth, and the pointer sits exactly on the leading edge. */
const rude = {el: $('rude'), at: 0, over: false, live: false, bars: [], d: 0, turn: 230,
  lines() { const o = this.el.parentNode.getBoundingClientRect(), rs = [...this.el.getClientRects()].filter((r) => r.width > 2), lh = parseFloat(getComputedStyle(this.el).lineHeight); return rs.map((r) => ({x: r.left - o.left, y: r.top - o.top + (r.height - lh) / 2, w: r.width, h: lh})); },
  begin() { this.clear(); this.ls = this.lines(); this.bars = this.ls.map((l) => { const b = document.createElement('i'); b.className = 'sel'; b.style.cssText = `left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h + .5}px`; this.el.parentNode.append(b); return b; }); this.all = this.ls.reduce((a, l) => a + l.w + this.turn, -this.turn); this.to(0); },
  to(d) { this.d = d; this.ls.forEach((l, i) => { this.bars[i].style.transform = `scaleX(${clamp(d / l.w)})`; d -= l.w + this.turn; }); },
  spot() { const o = this.el.parentNode.getBoundingClientRect(), ls = this.bars.length ? this.ls : this.lines(); let d = this.bars.length ? this.d : 0, i = 0; while (i < ls.length - 1 && d > ls[i].w + this.turn) d -= ls[i++].w + this.turn;
    const l = ls[i], n = ls[i + 1]; let x = l.x + Math.min(d, l.w), y = l.y + l.h * .7; if (d > l.w && n) { const k = (d - l.w) / this.turn; x = lerp(l.x + l.w, n.x, smooth(k)); y = lerp(y, n.y + n.h * .7, smooth(k)); } return [o.left + x, o.top + y]; },
  drag(c) { return new Promise((res) => { const t0 = performance.now(), ms = clamp(this.all * 2.6, 1100, 3400); this.live = true; const f = (now) => { if (!this.live || !c.busy) return res(); const k = clamp((now - t0) / ms); this.to(this.all * (.5 - Math.cos(k * Math.PI) / 2)); if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); },
  clear() { const b = this.bars; this.live = false; this.bars = []; b.forEach((e) => e.classList.add('gone')); setTimeout(() => b.forEach((e) => e.remove()), 450); }};

/* The pointer. It floats beside whatever you are looking at, a little behind your scroll. When something is worth
   pointing at, it glides over, taps, says one thing and drifts off again. */
const at = (el, fx, fy) => () => { const r = el.getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; }, S = (j) => apps[j], home = $('home'), ending = $('about').querySelector('h2');
const inCard = (j, a, b = 9) => () => { const s = S(j).pin; return s.near > .02 && s.near < s.len / M.vh + .06 && s.p >= a && s.p <= b; };
const berth = () => {
  const {vw, vh, small} = M;
  if (M.y < vh * .45) { const r = home.getBoundingClientRect(); return small ? [vw * .86, r.top + 8] : [r.right + 64, r.top - 34]; }
  if (T.near > -.35) { const g = $('go').lastElementChild.getBoundingClientRect(); return small ? [vw * .86, g.bottom + 14] : [g.right + 26, g.top + 4]; }
  const j = apps.findIndex((s) => s.pin.near > -.4 && s.pin.near < s.pin.len / vh + .4); if (j < 0) return [vw * .88, vh * .5];
  const r = S(j).card.getBoundingClientRect(); return small ? [vw * .86, r.top - 18] : [j === 1 ? r.left - 34 : r.right + 14, r.top + r.height * .86];
};
let beats, tilt = 0, asked = false, fast = false, sky2 = null, why = null, whyY = 0, letGo = null, trip = null, joked = -1e9; const logo = document.querySelector('.site-name');
const co = M.companion({
  html: '<i><svg viewBox="0 0 30 32"><path d="M5.2 3.6 25 14.4c1.9 1 1.6 3.8-.5 4.4l-7.6 2.1c-.6.2-1.1.6-1.4 1.1l-3.7 6.7c-1 1.9-3.9 1.5-4.3-.6L2.2 6.3C1.8 4.300 3.500 2.700 5.200 3.600Z"/></svg></i>', strict: true, near: 'after you.', poke: ['wait, you’re not supposed to be able to click me.', 'okay, twice is on purpose.', 'I do have a job, you know.', 'there used to be a button to turn me off. it’s gone now.'],
  override(c) {
    if (ink.live && c.busy) [c.x, c.y] = ink.spot(); else if (rude.live && c.busy) [c.x, c.y] = rude.spot();
    /* While the page scrolls the pointer is simply left behind with it, slowing as it nears the edge of the screen.
       Once you stop it hurries after you, on a soft spring. */
    const dy = M.y - (c.ly ?? M.y), left = performance.now() - M.lastScroll < 200; c.ly = M.y;
    /* Three screens or more in one go, at speed, and it has something to say about it. Menu links don't count. */
    if (M.gliding) trip = null; else if (dy && left) { const n = performance.now(); if (!trip) trip = {y: M.y - dy, t: n}; if (Math.abs(M.y - trip.y) > M.vh * 3 && Math.abs(M.y - trip.y) / (n - trip.t + 1) > M.vh * .0016 && n - joked > 40000) { fast = true; joked = n; } } else if (!left) trip = null;
    if (c.busy) c.vx = c.vy = 0;
    else {
      c.held = null;
      if (left) { const room = Math.max(0, dy > 0 ? c.y - 96 : M.vh - 90 - c.y), d = Math.min(room, Math.abs(dy) * .6 * clamp(room / (M.vh * .3))); c.y -= Math.sign(dy) * d; c.vx = c.vy = 0; }
      else { const [x, y] = berth(), s = Math.min(M.dt, 34) / 1000; for (const [a, v, to] of [['x', 'vx', clamp(x, 16, M.vw - 40)], ['y', 'vy', clamp(y, 70, M.vh - 60)]]) { c[v] = (c[v] || 0) + ((to - c[a]) * 24 - (c[v] || 0) * 8.2) * s; c[a] += c[v] * s; } }
    }
    c.el.classList.toggle('drag', left && !c.busy);
    tilt = lerp(tilt, clamp((c.x - (c.px ?? c.x)) * 1.4, -14, 14), .12); c.px = c.x; c.el.style.setProperty('--tilt', tilt.toFixed(1) + 'deg');
  },
  beats: beats = [
    {id: 'fun', thru: true, when: () => (!ink.done || ink.said) && M.y < M.vh * .3, async run(c) { try { ink.said = true; await c.go(ink.spot, 900, .15); ink.start(); while (!ink.done) await c.wait(60); await c.say('there. fixed it.'); } finally { ink.said = false; ink.finish(); } }},
    {id: 'fast', when: () => fast, async run(c) { try { await c.go(berth, 1300, .12); await c.say('you read so fast, I can barely keep up.'); } finally { fast = false; this.done = false; } }},
    {id: 'hi', once: true, when: () => M.y < M.vh * .12, async run(c) { await c.go(berth, 1500, .22); rude.at = performance.now() + 3500; }},
    /* Give someone time to read the introduction, and the pointer reads it too. */
    {id: 'rude', thru: true, when: () => (rude.live || (!rude.over && rude.at && performance.now() > rude.at)) && M.y < M.vh * .12 && rude.el.getBoundingClientRect().bottom < M.vh - 8, async run(c) { try { await c.go(() => rude.spot(), 900, .16); rude.begin(); c.tap(); await rude.drag(co); rude.over = true; await c.wait(200); await c.say('that’s rude to say.', 2400); } finally { rude.clear(); } }},
    ...[[0, .62, 9, 1, .56, .41, 'one sisig, three forks.'], [1, .34, 9, 1, .62, .22, 'salmon’s locked in. the rest is up for debate.'], [2, .62, 9, 1, .3, .3, 'same hills, five years on.']].map(([j, a, b, k, fx, fy, line]) => ({id: 'app' + j, when: inCard(j, a, b), async run(c) { co.el.classList.toggle('lft', j === 1 && !M.small); await c.go(at(S(j).a[k], fx, fy), 1000, .2); c.tap(); await c.say(line); }})),
    /* Hover the name and it owns up to the spelling. It finishes the line even if you leave early. */
    {id: 'tty', still: true, when: () => asked, async run(c) { try { await c.go(at(logo, .82, .92), 650, .18); c.tap(); await c.say('“monty.dev” was unavailable, so I had to force the tty joke.'); } finally { asked = false; this.done = false; } }},
    /* Day and night each get a remark. */
    {id: 'sky', still: true, when: () => !!sky2, async run(c) { const k = sky2; try { if (k.toss) { await c.go(at(toggle, .3, .95), 750, .18); await toss(c); } else await c.say(k.line, k.line.length > 34 ? 2600 : undefined); } finally { this.done = false; if (sky2 === k) sky2 = null; if (k.toss) lose(); } }},
    /* It opens the real reason behind an app, and stays beside it until you look away. */
    {id: 'why', thru: true, when: () => !!why, async run(c) { const b = why, r = b.firstElementChild.getBoundingClientRect(), far = M.mouse.on && M.mouse.x > r.left + r.width / 2; try { await c.go(at(b.firstElementChild, M.mouse.on && !M.small ? (far ? .04 : .96) : b.closest('#eat-in') && !M.small ? .04 : .96, .75), 620, .18); c.tap(); reveal(b); await new Promise((r) => { letGo = r; }); } finally { this.done = false; if (why === b) shut(); } }},
    {id: 'end', when: () => T.p > .3, async run(c) { await c.go(at($('more'), .92, .8), 1000, .2); c.tap(); await c.wait(1600); }}
  ]
});
M.tick(() => { co.el.classList.toggle('busy', co.busy); if (!co.busy) co.el.classList.remove('lft'); });
for (const ev of ['pointerenter', 'focus']) logo.addEventListener(ev, () => { if (asked || !co.on || M.calm || M.intro < 1) return; asked = true; M.co.play('tty'); });
/* The last line of the page is a door. The page behind it grows out of the spot you tapped, and has its own address. */
{
  const more = $('more'), door = document.createElement('div'); door.id = 'door'; document.body.append(door); let frame = null, late = 0, open = false;
  const show = () => { if (open) return; open = true; shut(); co.hush(); const r = more.getBoundingClientRect(), seen = r.bottom > 0 && r.top < M.vh; door.style.setProperty('--x', (seen ? r.left + r.width * .9 : M.vw / 2) + 'px'); door.style.setProperty('--y', (seen ? r.bottom : M.vh / 2) + 'px');
    frame = document.createElement('iframe'); frame.title = 'How I work'; frame.src = '/how-i-work/' + (root.dataset.theme === 'dark' ? '#dark' : ''); door.replaceChildren(frame); door.className = ''; door.getBoundingClientRect(); door.className = 'on'; root.classList.add('away'); clearTimeout(late); late = setTimeout(ready, 2500); };
  const ready = () => { clearTimeout(late); setTimeout(() => { if (!open) return; door.classList.add('ready'); frame.focus(); page.inert = bar.inert = true; M.paused = true; M.co.on = false; }, M.calm ? 0 : 520); };
  const close = () => { if (!open) return; open = false; page.inert = bar.inert = false; M.paused = false; M.co.on = true; root.classList.remove('away'); door.className = 'off'; setTimeout(() => { if (!open) { door.className = ''; door.replaceChildren(); more.classList.add('quiet'); more.focus({preventScroll: true}); } }, M.calm ? 0 : 650); };
  const route = () => location.hash === '#how-i-work' ? show() : close();
  more.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); location.hash = 'how-i-work'; });
  /* Coming back puts the keyboard's place on the link, but only shows the outline once a key is used. */
  addEventListener('keydown', () => more.classList.remove('quiet')); more.addEventListener('blur', () => more.classList.remove('quiet'));
  addEventListener('hashchange', route); addEventListener('message', (e) => { if (!frame || e.source !== frame.contentWindow) return; if (e.data === 'montty:ready') ready(); if (e.data === 'montty:home') { history.replaceState(null, '', location.pathname + location.search); close(); } }); if (location.hash) route();
}
/* It puts up with the light switch for a while. After that, the switch goes. A reload brings it back. */
let flips = 0, flung = null; const toggle = document.querySelector('.theme-toggle'), moods = ['can you make up your mind?', 'please, the screen flashing is making my eyes hurt.', 'one more time and I’m deleting that.'];
const lose = () => { if (!toggle.isConnected) return; const go = toggle.previousElementSibling; if (toggle.matches(':focus-visible')) go.focus({preventScroll: true}); toggle.style.visibility = 'hidden'; toggle.disabled = true; };
async function toss(c) {
  const r = toggle.getBoundingClientRect(), el = toggle.cloneNode(true), side = r.left > M.vw / 2 ? -1 : 1; el.setAttribute('aria-hidden', 'true'); el.tabIndex = -1; el.className = 'theme-toggle flung'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; document.body.append(el);
  flung = {el, x: r.left, y: r.top, a: 0, dx: r.left - c.x, dy: r.top - c.y, held: true}; toggle.style.visibility = 'hidden'; c.tap();
  const from = [co.x, co.y]; await c.wait(220); await c.go(() => [from[0] - side * 14, from[1] + 96], 420, .1); await c.wait(160);
  await c.go(() => [clamp(from[0] + side * 150, 60, M.vw - 60), from[1] + 34], 190, 0); Object.assign(flung, {held: false, vx: side * M.vw * .95, vy: -M.vh * .35, w: side * 720});
  await c.wait(620); await c.say('much better.');
}
M.tick(() => { if (!flung) return; const f = flung, s = M.dt / 1000; if (f.held) { f.x = co.x + f.dx; f.y = co.y + f.dy; } else { f.vy += M.vh * 2.6 * s; f.x += f.vx * s; f.y += f.vy * s; f.a += f.w * s; if (f.y > M.vh + 120) { f.el.remove(); flung = null; return; } } f.el.style.transform = `translate(${f.x}px,${f.y}px) rotate(${f.a}deg)`; });
onSky = (t) => { if (!co.on || M.calm || M.intro < 1) return; shut(); beats.find((b) => b.id === 'sky').done = false; flips++; sky2 = flips > 5 ? {toss: true} : {line: moods[flips - 3] || (t === 'dark' ? 'nice time to stargaze.' : 'oh, I thought you’d like the stars.')}; M.co.play('sky'); };
const whys = [...document.querySelectorAll('.why')], card = (b) => $(b.getAttribute('aria-describedby'));
document.body.append(...document.querySelectorAll('.reason'));
document.querySelectorAll('.grid .n, .day').forEach((n) => n.style.setProperty('--d', [...n.parentNode.querySelectorAll(n.matches('.day') ? '.day' : '.n')].indexOf(n)));
document.querySelectorAll('.day').forEach((d, i) => d.classList.toggle('home', i < 4 || i === 6));
function place(b) {
  const r = b.firstElementChild.getBoundingClientRect(), d = card(b), w = d.offsetWidth, h = d.offsetHeight, left = b.closest('#eat-in');
  const [x, y] = M.small ? [16, r.top - h - 14 > 66 ? r.top - h - 14 : Math.min(r.bottom + 14, M.vh - h - 12)] : [left ? r.left - w - 30 : Math.max(r.right + 34, b.closest('.app').getBoundingClientRect().right - 40), clamp(r.top + r.height / 2 - h * .62, 76, M.vh - h - 20)];
  d.style.translate = `${clamp(x, 16, M.vw - w - 16)}px ${y}px`; d.style.transformOrigin = `${clamp(r.left + r.width / 2 - x, 0, w)}px ${clamp(r.top - y, 0, h)}px`;
}
function reveal(b) { place(b); card(b).classList.add('on'); b.setAttribute('aria-expanded', true); }
function shut() { if (!why) return; const b = why; why = null; card(b).classList.remove('on'); b.setAttribute('aria-expanded', false); letGo?.(); letGo = null; }
function ask(b) { if (why === b) return; shut(); why = b; whyY = M.y; if (co.on && !M.calm && M.intro >= 1) M.co.play('why'); else reveal(b); }
whys.forEach((b) => { let t;
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(ask, 90, b); } });
  b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => { if (why === b) shut(); }, card(b).querySelector('a') ? 700 : 160); } });
  /* a reason with a link in it stays open while you reach for it, by mouse or by Tab */
  card(b).addEventListener('pointerenter', () => clearTimeout(t)); card(b).addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') t = setTimeout(() => { if (why === b) shut(); }, 300); });
  const link = card(b).querySelector('a'); if (link) { b.addEventListener('keydown', (e) => { if (e.key === 'Tab' && !e.shiftKey && b.getAttribute('aria-expanded') === 'true') { e.preventDefault(); link.focus(); } }); link.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); b.focus(); } }); link.addEventListener('blur', (e) => { if (why === b && e.relatedTarget !== b) shut(); }); }
  b.addEventListener('click', () => { if (b.getAttribute('aria-expanded') === 'true') shut(); else if (why === b) reveal(b); else ask(b); });
  b.addEventListener('blur', (e) => { if (why === b && !card(b).contains(e.relatedTarget)) shut(); });
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
document.addEventListener('pointerdown', (e) => { if (why && !e.target.closest('.why, .reason')) shut(); });
M.tick(() => { if (!why) return; if (Math.abs(M.y - whyY) > M.vh * .1) shut(); else if (why.getAttribute('aria-expanded') === 'true') place(why); });

 M.start();
}

requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('wait')));

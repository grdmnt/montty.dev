/* Shared motion engine: smoothed scroll, pinned scenes, reveals, glide links and a companion cursor.
   Each page adds its own scenes with M.tick(fn) and its own script with M.companion({...}). */
(() => {
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const inOut = (t) => { t = clamp(t); return t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2; };
  const out = (t) => 1 - (1 - clamp(t)) ** 3;
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const M = window.M = {
    clamp, lerp, seg, smooth, inOut, out, store,
    vw: innerWidth, vh: innerHeight, tall: innerHeight, y: scrollY, sy: scrollY, vel: 0, t: 0, docH: 1,
    calm: reduced.matches, touch: matchMedia('(pointer: coarse)').matches,
    intro: 0, small: innerWidth < 820, lastScroll: 0, mouse: { x: 0, y: 0, on: false }
  };
  const ticks = [], pins = [], sizers = [];
  M.tick = (f) => ticks.push(f);
  M.onSize = (f) => { sizers.push(f); f(); };

  /* A pinned scene: a tall section whose inner part is sticky. p runs 0 to 1 while it is pinned. */
  M.pin = (el) => { const s = { el, p: 0, top: 0, len: 1, near: 9 }; pins.push(s); return s; };
  M.topOf = (el) => el.getBoundingClientRect().top + scrollY;
  /* On a phone the address bar slides away mid-scroll and the window grows. Everything tied to the scroll is measured
     against the smallest height (the one pinned scenes use), so it can't jump. M.tall is the height right now. */
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  const talls = []; M.onTall = (f) => talls.push(f);
  function measure() {
    if (!probe.isConnected) document.body.append(probe);
    M.vw = root.clientWidth; M.tall = innerHeight; M.vh = probe.offsetHeight || innerHeight; M.small = M.vw < 820; M.docH = root.scrollHeight;
    for (const s of pins) { s.top = M.topOf(s.el); s.len = Math.max(1, s.el.offsetHeight - M.vh); }
    for (const f of sizers) f();
  }
  let rz; addEventListener('resize', () => { if (M.touch && root.clientWidth === M.vw) { M.tall = innerHeight; for (const f of talls) f(); return; } clearTimeout(rz); rz = setTimeout(measure, 90); });
  addEventListener('load', measure); document.fonts?.ready.then(measure);
  /* Browsers inside other apps (Instagram's, for one) settle on their height after the page has loaded, and late fonts or
     pictures can change a section too. Whatever moved, measure again, so nothing is left hanging at its old place. */
  let mz; const ro = new ResizeObserver(() => { clearTimeout(mz); mz = setTimeout(measure, 60); }); M.watch = (el) => ro.observe(el);
  addEventListener('load', () => { if (!probe.isConnected) measure(); M.watch(probe); for (const s of pins) M.watch(s.el); });

  /* Reveals: labels wipe in from the left, cards rise. Only for things that start below the fold. */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { (e.target.rv || [e.target]).forEach((n) => n.classList.add('in')); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -7% 0px' });
  M.reveals = () => document.querySelectorAll('[data-rv]').forEach((el) => { if (M.calm || el.getBoundingClientRect().top < innerHeight * .9) return el.classList.add('in');
    if (el.dataset.rv !== 'wipe') return io.observe(el);
    const box = el.parentElement; (box.rv ||= []).push(el); io.observe(box); /* a clipped element never counts as visible, so watch its parent */ });

  /* Glide: links inside the page travel there instead of jumping. */
  let glide = null;
  M.glideTo = (to) => { to = clamp(to, 0, root.scrollHeight - innerHeight); if (M.calm) return scrollTo(0, to); const d = Math.abs(to - scrollY); glide = { from: scrollY, to, t0: performance.now(), ms: clamp(500 + d * .08, 600, 1000) }; };
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { glide = null; }, { passive: true });
  /* A second tap on the same link, before it has arrived, goes straight there instead of starting the trip again. */
  let asked = {};
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]'); if (!a) return; e.preventDefault();
    const id = a.getAttribute('href'), el = id === '#top' ? null : document.querySelector(id);
    const to = el ? M.topOf(el) + (+el.dataset.at || 0) * Math.max(0, el.offsetHeight - innerHeight) - (el.classList.contains('pin') ? 0 : innerHeight * .13) : 0, again = asked.id === id && performance.now() - asked.at < 2000; asked = {id, at: performance.now()};
    if (again) { glide = null; scrollTo(0, to); } else M.glideTo(to);
  });

  addEventListener('scroll', () => { M.lastScroll = performance.now(); }, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { M.mouse.x = e.clientX; M.mouse.y = e.clientY; M.mouse.on = true; } }, { passive: true });
  document.addEventListener('mouseleave', () => { M.mouse.on = false; });

  /* Intro clock: 0 to 1 once, skipped when the page opens part way down or motion is off. */
  let t0 = 0; M.introMs = 2300; M.introHold = 550;
  M.settled = () => performance.now() - M.lastScroll > 320 && Math.abs(M.vel) < .15;

  let last = performance.now(), ly = scrollY;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(64, now - last); last = now; if (document.hidden || M.paused) return;
    M.t += dt / 1000; M.dt = dt; M.gliding = !!glide;
    if (glide) { const q = clamp((now - glide.t0) / glide.ms); scrollTo(0, lerp(glide.from, glide.to, inOut(q))); if (q >= 1) glide = null; }
    M.y = M.gate ? M.gate(scrollY, now) : scrollY; M.vel = lerp(M.vel, (M.y - ly) / Math.max(1, dt), 1 - Math.exp(-dt / 120)); ly = M.y;
    M.sy = M.calm || M.snap ? M.y : lerp(M.sy, M.y, 1 - Math.exp(-dt / 90)); if (Math.abs(M.sy - M.y) < .05) M.sy = M.y;
    if (M.intro < 1) {
      if (!t0) t0 = now + M.introHold;
      if (M.calm || M.y > M.vh * .3) M.intro = 1; else { if (M.y > 8) t0 -= dt * 3; M.intro = clamp((now - t0) / M.introMs); }
      if (M.intro >= 1) root.classList.add('ready');
    }
    for (const s of pins) { const real = (M.y - s.top) / s.len; s.raw = clamp((M.sy - s.top) / s.len, real - .05, real + .05); s.p = clamp(s.raw); s.near = (M.sy - s.top) / M.vh; s.on = s.near > -1 && M.sy < s.top + s.len + M.vh; }
    for (const f of ticks) f(M, now);
  }

  /* Captions that swap while a scene is pinned. */
  M.steps = (els, p, at) => { let k = 0; at.forEach((a, i) => { if (p >= a) k = i; }); els.forEach((el, i) => { el.classList.toggle('on', i === k); el.classList.toggle('past', i < k); }); return k; };

  /* The companion: a second pointer that reads along. Everything it does is scripted. */
  M.companion = (o) => {
    const layer = document.createElement('div'); layer.className = 'co-layer'; layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = `<div class="co ${o.skin || ''} away">${o.html}<span class="co-say"></span></div>`;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'co-ink'); svg.setAttribute('aria-hidden', 'true');
    document.body.append(svg, layer);
    const el = layer.firstElementChild, bub = el.lastElementChild;
    const c = { el, x: innerWidth + 60, y: innerHeight * .3, on: true, busy: false, held: null, hush };
    let mv = null, typing, done, cool = 0, shown = false;
    M.onSize(() => { svg.setAttribute('width', M.vw); svg.setAttribute('height', M.docH); svg.replaceChildren(); });
    const pt = (t) => typeof t === 'function' ? t() : t;
    c.at = (node, fx = .5, fy = .5) => () => { const r = node.getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; };
    c.view = (fx, fy) => () => [M.vw * fx, M.vh * fy];
    c.go = (target, ms, bend) => new Promise((res) => {
      mv?.res(); const [x, y] = pt(target), d = Math.hypot(x - c.x, y - c.y); shown = true;
      mv = { x0: c.x, y0: c.y, target, res, t0: performance.now(), ms: ms || clamp(380 + d * .55, 420, 1400), b: bend ?? (Math.random() * .34 - .17) }; c.held = target;
    });
    function hush() { clearInterval(typing); clearTimeout(done?.timer); bub.classList.remove('on'); done?.res(); done = null; }
    c.say = (text, hold) => new Promise((res) => {
      hush(); done = { res }; let i = 0; bub.textContent = ''; bub.classList.add('on');
      typing = setInterval(() => { bub.textContent = text.slice(0, ++i); if (i >= text.length) { clearInterval(typing); done.timer = setTimeout(hush, hold || Math.max(1400, text.length * 50)); } }, 22);
    });
    c.tap = () => { el.classList.add('press'); setTimeout(() => el.classList.remove('press'), 170); const r = document.createElement('i'); r.className = 'co-ring'; r.style.left = c.x + 'px'; r.style.top = c.y + 'px'; layer.append(r); setTimeout(() => r.remove(), 700); };
    /* A pen line under some words in a normal (not pinned) part of the page. */
    c.under = async function (node) {
      const c = this, base = scrollY;
      for (const r of [...node.getClientRects()].filter((r) => r.width > 4)) {
        const x = r.left, y = r.bottom + 2 + base, w = r.width;
        await c.go(() => [x, y - scrollY + 3], 480);
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${x} ${y} q${w * .3} ${5} ${w * .55} ${1} t${w * .45} -2`); svg.append(p);
        const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.strokeDashoffset = 0;
        await c.go(() => [x + w, y - scrollY + 3], 620, 0);
      }
    };
    c.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    /* Each little scene gets its own handle, so scrolling away can call it off half way. */
    let act = null;
    async function run(b) {
      const a = act = Object.create(c); a.from = M.y; a.b = b; c.busy = true; b.done = true;
      for (const k of ['go', 'say', 'tap', 'wait']) a[k] = (...v) => { if (a.dead) throw 0; if (k === 'say') a.said = true; return c[k](...v); };
      try { await b.run(a); } catch {}
      if (act === a) { act = null; c.busy = false; cool = performance.now() + (b.rest ?? 1500); }
    }
    const callOff = () => { if (!act) return; act.dead = true; if (o.strict && !act.b.once && !act.said) act.b.done = false; /* cut short, so it may try again */ act = null; c.busy = false; cool = performance.now() + 700; const r = mv?.res; mv = null; r?.(); hush(); };
    c.play = (id) => { const b = o.beats.find((x) => x.id === id); if (b && !b.done && c.on && !M.calm) { callOff(); hush(); run(b); } };
/* It dodges, so a click that lands close enough counts as catching it. */
    document.addEventListener('click', (e) => {
      if (!o.poke || !e.isTrusted || !c.on || M.calm || el.classList.contains('away') || el.classList.contains('thru')) return;
      if (e.target !== el && !el.contains(e.target) && (e.target.closest('a,button,dialog,.reason') || Math.hypot(c.x + 9 - e.clientX, c.y + 11 - e.clientY) > 74)) return;
      const lines = pt(o.poke); callOff(); c.tap(); cool = performance.now() + 2600; c.n = c.n ?? 0; c.say(lines[c.n % lines.length]); c.n++;
    });
    ticks.push((_, now) => {
      const live = c.on && !M.calm && M.intro >= 1;
      if (act && (!live || (o.strict ? !act.b.when() || (!act.b.still && Math.abs(M.y - act.from) > M.vh * .12) : Math.abs(M.y - act.from) > M.vh * .45))) callOff();
      if (mv) {
        const q = clamp((now - mv.t0) / mv.ms), e = inOut(q), [x1, y1] = pt(mv.target), dx = x1 - mv.x0, dy = y1 - mv.y0, k = Math.sin(e * Math.PI) * mv.b;
        c.x = mv.x0 + dx * e - dy * k; c.y = mv.y0 + dy * e + dx * k; if (q >= 1) { const r = mv.res; mv = null; r(); }
      } else if (c.held) { const [x, y] = pt(c.held); c.x = lerp(c.x, clamp(x, 14, M.vw - 24), .22); c.y = lerp(c.y, clamp(y, 40, M.vh - 40), .22); }
      if (live && o.override) o.override(c);
      /* Keeps a polite distance from the visitor's own cursor. */
      if (live && !mv && !c.busy && M.mouse.on) { const dx = c.x - M.mouse.x, dy = c.y - M.mouse.y, d = Math.hypot(dx, dy) || 1; if (d < 58) { c.x += dx / d * (58 - d) * .5; c.y += dy / d * (58 - d) * .5; if (!c.near && o.near) { c.near = 1; c.say(o.near); } } }
      if (live && !c.busy && now > cool && M.settled()) { const b = o.beats.find((b) => !b.done && b.when()); if (b) run(b); else if (shown && !c.free && o.rest) { c.free = true; } }
      if (!M.settled() && !c.busy && !mv && o.home) { c.held = o.home; }
      /* While it travels or points at something, the visitor's own cursor goes straight through it. */
      el.classList.toggle('thru', !!mv || !!act?.b.thru);
      const f = !mv && !c.busy && !o.still ? 1 : 0;
      el.classList.toggle('away', !(live && (shown || o.still))); el.classList.toggle('flip', c.x > M.vw - Math.min(290, M.vw * .55));
      el.style.transform = `translate(${(c.x + Math.sin(M.t * .9) * 2 * f).toFixed(1)}px,${(c.y + Math.cos(M.t * .7) * 1.6 * f).toFixed(1)}px)`;
      if (bub.classList.contains('on')) { bub.style.setProperty('--nudge', '0px'); const r = bub.getBoundingClientRect(); const s = r.left < 10 ? 10 - r.left : r.right > M.vw - 10 ? M.vw - 10 - r.right : 0; bub.style.setProperty('--nudge', s + 'px'); }
    });
    M.co = c; return c;
  };

  /* The night sky isn't needed for the first look, so it waits until everything else is in. */
  M.late = () => { for (const e of document.querySelectorAll('[data-srcset],[data-src]')) for (const k of ['srcset', 'src']) if (e.dataset[k]) { e[k] = e.dataset[k]; delete e.dataset[k]; } };
  addEventListener('load', () => setTimeout(M.late, 600));

  M.start = () => { root.classList.toggle('calm', M.calm); measure(); M.reveals(); requestAnimationFrame(frame); };
})();

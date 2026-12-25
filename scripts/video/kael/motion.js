// Motion for the KAEL demo films.
//
// A film is a list of beats. Each beat is one thing the viewer should look at: a click, some typing, a result
// appearing. The camera and the cursor are both derived from the beats, so nothing moves without a reason:
//   - the camera frames the beat's subject (fitted to its box, with breathing room) and arrives just before the
//     action happens, so the viewer is already looking when it happens;
//   - the cursor travels to the click target and lands on the beat's time;
//   - between beats the camera holds, with a slow push in toward the subject (never sideways drift).
//
// The page defines window.FILM = { beats, scene(t), duration } and calls KAEL.start().
(() => {
  const W = 1690, H = 1056, OW = 1440, OH = 900, S = OW / W;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const p = (t, a, b) => (b === a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
  const eo = (u) => 1 - Math.pow(1 - u, 3);
  const eio = (u) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const back = (u) => { const c = 1.4; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const $ = (s) => (typeof s === 'string' ? document.querySelector(s) : s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // the true layout box of an element in app coordinates (offsets ignore transforms)
  function box(el) {
    el = $(el);
    if (!(el instanceof HTMLElement)) throw new Error('box() needs an HTML element: ' + el);
    let x = 0, y = 0; const w = el.offsetWidth, h = el.offsetHeight;
    for (let e = el; e && e.id !== 'app'; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }
  const shift = (b, dx = 0, dy = 0) => ({ ...b, x: b.x + dx, y: b.y + dy, cx: b.cx + dx, cy: b.cy + dy });
  const union = (...bs) => {
    const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
    const x1 = Math.max(...bs.map((b) => b.x + b.w)), y1 = Math.max(...bs.map((b) => b.y + b.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };

  // a shot that fits a box with breathing room; zoom 1 = the whole window
  function fit(b, { pad = 70, max = 1.6, min = 1, zoom } = {}) {
    const z = zoom ?? clamp(Math.min(W / (b.w + pad * 2), H / (b.h + pad * 2)), min, max);
    return { z, x: b.cx, y: b.cy };
  }
  const WIDE = { z: 1, x: W / 2, y: H / 2 };

  // ---------------------------------------------------------------- paths built from the beats
  let cam = [], cur = [], clicks = [];
  function build(beats, cursorStart) {
    cam = []; cur = [[0, cursorStart.x, cursorStart.y]]; clicks = [];
    let prev = beats[0].shot;
    cam.push({ t: 0, ...prev });
    const same = (a, b) => Math.abs(a.z - b.z) < .01 && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
    beats.forEach((b, i) => {
      if (i > 0 && !same(b.shot, prev)) {
        // one calm, eased move per change of subject; the camera is still otherwise
        const d = Math.hypot(b.shot.x - prev.x, b.shot.y - prev.y) * S * Math.max(prev.z, b.shot.z) / OW + Math.abs(Math.log(b.shot.z / prev.z));
        const move = b.move ?? clamp(.75 + d * .4, .8, 1.15);
        const arrive = b.t - (b.lead ?? .35);
        const last = cam[cam.length - 1];
        cam.push({ t: Math.max(last.t, arrive - move), z: last.z, x: last.x, y: last.y, hold: true });
        cam.push({ t: arrive, ...b.shot });
      }
      prev = b.shot;
      if (b.cursor) {
        const lc = cur[cur.length - 1];
        const travel = b.travel ?? clamp(Math.hypot(b.cursor.x - lc[1], b.cursor.y - lc[2]) / 900, .45, .85);
        const land = b.t - (b.act === 'click' ? .06 : 0);
        cur.push([Math.max(lc[0], land - travel), lc[1], lc[2]]);
        cur.push([land, b.cursor.x, b.cursor.y]);
      }
      if (b.act === 'click') clicks.push(b.t);
    });
    const last = cam[cam.length - 1];
    cam.push({ t: FILM.duration, z: last.z, x: last.x, y: last.y });
  }

  function camera(t) {
    for (let i = 0; i < cam.length - 1; i++) {
      const a = cam[i], b = cam[i + 1];
      if (t <= b.t) {
        // holds ease out slowly (a push that settles); moves ease in and out
        const u = b.hold ? eo(p(t, a.t, b.t)) : eio(p(t, a.t, b.t));
        return { z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
      }
    }
    return cam[cam.length - 1];
  }
  function cursorAt(t) {
    let x = cur[0][1], y = cur[0][2];
    for (let i = 0; i < cur.length - 1; i++) {
      const [ta, xa, ya] = cur[i], [tb, xb, yb] = cur[i + 1];
      if (t >= ta && t <= tb) {
        const u = eio(p(t, ta, tb));
        // a gentle arc, like a hand moving a mouse
        const arc = Math.sin(u * Math.PI) * Math.min(50, Math.hypot(xb - xa, yb - ya) * .1);
        return { x: lerp(xa, xb, u), y: lerp(ya, yb, u) - arc };
      }
      if (t > tb) { x = xb; y = yb; }
    }
    return { x, y };
  }

  // a press: 0 → 1 → 0 around a click time
  const press = (t, c) => p(t, c - .08, c) - p(t, c, c + .16);

  function frame(t) {
    const c = cursorAt(t);
    const cd = clicks.reduce((m, k) => Math.max(m, press(t, k)), 0);
    const cursor = $('#cursor');
    cursor.style.transform = `translate(${c.x - 2}px, ${c.y - 2}px) scale(${1 - cd * .14})`;
    const op = FILM.cursorOpacity ? FILM.cursorOpacity(t) : 1;
    const beam = FILM.ibeam ? FILM.ibeam(t) : false;   // the text cursor while hovering a field
    cursor.style.opacity = beam ? 0 : op;
    const ib = $('#ibeam');
    if (ib) { ib.style.opacity = beam ? op : 0; ib.style.transform = `translate(${c.x - 5}px, ${c.y - 9}px)`; }
    let ink = 0;
    for (const k of clicks) { const u = p(t, k, k + .45); if (u > 0 && u < 1) ink = u; }
    const ik = $('#ink');
    ik.style.left = c.x + 'px'; ik.style.top = c.y + 'px';
    ik.style.opacity = ink ? (1 - ink) * .65 : 0;
    ik.style.transform = `scale(${.3 + eo(ink) * .9})`;

    const v = camera(t);
    const s = S * v.z;
    let tx = OW / 2 - v.x * s, ty = OH / 2 - v.y * s;
    tx = Math.min(0, Math.max(OW - W * s, tx)); ty = Math.min(0, Math.max(OH - H * s, ty));  // never past the window
    $('#app').style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  }

  // typing: reveals text up to time t at a natural, slightly uneven pace
  function typed(text, t0, t, cps = 26) {
    if (t < t0) return '';
    let n = 0, acc = t0;
    while (n < text.length) {
      const ch = text[n];
      const dt = (1 / cps) * (ch === ' ' ? 1.25 : ch === '\n' ? 3 : (n * 7919 % 13) / 13 * .6 + .7);
      if (acc + dt > t) break;
      acc += dt; n++;
    }
    return text.slice(0, n);
  }
  const typeEnd = (text, t0, cps = 26) => { let acc = t0; for (let n = 0; n < text.length; n++) { const ch = text[n]; acc += (1 / cps) * (ch === ' ' ? 1.25 : ch === '\n' ? 3 : (n * 7919 % 13) / 13 * .6 + .7); } return acc; };

  function start() {
    const go = () => {
      if (!FILM.noBot) window.KAELCAT?.mount(!!FILM.botInApp);   // KAEL BOT sits in the corner of every screen
      FILM.measure?.();           // the page lays everything out so boxes can be measured
      const beats = FILM.beats();
      build(beats, FILM.cursorStart || { x: 1300, y: 900 });
      FILM.reset?.();
      window.render = (t) => { FILM.scene(t); window.KAELCAT?.idle(t); frame(t); };
      window.render(0);
      window.ready = true;
    };
    document.fonts.ready.then(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))))).then(go);
  }

  window.KAEL = { W, H, S, clamp, p, eo, eio, back, lerp, $, $$, box, shift, union, fit, WIDE, press, typed, typeEnd, start, cursorAt: (t) => cursorAt(t) };
})();

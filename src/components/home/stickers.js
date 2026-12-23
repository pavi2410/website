// Round collision bounds keep the cutouts slightly overlapped as they settle.
const tray = document.querySelector(".tray");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
tray.classList.add("ready");
let w,
  h,
  z = 2,
  frame = 0,
  last = 0,
  start = 0,
  seen = false;
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const pieces = Array.from(tray.querySelectorAll("button"), (el, i) => ({
  el,
  i,
  base: [106, 77, 120, 79, 87, 108, 94][i],
  tilt: [-13, 14, -12, 8, -12, 11, -8][i],
}));
function draw(b) {
  b.el.style.transform =
    "translate(" +
    b.x +
    "px," +
    b.y +
    "px) translate(-50%,-50%) rotate(" +
    b.a +
    "deg)";
}
function wake() {
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
}
function reset() {
  w = tray.clientWidth;
  h = tray.clientHeight;
  if (!w) return;
  start = performance.now();
  for (const b of pieces) {
    const i = b.i,
      size = b.base * Math.min(1.09, w / 394);
    b.el.style.width = size + "px";
    b.el.style.visibility = reduced ? "visible" : "hidden";
    const target = w * [0.19, 0.33, 0.49, 0.81, 0.65, 0.335, 0.51][i];
    Object.assign(b, {
      x: target,
      y: reduced ? (i < 5 ? 154 : 78) : h * 0.26 + Math.sin(i * 3.9) * 17,
      vx: 0,
      vy: 0,
      a: b.tilt,
      spin: 0,
      r: size * 0.445,
      hold: null,
      delay: reduced ? 0 : 420 + i * 105,
      rest: false,
    });
    draw(b);
  }
  if (!reduced) wake();
}
function step(now) {
  frame = 0;
  // Substep for fast throws so adjacent stickers don't pass through each other.
  const dt = Math.min(0.032, (now - last) / 1000) / 3;
  last = now;
  let moving = false;
  for (let k = 0; k < 3; k++) {
    for (const b of pieces) {
      if (b.hold !== null) continue;
      if (now - start < b.delay) {
        b.y = b.r;
        b.a = b.tilt + 22 * Math.sin(b.i);
        moving = true;
        continue;
      }
      if (b.el.style.visibility === "hidden") b.el.style.visibility = "visible";
      if (b.y === b.r && b.vy === 0) b.spin = -b.a * 2;
      b.vy += 1050 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.spin * dt;
      b.spin *= 0.987;
    }
    for (let i = 0; i < pieces.length; i++)
      for (const b of pieces.slice(i + 1)) {
        const a = pieces[i],
          dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 0.01,
          over = a.r + b.r - d;
        if (over <= 0) continue;
        const nx = dx / d,
          ny = dy / d,
          ma = +(a.hold === null && now - start >= a.delay),
          mb = +(b.hold === null && now - start >= b.delay),
          sum = ma + mb;
        if (!sum) continue;
        const v = Math.min(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny),
          imp = (-v * (v < -70 ? 1.46 : 1)) / sum;
        for (const [p, m] of [
          [a, -ma],
          [b, mb],
        ]) {
          if (!m) continue;
          p.x += (nx * over * m) / sum;
          p.y += (ny * over * m) / sum;
          p.vx += nx * imp * m;
          p.vy += ny * imp * m;
          if (imp > 50) p.spin += m * nx * imp * 0.36;
        }
      }
    for (const b of pieces) {
      if (b.hold !== null) continue;
      const r = b.r * 1.07;
      if (b.x < r || b.x > w - r) {
        b.x = clamp(b.x, r, w - r);
        b.vx *= -0.58;
      }
      if (b.y < r) {
        b.y = r;
        b.vy = Math.abs(b.vy) * 0.5;
      }
      if (b.y >= h - r) {
        b.y = h - r;
        b.vy = b.vy > 55 ? -b.vy * 0.4 : 0;
        b.vx *= 0.86;
        b.spin *= 0.81;
      }
      if (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.spin) > 16)
        moving = true;
    }
  }
  pieces.forEach(draw);
  if (moving && now - start < 12000) frame = requestAnimationFrame(step);
}
for (const b of pieces) {
  const el = b.el;
  el.onpointerdown = (e) => {
    if (b.hold != null) return;
    el.setPointerCapture(e.pointerId);
    el.style.zIndex = ++z;
    Object.assign(b, {
      hold: e.pointerId,
      px: e.clientX,
      py: e.clientY,
      time: e.timeStamp,
      vx: 0,
      vy: 0,
      spin: 0,
      delay: 0,
    });
  };
  el.onpointermove = (e) => {
    if (b.hold !== e.pointerId) return;
    const dx = e.clientX - b.px,
      dy = e.clientY - b.py,
      t = Math.max(8, e.timeStamp - b.time) / 1000;
    b.x = clamp(b.x + dx, b.r, w - b.r);
    b.y = clamp(b.y + dy, b.r, h - b.r);
    b.vx = clamp(0.4 * b.vx + (0.6 * dx) / t, -1200, 1200);
    b.vy = clamp(0.4 * b.vy + (0.6 * dy) / t, -1100, 1100);
    b.px = e.clientX;
    b.py = e.clientY;
    b.time = e.timeStamp;
    draw(b);
  };
  el.onpointerup =
    el.onpointercancel =
    el.onlostpointercapture =
      (e) => {
        if (b.hold !== e.pointerId) return;
        b.hold = null;
        if (reduced) return;
        if (e.timeStamp - b.time > 90 || reduced) b.vx = b.vy = 0;
        b.spin = b.vx * 0.45;
        start = performance.now();
        pieces.forEach((p) => (p.delay = 0));
        wake();
      };
  el.onclick = (e) => {
    if (e.detail === 0 && !reduced) {
      b.vy = -510;
      b.vx = w / 2 - b.x;
      b.spin = 155;
      start = performance.now();
      pieces.forEach((p) => (p.delay = 0));
      wake();
    }
  };
}

if (!reduced) pieces.forEach(({ el }) => (el.style.visibility = "hidden"));
new IntersectionObserver(
  ([entry], obs) => {
    if (entry.intersectionRatio >= 0.3) {
      seen = true;
      reset();
      obs.disconnect();
    }
  },
  { threshold: 0.3 },
).observe(tray);
new ResizeObserver(() => {
  if (seen && tray.clientWidth !== w) reset();
}).observe(tray);

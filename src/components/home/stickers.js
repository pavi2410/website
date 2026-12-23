// Round collision bounds keep the cutouts slightly overlapped as they settle.
const tray = document.querySelector(".tray");
const page = document.querySelector(".collage");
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
  base: el.querySelector("svg")?.viewBox.baseVal.width ?? 94,
  tilt: (i % 2 ? 1 : -1) * (7 + ((i * 5) % 10)),
}));
// Leave enough room for the full collection without motion or overlaps.
function measureTray() {
  const width = tray.clientWidth;
  const columns = width < 500 ? 4 : 6;
  const rows = Math.ceil(pieces.length / columns);
  const rowHeight = Math.min(110, width / columns);
  tray.style.height = Math.ceil(rows * rowHeight * (reduced ? 1 : 0.72)) + "px";
  h = tray.clientHeight;
  return width;
}
function layout(b, width) {
  const cols = width < 500 ? 4 : 6;
  const rows = Math.ceil(pieces.length / cols);
  const size = Math.min(b.base, 124) * Math.min(1, width / (cols * 124));
  b.r = size * 0.445;
  b.el.style.width = size + "px";
  const row = Math.floor(b.i / cols);
  const column = b.i % cols;
  if (reduced && !b.placed) {
    const count = Math.min(cols, pieces.length - row * cols);
    b.x = ((column + 0.5 + (cols - count) / 2) * width) / cols;
    b.y = ((row + 0.5) * h) / rows;
  }
}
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
// Keep coordinates relative to the original landing area, including negative
// positions above it and to its left.
let left, right, topEdge;
function measure() {
  const bounds = tray.getBoundingClientRect();
  left = -bounds.left;
  right = document.documentElement.clientWidth - bounds.left;
  topEdge = -bounds.top - scrollY;
}
function reset() {
  measure();
  w = measureTray();
  if (!w) return;
  start = performance.now();
  for (const b of pieces) {
    const i = b.i;
    b.el.style.visibility = reduced ? "visible" : "hidden";
    Object.assign(b, {
      x: w * (0.14 + 0.72 * ((i * 0.618) % 1)),
      y: h * 0.26,
      vx: 0,
      vy: 0,
      a: b.tilt,
      spin: 0,
      hold: null,
      delay: reduced ? 0 : 60 + i * 55,
      placed: false,
    });
    layout(b, w);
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
      if (b.placed) {
        // A flick glides across the paper. A gentle drop stays where it lands.
        const friction = Math.exp(-5 * dt);
        b.vx *= friction;
        b.vy *= friction;
        b.spin *= friction;
      } else b.vy += 1050 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.spin * dt;
      b.spin *= 0.987;
    }
    for (let i = 0; i < pieces.length; i++)
      for (const b of pieces.slice(i + 1)) {
        const a = pieces[i];
        if (a.placed || b.placed) continue;
        const dx = b.x - a.x,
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
      if (b.x < left + r || b.x > right - r) {
        b.x = clamp(b.x, left + r, right - r);
        b.vx *= -0.58;
      }
      if (b.y < topEdge + r) {
        b.y = topEdge + r;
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
// Use page deltas so scrolling never separates a held item from the pointer.
function draggable(el, begin) {
  el.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    el.setPointerCapture(e.pointerId);
    el.style.zIndex = ++z;
    const drag = begin(e);
    let pointer = e,
      raf,
      lastTick = performance.now();
    function move() {
      drag.move(
        pointer.clientX + scrollX - e.pageX,
        pointer.clientY + scrollY - e.pageY,
      );
    }
    function tick(now) {
      const y = pointer.clientY;
      const edge = 56;
      const speed = clamp(y - clamp(y, edge, innerHeight - edge), -edge, edge);
      if (speed && pointer !== e)
        window.scrollBy({
          top: speed * Math.min(32, now - lastTick) * 0.022,
          behavior: "instant",
        });
      lastTick = now;
      move();
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    el.onpointermove = (event) => {
      if (event.pointerId !== e.pointerId) return;
      drag.velocity?.(event, pointer);
      pointer = event;
      move();
    };
    el.onpointerup =
      el.onpointercancel =
      el.onlostpointercapture =
        (event) => {
          if (event.pointerId !== e.pointerId) return;
          cancelAnimationFrame(raf);
          el.onpointermove =
            el.onpointerup =
            el.onpointercancel =
            el.onlostpointercapture =
              null;
          drag.end?.(
            event.type !== "pointerup" ||
              event.timeStamp - pointer.timeStamp > 80,
          );
        };
  };
}

const note = document.querySelector("[data-drag]");
let noteX = 0,
  noteY = 0;
draggable(note, () => {
  const rect = note.getBoundingClientRect();
  const x = noteX,
    y = noteY;
  const top = rect.top + scrollY;
  return {
    move(dx, dy) {
      noteX =
        x +
        clamp(
          dx,
          -rect.left,
          document.documentElement.clientWidth - rect.right,
        );
      noteY = y + clamp(dy, -top, page.offsetHeight - top - rect.height);
      note.style.translate = noteX + "px " + noteY + "px";
    },
  };
});
note.ondblclick = () => {
  noteX = noteY = 0;
  note.style.translate = "none";
};

for (const b of pieces) {
  const el = b.el;
  draggable(el, (e) => {
    measure();
    const x = b.x,
      y = b.y;
    Object.assign(b, {
      hold: e.pointerId,
      vx: 0,
      vy: 0,
      spin: 0,
      delay: 0,
      placed: true,
    });
    return {
      move(dx, dy) {
        b.x = clamp(x + dx, left + b.r, right - b.r);
        b.y = clamp(y + dy, topEdge + b.r, h - b.r);
        draw(b);
      },
      velocity(event, prev) {
        const t = Math.max(8, event.timeStamp - prev.timeStamp) / 1000;
        b.vx = clamp(
          0.4 * b.vx + (0.6 * (event.clientX - prev.clientX)) / t,
          -1800,
          1800,
        );
        b.vy = clamp(
          0.4 * b.vy + (0.6 * (event.clientY - prev.clientY)) / t,
          -1800,
          1800,
        );
      },
      end(paused) {
        b.hold = null;
        b.placed = true;
        if (paused || reduced || Math.hypot(b.vx, b.vy) < 350) b.vx = b.vy = 0;
        if (reduced) return;
        b.spin = b.vx * 0.45;
        start = performance.now();
        pieces.forEach((p) => (p.delay = 0));
        wake();
      },
    };
  });
  el.onclick = (e) => {
    if (e.detail === 0 && !reduced) {
      b.placed = false;
      b.vy = -510;
      b.vx = w / 2 - b.x;
      b.spin = 155;
      start = performance.now();
      pieces.forEach((p) => (p.delay = 0));
      wake();
    }
  };
}

// Reserve space before scrolling, so the bottom doesn't move on first drop.
measureTray();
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
let viewportWidth = document.documentElement.clientWidth;
new ResizeObserver(() => {
  if (viewportWidth !== document.documentElement.clientWidth) {
    viewportWidth = document.documentElement.clientWidth;
    const rect = note.getBoundingClientRect();
    noteX += clamp(0, -rect.left, viewportWidth - rect.right);
    note.style.translate = noteX + "px " + noteY + "px";
  }
  if (!seen) {
    measureTray();
    return;
  }
  const oldLeft = left,
    oldTop = topEdge;
  measure();
  const oldHeight = h;
  const width = measureTray();
  for (const b of pieces) {
    layout(b, width);
    if (reduced && !b.placed) {
      draw(b);
      continue;
    }
    b.x = clamp(
      b.placed ? b.x + left - oldLeft : (b.x * width) / w,
      left + b.r,
      right - b.r,
    );
    b.y = clamp(
      b.placed ? b.y + topEdge - oldTop : b.y + h - oldHeight,
      topEdge + b.r,
      h - b.r,
    );
    draw(b);
  }
  w = width;
}).observe(document.documentElement);

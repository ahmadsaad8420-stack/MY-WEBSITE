"use strict";
/*
  Skills globe: the tags sit on a real sphere and turn in 3D.
  - Slow auto-rotation, steered by the pointer (or by dragging on touch screens)
  - Tags further back are smaller and fainter; the core always stays in the middle
  - Runs only while the globe is on screen and the tab is visible
  - Reduced motion: tags are placed once and do not move
  Only inline CSSOM styles are used, so the strict CSP keeps working.
*/
(() => {
  const orbit = document.getElementById("skillsOrbit");
  if (!orbit) return;
  const tags = [...orbit.querySelectorAll(".orbit-tag")];
  if (!tags.length) return;
  orbit.classList.add("orbit-js");

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Even spread of points over a sphere (Fibonacci lattice)
  const n = tags.length, golden = Math.PI * (3 - Math.sqrt(5));
  const base = tags.map((_, i) => {
    const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * golden;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });

  let ax = -0.22, ay = 0.4;          // current angles (radians)
  let vx = 0, vy = reduced ? 0 : 0.0032; // angular velocity per frame at 60fps
  let tvx = 0, tvy = vy;             // target velocity
  let dragging = false, lx = 0, ly = 0;
  let size = 0, raf = 0, visible = true, last = 0;

  const measure = () => { size = orbit.clientWidth; };

  function render() {
    const R = size * 0.47, P = 3.4;
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
    for (let i = 0; i < n; i++) {
      let [x, y, z] = base[i];
      // rotate around Y, then X
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const s = P / (P - z2);                    // perspective scale
      const depth = (z2 + 1) / 2;                // 0 back … 1 front
      const el = tags[i];
      el.style.transform = `translate3d(calc(-50% + ${(x1 * R * s).toFixed(1)}px), calc(-50% + ${(y2 * R * s).toFixed(1)}px), 0) scale(${(0.78 + depth * 0.36).toFixed(3)})`;
      el.style.opacity = (0.42 + depth * 0.58).toFixed(2);
      el.style.zIndex = z2 > 0 ? 8 : 1;
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 16.67, 3) : 1; last = now;
    // ease the velocity toward its target so the motion never snaps
    vx += (tvx - vx) * 0.06 * dt; vy += (tvy - vy) * 0.06 * dt;
    ax += vx * dt; ay += vy * dt;
    ax = Math.max(-0.9, Math.min(0.9, ax));
    render();
  }
  const start = () => { if (raf || reduced || !visible || document.hidden) return; last = 0; raf = requestAnimationFrame(frame); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  measure(); render();
  if (reduced) { addEventListener("resize", () => { measure(); render(); }, { passive: true }); return; }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }, { rootMargin: "80px" }).observe(orbit);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  if ("ResizeObserver" in window) new ResizeObserver(() => { measure(); if (!raf) render(); }).observe(orbit);
  else addEventListener("resize", () => { measure(); if (!raf) render(); }, { passive: true });

  const wrap = orbit.closest(".skills-orbit-wrap") || orbit;
  if (fine) {
    // Hover: the sphere leans toward the pointer
    wrap.addEventListener("pointermove", e => {
      if (dragging) return;
      const r = orbit.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width - 0.5) * 2, py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      tvy = Math.max(-1, Math.min(1, px)) * 0.012;
      tvx = Math.max(-1, Math.min(1, py)) * 0.006;
    }, { passive: true });
    wrap.addEventListener("pointerleave", () => { tvy = 0.0032; tvx = 0; }, { passive: true });
  }
  // Drag (mouse and touch)
  orbit.addEventListener("pointerdown", e => {
    dragging = true; lx = e.clientX; ly = e.clientY; orbit.setPointerCapture?.(e.pointerId); orbit.classList.add("is-dragging");
  });
  orbit.addEventListener("pointermove", e => {
    if (!dragging) return;
    ay += (e.clientX - lx) * 0.008; ax += (e.clientY - ly) * 0.008; lx = e.clientX; ly = e.clientY;
    tvx = 0; tvy = 0; vx = 0; vy = 0;
  });
  const release = () => { if (!dragging) return; dragging = false; orbit.classList.remove("is-dragging"); tvy = 0.0032; };
  orbit.addEventListener("pointerup", release);
  orbit.addEventListener("pointercancel", release);
  start();
})();

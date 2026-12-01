"use strict";
/*
  Immersive interaction layer (CSS-3D helpers). Complements js/scene.js (WebGL) and js/script.js (original behaviour).
  - Hero portrait parallax (pointer) via CSS variables
  - Moving light/glare on cards
  - Timeline progress line + scroll-linked section depth
  - Floating navbar state
  Everything is optional: with reduced motion or touch input the page stays fully usable.
*/
(() => {
  const qs = (s, p = document) => p.querySelector(s);
  const qsa = (s, p = document) => [...p.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Hero parallax: layers read --mx / --my (-1…1) from the visual wrapper */
  const hero = qs("#home"), visual = qs(".hero__visual");
  if (hero && visual && finePointer && !reduced) {
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, active = true;
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
    new IntersectionObserver(([en]) => { active = en.isIntersecting; }).observe(hero);
    function tick() {
      raf = 0; if (!active) return;
      cx += (tx - cx) * .12; cy += (ty - cy) * .12;
      visual.style.setProperty("--mx", cx.toFixed(3)); visual.style.setProperty("--my", cy.toFixed(3));
      if (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) raf = requestAnimationFrame(tick);
    }
  }

  /* Glare / spotlight following the pointer on any glass card (delegated: also covers cards rendered later) */
  const glassSel = ".info-card, .service-card, .skill-card, .project-card, .timeline-card, .contact-card, .goal-list article, .github-card, .learning-dashboard, .about-photo-card, .contact-form";
  if (finePointer && !reduced) {
    let pending = null, raf = 0;
    document.addEventListener("pointermove", e => {
      const card = e.target.closest?.(glassSel);
      if (!card) return;
      pending = [card, e.clientX, e.clientY];
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0; const [c, x, y] = pending, r = c.getBoundingClientRect();
        c.style.setProperty("--gx", `${((x - r.left) / r.width * 100).toFixed(1)}%`);
        c.style.setProperty("--gy", `${((y - r.top) / r.height * 100).toFixed(1)}%`);
      });
    }, { passive: true });
  }

  /* Timeline: scroll-linked progress line */
  const timeline = qs(".timeline");
  if (timeline) {
    const items = qsa(".timeline-item", timeline);
    const update = () => {
      const r = timeline.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * .62 - r.top) / r.height));
      timeline.style.setProperty("--tl", p.toFixed(3));
      items.forEach(it => { const ir = it.getBoundingClientRect(); it.classList.toggle("is-reached", ir.top < vh * .62); });
    };
    let t = 0;
    addEventListener("scroll", () => { if (!t) t = requestAnimationFrame(() => { t = 0; update(); }); }, { passive: true });
    addEventListener("resize", update, { passive: true });
    update();
  }

  /* Section depth: gently lift the heading plane as each section crosses the viewport (CSS reads --sec) */
  if (!reduced) {
    const secs = qsa("main > section.section");
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("in-view", e.isIntersecting)), { rootMargin: "-10% 0px -10% 0px" });
    secs.forEach(s => io.observe(s));
  }

  /* Floating navbar: compact pill once the page is scrolled */
  const header = qs("#siteHeader");
  if (header) {
    const upd = () => header.classList.toggle("is-floating", scrollY > 24);
    addEventListener("scroll", upd, { passive: true }); upd();
  }
})();

/* Pause CSS animations while the tab is hidden (the WebGL loop pauses itself in scene.js) */
document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("is-hidden-tab", document.hidden));

/* =====================================================================
   3D PRO LAYER (v2) — all optional / progressive. Original content is never modified.
   - timeline connector progress (no separator after 04)
   - injected decorative CSS-3D objects with scroll + pointer parallax (visible sections only)
   - edge-glow borders, skill meters, goal rails, hero holo base, skill floats
   - mobile menu: Esc, focus trap, resize reset
   - smooth theme switching, smooth Back to Top
   ===================================================================== */
(() => {
  const qs = (s, p = document) => p.querySelector(s);
  const qsa = (s, p = document) => [...p.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const lite = saveData || lowEnd || small;
  if (reduced || saveData || lowEnd) root.classList.add("lite-3d");
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; e.setAttribute("aria-hidden", "true"); return e; };

  /* ---- Timeline: per-segment fill ---- */
  const timeline = qs(".timeline");
  if (timeline) {
    const items = qsa(".timeline-item", timeline);
    const mkSize = () => parseFloat(getComputedStyle(timeline).getPropertyValue("--mk")) || 45;
    const upd = () => {
      const vh = innerHeight, line = vh * .62, m = mkSize();
      items.forEach((it, i) => {
        const next = items[i + 1]; if (!next) return;
        const a = it.getBoundingClientRect().top + m, b = next.getBoundingClientRect().top;
        it.style.setProperty("--seg", Math.min(1, Math.max(0, (line - a) / Math.max(1, b - a))).toFixed(3));
      });
    };
    let t = 0;
    const onScroll = () => { if (!t) t = requestAnimationFrame(() => { t = 0; upd(); }); };
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll, { passive: true }); upd();
  }

  /* ---- Decorative card layers ---- */
  const glowSel = ".service-card, .project-card, .goal-list article, .skill-card, .timeline-card, .contact-card, .info-card, .learning-dashboard, .github-card";
  const decorateCards = (scope = document) => qsa(glowSel, scope).forEach(c => { if (!c.querySelector(":scope > .edge-glow")) c.appendChild(mk("i", "edge-glow")); });
  // Skill meters / goal progress bars were removed: they implied numeric skill levels and progress that the owner never stated.
  decorateCards();
  const grid = qs("#projectGrid");
  if (grid) new MutationObserver(() => decorateCards(grid)).observe(grid, { childList: true });

  /* ---- Pointer light + parallax variables for project previews (--px / --py in -1…1) ---- */
  if (finePointer && !reduced) {
    let pend = null, raf = 0;
    document.addEventListener("pointermove", e => {
      const card = e.target.closest?.(".project-card"); if (!card) return;
      pend = [card, e.clientX, e.clientY];
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0; const [c, x, y] = pend, r = c.getBoundingClientRect();
        c.style.setProperty("--px", (((x - r.left) / r.width - .5) * 2).toFixed(3));
        c.style.setProperty("--py", (((y - r.top) / r.height - .5) * 2).toFixed(3));
      });
    }, { passive: true });
  }

  /* ---- Hero: holographic base ---- */
  const heroPhoto = qs("#heroPhoto3D");
  if (heroPhoto) heroPhoto.insertBefore(mk("span", "holo-base"), heroPhoto.firstChild);

  /* ---- Floating 3D objects per section ---- */
  const cube = () => mk("span", "cube3d", "<i></i><i></i><i></i><i></i><i></i><i></i>");
  const make = {
    cube: (s, o) => { const e = cube(); e.style.setProperty("--s", s + "px"); e.style.setProperty("--t", o.t + "s"); return e; },
    ring: s => { const e = mk("span", "ring3d"); e.style.setProperty("--s", s + "px"); return e; },
    orb: s => { const e = mk("span", "orb3d"); e.style.setProperty("--s", s + "px"); return e; },
    icon: (s, o) => { const e = mk("span", "icon3d", `<i class="${o.icon}"></i>`); e.style.setProperty("--s", s + "px"); return e; }
  };
  // [type, x%, y%, size, parallax strength, extra]
  const spec = {
    about: [["ring", 86, 6, 150, 24], ["cube", 3, 72, 46, 30, { t: 28 }]],
    "what-i-do": [["cube", 91, 16, 54, 26, { t: 24 }], ["orb", 2, 58, 70, 18]],
    skills: [["ring", 4, 6, 120, 20], ["cube", 93, 80, 42, 34, { t: 30 }]],
    journey: [["orb", 90, 10, 60, 18], ["cube", 3, 52, 46, 28, { t: 26 }]],
    projects: [["ring", 90, 4, 160, 26], ["cube", 2, 86, 50, 30, { t: 27 }]],
    goals: [["cube", 47, 90, 44, 26, { t: 25 }], ["ring", 90, 66, 120, 22]],
    contact: [["ring", 3, 8, 130, 22], ["orb", 93, 58, 64, 16], ["icon", 9, 52, 48, 28, { icon: "fa-brands fa-github" }], ["icon", 88, 18, 46, 30, { icon: "fa-brands fa-telegram" }], ["icon", 6, 84, 44, 24, { icon: "fa-brands fa-whatsapp" }]],
    footer: [["cube", 8, 20, 40, 24, { t: 22 }], ["ring", 86, 10, 110, 18], ["cube", 70, 60, 30, 28, { t: 30 }]]
  };
  const decos = [];
  Object.entries({}).forEach(([id, list]) => {
    const host = id === "footer" ? qs(".footer") : document.getElementById(id);
    if (!host) return;
    const layer = mk("div", "deco3d");
    list.slice(0, lite ? 2 : list.length).forEach(([type, x, y, size, k, o = {}], i) => {
      const w = mk("span", "d3"); const s = small ? Math.round(size * .7) : size;
      w.style.cssText = `--x:${x}%;--y:${y}%;--k:${k}`;
      const obj = make[type](s, o); obj.style.setProperty("--d", `-${(i * 4.3).toFixed(1)}s`);
      w.appendChild(obj); layer.appendChild(w);
    });
    host.classList.add("has-deco"); host.insertBefore(layer, host.firstChild);
    decos.push({ host, layer, visible: false });
  });

  /* Scroll + pointer parallax, only for decos currently on screen */
  if (!reduced && decos.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { const d = decos.find(x => x.host === e.target); if (d) d.visible = e.isIntersecting; if (e.isIntersecting) schedule(); }), { rootMargin: "20% 0px" });
    decos.forEach(d => io.observe(d.host));
    let raf = 0, pmx = 0, pmy = 0;
    const apply = () => {
      raf = 0; const vh = innerHeight;
      decos.forEach(d => {
        if (!d.visible) return; const r = d.host.getBoundingClientRect();
        d.layer.style.setProperty("--p", Math.max(-1.2, Math.min(1.2, (r.top + r.height / 2 - vh / 2) / vh)).toFixed(3));
        if (finePointer) { d.layer.style.setProperty("--pmx", pmx.toFixed(3)); d.layer.style.setProperty("--pmy", pmy.toFixed(3)); }
      });
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(apply); };
    addEventListener("scroll", schedule, { passive: true }); addEventListener("resize", schedule, { passive: true });
    if (finePointer) addEventListener("pointermove", e => { pmx = (e.clientX / innerWidth - .5) * 2; pmy = (e.clientY / innerHeight - .5) * 2; schedule(); }, { passive: true });
    schedule();
  }

  /* ---- Mobile menu: Esc, focus trap, reset on resize ---- */
  const toggle = qs("#menuToggle"), shell = qs("#primaryMenu");
  if (toggle && shell) {
    const isOpen = () => shell.classList.contains("open");
    const close = () => { toggle.click(); };
    addEventListener("keydown", e => {
      if (!isOpen()) return;
      if (e.key === "Escape") { close(); toggle.focus(); return; }
      if (e.key === "Tab") {
        const f = [toggle, ...qsa("a[href], button:not([disabled])", shell)].filter(el => el.offsetParent !== null || el === toggle);
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    matchMedia("(min-width: 821px)").addEventListener?.("change", e => { if (e.matches && isOpen()) { toggle.click(); } });
  }

  /* ---- Smooth Back to Top (footer link) ---- */
  qsa('.footer__links a[href="#home"]').forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); qs("#main-content")?.focus({ preventScroll: true });
  }));
})();

/* Glass name: the highlight follows the pointer (CSS variables only, one rAF per frame, fine pointers only) */
(() => {
  const name = document.querySelector(".glass-name");
  if (!name || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let raf = 0, px = 0, py = 0, on = true;
  const hero = document.getElementById("home");
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(hero);
  hero.addEventListener("pointermove", e => {
    px = e.clientX; py = e.clientY;
    if (!raf && on) raf = requestAnimationFrame(() => {
      raf = 0; const r = name.getBoundingClientRect();
      name.style.setProperty("--hx", `${((px - r.left) / r.width * 100).toFixed(1)}%`);
      name.style.setProperty("--hy", `${((py - r.top) / r.height * 100).toFixed(1)}%`);
    });
  }, { passive: true });
})();

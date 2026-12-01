# Architectural scene v2 — implementation & test report

## What changed
- js/scene.js fully rewritten: new raw-WebGL engine (no dependencies, CSP unchanged). The old glass polyhedra, edge wireframes, orbit rings and particle field are gone.
- New composition: six architectural vignettes down the page (slab stack, arch gate, stepped plinth + sphere, column rhythm, floating panel, low plinth), rounded-edge geometry, three materials (porcelain/graphite, brushed metal, #398BFF-family accent glass), gradient-environment reflections with a softbox, soft contact shadows, depth buffer + MSAA.
- Motion: scroll-driven camera travel, light pointer parallax, tiny sway. No continuous spinning. Reduced-motion renders one static frame.
- Performance: tiered DPR/fps/mesh density, pause when tab hidden, one-time quality shedding, context-loss recovery, full cleanup on pagehide, CSS fallback (html.no-webgl).
- css/premium.css: old perspective grid "floors" retired. index.html: cache-busting versions bumped.
- Originals are in backup-original/ (scene.js, immersive.js, immersive.css, premium.css, index.html).

## Tests actually run (headless Chromium, software GL)
- Desktop dark, desktop light, 390px mobile, WebGL disabled, reduced motion: no console errors (excluding unreachable external hosts in the sandbox), zero horizontal overflow, WebGL fallback class applied correctly when GL is unavailable.
- Visual check by screenshot: hero, services, projects (dark), services (light).

## Not done / known limitations
- Only the shared background scene was replaced. Section-level 3D treatments (tilting glass cards, hero plate and its own hero canvas in script.js, nav, timeline, contact, footer, secondary pages) are unchanged from the previous design. Not a full section-by-section redesign.
- In the hero the new objects sit behind the photo/plate and are barely visible.
- Some vignettes sit behind glass cards by design, so they can cross card edges.
- Three.js was not used: no network in the build environment to self-host it.
- Not tested: real GPUs, Safari/Firefox, Core Web Vitals (LCP/INP/CLS), CSP in a deployed Netlify environment, forms/CV download on the live site, other HTML pages.

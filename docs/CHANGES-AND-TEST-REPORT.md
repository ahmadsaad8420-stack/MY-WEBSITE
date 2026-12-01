# Update report – 30 Nov 2026

## What I found
The supplied project already contains the 3D design system the brief describes (shared WebGL1 scene, CSS-3D cards, glass navigation,
timeline, project cards, themes, fallbacks). I audited all HTML/CSS/JS/config files and kept it: no content, colours, links, CV, SEO data
or CSP were changed. No framework/CDN was added; `_headers` CSP is untouched (`script-src 'self'; style-src 'self'`).

## Changes (small, targeted)
1. `css/premium.css` (new): decorative 3D objects pause their animation while their section is off screen; one consistent
   accent focus ring in both themes; no hover-lift on touch devices; static result under prefers-reduced-motion; `html.save-data` hides decorations.
2. `js/premium.js` (new): IntersectionObserver toggles `.deco-on` on decorated sections; adds `save-data` class; observer released on pagehide. No inline styles/handlers.
3. All 8 HTML pages link the two new files (cache-busting `?v=premium-v1`).

## Tests actually run (Chromium 1243 via Playwright, local server applying the real CSP from `_headers`, software WebGL)
- 8 pages x dark+light x 320/390/768/1366 px: 0 CSP violations, 0 horizontal overflow, 0 broken images, 0 uncaught page errors.
- WebGL on; context loss -> CSS fallback; context restore -> scene returns (WEBGL_lose_context). Pass.
- WebGL unavailable: fallback class set, loader gone, h1 visible. Pass. Save-Data: CSS background, `save-data` class. Pass.
- Reduced motion: page usable, loader gone. Pass.
- Mobile menu open / Esc close / theme toggle (dark->light) / all in-page anchors resolve / every target=_blank has noopener / CV link present. Pass.
- Decorative animation pauses off screen and runs on screen. Pass.
- Console: only `ERR_NAME_NOT_RESOLVED` (GitHub API, sandbox has no internet; the page handles it) and software-GL "ReadPixels" warnings.

## NOT tested (not possible here)
Lighthouse / Core Web Vitals on real devices, Firefox, Safari, Edge, real phones/GPUs, live Netlify headers and Forms delivery,
screen readers, 1920 px and 375/360 px viewports (only 320/390/768/1366 were run), portrait/landscape on real tablets. No scores or FPS are claimed.

## Known limitations
- The "premium 3D" look comes from the existing design; I did not rebuild it visually, and I did not review screenshots of every section.
- Project preview images are the originals (QR Studio uses an SVG).
- Public contact buttons remain by the owner's earlier decision.

## Deploy
Unchanged: see README-DEPLOY.txt (Netlify, publish dir ".", no build). After deploy run PageSpeed/Lighthouse and securityheaders.com and send one test form.

---
# v2 – visible redesign ("Glass Monolith / Depth Stage"), 30 Nov 2026
Implemented in `css/premium.css` (loaded last on every page, same tokens: blue accent, dark/light themes unchanged; no content, link, SEO or CSP change).
- **Stage:** every section has a lit perspective floor grid; the old wireframe objects that crossed text are hidden; the WebGL scene now sits BEHIND the glass, so objects are seen through blurred slabs instead of over text.
- **Glass slabs:** all cards (info, service, skill, timeline, contact, goals, GitHub, form, projects) = bevelled glass with extruded edge, contact shadow and hover lift; icons are raised glass keys.
- **Navigation:** floating glass capsule with specular edge and lit active pad (mobile menu unchanged).
- **Buttons:** extruded keys that press down. **Headings:** extruded type with depth shadow.
- **Hero:** portrait with deep drop shadow on the turntable plate. **Timeline:** glass-bead markers. **Projects:** real screenshots in glass bezels, fanned perspective.
- **Form:** inset fields; **Footer:** lit slab; **Sub-pages/legal:** same capsule/stage, restrained cards.
- **Low-power tiers:** under 761px and in lite mode backdrop blur is removed (cards get a more opaque fill), floor is lighter, canvas opacity lowered.
Verified: 8 pages x 2 themes x 320/390/768/1024/1366/1920 px -> 0 horizontal overflow, 0 CSP violations, 0 broken images; WebGL loss/restore, no-WebGL, Save-Data, reduced-motion checks pass. Screenshots reviewed: home, about, services, skills, journey, projects, contact (dark), home/projects/mobile (light), about/privacy/contact/404.
Not verified: Lighthouse/CWV, real phones/GPUs, Safari/Firefox (backdrop-filter and CSS 3D behaviour may differ), live Netlify.

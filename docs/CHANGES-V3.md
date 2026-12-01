# v3 — 3D scene upgrade

- js/scene.js replaced with "Scene v3": glass torus rings, rounded slabs, glass orbs and a dust field,
  lit with key light, specular highlight and accent rim. Same canvas (#sceneCanvas), same fallbacks.
- Objects are placed in the gutters and behind the hero photo so no 3D shape sits on top of body text.
- index.html loads js/scene.js?v=scene-v3 (cache-bust).
- Unchanged: content, CSP, _headers, forms, pages.

Not changed in this pass: About info cards have large empty areas on desktop; mobile and light theme
were not re-screenshotted.

## v4 — polish pass (css/polish.css, linked on every page)
- Mobile: no text below 12px for labels; touch targets at least 44px (buttons, filters, footer links, copy buttons).
- Smooth scrolling on phones: sticky header and photo tags no longer use live backdrop blur; header uses a solid background.
- 3D layer is a soft backdrop on phones (opacity .3) so it never sits behind text.
- Visible keyboard focus outlines; body text line-height 1.7 with a readable measure.
- Checked at 390px: no horizontal scroll, contact page layout clean.
- Not verified: frame-rate on real phones (headless test cannot measure it); the four project entries were kept as they are.

## v5 — colour and copy pass
- Accent palette changed from teal to the site's blue (premium.css was overriding the blue theme). Buttons, the skills sphere and the about-section glow now match.
- Phone entries use assets/icons/google-dialer.svg. This file is a stand-in; replace it with Google's official Dialer icon.
- Sitemap kept as one URL (https://saadsheikh.bond/); the other pages are sections of the one page.
- Removed em/en dashes from visible copy; reworded the goals paragraph and a few taglines in plainer language.

## v6 — hero name, skills motion, phone icon
- Hero name: dimensional extruded type with a slow 3D tilt (CSS only). Reduced-motion users get it still.
- Skills orbit: the rings sway instead of spinning continuously, the core breathes gently, tags float out of step.
- Phone icons restored to the original design in both places. The Google Dialer stand-in file was removed.

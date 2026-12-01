# Saad Sheikh Portfolio — redesign and security report v4

## Design and code changes
The supplied project already had a working dependency-free WebGL backdrop, multiple static pages, dark/light modes, responsive styling and accessibility fallbacks. The previous handoff did not make new source changes; this pass does.

`css/premium.css` now establishes a deep-blue observatory palette with teal lighting, while the light theme has a pale botanical tint with a dark teal accent. The WebGL sculpture remains the visual centerpiece. The portrait sits on a single dimensional frame; repetitive neon floor grids were removed, and content surfaces were made quieter and more opaque for legibility. Mobile and reduced-motion states remove the 3D tilt and backdrop blur. The core CSS layer is loaded last, and every page uses the `depth-v3` cache-busting query. No third-party library or new network dependency was introduced.

## Checks run in this pass
All 8 HTML pages checked for local links, fragments, image `srcset` paths, duplicate IDs and `target=_blank` rel safety: pass. All JavaScript files passed `node --check`. No inline `style` attributes were found, preserving the existing strict CSP. The ZIP archive passed `testzip()` integrity check.

Measured palette contrast samples: dark body text on dark background 17.06:1; light body text on light background 14.48:1; light muted text 6.39:1; light accent text 5.87:1; primary button white text 7.52:1. These are representative token pairs, not an exhaustive page-wide contrast audit.

## Remaining checks
No browser executable was available in the isolated workspace for screenshot or real viewport testing. Live Netlify redirects, CSP/header behavior, Netlify Forms delivery, Lighthouse/Core Web Vitals, assistive technology and real-device GPU performance still need deployment/manual verification.


## v4 update (30 Nov 2026)
- Re-enabled the already-authored CSS-3D ornaments across the home-page sections; the ultra-fine filaments and rings now drift gently, with off-screen pausing retained.
- Fixed the Skills globe stacking: its opaque, raised core now sits above all orbit rails so no ellipse can cross “SAAD / TECH UNIVERSE”; orbital paths move independently and tags retain depth.
- Added restrained dimensional hover on interactive cards and slowly moving orbit rings on secondary content pages. Mobile uses lower ornament opacity; `prefers-reduced-motion` disables the decorative animation.
- Security finding: `backup-original/` was an old source snapshot within the publish root and could be served as static content. Added Netlify 404 rules and omitted that backup folder from the delivery ZIP so it cannot be accidentally deployed.
- Hardened the generated repository/demo URL helper to accept HTTPS only. Checked CSP policy: same-origin scripts/styles/fonts/forms, `connect-src` allowlisted to GitHub API, no object/frame, `base-uri 'self'`, frame-ancestors none; HSTS and common hardening headers are configured in `_headers`.
- Remaining limitation: Netlify host must actually apply `_headers`/`_redirects`; security headers and form spam controls require live deployment verification. Browser-based screenshot/responsive tests were unavailable in the workspace, so no live visual or FPS claims are made.

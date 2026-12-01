# Update 1 Dec 2026 - layout, content and form fixes

Re-verified in Chromium at 1440, 1366 and 390 px (dark and light) with the production CSP applied: 0 console errors, 0 CSP violations, no horizontal overflow, no broken links or duplicate IDs on any page.

1. **Empty bands removed.** Sections had 120 px padding above and below plus a 55 px heading gap. Now a single rhythm (`clamp(56px, 7vw, 88px)`); the hero no longer forces a full-height empty strip under the portrait (`css/refine.css`, section 13).
2. **Hero portrait.** The cut-out ends at the waist and showed a hard edge over blank space. It now fades out with a CSS mask; the drop shadow moved to the wrapper so the mask cannot clip it into a box.
3. **Projects grid.** Four cards in a 3-column grid left an orphan card and an empty slot. Now 2x2 on desktop, 1 column on phones. Skill cards: an odd last card spans the row on phones.
4. **GitHub box.** Repository names and descriptions are cleaned (`-SHEIKH-WEATHER-` -> `SHEIKH WEATHER`, markdown markers and leading emoji removed), links must be `https://github.com/...`, and counters that are 0 (followers, following) are no longer shown.
5. **Contact form.** `action="thanks.html"` was force-redirected to `/thanks` by `_redirects` (301). A 301 turns a POST into a GET, which can drop the submission. The action is now `/thanks`.
6. `sitemap.xml` lists only `https://saadsheikh.bond/` (the one indexable page); `lastmod` updated.

# Saad Sheikh Portfolio – Audit & Update Report (30 Nov 2026)

Source audited: `Saad-Sheikh-Portfolio-3D-Final (2).zip` (all HTML/CSS/JS/config/PDF files read; original kept as backup).

## Issues found and fixed

### High
1. **CSP broke the skill/goal bars in production.** `js/immersive.js` injected `style="…"` via `innerHTML`; the site's own CSP (`style-src 'self'`) blocks that (12 console violations). These bars also showed invented skill levels (72 %, 55 %, 85 %…) and fake goal progress. **Removed** (verified 0 CSP violations afterwards).
2. **Privacy Policy claimed a service worker gives offline use.** `sw.js` is only a cache-clearing kill switch, so the claim was false. Policy corrected; added the undisclosed `saad-intro` session-storage item; dates updated.
3. **CV claimed "offline support through a service worker"** (false) and had a two-column layout that extracts out of order, a broken bullet glyph `(cid:127)` and empty metadata. CV rebuilt as a one-page, single-column, text-extractable PDF with title/author/subject/keywords/language set. All other facts kept word for word.
4. **Table-of-contents links in Privacy Policy and Terms were broken** (`index.html#section` → 22 dead anchors). Fixed.
5. **Honeypot showed a fake "message sent" success.** Now shows a neutral "not sent" message; success is shown only after Netlify returns HTTP 2xx.
6. **404 page lost its styling on nested URLs** (relative CSS/JS paths) and its "Back to Home" link pointed to itself. Fixed with root-relative paths.

### Medium
7. Brand/logo links on sub-pages had empty `href=""` → now go to the home page.
8. `about.html` used root-relative `srcset` mixed with relative `src` (broke images on GitHub Pages). Made relative.
9. No separate security-disclosure page; `security.txt` pointed to the Terms. Added `/security-policy`, linked it from the footer, Terms, Privacy and `security.txt`; (NOT in the sitemap: see final phase below).
10. Deployment docs contradicted each other (README said offline PWA; GitHub-Pages note said project-relative links). Rewrote `README-DEPLOY.txt`; internal notes are blocked from public access via `_redirects` (`/docs/*`, `/GITHUB-PAGES-DEPLOY.txt`).
11. Footer / CV / contact links were 15–21 px high → now ≥ 32–44 px (WCAG 2.2 target size). Inline links inside sentences are exempt.
12. `sitemap.xml` lastmod refreshed (later reduced to the single owner-approved URL).

### Low / noted
- `sw.js` kill switch is still shipped on purpose (cleans old caches); delete in a few weeks.
- Dead CSS for the removed bars remains in `css/immersive.css` (harmless).
- Context-loss recovery reloads the page (simple and safe).

## Design / architecture decisions
- **No Three.js migration.** The existing dependency-free WebGL scene (one shared canvas, quality tiers, reduced-motion/Save-Data/no-WebGL fallbacks, pause when hidden) already meets the brief; Three.js would add ~600 KB and require loosening the strict CSP. No fake GLB asset was added.
- Depth testing is intentionally off: the scene is a transparent, additive decorative backdrop drawn back-to-front and never overlaps readable content.
- No invented content: no testimonials, metrics, client logos or skill percentages. Hidden "Achievements/Testimonials" sections stay empty until real data exists.
- Netlify stays the primary host (forms + headers). GitHub Pages is a limited backup preview.

## Tests actually run (Chromium via Playwright, local server applying the real `_headers` CSP)
| Test | Result |
|---|---|
| JS syntax check (all files) | pass |
| Internal link/anchor check, all pages | pass (only false positives from `srcset`) |
| CSP violations, 5 pages incl. scrolling | **12 before → 0 after** |
| Horizontal overflow at 320/375/390/768/1024/1366/1920 px | none |
| Contact form: success, HTTP 500, timeout (12 s), honeypot, invalid email | all behave correctly; no false success |
| Reduced motion | loader hidden, no errors |
| WebGL unavailable | fallback class set, canvas removed, content visible, no errors |
| Keyboard: skip link first Tab, visible 2 px outline; Ctrl+K menu; Esc closes modal | pass |
| Project modal: real Demo/GitHub URLs per project | pass |
| Theme toggle dark ↔ light | pass |
| Headings: one `<h1>`, no images without `alt` | pass |
| Deep 404 URL renders styled page | pass |

## NOT tested (not possible here)
- Real Netlify deployment: live security headers/HSTS, Forms submission, spam filtering, redirects, HTTPS.
- GitHub API box and the live project demo/GitHub links (no internet in the sandbox) – open each link once yourself.
- Lighthouse/PageSpeed, real-device mobile GPU performance, FPS numbers, screen readers, automated axe scan, social-preview rendering.
- Contrast ratios were not measured.

## Needs your decision / confirmation
1. CV "JavaScript Practice Projects" (Calculator, To-do list, Expense tracker, Weather app, Simple game): the site publishes only Calculator, Weather, QR Studio and My Website. Confirm the list is true or edit it.
2. Security policy says reports are acknowledged "within about a week" – confirm you can keep that.
3. Phone number remains public (as you decided earlier).
4. Not legal advice: have the Privacy Policy/Terms reviewed by a qualified person if you need legal certainty.

## Manual QA checklist
- [ ] Deploy, open every page on phone + desktop
- [ ] Send a real contact message; confirm it appears in Netlify Forms and (if set) email
- [ ] Check headers on securityheaders.com; confirm no CSP errors in DevTools console
- [ ] Open each project's Demo and GitHub link; open the CV download
- [ ] Test saadsheikh.netlify.app and www redirect to saadsheikh.bond
- [ ] Run Lighthouse (mobile) and record the scores


---
# Final refinement phase (30 Nov 2026)

## Changed
- **sitemap.xml**: back to the single owner-approved URL `https://saadsheikh.bond/`. The previous phase had added `/security-policy`, which broke the "one URL only" decision. `robots.txt` and all indexing rules untouched.
- **js/scene.js** (animation engine rewritten, same look):
  - all smoothing is now `alpha = 1 - exp(-k*dt)` (scroll k=5, pointer k=3, theme k=5, entrance k=1.8), dt in seconds, clamped to 0.1 s; animation clock accumulates dt so tab-switching never jumps;
  - new entrance transition (fade + scale-up of hero solid and rings); rings/scroll already fade the hero out on scroll;
  - solids are sorted back-to-front (alpha-blended scene, so painter's order replaces a depth buffer; depth buffer deliberately left off to save GPU memory);
  - uniform/attribute locations cached instead of looked up per draw call; shaders deleted after linking;
  - context loss: drawing stops, CSS fallback shows, and on `webglcontextrestored` all GPU resources are rebuilt in place (no page reload); if not restored within 4 s the CSS background stays;
  - `pagehide` removes every listener (single AbortController), disconnects the MutationObserver and deletes buffers/programs;
  - reduced-motion is also honoured if the setting changes while the page is open; mobile URL-bar resizes no longer reallocate the canvas;
  - pointer leaving the window eases the camera back to centre.
- **assets/cv/Saad-Sheikh-CV.pdf**: re-exported as a tagged PDF (H1/H2/H3, lists, document language, title shown in the viewer), Inter embedded, A4, one page, text extracts in reading order. Wording is identical to the previous CV.
- **privacy-policy.html**: the "kept up to 12 months, then deleted" claim implied an automatic process that does not exist. It now says there is no automatic deletion, deletion is manual (aim: ~12 months), and that Netlify/messaging providers may hold their own copies.

## Not changed (and why)
- Contact form, `_headers`/CSP, security.txt, security-policy wording, HTML pages: re-tested for errors only (below); I found nothing that required edits. No Three.js/GLB was added: no model asset exists in the project and adding one would need a CSP/loader change and extra weight.

## Tests run in this sandbox (Chromium/Playwright, software WebGL, local http.server, NO Netlify headers applied)
| Test | Result |
|---|---|
| `node --check` on all JS | pass |
| 8 HTML pages x 5 viewports (320, 375, 768, 1366, 1920): console errors, horizontal overflow | pass (only failures were GitHub API calls, no internet here) |
| WebGL on, context lost then restored | pass: fallback shown, scene resumed, no reload, no errors |
| WebGL unavailable | pass: `no-webgl` set, canvas removed, no errors |
| Reduced motion | pass: static frame, loader hidden |
| `pagehide` cleanup, then pointer/scroll | pass, no errors |
| sitemap validity / URL count | well-formed, 1 URL |
| CV: pdfinfo / pdffonts / tag tree | A4, 1 page, Tagged yes, fonts embedded, Lang set |

## NOT tested
Lighthouse, real FPS (software GL gave ~11 rAF/s, which says nothing about real GPUs), real phones, screen readers, axe, contrast ratios, PDF/UA validator (veraPDF), live Netlify headers/forms/redirects, external links, social preview rendering. Light theme and keyboard paths were not re-run after this phase (those files were not modified).

## Needs the owner
1. CV "JavaScript Practice Projects" (To-do list, Expense tracker, Simple game) are unconfirmed on the site: confirm or remove.
2. Personal data is public by your earlier decision: Gmail address and phone number in the CV, `security.txt` and noscript block. Safer option for you to approve: a dedicated address for the site/security reports, and the contact form / Telegram as the main route; keep the phone out of the CV and security.txt.
3. Security policy promises acknowledgement "within about a week": keep only if realistic.
4. Privacy policy deletion routine: you must actually do it by hand (Netlify Forms inbox, email, apps). Not legal advice.
5. Re-check CSP on the live site after deploying (WebGL, fonts, images) and run Lighthouse on mobile.


---
# Third pass (30 Nov 2026): privacy and content cleanup
- Verified: sitemap.xml has exactly one URL (https://saadsheikh.bond/), valid XML, lastmod 2026-11-30 (the date it was last edited).
- Fixed, not independently verified on the live site: personal phone, Gmail address and Telegram removed from the CV, security.txt and Security Policy; reports now go through the Contact page. Privacy Policy no longer points to Telegram as a privacy contact.
- Fixed: CV project claims limited to what the site publishes (Calculator, Weather, QR Studio); To-do list, Expense tracker and Simple game removed because they could not be verified.
- Changed: security-policy.html is now noindex,follow, matching About/Contact/Privacy/Terms. It is not in the sitemap.
- Still public by design: email/phone/WhatsApp/Messenger buttons on the home and Contact pages (revealed by script) and the no-JavaScript fallback. Replace them with a dedicated professional address when you have one.
- Tested again: internal links, duplicate ids, rel=noopener on external links (pass); page/viewport/WebGL tests repeated (see below).
- NOT tested: Firefox, Safari/WebKit and Edge (only Chromium is installed here), Lighthouse, axe, HTML validator, live Netlify headers/forms, contrast, screen readers. Core Web Vitals were not measured.


---
# Final pass (30 Nov 2026): accessibility measurements and fixes
Verified by measurement in Chromium (computed colours, WCAG ratios):
- **Fixed:** light-theme body links on Privacy/Terms/Security/About/Contact were pale blue (about 2.0:1). Now #0b4fc4 on the page background (above 4.5:1).
- **Fixed:** light-theme accent text (skill group titles, hero chips, eyebrows) was #69b5ff (about 2:1). Now #0b57c9 (6.1-6.5:1).
- **Fixed:** light-theme primary buttons (white on #4f91ff, about 3:1). Now white on #2563eb to #1d4ed8 (5.2-6.7:1).
- **Fixed:** skip link (3.5:1) is now white on #0a4bb8.
- **Passed:** first 25 Tab stops on the home page all show a visible focus indicator; CLS measured 0.00004 on a 390px viewport (local, no network).
- **Measured but indicative only:** LCP about 4.5-4.8 s locally with software WebGL and no GPU. This is NOT a real-user figure and says nothing about the live site; measure with Lighthouse/PageSpeed after deploy.
- **Open (manual review):** the large gradient "SHEIKH" headline in the light theme (light-cyan end of the gradient is below 3:1); my script cannot score gradient text/backgrounds precisely. A dark-theme chip "Me" was flagged and not investigated.
- **Not possible here (no internet):** Lighthouse, axe-core, W3C validator, live header test, Firefox/Safari/Edge. The brief asks for them; they remain NOT TESTED.


---
# Follow-up (30 Nov 2026)
- **Fixed and measured:** light-theme gradient headline ("SHEIKH", section headings): stops now 6.3 / 5.0 / 6.4 : 1 on the page background (were light cyan/lavender below 3:1).
- **Re-checked, no change needed:** dark-theme "Me" heading gradient measures 8.5 / 5.2 / 7.1 : 1 on the dark background; the earlier flag came from my script's simplified background lookup.
- **Contact details:** the home and Contact pages still offer email, phone, WhatsApp and Messenger buttons (revealed by script) and the no-JavaScript fallback. That is the owner's decision; removing them would leave only the contact form. If you want that, remove the `data-contact` buttons and the `<noscript>` contact lines and update the Privacy Policy section 2 table. Consider discussing public contact details with a parent or guardian if that applies to you.
- **Still not verifiable here:** live Netlify headers, form delivery, redirects, Lighthouse score, real-device GPU performance. Run these after deploying.

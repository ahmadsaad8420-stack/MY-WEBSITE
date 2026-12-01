SAAD SHEIKH PORTFOLIO - DEPLOYMENT NOTES
========================================

Static site: plain HTML, CSS and JavaScript. No build step, no npm packages, no
third-party scripts. Primary host: Netlify, primary domain https://saadsheikh.bond

DEPLOY (Netlify)
1. Create a Netlify site from this folder or its Git repo. Build command: empty. Publish directory: "."
2. Add saadsheikh.bond as the primary domain and enable HTTPS (DNS must be verified).
   _redirects then sends saadsheikh.netlify.app and www.saadsheikh.bond to https://saadsheikh.bond/.
3. Site settings > Forms: make sure form detection is on. The form is named "contact".
   Configure an email notification if you want messages forwarded to your inbox.
4. After deploying, send one real test message and check it appears in the Forms panel.
5. Test the headers (for example with securityheaders.com or browser DevTools > Network) after every change to _headers.

FILES THAT ARE NETLIFY-SPECIFIC
netlify.toml, _headers (security headers + CSP + caching), _redirects (domain redirects, clean URLs).
Other hosts ignore them and need equivalent configuration.

CONTACT FORM
Netlify Forms. index.html posts with fetch() to "/" and shows success only when Netlify answers with HTTP 2xx.
contact.html uses a normal form POST and redirects to /thanks. Spam protection: honeypot field "bot-field" plus
Netlify's own spam filtering. Netlify does not offer custom rate-limiting on Forms; the 30-second client cooldown
is a convenience only. If spam becomes a problem, enable reCAPTCHA in Netlify Forms settings (this needs a CSP change).
The form does not work on GitHub Pages or a local server (the page then falls back to opening the visitor's email app).

3D SCENE (js/scene.js)
One shared, dependency-free WebGL 1 canvas behind the whole page. It was deliberately NOT migrated to Three.js:
the scene is decorative (low-poly solids, rings, particles), a library would add ~600 KB and the existing strict CSP
(script-src 'self') works unchanged. Quality tiers full / lite / mobile are at the top of the file (Q = {...}).
Fallbacks: no WebGL, Save-Data, or context loss -> CSS gradient background (html.no-webgl);
prefers-reduced-motion -> one static frame. The scene pauses when the tab is hidden.

SERVICE WORKER / PWA
sw.js is a "kill switch" that removes any caches left by older versions of the site. The site does NOT install a
service worker and has NO offline mode. manifest.json only provides name, colours and icons. Keep sw.js for a few
more weeks, then delete it (also remove its /sw.js rule in _headers).

CUSTOM DOMAIN CHANGE
Canonical URLs, Open Graph tags, sitemap.xml, robots.txt, security.txt and _redirects all use https://saadsheikh.bond.
Replace it in all of them if the domain changes.

GITHUB PAGES (secondary, optional)
Internal links are relative, so the pages open from https://ahmadsaad8420-stack.github.io/MY-WEBSITE/ .
Limits: no security headers/CSP, no clean URLs (about.html instead of /about), no working contact form, no redirects.
Canonical and social-preview URLs still point to saadsheikh.bond. Use it only as a backup preview.

LOCAL PREVIEW
python3 -m http.server 8000  then open http://localhost:8000  (index.html and sub-pages work; /about style URLs need Netlify).

BEFORE SHARING
- Confirm the CV, phone number and email are meant to be public.
- Confirm the CV lists only projects that are published on the site (Calculator, Weather, QR Studio) and add others only when they are real.
- See docs/AUDIT-REPORT.md for findings, tests run and known limitations.

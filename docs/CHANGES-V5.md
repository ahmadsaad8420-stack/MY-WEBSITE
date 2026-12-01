# Changes V5 (final fixes)

- css/final-fixes.css (new, loaded last on every page): bright azure-to-cyan glossy primary buttons and the active "All" filter; frosted-glass icon tiles with a vivid blue glyph (About, skills, services, Journey markers); contact icons keep each app's own colour (WhatsApp green, Telegram blue, Email red, Phone green, Messenger logo).
- Hero: "Open to internship opportunities" badge replaced with "Hi, I'm". The duplicate "Hello" bubble on the photo was removed.
- assets/images/saad-sheikh-logo-dark.png: same logo shape, "SAAD" recoloured to bright white-blue and SHEIKH brightened, for dark mode. index.html uses ?v=2 to bypass old caches.
- GitHub box: shows up to 6 of the newest public non-fork repos (was 4). Cache key is now saad-gh-cache-v2; privacy-policy.html updated to match.
- Consistency: page title, og/twitter titles, manifest name and loader text now all say "Front-End Developer in Training"; about.html description says Electrical Engineering; contact reply-time wording matches on index and contact pages.
- Projects: any public, non-fork GitHub repo that is not already in js/projects.js is added automatically as a card (up to 12), with its description, language and GitHub Pages / homepage link. The Projects intro line updates its count. Curated cards in js/projects.js stay first.

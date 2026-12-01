# V4 changes

- Theme switch: View Transitions cross-fade (js/script.js `switchTheme`), no more per-element transitions.
- Animations run only for on-screen sections (js/premium.js + css/refine.css section 10); costly decorative loops removed.
- WebGL scene (js/scene.js): canvas now in front of the page, glassier material, two-pass faces (no saw-tooth edges), stray slab and grey slabs removed, DPR cap 1.5.
- Hero name: 3D glass effect (`.glass-name` / `.gl` in css/refine.css); highlight follows the pointer (js/immersive.js).
- Skills: real 3D tag globe (js/orbit.js).
- Colours: lighter blues through tokens at the top of css/refine.css.
- Copy and structure: no eyebrow labels, no accent-word headings, no fake numbering, sentence-case labels. Edit the text freely in index.html.
- css/refine.css is the last stylesheet; change look-and-feel there first.

"use strict";
/*
  Scene v3 — luminous architectural 3D. One shared WebGL canvas, dependency-free (WebGL 1), CSP-safe.
  Forms: a glass torus pair, floating rounded slabs, glass orbs and a dust field. Lighting: key light,
  Blinn specular and a Fresnel rim in the accent colour. Motion is scroll-driven camera travel plus gentle
  pointer parallax; idle drift is slow and stops entirely for reduced-motion users.
  Lifecycle: WebGL detection, Save-Data bypass, tab-hidden pause, DPR cap by device, context-loss recovery,
  full cleanup on pagehide, CSS fallback via html.no-webgl.
*/
(() => {
  const root = document.documentElement;
  const canvas = document.getElementById("sceneCanvas");
  if (!canvas) return;
  const fail = () => { root.classList.add("no-webgl"); root.classList.remove("webgl-on"); canvas.remove(); };

  let gl = null;
  try { gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); } catch { gl = null; }
  if (!gl) return fail();
  if (navigator.connection && navigator.connection.saveData) return fail();

  const mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = mqReduce.matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const DPR_CAP = small || coarse ? 1.25 : 1.5;
  const FPS_BUDGET = small || coarse ? 1000 / 30 : 1000 / 60;

  const ac = new AbortController();
  const on = (t, type, fn, o) => t.addEventListener(type, fn, { ...o, signal: ac.signal });

  /* ---------- tiny vector / matrix kit (column-major) ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  };
  const persp = (fov, asp, n, f) => {
    const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
  };
  const lookAt = (e, c, u) => {
    const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  };
  const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const RX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const RY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };

  /* ---------- shaders ---------- */
  const VS_MESH = `
    attribute vec3 aPos; attribute vec3 aNor;
    uniform mat4 uVP; uniform mat4 uM;
    varying vec3 vW; varying vec3 vN;
    void main(){ vec4 w = uM * vec4(aPos, 1.0); vW = w.xyz; vN = mat3(uM) * aNor; gl_Position = uVP * w; }`;
  const FS_MESH = `
    precision mediump float;
    uniform vec3 uEye; uniform vec3 uLight; uniform vec3 uC; uniform float uA; uniform float uRim; uniform float uSpec;
    varying vec3 vW; varying vec3 vN;
    void main(){
      vec3 n = normalize(vN); vec3 v = normalize(uEye - vW); vec3 l = normalize(uLight);
      float d = max(dot(n, l), 0.0);
      float ndv = max(dot(n, v), 0.0);
      float fres = pow(1.0 - ndv, 2.2);
      // soft studio environment: bright sky above, tinted body below
      vec3 r = reflect(-v, n);
      float sky = smoothstep(-0.35, 0.9, r.y);
      vec3 env = mix(uC * 0.62, vec3(1.0), sky * 0.78);
      float s = pow(max(dot(n, normalize(l + v)), 0.0), 70.0) * uSpec;
      vec3 col = env * (0.62 + 0.38 * d) + vec3(s) + uC * fres * uRim * 0.8;
      // glass: clearer in the middle, denser at the edges
      float a = uA * (0.38 + 0.62 * clamp(fres * 1.6 + s, 0.0, 1.0));
      gl_FragColor = vec4(col * a, a);
    }`;
  const VS_DUST = `
    attribute vec3 aP; uniform mat4 uVP; uniform float uPS;
    void main(){ gl_Position = uVP * vec4(aP, 1.0); gl_PointSize = uPS / max(gl_Position.w, 0.1); }`;
  const FS_DUST = `
    precision mediump float; uniform vec3 uC; uniform float uA;
    void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(uC * a * uA, a * uA); }`;

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = (vs, fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };

  /* ---------- geometry ---------- */
  const upload = (pos, nor, idx) => {
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nor), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vb, nb, ib, n: idx.length };
  };
  const torus = (R, r, U, V) => {
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
      const th = i / U * Math.PI * 2, ph = j / V * Math.PI * 2;
      const cx = Math.cos(th), sx = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
      pos.push((R + r * cp) * cx, (R + r * cp) * sx, r * sp);
      nor.push(cp * cx, cp * sx, sp);
    }
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j, b = a + V + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return upload(pos, nor, idx);
  };
  const sphere = (r, U, V) => {
    const pos = [], nor = [], idx = [];
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
      const th = i / U * Math.PI * 2, ph = j / V * Math.PI;
      const x = Math.cos(th) * Math.sin(ph), y = Math.cos(ph), z = Math.sin(th) * Math.sin(ph);
      pos.push(x * r, y * r, z * r); nor.push(x, y, z);
    }
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j, b = a + V + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return upload(pos, nor, idx);
  };
  const slab = (w, h, d) => {
    // box with flat normals: 6 faces x 4 verts; every face corner is built from the axis half-sizes
    const H = [w / 2, h / 2, d / 2];
    const axis = a => (a[0] ? 0 : a[1] ? 1 : 2);
    const faces = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]],
      [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    ];
    const pos = [], nor = [], idx = [];
    faces.forEach(([n, u, v], f) => {
      const hn = H[axis(n)], hu = H[axis(u)], hv = H[axis(v)];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        pos.push(n[0] * hn + u[0] * su * hu + v[0] * sv * hv,
                 n[1] * hn + u[1] * su * hu + v[1] * sv * hv,
                 n[2] * hn + u[2] * su * hu + v[2] * sv * hv);
        nor.push(n[0], n[1], n[2]);
      }
      const o = f * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    return upload(pos, nor, idx);
  };

  /* ---------- build ---------- */
  let R = null;
  const build = () => {
    try {
      const meshProg = program(VS_MESH, FS_MESH);
      const dustProg = program(VS_DUST, FS_DUST);
      const dustPos = [];
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 260; i++) dustPos.push((rnd() - 0.5) * 22, (rnd() - 0.5) * 12, -rnd() * 60 + 6);
      const dust = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dust); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dustPos), gl.STATIC_DRAW);
      const quality = small || coarse ? 10 : 18;
      const objects = [
        // glass torus rings, flanking the content in the gutters
        { g: torus(1.2, 0.12, quality * 3, quality), at: [5.5, 0.4, -3], ax: 1.15, ay: 0.2, k: [0.12, 0.08], c: [0.36, 0.58, 1.0], a: 0.95, rim: 1.0, spec: 1.0 },
        { g: torus(0.9, 0.07, quality * 3, quality), at: [6.8, -1.4, -12], ax: 0.5, ay: 1.1, k: [-0.1, 0.12], c: [0.45, 0.66, 1.0], a: 0.8, rim: 0.8, spec: 0.8 },
        { g: torus(2.1, 0.09, quality * 3, quality), at: [5.4, -2.6, -18], ax: 1.4, ay: -0.4, k: [0.07, -0.05], c: [0.3, 0.5, 0.95], a: 0.6, rim: 0.7, spec: 0.6 },
        // floating rounded slabs (brushed graphite and glass)
        { g: slab(2.2, 0.16, 1.2), at: [7.4, 1.8, -9], ax: 0.3, ay: 0.7, k: [0.05, 0.1], c: [0.5, 0.7, 1.0], a: 0.7, rim: 0.9, spec: 1.0 },
        { g: slab(1.4, 0.14, 1.4), at: [6.2, -1.6, -8], ax: -0.5, ay: 0.4, k: [0.08, -0.06], c: [0.36, 0.56, 1.0], a: 0.55, rim: 1.1, spec: 0.7 },
        { g: slab(1.8, 0.12, 0.9), at: [6.6, 2.8, -22], ax: 0.6, ay: -0.2, k: [-0.06, 0.05], c: [0.5, 0.7, 1.0], a: 0.6, rim: 0.9, spec: 1.0 },
        // glass orbs
        { g: sphere(0.55, quality * 2, quality * 2), at: [6.6, -3.2, -6], ax: 0, ay: 0, k: [0.0, 0.0], c: [0.4, 0.62, 1.0], a: 0.5, rim: 1.4, spec: 1.2 },
        { g: sphere(0.32, quality * 2, quality * 2), at: [7.2, 3.0, -14], ax: 0, ay: 0, k: [0.0, 0.0], c: [0.6, 0.72, 1.0], a: 0.6, rim: 1.2, spec: 1.2 },
      ];

      return {
        meshProg, dustProg, dust, dustN: dustPos.length / 3, objects,
        uVP: { mesh: gl.getUniformLocation(meshProg, "uVP"), M: gl.getUniformLocation(meshProg, "uM"), eye: gl.getUniformLocation(meshProg, "uEye"), light: gl.getUniformLocation(meshProg, "uLight"), c: gl.getUniformLocation(meshProg, "uC"), a: gl.getUniformLocation(meshProg, "uA"), rim: gl.getUniformLocation(meshProg, "uRim"), spec: gl.getUniformLocation(meshProg, "uSpec") },
        dVP: gl.getUniformLocation(dustProg, "uVP"), dPS: gl.getUniformLocation(dustProg, "uPS"), dC: gl.getUniformLocation(dustProg, "uC"), dA: gl.getUniformLocation(dustProg, "uA"),
      };
    } catch (err) {
      console.warn("Scene v3 disabled:", err);
      return null;
    }
  };

  /* ---------- state ---------- */
  let W = 0, H = 0, progress = 0, camZ = 6, camZCur = 6, tmx = 0, tmy = 0, cmx = 0, cmy = 0;
  let t = 0, lastTs = 0, raf = 0, running = false, lost = false, restoreTimer = 0, resizeTimer = 0;
  const readScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    progress = Math.min(1, Math.max(0, scrollY / max));
    camZ = 6 - progress * 26;
  };
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, DPR_CAP);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (!W || w !== W || (coarse ? Math.abs(h - H) > Math.max(160, H * 0.18) : h !== H))) { W = canvas.width = w; H = canvas.height = h; } /* small height changes (phone address bar, menu open/close) must not clear the canvas: that made the screen blink */
  };

  const draw = () => {
    if (!R || !W) return;
    const light = root.getAttribute("data-theme") === "light";
    const dA = light ? 0.55 : 1;
    const asp = W / H;
    const spread = Math.min(1, asp / 1.6); // narrow screens pull the objects toward the centre line so they stay visible
    const eye = [cmx * 0.6, cmy * 0.4, camZCur];
    const view = lookAt(eye, [cmx * 0.3, cmy * 0.2, camZCur - 9], [0, 1, 0]);
    const proj = persp(40 * Math.PI / 180, asp, 0.1, 80);
    const VP = mul(proj, view);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // meshes
    gl.useProgram(R.meshProg);
    gl.uniformMatrix4fv(R.uVP.mesh, false, VP);
    gl.uniform3f(R.uVP.eye, eye[0], eye[1], eye[2]);
    gl.uniform3f(R.uVP.light, 0.4, 0.8, 0.5);
    const pos = gl.getAttribLocation(R.meshProg, "aPos"), nor = gl.getAttribLocation(R.meshProg, "aNor");
    for (const o of R.objects) {
      const drift = reduced ? 0 : t;
      const M = mul(T(o.at[0] * spread + cmx * 0.25, o.at[1] + Math.sin(drift * 0.4 + o.at[0]) * 0.18 + cmy * 0.15, o.at[2]),
                    mul(RX(o.ax + Math.sin(drift * o.k[0] + 1) * 0.4), RY(o.ay + drift * o.k[1])));
      gl.uniformMatrix4fv(R.uVP.M, false, M);
      gl.uniform3f(R.uVP.c, o.c[0] * (light ? 0.85 : 1), o.c[1] * (light ? 0.85 : 1), o.c[2] * (light ? 0.9 : 1));
      gl.uniform1f(R.uVP.a, o.a * dA); gl.uniform1f(R.uVP.rim, o.rim); gl.uniform1f(R.uVP.spec, o.spec);
      gl.bindBuffer(gl.ARRAY_BUFFER, o.g.vb); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, o.g.nb); gl.enableVertexAttribArray(nor); gl.vertexAttribPointer(nor, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.g.ib);
      gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, o.g.n, gl.UNSIGNED_SHORT, 0); // inner wall
      gl.cullFace(gl.BACK);  gl.drawElements(gl.TRIANGLES, o.g.n, gl.UNSIGNED_SHORT, 0); // outer wall
    }

    // dust
    gl.depthMask(false);
    gl.useProgram(R.dustProg);
    gl.uniformMatrix4fv(R.dVP, false, VP);
    gl.uniform1f(R.dPS, 5.0 * (W / 1000) + 2);
    gl.uniform3f(R.dC, light ? 0.2 : 0.55, light ? 0.4 : 0.7, 1.0);
    gl.uniform1f(R.dA, (light ? 0.5 : 0.85));
    const dp = gl.getAttribLocation(R.dustProg, "aP");
    gl.bindBuffer(gl.ARRAY_BUFFER, R.dust); gl.enableVertexAttribArray(dp); gl.vertexAttribPointer(dp, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, R.dustN);
    gl.depthMask(true);
  };

  const step = dt => {
    t += dt;
    camZCur += (camZ - camZCur) * (1 - Math.exp(-6 * dt));
    cmx += (tmx - cmx) * (1 - Math.exp(-3 * dt));
    cmy += (tmy - cmy) * (1 - Math.exp(-3 * dt));
  };

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!lastTs) { lastTs = now; return; }
    const el = now - lastTs;
    if (el < FPS_BUDGET - 1) return;
    lastTs = now;
    step(Math.min(el / 1000, 0.1));
    draw();
  }
  const start = () => { if (running || reduced || document.hidden || lost || !R) return; running = true; lastTs = 0; raf = requestAnimationFrame(frame); };
  const stop = () => { running = false; cancelAnimationFrame(raf); raf = 0; };
  const drawStill = () => { if (!R) return; step(0); draw(); };
  const freeGpu = () => {
    if (!R) return;
    try {
      gl.deleteProgram(R.meshProg); gl.deleteProgram(R.dustProg); gl.deleteBuffer(R.dust);
      R.objects.forEach(o => { gl.deleteBuffer(o.g.vb); gl.deleteBuffer(o.g.nb); gl.deleteBuffer(o.g.ib); });
    } catch { /* context may already be lost */ }
    R = null;
  };
  function dispose() { stop(); clearTimeout(resizeTimer); clearTimeout(restoreTimer); ac.abort(); freeGpu(); }

  if (!coarse) {
    on(window, "pointermove", e => { if (reduced) return; tmx = (e.clientX / innerWidth - 0.5) * 2; tmy = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    on(document.documentElement, "pointerleave", () => { tmx = 0; tmy = 0; });
  }
  on(document, "visibilitychange", () => { document.hidden ? stop() : start(); });
  on(window, "scroll", () => { readScroll(); if (!running) drawStill(); }, { passive: true });
  on(window, "resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { resize(); readScroll(); if (!running) drawStill(); }, 120); }, { passive: true });
  on(window, "pagehide", dispose);
  on(mqReduce, "change", e => { reduced = e.matches; if (reduced) { stop(); tmx = tmy = 0; drawStill(); } else start(); });
  on(canvas, "webglcontextlost", e => {
    e.preventDefault(); lost = true; stop(); R = null; root.classList.add("no-webgl");
    clearTimeout(restoreTimer); restoreTimer = setTimeout(() => { if (lost) { dispose(); canvas.remove(); } }, 4000);
  });
  on(canvas, "webglcontextrestored", () => {
    clearTimeout(restoreTimer); R = build(); if (!R) { dispose(); return fail(); }
    lost = false; W = 0; resize(); readScroll(); root.classList.remove("no-webgl");
    if (reduced) drawStill(); else start();
  });

  /* Start the 3D scene after the page has loaded, so the first paint and the hero image are not delayed (better mobile speed score). */
  const init = () => {
    new MutationObserver(() => { if (!running) drawStill(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    R = build();
    if (!R) return fail();
    resize(); readScroll(); camZCur = camZ; root.classList.add("webgl-on");
    if (reduced) drawStill(); else { draw(); start(); }
  };
  const later = () => ("requestIdleCallback" in window ? requestIdleCallback(init, { timeout: 1500 }) : setTimeout(init, 200));
  const phone = coarse || matchMedia("(max-width: 820px)").matches; /* only phones wait; desktop starts at once as before */
  if (!phone) init();
  else if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
})();

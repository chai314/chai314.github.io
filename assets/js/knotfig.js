/* fig. 2 on the home page: the trefoil as a real three-dimensional tube.
   A click makes one crossing's under-strand rise up through its over-strand, which then sinks,
   so the two trade places and the knot comes undone; a second click passes them back.
   Drawn with WebGL2 as an inked tube with real depth, so the strands truly cut through each other:
   a glowing seam marks where one tube enters the other, and the buried part shows through as an
   x-ray outline. Without WebGL2 the flat drawing in site.js stays. */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CFG = {
    pass: 1750,      // ms for one crossing pass, camera tilt included
    tilt: 0.5,       // radians the camera leans in to look at the crossing from the side
    sigma: 0.21,     // width of the lift along the curve, in curve parameter
    zLift: 1.45,     // depth exaggeration, so over and under are far enough apart to read
    radius: 0.066,   // tube radius, in units where the knot spans about 1.64
    halo: 0.112      // paper sleeve radius: the gap that makes a crossing read as a crossing
  };

  /* ------------------------------------------------------------------ */
  /* Geometry                                                            */
  /* ------------------------------------------------------------------ */
  function rawP(t) { return [Math.sin(t) + 2 * Math.sin(2 * t), -(Math.cos(t) - 2 * Math.cos(2 * t)), -Math.sin(3 * t)]; }
  function wrap(d) { d = (d + Math.PI) % TAU; if (d < 0) d += TAU; return d - Math.PI; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function makeKnot() {
    var S = 720, raw = [], i, j;
    for (i = 0; i < S; i++) raw.push(rawP(i / S * TAU));
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    raw.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var sc = 1.64 / Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var place = function (p) { return [(p[0] - cx) * sc, (p[1] - cy) * sc, p[2] * sc * CFG.zLift]; };
    var pts = raw.map(place), xs = [];
    // the crossings of the shadow: which pair of parameters lands on the same point
    for (i = 0; i < S; i++) for (j = i + 2; j < S; j++) {
      if (i === 0 && j === S - 1) continue;
      var A = pts[i], B = pts[(i + 1) % S], P = pts[j], Q = pts[(j + 1) % S];
      var den = (B[0] - A[0]) * (Q[1] - P[1]) - (B[1] - A[1]) * (Q[0] - P[0]);
      if (Math.abs(den) < 1e-12) continue;
      var u = ((P[0] - A[0]) * (Q[1] - P[1]) - (P[1] - A[1]) * (Q[0] - P[0])) / den;
      var v = ((P[0] - A[0]) * (B[1] - A[1]) - (P[1] - A[1]) * (B[0] - A[0])) / den;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      var ti = (i + u) / S * TAU, tj = (j + v) / S * TAU, zi = A[2] + (B[2] - A[2]) * u, zj = P[2] + (Q[2] - P[2]) * v;
      var lo = zi < zj;
      xs.push({ tU: lo ? ti : tj, tO: lo ? tj : ti, zU: Math.min(zi, zj), zO: Math.max(zi, zj), x: A[0] + (B[0] - A[0]) * u, y: A[1] + (B[1] - A[1]) * u });
    }
    return { place: place, crossings: xs };
  }

  function lift(t, t0) { var d = wrap(t - t0) / CFG.sigma; return Math.exp(-d * d); }

  /* The curve with crossing st.c part way through its pass: the original under-strand raised by
     kU of the gap, the original over-strand lowered by kO of it. At 1 and 1 they have swapped. */
  function point(K, t, st) {
    var p = K.place(rawP(t));
    if (st && st.c != null) {
      var x = K.crossings[st.c], D = x.zO - x.zU;
      p[2] += D * (st.kU * lift(t, x.tU) - st.kO * lift(t, x.tO));
    }
    return p;
  }
  function frameAt(K, t, st) {
    var h = 1e-3, c = point(K, t, st), T = norm(sub(point(K, t + h, st), point(K, t - h, st)));
    var N = norm(cross(T, [0, 0, 1])), B = cross(T, N);
    return { c: c, T: T, N: N, B: B };
  }
  /* how much of the pass this part of the curve takes part in: positive along the under-strand's
     stretch, negative along the over-strand's */
  function sideWeight(K, t, st) {
    if (!st || st.c == null) return 0;
    var x = K.crossings[st.c], u = lift(t, x.tU), o = lift(t, x.tO);
    return u >= o ? u : -o;
  }

  /* camera: lean about the line from the centre through the crossing, so that crossing stays put */
  function tiltMatrix(K, c, angle) {
    if (!angle || c == null) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    var x = K.crossings[c], a = norm([x.x, x.y, 0]), s = Math.sin(angle), co = Math.cos(angle), k = 1 - co;
    return [
      co + a[0] * a[0] * k, a[0] * a[1] * k - a[2] * s, a[0] * a[2] * k + a[1] * s,
      a[1] * a[0] * k + a[2] * s, co + a[1] * a[1] * k, a[1] * a[2] * k - a[0] * s,
      a[2] * a[0] * k - a[1] * s, a[2] * a[1] * k + a[0] * s, co + a[2] * a[2] * k
    ];
  }
  function colMajor(R) { return new Float32Array([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]); }

  /* ------------------------------------------------------------------ */
  /* Timing                                                              */
  /* ------------------------------------------------------------------ */
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function inOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  /* the hover pulse: speeds up exponentially, holds, slows the same way, one lap */
  var PULSE = { up: 220, hold: 140, k: 3, start: 0.15 };
  function pulseAt(t) {
    var K = PULSE.k, U = PULSE.up, H = PULSE.hold, E = Math.exp(K) - 1, f = PULSE.start;
    var ramp = function (x) { return f * x + (1 - f) * ((Math.exp(K * x) - 1) / K - x) / E; };
    var total = 2 * U * ramp(1) + H, d;
    if (t <= 0) return 0;
    if (t < U) d = U * ramp(t / U);
    else if (t < U + H) d = U * ramp(1) + (t - U);
    else if (t < 2 * U + H) d = total - U * ramp((2 * U + H - t) / U);
    else return 1;
    return d / total;
  }

  function palette() {
    var cs = getComputedStyle(root);
    var get = function (n) { return (cs.getPropertyValue(n).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(function (v) { return v / 255; }); };
    return { paper: get("--paper"), ink: get("--ink"), accent: get("--accent") };
  }

  function sizeCanvas(cv, cap) {
    var w = cv.clientWidth || 160, dpr = Math.min(window.devicePixelRatio || 1, cap || 2);
    var px = Math.max(64, Math.round(w * dpr));
    if (cv.width !== px || cv.height !== px) { cv.width = px; cv.height = px; }
    return px;
  }

  /* ------------------------------------------------------------------ */
  /* WebGL helpers                                                       */
  /* ------------------------------------------------------------------ */
  function program(gl, vs, fs) {
    var mk = function (type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    var v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, ""); u[name] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }
  function loseGL(gl) { var e = gl && gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); }

  /* ------------------------------------------------------------------ */
  /* The renderer: an inked 3-D tube. Ink is drawn where the surface turns   */
  /*    away from the eye, paper where it faces it, so the tube reads as */
  /*    the same hollow pen drawing as the rest of the page. Depth is    */
  /*    real, so the strands truly cut through each other; the part of a */
  /*    strand hidden inside the other glows through as an outline.      */
  /* ------------------------------------------------------------------ */
  var XRAY_VS = "#version 300 es\n" +
    "layout(location=0) in vec3 aC; layout(location=1) in vec3 aN; layout(location=2) in float aU; layout(location=3) in float aW; layout(location=4) in vec3 aT;\n" +
    "uniform mat3 uR; uniform float uRad, uBias;\n" +
    "out vec3 vN; out vec3 vP; out vec3 vT; out float vU; out float vW;\n" +
    "void main(){ vec3 p = aC + uRad*aN; vP = p; vec3 q = uR*p; vN = uR*aN; vT = uR*aT; vU = aU; vW = aW;\n" +
    // the sleeve is pushed back a little, so on a steep strand it never laps over its own tube
    "  gl_Position = vec4(q.x, -q.y, -q.z*0.5 + uBias, 1.0); }";   // flat projection: the eye faces every point the same way
  var XRAY_FS = "#version 300 es\nprecision highp float;\n" +
    "in vec3 vN; in vec3 vP; in vec3 vT; in float vU; in float vW;\n" +
    "uniform vec3 uPaper, uInk, uAccent, uContact, uAxU, uDirU, uAxO, uDirO; uniform int uMode; uniform float uHead, uI, uTime, uRad;\n" +
    "out vec4 o;\n" +
    "void main(){\n" +
    "  if (uMode == 0) { o = vec4(uPaper, 1.0); return; }\n" +
    // how squarely this point faces the eye, as a share of the most any point round the tube can here
    "  vec3 n = normalize(vN); float tz = normalize(vT).z;\n" +
    "  float nz = min(1.0, abs(n.z) / max(sqrt(1.0 - tz * tz), 0.05)); float fw = max(fwidth(nz), 0.002) * 1.1;\n" +
    "  float ink = 1.0 - smoothstep(0.8 - fw, 0.8 + fw, nz);\n" +
    "  float d = distance(vP, uContact) / (uRad * 3.4);\n" +
    "  float near = uI * pow(max(0.0, 1.0 - d), 2.0);\n" +
    // the seam: where this strand's surface meets the other strand's surface, i.e. the line along which
    // one tube is cutting into the other. vW > 0 on the under-strand's stretch, < 0 on the over-strand's.
    "  float w = abs(vW); vec3 ax = vW > 0.0 ? uAxO : uAxU; vec3 dir = vW > 0.0 ? uDirO : uDirU;\n" +
    "  float dax = length(cross(vP - ax, dir));\n" +
    "  float sw = max(fwidth(dax), 0.0015) * 1.5;\n" +
    "  float seam = step(0.002, uI) * smoothstep(0.3, 0.6, w) * (1.0 - smoothstep(sw * 0.5, sw * 2.5, abs(dax - uRad)));\n" +
    "  vec3 glow = mix(uAccent, vec3(1.0), 0.35);\n" +
    // x-ray: the buried part of either strand, as a glowing outline with a faint body
    "  if (uMode == 2) {\n" +
    "    if (n.z < 0.0) discard;\n" +   // only the side of the buried strand that faces us
    "    float g = clamp(uI * 1.8, 0.0, 1.0) * smoothstep(0.05, 0.4, w);\n" +
    "    float a = g * (0.18 + 0.82 * ink);\n" +
    "    o = vec4(mix(uAccent, glow, seam), clamp(a + seam * g, 0.0, 0.95)); return;\n" +
    "  }\n" +
    "  float lit = 0.0; if (uHead >= 0.0) { float b = fract(uHead - vU); lit = b < 0.08 ? pow(1.0 - b / 0.08, 2.0) : 0.0; }\n" +
    "  vec3 L = normalize(vec3(-0.45, -0.55, 0.7)); float diff = clamp(dot(n, L), 0.0, 1.0);\n" +
    "  vec3 paper = mix(uPaper, uInk, 0.09 * (1.0 - diff));\n" +
    "  paper = mix(paper, uAccent, max(lit, near * 0.22));\n" +
    "  vec3 inkc = mix(uInk, uAccent, near * 0.7);\n" +
    "  vec3 col = mix(paper, inkc, ink);\n" +
    "  o = vec4(mix(col, glow, seam), 1.0);\n" +
    "}";

  function makeXray(cv) {
    var gl = cv.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    var pr = program(gl, XRAY_VS, XRAY_FS);
    if (!pr) { loseGL(gl); return null; }
    var M = 440, R = 22, NV = M * R, data = new Float32Array(NV * 11);
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 1, 24], [3, 1, 28], [4, 3, 32]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 44, a[2]); });
    var idx = new Uint16Array(M * R * 6), q = 0, i, j;
    for (i = 0; i < M; i++) for (j = 0; j < R; j++) {
      var a = i * R + j, b = ((i + 1) % M) * R + j, c = ((i + 1) % M) * R + (j + 1) % R, d = i * R + (j + 1) % R;
      idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = a; idx[q++] = c; idx[q++] = d;
    }
    var ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    var cosT = [], sinT = [];
    for (j = 0; j < R; j++) { cosT.push(Math.cos(j / R * TAU)); sinT.push(Math.sin(j / R * TAU)); }

    function fill(F) {
      var o = 0;
      for (i = 0; i < M; i++) {
        var t = i / M * TAU, fr = F.frame(t), w = F.weight(t);
        for (j = 0; j < R; j++) {
          var nx = cosT[j] * fr.N[0] + sinT[j] * fr.B[0], ny = cosT[j] * fr.N[1] + sinT[j] * fr.B[1], nz = cosT[j] * fr.N[2] + sinT[j] * fr.B[2];
          data[o++] = fr.c[0]; data[o++] = fr.c[1]; data[o++] = fr.c[2];
          data[o++] = nx; data[o++] = ny; data[o++] = nz;
          data[o++] = i / M; data[o++] = w;
          data[o++] = fr.T[0]; data[o++] = fr.T[1]; data[o++] = fr.T[2];
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    }
    return {
      draw: function (F) {
        var px = sizeCanvas(cv, 2);
        gl.viewport(0, 0, px, px);
        fill(F);
        gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(pr.p); gl.bindVertexArray(vao);
        var u = pr.u;
        gl.uniformMatrix3fv(u.uR, false, colMajor(F.R));
        gl.uniform3fv(u.uPaper, F.pal.paper); gl.uniform3fv(u.uInk, F.pal.ink); gl.uniform3fv(u.uAccent, F.pal.accent);
        gl.uniform3fv(u.uContact, F.contact); gl.uniform1f(u.uHead, F.head); gl.uniform1f(u.uI, F.I); gl.uniform1f(u.uTime, F.time);
        // the two strands' axes where they cross, for the seam where one cuts into the other
        gl.uniform3fv(u.uAxU, F.axU); gl.uniform3fv(u.uDirU, F.dirU); gl.uniform3fv(u.uAxO, F.axO); gl.uniform3fv(u.uDirO, F.dirO);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);   // depth alone decides what shows, so no winding convention to get wrong
        // the paper sleeve, pushed back in depth (0.32 units) by more than the sleeve of a steep strand
        // rises over its own tube a little further along; it still covers whatever passes underneath a
        // crossing, whose strands are about 0.63 apart, and that gap is what makes a crossing read
        gl.uniform1f(u.uRad, CFG.halo); gl.uniform1i(u.uMode, 0); gl.uniform1f(u.uBias, 0.16);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
        gl.uniform1f(u.uRad, CFG.radius); gl.uniform1i(u.uMode, 1); gl.uniform1f(u.uBias, 0);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
        if (F.I > 0.004) {          // the hidden part of each passing strand, drawn only where something covers it
          gl.depthFunc(gl.GREATER); gl.depthMask(false); gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.uniform1i(u.uMode, 2);
          gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
          gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
        }
      },
      destroy: function () { loseGL(gl); }
    };
  }

  /* ------------------------------------------------------------------ */
  /* 404 page: 0_1 <-> 3_1, 4_1, 5_1, 5_2 sequence                      */
  /* ------------------------------------------------------------------ */
  function axisMatrix(axis, angle) {
    if (!angle) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    var a = norm(axis), s = Math.sin(angle), co = Math.cos(angle), k = 1 - co;
    return [
      co + a[0] * a[0] * k, a[0] * a[1] * k - a[2] * s, a[0] * a[2] * k + a[1] * s,
      a[1] * a[0] * k + a[2] * s, co + a[1] * a[1] * k, a[1] * a[2] * k - a[0] * s,
      a[2] * a[0] * k - a[1] * s, a[2] * a[1] * k + a[0] * s, co + a[2] * a[2] * k
    ];
  }

  function lerp3(a, b, u) {
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  function bspline(pts, t) {
    var n = pts.length, u = (((t / TAU) % 1) + 1) % 1 * n;
    var i = Math.floor(u), f = u - i, f2 = f * f, f3 = f2 * f;
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i % n], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    var w0 = (-f3 + 3 * f2 - 3 * f + 1) / 6;
    var w1 = (3 * f3 - 6 * f2 + 4) / 6;
    var w2 = (-3 * f3 + 3 * f2 + 3 * f + 1) / 6;
    var w3 = f3 / 6;
    return [
      w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0],
      w0 * p0[1] + w1 * p1[1] + w2 * p2[1] + w3 * p3[1],
      w0 * p0[2] + w1 * p1[2] + w2 * p2[2] + w3 * p3[2]
    ];
  }

  function circlePoint(t) { return [0.76 * Math.cos(t), 0.76 * Math.sin(t), 0]; }

  /* k-twist knot control polygon (k=2 -> 4_1 figure-eight, k=3 -> 5_2 three-twist).
     p=0: k-twist unknot (outer right arc outside the right loop).
     p=1: outer right arc has phased through the right loop's nose to form the 2 clasp crossings. */
  function makeTwistPts(k, p) {
    var xL = k === 2 ? -0.82 : -0.90, xR = k === 2 ? 0.02 : 0.14;
    var ampY = 0.25, ampZ = 0.46;
    var xPoke = 0.96 * (1 - p) + 0.24 * p;
    var xLoop = 0.56 * (1 - p) + 0.72 * p;
    var xOff = k === 2 ? 0.10 : 0.14, sc = k === 2 ? 0.94 : 0.92;
    var pts = [];
    function add(x, y, z) { pts.push([(x + xOff) * sc, -y * sc, z]); }
    add(xPoke, 0, 0);
    add(xPoke + 0.12 * (1 - p) + 0.08 * p, -0.45, ampZ);
    add(-0.10, -0.92, 0);
    add(xL - 0.10, -0.78, 0);
    for (var m = 0; m <= k; m++) {
      var x = xL + (xR - xL) * (m / k), sgn = (m % 2 === 0) ? 1 : -1;
      add(x, -ampY * sgn, 0);
      if (m < k) add(xL + (xR - xL) * (m + 0.5) / k, 0, (m % 2 === 0) ? -ampZ : ampZ);
    }
    if (k % 2 === 0) {
      add(xLoop * 0.65 + xR * 0.35, -0.36, -ampZ);
      add(xLoop, 0, 0);
      add(xLoop * 0.65 + xR * 0.35, 0.36, ampZ);
    } else {
      add(xLoop * 0.65 + xR * 0.35, 0.36, ampZ);
      add(xLoop, 0, 0);
      add(xLoop * 0.65 + xR * 0.35, -0.36, -ampZ);
    }
    for (var r = k; r >= 0; r--) {
      var xr = xL + (xR - xL) * (r / k), sgnr = (r % 2 === 0) ? 1 : -1;
      add(xr, ampY * sgnr, 0);
      if (r > 0) add(xL + (xR - xL) * (r - 0.5) / k, 0, ((r - 1) % 2 === 0) ? ampZ : -ampZ);
    }
    add(xL - 0.10, 0.78, 0);
    add(-0.10, 0.92, 0);
    add(xPoke + 0.12 * (1 - p) + 0.08 * p, 0.45, -ampZ);
    return pts;
  }

  var TWIST_41_0 = makeTwistPts(2, 0), TWIST_41_1 = makeTwistPts(2, 1);
  var TWIST_52_0 = makeTwistPts(3, 0), TWIST_52_1 = makeTwistPts(3, 1);

  /* Stage 1 (s in [0, 0.45]): unknot circle -> intermediate unknot (limaçon / k-twist ribbon).
     Stage 2 (s in [0.45, 1.0]): phase-through -> target knot. */
  var LOST_KNOTS = [
    {
      id: "3_1",
      tied: "fig. 404: 3\u2081, a trefoil knot.",
      undone: "fig. 404: a trefoil? not!",
      passAt: 0.725,
      tU: 0, tO: Math.PI,
      axis: [0.14, 0.99, 0],
      point: function (t, s) {
        if (s <= 0.45) {
          var u = inOut(s / 0.45);
          // Circle (a=0, b=1.38) -> Limaçon (a=1.6, b=0.5), shifted so it stays centered
          var a = 1.6 * u, b = 1.38 - 0.88 * u, sc = 0.55;
          var r = b + a * Math.cos(t);
          return [(r * Math.cos(t) - a * 0.5) * sc, r * Math.sin(t) * sc, 0.44 * u * Math.sin(3 * t)];
        }
        var v = inOut((s - 0.45) / 0.55);
        var c1 = 0.5 * (1 - 2 * v), c2 = 0.8 + 0.2 * v, sc2 = 0.55;
        return [
          (c1 * Math.cos(t) + c2 * Math.cos(2 * t)) * sc2,
          (0.5 * Math.sin(t) + c2 * Math.sin(2 * t)) * sc2,
          0.44 * Math.sin(3 * t)
        ];
      }
    },
    {
      id: "4_1",
      tied: "fig. 404: 4\u2081, a figure-eight knot.",
      undone: "fig. 404: a figure-eight? not!",
      passAt: 0.76,
      tU: 0, tO: Math.PI,
      axis: [0.14, 0.99, 0],
      point: function (t, s) {
        if (s <= 0.45) return lerp3(circlePoint(t), bspline(TWIST_41_0, t), inOut(s / 0.45));
        return lerp3(bspline(TWIST_41_0, t), bspline(TWIST_41_1, t), inOut((s - 0.45) / 0.55));
      }
    },
    {
      id: "5_1",
      tied: "fig. 404: 5\u2081, a cinquefoil knot.",
      undone: "fig. 404: a cinquefoil? not!",
      dur: 2600,
      passAt: 0.78,
      tU: 0, tO: Math.PI,
      axis: [0.35, 0.94, 0],
      point: function (t, s) {
        var r3 = (2.15 + Math.cos(3 * t)) / 3.15 * 0.84;
        var tref = [r3 * Math.cos(2 * t), r3 * Math.sin(2 * t), 0.44 * Math.sin(3 * t)];
        if (s <= 0.44) return lerp3(circlePoint(t), tref, inOut(s / 0.44));
        if (s <= 0.56) return tref;
        var r5 = (2.35 + Math.cos(5 * t)) / 3.35 * 0.84;
        var cinq = [r5 * Math.cos(2 * t), r5 * Math.sin(2 * t), 0.44 * Math.sin(5 * t)];
        return lerp3(tref, cinq, inOut((s - 0.56) / 0.44));
      }
    },
    {
      id: "5_2",
      tied: "fig. 404: 5\u2082, a three-twist knot.",
      undone: "fig. 404: a three-twist? not!",
      passAt: 0.76,
      tU: 0, tO: Math.PI,
      axis: [0.14, 0.99, 0],
      point: function (t, s) {
        if (s <= 0.45) return lerp3(circlePoint(t), bspline(TWIST_52_0, t), inOut(s / 0.45));
        return lerp3(bspline(TWIST_52_0, t), bspline(TWIST_52_1, t), inOut((s - 0.45) / 0.55));
      }
    }
  ];

  function seqFrame(spec, t, s) {
    var h = 1e-3, c = spec.point(t, s), T = norm(sub(spec.point(t + h, s), spec.point(t - h, s)));
    var N = norm(cross(T, [0, 0, 1])), B = cross(T, N);
    return { c: c, T: T, N: N, B: B };
  }
  function seqWeight(spec, t) {
    var u = lift(t, spec.tU), o = lift(t, spec.tO);
    return u >= o ? u : -o;
  }

  function mountLimacon(svg) {
    var fig = svg.closest("figure") || svg.parentNode, cap = fig.querySelector("figcaption");
    var cv = document.createElement("canvas");
    cv.className = "knot3d";
    svg.parentNode.insertBefore(cv, svg);
    var rend = makeXray(cv);
    if (!rend) { cv.remove(); return false; }
    var pal = palette(), idx = 0, tied = false, anim = null, raf = 0;
    if (cap) cap.innerHTML = LOST_KNOTS[0].undone;

    function frame(now) {
      raf = 0;
      var spec = LOST_KNOTS[idx];
      var s = tied ? 1 : 0, tilt = 0, I = 0;
      if (anim) {
        var dur = spec.dur || 2100;
        var t = clamp01((now - anim.t0) / dur);
        s = anim.from + (anim.to - anim.from) * t;
        // Lean the camera in during the phase-through stage (around spec.passAt)
        var dPass = (s - spec.passAt) / 0.14;
        var env = smooth(0, 0.15, t) * (1 - smooth(0.85, 1, t));
        tilt = 0.54 * smooth(0.32, 0.62, s) * (1 - smooth(0.84, 1, s)) * env;
        I = Math.exp(-dPass * dPass) * env;
        if (!anim.said && ((anim.to === 1 && s >= spec.passAt) || (anim.to === 0 && s <= spec.passAt))) {
          anim.said = true;
          if (cap) cap.innerHTML = anim.to === 1 ? spec.tied : spec.undone;
        }
        if (t >= 1) {
          tied = anim.to === 1;
          anim = null;
          s = tied ? 1 : 0; I = 0; tilt = 0;
          if (!tied) idx = (idx + 1) % LOST_KNOTS.length;
        }
      }
      var fu = seqFrame(spec, spec.tU, s), fo = seqFrame(spec, spec.tO, s);
      var F = {
        frame: function (u) { return seqFrame(spec, u, s); },
        weight: function (u) { return seqWeight(spec, u); },
        R: axisMatrix(spec.axis, tilt),
        I: I, time: now / 1000, head: -1, pal: pal,
        contact: [(fu.c[0] + fo.c[0]) / 2, (fu.c[1] + fo.c[1]) / 2, (fu.c[2] + fo.c[2]) / 2],
        axU: fu.c, dirU: fu.T, axO: fo.c, dirO: fo.T
      };
      rend.draw(F);
      if (anim) raf = requestAnimationFrame(frame);
    }
    function redraw() { if (!raf) raf = requestAnimationFrame(frame); }

    function toggle() {
      if (anim) return;
      var spec = LOST_KNOTS[idx];
      if (reduceMotion) {
        tied = !tied;
        if (cap) cap.innerHTML = tied ? spec.tied : spec.undone;
        if (!tied) idx = (idx + 1) % LOST_KNOTS.length;
        redraw();
        return;
      }
      anim = { t0: performance.now(), from: tied ? 1 : 0, to: tied ? 0 : 1, said: false };
      redraw();
    }

    cv.setAttribute("role", "button"); cv.setAttribute("tabindex", "0");
    // [AIWROTE]
    cv.setAttribute("aria-label", "An unknot that ties itself into 3₁, 4₁, 5₁, and 5₂ in turn. Press to tie or untie.");
    cv.addEventListener("click", toggle);
    cv.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); } });
    svg.hidden = true; svg.style.display = "none";
    if ("ResizeObserver" in window) new ResizeObserver(redraw).observe(cv);
    redraw();
    new MutationObserver(function () { pal = palette(); redraw(); }).observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* The figure                                                          */
  /* ------------------------------------------------------------------ */
  function mount(svg) {
    if (svg.getAttribute("data-knot") === "limacon") return mountLimacon(svg);
    var fig = svg.closest("figure") || svg.parentNode, cap = fig.querySelector("figcaption");
    var own = cap ? cap.innerHTML : "", figNo = (own.match(/^\s*fig\.\s*\d+:\s*/i) || [""])[0];
    var flippedText = svg.getAttribute("data-flipped") || figNo + "a trefoil? not!";
    var K = makeKnot();
    if (K.crossings.length < 3) return false;
    var cv = document.createElement("canvas");
    cv.className = "knot3d";
    svg.parentNode.insertBefore(cv, svg);
    var rend = makeXray(cv);
    if (!rend) { cv.remove(); return false; }    // no WebGL2: site.js draws the flat knot instead
    var pal = palette(), flipped = false, crossing = 0, anim = null, pulse = null, raf = 0;

    function state(kU, kO) { return { c: crossing, kU: kU, kO: kO }; }
    function frame(now) {
      raf = 0;
      var k = flipped ? 1 : 0, tilt = 0, I = 0, kk = 0;
      if (anim) {
        var t = clamp01((now - anim.t0) / CFG.pass);
        // lean in, pass, lean back: the crossing moves while the camera is at its steepest
        tilt = CFG.tilt * smooth(0, 0.3, t) * (1 - smooth(0.7, 1, t));
        kk = inOut(clamp01((t - 0.16) / 0.68));
        k = anim.from + (anim.to - anim.from) * kk;
        I = Math.sin(Math.PI * kk);
        if (!anim.said && kk >= 0.5) { anim.said = true; if (cap) cap.innerHTML = anim.to === 1 ? flippedText : own; }
        if (t >= 1) { flipped = anim.to === 1; anim = null; k = flipped ? 1 : 0; I = 0; tilt = 0; }
      }
      var head = -1;
      if (pulse) {
        var f = pulseAt(now - pulse.t0);
        if (f >= 1) pulse = null; else head = (pulse.u0 + f) % 1;
      }
      var x = K.crossings[crossing], st = state(k, k);
      var fu = frameAt(K, x.tU, st), fo = frameAt(K, x.tO, st);
      var F = {
        frame: function (u) { return frameAt(K, u, st); },
        weight: function (u) { return sideWeight(K, u, st); },
        R: tiltMatrix(K, crossing, tilt), I: I, kk: kk, time: now / 1000, head: head, pal: pal,
        contact: [x.x, x.y, (x.zU + x.zO) / 2],
        axU: fu.c, dirU: fu.T, axO: fo.c, dirO: fo.T
      };
      rend.draw(F);
      if (anim || pulse) raf = requestAnimationFrame(frame);
    }
    function redraw() { if (!raf) raf = requestAnimationFrame(frame); }

    function pass() {
      if (anim) return;
      pulse = null;
      if (!flipped) crossing = (Math.random() * K.crossings.length) | 0;   // any one of the three will do
      if (reduceMotion) { flipped = !flipped; if (cap) cap.innerHTML = flipped ? flippedText : own; redraw(); return; }
      anim = { t0: performance.now(), from: flipped ? 1 : 0, to: flipped ? 0 : 1, said: false };
      redraw();
    }
    function startPulse() {
      if (anim || pulse || reduceMotion) return;
      var x = K.crossings[(Math.random() * K.crossings.length) | 0];
      pulse = { t0: performance.now(), u0: (flipped && x === K.crossings[crossing] ? x.tO : x.tU) / TAU };   // start underneath an over-strand
      redraw();
    }

    cv.setAttribute("role", "button"); cv.setAttribute("tabindex", "0");
    // AIWROTE
    cv.setAttribute("aria-label", "A trefoil knot, drawn as a tube. Press to pass one crossing through itself.");
    cv.addEventListener("click", pass);
    cv.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pass(); } });
    svg.hidden = true; svg.style.display = "none";   // the stylesheet gives the drawing display: block
    if ("ResizeObserver" in window) new ResizeObserver(redraw).observe(cv);
    redraw();
    fig.addEventListener("pointerenter", startPulse);
    new MutationObserver(function () { pal = palette(); redraw(); }).observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return true;
  }

  window.KnotFig = { mount: mount, config: CFG };
})();

/* Escena 3D del inicio: red de nodos sobre una esfera, anillos orbitales y mensajes
   que viajan entre agentes. Proyección 3D propia sobre canvas 2D, sin librerías. */
(function () {
  "use strict";
  var canvas = document.getElementById("orb");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, R = 0, dpr = 1;
  var yaw = 0.6, pitch = 0.35, vyaw = 0.0032, tPitch = 0.35, tYaw = 0;
  var raf = 0, visible = true, frame = 0;
  var col = { ink: [161, 169, 181], acc: [255, 138, 92] };

  /* Nodos: esfera de Fibonacci */
  var N = 150, pts = [], edges = [], packets = [], rings = [];
  for (var i = 0; i < N; i++) {
    var y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    pts.push({ x: Math.cos(th) * r, y: y, z: Math.sin(th) * r, agent: i % 17 === 0 });
  }
  /* Aristas: los 3 vecinos más cercanos de cada nodo */
  var seen = {};
  pts.forEach(function (a, ia) {
    var d = pts.map(function (b, ib) {
      return { i: ib, d: (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) + (a.z - b.z) * (a.z - b.z) };
    }).sort(function (p, q) { return p.d - q.d; }).slice(1, 4);
    d.forEach(function (n) {
      var k = ia < n.i ? ia + "-" + n.i : n.i + "-" + ia;
      if (!seen[k]) { seen[k] = 1; edges.push([ia, n.i]); }
    });
  });
  /* Paquetes: puntos de luz que recorren aristas */
  for (var p = 0; p < 16; p++) packets.push({ e: (Math.random() * edges.length) | 0, t: Math.random(), s: 0.006 + Math.random() * 0.008 });
  /* Anillos orbitales inclinados */
  [[1.42, 1.0, 0.2], [1.62, -0.7, 1.1], [1.82, 0.35, -0.6]].forEach(function (c, k) {
    var ring = { rad: c[0], tx: c[1], tz: c[2], pts: [], speed: 0.004 + k * 0.002, a: Math.random() * 6.28 };
    for (var j = 0; j < 72; j++) {
      var a = (j / 72) * Math.PI * 2;
      ring.pts.push({ x: Math.cos(a) * ring.rad, y: 0, z: Math.sin(a) * ring.rad });
    }
    rings.push(ring);
  });

  function rgb(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec((hex || "").trim());
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  }
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    col.ink = rgb(cs.getPropertyValue("--ink-2")) || col.ink;
    col.acc = rgb(cs.getPropertyValue("--accent")) || col.acc;
  }
  function c(a, al) { return "rgba(" + a[0] + "," + a[1] + "," + a[2] + "," + al + ")"; }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var b = canvas.getBoundingClientRect();
    W = b.width; H = b.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W, H) * 0.36;
    if (reduce) draw();
  }

  /* Rotación por yaw (eje Y) y pitch (eje X), luego perspectiva */
  var cy, sy, cp, sp, F = 3.2;
  function prep() { cy = Math.cos(yaw); sy = Math.sin(yaw); cp = Math.cos(pitch); sp = Math.sin(pitch); }
  function proj(x, y, z, out) {
    var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    var s = F / (F + z2);
    out.x = W / 2 + x1 * R * s; out.y = H / 2 + y1 * R * s; out.z = z2; out.s = s;
    return out;
  }
  var A = { x: 0, y: 0, z: 0, s: 1 }, B = { x: 0, y: 0, z: 0, s: 1 }, P = [];
  for (var q = 0; q < N; q++) P.push({ x: 0, y: 0, z: 0, s: 1 });

  function draw() {
    ctx.clearRect(0, 0, W, H);
    prep();
    for (var i = 0; i < N; i++) proj(pts[i].x, pts[i].y, pts[i].z, P[i]);

    /* Aristas */
    ctx.lineWidth = 1;
    for (var e = 0; e < edges.length; e++) {
      var a = P[edges[e][0]], b = P[edges[e][1]];
      var dz = (a.z + b.z) / 2;               // -1 cerca, +1 lejos
      var al = 0.05 + 0.2 * (1 - (dz + 1) / 2);
      ctx.strokeStyle = c(col.ink, al);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    /* Anillos orbitales */
    for (var k = 0; k < rings.length; k++) {
      var rg = rings[k];
      var ct = Math.cos(rg.tx), st = Math.sin(rg.tx), cz = Math.cos(rg.tz), sz = Math.sin(rg.tz), ca = Math.cos(rg.a), sa = Math.sin(rg.a);
      for (var j = 0; j < rg.pts.length; j++) {
        var o = rg.pts[j];
        var x0 = o.x * ca + o.z * sa, z0 = -o.x * sa + o.z * ca;     // giro propio
        var y1 = -z0 * st, z1 = z0 * ct;                              // inclinación X
        var x2 = x0 * cz - y1 * sz, y2 = x0 * sz + y1 * cz;           // inclinación Z
        proj(x2, y2, z1, A);
        var f = 1 - (A.z + 2) / 4;
        ctx.fillStyle = c(col.ink, 0.1 + 0.4 * f);
        ctx.fillRect(A.x - 0.8, A.y - 0.8, 1.6 * A.s, 1.6 * A.s);
        if (j === 0) {                                                // satélite del anillo
          ctx.fillStyle = c(col.acc, 0.95);
          ctx.beginPath(); ctx.arc(A.x, A.y, 3.2 * A.s, 0, 6.283); ctx.fill();
        }
      }
    }

    /* Nodos */
    for (var n = 0; n < N; n++) {
      var pt = P[n], depth = 1 - (pt.z + 1) / 2;
      if (pts[n].agent) {
        ctx.fillStyle = c(col.acc, 0.18 + 0.2 * depth);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 9 * pt.s, 0, 6.283); ctx.fill();
        ctx.fillStyle = c(col.acc, 0.6 + 0.4 * depth);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.4 * pt.s, 0, 6.283); ctx.fill();
      } else {
        ctx.fillStyle = c(col.ink, 0.25 + 0.6 * depth);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 1.7 * pt.s, 0, 6.283); ctx.fill();
      }
    }

    /* Paquetes viajando por las aristas */
    for (var m = 0; m < packets.length; m++) {
      var pk = packets[m], ed = edges[pk.e], pa = P[ed[0]], pb = P[ed[1]];
      var px = pa.x + (pb.x - pa.x) * pk.t, py = pa.y + (pb.y - pa.y) * pk.t;
      var g = ctx.createRadialGradient(px, py, 0, px, py, 11);
      g.addColorStop(0, c(col.acc, 0.95)); g.addColorStop(1, c(col.acc, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 11, 0, 6.283); ctx.fill();
    }
  }

  function step() {
    frame++;
    yaw += vyaw + tYaw * 0.02;
    pitch += (tPitch - pitch) * 0.05;
    tYaw *= 0.94;
    for (var k = 0; k < rings.length; k++) rings[k].a += rings[k].speed;
    for (var m = 0; m < packets.length; m++) {
      var pk = packets[m]; pk.t += pk.s;
      if (pk.t >= 1) { pk.t = 0; pk.e = (Math.random() * edges.length) | 0; }
    }
    if (frame % 90 === 0) readColors();
    draw();
    raf = requestAnimationFrame(step);
  }
  function start() { if (!raf && !reduce && visible && !document.hidden) raf = requestAnimationFrame(step); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  /* Puntero: inclina la escena y la empuja al moverse */
  var lastX = null;
  window.addEventListener("pointermove", function (e) {
    var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
    tPitch = 0.35 + ny * 0.7;
    if (lastX !== null) tYaw += (e.clientX - lastX) * 0.02;
    lastX = e.clientX;
  }, { passive: true });

  var lastY = window.scrollY;
  window.addEventListener("scroll", function () { tYaw += (window.scrollY - lastY) * 0.05; lastY = window.scrollY; }, { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) start(); else stop();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener("resize", resize);
  new MutationObserver(function () { readColors(); if (reduce) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  readColors(); resize(); if (reduce) draw(); else start();
})();

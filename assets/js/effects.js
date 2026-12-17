/* Efectos: progreso de scroll, línea de tiempo viva, tarjetas 3D, anillo de herramientas,
   luz del cursor y entrada de elementos. Todo se apaga con prefers-reduced-motion. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Entrada al hacer scroll */
  if (!reduce && "IntersectionObserver" in window) {
    var targets = $$(".block .idx, .block h2, .prose, .facts, .cell, .step, .know__c, .stack > div, .repos li, .ring, .contact > *");
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 4) * 70 + "ms";
      io.observe(el);
    });
  }

  /* Scroll: barra de progreso, línea de tiempo y desplazamiento de la escena */
  var progress = $("#progress"), timeline = $("#timeline"), stage = $("#stage");
  var items = timeline ? $$("li", timeline) : [];
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = document.documentElement;
    var max = h.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
    if (timeline) {
      var r = timeline.getBoundingClientRect(), line = window.innerHeight * 0.6;
      var p = Math.max(0, Math.min(1, (line - r.top) / r.height));
      timeline.style.setProperty("--p", p.toFixed(3));
      items.forEach(function (li) { li.classList.toggle("on", li.getBoundingClientRect().top < line); });
    }
    if (stage && !reduce && window.scrollY < window.innerHeight * 1.2) {
      stage.style.translate = "0 " + (window.scrollY * -0.08).toFixed(1) + "px";
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req);
  onScroll();
  if (reduce) items.forEach(function (li) { li.classList.add("on"); });

  if (fine && !reduce) {
    /* Inclinación 3D con brillo siguiendo al puntero */
    $$(".tilt").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var b = el.getBoundingClientRect();
        var px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
        el.style.setProperty("--rx", ((0.5 - py) * 9).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((px - 0.5) * 11).toFixed(2) + "deg");
        el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        el.classList.add("is-hover");
      });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
        el.classList.remove("is-hover");
      });
    });

    /* Escena del inicio: paralaje de los chips y giro de la foto */
    if (stage) {
      window.addEventListener("pointermove", function (e) {
        var nx = (e.clientX / window.innerWidth - 0.5) * 2, ny = (e.clientY / window.innerHeight - 0.5) * 2;
        stage.style.setProperty("--px", nx.toFixed(3));
        stage.style.setProperty("--py", ny.toFixed(3));
        stage.style.setProperty("--ry", (nx * 12).toFixed(2) + "deg");
        stage.style.setProperty("--rx", (-ny * 10).toFixed(2) + "deg");
      }, { passive: true });
    }

    /* Botones magnéticos: se acercan un poco al cursor */
    $$(".btn, .tool").forEach(function (b) {
      b.addEventListener("pointermove", function (ev) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((ev.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px " + ((ev.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + "px";
      });
      b.addEventListener("pointerleave", function () { b.style.translate = "0 0"; });
    });

    /* Luz suave que sigue al cursor */
    var glow = $("#glow"), gx = 0, gy = 0, tx = 0, ty = 0, gr = 0;
    if (glow) {
      window.addEventListener("pointermove", function (e) {
        tx = e.clientX; ty = e.clientY; glow.classList.add("on");
        if (!gr) gr = requestAnimationFrame(moveGlow);
      }, { passive: true });
      var moveGlow = function () {
        gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
        glow.style.transform = "translate(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px)";
        if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) gr = requestAnimationFrame(moveGlow); else gr = 0;
      };
    }
  }

  /* Filtro de proyectos de la universidad */
  var fb = $$("#filters button"), repos = $$(".repos li");
  fb.forEach(function (b) {
    b.addEventListener("click", function () {
      fb.forEach(function (x) { x.classList.toggle("is-on", x === b); });
      repos.forEach(function (li) { li.hidden = b.dataset.f !== "all" && li.dataset.cat !== b.dataset.f && li.dataset.cat !== undefined; });
    });
  });

  /* Anillo 3D de herramientas: gira solo y se arrastra con el dedo o el ratón */
  var ring = $("#ring"), rin = $("#ring-in");
  if (ring && rin) {
    var chips = $$("li", rin), n = chips.length, step = 360 / n;
    var w = 132, rad = Math.round((w / 2 + 34) / Math.tan(Math.PI / n));
    chips.forEach(function (li, i) { li.style.transform = "rotateY(" + (i * step) + "deg) translateZ(" + rad + "px)"; });
    var ang = 0, vel = reduce ? 0 : 0.18, drag = false, lastX = 0, vis = true;
    var paint = function () {
      rin.style.transform = "translateZ(-" + rad + "px) rotateX(-16deg) rotateY(" + ang.toFixed(2) + "deg)";
      chips.forEach(function (li, i) {
        var f = (Math.cos(((ang + i * step) * Math.PI) / 180) + 1) / 2;   // 1 de frente, 0 de espaldas
        li.style.opacity = (0.12 + 0.88 * f).toFixed(2);
        li.style.borderColor = f > 0.92 ? "var(--accent)" : "";
      });
    };
    var tick = function () {
      if (!drag) { ang += vel; vel += ((reduce ? 0 : 0.18) - vel) * 0.03; }
      paint();
      if (vis && !reduce) requestAnimationFrame(tick);
    };
    ring.addEventListener("pointerdown", function (e) { drag = true; lastX = e.clientX; ring.setPointerCapture(e.pointerId); });
    ring.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - lastX; lastX = e.clientX; ang += dx * 0.35; vel = dx * 0.35;
      if (reduce) paint();
    });
    var end = function () { drag = false; };
    ring.addEventListener("pointerup", end); ring.addEventListener("pointercancel", end);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = vis; vis = en[0].isIntersecting;
        if (vis && !was && !reduce) requestAnimationFrame(tick);
      }).observe(ring);
    }
    paint();
    if (!reduce) requestAnimationFrame(tick);
  }
})();

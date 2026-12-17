(function () {
  "use strict";
  var root = document.documentElement;
  var EN = window.I18N_EN || {};
  var ES = {};          // se llena leyendo el HTML original
  var lang = "es";

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* Guardar el español original de cada elemento */
  var nodes = document.querySelectorAll("[data-i18n]");
  nodes.forEach(function (el) { ES[el.dataset.i18n] = el.textContent; });
  var ariaNodes = document.querySelectorAll("[data-i18n-aria]");
  ariaNodes.forEach(function (el) { ES[el.dataset.i18nAria] = el.getAttribute("aria-label"); });
  ES["title"] = document.title;
  var metaDesc = document.querySelector('meta[name="description"]');
  ES["description"] = metaDesc ? metaDesc.getAttribute("content") : "";

  function t(key) { return lang === "en" ? (EN[key] != null ? EN[key] : ES[key]) : ES[key]; }

  function renderContact() {
    var ul = document.getElementById("contact-links");
    if (!ul) return;
    ul.innerHTML = "";
    (window.CONTACT || []).forEach(function (c) {
      if (!c.href) return;
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "btn" + (c.primary ? " btn--primary" : "");
      a.href = c.href;
      a.rel = "noopener";
      a.textContent = lang === "en" ? c.en : c.es;
      li.appendChild(a);
      ul.appendChild(li);
    });
  }

  function apply(next) {
    lang = next;
    root.lang = next;
    nodes.forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    ariaNodes.forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    document.title = t("title");
    if (metaDesc) metaDesc.setAttribute("content", t("description"));
    var btn = document.getElementById("lang");
    if (btn) {
      btn.textContent = next === "es" ? "EN" : "ES";
      btn.setAttribute("aria-label", next === "es" ? "Switch to English" : "Cambiar a español");
    }
    renderContact();
    safeSet("lang", next);
  }

  /* Idioma inicial: el guardado, si no el del navegador */
  var saved = safeGet("lang");
  var initial = saved || ((navigator.language || "es").toLowerCase().indexOf("es") === 0 ? "es" : "en");
  apply(initial);

  document.getElementById("lang").addEventListener("click", function () {
    apply(lang === "es" ? "en" : "es");
  });

  /* Tema: claro u oscuro, sigue al sistema hasta que se elija */
  function currentTheme() {
    return root.dataset.theme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }
  document.getElementById("theme").addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    safeSet("theme", next);
  });

  /* Foto: si existe assets/img/foto.jpg se muestra; si no, queda el monograma */
  var img = document.getElementById("portrait-img");
  if (img) {
    var probe = new Image();
    probe.onload = function () {
      img.hidden = false;
      var mono = document.getElementById("portrait-mono");
      if (mono) mono.hidden = true;
    };
    probe.src = img.getAttribute("src");
  }

  /* Entrada al hacer scroll con IntersectionObserver (sin listeners de scroll) */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(".block h2, .prose, .facts, .timeline li, .cell, .method > div, .ledger li, .stack > div, .rail, .contact > *");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 4) * 60 + "ms";
      io.observe(el);
    });
  }
})();

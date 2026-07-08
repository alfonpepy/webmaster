(function () {
  "use strict";

  var data = window.__BRAND__ || {};
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };
  var escHTML = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ---------- mounts (idempotent) ---------- */

  function mountMarquee() {
    var track = $("[data-marquee]");
    if (!track || track.children.length > 0 || !data.stack) return;
    var items = data.stack.map(function (s) {
      return '<span class="marquee-item">' + escHTML(s) + "</span>";
    }).join('<span class="marquee-item" aria-hidden="true">·</span>');
    track.innerHTML = items + '<span class="marquee-item" aria-hidden="true">·</span>' + items;
  }

  function mountStats() {
    var grid = $("[data-stats]");
    if (!grid || grid.children.length > 0 || !data.stats) return;
    grid.innerHTML = data.stats.map(function (s) {
      return (
        '<div class="stat-card reveal">' +
        '<div class="stat-value" data-count-to="' + s.value + '" data-suffix="' + escHTML(s.suffix || "") + '">0' + escHTML(s.suffix || "") + "</div>" +
        '<div class="stat-label">' + escHTML(s.label) + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function mountServices() {
    var list = $("[data-services]");
    if (!list || list.children.length > 0 || !data.services) return;
    list.innerHTML = data.services.map(function (svc, i) {
      var panelId = "service-panel-" + i;
      return (
        '<div class="service-row reveal" data-open="false">' +
        '<button class="service-trigger" aria-expanded="false" aria-controls="' + panelId + '">' +
        '<span class="eyebrow-num">' + escHTML(svc.num) + "</span>" +
        '<span class="service-heading">' +
        '<span class="service-title">' + escHTML(svc.title) + "</span>" +
        '<span class="service-summary">' + escHTML(svc.summary) + "</span>" +
        "</span>" +
        '<span class="service-plus" aria-hidden="true"></span>' +
        "</button>" +
        '<div class="service-panel" id="' + panelId + '">' +
        '<div class="service-panel-inner"><p class="service-detail">' + escHTML(svc.detail) + "</p></div>" +
        "</div>" +
        "</div>"
      );
    }).join("");
  }

  function mountProcess() {
    var grid = $("[data-process]");
    if (!grid || grid.children.length > 0 || !data.process) return;
    grid.innerHTML = data.process.map(function (p) {
      return (
        '<div class="process-item reveal">' +
        '<span class="eyebrow-num">' + escHTML(p.num) + "</span>" +
        '<h3 class="process-title">' + escHTML(p.title) + "</h3>" +
        '<p class="process-text">' + escHTML(p.text) + "</p>" +
        "</div>"
      );
    }).join("");
  }

  /* ---------- interactive inits ---------- */

  function initNav() {
    var nav = $("[data-nav]");
    if (!nav) return;
    var onScroll = function () {
      nav.classList.toggle("is-solid", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var toggle = $("[data-nav-toggle]");
    var menu = $("[data-mobile-menu]");
    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        var open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!open));
        menu.classList.toggle("is-open", !open);
        document.body.style.overflow = !open ? "hidden" : "";
      });
      $$("a", menu).forEach(function (a) {
        a.addEventListener("click", function () {
          toggle.setAttribute("aria-expanded", "false");
          menu.classList.remove("is-open");
          document.body.style.overflow = "";
        });
      });
    }
  }

  function initSmoothAnchors() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var navOffset = 76;
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - navOffset,
        behavior: reduced ? "auto" : "smooth"
      });
    });
  }

  function initMouseGradient() {
    var hero = $(".hero");
    if (!hero || !fineHover) return;
    var raf = null;
    var mx = 50, my = 40;
    hero.addEventListener("mousemove", function (e) {
      var rect = hero.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width) * 100;
      my = ((e.clientY - rect.top) / rect.height) * 100;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        document.documentElement.style.setProperty("--mx", mx + "%");
        document.documentElement.style.setProperty("--my", my + "%");
        raf = null;
      });
    });
  }

  function initServiceAccordion() {
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest(".service-trigger");
      if (!trigger) return;
      var row = trigger.closest(".service-row");
      if (!row) return;
      var willOpen = row.getAttribute("data-open") !== "true";

      $$(".service-row").forEach(function (r) {
        if (r !== row) {
          r.setAttribute("data-open", "false");
          var t = $(".service-trigger", r);
          if (t) t.setAttribute("aria-expanded", "false");
        }
      });

      row.setAttribute("data-open", willOpen ? "true" : "false");
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
  }

  function initReveals() {
    var targets = $$(".reveal, .reveal-stagger");
    if (!targets.length) return;

    if (typeof IntersectionObserver === "undefined") {
      targets.forEach(function (t) { t.classList.add("is-visible"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.02, rootMargin: "0px 0px -2% 0px" });

    targets.forEach(function (t) { io.observe(t); });

    setTimeout(function () {
      $$(".reveal:not(.is-visible), .reveal-stagger:not(.is-visible)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  function initCountUp() {
    var nodes = $$("[data-count-to]");
    if (!nodes.length) return;

    var animate = function (el) {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      var target = parseFloat(el.getAttribute("data-count-to")) || 0;
      var suffix = el.getAttribute("data-suffix") || "";
      if (reduced) {
        el.textContent = target + suffix;
        return;
      }
      var start = null;
      var duration = 1100;
      var step = function (ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = Math.round(target * eased);
        el.textContent = current + suffix;
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach(animate);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.02, rootMargin: "0px 0px -2% 0px" });
    nodes.forEach(function (n) { io.observe(n); });

    setTimeout(function () {
      nodes.forEach(function (el) {
        if (!el.dataset.counted && el.getBoundingClientRect().top < window.innerHeight) {
          animate(el);
        }
      });
    }, 6000);
  }

  function initForm() {
    var form = $("[data-contact-form]");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      var honey = $('input[name="_honey"]', form);
      if (honey && honey.value) {
        e.preventDefault();
        return;
      }
      if (!form.checkValidity()) {
        e.preventDefault();
        form.reportValidity();
        return;
      }
      var btn = $('button[type="submit"]', form);
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Enviando…";
      }
    });
  }

  function initYear() {
    var el = $("[data-year]");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function boot() {
    safe(mountMarquee, "mountMarquee");
    safe(mountStats, "mountStats");
    safe(mountServices, "mountServices");
    safe(mountProcess, "mountProcess");

    safe(initNav, "initNav");
    safe(initSmoothAnchors, "initSmoothAnchors");
    safe(initMouseGradient, "initMouseGradient");
    safe(initServiceAccordion, "initServiceAccordion");
    safe(initReveals, "initReveals");
    safe(initCountUp, "initCountUp");
    safe(initForm, "initForm");
    safe(initYear, "initYear");

    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

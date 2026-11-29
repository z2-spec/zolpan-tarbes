/* ==========================================================================
   Zolpan Tarbes — comportements
   Statut d'ouverture, jour courant, menu mobile, carte 3D, onglets.
   Aucune dépendance. Tout est dégressif : sans JS, la page reste lisible.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- Planning du magasin -----------------------------------------
     Source : fiche magasin Zolpan Tarbes. Index = getDay() (0 = dimanche).
     Chaque jour porte une liste de créneaux [ouverture, fermeture] en minutes
     depuis minuit. Un jour fermé porte une liste vide.
     Toute modification doit être répercutée dans le tableau HTML des horaires.
  ------------------------------------------------------------------------ */
  var SCHEDULE = {
    0: [],                                   // dimanche
    1: [[450, 720], [810, 1050]],            // lundi    7h30-12h00 / 13h30-17h30
    2: [[450, 720], [810, 1050]],            // mardi
    3: [[450, 720], [810, 1050]],            // mercredi
    4: [[450, 720], [810, 1050]],            // jeudi
    5: [[450, 720], [810, 1050]],            // vendredi
    6: []                                    // samedi
  };

  var DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  function hhmm(minutes) {
    var h = Math.floor(minutes / 60);
    var m = minutes % 60;
    return h + "h" + (m < 10 ? "0" + m : m);
  }

  /* Renvoie le prochain créneau d'ouverture à partir de `now`, sur 8 jours. */
  function nextOpening(now) {
    var day = now.getDay();
    var minutes = now.getHours() * 60 + now.getMinutes();

    for (var offset = 0; offset < 8; offset++) {
      var d = (day + offset) % 7;
      var slots = SCHEDULE[d];
      for (var i = 0; i < slots.length; i++) {
        if (offset === 0 && slots[i][0] <= minutes) continue;
        return { day: d, offset: offset, at: slots[i][0] };
      }
    }
    return null;
  }

  function currentSlot(now) {
    var minutes = now.getHours() * 60 + now.getMinutes();
    var slots = SCHEDULE[now.getDay()];
    for (var i = 0; i < slots.length; i++) {
      if (minutes >= slots[i][0] && minutes < slots[i][1]) return slots[i];
    }
    return null;
  }

  function statusLabel(now) {
    var open = currentSlot(now);

    if (open) {
      return {
        open: true,
        text: "Ouvert",
        time: "jusqu'à " + hhmm(open[1])
      };
    }

    var next = nextOpening(now);
    if (!next) return { open: false, text: "Fermé", time: "horaires à confirmer" };

    var when;
    if (next.offset === 0) when = "";
    else if (next.offset === 1) when = "demain ";
    else when = DAYS[next.day] + " ";

    return {
      open: false,
      text: "Fermé",
      time: "ouvre " + when + "à " + hhmm(next.at)
    };
  }

  function paintStatus() {
    var now = new Date();
    var label = statusLabel(now);
    var nodes = document.querySelectorAll("[data-status]");

    Array.prototype.forEach.call(nodes, function (node) {
      node.setAttribute("data-open", label.open ? "true" : "false");
      var text = node.querySelector("[data-status-text]");
      var time = node.querySelector("[data-status-time]");
      if (text) text.textContent = label.text;
      if (time) time.textContent = label.time;
    });
  }

  /* ---------- Jour courant dans le tableau des horaires ------------------- */
  function markToday() {
    var rows = document.querySelectorAll("[data-hours] .hours-row");
    var today = new Date().getDay();

    Array.prototype.forEach.call(rows, function (row) {
      var isToday = Number(row.getAttribute("data-day")) === today;
      row.classList.toggle("is-today", isToday);
      if (isToday) row.setAttribute("aria-current", "date");
      else row.removeAttribute("aria-current");
    });
  }

  /* ---------- En-tête collant -------------------------------------------- */
  function headerShadow() {
    var header = document.querySelector("[data-header]");
    if (!header) return;

    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Menu mobile ------------------------------------------------ */
  function mobileMenu() {
    var burger = document.querySelector(".burger");
    var menu = document.getElementById("menu-mobile");
    if (!burger || !menu) return;

    function close() {
      burger.setAttribute("aria-expanded", "false");
      burger.setAttribute("aria-label", "Ouvrir le menu");
      menu.classList.remove("is-open");
    }

    burger.addEventListener("click", function () {
      var open = burger.getAttribute("aria-expanded") === "true";
      burger.setAttribute("aria-expanded", open ? "false" : "true");
      burger.setAttribute("aria-label", open ? "Ouvrir le menu" : "Fermer le menu");
      menu.classList.toggle("is-open", !open);
    });

    Array.prototype.forEach.call(menu.querySelectorAll("a"), function (link) {
      link.addEventListener("click", close);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        close();
        burger.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) close();
    });
  }

  /* ---------- Apparition au défilement ----------------------------------- */
  function reveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });

    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  }

  /* ---------- Inclinaison de la carte 3D --------------------------------- */
  function mapTilt() {
    var stage = document.querySelector(".map-stage");
    var scene = document.querySelector("[data-tilt]");
    if (!stage || !scene) return;

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fine = window.matchMedia("(pointer: fine)").matches;
    if (reduce || !fine) return;

    var MAX = 5.5;

    function move(e) {
      var r = stage.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      scene.style.transform =
        "rotateX(" + (-py * MAX).toFixed(2) + "deg) " +
        "rotateY(" + (px * MAX).toFixed(2) + "deg) " +
        "translateZ(0)";
    }

    function reset() { scene.style.transform = ""; }

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", reset);
  }

  /* ---------- Onglets de la carte ---------------------------------------- */
  function mapTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function select(tab) {
      tabs.forEach(function (t) {
        var selected = t === tab;
        t.setAttribute("aria-selected", selected ? "true" : "false");
        t.tabIndex = selected ? 0 : -1;

        var pane = document.getElementById(t.getAttribute("aria-controls"));
        if (!pane) return;
        pane.hidden = !selected;

        if (selected) {
          var frame = pane.querySelector("iframe[data-src]");
          if (frame && !frame.getAttribute("src")) {
            frame.setAttribute("src", frame.getAttribute("data-src"));
          }
        }
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () { select(tab); });

      tab.addEventListener("keydown", function (e) {
        var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var next = tabs[(index + dir + tabs.length) % tabs.length];
        next.focus();
        select(next);
      });
    });
  }

  /* ---------- Méga-barre -------------------------------------------------- */
  function megaBar() {
    var bar = document.querySelector("[data-megabar]");
    if (!bar) return;

    var groups = Array.prototype.slice.call(bar.querySelectorAll("details.mega"));

    function closeAll(except) {
      groups.forEach(function (d) {
        if (d !== except) d.open = false;
      });
    }

    groups.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) closeAll(d);
      });
    });

    document.addEventListener("click", function (e) {
      if (!bar.contains(e.target)) closeAll(null);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var open = groups.filter(function (d) { return d.open; });
      if (!open.length) return;
      var first = open[0].querySelector("summary");
      closeAll(null);
      if (first) first.focus();
    });
  }

  /* ---------- Année du pied de page -------------------------------------- */
  function year() {
    var now = new Date().getFullYear();
    Array.prototype.forEach.call(document.querySelectorAll("[data-year]"), function (el) {
      el.textContent = String(now);
    });
  }

  /* ---------- Démarrage --------------------------------------------------- */
  function init() {
    paintStatus();
    markToday();
    headerShadow();
    mobileMenu();
    reveal();
    mapTilt();
    mapTabs();
    megaBar();
    year();

    // Le statut se rafraîchit tout seul, sans rechargement.
    window.setInterval(paintStatus, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

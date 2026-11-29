/* ==========================================================================
   Zolpan Tarbes — annuaire des points de vente
   La liste est construite dans le navigateur depuis assets/stores-data.js :
   une seule source pour l'annuaire et la carte 3D, 283 magasins, aucun HTML
   dupliqué. Le filtre est local, accents et casse neutralisés.
   ========================================================================== */
(function () {
  "use strict";

  var STORES = window.ZOLPAN_STORES || [];

  /* b : 0 = Zolpan seul, 1 = Tollens seul, 2 = les deux enseignes. */
  var BRAND = {
    0: { cls: "pdv-brand--z", text: "Z", label: "Zolpan" },
    1: { cls: "pdv-brand--t", text: "T", label: "Tollens" },
    2: { cls: "pdv-brand--zt", text: "ZT", label: "Zolpan et Tollens" }
  };

  function norm(s) {
    return String(s == null ? "" : s).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  /* Un numero affichable peut etre suisse, polonais, monégasque ou franc :
     on ne garde que les chiffres, en conservant le + international. */
  function telHref(phone) {
    var raw = String(phone || "").trim();
    var plus = raw.charAt(0) === "+";
    var digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    return "tel:" + (plus ? "+" : "") + digits;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function letterOf(name) {
    var n = norm(name);
    var c = n.charAt(0).toUpperCase();
    return /[A-Z]/.test(c) ? c : "#";
  }

  function rowHtml(store) {
    var brand = BRAND[store.b] || BRAND[0];
    var tel = telHref(store.p);
    var name = escapeHtml(store.n);
    var addr = escapeHtml(store.a);
    var phone = escapeHtml(store.p);

    var badge = '<span class="pdv-brand ' + brand.cls + '" aria-hidden="true">' +
      brand.text + '</span>';

    var phoneHtml = tel
      ? '<a class="pdv-phone" href="' + tel + '">' + phone + "</a>"
      : '<span class="pdv-phone">—</span>';

    var fiche = store.u
      ? '<a class="pdv-fiche" href="' + escapeHtml(store.u) +
        '" target="_blank" rel="noopener" aria-label="Fiche du magasin ' +
        name + ' sur zolpan.fr">Fiche</a>'
      : "";

    return '<div class="pdv-row" data-b="' + store.b + '" data-s="' +
      escapeHtml(norm(store.n + " " + store.a + " " + store.p)) + '">' +
      badge +
      '<span class="pdv-city">' + name + "</span>" +
      '<span class="pdv-addr">' + addr + "</span>" +
      phoneHtml + fiche +
      "</div>";
  }

  function render(list) {
    var sorted = STORES.slice().sort(function (a, b) {
      return String(a.n).localeCompare(String(b.n), "fr", { sensitivity: "base" });
    });

    var html = "";
    var currentLetter = "";

    sorted.forEach(function (store) {
      var letter = letterOf(store.n);
      if (letter !== currentLetter) {
        if (currentLetter) html += "</div>";
        html += '<h3 class="pdv-letter" id="l-' + letter + '">' + letter + "</h3>" +
          '<div class="pdv-group">';
        currentLetter = letter;
      }
      html += rowHtml(store);
    });
    if (currentLetter) html += "</div>";

    list.innerHTML = html;
  }

  function init() {
    var input = document.getElementById("pdv-q");
    var list = document.getElementById("pdv-list");
    var count = document.getElementById("pdv-count");
    var empty = document.getElementById("pdv-empty");
    if (!input || !list) return;

    render(list);

    var rows = Array.prototype.slice.call(list.querySelectorAll(".pdv-row"));
    var groups = Array.prototype.slice.call(list.querySelectorAll(".pdv-group"));
    var filters = Array.prototype.slice.call(document.querySelectorAll(".pdv-filter"));
    var total = rows.length;
    var brand = "all";

    /* Les compteurs des pastilles viennent des données, pas d'un chiffre
       recopié à la main : 266 Zolpan et 249 Tollens sur 283 magasins. */
    var counts = {
      all: STORES.length,
      z: STORES.filter(function (s) { return s.b !== 1; }).length,
      t: STORES.filter(function (s) { return s.b !== 0; }).length
    };
    Array.prototype.forEach.call(document.querySelectorAll("[data-brand-count]"), function (el) {
      var key = el.getAttribute("data-brand-count");
      if (counts[key] != null) el.textContent = counts[key];
    });

    function matchesBrand(row) {
      if (brand === "all") return true;
      var b = row.getAttribute("data-b");
      if (brand === "z") return b === "0" || b === "2";
      return b === "1" || b === "2";
    }

    function apply() {
      var q = norm(input.value).slice(0, 80);
      var terms = q ? q.split(" ").filter(Boolean) : [];
      var shown = 0;

      rows.forEach(function (row) {
        var ok = matchesBrand(row);
        if (ok) {
          var hay = row.getAttribute("data-s") || "";
          for (var i = 0; i < terms.length; i++) {
            if (hay.indexOf(terms[i]) === -1) { ok = false; break; }
          }
        }
        row.hidden = !ok;
        if (ok) shown++;
      });

      /* Une lettre ne s'affiche que si son groupe garde au moins une ligne. */
      groups.forEach(function (group) {
        var any = group.querySelector(".pdv-row:not([hidden])");
        group.hidden = !any;
        var letter = group.previousElementSibling;
        if (letter && letter.classList.contains("pdv-letter")) letter.hidden = !any;
      });

      if (count) {
        count.textContent = shown === total ? total + " magasins" : shown + " sur " + total;
      }
      if (empty) empty.hidden = shown !== 0;
    }

    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        brand = btn.getAttribute("data-brand") || "all";
        filters.forEach(function (other) {
          other.setAttribute("aria-pressed", other === btn ? "true" : "false");
        });
        apply();
      });
    });

    input.addEventListener("input", apply);
    input.addEventListener("search", apply);

    apply();

    /* Un lien direct vers #l-T ouvre la liste sur la lettre demandée. */
    var hash = window.location.hash;
    if (/^#l-[A-Z]$/.test(hash)) {
      var target = document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

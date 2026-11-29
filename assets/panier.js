/* ============================================================================
   panier.js — panier du magasin Zolpan Tarbes
   ----------------------------------------------------------------------------
   Panier local (localStorage), sans compte et sans serveur : la commande est
   préparée dans le navigateur, puis transmise au magasin. Persiste entre les
   pages et entre les visites.

   API publique : window.PANIER
     .lire()                     -> [{ ref, vol, qte, p }]
     .ajouter(ref, vol, qte)     -> bool
     .changerQte(ref, vol, qte)
     .retirer(ref, vol)
     .vider()
     .nb()                       -> nombre d'articles
     .total()                    -> montant TTC

   Événement émis sur document à chaque changement : "panier:change".
   ========================================================================== */
(function () {
  "use strict";

  var CLE = "zolpan-panier-v1";
  var TVA = 0.20;

  function litStockage() {
    try {
      var brut = window.localStorage.getItem(CLE);
      if (!brut) { return []; }
      var v = JSON.parse(brut);
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  function ecritStockage(lignes) {
    try {
      window.localStorage.setItem(CLE, JSON.stringify(lignes));
    } catch (e) {
      /* Mode privé ou quota plein : le panier reste en mémoire pour la page. */
    }
  }

  /* Enrichit chaque ligne avec le produit et le conditionnement courants.
     Un produit retiré du catalogue disparaît du panier au lieu de casser. */
  function enrichit(lignes) {
    var cat = window.CATALOGUE;
    if (!cat) { return []; }
    var out = [];
    for (var i = 0; i < lignes.length; i++) {
      var l = lignes[i];
      var p = cat.parRef(l.ref);
      if (!p) { continue; }
      var c = null;
      for (var j = 0; j < p.condos.length; j++) {
        if (p.condos[j].vol === l.vol) { c = p.condos[j]; break; }
      }
      if (!c) { continue; }
      out.push({ ref: p.ref, vol: c.vol, qte: l.qte, p: p, prix: c.prix });
    }
    return out;
  }

  function emet() {
    try {
      document.dispatchEvent(new CustomEvent("panier:change", { detail: PANIER.nb() }));
    } catch (e) {
      /* Navigateur sans CustomEvent : l'affichage se met à jour au chargement. */
    }
  }

  var PANIER = {
    lire: function () { return enrichit(litStockage()); },

    nb: function () {
      return litStockage().reduce(function (s, l) { return s + l.qte; }, 0);
    },

    total: function () {
      return this.lire().reduce(function (s, l) { return s + l.prix * l.qte; }, 0);
    },

    ajouter: function (ref, vol, qte) {
      var p = window.CATALOGUE && window.CATALOGUE.parRef(ref);
      if (!p) { return false; }
      var ok = false;
      for (var i = 0; i < p.condos.length; i++) {
        if (p.condos[i].vol === vol) { ok = true; break; }
      }
      if (!ok) { return false; }

      var q = Math.max(1, Math.min(99, parseInt(qte, 10) || 1));
      var lignes = litStockage();
      var trouve = false;
      for (var k = 0; k < lignes.length; k++) {
        if (lignes[k].ref === p.ref && lignes[k].vol === vol) {
          lignes[k].qte = Math.min(99, lignes[k].qte + q);
          trouve = true;
          break;
        }
      }
      if (!trouve) { lignes.push({ ref: p.ref, vol: vol, qte: q }); }
      ecritStockage(lignes);
      emet();
      return true;
    },

    changerQte: function (ref, vol, qte) {
      /* Bornes dures : une quantite hors [1,99] est ramenee dans le panier,
         jamais supprimee ni negative. La suppression a son propre bouton. */
      var q = Math.max(1, Math.min(99, parseInt(qte, 10) || 1));
      var lignes = litStockage();
      var out = [];
      for (var i = 0; i < lignes.length; i++) {
        var l = lignes[i];
        if (l.ref === ref && l.vol === vol) { l.qte = q; }
        out.push(l);
      }
      ecritStockage(out);
      emet();
    },

    retirer: function (ref, vol) {
      ecritStockage(litStockage().filter(function (l) {
        return !(l.ref === ref && l.vol === vol);
      }));
      emet();
    },

    vider: function () {
      ecritStockage([]);
      emet();
    }
  };

  window.PANIER = PANIER;

  /* --------------------------------------------------------------- Affichage */

  function euros(n) {
    return n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " €";
  }
  window.PANIER.euros = euros;

  function majCompteur() {
    var n = PANIER.nb();
    var els = document.querySelectorAll("[data-panier-nb]");
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = n;
      els[i].hidden = n === 0;
    }
    var liens = document.querySelectorAll("[data-panier-lien]");
    for (var j = 0; j < liens.length; j++) {
      liens[j].setAttribute("aria-label",
        n === 0 ? "Panier vide" : "Panier, " + n + " article" + (n > 1 ? "s" : ""));
    }
  }

  /* Bouton panier injecté dans l'en-tête, sur toutes les pages. */
  function poseBouton() {
    var actions = document.querySelector(".header-actions");
    if (!actions || actions.querySelector("[data-panier-lien]")) { return; }
    var a = document.createElement("a");
    a.className = "header-cart";
    a.href = "panier.html";
    a.setAttribute("data-panier-lien", "");
    a.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M6 6h15l-1.6 9H7.4L6 6Z"/><path d="M6 6 5 2H2"/>' +
      '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>' +
      '<span class="header-cart-nb" data-panier-nb hidden>0</span>';
    var devis = actions.querySelector(".header-devis");
    if (devis) { actions.insertBefore(a, devis); } else { actions.appendChild(a); }
  }

  /* Ligne du menu mobile. */
  function poseLienMobile() {
    var menu = document.getElementById("menu-mobile");
    if (!menu || menu.querySelector("[data-panier-lien]")) { return; }
    var wrap = menu.querySelector(".wrap") || menu;
    var a = document.createElement("a");
    a.href = "panier.html";
    a.setAttribute("data-panier-lien", "");
    a.textContent = "Panier";
    var btn = wrap.querySelector(".btn");
    if (btn) { wrap.insertBefore(a, btn); } else { wrap.appendChild(a); }
  }

  /* Bandeau de confirmation après un ajout. */
  var toastTimer = null;
  function toast(html) {
    var t = document.getElementById("panier-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "panier-toast";
      t.className = "panier-toast";
      t.setAttribute("role", "status");
      t.setAttribute("aria-live", "polite");
      document.body.appendChild(t);
    }
    t.innerHTML = html;
    t.classList.add("is-on");
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 3600);
  }
  window.PANIER.toast = toast;

  /* Délégation : tout bouton [data-ajouter] ajoute au panier. */
  function brancheAjouts() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-ajouter]");
      if (!btn) { return; }
      e.preventDefault();
      var ref = btn.getAttribute("data-ajouter");
      var vol = btn.getAttribute("data-vol") || "";
      var qte = btn.getAttribute("data-qte") || 1;
      if (vol) {
        if (PANIER.ajouter(ref, vol, qte)) {
          toast("Ajouté au panier — <a href=\"panier.html\">voir le panier</a>");
        }
        return;
      }
      /* Pas de volume sur le bouton : on renvoie vers la fiche pour choisir. */
      var p = window.CATALOGUE && window.CATALOGUE.parRef(ref);
      if (p) { window.location.href = "produit.html?p=" + encodeURIComponent(p.slug); }
    });
  }

  function demarre() {
    poseBouton();
    poseLienMobile();
    majCompteur();
    brancheAjouts();
    document.addEventListener("panier:change", majCompteur);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarre);
  } else {
    demarre();
  }
})();

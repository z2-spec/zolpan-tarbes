/* ============================================================================
   panier.js — panier du magasin Zolpan Tarbes
   ----------------------------------------------------------------------------
   Panier local (localStorage), sans compte et sans serveur : la commande est
   préparée dans le navigateur, puis transmise au magasin. Persiste entre les
   pages et entre les visites.

   API publique : window.PANIER
     .lire()                     -> [{ ref, vol, qte, p, prix }]
     .ajouter(ref, vol, qte)     -> bool
     .changerQte(ref, vol, qte)
     .retirer(ref, vol)
     .vider()
     .remplacer(liste)           -> bool, restaure un panier complet
     .nb()                       -> nombre d'articles
     .total()                    -> montant TTC
     .euros(n)                   -> "1 234,50 €"
     .toast({titre, detail})     -> bandeau de confirmation

   Événement émis sur document à chaque changement : "panier:change".
   ========================================================================== */
(function () {
  "use strict";

  var CLE = "zolpan-panier-v1";

  /* Le contenu de localStorage n'est pas une donnee de confiance : n'importe
     qui ouvre la console peut y ecrire ce qu'il veut, et un site tiers ne peut
     pas y toucher mais une extension de navigateur si. Chaque ligne est donc
     ramenee a sa forme attendue avant d'entrer dans le panier : ref et vol en
     chaine courte, qte en entier de 1 a 99. Une ligne qui ne s'y plie pas est
     jetee — elle ne casse pas la page et ne peut rien injecter. */
  var REF_MAX = 64;
  var VOL_MAX = 32;

  function entierQte(v) {
    var n = typeof v === "number" ? v : parseInt(v, 10);
    if (!isFinite(n)) { return 0; }
    n = Math.floor(n);
    if (n < 1) { return 0; }
    return n > 99 ? 99 : n;
  }

  function chaineCourte(v, max) {
    return typeof v === "string" && v.length > 0 && v.length <= max ? v : null;
  }

  function litStockage() {
    try {
      var brut = window.localStorage.getItem(CLE);
      if (!brut) { return []; }
      var v = JSON.parse(brut);
      if (!Array.isArray(v)) { return []; }

      var out = [];
      var vus = {};
      for (var i = 0; i < v.length && out.length < 200; i++) {
        var l = v[i];
        if (!l || typeof l !== "object") { continue; }
        var ref = chaineCourte(l.ref, REF_MAX);
        var vol = chaineCourte(l.vol, VOL_MAX);
        var qte = entierQte(l.qte);
        if (!ref || !vol || !qte) { continue; }
        var cle = ref + "\u0000" + vol;
        if (vus[cle]) { continue; }
        vus[cle] = true;
        out.push({ ref: ref, vol: vol, qte: qte });
      }
      return out;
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
      /* Deuxieme verrou : enrichit() peut recevoir une liste qui n'a pas
         traverse litStockage(). La quantite ressort toujours entiere et
         bornee, le prix toujours celui du catalogue - jamais celui du
         stockage. */
      var q = entierQte(l.qte);
      if (!q) { continue; }
      out.push({ ref: p.ref, vol: c.vol, qte: q, p: p, prix: c.prix });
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
      /* On compte ce que le panier affiche vraiment : une ligne dont la
         reference n'existe plus au catalogue ne doit pas gonfler le badge. */
      return this.lire().reduce(function (s, l) { return s + l.qte; }, 0);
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
    },

    /* Restauration apres un vidage : la liste vient de la page, pas du
       stockage, mais elle traverse les memes bornes qu'une lecture — ref et
       vol en chaine courte, qte ramenee dans [1,99], reference absente du
       catalogue jetee, doublon fusionne. Retourne false si rien n'a pu etre
       remis, pour que l'appelant ne fete pas une restauration vide. */
    remplacer: function (liste) {
      if (!liste || typeof liste.length !== "number") { return false; }
      var cat = window.CATALOGUE;
      var out = [];
      var vus = {};
      for (var i = 0; i < liste.length && out.length < 200; i++) {
        var l = liste[i];
        if (!l || typeof l !== "object") { continue; }
        var ref = chaineCourte(l.ref, REF_MAX);
        var vol = chaineCourte(l.vol, VOL_MAX);
        var qte = entierQte(l.qte);
        if (!ref || !vol || !qte) { continue; }

        if (cat) {
          var p = cat.parRef(ref);
          if (!p) { continue; }
          var connu = false;
          for (var j = 0; j < p.condos.length; j++) {
            if (p.condos[j].vol === vol) { connu = true; break; }
          }
          if (!connu) { continue; }
          ref = p.ref;
        }

        if (vus[ref + "\u0000" + vol]) {
          for (var k = 0; k < out.length; k++) {
            if (out[k].ref === ref && out[k].vol === vol) {
              out[k].qte = Math.min(99, out[k].qte + qte);
              break;
            }
          }
          continue;
        }
        vus[ref + "\u0000" + vol] = true;
        out.push({ ref: ref, vol: vol, qte: qte });
      }

      ecritStockage(out);
      emet();
      return out.length > 0;
    }
  };

  window.PANIER = PANIER;

  /* --------------------------------------------------------------- Affichage */

  function euros(n) {
    /* Un montant non fini (NaN, Infinity) afficherait "NaN" ou casse toFixed.
       Le panier ne devrait jamais en produire, mais l'affichage ne doit pas
       dependre de cette promesse. */
    if (typeof n !== "number" || !isFinite(n)) { n = 0; }
    return n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " €";
  }
  PANIER.euros = euros;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function estPagePanier() {
    return !!document.getElementById("cart-form");
  }

  /* ------------------------------------------------- Bouton d'en-tete + volet */

  var pop = null;
  var volet = null;

  function poseBouton() {
    var actions = document.querySelector(".header-actions");
    if (!actions) { return; }
    if (actions.querySelector("[data-panier-lien]")) {
      pop = actions.querySelector(".cart-pop");
      volet = document.getElementById("mini-panier");
      return;
    }

    pop = document.createElement("div");
    pop.className = "cart-pop";

    var a = document.createElement("a");
    a.className = "header-cart";
    a.href = "panier.html";
    a.setAttribute("data-panier-lien", "");
    a.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M6 6h15l-1.6 9H7.4L6 6Z"/><path d="M6 6 5 2H2"/>' +
      '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>' +
      '<span class="header-cart-lbl">Panier</span>' +
      '<span class="header-cart-nb" data-panier-nb hidden>0</span>';

    volet = document.createElement("div");
    volet.className = "mini-panier";
    volet.id = "mini-panier";
    volet.setAttribute("aria-hidden", "true");
    volet.innerHTML = '<div class="mini-inner" id="mini-inner"></div>';

    pop.appendChild(a);
    pop.appendChild(volet);

    var devis = actions.querySelector(".header-devis");
    if (devis) { actions.insertBefore(pop, devis); } else { actions.appendChild(pop); }
  }

  function majVolet() {
    var box = document.getElementById("mini-inner");
    if (!box) { return; }
    var lignes = PANIER.lire();
    var nb = lignes.reduce(function (s, l) { return s + l.qte; }, 0);

    volet.setAttribute("aria-hidden", nb === 0 ? "true" : "false");
    volet.setAttribute("data-vide", nb === 0 ? "1" : "0");

    if (!nb) {
      box.innerHTML =
        '<p class="mini-head">Votre panier</p>' +
        '<p class="mini-vide">Rien dedans pour le moment. Le catalogue compte cinquante références.</p>' +
        '<div class="mini-actions"><a class="btn btn--sm" href="catalogue.html">Ouvrir le catalogue</a></div>';
      return;
    }

    var vus = lignes.slice(0, 3).map(function (l) {
      return '<li class="mini-ligne">' +
        '<img src="' + esc(l.p.photo) + '-480.jpg" alt="" width="480" height="270" loading="lazy" decoding="async">' +
        '<span class="mini-ligne-txt">' +
          '<strong>' + esc(l.p.nom) + '</strong>' +
          '<span>' + esc(l.qte) + ' × ' + esc(l.vol) + '</span>' +
        '</span>' +
        '<em>' + euros(l.prix * l.qte) + '</em>' +
      '</li>';
    }).join("");

    var reste = lignes.length - 3;
    var plus = reste > 0 ? '<p class="mini-plus">et ' + reste + ' autre' + (reste > 1 ? "s" : "") + ' référence' + (reste > 1 ? "s" : "") + '</p>' : "";

    box.innerHTML =
      '<p class="mini-head">Votre panier <span>' + nb + ' article' + (nb > 1 ? "s" : "") + '</span></p>' +
      '<ul class="mini-lignes">' + vus + '</ul>' + plus +
      '<p class="mini-total"><span>Total TTC</span><strong>' + euros(PANIER.total()) + '</strong></p>' +
      '<p class="mini-note">Prix de comptoir indicatifs · retrait Chemin de Cognac</p>' +
      '<div class="mini-actions">' +
        '<a class="btn btn--sm btn--outline" href="panier.html">Voir le panier</a>' +
        '<a class="btn btn--sm" href="panier.html#cart-form">Commander</a>' +
      '</div>';
  }

  /* ------------------------------------------------------- Barre mobile basse */

  var dock = null;

  function poseDock() {
    if (estPagePanier()) { return; }
    if (dock) { return; }
    dock = document.createElement("a");
    dock.className = "cart-dock";
    dock.href = "panier.html";
    dock.setAttribute("data-panier-lien", "");
    dock.innerHTML =
      '<span class="dock-ico" aria-hidden="true">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h15l-1.6 9H7.4L6 6Z"/>' +
        '<path d="M6 6 5 2H2"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>' +
        '<span class="dock-nb" data-panier-nb hidden>0</span>' +
      '</span>' +
      '<span class="dock-txt"><strong id="dock-nb">0 article</strong><span id="dock-total">0,00 €</span></span>' +
      '<span class="dock-cta">Voir le panier</span>';
    document.body.appendChild(dock);
  }

  function majDock() {
    if (!dock) { return; }
    var nb = PANIER.nb();
    var actif = nb > 0;
    dock.classList.toggle("is-on", actif);
    document.body.classList.toggle("has-dock", actif);
    if (!actif) { return; }
    document.getElementById("dock-nb").textContent = nb + (nb > 1 ? " articles" : " article");
    document.getElementById("dock-total").textContent = euros(PANIER.total());
  }

  /* ---------------------------------------------------------------- Compteurs */

  function majCompteur() {
    var n = PANIER.nb();
    var els = document.querySelectorAll("[data-panier-nb]");
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = n;
      els[i].hidden = n === 0;
    }
    /* Pas d'aria-label ici : le nom accessible vient du texte visible, la
       pastille comprise. Un libelle different du texte affiche declenche le
       conflit label-content-name-mismatch et desoriente les lecteurs d'ecran. */
    if (pop) { pop.classList.toggle("has-items", n > 0); }
    majVolet();
    majDock();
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

  /* ------------------------------------------------------- Bandeau de ajout */

  var toastTimer = null;

  function masqueToast(t) {
    t.classList.remove("is-on");
    t.setAttribute("aria-hidden", "true");
  }

  /* Accepte {titre, detail} ou une chaîne HTML (ancienne signature). */
  function toast(arg) {
    var titre = "Ajouté au panier";
    var detail = "";

    if (typeof arg === "string") {
      detail = arg;
    } else if (arg) {
      titre = arg.titre || titre;
      detail = arg.detail || "";
    }

    var t = document.getElementById("panier-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "panier-toast";
      t.className = "panier-toast";
      t.setAttribute("role", "status");
      t.setAttribute("aria-live", "polite");
      t.addEventListener("mouseenter", function () {
        if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
      });
      t.addEventListener("mouseleave", function () {
        if (toastTimer) { clearTimeout(toastTimer); }
        toastTimer = setTimeout(function () { masqueToast(t); }, 1800);
      });
      document.body.appendChild(t);
    }

    /* Le contenu est reconstruit a chaque ajout : la barre de progression
       repart de zero sans jouer sur les classes. */
    t.innerHTML =
      '<span class="pt-ico" aria-hidden="true">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
        'stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>' +
      '</span>' +
      '<span class="pt-txt">' +
        '<strong>' + esc(titre) + '</strong>' +
        (detail ? '<span>' + esc(detail) + '</span>' : "") +
      '</span>' +
      '<a class="pt-cta" href="panier.html">Voir</a>' +
      '<button type="button" class="pt-x" aria-label="Fermer la confirmation">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
        'stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
      '</button>' +
      '<span class="pt-bar" aria-hidden="true"></span>';

    t.classList.add("is-on");
    t.setAttribute("aria-hidden", "false");

    t.querySelector(".pt-x").addEventListener("click", function () {
      if (toastTimer) { clearTimeout(toastTimer); }
      masqueToast(t);
    });

    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { masqueToast(t); }, 4600);
  }
  PANIER.toast = toast;

  /* Délégation : tout bouton [data-ajouter] ajoute au panier. */
  function brancheAjouts() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-ajouter]");
      if (!btn) { return; }
      e.preventDefault();
      var ref = btn.getAttribute("data-ajouter");
      var vol = btn.getAttribute("data-vol") || "";
      var qte = btn.getAttribute("data-qte") || 1;

      if (!vol) {
        /* Pas de volume sur le bouton : on renvoie vers la fiche pour choisir. */
        var pf = window.CATALOGUE && window.CATALOGUE.parRef(ref);
        if (pf) { window.location.href = "p/" + encodeURIComponent(pf.slug) + ".html"; }
        return;
      }

      var q = Math.max(1, Math.min(99, parseInt(qte, 10) || 1));
      if (PANIER.ajouter(ref, vol, q)) {
        var p = window.CATALOGUE && window.CATALOGUE.parRef(ref);
        toast({
          titre: "Ajouté au panier",
          detail: p
            ? q + " × " + p.nom + " · " + vol
            : q + " article"
        });
      }
    });
  }

  function demarre() {
    poseBouton();
    poseLienMobile();
    poseDock();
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

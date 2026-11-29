/* ============================================================================
   catalogue.js — grille du catalogue, filtres et recherche
   ----------------------------------------------------------------------------
   Rend les cartes produit depuis window.CATALOGUE, applique le filtre de
   famille, la recherche plein texte et le tri. L'état vit dans l'URL
   (?famille=sols) pour que le lien soit partageable et indexable.
   ========================================================================== */
(function () {
  "use strict";

  var grille, vide, compteur;
  var etat = { famille: "", q: "", tri: "famille" };

  function euros(n) { return window.PANIER.euros(n); }

  /* Les champs produit viennent de produits-data.js, un fichier de donnees.
     Un guillemet oublie dans une fiche casserait la carte : on echappe avant
     de composer le HTML, comme partout ailleurs sur le site. */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function normalise(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  /* Texte dans lequel la recherche mord. */
  function graine(p) {
    if (p._graine) { return p._graine; }
    p._graine = normalise([
      p.nom, p.marque, p.finition, p.aspect, p.supports, p.desc,
      p.ref, p.teinte,
      (window.CATALOGUE.famille(p.famille) || {}).nom || ""
    ].join(" "));
    return p._graine;
  }

  function carte(p) {
    var fam = window.CATALOGUE.famille(p.famille) || { court: "" };
    var prix = window.CATALOGUE.prixMin(p);
    var multi = p.condos.length > 1;

    var a = document.createElement("article");
    a.className = "pcard";
    a.setAttribute("data-ref", p.ref);

    a.innerHTML =
      '<a class="pcard-media" href="produit.html?p=' + encodeURIComponent(p.slug) + '" aria-label="' + esc(p.nom) + '">' +
        '<img src="' + esc(p.photo) + '-800.jpg" srcset="' + esc(p.photo) + '-480.jpg 480w, ' + esc(p.photo) + '-800.jpg 800w, ' + esc(p.photo) + '-1280.jpg 1280w" ' +
        'sizes="(max-width:640px) 90vw, (max-width:1100px) 45vw, 300px" alt="" width="800" height="450" loading="lazy" decoding="async">' +
        '<span class="pcard-fam">' + esc(fam.court) + '</span>' +
      '</a>' +
      '<div class="pcard-body">' +
        '<p class="pcard-marque">' + esc(p.marque) + ' · ' + esc(p.finition) + '</p>' +
        '<h2 class="pcard-nom"><a href="produit.html?p=' + encodeURIComponent(p.slug) + '">' + esc(p.nom) + '</a></h2>' +
        '<p class="pcard-desc">' + esc(p.aspect) + (p.rendement && p.rendement !== "—" ? " · " + esc(p.rendement) : "") + '</p>' +
        '<div class="pcard-foot">' +
          '<p class="pcard-prix">' +
            (multi ? '<span class="pcard-des">dès</span> ' : '') +
            euros(prix) +
            '<span class="pcard-ttc">TTC</span>' +
          '</p>' +
          '<button type="button" class="pcard-add" data-ajouter="' + esc(p.ref) + '"' +
            (multi ? '' : ' data-vol="' + esc(p.condos[0].vol) + '"') + '>' +
            (multi ? 'Choisir' : 'Ajouter') +
          '</button>' +
        '</div>' +
      '</div>';
    return a;
  }

  function filtre() {
    var cat = window.CATALOGUE;
    var q = normalise(etat.q);
    var mots = q ? q.split(" ").filter(Boolean) : [];

    var liste = cat.produits.filter(function (p) {
      if (etat.famille && p.famille !== etat.famille) { return false; }
      if (!mots.length) { return true; }
      var g = graine(p);
      for (var i = 0; i < mots.length; i++) {
        if (g.indexOf(mots[i]) === -1) { return false; }
      }
      return true;
    });

    if (etat.tri === "prix-asc") {
      liste.sort(function (a, b) { return cat.prixMin(a) - cat.prixMin(b); });
    } else if (etat.tri === "prix-desc") {
      liste.sort(function (a, b) { return cat.prixMin(b) - cat.prixMin(a); });
    } else if (etat.tri === "nom") {
      liste.sort(function (a, b) { return a.nom.localeCompare(b.nom, "fr"); });
    } else {
      /* Ordre du catalogue : familles dans l'ordre déclaré, produits dans
         l'ordre de saisie — c'est déjà l'ordre de window.CATALOGUE.produits. */
      liste.sort(function (a, b) {
        var fa = cat.familles.map(function (f) { return f.id; }).indexOf(a.famille);
        var fb = cat.familles.map(function (f) { return f.id; }).indexOf(b.famille);
        return fa - fb;
      });
    }
    return liste;
  }

  function rend() {
    var liste = filtre();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < liste.length; i++) { frag.appendChild(carte(liste[i])); }
    grille.textContent = "";
    grille.appendChild(frag);

    grille.hidden = liste.length === 0;
    vide.hidden = liste.length !== 0;

    var fam = etat.famille ? (window.CATALOGUE.famille(etat.famille) || {}).nom : "";
    compteur.textContent = liste.length === 0
      ? ""
      : liste.length + " référence" + (liste.length > 1 ? "s" : "") +
        (fam ? " · " + fam : "") + (etat.q ? " · « " + etat.q + " »" : "");
  }

  /* Compte par famille, affiché dans les pastilles. */
  function comptes() {
    var tous = window.CATALOGUE.produits;
    var n = {};
    tous.forEach(function (p) { n[p.famille] = (n[p.famille] || 0) + 1; });
    document.querySelectorAll("[data-nb]").forEach(function (el) {
      var k = el.getAttribute("data-nb");
      var v = k ? n[k] || 0 : tous.length;
      el.textContent = v;
    });
  }

  function pousseUrl() {
    var p = new URLSearchParams();
    if (etat.famille) { p.set("famille", etat.famille); }
    if (etat.q) { p.set("q", etat.q); }
    var s = p.toString();
    var url = location.pathname + (s ? "?" + s : "");
    history.replaceState(null, "", url);
  }

  function litUrl() {
    var p = new URLSearchParams(location.search);
    var f = p.get("famille") || "";
    if (f && !window.CATALOGUE.famille(f)) { f = ""; }
    etat.famille = f;
    etat.q = (p.get("q") || "").slice(0, 80);
    document.querySelectorAll(".chip[data-famille]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-famille") === f);
    });
    document.getElementById("shop-q").value = etat.q;
  }

  function branche() {
    document.querySelectorAll(".chip[data-famille]").forEach(function (b) {
      b.addEventListener("click", function () {
        etat.famille = b.getAttribute("data-famille");
        document.querySelectorAll(".chip[data-famille]").forEach(function (x) {
          x.classList.toggle("is-on", x === b);
        });
        rend(); pousseUrl();
      });
    });

    var q = document.getElementById("shop-q");
    var t = null;
    q.addEventListener("input", function () {
      if (t) { clearTimeout(t); }
      t = setTimeout(function () {
        etat.q = q.value.trim().slice(0, 80);
        rend(); pousseUrl();
      }, 180);
    });

    document.getElementById("shop-tri").addEventListener("change", function (e) {
      etat.tri = e.target.value;
      rend();
    });
  }

  function demarre() {
    grille = document.getElementById("shop-grid");
    vide = document.getElementById("shop-empty");
    compteur = document.getElementById("shop-count");
    if (!grille || !window.CATALOGUE) { return; }
    comptes();
    litUrl();
    branche();
    rend();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarre);
  } else {
    demarre();
  }
})();

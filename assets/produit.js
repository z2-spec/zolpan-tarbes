/* ============================================================================
   produit.js — fiche produit
   ----------------------------------------------------------------------------
   Lit ?p=<slug>, remplit la fiche, branche le choix du conditionnement, la
   quantité et l'ajout au panier, puis injecte le JSON-LD Product de la
   référence affichée. Si le slug est inconnu, la fiche renvoie au catalogue.
   ========================================================================== */
(function () {
  "use strict";

  var p = null;
  var condos = [];       /* conditionnements du produit affiché */
  var choisi = 0;        /* index du conditionnement sélectionné */

  /* Les fiches vitrines vivent dans p/ ; les pages de la racine dans /.
     racine porte le prefixe a appliquer a toute URL construite ici. */
  var racine = "";
  var slugFiche = "";

  function euros(n) { return window.PANIER.euros(n); }

  /* Les champs produit viennent de produits-data.js. Un guillemet oublie
     dans une fiche casserait la page : on echappe avant de composer le HTML. */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "": "&quot;", "'": "&#39;" }[c];
    });
  }

  function el(id) { return document.getElementById(id); }

  function setTexte(id, v) { var e = el(id); if (e) { e.textContent = v; } }

  /* --------------------------------------------------------------- Rendu */

  function rendCondos() {
    var box = el("pdp-condos");
    box.textContent = "";
    condos.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "condo" + (i === choisi ? " is-on" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", i === choisi ? "true" : "false");
      b.innerHTML =
        '<span class="condo-vol">' + esc(c.vol) + '</span>' +
        '<span class="condo-prix">' + euros(c.prix) + '</span>';
      b.addEventListener("click", function () {
        choisi = i;
        rendCondos();
        rendPrix();
      });
      box.appendChild(b);
    });
  }

  function rendPrix() {
    var c = condos[choisi];
    if (!c) { return; }
    var q = Math.max(1, parseInt(el("pdp-qte").value, 10) || 1);
    el("pdp-prix").textContent = euros(c.prix * q);
  }

  function rendSpecs() {
    var lignes = [
      ["Marque", p.marque],
      ["Famille", (window.CATALOGUE.famille(p.famille) || {}).nom || "—"],
      ["Finition", p.finition],
      ["Aspect", p.aspect],
      ["Supports", p.supports],
      ["Rendement", p.rendement],
      ["Teinte", p.teinte],
      ["Référence", p.ref]
    ];
    var tb = el("pdp-specs");
    tb.textContent = "";
    lignes.forEach(function (l) {
      if (!l[1] || l[1] === "—") { return; }
      var tr = document.createElement("tr");
      var th = document.createElement("th");
      th.setAttribute("scope", "row");
      th.textContent = l[0];
      var td = document.createElement("td");
      td.textContent = l[1];
      tr.appendChild(th);
      tr.appendChild(td);
      tb.appendChild(tr);
    });
  }

  function rendAtouts() {
    var ul = el("pdp-atouts");
    ul.textContent = "";
    (p.atouts || []).forEach(function (a) {
      var li = document.createElement("li");
      li.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' +
        '<span></span>';
      li.querySelector("span").textContent = a;
      ul.appendChild(li);
    });
  }

  function carteMini(q) {
    var a = document.createElement("article");
    a.className = "pcard pcard--mini";
    var lien = racine + "p/" + encodeURIComponent(q.slug) + ".html";
    a.innerHTML =
      '<a class="pcard-media" href="' + lien + '" aria-label="' + esc(q.nom) + '">' +
        '<img src="' + racine + esc(q.photo) + '-480.jpg" alt="" width="480" height="270" loading="lazy" decoding="async">' +
      '</a>' +
      '<div class="pcard-body">' +
        '<p class="pcard-marque">' + esc(q.marque) + ' · ' + esc(q.finition) + '</p>' +
        '<h3 class="pcard-nom"><a href="' + lien + '">' + esc(q.nom) + '</a></h3>' +
        '<p class="pcard-prix">' + euros(window.CATALOGUE.prixMin(q)) + '<span class="pcard-ttc">TTC</span></p>' +
      '</div>';
    return a;
  }

  function rendSimilaires() {
    var cat = window.CATALOGUE;
    var autres = cat.produits.filter(function (q) {
      return q.famille === p.famille && q.ref !== p.ref;
    }).slice(0, 4);

    var box = el("pdp-similaires");
    box.textContent = "";
    if (!autres.length) {
      el("pdp-similaire-sec").hidden = true;
      return;
    }
    var fam = cat.famille(p.famille);
    setTexte("pdp-fam-titre", fam ? fam.nom : "À voir aussi");
    autres.forEach(function (q) { box.appendChild(carteMini(q)); });
  }

  /* JSON-LD Product — injecté pour la référence affichée. Les fiches
     prerendues portent deja le leur (data-fiche) : on ne double pas. */
  function injecteJsonLd() {
    if (document.querySelector('script[type="application/ld+json"][data-fiche]')) { return; }
    var base = "https://z2-spec.github.io/zolpan-tarbes/";
    var page = base + "p/" + p.slug + ".html";
    var offre = condos.map(function (c) {
      return {
        "@type": "Offer",
        "name": p.nom + " — " + c.vol,
        "price": c.prix.toFixed(2),
        "priceCurrency": "EUR",
        "availability": "https://schema.org/InStock",
        "url": page,
        "seller": { "@id": base + "#magasin" }
      };
    });

    var data = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": ["HardwareStore", "PaintStore"],
          "@id": base + "#magasin",
          "name": "Zolpan Tarbes",
          "url": base,
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "Chemin de Cognac",
            "postalCode": "65000",
            "addressLocality": "Tarbes",
            "addressRegion": "Occitanie",
            "addressCountry": "FR"
          },
          "telephone": "+33562518080"
        },
        {
          "@type": "Product",
          "name": p.nom,
          "sku": p.ref,
          "brand": { "@type": "Brand", "name": p.marque },
          "category": (window.CATALOGUE.famille(p.famille) || {}).nom || "Peintures",
          "description": p.desc,
          "image": base + p.photo + "-1280.jpg",
          "url": page,
          "offers": offre
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Accueil", "item": base },
            { "@type": "ListItem", "position": 2, "name": "Catalogue", "item": base + "produits.html" },
            { "@type": "ListItem", "position": 3, "name": p.nom, "item": page }
          ]
        }
      ]
    };

    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  /* -------------------------------------------------------------- Événements */

  function branche() {
    el("pdp-add").addEventListener("click", function () {
      var c = condos[choisi];
      if (!c) { return; }
      var q = Math.max(1, Math.min(99, parseInt(el("pdp-qte").value, 10) || 1));
      if (window.PANIER.ajouter(p.ref, c.vol, q)) {
        window.PANIER.toast({
          titre: "Ajouté au panier",
          detail: q + " × " + esc(p.nom) + " · " + c.vol
        });
      }
    });

    document.querySelectorAll(".pdp-step").forEach(function (b) {
      b.addEventListener("click", function () {
        var input = el("pdp-qte");
        var v = Math.max(1, Math.min(99, (parseInt(input.value, 10) || 1) + parseInt(b.getAttribute("data-step"), 10)));
        input.value = v;
        rendPrix();
      });
    });

    el("pdp-qte").addEventListener("input", rendPrix);
  }

  /* ------------------------------------------------------------------ Démarrage */

  function introuvable() {
    var main = document.querySelector("main");
    main.innerHTML =
      '<section class="section"><div class="wrap" style="max-width:56ch; text-align:center;">' +
      '<span class="eyebrow">Référence inconnue</span>' +
      '<h1 style="margin-top:14px;">Ce produit n\'est pas au catalogue</h1>' +
      '<p class="lede" style="margin-top:16px;">La référence a peut-être changé. ' +
      'Le catalogue complet est à jour, et tout ce qui n\'y figure pas se commande au magasin.</p>' +
      '<div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-top:26px;">' +
      '<a class="btn" href="catalogue.html">Voir le catalogue</a>' +
      '<a class="btn btn--outline" href="tel:+33562518080">05 62 51 80 80</a>' +
      '</div></div></section>';
  }

  function demarre() {
    if (!window.CATALOGUE) { return; }

    /* La fiche prerendue porte son slug sur <body data-produit>. produit.html
       ne sert plus que de redirection, mais on accepte encore ?p= ici. */
    racine = (document.body && document.body.getAttribute("data-racine")) || "";
    slugFiche = (document.body && document.body.getAttribute("data-produit")) ||
                (new URLSearchParams(location.search).get("p") || "");

    p = window.CATALOGUE.parSlug[slugFiche];

    if (!p) {
      introuvable();
      return;
    }

    condos = p.condos.slice();
    choisi = 0;

    /* L'en-tete de page (titre, description, canonical, Open Graph, JSON-LD)
       est ecrit par outils\generer-fiches.ps1 et deja present dans le HTML.
       Ce fichier ne le reecrit pas : il ne fait que brancher l'interaction. */

    /* Fil d'Ariane */
    setTexte("fil-nom", p.nom);
    var fil = el("fil");
    if (fil) {
      fil.querySelectorAll("a")[1].setAttribute("href", racine + "produits.html#fam-" + p.famille);
    }

    /* Colonne visuelle */
    var img = el("pdp-img");
    img.src = racine + p.photo + "-800.jpg";
    img.srcset = racine + p.photo + "-480.jpg 480w, " + racine + p.photo + "-800.jpg 800w, " + racine + p.photo + "-1280.jpg 1280w";
    img.sizes = "(max-width:860px) 92vw, 520px";
    img.alt = p.nom + " — rendu de finition " + p.aspect.toLowerCase();

    /* Colonne texte */
    setTexte("pdp-marque", p.marque + " · " + p.finition);
    setTexte("pdp-nom", p.nom);
    setTexte("pdp-accroche", p.aspect + " · " + p.supports);
    setTexte("pdp-ref", p.ref);
    setTexte("pdp-desc", p.desc);

    rendCondos();
    rendPrix();
    rendSpecs();
    rendAtouts();
    rendSimilaires();
    branche();
    injecteJsonLd();

    var sec = el("pdp");
    if (sec) { sec.setAttribute("aria-busy", "false"); }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarre);
  } else {
    demarre();
  }
})();

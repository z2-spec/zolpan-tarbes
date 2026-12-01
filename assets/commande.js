/* ============================================================================
   commande.js — panier, totaux, règlement et envoi de la demande de retrait
   ----------------------------------------------------------------------------
   Rend le panier, gère les quantités et les suppressions, calcule les totaux,
   puis transmet la demande au magasin.

   Transmission : si le <form id="cart-form"> porte un data-endpoint non vide,
   la demande part en POST JSON vers cette URL (Formspree, Web3Forms, function
   maison — même contrat). Sans endpoint, rien n'est envoyé : la page prépare
   un récapitulatif et propose l'e-mail ou le téléphone. Le panier n'est vidé
   qu'après un envoi réel ou un retour de paiement confirmé.

   Règlement : deux modes, lus dans les radios name="reglement".
     comptoir  rien n'est débité en ligne, le magasin encaisse au retrait.
     carte     redirection vers la page du prestataire configurée dans
               paiement.js. Tant que PASSERELLE.url est vide, l'option reste
               visible mais désactivée, avec la raison écrite à côté.
   ========================================================================== */
(function () {
  "use strict";

  var TVA = 0.20;
  var CLE_BROUILLON = "zolpan-commande-v1";
  var lignes = [];
  /* Horodatage du chargement : un formulaire rempli en moins de 2,5 s n'a pas
     ete rempli par un humain. */
  var ouvertureForm = Date.now();
  /* Verrou de soumission : deux clics rapides ne doivent pas produire deux
     demandes. */
  var envoiEnCours = false;
  /* Vidage : la confirmation se fait dans la page, pas dans une boite du
     navigateur. viderArme porte l'etat, dernierPanier la sauvegarde qui
     permet d'annuler un vidage confirme. */
  var viderArme = false;
  var dernierPanier = null;

  function el(id) { return document.getElementById(id); }
  function euros(n) { return window.PANIER.euros(n); }

  /* Echappement : tout ce qui vient du formulaire traverse cette fonction
     avant d'entrer dans un innerHTML. Le nom saisi n'est pas du HTML. */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function totalTtc() {
    return lignes.reduce(function (s, l) { return s + l.prix * l.qte; }, 0);
  }

  function nbArticles() {
    return lignes.reduce(function (s, l) { return s + l.qte; }, 0);
  }

  /* ------------------------------------------------------------- Rendu panier */

  function ligneHtml(l) {
    return '' +
      '<article class="cline" data-ref="' + esc(l.ref) + '" data-vol="' + esc(l.vol) + '">' +
        '<a class="cline-media" href="p/' + encodeURIComponent(l.p.slug) + '.html" aria-label="' + esc(l.p.nom) + '">' +
          '<img src="' + esc(l.p.photo) + '-480.jpg" alt="" width="480" height="270" loading="lazy" decoding="async">' +
        '</a>' +
        '<div class="cline-body">' +
          '<p class="cline-marque">' + esc(l.p.marque) + ' · ' + esc(l.p.finition) + '</p>' +
          '<h3 class="cline-nom"><a href="p/' + encodeURIComponent(l.p.slug) + '.html">' + esc(l.p.nom) + '</a></h3>' +
          '<p class="cline-condo">' + esc(l.vol) + ' · ' + euros(l.prix) + ' l\'unité</p>' +
        '</div>' +
        '<div class="cline-qte">' +
          '<button type="button" class="cline-step" data-step="-1" aria-label="Diminuer la quantité">−</button>' +
          '<input type="number" class="cline-input" value="' + esc(l.qte) + '" min="1" max="99" step="1" aria-label="Quantité pour ' + esc(l.p.nom) + '">' +
          '<button type="button" class="cline-step" data-step="1" aria-label="Augmenter la quantité">+</button>' +
        '</div>' +
        '<p class="cline-total">' + euros(l.prix * l.qte) + '</p>' +
        '<button type="button" class="cline-del" aria-label="Retirer ' + esc(l.p.nom) + '">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg>' +
        '</button>' +
      '</article>';
  }

  function rend() {
    lignes = window.PANIER.lire();
    var vide = lignes.length === 0;

    el("cart-vide").hidden = !vide;
    el("cart").hidden = vide;
    el("cart-ok").hidden = true;
    var steps = el("cart-steps");
    if (steps) { steps.hidden = vide; }

    if (vide) {
      var cta = el("cart-envoyer");
      if (cta) { cta.disabled = true; }
      if (dernierPanier && dernierPanier.length) { montrUndo(); } else { cacheUndo(); }
      return;
    }

    /* Un article est revenu : la sauvegarde du vidage ne correspond plus au
       panier affiche, elle ne doit pas pouvoir le remplacer. */
    dernierPanier = null;
    viderArme = false;
    cacheUndo();

    el("cart-lignes").innerHTML = lignes.map(ligneHtml).join("");
    brancheLignes();
    rendActions();
    majTotaux();
  }

  /* Barre d'actions sous les articles. Deux etats : repos, puis confirmation
     nommee. Le focus suit le changement d'etat — il arrive sur le bouton de
     confirmation, revient sur "Vider le panier" apres annulation. */
  function rendActions() {
    var box = el("cart-actions");
    if (!box) { return; }

    if (!viderArme) {
      box.classList.remove("cart-actions--confirm");
      box.innerHTML =
        '<a class="btn btn--outline btn--sm" href="catalogue.html">Continuer les achats</a>' +
        '<button type="button" class="cart-vider" id="cart-vider">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg>' +
          '<span>Vider le panier</span>' +
        '</button>';
      el("cart-vider").addEventListener("click", function () {
        viderArme = true;
        rendActions();
      });
      return;
    }

    var n = nbArticles();
    box.classList.add("cart-actions--confirm");
    box.innerHTML =
      '<div class="cart-confirm" role="group" aria-label="Confirmer le vidage du panier">' +
        '<p class="cart-confirm-q">Vider ' +
          (n > 1 ? "les " + n + " articles" : "l'article") + ' du panier ?</p>' +
        '<div class="cart-confirm-btns">' +
          '<button type="button" class="btn btn--outline btn--sm" id="cart-vider-non">Annuler</button>' +
          '<button type="button" class="btn btn--danger btn--sm" id="cart-vider-oui">Oui, vider le panier</button>' +
        '</div>' +
      '</div>';

    el("cart-vider-non").addEventListener("click", annuleVider);
    el("cart-vider-oui").addEventListener("click", confirmeVider);
    el("cart-vider-oui").focus();
  }

  function annuleVider() {
    viderArme = false;
    rendActions();
    var b = el("cart-vider");
    if (b) { b.focus(); }
  }

  function confirmeVider() {
    /* On garde ref, vol et qte seuls : le prix et le produit seront relus au
       catalogue par PANIER.remplacer(). */
    dernierPanier = lignes.map(function (l) {
      return { ref: l.ref, vol: l.vol, qte: l.qte };
    });
    viderArme = false;
    window.PANIER.vider();
    rend();
    var b = el("cart-vide-undo-btn");
    if (b) { b.focus(); }
  }

  function montrUndo() {
    var box = el("cart-vide-undo");
    var txt = el("cart-vide-undo-txt");
    if (!box || !txt) { return; }
    var n = dernierPanier.reduce(function (s, l) { return s + l.qte; }, 0);
    txt.textContent = (n > 1 ? n + " articles retirés" : "1 article retiré") +
      " du panier. Vous pouvez revenir en arrière.";
    box.hidden = false;
  }

  function cacheUndo() {
    var box = el("cart-vide-undo");
    if (box) { box.hidden = true; }
  }

  function majTotaux() {
    var nb = nbArticles();
    var ttc = totalTtc();
    var tva = ttc - ttc / (1 + TVA);

    el("recap-nb").textContent = nb + (nb > 1 ? " articles" : " article");
    el("recap-ttc").textContent = euros(ttc);
    el("recap-tva").textContent = euros(tva);

    var blocNb = el("cart-nb");
    if (blocNb) { blocNb.textContent = nb + (nb > 1 ? " articles" : " article"); }

    var stepNb = el("step-nb");
    if (stepNb) { stepNb.textContent = nb + (nb > 1 ? " articles" : " article"); }

    var cta = el("cart-envoyer");
    if (cta) { cta.disabled = false; }

    majCta();
  }

  function brancheLignes() {
    el("cart-lignes").querySelectorAll(".cline").forEach(function (art) {
      var ref = art.getAttribute("data-ref");
      var vol = art.getAttribute("data-vol");
      var input = art.querySelector(".cline-input");

      art.querySelectorAll(".cline-step").forEach(function (b) {
        b.addEventListener("click", function () {
          var v = Math.max(1, Math.min(99,
            (parseInt(input.value, 10) || 1) + parseInt(b.getAttribute("data-step"), 10)));
          window.PANIER.changerQte(ref, vol, v);
          rend();
        });
      });

      input.addEventListener("change", function () {
        /* Le champ est libre : une saisie vide, negative ou enorme est
           ramenee dans les bornes du panier avant d'etre enregistree. */
        var v = Math.max(1, Math.min(99, parseInt(input.value, 10) || 1));
        input.value = v;
        window.PANIER.changerQte(ref, vol, v);
        rend();
      });

      art.querySelector(".cline-del").addEventListener("click", function () {
        window.PANIER.retirer(ref, vol);
        rend();
      });
    });
  }

  /* ---------------------------------------------------------------- Règlement */

  function modeReglement() {
    var r = document.querySelector('input[name="reglement"]:checked');
    return r ? r.value : "comptoir";
  }

  function carteDisponible() {
    return !!(window.PAIEMENT && window.PAIEMENT.actif());
  }

  function majCta() {
    var cta = el("cart-envoyer");
    if (!cta) { return; }
    var carte = modeReglement() === "carte" && carteDisponible();

    cta.textContent = carte
      ? "Payer " + euros(totalTtc()) + " en ligne"
      : "Envoyer la demande de retrait";

    var note = el("cart-cta-note");
    if (note) {
      note.textContent = carte
        ? "Vous passerez sur la page de paiement sécurisée du magasin."
        : "Aucun prélèvement en ligne — règlement au comptoir.";
    }
  }

  /* L'option carte reste affichee meme sans passerelle : elle dit pourquoi
     elle est indisponible, au lieu de disparaitre sans explication. */
  function branchePaiement() {
    var option = document.querySelector('[data-pay-online]');
    var radio = option ? option.querySelector('input[name="reglement"]') : null;
    var note = el("pay-note");

    if (option && radio && !carteDisponible()) {
      radio.disabled = true;
      option.classList.add("is-off");
      if (note) {
        note.textContent = "Le magasin n'a pas encore branché sa passerelle de paiement. " +
          "Le règlement se fait au comptoir, ou par téléphone au 05 62 51 80 80.";
      }
    } else if (option && radio) {
      var badge = option.querySelector(".pay-badge");
      if (badge) { badge.textContent = "Actif"; badge.classList.add("pay-badge--on"); }
      if (note) {
        note.textContent = "Paiement traité par " + window.PAIEMENT.prestataire() +
          ". Le montant débité est le total indicatif TTC ; la remise professionnelle " +
          "est régularisée au comptoir.";
      }
    }

    document.querySelectorAll('input[name="reglement"]').forEach(function (r) {
      r.addEventListener("change", majCta);
    });
  }

  /* ---------------------------------------------------------------- Récapitulatif */

  function articlesRecap() {
    return lignes.map(function (l) {
      return { nom: l.p.nom, vol: l.vol, qte: l.qte, total: l.prix * l.qte };
    });
  }

  function recapTexte(d, articles, ttc) {
    var out = ["Demande de retrait — Zolpan Tarbes", ""];
    if (d) {
      out.push("Nom : " + d.nom);
      out.push("Téléphone : " + d.tel);
      if (d.email) { out.push("E-mail : " + d.email); }
      out.push("Retrait : " + d.retrait);
      out.push("Règlement : " + (d.reglement === "carte" ? "carte bancaire en ligne" : "au comptoir"));
      if (d.note) { out.push("Précisions : " + d.note); }
      out.push("");
    }
    out.push("Articles :");
    articles.forEach(function (a) {
      out.push("- " + a.qte + " × " + a.nom + " (" + a.vol + ") — " + euros(a.total));
    });
    out.push("");
    out.push("Total TTC indicatif : " + euros(ttc));
    out.push("Prix de comptoir indicatifs — la remise professionnelle et le prix definitif sont appliques au retrait.");
    out.push("");
    out.push("Retrait : Zolpan Tarbes, Chemin de Cognac, 65000 Tarbes — 05 62 51 80 80");
    return out.join("\n");
  }

  function recapHtml(articles, ttc, d) {
    var rows = articles.map(function (a) {
      return '<li><span>' + esc(a.qte) + ' × ' + esc(a.nom) + ' <em>(' + esc(a.vol) + ')</em></span>' +
             '<strong>' + euros(a.total) + '</strong></li>';
    }).join("");
    return '<ul class="ok-lignes">' + rows + '</ul>' +
      '<p class="ok-total"><span>Total TTC indicatif</span><strong>' + euros(ttc) + '</strong></p>' +
      (d ? '<p class="ok-coord">' + esc(d.nom) + ' · ' + esc(d.tel) +
        (d.email ? ' · ' + esc(d.email) : '') + '</p>' : '');
  }

  /* ------------------------------------------------------------------ Envoi */

  /* Les <select> du formulaire sont fixes : seule une de ces valeurs doit
     ressortir. Un DOM modifie ne doit pas pouvoir y glisser autre chose. */
  var RETRAITS = { aujourdhui: 1, demain: 1, semaine: 1, appel: 1 };

  /* Plafond dur de lecture. Il est volontairement plus haut que la limite
     affichee a l'utilisateur : valide() doit encore pouvoir dire « trop long »
     plutot que de tronquer en silence, mais rien de pathologique ne doit
     remonter jusqu'au brouillon, au recapitulatif ou au POST. */
  function champ(d, nom, max) {
    return String(d.get(nom) || "").trim().slice(0, max);
  }

  function litForm() {
    var f = el("cart-form");
    var d = new FormData(f);
    var retrait = String(d.get("retrait") || "");
    return {
      nom: champ(d, "nom", 200),
      tel: champ(d, "tel", 40),
      email: champ(d, "email", 300),
      retrait: RETRAITS[retrait] ? retrait : "aujourdhui",
      note: champ(d, "note", 4000),
      reglement: modeReglement(),
      consent: d.get("consent") === "on",
      /* Pot de miel : un humain ne le voit pas, donc ne le remplit jamais. */
      siteweb: champ(d, "_hp", 200)
    };
  }

  function erreur(msg) {
    var e = el("cart-error");
    e.textContent = msg;
    e.hidden = !msg;
    if (msg) { e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  function alerte(msg) {
    var a = el("cart-alerte");
    if (!a) { return; }
    a.textContent = msg || "";
    a.hidden = !msg;
  }

  function valide(d) {
    /* Anti-robot : champ piege rempli, ou formulaire soumis plus vite qu'un
       humain ne peut le remplir. On refuse sans dire pourquoi — un message
       explicite aiderait un script a s'adapter. */
    if (d.siteweb) { return "La demande n'a pas pu être envoyée. Appelez le 05 62 51 80 80."; }
    if (Date.now() - ouvertureForm < 2500) {
      return "Patientez une seconde, puis renvoyez : la page vient de s'ouvrir.";
    }

    if (!d.nom || d.nom.length < 2) { return "Indiquez un nom, même un prénom suffit."; }
    if (d.nom.length > 80) { return "Le nom est trop long (80 caractères maximum)."; }
    var chiffres = d.tel.replace(/\D/g, "");
    if (chiffres.length < 9) { return "Le téléphone doit comporter au moins 9 chiffres — c'est par là qu'on vous rappelle."; }
    if (chiffres.length > 15) { return "Le téléphone comporte trop de chiffres."; }
    if (d.email.length > 120) { return "L'e-mail est trop long (120 caractères maximum)."; }
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { return "L'e-mail ne semble pas valide. Laissez-le vide si vous préférez."; }
    if (d.note.length > 600) { return "Le message est trop long (600 caractères maximum)."; }
    if (!d.consent) { return "Cochez la case d'accord pour que le magasin puisse traiter la demande."; }
    if (!lignes.length) { return "Le panier est vide."; }
    if (d.reglement === "carte" && !carteDisponible()) {
      return "Le paiement en ligne n'est pas encore activé. Choisissez le règlement au comptoir.";
    }
    /* Garde-fou metier : un total nul ou negatif est refuse, quelle que soit
       la forme du panier. Les prix sont relus dans le catalogue a chaque
       lecture, donc un stockage modifie ne change pas le total. */
    var ttc = totalTtc();
    if (!(ttc > 0)) { return "Le panier ne contient aucun article valable."; }
    return "";
  }

  function charge(d, ref) {
    return {
      magasin: "Zolpan Tarbes",
      source: "panier-web",
      reference: ref || null,
      envoye_le: new Date().toISOString(),
      client: { nom: d.nom, telephone: d.tel, email: d.email || null },
      retrait: d.retrait,
      reglement: d.reglement,
      note: d.note || null,
      articles: lignes.map(function (l) {
        return {
          reference: l.ref,
          produit: l.p.nom,
          marque: l.p.marque,
          conditionnement: l.vol,
          quantite: l.qte,
          prix_unitaire_ttc: l.prix,
          total_ttc: +(l.prix * l.qte).toFixed(2)
        };
      }),
      total_ttc: +totalTtc().toFixed(2),
      /* Le prix affiche est indicatif : le magasin refait le calcul au
         comptoir. Aucun montant envoye par le navigateur ne fait foi. */
      prix_a_confirmer: true,
      recapitulatif: recapTexte(d, articlesRecap(), totalTtc())
    };
  }

  function gardeBrouillon(d, ref) {
    try {
      window.localStorage.setItem(CLE_BROUILLON, JSON.stringify(charge(d, ref)));
    } catch (e) { /* mode prive : le retour de paiement perdra le recap */ }
  }

  /* Le brouillon relu apres un retour de paiement vient de localStorage : il
     est traite comme une donnee hostile. Chaque champ est ramene a son type et
     a sa longueur avant d'atteindre l'affichage ; un brouillon qui ne s'y plie
     pas est ignore, et l'affichage retombe sur le panier courant. */
  function texteCourt(v, max) {
    if (typeof v === "number" && isFinite(v)) { v = String(v); }
    if (typeof v !== "string") { return ""; }
    return v.slice(0, max);
  }

  function nombreFini(v) {
    var n = typeof v === "number" ? v : parseFloat(v);
    return isFinite(n) && n >= 0 ? n : 0;
  }

  function litBrouillon() {
    try {
      var brut = window.localStorage.getItem(CLE_BROUILLON);
      if (!brut) { return null; }
      var b = JSON.parse(brut);
      if (!b || typeof b !== "object") { return null; }
      if (!Array.isArray(b.articles) || b.articles.length === 0) { return null; }
      if (b.articles.length > 200) { return null; }

      var articles = [];
      for (var i = 0; i < b.articles.length; i++) {
        var a = b.articles[i];
        if (!a || typeof a !== "object") { continue; }
        articles.push({
          produit: texteCourt(a.produit, 160),
          conditionnement: texteCourt(a.conditionnement, 32),
          quantite: Math.min(99, Math.floor(nombreFini(a.quantite))),
          total_ttc: nombreFini(a.total_ttc)
        });
      }
      if (!articles.length) { return null; }

      var c = b.client && typeof b.client === "object" ? b.client : {};
      return {
        articles: articles,
        total_ttc: nombreFini(b.total_ttc),
        client: {
          nom: texteCourt(c.nom, 80),
          telephone: texteCourt(c.telephone, 24),
          email: texteCourt(c.email, 120)
        }
      };
    } catch (e) { return null; }
  }

  function oublieBrouillon() {
    try { window.localStorage.removeItem(CLE_BROUILLON); } catch (e) { /* rien */ }
  }

  function boutonCopie(actions, texte, libelle) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn--outline";
    b.textContent = libelle;
    b.addEventListener("click", function () {
      var fait = function () {
        b.textContent = "Copié";
        setTimeout(function () { b.textContent = libelle; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texte).then(fait, fait);
      } else {
        var ta = document.createElement("textarea");
        ta.value = texte;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) { /* rien de mieux a faire */ }
        document.body.removeChild(ta);
        fait();
      }
    });
    actions.appendChild(b);
  }

  /* etats : "prepare" (rien n'est parti), "envoye" (POST accepte),
     "paye" (retour de la page de paiement). */
  function confirme(etat, d, articles, ttc) {
    el("cart").hidden = true;
    el("cart-vide").hidden = true;
    var steps = el("cart-steps");
    if (steps) { steps.hidden = true; }

    var ok = el("cart-ok");
    ok.hidden = false;

    var titre = ok.querySelector("h2");
    var txt = el("cart-ok-txt");
    var actions = ok.querySelector(".cart-ok-actions");
    actions.innerHTML = "";

    if (etat === "envoye") {
      titre.textContent = "Demande envoyée";
      txt.textContent = "Le magasin a reçu votre demande et vous rappelle au " +
        d.tel + " pour confirmer la disponibilité et le créneau de retrait. " +
        "Le règlement se fait au comptoir.";
      var a1 = document.createElement("a");
      a1.className = "btn";
      a1.href = "catalogue.html";
      a1.textContent = "Retour au catalogue";
      actions.appendChild(a1);
      var a2 = document.createElement("a");
      a2.className = "btn btn--outline";
      a2.href = "tel:+33562518080";
      a2.textContent = "Appeler le magasin";
      actions.appendChild(a2);
      window.PANIER.vider();
    }

    if (etat === "paye") {
      titre.textContent = "Paiement enregistré";
      txt.textContent = "Le prestataire a validé le règlement. Il reste une chose : " +
        "envoyer ce récapitulatif au magasin pour qu'il prépare le retrait.";
      var mail = document.createElement("a");
      mail.className = "btn";
      mail.href = "mailto:?subject=" + encodeURIComponent("Commande payée — " + (d ? d.nom : "")) +
        "&body=" + encodeURIComponent(recapTexte(d, articles, ttc));
      mail.textContent = "Envoyer le récapitulatif";
      actions.appendChild(mail);
      boutonCopie(actions, recapTexte(d, articles, ttc), "Copier le récapitulatif");
      var tel = document.createElement("a");
      tel.className = "btn btn--outline";
      tel.href = "tel:+33562518080";
      tel.textContent = "05 62 51 80 80";
      actions.appendChild(tel);
    } else {
      titre.textContent = "Votre demande est prête";
      txt.textContent = "Aucun serveur d'envoi n'est branché sur cette page : " +
        "rien n'a encore été transmis. Envoyez le récapitulatif par e-mail, " +
        "ou appelez directement le magasin.";
      var m = document.createElement("a");
      m.className = "btn";
      m.href = "mailto:?subject=" + encodeURIComponent("Demande de retrait — " + d.nom) +
        "&body=" + encodeURIComponent(recapTexte(d, articles, ttc));
      m.textContent = "Envoyer par e-mail";
      actions.appendChild(m);
      boutonCopie(actions, recapTexte(d, articles, ttc), "Copier le récapitulatif");
      var t = document.createElement("a");
      t.className = "btn btn--outline";
      t.href = "tel:+33562518080";
      t.textContent = "05 62 51 80 80";
      actions.appendChild(t);
    }

    el("cart-ok-recap").innerHTML = recapHtml(articles, ttc, d);
    ok.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function envoyer(e) {
    e.preventDefault();
    if (envoiEnCours) { return; }
    erreur("");

    var d = litForm();
    var pb = valide(d);
    if (pb) { erreur(pb); return; }
    envoiEnCours = true;

    var form = el("cart-form");
    var endpoint = (form.getAttribute("data-endpoint") || "").trim();
    var btn = el("cart-envoyer");
    var ttc = totalTtc();

    /* --- Carte bancaire : on part sur la page du prestataire. Le
       recapitulatif est garde en local pour etre reaffiche au retour. --- */
    if (d.reglement === "carte" && carteDisponible()) {
      var ref = window.PAIEMENT.reference();
      var url = window.PAIEMENT.lien(ttc, ref);
      /* lien() refuse tout ce qui n'est pas https avec un montant > 0. S'il
         ressort vide, on ne navigue pas vers une adresse vide : on le dit. */
      if (!url) {
        envoiEnCours = false;
        erreur("Le lien de paiement n'est pas disponible pour ce montant. " +
          "Choisissez le r\u00e8glement au comptoir, ou appelez le 05 62 51 80 80.");
        return;
      }
      gardeBrouillon(d, ref);

      if (!endpoint) {
        window.location.href = url;
        return;
      }

      btn.disabled = true;
      btn.textContent = "Ouverture du paiement…";
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(charge(d, ref))
      }).then(function (r) {
        if (!r.ok) { throw new Error("HTTP " + r.status); }
        window.location.href = url;
      }).catch(function (err) {
        envoiEnCours = false;
        erreur("La commande n'a pas pu être enregistrée (" + err.message + "). " +
          "Le panier est conservé : réessayez, ou appelez le 05 62 51 80 80.");
        btn.disabled = false;
        majCta();
      });
      return;
    }

    /* --- Comptoir : rien n'est debite, la demande part telle quelle. --- */
    if (!endpoint) {
      confirme("prepare", d, articlesRecap(), ttc);
      return;
    }

    btn.disabled = true;
    btn.textContent = "Envoi…";

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(charge(d, null))
    }).then(function (r) {
      if (!r.ok) { throw new Error("HTTP " + r.status); }
      confirme("envoye", d, articlesRecap(), ttc);
    }).catch(function (err) {
      erreur("L'envoi a échoué (" + err.message + "). Le panier est conservé : " +
        "réessayez, ou appelez le 05 62 51 80 80.");
    }).then(function () {
      envoiEnCours = false;
      btn.disabled = false;
      majCta();
    });
  }

  /* --------------------------------------------------- Retour de paiement */

  function retourPaiement() {
    var p = new URLSearchParams(window.location.search).get("paiement");
    if (!p) { return; }

    var propre = function () {
      try { window.history.replaceState({}, "", window.location.pathname); } catch (e) { /* rien */ }
    };

    if (p === "ko") {
      alerte("Le paiement n'a pas abouti. Le panier est intact : réessayez, " +
        "ou choisissez le règlement au comptoir.");
      propre();
      return;
    }

    if (p !== "ok") { return; }

    var brouillon = litBrouillon();
    var articles;
    var ttc;
    var coord = null;

    if (brouillon && Array.isArray(brouillon.articles) && brouillon.articles.length) {
      articles = brouillon.articles.map(function (a) {
        return { nom: a.produit, vol: a.conditionnement, qte: a.quantite, total: a.total_ttc };
      });
      ttc = brouillon.total_ttc;
      coord = {
        nom: (brouillon.client && brouillon.client.nom) || "",
        tel: (brouillon.client && brouillon.client.telephone) || "",
        email: (brouillon.client && brouillon.client.email) || ""
      };
    } else if (lignes.length) {
      articles = articlesRecap();
      ttc = totalTtc();
    } else {
      alerte("Le paiement a été interrompu avant l'enregistrement du panier. " +
        "Appelez le magasin au 05 62 51 80 80 avec votre référence de paiement.");
      propre();
      return;
    }

    confirme("paye", coord, articles, ttc);
    oublieBrouillon();
    window.PANIER.vider();
    propre();
  }

  function demarre() {
    if (!window.CATALOGUE || !window.PANIER) { return; }
    rend();
    branchePaiement();
    majCta();

    el("cart-form").addEventListener("submit", envoyer);

    /* Annulation du vidage : le panier revient tel qu'il etait, quantites
       comprises. Le bouton n'existe que dans l'etat vide. */
    var undo = el("cart-vide-undo-btn");
    if (undo) {
      undo.addEventListener("click", function () {
        if (!dernierPanier || !dernierPanier.length) { return; }
        var restaure = window.PANIER.remplacer(dernierPanier);
        dernierPanier = null;
        rend();
        if (!restaure) {
          alerte("Le panier n'a pas pu être rétabli : ajoutez les articles depuis le catalogue.");
          return;
        }
        var b = el("cart-vider");
        if (b) { b.focus(); }
      });
    }

    /* Echap annule la confirmation, comme dans une boite de dialogue — mais
       sans quitter la page ni perdre le panier. */
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && viderArme) {
        ev.preventDefault();
        annuleVider();
      }
    });

    /* Le panier peut changer depuis un autre onglet. */
    window.addEventListener("storage", function (ev) {
      if (ev.key === "zolpan-panier-v1") { rend(); }
    });

    retourPaiement();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarre);
  } else {
    demarre();
  }
})();

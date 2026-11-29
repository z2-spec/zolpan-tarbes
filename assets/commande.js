/* ============================================================================
   commande.js — panier, totaux et envoi de la demande de retrait
   ----------------------------------------------------------------------------
   Rend le panier, gère les quantités et les suppressions, calcule les totaux,
   puis transmet la demande au magasin.

   Transmission : si le <form id="cart-form"> porte un data-endpoint non vide,
   la demande part en POST JSON vers cette URL (Formspree, Web3Forms, function
   maison — même contrat). Sans endpoint, rien n'est envoyé : la page prépare
   un récapitulatif et propose l'e-mail ou le téléphone. Le panier n'est vidé
   qu'après un envoi réel.
   ========================================================================== */
(function () {
  "use strict";

  var TVA = 0.20;
  var lignes = [];
  var dernierRecap = "";

  function el(id) { return document.getElementById(id); }
  function euros(n) { return window.PANIER.euros(n); }

  /* Echappement : tout ce qui vient du formulaire traverse cette fonction
     avant d'entrer dans un innerHTML. Le nom saisi n'est pas du HTML. */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ------------------------------------------------------------- Rendu panier */

  function ligneHtml(l) {
    return '' +
      '<article class="cline" data-ref="' + esc(l.ref) + '" data-vol="' + esc(l.vol) + '">' +
        '<a class="cline-media" href="produit.html?p=' + encodeURIComponent(l.p.slug) + '">' +
          '<img src="' + esc(l.p.photo) + '-480.jpg" alt="" width="480" height="270" loading="lazy" decoding="async">' +
        '</a>' +
        '<div class="cline-body">' +
          '<p class="cline-marque">' + esc(l.p.marque) + ' · ' + esc(l.p.finition) + '</p>' +
          '<h3 class="cline-nom"><a href="produit.html?p=' + encodeURIComponent(l.p.slug) + '">' + esc(l.p.nom) + '</a></h3>' +
          '<p class="cline-condo">Conditionnement : ' + esc(l.vol) + '</p>' +
          '<p class="cline-unit">' + euros(l.prix) + ' l\'unité</p>' +
        '</div>' +
        '<div class="cline-qte">' +
          '<button type="button" class="cline-step" data-step="-1" aria-label="Diminuer">−</button>' +
          '<input type="number" class="cline-input" value="' + l.qte + '" min="1" max="99" step="1" aria-label="Quantité pour ' + esc(l.p.nom) + '">' +
          '<button type="button" class="cline-step" data-step="1" aria-label="Augmenter">+</button>' +
        '</div>' +
        '<p class="cline-total">' + euros(l.prix * l.qte) + '</p>' +
        '<button type="button" class="cline-del" aria-label="Retirer ' + esc(l.p.nom) + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/></svg>' +
        '</button>' +
      '</article>';
  }

  function rend() {
    lignes = window.PANIER.lire();
    var vide = lignes.length === 0;

    el("cart-vide").hidden = !vide;
    el("cart").hidden = vide;
    el("cart-ok").hidden = true;

    if (vide) { return; }

    var box = el("cart-lignes");
    box.innerHTML = lignes.map(ligneHtml).join("");
    brancheLignes();
    majTotaux();
  }

  function majTotaux() {
    var nb = lignes.reduce(function (s, l) { return s + l.qte; }, 0);
    var ttc = lignes.reduce(function (s, l) { return s + l.prix * l.qte; }, 0);
    var tva = ttc - ttc / (1 + TVA);

    el("recap-nb").textContent = nb + (nb > 1 ? " articles" : " article");
    el("recap-ttc").textContent = euros(ttc);
    el("recap-tva").textContent = euros(tva);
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

  /* ---------------------------------------------------------------- Récapitulatif */

  function recapTexte(donnees) {
    var ttc = lignes.reduce(function (s, l) { return s + l.prix * l.qte; }, 0);
    var out = ["Demande de retrait — Zolpan Tarbes", ""];
    if (donnees) {
      out.push("Nom : " + donnees.nom);
      out.push("Téléphone : " + donnees.tel);
      if (donnees.email) { out.push("E-mail : " + donnees.email); }
      out.push("Retrait : " + donnees.retrait);
      if (donnees.note) { out.push("Précisions : " + donnees.note); }
      out.push("");
    }
    out.push("Articles :");
    lignes.forEach(function (l) {
      out.push("- " + l.qte + " × " + l.p.nom + " (" + l.vol + ") — " + euros(l.prix * l.qte));
    });
    out.push("");
    out.push("Total TTC indicatif : " + euros(ttc));
    out.push("Prix de comptoir indicatifs — la remise professionnelle et le prix definitif sont appliques au retrait.");
    out.push("");
    out.push("Retrait : Zolpan Tarbes, Chemin de Cognac, 65000 Tarbes — 05 62 51 80 80");
    return out.join("\n");
  }

  function recapHtml(donnees) {
    var ttc = lignes.reduce(function (s, l) { return s + l.prix * l.qte; }, 0);
    var rows = lignes.map(function (l) {
      return '<li><span>' + l.qte + ' × ' + esc(l.p.nom) + ' <em>(' + esc(l.vol) + ')</em></span>' +
             '<strong>' + euros(l.prix * l.qte) + '</strong></li>';
    }).join("");
    return '<ul class="ok-lignes">' + rows + '</ul>' +
      '<p class="ok-total"><span>Total TTC indicatif</span><strong>' + euros(ttc) + '</strong></p>' +
      (donnees ? '<p class="ok-coord">' + esc(donnees.nom) + ' · ' + esc(donnees.tel) +
        (donnees.email ? ' · ' + esc(donnees.email) : '') + '</p>' : '');
  }

  /* ------------------------------------------------------------------ Envoi */

  function litForm() {
    var f = el("cart-form");
    var d = new FormData(f);
    return {
      nom: String(d.get("nom") || "").trim(),
      tel: String(d.get("tel") || "").trim(),
      email: String(d.get("email") || "").trim(),
      retrait: String(d.get("retrait") || ""),
      note: String(d.get("note") || "").trim(),
      consent: d.get("consent") === "on"
    };
  }

  function erreur(msg) {
    var e = el("cart-error");
    e.textContent = msg;
    e.hidden = !msg;
    if (msg) { e.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  function valide(d) {
    if (!d.nom || d.nom.length < 2) { return "Indiquez un nom, même un prénom suffit."; }
    var chiffres = d.tel.replace(/\D/g, "");
    if (chiffres.length < 9) { return "Le téléphone doit comporter au moins 9 chiffres — c'est par là qu'on vous rappelle."; }
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { return "L'e-mail ne semble pas valide. Laissez-le vide si vous préférez."; }
    if (!d.consent) { return "Cochez la case d'accord pour que le magasin puisse traiter la demande."; }
    if (!lignes.length) { return "Le panier est vide."; }
    /* Garde-fou metier : un total nul ou negatif est refuse, quelle que soit
       la forme du panier. Les prix sont relus dans le catalogue a chaque
       lecture, donc un stockage modifie ne change pas le total. */
    var ttc = lignes.reduce(function (s, l) { return s + l.prix * l.qte; }, 0);
    if (!(ttc > 0)) { return "Le panier ne contient aucun article valable."; }
    return "";
  }

  function charge(d) {
    return {
      magasin: "Zolpan Tarbes",
      source: "panier-web",
      envoye_le: new Date().toISOString(),
      client: { nom: d.nom, telephone: d.tel, email: d.email || null },
      retrait: d.retrait,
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
      total_ttc: +lignes.reduce(function (s, l) { return s + l.prix * l.qte; }, 0).toFixed(2),
      /* Le prix affiche est indicatif : le magasin refait le calcul au
         comptoir. Aucun montant envoye par le navigateur ne fait foi. */
      prix_a_confirmer: true,
      recapitulatif: recapTexte(d)
    };
  }

  function confirme(d, envoye) {
    el("cart").hidden = true;
    el("cart-vide").hidden = true;
    var ok = el("cart-ok");
    ok.hidden = false;

    var titre = ok.querySelector("h2");
    var txt = el("cart-ok-txt");
    var actions = ok.querySelector(".cart-ok-actions");

    if (envoye) {
      titre.textContent = "Demande envoyée";
      txt.textContent = "Le magasin a reçu votre demande et vous rappelle au " +
        d.tel + " pour confirmer la disponibilité et le créneau de retrait.";
      actions.innerHTML =
        '<a class="btn" href="catalogue.html">Retour au catalogue</a>' +
        '<a class="btn btn--outline" href="tel:+33562518080">Appeler le magasin</a>';
      window.PANIER.vider();
    } else {
      titre.textContent = "Votre demande est prête";
      txt.textContent = "Aucun serveur d'envoi n'est branché sur cette page : " +
        "rien n'a encore été transmis. Envoyez le récapitulatif par e-mail, " +
        "ou appelez directement le magasin.";
      actions.innerHTML =
        '<a class="btn" id="ok-mail" href="#">Envoyer par e-mail</a>' +
        '<button type="button" class="btn btn--outline" id="ok-copie">Copier le récapitulatif</button>' +
        '<a class="btn btn--outline" href="tel:+33562518080">05 62 51 80 80</a>';

      var corps = encodeURIComponent(recapTexte(d));
      var sujet = encodeURIComponent("Demande de retrait — " + d.nom);
      var mail = document.getElementById("ok-mail");
      if (mail) { mail.href = "mailto:?subject=" + sujet + "&body=" + corps; }

      var copie = document.getElementById("ok-copie");
      if (copie) {
        copie.addEventListener("click", function () {
          var t = recapTexte(d);
          var fait = function () {
            copie.textContent = "Copié";
            setTimeout(function () { copie.textContent = "Copier le récapitulatif"; }, 2200);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(t).then(fait, fait);
          } else {
            var ta = document.createElement("textarea");
            ta.value = t;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand("copy"); } catch (e) { /* rien de mieux à faire */ }
            document.body.removeChild(ta);
            fait();
          }
        });
      }
    }

    el("cart-ok-recap").innerHTML = recapHtml(d);
    ok.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function envoyer(e) {
    e.preventDefault();
    erreur("");

    var d = litForm();
    var pb = valide(d);
    if (pb) { erreur(pb); return; }

    var form = el("cart-form");
    var endpoint = (form.getAttribute("data-endpoint") || "").trim();
    var btn = el("cart-envoyer");

    if (!endpoint) {
      confirme(d, false);
      return;
    }

    btn.disabled = true;
    btn.textContent = "Envoi…";

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(charge(d))
    }).then(function (r) {
      if (!r.ok) { throw new Error("HTTP " + r.status); }
      confirme(d, true);
    }).catch(function (err) {
      erreur("L'envoi a échoué (" + err.message + "). Le panier est conservé : " +
        "réessayez, ou appelez le 05 62 51 80 80.");
    }).then(function () {
      btn.disabled = false;
      btn.textContent = "Envoyer la demande de retrait";
    });
  }

  function demarre() {
    if (!window.CATALOGUE || !window.PANIER) { return; }
    rend();

    el("cart-vider").addEventListener("click", function () {
      if (window.confirm("Vider le panier ?")) { window.PANIER.vider(); rend(); }
    });

    el("cart-form").addEventListener("submit", envoyer);

    /* Le panier peut changer depuis un autre onglet. */
    window.addEventListener("storage", function (ev) {
      if (ev.key === "zolpan-panier-v1") { rend(); }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarre);
  } else {
    demarre();
  }
})();

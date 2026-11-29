/* ============================================================================
   paiement.js — règlement du panier, Zolpan Tarbes
   ----------------------------------------------------------------------------
   Le site est statique : aucun montant n'est calculé ni validé côté serveur.
   Le paiement en ligne passe donc par la page hébergée d'un prestataire, que
   le magasin ouvre dans son compte. Tant que l'URL ci-dessous est vide, la
   page panier n'affiche que le règlement au comptoir — rien n'est cassé, le
   bloc carte reste visible mais inactif, avec la raison écrite en clair.

   POUR ACTIVER LE PAIEMENT EN LIGNE
   1. Créer un lien de paiement chez le prestataire du magasin.
   2. Coller l'URL dans `url`, avec les jetons entre accolades.
   3. Renseigner `prestataire` : son nom s'affiche sur le bouton.

   Modèles d'URL, un par prestataire courant :

     SumUp    https://me.sumup.com/pay/<code>?amount={montant}
     Stripe   https://buy.stripe.com/<code>?client_reference_id={reference}
     PayPal   https://www.paypal.com/ncp/payment/<code>?amount={montant}
     Lydia    https://lydia-app.com/collect/<code>?amount={montant}

   Jetons remplacés au moment du clic :

     {montant}          total TTC, point décimal      129.80
     {montant_cents}    total TTC en centimes         12980
     {montant_virgule}  total TTC, virgule française  129,80
     {reference}        référence de la commande      ZP-261129-4821
     {retour}           URL absolue de retour après paiement

   ATTENTION — le montant vient du navigateur et ne fait pas foi : le magasin
   refait le calcul au comptoir et régularise la remise professionnelle. Un
   lien à montant fixe, ou une passerelle qui recalcule côté serveur, reste la
   seule forme opposable. C'est écrit sur la page, à côté du bouton.
   ========================================================================== */
(function () {
  "use strict";

  var PASSERELLE = {
    url: "",
    prestataire: "",
    retour: "panier.html?paiement=ok"
  };

  var CLE_REF = "zolpan-reference-v1";

  function euros(n) {
    return (Math.round(n * 100) / 100).toFixed(2).replace(".", ",") + " €";
  }

  /* Référence stable le temps de la session : elle survit à l'aller-retour
     vers la page du prestataire, sinon la commande payée ne serait plus
     rattachable au panier qui l'a produite. */
  function reference() {
    var garde = "";
    try { garde = window.sessionStorage.getItem(CLE_REF) || ""; } catch (e) { garde = ""; }
    if (garde) { return garde; }

    var d = new Date();
    var an = String(d.getFullYear()).slice(2);
    var mois = ("0" + (d.getMonth() + 1)).slice(-2);
    var jour = ("0" + d.getDate()).slice(-2);
    var hasard = String(Math.floor(Math.random() * 9000) + 1000);
    var ref = "ZP-" + an + mois + jour + "-" + hasard;
    try { window.sessionStorage.setItem(CLE_REF, ref); } catch (e) { /* mode privé */ }
    return ref;
  }

  function retourAbsolu() {
    try { return new URL(PASSERELLE.retour, window.location.href).href; }
    catch (e) { return PASSERELLE.retour; }
  }

  function lien(montant, ref) {
    if (!PASSERELLE.url) { return ""; }
    var m = Math.round(montant * 100) / 100;
    var valeurs = {
      montant: m.toFixed(2),
      montant_cents: String(Math.round(m * 100)),
      montant_virgule: euros(m).replace(" €", ""),
      reference: ref || reference(),
      retour: encodeURIComponent(retourAbsolu())
    };
    return PASSERELLE.url.replace(/\{(montant_cents|montant_virgule|montant|reference|retour)\}/g,
      function (tout, cle) {
        return Object.prototype.hasOwnProperty.call(valeurs, cle) ? valeurs[cle] : tout;
      });
  }

  window.PAIEMENT = {
    config: PASSERELLE,
    actif: function () { return !!PASSERELLE.url; },
    prestataire: function () { return PASSERELLE.prestataire || "carte bancaire"; },
    reference: reference,
    lien: lien,
    euros: euros
  };
})();

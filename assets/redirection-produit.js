/* ============================================================================
   redirection-produit.js — aiguillage de l'ancienne URL produit.html
   ----------------------------------------------------------------------------
   produit.html?p=<slug> rendait la fiche en JavaScript. Depuis le prerendu,
   chaque reference a sa page statique dans p/. Cette page ne sert plus qu'a
   renvoyer les liens anciens, partages ou indexes vers la bonne fiche.

   Le catalogue est charge avant ce fichier : on ne redirige que vers une
   reference qui existe vraiment, sinon on renvoie au sommaire des produits.
   ========================================================================== */
(function () {
  "use strict";

  /* Un slug est un ref en minuscules : lettres, chiffres, tirets. */
  var FORME = /^[a-z0-9-]{1,40}$/;

  var demande = (new URLSearchParams(location.search).get("p") || "").trim().toLowerCase();
  var cat = window.CATALOGUE;
  var cible = "produits.html";

  if (FORME.test(demande) && cat && cat.parSlug && cat.parSlug[demande]) {
    cible = "p/" + cat.parSlug[demande].slug + ".html";
  }

  location.replace(cible);
})();

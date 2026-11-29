/* ==========================================================================
   Zolpan Tarbes — vignette aerienne
   Remplit un conteneur avec une mosaique de tuiles WMTS IGN centree sur le
   magasin, puis pose un point vert au milieu. Aucune bibliotheque, aucune cle.
   Le rendu attend que le conteneur soit visible : un onglet masque a une
   largeur nulle et ne peut pas etre mesure.
   ========================================================================== */
(function () {
  "use strict";

  var TILE = 256;
  var Z = 18;

  function wmts(z, x, y) {
    return "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0" +
      "&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM" +
      "&TILEMATRIX=" + z + "&TILEROW=" + y + "&TILECOL=" + x +
      "&FORMAT=image/jpeg";
  }

  function lngToX(lng, z) { return (lng + 180) / 360 * TILE * Math.pow(2, z); }

  function latToY(lat, z) {
    var s = Math.sin(lat * Math.PI / 180);
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * Math.pow(2, z);
  }

  function fill(box) {
    if (box.getAttribute("data-filled") === "1") return;

    var lat = parseFloat(box.getAttribute("data-lat"));
    var lng = parseFloat(box.getAttribute("data-lng"));
    if (!isFinite(lat) || !isFinite(lng)) return;

    var W = box.clientWidth;
    var H = box.clientHeight;
    if (!W || !H) return;

    box.setAttribute("data-filled", "1");

    var left = lngToX(lng, Z) - W / 2;
    var top = latToY(lat, Z) - H / 2;
    var n = Math.pow(2, Z);

    var tx0 = Math.floor(left / TILE);
    var ty0 = Math.floor(top / TILE);
    var tx1 = Math.floor((left + W - 1) / TILE);
    var ty1 = Math.floor((top + H - 1) / TILE);

    var frag = document.createDocumentFragment();
    var count = 0;

    for (var ty = ty0; ty <= ty1 && count < 24; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1 && count < 24; tx++) {
        var img = document.createElement("img");
        img.alt = "";
        img.decoding = "async";
        img.loading = "lazy";
        img.src = wmts(Z, ((tx % n) + n) % n, ty);
        img.style.left = Math.round(tx * TILE - left) + "px";
        img.style.top = Math.round(ty * TILE - top) + "px";
        frag.appendChild(img);
        count++;
      }
    }

    box.appendChild(frag);
  }

  function init() {
    var boxes = Array.prototype.slice.call(document.querySelectorAll("[data-minimap]"));
    if (!boxes.length) return;

    boxes.forEach(function (box) {
      /* Un conteneur masque ne peut pas etre mesure : on attend qu'il
         reapparaisse. L'observateur se debranche apres le premier rendu. */
      if (box.clientWidth) { fill(box); return; }

      var parent = box.closest("[hidden]") || box.parentElement;
      if (!parent) return;

      var mo = new MutationObserver(function () {
        if (box.clientWidth) {
          fill(box);
          mo.disconnect();
        }
      });
      mo.observe(parent, { attributes: true, attributeFilter: ["hidden"] });

      /* Filet de securite : si l'onglet est affiche sans changer l'attribut
         du parent direct, on retente au redimensionnement. */
      window.addEventListener("resize", function () {
        if (box.clientWidth) { fill(box); mo.disconnect(); }
      }, { passive: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

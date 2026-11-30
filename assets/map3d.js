/* ==========================================================================
   Zolpan / Tollens — carte 3D du reseau
   Moteur de tuiles maison : aucune bibliotheque, aucune cle d'API.
   Fond plan ou satellite, inclinaison perspective, marques regroupees par
   proximite pour que la carte reste lisible au niveau pays.
   ========================================================================== */
(function () {
  "use strict";

  var STORES = window.ZOLPAN_STORES || [];
  var TILE = 256;
  var MIN_Z = 3;
  var MAX_Z = 19;

  /* Taille de la cellule de regroupement, en pixels ecran. En dessous de cette
     distance deux points partagent un meme logo. */
  var CELL = 110;

  /* Deux logos ne doivent jamais se toucher. Le logo fait 44 px ; le compteur
     deborde de 13 px a droite et 10 px en haut. Deux boites se croisent donc
     des que l'ecart horizontal passe sous 57 px ou l'ecart vertical sous 54 px —
     un simple rayon ne suffit pas, un ecart en diagonale de 64 px les fait
     encore mordre l'une sur l'autre. */
  var GAP_X = 57;
  var GAP_Y = 54;

  /* Les deux fonds viennent de la Géoplateforme de l'IGN : orthophoto et plan
     nationaux, servis en WMTS, sans clé et sans quota commercial à négocier.
     Le service monte au niveau 19 inclus — au-delà, la tuile n'existe pas, et
     MAX_Z reste calé dessous. */
  var LAYERS = {
    plan: {
      id: "GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2",
      fmt: "image/png",
      attr: "Fond de plan &copy; IGN — Géoplateforme"
    },
    satellite: {
      id: "ORTHOIMAGERY.ORTHOPHOTOS",
      fmt: "image/jpeg",
      attr: "Orthophoto &copy; IGN — Géoplateforme"
    }
  };

  function wmts(id, fmt, z, x, y) {
    return "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0" +
      "&LAYER=" + id + "&STYLE=normal&TILEMATRIXSET=PM" +
      "&TILEMATRIX=" + z + "&TILEROW=" + y + "&TILECOL=" + x +
      "&FORMAT=" + fmt;
  }

  var BRANDS = {
    0: { cls: "z", label: "Zolpan" },
    1: { cls: "t", label: "Tollens" },
    2: { cls: "zt", label: "Zolpan + Tollens" }
  };

  /* ---------- projection Web Mercator ------------------------------------ */
  function worldSize(z) { return TILE * Math.pow(2, z); }

  function lngToX(lng, z) { return (lng + 180) / 360 * worldSize(z); }

  function latToY(lat, z) {
    var s = Math.sin(lat * Math.PI / 180);
    s = Math.max(-0.9999, Math.min(0.9999, s));
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * worldSize(z);
  }

  function xToLng(x, z) { return x / worldSize(z) * 360 - 180; }

  function yToLat(y, z) {
    var n = Math.PI - 2 * Math.PI * y / worldSize(z);
    return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* Une URL de fiche officielle vient du jeu de donnees. Elle est tout de meme
     verifiee avant d'entrer dans un href : seules http et https passent, tout
     le reste ressort vide et le lien n'est pas rendu. Un "javascript:" oublie
     dans le JSON ne doit pas devenir un lien cliquable. */
  function lienExterne(u) {
    var v = String(u == null ? "" : u).trim();
    if (!/^https?:\/\/[^\s"'<>]+$/i.test(v)) { return ""; }
    return escapeHtml(v);
  }

  /* Une coordonnee doit etre un nombre fini : elle finit dans une URL Google. */
  function coord(n) {
    var v = typeof n === "number" ? n : parseFloat(n);
    return isFinite(v) && Math.abs(v) <= 180 ? String(v) : "0";
  }

  /* ---------- etat -------------------------------------------------------- */
  var view = { cx: 0, cy: 0, z: 6, tilt: 0 };
  var layer = "plan";
  var selected = -1;
  /* "all" | "z" | "t" : l'enseigne demandee. Zolpan couvre les magasins Zolpan
     seuls et les adresses qui portent les deux enseignes (266) ; Tollens suit la
     meme regle (249). */
  var brandFilter = "all";
  var el = {};
  var tiles = new Map();
  var markers = new Map();
  var painting = false;
  var tiltTimer = 0;

  function currentSize() {
    return { w: el.viewport.clientWidth, h: el.viewport.clientHeight };
  }

  function centerOn(lat, lng, z) {
    if (typeof z === "number") view.z = clamp(z, MIN_Z, MAX_Z);
    view.cx = lngToX(lng, view.z);
    view.cy = latToY(lat, view.z);
  }

  /* ---------- tuiles ------------------------------------------------------ */
  function tileUrl(z, x, y) {
    var L = LAYERS[layer];
    return wmts(L.id, L.fmt, z, x, y);
  }

  function renderTiles() {
    var size = currentSize();
    if (!size.w || !size.h) return;

    var z = Math.round(view.z);
    var n = Math.pow(2, z);
    var halfW = size.w / 2;
    var halfH = size.h / 2;

    /* L'inclinaison agrandit la surface visible : on elargit la fenetre vers
       le haut pour ne pas laisser de trou au fond du plan. Le facteur est
       calibre sur l'inclinaison maximale du curseur (64 deg) : au-dela, la
       perspective ecrase tellement le haut du plan qu'une bande vide apparait. */
    var padY = Math.round(size.h * (view.tilt / 90) * 2.7);
    var padX = Math.round(size.h * (view.tilt / 90) * 0.9);

    var tx0 = Math.floor((view.cx - halfW - padX) / TILE);
    var ty0 = Math.floor((view.cy - halfH - padY) / TILE);
    var tx1 = Math.floor((view.cx + halfW + padX) / TILE);
    var ty1 = Math.floor((view.cy + halfH + padY * 0.4) / TILE);

    var frag = document.createDocumentFragment();
    var fresh = 0;

    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        var key = z + "/" + wx + "/" + ty;
        var img = tiles.get(key);

        if (!img) {
          img = document.createElement("img");
          img.className = "m3d-tile";
          img.alt = "";
          img.decoding = "async";
          img.draggable = false;
          img.src = tileUrl(z, wx, ty);
          tiles.set(key, img);
          frag.appendChild(img);
          fresh++;
        }
        img.style.transform = "translate3d(" +
          Math.round(tx * TILE - view.cx + halfW) + "px," +
          Math.round(ty * TILE - view.cy + halfH) + "px,0)";
      }
    }

    if (fresh) el.plane.appendChild(frag);

    /* Une couronne d'une tuile autour du champ visible, rien d'autre : une
       tuile d'un autre niveau s'afficherait a la mauvaise echelle. */
    var keep = new Set();
    for (var ky = ty0 - 1; ky <= ty1 + 1; ky++) {
      if (ky < 0 || ky >= n) continue;
      for (var kx = tx0 - 1; kx <= tx1 + 1; kx++) {
        keep.add(z + "/" + (((kx % n) + n) % n) + "/" + ky);
      }
    }

    tiles.forEach(function (img, key) {
      if (keep.has(key)) return;
      if (img.parentNode) img.parentNode.removeChild(img);
      tiles.delete(key);
    });
  }

  /* ---------- regroupement ------------------------------------------------ */
  /* ---------- enseigne ---------------------------------------------------- */
  /* Un magasin des deux enseignes appartient aux deux reseaux : il reste
     visible quel que soit le filtre, avec le logo de l'enseigne demandee.
     "zt" ne garde que ces adresses-la — c'est un filtre, pas un etat de la
     bascule : la carte montre alors les seuls points communs. */
  function visiblePour(i, f) {
    if (f === "all") return true;
    var b = STORES[i].b || 0;
    if (f === "z") return b === 0 || b === 2;
    if (f === "t") return b === 1 || b === 2;
    return b === 2;
  }

  function brandVisible(i) {
    return visiblePour(i, brandFilter);
  }

  function brandTotal() {
    if (brandFilter === "all") return STORES.length;
    var n = 0;
    for (var i = 0; i < STORES.length; i++) if (brandVisible(i)) n++;
    return n;
  }

  /* Logo du groupe : sous filtre, la pastille prend l'enseigne demandee, sinon
     une adresse « Zolpan + Tollens » afficherait les deux initiales dans une vue
     qui ne parle que d'une marque. */
  function clusterBrand(kind) {
    if (brandFilter === "z") return "z";
    if (brandFilter === "t") return "t";
    if (brandFilter === "zt") return "zt";
    return kind;
  }

  /* Cellule fixe dans le repere du zoom courant : les groupes ne bougent pas
     quand on deplace la carte, seulement quand on change de niveau. */
  function computeClusters() {
    var size = currentSize();
    var halfW = size.w / 2;
    var halfH = size.h / 2;
    var z = Math.round(view.z);
    var margin = 220;
    var cells = new Map();

    for (var i = 0; i < STORES.length; i++) {
      if (!brandVisible(i)) continue;
      var s = STORES[i];
      var px = lngToX(s.ln, z) - view.cx + halfW;
      var py = latToY(s.la, z) - view.cy + halfH;
      if (px < -margin || px > size.w + margin || py < -margin || py > size.h + margin) continue;

      var key = Math.floor(px / CELL) + ":" + Math.floor(py / CELL);
      var cell = cells.get(key);
      if (!cell) { cell = []; cells.set(key, cell); }
      cell.push({ i: i, x: px, y: py });
    }

    var groups = [];
    cells.forEach(function (cell) {
      var gx = 0, gy = 0;
      for (var k = 0; k < cell.length; k++) { gx += cell[k].x; gy += cell[k].y; }
      groups.push({ pts: cell, x: gx / cell.length, y: gy / cell.length });
    });

    /* Deux cellules voisines peuvent tomber a un pixel l'une de l'autre : sans
       fusion, deux logos de 44 px se chevaucheraient. On rapproche donc les
       groupes dont les centres sont plus proches que la boite d'un logo. */
    var merged = true;
    while (merged) {
      merged = false;
      for (var a = 0; a < groups.length && !merged; a++) {
        for (var b = a + 1; b < groups.length; b++) {
          var dx = Math.abs(groups[a].x - groups[b].x);
          var dy = Math.abs(groups[a].y - groups[b].y);
          if (dx >= GAP_X || dy >= GAP_Y) continue;

          var pts = groups[a].pts.concat(groups[b].pts);
          var sx = 0, sy = 0;
          for (var p = 0; p < pts.length; p++) { sx += pts[p].x; sy += pts[p].y; }
          groups[a] = { pts: pts, x: sx / pts.length, y: sy / pts.length };
          groups.splice(b, 1);
          merged = true;
          break;
        }
      }
    }

    return groups.map(function (g) {
      var ids = [];
      var zOnly = 0, tOnly = 0, both = 0;

      for (var q = 0; q < g.pts.length; q++) {
        var id = g.pts[q].i;
        var brand = STORES[id].b || 0;
        ids.push(id);
        if (brand === 2) both++;
        else if (brand === 1) tOnly++;
        else zOnly++;
      }

      var kind;
      if (ids.length === 1) {
        kind = ["z", "t", "zt"][STORES[ids[0]].b || 0];
      } else if (both === 0 && tOnly > zOnly) {
        kind = "t";           /* zone Tollens seule */
      } else if (tOnly > 0) {
        kind = "zt";          /* les deux enseignes dans le meme secteur */
      } else {
        kind = "z";
      }

      kind = clusterBrand(kind);

      return {
        x: g.x,
        y: g.y,
        ids: ids,
        brand: kind === "t" ? 1 : kind === "zt" ? 2 : 0,
        single: ids.length === 1
      };
    });
  }

  function markerHtml(c) {
    var cls = BRANDS[c.brand].cls;
    var html;

    /* Magasin des deux enseignes : pastille coupee vert / bleu, les deux
       initiales lisibles. */
    if (cls === "zt") {
      html = '<span class="m3d-badge m3d-badge--zt">' +
        '<span class="m3d-badge-z">Z</span><span class="m3d-badge-t">T</span></span>';
    } else {
      html = '<span class="m3d-badge m3d-badge--' + cls + '">' +
        (cls === "t" ? "T" : "Z") + "</span>";
    }

    if (!c.single) {
      html += '<span class="m3d-count">' + c.ids.length + "</span>";
    }
    return html;
  }

  function renderMarkers() {
    var clusters = computeClusters();
    var seen = new Set();

    /* Les pastilles rapetissent quand on s'eloigne : a l'echelle de la France
       elles se chevauchent moins, et au plus pres elles reprennent leur taille
       pleine. Une seule variable CSS suffit pour tout le calque.
       Sur un ecran de telephone la reduction s'arrete a 0,72 : en dessous, la
       cible tombe sous 30 px et le pouce rate la pastille. */
    var s = view.z <= 6 ? 0.58 : view.z <= 8 ? 0.68 : view.z <= 10 ? 0.8 : view.z <= 12 ? 0.9 : 1;
    if (window.innerWidth <= 620) s = Math.max(s, 0.72);
    el.pins.style.setProperty("--pin-s", String(s));

    for (var i = 0; i < clusters.length; i++) {
      var c = clusters[i];
      var key = c.ids.join(",");
      seen.add(key);
      var node = markers.get(key);

      if (!node) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "m3d-pin";
        node.dataset.key = key;
        node.dataset.ids = key;
        el.pins.appendChild(node);
        markers.set(key, node);
      }

      var label = c.single
        ? STORES[c.ids[0]].n
        : c.ids.length + " points de vente · cliquez pour séparer";
      /* Le nom accessible sort du contenu du bouton : un aria-label separe
         ferait echouer label-content-name-mismatch des que le libelle visible
         ne s'y retrouve pas mot pour mot. */
      var want = markerHtml(c) +
        '<span class="m3d-label">' + escapeHtml(label) + "</span>" +
        '<span class="sr-only"> ' +
        escapeHtml((c.single ? STORES[c.ids[0]].a + " — " : "") + BRANDS[c.brand].label) +
        "</span>";
      if (node.__html !== want) { node.innerHTML = want; node.__html = want; }

      node.classList.toggle("m3d-pin--multi", !c.single);
      node.classList.toggle("m3d-pin--on", c.single && c.ids[0] === selected);
      node.style.transform =
        "translate3d(" + Math.round(c.x) + "px," + Math.round(c.y) + "px,0) scale(var(--pin-s,1))";
      node.style.zIndex = String(1000 - Math.round(c.y));
    }

    markers.forEach(function (node, key) {
      if (seen.has(key)) return;
      if (node.parentNode) node.parentNode.removeChild(node);
      markers.delete(key);
    });
  }

  /* ---------- rendu ------------------------------------------------------- */
  function draw() {
    renderTiles();
    renderMarkers();
    el.plane.style.transform = view.tilt > 0
      ? "perspective(1500px) rotateX(" + view.tilt + "deg) scale(" +
        (1 + view.tilt / 90 * 0.9) + ")"
      : "none";
    el.zoomLabel.textContent = "z" + Math.round(view.z);
    el.tiltLabel.textContent = Math.round(view.tilt) + "\u00b0";
    /* Au ras du sol on rend aux tuiles un peu de couleur : le gris pale sert a
       lire la France entiere, pas a distinguer les toits d'un quartier. */
    el.viewport.classList.toggle("m3d-viewport--deep", view.z >= 15);
  }

  /* Peinture synchrone : un onglet en arriere-plan ne recoit aucune frame, et
     la carte ne doit jamais rester vide. */
  function schedule() {
    if (painting) return;
    painting = true;
    try { draw(); } finally { painting = false; }
  }

  /* ---------- pan / zoom --------------------------------------------------- */
  function bindPointer() {
    var dragging = false;
    var lastX = 0, lastY = 0;
    var moved = 0;

    /* Les controles poses dans le viewport (fiche, legende, boutons) doivent
       recevoir leur clic : sans cette garde, le pointerdown arme le glisser et
       capture le pointeur, le clic est rejoue sur le viewport et le bouton ne
       repond jamais. */
    function dansUnControle(t) {
      return !!(t.closest(".m3d-pin") || t.closest(".m3d-ui") ||
                t.closest(".m3d-card") || t.closest(".m3d-legend"));
    }

    el.viewport.addEventListener("pointerdown", function (e) {
      if (dansUnControle(e.target)) return;
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      try { el.viewport.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.viewport.classList.add("is-dragging");
    });

    el.viewport.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      /* Sous inclinaison, l'axe vertical est compresse : on compense pour que
         le point saisi reste sous le doigt. */
      var k = view.tilt > 0 ? 1 / Math.cos(view.tilt * Math.PI / 180) : 1;
      view.cx -= dx;
      view.cy -= dy * k;
      schedule();
    });

    function end(e) {
      if (!dragging) return;
      dragging = false;
      el.viewport.classList.remove("is-dragging");
      try { el.viewport.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (moved < 4) el.viewport.dispatchEvent(new CustomEvent("m3d:mapclick"));
    }
    el.viewport.addEventListener("pointerup", end);
    el.viewport.addEventListener("pointercancel", end);

    function zoomAt(clientX, clientY, step) {
      var size = currentSize();
      var rect = el.viewport.getBoundingClientRect();
      var mx = clientX - rect.left - size.w / 2;
      var my = clientY - rect.top - size.h / 2;
      var lat = yToLat(view.cy + my, Math.round(view.z));
      var lng = xToLng(view.cx + mx, Math.round(view.z));
      view.z = clamp(view.z + step, MIN_Z, MAX_Z);
      centerOn(lat, lng, view.z);
      view.cx -= mx;
      view.cy -= my;
      schedule();
    }

    el.viewport.addEventListener("wheel", function (e) {
      if (dansUnControle(e.target)) return;
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1 : -1);
    }, { passive: false });

    el.viewport.addEventListener("dblclick", function (e) {
      if (dansUnControle(e.target)) return;
      zoomAt(e.clientX, e.clientY, 1);
    });
  }

  function zoomBy(step) {
    /* Le centre est conserve en latitude / longitude : cx et cy vivent dans le
       repere du zoom courant, les reutiliser tels quels ferait sauter la carte
       a l'autre bout du monde. */
    var lat = yToLat(view.cy, Math.round(view.z));
    var lng = xToLng(view.cx, Math.round(view.z));
    view.z = clamp(view.z + step, MIN_Z, MAX_Z);
    centerOn(lat, lng, view.z);
    schedule();
  }

  /* ---------- animation ---------------------------------------------------- */
  function flyTo(lat, lng, z, ms) {
    var fromLat = yToLat(view.cy, Math.round(view.z));
    var fromLng = xToLng(view.cx, Math.round(view.z));
    var fromZ = view.z;
    var toZ = clamp(z, MIN_Z, MAX_Z);
    var dur = ms || 620;
    var t0 = performance.now();

    function step() {
      var t = clamp((performance.now() - t0) / dur, 0, 1);
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      /* Le zoom reste entier : cx et cy vivent dans le repere du zoom arrondi,
         et un niveau fractionnaire les ferait deriver loin du point vise. */
      centerOn(
        fromLat + (lat - fromLat) * e,
        fromLng + (lng - fromLng) * e,
        Math.round(fromZ + (toZ - fromZ) * e)
      );
      schedule();
      if (t < 1) setTimeout(step, 16);
    }
    step();
  }

  /* ---------- photo satellite de la fiche --------------------------------- */
  /* Mosaique de tuiles IGN centree sur le magasin : la vue aerienne demandee,
     sans cle d'API et sans requete vers Google. Le conteneur nait vide, il est
     rempli une fois la fiche affichee et sa largeur reelle connue. */
  function photoHtml() {
    return '<div class="m3d-photo" aria-hidden="true"><span class="m3d-photo-pin"></span></div>';
  }

  function fillPhoto(s) {
    var box = el.card.querySelector(".m3d-photo");
    if (!box) return;

    var z = 18;
    var W = box.clientWidth || 300;
    var H = box.clientHeight || 148;
    var left = lngToX(s.ln, z) - W / 2;
    var top = latToY(s.la, z) - H / 2;
    var n = Math.pow(2, z);
    var tx0 = Math.floor(left / TILE);
    var ty0 = Math.floor(top / TILE);
    var tx1 = Math.floor((left + W - 1) / TILE);
    var ty1 = Math.floor((top + H - 1) / TILE);
    var frag = document.createDocumentFragment();

    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var img = document.createElement("img");
        img.alt = "";
        img.decoding = "async";
        img.src = wmts(
          LAYERS.satellite.id, LAYERS.satellite.fmt,
          z, ((tx % n) + n) % n, ty
        );
        img.style.left = Math.round(tx * TILE - left) + "px";
        img.style.top = Math.round(ty * TILE - top) + "px";
        frag.appendChild(img);
      }
    }
    box.appendChild(frag);
  }

  /* ---------- fiche -------------------------------------------------------- */
  function renderCard(i) {
    var s = STORES[i];
    if (!s) return;
    selected = i;

    var tel = s.p ? s.p.replace(/[^\d+]/g, "") : "";
    var telHref = tel.length >= 9
      ? "tel:" + (tel.indexOf("0") === 0 ? "+33" + tel.slice(1) : "+" + tel)
      : "";
    var brand = BRANDS[s.b || 0];

    el.card.innerHTML =
      photoHtml() +
      '<button class="m3d-card-close" type="button" aria-label="Fermer la fiche">&times;</button>' +
      '<div class="m3d-card-body">' +
        '<span class="m3d-card-kicker">' + brand.label + "</span>" +
        "<h2>" + escapeHtml(s.n) + "</h2>" +
        '<p class="m3d-card-addr">' + escapeHtml(s.a) + "</p>" +
        (s.p ? '<a class="m3d-card-tel" href="' + telHref + '">' + escapeHtml(s.p) + "</a>" : "") +
        '<div class="m3d-card-actions">' +
          /* La forme /web/@… est reecrite en @0,0 par Earth ; la forme /search/
             conserve la cible et pose un repere sur le magasin. */
          '<a class="btn" href="https://earth.google.com/web/search/' + coord(s.la) + "," + coord(s.ln) +
            '" target="_blank" rel="noopener">Google Earth</a>' +
          '<a class="btn btn--outline" href="https://www.google.com/maps/dir/?api=1&destination=' +
            coord(s.la) + "," + coord(s.ln) + '" target="_blank" rel="noopener">Itin&eacute;raire</a>' +
        "</div>" +
        (lienExterne(s.u) ? '<a class="m3d-card-link" href="' + lienExterne(s.u) + '" target="_blank" rel="noopener">Fiche officielle sur zolpan.fr</a>' : "") +
      "</div>";

    el.card.hidden = false;
    fillPhoto(s);
    var close = el.card.querySelector(".m3d-card-close");
    if (close) close.addEventListener("click", function () {
      el.card.hidden = true;
      selected = -1;
      schedule();
    });
    schedule();
  }

  /* ---------- interactions ------------------------------------------------ */
  function focusStore(i) {
    var s = STORES[i];
    if (!s) return;
    flyTo(s.la, s.ln, Math.max(17, view.z));
    renderCard(i);
    history.replaceState(null, "", "#s-" + i);
  }

  function bindMarkers() {
    el.pins.addEventListener("click", function (e) {
      var b = e.target.closest(".m3d-pin");
      if (!b) return;
      var ids = b.dataset.ids.split(",").map(Number);
      if (ids.length === 1) { focusStore(ids[0]); return; }
      focusCluster(ids);
    });
  }

  /* Zoom auquel une emprise tient dans le cadre. Les ecarts sont mesures au
     zoom 0, ou le monde tient dans 256 px : les rapporter tels quels donne un
     logarithme de l'infini des que deux magasins sont voisins. */
  function fitZoom(minLa, maxLa, minLn, maxLn, ratio) {
    var size = currentSize();
    var pad = Math.min(120, Math.min(size.w, size.h) * ratio);
    var fitW = Math.max(1, size.w - 2 * pad);
    var fitH = Math.max(1, size.h - 2 * pad);
    var dx = Math.abs(lngToX(maxLn, 0) - lngToX(minLn, 0));
    var dy = Math.abs(latToY(minLa, 0) - latToY(maxLa, 0));
    var z = Math.min(
      dx > 1e-9 ? Math.log(fitW / dx) / Math.LN2 : MAX_Z,
      dy > 1e-9 ? Math.log(fitH / dy) / Math.LN2 : MAX_Z
    );
    return isFinite(z) ? z : MAX_Z;
  }

  /* Groupe : on cadre l'ensemble de ses magasins, pas son seul barycentre —
     sinon on peut atterrir au milieu des champs et zoomer dans le vide. */
  function focusCluster(ids) {
    var minLa = 90, maxLa = -90, minLn = 180, maxLn = -180;

    for (var i = 0; i < ids.length; i++) {
      var s = STORES[ids[i]];
      if (!s) continue;
      if (s.la < minLa) minLa = s.la;
      if (s.la > maxLa) maxLa = s.la;
      if (s.ln < minLn) minLn = s.ln;
      if (s.ln > maxLn) maxLn = s.ln;
    }
    if (minLa > maxLa) return;

    var z = fitZoom(minLa, maxLa, minLn, maxLn, 0.16);

    /* Le zoom utile est celui qui remplit le cadre avec le groupe : au-dela,
       les magasins sortent de l'ecran et on perd justement ceux qu'on veut
       voir. Un groupe naît dans une seule cellule de 110 px, il tient donc
       toujours au zoom courant : le cadrage ne peut que monter, jamais
       dezoomer sous les pieds du visiteur. */
    z = clamp(Math.round(z), Math.round(view.z) + 1, MAX_Z);

    flyTo((minLa + maxLa) / 2, (minLn + maxLn) / 2, z, 640);
  }

  /* ---------- liste -------------------------------------------------------- */
  var listItems = [];

  function normalize(s) {
    return String(s).toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function buildList() {
    var frag = document.createDocumentFragment();
    listItems = [];
    STORES.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "m3d-item";
      b.dataset.i = String(i);
      b.dataset.s = normalize(s.n + " " + s.a + " " + BRANDS[s.b || 0].label);
      var brand = BRANDS[s.b || 0];
      var initial = brand.cls === "t" ? "T" : brand.cls === "z" ? "Z" : "";
      b.innerHTML = '<span class="m3d-item-brand m3d-item-brand--' + brand.cls +
        '" aria-hidden="true">' + initial + "</span>" +
        '<span class="m3d-item-text"><span class="m3d-item-name">' + escapeHtml(s.n) +
        '</span><span class="m3d-item-addr">' + escapeHtml(s.a) + "</span></span>";
      listItems.push(b);
      frag.appendChild(b);
    });
    el.list.appendChild(frag);

    el.list.addEventListener("click", function (e) {
      var b = e.target.closest(".m3d-item");
      if (!b) return;
      var i = parseInt(b.dataset.i, 10);
      focusStore(i);
      Array.prototype.forEach.call(el.list.children, function (c) {
        c.classList.toggle("is-on", c === b);
      });
    });
  }

  /* Filtre d'enseigne et recherche se composent : le compteur annonce ce qui
     reste visible sur le total de l'enseigne choisie, pas sur les 283. */
  function applyFilters() {
    var terms = el.search ? normalize(el.search.value.slice(0, 80)).split(" ").filter(Boolean) : [];
    var shown = 0;

    for (var i = 0; i < listItems.length; i++) {
      var b = listItems[i];
      var ok = brandVisible(parseInt(b.dataset.i, 10));

      if (ok) {
        var hay = b.dataset.s;
        for (var j = 0; j < terms.length; j++) {
          if (hay.indexOf(terms[j]) === -1) { ok = false; break; }
        }
      }

      b.hidden = !ok;
      if (ok) shown++;
    }

    if (el.searchCount) el.searchCount.textContent = shown + " / " + brandTotal();
    el.list.scrollTop = 0;
  }

  /* scrollIntoView fait aussi defiler le document : au chargement, la tete du
     panneau passait sous l'en-tete. On ne bouge que la liste. */
  function scrollRowIntoList(row) {
    var lr = el.list.getBoundingClientRect();
    var rr = row.getBoundingClientRect();
    if (rr.top < lr.top) el.list.scrollTop -= (lr.top - rr.top) + 6;
    else if (rr.bottom > lr.bottom) el.list.scrollTop += (rr.bottom - lr.bottom) + 6;
  }

  /* ---------- recherche, geolocalisation, legende -------------------------- */
  function note(msg) {
    if (el.note) el.note.textContent = msg || "";
  }

  function highlightRow(i) {
    var row = el.list.children[i];
    if (!row) return;
    Array.prototype.forEach.call(el.list.children, function (c) {
      c.classList.toggle("is-on", c === row);
    });
    scrollRowIntoList(row);
  }

  /* Cadrage sur un ensemble : contrairement a focusCluster, une recherche peut
     porter sur toute la France et doit donc pouvoir dezoomer. */
  function fitStores(ids, maxZ) {
    if (!ids.length) return;
    if (ids.length === 1) { focusStore(ids[0]); return; }

    var minLa = 90, maxLa = -90, minLn = 180, maxLn = -180;
    for (var i = 0; i < ids.length; i++) {
      var s = STORES[ids[i]];
      if (!s) continue;
      if (s.la < minLa) minLa = s.la;
      if (s.la > maxLa) maxLa = s.la;
      if (s.ln < minLn) minLn = s.ln;
      if (s.ln > maxLn) maxLn = s.ln;
    }
    if (minLa > maxLa) return;

    var z = fitZoom(minLa, maxLa, minLn, maxLn, 0.18);

    flyTo((minLa + maxLa) / 2, (minLn + maxLn) / 2,
      clamp(Math.round(z), MIN_Z, maxZ || 15), 720);
  }

  function distanceKm(la1, ln1, la2, ln2) {
    var dLa = (la2 - la1) * Math.PI / 180;
    var dLn = (ln2 - ln1) * Math.PI / 180;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
      Math.cos(la1 * Math.PI / 180) * Math.cos(la2 * Math.PI / 180) *
      Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function visibleIds() {
    var ids = [];
    for (var i = 0; i < listItems.length; i++) {
      if (!listItems[i].hidden) ids.push(parseInt(listItems[i].dataset.i, 10));
    }
    return ids;
  }

  /* Le bouton du champ ne doit pas seulement filtrer la liste : il cadre le
     resultat. Un seul magasin : on l'ouvre. Plusieurs : on les tient tous. */
  function flyToFirstMatch() {
    var ids = visibleIds();
    if (!ids.length) {
      note("Aucun magasin ne correspond. Essayez un code postal ou une ville.");
      return;
    }
    note("");
    if (ids.length === 1) {
      focusStore(ids[0]);
      highlightRow(ids[0]);
      return;
    }
    fitStores(ids, 13);
  }

  function bindGeo() {
    var btn = el.geo;
    if (!btn) return;

    btn.addEventListener("click", function () {
      if (btn.getAttribute("aria-busy") === "true") return;
      if (!navigator.geolocation) {
        note("La g\u00e9olocalisation n'est pas disponible dans ce navigateur.");
        return;
      }

      btn.setAttribute("aria-busy", "true");
      btn.disabled = true;
      note("Recherche de votre position\u2026");

      navigator.geolocation.getCurrentPosition(function (pos) {
        btn.removeAttribute("aria-busy");
        btn.disabled = false;

        var la = pos.coords.latitude;
        var ln = pos.coords.longitude;
        if (!isFinite(la) || !isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) {
          note("Position re\u00e7ue illisible. Cherchez une ville \u00e0 la place.");
          return;
        }

        var best = -1, bestD = Infinity;
        for (var i = 0; i < STORES.length; i++) {
          if (!brandVisible(i)) continue;
          var d = distanceKm(la, ln, STORES[i].la, STORES[i].ln);
          if (d < bestD) { bestD = d; best = i; }
        }

        flyTo(la, ln, 11, 900);

        if (best < 0) {
          note("Aucun magasin ne correspond au filtre d'enseigne en cours.");
          return;
        }
        highlightRow(best);
        note("Le plus proche\u00a0: " + STORES[best].n + ", \u00e0 " +
          Math.round(bestD) + " km.");
      }, function (err) {
        btn.removeAttribute("aria-busy");
        btn.disabled = false;
        note(err && err.code === 1
          ? "Position refus\u00e9e. Cherchez une ville \u00e0 la place."
          : "Position introuvable. Cherchez une ville \u00e0 la place.");
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
    });
  }

  function bindLegend() {
    if (!el.legend || !el.legendBtn) return;

    el.legendBtn.addEventListener("click", function () {
      var open = el.legend.classList.toggle("is-open");
      el.legendBtn.setAttribute("aria-expanded", String(open));
      el.legendBtn.textContent = open ? "Masquer la l\u00e9gende" : "Voir la l\u00e9gende";
    });

    /* Les trois lignes de la legende sont les filtres : la carte ne montre
       plus une legende qui ne repond pas au clic. Un second appui sur la
       ligne deja active revient a toutes les enseignes. */
    if (el.legendItems) {
      var items = el.legendItems.querySelectorAll("[data-brand]");
      Array.prototype.forEach.call(items, function (b) {
        b.addEventListener("click", function () {
          var f = b.getAttribute("data-brand");
          setBrand(brandFilter === f ? "all" : f);
        });
      });
      ecritLegendes();
    }

    if (el.legendReset) {
      el.legendReset.addEventListener("click", function () { setBrand("all"); });
    }

    paintLegend();
  }

  /* Comptes et libelles accessibles : le nombre sort des donnees, jamais d'un
     chiffre ecrit a la main qui divergerait au premier ajout de magasin. */
  function ecritLegendes() {
    var n = { z: 0, t: 0, zt: 0 };
    for (var i = 0; i < STORES.length; i++) {
      var b = STORES[i].b || 0;
      if (b === 0) { n.z++; }
      else if (b === 1) { n.t++; }
      else { n.z++; n.t++; n.zt++; }
    }
    /* Pas de aria-label : le texte visible (compteur inclus) reste la seule
       source du nom accessible, donc jamais de desaccord entre les deux. */
    ["z", "t", "zt"].forEach(function (f) {
      var b = el.legendItems.querySelector('[data-brand="' + f + '"]');
      if (!b) return;
      var nb = b.querySelector(".m3d-legend-nb");
      if (nb) nb.textContent = n[f];
    });
  }

  function paintLegend() {
    if (!el.legendItems) return;
    var items = el.legendItems.querySelectorAll("[data-brand]");
    Array.prototype.forEach.call(items, function (b) {
      var on = b.getAttribute("data-brand") === brandFilter;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (el.legendReset) el.legendReset.hidden = brandFilter === "all";
  }

  /* ---------- carte agrandie ----------------------------------------------- */
  /* L'etat vit sur <body> : la carte s'allonge, l'annuaire s'efface. Le
     libelle du bouton dit l'action, pas l'etat — meme regle que "Voir la
     legende", donc pas de aria-pressed qui doublerait l'information. */
  function bindGrand() {
    if (!el.grand) return;

    function peint() {
      var grand = document.body.classList.contains("carte-grande");
      if (el.grandTxt) el.grandTxt.textContent = grand ? "R\u00e9duire la carte" : "Agrandir la carte";
    }

    el.grand.addEventListener("click", function () {
      var grand = !document.body.classList.contains("carte-grande");
      document.body.classList.toggle("carte-grande", grand);
      peint();

      /* Sans ce recentrage, l'agrandissement se paie d'un defilement a la
         main : la carte pousse l'annuaire hors de l'ecran mais reste sous le
         pli. 74 px = hauteur de l'en-tete colle. */
      if (grand && el.mapSec) {
        var y = el.mapSec.getBoundingClientRect().top + window.pageYOffset - 74;
        try {
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        } catch (e) {
          window.scrollTo(0, Math.max(0, y));
        }
      }

      schedule();
    });

    peint();
  }

  function bindSearch() {
    if (el.search) {
      el.search.addEventListener("input", function () {
        note("");
        applyFilters();
      });
    }
    if (!el.form) return;

    el.form.addEventListener("submit", function (e) {
      e.preventDefault();
      applyFilters();
      flyToFirstMatch();
    });

    bindGeo();
  }

  function bindFilter() {
    if (!el.brandSwitch) return;

    el.brandSwitch.addEventListener("click", function () {
      /* all -> z -> t -> zt -> all : la bascule fait le tour des quatre vues,
         dans le meme ordre que la legende. */
      var suite = { all: "z", z: "t", t: "zt", zt: "all" };
      setBrand(suite[brandFilter] || "z");
    });

    if (el.brandAll) {
      el.brandAll.addEventListener("click", function () { setBrand("all"); });
    }

    paintBrandSwitch();
  }

  function setBrand(next) {
    if (!BRAND_STATE[next]) next = "all";
    if (brandFilter === next) return;
    brandFilter = next;

    /* La fiche ouverte peut appartenir a l'enseigne qu'on vient de masquer. */
    if (selected > -1 && !brandVisible(selected)) {
      selected = -1;
      el.card.hidden = true;
      if (/^#s-\d+$/.test(location.hash)) {
        history.replaceState(null, "", location.pathname + location.search);
      }
    }

    paintBrandSwitch();
    applyFilters();
    schedule();
  }

  /* Le bouton dit ce qu'on regarde et ce qu'il montrera ensuite : pas besoin de
     legende, l'etat et l'action tiennent dans le meme libelle. */
  var BRAND_STATE = {
    all: { now: "Zolpan + Tollens", next: "Voir Zolpan seulement", mark: "zt" },
    z: { now: "Zolpan seulement", next: "Voir Tollens seulement", mark: "z" },
    t: { now: "Tollens seulement", next: "Voir les deux enseignes", mark: "t" },
    zt: { now: "Les deux enseignes", next: "Voir tout le r\u00e9seau", mark: "zt" }
  };

  function paintBrandSwitch() {
    var st = BRAND_STATE[brandFilter] || BRAND_STATE.all;

    if (el.brandNow) el.brandNow.textContent = st.now;
    if (el.brandNext) el.brandNext.textContent = st.next;

    if (el.brandMark) {
      el.brandMark.className = "m3d-switch-mark m3d-switch-mark--" + st.mark;
      el.brandMark.innerHTML = st.mark === "zt"
        ? '<span class="m3d-switch-z">Z</span><span class="m3d-switch-t">T</span>'
        : st.mark === "t" ? "T" : "Z";
    }

    if (el.brandAll) el.brandAll.hidden = brandFilter === "all";
    paintLegend();
  }

  /* ---------- chrome ------------------------------------------------------- */
  function applyLayer() {
    el.attr.innerHTML = LAYERS[layer].attr;
    el.viewport.classList.toggle("m3d-viewport--plan", layer === "plan");
  }

  function bindChrome() {
    el.zoomIn.addEventListener("click", function () { zoomBy(1); });
    el.zoomOut.addEventListener("click", function () { zoomBy(-1); });

    el.tilt.addEventListener("input", function () {
      view.tilt = parseInt(el.tilt.value, 10);
      el.plane.classList.add("is-tilting");
      clearTimeout(tiltTimer);
      tiltTimer = setTimeout(function () {
        el.plane.classList.remove("is-tilting");
      }, 320);
      schedule();
    });

    el.layerButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        if (layer === b.dataset.layer) return;
        layer = b.dataset.layer;
        el.layerButtons.forEach(function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        applyLayer();
        tiles.forEach(function (img) { if (img.parentNode) img.parentNode.removeChild(img); });
        tiles.clear();
        schedule();
      });
    });

    el.reset.addEventListener("click", function () {
      view.tilt = 0;
      el.tilt.value = "0";
      flyTo(43.2376559, 0.0457276, 17, 900);
      if (tarbesIndex > -1) {
        renderCard(tarbesIndex);
        /* Le bouton ramene a Tarbes : l'URL doit dire la meme chose, sinon un
           rechargement rouvre la fiche precedente. */
        history.replaceState(null, "", "#s-" + tarbesIndex);
      }
    });

    el.viewport.addEventListener("m3d:mapclick", function () {
      el.card.hidden = true;
      selected = -1;
      schedule();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !el.card.hidden) {
        el.card.hidden = true;
        selected = -1;
        schedule();
      }
    });

    var rt = 0;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(schedule, 120);
    });
  }

  /* ---------- demarrage ---------------------------------------------------- */
  var tarbesIndex = -1;

  function init() {
    el.viewport = document.getElementById("m3d-viewport");
    if (!el.viewport) return;

    el.plane = document.getElementById("m3d-plane");
    el.pins = document.getElementById("m3d-pins");
    el.list = document.getElementById("m3d-list");
    el.card = document.getElementById("m3d-card");
    el.search = document.getElementById("m3d-search");
    el.searchCount = document.getElementById("m3d-search-count");
    el.form = document.getElementById("m3d-search-form");
    el.geo = document.getElementById("m3d-geo");
    el.note = document.getElementById("m3d-note");
    el.legend = document.getElementById("m3d-legend");
    el.legendBtn = document.getElementById("m3d-legend-btn");
    el.legendItems = document.getElementById("m3d-legend-items");
    el.legendReset = document.getElementById("m3d-legend-reset");
    el.grand = document.getElementById("m3d-grand");
    el.grandTxt = document.getElementById("m3d-grand-txt");
    el.mapSec = document.querySelector(".m3d-map");
    el.zoomIn = document.getElementById("m3d-zoom-in");
    el.zoomOut = document.getElementById("m3d-zoom-out");
    el.zoomLabel = document.getElementById("m3d-zoom-label");
    el.tilt = document.getElementById("m3d-tilt");
    el.tiltLabel = document.getElementById("m3d-tilt-label");
    el.reset = document.getElementById("m3d-reset");
    el.attr = document.getElementById("m3d-attr");
    el.layerButtons = Array.prototype.slice.call(
      document.querySelectorAll("[data-layer]")
    );
    el.brandSwitch = document.getElementById("m3d-brand-switch");
    el.brandNow = document.getElementById("m3d-brand-now");
    el.brandNext = document.getElementById("m3d-brand-next");
    el.brandMark = document.getElementById("m3d-brand-mark");
    el.brandAll = document.getElementById("m3d-brand-all");
    if (!STORES.length) {
      el.viewport.innerHTML =
        '<p class="m3d-fallback">La carte n\'a pas pu charger ses donn\u00e9es. ' +
        'Les fiches restent disponibles sur <a href="points-de-vente.html">la page des points de vente</a>.</p>';
      return;
    }

    for (var i = 0; i < STORES.length; i++) {
      if (STORES[i].n === "Tarbes") { tarbesIndex = i; break; }
    }

    buildList();
    bindPointer();
    bindMarkers();
    bindSearch();
    bindFilter();
    bindChrome();
    bindLegend();
    bindGrand();

    /* Vue d'ouverture : la France entiere, tous les points visibles d'un coup. */
    centerOn(46.8, 1.9, 6);
    applyLayer();
    if (el.searchCount) el.searchCount.textContent = STORES.length + " / " + STORES.length;


    var m = /^#s-(\d+)$/.exec(location.hash);
    if (m) {
      var idx = parseInt(m[1], 10);
      if (STORES[idx]) {
        centerOn(STORES[idx].la, STORES[idx].ln, 17);
        renderCard(idx);
        var row = el.list.children[idx];
        if (row) { row.classList.add("is-on"); scrollRowIntoList(row); }
      }
    } else if (tarbesIndex > -1) {
      /* Tarbes reste la porte d'entree : ligne marquee et ramenee en vue, sans
         ouvrir la fiche pour laisser voir le reseau. */
      var tr = el.list.children[tarbesIndex];
      if (tr) {
        tr.classList.add("is-on");
        scrollRowIntoList(tr);
      }
    }

    schedule();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

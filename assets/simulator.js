/* ==========================================================================
   Zolpan Tarbes — simulateur de couleurs
   Deux scènes SVG, un nuancier de références RAL classiques, aucun réseau.
   Chaque surface reçoit la teinte choisie, éclaircie ou assombrie selon son
   orientation pour garder la lecture du volume.

   Le nuancier n'est pas la palette commerciale Zolpan : ce sont les repères RAL
   que le magasin met à la teinte au comptoir. Les valeurs hexadécimales sont
   les approximations publiées du RAL classique — un écran ne remplace pas un
   échantillon appliqué, et la note sous le simulateur le dit.
   ========================================================================== */
(function () {
  "use strict";

  var FAMILIES = [
    { id: "all", label: "Tout" },
    { id: "neutres", label: "Neutres" },
    { id: "jaunes", label: "Jaunes et ocres" },
    { id: "rouges", label: "Oranges et rouges" },
    { id: "verts", label: "Verts" },
    { id: "bleus", label: "Bleus" },
    { id: "gris", label: "Gris et bruns" }
  ];

  var RAL = [
    /* --- neutres ------------------------------------------------------- */
    { n: "Blanc pur",        r: "RAL 9010", h: "#F1ECE1", f: "neutres" },
    { n: "Blanc trafic",     r: "RAL 9016", h: "#F1F0EA", f: "neutres" },
    { n: "Blanc crème",      r: "RAL 9001", h: "#E9E0D2", f: "neutres" },
    { n: "Blanc gris",       r: "RAL 9002", h: "#D7D5CC", f: "neutres" },
    { n: "Blanc signal",     r: "RAL 9003", h: "#ECEDE6", f: "neutres" },
    { n: "Papyrus",          r: "RAL 9018", h: "#CFD3CD", f: "neutres" },
    { n: "Blanc perle",      r: "RAL 1013", h: "#E3D9C6", f: "neutres" },
    { n: "Ivoire clair",     r: "RAL 1015", h: "#E6D2B5", f: "neutres" },
    { n: "Ivoire",           r: "RAL 1014", h: "#DDC49A", f: "neutres" },
    { n: "Gris soie",        r: "RAL 7044", h: "#BDBDB2", f: "neutres" },
    { n: "Gris clair",       r: "RAL 7035", h: "#D7D7D7", f: "neutres" },
    { n: "Gris pierre",      r: "RAL 7030", h: "#8A8B84", f: "neutres" },

    /* --- jaunes et ocres ------------------------------------------------ */
    { n: "Jaune beige",      r: "RAL 1000", h: "#CCC58F", f: "jaunes" },
    { n: "Beige",            r: "RAL 1001", h: "#D1BC8A", f: "jaunes" },
    { n: "Jaune sable",      r: "RAL 1002", h: "#D2B773", f: "jaunes" },
    { n: "Jaune signal",     r: "RAL 1003", h: "#F7BA0B", f: "jaunes" },
    { n: "Jaune or",         r: "RAL 1004", h: "#E4A010", f: "jaunes" },
    { n: "Jaune miel",       r: "RAL 1005", h: "#DC9D00", f: "jaunes" },
    { n: "Jaune maïs",       r: "RAL 1006", h: "#DDA10C", f: "jaunes" },
    { n: "Jaune narcisse",   r: "RAL 1007", h: "#E8A20C", f: "jaunes" },
    { n: "Brun beige",       r: "RAL 1011", h: "#AF8A54", f: "jaunes" },
    { n: "Jaune citron",     r: "RAL 1012", h: "#D9C022", f: "jaunes" },
    { n: "Jaune colza",      r: "RAL 1021", h: "#E1B000", f: "jaunes" },
    { n: "Jaune trafic",     r: "RAL 1023", h: "#F0B000", f: "jaunes" },

    /* --- oranges et rouges ---------------------------------------------- */
    { n: "Orange jaune",     r: "RAL 2000", h: "#DA6E00", f: "rouges" },
    { n: "Orange rouge",     r: "RAL 2001", h: "#BA481B", f: "rouges" },
    { n: "Orange pastel",    r: "RAL 2003", h: "#F39A5B", f: "rouges" },
    { n: "Orange pur",       r: "RAL 2004", h: "#E25303", f: "rouges" },
    { n: "Orange clair",     r: "RAL 2008", h: "#ED6B21", f: "rouges" },
    { n: "Orange signal",    r: "RAL 2010", h: "#D05F04", f: "rouges" },
    { n: "Rouge feu",        r: "RAL 3000", h: "#A72920", f: "rouges" },
    { n: "Rouge signal",     r: "RAL 3001", h: "#9B2422", f: "rouges" },
    { n: "Rouge carmin",     r: "RAL 3002", h: "#9B2321", f: "rouges" },
    { n: "Rouge rubis",      r: "RAL 3003", h: "#8D1D2C", f: "rouges" },
    { n: "Rouge pourpre",    r: "RAL 3004", h: "#6B1C23", f: "rouges" },
    { n: "Rouge vin",        r: "RAL 3005", h: "#5E2028", f: "rouges" },
    { n: "Rouge tomate",     r: "RAL 3013", h: "#9A2B25", f: "rouges" },
    { n: "Rouge corail",     r: "RAL 3016", h: "#B32821", f: "rouges" },

    /* --- verts ----------------------------------------------------------- */
    { n: "Vert patine",      r: "RAL 6000", h: "#3C7460", f: "verts" },
    { n: "Vert émeraude",    r: "RAL 6001", h: "#2B6A3E", f: "verts" },
    { n: "Vert feuille",     r: "RAL 6002", h: "#315442", f: "verts" },
    { n: "Vert olive",       r: "RAL 6003", h: "#424F46", f: "verts" },
    { n: "Vert bleu",        r: "RAL 6004", h: "#1D3B34", f: "verts" },
    { n: "Vert mousse",      r: "RAL 6005", h: "#2C3227", f: "verts" },
    { n: "Vert bouteille",   r: "RAL 6007", h: "#2B3227", f: "verts" },
    { n: "Vert sapin",       r: "RAL 6009", h: "#26392F", f: "verts" },
    { n: "Vert réséda",      r: "RAL 6011", h: "#6E7A5C", f: "verts" },
    { n: "Vert roseau",      r: "RAL 6013", h: "#7C765A", f: "verts" },
    { n: "Vert jaune",       r: "RAL 6018", h: "#4C9141", f: "verts" },
    { n: "Vert pâle",        r: "RAL 6021", h: "#88A27E", f: "verts" },
    { n: "Vert menthe",      r: "RAL 6029", h: "#007243", f: "verts" },

    /* --- bleus ----------------------------------------------------------- */
    { n: "Bleu violet",      r: "RAL 5000", h: "#354D73", f: "bleus" },
    { n: "Bleu vert",        r: "RAL 5001", h: "#1F4762", f: "bleus" },
    { n: "Bleu outremer",    r: "RAL 5002", h: "#20214F", f: "bleus" },
    { n: "Bleu saphir",      r: "RAL 5003", h: "#1D1F2A", f: "bleus" },
    { n: "Noir bleu",        r: "RAL 5004", h: "#191E28", f: "bleus" },
    { n: "Bleu signal",      r: "RAL 5005", h: "#154889", f: "bleus" },
    { n: "Bleu gentiane",    r: "RAL 5010", h: "#004F7C", f: "bleus" },
    { n: "Bleu acier",       r: "RAL 5011", h: "#1A2B3C", f: "bleus" },
    { n: "Bleu clair",       r: "RAL 5012", h: "#3B8FC4", f: "bleus" },
    { n: "Bleu cobalt",      r: "RAL 5013", h: "#193153", f: "bleus" },
    { n: "Bleu ciel",        r: "RAL 5015", h: "#2271B3", f: "bleus" },
    { n: "Bleu turquoise",   r: "RAL 5018", h: "#058B8C", f: "bleus" },
    { n: "Bleu pastel",      r: "RAL 5024", h: "#6B8CA8", f: "bleus" },

    /* --- gris et bruns --------------------------------------------------- */
    { n: "Gris petit-gris",  r: "RAL 7000", h: "#78858B", f: "gris" },
    { n: "Gris argent",      r: "RAL 7001", h: "#8A9597", f: "gris" },
    { n: "Gris signal",      r: "RAL 7004", h: "#9EA0A1", f: "gris" },
    { n: "Gris anthracite",  r: "RAL 7016", h: "#383E42", f: "gris" },
    { n: "Gris noir",        r: "RAL 7021", h: "#2F3234", f: "gris" },
    { n: "Gris graphite",    r: "RAL 7024", h: "#474A51", f: "gris" },
    { n: "Gris poussière",   r: "RAL 7037", h: "#7D7F7D", f: "gris" },
    { n: "Gris fenêtre",     r: "RAL 7040", h: "#9DA3A6", f: "gris" },
    { n: "Gris trafic A",    r: "RAL 7042", h: "#8F9695", f: "gris" },
    { n: "Gris aluminium",   r: "RAL 9007", h: "#8F8F8C", f: "gris" },
    { n: "Brun noisette",    r: "RAL 8011", h: "#5A3A29", f: "gris" },
    { n: "Brun rouge",       r: "RAL 8012", h: "#66332B", f: "gris" },
    { n: "Brun sépia",       r: "RAL 8014", h: "#4A3526", f: "gris" },
    { n: "Brun chocolat",    r: "RAL 8017", h: "#45322E", f: "gris" },
    { n: "Brun beige",       r: "RAL 8024", h: "#7B5141", f: "gris" }
  ];

  var SCENES = {
    interieur: [
      { key: "ceiling", label: "Plafond", shade: 0.12, def: "#F1ECE1" },
      { key: "left", label: "Mur gauche", shade: -0.18, def: "#DDC49A" },
      { key: "back", label: "Mur de fond", shade: 0, def: "#DDC49A" },
      { key: "right", label: "Mur droit", shade: -0.08, def: "#DDC49A" },
      { key: "floor", label: "Sol", shade: -0.3, def: "#AF8A54" }
    ],
    facade: [
      { key: "facade", label: "Façade", shade: 0, def: "#E3D9C6" },
      { key: "roof", label: "Toiture", shade: -0.05, def: "#474A51" },
      { key: "joinery", label: "Menuiseries", shade: -0.06, def: "#315442" }
    ]
  };

  var state = { scene: "interieur", target: "back", family: "all", colors: {} };

  Object.keys(SCENES).forEach(function (scene) {
    SCENES[scene].forEach(function (s) {
      state.colors[scene + ":" + s.key] = s.def;
    });
  });

  var els = {};

  function hexToRgb(hex) {
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16)
    };
  }

  function toHex(v) {
    var c = Math.max(0, Math.min(255, Math.round(v))).toString(16);
    return c.length === 1 ? "0" + c : c;
  }

  /* f < 0 assombrit, f > 0 éclaircit */
  function shade(hex, f) {
    var c = hexToRgb(hex);
    function mix(v) { return f < 0 ? v * (1 + f) : v + (255 - v) * f; }
    return "#" + toHex(mix(c.r)) + toHex(mix(c.g)) + toHex(mix(c.b));
  }

  function surfaces(scene) {
    var svg = document.getElementById("scene-" + scene);
    if (!svg) return [];
    return Array.prototype.slice.call(svg.querySelectorAll("[data-surface]"));
  }

  function currentDef() {
    var list = SCENES[state.scene];
    for (var i = 0; i < list.length; i++) if (list[i].key === state.target) return list[i];
    return list[0];
  }

  function currentColor() {
    return state.colors[state.scene + ":" + state.target];
  }

  /* Retrouve l'entrée du nuancier correspondant à un hexadécimal, pour afficher
     le nom et la référence RAL sous la pastille. */
  function entryFor(hex) {
    var up = hex.toUpperCase();
    for (var i = 0; i < RAL.length; i++) {
      if (RAL[i].h.toUpperCase() === up) return RAL[i];
    }
    return null;
  }

  function apply() {
    var defs = SCENES[state.scene];

    defs.forEach(function (def) {
      var color = state.colors[state.scene + ":" + def.key];
      var fill = shade(color, def.shade);
      surfaces(state.scene).forEach(function (el) {
        if (el.getAttribute("data-surface") === def.key) {
          el.setAttribute("fill", fill);
          el.setAttribute("data-active", def.key === state.target ? "true" : "false");
        }
      });
    });
  }

  function renderTargets() {
    els.targets.innerHTML = "";
    SCENES[state.scene].forEach(function (def) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "sim-target";
      b.textContent = def.label;
      b.setAttribute("aria-pressed", def.key === state.target ? "true" : "false");
      b.addEventListener("click", function () {
        state.target = def.key;
        renderTargets();
        renderSwatches();
        updateCurrent();
        apply();
      });
      els.targets.appendChild(b);
    });
  }

  function renderFamilies() {
    if (!els.families) return;
    els.families.innerHTML = "";
    FAMILIES.forEach(function (f) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "sim-family";
      b.textContent = f.label;
      b.setAttribute("aria-pressed", f.id === state.family ? "true" : "false");
      b.addEventListener("click", function () {
        state.family = f.id;
        renderFamilies();
        renderSwatches();
      });
      els.families.appendChild(b);
    });
  }

  function renderSwatches() {
    var active = currentColor().toUpperCase();
    els.swatches.innerHTML = "";

    RAL.forEach(function (c) {
      if (state.family !== "all" && c.f !== state.family) return;

      var b = document.createElement("button");
      b.type = "button";
      b.className = "sim-swatch";
      b.style.background = c.h;
      b.setAttribute("aria-pressed", c.h.toUpperCase() === active ? "true" : "false");
      b.setAttribute("aria-label", c.n + ", " + c.r);
      b.title = c.n + " · " + c.r;
      b.addEventListener("click", function () {
        state.colors[state.scene + ":" + state.target] = c.h;
        renderSwatches();
        updateCurrent();
        apply();
      });
      els.swatches.appendChild(b);
    });
  }

  function updateCurrent() {
    var color = currentColor();
    var entry = entryFor(color);

    els.chip.style.background = color;

    if (entry) {
      els.name.textContent = entry.n;
      if (els.ral) els.ral.textContent = entry.r;
    } else {
      els.name.textContent = "Teinte personnalisée";
      if (els.ral) els.ral.textContent = "hors nuancier";
    }

    els.hex.textContent = color.toUpperCase();

    /* Le lien d'échantillon porte la référence jusqu'au formulaire de devis. */
    if (els.sample) {
      var ref = entry ? entry.r : color.toUpperCase();
      els.sample.href = "devis.html?projet=couleur&teinte=" + encodeURIComponent(ref);
      els.sample.setAttribute(
        "aria-label",
        "Demander cet échantillon, RAL " + ref + ", au magasin"
      );
    }
  }

  function setScene(scene) {
    state.scene = scene;
    state.target = SCENES[scene][0].key;

    Object.keys(SCENES).forEach(function (k) {
      var svg = document.getElementById("scene-" + k);
      if (svg) svg.hidden = k !== scene;
    });

    Array.prototype.forEach.call(els.tabs, function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-scene") === scene ? "true" : "false");
    });

    renderTargets();
    renderSwatches();
    updateCurrent();
    apply();
  }

  function reset() {
    SCENES[state.scene].forEach(function (def) {
      state.colors[state.scene + ":" + def.key] = def.def;
    });
    renderSwatches();
    updateCurrent();
    apply();
  }

  function init() {
    els.targets = document.getElementById("sim-targets");
    els.swatches = document.getElementById("sim-swatches");
    els.families = document.getElementById("sim-families");
    els.chip = document.getElementById("sim-chip");
    els.name = document.getElementById("sim-name");
    els.hex = document.getElementById("sim-hex");
    els.ral = document.getElementById("sim-ral");
    els.sample = document.getElementById("sim-sample");
    els.tabs = document.querySelectorAll(".sim-tabs [data-scene]");
    if (!els.targets || !els.swatches) return;

    Array.prototype.forEach.call(els.tabs, function (b) {
      b.addEventListener("click", function () { setScene(b.getAttribute("data-scene")); });
    });

    Array.prototype.forEach.call(document.querySelectorAll(".sim-surface"), function (el) {
      el.addEventListener("click", function () {
        var key = el.getAttribute("data-surface");
        var known = SCENES[state.scene].some(function (d) { return d.key === key; });
        if (!known) return;
        state.target = key;
        renderTargets();
        renderSwatches();
        updateCurrent();
        apply();
      });
    });

    var resetBtn = document.getElementById("sim-reset");
    if (resetBtn) resetBtn.addEventListener("click", reset);

    renderFamilies();
    setScene("interieur");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

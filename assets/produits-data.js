/* ============================================================================
   produits-data.js — catalogue du magasin Zolpan Tarbes
   ----------------------------------------------------------------------------
   Source unique du catalogue. Chaque produit porte sa famille, sa finition,
   son rendement et ses conditionnements tarifés. Les prix sont des prix de
   comptoir indicatifs TTC ; le magasin applique ses remises pro au moment du
   retrait. Pour changer un prix : une seule ligne, ici.

   Le champ `photo` pointe vers un rendu de finition généré, pas une photo
   produit : c'est assumé et signalé sur les fiches.
   ========================================================================== */
(function () {
  "use strict";

  /* Rendus de finition disponibles, du plus clair au plus soutenu. */
  var PH = {
    mat: "assets/photos/mat-blanc",
    satin: "assets/photos/satin-gris",
    velours: "assets/photos/velours-vert",
    beton: "assets/photos/beton-gris",
    bois: "assets/photos/bois-noyer",
    facade: "assets/photos/facade-creme"
  };

  /* Familles : ordre d'affichage et libellé. */
  var FAMILLES = [
    { id: "interieur", nom: "Peintures intérieures", court: "Intérieur" },
    { id: "facade", nom: "Façade et ITE", court: "Façade" },
    { id: "bois-metal", nom: "Bois, métal et industrie", court: "Bois & métal" },
    { id: "sols", nom: "Sols et étanchéité", court: "Sols" },
    { id: "revetements", nom: "Revêtements murs et sols", court: "Revêtements" },
    { id: "preparation", nom: "Préparation et outillage", court: "Préparation" }
  ];

  var P = [];

  function add(o) { P.push(o); }

  /* ---------------------------------------------------------------- INTÉRIEUR */
  add({
    ref: "ZI-MAT-01", nom: "Peinture mate intérieure", marque: "Zolpan",
    famille: "interieur", finition: "Mat", aspect: "Mat profond",
    supports: "Plâtre, placo, béton, ancienne peinture lessivable",
    rendement: "10 à 12 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier — mise à la teinte sur place",
    photo: PH.mat,
    desc: "La mate qui rattrape un mur. Très faible reflet, elle gomme les micro-défauts d'un plâtre fatigué sans les souligner, et sèche sans odeur gênante — la pièce reste habitable le soir même.",
    atouts: ["Lessivable classe 1", "Séchage 1 h au toucher", "Sans solvant ajouté"],
    condos: [{ vol: "2,5 L", prix: 24.9 }, { vol: "5 L", prix: 39.9 }, { vol: "10 L", prix: 64.9 }]
  });
  add({
    ref: "ZI-MAT-02", nom: "Peinture mate intérieure premium", marque: "Zolpan",
    famille: "interieur", finition: "Mat", aspect: "Mat velours",
    supports: "Plâtre, placo, toile de verre, ancienne peinture",
    rendement: "11 à 13 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.mat,
    desc: "Même famille, charge en pigments plus dense : le rendement monte, la teinte tient plus longtemps et le mur supporte mieux les passages répétés. Pour les pièces à vivre.",
    atouts: ["Lessivable classe 1", "Opacité renforcée", "Teintes profondes sans reprise"],
    condos: [{ vol: "5 L", prix: 49.9 }, { vol: "10 L", prix: 82.9 }]
  });
  add({
    ref: "ZI-SAT-01", nom: "Peinture satinée intérieure", marque: "Zolpan",
    famille: "interieur", finition: "Satiné", aspect: "Satin léger",
    supports: "Plâtre, placo, boiseries, portes, radiateurs",
    rendement: "10 à 12 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.satin,
    desc: "Le satiné de circulation : cuisines, couloirs, entrées, chambres d'enfants. Un reflet assez doux pour ne pas marquer les irrégularités, assez résistant pour encaisser un nettoyage à l'éponge.",
    atouts: ["Lessivable classe 1", "Résiste au frottement", "Applicable sur boiseries"],
    condos: [{ vol: "2,5 L", prix: 28.9 }, { vol: "5 L", prix: 45.9 }, { vol: "10 L", prix: 74.9 }]
  });
  add({
    ref: "ZI-SAT-02", nom: "Peinture satinée microporeuse", marque: "Zolpan",
    famille: "interieur", finition: "Satiné", aspect: "Satin",
    supports: "Plâtre, placo, pièces humides",
    rendement: "10 à 11 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.satin,
    desc: "La version salle de bain : le film laisse respirer le support tout en bloquant la condensation en surface. Évite la cloque sur les murs qui prennent la vapeur.",
    atouts: ["Microporeuse", "Anti-condensation", "Lessivable classe 1"],
    condos: [{ vol: "2,5 L", prix: 31.9 }, { vol: "5 L", prix: 51.9 }]
  });
  add({
    ref: "ZI-VEL-01", nom: "Peinture velours intérieure", marque: "Zolpan",
    famille: "interieur", finition: "Velours", aspect: "Velours très mat",
    supports: "Plâtre, placo, murs de réception",
    rendement: "9 à 11 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.velours,
    desc: "Le velours joue la lumière : la teinte change selon l'angle et l'heure. C'est la finition qu'on choisit pour une pièce qu'on regarde, pas seulement qu'on occupe.",
    atouts: ["Très mat", "Effet velours selon l'éclairage", "Teintes profondes"],
    condos: [{ vol: "2,5 L", prix: 34.9 }, { vol: "5 L", prix: 56.9 }, { vol: "10 L", prix: 92.9 }]
  });
  add({
    ref: "ZI-LAQ-01", nom: "Laque satinée à l'eau", marque: "Zolpan",
    famille: "interieur", finition: "Laqué", aspect: "Laqué satiné",
    supports: "Bois, MDF, portes, plinthes, mobilier",
    rendement: "12 à 14 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.satin,
    desc: "La laque qui accepte le pinceau d'un particulier. Nivellement lent, traces de reprise effacées, et une dureté qui tient sur un escalier.",
    atouts: ["Phase aqueuse", "Nivellement lent", "Dureté de film élevée"],
    condos: [{ vol: "0,5 L", prix: 16.9 }, { vol: "2,5 L", prix: 42.9 }, { vol: "5 L", prix: 71.9 }]
  });
  add({
    ref: "ZI-LAQ-02", nom: "Laque brillante polyuréthane", marque: "Zolpan",
    famille: "interieur", finition: "Laqué", aspect: "Brillant",
    supports: "Bois, métal, supports très sollicités",
    rendement: "12 à 13 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.satin,
    desc: "Le brillant qui résiste : plans de travail, rampes, portes d'entrée intérieures. Deux composants possibles sur demande pour les zones vraiment maltraitées.",
    atouts: ["Polyuréthane", "Très résistant aux chocs", "Lessivable classe 1"],
    condos: [{ vol: "1 L", prix: 29.9 }, { vol: "5 L", prix: 89.9 }]
  });
  add({
    ref: "ZI-PLA-01", nom: "Peinture plafond mate", marque: "Zolpan",
    famille: "interieur", finition: "Mat", aspect: "Mat absolu",
    supports: "Plâtre, placo, plafonds",
    rendement: "10 à 12 m²/L en deux couches",
    teinte: "Blanc",
    photo: PH.mat,
    desc: "Formulée pour le geste vertical inversé : plus fluide, elle s'étale sans tirer et ne laisse pas de raccord entre deux bandes de rouleau.",
    atouts: ["Anti-éclaboussure", "Pas de raccord", "Blanc optique"],
    condos: [{ vol: "5 L", prix: 34.9 }, { vol: "10 L", prix: 56.9 }]
  });
  add({
    ref: "ZI-ACR-01", nom: "Sous-couche universelle intérieure", marque: "Zolpan",
    famille: "interieur", finition: "Primaire", aspect: "Mat",
    supports: "Plâtre neuf, placo, ancienne peinture, bois",
    rendement: "10 à 12 m²/L",
    teinte: "Blanc",
    photo: PH.mat,
    desc: "Le pot qu'on oublie et qui fait tenir le reste. Accroche sur plâtre neuf comme sur ancien film lessivable, et bloque les fonds irréguliers avant la finition.",
    atouts: ["Accroche universelle", "Bloque les fonds", "Une seule couche"],
    condos: [{ vol: "2,5 L", prix: 19.9 }, { vol: "5 L", prix: 32.9 }, { vol: "10 L", prix: 52.9 }]
  });
  add({
    ref: "ZI-ANT-01", nom: "Peinture anti-humidité", marque: "Zolpan",
    famille: "interieur", finition: "Mat", aspect: "Mat",
    supports: "Murs sujets aux remontées, caves, soubassements intérieurs",
    rendement: "8 à 10 m²/L en deux couches",
    teinte: "Blanc",
    photo: PH.beton,
    desc: "Bloque le passage de l'eau sans emprisonner le support. Sur un mur qui blanchit en bas, c'est le premier pot à ouvrir — après avoir traité la cause.",
    atouts: ["Barrière hydrofuge", "Applicable sur béton", "Séchage rapide"],
    condos: [{ vol: "5 L", prix: 54.9 }, { vol: "10 L", prix: 94.9 }]
  });
  add({
    ref: "ZI-DEC-01", nom: "Peinture décorative béton ciré", marque: "Zolpan",
    famille: "interieur", finition: "Décoratif", aspect: "Béton ciré",
    supports: "Plâtre, placo, béton, mobilier",
    rendement: "4 à 6 m²/L",
    teinte: "Neuf teintes minérales",
    photo: PH.beton,
    desc: "L'effet béton sans le chantier : deux couches croisées au couteau ou à la brosse large, puis un vernis de protection. Le geste compte plus que le produit.",
    atouts: ["Effet minéral", "Intérieur et mobilier", "Vernis de finition disponible"],
    condos: [{ vol: "1 L", prix: 34.9 }, { vol: "5 L", prix: 129.0 }]
  });
  add({
    ref: "ZI-END-01", nom: "Enduit de lissage prêt à l'emploi", marque: "Zolpan",
    famille: "interieur", finition: "Enduit", aspect: "Pâte",
    supports: "Plâtre, placo, murs irréguliers",
    rendement: "1,2 à 1,5 kg/m² par mm d'épaisseur",
    teinte: "Blanc cassé",
    photo: PH.mat,
    desc: "Pour reprendre un mur avant peinture : rebouchage, ratissage, finition. Prêt à l'emploi, se ponce fin, et accepte la peinture après 24 h.",
    atouts: ["Prêt à l'emploi", "Ponçage facile", "Intérieur"],
    condos: [{ vol: "5 kg", prix: 14.9 }, { vol: "15 kg", prix: 28.9 }, { vol: "25 kg", prix: 39.9 }]
  });

  /* ------------------------------------------------------------------ FAÇADE */
  add({
    ref: "ZF-FAC-01", nom: "Peinture façade acrylique", marque: "Zolpan",
    famille: "facade", finition: "Mat", aspect: "Mat grainé",
    supports: "Enduit, béton, brique, ancienne façade peinte",
    rendement: "8 à 10 m²/L en deux couches",
    teinte: "Teintes du nuancier façade",
    photo: PH.facade,
    desc: "La façade courante, micro-poreuse et hydrofuge : l'eau ruisselle, le mur respire. Tient dix ans sur un enduit sain, sans farinage.",
    atouts: ["Hydrofuge", "Micro-poreuse", "Résiste aux UV"],
    condos: [{ vol: "5 L", prix: 54.9 }, { vol: "15 L", prix: 129.0 }]
  });
  add({
    ref: "ZF-FAC-02", nom: "Revêtement façade haute protection", marque: "Zolpan",
    famille: "facade", finition: "Mat", aspect: "Mat épais",
    supports: "Enduit, béton, façades dégradées",
    rendement: "4 à 6 m²/L en deux couches",
    teinte: "Teintes du nuancier façade",
    photo: PH.facade,
    desc: "Le revêtement qui rebouche : plus épais, il masque les microfissures jusqu'à 0,5 mm et repart sur vingt ans. À réserver aux façades qui en ont besoin.",
    atouts: ["Masque microfissures", "Haute protection", "Applicable sur dégradé"],
    condos: [{ vol: "15 L", prix: 189.0 }]
  });
  add({
    ref: "ZF-HYD-01", nom: "Hydrofuge de façade incolore", marque: "Zolpan",
    famille: "facade", finition: "Transparent", aspect: "Incolore",
    supports: "Enduit, béton, brique, pierre",
    rendement: "6 à 8 m²/L",
    teinte: "Incolore",
    photo: PH.beton,
    desc: "Ne change pas la couleur, empêche l'eau d'entrer. Sur une façade saine qui verdit ou qui s'effrite en surface, c'est le traitement le moins cher et le plus efficace.",
    atouts: ["Sans effet de couleur", "Anti-mousse indirect", "Prêt à l'emploi"],
    condos: [{ vol: "5 L", prix: 44.9 }, { vol: "20 L", prix: 139.0 }]
  });
  add({
    ref: "ZF-ANT-01", nom: "Anti-mousse façade", marque: "Zolpan",
    famille: "facade", finition: "Traitement", aspect: "Liquide",
    supports: "Enduit, béton, tuiles, terrasses",
    rendement: "3 à 5 m²/L",
    teinte: "Incolore",
    photo: PH.beton,
    desc: "À passer avant l'hydrofuge, sur une façade qui a verdi. Pulvériser, laisser agir, rincer : la mousse part en quelques jours sans brossage.",
    atouts: ["Action en 3 à 10 jours", "Pulvérisateur ou brosse", "Façade et toiture"],
    condos: [{ vol: "5 L", prix: 39.9 }, { vol: "20 L", prix: 119.0 }]
  });
  add({
    ref: "ZF-PRI-01", nom: "Primaire d'accrochage façade", marque: "Zolpan",
    famille: "facade", finition: "Primaire", aspect: "Mat",
    supports: "Enduit neuf, béton, support farinant",
    rendement: "8 à 10 m²/L",
    teinte: "Blanc",
    photo: PH.facade,
    desc: "Fixatif et accrocheur : sur un enduit neuf ou un support qui poudre, il évite que la finition pèle en plaques au premier hiver.",
    atouts: ["Fixe les fonds farinants", "Accroche sur neuf", "Une couche"],
    condos: [{ vol: "5 L", prix: 42.9 }, { vol: "15 L", prix: 109.0 }]
  });
  add({
    ref: "ZF-ITE-01", nom: "Revêtement ITE — finition", marque: "Zolpan",
    famille: "facade", finition: "Mat", aspect: "Mat fin",
    supports: "Systèmes d'isolation thermique par l'extérieur",
    rendement: "5 à 7 m²/L",
    teinte: "Teintes du nuancier façade",
    photo: PH.facade,
    desc: "La couche de finition des systèmes ITE, compatible avec les sous-enduits du réseau. Sur une isolation extérieure, le choix de la teinte change aussi le comportement thermique.",
    atouts: ["Compatible ITE", "Souple", "Tenue UV"],
    condos: [{ vol: "15 L", prix: 168.0 }]
  });
  add({
    ref: "ZF-TOI-01", nom: "Peinture toiture en pente", marque: "Zolpan",
    famille: "facade", finition: "Mat", aspect: "Mat satiné",
    supports: "Tuiles, ardoises, béton de toiture",
    rendement: "5 à 7 m²/L",
    teinte: "Teintes du nuancier toiture",
    photo: PH.beton,
    desc: "Ravive une toiture sans la refaire : teinte unifiée, protection contre le gel et l'UV. Se pose au rouleau ou au pistolet, sur support sec et dépoussiéré.",
    atouts: ["Tuiles et ardoises", "Tenue gel", "Applicable au pistolet"],
    condos: [{ vol: "15 L", prix: 149.0 }]
  });
  add({
    ref: "ZF-ETA-01", nom: "Résine d'étanchéité toiture terrasse", marque: "Zolpan",
    famille: "facade", finition: "Étanchéité", aspect: "Liquide épais",
    supports: "Béton, EPDM, ancien revêtement bitumineux",
    rendement: "1,5 à 2 m²/L en deux couches",
    teinte: "Gris",
    photo: PH.beton,
    desc: "Une étanchéité liquide qui se pose au rouleau et se soude en une seule membrane. Sur une terrasse qui cloque, c'est souvent la rénovation la moins lourde.",
    atouts: ["Sans joint", "Sur ancien bitume", "Résiste au gel"],
    condos: [{ vol: "5 L", prix: 79.9 }, { vol: "20 L", prix: 289.0 }]
  });

  /* -------------------------------------------------------------- BOIS & MÉTAL */
  add({
    ref: "ZB-LAS-01", nom: "Lasure opaque bois extérieur", marque: "Zolpan",
    famille: "bois-metal", finition: "Opaque", aspect: "Satiné",
    supports: "Bois extérieurs, bardages, volets, clôtures",
    rendement: "10 à 12 m²/L en deux couches",
    teinte: "Douze teintes bois et nuancier",
    photo: PH.bois,
    desc: "Cache le bois tout en le laissant respirer. Sur un bardage ou des volets, c'est le compromis entre la peinture qui craquelle et la lasure qui s'efface.",
    atouts: ["Film souple", "Anti-UV", "Ne craquelle pas"],
    condos: [{ vol: "2,5 L", prix: 32.9 }, { vol: "5 L", prix: 54.9 }]
  });
  add({
    ref: "ZB-LAS-02", nom: "Lasure translucide saturateur", marque: "Zolpan",
    famille: "bois-metal", finition: "Translucide", aspect: "Satiné",
    supports: "Bois extérieurs, terrasses, mobilier de jardin",
    rendement: "12 à 14 m²/L",
    teinte: "Cinq teintes translucides",
    photo: PH.bois,
    desc: "Garde le veinage visible et nourrit le bois. Sur une terrasse, c'est le produit à repasser tous les deux à trois ans plutôt que de tout décaper.",
    atouts: ["Veinage visible", "Nourrit le bois", "Terrasse et mobilier"],
    condos: [{ vol: "2,5 L", prix: 29.9 }, { vol: "5 L", prix: 49.9 }]
  });
  add({
    ref: "ZB-SAT-01", nom: "Saturateur bois extérieur incolore", marque: "Zolpan",
    famille: "bois-metal", finition: "Transparent", aspect: "Incolore mat",
    supports: "Terrasses, bois neufs, bois grisés",
    rendement: "10 à 12 m²/L",
    teinte: "Incolore",
    photo: PH.bois,
    desc: "Sans teinte, juste la protection : il ravive un bois grisé et retarde le retour du gris. À poser sur bois sec, deux couches espacées de 4 h.",
    atouts: ["Sans teinte", "Anti-grisaillement", "Bois neuf et grisé"],
    condos: [{ vol: "5 L", prix: 44.9 }, { vol: "20 L", prix: 149.0 }]
  });
  add({
    ref: "ZB-PEI-01", nom: "Peinture bois extérieur", marque: "Zolpan",
    famille: "bois-metal", finition: "Satiné", aspect: "Satiné",
    supports: "Volets, fenêtres, bardages, portails bois",
    rendement: "10 à 12 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.bois,
    desc: "La peinture de menuiserie : film souple qui suit les mouvements du bois sans fissurer, et une teinte qui tient sur une fenêtre plein sud.",
    atouts: ["Film souple", "Tenue UV", "Menuiseries"],
    condos: [{ vol: "2,5 L", prix: 34.9 }, { vol: "5 L", prix: 59.9 }]
  });
  add({
    ref: "ZB-PRI-01", nom: "Primaire bois extérieur", marque: "Zolpan",
    famille: "bois-metal", finition: "Primaire", aspect: "Mat",
    supports: "Bois neuf, bois résineux, menuiseries",
    rendement: "10 à 12 m²/L",
    teinte: "Blanc",
    photo: PH.bois,
    desc: "Bloque les nœuds et les résines du bois neuf avant la finition. Sans lui, un pin laisse remonter des taches brunes en moins d'un an.",
    atouts: ["Anti-nœuds", "Bois résineux", "Accroche la finition"],
    condos: [{ vol: "2,5 L", prix: 26.9 }, { vol: "5 L", prix: 44.9 }]
  });
  add({
    ref: "ZM-ANT-01", nom: "Primaire antirouille métal", marque: "Zolpan",
    famille: "bois-metal", finition: "Primaire", aspect: "Mat",
    supports: "Acier, fer, fonte, métal décapé",
    rendement: "10 à 12 m²/L",
    teinte: "Gris et rouge",
    photo: PH.satin,
    desc: "Le passage obligé sur un portail piqué : il bloque la corrosion active et donne l'accroche à la laque. Sur métal sain, une couche suffit.",
    atouts: ["Bloque la corrosion", "Fer et acier", "Sur métal décapé"],
    condos: [{ vol: "0,5 L", prix: 14.9 }, { vol: "2,5 L", prix: 34.9 }]
  });
  add({
    ref: "ZM-LAQ-01", nom: "Laque métal satinée", marque: "Zolpan",
    famille: "bois-metal", finition: "Satiné", aspect: "Satiné",
    supports: "Fer, acier, galvanisé, aluminium",
    rendement: "11 à 13 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.satin,
    desc: "Portails, rambardes, volets roulants : un film dur qui accepte les chocs et garde son satiné. Sur galvanisé, prendre la version dédiée.",
    atouts: ["Dureté de film", "Fer et acier", "Tenue extérieure"],
    condos: [{ vol: "0,5 L", prix: 16.9 }, { vol: "2,5 L", prix: 39.9 }]
  });
  add({
    ref: "ZM-GAL-01", nom: "Peinture spéciale galvanisé", marque: "Zolpan",
    famille: "bois-metal", finition: "Satiné", aspect: "Satiné",
    supports: "Galvanisé neuf et ancien, aluminium, zinc",
    rendement: "10 à 12 m²/L en deux couches",
    teinte: "Blanc et teintes du nuancier",
    photo: PH.satin,
    desc: "Le galvanisé ne se peint pas avec n'importe quoi : ce produit mord sur le zinc sans primaire séparé. Sans lui, la peinture cloque en quelques mois.",
    atouts: ["Accroche sur zinc", "Galvanisé neuf", "Sans primaire"],
    condos: [{ vol: "2,5 L", prix: 44.9 }, { vol: "5 L", prix: 74.9 }]
  });

  /* -------------------------------------------------------------------- SOLS */
  add({
    ref: "ZS-SOL-01", nom: "Peinture sol intérieur", marque: "Zolpan",
    famille: "sols", finition: "Satiné", aspect: "Satiné antidérapant",
    supports: "Béton, ciment, carrelage, ancien sol peint",
    rendement: "8 à 10 m²/L en deux couches",
    teinte: "Blanc, gris, teintes du nuancier",
    photo: PH.beton,
    desc: "La peinture de sol pour garage, atelier, cave, buanderie ou local technique. Le grain antidérapant évite le sol glissant quand il prend l'humidité, et le film supporte le passage d'une voiture.",
    atouts: ["Antidérapant", "Résiste au passage", "Intérieur"],
    condos: [{ vol: "2,5 L", prix: 44.9 }, { vol: "5 L", prix: 74.9 }, { vol: "10 L", prix: 134.0 }]
  });
  add({
    ref: "ZS-SOL-02", nom: "Peinture sol extérieur", marque: "Zolpan",
    famille: "sols", finition: "Satiné", aspect: "Satiné",
    supports: "Béton, dallage, terrasse, allée",
    rendement: "8 à 10 m²/L en deux couches",
    teinte: "Gris, terracotta, teintes du nuancier",
    photo: PH.beton,
    desc: "Pour une terrasse ou une allée béton : résiste au gel, à l'UV et au piétinement. Sur un dallage qui s'effrite, traiter la surface avant.",
    atouts: ["Résiste au gel", "Tenue UV", "Piétinement intensif"],
    condos: [{ vol: "5 L", prix: 79.9 }, { vol: "10 L", prix: 144.0 }]
  });
  add({
    ref: "ZS-RES-01", nom: "Résine époxy sol atelier", marque: "Zolpan",
    famille: "sols", finition: "Brillant", aspect: "Brillant",
    supports: "Béton sain, chape, sol industriel",
    rendement: "3 à 4 m²/L en deux couches",
    teinte: "Gris clair, gris anthracite",
    photo: PH.beton,
    desc: "Le sol qui encaisse les produits chimiques et le chariot élévateur. Deux composants à mélanger, un temps de vie en pot court : on prépare la surface avant d'ouvrir les pots.",
    atouts: ["Deux composants", "Résistance chimique", "Usage industriel"],
    condos: [{ vol: "5 kg", prix: 149.0 }, { vol: "20 kg", prix: 489.0 }]
  });
  add({
    ref: "ZS-PRI-01", nom: "Primaire d'accrochage sol", marque: "Zolpan",
    famille: "sols", finition: "Primaire", aspect: "Liquide",
    supports: "Béton, chape, carrelage, sol poreux",
    rendement: "6 à 8 m²/L",
    teinte: "Incolore",
    photo: PH.beton,
    desc: "Sur un béton qui poudre ou un carrelage lisse, c'est lui qui empêche la peinture de sol de se décoller en plaques. Une couche, puis la finition après 6 h.",
    atouts: ["Fixe les fonds", "Accroche sur carrelage", "Une couche"],
    condos: [{ vol: "5 L", prix: 49.9 }, { vol: "10 L", prix: 89.9 }]
  });
  add({
    ref: "ZS-MAR-01", nom: "Marquage sol atelier", marque: "Zolpan",
    famille: "sols", finition: "Mat", aspect: "Mat",
    supports: "Béton, sol peint, enrobé",
    rendement: "10 à 12 m²/L",
    teinte: "Jaune, blanc, rouge, vert",
    photo: PH.beton,
    desc: "Tracer les zones de circulation, les emplacements de stockage, les issues. Séchage rapide pour ne pas bloquer l'atelier plus d'une heure.",
    atouts: ["Séchage rapide", "Quatre coloris", "Intérieur et extérieur"],
    condos: [{ vol: "5 L", prix: 64.9 }]
  });
  add({
    ref: "ZS-ETA-01", nom: "Résine sol étanchéité cuve", marque: "Zolpan",
    famille: "sols", finition: "Étanchéité", aspect: "Liquide",
    supports: "Béton, cuve, local technique",
    rendement: "1,5 à 2 m²/L en deux couches",
    teinte: "Gris",
    photo: PH.beton,
    desc: "Rend un sol béton étanche à l'eau et à la vapeur. Pour un local qui prend l'humidité par le sol, ou une cuve de récupération.",
    atouts: ["Barrière vapeur", "Sur béton", "Deux couches"],
    condos: [{ vol: "5 L", prix: 89.9 }, { vol: "20 L", prix: 319.0 }]
  });
  add({
    ref: "ZS-RAG-01", nom: "Ragréage sol autolissant", marque: "Zolpan",
    famille: "sols", finition: "Ragréage", aspect: "Poudre",
    supports: "Béton, chape, ancien carrelage",
    rendement: "1,5 kg/m² par mm d'épaisseur",
    teinte: "Gris",
    photo: PH.beton,
    desc: "Rattrape un sol avant peinture ou revêtement. Autolissant, il se répand seul sur 2 à 5 mm et donne une surface plane sans raccord.",
    atouts: ["Autolissant", "2 à 5 mm", "Prêt à peindre après 24 h"],
    condos: [{ vol: "25 kg", prix: 34.9 }]
  });

  /* ------------------------------------------------------------- REVÊTEMENTS */
  add({
    ref: "ZR-TOI-01", nom: "Toile de verre à peindre", marque: "Zolpan",
    famille: "revetements", finition: "Revêtement", aspect: "Armé",
    supports: "Plâtre, placo, murs fissurés",
    rendement: "1 rouleau = 25 m² (1 m × 25 m)",
    teinte: "Blanc — se peint après pose",
    photo: PH.mat,
    desc: "La solution quand le mur fissure : la trame armée pont les microfissures et donne un support stable à la peinture. Se pose après avoir rebouché les trous.",
    atouts: ["Pont les fissures", "Armé", "Se peint ensuite"],
    condos: [{ vol: "Rouleau 25 m²", prix: 39.9 }, { vol: "Rouleau 50 m²", prix: 69.9 }]
  });
  add({
    ref: "ZR-FIB-01", nom: "Fibre de verre lisse", marque: "Zolpan",
    famille: "revetements", finition: "Revêtement", aspect: "Lisse",
    supports: "Plâtre, placo, murs abîmés",
    rendement: "1 rouleau = 25 m²",
    teinte: "Blanc — se peint après pose",
    photo: PH.mat,
    desc: "Plus fine que la toile classique, elle donne un mur parfaitement lisse après deux couches. Le choix quand on veut oublier le support.",
    atouts: ["Aspect lisse", "Trame fine", "Sur mur abîmé"],
    condos: [{ vol: "Rouleau 25 m²", prix: 49.9 }]
  });
  add({
    ref: "ZR-PAP-01", nom: "Papier peint intissé uni", marque: "Tollens",
    famille: "revetements", finition: "Papier peint", aspect: "Mat",
    supports: "Murs sains, placo, plâtre",
    rendement: "1 rouleau = 5,3 m²",
    teinte: "Vingt-quatre coloris unis",
    photo: PH.mat,
    desc: "Le papier intissé se pose encollé au mur et se décolle à sec, sans trempage. Sur une pièce à refaire souvent, c'est ce qui change tout.",
    atouts: ["Pose encollée au mur", "Décollement à sec", "Coloris unis"],
    condos: [{ vol: "Rouleau 5,3 m²", prix: 34.9 }]
  });
  add({
    ref: "ZR-SOL-01", nom: "Sol souple PVC — lames", marque: "Tollens",
    famille: "revetements", finition: "Sol souple", aspect: "Lames",
    supports: "Béton, chape, ancien sol",
    rendement: "1 paquet = 2,2 m²",
    teinte: "Chêne naturel, chêne fumé, gris béton",
    photo: PH.bois,
    desc: "Pose libre sans colle sur un support plan. Sur une pièce à vivre ou un couloir, c'est la rénovation de sol la plus rapide à mettre en œuvre.",
    atouts: ["Pose libre", "Sans colle", "Trois aspects"],
    condos: [{ vol: "Paquet 2,2 m²", prix: 44.9 }]
  });
  add({
    ref: "ZR-SOL-02", nom: "Sol souple PVC — rouleau", marque: "Tollens",
    famille: "revetements", finition: "Sol souple", aspect: "Uni",
    supports: "Béton, chape, local technique",
    rendement: "1 rouleau = 4 m × 2 m",
    teinte: "Gris, beige, anthracite",
    photo: PH.beton,
    desc: "Le revêtement de local : pose collée, résistant au passage et facile à nettoyer. Pour une cave, un garage ou un local commercial.",
    atouts: ["Pose collée", "Résiste au passage", "Facile à nettoyer"],
    condos: [{ vol: "Rouleau 8 m²", prix: 89.9 }]
  });

  /* -------------------------------------------------------------- PRÉPARATION */
  add({
    ref: "ZP-ROU-01", nom: "Rouleau laqueur 180 mm", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Microfibre",
    supports: "Peintures à l'eau et solvant",
    rendement: "—",
    teinte: "—",
    photo: PH.mat,
    desc: "Le rouleau qui ne laisse pas de peluches dans la première couche. Manche thermosoudé, fibre 12 mm : assez pour le mur, assez fin pour la laque.",
    atouts: ["Fibre 12 mm", "Sans peluche", "Manche thermosoudé"],
    condos: [{ vol: "Unité", prix: 9.9 }, { vol: "Lot de 3", prix: 24.9 }]
  });
  add({
    ref: "ZP-ROU-02", nom: "Rouleau sol 250 mm", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Poil long",
    supports: "Peintures sol et façade",
    rendement: "—",
    teinte: "—",
    photo: PH.beton,
    desc: "Poil long pour charger la peinture de sol et l'étaler sans reprise. Le manche télescopique se visse dessus.",
    atouts: ["Poil long 18 mm", "Sol et façade", "Manche télescopique compatible"],
    condos: [{ vol: "Unité", prix: 14.9 }]
  });
  add({
    ref: "ZP-PIN-01", nom: "Jeu de pinceaux 3 pièces", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Soie synthétique",
    supports: "Peintures à l'eau et solvant",
    rendement: "—",
    teinte: "—",
    photo: PH.mat,
    desc: "Trois largeurs — 25, 40 et 60 mm — pour les angles, les plinthes et les raccords. Soie synthétique qui ne s'ouvre pas au bout de deux chantiers.",
    atouts: ["Trois largeurs", "Soie synthétique", "Solvant et eau"],
    condos: [{ vol: "Jeu de 3", prix: 12.9 }]
  });
  add({
    ref: "ZP-BAC-01", nom: "Bac à peinture avec grille", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Plastique",
    supports: "Rouleau jusqu'à 250 mm",
    rendement: "—",
    teinte: "—",
    photo: PH.mat,
    desc: "Bac stable, grille amovible, rebord qui ne goutte pas sur le sol. Le détail qui évite de repeindre la bâche.",
    atouts: ["Grille amovible", "Rebord anti-goutte", "Jusqu'à 250 mm"],
    condos: [{ vol: "Unité", prix: 7.9 }]
  });
  add({
    ref: "ZP-BAC-02", nom: "Bâche de protection 4 × 5 m", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Toile",
    supports: "Sols et mobilier",
    rendement: "20 m²",
    teinte: "—",
    photo: PH.mat,
    desc: "Toile tissée qui ne glisse pas et ne perce pas au premier coup de pied d'escabeau. Se secoue et se réutilise une dizaine de chantiers.",
    atouts: ["20 m²", "Tissée", "Réutilisable"],
    condos: [{ vol: "4 × 5 m", prix: 11.9 }]
  });
  add({
    ref: "ZP-BAN-01", nom: "Bande de masquage 50 mm", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Papier",
    supports: "Plinthes, menuiseries, carrelage",
    rendement: "—",
    teinte: "—",
    photo: PH.mat,
    desc: "Colle assez pour tenir, se décolle sans arracher. Sur une peinture fraîche, attendre 24 h avant de la retirer.",
    atouts: ["50 mm × 50 m", "Décollement net", "Intérieur"],
    condos: [{ vol: "Rouleau", prix: 4.9 }, { vol: "Lot de 6", prix: 24.9 }]
  });
  add({
    ref: "ZP-ABR-01", nom: "Abrasif à poncer — assortiment", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Grain",
    supports: "Plâtre, bois, ancienne peinture",
    rendement: "—",
    teinte: "Grains 80 / 120 / 180",
    photo: PH.mat,
    desc: "Trois grains pour l'ordre normal du chantier : 80 pour dégrossir, 120 pour lisser, 180 pour la finition avant peinture.",
    atouts: ["Trois grains", "Grain 80 / 120 / 180", "Feuilles 230 × 280"],
    condos: [{ vol: "Lot de 10", prix: 8.9 }]
  });
  add({
    ref: "ZP-PIS-01", nom: "Pistolet à peinture basse pression", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Électrique",
    supports: "Peintures, laques, lasures",
    rendement: "—",
    teinte: "—",
    photo: PH.satin,
    desc: "Pour les grandes surfaces et les finitions régulières : un débit réglable, un godet 1 L, et un nettoyage qui prend cinq minutes à l'eau.",
    atouts: ["Godet 1 L", "Débit réglable", "Nettoyage à l'eau"],
    condos: [{ vol: "Unité", prix: 79.9 }]
  });
  add({
    ref: "ZP-MEL-01", nom: "Mélangeur peinture", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Hélice",
    supports: "Pots de 5 à 25 L",
    rendement: "—",
    teinte: "—",
    photo: PH.satin,
    desc: "L'hélice qui homogénéise un pot de 15 L sans faire de mousse. Se monte sur une perceuse standard.",
    atouts: ["Pots jusqu'à 25 L", "Sans mousse", "Perceuse standard"],
    condos: [{ vol: "Unité", prix: 16.9 }]
  });
  add({
    ref: "ZP-SEA-01", nom: "Seau gradué 12 L", marque: "Zolpan",
    famille: "preparation", finition: "Outillage", aspect: "Plastique",
    supports: "Dosage peinture et enduit",
    rendement: "12 L",
    teinte: "Graduations visibles",
    photo: PH.mat,
    desc: "Graduations lisibles de l'intérieur, anse renforcée, fond stable. Pour doser un enduit ou couper une peinture sans y aller à l'œil.",
    atouts: ["12 L", "Graduations lisibles", "Anse renforcée"],
    condos: [{ vol: "Unité", prix: 6.9 }]
  });

  /* Index par slug pour l'accès direct depuis produit.html. */
  var parSlug = {};
  P.forEach(function (p) {
    p.slug = p.ref.toLowerCase();
    parSlug[p.slug] = p;
  });

  window.CATALOGUE = {
    produits: P,
    familles: FAMILLES,
    parSlug: parSlug,
    parRef: function (ref) { return parSlug[String(ref || "").toLowerCase()] || null; },
    famille: function (id) {
      for (var i = 0; i < FAMILLES.length; i++) { if (FAMILLES[i].id === id) { return FAMILLES[i]; } }
      return null;
    },
    /* Prix le plus bas d'un produit — sert au tri et à l'affichage en grille. */
    prixMin: function (p) {
      return p.condos.reduce(function (m, c) { return c.prix < m ? c.prix : m; }, Infinity);
    }
  };
})();

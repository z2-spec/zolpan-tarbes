/* ==========================================================================
   Zolpan Tarbes — assistant du magasin
   Réponses générées localement à partir d'une base de fiches. Aucun appel
   réseau, aucune donnée envoyée, aucun stockage. Quand la base ne couvre pas
   la question, l'assistant le dit et renvoie vers le téléphone du magasin.
   ========================================================================== */
(function () {
  "use strict";

  var STORE = {
    phone: "05 62 51 80 80",
    tel: "tel:+33562518080",
    address: "Chemin de Cognac, 65000 Tarbes",
    hours: "lundi au vendredi, 7h30–12h00 et 13h30–17h30",
    map: "index.html#plan"
  };

  /* Planning identique à assets/app.js — sert à répondre « c'est ouvert ? » */
  var SCHEDULE = {
    0: [],
    1: [[450, 720], [810, 1050]],
    2: [[450, 720], [810, 1050]],
    3: [[450, 720], [810, 1050]],
    4: [[450, 720], [810, 1050]],
    5: [[450, 720], [810, 1050]],
    6: []
  };
  var DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

  function hhmm(m) {
    var h = Math.floor(m / 60), r = m % 60;
    return h + "h" + (r < 10 ? "0" + r : r);
  }

  function liveStatus() {
    var now = new Date();
    var day = now.getDay();
    var min = now.getHours() * 60 + now.getMinutes();
    var slots = SCHEDULE[day];

    for (var i = 0; i < slots.length; i++) {
      if (min >= slots[i][0] && min < slots[i][1]) {
        return "Le magasin est <strong>ouvert</strong> en ce moment, jusqu'à " + hhmm(slots[i][1]) + ".";
      }
    }

    for (var off = 0; off < 8; off++) {
      var d = (day + off) % 7;
      var s = SCHEDULE[d];
      for (var j = 0; j < s.length; j++) {
        if (off === 0 && s[j][0] <= min) continue;
        var when = off === 0 ? "aujourd'hui" : off === 1 ? "demain" : DAYS[d];
        return "Le magasin est <strong>fermé</strong> en ce moment. Réouverture " + when + " à " + hhmm(s[j][0]) + ".";
      }
    }
    return "Le magasin est fermé en ce moment.";
  }

  /* ---------- Base de fiches -------------------------------------------- */
  var KB = [
    {
      q: "Quels sont les horaires du magasin ?",
      tags: ["horaire", "horaires", "ouverture", "ouvert", "fermeture", "ferme", "quelle heure", "quand"],
      a: "Le magasin est ouvert du <strong>lundi au vendredi</strong>, de <strong>7h30 à 12h00</strong> et de <strong>13h30 à 17h30</strong>. Il est fermé le samedi, le dimanche et les jours fériés."
    },
    {
      q: "Où se trouve le magasin Zolpan de Tarbes ?",
      tags: ["adresse", "ou", "situe", "localisation", "cognac", "tarbes", "acces", "venir", "trouver", "magasin", "plan"],
      a: "Le magasin se trouve au <strong>" + STORE.address + "</strong>. Le plan d'accès et la carte 3D sont sur la <a href=\"index.html#plan\">page du magasin</a>."
    },
    {
      q: "Quel est le numéro de téléphone ?",
      tags: ["telephone", "numero", "appeler", "joindre", "contact", "tel", "fax"],
      a: "Téléphone : <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>. Fax : 05 62 93 78 51. C'est le numéro direct du comptoir, pas un standard national."
    },
    {
      q: "Est-ce que le magasin est ouvert maintenant ?",
      tags: ["ouvert maintenant", "ouvert aujourd hui", "ouvert ce moment", "ferme maintenant", "ouvert la"],
      dynamic: liveStatus
    },
    {
      q: "Le magasin est-il ouvert le samedi ?",
      tags: ["samedi", "dimanche", "week end", "ferie", "feries", "ouvert"],
      a: "Non : le magasin est <strong>fermé le samedi et le dimanche</strong>, ainsi que les jours fériés. La semaine, les horaires sont 7h30–12h00 et 13h30–17h30."
    },
    {
      q: "Quels services propose le magasin ?",
      tags: ["service", "services", "prestation", "prestations", "que faites vous", "proposez"],
      a: "Conseil et mise à la teinte au comptoir, <strong>récupération gratuite des déchets</strong> de peinture, préparation de commande, accompagnement pro et prescription. Le détail est sur la page <a href=\"services.html\">Services et outils</a>."
    },
    {
      q: "Récupérez-vous les déchets de peinture ?",
      tags: ["dechet", "dechets", "collecte", "recuperation", "recyclage", "pots", "solvants", "chimique", "reprenez", "reprend", "vide", "vides"],
      a: "Oui. Le magasin de Tarbes reprend <strong>gratuitement</strong> les déchets chimiques du bâtiment : fonds de pots, solvants, emballages souillés. Apportez-les aux heures d'ouverture, en profitant d'un passage au comptoir."
    },
    {
      q: "Est-ce que vous livrez ?",
      tags: ["livraison", "livrer", "livrez", "transport", "palette", "chantier"],
      a: "Oui, la livraison s'organise avec le magasin au moment de la commande : chantier ou dépôt, y compris pour les gros conditionnements et les palettes. Appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> pour un créneau."
    },
    {
      q: "Existe-t-il des aides au financement ?",
      tags: ["financement", "financement", "credit", "aides", "tresorerie", "payer en plusieurs fois"],
      a: "Le réseau propose des solutions de financement pour le matériel et les campagnes de peinture. Les conditions se voient avec le magasin : appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>."
    },
    {
      q: "Proposez-vous des formations ?",
      tags: ["formation", "formations", "stage", "certification", "qualite", "apprendre"],
      a: "Oui, des formations certifiées qualité sur les systèmes techniques : ITE, étanchéité liquide, sols. Le programme est sur <a href=\"https://www.zolpan.fr/services-et-outils/services-pros/nos-formations-certifiees-qualite\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>, et le magasin vous inscrit."
    },
    {
      q: "Qu'est-ce que le programme Enjoy Team ?",
      tags: ["enjoy team", "fidelite", "fidelite pro", "points", "programme"],
      a: "Enjoy Team est le programme de fidélité du réseau pour les professionnels : cumul de points sur les achats, offres réservées et services dédiés. L'inscription se fait au comptoir, ou en ligne sur <a href=\"https://www.zolpan.fr/services-et-outils/services-pros/programme-fidelite-enjoy-team\" target=\"_blank\" rel=\"noopener\">la page Enjoy Team</a>."
    },
    {
      q: "Comment commander en ligne ?",
      tags: ["commande", "commander", "internet", "en ligne", "espace pro", "compte", "facture"],
      a: "Deux portes : la commande en ligne du réseau, avec retrait au magasin de Tarbes, et l'<a href=\"https://pro.tollens-zolpan.com\" target=\"_blank\" rel=\"noopener\">Espace Pro</a> pour les comptes professionnels (historique, factures, tarifs). Les factures se règlent aussi <a href=\"https://www.zolpan.fr/effectuer-un-paiement-en-ligne\" target=\"_blank\" rel=\"noopener\">en ligne</a>."
    },
    {
      q: "Où trouver la gamme Zolpan chez Leroy Merlin ?",
      tags: ["leroy merlin", "grande distribution", "bricolage"],
      a: "Une sélection de la gamme Zolpan est distribuée en magasin Leroy Merlin. La liste des produits concernés est sur <a href=\"https://www.zolpan.fr/services-et-outils/services-pros/nos-produits-chez-leroy-merlin\" target=\"_blank\" rel=\"noopener\">cette page du réseau</a>."
    },
    {
      q: "Je suis un particulier, où acheter en ligne ?",
      tags: ["particulier", "particuliers", "districolor", "acheter", "achat", "boutique"],
      a: "Les particuliers commandent sur <a href=\"https://www.districolor.fr/\" target=\"_blank\" rel=\"noopener\">Districolor</a>, la boutique en ligne du réseau, avec livraison ou retrait. Pour un conseil de teinte, le comptoir de Tarbes reste le plus direct."
    },
    {
      q: "Qu'est-ce qu'un CCTP Zolpan ?",
      tags: ["cctp", "prescription", "cahier", "clauses", "techniques", "dossier"],
      a: "Le CCTP est un Cahier des Clauses Techniques Particulières rédigé pour une opération : systèmes, mise en œuvre, conditions d'application. Il est fourni <strong>gratuitement</strong> et s'intègre au dossier de consultation. Demande sur <a href=\"https://www.zolpan.fr/services-et-outils/accompagnement-technique/recevez-gratuitement-un-cctp\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>."
    },
    {
      q: "Avez-vous une assistance technique pendant le chantier ?",
      tags: ["assistance", "technique", "preco", "preconisation", "diagnostic", "support", "systeme"],
      a: "Oui : diagnostic du support, choix du système, épaisseurs et consommations, points singuliers, et assistance pendant le chantier. Le service technique du réseau est joignable via <a href=\"https://www.zolpan.fr/services-et-outils/accompagnement-technique/notre-accompagnement-technique\" target=\"_blank\" rel=\"noopener\">l'accompagnement technique</a>, et le magasin fait le relais."
    },
    {
      q: "Pouvez-vous faire une étude couleurs ?",
      tags: ["etude", "couleurs", "etude couleurs", "palette", "facade", "projet", "architecte"],
      a: "Oui, une étude couleurs sur plan ou sur photo, avec une palette argumentée. Elle se demande via le <a href=\"https://www.zolpan.fr/espace-prescription/etudes-couleurs\" target=\"_blank\" rel=\"noopener\">service Prescription</a>, ou directement au magasin pour un projet de particulier."
    },
    {
      q: "Comment essayer une couleur avant d'acheter ?",
      tags: ["simulateur", "simulation", "essayer", "voir", "rendu", "test", "avant achat"],
      a: "Le <a href=\"colorimetrie.html#simulateur\">simulateur de cette page</a> permet de poser une teinte sur un mur ou une façade, directement dans le navigateur. Il sert à éliminer des pistes : le rendu final dépend de la lumière et du support, donc un échantillon reste la seule preuve."
    },
    {
      q: "Combien de peinture faut-il pour ma surface ?",
      tags: ["calcul", "calculateur", "quantite", "litre", "litres", "pots", "combien", "metre", "surface"],
      a: "Le <a href=\"https://www.zolpan.fr/calculateur-de-peinture\" target=\"_blank\" rel=\"noopener\">calculateur de quantité</a> donne les litres et le nombre de pots à partir de la surface, du nombre de couches et du rendement. Pour une commande, appelez le magasin avec le chiffre : il confirme le conditionnement."
    },
    {
      q: "Existe-t-il une application mobile Zolpan ?",
      tags: ["application", "app", "mobile", "telephone", "android", "iphone"],
      a: "Oui, l'app mobile ZOLPAN regroupe fiches produits, nuanciers, calculateur et suivi de commande. Présentation sur <a href=\"https://www.zolpan.fr/services-et-outils/outils-en-ligne/application-mobile-zolpan-tout-pour-vos-chantiers-en-quelques-clics\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>."
    },
    {
      q: "Où trouver le guide ITE et étanchéité ?",
      tags: ["guide", "ite", "etancheite", "specialiste", "mise en oeuvre"],
      a: "Le Guide du Spécialiste ITE et Étanchéité couvre les systèmes, les supports, les points singuliers et les tolérances de mise en œuvre. Il se consulte sur <a href=\"https://www.zolpan.fr/services-et-outils/outils-en-ligne/le-guide-du-specialiste-ite\" target=\"_blank\" rel=\"noopener\">cette page</a>."
    },
    {
      q: "Où est le catalogue produits ?",
      tags: ["catalogue", "guide pro", "produits", "documentation", "pdf"],
      a: "Le Guide Pro 2026 est le catalogue du réseau : gammes, systèmes, conditionnements et services. Il se feuillette sur <a href=\"https://www.zolpan.fr/services-et-outils/catalogue-papier-zolpan\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>. La vue d'ensemble est aussi sur la page <a href=\"gammes.html\">Produits</a>."
    },
    {
      q: "Quelles gammes vendez-vous ?",
      tags: ["gamme", "gammes", "quels produits", "vendez", "catalogue produits", "famille"],
      a: "Douze familles : enduit intérieur, peintures intérieures, façade, bois et lasures, métal, sol, toitures en pente, isolation thermique extérieure, étanchéité liquide, revêtements de murs, revêtement de sol, matériel et outillage. Le détail est sur la page <a href=\"gammes.html\">Produits</a>."
    },
    {
      q: "Quelle peinture pour un mur intérieur ?",
      tags: ["interieur", "mur", "murs", "plafond", "salon", "chambre", "mate", "satin"],
      a: "Pour un mur intérieur : une impression sur support neuf ou poreux, puis une finition mate pour les pièces à vivre, satinée pour les pièces humides et les passages. La fiche complète est sur <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-interieures\" target=\"_blank\" rel=\"noopener\">les peintures intérieures</a>."
    },
    {
      q: "Quel produit pour une façade ?",
      tags: ["facade", "facades", "exterieur", "crepi", "enduit", "hydrofuge", "fissure"],
      a: "Une façade se traite par système : nettoyage, traitement fongicide si nécessaire, impression, puis revêtement. Pour les supports qui bougent, la technologie Atmo Flex absorbe les mouvements. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-facades\" target=\"_blank\" rel=\"noopener\">les peintures façade</a>."
    },
    {
      q: "Quel produit pour du bois extérieur ?",
      tags: ["bois", "lasure", "lasures", "saturateur", "terrasse", "volet", "cloture", "satizol"],
      a: "Selon l'usage : lasure ou saturateur pour un bois que l'on veut voir, peinture opaque pour masquer. Satizol Performance est la lasure nouvelle génération du réseau. Détail sur <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-bois-et-lasures\" target=\"_blank\" rel=\"noopener\">bois et lasures</a>."
    },
    {
      q: "Quel produit pour du métal ?",
      tags: ["metal", "fer", "acier", "galvanise", "rouille", "antirouille", "portail", "grille"],
      a: "Un primaire antirouille adapté au support, puis une laque de finition. Sur galvanisé, le primaire doit être spécifique, sinon la peinture cloque. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-metal\" target=\"_blank\" rel=\"noopener\">les peintures métal</a>."
    },
    {
      q: "Quel produit pour un sol ?",
      tags: ["sol", "sols", "garage", "atelier", "beton", "resine", "carrelage"],
      a: "Peinture ou résine selon l'usage : garage et atelier demandent une résistance mécanique et chimique que n'a pas une peinture murale. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-sols\" target=\"_blank\" rel=\"noopener\">les peintures sol</a>."
    },
    {
      q: "Quel produit pour une toiture ?",
      tags: ["toiture", "toit", "tuile", "tuiles", "pente", "revsun", "cool roof"],
      a: "Un revêtement de toiture adapté au support, avec la technologie Cool Roof de Revsun Antico pour réfléchir le rayonnement. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-toitures-en-pente\" target=\"_blank\" rel=\"noopener\">les toitures en pente</a>."
    },
    {
      q: "Qu'est-ce que l'étanchéité liquide ?",
      tags: ["etancheite", "liquide", "terrasse", "balcon", "toiture terrasse", "fuite", "salle d eau"],
      a: "Une résine appliquée en couches qui forme une membrane continue sur terrasse, balcon, toiture plate ou salle d'eau. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/etancheite-liquide\" target=\"_blank\" rel=\"noopener\">l'étanchéité liquide</a>."
    },
    {
      q: "Qu'est-ce que l'ITE ?",
      tags: ["ite", "isolation", "thermique", "exterieur", "isolant", "economie", "energie"],
      a: "L'isolation thermique par l'extérieur : un isolant collé sur la façade, armé, puis un enduit de finition. C'est un système complet, pas un produit isolé. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/isolation-thermique-par-l-exterieur\" target=\"_blank\" rel=\"noopener\">l'ITE</a>."
    },
    {
      q: "Avez-vous des revêtements muraux et de sol ?",
      tags: ["revetement", "revetements", "mural", "muraux", "pvc", "toile", "fibre", "souple"],
      a: "Oui : revêtements de murs (toiles, fibres, solutions pour murs abîmés) et revêtements de sol souples. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-revetements-murs\" target=\"_blank\" rel=\"noopener\">revêtements de murs</a> et <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-revetements-sols\" target=\"_blank\" rel=\"noopener\">revêtement de sol</a>."
    },
    {
      q: "Vendez-vous du matériel et de l'outillage ?",
      tags: ["materiel", "outillage", "rouleau", "pinceau", "brosse", "pulverisateur", "protection", "consommable"],
      a: "Oui : rouleaux, pinceaux, brosses, pulvérisateurs, protections et consommables de chantier. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-materiels-outillages\" target=\"_blank\" rel=\"noopener\">matériel et outillage</a>."
    },
    {
      q: "Faites-vous la mise à la teinte ?",
      tags: ["teinte", "teintes", "mise a la teinte", "melange", "nuancier", "echantillon", "couleur sur mesure"],
      a: "Oui, la mise à la teinte se fait au magasin, sur les nuanciers du réseau, et des échantillons peuvent être préparés avant commande. Les nuanciers sont présentés sur la page <a href=\"colorimetrie.html\">Colorimétrie</a>."
    },
    {
      q: "Quels sont vos prix ?",
      tags: ["prix", "tarif", "tarifs", "cout", "combien coute", "devis", "remise"],
      a: "Je n'ai pas les prix dans ma base : ils dépendent du produit, du conditionnement et du compte client. Le magasin établit un devis au <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> ou au comptoir."
    },
    {
      q: "Avez-vous ce produit en stock ?",
      tags: ["stock", "disponible", "disponibilite", "en avez vous", "reste"],
      a: "Je ne vois pas les stocks en temps réel. Le plus sûr : appeler le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> avec la référence — le magasin confirme la disponibilité et peut préparer la commande."
    },
    {
      q: "Où sont les autres magasins ?",
      tags: ["autres magasins", "voisins", "lourdes", "lannemezan", "pau", "kennedy", "lescar", "point de vente"],
      a: "Autour de Tarbes : <strong>Tarbes Kennedy</strong>, <strong>Lourdes</strong>, <strong>Lannemezan</strong>, <strong>Lons-Pau</strong> et <strong>Pau-Lescar</strong>. L'annuaire complet est sur <a href=\"https://www.zolpan.fr/magasins\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>."
    },
    {
      q: "Comment vous contacter autrement ?",
      tags: ["contact", "mail", "email", "courriel", "ecrire", "formulaire"],
      a: "Le plus direct reste le téléphone : <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>. Pour les demandes qui ne sont pas liées au magasin de Tarbes, le réseau a une page <a href=\"https://www.zolpan.fr/contact\" target=\"_blank\" rel=\"noopener\">Contact</a> et un <a href=\"https://www.zolpan.fr/besoin-d-aide\" target=\"_blank\" rel=\"noopener\">centre d'aide</a>."
    },
    {
      q: "Le magasin est-il accessible aux personnes à mobilité réduite ?",
      tags: ["handicap", "pmr", "mobilite", "reduite", "accessibilite", "rampe", "fauteuil"],
      a: "Je n'ai pas cette information vérifiée pour le magasin de Tarbes. Le mieux est d'appeler le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> : l'équipe vous dira ce qui est possible et peut préparer une commande en amont."
    },
    {
      q: "Comment demander un devis ?",
      tags: ["devis", "chiffrage", "chiffrer", "estimation", "estimer", "tarif", "prix", "combien", "demande"],
      a: "La page <a href=\"devis.html\">Demande de devis</a> compose un récapitulatif à partir de votre chantier : nature des travaux, surface, teinte, échéance. Le magasin rappelle sous un jour ouvré. Pour un prix immédiat sur une référence en stock, le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> reste plus rapide."
    },
    {
      q: "Quelles sont les conditions de retrait ?",
      tags: ["retrait", "click and collect", "collect", "emporter", "preparation", "commande prete", "venir chercher"],
      a: "Une commande passée en ligne ou par téléphone se retire au comptoir, aux heures d'ouverture. Le magasin prépare la commande et prévient quand elle est prête : prévoyez le nom du compte et le numéro de commande."
    },
    {
      q: "Quels moyens de paiement acceptez-vous ?",
      tags: ["paiement", "payer", "carte", "cb", "especes", "cheque", "virement", "compte pro", "tva"],
      a: "Le comptoir encaisse carte bancaire, espèces et chèque ; les comptes professionnels fonctionnent en facturation selon les conditions ouvertes avec le magasin. Le paiement en ligne du réseau existe aussi pour les factures : <a href=\"https://www.zolpan.fr/effectuer-un-paiement-en-ligne\" target=\"_blank\" rel=\"noopener\">payer une facture</a>."
    },
    {
      q: "Comment accéder au magasin, y a-t-il un parking ?",
      tags: ["parking", "stationner", "garer", "acces", "voiture", "camion", "camionnette", "livraison", "cognac", "itineraire"],
      a: "Le magasin est chemin de Cognac, à Tarbes : on y accède en voiture, et la cour permet de charger. L'itinéraire et la vue aérienne sont sur <a href=\"index.html#plan\">la page du magasin</a>, la carte du réseau sur <a href=\"plans-3d.html\">Plans 3D</a>."
    },
    {
      q: "À quoi sert la carte 3D des plans ?",
      tags: ["carte", "carte 3d", "plan 3d", "satellite", "vue aerienne", "plans", "reseau", "tous les magasins"],
      a: "La page <a href=\"plans-3d.html\">Plans 3D</a> montre les 283 points de vente Zolpan et Tollens sur un fond orthophoto inclinable : molette pour zoomer, glisser pour déplacer, un clic sur un point pour la photo aérienne, le téléphone et l'itinéraire. L'annuaire texte est sur <a href=\"points-de-vente.html\">Points de vente</a>."
    },
    {
      q: "Travaillez-vous avec Tollens ?",
      tags: ["tollens", "enseigne", "marque", "reseau", "deux enseignes", "zolpan tollens"],
      a: "Oui : Zolpan et Tollens partagent le même réseau de magasins, et le magasin de Tarbes porte les deux enseignes. Les produits Tollens se commandent au comptoir comme les Zolpan, et les deux marques apparaissent sur la <a href=\"plans-3d.html\">carte du réseau</a>."
    },
    {
      q: "Quel produit pour une salle de bain ou une cuisine ?",
      tags: ["salle de bain", "salle d eau", "cuisine", "humidite", "moisissure", "buée", "lessivable", "humidite"],
      a: "Pièces humides : une finition satinée ou un revêtement spécifique pièces humides, après traitement fongicide si des moisissures sont installées. Le point critique reste la ventilation — repeindre sans l'améliorer fait revenir les taches. Le magasin choisit le système selon le support."
    },
    {
      q: "Combien de couches faut-il appliquer ?",
      tags: ["couche", "couches", "nombre", "deux couches", "rendement", "dilution", "sechage", "temps"],
      a: "En règle générale : une impression sur support neuf ou poreux, puis deux couches de finition, avec un séchage entre couches indiqué sur la fiche technique (souvent 4 à 6 heures). Un changement de teinte marqué ou un support très absorbant peut demander une couche de plus."
    },
    {
      q: "Peut-on peindre par temps froid ou humide ?",
      tags: ["temperature", "froid", "hiver", "humidite", "pluie", "gel", "meteo", "conditions"],
      a: "La plupart des peintures s'appliquent entre 5 et 30 °C, sur un support sec, et le support doit rester hors gel pendant le séchage. En façade, on évite la pluie battante et le plein soleil. Les fiches techniques donnent les plages exactes par produit."
    },
    {
      q: "Comment préparer un mur avant de peindre ?",
      tags: ["preparation", "rebouchage", "enduit", "poncage", "sous couche", "impression", "primaire", "support", "papier peint"],
      a: "Trois temps : décaper ce qui pèle, reboucher et poncer, puis imprimer. Sur un ancien papier peint, on arrache ou on isole selon son état ; sur un plâtre neuf, une impression est indispensable sinon la première couche part en surconsommation. Le magasin valide le système sur photo ou échantillon."
    },
    {
      q: "Faut-il une sous-couche avant la peinture ?",
      tags: ["sous couche", "impression", "primaire", "accrochage", "neuf", "placo", "platre", "bois", "metal"],
      a: "Oui dans la majorité des cas : sur plâtre neuf, sur un support qui a été lessivé, sur un changement de teinte foncé vers clair, et sur bois ou métal avec le primaire adapté. L'impression coûte moins cher que la couche de finition qu'elle économise."
    },
    {
      q: "Réparez-vous ou reprenez-vous du matériel ?",
      tags: ["retour", "echange", "garantie", "sav", "reparation", "defectueux", "casse"],
      a: "Un produit non ouvert et non teinté se reprend au comptoir avec le ticket, selon les conditions du magasin. Un produit teinté sur mesure ne se reprend pas — d'où l'échantillon avant commande. Pour un outil défectueux, la garantie du fabricant s'applique."
    },
    {
      q: "Qui es-tu ?",
      tags: ["qui es tu", "tu es qui", "robot", "ia", "intelligence artificielle", "chatbot", "bot", "humain"],
      a: "Je suis l'assistant automatique de ce site, embarqué dans la page. Je réponds à partir d'une base de fiches sur le magasin de Tarbes et les gammes Zolpan — je ne vois ni les stocks, ni les prix, et je ne suis pas un humain. Quand je ne sais pas, je le dis."
    },
    {
      q: "Comment sont utilisées mes données ?",
      tags: ["donnees", "rgpd", "confidentialite", "cookies", "vie privee", "traceur"],
      a: "Cet assistant fonctionne entièrement dans votre navigateur : vos questions ne sont envoyées à aucun serveur et rien n'est conservé. Le détail est dans la <a href=\"confidentialite.html\">politique de confidentialité</a>."
    },
    {
      q: "Recrutez-vous ?",
      tags: ["recrutement", "emploi", "job", "embauche", "cv", "alternance", "stage"],
      a: "Les offres du groupe sont publiées sur <a href=\"https://www.cromology.com/talents/ressources-humaines/\" target=\"_blank\" rel=\"noopener\">cromology.com</a>. Pour le magasin de Tarbes, une candidature spontanée se dépose au comptoir."
    },
    {
      q: "Qui est Zolpan ?",
      tags: ["zolpan", "marque", "entreprise", "cromology", "groupe", "histoire", "qui etes vous"],
      a: "Zolpan est une marque française de peintures et revêtements, distribuée par un réseau de magasins de proximité et adossée au groupe Cromology. L'histoire et les engagements sont sur la page <a href=\"groupe.html\">Le réseau</a>."
    }
  ];

  /* ---------- Normalisation et score ------------------------------------ */
  var STOP = ("le la les un une des du de d au aux a et ou mais donc or ni car que qui quoi dont ou " +
    "je tu il elle on nous vous ils elles me te se ce cet cette ces mon ma mes ton ta tes son sa ses " +
    "est sont etre avoir ai as avons avez ont pour par sur dans avec sans sous vers chez en y " +
    "s il y a plus moins tres trop bien tout tous toute toutes meme aussi comme si alors " +
    "quel quelle quels quelles vos votre nos notre leur leurs puis peut pouvez pourrait pourrais " +
    "faites faut savoir svp merci bonjour salut etes").split(" ");

  function norm(s) {
    return String(s).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[’'`]/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ").trim();
  }

  function tokens(s) {
    return norm(s).split(" ").filter(function (t) {
      return t.length > 2 && STOP.indexOf(t) === -1;
    });
  }

  function scoreEntry(entry, nq, toks) {
    var s = 0;
    var tags = entry.tags || [];
    var matched = 0;

    for (var i = 0; i < tags.length; i++) {
      var t = norm(tags[i]);
      if (!t) continue;
      if (t.indexOf(" ") > -1) {
        if (nq.indexOf(t) > -1) s += 9;
      } else if (toks.indexOf(t) > -1) {
        s += 3;
      }
    }

    /* Un mot de la question tombé sur un tag compte comme couvert. */
    for (var k = 0; k < toks.length; k++) {
      var hit = false;
      for (var m = 0; m < tags.length; m++) {
        var tt = norm(tags[m]);
        if (tt && tt.indexOf(" ") === -1 && tt === toks[k]) { hit = true; break; }
        if (tt && tt.indexOf(" ") > -1 && nq.indexOf(tt) > -1) { hit = true; break; }
      }
      if (hit) matched++;
    }

    var qt = tokens(entry.q);
    for (var j = 0; j < toks.length; j++) {
      if (qt.indexOf(toks[j]) > -1) s += 1;
    }

    return { score: s, coverage: toks.length ? matched / toks.length : 0 };
  }

  function best(query) {
    var list = bestN(query, 1);
    return list.length ? list[0] : null;
  }

  /* Les trois meilleures fiches, pour proposer des pistes quand la question
     tombe entre deux sujets plutôt que de renvoyer un seul pari. */
  function bestN(query, n) {
    var nq = norm(query);
    var toks = tokens(query);
    if (!toks.length) {
      /* Question faite uniquement de mots vides (« qui es-tu ») : la phrase
         entière sert de jeton, sinon rien ne peut correspondre. */
      if (nq.length < 3) return [];
      toks = [nq];
    }

    var scored = [];
    for (var i = 0; i < KB.length; i++) {
      var r = scoreEntry(KB[i], nq, toks);
      if (r.score > 0) {
        scored.push({ entry: KB[i], score: r.score, coverage: r.coverage });
      }
    }
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return b.coverage - a.coverage;
    });
    return scored.slice(0, n || 3);
  }

  /* Lien de repli : la question part vers le formulaire de devis, préremplie.
     Aucun serveur, aucun envoi automatique — c'est le visiteur qui valide. */
  function escalate(q) {
    var text = String(q || "").trim().slice(0, 180);
    return {
      label: "Envoyer ma question au magasin",
      href: "devis.html?projet=autre&q=" + encodeURIComponent(text || "Question depuis le site")
    };
  }

  /* ---------- Réponses --------------------------------------------------- */
  function fallback() {
    return "Je n'ai pas cette information dans ma base, et je préfère vous le dire plutôt que d'inventer. " +
      "Le plus fiable : appeler le magasin au <a href=\"" + STORE.tel + "\"><strong>" + STORE.phone + "</strong></a>, " +
      "du lundi au vendredi de 7h30 à 12h00 et de 13h30 à 17h30, ou passer directement au " +
      "<strong>" + STORE.address + "</strong> — <a href=\"" + STORE.map + "\">voir le plan</a>.";
  }

  function answer(raw) {
    var q = String(raw || "").trim();
    if (!q) return { text: "Posez votre question : horaires, adresse, produits, teintes, services…", chips: defaultChips() };

    var nq = norm(q);

    if (/^(bonjour|salut|bonsoir|coucou|hello|hey|yo|oi)\b/.test(nq)) {
      return {
        text: "Bonjour. Je réponds sur le magasin Zolpan de Tarbes : horaires, adresse, produits, teintes, services pros. Que cherchez-vous ?",
        chips: defaultChips()
      };
    }
    if (/\b(merci|super|parfait|nickel|top)\b/.test(nq) && nq.length < 30) {
      return { text: "Avec plaisir. Si le magasin doit trancher, le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> reste le plus rapide.", chips: defaultChips() };
    }
    if (/\b(ouvert|ferme|fermeture|ouverture)\b/.test(nq) && /\b(maintenant|aujourd|ce moment|la)\b/.test(nq)) {
      return { text: liveStatus() + " Horaires : " + STORE.hours + ".", chips: ["Quels sont les horaires ?", "Où se trouve le magasin ?", "Puis-je commander en ligne ?"] };
    }

    /* Le devis est la demande commerciale la plus fréquente : elle ne doit pas
       dépendre du score, un mot suffit. */
    if (/\bdevis\b/.test(nq)) {
      var devis = null;
      for (var d = 0; d < KB.length; d++) {
        if (KB[d].q === "Comment demander un devis ?") { devis = KB[d]; break; }
      }
      if (devis) {
        return {
          text: devis.a,
          chips: ["Quelles sont les conditions de retrait ?", "Quels moyens de paiement acceptez-vous ?", escalate(q)]
        };
      }
    }

    var hit = best(q);

    if (hit && (hit.score >= 6 || (hit.coverage >= 0.5 && hit.score >= 3))) {
      var e = hit.entry;
      return { text: e.dynamic ? e.dynamic() : e.a, chips: relatedChips(e) };
    }

    /* Score moyen : la question touche un sujet sans le nommer. On propose les
       fiches voisines au lieu de parier sur une seule. */
    if (hit && hit.score >= 3) {
      var near = bestN(q, 3);
      var labels = near.map(function (x) { return x.entry.q; });
      var intro = near.length > 1
        ? "Je ne suis pas certain de bien saisir. Les fiches les plus proches :"
        : "Je ne suis pas certain de bien saisir, mais voici ce que je peux dire :<br>" +
          (near[0].entry.dynamic ? near[0].entry.dynamic() : near[0].entry.a);
      return {
        text: intro,
        chips: labels.concat([escalate(q)])
      };
    }

    return {
      text: fallback(),
      chips: [
        escalate(q),
        "Quels sont les horaires ?",
        "Où se trouve le magasin ?",
        "Quelles gammes vendez-vous ?"
      ]
    };
  }

  function defaultChips() {
    return ["Quels sont les horaires ?", "Où se trouve le magasin ?", "Récupérez-vous les déchets ?"];
  }

  function relatedChips(entry) {
    var out = [];
    for (var i = 0; i < KB.length && out.length < 3; i++) {
      if (KB[i] === entry) continue;
      if (i % 3 === 0) out.push(KB[i].q);
    }
    while (out.length < 3) out.push(defaultChips()[out.length]);
    return out;
  }

  /* ---------- Interface -------------------------------------------------- */
  var els = {};

  function build() {
    var launch = document.createElement("button");
    launch.className = "assistant-launch";
    launch.type = "button";
    launch.setAttribute("aria-expanded", "false");
    launch.setAttribute("aria-controls", "assistant-panel");
    launch.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.6-.7L3 21l1.8-5A8.4 8.4 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z"/></svg>' +
      "<span>Une question ?</span>";

    var panel = document.createElement("div");
    panel.className = "assistant";
    panel.id = "assistant-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Assistant du magasin Zolpan de Tarbes");
    panel.hidden = true;
    panel.innerHTML =
      '<div class="asg-head">' +
        '<span class="asg-avatar" aria-hidden="true">Z</span>' +
        "<div><strong>Assistant Zolpan Tarbes</strong><span>Réponses locales · magasin de Tarbes</span></div>" +
        '<button class="asg-close" type="button" aria-label="Fermer l\'assistant">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        "</button>" +
      "</div>" +
      '<div class="asg-log" id="assistant-log" role="log" aria-live="polite" aria-atomic="false"></div>' +
      '<div class="asg-chips" id="assistant-chips"></div>' +
      '<form class="asg-form" autocomplete="off">' +
        '<label class="sr-only" for="assistant-input">Votre question</label>' +
        '<input id="assistant-input" type="text" name="q" placeholder="Horaires, produit, teinte…" maxlength="200">' +
        '<button type="submit" aria-label="Envoyer la question">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' +
        "</button>" +
      "</form>" +
      '<p class="asg-foot">Assistant automatique, réponses issues des fiches du magasin. Aucune donnée envoyée.</p>';

    document.body.appendChild(launch);
    document.body.appendChild(panel);

    els.launch = launch;
    els.panel = panel;
    els.log = panel.querySelector("#assistant-log");
    els.chips = panel.querySelector("#assistant-chips");
    els.input = panel.querySelector("#assistant-input");
    els.form = panel.querySelector("form");
    els.close = panel.querySelector(".asg-close");

    launch.addEventListener("click", toggle);
    els.close.addEventListener("click", function () { close(); });
    els.form.addEventListener("submit", function (e) {
      e.preventDefault();
      ask(els.input.value);
      els.input.value = "";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) { close(); }
    });

    greet();
  }

  function toggle() {
    if (els.panel.hidden) open(); else close();
  }

  function open() {
    els.panel.hidden = false;
    els.launch.setAttribute("aria-expanded", "true");
    els.launch.querySelector("span").textContent = "Fermer";
    els.input.focus();
    els.log.scrollTop = els.log.scrollHeight;
  }

  function close() {
    els.panel.hidden = true;
    els.launch.setAttribute("aria-expanded", "false");
    els.launch.querySelector("span").textContent = "Une question ?";
    els.launch.focus();
  }

  function bubble(text, who, brut) {
    var div = document.createElement("div");
    div.className = "asg-msg asg-msg--" + who;
    if (brut) { div.textContent = text; } else { div.innerHTML = text; }
    els.log.appendChild(div);
    els.log.scrollTop = els.log.scrollHeight;
    return div;
  }

  /* Une pastille peut porter une question (relancée au clic) ou une sortie
     vers une page : { label, href }. */
  function chips(list) {
    els.chips.innerHTML = "";
    (list || []).forEach(function (item) {
      var label = typeof item === "string" ? item : item.label;
      var href = typeof item === "string" ? "" : item.href;

      if (href) {
        var a = document.createElement("a");
        a.className = "asg-chip asg-chip--go";
        a.href = href;
        a.textContent = label;
        els.chips.appendChild(a);
        return;
      }

      var b = document.createElement("button");
      b.type = "button";
      b.className = "asg-chip";
      b.textContent = label;
      b.addEventListener("click", function () { ask(label); });
      els.chips.appendChild(b);
    });
  }

  function ask(text) {
    var q = String(text || "").trim();
    if (!q) return;
    bubble(q, "user", true);
    var res = answer(q);
    bubble(res.text, "bot");
    chips(res.chips);
  }

  function greet() {
    bubble(
      "Bonjour. Je réponds sur le magasin Zolpan de Tarbes : horaires, accès, produits, " +
      "teintes, services pros. Si je ne sais pas, je vous renvoie vers le comptoir.", "bot");
    chips(defaultChips());
  }

  function init() {
    if (document.querySelector(".assistant-launch")) return;
    build();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* ==========================================================================
   Zolpan Tarbes — assistant du magasin
   Réponses générées localement à partir d'une base de fiches. Aucun appel
   réseau, aucune donnée envoyée, aucun stockage.

   Trois niveaux de sortie :
     · certitude  — la fiche couvre la question, on répond.
     · réserve    — la fiche est proche mais la question reste ouverte, on
                    répond en disant ce qui manque.
     · renvoi     — question technique, ambiguë, hors base, prix ou stock :
                    on donne ce qu'on sait puis on renvoie au comptoir, avec
                    le téléphone et l'adresse sous la main.
   ========================================================================== */
(function () {
  "use strict";

  var STORE = {
    phone: "05 62 51 80 80",
    tel: "tel:+33562518080",
    address: "Chemin de Cognac, 65000 Tarbes",
    hours: "du lundi au vendredi, de 7h30 à 12h00 et de 13h30 à 17h30",
    map: "index.html#plan",
    devis: "devis.html?projet=autre&q="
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

  /* ------------------------------------------------------------------------
     Base de fiches
     t : sujet. Deux fiches de sujets différents qui marquent autant l'une que
         l'autre, c'est une ambiguïté — on ne tranche pas à la place du visiteur.
     h : renvoi à afficher sous la réponse ("prix", "stock", "technique").
     ---------------------------------------------------------------------- */
  var KB = [
    /* --- Horaires ------------------------------------------------------- */
    {
      t: "horaire",
      q: "Quels sont les horaires du magasin ?",
      tags: ["horaire", "horaires", "ouverture", "ouvert", "fermeture", "ferme", "quelle heure", "quand", "amplitude", "midi"],
      a: "Le magasin est ouvert du <strong>lundi au vendredi</strong>, de <strong>7h30 à 12h00</strong> et de <strong>13h30 à 17h30</strong>. Il est fermé le samedi, le dimanche et les jours fériés."
    },
    {
      t: "horaire",
      q: "Le magasin est-il ouvert maintenant ?",
      tags: ["ouvert maintenant", "ouvert aujourd hui", "ouvert ce moment", "ferme maintenant", "ouvert la", "ouvert en ce moment", "c est ouvert"],
      dynamic: liveStatus
    },
    {
      t: "horaire",
      q: "Le magasin est-il ouvert le samedi ?",
      tags: ["samedi", "dimanche", "week end", "weekend", "ferie", "feries", "ferie", "dimanche matin"],
      a: "Non : le magasin est <strong>fermé le samedi et le dimanche</strong>, ainsi que les jours fériés. La semaine, les horaires sont 7h30–12h00 et 13h30–17h30."
    },
    {
      t: "horaire",
      q: "Ouvrez-vous les jours fériés ?",
      tags: ["jours feries", "ferie", "1er mai", "premier mai", "noel", "toussaint", "pentecote", "assomption", "14 juillet", "pont", "veille de fetes"],
      a: "Le magasin est <strong>fermé les jours fériés</strong>. Un pont ou une veille de fête peut aussi modifier l'ouverture : le plus sûr est d'appeler le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> avant de vous déplacer."
    },
    {
      t: "horaire",
      q: "Fermez-vous entre midi et deux ?",
      tags: ["midi", "pause", "dejeuner", "12h", "13h30", "entre midi", "coupure"],
      a: "Oui, le comptoir ferme <strong>entre 12h00 et 13h30</strong>. Le reste de la journée : 7h30–12h00 et 13h30–17h30, du lundi au vendredi."
    },

    /* --- Accès ---------------------------------------------------------- */
    {
      t: "acces",
      q: "Où se trouve le magasin Zolpan de Tarbes ?",
      tags: ["adresse", "situe", "localisation", "cognac", "tarbes", "acces", "venir", "trouver", "plan", "ou etes vous", "se trouve"],
      a: "Le magasin se trouve au <strong>" + STORE.address + "</strong>. Le plan d'accès et la carte 3D sont sur la <a href=\"index.html#plan\">page du magasin</a>."
    },
    {
      t: "acces",
      q: "Comment accéder au magasin, y a-t-il un parking ?",
      tags: ["parking", "stationner", "garer", "voiture", "camion", "camionnette", "cour", "charger", "manoeuvrer", "semi"],
      a: "Le magasin est chemin de Cognac, à Tarbes. On y accède en voiture et la cour permet de charger. Pour un semi ou un ensemble long, prévenez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> : l'équipe vous dira le meilleur créneau et l'angle d'entrée."
    },
    {
      t: "acces",
      q: "Quelles sont les coordonnées GPS du magasin ?",
      tags: ["gps", "coordonnees", "latitude", "longitude", "waze", "maps", "google maps", "geolocalisation"],
      a: "L'itinéraire et la vue aérienne sont sur <a href=\"index.html#plan\">la page du magasin</a>, avec un lien direct vers Google Earth et un bouton Itinéraire. Le plus simple : ouvrir le plan depuis votre téléphone, il vous emmène au <strong>" + STORE.address + "</strong>."
    },
    {
      t: "acces",
      q: "Le magasin est-il accessible en transports en commun ?",
      tags: ["bus", "transport", "transports", "pied", "velo", "arret", "ligne"],
      a: "Je n'ai pas d'information vérifiée sur les lignes de bus qui desservent le magasin. Appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> : l'équipe connaît le quartier et vous dira le meilleur arrêt."
    },
    {
      t: "acces",
      q: "Le magasin est-il accessible aux personnes à mobilité réduite ?",
      tags: ["handicap", "pmr", "mobilite", "reduite", "accessibilite", "rampe", "fauteuil", "fauteuil roulant"],
      a: "Je n'ai pas cette information vérifiée pour le magasin de Tarbes. Appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> : l'équipe vous dira ce qui est possible et peut préparer une commande en amont pour limiter les déplacements."
    },

    /* --- Contact -------------------------------------------------------- */
    {
      t: "contact",
      q: "Quel est le numéro de téléphone ?",
      tags: ["telephone", "numero", "appeler", "joindre", "contact", "tel", "fax", "joignable"],
      a: "Téléphone : <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>. Fax : 05 62 93 78 51. C'est le numéro direct du comptoir, pas un standard national."
    },
    {
      t: "contact",
      q: "Comment vous contacter autrement ?",
      tags: ["mail", "email", "courriel", "ecrire", "formulaire", "message", "contact"],
      a: "Le plus direct reste le téléphone : <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>. Pour une demande écrite, la page <a href=\"devis.html\">Demande de devis</a> compose un récapitulatif et le magasin rappelle. Pour ce qui ne concerne pas Tarbes, le réseau a une page <a href=\"https://www.zolpan.fr/contact\" target=\"_blank\" rel=\"noopener\">Contact</a>."
    },
    {
      t: "contact",
      q: "Comment ouvrir un compte professionnel ?",
      tags: ["compte pro", "compte professionnel", "espace pro", "ouvrir un compte", "inscription", "identifiant", "mot de passe"],
      a: "L'<a href=\"https://pro.tollens-zolpan.com\" target=\"_blank\" rel=\"noopener\">Espace Pro</a> donne l'historique, les factures et les tarifs du compte. L'ouverture se fait avec le magasin, qui valide les conditions commerciales : appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> ou passez au comptoir avec un extrait Kbis."
    },
    {
      t: "contact",
      q: "Comment parler à quelqu'un du magasin ?",
      tags: ["parler a quelqu un", "parler a un humain", "vraie personne", "vrai humain", "conseiller", "commercial", "responsable", "quelqu un", "joindre quelqu un", "avoir quelqu un", "discuter", "conversation", "telephoner"],
      a: "Le comptoir répond directement au <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>, du lundi au vendredi de 7h30 à 12h00 et de 13h30 à 17h30 : pas de standard, pas de file, c'est l'équipe du magasin qui décroche. Vous pouvez aussi passer au <strong>" + STORE.address + "</strong> ou laisser une demande écrite depuis la page <a href=\"devis.html\">Demande de devis</a>, le magasin rappelle.",
      h: "contact"
    },
    {
      t: "contact",
      q: "Où sont les autres magasins ?",
      tags: ["autres magasins", "voisins", "lourdes", "lannemezan", "pau", "kennedy", "lescar", "point de vente", "agence", "succursale"],
      a: "Autour de Tarbes : <strong>Tarbes Kennedy</strong>, <strong>Lourdes</strong>, <strong>Lannemezan</strong>, <strong>Lons-Pau</strong> et <strong>Pau-Lescar</strong>. L'annuaire complet des 283 points de vente est sur <a href=\"points-de-vente.html\">Points de vente</a>, la carte sur <a href=\"plans-3d.html\">Plans 3D</a>."
    },

    /* --- Services ------------------------------------------------------- */
    {
      t: "service",
      q: "Quels services propose le magasin ?",
      tags: ["service", "services", "prestation", "prestations", "que faites vous", "proposez", "au comptoir"],
      a: "Conseil et mise à la teinte au comptoir, <strong>récupération gratuite des déchets</strong> de peinture, préparation de commande, livraison, devis, et accompagnement pro avec prescription. Le détail est sur la page <a href=\"services.html\">Services et outils</a>."
    },
    {
      t: "service",
      q: "Récupérez-vous les déchets de peinture ?",
      tags: ["dechet", "dechets", "collecte", "recuperation", "recyclage", "pots", "solvants", "chimique", "reprenez", "reprend", "vide", "vides", "bidons"],
      a: "Oui. Le magasin de Tarbes reprend <strong>gratuitement</strong> les déchets chimiques du bâtiment : fonds de pots, solvants, emballages souillés. Apportez-les aux heures d'ouverture, en profitant d'un passage au comptoir."
    },
    {
      t: "service",
      q: "Faites-vous la mise à la teinte ?",
      tags: ["teinte", "teintes", "mise a la teinte", "melange", "nuancier", "echantillon", "couleur sur mesure", "teinter", "teintage"],
      a: "Oui, la mise à la teinte se fait au magasin, sur les nuanciers du réseau, et des échantillons peuvent être préparés avant commande. Les nuanciers sont présentés sur la page <a href=\"colorimetrie.html\">Colorimétrie</a>."
    },
    {
      t: "service",
      q: "Pouvez-vous faire une étude couleurs ?",
      tags: ["etude", "etude couleurs", "palette", "facade", "projet", "architecte", "prescription", "harmonie"],
      a: "Oui, une étude couleurs sur plan ou sur photo, avec une palette argumentée. Elle se demande via le <a href=\"https://www.zolpan.fr/espace-prescription/etudes-couleurs\" target=\"_blank\" rel=\"noopener\">service Prescription</a>, ou directement au magasin pour un projet de particulier."
    },
    {
      t: "service",
      q: "Est-ce que vous livrez ?",
      tags: ["livraison", "livrer", "livrez", "transport", "palette", "chantier", "livraison chantier", "camion"],
      a: "Oui, la livraison s'organise avec le magasin au moment de la commande : chantier ou dépôt, y compris pour les gros conditionnements et les palettes. Appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> pour un créneau."
    },
    {
      t: "service",
      q: "Proposez-vous des formations ?",
      tags: ["formation", "formations", "stage", "certification", "qualite", "apprendre", "qualibat", "rge"],
      a: "Oui, des formations certifiées qualité sur les systèmes techniques : ITE, étanchéité liquide, sols. Le programme est sur <a href=\"https://www.zolpan.fr/services-et-outils/services-pros/nos-formations-certifiees-qualite\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>, et le magasin vous inscrit."
    },
    {
      t: "service",
      q: "Qu'est-ce que le programme Enjoy Team ?",
      tags: ["enjoy team", "fidelite", "fidelite pro", "points", "programme", "carte de fidelite"],
      a: "Enjoy Team est le programme de fidélité du réseau pour les professionnels : cumul de points sur les achats, offres réservées et services dédiés. L'inscription se fait au comptoir, ou en ligne sur <a href=\"https://www.zolpan.fr/services-et-outils/services-pros/programme-fidelite-enjoy-team\" target=\"_blank\" rel=\"noopener\">la page Enjoy Team</a>."
    },
    {
      t: "service",
      q: "Existe-t-il des aides au financement ?",
      tags: ["financement", "credit", "aides", "tresorerie", "payer en plusieurs fois", "echelonne", "leasing"],
      a: "Le réseau propose des solutions de financement pour le matériel et les campagnes de peinture. Les conditions se voient avec le magasin : appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>."
    },

    /* --- Commande ------------------------------------------------------- */
    {
      t: "commande",
      q: "Comment demander un devis ?",
      tags: ["devis", "chiffrage", "chiffrer", "estimation", "estimer", "combien", "demande"],
      a: "La page <a href=\"devis.html\">Demande de devis</a> compose un récapitulatif à partir de votre chantier : nature des travaux, surface, teinte, échéance. Le magasin rappelle sous un jour ouvré. Pour un prix immédiat sur une référence en stock, le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> reste plus rapide.",
      h: "prix"
    },
    {
      t: "commande",
      q: "Quelles sont les conditions de retrait ?",
      tags: ["retrait", "click and collect", "collect", "emporter", "preparation", "commande prete", "venir chercher", "retirer"],
      a: "Une commande passée en ligne ou par téléphone se retire au comptoir, aux heures d'ouverture. Le magasin prépare la commande et prévient quand elle est prête : prévoyez le nom du compte et le numéro de commande."
    },
    {
      t: "commande",
      tags: ["delai", "teinte sur mesure", "delai teinte", "combien de temps pour une teinte", "attendre une teinte", "teinte commandee", "preparation teinte"],
      a: "Une teinte sur mesure se monte au magasin : comptez le temps de préparation du produit teinté, qui dépend de la base et du conditionnement, plus la disponibilité du produit support. Le comptoir donne le délai exact au moment de la commande, avec le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> : c'est le seul endroit qui voit le stock et le planning de teinte."
    },
    {
      t: "commande",
      q: "Quel est le délai de préparation d'une commande ?",
      tags: ["delai", "combien de temps", "preparation", "pret", "quand", "attente", "sous 24h", "lendemain"],
      a: "Le délai dépend de ce qui est en stock et de ce qui doit être teinté ou commandé au réseau. Une teinte sur mesure se prépare au magasin, un produit hors stock part d'un dépôt. Le comptoir donne le délai exact à la commande : <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>."
    },
    {
      t: "commande",
      q: "Comment commander en ligne ?",
      tags: ["commande", "commander", "internet", "en ligne", "espace pro", "compte", "facture", "site"],
      a: "Deux portes : la commande en ligne du réseau, avec retrait au magasin de Tarbes, et l'<a href=\"https://pro.tollens-zolpan.com\" target=\"_blank\" rel=\"noopener\">Espace Pro</a> pour les comptes professionnels (historique, factures, tarifs). Les factures se règlent aussi <a href=\"https://www.zolpan.fr/effectuer-un-paiement-en-ligne\" target=\"_blank\" rel=\"noopener\">en ligne</a>."
    },
    {
      t: "commande",
      q: "Comment fonctionne le panier de ce site ?",
      tags: ["panier", "ce site", "ajouter", "commander ici", "paiement en ligne du site", "retrait comptoir"],
      a: "Le <a href=\"panier.html\">panier</a> de ce site prépare une <strong>demande de retrait au comptoir</strong> : vous composez la liste, le magasin vérifie la disponibilité et les prix, puis vous confirme. Aucun paiement n'est débité depuis le site aujourd'hui. Le détail des conditions est dans les <a href=\"cgv.html\">conditions de vente</a>."
    },
    {
      t: "commande",
      q: "Vendez-vous aux particuliers ?",
      tags: ["particulier", "particuliers", "districolor", "acheter", "achat", "boutique", "pas pro", "sans compte"],
      a: "Oui, le comptoir sert les particuliers comme les professionnels. Les particuliers peuvent aussi commander sur <a href=\"https://www.districolor.fr/\" target=\"_blank\" rel=\"noopener\">Districolor</a>, la boutique en ligne du réseau. Pour un conseil de teinte, le magasin de Tarbes reste le plus direct."
    },

    /* --- Paiement ------------------------------------------------------- */
    {
      t: "paiement",
      q: "Quels moyens de paiement acceptez-vous ?",
      tags: ["paiement", "payer", "carte", "cb", "especes", "cheque", "virement", "compte pro", "sans contact", "espece"],
      a: "Le comptoir encaisse carte bancaire, espèces et chèque ; les comptes professionnels fonctionnent en facturation selon les conditions ouvertes avec le magasin. Le paiement en ligne du réseau existe aussi pour les factures : <a href=\"https://www.zolpan.fr/effectuer-un-paiement-en-ligne\" target=\"_blank\" rel=\"noopener\">payer une facture</a>."
    },
    {
      t: "paiement",
      q: "Peut-on payer sur le site ?",
      tags: ["payer sur le site", "paiement en ligne du site", "carte bancaire sur le site", "regler en ligne", "paiement securise"],
      a: "Pas encore. Le site prépare une demande de retrait, le règlement se fait au comptoir. Le paiement par carte sur le site est prévu, mais il n'est ouvert qu'une fois la passerelle bancaire raccordée : tant qu'elle ne l'est pas, le bouton reste désactivé plutôt que de promettre un encaissement qui n'existe pas."
    },
    {
      t: "paiement",
      q: "Quels sont vos prix ?",
      tags: ["prix", "tarif", "tarifs", "cout", "combien coute", "remise", "promo", "promotion", "degressif"],
      a: "Je n'ai pas les prix dans ma base : ils dépendent du produit, du conditionnement et du compte client. Le magasin établit un devis au <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> ou au comptoir.",
      h: "prix"
    },
    {
      t: "paiement",
      q: "Faites-vous des tarifs professionnels ?",
      tags: ["tarif pro", "tarifs pro", "prix pro", "remise", "remises", "remise pro", "remises pro", "degressif", "negociation", "negocier", "condition tarifaire", "gros", "volume"],
      a: "Oui. Les conditions professionnelles se construisent avec le magasin, selon les volumes, les familles de produits et la fréquence des commandes : c'est l'ouverture du compte qui fixe la grille, pas une remise affichée. Appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> avec votre activité et vos volumes, le comptoir vous donne la grille applicable.",
      h: "prix"
    },
    {
      t: "paiement",
      q: "Comment est appliquée la TVA ?",
      tags: ["tva", "taxe", "ht", "ttc", "autoliquidation", "taux reduit", "facture tva"],
      a: "Les prix affichés et facturés dépendent du statut du client et de la nature de la prestation. Pour un chantier en autoliquidation ou un taux particulier, c'est le magasin qui établit la facture selon votre compte : <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a>."
    },
    {
      t: "paiement",
      q: "Avez-vous ce produit en stock ?",
      tags: ["stock", "disponible", "disponibilite", "en avez vous", "reste", "il vous en reste", "rupture"],
      a: "Je ne vois pas les stocks en temps réel. Le plus sûr : appeler le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> avec la référence, le magasin confirme la disponibilité et peut préparer la commande.",
      h: "stock"
    },

    /* --- SAV ------------------------------------------------------------ */
    {
      t: "sav",
      q: "Réparez-vous ou reprenez-vous du matériel ?",
      tags: ["retour", "echange", "garantie", "sav", "reparation", "defectueux", "produit casse", "pot casse", "remboursement"],
      a: "Un produit non ouvert et non teinté se reprend au comptoir avec le ticket, selon les conditions du magasin. Un produit teinté sur mesure ne se reprend pas, d'où l'échantillon avant commande. Pour un outil défectueux, la garantie du fabricant s'applique."
    },
    {
      t: "sav",
      q: "Un produit ne me convient pas, que faire ?",
      tags: ["ne me convient pas", "mauvaise teinte", "erreur de teinte", "je me suis trompe", "echanger un pot"],
      a: "Un pot non ouvert et non teinté se reprend avec le ticket. Une teinte sur mesure ne se reprend pas, mais le magasin peut regarder avec vous si le rendu vient du produit ou du support. Appelez le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> avant de revenir."
    },

    /* --- Gammes --------------------------------------------------------- */
    {
      t: "produit",
      q: "Quelles gammes vendez-vous ?",
      tags: ["gamme", "gammes", "quels produits", "catalogue produits", "famille", "rayon"],
      a: "Douze familles : enduit intérieur, peintures intérieures, façade, bois et lasures, métal, sol, toitures en pente, isolation thermique extérieure, étanchéité liquide, revêtements de murs, revêtement de sol, matériel et outillage. Le détail est sur la page <a href=\"gammes.html\">Produits</a>."
    },
    {
      t: "produit",
      q: "Quelle peinture pour un mur intérieur ?",
      tags: ["interieur", "mur", "murs", "plafond", "salon", "chambre", "mate", "satin", "brillant", "velours"],
      a: "Pour un mur intérieur : une impression sur support neuf ou poreux, puis une finition mate pour les pièces à vivre, satinée pour les pièces humides et les passages. La fiche complète est sur <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-interieures\" target=\"_blank\" rel=\"noopener\">les peintures intérieures</a>."
    },
    {
      t: "produit",
      q: "Quel produit pour une façade ?",
      tags: ["facade", "facades", "exterieur", "crepi", "enduit", "hydrofuge", "fissure", "atmo flex"],
      a: "Une façade se traite par système : nettoyage, traitement fongicide si nécessaire, impression, puis revêtement. Pour les supports qui bougent, la technologie Atmo Flex absorbe les mouvements. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-facades\" target=\"_blank\" rel=\"noopener\">les peintures façade</a>."
    },
    {
      t: "produit",
      q: "Quel produit pour du bois extérieur ?",
      tags: ["bois", "lasure", "lasures", "saturateur", "terrasse", "volet", "cloture", "satizol", "boiserie", "volets"],
      a: "Selon l'usage : lasure ou saturateur pour un bois que l'on veut voir, peinture opaque pour masquer. Satizol Performance est la lasure nouvelle génération du réseau. Détail sur <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-bois-et-lasures\" target=\"_blank\" rel=\"noopener\">bois et lasures</a>."
    },
    {
      t: "produit",
      q: "Quel produit pour du métal ?",
      tags: ["metal", "fer", "acier", "galvanise", "rouille", "antirouille", "portail", "grille", "rambarde", "ferronnerie"],
      a: "Un primaire antirouille adapté au support, puis une laque de finition. Sur galvanisé, le primaire doit être spécifique, sinon la peinture cloque. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-metal\" target=\"_blank\" rel=\"noopener\">les peintures métal</a>."
    },
    {
      t: "produit",
      q: "Quel produit pour un sol ?",
      tags: ["sol", "sols", "garage", "atelier", "beton", "resine", "carrelage", "epoxy", "sol peinture"],
      a: "Peinture ou résine selon l'usage : garage et atelier demandent une résistance mécanique et chimique que n'a pas une peinture murale. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-sols\" target=\"_blank\" rel=\"noopener\">les peintures sol</a>."
    },
    {
      t: "produit",
      q: "Quel produit pour une toiture ?",
      tags: ["toiture", "toit", "tuile", "tuiles", "pente", "revsun", "cool roof", "couverture"],
      a: "Un revêtement de toiture adapté au support, avec la technologie Cool Roof de Revsun Antico pour réfléchir le rayonnement. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-peintures-toitures-en-pente\" target=\"_blank\" rel=\"noopener\">les toitures en pente</a>."
    },
    {
      t: "produit",
      q: "Qu'est-ce que l'étanchéité liquide ?",
      tags: ["etancheite", "liquide", "terrasse", "balcon", "toiture terrasse", "fuite", "salle d eau", "releve"],
      a: "Une résine appliquée en couches qui forme une membrane continue sur terrasse, balcon, toiture plate ou salle d'eau. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/etancheite-liquide\" target=\"_blank\" rel=\"noopener\">l'étanchéité liquide</a>."
    },
    {
      t: "produit",
      q: "Qu'est-ce que l'ITE ?",
      tags: ["ite", "isolation", "thermique", "exterieur", "isolant", "economie", "energie", "isolation exterieure"],
      a: "L'isolation thermique par l'extérieur : un isolant collé sur la façade, armé, puis un enduit de finition. C'est un système complet, pas un produit isolé. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/isolation-thermique-par-l-exterieur\" target=\"_blank\" rel=\"noopener\">l'ITE</a>."
    },
    {
      t: "produit",
      q: "Avez-vous des revêtements muraux et de sol ?",
      tags: ["revetement", "revetements", "mural", "muraux", "pvc", "toile", "fibre", "souple", "lino", "vinyle"],
      a: "Oui : revêtements de murs (toiles, fibres, solutions pour murs abîmés) et revêtements de sol souples. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-revetements-murs\" target=\"_blank\" rel=\"noopener\">revêtements de murs</a> et <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-revetements-sols\" target=\"_blank\" rel=\"noopener\">revêtement de sol</a>."
    },
    {
      t: "produit",
      q: "Vendez-vous du matériel et de l'outillage ?",
      tags: ["materiel", "outillage", "rouleau", "pinceau", "brosse", "pulverisateur", "protection", "consommable", "abrasif", "bache"],
      a: "Oui : rouleaux, pinceaux, brosses, pulvérisateurs, protections et consommables de chantier. Voir <a href=\"https://www.zolpan.fr/expertises/par-gamme/nos-materiels-outillages\" target=\"_blank\" rel=\"noopener\">matériel et outillage</a>."
    },
    {
      t: "produit",
      q: "Avez-vous des enduits et des produits de préparation ?",
      tags: ["enduit", "enduits", "rebouchage", "ratissage", "bande", "placo", "platre", "ragreage"],
      a: "Oui : enduits de rebouchage et de ratissage, bandes, et les produits d'impression qui vont avec. C'est la famille qui décide de la tenue de tout ce qui vient après, donc le magasin valide le choix sur photo ou échantillon."
    },
    {
      t: "produit",
      q: "Avez-vous des produits Tollens ?",
      tags: ["tollens", "enseigne", "marque", "reseau", "deux enseignes", "zolpan tollens"],
      a: "Oui : Zolpan et Tollens partagent le même réseau de magasins, et le magasin de Tarbes porte les deux enseignes. Les produits Tollens se commandent au comptoir comme les Zolpan, et les deux marques apparaissent sur la <a href=\"plans-3d.html\">carte du réseau</a>."
    },

    /* --- Cas d'usage ---------------------------------------------------- */
    {
      t: "technique",
      q: "Quel produit pour une salle de bain ou une cuisine ?",
      tags: ["salle de bain", "salle d eau", "cuisine", "humidite", "moisissure", "buee", "lessivable", "condensation"],
      a: "Pièces humides : une finition satinée ou un revêtement spécifique pièces humides, après traitement fongicide si des moisissures sont installées. Le point critique reste la ventilation, repeindre sans l'améliorer fait revenir les taches."
    },
    {
      t: "technique",
      q: "Comment préparer un mur avant de peindre ?",
      tags: ["preparation", "rebouchage", "poncage", "sous couche", "impression", "primaire", "support", "papier peint", "lessivage"],
      a: "Trois temps : décaper ce qui pèle, reboucher et poncer, puis imprimer. Sur un ancien papier peint, on arrache ou on isole selon son état ; sur un plâtre neuf, une impression est indispensable sinon la première couche part en surconsommation."
    },
    {
      t: "technique",
      q: "Faut-il une sous-couche avant la peinture ?",
      tags: ["sous couche", "impression", "primaire", "accrochage", "neuf", "placo", "platre", "bois", "metal"],
      a: "Oui dans la majorité des cas : sur plâtre neuf, sur un support qui a été lessivé, sur un changement de teinte foncé vers clair, et sur bois ou métal avec le primaire adapté. L'impression coûte moins cher que la couche de finition qu'elle économise."
    },
    {
      t: "technique",
      q: "Combien de couches faut-il appliquer ?",
      tags: ["couche", "couches", "nombre", "deux couches", "rendement", "dilution", "sechage", "temps"],
      a: "En règle générale : une impression sur support neuf ou poreux, puis deux couches de finition, avec un séchage entre couches indiqué sur la fiche technique (souvent 4 à 6 heures). Un changement de teinte marqué ou un support très absorbant peut demander une couche de plus."
    },
    {
      t: "technique",
      q: "Quelle est la différence entre une finition mate et satinée ?",
      tags: ["mate", "satin", "satiné", "satinée", "brillant", "velours", "finition", "aspect", "brillance"],
      a: "La mate ne réfléchit pas la lumière : elle masque les irrégularités du mur, mais se lessive mal et marque au frottement. La satinée réfléchit un peu, résiste au lavage et convient aux pièces humides, aux couloirs et aux pièces à vivre très utilisées. Le brillant est réservé aux boiseries et aux pièces qui doivent être nettoyées souvent."
    },
    {
      t: "technique",
      q: "Que faire sur un mur qui s'effrite ou une peinture qui pèle ?",
      tags: ["effrite", "effritement", "farine", "poudre", "pelage", "pele", "cloque", "cloquage", "ecaillage", "craquelle", "ancienne peinture", "support abime"],
      a: "Un support qui s'effrite ou une peinture qui cloque ne se repeint pas par-dessus : il faut d'abord décaper ce qui ne tient pas, puis traiter la cause (humidité, absence d'impression, incompatible entre deux peintures). Le magasin valide le système sur photo avant l'achat.",
      h: "technique"
    },
    {
      t: "technique",
      q: "Peut-on peindre par temps froid ou humide ?",
      tags: ["temperature", "froid", "hiver", "humidite", "pluie", "pleut", "pluvieux", "averse", "averses", "gel", "meteo", "conditions", "chaleur", "canicule", "peindre dehors", "peindre dehors aujourd hui"],
      a: "La plupart des peintures s'appliquent entre 5 et 30 °C, sur un support sec, et le support doit rester hors gel pendant le séchage. En façade, on évite la pluie battante et le plein soleil. Les fiches techniques donnent les plages exactes par produit."
    },
    {
      t: "technique",
      q: "Comment peindre sur du carrelage ?",
      tags: ["carrelage", "peindre carrelage", "faience", "credence", "peindre sur carrelage"],
      a: "C'est possible avec un système spécifique : dégraissage, primaire d'accrochage, puis une finition adaptée au support. Sur carrelage de salle de bain ou de crédence, le résultat dépend surtout de la préparation. Le magasin valide le système avant l'achat."
    },
    {
      t: "technique",
      q: "Comment traiter une fissure de façade ?",
      tags: ["fissure", "fissures", "fissure facade", "micro fissure", "craquellement", "lezer"],
      a: "Une fissure se traite selon son origine : fissure de retrait, fissure de mouvement, fissure structurelle. Les deux premières se traitent, la troisième relève d'un diagnostic de structure. Décrivez la fissure au <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> ou passez avec une photo : c'est ce qui décide du système.",
      h: "technique"
    },
    {
      t: "technique",
      q: "Comment se débarrasser de la moisissure sur un mur ?",
      tags: ["moisissure", "moisissures", "salpetre", "tache noire", "champignon", "humidity", "remontee d humidite"],
      a: "Traiter la moisissure sans traiter la cause ne tient pas : il faut d'abord identifier l'origine de l'humidité (ventilation, remontée capillaire, fuite). Ensuite, un traitement fongicide puis un système adapté. Sur une remontée d'humidité, le diagnostic passe par le magasin.",
      h: "technique"
    },

    /* --- Couleur -------------------------------------------------------- */
    {
      t: "couleur",
      q: "Où trouver les nuanciers et les RAL ?",
      tags: ["ral", "nuancier", "nuanciers", "teinte", "colorimetrie", "palette", "couleur", "finition", "blanc", "blanc casse", "ecru", "beige", "ton pierre"],
      a: "Les nuanciers du réseau et la correspondance RAL sont sur la page <a href=\"colorimetrie.html\">Colorimétrie</a>. Une teinte RAL se met à la teinte au comptoir, sur la base du produit choisi : tous les produits ne montent pas toutes les teintes."
    },
    {
      t: "couleur",
      q: "Comment essayer une couleur avant d'acheter ?",
      tags: ["simulateur", "simulation", "essayer", "voir", "rendu", "test", "avant achat", "apercu"],
      a: "Le <a href=\"colorimetrie.html#simulateur\">simulateur de cette page</a> permet de poser une teinte sur un mur ou une façade, directement dans le navigateur. Il sert à éliminer des pistes : le rendu final dépend de la lumière et du support, donc un échantillon reste la seule preuve."
    },
    {
      t: "couleur",
      q: "Faut-il acheter un échantillon avant une teinte sur mesure ?",
      tags: ["echantillon", "pot d essai", "couleur sur mesure", "essai", "avant de commander", "sur mesure"],
      a: "Oui dès que la surface est grande ou la teinte marquée. Un produit teinté sur mesure ne se reprend pas, alors qu'un pot d'essai coûte peu. Le magasin prépare l'échantillon au comptoir, sur le produit que vous allez réellement appliquer."
    },
    {
      t: "couleur",
      q: "Quelle couleur choisir pour une pièce ?",
      tags: ["quelle couleur", "couleur pour", "quelle teinte", "accorder", "harmonie", "decorer", "ambiance"],
      a: "Le choix dépend de la lumière de la pièce, de la surface, du sol et de ce qui reste meublé. Le <a href=\"colorimetrie.html#simulateur\">simulateur</a> aide à éliminer, et le comptoir peut monter un échantillon sur votre produit avant de commander. Une grande surface ne se décide pas sur un écran."
    },

    /* --- Réseau et marque ----------------------------------------------- */
    {
      t: "reseau",
      q: "Qui est Zolpan ?",
      tags: ["zolpan", "entreprise", "cromology", "groupe", "histoire", "qui etes vous", "marque"],
      a: "Zolpan est une marque française de peintures et revêtements, distribuée par un réseau de magasins de proximité et adossée au groupe Cromology. L'histoire et les engagements sont sur la page <a href=\"groupe.html\">Le réseau</a>."
    },
    {
      t: "reseau",
      q: "Où trouver la gamme Zolpan chez Leroy Merlin ?",
      tags: ["leroy merlin", "grande distribution", "bricolage", "gd"],
      a: "Une sélection de la gamme Zolpan est distribuée en magasin Leroy Merlin. La liste des produits concernés est sur <a href=\"https://www.zolpan.fr/services-et-outils/services-pros/nos-produits-chez-leroy-merlin\" target=\"_blank\" rel=\"noopener\">cette page du réseau</a>."
    },
    {
      t: "reseau",
      q: "Qu'est-ce qu'un CCTP Zolpan ?",
      tags: ["cctp", "prescription", "cahier", "clauses", "techniques", "dossier", "appel d offres"],
      a: "Le CCTP est un Cahier des Clauses Techniques Particulières rédigé pour une opération : systèmes, mise en œuvre, conditions d'application. Il est fourni <strong>gratuitement</strong> et s'intègre au dossier de consultation. Demande sur <a href=\"https://www.zolpan.fr/services-et-outils/accompagnement-technique/recevez-gratuitement-un-cctp\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>."
    },
    {
      t: "reseau",
      q: "Avez-vous une assistance technique pendant le chantier ?",
      tags: ["assistance", "technique", "preco", "preconisation", "diagnostic", "support", "systeme", "service technique"],
      a: "Oui : diagnostic du support, choix du système, épaisseurs et consommations, points singuliers, et assistance pendant le chantier. Le service technique du réseau est joignable via <a href=\"https://www.zolpan.fr/services-et-outils/accompagnement-technique/notre-accompagnement-technique\" target=\"_blank\" rel=\"noopener\">l'accompagnement technique</a>, et le magasin fait le relais.",
      h: "technique"
    },
    {
      t: "reseau",
      q: "Où est le catalogue produits ?",
      tags: ["catalogue", "guide pro", "documentation", "pdf", "feuilleter", "brochure"],
      a: "Le Guide Pro 2026 est le catalogue du réseau : gammes, systèmes, conditionnements et services. Il se feuillette sur <a href=\"https://www.zolpan.fr/services-et-outils/catalogue-papier-zolpan\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>. La vue d'ensemble est aussi sur la page <a href=\"gammes.html\">Produits</a>."
    },
    {
      t: "reseau",
      q: "Où trouver le guide ITE et étanchéité ?",
      tags: ["guide", "ite", "etancheite", "specialiste", "mise en oeuvre", "documentation technique"],
      a: "Le Guide du Spécialiste ITE et Étanchéité couvre les systèmes, les supports, les points singuliers et les tolérances de mise en œuvre. Il se consulte sur <a href=\"https://www.zolpan.fr/services-et-outils/outils-en-ligne/le-guide-du-specialiste-ite\" target=\"_blank\" rel=\"noopener\">cette page</a>."
    },
    {
      t: "reseau",
      q: "Existe-t-il une application mobile Zolpan ?",
      tags: ["application", "app", "mobile", "android", "iphone", "telecharger"],
      a: "Oui, l'app mobile ZOLPAN regroupe fiches produits, nuanciers, calculateur et suivi de commande. Présentation sur <a href=\"https://www.zolpan.fr/services-et-outils/outils-en-ligne/application-mobile-zolpan-tout-pour-vos-chantiers-en-quelques-clics\" target=\"_blank\" rel=\"noopener\">zolpan.fr</a>."
    },
    {
      t: "reseau",
      q: "Comment calculer la quantité de peinture ?",
      tags: ["calcul", "calculateur", "quantite", "litre", "litres", "combien", "metre", "surface", "m2", "consommation"],
      a: "Le <a href=\"https://www.zolpan.fr/calculateur-de-peinture\" target=\"_blank\" rel=\"noopener\">calculateur de quantité</a> donne les litres et le nombre de pots à partir de la surface, du nombre de couches et du rendement. Pour une commande, appelez le magasin avec le chiffre : il confirme le conditionnement."
    },
    {
      t: "reseau",
      q: "À quoi sert la carte 3D des plans ?",
      tags: ["carte", "carte 3d", "plan 3d", "satellite", "vue aerienne", "plans", "tous les magasins"],
      a: "La page <a href=\"plans-3d.html\">Plans 3D</a> montre les 283 points de vente Zolpan et Tollens sur un fond orthophoto inclinable : molette pour zoomer, glisser pour déplacer, un clic sur un point pour la photo aérienne, le téléphone et l'itinéraire. L'annuaire texte est sur <a href=\"points-de-vente.html\">Points de vente</a>."
    },

    /* --- Identité et données -------------------------------------------- */
    {
      t: "identite",
      q: "Qui es-tu ?",
      tags: ["qui es tu", "tu es qui", "robot", "ia", "intelligence artificielle", "chatbot", "bot", "es tu un humain", "es tu humain", "assistant"],
      a: "Je suis l'assistant automatique de ce site, embarqué dans la page. Je réponds à partir d'une base de fiches sur le magasin de Tarbes et les gammes Zolpan : je ne vois ni les stocks, ni les prix, et je ne suis pas un humain. Quand je ne sais pas, je le dis et je renvoie vers le comptoir."
    },
    {
      t: "identite",
      q: "Que sais-tu faire ?",
      tags: ["que sais tu", "que peux tu", "tes capacites", "a quoi sers tu", "quelles questions", "aide"],
      dynamic: function () {
        return "Je réponds sur six domaines : <strong>horaires et accès</strong>, <strong>services du magasin</strong>, " +
          "<strong>gammes et produits</strong>, <strong>couleurs et teintes</strong>, <strong>commande et paiement</strong>, " +
          "<strong>réseau Zolpan et Tollens</strong>. Posez la question comme elle vous vient, je cherche la fiche la plus proche. " +
          "Sur une prescription technique, un prix ou un stock, je vous renvoie au comptoir plutôt que de deviner.";
      }
    },
    {
      t: "identite",
      q: "Comment sont utilisées mes données ?",
      tags: ["donnees", "rgpd", "confidentialite", "cookies", "vie privee", "traceur", "stockage"],
      a: "Cet assistant fonctionne entièrement dans votre navigateur : vos questions ne sont envoyées à aucun serveur et rien n'est conservé. Le détail est dans la <a href=\"confidentialite.html\">politique de confidentialité</a>."
    },
    {
      t: "identite",
      q: "Recrutez-vous ?",
      tags: ["recrutement", "emploi", "job", "embauche", "cv", "alternance", "stage", "candidature"],
      a: "Les offres du groupe sont publiées sur <a href=\"https://www.cromology.com/talents/ressources-humaines/\" target=\"_blank\" rel=\"noopener\">cromology.com</a>. Pour le magasin de Tarbes, une candidature spontanée se dépose au comptoir."
    },
    {
      t: "identite",
      q: "Faites-vous la pose ou les travaux ?",
      tags: ["pose", "travaux", "artisan", "applicateur", "chantier", "faites vous les travaux", "entreprise"],
      a: "Le magasin vend, conseille et prépare les produits ; la mise en œuvre est réalisée par les entreprises du bâtiment. Le comptoir peut vous orienter vers des professionnels du secteur et vous aider à cadrer le système avant de consulter."
    }
  ];

  /* ------------------------------------------------------------------------
     Normalisation
     ---------------------------------------------------------------------- */
  var STOP = ("le la les un une des du de d au aux a et ou mais donc or ni car que qui quoi dont " +
    "je tu il elle on nous vous ils elles me te se ce cet cette ces mon ma mes ton ta tes son sa ses " +
    "est sont etre avoir ai as avons avez ont pour par sur dans avec sans sous vers chez en y " +
    "s il y a plus moins tres trop bien tout tous toute toutes meme aussi comme si alors " +
    "quel quelle quels quelles vos votre nos notre leur leurs puis peut pouvez pourrait pourrais " +
    "faites faut savoir svp merci bonjour salut etes etait sera serait dois doit faut").split(" ");

  function norm(s) {
    return String(s).toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[’'`]/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ").trim();
  }

  /* Radical très léger : assez pour rapprocher « peinture » de « peintures »,
     « facade » de « facades », pas assez pour confondre deux métiers. */
  function stem(w) {
    if (w.length < 5) return w;
    return w
      .replace(/eaux$/, "eau")
      .replace(/aux$/, "al")
      .replace(/ements$/, "ement")
      .replace(/ement$/, "ement")
      .replace(/ations$/, "ation")
      .replace(/ation$/, "ation")
      .replace(/tions$/, "tion")
      .replace(/tion$/, "tion")
      .replace(/eurs$/, "eur")
      .replace(/eur$/, "eur")
      .replace(/ies$/, "ie")
      .replace(/es$/, "")
      .replace(/s$/, "");
  }

  function tokens(s) {
    var out = [];
    var parts = norm(s).split(" ");
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i];
      if (t.length < 3) continue;
      if (STOP.indexOf(t) > -1) continue;
      var st = stem(t);
      if (out.indexOf(st) === -1) out.push(st);
    }
    return out;
  }

  /* Levenshtein borné : on sort dès que la distance dépasse le plafond, pour
     qu'une faute de frappe ne coûte pas un balayage complet de la base. */
  function lev(a, b, cap) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var best = cur[0];
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (cur[j] < best) best = cur[j];
      }
      if (best > cap) return cap + 1;
      prev = cur.slice();
    }
    return prev[b.length];
  }

  function sameWord(a, b) {
    if (a === b) return true;
    if (a.length >= 6 && b.length >= 6 && a.slice(0, 6) === b.slice(0, 6)) return true;
    var cap = a.length >= 8 ? 2 : 1;
    return lev(a, b, cap) <= cap;
  }

  /* ------------------------------------------------------------------------
     Signaux : ce que l'assistant ne doit pas trancher seul
     ---------------------------------------------------------------------- */
  var TECH = [
    /\b(dtu|norme|nf|en ?13 ?500|atec|avis technique|marquage ce|euroclasse|classement)\b/,
    /\b(reaction au feu|resistance au feu|feu|inflammab|ignifug)\b/,
    /\b(epaisseur|dft|dfa|micron|grammage|consommation precise|rendement exact)\b/,
    /\b(dilution|taux de dilution|pourcentage d eau|combien d eau)\b/,
    /\b(compatibilite|compatible avec|par dessus|sur quel support|quelle impression)\b/,
    /\b(cov|emission|a\+|qualite de l air|ecolabel)\b/,
    /\b(hors poussiere|recouvrement|sechage a|a quelle temperature)\b/,
    /\b(salpetre|merule|capillaire|infiltration|structure|porteur|moisissure|moisissures|fongicide)\b/,
    /\b(effrite|effritement|farine|pelage|pele|cloque|cloquage|ecaillage)\b/,
    /\b(dosage|melange a|deux composants|bi composant|durcisseur)\b/,
    /\b(avis technique|atec|agrement|homologation|garantie decennale)\b/,
    /\b(systeme complet|quelle systeme|quel systeme)\b/
  ];

  function hasTech(nq) {
    for (var i = 0; i < TECH.length; i++) {
      if (TECH[i].test(nq)) return true;
    }
    return false;
  }

  /* Le prix est sans ambiguïté : un seul mot suffit, on ne laisse pas le score
     décider entre « combien ça coûte » et « combien de litres ». */
  var PRICE_RE = /\b(prix|tarif|tarifs|cout|combien coute|combien ca coute|ca coute combien|ca vaut combien)\b/;

  /* Un mot seul qui couvre une famille entière : mieux vaut un menu qu'un pari. */
  var GENERIC = {
    peinture: ["Quelle peinture pour un mur intérieur ?", "Quel produit pour une façade ?", "Quel produit pour du bois extérieur ?", "Quel produit pour un sol ?"],
    produit: ["Quelles gammes vendez-vous ?", "Quelle peinture pour un mur intérieur ?", "Quel produit pour une façade ?", "Avez-vous des produits Tollens ?"],
    couleur: ["Où trouver les nuanciers et les RAL ?", "Comment essayer une couleur avant d'acheter ?", "Faites-vous la mise à la teinte ?", "Quelle couleur choisir pour une pièce ?"],
    magasin: ["Quels sont les horaires du magasin ?", "Où se trouve le magasin Zolpan de Tarbes ?", "Quels services propose le magasin ?", "Où sont les autres magasins ?"],
    chantier: ["Comment demander un devis ?", "Est-ce que vous livrez ?", "Avez-vous une assistance technique pendant le chantier ?", "Quelles sont les conditions de retrait ?"]
  };

  var GENERIC_INTRO = "Ce mot couvre plusieurs cas. Précisez le support ou l'usage, ou partez d'une de ces fiches :";

  /* ------------------------------------------------------------------------
     Score
     ---------------------------------------------------------------------- */
  function scoreEntry(entry, nq, toks) {
    var s = 0;
    var tags = entry.tags || [];
    var stems = [];
    var phrases = [];
    var i, k, m;

    for (i = 0; i < tags.length; i++) {
      var t = norm(tags[i]);
      if (!t) continue;
      if (t.indexOf(" ") > -1) phrases.push(t);
      else stems.push(stem(t));
    }

    for (i = 0; i < phrases.length; i++) {
      if (nq.indexOf(phrases[i]) > -1) s += 10;
    }

    /* Un mot exact de la question tombé sur un tag est le signal le plus
       fiable : il vaut plus que trois approximations. */
    var exact = 0;
    var matched = 0;
    var hits = [];

    for (k = 0; k < toks.length; k++) {
      var hit = 0;
      for (m = 0; m < stems.length; m++) {
        if (toks[k] === stems[m]) { hit = 4; break; }
        if (hit < 3 && sameWord(toks[k], stems[m])) hit = 3;
      }
      if (hit === 4) exact++;
      if (hit > 0) { s += hit; matched++; hits.push(k); }
    }

    for (i = 0; i < phrases.length; i++) {
      if (nq.indexOf(phrases[i]) > -1) {
        /* Une expression reconnue vaut aussi pour les mots qu'elle contient :
           sans ça, « papier peint » marquerait sans qu'aucun mot de la
           question ne soit reconnu, et la fiche paraîtrait hors sujet. */
        var pw = phrases[i].split(" ");
        for (var w = 0; w < pw.length; w++) {
          var ps = stem(pw[w]);
          for (k = 0; k < toks.length; k++) {
            if (toks[k] === ps && hits.indexOf(k) === -1) { hits.push(k); matched++; }
          }
        }
        break;
      }
    }

    var qt = tokens(entry.q);
    for (k = 0; k < toks.length; k++) {
      for (m = 0; m < qt.length; m++) {
        if (sameWord(toks[k], qt[m])) { s += 1; break; }
      }
    }

    return { score: s, coverage: toks.length ? matched / toks.length : 0, exact: exact, hits: hits };
  }

  function ranked(query) {
    var nq = norm(query);
    var toks = tokens(query);
    if (!toks.length) {
      if (nq.length < 3) return [];
      toks = [nq];
    }

    var out = [];
    for (var i = 0; i < KB.length; i++) {
      var r = scoreEntry(KB[i], nq, toks);
      if (r.score > 0) out.push({ entry: KB[i], score: r.score, coverage: r.coverage, exact: r.exact, hits: r.hits, index: i });
    }
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.exact !== a.exact) return b.exact - a.exact;
      return b.coverage - a.coverage;
    });
    return out;
  }

  /* ------------------------------------------------------------------------
     Renvoi au comptoir
     ---------------------------------------------------------------------- */
  var REASONS = {
    technique: "Cette question se tranche sur pièce, pas par un assistant. Le choix dépend du support, de l'exposition et de l'état réel du chantier.",
    divergence: "Deux réponses tiennent la route et je ne veux pas choisir à votre place. Un appel de deux minutes vaut mieux qu'une réponse approximative.",
    inconnu: "Je n'ai pas cette information dans ma base, et je préfère vous le dire plutôt que d'inventer.",
    prix: "Je n'ai pas les prix : ils dépendent du produit, du conditionnement et du compte client.",
    stock: "Je ne vois pas les stocks en temps réel.",
    contact: "Cette question mérite une vraie conversation, pas une fiche. Le comptoir répond directement, sans intermédiaire."
  };

  function handoff(reason) {
    return { reason: reason, text: REASONS[reason] || REASONS.inconnu };
  }

  function devisHref(q) {
    var text = String(q || "").trim().slice(0, 180);
    return STORE.devis + encodeURIComponent(text || "Question depuis le site");
  }

  /* ------------------------------------------------------------------------
     Réponses
     ---------------------------------------------------------------------- */
  function answer(raw) {
    var q = String(raw || "").trim();
    if (!q) {
      return { text: "Posez votre question : horaires, adresse, produits, teintes, services…", chips: defaultChips() };
    }

    var nq = norm(q);

    /* Un bonjour seul est une salutation ; un bonjour suivi d'une vraie
       question est une question. */
    var greet = nq.match(/^(bonjour|salut|bonsoir|coucou|hello|hey|yo|oi)\b/);
    if (greet && tokens(nq.slice(greet[0].length)).length < 2) {
      return {
        text: "Bonjour. Je réponds sur le magasin Zolpan de Tarbes : horaires, accès, produits, teintes, services pros. Que cherchez-vous ?",
        chips: defaultChips()
      };
    }
    if (/\b(merci|super|parfait|nickel|top|impeccable)\b/.test(nq) && nq.length < 30) {
      return {
        text: "Avec plaisir. Si le magasin doit trancher, le <a href=\"" + STORE.tel + "\">" + STORE.phone + "</a> reste le plus rapide.",
        chips: defaultChips()
      };
    }
    if (/\b(ouvert|ferme|fermeture|ouverture)\b/.test(nq) && /\b(maintenant|aujourd|ce moment|la)\b/.test(nq)) {
      return {
        text: liveStatus() + " Horaires : " + STORE.hours + ".",
        chips: ["Quels sont les horaires ?", "Où se trouve le magasin ?", "Puis-je commander en ligne ?"]
      };
    }

    /* Le devis est la demande commerciale la plus fréquente : elle ne doit pas
       dépendre du score, un mot suffit. */
    if (/\bdevis\b/.test(nq)) {
      for (var d = 0; d < KB.length; d++) {
        if (KB[d].q === "Comment demander un devis ?") {
          return {
            text: KB[d].a,
            chips: ["Quelles sont les conditions de retrait ?", "Quels moyens de paiement acceptez-vous ?", { label: "Composer ma demande", href: devisHref(q) }],
            handoff: handoff("prix")
          };
        }
      }
    }

    /* Un mot seul qui couvre une famille entière : menu plutôt que pari. */
    var toks = tokens(q);
    if (toks.length === 1) {
      /* « où est le magasin » n'est pas une famille, c'est une adresse. */
      if (toks[0] === "magasin" && /\bou\b/.test(nq)) {
        for (var ad = 0; ad < KB.length; ad++) {
          if (KB[ad].q === "Où se trouve le magasin Zolpan de Tarbes ?") {
            return { text: KB[ad].a, chips: relatedChips(KB[ad]) };
          }
        }
      }
      for (var g in GENERIC) {
        if (Object.prototype.hasOwnProperty.call(GENERIC, g) && stem(g) === toks[0]) {
          return { text: GENERIC_INTRO, chips: GENERIC[g] };
        }
      }
    }

    /* Le prix ne se devine pas, et un mot suffit à le dire. */
    if (PRICE_RE.test(nq)) {
      for (var pr = 0; pr < KB.length; pr++) {
        if (KB[pr].q === "Quels sont vos prix ?") {
          return {
            text: KB[pr].a,
            chips: ["Comment demander un devis ?", "Quels moyens de paiement acceptez-vous ?", { label: "Composer ma demande", href: devisHref(q) }],
            handoff: handoff("prix")
          };
        }
      }
    }

    var list = ranked(q);
    var top = list[0] || null;
    var second = list[1] || null;
    var technical = hasTech(nq);

    /* Solide : soit un score franc, soit un mot exact de la question tombé sur
       un tag, soit une couverture suffisante malgré une faute de frappe. Et
       toujours au moins un mot de la question réellement accroché à un tag :
       un score venu d'ailleurs ne prouve rien. */
    var solid = top &&
      (top.hits.length > 0 || top.coverage >= 0.5) &&
      (top.score >= 8 || top.exact >= 1 || top.coverage >= 0.5);

    if (!solid) {
      return {
        text: fallbackText(),
        chips: [
          { label: "Composer ma demande", href: devisHref(q) },
          "Que sais-tu faire ?",
          "Quels sont les horaires ?",
          "Où se trouve le magasin ?"
        ],
        handoff: handoff("inconnu")
      };
    }

    /* Deux fiches de sujets différents qui ont marqué des mots différents de la
       question : la question se partage entre deux sujets, on ne tranche pas.
       Deux fiches qui ont marqué le même mot ne sont pas une ambiguïté, juste
       un meilleur et un moins bon ajustement. */
    var closeCall = false;
    if (second && second.entry.t !== top.entry.t && second.score >= 5) {
      var shared = 0;
      for (var h = 0; h < top.hits.length; h++) {
        if (second.hits.indexOf(top.hits[h]) > -1) shared++;
      }
      closeCall = shared < Math.min(top.hits.length, second.hits.length);
    }

    /* Le technique passe avant l'ambiguïté : une prescription ne se devine
       pas. On sert quand même la fiche la plus proche, puis les deux
       candidates en pastilles — la réponse d'abord, jamais à sa place. */
    if (technical) {
      var te = top.entry;
      var tchips = [];
      if (closeCall) {
        tchips.push(top.entry.q, second.entry.q);
      }
      var rel = relatedChips(te);
      for (var rc = 0; rc < rel.length && tchips.length < 4; rc++) {
        if (tchips.indexOf(rel[rc]) === -1) tchips.push(rel[rc]);
      }
      return { text: te.dynamic ? te.dynamic() : te.a, chips: tchips, handoff: handoff("technique") };
    }

    if (closeCall) {
      return {
        text: "Deux fiches peuvent répondre à cette question, et elles ne disent pas la même chose. Précisez le support ou l'usage, ou laissez le magasin trancher.",
        chips: [top.entry.q, second.entry.q, { label: "Composer ma demande", href: devisHref(q) }],
        handoff: handoff("divergence")
      };
    }

    var entry = top.entry;
    var res = { text: entry.dynamic ? entry.dynamic() : entry.a, chips: relatedChips(entry) };
    if (entry.h) res.handoff = handoff(entry.h);
    return res;
  }

  function fallbackText() {
    return "Je n'ai pas cette information dans ma base, et je préfère vous le dire plutôt que d'inventer. " +
      "Le plus fiable : appeler le magasin au <a href=\"" + STORE.tel + "\"><strong>" + STORE.phone + "</strong></a>, " +
      "du lundi au vendredi de 7h30 à 12h00 et de 13h30 à 17h30, ou passer directement au " +
      "<strong>" + STORE.address + "</strong> — <a href=\"" + STORE.map + "\">voir le plan</a>.";
  }

  function defaultChips() {
    return ["Quels sont les horaires ?", "Où se trouve le magasin ?", "Récupérez-vous les déchets ?"];
  }

  /* Suggestions : les fiches qui partagent le plus de tags avec celle qui vient
     d'être servie, plutôt qu'un pas de trois arbitraire dans la base. */
  function relatedChips(entry) {
    var mine = (entry.tags || []).map(norm);
    var scored = [];

    for (var i = 0; i < KB.length; i++) {
      if (KB[i] === entry) continue;
      var shared = 0;
      var theirs = (KB[i].tags || []).map(norm);
      for (var j = 0; j < theirs.length; j++) {
        if (mine.indexOf(theirs[j]) > -1) shared++;
      }
      if (KB[i].t === entry.t) shared += 1;
      if (shared > 0) scored.push({ e: KB[i], n: shared });
    }

    scored.sort(function (a, b) { return b.n - a.n; });

    var out = [];
    for (var k = 0; k < scored.length && out.length < 3; k++) {
      if (out.indexOf(scored[k].e.q) === -1) out.push(scored[k].e.q);
    }
    var fallback = defaultChips();
    for (var m = 0; out.length < 3 && m < fallback.length; m++) {
      if (out.indexOf(fallback[m]) === -1) out.push(fallback[m]);
    }
    return out;
  }

  /* ------------------------------------------------------------------------
     Interface
     ---------------------------------------------------------------------- */
  var els = {};

  function build() {
    var launch = document.createElement("button");
    launch.className = "assistant-launch";
    launch.type = "button";
    launch.setAttribute("aria-expanded", "false");
    launch.setAttribute("aria-controls", "assistant-panel");
    launch.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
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
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        "</button>" +
      "</div>" +
      '<div class="asg-log" id="assistant-log" role="log" aria-live="polite" aria-atomic="false"></div>' +
      '<div class="asg-chips" id="assistant-chips"></div>' +
      '<form class="asg-form" autocomplete="off">' +
        '<label class="sr-only" for="assistant-input">Votre question</label>' +
        '<input id="assistant-input" type="text" name="q" placeholder="Horaires, produit, teinte…" maxlength="200">' +
        '<button type="submit" aria-label="Envoyer la question">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' +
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

  /* Bloc de renvoi : le téléphone, l'adresse et les trois sorties. Il apparaît
     sous la réponse, jamais à sa place — le visiteur garde ce que l'assistant
     savait, et voit où aller pour le reste. */
  function handoffCard(info, question) {
    var box = document.createElement("div");
    box.className = "asg-handoff";

    var why = document.createElement("p");
    why.className = "asg-handoff__why";
    why.textContent = info.text;
    box.appendChild(why);

    var tel = document.createElement("a");
    tel.className = "asg-handoff__tel";
    tel.href = STORE.tel;
    tel.textContent = STORE.phone;
    box.appendChild(tel);

    var where = document.createElement("p");
    where.className = "asg-handoff__where";
    where.textContent = STORE.address + " · " + STORE.hours;
    box.appendChild(where);

    var acts = document.createElement("div");
    acts.className = "asg-handoff__acts";

    var a1 = document.createElement("a");
    a1.href = STORE.tel;
    a1.textContent = "Appeler";
    acts.appendChild(a1);

    var a2 = document.createElement("a");
    a2.href = STORE.map;
    a2.textContent = "Voir le plan";
    acts.appendChild(a2);

    var a3 = document.createElement("a");
    a3.href = devisHref(question);
    a3.textContent = "Écrire au magasin";
    acts.appendChild(a3);

    box.appendChild(acts);
    return box;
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
    var node = bubble(res.text, "bot");
    if (res.handoff) {
      node.classList.add("asg-msg--wide");
      node.appendChild(handoffCard(res.handoff, q));
    }
    chips(res.chips);
  }

  function greet() {
    bubble(
      "Bonjour. Je réponds sur le magasin Zolpan de Tarbes : horaires, accès, produits, " +
      "teintes, services pros. Si je ne sais pas, je vous donne le téléphone et l'adresse du comptoir.", "bot");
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

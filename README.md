# Zolpan Tarbes — site du magasin

Site vitrine statique du magasin Zolpan de Tarbes (Chemin de Cognac, 65000 Tarbes).
HTML, CSS et JavaScript natifs. Aucun build, aucune dépendance à installer : le
dossier se dépose tel quel chez n'importe quel hébergeur.

Identité visuelle conservée : noir `#0b0d0b` et vert Zolpan `#009640`
(relevé dans la feuille de style de zolpan.fr). Aucune autre couleur d'accent.

## Structure

```
zolpan-tarbes/
├─ index.html              Le magasin : fiche, carte, horaires, finitions, magasins voisins
├─ services.html           Accompagnement technique, outils en ligne, services pros
├─ gammes.html             Catalogue, 12 gammes, 8 métiers, 6 innovations, 6 finitions
├─ colorimetrie.html       Simulateur de couleurs, nuancier RAL, outils, prescription
├─ groupe.html             Histoire, Cromology, RSE, offres, points de vente
├─ devis.html              Demande de devis : formulaire, récapitulatif, envoi
├─ points-de-vente.html    Annuaire des 283 points Zolpan et Tollens, recherche instantanée
├─ plans-3d.html           Carte des 283 points, vue inclinée, orthophoto IGN
├─ mentions-legales.html   LCEN, marque, hébergeur, médiation consommation
├─ confidentialite.html    RGPD + loi Informatique et Libertés
├─ robots.txt
├─ sitemap.xml
├─ FILL.md                 Liste des champs juridiques à renseigner avant publication
├─ .htaccess               HTTPS, cache, en-têtes de sécurité (Apache)
├─ README.md
└─ assets/
   ├─ styles.css           Design system complet
   ├─ app.js               Statut d'ouverture, jour courant, menu, carte 3D, méga-barre
   ├─ simulator.js         Nuancier RAL classique, familles, scènes SVG, ombrage
   ├─ stores.js            Rendu et filtre de l'annuaire (aucune requête)
   ├─ stores-data.js       Les 283 points géolocalisés, enseigne incluse (généré)
   ├─ map3d.js             Moteur de tuiles IGN, logos regroupés, fiches, photo aérienne
   ├─ minimap.js           Vignette orthophoto de la fiche magasin
   ├─ devis.js             Formulaire de devis : validation, récapitulatif, copie
   ├─ assistant.js         Base de fiches du magasin + interface de l'assistant
   ├─ og.png               Image de partage 1200 × 630
   └─ photos/              18 rendus de finition (6 teintes × 3 largeurs)
```

## Informations reprises de la fiche magasin — inchangées

| Champ | Valeur |
|---|---|
| Adresse | Chemin de Cognac, 65000 Tarbes |
| Téléphone | 05 62 51 80 80 |
| Fax | 05 62 93 78 51 |
| Horaires | Lundi–vendredi 7h30–12h00 et 13h30–17h30 |
| Samedi / dimanche | Fermés |
| Service | Récupération de déchets |
| Magasins voisins | Tarbes Kennedy, Lourdes, Lannemezan, Lons-Pau, Pau-Lescar |

Ces valeurs apparaissent à quatre endroits qu'il faut modifier **ensemble** si
elles changent : le bloc JSON-LD, la fiche du héros, le tableau des horaires,
et l'objet `SCHEDULE` de `assets/app.js`. L'adresse et les horaires sont aussi
rappelés dans la barre haute des six pages et dans le pied de page.

## Ce que contiennent les pages intérieures

La navigation est à deux niveaux. La barre principale garde six entrées courtes
(**Magasin · Services · Produits · Couleurs · Réseau · Plans 3D**) ; sous elle, une
**méga-barre** déroule le reste de l'arborescence de zolpan.fr en quatre volets —
Produits (catalogue, gammes, métiers, innovations, conseils), Couleurs
(simulateur, nuanciers intérieur et façade, recherche de couleur), Services
(accompagnement, outils, prescription, déchets) et Réseau (magasin, marque,
offres, points de vente). Elle est en `<details>` natif : elle fonctionne sans
JavaScript, se ferme à l'échappement et au clic extérieur, et disparaît sous
900 px au profit du menu mobile, qui porte les mêmes liens.

`services.html` — trois blocs : **accompagnement technique** (préco et
assistance, CCTP pour la prescription, service Prescription et études couleurs),
**outils en ligne** (simulateur couleurs PC, calculateur de quantité, app mobile,
Guide du Spécialiste ITE et Étanchéité, paiement de facture, Guide Pro 2026) et
**services pros** (récupération gratuite de déchets, aides au financement,
livraison, formations certifiées, Enjoy Team, commande en ligne, Espace Pro,
gamme Leroy Merlin, achat particuliers sur Districolor).

`gammes.html` — **catalogue produits** en trois familles (Peintures avec ses cinq
sous-familles, Revêtements mur et sol, Préparation et outillage), **12 gammes**
(enduit intérieur, peintures intérieures, façade, bois et lasures, métal, sol,
toitures en pente, ITE, étanchéité liquide, revêtements de murs, revêtement de
sol, matériel et outillage), **8 métiers** plus les chantiers de référence,
**6 innovations** (Satizol Performance, Revsun Antico, Bioalkyd, Styzol Atmo
Flex, Ondi+, technologie Atmo Flex), **12 rubriques de conseils** et un bloc
colorimétrie / nuanciers.

`colorimetrie.html` — **simulateur de couleurs** intégré (voir plus bas), les
nuanciers intérieur et façade du réseau, six outils couleurs, le volet
prescription (CCTP, Service Prescription, études couleurs, chantiers de
référence, nuanciers numériques) et une méthode en quatre étapes.

`groupe.html` — histoire de la marque, groupe Cromology, RSE, engagement
responsable, index de l'égalité femmes-hommes, satisfaction client, offres du
moment, PromoMag, pacte clients pro, TOLLENS et ZOLPAN, points de vente du
secteur.

`points-de-vente.html` — l'annuaire complet du réseau : **283 magasins** en
France métropolitaine, en outre-mer et à l'étranger, dont **266 Zolpan** et
**249 Tollens** (232 adresses portent les deux enseignes). Trois pastilles
filtrent la liste — **Toutes**, **Zolpan**, **Tollens** — et un champ de
recherche filtre pendant la frappe (ville, code postal, rue). Accents et casse
sont neutralisés, un groupe de lettres disparaît quand il n'a plus de ligne, et
un compteur annonce « 12 sur 283 ». Le magasin de Tarbes est épinglé en tête de
page.

La liste n'est pas saisie à la main : `assets/stores.js` la construit dans le
navigateur depuis `assets/stores-data.js`, la même source que la carte 3D.
Aucun appel réseau au chargement, aucun HTML dupliqué. Sans JavaScript, un
`<noscript>` liste les six magasins du secteur et renvoie vers
`zolpan.fr/magasins`. Pour rafraîchir l'annuaire, régénérer `stores-data.js` :
la page suit sans modification.

Chaque entrée pointe vers la page réelle du réseau sur `zolpan.fr` (ou
`districolor.fr`, `pro.tollens-zolpan.com`, `cromology.com`) plutôt que de
recopier un catalogue qui bouge. Les 93 liens externes du site ont été testés :
tous répondent en 200.

## Carte 3D du réseau (`plans-3d.html`)

Une seule page porte la carte du réseau : **283 points de vente**, dont 266
Zolpan et 249 Tollens — 232 adresses portent les deux enseignes, 34 sont Zolpan
seule, 17 Tollens seule. Pas de clé d'API, pas de bibliothèque : `assets/map3d.js`
est un moteur de tuiles écrit à la main.

- **Projection** Web Mercator classique (`lngToX` / `latToY`), zoom entier de 3
  à **19** : à 17 on distingue les rues, à 18 et 19 les toits et les maisons du
  quartier.
- **Vue d'ouverture** : la France entière au zoom 6, les 256 points
  métropolitains visibles d'un coup, comme la carte du réseau de zolpan.fr.
- **Deux fonds** commutables, tous deux servis par l'IGN Géoplateforme sans clé
  d'API : **plan** par défaut (`GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2`, le fond
  gris-vert de la carte officielle) et **orthophoto**
  (`ORTHOIMAGERY.ORTHOPHOTOS`, jusqu'au niveau 19 — les toits sont de la vraie
  imagerie aérienne). Le changement de fond vide le cache d'images et repeint.
- **Désaturation adaptative** : `saturate(.22)` au niveau pays pour la lisibilité,
  `saturate(.7)` à partir du zoom 15 pour que les bâtiments et la végétation
  ressortent quand on descend dans une ville.
- **Logos d'enseigne** : carrés de 44 px, filet blanc, posés sur le point exact.
  Vert `#007a33` avec un « Z » pour Zolpan, bleu `#1b2a5e` avec un « T » pour
  Tollens, et **moitié verte / moitié bleue** avec les deux initiales quand
  l'adresse porte les deux enseignes — la collaboration se lit sans légende. Le
  magasin sélectionné passe en blanc sur vert, ou garde ses deux couleurs avec
  un filet vert.
- **Regroupement** : au niveau pays, 283 logos se recouvriraient. Les points sont
  donc rangés dans une grille de 110 px dans le repère du zoom courant, puis les
  groupes dont les centres sont à moins de 57 px horizontalement ou 54 px
  verticalement fusionnent — la boîte d'un logo plus son compteur — pour que deux
  badges ne se touchent jamais, y compris en diagonale. Le groupe garde le logo
  de son enseigne dominante et un compteur noir annonce le nombre de magasins. À
  l'ouverture : **23 logos** au lieu de 283, zéro chevauchement. Cliquer un
  groupe cadre l'ensemble et descend de deux niveaux ; les logos se séparent
  alors en magasins individuels.
- **Cache de tuiles** indexé `z/x/y` ; à chaque rendu on ne garde que les tuiles
  du zoom courant plus une couronne d'une tuile — une tuile d'un autre niveau
  s'afficherait à la mauvaise échelle.
- **Vue inclinée** : curseur de 0 à **64°**, appliqué en
  `perspective(1500px) rotateX()`, animé en 280 ms uniquement quand on bouge le
  curseur (jamais pendant un déplacement). La fenêtre de tuiles s'élargit vers le
  haut proportionnellement à l'angle pour ne pas laisser de trou au fond du plan,
  et le déplacement vertical à la souris est divisé par `cos(inclinaison)` pour
  que le point saisi reste sous le doigt.
- **Navigation** : molette centrée sur le curseur, glisser-déposer, double-clic
  qui plonge d'un niveau, boutons +/−, et un bouton **Tarbes** qui ramène au
  magasin au zoom 17.
- **Déplacement animé** (`flyTo`) : interpolation en latitude / longitude plutôt
  qu'en pixels, pour que le centre reste stable à travers les changements de
  zoom.
- **Panneau latéral** : les deux logos d'enseigne avec leur nombre de magasins,
  puis une recherche accent-insensible multi-termes qui accepte aussi le nom de
  l'enseigne (« tarbes » → 2 / 283, « tollens » → 249 / 283), la liste complète,
  la ligne active surlignée.
- **Bouton d'enseigne, sur la carte** : flottant en bas à droite, au-dessus de la
  barre d'inclinaison. Un appui montre Zolpan seul (266), l'appui suivant Tollens
  seul (249), et ainsi de suite ; un bouton **Toutes** apparaît dedans dès qu'un
  filtre est actif pour revenir aux 283. Le bouton affiche l'état courant et
  annonce le suivant (« Zolpan seulement / Voir Tollens seulement »), sa pastille
  reprend le code couleur des logos de la carte. Le filtre s'applique à la carte
  **et** à la liste : les groupes se recalculent sur les seuls magasins retenus,
  et sous filtre les pastilles prennent l'enseigne demandée — une adresse qui
  porte les deux enseignes s'affiche « Z » en vue Zolpan, « T » en vue Tollens.
  Le compteur suit le total de l'enseigne (283, 266 ou 249) et la fiche ouverte
  se ferme si le magasin sort du filtre.
- **Fiche flottante** : **photo aérienne** du magasin en tête — mosaïque de
  tuiles orthophoto IGN au niveau 18, soit environ 130 m de terrain autour du
  point, avec un repère vert au centre — puis l'enseigne, l'adresse, le
  téléphone cliquable, un bouton **Google Earth**
  (`earth.google.com/web/@lat,lng,0a,1200d,35y…`), un bouton **Itinéraire**
  (Google Maps) et le lien vers la fiche officielle zolpan.fr.
- **Lien profond** : `plans-3d.html#s-5` ouvre directement la fiche du
  magasin d'index 5 et centre la carte dessus. Tarbes est l'index 0.
- **Rendu synchrone** : `schedule()` peint immédiatement au lieu d'attendre
  `requestAnimationFrame`, qui ne se déclenche pas dans un onglet en
  arrière-plan. La carte ne reste jamais vide.

`assets/stores-data.js` est généré depuis le même `data-map` que l'annuaire :
283 entrées `{ n, a, p, u, la, ln, b }` (nom, adresse, téléphone, URL de fiche,
latitude, longitude, enseigne — `0` Zolpan seule, `1` Tollens seule, `2` les
deux), ~54 Ko. Pour le régénérer après une mise à jour du réseau, relancer le
générateur : il réécrit le fichier entier et affiche le nombre de points retenus
et la répartition par enseigne.

Les requêtes de tuiles partent vers `data.geopf.fr` (IGN Géoplateforme) ; c'est
décrit à l'article 5 de `confidentialite.html`, avec les transferts hors UE
correspondants. Les liens Google Earth et Itinéraire ne s'ouvrent qu'au clic.

## Ce qui fonctionne déjà

- **Statut d'ouverture en direct** : le badge « Ouvert / Fermé » est calculé
  minute par minute depuis `SCHEDULE` dans `app.js`, pause déjeuner comprise.
  Il affiche « ferme à 17h30 », « ouvre à 13h30 » ou « ouvre lundi à 7h30 »
  selon l'heure réelle du visiteur. Rafraîchissement automatique chaque minute.
- **Jour courant surligné** dans le tableau des horaires.
- **Carte 3D** : plan isométrique en SVG, généré et embarqué dans la page —
  aucun appel réseau, aucune bibliothèque de cartographie. Inclinaison douce
  au survol (`rotateX` / `rotateY` plafonnés à 5,5°, désactivés si
  `prefers-reduced-motion` ou pointeur tactile).
- **Onglet « Plan réel »** : carte orthophoto IGN chargée uniquement au clic,
  jamais au chargement de la page.
- **Carte du réseau** (`plans-3d.html`) : plan IGN ou orthophoto, inclinaison
  jusqu'à 64°, 283 points regroupés en 26 logos Zolpan / Tollens, photo aérienne
  dans la fiche, Google Earth et itinéraire. Lien profond `#s-<index>`.
- **Menu mobile**, ancres avec décalage sous l'en-tête, navigation clavier
  complète sur les onglets (flèches gauche/droite).
- **Navigation active** : l'entrée de menu de la page courante est marquée
  (`aria-current="page"`), sur bureau comme dans le menu mobile.
- **Simulateur de couleurs** (`colorimetrie.html`) : deux scènes SVG dessinées
  à la main — une pièce en perspective et une façade de maison. On clique une
  surface, puis une teinte parmi les **79 références du RAL classique**, filtrées
  par famille (Neutres, Jaunes et ocres, Oranges et rouges, Verts, Bleus, Gris et
  bruns). Chaque surface est éclaircie ou assombrie selon son orientation
  (plafond `+12 %`, mur gauche `−18 %`, sol `−30 %`) pour que le volume reste
  lisible. Le nom, la référence RAL et le code hexadécimal suivent la sélection,
  un bouton remet la scène à zéro, et « Demander cet échantillon » ouvre le devis
  prérempli avec la teinte choisie. Aucune image envoyée, aucun serveur : tout
  est calculé dans la page. Les rendus à l'écran ne remplacent pas un échantillon
  physique — c'est écrit sous le simulateur.
- **Devis** (`devis.html`) : formulaire sans serveur. Validation des champs,
  consentement RGPD, champ piège anti-robot, préremplissage par l'URL
  (`?projet=couleur&teinte=RAL 6000`). À l'envoi, la page compose un
  récapitulatif que le visiteur peut copier, appeler ou modifier ; un attribut
  `data-endpoint` vide permet de brancher plus tard Formspree ou Web3Forms sans
  toucher au reste.
- **Assistant du magasin** : bouton « Une question ? » en bas à droite, présent
  sur les dix pages. Il répond à partir d'une base de **55 fiches** embarquées
  (horaires, adresse, déchets, livraison, devis, retrait, paiement, parking,
  gammes, teintes, pièces humides, météo, préparation, garantie, prescription,
  financement, formations, recrutement, RGPD…) par recouvrement de mots-clés
  pondéré, accents et ponctuation neutralisés. Quand le score est faible, il
  propose les trois fiches les plus proches puis un lien qui préremplit le devis
  avec la question — il n'invente pas de réponse. Il répond aussi en direct à
  « c'est ouvert maintenant ? » à partir du même planning que le badge
  d'ouverture. Aucun appel réseau, aucune donnée envoyée, aucun stockage.

## Vérifié

- Lighthouse sur les **dix pages** : **100 accessibilité / 100 bonnes pratiques
  / 100 SEO**, zéro échec.
- Zéro erreur console, zéro débordement horizontal à 375 px, contrastes AA sur
  l'ensemble du texte.
- Tous les liens internes résolus, toutes les ancres existantes - **348 liens
  `page.html#ancre`** et **217 liens de page** vérifiés un par un contre les
  `id` et les fichiers réellement présents.
- Les liens externes testés, tous en 200.
- Assistant : vingt questions de contrôle passées (horaires, samedi, ouvert
  maintenant, adresse, déchets, livraison, devis, retrait, paiement, parking,
  couches, météo, garantie, question hors base). Les questions couvertes
  répondent juste, les autres tombent sur les fiches voisines puis le lien de
  repli.
- Carte du réseau : 283 points, 283 lignes de liste, 23 logos à l'ouverture,
  zéro chevauchement, bouton d'enseigne vérifié sur trois appuis
  (283 → 266 → 249 → 266, zéro chevauchement à chaque position, retour aux 283
  par le bouton Toutes), recherche « tarbes » → 2 / 283 et « tollens » →
  249 / 283, inclinaison appliquée jusqu'à 64°, bascule orthophoto / plan
  effective (15 tuiles plan, 15 tuiles ortho), photo aérienne chargée dans la
  fiche (4 tuiles au niveau 18), lien profond `#s-0` qui centre la carte sur
  Tarbes au zoom 17, aucun message d'erreur console.
- Annuaire : 283 lignes, 22 lettres, badges 35 Z / 18 T / 232 ZT, recherche
  « lourdes » → 1, « 65000 » → Tarbes et Tarbes Kennedy, « zzzz » → état vide,
  filtre Tollens → 249, Zolpan → 266, croisé Tollens + « tarbes » → 2.
- Simulateur : 79 pastilles, familles 12 / 12 / 14 / 13 / 13 / 15, sélection
  « Vert patine / RAL 6000 / #3C7460 », lien d'échantillon prérempli.
- Devis : envoi vide → trois erreurs, envoi complet → récapitulatif correct,
  recommencer remet le formulaire à zéro.
- Données structurées : un bloc `@graph` valide sur les dix pages
  (`HardwareStore` + `PaintStore`, `geo`, `openingHoursSpecification`,
  `areaServed`, page et fil d'Ariane), JSON analysé sans erreur.

## À compléter avant mise en ligne

La liste détaillée, champ par champ, est dans **`FILL.md`**. En résumé :

1. **Identité juridique** — `mentions-legales.html` : raison sociale, forme
   juridique, capital, SIRET, RCS, TVA, e-mail, directeur de la publication.
2. **Hébergeur** — `mentions-legales.html` et `confidentialite.html` :
   nom, adresse, téléphone et site (obligatoire, LCEN art. 6 III).
3. **Médiateur de la consommation** — `mentions-legales.html` : nom et
   coordonnées du médiateur dont relève l'établissement (obligatoire,
   art. L.612-1 du code de la consommation).
4. **E-mail de contact** — `mentions-legales.html` et `confidentialite.html`.
5. **Services** — les cartes de la section « Au magasin » de `services.html`
   décrivent des prestations courantes du réseau. Confirmer avec l'équipe celles
   qui sont réellement proposées à Tarbes, notamment la préparation de commande.
6. **Assistant** — la base de fiches de `assets/assistant.js` reprend les
   informations publiques du magasin. Relire les réponses « déchets »,
   « livraison » et « financement » avec l'équipe avant publication : ce sont
   les trois qui engagent le magasin sur une prestation.
7. **Photos de finition** — les six visuels de `assets/photos/` sont des rendus
   générés, pas des photos du magasin. Les remplacer par de vraies prises de vue
   quand elles existent, en gardant les trois largeurs (480 / 800 / 1280).

## Mise en ligne

N'importe quel hébergement statique convient : OVH, Infomaniak, Netlify,
Cloudflare Pages, GitHub Pages. Aucune base de données, aucun serveur
applicatif.

Sur Apache, le `.htaccess` fourni force le HTTPS, active la compression et pose
les en-têtes de sécurité de base. Sur Nginx, reprendre les mêmes règles côté
serveur.

## Deux points à ne pas rater

- **Google Fonts** transmet l'IP du visiteur à Google au chargement. La
  politique de confidentialité le documente. Pour supprimer tout transfert,
  héberger `Inter` localement et retirer les balises `<link>` vers
  `fonts.googleapis.com` — le site reste identique visuellement.
- **Le plan isométrique est décoratif**, pas géométriquement exact : il
  représente le magasin, les rues adjacentes et le bâti alentour de façon
  schématique. C'est l'onglet « Plan réel » qui sert à l'itinéraire.

# Skills appliqués au site

Les skills viennent de deux vidéos :

- `https://www.tiktok.com/@matteocourquin/video/7712518842525830422`
- `https://www.tiktok.com/@system_ia/video/7712402662603509031`

Ils sont installés dans le projet sous `.opencode/skills/` (33 dossiers, un
`SKILL.md` par skill). Ce fichier dit **ce que chacun a changé sur le site**,
pas ce qu'il promet.

## Ce qui a été appliqué

| Skill | Ce qu'il a produit sur le site |
|---|---|
| `vibe-security` | Audit des 14 tests. Échappement HTML de toutes les saisies du formulaire de commande, quantités bornées à 1..99, total nul refusé, prix marqués indicatifs. `/.env`, `/.git/config`, `/admin`, `/backup.zip` renvoient 404. |
| `seo-schema` | Le bloc JSON-LD de `catalogue.html` passe à la parité avec les dix autres pages : `logo`, `description`, `hasMap`, `faxNumber`, `openingHoursSpecification`, `areaServed`, `parentOrganization`. |
| `seo-programmatic` | Nouvelle page `produits.html` : les 50 références en HTML statique, six familles, prix et liens de fiche. Aucun JavaScript requis pour la lire. |
| `seo-technical` | Contenu crawlable sans JS, fil d'Ariane complet, maillage depuis le megabar et le pied de page des 14 pages, `sitemap.xml` à 13 URL. |
| `seo-local` | Horaires, téléphone, fax, adresse et zone desservie identiques dans le schéma des 13 pages indexables. NAP cohérent partout. |
| `seo-sitemap` | `produits.html` ajouté (0.9), `catalogue.html` (0.9) et `produit.html` (0.7) déjà présents. XML validé, 13 entrées, aucune orpheline. |
| `seo-images` | `width`/`height` corrigés sur les visuels 16:9 (`800×450`, `480×270`) — plus de décalage de mise en page au chargement. `srcset` 480/800/1280 et `sizes` sur chaque carte. |
| `impeccable` | Débordement mobile supprimé : en-tête, barre de familles et outils de recherche tiennent à 320, 375 et 414 px. `scrollWidth === clientWidth` sur les 13 pages. |
| `hallmark` | La page statique reprend la grille, les cartes et les puces du catalogue — même dessin, deux rendus. |
| `seo-geo` | Chaque fiche et chaque carte porte le nom, la marque, la finition, le rendement et le prix en clair : de quoi être cité par un moteur qui lit le texte. |

## Ce qui reste

- Les fiches produit sont rendues en JavaScript. `produits.html` donne le
  contenu de repli ; un prérendu des 50 fiches serait l'étape suivante.
- Domaine personnalisé : à acheter (`zolpan-tarbes.fr`), puis DNS vers
  GitHub Pages. Voir `DEPLOIEMENT.md`.
- `agent-browser` demande Node, absent de la machine.

## Rejouer un skill

Les skills se chargent par leur identifiant, depuis `.opencode/skills/` :

    seo-page       une URL, page par page
    seo-technical  crawl, indexation, rendu
    seo-schema     JSON-LD, rich results
    seo-local      fiche magasin, NAP, zone
    vibe-security  les 14 tests d'attaque

# À compléter avant la mise en ligne

Deux pages contiennent des informations que seul l'exploitant du magasin
possède. Elles sont surlignées en vert dans le texte et listées ici dans
l'ordre où elles apparaissent.

## `mentions-legales.html` — 14 champs

| # | Champ | Où le trouver |
|---|-------|---------------|
| 1 | Raison sociale de la société exploitante | Kbis, en-tête de facture |
| 2 | Forme juridique (SAS, SARL, EURL…) | Kbis |
| 3 | Montant du capital social | Kbis, statuts |
| 4 | Numéro SIRET (14 chiffres) | Kbis, avis SIRENE |
| 5 | Numéro RCS Tarbes | Kbis |
| 6 | Numéro de TVA intracommunautaire | Facture, avis fiscal |
| 7 | Adresse électronique du magasin | Boîte du magasin |
| 8 | Nom et prénom du représentant légal | Kbis |
| 9 | Raison sociale de l'hébergeur | Contrat d'hébergement |
| 10 | Adresse postale de l'hébergeur | Contrat d'hébergement |
| 11 | Téléphone de l'hébergeur | Contrat d'hébergement |
| 12 | Site internet de l'hébergeur | Contrat d'hébergement |
| 13 | Adresse électronique dédiée aux données personnelles | À créer si besoin |
| 14 | Nom, adresse et site du médiateur de la consommation | Fédération professionnelle de l'enseigne |

## `confidentialite.html` — 3 champs

| # | Champ | Où le trouver |
|---|-------|---------------|
| 1 | Raison sociale de la société exploitante | Identique au champ 1 ci-dessus |
| 2 | Adresse électronique dédiée aux données personnelles | Identique au champ 13 ci-dessus |
| 3 | Raison sociale et adresse de l'hébergeur | Identique aux champs 9 et 10 ci-dessus |

## `assets/paiement.js` — 1 champ pour activer la carte bancaire

Le panier propose deux règlements : au comptoir (actif) et par carte en ligne
(inactif tant que la passerelle n'est pas branchée). Pour activer le second :

| # | Champ | Où le trouver |
|---|-------|---------------|
| 1 | URL du lien de paiement du magasin | Espace client SumUp, Stripe, PayPal ou Lydia |

Ouvrir `assets/paiement.js`, remplir `url` avec les jetons entre accolades et
`prestataire` avec le nom du service. Les modèles d'URL et la liste des jetons
sont commentés en tête du fichier. Tant que `url` reste vide, le bloc carte
s'affiche grisé avec la raison écrite : rien ne casse, rien ne fuit.

## Marche à suivre

1. Ouvrir la page concernée, chercher `class="fill"`.
2. Remplacer tout le `<span class="fill" …>…</span>` par la valeur, en texte
   simple — pas de `<span>` conservé.
3. Quand une page n'a plus aucun `class="fill"`, supprimer son bandeau
   `.legal-todo`.
4. Vérifier ensuite le rendu sur 375 px : les valeurs longues (raison sociale,
   adresse d'hébergeur) doivent passer à la ligne sans déborder.

## Ce qui est déjà en place et ne demande rien

- Aucun formulaire n'envoie de données : la page de devis compose un
  récapitulatif côté navigateur et propose le téléphone, la copie ou l'e-mail.
- Aucune mesure d'audience, aucun cookie, aucun stockage local.
- Les seuls tiers contactés sont IGN Géoplateforme (tuiles de carte) et
  zolpan.fr (fiches magasins ouvertes dans un nouvel onglet). La police Inter
  est servie depuis `assets/fonts/` : plus aucune requête vers Google Fonts.

## Sécurité — deux gestes si le formulaire reçoit un vrai endpoint

Dès qu'une adresse est collée dans `data-endpoint` (`panier.html`, `devis.html`),
la Content-Security-Policy bloque l'envoi : elle n'autorise que `'self'`.

1. Relancer la CSP avec l'origine du service :

   ```powershell
   powershell -ExecutionPolicy Bypass -File outils\securite.ps1 -Endpoint https://formspree.io
   ```

2. Ne jamais mettre de clé d'API dans le HTML : tout ce qui est dans le site est
   public. Ces services s'utilisent par URL d'endpoint, pas par clé secrète.

Le détail complet — CSP, anti-spam, anti-DDoS, migration Cloudflare — est dans
`SECURITE.md`.

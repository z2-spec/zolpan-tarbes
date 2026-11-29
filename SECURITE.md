# Sécurité du site Zolpan Tarbes

Ce document décrit ce qui protège le site, ce qui ne le protège pas, et la
marche à suivre pour ajouter une vraie protection anti-DDoS le jour où le
domaine propre est acheté.

---

## 1. Ce qu'est ce site

Un site **statique** : 14 pages HTML, du CSS, du JavaScript, des images. Aucun
serveur applicatif, aucune base de données, aucun compte utilisateur, aucun
cookie, aucune session.

Conséquence directe : **il n'y a rien à pirater au sens classique.** Pas de
requête SQL à injecter, pas de session à voler, pas de fichier à téléverser,
pas de panneau d'administration. Les seules surfaces réelles sont :

| Surface | Où | Risque réel |
|---|---|---|
| Le navigateur du visiteur | tout le JS | XSS par injection dans le DOM |
| Le panier | `localStorage` | falsification des prix côté client |
| Les formulaires | `panier.html`, `devis.html` | spam, robots |
| Le dépôt GitHub | `z2-spec/zolpan-tarbes` | prise de contrôle du compte |
| La disponibilité | GitHub Pages | déni de service |

---

## 2. Ce qui est déjà en place

### 2.1 Content-Security-Policy stricte

Posée en `<meta http-equiv>` sur les 14 pages par `outils/securite.ps1`.

```
default-src 'self'
script-src  'self' 'sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U='
style-src   'self' 'unsafe-inline'
font-src    'self' data:
img-src     'self' data: https://data.geopf.fr
connect-src 'self'
frame-src   'none'
form-action 'self'
object-src  'none'
base-uri    'self'
```

Ce que ça bloque concrètement :

- **Aucun script tiers ne peut s'exécuter.** Pas de `<script src="https://…">`
  ajouté par un injection, pas de balise injectée qui appelle un domaine
  inconnu. Le seul script inline autorisé est identifié par son empreinte
  SHA-256.
- **Aucune donnée ne peut sortir.** `connect-src 'self'` interdit `fetch`,
  `XMLHttpRequest` et `sendBeacon` vers un autre domaine. Une XSS qui
  chercherait à exfiltrer le contenu du formulaire vers un serveur attaquant
  est bloquée avant la requête.
- **Aucune iframe.** `frame-src 'none'` et `object-src 'none'` : pas de
  clickjacking par cadre, pas de plugin.
- **Les formulaires ne peuvent poster qu'ici.** `form-action 'self'` empêche de
  détourner un formulaire vers un domaine externe.
- **Pas de `<base>` détournée.** `base-uri 'self'`.

**Le piège à connaître :** l'empreinte SHA-256 correspond à la ligne exacte
`<script>document.documentElement.classList.add("js")</script>`. Si cette ligne
change d'un seul caractère, la CSP bloque le script et le site perd son état
« js » — les animations d'apparition ne se déclenchent plus. Après toute
modification de cette ligne, relancer `outils/securite.ps1` ne suffit pas : il
faut recalculer l'empreinte (voir § 7).

### 2.2 Referrer-Policy

`strict-origin-when-cross-origin` : quand un visiteur clique vers zolpan.fr ou
Tollens, seul le domaine est transmis, jamais l'URL complète. Aucun paramètre,
aucune recherche, aucun chemin de panier ne fuit vers un tiers.

### 2.3 Aucune dépendance tierce exécutable

La police Inter est hébergée dans `assets/fonts/` (deux fichiers variables de
130 Ko au total). Il n'y a plus une seule requête vers `fonts.googleapis.com`
ou `fonts.gstatic.com` : le seul domaine externe contacté par le site est
`data.geopf.fr`, pour les tuiles de la carte. Rien d'autre ne peut charger du
code, du style ou une police dans la page.

### 2.3 En-têtes réels, prêts pour la migration

Le fichier `_headers` contient la version complète : HSTS, `frame-ancestors
'none'`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`,
`Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`. GitHub Pages ne
lit pas ce fichier — il prend effet automatiquement sur Cloudflare Pages ou
Netlify.

### 2.4 Formulaires durcis

Les deux formulaires (`panier.html`, `devis.html`) portent :

- **Un pot de miel** — champ `_hp`, hors écran, hors ordre de tabulation,
  invisible pour un humain, rempli par les robots. Rempli ⇒ la demande est
  jetée sans explication.
- **Un piège temporel** — une soumission en moins de 2,5 s après le chargement
  est refusée : aucun humain ne saisit un nom, un téléphone et une case
  d'accord aussi vite.
- **Des plafonds de longueur** — nom 80, téléphone 15 chiffres, e-mail 120,
  message 600 (panier) / 2 000 (devis). Un champ surdimensionné est refusé, pas
  tronqué.
- **Un verrou de soumission** — deux clics rapides ne produisent pas deux
  demandes.
- **Un échappement systématique** — tout ce qui vient du formulaire traverse
  `esc()` avant d'entrer dans un `innerHTML`. Le nom saisi n'est jamais du HTML.

### 2.5 Panier non autoritaire

Le panier vit dans `localStorage` (`zolpan-panier-v1`). Un visiteur peut le
modifier : il peut s'offrir des prix bas.

Ce n'est pas une faille, c'est le modèle. **Aucun prix n'est débité par le
site.** La demande de retrait est relue au comptoir, les prix sont ceux du
catalogue, et la remise professionnelle est appliquée sur place. Le total
affiché est indicatif — c'est écrit sur la page panier et dans le récapitulatif.
Le contrôle réel, c'est l'humain derrière le comptoir.

### 2.6 Liens sortants

356 liens `target="_blank"`, 356 portent `rel="noopener"`. Aucun `javascript:`,
aucun gestionnaire `onclick=` inline, aucun `eval`, aucun `document.write`.

### 2.7 `security.txt`

Publié à `/.well-known/security.txt` : canal de signalement, date d'expiration,
langue. Norme RFC 9116.

---

## 3. Le DDoS — la vérité, sans emballage

### 3.1 Aujourd'hui : GitHub absorbe

GitHub Pages est servi par un CDN mondial avec mitigation DDoS au niveau du
réseau. Une attaque volumétrique contre `z2-spec.github.io` est absorbée par
GitHub, pas par vous. Vous ne pouvez rien faire de plus, et vous n'avez rien à
faire.

Les limites réelles sont des limites d'usage, pas de sécurité :

- 100 Go de bande passante par mois (large : le site complet pèse ~1 Mo)
- 10 builds par heure
- 1 Go de dépôt

En cas d'abus, GitHub limite ou suspend le site. C'est le seul scénario
gênant : un attaquant qui ne cherche pas à saturer mais à faire suspendre.
Impossible à contrer depuis le site lui-même.

### 3.2 Demain : votre propre bouclier

**On ne peut pas mettre Cloudflare devant `*.github.io`** — vous ne possédez
pas le domaine `github.io`, donc vous ne contrôlez pas son DNS. La protection
propre devient possible **le jour où `zolpan-tarbes.fr` existe** :

1. Acheter le domaine (OVH, Gandi, Cloudflare Registrar — ~10 €/an).
2. Créer un compte Cloudflare gratuit, ajouter le domaine, récupérer les deux
   serveurs de noms et les déclarer chez le registrar.
3. Dans Cloudflare → DNS, créer les enregistrements **en mode proxifié**
   (nuage orange) :

   | Type | Nom | Valeur |
   |---|---|---|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `z2-spec.github.io` |

4. SSL/TLS → mode **Full (strict)**. GitHub émet un certificat Let's Encrypt
   pour le domaine une fois le DNS en place ; attendre qu'il soit actif avant
   de passer en Full strict, sinon erreur 526.
5. **Security → WAF** : activer les règles gérées Cloudflare (incluses dans le
   plan gratuit).
6. **Security → Bots** : activer *Bot Fight Mode*.
7. **Security → WAF → Rate limiting rules** — une règle suffit, le plan gratuit
   en autorise une :

   | Champ | Valeur |
   |---|---|
   | Expression | `(http.request.uri.path contains "/")` |
   | Caractéristique | IP du visiteur |
   | Seuil | 100 requêtes |
   | Période | 10 secondes |
   | Action | Block, 10 minutes |

   100 requêtes en 10 s laissent passer un visiteur normal (une page charge
   ~30 fichiers) et coupent un script qui martèle.
8. **Caching → Cache Rules** : mettre en cache `/assets/*` avec un TTL long.
   Moins de requêtes atteignent GitHub, donc moins de bande passante consommée.

Résultat : le trafic passe par le réseau Cloudflare (300+ villes), l'attaque est
filtrée avant d'atteindre GitHub, et votre quota de 100 Go ne bouge plus.

### 3.3 Ce qu'un DDoS ne peut pas casser ici

Le site est statique et sans état. Même sous forte charge, il n'y a pas de
session à saturer, pas de connexion à épuiser, pas de panier serveur à corrompre.
Le pire cas est une indisponibilité temporaire, jamais une fuite de données.

---

## 4. Ce qui reste ouvert, et pourquoi

| Sujet | État | Raison |
|---|---|---|
| `frame-ancestors` | absent sur GitHub Pages | un `<meta>` ne peut pas le porter ; présent dans `_headers` |
| HSTS | absent sur GitHub Pages | idem ; GitHub sert déjà tout en HTTPS forcé |
| `X-Content-Type-Options` | absent sur GitHub Pages | en-tête uniquement ; présent dans `_headers` |
| Paiement en ligne | inactif | pas de passerelle branchée ; l'option est grisée avec la raison écrite |
| Formulaires | aucun envoi | `data-endpoint=""` : rien ne part, la page prépare un e-mail et un numéro à copier |
| Images produit | rendus générés | à remplacer par de vraies photos |

---

## 5. Ce qu'il faut faire si le formulaire reçoit un vrai endpoint

Dès que `data-endpoint` est renseigné dans `panier.html` ou `devis.html` :

1. Relancer la CSP avec l'origine du service :

   ```powershell
   powershell -ExecutionPolicy Bypass -File outils\securite.ps1 -Endpoint https://formspree.io
   ```

2. Vérifier que le service applique sa propre limite de débit.
3. Ne jamais mettre la clé d'API du service dans le HTML : elle serait publique.
   Ces services fonctionnent par URL d'endpoint, pas par clé secrète — c'est
   pour ça qu'ils sont acceptables ici, et c'est aussi pourquoi le pot de miel
   compte.

---

## 6. Vérifier que tout tient

```powershell
# 1. La CSP est bien sur les 14 pages
Select-String -Path *.html -Pattern 'Content-Security-Policy' | Measure-Object

# 2. Aucune violation dans la console
#    Ouvrir chaque page, onglet Console : zéro message "Refused to load"

# 3. Le site répond
Invoke-WebRequest https://z2-spec.github.io/zolpan-tarbes/ -UseBasicParsing

# 4. security.txt est servi
Invoke-WebRequest https://z2-spec.github.io/zolpan-tarbes/.well-known/security.txt -UseBasicParsing
```

---

## 7. Recalculer l'empreinte du script inline

Si la ligne `<script>document.documentElement.classList.add("js")</script>`
change, l'empreinte change. Pour la recalculer :

```powershell
$txt = 'document.documentElement.classList.add("js")'
$bytes = [Text.Encoding]::UTF8.GetBytes($txt)
$sha = [Security.Cryptography.SHA256]::Create()
"sha256-" + [Convert]::ToBase64String($sha.ComputeHash($bytes))
```

Reporter le résultat dans `$HASH` de `outils/securite.ps1`, puis relancer le
script. Mettre aussi à jour `_headers`.

---

## 8. Le dépôt GitHub

Le point faible réel n'est pas le site, c'est le compte qui le publie. Une fois
pour toutes :

- mot de passe unique et long sur le compte GitHub
- **2FA activée** (obligatoire pour tout compte qui publie)
- Git Credential Manager stocke le jeton dans le gestionnaire d'identifiants
  Windows — ne jamais coller un jeton dans un fichier du dépôt
- aucune clé, aucun `.env`, aucun secret dans l'arborescence : le site est
  public par construction, tout ce qui est dedans est lisible

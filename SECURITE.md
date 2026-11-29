# Sécurité du site Zolpan Tarbes

Inventaire de ce qui protège le site, de ce qui ne le protège pas, et des
gestes à faire pour vérifier que rien n'a bougé.

Le mode d'emploi anti-DDoS pas à pas est dans **`SECURITE-CLOUDFLARE.md`**.
Ce document-ci décrit l'état du code.

---

## 1. Ce qu'est ce site

Un site **statique** : 15 pages HTML, du CSS, du JavaScript, des images, une
police. Aucun serveur applicatif, aucune base de données, aucun compte, aucun
cookie, aucune session, aucun paiement traité sur place.

Conséquence directe : **il n'y a presque rien à pirater au sens classique.**
Pas de requête SQL à injecter, pas de session à voler, pas de fichier à
téléverser, pas de panneau d'administration. Les seules surfaces réelles :

| Surface | Où | Risque réel |
|---|---|---|
| Le navigateur du visiteur | tout le JS | XSS par injection dans le DOM |
| Le panier | `localStorage` | falsification des prix côté client |
| Les formulaires | `panier.html`, `devis.html` | spam, robots |
| Le dépôt GitHub | `z2-spec/zolpan-tarbes` | prise de contrôle du compte |
| La disponibilité | GitHub Pages | déni de service |

---

## 2. Ce qui est en place

### 2.1 Content-Security-Policy stricte

Posée en `<meta http-equiv>` sur les 15 pages par `outils/securite.ps1`, et en
vrai en-tête HTTP dans `_headers` pour Cloudflare Pages / Netlify.

```
default-src 'self'
base-uri 'self'
object-src 'none'
script-src 'self' 'sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U='
style-src 'self' 'unsafe-inline'
font-src 'self' data:
img-src 'self' data: https://data.geopf.fr
connect-src 'self'
media-src 'self'
worker-src 'none'
frame-src 'none'
frame-ancestors 'none'
form-action 'self'
manifest-src 'self'
upgrade-insecure-requests
```

Ce que ça bloque concrètement :

- **Aucun script tiers ne peut s'exécuter.** Pas de `<script src="https://…">`
  ajouté, pas de script injecté par une faille : le navigateur refuse.
- **Aucun formulaire ne poste ailleurs** (`form-action 'self'`).
- **Aucune iframe** (`frame-src 'none'`, `frame-ancestors 'none'`) : le site ne
  peut pas être encadré dans une page tierce, donc pas de clickjacking.
- **Aucun plugin, aucun objet** (`object-src 'none'`).
- **Aucune balise `<base>` détournée** (`base-uri 'self'`).
- **Aucun worker** (`worker-src 'none'`).
- **Une seule origine externe** : `data.geopf.fr`, pour les tuiles de la carte.
  Toute autre requête sortante est refusée.

`frame-ancestors` et `upgrade-insecure-requests` sont ignorés dans un `<meta>`
mais présents pour que la comparaison avec `_headers` reste directive pour
directive — c'est ce que contrôle `outils/verifier-securite.ps1`.

### 2.2 Referrer-Policy

`strict-origin-when-cross-origin`, en `<meta>` et en en-tête. Un lien sortant
vers zolpan.fr ou la CNIL transmet l'origine, jamais le chemin complet.

### 2.3 Aucune dépendance tierce exécutable

| Avant | Maintenant |
|---|---|
| Google Fonts (2 requêtes sortantes) | police Inter auto-hébergée, 130 Ko |
| Aucun autre tiers | toujours aucun |

Le site ne contacte qu'un seul hôte externe, pour la carte : `data.geopf.fr`
(IGN Géoplateforme, sans clé, sans cookie, sans traceur).

### 2.4 En-têtes réels — `_headers`

GitHub Pages ignore ce fichier. Cloudflare Pages et Netlify l'appliquent tel
quel. Il porte ce qu'un `<meta>` ne peut pas porter :

| En-tête | Valeur |
|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Frame-Options` | `DENY` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `X-Permitted-Cross-Domain-Policies` | `none` |
| `X-DNS-Prefetch-Control` | `off` |
| `X-Download-Options` | `noopen` |
| `Permissions-Policy` | 25 API navigateur coupées |
| `X-Robots-Tag` | `noindex` sur les notes de travail |

Plus les règles de cache : documents jamais mis en cache, assets 5 minutes,
polices et images un an en `immutable`.

### 2.5 Le portier — `functions/_middleware.js`

Cloudflare Pages Function. Elle s'exécute devant chaque requête et refuse,
avant qu'un fichier ne soit lu :

| Refus | Statut |
|---|---|
| Méthode autre que `GET`/`HEAD`/`OPTIONS` | 405 |
| Corps de requête > 32 Ko | 413 |
| Chemin de balayage (`wp-admin`, `.env`, `.git`, `phpmyadmin`, `backup`, `cgi-bin`, `server-status`, `actuator`…) | 404 |
| Extension serveur (`.php`, `.asp`, `.jsp`, `.sql`, `.bak`, `.ps1`…) | 404 |
| `..` ou octet nul dans le chemin | 404 |
| Encodage d'URL invalide | 404 |
| Agent d'attaque (`sqlmap`, `nikto`, `nmap`, `masscan`, `gobuster`, `nuclei`, `curl`, `python-requests`…) | 403 |
| `User-Agent` vide | 403 |
| Plus de 150 requêtes en 60 s par IP | 429 |

Elle repose aussi les en-têtes de sécurité sur chaque réponse, et ne laisse
jamais remonter une trace d'exécution au visiteur.

**Sa limite, écrite dans le fichier :** le compteur de débit vit dans la
mémoire de l'instance. Cloudflare en démarre plusieurs par centre de données
et les recycle. Ce frein arrête une rafale naïve, pas une attaque distribuée.
La vraie limitation se règle dans le tableau de bord (voir
`SECURITE-CLOUDFLARE.md` § 5.4).

### 2.6 `.htaccess` — Apache

Pour le jour où le site tourne sur un mutualisé Apache. Même CSP, même HSTS
(`preload`), même `Permissions-Policy`, `X-Frame-Options: DENY`, compression
deflate et brotli, cache, `Options -Indexes`, refus de tous les fichiers
sensibles (`.htaccess`, `_headers`, `wrangler.toml`, `*.md`, `*.ps1`, `*.zip`),
moteur PHP coupé.

### 2.7 Formulaires durcis

`devis.html` et `panier.html` n'ont **aucun `action`** : rien ne part vers un
serveur. La demande est construite en local puis proposée au visiteur
(impression, copie, e-mail).

S'y ajoutent quatre barrières :

- champ piège invisible `_hp` — un humain ne le remplit jamais ;
- verrou temporel de 2,5 secondes — un robot soumet en millisecondes ;
- plafond de longueur sur chaque champ ;
- verrou de soumission après le premier envoi.

### 2.8 Panier non autoritaire

Le panier vit dans `localStorage` (`zolpan-panier-v1`). Aucune donnée ne
quitte le navigateur. Un visiteur qui falsifie les prix dans son propre
navigateur falsifie un affichage : la commande réelle est vérifiée au comptoir,
sur le tarif du jour. La demande de retrait n'est pas un contrat.

### 2.9 Liens sortants

356 liens `target="_blank"`, tous avec `rel="noopener"` ou `rel="noreferrer"`.
Aucune page tierce ne peut manipuler l'onglet d'origine.

### 2.10 `security.txt`

`.well-known/security.txt` (RFC 9116) : où signaler une vulnérabilité, avec
une date d'expiration.

### 2.11 Le garde-fou — `outils/verifier-securite.ps1`

Contrôle à chaque poussée, sans dépendance, sur PowerShell 5.1 et 7 :

- les 7 fichiers de sécurité sont présents ;
- la CSP des 15 pages est identique à celle de `_headers`, directive pour
  directive ;
- la CSP ne contient ni `'unsafe-eval'`, ni `http://`, ni `https://fonts.` ;
- chaque script en ligne a son empreinte `sha256-` dans la CSP ;
- aucun gestionnaire `on*=` en ligne, aucun `href="javascript:"`, aucune iframe ;
- chaque `target="_blank"` porte `noopener` ou `noreferrer` ;
- aucune ressource chargée depuis un hôte non déclaré (les `rel="canonical"`
  sont exemptés : c'est une adresse, pas un téléchargement) ;
- aucun formulaire qui poste ailleurs ;
- aucun `eval()`, `new Function()`, `document.write()` dans le JS livré ;
- `security.txt` porte un `Contact:`.

Sortie : code 0 si tout est conforme, code 1 avec la liste des écarts.
Lancé aussi par GitHub Actions (`.github/workflows/securite.yml`) à chaque
poussée et chaque proposition de modification.

### 2.12 Page 404 dédiée

`404.html` — vraie page, pas de redirection silencieuse vers l'accueil. Un
robot qui balaie des chemins inexistants reçoit un 404 propre et indexable en
`noindex`.

---

## 3. Le DDoS — la vérité

### 3.1 Aujourd'hui : GitHub absorbe ce qu'il peut

GitHub Pages ne propose **aucun** réglage anti-DDoS, aucun WAF, aucune
limitation de débit. Le compte est gratuit, sans engagement de disponibilité.

Si quelqu'un envoie 50 000 requêtes par seconde sur
`z2-spec.github.io/zolpan-tarbes/`, GitHub renvoie des erreurs et il n'y a rien
à régler côté site.

C'est acceptable pour un site vitrine. Ce n'est pas acceptable si le site doit
rester debout coûte que coûte — d'où `SECURITE-CLOUDFLARE.md`.

### 3.2 Ce qu'un DDoS ne peut pas casser ici

Même sous attaque, ces choses restent vraies :

- aucune donnée client n'est exposée — il n'y en a pas ;
- aucun mot de passe n'est stocké — il n'y en a pas ;
- aucune commande n'est perdue — elles vivent dans le navigateur du client ;
- le dépôt GitHub reste intact — l'attaque ne touche que le service de
  publication ;
- le magasin physique continue de répondre au téléphone.

Un DDoS sur ce site coûte de la visibilité, pas des données.

---

## 4. Ce qui reste ouvert, et pourquoi

| Sujet | État | Ce qu'il faudrait |
|---|---|---|
| Paiement par carte | `PASSERELLE.url` vide dans `assets/paiement.js` ; le mode « carte » est grisé avec sa raison écrite | Un compte prestataire (Stripe, Mollie, PayPlug) et son lien de paiement |
| Vrai anti-DDoS | Non actif sur GitHub Pages | Cloudflare Pages + domaine propre |
| En-têtes HTTP réels | `<meta>` seulement sur GitHub Pages | Cloudflare Pages (lit `_headers`) |
| Domaine propre | Non acheté | ~12 €/an + DNS |
| Prérendu des 50 fiches produit | Pages rendues en JS | Génération statique — étape SEO, pas sécurité |
| 2FA sur le compte GitHub | À vérifier côté compte | Settings → Password and authentication |

---

## 5. Si le formulaire reçoit un vrai endpoint

Le jour où `data-endpoint` est renseigné dans `panier.html` ou `devis.html` :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File outils\securite.ps1 -Endpoint https://formspree.io
```

Le script ajoute l'origine à `connect-src` et réécrit les 15 pages. Puis :

1. relancer `outils\verifier-securite.ps1` — il doit rester à zéro écart ;
2. ajouter l'origine dans `_headers` et dans `functions/_middleware.js`
   (constante CSP) ;
3. vérifier en console qu'aucune requête n'est bloquée.

Sans cette étape, l'envoi sera bloqué par la CSP — c'est voulu.

---

## 6. Vérifier que tout tient

```powershell
# Le garde-fou complet
powershell -NoProfile -ExecutionPolicy Bypass -File outils\verifier-securite.ps1

# La CSP est sur les 15 pages
(Select-String -Path *.html -Pattern 'http-equiv="Content-Security-Policy"').Count

# Le site répond
Invoke-WebRequest "https://z2-spec.github.io/zolpan-tarbes/" -UseBasicParsing | Select-Object StatusCode

# security.txt est servi
Invoke-WebRequest "https://z2-spec.github.io/zolpan-tarbes/.well-known/security.txt" -UseBasicParsing | Select-Object StatusCode
```

Et dans le navigateur, sur chaque page : onglet **Console**, zéro message
`Refused to load`, `Refused to execute`, ou `violates the following Content
Security Policy directive`.

---

## 7. Recalculer l'empreinte du script en ligne

Le seul script en ligne du site est, sur les 15 pages :

```html
<script>document.documentElement.classList.add("js")</script>
```

Son empreinte est `sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U=`. Toute
modification de cette ligne casse la CSP et fait échouer le garde-fou.

Pour la recalculer :

```powershell
$script = 'document.documentElement.classList.add("js")'
$sha = [System.Security.Cryptography.SHA256]::Create()
$hash = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($script))
"sha256-" + [Convert]::ToBase64String($hash)
```

Le résultat va dans `$HASH` de `outils/securite.ps1`, dans `_headers`, dans
`functions/_middleware.js` et dans `.htaccess`. Puis relancer
`outils\securite.ps1`.

---

## 8. Le dépôt GitHub

Le vrai risque n'est pas le site, c'est le compte. Un dépôt compromis peut
servir du contenu malveillant à tous les visiteurs et contourner toutes les
protections ci-dessus.

À faire une fois, côté GitHub :

- mot de passe unique, dans un gestionnaire ;
- **2FA obligatoire** — Settings → Password and authentication ;
- clé de sécurité physique ou application TOTP, pas de SMS ;
- aucune clé SSH sans phrase de passe ;
- vérifier **Applications autorisées** et révoquer ce qui n'est plus utilisé ;
- vérifier **Sessions** et fermer ce qui n'est pas reconnu.

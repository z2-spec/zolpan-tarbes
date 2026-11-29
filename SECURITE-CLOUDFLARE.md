# Protéger le site contre le DDoS et les attaques — la marche à suivre

Ce document est le mode d'emploi. Il dit ce qui est déjà en place, ce qui
manque, et comment le poser en une trentaine de minutes.

Tout ce qui est décrit ici se fait **sans code** : ce sont des réglages dans
des tableaux de bord. Le code du site, lui, est déjà prêt — `_headers`,
`functions/_middleware.js`, `_routes.json` et `wrangler.toml` n'attendent que
la publication pour s'activer.

---

## 1. La vérité sur GitHub Pages

GitHub Pages **ne peut pas** protéger d'un DDoS, et ce n'est pas une question
de configuration.

| Ce que GitHub Pages fait | Ce qu'il ne fait pas |
|---|---|
| Sert le site en HTTPS | Lire `_headers` (aucun en-tête personnalisé) |
| Redirige HTTP vers HTTPS | Lire `.htaccess` |
| Fournit un certificat | Limiter le débit par IP |
| Affiche une 404 | Filtrer les robots d'attaque |
| | Bloquer une attaque L7 |
| | Fournir un WAF |
| | Fournir un bouclier DDoS réglable |

Concrètement : si quelqu'un envoie 50 000 requêtes par seconde sur
`z2-spec.github.io/zolpan-tarbes/`, GitHub absorbe ce qu'il peut et renvoie
des erreurs. Il n'y a rien à régler côté site — le compte est gratuit, sans
engagement de disponibilité.

C'est acceptable pour un site vitrine. Ce n'est pas acceptable si le site doit
rester debout coûte que coûte.

**Ce qui est déjà en place sur GitHub Pages :**

- HTTPS forcé (`https_enforced: true`) ;
- CSP en `<meta>` sur les 15 pages — aucun script tiers ne peut s'exécuter ;
- `Referrer-Policy` en `<meta>` ;
- formulaires sans `action` (aucun POST sortant), piège à robot, verrou de
  soumission, plafond de longueur ;
- `security.txt` pour le signalement de vulnérabilité ;
- `robots.txt` ;
- aucun cookie, aucune session, aucune base de données, aucun compte.

---

## 2. Ce qui manque, et où ça se règle

Trois choses ne peuvent pas exister sur GitHub Pages :

1. **Les vrais en-têtes HTTP** — CSP complète, HSTS, `frame-ancestors`,
   `Permissions-Policy`, `COOP`, `CORP`.
2. **Le filtrage des requêtes** — refus des méthodes d'écriture, blocage des
   balayages de chemins, plafond de débit.
3. **Le bouclier DDoS** — absorption, défi navigateur, règles WAF.

Les trois existent chez Cloudflare, gratuitement, pour un site statique. Le
site est déjà écrit pour y tourner : il suffit de le publier.

---

## 3. Publier sur Cloudflare Pages

### 3.1 Créer le compte

1. Aller sur **https://dash.cloudflare.com/sign-up**
2. Adresse e-mail + mot de passe. Aucune carte bancaire n'est demandée pour
   l'offre gratuite.
3. Confirmer l'e-mail.

### 3.2 Connecter le dépôt GitHub

1. Tableau de bord → **Workers & Pages** (menu de gauche)
2. **Create** → onglet **Pages** → **Connect to Git**
3. Autoriser Cloudflare à lire les dépôts GitHub — choisir
   **Only select repositories** et cocher `z2-spec/zolpan-tarbes`
4. **Begin setup**

### 3.3 Renseigner la publication

| Champ | Valeur |
|---|---|
| Project name | `zolpan-tarbes` |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | *(vide)* |
| Build output directory | `/` |

Le site n'a aucune étape de construction : le dossier est déjà le site fini.
Laisser la commande de build vide est volontaire — Cloudflare copie alors les
fichiers tels quels.

**Save and Deploy.** La première publication prend une à deux minutes.
L'adresse attribuée ressemble à :

```
https://zolpan-tarbes.pages.dev
```

C'est déjà mieux que GitHub Pages : `_headers` est lu, `functions/_middleware.js`
s'exécute, les en-têtes de sécurité réels sont envoyés.

### 3.4 Vérifier que ça marche

Ouvrir un terminal et lancer :

```powershell
$r = Invoke-WebRequest -Uri "https://zolpan-tarbes.pages.dev/" -UseBasicParsing
$r.Headers.GetEnumerator() | Where-Object { $_.Key -match 'Content-Security|Strict-Transport|X-Frame|Permissions-Policy|Referrer' } | Format-Table -AutoSize
```

Les cinq en-têtes doivent apparaître. Si `Content-Security-Policy` manque,
c'est que `_headers` n'a pas été copié : vérifier qu'il est bien à la racine
du dépôt (pas dans un sous-dossier).

Tester le portier :

```powershell
# doit répondre 405
Invoke-WebRequest -Uri "https://zolpan-tarbes.pages.dev/" -Method POST -UseBasicParsing

# doit répondre 404
Invoke-WebRequest -Uri "https://zolpan-tarbes.pages.dev/wp-admin/" -UseBasicParsing

# doit répondre 403 (agent d'analyse)
Invoke-WebRequest -Uri "https://zolpan-tarbes.pages.dev/" -UserAgent "sqlmap/1.7" -UseBasicParsing
```

Si les trois répondent comme indiqué, la Function tourne.

---

## 4. Le domaine propre — l'étape qui débloque le vrai DDoS

`*.pages.dev` **est** protégé par Cloudflare, mais les réglages avancés
(WAF, rate limiting, Bot Fight Mode, Under Attack) ne se règlent que sur une
**zone** — c'est-à-dire un domaine dont Cloudflare gère le DNS.

### 4.1 Acheter le domaine

N'importe quel registrar : OVH, Gandi, Namecheap, Porkbun, Cloudflare
Registrar. Compter 10 à 15 € par an pour un `.fr`, 8 à 12 € pour un `.com`.

Le nom logique : `zolpan-tarbes.fr`. Vérifier sa disponibilité avant.

### 4.2 Ajouter le domaine à Cloudflare

1. Tableau de bord → **Add a site**
2. Saisir `zolpan-tarbes.fr`
3. Choisir le plan **Free**
4. Cloudflare affiche deux serveurs de noms, du type :
   ```
   ada.ns.cloudflare.com
   jim.ns.cloudflare.com
   ```
5. Chez le registrar, remplacer les serveurs de noms par ces deux-là
6. Attendre la propagation — de 10 minutes à 24 heures. Cloudflare envoie un
   e-mail quand c'est actif.

### 4.3 Rattacher le domaine à Pages

1. **Workers & Pages** → `zolpan-tarbes` → onglet **Custom domains**
2. **Set up a custom domain** → saisir `zolpan-tarbes.fr`
3. Cloudflare crée tout seul l'enregistrement DNS nécessaire
4. Répéter avec `www.zolpan-tarbes.fr`

Le certificat TLS est émis automatiquement, en quelques minutes.

### 4.4 SSL/TLS — le réglage qui compte

**SSL/TLS** → **Overview** → mode **Full (strict)**.

Jamais **Flexible** : ce mode laisse la connexion entre Cloudflare et l'hôte
en clair, et c'est la cause n°1 des boucles de redirection.

Puis **SSL/TLS** → **Edge Certificates** :

| Réglage | Valeur |
|---|---|
| Always Use HTTPS | **On** |
| Automatic HTTPS Rewrites | **On** |
| Minimum TLS Version | **TLS 1.2** |
| Opportunistic Encryption | On |
| TLS 1.3 | On |
| HSTS | **On**, max-age 6 mois, include subdomains, preload |

HSTS en `preload` est irréversible pendant la durée du max-age : ne le cocher
qu'une fois le domaine stable et le HTTPS vérifié sur `www` **et** la racine.

---

## 5. Le bouclier DDoS

### 5.1 Ce que Cloudflare fait sans réglage

Sur le plan gratuit, toute zone bénéficie automatiquement de :

- **L3/L4** — absorption du trafic volumétrique (inondation SYN, UDP, ICMP)
  sur l'ensemble du réseau, plusieurs térabit/s. Aucun réglage.
- **L7** — détection et atténuation des attaques applicatives, avec défi
  navigateur automatique quand la confiance est basse. Aucun réglage.
- **Cache** — les fichiers statiques (CSS, JS, images, polices) sont servis
  depuis le nœud le plus proche. Une attaque sur ces fichiers ne touche
  jamais l'origine.
- **Certificat TLS** géré, renouvelé sans intervention.

C'est déjà plus que ce que la majorité des hébergeurs mutualisés offrent.

### 5.2 Bot Fight Mode — gratuit, à activer

**Security** → **Bots** → **Bot Fight Mode** : **On**.

Ce que ça fait : défie en JavaScript les clients qui ne se comportent pas
comme un navigateur — bibliothèques HTTP, robots de scraping, réseaux de
robots. Les vrais visiteurs passent sans rien voir.

Ne pas activer en même temps « Block AI bots » si le référencement dans les
moteurs génératifs compte : le site est indexé, laisser passer les robots
légitimes (Googlebot, Bingbot) est normal — Cloudflare les exempte d'office.

### 5.3 WAF — les règles managées

**Security** → **WAF** → **Managed rules**.

Activer le jeu **Cloudflare Managed Ruleset** et le jeu **Cloudflare OWASP
Core Ruleset**, tous deux en mode **Managed Challenge** pour commencer.

Après une semaine, passer en **Block** ce qui n'a généré aucun faux positif.
Les journaux sont dans **Security** → **Events**.

### 5.4 Rate limiting — la règle à créer

**Security** → **WAF** → **Rate limiting rules** → **Create rule**.

| Champ | Valeur |
|---|---|
| Rule name | `Rafale par IP` |
| If incoming requests match | `All incoming requests` |
| Requests | `50` |
| Period | `10 seconds` |
| Characteristics | `IP` |
| Action | `Block` |
| Duration | `10 seconds` |

Cinquante requêtes en dix secondes, c'est large pour un visiteur qui lit une
page — même avec les tuiles de carte. C'est étroit pour un script.

Ajouter une seconde règle, plus serrée, sur les chemins sensibles :

| Champ | Valeur |
|---|---|
| Rule name | `Formulaires` |
| Path | `contains` `/panier.html` ou `/devis.html` |
| Requests | `10` |
| Period | `1 minute` |
| Action | `Managed Challenge` |

### 5.5 Under Attack Mode — le bouton rouge

**Security** → **Settings** → **Under Attack Mode**.

À n'activer **que** pendant une attaque en cours : chaque visiteur reçoit une
page d'attente de cinq secondes avant d'accéder au site. C'est efficace, et
c'est visible — un visiteur pressé s'en va.

L'activer, surveiller **Security** → **Events** pendant une heure, le couper
dès que le trafic revient à la normale.

### 5.6 Page de défi personnalisée

**Custom Pages** → **Under Attack Mode** : remplacer la page par défaut par
une page aux couleurs du magasin, avec le numéro de téléphone. Le visiteur qui
tombe sur un défi sait au moins chez qui il est.

---

## 6. Ce que le site fait déjà tout seul

Même sans Cloudflare, ces protections sont actives.

### 6.1 Le portier (`functions/_middleware.js`)

Sur Cloudflare Pages uniquement. Il refuse, avant que la requête n'atteigne
un fichier :

| Ce qu'il refuse | Pourquoi |
|---|---|
| `POST`, `PUT`, `DELETE`, `PATCH` | Un site statique n'écrit jamais |
| Corps de requête > 32 Ko | Aucun formulaire légitime n'en envoie |
| Chemins `wp-admin`, `.env`, `.git`, `phpmyadmin`, `backup`, `cgi-bin`… | Un site statique ne les sert jamais : c'est un balayage |
| Extensions serveur `.php`, `.asp`, `.jsp`, `.sql`, `.bak`… | Le site n'en contient aucune |
| `..` et octet nul dans le chemin | Traversée de répertoire |
| Agents `sqlmap`, `nikto`, `nmap`, `masscan`, `gobuster`, `nuclei`, `curl`, `python-requests`… | Outils d'attaque connus |
| Plus de 150 requêtes en 60 s depuis une IP | Rafale |
| En-tête `User-Agent` vide | Aucun navigateur n'en envoie |

Et il repose sur chaque réponse les en-têtes de sécurité, y compris quand la
page sort du cache.

**Sa limite, écrite dans le fichier :** le compteur vit dans la mémoire de
l'instance. Cloudflare en démarre plusieurs et les recycle. Ce frein arrête
une rafale naïve, pas une attaque distribuée — celle-là se règle au § 5.4.

### 6.2 La CSP

Aucun script tiers ne s'exécute. Même si quelqu'un parvenait à injecter une
balise `<script src="https://ailleurs.example/x.js">` dans une page, le
navigateur refuserait de la charger. C'est la protection la plus large du
dispositif contre le XSS.

### 6.3 Les formulaires

`panier.html` et `devis.html` n'ont **aucun `action`** : rien ne part vers un
serveur. La demande est construite en local, puis proposée au visiteur
(impression, copie, e-mail). Un robot qui soumet le formulaire n'obtient rien.

S'y ajoutent :

- un champ piège invisible (`_hp`) — un humain ne le remplit jamais ;
- un verrou de 2,5 secondes — un robot soumet en millisecondes ;
- un plafond de longueur sur chaque champ ;
- un verrou de soumission après le premier envoi.

### 6.4 Le panier

Vit dans `localStorage`. Aucune donnée ne quitte le navigateur. Un visiteur qui
falsifie les prix dans son propre navigateur falsifie un affichage — la
commande réelle est vérifiée au comptoir, sur le tarif du jour.

### 6.5 Le dépôt

Le vrai risque n'est pas le site, c'est le compte GitHub. À faire une fois :

- mot de passe unique, dans un gestionnaire ;
- **2FA obligatoire** (Settings → Password and authentication) ;
- clé de sécurité physique ou application TOTP, pas de SMS ;
- aucune clé SSH sans phrase de passe ;
- vérifier les **Applications autorisées** et révoquer ce qui n'est plus utilisé.

Un dépôt compromis peut servir du contenu malveillant à tous les visiteurs.
C'est la seule attaque qui contourne toutes les protections ci-dessus.

---

## 7. Ordre de mise en route

1. **Aujourd'hui, sans rien installer** — le site tourne sur GitHub Pages, la
   CSP en `<meta>` bloque le XSS, les formulaires ne postent rien.
2. **Cloudflare Pages, 10 minutes** — en-têtes réels, portier actif.
   `https://zolpan-tarbes.pages.dev`.
3. **Domaine propre, 24 h avec la propagation** — débloque le WAF, le rate
   limiting, le Bot Fight Mode.
4. **SSL Full (strict), HSTS, Always Use HTTPS** — 5 minutes.
5. **Bot Fight Mode + WAF managé + rate limiting** — 10 minutes.
6. **Under Attack Mode** — seulement le jour où ça tombe.

---

## 8. Vérifier après chaque étape

```powershell
# En-têtes réels
$r = Invoke-WebRequest "https://zolpan-tarbes.pages.dev/" -UseBasicParsing
$r.Headers.Keys | Where-Object { $_ -match 'Content-Security|Strict-Transport|X-Frame|Permissions|Referrer|Cross-Origin' }

# Le portier refuse une écriture (attendu : 405)
try { Invoke-WebRequest "https://zolpan-tarbes.pages.dev/" -Method POST -UseBasicParsing } catch { $_.Exception.Response.StatusCode.value__ }

# Le portier refuse un balayage (attendu : 404)
try { Invoke-WebRequest "https://zolpan-tarbes.pages.dev/.env" -UseBasicParsing } catch { $_.Exception.Response.StatusCode.value__ }

# Le portier refuse un outil d'attaque (attendu : 403)
try { Invoke-WebRequest "https://zolpan-tarbes.pages.dev/" -UserAgent "nikto/2.5" -UseBasicParsing } catch { $_.Exception.Response.StatusCode.value__ }
```

Et en local, avant chaque poussée :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File outils\verifier-securite.ps1
```

Ce script est aussi lancé automatiquement par GitHub Actions à chaque poussée
(`.github/workflows/securite.yml`). Une régression bloque la publication.

---

## 9. Ce qui n'est pas couvert, et pourquoi

| Risque | Statut |
|---|---|
| DDoS volumétrique | Cloudflare, automatique dès la zone active |
| DDoS applicatif | Cloudflare L7 + rate limiting (§ 5.4) |
| XSS | CSP stricte, aucun script tiers, aucun `innerHTML` depuis une source externe |
| Injection SQL | Impossible : aucune base de données |
| Prise de contrôle du serveur | Impossible : aucun serveur applicatif |
| Traversée de répertoire | Portier (§ 6.1) + aucun fichier sensible publié |
| Spam de formulaire | Aucun endpoint, piège à robot, verrou temporel |
| Phishing au nom du magasin | Hors périmètre technique — à traiter par le dépôt de marque et la surveillance des domaines proches |
| Ingénierie sociale sur le compte GitHub | 2FA obligatoire (§ 6.5) |
| Fuite de données client | Aucune donnée client collectée : le panier reste dans le navigateur |

# GitHub Pages — publié

**Le site est en ligne : <https://z2-spec.github.io/zolpan-tarbes/>**

Dépôt : <https://github.com/z2-spec/zolpan-tarbes> (public).
Source Pages : branche `main`, racine `/`. `.nojekyll` présent, Jekyll ne
touche à rien. `https_enforced` activé, le certificat est en place.

Dernier build : commit `c52fa8a`, statut `built`, 32 s.

Les 10 pages répondent 200, zéro erreur console, zéro image cassée, zéro
débordement horizontal. Les tuiles IGN se chargent depuis
`data.geopf.fr`. `sitemap.xml`, `robots.txt` et `assets/og.png` servent
correctement.

## Le domaine canonique, aujourd'hui

Tant que `zolpan-tarbes.fr` n'est pas acheté, le canonique est l'URL Pages :
`sitemap.xml`, `robots.txt`, `og:url`, `og:image` et les blocs JSON-LD
pointent tous sur `https://z2-spec.github.io/zolpan-tarbes`.

Le jour où le domaine est en place, une commande rebascule les 140
occurrences :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File "C:\Users\delim\Desktop\zolpan-tarbes\outils\changer-domaine.ps1" `
  -Domaine "zolpan-tarbes.fr"
```

Le script lit l'URL actuelle dans `sitemap.xml` — pas besoin de la lui donner.
Il accepte aussi un domaine nu, un `www.`, ou une URL complète avec schéma.

---

## Référence — les deux routes de publication

Deux façons de publier. La première, tu fais deux choses et je fais le reste.
La seconde, tu ne m'as pas besoin.

---

## Route 1 — tu installes git et tu me donnes un token (je publie tout)

### Ce que tu fais

**1. Installer git** (une commande, 50 Mo, deux minutes) :

```powershell
winget install --id Git.Git -e --source winget
```

Ferme et rouvre le terminal après, pour que `git` soit dans le PATH.

**2. Créer un token GitHub** — c'est le mot de passe que je vais utiliser, tu le
révoques dès que le site est en ligne :

1. `github.com` → avatar en haut à droite → **Settings**
2. tout en bas à gauche → **Developer settings**
3. **Personal access tokens** → **Fine-grained tokens** → **Generate new token**
4. *Token name* : `zolpan-deploy`
5. *Expiration* : **7 days**
6. *Repository access* : **Only select repositories** → `zolpan-tarbes`
   (si le dépôt n'existe pas encore, choisis **All repositories**)
7. *Permissions* → **Repository permissions** :
   - **Contents** : Read and write
   - **Pages** : Read and write
   - **Administration** : Read and write
8. **Generate token**, copie la chaîne `github_pat_…` — elle ne s'affiche
   qu'une fois.

**3. Me donner trois choses** :

- ton **nom d'utilisateur GitHub**
- le **nom du dépôt** voulu (je propose `zolpan-tarbes`)
- le **token** `github_pat_…`

Je lance alors :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File "C:\Users\delim\Desktop\zolpan-tarbes\outils\publier-github.ps1" `
  -Utilisateur "TON-NOM" -Repo "zolpan-tarbes" -Token "github_pat_..."
```

Le script crée le dépôt, pousse les 43 fichiers, active Pages, pose le domaine
et force HTTPS. Rien d'autre à cliquer.

**4. Révoquer le token** : Settings → Developer settings → le token → *Delete*.
À faire dès que le site répond.

### Ce que le script fait exactement

| Étape | Appel |
|---|---|
| dépôt local | `git init -b main`, `git add -A`, `git commit` |
| dépôt distant | `POST /user/repos` (public) |
| envoi | `git push -u origin main` |
| Pages | `POST /repos/{o}/{r}/pages` puis `PUT` si déjà active |
| domaine | `PUT /repos/{o}/{r}/pages` avec `cname` + `https_enforced` |

Le token ne reste pas dans le dépôt : il vit dans l'URL du remote le temps du
push, puis le remote est remis sur `https://github.com/…`.

---

## Route 2 — sans rien installer, tout au navigateur

1. `github.com` → **New repository**
2. Nom : `zolpan-tarbes`. **Public** (Pages gratuit exige public). Pas de README.
3. **Create repository**
4. Sur la page vide : **uploading an existing file**
5. Ouvre `C:\Users\delim\Desktop\zolpan-tarbes\` et glisse **tout le contenu**
   du dossier dans la zone — les 10 pages HTML, `assets/`, `CNAME`,
   `.nojekyll`, `.htaccess`, `robots.txt`, `sitemap.xml`. Pas le dossier
   lui-même.
6. **Commit changes**
7. **Settings** → **Pages** → *Source* : **Deploy from a branch** →
   *Branch* : **main** / **/(root)** → **Save**
8. Attends une minute. Le site répond sur
   `https://TON-NOM.github.io/zolpan-tarbes/`

Le glisser-déposer accepte un dossier entier dans Edge et Chrome récents. Si le
navigateur refuse, fais-le en deux fois : les pages d'abord, puis `assets/`.

---

## Le domaine, une fois le site en ligne

Chez le registrar de `zolpan-tarbes.fr`, quatre enregistrements `A` et un
`CNAME` :

| Type | Nom | Valeur |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `TON-NOM.github.io` |

Puis Settings → Pages → **Custom domain** : `www.zolpan-tarbes.fr` → Save, et
coche **Enforce HTTPS** dès que la case est disponible (compte une heure, le
temps que le certificat se génère).

Le fichier `CNAME` déjà présent dans le dépôt évite que GitHub oublie le domaine
au déploiement suivant.

---

## Ce que GitHub Pages ne fait pas

- **`.htaccess` est ignoré** : GitHub ne tourne pas sous Apache. Le HTTPS, la
  compression et le cache sont gérés par leur CDN. Le fichier ne gêne pas, il
  reste dans le dépôt pour un futur hébergement classique.
- **Pas de redirection `www` → apex** automatique : le `CNAME` couvre `www`, les
  `A` couvrent l'apex. Les deux répondent, c'est suffisant.
- **Taille** : 1 Go par site, 100 Go de bande passante par mois. Le site pèse
  1,33 Mo. Aucune contrainte.
- **Dépôt public obligatoire** sur le plan gratuit : le code du site sera
  visible. Rien de secret dedans — pas de clé, pas de mot de passe, le
  formulaire de devis n'a pas de serveur.

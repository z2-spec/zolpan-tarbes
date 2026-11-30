# Garde-fou de securite du site Zolpan Tarbes.
#
# Verifie, a chaque poussee, que rien n'a rouvert une porte fermee : CSP
# absente ou affaiblie, gestionnaire d'evenement en ligne, lien javascript:,
# hote externe non declare, formulaire qui poste ailleurs, onglet ouvert sans
# noopener, eval() dans le code livre, empreinte CSP qui ne correspond plus
# au script en ligne.
#
# Sortie : code 0 si tout est conforme, code 1 avec la liste des ecarts.
# Tourne sur PowerShell 5.1 (poste Windows) et sur pwsh 7 (runner GitHub).

$ErrorActionPreference = "Stop"
$racine = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$utf8 = New-Object System.Text.UTF8Encoding($false)

# Notes d'encodage : les fichiers du site sont en UTF-8 sans BOM. Les lire avec
# UTF8Encoding($false) evite que Get-Content n'abime les accents.

# Hotes que le navigateur a le droit de contacter. Toute autre valeur dans un
# src=, un href de feuille de style ou un url() de CSS fait echouer le test.
$hotesAutorises = @("data.geopf.fr")

# Liens sortants legitimes : ce sont des navigations, pas des ressources.
$hotesLiens = @("www.zolpan.fr", "zolpan.fr", "www.tollens.com", "tollens.com")

$erreurs = New-Object System.Collections.ArrayList
$avertissements = New-Object System.Collections.ArrayList

function Lire([string]$chemin) {
  return [System.IO.File]::ReadAllText($chemin, $utf8)
}

function Signaler([string]$fichier, [string]$message) {
  [void]$erreurs.Add((Split-Path -Leaf $fichier) + " : " + $message)
}

function NormaliserCsp([string]$politique) {
  $directives = @()
  foreach ($morceau in $politique.Split(";")) {
    $propre = ($morceau -replace '\s+', ' ').Trim()
    if ($propre) { $directives += $propre }
  }
  return ($directives | Sort-Object) -join "; "
}

$pages = @(
  Get-ChildItem (Join-Path $racine "*.html") -File
  Get-ChildItem (Join-Path $racine "p\*.html") -File -ErrorAction SilentlyContinue
) | Sort-Object { $_.FullName }

# ---------------------------------------------------------------- fichiers --
foreach ($requis in @("_headers", "_routes.json", "wrangler.toml", "functions/_middleware.js", ".well-known/security.txt", "robots.txt", ".nojekyll")) {
  if (-not (Test-Path (Join-Path $racine $requis))) { [void]$erreurs.Add("fichier manquant : " + $requis) }
}

# -------------------------------------------------------------------- CSP ---
$cspEntetes = $null
$fichierEntetes = Join-Path $racine "_headers"
if (Test-Path $fichierEntetes) {
  foreach ($ligne in (Lire $fichierEntetes).Split("`n")) {
    $l = $ligne.Trim()
    if ($l.ToLower().StartsWith("content-security-policy:")) {
      $cspEntetes = $l.Substring($l.IndexOf(":") + 1).Trim()
      break
    }
  }
}

if (-not $cspEntetes) {
  [void]$erreurs.Add("_headers : aucune ligne Content-Security-Policy")
} else {
  # frame-ancestors n'a aucun effet dans un <meta> : il reste dans _headers et
  # dans .htaccess, la ou il est reellement lu. On le retire de la reference
  # avant de comparer, sinon chaque page echouerait pour une directive qui ne
  # peut pas y figurer.
  $reference = ($cspEntetes -split ";") | Where-Object { $_ -notmatch "^\s*frame-ancestors\b" }
  $attendu = NormaliserCsp ($reference -join ";")
  foreach ($page in $pages) {
    $texte = Lire $page.FullName
    $m = [regex]::Match($texte, '<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"')
    if (-not $m.Success) { Signaler $page.FullName "CSP <meta> absente"; continue }
    if ((NormaliserCsp $m.Groups[1].Value) -ne $attendu) {
      Signaler $page.FullName "CSP <meta> differente de celle de _headers"
    }
  }
  foreach ($interdit in @("'unsafe-eval'", "https://fonts.", "http://")) {
    if ($cspEntetes.Contains($interdit)) { [void]$erreurs.Add("_headers : CSP contient " + $interdit) }
  }
}

# ------------------------------------------------- empreinte des scripts ----
function EmpreinteScript([string]$script) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $octets = $utf8.GetBytes($script)
  $hash = $sha.ComputeHash($octets)
  return "sha256-" + [Convert]::ToBase64String($hash)
}

if ($cspEntetes) {
  $hashes = [regex]::Matches($cspEntetes, 'sha256-[A-Za-z0-9+/=]+') | ForEach-Object { $_.Value }
  if (-not $hashes -or $hashes.Count -eq 0) {
    [void]$erreurs.Add("_headers : aucun hash de script dans la CSP")
  } else {
    foreach ($page in $pages) {
      $texte = Lire $page.FullName
      $blocs = [regex]::Matches($texte, '<script(?![^>]*\ssrc=)(?![^>]*application/ld\+json)[^>]*>([\s\S]*?)</script>')
      foreach ($bloc in $blocs) {
        $contenu = $bloc.Groups[1].Value
        if (-not $contenu.Trim()) { continue }
        if ($hashes -notcontains (EmpreinteScript $contenu)) {
          Signaler $page.FullName "script en ligne sans hash correspondant dans la CSP"
        }
      }
    }
  }
}

# --------------------------------------------------------------- en ligne ---
$q = [char]34
foreach ($page in $pages) {
  $texte = Lire $page.FullName
  if ([regex]::IsMatch($texte, '\son[a-z]+\s*=')) { Signaler $page.FullName "gestionnaire d'evenement en ligne" }
  if ($texte.Contains("href=" + $q + "javascript:")) { Signaler $page.FullName "lien javascript:" }
  if ($texte.Contains("<iframe")) { Signaler $page.FullName "iframe" }

  foreach ($ancre in [regex]::Matches($texte, '<a\s[^>]*target=' + $q + '_blank' + $q + '[^>]*>')) {
    $balise = $ancre.Value
    if (-not $balise.Contains("rel=" + $q)) {
      Signaler $page.FullName "target=_blank sans rel"
    } elseif (-not ($balise.Contains("noopener") -or $balise.Contains("noreferrer"))) {
      Signaler $page.FullName "target=_blank sans noopener"
    }
  }

  foreach ($balise in [regex]::Matches($texte, '<form[^>]*>')) {
    $action = [regex]::Match($balise.Value, 'action=' + $q + '([^' + $q + ']*)' + $q)
    if ($action.Success -and $action.Groups[1].Value.StartsWith("http")) {
      Signaler $page.FullName ("formulaire qui poste ailleurs : " + $action.Groups[1].Value)
    }
  }
}

# --------------------------------------------------------------- ressources --
# On ne regarde que ce que le navigateur CHARGE : src= d'une balise et href=
# d'un <link>. Un href de <a> est une navigation, pas une ressource — les liens
# vers les fiches magasins, les itineraires et la CNIL ne sont pas filtres.
foreach ($page in $pages) {
  $texte = Lire $page.FullName
  $urls = @()
  foreach ($trouve in [regex]::Matches($texte, '<(?:img|script|source|video|audio|iframe)[^>]*\ssrc="(https?://[^"]+)"')) {
    $urls += $trouve.Groups[1].Value
  }
  # rel=canonical est une declaration d'adresse, pas un telechargement :
  # le navigateur ne contacte jamais cette URL. Les autres <link href> en
  # revanche chargent bien quelque chose (feuille de style, icone, preload).
  foreach ($trouve in [regex]::Matches($texte, '<link\s[^>]*>')) {
    $balise = $trouve.Value
    if ($balise -match 'rel="canonical"') { continue }
    $href = [regex]::Match($balise, 'href="(https?://[^"]+)"')
    if ($href.Success) { $urls += $href.Groups[1].Value }
  }
  foreach ($url in $urls) {
    $hote = $url.Split("/")[2].ToLowerInvariant()
    if ($hotesLiens -contains $hote) { continue }
    if ($hotesAutorises -notcontains $hote) {
      Signaler $page.FullName ("ressource externe non declaree : " + $url)
    }
  }
}

foreach ($css in (Get-ChildItem (Join-Path $racine "assets") -Recurse -Filter *.css -File)) {
  $texte = Lire $css.FullName
  foreach ($trouve in [regex]::Matches($texte, "url\((['`"]?)(https?://[^)'`"]+)\1\)")) {
    $hote = $trouve.Groups[2].Value.Split("/")[2].ToLowerInvariant()
    if ($hotesAutorises -notcontains $hote) {
      [void]$erreurs.Add((Split-Path -Leaf $css.FullName) + " : ressource externe " + $trouve.Groups[2].Value)
    }
  }
}

# -------------------------------------------------------------------- code --
$interdits = @(
  @{ motif = '\beval\s*\(';            libelle = "eval()" },
  @{ motif = 'new\s+Function\s*\(';    libelle = "new Function()" },
  @{ motif = 'document\.write\s*\(';   libelle = "document.write()" }
)
foreach ($js in (Get-ChildItem (Join-Path $racine "assets") -Recurse -Filter *.js -File)) {
  $texte = Lire $js.FullName
  foreach ($regle in $interdits) {
    if ([regex]::IsMatch($texte, $regle.motif)) {
      [void]$erreurs.Add((Split-Path -Leaf $js.FullName) + " : " + $regle.libelle)
    }
  }
}

# ---------------------------------------------------------- security.txt ----
$securiteTxt = Join-Path $racine ".well-known\security.txt"
if (Test-Path $securiteTxt) {
  $texte = Lire $securiteTxt
  if (-not $texte.Contains("Contact:")) { [void]$erreurs.Add(".well-known/security.txt : pas de ligne Contact") }
  if (-not $texte.Contains("Expires:")) { [void]$avertissements.Add(".well-known/security.txt : pas de ligne Expires") }
}

# ------------------------------------------------- durcissement par surface --
# Chaque invariant protege une surface precise. Verifie par motif : si un
# garde-fou disparait au detour d'un refactor, la poussee echoue au lieu de
# laisser la porte ouverte en silence.

$invariants = @(
  # panier : le stockage local est une entree hostile
  @{ fichier = "assets/panier.js";    motif = 'function entierQte';      libelle = "panier.js : sanitiseur de quantite absent" },
  @{ fichier = "assets/panier.js";    motif = 'function chaineCourte';   libelle = "panier.js : validateur de chaine absent" },
  @{ fichier = "assets/panier.js";    motif = 'isFinite\(n\)';           libelle = "panier.js : euros() sans garde sur les montants non finis" },
  # commande : brouillon de paiement relu comme une donnee hostile
  @{ fichier = "assets/commande.js";  motif = 'function litBrouillon';   libelle = "commande.js : lecture du brouillon absente" },
  @{ fichier = "assets/commande.js";  motif = 'function texteCourt';     libelle = "commande.js : plafond de champ absent" },
  @{ fichier = "assets/commande.js";  motif = 'function nombreFini';     libelle = "commande.js : garde numerique absent" },
  @{ fichier = "assets/commande.js";  motif = 'var RETRAITS';            libelle = "commande.js : liste blanche de retrait absente" },
  # paiement : reference et passerelle verifiees avant usage
  @{ fichier = "assets/paiement.js";  motif = 'FORME_REF';               libelle = "paiement.js : forme de reference non verifiee" },
  @{ fichier = "assets/paiement.js";  motif = 'function passerelleSure'; libelle = "paiement.js : schema de passerelle non verifie" },
  # carte : URL externes et coordonnees bornees
  @{ fichier = "assets/map3d.js";     motif = 'function lienExterne';    libelle = "map3d.js : filtre d'URL externe absent" },
  @{ fichier = "assets/map3d.js";     motif = 'function coord';          libelle = "map3d.js : bornage des coordonnees absent" },
  # assistant : le texte saisi n'est jamais du HTML
  @{ fichier = "assets/assistant.js"; motif = 'function bubble\(text, who, brut\)'; libelle = "assistant.js : mode texte brut absent" },
  @{ fichier = "assets/assistant.js"; motif = 'bubble\(q, "user", true\)';          libelle = "assistant.js : question utilisateur rendue en HTML" },
  # devis : plafond a la lecture, pas seulement au balisage
  @{ fichier = "assets/devis.js";     motif = 'function borne';          libelle = "devis.js : plafond de champ absent" },
  @{ fichier = "assets/devis.js";     motif = 'var PLAFOND';             libelle = "devis.js : plafond de pre-remplissage absent" }
)

foreach ($inv in $invariants) {
  $chemin = Join-Path $racine $inv.fichier
  if (-not (Test-Path $chemin)) {
    [void]$erreurs.Add($inv.fichier + " : fichier absent")
    continue
  }
  if (-not [regex]::IsMatch((Lire $chemin), $inv.motif)) { [void]$erreurs.Add($inv.libelle) }
}

# --- aucune quantite brute dans un gabarit HTML : elle passe par esc() -------
# Seules les lignes qui ouvrent reellement une balise sont visees : le
# recapitulatif texte (recapTexte) n'est pas du HTML et n'a pas a etre echappe.
foreach ($js in (Get-ChildItem (Join-Path $racine "assets") -Filter *.js -File)) {
  $lignes = [System.IO.File]::ReadAllLines($js.FullName, $utf8)
  for ($n = 0; $n -lt $lignes.Count; $n++) {
    $ligne = $lignes[$n]
    if ($ligne -notmatch '<[a-zA-Z]') { continue }
    foreach ($motif in @('\+\s*l\.qte\s*\+', '\+\s*a\.qte\s*\+')) {
      if ([regex]::IsMatch($ligne, $motif)) {
        [void]$erreurs.Add((Split-Path -Leaf $js.FullName) + " ligne " + ($n + 1) + " : quantite non echappee dans un gabarit HTML")
      }
    }
  }
}

# --- aucun champ de saisie sans plafond -------------------------------------
$typesSansTexte = @('checkbox','radio','hidden','submit','reset','button','number','range','color','date','file','image')
foreach ($page in $pages) {
  $texte = Lire $page.FullName
  foreach ($m in [regex]::Matches($texte, '<input\b[^>]*>')) {
    $tag = $m.Value
    $type = ""
    $tm = [regex]::Match($tag, 'type="([^"]*)"')
    if ($tm.Success) { $type = $tm.Groups[1].Value }
    if ($typesSansTexte -contains $type) { continue }
    if ($tag -match 'name="_hp"') { continue }
    if ($tag -notmatch 'maxlength=') {
      [void]$erreurs.Add($page.Name + " : champ de saisie sans maxlength")
    }
  }
  foreach ($m in [regex]::Matches($texte, '<textarea\b[^>]*>')) {
    if ($m.Value -notmatch 'maxlength=') {
      [void]$erreurs.Add($page.Name + " : textarea sans maxlength")
    }
  }
}

# --- donnees produit : ni balisage ni schema actif ---------------------------
$donnees = Join-Path $racine "assets\produits-data.js"
if (Test-Path $donnees) {
  $texte = Lire $donnees
  foreach ($motif in @('<script', '<iframe', '<svg', 'javascript:', 'onerror=', 'onload=', 'onclick=')) {
    if ($texte.Contains($motif)) {
      [void]$erreurs.Add("produits-data.js : balisage ou gestionnaire actif dans les donnees (" + $motif + ")")
    }
  }
}

# --- fiches prerendues : une page, une reference, une canonique ---------------
# Le catalogue vivait dans une seule URL rendue en JavaScript. Chaque reference
# a desormais sa page statique dans p/. Ces controles verrouillent le prerendu :
# une fiche qui perd sa canonique, son JSON-LD ou son prefixe de chemin casse
# l'indexation et la navigation en silence.
$dossierFiches = Join-Path $racine "p"
$fiches = @()
if (-not (Test-Path $dossierFiches)) {
  [void]$erreurs.Add("p\ : dossier des fiches prerendues absent")
} else {
  $fiches = @(Get-ChildItem $dossierFiches -Filter *.html -File | Sort-Object Name)
  if ($fiches.Count -ne 50) { [void]$erreurs.Add("p\ : " + $fiches.Count + " fiches au lieu de 50") }

  $titresFiches = @{}
  foreach ($fiche in $fiches) {
    $slug = [IO.Path]::GetFileNameWithoutExtension($fiche.Name)
    $texte = Lire $fiche.FullName

    if ($texte -match '\{\{[A-Z]+\}\}') { [void]$erreurs.Add($fiche.Name + " : jeton de gabarit non substitue") }

    $can = [regex]::Match($texte, '<link rel="canonical" href="([^"]+)"')
    if (-not $can.Success) {
      [void]$erreurs.Add($fiche.Name + " : canonique absente")
    } elseif (-not $can.Groups[1].Value.EndsWith("/p/" + $slug + ".html")) {
      [void]$erreurs.Add($fiche.Name + " : canonique ne pointe pas sur la fiche (" + $can.Groups[1].Value + ")")
    }

    $blocsLd = [regex]::Matches($texte, '<script type="application/ld\+json"[^>]*>(.*?)</script>')
    if ($blocsLd.Count -ne 1) {
      [void]$erreurs.Add($fiche.Name + " : " + $blocsLd.Count + " bloc(s) JSON-LD au lieu de 1")
    } else {
      try {
        $ld = $blocsLd[0].Groups[1].Value | ConvertFrom-Json
        $types = @($ld.'@graph' | ForEach-Object { $_.'@type' })
        if (-not ($types -contains "Product")) { [void]$erreurs.Add($fiche.Name + " : JSON-LD sans Product") }
        if (-not ($types -contains "BreadcrumbList")) { [void]$erreurs.Add($fiche.Name + " : JSON-LD sans BreadcrumbList") }
      } catch {
        [void]$erreurs.Add($fiche.Name + " : JSON-LD illisible")
      }
    }

    $t = [regex]::Match($texte, '<title>([^<]*)</title>')
    if ($t.Success) {
      $cle = $t.Groups[1].Value
      if ($titresFiches.ContainsKey($cle)) {
        [void]$erreurs.Add($fiche.Name + " : titre identique a " + $titresFiches[$cle])
      } else {
        $titresFiches[$cle] = $fiche.Name
      }
    } else {
      [void]$erreurs.Add($fiche.Name + " : titre absent")
    }

    # Depuis p/, tout chemin relatif au site doit remonter d'un cran. Les liens
    # entre fiches voisines restent des freres : <slug>.html, sans prefixe.
    foreach ($m in [regex]::Matches($texte, '(?:href|src)="([^"]+)"')) {
      $u = $m.Groups[1].Value
      if ($u -match '^(https?:|tel:|mailto:|#|data:|\.\./)') { continue }
      if ($u -match '^[a-z0-9-]+\.html([?#].*)?$') { continue }
      [void]$erreurs.Add($fiche.Name + " : chemin non prefixe (" + $u + ")")
      break
    }
  }
}

# --- l'ancienne URL unique ne doit plus etre une fiche ------------------------
$ancienne = Lire (Join-Path $racine "produit.html")
if ($ancienne -notmatch 'name="robots" content="noindex') {
  [void]$erreurs.Add("produit.html : redirection indexable (meta robots noindex absente)")
}
if ($ancienne -match 'id="pdp-nom"') {
  [void]$erreurs.Add("produit.html : rend encore une fiche au lieu de rediriger")
}

# --- plus aucun lien interne vers produit.html?p= ----------------------------
# redirection-produit.js est exclu : c'est justement lui qui traite l'ancienne
# forme, il la nomme dans son en-tete. On verifie donc les pages et les autres
# scripts, pas le seul fichier dont c'est le metier.
$sourcesLiens = @(Get-ChildItem (Join-Path $racine "*.html") -File)
$sourcesLiens += @(Get-ChildItem (Join-Path $racine "assets") -Filter *.js -File |
    Where-Object { $_.Name -ne "redirection-produit.js" })
foreach ($src in $sourcesLiens) {
  if ((Lire $src.FullName).Contains("produit.html?p=")) {
    [void]$erreurs.Add($src.Name + " : lien obsolete vers produit.html?p=")
  }
}

# --- sitemap : les fiches y sont, l'ancienne URL n'y est plus -----------------
$plan = Join-Path $racine "sitemap.xml"
if (Test-Path $plan) {
  $xml = Lire $plan
  if ($xml -match '/produit\.html</loc>') { [void]$erreurs.Add("sitemap.xml : produit.html encore declare") }
  $nbFiches = ([regex]::Matches($xml, '/p/[a-z0-9-]+\.html</loc>')).Count
  if ($nbFiches -ne 50) { [void]$erreurs.Add("sitemap.xml : " + $nbFiches + " fiches declarees au lieu de 50") }
} else {
  [void]$erreurs.Add("sitemap.xml absent")
}

# --- robots.txt : la surface technique reste hors index ----------------------
$robots = Join-Path $racine "robots.txt"
if (Test-Path $robots) {
  $texte = Lire $robots
  if (-not $texte.Contains("Sitemap:")) { [void]$erreurs.Add("robots.txt : ligne Sitemap absente") }
  foreach ($chemin in @("/functions/", "/_headers")) {
    if (-not $texte.Contains($chemin)) {
      [void]$avertissements.Add("robots.txt : " + $chemin + " n'est pas exclu de l'index")
    }
  }
}

# --- structure du document : <main> avant le pied de page, h1 en tete --------
# Un generateur a deja produit 50 fiches dont le pied de page passait AVANT le
# contenu : le document restait lisible (le navigateur rattrape), mais l'ordre
# des titres partait de h3 et le pied de page s'affichait au-dessus du produit.
foreach ($page in $pages) {
  $texte = Lire $page.FullName
  $nom = $page.FullName.Substring($racine.Length + 1)

  $iMain  = $texte.IndexOf("<main")
  $iFoot  = $texte.IndexOf('<footer class="site-footer"')
  $iClose = $texte.IndexOf("</body>")

  if ($iMain -ge 0 -and $iFoot -ge 0 -and $iMain -gt $iFoot) {
    [void]$erreurs.Add($nom + " : le pied de page precede <main>")
  }
  if ($iMain -ge 0 -and $iClose -ge 0 -and $iClose -lt $iMain) {
    [void]$erreurs.Add($nom + " : </body> precede <main>")
  }
  if (([regex]::Matches($texte, '</html>')).Count -ne 1) {
    [void]$erreurs.Add($nom + " : </html> doit apparaitre une seule fois")
  }

  $premier = [regex]::Match($texte, '<h([1-6])[\s>]')
  if ($premier.Success -and $premier.Groups[1].Value -ne "1") {
    [void]$erreurs.Add($nom + " : le premier titre est h" + $premier.Groups[1].Value + ", pas h1")
  }

  if ($texte -match 'href="#"') {
    [void]$erreurs.Add($nom + " : lien href=`"#`" (cible inexistante)")
  }
}

# ------------------------------------------------------------------ sortie --
foreach ($a in $avertissements) { Write-Host ("  avertissement  " + $a) }

if ($erreurs.Count -gt 0) {
  Write-Host ""
  Write-Host ($erreurs.Count.ToString() + " ecart(s) de securite :")
  Write-Host ""
  foreach ($e in $erreurs) { Write-Host ("  echec  " + $e) }
  exit 1
}

Write-Host ""
Write-Host ($pages.Count.ToString() + " pages controlees, aucune regression de securite.")
exit 0

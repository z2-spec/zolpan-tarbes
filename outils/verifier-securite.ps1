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

$pages = Get-ChildItem (Join-Path $racine "*.html") -File | Sort-Object Name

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

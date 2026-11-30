# securite.ps1 - injecte la Content-Security-Policy et la Referrer-Policy
# dans toutes les pages HTML du site.
#
# GitHub Pages ne permet pas d'en-tetes HTTP personnalises : la CSP part donc
# en <meta http-equiv>, qui couvre tout sauf frame-ancestors et HSTS.
# Ces deux-la vivent dans le fichier _headers (Cloudflare Pages / Netlify).
#
# Usage :
#   powershell -ExecutionPolicy Bypass -File outils\securite.ps1
#   powershell -ExecutionPolicy Bypass -File outils\securite.ps1 -Endpoint https://formspree.io
#
# -Endpoint ajoute l'origine du service de formulaire a connect-src. A relancer
# des que data-endpoint est renseigne dans panier.html ou devis.html.

param(
    [string]$Endpoint = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)

# Empreinte du seul script inline du site :
#   <script>document.documentElement.classList.add("js")</script>
# Identique sur les 15 pages. Toute modification de cette ligne casse la CSP.
$HASH = "'sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U='"

$connect = "'self'"
if ($Endpoint.Trim()) {
    $uri = [Uri]$Endpoint.Trim()
    $connect = "'self' " + $uri.Scheme + "://" + $uri.Host
}

# La politique ci-dessous est celle de _headers, moins frame-ancestors.
#
# frame-ancestors n'a aucun effet dans un <meta> : Chrome le signale en erreur
# dans la console a chaque chargement de page. Le retirer d'ici ne retire rien
# a la protection - il n'y en avait pas - et garde la console propre. La regle
# existe bien, dans _headers et dans .htaccess, la ou elle est lue.
#
# outils/verifier-securite.ps1 compare les deux listes en retirant frame-ancestors
# de _headers avant la comparaison : la parite reste verifiee.
$CSP = @(
    "default-src 'self'"
    "base-uri 'self'"
    "object-src 'none'"
    "script-src 'self' " + $HASH
    "style-src 'self' 'unsafe-inline'"
    "font-src 'self' data:"
    "img-src 'self' data: https://data.geopf.fr"
    "connect-src " + $connect
    "media-src 'self'"
    "worker-src 'none'"
    "frame-src 'none'"
    "form-action 'self'"
    "manifest-src 'self'"
    "upgrade-insecure-requests"
) -join "; "

$cspTag = '<meta http-equiv="Content-Security-Policy" content="' + $CSP + '">'
$refTag = '<meta name="referrer" content="strict-origin-when-cross-origin">'

$anchor = '<meta name="viewport"'
# -Recurse : les fiches prerendues vivent dans p/. outils/ n'est pas publie et
# ne doit pas etre touche.
$pages = Get-ChildItem -Path $root -Filter *.html -File -Recurse |
    Where-Object { $_.FullName -notmatch '\\outils\\' }
$n = 0

foreach ($page in $pages) {
    $text = [System.IO.File]::ReadAllText($page.FullName, $utf8)

    # idempotent : on retire les balises posees par une execution precedente
    $text = [regex]::Replace($text, '<meta http-equiv="Content-Security-Policy"[^>]*>\r?\n?', '')
    $text = [regex]::Replace($text, '<meta name="referrer"[^>]*>\r?\n?', '')

    $lines = $text -split "`n"
    $out = New-Object System.Collections.Generic.List[string]
    $placed = $false
    foreach ($line in $lines) {
        $out.Add($line)
        if (-not $placed -and $line.Contains($anchor)) {
            $out.Add($cspTag)
            $out.Add($refTag)
            $placed = $true
        }
    }

    if (-not $placed) {
        throw ("ancre <meta name=viewport> introuvable dans " + $page.Name)
    }

    [System.IO.File]::WriteAllText($page.FullName, ($out -join "`n"), $utf8)
    $n++
}

Write-Host ("CSP posee sur " + $n + " pages.")
Write-Host ("connect-src : " + $connect)

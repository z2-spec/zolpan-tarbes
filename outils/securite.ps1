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
# Identique sur les 14 pages. Toute modification de cette ligne casse la CSP.
$HASH = "'sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U='"

$connect = "'self'"
if ($Endpoint.Trim()) {
    $uri = [Uri]$Endpoint.Trim()
    $connect = "'self' " + $uri.Scheme + "://" + $uri.Host
}

$CSP = @(
    "default-src 'self'"
    "base-uri 'self'"
    "object-src 'none'"
    "script-src 'self' " + $HASH
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"
    "font-src 'self' data: https://fonts.gstatic.com"
    "img-src 'self' data: https://data.geopf.fr"
    "connect-src " + $connect
    "frame-src 'none'"
    "form-action 'self'"
    "manifest-src 'self'"
) -join "; "

$cspTag = '<meta http-equiv="Content-Security-Policy" content="' + $CSP + '">'
$refTag = '<meta name="referrer" content="strict-origin-when-cross-origin">'

$anchor = '<meta name="viewport"'
$pages = Get-ChildItem -Path $root -Filter *.html -File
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

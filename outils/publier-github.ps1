param(
  [Parameter(Mandatory = $true)][string]$Utilisateur,
  [Parameter(Mandatory = $true)][string]$Repo,
  [Parameter(Mandatory = $true)][string]$Token,
  [string]$Branche = "main"
)

# Publie le site sur GitHub Pages.
#   1. cree le depot s'il n'existe pas
#   2. commit et pousse la branche
#   3. active Pages sur la racine de la branche
#   4. pose le domaine personnalise et force HTTPS
# Le token n'est jamais ecrit dans le depot : il vit dans l'URL du remote
# le temps du push, puis le remote est remis au propre.

$ErrorActionPreference = "Stop"
$racine = Split-Path -Parent $PSScriptRoot
$api = "https://api.github.com"
$entetes = @{
  Authorization          = "Bearer $Token"
  Accept                 = "application/vnd.github+json"
  "X-GitHub-Api-Version" = "2022-11-28"
  "User-Agent"           = "zolpan-tarbes-deploy"
}

function AppelApi($methode, $chemin, $corps) {
  $p = @{
    Uri         = $api + $chemin
    Method      = $methode
    Headers     = $entetes
    ContentType = "application/json"
  }
  if ($corps) { $p.Body = ($corps | ConvertTo-Json -Depth 6) }
  try {
    return Invoke-RestMethod @p
  } catch {
    $detail = ""
    if ($_.Exception.Response) {
      $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
      $detail = $sr.ReadToEnd()
      $sr.Close()
    }
    throw "$methode $chemin -> $($_.Exception.Message) $detail"
  }
}

# --- 0. git present ? ---
# git peut etre installe sans que le PATH du processus courant le voie
# (installation en cours de session) : on cherche aussi aux emplacements fixes.
$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) {
  foreach ($c in @(
    "C:\Program Files\Git\cmd\git.exe",
    "C:\Program Files (x86)\Git\cmd\git.exe",
    "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe"
  )) {
    if (Test-Path $c) { $git = $c; break }
  }
}
if (-not $git) {
  throw "git introuvable. Installer d'abord : winget install --id Git.Git -e --source winget"
}
$gitExe = if ($git -is [string]) { $git } else { $git.Source }
"git : " + (& $gitExe --version)

# --- 1. depot local ---
Set-Location $racine
if (-not (Test-Path (Join-Path $racine ".git"))) {
  & $gitExe init -b $Branche | Out-Null
  "depot local initialise sur $Branche"
} else {
  "depot local deja present"
}

if (-not (& $gitExe config user.name)) {
  & $gitExe config user.name $Utilisateur | Out-Null
  & $gitExe config user.email "$Utilisateur@users.noreply.github.com" | Out-Null
  "identite git locale posee"
}

& $gitExe add -A
$staged = (& $gitExe diff --cached --name-only | Measure-Object).Count
if ($staged -gt 0) {
  & $gitExe commit -m "Site Zolpan Tarbes - version statique complete" | Out-Null
  "commit : $staged fichiers"
} else {
  "rien de nouveau a committer"
}

# --- 2. depot distant ---
$existe = $true
try { AppelApi "GET" "/repos/$Utilisateur/$Repo" $null | Out-Null } catch { $existe = $false }

if (-not $existe) {
  $corps = @{
    name        = $Repo
    description = "Site du magasin Zolpan de Tarbes - Chemin de Cognac, 65000 Tarbes"
    private     = $false
    has_issues  = $false
    has_wiki    = $false
  }
  AppelApi "POST" "/user/repos" $corps | Out-Null
  "depot distant cree : $Utilisateur/$Repo"
} else {
  "depot distant deja present : $Utilisateur/$Repo"
}

$urlPropre = "https://github.com/$Utilisateur/$Repo.git"
$urlToken = "https://$Utilisateur`:$Token@github.com/$Utilisateur/$Repo.git"

# Les commandes natives ecrivent sur stderr meme quand elles reussissent :
# on baisse la garde le temps du bloc, puis on la remonte.
$ErrorActionPreference = "Continue"
& $gitExe remote remove origin 2>$null | Out-Null
& $gitExe remote add origin $urlToken 2>$null | Out-Null
& $gitExe remote set-url origin $urlToken 2>$null | Out-Null
& $gitExe push -u origin $Branche
$pushCode = $LASTEXITCODE
& $gitExe remote set-url origin $urlPropre 2>$null | Out-Null
$ErrorActionPreference = "Stop"

if ($pushCode -ne 0) { throw "push echoue (code $pushCode)" }
"push termine, remote nettoye"

# --- 3. Pages ---
try {
  AppelApi "POST" "/repos/$Utilisateur/$Repo/pages" @{ source = @{ branch = $Branche; path = "/" } } | Out-Null
  "Pages active"
} catch {
  # Deja active : on met a jour la source.
  AppelApi "PUT" "/repos/$Utilisateur/$Repo/pages" @{ source = @{ branch = $Branche; path = "/" } } | Out-Null
  "Pages mise a jour"
}

# --- 4. domaine + HTTPS ---
try {
  AppelApi "PUT" "/repos/$Utilisateur/$Repo/pages" @{
    cname          = "www.zolpan-tarbes.fr"
    https_enforced = $true
  } | Out-Null
  "domaine www.zolpan-tarbes.fr pose, HTTPS force"
} catch {
  "domaine non pose automatiquement : a faire dans Settings > Pages"
}

# --- 5. etat ---
$pages = AppelApi "GET" "/repos/$Utilisateur/$Repo/pages" $null
""
"URL Pages   : " + $pages.html_url
"statut      : " + $pages.status
"domaine     : " + $pages.cname
"HTTPS       : " + $pages.https_enforced
""
"Le premier deploiement prend une a deux minutes."
"Ensuite : DNS chez le registrar -> A 185.199.108.153 / .109.154 / .110.155 / .111.156"
"                              -> CNAME www $Utilisateur.github.io"

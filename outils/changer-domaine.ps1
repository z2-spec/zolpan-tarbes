param(
  [Parameter(Mandatory = $true)]
  [string]$Domaine,

  # Domaine actuellement ecrit dans les fichiers. Si absent, il est lu dans
  # sitemap.xml : c'est la source de verite du canonique.
  [string]$Ancien
)

# Reecrit l'URL canonique dans tous les fichiers qui la portent en dur :
# sitemap.xml, robots.txt, og:url, og:image, twitter:image et les blocs JSON-LD.
#
# -Domaine accepte trois formes :
#   zolpan-tarbes.fr
#   www.zolpan-tarbes.fr
#   https://z2-spec.github.io/zolpan-tarbes
# Une forme sans schema devient https://www.<domaine> ; une forme avec schema
# est prise telle quelle, ce qui couvre les hebergements en sous-dossier.

$ErrorActionPreference = "Stop"
$racine = Split-Path -Parent $PSScriptRoot
$enc = New-Object System.Text.UTF8Encoding($false)

function Normaliser([string]$v) {
  $v = $v.Trim().TrimEnd('/')
  if ($v -match '^https?://') { return $v }
  $v = $v -replace '^www\.', ''
  return "https://www.$v"
}

$nouveau = Normaliser $Domaine

if (-not $Ancien) {
  $sm = Join-Path $racine "sitemap.xml"
  if (-not (Test-Path $sm)) { throw "sitemap.xml introuvable : passer -Ancien explicitement." }
  $s = [System.IO.File]::ReadAllText($sm, $enc)
  $m = [regex]::Match($s, '<loc>(https?://[^/]+(?:/[^<]*?)?)(?:/|/[a-z0-9-]+\.html)?</loc>')
  if (-not $m.Success) { throw "URL canonique illisible dans sitemap.xml : passer -Ancien explicitement." }
  # On garde le prefixe commun a toutes les <loc>, sans le nom de fichier.
  $locs = [regex]::Matches($s, '<loc>(.*?)</loc>') | ForEach-Object { $_.Groups[1].Value }
  $prefixe = $locs[0]
  foreach ($l in $locs) {
    while (-not $l.StartsWith($prefixe)) { $prefixe = $prefixe.Substring(0, $prefixe.Length - 1) }
  }
  $Ancien = $prefixe.TrimEnd('/')
} else {
  $Ancien = Normaliser $Ancien
}

if ($nouveau -eq $Ancien) {
  "URL identique ($nouveau), rien a faire."
  exit 0
}

$cibles = Get-ChildItem -LiteralPath $racine -Recurse -File |
  Where-Object { $_.Extension -in '.html', '.xml', '.txt' -and $_.FullName -notmatch '\\outils\\' }

$total = 0
$touches = 0
foreach ($f in $cibles) {
  $t = [System.IO.File]::ReadAllText($f.FullName, $enc)
  $n = ([regex]::Matches($t, [regex]::Escape($Ancien))).Count
  if ($n -eq 0) { continue }
  $t = $t.Replace($Ancien, $nouveau)
  [System.IO.File]::WriteAllText($f.FullName, $t, $enc)
  $total += $n
  $touches++
  "{0,-26} {1}" -f $f.Name, $n
}

""
"$total remplacements dans $touches fichiers ($($cibles.Count) verifies)."
"Ancien : $Ancien"
"Nouveau : $nouveau"
"Reste a faire : verifier sitemap.xml, robots.txt et une balise og:url."

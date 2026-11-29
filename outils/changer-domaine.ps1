param(
  [Parameter(Mandatory = $true)]
  [string]$Domaine
)

# Reecrit le domaine canonique dans tous les fichiers qui le portent en dur.
# Le domaine est aussi present dans les blocs JSON-LD et les balises og:.

$ErrorActionPreference = "Stop"
$racine = Split-Path -Parent $PSScriptRoot
$ancien = "https://www.zolpan-tarbes.fr"
$nouveau = "https://www." + ($Domaine -replace '^https?://', '' -replace '^www\.', '' -replace '/.*$', '')

if ($nouveau -eq $ancien) {
  "Domaine identique, rien a faire."
  exit 0
}

$cibles = Get-ChildItem -LiteralPath $racine -Recurse -File |
  Where-Object { $_.Extension -in '.html', '.xml', '.txt' -and $_.FullName -notmatch '\\outils\\' }

$total = 0
foreach ($f in $cibles) {
  $enc = New-Object System.Text.UTF8Encoding($false)
  $t = [System.IO.File]::ReadAllText($f.FullName, $enc)
  $n = ([regex]::Matches($t, [regex]::Escape($ancien))).Count
  if ($n -eq 0) { continue }
  $t = $t.Replace($ancien, $nouveau)
  [System.IO.File]::WriteAllText($f.FullName, $t, $enc)
  $total += $n
  "{0,-26} {1}" -f $f.Name, $n
}

""
"$total remplacements dans $($cibles.Count) fichiers verifies."
"Nouveau domaine : $nouveau"
"Reste a faire : verifier sitemap.xml, robots.txt et une balise og:url."

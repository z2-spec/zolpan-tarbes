# generer-fiches.ps1 - prerendu des 50 fiches produit
# ----------------------------------------------------------------------------
# produit.html?p=<slug> rendait la fiche en JavaScript : un robot ou un
# visiteur sans JS ne voyait que "Chargement..." et les 50 references
# partageaient une seule URL, un seul titre, une seule description.
#
# Ce script lit assets/produits-data.js (source unique du catalogue) et ecrit
# une page statique par reference dans p/<slug>.html, avec titre, description,
# canonique, Open Graph et JSON-LD propres. produit.js reste charge : il
# reprend la main pour le choix du conditionnement et l'ajout au panier.
#
# A relancer apres toute modification de produits-data.js :
#   powershell -ExecutionPolicy Bypass -File outils\generer-fiches.ps1
#
# Le chrome (topbar, entete, pied de page) est extrait de produit.html pour
# qu'il ne puisse pas deriver : une seule source de verite.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)
$inv = [Globalization.CultureInfo]::InvariantCulture

$BASE = "https://z2-spec.github.io/zolpan-tarbes"
$SRC = Join-Path $root "assets\produits-data.js"
$TPL = Join-Path $root "produits.html"
$OUT = Join-Path $root "p"

# ------------------------------------------------------------------ Lecture

$js = [IO.File]::ReadAllText($SRC, $utf8)

$photos = @{}
$rxPh = [regex]'(?m)^\s{4}(\w+):\s*"([^"]+)"'
foreach ($m in $rxPh.Matches(($js -split 'var PH = \{')[1].Split('}')[0])) {
    $photos[$m.Groups[1].Value] = $m.Groups[2].Value
}
if ($photos.Count -ne 6) { throw ("table PH : " + $photos.Count + " entrees au lieu de 6") }

$familles = @{}
$rxFam = [regex]'id:\s*"([^"]+)",\s*nom:\s*"([^"]+)",\s*court:\s*"([^"]+)"'
foreach ($m in $rxFam.Matches($js)) {
    $familles[$m.Groups[1].Value] = @{ nom = $m.Groups[2].Value; court = $m.Groups[3].Value }
}
if ($familles.Count -ne 6) { throw ("familles : " + $familles.Count + " au lieu de 6") }

# Un bloc = add({ ... });  Les champs sont sur une ligne, sauf condos.
$blocs = [regex]::Matches($js, '(?s)\r?\n  add\(\{(.*?)\r?\n  \}\);')
if ($blocs.Count -ne 50) { throw ("blocs produit : " + $blocs.Count + " au lieu de 50") }

function Champ([string]$bloc, [string]$nom) {
    # Les champs courts partagent une ligne (ref, nom, marque) : on ancre sur
    # le nom du champ precede d'un non-mot, pas sur le debut de ligne.
    $m = [regex]::Match($bloc, '(?<![\w])' + $nom + ':\s*"([^"]*)"')
    if (-not $m.Success) { throw ("champ " + $nom + " introuvable") }
    return $m.Groups[1].Value
}

$produits = New-Object System.Collections.Generic.List[object]

foreach ($b in $blocs) {
    $t = $b.Groups[1].Value

    $mPh = [regex]::Match($t, 'photo:\s*PH\.(\w+)')
    if (-not $mPh.Success) { throw "photo introuvable" }
    $clePhoto = $mPh.Groups[1].Value
    if (-not $photos.ContainsKey($clePhoto)) { throw ("photo inconnue : " + $clePhoto) }

    $atouts = New-Object System.Collections.Generic.List[string]
    $mA = [regex]::Match($t, 'atouts:\s*\[([^\]]*)\]')
    if (-not $mA.Success) { throw "atouts introuvables" }
    foreach ($x in [regex]::Matches($mA.Groups[1].Value, '"([^"]*)"')) {
        $atouts.Add($x.Groups[1].Value)
    }

    $condos = New-Object System.Collections.Generic.List[object]
    $mC = [regex]::Match($t, '(?s)condos:\s*\[(.*)\]')
    if (-not $mC.Success) { throw "condos introuvables" }
    foreach ($x in [regex]::Matches($mC.Groups[1].Value, 'vol:\s*"([^"]*)"\s*,\s*prix:\s*([0-9.]+)')) {
        $condos.Add([pscustomobject]@{
            vol  = $x.Groups[1].Value
            prix = [double]::Parse($x.Groups[2].Value, $inv)
        })
    }
    if ($condos.Count -lt 1) { throw "aucun conditionnement" }

    $ref = Champ $t "ref"
    $fam = Champ $t "famille"
    if (-not $familles.ContainsKey($fam)) { throw ("famille inconnue : " + $fam) }

    $produits.Add([pscustomobject]@{
        ref       = $ref
        slug      = $ref.ToLowerInvariant()
        nom       = (Champ $t "nom")
        marque    = (Champ $t "marque")
        famille   = $fam
        famNom    = $familles[$fam].nom
        famCourt  = $familles[$fam].court
        finition  = (Champ $t "finition")
        aspect    = (Champ $t "aspect")
        supports  = (Champ $t "supports")
        rendement = (Champ $t "rendement")
        teinte    = (Champ $t "teinte")
        photo     = $photos[$clePhoto]
        desc      = (Champ $t "desc")
        atouts    = $atouts
        condos    = $condos
    })
}

if (($produits | ForEach-Object { $_.slug } | Sort-Object -Unique).Count -ne 50) {
    throw "slugs dupliques"
}

# ------------------------------------------------------------------ Chrome

$l = [IO.File]::ReadAllLines($TPL, $utf8)
$iBody = -1; $iMain = -1; $iFoot = -1; $iClose = -1
for ($i = 0; $i -lt $l.Count; $i++) {
    if ($iBody -lt 0 -and $l[$i].Trim() -eq '<body>') { $iBody = $i }
    if ($iMain -lt 0 -and $l[$i].Trim() -eq '<main>') { $iMain = $i }
    if ($iFoot -lt 0 -and $l[$i] -match '<footer class="site-footer">') { $iFoot = $i }
    if ($iClose -lt 0 -and $l[$i].Trim() -eq '</body>') { $iClose = $i }
}
if ($iBody -lt 0 -or $iMain -lt 0 -or $iFoot -lt 0 -or $iClose -lt 0) {
    throw "reperes body/main/footer introuvables dans le gabarit"
}
if (-not ($iBody -lt $iMain -and $iMain -lt $iFoot -and $iFoot -lt $iClose)) {
    throw "ordre body/main/footer/body-close inattendu dans le gabarit"
}

# Deux morceaux distincts : ce qui precede <main> (barre haute, en-tete, menu)
# et ce qui le suit (pied de page, scripts). Les joindre en un seul bloc
# placait le pied de page AVANT le contenu : la fiche produit s'affichait
# sous le pied de page.
$chromeTete = ($l[($iBody + 1)..($iMain - 1)] -join "`n")
$chromePied = ($l[$iFoot..($iClose - 1)] -join "`n")
foreach ($bloc in @('chromeTete', 'chromePied')) {
    $v = Get-Variable -Name $bloc -ValueOnly
    $v = [regex]::Replace($v, 'href="(?!https?:|tel:|mailto:|#|data:)', 'href="../')
    $v = [regex]::Replace($v, 'src="(?!https?:|data:)', 'src="../')
    if ($v -match 'href="\.\./\.\./') { throw ("double prefixe dans " + $bloc) }
    Set-Variable -Name $bloc -Value $v
}

# ------------------------------------------------------------------ Outils

function Esc([string]$s) {
    if ($null -eq $s) { return "" }
    return $s.Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;')
}
function A([string]$s) { return (Esc $s).Replace('"', '&quot;') }
function J([string]$s) {
    if ($null -eq $s) { return "" }
    return $s.Replace('\', '\\').Replace('"', '\"')
}
function Eur([double]$n) {
    return $n.ToString('0.00', $inv).Replace('.', ',') + ' €'
}

# Conseil du magasin, par famille. Texte propre à chaque famille : une fiche
# ne doit pas être un gabarit vide avec un nom différent.
$conseils = @{
    'interieur'   = "Sur un plâtre neuf, une sous-couche puis deux couches fines valent mieux qu'une couche épaisse : le film sèche uniformément et la teinte ne marbre pas. Sur une ancienne peinture lessivable, un ponçage léger au 120 suffit à donner l'accroche."
    'facade'      = "Une façade se traite par le haut : on commence par les corniches et les tableaux, on finit par le bas. Par temps chaud, on peint le matin ou en fin d'après-midi, jamais en plein soleil : le film tire trop vite et laisse des raccords."
    'bois-metal'  = "Le bois et le métal demandent un support propre et dégraissé avant tout. Sur métal, une couche d'accrochage anticorrosion avant la finition ; sur bois extérieur, un fond dur avant laque ou lasure."
    'sols'        = "Un sol se prépare avant d'être peint : dépoussiéré, dégraissé, et toujours un primaire d'accrochage si le support poudre ou s'il est carrelé. Respecter le temps de recouvrement indiqué sur le pot : c'est lui qui décide de la tenue."
    'revetements' = "Un mur fissuré se répare avant de se couvrir. La toile de verre ponte les microfissures, elle ne les supprime pas : on rebouche les trous, on laisse sécher, puis on pose. Le papier intissé se décolle à sec, sans trempage."
    'preparation' = "L'outillage fait la moitié du résultat. Un rouleau qui peluche dans la première couche se voit sous la lumière rasante ; un bac stable évite de repeindre la bâche. Le magasin tient les trois grains d'abrasif et les largeurs de pinceau qui vont avec."
}

# ------------------------------------------------------------------ Gabarit

$HEAD = @'
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{TITRE}}</title>
<meta name="description" content="{{DESC}}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#0b0d0b">
<link rel="canonical" href="{{CANON}}">
<meta property="og:type" content="product">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{{OGTITRE}}">
<meta property="og:description" content="{{OGDESC}}">
<meta property="og:site_name" content="Zolpan Tarbes">
<meta property="og:url" content="{{CANON}}">
<meta property="og:image" content="{{OGIMG}}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="720">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{{OGTITRE}}">
<meta name="twitter:description" content="{{OGDESC}}">
<meta name="twitter:image" content="{{OGIMG}}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23009640'/%3E%3Cpath d='M18 18h28L18 46h28' fill='none' stroke='%23fff' stroke-width='7' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E">
<script>document.documentElement.classList.add("js")</script>
<link rel="stylesheet" href="../assets/fonts/inter.css">
<link rel="stylesheet" href="../assets/styles.css">
<script type="application/ld+json" data-fiche="1">{{JSONLD}}</script>
</head>
<body data-produit="{{SLUG}}" data-racine="../">
'@

# Le pied de page et les scripts communs viennent du gabarit (chromePied).
# Les fiches ajoutent produit.js, absent de produits.html.
$FOOT = @'
<script src="../assets/produit.js" defer></script>
</body>
</html>
'@

$ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'

# ------------------------------------------------------------------ Ecriture

if (-not (Test-Path $OUT)) { New-Item -ItemType Directory -Path $OUT | Out-Null }

$n = 0
foreach ($p in $produits) {

    $canon = $BASE + "/p/" + $p.slug + ".html"
    $img   = $BASE + "/" + $p.photo + "-1280.jpg"

    # Titre et description. La marque n'est repetee que si elle n'est pas
    # Zolpan : "Papier peint intisse uni · Tollens — Zolpan Tarbes" et non
    # "Peinture mate interieure · Zolpan — Zolpan Tarbes".
    $court = $p.nom
    if ($p.marque -ne "Zolpan") { $court = $court + " · " + $p.marque }
    $titre = $court + " — Zolpan Tarbes"

    # Description : on coupe de preference a une fin de phrase sous 158
    # caracteres, sinon au dernier mot. Une meta coupee en plein mot s'affiche
    # mal dans les resultats.
    $desc = $p.desc
    if ($desc.Length -gt 158) {
        $lim = 157
        $fin = -1
        foreach ($sep in @(". ", " ! ", " ? ")) {
            $k = $desc.LastIndexOf($sep, $lim)
            if ($k -gt $fin) { $fin = $k }
        }
        if ($fin -ge 90) {
            $desc = $desc.Substring(0, $fin + 1)
        } else {
            $x = $desc.Substring(0, $lim)
            $iCut = $x.LastIndexOf(' ')
            if ($iCut -gt 90) { $x = $x.Substring(0, $iCut) }
            $x = $x.TrimEnd([char[]]@(',', ';', ':', ' ', '—', '-'))
            if ($x -notmatch '[.!?…]$') { $x = $x + "…" }
            $desc = $x
        }
    }
    $ogd = $p.aspect + " · " + $p.rendement + ". Retrait au comptoir du magasin de Tarbes."

    # JSON-LD : magasin, produit avec une offre par conditionnement, fil d'Ariane.
    $offres = New-Object System.Collections.Generic.List[string]
    foreach ($c in $p.condos) {
        $offres.Add('{"@type":"Offer","name":"' + (J ($p.nom + " — " + $c.vol)) +
            '","price":"' + $c.prix.ToString('0.00', $inv) + '","priceCurrency":"EUR"' +
            ',"availability":"https://schema.org/InStock","url":"' + $canon + '"' +
            ',"seller":{"@id":"' + $BASE + '/#magasin"}}')
    }

    $jsonld = '{"@context":"https://schema.org","@graph":[' +
        '{"@type":["HardwareStore","PaintStore"],"@id":"' + $BASE + '/#magasin"' +
        ',"name":"Zolpan Tarbes","url":"' + $BASE + '/"' +
        ',"address":{"@type":"PostalAddress","streetAddress":"Chemin de Cognac"' +
        ',"postalCode":"65000","addressLocality":"Tarbes"' +
        ',"addressRegion":"Occitanie","addressCountry":"FR"' +
        '},"telephone":"+33562518080","faxNumber":"+33562937851"},' +
        '{"@type":"Product","@id":"' + $canon + '#produit"' +
        ',"name":"' + (J $p.nom) + '"' +
        ',"sku":"' + (J $p.ref) + '"' +
        ',"brand":{"@type":"Brand","name":"' + (J $p.marque) + '"}' +
        ',"category":"' + (J $p.famNom) + '"' +
        ',"description":"' + (J $p.desc) + '"' +
        ',"image":"' + $img + '"' +
        ',"url":"' + $canon + '"' +
        ',"offers":[' + ($offres -join ',') + ']},' +
        '{"@type":"BreadcrumbList","itemListElement":[' +
        '{"@type":"ListItem","position":1,"name":"Accueil","item":"' + $BASE + '/"},' +
        '{"@type":"ListItem","position":2,"name":"' + (J $p.famNom) + '","item":"' + $BASE + '/produits.html#fam-' + $p.famille + '"},' +
        '{"@type":"ListItem","position":3,"name":"' + (J $p.nom) + '","item":"' + $canon + '"}' +
        ']}]}'

    # Conditionnements prerendus : memes boutons que ceux que produit.js
    # reconstruit au chargement, pour que le prix soit lisible sans JS.
    $sbCondo = New-Object System.Text.StringBuilder
    $iC = 0
    foreach ($c in $p.condos) {
        $on = ""
        if ($iC -eq 0) { $on = " is-on" }
        $chk = "false"
        if ($iC -eq 0) { $chk = "true" }
        [void]$sbCondo.Append('<button type="button" class="condo' + $on + '" role="radio" aria-checked="' + $chk + '">')
        [void]$sbCondo.Append('<span class="condo-vol">' + (Esc $c.vol) + '</span>')
        [void]$sbCondo.Append('<span class="condo-prix">' + (Eur $c.prix) + '</span></button>')
        $iC++
    }

    # Atouts
    $sbAtout = New-Object System.Text.StringBuilder
    foreach ($a in $p.atouts) {
        [void]$sbAtout.Append('<li>' + $ICON + '<span>' + (Esc $a) + '</span></li>')
    }

    # Caracteristiques : memes lignes que rendSpecs() dans produit.js.
    $specs = @(
        @("Marque", $p.marque),
        @("Famille", $p.famNom),
        @("Finition", $p.finition),
        @("Aspect", $p.aspect),
        @("Supports", $p.supports),
        @("Rendement", $p.rendement),
        @("Teinte", $p.teinte),
        @("Référence", $p.ref)
    )
    $sbSpec = New-Object System.Text.StringBuilder
    foreach ($s in $specs) {
        if (-not $s[1] -or $s[1] -eq "—") { continue }
        [void]$sbSpec.Append('<tr><th scope="row">' + (Esc $s[0]) + '</th><td>' + (Esc $s[1]) + '</td></tr>')
    }

    # Table des conditionnements : prix lisibles par un robot.
    $sbTarif = New-Object System.Text.StringBuilder
    foreach ($c in $p.condos) {
        [void]$sbTarif.Append('<tr><th scope="row">' + (Esc $c.vol) + '</th><td>' + (Eur $c.prix) + ' TTC</td></tr>')
    }

    # Voisines de la meme famille, quatre au plus.
    $sims = @($produits | Where-Object { $_.famille -eq $p.famille -and $_.ref -ne $p.ref } | Select-Object -First 4)
    $sbSim = New-Object System.Text.StringBuilder
    foreach ($q in $sims) {
        $qmin = ($q.condos | Measure-Object -Property prix -Minimum).Minimum
        $multi = ""
        if ($q.condos.Count -gt 1) { $multi = '<span class="pcard-des">dès</span> ' }
        [void]$sbSim.Append('<article class="pcard pcard--mini">')
        [void]$sbSim.Append('<a class="pcard-media" href="' + $q.slug + '.html" aria-label="' + (A $q.nom) + '">')
        [void]$sbSim.Append('<img src="../' + $q.photo + '-480.jpg" alt="" width="480" height="270" loading="lazy" decoding="async"></a>')
        [void]$sbSim.Append('<div class="pcard-body">')
        [void]$sbSim.Append('<p class="pcard-marque">' + (Esc $q.marque) + ' · ' + (Esc $q.finition) + '</p>')
        [void]$sbSim.Append('<h3 class="pcard-nom"><a href="' + $q.slug + '.html">' + (Esc $q.nom) + '</a></h3>')
        [void]$sbSim.Append('<p class="pcard-prix">' + $multi + (Eur $qmin) + '<span class="pcard-ttc">TTC</span></p>')
        [void]$sbSim.Append('</div></article>')
    }
    $simTitre = "Dans la famille " + $p.famNom.ToLowerInvariant()

    $conseil = $conseils[$p.famille]
    if (-not $conseil) { throw ("conseil manquant pour " + $p.famille) }

    $corps = @'
<main>

  <div class="wrap">
    <nav class="breadcrumb breadcrumb--light" aria-label="Fil d'Ariane" id="fil">
      <a href="../index.html">Accueil</a>
      <span aria-hidden="true">/</span>
      <a href="../produits.html#fam-{{FAMILLE}}">{{FAMNOM}}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page" id="fil-nom">{{NOM}}</span>
    </nav>
  </div>

  <section class="pdp" id="pdp" aria-busy="false">
    <div class="wrap pdp-grid">

      <div class="pdp-media">
        <figure class="pdp-figure">
          <img id="pdp-img" src="../{{PHOTO}}-800.jpg" srcset="../{{PHOTO}}-480.jpg 480w, ../{{PHOTO}}-800.jpg 800w, ../{{PHOTO}}-1280.jpg 1280w" sizes="(max-width:860px) 92vw, 520px" alt="{{ALT}}" width="800" height="450" decoding="async">
        </figure>
        <p class="pdp-legend">
          Rendu de finition : l'aspect du film, pas le conditionnement livré.
        </p>
      </div>

      <div class="pdp-info">
        <p class="pdp-marque" id="pdp-marque">{{MARQUE}} · {{FINITION}}</p>
        <h1 id="pdp-nom">{{NOM}}</h1>
        <p class="pdp-accroche" id="pdp-accroche">{{ASPECT}} · {{SUPPORTS}}</p>

        <p class="pdp-ref">Référence <span id="pdp-ref">{{REF}}</span></p>

        <div class="pdp-condos" role="radiogroup" aria-label="Conditionnement" id="pdp-condos">{{CONDOS}}</div>

        <div class="pdp-achat">
          <div class="pdp-qte">
            <button type="button" class="pdp-step" data-step="-1" aria-label="Diminuer la quantité">−</button>
            <input type="number" id="pdp-qte" value="1" min="1" max="99" step="1" aria-label="Quantité">
            <button type="button" class="pdp-step" data-step="1" aria-label="Augmenter la quantité">+</button>
          </div>
          <button type="button" class="btn btn--lg" id="pdp-add">Ajouter au panier</button>
        </div>

        <p class="pdp-prix"><span id="pdp-prix">{{PRIX}}</span> <span class="pdp-ttc">TTC · prix de comptoir indicatif</span></p>

        <ul class="pdp-args">
          <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Retrait au comptoir sous 2 h ouvrées</li>
          <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Remise professionnelle appliquée sur place</li>
          <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Mise à la teinte et échantillon au magasin</li>
        </ul>

        <a class="pdp-phone" href="tel:+33562518080">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2Z"/></svg>
          Une question sur ce produit ? 05 62 51 80 80
        </a>
      </div>

    </div>
  </section>

  <section class="section section--soft">
    <div class="wrap">
      <div class="pdp-cols">

        <div class="pdp-block">
          <h2>Le produit</h2>
          <p id="pdp-desc" class="lede">{{DESC}}</p>
          <ul class="pdp-atouts" id="pdp-atouts">{{ATOUTS}}</ul>
        </div>

        <div class="pdp-block">
          <h2>Caractéristiques</h2>
          <table class="pdp-specs">
            <tbody id="pdp-specs">{{SPECS}}</tbody>
          </table>
        </div>

      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="pdp-cols">

        <div class="pdp-block">
          <h2>Conditionnements et prix</h2>
          <table class="pdp-specs">
            <tbody>{{TARIFS}}</tbody>
          </table>
          <p class="lede" style="margin-top:14px; font-size:15px;">
            Prix de comptoir indicatifs, remise professionnelle appliquée au magasin.
            Retrait au comptoir sous 2 h ouvrées, Chemin de Cognac à Tarbes.
          </p>
        </div>

        <div class="pdp-block">
          <h2>Le conseil du magasin</h2>
          <p class="lede" style="font-size:16px;">{{CONSEIL}}</p>
        </div>

      </div>
    </div>
  </section>

  <section class="section" id="pdp-similaire-sec">
    <div class="wrap">
      <div class="section-head">
        <h2 id="pdp-fam-titre">À voir aussi</h2>
      </div>
      <div class="shop-grid shop-grid--mini" id="pdp-similaires">{{SIMS}}</div>
    </div>
  </section>

</main>
'@

    $alt = $p.nom + " — rendu de finition " + $p.aspect.ToLowerInvariant()

    $corps = $corps.
        Replace('{{FAMILLE}}', $p.famille).
        Replace('{{FAMNOM}}', (Esc $p.famNom)).
        Replace('{{NOM}}', (Esc $p.nom)).
        Replace('{{PHOTO}}', $p.photo).
        Replace('{{ALT}}', (A $alt)).
        Replace('{{MARQUE}}', (Esc $p.marque)).
        Replace('{{FINITION}}', (Esc $p.finition)).
        Replace('{{ASPECT}}', (Esc $p.aspect)).
        Replace('{{SUPPORTS}}', (Esc $p.supports)).
        Replace('{{REF}}', (Esc $p.ref)).
        Replace('{{CONDOS}}', $sbCondo.ToString()).
        Replace('{{PRIX}}', (Eur $p.condos[0].prix)).
        Replace('{{DESC}}', (Esc $p.desc)).
        Replace('{{ATOUTS}}', $sbAtout.ToString()).
        Replace('{{SPECS}}', $sbSpec.ToString()).
        Replace('{{TARIFS}}', $sbTarif.ToString()).
        Replace('{{CONSEIL}}', (Esc $conseil)).
        Replace('{{SIMS}}', $sbSim.ToString())

    $tete = $HEAD.
        Replace('{{TITRE}}', (A $titre)).
        Replace('{{DESC}}', (A $desc)).
        Replace('{{CANON}}', $canon).
        Replace('{{OGTITRE}}', (A $titre)).
        Replace('{{OGDESC}}', (A $ogd)).
        Replace('{{OGIMG}}', $img).
        Replace('{{JSONLD}}', $jsonld).
        Replace('{{SLUG}}', $p.slug)

    $html = $tete + "`n" + $chromeTete + "`n" + $corps + "`n" + $chromePied + "`n" + $FOOT

    # Aucun jeton non substitue ne doit partir en production.
    if ($html -match '\{\{[A-Z]+\}\}') {
        throw ("jeton non substitue dans " + $p.slug + " : " + $Matches[0])
    }

    [IO.File]::WriteAllText((Join-Path $OUT ($p.slug + ".html")), $html, $utf8)
    $n++
}

Write-Host ("fiches generees : " + $n + " dans p\")
Write-Host ("familles : " + (($produits | Group-Object famille | ForEach-Object { $_.Name + "=" + $_.Count }) -join ", "))

# ------------------------------------------------------------------ Sitemap
# Le sitemap suit le catalogue : les fiches p/<slug>.html y entrent, l'ancienne
# URL unique produit.html en sort (elle ne sert plus que de redirection).
$sm = Join-Path $root "sitemap.xml"
$smTxt = [IO.File]::ReadAllText($sm, $utf8)
$date = (Get-Item $SRC).LastWriteTime.ToString("yyyy-MM-dd")

$gardes = New-Object System.Collections.Generic.List[string]
foreach ($b in [regex]::Matches($smTxt, '(?s)<url>.*?</url>')) {
    if ($b.Value -match '<loc>[^<]*/(produit\.html|p/[^<]*\.html)</loc>') { continue }
    $gardes.Add($b.Value.Trim())
}

$sb = New-Object System.Text.StringBuilder
[void]$sb.Append('<?xml version="1.0" encoding="UTF-8"?>' + "`n")
[void]$sb.Append('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "`n")
foreach ($g in $gardes) { [void]$sb.Append("  " + $g + "`n") }
foreach ($p in $produits) {
    [void]$sb.Append("  <url>`n")
    [void]$sb.Append("    <loc>" + $BASE + "/p/" + $p.slug + ".html</loc>`n")
    [void]$sb.Append("    <lastmod>" + $date + "</lastmod>`n")
    [void]$sb.Append("    <changefreq>monthly</changefreq>`n")
    [void]$sb.Append("    <priority>0.7</priority>`n")
    [void]$sb.Append("  </url>`n")
}
[void]$sb.Append("</urlset>`n")
[IO.File]::WriteAllText($sm, $sb.ToString(), $utf8)

Write-Host ("sitemap : " + ($gardes.Count + $produits.Count) + " URLs (" + $gardes.Count + " pages + " + $produits.Count + " fiches)")
Write-Host "penser a relancer outils\securite.ps1 : les fiches sont ecrites sans CSP."

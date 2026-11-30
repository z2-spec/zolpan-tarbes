# Deployment - Zolpan Tarbes

Static site: 65 pages (15 at the root, 50 product pages under `p/`), one
stylesheet, no framework, no database, no server code. Drop the contents of
`zolpan-tarbes-deploy.zip` at the web root and it runs.

## The artifact

`D:\zolpan-tarbes-deploy.zip` - forward-slash paths, `index.html` at the root.
Rebuild it after any edit:

```powershell
$src   = "D:\zolpan-tarbes"
$stage = "C:\Users\delim\AppData\Local\Temp\opencode\deploy"
$zip   = "D:\zolpan-tarbes-deploy.zip"
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory $stage | Out-Null
Copy-Item "$src\*" $stage -Recurse
foreach ($j in 'README.md','FILL.md','DEPLOIEMENT.md','GITHUB.md','SKILLS.md',
               'SECURITE.md','SECURITE-CLOUDFLARE.md','.git','.github','outils') {
  Remove-Item (Join-Path $stage $j) -Recurse -Force -ErrorAction SilentlyContinue
}
Remove-Item $zip -Force -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$fs = [System.IO.File]::Open($zip, [System.IO.FileMode]::CreateNew)
$a = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create)
Get-ChildItem $stage -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($stage.Length + 1).Replace('\','/')
  $e = $a.CreateEntry($rel, [System.IO.Compression.CompressionLevel]::Optimal)
  $o = $e.Open(); $i = [System.IO.File]::OpenRead($_.FullName); $i.CopyTo($o); $i.Dispose(); $o.Dispose()
}
$a.Dispose(); $fs.Dispose()
```

`Compress-Archive` and `ZipFile::CreateFromDirectory` both write `\` separators
on Windows PowerShell 5.1, which breaks on any Linux host. The loop above forces
`/` - keep it.

## Product pages are generated

`p/<slug>.html` is not hand-written. `assets/produits-data.js` is the single
source of truth (50 products, 6 families); `outils\generer-fiches.ps1` renders
the 50 pages and `sitemap.xml` from it.

After any change to `assets/produits-data.js`:

```powershell
powershell -ExecutionPolicy Bypass -File D:\zolpan-tarbes\outils\generer-fiches.ps1
powershell -ExecutionPolicy Bypass -File D:\zolpan-tarbes\outils\securite.ps1
powershell -ExecutionPolicy Bypass -File D:\zolpan-tarbes\outils\verifier-securite.ps1
```

Order matters: the generator writes heads without a CSP, `securite.ps1` re-poses
the CSP meta on all 65 pages, and `verifier-securite.ps1` refuses to pass unless
every `p/` page carries exactly one canonical, one `<h1>`, a unique title, and
the sitemap lists all 62 indexable URLs. Never edit a file under `p/` by hand -
the next run overwrites it.

The slug is the product reference in lower case (`ZI-MAT-01` ->
`p/zi-mat-01.html`). `produit.html?p=<slug>` still answers, but only as a
`noindex` redirect shim for old links.

## Domain

`zolpan-tarbes.fr` is **free** as of 29 November 2026 (AFNIC RDAP returns 404;
`zolpan.fr` belongs to CROMOLOGY SERVICES and returns a full record, so the
check is reliable).

| Registrar | `.fr` / year | Notes |
|---|---|---|
| OVH | 8–12 € | French, pairs with a Perso plan |
| Infomaniak | 10–14 € | Swiss, French support, green hosting |
| Gandi | 12–16 € | clean interface, no upsell |

Do not register the domain on a marketplace (Sedo, Dan, GoDaddy auctions) — a
new `.fr` should cost under 15 € the first year.

## Route A — Netlify Drop (fastest, free)

1. `app.netlify.com/drop`
2. Drag the **folder** that holds the extracted zip contents.
3. Live on `something.netlify.app` in under a minute.
4. `Domain settings → Add custom domain` → `zolpan-tarbes.fr`.
5. At the registrar, create the records Netlify shows: `A @ → 75.2.60.5`
   and `CNAME www → <site>.netlify.app`.
6. HTTPS issues itself (Let's Encrypt, a few minutes).

Re-deploying = drop the folder again. `.htaccess` is ignored here; Netlify
handles HTTPS, compression and cache headers on its own.

## Route B — Cloudflare Pages (free, best CDN)

1. `dash.cloudflare.com → Workers & Pages → Create → Pages → Upload assets`
2. Project name `zolpan-tarbes`, upload the extracted contents, **Deploy**.
3. `Custom domains → Set up a domain` → `zolpan-tarbes.fr`.
4. If the domain's nameservers are not already on Cloudflare, move them there.

## Route C — OVH / Infomaniak (the `.htaccess` works here)

1. Buy `zolpan-tarbes.fr` + a Perso / Hébergement Web plan.
2. Open the FTP credentials in the manager.
3. Connect with FileZilla to the `www/` folder.
4. **Delete the host's default `index.html`.**
5. Upload the **contents** of the zip into `www/` — `www/index.html` must exist.
6. Enable the free SSL certificate and force HTTP → HTTPS.

`.htaccess` then applies HTTPS, compression, security headers and asset caching.

## After upload — the five-minute check

| URL | Expected |
|---|---|
| `/` | the store page, green header, map |
| `/sitemap.xml` | XML, 10 `<loc>` |
| `/robots.txt` | contains `Sitemap:` |
| `/assets/og.png` | 1200 × 630 image |
| `/plans-3d.html` | map loads its tiles |

Then register the site in Google Search Console and submit `sitemap.xml`.

## If the domain is not `zolpan-tarbes.fr`

The domain is hard-coded in `sitemap.xml`, `robots.txt`, `og:url`, `og:image`,
`twitter:image` and every JSON-LD block. One command rewrites all of it:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File "C:\Users\delim\Desktop\zolpan-tarbes\outils\changer-domaine.ps1" `
  -Domaine "mon-nouveau-domaine.fr"
```

It rewrites the 15 files, reports how many replacements it made, and leaves
`localhost:4174` preview URLs alone.

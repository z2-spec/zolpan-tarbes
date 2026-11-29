/**
 * Cloudflare Pages Function — portier du site Zolpan Tarbes.
 *
 * S'exécute devant chaque requête servie. Trois rôles :
 *   1. refuser ce qui n'a aucune raison d'arriver sur un site statique
 *      (méthodes d'écriture, balayage de chemins, agents d'analyse) ;
 *   2. freiner les rafales par adresse IP ;
 *   3. reposer les en-têtes de sécurité sur la réponse, y compris quand une
 *      page a été servie depuis le cache d'un autre chemin.
 *
 * Ce fichier n'est actif que sur Cloudflare Pages. Sur GitHub Pages il est
 * publié comme un fichier texte et ne s'exécute pas.
 *
 * Limite connue : le compteur de débit vit dans la mémoire de l'instance.
 * Cloudflare en démarre plusieurs par centre de données et les recycle, donc
 * ce frein arrête une rafale naive, pas une attaque distribuée. La vraie
 * limitation se règle dans le tableau de bord, onglet Security → WAF →
 * Rate limiting rules (voir SECURITE-CLOUDFLARE.md).
 */

const METH = new Set(["GET", "HEAD", "OPTIONS"]);

/* Un site vitrine ne reçoit jamais d'écriture. Refuser POST/PUT/DELETE en
   amont ferme d'un coup toute tentative d'injection par corps de requête. */
const TAILLE_MAX = 32 * 1024;

const AGENTS_INDESIRABLES =
  /(sqlmap|nikto|nmap|masscan|zgrab|zmeu|acunetix|nessus|openvas|qualys|dirbuster|dirb|gobuster|feroxbuster|wfuzz|ffuf|nuclei|hydra|medusa|wpscan|joomscan|droopescan|whatweb|nuclei|libwww-perl|python-requests|python-urllib|go-http-client|java\/|okhttp|curl\/|wget\/|scrapy|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider)/i;

/* Chemins qu'un site statique ne sert jamais : leur présence signifie un
   balayage automatisé à la recherche d'un panneau d'administration. */
const SONDE =
  /(^|\/)(wp-admin|wp-login|wp-content|wp-includes|wp-json|xmlrpc\.php|phpmyadmin|pma|adminer|myadmin|\.env|\.git|\.svn|\.hg|\.aws|\.ssh|\.htaccess|\.htpasswd|config\.json|config\.php|backup|backups|dump|database|vendor|node_modules|cgi-bin|server-status|actuator|solr|jenkins|\.well-known\/acme-challenge\/\.\.)(\/|$|\.)/i;

const EXTENSION_SERVEUR = /\.(php|phtml|php3|php4|php5|phar|asp|aspx|ashx|asmx|jsp|jspx|do|action|cgi|pl|py|rb|sh|exe|dll|so|bat|cmd|ps1|sql|bak|old|swp|log|ini|conf|yml|yaml)$/i;

const FENETRE_MS = 60_000;
const PLAFOND = 150;
const MAX_IPS = 5000;

const compteurs = new Map();

function rafaleExcessive(request) {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for") ||
    "inconnu";
  const maintenant = Date.now();
  let entree = compteurs.get(ip);

  if (!entree || maintenant - entree.debut > FENETRE_MS) {
    entree = { debut: maintenant, n: 0 };
    compteurs.set(ip, entree);
  }
  entree.n += 1;

  /* Le dictionnaire ne doit pas devenir une fuite de mémoire : au-delà de
     MAX_IPS on jette les fenêtres expirées, et si cela ne suffit pas on
     repart de zéro plutôt que de gonfler sans fin. */
  if (compteurs.size > MAX_IPS) {
    for (const [cle, valeur] of compteurs) {
      if (maintenant - valeur.debut > FENETRE_MS) compteurs.delete(cle);
    }
    if (compteurs.size > MAX_IPS) compteurs.clear();
  }

  return entree.n > PLAFOND;
}

function estSonde(pathname) {
  let chemin = pathname;
  try {
    chemin = decodeURIComponent(pathname);
  } catch {
    return true; // encodage invalide : aucun client légitime n'en produit
  }
  if (chemin.includes("\0")) return true;
  if (chemin.includes("..")) return true;
  if (SONDE.test(chemin)) return true;
  if (EXTENSION_SERVEUR.test(chemin)) return true;
  return false;
}

function refus(statut, message, extra) {
  const entetes = Object.assign(
    {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
    extra || {}
  );
  return new Response(message, { status: statut, headers: entetes });
}

function poserEntetes(entetes) {
  entetes.set(
    "Content-Security-Policy",
    "default-src 'self'; base-uri 'self'; object-src 'none'; " +
      "script-src 'self' 'sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U='; " +
      "style-src 'self' 'unsafe-inline'; font-src 'self' data:; " +
      "img-src 'self' data: https://data.geopf.fr; connect-src 'self'; " +
      "media-src 'self'; worker-src 'none'; frame-src 'none'; " +
      "frame-ancestors 'none'; form-action 'self'; manifest-src 'self'; " +
      "upgrade-insecure-requests"
  );
  entetes.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  entetes.set("X-Content-Type-Options", "nosniff");
  entetes.set("X-Frame-Options", "DENY");
  entetes.set("Referrer-Policy", "strict-origin-when-cross-origin");
  entetes.set(
    "Permissions-Policy",
    "accelerometer=(), ambient-light-sensor=(), autoplay=(), battery=(), " +
      "bluetooth=(), camera=(), display-capture=(), encrypted-media=(), " +
      "geolocation=(), gyroscope=(), hid=(), idle-detection=(), " +
      "interest-cohort=(), magnetometer=(), microphone=(), midi=(), " +
      "payment=(), picture-in-picture=(), publickey-credentials-get=(), " +
      "screen-wake-lock=(), serial=(), speaker-selection=(), sync-xhr=(), " +
      "usb=(), web-share=(), xr-spatial-tracking=()"
  );
  entetes.set("Cross-Origin-Opener-Policy", "same-origin");
  entetes.set("Cross-Origin-Resource-Policy", "same-origin");
  entetes.set("X-Permitted-Cross-Domain-Policies", "none");
  entetes.set("X-DNS-Prefetch-Control", "off");
  entetes.set("X-Download-Options", "noopen");
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  if (!METH.has(request.method.toUpperCase())) {
    return refus(405, "Méthode non autorisée", { Allow: "GET, HEAD, OPTIONS" });
  }

  if (request.method.toUpperCase() === "OPTIONS") {
    return new Response(null, { status: 204, headers: { Allow: "GET, HEAD, OPTIONS" } });
  }

  if (estSonde(url.pathname)) {
    return refus(404, "Introuvable");
  }

  const agent = request.headers.get("user-agent") || "";
  if (!agent || AGENTS_INDESIRABLES.test(agent)) {
    return refus(403, "Accès refusé");
  }

  const longueur = Number(request.headers.get("content-length") || 0);
  if (longueur > TAILLE_MAX) {
    return refus(413, "Requête trop volumineuse");
  }

  if (rafaleExcessive(request)) {
    return refus(429, "Trop de requêtes", { "Retry-After": "60" });
  }

  let reponse;
  try {
    reponse = await next();
  } catch {
    /* Aucune trace d'exécution ne remonte au visiteur : le détail part dans
       les journaux Cloudflare, le client reçoit une page neutre. */
    return refus(500, "Erreur interne");
  }

  const sortie = new Response(reponse.body, reponse);
  poserEntetes(sortie.headers);
  if (url.pathname.endsWith(".html") || url.pathname === "/") {
    sortie.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  }
  return sortie;
}

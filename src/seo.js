import { formatWhatsNewDate, whatsNew } from "./whatsnew/whatsNew.js";

// The canonical origin. GitHub Pages still serves the build at
// eireq.github.io, but that host 301s here, so every canonical link, og:url,
// sitemap entry and JSON-LD @id has to name this one or search engines are
// told the same page lives at two addresses.
export const SITE = "https://eire.sk";

// The visitor counter's site code, read from the same two places
// `src/home/visitorCounter.js` reads it: a build-time env var, or a
// `data-goatcounter-code` attribute on <html> in index.html. Empty means the
// counter is off and no tag is emitted.
export function counterSiteCode(env = import.meta.env, html = "") {
  const fromEnv = String(env?.VITE_GOATCOUNTER_CODE || "").trim();
  if (fromEnv) return fromEnv;
  const match = /data-goatcounter-code="([^"]+)"/.exec(String(html || ""));
  return match ? match[1].trim() : "";
}

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "eire",
  alternateName: ["eireq", "eireball", "irelandball"],
  description:
    "Hobby developer from Slovakia. Games, a flag database, and small web experiments.",
  url: `${SITE}/me`,
  email: "mailto:eireball@proton.me",
  homeLocation: { "@type": "Country", name: "Slovakia" },
  sameAs: [
    "https://github.com/eireq",
    "https://www.youtube.com/@い丸",
  ],
};

const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "eire",
  alternateName: "eireq",
  url: `${SITE}/`,
  description:
    "Personal site of eire (eireq): games, a flag database, and small web experiments.",
  author: { "@type": "Person", name: "eire", url: `${SITE}/me` },
};

export const pages = [
  {
    path: "/",
    title: "eire (eireq) — games, flags, and experiments",
    description:
      "Personal site of eire (eireq), from Slovakia. Go, HeXO, hex chess, Otrio, daily pi, jWorld, and a 1,755-flag database.",
    jsonLd: [website, person],
    fallback: `
      <h1>hey. im eire.</h1>
      <p>board games, daily pi, a private earth, and a flag pile that somehow stayed online. eire (eireq) is from Slovakia.</p>
      <p>today: the flag of the week, the daily flag or daily pi, one game for this utc day, and what just shipped.</p>
      <nav>
        <a href="/me">about me</a>
        <a href="/flagdb">flag database</a>
        <a href="/flagdb/weeks">flag of the week</a>
        <a href="/games/daily">daily flag</a>
        <a href="/tools/pi">daily pi</a>
        <a href="/whats-new">what's new</a>
        <a href="/games/go">go</a>
        <a href="/games/otrio">Otrio</a>
        <a href="/games/hexo">HeXO</a>
        <a href="/games/hexchess">hex chess</a>
        <a href="/eirchess">eirchess</a>
        <a href="/jworld">jWorld</a>
        <a href="/games">games</a>
        <a href="/tools">tools</a>
        <a href="/misc">misc</a>
        <a href="/art">art</a>
        <a href="/saves">your saves</a>
        <a href="/games/actuallyworstfish">actuallyworstfish</a>
        <a href="/games/connect">connect</a>
        <a href="/contact">contact</a>
      </nav>`,
  },
  {
    path: "/eirchess",
    title: "eirchess — a grand silly fairy chess variant",
    description:
      "play eirchess, a 12×10 fairy chess variant with 28 pieces per side, custom pieces, two-square pawn advances, the traffic warden, and dual castling. play online by room code with bullet, blitz, rapid, or custom clocks that include an increment, or clock a two-player or practice game at home, and learn how every piece moves.",
    fallback: `
      <h1>eirchess</h1>
      <p>play eirchess on a 12×10 board. pick a piece to see its legal moves, then pick a square. play with a mate, host an online room and share the code, or have a silly practice rival.</p>
      <p>includes two-square pawn advances, en passant, back-rank promotion, the traffic warden freeze rule, two kinds of castling, and a bunch of fairy pieces.</p>
      <p><a href="/eirchess?learn=1">learn how every piece moves</a> · <a href="/eirchess">play online</a></p>
      <p><a href="/eirchess?rules=md">read the rules</a> · <a href="/eirchess?rules=pdf">pdf rules</a> · <a href="/eirchess/eirchess_master_rulebook_v2_1.md">markdown file</a> · <a href="/eirchess/eirchess_master_rulebook_v2_1.pdf">pdf file</a></p>`,
  },
  {
    path: "/me",
    title: "about eire (eireq)",
    description:
      "eire (also eireq or eireball) is a hobby developer from Slovakia, not Ireland. Flags, browser games, music, and small websites.",
    ogType: "profile",
    jsonLd: person,
    fallback: `
      <h1>about me.</h1>
      <p>you can call me eire, eireball, eireq, or irelandball. i am not actually irish. i am from slovakia.</p>
      <p>i code useless websites and website games, and i collect flags. recent projects: <a href="/games/go">go</a>, <a href="/games/hexo">HeXO</a>, <a href="/games/hexchess">hex chess</a>, <a href="/games/otrio">Otrio</a>, <a href="/tools/pi">daily pi</a>, and <a href="/jworld">jWorld</a>. my username on most platforms is eireq.</p>
      <p>contact: <a href="mailto:eireball@proton.me">eireball@proton.me</a>. also on <a href="https://github.com/eireq">github</a>.</p>`,
  },
  {
    path: "/games",
    title: "games — eire",
    description:
      "Browser games by eire: Closest, Hexle, Onion, Lane Runner, Kerf, Roof Run, a flag quiz, daily flag, HeXO, Otrio, Go, hex chess, and Eirchess.",
    fallback: `
      <h1>games.</h1>
      <p>a collection of games i've made. mostly small projects, experiments, and things i thought would be funny to make.</p>
      <nav>
        <a href="/games/closest">closest</a>
        <a href="/games/hexle">hexle</a>
        <a href="/games/onion">onion</a>
        <a href="/games/racing">lane runner</a>
        <a href="/games/kerf">kerf</a>
        <a href="/games/roof">roof run</a>
        <a href="/games/flagquiz">flag quiz</a>
        <a href="/games/daily">daily flag</a>
        <a href="/games/hexo">HeXO</a>
        <a href="/games/otrio">Otrio</a>
        <a href="/games/go">go</a>
        <a href="/games/connect">connect</a>
        <a href="/games/connect/rules">connect rules</a>
        <a href="/games/hexchess">hex chess</a>
        <a href="/eirchess">eirchess</a>
        <a href="/games/actuallyworstfish">actuallyworstfish</a>
        <a href="/kht">KHT</a>
      </nav>`,
  },
  {
    path: "/games/onion",
    title: "onion — eire",
    description:
      "Type onion for 15 seconds. One shared daily run each UTC day, plus practice. Clean runs go on the onion board; a mistake sends you to the mistake board.",
    fallback: `<h1>onion.</h1><p>type onion for 15 seconds. one shared daily run each utc day, or practice anytime. one mistake and you leave the onion board.</p>`,
  },
  {
    path: "/games/hexle",
    title: "hexle — wordle with hexadecimal numbers",
    description:
      "Guess a four-digit hexadecimal number. Each guess marks right digit in the right place, right digit in the wrong place, and also says whether to aim higher or lower. One shared number each UTC day, or practice.",
    fallback: `<h1>hexle.</h1><p>wordle, except the word is a four-digit hexadecimal number. green is the right digit in the right place, yellow is the right digit in the wrong place, and every row says whether the number is higher or lower. one shared number each utc day, or practice anytime.</p>`,
  },
  {
    path: "/games/closest",
    title: "closest (emoji) — eire",
    description:
      "Guess the secret emoji. Each guess is scored by how close it sits to the answer, so a soccer ball lands near a goal net. One shared emoji each UTC day, or practice.",
    fallback: `<h1>closest.</h1><p>guess the secret emoji. every guess is scored by how close it sits to the answer, so a soccer ball lands near a goal net. one shared emoji each utc day, or practice anytime.</p>`,
  },
  {
    path: "/games/racing",
    title: "lane runner — eire",
    description:
      "Endless 4-lane dodge game by eire. Change lanes, score distance and overtakes, and chase the leaderboard.",
    fallback: `<h1>eiracing :: lane runner</h1><p>lane changing game. with leaderboards.</p>`,
  },
  {
    path: "/games/kerf",
    title: "kerf — eire",
    description:
      "Hold to climb and release to drop through a cave that closes in. Distance lands on a global and weekly leaderboard.",
    fallback: `<h1>kerf</h1><p>hold to climb. let go to drop. the rock closes in.</p>`,
  },
  {
    path: "/games/roof",
    title: "roof run — eire",
    description:
      "Sprint across rooftops and tap to jump the gaps. Endurance keeps the roofs the same size. Short makes them shrink and the gaps widen. Each mode has its own leaderboard.",
    fallback: `<h1>roof run</h1><p>endurance keeps the roofs. short makes them shrink and the gaps widen.</p>`,
  },
  {
    path: "/games/flagquiz",
    title: "flag quiz — eire",
    description:
      "Name flags from eire's database: countries, territories, history, subdivisions, or organizations.",
    fallback: `<h1>flag quiz.</h1><p>identify flags from around the world. pools come from the flag database.</p>`,
  },
  {
    path: "/games/daily",
    title: "daily flag — eire",
    description:
      "One shared country flag each UTC day. Six guesses. The streak stays in this browser.",
    fallback: `<h1>daily flag.</h1><p>one shared flag every day. keep the streak alive.</p>`,
  },
  {
    path: "/games/hexo",
    title: "HeXO — eire",
    description: "Hexagonal tic-tac-toe by eire. Six in a row on 169 tiles.",
    fallback: `<h1>HeXO</h1><p>hexagonal tic-tac-toe. six in a row on 169 tiles.</p>`,
  },
  {
    path: "/games/otrio",
    title: "Otrio — eire",
    description:
      "Pass-and-play ring tic-tac-toe by eire. Three ring sizes, two to four players.",
    fallback: `<h1>Otrio</h1><p>tic-tac-toe with three ring sizes. two to four players.</p>`,
  },
  {
    path: "/games/go",
    title: "go — eire",
    description:
      "Baduk for two players on one screen. Boards of 9, 13, or 19.",
    fallback: `<h1>go</h1><p>baduk. capture stones on 9, 13, or 19. two players, one screen.</p>`,
  },
  {
    path: "/games/connect",
    title: "connect — eire",
    description:
      "Seven connection games in the browser: bluD!NG, Hex, TwixT, PÜNCT, Star, *Star, and Y. Two players on one screen, with the rules one tap away.",
    fallback: `<h1>connect.</h1><p>seven connection games: bluD!NG, hex, twixt, PÜNCT, star, *star, and y. two players, one screen.</p><p><a href="/games/connect/rules">the rules</a></p>`,
  },
  {
    path: "/games/connect/rules",
    title: "connect rules — eire",
    description:
      "Full rules for all seven connect games: bluD!NG, Hex, TwixT, PÜNCT, Star, *Star, and Y, with worked positions that explain exactly how a Star or *Star score is counted.",
    fallback: `<h1>connect: the rules</h1><p>every game on the connect page, in full, with worked positions for star and *star so the score is never a mystery.</p><p><a href="/games/connect">play connect</a></p>`,
  },
  {
    path: "/games/hexchess",
    title: "hex chess — eire",
    description: "Gliński's hexagonal chess. 91 cells, three bishops, nine pawns.",
    fallback: `<h1>hex chess</h1><p>glinski hexagonal chess. 91 cells, three bishops, nine pawns.</p>`,
  },
  {
    path: "/games/actuallyworstfish",
    title: "actuallyworstfish - eire",
    description: "a chess bot that deliberately searches for the worst move. play it or watch two awf bots make suspicious decisions.",
    fallback: `<h1>actuallyworstfish</h1><p>chess, played as badly as possible. play it or watch two bots cause chaos.</p>`,
  },
  {
    path: "/tools",
    title: "tools — eire",
    description:
      "Tools on eire's site: Pumpernickel Studio for .eire files, a periodic table, a 500-word language builder, flag database, country tier list, random country, daily flag, daily pi, and flag compare.",
    fallback: `
      <h1>tools.</h1>
      <p>browse flags, pick random places, build a tiny language, edit a .eire document, and poke around the data.</p>
      <nav>
        <a href="/pumpernickel">pumpernickel studio</a>
        <a href="/dum">dum languag</a>
        <a href="/lingo">lingo</a>
        <a href="/flagdb">flag database</a>
        <a href="/flagdb/weeks">flag of the week</a>
        <a href="/saves">your saves</a>
        <a href="/games/flagquiz">flag quiz</a>
        <a href="/tiers">country tier list</a>
        <a href="/rc">random country</a>
        <a href="/games/daily">daily flag</a>
        <a href="/tools/pi">daily pi</a>
        <a href="/tools/periodic">periodic table</a>
        <a href="/tools/gravity">gravity</a>
        <a href="/coldwar">cold war ii</a>
        <a href="/compare">compare flags</a>
      </nav>`,
  },
  {
    path: "/coldwar",
    title: "cold war ii — a live map of the current standoff — eire",
    description:
      "A map of the current cold war: NATO and the axis of Russia, China, Iran, and North Korea, the flashpoints from Ukraine to the Taiwan Strait, military bases, chokepoints, and headlines refreshed every few hours.",
    fallback: `
      <h1>cold war ii.</h1>
      <p>a map of the standoff as it is this week: who is aligned with whom, where the flashpoints are, where the bases sit, and what the headlines say. dossiers are hand-written; the news is fetched from GDELT and a pile of wire feeds.</p>
      <p>it has opinions, and it asks you for yours: a short stance quiz recolours the map and changes how rude the narrator is.</p>
      <nav>
        <a href="/coldwar">open the map</a>
        <a href="/tools">tools</a>
        <a href="/games">games</a>
      </nav>`,
  },
  {
    path: "/pumpernickel",
    title: "pumpernickel studio — eire",
    description:
      "Pumpernickel Studio edits and opens .eire files in the browser. Text, pictures, sound, and video in one document. Nothing is uploaded.",
    fallback: `
      <h1>pumpernickel studio.</h1>
      <p>open a .eire file, edit it, and save it again. the editor runs in the browser and does not upload the document.</p>
      <p>.eire can hold headings, paragraphs, quotes, tables, code, buttons, pictures, sound, and video. a file is a zip with a manifest and document.json.</p>
      <nav>
        <a href="/pumpernickel/studio">open the studio</a>
        <a href="/pumpernickel/studio?example=1">open the example</a>
        <a href="/pumpernickel/untitled-document.eire">download untitled-document.eire</a>
        <a href="/pumpernickel/spec">format spec</a>
      </nav>`,
  },
  {
    path: "/pumpernickel/studio",
    title: "pumpernickel studio editor — eire",
    description:
      "Edit, preview, and save .eire documents in the browser. Flow pages, a free canvas, or slides. Nothing is uploaded.",
    fallback: `
      <h1>pumpernickel studio</h1>
      <p>add text, pictures, sound, and video. save downloads a .eire file. open loads one back.</p>
      <p><a href="/pumpernickel">about the format</a> · <a href="/pumpernickel/studio?example=1">open the example</a></p>`,
  },
  {
    path: "/pumpernickel/spec",
    title: "eire file format 1.0 — eire",
    description:
      "EIRE 1.0 file format specification. A .eire file is a zip package with a mimetype marker, manifest.json, and document.json.",
    fallback: `
      <h1>eire file format.</h1>
      <p>version 1.0. a .eire file is a zip. the first entry is application/vnd.eire, then manifest.json and document.json.</p>
      <p><a href="/pumpernickel">pumpernickel studio</a></p>`,
  },
  {
    path: "/lingo",
    title: "lingo — eire",
    description:
      "Name 500 basic English words and translate with them. A LingoJam-style translator that stays in this browser. Dum Languag can be loaded as a finished language.",
    fallback: `<h1>lingo.</h1><p>name five hundred basic words, then translate english with them. dum languag is one language you can load.</p>`,
  },
  {
    path: "/dum",
    title: "dum languag — eire",
    description:
      "Learn Dum Languag lesson by lesson. Five hearts, a streak on this device, and the same words as the Lingo translator.",
    fallback: `<h1>dum languag.</h1><p>eighteen units. learn the words, then the sentences. progress stays in this browser.</p>`,
  },
  {
    path: "/tools/pi",
    title: "daily pi — eire",
    description:
      "One pi lesson per UTC day. Learn a few more digits, then take the quiz. One miss does not clear the streak. Progress stays in this browser.",
    fallback: `<h1>daily pi.</h1><p>one lesson per utc day. study a few new digits, then take the quiz. one miss does not clear the streak.</p>`,
  },
  {
    path: "/tools/periodic",
    title: "periodic table — eire",
    description:
      "Periodic table of the elements in English. Alkali metals, halogens, noble gases, lanthanides, and the rest, coloured by group.",
    fallback: `<h1>periodic table.</h1><p>the elements by group colour. alkali metals, halogens, noble gases, lanthanides, and the rest.</p>`,
  },
  {
    path: "/tools/gravity",
    title: "gravity — eire",
    description:
      "A 2D gravity sandbox. Drop boxes, triangles, pentagons, hexagons, and circles, drag them around, and turn gravity in any direction.",
    fallback: `<h1>gravity.</h1><p>a box of shapes. drop them, drag them, and point gravity wherever you like. the pile settles, the pile topples.</p>`,
  },
  {
    path: "/flagdb/weeks",
    title: "flag of the week — eire",
    description:
      "The flag of the week archive: one written-up flag per week, newest first, each with a compare link against the week before.",
    fallback: `<h1>flag of the week</h1><p>the archive. one written-up flag per week, newest first, with a link to compare it against the week before.</p>`,
  },
  {
    path: "/flagdb",
    title: "flag database — eire",
    description:
      "Search 1,755 flags: countries, territories, subdivisions, historical flags, and organizations.",
    fallback: `<h1>flag database</h1><p>search and browse 1,700+ flags with details, categories, and collections.</p>`,
  },
  {
    path: "/compare",
    title: "compare flags — eire",
    description:
      "Put two flags from eire's database side by side. Colors, proportions, dates, and a similarity score.",
    fallback: `<h1>compare flags.</h1><p>pick two flags and compare colors, proportions, and dates.</p>`,
  },
  {
    path: "/tiers",
    title: "country tier list — eire",
    description:
      "Rank country flags into tiers. Drag flags, keep the list in this browser, copy a link, or download an image.",
    fallback: `<h1>country tier list.</h1><p>rank country flags into tiers. the list stays in this browser.</p>`,
  },
  {
    path: "/rc",
    title: "random country — eire",
    description:
      "Draw a random entry from eire's flag corpus and open its record.",
    fallback: `<h1>pick a place.</h1><p>a random entry from the same flag database as the quiz and the flag explorer.</p>`,
  },
  {
    path: "/jpol",
    title: "jPol — eire",
    description:
      "jPol, a twelve-axis political values quiz by eire. 96 blunt statements, four groups, no correct answers.",
    fallback: `<h1>jPol</h1><p>a twelve-axis political values quiz: 96 weighted statements, twelve independent axes in four groups, and a shareable result.</p>`,
  },
  {
    path: "/politics",
    title: "political preferences — eire",
    description: "Saved political-values charts from jPol.",
    fallback: `<h1>political compass &amp; values</h1><p>saved charts from the jPol values quiz.</p>`,
    // the router redirects this to /misc, so it has no page of its own
    noindex: true,
  },
  {
    path: "/elections",
    title: "doulantese elections — eire",
    description:
      "Doulantese elections: the Discord union assembly ballot, with parties, votes, and seats.",
    fallback: `<h1>Doulantese elections.</h1><p>the discord union assembly ballot. parties, votes, and seats from the last count.</p>`,
    // the router redirects this to /misc, so it has no page of its own
    noindex: true,
  },
  {
    path: "/kht",
    title: "KHT tournament — eire",
    description: "KHT, a large public bracket tournament. Anyone can view it.",
    fallback: `<h1>KHT</h1><p>a giant bracket tournament. watch it update live.</p>`,
  },
  {
    path: "/jworld",
    title: "jWorld — eire",
    description:
      "A private shared earth. Draw countries, set capitals, and build a world on a map that stays between the people you invite.",
    fallback: `<h1>jWorld</h1><p>a private shared earth. draw countries, set capitals, and build a world with the people you invite.</p>`,
  },
  {
    path: "/art",
    title: "art — eire",
    description:
      "Art by eire: digital experiments and fictional flag designs.",
    fallback: `<h1>art.</h1><p>digital experiments, flag designs, and things i thought would be funny to draw.</p>`,
  },
  {
    path: "/misc",
    title: "misc — eire",
    description:
      "Miscellaneous projects by eire: jPol, election results, and links out to other experiments.",
    fallback: `
      <h1>misc.</h1>
      <p>projects that do not fit into games, tools, or art.</p>
      <nav>
        <a href="/jpol">jPol</a>
        <a href="/whats-new">what's new</a>
        <a href="https://eire.sk/modes">modes</a>
        <a href="https://github.com/eireq">discord bots</a>
      </nav>`,
  },
  {
    path: "/contact",
    title: "contact eire (eireq)",
    description:
      "Contact eire (eireq) about programming, flags, games, music, or anything else. Email eireball@proton.me.",
    fallback: `
      <h1>contact.</h1>
      <p>want to talk about programming, flags, games, music, movies, or anything else? send a message.</p>
      <p><a href="mailto:eireball@proton.me">eireball@proton.me</a></p>`,
  },
  {
    path: "/saves",
    title: "your saves — eire",
    description:
      "Set the name every game uses, and download or restore Lingo, Dum, daily pi, tier lists, and the other progress kept in this browser.",
    fallback: `
      <h1>your saves.</h1>
      <p>one name for every game. download the progress this browser keeps, or put a file back. nothing is uploaded.</p>`,
  },
  {
    path: "/whats-new",
    title: "what's new — eire",
    description:
      "Recent additions on eire's site: games, tools, and experiments, with the date and a link to each page.",
    fallback: whatsNewFallback(),
  },
];

function whatsNewFallback() {
  const items = whatsNew
    .flatMap((entry) =>
      entry.items.map(
        (item) =>
          `<li>${escapeHtml(formatWhatsNewDate(entry.date))}: ${escapeHtml(item.text)} <a href="${escapeHtml(item.to)}">${escapeHtml(item.label)}</a></li>`,
      ),
    )
    .join("");
  return `<h1>what's new.</h1><p>recent additions. the date, what shipped, and a link.</p><ul>${items}</ul>`;
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function pageUrl(path) {
  return path === "/" ? `${SITE}/` : `${SITE}${path}`;
}

export function seoForPath(path) {
  const normalized =
    path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path || "/";
  return pages.find((page) => page.path === normalized) || null;
}

export function headTags(page) {
  const url = pageUrl(page.path);
  const lines = [
    `<title>${escapeHtml(page.title)}</title>`,
    `<meta name="description" content="${escapeHtml(page.description)}">`,
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:title" content="${escapeHtml(page.title)}">`,
    `<meta property="og:description" content="${escapeHtml(page.description)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:type" content="${page.ogType || "website"}">`,
    `<meta property="og:image" content="${SITE}/og.png">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:image" content="${SITE}/og.png">`,
    `<meta name="google-site-verification" content="ePz_bVG4jiZArH9rrItRNk8IY7gURIRRspbTQ5GZCCQ">`,
    `<meta name="google-site-verification" content="Rouvi6IiDGyUGEqfLoQM1T9fGy5eN8pHelASc49BzfY">`,
  ];

  // The counter goes on every prerendered page, not just the homepage, so a
  // visitor who lands on a flag detail page from a search result is counted
  // too. It is emitted only when a site code is configured, which keeps the
  // build byte-identical to what it was before the account existed.
  //
  // `page.counterCode` lets the prerenderer pass in the code it read from
  // index.html, since a plain node script cannot see Vite's import.meta.env.
  const code = String(page.counterCode || "").trim() || counterSiteCode();
  if (code) {
    lines.push(
      `<script data-goatcounter="https://${escapeHtml(code)}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>`,
    );
  }

  if (page.noindex) lines.push(`<meta name="robots" content="noindex, follow">`);

  for (const entry of [page.jsonLd ?? []].flat()) {
    lines.push(
      `<script type="application/ld+json">${JSON.stringify(entry)}</script>`,
    );
  }

  return lines.join("\n    ");
}

export function fallbackHtml(page) {
  return `<article id="seo-fallback">${page.fallback}</article>`;
}

// The numbers the homepage brags about, worked out from the lists that already
// exist rather than typed in by hand.
//
// Every figure here comes from a list the site already keeps: the flag corpus,
// the game and tool index entries, the router, the language table. That is the
// point — a hand-written "1,755 flags" goes stale the day the corpus grows,
// and this one cannot. The only literal left is the route count, because the
// router is not importable outside a browser, and `tests/home/siteVitals.test.js`
// holds that literal against `src/router/index.js`.
import { languages } from "../i18n.js";
import { GAMES as CONNECT_GAMES } from "../connect/logic.js";
import { CAVE_MODES, ROOF_MODES } from "../run/logic.js";
import { QUIZ_MODE_VALUES } from "../flags/flags.js";

// Paths listed on /games and /tools. Kept as path lists rather than imports of
// the views, which pull in Vue components; both views are checked against
// these lists by tests/home/siteVitals.test.js, so a new page that is not added
// here fails the suite instead of quietly going uncounted.
export const GAME_PATHS = [
  "/games/daily",
  "/games/flagquiz",
  "/games/onion",
  "/games/hexle",
  "/games/closest",
  "/games/hexo",
  "/games/connect",
  "/games/go",
  "/games/otrio",
  "/games/hexchess",
  "/eirchess",
  "/games/actuallyworstfish",
  "/games/racing",
  "/games/kerf",
  "/games/roof",
  "/kht",
];

export const TOOL_PATHS = [
  "/flagdb",
  "/flagdb/weeks",
  "/rc",
  "/compare",
  "/games/daily",
  "/games/flagquiz",
  "/tiers",
  "/tools/pi",
  "/tools/periodic",
  "/tools/gravity",
  "/coldwar",
  "/lingo",
  "/dum",
  "/pumpernickel",
  "/saves",
];

/** Number of pages the router serves, excluding the ":param" detail routes. */
export const ROUTE_COUNT = 46;

function count(list) {
  return Array.isArray(list) ? list.length : 0;
}

/**
 * Build the vitals strip.
 *
 * `flags` is the corpus as `loadFlags()` returns it. Passing it in rather than
 * importing it keeps this module synchronous and testable, and the corpus is
 * already loaded on the homepage for the flag of the week.
 */
export function buildVitals(flags = []) {
  return [
    { id: "flags", value: count(flags), label: "home.vitalFlags" },
    { id: "games", value: GAME_PATHS.length, label: "home.vitalGames" },
    { id: "tools", value: TOOL_PATHS.length, label: "home.vitalTools" },
    { id: "languages", value: count(languages), label: "home.vitalLanguages" },
    {
      id: "variants",
      value:
        count(CONNECT_GAMES) + count(CAVE_MODES) + count(ROOF_MODES) + count(QUIZ_MODE_VALUES),
      label: "home.vitalVariants",
    },
  ];
}

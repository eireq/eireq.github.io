// Screenshots of the site's own pages, used as thumbnails wherever a page is
// listed: the project cards and the picture gallery on /me, and the cards on
// /games and /tools.
//
// Every file lives in public/me/shots/ and is named after the route, with the
// leading slash dropped and the remaining slashes turned into dashes:
//
//   /eirchess        -> eirchess.jpg
//   /games/hexchess  -> games-hexchess.jpg
//
// A route with no line here keeps its letter placeholder, so this map can stay
// partly filled forever and nothing breaks. tests/about/shots.test.js checks
// that every file named here exists on disk, so a typo fails the suite instead
// of shipping a broken image.
export const SITE_SHOTS = {
  "/eirchess": "eirchess.jpg",
  "/games/connect": "games-connect.jpg",
  "/games/daily": "games-daily.jpg",
  "/games/flagquiz": "games-flagquiz.jpg",
  "/games/go": "games-go.jpg",
  "/games/hexchess": "games-hexchess.jpg",
  "/games/hexle": "games-hexle.jpg",
  "/games/hexo": "games-hexo.jpg",
  "/games/kerf": "games-kerf.jpg",
  "/games/closest": "games-closest.jpg",
  "/games/onion": "games-onion.jpg",
  "/games/otrio": "games-otrio.jpg",
  "/games/racing": "games-racing.jpg",
  "/games/roof": "games-roof.jpg",
  "/flagdb": "flagdb.jpg",
  "/flagdb/weeks": "flagdb-weeks.jpg",
  "/jworld": "jworld.jpg",
  "/kht": "kht.jpg",
  "/lingo": "lingo.jpg",
  "/pumpernickel": "tools-pumpernickel.jpg",
  "/rc": "rc.jpg",
  "/compare": "compare.jpg",
  "/coldwar": "coldwar.jpg",
  "/dum": "dum.jpg",
  "/saves": "saves.jpg",
  "/tiers": "tiers.jpg",
  "/tools/gravity": "tools-gravity.jpg",
  "/tools/periodic": "tools-periodic.jpg",
  "/tools/pi": "tools-pi.jpg",
};

// The folder the files sit in, relative to the site root. Kept in one place so
// a move only means editing this line.
export const SHOT_DIR = "me/shots";

export function shotFile(path) {
  return SITE_SHOTS[String(path || "")] || "";
}

// `base` is import.meta.env.BASE_URL, so the site still works under a subpath.
export function shotUrl(path, base = "/") {
  const file = shotFile(path);
  if (!file) return "";
  return `${base}${SHOT_DIR}/${file}`;
}

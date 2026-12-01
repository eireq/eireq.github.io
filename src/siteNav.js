// Links shown in the header. Grouped entries stay one tap on a phone:
// the index is the group label, and each page under it is its own link.
export const siteNav = [
  { label: "nav.about", to: "/me" },
  {
    label: "nav.games",
    to: "/games",
    items: [
      { label: "games.flagQuiz", to: "/games/flagquiz" },
      { label: "games.hexo", to: "/games/hexo" },
      { label: "games.dailyFlag", to: "/games/daily" },
      { label: "games.onion", to: "/games/onion" },
      { label: "games.go", to: "/games/go" },
      { label: "games.otrio", to: "/games/otrio" },
      { label: "games.connect", to: "/games/connect" },
      { label: "games.hexchess", to: "/games/hexchess" },
      { label: "games.racing", to: "/games/racing" },
      { label: "games.kerf", to: "/games/kerf" },
      { label: "games.roof", to: "/games/roof" },
      { label: "games.kht", to: "/kht" },
    ],
  },
  {
    label: "nav.tools",
    to: "/tools",
    items: [
      { label: "tools.flagDatabase", to: "/flagdb" },
      { label: "tools.lingo", to: "/lingo" },
      { label: "tools.dum", to: "/dum" },
      { label: "tools.pi", to: "/tools/pi" },
      { label: "tools.periodic", to: "/tools/periodic" },
      { label: "tools.randomCountry", to: "/rc" },
      { label: "tools.compare", to: "/compare" },
      { label: "tools.tierList", to: "/tiers" },
      { label: "tools.saves", to: "/saves" },
    ],
  },
  { label: "home.featJworld", to: "/jworld" },
  { label: "nav.art", to: "/art" },
  {
    label: "nav.misc",
    to: "/misc",
    items: [{ label: "misc.jpol", to: "/jpol" }],
  },
  { label: "nav.contact", to: "/contact" },
];

export function siteNavPaths(nav = siteNav) {
  return nav.flatMap((entry) => [
    entry.to,
    ...(entry.items || []).map((item) => item.to),
  ]);
}

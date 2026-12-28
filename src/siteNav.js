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
      { label: "games.closest", to: "/games/closest" },
      { label: "games.hexle", to: "/games/hexle" },
      { label: "games.onion", to: "/games/onion" },
      { label: "games.go", to: "/games/go" },
      { label: "games.otrio", to: "/games/otrio" },
      { label: "games.connect", to: "/games/connect" },
      { label: "games.hexchess", to: "/games/hexchess" },
      { label: "games.eirchess", to: "/eirchess" },
      { label: "games.actuallyworstfish", to: "/games/actuallyworstfish" },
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
      { label: "tools.pumpernickel", to: "/pumpernickel" },
      { label: "tools.flagDatabase", to: "/flagdb" },
      { label: "tools.weeks", to: "/flagdb/weeks" },
      { label: "tools.lingo", to: "/lingo" },
      { label: "tools.dum", to: "/dum" },
      { label: "tools.pi", to: "/tools/pi" },
      { label: "tools.periodic", to: "/tools/periodic" },
      { label: "tools.gravity", to: "/tools/gravity" },
      { label: "tools.coldwar", to: "/coldwar" },
      { label: "tools.randomCountry", to: "/rc" },
      { label: "tools.compare", to: "/compare" },
      { label: "tools.tierList", to: "/tiers" },
      { label: "tools.saves", to: "/saves" },
    ],
  },
  { label: "home.featJworld", to: "/jworld" },
  { label: "nav.jpol", to: "/jpol" },
  { label: "nav.art", to: "/art" },
  {
    label: "nav.misc",
    to: "/misc",
    items: [
      { label: "misc.whatsNew", to: "/whats-new" },
      { label: "misc.modes", href: "https://eireq.github.io/modes" },
      { label: "misc.discordBots", href: "https://github.com/eireq" },
    ],
  },
  { label: "nav.contact", to: "/contact" },
];

export function siteNavPaths(nav = siteNav) {
  return nav.flatMap((entry) => [
    ...(entry.to ? [entry.to] : []),
    ...(entry.items || []).flatMap((item) => (item.to ? [item.to] : [])),
  ]);
}

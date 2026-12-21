// Hand-written visitor changelog. Dates are the day the page showed up,
// or the release day when an existing page gained something new.
export const whatsNew = [
  {
    date: "2026-12-21",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "v1.9 puts two knights back on the vanguard rank and hands the one-square diagonal step to the cicada, so each side now starts with thirty pieces. the rulebook and its pdf are v1.9.",
      },
    ],
  },
  {
    date: "2026-12-21",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "twelve fairy pieces got new names and new art for v1.7: the tax collector, andrés “n”, sumo guy, leo xiv, traffic warden, ninja, klezmer guy, frog, cicada, fake horse, duplantis, crab, and shorty. the rulebook and the board format are v1.5 now.",
      },
    ],
  },
  {
    date: "2026-12-20",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "the master rulebook is v1.6 now, and the game follows it: C-K and C-Q castling, immobilization victory marked ‡, and frozen pieces that stop working as hopper hurdles.",
      },
      {
        label: "gravity",
        to: "/tools/gravity",
        text: "drop boxes, triangles, hexagons, and circles, drag them around, and turn gravity in any direction.",
      },
    ],
  },
  {
    date: "2026-12-16",
    items: [
      {
        label: "jPol",
        to: "/jpol",
        text: "rebuilt on twelve axes in four groups, with 96 blunt statements and a weight behind each one.",
      },
      {
        label: "closest (emoji)",
        to: "/games/closest",
        text: "guess the secret emoji. every guess is scored by how close it sits to the answer.",
      },
      {
        label: "hexle",
        to: "/games/hexle",
        text: "wordle, except you guess a four-digit hexadecimal number. one shared number a day.",
      },
    ],
  },
  {
    date: "2026-12-15",
    items: [
      {
        label: "games and tools",
        to: "/games",
        text: "search the list and sort it by group, name a to z, or name z to a.",
      },
    ],
  },
  {
    date: "2026-12-14",
    items: [
      {
        label: "pumpernickel studio",
        to: "/pumpernickel",
        text: "a browser editor for .eire files. text, pictures, sound, and video, saved as one file.",
      },
    ],
  },
  {
    date: "2026-12-01",
    items: [
      {
        label: "your saves",
        to: "/saves",
        text: "one name for every game, and a file of the progress this browser keeps.",
      },
      {
        label: "daily pi",
        to: "/tools/pi",
        text: "a calendar of recent days. one miss pauses the streak instead of wiping it.",
      },
      {
        label: "periodic table",
        to: "/tools/periodic",
        text: "elements through 200. search them, filter by group, and read the details.",
      },
      {
        label: "kerf",
        to: "/games/kerf",
        text: "cave flyer is kerf now, and it keeps achievements.",
      },
      {
        label: "roof run",
        to: "/games/roof",
        text: "short mode: smaller roofs, wider gaps, its own leaderboard.",
      },
    ],
  },
  {
    date: "2026-11-26",
    items: [
      {
        label: "onion",
        to: "/games/onion",
        text: "type onion for 15 seconds. one shared daily run, or practice whenever.",
      },
    ],
  },
  {
    date: "2026-11-20",
    items: [
      {
        label: "roof run",
        to: "/games/roof",
        text: "sprint across rooftops and jump the gaps.",
      },
      {
        label: "kerf",
        to: "/games/kerf",
        text: "hold to climb, let go to drop. this was still called cave flyer.",
      },
    ],
  },
  {
    date: "2026-11-16",
    items: [
      {
        label: "dum languag",
        to: "/dum",
        text: "lessons for a made-up language. hearts, streaks, and five hundred words.",
      },
      {
        label: "lingo",
        to: "/lingo",
        text: "name five hundred words and translate with them.",
      },
    ],
  },
  {
    date: "2026-11-01",
    items: [
      {
        label: "country tier list",
        to: "/tiers",
        text: "drop in a png of a tier list instead of rebuilding every row.",
      },
    ],
  },
  {
    date: "2026-10-29",
    items: [
      {
        label: "country tier list",
        to: "/tiers",
        text: "rank country flags from S to F. drag, share, or download.",
      },
    ],
  },
  {
    date: "2026-10-27",
    items: [
      {
        label: "connect",
        to: "/games/connect",
        text: "bluD!NG, Hex, TwixT, and the other games where you join the edges.",
      },
    ],
  },
  {
    date: "2026-10-06",
    items: [
      {
        label: "daily flag",
        to: "/games/daily",
        text: "one flag from the database, shared for the utc day.",
      },
      {
        label: "compare flags",
        to: "/compare",
        text: "two flags, their colors and ratios, and a similarity score.",
      },
    ],
  },
];

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export function formatWhatsNewDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

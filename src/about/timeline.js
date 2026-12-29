// The dated milestones behind the timeline on /me, plus the handful of facts
// the page states that are not counted from the flag corpus.
//
// Every date here is checkable against the repo: the site's first commit is
// 2026-08-13, jWorld 1.0 landed on 2026-10-16, the Russian and Klingon locales
// on 2026-08-26, and eirchess v2.0 (with the Klezmer Guy) on 2026-12-26. When a
// milestone cannot be dated from the repo it does not belong in this list.
//
// `kind` only decides the dot colour, so the timeline reads at a glance:
//   start   where it began
//   site    something this website did
//   game    a game shipped
//   tool    a tool shipped
//   now     the open end
export const TIMELINE = [
  {
    date: "2026-02-13",
    kind: "start",
    title: "timelineStartTitle",
    text: "timelineStartText",
  },
  {
    date: "2026-08-13",
    kind: "site",
    title: "timelineSiteTitle",
    text: "timelineSiteText",
  },
  {
    date: "2026-08-26",
    kind: "site",
    title: "timelineLangsTitle",
    text: "timelineLangsText",
  },
  {
    date: "2026-10-16",
    kind: "tool",
    title: "timelineJworldTitle",
    text: "timelineJworldText",
  },
  {
    date: "2026-10-24",
    kind: "game",
    title: "timelineHexoTitle",
    text: "timelineHexoText",
  },
  {
    date: "2026-12-13",
    kind: "game",
    title: "timelineEirchessTitle",
    text: "timelineEirchessText",
  },
  {
    date: "2026-12-20",
    kind: "site",
    title: "timelineRulebookTitle",
    text: "timelineRulebookText",
  },
  {
    date: "2026-12-29",
    kind: "now",
    title: "timelineNowTitle",
    text: "timelineNowText",
  },
];

// The flags in the mosaic behind the intro. Chosen because they are the ones
// worth looking at, not because they are the most famous.
export const MOSAIC_FLAGS = [
  "Flag of Seychelles",
  "Flag of Nepal",
  "Flag of Bhutan",
  "Flag of Kiribati",
  "Flag of Sri Lanka",
  "Flag of Mongolia",
  "Flag of Belize",
  "Flag of Saint Lucia",
  "Flag of Papua New Guinea",
  "Flag of Turkmenistan",
  "Flag of Eswatini",
  "Flag of the Isle of Man",
  "Flag of Brazil",
  "Flag of South Africa",
  "Flag of Barbados",
  "Flag of Kazakhstan",
  "Flag of North Macedonia",
  "Flag of Antigua and Barbuda",
  "Flag of Estonia",
  "Flag of Slovenia",
  "Flag of Croatia",
  "Flag of Albania",
  "Flag of Malta",
  "Flag of Armenia",
  "Flag of Qing dynasty",
  "Flag of Yemen",
  "Flag of Lesotho",
  "Flag of Greece",
  "Flag of South Korea",
  "Flag of Alaska",
  "Flag of Ohio",
  "Flag of Liberia",
];

// The day the repo's first commit landed. A fixed fact, so the page can say how
// long this has been going without a build step or a hand-typed number that
// goes stale every month.
export const FIRST_COMMIT = "2026-08-13";

// The GitHub account the profile picture and the repo come from.
export const GITHUB_USER = "eireq";

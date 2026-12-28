// One-line, non-neutral commentary for a country dossier. The voice is the
// default (pro-kyiv, pro-nato, rude about the axis) and shifts a little with
// the stance the reader picked. The factual `note` in situation.js always
// comes first; this is the layer on top.

const BY_STATUS = {
  west: {
    core: ["wrote the doctrine, still pays for most of it.", "the alliance is this country's idea and this country's bill."],
    member: ["treaty member, votes, hosts, argues about the budget.", "in the alliance and in the argument about the alliance."],
    partner: ["aligned without the paperwork.", "on the same side, without a treaty to prove it."],
    candidate: ["wants in, and is doing the homework.", "at the door with the accession paperwork in hand."],
  },
  axis: {
    core: ["the reason this map exists.", "a government that started a war and calls it a special operation."],
    ally: ["in the axis, with a treaty and a list of things it wants.", "the axis's most useful neighbour."],
    client: ["dependent on a patron, and the patron knows it.", "on the axis's payroll, one way or another."],
    vassal: ["cannot leave even if it wanted to.", "a government whose survival is somebody else's budget line."],
    pariah: ["sanctioned until further notice.", "a case study in what sanctions do and do not do."],
  },
  swing: {
    fence: ["sells to both camps and calls it sovereignty.", "everyone's customer, nobody's ally."],
    hedging: ["one foot in each camp, loudly.", "collects from both sides and votes with neither."],
    wildcard: ["nobody can predict the next vote.", "the government changes its mind faster than the cables arrive."],
    contested: ["the border is the argument, and both neighbours are the audience.", "sovereignty is disputed, so the fill is hatched."],
    client: ["dependent on a patron, and the patron knows it.", "on the axis's payroll, one way or another."],
    candidate: ["wants in, and is doing the homework.", "at the door with the accession paperwork in hand."],
    pariah: ["sanctioned until further notice.", "a case study in what sanctions do and do not do."],
  },
  neutral: {
    fence: ["neutral on paper, and increasingly awkward about it.", "a legal position and a mountain range."],
  },
  contested: {
    contested: ["the border is the argument.", "sovereignty is disputed, so the fill is hatched."],
  },
};

const STANCE_FOOTNOTES = {
  hawk: "you would go further than this line does.",
  atlanticist: "this is the map's own opinion, which is also yours.",
  realist: "the adjectives are doing less work in this mode.",
  "non-aligned": "both camps are guests here.",
  sceptic: "the case against this line is in the longer note above.",
};

export function commentaryFor(entry, stanceId = "atlanticist") {
  if (!entry) return "";
  // a bloc can borrow a status pool from another bloc: contested countries sit
  // in the west, the axis, and the swing at the same time
  const pool =
    BY_STATUS[entry.bloc]?.[entry.status] ||
    BY_STATUS[entry.status === "contested" ? "contested" : entry.bloc]?.contested ||
    Object.values(BY_STATUS).flatMap((bloc) => bloc[entry.status] || []);
  if (!pool.length) return "";
  // deterministic pick, so the same country always reads the same way
  const seed = [...String(entry.note || "")].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const line = pool[seed % pool.length];
  const footnote = STANCE_FOOTNOTES[stanceId];
  return footnote ? `${line} (${footnote})` : line;
}

export function statusLabel(status) {
  return {
    core: "core",
    member: "member",
    ally: "treaty ally",
    partner: "partner",
    candidate: "candidate",
    client: "client",
    vassal: "vassal",
    contested: "contested",
    fence: "fence-sitter",
    hedging: "hedging",
    wildcard: "wildcard",
    pariah: "pariah",
  }[status] || status;
}

export const STATUS_ORDER = [
  "core",
  "member",
  "ally",
  "partner",
  "candidate",
  "client",
  "vassal",
  "hedging",
  "fence",
  "wildcard",
  "contested",
  "pariah",
];

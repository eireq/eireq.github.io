// The "learn the pieces" course: one exercise per piece kind, chess.com style.
//
// Every position is checked against the real engine by tests/eirchess/learn.test.js,
// so a lesson's target square is always a legal move and the copy can never drift
// away from logic.js. Each board carries both Kings, parked far from the action,
// because the engine answers "is this legal?" exactly like a real game does: a move
// that leaves your own King in check does not count.
import { makePosition, movesFrom } from "./logic.js";

const KINGS = [
  ["a1", "w", "king"],
  ["l10", "b", "king"],
];

export const LESSON_GROUPS = [
  "the classics",
  "the leapers",
  "the hoppers",
  "the flyers",
  "the odd one out",
  "the heavyweights",
];

export const LESSONS = [
  {
    id: "pawn",
    kind: "pawn",
    group: "the classics",
    title: "pawn",
    blurb:
      "pawns walk one square forward, capture one square diagonally, and may zoom two or three squares on their very first move.",
    task: "the black pawn is asking for it. capture it.",
    note: "white pawns climb the board, black pawns come down it. a pawn that reaches the far rank promotes into almost anything.",
    pieces: [...KINGS, ["d4", "w", "pawn"], ["e5", "b", "pawn"]],
    from: "d4",
    target: "e5",
  },
  {
    id: "rook",
    kind: "rook",
    group: "the classics",
    title: "rook",
    blurb:
      "the rook slides any distance in a straight line — never diagonally, and never through another piece.",
    task: "send the rook up the board to the marked square.",
    note: "the stone dummy on h4 is why the rook cannot wander along rank 4. blockers stop everything that slides.",
    pieces: [...KINGS, ["d4", "w", "rook"], ["h4", "n", "dummy"]],
    from: "d4",
    target: "d8",
  },
  {
    id: "knight",
    kind: "knight",
    group: "the classics",
    title: "knight",
    blurb:
      "the knight leaps two squares one way and one square the other. it is the classic piece that jumps over things.",
    task: "hop the knight out of its cage.",
    note: "it is boxed in by stone bollards and it does not care. a leap ignores everything in between.",
    pieces: [
      ...KINGS,
      ["e4", "w", "knight"],
      ["d4", "n", "dummy"],
      ["f4", "n", "dummy"],
      ["e5", "n", "dummy"],
      ["e3", "n", "dummy"],
    ],
    from: "e4",
    target: "g5",
  },
  {
    id: "bishop",
    kind: "bishop",
    group: "the classics",
    title: "bishop",
    blurb:
      "the bishop slides any distance diagonally, so it stays on one colour of square for the whole game.",
    task: "run the bishop along its diagonal.",
    note: "one bishop only ever covers half the board. that is why there are two.",
    pieces: [...KINGS, ["d4", "w", "bishop"]],
    from: "d4",
    target: "h8",
  },
  {
    id: "queen",
    kind: "queen",
    group: "the classics",
    title: "queen",
    blurb:
      "the queen is a rook and a bishop in one piece: straight lines and diagonals, any distance.",
    task: "take the queen all the way to the marked square.",
    note: "nine points of trouble — and this game has three pieces that outrank her.",
    pieces: [...KINGS, ["f5", "w", "queen"]],
    from: "f5",
    target: "c8",
  },
  {
    id: "king",
    kind: "king",
    group: "the classics",
    title: "king",
    blurb:
      "the king takes one step in any direction, and may never step onto a square an enemy attacks.",
    task: "walk the king one square.",
    note: "kings are never captured — they get checkmated. this one can also castle, with a rook or with andrés “n”.",
    pieces: [
      ["e4", "w", "king"],
      ["l10", "b", "king"],
    ],
    from: "e4",
    target: "d5",
  },
  {
    id: "crab",
    kind: "crab",
    group: "the leapers",
    title: "crab",
    blurb:
      "the crab steps exactly one square: up, down, left or right. no diagonals, no distance.",
    task: "step the crab one square forward.",
    note: "four squares in total. it is worth 1.5, and it is the cheapest thing a coupon can hand you.",
    pieces: [
      ...KINGS,
      ["f5", "w", "crab"],
      ["e6", "n", "dummy"],
      ["g6", "n", "dummy"],
      ["e4", "n", "dummy"],
      ["g4", "n", "dummy"],
    ],
    from: "f5",
    target: "f6",
  },
  {
    id: "cicada",
    kind: "cicada",
    group: "the leapers",
    title: "cicada",
    blurb:
      "the cicada steps exactly one square diagonally — the mirror image of the crab, and the only single diagonal stepper in the game.",
    task: "step the cicada one square diagonally.",
    note: "it starts on g2 and g9. the bollards around it are exactly where it cannot go.",
    pieces: [
      ...KINGS,
      ["f5", "w", "cicada"],
      ["e5", "n", "dummy"],
      ["g5", "n", "dummy"],
      ["f4", "n", "dummy"],
      ["f6", "n", "dummy"],
    ],
    from: "f5",
    target: "e6",
  },
  {
    id: "fakeHorse",
    kind: "fakeHorse",
    group: "the leapers",
    title: "fake horse",
    blurb:
      "the fake horse leaps three squares one way and one square the other — a long, flat, knight-shaped hop that ignores everything.",
    task: "send the fake horse over the bollards.",
    note: "it always lands on the colour it started on. it is a stick with a cardboard head, and it is doing its best.",
    pieces: [
      ...KINGS,
      ["f5", "w", "fakeHorse"],
      ["e6", "n", "dummy"],
      ["f6", "n", "dummy"],
      ["g6", "n", "dummy"],
      ["h5", "n", "dummy"],
    ],
    from: "f5",
    target: "i6",
  },
  {
    id: "duplantis",
    kind: "duplantis",
    group: "the leapers",
    title: "duplantis",
    blurb:
      "the duplantis leaps three squares one way and two the other: the longest plain leap in the game.",
    task: "vault the duplantis over the bollards.",
    note: "named after the pole vaulter, because it clears absolutely everything in the way.",
    pieces: [
      ...KINGS,
      ["f5", "w", "duplantis"],
      ["f4", "n", "dummy"],
      ["g4", "n", "dummy"],
    ],
    from: "f5",
    target: "h2",
  },
  {
    id: "ninja",
    kind: "ninja",
    group: "the leapers",
    title: "ninja",
    blurb:
      "the ninja keeps leaping the same knight-shaped hop, over and over, in one straight vector. it cannot turn mid-move.",
    task: "chain the ninja's leaps to the top of the board.",
    note: "every landing square on the way has to be empty — c4, d6 and e8 were all checked before f10 was allowed.",
    pieces: [...KINGS, ["b2", "w", "ninja"]],
    from: "b2",
    target: "f10",
  },
  {
    id: "sumoGuy",
    kind: "sumoGuy",
    group: "the leapers",
    title: "sumo guy",
    blurb:
      "the sumo guy leaps to any square within two files and two ranks of himself — twenty-four destinations, no path needed.",
    task: "throw the sumo guy to the marked square.",
    note: "he is wider than everyone else and he does not move out of the way. the bollard next to him is irrelevant.",
    pieces: [...KINGS, ["f5", "w", "sumoGuy"], ["f6", "n", "dummy"]],
    from: "f5",
    target: "h7",
  },
  {
    id: "frog",
    kind: "frog",
    group: "the hoppers",
    title: "frog",
    blurb:
      "the frog hops along any queen line, clears the first piece in its way, and lands on the square immediately behind it.",
    task: "hop the frog over the bollard.",
    note: "no hurdle, no move — and it lands on d7 only, never further up the file.",
    pieces: [...KINGS, ["d4", "w", "frog"], ["d6", "n", "dummy"]],
    from: "d4",
    target: "d7",
  },
  {
    id: "klezmerGuy",
    kind: "klezmerGuy",
    group: "the flyers",
    title: "klezmer guy",
    blurb:
      "the klezmer guy is the infinite bishop. it flies down any diagonal and ignores everything in the way — it passes over any number of pieces, then lands on an empty square or takes an enemy.",
    task: "fly the klezmer guy past all three pieces.",
    note: "nothing on a diagonal can stop it. the crab, the bollard and the pawn are all flown over, and the pawn on g4 was takeable on the way.",
    pieces: [
      ...KINGS,
      ["d1", "w", "klezmerGuy"],
      ["f3", "n", "dummy"],
      ["g4", "b", "pawn"],
      ["e2", "w", "crab"],
    ],
    from: "d1",
    target: "h5",
  },
  {
    id: "trafficWarden",
    kind: "trafficWarden",
    group: "the odd one out",
    title: "traffic warden",
    blurb:
      "the traffic warden slides like a queen but cannot capture anything at all. instead, every enemy next to it is frozen.",
    task: "slide the warden along the rank.",
    note: "the pawn on f6 is frozen: it cannot move, capture, attack or give check. oi mate, you can't park here, bruv.",
    pieces: [...KINGS, ["e5", "w", "trafficWarden"], ["f6", "b", "pawn"]],
    from: "e5",
    target: "h5",
  },
  {
    id: "andres",
    kind: "andres",
    group: "the heavyweights",
    title: "andrés “n”",
    blurb:
      "andrés “n” is a rook plus a knight: straight slides, and 2×1 leaps that jump over anything.",
    task: "get there the knight way.",
    note: "the scare quotes around the n are load-bearing. he is not a knight.",
    pieces: [...KINGS, ["f5", "w", "andres"]],
    from: "f5",
    target: "d6",
  },
  {
    id: "leoXiv",
    kind: "leoXiv",
    group: "the heavyweights",
    title: "leo xiv",
    blurb:
      "leo xiv is a bishop plus a knight: diagonal slides, and 2×1 leaps that jump over anything.",
    task: "get there the knight way.",
    note: "mitre, little cross, and a bishop's reach. bless.",
    pieces: [...KINGS, ["f5", "w", "leoXiv"]],
    from: "f5",
    target: "g7",
  },
  {
    id: "taxCollector",
    kind: "taxCollector",
    group: "the heavyweights",
    title: "tax collector",
    blurb:
      "the tax collector is a queen plus a knight: every line on the board, and a leap as well. the strongest piece in the game.",
    task: "get there the knight way.",
    note: "top hat, dollar sign, twelve and a half points of pure revenue. it will find you.",
    pieces: [...KINGS, ["f5", "w", "taxCollector"]],
    from: "f5",
    target: "e7",
  },
];

export function lessonById(id) {
  return LESSONS.find((lesson) => lesson.id === id) || null;
}

// ?learn=1 opens the course at the first lesson; ?learn=ninja opens that one.
// anything unrecognised opens the course from the start rather than 404-ing.
export function learnFromQuery(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  if (raw === "1" || raw === "true" || raw === "yes") return LESSONS[0].id;
  const lesson = lessonById(raw);
  return lesson ? lesson.id : LESSONS[0].id;
}

export function lessonPosition(lesson) {
  return makePosition(lesson.pieces, "w");
}

// every legal destination for the lesson piece, straight out of the engine
export function lessonMoves(lesson) {
  return movesFrom(lessonPosition(lesson), lesson.from);
}

export function lessonTargetMove(lesson) {
  return lessonMoves(lesson).find((move) => move.to === lesson.target) || null;
}

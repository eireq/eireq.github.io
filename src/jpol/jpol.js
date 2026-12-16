// twelve independent axes in four groups, in the spirit of 12axes.
// statement text lives here in english; i18n may override any of it at jpol.q.<id>.

export const AXIS_GROUPS = [
  { key: "government", label: "Government", axes: ["structure", "democracy", "security"] },
  { key: "diplomacy", label: "Diplomacy", axes: ["world", "force", "belonging"] },
  { key: "economy", label: "Economy", axes: ["equality", "control", "trade"] },
  { key: "society", label: "Society", axes: ["faith", "culture", "technology"] },
];

export const AXIS_KEYS = AXIS_GROUPS.flatMap((group) => group.axes);

// label is the i18n suffix: jpol.axis<label>, jpol.axis<label>Left, jpol.axis<label>Right.
// left is the pole a "pole: a" statement pulls toward, right is "pole: b".
export const AXIS_META = {
  structure: { label: "Structure", color: "#e74c3c" },
  democracy: { label: "Democracy", color: "#c0392b" },
  security: { label: "Security", color: "#3498db" },
  world: { label: "World", color: "#9b59b6" },
  force: { label: "Force", color: "#8e44ad" },
  belonging: { label: "Belonging", color: "#e91e8c" },
  equality: { label: "Equality", color: "#f1c40f" },
  control: { label: "Control", color: "#e67e22" },
  trade: { label: "Trade", color: "#16a085" },
  faith: { label: "Faith", color: "#2ecc71" },
  culture: { label: "Culture", color: "#27ae60" },
  technology: { label: "Technology", color: "#00b8d4" },
};

// pole a is the left side of the axis, pole b the right.
// weight 4 is the blunt version of the claim, 2 the mild one.
// express questions are the 48 in the short quiz: four per axis, two per pole.
export const QUESTIONS = [
  // structure · federal / unitary
  { id: "st1", axis: "structure", pole: "a", weight: 4, express: true, text: "My region should be allowed to leave the country if most people there vote for it." },
  { id: "st2", axis: "structure", pole: "a", weight: 3, express: true, text: "Regional governments understand local problems better than the national government does." },
  { id: "st3", axis: "structure", pole: "a", weight: 2, text: "It is fine when laws differ a lot from one region to another." },
  { id: "st4", axis: "structure", pole: "a", weight: 2, text: "I trust my local council more than my national government." },
  { id: "st5", axis: "structure", pole: "b", weight: 4, express: true, text: "The national government should be able to abolish any regional government." },
  { id: "st6", axis: "structure", pole: "b", weight: 3, express: true, text: "A country with one set of laws is stronger than one with many." },
  { id: "st7", axis: "structure", pole: "b", weight: 2, text: "Regions should not be allowed to opt out of national laws." },
  { id: "st8", axis: "structure", pole: "b", weight: 2, text: "I feel like a citizen of my country more than of my town." },

  // democracy · democratic / autocratic
  { id: "dm1", axis: "democracy", pole: "a", weight: 4, express: true, text: "People should vote on laws themselves, not just on who represents them." },
  { id: "dm2", axis: "democracy", pole: "a", weight: 3, express: true, text: "The government should follow the majority even when the majority is wrong." },
  { id: "dm3", axis: "democracy", pole: "a", weight: 2, text: "Elections are the best way to decide who holds power." },
  { id: "dm4", axis: "democracy", pole: "a", weight: 2, text: "Every adult should have one vote of exactly equal weight." },
  { id: "dm5", axis: "democracy", pole: "b", weight: 4, express: true, text: "Some decisions should be kept away from voters entirely." },
  { id: "dm6", axis: "democracy", pole: "b", weight: 3, express: true, text: "Most people do not understand the issues well enough to vote on them." },
  { id: "dm7", axis: "democracy", pole: "b", weight: 2, text: "A leader who decides quickly beats a parliament that argues." },
  { id: "dm8", axis: "democracy", pole: "b", weight: 2, text: "A court should be able to overrule what most voters want." },

  // security · freedom / security
  { id: "sc1", axis: "security", pole: "a", weight: 4, express: true, text: "Police should need a warrant before reading anyone's messages." },
  { id: "sc2", axis: "security", pole: "a", weight: 3, express: true, text: "The state has no business knowing what adults do in private." },
  { id: "sc3", axis: "security", pole: "a", weight: 2, text: "People should be able to insult the police without consequences." },
  { id: "sc4", axis: "security", pole: "a", weight: 2, text: "I would rather have a few unsolved crimes than more surveillance." },
  { id: "sc5", axis: "security", pole: "b", weight: 4, express: true, text: "The government should be able to read private messages to stop attacks." },
  { id: "sc6", axis: "security", pole: "b", weight: 3, express: true, text: "Order matters more than privacy when the two conflict." },
  { id: "sc7", axis: "security", pole: "b", weight: 2, text: "Police need wider powers even if innocent people get caught up." },
  { id: "sc8", axis: "security", pole: "b", weight: 2, text: "Protesting without a permit should be punished." },

  // world · internationalist / nationalist
  { id: "wd1", axis: "world", pole: "a", weight: 4, express: true, text: "Countries should hand real power to a world government." },
  { id: "wd2", axis: "world", pole: "a", weight: 3, express: true, text: "International courts should be able to overrule national courts." },
  { id: "wd3", axis: "world", pole: "a", weight: 2, text: "My country should join more international organisations." },
  { id: "wd4", axis: "world", pole: "a", weight: 2, text: "Foreign aid is money well spent." },
  { id: "wd5", axis: "world", pole: "b", weight: 4, express: true, text: "No foreign body should have a say over my country's decisions." },
  { id: "wd6", axis: "world", pole: "b", weight: 3, express: true, text: "My country should leave international organisations that limit it." },
  { id: "wd7", axis: "world", pole: "b", weight: 2, text: "My country is a better place than most others." },
  { id: "wd8", axis: "world", pole: "b", weight: 2, text: "Foreign aid is mostly wasted money." },

  // force · pacifist / militarist
  { id: "fc1", axis: "force", pole: "a", weight: 4, express: true, text: "There is no good reason to go to war." },
  { id: "fc2", axis: "force", pole: "a", weight: 3, express: true, text: "My country spends far too much on its military." },
  { id: "fc3", axis: "force", pole: "a", weight: 2, text: "Diplomacy should be tried endlessly before any force is used." },
  { id: "fc4", axis: "force", pole: "a", weight: 2, text: "Sanctions and boycotts do more harm than good." },
  { id: "fc5", axis: "force", pole: "b", weight: 4, express: true, text: "My country should be willing to invade a state that threatens it." },
  { id: "fc6", axis: "force", pole: "b", weight: 3, express: true, text: "Military strength is the only real guarantee of peace." },
  { id: "fc7", axis: "force", pole: "b", weight: 2, text: "Every young adult should do some military service." },
  { id: "fc8", axis: "force", pole: "b", weight: 2, text: "War is sometimes the only thing that solves a problem." },

  // belonging · assimilationist / multiculturalist
  { id: "bl1", axis: "belonging", pole: "a", weight: 4, express: true, text: "Immigrants should be required to adopt the national culture." },
  { id: "bl2", axis: "belonging", pole: "a", weight: 3, express: true, text: "Only our national language should be used in public life." },
  { id: "bl3", axis: "belonging", pole: "a", weight: 2, text: "My country takes in too many immigrants." },
  { id: "bl4", axis: "belonging", pole: "a", weight: 2, text: "People who move here should keep their own customs at home." },
  { id: "bl5", axis: "belonging", pole: "b", weight: 4, express: true, text: "Anyone who wants to move to my country should be allowed in." },
  { id: "bl6", axis: "belonging", pole: "b", weight: 3, express: true, text: "Immigrants should not have to give up their own culture." },
  { id: "bl7", axis: "belonging", pole: "b", weight: 2, text: "Public life is richer when many cultures share it." },
  { id: "bl8", axis: "belonging", pole: "b", weight: 2, text: "People who move here should be helped to keep their language." },

  // equality · equality / markets
  { id: "wl1", axis: "equality", pole: "a", weight: 4, express: true, text: "Private property should be abolished." },
  { id: "wl2", axis: "equality", pole: "a", weight: 3, express: true, text: "Nobody should earn more than ten times what anyone else earns." },
  { id: "wl3", axis: "equality", pole: "a", weight: 2, text: "Billionaires should not exist." },
  { id: "wl4", axis: "equality", pole: "a", weight: 2, text: "Inheritance should be taxed almost entirely away." },
  { id: "wl5", axis: "equality", pole: "b", weight: 4, express: true, text: "People should own as much as they can earn." },
  { id: "wl6", axis: "equality", pole: "b", weight: 3, express: true, text: "The gap between rich and poor is mostly fine." },
  { id: "wl7", axis: "equality", pole: "b", weight: 2, text: "Hard work should decide what someone earns." },
  { id: "wl8", axis: "equality", pole: "b", weight: 2, text: "Private charity helps the poor better than state welfare does." },

  // control · planned / laissez-faire
  { id: "cl1", axis: "control", pole: "a", weight: 4, express: true, text: "The state should decide what gets produced and in what amounts." },
  { id: "cl2", axis: "control", pole: "a", weight: 3, express: true, text: "Rent, food and energy prices should be set by the government." },
  { id: "cl3", axis: "control", pole: "a", weight: 2, text: "Regulation is the best way to make companies behave." },
  { id: "cl4", axis: "control", pole: "a", weight: 2, text: "Taxes on the rich should be far higher than they are." },
  { id: "cl5", axis: "control", pole: "b", weight: 4, express: true, text: "The government should not regulate the economy at all." },
  { id: "cl6", axis: "control", pole: "b", weight: 3, express: true, text: "Most economic problems are caused by government interference." },
  { id: "cl7", axis: "control", pole: "b", weight: 2, text: "Businesses should set wages without a minimum." },
  { id: "cl8", axis: "control", pole: "b", weight: 2, text: "Taxation is theft." },

  // trade · protectionist / globalist
  { id: "td1", axis: "trade", pole: "a", weight: 4, express: true, text: "Foreign goods should be banned to protect our own industry." },
  { id: "td2", axis: "trade", pole: "a", weight: 3, express: true, text: "High tariffs are a good idea." },
  { id: "td3", axis: "trade", pole: "a", weight: 2, text: "I try to buy only things made in my country." },
  { id: "td4", axis: "trade", pole: "a", weight: 2, text: "Trade deals mostly hurt my country." },
  { id: "td5", axis: "trade", pole: "b", weight: 4, express: true, text: "There should be no tariffs or trade limits at all." },
  { id: "td6", axis: "trade", pole: "b", weight: 3, express: true, text: "Global trade should be run by shared international rules." },
  { id: "td7", axis: "trade", pole: "b", weight: 2, text: "It does not matter where the things I buy come from." },
  { id: "td8", axis: "trade", pole: "b", weight: 2, text: "Trade deals mostly help everyone involved." },

  // faith · secular / religious
  { id: "fa1", axis: "faith", pole: "a", weight: 4, express: true, text: "Religion should be banned." },
  { id: "fa2", axis: "faith", pole: "a", weight: 3, express: true, text: "The government should not fund religion in any way." },
  { id: "fa3", axis: "faith", pole: "a", weight: 2, text: "Faith is a private matter with no place in politics." },
  { id: "fa4", axis: "faith", pole: "a", weight: 2, text: "Children should not be raised in any religion." },
  { id: "fa5", axis: "faith", pole: "b", weight: 4, express: true, text: "The state should support one religion and no other." },
  { id: "fa6", axis: "faith", pole: "b", weight: 3, express: true, text: "Our laws should follow religious teaching." },
  { id: "fa7", axis: "faith", pole: "b", weight: 2, text: "Schools should teach children religious values." },
  { id: "fa8", axis: "faith", pole: "b", weight: 2, text: "Religious institutions help the poor better than the state does." },

  // culture · progressive / traditional
  { id: "cu1", axis: "culture", pole: "a", weight: 4, express: true, text: "Traditions hold society back." },
  { id: "cu2", axis: "culture", pole: "a", weight: 3, express: true, text: "Gender is a social construct." },
  { id: "cu3", axis: "culture", pole: "a", weight: 2, text: "Statues of questionable figures should come down." },
  { id: "cu4", axis: "culture", pole: "a", weight: 2, text: "Family structures should change as society changes." },
  { id: "cu5", axis: "culture", pole: "b", weight: 4, express: true, text: "Society has changed too fast and should slow down." },
  { id: "cu6", axis: "culture", pole: "b", weight: 3, express: true, text: "The old ways of doing things were better." },
  { id: "cu7", axis: "culture", pole: "b", weight: 2, text: "The elders in a community know what is best for it." },
  { id: "cu8", axis: "culture", pole: "b", weight: 2, text: "New ideas should be treated with suspicion." },

  // technology · accelerationist / bioconservative
  { id: "te1", axis: "technology", pole: "a", weight: 4, express: true, text: "Artificial intelligence should be allowed to make political decisions." },
  { id: "te2", axis: "technology", pole: "a", weight: 3, express: true, text: "Humans should merge with machines as soon as it is safe." },
  { id: "te3", axis: "technology", pole: "a", weight: 2, text: "Genetic engineering of people should be encouraged." },
  { id: "te4", axis: "technology", pole: "a", weight: 2, text: "Technology should never be slowed down to protect nature." },
  { id: "te5", axis: "technology", pole: "b", weight: 4, express: true, text: "We should return to a simpler life with far less technology." },
  { id: "te6", axis: "technology", pole: "b", weight: 3, express: true, text: "Editing human genes is wrong." },
  { id: "te7", axis: "technology", pole: "b", weight: 2, text: "Machines will make human life worse." },
  { id: "te8", axis: "technology", pole: "b", weight: 2, text: "The internet has done more harm than good." },
];

const HISTORY_KEY = "jpol-history";
const HISTORY_LIMIT = 6;
const RESULT_VERSION = 2;

export function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

export function buildQuiz(mode = "full") {
  const pool =
    mode === "express"
      ? QUESTIONS.filter((question) => question.express)
      : QUESTIONS;
  return shuffle(pool.map((question) => ({ ...question })));
}

export function clampScore(value) {
  return Math.max(-1, Math.min(1, value));
}

// every statement counts toward its axis before the quiz is answered, so a
// question you skip pulls the axis toward the middle instead of inflating it.
export function axisScore(axis, questions, answers) {
  let total = 0;
  let maximum = 0;
  questions.forEach((question, index) => {
    if (question.axis !== axis) return;
    maximum += question.weight * 2;
    const value = answers[index];
    if (value === null || value === undefined) return;
    total += value * question.weight * (question.pole === "a" ? -1 : 1);
  });
  return maximum ? clampScore(total / maximum) : 0;
}

export function scoreQuiz(questions, answers) {
  const axes = Object.fromEntries(
    AXIS_KEYS.map((axis) => [axis, axisScore(axis, questions, answers)]),
  );
  const economic = clampScore((axes.equality + axes.control) / 2);
  const authority = clampScore((axes.democracy + axes.security) / 2);
  // a positive score leans conservative, matching the ideology key's expectations.
  const progressive = clampScore(axes.culture);
  return { axes, economic, authority, progressive };
}

export function calibrationNote(answers) {
  const filled = answers.filter((value) => value !== null && value !== undefined);
  if (filled.length < 5) return null;
  const absMean =
    filled.reduce((sum, value) => sum + Math.abs(value), 0) / filled.length;
  const extremeShare =
    filled.filter((value) => Math.abs(value) === 2).length / filled.length;
  const neutralShare = filled.filter((value) => value === 0).length / filled.length;
  if (neutralShare >= 0.45) return "neutral";
  if (extremeShare >= 0.7) return "extreme";
  if (absMean < 0.35) return "flat";
  return null;
}

export function ideologyKey({ economic, authority, progressive }) {
  const econ =
    economic < -0.22 ? "left" : economic > 0.22 ? "right" : "center";
  const auth =
    authority < -0.22
      ? "libertarian"
      : authority > 0.22
        ? "authoritarian"
        : "moderate";
  const progressivePull = progressive < -0.35;
  const traditionalPull = progressive > 0.35;

  if (auth === "authoritarian" && econ === "left") {
    return progressivePull ? "authLeftProgressive" : "authLeft";
  }
  if (auth === "authoritarian" && econ === "right") {
    return traditionalPull ? "authRightConservative" : "authRight";
  }
  if (auth === "libertarian" && econ === "left") {
    return progressivePull ? "libLeftProgressive" : "libLeft";
  }
  if (auth === "libertarian" && econ === "right") {
    return traditionalPull ? "libRightConservative" : "libRight";
  }
  if (auth === "authoritarian" && econ === "center") return "authCenter";
  if (auth === "libertarian" && econ === "center") return "libCenter";
  if (econ === "left") {
    return progressivePull ? "centerLeftProgressive" : "centerLeft";
  }
  if (econ === "right") {
    return traditionalPull ? "centerRightConservative" : "centerRight";
  }
  if (progressivePull) return "centristProgressive";
  if (traditionalPull) return "centristConservative";
  return "centrist";
}

function toByte(score) {
  return Math.round(((clampScore(score) + 1) / 2) * 255);
}

function fromByte(byte) {
  return clampScore((byte / 255) * 2 - 1);
}

// a result squeezed into a short url-safe code: version, mode, the three
// headline scores, then one byte per axis.
export function encodeResult(result) {
  const bytes = new Uint8Array([
    RESULT_VERSION,
    result.mode === "express" ? 1 : 0,
    toByte(result.economic),
    toByte(result.authority),
    toByte(result.progressive),
    ...AXIS_KEYS.map((key) => toByte(result.axes[key])),
  ]);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeResult(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    // codes from the six-axis version can not be read as twelve axes.
    if (bytes.length < 5 + AXIS_KEYS.length) return null;
    if (bytes[0] !== RESULT_VERSION) return null;
    const axes = {};
    AXIS_KEYS.forEach((key, index) => {
      axes[key] = fromByte(bytes[5 + index]);
    });
    return {
      mode: bytes[1] === 1 ? "express" : "full",
      economic: fromByte(bytes[2]),
      authority: fromByte(bytes[3]),
      progressive: fromByte(bytes[4]),
      axes,
    };
  } catch {
    return null;
  }
}

export function loadHistory() {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    // drop runs saved by the six-axis version, they can no longer be read.
    return parsed.filter((item) => decodeResult(item?.code)).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function pushHistory(entry) {
  const next = [
    entry,
    ...loadHistory().filter((item) => item.code !== entry.code),
  ].slice(0, HISTORY_LIMIT);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // storage full. the result still shows, it just isn't kept
  }
  return next;
}

export function percentage(score) {
  return Math.round(((clampScore(score) + 1) / 2) * 100);
}

export function signedLabel(score, negative, positive, balanced = "balanced") {
  const amount = Math.abs(Math.round(clampScore(score) * 100));
  if (amount < 8) return balanced;
  return `${amount}% ${score < 0 ? negative : positive}`;
}

// Which flags are the odd ones, and how to bias a pick toward them.
//
// "Show me a weird one" cannot be a second roll of the same pool, so this is a
// real bias rather than a fresh shuffle. The hard part is deciding what counts
// as weird, and the corpus does not answer it:
//
//   - `proportions` is "2:3" for 207 of 208 countries, including Nepal, so it
//     carries no information at all.
//   - `colors` is an empty array on every country.
//   - `designer` is null everywhere.
//   - only Nepal's own description says "the only", so text matching finds one
//     flag and nothing else.
//
// So the odd ones are a curated list, the same way the dossiers on the cold war
// map are hand-written. Each entry says why, which is the part a visitor
// actually wants, and the reason is shown next to the flag.
//
// Kept free of DOM and storage so it tests on its own; the view does the rest.

import { shortName } from "./flags.js";

/**
 * Countries whose flag is unusual, with the reason.
 *
 * Keyed by the name `shortName()` produces, because that is what the picker
 * shows and what the tier list uses as an id. `tests/flags/weirdFlags.test.js`
 * asserts every key exists in the corpus, so a rename upstream fails loudly
 * rather than quietly shrinking the weird pool.
 */
export const WEIRD_FLAGS = {
  Nepal: "the only national flag that is not a rectangle",
  Bhutan: "a dragon holding jewels, on a diagonal split",
  Eswatini: "a shield and two spears, and the only flag with a real battle shield",
  Kiribati: "a frigatebird over a rising sun on the ocean",
  Turkmenistan: "the most intricate pattern on any flag: five hand-woven carpet guls",
  "Sri Lanka": "a lion holding a sword, with a gold border and two panels",
  Mongolia: "a column of symbols that mean fire, sun, moon, earth and water",
  Lesotho: "a black hat, which no other flag has",
  Qatar: "nine white points, and twice as long as it is tall",
  Bahrain: "five white points, and a different shape to Qatar's on purpose",
  Belize: "twelve colours and two woodcutters, the busiest flag in the world",
  Mozambique: "the only flag with a modern rifle on it",
  Zambia: "an eagle over three stripes, off in the fly corner",
  "Saint Lucia": "a triangle on a blue field, standing for the Pitons",
  Dominica: "a sisserou parrot, one of only two flags with purple",
  Malta: "the George Cross, the only flag awarded a decoration by another state",
  Cyprus: "a copper island and olive branches, on white for peace",
  Mexico: "an eagle eating a snake on a cactus, with two different official designs",
  Brunei: "two hands and a crescent, with a mast and a bird's wing",
  Oman: "crossed swords and a khanjar dagger",
  Afghanistan: "the most-changed national flag in history",
  Kyrgyzstan: "a sun with a yurt's roof inside it, and 40 rays",
  Kazakhstan: "a sun, an eagle, and an ornamental strip down the hoist",
  "Saudi Arabia": "an inscription, which makes it one of two flags never flown at half mast",
  "United Kingdom": "four flags in one, and the only one with the Union Jack in the corner",
  Tuvalu: "nine stars for nine islands, on a blue that means the ocean",
  Vanuatu: "a boar's tusk and two fern leaves, in a Y",
  "Solomon Islands": "five stars on a diagonal split",
  Fiji: "still carries the Union Jack, and every proposal to drop it has failed",
  "Papua New Guinea": "the Southern Cross and a bird of paradise, on a diagonal split",
  Kenya: "a shield and two spears over the Maasai colours",
  Namibia: "a sun with twelve rays, for twelve ethnic groups",
  "South Africa": "six colours in a Y, the most colours of any national flag",
  "Antigua and Barbuda": "a rising sun over a V",
  Grenada: "a nutmeg, and a red border with six stars",
  "San Marino": "two towers and a crown, on white and light blue",
  "Vatican City": "square, and one of two flags that is not the usual shape",
  Switzerland: "square, which almost nothing else is",
  Liechtenstein: "a crown added after the flag was mistaken for Haiti's at the Olympics",
  Andorra: "two cows and a bishop's mitre",
  Monaco: "the same colours as Indonesia, in a different order",
  Luxembourg: "almost the same flag as the Netherlands, and the difference is one shade",
  Denmark: "the oldest flag still in use",
  Japan: "a plain disc, and no other flag is simpler",
  Israel: "a prayer shawl's stripes around a star",
  Lebanon: "a cedar tree, and the only flag with a tree in the middle",
  Cambodia: "a building, which only Afghanistan and Cambodia have",
  Laos: "a white disc on two bands of red and blue",
  Myanmar: "a large white star, changed from a different design in 2010",
  Brazil: "a starry sky with 27 stars and a motto",
  Uruguay: "a sun with a face, and nine stripes",
  Paraguay: "a different design on each side, one of only three",
  Bolivia: "a stripe of ten colours the eye cannot separate",
  Peru: "a state flag and a civil flag that look nothing alike",
  Ecuador: "the same colours as Colombia and Venezuela, with a condor added",
  Guatemala: "a quetzal, and a scroll that says the date of independence",
  "El Salvador": "a triangle of volcanoes under a rainbow",
  "Costa Rica": "the only flag with red, white and blue in that order, twice as long as tall",
  Panama: "four quarters, with the stars in different corners on each side",
  Haiti: "one of three flags with a different design on each side",
  "Dominican Republic": "a cross and a book, the only flag with a bible",
  Portugal: "an armillary sphere, which is a navigational instrument",
  Greece: "nine stripes, and no other flag uses a canton like it",
  Turkey: "a crescent and star, in a shape most flags borrowed from it",
  Egypt: "an eagle, and a flag that has changed its meaning three times",
  Libya: "was once a plain green rectangle, the only one-colour flag",
  Ethiopia: "the colours most of Africa took",
  Comoros: "four stripes for four islands, and a crescent at the hoist",
  Malawi: "a rising sun, changed to a full sun and back again",
  Zimbabwe: "a bird carved from soapstone",
  Botswana: "black and white stripes, for harmony between races",
  Angola: "a machete and a cogwheel, a flag that dropped the hammer",
  Gabon: "three bands, and the middle one is a jungle",
  Nigeria: "two bands and nothing else, the plainest in Africa",
  Benin: "a vertical stripe against two horizontal ones",
  "Burkina Faso": "a star, and a name that means land of upright people",
  Senegal: "a star, and the only flag with a star in the middle of green yellow red",
  Ghana: "the first flag with pan-African colours, and a black star",
  Cameroon: "a star added in the middle, alone among its neighbours",
  Togo: "five stripes, which is unusual in West Africa",
  Liberia: "looks like the United States and has one star instead of fifty",
  "Sierra Leone": "three bands, and a flag that means unity freedom and justice",
  Guinea: "the same colours as Mali and Senegal, in a different order",
  Mali: "a flag whose green was once removed",
  Mauritania: "a crescent over a star, and it gained a red band in 2017",
  Sudan: "three bands and a triangle, like several neighbours",
  Eritrea: "a triangle with an olive wreath",
  Djibouti: "the only flag with light blue among its neighbours",
  Somalia: "a star with five points, for five regions",
  Seychelles: "rays spreading from the bottom corner, unlike any other",
  Mauritius: "four bands, and the only flag with exactly four",
  "Cape Verde": "a circle of stars that is broken, not complete",
};

/** Countries with an unusual flag, in corpus name order. */
export const WEIRD_NAMES = Object.keys(WEIRD_FLAGS);

/** Is this country one of the odd ones? */
export function isWeird(name) {
  return Object.prototype.hasOwnProperty.call(WEIRD_FLAGS, String(name || ""));
}

/** The reason, or an empty string. */
export function weirdReason(name) {
  return isWeird(name) ? WEIRD_FLAGS[String(name)] : "";
}

/**
 * How much of a pick should come from the odd ones.
 *
 * Not all of them: a mode that only ever returns the curated list would be its
 * own kind of boring, and a visitor who has seen the 80-odd odd flags wants the
 * occasional ordinary one for contrast. Four in five is high enough that the
 * button plainly does something, and low enough that it still surprises.
 */
export const WEIRD_SHARE = 0.8;

/**
 * Split a pool into the odd ones and the rest, keeping only entries that are
 * actually in the pool. A curated name that the corpus does not have cannot
 * appear, so this is where a stale entry stops mattering at runtime.
 */
export function splitPool(flags, nameOf = shortName) {
  const odd = [];
  const ordinary = [];
  for (const flag of flags) {
    if (isWeird(nameOf(flag))) odd.push(flag);
    else ordinary.push(flag);
  }
  return { odd, ordinary };
}

/**
 * Pick one flag, biased toward the odd ones.
 *
 * `random` is injectable so the behaviour is testable without pinning a
 * shuffle's internals: with a roll below WEIRD_SHARE it draws from the odd
 * pool, otherwise from everything. `avoid` is the current pick, so pressing the
 * button twice never lands on the same flag when there is another to show.
 */
export function pickWeird(flags, { random = Math.random, avoid = null, nameOf = shortName } = {}) {
  if (!flags.length) return null;
  const { odd } = splitPool(flags, nameOf);
  const useOdd = odd.length > 0 && random() < WEIRD_SHARE;
  let pool = useOdd ? odd : flags;

  // never hand back the flag already on screen if there is an alternative
  if (avoid && pool.length > 1) {
    const name = nameOf(avoid);
    const without = pool.filter((flag) => nameOf(flag) !== name);
    if (without.length) pool = without;
  }

  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index];
}

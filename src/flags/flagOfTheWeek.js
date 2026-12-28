import { filterFlagsByMode, seededIndex, shortName, utcDateKey } from "./flags.js";

const DAY = 86400000;

// iso week, like 2026-W44
export function utcWeekKey(date = new Date()) {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc - yearStart) / DAY + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

// the monday that opens an iso week. 4 january is always in week 1
export function weekKeyToMonday(weekKey) {
  const match = /^(\d{4})-W(\d{2})$/.exec(String(weekKey || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return null;
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  return new Date(jan4.getTime() - (jan4Day - 1) * DAY + (week - 1) * 7 * DAY);
}

// how many weeks after the monday of 1970-01-05 a week starts. only used to
// put the written-up flags in a stable rotation, so the exact origin is arbitrary
export function weekIndex(weekKey) {
  const monday = weekKeyToMonday(weekKey);
  if (!monday) return 0;
  return Math.round((monday.getTime() - Date.UTC(1970, 0, 5)) / (7 * DAY));
}

// step a week key forward or back, across year boundaries
export function shiftWeekKey(weekKey, weeks) {
  const monday = weekKeyToMonday(weekKey);
  if (!monday) return weekKey;
  return utcWeekKey(new Date(monday.getTime() + weeks * 7 * DAY));
}

// the monday and sunday of a week, as yyyy-mm-dd
export function weekRange(weekKey) {
  const monday = weekKeyToMonday(weekKey);
  if (!monday) return null;
  return {
    start: utcDateKey(monday),
    end: utcDateKey(new Date(monday.getTime() + 6 * DAY)),
  };
}

function positiveModulo(value, length) {
  if (!length) return 0;
  return ((value % length) + length) % length;
}

const EDITORIALS = {
  "Saint Pierre and Miquelon":
    "A tiny French overseas collectivity with a flag that somehow fits half of Europe into one canton. Basque, Breton, and Norman ships ride a green field under a tricolour sky — colonial nostalgia, island identity, and pure vexillological maximalism in one banner.",
  Armenia:
    "Three bands of colour and a quiet argument about mountains. Armenia’s flag is simple until you learn the orange is for the land and the red for the blood that held it — a national story told without a single emblem.",
  Slovakia:
    "Pan-Slavic colours with a double cross that refuses to be background decoration. Slovakia’s flag looks related to its neighbours until the coat of arms locks the hoist and makes it unmistakably its own.",
  Ireland:
    "Green, white, and orange as a peace proposal that became an identity. The Irish tricolour is short on ornament and long on meaning — union, not conquest, written as fabric.",
  Bhutan:
    "One of the only national flags that divides on a diagonal and still looks inevitable. A white dragon grips jewels across orange and yellow — Buddhism, sovereignty, and absolute refusal to be a boring rectangle.",
  Nepal:
    "The world’s only non-rectangular national flag. Two stacked pennons, a moon and a sun, and a silhouette that still makes every other flag look like it gave up early.",
  "South Africa":
    "A flag designed as a peace treaty in cloth. The Y-shape pulls colours from several past banners into one converging path — unity as geometry.",
  Mozambique:
    "An AK-47 on a national flag is rare for a reason. Mozambique keeps the weapon, the hoe, and the book as a blunt statement of how independence was won and what it was supposed to build.",
  "Principality of Wales":
    "Four lions on a quartered field, and not a dragon in sight — this is the banner of Owain Glyndŵr, not the red dragon everyone expects. That is exactly why it belongs in the archive: the flag people picture for Wales is a different flag from the one the corpus actually holds.",
  Kiribati:
    "A frigatebird over a rising sun and ocean waves. Kiribati’s flag is a map of an island nation that is mostly water, drawn with the confidence of a postage stamp that became a country.",
};

// the long version for the archive. the blurb above is the one-liner the home
// page shows; this is the "why this one" a week gets when it is behind you
const WRITE_UPS = {
  "Saint Pierre and Miquelon":
    "I keep this one near the top because it is the least plausible flag in the corpus that turns out to be entirely real. Three ships for three regional memories, one canton for France, and a green field for an island that is closer to Canada than to Paris. It also gives the archive a place to explain where Basque and Breton fishermen actually ended up, which almost no other flag can do. Look at the hoist: the tricolour is not a stripe, it is a loan.",
  Armenia:
    "The best colour story on the site. Red for the blood, blue for the sky, orange for the land, and none of it spelled out anywhere in the design — you have to be told, and then you cannot unsee it. I use Armenia whenever someone argues that a tricolour is lazy by definition. Three bands, no emblem, and the meaning still lands. It is also a reminder that the flag is younger than the alphabet it belongs to.",
  Slovakia:
    "Picked because it is the clearest case of a flag that only makes sense standing next to its neighbours. The same red-white-blue runs through half of central Europe, so the double cross on three hills is doing all the identifying. That makes it the easiest honest way to explain pan-Slavic colours without turning the archive into a history lecture. The shield is not decoration either: it is the part that keeps the flag from being someone else's.",
  Ireland:
    "Green, white, orange, and a peace deal drawn in cloth. It is the rare flag where the geometry is the message: the white in the middle is not a separator, it is the entire point, and every other choice was made to keep that band clean. It earns its week because it is an argument that got sewn rather than fought. Compare it with the tricolours it is related to and you can see exactly which part was the compromise.",
  Bhutan:
    "A diagonal, a dragon, and jewels — three decisions that should have collided and somehow did not. Bhutan is in the archive as the counter-example to every rule about national flags staying simple: the emblem is enormous, the field is split on an angle, and the whole thing still reads at a glance. Half of it is a founding myth and the other half is weather. It is also the flag most likely to make someone ask what a thunder dragon is doing on a banner in the first place.",
  Nepal:
    "The only national flag that is not a rectangle, and it has the confidence to look like two pennants because that is exactly what it is. A moon, a sun, and a silhouette that has survived every attempt to standardise it — the proportions are specified to the last degree precisely because the shape is so strange. It is here as proof that the 2:3 rectangle is a convention and not a law, and that a flag can be unbuildable in fabric and still be right.",
  "South Africa":
    "Six colours, a Y, and no heraldry at all — probably the most successful piece of design in the whole corpus. It was drawn in 1994 to close an argument, and thirty years later nobody is proposing a redesign. The trick is that the converging shape does the work an emblem would normally do, so it can borrow colours from several older banners without looking assembled. I reach for it whenever someone claims a flag has to pick one tradition.",
  Mozambique:
    "The one flag people forward to each other, because of the AK-47. The interesting part is the rest of the emblem: a hoe and a book, the same story told as work and literacy instead of a single heroic symbol. It gets a week because it forces the archive to say what an emblem is actually for, and because the answer here is unusually blunt. Flags that keep a weapon are making a claim about how the state began; this one is not subtle about it.",
  "Principality of Wales":
    "Four lions on a quartered field, and not a dragon in sight — this is the banner of Owain Glyndŵr, not the red dragon everyone expects. That is exactly why it belongs in the archive: the flag people picture for Wales is a different flag from the one the corpus actually holds. It is also the cleanest way to explain why some nations appear on the Union Jack and some do not — the answer is a 1536 act of union, not a design decision. Compare it with the crosses it sits beside and the age gap is obvious.",
  Kiribati:
    "A frigatebird over a rising sun over waves, for a country that is almost entirely ocean. The geometry is a map: the bird, the equator, the sunrise, the sea, in that order from top to bottom. It is the flag in the archive that most looks like a postage stamp that quietly became a country, and it is the one I would keep if the collection had to shrink to ten. The blue is doing more work than any field on this list.",
};

const EDITORIAL_ALIASES = {
  "Principality of Wales": ["principality of wales", "wales"],
  "Saint Pierre and Miquelon": ["saint pierre and miquelon", "saint pierre"],
};

// the corpus qualifies some records, e.g. "Saint Pierre and Miquelon (local)",
// so a write-up should still find its flag when the only difference is a
// parenthetical
function plainName(value) {
  return String(value || "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .trim()
    .toLowerCase();
}

// what the archive shows. the corpus name stays the key for links and lookups
function displayName(value) {
  return String(value || "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function editorialFlag(flags, name) {
  const aliases = (EDITORIAL_ALIASES[name] || [name]).map(plainName);
  return flags.find((flag) => aliases.includes(plainName(shortName(flag)))) || null;
}

export function editorialEntries(flags) {
  return Object.keys(EDITORIALS)
    .map((name) => {
      const flag = editorialFlag(flags, name);
      if (!flag) return null;
      return {
        name: shortName(flag),
        label: displayName(shortName(flag)),
        flag,
        blurb: EDITORIALS[name],
        writeUp: WRITE_UPS[name] || EDITORIALS[name],
      };
    })
    .filter(Boolean);
}

// the written-up flags take turns, one iso week each, in the order they are
// written above. a rotation rather than a shuffle so the archive can be rebuilt
// week by week without repeating a flag. the plain country pool is only a
// fallback in case none of them are in the corpus anymore
export function pickFlagOfTheWeek(flags, weekKey = utcWeekKey()) {
  const seed = `flag-of-the-week:${weekKey}`;
  const picks = editorialEntries(flags);
  if (picks.length) {
    return { weekKey, ...picks[positiveModulo(weekIndex(weekKey), picks.length)] };
  }

  const pool = filterFlagsByMode(flags, "countries");
  if (!pool.length) return null;
  const flag = pool[seededIndex(seed, pool.length)];
  const blurb =
    flag.funFact || flag.emblemMeaning || "A flag worth staring at for longer than usual.";
  return {
    weekKey,
    flag,
    name: shortName(flag),
    label: displayName(shortName(flag)),
    blurb,
    writeUp: [flag.funFact, flag.emblemMeaning].filter(Boolean).join(" ") || blurb,
  };
}

// the archive: this week first, then every week back. each entry carries the
// week before it so the view can offer a one-click comparison, which is why one
// extra week is resolved past the end of the list
export function weekSchedule(flags, { weeks = 0, now = new Date() } = {}) {
  const current = utcWeekKey(now);
  const total = weeks > 0 ? weeks : Math.max(editorialEntries(flags).length, 1);
  const picks = [];
  for (let back = 0; back <= total; back += 1) {
    const weekKey = shiftWeekKey(current, -back);
    const pick = pickFlagOfTheWeek(flags, weekKey);
    if (pick) picks.push({ ...pick, range: weekRange(weekKey) });
  }
  return picks.slice(0, total).map((pick, index) => ({
    ...pick,
    isCurrent: index === 0,
    previous: picks[index + 1] || null,
  }));
}

// where a week's "compare with last week" button goes. both sides of /compare
// are filled in by short name, which is what CompareFlagsView matches on
export function compareWeekQuery(entry) {
  if (!entry?.name) return null;
  return {
    path: "/compare",
    query: entry.previous?.name
      ? { a: entry.name, b: entry.previous.name }
      : { a: entry.name },
  };
}

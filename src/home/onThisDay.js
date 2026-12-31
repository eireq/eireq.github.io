// "on this day in flags" — what was adopted and what was abolished on a given
// calendar day, read straight out of the flag corpus.
//
// The corpus already carries `adoptionDate` and `cancellationDate` on most of
// its 1,755 rows, so this needs no new data and no network call. Two things
// about that data are worth knowing before reading the code:
//
//   1. It is not deduplicated. 87 names appear more than once (the same flag
//      filed under two categories, or a historical state listed per
//      predecessor), so "Flag of Kingdom of Hungary" arrives four times on
//      31 December. Rows are merged by name, keeping the first date found for
//      each field, before anything is counted.
//
//   2. January 1st is not a date in this corpus, it is "we don't know". 1,159
//      of the 2,568 dated rows land on 01-01, against a median of 3 for any
//      other day, and they are spread evenly across every century — nobody
//      adopted 197 flags on 1 January 1900. The source used the first of
//      January as a placeholder when only the year was known, so 01-01 is
//      left out of the shortlist and the page says so rather than serving a
//      wall of flags with an invented anniversary.
//
// Dates are compared by month and day only, never by year, and BC dates
// ("-0219-01-0") are skipped: they carry no usable month/day.
import { shortName } from "../flags/flags.js";

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

// Days whose count is an artefact of how the corpus was built, not history.
export const PLACEHOLDER_DAYS = new Set(["01-01"]);

/** Merge rows that share a name, first non-empty date wins per field. */
export function dedupeFlags(flags) {
  const byName = new Map();
  for (const flag of flags || []) {
    const name = String(flag?.name || "").trim();
    if (!name) continue;
    const kept = byName.get(name);
    if (!kept) {
      byName.set(name, {
        name,
        svgUrl: flag.svgUrl || "",
        category: flag.category || "",
        adoptionDate: flag.adoptionDate || null,
        cancellationDate: flag.cancellationDate || null,
      });
      continue;
    }
    if (!kept.adoptionDate && flag.adoptionDate) kept.adoptionDate = flag.adoptionDate;
    if (!kept.cancellationDate && flag.cancellationDate) {
      kept.cancellationDate = flag.cancellationDate;
    }
    if (!kept.svgUrl && flag.svgUrl) kept.svgUrl = flag.svgUrl;
  }
  return [...byName.values()];
}

function yearOf(date) {
  const match = DAY_PATTERN.exec(String(date || ""));
  return match ? Number(match[1]) : null;
}

function monthDayOf(date) {
  const match = DAY_PATTERN.exec(String(date || ""));
  return match ? `${match[2]}-${match[3]}` : null;
}

/**
 * Every adoption and abolition on a month-day, as two lists.
 *
 * Each entry keeps the year it happened, because the year is the interesting
 * part ("1948, 1947, 1947…"). Pass a `dateKey` like "2026-12-31" or just
 * "12-31"; only the last five characters are read.
 *
 * `flags` is optional and is merged by name if it arrives undeduplicated;
 * passing the output of `dedupeFlags` skips that work.
 */
export function eventsOn(dateKey, flags = []) {
  const key = String(dateKey || "").slice(-5);
  const adopted = [];
  const abolished = [];

  for (const flag of flags) {
    const adoptedYear = yearOf(flag.adoptionDate);
    if (adoptedYear != null && monthDayOf(flag.adoptionDate) === key) {
      adopted.push({ name: flag.name, short: shortName(flag), year: adoptedYear, svgUrl: flag.svgUrl });
    }
    const abolishedYear = yearOf(flag.cancellationDate);
    if (abolishedYear != null && monthDayOf(flag.cancellationDate) === key) {
      abolished.push({
        name: flag.name,
        short: shortName(flag),
        year: abolishedYear,
        svgUrl: flag.svgUrl,
      });
    }
  }

  // oldest first: the page reads as a timeline rather than a jumble
  adopted.sort((a, b) => a.year - b.year || a.short.localeCompare(b.short));
  abolished.sort((a, b) => a.year - b.year || a.short.localeCompare(b.short));
  return { adopted, abolished, key };
}

/**
 * The day to feature, and the day to fall back to.
 *
 * Some days genuinely have nothing in the corpus (37 of 366 do, from 02-09 to
 * 12-22). Rather than hide the card on those days, walk forward to the nearest
 * day that does have something, and say which day was used.
 */
export function pickOnThisDay(flags, dateKey) {
  const corpus = dedupeFlags(flags);
  const key = String(dateKey || "").slice(-5);
  if (!/^\d{2}-\d{2}$/.test(key)) return null;

  const [month, day] = key.split("-").map(Number);
  for (let step = 0; step < 366; step += 1) {
    const probe = new Date(Date.UTC(2001, month - 1, day + step));
    const probeKey = `${String(probe.getUTCMonth() + 1).padStart(2, "0")}-${String(
      probe.getUTCDate(),
    ).padStart(2, "0")}`;
    if (PLACEHOLDER_DAYS.has(probeKey)) continue;
    const events = eventsOn(probeKey, corpus);
    if (events.adopted.length || events.abolished.length) {
      return {
        ...events,
        requested: key,
        dateKey: probeKey,
        exact: probeKey === key,
        daysAhead: step,
      };
    }
  }
  return null;
}

/** "31 december" from a "12-31" key, in the active locale's month names. */
export function formatDayMonth(key, locale = "en") {
  const [month, day] = String(key || "").split("-").map(Number);
  if (!month || !day) return "";
  const date = new Date(Date.UTC(2001, month - 1, day));
  const monthName = date.toLocaleDateString(locale, { month: "long", timeZone: "UTC" });
  return `${day} ${monthName}`;
}

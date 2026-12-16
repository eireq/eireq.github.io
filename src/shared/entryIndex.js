// Sorting and filtering for the index pages that list a lot of cards
// (games and tools). Entries look like:
//   { path, label, text, group }
// where label and text are i18n keys and group is an id matched against the
// page's group label list.

export const INDEX_SORTS = ["group", "name-asc", "name-desc"];

export const DEFAULT_SORT = "group";

export function normalizeSort(value) {
  return INDEX_SORTS.includes(value) ? value : DEFAULT_SORT;
}

function compareLabels(labelOf) {
  const collator = new Intl.Collator(undefined, {
    sensitivity: "base",
    numeric: true,
  });
  return (a, b) => collator.compare(labelOf(a), labelOf(b));
}

export function filterEntries(entries, query, labelOf, textOf) {
  const needle = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!needle) return entries.slice();
  return entries.filter((entry) => {
    const haystack = [labelOf(entry), textOf(entry), entry.path]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

/**
 * Arrange entries into the sections to render.
 * Returns `[{ id, entries }]`; `id` is "" when the section has no heading.
 * Grouped order follows `groupOrder` when it is given, then anything left
 * over in the order it appears. Inside a group the page's own order stays, so
 * hand-picked picks do not turn into an alphabet soup.
 */
export function arrangeEntries(entries, sort, labelOf, groupOrder = []) {
  const list = entries.slice();

  if (sort === "name-asc" || sort === "name-desc") {
    list.sort(compareLabels(labelOf));
    if (sort === "name-desc") list.reverse();
    return [{ id: "", entries: list }];
  }

  const order = [...groupOrder];
  const buckets = new Map(order.map((id) => [id, []]));
  const extra = [];
  for (const entry of list) {
    const id = entry.group || "";
    if (!buckets.has(id)) {
      buckets.set(id, []);
      extra.push(id);
    }
    buckets.get(id).push(entry);
  }
  return [...order, ...extra]
    .filter((id) => buckets.get(id)?.length)
    .map((id) => ({ id, entries: buckets.get(id) }));
}

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "../i18n.js";
import { DEFAULT_SORT, arrangeEntries, filterEntries, normalizeSort } from "../shared/entryIndex.js";
import { shotUrl } from "../about/projectShots.js";

const props = defineProps({
  // [{ path, label, text, group }] — label and text are i18n keys.
  entries: { type: Array, required: true },
  // [{ id, label }] — label is an already-translated group heading.
  groups: { type: Array, default: () => [] },
});

const { t } = useI18n();

function readSavedSort() {
  try {
    return normalizeSort(window.localStorage.getItem("index-sort"));
  } catch {
    return DEFAULT_SORT;
  }
}

const sort = ref(readSavedSort());
const query = ref("");

function setSort(value) {
  sort.value = normalizeSort(value);
  try {
    window.localStorage.setItem("index-sort", sort.value);
  } catch {
    // a blocked localStorage just means the choice lasts this visit
  }
}

const groupLabels = computed(
  () => new Map(props.groups.map((group) => [group.id, group.label])),
);

const groupOrder = computed(() => props.groups.map((group) => group.id));

const visible = computed(() =>
  filterEntries(props.entries, query.value, (entry) => t(entry.label), (entry) =>
    t(entry.text),
  ),
);

const sections = computed(() =>
  arrangeEntries(visible.value, sort.value, (entry) => t(entry.label), groupOrder.value),
);

// A card gets a picture when one exists for its route. Entries without a
// screenshot keep the plain text card, so a new page does not look broken while
// it waits for its shot.
const base = import.meta.env.BASE_URL;

const withShots = computed(() =>
  sections.value.map((section) => ({
    ...section,
    entries: section.entries.map((entry) => {
      const shot = shotUrl(entry.path, base);
      const initial = shot
        ? ""
        : t(entry.label).replace(/^[^a-z0-9]+/i, "").charAt(0).toUpperCase() || "?";
      return { ...entry, shot, initial };
    }),
  })),
);
</script>

<template>
  <div class="index">
    <div class="index-controls">
      <label class="index-field index-search">
        <span>{{ t("index.search") }}</span>
        <input
          :value="query"
          type="search"
          :placeholder="t('index.searchPlaceholder')"
          autocomplete="off"
          @input="query = $event.target.value"
        />
      </label>

      <label class="index-field index-sort">
        <span>{{ t("index.sortBy") }}</span>
        <select :value="sort" @change="setSort($event.target.value)">
          <option value="group">{{ t("index.sortGroup") }}</option>
          <option value="name-asc">{{ t("index.sortNameAsc") }}</option>
          <option value="name-desc">{{ t("index.sortNameDesc") }}</option>
        </select>
      </label>
    </div>

    <p v-if="!visible.length" class="index-empty">{{ t("index.empty") }}</p>

    <section
      v-for="section in withShots"
      :key="section.id || 'all'"
      class="index-section"
    >
      <h2 v-if="section.id && groupLabels.has(section.id)">
        {{ groupLabels.get(section.id) }}
      </h2>

      <div class="index-grid">
        <router-link
          v-for="entry in section.entries"
          :key="entry.path"
          class="index-card"
          :class="{ 'index-card--shot': entry.shot || entry.initial }"
          :to="entry.path"
        >
          <span v-if="entry.shot" class="index-shot">
            <img
              :src="entry.shot"
              alt=""
              width="400"
              height="225"
              loading="lazy"
              decoding="async"
            />
          </span>
          <span v-else-if="entry.initial" class="index-initial">{{ entry.initial }}</span>
          <h3>{{ t(entry.label) }}</h3>
          <p>{{ t(entry.text) }}</p>
        </router-link>
      </div>
    </section>
  </div>
</template>

<style scoped>
.index-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 34px;
}

.index-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.index-field > span {
  color: #888;
  font-size: 13px;
  text-transform: lowercase;
  letter-spacing: 0.5px;
}

.index-search {
  flex: 1 1 260px;
}

.index-field input,
.index-field select {
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid #222;
  background: #000;
  color: #fff;
  font: inherit;
  font-size: 16px;
  border-radius: 0;
}

.index-field input:hover,
.index-field select:hover,
.index-field input:focus,
.index-field select:focus {
  border-color: #fff;
}

.index-sort {
  flex: 0 1 200px;
}

.index-empty {
  color: #888;
  font-size: 16px;
}

.index-section + .index-section {
  margin-top: 34px;
}

.index-section h2 {
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: normal;
  color: #888;
  text-transform: lowercase;
  letter-spacing: 2px;
}

.index-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}.index-card {
  display: block;
  padding: 22px 24px;
  border: 1px solid #222;
  color: #fff;
  text-decoration: none;
  transition: 0.2s;
  min-height: 140px;
}

/* a card with a picture becomes a card with a picture: the image runs to the
   edges and the text keeps the padding */
.index-card--shot {
  padding: 0 0 22px;
  overflow: hidden;
}

.index-card--shot h3 {
  padding: 0 24px;
  margin-top: 18px;
}

.index-card--shot p {
  padding: 0 24px;
}

.index-shot {
  display: block;
  aspect-ratio: 16 / 9;
  background: #0d0d0d;
  border-bottom: 1px solid #1a1a1a;
  overflow: hidden;
}

.index-shot img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.index-initial {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 9;
  background: #0d0d0d;
  border-bottom: 1px solid #1a1a1a;
  color: #2e2e2e;
  font-size: 44px;
  letter-spacing: -2px;
}

.index-card:hover {
  border-color: #fff;
  transform: translateY(-3px);
}

.index-card h3 {
  margin: 0 0 10px;
  font-size: 22px;
}

.index-card p {
  margin: 0;
  color: #888;
  font-size: 16px;
  line-height: 1.6;
}

@media (max-width: 800px) {
  .index-grid {
    grid-template-columns: 1fr;
  }

  .index-sort {
    flex: 1 1 100%;
  }
}
</style>

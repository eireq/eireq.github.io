<template>
  <main class="weeks">
    <p class="back">
      <RouterLink to="/flagdb">{{ t("flagDb.weeksBack") }}</RouterLink>
    </p>
    <h1>{{ t("flagDb.weeksTitle") }}</h1>
    <p class="intro">{{ t("flagDb.weeksIntro") }}</p>

    <p v-if="!ready" class="status">{{ t("flagDb.loading") }}</p>
    <p v-else-if="!current" class="status">{{ t("flagDb.weeksEmpty") }}</p>

    <template v-else>
      <section class="feature" :aria-label="t('flagDb.weeksThisWeek')">
        <p class="kicker">{{ t("flagDb.weeksThisWeek") }}</p>
        <div class="feature-body">
          <RouterLink
            class="feature-art"
            :to="flagRoute(current.flag)"
            :aria-label="current.label"
          >
            <img :src="imageUrl(current.flag.svgUrl)" :alt="current.label" />
          </RouterLink>
          <div class="feature-copy">
            <p class="week-label">
              <span class="week-key">{{ current.weekKey }}</span>
              <span v-if="current.range" class="week-range">{{
                rangeLabel(current.range)
              }}</span>
            </p>
            <h2>{{ current.label }}</h2>
            <p class="lead">{{ current.blurb }}</p>
            <p v-if="current.writeUp && current.writeUp !== current.blurb" class="write-up">
              {{ current.writeUp }}
            </p>
            <div class="actions">
              <RouterLink class="button" :to="flagRoute(current.flag)">{{
                t("flagDb.weeksOpenFlag")
              }}</RouterLink>
              <RouterLink
                v-if="current.previous"
                class="button button--ghost"
                :to="compareTo(current)"
                >{{ t("flagDb.weeksCompare") }}</RouterLink
              >
            </div>
          </div>
        </div>
      </section>

      <section v-if="past.length" class="archive" :aria-label="t('flagDb.weeksArchive')">
        <h2 class="archive-title">{{ t("flagDb.weeksArchive") }}</h2>
        <p class="archive-note">{{ t("flagDb.weeksArchiveNote") }}</p>
        <ol class="entries">
          <li v-for="entry in past" :key="entry.weekKey" class="entry">
            <RouterLink
              class="entry-art"
              :to="flagRoute(entry.flag)"
              :aria-label="entry.label"
            >
              <img :src="imageUrl(entry.flag.svgUrl)" :alt="entry.label" />
            </RouterLink>
            <div class="entry-copy">
              <p class="week-label">
                <span class="week-key">{{ entry.weekKey }}</span>
                <span v-if="entry.range" class="week-range">{{
                  rangeLabel(entry.range)
                }}</span>
              </p>
              <h3>
                <RouterLink :to="flagRoute(entry.flag)">{{ entry.label }}</RouterLink>
              </h3>
              <p class="lead">{{ entry.blurb }}</p>
              <p v-if="entry.writeUp && entry.writeUp !== entry.blurb" class="write-up">
                {{ entry.writeUp }}
              </p>
              <div class="actions">
                <RouterLink
                  v-if="entry.previous"
                  class="button button--ghost"
                  :to="compareTo(entry)"
                  >{{ t("flagDb.weeksCompare") }}</RouterLink
                >
                <RouterLink
                  v-else
                  class="button button--ghost"
                  :to="compareTo(entry)"
                  >{{ t("flagDb.weeksCompareOne") }}</RouterLink
                >
                <RouterLink class="text-link" :to="flagRoute(entry.flag)">{{
                  t("flagDb.weeksOpenFlag")
                }}</RouterLink>
              </div>
            </div>
          </li>
        </ol>
      </section>
    </template>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { flagSlug, imageUrl, loadFlags } from "./flags.js";
import { compareWeekQuery, weekSchedule } from "./flagOfTheWeek.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const ready = ref(false);
const schedule = ref([]);

const current = computed(() => schedule.value[0] || null);
const past = computed(() => schedule.value.slice(1));

onMounted(async () => {
  schedule.value = weekSchedule(await loadFlags());
  ready.value = true;
});

function flagRoute(flag) {
  return { name: "flag-detail", params: { flagId: flagSlug(flag) } };
}

function compareTo(entry) {
  return compareWeekQuery(entry) || "/compare";
}

function rangeLabel(range) {
  return `${formatDay(range.start)} – ${formatDay(range.end)}`;
}

function formatDay(value) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}
</script>

<style scoped>
.weeks {
  width: min(100%, 1080px);
  margin: 0 auto;
  padding: 68px 30px 96px;
  color: #f4f1e8;
}

.back a {
  color: #aaa79f;
}

h1 {
  margin: 18px 0 12px;
  font-size: clamp(42px, 7vw, 72px);
  line-height: 1;
  letter-spacing: -2px;
}

.intro {
  max-width: 620px;
  color: #aaa79f;
  line-height: 1.6;
}

.status {
  margin-top: 28px;
  color: #aaa79f;
}

.week-label {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: baseline;
  margin: 0 0 8px;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #7d7a72;
}

.week-key {
  color: #f5cf3d;
}

.kicker {
  margin: 36px 0 12px;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #7d7a72;
}

.feature {
  margin-top: 20px;
  padding: 26px;
  border: 1px solid #292824;
  background: #131311;
}

.feature-body {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 30px;
  align-items: start;
}

.feature-art {
  display: block;
  padding: 18px;
  background: #0b0b0a;
  border: 1px solid #232320;
}

.feature-art img {
  display: block;
  width: 100%;
  max-height: 340px;
  object-fit: contain;
}

.feature-copy h2 {
  margin: 0 0 12px;
  font-size: clamp(30px, 4vw, 44px);
  line-height: 1.05;
  letter-spacing: -1px;
}

.lead {
  margin: 0;
  font-size: 17px;
  line-height: 1.65;
  color: #d8d4c9;
}

.write-up {
  margin: 14px 0 0;
  line-height: 1.65;
  color: #aaa79f;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 22px;
}

.button {
  display: inline-block;
  padding: 11px 16px;
  border: 1px solid #f5cf3d;
  color: #f5cf3d;
  text-decoration: none;
  font-size: 14px;
}

.button:hover {
  background: #f5cf3d;
  color: #0b0b0a;
}

.button--ghost {
  border-color: #3a3831;
  color: #d8d4c9;
}

.button--ghost:hover {
  background: #232320;
  color: #f4f1e8;
}

.text-link {
  color: #aaa79f;
  font-size: 14px;
}

.archive {
  margin-top: 48px;
}

.archive-title {
  margin: 0 0 6px;
  font-size: clamp(26px, 3.4vw, 36px);
  letter-spacing: -1px;
}

.archive-note {
  margin: 0 0 8px;
  color: #7d7a72;
  font-size: 14px;
  line-height: 1.5;
}

.entries {
  margin: 0;
  padding: 0;
  list-style: none;
}

.entry {
  display: grid;
  grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
  gap: 26px;
  padding: 26px 0;
  border-top: 1px solid #292824;
}

.entry-art {
  display: block;
  padding: 14px;
  background: #0b0b0a;
  border: 1px solid #232320;
  align-self: start;
}

.entry-art img {
  display: block;
  width: 100%;
  max-height: 190px;
  object-fit: contain;
}

.entry-copy h3 {
  margin: 0 0 10px;
  font-size: 26px;
  letter-spacing: -0.5px;
}

.entry-copy h3 a {
  color: inherit;
  text-decoration: none;
}

.entry-copy h3 a:hover {
  text-decoration: underline;
  text-decoration-color: #f5cf3d;
}

.entry .lead {
  font-size: 16px;
}

@media (max-width: 820px) {
  .feature-body,
  .entry {
    grid-template-columns: 1fr;
  }

  .feature-art img {
    max-height: 260px;
  }
}

@media (max-width: 640px) {
  .weeks {
    padding: 48px 18px 72px;
  }

  .feature {
    padding: 18px;
  }
}
</style>

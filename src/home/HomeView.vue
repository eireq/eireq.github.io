<template>
  <main class="home-page">
    <section class="hero">
      <h1>{{ t("home.greeting") }}<br />{{ t("home.signature") }}</h1>
      <p class="lead">{{ t("home.lead") }}</p>
      <div class="hero-actions">
        <RouterLink class="button" to="/flagdb">{{
          t("home.flagDbCta")
        }}</RouterLink>
        <RouterLink class="button" to="/games/hexo">{{
          t("home.hexoCta")
        }}</RouterLink>
        <button class="button button--ghost" type="button" @click="feelChaotic">
          {{ t("home.chaoticCta") }}
        </button>
        <RouterLink class="button button--ghost" to="/me">{{
          t("home.about")
        }}</RouterLink>
      </div>
    </section>

    <section class="today" aria-labelledby="today-title">
      <h2 id="today-title">{{ t("home.todayTitle") }}</h2>
      <div class="today-grid">
        <article class="today-card today-card--flag">
          <div class="today-card__copy">
            <p class="kicker">{{ t("home.weekTitle") }}</p>
            <p class="week-meta">
              <span v-if="weekly">{{ weekly.weekKey }}</span>
              <RouterLink to="/flagdb/weeks">{{ t("home.weekArchive") }}</RouterLink>
            </p>
            <h3 v-if="weekly">{{ weekly.name }}</h3>
            <p v-if="weekly" class="week-blurb">{{ weekly.blurb }}</p>
            <div v-if="weekly" class="hero-actions">
              <RouterLink class="button" :to="flagRoute(weekly.flag)">{{
                t("home.weekOpen")
              }}</RouterLink>
              <RouterLink
                class="button button--ghost"
                :to="{ path: '/compare', query: { a: weekly.name } }"
                >{{ t("home.weekCompare") }}</RouterLink
              >
            </div>
          </div>
          <RouterLink
            v-if="weekly"
            class="flag-art"
            :to="flagRoute(weekly.flag)"
            :aria-label="weekly.name"
          >
            <img
              v-if="weekImage"
              :src="weekImage"
              :alt="weekly.flag.name"
            />
          </RouterLink>
        </article>

        <RouterLink class="today-card" :to="dailyCard.to">
          <p class="kicker">{{ t(dailyCard.kicker) }}</p>
          <h3>{{ t(dailyCard.title) }}</h3>
          <p>{{ t(dailyCard.text) }}</p>
          <span class="go">{{ t("home.todayOpen") }}</span>
        </RouterLink>

        <RouterLink class="today-card" :to="gameDest">
          <p class="kicker">{{ t("home.todayGame") }}</p>
          <h3>{{ gameInfo.titleKey ? t(gameInfo.titleKey) : gameInfo.title }}</h3>
          <p v-if="gameInfo.detail">{{ gameInfo.detail }}</p>
          <span class="go">{{ t("home.todayPlay") }}</span>
        </RouterLink>
      </div>
      <p v-if="news" class="today-news">
        <span class="kicker">{{ t("home.todayNews") }}</span>
        <RouterLink :to="news.to">{{ news.label }}</RouterLink>
        <span>{{ news.text }}</span>
        <RouterLink to="/whats-new">{{ t("home.todayNewsMore") }}</RouterLink>
      </p>
    </section>

    <section
      v-if="onThisDay"
      class="on-this-day"
      aria-labelledby="on-this-day-title"
    >
      <h2 id="on-this-day-title">{{ t("home.onThisDay") }}</h2>
      <p class="day-label">
        <strong>{{ onThisDayLabel }}</strong>
        <span v-if="!onThisDay.exact" class="day-note">{{
          t("home.onThisDayAhead")
        }}</span>
      </p>
      <div class="day-grid">
        <div class="day-column">
          <p class="kicker">{{ t("home.onThisDayAdopted") }}</p>
          <ul v-if="onThisDay.adopted.length">
            <li v-for="entry in shownAdopted" :key="'a-' + entry.name">
              <span class="year">{{ entry.year }}</span>
              <RouterLink :to="flagRoute(entry)">{{ entry.short }}</RouterLink>
            </li>
          </ul>
          <p v-else class="day-empty">{{ t("home.onThisDayEmpty") }}</p>
          <details v-if="onThisDay.adopted.length > DAY_LIMIT" class="day-more">
            <summary>
              {{ t("home.onThisDayMore").replace("{n}", onThisDay.adopted.length - DAY_LIMIT) }}
            </summary>
            <ul>
              <li v-for="entry in restAdopted" :key="'ar-' + entry.name">
                <span class="year">{{ entry.year }}</span>
                <RouterLink :to="flagRoute(entry)">{{ entry.short }}</RouterLink>
              </li>
            </ul>
          </details>
        </div>
        <div class="day-column">
          <p class="kicker">{{ t("home.onThisDayAbolished") }}</p>
          <ul v-if="onThisDay.abolished.length">
            <li v-for="entry in shownAbolished" :key="'b-' + entry.name">
              <span class="year">{{ entry.year }}</span>
              <RouterLink :to="flagRoute(entry)">{{ entry.short }}</RouterLink>
            </li>
          </ul>
          <p v-else class="day-empty">{{ t("home.onThisDayEmpty") }}</p>
          <details v-if="onThisDay.abolished.length > DAY_LIMIT" class="day-more">
            <summary>
              {{ t("home.onThisDayMore").replace("{n}", onThisDay.abolished.length - DAY_LIMIT) }}
            </summary>
            <ul>
              <li v-for="entry in restAbolished" :key="'br-' + entry.name">
                <span class="year">{{ entry.year }}</span>
                <RouterLink :to="flagRoute(entry)">{{ entry.short }}</RouterLink>
              </li>
            </ul>
          </details>
        </div>
      </div>
    </section>

    <section class="vitals" aria-labelledby="vitals-title">
      <h2 id="vitals-title">{{ t("home.vitalsTitle") }}</h2>
      <ul class="vital-strip">
        <li v-for="vital in vitals" :key="vital.id">
          <strong>{{ formatNumber(vital.value) }}</strong>
          <span>{{ t(vital.label) }}</span>
        </li>
      </ul>
      <p class="vital-note">{{ t("home.vitalsNote") }}</p>
    </section>

    <section class="counter" aria-labelledby="counter-title">
      <h2 id="counter-title">{{ t("home.counterTitle") }}</h2>
      <div class="counter-box">
        <p class="counter-label">{{ counterLabel }}</p>
        <!-- one span per digit, so the digits read like a physical counter and
             the commas sit between them instead of inside a single string -->
        <p class="counter-digits" :aria-label="counterAria">
          <template v-if="counterParts.length">
            <template v-for="(part, index) in counterParts" :key="index">
              <span v-if="part === ','" class="counter-comma">,</span>
              <span v-else class="counter-digit">{{ part }}</span>
            </template>
          </template>
          <!-- still waiting: dim placeholders keep the box from resizing -->
          <template v-else-if="!counterSettled">
            <span
              v-for="slot in 4"
              :key="'ph-' + slot"
              class="counter-digit counter-digit--empty"
              aria-hidden="true"
              >·</span
            >
          </template>
          <!-- answered, and the answer was no: say so instead of showing a
               permanently dead row of dots -->
          <span v-else class="counter-failed">{{ t("home.counterFailed") }}</span>
        </p>
        <p v-if="counterToday" class="counter-today">
          {{ t("home.counterToday").replace("{n}", formatNumber(counterToday)) }}
        </p>
      </div>
      <p class="counter-note">{{ t("home.counterNote") }}</p>
      <p class="counter-note counter-note--small">{{ t("home.counterOffNote") }}</p>
    </section>

    <section class="what-to-do" aria-labelledby="what-to-do-title">
      <h2 id="what-to-do-title">{{ t("home.whatTitle") }}</h2>
      <p class="section-intro">{{ t("home.whatIntro") }}</p>
      <div v-for="group in groups" :key="group.title" class="feature-group">
        <h3 class="group-title">{{ t(group.title) }}</h3>
        <div class="feature-grid">
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            class="feature"
            :to="item.to"
          >
            <span v-if="fresh.has(item.to)" class="mark">new</span>
            <h3>{{ t(item.title) }}</h3>
            <p>{{ t(item.text) }}</p>
          </RouterLink>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref, computed } from "vue";
import { useRouter } from "vue-router";
import { pickChaoticDestination } from "@/home/chaoticDestinations.js";
import { flagSlug, loadFlags, utcDateKey } from "@/flags/flags.js";
import { cachedFlagImageUrl } from "@/shared/flagImageCache.js";
import { pickFlagOfTheWeek } from "@/flags/flagOfTheWeek.js";
import {
  describeTodayGame,
  latestWhatsNew,
  pickTodayDaily,
  pickTodayGame,
} from "@/home/todayStrip.js";
import { pickOnThisDay, formatDayMonth } from "@/home/onThisDay.js";
import { buildVitals } from "@/home/siteVitals.js";
import { fetchVisitCount, installCounter } from "@/home/visitorCounter.js";
import { useI18n } from "../i18n.js";

const { t, language } = useI18n();
const router = useRouter();

// how many flags a column shows before it links out to the whole day
const DAY_LIMIT = 6;

const flags = ref([]);
const weekly = ref(null);
const weekImage = ref("");
const onThisDay = ref(null);
const visits = ref(null);
const visitsToday = ref(null);
// false while the counter is still being asked, so the widget can tell
// "not answered yet" apart from "answered, and the answer was no"
const counterSettled = ref(false);
const vitals = computed(() => buildVitals(flags.value));

// fetchVisitCount() resolves to { text, digits, value } or null, so every read
// of the total goes through .value. Formatting the object instead of the number
// is what turned the counter into "NaN".
const totalVisits = computed(() => visits.value?.value ?? null);
const todayVisits = computed(() => visitsToday.value?.value ?? null);

// the counter shows one box per digit, with the thousands separators as their
// own thin elements, so it reads like a physical odometer rather than a sentence
const counterParts = computed(() => {
  if (totalVisits.value == null) return [];
  return formatNumber(totalVisits.value).split("");
});

const counterToday = computed(() => todayVisits.value);

const counterReady = computed(() => totalVisits.value != null);

const counterLabel = computed(() =>
  counterReady.value ? t("home.counterLabel") : t("home.counterLabelQuiet"),
);

const counterAria = computed(() =>
  totalVisits.value == null
    ? ""
    : t("home.counterAria").replace("{n}", formatNumber(totalVisits.value)),
);
const dailyCard =
  pickTodayDaily() === "flag"
    ? {
        to: "/games/daily",
        kicker: "games.dailyFlag",
        title: "home.todayFlagTitle",
        text: "home.todayFlagText",
      }
    : {
        to: "/tools/pi",
        kicker: "tools.pi",
        title: "home.todayPiTitle",
        text: "home.todayPiText",
      };
const gameDest = pickTodayGame();
const gameInfo = describeTodayGame(gameDest);
const news = latestWhatsNew();

const fresh = new Set([
  "/games/hexle",
  "/games/closest",
  "/games/onion",
  "/games/daily",
  "/games/connect",
  "/games/kerf",
  "/games/roof",
  "/compare",
  "/tiers",
  "/lingo",
  "/dum",
  "/tools/periodic",
  "/pumpernickel",
]);

const groups = [
  {
    title: "home.groupQuick",
    items: [
      { to: "/games/onion", title: "games.onion", text: "games.onionText" },
      { to: "/games/hexle", title: "games.hexle", text: "games.hexleText" },
      { to: "/games/daily", title: "games.dailyFlag", text: "games.dailyFlagText" },
      { to: "/games/closest", title: "games.closest", text: "games.closestText" },
      { to: "/tools/pi", title: "tools.pi", text: "tools.piText" },
      { to: "/games/flagquiz", title: "games.flagQuiz", text: "games.flagQuizText" },
    ],
  },
  {
    title: "home.groupDeep",
    items: [
      { to: "/games/hexo", title: "games.hexo", text: "games.hexoText" },
      { to: "/games/connect", title: "games.connect", text: "games.connectText" },
      { to: "/games/go", title: "games.go", text: "games.goText" },
      { to: "/games/hexchess", title: "games.hexchess", text: "games.hexchessText" },
      { to: "/eirchess", title: "games.eirchess", text: "games.eirchessText" },
      { to: "/games/actuallyworstfish", title: "games.actuallyworstfish", text: "games.actuallyworstfishText" },
      { to: "/games/otrio", title: "games.otrio", text: "games.otrioText" },
      { to: "/games/racing", title: "games.racing", text: "games.racingText" },
      { to: "/games/kerf", title: "games.kerf", text: "games.kerfText" },
      { to: "/games/roof", title: "games.roof", text: "games.roofText" },
      { to: "/kht", title: "games.kht", text: "games.khtText" },
    ],
  },
  {
    title: "home.groupExplore",
    items: [
      { to: "/pumpernickel", title: "tools.pumpernickel", text: "tools.pumpernickelText" },
      { to: "/tools/periodic", title: "tools.periodic", text: "tools.periodicText" },
      { to: "/coldwar", title: "tools.coldwar", text: "tools.coldwarText" },
      { to: "/dum", title: "tools.dum", text: "tools.dumText" },
      { to: "/lingo", title: "tools.lingo", text: "tools.lingoText" },
      { to: "/flagdb", title: "tools.flagDatabase", text: "tools.flagDatabaseText" },
      { to: "/flagdb/weeks", title: "tools.weeks", text: "tools.weeksText" },
      { to: "/rc", title: "tools.randomCountry", text: "tools.randomCountryText" },
      { to: "/saves", title: "tools.saves", text: "tools.savesText" },
      { to: "/art", title: "nav.art", text: "art.intro" },
      { to: "/whats-new", title: "misc.whatsNew", text: "misc.whatsNewText" },
      { to: "/compare", title: "tools.compare", text: "tools.compareText" },
      { to: "/tiers", title: "tools.tierList", text: "tools.tierListText" },
      { to: "/jworld", title: "home.featJworld", text: "home.featJworldText" },
      { to: "/jpol", title: "misc.jpol", text: "misc.jpolText" },
    ],
  },
];

onMounted(async () => {
  // The counter must not wait behind the flag corpus: that is a 780 kB JSON and
  // an image fetch, and queueing the two counter requests behind it left the
  // widget showing placeholders for seconds on a cold load. Start it first, on
  // its own, and let the corpus load in parallel.
  startCounter();
  await loadPageContent();
});

async function loadPageContent() {
  flags.value = await loadFlags();
  weekly.value = pickFlagOfTheWeek(flags.value);
  if (weekly.value?.flag) {
    weekImage.value = await cachedFlagImageUrl(weekly.value.flag.svgUrl);
  }
  onThisDay.value = pickOnThisDay(flags.value, utcDateKey());
}

// Both requests are optional decoration. A blocked request, a missing account or
// a slow network must leave the page exactly as it is, so every outcome is
// handled and nothing here throws.
async function startCounter() {
  installCounter();
  const day = utcDateKey();
  const [total, today] = await Promise.all([
    fetchVisitCount(),
    fetchVisitCount({ start: day }),
  ]);
  visits.value = total;
  visitsToday.value = today;
  counterSettled.value = true;
}

// The chosen day can be a neighbour of today (some days have nothing in the
// corpus), so the label has to come from the entry, not from the clock.
const onThisDayLabel = computed(() =>
  onThisDay.value ? formatDayMonth(onThisDay.value.dateKey, localeFor(language.value)) : "",
);

const shownAdopted = computed(() => (onThisDay.value?.adopted || []).slice(0, DAY_LIMIT));
const shownAbolished = computed(() =>
  (onThisDay.value?.abolished || []).slice(0, DAY_LIMIT),
);
const restAdopted = computed(() => (onThisDay.value?.adopted || []).slice(DAY_LIMIT));
const restAbolished = computed(() => (onThisDay.value?.abolished || []).slice(DAY_LIMIT));

// joke locales (uwu, pirate, emoji) have no Intl month names of their own
const REAL_LOCALES = new Set(["eng", "deu", "rus", "slk"]);
function localeFor(code) {
  return REAL_LOCALES.has(code) ? code : "en";
}

function formatNumber(value) {
  return new Intl.NumberFormat(localeFor(language.value)).format(value);
}

function flagRoute(flag) {
  return {
    name: "flag-detail",
    params: { flagId: flagSlug(flag) },
  };
}

function feelChaotic() {
  // full load so a tab left open across a deploy still gets current chunks
  const dest = pickChaoticDestination();
  window.location.assign(router.resolve(dest).href);
}
</script>

<style scoped>
.home-page {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 80px 30px 100px;
  gap: 72px;
}

.hero {
  max-width: 820px;
}

h1 {
  font-size: clamp(52px, 10vw, 96px);
  line-height: 0.95;
  margin: 0 0 18px;
  letter-spacing: -4px;
}

.lead,
.section-intro,
.week-blurb,
.week-meta,
.feature p {
  color: #888;
  line-height: 1.6;
}

.lead {
  margin: 0 0 28px;
  font-size: 18px;
  max-width: 620px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 18px;
  border: 1px solid #fff;
  border-radius: 0;
  background: #fff;
  color: #000;
  text-decoration: none;
  font: inherit;
  font-size: 15px;
  cursor: pointer;
}

.button--ghost {
  background: transparent;
  color: #fff;
}

.what-to-do h2,
.today h2 {
  margin: 0 0 12px;
  font-size: clamp(28px, 5vw, 40px);
  letter-spacing: -1px;
}

.section-intro {
  margin: 0 0 28px;
  max-width: 640px;
}

.today-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(220px, 0.8fr) minmax(220px, 0.8fr);
  gap: 16px;
  align-items: start;
}

.today-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 180px;
  padding: 24px;
  border: 1px solid #222;
  color: #fff;
  text-decoration: none;
}

a.today-card:hover {
  border-color: #fff;
}

.today-card--flag {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(120px, 0.8fr);
  gap: 18px;
  align-items: center;
}

.today-card__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.today-card h3 {
  margin: 0;
  font-size: clamp(22px, 3vw, 32px);
  letter-spacing: -1px;
}

.today-card p,
.kicker {
  margin: 0;
}

.kicker {
  color: #888;
  font-size: 13px;
  letter-spacing: 0.04em;
}

.go {
  margin-top: auto;
}

.flag-art {
  display: grid;
  place-items: center;
  min-height: 140px;
}

.flag-art img {
  width: 100%;
  max-height: 180px;
  object-fit: contain;
}

.week-meta a,
.today-news a {
  color: #fff;
  text-decoration: none;
}

.week-meta a:hover,
.today-news a:hover {
  text-decoration: underline;
}

.week-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.today-news {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin: 16px 0 0;
  color: #888;
  line-height: 1.6;
}

.feature-group + .feature-group {
  margin-top: 36px;
}

.group-title {
  margin: 0 0 14px;
  color: #888;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.feature {
  position: relative;
  display: block;
  padding: 24px;
  border: 1px solid #222;
  text-decoration: none;
  color: #fff;
  min-height: 150px;
  transition: border-color 0.2s, transform 0.2s;
}

.feature:hover {
  border-color: #fff;
  transform: translateY(-2px);
}

.mark {
  position: absolute;
  top: 12px;
  right: 12px;
  color: #fff1b8;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.feature h3 {
  margin: 0 0 10px;
  font-size: 22px;
}

.feature p {
  margin: 0;
  font-size: 15px;
}

.week-blurb {
  font-size: 16px;
}

/* on this day in flags */

.on-this-day h2,
.vitals h2 {
  margin: 0 0 12px;
  font-size: clamp(28px, 5vw, 40px);
  letter-spacing: -1px;
}

.day-label {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 0 0 24px;
  color: #888;
}

.day-label strong {
  color: #fff;
  font-weight: 500;
}

.day-note {
  max-width: 60ch;
}

.day-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}

.day-column {
  padding: 20px 24px;
  border: 1px solid #222;
}

.day-column ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.day-column li {
  display: flex;
  gap: 12px;
  padding: 6px 0;
  border-top: 1px solid #161616;
  line-height: 1.4;
}

.day-column li:first-child {
  border-top: 0;
}

.day-column .year {
  min-width: 4ch;
  color: #888;
  font-variant-numeric: tabular-nums;
}

.day-column a {
  color: #fff;
  text-decoration: none;
}

.day-column a:hover {
  text-decoration: underline;
}

.day-empty {
  margin: 0;
  color: #888;
  line-height: 1.6;
}

.day-more {
  margin-top: 12px;
}

.day-more summary {
  color: #888;
  cursor: pointer;
}

.day-more summary:hover {
  color: #fff;
}

.day-more ul {
  margin-top: 8px;
}

/* vitals strip */

.vital-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
}

.vital-strip li {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 26px 0 0;
  margin: 0 26px 14px 0;
  border-right: 1px solid #222;
}

.vital-strip li:last-child {
  border-right: 0;
  margin-right: 0;
  padding-right: 0;
}

.vital-strip strong {
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 500;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
}

.vital-strip span {
  color: #888;
  font-size: 14px;
}

.vital-note {
  margin: 0;
  color: #888;
  font-size: 14px;
  line-height: 1.6;
}

/* visitor counter widget */

.counter h2 {
  margin: 0 0 12px;
  font-size: clamp(28px, 5vw, 40px);
  letter-spacing: -1px;
}

.counter-box {
  display: inline-flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px 26px;
  border: 1px solid #222;
  background: #060606;
}

.counter-label {
  margin: 0;
  color: #888;
  font-size: 13px;
  letter-spacing: 0.04em;
}

.counter-digits {
  display: flex;
  align-items: stretch;
  gap: 4px;
  margin: 0;
  font-variant-numeric: tabular-nums;
}

/* each digit is its own cell, so the number reads like a mechanical counter
   instead of a sentence with a number in it */
.counter-digit {
  display: grid;
  place-items: center;
  min-width: 0.78em;
  padding: 6px 4px;
  border: 1px solid #2c2c2c;
  background: #000;
  color: #fff;
  font-size: clamp(30px, 5vw, 44px);
  line-height: 1;
  letter-spacing: 0;
}

.counter-comma {
  display: grid;
  place-items: center;
  color: #555;
  font-size: clamp(24px, 4vw, 34px);
  line-height: 1;
  padding-bottom: 8px;
}

.counter-digit--empty {
  color: #333;
}

.counter-failed {
  color: #888;
  font-size: 15px;
  padding: 14px 0;
}

.counter-today {
  margin: 0;
  color: #888;
  font-size: 13px;
}

.counter-note {
  margin: 14px 0 0;
  color: #888;
  font-size: 14px;
  line-height: 1.6;
}

.counter-note--small {
  margin-top: 6px;
  font-size: 13px;
  max-width: 60ch;
}

@media (max-width: 800px) {
  .home-page {
    padding: 48px 18px 72px;
    gap: 48px;
  }

  .today-grid,
  .today-card--flag {
    grid-template-columns: 1fr;
  }

  .vital-strip li {
    padding-right: 18px;
    margin-right: 18px;
  }

  .counter-box {
    padding: 18px;
  }

  .counter-digit {
    min-width: 0.7em;
    padding: 5px 3px;
  }

  .button {
    width: 100%;
    justify-content: center;
  }
}
</style>

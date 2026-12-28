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
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { pickChaoticDestination } from "@/home/chaoticDestinations.js";
import { flagSlug, loadFlags } from "@/flags/flags.js";
import { cachedFlagImageUrl } from "@/shared/flagImageCache.js";
import { pickFlagOfTheWeek } from "@/flags/flagOfTheWeek.js";
import {
  describeTodayGame,
  latestWhatsNew,
  pickTodayDaily,
  pickTodayGame,
} from "@/home/todayStrip.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const router = useRouter();

const flags = ref([]);
const weekly = ref(null);
const weekImage = ref("");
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
  flags.value = await loadFlags();
  weekly.value = pickFlagOfTheWeek(flags.value);
  if (weekly.value?.flag) {
    weekImage.value = await cachedFlagImageUrl(weekly.value.flag.svgUrl);
  }
});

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

@media (max-width: 800px) {
  .home-page {
    padding: 48px 18px 72px;
    gap: 48px;
  }

  .today-grid,
  .today-card--flag {
    grid-template-columns: 1fr;
  }

  .button {
    width: 100%;
    justify-content: center;
  }
}
</style>

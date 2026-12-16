<template>
  <main>
    <h1>{{ t("games.title") }}</h1>

    <p class="intro">
      {{ t("games.intro") }}
    </p>

    <button type="button" class="random" @click="playRandom">
      {{ t("games.random") }}
    </button>

    <IndexCards :entries="entries" :groups="groups" />
  </main>
</template>

<script setup>
import { useRouter } from "vue-router";
import { computed } from "vue";
import IndexCards from "../components/IndexCards.vue";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const router = useRouter();

// `group` decides where a card lands when the list is sorted by group.
const entries = [
  { path: "/games/daily", label: "games.dailyFlag", text: "games.dailyFlagText", group: "daily" },
  { path: "/games/flagquiz", label: "games.flagQuiz", text: "games.flagQuizText", group: "daily" },
  { path: "/games/onion", label: "games.onion", text: "games.onionText", group: "daily" },
  { path: "/games/hexle", label: "games.hexle", text: "games.hexleText", group: "daily" },
  { path: "/games/closest", label: "games.closest", text: "games.closestText", group: "daily" },
  { path: "/games/hexo", label: "games.hexo", text: "games.hexoText", group: "board" },
  { path: "/games/connect", label: "games.connect", text: "games.connectText", group: "board" },
  { path: "/games/go", label: "games.go", text: "games.goText", group: "board" },
  { path: "/games/otrio", label: "games.otrio", text: "games.otrioText", group: "board" },
  { path: "/games/hexchess", label: "games.hexchess", text: "games.hexchessText", group: "board" },
  { path: "/eirchess", label: "games.eirchess", text: "games.eirchessText", group: "board" },
  {
    path: "/games/actuallyworstfish",
    label: "games.actuallyworstfish",
    text: "games.actuallyworstfishText",
    group: "board",
  },
  { path: "/games/racing", label: "games.racing", text: "games.racingText", group: "arcade" },
  { path: "/games/kerf", label: "games.kerf", text: "games.kerfText", group: "arcade" },
  { path: "/games/roof", label: "games.roof", text: "games.roofText", group: "arcade" },
  { path: "/kht", label: "games.kht", text: "games.khtText", group: "other" },
];

const groups = computed(() => [
  { id: "daily", label: t("games.groupDaily") },
  { id: "board", label: t("games.groupBoard") },
  { id: "arcade", label: t("games.groupArcade") },
  { id: "other", label: t("games.groupOther") },
]);

const picks = entries.map((entry) => entry.path);

function playRandom() {
  router.push(picks[Math.floor(Math.random() * picks.length)]);
}
</script>

<style scoped>
main {
  flex: 1;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
  padding: 80px 30px;
  flex-direction: column;
  align-items: stretch;
}

h1 {
  font-size: clamp(50px, 8vw, 80px);
  line-height: 0.95;
  margin: 0 0 20px;
  letter-spacing: -4px;
}

.intro {
  color: #888;
  font-size: 18px;
  line-height: 1.6;
  margin-bottom: 24px;
  max-width: 650px;
}

.random {
  min-height: 44px;
  margin: 0 0 40px;
  padding: 0 18px;
  border: 1px solid #fff;
  background: #fff;
  color: #000;
  font: inherit;
  cursor: pointer;
}

@media (max-width: 800px) {
  main {
    padding: 60px 25px;
  }
}
</style>

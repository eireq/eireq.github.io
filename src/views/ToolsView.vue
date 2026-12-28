<template>
  <main>
    <h1>{{ t("tools.title") }}</h1>

    <p class="intro">
      {{ t("tools.intro") }}
    </p>

    <IndexCards :entries="entries" :groups="groups" />
  </main>
</template>

<script setup>
import { computed } from "vue";
import IndexCards from "../components/IndexCards.vue";
import { useI18n } from "../i18n.js";

const { t } = useI18n();

// `group` decides where a card lands when the list is sorted by group.
const entries = [
  { path: "/flagdb", label: "tools.flagDatabase", text: "tools.flagDatabaseText", group: "flags" },
  { path: "/flagdb/weeks", label: "tools.weeks", text: "tools.weeksText", group: "flags" },
  { path: "/rc", label: "tools.randomCountry", text: "tools.randomCountryText", group: "flags" },
  { path: "/compare", label: "tools.compare", text: "tools.compareText", group: "flags" },
  { path: "/games/daily", label: "tools.dailyFlag", text: "tools.dailyFlagText", group: "flags" },
  { path: "/games/flagquiz", label: "tools.flagQuiz", text: "tools.flagQuizText", group: "flags" },
  { path: "/tiers", label: "tools.tierList", text: "tools.tierListText", group: "flags" },
  { path: "/tools/pi", label: "tools.pi", text: "tools.piText", group: "learn" },
  { path: "/tools/periodic", label: "tools.periodic", text: "tools.periodicText", group: "learn" },
  { path: "/tools/gravity", label: "tools.gravity", text: "tools.gravityText", group: "learn" },
  { path: "/coldwar", label: "tools.coldwar", text: "tools.coldwarText", group: "learn" },
  { path: "/lingo", label: "tools.lingo", text: "tools.lingoText", group: "learn" },
  { path: "/dum", label: "tools.dum", text: "tools.dumText", group: "learn" },
  {
    path: "/pumpernickel",
    label: "tools.pumpernickel",
    text: "tools.pumpernickelText",
    group: "make",
  },
  { path: "/saves", label: "tools.saves", text: "tools.savesText", group: "browser" },
];

const groups = computed(() => [
  { id: "flags", label: t("tools.groupFlags") },
  { id: "learn", label: t("tools.groupLearn") },
  { id: "make", label: t("tools.groupMake") },
  { id: "browser", label: t("tools.groupBrowser") },
]);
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
  margin-bottom: 34px;
  max-width: 650px;
}

@media (max-width: 800px) {
  main {
    padding: 60px 25px;
  }
}
</style>

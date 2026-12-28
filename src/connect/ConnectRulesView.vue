<template>
  <main class="rules-page">
    <header class="head">
      <router-link class="back" to="/games/connect">{{ t("nav.games") }}</router-link>
      <h1>{{ t("connect.rulesPageTitle") }}</h1>
      <p class="intro">{{ t("connect.rulesPageIntro") }}</p>
    </header>

    <nav class="jump" :aria-label="t('connect.jump')">
      <a v-for="game in GAMES" :key="game.id" :href="`#${game.id}`">{{ game.name }}</a>
    </nav>

    <section v-for="game in GAMES" :id="game.id" :key="game.id" class="game">
      <h2>{{ game.name }}</h2>
      <p class="blurb">{{ t(`connect.blurbs.${game.id}`) }}</p>
      <ol class="lines">
        <li v-for="(line, index) in linesOf(game.id)" :key="index">{{ line }}</li>
      </ol>

      <template v-if="workedOf(game.id).length">
        <h3 class="worked-head">{{ t("connect.exampleTitle") }}</h3>
        <WorkedExample
          v-for="example in workedOf(game.id)"
          :key="example.id"
          :example="example"
          :game="game.id"
        />
      </template>

      <p class="play">
        <router-link :to="`/games/connect?g=${game.id}`">{{ t("connect.rulesPlay") }}</router-link>
      </p>
    </section>

    <p class="foot">{{ t("connect.rulesFoot") }}</p>
  </main>
</template>

<script setup>
import { useI18n } from "@/i18n.js";
import WorkedExample from "@/connect/WorkedExample.vue";
import { GAMES } from "@/connect/logic.js";
import { examples } from "@/connect/worked.js";

const { t } = useI18n();

function linesOf(id) {
  const value = t(`connect.rules.${id}`);
  return Array.isArray(value) ? value : [];
}

const cache = new Map();
function workedOf(id) {
  if (!cache.has(id)) cache.set(id, examples(id));
  return cache.get(id);
}
</script>

<style scoped>
.rules-page {
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  padding: 80px 30px 120px;
}

.head h1 {
  margin: 8px 0 16px;
  font-size: clamp(38px, 6vw, 60px);
  line-height: 0.98;
  letter-spacing: -2px;
}

.back {
  color: #888;
  font-size: 14px;
  text-decoration: none;
}

.back:hover {
  color: #fff;
}

.intro {
  margin: 0;
  max-width: 640px;
  color: #888;
  font-size: 17px;
  line-height: 1.6;
}

.jump {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 32px 0 8px;
  padding: 12px 0;
  border-top: 1px solid #1e1e1e;
  border-bottom: 1px solid #1e1e1e;
}

.jump a {
  padding: 5px 9px;
  border: 1px solid #2a2a2a;
  color: #ccc;
  font-size: 13px;
  text-decoration: none;
}

.jump a:hover {
  border-color: #fff;
  color: #fff;
}

.game {
  padding-top: 40px;
}

.game h2 {
  margin: 0 0 6px;
  font-size: 30px;
  letter-spacing: -0.8px;
}

.blurb {
  margin: 0 0 16px;
  color: #777;
  font-size: 14px;
  line-height: 1.5;
}

.lines {
  margin: 0;
  padding-left: 22px;
  display: grid;
  gap: 9px;
  color: #bbb;
  font-size: 14px;
  line-height: 1.55;
}

.lines li::marker {
  color: #555;
}

.worked-head {
  margin: 26px 0 10px;
  color: #666;
  font-size: 11px;
  font-weight: normal;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.worked-head + .example,
:deep(.example + .example) {
  margin-top: 10px;
}

.play {
  margin: 18px 0 0;
}

.play a {
  color: #fff;
  font-size: 14px;
  text-decoration: none;
  border-bottom: 1px solid #444;
  padding-bottom: 2px;
}

.play a:hover {
  border-color: #fff;
}

.foot {
  margin: 48px 0 0;
  padding-top: 16px;
  border-top: 1px solid #1e1e1e;
  color: #777;
  font-size: 13px;
  line-height: 1.5;
}

@media (max-width: 800px) {
  .rules-page {
    padding: 60px 22px 100px;
  }
}
</style>

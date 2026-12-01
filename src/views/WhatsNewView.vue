<template>
  <main class="whats-new">
    <h1>{{ t("whatsNew.title") }}</h1>
    <p class="intro">{{ t("whatsNew.intro") }}</p>

    <ol class="log">
      <li v-for="entry in whatsNew" :key="entry.date" class="entry">
        <time :datetime="entry.date">{{ formatWhatsNewDate(entry.date) }}</time>
        <ul>
          <li v-for="(item, index) in entry.items" :key="`${entry.date}-${index}`">
            <p>{{ item.text }}</p>
            <RouterLink :to="item.to">{{ item.label }} -&gt;</RouterLink>
          </li>
        </ul>
      </li>
    </ol>
  </main>
</template>

<script setup>
import { formatWhatsNewDate, whatsNew } from "../data/whatsNew.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
</script>

<style scoped>
main {
  flex: 1;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 80px 30px;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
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
  margin: 0 0 48px;
  max-width: 560px;
}

.log {
  list-style: none;
  margin: 0;
  padding: 0;
}

.entry + .entry {
  margin-top: 36px;
  padding-top: 36px;
  border-top: 1px solid #222;
}

time {
  display: block;
  margin-bottom: 16px;
  color: #888;
  font-size: 14px;
  letter-spacing: 0.04em;
}

.entry ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.entry li + li {
  margin-top: 22px;
}

.entry p {
  margin: 0 0 6px;
  color: #ccc;
  font-size: 18px;
  line-height: 1.55;
}

.entry a {
  color: #fff;
  text-decoration: none;
}

.entry a:hover {
  text-decoration: underline;
}

@media (max-width: 800px) {
  main {
    padding: 48px 18px 72px;
  }
}
</style>

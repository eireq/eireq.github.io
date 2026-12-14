<template>
  <main class="spec">
    <p class="back">
      <RouterLink to="/pumpernickel">{{ t("pumpernickel.specBack") }}</RouterLink>
    </p>
    <h1>{{ t("pumpernickel.specTitle") }}</h1>
    <p class="intro">{{ t("pumpernickel.specIntro") }}</p>
    <button class="button download" type="button" @click="download">{{ t("pumpernickel.specDownload") }}</button>
    <article class="prose" v-html="html"></article>
  </main>
</template>

<script setup>
import specMd from "../pumpernickel/EIRE_SPEC_1.0.md?raw";
import { renderRulebook } from "../games/eirchess/rulebook.js";
import { useI18n } from "../i18n.js";

const { t } = useI18n();
const html = renderRulebook(specMd);

function download() {
  const url = URL.createObjectURL(new Blob([specMd], { type: "text/markdown" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "EIRE_SPEC_1.0.md";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}
</script>

<style scoped>
main {
  flex: 1;
  width: 100%;
  max-width: 820px;
  margin: 0 auto;
  padding: 80px 30px 100px;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
}

h1 {
  font-size: clamp(46px, 8vw, 72px);
  line-height: 0.95;
  margin: 0 0 18px;
  letter-spacing: -3px;
}

.back {
  margin: 0 0 22px;
}

.back a {
  color: #fff;
  text-decoration: none;
}

.back a:hover {
  text-decoration: underline;
}

.intro {
  color: #888;
  font-size: 18px;
  line-height: 1.6;
  margin: 0 0 18px;
}

.download {
  margin-bottom: 36px;
  background: transparent;
  cursor: pointer;
}

.prose :deep(h1) {
  font-size: 34px;
  letter-spacing: -1px;
  line-height: 1.1;
  margin: 8px 0 16px;
}

.prose :deep(h2) {
  font-size: 24px;
  letter-spacing: -0.5px;
  margin: 32px 0 12px;
}

.prose :deep(h3) {
  font-size: 18px;
  margin: 24px 0 8px;
}

.prose :deep(p) {
  margin: 0 0 14px;
  color: #ccc;
  font-size: 16px;
  line-height: 1.65;
}

.prose :deep(a) {
  color: #fff;
}

.prose :deep(ul),
.prose :deep(ol) {
  margin: 0 0 16px;
  padding-left: 22px;
  color: #ccc;
  font-size: 16px;
}

.prose :deep(code) {
  padding: 0 4px;
  background: #111;
  color: #eee;
  font-family: Consolas, "Courier New", monospace;
  font-size: 0.92em;
}

.prose :deep(pre) {
  margin: 0 0 16px;
  padding: 12px 14px;
  overflow: auto;
  border: 1px solid #333;
  background: #050505;
  color: #ddd;
}

.prose :deep(pre code) {
  padding: 0;
  background: transparent;
  color: inherit;
}

.prose :deep(.table-scroll) {
  margin: 0 0 16px;
  overflow-x: auto;
}

.prose :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.prose :deep(th),
.prose :deep(td) {
  padding: 8px 10px;
  border: 1px solid #333;
  vertical-align: top;
  text-align: left;
}

.prose :deep(th) {
  background: #0c0c0c;
  color: #fff;
}

@media (max-width: 800px) {
  main {
    padding: 48px 18px 72px;
  }
}
</style>

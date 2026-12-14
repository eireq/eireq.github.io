<template>
  <main class="piece">
    <h1>{{ t("pumpernickel.title") }}</h1>
    <p class="lede">{{ t("pumpernickel.lede") }}</p>

    <div class="actions">
      <RouterLink class="button" to="/pumpernickel/studio">{{ t("pumpernickel.open") }}</RouterLink>
      <RouterLink class="button" :to="{ path: '/pumpernickel/studio', query: { example: '1' } }">{{
        t("pumpernickel.openExample")
      }}</RouterLink>
      <a class="button" href="/pumpernickel/untitled-document.eire" download="untitled-document.eire">{{
        t("pumpernickel.download")
      }}</a>
      <RouterLink class="button" to="/pumpernickel/spec">{{ t("pumpernickel.spec") }}</RouterLink>
    </div>

    <p class="aside">{{ t("pumpernickel.bread") }}</p>

    <h2>{{ t("pumpernickel.fileTitle") }}</h2>
    <p>{{ t("pumpernickel.file1") }}</p>
    <p>{{ t("pumpernickel.file2") }}</p>
    <p>{{ t("pumpernickel.file3") }}</p>

    <h2>{{ t("pumpernickel.editorTitle") }}</h2>
    <p>{{ t("pumpernickel.editor1") }}</p>
    <p>{{ t("pumpernickel.editor2") }}</p>

    <h2>{{ t("pumpernickel.limitsTitle") }}</h2>
    <p>{{ t("pumpernickel.limits1") }}</p>
    <p>{{ t("pumpernickel.limits2") }}</p>
    <p>{{ t("pumpernickel.limits3") }}</p>
  </main>
</template>

<script setup>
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

h2 {
  margin: 42px 0 14px;
  font-size: 26px;
  letter-spacing: -1px;
}

.lede,
.aside,
p {
  color: #ccc;
  font-size: 18px;
  line-height: 1.7;
  margin: 0 0 16px;
}

.aside {
  color: #888;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 8px 0 28px;
}

@media (max-width: 800px) {
  main {
    padding: 48px 18px 72px;
  }

  .actions .button {
    width: 100%;
    text-align: center;
  }
}
</style>

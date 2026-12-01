<template>
  <div class="rules">
    <p v-for="(line, index) in t('hexo.ruleBrief')" :key="'b' + index">{{ line }}</p>
    <template v-if="!brief">
      <p v-for="(line, index) in t('hexo.ruleMore')" :key="'m' + index">{{ line }}</p>
      <p v-if="bloom">{{ t("hexo.ruleBloom") }}</p>
    </template>
  </div>
</template>

<script setup>
import { useI18n } from "@/i18n.js";

defineProps({
  brief: { type: Boolean, default: false },
  bloom: { type: Boolean, default: false },
});

const { t } = useI18n();
</script>

<style scoped>
.rules {
  display: grid;
  gap: 10px;
  color: #bbb;
  font-size: 14px;
  line-height: 1.45;
}

.rules p {
  margin: 0;
}
</style>

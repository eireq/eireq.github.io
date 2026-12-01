<template>
  <div class="rules">
    <p v-for="(line, index) in lines" :key="index">{{ line }}</p>
    <p>{{ t("connect.rulesFoot") }}</p>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "@/i18n.js";

const props = defineProps({
  game: { type: String, required: true },
});

const { t } = useI18n();
const lines = computed(() => {
  const value = t(`connect.rules.${props.game}`);
  return Array.isArray(value) ? value : [];
});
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
  margin: 0 0 8px;
  color: #aaa;
  font-size: 13px;
  line-height: 1.45;
}
</style>

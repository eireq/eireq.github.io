<template>
  <div class="rules">
    <p v-for="(line, index) in lines" :key="index">{{ line }}</p>

    <template v-if="worked.length">
      <h3 class="worked-head">{{ t("connect.exampleTitle") }}</h3>
      <WorkedExample
        v-for="example in worked"
        :key="example.id"
        :example="example"
        :game="game"
      />
    </template>

    <p class="foot">{{ t("connect.rulesFoot") }}</p>
    <router-link class="more" :to="`/games/connect/rules?g=${game}`">
      {{ t("connect.rulesPage") }}
    </router-link>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "@/i18n.js";
import WorkedExample from "@/connect/WorkedExample.vue";
import { examples } from "@/connect/worked.js";

const props = defineProps({
  game: { type: String, required: true },
});

const { t } = useI18n();
const lines = computed(() => {
  const value = t(`connect.rules.${props.game}`);
  return Array.isArray(value) ? value : [];
});
const worked = computed(() => examples(props.game));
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

.worked-head {
  margin: 10px 0 0;
  color: #666;
  font-size: 11px;
  font-weight: normal;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.foot {
  margin-top: 6px;
}

.more {
  justify-self: start;
  color: #fff;
  font-size: 13px;
  text-decoration: none;
  border-bottom: 1px solid #444;
  padding-bottom: 2px;
}

.more:hover {
  border-color: #fff;
}
</style>

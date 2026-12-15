<script setup>
import { useI18n } from "@/i18n.js";

defineProps({
  active: { type: Boolean, default: false },
});

defineEmits(["toggle"]);

const { t } = useI18n();
</script>

<template>
  <button type="button" :aria-pressed="active" @click="$emit('toggle')">
    {{ active ? t("play.exitFull") : t("play.full") }}
  </button>
</template>

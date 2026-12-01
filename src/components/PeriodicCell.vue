<template>
  <button
    type="button"
    class="cell"
    :class="{
      'is-selected': selected,
      'is-dim': dim,
      'is-long': element.symbol.length > 2,
    }"
    :style="{ background: cat.color, color: cat.ink }"
    :aria-pressed="selected ? 'true' : 'false'"
    :aria-label="`${displayName}, ${element.z}`"
    @click="$emit('select')"
    @keydown="onKey"
  >
    <span class="top">
      <span class="z">
        {{ element.z }}<sup v-if="mark" class="mark">{{ mark }}</sup>
      </span>
      <span
        v-if="element.state === 'liquid' || element.state === 'gas'"
        class="phase"
        :class="element.state"
      />
    </span>
    <span class="symbol">{{ element.symbol }}</span>
    <span class="name">{{ displayName }}</span>
    <span class="massline">
      <span class="mass">{{ element.mass }}</span>
      <svg
        v-if="radioactive"
        class="rad"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="2.15" />
        <path
          d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
        />
        <path
          d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
          transform="rotate(120 12 12)"
        />
        <path
          d="M12 2.1c3.7 0 6.8 2 8.3 5.1l-3.6 2.1A5.5 5.5 0 0 0 12 7.1V2.1z"
          transform="rotate(240 12 12)"
        />
      </svg>
    </span>
  </button>
</template>

<script setup>
import { computed } from "vue";
import { categoryOf, isRadioactive } from "../data/elements.js";
import { useI18n } from "../i18n.js";

const props = defineProps({
  element: { type: Object, required: true },
  selected: { type: Boolean, default: false },
  dim: { type: Boolean, default: false },
  mark: { type: String, default: "" },
});

const emit = defineEmits(["select", "move"]);
const { t } = useI18n();

const cat = computed(() => categoryOf(props.element));
const radioactive = computed(() => isRadioactive(props.element));
const displayName = computed(() => {
  const key = `periodic.names.${props.element.symbol}`;
  const value = t(key);
  return value === key ? props.element.name : value;
});

function onKey(event) {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
  event.preventDefault();
  emit("move", event.key);
}
</script>

<style scoped>
.cell {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 72px;
  margin: 0;
  padding: 3px 4px 4px;
  border: 0;
  font: inherit;
  line-height: 1.1;
  text-align: left;
  cursor: pointer;
}

.cell.is-dim {
  opacity: 0.18;
}

.cell.is-selected,
.cell:hover {
  z-index: 1;
  box-shadow: 0 0 0 2px #fff;
}

.top,
.massline {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2px;
  min-height: 11px;
}

.z,
.mass,
.name {
  font-size: 8px;
  font-weight: 700;
}

.name {
  margin-top: 1px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.symbol {
  margin: 1px 0 2px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.5px;
  line-height: 1;
}

.is-long .symbol {
  font-size: 14px;
}

.massline {
  align-items: flex-end;
  margin-top: auto;
}

.mass {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mark {
  font-size: 7px;
}

.phase {
  width: 7px;
  height: 7px;
  margin-top: 1px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
  flex: none;
}

.phase.liquid {
  background: currentColor;
}

.rad {
  width: 9px;
  height: 9px;
  flex: none;
  fill: currentColor;
}
</style>

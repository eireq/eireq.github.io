<template>
  <div class="shade" @click.self="emit('close')" @keydown.escape.stop="emit('close')" @keydown.stop>
    <section
      class="book"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rulebook-title"
    >
      <header class="bar">
        <div>
          <h2 id="rulebook-title">rules</h2>
          <p>master rulebook v{{ RULEBOOK_VERSION }}</p>
        </div>
        <div class="bar-actions">
          <button type="button" :aria-pressed="format === 'md'" @click="emit('format', 'md')">markdown</button>
          <button type="button" :aria-pressed="format === 'pdf'" @click="emit('format', 'pdf')">pdf</button>
          <a class="dl" :href="file.href" :download="file.name">download</a>
          <button type="button" @click="emit('close')">close</button>
        </div>
      </header>

      <div v-if="format === 'md'" ref="sheet" class="sheet md-sheet" tabindex="-1" @scroll="updateActiveSection">
        <aside v-if="sections.length" class="contents" aria-label="Rulebook table of contents">
          <p class="contents-title">contents</p>
          <a
            v-for="section in sections"
            :key="section.id"
            :href="`#${section.id}`"
            :class="{ on: activeSection === section.id, nested: section.level === 3 }"
            @click.prevent="scrollToSection(section.id)"
          >
            {{ section.title }}
          </a>
        </aside>
        <div class="document">
          <p v-if="failed" class="state">the rulebook didn't load.</p>
          <p v-else-if="!html" class="state">loading the rulebook…</p>
          <article v-else class="prose" v-html="html"></article>
        </div>
      </div>
      <div v-else ref="sheet" class="sheet pdf-sheet" tabindex="-1">
        <iframe :src="pdfSrc" title="eirchess master rulebook pdf"></iframe>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { RULEBOOK_MD, RULEBOOK_NAME, RULEBOOK_PDF, RULEBOOK_VERSION, renderRulebook, rulebookSections } from "./rulebook.js";

const html = ref("");
const failed = ref(false);
const sections = ref([]);
const activeSection = ref("");

const props = defineProps({
  format: { type: String, default: "md" },
});

const emit = defineEmits(["close", "format"]);
const sheet = ref(null);

const file = computed(() =>
  props.format === "pdf"
    ? { href: RULEBOOK_PDF, name: `${RULEBOOK_NAME}.pdf` }
    : { href: RULEBOOK_MD, name: `${RULEBOOK_NAME}.md` },
);

const pdfSrc = `${RULEBOOK_PDF}#toolbar=0&navpanes=0&scrollbar=1&view=FitH`;

async function focusSheet() {
  await nextTick();
  sheet.value?.focus();
}

function scrollToSection(id) {
  const heading = sheet.value?.querySelector(`#${CSS.escape(id)}`);
  if (!heading) return;
  heading.scrollIntoView({ behavior: "smooth", block: "start" });
  activeSection.value = id;
  history.replaceState(null, "", `#${id}`);
}

function updateActiveSection() {
  if (!sheet.value || props.format !== "md") return;
  const offset = sheet.value.getBoundingClientRect().top;
  let current = sections.value[0]?.id || "";
  for (const section of sections.value) {
    const heading = sheet.value.querySelector(`#${CSS.escape(section.id)}`);
    if (!heading) continue;
    if (heading.getBoundingClientRect().top <= offset + 48) current = section.id;
  }
  activeSection.value = current;
}

watch(() => props.format, focusSheet, { immediate: true });

onMounted(async () => {
  try {
    const response = await fetch(RULEBOOK_MD);
    if (!response.ok) throw new Error(String(response.status));
    const source = await response.text();
    sections.value = rulebookSections(source);
    html.value = renderRulebook(source);
    await nextTick();
    updateActiveSection();
  } catch {
    failed.value = true;
  }
});
</script>

<style scoped>
.shade {
  position: fixed;
  z-index: 30;
  inset: 0;
  display: grid;
  padding: 18px;
  background: #000c;
}

.book {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border: 1px solid #555;
  background: #080808;
  box-shadow: 0 18px 80px #000;
}

.bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border-bottom: 1px solid #222;
}

.bar h2 {
  margin: 0;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.8px;
  line-height: 1;
}

.bar p {
  margin: 5px 0 0;
  color: #888;
  font-size: 12px;
}

.bar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

button,
.dl {
  min-height: 35px;
  padding: 7px 10px;
  border: 1px solid #333;
  border-radius: 0;
  background: #050505;
  color: #ddd;
  font: inherit;
  font-size: 12px;
  line-height: 1.2;
  text-decoration: none;
  cursor: pointer;
}

button:hover,
.dl:hover,
button[aria-pressed="true"] {
  border-color: #ddd;
  color: #fff;
}

button:focus-visible,
.dl:focus-visible {
  outline: 1px solid #fff;
  outline-offset: 2px;
}

.sheet {
  min-height: 0;
  flex: 1;
  overflow: auto;
  padding: 22px 22px 36px;
  scrollbar-color: #333 #000;
}

.sheet:focus {
  outline: none;
}

.sheet.md-sheet {
  display: grid;
  grid-template-columns: 210px minmax(0, 860px);
  align-items: start;
  gap: 28px;
  padding: 22px 22px 36px;
  scroll-padding-top: 24px;
}

.contents {
  position: sticky;
  top: 22px;
  max-height: calc(100vh - 140px);
  overflow: auto;
  padding-right: 12px;
  border-right: 1px solid #222;
  scrollbar-color: #333 #080808;
}

.contents-title {
  margin: 0 0 8px;
  color: #777;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.contents a {
  display: block;
  margin: 2px 0;
  padding: 5px 8px;
  border-left: 2px solid transparent;
  color: #999;
  font-size: 12px;
  line-height: 1.25;
  text-decoration: none;
}

.contents a.nested {
  padding-left: 16px;
  color: #888;
  font-size: 11px;
}

.contents a:hover,
.contents a.on {
  border-left-color: #ddd;
  color: #fff;
}

.document {
  min-width: 0;
}

.state {
  margin: 0;
  color: #aaa;
  font-size: 14px;
}

.prose {
  color: #ccc;
  font-size: 15px;
  line-height: 1.65;
}

.prose :deep(h1) {
  margin: 0 0 12px;
  color: #fff;
  font-size: clamp(28px, 4vw, 42px);
  font-weight: 700;
  letter-spacing: -1.4px;
  line-height: 0.98;
}

.prose :deep(h2) {
  margin: 8px 0 12px;
  color: #fff;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.5px;
  line-height: 1.2;
}

.prose :deep(h3) {
  margin: 18px 0 8px;
  color: #eee;
  font-size: 15px;
  letter-spacing: -0.2px;
}

.prose :deep(p) {
  margin: 0 0 12px;
}

.prose :deep(strong) {
  color: #fff;
  font-weight: 700;
}

.prose :deep(em) {
  color: #ddd;
}

.prose :deep(a) {
  color: #fff;
  text-underline-offset: 3px;
}

.prose :deep(hr) {
  margin: 20px 0;
  border: 0;
  border-top: 1px solid #222;
}

.prose :deep(details) {
  margin: 0 0 18px;
  padding: 10px 12px;
  border: 1px solid #2a2a2a;
  background: #050505;
}

.prose :deep(summary) {
  color: #ddd;
  cursor: pointer;
}

.prose :deep(summary strong) {
  text-transform: uppercase;
  letter-spacing: 0.04em;
  font-size: 12px;
}

.prose :deep(details ol) {
  margin: 10px 0 0;
}

.prose :deep(ul),
.prose :deep(ol) {
  margin: 0 0 14px;
  padding-left: 18px;
  color: #ccc;
  font-size: 15px;
  line-height: 1.6;
}

.prose :deep(li) {
  margin: 5px 0;
}

.prose :deep(li)::marker {
  color: #666;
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
  scrollbar-color: #333 #000;
}

.prose :deep(pre code) {
  padding: 0;
  background: transparent;
  color: inherit;
  font-size: 12px;
  line-height: 1.45;
}

.prose :deep(blockquote) {
  margin: 0 0 16px;
  padding: 4px 0 4px 12px;
  border-left: 2px solid #555;
  color: #aaa;
}

.prose :deep(blockquote p:last-child) {
  margin-bottom: 0;
}

.prose :deep(.table-scroll) {
  margin: 0 0 16px;
  overflow-x: auto;
  scrollbar-color: #333 #000;
}

.prose :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  line-height: 1.45;
}

.prose :deep(th),
.prose :deep(td) {
  padding: 8px 10px;
  border: 1px solid #333;
  vertical-align: top;
  text-align: left;
  overflow-wrap: break-word;
}

.prose :deep(th) {
  background: #0c0c0c;
  color: #fff;
  font-weight: 700;
}

.prose :deep(td) {
  color: #ccc;
}

.pdf-sheet {
  position: relative;
  padding: 0;
  overflow: hidden;
  background: #fff;
}

.pdf-sheet iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: #fff;
}

@media (max-width: 760px) {
  .shade { padding: 0; }
  .book { border: 0; }
  .bar {
    flex-direction: column;
    gap: 12px;
    padding-top: calc(14px + env(safe-area-inset-top));
  }
  .sheet { padding: 16px 14px calc(28px + env(safe-area-inset-bottom)); }
  .sheet.md-sheet {
    display: block;
    padding: 16px 14px calc(28px + env(safe-area-inset-bottom));
  }
  .contents {
    position: relative;
    top: 0;
    max-height: none;
    margin: 0 0 18px;
    padding: 10px 0;
    border-right: 0;
    border-bottom: 1px solid #222;
  }
  .contents a,
  .contents a.nested {
    display: inline-block;
    margin: 3px 4px 3px 0;
    padding: 5px 7px;
    border: 1px solid #333;
    border-left-width: 1px;
  }
  .contents a.on {
    border-color: #ddd;
  }
  .pdf-sheet { padding: 0; }
}
</style>

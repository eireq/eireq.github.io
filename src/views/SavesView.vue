<template>
  <main class="saves">
    <h1>{{ t("saves.title") }}</h1>
    <p class="intro">{{ t("saves.intro") }}</p>

    <form class="name" @submit.prevent="saveName">
      <label for="player-name">{{ t("saves.name") }}</label>
      <input
        id="player-name"
        v-model="name"
        type="text"
        maxlength="30"
        autocomplete="nickname"
        :placeholder="t('saves.namePlaceholder')"
      />
      <p class="hint">{{ t("saves.nameHint") }}</p>
      <button type="submit">{{ t("saves.saveName") }}</button>
      <p v-if="nameNote" class="note" role="status">{{ nameNote }}</p>
    </form>

    <section class="file">
      <h2>{{ t("saves.fileTitle") }}</h2>
      <p class="hint">{{ t("saves.fileText") }}</p>

      <h3>{{ t("saves.holding") }}</h3>
      <ul v-if="pieces.length">
        <li v-for="id in pieces" :key="id">{{ t(`saves.pieces.${id}`) }}</li>
      </ul>
      <p v-else class="hint">{{ t("saves.empty") }}</p>

      <div class="actions">
        <button type="button" @click="download">{{ t("saves.download") }}</button>
        <label class="pick">
          {{ t("saves.import") }}
          <input
            ref="fileInput"
            type="file"
            accept="application/json,.json"
            @change="onFile"
          />
        </label>
      </div>
      <p v-if="fileNote" class="note" role="status">{{ fileNote }}</p>
      <p v-if="fileError" class="error" role="alert">{{ fileError }}</p>
    </section>
  </main>
</template>

<script setup>
import { ref } from "vue";
import { useI18n } from "../i18n.js";
import { getPlayerName, setPlayerName } from "../data/profile.js";
import {
  MAX_SAVE_FILE,
  collectPlayerSave,
  importPlayerSave,
  playerSaveFilename,
  presentPieces,
} from "../data/playerSave.js";

const { t } = useI18n();
const name = ref(getPlayerName());
const nameNote = ref("");
const fileNote = ref("");
const fileError = ref("");
const pieces = ref(presentPieces(window.localStorage));

function refresh() {
  name.value = getPlayerName();
  pieces.value = presentPieces(window.localStorage);
}

function saveName() {
  name.value = setPlayerName(name.value);
  nameNote.value = t("saves.saved");
  fileError.value = "";
}

function download() {
  const save = collectPlayerSave(window.localStorage);
  const blob = new Blob([`${JSON.stringify(save, null, 2)}\n`], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = playerSaveFilename();
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  fileNote.value = t("saves.downloaded");
  fileError.value = "";
}

async function onFile(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  fileNote.value = "";
  fileError.value = "";
  if (!file) return;
  if (file.size > MAX_SAVE_FILE) {
    fileError.value = t("saves.tooBig");
    return;
  }

  let text = "";
  try {
    text = await file.text();
  } catch {
    fileError.value = t("saves.badFile");
    return;
  }

  const result = importPlayerSave(text, window.localStorage);
  if (!result.ok) {
    fileError.value = result.error === "big" ? t("saves.tooBig") : t("saves.badFile");
    return;
  }

  refresh();
  if (!result.keys.length) {
    fileNote.value = t("saves.restoredNone");
    return;
  }

  const labels = result.pieces.map((id) => t(`saves.pieces.${id}`));
  fileNote.value = labels.length
    ? `${t("saves.restored")} ${labels.join(", ")}.`
    : t("saves.restoredName");
}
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

h2,
h3 {
  margin: 0 0 12px;
  font-size: 22px;
  font-weight: 700;
}

h3 {
  margin-top: 28px;
  font-size: 16px;
  color: #aaa;
  font-weight: 400;
}

.intro,
.hint {
  color: #888;
  font-size: 18px;
  line-height: 1.6;
  margin: 0 0 18px;
  max-width: 560px;
}

.hint {
  font-size: 15px;
  margin-bottom: 16px;
}

.name,
.file {
  margin-top: 36px;
  padding-top: 36px;
  border-top: 1px solid #222;
  max-width: 480px;
}

label {
  display: block;
  margin-bottom: 8px;
  color: #aaa;
  font-size: 14px;
}

input[type="text"] {
  width: 100%;
  padding: 13px 14px;
  background: #000;
  border: 1px solid #333;
  color: #fff;
  font: inherit;
}

button,
.pick {
  display: inline-block;
  margin-top: 8px;
  padding: 13px 16px;
  border: 1px solid #fff;
  background: #fff;
  color: #000;
  font: inherit;
  cursor: pointer;
}

.pick {
  background: #000;
  color: #fff;
}

button:hover,
.pick:hover {
  background: #111;
  color: #fff;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.pick input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

ul {
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
}

li {
  padding: 8px 0;
  border-bottom: 1px solid #222;
  color: #ccc;
}

.note {
  margin: 16px 0 0;
  color: #ccc;
}

.error {
  margin: 16px 0 0;
  color: #f66;
}

@media (max-width: 800px) {
  main {
    padding: 48px 20px 72px;
  }
}
</style>

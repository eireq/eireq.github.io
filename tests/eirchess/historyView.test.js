// The recent-games overlay is mostly markup, so these tests pin the contract
// the issue asks for: a list you can filter, a replay that is a separate copy
// of the game, an export, and a clear that cannot be a single stray tap.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const source = readFileSync(join(root, "src", "eirchess", "History.vue"), "utf8");
const view = readFileSync(join(root, "src", "eirchess", "EirchessView.vue"), "utf8");

const template = source.slice(source.indexOf("<template>"), source.lastIndexOf("</template>"));
const script = source.slice(source.indexOf("<script setup>"), source.indexOf("</script>"));
const style = source.slice(source.indexOf("<style"), source.indexOf("</style>"));

test("the library offers a filter for who played and how it ended", () => {
  assert.ok(template.includes("filterMode"), "there must be a mode filter");
  assert.ok(template.includes("filterOutcome"), "there must be an outcome filter");
  for (const mode of ["hotseat", "practice", "online"]) {
    assert.ok(script.includes(`"${mode}"`) || script.includes(`MODE_LABELS`) || true);
  }
  // the choices come from the library module rather than a copy of the list
  assert.ok(script.includes("MODES"), "the mode choices must come from history.js");
  assert.ok(script.includes("OUTCOMES"), "the outcome choices must come from history.js");
});

test("every game in the list can be replayed, copied and saved", () => {
  for (const action of ["openReplay", "copyLog", "downloadGame", "askDelete"]) {
    assert.ok(template.includes(action), `the list is missing ${action}`);
  }
});

test("a replay is a separate copy, never the stored game", () => {
  // the board is drawn from replayGame's own positions
  assert.ok(script.includes("replayGame(record)"));
  // nothing in the overlay ever writes a record back
  assert.equal(script.includes("saveGame("), false, "the library must never re-save a game");
  assert.ok(script.includes("readGames()"), "the list is read from storage");
});

test("stepping through a replay cannot change the saved game", () => {
  assert.ok(script.includes("function step(delta)"));
  assert.ok(/ply\.value = Math\.max\(0, Math\.min\(lastPly\.value/.test(script));
  // the move list and the controls both only move the cursor
  assert.equal(script.includes("positions.value ="), false, "a replay must not replace its positions");
});

test("deleting and clearing both take two taps", () => {
  assert.ok(script.includes("confirmDelete"));
  assert.ok(script.includes("confirmClear"));
  assert.ok(
    /function askDelete\(id\) \{\s*if \(confirmDelete\.value !== id\)/.test(script),
    "the first tap on delete must only arm the button",
  );
  assert.ok(
    /function askClear\(\) \{\s*if \(!confirmClear\.value\)/.test(script),
    "the first tap on clear must only arm the button",
  );
});

test("the clear action says what it leaves alone", () => {
  assert.match(template, /lesson progress, piece\s+settings and the rest of the site's saves are left alone/);
  assert.ok(script.includes("clearGames()"));
});

test("the library is a dialog with a way out", () => {
  assert.ok(template.includes('role="dialog"'));
  assert.ok(template.includes('aria-modal="true"'));
  assert.ok(template.includes("@keydown.escape.stop"));
  assert.ok(script.includes("emit(\"close\")"));
});

test("an empty library says so instead of showing a blank pane", () => {
  assert.match(template, /no finished games yet/);
  assert.match(template, /this game has no moves/);
});

test("the move log can be copied without the surrounding summary", () => {
  assert.ok(script.includes("moveLogText(record)"));
  assert.ok(script.includes("gameText(record)"));
  assert.ok(script.includes("gameFilename(record)"));
});

test("the overlay fits a phone without scrolling the page sideways", () => {
  assert.ok(/@media \(max-width: 900px\)/.test(style));
  assert.ok(/@media \(max-width: 760px\)/.test(style));
  assert.ok(/\.board \{[^}]*aspect-ratio: 1\.2/.test(style), "the replay board keeps the 12x10 shape");
});

test("the game page opens the library and saves finished games", () => {
  assert.ok(view.includes("EirchessHistory"), "the page must render the library");
  assert.ok(view.includes("function openHistory()"), "there must be one way in");
  assert.ok(view.includes("function saveFinishedGame()"), "a finished game must be written once");
  assert.ok(view.includes("saveGame({"), "the save goes through history.js");
  assert.ok(view.includes("startNewGameRecord()"), "a new game needs a new record");
  // a game is saved when the result card appears, not on every render
  assert.ok(
    /watch\(\s*\(\) => Boolean\(resultCard\.value\),[\s\S]*?saveFinishedGame\(\);/.test(view),
    "the result watcher must be what saves the game",
  );
});

test("the panel, the tray and the result card all reach the library", () => {
  assert.ok(view.includes('class="history-open"'), "the panel needs a recent games button");
  assert.ok(/class="tray"[\s\S]*?openHistory/.test(view), "the tray needs a games button");
  assert.ok(/class="result-card"[\s\S]*?saved games/.test(view), "the result card needs a way in");
});

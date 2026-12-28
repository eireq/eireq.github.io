// The eirchess phone layout is mostly css, so these tests pin the few things a
// unit test can hold: that the tray carries the core actions, that the phone
// bar exists, that the board can never be scrolled away by the page, and that
// the panel really is the same element in both layouts (so no action is
// desktop-only).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const source = readFileSync(join(root, "src", "eirchess", "EirchessView.vue"), "utf8");

// the outer template only: nested <template v-if> blocks close earlier, so the
// last closing tag is the one that ends it
const template = source.slice(source.indexOf("<template>"), source.lastIndexOf("</template>"));
const style = source.slice(source.indexOf("<style"), source.indexOf("</style>"));

// the tray block, which is the part the phone layout leans on
const tray = template.slice(
  template.indexOf('class="tray"'),
  template.indexOf('<div class="board-notes">'),
);

test("the action tray carries the core game actions", () => {
  for (const action of ["undo", "flip", "rules", "learn", "resign"]) {
    assert.ok(
      tray.toLowerCase().includes(action),
      `the tray is missing ${action}, which a phone player needs`,
    );
  }
});

test("the tray calls the same handlers as the panel, not copies", () => {
  for (const handler of ["@click=\"undo\"", "@click=\"setLearn('1')\"", "@click=\"resign\"", "@click=\"toggleRules\""]) {
    assert.ok(tray.includes(handler), `tray is missing ${handler}`);
  }
});

test("the phone bar shows the status and the clock", () => {
  const bar = template.slice(template.indexOf('class="phone-bar"'), template.indexOf('<aside id="eir-panel"'));
  assert.ok(bar.includes("statusText"), "the phone bar must show the game status");
  // the bar and the plates read one clock formatter, so they cannot disagree
  assert.ok(bar.includes("plateClock("), "the phone bar must show online clocks");
  const script = source.slice(source.indexOf("<script setup>"), source.indexOf("</script>"));
  assert.ok(
    /function plateClock\(side\) \{[\s\S]*?formatClockPrecise\(/.test(script),
    "the clock needs one definition, in tenths under ten seconds",
  );
  assert.ok(
    /const clockRunning = computed\(\(\) => parseTc\(online\.state\.tc\)\.minutes > 0\)/.test(script),
    "a clock is shown only when the room's control has a base",
  );
});

test("there is exactly one live region, so the status is announced once", () => {
  const live = template.match(/aria-live="polite"/g) || [];
  assert.equal(live.length, 1, `expected one aria-live region, found ${live.length}`);
  assert.ok(template.includes('class="sr-status" aria-live="polite"'));
});

test("the board refuses touch gestures that would scroll the page", () => {
  const rule = style.match(/^\.board \{[^}]*\}/m);
  assert.ok(rule, "the .board rule is missing");
  assert.ok(rule[0].includes("touch-action: none"), "the board must not let a drag scroll the page");
});

test("the phone layout keeps the page itself from scrolling", () => {
  assert.ok(
    /@media \(max-width: 760px\)[^{]*\{[\s\S]*?\.eir-game \{[^}]*overflow: hidden/.test(style),
    "the phone layout must clip the page so only the panel scrolls",
  );
});

test("the landscape phone layout hides the panel behind a menu button", () => {
  assert.ok(style.includes("@media (max-width: 1040px) and (max-height: 560px) and (orientation: landscape)"));
  assert.ok(/\.panel\.open \{ visibility: visible/.test(style), "the sheet needs an open state");
  assert.ok(template.includes('aria-controls="eir-panel"'), "the menu button must point at the panel");
});

test("the moves stay reachable on a phone without hiding the board", () => {
  assert.ok(template.includes('class="move-strip"'), "the phone needs a move strip");
  assert.ok(/\.move-strip \{[^}]*overflow-x: auto/.test(style), "the strip scrolls sideways only");
});

test("the post-game card offers every way out of a finished game", () => {
  const card = template.slice(
    template.indexOf('class="result-shade"'),
    template.indexOf('class="tray"'),
  );
  assert.ok(card, "there must be a result card");
  for (const action of ["rematch", "beginSetup", "startReview", "copyResult"]) {
    assert.ok(card.includes(action), `the result card is missing ${action}`);
  }
  // the card reads the shared result model, so it cannot drift from the status
  assert.ok(card.includes("resultCard.title"));
  assert.ok(card.includes("resultCard.reason"));
  assert.ok(card.includes("resultCard.score"));
  // it is a dialog over a scrim, so Escape and the close button both work
  assert.ok(card.includes('role="dialog"'));
  assert.ok(card.includes("cardOpen = false"));
});

test("the result card is reachable again after it is dismissed", () => {
  assert.ok(template.includes('class="result-open"'), "the tray needs a way back to the card");
  assert.ok(/\.tray \.result-open \{[^}]*color/.test(style));
});

test("a finished game can be stepped through in both modes", () => {
  const script = source.slice(source.indexOf("<script setup>"), source.indexOf("</script>"));
  // the cursor drives the local board and the online review alike
  assert.ok(script.includes("function startReview()"), "review needs its own entry point");
  assert.ok(script.includes("function stopReview()"), "review needs a way back to the live board");
  assert.ok(
    /function step\(delta\) \{[\s\S]*?if \(onlineMode\.value\) \{[\s\S]*?if \(!over\.value\) return;/.test(script),
    "an online game may only be stepped through once it is over",
  );
});

// ---------------------------------------------------------------------------
// the player panels (#78)

test("both players get a plate with a clock and a haul in every mode", () => {
  const plates = template.slice(template.indexOf('class="plates"'), template.indexOf('class="room-bar"'));
  assert.ok(plates, "the panel needs the two player plates");
  for (const binding of ["label", "clock", "captures", "edge"]) {
    assert.ok(plates.includes(`:${binding}=`), `the plate is missing its ${binding} binding`);
  }
  // the same component renders the phone strip, so the two can never drift
  assert.ok(template.includes('class="player-strip"'), "the phone needs a player strip");
  const strip = template.slice(template.indexOf('class="player-strip"'), template.indexOf('class="board-stage"'));
  assert.ok(strip.includes("PlayerPlate"), "the strip must reuse the plate component");
  assert.ok(strip.includes("compact"), "the strip is the compact plate");
});

test("the plate itself names the player, flags check and prints the lead", () => {
  const plateSource = readFileSync(join(root, "src", "eirchess", "PlayerPlate.vue"), "utf8");
  const plateTemplate = plateSource.slice(0, plateSource.indexOf("<script setup>"));
  assert.ok(plateTemplate.includes("{{ sideName }}"), "the plate must name the side");
  assert.ok(plateTemplate.includes("{{ label }}"), "the plate must say who is playing");
  assert.ok(plateTemplate.includes("{{ clock }}"), "the plate must show the clock");
  assert.ok(plateTemplate.includes("plate-flag"), "the plate must flag check");
  assert.ok(plateTemplate.includes("plate-taken"), "the plate must show the haul");
  assert.ok(plateTemplate.includes("v-for=\"(piece, index) in captures\""), "one glyph per captured piece");
  assert.ok(plateTemplate.includes("{{ formatMaterial(edge) }}"), "the lead must print its points");
  assert.ok(plateTemplate.includes("takenLabel"), "the glyph strip needs a sentence for a screen reader");
});

test("the active plate follows the turn, not just who may click", () => {
  const script = source.slice(source.indexOf("<script setup>"), source.indexOf("</script>"));
  const plateTags = template.match(/<PlayerPlate[\s\S]*?\/>/g) || [];
  assert.equal(plateTags.length, 2, "one plate in the panel, one in the phone strip");
  for (const tag of plateTags) {
    assert.ok(
      tag.includes(':live="!over && position.turn === side"'),
      "the clock must belong to the side to move even while a bot thinks",
    );
  }
  assert.ok(script.includes("function lowOnTime(side)"), "a low clock needs one definition");
  assert.ok(script.includes("function inCheck(side)"), "check needs one definition");
});

test("the strip above the board cannot push the board off a phone screen", () => {
  // portrait: the board is capped by the width, so a strip row above it is
  // free. sideways: the board is capped by the height, so the strip is dropped
  // and the bar above carries the lead instead.
  assert.ok(
    /\.player-strip \{[^}]*display: none/.test(style),
    "the strip is phone-only: the wide layout already has the panel plates",
  );
  assert.ok(
    /grid-template-areas: "players" "stage" "strip" "tray" "notes"/.test(style),
    "the portrait layout must give the strip its own row above the stage",
  );
  assert.ok(
    /\.board-frame \{[^}]*100dvh - 264px/.test(style),
    "the portrait board frame must budget for the strip",
  );
  const landscape = style.slice(style.lastIndexOf("@media (max-width: 1040px) and (max-height: 560px)"));
  assert.ok(
    /\.player-strip \{ display: none/.test(landscape),
    "sideways the strip would cost the height-capped board real size",
  );
  // so the sideways bar has to say what the strip would have said
  const bar = template.slice(template.indexOf('class="phone-bar"'), template.indexOf('<aside id="eir-panel"'));
  assert.ok(bar.includes('class="phone-material"'), "the sideways bar needs the material lead");
  assert.ok(bar.includes("materialEdge(captures"), "the bar reads the same haul as the plates");
  const plateSource = readFileSync(join(root, "src", "eirchess", "PlayerPlate.vue"), "utf8");
  assert.ok(
    /\.plate-taken \{[^}]*overflow: hidden/.test(plateSource),
    "a big haul must not grow the plate",
  );
});

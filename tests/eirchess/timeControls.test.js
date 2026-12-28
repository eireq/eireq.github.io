// The setup box is where a time control is chosen, so these tests pin that the
// form offers the presets and a custom pair of numbers, that the choice reaches
// the room as a spec, and that an incremented room adds the increment on both
// sides of the wire.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const source = readFileSync(join(root, "src", "eirchess", "EirchessView.vue"), "utf8");
const template = source.slice(source.indexOf("<template>"), source.lastIndexOf("</template>"));
const script = source.slice(source.indexOf("<script setup>"), source.indexOf("</script>"));
// the setup form itself, from its own opening tag to the end of the shade
const setup = template.slice(
  template.indexOf('class="setup-pop"'),
  template.indexOf('class="setup-shade"') > template.indexOf('class="setup-pop"')
    ? template.indexOf("</form>", template.indexOf('class="setup-pop"'))
    : template.length,
);

test("the setup box offers every preset and a custom clock", () => {
  assert.ok(setup.includes("TIME_CONTROL_IDS"), "the presets come from the room model, not a copy");
  assert.ok(setup.includes('id === "custom" ? "custom" : TIME_CONTROLS[id].label'));
  // the custom fields are the two numbers a spec is made of
  assert.ok(setup.includes('v-model.number="draft.minutes"'), "custom needs a minutes field");
  assert.ok(setup.includes('v-model.number="draft.increment"'), "custom needs an increment field");
  assert.ok(setup.includes(':max="MAX_MINUTES"'), "minutes are bounded");
  assert.ok(setup.includes(':max="MAX_INCREMENT"'), "the increment is bounded");
  // and the box says what the chosen control means, so "3|2" is never a mystery
  assert.ok(setup.includes("draftClockNote"));
});

test("the clock choice is one control for every mode, not an online extra", () => {
  // the clock block sits outside the online-only template, so a hotseat or
  // practice game gets a clock too. the online template is the one that asks
  // for a name, which the mode buttons earlier in the form do not.
  const onlineStart = setup.indexOf("your name");
  const clockStart = setup.indexOf("pickPreset");
  assert.ok(onlineStart > -1 && clockStart > -1);
  assert.ok(clockStart < onlineStart, "the clock is offered before the online block");
  // and there is only one clock block, so the two cannot drift
  assert.equal(setup.match(/pickPreset/g).length, 1);
});

test("picking a preset fills the custom numbers, so the form shows what it means", () => {
  assert.ok(script.includes("function pickPreset(id)"));
  assert.ok(
    /function pickPreset\(id\) \{[\s\S]*?draft\.minutes = control\.minutes;[\s\S]*?draft\.increment = control\.increment;/.test(
      script,
    ),
    "a preset must fill both numbers",
  );
});

test("the room is opened with the spec the form built, not a preset id", () => {
  assert.ok(script.includes("online.host(name, draftSpec.value)"));
  assert.ok(
    /const draftSpec = computed\(\(\) =>[\s\S]*?specFrom\(draft\.minutes, draft\.increment\)/.test(script),
    "a custom clock is built from its two numbers",
  );
});

test("the open challenge list names the control with its increment", () => {
  assert.ok(template.includes("tcLabel(challenge.tc)"), "the list must print the real control");
  assert.ok(!template.includes("TIME_CONTROLS[challenge.tc].label"), "a preset lookup would crash on a custom control");
});

test("a returning setup box opens on the clock the room is playing", () => {
  assert.ok(
    /function beginSetup\(\) \{[\s\S]*?const current = parseTc\(online\.state\.tc\);/.test(script),
    "the box reads the current room's control",
  );
  assert.ok(script.includes('draft.preset = preset || "custom"'));
});

test("both plates and the phone bar read the one clock formatter", () => {
  assert.ok(script.includes("formatClockPrecise"), "the clock is printed in one place");
  assert.ok(
    /function plateClock\(side\) \{[\s\S]*?formatClockPrecise\(/.test(script),
    "the plates read the same formatter",
  );
  // and a room with no clock shows no clock at all
  assert.ok(script.includes("if (!clockRunning.value) return \"\""));
});

test("a local game can be clocked, undone and saved with its control", () => {
  assert.ok(script.includes("localClock.value = startClock(draftSpec.value, clockStartedAt())"));
  assert.ok(
    /localClock\.value = recordMove\(/.test(script),
    "a local move must charge the mover",
  );
  assert.ok(
    /localClock\.value = truncateClock\(/.test(script),
    "an undo must take the ply's time back",
  );
  assert.ok(
    script.includes("tc: onlineMode.value ? online.state.tc : localClock.value.tc"),
    "a saved local game keeps its control",
  );
  assert.ok(
    /flagged: localClock\.value\.flagged/.test(script),
    "a local flag fall ends the game the way a room's does",
  );
});

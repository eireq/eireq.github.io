import test from "node:test";
import assert from "node:assert/strict";
import {
  AXIS_GROUPS,
  AXIS_KEYS,
  QUESTIONS,
  axisScore,
  buildQuiz,
  decodeResult,
  encodeResult,
  ideologyKey,
  percentage,
  scoreQuiz,
  signedLabel,
} from "../../src/jpol/jpol.js";

test("twelve axes in four groups, each axis on exactly one group", () => {
  const grouped = AXIS_GROUPS.flatMap((group) => group.axes);
  assert.equal(grouped.length, 12);
  assert.deepEqual(grouped, AXIS_KEYS);
  assert.equal(new Set(grouped).size, 12);
  assert.equal(AXIS_GROUPS.length, 4);
  for (const group of AXIS_GROUPS) assert.equal(group.axes.length, 3);
});

test("every axis is asked both ways with the same total weight", () => {
  for (const axis of AXIS_KEYS) {
    const questions = QUESTIONS.filter((question) => question.axis === axis);
    const towardLeft = questions.filter((question) => question.pole === "a");
    const towardRight = questions.filter((question) => question.pole === "b");

    assert.ok(towardLeft.length >= 2, axis);
    assert.ok(towardRight.length >= 2, axis);
    assert.equal(
      towardLeft.reduce((sum, question) => sum + question.weight, 0),
      towardRight.reduce((sum, question) => sum + question.weight, 0),
      axis,
    );
  }
});

test("express is half the bank and still balanced on every axis", () => {
  const express = QUESTIONS.filter((question) => question.express);
  assert.equal(express.length, 48);
  for (const axis of AXIS_KEYS) {
    const onAxis = express.filter((question) => question.axis === axis);
    assert.equal(onAxis.length, 4, axis);
    assert.equal(onAxis.filter((question) => question.pole === "a").length, 2);
    assert.equal(onAxis.filter((question) => question.pole === "b").length, 2);
  }
});

test("question ids are unique and every statement has text", () => {
  const ids = QUESTIONS.map((question) => question.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const question of QUESTIONS) {
    assert.ok(question.text.trim().length > 0, question.id);
    assert.ok([2, 3, 4].includes(question.weight), question.id);
  }
});

test("buildQuiz returns a full or express copy without mutating the bank", () => {
  const express = buildQuiz("express");
  assert.equal(express.length, 48);
  const full = buildQuiz("full");
  assert.equal(full.length, QUESTIONS.length);
  assert.notEqual(express[0], QUESTIONS[0]);
  assert.equal(QUESTIONS.length, 96);
});

test("agreeing with every statement of one pole pins that axis to the end", () => {
  const quiz = buildQuiz("full");
  const left = quiz.map((question) => (question.pole === "a" ? 2 : -2));
  const right = quiz.map((question) => (question.pole === "b" ? 2 : -2));

  for (const axis of AXIS_KEYS) {
    assert.equal(axisScore(axis, quiz, left), -1, axis);
    assert.equal(axisScore(axis, quiz, right), 1, axis);
  }

  const scoredLeft = scoreQuiz(quiz, left);
  assert.equal(scoredLeft.economic, -1);
  assert.equal(scoredLeft.authority, -1);
  // a negative social-change score means progressive, so the all-left run is -1.
  assert.equal(scoredLeft.progressive, -1);
});

test("the axes do not move together", () => {
  const quiz = buildQuiz("full");
  // only the trade axis answered, every other axis left neutral.
  const answers = quiz.map((question) =>
    question.axis === "trade" ? (question.pole === "a" ? 2 : -2) : 0,
  );
  const scored = scoreQuiz(quiz, answers);

  assert.equal(scored.axes.trade, -1);
  for (const axis of AXIS_KEYS.filter((key) => key !== "trade")) {
    assert.equal(scored.axes[axis], 0, axis);
  }
});

test("a heavy statement moves an axis further than a light one", () => {
  const quiz = buildQuiz("full");
  const axis = "equality";
  const onAxis = quiz.filter((question) => question.axis === axis);
  const heavy = onAxis.reduce((best, question) =>
    question.weight > best.weight ? question : best,
  );
  const light = onAxis.reduce((best, question) =>
    question.weight < best.weight ? question : best,
  );

  function only(question, value) {
    return quiz.map((item) =>
      item.id === question.id ? value * (item.pole === "a" ? -1 : 1) : 0,
    );
  }

  // answering the heavy claim mildly beats the light claim mildly.
  assert.ok(
    Math.abs(axisScore(axis, quiz, only(heavy, 1))) >
      Math.abs(axisScore(axis, quiz, only(light, 1))),
  );
});

test("skipped questions pull toward the middle instead of inflating", () => {
  const quiz = buildQuiz("express");
  const answered = quiz.map((question) =>
    question.axis === "culture" ? (question.pole === "a" ? 2 : -2) : null,
  );
  const scored = scoreQuiz(quiz, answered);
  assert.equal(scored.axes.culture, -1);
  // every other axis is unanswered, so it sits at the middle, not at zero-weight noise.
  assert.equal(scored.axes.trade, 0);
});

test("the summary scores agree with the axes they are built from", () => {
  const quiz = buildQuiz("full");
  // progressive culture statements only.
  const progressiveRun = quiz.map((question) =>
    question.axis === "culture" ? (question.pole === "a" ? 2 : -2) : 0,
  );
  const scored = scoreQuiz(quiz, progressiveRun);

  assert.equal(scored.axes.culture, -1);
  // a negative social-change score reads as progressive, like the axis does.
  assert.equal(scored.progressive, -1);
  assert.equal(signedLabel(scored.progressive, "progressive", "conservative"), "100% progressive");
});

test("the label follows the whole map, not just the corners", () => {
  const moderate = 0;
  assert.equal(
    ideologyKey({ economic: -0.6, authority: moderate, progressive: -0.8 }),
    "centerLeftProgressive",
  );
  assert.equal(
    ideologyKey({ economic: -0.6, authority: moderate, progressive: 0 }),
    "centerLeft",
  );
  assert.equal(
    ideologyKey({ economic: 0.6, authority: moderate, progressive: 0.8 }),
    "centerRightConservative",
  );
  assert.equal(
    ideologyKey({ economic: 0.6, authority: moderate, progressive: 0 }),
    "centerRight",
  );
  assert.equal(
    ideologyKey({ economic: 0, authority: 0, progressive: -0.8 }),
    "centristProgressive",
  );
  assert.equal(
    ideologyKey({ economic: 0, authority: 0, progressive: 0.8 }),
    "centristConservative",
  );
  assert.equal(
    ideologyKey({ economic: 0, authority: 0, progressive: 0 }),
    "centrist",
  );
});

test("a result code survives a round trip and carries all twelve axes", () => {
  const quiz = buildQuiz("full");
  const answers = quiz.map((question, index) => ((index % 5) - 2));
  const scored = scoreQuiz(quiz, answers);

  const code = encodeResult({ ...scored, mode: "express" });
  const decoded = decodeResult(code);

  assert.equal(decoded.mode, "express");
  assert.ok(Math.abs(decoded.economic - scored.economic) < 0.01);
  assert.ok(Math.abs(decoded.authority - scored.authority) < 0.01);
  assert.ok(Math.abs(decoded.progressive - scored.progressive) < 0.01);
  for (const axis of AXIS_KEYS) {
    assert.ok(Math.abs(decoded.axes[axis] - scored.axes[axis]) < 0.01, axis);
  }
  assert.deepEqual(Object.keys(decoded.axes), AXIS_KEYS);
});

test("codes from the six-axis version are refused rather than misread", () => {
  // the old version byte, followed by six axis bytes.
  const old = btoa(
    String.fromCharCode(1, 0, 128, 128, 128, 10, 20, 30, 40, 50, 60),
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  assert.equal(decodeResult(old), null);
  assert.equal(decodeResult(""), null);
  assert.equal(decodeResult("not-a-code"), null);
});

test("percentage and signed labels read from the same score", () => {
  assert.equal(percentage(-1), 0);
  assert.equal(percentage(0), 50);
  assert.equal(percentage(1), 100);
  assert.equal(signedLabel(0, "left", "right"), "balanced");
  assert.equal(signedLabel(-0.4, "left", "right"), "40% left");
  assert.equal(signedLabel(0.4, "left", "right"), "40% right");
});

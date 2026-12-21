import test from "node:test";
import assert from "node:assert/strict";
import { PROMOTION_KINDS, applyMove, movesFrom } from "../../src/eirchess/logic.js";
import {
  LESSONS,
  LESSON_GROUPS,
  learnFromQuery,
  lessonById,
  lessonMoves,
  lessonPosition,
  lessonTargetMove,
} from "../../src/eirchess/lessons.js";

test("the course teaches every piece that can legally move", () => {
  const kinds = new Set(LESSONS.map((lesson) => lesson.kind));
  for (const kind of PROMOTION_KINDS) {
    assert.ok(kinds.has(kind), `no lesson for ${kind}`);
  }
  assert.ok(kinds.has("king"), "the king needs a lesson too");
  // the dummy is a stone bollard and never moves, so it is not a lesson
  assert.ok(!kinds.has("dummy"));
});

test("every lesson is a solvable one-move exercise", () => {
  for (const lesson of LESSONS) {
    const moves = lessonMoves(lesson);
    assert.ok(moves.length > 0, `${lesson.id} has no legal moves at all`);
    const move = lessonTargetMove(lesson);
    assert.ok(move, `${lesson.id} cannot reach ${lesson.target}`);
    const after = applyMove(lessonPosition(lesson), move);
    assert.ok(after.board[lesson.target], `${lesson.id} did not land on ${lesson.target}`);
  }
});

test("every lesson's piece is the piece on its from square", () => {
  for (const lesson of LESSONS) {
    const position = lessonPosition(lesson);
    const piece = position.board[lesson.from];
    assert.ok(piece, `${lesson.id} has nothing on ${lesson.from}`);
    assert.equal(piece.kind, lesson.kind, `${lesson.id} from square holds the wrong piece`);
    assert.equal(piece.side, "w", `${lesson.id} should move a white piece`);
    assert.equal(position.turn, "w");
  }
});

test("the target is never the piece's own square and never an own piece", () => {
  for (const lesson of LESSONS) {
    assert.notEqual(lesson.target, lesson.from, lesson.id);
    const occupant = lessonPosition(lesson).board[lesson.target];
    assert.ok(!occupant || occupant.side === "b", `${lesson.id} targets a friendly square`);
  }
});

test("lessons are unique, named, and grouped", () => {
  const ids = LESSONS.map((lesson) => lesson.id);
  assert.deepEqual(ids, [...new Set(ids)]);
  for (const lesson of LESSONS) {
    assert.ok(LESSON_GROUPS.includes(lesson.group), `${lesson.id} has an unknown group`);
    assert.ok(lesson.title.length > 0);
    assert.ok(lesson.blurb.length > 20, `${lesson.id} blurb is too short`);
    assert.ok(lesson.task.length > 10, `${lesson.id} task is too short`);
    assert.ok(lesson.note.length > 10, `${lesson.id} note is too short`);
  }
  // every group actually has lessons in it
  for (const group of LESSON_GROUPS) {
    assert.ok(LESSONS.some((lesson) => lesson.group === group), `${group} is empty`);
  }
});

test("the lesson boards keep the game's real legality rules", () => {
  // a lesson must be honest: the marked square is legal, and the engine — not
  // the lesson file — decides that. prove it by asking the engine directly.
  for (const lesson of LESSONS) {
    const position = lessonPosition(lesson);
    const legal = movesFrom(position, lesson.from).map((move) => move.to);
    assert.ok(legal.includes(lesson.target), `${lesson.id}: ${lesson.target} not legal`);
  }
});

test("a lesson never starts with its own king in check", () => {
  for (const lesson of LESSONS) {
    const position = lessonPosition(lesson);
    const moves = movesFrom(position, lesson.from);
    assert.ok(moves.length > 0, `${lesson.id} cannot move its own piece`);
  }
});

test("lessonById finds lessons and shrugs at nonsense", () => {
  assert.equal(lessonById("ninja")?.title, "ninja");
  assert.equal(lessonById("nope"), null);
});

test("the learn query opens the course, a lesson, or nothing", () => {
  assert.equal(learnFromQuery(undefined), null);
  assert.equal(learnFromQuery(""), null);
  assert.equal(learnFromQuery("1"), LESSONS[0].id);
  assert.equal(learnFromQuery("true"), LESSONS[0].id);
  assert.equal(learnFromQuery("ninja"), "ninja");
  assert.equal(learnFromQuery(["frog"]), "frog");
  // an unknown id still opens the course rather than showing a broken panel
  assert.equal(learnFromQuery("nonsense"), LESSONS[0].id);
});

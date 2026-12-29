// Build output must never be tracked again.
//
// dist-check/ was committed by 91e1304, a revert that re-staged the build, and
// stayed tracked for weeks: 156 files, 27 MB, and every check build showed up
// as a diff. .gitignore had listed it all along, but an ignore rule does not
// apply to a path git already tracks, so the rule alone could not catch it.
// These tests fail on the two ways it can come back.
//
// The ignore checks ask `git status` rather than `git check-ignore`: with
// --no-index, check-ignore reports a non-existent directory given a trailing
// slash as ignored even when no rule matches it, so it cannot be trusted here.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));

function git(...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

// Drop a file into a directory and report whether git status notices it. Only
// the probe file is removed afterwards: the directory is a real build output
// the caller may already have, so deleting it would throw work away.
function showsUpUntracked(dir) {
  const path = `${root}${dir}`;
  const probe = `${path}/probe-ignore-check.txt`;
  const existed = existsSync(path);
  mkdirSync(path, { recursive: true });
  writeFileSync(probe, "probe\n");
  try {
    return git("status", "--porcelain", "--untracked-files=all").includes(dir);
  } finally {
    rmSync(probe, { force: true });
    if (!existed) rmSync(path, { recursive: true, force: true });
  }
}

test("no build output is tracked", () => {
  // a tracked dist-* path is the failure: the ignore rule cannot help once a
  // path is in the index, so the index itself is what has to be checked
  const tracked = git("ls-files")
    .split("\n")
    .filter((p) => /(^|\/)dist-/.test(p));
  assert.deepEqual(
    tracked,
    [],
    "build output is tracked; run `git rm -r --cached <dir>` so the ignore rule takes effect",
  );
});

test("the ignore rules cover every dist-* build dir, not just one name", () => {
  // vite.check.config.js takes outDir from the config, so a second name such as
  // dist-fullcheck appears whenever someone points the check build elsewhere.
  // A single `dist-check` line silently let those through.
  const ignore = readFileSync(new URL("../../.gitignore", import.meta.url), "utf8");
  assert.match(ignore, /^dist-\*\/$/m, "dist-*/ keeps every check build dir out of the index");

  assert.equal(showsUpUntracked("dist-fullcheck"), false, "a differently named check build dir is ignored");
  assert.equal(showsUpUntracked("dist-check"), false, "the usual check build dir is ignored");
});

test("the check build writes to an ignored directory", () => {
  // the build dir and the ignore rule have to agree, or every check build
  // dirties the tree and looks like a change worth reviewing
  const config = readFileSync(new URL("../../vite.check.config.js", import.meta.url), "utf8");
  const outDir = config.match(/outDir:\s*"([^"]+)"/)?.[1];
  assert.ok(outDir, "the check config sets build.outDir");
  assert.equal(showsUpUntracked(outDir), false, `the check build writes to ${outDir}, which is not ignored`);
});

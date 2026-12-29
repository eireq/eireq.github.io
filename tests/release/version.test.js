import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const versionScript = join(root, "scripts", "version.mjs");

// the last commit made under the old four-number scheme (v2.8.8.19). every
// commit after it must use MAJOR.MINOR.PATCH, or no version at all.
const CUTOVER = "8e81e26";

function run(args) {
  return execFileSync(process.execPath, [versionScript, ...args], {
    cwd: root,
    encoding: "utf8",
  }).trim();
}

test("package.json holds a MAJOR.MINOR.PATCH version", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
});

test("the version helper reports the package version", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(run(["show"]), pkg.version);
});

test("the version helper refuses a fourth number", () => {
  assert.throws(() => run(["set", "2.8.7.34"]));
});

test("the version helper normalises a leading v", () => {
  const before = run(["show"]);
  try {
    assert.equal(run(["set", `v${before}`]), `set to ${before}`);
  } finally {
    run(["set", before]);
  }
});

test("commits after the cutover carry three numbers or none", () => {
  let log = "";
  try {
    log = execFileSync(
      "git",
      ["log", "--pretty=%s", `${CUTOVER}..HEAD`],
      { cwd: root, encoding: "utf8" },
    );
  } catch {
    return; // no git, a shallow checkout, or a history without the cutover
  }
  const bad = log
    .split("\n")
    .map((line) => line.match(/^v(\d+)\.(\d+)\.(\d+)\.(\d+)/))
    .filter(Boolean);
  assert.deepEqual(
    bad.map((match) => match[0]),
    [],
    "new commits must not carry a fourth version number",
  );
});

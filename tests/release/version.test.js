import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
    log = execFileSync("git", ["log", "--pretty=%s", `${CUTOVER}..HEAD`], {
      cwd: root,
      encoding: "utf8",
    });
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

test("no two commits claim the same version", () => {
  let log = "";
  try {
    log = execFileSync("git", ["log", "--pretty=%s", `${CUTOVER}..HEAD`], {
      cwd: root,
      encoding: "utf8",
    });
  } catch {
    return;
  }
  const seen = new Map();
  const duplicates = [];
  for (const line of log.split("\n")) {
    const match = line.match(/^v\d+\.\d+\.\d+(?=\s|$)/);
    if (!match) continue;
    const owner = seen.get(match[0]);
    if (owner) duplicates.push(`${match[0]}: "${owner}" and "${line}"`);
    else seen.set(match[0], line);
  }
  // v2.8.10 is claimed twice on purpose and cannot be repaired without
  // rewriting a pushed commit; see the note in the release-versioning topic.
  const known = new Set(["v2.8.10"]);
  const unexpected = duplicates.filter(
    (entry) => !known.has(entry.split(":")[0]),
  );
  assert.deepEqual(unexpected, [], "a version belongs to exactly one commit");
});

test("the commit-msg hook rejects a reused version", () => {
  const sandbox = mkdtempSync(join(tmpdir(), "eire-version-"));
  const hooks = join(root, ".githooks");
  if (!existsSync(join(hooks, "commit-msg"))) return;

  const write = (name, body) =>
    writeFileSync(join(sandbox, name), body, "utf8");
  write("package.json", JSON.stringify({ name: "t", version: "1.0.0" }, null, 2));

  const git = (args) =>
    execFileSync(
      "git",
      ["-C", sandbox, "-c", "user.email=a@b", "-c", "user.name=a", ...args],
      { encoding: "utf8", stdio: "pipe" },
    );

  git(["init", "-q"]);
  execFileSync("git", ["-C", sandbox, "config", "core.hooksPath", hooks]);
  git(["add", "-A"]);
  git(["commit", "-q", "-m", "v1.0.0 first release"]);

  // a second commit may not reuse v1.0.0
  assert.throws(
    () => git(["commit", "-q", "--allow-empty", "-m", "v1.0.0 again"]),
    "a reused version must be rejected",
  );

  // an ordinary commit needs no version at all
  git(["commit", "-q", "--allow-empty", "-m", "claim issue 57"]);

  // an amend may keep HEAD's version
  git(["commit", "-q", "--amend", "--allow-empty", "-m", "v1.0.0 reworded"]);
});

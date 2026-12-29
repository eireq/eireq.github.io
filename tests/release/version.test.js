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
  // only look at commits made after the tooling landed. history before that
  // carries duplicates that are not worth rewriting, and the 2026-12-29 merge
  // left two copies of the same commits in the log, which is what KNOWN
  // records. anything new is a real mistake.
  const KNOWN = new Set(["v2.8.10", "v2.8.11"]);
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
  const unexpected = duplicates.filter(
    (entry) => !KNOWN.has(entry.split(":")[0]),
  );
  assert.deepEqual(unexpected, [], "a version belongs to exactly one commit");
});

test("a commit may only claim a version it actually bumps to", () => {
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
  // introducing package.json counts as writing the version
  git(["commit", "-q", "-m", "v1.0.0 first release"]);

  // a new commit is not a new version: no bump, so no version allowed
  assert.throws(
    () => git(["commit", "-q", "--allow-empty", "-m", "v1.0.0 again"]),
    "a commit that does not bump must not claim a version",
  );

  // an ordinary commit needs no version at all
  git(["commit", "-q", "--allow-empty", "-m", "claim issue 57"]);

  // claiming a version it does not write is rejected
  assert.throws(
    () => git(["commit", "-q", "--allow-empty", "-m", "v9.9.9 wrong"]),
    "a subject version must match package.json",
  );

  // a real release bumps the number first, and is then accepted
  write("package.json", JSON.stringify({ name: "t", version: "1.0.1" }, null, 2));
  git(["add", "-A"]);
  git(["commit", "-q", "-m", "v1.0.1 real release"]);
});

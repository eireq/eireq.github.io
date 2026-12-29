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

  // a hand commit may not claim a version at all, even one it writes: a version
  // belongs to a release, and a release is a tag, which only the release script
  // makes. this is the rule that stops "every commit is a new release".
  assert.throws(
    () => git(["commit", "-q", "-m", "v1.0.0 by hand"]),
    "a versioned subject must be refused outside the release script",
  );

  // an ordinary commit needs no version and is the normal case
  git(["commit", "-q", "-m", "claim issue 57"]);

  // a four-number version is still rejected outright
  assert.throws(
    () => git(["commit", "-q", "--allow-empty", "-m", "v1.0.1.2 four numbers"]),
    "a version is MAJOR.MINOR.PATCH",
  );

  // the release script's variable is what opens the gate, and even then the
  // subject must match the staged package.json
  const release = (message) =>
    execFileSync(
      "git",
      ["-C", sandbox, "-c", "user.email=a@b", "-c", "user.name=a", "commit", "-q", "--allow-empty", "-m", message],
      { encoding: "utf8", stdio: "pipe", env: { ...process.env, EIRE_RELEASING: "1" } },
    );

  assert.throws(
    () => release("v9.9.9 wrong"),
    "even a release must match package.json",
  );

  // a real release bumps the number and is then accepted
  write("package.json", JSON.stringify({ name: "t", version: "1.0.1" }, null, 2));
  git(["add", "-A"]);
  release("v1.0.1 real release");
});

test("a versioned commit is only allowed through the release script", async () => {
  // 234 commits carried a version while only 19 tags existed, so 58 distinct
  // versions were claimed and never released. the hook now refuses a versioned
  // subject unless scripts/release.mjs is the thing committing, because that
  // script also tags the commit.
  const { readFileSync } = await import("node:fs");
  const hook = readFileSync(join(root, ".githooks", "commit-msg"), "utf8");
  assert.match(hook, /EIRE_RELEASING/, "the hook must gate on the release script");
  const script = readFileSync(join(root, "scripts", "release.mjs"), "utf8");
  assert.match(script, /EIRE_RELEASING: "1"/, "the release script must set the variable the hook looks for");
  assert.match(script, /"tag"/, "the release script must tag the commit it makes");
});

test("no claimed version after the release script is untagged", () => {
  // A version belongs to a release, and a release is a tag.
  //
  // History cannot be retro-fixed: 227 commits claim a version with no tag, and
  // two of them claim the SAME version (v2.8.11, from a rebase), so backfilling
  // tags is not even possible. So the past is grandfathered and the rule is
  // enforced from the commit that introduced scripts/release.mjs onward.
  //
  // The baseline is found rather than hard-coded, so this keeps working as
  // history grows and needs no editing.
  let base = "";
  try {
    base = execFileSync(
      "git",
      ["log", "--diff-filter=A", "--pretty=format:%H", "-n", "1", "--", "scripts/release.mjs"],
      { cwd: root, encoding: "utf8" },
    ).trim();
  } catch {
    return;
  }
  if (!base) return; // the script is not committed yet
  const tagged = new Set();
  try {
    for (const name of execFileSync("git", ["tag", "--list", "v*"], { cwd: root, encoding: "utf8" }).trim().split("\n")) {
      if (!name) continue;
      tagged.add(execFileSync("git", ["rev-list", "-n", "1", name], { cwd: root, encoding: "utf8" }).trim());
    }
  } catch {
    return; // no git, or a shallow checkout
  }

  let log = "";
  try {
    log = execFileSync("git", ["log", `${base}..HEAD`, "--pretty=format:%H\x1f%s"], { cwd: root, encoding: "utf8" });
  } catch {
    return;
  }

  const offenders = [];
  for (const line of log.split("\n")) {
    const [sha, subject] = line.split("\x1f");
    if (!sha || !subject) continue;
    if (!/^v\d+\.\d+\.\d+(?=\s|$)/.test(subject)) continue;
    if (!tagged.has(sha)) offenders.push(`${sha.slice(0, 7)} ${subject}`);
  }
  assert.deepEqual(offenders, [], "a commit claims a version that is not tagged on that commit");
});

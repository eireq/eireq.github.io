#!/usr/bin/env node
// release version helper.
//
// one rule: a version is MAJOR.MINOR.PATCH, written with a leading "v", and
// nothing else. the commit that ships a release carries "vX.Y.Z" as the first
// word of its subject; ordinary commits carry no version at all.
//
//   node scripts/version.mjs bump patch   # 2.8.9 -> 2.8.10 (default)
//   node scripts/version.mjs bump minor   # 2.8.9 -> 2.9.0
//   node scripts/version.mjs bump major   # 2.8.9 -> 3.0.0
//   node scripts/version.mjs set 2.9.0    # pin an exact version
//   node scripts/version.mjs tag [--push] # tag the current release commit
//   node scripts/version.mjs show         # what is the current version
//   node scripts/version.mjs check        # fail on a bad version in HEAD
//   node scripts/version.mjs verify [range] # fail if a claimed version is untagged
//
// the rule: a version belongs to a release, and a release is a tag. a commit
// may only claim vX.Y.Z if a tag vX.Y.Z points at that same commit.
//
// the version lives in package.json, which is the one place the number is
// written by hand; commit subjects and tags are then checked against it.
//
// a normal release:
//   npm run bump            # 2.8.9 -> 2.8.10, staged
//   git commit -m "v2.8.10 what changed"   # the hooks check the number
//   npm run tag             # annotated tag v2.8.10 on that commit
//   git push && git push --tags

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packagePath = join(root, "package.json");

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const SUBJECT = /^v?(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?(?=\s|$)/;

function git(args, options = {}) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    ...options,
  }).trim();
}

function readPackage() {
  return JSON.parse(readFileSync(packagePath, "utf8"));
}

function currentVersion() {
  const version = readPackage().version;
  if (!SEMVER.test(version)) {
    throw new Error(
      `package.json version "${version}" is not MAJOR.MINOR.PATCH`,
    );
  }
  return version;
}

function compare(a, b) {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

function bump(kind) {
  const [major, minor, patch] = currentVersion().split(".").map(Number);
  if (kind === "major") return `${major + 1}.0.0`;
  if (kind === "minor") return `${major}.${minor + 1}.0`;
  if (kind === "patch") return `${major}.${minor}.${patch + 1}`;
  throw new Error(`unknown bump "${kind}" (major, minor or patch)`);
}

function writeVersion(version) {
  if (!SEMVER.test(version)) {
    throw new Error(`"${version}" is not MAJOR.MINOR.PATCH`);
  }
  const pkg = readPackage();
  pkg.version = version;
  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
  return version;
}

function headSubject() {
  try {
    return git(["log", "-1", "--pretty=%s"]);
  } catch {
    return "";
  }
}

// a commit is a release commit when its subject starts with a version
function versionInSubject(subject) {
  const match = subject.match(SUBJECT);
  return match ? match.slice(1, 4).join(".") : null;
}

function check() {
  const problems = [];
  const version = currentVersion();
  const subject = headSubject();
  const tagged = versionInSubject(subject);

  if (tagged && tagged !== version) {
    problems.push(
      `HEAD says v${tagged} but package.json says ${version}; run "node scripts/version.mjs set ${tagged}" or amend the subject`,
    );
  }
  if (/^\d+\.\d+\.\d+\.\d+/.test(subject.replace(/^v/, ""))) {
    problems.push(
      `HEAD carries a fourth number ("${subject.split(/\s/)[0]}"); a version is MAJOR.MINOR.PATCH`,
    );
  }
  if (problems.length) {
    for (const problem of problems) console.error(`version: ${problem}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`version: ok (${version})`);
  return true;
}

/**
 * Every version a commit claims must be the version that was actually released,
 * meaning a tag points at that commit.
 *
 * This is the rule the repo did not have. 234 commits carry a version in the
 * subject while only 19 tags exist, so 58 distinct versions were claimed and
 * never released: "every commit is a new release" was literally true.
 */
function releases() {
  const tagged = git(["tag", "--list", "v*"]);
  const byTag = new Map();
  if (!tagged) return byTag;
  for (const name of tagged.split("\n").filter(Boolean)) {
    let sha = "";
    try {
      sha = git(["rev-list", "-n", "1", name]);
    } catch {
      continue;
    }
    byTag.set(sha, name.replace(/^v/, ""));
  }
  return byTag;
}

/**
 * Commits whose subject claims a version that is not tagged on that commit.
 *
 * `range` limits the walk, e.g. "v2.8.9..HEAD". Without it the whole history is
 * checked, which is useful for the report but noisy for the past.
 */
function untaggedReleases(range = "HEAD") {
  const tagged = releases();
  const log = git(["log", range, "--pretty=format:%H\x1f%s"]);
  if (!log) return [];
  const problems = [];
  for (const line of log.split("\n")) {
    const [sha, subject] = line.split("\x1f");
    if (!sha || !subject) continue;
    const claimed = versionInSubject(subject);
    if (!claimed) continue;
    const tag = tagged.get(sha);
    if (tag !== claimed) {
      problems.push({ sha: sha.slice(0, 7), subject, claimed, tag: tag || null });
    }
  }
  return problems;
}

function verify(range) {
  const problems = untaggedReleases(range);
  if (!problems.length) {
    console.log(`version: ok (every claimed version in ${range} is tagged)`);
    return true;
  }
  for (const problem of problems) {
    console.error(
      `version: ${problem.sha} claims v${problem.claimed} but ${problem.tag ? `is tagged v${problem.tag}` : "has no tag"}: ${problem.subject}`,
    );
  }
  console.error(
    `version: ${problems.length} commit(s) claim a version that was not released. a version belongs to a release, and a release is a tag.`,
  );
  process.exitCode = 1;
  return false;
}

function tagCurrent({ push = false } = {}) {
  const version = currentVersion();
  const subject = headSubject();
  const inSubject = versionInSubject(subject);
  if (inSubject !== version) {
    throw new Error(
      `refusing to tag: HEAD is "${subject}" but package.json says ${version}. ` +
        `tag the release commit, not an ordinary one`,
    );
  }
  const name = `v${version}`;
  const existing = git(["tag", "--list", name]);
  if (existing) throw new Error(`tag ${name} already exists`);
  const previous = git(["describe", "--tags", "--abbrev=0", "--always"])
    .replace(/^v/, "")
    .trim();
  git(["tag", "-a", name, "-m", subject]);
  console.log(`tagged ${name} at ${git(["rev-parse", "--short", "HEAD"])}`);
  if (push) {
    git(["push", "origin", name]);
    console.log(`pushed ${name}`);
  }
  return { name, previous };
}

const [command = "show", ...args] = process.argv.slice(2);

try {
  switch (command) {
    case "show":
      console.log(currentVersion());
      break;
    case "bump": {
      const next = bump(args[0] || "patch");
      // --dry-run lets the release script compute the plan before touching
      // package.json, so a --dry-run release really changes nothing
      if (args.includes("--dry-run")) {
        console.log(`bumped to ${next}`);
        break;
      }
      writeVersion(next);
      console.log(`bumped to ${next}`);
      break;
    }
    case "set": {
      if (!args[0]) throw new Error("usage: version.mjs set X.Y.Z");
      console.log(`set to ${writeVersion(args[0].replace(/^v/, ""))}`);
      break;
    }
    case "tag":
      tagCurrent({ push: args.includes("--push") });
      break;
    case "check":
      check();
      break;
    case "verify":
      verify(args[0] || "HEAD");
      break;
    default:
      throw new Error(`unknown command "${command}"`);
  }
} catch (error) {
  console.error(`version: ${error.message}`);
  process.exitCode = 1;
}

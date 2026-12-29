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
    default:
      throw new Error(`unknown command "${command}"`);
  }
} catch (error) {
  console.error(`version: ${error.message}`);
  process.exitCode = 1;
}

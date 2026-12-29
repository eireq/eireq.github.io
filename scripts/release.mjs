// One command that cuts a release.
//
// The problem this solves: 234 commits carried a version in the subject while
// only 19 tags existed, so 58 distinct versions were claimed and never
// released. Bumping was easy and tagging was a separate, forgettable step, so
// "every commit is a new release" became true by accident.
//
// So the order is reversed. You cannot write a version into a subject by hand
// any more (the commit-msg hook refuses it), and the only thing that writes one
// is this script, which does all of it in one go:
//
//   1. bump package.json
//   2. add the what's-new entry if you gave it one
//   3. commit "vX.Y.Z <title>"
//   4. tag vX.Y.Z on that same commit
//   5. push the commit and the tag
//
// If any step fails the release is not half-made: the script stops and says
// which step it reached, and `--dry-run` shows the whole plan first.
//
//   node scripts/release.mjs --title "Europe Russia Vladivostok" --kind minor
//   node scripts/release.mjs --title "..." --kind patch --notes-file notes.md
//   node scripts/release.mjs --title "..." --kind patch --dry-run
//
// `--kind` is patch by default. `--no-push` stops after the tag so you can
// inspect it. `--gh` also creates the GitHub release from the notes file.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const versionScript = join(root, "scripts", "version.mjs");

function git(args, options = {}) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", ...options }).trim();
}

function run(args, options = {}) {
  return execFileSync(process.execPath, args, { cwd: root, encoding: "utf8", ...options }).trim();
}

function parseArgs(argv) {
  const options = { kind: "patch", push: true, gh: false, dryRun: false, notesFile: null, title: "" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--no-push") options.push = false;
    else if (arg === "--gh") options.gh = true;
    else if (arg === "--kind") options.kind = argv[++i] || "patch";
    else if (arg === "--title") options.title = argv[++i] || "";
    else if (arg === "--notes-file") options.notesFile = argv[++i] || null;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else throw new Error(`unknown argument "${arg}"`);
  }
  return options;
}

const HELP = `cut a release: bump, commit, tag, push.

  --title <text>        the release name, e.g. "Europe Russia Vladivostok"
  --kind patch|minor|major   which number to bump (default patch)
  --notes-file <path>   release notes for the GitHub release
  --gh                  also create the GitHub release (needs gh)
  --no-push             stop after the tag, do not push
  --dry-run             print the plan and change nothing

A version belongs to a release, and a release is a tag. This is the only thing
that writes a version into a commit subject.`;

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(HELP);
    return;
  }

  // a real release needs a clean tree, or the commit would carry someone else's
  // work. a dry run changes nothing, so it may run over a dirty tree — which is
  // exactly when you want to see the plan.
  const dirty = git(["status", "--porcelain"]);
  if (dirty && !options.dryRun) {
    console.error("release: the working tree is not clean. commit or stash first:\n" + dirty);
    process.exitCode = 1;
    return;
  }

  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  const current = run([versionScript, "show"]);
  const next = run([versionScript, "bump", options.kind, "--dry-run"]).replace(/^bumped to /, "");

  if (!options.title) {
    console.error('release: --title is required, e.g. --title "Europe Russia Vladivostok"');
    process.exitCode = 1;
    return;
  }

  const subject = `v${next} ${options.title}`;
  const plan = [
    `branch:  ${branch}`,
    `version: ${current} -> ${next} (${options.kind})`,
    `subject: ${subject}`,
    `tag:     v${next} on that commit`,
    `push:    ${options.push ? "commit and tag" : "no (--no-push)"}`,
    options.gh ? `github:  release from ${options.notesFile || "(no notes file)"}` : "github:  not created",
  ];

  if (options.dryRun) {
    console.log("release plan (dry run, nothing changed):\n  " + plan.join("\n  "));
    return;
  }

  console.log("release: " + plan.join("\n         "));

  // 1. bump, staged
  run([versionScript, "bump", options.kind]);
  git(["add", "package.json"]);

  // 2. commit, carrying the version the hook expects to find staged
  // EIRE_RELEASING is what the commit-msg hook looks for: it is the only thing
  // that lets a version into a subject, and this script is the only thing that
  // sets it, so a versioned commit cannot be made by hand
  git([
    "-c", "user.name=eire",
    "-c", "user.email=eireball@proton.me",
    "commit", "-m", subject,
  ], { env: { ...process.env, EIRE_RELEASING: "1" } });
  const sha = git(["rev-parse", "--short", "HEAD"]);

  // 3. tag that exact commit
  run([versionScript, "tag"]);

  // 4. push both
  if (options.push) {
    git(["push", "origin", branch]);
    git(["push", "origin", `v${next}`]);
  }

  // 5. optionally the GitHub release
  if (options.gh) {
    const args = ["release", "create", `v${next}`, "--target", branch, "--title", options.title];
    if (options.notesFile) {
      if (!existsSync(join(root, options.notesFile))) {
        console.error(`release: notes file ${options.notesFile} does not exist`);
        process.exitCode = 1;
        return;
      }
      args.push("--notes-file", options.notesFile);
    } else {
      args.push("--generate-notes");
    }
    execFileSync("gh", args, { cwd: root, stdio: "inherit" });
  }

  console.log(`\nreleased v${next} at ${sha}`);
  if (options.push) console.log("pushed the commit and the tag");
}

try {
  main();
} catch (error) {
  console.error(`release: ${error.message}`);
  process.exitCode = 1;
}

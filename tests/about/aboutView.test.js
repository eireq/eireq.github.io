import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The view is read as text, not rendered: the point is to catch a rewrite that
// quietly drops a line of copy the page used to show. A rendered test would
// need a DOM and would still miss a string nobody asserts on.
const view = readFileSync(
  new URL("../../src/views/AboutMeView.vue", import.meta.url),
  "utf8",
);

// every about.* key the page is expected to use. `projectsInclude` and the old
// per-project keys are deliberately gone: the cards replaced them
const REQUIRED = [
  "title",
  "tldr",
  "tldrOne",
  "tldrTwo",
  "tldrThree",
  "toc",
  "who",
  "intro",
  "first",
  "names",
  "origin",
  "pronouns",
  "localTime",
  "avatarAlt",
  "presenceOnline",
  "presenceOffline",
  "interests",
  "interestsText",
  "flagsText",
  "movies",
  "moviesText",
  "tvText",
  "music",
  "musicText",
  "musicLikes",
  "jazz",
  "coding",
  "codingText",
  "projectsText",
  "projects",
  "projectsHint",
  "wideShotAlt",
  "wideShotCaption",
  "gallery",
  "galleryHint",
  "galleryOpen",
  "galleryMore",
  "highlights",
  "highlightsHint",
  "timeline",
  "timelineText",
  "moreProjects",
  "stack",
  "stackText",
  "statsTitle",
  "currently",
  "currentlyText",
  "planning",
  "favoriteFlags",
  "favoriteFlagsText",
  "flagOpen",
  "flagProportions",
  "flagAdopted",
  "randomFacts",
  "factToday",
  "factReroll",
  "factCount",
  "where",
  "contactText",
  "contactMore",
  "username",
  "final",
];

test("the view still asks for every string the page is supposed to show", () => {
  const missing = REQUIRED.filter((key) => !view.includes(`about.${key}`));
  assert.deepEqual(missing, [], "these about keys are no longer used by the view");
});

test("the view still shows the contact and github links", () => {
  assert.match(view, /mailto:eireball@proton\.me/);
  assert.match(view, /https:\/\/github\.com\/eireq/);
  assert.match(view, /discord\.gg\/zwvvbqBFPV/);
  assert.match(view, /youtube\.com/);
});

test("the fact list is rendered, not only the fact of the day", () => {
  // the list under the box is the fallback for someone who wants to read all of
  // them, and a rewrite could drop it while the box still looked right
  assert.match(view, /fact-list/);
  assert.match(view, /v-for="fact in facts"/);
});

test("the music section falls back to links when there is no embed", () => {
  assert.match(view, /spotifyEmbed/);
  assert.match(view, /music-links/);
  assert.match(view, /spotifySearchUrl/);
});

test("the view does not hardcode the counts the stats grid computes", () => {
  // the tl;dr text is the one place allowed to name numbers, and a test in
  // aboutLocales keeps that honest; the view itself must not
  assert.doesNotMatch(view, /1,?755/);
  assert.doesNotMatch(view, /\b16 games\b/);
});

test("the page shows real screenshots of its own pages", () => {
  // the project cards and the gallery both read the shared shot map, so a
  // rewrite that drops one of them loses a chunk of the page's only imagery
  assert.match(view, /shotUrl/);
  assert.match(view, /project-shot/);
  assert.match(view, /shot-grid/);
  assert.match(view, /wide-shot/);
  assert.match(view, /gallery/);
});

test("the countryball is gone but the slovak flag is still drawn", () => {
  // the drawn stand-in used to be an ireland countryball; it is now just the
  // flag, and this catches either half of that swap being undone
  assert.doesNotMatch(view, /avatar-ball/);
  assert.doesNotMatch(view, /eire-ball/);
  assert.match(view, /avatar-flag/);
  assert.match(view, /#0b4ea2/);
  assert.match(view, /#ee1c25/);
});

test("the page has a timeline, a mosaic and a highlights list", () => {
  // three sections that carry most of the page's length; a rewrite that drops
  // one leaves the page shorter without failing anything else
  assert.match(view, /TIMELINE/);
  assert.match(view, /class="timeline"/);
  assert.match(view, /timeline-item/);
  assert.match(view, /MOSAIC_FLAGS/);
  assert.match(view, /flag-mosaic/);
  assert.match(view, /HIGHLIGHTS/);
  assert.match(view, /highlight-list/);
});

test("the github picture is the fallback avatar", () => {
  // discord answers rarely enough that this is what most visitors see
  assert.match(view, /github-avatar\.jpg/);
  assert.match(view, /githubAvatarFailed/);
});

test("the timeline dates are formatted, never printed raw", () => {
  // a raw 2026-12-29 in the list reads like a database dump
  assert.match(view, /formatMonth/);
  assert.doesNotMatch(view, /\{\{ entry\.date \}\}/);
});


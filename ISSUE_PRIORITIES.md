# Issue priorities

A proposed ordering of the 24 issues still in the queue, ranked by user impact, whether they finish an experience that already exists, and how much of the codebase they disturb. GitHub has 24 open, matching this list; #49 landed in `736b914`, #50 in `abee062`, #55 in `ee9ab65`, #57 in `b748941`, #56 in `03eca95` and #61 in `a06f8d7`, all closed. The repository has no priority labels — every open issue is either plain `enhancement` or unlabelled — so this file is the ranking.

Re-ranked 2026-12-29 11:55 after #57 landed; #56 shipped the same day. Items are ordered within each tier; the first line of P1 is next. The ranking moved four items into P1 and pushed the larger eirchess bets further down, because everything in P1 now finishes a page that already exists.

## How to claim an issue

Claiming means deleting the issue's line from this file and committing that removal on its own (`v2.8.7.x claim issue #NN`), so other sessions see the queue shrink. Do not add a status column — the absence of a line is the claim. **Renumber the remaining items in that tier when you claim**, or the next reader sees a list starting at 3.

## Not in the queue

Done and closed:

- **#61** random country: weird button and add to tier list — `a06f8d7`. `src/flags/weirdFlags.js` curates 92 of 208 countries with a reason each, because the corpus cannot answer what is odd (`proportions` is 2:3 for 207 of 208 including Nepal, `colors` and `designer` are empty everywhere, and only Nepal's own text says "the only"). `pickWeird` draws from the curated pool 80% of the time so ordinary countries still appear, and never repeats the flag on screen. `addCountryToTier` in `tierList.js` writes into the last tier and moves a country rather than duplicating it; the tier page picks it up on mount. Two bugs recorded: the view called `pickWeird` without `nameOf`, so the curated pool was empty and the bias did nothing (the browser caught a 0.48 reason share against a 0.44 baseline; `shortName` is now the default), and the first bias test sampled `Math.random()` with only 0.003 of headroom, so it failed a quarter of the time and now forces each branch instead. 20 tests; German and Russian gained a full `randomCountry` section.
- **#56** lingo: more starters, or a generate-a-silly-language button — `03eca95`. Three finished languages in a picker on `/lingo`: solenne (soft, verbs in -ar), kharzh (clipped, clusters, verbs in -kh) and tamira (syllabic, verbs in -mi), each generated from a small sound system in `src/lingo/starters.js` rather than written out word by word, so the result is consistent and deterministic. Three measured constraints: no two words may collide (the first version had 15 duplicate pairs), syllable count follows the english word's length so `i` and `go` stay one syllable, and the three systems must not be the same language three times. A starter passes `normalizeLanguage`, the same gate an imported file does, and loading one asks first when the browser already has words. 10 tests; keys in all four written locales.
- **#57** lingo: share a language by code or short link — `b748941`. `src/lingo/share.js` reuses the #60 transport: the language is stored once in a Supabase table and the URL carries an 8-character code from an alphabet without l, o, 0 or 1. Words travel as `[index, text]` pairs against `WORDS`, so the payload stays small and a renamed id cannot carry over to the wrong word; encode is stable, so one language always yields one code. A shared language passes `normalizeLanguage`, the same gate an imported file does. A failed save still leaves a working `#l.` hash link, and a language too large for the cap says so instead of truncating. Pasting tolerates the short link, the bare code, or either with chat punctuation. `src/lingo/supabase.sql` creates the table with the same RLS shape as `tier_lists`; until it is run the share button falls back to a hash link. Route `/lingo/s/:code`, canonical to `/lingo`. 17 tests plus 4 capacity tests, which caught the 40k cap being reachable, and a browser round trip from one page to a clean second page.
- **#55** lingo: export a language to anki / csv — `ee9ab65`. `src/lingo/export.js` holds the three formats with no DOM or storage in it, and `LingoView.vue` keeps the Blob and the anchor. Exports carry only the words actually named, paired with the english they replace, because `.lingo.json` keeps all 500 ids including the unnamed ones and never states the english meaning. csv is `english,foreign` with RFC 4180 quoting and an optional category column (off by default, since Anki reads a third field as a third field); anki is tab-separated with no header row and fields flattened so a tab cannot break a row; phrases are their own csv, longest source first. A lone `-` survives as an empty cell. `fileSlug` moved here and now strips combining marks, so `Ünïcode` no longer becomes `u-ni-code`. 13 tests in `tests/lingo/export.test.js`, `lingo` added to the locale parity test, and a browser run that clicked each button and read the Blob.
- **#50** hex chess and eirchess pgn export and analysis board — `abee062`. `src/shared/variation.js` holds the engine-blind line (a variation keeps its own positions, refuses a move the engine does not allow, and truncates forward when appended in the middle) and the pgn writer (tags, quote escaping, seven tags plus `Variant`, paired numbering, 80-column body). Each engine is described in four verbs in its own `engine.js`. Both views branch a line off the move on screen, play into the line instead of the game, count depth from the branch point, stop undoing there, and announce themselves in a strip with "back to the game"; `copy pgn` exports the game, not the line. 20 tests in `tests/shared/variation.test.js`, 26 browser checks over the two real pages.
- **#83** eirchess mobile board and touch controls — action tray, orientation toggle, `tests/eirchess/mobile.test.js`.
- **#82** eirchess local game history and replay — `history.js`, `History.vue`, "recent games" in the view.
- **#81** eirchess post-game result panel — `result.js` plus the result card with rematch/review/copy.
- **#52** connect: star and *star, permanent rules — `ConnectRulesView.vue`, `ScoreBreakdown.vue`, `WorkedExample.vue`.
- **#84** eirchess image pieces — closed as completed; the beta lives in `src/eirchess/pieceImages.js`.
- **#54** hexo bot difficulties and opening book — `431e66a`. Three strengths in `chooseBotMove`, and `src/hexo/book.ts` for the opening stones.
- **#79** eirchess premoves and drag to move — `263ab95`. `premove.js` plus pointer drag in the board.
- **#51** go: weak bot and beginner scoring help — `f98e0cb`. `chooseBotMove` with a `weak` level, dead-stone suggestions plus a one-sentence score breakdown in `GoView.vue`, locale keys in all four packs, tests in `tests/go/logic.test.js`.
- **#63** flag quiz region filters, timer, skip-seen — `4844e44`. `flagRegions.js`, `quizTimer.js`, `seenFlags.js`.
- **#64** flag of the week archive — `5d86b69`. Bigger flags and write-ups in `FlagWeeksView.vue`, week-over-week compare into `/compare`, tests in `tests/flags/flagOfTheWeek.test.js`.
- **#78** eirchess: player panels with clocks and captured pieces — `4b942c6`. `panels.js` reads each side's haul off the move list (so a promotion is not mistaken for a capture and a review rewinds the material), `PlayerPlate.vue` draws one plate and is used twice, and the plates show presence, check and the active clock. Portrait gets a compact two-plate strip above the board with no board-height cost; sideways the strip is dropped and the lead moves into the bar. Tests in `tests/eirchess/panels.test.js` and `tests/eirchess/mobile.test.js`.
- **#80** eirchess increment and richer time controls — `d83eff0`. Controls are now a base plus an increment (`5|2`, `15|10`) with a custom option, `MAX_INCREMENT` caps it, and the clock arithmetic moved into `src/eirchess/clock.js` so it is tested apart from the view (`tests/eirchess/clock.test.js`). The room protocol carries the increment, so a reconnecting game keeps the control it was played at.
- **#60** tier list short share links — `92fe44f`. `src/flags/tierLinks.js` publishes a list to a `tier_lists` table and hands back `/tiers/s/<code>`; the hash and PNG paths stay as fallbacks. Tests in `tests/flags/tierLinks.test.js`.
- **#75** kerf offline score queue — `808a06f`. A finished run is written to localStorage before it is sent, so a reload, a closed tab, or a restart keeps it; `src/run/pendingScores.js` holds the queue and its week-long age limit and `src/run/scoreSync.js` flushes it oldest first, marking a refusal that cannot change as rejected rather than retrying forever. The result screen says on the board, still waiting, or refused. Resends carry the entry id as `run_scores.client_id` behind a partial unique index in `src/run/supabase.sql`, so a lost response cannot become a second row. Tests in `tests/run/pendingScores.test.js` and `tests/run/scoreSync.test.js`, and 23 browser checks over the real page.

- **#49** otrio: share-link hotseat — `736b914`. `src/otrio/room.js` names a five-letter room, packs a game into its setup plus move list and rebuilds it (an illegal move anywhere refuses the whole message), and remembers the board in `localStorage`. `src/otrio/online.js` is `useOtrioOnline()`: no referee, both browsers hold the board and publish the whole position as one retained message after every move, undo, and new game, with an epoch for a new game and a version counter that a receiver only accepts when it is higher. `OtrioView.vue` gained make-a-link, join-by-code, leave, invite, seat buttons (including watch), a turn lock so only the seat holding the turn can place a ring, and a room line that names the seat, its colours, and whether the other side is here. The MQTT client moved to `src/shared/mqtt.js` because Eirchess and Otrio now both use it. Locale keys in all four boards packs, tests in `tests/otrio/room.test.js` (11), and 30 browser checks over the real page: two tabs, join by code, a watcher, a late joiner, a reload, a three-player room, and a 390 px phone layout.

## P1 — Next

One now, finishing something that already exists and none of them adding storage or transport:

1. [#62 — compare page: palette, a real similarity breakdown, find similar](https://github.com/eireq/eireq.github.io/issues/62) — `/compare` shows one `similarityScore`; break it down by colors/proportions/symbols and add "find similar". The week-over-week compare from #64 has now landed in the same view, so this finishes a page that is half done.
2. [#98 — eirchess: spectator mode improvements](https://github.com/eireq/eireq.github.io/issues/98) — A spectator link and result note already exist; live names, clocks, history navigation, and separate spectator chat do not. **Promoted** because the room work from #78, #80 and #81 already gave it most of what it needs.


## P2 — After the near-term work

1. [#59 — dum: progress overview, weak words, and a streak that can recover](https://github.com/eireq/eireq.github.io/issues/59) — Lessons, hearts, and streaks exist; there is no overview, no weak-word review, and the lesson screen is tight on a phone.
2. [#58 — jworld: a way to find countries that aren't yours](https://github.com/eireq/eireq.github.io/issues/58) — Discovery is "know the link"; needs a featured strip and respect for existing privacy flags.
3. [#76 — Plan offline-ready mobile experience for the site sections](https://github.com/eireq/eireq.github.io/issues/76) — A planning issue: inventory routes, decide one install target vs many, mark network-only features. #75 has now shown what an offline queue actually costs, so the inventory can be written against real evidence.
4. [#94 — eirchess: themes, board colors, and piece sets](https://github.com/eireq/eireq.github.io/issues/94) — Valuable customization, not core play; must keep the custom pieces and neutral stones readable.
5. [#95 — eirchess: sound library and move announcements](https://github.com/eireq/eireq.github.io/issues/95) — A broad polish and accessibility pass across every game event.


## P3 — Larger bets / later

1. [#90 — eirchess: shareable game links and embed views](https://github.com/eireq/eireq.github.io/issues/90) — Needs a compact game representation first; build it on the saved-game format in `history.js`.
2. [#86 — eirchess: implement local and ranked ratings](https://github.com/eireq/eireq.github.io/issues/86) — Adds rating persistence and per-time-control rules.
3. [#85 — eirchess: matchmaking lobby with presets and filters](https://github.com/eireq/eireq.github.io/issues/85) — Needs seek lifecycle and expiry on top of room codes.
4. [#92 — eirchess: friend challenges and profile presence](https://github.com/eireq/eireq.github.io/issues/92) — Identity and presence beyond room play, without accounts.
5. [#91 — eirchess: tournaments and arena lobbies](https://github.com/eireq/eireq.github.io/issues/91) — Pairings, standings, and round flow; a broad multi-user system.
6. [#93 — eirchess: player profile and statistics dashboard](https://github.com/eireq/eireq.github.io/issues/93) — Wants game history and ratings to exist first.
7. [#87 — eirchess: daily puzzles from real positions](https://github.com/eireq/eireq.github.io/issues/87) — Needs curated positions, solution checking, and streak tracking.
8. [#88 — eirchess: tactical hints and post-move evaluation](https://github.com/eireq/eireq.github.io/issues/88) — Depends on an engine and an evaluation design for the custom 12x10 rules.
9. [#89 — eirchess: opening explorer and ECO-style naming](https://github.com/eireq/eireq.github.io/issues/89) — Needs a corpus of saved games to index.
10. [#96 — eirchess: board editor and custom practice positions](https://github.com/eireq/eireq.github.io/issues/96) — A large editor plus position validation and shareable position codes.
11. [#97 — eirchess: achievements and progress milestones](https://github.com/eireq/eireq.github.io/issues/97) — Works best once saved games and ratings exist to award against.
12. [#53 — hexo together: spectator seat and rooms that outlive this browser](https://github.com/eireq/eireq.github.io/issues/53) — Rooms currently live in `localStorage`; needs a persistent backend and a third role.
13. [#74 — Plan a separate installable app for every game and tool](https://github.com/eireq/eireq.github.io/issues/74) — Cross-cutting packaging and maintenance; plan alongside #76.


## Needs clarification before prioritizing

- [#71 — 71 jworldexport](https://github.com/eireq/eireq.github.io/issues/71) — Body is "we"; no scope to rank.
- [#70 — tldraw](https://github.com/eireq/eireq.github.io/issues/70) — "idk about this one" — the idea itself is undecided.
- [#67 — finish jpol](https://github.com/eireq/eireq.github.io/issues/67) — Empty body, no completion criteria.
- [#12 — add images where they can be :)](https://github.com/eireq/eireq.github.io/issues/12) — No description; scope is site-wide and unmeasurable as written.

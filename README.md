# eireq.github.io

my website. games, a big pile of flags, a politics quiz, and a private map where my friends draw fake countries.

**live:** https://eireq.github.io/

it's a vue 3 app built with vite. github pages deploys it from the `zapadoslavia` branch 

## pages

| path | what's there |
| --- | --- |
| `/` | home. three ways in (quick and daily, deep games, explore) and the flag of the week |
| `/me` | about me |
| `/games` | all the games, grouped, searchable, and sortable, plus a random game button if you can't decide |
| `/games/onion` | onion typing sprint, with a shared daily run |
| `/games/hexle` | hexle: wordle, but the word is a four-digit hexadecimal number |
| `/games/closest` | closest: contexto, but with emoji instead of words |
| `/games/racing` | lane runner |
| `/games/kerf` | kerf |
| `/games/roof` | roof run |
| `/games/flagquiz` | flag quiz |
| `/games/daily` | daily flag |
| `/games/hexo` | HeXO |
| `/games/connect` | connect: bluD!NG, Hex, TwixT, PÜNCT, Star, *Star, and Y |
| `/games/otrio` | Otrio, ring tic-tac-toe for 2–4 players |
| `/games/go` | go, two players on one screen |
| `/games/hexchess` | hex chess on Gliński's 91-cell board |
| `/eirchess` | Eirchess, playable 12×10 grand fairy chess |
| `/kht` | KHT bracket. anyone can watch, only i can edit |
| `/tools` | tools, grouped, searchable, and sortable |
| `/tools/pi` | daily pi, one digit lesson per utc day |
| `/tools/gravity` | gravity sandbox |
| `/coldwar` | cold war ii, a live-ish map of the current standoff |
| `/lingo` | name 500 basic words and translate with them |
| `/dum` | learn dum languag, lesson by lesson |
| `/flagdb` | flag database |
| `/flagdb/weeks` | the flag of the week archive: every week, its write-up, and a compare link |
| `/flagdb/detail/:flagId` | one flag: colors, dates, wikipedia, similar flags |
| `/compare` | two flags side by side with a similarity score. takes `?a=` and `?b=` |
| `/tiers` | country tier list, S to F |
| `/rc` | random flag from the pile |
| `/jpol` | jPol, the values quiz |
| `/jworld` | jWorld, full screen, no header |
| `/jworld/c/:id` | one jWorld country |
| `/art` | art |
| `/misc` | what's new and some links out. `/politics` and `/elections` end up here too |
| `/contact` | contact, with an email draft |
| `/modes` | goes to https://eireq.github.io/modes |

lane runner, kerf, roof run, the flag quiz, HeXO, connect, hex chess, Eirchess, and jWorld hide the site header and footer. go, Otrio, HeXO, connect, hex chess, and Eirchess have a full screen button.

## cold war ii

`/coldwar` is a map of the current standoff, in the style of a briefing console. It is split in two halves, and only one of them is live.

**hand-written** (`src/coldwar/situation.js`, versioned by `DATA_VERSION`): which bloc each country is in and its editorial status (`core`, `member`, `ally`, `client`, `vassal`, `fence`, `hedging`, `contested`, `pariah`), a one-line dossier each, 17 flashpoints with a watchlist, 34 bases, 10 chokepoints, and the treaty and economic links. Country keys are Natural Earth `ADM0_A3` codes, which is what `public/data/ne_110m_admin_0_countries.geojson` uses.

**machine-fetched**: the headline feed. GDELT and most news feeds send no CORS header, so the browser cannot read them directly. `.github/workflows/coldwar-feed.yml` runs every three hours, fetches them server-side, and commits `public/data/coldwar-feed.json`. The page fetches that same-origin, and also reads NYT World and Fox World directly because those two do allow it. `/data/` is excluded from the service worker cache, so a stale snapshot never survives a reload.

The feed builder is `scripts/coldwar/fetch-feed.mjs`; run it by hand with `node scripts/coldwar/fetch-feed.mjs`. It is deliberately forgiving: every source is optional, GDELT is skipped for the rest of the run after its first 429, and the page falls back to dated seed items if the file is missing.

Tagging lives in `src/coldwar/logic.js` and is tested under `tests/coldwar/`. Two rules that were learned from real headlines: keywords match on word boundaries (a substring test had `pla` matching "Play", which filed a Cuba story under Taiwan), and a country name alone does not make a story relevant (a country must also hit a security or statecraft word, or "Taiwan's best global brands" ends up on the map). Items with no place are left untagged rather than being filed under cyber. `spreadSources` stops one wire service owning the whole list.

The **stance quiz** (seven tabs in, "your stance") scores six statements into one of five narrators — hawk, atlanticist, realist, non-aligned, sceptic of the west. The result recolours the map and changes the tone of the commentary: a hawk sees the axis brighter and the fence-sitters dimmed, a realist sees everyone the same grey, a non-aligned reader sees the swing states lit up. The map is not neutral by default and says so.

The basemap is Esri's dark gray canvas, which needs no key. CARTO's dark basemap was the first choice but now serves an "API KEY REQUIRED" tile to unauthenticated requests.

## flags

everything flag-related reads `src/flags/master_flags.json`: 1,755 records of countries, territories, subdivisions, historical flags, organizations, and a few collections (soviet, revolutionary, pan-arab, pride, and so on). the database list loads a slimmer copy, `src/flags/flag_index.json`, so it opens faster.

- **flag pages** pull the colors out of the svg, show dates, ratio, and designer when the record has them, grab a wikipedia summary, and list similar flags. click a color to find it in the database.
- **daily flag** is one country per utc day, six guesses. the streak lives in your browser, and missing a day puts it back to 0. you can copy the result as text or as a little image.
- **flag of the week** comes from a short list i wrote (or the country pool if that runs out). the list rotates one flag per iso week, so no flag repeats until every write-up has had a turn. it's on the home page, and `/flagdb/weeks` is the archive: this week's flag large, then every past week with its dates, a longer "why this one" write-up, and a button that opens `/compare` with that week and the week before already filled in.
- **flag quiz** has countries, territories, historical, subdivisions, organizations, and all flags. pick a length, type names, see what you missed. `USA` and `UK` count. on top of the modes there are region filters (europe, africa, asia, north america, south america, oceania) and a timer, and a run can skip the flags you already got right this week (saved as `eireFlagQuizSeen`, one week at a time). a timed run keeps its own leaderboard so it never mixes with a relaxed one. scores go to a supabase leaderboard per mode and board (most correct, then percentage, one best run per name). opening devtools mid-run voids the run, nice try. "challenge a friend" copies a link with the same mode, region, length, and timer. your name is shared with lane runner and saved as `eirePlayerName`.
- **random country** uses the same pools.

## daily pi

`/tools/pi`. one lesson per utc day, saved as `eireDailyPi`. learn a few new digits, then take the quiz. batches start at 3 digits and grow as you go, up to the 1,000 digits stored here. every question gets three tries. burn all three and those digits don't count, but that miss does not wipe the streak: skip a utc day or fail the quiz, and the next lesson still continues it. two misses in a row start it over. the page shows the recent days as done, missed, or still open. once you know everything, it's recall only. results can be copied as text or as an image.

## games

### onion

`/games/onion`. type the word onion (and the space) for 15 seconds. a clean run goes on the onion board; any wrong letter sends that run to the mistake board. there is one shared daily attempt per utc day, saved as `eireDailyOnion` on the device — a clean daily keeps the streak, a miss resets it. practice is unlimited and still counts for the boards. scripts and paste stay off both boards.

### hexle

`/games/hexle`. wordle, but the word is a four-digit hexadecimal number. every hex number is a legal guess, so there is no word list to memorise. each guess is scored twice: per digit (green = right digit right place, yellow = right digit wrong place, and a digit is yellow only as often as the number contains it) and as a whole number (↑ the number is bigger, ↓ it is smaller, ✓ solved). the arrow is what makes a digit puzzle playable — colour alone leaves you guessing among 65,536 values. eight guesses. one shared number per utc day, saved as `eireHexle`, which locks at the end win or lose; a win extends the streak only if yesterday was won, a loss clears it. practice numbers are always different from today's number. the guess limit is pinned by [`tests/hexle/difficulty.test.js`](tests/hexle/difficulty.test.js), which plays every sampled number with a plain "halve the range" strategy.

### closest

`/games/closest`. contexto, but the thing you are guessing is an emoji. guess an emoji and it tells you how close it is to the secret, so a soccer ball lands near a goal net without anyone writing that pair down.

the closeness is cosine over sparse unit vectors, one per emoji, built by [`scripts/emoji/build-emoji-sim.mjs`](scripts/emoji/build-emoji-sim.mjs) into `src/emoji/emojiData.js` (about 300 kB). each vector is made from the unicode names, the CLDR english keywords, glove 50d word vectors, and conceptnet 5.7 edges, so word meaning and "these things are related" both count. rerun the script only when the emoji list or the tuning changes; it downloads about 570 MB of corpora into the system temp folder and needs no network at play time.

two numbers drive the screen. the **heat** (one to five bars) comes from the score, because ranking by position alone made a rank-300 guess look as cold as a rank-1000 one. the **rank** on the left is the guess's exact place among every emoji on the list.

one shared secret per utc day, saved as `eireEmojiClosest`, plus unlimited practice. the daily takes as many guesses as you like and a solved day extends the streak if yesterday was solved too. daily and practice secrets come from the familiar pool: emoji from before unicode 14 that pass a "all the words in the name are common" check, in subgroups people recognise (animals, food, weather, sport, tools), and with short names. that is about 480 of the 1,387 emoji, which is more than a year of dailies. every emoji can still be guessed.

### lane runner

endless 4-lane dodging on a canvas. arrows or A/D to switch lanes, `p` to pause, esc to leave. score is distance, overtakes, and top speed. global and weekly top 50. the optional audio is in `public/racing/assets/`, and setup notes are in [`src/racing/README.md`](src/racing/README.md).

### kerf

`/games/kerf`. hold to climb, let go to drop, and stay off the rock. the cave gets narrower and the turns get sharper. score is distance. six modes, each with its own global and weekly top 50: normal, slow (same cave, the gap closes later), glide (the gap closes like normal, and you fly slower), flip (hold to drop, let go to climb), narrow (the gap starts tight and stays there), and random (a new set of turns every run, and the gap still closes). achievements stay on this device. same name as the other games. `/games/cave` still opens it. if the boards already exist, run [`src/run/supabase.sql`](src/run/supabase.sql) again. that renames the old cave rows and lets the extra modes save.

### roof run

`/games/roof`. the roofs scroll toward you. space, click, or tap to jump. two modes, each with its own global and weekly top 50. endurance keeps the roof sizes and the gaps where they are, so the run is about lasting. short makes the roofs shrink and the gaps widen until the jumps are tight, then holds there. most roofs sit level or lower. a higher roof still has a lip, so jumping late means you hit it. score is distance. if the boards already exist, run [`src/run/supabase.sql`](src/run/supabase.sql) again so short can save.

### Otrio

pass-and-play, or two screens over a link. each of the nine circles holds a small, medium, and large ring. you win with three of one size in a line, small-medium-large along a line, or all three sizes stacked in one circle. with two players, each takes two opposite colors. with three, one color sits out.

**make a link** opens a room and gives you a five-letter code; the invite copies a url like `/games/otrio?p=abcde&s=1`. the opener is player 1 and the link hands out player 2, and typing a code into the box joins as player 2 as well. the seat buttons switch which player this browser is, or set it to watch. the room talks over the same public MQTT broker Eirchess uses (`src/shared/mqtt.js`), with no server in the middle, so it works on a static host; the code is the only secret, so anyone holding it can walk in or watch. every move, undo, and new game publishes the whole position as one retained message, and a browser only takes a snapshot newer than its own, so a dropped message is repaired by the next one and a late joiner sees the board that already exists. the room is remembered in `localStorage`, so a reload shows the board before the broker answers.

### HeXO

hexagonal tic-tac-toe. X opens with one stone in the center, then every turn is two stones. six in a line wins. boards are base 8 or 13, with no clock, 5 minutes, or 10. type a square like `g7` to play it.

it goes way past that: 2 to 4 players, hex/triangle/square/octagon/radial grids, and a stack of optional rules (duck, king duck, egyptian, echo, orbit, meteor, raid, slide, frost, pair, scatter, siege, pendulum, mine, and a hidden one). the rules button in the game explains all of it.

you can play on one screen, against a practice bot, or **together** over a link. the room name in the link is the only secret. two players get one invite, three or four get one per seat. there's chat under the move list, and rematch swaps sides. replays live in the url.

the practice bot comes in three strengths. easy takes a win when it sees one but otherwise plays near the middle; medium wins when it can, blocks when it must, and builds in the middle; hard looks a stone ahead and rarely misses a block. the first stones of every game come from a small fixed opening book (`src/hexo/book.ts`), written as cube offsets from the centre so one book serves base 8 and base 13, and so the start of a game is something you can learn. the choice is remembered in `localStorage`.

### connect

bluD!NG, Hex, TwixT, PÜNCT, Star, *Star, and Y. you win by connecting edges (or scoring off connections) instead of making a row. red goes first. hotseat or practice bot, swap rule where the game has one, pan and zoom, and links carry the game.

Star and *Star score instead of connecting, and both are finished games now. Star shades the border cells on the board and scores each connected group at its border count minus two, so where a group sits decides what it is worth. *Star owns edge cells, pays a bonus for three corners, and then hands the side with fewer stars twice the difference. The rules button opens a panel with worked positions — small boards drawn from the real board data, next to the numbers the engine returns for them — and `/games/connect/rules` is the permanent page with all seven games in full. When a game ends the panel breaks the score down group by group, or into owned edges, corners, stars, and the star penalty, so nobody has to guess where the number came from.

`/games/connect/rules` renders from the same `connect.rules.*` strings the in-game panel uses, so the two can never disagree, and `tests/connect/examples.test.js` scores every worked position and asserts the claim in its caption.

### go

baduk on 9×9, 13×13, or 19×19. click a crossing, use the arrows and enter, or type a point like `d4`. chinese rules, area scoring, 7.5 komi, positional superko. play a friend on one screen or take on a weak bot that never fills its own eyes. pass twice, and the scoring step suggests which groups look dead (crossed out with a `?`) and spells the count out as stones + empty points + komi. accept the suggestion, tap groups yourself, or drop the help.

### hex chess

Gliński's hexagonal chess. 91 cells, files a–l without j, three bishops and nine pawns each. checkmate wins, and so does stalemate for the side that delivered it. threefold repetition, fifty moves, and bare kings with one minor piece are draws. two players or a practice bot. drag, zoom, flip, type a square like `g1`, step through the moves, copy them.

### eirchess

`/eirchess`. a 12×10 fairy-chess variant with 28 pieces a side: a royal rank, a vanguard rank of knights and leapers, and twelve pawns that may advance one or two squares from their starting rank. pawns promote only on the back rank, and the l-file rook pairs with the king for kingside castling.

`/eirchess?learn=1` opens **learn the pieces**: eighteen click-along lessons, one per piece, grouped into classics, leapers, hoppers, the odd one out, and heavyweights. each lesson is a single move to a marked square, with the piece's legal destinations dotted. the positions in [`src/eirchess/lessons.js`](src/eirchess/lessons.js) are checked against the real engine by `tests/eirchess/learn.test.js`, so the dots can never disagree with the game. progress is saved as `eireEirchessLearn`. `/eirchess?learn=ninja` jumps straight to one lesson.

**player panels.** each side gets a plate above the board, in hotseat, practice and online alike: the side's name and who is playing it, a presence dot in a room, a **check** flag when that king is in check, and the clock on the plate of the player whose turn it is. under the name sits the haul — every piece that side has taken, most valuable piece first, and the points they lead by — so material balance is readable at a glance instead of counted by hand. the plates are read off the move list in [`src/eirchess/panels.js`](src/eirchess/panels.js) rather than by comparing the board to the starting lineup, because a promotion empties a pawn slot and fills a queen slot without anybody having captured anything; a game being reviewed shows the material as it stood at the move on screen, not as it ended. [`src/eirchess/PlayerPlate.vue`](src/eirchess/PlayerPlate.vue) draws one plate and is used twice. `tests/eirchess/panels.test.js` pins the captures, the en passant case, the promotion case and the review rewind.

**on a phone.** the board comes first. a status strip sits on top with the turn, the online clocks, the material lead and the move steppers; under that strip are the same two player plates on one line each, then the board, then a tray with undo, flip, rules, learn, draw, and resign, and under that a single sideways-scrolling row of moves, so the history never pushes the board away. the plate strip has its own row and the board frame budgets for it, so it costs the board nothing: in portrait the board is capped by the width. the page itself does not scroll — only the panel under the board does — and the board claims `touch-action: none`, so a drag can never turn into a page scroll or a pull-to-refresh mid-move. held sideways the board is capped by the height instead, so the plate strip is dropped, the material lead moves into the bar above, the panel folds into a bottom sheet behind the *menu* button, the tray moves beside the board to keep its full height, and the full plates stay one tap away in that sheet. `tests/eirchess/mobile.test.js` pins the parts of that contract a unit test can see.

**multiplayer.** `/eirchess` → new game → play online. one player hosts and gets a five-letter room code; the other joins with the code, the invite link (`/eirchess?room=code`), or by picking the room out of the open-challenge list.

**clocks and increments.** a time control is a base and an increment, written `5|2` for five minutes each with two seconds added to your clock every move. the setup box offers **no clock**, **bullet 1|0**, **blitz 5|2**, **rapid 15|10**, and **custom**, which takes any base up to 90 minutes and any increment up to 60 seconds, and says in words what the pair means before the game starts. the control is one spec string, so a room, a challenge in the open list, a saved game and the address bar all describe it the same way, and an old preset id (`blitz`) still reads as the control it stood for (`5|0`). the same clock is offered for hotseat and practice games, not only online ones: a local game keeps one snapshot of both clocks per ply, so undo takes the ply's time back with it and a review shows the clocks as they stood at the move on screen, and running out of time ends the game where it happens instead of on the next click. under ten seconds a clock reads in tenths (`0:09.4`), and the plate on the side to move goes red under twenty. `src/eirchess/clock.js` is the local clock, `tests/eirchess/clock.test.js` its contract.

in a room the mover stops their own clock, is given their increment, and reports both remainders; the other side credits the time the message spent in transit back to the side now to move, capped at 2.5 seconds so a slow or dishonest peer cannot mint time either. every move earns the increment, the first one included. `tests/eirchess/room.test.js` pins the spec parsing, the labels and the increment arithmetic, and `tests/eirchess/timeControls.test.js` the setup box.

each seat shows a presence dot, so you can tell a slow opponent from a disconnected one. draws are by agreement, as the rulebook says: offer one and the other side accepts or declines. when the game ends either side can offer a rematch — colours swap, and the other side has to accept. a **spectator link** (`/eirchess?room=code&watch=1`) opens the same board read-only and is never handed a free seat, and the players are told how many people are watching. there is a small room chat that watchers can use too.

**premoves and dragging.** while your opponent is thinking, click one of your pieces and then the square you want it to go to; the pair is drawn hollow and dashed so a planned move never looks like one that already happened, and the tray grows a button that cancels it. nothing is validated when the premove is queued, because the position it will be played from does not exist yet — it is checked against the position that actually arrives, and dropped if the reply made it illegal. [`src/eirchess/premove.js`](src/eirchess/premove.js) holds those rules, and `tests/eirchess/premove.test.js` plays real moves on the real board to check the invalidated cases. the board also takes a drag: pick a piece up and drop it where it goes, on a mouse or a finger. both gestures coexist, so a tap is a tap and a drag is a drag — a drag that ends where it began is left to the click handler, and the synthetic click the browser sends after a drop is swallowed so the move never plays twice. `tests/eirchess/boardInput.test.js` pins that contract.

the two browsers talk over a public MQTT broker in `src/shared/mqtt.js` — there is no server of mine in the middle, so it works on a static host. `src/eirchess/room.js` is the wire protocol: every move is broadcast as an event and both sides rebuild the position by replaying the log, so the engine is the referee and a corrupt move truncates the log rather than desyncing the board. the host owns the seat table and answers any `ask` with a full snapshot, which is how a player who dropped catches up. anything off the wire is untrusted and field-checked before use. rooms are public: the code is the only secret, so anyone holding it can walk in or watch.

**image pieces (beta).** off by default: the board draws every piece with svg unless you press *image pieces (beta)* in the actions bar, and the choice is remembered in `eireEirchessImages`. when it is on, each piece looks for a picture of its own in [`public/eirchess/pieces/`](public/eirchess/pieces/README.md), named one side letter plus the lowercased piece id — `wking.png`, `bpawn.jpg`, `bfakehorse.jpeg` — where `w` is white and `b` is black. **the extension is free**: `png`, `jpg`, `jpeg` and `webp` are all tried in that order, so a folder that mixes them works. any piece without a file keeps its drawn svg, and a line under the board names exactly which pieces are still drawn. use pngs with a transparent background, because a jpg's background fills the whole cell. the toggle is view-only: it changes nothing in a game, a room, or a saved position.

**recent games.** every finished hotseat, practice and online game you played is written to a local library in `eireEirchessGames`, under *recent games* in the panel or the tray. a saved game keeps the day, the mode, both names, the time control, the result and the whole move log, so the list can be filtered by who played and by how it ended, and any game can be reopened and stepped through move by move. a replay is a copy rebuilt from the stored log by the same engine, so stepping through an old game can never change it, and the list says so. each game can be copied as a move log or saved as a `.txt` file, and deleting one game or clearing the whole library both take two taps. the library is in `src/eirchess/history.js` (records, storage, replay, filtering) and `src/eirchess/History.vue` (the overlay), and `tests/eirchess/history.test.js` holds the storage, replay and filtering contract.

## KHT

`/kht`. a 370-entry bracket. anyone can watch. i sign in with a supabase magic link and edit names and scores, and it saves as one JSON blob in `kht_bracket`. odd rounds give the last entry a bye.

## tier list

`/tiers`. drag country flags from S to F (or tap a flag, then a row). it stays in your browser. copy link saves the list once in supabase (`src/flags/supabase.sql`, table `tier_lists`) and copies a short link like `/tiers/s/abcd2345`; the plain `#t.` hash and the PNG download plus import stay as offline fallbacks.

## lingo

`/lingo`. a lingojam-style translator for a language you make yourself. the list is 500 basic english words: people, little words, numbers, time, qualities, verbs, and things. type your word next to each one.

`goes`, `went`, and `going` follow `go`, and `am` / `is` / `are` follow `be`, until you add a phrase that says otherwise. plurals follow the noun (`cats` follows `cat`). a dash leaves a word out. contractions such as `don't` and `it's` expand first.

phrases are extra swaps and they win over the word list. the longer phrase wins. english to yours, and yours back to english. if two words share a translation, the way back uses the earlier word in the list.

it stays in this browser as `eireLingo`. download it as json and import it later. "fill the blanks" invents a placeholder for anything you have not named, and leaves the ones you wrote.

dum languag is the featured language on that page. loading it asks first if the browser already has one. the words and sentences are [`src/dum/dum-languag.lingo.json`](src/dum/dum-languag.lingo.json).

## dum languag

`/dum`. a course for that language. eighteen units, five hearts. you choose, type, match, or tap. a miss shows the answer. running out of hearts ends the lesson without saving it. the streak is the local day you finish a lesson, saved as `eireDum`. english word order stays, endings such as going still use the root gloss, `q'` marks a possessive, question words start with `?`, and a noun starts with a capital. the sentence unit has a third lesson. the units after the extra words teach the newer words.

## jPol

a values quiz in the style of 12axes. ninety-six blunt statements, twelve independent axes in four groups, and five-point answers with no right ones. each statement is weighted 2 to 4, so a hard claim like "taxation is theft" moves an axis further than a mild one, and a skipped statement pulls its axis toward the middle instead of inflating it.

the axes: government (federal/unitary, democracy/autocracy, freedom/security), diplomacy (internationalist/nationalist, pacifist/militarist, assimilationist/multiculturalist), economy (equality/markets, planned/laissez-faire, protectionist/globalist), and society (secular/religious, progressive/traditional, accelerationist/bioconservative). each axis is asked both ways with the same total weight, so agreeing with everything lands you in the middle rather than at an edge.

full is 96 statements, eight per axis. express is half of them, four per axis, two per side. you get a percentage and a strength label per axis, a 2-axis compass as the summary glyph, and a note if you answered mostly neutral or mostly extreme. download a PNG, copy a result link, keep old runs on this device, or paste a friend's code onto the same compass.

statement text lives in `src/jpol/jpol.js` in english. a locale may override any statement at `jpol.q.<id>`; none do yet, so german, russian, and slovak show english statements with translated chrome and axis labels.

result codes carry a version byte, so links from the old six-axis quiz decode to nothing instead of a wrong chart. old saved runs are dropped on load for the same reason.

## jWorld

a private earth on leaflet. you sign in with a display name and password. registering and resetting a password need the world's invite code.

once you're in, you can:

- draw a country, or snap to a real-world outline and fix the coast by hand
- add territories, merge them, and redraw borders
- place a capital
- fill in a country page (names, motto, lore, government, flag, and the rest of `src/jworld/countryFields.js`)
- hand the country to someone else
- search and filter the list, and open a country at `/jworld/c/:id`

admins can edit anyone's country. the map polls for other people's changes. it shares the supabase project with the leaderboards, with its own tables.

## languages

the language menu is in the header and remembers your pick.

real ones:

- english (`eng`)
- german (`deu`), jPol included
- russian (`rus`), jPol included
- klingon (`kgn`), roughly, enough to get around
- slovak ('slk')

everything else is english through a filter: drunk, pirate, uwu, serious, vulgar, brainrot, Jenglish, IPA, emoji, toki-pona-ish, and shortened words. those are jokes.

## stack

- vue 3, vue router, vite
- leaflet and leaflet-draw for jWorld, topojson-client for the snapping
- supabase for scores, the KHT bracket, and jWorld
- a public MQTT broker for HeXO together games
- github pages, with a `404.html` that sends unknown paths back into the app

after a deploy, a tab that asks for an old chunk reloads once and keeps your page.

## running it

node 22 (that's what the deploy uses).

```bash
git clone https://github.com/eireq/eireq.github.io.git
cd eireq.github.io
npm install
npm run dev
```

should be on http://localhost:5173

```bash
npm run build
npm run preview
```

tests live in `tests/` and use node's built-in test runner. Use Node.js 20.10 or
newer; the test imports use JSON import attributes:

```bash
npm test
```

### .env

copy `.env.example` to `.env` if you want leaderboards, KHT editing, or jWorld:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_KHT_REDIRECT_URL=https://eireq.github.io/kht
```

`VITE_KHT_OWNER_ID` is the supabase auth user id that can edit the bracket. set it for production builds.

vite puts every `VITE_*` value into the bundle, so only use the anon key, with RLS on. never put a service-role key in here.

with an empty `.env` the site still runs. leaderboards, KHT saving, and jWorld just won't work.

### database

run these in the supabase SQL editor:

| what | script |
| --- | --- |
| lane runner and flag quiz scores | `src/racing/supabase.sql` |
| kerf and roof run scores | `src/run/supabase.sql` |
| KHT bracket | `src/kht/supabase.sql` |
| jWorld | `src/jworld/supabase.sql`, then `src/jworld/supabase_improve.sql` |

the flag quiz leaderboard reads `flag_quiz_best` from the racing script. if your tables are from an older run, run the function at the bottom of that script again. until you do, the page sorts the latest 1,000 rows itself.

after the jWorld base script:

```sql
update public.jworld_world set invite_code = 'your-secret' where id = 1;
```

the other `src/jworld/supabase_*.sql` files are later upgrades (accounts, capitals, transfers, admin, flags, passwords). read the comment at the top before running one.

KHT policies need the owner's auth user id in place of the placeholder UUID. in supabase authentication, allow these redirect urls:

- `https://eireq.github.io/kht`
- `http://localhost:5173/kht`

magic links go back to wherever they were requested. one sent from localhost only works while that dev server is running.

## deploy

`.github/workflows/deploy.yml` builds every push to `zapadoslavia` and puts `dist` on github pages. it needs these repo secrets:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_KHT_OWNER_ID`

## where things are

every site is a folder under `src/`, named after it, holding everything that site owns:
its page, its logic, its data, and its styles. tests mirror the same folders.

```
src/
  App.vue                 header, page, footer
  i18n.js                 languages and the joke filters
  markdown.js             the markdown + table renderer the docs pages share
  locales/                german, russian, klingon, slovak
  router/index.js         every route, one line per page
  siteNav.js              what the header shows

  home/                   the landing page, its today strip, chaotic destinations
  views/                  the site's own pages: about, art, contact, games, tools, misc
  components/             header and footer, plus the card list the games and tools pages share
  shared/                 used by many sites:
    profile.js              the name every game uses
    shareCard.js            copy-as-image
    flagImageCache.js       preloaded flag images
    flagQuizRanks.js        ranking a quiz board
    fullscreen.js, FullscreenButton.vue, clock.js
    gameDb.js, db.js, config.js   the shared leaderboard client
    entryIndex.js           sorting and searching the games and tools cards

  flags/                  the flag corpus and every page built on it
    master_flags.json       every flag record
    flag_index.json         the slim copy for the database list
    flags.js                the accessor: load, filter, answers, colors
    database, weeks, detail, compare, tier list, random country
  eirchess/               the board, pieces, logic, rulebook, game library
  hexo/ connect/ go/ otrio/ hexchess/     one folder per board game
  onion/ run/ racing/ awf/               one folder per arcade or action game
                          run/ is kerf + roof run, which share a board
  flagquiz/               the flag quiz (and its devtools guard)
  dailyflag/              daily flag
  pi/ lingo/ dum/ periodic/ jpol/ kht/ saves/ whatsnew/
  jworld/                 map, borders, country fields, supabase
  pumpernickel/           studio, the .eire package format, the spec page

public/                   served at the site root, one folder per site:
  eirchess/                 the rulebook .md and .pdf
  pumpernickel/             untitled-document.eire
  racing/                   optional lane runner music
  data/                     jWorld's geojson outlines
  icons/                     the pwa icons
```

`public/` paths are real urls, so `/eirchess/eirchess_master_rulebook_v2_1.pdf` and
`/pumpernickel/untitled-document.eire` keep working. the folder layout under `src/` is
independent of the routes, so moving a site between folders never changes its url.

## contact

- email: eireball@proton.me
- github: https://github.com/eireq
- discord: https://dsc.gg/pissedoff
- youtube: https://www.youtube.com/@eireq

© 2026 eire

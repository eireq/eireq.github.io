// Hand-written visitor changelog. Dates are the day the page showed up,
// or the release day when an existing page gained something new.
export const whatsNew = [
  {
    date: "2027-01-01",
    items: [
      {
        label: "home",
        to: "/",
        text: "a domain of my own. the site lives at eire.sk now instead of a github pages url and a borrowed subdomain. nothing on any page had to move — every path, every share link, every saved score is where it was — but the addresses written into the pages themselves did have to change: the canonical link, the sitemap, the share text the daily games copy to your clipboard, and the footer on a downloaded tier list all said the old host, which is the sort of thing that splits one site into two in a search engine's eyes. the old subdomain still answers and forwards here, so an old link keeps working.",
      },
    ],
  },
  {
    date: "2026-12-31",
    items: [
      {
        label: "home",
        to: "/",
        text: "on this day in flags. the flag corpus has carried an adoption date and an abolition date on most of its rows all along, so the homepage now reads them back: what was adopted and what was abolished on today's date, oldest first, each one a link. two things about that data had to be handled first. rows repeat by name, so one flag could appear four times on the same day and now appears once. and 1,159 of the dated rows sit on 1 january — against a median of three for any other day, spread evenly across every century — because the source used the first of january when it knew the year but not the day, so that date is left out and the card walks forward to the next day that actually has history instead of serving an invented anniversary.",
      },
      {
        label: "home",
        to: "/",
        text: "what is in here, counted. 1,755 flags, 16 games, 15 tools, 16 languages, 21 modes — worked out from the lists the site already keeps rather than typed into a heading, so the numbers cannot go stale when the corpus grows. the counts are held to the real ones by tests: adding a game to /games without counting it fails the suite.",
      },
      {
        label: "home",
        to: "/",
        text: "a visitor counter you can actually see. the homepage has a proper widget now: the total sits in its own digit boxes like a mechanical counter, with today's count underneath. it is read from goatcounter's public total, which sets no cookies and keeps no identifiers, so the dashboard still shows referrers, countries and which pages people open. two things it does honestly: the number runs low because adblockers hide about a third of visits, and if the request fails the box says so rather than sitting there full of dots.",
      },
      {
        label: "about me",
        to: "/me",
        text: "the tldr was wrong. it said there was no analytics on the site, which stopped being true the moment a counter went in. it now says no ads, no trackers, no cookies, and one small counter that cannot tell who you are — the same promise, told honestly.",
      },
    ],
  },
  {
    date: "2026-12-29",
    items: [
      {
        label: "compare flags",
        to: "/compare",
        text: "a score that says why. the number was already there and unexplained; now it is broken into six parts — category, design words, proportions, adoption dates, shared words in the name, and shared colours — each with the points it earned, the most it could earn, and the facts behind them, so a cross matching a cross is visible instead of hidden in a total. a palette overlay sets the two sets of colours side by side and pairs up the ones that read as the same, with each flag's own colours listed separately.",
      },
      {
        label: "compare flags",
        to: "/compare",
        text: "find me something similar. one click on either card fills the other slot with whatever the scorer thinks is closest, and says so underneath. click again and it walks on down the ranking instead of reloading the same flag, never lands on the flag already on screen, and starts over once it runs out. the pair lives in the url, so a comparison can be sent to someone else and opens the same way.",
      },
      {
        label: "lingo",
        to: "/lingo",
        text: "three languages you can open and read straight away. solenne is soft and open with verbs in -ar, kharzh is hard and clipped with verbs in -kh, and tamira is even and syllabic with verbs in -mi. each is built from its own sound system rather than invented word by word, so all five hundred words obey the same rules and the same word never means two things. open one, translate with it, then rename it and rewrite any word you like.",
      },
      {
        label: "lingo",
        to: "/lingo",
        text: "a share link, so a language can leave this browser. make a link saves it once and hands back a short code like eire.sk/lingo/s/abcd2345, which opens the same words and phrases on another device with no account. a code read off a screen survives being typed — there is no l, o, 0 or 1 in it. if saving fails you still get a link, with the whole language carried in it instead.",
      },
      {
        label: "random country",
        to: "/rc",
        text: "show me a weird one, and a way to keep it. the button is biased toward the ninety-two countries whose flags are genuinely odd — nepal's two triangles, mozambique's rifle, bhutan's dragon — and each one arrives with the reason written under it. add to tier list drops whatever is on screen straight into your saved list, so you never have to go and find it again by hand.",
      },
      {
        label: "cold war ii",
        to: "/coldwar",
        text: "a map that is actually live now. the half-hourly snapshot was being written and then never published — the job committed it with the same token that github refuses to start a workflow from, so the site kept serving yesterday's file until an unrelated change happened to follow it. the deploy now listens for the snapshot itself. the scheduler behind it moved too: github's cron fired about once a day instead of every thirty minutes, so a cloudflare worker calls the run on the half hour instead, and the page reads eight more wires live through the same worker — the guardian, yonhap, the diplomat, un news, defense one, 19fortyfive, task & purpose and le monde. eighteen feeds now arrive in the browser directly rather than only through the file.",
      },
      {
        label: "lingo",
        to: "/lingo",
        text: "take your language somewhere else. next to the download there are now a csv, an anki file, and a separate csv of your phrases. they carry only the words you actually named, paired with the english each one replaces, because the .lingo.json file keeps all five hundred slots including the four hundred you left alone and never says which english word a slot stands for — no use to a flashcard deck. anki gets tab-separated text with no header row, since a header would become a card. a word you deliberately left empty stays an empty cell instead of vanishing.",
      },
    ],
  },
  {
    date: "2026-12-28",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "move numbers that count moves, not half-moves. the list now reads like a score sheet — 1. e4 e5 on one line, 2. Nf3 Nf6 on the next — instead of giving white's move and black's reply a number each, so the panel, the phone strip, a saved game's replay and the copy-pgn text all number the same way. a game's length is counted in moves too, so the result card says after 16 moves where it used to say after 31. clicking a move still steps to that exact position.",
      },
      {
        label: "hex chess",
        to: "/games/hexchess",
        text: "a board to try things on, and a way to keep the game. analyse opens a line of its own from the move on screen — play anything, undo back to where you branched, and step away freely, because the real game never moves while you do; a strip says how deep the line is and back to the game puts the board where it was. copy pgn writes the whole game out with its tags and the Gliński variant named, ready to paste into anything that reads pgn.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "the same two things. analyse branches a line off any move in the list, and a variation plays and undoes without touching the game, with the plate and material read off the line you are looking at. copy pgn exports the game with both names, the result, and the variant, from the panel or straight off the result card.",
      },
      {
        label: "otrio",
        to: "/games/otrio",
        text: "a share link, so two phones can play. make a link opens a five-letter room and the invite copies a url that puts the other person on player 2; typing a code in works too, and a link without a seat watches instead. every move, undo, and new game goes across, the turn is locked to whoever holds it, and the board is remembered on the device so a reload shows it before the broker answers. a late joiner sees the position that already exists rather than an empty board.",
      },
      {
        label: "kerf",
        to: "/games/kerf",
        text: "scores that wait for the connection. a run finished offline is written down on the device instead of being thrown away, and the result screen says plainly whether the score is on the board, still waiting, or was refused — no run ever pretends it landed. the queue survives a reload, a closed tab, and a restart, goes up in the order the runs were played as soon as you are online again, and a resend cannot turn one run into two rows. anything left waiting shows on the menu with a send now button, and a run older than a week is dropped rather than posted to a board it no longer belongs on.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "clocks with increments, and a clock for every game. a time control is now a base and an increment — 5|2 is five minutes each with two seconds added to your clock every move — and the setup box offers bullet, blitz, rapid, no clock, or a custom pair of your own, up to 90 minutes and a 60-second increment, with a line saying what the pair means before you start. the same choice is offered for two-player and practice games, not only rooms: a local game clocks both sides, undoing a move gives its time back, a review shows the clocks as they stood at the move on screen, and running out of time ends the game there instead of on the next click. under ten seconds a clock counts down in tenths, and the plate of the player to move turns red under twenty.",
      },
      {
        label: "tier list",
        to: "/tiers",
        text: "a share link you can actually send. the copy link button now saves the list once and gives you a short link like eire.sk/tiers/s/abcd2345, so a list of every country fits in a discord message instead of turning into a wall of text. opening it shows the list straight away and never asks for a png. the image download and its import still work as backups, and if the site cannot save a link you get the old long one instead of nothing.",
      },
      {
        label: "cold war ii",
        to: "/coldwar",
        text: "a live map of the current standoff. blocs shaded from nato to the axis, sixteen flashpoints with a watchlist each, bases, chokepoints, and an economic layer for chips, energy, and minerals. the headlines are real: a scheduled action now pulls gdelt and thirty-four wire feeds into a small json file every half hour instead of every three, and the page also reads six feeds that allow it directly, so the top of the list is usually minutes old. click a country for a hand-written dossier. a short stance quiz recolours the map and changes how rude the narrator is.",
      },
      {
        label: "cold war ii",
        to: "/coldwar",
        text: "a feed that admits when it is out of date. sources are now checked for freshness instead of just for answering, after one wire spent a day serving january 2025 stories without anything noticing; nothing older than four days gets in, and a feed with nothing current is reported as stale rather than padding the list. rolling \"live updates\" entries are dropped too, since they are the ticker for a story rather than the story. one event can no longer take the page either: the us strikes on cuba filled more than half the list and pushed the war in ukraine off it, so a single flashpoint is now capped at about a fifth of the headlines. the threat meter reads how bad the week is rather than how many sources are wired up, so it no longer sits at critical just because more feeds were added.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "premoves. while your opponent is thinking, click one of your pieces and then the square you want it to go to, and it plays the moment their move lands. if their move makes it illegal the premove is dropped instead of played, and a button in the tray cancels it. queued squares are drawn hollow and dashed so a planned move never looks like one that already happened.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "drag to move. pick a piece up and drop it where it goes, on a mouse or a finger; the piece lifts while you drag it. clicking still works exactly as before, so a tap is a tap and a drag is a drag.",
      },
      {
        label: "hexo",
        to: "/games/hexo",
        text: "three bot strengths, and an opening book. practice now asks how hard the bot should be: easy takes a win when it sees one but otherwise plays near the middle, medium wins when it can and blocks when it must, and hard looks a stone ahead and rarely misses a block. the first stones of every game come from a small fixed book, so the start is something you can learn instead of a different scramble each time. the choice is remembered.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "player panels. each side now has a plate that says who is playing, whether they are connected, and whether they are in check, with the clock on the plate of the player whose turn it is. under the name sits the haul: every piece that side has taken, most valuable first, and the points they lead by. a game being reviewed shows the material as it stood at the move on screen, not as it ended, and on a phone the same two plates sit on one line each just above the board.",
      },
      {
        label: "flag of the week",
        to: "/flagdb/weeks",
        text: "the archive looks like an archive now. this week's flag is large at the top, and every past week gets its own entry with the dates it ran, a longer write-up on why it got the week, and a compare button that opens the comparison page with that week and the week before already filled in.",
      },
      {
        label: "go",
        to: "/games/go",
        text: "a bot to play against. pick opponent → bot and it takes white: it never fills its own eyes, takes stones you leave loose, and passes once the only moves left are its own eyes. it is weak on purpose, so a first game on 9×9 is winnable, and undo steps back over its reply as well as yours.",
      },
      {
        label: "go",
        to: "/games/go",
        text: "scoring help. when you both pass, the groups that look dead come up crossed with a ?, and one line explains the count: black's stones plus its empty points, white's stones plus its empty points plus 7.5 komi. mark them in one tap, change any group yourself, or hide the help. the groups it points at are the ones walled in with at most one eye, so it stays quiet when the position is still open.",
      },
      {
        label: "flag quiz",
        to: "/games/flagquiz",
        text: "pick where in the world. europe, africa, asia, north america, south america, or oceania narrows whichever mode you chose, and the count next to each region says how many flags are left in it. countries, territories, subdivisions, and historical states are all placed on a map, so \"europe, territories\" is a real quiz now.",
      },
      {
        label: "flag quiz",
        to: "/games/flagquiz",
        text: "a clock, if you want one. one to ten minutes, and the run ends when the clock does — the last second still counts. a timed run goes on its own leaderboard, so a clock never competes with a relaxed run, and the board is picked with the same mode buttons.",
      },
      {
        label: "flag quiz",
        to: "/games/flagquiz",
        text: "skip the ones you already know. every flag you get right is remembered for the week, and a run can draw only from the flags you have not got right yet. the form tells you how many that is, and it resets on its own when the week turns over.",
      },
    ],
  },
  {
    date: "2026-12-28",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "a proper ending. when a game finishes, a result card names the winner, the reason (checkmate, immobilization, resignation, flag fall, a draw rule, or agreement) and the score, and puts the next steps on it: rematch in a room, start a new game, review the moves, or copy the whole game as text to paste somewhere. review steps through the finished game without touching it, and a dismissed card comes back from the result button under the board. spectators see the same card, without the rematch.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "recent games. every finished game you play — two players on one board, the practice rival, or a room — is kept in this browser, with the date, both names, the clock, the result and every move. filter the list by who played or by how it ended, then reopen any game and step through it move by move. a replay is a copy, so it can never change the game you saved. copy the move log, save a game as a text file, or delete one game or the whole library, each behind a second confirming tap.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "draws, properly. agree a draw in any game, or claim one when the same position has stood on the board three times. the fifty-move rule (a hundred plies with no capture and no pawn move), fivefold repetition and bare kings all end the game on their own, and a flag fall with only kings left is a draw rather than a loss. the board warns you when the fifty-move count gets close, and the rulebook's draw section now says all of it.",
      },
      {
        label: "connect",
        to: "/games/connect",
        text: "star and *star stop feeling like the unfinished half. the rules panel now has worked positions with a small board drawn from the real data, so a corner stone, a flat run, a slanted run, and two split groups each show exactly why they score what they score. the border cells are shaded on the board, and when a game ends a panel breaks the score down group by group, or into owned edges, corners, stars, and the star penalty.",
      },
      {
        label: "connect",
        to: "/games/connect/rules",
        text: "a permanent rules page: all seven games in full on one page, with a jump list, the worked positions, and a link back into each game. the rules button and the game panel both lead there.",
      },
    ],
  },
  {
    date: "2026-12-28",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "play it on a phone. the board fills the screen, a thumb tray under it carries undo, flip, rules, learn, draw, and resign, and one sideways row of moves keeps the history within reach. a drag never scrolls the page, and held sideways the panel folds into a menu sheet so the board keeps its full height.",
      },
    ],
  },
  {
    date: "2026-12-21",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "play online. host a room, share the five-letter code or the invite link, and pick the open challenge out of a list. bullet, blitz, rapid, or no clock at all. presence dots show who is still connected, draws are by agreement, a rematch swaps colours, and there is a spectator link plus a small room chat.",
      },
    ],
  },
  {
    date: "2026-12-21",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "learn the pieces: eighteen click-along lessons, one per piece, that show exactly where each one may go. the board is generated by the real rules engine, so the dots are never a guess.",
      },
      {
        label: "eirchess",
        to: "/eirchess",
        text: "v1.9 puts two knights back on the vanguard rank and hands the one-square diagonal step to the cicada, so each side now starts with thirty pieces. the rulebook and its pdf are v1.9.",
      },
    ],
  },
  {
    date: "2026-12-21",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "twelve fairy pieces got new names and new art for v1.7: the tax collector, andrés “n”, sumo guy, leo xiv, traffic warden, ninja, klezmer guy, frog, cicada, fake horse, duplantis, crab, and shorty. the rulebook and the board format are v1.5 now.",
      },
    ],
  },
  {
    date: "2026-12-20",
    items: [
      {
        label: "eirchess",
        to: "/eirchess",
        text: "the master rulebook is v1.6 now, and the game follows it: C-K and C-Q castling, immobilization victory marked ‡, and frozen pieces that stop working as hopper hurdles.",
      },
      {
        label: "gravity",
        to: "/tools/gravity",
        text: "drop boxes, triangles, hexagons, and circles, drag them around, and turn gravity in any direction.",
      },
    ],
  },
  {
    date: "2026-12-16",
    items: [
      {
        label: "jPol",
        to: "/jpol",
        text: "rebuilt on twelve axes in four groups, with 96 blunt statements and a weight behind each one.",
      },
      {
        label: "closest (emoji)",
        to: "/games/closest",
        text: "guess the secret emoji. every guess is scored by how close it sits to the answer.",
      },
      {
        label: "hexle",
        to: "/games/hexle",
        text: "wordle, except you guess a four-digit hexadecimal number. one shared number a day.",
      },
    ],
  },
  {
    date: "2026-12-15",
    items: [
      {
        label: "games and tools",
        to: "/games",
        text: "search the list and sort it by group, name a to z, or name z to a.",
      },
    ],
  },
  {
    date: "2026-12-14",
    items: [
      {
        label: "pumpernickel studio",
        to: "/pumpernickel",
        text: "a browser editor for .eire files. text, pictures, sound, and video, saved as one file.",
      },
    ],
  },
  {
    date: "2026-12-01",
    items: [
      {
        label: "your saves",
        to: "/saves",
        text: "one name for every game, and a file of the progress this browser keeps.",
      },
      {
        label: "daily pi",
        to: "/tools/pi",
        text: "a calendar of recent days. one miss pauses the streak instead of wiping it.",
      },
      {
        label: "periodic table",
        to: "/tools/periodic",
        text: "elements through 200. search them, filter by group, and read the details.",
      },
      {
        label: "kerf",
        to: "/games/kerf",
        text: "cave flyer is kerf now, and it keeps achievements.",
      },
      {
        label: "roof run",
        to: "/games/roof",
        text: "short mode: smaller roofs, wider gaps, its own leaderboard.",
      },
    ],
  },
  {
    date: "2026-11-26",
    items: [
      {
        label: "onion",
        to: "/games/onion",
        text: "type onion for 15 seconds. one shared daily run, or practice whenever.",
      },
    ],
  },
  {
    date: "2026-11-20",
    items: [
      {
        label: "roof run",
        to: "/games/roof",
        text: "sprint across rooftops and jump the gaps.",
      },
      {
        label: "kerf",
        to: "/games/kerf",
        text: "hold to climb, let go to drop. this was still called cave flyer.",
      },
    ],
  },
  {
    date: "2026-11-16",
    items: [
      {
        label: "dum languag",
        to: "/dum",
        text: "lessons for a made-up language. hearts, streaks, and five hundred words.",
      },
      {
        label: "lingo",
        to: "/lingo",
        text: "name five hundred words and translate with them.",
      },
    ],
  },
  {
    date: "2026-11-01",
    items: [
      {
        label: "country tier list",
        to: "/tiers",
        text: "drop in a png of a tier list instead of rebuilding every row.",
      },
    ],
  },
  {
    date: "2026-10-29",
    items: [
      {
        label: "country tier list",
        to: "/tiers",
        text: "rank country flags from S to F. drag, share, or download.",
      },
    ],
  },
  {
    date: "2026-10-27",
    items: [
      {
        label: "connect",
        to: "/games/connect",
        text: "bluD!NG, Hex, TwixT, and the other games where you join the edges.",
      },
    ],
  },
  {
    date: "2026-10-06",
    items: [
      {
        label: "daily flag",
        to: "/games/daily",
        text: "one flag from the database, shared for the utc day.",
      },
      {
        label: "compare flags",
        to: "/compare",
        text: "two flags, their colors and ratios, and a similarity score.",
      },
    ],
  },
];

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export function formatWhatsNewDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

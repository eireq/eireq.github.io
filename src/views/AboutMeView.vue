<template>
  <main class="about-me">
    <div class="about-layout">
      <nav v-if="sections.length" class="about-toc" :aria-label="t('about.toc')">
        <p class="toc-title">{{ t("about.toc") }}</p>
        <ul>
          <li v-for="section in sections" :key="section.id">
            <a :href="`#${section.id}`">{{ t(section.key) }}</a>
          </li>
        </ul>
      </nav>

      <section class="hero">
        <div class="hero-top">
          <div class="hero-copy">
            <h1>{{ t("about.title") }}</h1>
            <p class="hero-status">
              <span v-if="localTime" class="status-time">
                {{ t("about.localTime") }} <strong>{{ localTime }}</strong>
              </span>
              <span class="status-presence">
                <span class="dot" :class="`dot--${presence.status}`" aria-hidden="true"></span>
                {{
                  presence.online
                    ? t("about.presenceOnline")
                    : t("about.presenceOffline")
                }}
              </span>
            </p>
          </div>

          <figure class="hero-avatar">
            <!-- the discord avatar when the relay answers, otherwise the
                 github picture, otherwise the drawn flag: three fallbacks so
                 the corner is never empty and never a broken image -->
            <img
              v-if="avatarSrc"
              :src="avatarSrc"
              :alt="presence.name || t('about.avatarAlt')"
              width="160"
              height="160"
              loading="lazy"
              decoding="async"
            />
            <img
              v-else
              class="avatar-github"
              :src="githubAvatar"
              :alt="t('about.avatarAlt')"
              width="160"
              height="160"
              loading="lazy"
              decoding="async"
              @error="githubAvatarFailed = true"
            />
            <svg
              v-if="!avatarSrc && githubAvatarFailed"
              class="avatar-flag"
              viewBox="0 0 100 100"
              role="img"
              :aria-label="t('about.avatarFlagAlt')"
            >
              <defs>
                <clipPath id="eire-flag-frame">
                  <rect x="6" y="12" width="88" height="76" rx="3" />
                </clipPath>
              </defs>
              <g clip-path="url(#eire-flag-frame)">
                <rect x="6" y="12" width="88" height="25.34" fill="#ffffff" />
                <rect x="6" y="37.34" width="88" height="25.33" fill="#0b4ea2" />
                <rect x="6" y="62.67" width="88" height="25.33" fill="#ee1c25" />
                <!-- red shield, white double cross on three blue hills: the
                     part that separates slovakia from the other tricolours -->
                <path
                  d="M 22 30 h 22 v 20 q 0 13 -11 17 q -11 -4 -11 -17 z"
                  fill="#ee1c25"
                  stroke="#fff"
                  stroke-width="1.6"
                />
                <path
                  d="M 30.4 34.5 h 3.4 v 22 h -3.4 z M 25.6 40.6 h 13 v 3.2 h -13 z M 27 46.8 h 10.2 v 2.8 h -10.2 z"
                  fill="#fff"
                />
                <path
                  d="M 22 64 q 11 -7 22 0 q -11 9 -22 0 z"
                  fill="#0b4ea2"
                />
              </g>
              <rect
                x="6"
                y="12"
                width="88"
                height="76"
                rx="3"
                fill="none"
                stroke="#2a2a2a"
                stroke-width="1.5"
              />
            </svg>
            <figcaption v-if="presence.activity" class="avatar-activity">
              <span class="activity-kind">{{ presence.activity.kind }}</span>
              <strong>{{ presence.activity.name }}</strong>
              <span v-if="presence.activity.detail">{{ presence.activity.detail }}</span>
            </figcaption>
          </figure>
        </div>

        <aside class="tldr">
          <h2>{{ t("about.tldr") }}</h2>
          <ul>
            <li>{{ t("about.tldrOne") }}</li>
            <li>{{ t("about.tldrTwo") }}</li>
            <li>{{ t("about.tldrThree") }}</li>
          </ul>
        </aside>

        <h2 id="who" data-toc>{{ t("about.who") }}</h2>
        <!-- a wall of the good ones behind the intro text: the page's own
             collection, used as the backdrop for the bit that explains why the
             collection exists -->
        <div class="flag-mosaic" aria-hidden="true">
          <span
            v-for="flag in mosaic"
            :key="flag.name"
            class="mosaic-cell"
            :style="{ backgroundImage: flag.image ? `url(${flag.image})` : 'none' }"
          ></span>
        </div>
        <p>{{ t("about.intro") }}</p>
        <p>{{ t("about.first") }}</p>
        <p>{{ t("about.names") }}</p>
        <p>{{ t("about.origin") }}</p>
        <p>{{ t("about.pronouns") }}</p>

        <h2 id="interests" data-toc>{{ t("about.interests") }}</h2>
        <p>{{ t("about.interestsText") }}</p>
        <p>{{ t("about.flagsText") }}</p>

        <h2 id="timeline" data-toc>{{ t("about.timeline") }}</h2>
        <p>{{ t("about.timelineText") }}</p>
        <ol class="timeline">
          <li
            v-for="entry in timeline"
            :key="entry.date"
            class="timeline-item"
            :class="`timeline-item--${entry.kind}`"
          >
            <span class="timeline-dot" aria-hidden="true"></span>
            <time class="timeline-date" :datetime="entry.date">{{
              formatMonth(entry.date)
            }}</time>
            <h3>{{ t(`about.${entry.title}`) }}</h3>
            <p>{{ t(`about.${entry.text}`) }}</p>
          </li>
        </ol>

        <h2 id="movies" data-toc>{{ t("about.movies") }}</h2>
        <p>{{ t("about.moviesText") }}</p>
        <p>{{ t("about.tvText") }}</p>

        <h2 id="music" data-toc>{{ t("about.music") }}</h2>
        <p>{{ t("about.musicText") }}</p>
        <p>{{ t("about.musicLikes") }}</p>
        <p>{{ t("about.jazz") }}</p>
        <div v-if="spotifyEmbed" class="music-embed">
          <iframe
            :src="spotifyEmbed"
            width="100%"
            height="352"
            frameborder="0"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            :title="t('about.music')"
          ></iframe>
        </div>
        <ul v-else class="music-links">
          <li v-for="artist in musicLinks" :key="artist.label">
            <a :href="spotifySearchUrl(artist.query)" target="_blank" rel="noreferrer">{{
              artist.label
            }}</a>
          </li>
        </ul>

        <h2 id="coding" data-toc>{{ t("about.coding") }}</h2>
        <p>{{ t("about.codingText") }}</p>
        <p>{{ t("about.projectsText") }}</p>

        <figure class="wide-shot">
          <img
            :src="wideShot"
            :alt="t('about.wideShotAlt')"
            width="1200"
            height="675"
            loading="lazy"
            decoding="async"
          />
          <figcaption>{{ t("about.wideShotCaption") }}</figcaption>
        </figure>

        <h3 class="subhead">{{ t("about.projects") }}</h3>
        <p class="hint">{{ t("about.projectsHint") }}</p>
        <div class="project-grid">
          <RouterLink
            v-for="card in projects"
            :key="card.path"
            class="project-card"
            :to="card.path"
          >
            <span class="project-shot" aria-hidden="true">
              <img
                v-if="card.shot"
                :src="card.shot"
                alt=""
                width="480"
                height="270"
                loading="lazy"
                decoding="async"
              />
              <span v-else class="project-shot-empty">{{ card.initial }}</span>
            </span>
            <h4>{{ t(card.label) }}</h4>
            <p>{{ t(card.text) }}</p>
          </RouterLink>
        </div>
        <p class="hint">
          {{ t("about.moreProjects") }}
          <a href="https://github.com/eireq" target="_blank" rel="noreferrer">github</a>.
        </p>

        <h3 class="subhead">{{ t("about.highlights") }}</h3>
        <p class="hint">{{ t("about.highlightsHint") }}</p>
        <div class="highlight-list">
          <article
            v-for="item in highlights"
            :key="item.path"
            class="highlight"
          >
            <RouterLink class="highlight-shot" :to="item.path">
              <img
                :src="item.shot"
                alt=""
                width="600"
                height="338"
                loading="lazy"
                decoding="async"
              />
            </RouterLink>
            <div class="highlight-copy">
              <p class="highlight-kicker">{{ t(`about.${item.kicker}`) }}</p>
              <h4>
                <RouterLink :to="item.path">{{ t(item.label) }}</RouterLink>
              </h4>
              <p>{{ t(`about.${item.text}`) }}</p>
            </div>
          </article>
        </div>

        <h3 class="subhead">{{ t("about.gallery") }}</h3>
        <p class="hint">{{ t("about.galleryHint") }}</p>
        <div class="shot-grid">
          <RouterLink
            v-for="shot in gallery"
            :key="shot.path"
            class="shot-card"
            :to="shot.path"
            :aria-label="`${t(shot.label)} — ${t('about.galleryOpen')}`"
          >
            <img
              :src="shot.src"
              alt=""
              width="400"
              height="225"
              loading="lazy"
              decoding="async"
            />
            <span>{{ t(shot.label) }}</span>
          </RouterLink>
        </div>
        <p class="hint">
          {{ t("about.galleryMore") }}
          <RouterLink to="/games">{{ t("nav.games") }}</RouterLink>,
          <RouterLink to="/tools">{{ t("nav.tools") }}</RouterLink>.
        </p>

        <h3 class="subhead">{{ t("about.stack") }}</h3>
        <p class="hint">{{ t("about.stackText") }}</p>
        <ul class="stack-list">
          <li v-for="item in stack" :key="item">{{ item }}</li>
        </ul>

        <h3 class="subhead">{{ t("about.statsTitle") }}</h3>
        <dl class="stats-grid">
          <div v-for="stat in stats" :key="stat.key" class="stat">
            <dt>{{ t(stat.key) }}</dt>
            <dd>{{ stat.value }}</dd>
          </div>
        </dl>

        <h2 id="currently" data-toc>{{ t("about.currently") }}</h2>
        <p>{{ t("about.currentlyText") }}</p>
        <p>{{ t("about.planning") }}</p>

        <h2 id="flags" data-toc>{{ t("about.favoriteFlags") }}</h2>
        <p>{{ t("about.favoriteFlagsText") }}</p>
        <div class="flag-strip">
          <RouterLink
            v-for="entry in favoriteFlags"
            :key="entry.name"
            class="flag-card"
            :to="flagRoute(entry.flag)"
            :aria-label="`${entry.name} — ${t('about.flagOpen')}`"
          >
            <span class="flag-frame">
              <img
                v-if="entry.image"
                :src="entry.image"
                :alt="entry.name"
                width="240"
                height="160"
                loading="lazy"
                decoding="async"
              />
            </span>
            <strong>{{ entry.name }}</strong>
            <span class="flag-meta">
              <span v-if="entry.flag.proportions">
                {{ t("about.flagProportions") }} {{ entry.flag.proportions }}
              </span>
              <span v-if="entry.flag.adoptionDate">
                {{ t("about.flagAdopted") }} {{ entry.flag.adoptionDate.slice(0, 4) }}
              </span>
            </span>
          </RouterLink>
        </div>

        <h2 id="facts" data-toc>{{ t("about.randomFacts") }}</h2>
        <div class="fact-box">
          <p class="fact-kicker">{{ t("about.factToday") }}</p>
          <p class="fact-text" aria-live="polite">{{ currentFact }}</p>
          <p class="fact-foot">
            <button type="button" class="fact-button" @click="rerollFact">
              {{ t("about.factReroll") }}
            </button>
            <span class="fact-count">
              {{ factNumber }} {{ t("about.factCount") }} {{ facts.length }}
            </span>
          </p>
        </div>
        <ul class="fact-list">
          <li v-for="fact in facts" :key="fact">{{ fact }}</li>
        </ul>

        <h2 id="where" data-toc>{{ t("about.where") }}</h2>
        <p>
          {{ t("about.contactText") }}
          <a href="mailto:eireball@proton.me">email</a>.
        </p>
        <p>
          {{ t("about.contactMore") }}
          <a href="https://discord.gg/zwvvbqBFPV" target="_blank" rel="noreferrer"
            >discord</a
          >,
          <a href="https://github.com/eireq" target="_blank" rel="noreferrer">github</a>,
          <a
            href="https://www.youtube.com/@%E3%81%84%E4%B8%A8"
            target="_blank"
            rel="noreferrer"
            >youtube</a
          >.
        </p>
        <p>{{ t("about.username") }} <strong>eireq</strong>.</p>
        <p>{{ t("about.final") }}</p>
      </section>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useI18n } from "../i18n.js";
import { siteNav } from "../siteNav.js";
import { flagSlug, loadFlags, utcDateKey } from "../flags/flags.js";
import { cachedFlagImageUrl } from "../shared/flagImageCache.js";
import { SHOT_DIR, SITE_SHOTS, shotUrl } from "../about/projectShots.js";
import { FIRST_COMMIT, GITHUB_USER, MOSAIC_FLAGS, TIMELINE } from "../about/timeline.js";
import {
  MUSIC_LINKS,
  spotifyEmbedUrl,
  spotifySearchUrl,
} from "../about/music.js";
import {
  LANYARD_URL,
  PROJECT_CARDS,
  STACK,
  factIndexForDate,
  flagCorpusStats,
  flagExtras,
  localTimeLabel,
  monthsSince,
  navCounts,
  normalizePresence,
  pickFavoriteFlags,
} from "../about/aboutData.js";

const { t, languages } = useI18n();

const facts = computed(() => {
  const list = t("about.facts");
  return Array.isArray(list) ? list : [];
});

// ---- header: local time and discord presence -----------------------------

// the site is about a person in one time zone, so the zone is a constant rather
// than the visitor's; a phone in another country still shows bratislava time
const TIME_ZONE = "Europe/Bratislava";
const localTime = ref(localTimeLabel(new Date(), TIME_ZONE));
const presence = ref({ online: false, status: "offline", activity: null, name: "" });

const avatarSrc = computed(() => presence.value.avatarUrl || "");

// the picture github already hosts, used when lanyard says nothing. It is a
// local copy in public/me, so the page does not depend on github being up and
// does not leak a visitor's request to a third party just to draw a corner
const githubAvatar = `${import.meta.env.BASE_URL}me/github-avatar.jpg`;
const githubAvatarFailed = ref(false);

onMounted(async () => {
  const timer = window.setInterval(() => {
    localTime.value = localTimeLabel(new Date(), TIME_ZONE);
  }, 30_000);

  try {
    const response = await fetch(LANYARD_URL, { cache: "no-store" });
    if (!response.ok) return;
    const data = normalizePresence(await response.json());
    if (!data.ok) return;
    presence.value = {
      ...data,
      online: data.status !== "offline",
    };
  } catch {
    // offline, blocked, or the relay is down. the drawn avatar stays
  }

  // a module-level interval has no unmount hook here, so it is cleared when the
  // tab goes away rather than on navigation
  window.addEventListener("pagehide", () => window.clearInterval(timer), { once: true });
});

// ---- projects ------------------------------------------------------------

// a screenshot is optional: drop public/me/shots/<file> in, add the line to
// projectShots.js, and the card uses it. a route with no line keeps the letter
// placeholder, so the page is never broken by a missing image
const base = import.meta.env.BASE_URL;

const projects = computed(() =>
  PROJECT_CARDS.map((card) => {
    const slug = card.path.replace(/^\//, "").replace(/\//g, "-");
    return {
      ...card,
      shot: shotUrl(card.path, base),
      initial: t(card.label).replace(/^[^a-z0-9]+/i, "").charAt(0).toUpperCase() || "?",
      slug,
    };
  }),
);

// the one big picture: a montage of four of the pages, so the section opens
// with a range rather than a second copy of the card right below it
const wideShot = `${base}${SHOT_DIR}/collage.jpg`;

// a wall of everything else, so the page has more than one image on it. the
// order is the order the site itself lists things in, so it reads as a tour
// rather than a random dump
const GALLERY = [
  { path: "/games/hexo", label: "games.hexo" },
  { path: "/games/go", label: "games.go" },
  { path: "/games/hexchess", label: "games.hexchess" },
  { path: "/games/otrio", label: "games.otrio" },
  { path: "/games/connect", label: "games.connect" },
  { path: "/games/hexle", label: "games.hexle" },
  { path: "/games/flagquiz", label: "games.flagQuiz" },
  { path: "/games/daily", label: "games.dailyFlag" },
  { path: "/games/closest", label: "games.closest" },
  { path: "/games/onion", label: "games.onion" },
  { path: "/games/racing", label: "games.racing" },
  { path: "/games/kerf", label: "games.kerf" },
  { path: "/games/roof", label: "games.roof" },
  { path: "/kht", label: "games.kht" },
  { path: "/flagdb", label: "tools.flagDatabase" },
  { path: "/flagdb/weeks", label: "tools.weeks" },
  { path: "/tiers", label: "tools.tierList" },
  { path: "/compare", label: "tools.compare" },
  { path: "/rc", label: "tools.randomCountry" },
  { path: "/tools/pi", label: "tools.pi" },
  { path: "/tools/periodic", label: "tools.periodic" },
  { path: "/tools/gravity", label: "tools.gravity" },
  { path: "/coldwar", label: "tools.coldwar" },
  { path: "/lingo", label: "tools.lingo" },
  { path: "/dum", label: "tools.dum" },
  { path: "/pumpernickel", label: "tools.pumpernickel" },
  { path: "/saves", label: "tools.saves" },
  { path: "/jworld", label: "home.featJworld" },
];

const gallery = GALLERY.filter((entry) => SITE_SHOTS[entry.path]).map((entry) => ({
  ...entry,
  src: shotUrl(entry.path, base),
}));

// ---- greatest hits -------------------------------------------------------

// Four pages, each with a reason it exists rather than a description of what
// it does. The screenshot is the same file the cards use, so a recapture
// updates both. `label` is a full i18n key because two of these are not in
// PROJECT_CARDS and so have no card label to borrow.
const HIGHLIGHTS = [
  {
    path: "/eirchess",
    label: "games.eirchess",
    kicker: "highlightEirchessKicker",
    text: "highlightEirchessText",
  },
  {
    path: "/games/hexo",
    label: "games.hexo",
    kicker: "highlightHexoKicker",
    text: "highlightHexoText",
  },
  {
    path: "/flagdb",
    label: "tools.flagDatabase",
    kicker: "highlightFlagdbKicker",
    text: "highlightFlagdbText",
  },
  {
    path: "/games/kerf",
    label: "games.kerf",
    kicker: "highlightKerfKicker",
    text: "highlightKerfText",
  },
];

const highlights = computed(() =>
  HIGHLIGHTS.filter((item) => SITE_SHOTS[item.path]).map((item) => ({
    ...item,
    shot: shotUrl(item.path, base),
  })),
);

// ---- timeline ------------------------------------------------------------

const timeline = TIMELINE;

// "aug 2026", lowercased like the rest of the page. The month name comes from
// the browser so a locale that spells months differently still reads right.
function formatMonth(dateKey) {
  const [year, month] = String(dateKey || "").split("-").map(Number);
  if (!year || !month) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(new Date(Date.UTC(year, month - 1, 1)))
      .toLowerCase();
  } catch {
    return dateKey;
  }
}

// how long this has been going, so the page does not quote a number that was
// true on the day it was written
const monthsRunning = computed(() => monthsSince(FIRST_COMMIT));

// ---- mosaic --------------------------------------------------------------

const mosaic = ref([]);


const stack = STACK;

// ---- music ---------------------------------------------------------------

// empty until a playlist id is pasted into src/about/music.js; the artist links
// are the fallback so the section is never an empty frame
const spotifyEmbed = spotifyEmbedUrl();
const musicLinks = MUSIC_LINKS;

// ---- stats ---------------------------------------------------------------

const flags = ref([]);

const stats = computed(() => {
  const corpus = flagCorpusStats(flags.value);
  const extras = flagExtras(flags.value);
  const menu = navCounts(siteNav);
  return [
    { key: "about.statTotal", value: corpus.total },
    { key: "about.statCountries", value: corpus.countries },
    { key: "about.statHistorical", value: corpus.historical },
    { key: "about.statSubdivisions", value: corpus.subdivisions },
    { key: "about.statPride", value: corpus.pride },
    { key: "about.statOrgs", value: corpus.organizations },
    { key: "about.statGames", value: menu.games },
    { key: "about.statTools", value: menu.tools },
    { key: "about.statLanguages", value: languages.length },
    { key: "about.statDated", value: extras.dated },
    { key: "about.statDesigners", value: extras.designers },
    { key: "about.statMonths", value: monthsRunning.value },
  ].filter((stat) => Number(stat.value) > 0);
});

// ---- favourite flags -----------------------------------------------------

const favoriteFlags = ref([]);

function flagRoute(flag) {
  return { name: "flag-detail", params: { flagId: flagSlug(flag) } };
}

onMounted(async () => {
  flags.value = await loadFlags();
  const picked = pickFavoriteFlags(flags.value).map((entry) => ({
    ...entry,
    image: "",
  }));
  favoriteFlags.value = picked;

  // each flag is fetched and cached the same way the home page does it, so a
  // second visit is instant and the strip never waits on four round trips
  await Promise.all(
    picked.map(async (entry) => {
      entry.image = await cachedFlagImageUrl(entry.flag.svgUrl);
    }),
  );
  favoriteFlags.value = [...picked];

  // the mosaic: the same cache, so these are already there on a second visit.
  // A flag the corpus no longer has is skipped rather than left as a hole.
  const byName = new Map(flags.value.map((flag) => [flag.name, flag]));
  const wall = MOSAIC_FLAGS.map((name) => byName.get(name)).filter(Boolean);
  const cells = wall.map((flag) => ({ name: flag.name, image: "" }));
  mosaic.value = cells;
  await Promise.all(
    cells.map(async (cell) => {
      cell.image = await cachedFlagImageUrl(byName.get(cell.name).svgUrl);
    }),
  );
  mosaic.value = [...cells];
});

// ---- fact of the day -----------------------------------------------------

// the date picks the fact everyone sees; a reroll steps forward from there and
// wraps, so the counter is always honest and no click repeats the same fact
const factOffset = ref(0);
const todayKey = utcDateKey();

const currentFactIndex = computed(() => {
  const list = facts.value;
  if (!list.length) return -1;
  const base = factIndexForDate(todayKey, list.length);
  return (base + factOffset.value) % list.length;
});

const currentFact = computed(() =>
  currentFactIndex.value < 0 ? "" : facts.value[currentFactIndex.value],
);

const factNumber = computed(() =>
  currentFactIndex.value < 0 ? 0 : currentFactIndex.value + 1,
);

function rerollFact() {
  if (!facts.value.length) return;
  factOffset.value += 1;
}

// ---- table of contents ---------------------------------------------------

// the headings that carry a data-toc marker, in document order
const sections = computed(() => {
  const keys = [
    { id: "who", key: "about.who" },
    { id: "interests", key: "about.interests" },
    { id: "timeline", key: "about.timeline" },
    { id: "movies", key: "about.movies" },
    { id: "music", key: "about.music" },
    { id: "coding", key: "about.coding" },
    { id: "currently", key: "about.currently" },    { id: "flags", key: "about.favoriteFlags" },
    { id: "facts", key: "about.randomFacts" },
    { id: "where", key: "about.where" },
  ];
  return keys.filter((section) => t(section.key) !== section.key);
});
</script>

<style scoped>
.about-me {
  align-items: stretch;
  justify-content: flex-start;
  padding: 70px 30px 100px;
}

.about-layout {
  display: grid;
  grid-template-columns: 190px minmax(0, 900px);
  gap: 56px;
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  align-items: start;
}

/* ---- table of contents ---- */

.about-toc {
  position: sticky;
  top: 96px;
  font-size: 14px;
  line-height: 1.5;
}

.toc-title {
  margin: 0 0 14px;
  color: #666;
  text-transform: lowercase;
  letter-spacing: 1.5px;
  font-size: 12px;
}

.about-toc ul {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 14px;
  line-height: 1.9;
}

.about-toc a {
  color: #999;
  text-decoration: none;
  transition: 0.15s;
}

.about-toc a:hover,
.about-toc a:focus-visible {
  color: #fff;
}

/* ---- hero ---- */

.hero-top {
  display: flex;
  gap: 32px;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 34px;
}

.hero-copy {
  min-width: 0;
}

.hero h1 {
  margin: 0 0 18px;
}

.hero-status {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  margin: 0;
  color: #888;
  font-size: 15px;
}

.status-time strong {
  color: #fff;
  font-weight: normal;
}

.status-presence {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #555;
}

.dot--online {
  background: #3ba55d;
}

.dot--idle {
  background: #faa61a;
}

.dot--dnd {
  background: #ed4245;
}

.hero-avatar {
  flex: 0 0 auto;
  width: 160px;
  margin: 0;
}

.hero-avatar img {
  display: block;
  width: 160px;
  height: 160px;
  object-fit: cover;
  border: 1px solid #222;
  border-radius: 4px;
}

/* a stand-in that reads as deliberate rather than broken */
.avatar-flag {
  display: block;
  width: 160px;
  height: 160px;
  border: 1px solid #222;
  border-radius: 4px;
  background: #0b0b0b;
}

.avatar-activity {
  margin-top: 10px;
  color: #888;
  font-size: 12px;
  line-height: 1.5;
}

.avatar-activity strong {
  display: block;
  color: #fff;
  font-weight: normal;
}

.activity-kind {
  display: block;
  color: #666;
  text-transform: lowercase;
}

/* ---- tl;dr ---- */

.tldr {
  margin: 0 0 20px;
  padding: 24px 26px;
  border-left: 3px solid #f4cb45;
  background: #0b0b0b;
}

.tldr h2 {
  margin: 0 0 12px !important;
  font-size: 13px !important;
  color: #f4cb45;
  text-transform: lowercase;
  letter-spacing: 1.5px;
  font-weight: normal;
}

.tldr ul {
  margin: 0;
  padding-left: 20px;
  font-size: 16px;
  line-height: 1.7;
}

/* ---- text ---- */

.hero h2 {
  font-size: 26px;
  margin: 55px 0 20px;
  letter-spacing: -1px;
  scroll-margin-top: 96px;
}

.hero p {
  font-size: 18px;
  line-height: 1.75;
  color: #ccc;
  margin: 0 0 22px;
}

.hero a {
  color: #fff;
}

.hero li {
  margin-bottom: 5px;
}

.subhead {
  margin: 44px 0 10px;
  font-size: 15px;
  font-weight: normal;
  color: #888;
  text-transform: lowercase;
  letter-spacing: 1.5px;
}

.hint {
  color: #777 !important;
  font-size: 15px !important;
  margin-bottom: 20px !important;
}

/* ---- projects ---- */

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
  margin-bottom: 10px;
}

.project-card {
  display: flex;
  flex-direction: column;
  padding: 0 0 20px;
  border: 1px solid #222;
  color: #fff;
  text-decoration: none;
  transition: 0.2s;
  overflow: hidden;
}

.project-card:hover,
.project-card:focus-visible {
  border-color: #fff;
  transform: translateY(-3px);
}

.project-shot {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 9;
  margin-bottom: 16px;
  background: #0d0d0d;
  border-bottom: 1px solid #1a1a1a;
  overflow: hidden;
}

.project-shot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.project-shot-empty {
  color: #333;
  font-size: 40px;
  letter-spacing: -2px;
}

.project-card h4 {
  margin: 0 0 8px;
  padding: 0 18px;
  font-size: 19px;
}

.project-card p {
  margin: 0;
  padding: 0 18px;
  color: #888;
  font-size: 14px;
  line-height: 1.55;
}

/* ---- pictures ---- */

/* one big picture, so the coding section opens with evidence rather than
   another paragraph */
.wide-shot {
  margin: 0 0 34px;
}

.wide-shot img {
  display: block;
  width: 100%;
  height: auto;
  border: 1px solid #222;
  border-radius: 4px;
}

.wide-shot figcaption {
  margin-top: 10px;
  color: #777;
  font-size: 14px;
  line-height: 1.5;
}

/* the wall of everything else: four across on a wide screen, two on a phone */
.shot-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.shot-card {
  display: flex;
  flex-direction: column;
  border: 1px solid #1e1e1e;
  color: #999;
  text-decoration: none;
  transition: 0.18s;
  overflow: hidden;
}

.shot-card:hover,
.shot-card:focus-visible {
  border-color: #fff;
  color: #fff;
  transform: translateY(-2px);
}

.shot-card img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  background: #0d0d0d;
  border-bottom: 1px solid #1a1a1a;
}

.shot-card span {
  padding: 8px 10px;
  font-size: 13px;
  line-height: 1.4;
}

/* ---- mosaic ---- */

/* the wall behind the intro: the collection, used as the reason the section
   exists. It fades out at the bottom so the paragraph under it stays readable
   rather than fighting the flags for attention. */
.flag-mosaic {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 4px;
  margin: 0 0 26px;
  border: 1px solid #1a1a1a;
  padding: 4px;
  background: #060606;
}

.mosaic-cell {
  aspect-ratio: 3 / 2;
  background-color: #0d0d0d;
  background-size: cover;
  background-position: center;
  opacity: 0.85;
}

/* ---- timeline ---- */

.timeline {
  list-style: none;
  margin: 0 0 10px;
  padding: 0 0 0 26px;
  border-left: 1px solid #242424;
}

.timeline-item {
  position: relative;
  padding: 0 0 26px 4px;
}

.timeline-item:last-child {
  padding-bottom: 0;
}

.timeline-dot {
  position: absolute;
  left: -31px;
  top: 7px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #333;
  border: 1px solid #000;
}

.timeline-item--start .timeline-dot {
  background: #f4cb45;
}

.timeline-item--site .timeline-dot {
  background: #4a90d9;
}

.timeline-item--game .timeline-dot {
  background: #3ba55d;
}

.timeline-item--tool .timeline-dot {
  background: #a06bd0;
}

.timeline-item--now .timeline-dot {
  background: #fff;
}

.timeline-date {
  display: block;
  color: #666;
  font-size: 12px;
  letter-spacing: 1.5px;
  text-transform: lowercase;
  font-variant-numeric: tabular-nums;
}

.timeline-item h3 {
  margin: 4px 0 6px;
  font-size: 19px;
  font-weight: normal;
  color: #fff;
  letter-spacing: -0.3px;
}

.timeline-item p {
  margin: 0 !important;
  color: #999 !important;
  font-size: 16px !important;
  line-height: 1.6 !important;
}

/* ---- greatest hits ---- */

.highlight-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 18px;
}

.highlight {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 22px;
  align-items: center;
  padding: 0;
  border: 1px solid #1e1e1e;
  overflow: hidden;
}

/* alternate the picture side, so four of these do not read as a list */
.highlight:nth-child(even) .highlight-shot {
  order: 2;
}

.highlight-shot {
  display: block;
  aspect-ratio: 16 / 9;
  background: #0d0d0d;
  overflow: hidden;
}

.highlight-shot img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: 0.2s;
}

.highlight:hover .highlight-shot img {
  transform: scale(1.02);
}

.highlight-copy {
  padding: 20px 24px 20px 0;
}

.highlight:nth-child(even) .highlight-copy {
  padding: 20px 0 20px 24px;
}

.highlight-kicker {
  margin: 0 0 8px !important;
  color: #f4cb45 !important;
  font-size: 12px !important;
  text-transform: lowercase;
  letter-spacing: 1.5px;
}

.highlight-copy h4 {
  margin: 0 0 8px;
  font-size: 21px;
}

.highlight-copy h4 a {
  color: #fff;
  text-decoration: none;
}

.highlight-copy h4 a:hover,
.highlight-copy h4 a:focus-visible {
  text-decoration: underline;
}

.highlight-copy p {
  margin: 0 !important;
  color: #999 !important;
  font-size: 15px !important;
  line-height: 1.6 !important;
}

/* ---- stack ---- */

.stack-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 0 0 10px;
  padding: 0;
  font-size: 14px;
}

.stack-list li {
  margin: 0;
  padding: 5px 12px;
  border: 1px solid #262626;
  color: #aaa;
}

/* ---- stats ---- */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 1px;
  margin: 0 0 10px;
  background: #1c1c1c;
  border: 1px solid #1c1c1c;
}

.stat {
  padding: 16px 18px;
  background: #000;
}

.stat dt {
  color: #777;
  font-size: 12px;
  line-height: 1.4;
  text-transform: lowercase;
}

.stat dd {
  margin: 6px 0 0;
  color: #fff;
  font-size: 28px;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
}

/* ---- favourite flags ---- */

.flag-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 14px;
  margin-bottom: 10px;
}

.flag-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px;
  border: 1px solid #222;
  color: #fff;
  text-decoration: none;
  transition: 0.2s;
}

.flag-card:hover,
.flag-card:focus-visible {
  border-color: #fff;
  transform: translateY(-3px);
}

.flag-frame {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 3 / 2;
  margin-bottom: 8px;
  background: #0d0d0d;
}

.flag-frame img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.flag-card strong {
  font-size: 15px;
  font-weight: normal;
}

.flag-meta {
  display: flex;
  flex-direction: column;
  color: #777;
  font-size: 12px;
  line-height: 1.5;
}

/* ---- fact ---- */

.fact-box {
  padding: 24px 26px;
  border: 1px solid #222;
  margin-bottom: 22px;
}

.fact-kicker {
  margin: 0 0 10px !important;
  color: #f4cb45 !important;
  font-size: 12px !important;
  text-transform: lowercase;
  letter-spacing: 1.5px;
}

.fact-text {
  margin: 0 0 18px !important;
  font-size: 19px !important;
  color: #fff !important;
  line-height: 1.6 !important;
}

.fact-foot {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 !important;
}

.fact-button {
  min-height: 40px;
  padding: 0 16px;
  border: 1px solid #444;
  background: transparent;
  color: #fff;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  transition: 0.2s;
}

.fact-button:hover,
.fact-button:focus-visible {
  border-color: #fff;
  background: #fff;
  color: #000;
}

.fact-count {
  color: #666;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.fact-list {
  color: #777;
  font-size: 15px;
}

/* ---- music ---- */

.music-embed {
  margin: 0 0 10px;
  max-width: 640px;
}

.music-embed iframe {
  display: block;
  width: 100%;
  border: 1px solid #222;
  border-radius: 4px;
}

.music-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 0 0 10px;
  padding: 0;
  font-size: 14px;
}

.music-links li {
  margin: 0;
}

.music-links a {
  display: inline-block;
  padding: 5px 12px;
  border: 1px solid #262626;
  color: #aaa;
  text-decoration: none;
  transition: 0.2s;
}

.music-links a:hover,
.music-links a:focus-visible {
  border-color: #fff;
  color: #fff;
}

/* ---- narrow ---- */

@media (max-width: 1080px) {
  .about-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .about-toc {
    display: none;
  }
}

@media (max-width: 700px) {
  .about-me {
    padding: 40px 18px 70px;
  }

  .hero-top {
    flex-direction: column-reverse;
    gap: 22px;
  }

  .hero-avatar,
.hero-avatar img,
.avatar-flag {
    width: 110px;
    height: 110px;
  }

  .hero h2 {
    font-size: 22px;
  }

  .hero p,
  .hero li,
  .tldr ul {
    font-size: 16px;
  }

  .project-grid {
    grid-template-columns: 1fr;
  }

  .shot-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .flag-mosaic {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .highlight {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .highlight:nth-child(even) .highlight-shot {
    order: 0;
  }

  .highlight-copy,
  .highlight:nth-child(even) .highlight-copy {
    padding: 16px 18px 20px;
  }

  .stat dd {
    font-size: 24px;
  }
}
</style>

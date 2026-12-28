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
            <img
              v-if="avatarSrc"
              :src="avatarSrc"
              :alt="presence.name || t('about.avatarAlt')"
              width="160"
              height="160"
              loading="lazy"
              decoding="async"
            />
            <!-- the drawn stand-in: an ireland countryball wearing a small
                 slovak flag, which is the whole joke of the page in one shape -->
            <svg
              v-else
              class="avatar-ball"
              viewBox="0 0 100 100"
              role="img"
              :aria-label="t('about.avatarAlt')"
            >
              <defs>
                <clipPath id="eire-ball">
                  <circle cx="50" cy="54" r="38" />
                </clipPath>
              </defs>
              <g clip-path="url(#eire-ball)">
                <rect x="12" y="16" width="25.34" height="76" fill="#169b62" />
                <rect x="37.34" y="16" width="25.33" height="76" fill="#ffffff" />
                <rect x="62.67" y="16" width="25.33" height="76" fill="#ff883e" />
              </g>
              <circle
                cx="50"
                cy="54"
                r="38"
                fill="none"
                stroke="#0d0d0d"
                stroke-width="1.6"
              />
              <ellipse cx="40" cy="52" rx="6.4" ry="7.4" fill="#fff" />
              <ellipse cx="60" cy="52" rx="6.4" ry="7.4" fill="#fff" />
              <circle cx="40.6" cy="53" r="3" fill="#111" />
              <circle cx="60.6" cy="53" r="3" fill="#111" />
              <line x1="72" y1="5" x2="72" y2="31" stroke="#c8c8c8" stroke-width="1.6" />
              <rect x="72" y="5" width="20" height="14" fill="#fff" />
              <rect x="72" y="9.67" width="20" height="4.66" fill="#0b4ea2" />
              <rect x="72" y="14.33" width="20" height="4.67" fill="#ee1c25" />
              <!-- red shield with the white double cross: what separates
                   slovakia from the other pan-slavic tricolours -->
              <path
                d="M 77.6 7.2 h 8.4 v 5.4 q 0 3.2 -4.2 4.6 q -4.2 -1.4 -4.2 -4.6 z"
                fill="#ee1c25"
                stroke="#fff"
                stroke-width="0.5"
              />
              <path
                d="M 81.2 8.2 h 1.2 v 7.4 h -1.2 z M 78.8 10.4 h 6 v 1.1 h -6 z M 79.2 12.6 h 5.2 v 1 h -5.2 z"
                fill="#fff"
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
        <p>{{ t("about.intro") }}</p>
        <p>{{ t("about.first") }}</p>
        <p>{{ t("about.names") }}</p>
        <p>{{ t("about.origin") }}</p>
        <p>{{ t("about.pronouns") }}</p>

        <h2 id="interests" data-toc>{{ t("about.interests") }}</h2>
        <p>{{ t("about.interestsText") }}</p>
        <p>{{ t("about.flagsText") }}</p>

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
import { projectShots } from "../about/projectShots.js";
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
  localTimeLabel,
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
const projects = computed(() =>
  PROJECT_CARDS.map((card) => {
    const slug = card.path.replace(/^\//, "").replace(/\//g, "-");
    const file = projectShots[slug] || "";
    return {
      ...card,
      shot: file ? `${import.meta.env.BASE_URL}me/shots/${file}` : "",
      initial: t(card.label).replace(/^[^a-z0-9]+/i, "").charAt(0).toUpperCase() || "?",
      slug,
    };
  }),
);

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
    { id: "movies", key: "about.movies" },
    { id: "music", key: "about.music" },
    { id: "coding", key: "about.coding" },
    { id: "currently", key: "about.currently" },
    { id: "flags", key: "about.favoriteFlags" },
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
.avatar-ball {
  display: block;
  width: 160px;
  height: 160px;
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
  .avatar-ball {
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

  .stat dd {
    font-size: 24px;
  }
}
</style>

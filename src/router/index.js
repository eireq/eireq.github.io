import { createRouter, createWebHistory } from "vue-router";
import { pageUrl, seoForPath } from "../seo.js";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "home",
      component: () => import("../home/HomeView.vue"),
      meta: { title: "eire" },
    },
    {
      path: "/eirchess",
      name: "eirchess",
      component: () => import("../eirchess/EirchessView.vue"),
      meta: {
        title: "eirchess — a grand silly fairy chess variant",
        hideChrome: true,
      },
    },
    {
      path: "/me",
      name: "about-me",
      component: () => import("../views/AboutMeView.vue"),
      meta: { title: "about me - eire" },
    },
    {
      path: "/games",
      name: "games",
      component: () => import("../views/GamesView.vue"),
      meta: { title: "games - eire" },
    },
    {
      path: "/tools",
      name: "tools",
      component: () => import("../views/ToolsView.vue"),
      meta: { title: "tools - eire" },
    },
    {
      path: "/tools/pi",
      name: "tool-pi",
      component: () => import("../pi/PiDailyView.vue"),
      meta: { title: "daily pi - eire" },
    },
    {
      path: "/tools/periodic",
      name: "tool-periodic",
      component: () => import("../periodic/PeriodicTableView.vue"),
      meta: { title: "periodic table - eire" },
    },
    {
      path: "/tools/gravity",
      name: "tool-gravity",
      component: () => import("../gravity/GravityView.vue"),
      meta: { title: "gravity - eire" },
    },
    {
      path: "/coldwar",
      name: "coldwar",
      component: () => import("../coldwar/ColdWarView.vue"),
      meta: {
        title: "cold war ii — eire",
        hideChrome: true,
      },
    },
    {
      path: "/pumpernickel",
      name: "pumpernickel",
      component: () => import("../pumpernickel/PumpernickelView.vue"),
      meta: { title: "pumpernickel studio - eire" },
    },
    {
      path: "/pumpernickel/studio",
      name: "pumpernickel-studio",
      component: () => import("../pumpernickel/PumpernickelStudioView.vue"),
      meta: {
        title: "pumpernickel studio",
        hideChrome: true,
      },
    },
    {
      path: "/pumpernickel/spec",
      name: "pumpernickel-spec",
      component: () => import("../pumpernickel/PumpernickelSpecView.vue"),
      meta: { title: "eire file format - eire" },
    },
    {
      path: "/lingo",
      name: "lingo",
      component: () => import("../lingo/LingoView.vue"),
      meta: { title: "lingo - eire" },
    },
    {
      path: "/dum",
      name: "dum",
      component: () => import("../dum/DumView.vue"),
      meta: { title: "dum languag - eire" },
    },
    {
      path: "/art",
      name: "art",
      component: () => import("../views/ArtView.vue"),
      meta: { title: "art - eire" },
    },
    {
      path: "/misc",
      name: "misc",
      component: () => import("../views/MiscView.vue"),
      meta: { title: "misc - eire" },
    },
    {
      path: "/contact",
      name: "contact",
      component: () => import("../views/ContactView.vue"),
      meta: { title: "contact - eire" },
    },
    {
      path: "/whats-new",
      name: "whats-new",
      component: () => import("../whatsnew/WhatsNewView.vue"),
      meta: { title: "what's new - eire" },
    },
    {
      path: "/saves",
      name: "saves",
      component: () => import("../saves/SavesView.vue"),
      meta: { title: "your saves - eire" },
    },
    {
      path: "/rc",
      name: "random-country",
      component: () => import("../flags/RandomCountryView.vue"),
      meta: { title: "random country - eire" },
    },
    {
      path: "/flagdb",
      name: "flag-database",
      component: () => import("../flags/FlagDatabaseView.vue"),
      meta: { title: "flag database - eire" },
    },
    {
      path: "/flagdb/weeks",
      name: "flag-weeks",
      component: () => import("../flags/FlagWeeksView.vue"),
      meta: { title: "flag of the week - eire" },
    },
    {
      path: "/flagdb/detail/:flagId",
      name: "flag-detail",
      component: () => import("../flags/FlagDetailView.vue"),
      meta: { title: "flag details - eire" },
    },
    {
      path: "/compare",
      name: "compare-flags",
      component: () => import("../flags/CompareFlagsView.vue"),
      meta: { title: "compare flags - eire" },
    },
    {
      path: "/tiers",
      name: "tier-list",
      component: () => import("../flags/TierListView.vue"),
      meta: { title: "country tier list - eire" },
    },
    {
      // a short link is the same page, it just opens with a code to fetch
      path: "/tiers/s/:code",
      name: "tier-list-short",
      component: () => import("../flags/TierListView.vue"),
      props: true,
      meta: { title: "country tier list - eire" },
    },
    {
      // same idea for a shared language: /lingo opens with a code to fetch
      path: "/lingo/s/:code",
      name: "lingo-short",
      component: () => import("../lingo/LingoView.vue"),
      props: true,
      meta: { title: "lingo - eire" },
    },
    {
      path: "/politics",
      redirect: "/misc",
    },
    {
      path: "/elections",
      redirect: "/misc",
    },
    {
      path: "/jpol",
      name: "jpol",
      component: () => import("../jpol/JPolView.vue"),
      meta: { title: "jPol - eire" },
    },
    {
      path: "/kht",
      name: "kht",
      component: () => import("../kht/KhtView.vue"),
      meta: { title: "KHT tournament - eire" },
    },
    {
      path: "/jworld",
      name: "jworld",
      component: () => import("../jworld/JWorldView.vue"),
      meta: {
        title: "jWorld",
        hideChrome: true,
      },
    },
    {
      path: "/jworld/c/:id",
      name: "jworld-country",
      component: () => import("../jworld/JWorldCountryView.vue"),
      meta: {
        title: "jWorld country",
        hideChrome: true,
      },
    },
    {
      path: "/games/otrio",
      name: "game-otrio",
      component: () => import("../otrio/OtrioView.vue"),
      meta: { title: "Otrio - eire" },
    },
    {
      path: "/games/go",
      name: "game-go",
      component: () => import("../go/GoView.vue"),
      meta: { title: "go - eire" },
    },
    {
      path: "/games/hexo",
      name: "game-hexo",
      component: () => import("../hexo/HexoView.vue"),
      meta: {
        title: "HeXO - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/connect",
      name: "game-connect",
      component: () => import("../connect/ConnectView.vue"),
      meta: {
        title: "connect - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/connect/rules",
      name: "game-connect-rules",
      component: () => import("../connect/ConnectRulesView.vue"),
      meta: { title: "connect rules - eire" },
    },
    {
      path: "/games/hexchess",
      name: "game-hexchess",
      component: () => import("../hexchess/HexChessView.vue"),
      meta: {
        title: "hex chess - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/actuallyworstfish",
      name: "game-actuallyworstfish",
      component: () => import("../awf/ActuallyWorstfishView.vue"),
      meta: {
        title: "actuallyworstfish - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/onion",
      name: "game-onion",
      component: () => import("../onion/OnionView.vue"),
      meta: { title: "onion - eire" },
    },
    {
      path: "/games/hexle",
      name: "game-hexle",
      component: () => import("../hexle/HexleView.vue"),
      meta: { title: "hexle - eire" },
    },
    {
      path: "/games/racing",
      name: "game-racing",
      component: () => import("../racing/GameRacingView.vue"),
      meta: {
        title: "eiracing :: lane runner",
        hideChrome: true,
      },
    },
    {
      path: "/games/cave",
      redirect: "/games/kerf",
    },
    {
      path: "/games/kerf",
      name: "game-kerf",
      component: () => import("../run/GameRunView.vue"),
      props: { game: "kerf" },
      meta: {
        title: "kerf — eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/roof",
      name: "game-roof",
      component: () => import("../run/GameRunView.vue"),
      props: { game: "roof" },
      meta: {
        title: "roof run — eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/flagquiz",
      name: "game-flagquiz",
      component: () => import("../flagquiz/FlagQuizView.vue"),
      meta: {
        title: "eire's flag quiz",
        hideChrome: true,
      },
    },
    {
      path: "/games/daily",
      name: "game-daily-flag",
      component: () => import("../dailyflag/DailyFlagView.vue"),
      meta: {
        title: "daily flag - eire",
      },
    },
    {
      path: "/games/closest",
      name: "game-closest",
      component: () => import("../emoji/ClosestView.vue"),
      meta: { title: "closest (emoji) — eire" },
    },
    {
      path: "/modes",
      name: "modes",
      beforeEnter() {
        window.location.replace("https://eireq.github.io/modes");
        return false;
      },
      component: () => import("../home/HomeView.vue"),
      meta: { title: "modes - eire" },
    },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.afterEach((to) => {
  const seo = seoForPath(to.path);
  const flagDetail = to.path.startsWith("/flagdb/detail/");
  // a tier list link is one person's list, so it points search engines at the
  // plain page instead of at itself
  const tierLink = to.path.startsWith("/tiers/s/");
  // a shared language is one person's language, for the same reason
  const lingoLink = to.path.startsWith("/lingo/s/");

  if (seo) document.title = seo.title;
  else if (!flagDetail) document.title = to.meta.title || "eire (eireq)";

  if (seo?.description) {
    let description = document.querySelector('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.setAttribute("name", "description");
      document.head.appendChild(description);
    }
    description.setAttribute("content", seo.description);
  }

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", pageUrl(tierLink ? "/tiers" : lingoLink ? "/lingo" : to.path));
});

// after a deploy, a tab that was already open asks for old chunk files that
// don't exist anymore. reload once to get the new ones, but not in a loop
router.onError((error, to) => {
  const msg = error?.message || String(error);
  const staleChunk =
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Loading chunk [\d]+ failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg);

  if (!staleChunk || !to?.fullPath) {
    console.error(error);
    return;
  }

  const key = "eire-chunk-reload";
  const last = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - last < 15000) {
    console.error(error);
    return;
  }
  sessionStorage.setItem(key, String(Date.now()));
  window.location.assign(to.fullPath);
});

export default router;

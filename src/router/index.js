import { createRouter, createWebHistory } from "vue-router";
import { pageUrl, seoForPath } from "../seo.js";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "home",
      component: () => import("../views/HomeView.vue"),
      meta: { title: "eire" },
    },
    {
      path: "/eirchess",
      name: "eirchess",
      component: () => import("../views/EirchessView.vue"),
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
      component: () => import("../views/PiDailyView.vue"),
      meta: { title: "daily pi - eire" },
    },
    {
      path: "/tools/periodic",
      name: "tool-periodic",
      component: () => import("../views/PeriodicTableView.vue"),
      meta: { title: "periodic table - eire" },
    },
    {
      path: "/pumpernickel",
      name: "pumpernickel",
      component: () => import("../views/PumpernickelView.vue"),
      meta: { title: "pumpernickel studio - eire" },
    },
    {
      path: "/pumpernickel/studio",
      name: "pumpernickel-studio",
      component: () => import("../views/PumpernickelStudioView.vue"),
      meta: {
        title: "pumpernickel studio",
        hideChrome: true,
      },
    },
    {
      path: "/pumpernickel/spec",
      name: "pumpernickel-spec",
      component: () => import("../views/PumpernickelSpecView.vue"),
      meta: { title: "eire file format - eire" },
    },
    {
      path: "/lingo",
      name: "lingo",
      component: () => import("../views/LingoView.vue"),
      meta: { title: "lingo - eire" },
    },
    {
      path: "/dum",
      name: "dum",
      component: () => import("../views/DumView.vue"),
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
      component: () => import("../views/WhatsNewView.vue"),
      meta: { title: "what's new - eire" },
    },
    {
      path: "/saves",
      name: "saves",
      component: () => import("../views/SavesView.vue"),
      meta: { title: "your saves - eire" },
    },
    {
      path: "/rc",
      name: "random-country",
      component: () => import("../views/RandomCountryView.vue"),
      meta: { title: "random country - eire" },
    },
    {
      path: "/flagdb",
      name: "flag-database",
      component: () => import("../views/FlagDatabaseView.vue"),
      meta: { title: "flag database - eire" },
    },
    {
      path: "/flagdb/weeks",
      name: "flag-weeks",
      component: () => import("../views/FlagWeeksView.vue"),
      meta: { title: "flag of the week - eire" },
    },
    {
      path: "/flagdb/detail/:flagId",
      name: "flag-detail",
      component: () => import("../views/FlagDetailView.vue"),
      meta: { title: "flag details - eire" },
    },
    {
      path: "/compare",
      name: "compare-flags",
      component: () => import("../views/CompareFlagsView.vue"),
      meta: { title: "compare flags - eire" },
    },
    {
      path: "/tiers",
      name: "tier-list",
      component: () => import("../views/TierListView.vue"),
      meta: { title: "country tier list - eire" },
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
      component: () => import("../views/JPolView.vue"),
      meta: { title: "jPol - eire" },
    },
    {
      path: "/kht",
      name: "kht",
      component: () => import("../views/KhtView.vue"),
      meta: { title: "KHT tournament - eire" },
    },
    {
      path: "/jworld",
      name: "jworld",
      component: () => import("../views/JWorldView.vue"),
      meta: {
        title: "jWorld",
        hideChrome: true,
      },
    },
    {
      path: "/jworld/c/:id",
      name: "jworld-country",
      component: () => import("../views/JWorldCountryView.vue"),
      meta: {
        title: "jWorld country",
        hideChrome: true,
      },
    },
    {
      path: "/games/otrio",
      name: "game-otrio",
      component: () => import("../views/OtrioView.vue"),
      meta: { title: "Otrio - eire" },
    },
    {
      path: "/games/go",
      name: "game-go",
      component: () => import("../views/GoView.vue"),
      meta: { title: "go - eire" },
    },
    {
      path: "/games/hexo",
      name: "game-hexo",
      component: () => import("../views/HexoView.vue"),
      meta: {
        title: "HeXO - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/connect",
      name: "game-connect",
      component: () => import("../views/ConnectView.vue"),
      meta: {
        title: "connect - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/hexchess",
      name: "game-hexchess",
      component: () => import("../views/HexChessView.vue"),
      meta: {
        title: "hex chess - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/actuallyworstfish",
      name: "game-actuallyworstfish",
      component: () => import("../views/ActuallyWorstfishView.vue"),
      meta: {
        title: "actuallyworstfish - eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/onion",
      name: "game-onion",
      component: () => import("../views/OnionView.vue"),
      meta: { title: "onion - eire" },
    },
    {
      path: "/games/racing",
      name: "game-racing",
      component: () => import("../views/GameRacingView.vue"),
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
      component: () => import("../views/GameRunView.vue"),
      props: { game: "kerf" },
      meta: {
        title: "kerf — eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/roof",
      name: "game-roof",
      component: () => import("../views/GameRunView.vue"),
      props: { game: "roof" },
      meta: {
        title: "roof run — eire",
        hideChrome: true,
      },
    },
    {
      path: "/games/flagquiz",
      name: "game-flagquiz",
      component: () => import("../views/FlagQuizView.vue"),
      meta: {
        title: "eire's flag quiz",
        hideChrome: true,
      },
    },
    {
      path: "/games/daily",
      name: "game-daily-flag",
      component: () => import("../views/DailyFlagView.vue"),
      meta: {
        title: "daily flag - eire",
      },
    },
    {
      path: "/modes",
      name: "modes",
      beforeEnter() {
        window.location.replace("https://eireq.github.io/modes");
        return false;
      },
      component: () => import("../views/HomeView.vue"),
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
  canonical.setAttribute("href", pageUrl(to.path));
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

<template>
  <nav>
    <router-link class="logo" to="/">eire</router-link>

    <button
      class="menu-toggle"
      type="button"
      :aria-expanded="menuOpen ? 'true' : 'false'"
      aria-controls="site-nav-links"
      @click="menuOpen = !menuOpen"
    >
      {{ menuOpen ? t("nav.close") : t("nav.menu") }}
    </button>

    <div
      id="site-nav-links"
      class="nav-links"
      :class="{ 'nav-links--open': menuOpen }"
    >
      <template v-for="entry in siteNav" :key="entry.to">
        <div v-if="entry.items" class="nav-group">
          <router-link :to="entry.to" @click="closeMenu">{{
            t(entry.label)
          }}</router-link>
          <div class="nav-sub">
            <template v-for="item in entry.items" :key="item.to || item.href">
              <a
                v-if="item.href"
                :href="item.href"
                target="_blank"
                rel="noreferrer"
                @click="closeMenu"
              >
                {{ t(item.label) }}
              </a>
              <router-link v-else :to="item.to" @click="closeMenu">
                {{ t(item.label) }}
              </router-link>
            </template>
          </div>
        </div>
        <router-link v-else :to="entry.to" @click="closeMenu">{{
          t(entry.label)
        }}</router-link>
      </template>
    </div>

    <div class="socials">
      <a href="https://github.com/eireq" target="_blank" rel="noreferrer"
        >{{ t("nav.github") }}
      </a>
      <a href="https://dsc.gg/pissedoff" target="_blank" rel="noreferrer">{{
        t("nav.discord")
      }}</a>
      <a
        href="https://www.youtube.com/@%E3%81%84%E4%B8%A8"
        target="_blank"
        rel="noreferrer"
        >{{ t("nav.youtube") }}</a
      >

      <select
        class="language"
        :value="language"
        :aria-label="t('nav.language')"
        @change="setLanguage($event.target.value)"
      >
        <optgroup
          v-for="group in languageGroups"
          :key="group.label"
          :label="languageGroupLabel(group)"
        >
          <option
            v-for="item in group.languages"
            :key="item.code"
            :value="item.code"
          >
            {{ languageLabel(item) }} ({{ item.code }})
          </option>
        </optgroup>
      </select>
    </div>
  </nav>
</template>

<script setup>
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "../i18n.js";
import { siteNav } from "../siteNav.js";

const {
  language,
  languageGroups,
  setLanguage,
  t,
  languageLabel,
  languageGroupLabel,
} = useI18n();

const route = useRoute();
const menuOpen = ref(false);

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false;
  },
);

function closeMenu() {
  menuOpen.value = false;
}
</script>

<style scoped>
nav {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 30px;
  background: #000;
  border-bottom: 1px solid #222;
}

.logo {
  color: #fff;
  text-decoration: none;
  font-weight: bold;
  font-size: 20px;
}

.menu-toggle {
  display: none;
  margin-left: auto;
  padding: 8px 12px;
  border: 1px solid #333;
  background: #000;
  color: #fff;
  font: inherit;
  cursor: pointer;
}

.nav-links,
.socials {
  flex-shrink: 0;
}

.nav-links {
  display: flex;
  align-self: stretch;
  align-items: stretch;
  gap: 24px;
}

.nav-links > a,
.nav-group {
  display: flex;
  align-items: center;
}

.nav-group {
  position: relative;
}

.nav-links a {
  color: #aaa;
  text-decoration: none;
  font-size: 14px;
  white-space: nowrap;
  transition: color 0.2s;
}

.nav-group > a::after {
  content: "";
  width: 0;
  height: 0;
  margin-left: 7px;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid #555;
}

.nav-links a:hover,
.nav-links a.router-link-active {
  color: #fff;
}

.nav-sub {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 5;
  min-width: 210px;
  max-height: calc(100dvh - 80px);
  padding-top: 18px;
  overflow-y: auto;
  flex-direction: column;
}

.nav-group:hover .nav-sub,
.nav-group:focus-within .nav-sub {
  display: flex;
}

.nav-sub a {
  padding: 10px 14px;
  background: #000;
  border: 1px solid #222;
  border-bottom: none;
  white-space: nowrap;
}

.nav-sub a:last-child {
  border-bottom: 1px solid #222;
}

.socials {
  display: flex;
  align-items: center;
  gap: 12px;
}

.socials a {
  color: #aaa;
  text-decoration: none;
  font-size: 14px;
  white-space: nowrap;
}

.socials a:hover {
  color: #fff;
}

.language {
  width: 130px;
  min-width: 0;
  max-width: 130px;
  overflow: hidden;
  color: #aaa;
  background: #000;
  border: 1px solid #333;
  padding: 6px 8px;
  border-radius: 4px;
  text-overflow: ellipsis;
  white-space: normal;
}

.language option {
  white-space: normal;
  overflow-wrap: anywhere;
}

@media (max-width: 1100px) {
  nav {
    flex-wrap: wrap;
    align-items: center;
    padding: 14px 16px;
    gap: 12px;
  }

  .menu-toggle {
    display: inline-flex;
  }

  .nav-links {
    display: none;
    order: 3;
    align-self: auto;
    width: 100%;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    border-top: 1px solid #222;
  }

  .nav-links--open {
    display: flex;
    max-height: calc(100dvh - 168px);
    overflow-y: auto;
  }

  .nav-links > a,
  .nav-group {
    display: flex;
  }

  .nav-group {
    flex-direction: column;
    align-items: stretch;
  }

  .nav-links > a,
  .nav-group > a {
    padding: 14px 0;
    border-bottom: 1px solid #1a1a1a;
  }

  .nav-group > a::after {
    content: none;
  }

  .nav-sub,
  .nav-group:hover .nav-sub,
  .nav-group:focus-within .nav-sub {
    display: flex;
    position: static;
    min-width: 0;
    max-height: none;
    padding-top: 0;
    overflow: visible;
    background: transparent;
    border: none;
  }

  .nav-sub a {
    padding: 12px 0 12px 16px;
    color: #888;
    background: transparent;
    white-space: normal;
    border: none;
    border-bottom: 1px solid #1a1a1a;
  }

  .nav-sub a.router-link-active {
    color: #fff;
  }

  .socials {
    width: 100%;
    order: 4;
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  .language {
    width: 100%;
    max-width: none;
  }
}
</style>

<template>
  <div class="jworld-app">
    <div v-if="!session" class="jworld-join">
      <form class="jworld-join-card" @submit.prevent="submitAuth">
        <h1>jWorld</h1>
        <p>
          Private Earth sim. Create an account with the invite code, then sign
          in from any device.
        </p>
        <div class="jworld-auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :class="{ 'is-active': authMode === 'login' }"
            :aria-selected="authMode === 'login'"
            @click="authMode = 'login'"
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            :class="{ 'is-active': authMode === 'register' }"
            :aria-selected="authMode === 'register'"
            @click="authMode = 'register'"
          >
            Register
          </button>
          <button
            type="button"
            role="tab"
            :class="{ 'is-active': authMode === 'reset' }"
            :aria-selected="authMode === 'reset'"
            @click="authMode = 'reset'"
          >
            Reset
          </button>
        </div>
        <label v-if="authMode === 'register' || authMode === 'reset'">
          Invite code
          <input
            v-model="inviteCode"
            type="password"
            autocomplete="off"
            required
          />
        </label>
        <label>
          Display name
          <input
            v-model="displayName"
            type="text"
            maxlength="40"
            autocomplete="username"
            required
          />
        </label>
        <label>
          Password
          <input
            v-model="password"
            type="password"
            minlength="6"
            :autocomplete="authMode === 'login' ? 'current-password' : 'new-password'"
            required
          />
        </label>
        <button class="jw-btn" type="submit" :disabled="joining">
          {{
            joining
              ? "Please wait…"
              : authMode === "login"
                ? "Sign in"
                : authMode === "reset"
                  ? "Reset password"
                  : "Create account"
          }}
        </button>
        <p v-if="joinError" class="jw-error">{{ joinError }}</p>
        <p v-if="!configured" class="jw-error">
          supabase isn't set up. set VITE_SUPABASE_URL and
          VITE_SUPABASE_ANON_KEY.
        </p>
      </form>
    </div>

    <div v-else class="jworld-shell">
      <aside
        class="jworld-sidebar"
        :class="{ 'is-open': listOpen }"
        :inert="narrowLayout && !listOpen"
      >
        <header>
          <div class="jworld-sidebar-title">
            <h1>{{ worldName }}</h1>
            <button
              v-if="narrowLayout"
              class="jw-btn jw-btn--ghost jw-btn--small"
              type="button"
              @click="listOpen = false"
            >
              Close
            </button>
          </div>
          <p>
            Playing as {{ session.displayName
            }}{{ session.isAdmin ? " · admin" : "" }}
          </p>
        </header>
        <div
          v-if="session && session.hasPassword === false"
          class="jworld-password-banner"
        >
          <p>set a password so you can sign in from your other devices too.</p>
          <input
            v-model="newPassword"
            type="password"
            minlength="6"
            placeholder="New password (6+)"
            autocomplete="new-password"
          />
          <button
            class="jw-btn"
            type="button"
            :disabled="passwordSaving"
            @click="savePassword"
          >
            {{ passwordSaving ? "Saving…" : "Save password" }}
          </button>
          <p v-if="passwordError" class="jw-error">{{ passwordError }}</p>
        </div>
        <div class="jworld-sidebar-actions">
          <button class="jw-btn" type="button" @click="startCreate">
            Create country
          </button>
          <button
            class="jw-btn jw-btn--ghost"
            type="button"
            title="Click inside a real-world outline"
            @click="snapLoading || snapActive ? cancelSnap() : startSnapCreate()"
          >
            {{
              snapLoading
                ? "Cancel loading…"
                : snapActive
                  ? "Cancel snap"
                  : "Snap to shape"
            }}
          </button>
          <p class="jw-beta-note">
            snap grabs the whole real country, so click inside its outline. the coastlines are simplified, so drag the handles around before you save. on a phone, draw keeps the map still and pan moves it.
          </p>
          <button class="jw-btn jw-btn--ghost" type="button" @click="leave">
            Sign out
          </button>
        </div>
        <div class="jworld-list-filters" role="group" aria-label="Filter countries">
          <button
            type="button"
            :class="{ 'is-active': listFilter === 'all' }"
            @click="listFilter = 'all'"
          >
            All
          </button>
          <button
            type="button"
            :class="{ 'is-active': listFilter === 'mine' }"
            @click="listFilter = 'mine'"
          >
            Mine
          </button>
          <button
            type="button"
            :class="{ 'is-active': listFilter === 'others' }"
            @click="listFilter = 'others'"
          >
            Others
          </button>
        </div>
        <div class="jworld-country-search">
          <input
            v-model="countrySearch"
            type="search"
            placeholder="Search countries…"
            autocomplete="off"
            aria-label="Search countries"
          />
        </div>
        <ul class="jworld-country-list">
          <li v-if="!countries.length && !loadError">
            <button type="button" disabled>No countries yet</button>
          </li>
          <li v-else-if="!filteredCountries.length">
            <button type="button" disabled>No matches</button>
          </li>
          <li v-for="c in filteredCountries" :key="c.id">
            <button
              type="button"
              :class="{ 'is-active': selectedId === c.id }"
              @click="selectCountry(c)"
            >
              <span class="jw-country-row">
                <span class="jw-country-flag" aria-hidden="true">
                  <img
                    v-if="flagUrl(c)"
                    :src="flagUrl(c)"
                    :alt="''"
                    loading="lazy"
                  />
                </span>
                <span class="jw-country-text">
                  {{ c.official_name }}
                  <span class="meta">
                    {{ c.owner_display_name
                    }}{{
                      c.owner_member_id === session.memberId
                        ? " · you"
                        : session.isAdmin
                          ? " · admin edit"
                          : ""
                    }}
                  </span>
                </span>
              </span>
            </button>
          </li>
        </ul>
        <p v-if="loadError" class="jw-error jw-error--pad">
          {{ loadError }}
        </p>
      </aside>

      <button
        v-if="narrowLayout && listOpen"
        class="jworld-sheet-backdrop"
        type="button"
        aria-label="Close country list"
        @click="listOpen = false"
      />

      <div class="jworld-map-wrap">
        <div ref="mapEl" class="jworld-map" />
        <div
          v-if="narrowLayout || touchSession"
          class="jworld-touch-bar"
        >
          <button
            v-if="narrowLayout"
            class="jw-btn jw-btn--ghost jw-btn--small"
            type="button"
            :aria-expanded="listOpen"
            @click="listOpen = !listOpen"
          >
            Countries
          </button>
          <button
            v-if="narrowLayout && !touchSession"
            class="jw-btn jw-btn--small"
            type="button"
            @click="startCreate"
          >
            Create country
          </button>
          <button
            v-if="narrowLayout && !touchSession"
            class="jw-btn jw-btn--ghost jw-btn--small"
            type="button"
            @click="snapLoading || snapActive ? cancelSnap() : startSnapCreate()"
          >
            {{
              snapLoading
                ? "Cancel loading…"
                : snapActive
                  ? "Cancel snap"
                  : "Snap to shape"
            }}
          </button>
          <div
            v-if="touchSession"
            class="jworld-gesture"
            role="group"
            aria-label="Draw or pan"
          >
            <button
              type="button"
              :class="{ 'is-active': gesture === 'draw' }"
              :aria-pressed="gesture === 'draw'"
              @click="setGesture('draw')"
            >
              Draw
            </button>
            <button
              type="button"
              :class="{ 'is-active': gesture === 'pan' }"
              :aria-pressed="gesture === 'pan'"
              @click="setGesture('pan')"
            >
              Pan
            </button>
          </div>
          <button
            v-if="polygonActive && drawPointCount >= 3"
            class="jw-btn jw-btn--small"
            type="button"
            @click="closeShape"
          >
            Close shape
          </button>
        </div>
        <div class="jworld-map-banner">
          <div v-if="remoteNotice" class="jworld-remote-notice">
            <span>{{ remoteNotice }}</span>
            <button type="button" @click="remoteNotice = ''">Dismiss</button>
          </div>
          <span v-if="banner" class="jworld-toast">{{ banner }}</span>
          <div class="jworld-map-actions">
            <button
              v-if="mapMarkerMode === 'river'"
              class="jw-btn"
              type="button"
              :disabled="saving"
              @click="finishMapRiver"
            >
              Finish river
            </button>
            <button
              v-if="mapMarkerMode"
              class="jw-btn jw-btn--ghost"
              type="button"
              :disabled="saving"
              @click="cancelMapMarkerMode"
            >
              Cancel marker
            </button>
            <button
              v-if="selected && canEdit(selected)"
              class="jw-btn jw-btn--ghost"
              type="button"
              @click="editBorders(selected)"
            >
              Edit borders
            </button>
            <button
              v-if="selected && canEdit(selected)"
              class="jw-btn jw-btn--ghost"
              type="button"
              @click="addTerritory(selected)"
            >
              Add territory
            </button>
            <button
              v-if="selected && canEdit(selected) && !drawing"
              class="jw-btn jw-btn--ghost"
              type="button"
              :disabled="saving"
              @click="togglePlaceCapital"
            >
              {{
                placingCapital
                  ? "Cancel capital"
                  : capitalPointOf(selected)
                    ? "Move capital"
                    : "Set capital"
              }}
            </button>
            <button
              v-if="selected"
              class="jw-btn jw-btn--ghost"
              type="button"
              @click="openWiki(selected)"
            >
              Open wiki
            </button>
            <button
              v-if="(draftGeometry || editingCountryId) && !addingTerritory"
              class="jw-btn"
              type="button"
              @click="openSavePanel"
            >
              {{ editingCountryId ? "Save borders" : "Name & save" }}
            </button>
            <button
              v-if="drawing"
              class="jw-btn jw-btn--ghost"
              type="button"
              @click="cancelDrawing"
            >
              Cancel
            </button>
            <details
              v-if="selected && (canEdit(selected) || session?.isAdmin)"
              class="jworld-more"
            >
              <summary class="jw-btn jw-btn--ghost">More</summary>
              <div class="jworld-more-menu">
                <button
                  v-if="canEdit(selected) && capitalPointOf(selected) && !placingCapital"
                  class="jw-btn jw-btn--ghost"
                  type="button"
                  :disabled="saving"
                  @click="clearCapital(selected)"
                >
                  Clear capital
                </button>
                <button
                  v-if="canEdit(selected)"
                  class="jw-btn jw-btn--ghost"
                  type="button"
                  :disabled="saving"
                  @click="beginMapLabel"
                >
                  Add label
                </button>
                <button
                  v-if="canEdit(selected)"
                  class="jw-btn jw-btn--ghost"
                  type="button"
                  :disabled="saving"
                  @click="beginMapRiver"
                >
                  Add river
                </button>
                <button
                  v-if="canEdit(selected)"
                  class="jw-btn jw-btn--ghost"
                  type="button"
                  :disabled="saving"
                  @click="clearMapMarkers"
                >
                  Clear map markers
                </button>
                <button
                  v-if="canEdit(selected) && canMerge(selected)"
                  class="jw-btn jw-btn--ghost"
                  type="button"
                  @click="openMerge(selected)"
                >
                  Merge territories
                </button>
                <button
                  v-if="canEdit(selected)"
                  class="jw-btn jw-btn--ghost"
                  type="button"
                  @click="
                    snapLoading || snapActive
                      ? cancelSnap()
                      : snapTerritory(selected)
                  "
                >
                  {{
                    snapLoading
                      ? "Cancel loading…"
                      : snapActive
                        ? "Cancel snap"
                        : "Snap territory"
                  }}
                </button>
                <TransferOwnership
                  v-if="session?.isAdmin"
                  :token="session.token"
                  :country="selected"
                  :disabled="saving"
                  @transferred="onOwnershipTransferred"
                />
              </div>
            </details>
          </div>
        </div>

        <div v-if="showSavePanel" class="jworld-create-panel">
          <h2>{{ editingCountryId ? "Save borders" : "New country" }}</h2>
          <p v-if="!editingCountryId" class="jworld-toast jw-create-hint">
            name it and save. you can fill in the wiki later.
          </p>
          <button
            v-if="editingCountryId"
            class="jw-btn jw-btn--ghost jw-revert"
            type="button"
            @click="revertBorders"
          >
            Revert borders
          </button>
          <CountryForm
            :country="formCountry"
            :geometry="draftGeometry || formCountry?.geometry || null"
            :saving="saving"
            :pending-flag-file="pendingFlag"
            :variant="editingCountryId ? 'borders' : 'create'"
            :submit-label="editingCountryId ? 'Save borders' : 'Create country'"
            @flag-change="pendingFlag = $event"
            @submit="saveCountry"
            @cancel="closeSavePanel"
          />
          <p v-if="overlapWarning" class="jworld-toast jw-overlap">
            {{ overlapWarning }}
          </p>
          <p v-if="saveError" class="jw-error">{{ saveError }}</p>
        </div>
      </div>
    </div>

    <div
      v-if="mergePrompt"
      class="jworld-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Merge territories"
    >
      <form class="jworld-modal-card" @submit.prevent="confirmMerge">
        <h2>Merge territories</h2>
        <p>what should the merged territory be called?</p>
        <label>
          Territory name
          <input
            v-model="mergeNameDraft"
            type="text"
            maxlength="80"
            required
            autofocus
          />
        </label>
        <p v-if="mergeError" class="jw-error">{{ mergeError }}</p>
        <div class="jw-form-actions">
          <button class="jw-btn" type="submit" :disabled="mergeSaving">
            {{ mergeSaving ? "Merging…" : "Merge" }}
          </button>
          <button
            class="jw-btn jw-btn--ghost"
            type="button"
            @click="closeMerge"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>

    <div
      v-if="territoryPrompt"
      class="jworld-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Name territory"
    >
      <form class="jworld-modal-card" @submit.prevent="confirmTerritoryName">
        <h2>Name this territory</h2>
        <p>
          it'll show up as “name ({{ territoryPrompt.countryName }})”.
        </p>
        <label>
          Territory name
          <input
            v-model="territoryNameDraft"
            type="text"
            maxlength="80"
            required
          />
        </label>
        <div class="jw-form-actions">
          <button class="jw-btn" type="submit">Add territory</button>
          <button
            class="jw-btn jw-btn--ghost"
            type="button"
            @click="cancelTerritoryName"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import "./jworld.css";
import CountryForm from "./CountryForm.vue";
import TransferOwnership from "./TransferOwnership.vue";
import { createJworldMap, mergeGeometries } from "./map.js";
import {
  capitalLabelOf,
  capitalPointOf,
  withCapitalPoint,
} from "./capital.js";
import {
  countryToPayload,
  emptyCountryPayload,
} from "./countryFields.js";
import {
  mapMarkersOf,
  withMapLabel,
  withMapRiver,
} from "./mapMarkers.js";
import { withCalculatedArea } from "./geometryArea.js";
import { savableGeometryError } from "./geometry.js";
import { coveredCountryNames } from "./overlap.js";
import {
  clearSession,
  loadSession,
  saveSession,
} from "./session.js";
import {
  countriesStamp,
  createCountry,
  flagPublicUrl,
  getCountry,
  isJworldConfigured,
  joinWorld,
  listMapCountries,
  loadWorldMeta,
  loginWorld,
  logoutWorld,
  resetWorldPassword,
  setWorldPassword,
  deleteReplacedFlag,
  updateCountry,
  uploadFlag,
} from "./supabase.js";
import {
  mergeTerritoryGroups,
  syncTerritoryGroups,
  territoryGroups,
  withTerritoryGroups,
  withTerritoryNames,
} from "./territories.js";

const router = useRouter();
const configured = isJworldConfigured();
const session = ref(loadSession());
const authMode = ref("login");
const inviteCode = ref("");
const displayName = ref("");
const password = ref("");
const joining = ref(false);
const joinError = ref("");
const newPassword = ref("");
const passwordSaving = ref(false);
const passwordError = ref("");
const worldName = ref("jWorld");
const countries = ref([]);
const countrySearch = ref("");
const listFilter = ref("all");
const loadError = ref("");
const mapEl = ref(null);
const selectedId = ref(null);
const banner = ref("click a country, or draw your own with the polygon tool.");
const remoteNotice = ref("");
const draftGeometry = ref(null);
const editingCountryId = ref(null);
const addingTerritory = ref(false);
const toolActive = ref(false);
const snapLoading = ref(false);
const snapActive = ref(false);
const mergePrompt = ref(false);
const mergeNameDraft = ref("");
const mergeError = ref("");
const mergeSaving = ref(false);
const showSavePanel = ref(false);
const saving = ref(false);
const saveError = ref("");
const pendingFlag = ref(null);
const formSeed = ref(emptyCountryPayload());
const borderBaseline = ref(null);
const editBaselineUpdatedAt = ref(null);
const territoryPrompt = ref(null);
const territoryNameDraft = ref("");
const placingCapital = ref(false);
const coarsePointer = ref(false);
const narrowLayout = ref(false);
const listOpen = ref(false);
const touchSession = ref(false);
const polygonActive = ref(false);
const gesture = ref("off");
const drawPointCount = ref(0);
const mapMarkerMode = ref("");
let placingCountryId = null;
let territoryNameWait = null;
let pollTimer = null;
let lastStamp = "";
let stampReady = false;

let mapApi = null;
let activeDrawer = null;

const selected = computed(
  () => countries.value.find((c) => c.id === selectedId.value) || null,
);

const filteredCountries = computed(() => {
  const q = countrySearch.value.trim().toLowerCase();
  let list = countries.value || [];
  if (listFilter.value === "mine") list = list.filter((c) => isMine(c));
  else if (listFilter.value === "others") list = list.filter((c) => !isMine(c));
  if (!q) return list;
  return list.filter((c) => {
    const name = String(c.official_name || "").toLowerCase();
    const common = String(c.common_names || "").toLowerCase();
    const owner = String(c.owner_display_name || "").toLowerCase();
    return name.includes(q) || common.includes(q) || owner.includes(q);
  });
});

function flagUrl(country) {
  return flagPublicUrl(country?.flag_path);
}

const formCountry = computed(() => {
  if (editingCountryId.value) {
    const existing = countries.value.find((c) => c.id === editingCountryId.value);
    return existing || formSeed.value;
  }
  return formSeed.value;
});

function isMine(country) {
  return session.value && country?.owner_member_id === session.value.memberId;
}

function canEdit(country) {
  return Boolean(session.value?.isAdmin || isMine(country));
}

function canMerge(country) {
  if (!canEdit(country)) return false;
  return (
    territoryGroups(
      country.geometry,
      country.geography?.territories,
      country.official_name,
    ).length > 1
  );
}

const drawing = computed(
  () =>
    toolActive.value ||
    snapLoading.value ||
    snapActive.value ||
    addingTerritory.value ||
    Boolean(editingCountryId.value) ||
    Boolean(draftGeometry.value),
);

const overlapWarning = computed(() => {
  if (!showSavePanel.value) return "";
  const geometry = draftGeometry.value || formCountry.value?.geometry;
  if (!geometry) return "";
  const names = coveredCountryNames(
    geometry,
    countries.value,
    editingCountryId.value,
  );
  if (!names.length) return "";
  const shown = names.slice(0, 4).join(", ");
  const extra = names.length > 4 ? `, and ${names.length - 4} more` : "";
  return `This covers part of ${shown}${extra}. You can still save.`;
});

function applySession(data) {
  saveSession(data);
  session.value = data;
}

async function submitAuth() {
  joining.value = true;
  joinError.value = "";
  const result =
    authMode.value === "login"
      ? await loginWorld(displayName.value, password.value)
      : authMode.value === "reset"
        ? await resetWorldPassword(
            inviteCode.value,
            displayName.value,
            password.value,
          )
        : await joinWorld(inviteCode.value, displayName.value, password.value);
  joining.value = false;
  if (result.error) {
    joinError.value = result.error;
    return;
  }
  applySession(result.data);
  password.value = "";
  await nextTick();
  await bootMap();
}

async function savePassword() {
  if (!session.value) return;
  passwordSaving.value = true;
  passwordError.value = "";
  const { data, error } = await setWorldPassword(
    session.value.token,
    newPassword.value,
  );
  passwordSaving.value = false;
  if (error) {
    passwordError.value = error;
    return;
  }
  applySession(data);
  newPassword.value = "";
}

async function leave() {
  bootToken += 1;
  stopPolling();
  endTouchDraw();
  const token = session.value?.token;
  clearSession();
  session.value = null;
  addingTerritory.value = false;
  snapLoading.value = false;
  snapActive.value = false;
  placingCapital.value = false;
  placingCountryId = null;
  editingCountryId.value = null;
  borderBaseline.value = null;
  editBaselineUpdatedAt.value = null;
  showSavePanel.value = false;
  teardownMap();
  if (token) await logoutWorld(token);
}

let bootToken = 0;

function sessionExpired(error) {
  return /session expired|invalid session token/i.test(error || "");
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function startPolling() {
  stopPolling();
  stampReady = false;
  lastStamp = "";
  pollTimer = setInterval(() => {
    pollForChanges();
  }, 15000);
}

async function pollForChanges() {
  if (!session.value || saving.value || document.hidden) return;
  const { data, error } = await countriesStamp(session.value.token);
  if (error) {
    if (sessionExpired(error)) {
      joinError.value = error;
      await leave();
    }
    return;
  }
  if (!data) return;
  const stamp = `${data.count}:${data.latest || ""}`;
  if (!stampReady) {
    stampReady = true;
    lastStamp = stamp;
    return;
  }
  if (stamp === lastStamp) return;
  lastStamp = stamp;
  const editingId = editingCountryId.value;
  const result = await refreshCountries();
  if (result?.conflict && editingId && showSavePanel.value) {
    remoteNotice.value =
      "someone else just saved this country. close the panel and edit again so you don't save over them.";
  } else if (!editingId && !addingTerritory.value && !snapActive.value) {
    remoteNotice.value = "someone else saved a country, the map has their new borders.";
  }
}

async function ensureFullCountry(id) {
  const existing = countries.value.find((c) => c.id === id);
  if (existing && Object.prototype.hasOwnProperty.call(existing, "lore")) {
    return existing;
  }
  const { data, error } = await getCountry(session.value?.token, id);
  if (error) throw new Error(error);
  const idx = countries.value.findIndex((c) => c.id === id);
  if (idx >= 0) {
    const next = countries.value.slice();
    next[idx] = data;
    countries.value = next;
  }
  return data;
}

async function refreshCountries() {
  const { data, error } = await listMapCountries(session.value?.token);
  if (error) {
    if (sessionExpired(error)) {
      joinError.value = error;
      await leave();
      return;
    }
    loadError.value = error;
    return;
  }
  loadError.value = "";
  const editingId = showSavePanel.value ? editingCountryId.value : null;
  const previous = countries.value;
  const baseline = editBaselineUpdatedAt.value;
  let conflict = false;
  countries.value = (data || []).map((row) => {
    if (!editingId || row.id !== editingId) return row;
    if (baseline && row.updated_at && row.updated_at !== baseline) conflict = true;
    const kept = previous.find((c) => c.id === row.id);
    if (kept) return kept;
    return row;
  });
  const stats = mapApi?.setCountries(
    countries.value,
    session.value?.memberId,
    session.value?.isAdmin,
  );
  mapApi?.setSelected(selectedId.value);
  if (stats && stats.total > 0 && stats.rendered === 0) {
    banner.value = `loaded ${stats.total} countries but none of them have borders to draw. re-save the borders on each one.`;
  } else if (stats && stats.skipped > 0) {
    banner.value = `showing ${stats.rendered}/${stats.total} countries (${stats.skipped} have no borders).`;
  }
  return { conflict };
}

async function bootMap() {
  const myBoot = ++bootToken;
  const meta = await loadWorldMeta();
  if (meta.data?.name) worldName.value = meta.data.name;

  await nextTick();
  if (!mapEl.value || myBoot !== bootToken) return;

  teardownMap();
  if (myBoot !== bootToken) return;

  mapApi = createJworldMap(mapEl.value, {
    onCountryClick: (country) => {
      if (placingCapital.value) return;
      selectedId.value = country.id;
      banner.value = `${country.official_name} · ${country.owner_display_name}`;
    },
    onDrawProgress: (count) => {
      drawPointCount.value = count;
    },
    onDrawCreated: (geometry) => {
      endTouchDraw();
      if (addingTerritory.value && editingCountryId.value) {
        commitAddedTerritory(geometry);
        return;
      }
      draftGeometry.value = geometry;
      if (!editingCountryId.value) {
        formSeed.value = emptyCountryPayload();
        showSavePanel.value = true;
        banner.value = "nice. now name your country and save.";
      } else {
        banner.value = "borders changed, hit Save borders when you're done.";
        ensureFullCountry(editingCountryId.value)
          .catch((err) => {
            banner.value = err.message || "couldn't load this country.";
          })
          .finally(() => {
            showSavePanel.value = true;
          });
      }
    },
    onDrawEdited: async (geometry) => {
      addingTerritory.value = false;
      draftGeometry.value = geometry;
      if (editingCountryId.value) {
        try {
          await ensureFullCountry(editingCountryId.value);
        } catch (err) {
          banner.value = err.message || "couldn't load this country.";
        }
      }
      banner.value = "borders edited, save whenever you're ready.";
      showSavePanel.value = true;
    },
  });
  mapApi.enableDrawing();
  await refreshCountries();
  if (myBoot !== bootToken) return;
  mapApi.invalidateSize();
  setTimeout(() => {
    if (myBoot === bootToken) mapApi?.invalidateSize();
  }, 200);
  if (myBoot === bootToken) startPolling();
}

function stopPlacingCapital() {
  placingCapital.value = false;
  placingCountryId = null;
  mapApi?.cancelPlaceCapital?.();
}

function teardownMap() {
  stopPolling();
  stopPlacingCapital();
  if (activeDrawer) {
    try {
      activeDrawer.disable();
    } catch {
      /* ignore */
    }
    activeDrawer = null;
  }
  mapApi?.destroy();
  mapApi = null;
}

function cancelSnap() {
  snapLoading.value = false;
  snapActive.value = false;
  mapApi?.endSnapToShape?.();
  banner.value = "snap cancelled.";
}

function focusMapForDraw() {
  if (narrowLayout.value) listOpen.value = false;
}

function beginTouchDraw(message) {
  focusMapForDraw();
  if (!coarsePointer.value) return false;
  touchSession.value = true;
  gesture.value = "draw";
  drawPointCount.value = 0;
  mapApi?.setTouchGesture?.("draw");
  if (message) banner.value = message;
  return true;
}

function endTouchDraw() {
  touchSession.value = false;
  polygonActive.value = false;
  gesture.value = "off";
  drawPointCount.value = 0;
  mapApi?.setTouchGesture?.("off");
}

function setGesture(mode) {
  if (!touchSession.value) return;
  gesture.value = mode === "pan" ? "pan" : "draw";
  mapApi?.setTouchGesture?.(gesture.value);
  if (gesture.value === "pan") {
    banner.value = "pan and pinch to move. switch back to draw to keep going.";
    return;
  }
  banner.value = polygonActive.value
    ? "tap to drop points. the big yellow and red point closes the country."
    : "drag the corners. draw keeps the map still.";
}

function closeShape() {
  if (!polygonActive.value || drawPointCount.value < 3) return;
  try {
    activeDrawer?.completeShape?.();
  } catch {
    /* the drawer already closed */
  }
}

function cancelDrawing() {
  stopPlacingCapital();
  endTouchDraw();
  toolActive.value = false;
  snapLoading.value = false;
  snapActive.value = false;
  addingTerritory.value = false;
  showSavePanel.value = false;
  saveError.value = "";
  draftGeometry.value = null;
  editingCountryId.value = null;
  borderBaseline.value = null;
  editBaselineUpdatedAt.value = null;
  pendingFlag.value = null;
  mapApi?.clearDraw();
  banner.value = "cancelled. the saved country didn't change.";
}

function startCreate() {
  stopPlacingCapital();
  toolActive.value = true;
  editingCountryId.value = null;
  addingTerritory.value = false;
  snapLoading.value = false;
  snapActive.value = false;
  draftGeometry.value = null;
  pendingFlag.value = null;
  formSeed.value = emptyCountryPayload();
  showSavePanel.value = false;
  mapApi?.endSnapToShape?.();
  banner.value =
    "click to drop points. the yellow/red one is the start, click it again to close the shape.";
  focusMapForDraw();
  activeDrawer = mapApi?.beginNewCountry() || null;
  polygonActive.value = Boolean(activeDrawer);
  beginTouchDraw(
    "tap to drop points. draw keeps the map still. the big yellow and red point closes the country.",
  );
}

function snapGuard() {
  return {
    onMiss: () => {
      banner.value = "that's water. click inside one of the yellow outlines.";
    },
    onApproximate: (hit) => {
      banner.value = `that's close to ${hit.name}. click inside the yellow fill so you don't save the wrong outline.`;
    },
    onLowResolution: () => {
      banner.value =
        "these outlines are too rough to save as borders, so draw the country yourself.";
    },
  };
}

async function startSnapCreate() {
  stopPlacingCapital();
  toolActive.value = true;
  editingCountryId.value = null;
  addingTerritory.value = false;
  draftGeometry.value = null;
  pendingFlag.value = null;
  formSeed.value = emptyCountryPayload();
  showSavePanel.value = false;
  snapLoading.value = true;
  snapActive.value = false;
  endTouchDraw();
  focusMapForDraw();
  banner.value = "loading real-world outlines…";

  try {
    await mapApi?.beginSnapToShape({
      ...snapGuard(),
      onReady: () => {
        snapLoading.value = false;
        snapActive.value = true;
        banner.value =
          "click inside a yellow outline. you get the whole country, not just one island.";
      },
      onSelect: (hit) => {
        snapLoading.value = false;
        snapActive.value = false;
        editingCountryId.value = null;
        borderBaseline.value = null;
        editBaselineUpdatedAt.value = null;
        draftGeometry.value = hit.geometry;
        const placeName = hit.name || "";
        formSeed.value = withTerritoryNames(
          {
            ...emptyCountryPayload(),
            official_name: placeName,
          },
          [placeName],
        );
        showSavePanel.value = true;
        banner.value = `snapped to ${hit.name}. drag the handles if the coast looks too rough, then save.`;
        mapApi?.loadCountryIntoDraw?.({
          id: "snap-draft",
          geometry: hit.geometry,
          flag_path: null,
          owner_member_id: session.value?.memberId,
        });
      },
    });
  } catch (err) {
    toolActive.value = false;
    snapLoading.value = false;
    snapActive.value = false;
    banner.value = err.message || "couldn't load the world outlines.";
  }
}

async function editBorders(country) {
  if (!canEdit(country)) return;
  stopPlacingCapital();
  let full = country;
  try {
    full = await ensureFullCountry(country.id);
  } catch (err) {
    banner.value = err.message || "couldn't load this country.";
    return;
  }
  toolActive.value = true;
  editingCountryId.value = full.id;
  addingTerritory.value = false;
  borderBaseline.value = full.geometry;
  editBaselineUpdatedAt.value = full.updated_at || null;
  draftGeometry.value = full.geometry;
  pendingFlag.value = null;
  showSavePanel.value = false;
  polygonActive.value = false;
  banner.value =
    "drag the corners to reshape. the yellow/red point is where the ring starts. hit Save borders when you're done.";
  focusMapForDraw();
  mapApi?.loadCountryIntoDraw(full);
  mapApi?.focusCountry(full);
  beginTouchDraw("drag the corners. draw keeps the map still, pan moves it.");
}

function revertBorders() {
  if (!editingCountryId.value || !borderBaseline.value) return;
  draftGeometry.value = borderBaseline.value;
  const country = countries.value.find((c) => c.id === editingCountryId.value);
  if (country) {
    mapApi?.loadCountryIntoDraw({
      ...country,
      geometry: borderBaseline.value,
    });
  }
  banner.value = "back to the saved borders.";
}

function addTerritory(country) {
  if (!canEdit(country)) return;
  stopPlacingCapital();
  toolActive.value = true;
  editingCountryId.value = country.id;
  addingTerritory.value = true;
  editBaselineUpdatedAt.value = country.updated_at || null;
  snapLoading.value = false;
  snapActive.value = false;
  draftGeometry.value = null;
  pendingFlag.value = null;
  showSavePanel.value = false;
  mapApi?.endSnapToShape?.();
  banner.value =
    "draw the extra territory. click the yellow/red start point to close it and it saves.";
  focusMapForDraw();
  activeDrawer = mapApi?.beginAddTerritory() || null;
  polygonActive.value = Boolean(activeDrawer);
  beginTouchDraw(
    "tap the extra land. the big yellow and red point closes it.",
  );
}

async function snapTerritory(country) {
  if (!canEdit(country)) return;
  stopPlacingCapital();
  toolActive.value = true;
  editingCountryId.value = country.id;
  addingTerritory.value = true;
  editBaselineUpdatedAt.value = country.updated_at || null;
  draftGeometry.value = null;
  pendingFlag.value = null;
  showSavePanel.value = false;
  snapLoading.value = true;
  snapActive.value = false;
  endTouchDraw();
  focusMapForDraw();
  banner.value = "loading real-world outlines…";

  try {
    await mapApi?.beginSnapToShape({
      ...snapGuard(),
      onReady: () => {
        snapLoading.value = false;
        snapActive.value = true;
        banner.value = `click inside a yellow outline to add that land to ${country.official_name}.`;
      },
      onSelect: (hit) => {
        snapLoading.value = false;
        snapActive.value = false;
        banner.value = `snapping ${hit.name} onto ${country.official_name}…`;
        commitAddedTerritory(hit.partGeometry || hit.geometry, hit.name || "");
      },
    });
  } catch (err) {
    toolActive.value = false;
    snapLoading.value = false;
    snapActive.value = false;
    addingTerritory.value = false;
    editingCountryId.value = null;
    banner.value = err.message || "couldn't load the world outlines.";
  }
}

function askTerritoryName(countryName) {
  territoryNameDraft.value = "";
  territoryPrompt.value = { countryName };
  return new Promise((resolve) => {
    territoryNameWait = resolve;
  });
}

function confirmTerritoryName() {
  const name = territoryNameDraft.value.trim();
  territoryPrompt.value = null;
  const resolve = territoryNameWait;
  territoryNameWait = null;
  resolve?.(name);
}

function cancelTerritoryName() {
  territoryPrompt.value = null;
  const resolve = territoryNameWait;
  territoryNameWait = null;
  resolve?.(null);
}

async function commitAddedTerritory(newPolygon, territoryName = "") {
  const country = countries.value.find((c) => c.id === editingCountryId.value);
  if (!session.value || !country) {
    addingTerritory.value = false;
    return;
  }

  let placeName = String(territoryName || "").trim();
  if (!placeName) {
    placeName = await askTerritoryName(country.official_name);
    if (placeName == null) {
      addingTerritory.value = false;
      endTouchDraw();
      banner.value = "territory cancelled.";
      mapApi?.clearDraw();
      return;
    }
  }

  saving.value = true;
  saveError.value = "";
  banner.value = "saving the new territory…";

  try {
    const full = await ensureFullCountry(country.id);
    const merged = mergeGeometries(full.geometry, newPolygon);
    if (!merged) throw new Error("couldn't merge the territory shapes.");
    const borderError = savableGeometryError(merged);
    if (borderError) throw new Error(borderError);

    const groups = syncTerritoryGroups(
      merged,
      territoryGroups(
        full.geometry,
        full.geography?.territories,
        full.official_name,
      ),
      full.official_name,
    );
    const last = groups[groups.length - 1];
    if (last && !String(last.name || "").trim()) last.name = placeName;

    const payload = withTerritoryGroups(
      withCalculatedArea(countryToPayload(full), merged),
      groups,
    );
    const { error } = await updateCountry(
      session.value.token,
      full.id,
      payload,
      merged,
      editBaselineUpdatedAt.value || full.updated_at || null,
    );
    if (error) throw new Error(error);

    addingTerritory.value = false;
    editingCountryId.value = null;
    draftGeometry.value = null;
    showSavePanel.value = false;
    mapApi?.clearDraw();
    banner.value = placeName
      ? `Added ${placeName} to ${country.official_name}.`
      : `Added territory to ${country.official_name}.`;
    await refreshCountries();
    mapApi?.focusCountry({ ...country, geometry: merged });
  } catch (err) {
    banner.value = err.message || "couldn't add the territory.";
    saveError.value = err.message || "couldn't add the territory.";
  } finally {
    saving.value = false;
  }
}

async function openWiki(country) {
  if (!country?.id) {
    banner.value = "pick a country first.";
    return;
  }
  try {
    await router.push({ name: "jworld-country", params: { id: country.id } });
  } catch (err) {
    // Stale deploy / missing lazy chunk — full navigation picks up new assets.
    window.location.assign(`/jworld/c/${country.id}`);
  }
}

async function onOwnershipTransferred(result) {
  const name = result?.official_name || selected.value?.official_name || "the country";
  const owner = result?.owner_display_name || "new owner";
  banner.value = `${name} now belongs to ${owner}.`;
  await refreshCountries();
}

function cancelMapMarkerMode() {
  mapMarkerMode.value = "";
  mapApi?.cancelMapMarkerMode?.();
  banner.value = "map marker cancelled.";
}

function beginMapLabel() {
  const country = selected.value;
  if (!country || !canEdit(country) || saving.value) return;
  const label = window.prompt("Label to show on the map:");
  if (!label?.trim()) return;
  mapMarkerMode.value = "label";
  banner.value = `Click the map to place ${label.trim()}.`;
  mapApi?.beginPlaceMapLabel((point) => {
    mapMarkerMode.value = "";
    saveMapLabel(country.id, label.trim(), point);
  });
}

async function saveMapLabel(countryId, label, point) {
  if (!session.value || !countryId) return;
  saving.value = true;
  try {
    const full = await ensureFullCountry(countryId);
    if (!canEdit(full)) throw new Error("you can only add markers to your own country.");
    const next = withMapLabel(full, label, point);
    const payload = countryToPayload(next);
    const { error } = await updateCountry(
      session.value.token,
      full.id,
      payload,
      null,
      full.updated_at || null,
    );
    if (error) throw new Error(error);
    banner.value = `${label} saved on the map.`;
    await refreshCountries();
  } catch (err) {
    banner.value = err.message || "couldn't save the map label.";
  } finally {
    saving.value = false;
  }
}

function beginMapRiver() {
  const country = selected.value;
  if (!country || !canEdit(country) || saving.value) return;
  mapMarkerMode.value = "river";
  banner.value = "Click the map for each river point, then choose Finish river.";
  mapApi?.beginAddMapRiver();
}

async function finishMapRiver() {
  const country = selected.value;
  if (!country || !session.value) return;
  const points = mapApi?.finishMapRiver?.() || [];
  mapMarkerMode.value = "";
  if (points.length < 2) {
    banner.value = "A river needs at least two points.";
    return;
  }
  const label = window.prompt("River name:")?.trim();
  if (!label) {
    banner.value = "River cancelled.";
    return;
  }
  saving.value = true;
  try {
    const full = await ensureFullCountry(country.id);
    if (!canEdit(full)) throw new Error("you can only add markers to your own country.");
    const next = withMapRiver(full, label, points);
    const payload = countryToPayload(next);
    const { error } = await updateCountry(
      session.value.token,
      full.id,
      payload,
      null,
      full.updated_at || null,
    );
    if (error) throw new Error(error);
    banner.value = `${label} saved on the map.`;
    await refreshCountries();
  } catch (err) {
    banner.value = err.message || "couldn't save the river.";
  } finally {
    saving.value = false;
  }
}

async function clearMapMarkers() {
  const country = selected.value;
  if (!country || !canEdit(country) || saving.value) return;
  if (!mapMarkersOf(country).length) {
    banner.value = "This country has no map markers.";
    return;
  }
  if (!confirm(`Clear map markers from ${country.official_name}?`)) return;
  saving.value = true;
  try {
    const full = await ensureFullCountry(country.id);
    const next = {
      ...full,
      geography: {
        ...(full.geography && typeof full.geography === "object" ? full.geography : {}),
        map_markers: [],
      },
    };
    const payload = countryToPayload(next);
    const { error } = await updateCountry(
      session.value.token,
      full.id,
      payload,
      null,
      full.updated_at || null,
    );
    if (error) throw new Error(error);
    banner.value = "Map markers cleared.";
    await refreshCountries();
  } catch (err) {
    banner.value = err.message || "couldn't clear map markers.";
  } finally {
    saving.value = false;
  }
}

function togglePlaceCapital() {
  if (placingCapital.value) {
    stopPlacingCapital();
    banner.value = "ok, no capital.";
    return;
  }
  const country = selected.value;
  if (!country || !canEdit(country) || drawing.value || saving.value) return;
  placingCountryId = country.id;
  placingCapital.value = true;
  const label = capitalLabelOf(country);
  banner.value = label
    ? `Click the map to place ${label}.`
    : `Click the map to place the capital of ${country.official_name}. Add its name in the wiki and it shows when you zoom in.`;
  mapApi?.beginPlaceCapital((latlng) => {
    const id = placingCountryId;
    placingCapital.value = false;
    placingCountryId = null;
    saveCapitalPoint(id, latlng);
  });
}

async function saveCapitalPoint(countryId, point) {
  if (!session.value || !countryId) return;
  saving.value = true;
  banner.value = point ? "Saving capital…" : "Removing capital…";
  try {
    const full = await ensureFullCountry(countryId);
    if (!canEdit(full)) throw new Error("you can only put a capital in your own country.");
    const next = withCapitalPoint(full, point);
    const payload = countryToPayload(next);
    const { error } = await updateCountry(
      session.value.token,
      full.id,
      payload,
      null,
      full.updated_at || null,
    );
    if (error) throw new Error(error);
    const label = capitalLabelOf(next);
    if (!point) {
      banner.value = `removed ${full.official_name}'s capital.`;
    } else if (label) {
      banner.value = `${label} is on the map. the star shows up as you zoom in, and the name one step after that.`;
    } else {
      banner.value = `capital placed for ${full.official_name}. put its name in the wiki to label the star.`;
    }
    await refreshCountries();
    if (point) mapApi?.showCapital(point);
  } catch (err) {
    banner.value = err.message || "couldn't save the capital.";
  } finally {
    saving.value = false;
  }
}

function clearCapital(country) {
  if (!country || !canEdit(country) || saving.value) return;
  const label = capitalLabelOf(country);
  const what = label ? `the ${label} marker` : "the capital marker";
  if (!confirm(`Remove ${what} from ${country.official_name}? The wiki name stays.`)) {
    return;
  }
  stopPlacingCapital();
  saveCapitalPoint(country.id, null);
}

function selectCountry(country) {
  if (placingCapital.value && placingCountryId !== country.id) {
    stopPlacingCapital();
  }
  selectedId.value = country.id;
  banner.value = `${country.official_name} · ${country.owner_display_name}`;
  mapApi?.focusCountry(country);
}

async function openSavePanel() {
  if (editingCountryId.value) {
    try {
      const full = await ensureFullCountry(editingCountryId.value);
      if (!editBaselineUpdatedAt.value) {
        editBaselineUpdatedAt.value = full.updated_at || null;
      }
    } catch (err) {
      saveError.value = err.message || "couldn't load this country.";
    }
  }
  showSavePanel.value = true;
}

function openMerge(country) {
  if (!canMerge(country)) {
    banner.value = "this country is already one territory.";
    return;
  }
  selectedId.value = country.id;
  mergeNameDraft.value = country.official_name || "";
  mergeError.value = "";
  mergePrompt.value = true;
}

function closeMerge() {
  mergePrompt.value = false;
  mergeError.value = "";
  mergeSaving.value = false;
}

async function confirmMerge() {
  const country = selected.value;
  if (!session.value || !country) return;
  const name = mergeNameDraft.value.trim();
  if (!name) {
    mergeError.value = "it needs a name.";
    return;
  }
  mergeSaving.value = true;
  mergeError.value = "";
  try {
    const full = await ensureFullCountry(country.id);
    const groups = territoryGroups(
      full.geometry,
      full.geography?.territories,
      full.official_name,
    );
    if (groups.length < 2) {
      mergeError.value = "this country is already one territory.";
      return;
    }
    const merged = mergeTerritoryGroups(
      full.geometry,
      groups,
      groups.map((_, index) => index),
      name,
    );
    const payload = withTerritoryGroups(
      withCalculatedArea(countryToPayload(full), merged.geometry),
      merged.groups,
    );
    const { error } = await updateCountry(
      session.value.token,
      full.id,
      payload,
      merged.geometry,
      full.updated_at || null,
    );
    if (error) throw new Error(error);
    mergePrompt.value = false;
    banner.value = `merged into ${name}.`;
    await refreshCountries();
  } catch (err) {
    mergeError.value = err.message || "couldn't merge those territories.";
  } finally {
    mergeSaving.value = false;
  }
}

function closeSavePanel() {
  toolActive.value = false;
  showSavePanel.value = false;
  saveError.value = "";
  draftGeometry.value = null;
  editingCountryId.value = null;
  borderBaseline.value = null;
  editBaselineUpdatedAt.value = null;
  addingTerritory.value = false;
  mapApi?.clearDraw();
}

async function saveCountry(payload, formGeometry = null) {
  if (!session.value) return;
  saving.value = true;
  saveError.value = "";

  try {
    const geometry =
      mapApi?.getDrawGeometry() ||
      formGeometry ||
      draftGeometry.value ||
      formCountry.value?.geometry;

    if (!editingCountryId.value && !geometry) {
      saveError.value = "draw a shape on the map first.";
      saving.value = false;
      return;
    }

    if (geometry) {
      const borderError = savableGeometryError(geometry);
      if (borderError) throw new Error(borderError);
    }

    if (editingCountryId.value) {
      await ensureFullCountry(editingCountryId.value);
    }
    const namedPayload = geometry
      ? withTerritoryGroups(
          payload,
          syncTerritoryGroups(
            geometry,
            territoryGroups(
              geometry,
              payload.geography?.territories,
              payload.official_name,
            ),
            payload.official_name,
          ),
        )
      : payload;
    const areaPayload = withCalculatedArea(namedPayload, geometry);
    const previousFlag = areaPayload.flag_path || null;
    let flagPath = previousFlag;
    const targetId = editingCountryId.value;

    if (editingCountryId.value) {
      if (pendingFlag.value) {
        const up = await uploadFlag(
          session.value.token,
          editingCountryId.value,
          pendingFlag.value,
          session.value.memberId,
        );
        if (up.error) throw new Error(up.error);
        flagPath = up.path;
      }

      const { error } = await updateCountry(
        session.value.token,
        editingCountryId.value,
        { ...areaPayload, flag_path: flagPath },
        geometry || null,
        editBaselineUpdatedAt.value,
      );
      if (error) throw new Error(error);
      if (previousFlag && flagPath && previousFlag !== flagPath) {
        await deleteReplacedFlag(session.value.token, targetId, previousFlag);
      }
    } else {
      const { data, error } = await createCountry(
        session.value.token,
        areaPayload.official_name,
        geometry,
        { ...areaPayload, flag_path: null },
      );
      if (error) throw new Error(error);

      selectedId.value = data?.id || selectedId.value;
      if (pendingFlag.value && data?.id) {
        const up = await uploadFlag(
          session.value.token,
          data.id,
          pendingFlag.value,
          session.value.memberId,
        );
        if (up.error) {
          await refreshCountries();
          throw new Error(
            `the country's saved, but the flag didn't upload: ${up.error}`,
          );
        }
        const saved = await updateCountry(
          session.value.token,
          data.id,
          { ...areaPayload, flag_path: up.path },
          null,
          data.updated_at || null,
        );
        if (saved.error) {
          await refreshCountries();
          throw new Error(
            `the country's saved, but the flag didn't stick: ${saved.error}`,
          );
        }
      }
    }

    pendingFlag.value = null;
    endTouchDraw();
    toolActive.value = false;
    draftGeometry.value = null;
    editingCountryId.value = null;
    borderBaseline.value = null;
    editBaselineUpdatedAt.value = null;
    showSavePanel.value = false;
    mapApi?.clearDraw();
    banner.value = targetId ? "Borders / country saved." : "Country created.";
    await refreshCountries();
  } catch (err) {
    saveError.value = err.message || "saving didn't work.";
  } finally {
    saving.value = false;
  }
}

watch(selectedId, (id) => {
  mapApi?.setSelected(id);
});

watch(session, (value) => {
  document.documentElement.classList.toggle("jworld-screen", Boolean(value));
}, { immediate: true });

watch(narrowLayout, () => {
  nextTick(() => mapApi?.invalidateSize());
});

const layoutQueries = [];

function readLayout() {
  coarsePointer.value = window.matchMedia("(pointer: coarse)").matches;
  narrowLayout.value = window.matchMedia("(max-width: 860px)").matches;
}

onMounted(async () => {
  readLayout();
  for (const query of ["(pointer: coarse)", "(max-width: 860px)"]) {
    const media = window.matchMedia(query);
    media.addEventListener("change", readLayout);
    layoutQueries.push(media);
  }
  if (session.value) await bootMap();
});

onBeforeUnmount(() => {
  for (const query of layoutQueries) {
    query.removeEventListener("change", readLayout);
  }
  document.documentElement.classList.remove("jworld-screen");
  cancelTerritoryName();
  teardownMap();
});
</script>

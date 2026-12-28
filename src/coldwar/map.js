// Leaflet layer for the cold war map. Kept out of the Vue file so the view
// stays readable and so the layer maths can be reasoned about on its own.

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ALLIANCES,
  BASES,
  BLOC_BY_ID,
  CHOKEPOINTS,
  COUNTRIES,
  ECON_LINKS,
  FLASHPOINTS,
} from "./situation.js";

const BASE = import.meta.env.BASE_URL;
const SHAPES_URL = `${BASE}data/ne_110m_admin_0_countries.geojson`;

// Esri's dark gray canvas: keyless, no watermark, and already the right colour.
// CARTO's dark basemap used to be the obvious choice but now returns an
// "API KEY REQUIRED" tile for unauthenticated requests.
const TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const LABEL_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

const TILE_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &middot; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

let shapesPromise = null;

function loadShapes() {
  if (!shapesPromise) {
    shapesPromise = fetch(SHAPES_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`world shapes ${res.status}`);
        return res.json();
      })
      .catch((error) => {
        shapesPromise = null;
        throw error;
      });
  }
  return shapesPromise;
}

function severityColor(severity) {
  if (severity >= 5) return "#ff2d3f";
  if (severity === 4) return "#ff6b2d";
  if (severity === 3) return "#ffb020";
  return "#ffd85a";
}

export function createColdWarMap(container, handlers = {}) {
  const map = L.map(container, {
    worldCopyJump: true,
    minZoom: 2,
    maxZoom: 8,
    zoomControl: true,
    attributionControl: true,
    preferCanvas: false,
  }).setView([26, 18], 3);

  const base = L.tileLayer(TILE_URL, {
    attribution: TILE_ATTRIBUTION,
    maxZoom: 8,
    detectRetina: false,
  }).addTo(map);

  const labels = L.tileLayer(LABEL_TILES, {
    maxZoom: 8,
    detectRetina: false,
    pane: "shadowPane",
  });

  const countryLayer = L.geoJSON(null, {
    style: (feature) => styleForCountry(feature.properties?.ADM0_A3),
    onEachFeature: (feature, layer) => {
      const code = feature.properties?.ADM0_A3;
      layer.on("mouseover", () => {
        layer.setStyle({ weight: 2.2, color: "#ffffff", fillOpacity: 0.85 });
        layer.bringToFront();
      });
      layer.on("mouseout", () => countryLayer.resetStyle(layer));
      layer.on("click", () => handlers.onCountry?.(code));
      layer.bindTooltip(countryTooltip(code), {
        sticky: true,
        direction: "top",
        className: "cw-tooltip",
      });
    },
  }).addTo(map);

  const flashLayer = L.layerGroup().addTo(map);
  const baseLayer = L.layerGroup();
  const chokeLayer = L.layerGroup();
  const allianceLayer = L.layerGroup();
  const econLayer = L.layerGroup();
  const pulseLayer = L.layerGroup().addTo(map);

  let shapes = null;
  let currentMode = "alignment";
  let stance = "atlanticist";

  function styleForCountry(code) {
    const entry = COUNTRIES[code];
    const bloc = entry ? BLOC_BY_ID[entry.bloc] : null;
    const baseStyle = {
      color: "rgba(255,255,255,0.22)",
      weight: 0.8,
      fillColor: bloc ? bloc.dark : "#1a1f28",
      fillOpacity: bloc ? 0.72 : 0.25,
      className: "cw-country-path",
    };

    if (!entry) return baseStyle;

    if (currentMode === "econ") {
      const weighted = ECON_LINKS.filter((link) => link.from === code || link.to === code);
      const heat = weighted.reduce((sum, link) => sum + link.weight, 0);
      return {
        ...baseStyle,
        fillColor: heat > 1.4 ? "#ffb020" : heat > 0.6 ? "#8f6a15" : "#1a1f28",
        fillOpacity: heat > 0 ? 0.75 : 0.3,
      };
    }

    if (entry.status === "contested") {
      return { ...baseStyle, dashArray: "4 3", weight: 1.4, color: bloc?.color || "#c86bff" };
    }

    // The stance changes what the map emphasises. A hawk sees a harder world:
    // the axis burns brighter and the fence-sitters get dimmed for sitting it
    // out. A realist sees a flat board where nobody is the good guy.
    const stanced = { ...baseStyle };
    if (stance === "hawk") {
      if (entry.bloc === "axis") {
        stanced.fillColor = bloc.color;
        stanced.fillOpacity = 0.9;
      } else if (entry.status === "fence" || entry.status === "hedging") {
        stanced.fillOpacity = 0.4;
      }
    } else if (stance === "realist") {
      // everyone the same shade of grey-blue, so the alignments stop shouting
      stanced.fillColor = bloc ? "#2b3a4d" : "#1a1f28";
      stanced.fillOpacity = bloc ? 0.6 : 0.22;
    } else if (stance === "non-aligned") {
      // highlight the countries both camps fly out to
      if (entry.status === "fence" || entry.status === "hedging" || entry.status === "wildcard") {
        stanced.fillColor = "#ffc75a";
        stanced.fillOpacity = 0.88;
      } else {
        stanced.fillOpacity = 0.34;
      }
    } else if (stance === "sceptic") {
      if (entry.bloc === "west") {
        stanced.fillOpacity = 0.45;
      } else if (entry.bloc === "axis") {
        stanced.fillOpacity = 0.85;
      }
    }

    return stanced;
  }

  function countryTooltip(code) {
    const entry = COUNTRIES[code];
    const name = shapes?.names?.[code] || entry?.displayName || code;
    if (!entry) return `<b>${name}</b><br><span class="cw-tt-muted">no dossier</span>`;
    const bloc = BLOC_BY_ID[entry.bloc];
    return `<b>${name}</b><br><span class="cw-tt-bloc" style="color:${bloc.color}">${bloc.name} · ${entry.status}</span>`;
  }

  /** The geojson's own name for a country, falling back to the dossier name. */
  function nameOf(code) {
    return shapes?.names?.[code] || COUNTRIES[code]?.displayName || code;
  }

  async function drawShapes() {
    try {
      const geo = await loadShapes();
      const names = {};
      for (const feature of geo.features) {
        names[feature.properties.ADM0_A3] = feature.properties.NAME;
      }
      shapes = { geo, names };
      countryLayer.addData(geo);
      handlers.onShapes?.(names);
    } catch {
      handlers.onShapesError?.();
    }
  }

  function drawFlashpoints() {
    flashLayer.clearLayers();
    for (const point of FLASHPOINTS) {
      const color = severityColor(point.severity);
      const marker = L.circleMarker(point.latlng, {
        radius: 7 + point.severity * 1.6,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.28,
        className: "cw-flash-marker",
      }).addTo(flashLayer);

      marker.bindTooltip(
        `<b>${point.name}</b><br><span class="cw-tt-muted">${point.line}</span>`,
        { direction: "top", className: "cw-tooltip" },
      );
      marker.on("click", () => handlers.onFlashpoint?.(point.id));
    }
  }

  function drawBases() {
    baseLayer.clearLayers();
    for (const site of BASES) {
      const colour = site.operator.includes("CHN")
        ? "#ff5a5f"
        : site.operator.includes("RUS")
          ? "#ff8a5f"
          : site.operator.includes("IRN")
            ? "#ff5a5f"
            : "#4d9dff";
      const marker = L.circleMarker(site.latlng, {
        radius: 3.6,
        color: colour,
        weight: 1.4,
        fillColor: colour,
        fillOpacity: 0.85,
      }).addTo(baseLayer);
      marker.bindTooltip(
        `<b>${site.name}</b><br><span class="cw-tt-muted">${site.operator} · ${site.kind}</span><br>${site.note}`,
        { direction: "top", className: "cw-tooltip" },
      );
    }
  }

  function drawChokepoints() {
    chokeLayer.clearLayers();
    for (const point of CHOKEPOINTS) {
      const marker = L.circleMarker(point.latlng, {
        radius: 5,
        color: "#ffd85a",
        weight: 1.6,
        dashArray: "2 2",
        fillColor: "#ffd85a",
        fillOpacity: 0.2,
      }).addTo(chokeLayer);
      marker.bindTooltip(
        `<b>${point.name}</b><br><span class="cw-tt-muted">${point.share}</span><br>${point.note}`,
        { direction: "top", className: "cw-tooltip" },
      );
    }
  }

  function centreOf(code) {
    if (!shapes) return null;
    const feature = shapes.geo.features.find((item) => item.properties.ADM0_A3 === code);
    if (!feature) return COUNTRIES[code]?.dot ? [COUNTRIES[code].dot[1], COUNTRIES[code].dot[0]] : null;
    const layer = L.geoJSON(feature).getBounds();
    return layer.isValid() ? layer.getCenter() : null;
  }

  function drawAlliances() {
    allianceLayer.clearLayers();
    for (const link of ALLIANCES) {
      const from = centreOf(link.from);
      const to = centreOf(link.to);
      if (!from || !to) continue;
      const colour =
        link.kind === "axis" ? "#ff5a5f" : link.kind === "trade" ? "#ffb020" : "#4d9dff";
      L.polyline([from, to], {
        color: colour,
        weight: link.kind === "nato" ? 1.4 : 1.1,
        opacity: 0.55,
        dashArray: link.kind === "nato" ? null : "5 5",
        interactive: false,
      }).addTo(allianceLayer);
    }
  }

  function drawEcon() {
    econLayer.clearLayers();
    for (const link of ECON_LINKS) {
      const from = centreOf(link.from);
      const to = centreOf(link.to);
      if (!from || !to) continue;
      L.polyline([from, to], {
        color: link.kind === "energy" ? "#ff8a5f" : link.kind === "chips" ? "#8ad8ff" : "#ffd85a",
        weight: 1 + link.weight * 2.2,
        opacity: 0.6,
        interactive: false,
      }).addTo(econLayer);
    }
  }

  // A pulse ring on a flashpoint, so the map looks alive without faking data.
  function pulse(id) {
    pulseLayer.clearLayers();
    const point = FLASHPOINTS.find((item) => item.id === id);
    if (!point) return;
    const ring = L.circleMarker(point.latlng, {
      radius: 12,
      color: severityColor(point.severity),
      weight: 2,
      fill: false,
      opacity: 0.9,
      className: "cw-pulse",
    }).addTo(pulseLayer);
    setTimeout(() => pulseLayer.removeLayer(ring), 1600);
  }

  function setLayerVisibility() {
    const has = (name) => Boolean(currentMode === name || currentMode === "all");
    if (currentMode === "bases") {
      if (!map.hasLayer(baseLayer)) baseLayer.addTo(map);
      if (!map.hasLayer(chokeLayer)) chokeLayer.addTo(map);
      map.removeLayer(allianceLayer);
      map.removeLayer(econLayer);
      if (map.hasLayer(labels)) map.removeLayer(labels);
    } else if (currentMode === "alliances") {
      if (!map.hasLayer(allianceLayer)) allianceLayer.addTo(map);
      if (!map.hasLayer(chokeLayer)) chokeLayer.addTo(map);
      map.removeLayer(baseLayer);
      map.removeLayer(econLayer);
    } else if (currentMode === "econ") {
      if (!map.hasLayer(econLayer)) econLayer.addTo(map);
      map.removeLayer(baseLayer);
      map.removeLayer(allianceLayer);
    } else {
      map.removeLayer(baseLayer);
      map.removeLayer(allianceLayer);
      map.removeLayer(econLayer);
      if (!map.hasLayer(chokeLayer)) chokeLayer.addTo(map);
    }
    return has;
  }

  function restyleCountries() {
    // Leaflet's setStyle takes a style object, not a callback (unlike geoJSON's
    // own style option), so walk the layers ourselves.
    countryLayer.eachLayer((layer) => layer.setStyle(styleForCountry(layer.feature?.properties?.ADM0_A3)));
  }

  function setMode(mode) {
    currentMode = mode;
    restyleCountries();
    setLayerVisibility();
  }

  function setStance(next) {
    stance = next;
    restyleCountries();
  }

  function focusFlashpoint(id) {
    const point = FLASHPOINTS.find((item) => item.id === id);
    if (!point) return;
    map.flyTo(point.latlng, point.zoom, { duration: 0.9 });
    pulse(id);
  }

  function focusCountry(code) {
    const centre = centreOf(code);
    if (centre) map.flyTo(centre, Math.max(map.getZoom(), 4), { duration: 0.8 });
  }

  function showLabels(on) {
    if (on && !map.hasLayer(labels)) labels.addTo(map);
    if (!on && map.hasLayer(labels)) map.removeLayer(labels);
  }

  drawFlashpoints();
  drawBases();
  drawChokepoints();
  setLayerVisibility();
  drawShapes().then(() => {
    drawAlliances();
    drawEcon();
    if (currentMode === "alliances") allianceLayer.addTo(map);
    if (currentMode === "econ") econLayer.addTo(map);
  });

  function destroy() {
    map.remove();
  }

  return {
    map,
    setMode,
    setStance,
    focusFlashpoint,
    focusCountry,
    showLabels,
    pulse,
    nameOf,
    get stance() {
      return stance;
    },
    destroy,
  };
}

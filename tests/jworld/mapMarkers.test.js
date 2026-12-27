import test from "node:test";
import assert from "node:assert/strict";
import {
  mapMarkersOf,
  normalizeMapMarkers,
  withMapLabel,
  withMapRiver,
} from "../../src/jworld/mapMarkers.js";

test("map marker normalization keeps valid labels and polylines", () => {
  const markers = normalizeMapMarkers([
    { type: "label", label: "Northport", point: { lat: 20, lng: 10 } },
    { type: "river", label: "Blue River", points: [{ lat: 1, lng: 2 }, { lat: 3, lng: 4 }] },
    { type: "label", label: "bad", point: { lat: "no", lng: 2 } },
  ]);
  assert.equal(markers.length, 2);
  assert.equal(markers[0].point.lat, 20);
  assert.equal(markers[1].points.length, 2);
});

test("map labels and rivers persist in country geography", () => {
  const country = { geography: { terrain: "Mixed", map_markers: [] } };
  const labeled = withMapLabel(country, "Northport", { lat: 20, lng: 10 });
  assert.equal(labeled.geography.terrain, "Mixed");
  assert.equal(mapMarkersOf(labeled)[0].label, "Northport");

  const rivered = withMapRiver(labeled, "Blue River", [
    { lat: 1, lng: 2 },
    { lat: 3, lng: 4 },
  ]);
  assert.equal(mapMarkersOf(rivered).length, 2);
  assert.equal(mapMarkersOf(rivered)[1].type, "river");
});

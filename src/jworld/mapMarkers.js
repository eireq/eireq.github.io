export function normalizeMapMarkers(markers) {
  if (!Array.isArray(markers)) return [];
  return markers
    .filter((marker) => marker && typeof marker === "object")
    .map((marker, index) => {
      if (marker.type === "river" || marker.type === "polyline") {
        const points = Array.isArray(marker.points)
          ? marker.points
              .map((point) => ({
                lat: Number(point?.lat),
                lng: Number(point?.lng),
              }))
              .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng))
          : [];
        return {
          id: String(marker.id || `river-${index}`),
          type: "river",
          label: String(marker.label || "").trim(),
          points,
        };
      }
      const type = ["label", "city", "note"].includes(marker.type)
        ? marker.type
        : "label";
      const lat = Number(marker.point?.lat);
      const lng = Number(marker.point?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      return {
        id: String(marker.id || `${type}-${index}`),
        type,
        label: String(marker.label || "").trim(),
        point: { lat, lng },
      };
    })
    .filter(Boolean);
}

export function mapMarkersOf(country) {
  const markers = country?.geography?.map_markers;
  return normalizeMapMarkers(markers);
}

export function withMapLabel(country, label, point) {
  const next = normalizeMapMarkers(mapMarkersOf(country)).filter(
    (marker) => marker.type !== "label" || marker.label !== String(label).trim(),
  );
  next.push({
    id: `label-${Date.now()}`,
    type: "label",
    label: String(label).trim(),
    point: { lat: Number(point.lat), lng: Number(point.lng) },
  });
  return {
    ...country,
    geography: {
      ...(country.geography && typeof country.geography === "object"
        ? country.geography
        : {}),
      map_markers: next,
    },
  };
}

export function withMapRiver(country, label, points) {
  const next = normalizeMapMarkers(mapMarkersOf(country));
  next.push({
    id: `river-${Date.now()}`,
    type: "river",
    label: String(label).trim(),
    points: points.map((point) => ({
      lat: Number(point.lat),
      lng: Number(point.lng),
    })),
  });
  return {
    ...country,
    geography: {
      ...(country.geography && typeof country.geography === "object"
        ? country.geography
        : {}),
      map_markers: next,
    },
  };
}

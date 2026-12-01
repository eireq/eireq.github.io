// Leaflet.draw closes a polygon on touch only when the finger is within 10px
// of the first point. That is smaller than a fingertip, so the claim target
// here is the first vertex plus a ring around it.

export const CLAIM_TARGET_PX = 44;
export const CLAIM_RADIUS_PX = 36;
export const TOUCH_VERTEX_PX = 28;
const TAP_SLOP_PX = 9;

export function pointerIsCoarse() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

export function vertexSize(isFirst, coarse) {
  if (coarse) return isFirst ? CLAIM_TARGET_PX : TOUCH_VERTEX_PX;
  return isFirst ? 14 : 10;
}

// "close" claims the shape. "vertex" drops another corner.
// "ignore" is a slide, or pan mode, where the finger must not claim land.
export function resolveTouchDrawEnd({
  gesture,
  markerCount,
  finishDistancePx,
  dragDistancePx,
  pixelRatio = 1,
  claimRadius = CLAIM_RADIUS_PX,
}) {
  if (gesture === "pan") return "ignore";

  const markers = markerCount || 0;
  if (markers > 0 && Number.isFinite(finishDistancePx) && finishDistancePx < claimRadius) {
    return "close";
  }

  const slop = TAP_SLOP_PX * (pixelRatio || 1);
  if (Math.abs(dragDistancePx || 0) < slop) return "vertex";
  return "ignore";
}

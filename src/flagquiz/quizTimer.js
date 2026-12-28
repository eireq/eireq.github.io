// A countdown for a timed flag quiz run. No vue in here, so the clock can be
// tested with plain numbers.

export const TIMER_OPTIONS = [0, 60, 120, 180, 300, 600];

export function timerLabel(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function isTimedRun(seconds) {
  return Number(seconds) > 0;
}

// seconds left, never negative
export function remainingMs(endsAt, now) {
  return Math.max(0, Number(endsAt) - Number(now));
}

// A run ends when the clock runs out. The last second still counts, so the
// limit is "no answer after this moment".
export function isExpired(endsAt, now) {
  return remainingMs(endsAt, now) === 0;
}

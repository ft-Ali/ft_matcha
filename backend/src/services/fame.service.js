export function computeFameScore({ likesReceived = 0, profileViews = 0, matches = 0 }) {
  const raw = likesReceived * 5 + profileViews * 1 + matches * 10;
  return Math.min(100, raw);
}

export function toFameDisplay(score) {
  return Number((score / 20).toFixed(1));
}

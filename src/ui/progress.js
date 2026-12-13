// Saved progress: the best star rating per level, kept in the browser's
// localStorage (a small key -> text store per website that survives closing
// the page). Wrapped in try/catch: some private-browsing modes refuse
// storage, and the game should still work there, just without saving.

// Level 1 keeps the key it had before levels existed, so old saves still count.
const keyFor = (level) => (level === 0 ? 'bugGardenTD.bestStars' : `bugGardenTD.bestStars.${level + 1}`);

export function loadBest(level = 0) {
  try {
    return Number(localStorage.getItem(keyFor(level))) || 0; // missing -> null -> 0
  } catch {
    return 0;
  }
}

// Saves `stars` for `level` if it beats the stored best. Returns true for a new best.
export function saveIfBetter(stars, level = 0) {
  if (stars <= loadBest(level)) return false;
  try {
    localStorage.setItem(keyFor(level), String(stars));
  } catch {
    // can't save: ignore
  }
  return true;
}

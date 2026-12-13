// Saved progress: the best star rating, kept in the browser's localStorage
// (a small key -> text store per website that survives closing the page).
// Wrapped in try/catch: some private-browsing modes refuse storage, and the
// game should still work there, just without saving.

const KEY = 'bugGardenTD.bestStars';

export function loadBest() {
  try {
    return Number(localStorage.getItem(KEY)) || 0; // missing -> null -> 0
  } catch {
    return 0;
  }
}

// Saves `stars` if it beats the stored best. Returns true for a new best.
export function saveIfBetter(stars) {
  if (stars <= loadBest()) return false;
  try {
    localStorage.setItem(KEY, String(stars));
  } catch {
    // can't save: ignore
  }
  return true;
}

// ─── WeatherStorage ─────────────────────────────────────────────────────────
// Thin wrapper around localStorage for persisting app state.
// Keys are namespaced under "wd_" to avoid collisions.
// ────────────────────────────────────────────────────────────────────────────

const WeatherStorage = (() => {
  const NS           = 'wd_';
  const KEY_HISTORY  = `${NS}history`;
  const KEY_UNIT     = `${NS}unit`;
  const KEY_LAST     = `${NS}last_city`;
  const KEY_FAVS     = `${NS}favourites`;
  const MAX_HISTORY  = 8;

  // ── private helpers ────────────────────────────────────────────────────────

  function read(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false; // quota exceeded or private browsing
    }
  }

  function remove(key) {
    try { localStorage.removeItem(key); } catch { /* noop */ }
  }

  // ── search history ─────────────────────────────────────────────────────────

  /**
   * Add a city to the recent-search list (deduped, most-recent first).
   */
  function addToHistory(city) {
    if (!city) return;
    const name = city.trim();
    let history = read(KEY_HISTORY, []);
    history = [name, ...history.filter(c => c.toLowerCase() !== name.toLowerCase())];
    history = history.slice(0, MAX_HISTORY);
    write(KEY_HISTORY, history);
  }

  /** Return the recent-search array (newest first). */
  function getHistory() {
    return read(KEY_HISTORY, []);
  }

  /** Remove one entry by name. */
  function removeFromHistory(city) {
    const history = getHistory().filter(c => c.toLowerCase() !== city.toLowerCase());
    write(KEY_HISTORY, history);
  }

  /** Wipe all history. */
  function clearHistory() {
    remove(KEY_HISTORY);
  }

  // ── unit preference ────────────────────────────────────────────────────────

  /** 'metric' | 'imperial' */
  function getUnit() {
    return read(KEY_UNIT, 'metric');
  }

  function setUnit(unit) {
    write(KEY_UNIT, unit === 'imperial' ? 'imperial' : 'metric');
  }

  // ── last city ──────────────────────────────────────────────────────────────

  function getLastCity() {
    return read(KEY_LAST, null);
  }

  function setLastCity(city) {
    write(KEY_LAST, city);
  }

  // ── favourites ─────────────────────────────────────────────────────────────

  function getFavourites() {
    return read(KEY_FAVS, []);
  }

  function toggleFavourite(city) {
    const name = city.trim();
    let favs = getFavourites();
    const idx = favs.findIndex(c => c.toLowerCase() === name.toLowerCase());
    if (idx === -1) {
      favs.push(name);
    } else {
      favs.splice(idx, 1);
    }
    write(KEY_FAVS, favs);
    return idx === -1; // true = added
  }

  function isFavourite(city) {
    return getFavourites().some(c => c.toLowerCase() === city.trim().toLowerCase());
  }

  // ── full reset ─────────────────────────────────────────────────────────────

  function reset() {
    [KEY_HISTORY, KEY_UNIT, KEY_LAST, KEY_FAVS].forEach(remove);
  }

  // ── public surface ─────────────────────────────────────────────────────────

  return {
    addToHistory,
    getHistory,
    removeFromHistory,
    clearHistory,
    getUnit,
    setUnit,
    getLastCity,
    setLastCity,
    getFavourites,
    toggleFavourite,
    isFavourite,
    reset,
  };
})();

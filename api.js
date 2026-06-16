// ─── WeatherAPI ────────────────────────────────────────────────────────────────
// All REST API calls to OpenWeatherMap
// Docs: https://openweathermap.org/api
// ───────────────────────────────────────────────────────────────────────────────

const WeatherAPI = (() => {
  // ⚠️  Replace with your own free key from https://openweathermap.org/api
  const API_KEY = '66f6cb1b2ca94b1de98432db953485f1';
  const BASE    = 'https://api.openweathermap.org/data/2.5';
  const GEO     = 'https://api.openweathermap.org/geo/1.0';

  // ── helpers ──────────────────────────────────────────────────────────────────

  async function request(url) {
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    return res.json();
  }

  function buildParams(extra = {}) {
    const p = new URLSearchParams({ appid: API_KEY, units: 'metric', ...extra });
    return p.toString();
  }

  // ── public API ───────────────────────────────────────────────────────────────

  /**
   * Get current weather by city name
   * GET /weather?q={city}
   */
  async function getCurrentByCity(city) {
    return request(`${BASE}/weather?${buildParams({ q: city })}`);
  }

  /**
   * Get current weather by coordinates
   * GET /weather?lat={lat}&lon={lon}
   */
  async function getCurrentByCoords(lat, lon) {
    return request(`${BASE}/weather?${buildParams({ lat, lon })}`);
  }

  /**
   * Get 5-day / 3-hour forecast by city name
   * GET /forecast?q={city}
   */
  async function getForecastByCity(city) {
    return request(`${BASE}/forecast?${buildParams({ q: city, cnt: 40 })}`);
  }

  /**
   * Get 5-day / 3-hour forecast by coordinates
   * GET /forecast?lat={lat}&lon={lon}
   */
  async function getForecastByCoords(lat, lon) {
    return request(`${BASE}/forecast?${buildParams({ lat, lon, cnt: 40 })}`);
  }

  /**
   * Geocoding – convert city name → { lat, lon, country, state }[]
   * GET /geo/1.0/direct?q={city}
   */
  async function geocode(city, limit = 5) {
    return request(`${GEO}/direct?${buildParams({ q: city, limit })}`);
  }

  /**
   * Reverse geocoding – convert coords → city info
   * GET /geo/1.0/reverse?lat={lat}&lon={lon}
   */
  async function reverseGeocode(lat, lon) {
    return request(`${GEO}/reverse?${buildParams({ lat, lon, limit: 1 })}`);
  }

  /**
   * Air Quality index by coordinates
   * GET /air_pollution?lat={lat}&lon={lon}
   */
  async function getAirQuality(lat, lon) {
    return request(`${BASE}/air_pollution?${buildParams({ lat, lon })}`);
  }

  /**
   * UV Index (embedded in onecall, mocked here separately for clarity)
   * For One Call API usage, you'd use a different endpoint.
   * We derive UV from the current weather object's uvi field where available.
   */
  async function getUVIndex(lat, lon) {
    // One-Call API (requires separate subscription; gracefully fallback)
    try {
      return request(`${BASE}/uvi?${buildParams({ lat, lon })}`);
    } catch {
      return null;
    }
  }

  /**
   * Aggregate: fetch current weather + forecast together
   */
  async function getFullWeather(city) {
    const [current, forecast] = await Promise.all([
      getCurrentByCity(city),
      getForecastByCity(city),
    ]);
    return { current, forecast };
  }

  /**
   * Aggregate: fetch by geolocation coords
   */
  async function getFullWeatherByCoords(lat, lon) {
    const [current, forecast, airQuality] = await Promise.all([
      getCurrentByCoords(lat, lon),
      getForecastByCoords(lat, lon),
      getAirQuality(lat, lon).catch(() => null),
    ]);
    return { current, forecast, airQuality };
  }

  // ── icon helpers ─────────────────────────────────────────────────────────────

  function iconUrl(code, size = '@2x') {
    return `https://openweathermap.org/img/wn/${code}${size}.png`;
  }

  /**
   * Map OWM condition id → local CSS class for sky gradient
   */
  function conditionClass(id) {
    if (id >= 200 && id < 300) return 'storm';
    if (id >= 300 && id < 600) return 'rain';
    if (id >= 600 && id < 700) return 'snow';
    if (id >= 700 && id < 800) return 'fog';
    if (id === 800)            return 'clear';
    if (id > 800)              return 'cloudy';
    return 'clear';
  }

  /**
   * Format epoch → readable local time string
   */
  function formatTime(epoch, timezone) {
    return new Date((epoch + timezone) * 1000).toUTCString().slice(17, 22);
  }

  /**
   * Format epoch → day label
   */
  function formatDay(epoch) {
    return new Date(epoch * 1000).toLocaleDateString('en-US', { weekday: 'short' });
  }

  /**
   * AQI label
   */
  function aqiLabel(index) {
    const labels = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
    return labels[index] || 'Unknown';
  }

  return {
    getCurrentByCity,
    getCurrentByCoords,
    getForecastByCity,
    getForecastByCoords,
    geocode,
    reverseGeocode,
    getAirQuality,
    getUVIndex,
    getFullWeather,
    getFullWeatherByCoords,
    iconUrl,
    conditionClass,
    formatTime,
    formatDay,
    aqiLabel,
  };
})();

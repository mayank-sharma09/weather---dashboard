// ─── WeatherApp ──────────────────────────────────────────────────────────────
// UI orchestration: binds events, calls API, renders DOM.
// Depends on: WeatherAPI (api.js), WeatherStorage (storage.js)
// ─────────────────────────────────────────────────────────────────────────────

const WeatherApp = (() => {
  // ── state ──────────────────────────────────────────────────────────────────

  let state = {
    city:        '',
    current:     null,
    forecast:    null,
    airQuality:  null,
    unit:        'metric',    // 'metric' | 'imperial'
    loading:     false,
    error:       null,
    geolocation: false,
  };

  // ── element refs ───────────────────────────────────────────────────────────

  const $ = id => document.getElementById(id);
  const refs = {};

  function cacheRefs() {
    refs.searchForm      = $('search-form');
    refs.searchInput     = $('search-input');
    refs.unitToggle      = $('unit-toggle');
    refs.geoBtn          = $('geo-btn');
    refs.heroSection     = $('hero');
    refs.cityName        = $('city-name');
    refs.countryCode     = $('country-code');
    refs.localTime       = $('local-time');
    refs.conditionLabel  = $('condition-label');
    refs.weatherIcon     = $('weather-icon');
    refs.tempDisplay     = $('temp-display');
    refs.feelsLike       = $('feels-like');
    refs.loading         = $('loading-overlay');
    refs.errorBanner     = $('error-banner');
    refs.errorMsg        = $('error-msg');
    refs.errorDismiss    = $('error-dismiss');
    refs.dashboardGrid   = $('dashboard-grid');
    refs.forecastRow     = $('forecast-row');
    refs.historyList     = $('history-list');
    refs.favBtn          = $('fav-btn');
    refs.windSpeed       = $('wind-speed');
    refs.humidity        = $('humidity');
    refs.pressure        = $('pressure');
    refs.visibility      = $('visibility');
    refs.uvIndex         = $('uv-index');
    refs.dewPoint        = $('dew-point');
    refs.sunrise         = $('sunrise');
    refs.sunset          = $('sunset');
    refs.aqiValue        = $('aqi-value');
    refs.aqiLabel        = $('aqi-label');
    refs.aqiBar          = $('aqi-bar');
    refs.cloudCover      = $('cloud-cover');
    refs.emptyState      = $('empty-state');
  }

  // ── unit helpers ───────────────────────────────────────────────────────────

  function tempUnit()  { return state.unit === 'metric' ? '°C' : '°F'; }
  function speedUnit() { return state.unit === 'metric' ? 'm/s' : 'mph'; }

  function convertTemp(celsius) {
    if (state.unit === 'imperial') return (celsius * 9/5 + 32).toFixed(1);
    return celsius.toFixed(1);
  }

  function convertSpeed(ms) {
    if (state.unit === 'imperial') return (ms * 2.237).toFixed(1);
    return ms.toFixed(1);
  }

  // ── render helpers ─────────────────────────────────────────────────────────

  function showLoading(on) {
    state.loading = on;
    refs.loading.classList.toggle('hidden', !on);
  }

  function showError(msg) {
    state.error = msg;
    refs.errorMsg.textContent = msg;
    refs.errorBanner.classList.remove('hidden');
  }

  function hideError() {
    refs.errorBanner.classList.add('hidden');
  }

  function setHeroCondition(id) {
    const cls = WeatherAPI.conditionClass(id);
    refs.heroSection.className = `hero ${cls}`;
  }

  /** Format the live clock in the hero. Refreshes every minute. */
  let clockInterval = null;
  function startClock(timezoneOffset) {
    clearInterval(clockInterval);
    function tick() {
      const now   = Date.now() / 1000;
      const local = new Date((now + timezoneOffset) * 1000);
      const hh    = String(local.getUTCHours()).padStart(2, '0');
      const mm    = String(local.getUTCMinutes()).padStart(2, '0');
      refs.localTime.textContent = `${hh}:${mm}`;
    }
    tick();
    clockInterval = setInterval(tick, 30_000);
  }

  // ── main render ────────────────────────────────────────────────────────────

  function renderCurrent(data) {
    const { name, sys, weather, main, wind, visibility, clouds, timezone } = data;
    const cond = weather[0];

    // hero
    refs.cityName.textContent    = name;
    refs.countryCode.textContent = sys.country;
    refs.conditionLabel.textContent = cond.description
      .replace(/\b\w/g, c => c.toUpperCase());
    refs.weatherIcon.src = WeatherAPI.iconUrl(cond.icon);
    refs.weatherIcon.alt = cond.description;
    refs.tempDisplay.textContent = `${convertTemp(main.temp)}${tempUnit()}`;
    refs.feelsLike.textContent   = `Feels like ${convertTemp(main.feels_like)}${tempUnit()}`;

    setHeroCondition(cond.id);
    startClock(timezone);

    // detail cards
    refs.windSpeed.textContent  = `${convertSpeed(wind.speed)} ${speedUnit()}`;
    refs.humidity.textContent   = `${main.humidity}%`;
    refs.pressure.textContent   = `${main.pressure} hPa`;
    refs.visibility.textContent = `${(visibility / 1000).toFixed(1)} km`;
    refs.cloudCover.textContent = `${clouds.all}%`;
    refs.sunrise.textContent    = WeatherAPI.formatTime(sys.sunrise, timezone);
    refs.sunset.textContent     = WeatherAPI.formatTime(sys.sunset,  timezone);

    // dew point (approximation)
    const dp = main.temp - ((100 - main.humidity) / 5);
    refs.dewPoint.textContent = `${convertTemp(dp)}${tempUnit()}`;

    // UV placeholder (OWM free tier doesn't include this in /weather)
    refs.uvIndex.textContent = data.uvi != null ? data.uvi : '—';

    // fav button state
    const isFav = WeatherStorage.isFavourite(name);
    refs.favBtn.textContent = isFav ? '♥' : '♡';
    refs.favBtn.title       = isFav ? 'Remove from favourites' : 'Add to favourites';
    refs.favBtn.classList.toggle('active', isFav);
  }

  function renderForecast(forecastData) {
    // Group by day, take one entry per day (noon-ish)
    const days = {};
    forecastData.list.forEach(item => {
      const day = WeatherAPI.formatDay(item.dt);
      if (!days[day]) days[day] = item;
    });

    const entries = Object.entries(days).slice(0, 5);
    refs.forecastRow.innerHTML = entries.map(([day, item]) => {
      const cond = item.weather[0];
      return `
        <div class="forecast-card">
          <span class="forecast-day">${day}</span>
          <img class="forecast-icon" 
               src="${WeatherAPI.iconUrl(cond.icon)}" 
               alt="${cond.description}">
          <span class="forecast-desc">${cond.main}</span>
          <span class="forecast-high">${convertTemp(item.main.temp_max)}${tempUnit()}</span>
          <span class="forecast-low">${convertTemp(item.main.temp_min)}${tempUnit()}</span>
        </div>`;
    }).join('');
  }

  function renderAirQuality(aqData) {
    if (!aqData) {
      refs.aqiValue.textContent = '—';
      refs.aqiLabel.textContent = 'Unavailable';
      refs.aqiBar.style.width  = '0%';
      return;
    }
    const aqi = aqData.list[0].main.aqi;
    refs.aqiValue.textContent = aqi;
    refs.aqiLabel.textContent = WeatherAPI.aqiLabel(aqi);
    refs.aqiBar.style.width   = `${(aqi / 5) * 100}%`;
    refs.aqiBar.className     = `aqi-fill aqi-${aqi}`;
  }

  function renderHistory() {
    const list = WeatherStorage.getHistory();
    refs.historyList.innerHTML = list.map(city => `
      <li class="history-item">
        <button class="history-btn" data-city="${city}">${city}</button>
        <button class="history-remove" data-city="${city}" title="Remove">×</button>
      </li>`).join('');
  }

  function showDashboard() {
    refs.emptyState.classList.add('hidden');
    refs.dashboardGrid.classList.remove('hidden');
  }

  // ── main fetch ─────────────────────────────────────────────────────────────

  async function fetchWeather(city) {
    if (!city) return;
    hideError();
    showLoading(true);

    try {
      const { current, forecast } = await WeatherAPI.getFullWeather(city);
      const { lat, lon } = current.coord;
      const airQuality   = await WeatherAPI.getAirQuality(lat, lon).catch(() => null);

      state.current    = current;
      state.forecast   = forecast;
      state.airQuality = airQuality;
      state.city       = current.name;

      renderCurrent(current);
      renderForecast(forecast);
      renderAirQuality(airQuality);
      showDashboard();

      WeatherStorage.addToHistory(current.name);
      WeatherStorage.setLastCity(current.name);
      renderHistory();

    } catch (err) {
      showError(err.message === 'city not found'
        ? `Couldn't find "${city}". Try another city name.`
        : `API error: ${err.message}. Check your API key.`);
    } finally {
      showLoading(false);
    }
  }

  async function fetchByCoords(lat, lon) {
    hideError();
    showLoading(true);
    try {
      const { current, forecast, airQuality } =
        await WeatherAPI.getFullWeatherByCoords(lat, lon);

      state.current    = current;
      state.forecast   = forecast;
      state.airQuality = airQuality;
      state.city       = current.name;
      state.geolocation = true;

      renderCurrent(current);
      renderForecast(forecast);
      renderAirQuality(airQuality);
      showDashboard();

      WeatherStorage.addToHistory(current.name);
      WeatherStorage.setLastCity(current.name);
      renderHistory();
    } catch (err) {
      showError(`Geolocation error: ${err.message}`);
    } finally {
      showLoading(false);
    }
  }

  // ── unit toggle ────────────────────────────────────────────────────────────

  function applyUnitToggle() {
    refs.unitToggle.textContent = state.unit === 'metric' ? '°F' : '°C';
    if (state.current) {
      renderCurrent(state.current);
      if (state.forecast) renderForecast(state.forecast);
    }
  }

  // ── event wiring ───────────────────────────────────────────────────────────

  function bindEvents() {
    // search submit
    refs.searchForm.addEventListener('submit', e => {
      e.preventDefault();
      const city = refs.searchInput.value.trim();
      if (city) {
        refs.searchInput.value = '';
        fetchWeather(city);
      }
    });

    // unit toggle
    refs.unitToggle.addEventListener('click', () => {
      state.unit = state.unit === 'metric' ? 'imperial' : 'metric';
      WeatherStorage.setUnit(state.unit);
      applyUnitToggle();
    });

    // geolocation
    refs.geoBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
        ()  => showError('Location access denied. Please allow location or search manually.')
      );
    });

    // error dismiss
    refs.errorDismiss.addEventListener('click', hideError);

    // history clicks (delegated)
    refs.historyList.addEventListener('click', e => {
      const btn = e.target.closest('[data-city]');
      if (!btn) return;
      const city = btn.dataset.city;
      if (btn.classList.contains('history-remove')) {
        WeatherStorage.removeFromHistory(city);
        renderHistory();
      } else {
        fetchWeather(city);
      }
    });

    // favourite toggle
    refs.favBtn.addEventListener('click', () => {
      if (!state.city) return;
      const added = WeatherStorage.toggleFavourite(state.city);
      refs.favBtn.textContent = added ? '♥' : '♡';
      refs.favBtn.classList.toggle('active', added);
    });

    // keyboard shortcut: "/" focuses search
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== refs.searchInput) {
        e.preventDefault();
        refs.searchInput.focus();
      }
    });
  }

  // ── init ───────────────────────────────────────────────────────────────────

  function init() {
    cacheRefs();
    bindEvents();

    // restore unit preference
    state.unit = WeatherStorage.getUnit();
    refs.unitToggle.textContent = state.unit === 'metric' ? '°F' : '°C';

    // render saved history immediately
    renderHistory();

    // auto-load last city
    const last = WeatherStorage.getLastCity();
    if (last) {
      fetchWeather(last);
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  // expose for debugging
  return { fetchWeather, fetchByCoords, state };
})();

# Skye — Weather Dashboard

A clean, responsive weather dashboard built with vanilla HTML, CSS, and JavaScript using the [OpenWeatherMap REST API](https://openweathermap.org/api).

---

## Features

- **Live weather** — temperature, condition, feels-like, wind, humidity, pressure, visibility, dew point, UV, cloud cover
- **5-day forecast** with high/low temps and condition icons
- **Air Quality Index** with a visual scale bar
- **Sunrise / sunset** times in local timezone
- **Sky themes** — the hero gradient shifts based on weather condition (clear, cloudy, rain, storm, snow, fog)
- **Geolocation** — one-click current-location lookup
- **°C / °F toggle** with instant unit conversion
- **Search history** — persisted in localStorage, click to re-load any city
- **Favourites** — pin cities with the ♡ button
- **Keyboard shortcut** — press `/` to jump to the search box

---

## Tech stack

| Layer    | Tech |
|----------|------|
| Markup   | HTML5 |
| Styles   | CSS3 (custom properties, Grid, Flexbox, `@media`, `prefers-reduced-motion`) |
| Logic    | Vanilla ES2020 JavaScript (IIFE modules, async/await, `fetch`) |
| Fonts    | Google Fonts — DM Sans + Space Grotesk |
| API      | OpenWeatherMap REST v2.5 (Current Weather, Forecast, Air Pollution, Geocoding) |
| Storage  | `localStorage` (history, unit preference, last city) |

---

## Project structure

```
weather-dashboard/
├── index.html          # App shell & DOM structure
├── css/
│   └── styles.css      # All styles, design tokens, condition themes
├── js/
│   ├── api.js          # REST API layer (WeatherAPI module)
│   ├── storage.js      # localStorage wrapper (WeatherStorage module)
│   └── app.js          # UI orchestration & event binding (WeatherApp module)
├── screenshots/        # App screenshots (add your own)
└── README.md
```

---

## Quick start

### 1 — Get a free API key

1. Sign up at <https://openweathermap.org/api>
2. Go to **API keys** in your account dashboard
3. Copy your default key (or generate a new one)
4. Keys activate within ~10 minutes of sign-up

### 2 — Add your key

Open `js/api.js` and replace the placeholder on line 9:

```js
const API_KEY = 'YOUR_API_KEY_HERE';
```

### 3 — Open the app

Open `index.html` directly in any modern browser — no build step, no bundler, no server required.

> **Tip:** If you want live reload during development, use [VS Code Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) or run `npx serve .` in the project folder.

---

## REST API endpoints used

| Endpoint | Description |
|----------|-------------|
| `GET /data/2.5/weather?q={city}` | Current weather by city name |
| `GET /data/2.5/weather?lat={lat}&lon={lon}` | Current weather by coordinates |
| `GET /data/2.5/forecast?q={city}&cnt=40` | 5-day / 3-hour forecast |
| `GET /data/2.5/air_pollution?lat={lat}&lon={lon}` | Air Quality Index |
| `GET /geo/1.0/direct?q={city}` | Forward geocoding |
| `GET /geo/1.0/reverse?lat={lat}&lon={lon}` | Reverse geocoding |

All endpoints return JSON. The app uses only the **free tier** (60 calls/min, 1M calls/month).

---

## Customisation

- **Colours:** Edit CSS custom properties in the `:root` block and `.hero.*` condition classes in `css/styles.css`
- **Units:** Default is metric (°C, m/s) — toggle in-app or change `WeatherStorage.setUnit('imperial')` in the console
- **History limit:** Change `MAX_HISTORY` in `js/storage.js` (default: 8 cities)
- **API key:** Always in `js/api.js` line 9

---

## Browser support

Chrome 90+, Firefox 88+, Safari 14+, Edge 90+. No polyfills needed.

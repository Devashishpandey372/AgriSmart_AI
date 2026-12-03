# AgriSmart AI — Weather Integration Report (Phase 4)

## 1. External APIs Used
- **Open-Meteo Forecast API:** `https://api.open-meteo.com/v1/forecast` (configured via `WEATHER_API_URL`)
- **Open-Meteo Geocoding API:** `https://geocoding-api.open-meteo.com/v1/search` (configured via `GEOCODING_API_URL`)
- **Authentication Required:** None (Open-Meteo is open-access for non-commercial/academic use; no secret keys are exposed in frontend or backend code).

---

## 2. Architecture & Data Flow
```text
React Frontend (/weather, /dashboard)
        │  GET /api/weather/* (with httpOnly JWT cookie)
        ▼
Node.js / Express Backend
        ├──► Auth Middleware (protect) + Farm Ownership Check (farm.userId === req.user._id)
        ├──► MongoDB WeatherCache (20-minute TTL per farmId)
        └──► Open-Meteo Forecast / Geocoding API (8s timeout)
```

---

## 3. Implemented Backend Files & Endpoints
- **Models:** `backend/src/models/Farm.js` (`latitude`, `longitude`, `resolvedLocationName`) and `backend/src/models/WeatherCache.js`
- **Service / Controller / Routes:** `backend/src/services/weatherService.js`, `backend/src/controllers/weatherController.js`, `backend/src/routes/weatherRoutes.js`
- **Endpoints (All JWT-Protected):**
  - `GET /api/weather/geocode?query=...` — Searches Open-Meteo Geocoding API for matching locations.
  - `POST /api/weather/coordinates` — Validates `latitude` (`-90..90`) & `longitude` (`-180..180`), saves coordinates to owned `Farm`, and clears stale `WeatherCache`.
  - `GET /api/weather/current?farmId=...` — Returns normalized current conditions (`temperature`, `apparentTemperature`, `humidity`, `precipitation`, `rain`, `windSpeed`, `weatherCode`, `condition`, `icon`, `lastUpdated`, `cached`).
  - `GET /api/weather/forecast?farmId=...` — Returns current conditions, next 24-hour hourly forecast, and 7-day daily forecast (`tempMax`, `tempMin`, `precipitationSum`, `precipitationProbabilityMax`, `windSpeedMax`).
  - `GET /api/weather/advisory?farmId=...` — Generates field weather alerts (rain expected, high temperature, strong wind, cold night, or moderate conditions) from 48-hour forecast data.

---

## 4. Caching & Failure Handling
- **Caching:** Valid responses are cached per `farmId` in `WeatherCache` for `WEATHER_CACHE_TTL_MINUTES` (`20` minutes by default). Passing `?refresh=true` bypasses cache, and updating farm coordinates automatically invalidates the cache.
- **Missing Coordinates:** Returns `400 Bad Request` (`code: "MISSING_COORDINATES"`), prompting the farmer on `/weather` to search and save their village/district coordinates.
- **Invalid Coordinates:** Rejected both at input validation (`express-validator`) and inside `validateCoordinates` (`400 Bad Request`, `code: "INVALID_COORDINATES"`).
- **External API Unavailable / Timeout:** Returns `503 Service Unavailable` (`WEATHER_UNAVAILABLE` / `GEOCODING_UNAVAILABLE`). Weather data is **never** fabricated.

---

## 5. Verification Summary
- Verified missing coordinates (`400 MISSING_COORDINATES`), invalid coordinates (`400`), Open-Meteo Geocoding (`Satna`), live 7-day forecast retrieval (`23.3°C` observed during test), cache hit (`cached: false` → `cached: true`), cross-user `403 Forbidden`, unauthenticated `401`, and unreachable API `503` handling.

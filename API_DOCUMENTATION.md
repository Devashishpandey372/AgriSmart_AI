# AgriSmart AI — API Documentation

## 1. Node.js / Express Backend (`http://localhost:5000`)

Authentication uses an `httpOnly` JWT cookie (`agrismart_token`) set on registration/login (`withCredentials: true` on Axios), with optional `Authorization: Bearer <token>` header support.

### Health
- `GET /` — API metadata
- `GET /api/health` — Backend uptime and live MongoDB connection state (`readyState`)

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register farmer, bcrypt hash (`12` rounds), sets JWT cookie.
- `POST /api/auth/login` — Login via `identifier` (email or 10-digit mobile) + `password`, sets JWT cookie.
- `POST /api/auth/logout` — Clears auth cookie.
- `GET /api/auth/me` *(Protected)* — Returns authenticated farmer object.

### Farmer Profile (`/api/users`) *(Protected)*
- `GET /api/users/profile` — Returns authenticated farmer profile.
- `PUT /api/users/profile` — Updates `name`, `phone`, `language`, `village`, `district`, `state`, `pinCode`.

### Farm Management (`/api/farms`) *(Protected, Owner-Verified)*
- `GET /api/farms` — Lists authenticated farmer's farms and area summary.
- `POST /api/farms` — Creates farm assigned to `req.user._id` (supports optional `latitude`, `longitude`).
- `GET /api/farms/:id`, `PUT /api/farms/:id`, `DELETE /api/farms/:id` — Owner-verified single-farm operations (`403` for other users).

### Soil Analysis (`/api/soil`) *(Protected, Farm Ownership Verified)*
- `GET /api/soil` — Lists recent soil records across all farms owned by the user.
- `POST /api/soil` — Validates 7 soil/climate fields and saves `SoilRecord` to MongoDB.
- `GET /api/soil/record/:id` — Returns single owned soil record + pH interpretation.
- `GET /api/soil/:farmId` — Lists soil records for an owned farm.

### ML Crop Recommendation (`/api/crop`) *(Protected, Farm Ownership Verified)*
- `GET /api/crop/model-info` — Proxies active model metadata and 5-model comparison metrics from FastAPI.
- `POST /api/crop/recommend` — Validates farm & soil inputs, calls FastAPI `POST /predict-crop`, saves `CropPrediction` (`503` if FastAPI is offline).
- `GET /api/crop/history` & `GET /api/crop/history/:farmId` — Returns owned prediction history.

---

### Weather Advisory (`/api/weather`) *(Protected, Farm Ownership Verified)*
- `GET /api/weather/geocode?query=<text>` — Proxies Open-Meteo Geocoding API (`503` if unreachable).
- `POST /api/weather/coordinates` — Body: `{ farmId, latitude, longitude, resolvedLocationName? }`. Saves validated coordinates on owned `Farm` and clears stale `WeatherCache`.
- `GET /api/weather/current?farmId=...&refresh=true|false` — Returns live/cached current weather conditions (`400 MISSING_COORDINATES` if coordinates are unset, `503 WEATHER_UNAVAILABLE` if Open-Meteo fails).
- `GET /api/weather/forecast?farmId=...&refresh=true|false` — Returns current conditions, 24-hour hourly forecast, and 7-day daily forecast.
- `GET /api/weather/advisory?farmId=...&refresh=true|false` — Returns current weather, 7-day forecast, and 48-hour field advisories (rain, heat, wind, cold alerts).

---

### Fertilizer Advisory (`/api/fertilizer`) *(Protected, Farm Ownership Verified)*
- `POST /api/fertilizer/advisory`
  - **Body:** `{ "farmId": "...", "crop": "optional override" }`
  - **Behavior:** Uses latest `SoilRecord` (`400 MISSING_SOIL_RECORD` if absent) and resolves target crop from manual input → latest `CropPrediction` → `farm.currentCrop`. Compares N, P, K and pH against documented rules, saves to `AdvisoryHistory`, and returns `{ selectedCrop, cropSource, cropProfileAvailable, soilSummary, phInterpretation, nutrientStatus, advisory, explanation, limitations, sources }`.
- `GET /api/fertilizer/history?farmId=...` — Returns farmer's persisted fertilizer advisory history.

---

### Irrigation Advisory (`/api/irrigation`) *(Protected, Farm Ownership Verified)*
- `POST /api/irrigation/advisory`
  - **Body:** `{ "farmId": "...", "crop": "optional override" }`
  - **Behavior:** Combines live/cached Open-Meteo weather + upcoming 48-hour rainfall with target crop water-demand tier. Returns one of: `Irrigation may be needed`, `Monitor soil conditions`, `Rainfall may reduce irrigation needs`, or `Insufficient data` (whenever weather or crop is unavailable), along with `reason`, `weatherSummary`, `expectedRainfall`, `suggestedAction`, `limitations`, and `sources`, and saves to `AdvisoryHistory`.
- `GET /api/irrigation/history?farmId=...` — Returns farmer's persisted irrigation advisory history.

---

## 2. Python FastAPI ML Microservice (`http://127.0.0.1:8000`)

Swagger UI at `http://127.0.0.1:8000/docs`.
- `GET /health` — Model load status and active version.
- `GET /model-info` — Selected model metadata and 5-model comparison table.
- `POST /predict-crop` — Predicts crop label + `predict_proba` confidence & alternatives.

---

## 3. Planned Endpoints (Upcoming Phases)

- **Phase 5:** `POST /api/disease/predict`, `GET /api/disease/history/:farmId`, `POST /api/yield/predict`, `GET /api/yield/history/:farmId`
- **Phase 6:** `POST /api/chat`, `GET /api/chat/history`

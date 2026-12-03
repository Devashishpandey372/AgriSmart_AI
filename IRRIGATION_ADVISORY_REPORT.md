# AgriSmart AI — Irrigation Advisory Report (Phase 4)

## 1. Purpose & Inputs
The Irrigation Advisory module (`POST /api/irrigation/advisory`, `GET /api/irrigation/history`) evaluates:
- Selected `Farm` (ownership verified, including `irrigationAvailable` status)
- Target crop (manual `crop` → latest ML `CropPrediction` → `farm.currentCrop` → `null`)
- Live/cached Open-Meteo current weather (`temperature`, `humidity`, `precipitation`) and upcoming 48-hour / 7-day forecast rainfall (`precipitationSum`, `precipitationProbabilityMax`)
- Configurable crop water-demand tier (`high`, `moderate`, `low`) derived from observed mean rainfall in `Crop_recommendation.csv` (`>= 150 mm` high, `80–149.9 mm` moderate, `< 80 mm` low).

---

## 2. Advisory Statuses & Transparent Rules (`backend/src/services/irrigationService.js`)
1. **`Insufficient data`:** Returned whenever live/cached weather is unavailable (missing coordinates or Open-Meteo unreachable) **or** no crop is selected/predicted. Explicitly lists `missingData` (`weather_data`, `crop_selection`) without fabricating weather or crop demands.
2. **`Rainfall may reduce irrigation needs`:** Triggered when 48-hour forecast rainfall `>= 12 mm`, current precipitation `>= 5 mm`, or (`next48hMm >= 5 mm` and `maxProbability48h >= 65%`).
3. **`Irrigation may be needed`:** Triggered when (`temperature >= 31 °C`, `humidity < 48%`, and `next48hMm < 3 mm`) or (`waterDemand === 'high'`, `temperature >= 28 °C`, `humidity < 60%`, and `next48hMm < 4 mm`).
4. **`Monitor soil conditions`:** Returned for moderate temperature, humidity, and rainfall conditions where neither immediate watering nor heavy-rain deferral is clearly indicated.

---

## 3. Sensor & Quantitative Limitations
- **No Physical Soil-Moisture Sensors:** AgriSmart AI does **not** measure actual soil water content, root-zone moisture tension, or evapotranspiration rates in the field.
- **No Exact Water Volumes:** Exact irrigation depths (mm or liters/acre) are intentionally omitted because reliable scheduling requires soil water-holding capacity, crop growth stage (Kc), and physical soil inspection.
- Every response includes `limitations` advising farmers to manually inspect topsoil moisture (`5–10 cm` depth) before irrigating.

---

## 4. Verification Summary
- Verified `Insufficient data` when both weather and crop are missing, `Insufficient data` when crop is missing (preserving live `weatherSummary`), `Insufficient data` with `weatherSummary: null` when Open-Meteo is unreachable, live status generation (`Monitor soil conditions` for `Rice` using live Satna Open-Meteo forecast), `AdvisoryHistory` storage, `401` unauthenticated rejection, and `403` cross-user isolation.

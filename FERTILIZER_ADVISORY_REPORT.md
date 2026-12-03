# AgriSmart AI — Fertilizer Advisory Report (Phase 4)

## 1. Purpose & Inputs
The Fertilizer Advisory module (`POST /api/fertilizer/advisory`, `GET /api/fertilizer/history`) combines:
- Authenticated farmer's selected `Farm` (ownership verified)
- Latest saved `SoilRecord` for that farm (`nitrogen`, `phosphorus`, `potassium`, `ph`, `temperature`, `humidity`, `rainfall`)
- Target crop resolved in priority order:
  1. Manual `crop` provided in request body
  2. Latest ML `CropPrediction` for that farm (`cropSource: "prediction"`)
  3. `farm.currentCrop` (`cropSource: "farm_current"`)
  4. General soil-only fallback (`cropSource: "none"`)

---

## 2. Documented Agronomic Rules (`backend/src/config/agronomicRules.js`)
- **Crop Nutrient Profiles (22 Dataset Crops):**
  - Interquartile ranges (`25th` to `75th` percentile) and means for `N`, `P`, `K`, and `pH` were computed directly from `ml-service/datasets/Crop_recommendation.csv` (`2,200` samples).
  - Recorded soil `N`, `P`, and `K` are compared against the selected crop's reference band and categorized transparently as:
    - `Within Crop Reference`
    - `Lower than Crop Reference`
    - `Higher than Crop Reference`
    - `Needs Lab Reference` (when the selected crop is outside the 22 configured dataset crops)
- **Soil pH Classification & Nutrient Availability Rules:**
  - `< 5.5`: Strongly Acidic (reduced P/Ca/Mg availability; lime testing advised)
  - `5.5 – 6.4`: Slightly Acidic
  - `6.5 – 7.5`: Neutral (favorable availability for most primary nutrients)
  - `7.6 – 8.5`: Moderately Alkaline (potential P, Fe, Zn, Mn fixation)
  - `> 8.5`: Strongly Alkaline (sodicity/salinity risk; lab testing advised)

---

## 3. Authoritative References Cited
1. **ICAR & Dept. of Agriculture & Farmers Welfare (India) — Soil Health Card Scheme Guidelines** (soil pH interpretation, nutrient availability principles, and laboratory calibration requirements).
2. **FAO — Plant Nutrition for Food Security: A Guide for Integrated Nutrient Management** (macronutrient physiological roles and pH impact on nutrient uptake).
3. **AgriSmart AI Crop Dataset Reference Profiles (`Crop_recommendation.csv`, n=2,200)** (observed crop-level interquartile nutrient bands).

---

## 4. Limitations & Safety Disclaimers
- **No Exact Chemical Dosages:** The system intentionally does **not** invent Urea, DAP, or MOP application weights (kg/ha) or promise yield gains, because dataset NPK values are relative ratio indices and safe dosing requires lab-measured available nutrients, organic carbon %, soil texture, and local extension norms.
- **Unknown Crop Handling:** For crops outside the 22 dataset profiles (e.g., `Wheat` entered manually), the API sets `cropProfileAvailable: false` and limits output to general pH and soil health principles rather than fabricating crop thresholds.
- **Not a Lab Replacement:** Every response explicitly includes a `limitations` array stating that this is educational guidance and not a substitute for an accredited Soil Health Card laboratory report or Krishi Vigyan Kendra (KVK) agronomist.

---

## 5. Verification Summary
- Verified `400 MISSING_SOIL_RECORD` when a farm has no soil records, automatic selection of ML-predicted crop (`Rice`, `cropSource: "prediction"`), manual crop fallback (`Wheat`, `cropProfileAvailable: false`), `AdvisoryHistory` persistence, `400` on invalid `farmId`, `401` unauthenticated rejection, and `403` cross-user isolation.

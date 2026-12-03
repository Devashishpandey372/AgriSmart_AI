# Crop Yield Prediction Dataset Documentation

## 1. Dataset Source
- **File Path:** `ml-service/yield/datasets/crop_yield.csv`
- **Upstream Source Note (`DATASET_SOURCE_README.md`):** Indian Agricultural Crop Yield dataset covering crops, states, cropping seasons, cultivated area, production, annual rainfall, fertilizer, pesticide usage, and yield across `1997–2020`.

---

## 2. Dataset Audit & Cleaning Summary (Measured via Pandas & `yield_model_metadata.json`)
- **Raw Dataset Dimensions:** **19,689** rows × **10** columns
- **Raw Missing Values:** **0** nulls across all 10 columns
- **Raw Columns:** `Crop`, `Crop_Year`, `Season`, `State`, `Area`, `Production`, `Annual_Rainfall`, `Fertilizer`, `Pesticide`, `Yield`
- **Cleaning Steps Applied:**
  1. Stripped trailing/leading whitespace on `Crop`, `Season`, and `State`.
  2. Excluded **`172` `Coconut` rows** (recorded in nuts/hectare `~5,238–21,105` instead of tonnes/hectare).
  3. Excluded **`105` rows** with non-positive `Area <= 0` or `Yield <= 0`.
  4. Excluded **`7` extreme unit outliers** where `Yield > 180` tonnes/hectare.
  5. Verified exact duplicate rows removed: **`0`**.
- **Cleaned Dataset Dimensions:** **19,405** rows × **10** source columns (+ **2** engineered per-hectare rate features)
- **Temporal Coverage:** **1997 – 2020**
- **Categorical Coverage after Cleaning:** **54** crops, **6** cropping seasons (`Autumn`, `Kharif`, `Rabi`, `Summer`, `Whole Year`, `Winter`), **30** Indian states/territories

---

## 3. Feature & Target Statistics (Cleaned `19,405` Rows — Verified via Pandas)

| Column / Feature | Description | Min | 25% | Median (50%) | 75% | Max | Mean | Std Dev |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Area` | Cultivated area (hectares, used for normalization) | 0.5000 | 1,413.0000 | 9,300.0000 | 74,970.0000 | 50,808,100.0000 | 180,541.3000 | 737,536.6000 |
| `Annual_Rainfall` | Annual rainfall received (mm) | 301.3000 | 940.7000 | 1,247.0000 | 1,635.9000 | 6,552.7000 | 1,435.4305 | 815.4658 |
| `Fertilizer_Per_Hectare` | Derived `Fertilizer / Area` (kg/hectare) | 94.6700 | 108.3400 | 144.4900 | 157.9100 | 193.6100 | 137.1329 | 26.1985 |
| `Pesticide_Per_Hectare` | Derived `Pesticide / Area` (kg/hectare) | 0.0900 | 0.2200 | 0.2700 | 0.3300 | 0.3800 | 0.2743 | 0.0733 |
| `Yield` *(Target)* | Crop output per hectare (tonnes/hectare) | 0.0036 | 0.6007 | 1.0271 | 2.3344 | 178.6531 | 4.2897 | 11.6164 |

*(Note: Training-split medians used as API defaults are computed strictly from the `1997–2015` training rows (`Annual_Rainfall: 1235.6`, `Fertilizer_Per_Hectare: 133.4`, `Pesticide_Per_Hectare: 0.26`), separate from full-dataset descriptive medians above.)*

---

## 4. Dataset Limitations
- **Aggregate Input Reporting:** `Fertilizer` and `Pesticide` figures in the raw CSV originate as state-level totals scaled proportionally to `Area` rather than farm-specific soil applications, limiting variance inside `Fertilizer_Per_Hectare` (`94.67–193.61` kg/ha) and `Pesticide_Per_Hectare` (`0.09–0.38` kg/ha).
- **Missing Farm Agronomics:** Soil NPK concentrations, pH, soil texture, irrigation scheduling, cultivar varieties, and sowing dates are not part of this CSV.
- **Right-Skewed Yield Target:** Most cereal and pulse rows cluster below `2.5 tonnes/hectare`, whereas high-tonnage crops (`Sugarcane`, `Banana`, `Potato`, `Tapioca`) stretch the upper range up to `178.6531 tonnes/hectare`.

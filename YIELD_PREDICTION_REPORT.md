# AgriSmart AI — Crop Yield Prediction ML Model Report

## 1. Training, Leakage Prevention & Regression Methodology
- **Training Script:** `ml-service/yield/training/train_yield_model.py`
- **Inference Service:** `ml-service/services/yield_service.py` & `ml-service/routers/yield_router.py`
- **Target Variable:** `Yield` (measured in `tonnes/hectare`)
- **Features Used (Exact Order):** `["Crop", "Season", "State", "Annual_Rainfall", "Fertilizer_Per_Hectare", "Pesticide_Per_Hectare"]`
  - **Categorical Features:** `Crop`, `Season`, `State` (encoded via `OneHotEncoder(handle_unknown="ignore")`)
  - **Numerical Features:** `Annual_Rainfall` (mm), `Fertilizer_Per_Hectare` (`Fertilizer / Area`, kg/ha), `Pesticide_Per_Hectare` (`Pesticide / Area`, kg/ha)

### Key Methodological Safeguards
1. **Unit Integrity Filtering:** `Coconut` (`172` rows) uses `nuts/hectare` (~`5,238–21,105`), which is incompatible with `tonnes/hectare` crops. Mixing it would distort RMSE by orders of magnitude, so `Coconut` rows are explicitly excluded and rejected with HTTP `400` during inference.
2. **State-Area Leakage Removal:** In the raw CSV, `Fertilizer` and `Pesticide` are state-level total quantities proportional to `Area`. Normalizing them to `Fertilizer / Area` (`Fertilizer_Per_Hectare`) and `Pesticide / Area` (`Pesticide_Per_Hectare`) prevents state-level acreage from leaking into field-scale predictions.
3. **Temporal Hold-Out Split (Prevents Random Row / Same-Year State Leakage):**
   - **Train (`1997–2015`):** **15,181** rows
   - **Validation (`2016–2017`):** **2,078** rows
   - **Test (`2018–2020`):** **2,146** rows
4. **Optional Input Fallback:** If the farmer leaves fertilizer or pesticide rate blank at inference time, the service applies the saved training-split medians (`Fertilizer_Per_Hectare: 133.4`, `Pesticide_Per_Hectare: 0.26`).
5. **Dual Output Computation:** The regressor predicts `predictedYieldPerHectare` (`tonnes/hectare`). The API then multiplies `predictedYieldPerHectare × areaHectares` to report `estimatedTotalProduction` (`tonnes`).

---

## 2. Regression Model Comparison (Measured from `yield_comparison_report.json`)

| Rank (by Val RMSE) | Model | Val MAE (t/ha) | Val RMSE (t/ha) | Val R² | Test MAE (t/ha) | Test RMSE (t/ha) | Test R² |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Random Forest Regressor** *(Selected)* | **1.1829** | **3.3776** | **0.9146** | **1.3693** | **4.3245** | **0.8734** |
| 2 | Gradient Boosting Regressor | 1.2700 | 3.4094 | 0.9130 | 1.4494 | 4.4618 | 0.8653 |
| 3 | Decision Tree Regressor | 1.3499 | 3.6634 | 0.8996 | 1.5620 | 4.7918 | 0.8446 |
| 4 | Linear Regression | 2.5671 | 6.2130 | 0.7111 | 2.6560 | 6.6844 | 0.6976 |

---

## 3. Selected Production Model & Saved Artifacts
- **Selected Model:** `Random Forest Regressor`
- **Model Version:** `yield-random-forest-regressor-v1.0.0`
- **Training Medians (`1997–2015` split):**
  - `Annual_Rainfall`: `1235.6` mm
  - `Fertilizer_Per_Hectare`: `133.4` kg/ha
  - `Pesticide_Per_Hectare`: `0.26` kg/ha
- **Artifacts (`ml-service/yield/models/`):**
  - `yield_prediction_pipeline.joblib` — End-to-end Scikit-learn `ColumnTransformer` + `RandomForestRegressor`
  - `yield_model_metadata.json` — Supported `54` crops, `6` seasons, `30` states, dataset audit, temporal split stats, training medians, and evaluation metrics
  - `yield_comparison_report.json` — Full validation/test comparison table
- **Evaluation Plots (`ml-service/yield/reports/`):**
  - `yield_model_comparison.png` — Validation & Test RMSE/R² across all 4 regressors
  - `yield_actual_vs_predicted.png` — Actual vs. predicted scatter plot on the `2018–2020` held-out test split
  - `yield_residuals.png` — Residual error distribution across predicted yield values
  - `yield_feature_importance.png` — Top predictors driving Random Forest regression splits

---

## 4. Limitations & Honest Interpretation
- **State-Aggregate Training Granularity:** Because `crop_yield.csv` records state/year averages rather than soil-tested individual plot harvests, predictions capture regional crop/season/state baselines plus annual rainfall and input rates, not parcel-level NPK differences, seed hybrid genetics, or pest outbreaks.
- **High-Yield Crop Sensitivity:** Crops with high biomass per hectare (e.g., `Sugarcane`, `Banana`, `Potato`) exhibit larger absolute errors (`RMSE 4.3245 t/ha` vs `MAE 1.3693 t/ha` on the test split).
- **Historical Period (`1997–2020`):** Modern drought-tolerant cultivars and post-2020 climate anomalies are not represented in the historical CSV.

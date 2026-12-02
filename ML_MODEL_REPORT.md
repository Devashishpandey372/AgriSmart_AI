# AgriSmart AI — Crop Recommendation ML Model Report

## 1. Training & Preprocessing Methodology
- **Training Script:** `ml-service/training/train_crop_model.py`
- **Features Used (Exact Order):** `["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]`
- **Target Variable:** `label` (22 crop classes)
- **Train/Test Split:** Stratified 80/20 split (`random_state=42`) — **1,760** training samples, **440** held-out test samples.
- **Data Leakage Prevention:** `StandardScaler` is encapsulated inside each Scikit-learn `Pipeline` and fitted strictly on training folds during cross-validation and on `X_train` before final test evaluation.
- **Validation Strategy:** 5-Fold `StratifiedKFold` (`shuffle=True, random_state=42`) executed strictly on the training split (`1,760` rows).
- **Model Selection Criterion:** Highest 5-fold Cross-Validation Macro F1-score (`cv_f1_macro_mean`), not training accuracy.

---

## 2. Model Comparison Results (Measured from `model_comparison_report.json`)

| Rank | Model | 5-Fold CV Accuracy | 5-Fold CV F1-Macro | Test Accuracy | Test Precision (Macro) | Test Recall (Macro) | Test F1 (Macro) | Test F1 (Weighted) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Random Forest** | **0.9938** (±0.0045) | **0.9937** (±0.0046) | **0.9955** | **0.9957** | **0.9955** | **0.9955** | **0.9955** |
| 2 | Decision Tree | 0.9852 (±0.0068) | 0.9852 (±0.0068) | 0.9795 | 0.9806 | 0.9795 | 0.9794 | 0.9794 |
| 3 | Support Vector Machine | 0.9790 (±0.0103) | 0.9788 (±0.0106) | 0.9841 | 0.9856 | 0.9841 | 0.9840 | 0.9840 |
| 4 | Logistic Regression | 0.9682 (±0.0066) | 0.9678 (±0.0068) | 0.9727 | 0.9740 | 0.9727 | 0.9725 | 0.9725 |
| 5 | K-Nearest Neighbors | 0.9653 (±0.0121) | 0.9650 (±0.0124) | 0.9795 | 0.9804 | 0.9795 | 0.9793 | 0.9793 |

---

## 3. Selected Production Model & Saved Artifacts
- **Selected Model:** `Random Forest` (`RandomForestClassifier(n_estimators=200, random_state=42)`)
- **Model Version:** `crop-random-forest-v1.0.0`
- **Artifacts in `ml-service/models/`:**
  - `crop_recommendation_pipeline.joblib` — Full Scikit-learn `Pipeline` (`StandardScaler` + `RandomForestClassifier`)
  - `crop_model_metadata.json` — Feature order, class labels, CV/test metrics, confusion matrix, and version metadata
  - `model_comparison_report.json` — Full metrics and per-class classification report across all 5 models
- **Generated Plots in `ml-service/models/reports/`:**
  - `model_comparison.png` — Visual comparison of 5-fold CV Macro F1 and Test Accuracy across all 5 classifiers
  - `best_model_confusion_matrix.png` — 22×22 held-out test set confusion matrix for Random Forest

---

## 4. Important Interpretation Notes
- High validation accuracy (`99.38%` CV / `99.55%` test) reflects how cleanly separated the 22 classes are within `Crop_recommendation.csv`; it does **not** guarantee real-world agricultural performance across unmodeled conditions such as pests, soil structure, or microclimate variations.
- Confidence scores returned by `POST /predict-crop` are computed directly from `pipeline.predict_proba(input_df)` and must be interpreted as statistical class probabilities rather than guaranteed yield suitability.

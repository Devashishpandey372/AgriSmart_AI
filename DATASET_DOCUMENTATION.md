# Crop Recommendation Dataset Documentation

## 1. Dataset Source
- **File Path:** `ml-service/datasets/Crop_recommendation.csv`
- **Public Source:** Publicly distributed `Crop_recommendation.csv` dataset (`https://raw.githubusercontent.com/Fadhilahnur/Agriculture-Crop-Recommendation-System/main/Crop_recommendation.csv`), based on the standard agricultural crop recommendation dataset containing NPK, climate, pH, and rainfall measurements across 22 crop classes.

## 2. Dataset Overview (Measured Directly via Pandas)
- **Raw Records:** 2,200
- **Cleaned Records:** 2,200
- **Duplicate Rows Removed:** 0
- **Columns (8):** `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `label`
- **Target Column:** `label` (22 distinct crop classes)
- **Missing Values:** `0` across all 8 columns (`N: 0`, `P: 0`, `K: 0`, `temperature: 0`, `humidity: 0`, `ph: 0`, `rainfall: 0`, `label: 0`)

## 3. Feature Summary Statistics

| Feature | Description | Min | Max | Mean | Std Dev | Median |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| `N` | Nitrogen content ratio in soil | 0.0000 | 140.0000 | 50.5518 | 36.9173 | 37.0000 |
| `P` | Phosphorus content ratio in soil | 5.0000 | 145.0000 | 53.3627 | 32.9859 | 51.0000 |
| `K` | Potassium content ratio in soil | 5.0000 | 205.0000 | 48.1491 | 50.6479 | 32.0000 |
| `temperature` | Ambient temperature (°C) | 8.8257 | 43.6755 | 25.6162 | 5.0637 | 25.5987 |
| `humidity` | Relative humidity (%) | 14.2580 | 99.9819 | 71.4818 | 22.2638 | 80.4731 |
| `ph` | Soil pH value | 3.5048 | 9.9351 | 6.4695 | 0.7739 | 6.4250 |
| `rainfall` | Rainfall (mm) | 20.2113 | 298.5601 | 103.4637 | 54.9584 | 94.8676 |

## 4. Target Class Distribution (22 Classes, 100 Samples Each)
Every crop class has exactly **100** samples (perfectly balanced dataset):
`apple`, `banana`, `blackgram`, `chickpea`, `coconut`, `coffee`, `cotton`, `grapes`, `jute`, `kidneybeans`, `lentil`, `maize`, `mango`, `mothbeans`, `mungbean`, `muskmelon`, `orange`, `papaya`, `pigeonpeas`, `pomegranate`, `rice`, `watermelon`.

## 5. Generated EDA Visualizations
Saved inside `ml-service/models/reports/`:
- `class_distribution.png` — Bar chart showing 100 samples per crop class.
- `feature_distributions.png` — Histograms for all 7 numerical features.
- `feature_correlation_heatmap.png` — Pairwise Pearson correlation matrix.

## 6. Dataset Limitations
- **Synthetic/Uniform Sampling:** Perfectly balanced 100 samples per class do not reflect real-world regional crop frequency distributions.
- **Scope of Features:** The dataset does not include soil texture (e.g., clay vs. sandy), elevation, pest history, irrigation infrastructure, or market/seed availability.
- **Geographic Generalization:** Models trained on this dataset reflect statistical patterns within these 7 numeric ranges and should be treated as preliminary decision-support insights alongside local agronomy guidance.

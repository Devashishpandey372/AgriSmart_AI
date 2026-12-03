# AgriSmart AI — Crop Disease Detection ML Model Report

## 1. Architecture & Transfer Learning Methodology
- **Training Script:** `ml-service/disease/training/train_disease_model.py`
- **Inference Service:** `ml-service/disease/services/disease_service.py` & `ml-service/disease/routers/disease_router.py`
- **Model Identifier:** `MobileNetV2 (ImageNet Transfer Learning)` (`disease-mobilenetv2-v1.0.0`)
- **Input Image Size:** `224 × 224` RGB (`tf.keras.applications.mobilenet_v2.preprocess_input`, scaled to `[-1, 1]`)
- **Classification Head:** `GlobalAveragePooling2D` → `Dropout(0.3)` → `Dense(128, activation="relu")` → `Dropout(0.2)` → `Dense(12, activation="softmax")`
- **Training Hardware:** CPU (`tensorflow==2.18.0`, `keras==3.12.4`, Python `3.10.6`)

### Two-Stage Training Schedule
1. **Stage 1 — Classifier Head Warmup (Frozen MobileNetV2 Base):**
   - `stage1MaxEpochs`: **10** (`stage1ExecutedEpochs`: **10**)
   - Learning rate: **`0.001`** (`Adam`), batch size: **`32`**
2. **Stage 2 — Partial Fine-Tuning:**
   - Unfroze the top 20 layers of MobileNetV2 while keeping `BatchNormalization` layers frozen for stability
   - `stage2MaxEpochs`: **5** (`stage2ExecutedEpochs`: **3** with `EarlyStopping` + `ModelCheckpoint`)
   - Learning rate: **`1e-5`** (`Adam`)

---

## 2. Dataset Split & Anti-Leakage Verification
- **Total Unique Verified Images:** **1,799** RGB images across **12** classes
- **Deduplication Prior to Split:** SHA-256 content hashing and perceptual dHash verification (`exactDuplicatesSkipped: 0`, `nearDuplicatesSkipped: 0` at split time, after `1` duplicate skipped during download of `Tomato___Late_blight`)
- **Stratified 70 / 15 / 15 Split:**
  - **Train:** **1,259** images
  - **Validation:** **270** images
  - **Held-out Test:** **270** images

---

## 3. Held-Out Test Evaluation (`270` Images)

### Overall Metrics
| Metric | Value |
| :--- | :---: |
| **Test Accuracy** | **0.918519** (91.85%) |
| **Precision (Macro Avg)** | **0.920739** |
| **Recall (Macro Avg)** | **0.917984** |
| **F1-Score (Macro Avg)** | **0.914846** |
| **Precision (Weighted Avg)** | **0.920560** |
| **Recall (Weighted Avg)** | **0.918519** |
| **F1-Score (Weighted Avg)** | **0.915081** |

### Per-Class Classification Report
| Class Label | Precision | Recall | F1-Score | Test Support |
| :--- | :---: | :---: | :---: | :---: |
| `Corn_(maize)___Common_rust_` | 1.0000 | 0.9545 | 0.9767 | 22 |
| `Corn_(maize)___Northern_Leaf_Blight` | 0.9200 | 1.0000 | 0.9583 | 23 |
| `Corn_(maize)___healthy` | 1.0000 | 1.0000 | 1.0000 | 22 |
| `Pepper,_bell___Bacterial_spot` | 1.0000 | 0.8696 | 0.9302 | 23 |
| `Pepper,_bell___healthy` | 0.9200 | 1.0000 | 0.9583 | 23 |
| `Potato___Early_blight` | 1.0000 | 0.9545 | 0.9767 | 22 |
| `Potato___Late_blight` | 0.8333 | 0.8696 | 0.8511 | 23 |
| `Potato___healthy` | 0.8462 | 0.9565 | 0.8980 | 23 |
| `Tomato___Bacterial_spot` | 0.8462 | 1.0000 | 0.9167 | 22 |
| **`Tomato___Early_blight`** | **0.8571** | **0.5455** | **0.6667** | **22** |
| `Tomato___Late_blight` | 0.8696 | 0.9091 | 0.8889 | 22 |
| `Tomato___healthy` | 0.9565 | 0.9565 | 0.9565 | 23 |

### Error & Weak-Class Analysis
- **Strongest Classes:** `Corn_(maize)___healthy` achieved **1.0000 F1**, while `Corn_(maize)___Common_rust_` and `Potato___Early_blight` each achieved **0.9767 F1**.
- **Weakest Class:** `Tomato___Early_blight` recorded **0.5455 recall** (**12 / 22** correct, **0.6667 F1**). Confusion matrix inspection (`disease_model_metadata.json`) shows its misclassifications split across visually overlapping foliar lesions: `3` predicted as `Potato___Late_blight`, `3` as `Tomato___Bacterial_spot`, `3` as `Tomato___Late_blight`, and `1` as `Tomato___healthy`.
- `Potato___Late_blight` also had `3` of `23` test images misclassified as `Potato___healthy` (**0.8511 F1**).

---

## 4. Saved Artifacts & Evaluation Plots
- **Model File:** `ml-service/disease/models/disease_mobilenetv2.keras`
- **Metadata & Confusion Matrix:** `ml-service/disease/models/disease_model_metadata.json`
- **Report Plots (`ml-service/disease/reports/`):**
  - `disease_class_distribution.png` — Image count breakdown across the 12 classes
  - `disease_training_curves.png` — Stage 1 & Stage 2 training/validation accuracy and loss curves
  - `disease_confusion_matrix.png` — 12×12 held-out test set confusion matrix

---

## 5. Confidence Thresholding & Agricultural Disclaimers
- **Confidence Threshold (`0.60`):** Configured dynamically via `get_confidence_threshold()` (default `0.60`, overridable via `DISEASE_CONFIDENCE_THRESHOLD`). When top Softmax probability is `< 0.60`, `/predict-disease` sets `isUncertain: true` and warns the farmer to retake a clearer single-leaf photo or consult a local agronomist rather than treating uncertain results as definitive diagnosis.
- **Top Alternatives:** Always returns the top 3 class probabilities (`alternatives`).
- **Clinical Scope Limitation:** MobileNetV2 was trained on the **12-class PlantVillage subset** (Bell Pepper, Corn/Maize, Potato, Tomato) photographed primarily against controlled backgrounds. Uploading an unsupported crop (e.g., Rice or Wheat) or cluttered field scenes will force Softmax probability mass into one of the 12 known classes unless flagged by `isUncertain`. Therefore, outputs must be treated strictly as **preliminary decision support**, never as a substitute for qualified agronomist inspection or laboratory pathology confirmation.

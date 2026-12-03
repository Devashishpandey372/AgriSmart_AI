# Crop Disease Detection Dataset Documentation

## 1. Dataset Source
- **Downloader Script:** `ml-service/disease/training/download_plantvillage_subset.py`
- **Local Directory:** `ml-service/disease/datasets/plantvillage_subset/`
- **Manifest:** `ml-service/disease/datasets/dataset_manifest.json`
- **Public Upstream Source:** `https://github.com/spMohanty/PlantVillage-Dataset` (`raw/color` RGB subset)
- **License Note (per source repository):** PlantVillage dataset — CC0 1.0 Public Domain Dedication

---

## 2. Verification & Cleaning Summary
- **Target Classes Selected:** **12** leaf classes across **4** crops (`Corn (Maize)`, `Bell Pepper`, `Potato`, `Tomato`)
- **Per-Class Download Cap:** `maxImagesPerClass = 150`
- **Total Unique Verified Images Saved:** **1,799** RGB images
- **Corrupted Images Rejected:** **0** (verified via Pillow `Image.verify()` and RGB decode)
- **Exact Duplicate Images Removed:** **1** (`Tomato___Late_blight` during download via SHA-256 hash check; `0` additional exact/near perceptual duplicates during training split)

---

## 3. Class Distribution (Measured Directly from `dataset_manifest.json` & `disease_model_metadata.json`)

| # | Raw Folder Label | Formatted Crop | Condition | Source Pool Size | Saved Verified Images |
| :---: | :--- | :--- | :--- | ---: | ---: |
| 1 | `Corn_(maize)___Common_rust_` | Corn (Maize) | Common Rust | 1,000 | 150 |
| 2 | `Corn_(maize)___Northern_Leaf_Blight` | Corn (Maize) | Northern Leaf Blight | 985 | 150 |
| 3 | `Corn_(maize)___healthy` | Corn (Maize) | Healthy | 1,000 | 150 |
| 4 | `Pepper,_bell___Bacterial_spot` | Bell Pepper | Bacterial Spot | 997 | 150 |
| 5 | `Pepper,_bell___healthy` | Bell Pepper | Healthy | 1,000 | 150 |
| 6 | `Potato___Early_blight` | Potato | Early Blight | 1,000 | 150 |
| 7 | `Potato___Late_blight` | Potato | Late Blight | 1,000 | 150 |
| 8 | `Potato___healthy` | Potato | Healthy | 152 | 150 |
| 9 | `Tomato___Bacterial_spot` | Tomato | Bacterial Spot | 1,000 | 150 |
| 10 | `Tomato___Early_blight` | Tomato | Early Blight | 1,000 | 150 |
| 11 | `Tomato___Late_blight` | Tomato | Late Blight | 1,000 | 149 |
| 12 | `Tomato___healthy` | Tomato | Healthy | 1,000 | 150 |
| **Total** | **12 classes** | **4 crops** | — | — | **1,799** |

---

## 4. Preprocessing & Split Pipeline
1. Decoded and verified every file in memory/disk as valid RGB image data.
2. Checked SHA-256 hashes (at download and training) plus perceptual difference hashes (`dHash`) before dataset splitting to ensure no duplicate images leaked across Train/Validation/Test splits.
3. Applied stratified split:
   - **Train:** `1,259` images (~70%)
   - **Validation:** `270` images (~15%)
   - **Held-out Test:** `270` images (~15%)
4. Resized images to `224 × 224` and applied `mobilenet_v2.preprocess_input` normalization.

---

## 5. Dataset Limitations
- **Controlled Lab Photography Domain Shift:** Most PlantVillage images feature single leaves placed flat on uniform neutral gray/dark studio backgrounds. Outdoor smartphone photos with complex soil backgrounds, harsh sunlight shadows, wet foliage, or overlapping leaves can reduce real-world field accuracy.
- **Limited Crop & Disease Coverage:** Only 4 crops and 12 classes are covered (e.g., Wheat rust, Rice blast, nutrient deficiencies, and insect damage are absent).
- **Subsampling:** Up to `150` images per class were sampled from the source pool to balance training time on CPU hardware; larger GPU-backed training runs across all PlantVillage images could improve recall on subtle lesion classes such as `Tomato___Early_blight`.

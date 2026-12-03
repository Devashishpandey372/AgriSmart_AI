# AgriSmart AI — Intelligent Crop Advisory & Farm Decision Support System

> **Development Freeze Checkpoint (B.Tech CSE Final-Year Project Presentation)**  
> **Completed & Verified:** Phases 1–5 + Phase 6A (Steps 1–2: RAG Source Verification, Corpus Ingestion, Multilingual Embeddings & ChromaDB Retrieval)  
> **Pending (Future Scope / Not Yet Implemented):** **Phases 6B–6E** — Live LLM provider integration, Express chat APIs (`/api/chat/*`), MongoDB chat models, and the React **AI Farmer Assistant** UI (`/assistant` placeholder remains an upcoming module).

---

## 1. Project Abstract

**AgriSmart AI** is an end-to-end agricultural decision-support platform built on the **MERN stack** (MongoDB, Express.js, React.js, Node.js) paired with a decoupled **Python + FastAPI Machine Learning microservice**. Designed for small and marginal farmers in India, the system centralizes farm profile management, soil parameter logging, machine-learning crop suitability recommendation, live weather-aware irrigation and fertilizer advisories, CNN-based leaf disease detection, regression-based crop yield forecasting, and a locally indexed Retrieval-Augmented Generation (RAG) knowledge foundation. Rather than exposing ML models directly to client browsers, all external API and ML calls pass through an authenticated Node.js gateway that enforces JWT session security, farm-level data isolation, MongoDB persistence, and graceful `503` service-outage handling.

---

## 2. Problem Statement

Small and marginal farmers frequently rely on fragmented intuition or generic recommendations because soil testing insights, localized weather forecasts, plant pathology screening, and historical yield data sit in disconnected tools. Generic chatbots and standalone academic prototypes often suffer from four major engineering gaps:
1. Lack of multi-farm, user-isolated record persistence.
2. Uncalibrated ML models suffering from unit mismatches (e.g., coconuts measured in nuts/ha vs. grains in tonnes/ha) or target/area leakage.
3. Missing failure handling when external APIs or ML models are offline.
4. Hallucinated agricultural claims when answers are not grounded in verified institutional references.

---

## 3. Objectives

1. Provide secure, farmer-scoped multi-farm management and persistent agronomic history in MongoDB.
2. Train and serve reproducible ML pipelines for **Crop Recommendation**, **Leaf Disease Detection**, and **Crop Yield Prediction** via FastAPI.
3. Integrate **Open-Meteo** live forecasts with 20-minute caching and transparent, rule-based **Fertilizer** and **Irrigation** advisories.
4. Build a governance-first local **RAG knowledge foundation** (`Phase 6A`) using license-verified FAO documents, `intfloat/multilingual-e5-small` embeddings, and persistent ChromaDB storage as the verified retrieval layer preceding future LLM integration (`Phase 6B+`).
5. Present an accessible, responsive, farmer-friendly React + Tailwind CSS dashboard without sacrificing engineering honesty about model scope and uncertainty.

---

## 4. Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend (`5173`)** | React 18, Vite 6, React Router DOM 7, Tailwind CSS 3.4, Axios (`withCredentials`), Recharts, React Icons |
| **Backend Gateway (`5000`)** | Node.js (v22), Express 4, Mongoose 8, JWT (`httpOnly` cookie), `bcryptjs`, `express-validator`, Multer 2.5 (`memoryStorage`), `helmet`, `cors`, `express-rate-limit` |
| **Database (`27017`)** | MongoDB Community Server `8.2.5` (`agrismart_ai` database; Collections: `users`, `farms`, `soilrecords`, `croppredictions`, `weathercaches`, `advisoryhistories`, `diseasepredictions`, `yieldpredictions`) |
| **ML & RAG Service (`8000`)** | Python `3.10.6`, FastAPI `0.116.1`, Uvicorn `0.35.0`, Pydantic `2.13.4`, Scikit-learn `1.7.2`, TensorFlow `2.18.0` / Keras `3.12.4`, PyTorch `2.7.1`, `sentence-transformers==6.3.0`, `chromadb==1.5.9`, `pypdf==7.2.0`, `beautifulsoup4` |
| **External APIs** | Open-Meteo Forecast & Geocoding APIs (`https://api.open-meteo.com/v1`, `https://geocoding-api.open-meteo.com/v1`) |

---

## 5. System Architecture

```text
React + Vite Client (http://localhost:5173)
   │  Axios REST + httpOnly JWT Cookie (/api/* via Vite dev proxy)
   ▼
Node.js + Express Gateway (http://localhost:5000)
   ├── Security: helmet, cors, express-rate-limit, JWT protect, express-validator
   ├── Farm Isolation: Strict farm.userId === req.user._id checks on every read/write
   ├── Private Media: Multer 5MB buffer -> private backend/uploads/disease/ (on ML success only)
   ├── MongoDB (127.0.0.1:27017/agrismart_ai)
   ├── Open-Meteo Weather & Geocoding APIs (cached 20 min in WeatherCache)
   └── Python FastAPI Microservice (http://127.0.0.1:8000)
          ├── Crop Recommendation: Random Forest Classifier (Joblib)
          ├── Disease Detection: MobileNetV2 Transfer Learning (.keras)
          ├── Yield Prediction: Random Forest Regressor (Joblib)
          └── Phase 6A RAG Foundation (offline-verified library, not yet exposed as chat endpoints):
                 └── intfloat/multilingual-e5-small -> ChromaDB (rag/storage/chroma/)
```

> **Architectural Invariant:** The React client **never** communicates directly with FastAPI or Open-Meteo. All requests traverse Express for authentication, ownership validation, auditing, and graceful `503` degradation.

---

## 6. Implemented Features & Current Phase Scope

### Completed & Verified (Phases 1–5 + Phase 6A Steps 1–2)
- **Phase 1 & 2 — Auth, Profiles & Multi-Farm Management:** Registration, login (`email` or 10-digit `phone`), logout, profile updates (`/profile`), and complete Farm CRUD (`/farms`, `/farms/new`, `/farms/:id`) with strict cross-user ownership checks (`403`).
- **Phase 3 — Soil Analysis & ML Crop Recommendation:** Interactive NPK/temperature/humidity/pH/rainfall logging (`/soil`), pH classification, ML crop recommendation (`/crop-recommendation`) returning primary crop + probability confidence + top alternatives, and persisted prediction history (`/crop-history`).
- **Phase 4 — Live Weather, Fertilizer & Irrigation Advisories:** Geocoding & farm lat/lng coordinate saving, current & 7-day forecast with 48-hour field alerts (`/weather`), ICAR/dataset-derived NPK & pH fertilizer guidance (`/fertilizer-advisory`), and rain-aware irrigation rules with explicit `Insufficient data` fallback (`/irrigation-advisory`).
- **Phase 5A — Leaf Disease Detection:** Drag-and-drop JPEG/PNG/WEBP upload (`/disease-detection`), 5 MB validation, MobileNetV2 inference with `0.60` confidence threshold (`isUncertain` flag for low-confidence scans), top 3 alternatives, protected owner-only image retrieval (`GET /api/disease/image/:id`), and dashboard recent-scans preview.
- **Phase 5B — Crop Yield Prediction:** Regional regression forecast (`/yield-prediction`) across `54` crops, `6` seasons, and `30` Indian states; automatic `acre -> hectare` farm area conversion; optional fertilizer/pesticide training-median defaults; dual output distinguishing `tonnes/hectare` from total `tonnes` production; live dashboard **Expected Yield** KPI card.
- **Phase 6A (Steps 1–2) — Curated Knowledge Base & Local RAG Retrieval:** Audited `19` official agricultural URLs, ingested `5` explicitly license-permitted FAO publications (`70` indexed chunks in local ChromaDB), built E5 (`384`-D) embeddings and metadata-filtered `RetrieverService`.

### Pending (Not Implemented Yet — Frozen Before Phase 6B)
- **Phase 6B–6E:** LLM provider integration (`LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`), Hindi/English/Hinglish answer generation, Express `/api/chat/*` routes, `ChatConversation` / `ChatMessage` MongoDB models, and the interactive React **AI Farmer Assistant** page (`/assistant` remains an explicit "Phase 6 Coming Soon" placeholder).

---

## 7. Machine Learning Algorithms & Verified Evaluation Metrics

| Module | Selected Algorithm & Version | Split / Validation Strategy | Verified Evaluation Metrics | Model Caveats |
| :--- | :--- | :--- | :--- | :--- |
| **Crop Recommendation** *(Phase 3)* | `RandomForestClassifier` (`crop-random-forest-v1.0.0`, `StandardScaler` Pipeline) | Stratified 80/20 split (`1,760` train / `440` test) + 5-Fold Stratified CV | 5-Fold CV Accuracy: **0.9938** (±0.0045)<br>CV Macro F1: **0.9937**<br>Test Accuracy: **0.9955** (Macro F1: **0.9955**) | Reflects statistical separation across 22 uniform dataset crops; excludes soil texture & pests. |
| **Crop Disease Detection** *(Phase 5A)* | `MobileNetV2` ImageNet Transfer Learning + GAP + Dropout + Dense Softmax (`disease-mobilenetv2-v1.0.0`) | SHA-256 + perceptual dHash dedup → Stratified 70/15/15 (`1,259` / `270` / `270`); 10 warmup + 3 fine-tuning CPU epochs | Test Accuracy: **91.85% (`0.918519`)**<br>Macro F1: **0.914846**<br>Weighted F1: **0.915081** | Lab backgrounds; weakest class `Tomato___Early_blight` (Recall `0.5455`, F1 `0.6667`); `isUncertain` `< 0.60`. |
| **Crop Yield Prediction** *(Phase 5B)* | `RandomForestRegressor` (`OneHotEncoder` + normalized per-ha inputs, `yield-random-forest-regressor-v1.0.0`) | Temporal hold-out split: Train `1997–2015` (`15,181`), Val `2016–2017` (`2,078`), Test `2018–2020` (`2,146`) | Val MAE `1.1829`, RMSE `3.3776`, **R² `0.9146`**<br>Test **MAE `1.3693`**, **RMSE `4.3245`**, **R² `0.8734`** | Trained on historical state-level aggregates (`1997–2020`); `Coconut` excluded due to unit mismatch. |

---

## 8. Dataset Details

| Dataset | Location | Size & Structure | Cleaning & Audit |
| :--- | :--- | :--- | :--- |
| **Crop Recommendation CSV** | `ml-service/datasets/Crop_recommendation.csv` | `2,200` rows × `8` columns (`N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `label`); `22` crops (`100` each) | `0` missing values, `0` duplicates (`DATASET_DOCUMENTATION.md`) |
| **PlantVillage 12-Class Subset** | `ml-service/disease/datasets/plantvillage_subset/` | `1,799` verified RGB images (`224×224` target) across `12` leaf classes (`Bell Pepper`, `Corn/Maize`, `Potato`, `Tomato`) | `1` duplicate skipped on download, `0` corrupted, SHA-256 + dHash checked (`DISEASE_DATASET_DOCUMENTATION.md`) |
| **Indian Crop Yield CSV** | `ml-service/yield/datasets/crop_yield.csv` | `19,689` raw rows × `10` columns (`1997–2020`, `30` states, `6` seasons) | Cleaned to `19,405` rows (`54` crops): excluded `172` `Coconut` rows (nuts/ha), `105` non-positive rows, `7` `Yield > 180` outliers; normalized `Fertilizer/Area` & `Pesticide/Area` (`YIELD_DATASET_DOCUMENTATION.md`) |
| **Agricultural Knowledge Manifest** | `ml-service/rag/knowledge_base/corpus_manifest.json` | `19` official agricultural URLs audited across FAO, ICAR, DAC&FW/SHC, TNAU | `5` FAO entries `verified_ingestable` (`42` PDF pages + `3` HTML docs = `70` chunks); `10` link-only (unclear/All Rights Reserved), `1` SPA manual review, `3` inaccessible |

---

## 9. RAG Architecture & Retrieval Results (Phase 6A Step 1–2)

- **Pipeline Components (`ml-service/rag/`):**
  1. `MultilingualE5EmbeddingProvider`: Lazy CPU-first `intfloat/multilingual-e5-small` (`384`-D, cached HF revision `614241f622f53c4eeff9890bdc4f31cfecc418b3`, `"passage: "` / `"query: "` prefixes).
  2. `document_loader.py` & `text_cleaner.py`: Page-by-page `pypdf` extraction + $O(N)$ BeautifulSoup DOM walker preserving Hindi Devanagari and NPK/pH/unit notations.
  3. `TextChunker` & `ingest_knowledge_base.py`: `700`-token chunks, `100`-token overlap, SHA-256 deterministic chunk IDs, strict license whitelist, idempotent re-runs (`5/5` duplicates skipped).
  4. `ChromaVectorStoreProvider` (`agrismart_agriculture_kb` under `ml-service/rag/storage/chroma/`, HNSW cosine space, `70` chunks verified persistent after reopen).
  5. `RetrieverService`: Metadata filtering (`language`, `crop`, `category`, `publisher`, `source_id`), per-source deduplication, empirically calibrated cosine threshold (`0.79`).

- **Observed Real Retrieval Results (`top_k=3`, `threshold=0.79` — Previously Verified):**
  - **English Irrigation Query:** `has_relevant_context=True`, **2 hits** (`fao_irrigation_paper56_ch8`: `0.890753`, `fao_irrigation_paper56_toc`: `0.865883`)
  - **English IPM Query:** `has_relevant_context=True`, **3 hits** (`fao_save_grow_pushpull_i5304e`: `0.883391`, `fao_ipm_overview`: `0.839094`, `fao_ipm_field_guide_ca8334en` p.32: `0.808101`)
  - **Hindi Irrigation Query (`"मिट्टी में पानी की कमी..."`):** `has_relevant_context=True`, **1 hit** (`fao_irrigation_paper56_ch8`: `0.803825`)
  - **Hinglish Maize IPM Query:** `has_relevant_context=True`, **3 hits** (`fao_save_grow_pushpull_i5304e`: `0.829377`, `fao_ipm_overview`: `0.802753`, `fao_ipm_field_guide_ca8334en`: `0.799488`)
  - **Off-Topic Negative Control (`Kubernetes TLS`):** `has_relevant_context=False`, **0 hits** (`raw_top1_similarity: 0.776495 < 0.79`)
- **Tests Run (Previously Verified):** Phase 6A unit/dependency tests **10/10 passed (`35.341s`)**; Phase 3 & Phase 5 ML unit/API tests **16/16 passed (`6.048s`)**; Phase 5 E2E + regression suite **23/23 checks passed**; Vite production build **554 modules built (`17.82s`)**.

---

## 10. Security Features

- **Authentication:** `bcryptjs` password hashing (`12` rounds) and signed JWT tokens stored in **`httpOnly` cookies** (`agrismart_token`), never exposed in `localStorage`.
- **Authorization & Farm Isolation:** Ownership verified server-side (`farm.userId === req.user._id`) on farms, soil records, crop/yield/disease histories, advisories, and leaf image downloads (`GET /api/disease/image/:id` returns `403` to other users and `401` unauthenticated).
- **HTTP & Input Hardening:** `helmet`, strict CORS origin with credentials, global `/api` rate limiting (`300 req / 15 min`), `express-validator` schemas, and Multer memory upload checks (`<= 5 MB`, MIME + Pillow image decode check; written to private `backend/uploads/disease/` only after ML success).
- **RAG & Repository Hygiene:** ChromaDB rejects PII metadata keys (`FORBIDDEN_PII_KEYS`), and `.gitignore` excludes all `.env` files, `backend/uploads/`, `ml-service/rag/storage/*`, and `ml-service/rag/knowledge_base/downloads/`.

---

## 11. Known Limitations

1. **AI Farmer Assistant UI/LLM (`Phase 6B–6E`) Pending:** The `/assistant` sidebar route intentionally shows the upcoming module placeholder because LLM integration is frozen for post-presentation work.
2. **Dataset Scope & Agricultural Caveats:** ML recommendations and disease scans are preliminary decision support (PlantVillage covers 4 crops/12 classes on studio backgrounds; Yield model uses historical state aggregates; Irrigation advisory has no physical soil-moisture sensors).
3. **RAG Corpus Coverage:** The local vector store currently contains `5` open-access FAO documents (`70` chunks on ETc/water stress and IPM/Push-Pull); copyrighted ICAR/CPRI PDFs and client-rendered DAC&FW/Soil Health Card pages were withheld from automatic ingestion pending explicit reuse permission.
4. **Live Internet Dependency for Weather:** Open-Meteo current/forecast APIs require internet connectivity on the backend host (falling back to 20-minute `WeatherCache` or returning honest `503` / `Insufficient data`).

---

## 12. Local Setup & Exact Startup Commands

### Prerequisites
- **MongoDB** running locally as a Windows Service (`MongoDB` on `127.0.0.1:27017`)
- **Node.js** v18+ (`v22.19.0` tested) & **Python** `3.10.6`
- Valid `.env` files already configured in `backend/.env` and `frontend/.env`

### Start All 3 Services in Separate Terminals

```powershell
# Terminal 1 — Python FastAPI ML Service (http://127.0.0.1:8000, Swagger at /docs)
cd d:\Projects\AgriSmart_AI\ml-service
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2 — Node.js Express Backend (http://localhost:5000)
cd d:\Projects\AgriSmart_AI\backend
npm run dev
```

```powershell
# Terminal 3 — React + Vite Frontend (http://localhost:5173)
cd d:\Projects\AgriSmart_AI\frontend
npm run dev
```

*(Optional verification without modifying models: run `python -m unittest discover -s rag/tests -v` and `python -m unittest discover -s tests -v` inside `ml-service/`.)*

---

## 13. Presentation Demonstration Sequence

1. **System Architecture & Health Check:** Open `http://localhost:5173` (Landing Page), verify live backend/DB status via `/api/health` (`connected`) and FastAPI Swagger UI at `http://127.0.0.1:8000/docs`.
2. **Farmer Registration & Farm Management (Phases 1–2):** Register or log in (`httpOnly` JWT cookie), inspect farmer profile, and create/open a farm (e.g., `Pune, Maharashtra`, `4 acres`, save GPS coordinates).
3. **Soil Analysis & ML Crop Recommendation (Phase 3):** Log NPK/pH/temperature/humidity/rainfall in `/soil`, then run `/crop-recommendation` to show Random Forest recommendation (`rice` / matching crop), probability confidence, and MongoDB history.
4. **Live Weather, Fertilizer & Irrigation Advisories (Phase 4):** Open `/weather` to fetch live Open-Meteo 7-day forecast + alerts, then show `/fertilizer-advisory` (NPK/pH comparison) and `/irrigation-advisory` (rainfall-aware status + sensor disclaimer).
5. **Leaf Disease Detection (Phase 5A):** Navigate to `/disease-detection`, upload a test leaf image (e.g., from `ml-service/disease/datasets/plantvillage_subset/Tomato___Late_blight/`), highlight MobileNetV2 confidence, `0.60` uncertainty threshold, top-3 probabilities, and protected image rendering.
6. **Crop Yield Prediction (Phase 5B):** Open `/yield-prediction`, show automatic acre-to-hectare conversion + "Use Latest Soil Rainfall", submit forecast, and contrast `tonnes/hectare` vs. total `tonnes` output alongside the updated **Expected Yield** KPI on `/dashboard`.
7. **RAG Knowledge Foundation Demo (Phase 6A — Terminal):** Highlight `corpus_manifest.json` (`19` audited sources, strict copyright compliance), demonstrate `python -m rag.ingestion.ingest_knowledge_base --dry-run` (or query `RetrieverService` via a read-only CLI snippet) to showcase verified FAO retrieval in English, Hindi, and Hinglish while noting **Phase 6B–6E** as future scope.

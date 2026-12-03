# AgriSmart AI — Intelligent Crop Advisory & Farm Decision Support System

AgriSmart AI is a full-stack B.Tech Computer Science Engineering project built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js) and a dedicated **Python + FastAPI Machine Learning microservice**.

## System Architecture

```text
React + Vite Frontend (Tailwind CSS, Recharts, Axios withCredentials)
        │
        ▼  REST API (/api/*) + httpOnly JWT Cookie
Node.js + Express Backend (Mongoose, JWT, bcryptjs, express-validator, Axios)
        ├──► MongoDB Database (agrismart_ai)
        ├──► Open-Meteo Weather & Geocoding APIs (Cached in WeatherCache)
        └──► Python FastAPI ML Microservice (http://127.0.0.1:8000)
                 ├── Crop Recommendation (Scikit-learn Random Forest Pipeline + Joblib)
                 ├── Crop Disease Detection (TensorFlow/Keras MobileNetV2 Transfer Learning)
                 └── Crop Yield Prediction (Scikit-learn Random Forest Regressor + Joblib)
```

> The React frontend never talks directly to the Python ML service or Open-Meteo APIs. All external & ML requests pass through Node.js/Express, which validates JWT authentication, enforces farm ownership, caches/persists records in MongoDB, and handles external outages gracefully (`503`).

## Project Structure

```text
AgriSmart_AI/
├── frontend/                  # React + Vite + Tailwind CSS client
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/          # ProtectedRoute, PublicOnlyRoute
│   │   │   ├── common/        # ConfirmModal, EmptyState, LanguageSwitch, Logo, StatCard
│   │   │   ├── crops/         # CropArtwork
│   │   │   ├── farms/         # FarmForm (including optional lat/lng)
│   │   │   ├── layout/        # PublicNavbar, DashboardLayout
│   │   │   ├── soil/          # SoilParameterForm
│   │   │   └── weather/       # WeatherIcon
│   │   ├── constants/         # Navigation, Indian states, soil options, crop metadata
│   │   ├── context/           # AuthContext
│   │   ├── pages/             # Landing, Login, Register, Dashboard, Profile, Farms, Soil, CropRecommendation, CropHistory, Weather, FertilizerAdvisory, IrrigationAdvisory, DiseaseDetection, YieldPrediction
│   │   └── services/          # Axios API client
│   └── package.json
├── backend/                   # Node.js + Express + MongoDB API server
│   ├── src/
│   │   ├── config/            # env.js, db.js, agronomicRules.js
│   │   ├── controllers/       # auth, user, farm, soil, crop, weather, fertilizer, irrigation, disease, yield
│   │   ├── middleware/        # authMiddleware, uploadMiddleware (Multer), validateRequest, errorHandler
│   │   ├── models/            # User, Farm, SoilRecord, CropPrediction, WeatherCache, AdvisoryHistory, DiseasePrediction, YieldPrediction
│   │   ├── routes/            # health, auth, users, farms, soil, crop, weather, fertilizer, irrigation, disease, yield
│   │   ├── services/          # auth, user, farm, soil, mlClient, crop, weather, fertilizer, irrigation, disease, yield
│   │   └── utils/             # AppError, token.js
│   └── package.json
├── ml-service/                # Python FastAPI ML microservice (Phase 3 & Phase 5)
│   ├── datasets/              # Crop_recommendation.csv
│   ├── models/                # Crop recommendation Joblib pipeline, metadata JSON, reports
│   ├── disease/               # PlantVillage 12-class subset, MobileNetV2 .keras model, reports, FastAPI router/service
│   ├── yield/                 # crop_yield.csv dataset, Random Forest Regressor Joblib pipeline, training & reports
│   ├── routers/               # crop_router.py, yield_router.py (plus disease/routers/disease_router.py)
│   ├── services/              # crop_service.py, yield_service.py (plus disease/services/disease_service.py)
│   ├── tests/                 # test_crop_ml.py, test_disease_ml.py, test_yield_ml.py
│   ├── training/              # train_crop_model.py
│   ├── main.py                # FastAPI app v3.0.0
│   └── requirements.txt
├── API_DOCUMENTATION.md
├── DATASET_DOCUMENTATION.md
├── DEVELOPMENT_PROGRESS.md
├── DISEASE_DATASET_DOCUMENTATION.md
├── DISEASE_DETECTION_REPORT.md
├── FERTILIZER_ADVISORY_REPORT.md
├── IRRIGATION_ADVISORY_REPORT.md
├── ML_MODEL_REPORT.md
├── PHASE5_PROGRESS.md
├── WEATHER_INTEGRATION.md
├── YIELD_DATASET_DOCUMENTATION.md
├── YIELD_PREDICTION_REPORT.md
└── README.md
```

## Prerequisites

- **Node.js** v18+ (tested with v22.19.0)
- **npm** v9+
- **MongoDB** Community Server running locally on `127.0.0.1:27017`
- **Python** 3.10+ (tested with 3.10.6)

## Local Setup & Running All 3 Services Separately

### 1. Environment Variables

- **Backend (`backend/.env`):**
  ```env
  PORT=5000
  NODE_ENV=development
  MONGO_URI=mongodb://127.0.0.1:27017/agrismart_ai
  CLIENT_URL=http://localhost:5173
  JWT_SECRET=replace_with_a_secure_random_secret_in_production
  JWT_EXPIRES_IN=7d
  COOKIE_NAME=agrismart_token
  ML_SERVICE_URL=http://127.0.0.1:8000
  WEATHER_API_URL=https://api.open-meteo.com/v1
  GEOCODING_API_URL=https://geocoding-api.open-meteo.com/v1
  WEATHER_CACHE_TTL_MINUTES=20
  ```
- **Frontend (`frontend/.env`):**
  ```env
  VITE_API_BASE_URL=/api
  ```

### 2. Install Dependencies

```bash
# Terminal 1 — Backend
cd backend
npm install

# Terminal 2 — Frontend
cd frontend
npm install

# Terminal 3 — Python ML Service
cd ml-service
pip install -r requirements.txt
```

### 3. Train ML Models (First Time / Retraining)

```bash
cd ml-service

# Phase 3: Crop Recommendation Random Forest
python training/train_crop_model.py

# Phase 5A: Crop Disease Detection (MobileNetV2 Transfer Learning)
python disease/training/download_plantvillage_subset.py
python disease/training/train_disease_model.py

# Phase 5B: Crop Yield Prediction (Regression)
python yield/training/train_yield_model.py
```

### 4. Start the 3 Services in Separate Terminals

```bash
# Terminal 1 — Python FastAPI ML Service (http://127.0.0.1:8000, Swagger at /docs)
cd ml-service
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Node.js Express Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 3 — React + Vite Frontend (http://localhost:5173)
cd frontend
npm run dev
```

### 5. Run Automated Tests

```bash
# Python FastAPI ML unit tests
cd ml-service
python -m unittest discover -s tests -v

# Frontend production build check
cd frontend
npm run build
```

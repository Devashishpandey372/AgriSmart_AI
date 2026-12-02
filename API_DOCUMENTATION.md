# AgriSmart AI — API Documentation

## 1. Node.js / Express Backend (`http://localhost:5000`)

Authentication uses an `httpOnly` JWT cookie (`agrismart_token`) set on registration/login (`withCredentials: true` on Axios), with optional `Authorization: Bearer <token>` header support.

### Health
- `GET /` — API metadata
- `GET /api/health` — Backend uptime and live MongoDB connection state (`readyState`)

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register farmer (`name, email, phone, password, confirmPassword, language, village, district, state, pinCode`), bcrypt hash (`12` rounds), sets JWT cookie.
- `POST /api/auth/login` — Login via `identifier` (email or 10-digit mobile) + `password`, sets JWT cookie.
- `POST /api/auth/logout` — Clears auth cookie.
- `GET /api/auth/me` *(Protected)* — Returns authenticated farmer object.

### Farmer Profile (`/api/users`) *(Protected)*
- `GET /api/users/profile` — Returns authenticated farmer profile.
- `PUT /api/users/profile` — Updates `name`, `phone`, `language`, `village`, `district`, `state`, `pinCode`.

### Farm Management (`/api/farms`) *(Protected, Owner-Verified)*
- `GET /api/farms` — Lists authenticated farmer's farms and area summary (`totalFarms`, `totalAreaAcres`, `totalAreaHectares`, `locations`).
- `POST /api/farms` — Creates farm assigned to `req.user._id`.
- `GET /api/farms/:id` — Returns owned farm (`403` if owned by another user).
- `PUT /api/farms/:id` — Updates owned farm (`403` if owned by another user).
- `DELETE /api/farms/:id` — Deletes owned farm (`403` if owned by another user).

### Soil Analysis (`/api/soil`) *(Protected, Farm Ownership Verified)*
- `GET /api/soil` — Lists recent soil records across all farms owned by the user.
- `POST /api/soil`
  - **Body:** `{ "farmId": "...", "nitrogen": 90, "phosphorus": 42, "potassium": 43, "temperature": 25, "humidity": 80, "ph": 6.5, "rainfall": 220 }`
  - **Response (`201 Created`):** `{ success: true, soilRecord, farm, analysis }` (`403` if `farmId` belongs to another user).
- `GET /api/soil/record/:id` — Returns single owned soil record and pH classification summary.
- `GET /api/soil/:farmId` — Lists soil records for an owned farm.

### ML Crop Recommendation (`/api/crop`) *(Protected, Farm Ownership Verified)*
- `GET /api/crop/model-info` — Proxies active model metadata and 5-model comparison metrics from FastAPI.
- `POST /api/crop/recommend`
  - **Body:** `{ "farmId": "...", "soilRecordId": "..." }` **or** `{ "farmId": "...", "nitrogen": 90, "phosphorus": 42, "potassium": 43, "temperature": 25, "humidity": 80, "ph": 6.5, "rainfall": 220 }`
  - **Behavior:** Verifies JWT and farm ownership, ensures a saved `SoilRecord`, forwards soil parameters to FastAPI `POST /predict-crop`, saves `CropPrediction` in MongoDB, and returns `{ success: true, prediction, soilRecord, farm }`.
  - **Error (`503 Service Unavailable`):** Returned gracefully if FastAPI is offline or model artifacts are missing (never returns fake predictions).
- `GET /api/crop/history` — Returns all `CropPrediction` records owned by the authenticated farmer (populated with farm & soil details).
- `GET /api/crop/history/:farmId` — Returns prediction history for an owned farm (`403` if owned by another user).

---

## 2. Python FastAPI ML Microservice (`http://127.0.0.1:8000`)

Interactive Swagger UI available at `http://127.0.0.1:8000/docs`.

- `GET /health` — Reports `{ success, service, modelLoaded, modelVersion }`.
- `GET /model-info` — Returns selected model metadata, feature order, classes, CV/test metrics, and 5-model comparison table (`503` if model artifacts unavailable).
- `POST /predict-crop`
  - **Body:** `{ "N": 90, "P": 42, "K": 43, "temperature": 25, "humidity": 70, "ph": 6.5, "rainfall": 120 }`
  - **Response (`200 OK`):**
    ```json
    {
      "success": true,
      "recommendedCrop": "rice",
      "confidence": 0.84,
      "alternatives": [
        { "crop": "jute", "confidence": 0.14 },
        { "crop": "papaya", "confidence": 0.01 }
      ],
      "modelVersion": "crop-random-forest-v1.0.0"
    }
    ```
  - **Validation:** Returns `422 Unprocessable Entity` for out-of-range agricultural inputs.

---

## 3. Planned Endpoints (Upcoming Phases)

- **Phase 4:** `GET /api/weather/:farmId`, Fertilizer & Irrigation advisory endpoints
- **Phase 5:** `POST /api/disease/predict`, `GET /api/disease/history/:farmId`, `POST /api/yield/predict`, `GET /api/yield/history/:farmId`
- **Phase 6:** `POST /api/chat`, `GET /api/chat/history`

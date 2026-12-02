# AgriSmart AI — API Documentation

Base URL (Local Development): `http://localhost:5000`

---

## Implemented Endpoints (Phase 1)

### 1. API Root
- **Method & Path:** `GET /`
- **Description:** Returns basic API metadata and the health check path.
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "name": "AgriSmart AI API",
    "version": "1.0.0-phase1",
    "healthEndpoint": "/api/health"
  }
  ```

### 2. Health & Database Connectivity Check
- **Method & Path:** `GET /api/health`
- **Description:** Reports backend server uptime and live MongoDB connection state (`mongoose.connection.readyState`). Returns `200` when connected and `503` if MongoDB is disconnected.
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "service": "agrismart-ai-backend",
    "phase": 1,
    "uptimeSeconds": 12,
    "timestamp": "2026-12-02T17:10:00.000Z",
    "database": {
      "state": "connected",
      "readyState": 1,
      "host": "127.0.0.1",
      "name": "agrismart_ai"
    }
  }
  ```

---

## Planned Endpoints (Upcoming Phases)

### Phase 2 — Authentication & Farms
- `POST /api/auth/register` — Register a farmer account (bcrypt password hashing)
- `POST /api/auth/login` — Authenticate farmer and issue JWT
- `GET /api/auth/me` — Fetch authenticated farmer profile
- `GET /api/farms` — List farms owned by the authenticated farmer
- `POST /api/farms` — Create a farm record
- `GET /api/farms/:id` — Get a specific farm (owner-verified)
- `PUT /api/farms/:id` — Update a farm (owner-verified)
- `DELETE /api/farms/:id` — Delete a farm (owner-verified)

### Phase 3 — Soil & Crop Recommendation
- `POST /api/soil` — Save soil parameters for a farm
- `GET /api/soil/:farmId` — Get soil records for a farm
- `GET /api/soil/record/:id` — Get a single soil record
- `POST /api/crop/recommend` — Run ML crop recommendation via FastAPI and save result
- `GET /api/crop/history/:farmId` — Get crop recommendation history for a farm

### Phase 4 — Weather Advisory
- `GET /api/weather/:farmId` — Fetch weather & advisory messages for a farm's location

### Phase 5 — Disease Detection & Yield Prediction
- `POST /api/disease/predict` — Upload leaf image for MobileNetV2 disease screening
- `GET /api/disease/history/:farmId` — Get disease screening history
- `POST /api/yield/predict` — Predict crop yield via FastAPI regression model
- `GET /api/yield/history/:farmId` — Get yield prediction history

### Phase 6 — AI Chatbot
- `POST /api/chat` — Send message to AgriSmart Assistant
- `GET /api/chat/history` — Retrieve user's chat history

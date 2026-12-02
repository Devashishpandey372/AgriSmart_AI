# AgriSmart AI — Intelligent Crop Advisory & Farm Decision Support System

AgriSmart AI is a full-stack B.Tech Computer Science Engineering project built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js) and a dedicated **Python + FastAPI Machine Learning microservice**.

## System Architecture

```text
React + Vite Frontend (Tailwind CSS, Recharts, Axios)
        │
        ▼  REST API (/api/*)
Node.js + Express Backend (Mongoose, JWT, bcrypt, Multer)
        ├──► MongoDB Database (agrismart_ai)
        └──► Python FastAPI ML Service (Phase 3+)
                 ├── Crop Recommendation (Scikit-learn + Joblib)
                 ├── Disease Detection (TensorFlow/Keras MobileNetV2)
                 └── Yield Prediction (Regression + XGBoost)
```

## Project Structure

```text
AgriSmart_AI/
├── frontend/                  # React + Vite + Tailwind CSS client
│   ├── src/
│   │   ├── components/        # Reusable UI and layout components
│   │   ├── constants/         # Navigation and module metadata
│   │   ├── pages/             # Landing, Login, Register, Dashboard, Module views
│   │   └── services/          # Axios API client
│   ├── .env.example
│   └── package.json
├── backend/                   # Node.js + Express + MongoDB API server
│   ├── src/
│   │   ├── config/            # Environment and MongoDB connection helpers
│   │   ├── middleware/        # Error handling middleware
│   │   ├── routes/            # REST route definitions
│   │   ├── app.js             # Express app with Helmet, CORS, rate limiting
│   │   └── server.js          # Server entry point
│   ├── .env.example
│   └── package.json
├── ml-service/                # Python FastAPI ML microservice (added in Phase 3)
├── API_DOCUMENTATION.md       # Living REST API reference
├── DEVELOPMENT_PROGRESS.md    # Phase-by-phase progress tracker
└── README.md
```

## Prerequisites

- **Node.js** v18+ (tested with v22.19.0)
- **npm** v9+
- **MongoDB** Community Server running locally on `127.0.0.1:27017` (or MongoDB Atlas URI)
- **Python** 3.10+ (needed starting Phase 3 for the FastAPI ML service)

## Local Setup (Phase 1)

### 1. Configure Environment Variables

Copy the example environment files if they do not exist:

- **Backend (`backend/.env`):**
  ```env
  PORT=5000
  NODE_ENV=development
  MONGO_URI=mongodb://127.0.0.1:27017/agrismart_ai
  CLIENT_URL=http://localhost:5173
  JWT_SECRET=replace_with_a_secure_random_secret
  JWT_EXPIRES_IN=7d
  ML_SERVICE_URL=http://127.0.0.1:8000
  ```

- **Frontend (`frontend/.env`):**
  ```env
  VITE_API_BASE_URL=/api
  ```

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Run the Application

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Client (http://localhost:5173)
cd frontend
npm run dev
```

### 4. Verify Phase 1

- Visit `http://localhost:5000/api/health` to confirm Express and MongoDB connectivity.
- Visit `http://localhost:5173` for the Landing Page, `/login`, `/register`, and `/dashboard`.

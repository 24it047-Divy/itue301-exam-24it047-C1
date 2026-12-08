# MediSlot — ITUE301 Set B (`itue301-exam-24it047-C1`)

Full-stack project for **MediSlot**, built with a React + Vite frontend and an Express.js backend.

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # JWT configuration (1h expiry)
│   │   ├── data/            # In-memory seeded store & user sanitizer
│   │   ├── middleware/      # requestLogger, authGuard, authorize, validateAppointment, error handlers
│   │   ├── routes/          # authRoutes, doctorRoutes, appointmentRoutes
│   │   ├── app.js           # Express app setup
│   │   └── index.js         # Server entry point
│   └── tests/               # Integration tests (node --test)
├── frontend/                # React + Vite web application
├── .env.example             # Sample environment variables
├── .gitignore               # Ignored files and directories (node_modules, .env, dist)
└── README.md
```

## Getting Started

### 1. Local MongoDB Community Server & MongoDB Compass

1. Ensure **MongoDB Community Server** is installed and running locally on `127.0.0.1:27017` (Windows Service: `MongoDB`).
2. Open **MongoDB Compass** and connect using:
   ```text
   mongodb://127.0.0.1:27017/medislot
   ```
3. After starting the backend (`npm run dev`), refresh Compass to view the `medislot` database and its `users`, `doctors`, and `appointments` collections (including seeded doctors and indexes).

### 2. Environment Setup

Copy `.env.example` to `.env` in `backend/`:

```bash
cp .env.example backend/.env
```

Default local connection string in `.env.example`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
```

### 3. Backend (Express + Mongoose)

```bash
cd backend
npm install
npm run dev
```

Run backend API tests (uses `mongodb://127.0.0.1:27017/medislot_test`):

```bash
cd backend
npm test
```

### 4. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to the backend on `http://localhost:5000`.

## API Endpoints

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check (`200`) |
| `POST` | `/api/auth/register` | Public | Register a new `patient` account (`201`, `400`, `409`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a 1h JWT (`200`, `400`, `401`) |
| `GET` | `/api/doctors` | Public | List doctors with optional `specialty` and `available` filters (`200`) |
| `PATCH` | `/api/doctors/:id` | `doctor` (own) / `admin` | Update doctor profile or slots (`200`, `400`, `401`, `403`, `404`) |
| `POST` | `/api/appointments` | `patient` | Book an appointment (`201`, `400`, `401`, `403`, `404`, `409`) |
| `GET` | `/api/appointments/my` | `patient` / `doctor` / `admin` | Get appointments scoped to the authenticated user (`200`, `401`) |
| `PATCH` | `/api/appointments/:id/cancel` | `patient` (own) / `admin` | Cancel an appointment (`200`, `400`, `401`, `403`, `404`) |
| `PATCH` | `/api/appointments/:id/status` | `doctor` (own) / `admin` | Update status to `confirmed`, `completed`, or `cancelled` (`200`, `400`, `401`, `403`, `404`) |

### Seeded Accounts (for testing)
- **Doctor 1 (`doc-1`)**: `dr.sharma@medislot.com` / `Doctor@123`
- **Doctor 2 (`doc-2`)**: `dr.patel@medislot.com` / `Doctor@123`
- **Admin**: `admin@medislot.com` / `Admin@123`

## Richardson Maturity Model (RMM) Assessment

The MediSlot Express API is implemented at **Richardson Maturity Model Level 2**:

- **Level 0 (The Swamp of POX) — Surpassed:** The API does not funnel all operations through a single endpoint using `POST` RPC-style payloads.
- **Level 1 (Resources) — Achieved:** Endpoints are organized around distinct domain resources (`/api/auth`, `/api/doctors`, `/api/doctors/:id`, `/api/appointments`, `/api/appointments/my`, `/api/appointments/:id/cancel`, `/api/appointments/:id/status`).
- **Level 2 (HTTP Verbs & Status Codes) — Achieved:** Operations use semantically appropriate HTTP methods (`GET` for safe reads, `POST` for resource creation and auth actions, `PATCH` for partial state/profile updates) and standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
- **Level 3 (Hypermedia Controls / HATEOAS) — Not Implemented:** Responses return clean JSON payloads without hypermedia `_links` for state-driven navigation. Adding HATEOAS links to appointment and doctor responses would advance the API to Level 3.

## Frontend Build & Lazy Loading (`React.lazy` + `Suspense`)

`DoctorPanel` is code-split using `React.lazy` and `Suspense` in `frontend/src/App.jsx` so patients never download doctor-only code, and only users with `role === "doctor"` can access it.

### Production Build Size Comparison (`vite build`)

| Build Stage | Main JS Bundle | Separate `DoctorPanel` Chunk | Total JS |
| :--- | :--- | :--- | :--- |
| **Before `React.lazy`** (static import) | `dist/assets/index-BJceVBDx.js` — `239.22 kB` (`73.65 kB` gzip) | None (bundled in main) | `239.22 kB` |
| **After `React.lazy`** (`Suspense`) | `dist/assets/index-CVlEryri.js` — `237.61 kB` (`73.73 kB` gzip) | `dist/assets/DoctorPanel-DV5Po4Fr.js` — `3.00 kB` (`1.21 kB` gzip) | `240.61 kB` |

### Verifying Separate Chunk & Slow 3G in Chrome DevTools

1. Start backend (`cd backend && npm.cmd run dev`) and frontend (`cd frontend && npm.cmd run dev` or `npm.cmd run preview`).
2. Open Chrome DevTools (`F12`) → **Network** tab → filter by **JS** → set throttling to **Slow 3G**.
3. Log in as a patient: notice `DoctorPanel-*.js` is **not** requested.
4. Log out and sign in as the seeded doctor (`dr.sharma@medislot.com` / `Doctor@123`):
   - The `Suspense` fallback (`Loading Doctor Panel...`) appears briefly while the browser fetches the separate `DoctorPanel-*.js` chunk over Slow 3G.
   - Once downloaded, `DoctorPanel` renders the doctor's appointment queue.

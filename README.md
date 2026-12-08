# MediSlot — ITUE301 Set B (`itue301-exam-24it047-C1`)

Initial full-stack project setup for **MediSlot**, built with a React + Vite frontend and an Express backend.

## Project Structure

```text
.
├── backend/          # Express API server (GET /api/health)
├── frontend/         # React + Vite web application
├── .env.example      # Sample environment variables
├── .gitignore        # Ignored files and directories (node_modules, .env, dist)
└── README.md
```

## Getting Started

### 1. Environment Setup

Copy `.env.example` to `.env` in `backend/` (or root) as needed:

```bash
cp .env.example backend/.env
```

### 2. Backend (Express)

```bash
cd backend
npm install
npm run dev
```

The backend runs on `http://localhost:5000` and exposes:
- `GET /api/health` — returns server health status JSON.

### 3. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to the backend.

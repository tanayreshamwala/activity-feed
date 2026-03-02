# Activity Feed (MERN)

Project structure:

- `backend/` – Express + MongoDB activity feed API
- `frontend/` – React activity feed UI

## Quick start

1. Start backend:
   - `cd backend`
   - `npm i`
   - `npm run dev` (API server)
   - Optional queue worker: `npm run worker:dev` (required only if `QUEUE_ENABLED=true`)
2. Start frontend:
   - `cd frontend`
   - `npm i`
   - `npm run dev`

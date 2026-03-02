# Activity Feed Frontend

React (hooks-only) client for the activity feed API.

## Setup

1. `cd frontend`
2. Copy `.env.example` to `.env`
3. `npm i`
4. `npm run dev`

## Features

- Infinite scroll with cursor-based API (`GET /activities?cursor=<ISO_DATE>&limit=20`)
- Real-time updates via mock interval (replace with WebSocket later)
- Filtering by activity type and actor name
- Loading and empty states
- Optimistic activity creation with rollback on API failure

## Optimistic Rollback Logic

When creating an activity:

1. A temporary item (`temp_<timestamp>`) is inserted at the top immediately.
2. Request is sent to `POST /activities`.
3. On success: temporary item is replaced with server response.
4. On failure: temporary item is removed and an error message is shown.


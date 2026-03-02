# Activity Feed Backend

Tenant-isolated activity feed API (Express + MongoDB/Mongoose) with optional async ingestion via Redis queue.

## Setup

1. `cd backend`
2. Copy `.env.example` to `.env`
3. Install deps: `npm i`
4. Start API server: `npm run dev`

### Queue mode (recommended for assignment)

Set `QUEUE_ENABLED=true` and ensure Redis is running.

Start worker in a separate terminal:

- `npm run worker:dev`

### Direct mode (simple local development)

Set `QUEUE_ENABLED=false`.

- Worker is not required.
- `POST /activities` writes directly to MongoDB.

## Environment

- `MONGODB_URI`: MongoDB connection string
- `QUEUE_ENABLED`: `true` (queue mode) or `false` (direct mode)
- `REDIS_URL`: required only when `QUEUE_ENABLED=true`
- `WORKER_CONCURRENCY` (optional): worker parallel jobs (default `50`)

## Tenant Isolation

All requests (except `GET /health`) require header:

`x-tenant-id: <tenant-id>`

## API

### POST /activities

Body:

```json
{
  "actorId": "u_123",
  "actorName": "Tanay",
  "type": "comment.created",
  "entityId": "post_456",
  "metadata": { "commentId": "c_789" }
}
```

Response:

- Queue mode (`QUEUE_ENABLED=true`): returns `202 Accepted` with `queued: true`.
- Direct mode (`QUEUE_ENABLED=false`): returns `201 Created` with `queued: false`.

### GET /activities?cursor=<ISO_DATE>&limit=20

- Cursor-based pagination only (no offset).
- `cursor` is an ISO date string; results are `createdAt < cursor`, sorted newest to oldest.
- Response includes `nextCursor` (ISO date) to fetch the next page.

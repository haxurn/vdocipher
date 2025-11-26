# vdocipher backend

Minimal Hono + TypeScript backend scaffold using `pnpm`.

Quick start

1. Install dependencies:

```bash
pnpm install
```

2. Run development server (hotswap via `tsx`):

```bash
pnpm dev
```

3. Build and run:

```bash
pnpm build
pnpm start
```

Server entrypoint: `src/server.ts` (listens on `PORT` or 3000).

API demo

This repo includes a small REST demo that mimics a few VdoCipher-style operations (metadata, token generation, webhook receiver).

Endpoints

- `GET /health` — simple health check
- `GET /videos` — list demo videos
- `GET /videos/:id` — fetch metadata for `:id`
- `POST /tokens` — create a short-lived token for a video. Body: `{ "videoId": "vid_1", "ttlSeconds": 300 }`
- `GET /tokens/:token` — validate a token
- `POST /webhook` — demo webhook receiver (accepts JSON)

Examples

Start the dev server first:

```bash
pnpm install
pnpm dev
```

Create a token (returns token and expiry):

```bash
curl -X POST http://localhost:8000/tokens \
	-H 'Content-Type: application/json' \
	-d '{"videoId":"vid_1","ttlSeconds":600}'
```

Validate a token (replace <token> with returned value):

```bash
curl http://localhost:8000/tokens/<token>
```

Get video metadata:

```bash
curl http://localhost:8000/videos/vid_1
```

Send a webhook to test the receiver:

```bash
curl -X POST http://localhost:8000/webhook -H 'Content-Type: application/json' -d '{"event":"playback_started","videoId":"vid_1"}'
```

Notes

- This is a local demo — tokens are stored in-memory and will be lost on restart.
- For production, add authentication, persistent storage, input validation, and webhook verification.


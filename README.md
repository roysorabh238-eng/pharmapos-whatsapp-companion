# PharmaPOS WhatsApp Companion Service (integration scaffold)

This is a Railway-ready Node.js service scaffold matching the REST boundary described in the PharmaPOS architecture document.

## Important
This scaffold does **not** connect WhatsApp, generate QR codes, scrape WhatsApp Web, or report fake connection states. The QR endpoint intentionally returns HTTP 501 until an official/authorized provider adapter is configured. The session registry is in-memory and is not production persistence.

## Run locally
1. Install Node.js 20+
2. `npm install`
3. Copy `.env.example` to `.env` and set a strong `COMPANION_SECRET` (32+ characters)
4. `npm start`

## Railway
- Connect this repository to the Railway service.
- Add variables from `.env.example` in Railway Variables.
- Railway supplies `PORT` automatically.
- Deploy, then test `GET /health` with `Authorization: Bearer <COMPANION_SECRET>`.

## Routes
- `GET /health`
- `POST /sessions/qr`
- `GET /sessions/:staffAccountId/status`
- `GET /sessions/:staffAccountId/chats`
- `POST /sessions/:staffAccountId/messages`
- `POST /sessions/:staffAccountId/reconnect`
- `POST /sessions/:staffAccountId/disconnect`

To make QR linking and messaging functional, implement an adapter against a provider that is official/authorized for your use case, then add durable session storage, rate limiting, audit logs, and webhook signature/authorization checks.

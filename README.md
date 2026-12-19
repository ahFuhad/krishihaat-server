# KrishiHaat — Backend

Farm-to-home harvest pre-order platform backend for Assignment 10 (Category 0008).

## Stack
Node.js, Express 5, TypeScript, MongoDB, Mongoose, BetterAuth MongoDB adapter, Stripe Checkout, Google Gemini.

## Run locally
1. Copy `.env.example` to `.env` and fill the credentials.
2. `npm install`
3. `npm run dev`
4. Health check: `http://localhost:5000/health`

## Seed quick-testing accounts
Run `npm run seed:accounts` after MongoDB and BetterAuth configuration are ready. It idempotently creates/updates the accounts in BetterAuth's `user` collection and the application's user profile model.

| Role | Email | Password |
|---|---|---|
| Admin | admin@krishihaat.demo | KrishiAdmin@2026 |
| Verified Operator | farmer@krishihaat.demo | KrishiFarmer@2026 |
| Buyer/User | buyer@krishihaat.demo | KrishiBuyer@2026 |

Do not use these demo credentials for a real production service. Seed batch/crop/order data separately if your deployment does not already have it.

## Environment
See `.env.example`: `MONGODB_URI`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `CLIENT_URL`, Google OAuth client ID/secret, Stripe secret and webhook keys, `GEMINI_API_KEY` (server only), optional `IMGBB_API_KEY`, and `PORT`. `JWT_SECRET` is documented for custom JWT integration; current protected routes authenticate BetterAuth sessions.

## Features
BetterAuth email/password and Google OAuth, role-aware API access, crop and batch management, orders, payment endpoints, profile, operator/admin dashboards data, and server-side Gemini assistant.

## Live API
https://krishihaat-server.onrender.com

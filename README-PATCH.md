# KrishiHaat backend update

This patch adds profile, operator, admin, dashboard, payment-history and Gemini AI APIs.

## New endpoints

- `GET /api/profile/me`, `PATCH /api/profile/me`
- `GET /api/operator/dashboard`, `GET /api/operator/batches`, `DELETE /api/operator/batches/:id`, `PATCH /api/operator/batches/:id/cancel`, `GET /api/operator/orders`, `PATCH /api/operator/orders/:orderId/status`
- `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/crops`, `PATCH /api/admin/operators/:userId/verification`, `GET /api/admin/batches`, `GET /api/admin/orders`, `DELETE /api/admin/crops/:id`
- `GET /api/dashboard/buyer`, `GET /api/dashboard/payments`
- `POST /api/ai/ask` with `{ "message": "..." }`

## Environment

Add `GEMINI_API_KEY` to Render and local backend `.env` to enable AI. It is optional; the AI endpoint returns 503 until configured. Never add it to the frontend environment or commit it.

## Important behavior

- Crop deletion deactivates a crop if any batch references it.
- Batch deletion is blocked if any orders reference it.
- Cancelling an open batch marks paid confirmed orders as `cancelled` / `refund_pending`. This does not automatically issue Stripe refunds; refunds must be processed in Stripe.
- Operator order progression is `confirmed` → `dispatched` → `delivered`.

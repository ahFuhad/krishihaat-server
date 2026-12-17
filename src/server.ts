import "dotenv/config";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import { connectDB } from "./config/database.js";
import { createAuth } from "./config/auth.js";

import cropRoutes from "./routes/crop.routes.js";
import batchRoutes from "./routes/batch.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat API is running",
  });
});

const PORT = Number(process.env.PORT) || 5000;

async function startServer(): Promise<void> {
  try {
    await connectDB();

    const auth = createAuth();

    app.all("/api/auth/*splat", toNodeHandler(auth));

    // Stripe requires the original raw body to verify webhook signatures.
    app.use("/api/payments/webhook", express.raw({ type: "application/json" }));

    // Parse JSON for all other API routes.
    app.use(express.json());

    app.use("/api/crops", cropRoutes);
    app.use("/api/batches", batchRoutes);
    app.use("/api/orders", orderRoutes);
    app.use("/api/payments", paymentRoutes);

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`KrishiHaat API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

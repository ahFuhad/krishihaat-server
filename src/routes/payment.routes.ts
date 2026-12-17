import { Router } from "express";
import {
  createCheckoutSession,
  stripeWebhook,
} from "../controllers/payment.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();

router.post(
  "/webhook",
  stripeWebhook,
);

// Authenticated buyer checkout.
router.post(
  "/checkout/:orderId",
  authenticate,
  authorize("user"),
  createCheckoutSession,
);

export default router;

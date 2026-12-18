import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import {
  getBuyerDashboard,
  getPaymentHistory,
} from "../controllers/dashboard.controller.js";
const router = Router();
router.use(authenticate, authorize("user"));
router.get("/buyer", getBuyerDashboard);
router.get("/payments", getPaymentHistory);
export default router;

import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import {
  cancelMyBatch,
  deleteMyBatch,
  getMyBatches,
  getOperatorOrders,
  updateOperatorOrderStatus,
} from "../controllers/operator.controller.js";
import { getOperatorDashboard } from "../controllers/dashboard.controller.js";
const router = Router();
router.use(authenticate, authorize("operator"));
router.get("/dashboard", getOperatorDashboard);
router.get("/batches", getMyBatches);
router.delete("/batches/:id", deleteMyBatch);
router.patch("/batches/:id/cancel", cancelMyBatch);
router.get("/orders", getOperatorOrders);
router.patch("/orders/:orderId/status", updateOperatorOrderStatus);
export default router;

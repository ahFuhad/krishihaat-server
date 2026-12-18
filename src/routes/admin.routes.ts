import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import {
  deleteCropSafely,
  getAdminBatches,
  getAdminCrops,
  getAdminOrders,
  getAdminUsers,
  verifyOperator,
} from "../controllers/admin.controller.js";
import { getAdminOverview as overview } from "../controllers/admin.controller.js";
const router = Router();
router.use(authenticate, authorize("admin"));
router.get("/dashboard", overview);
router.get("/users", getAdminUsers);
router.get("/crops", getAdminCrops);
router.patch("/operators/:userId/verification", verifyOperator);
router.get("/batches", getAdminBatches);
router.get("/orders", getAdminOrders);
router.delete("/crops/:id", deleteCropSafely);
export default router;

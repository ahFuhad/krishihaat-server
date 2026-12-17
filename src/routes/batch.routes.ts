import { Router } from "express";
import {
  getBatches,
  getBatchById,
  createBatch,
  updateBatch,
} from "../controllers/batch.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.get("/", getBatches);
router.get("/:id", getBatchById);

// Verified operator routes
router.post("/", authenticate, authorize("operator"), createBatch);

router.patch("/:id", authenticate, authorize("operator"), updateBatch);

export default router;

import { Router } from "express";
import {
  getCrops,
  getCropById,
  createCrop,
  updateCrop,
} from "../controllers/crop.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.get("/", getCrops);
router.get("/:id", getCropById);

// Admin-only routes
router.post("/", authenticate, authorize("admin"), createCrop);
router.patch("/:id", authenticate, authorize("admin"), updateCrop);

export default router;

import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { askHarvestAssistant } from "../controllers/ai.controller.js";
const router = Router();
router.post("/ask", authenticate, askHarvestAssistant);
export default router;

import { Router } from "express";
import { createOrder, getMyOrders } from "../controllers/order.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate, authorize("user"));

router.post("/", createOrder);
router.get("/my-orders", getMyOrders);

export default router;

import express from "express";

import {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus
} from "../controllers/orderController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken, authorizeRoles("owner", "staff"));

router.get("/", getOrders);

router.get("/:id", getOrder);

router.post("/", createOrder);

router.put("/:id/status", updateOrderStatus);

export default router;

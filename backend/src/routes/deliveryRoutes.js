import express from "express";

import {
  getDeliveries,
  createDelivery,
  updateDelivery
} from "../controllers/deliveryController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken, authorizeRoles("owner", "staff"));

// GET /api/deliveries
router.get("/", getDeliveries);

// POST /api/deliveries
router.post("/", createDelivery);

// PUT /api/deliveries/:id
router.put("/:id", updateDelivery);

export default router;

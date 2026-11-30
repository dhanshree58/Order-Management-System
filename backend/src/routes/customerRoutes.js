import express from "express";

import {
  getCustomers,
  createCustomer,
  updateCustomer
} from "../controllers/customerController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken, authorizeRoles("owner", "staff"));

// GET /api/customers
router.get("/", getCustomers);

// POST /api/customers
router.post("/", createCustomer);

// PUT /api/customers/:id
router.put("/:id", updateCustomer);

export default router;

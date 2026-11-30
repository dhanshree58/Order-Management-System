import express from "express";

import {
  login,
  getMe,
  createStaff,
  getUsers,
  deactivateStaff,
  activateStaff,
} from "../controllers/authController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Login — public
router.post("/login", login);

// Current authenticated user
router.get("/me", authenticateToken, getMe);

// Create staff — Owner only
router.post(
  "/staff",
  authenticateToken,
  authorizeRoles("owner"),
  createStaff
);

// List users — Owner only
router.get(
  "/users",
  authenticateToken,
  authorizeRoles("owner"),
  getUsers
);

// Deactivate staff — Owner only
router.patch(
  "/staff/:id/deactivate",
  authenticateToken,
  authorizeRoles("owner"),
  deactivateStaff
);

// Activate staff — Owner only
router.patch(
  "/staff/:id/activate",
  authenticateToken,
  authorizeRoles("owner"),
  activateStaff
);

export default router;

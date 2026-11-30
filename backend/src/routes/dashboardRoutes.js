import express from "express";

import {
  getDashboard,
  getReports,
  getStaffDashboard
} from "../controllers/dashboardController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

// GET /api/dashboard — owner business overview
router.get("/", authorizeRoles("owner"), getDashboard);

// GET /api/dashboard/reports — owner analytics & reports
router.get("/reports", authorizeRoles("owner"), getReports);

// GET /api/dashboard/staff — staff operations overview
router.get("/staff", authorizeRoles("owner", "staff"), getStaffDashboard);

export default router;

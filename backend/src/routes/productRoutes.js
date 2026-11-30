import express from "express";

import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from "../controllers/productController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

// GET /api/products — owner and staff can view product catalog & stock
router.get("/", authorizeRoles("owner", "staff"), getProducts);

// POST /api/products — owner only
router.post("/", authorizeRoles("owner"), createProduct);

// PUT /api/products/:id — owner only
router.put("/:id", authorizeRoles("owner"), updateProduct);

// DELETE /api/products/:id — owner only
router.delete("/:id", authorizeRoles("owner"), deleteProduct);

export default router;

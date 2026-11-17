import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { getStats } from "../controllers/dashboard.controller.js";

const router = Router();
router.get("/stats", protect, restrictTo("admin"), getStats);

export default router;
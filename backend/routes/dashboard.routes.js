import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { getStats ,getTrend} from "../controllers/dashboard.controller.js";

const router = Router();
router.get("/stats", protect, restrictTo("admin"), getStats);
router.get("/trend", protect, restrictTo("admin"), getTrend);

export default router;
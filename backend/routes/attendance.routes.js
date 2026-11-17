import { Router } from "express";
import rateLimit from "express-rate-limit";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { checkInSchema, checkOutSchema, reviewSchema } from "../validators/attendance.validator.js";
import {
  checkIn,
  checkOut,
  getToday,
  getHistory,
  getAll,
  reviewAttendance,
} from "../controllers/attendance.controller.js";

const router = Router();
router.use(protect);

// 10 failed check-in attempts per 15 minutes per employee (stops code guessing)
const checkInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many failed attempts, try again in 15 minutes." },
});

router.post("/check-in", restrictTo("employee"), checkInLimiter, validate(checkInSchema), checkIn);
router.post("/check-out", restrictTo("employee"), validate(checkOutSchema), checkOut);
router.get("/today", restrictTo("employee"), getToday);
router.get("/history", restrictTo("employee"), getHistory);

router.get("/all", restrictTo("admin"), getAll);
router.patch("/:id/review", restrictTo("admin"), validate(reviewSchema), reviewAttendance);

export default router;
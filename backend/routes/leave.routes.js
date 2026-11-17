import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createLeaveSchema, reviewLeaveSchema } from "../validators/leave.validator.js";
import {
  createLeave,
  getMyLeaves,
  cancelLeave,
  listLeaves,
  reviewLeave,
} from "../controllers/leave.controller.js";

const router = Router();
router.use(protect);

// Employee
router.post("/", restrictTo("employee"), validate(createLeaveSchema), createLeave);
router.get("/my", restrictTo("employee"), getMyLeaves);
router.patch("/:id/cancel", restrictTo("employee"), cancelLeave);

// Admin
router.get("/", restrictTo("admin"), listLeaves);
router.patch("/:id/review", restrictTo("admin"), validate(reviewLeaveSchema), reviewLeave);

export default router;
import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createCodeSchema } from "../validators/attendance.validator.js";

import {
  createCode,
  getActiveCodes,
  deactivateCode,
  getLiveCode,
} from "../controllers/attendanceCode.controller.js";

const router = Router();
router.use(protect, restrictTo("admin"));

router.post("/", validate(createCodeSchema), createCode);
router.get("/active", getActiveCodes);
router.delete("/:id", deactivateCode);
router.get("/live/:workplaceId", getLiveCode);

export default router;
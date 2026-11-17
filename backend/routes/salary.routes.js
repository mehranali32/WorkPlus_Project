import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { overrideSchema, rateByPositionSchema } from "../validators/salary.validator.js";
import {
  getMySalary,
  getEmployeeSalary,
  getSummary,
  setOverride,
  removeOverride,
  setRateByPosition,
} from "../controllers/salary.controller.js";

const router = Router();
router.use(protect);

router.get("/me", restrictTo("employee"), getMySalary);

router.get("/summary", restrictTo("admin"), getSummary);
router.get("/employee/:id", restrictTo("admin"), getEmployeeSalary);
router.put("/overrides", restrictTo("admin"), validate(overrideSchema), setOverride);
router.delete("/overrides/:id", restrictTo("admin"), removeOverride);
router.patch("/rates", restrictTo("admin"), validate(rateByPositionSchema), setRateByPosition);

export default router;
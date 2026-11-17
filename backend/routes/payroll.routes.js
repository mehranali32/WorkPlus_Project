import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { closeMonthSchema, adjustPayrollSchema } from "../validators/payroll.validator.js";
import {
  closeMonth, listPayroll, getPayslip, adjustPayroll, markPaid, reopen, myPayslips, myPayslip,
} from "../controllers/payroll.controller.js";

const router = Router();
router.use(protect);

// Employee (these must come before "/:id")
router.get("/my", restrictTo("employee"), myPayslips);
router.get("/my/:id", restrictTo("employee"), myPayslip);

// Admin
router.post("/close", restrictTo("admin"), validate(closeMonthSchema), closeMonth);
router.get("/", restrictTo("admin"), listPayroll);
router.get("/:id", restrictTo("admin"), getPayslip);
router.patch("/:id", restrictTo("admin"), validate(adjustPayrollSchema), adjustPayroll);
router.patch("/:id/pay", restrictTo("admin"), markPaid);
router.delete("/:id", restrictTo("admin"), reopen);

export default router;
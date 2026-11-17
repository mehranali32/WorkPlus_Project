import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  inviteEmployeeSchema,
  updateEmployeeSchema,
  statusSchema,
  resetPasswordSchema,
} from "../validators/employee.validator.js";
import {
  inviteEmployee,
  resendInvite,
  listEmployees,
  getEmployee,
  updateEmployee,
  setEmployeeStatus,
  resetEmployeePassword,
  deleteEmployee,
} from "../controllers/employee.controller.js";

const router = Router();
router.use(protect, restrictTo("admin")); // every route here is admin-only

router.get("/", listEmployees);
router.post("/invite", validate(inviteEmployeeSchema), inviteEmployee);
router.post("/:id/resend-invite", resendInvite);
router.route("/:id").get(getEmployee).put(validate(updateEmployeeSchema), updateEmployee);
router.patch("/:id/status", validate(statusSchema), setEmployeeStatus);
router.patch("/:id/password", validate(resetPasswordSchema), resetEmployeePassword);
router
  .route("/:id")
  .get(getEmployee)
  .put(validate(updateEmployeeSchema), updateEmployee)
  .delete(deleteEmployee);

export default router;
import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createWorkplaceSchema, updateWorkplaceSchema } from "../validators/workplace.validator.js";
import {
  listWorkplaces,
  getWorkplace,
  createWorkplace,
  updateWorkplace,
  deleteWorkplace,
} from "../controllers/workplace.controller.js";

const router = Router();
router.use(protect, restrictTo("admin"));

router.route("/").get(listWorkplaces).post(validate(createWorkplaceSchema), createWorkplace);
router
  .route("/:id")
  .get(getWorkplace)
  .put(validate(updateWorkplaceSchema), updateWorkplace)
  .delete(deleteWorkplace);

export default router;
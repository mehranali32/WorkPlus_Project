import { Router } from "express";
import { z } from "zod";
import { protect, requireSuperadmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { listCompanies, setCompanyStatus } from "../controllers/superadmin.controller.js";

const router = Router();
router.use(protect, requireSuperadmin);

router.get("/companies", listCompanies);
router.patch("/companies/:id/status", validate(z.object({ status: z.enum(["active", "suspended"]) })), setCompanyStatus);

export default router;
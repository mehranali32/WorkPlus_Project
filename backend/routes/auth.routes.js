import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  login,
  logout,
  getMe,
  changePassword,
  checkInvite,
  acceptInvite,
  registerCompany,
  forgotPassword,
  resetPassword,
  updateProfile,
  setPhoto,
  removePhoto,
  updateCompany,
} from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.js";
import { protect, restrictTo } from "../middleware/auth.js";
import {
  loginSchema,
  registerCompanySchema,
  forgotPasswordSchema,
  resetWithTokenSchema,
  updateProfileSchema,
  photoSchema,
  companySettingsSchema,
} from "../validators/auth.validator.js";
import { changePasswordSchema, acceptInviteSchema } from "../validators/employee.validator.js";

const router = Router();

// 10 failed logins per 15 minutes per IP (successful logins don't count)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many login attempts, try again in 15 minutes." },
});

// Invite and reset link pages (stops token guessing)
const inviteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later." },
});

// 5 company registrations per hour per IP (stops spam)
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many registrations, try again later." },
});

// 5 reset emails per hour per IP (stops email spam)
const forgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, try again later." },
});

// ----- Public routes -----
router.post("/register-company", registerLimiter, validate(registerCompanySchema), registerCompany);
router.post("/login", loginLimiter, validate(loginSchema), login);
router.get("/invite/:token", inviteLimiter, checkInvite);
router.post("/accept-invite", inviteLimiter, validate(acceptInviteSchema), acceptInvite);
router.post("/forgot-password", forgotLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", inviteLimiter, validate(resetWithTokenSchema), resetPassword);

// ----- Logged-in routes -----
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.patch("/profile", protect, validate(updateProfileSchema), updateProfile);
router.post("/change-password", protect, validate(changePasswordSchema), changePassword);
router.put("/photo", protect, validate(photoSchema), setPhoto);
router.delete("/photo", protect, removePhoto);
router.patch("/company", protect, restrictTo("admin"), validate(companySettingsSchema), updateCompany);

export default router;
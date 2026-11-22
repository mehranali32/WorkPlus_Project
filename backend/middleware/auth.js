import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { Company } from "../models/Company.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { COOKIE_NAME } from "../utils/token.js";
import { isSuperadmin, companyBlockMessage } from "../utils/user.js";

// Must be logged in
export const protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.[COOKIE_NAME];

  // Also accept "Authorization: Bearer <token>" (useful for testing tools)
  const header = req.headers.authorization;
  if (!token && header?.startsWith("Bearer ")) token = header.split(" ")[1];

  if (!token) throw new AppError("Please log in to continue", 401);

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    const msg = err.name === "TokenExpiredError" ? "Session expired, log in again" : "Invalid token";
    throw new AppError(msg, 401);
  }

  // Always reload from the database. Never trust the token alone.
  const user = await User.findById(decoded.id);
  if (!user || user.status !== "active") {
    throw new AppError("Account not found or deactivated", 401);
  }

  // Password was changed after this login was issued: force a fresh login
  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new AppError("Password was changed, please log in again", 401);
  }

  const company = await Company.findById(user.companyId);
  if (!company || company.status !== "active") {
    throw new AppError(companyBlockMessage(company?.status), 403);
  }

  req.user = user;
  req.companyId = user.companyId; // use this for EVERY company query
  next();
});

// Only certain roles, used after protect
export const restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to do this", 403));
    }
    next();
  };

// Only the platform owner (SUPERADMIN_EMAIL)
export const requireSuperadmin = (req, res, next) =>
  isSuperadmin(req.user) ? next() : next(new AppError("You do not have permission to do this", 403));
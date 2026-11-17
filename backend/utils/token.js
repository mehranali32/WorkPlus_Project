import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const COOKIE_NAME = "wp_token";

export const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it (blocks XSS theft)
  secure: env.nodeEnv === "production", // HTTPS only in production
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000, // 1 day, keep in line with JWT_EXPIRES_IN
};

export const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, companyId: user.companyId },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
import { env } from "../config/env.js";

export const isSuperadmin = (user) =>
  Boolean(env.superadminEmail) && user.role === "admin" && user.email === env.superadminEmail;

// The user object we send to the browser
export const publicUser = (user) => ({ ...user.toJSON(), isSuperadmin: isSuperadmin(user) });

export const companyBlockMessage = (status) =>
  status === "awaiting_approval"
    ? "Your company is waiting for approval. We will email you when it is approved."
    : status === "pending"
    ? "Please verify your email first"
    : "Company account is suspended";
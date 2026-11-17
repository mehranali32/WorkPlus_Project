import { z } from "zod";
import { objectId } from "./common.js";

// ---------- Reusable rules ----------

// Password: 8+ characters, at least one letter and one number.
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Za-z]/, "Password needs a letter")
  .regex(/[0-9]/, "Password needs a number");

// Special employee ID typed by the admin, like CEO or DGM.
const customId = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{2,20}$/, "Employee ID: 2-20 letters, numbers or dashes");

// Salary per working day. 0 up to 10 million.
const dailyRate = z.number().min(0).max(10000000);

// ---------- Admin invites an employee ----------
// No password here: the employee sets their own from the email link.
export const inviteEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  phone: z.string().trim().max(20).optional(),
  department: z.string().trim().max(80).optional(),
  position: z.string().trim().max(80).optional(),
  employeeId: customId.optional(), // leave empty to auto-generate (ACME-0001)
  workplaceId: objectId.optional(), // which workplace they work at
  dailyRate: dailyRate.optional(), // salary per day
});

// ---------- Employee accepts the invite ----------
// token = the long code from the email link.
export const acceptInviteSchema = z.object({
  token: z.string().min(20, "Invalid invite"),
  password,
  phone: z.string().trim().max(20).optional(),
});

// ---------- Admin edits an employee ----------
// .partial() = send only the fields you want to change.
// .strict() = unknown fields are rejected, so role/companyId can't be changed.
export const updateEmployeeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email("Invalid email"),
    phone: z.string().trim().max(20),
    department: z.string().trim().max(80),
    position: z.string().trim().max(80),
    workplaceId: objectId,
    dailyRate,
  })
  .partial()
  .strict();

// ---------- Admin activates or deactivates an employee ----------
export const statusSchema = z.object({ status: z.enum(["active", "inactive"]) });

// ---------- Admin resets an employee's password ----------
export const resetPasswordSchema = z.object({ password });

// ---------- A logged-in user changes their own password ----------
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: password,
});
import { z } from "zod";

// ---------- Login ----------
export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or Employee ID is required"),
  password: z.string().min(1, "Password is required"),
  companyCode: z.string().trim().optional(), // needed only with an employee ID
});

// ---------- A new company registers itself ----------
export const registerCompanySchema = z.object({
  companyName: z.string().trim().min(2).max(150),
  companyCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, "Company code: 2-10 letters or numbers, no spaces"),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email("Invalid email"),
});

// ---------- Forgot / reset password ----------
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
});

export const resetWithTokenSchema = z.object({
  token: z.string().min(20, "Invalid link"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password needs a letter")
    .regex(/[0-9]/, "Password needs a number"),
});

// ---------- Profile (name and phone only) ----------
// .strict() rejects anything else, so role, email and company can't be changed here.
export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(20).optional(),
  })
  .strict();

// ---------- Profile photo ----------
// The browser sends a small cropped JPEG (about 10 KB) as a data URL.
export const photoSchema = z
  .object({
    photo: z
      .string()
      .max(150000, "Photo is too large")
      .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, "Photo must be a JPEG"),
  })
  .strict();

// ---------- Company settings (admin) ----------
// export const companySettingsSchema = z
//   .object({ currency: z.string().trim().min(1).max(5) })
//   .strict();

export const companySettingsSchema = z
  .object({
    currency: z.string().trim().min(1).max(5).optional(),
    paidLeavePerYear: z.number().int().min(0).max(365).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
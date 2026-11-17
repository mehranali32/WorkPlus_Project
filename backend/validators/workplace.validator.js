import { z } from "zod";

// Validators check the data BEFORE it reaches the database.
// If something is wrong, the API replies with a clear error.

// ---------- Reusable rules ----------
const name = z.string().trim().min(2).max(100);
const address = z.string().trim().max(200);
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const radiusMeters = z.number().int().min(20).max(5000); // 20 m to 5 km
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM (24-hour)");

// Checks the timezone name is real, e.g. "Asia/Karachi".
const timezone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Invalid timezone, e.g. Asia/Karachi");

// 0 = Sunday ... 6 = Saturday, no duplicates.
const workingDays = z
  .array(z.number().int().min(0).max(6))
  .min(1)
  .max(7)
  .refine((d) => new Set(d).size === d.length, "Duplicate days");

// Salary hours
const fullDayHours = z.number().min(1).max(24);
const halfDayHours = z.number().min(0.5).max(24);

// ---------- Creating a workplace ----------
// name, latitude and longitude are required. Everything else has defaults.
export const createWorkplaceSchema = z.object({
  name,
  latitude,
  longitude,
  address: address.optional(),
  radiusMeters: radiusMeters.optional(),
  timezone: timezone.optional(),
  openTime: time.optional(),
  lateAfter: time.optional(),
  closeTime: time.optional(),
  workingDays: workingDays.optional(),
  fullDayHours: fullDayHours.optional(),
  halfDayHours: halfDayHours.optional(),
});

// ---------- Updating a workplace ----------
// Every field is optional. .strict() rejects unknown fields,
// so nobody can sneak in companyId or other protected fields.
export const updateWorkplaceSchema = z
  .object({
    name: name.optional(),
    latitude: latitude.optional(),
    longitude: longitude.optional(),
    address: address.optional(),
    radiusMeters: radiusMeters.optional(),
    timezone: timezone.optional(),
    openTime: time.optional(),
    lateAfter: time.optional(),
    closeTime: time.optional(),
    workingDays: workingDays.optional(),
    fullDayHours: fullDayHours.optional(),
    halfDayHours: halfDayHours.optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .strict();
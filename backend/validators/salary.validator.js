import { z } from "zod";
import { objectId } from "./common.js";

const isRealDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

export const overrideSchema = z.object({
  userId: objectId,
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .refine(isRealDate, "Invalid date"),
  payFraction: z.union([z.literal(0), z.literal(0.5), z.literal(1)]),
  reason: z.string().trim().min(3, "A reason is required").max(300),
});

export const rateByPositionSchema = z.object({
  position: z.string().trim().min(1).max(80),
  dailyRate: z.number().min(0).max(10000000),
});
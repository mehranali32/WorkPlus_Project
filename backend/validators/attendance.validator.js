import { z } from "zod";
import { objectId } from "./common.js";

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const accuracy = z.number().min(0).max(100000).optional();

export const checkInSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Code must be 6 digits"),
  latitude,
  longitude,
  accuracy,
});

export const checkOutSchema = z.object({ latitude, longitude, accuracy });

export const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(300).optional(),
});

export const createCodeSchema = z.object({
  workplaceId: objectId,
  validForHours: z.number().int().min(1).max(24).default(12),
});
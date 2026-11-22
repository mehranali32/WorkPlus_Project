import { z } from "zod";

const isRealDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .refine(isRealDate, "Invalid date");

export const createLeaveSchema = z
  .object({
    type: z.enum(["sick", "casual", "annual", "emergency", "other"]).default("casual"),
    startDate: date,
    endDate: date,
    reason: z.string().trim().min(5, "Please explain the reason (min 5 characters)").max(500),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "End date can't be before start date",
    path: ["endDate"],
  });


  // the new schema for updating a leave request, which is only allowed for pending requests
export const reviewLeaveSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(300).optional(),
  paid: z.boolean().optional(), // only meaningful when approving
});
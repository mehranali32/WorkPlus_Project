import { z } from "zod";

export const closeMonthSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month must be YYYY-MM"),
});

export const adjustPayrollSchema = z.object({
  bonus: z.number().min(0).max(10000000),
  deduction: z.number().min(0).max(10000000),
  note: z.string().trim().max(300).optional(),
});
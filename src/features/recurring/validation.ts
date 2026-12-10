import { z } from "zod";
import { parseCalendarDate } from "@/lib/dates/calendar";

export const recurringRuleSchema = z.object({
  accountId: z.string().min(1).max(64),
  categoryId: z.string().max(64).optional().transform((value) => value || undefined),
  amount: z.string().trim().max(24).regex(/^\d+(?:\.\d+)?$/, "Enter a positive amount."),
  type: z.enum(["INCOME", "EXPENSE"]),
  cadence: z.enum(["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]),
  interval: z.coerce.number().int().min(1).max(365),
  startDate: z.string().refine((value) => parseCalendarDate(value) !== null, "Enter a valid start date."),
  nextRunAt: z.string().refine((value) => parseCalendarDate(value) !== null, "Enter a valid next run date."),
  endDate: z.string().optional().transform((value) => value || undefined),
  timezone: z.string().min(1).max(64).default("UTC"),
  description: z.string().trim().min(1, "Enter a description.").max(240, "Use 240 characters or fewer."),
});

export const recurringRuleIdSchema = z.string().min(1).max(64);

export type RecurringRuleInput = z.infer<typeof recurringRuleSchema>;

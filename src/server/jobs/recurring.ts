import { prisma } from "@/lib/prisma";
import { addDays, addMonths, addWeeks, addYears, startOfDay } from "@/lib/dates/recurring";

export interface JobResult {
  processed: number;
  generated: number;
  skipped: number;
  errors: Array<{ ruleId: string; error: string }>;
}

export async function processDueRecurringRules(now?: Date): Promise<JobResult> {
  const referenceTime = now ?? new Date();
  const today = startOfDay(referenceTime);

  const dueRules = await prisma.recurringRule.findMany({
    where: {
      active: true,
      nextRunAt: { lte: today },
    },
    include: {
      account: { select: { id: true, name: true, currency: true, archivedAt: true } },
      category: { select: { id: true, name: true, type: true, archivedAt: true } },
    },
    orderBy: { nextRunAt: "asc" },
  });

  let processed = 0;
  let generated = 0;
  let skipped = 0;
  const errors: Array<{ ruleId: string; error: string }> = [];

  for (const rule of dueRules) {
    processed++;

    // Skip if account or category is archived
    if (rule.account.archivedAt) {
      skipped++;
      errors.push({ ruleId: rule.id, error: "Account is archived" });
      continue;
    }
    if (rule.category?.archivedAt) {
      skipped++;
      errors.push({ ruleId: rule.id, error: "Category is archived" });
      continue;
    }

    // Check end date
    if (rule.endDate && rule.nextRunAt > rule.endDate) {
      await prisma.recurringRule.update({
        where: { id: rule.id },
        data: { active: false, nextRunAt: rule.nextRunAt },
      });
      skipped++;
      continue;
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        // Idempotency: check if a transaction already exists for this rule on this date
        const existing = await tx.transaction.findFirst({
          where: {
            ownerId: rule.ownerId,
            recurringRuleId: rule.id,
            occurredAt: rule.nextRunAt,
          },
          select: { id: true },
        });

        if (existing) {
          // Already generated for this date — advance next run and skip
          const nextRun = computeNextRun(rule);
          await tx.recurringRule.update({
            where: { id: rule.id },
            data: { nextRunAt: nextRun },
          });
          return { skipped: true };
        }

        // Create the transaction instance
        await tx.transaction.create({
          data: {
            ownerId: rule.ownerId,
            accountId: rule.accountId,
            categoryId: rule.categoryId ?? null,
            amountMinor: rule.amountMinor,
            currency: rule.currency,
            type: rule.type,
            occurredAt: rule.nextRunAt,
            description: rule.description,
            recurringRuleId: rule.id,
          },
        });

        // Advance next run date
        const nextRun = computeNextRun(rule);
        await tx.recurringRule.update({
          where: { id: rule.id },
          data: { nextRunAt: nextRun },
        });

        return { skipped: false };
      });

      if (result.skipped) {
        skipped++;
      } else {
        generated++;
      }
    } catch (error) {
      errors.push({
        ruleId: rule.id,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return { processed, generated, skipped, errors };
}

function computeNextRun(rule: {
  cadence: string;
  interval: number;
  nextRunAt: Date;
  endDate: Date | null;
}): Date {
  const current = new Date(rule.nextRunAt);
  let next: Date;

  switch (rule.cadence) {
    case "DAILY":
      next = addDays(current, rule.interval);
      break;
    case "WEEKLY":
      next = addWeeks(current, rule.interval);
      break;
    case "MONTHLY":
      next = addMonths(current, rule.interval);
      break;
    case "QUARTERLY":
      next = addMonths(current, rule.interval * 3);
      break;
    case "YEARLY":
      next = addYears(current, rule.interval);
      break;
    default:
      next = addDays(current, rule.interval);
  }

  // If the next run would be past the end date, deactivate by setting far future
  if (rule.endDate && next > rule.endDate) {
    next = rule.endDate;
  }

  return next;
}

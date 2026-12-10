import { prisma } from "@/lib/prisma";
import { parseCalendarDate } from "@/lib/dates/calendar";
import { Prisma } from "@/generated/prisma/client";

export type RecurringRuleSummary = {
  id: string;
  accountName: string;
  categoryName: string | null;
  amountMinor: number;
  currency: string;
  type: "INCOME" | "EXPENSE";
  cadence: string;
  interval: number;
  startDate: Date;
  nextRunAt: Date;
  endDate: Date | null;
  active: boolean;
  timezone: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
};

export async function listRecurringRules(ownerId: string): Promise<RecurringRuleSummary[]> {
  const rules = await prisma.recurringRule.findMany({
    where: { ownerId },
    include: {
      account: { select: { name: true } },
      category: { select: { name: true } },
    },
    orderBy: [{ active: "desc" }, { nextRunAt: "asc" }, { createdAt: "desc" }],
  });

  return rules.map((rule) => ({
    id: rule.id,
    accountName: rule.account.name,
    categoryName: rule.category?.name ?? null,
    amountMinor: rule.amountMinor,
    currency: rule.currency,
    type: rule.type,
    cadence: rule.cadence,
    interval: rule.interval,
    startDate: rule.startDate,
    nextRunAt: rule.nextRunAt,
    endDate: rule.endDate,
    active: rule.active,
    timezone: rule.timezone,
    description: rule.description,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  }));
}

export async function getRecurringRule(ownerId: string, id: string) {
  return prisma.recurringRule.findFirst({
    where: { id, ownerId },
    include: {
      account: { select: { id: true, name: true, currency: true } },
      category: { select: { id: true, name: true, type: true } },
    },
  });
}

export async function getDueRecurringRules(ownerId: string, now: Date) {
  return prisma.recurringRule.findMany({
    where: {
      ownerId,
      active: true,
      nextRunAt: { lte: now },
    },
    include: {
      account: { select: { id: true, name: true, currency: true, archivedAt: true } },
      category: { select: { id: true, name: true, type: true, archivedAt: true } },
    },
    orderBy: { nextRunAt: "asc" },
  });
}

export async function countRecurringRules(ownerId: string) {
  return prisma.recurringRule.count({ where: { ownerId } });
}

export type RecurringRuleWhereInput = Prisma.RecurringRuleWhereInput;

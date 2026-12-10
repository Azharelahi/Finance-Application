"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-session";
import { parseCalendarDate } from "@/lib/dates/calendar";
import { parseMajorToMinor } from "@/lib/money/format";
import { recurringRuleSchema, recurringRuleIdSchema } from "@/features/recurring/validation";

export type RecurringRuleActionState = { error?: string; success?: string };

function readInput(formData: FormData) {
  return recurringRuleSchema.safeParse({
    accountId: formData.get("accountId"),
    categoryId: formData.get("categoryId") || undefined,
    amount: formData.get("amount"),
    type: formData.get("type"),
    cadence: formData.get("cadence"),
    interval: formData.get("interval"),
    startDate: formData.get("startDate"),
    nextRunAt: formData.get("nextRunAt"),
    endDate: formData.get("endDate") || undefined,
    timezone: formData.get("timezone") || "UTC",
    description: formData.get("description"),
  });
}

async function checkReferences(
  tx: Prisma.TransactionClient,
  ownerId: string,
  input: { accountId: string; categoryId?: string; type: "INCOME" | "EXPENSE"; currency: string; amount: string },
  allowArchived = false
) {
  const account = await tx.financeAccount.findFirst({
    where: { id: input.accountId, ownerId, ...(allowArchived ? {} : { archivedAt: null }) },
    select: { id: true, currency: true },
  });
  if (!account) return { error: "Choose one of your active accounts." } as const;

  const amountMinor = parseMajorToMinor(input.amount, account.currency);
  if (amountMinor === null) {
    return { error: `Enter a positive ${account.currency} amount with no more precision than that currency supports.` } as const;
  }

  if (input.categoryId) {
    const category = await tx.category.findFirst({
      where: { id: input.categoryId, ownerId, ...(allowArchived ? {} : { archivedAt: null }) },
      select: { type: true },
    });
    if (!category || (category.type !== "BOTH" && category.type !== input.type)) {
      return { error: `This category can’t be used for ${input.type.toLowerCase()}. Choose a matching category or change its setting.` } as const;
    }
  }

  return { account, amountMinor } as const;
}

function isConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2003"].includes(error.code);
}

export async function createRecurringRule(
  _state: RecurringRuleActionState,
  formData: FormData
): Promise<RecurringRuleActionState> {
  const user = await requireUser();
  const input = readInput(formData);
  if (!input.success) {
    return { error: input.error.issues[0]?.message ?? "Check the recurring rule details." };
  }

  const data = input.data;
  const startDate = parseCalendarDate(data.startDate);
  const nextRunAt = parseCalendarDate(data.nextRunAt);
  const endDate = data.endDate ? parseCalendarDate(data.endDate) : null;

  if (!startDate || !nextRunAt) {
    return { error: "Enter valid dates." };
  }

  if (nextRunAt < startDate) {
    return { error: "Next run date must be on or after the start date." };
  }

  if (endDate && endDate < startDate) {
    return { error: "End date must be on or after the start date." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const refs = await checkReferences(tx, user.id, { accountId: data.accountId, categoryId: data.categoryId, type: data.type, currency: "", amount: data.amount }, true);
      if ("error" in refs) return refs;

      const rule = await tx.recurringRule.create({
        data: {
          ownerId: user.id,
          accountId: refs.account.id,
          categoryId: data.categoryId ?? null,
          amountMinor: refs.amountMinor,
          currency: refs.account.currency,
          type: data.type,
          cadence: data.cadence,
          interval: data.interval,
          startDate,
          nextRunAt,
          endDate,
          timezone: data.timezone,
          description: data.description,
          active: true,
        },
      });
      return { success: `Recurring rule “${rule.description}” created.` } as const;
    });

    if ("error" in result) return result;
  } catch (error) {
    if (isConstraintError(error)) return { error: "The selected account or category is no longer available." };
    return { error: "We could not create this recurring rule. Please try again." };
  }

  revalidatePath("/dashboard/recurring");
  revalidatePath("/dashboard");
  return { success: "Recurring rule created." };
}

export async function updateRecurringRule(
  _state: RecurringRuleActionState,
  formData: FormData
): Promise<RecurringRuleActionState> {
  const user = await requireUser();
  const id = recurringRuleIdSchema.safeParse(formData.get("id"));
  const input = readInput(formData);
  if (!id.success) return { error: "This recurring rule could not be found." };
  if (!input.success) return { error: input.error.issues[0]?.message ?? "Check the recurring rule details." };

  const data = input.data;
  const startDate = parseCalendarDate(data.startDate);
  const nextRunAt = parseCalendarDate(data.nextRunAt);
  const endDate = data.endDate ? parseCalendarDate(data.endDate) : null;

  if (!startDate || !nextRunAt) {
    return { error: "Enter valid dates." };
  }

  if (nextRunAt < startDate) {
    return { error: "Next run date must be on or after the start date." };
  }

  if (endDate && endDate < startDate) {
    return { error: "End date must be on or after the start date." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.recurringRule.findFirst({
        where: { id: id.data, ownerId: user.id },
        select: { id: true },
      });
      if (!existing) return { error: "This recurring rule could not be found." } as const;

      const refs = await checkReferences(tx, user.id, { accountId: data.accountId, categoryId: data.categoryId, type: data.type, currency: "", amount: data.amount }, true);
      if ("error" in refs) return refs;

      const rule = await tx.recurringRule.update({
        where: { id: id.data },
        data: {
          accountId: refs.account.id,
          categoryId: data.categoryId ?? null,
          amountMinor: refs.amountMinor,
          currency: refs.account.currency,
          type: data.type,
          cadence: data.cadence,
          interval: data.interval,
          startDate,
          nextRunAt,
          endDate,
          timezone: data.timezone,
          description: data.description,
        },
      });
      return { success: `Recurring rule “${rule.description}” updated.` } as const;
    });

    if ("error" in result) return result;
  } catch (error) {
    if (isConstraintError(error)) return { error: "The selected account or category is no longer available." };
    return { error: "We could not update this recurring rule. Please try again." };
  }

  revalidatePath("/dashboard/recurring");
  revalidatePath("/dashboard");
  return { success: "Recurring rule updated." };
}

export async function toggleRecurringRule(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = recurringRuleIdSchema.safeParse(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!id.success) return;

  await prisma.recurringRule.updateMany({
    where: { id: id.data, ownerId: user.id },
    data: { active },
  });

  revalidatePath("/dashboard/recurring");
  revalidatePath("/dashboard");
}

export async function deleteRecurringRule(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = recurringRuleIdSchema.safeParse(formData.get("id"));
  if (!id.success) return;

  await prisma.recurringRule.deleteMany({ where: { id: id.data, ownerId: user.id } });

  revalidatePath("/dashboard/recurring");
  revalidatePath("/dashboard");
}

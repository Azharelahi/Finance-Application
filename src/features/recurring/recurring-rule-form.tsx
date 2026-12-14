"use client";

import Link from "next/link";
import { useActionState, useState, type ChangeEvent } from "react";
import { FormField } from "@/components/forms/form-field";
import {
  createRecurringRule,
  updateRecurringRule,
  toggleRecurringRule,
  deleteRecurringRule,
  type RecurringRuleActionState,
} from "@/features/recurring/actions";
import { formatCalendarDate } from "@/lib/dates/calendar";
import { minorToMajorInput } from "@/lib/money/format";
import { recurringRuleSchema } from "@/features/recurring/validation";

type CategoryOption = { id: string; name: string; type: "INCOME" | "EXPENSE" | "BOTH"; archived: boolean };

type RecurringRuleFormValues = {
  id: string;
  accountId: string;
  categoryId: string | null;
  amountMinor: number;
  currency: string;
  type: "INCOME" | "EXPENSE";
  cadence: string;
  interval: number;
  startDate: Date;
  nextRunAt: Date;
  endDate: Date | null;
  timezone: string;
  description: string;
  active: boolean;
};

function CategoryHint({
  type,
  categoryNotice,
  compatibleCategories,
  unavailableCategories,
}: {
  type: "INCOME" | "EXPENSE";
  categoryNotice: boolean;
  compatibleCategories: CategoryOption[];
  unavailableCategories: CategoryOption[];
}) {
  if (compatibleCategories.length === 0) {
    return (
      <p className="field-hint">
        No categories are set up for {type.toLowerCase()} yet.
        {unavailableCategories.length > 0 ? " The disabled options above only apply to the other transaction type. " : ""}
        <Link href="/dashboard/manage#categories">Add one or change a category to “Income and expenses”.</Link>
      </p>
    );
  }
  if (categoryNotice) {
    return (
      <p className="field-hint">
        That category doesn’t apply to {type.toLowerCase()}, so it was cleared. Choose a compatible category or update it in{" "}
        <Link href="/dashboard/manage#categories">category settings</Link>.
      </p>
    );
  }
  return (
    <p className="field-hint">
      Choose a category that applies to {type.toLowerCase()}, or leave this blank.
      {unavailableCategories.length > 0 ? (
        <span>
          {unavailableCategories.map((category) => category.name).join(", ")}
          {unavailableCategories.length === 1 ? " only applies" : " only apply"} to the other transaction type.{" "}
          <Link href="/dashboard/manage#categories">Change category settings</Link>.
        </span>
      ) : null}
    </p>
  );
}

export function RecurringRuleForm({
  rule,
  accountSelect,
  categories,
}: {
  rule?: RecurringRuleFormValues;
  accountSelect: React.ReactNode;
  categories: CategoryOption[];
}) {
  const action = rule ? updateRecurringRule : createRecurringRule;
  const [state, formAction, pending] = useActionState<RecurringRuleActionState, FormData>(action, {});
  const [clientError, setClientError] = useState("");
  const [type, setType] = useState<"INCOME" | "EXPENSE">(rule?.type ?? "EXPENSE");
  const [cadence, setCadence] = useState(rule?.cadence ?? "MONTHLY");
  const [interval, setInterval] = useState(rule?.interval ?? 1);
  const initialCategoryCompatible =
    !rule?.categoryId || categories.some((category) => category.id === rule.categoryId && (category.type === "BOTH" || category.type === (rule.type ?? "EXPENSE")));
  const [categoryId, setCategoryId] = useState(initialCategoryCompatible ? rule?.categoryId ?? "" : "");
  const [categoryNotice, setCategoryNotice] = useState(!initialCategoryCompatible);
  const compatibleCategories = categories.filter((category) => category.type === "BOTH" || category.type === type);
  const unavailableCategories = categories.filter((category) => category.type !== "BOTH" && category.type !== type);

  const onTypeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextType = event.currentTarget.value as "INCOME" | "EXPENSE";
    setType(nextType);
    if (categoryId && !categories.some((category) => category.id === categoryId && (category.type === "BOTH" || category.type === nextType))) {
      setCategoryId("");
      setCategoryNotice(true);
    }
  };

  const onCadenceChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setCadence(event.currentTarget.value as string);
  };

  const onIntervalChange = (event: ChangeEvent<HTMLInputElement>) => {
    setInterval(Math.max(1, Math.min(365, Number(event.currentTarget.value) || 1)));
  };

  return (
    <form
      action={formAction}
      className="settings-form"
      onSubmit={(event) => {
        const data = new FormData(event.currentTarget);
        const parsed = recurringRuleSchema.safeParse({
          accountId: data.get("accountId"),
          categoryId: data.get("categoryId") || undefined,
          amount: data.get("amount"),
          type: data.get("type"),
          cadence: data.get("cadence"),
          interval: data.get("interval"),
          startDate: data.get("startDate"),
          nextRunAt: data.get("nextRunAt"),
          endDate: data.get("endDate") || undefined,
          timezone: data.get("timezone") || "UTC",
          description: data.get("description"),
        });
        if (!parsed.success) {
          event.preventDefault();
          setClientError(parsed.error.issues[0]?.message ?? "Check the recurring rule details.");
        } else {
          setClientError("");
        }
      }}
    >
      {rule ? <input type="hidden" name="id" value={rule.id} /> : null}
      {accountSelect}
      <div className="form-field">
        <label className="form-label" htmlFor="rule-type">Type</label>
        <select className="form-input" id="rule-type" name="type" value={type} onChange={onTypeChange}>
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </select>
        <p className="field-hint">Income = money coming in (e.g. salary). Expense = money going out (e.g. rent).</p>
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="rule-cadence">Cadence</label>
        <select className="form-input" id="rule-cadence" name="cadence" value={cadence} onChange={onCadenceChange}>
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly</option>
          <option value="MONTHLY">Monthly</option>
          <option value="QUARTERLY">Quarterly</option>
          <option value="YEARLY">Yearly</option>
        </select>
        <p className="field-hint">How often this repeats.</p>
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="rule-interval">Every</label>
        <input className="form-input" id="rule-interval" name="interval" type="number" min="1" max="365" value={interval} onChange={onIntervalChange} />
        <span>{cadence === "DAILY" ? "day(s)" : cadence === "WEEKLY" ? "week(s)" : cadence === "MONTHLY" ? "month(s)" : cadence === "QUARTERLY" ? "quarter(s)" : "year(s)"}</span>
      </div>
      <FormField label={`Amount${rule ? ` (${rule.currency})` : " (currency shown with account)"}`} name="amount" type="number" min="0.01" step="any" required placeholder="0.00" hint="Always type a positive number — the Income/Expense choice above decides the direction." defaultValue={rule ? minorToMajorInput(rule.amountMinor, rule.currency) : ""} />
      <div className="form-field">
        <label className="form-label" htmlFor="rule-categoryId">Category <span className="optional-label">(optional)</span></label>
        <select className="form-input" id="rule-categoryId" name="categoryId" value={categoryId} onChange={(event) => { setCategoryId(event.currentTarget.value); setCategoryNotice(false); }}>
          <option value="">No category</option>
          {compatibleCategories.map((category) => <option key={category.id} value={category.id}>{category.name}{category.archived ? " · archived" : ""}</option>)}
          {unavailableCategories.length > 0 ? (
            <optgroup label={`Not available for ${type.toLowerCase()}`}>
              {unavailableCategories.map((category) => (
                <option key={category.id} value={category.id} disabled>
                  {category.name} — {category.type === "EXPENSE" ? "expenses only" : "income only"}{category.archived ? " · archived" : ""}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
        <CategoryHint type={type} categoryNotice={categoryNotice} compatibleCategories={compatibleCategories} unavailableCategories={unavailableCategories} />
      </div>
      <FormField label="Start date" name="startDate" type="date" required hint="The first date this should run." defaultValue={rule ? formatCalendarDate(rule.startDate) : formatCalendarDate(new Date())} />
      <FormField label="Next run date" name="nextRunAt" type="date" required hint="When the next transaction will be created. Defaults to today." defaultValue={rule ? formatCalendarDate(rule.nextRunAt) : formatCalendarDate(new Date())} />
      <FormField label="End date" name="endDate" type="date" hint="Leave blank if this never ends." defaultValue={rule?.endDate ? formatCalendarDate(rule.endDate) : ""} />
      <FormField label="Timezone" name="timezone" placeholder="e.g. Asia/Karachi" hint="Your local timezone so dates land on the right day. Defaults to UTC." defaultValue={rule?.timezone ?? "UTC"} />
      <FormField label="Description" name="description" maxLength={240} required placeholder="e.g. Monthly rent payment" hint="A short note so you recognise these transactions later." defaultValue={rule?.description ?? ""} />
      {clientError || state.error ? <p className="form-message" role="alert">{clientError || state.error}</p> : null}
      {state.success ? <p className="form-success" role="status">{state.success}</p> : null}
      <button className="primary-button" type="submit" disabled={pending}>{pending ? "Saving…" : rule ? "Save rule" : "Create rule"}</button>
      {rule ? <Link className="text-link" href={`/dashboard/recurring`}>Cancel</Link> : null}
    </form>
  );
}

export function RecurringRuleToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, setPending] = useState(false);

  async function handleToggle() {
    setPending(true);
    const formData = new FormData();
    formData.append("id", id);
    formData.append("active", String(!active));
    await toggleRecurringRule(formData);
    setPending(false);
    window.location.reload();
  }

  return (
    <button className="text-button" onClick={handleToggle} disabled={pending}>
      {pending ? "…" : active ? "Pause rule" : "Activate rule"}
    </button>
  );
}

export function RecurringRuleDelete({ id }: { id: string }) {
  const [pending, setPending] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this recurring rule? Generated transactions will keep their rule reference.")) return;
    setPending(true);
    const formData = new FormData();
    formData.append("id", id);
    await deleteRecurringRule(formData);
    setPending(false);
    window.location.reload();
  }

  return (
    <button className="text-button" onClick={handleDelete} disabled={pending} style={{ color: "#ba4c43" }}>
      {pending ? "…" : "Delete rule"}
    </button>
  );
}

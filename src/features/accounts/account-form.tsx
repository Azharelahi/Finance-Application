"use client";

import { useActionState } from "react";
import { FormField } from "@/components/forms/form-field";
import { createAccount, updateAccount, type AccountActionState } from "@/features/accounts/actions";

type AccountFormValues = {
  id?: string;
  name?: string;
  type?: string;
  currency?: string;
  openingBalanceMinor?: number;
};

export function AccountForm({ account }: { account?: AccountFormValues }) {
  const action = account?.id ? updateAccount : createAccount;
  const [state, formAction, pending] = useActionState<AccountActionState, FormData>(action, {});

  return (
    <form action={formAction} className="settings-form">
      {account?.id ? <input type="hidden" name="id" value={account.id} /> : null}
      <FormField
        label="Account name"
        name="name"
        required
        maxLength={60}
        placeholder="e.g. Everyday bank account"
        hint="Give it a friendly name you’ll recognise, like “Savings” or “Cash wallet”."
        defaultValue={account?.name ?? ""}
      />
      <div className="form-field">
        <label className="form-label" htmlFor={`account-type-${account?.id ?? "new"}`}>Type</label>
        <select className="form-input" id={`account-type-${account?.id ?? "new"}`} name="type" defaultValue={account?.type ?? "CHECKING"}>
          <option value="CASH">Cash</option><option value="CHECKING">Checking</option><option value="SAVINGS">Savings</option>
          <option value="CREDIT_CARD">Credit card</option><option value="INVESTMENT">Investment</option><option value="OTHER">Other</option>
        </select>
        <p className="field-hint">Pick whichever fits best. “Other” works for anything else — it’s only for organisation.</p>
      </div>
      <FormField
        label="Currency (3-letter code)"
        name="currency"
        required
        minLength={3}
        maxLength={3}
        placeholder="USD"
        hint="Three letters, like USD, EUR, INR or PKR. This decides how amounts are displayed."
        defaultValue={account?.currency ?? "USD"}
      />
      <FormField
        label="Opening balance"
        name="openingBalanceMinor"
        type="number"
        step="1"
        required
        placeholder="0"
        hint={
          account?.id
            ? "The amount in minor units (for USD, 12345 means $123.45). Use a negative amount only for debt, like a credit card."
            : "How much money was in this account before you started tracking. Type 0 if you’re starting fresh. For USD, 12345 means $123.45 — use a negative number only if the account is already in debt."
        }
        defaultValue={String(account?.openingBalanceMinor ?? 0)}
      />
      {state.error ? <p className="form-message" role="alert">{state.error}</p> : null}
      {state.success ? <p className="form-success" role="status">{state.success}</p> : null}
      <button className="primary-button" type="submit" disabled={pending}>{pending ? "Saving…" : account?.id ? "Save account" : "Add account"}</button>
    </form>
  );
}

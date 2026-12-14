import Link from "next/link";
import { TransactionForm } from "@/features/transactions/transaction-form";
import { requireUser } from "@/lib/auth-session";
import { listAccountOptions } from "@/features/accounts/queries";
import { AccountSelect } from "@/components/forms/account-select";
import { listCategoryOptions } from "@/features/categories/queries";

export default async function NewTransactionPage() {
  const user = await requireUser();
  const [accounts, categories] = await Promise.all([listAccountOptions(user.id), listCategoryOptions(user.id)]);
  return <main className="dashboard-shell"><section className="settings-heading"><p className="eyebrow">New activity</p><h1>Record a transaction</h1><p className="intro">Amounts are positive; choose income or expense to determine how the account balance changes.</p></section>{accounts.length === 0 ? <article className="empty-state onboarding-card"><p className="eyebrow">One quick step first</p><h2>Create an account to record transactions</h2><p>Every transaction belongs to an account — your bank account, cash wallet, or card. Create one now, then come back here to record money in or out.</p><Link className="primary-button nav-button" href="/dashboard/manage#accounts">Create your first account</Link></article> : <article className="settings-card transaction-form-card"><TransactionForm accountSelect={<AccountSelect />} categories={categories} /></article>}</main>;
}

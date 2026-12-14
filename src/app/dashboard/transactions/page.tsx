import Link from "next/link";
import { requireUser } from "@/lib/auth-session";
import { listTransactions, TRANSACTION_PAGE_SIZE, type TransactionFilters } from "@/features/transactions/queries";
import { formatMinor } from "@/lib/money/format";
import { formatCalendarDate } from "@/lib/dates/calendar";
import { prisma } from "@/lib/prisma";
import { AccountSelect } from "@/components/forms/account-select";
import { listCategoryOptions } from "@/features/categories/queries";
import { TransactionForm } from "@/features/transactions/transaction-form";

type Search = Record<string, string | string[] | undefined>;
function scalar(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }
function validDate(value: string) { const parsed = new Date(`${value}T00:00:00.000Z`); return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value ? value : ""; }

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const params = await searchParams;
  const quickAdd = scalar(params.add) === "1";
  const filters: TransactionFilters = {
    q: scalar(params.q).trim().slice(0, 100), from: validDate(scalar(params.from)), to: validDate(scalar(params.to)),
    accountId: scalar(params.account), categoryId: scalar(params.category),
    type: scalar(params.type) === "INCOME" || scalar(params.type) === "EXPENSE" ? scalar(params.type) as "INCOME" | "EXPENSE" : undefined,
    min: /^\d+$/.test(scalar(params.min)) && Number(scalar(params.min)) <= 2_000_000_000 ? scalar(params.min) : "", max: /^\d+$/.test(scalar(params.max)) && Number(scalar(params.max)) <= 2_000_000_000 ? scalar(params.max) : "",
  };
  if (filters.from && filters.to && filters.from > filters.to) { filters.from = ""; filters.to = ""; }
  if (filters.min && filters.max && Number(filters.min) > Number(filters.max)) { filters.min = ""; filters.max = ""; }
  const page = Math.max(1, Math.min(100000, Number.parseInt(scalar(params.page), 10) || 1));
  const [[transactions, count], accounts, categories, transactionCategories] = await Promise.all([
    listTransactions(user.id, filters, page),
    prisma.financeAccount.findMany({ where: { ownerId: user.id }, select: { id: true, name: true, archivedAt: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { ownerId: user.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    listCategoryOptions(user.id),
  ]);
  const pages = Math.max(1, Math.ceil(count / TRANSACTION_PAGE_SIZE));
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key === "accountId" ? "account" : key === "categoryId" ? "category" : key, value);
  const pageLink = (n: number) => { const p = new URLSearchParams(query); p.set("page", String(n)); return `?${p}`; };
  const hasActiveAccounts = accounts.some((account) => !account.archivedAt);
  const hasFilters = Boolean(filters.q || filters.from || filters.to || filters.accountId || filters.categoryId || filters.type || filters.min || filters.max);
  if (!hasActiveAccounts) {
    return (
      <main className="dashboard-shell">
        <section className="settings-heading"><p className="eyebrow">Your activity</p><h1>Transactions</h1><p className="intro">Record, search, filter, and export activity in one place.</p></section>
        <article className="empty-state onboarding-card">
          <p className="eyebrow">Getting started</p>
          <h2>First, create an account</h2>
          <p>Every transaction belongs to an account — your bank account, cash wallet, or card. You don’t have any accounts yet, so there’s nothing to record against.</p>
          <ol className="onboarding-steps">
            <li className="onboarding-step"><span className="onboarding-step-number" aria-hidden="true">1</span><div><strong>Create an account</strong><p>Takes less than a minute. Give it a friendly name like “Everyday account”.</p><Link className="primary-button nav-button" href="/dashboard/manage#accounts">Create your first account</Link></div></li>
            <li className="onboarding-step"><span className="onboarding-step-number" aria-hidden="true">2</span><div><strong>Then record a transaction here</strong><p>Choose <strong>Income</strong> for money coming in, or <strong>Expense</strong> for money going out.</p></div></li>
          </ol>
        </article>
      </main>
    );
  }
  return (
    <main className="dashboard-shell">
      <section className="settings-heading"><p className="eyebrow">Your activity</p><h1>Transactions</h1><p className="intro">Record, search, filter, and export activity in one place.</p><div className="transaction-actions"><Link className="primary-button nav-button" href="/dashboard/transactions?add=1#quick-add">Add transaction</Link><a className="secondary-button nav-button" href={`/api/dashboard/transactions.csv?${query}`}>Export CSV</a></div></section>
      <section className="transaction-browse" aria-labelledby="browse-title"><div className="manage-section-heading"><div><p className="eyebrow">Search and review</p><h2 id="browse-title">Find transactions</h2></div></div>
      <form className="transaction-search" method="get" action="/dashboard/transactions">
        <label className="filter-field" htmlFor="transaction-search">Search transactions</label>
        <div className="transaction-search-controls"><input className="form-input" id="transaction-search" name="q" defaultValue={filters.q} placeholder="Description, account, or category" maxLength={100} /><button className="primary-button" type="submit">Search</button><Link className="text-link" href="/dashboard/transactions">Clear</Link></div>
      </form>
      <details className="advanced-filters" open={Boolean(filters.from || filters.to || filters.accountId || filters.categoryId || filters.type || filters.min || filters.max)}>
        <summary>Filter by date, account, category, type, or amount</summary>
        <form className="filter-card" method="get" action="/dashboard/transactions">
          <input type="hidden" name="q" value={filters.q} />
          <label className="filter-field">From<input className="form-input" type="date" name="from" defaultValue={filters.from} /></label>
          <label className="filter-field">To<input className="form-input" type="date" name="to" defaultValue={filters.to} /></label>
          <label className="filter-field">Account<select className="form-input" name="account" defaultValue={filters.accountId}><option value="">All accounts</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label className="filter-field">Category<select className="form-input" name="category" defaultValue={filters.categoryId}><option value="">All categories</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="filter-field">Type<select className="form-input" name="type" defaultValue={filters.type ?? ""}><option value="">Income and expense</option><option value="INCOME">Income</option><option value="EXPENSE">Expense</option></select></label>
          <label className="filter-field">Minimum amount<input className="form-input" inputMode="numeric" name="min" defaultValue={filters.min} /></label>
          <label className="filter-field">Maximum amount<input className="form-input" inputMode="numeric" name="max" defaultValue={filters.max} /></label>
          <div className="filter-actions"><button className="primary-button" type="submit">Apply filters</button><Link className="text-link" href={filters.q ? `/dashboard/transactions?q=${encodeURIComponent(filters.q)}` : "/dashboard/transactions"}>Clear filters</Link></div>
          <p className="field-hint">Amount filters use minor units: 500 means $5.00 (or ₹5.00, etc.). Leave blank to ignore an amount.</p>
        </form>
      </details>
      <p className="result-count">{count} {count === 1 ? "transaction" : "transactions"}{count > 0 ? ` · Page ${page} of ${pages}` : ""}</p>
      <section className="settings-list" aria-label="Transactions">
        {transactions.length === 0 ? (hasFilters ? <div className="empty-state"><h2>No matching transactions</h2><p>Nothing matches these filters. Try widening the dates or <Link href="/dashboard/transactions">clearing the filters</Link>.</p></div> : <div className="empty-state"><h2>No transactions yet</h2><p>This is where your income and expenses will appear. Record your first one — it takes less than a minute.</p><Link className="primary-button nav-button" href="/dashboard/transactions?add=1#quick-add">Record your first transaction</Link></div>) : transactions.map((transaction) => (
          <Link className="transaction-row" href={`/dashboard/transactions/${transaction.id}`} key={transaction.id}>
            <span className="transaction-copy"><strong>{transaction.description}</strong><small>{formatCalendarDate(transaction.occurredAt)} · {transaction.account.name}{transaction.category ? ` · ${transaction.category.name}` : ""}</small></span>
            <span className={`transaction-amount ${transaction.type === "INCOME" ? "income" : "expense"}`}>{transaction.type === "EXPENSE" ? "−" : "+"}{formatMinor(transaction.amountMinor, transaction.currency)}</span>
          </Link>
        ))}
      </section>
      {count > 0 && <nav className="pagination" aria-label="Transaction pages">{page > 1 ? <Link className="secondary-button nav-button" href={pageLink(page - 1)}>Previous</Link> : <span />}{page < pages ? <Link className="secondary-button nav-button" href={pageLink(page + 1)}>Next</Link> : <span />}</nav>}
      </section>
      <section className="transaction-create-section" aria-labelledby="create-title"><div className="manage-section-heading"><div><p className="eyebrow">New activity</p><h2 id="create-title">Add transaction</h2></div></div><details id="quick-add" className="quick-add" open={quickAdd}><summary>{quickAdd ? "Transaction form" : "Open transaction form"}</summary><article className="settings-card transaction-form-card"><TransactionForm accountSelect={<AccountSelect />} categories={transactionCategories}/></article></details></section>
    </main>
  );
}

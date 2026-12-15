import Link from "next/link";
import { requireUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { listAccountBalances } from "@/features/transactions/queries";
import { countActiveCategories } from "@/features/categories/queries";
import { formatMinor } from "@/lib/money/format";

export default async function DashboardPage() {
  const user = await requireUser();
  const [balances, categoryCount, transactionCount] = await Promise.all([
    listAccountBalances(user.id),
    countActiveCategories(user.id),
    prisma.transaction.count({ where: { ownerId: user.id } }),
  ]);
  const accountCount = balances.length;
  const needsAccount = accountCount === 0;
  const needsFirstTransaction = !needsAccount && transactionCount === 0;

  return (
    <main className="dashboard-shell">
      <section className="dashboard-welcome">
        <p className="eyebrow">Your dashboard</p>
        <h1>Welcome, {user.name.split(" ")[0]}.</h1>
        <p className="intro">A clear view of your income, spending, and account balances.</p>
      </section>

      {needsAccount ? (
        <section className="onboarding-card" aria-labelledby="onboarding-title">
          <p className="eyebrow">Getting started</p>
          <h2 id="onboarding-title">Set up your money in 3 quick steps</h2>
          <p className="intro">
            First, tell the app where your money lives. Then add a few labels, and record your first income or expense. It only takes a minute.
          </p>
          <ol className="onboarding-steps">
            <li className="onboarding-step">
              <span className="onboarding-step-number" aria-hidden="true">1</span>
              <div>
                <strong>Create your first account</strong>
                <p>An account is where money lives — for example your bank account, a cash wallet, or a credit card. Start here; everything else needs one.</p>
                <Link className="primary-button nav-button" href="/dashboard/manage#accounts">Create an account</Link>
              </div>
            </li>
            <li className={`onboarding-step${categoryCount > 0 ? " is-done" : ""}`}>
              <span className="onboarding-step-number" aria-hidden="true">{categoryCount > 0 ? "✓" : "2"}</span>
              <div>
                <strong>Add categories <span className="optional-label">(optional, but helpful)</span></strong>
                <p>Categories are simple labels like “Groceries” or “Salary” that help you see where money goes. You can skip this for now and add them later.</p>
                <Link className="secondary-button nav-button" href="/dashboard/manage#categories">Add categories</Link>
              </div>
            </li>
            <li className="onboarding-step">
              <span className="onboarding-step-number" aria-hidden="true">3</span>
              <div>
                <strong>Record your first transaction</strong>
                <p>Once you have an account, record money coming in (income) or going out (expense). You’ll find this under Transactions in the menu.</p>
                <p className="field-hint">Tip: create your account in Step 1 first — transactions need an account to belong to.</p>
              </div>
            </li>
          </ol>
        </section>
      ) : needsFirstTransaction ? (
        <section className="onboarding-card onboarding-card-compact" aria-labelledby="first-transaction-title">
          <p className="eyebrow">Almost there</p>
          <h2 id="first-transaction-title">Your account is ready — record your first transaction</h2>
          <p className="intro">Add money in (income) or money out (expense) to see your balance move. Try your most recent one first.</p>
          <Link className="primary-button nav-button" href="/dashboard/transactions?add=1#quick-add">Record a transaction</Link>
          {categoryCount === 0 ? (
            <p className="field-hint">No categories yet? That’s fine — you can add labels like “Groceries” later under <Link href="/dashboard/manage#categories">Accounts &amp; Categories</Link>.</p>
          ) : null}
        </section>
      ) : null}

      <section className="balance-section">
        <div className="section-title-row"><div><p className="eyebrow">Current balances</p><h2>By account</h2></div></div>
        {balances.length === 0 ? (
          <p className="balance-empty">
            No accounts yet. <Link href="/dashboard/manage#accounts">Create your first account</Link> and its balance will appear here.
          </p>
        ) : (
          <div className="balance-grid">{balances.map((account) => <article className={`balance-card ${account.balanceMinor >= 0 ? "balance-card-positive" : "balance-card-negative"}`} key={account.id}><span>{account.name} · {account.currency}</span><strong className={account.balanceMinor >= 0 ? "balance-positive" : "balance-negative"}>{account.balanceMinor >= 0 ? "+" : "-"}{formatMinor(Math.abs(account.balanceMinor), account.currency)}</strong></article>)}</div>
        )}
      </section>
      <footer className="page-footer">Your financial information belongs to you.</footer>
    </main>
  );
}

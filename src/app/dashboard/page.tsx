import { requireUser } from "@/lib/auth-session";
import { listAccountBalances } from "@/features/transactions/queries";
import { formatMinor } from "@/lib/money/format";

export default async function DashboardPage() {
  const user = await requireUser();
  const balances = await listAccountBalances(user.id);
  return (
    <main className="dashboard-shell">
      <section className="dashboard-welcome">
        <p className="eyebrow">Your dashboard</p>
        <h1>Welcome, {user.name.split(" ")[0]}.</h1>
        <p className="intro">A clear view of your income, spending, and account balances.</p>
      </section>

      <section className="balance-section">
        <div className="section-title-row"><div><p className="eyebrow">Current balances</p><h2>By account</h2></div></div>
        {balances.length === 0 ? <p className="balance-empty">Create an account to see its balance here.</p> : <div className="balance-grid">{balances.map((account) => <article className="balance-card" key={account.id}><span>{account.name} · {account.currency}</span><strong>{account.balanceMinor >= 0 ? "+" : "-"}{formatMinor(Math.abs(account.balanceMinor), account.currency)}</strong></article>)}</div>}
      </section>
      <footer className="page-footer">Your financial information belongs to you.</footer>
    </main>
  );
}

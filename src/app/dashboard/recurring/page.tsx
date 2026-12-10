import Link from "next/link";
import { requireUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { listRecurringRules, type RecurringRuleSummary } from "@/features/recurring/queries";
import { AccountSelect } from "@/components/forms/account-select";
import { listCategoryOptions } from "@/features/categories/queries";
import { RecurringRuleForm } from "@/features/recurring/recurring-rule-form";
import { RecurringRuleToggle } from "@/features/recurring/recurring-rule-form";
import { RecurringRuleDelete } from "@/features/recurring/recurring-rule-form";
import { formatCalendarDate } from "@/lib/dates/calendar";
import { formatMinor } from "@/lib/money/format";

type CategoryOption = { id: string; name: string; type: "INCOME" | "EXPENSE" | "BOTH"; archived: boolean };

export default async function RecurringPage() {
  const user = await requireUser();
  const [rules, accounts, categories, transactionCategories] = await Promise.all([
    listRecurringRules(user.id),
    prisma.financeAccount.findMany({ where: { ownerId: user.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ where: { ownerId: user.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    listCategoryOptions(user.id),
  ]);

  const activeRules = rules.filter((rule) => rule.active);
  const pausedRules = rules.filter((rule) => !rule.active);
  const activeAccounts = accounts.filter((account) => true);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand-mark" href="/dashboard"><span className="brand-icon" aria-hidden="true">F</span><span>Finance App</span></Link>
        <Link className="secondary-button nav-button" href="/dashboard">Dashboard</Link>
      </header>
      <section className="settings-heading">
        <p className="eyebrow">Recurring rules</p>
        <h1>Scheduled transactions</h1>
        <p className="intro">Create rules that automatically generate transactions on a schedule. Each rule can be paused or resumed at any time.</p>
        <div className="transaction-actions">
          <Link className="primary-button nav-button" href="#add-rule">Add recurring rule</Link>
        </div>
      </section>

      <section className="manage-jumps" aria-label="Recurring sections">
        <a href="#active-rules">Active <span>{activeRules.length}</span></a>
        <a href="#paused-rules">Paused <span>{pausedRules.length}</span></a>
        <a href="#all-rules">All <span>{rules.length}</span></a>
      </section>

      <section className="manage-grid">
        {activeRules.length > 0 ? (
          <section className="manage-section" id="active-rules" aria-labelledby="active-title">
            <div className="manage-section-heading">
              <div>
                <p className="eyebrow">Currently generating</p>
                <h2 id="active-title">Active rules</h2>
              </div>
              <span className="manage-count">{activeRules.length} active</span>
            </div>
            <div className="settings-list">
              {activeRules.map((rule) => (
                <article className="settings-card" key={rule.id}>
                  <div className="settings-card-heading">
                    <div>
                      <h3>{rule.description}</h3>
                      <p className="record-meta">{formatMinor(rule.amountMinor, rule.currency)} · {rule.cadence.toLowerCase()} every {rule.interval} · Next: {formatCalendarDate(rule.nextRunAt)}</p>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <RecurringRuleToggle id={rule.id} active={rule.active} />
                      <RecurringRuleDelete id={rule.id} />
                    </div>
                  </div>
                  <details className="edit-details">
                    <summary>Edit rule</summary>
                    <RecurringRuleForm
                      rule={{
                        id: rule.id,
                        accountId: "", // filled by account select
                        categoryId: rule.categoryName ? "" : null,
                        amountMinor: rule.amountMinor,
                        currency: rule.currency,
                        type: rule.type,
                        cadence: rule.cadence,
                        interval: rule.interval,
                        startDate: rule.startDate,
                        nextRunAt: rule.nextRunAt,
                        endDate: rule.endDate,
                        timezone: rule.timezone,
                        description: rule.description,
                        active: rule.active,
                      }}
                      accountSelect={<AccountSelect selectedId="" />}
                      categories={transactionCategories}
                    />
                  </details>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <div className="empty-state">
            <h2>No active rules</h2>
            <p>Create a recurring rule to automatically generate transactions on a schedule.</p>
          </div>
        )}

        {pausedRules.length > 0 ? (
          <section className="manage-section" id="paused-rules" aria-labelledby="paused-title">
            <div className="manage-section-heading">
              <div>
                <p className="eyebrow">Paused</p>
                <h2 id="paused-title">Paused rules</h2>
              </div>
              <span className="manage-count">{pausedRules.length} paused</span>
            </div>
            <div className="settings-list">
              {pausedRules.map((rule) => (
                <article className="settings-card" key={rule.id}>
                  <div className="settings-card-heading">
                    <div>
                      <h3>{rule.description}</h3>
                      <p className="record-meta">{formatMinor(rule.amountMinor, rule.currency)} · {rule.cadence.toLowerCase()} every {rule.interval} · Paused</p>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <RecurringRuleToggle id={rule.id} active={rule.active} />
                      <RecurringRuleDelete id={rule.id} />
                    </div>
                  </div>
                  <details className="edit-details">
                    <summary>Edit rule</summary>
                    <RecurringRuleForm
                      rule={{
                        id: rule.id,
                        accountId: "",
                        categoryId: rule.categoryName ? "" : null,
                        amountMinor: rule.amountMinor,
                        currency: rule.currency,
                        type: rule.type,
                        cadence: rule.cadence,
                        interval: rule.interval,
                        startDate: rule.startDate,
                        nextRunAt: rule.nextRunAt,
                        endDate: rule.endDate,
                        timezone: rule.timezone,
                        description: rule.description,
                        active: rule.active,
                      }}
                      accountSelect={<AccountSelect selectedId="" />}
                      categories={transactionCategories}
                    />
                  </details>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="manage-section" id="all-rules" aria-labelledby="all-title">
          <div className="manage-section-heading">
            <div>
              <p className="eyebrow">All rules</p>
              <h2 id="all-title">Rule history</h2>
            </div>
            <span className="manage-count">{rules.length} total</span>
          </div>
          <div className="settings-list">
            {rules.map((rule) => (
              <article className="settings-card" key={rule.id}>
                <div className="settings-card-heading">
                  <div>
                    <h3>{rule.description}</h3>
                    <p className="record-meta">{rule.active ? "Active" : "Paused"} · {formatMinor(rule.amountMinor, rule.currency)} · {rule.accountName}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      <details id="add-rule" className="manage-add" open={false}>
        <summary>+ Add recurring rule</summary>
        <article className="settings-card manage-create">
          <RecurringRuleForm accountSelect={<AccountSelect />} categories={transactionCategories} />
        </article>
      </details>
    </main>
  );
}

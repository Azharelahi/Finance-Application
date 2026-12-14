import type { EmailAdapter, EmailMessage } from "./types";
import { createSmtpEmailAdapter } from "./smtp";
import { formatMinor } from "@/lib/money/format";

function createConsoleEmailAdapter(): EmailAdapter {
  return {
    async send(message: EmailMessage) {
      console.info(`[email:console] to=${message.to} subject="${message.subject}"`);
    },
  };
}

export function getEmailAdapter(): EmailAdapter {
  return process.env.SMTP_HOST ? createSmtpEmailAdapter() : createConsoleEmailAdapter();
}

export async function sendEmail(message: EmailMessage) {
  await getEmailAdapter().send(message);
}

export type PasswordResetEmailInput = {
  to: string;
  url: string;
};

export async function sendPasswordResetEmail({ to, url }: PasswordResetEmailInput) {
  await sendEmail({
    to,
    subject: "Reset your Finance App password",
    text: `Use this one-time link to reset your password. It expires soon.\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
  });
}

export type CurrencyTotal = {
  currency: string;
  incomeMinor: number;
  expenseMinor: number;
};

export type MonthlySummaryEmailInput = {
  to: string;
  period: string;
  totals: CurrencyTotal[];
};

export async function sendMonthlySummaryEmail({ to, period, totals }: MonthlySummaryEmailInput) {
  const lines = totals.map(
    (total) =>
      `${total.currency}: income ${formatMinor(total.incomeMinor, total.currency)}, expenses ${formatMinor(total.expenseMinor, total.currency)}`,
  );
  const text =
    `Here is your monthly summary for ${period}.\n\n` +
    (lines.length > 0 ? lines.join("\n") : "No transactions were recorded for this period.") +
    `\n\nThanks for using Finance App.`;
  await sendEmail({
    to,
    subject: `Finance App monthly summary for ${period}`,
    text,
  });
}

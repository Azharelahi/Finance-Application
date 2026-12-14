import nodemailer from "nodemailer";
import type { EmailAdapter, EmailMessage } from "./types";

export function createSmtpEmailAdapter(): EmailAdapter {
  return {
    async send(message: EmailMessage) {
      const host = process.env.SMTP_HOST;
      if (!host) {
        throw new Error("SMTP_HOST must be configured to send email");
      }
      const port = Number(process.env.SMTP_PORT ?? "587");
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP_PORT must be a valid TCP port");
      }
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth:
          process.env.SMTP_USER && process.env.SMTP_PASSWORD
            ? {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD,
              }
            : undefined,
      });
      await transporter.sendMail({
        from: process.env.EMAIL_FROM ?? "Finance App <no-reply@example.com>",
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    },
  };
}

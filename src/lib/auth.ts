import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSignUpEmailProblem, splitEmailAddress } from "@/lib/email-address";
import { hasReceivableDomain } from "@/server/email/address-check";
import { sendPasswordResetEmail } from "@/server/email";

const secret = process.env.BETTER_AUTH_SECRET;
if (
  process.env.NODE_ENV === "production" &&
  (!secret || secret.length < 32 || secret.startsWith("replace-"))
) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters in production");
}
if (process.env.NODE_ENV === "production" && !process.env.SMTP_HOST) {
  throw new Error("SMTP_HOST must be configured in production for password reset email");
}

const vercelProductionOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : null;
const vercelPreviewOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
const baseURL =
  process.env.BETTER_AUTH_URL ?? vercelProductionOrigin ?? vercelPreviewOrigin ?? "http://localhost:3000";
const trustedOrigins = [
  ...new Set(
    [baseURL.replace(/\/$/, ""), vercelProductionOrigin, vercelPreviewOrigin, "http://localhost:3000", "http://127.0.0.1:3000"].filter(
      (value): value is string => Boolean(value),
    ),
  ),
];

export const auth = betterAuth({
  appName: "Finance App",
  baseURL,
  trustedOrigins,
  secret: secret ?? "dev-only-secret-do-not-use-in-production-0000",
  database: prismaAdapter(prisma, {
    provider: "postgresql",
    transaction: true,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      after(async () => {
        try {
          await sendPasswordResetEmail({ to: user.email, url });
        } catch {
          // Keep reset requests indistinguishable and avoid logging reset tokens.
          console.error("Password reset email delivery failed.");
        }
      });
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;
      const email = (ctx.body as { email?: unknown } | undefined)?.email;
      if (typeof email !== "string") return;
      const problem = getSignUpEmailProblem(email);
      if (problem) {
        throw new APIError("BAD_REQUEST", { message: problem });
      }
      const parts = splitEmailAddress(email);
      if (parts && !(await hasReceivableDomain(parts.domain))) {
        throw new APIError("BAD_REQUEST", {
          message: "That email domain doesn't seem to receive mail. Please check the address for typos.",
        });
      }
    }),
  },
  user: {
    additionalFields: {
      role: {
        type: ["user", "admin"],
        required: false,
        defaultValue: "user",
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  plugins: [nextCookies()],
});

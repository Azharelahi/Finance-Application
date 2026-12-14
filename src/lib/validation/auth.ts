import { z } from "zod";
import { checkEmailSyntax, getSignUpEmailProblem } from "@/lib/email-address";

function emailField(problemFor: (email: string) => string | null) {
  return z
    .string()
    .trim()
    .max(254, "That email address is too long.")
    .superRefine((value, ctx) => {
      const problem = problemFor(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    })
    .transform((value) => value.toLowerCase());
}

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters.").max(80),
  email: emailField(getSignUpEmailProblem),
  password: z.string().min(12, "Use at least 12 characters.").max(128),
});

export const signInSchema = z.object({
  email: emailField(checkEmailSyntax),
  password: z.string().min(1, "Enter your password.").max(128),
});

export const emailSchema = z.object({
  email: emailField(checkEmailSyntax),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(12, "Use at least 12 characters.").max(128),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

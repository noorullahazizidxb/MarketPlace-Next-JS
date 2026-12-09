import * as z from "zod";

/**
 * Sign-up form rules: the zod schema, the password requirements (one list
 * shared by validation and the on-screen checklist) and the register payload.
 * Messages are i18n keys from `src/lib/i18n.ts`; the page translates them.
 */

export type PasswordRuleId = "length" | "upper" | "lower" | "number" | "symbol";

export type PasswordRule = Readonly<{
  id: PasswordRuleId;
  /** Checklist copy shown while the user types. */
  requirementKey: string;
  /** Validation message shown under the field after blur or submit. */
  errorKey: string;
  test: (password: string) => boolean;
}>;

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "length",
    requirementKey: "passwordRuleLength",
    errorKey: "signUpValidationPasswordMin",
    test: (password) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: "upper",
    requirementKey: "passwordRuleUpper",
    errorKey: "signUpValidationPasswordUpper",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: "lower",
    requirementKey: "passwordRuleLower",
    errorKey: "signUpValidationPasswordLower",
    test: (password) => /[a-z]/.test(password),
  },
  {
    id: "number",
    requirementKey: "passwordRuleNumber",
    errorKey: "signUpValidationPasswordNumber",
    test: (password) => /[0-9]/.test(password),
  },
  {
    id: "symbol",
    requirementKey: "passwordRuleSymbol",
    errorKey: "signUpValidationPasswordSymbol",
    test: (password) => /[^A-Za-z0-9]/.test(password),
  },
];

export type PasswordStrength = "empty" | "tooWeak" | "weak" | "fair" | "good" | "strong";

const STRENGTH_BY_SCORE: readonly PasswordStrength[] = ["tooWeak", "tooWeak", "weak", "fair", "good", "strong"];

/** Number of password rules met (0 – PASSWORD_RULES.length). */
export function passwordScore(password: string): number {
  return PASSWORD_RULES.filter((rule) => rule.test(password)).length;
}

/** Strength label key for a password; `empty` when nothing has been typed. */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length === 0) return "empty";
  return STRENGTH_BY_SCORE[passwordScore(password)] ?? "tooWeak";
}

const FULL_NAME_MIN = 3;
const FULL_NAME_MAX = 80;
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;

const passwordSchema = PASSWORD_RULES.reduce(
  (schema, rule) => schema.refine(rule.test, rule.errorKey),
  z.string(),
);

function hasPasswordPair(value: unknown): value is { password: string; confirmPassword: string } {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.password === "string" && typeof record.confirmPassword === "string";
}

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .refine((value) => value.trim().length >= FULL_NAME_MIN, "signUpValidationFullNameMin")
      .refine((value) => value.trim().length <= FULL_NAME_MAX, "signUpValidationFullNameMax"),
    // Mobile keyboards append a space after an autocomplete suggestion; accept it.
    email: z.string().trim().pipe(z.email("signUpValidationEmailInvalid")),
    phone: z
      .string()
      .optional()
      .refine(
        (value) => !value || PHONE_PATTERN.test(value.replace(/\s+/g, "")),
        "signUpValidationPhoneInvalid",
      ),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "signUpValidationConfirmRequired"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "signUpValidationPasswordsMismatch",
    // Zod skips object refinements while any field has an issue; the mismatch
    // must still be reported when, say, the email is not valid yet.
    when: (payload) => hasPasswordPair(payload.value),
  });

export type SignUpValues = z.input<typeof signUpSchema>;

export const SIGN_UP_DEFAULT_VALUES: SignUpValues = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

export type RegisterPayload = Readonly<{
  email: string;
  password: string;
  phone: string | undefined;
  firstName: string;
  lastName: string;
  fullName: string;
  recaptchaToken: string | null;
}>;

/** Body for `POST /auth/user/register` (the API expects this exact shape). */
export function buildRegisterPayload(values: SignUpValues, recaptchaToken: string | null): RegisterPayload {
  const fullName = values.fullName.trim();
  const parts = fullName.split(/\s+/);
  const firstName = parts[0];
  return {
    email: values.email.trim(),
    password: values.password,
    phone: values.phone?.trim() || undefined,
    firstName,
    lastName: parts.slice(1).join(" ") || firstName,
    fullName,
    recaptchaToken,
  };
}

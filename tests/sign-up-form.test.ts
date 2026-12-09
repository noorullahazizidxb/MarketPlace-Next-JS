import assert from "node:assert/strict";
import test from "node:test";
import {
  PASSWORD_RULES,
  SIGN_UP_DEFAULT_VALUES,
  buildRegisterPayload,
  passwordScore,
  passwordStrength,
  signUpSchema,
  type SignUpValues,
} from "../src/lib/auth/sign-up-form.ts";
import { translations } from "../src/lib/i18n.ts";

const valid: SignUpValues = {
  fullName: "Noorullah Azizi",
  email: "someone@example.com",
  phone: "",
  password: "Abcdef1!",
  confirmPassword: "Abcdef1!",
};

function issuesFor(values: SignUpValues): Record<string, string[]> {
  const result = signUpSchema.safeParse(values);
  if (result.success) return {};
  const byField: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0]);
    (byField[key] ??= []).push(issue.message);
  }
  return byField;
}

test("password rules score each requirement once and map to strength labels", () => {
  assert.equal(PASSWORD_RULES.length, 5);
  assert.equal(passwordScore(""), 0);
  assert.equal(passwordScore("abcdefgh"), 2);
  assert.equal(passwordScore("Abcdef1!"), 5);
  assert.equal(passwordStrength(""), "empty");
  assert.equal(passwordStrength("a"), "tooWeak");
  assert.equal(passwordStrength("abcdefgh"), "weak");
  assert.equal(passwordStrength("Abcdefgh"), "fair");
  assert.equal(passwordStrength("Abcdefg1"), "good");
  assert.equal(passwordStrength("Abcdef1!"), "strong");
});

test("a complete, valid form passes and trims a trailing space on the email", () => {
  const result = signUpSchema.safeParse({ ...valid, email: "someone@example.com " });
  assert.ok(result.success);
  assert.equal(result.data.email, "someone@example.com");
});

test("the empty form reports every required field", () => {
  const issues = issuesFor(SIGN_UP_DEFAULT_VALUES);
  assert.deepEqual(Object.keys(issues).sort(), ["confirmPassword", "email", "fullName", "password"]);
  assert.equal(issues.phone, undefined, "phone stays optional");
});

test("a whitespace-only name and an invalid phone are rejected", () => {
  const issues = issuesFor({ ...valid, fullName: "    ", phone: "12ab" });
  assert.deepEqual(issues.fullName, ["signUpValidationFullNameMin"]);
  assert.deepEqual(issues.phone, ["signUpValidationPhoneInvalid"]);
  assert.equal(issuesFor({ ...valid, phone: "+93 700 123 456" }).phone, undefined);
});

test("a password mismatch is reported even while another field is still invalid", () => {
  const issues = issuesFor({ ...valid, email: "not-an-email", confirmPassword: "Abcdef1?" });
  assert.deepEqual(issues.email, ["signUpValidationEmailInvalid"]);
  assert.deepEqual(issues.confirmPassword, ["signUpValidationPasswordsMismatch"]);
});

test("each unmet password rule yields its own message", () => {
  const issues = issuesFor({ ...valid, password: "abc", confirmPassword: "abc" });
  assert.deepEqual(issues.password, [
    "signUpValidationPasswordMin",
    "signUpValidationPasswordUpper",
    "signUpValidationPasswordNumber",
    "signUpValidationPasswordSymbol",
  ]);
});

test("the register payload keeps the exact shape the API expects", () => {
  assert.deepEqual(
    buildRegisterPayload(
      { ...valid, fullName: "  Noorullah   Azizi Dev ", email: " a@b.co ", phone: " +93700123456 " },
      "token-1",
    ),
    {
      email: "a@b.co",
      password: "Abcdef1!",
      phone: "+93700123456",
      firstName: "Noorullah",
      lastName: "Azizi Dev",
      fullName: "Noorullah   Azizi Dev",
      recaptchaToken: "token-1",
    },
  );
  const single = buildRegisterPayload({ ...valid, fullName: "Noorullah", phone: "  " }, null);
  assert.equal(single.lastName, "Noorullah", "single names repeat as last name, as before");
  assert.equal(single.phone, undefined);
  assert.equal(single.recaptchaToken, null);
});

test("every sign-up message and checklist key exists in English and Dari", () => {
  const keys = [
    ...PASSWORD_RULES.flatMap((rule) => [rule.requirementKey, rule.errorKey]),
    "signUpValidationFullNameMin",
    "signUpValidationFullNameMax",
    "signUpValidationEmailInvalid",
    "signUpValidationPhoneInvalid",
    "signUpValidationConfirmRequired",
    "signUpValidationPasswordsMismatch",
    "tooWeak",
    "weak",
    "fair",
    "good",
    "strong",
  ];
  for (const locale of ["en", "fa"] as const) {
    const messages = translations[locale] as Record<string, string>;
    for (const key of keys) assert.ok(messages[key], `${locale}.${key}`);
  }
});

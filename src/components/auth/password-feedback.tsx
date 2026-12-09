"use client";

import { Check, CircleCheck, Dot } from "lucide-react";
import { type Control, useWatch } from "react-hook-form";
import { useLanguage } from "@/components/providers/language-provider";
import {
  PASSWORD_RULES,
  type PasswordStrength,
  type SignUpValues,
  passwordScore,
  passwordStrength,
} from "@/lib/auth/sign-up-form";
import { formatMessage } from "@/lib/i18n";
import { cn } from "@/lib/cn";

type FeedbackProps = Readonly<{
  control: Control<SignUpValues>;
  /** Linked from the input's `aria-describedby`. */
  id: string;
}>;

const STRENGTH_TONE: Record<PasswordStrength, string> = {
  empty: "bg-transparent",
  tooWeak: "bg-destructive",
  weak: "bg-destructive",
  fair: "bg-warning",
  good: "bg-info",
  strong: "bg-success",
};

/**
 * Strength meter and live requirements checklist for the new-password field.
 * Watches only `password`, so typing re-renders this block, not the form.
 */
export function PasswordRequirements({ control, id }: FeedbackProps) {
  const { t } = useLanguage();
  const password = useWatch({ control, name: "password" }) ?? "";
  const strength = passwordStrength(password);
  const filled = passwordScore(password) / PASSWORD_RULES.length;

  return (
    <div id={id} className="space-y-2 px-1">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            className={cn(
              "h-full w-full origin-left rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none rtl:origin-right",
              STRENGTH_TONE[strength],
            )}
            style={{ transform: `scaleX(${filled})` }}
          />
        </div>
        <p className="min-w-16 text-end app-text-caption font-medium text-muted-foreground">
          {strength === "empty" ? null : (
            <>
              <span className="sr-only">{formatMessage(t("passwordStrengthLabel"), { level: t(strength) })}</span>
              <span aria-hidden="true">{t(strength)}</span>
            </>
          )}
        </p>
      </div>
      <p className="app-text-caption text-muted-foreground">{t("passwordRequirementsTitle")}</p>
      <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          const Icon = met ? Check : Dot;
          return (
            <li
              key={rule.id}
              className={cn(
                "flex items-center gap-1.5 app-text-caption transition-colors motion-reduce:transition-none",
                met ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("size-4 shrink-0", met && "text-success")} aria-hidden="true" />
              <span>{t(rule.requirementKey)}</span>
              <span className="sr-only">, {met ? t("passwordRuleMet") : t("passwordRuleNotMet")}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Positive confirmation once the repeated password matches; mismatches surface as the field error. */
export function PasswordMatchHint({ control, id }: FeedbackProps) {
  const { t } = useLanguage();
  const [password = "", confirmPassword = ""] = useWatch({ control, name: ["password", "confirmPassword"] });
  const matches = confirmPassword.length > 0 && confirmPassword === password;

  return (
    <p id={id} aria-live="polite" className="flex min-h-5 items-center gap-1.5 px-1 app-text-caption text-foreground">
      {matches ? (
        <>
          <CircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
          {t("passwordsMatch")}
        </>
      ) : null}
    </p>
  );
}

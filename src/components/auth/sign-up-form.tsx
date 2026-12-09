"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, LockKeyhole, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { TextInputField } from "@/components/ui/atoms/shadcn/TextInputField";
import { Button } from "@/components/ui/molecules/button";
import { useLanguage } from "@/components/providers/language-provider";
import { PasswordVisibilityToggle } from "@/components/auth/password-visibility-toggle";
import { PasswordMatchHint, PasswordRequirements } from "@/components/auth/password-feedback";
import { useApiMutation } from "@/lib/api-hooks";
import { useRecaptchaV3 } from "@/hooks/use-recaptcha-v3";
import { domOnlyValues, readFormControlValue } from "@/lib/forms/input-value";
import {
  SIGN_UP_DEFAULT_VALUES,
  type SignUpValues,
  buildRegisterPayload,
  signUpSchema,
} from "@/lib/auth/sign-up-form";

const FIELD_NAMES = ["fullName", "email", "phone", "password", "confirmPassword"] as const satisfies ReadonlyArray<keyof SignUpValues>;
const PASSWORD_RULES_ID = "sign-up-password-rules";
const PASSWORD_MATCH_ID = "sign-up-password-match";
/** Latin-only values (email, phone, passwords) read left-to-right but align with the Dari labels. */
const LTR_VALUE_CLASS = "rtl:text-end";

function errorText(error: unknown): string | null {
  return error instanceof Error && error.message.trim().length > 0 ? error.message : null;
}

/**
 * Email sign-up form. Inputs are uncontrolled (`register`), so each keystroke
 * stays in the DOM and only the password feedback re-renders; errors appear
 * after a field is left or the form is submitted, then update live.
 */
export function SignUpForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const { executeRecaptcha } = useRecaptchaV3();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const registerMutation = useApiMutation<unknown>("post", "/auth/user/register");

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors, touchedFields, isSubmitted, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: SIGN_UP_DEFAULT_VALUES,
  });

  const fieldError = (name: keyof SignUpValues): string | undefined => {
    const message = errors[name]?.message;
    if (!message || !(touchedFields[name] || isSubmitted)) return undefined;
    return t(message);
  };

  const onValid = async (values: SignUpValues) => {
    setSubmitError(null);
    try {
      const recaptchaToken = await executeRecaptcha("register");
      await registerMutation.mutateAsync(buildRegisterPayload(values, recaptchaToken));
      router.push("/sign-in?registered=1");
    } catch (error) {
      setSubmitError(errorText(error) ?? t("signUpFailed"));
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    const pending = domOnlyValues(FIELD_NAMES, (name) => getValues(name), (name) => readFormControlValue(form, name));
    for (const [name, value] of pending) setValue(name, value, { shouldDirty: true });
    return handleSubmit(onValid)(event);
  };

  const submitting = isSubmitting || registerMutation.isPending;

  return (
    <form className="space-y-[var(--space-section)]" onSubmit={onSubmit} noValidate aria-describedby="sign-up-required-note">
      <p id="sign-up-required-note" className="app-text-caption text-muted-foreground">
        {t("requiredFieldsNote")}
      </p>

      <TextInputField
        id="fullName"
        label={t("fullName")}
        icon={<UserRound />}
        type="text"
        autoComplete="name"
        autoCapitalize="words"
        enterKeyHint="next"
        spellCheck={false}
        required
        error={fieldError("fullName")}
        {...register("fullName")}
      />

      <TextInputField
        id="email"
        label={t("emailAddress")}
        icon={<Mail />}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        enterKeyHint="next"
        spellCheck={false}
        dir="ltr"
        inputClassName={LTR_VALUE_CLASS}
        required
        error={fieldError("email")}
        {...register("email")}
      />

      <TextInputField
        id="phone"
        label={t("phoneOptional")}
        icon={<Phone />}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        enterKeyHint="next"
        dir="ltr"
        inputClassName={LTR_VALUE_CLASS}
        helperText={t("phoneHelper")}
        error={fieldError("phone")}
        {...register("phone")}
      />

      <div className="space-y-2">
        <TextInputField
          id="password"
          label={t("password")}
          icon={<LockKeyhole />}
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          enterKeyHint="next"
          spellCheck={false}
          dir="ltr"
          inputClassName={LTR_VALUE_CLASS}
          required
          aria-describedby={PASSWORD_RULES_ID}
          error={fieldError("password")}
          suffix={
            <PasswordVisibilityToggle
              visible={showPassword}
              onToggle={() => setShowPassword((visible) => !visible)}
              controls="password"
            />
          }
          {...register("password", { deps: ["confirmPassword"] })}
        />
        <PasswordRequirements control={control} id={PASSWORD_RULES_ID} />
      </div>

      <div className="space-y-1">
        <TextInputField
          id="confirmPassword"
          label={t("confirmPassword")}
          icon={<ShieldCheck />}
          type={showConfirm ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="none"
          enterKeyHint="go"
          spellCheck={false}
          dir="ltr"
          inputClassName={LTR_VALUE_CLASS}
          required
          aria-describedby={PASSWORD_MATCH_ID}
          error={fieldError("confirmPassword")}
          suffix={
            <PasswordVisibilityToggle
              visible={showConfirm}
              onToggle={() => setShowConfirm((visible) => !visible)}
              controls="confirmPassword"
            />
          }
          {...register("confirmPassword")}
        />
        <PasswordMatchHint control={control} id={PASSWORD_MATCH_ID} />
      </div>

      {submitError ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-(--radius-card) border border-destructive/40 bg-destructive/10 px-3 py-2.5 app-text-body text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </p>
      ) : null}

      <Button type="submit" size="lg" className="h-12 w-full" loading={submitting}>
        {submitting ? t("creatingAccount") : t("createAccountCta")}
      </Button>
    </form>
  );
}

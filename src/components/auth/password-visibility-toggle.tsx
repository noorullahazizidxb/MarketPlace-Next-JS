"use client";

import { Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";

type PasswordVisibilityToggleProps = Readonly<{
  visible: boolean;
  onToggle: () => void;
  /** Id of the password input this button reveals. */
  controls: string;
}>;

/** Show/hide button for a password field's `suffix` slot. */
export function PasswordVisibilityToggle({ visible, onToggle, controls }: PasswordVisibilityToggleProps) {
  const { t } = useLanguage();
  const Icon = visible ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-controls={controls}
      aria-label={visible ? t("tooltipHidePassword") : t("tooltipShowPassword")}
      className="-me-2 grid size-10 place-items-center rounded-(--radius-control) text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:text-foreground motion-reduce:transition-none"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

"use client";

import { BookOpenText, Store, UserRoundSearch, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/cn";

type Benefit = Readonly<{ key: string; Icon: LucideIcon }>;

const BENEFITS: readonly Benefit[] = [
  { key: "signUpBenefitListings", Icon: Store },
  { key: "signUpBenefitStories", Icon: BookOpenText },
  { key: "signUpBenefitProfile", Icon: UserRoundSearch },
];

/** Large-screen companion to the sign-up card: what an account unlocks. */
export function AuthBrandPanel({ className }: Readonly<{ className?: string }>) {
  const { t } = useLanguage();
  return (
    <aside aria-labelledby="auth-brand-title" className={cn("flex-col justify-center gap-8", className)}>
      <div className="space-y-4">
        <h2 id="auth-brand-title" className="app-text-h1 font-semibold tracking-tight text-foreground text-balance">
          {t("signUpPanelTitle")}
        </h2>
        <p className="max-w-prose app-text-body text-muted-foreground">{t("joinCommunityText")}</p>
      </div>
      <ul className="space-y-4">
        {BENEFITS.map(({ key, Icon }) => (
          <li key={key} className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-(--radius-card) border border-border bg-card text-primary shadow-sm">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="app-text-body font-medium text-foreground">{t(key)}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ThemeLogo } from "@/components/ui/atoms/theme-logo";
import { AmbientCanvas } from "@/components/ui/atoms/ambient-canvas";
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { useLanguage } from "@/components/providers/language-provider";
import { config } from "@/lib/config";

export default function SignUpPage() {
  const { t, isRtl } = useLanguage();
  const googleUrl = config.googleClientId ? config.googleAuthUrl : undefined;
  const facebookUrl = config.facebookAppId ? config.facebookAuthUrl : undefined;
  const hasSocialAuth = Boolean(googleUrl || facebookUrl);

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      data-app-page="sign-up"
      className="gradient-bg relative isolate min-h-dvh overflow-x-clip"
    >
      <AmbientCanvas variant="orbs" intensity={0.3} className="absolute inset-0 -z-10" />

      <div className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-16 lg:px-8 lg:py-12">
        <AuthBrandPanel className="hidden lg:flex" />

        <section
          aria-labelledby="sign-up-title"
          className="mx-auto w-full max-w-md rounded-(--radius-card) border border-border bg-card/95 p-[var(--space-card)] text-card-foreground shadow-xl backdrop-blur-xl lg:mx-0"
        >
          <header className="mb-6 space-y-3 text-center">
            <Link
              href="/"
              aria-label={t("marketplaceHome")}
              className="mx-auto block w-fit rounded-(--radius-card) bg-background px-5 py-3 ring-1 ring-border"
            >
              <ThemeLogo priority alt="DevMinds Marketplace" className="h-12 w-auto" />
            </Link>
            <h1 id="sign-up-title" className="app-text-h2 font-semibold tracking-tight text-foreground">
              {t("createAccount")}
            </h1>
            <p className="app-text-body text-muted-foreground lg:hidden">{t("joinCommunityText")}</p>
          </header>

          {hasSocialAuth ? (
            <div className="mb-6 space-y-4">
              <SocialAuthButtons stacked googleUrl={googleUrl} facebookUrl={facebookUrl} />
              <div className="flex items-center gap-3 app-text-caption text-muted-foreground">
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
                <span>{t("orContinueWithEmail")}</span>
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </div>
            </div>
          ) : null}

          <SignUpForm />

          <footer className="mt-6 space-y-3 text-center">
            <p className="app-text-body text-muted-foreground">
              {t("alreadyHaveAccount")}{" "}
              <Link
                href="/sign-in"
                className="inline-flex min-h-6 items-center font-semibold text-primary underline-offset-4 hover:underline"
              >
                {t("logIn")}
              </Link>
            </p>
            <p className="flex items-center justify-center gap-1.5 app-text-caption text-muted-foreground">
              <ShieldCheck className="size-3.5 text-success" aria-hidden="true" />
              {t("protectedByRecaptcha")}
            </p>
          </footer>
        </section>
      </div>
    </div>
  );
}

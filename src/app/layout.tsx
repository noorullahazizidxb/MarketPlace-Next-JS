import "./globals.css";
import { inter } from "@/lib/fonts";
import Script from "next/script";
import type { ReactNode } from "react";

import type { Metadata } from "next";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { SkipLink } from "@/components/ui/atoms/skip-link";
import { QueryProvider } from "@/components/providers/query-provider";
import { AppShell } from "@/components/layout/app-shell";
import { LanguageProvider } from "@/components/providers/language-provider";
import { AppToaster } from "@/components/ui/molecules/toaster";
import SocialRealtimeClient from "@/components/providers/SocialRealtimeClient";
import { SeoJsonLd } from "@/components/seo/seo-json-ld";
import { IdleGoogleAnalytics } from "@/components/seo/idle-ga";
import { rootMetadata } from "@/lib/site-config";
import { UiContextGate } from "@/lib/theme/ui-context/ui-context-gate";
import { ThemeBootFallback } from "@/components/ui/atoms/theme-boot-fallback";
import {
  getInitialThemeCss,
  getInitialThemeSettings,
  getThemeModeInitScript,
  getUiContextState,
} from "@/lib/theme/server-theme";
import { NavigationProgress } from "@/components/providers/navigation-progress";
import { MotionProvider } from "@/components/providers/motion-provider";
import { AppearancePreviewBridge } from "@/components/settings/appearance-preview-bridge";
import { devmindsProductsJsonLd } from "@/lib/devminds-products";
import { loadDevmindsProducts } from "@/lib/devminds-products.server";

export const metadata: Metadata = rootMetadata();

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [uiContext, devmindsProducts] = await Promise.all([
    getUiContextState(),
    loadDevmindsProducts(),
  ]);
  const initialThemeSettings =
    uiContext.theme ?? (await getInitialThemeSettings());
  const initialThemeCss = await getInitialThemeCss();
  const themeModeScript = getThemeModeInitScript(initialThemeSettings.mode);

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <style
          id="app-inline-css"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: initialThemeCss }}
        />
        <Script
          id="theme-mode-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeModeScript }}
        />
      </head>
      <body
        className="bg-background text-foreground antialiased"
        style={{ fontFamily: "var(--app-font-family)" }}
      >
        <NavigationProgress>
          <SeoJsonLd extra={devmindsProductsJsonLd(devmindsProducts)} />
          <IdleGoogleAnalytics />
          <ThemeProvider initialThemeSettings={initialThemeSettings}>
            <QueryProvider>
              <LanguageProvider>
                <MotionProvider>
                  <UiContextGate fallback={<ThemeBootFallback />}>
                    <SkipLink />
                    <SocialRealtimeClient />
                    <AppearancePreviewBridge />
                    <AppShell devmindsProducts={devmindsProducts}>{children}</AppShell>
                    <AppToaster />
                  </UiContextGate>
                </MotionProvider>
              </LanguageProvider>
            </QueryProvider>
          </ThemeProvider>
        </NavigationProgress>
      </body>
    </html>
  );
}

"use client";

import { ComponentRadiusSync } from "@/components/layout/component-radius-sync";
import { PropsWithChildren, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@/lib/use-auth";
import { usePrefetchOnIdle } from "@/lib/use-prefetch-on-idle";
import { useUIStore } from "@/store/ui.store";
import { usePathname, useRouter } from "next/navigation";
import { AdminShell } from "@/components/layout/admin-shell";
import { Topbar } from "@/components/layout/topbar";
import BottomNavigation from "@/components/ui/organisms/BottomNavigation";
import { PageTransition } from "@/components/ui/atoms/page-transition";
import Loading from "@/components/ui/molecules/loading";
import { useAppStore } from "@/store/app.store";
import SiteFooter from "@/components/layout/site-footer";
import { AnimatedBg } from "@/components/ui/atoms/animated-bg";
import { MobileQuickBar } from "@/components/ui/organisms/MobileQuickBar";
import { Partners } from "@/components/ui/organisms/partners";
import { AdPlaceholder } from "@/components/ads/home-page-ad-placeholder";
import { useRealtimeSocial } from "../../hooks/useRealtimeSocial";
import { useLanguage } from "@/components/providers/language-provider";
import type { DevmindsProduct } from "@/lib/devminds-products";

// Below-fold heavy components — lazy loaded so they don't block initial render
const HomePromoBanner = dynamic(
  () => import("@/components/ui/organisms/home-promo-banner"),
  { ssr: false }
);

const PUBLIC_PATH_PREFIXES = [
  "/blog",
  "/blogs",
  "/listings",
  "/about",
  "/contact",
  "/sign-in",
  "/sign-up",
];

// Stable constant — defined outside the component so its reference never changes
const PREFETCH_PATHS = ["/listings/create", "/my-listings", "/profile", "/pendings", "/about"];

interface AppShellProps extends PropsWithChildren {
  /** Footer product family, loaded on the server. */
  devmindsProducts: readonly DevmindsProduct[];
}

export function AppShell({ children, devmindsProducts }: Readonly<AppShellProps>) {
  const { isAdmin, user, loading, token } = useAuth();
  useRealtimeSocial(token ?? undefined);
  const appReady = useAppStore((s) => s.appReady);
  const hideChromeGlobal = useAppStore((s) => s.hideChrome);
  const pathname = usePathname();
  const router = useRouter();
  const density = useUIStore((s) => s.density);
  const { isRtl } = useLanguage();
  const direction = isRtl ? "rtl" : "ltr";

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.density = density;
    }
  }, [density]);

  usePrefetchOnIdle(PREFETCH_PATHS, true);

  const isPublicRoute = useMemo(() => {
    if (!pathname) return true;
    if (pathname === "/") return true;
    return PUBLIC_PATH_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }, [pathname]);

  const hideChrome =
    pathname &&
    [
      "/sign-in",
      "/sign-up",
      "/reset-password",
      "/forgot-password",
      "/verify-email",
    ].includes(pathname);

  const shouldRedirectAdmin =
    !loading && !!pathname && pathname.startsWith("/admin") && !isAdmin;
  const shouldRedirectAuth =
    !loading && !hideChrome && !user && !isPublicRoute;
  const shouldRedirectRoot = !loading && pathname === "/";
  const redirecting =
    shouldRedirectAdmin || shouldRedirectAuth || shouldRedirectRoot;

  useEffect(() => {
    if (loading) return;
    if (hideChrome) return;
    try {
      if (pathname && pathname.startsWith("/admin") && !isAdmin) {
        router.replace("/listings");
        return;
      }
    } catch { }
    if (!user && !isPublicRoute) {
      router.replace("/sign-in");
    }
  }, [loading, hideChrome, user, isPublicRoute, router, pathname, isAdmin]);

  useEffect(() => {
    if (pathname === "/") {
      if (loading) return;
      const timeoutId = window.setTimeout(() => {
        const isBlogHost = window.location.host.toLowerCase().includes("blog.");
        if (isBlogHost) {
          router.replace("/blog");
          return;
        }
        if (user) {
          router.replace(isAdmin ? "/admin" : "/listings");
          return;
        }
        router.replace("/listings");
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }
  }, [pathname, loading, user, isAdmin, router]);

  /* ----------  FULL-SCREEN LOADER (auth check only) ---------- */
  if (loading || redirecting)
    return (
      <div
        className="fixed inset-0 grid place-items-center overflow-hidden bg-background"
        aria-busy="true"
        aria-live="polite"
      >
        <Loading size={24} />
      </div>
    );

  /* ----------  AUTH PAGES  ---------- */
  if (hideChrome || hideChromeGlobal) {
    return (
      <main id="main-content" className="flex-1" dir={direction}>
        <PageTransition>{children}</PageTransition>
      </main>
    );
  }

  /* ----------  ADMIN LAYOUT  ---------- */
  if (isAdmin) {
    return (
      <AdminShell>
        <ComponentRadiusSync />
        <PageTransition>{children}</PageTransition>
      </AdminShell>
    );
  }

  /* ----------  NORMAL USER LAYOUT  ---------- */
  return (
    <div className="relative isolate flex min-h-screen flex-col">
      <AnimatedBg />
      <ComponentRadiusSync />
      <div className="relative z-[500] hidden md:block">
        <Topbar />
      </div>
      <main
        id="main-content"
        className="relative z-10 flex-1 overflow-x-clip container-padded py-[var(--space-page-y)] max-md:pt-16"
        dir={direction}
      >
        <PageTransition>{children}</PageTransition>
      </main>

      <div className="relative z-10 overflow-x-clip">
        {appReady ? <HomePromoBanner /> : null}
        <Partners />
        <div className="container-padded py-[var(--space-section)]">
          <AdPlaceholder index={2} />
        </div>
        <SiteFooter products={devmindsProducts} />
      </div>
      <BottomNavigation />
      <MobileQuickBar />
    </div>
  );
}

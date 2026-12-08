"use client";

import * as React from "react";
import { Drawer } from "vaul";
import { AnimatePresence, motion } from "@repo/hooks/motion";
import { TbGridDots, TbWorld, TbSearch, TbExternalLink } from "react-icons/tb";
import { cn } from "../lib/cn";
import { useIsMobile } from "@repo/hooks";
import { NavMain } from "../molecules/nav-main";
import type { SidebarNavGroup } from "./app-sidebar";
import { useSidebarOptional } from "../atoms/shadcn/sidebar";
import { useLanguage } from "@/components/providers/language-provider";
import { duration, ease } from "@/lib/motion";

/** Height of the always-visible toolbar strip (drag handle + 40px pills). */
const TOOLBAR_SNAP = "64px";
/** Expanded snap point (fraction of viewport height). */
const EXPANDED_SNAP = 0.72;
const PANEL_ID = "mobile-nav-drawer-panel";

type ExpandedPanel = "menu" | "language";

export interface MobileNavDrawerProps {
  /** Sidebar groups rendered as the drawer menu (same items as the desktop sidebar). */
  navGroups?: SidebarNavGroup[];
  /** Admin home url (Quick links). */
  homeUrl?: string;
  /** Public marketplace url (Quick links). */
  customerPortalUrl?: string;
  /** Language switcher widget, shown in its own panel. */
  languageSwitcherSlot?: React.ReactNode;
  /** Additional content appended to the menu panel. */
  children?: React.ReactNode;
  /** Layout direction of the sheet (it renders in a portal, outside the page's dir). */
  direction?: "ltr" | "rtl";
  /** Called when the user taps Search in the toolbar. */
  onSearchOpen?: () => void;
  /** Optional overrides for section labels. */
  labels?: {
    quickLinks?: string;
    language?: string;
    more?: string;
  };
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Drag affordance; animates with transform only. */
function DragBar({ isExpanded }: Readonly<{ isExpanded: boolean }>) {
  return (
    <div className="flex items-center justify-center py-1.5">
      <motion.div
        animate={{ scaleX: isExpanded ? 0.66 : 1, opacity: isExpanded ? 0.5 : 0.8 }}
        transition={{ duration: duration.base, ease: ease.inOut }}
        className="h-1.5 w-12 rounded-(--radius-chip) bg-border"
      />
    </div>
  );
}

type ToolbarPillProps = Readonly<{
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  /** Set for pills that open the panel (Menu, Language). */
  expanded?: boolean;
}>;

function ToolbarPill({ icon, label, onClick, active = false, disabled, expanded }: ToolbarPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-expanded={expanded}
      aria-controls={expanded === undefined ? undefined : PANEL_ID}
      className={cn(
        "inline-flex min-h-10 max-w-full items-center gap-2 whitespace-nowrap rounded-(--radius-button) px-4 app-text-label font-medium ring-1",
        "transition-[background-color,color,box-shadow,transform] duration-200 active:scale-95 motion-reduce:active:scale-100",
        "disabled:pointer-events-none disabled:opacity-50",
        FOCUS_RING,
        active
          ? "bg-primary text-primary-foreground shadow-md ring-primary/40"
          : "bg-muted/70 text-foreground ring-border/60 hover:bg-accent hover:text-accent-foreground",
      )}
    >
      <span className="flex shrink-0 items-center justify-center app-icon-sm [&_svg]:size-full" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

type QuickLinkCardProps = Readonly<{
  title: string;
  href: string;
  description: string;
  icon: React.ReactNode;
  external?: boolean;
  onNavigate?: () => void;
}>;

function QuickLinkCard({ title, href, description, icon, external, onNavigate }: QuickLinkCardProps) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={() => onNavigate?.()}
      className={cn(
        "group flex min-h-14 min-w-0 items-center gap-3 rounded-(--radius-card) bg-background/80 px-3.5 py-2.5 ring-1 ring-border/60",
        "transition-[box-shadow,color] duration-200 hover:shadow-lg hover:ring-primary/45",
        FOCUS_RING,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-(--radius-control) bg-primary/10 text-primary ring-1 ring-primary/20" aria-hidden>
        <span className="flex items-center justify-center app-icon-sm [&_svg]:size-full">{icon}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate app-text-label font-semibold">{title}</span>
        <span className="block truncate app-text-caption text-muted-foreground">{description}</span>
      </span>
      {external ? <TbExternalLink className="app-icon-sm shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden /> : null}
    </a>
  );
}

function DrawerSectionLabel({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <h3 className="mb-2.5 px-1 app-text-caption font-semibold uppercase tracking-[0.18em] text-muted-foreground">
      {children}
    </h3>
  );
}

/**
 * Persistent bottom sheet for the admin chrome on phones: a toolbar (Menu,
 * Language, Search) that expands into the sidebar menu or the language panel.
 */
export function MobileNavDrawer({
  navGroups,
  homeUrl = "/admin",
  customerPortalUrl = "/listings",
  languageSwitcherSlot,
  children,
  direction = "ltr",
  onSearchOpen,
  labels = {},
}: Readonly<MobileNavDrawerProps>) {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const sidebar = useSidebarOptional();
  const [activeSnap, setActiveSnap] = React.useState<number | string | null>(TOOLBAR_SNAP);
  const [expandedPanel, setExpandedPanel] = React.useState<ExpandedPanel>("menu");
  const isSuppressedBySidebar = Boolean(sidebar?.openMobile);
  const isExpanded = activeSnap !== null && activeSnap !== TOOLBAR_SNAP;
  const menuOpen = isExpanded && expandedPanel === "menu";
  const languageOpen = isExpanded && expandedPanel === "language";

  const collapseToToolbar = React.useCallback(() => {
    setActiveSnap(TOOLBAR_SNAP);
    setExpandedPanel("menu");
  }, []);

  // When the sidebar sheet opens, the drawer unmounts; reset it so it comes back collapsed.
  React.useEffect(() => {
    if (isSuppressedBySidebar) collapseToToolbar();
  }, [isSuppressedBySidebar, collapseToToolbar]);

  const togglePanel = (panel: ExpandedPanel) => {
    if (isExpanded && expandedPanel === panel) {
      collapseToToolbar();
      return;
    }
    setExpandedPanel(panel);
    setActiveSnap(EXPANDED_SNAP);
  };

  const handleSearch = () => {
    onSearchOpen?.();
    collapseToToolbar();
  };

  if (!isMobile || isSuppressedBySidebar) return null;

  const hasGroups = Boolean(navGroups && navGroups.length > 0);

  return (
    <Drawer.Root
      open
      dismissible={false}
      snapPoints={[TOOLBAR_SNAP, EXPANDED_SNAP]}
      activeSnapPoint={activeSnap}
      setActiveSnapPoint={setActiveSnap}
      // Keep Vaul in a stable mode; toggling `modal` at runtime breaks hook order in some versions.
      modal={false}
    >
      <Drawer.Portal>
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={collapseToToolbar}
              aria-hidden
              className="fixed inset-0 z-[80] bg-foreground/50 backdrop-blur-[3px]"
            />
          )}
        </AnimatePresence>

        <Drawer.Content
          dir={direction}
          className={cn(
            "group/drawer-content fixed inset-x-0 bottom-0 z-[90] flex flex-col overflow-hidden",
            "rounded-t-(--radius-dialog) border-t border-border/50 bg-background/95 shadow-2xl backdrop-blur-2xl",
          )}
          // Vaul's snap-point maths assumes a viewport-height sheet.
          style={{ height: "100svh" }}
        >
          <Drawer.Title className="sr-only">{t("mobileNavigation")}</Drawer.Title>
          <Drawer.Description className="sr-only">{t("mobileNavigationHint")}</Drawer.Description>

          <div className="relative">
            <div data-vaul-drawer-handle className="cursor-grab select-none active:cursor-grabbing">
              <DragBar isExpanded={isExpanded} />
            </div>
            <div className="flex w-full flex-nowrap items-center justify-center gap-x-2 px-4 pb-2">
              <ToolbarPill
                icon={<TbGridDots />}
                label={t("menu")}
                onClick={() => togglePanel("menu")}
                active={menuOpen}
                expanded={menuOpen}
              />
              <ToolbarPill
                icon={<TbWorld />}
                label={labels.language ?? t("language")}
                onClick={() => togglePanel("language")}
                disabled={!languageSwitcherSlot}
                active={languageOpen}
                expanded={languageOpen}
              />
              <ToolbarPill icon={<TbSearch />} label={t("search")} onClick={handleSearch} disabled={!onSearchOpen} />
            </div>
          </div>

          <AnimatePresence>
            {isExpanded && (
              <motion.div
                key="expanded-content"
                id={PANEL_ID}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.05, duration: duration.fast } }}
                exit={{ opacity: 0 }}
                className="flex-1 overflow-y-auto overscroll-contain px-4 pb-20 pt-1 text-start"
              >
                {languageOpen && languageSwitcherSlot && (
                  <section className="mb-5" aria-label={labels.language ?? t("language")}>
                    <DrawerSectionLabel>{labels.language ?? t("language")}</DrawerSectionLabel>
                    <div className="rounded-(--radius-card) border border-border/60 bg-background/70 p-3">
                      <p className="mb-3 app-text-caption text-muted-foreground">{t("chooseInterfaceLanguage")}</p>
                      <div className="rounded-(--radius-control) bg-muted/30 p-2 ring-1 ring-border/40">{languageSwitcherSlot}</div>
                    </div>
                  </section>
                )}

                {menuOpen && (
                  <>
                    <section className="mb-5" aria-label={labels.quickLinks ?? t("quickLinks")}>
                      <DrawerSectionLabel>{labels.quickLinks ?? t("quickLinks")}</DrawerSectionLabel>
                      <div className="grid gap-2 rounded-(--radius-card) border border-border/60 bg-muted/25 p-3 sm:grid-cols-2">
                        <QuickLinkCard
                          title={t("adminHome")}
                          href={homeUrl}
                          description={t("adminHomeHint")}
                          icon={<TbGridDots />}
                          onNavigate={collapseToToolbar}
                        />
                        <QuickLinkCard
                          title={t("customerPortal")}
                          href={customerPortalUrl}
                          description={t("customerPortalHint")}
                          icon={<TbExternalLink />}
                          external
                          onNavigate={collapseToToolbar}
                        />
                      </div>
                    </section>

                    {hasGroups && (
                      <section className="mb-5" aria-label={t("menu")}>
                        <DrawerSectionLabel>{t("menu")}</DrawerSectionLabel>
                        <div className="flex flex-col gap-2 rounded-(--radius-card) border border-border/60 bg-background/50 p-2">
                          {navGroups?.map((group) => (
                            <NavMain key={group.label} label={group.label} items={group.items} direction={direction} forceExpanded />
                          ))}
                        </div>
                      </section>
                    )}

                    {children && (
                      <section className="mb-5" aria-label={labels.more ?? t("menu")}>
                        {labels.more && <DrawerSectionLabel>{labels.more}</DrawerSectionLabel>}
                        {children}
                      </section>
                    )}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

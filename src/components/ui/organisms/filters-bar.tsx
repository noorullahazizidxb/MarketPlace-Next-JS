"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { swap, tapPress } from "@/lib/motion";
import {
  Box,
  Check,
  Home,
  Layers3,
  RotateCcw,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { categoryIcon } from "@/lib/category-icons";
import { useApiGet } from "@/lib/api-hooks";
import { cn } from "@/lib/cn";
import { chipClass } from "@/components/ui/atoms/chip-styles";
import { BottomSheet } from "@/components/ui/organisms/bottom-sheet";
import { Button } from "@/components/ui/molecules/button";

type Category = {
  id: number;
  name: string;
  slug: string;
  listings?: unknown[];
  _count?: { listings?: number };
  _counts?: { listings?: number };
};

function categoryCount(category: Category) {
  return (
    category._count?.listings ??
    category._counts?.listings ??
    category.listings?.length ??
    0
  );
}

function setParam(params: URLSearchParams, key: string, value?: string | null) {
  const p = new URLSearchParams(params.toString());
  if (value && value.length > 0) p.set(key, value);
  else p.delete(key);
  return p;
}

type ChipIcon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

const GLYPH_CLASS = "absolute inset-0 grid place-items-center";

/** Leading chip icon that swaps to a check mark when the chip is active. */
function ChipGlyph({ active, Icon }: Readonly<{ active: boolean; Icon?: ChipIcon }>) {
  if (!active && !Icon) return null;
  let glyph: React.ReactNode = null;
  if (active) {
    glyph = (
      <motion.span key="check" variants={swap} initial="hidden" animate="visible" exit="exit" className={GLYPH_CLASS}>
        <Check className="size-3.5" />
      </motion.span>
    );
  } else if (Icon) {
    glyph = (
      <motion.span key="icon" variants={swap} initial="hidden" animate="visible" exit="exit" className={GLYPH_CLASS}>
        <Icon className="size-3.5 text-muted-foreground" />
      </motion.span>
    );
  }
  return (
    <span className="relative grid size-3.5 shrink-0 place-items-center" aria-hidden>
      <AnimatePresence initial={false} mode="popLayout">
        {glyph}
      </AnimatePresence>
    </span>
  );
}

function Chip({
  label,
  active,
  onClick,
  id,
  Icon,
  count,
}: Readonly<{
  label: string;
  active: boolean;
  onClick: () => void;
  id: string;
  Icon?: ChipIcon;
  count?: number;
}>) {
  return (
    <motion.button
      type="button"
      id={id}
      aria-pressed={active}
      whileTap={tapPress}
      onClick={onClick}
      className={chipClass({ active })}
    >
      {active && (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-overlay-light/30 to-transparent" />
      )}
      <ChipGlyph active={active} Icon={Icon} />
      <span>{label}</span>
      {typeof count === "number" && count > 0 && (
        <span
          className={cn(
            "rounded-(--radius-chip) px-1.5 py-0.5 app-text-micro font-semibold tabular-nums",
            active ? "bg-background/18 text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {count}
        </span>
      )}
    </motion.button>
  );
}

const LISTING_TYPES = [
  { value: "", labelKey: "all", suffix: "all", Icon: Layers3 },
  { value: "RENT", labelKey: "rent", suffix: "rent", Icon: Home },
  { value: "SALE", labelKey: "sale", suffix: "sale", Icon: Tag },
] as const;

function TypeChips({ idPrefix, value, onSelect }: Readonly<{ idPrefix: string; value: string; onSelect: (next: string) => void }>) {
  const { t } = useLanguage();
  return (
    <>
      {LISTING_TYPES.map((item) => (
        <Chip
          key={item.suffix}
          label={t(item.labelKey)}
          active={value === item.value}
          onClick={() => onSelect(item.value)}
          id={`${idPrefix}-${item.suffix}`}
          Icon={item.Icon}
        />
      ))}
    </>
  );
}

function CategoryChips({
  idPrefix,
  allIcon,
  categories,
  value,
  onSelect,
}: Readonly<{
  idPrefix: string;
  allIcon: ChipIcon;
  categories: Category[];
  value: string;
  onSelect: (next: string) => void;
}>) {
  const { t } = useLanguage();
  return (
    <>
      <Chip label={t("all")} active={value === ""} onClick={() => onSelect("")} id={`${idPrefix}-all`} Icon={allIcon} />
      {categories.map((category) => (
        <Chip
          key={category.id}
          label={category.name}
          count={categoryCount(category)}
          active={value === String(category.id)}
          onClick={() => onSelect(String(category.id))}
          id={`${idPrefix}-${category.id}`}
          Icon={categoryIcon(category.slug || category.name)}
        />
      ))}
    </>
  );
}

export function FiltersBar() {
  const { t } = useLanguage();
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const type = search.get("type") || "";
  const categoryId = search.get("categoryId") || "";

  const { data: categories } = useApiGet<Category[] | Category>(
    ["categories"],
    "/categories"
  );
  const cats: Category[] = Array.isArray(categories)
    ? categories
    : categories
      ? [categories]
      : [];

  const onType = (next: string) => {
    const q = setParam(search, "type", next === type ? null : next);
    q.delete("page");
    q.delete("id");
    router.push(`${pathname}?${q.toString()}`);
  };
  const onCategory = (id: string) => {
    const isSame = id === categoryId;
    const q = setParam(search, "categoryId", isSame ? null : id);
    q.delete("page");
    q.delete("id");
    router.push(`${pathname}?${q.toString()}`);
  };

  const activeCount = (type ? 1 : 0) + (categoryId ? 1 : 0);
  const clearFilters = () => {
    const q = new URLSearchParams(search.toString());
    q.delete("type");
    q.delete("categoryId");
    q.delete("page");
    q.delete("id");
    router.push(q.size ? `${pathname}?${q.toString()}` : pathname);
  };

  return (
    <>
      {/* Mobile trigger */}
      <div className="flex items-center justify-between gap-[var(--space-gap)] sm:hidden">
        <Button
          type="button"
          variant="primary"
          LeftIcon={SlidersHorizontal}
          onClick={() => setOpen(true)}
          className="relative min-h-[var(--ctrl-h)] h-[var(--ctrl-h)] px-4"
        >
          <span className="app-text-label font-semibold">
            {t("filters")}
          </span>
          {activeCount > 0 && (
            <span className="size-5 rounded-full bg-background/20 app-text-caption font-bold flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </Button>
        <span className="app-text-caption text-muted-foreground">
          {activeCount > 0
            ? `${activeCount} ${t("filtersActive")}`
            : `${cats.length} ${t("categoryLabel")}`}
        </span>
      </div>

      {/* Desktop pill chips */}
      <div className="hidden space-y-4 sm:block">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 app-text-caption font-semibold uppercase tracking-[0.12em] text-primary">
              <Layers3 className="size-3.5" /> {t("categoryLabel")}
            </div>
            <p className="mt-1 app-text-body text-muted-foreground">
              {t("filtersHint")}
            </p>
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 app-text-label font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3.5" aria-hidden /> {t("clearFilters")}
            </button>
          )}
        </div>

        <fieldset aria-label={t("typeLabel")} className="flex items-center gap-2 overflow-x-auto p-1 no-scrollbar">
          <span className="me-1 shrink-0 app-text-micro font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("typeLabel")}
          </span>
          <TypeChips idPrefix="type" value={type} onSelect={onType} />
        </fieldset>

        <fieldset aria-label={t("categoryLabel")} className="flex items-center gap-2 overflow-x-auto p-1 no-scrollbar">
          <CategoryChips idPrefix="category" allIcon={Layers3} categories={cats} value={categoryId} onSelect={onCategory} />
        </fieldset>
      </div>

      {/* Bottom sheet for mobile */}
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title={t("filters")}
      >
        <div className="p-[var(--space-card)] space-y-[var(--space-section)]">
          <div>
            <p id="m-filter-type" className="app-text-label font-semibold text-muted-foreground mb-3">
              {t("typeLabel")}
            </p>
            <fieldset aria-labelledby="m-filter-type" className="flex flex-wrap gap-[var(--space-gap)]">
              <TypeChips idPrefix="m-type" value={type} onSelect={onType} />
            </fieldset>
          </div>
          <div>
            <p id="m-filter-category" className="app-text-label font-semibold text-muted-foreground mb-3">
              {t("categoryLabel")}
            </p>
            <fieldset aria-labelledby="m-filter-category" className="flex flex-wrap gap-[var(--space-gap)] max-h-60 overflow-y-auto p-1">
              <CategoryChips idPrefix="m-cat" allIcon={Box} categories={cats} value={categoryId} onSelect={onCategory} />
            </fieldset>
          </div>
          <div className="sticky bottom-0 flex items-center gap-2 border-t border-border bg-card/95 pt-3 backdrop-blur">
            {activeCount > 0 && (
              <Button variant="secondary" size="sm" onClick={clearFilters} className="flex-1">
                {t("clearFilters")}
              </Button>
            )}
            <Button variant="accent" size="sm" onClick={() => setOpen(false)} className="flex-1">
              {t("showResults")}
            </Button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}

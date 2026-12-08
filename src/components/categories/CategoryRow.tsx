"use client";
import React, { useId, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Trash2 } from "lucide-react";
import Image from "next/image";
import type { CategoryTreeNode } from "./types";
import { cn } from "@/lib/cn";
import { useUpdateCategory, useDeleteCategory } from "./useCategoryData";
import { Button } from "@/components/ui/molecules/button";
import { Switch } from "@/components/ui/atoms/shadcn/switch";
import { Badge } from "@/components/ui/atoms/shadcn/badge";
import { ConfirmDialog } from "@/components/ui/organisms/confirm-dialog";
import { useLanguage } from "@/components/providers/language-provider";
import { asset } from "@/lib/assets";
import { duration, ease } from "@/lib/motion";
import { categoryIndentClass } from "@/lib/category-tree";
import { formatMessage } from "@/lib/i18n";

interface CategoryRowProps {
  node: CategoryTreeNode;
  onChanged: () => void;
  depth: number;
}

export const CategoryRow: React.FC<Readonly<CategoryRowProps>> = ({
  node,
  onChanged,
  depth,
}) => {
  const { t } = useLanguage();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const update = useUpdateCategory(node.id, onChanged);
  const del = useDeleteCategory(node.id, onChanged);
  const childCount = node.children?.length ?? 0;
  const listingCount = node.listings?.length ?? 0;

  return (
    <div className="divide-y divide-border/60 rounded-(--radius-card) border border-border/70 bg-card/80 backdrop-blur">
      <div className="flex items-center gap-3 p-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={formatMessage(t("expandCategory"), { name: node.name })}
          onClick={() => setOpen((value) => !value)}
          className="size-10 shrink-0 border border-border/70 p-2"
        >
          <ChevronRight
            className={cn(
              "size-4 transition-transform duration-200 motion-reduce:transition-none rtl:-scale-x-100",
              open && "rotate-90 rtl:-rotate-90",
            )}
            aria-hidden
          />
        </Button>
        <div className={cn("min-w-0 flex-1", categoryIndentClass(depth))}>
          <div className="flex items-center gap-2">
            <span className="truncate app-text-body font-medium">{node.name}</span>
            {!node.isActive && (
              <Badge variant="warning" className="normal-case tracking-normal">
                {t("inactive")}
              </Badge>
            )}
          </div>
          <p className="app-text-micro text-muted-foreground" dir="ltr">/{node.slug}</p>
        </div>
        <div className="hidden items-center gap-4 app-text-micro text-muted-foreground md:flex">
          <span>{formatMessage(t("subCategoriesCount"), { n: childCount })}</span>
          <span>{formatMessage(t("categoryListingsCount"), { n: listingCount })}</span>
        </div>
        <div className="flex items-center gap-1">
          <Switch
            checked={node.isActive}
            onCheckedChange={(value: boolean) => update.submit({ isActive: value })}
            aria-label={formatMessage(t("toggleCategoryActive"), { name: node.name })}
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={formatMessage(t("deleteCategory"), { name: node.name })}
            onClick={() => setConfirmOpen(true)}
            className="size-10 p-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="danger"
        title={t("deleteCategoryTitle")}
        description={formatMessage(t("deleteCategoryBody"), { name: node.name })}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        loading={del.isPending}
        onConfirm={async () => {
          await del.remove();
          setConfirmOpen(false);
        }}
      />
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="space-y-6 bg-muted/25 p-4">
              {listingCount > 0 && (
                <section className="space-y-3" aria-label={t("listings")}>
                  <p className="app-text-micro font-semibold uppercase tracking-wide">
                    {formatMessage(t("categoryListingsCount"), { n: listingCount })}
                  </p>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {node.listings?.slice(0, 6).map((listing) => (
                      <li
                        key={listing.id}
                        className="space-y-2 rounded-(--radius-card) border border-border/70 bg-card/70 p-3"
                      >
                        <div className="flex items-start gap-2">
                          <div className="flex -space-x-2 rtl:space-x-reverse">
                            {listing.images?.slice(0, 2).map((image) => (
                              <div key={image.id} className="size-10 overflow-hidden rounded-(--radius-control) border border-border/70">
                                <Image
                                  src={asset(image.url)}
                                  alt={image.alt || listing.title}
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate app-text-caption font-medium">{listing.title}</p>
                            <p className="app-text-micro text-muted-foreground">
                              {listing.status || "—"}
                              {listing.price == null ? null : <span> · ${listing.price}</span>}
                            </p>
                          </div>
                        </div>
                        {listing.representatives && listing.representatives.length > 0 && (
                          <p className="app-text-micro text-muted-foreground">
                            {t("categoryRepresentatives")}:{" "}
                            {listing.representatives
                              .map((rep) => rep.representative?.fullName)
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {childCount > 0 && (
                <section className="space-y-3" aria-label={t("subCategories")}>
                  <p className="app-text-micro font-semibold uppercase tracking-wide">
                    {t("subCategories")} ({childCount})
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {node.children?.map((child) => (
                      <li
                        key={child.id}
                        className="inline-flex items-center gap-2 rounded-(--radius-chip) border border-border/70 bg-card/60 px-3 py-1.5"
                      >
                        <span className="app-text-caption font-medium">{child.name}</span>
                        <span className="app-text-micro text-muted-foreground" dir="ltr">/{child.slug}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

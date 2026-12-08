"use client";
import React, { useState, useMemo } from "react";
import { useCategories } from "./useCategoryData";
import { CategoryRow } from "./CategoryRow";
import { TextInputField } from "@/components/ui/atoms/shadcn/TextInputField";
import { Button } from "@/components/ui/molecules/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStatusRow,
} from "@/components/ui/atoms/shadcn/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/atoms/shadcn/dialog";
import { Plus, RotateCcw, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { duration, ease } from "@/lib/motion";
import { useLanguage } from "@/components/providers/language-provider";
import { CategoryCreateWizard } from "./CategoryCreateWizard";

interface Props {
  onChanged?: () => void;
}

export const CategoriesTable: React.FC<Readonly<Props>> = ({ onChanged }) => {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const { flat, isLoading, error, reload } = useCategories();
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return flat;
    return flat.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q),
    );
  }, [flat, query]);

  const refresh = () => {
    reload();
    onChanged?.();
  };

  const showError = !isLoading && Boolean(error);
  const showEmpty = !isLoading && !error && filtered.length === 0;
  const emptyMessage = query.trim() ? t("noCategoriesMatch") : t("noCategoriesYet");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:w-64">
          <TextInputField
            label={t("searchCategories")}
            value={query}
            onChange={setQuery}
            icon={<Search className="size-4" aria-hidden />}
          />
        </div>
        <Dialog open={openCreate} onOpenChange={setOpenCreate}>
          <DialogTrigger asChild>
            <Button size="md" LeftIcon={Plus}>
              {t("newCategory")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl md:w-[min(92vw,36rem)] lg:w-[min(92vw,36rem)] xl:w-[min(92vw,36rem)]">
            <DialogHeader>
              <DialogTitle>{t("createCategory")}</DialogTitle>
            </DialogHeader>
            <CategoryCreateWizard
              onCreated={refresh}
              onClose={() => setOpenCreate(false)}
            />
          </DialogContent>
        </Dialog>
      </div>
      <Table label={t("categories")} containerClassName="border-0 bg-transparent">
        <TableHeader className="bg-transparent backdrop-blur-none">
          <TableRow className="hover:bg-transparent">
            <TableHead>{t("categories")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <TableStatusRow colSpan={1} status="loading" rows={4}>
              {t("loadingCategories")}
            </TableStatusRow>
          )}
          {showError && (
            <TableStatusRow colSpan={1} status="error">
              <span className="flex flex-col items-center gap-3">
                {t("categoriesLoadError")}
                <Button variant="outline" size="sm" LeftIcon={RotateCcw} onClick={() => reload()}>
                  {t("tryAgain")}
                </Button>
              </span>
            </TableStatusRow>
          )}
          {showEmpty && (
            <TableStatusRow colSpan={1} status="empty">
              {emptyMessage}
            </TableStatusRow>
          )}
          <AnimatePresence initial={false}>
            {filtered.map((node) => (
              <TableRow key={node.id} className="border-0 hover:bg-transparent">
                <TableCell className="whitespace-normal p-0 pb-4">
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: duration.base, ease: ease.out }}
                  >
                    <CategoryRow
                      node={node}
                      depth={node.depth}
                      onChanged={refresh}
                    />
                  </motion.div>
                </TableCell>
              </TableRow>
            ))}
          </AnimatePresence>
        </TableBody>
      </Table>
    </div>
  );
};

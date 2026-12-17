"use client";

import { LayoutGrid, Map as MapIcon } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/atoms/shadcn/toggle-group";
import { useLanguage } from "@/components/providers/language-provider";
import type { ListingsView } from "@/lib/listings-view";

/** Segmented List/Map switch (Radix toggle group: arrow keys move, Space/Enter select). */
export function ListingsViewToggle({
  view,
  onChange,
}: Readonly<{ view: ListingsView; onChange: (view: ListingsView) => void }>) {
  const { t } = useLanguage();
  return (
    <ToggleGroup
      type="single"
      value={view}
      // Radix sends "" when the active item is pressed again; keep the current view.
      onValueChange={(next) => {
        if (next === "list" || next === "map") onChange(next);
      }}
      aria-label={t("listingsView")}
      className="shrink-0"
    >
      <ToggleGroupItem value="list" className="min-h-10 gap-1.5 px-3 app-text-label">
        <LayoutGrid className="app-icon-sm" aria-hidden />
        {t("listingsViewList")}
      </ToggleGroupItem>
      <ToggleGroupItem value="map" className="min-h-10 gap-1.5 px-3 app-text-label">
        <MapIcon className="app-icon-sm" aria-hidden />
        {t("listingsViewMap")}
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

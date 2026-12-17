import { MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/atoms/shadcn/skeleton";
import { cn } from "@/lib/cn";

/**
 * Fixed responsive heights shared by every map and its skeleton, so a map
 * swapping in for its placeholder never shifts the page.
 */
export const MAP_HEIGHT = {
  picker: "h-72 sm:h-80",
  detail: "h-64 sm:h-80",
  browse: "h-96 lg:h-144",
} as const;

export type MapHeight = keyof typeof MAP_HEIGHT;

/** Placeholder while the map scrolls into view or its code loads. */
export function MapSkeleton({ height, label }: Readonly<{ height: MapHeight; label: string }>) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("relative grid w-full place-items-center overflow-hidden rounded-(--radius-card) border border-border", MAP_HEIGHT[height])}
    >
      <Skeleton className="absolute inset-0 rounded-none" />
      <MapPin className="relative app-icon-lg text-muted-foreground" aria-hidden />
    </div>
  );
}

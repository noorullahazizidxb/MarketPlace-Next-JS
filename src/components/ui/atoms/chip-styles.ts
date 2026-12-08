import { cn } from "@/lib/cn";

export type ChipSize = "sm" | "md";

const BASE =
  "relative inline-flex shrink-0 select-none items-center gap-1.5 overflow-hidden rounded-(--radius-chip) border font-medium " +
  "transition-[background-color,border-color,color,box-shadow] duration-200 motion-reduce:transition-none " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const SIZE: Record<ChipSize, string> = {
  /** 32px: dense strips (navbar categories); still above the 24px WCAG 2.2 target. */
  sm: "min-h-8 px-3 app-text-caption",
  /** 40px: primary filter chips. */
  md: "min-h-10 px-3.5 app-text-label",
};

const ACTIVE = "border-primary bg-primary text-primary-foreground shadow-sm";
const IDLE = "border-border/70 bg-card/70 text-foreground/85 backdrop-blur-sm hover:border-primary/40 hover:bg-card hover:text-foreground";

/**
 * One look for every category / filter chip (links and toggle buttons alike).
 * Corners follow --radius-chip, so the theme radius reaches chips too.
 */
export function chipClass({ active, size = "md", className }: Readonly<{ active: boolean; size?: ChipSize; className?: string }>): string {
  return cn(BASE, SIZE[size], active ? ACTIVE : IDLE, className);
}

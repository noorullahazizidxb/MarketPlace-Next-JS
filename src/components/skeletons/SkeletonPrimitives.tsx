"use client";
import React from "react";
import { cn } from "@/lib/cn";

export const shimmer =
  "relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] motion-reduce:before:animate-none before:bg-gradient-to-r before:from-transparent before:via-[var(--foreground)]/10 before:to-transparent border border-[var(--border)]/50";

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={cn(
        "rounded-xl bg-[var(--foreground)]/5 backdrop-blur-xl shadow-inner",
        shimmer,
        className
      )}
      style={style}
    />
  );
}

export function Block({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2 w-full">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "h-3 w-full",
            i === 0 && "h-4 w-2/3",
            i === lines - 1 && "w-1/3"
          )}
        />
      ))}
    </div>
  );
}

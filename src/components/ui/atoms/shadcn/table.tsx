"use client"

import * as React from "react"
import { cn } from "../../lib/cn"

/**
 * Table — uses global `[data-slot="table-*"]` rules in `src/app/globals.css`
 * (`--table-head-text`, `--table-cell-text`, … from `:root` + breakpoint overrides).
 * The container owns the `--radius-table` corner, scrolls horizontally on narrow
 * screens and is keyboard-focusable so the overflow is reachable without a mouse;
 * pass `label` to name that scroll region for screen readers.
 */

type TableProps = React.ComponentProps<"table"> & {
  /** Accessible name of the scroll region (e.g. "Categories"). */
  label?: string
  containerClassName?: string
}

function Table({ className, label, containerClassName, ...props }: Readonly<TableProps>) {
  return (
    <section
      data-slot="table-container"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "relative w-full min-w-0 overflow-auto rounded-(--radius-table) border border-border/70 bg-card",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        containerClassName
      )}
    >
      <table
        data-slot="table"
        className={cn(
          "w-full min-w-0 caption-bottom",
          className
        )}
        {...props}
      />
    </section>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("sticky top-0 z-10 bg-muted/80 backdrop-blur-sm [&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/50 border-t app-text-label [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "hover:bg-muted/50 border-b transition-colors duration-150",
        "data-[state=selected]:bg-muted data-[state=selected]:border-border",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        // height + padding handled by CSS vars; font-size too
        "text-muted-foreground text-start align-middle whitespace-nowrap",
        "[&:has([role=checkbox])]:pe-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        // padding handled by CSS vars; font-size too
        "align-middle whitespace-nowrap",
        "[&:has([role=checkbox])]:pe-0 [&>[role=checkbox]]:translate-y-[2px]",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-muted-foreground mt-4", className)}
      {...props}
    />
  )
}

type TableStatusRowProps = {
  /** Number of columns the message spans. */
  colSpan: number
  /** "loading" renders shimmering placeholder rows; the others render a message. */
  status: "loading" | "empty" | "error"
  children?: React.ReactNode
  /** Placeholder rows shown while loading. */
  rows?: number
}

/**
 * Loading, empty and error rows that keep the table's shape. The message is an
 * `<output>` so assistive tech announces it when the state changes.
 */
function TableStatusRow({ colSpan, status, children, rows = 3 }: Readonly<TableStatusRowProps>) {
  if (status === "loading") {
    return (
      <>
        {Array.from({ length: rows }, (_, index) => (
          <TableRow key={index} aria-hidden="true" className="hover:bg-transparent">
            <TableCell colSpan={colSpan}>
              <div className="h-4 w-full max-w-md animate-pulse rounded-(--radius-chip) bg-muted motion-reduce:animate-none" />
            </TableCell>
          </TableRow>
        ))}
        <tr className="sr-only">
          <td colSpan={colSpan}>
            <output aria-live="polite">{children}</output>
          </td>
        </tr>
      </>
    )
  }
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="whitespace-normal py-10 text-center">
        <output
          aria-live="polite"
          className={cn("app-text-body", status === "error" ? "text-destructive" : "text-muted-foreground")}
        >
          {children}
        </output>
      </TableCell>
    </TableRow>
  )
}

export {
  Table,
  TableStatusRow,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}

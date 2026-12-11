import { ChevronDown } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

interface NativeSelectProps {
  id?: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
  className?: string
  ariaLabel?: string
}

/**
 * shadcn-style select built on a native <select>.
 * `appearance-none` + a custom chevron removes the browser's own
 * dropdown-arrow segment (the stray right-edge border seen on hover
 * in Windows Chrome/Edge) so hover/focus states stay one clean outline.
 */
export function NativeSelect({ id, value, onChange, children, className, ariaLabel }: NativeSelectProps) {
  return (
    <div className="relative w-full">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={cn(
          "flex h-9 w-full appearance-none rounded-md border border-input bg-background px-3 py-1 pr-9 text-sm shadow-xs outline-none transition-colors hover:border-primary/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  )
}

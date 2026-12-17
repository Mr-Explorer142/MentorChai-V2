import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface FloatingCardProps {
  icon: LucideIcon
  iconTileClassName?: string
  title: string
  subtitle: string
  progressValue?: number
  progressLabel?: string
  progressClassName?: string
  className?: string
  children?: ReactNode
}

export function FloatingCard({
  icon: Icon,
  iconTileClassName,
  title,
  subtitle,
  progressValue,
  progressLabel,
  progressClassName,
  className,
  children,
}: FloatingCardProps) {
  return (
    <div
      className={cn(
        "w-full animate-float rounded-2xl border border-border bg-card p-3.5 shadow-lg sm:p-4",
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            iconTileClassName,
          )}
        >
          <Icon className="size-4.5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-card-foreground">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      {progressValue !== undefined ? (
        <Progress
          value={progressValue}
          aria-label={progressLabel ?? title}
          className={cn("mt-3 h-1.5", progressClassName)}
        />
      ) : null}

      {children}
    </div>
  )
}

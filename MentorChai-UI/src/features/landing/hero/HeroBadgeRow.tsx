import { Badge } from "@/components/ui/badge"

import { heroBadge } from "./hero.content"

export function HeroBadgeRow() {
  const Icon = heroBadge.icon

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Badge
        variant="secondary"
        className="border border-border px-3 py-1 text-sm font-medium text-secondary-foreground"
      >
        <Icon className="mr-1.5 size-4 text-primary" aria-hidden />
        {heroBadge.label}
      </Badge>
      <span className="size-2 animate-pulse-dot rounded-full bg-primary" aria-hidden />
      <span className="text-sm text-muted-foreground">{heroBadge.mutedLabel}</span>
    </div>
  )
}

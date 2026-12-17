import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

import type { AvatarStackItem } from "./hero.content"

interface AvatarStackProps {
  items: AvatarStackItem[]
  overflowLabel?: string
  avatarClassName?: string
  overflowClassName?: string
}

/** Overlapping avatar stack. Decorative — adjacent visible text carries the meaning. */
export function AvatarStack({ items, overflowLabel, avatarClassName, overflowClassName }: AvatarStackProps) {
  return (
    <AvatarGroup aria-hidden>
      {items.map((item) => (
        <Avatar key={item.initials} className={avatarClassName}>
          <AvatarFallback className={cn("font-semibold", item.fallbackClassName)}>
            {item.initials}
          </AvatarFallback>
        </Avatar>
      ))}
      {overflowLabel ? (
        <AvatarGroupCount
          className={cn(
            "bg-primary text-xs font-semibold text-primary-foreground",
            avatarClassName,
            overflowClassName,
          )}
        >
          {overflowLabel}
        </AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  )
}

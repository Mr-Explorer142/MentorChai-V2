import type { ReactNode } from "react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { getInitials } from "@/lib/utils"

interface ProfileHeaderProps {
  name: string
  avatarUrl?: string | null
  coverUrl?: string | null
  coverActions?: ReactNode
  fallbackClassName?: string
  avatarOverlay?: ReactNode
  badges?: ReactNode
  headline?: ReactNode
  meta?: ReactNode
  actions?: ReactNode
  footer?: ReactNode
}

/**
 * Shared identity header for own/public mentor & student profiles:
 * flat tinted cover band, avatar overlapping it, identity + meta, actions.
 * Token colors only — no gradients.
 */
export function ProfileHeader({
  name,
  avatarUrl,
  coverUrl,
  coverActions,
  fallbackClassName = "bg-primary text-primary-foreground",
  avatarOverlay,
  badges,
  headline,
  meta,
  actions,
  footer,
}: ProfileHeaderProps) {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-sm">
      {/* cover band: uploaded photo when set, flat texture otherwise */}
      <div
        className={`relative overflow-hidden border-b border-border bg-primary/10 ${
          coverUrl ? "h-40 sm:h-48 lg:h-56" : "h-24 sm:h-32"
        }`}
      >
        {coverUrl ? (
          <>
            <img
              src={coverUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-primary/10" aria-hidden />
          </>
        ) : (
          <div aria-hidden>
            <div className="hero-dot-grid absolute inset-y-0 right-0 hidden w-1/2 opacity-60 sm:block" />
            <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-secondary/40 sm:block" />
          </div>
        )}
        {coverActions ? (
          <div className="absolute right-3 top-3 z-10 flex gap-2 sm:right-4 sm:top-4">
            {coverActions}
          </div>
        ) : null}
      </div>

      <CardContent className="px-4 pb-6 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="relative -mt-12 shrink-0 sm:-mt-14">
            <Avatar className="size-24 ring-4 ring-card sm:size-28">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
              <AvatarFallback className={`text-3xl font-bold ${fallbackClassName}`}>
                {getInitials(name)}
              </AvatarFallback>
            </Avatar>
            {avatarOverlay}
          </div>

          <div className="min-w-0 flex-1 sm:pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-[1.7rem]">{name}</h1>
              {badges}
            </div>
            {headline}
            {meta}
          </div>

          {actions ? <div className="flex flex-wrap gap-2 sm:pb-1">{actions}</div> : null}
        </div>

        {footer}
      </CardContent>
    </Card>
  )
}

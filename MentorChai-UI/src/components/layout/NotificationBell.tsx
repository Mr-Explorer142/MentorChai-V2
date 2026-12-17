import { useQueryClient } from "@tanstack/react-query"
import { Bell, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import {
  markAllNotificationsRead,
  markNotificationRead,
  notificationsQueryKey,
  useNotifications,
} from "@/features/notifications/api"
import { SessionActions } from "@/features/sessions/SessionActions"
import { useMySessions } from "@/features/sessions/api"
import { subscribeToSessionEvents } from "@/lib/echo"
import { playNotificationSound } from "@/lib/sound"
import { cn, formatPrice } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { AppNotification, MentorshipSession } from "@/types/api"

/**
 * Live session snapshot for a notification: prefer the real session
 * from the sessions query (its status/payment drive the action
 * buttons); fall back to the notification payload if not loaded yet.
 *
 * Progression guard: an accept notification newer than a cached
 * `pending_approval` session, and any paid notification newer than a
 * cached unpaid session, override the cache — so Pay Now / Join
 * Session appear even before the sessions query catches up.
 */
function sessionForNotification(
  notification: AppNotification,
  sessions: MentorshipSession[] | undefined,
): MentorshipSession | null {
  const sessionId = notification.data.session_id
  if (!sessionId) {
    return null
  }
  const live = sessions?.find((s) => s.id === sessionId)
  if (live) {
    const payload = notification.data
    // A paid notification is newer than any cached unpaid session:
    // trust its payload so Pay Now disappears and Join Session shows
    // for both users even before the sessions query catches up.
    const paidOverride = payload.type === "session_paid" && payload.payment_status === "paid"
    const acceptedOverride =
      live.status === "pending_approval" &&
      payload.type === "session_accepted" &&
      Boolean(payload.status)
    if (paidOverride || acceptedOverride) {
      return {
        ...live,
        status: payload.status ?? live.status,
        payment_status: payload.payment_status ?? live.payment_status,
      }
    }
    return live
  }
  return {
    id: sessionId,
    title: notification.data.session_title ?? "Session",
    mentor_id: notification.data.mentor_id ?? 0,
    student_id: notification.data.student_id ?? null,
    scheduled_at: notification.data.scheduled_at ?? new Date().toISOString(),
    duration_minutes: notification.data.duration_minutes ?? 60,
    status: notification.data.status ?? "scheduled",
    price: notification.data.price ?? 0,
    payment_status: notification.data.payment_status,
  }
}

/** Navbar bell (authenticated users only): unread badge + modal panel. */
export function NotificationBell() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useNotifications()
  const { data: sessions } = useMySessions()
  const seenNotificationIds = useRef<Set<string> | null>(null)

  // Real-time: a new notification refreshes the bell count, panel, and
  // dashboard sessions (sound is handled by the seen-IDs effect below,
  // which covers both the Echo and polling delivery paths exactly once).
  useEffect(() => {
    if (!user?.id || !token) {
      return undefined
    }
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKey })
      void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
      void queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] })
    }
    return subscribeToSessionEvents(user.id, user.role, {
      onNotification: refresh,
      onSessionStatus: refresh,
    })
  }, [user?.id, user?.role, token, queryClient])

  // Play the ding once per genuinely new notification, however it
  // arrived (Echo push or the 30s polling fallback).
  useEffect(() => {
    if (!data) {
      return
    }
    const ids = data.data.map((n) => n.id)
    if (seenNotificationIds.current === null) {
      seenNotificationIds.current = new Set(ids)
      return
    }
    const hasNew = ids.some((id) => !seenNotificationIds.current?.has(id))
    seenNotificationIds.current = new Set(ids)
    if (hasNew) {
      playNotificationSound()
    }
  }, [data])

  if (!user) {
    return null
  }

  const notifications = data?.data ?? []
  const unreadCount = data?.unread_count ?? 0

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) {
      // Fresh data every time the panel opens — no stale actions.
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKey })
      void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
    }
  }

  async function handleItemClick(notification: AppNotification) {
    if (notification.read_at) {
      return
    }
    try {
      await markNotificationRead(notification.id)
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKey })
    } catch {
      // Best effort — polling/Echo will reconcile the badge.
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead()
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKey })
    } catch {
      // Best effort.
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-primary hover:bg-secondary hover:text-secondary-foreground"
          aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
        >
          <Bell className="size-5" aria-hidden />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-5 text-destructive-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      {/* Anchored to the bell: right-aligned, immediately below the navbar. */}
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        aria-label="Notifications"
        className="flex max-h-[min(70vh,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col gap-0 overflow-hidden p-0"
      >
        <div className="relative border-b border-border bg-secondary/40 px-5 py-4 dark:bg-secondary/30">
          <h2 className="text-lg leading-none font-semibold">Notifications</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Session requests, decisions, and payments — with actions inline.
          </p>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-3 right-3 size-7 text-muted-foreground hover:text-foreground"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
          >
            <X className="size-4" aria-hidden />
          </Button>
        </div>

        <div className="flex items-center justify-between px-5 pt-3">
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </p>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="text-primary" onClick={() => void handleMarkAllRead()}>
              Mark all read
            </Button>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {isLoading ? (
            <div className="space-y-3" aria-label="Loading notifications">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-3 font-medium">No notifications yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                New session requests and payment updates will appear here.
              </p>
            </div>
          ) : (
            notifications.map((notification) => {
              const session = sessionForNotification(notification, sessions)
              const unread = !notification.read_at
              return (
                <div
                  key={notification.id}
                  onClick={() => void handleItemClick(notification)}
                  className={cn(
                    "rounded-xl border border-border p-4 shadow-xs transition-colors hover:border-primary/40",
                    unread ? "bg-secondary/60 dark:bg-secondary/40" : "bg-card",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className={cn("text-sm", unread && "font-semibold")}>
                      {notification.data.message ?? notification.data.session_title ?? "Session update"}
                    </p>
                    {unread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {notification.data.session_title &&
                      `${notification.data.duration_minutes ?? ""} min · ${formatPrice(notification.data.price ?? 0)} · `}
                    {notification.created_at ? new Date(notification.created_at).toLocaleString() : ""}
                  </p>
                  {(notification.data.student_note ?? session?.student_note) && (
                    <p className="mt-1.5 line-clamp-3 text-xs text-muted-foreground italic">
                      &ldquo;{notification.data.student_note ?? session?.student_note}&rdquo;
                    </p>
                  )}
                  {session && (
                    <div className="mt-3 flex flex-wrap items-center gap-2" onClick={(event) => event.stopPropagation()}>
                      <Badge variant="outline" className="capitalize">{session.status.replaceAll("_", " ")}</Badge>
                      {session.payment_status && session.payment_status !== "paid" && (
                        <Badge variant="outline">payment {session.payment_status}</Badge>
                      )}
                      <SessionActions session={session} />
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

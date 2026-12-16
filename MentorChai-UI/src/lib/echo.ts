import Echo from "laravel-echo"
import Pusher from "pusher-js"
import { toast } from "sonner"

import { useAuthStore } from "@/stores/auth-store"
import type { SessionNotificationData } from "@/types/api"

interface EchoGlobal {
  Pusher?: typeof Pusher
}
;(window as unknown as EchoGlobal).Pusher = Pusher

function isReverbConfigured(): boolean {
  return Boolean(import.meta.env.VITE_REVERB_APP_KEY)
}

function apiOrigin(): string {
  const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000/api/v1"
  return apiUrl.replace(/\/api\/v1\/?$/, "")
}

export interface VideoRoomEventCallbacks {
  onMessage: (data: {
    id: number
    session_id: number
    user_id: number
    body: string
    created_at?: string
  }) => void
  onStatus: (data: {
    status?: string
    video_end_requested_at?: string | null
    video_end_requested_by?: number | null
    mentor_left_at?: string | null
    student_left_at?: string | null
  }) => void
}

/**
 * Subscribe to a session's private channel for in-call chat
 * (`.session.video.message`) and video-end/status changes
 * (`.session.status.updated`). No-ops when Reverb isn't configured —
 * chat history still loads via REST on mount.
 */
export function subscribeToVideoRoom(
  sessionId: number,
  callbacks: VideoRoomEventCallbacks,
): () => void {
  if (!isReverbConfigured()) {
    return () => undefined
  }

  const scheme = (import.meta.env.VITE_REVERB_SCHEME as string | undefined) ?? "http"
  const authEndpoint =
    (import.meta.env.VITE_BROADCASTING_AUTH_ENDPOINT as string | undefined) ??
    `${apiOrigin()}/broadcasting/auth`

  const echo = new Echo({
    broadcaster: "reverb",
    key: import.meta.env.VITE_REVERB_APP_KEY as string,
    wsHost: (import.meta.env.VITE_REVERB_HOST as string | undefined) ?? "localhost",
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    forceTLS: scheme === "https",
    enabledTransports: ["ws", "wss"],
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        const token = useAuthStore.getState().token
        void fetch(authEndpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
        })
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(`Broadcast auth failed (${response.status})`)
            }
            callback(null, (await response.json()) as { auth: string })
          })
          .catch((error: unknown) => {
            callback(error instanceof Error ? error : new Error("Broadcast auth failed"), null)
          })
      },
    }),
  })

  const channelName = `session.${sessionId}`
  echo
    .private(channelName)
    .listen(".session.video.message", callbacks.onMessage)
    .listen(".session.status.updated", callbacks.onStatus)

  return () => {
    echo.leave(channelName)
    echo.disconnect()
  }
}

interface SessionEventCallbacks {
  onNotification: (data: SessionNotificationData) => void
  onSessionStatus: () => void
}

/**
 * Subscribe to the current user's private notification channel plus
 * their role channel (`mentor.{id}` / `student.{id}`) for
 * `SessionStatusUpdated` broadcasts. Returns an unsubscribe function.
 * Silently no-ops when Reverb is not configured — the queries'
 * polling fallbacks still keep everything correct, just slower.
 */
export function subscribeToSessionEvents(
  userId: number,
  role: "mentor" | "student",
  callbacks: SessionEventCallbacks,
): () => void {
  if (!isReverbConfigured()) {
    return () => undefined
  }

  const scheme = (import.meta.env.VITE_REVERB_SCHEME as string | undefined) ?? "http"
  const authEndpoint =
    (import.meta.env.VITE_BROADCASTING_AUTH_ENDPOINT as string | undefined) ??
    `${apiOrigin()}/broadcasting/auth`

  const echo = new Echo({
    broadcaster: "reverb",
    key: import.meta.env.VITE_REVERB_APP_KEY as string,
    wsHost: (import.meta.env.VITE_REVERB_HOST as string | undefined) ?? "localhost",
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    forceTLS: scheme === "https",
    enabledTransports: ["ws", "wss"],
    // Private-channel authorization uses the Sanctum bearer token
    // (the API has no web-session auth for /broadcasting/auth).
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        const token = useAuthStore.getState().token
        void fetch(authEndpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ socket_id: socketId, channel_name: channel.name }),
        })
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(`Broadcast auth failed (${response.status})`)
            }
            callback(null, (await response.json()) as { auth: string })
          })
          .catch((error: unknown) => {
            callback(error instanceof Error ? error : new Error("Broadcast auth failed"), null)
          })
      },
    }),
  })

  const channelName = `App.Models.User.${userId}`
  echo.private(channelName).listen(".session.notification", (data: SessionNotificationData) => {
    // Sound is played by NotificationBell's seen-IDs effect after the
    // query refetch, so Echo and polling deliveries ding exactly once.
    if (data.message) {
      toast.info(data.message)
    }
    callbacks.onNotification(data)
  })

  const roleChannel = `${role}.${userId}`
  echo.private(roleChannel).listen(".session.status.updated", () => {
    callbacks.onSessionStatus()
  })

  return () => {
    echo.leave(channelName)
    echo.leave(roleChannel)
    echo.disconnect()
  }
}

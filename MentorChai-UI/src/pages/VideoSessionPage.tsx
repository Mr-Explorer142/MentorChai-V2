import { useQuery, useQueryClient } from "@tanstack/react-query"
import AgoraRTC from "agora-rtc-sdk-ng"
import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  ILocalVideoTrack,
  IMicrophoneAudioTrack,
} from "agora-rtc-sdk-ng"
import {
  ArrowLeft,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  ScreenShare,
  Send,
  Video,
  VideoOff,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ReviewPrompt } from "@/features/video/ReviewPrompt"
import {
  endVideoSession,
  fetchSession,
  fetchVideoMessages,
  fetchVideoToken,
  leaveVideoSession,
  sendVideoMessage,
  type SessionChatMessage,
} from "@/features/sessions/api"
import { getApiErrorMessage } from "@/lib/api-client"
import { subscribeToVideoRoom } from "@/lib/echo"
import { cn, formatPrice, getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { User } from "@/types/api"

/**
 * Live Agora video call for a paid mentorship session.
 *
 * Flow: fetch a short-lived RTC token from the API (server rejects
 * unpaid/non-participant requests) → join the per-session channel →
 * publish mic/cam. "Leave" exits only your side; "End session"
 * additionally broadcasts an end-request so the other side leaves
 * too. The session flips to `completed` on the server only after
 * BOTH sides have left — a network drop never calls Leave, so a
 * dropped participant can simply rejoin. Students get the review
 * prompt immediately after leaving.
 */
export function VideoSessionPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.user)

  const sessionQuery = useQuery({
    queryKey: ["session", id],
    queryFn: () => fetchSession(id),
    retry: false,
    // Polling fallback for end/completion state when Reverb is not
    // running (live Echo events still arrive instantly when it is).
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === "scheduled" || status === "live" ? 5_000 : false
    },
  })
  const session = sessionQuery.data
  const sessionId = session?.id

  const isMentor = Boolean(session && currentUser && session.mentor_id === currentUser.id)
  const isStudent = Boolean(session && currentUser && session.student_id === currentUser.id)
  const other: User | undefined = isMentor ? (session?.student ?? undefined) : session?.mentor
  const isPaid = session?.payment_status === "paid"
  const partnerEndedFromSession = Boolean(
    session?.video_end_requested_by && session.video_end_requested_by !== currentUser?.id,
  )
  const ownLeftAt = !session
    ? null
    : isMentor
      ? session.mentor_left_at
      : session.student_left_at
  const joinable =
    Boolean(session) && isPaid && (session?.status === "scheduled" || session?.status === "live") && !ownLeftAt

  const [joining, setJoining] = useState(false)
  const [joined, setJoined] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [leftState, setLeftState] = useState<{ completed: boolean } | null>(null)
  const [showReview, setShowReview] = useState(false)

  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [remotePresent, setRemotePresent] = useState(false)
  const [remoteCameraOff, setRemoteCameraOff] = useState(true)
  const [partnerEnding, setPartnerEnding] = useState(false)

  const [messages, setMessages] = useState<SessionChatMessage[]>([])
  const [chatInput, setChatInput] = useState("")
  const [sendingChat, setSendingChat] = useState(false)

  const clientRef = useRef<IAgoraRTCClient | null>(null)
  const audioTrackRef = useRef<IMicrophoneAudioTrack | null>(null)
  const videoTrackRef = useRef<ICameraVideoTrack | null>(null)
  const screenTrackRef = useRef<ILocalVideoTrack | null>(null)
  const joiningRef = useRef(false)
  const mountCountRef = useRef(0)
  const remoteUserRef = useRef<IAgoraRTCRemoteUser | null>(null)
  const completedHandledRef = useRef(false)
  const leavingRef = useRef(false)
  const localTileRef = useRef<HTMLDivElement | null>(null)
  const remoteTileRef = useRef<HTMLDivElement | null>(null)
  const chatScrollRef = useRef<HTMLDivElement | null>(null)

  const teardownLocal = useCallback(async () => {
    screenTrackRef.current?.close()
    screenTrackRef.current = null
    audioTrackRef.current?.close()
    videoTrackRef.current?.close()
    audioTrackRef.current = null
    videoTrackRef.current = null
    if (clientRef.current) {
      try {
        await clientRef.current.leave()
      } catch {
        // Already disconnected — local teardown is best-effort.
      }
      clientRef.current = null
    }
    joiningRef.current = false
    setJoined(false)
    setIsSharing(false)
  }, [])

  const join = useCallback(async () => {
    if (!sessionId || joiningRef.current || clientRef.current) {
      return
    }
    joiningRef.current = true
    setJoining(true)
    setJoinError(null)

    try {
      const token = await fetchVideoToken(sessionId)
      const appId =
        token.app_id || (import.meta.env.VITE_AGORA_APP_ID as string | undefined) || ""
      if (!appId) {
        throw new Error("Video calling is not configured yet (missing App ID).")
      }

      const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" })
      clientRef.current = client

      const subscribeRemote = async (user: IAgoraRTCRemoteUser, mediaType: "audio" | "video") => {
        await client.subscribe(user, mediaType)
        remoteUserRef.current = user
        setRemotePresent(true)
        if (mediaType === "audio") {
          user.audioTrack?.play()
        }
        if (mediaType === "video") {
          setRemoteCameraOff(false)
          if (remoteTileRef.current) {
            user.videoTrack?.play(remoteTileRef.current)
          }
        }
      }

      client.on("user-published", (user, mediaType) => {
        if (mediaType !== "datachannel") {
          void subscribeRemote(user, mediaType)
        }
      })
      client.on("user-unpublished", (_user, mediaType) => {
        if (mediaType === "video") {
          setRemoteCameraOff(true)
        }
      })
      client.on("user-left", () => {
        setRemotePresent(false)
        setRemoteCameraOff(true)
      })

      const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks()
      audioTrackRef.current = audioTrack
      videoTrackRef.current = videoTrack

      await client.join(appId, token.channel, token.token, token.uid)
      await client.publish([audioTrack, videoTrack])
      if (localTileRef.current) {
        videoTrack.play(localTileRef.current)
      }

      // Sweep users who were already publishing when we joined —
      // their user-published events fired before we subscribed.
      for (const remoteUser of client.remoteUsers) {
        if (remoteUser.hasAudio) {
          await subscribeRemote(remoteUser, "audio")
        }
        if (remoteUser.hasVideo) {
          await subscribeRemote(remoteUser, "video")
        }
      }

      setJoined(true)
    } catch (error) {
      joiningRef.current = false
      clientRef.current = null
      const message =
        error instanceof Error
          ? getApiErrorMessage(error, error.message)
          : "Could not join the call. Please check your camera/mic permissions."
      setJoinError(message)
    } finally {
      setJoining(false)
    }
  }, [sessionId])

  // Auto-join once the session is loaded and joinable.
  useEffect(() => {
    if (joinable && !leftState) {
      void join()
    }
  }, [joinable, leftState, join])

  // Local teardown only on real unmount — deliberately NO backend
  // leave call, so closing the tab / losing network doesn't count
  // as "left" and the user can rejoin. Ref-counted + deferred so
  // React StrictMode's dev double-mount doesn't tear down the
  // in-flight join and spawn a duplicate client with the same uid.
  useEffect(() => {
    mountCountRef.current += 1
    return () => {
      mountCountRef.current -= 1
      window.setTimeout(() => {
        if (mountCountRef.current <= 0) {
          void teardownLocal()
        }
      }, 50)
    }
  }, [teardownLocal])

  // If the remote tile (re)mounts after their video arrived, attach
  // the stream to it.
  useEffect(() => {
    const tile = remoteTileRef.current
    const remoteUser = remoteUserRef.current
    if (joined && tile && remoteUser?.videoTrack && !tile.querySelector("video")) {
      remoteUser.videoTrack.play(tile)
    }
  }, [joined, remotePresent, remoteCameraOff])

  // Chat history + live room events (chat messages, partner end, completion).
  useEffect(() => {
    if (!sessionId || !isPaid) {
      return
    }

    let cancelled = false
    void fetchVideoMessages(sessionId)
      .then((history) => {
        if (!cancelled) {
          setMessages(history)
        }
      })
      .catch(() => {
        // History is best-effort; live chat below still works.
      })

    const unsubscribe = subscribeToVideoRoom(sessionId, {
      onMessage: (data) => {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id)
            ? prev
            : [
                ...prev,
                {
                  id: data.id,
                  user_id: data.user_id,
                  body: data.body,
                  created_at: data.created_at ?? null,
                },
              ],
        )
      },
      onStatus: (data) => {
        if (data.video_end_requested_by && data.video_end_requested_by !== currentUser?.id) {
          setPartnerEnding(true)
        }
        if (data.status === "completed") {
          toast.info("This session has ended.")
          void teardownLocal()
          setLeftState({ completed: true })
          if (isStudent && !session?.review) {
            setShowReview(true)
          }
        }
      },
    })

    // Polling fallback when Reverb isn't running (dev setups often
    // skip it): merge any history messages we haven't seen yet.
    const pollTimer = window.setInterval(() => {
      void fetchVideoMessages(sessionId)
        .then((history) => {
          if (cancelled) {
            return
          }
          setMessages((prev) => {
            const known = new Set(prev.map((m) => m.id))
            const fresh = history.filter((m) => !known.has(m.id))
            return fresh.length > 0 ? [...prev, ...fresh].sort((a, b) => a.id - b.id) : prev
          })
        })
        .catch(() => {
          // Transient — next poll retries.
        })
    }, 4_000)

    return () => {
      cancelled = true
      window.clearInterval(pollTimer)
      unsubscribe()
    }
    // currentUser/ids are stable for the mounted call screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, isPaid])

  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight })
  }, [messages])

  // Completion via polling fallback (Echo path handles it live).
  useEffect(() => {
    if (session?.status === "completed" && joined && !completedHandledRef.current) {
      completedHandledRef.current = true
      toast.info("This session has ended.")
      void teardownLocal()
      setLeftState({ completed: true })
      if (isStudent && !session.review) {
        setShowReview(true)
      }
    }
  }, [session?.status, joined, isStudent, session?.review, teardownLocal])

  async function handleLeave(endCall: boolean) {
    if (!sessionId || leavingRef.current) {
      return
    }
    leavingRef.current = true
    setLeaving(true)

    if (endCall) {
      try {
        await endVideoSession(sessionId)
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Could not signal the end of the session."))
      }
    }

    await teardownLocal()

    try {
      const result = await leaveVideoSession(sessionId)
      setLeftState({ completed: result.completed })
      void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
      void queryClient.invalidateQueries({ queryKey: ["session", id] })
      if (result.completed) {
        toast.success("Session completed. See you next time!")
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not record your leave."))
      setLeftState({ completed: false })
    } finally {
      setLeaving(false)
      // Students are prompted to review immediately after leaving.
      if (isStudent && !session?.review) {
        setShowReview(true)
      }
    }
  }

  async function handleSendChat() {
    const body = chatInput.trim()
    if (!sessionId || !body || sendingChat) {
      return
    }
    setSendingChat(true)
    try {
      const message = await sendVideoMessage(sessionId, body)
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]))
      setChatInput("")
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not send your message."))
    } finally {
      setSendingChat(false)
    }
  }

  function toggleMute() {
    const track = audioTrackRef.current
    if (!track) {
      return
    }
    const next = !isMuted
    track.setEnabled(!next)
    setIsMuted(next)
  }

  function toggleCamera() {
    const track = videoTrackRef.current
    if (!track) {
      return
    }
    const next = !isCameraOff
    track.setEnabled(!next)
    setIsCameraOff(next)
  }

  async function stopScreenShare() {
    const client = clientRef.current
    const screenTrack = screenTrackRef.current
    if (!client || !screenTrack) {
      return
    }
    try {
      await client.unpublish(screenTrack)
    } catch {
      // Track may already be gone.
    }
    screenTrack.close()
    screenTrackRef.current = null
    setIsSharing(false)
    if (videoTrackRef.current) {
      await client.publish(videoTrackRef.current)
      if (localTileRef.current) {
        videoTrackRef.current.play(localTileRef.current)
      }
    }
  }

  async function toggleScreenShare() {
    const client = clientRef.current
    if (!client || !joined) {
      return
    }
    if (isSharing) {
      await stopScreenShare()
      return
    }
    try {
      const screenTrack = await AgoraRTC.createScreenVideoTrack({}, "disable")
      screenTrackRef.current = screenTrack
      screenTrack.getMediaStreamTrack().addEventListener("ended", () => {
        void stopScreenShare()
      })
      if (videoTrackRef.current) {
        await client.unpublish(videoTrackRef.current)
      }
      await client.publish(screenTrack)
      if (localTileRef.current) {
        screenTrack.play(localTileRef.current)
      }
      setIsSharing(true)
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Could not start screen sharing. Make sure you allow screen capture."),
      )
      await stopScreenShare()
    }
  }

  if (sessionQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6" aria-label="Loading session">
        <Skeleton className="h-[420px] w-full" />
      </main>
    )
  }

  if (sessionQuery.isError || !session) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Session not available</h1>
        <p className="mt-3 text-muted-foreground">This session doesn&apos;t exist or you&apos;re not a participant.</p>
        <Button asChild variant="accent" className="mt-8">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      </main>
    )
  }

  const reviewPrompt =
    isStudent && sessionId ? (
      <ReviewPrompt
        sessionId={sessionId}
        mentorName={session.mentor?.name ?? null}
        open={showReview}
        onDone={() => {
          setShowReview(false)
          navigate("/dashboard")
        }}
      />
    ) : null

  if (!isPaid) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        {reviewPrompt}
        <h1 className="text-2xl font-bold tracking-tight">Payment required</h1>
        <p className="mt-3 text-muted-foreground">
          Video calling unlocks after successful payment. Complete the payment from your
          dashboard to join this session.
        </p>
        <Button asChild variant="accent" className="mt-8">
          <Link to="/dashboard">Go to dashboard</Link>
        </Button>
      </main>
    )
  }

  if (leftState || ownLeftAt) {
    const completed = leftState?.completed ?? session.status === "completed"
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        {reviewPrompt}
        <h1 className="text-2xl font-bold tracking-tight">
          {completed ? "Session finished" : "You left the call"}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {completed
            ? "Both participants have left — this session is now marked completed."
            : `Waiting for ${other?.name ?? "the other participant"} to leave to finish the session. A session only completes once both sides have left.`}
        </p>
        <Button asChild variant="accent" className="mt-8">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      </main>
    )
  }

  if (session.status !== "scheduled" && session.status !== "live") {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        {reviewPrompt}
        <h1 className="text-2xl font-bold tracking-tight">This session has ended</h1>
        <p className="mt-3 text-muted-foreground">
          This session is <span className="capitalize">{session.status}</span> and can no longer be joined.
        </p>
        <Button asChild variant="accent" className="mt-8">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
      {reviewPrompt}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-balance sm:text-2xl">{session.title}</h1>
            <Badge
              variant={session.status === "live" ? "accent" : "secondary"}
              className="gap-1.5 px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase ring-1 ring-border/50"
            >
              {session.status === "live" && (
                <span className="size-1.5 animate-pulse-dot rounded-full bg-current" aria-hidden />
              )}
              {session.status}
            </Badge>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {session.duration_minutes} min · {formatPrice(session.price)}
            {joining && " · joining…"}
            {!joined && !joining && " · not connected"}
            {joined && !remotePresent && " · waiting for the other participant…"}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/dashboard">
            <ArrowLeft aria-hidden /> Dashboard
          </Link>
        </Button>
      </div>

      {(partnerEnding || partnerEndedFromSession) && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-accent/50 bg-accent/10 px-4 py-3 text-sm ring-1 ring-accent/20"
        >
          {other?.name ?? "The other participant"} ended this session. Please leave the call to
          finish — the session completes once both sides have left.
        </p>
      )}

      {joinError && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm ring-1 ring-destructive/20"
        >
          <span>{joinError}</span>
          <Button size="sm" variant="outline" onClick={() => void join()}>
            Retry joining
          </Button>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <div
              ref={localTileRef}
              className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-[#10201f] shadow-sm ring-1 ring-black/5 dark:bg-black/50 [&>video]:h-full [&>video]:w-full [&>video]:object-cover"
              aria-label="Your video"
            >
              {(isCameraOff && !isSharing) && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Avatar className="size-20">
                    {currentUser && (
                      <AvatarImage
                        src={
                          currentUser.mentor_profile?.avatar_url ??
                          currentUser.student_profile?.avatar_url ??
                          undefined
                        }
                        alt={currentUser.name}
                      />
                    )}
                    <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                      {currentUser ? getInitials(currentUser.name) : "?"}
                    </AvatarFallback>
                  </Avatar>
                </div>
              )}
              <span className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
                <span className="truncate rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  You{isSharing ? " — sharing screen" : ""}
                </span>
                {isMuted && <MicOff className="size-4 text-destructive" aria-label="Muted" />}
              </span>
            </div>

            <div
              ref={remoteTileRef}
              className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-[#10201f] shadow-sm ring-1 ring-black/5 dark:bg-black/50 [&>video]:h-full [&>video]:w-full [&>video]:object-cover"
              aria-label={`${other?.name ?? "Other participant"}'s video`}
            >
              {(!remotePresent || remoteCameraOff) && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Avatar className="size-20">
                    {other && (
                      <AvatarImage
                        src={
                          other.mentor_profile?.avatar_url ??
                          other.student_profile?.avatar_url ??
                          undefined
                        }
                        alt={other.name}
                      />
                    )}
                    <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                      {other ? getInitials(other.name) : "?"}
                    </AvatarFallback>
                  </Avatar>
                </div>
              )}
              <span className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
                <span className="truncate rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  {remotePresent ? (other?.name ?? "Participant") : "Waiting…"}
                </span>
              </span>
            </div>
          </div>

        <aside className="flex min-h-72 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:min-h-0">
          <div className="flex flex-1 flex-col">
            <h2 className="flex items-center gap-2 border-b border-border/70 px-4 py-3 text-sm font-semibold">
              <MessageSquare className="size-4 text-primary" aria-hidden /> In-call chat
            </h2>
            <div className="flex flex-1 flex-col p-4 pt-3">
            <div ref={chatScrollRef} className="max-h-72 flex-1 space-y-2 overflow-y-auto pr-1 lg:max-h-none" aria-label="Chat messages">
              {messages.length === 0 ? (
                <p className="rounded-lg bg-muted/60 px-3 py-4 text-center text-sm text-muted-foreground">No messages yet — say hello.</p>
              ) : (
                messages.map((message) => {
                  const mine = message.user_id === currentUser?.id
                  return (
                    <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-xs",
                          mine
                            ? "rounded-br-md bg-primary text-primary-foreground"
                            : "rounded-bl-md bg-muted text-foreground",
                        )}
                      >
                        {!mine && message.user_name && (
                          <p className="mb-0.5 text-xs font-medium opacity-70">{message.user_name}</p>
                        )}
                        <p className="break-words">{message.body}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                void handleSendChat()
              }}
            >
              <Input
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                placeholder="Type a message…"
                aria-label="Chat message"
                maxLength={1000}
                disabled={!joined}
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send message"
                disabled={!joined || !chatInput.trim() || sendingChat}
              >
                {sendingChat ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
              </Button>
            </form>
            </div>
          </div>
        </aside>
      </div>

      <div className="sticky bottom-3 z-20 mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-border bg-popover/95 px-3 py-3 shadow-lg backdrop-blur-sm sm:gap-3">
        <Button
          type="button"
          variant={isMuted ? "outline" : "secondary"}
          size="icon-lg"
          className={cn("rounded-full", isMuted && "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive")}
          aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={isMuted}
          onClick={toggleMute}
          disabled={!joined}
        >
          {isMuted ? <MicOff aria-hidden /> : <Mic aria-hidden />}
        </Button>
        <Button
          type="button"
          variant={isCameraOff ? "outline" : "secondary"}
          size="icon-lg"
          className={cn("rounded-full", isCameraOff && "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive")}
          aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
          aria-pressed={isCameraOff}
          onClick={toggleCamera}
          disabled={!joined}
        >
          {isCameraOff ? <VideoOff aria-hidden /> : <Video aria-hidden />}
        </Button>
        <Button
          type="button"
          variant={isSharing ? "default" : "secondary"}
          size="icon-lg"
          className="rounded-full"
          aria-label={isSharing ? "Stop screen sharing" : "Share screen"}
          aria-pressed={isSharing}
          onClick={() => void toggleScreenShare()}
          disabled={!joined}
        >
          <ScreenShare aria-hidden />
        </Button>
        <span className="hidden h-8 w-px bg-border sm:block" aria-hidden />
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="rounded-full"
          onClick={() => void handleLeave(false)}
          disabled={leaving || !joined}
        >
          {leaving ? <Loader2 className="animate-spin" aria-hidden /> : <PhoneOff aria-hidden />}
          Leave call
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="lg"
          className="rounded-full"
          onClick={() => void handleLeave(true)}
          disabled={leaving || !joined}
        >
          {leaving ? <Loader2 className="animate-spin" aria-hidden /> : <PhoneOff aria-hidden />}
          End session
        </Button>
      </div>
      <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-muted-foreground">
        Leaving exits only your side; the session completes once both of you have left.
        Dropped connection? Rejoin from the dashboard.
      </p>
    </main>
  )
}

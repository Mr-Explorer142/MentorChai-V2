import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Mic, MicOff, PhoneOff, ScreenShare, Video, VideoOff } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchSession } from "@/features/sessions/api"
import { formatPrice, getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import type { User } from "@/types/api"

/**
 * Demo video-call page — placeholder until real WebRTC calling is built.
 * Reached from the dashboard's Join Now button once payment has succeeded.
 */
export function VideoSessionPage() {
  const { id = "" } = useParams()
  const currentUser = useAuthStore((state) => state.user)
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)

  const sessionQuery = useQuery({
    queryKey: ["session", id],
    queryFn: () => fetchSession(id),
    retry: false,
  })

  if (sessionQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6" aria-label="Loading session">
        <Skeleton className="h-[420px] w-full" />
      </main>
    )
  }

  if (sessionQuery.isError || !sessionQuery.data) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Session not available</h1>
        <p className="mt-3 text-muted-foreground">This session doesn&apos;t exist or you&apos;re not a participant.</p>
        <Button asChild className="mt-8 bg-accent text-accent-foreground hover:bg-accent/90">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      </main>
    )
  }

  const session = sessionQuery.data
  const other: User | undefined =
    currentUser?.id === session.mentor_id ? session.student ?? undefined : session.mentor
  const isPaid = session.payment_status === "paid"

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{session.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {session.duration_minutes} min · {formatPrice(session.price)} ·{" "}
            <span className="capitalize">{session.status}</span>
            {!isPaid && " · payment pending"}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/dashboard">
            <ArrowLeft aria-hidden /> Dashboard
          </Link>
        </Button>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardContent className="grid gap-4 bg-muted/40 p-4 sm:grid-cols-2 sm:p-6">
          <ParticipantTile
            label="You"
            user={currentUser}
            muted={isMuted}
            cameraOff={isCameraOff}
          />
          <ParticipantTile label={other?.name ?? "Waiting…"} user={other} muted={false} cameraOff />
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Video calling is coming soon — this is a demo session page. The other participant will appear here once
        calling is implemented.
      </p>

      <div className="mt-6 flex items-center justify-center gap-3">
        <Button
          type="button"
          variant={isMuted ? "secondary" : "outline"}
          size="icon"
          aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={isMuted}
          onClick={() => setIsMuted((value) => !value)}
        >
          {isMuted ? <MicOff aria-hidden /> : <Mic aria-hidden />}
        </Button>
        <Button
          type="button"
          variant={isCameraOff ? "secondary" : "outline"}
          size="icon"
          aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
          aria-pressed={isCameraOff}
          onClick={() => setIsCameraOff((value) => !value)}
        >
          {isCameraOff ? <VideoOff aria-hidden /> : <Video aria-hidden />}
        </Button>
        <Button type="button" variant="outline" size="icon" aria-label="Share screen (coming soon)" disabled>
          <ScreenShare aria-hidden />
        </Button>
        <Button asChild variant="destructive">
          <Link to="/dashboard">
            <PhoneOff aria-hidden /> Leave
          </Link>
        </Button>
      </div>
    </main>
  )
}

function ParticipantTile({
  label,
  user,
  muted,
  cameraOff,
}: {
  label: string
  user?: User | null
  muted: boolean
  cameraOff: boolean
}) {
  return (
    <div className="relative flex aspect-video items-center justify-center rounded-xl bg-background shadow-sm">
      {cameraOff || !user ? (
        <Avatar className="size-20">
          {user && (
            <AvatarImage
              src={user.mentor_profile?.avatar_url ?? user.student_profile?.avatar_url ?? undefined}
              alt={user.name}
            />
          )}
          <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
            {user ? getInitials(user.name) : "?"}
          </AvatarFallback>
        </Avatar>
      ) : (
        <span className="text-sm text-muted-foreground">Camera preview (demo)</span>
      )}
      <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
        <span className="truncate rounded-md bg-foreground/70 px-2 py-1 text-xs font-medium text-background">{label}</span>
        {muted && <MicOff className="size-4 text-destructive" aria-label="Muted" />}
      </div>
    </div>
  )
}

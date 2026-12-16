import { ArrowRight, BadgeCheck, Mic, Send, Star, Video } from "lucide-react"
import { Link } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getInitials } from "@/lib/utils"

function LiveSessionMock() {
  return (
    <Card className="relative w-full max-w-md border-border bg-card p-4 shadow-2xl shadow-primary/15 sm:p-5" aria-label="Preview of a live MentorChai session">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="size-11">
            <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
              NJ
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold">Nusrat Jahan</p>
            <p className="text-xs text-muted-foreground">HSC Higher Math · 30 min</p>
          </div>
        </div>
        <Badge className="bg-accent text-accent-foreground">
          <span className="mr-1.5 size-2 animate-pulse-dot rounded-full bg-accent-foreground" aria-hidden />
          LIVE
        </Badge>
      </div>

      <div className="mt-5 space-y-2.5 rounded-xl bg-muted/70 p-4 text-sm">
        <p className="max-w-[85%] rounded-lg rounded-tl-none bg-card px-3 py-2 shadow-sm">
          Great question — let&apos;s solve this next step together.
        </p>
        <p className="ml-auto max-w-[85%] rounded-lg rounded-tr-none bg-primary px-3 py-2 text-primary-foreground shadow-sm">
          Yes! I finally get the chain rule.
        </p>
        <p className="max-w-[85%] rounded-lg rounded-tl-none bg-card px-3 py-2 shadow-sm">
          Now you try the next one, I&apos;ll watch. Timer&apos;s on us.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-input bg-background px-3 py-2 text-sm text-muted-foreground">
          <span className="truncate">Ask a question…</span>
          <Send className="ml-auto size-4 shrink-0 text-primary" aria-hidden />
        </div>
        <Button size="icon" variant="outline" aria-label="Voice on" className="shrink-0 text-primary">
          <Mic className="size-4" aria-hidden />
        </Button>
        <Button size="icon" className="shrink-0 bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" aria-label="Video on">
          <Video className="size-4" aria-hidden />
        </Button>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Star className="size-3.5 fill-accent text-accent" aria-hidden /> 4.9 · 120 sessions
        </span>
        <span>00:24:16 elapsed · synced for both</span>
      </div>
    </Card>
  )
}

export function Hero() {
  return (
    <section className="relative overflow-hidden" aria-label="Introduction">
      <div className="hero-blob-teal pointer-events-none absolute -left-40 -top-40 size-[34rem] rounded-full" aria-hidden />
      <div className="hero-blob-amber pointer-events-none absolute -right-40 top-32 size-[30rem] rounded-full" aria-hidden />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="animate-fade-up">
          <Badge variant="secondary" className="mb-5 border border-border px-3 py-1 text-sm font-medium text-secondary-foreground">
            <BadgeCheck className="mr-1.5 size-4 text-primary" aria-hidden />
            Verified mentors · Real-time sessions
          </Badge>

          <h1 className="text-[2.1rem] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Learn anything, in{" "}
            <span className="text-gradient-teal-amber">short live sessions</span>{" "}
            that fit your day.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            MentorChai connects you with experienced mentors for flexible 15–60 minute
            video sessions — affordable, focused, and synced in real time so you and
            your mentor stay on the same page, everywhere.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="bg-accent text-base text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
              <Link to="/mentors">
                Find a Mentor <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary text-base text-primary hover:bg-secondary hover:text-secondary-foreground">
              <Link to="/register">Become a Mentor</Link>
            </Button>
          </div>

          <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className="sr-only">Starting price</dt>
              <dd>
                <span className="font-bold text-primary">From ৳150</span>{" "}
                <span className="text-muted-foreground">per session</span>
              </dd>
            </div>
            <div>
              <dt className="sr-only">Session lengths</dt>
              <dd>
                <span className="font-bold text-primary">15–60 min</span>{" "}
                <span className="text-muted-foreground">slots</span>
              </dd>
            </div>
            <div>
              <dt className="sr-only">Rating</dt>
              <dd className="flex items-center gap-1">
                <Star className="size-4 fill-accent text-accent" aria-hidden />
                <span className="font-bold text-primary">4.9/5</span>{" "}
                <span className="text-muted-foreground">average rating</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="animate-fade-up flex justify-center lg:justify-end" style={{ animationDelay: "120ms" }}>
          <div className="animate-float w-full max-w-md">
            <LiveSessionMock />
          </div>
        </div>

        <p className="sr-only">
          Mentor initials preview: {getInitials("Nusrat Jahan")}
        </p>
      </div>
    </section>
  )
}

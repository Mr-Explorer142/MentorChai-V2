import {
  BadgeCheck,
  Clock3,
  Star,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

import { SectionHeader } from "./SectionHeader"

interface Feature {
  icon: LucideIcon
  title: string
  description: string
}

const features: Feature[] = [
  {
    icon: Zap,
    title: "Real-time sessions",
    description:
      "Live video-style sessions with instant sync — when your mentor updates the plan, your dashboard updates at the same moment.",
  },
  {
    icon: Clock3,
    title: "Short, flexible slots",
    description:
      "30 minutes to 3 hours, in 30-minute steps. Grab a quick answer on your lunch break instead of committing to a long course.",
  },
  {
    icon: Wallet,
    title: "Affordable pricing",
    description:
      "Mentors set fair, transparent hourly rates. Pay per session — no subscriptions, no lock-in, no surprises.",
  },
  {
    icon: BadgeCheck,
    title: "Verified mentors",
    description:
      "Every mentor has a reviewed profile, real expertise tags and a public rating history before they can teach.",
  },
  {
    icon: TrendingUp,
    title: "Reviews & progress",
    description:
      "Rate every session and track your learning over time, so each short session builds on the last one.",
  },
  {
    icon: Star,
    title: "Instant mentor/student sync",
    description:
      "Booking, status changes and new reviews appear for both sides immediately — powered by WebSocket broadcasting.",
  },
]

export function Features() {
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <SectionHeader
          eyebrow="Why MentorChai"
          headingId="features-heading"
          title="Mentorship that fits real life"
          subtitle="Everything is designed around one idea: small, live, affordable sessions beats passive videos you never finish."
        />

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <Card className="card-hover h-full hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
                <CardHeader>
                  <span className="mb-2 flex size-11 items-center justify-center rounded-lg bg-secondary text-primary ring-1 ring-primary/15">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <CardTitle className="text-lg">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

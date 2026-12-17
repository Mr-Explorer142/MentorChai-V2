import { CalendarCheck2, MessagesSquare, Search } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { SectionHeader } from "./SectionHeader"

interface Step {
  icon: LucideIcon
  title: string
  description: string
}

const steps: Step[] = [
  {
    icon: Search,
    title: "Pick a mentor",
    description:
      "Browse verified mentors by topic, price and rating. Read real reviews from other students before you book.",
  },
  {
    icon: CalendarCheck2,
    title: "Book a short session",
    description:
      "Choose a 30-minute to 3-hour slot that fits your schedule and pay per session. No subscription needed.",
  },
  {
    icon: MessagesSquare,
    title: "Learn live",
    description:
      "Join your mentor in a real-time session. Both dashboards stay in sync — status, chat and progress, instantly.",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 border-y border-border bg-secondary/40 dark:bg-secondary/25">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <SectionHeader eyebrow="How it works" headingId="how-heading" title="From stuck to unstuck in three steps" />

        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li key={title} className="relative flex flex-col items-center text-center">
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-6 left-[calc(50%+2rem)] hidden h-px w-[calc(100%-4rem)] bg-gradient-to-r from-primary/40 via-border to-transparent md:block"
                />
              )}
              <div className="relative flex size-12 items-center justify-center rounded-full border border-primary/25 bg-background text-primary shadow-xs">
                <Icon className="size-5" aria-hidden />
                <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground ring-2 ring-background">
                  {index + 1}
                </span>
              </div>
              <h3 className="mt-5 text-xl font-semibold">{title}</h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

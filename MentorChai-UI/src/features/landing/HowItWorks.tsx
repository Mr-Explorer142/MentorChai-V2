import { CalendarCheck2, MessagesSquare, Search } from "lucide-react"
import type { LucideIcon } from "lucide-react"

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
      "Choose a 15–60 minute slot that fits your schedule and pay per session. No subscription needed.",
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
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 border-y border-border bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">How it works</p>
          <h2 id="how-heading" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            From stuck to unstuck in three steps
          </h2>
        </div>

        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <div
            className="absolute left-0 right-0 top-7 hidden h-0.5 bg-gradient-to-r from-primary/0 via-primary/40 to-accent/60 md:block"
            aria-hidden
          />
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li key={title} className="relative flex flex-col items-center text-center">
              <div className="relative z-10 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 ring-4 ring-background">
                <Icon className="size-6" aria-hidden />
                <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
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

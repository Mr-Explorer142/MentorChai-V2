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
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 border-y border-border">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">How it works</p>
          <h2 id="how-heading" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            From stuck to unstuck in three steps
          </h2>
        </div>

        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li key={title} className="flex flex-col items-center text-center">
              <div className="relative flex size-11 items-center justify-center rounded-full border border-border bg-secondary text-primary">
                <Icon className="size-5" aria-hidden />
                <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full border border-border bg-background text-[11px] font-semibold text-muted-foreground">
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

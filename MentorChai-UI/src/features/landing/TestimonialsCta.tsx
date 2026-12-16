import { ArrowRight, Quote, Star } from "lucide-react"
import { Link } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { getInitials } from "@/lib/utils"

const testimonials = [
  {
    quote:
      "I booked a 30-minute Laravel session at 11pm. By midnight my API was deployed. That never happens with recorded courses.",
    name: "Sakib Rahman",
    role: "Student · Dhaka",
  },
  {
    quote:
      "As a mentor, I love the short format. Students come with one real problem, we fix it live, and both dashboards update instantly.",
    name: "Sharmin Akter",
    role: "IELTS Mentor · Chattogram",
  },
  {
    quote:
      "150 taka for 15 minutes of unstuck. Cheaper than the cha I drank while being confused for a week.",
    name: "Farhana Ahmed",
    role: "Student · Sylhet",
  },
]

function Stars() {
  return (
    <span className="flex gap-0.5" aria-label="Rated 5 out of 5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="size-4 fill-accent text-accent" aria-hidden />
      ))}
    </span>
  )
}

export function Testimonials() {
  return (
    <section aria-labelledby="testimonials-heading">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Loved by learners</p>
          <h2 id="testimonials-heading" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Small sessions, big progress
          </h2>
        </div>

        <div className="mx-auto mt-12 grid max-w-md gap-6 lg:max-w-none lg:grid-cols-3">
          {testimonials.map((t) => (
            <Card key={t.name} className="flex h-full flex-col">
              <CardHeader>
                <Quote className="size-6 text-primary" aria-hidden />
                <Stars />
              </CardHeader>
              <CardContent className="flex-1">
                <blockquote className="text-sm leading-relaxed text-foreground">
                  “{t.quote}”
                </blockquote>
              </CardContent>
              <CardFooter className="items-center gap-3 border-t border-border pt-4">
                <Avatar>
                  <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
                    {getInitials(t.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CtaBanner() {
  return (
    <section aria-label="Get started with MentorChai" className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-5 py-10 text-center text-primary-foreground shadow-2xl shadow-primary/25 sm:px-12 sm:py-14">
        <div className="hero-blob-amber pointer-events-none absolute -right-24 -top-24 size-80 rounded-full" aria-hidden />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            Your next breakthrough is one short session away.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-primary-foreground/85">
            Create a free account, pick a mentor, and learn live — in less time than a
            coffee break.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
              <Link to="/mentors">
                Find a Mentor <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <Link to="/register">Become a Mentor</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

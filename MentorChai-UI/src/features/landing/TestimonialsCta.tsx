import { ArrowLeft, ArrowRight, Quote, Star } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { cn, getInitials } from "@/lib/utils"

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

const AUTOSCROLL_MS = 3000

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
  const scrollRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  // Desktop shows all three cards at once (no scrolling), so auto-advance
  // only runs below the lg breakpoint.
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  )

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const onChange = () => setReducedMotion(media.matches)
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)")
    const onChange = () => setIsDesktop(media.matches)
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  const scrollToIndex = useCallback(
    (index: number) => {
      const container = scrollRef.current
      const card = container?.children[index] as HTMLElement | undefined
      if (!container || !card) {
        return
      }
      container.scrollTo({
        left: card.offsetLeft,
        behavior: reducedMotion ? "auto" : "smooth",
      })
    },
    [reducedMotion],
  )

  const goTo = useCallback(
    (index: number) => {
      const next = (index + testimonials.length) % testimonials.length
      setActiveIndex(next)
      scrollToIndex(next)
    },
    [scrollToIndex],
  )

  // Auto-advance one review every 3 seconds; resets on each step/manual
  // navigation and pauses while hovered, focused, touched, or hidden.
  useEffect(() => {
    if (paused || reducedMotion || isDesktop) {
      return
    }
    const id = window.setInterval(() => {
      if (!document.hidden) {
        goTo(activeIndex + 1)
      }
    }, AUTOSCROLL_MS)
    return () => window.clearInterval(id)
  }, [paused, reducedMotion, isDesktop, activeIndex, goTo])

  useEffect(
    () => () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
    },
    [],
  )

  function handleScroll() {
    if (rafRef.current !== null) {
      return
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      const container = scrollRef.current
      if (!container) {
        return
      }
      let nearest = 0
      let nearestDistance = Number.POSITIVE_INFINITY
      Array.from(container.children).forEach((child, i) => {
        const distance = Math.abs((child as HTMLElement).offsetLeft - container.scrollLeft)
        if (distance < nearestDistance) {
          nearestDistance = distance
          nearest = i
        }
      })
      setActiveIndex(nearest)
    })
  }

  return (
    <section aria-labelledby="testimonials-heading">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Loved by learners</p>
          <h2 id="testimonials-heading" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Small sessions, big progress
          </h2>
        </div>

        <div className="relative mt-10">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous review"
            className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background/90 shadow-sm backdrop-blur lg:hidden"
            onClick={() => goTo(activeIndex - 1)}
          >
            <ArrowLeft aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next review"
            className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-background/90 shadow-sm backdrop-blur lg:hidden"
            onClick={() => goTo(activeIndex + 1)}
          >
            <ArrowRight aria-hidden />
          </Button>

        <div
          ref={scrollRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Student and mentor testimonials"
          tabIndex={0}
          className="relative flex snap-x snap-mandatory gap-6 overflow-x-auto pb-2 [scrollbar-width:none] lg:grid lg:grid-cols-3 lg:overflow-visible lg:snap-none [&::-webkit-scrollbar]:hidden"
          onScroll={handleScroll}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          {testimonials.map((t, i) => (
            <Card
              key={t.name}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${testimonials.length}: ${t.name}`}
              className="flex w-full shrink-0 snap-start flex-col gap-4 py-5 lg:w-auto lg:snap-none"
            >
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <Quote className="size-5 text-primary" aria-hidden />
                <Stars />
              </CardHeader>
              <CardContent className="flex-1">
                <blockquote className="text-sm leading-relaxed text-foreground">“{t.quote}”</blockquote>
              </CardContent>
              <CardFooter className="items-center gap-3 border-t border-border pt-3">
                <Avatar className="size-9">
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

        <div className="mt-6 flex items-center justify-center gap-2 lg:hidden">
          {testimonials.map((t, i) => (
            <button
              key={t.name}
              type="button"
              aria-label={`Go to review ${i + 1}: ${t.name}`}
              aria-current={i === activeIndex || undefined}
              onClick={() => goTo(i)}
              className={cn(
                "h-2.5 rounded-full transition-all",
                i === activeIndex ? "w-6 bg-primary" : "w-2.5 bg-muted-foreground/30 hover:bg-muted-foreground/50",
              )}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export function CtaBanner() {
  return (
    <section aria-label="Get started with MentorChai" className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
      <div className="relative mx-auto max-w-7xl rounded-xl bg-primary px-5 py-10 text-center text-primary-foreground sm:px-12 sm:py-14">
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

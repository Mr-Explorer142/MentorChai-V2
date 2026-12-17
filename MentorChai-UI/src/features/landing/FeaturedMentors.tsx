import { ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { MentorCard, MentorCardSkeleton } from "@/features/mentors/MentorCard"
import { useMentors } from "@/features/mentors/api"

export function FeaturedMentors() {
  const { data, isLoading } = useMentors()

  return (
    <section id="mentors" aria-labelledby="mentors-heading" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">Featured mentors</p>
            <h2 id="mentors-heading" className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Learn from people who ship
            </h2>
            <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
              Top-rated mentors available for a short session this week.
            </p>
          </div>
          <Button asChild variant="outline" className="border-primary/40 text-primary hover:bg-secondary hover:text-secondary-foreground">
            <Link to="/mentors">
              View all mentors <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-6 min-[480px]:grid-cols-2 xl:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <MentorCardSkeleton key={i} />)
            : data?.mentors.slice(0, 4).map((mentor) => <MentorCard key={mentor.id} mentor={mentor} />)}
        </div>

        {data?.isFallback && (
          <p className="mt-4 text-xs text-muted-foreground" role="status">
            Showing sample mentors while the API is offline.
          </p>
        )}
      </div>
    </section>
  )
}

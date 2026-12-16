import { Award, GraduationCap, MessageSquareText, Star } from "lucide-react"
import { Link } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getInitials } from "@/lib/utils"
import type { Achievement, EducationEntry, Review } from "@/types/api"

import { educationLevelLabel } from "./api"
import { SectionCard } from "./SectionCard"

export function EducationTimeline({ entries }: { entries: EducationEntry[] }) {
  if (!entries || entries.length === 0) {
    return null
  }

  return (
    <SectionCard icon={GraduationCap} title="Education">
      <ol className="relative space-y-5 border-l-2 border-accent pl-6">
        {entries.map((entry, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[31px] top-1 size-3 rounded-full bg-accent ring-4 ring-card" aria-hidden />
            <p className="font-semibold">
              {educationLevelLabel(entry.level)}
              <span className="ml-2 text-sm font-normal text-muted-foreground">{entry.passing_year}</span>
            </p>
            <p className="text-sm text-primary">{entry.institution}</p>
            <p className="text-sm text-muted-foreground">Result: {entry.result}</p>
          </li>
        ))}
      </ol>
    </SectionCard>
  )
}

export function AchievementsGrid({ achievements }: { achievements: Achievement[] }) {
  if (!achievements || achievements.length === 0) {
    return null
  }

  return (
    <SectionCard icon={Award} title="Achievements">
      <ul className="grid gap-4 sm:grid-cols-2">
        {achievements.map((achievement) => (
          <li key={achievement.id} className="overflow-hidden rounded-lg border border-border">
            {achievement.image_url ? (
              <img src={achievement.image_url} alt={achievement.title} className="h-36 w-full object-cover" />
            ) : (
              <div className="flex h-24 items-center justify-center bg-secondary text-primary">
                <Award className="size-9" aria-hidden />
              </div>
            )}
            <div className="p-4">
              <p className="font-semibold">{achievement.title}</p>
              {achievement.description && (
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{achievement.description}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}

export function StarRow({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`Rated ${rating} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={i < rating ? "size-4 fill-accent text-accent" : "size-4 text-muted-foreground/40"}
          aria-hidden
        />
      ))}
    </span>
  )
}

export function ReviewsList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <SectionCard icon={MessageSquareText} title="Student reviews">
        <p className="py-2 text-center text-sm text-muted-foreground">
          No reviews yet — be the first to book a session.
        </p>
      </SectionCard>
    )
  }

  return (
    <SectionCard icon={MessageSquareText} title={`Student reviews (${reviews.length})`}>
      <ul className="divide-y divide-border">
        {reviews.map((review) => (
          <li key={review.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
            <Avatar className="size-10 shrink-0">
              <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
                {review.student ? getInitials(review.student.name) : "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {review.student ? (
                  <Link
                    to={`/students/${review.student.id}`}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {review.student.name}
                  </Link>
                ) : (
                  <span className="font-medium">Student</span>
                )}
                <StarRow rating={review.rating} />
                {review.created_at && (
                  <span className="text-xs text-muted-foreground">
                    {new Date(review.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
                  </span>
                )}
              </div>
              {review.comment && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">“{review.comment}”</p>}
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}

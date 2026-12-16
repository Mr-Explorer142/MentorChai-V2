import { ArrowRight, BadgeCheck, Clock, GraduationCap, Star } from "lucide-react"
import { Link } from "react-router-dom"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { PresenceDot } from "@/features/profile/ProfileBadges"
import { formatPrice, getInitials } from "@/lib/utils"
import type { Mentor } from "@/types/api"

export function MentorCard({ mentor }: { mentor: Mentor }) {
  const profilePath = mentor.id > 0 ? `/mentors/${mentor.id}` : "/mentors"

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-lg hover:shadow-primary/10">
      <CardHeader className="flex-row items-start gap-4 space-y-0">
        <div className="relative shrink-0">
          <Link to={profilePath} aria-label={`View ${mentor.name}'s profile`}>
            <Avatar className="size-14">
              <AvatarFallback className="bg-primary text-base font-semibold text-primary-foreground">
                {getInitials(mentor.name)}
              </AvatarFallback>
            </Avatar>
          </Link>
          <span
            className={`absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full ring-2 ring-card ${mentor.isOnline ? "bg-primary" : "bg-muted-foreground/50"}`}
            aria-hidden
          />
        </div>
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-semibold">
            <Link to={profilePath} className="truncate underline-offset-4 hover:text-primary hover:underline">
              {mentor.name}
            </Link>
            {mentor.isVerified && (
              <BadgeCheck className="size-4.5 shrink-0 text-primary" aria-label="Verified mentor" />
            )}
          </h3>
          <p className="truncate text-sm text-primary">{mentor.headline}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Star className="size-4 fill-accent text-accent" aria-hidden />
              <span className="font-medium text-foreground">
                {mentor.rating > 0 ? mentor.rating.toFixed(1) : "New"}
              </span>
              {mentor.reviewsCount > 0 && <span>({mentor.reviewsCount} reviews)</span>}
            </span>
            <PresenceDot isOnline={mentor.isOnline} />
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <GraduationCap className="size-3.5 text-primary" aria-hidden />
            {mentor.studentsTaught > 0
              ? `${mentor.studentsTaught} students taught`
              : "Just joined — no students yet"}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {mentor.bio && <p className="line-clamp-3 text-sm text-muted-foreground">{mentor.bio}</p>}
        <div className="flex flex-wrap gap-1.5">
          {mentor.expertise.slice(0, 4).map((skill) => (
            <Badge key={skill} variant="secondary" className="font-normal">
              {skill}
            </Badge>
          ))}
        </div>
      </CardContent>

      <CardFooter className="flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div>
          <span className="text-lg font-bold text-primary">{formatPrice(mentor.hourlyRate)}</span>
          <span className="text-sm text-muted-foreground"> /hr</span>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" aria-hidden /> 30-min sessions
          </p>
        </div>
        {mentor.isOnline ? (
          <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
            <Link to={`/mentors/${mentor.id}/book`} aria-label={`Book a session with ${mentor.name}`}>
              Book <ArrowRight aria-hidden />
            </Link>
          </Button>
        ) : (
          <Button
            disabled
            title="This mentor is currently offline"
            aria-label={`Booking unavailable — ${mentor.name} is offline`}
          >
            Book <ArrowRight aria-hidden />
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

export function MentorCardSkeleton() {
  return (
    <Card className="flex h-full flex-col" aria-hidden>
      <CardHeader className="flex-row items-start gap-4 space-y-0">
        <div className="size-14 shrink-0 animate-pulse rounded-full bg-muted" />
        <div className="w-full space-y-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-2">
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
        <div className="h-3 w-4/6 animate-pulse rounded bg-muted" />
      </CardContent>
      <CardFooter className="border-t border-border pt-4">
        <div className="h-8 w-24 animate-pulse rounded bg-muted" />
      </CardFooter>
    </Card>
  )
}

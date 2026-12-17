import { useQuery } from "@tanstack/react-query"
import { Briefcase, CalendarDays, Clock3, Pencil, Star, UserRound, UsersRound } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AvatarUploadButton } from "@/features/profile/AvatarUploadButton"
import { CoverPhotoControls } from "@/features/profile/CoverPhotoControls"
import { AchievementsGrid, EducationTimeline, ReviewsList } from "@/features/profile/PublicSections"
import { QuickFacts } from "@/features/profile/QuickFacts"
import { SectionCard } from "@/features/profile/SectionCard"
import { PresenceDot, VerifiedBadge } from "@/features/profile/ProfileBadges"
import { ProfileHeader } from "@/features/profile/ProfileHeader"
import { fetchMentorReviews, fetchPublicMentor, occupationLabel } from "@/features/profile/api"
import { formatPrice } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

export function MentorProfilePage() {
  const { id = "" } = useParams()
  const currentUser = useAuthStore((state) => state.user)

  const mentorQuery = useQuery({
    queryKey: ["mentor-profile", id],
    queryFn: () => fetchPublicMentor(id),
    retry: false,
  })
  const reviewsQuery = useQuery({
    queryKey: ["mentor-reviews", id],
    queryFn: () => fetchMentorReviews(id),
    enabled: mentorQuery.isSuccess,
    retry: false,
  })

  if (mentorQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8" aria-label="Loading profile">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </main>
    )
  }

  if (mentorQuery.isError || !mentorQuery.data) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Mentor not available yet</h1>
        <p className="mt-3 text-muted-foreground">
          This mentor hasn&apos;t completed verification, so their public profile isn&apos;t live.
          Browse other verified mentors meanwhile.
        </p>
        <Button asChild className="mt-8">
          <Link to="/mentors">Browse mentors</Link>
        </Button>
      </main>
    )
  }

  const user = mentorQuery.data
  const profile = user.profile ?? user.mentor_profile
  const isOwnProfile = currentUser?.id === user.id

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <ProfileHeader
        name={user.name}
        avatarUrl={profile?.avatar_url}
        coverUrl={profile?.cover_url}
        coverActions={
          isOwnProfile ? (
            <CoverPhotoControls
              hasCover={Boolean(profile?.cover_url)}
              onChanged={() => void mentorQuery.refetch()}
            />
          ) : undefined
        }
        avatarOverlay={isOwnProfile ? <AvatarUploadButton /> : undefined}
        badges={
          <>
            {profile?.is_verified ? <VerifiedBadge /> : null}
            <Badge variant="secondary">Mentor</Badge>
          </>
        }
        headline={
          profile?.headline ? (
            <p className="mt-1 text-base font-medium text-primary">{profile.headline}</p>
          ) : undefined
        }
        meta={
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Star className="size-4 fill-accent text-accent" aria-hidden />
              {profile && profile.rating > 0 ? profile.rating.toFixed(1) : "New mentor"}
              {typeof profile?.reviews_count === "number" && profile.reviews_count > 0
                ? ` (${profile.reviews_count} reviews)`
                : ""}
            </span>
            <PresenceDot isOnline={user.is_online} />
            <span>
              Member since{" "}
              {user.created_at
                ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })
                : "—"}
            </span>
          </div>
        }
        actions={
          isOwnProfile ? (
            <Button asChild>
              <Link to="/profile/edit">
                <Pencil aria-hidden /> Edit profile
              </Link>
            </Button>
          ) : undefined
        }
        footer={
          profile && profile.expertise.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border pt-4">
              {profile.expertise.map((skill) => (
                <Badge key={skill} variant="secondary" className="font-normal">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : undefined
        }
      />

      <div className="mt-6 flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Booking card: first on mobile, sticky rail top on desktop */}
        <div className="order-1 lg:order-none lg:col-start-2 lg:row-start-1">
          <div className="lg:sticky lg:top-24">
            <SectionCard
              icon={Clock3}
              title="Book a session"
              description="Real-time video session, pay per session."
            >
              <p>
                <span className="text-3xl font-bold tracking-tight text-primary">
                  {profile ? formatPrice(profile.hourly_rate) : "—"}
                </span>
                <span className="text-sm text-muted-foreground"> /hour</span>
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock3 className="size-4 shrink-0" aria-hidden />
                Sessions from 30 min up to 3 hours
              </p>
              {isOwnProfile ? (
                <>
                  <Button asChild className="mt-4 w-full">
                    <Link to="/profile/edit">
                      <Pencil aria-hidden /> Edit profile
                    </Link>
                  </Button>
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    This is how visitors see your profile.
                  </p>
                </>
              ) : user.is_online ? (
                <Button
                  asChild
                  className="mt-4 w-full bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
                >
                  <Link to={`/mentors/${user.id}/book`} aria-label={`Book a session with ${user.name}`}>
                    Book a session
                  </Link>
                </Button>
              ) : (
                <>
                  <Button disabled className="mt-4 w-full" title="This mentor is currently offline">
                    Book a session
                  </Button>
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    This mentor is currently offline.
                  </p>
                </>
              )}
            </SectionCard>
          </div>
        </div>

        <div className="order-2 space-y-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {profile?.bio && (
            <SectionCard icon={UserRound} title={`About ${user.name.split(" ")[0]}`}>
              <p className="leading-relaxed text-muted-foreground">{profile.bio}</p>
            </SectionCard>
          )}

          {profile && <EducationTimeline entries={profile.education_history ?? []} />}
          {profile && <AchievementsGrid achievements={profile.achievements ?? []} />}
          <ReviewsList reviews={reviewsQuery.data ?? []} />
        </div>

        <div className="order-3 lg:col-start-2 lg:row-start-2">
          <QuickFacts
            hasNidPhoto={profile?.has_nid_photo}
            hasOccupationProof={profile?.has_occupation_proof}
            items={[
              {
                icon: Star,
                label: "Average review",
                value:
                  profile && profile.rating > 0
                    ? `${profile.rating.toFixed(1)}/5${typeof profile.reviews_count === "number" && profile.reviews_count > 0 ? ` · ${profile.reviews_count} reviews` : ""}`
                    : "No reviews yet",
              },
              {
                icon: UsersRound,
                label: "Students taught",
                value:
                  user.students_taught && user.students_taught > 0
                    ? `${user.students_taught} students taught`
                    : "No students taught yet",
              },
              ...(profile?.occupation_type
                ? [
                    {
                      icon: Briefcase,
                      label: "Occupation",
                      value: (
                        <>
                          {occupationLabel(profile.occupation_type)}
                          {profile.occupation_detail ? (
                            <span className="block font-normal text-muted-foreground">
                              {profile.occupation_detail}
                            </span>
                          ) : null}
                        </>
                      ),
                    },
                  ]
                : []),
              ...(profile?.working_days && profile.working_days.length > 0
                ? [
                    {
                      icon: CalendarDays,
                      label: "Available",
                      value: profile.working_days.join(", "),
                    },
                  ]
                : []),
              ...(profile?.preferred_working_hours_from
                ? [
                    {
                      icon: Clock3,
                      label: "Working hours",
                      value: `${profile.preferred_working_hours_from} – ${profile.preferred_working_hours_to}`,
                    },
                  ]
                : []),
              {
                icon: CalendarDays,
                label: "Member since",
                value: user.created_at
                  ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })
                  : "—",
              },
            ]}
          />
        </div>
      </div>
    </main>
  )
}

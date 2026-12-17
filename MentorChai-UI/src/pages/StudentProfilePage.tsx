import { useQuery } from "@tanstack/react-query"
import { BookOpenCheck, Briefcase, CalendarDays, GraduationCap, Library, MessageSquareText, Pencil, Target, UserRound } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AvatarUploadButton } from "@/features/profile/AvatarUploadButton"
import { CoverPhotoControls } from "@/features/profile/CoverPhotoControls"
import { StarRow } from "@/features/profile/PublicSections"
import { PresenceDot } from "@/features/profile/ProfileBadges"
import { ProfileHeader } from "@/features/profile/ProfileHeader"
import { QuickFacts } from "@/features/profile/QuickFacts"
import { SectionCard } from "@/features/profile/SectionCard"
import {
  educationLevelLabel,
  fetchPublicStudent,
  fetchStudentReviews,
  occupationLabel,
} from "@/features/profile/api"
import { useAuthStore } from "@/stores/auth-store"

export function StudentProfilePage() {
  const { id = "" } = useParams()
  const currentUser = useAuthStore((state) => state.user)

  const studentQuery = useQuery({
    queryKey: ["student-profile", id],
    queryFn: () => fetchPublicStudent(id),
    retry: false,
  })
  const reviewsQuery = useQuery({
    queryKey: ["student-reviews", id],
    queryFn: () => fetchStudentReviews(id),
    enabled: studentQuery.isSuccess,
    retry: false,
  })

  if (studentQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8" aria-label="Loading profile">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </main>
    )
  }

  if (studentQuery.isError || !studentQuery.data) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Student not found</h1>
        <p className="mt-3 text-muted-foreground">This profile doesn&apos;t exist or isn&apos;t public.</p>
        <Button asChild className="mt-8">
          <Link to="/mentors">Browse mentors</Link>
        </Button>
      </main>
    )
  }

  const { user, stats } = studentQuery.data
  const profile = user.student_profile
  const isOwnProfile = currentUser?.id === user.id
  const reviews = reviewsQuery.data ?? []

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
              onChanged={() => void studentQuery.refetch()}
            />
          ) : undefined
        }
        fallbackClassName="bg-secondary text-secondary-foreground"
        avatarOverlay={isOwnProfile ? <AvatarUploadButton /> : undefined}
        badges={
          <>
            <Badge variant="secondary">Student</Badge>
            <PresenceDot isOnline={user.is_online} />
          </>
        }
        headline={
          <p className="mt-1 text-sm text-muted-foreground">
            {profile?.institution_name
              ? `${educationLevelLabel(profile.current_education_level)} · ${profile.institution_name}`
              : "MentorChai student"}
          </p>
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
          <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
            <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Sessions completed
              </dt>
              <dd className="mt-0.5 font-semibold">{stats.sessions_completed}</dd>
            </div>
            <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Sessions booked
              </dt>
              <dd className="mt-0.5 font-semibold">{stats.sessions_booked}</dd>
            </div>
            <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Member since
              </dt>
              <dd className="mt-0.5 truncate font-semibold">
                {user.created_at
                  ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })
                  : "—"}
              </dd>
            </div>
          </dl>
        }
      />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {(profile?.bio || profile?.learning_goals) && (
            <SectionCard icon={UserRound} title={`About ${user.name.split(" ")[0]}`}>
              <div className="space-y-4">
                {profile?.bio && <p className="leading-relaxed text-muted-foreground">{profile.bio}</p>}
                {profile?.learning_goals && (
                  <div className="rounded-xl bg-secondary/60 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                      <Target className="size-4" aria-hidden /> Learning goals
                    </p>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">{profile.learning_goals}</p>
                  </div>
                )}
              </div>
            </SectionCard>
          )}

          <SectionCard icon={MessageSquareText} title={`Reviews written (${reviews.length})`}>
            <div>
              {reviews.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No reviews yet — completed sessions will appear here.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {reviews.map((review) => (
                    <li key={review.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {review.mentor ? (
                          <Link
                            to={`/mentors/${review.mentor.id}`}
                            className="font-medium text-primary underline-offset-4 hover:underline"
                          >
                            {review.mentor.name}
                          </Link>
                        ) : (
                          <span className="font-medium">Mentor</span>
                        )}
                        <StarRow rating={review.rating} />
                      </div>
                      {review.comment && (
                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">“{review.comment}”</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </SectionCard>
        </div>

        <aside className="lg:sticky lg:top-24">
          <QuickFacts
            hasNidPhoto={profile?.has_nid_photo}
            hasOccupationProof={profile?.has_occupation_proof}
            items={[
              ...(profile?.current_education_level
                ? [
                    {
                      icon: GraduationCap,
                      label: "Study level",
                      value: educationLevelLabel(profile.current_education_level),
                    },
                  ]
                : []),
              ...(profile?.institution_name
                ? [{ icon: Library, label: "Institution", value: profile.institution_name }]
                : []),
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
              {
                icon: BookOpenCheck,
                label: "Sessions completed",
                value: `${stats.sessions_completed} ${stats.sessions_completed === 1 ? "session" : "sessions"}`,
              },
              {
                icon: CalendarDays,
                label: "Member since",
                value: user.created_at
                  ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })
                  : "—",
              },
            ]}
          />
        </aside>
      </div>
    </main>
  )
}

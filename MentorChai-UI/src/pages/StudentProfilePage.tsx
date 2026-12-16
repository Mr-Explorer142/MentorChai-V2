import { useQuery } from "@tanstack/react-query"
import { Link, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { StarRow } from "@/features/profile/PublicSections"
import { PresenceDot } from "@/features/profile/ProfileBadges"
import {
  educationLevelLabel,
  fetchPublicStudent,
  fetchStudentReviews,
  occupationLabel,
} from "@/features/profile/api"
import { getInitials } from "@/lib/utils"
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
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6" aria-label="Loading profile">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </main>
    )
  }

  if (studentQuery.isError || !studentQuery.data) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Student not found</h1>
        <p className="mt-3 text-muted-foreground">This profile doesn&apos;t exist or isn&apos;t public.</p>
        <Button asChild className="mt-8 bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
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
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary to-accent sm:h-28" aria-hidden />
        <CardContent className="pt-0">
          <div className="flex flex-wrap items-end gap-4">
            <Avatar className="size-24 border-4 border-card shadow-lg">
              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={user.name} />}
              <AvatarFallback className="bg-secondary text-2xl font-bold text-secondary-foreground">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight">{user.name}</h1>
                <Badge variant="secondary">Student</Badge>
                <PresenceDot isOnline={user.is_online} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {profile?.institution_name
                  ? `${educationLevelLabel(profile.current_education_level)} · ${profile.institution_name}`
                  : "MentorChai student"}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {stats.sessions_completed} sessions completed · member since{" "}
                {user.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}
              </p>
            </div>
            {isOwnProfile && (
              <Button asChild variant="outline" className="mb-1">
                <Link to="/profile">Edit my profile</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {(profile?.bio || profile?.learning_goals) && (
            <Card>
              <CardHeader>
                <CardTitle>About {user.name.split(" ")[0]}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {profile?.bio && <p className="leading-relaxed text-muted-foreground">{profile.bio}</p>}
                {profile?.learning_goals && (
                  <div>
                    <p className="text-sm font-semibold text-primary">Learning goals</p>
                    <p className="mt-1 leading-relaxed text-muted-foreground">{profile.learning_goals}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Reviews written ({reviews.length})</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick facts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {profile?.current_education_level && (
                <p>
                  <span className="text-muted-foreground">Study level: </span>
                  {educationLevelLabel(profile.current_education_level)}
                </p>
              )}
              {profile?.institution_name && (
                <p>
                  <span className="text-muted-foreground">Institution: </span>
                  {profile.institution_name}
                </p>
              )}
              {profile?.occupation_type && (
                <p>
                  <span className="text-muted-foreground">Occupation: </span>
                  {occupationLabel(profile.occupation_type)}
                  {profile.occupation_detail && (
                    <span className="block text-muted-foreground">{profile.occupation_detail}</span>
                  )}
                </p>
              )}
              {profile?.has_nid_photo && (
                <p className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-primary" aria-hidden /> NID verified
                </p>
              )}
              {profile?.has_occupation_proof && (
                <p className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-primary" aria-hidden /> Occupation ID verified
                </p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  )
}

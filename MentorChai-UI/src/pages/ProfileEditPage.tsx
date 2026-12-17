import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ExternalLink } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fetchMe } from "@/features/auth/api"
import { AchievementsSection } from "@/features/profile/AchievementsSection"
import { AvatarUploadButton } from "@/features/profile/AvatarUploadButton"
import { DocumentsSection } from "@/features/profile/DocumentsSection"
import {
  MentorAboutForm,
  MentorEducationForm,
  MentorWorkForm,
} from "@/features/profile/MentorEditForms"
import { CompletionCard, PresenceDot, VerifiedBadge } from "@/features/profile/ProfileBadges"
import { StudentEditForm } from "@/features/profile/StudentEditForm"
import { getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

export function ProfileEditPage() {
  const storeUser = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const token = useAuthStore((state) => state.token)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: me, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const user = await fetchMe()
      setUser(user)
      return user
    },
    enabled: Boolean(token),
  })

  const user = me ?? storeUser

  function refreshProfile() {
    void queryClient.invalidateQueries({ queryKey: ["me"] })
    void queryClient.invalidateQueries({ queryKey: ["mentors"] })
  }

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </main>
    )
  }

  const isMentor = user.role === "mentor"
  const mentorProfile = user.mentor_profile ?? user.profile ?? null
  const studentProfile = user.student_profile ?? null
  const avatarUrl = isMentor ? mentorProfile?.avatar_url : studentProfile?.avatar_url
  const publicPath = isMentor ? `/mentors/${user.id}` : `/students/${user.id}`

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <Card className="shadow-sm">
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Avatar className="size-20 ring-1 ring-border">
                {avatarUrl && <AvatarImage src={avatarUrl} alt={user.name} />}
                <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <AvatarUploadButton onChanged={refreshProfile} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
                {isMentor && mentorProfile?.is_verified && <VerifiedBadge />}
                <Badge variant="secondary" className="capitalize">{user.role}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {isMentor ? mentorProfile?.headline : studentProfile?.institution_name}
                {isMentor && !mentorProfile?.headline ? user.email : ""}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <PresenceDot isOnline={user.is_online} />
                <span className="text-xs text-muted-foreground">
                  Member since {user.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>
              <Button asChild>
                <Link to={publicPath}>
                  <ExternalLink aria-hidden /> View public profile
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="mt-6 space-y-4" aria-label="Loading profile">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!isLoading && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Rail: completion + account facts (stacks above tabs on mobile) */}
          <div className="space-y-6">
            {isMentor && mentorProfile && <CompletionCard profile={mentorProfile} />}

            <Card className="shadow-sm">
              <CardContent>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Account type</dt>
                    <dd className="mt-0.5 font-medium capitalize">{user.role}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Email</dt>
                    <dd className="mt-0.5 truncate font-medium">{user.email}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Member since</dt>
                    <dd className="mt-0.5 font-medium">
                      {user.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Status</dt>
                    <dd className="mt-0.5">
                      <PresenceDot isOnline={user.is_online} />
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>

          <div className="min-w-0">
            <Tabs defaultValue="about" className="w-full">
              <TabsList className="flex w-full overflow-x-auto sm:w-auto" aria-label="Profile sections">
                <TabsTrigger value="about">{isMentor ? "About" : "Profile"}</TabsTrigger>
                {isMentor && <TabsTrigger value="education">Education</TabsTrigger>}
                {isMentor && <TabsTrigger value="work">Work & hours</TabsTrigger>}
                {isMentor && <TabsTrigger value="achievements">Achievements</TabsTrigger>}
                <TabsTrigger value="documents">Documents</TabsTrigger>
              </TabsList>

              <TabsContent value="about" className="mt-5">
                {isMentor && mentorProfile ? (
                  <MentorAboutForm profile={mentorProfile} onChanged={refreshProfile} />
                ) : studentProfile ? (
                  <StudentEditForm profile={studentProfile} onChanged={refreshProfile} />
                ) : (
                  <p className="text-sm text-muted-foreground">Your profile is still being created…</p>
                )}
              </TabsContent>

              {isMentor && mentorProfile && (
                <>
                  <TabsContent value="education" className="mt-5">
                    <MentorEducationForm profile={mentorProfile} onChanged={refreshProfile} />
                  </TabsContent>
                  <TabsContent value="work" className="mt-5">
                    <MentorWorkForm profile={mentorProfile} onChanged={refreshProfile} />
                  </TabsContent>
                  <TabsContent value="achievements" className="mt-5">
                    <AchievementsSection achievements={mentorProfile.achievements ?? []} onChanged={refreshProfile} />
                  </TabsContent>
                </>
              )}

              <TabsContent value="documents" className="mt-5">
                <DocumentsSection
                  hasNid={Boolean(mentorProfile?.has_nid_photo ?? studentProfile?.has_nid_photo)}
                  hasOccupationProof={Boolean(
                    mentorProfile?.has_occupation_proof ?? studentProfile?.has_occupation_proof,
                  )}
                  occupationType={(mentorProfile?.occupation_type ?? studentProfile?.occupation_type) as never}
                  onChanged={refreshProfile}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}
    </main>
  )
}

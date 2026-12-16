import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Camera, ExternalLink } from "lucide-react"
import { useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fetchMe } from "@/features/auth/api"
import { AchievementsSection } from "@/features/profile/AchievementsSection"
import { DocumentsSection } from "@/features/profile/DocumentsSection"
import {
  MentorAboutForm,
  MentorEducationForm,
  MentorWorkForm,
} from "@/features/profile/MentorEditForms"
import { CompletionCard, PresenceDot, VerifiedBadge } from "@/features/profile/ProfileBadges"
import { StudentEditForm } from "@/features/profile/StudentEditForm"
import { uploadAvatar } from "@/features/profile/api"
import { getApiErrorMessage } from "@/lib/api-client"
import { getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

export function ProfilePage() {
  const storeUser = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const token = useAuthStore((state) => state.token)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const avatarInputRef = useRef<HTMLInputElement>(null)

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
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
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

  async function handleAvatar(file: File | undefined) {
    if (!file) return
    try {
      await uploadAvatar(file)
      toast.success("Profile photo updated.")
      refreshProfile()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Photo upload failed."))
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary to-accent sm:h-28" aria-hidden />
        <CardContent className="relative pt-0">
          <div className="flex flex-wrap items-end gap-4">
            <div className="relative -mt-12">
              <Avatar className="size-24 border-4 border-card shadow-lg">
                {avatarUrl && <AvatarImage src={avatarUrl} alt={user.name} />}
                <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <Button
                type="button"
                size="icon"
                className="absolute -bottom-1 -right-1 size-8 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
                aria-label="Upload profile photo"
                onClick={() => avatarInputRef.current?.click()}
              >
                <Camera className="size-4" aria-hidden />
              </Button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                aria-hidden
                tabIndex={-1}
                onChange={(e) => void handleAvatar(e.target.files?.[0])}
              />
            </div>
            <div className="min-w-0 flex-1 pb-1">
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
            <div className="flex flex-wrap gap-2 pb-1">
              <Button type="button" variant="outline" onClick={() => navigate("/dashboard")}>
                Dashboard
              </Button>
              <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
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

      {!isLoading && isMentor && mentorProfile && (
        <div className="mt-6">
          <CompletionCard profile={mentorProfile} />
        </div>
      )}

      {!isLoading && (
        <Tabs defaultValue="about" className="mt-6">
          <TabsList className="flex w-full overflow-x-auto sm:w-auto" aria-label="Profile sections">
            <TabsTrigger value="about">About</TabsTrigger>
            {isMentor && <TabsTrigger value="education">Education</TabsTrigger>}
            <TabsTrigger value="work">{isMentor ? "Work & hours" : "Education & work"}</TabsTrigger>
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

          {!isMentor && (
            <TabsContent value="work" className="mt-5">
              {studentProfile ? (
                <StudentEditForm profile={studentProfile} onChanged={refreshProfile} />
              ) : (
                <p className="text-sm text-muted-foreground">Student profile not found.</p>
              )}
            </TabsContent>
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
      )}
    </main>
  )
}

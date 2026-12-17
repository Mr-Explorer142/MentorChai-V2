import { Navigate } from "react-router-dom"

import { Skeleton } from "@/components/ui/skeleton"
import { useAuthStore } from "@/stores/auth-store"

/**
 * `/profile` lands on your own public profile (mentors → /mentors/:id,
 * students → /students/:id). Editing lives at `/profile/edit`, linked from
 * the "Edit profile" button on the public profile itself.
 */
export function ProfilePage() {
  const user = useAuthStore((state) => state.user)

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8" aria-label="Loading profile">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="mt-6 h-64 w-full" />
      </main>
    )
  }

  const publicPath = user.role === "mentor" ? `/mentors/${user.id}` : `/students/${user.id}`

  return <Navigate to={publicPath} replace />
}

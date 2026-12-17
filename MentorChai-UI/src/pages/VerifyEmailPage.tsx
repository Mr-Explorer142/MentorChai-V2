import { MailCheck } from "lucide-react"
import { Navigate } from "react-router-dom"

import { VerifyEmailForm } from "@/features/auth/VerifyEmailForm"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuthStore } from "@/stores/auth-store"

export function VerifyEmailPage() {
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (user?.email_verified) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-14 sm:px-6">
      <Card className="w-full shadow-lg shadow-primary/5">
        <CardHeader className="items-center text-center">
          <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <MailCheck className="size-6" aria-hidden />
          </span>
          <CardTitle className="text-2xl">Verify your email</CardTitle>
          <CardDescription>Enter the 6-digit code we sent you to unlock MentorChai.</CardDescription>
        </CardHeader>
        <CardContent>
          <VerifyEmailForm />
        </CardContent>
      </Card>
    </main>
  )
}

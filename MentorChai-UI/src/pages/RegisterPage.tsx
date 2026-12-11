import { UserRoundPlus } from "lucide-react"

import { RegisterForm } from "@/features/auth/RegisterForm"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function RegisterPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-14 sm:px-6">
      <Card className="w-full shadow-lg shadow-primary/5">
        <CardHeader className="items-center text-center">
          <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <UserRoundPlus className="size-6" aria-hidden />
          </span>
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>Learn live with a mentor, or start teaching.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm />
        </CardContent>
      </Card>
    </main>
  )
}

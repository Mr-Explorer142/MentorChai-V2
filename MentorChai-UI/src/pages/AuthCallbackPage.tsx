import { useEffect, useRef } from "react"
import { Loader2 } from "lucide-react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { exchangeSocialCode } from "@/features/auth/api"
import { useAuthStore } from "@/stores/auth-store"

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const setSession = useAuthStore((state) => state.setSession)
  const attempted = useRef(false)

  useEffect(() => {
    if (attempted.current) {
      return
    }
    attempted.current = true

    const code = searchParams.get("code")

    if (!code) {
      toast.error("Social sign-in failed. Please try again.")
      navigate("/login", { replace: true })
      return
    }

    exchangeSocialCode(code)
      .then((result) => {
        setSession(result.data, result.token)
        toast.success(`Welcome, ${result.data.name.split(" ")[0]}!`)
        navigate("/dashboard", { replace: true })
      })
      .catch(() => {
        toast.error("This sign-in link has expired. Please try again.")
        navigate("/login", { replace: true })
      })
  }, [navigate, searchParams, setSession])

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-14 text-center">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <p className="text-sm text-muted-foreground">Signing you in…</p>
    </main>
  )
}

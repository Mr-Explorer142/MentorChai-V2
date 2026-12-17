import { useEffect, useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, LogIn } from "lucide-react"
import { useForm } from "react-hook-form"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { getApiErrorMessage } from "@/lib/api-client"
import { useAuthStore } from "@/stores/auth-store"

import { loginRequest } from "./api"
import { loginSchema, type LoginFormValues } from "./schemas"
import { SocialAuthButtons } from "./SocialAuthButtons"

const SOCIAL_ERROR_MESSAGES: Record<string, string> = {
  social_failed: "Social sign-in failed. Please try again.",
  social_email_missing: "We couldn't get an email from your provider. Make sure your email is public, or sign in with your password.",
}

export function LoginForm() {
  const navigate = useNavigate()
  const setSession = useAuthStore((state) => state.setSession)
  const [searchParams] = useSearchParams()
  const shownSocialError = useRef(false)

  useEffect(() => {
    const error = searchParams.get("auth_error")
    if (error && !shownSocialError.current) {
      shownSocialError.current = true
      toast.error(SOCIAL_ERROR_MESSAGES[error] ?? "Social sign-in failed. Please try again.")
    }
  }, [searchParams])

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  })

  const isSubmitting = form.formState.isSubmitting
  const remember = form.watch("remember")

  async function onSubmit(values: LoginFormValues) {
    try {
      const result = await loginRequest(values)
      setSession(result.data, result.token)
      if (result.needs_email_verification) {
        toast.warning("Please verify your email to continue.")
        navigate("/verify-email", { replace: true })
        return
      }
      toast.success(`Welcome back, ${result.data.name.split(" ")[0]}!`)
      navigate("/dashboard", { replace: true })
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Login failed. Please try again."))
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="you@example.com" autoComplete="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="remember"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center gap-2 space-y-0">
              <FormControl>
                <input
                  id="remember-me"
                  type="checkbox"
                  className="size-4 rounded accent-teal-600"
                  checked={field.value}
                  onChange={(event) => field.onChange(event.target.checked)}
                  ref={field.ref}
                  name={field.name}
                />
              </FormControl>
              <label htmlFor="remember-me" className="cursor-pointer text-sm text-muted-foreground">
                Remember me for 30 days
              </label>
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : <LogIn aria-hidden />}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>

        <SocialAuthButtons remember={remember} />

        <p className="text-center text-sm text-muted-foreground">
          No account yet?{" "}
          <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Create one
          </Link>
        </p>

        <div className="rounded-lg bg-muted px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Demo accounts:</span>{" "}
          mentor@mentorchai.test / student@mentorchai.test — password:{" "}
          <span className="font-mono">password</span>
        </div>
      </form>
    </Form>
  )
}

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, UserRoundPlus } from "lucide-react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getApiErrorMessage } from "@/lib/api-client"
import { useAuthStore } from "@/stores/auth-store"

import { registerRequest } from "./api"
import { SocialAuthButtons } from "./SocialAuthButtons"
import { registerSchema, type RegisterFormValues } from "./schemas"

export function RegisterForm() {
  const navigate = useNavigate()
  const setSession = useAuthStore((state) => state.setSession)

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      password_confirmation: "",
      role: "student",
      headline: "",
      hourly_rate: "",
    },
  })

  const isSubmitting = form.formState.isSubmitting
  const role = form.watch("role")

  async function onSubmit(values: RegisterFormValues) {
    try {
      const result = await registerRequest({
        name: values.name,
        email: values.email,
        password: values.password,
        password_confirmation: values.password_confirmation,
        role: values.role,
        headline: values.role === "mentor" ? values.headline : undefined,
        hourly_rate:
          values.role === "mentor" && values.hourly_rate
            ? Number(values.hourly_rate)
            : undefined,
      })
      setSession(result.data, result.token)
      if (result.needs_email_verification) {
        toast.success("Account created — check your email for the verification code.")
        navigate("/verify-email", { replace: true })
        return
      }
      toast.success("Account created — welcome to MentorChai!")
      navigate("/dashboard", { replace: true })
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Registration failed. Please try again."))
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>I am a…</FormLabel>
              <FormControl>
                <Tabs
                  value={field.value}
                  onValueChange={(value) => field.onChange(value)}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-2" aria-label="Account type">
                    <TabsTrigger value="student">Student</TabsTrigger>
                    <TabsTrigger value="mentor">Mentor</TabsTrigger>
                  </TabsList>
                </Tabs>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input placeholder="Your name" autoComplete="name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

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

        {role === "mentor" && (
          <div className="space-y-5 rounded-lg border border-border bg-secondary/50 p-4">
            <FormField
              control={form.control}
              name="headline"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mentor headline</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Senior Laravel Developer" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="hourly_rate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hourly rate (BDT ৳, optional)</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" step="1" placeholder="20" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password_confirmation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : <UserRoundPlus aria-hidden />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>

        <SocialAuthButtons role={role} remember />

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </Form>
  )
}

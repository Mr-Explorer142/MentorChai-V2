import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, MailCheck } from "lucide-react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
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

import { resendVerificationRequest, verifyEmailRequest } from "./api"
import { verifyEmailSchema, type VerifyEmailFormValues } from "./schemas"

export function VerifyEmailForm() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [isResending, setIsResending] = useState(false)

  const form = useForm<VerifyEmailFormValues>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: "" },
  })

  useEffect(() => {
    if (resendCooldown <= 0) {
      return
    }
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => Math.max(0, seconds - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldown > 0])

  const isSubmitting = form.formState.isSubmitting

  async function onSubmit(values: VerifyEmailFormValues) {
    try {
      const result = await verifyEmailRequest(values.code)
      setUser(result.data)
      toast.success("Email verified — welcome to MentorChai!")
      navigate("/dashboard", { replace: true })
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Verification failed. Please try again."))
    }
  }

  async function onResend() {
    setIsResending(true)
    try {
      const result = await resendVerificationRequest()
      toast.success(result.message)
      setResendCooldown(60)
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not resend the code. Please try again."))
      setResendCooldown(60)
    } finally {
      setIsResending(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <p className="text-center text-sm text-muted-foreground">
          We sent a 6-digit code to{" "}
          <span className="font-medium text-foreground">{user?.email ?? "your email"}</span>.
          It expires in 5 minutes.
        </p>

        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Verification code</FormLabel>
              <FormControl>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  className="text-center text-lg tracking-[0.5em]"
                  {...field}
                  onChange={(event) =>
                    field.onChange(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : <MailCheck aria-hidden />}
          {isSubmitting ? "Verifying…" : "Verify email"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Didn&apos;t get the code?{" "}
          <button
            type="button"
            onClick={onResend}
            disabled={isResending || resendCooldown > 0}
            className="font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
          </button>
        </p>
      </form>
    </Form>
  )
}

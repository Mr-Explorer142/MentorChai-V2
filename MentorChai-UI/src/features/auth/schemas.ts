import { z } from "zod"

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean(),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    password_confirmation: z.string().min(1, "Please confirm your password"),
    role: z.enum(["mentor", "student"], {
      message: "Please choose whether you are a mentor or a student",
    }),
    headline: z.string().optional(),
    hourly_rate: z.string().optional(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  })
  .superRefine((data, ctx) => {
    if (data.role === "mentor" && !data.headline?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Mentors need a headline (e.g. Senior Laravel Developer)",
        path: ["headline"],
      })
    }
  })

export type RegisterFormValues = z.infer<typeof registerSchema>

export const verifyEmailSchema = z.object({
  code: z
    .string()
    .regex(/^\d{6}$/, "Please enter the 6-digit code from your email"),
})

export type VerifyEmailFormValues = z.infer<typeof verifyEmailSchema>

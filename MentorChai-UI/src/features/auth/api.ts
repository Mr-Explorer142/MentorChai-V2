import { apiClient } from "@/lib/api-client"
import type { AuthResponse, VerifyEmailResponse } from "@/types/api"

export interface LoginPayload {
  email: string
  password: string
  remember?: boolean
}

export type SocialProvider = "google" | "github"

function apiBaseUrl(): string {
  const base = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1"
  return base.replace(/\/api\/v1\/?$/, "").replace(/\/$/, "")
}

/** Full-page redirect target for the Laravel Socialite flow on the API origin. */
export function socialAuthUrl(
  provider: SocialProvider,
  options: { role?: "mentor" | "student"; remember?: boolean } = {},
): string {
  const params = new URLSearchParams()
  params.set("role", options.role ?? "student")
  params.set("remember", options.remember === false ? "0" : "1")
  return `${apiBaseUrl()}/auth/${provider}/redirect?${params.toString()}`
}

export async function exchangeSocialCode(code: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/social/exchange", { code })
  return data
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
  role: "mentor" | "student"
  headline?: string
  hourly_rate?: number
}

export async function loginRequest(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/login", payload)
  return data
}

export async function registerRequest(payload: RegisterPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/register", payload)
  return data
}

export async function verifyEmailRequest(code: string): Promise<VerifyEmailResponse> {
  const { data } = await apiClient.post<VerifyEmailResponse>("/auth/verify-email", { code })
  return data
}

export async function resendVerificationRequest(): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>("/auth/resend-verification")
  return data
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post("/auth/logout")
}

export async function fetchMe(): Promise<AuthResponse["data"]> {
  const { data } = await apiClient.get<{ data: AuthResponse["data"] }>("/auth/me")
  return data.data
}

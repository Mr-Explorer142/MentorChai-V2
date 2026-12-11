import { apiClient } from "@/lib/api-client"
import type { AuthResponse } from "@/types/api"

export interface LoginPayload {
  email: string
  password: string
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

export async function logoutRequest(): Promise<void> {
  await apiClient.post("/auth/logout")
}

export async function fetchMe(): Promise<AuthResponse["data"]> {
  const { data } = await apiClient.get<{ data: AuthResponse["data"] }>("/auth/me")
  return data.data
}

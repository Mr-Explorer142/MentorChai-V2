import axios, { type AxiosError } from "axios"

import { useAuthStore } from "@/stores/auth-store"

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1"

export const apiClient = axios.create({
  baseURL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
})

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clearSession()
      if (window.location.pathname !== "/login") {
        window.location.assign("/login")
      }
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined
    if (data?.errors) {
      const first = Object.values(data.errors)[0]?.[0]
      if (first) {
        return first
      }
    }
    if (data?.message) {
      return data.message
    }
    if (error.code === "ERR_NETWORK") {
      return "Cannot reach the API. Is the Laravel server running on port 8000?"
    }
  }
  return fallback
}

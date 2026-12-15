import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/lib/api-client"
import type { Mentor, PaginatedResponse, User } from "@/types/api"

import { fallbackMentors } from "./fallback"

export interface MentorFilters {
  search?: string
  topic?: string
  institution?: string
  minPrice?: number
  maxPrice?: number
  minRating?: number
  status?: "online" | "offline"
  sort?: "newest" | "price_asc" | "price_desc" | "rating_desc" | "students_desc"
}

export interface MentorMeta {
  topics: string[]
  institutions: string[]
  priceBounds: { min: number | null; max: number | null }
}

export function mapUserToMentor(user: User, studentsTaught = 0): Mentor {
  const profile = user.profile ?? user.mentor_profile
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    headline: profile?.headline ?? "Mentor",
    bio: profile?.bio ?? null,
    expertise: profile?.expertise ?? [],
    hourlyRate: profile?.hourly_rate ?? 0,
    rating: profile?.rating ?? 0,
    reviewsCount: profile?.reviews_count ?? 0,
    isVerified: profile?.is_verified ?? false,
    isOnline: user.is_online ?? false,
    studentsTaught,
    institutions: [...new Set((profile?.education_history ?? []).map((e) => e.institution).filter(Boolean))],
  }
}

interface MentorListUser extends User {
  students_taught?: number
}

export async function fetchMentors(filters: MentorFilters = {}): Promise<Mentor[]> {
  const params: Record<string, string | number | undefined> = {
    search: filters.search || undefined,
    topic: filters.topic || undefined,
    institution: filters.institution || undefined,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    min_rating: filters.minRating,
    status: filters.status,
    sort: filters.sort,
  }
  const { data } = await apiClient.get<PaginatedResponse<MentorListUser>>("/mentors", { params })
  return data.data.map((user) => mapUserToMentor(user, user.students_taught ?? 0))
}

export async function fetchMentorMeta(): Promise<MentorMeta> {
  const { data } = await apiClient.get<{
    data: { topics: string[]; institutions: string[]; price_bounds: { min: number | null; max: number | null } }
  }>("/mentors/meta")
  return {
    topics: data.data.topics,
    institutions: data.data.institutions,
    priceBounds: data.data.price_bounds,
  }
}

export function fallbackMeta(): MentorMeta {
  return {
    topics: [...new Set(fallbackMentors.flatMap((m) => m.expertise))].sort(),
    institutions: [...new Set(fallbackMentors.flatMap((m) => m.institutions))].sort(),
    priceBounds: {
      min: Math.min(...fallbackMentors.map((m) => m.hourlyRate)),
      max: Math.max(...fallbackMentors.map((m) => m.hourlyRate)),
    },
  }
}

/** Client-side filtering so filters still work offline against fallback data. */
export function applyFiltersLocally(mentors: Mentor[], filters: MentorFilters): Mentor[] {
  let result = mentors

  if (filters.search) {
    const q = filters.search.toLowerCase()
    result = result.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.headline.toLowerCase().includes(q) ||
        m.expertise.some((t) => t.toLowerCase().includes(q)),
    )
  }
  if (filters.topic) {
    result = result.filter((m) => m.expertise.some((t) => t.toLowerCase().includes(filters.topic!.toLowerCase())))
  }
  if (filters.institution) {
    result = result.filter((m) => m.institutions.some((i) => i.toLowerCase().includes(filters.institution!.toLowerCase())))
  }
  if (filters.minPrice !== undefined) result = result.filter((m) => m.hourlyRate >= filters.minPrice!)
  if (filters.maxPrice !== undefined) result = result.filter((m) => m.hourlyRate <= filters.maxPrice!)
  if (filters.minRating !== undefined) result = result.filter((m) => m.rating >= filters.minRating!)
  if (filters.status === "online") result = result.filter((m) => m.isOnline)
  if (filters.status === "offline") result = result.filter((m) => !m.isOnline)

  const sorted = [...result]
  switch (filters.sort) {
    case "price_asc":
      sorted.sort((a, b) => a.hourlyRate - b.hourlyRate)
      break
    case "price_desc":
      sorted.sort((a, b) => b.hourlyRate - a.hourlyRate)
      break
    case "rating_desc":
      sorted.sort((a, b) => b.rating - a.rating)
      break
    case "students_desc":
      sorted.sort((a, b) => b.studentsTaught - a.studentsTaught)
      break
  }
  // Online mentors first (mirrors the API ordering); Array.sort is stable,
  // so the selected sort order is preserved within each group.
  sorted.sort((a, b) => Number(b.isOnline) - Number(a.isOnline))
  return sorted
}

export interface MentorsResult {
  mentors: Mentor[]
  isFallback: boolean
}

export function useMentors(filters: MentorFilters = {}) {
  const key = JSON.stringify(filters)
  return useQuery<MentorsResult>({
    queryKey: ["mentors", key],
    queryFn: async () => {
      try {
        const mentors = await fetchMentors(filters)
        return mentors.length > 0
          ? { mentors, isFallback: false }
          : { mentors: applyFiltersLocally(fallbackMentors, filters), isFallback: true }
      } catch {
        return { mentors: applyFiltersLocally(fallbackMentors, filters), isFallback: true }
      }
    },
    staleTime: 60_000,
  })
}

export function useMentorMeta() {
  return useQuery<MentorMeta>({
    queryKey: ["mentor-meta"],
    queryFn: async () => {
      try {
        return await fetchMentorMeta()
      } catch {
        return fallbackMeta()
      }
    },
    staleTime: 5 * 60_000,
  })
}

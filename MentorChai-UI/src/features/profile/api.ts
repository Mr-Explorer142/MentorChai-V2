import { apiClient } from "@/lib/api-client"
import type {
  Achievement,
  DashboardStats,
  EducationEntry,
  OccupationType,
  PaginatedResponse,
  Review,
  User,
} from "@/types/api"
import { useAuthStore } from "@/stores/auth-store"

export interface StudentPublicProfile {
  user: User
  stats: { sessions_booked: number; sessions_completed: number }
}

/** GET /mentors/{id} — the API 404s for hidden (unverified/incomplete) mentors. */
export async function fetchPublicMentor(id: string): Promise<User> {
  const { data } = await apiClient.get<{ data: User }>(`/mentors/${id}`)
  return data.data
}

export async function fetchPublicStudent(id: string): Promise<StudentPublicProfile> {
  const { data } = await apiClient.get<{ data: User; stats: StudentPublicProfile["stats"] }>(
    `/students/${id}`,
  )
  return { user: data.data, stats: data.stats }
}

export async function fetchMentorReviews(id: string): Promise<Review[]> {
  const { data } = await apiClient.get<PaginatedResponse<Review>>(`/mentors/${id}/reviews`)
  return data.data
}

export async function fetchStudentReviews(id: string): Promise<Review[]> {
  const { data } = await apiClient.get<PaginatedResponse<Review>>(`/students/${id}/reviews`)
  return data.data
}

export interface MentorProfilePayload {
  headline?: string
  bio?: string
  expertise?: string[]
  hourly_rate?: number
  highest_education_level?: string
  education_history?: EducationEntry[]
  preferred_working_hours_from?: string | null
  preferred_working_hours_to?: string | null
  working_days?: string[]
  occupation_type?: OccupationType
  occupation_detail?: string
}

export interface StudentProfilePayload {
  bio?: string
  learning_goals?: string
  current_education_level?: string
  institution_name?: string
  occupation_type?: OccupationType
  occupation_detail?: string
}

async function patchProfile(path: string, payload: unknown): Promise<User> {
  const { data } = await apiClient.patch<{ data: User }>(path, payload)
  useAuthStore.getState().setUser(data.data)
  return data.data
}

export function updateMentorProfile(payload: MentorProfilePayload): Promise<User> {
  return patchProfile("/profile/mentor", payload)
}

export function updateStudentProfile(payload: StudentProfilePayload): Promise<User> {
  return patchProfile("/profile/student", payload)
}

export async function uploadAvatar(file: File): Promise<User> {
  const form = new FormData()
  form.append("file", file)
  const { data } = await apiClient.post<{ data: User }>("/profile/avatar", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  useAuthStore.getState().setUser(data.data)
  return data.data
}

export async function uploadCover(file: File): Promise<User> {
  const form = new FormData()
  form.append("file", file)
  const { data } = await apiClient.post<{ data: User }>("/profile/cover", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  useAuthStore.getState().setUser(data.data)
  return data.data
}

export async function deleteCover(): Promise<User> {
  const { data } = await apiClient.delete<{ data: User }>("/profile/cover")
  useAuthStore.getState().setUser(data.data)
  return data.data
}

export type DocumentType = "nid" | "occupation"

export async function uploadDocument(type: DocumentType, file: File): Promise<User> {
  const form = new FormData()
  form.append("file", file)
  const { data } = await apiClient.post<{ data: User }>(`/profile/documents/${type}`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  useAuthStore.getState().setUser(data.data)
  return data.data
}

export async function deleteDocument(type: DocumentType): Promise<User> {
  const { data } = await apiClient.delete<{ data: User }>(`/profile/documents/${type}`)
  useAuthStore.getState().setUser(data.data)
  return data.data
}

/**
 * Owner-only preview: documents live in the private R2 bucket, so the API
 * returns a short-lived signed URL instead of streaming the file bytes.
 * The tab is opened synchronously first so popup blockers don't veto it
 * after the async request.
 */
export async function openDocumentPreview(type: DocumentType): Promise<void> {
  const previewWindow = window.open("", "_blank")
  const { data } = await apiClient.get<{ data: { url: string; expires_at: string } }>(
    `/profile/documents/${type}`,
  )
  if (previewWindow) {
    previewWindow.location.href = data.data.url
  } else {
    window.open(data.data.url, "_blank", "noopener,noreferrer")
  }
}

export async function createAchievement(payload: {
  title: string
  description?: string
  image?: File | null
}): Promise<Achievement> {
  const form = new FormData()
  form.append("title", payload.title)
  if (payload.description) form.append("description", payload.description)
  if (payload.image) form.append("image", payload.image)
  const { data } = await apiClient.post<{ data: Achievement }>("/achievements", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

export async function updateAchievement(
  id: number,
  payload: { title: string; description?: string; image?: File | null },
): Promise<Achievement> {
  const form = new FormData()
  form.append("_method", "PUT")
  form.append("title", payload.title)
  if (payload.description) form.append("description", payload.description)
  if (payload.image) form.append("image", payload.image)
  const { data } = await apiClient.put<{ data: Achievement }>(`/achievements/${id}`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

export async function deleteAchievement(id: number): Promise<void> {
  await apiClient.delete(`/achievements/${id}`)
}

export async function sendPresence(): Promise<void> {
  await apiClient.post("/auth/presence")
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const { data } = await apiClient.get<{ data: DashboardStats }>("/auth/stats")
  return data.data
}

export const EDUCATION_LEVELS: { value: string; label: string }[] = [
  { value: "ssc", label: "SSC" },
  { value: "hsc", label: "HSC" },
  { value: "bachelor", label: "Bachelor's" },
  { value: "honors", label: "Honors" },
  { value: "masters", label: "Master's" },
  { value: "phd", label: "PhD" },
  { value: "other", label: "Other" },
]

export const OCCUPATIONS: { value: OccupationType; label: string; proofLabel: string }[] = [
  { value: "student", label: "Student", proofLabel: "Student ID card" },
  { value: "teacher", label: "Teacher", proofLabel: "Teacher ID card" },
  { value: "job_holder", label: "Job holder", proofLabel: "Job / office ID card" },
  { value: "freelancer", label: "Freelancer", proofLabel: "Freelance profile / ID proof" },
  { value: "business", label: "Business", proofLabel: "Trade licence / business ID" },
  { value: "other", label: "Other", proofLabel: "Occupation ID proof" },
]

export function educationLevelLabel(level: string | null | undefined): string {
  return EDUCATION_LEVELS.find((l) => l.value === level)?.label ?? level ?? "—"
}

export function occupationLabel(type: OccupationType | null | undefined): string {
  return OCCUPATIONS.find((o) => o.value === type)?.label ?? type ?? "—"
}

export function occupationProofLabel(type: OccupationType | null | undefined): string {
  return OCCUPATIONS.find((o) => o.value === type)?.proofLabel ?? "Occupation ID proof"
}

export const COMPLETION_LABELS: Record<string, string> = {
  headline: "Headline",
  bio: "Bio (about you)",
  expertise: "Expertise / skills",
  hourly_rate: "Hourly rate (BDT)",
  highest_education_level: "Highest education level",
  education_history: "Education history — SSC & HSC entries with institution, result and year",
  working_hours: "Preferred working hours (from–to)",
  achievements: "At least one achievement",
  occupation: "Occupation, detail and ID proof",
  nid_photo: "NID photo upload",
}

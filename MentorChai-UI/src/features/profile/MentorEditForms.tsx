import { GraduationCap, Loader2, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { NativeSelect } from "@/components/common/NativeSelect"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { EducationEntry, MentorProfile, OccupationType } from "@/types/api"

import { EDUCATION_LEVELS, OCCUPATIONS, updateMentorProfile } from "./api"

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

const textareaClass =
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

interface FormProps {
  profile: MentorProfile
  onChanged: () => void
}

function useBusy() {
  const [busy, setBusy] = useState(false)
  return { busy, setBusy }
}

async function runSave(setBusy: (v: boolean) => void, action: () => Promise<unknown>, onChanged: () => void) {
  setBusy(true)
  try {
    await action()
    toast.success("Profile saved.")
    onChanged()
  } catch (error) {
    toast.error(getApiErrorMessage(error, "Could not save."))
  } finally {
    setBusy(false)
  }
}

export function MentorAboutForm({ profile, onChanged }: FormProps) {
  const { busy, setBusy } = useBusy()
  const [headline, setHeadline] = useState(profile.headline ?? "")
  const [bio, setBio] = useState(profile.bio ?? "")
  const [expertise, setExpertise] = useState((profile.expertise ?? []).join(", "))
  const [hourlyRate, setHourlyRate] = useState(String(profile.hourly_rate ?? ""))

  return (
    <Card>
      <CardHeader>
        <CardTitle>About</CardTitle>
        <CardDescription>Shown on your public mentor profile and in mentor listings.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="headline">Headline</Label>
          <Input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. HSC Higher Math Mentor" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <textarea id="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className={textareaClass} placeholder="Your experience, teaching style, who you help…" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="expertise">Expertise (comma separated)</Label>
            <Input id="expertise" value={expertise} onChange={(e) => setExpertise(e.target.value)} placeholder="Higher Math, HSC, Admission" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hourly-rate">Hourly rate (BDT ৳)</Label>
            <Input id="hourly-rate" type="number" min="0" step="50" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} placeholder="500" />
          </div>
        </div>
        <Button
          type="button"
          className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
          disabled={busy}
          onClick={() =>
            void runSave(setBusy, () =>
              updateMentorProfile({
                headline,
                bio,
                expertise: expertise.split(",").map((s) => s.trim()).filter(Boolean),
                hourly_rate: hourlyRate ? Number(hourlyRate) : undefined,
              }), onChanged)
          }
        >
          {busy && <Loader2 className="animate-spin" aria-hidden />} Save about
        </Button>
      </CardContent>
    </Card>
  )
}

export function MentorEducationForm({ profile, onChanged }: FormProps) {
  const { busy, setBusy } = useBusy()
  const [highest, setHighest] = useState(profile.highest_education_level ?? "")
  const [entries, setEntries] = useState<EducationEntry[]>(profile.education_history ?? [])

  function updateEntry(index: number, patch: Partial<EducationEntry>) {
    setEntries((prev) => prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GraduationCap className="size-5 text-primary" aria-hidden /> Education
        </CardTitle>
        <CardDescription>
          Add every phase — SSC, HSC, Bachelor&apos;s, Master&apos;s, PhD — with its institution and result. SSC and HSC entries are required for verification.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-w-xs space-y-2">
          <Label htmlFor="highest-education">Highest education level</Label>
          <NativeSelect id="highest-education" value={highest} onChange={setHighest}>
            <option value="">Select level…</option>
            {EDUCATION_LEVELS.map((level) => (
              <option key={level.value} value={level.value}>{level.label}</option>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-3">
          {entries.map((entry, index) => (
            <div key={index} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[130px_1fr_130px_110px_auto] sm:items-end">
              <div className="space-y-1.5">
                <Label>Level</Label>
                <NativeSelect value={entry.level} onChange={(v) => updateEntry(index, { level: v as EducationEntry["level"] })} ariaLabel="Education level">
                  {EDUCATION_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>{level.label}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label>Institution</Label>
                <Input value={entry.institution} onChange={(e) => updateEntry(index, { institution: e.target.value })} placeholder="e.g. Dhaka College" aria-label="Institution" />
              </div>
              <div className="space-y-1.5">
                <Label>Result</Label>
                <Input value={entry.result} onChange={(e) => updateEntry(index, { result: e.target.value })} placeholder="GPA 5.00 / CGPA 3.85" aria-label="Result" />
              </div>
              <div className="space-y-1.5">
                <Label>Passing year</Label>
                <Input type="number" value={entry.passing_year || ""} onChange={(e) => updateEntry(index, { passing_year: Number(e.target.value) })} placeholder="2020" aria-label="Passing year" />
              </div>
              <Button type="button" variant="outline" size="icon" className="text-destructive hover:text-destructive" aria-label="Remove education entry" onClick={() => setEntries((prev) => prev.filter((_, i) => i !== index))}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setEntries((prev) => [...prev, { level: "ssc", institution: "", result: "", passing_year: 0 }])}>
            <Plus aria-hidden /> Add education
          </Button>
          <Button
            type="button"
            className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
            disabled={busy}
            onClick={() =>
              void runSave(setBusy, () =>
                updateMentorProfile({
                  highest_education_level: highest || undefined,
                  education_history: entries.filter((e) => e.institution.trim()),
                }), onChanged)
            }
          >
            {busy && <Loader2 className="animate-spin" aria-hidden />} Save education
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function MentorWorkForm({ profile, onChanged }: FormProps) {
  const { busy, setBusy } = useBusy()
  const [from, setFrom] = useState(profile.preferred_working_hours_from ?? "")
  const [to, setTo] = useState(profile.preferred_working_hours_to ?? "")
  const [days, setDays] = useState<string[]>(profile.working_days ?? [])
  const [occupation, setOccupation] = useState<OccupationType | "">((profile.occupation_type as OccupationType) ?? "")
  const [occupationDetail, setOccupationDetail] = useState(profile.occupation_detail ?? "")

  function toggleDay(day: string) {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Working hours & occupation</CardTitle>
        <CardDescription>When students can book you, and what you do outside MentorChai (your ID proof upload lives in Documents below).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="hours-from">Preferred working hours — from</Label>
            <Input id="hours-from" type="time" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hours-to">To</Label>
            <Input id="hours-to" type="time" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Working days (optional)</Label>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                aria-pressed={days.includes(day)}
                className={cn(
                  "rounded-full border border-border px-3 py-1.5 text-sm transition-colors",
                  days.includes(day)
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:border-primary hover:text-primary",
                )}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="occupation-type">Occupation</Label>
            <NativeSelect id="occupation-type" value={occupation} onChange={(v) => setOccupation(v as OccupationType)}>
              <option value="">Select occupation…</option>
              {OCCUPATIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="occupation-detail">Occupation detail</Label>
            <Input id="occupation-detail" value={occupationDetail} onChange={(e) => setOccupationDetail(e.target.value)} placeholder="e.g. Lecturer in Mathematics, Dhaka" />
          </div>
        </div>

        <Button
          type="button"
          className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
          disabled={busy}
          onClick={() =>
            void runSave(setBusy, () =>
              updateMentorProfile({
                preferred_working_hours_from: from || null,
                preferred_working_hours_to: to || null,
                working_days: days,
                occupation_type: occupation || undefined,
                occupation_detail: occupationDetail || undefined,
              }), onChanged)
          }
        >
          {busy && <Loader2 className="animate-spin" aria-hidden />} Save hours & occupation
        </Button>
      </CardContent>
    </Card>
  )
}

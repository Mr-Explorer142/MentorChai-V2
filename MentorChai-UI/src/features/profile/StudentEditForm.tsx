import { Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { NativeSelect } from "@/components/common/NativeSelect"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api-client"
import type { OccupationType, StudentProfile } from "@/types/api"

import { EDUCATION_LEVELS, OCCUPATIONS, updateStudentProfile } from "./api"

const textareaClass =
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"

export function StudentEditForm({ profile, onChanged }: { profile: StudentProfile; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [bio, setBio] = useState(profile.bio ?? "")
  const [goals, setGoals] = useState(profile.learning_goals ?? "")
  const [level, setLevel] = useState(profile.current_education_level ?? "")
  const [institution, setInstitution] = useState(profile.institution_name ?? "")
  const [occupation, setOccupation] = useState<OccupationType | "">((profile.occupation_type as OccupationType) ?? "")
  const [occupationDetail, setOccupationDetail] = useState(profile.occupation_detail ?? "")

  async function handleSave() {
    setBusy(true)
    try {
      await updateStudentProfile({
        bio,
        learning_goals: goals,
        current_education_level: level || undefined,
        institution_name: institution || undefined,
        occupation_type: occupation || undefined,
        occupation_detail: occupationDetail || undefined,
      })
      toast.success("Profile saved.")
      onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not save."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>About & education</CardTitle>
        <CardDescription>Shown on your public student profile when mentors and other students visit it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="student-bio">Bio</Label>
          <textarea id="student-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className={textareaClass} placeholder="A little about you…" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="student-goals">Learning goals</Label>
          <textarea id="student-goals" rows={3} value={goals} onChange={(e) => setGoals(e.target.value)} className={textareaClass} placeholder="What are you trying to achieve?" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="student-level">Current education level</Label>
            <NativeSelect id="student-level" value={level} onChange={setLevel}>
              <option value="">Select level…</option>
              {EDUCATION_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="student-institution">Institution</Label>
            <Input id="student-institution" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="e.g. Dhaka College" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="student-occupation">Occupation</Label>
            <NativeSelect id="student-occupation" value={occupation} onChange={(v) => setOccupation(v as OccupationType)}>
              <option value="">Select occupation…</option>
              {OCCUPATIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="student-occupation-detail">Occupation detail</Label>
            <Input id="student-occupation-detail" value={occupationDetail} onChange={(e) => setOccupationDetail(e.target.value)} placeholder="e.g. Student, Dhaka College" />
          </div>
        </div>
        <Button type="button" className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" disabled={busy} onClick={() => void handleSave()}>
          {busy && <Loader2 className="animate-spin" aria-hidden />} Save profile
        </Button>
      </CardContent>
    </Card>
  )
}

import { Award, Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api-client"
import type { Achievement } from "@/types/api"

import { createAchievement, deleteAchievement, updateAchievement } from "./api"

interface AchievementsSectionProps {
  achievements: Achievement[]
  onChanged: () => void
}

export function AchievementsSection({ achievements, onChanged }: AchievementsSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Achievement | null>(null)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [image, setImage] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  function openCreate() {
    setEditing(null)
    setTitle("")
    setDescription("")
    setImage(null)
    setDialogOpen(true)
  }

  function openEdit(achievement: Achievement) {
    setEditing(achievement)
    setTitle(achievement.title)
    setDescription(achievement.description ?? "")
    setImage(null)
    setDialogOpen(true)
  }

  async function handleSubmit() {
    if (!title.trim()) {
      toast.error("Achievement title is required.")
      return
    }
    setBusy(true)
    try {
      if (editing) {
        await updateAchievement(editing.id, { title: title.trim(), description: description.trim() || undefined, image })
        toast.success("Achievement updated.")
      } else {
        await createAchievement({ title: title.trim(), description: description.trim() || undefined, image })
        toast.success("Achievement added.")
      }
      setDialogOpen(false)
      onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not save the achievement."))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(achievement: Achievement) {
    setBusy(true)
    try {
      await deleteAchievement(achievement.id)
      toast.success("Achievement removed.")
      onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not remove the achievement."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Award className="size-5 text-primary" aria-hidden /> Achievements
          </CardTitle>
          <CardDescription>Awards, results and milestones shown on your public mentor profile.</CardDescription>
        </div>
        <Button type="button" size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" onClick={openCreate}>
          <Plus aria-hidden /> Add
        </Button>
      </CardHeader>
      <CardContent>
        {achievements.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No achievements yet — add at least one for your verified badge.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {achievements.map((achievement) => (
              <li key={achievement.id} className="overflow-hidden rounded-lg border border-border">
                {achievement.image_url ? (
                  <img src={achievement.image_url} alt={achievement.title} className="h-32 w-full object-cover" />
                ) : (
                  <div className="flex h-20 items-center justify-center bg-secondary text-primary">
                    <Award className="size-8" aria-hidden />
                  </div>
                )}
                <div className="p-3">
                  <p className="font-medium">{achievement.title}</p>
                  {achievement.description && (
                    <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{achievement.description}</p>
                  )}
                  <div className="mt-3 flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(achievement)}>
                      <Pencil aria-hidden /> Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => void handleDelete(achievement)}
                      disabled={busy}
                    >
                      <Trash2 aria-hidden /> Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit achievement" : "Add achievement"}</DialogTitle>
            <DialogDescription>Title and description are shown publicly on your profile.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="achievement-title">Title *</Label>
              <Input id="achievement-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Best HSC Teacher Award 2024" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="achievement-description">Description</Label>
              <textarea
                id="achievement-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                placeholder="What was it for? Who awarded it?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="achievement-image">Image / attachment (optional)</Label>
              <Input
                id="achievement-image"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setImage(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300" onClick={() => void handleSubmit()} disabled={busy}>
              {busy && <Loader2 className="animate-spin" aria-hidden />}
              {editing ? "Save changes" : "Add achievement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

import { useQueryClient } from "@tanstack/react-query"
import { Loader2, Star } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { submitReview } from "@/features/sessions/api"
import { getApiErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

/**
 * Optional post-call review prompt shown to the student right after
 * leaving a video session. Submitting stores the review via the
 * existing POST /sessions/{id}/reviews endpoint, so it appears on
 * the mentor's public profile. Skipping is one click away.
 */
export function ReviewPrompt({
  sessionId,
  mentorName,
  open,
  onDone,
}: {
  sessionId: number
  mentorName?: string | null
  open: boolean
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    if (rating === 0) {
      return
    }
    setSubmitting(true)
    try {
      await submitReview(sessionId, rating, comment)
      toast.success("Thanks! Your review is now on the mentor's profile.")
      void queryClient.invalidateQueries({ queryKey: ["sessions", "mine"] })
      void queryClient.invalidateQueries({ queryKey: ["mentor-reviews"] })
      onDone()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not submit your review. You can skip for now."))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onDone()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>How was your session{mentorName ? ` with ${mentorName}` : ""}?</DialogTitle>
          <DialogDescription>
            Share a quick rating — it helps other students choose mentors with confidence.
            This step is optional.
          </DialogDescription>
        </DialogHeader>

        <div
          className="flex items-center justify-center gap-1 rounded-full bg-muted/60 px-3 py-2 ring-1 ring-border/60"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
              className="rounded-full p-1 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              onMouseEnter={() => setHovered(value)}
              onClick={() => setRating(value)}
            >
              <Star
                aria-hidden
                className={cn(
                  "size-8 transition-colors",
                  (hovered || rating) >= value
                    ? "fill-accent text-accent"
                    : "text-muted-foreground",
                )}
              />
            </button>
          ))}
          {rating > 0 && <span className="ml-2 text-sm text-muted-foreground">{rating}/5</span>}
        </div>

        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="What did you learn? (optional)"
          aria-label="Review comment (optional)"
          className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button type="button" variant="outline" onClick={onDone} disabled={submitting} className="w-full sm:w-auto">
            Skip for now
          </Button>
          <Button
            type="button"
             variant="accent"
            onClick={() => void handleSubmit()}
            disabled={rating === 0 || submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Submit review
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

import { useQueryClient } from "@tanstack/react-query"
import { ImagePlus, Loader2, Trash2 } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { getApiErrorMessage } from "@/lib/api-client"

import { deleteCover, uploadCover } from "./api"
import { ImageCropDialog } from "./ImageCropDialog"

/** Own-profile cover actions shown in the header banner corner. */
export function CoverPhotoControls({
  hasCover,
  onChanged,
}: {
  hasCover: boolean
  onChanged?: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["me"] })
    void queryClient.invalidateQueries({ queryKey: ["mentors"] })
    void queryClient.invalidateQueries({ queryKey: ["mentor-profile"] })
    void queryClient.invalidateQueries({ queryKey: ["student-profile"] })
    onChanged?.()
  }

  async function handleCropped(cropped: File) {
    setBusy(true)
    try {
      await uploadCover(cropped)
      toast.success("Cover photo updated.")
      setPendingFile(null)
      refresh()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Cover upload failed."))
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    setBusy(true)
    try {
      await deleteCover()
      toast.success("Cover photo removed.")
      refresh()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not remove the cover photo."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="bg-card text-card-foreground shadow-sm hover:bg-card/90"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy && !pendingFile ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <ImagePlus aria-hidden />
          )}
          <span className="hidden sm:inline">{hasCover ? "Change cover" : "Add cover photo"}</span>
          <span className="sm:hidden">Cover</span>
        </Button>
        {hasCover ? (
          <Button
            type="button"
            size="icon-sm"
            variant="secondary"
            className="bg-card text-destructive shadow-sm hover:bg-card/90 hover:text-destructive"
            onClick={() => void handleRemove()}
            disabled={busy}
            aria-label="Remove cover photo"
          >
            <Trash2 aria-hidden />
          </Button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) setPendingFile(file)
          e.target.value = ""
        }}
      />

      <ImageCropDialog
        open={pendingFile !== null}
        file={pendingFile}
        aspect={3}
        title="Crop cover photo"
        description="Drag to reposition, slide to zoom. This wide crop is what visitors see."
        busy={busy}
        onCancel={() => setPendingFile(null)}
        onConfirm={(cropped) => void handleCropped(cropped)}
      />
    </>
  )
}

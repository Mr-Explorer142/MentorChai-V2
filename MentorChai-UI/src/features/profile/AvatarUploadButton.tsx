import { useQueryClient } from "@tanstack/react-query"
import { Camera, Loader2 } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { getApiErrorMessage } from "@/lib/api-client"

import { uploadAvatar } from "./api"
import { ImageCropDialog } from "./ImageCropDialog"

/** Small camera button overlaid on a profile avatar; uploads + refreshes profile queries. */
export function AvatarUploadButton({ onChanged }: { onChanged?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      await uploadAvatar(file)
      toast.success("Profile photo updated.")
      setPendingFile(null)
      void queryClient.invalidateQueries({ queryKey: ["me"] })
      void queryClient.invalidateQueries({ queryKey: ["mentors"] })
      void queryClient.invalidateQueries({ queryKey: ["mentor-profile"] })
      void queryClient.invalidateQueries({ queryKey: ["student-profile"] })
      onChanged?.()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Photo upload failed."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        size="icon"
        className="absolute -bottom-1 -right-1 size-8 rounded-full shadow-sm"
        aria-label="Upload profile photo"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
      >
        {busy ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <Camera className="size-4" aria-hidden />
        )}
      </Button>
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
        aspect={1}
        round
        title="Crop profile photo"
        description="Drag to reposition, slide to zoom. This square crop is what visitors see."
        busy={busy}
        onCancel={() => setPendingFile(null)}
        onConfirm={(cropped) => void handleFile(cropped)}
      />
    </>
  )
}

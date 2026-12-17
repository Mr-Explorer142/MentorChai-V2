import { Loader2 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import Cropper, { type Area, type Point } from "react-easy-crop"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface ImageCropDialogProps {
  open: boolean
  file: File | null
  title: string
  description?: string
  aspect: number
  round?: boolean
  busy?: boolean
  onCancel: () => void
  onConfirm: (croppedFile: File) => void
}

async function getCroppedFile(imageSrc: string, area: Area, originalName: string): Promise<File> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = imageSrc
  })

  const canvas = document.createElement("canvas")
  canvas.width = area.width
  canvas.height = area.height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas is not supported in this browser.")

  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    area.width,
    area.height,
  )

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92))
  if (!blob) throw new Error("Could not crop the image.")

  const baseName = originalName.replace(/\.[^.]+$/, "")
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" })
}

/**
 * Drag + zoom cropper before upload. The user chooses exactly which part of
 * the photo is shown (1:1 round for avatars, wide rectangle for covers);
 * the cropped JPEG is what gets uploaded.
 */
export function ImageCropDialog({
  open,
  file,
  title,
  description,
  aspect,
  round = false,
  busy = false,
  onCancel,
  onConfirm,
}: ImageCropDialogProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedArea, setCroppedArea] = useState<Area | null>(null)

  const imageSrc = useMemo(
    () => (open && file ? URL.createObjectURL(file) : null),
    [open, file],
  )

  useEffect(() => {
    return () => {
      if (imageSrc) URL.revokeObjectURL(imageSrc)
    }
  }, [imageSrc])

  // Reset the crop whenever a new file is loaded (render-time adjustment).
  const [loadedFile, setLoadedFile] = useState<File | null>(null)
  if (file !== loadedFile) {
    setLoadedFile(file)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedArea(null)
  }

  async function handleConfirm() {
    if (!file || !imageSrc || !croppedArea) return
    onConfirm(await getCroppedFile(imageSrc, croppedArea, file.name))
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onCancel()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        <div className="relative h-72 overflow-hidden rounded-lg bg-muted sm:h-80">
          {imageSrc ? (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              cropShape={round ? "round" : "rect"}
              showGrid={!round}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, area) => setCroppedArea(area)}
            />
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="crop-zoom" className="text-sm text-muted-foreground">
            Zoom
          </label>
          <input
            id="crop-zoom"
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full accent-primary"
            aria-label="Crop zoom"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={busy || !croppedArea || !imageSrc}
          >
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Use crop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

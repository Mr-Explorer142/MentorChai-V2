import { Eye, FileCheck2, Loader2, Lock, Trash2, Upload } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getApiErrorMessage } from "@/lib/api-client"
import type { OccupationType } from "@/types/api"

import {
  deleteDocument,
  openDocumentPreview,
  uploadDocument,
  type DocumentType,
  occupationProofLabel,
} from "./api"

interface DocumentsSectionProps {
  hasNid: boolean
  hasOccupationProof: boolean
  occupationType: OccupationType | null | undefined
  onChanged: () => void
}

function DocumentRow({
  type,
  title,
  description,
  uploaded,
  onChanged,
}: {
  type: DocumentType
  title: string
  description: string
  uploaded: boolean
  onChanged: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      await uploadDocument(type, file)
      toast.success(`${title} uploaded privately.`)
      onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Upload failed."))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    try {
      await deleteDocument(type)
      toast.success(`${title} removed.`)
      onChanged()
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not remove the document."))
    } finally {
      setBusy(false)
    }
  }

  async function handlePreview() {
    try {
      await openDocumentPreview(type)
    } catch {
      toast.error("Could not open the preview.")
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-4">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          {title}
          {uploaded ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              <FileCheck2 className="size-4" aria-hidden /> Uploaded
            </span>
          ) : (
            <span className="text-xs font-medium text-accent-foreground">Not uploaded yet</span>
          )}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <div className="flex gap-2">
        {uploaded && (
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => void handlePreview()} disabled={busy}>
              <Eye aria-hidden /> View
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void handleDelete()} disabled={busy} className="text-destructive hover:text-destructive">
              <Trash2 aria-hidden /> Remove
            </Button>
          </>
        )}
        <Button
          type="button"
          size="sm"
          className="bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
          {uploaded ? "Replace" : "Upload"}
        </Button>
      </div>
    </div>
  )
}

export function DocumentsSection({
  hasNid,
  hasOccupationProof,
  occupationType,
  onChanged,
}: DocumentsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="size-5 text-primary" aria-hidden /> Documents & verification
        </CardTitle>
        <CardDescription>
          Stored privately on the server — only you can view these. Visitors only see that
          verification documents are on file, never the documents themselves.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <DocumentRow
          type="nid"
          title="NID photo"
          description="Photo of your National ID card (front). JPG, PNG, WebP or PDF, up to 10 MB."
          uploaded={hasNid}
          onChanged={onChanged}
        />
        <DocumentRow
          type="occupation"
          title={`${occupationProofLabel(occupationType)} (occupation proof)`}
          description="Matches your occupation selection — e.g. a student uploads their student ID, a teacher their teacher ID card, a job holder their office ID."
          uploaded={hasOccupationProof}
          onChanged={onChanged}
        />
      </CardContent>
    </Card>
  )
}

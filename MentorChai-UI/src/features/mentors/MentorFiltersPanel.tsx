import { RotateCcw, Star } from "lucide-react"

import { NativeSelect } from "@/components/common/NativeSelect"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import type { MentorFilters, MentorMeta } from "./api"

const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4.5", label: "4.5★ & up" },
  { value: "4.0", label: "4.0★ & up" },
  { value: "3.5", label: "3.5★ & up" },
  { value: "3.0", label: "3.0★ & up" },
]

interface MentorFiltersPanelProps {
  filters: MentorFilters
  meta?: MentorMeta
  idPrefix: string
  minPriceInput: string
  maxPriceInput: string
  hasActive: boolean
  onUpdateParam: (key: string, value: string) => void
  onPriceChange: (which: "min" | "max", value: string) => void
  onClearAll: () => void
}

/**
 * Shared filter controls rendered in BOTH the desktop sidebar and the
 * mobile/tablet drawer. All state lives in the URL search params owned by
 * MentorsPage, so the two instances can never disagree.
 */
export function MentorFiltersPanel({
  filters,
  meta,
  idPrefix,
  minPriceInput,
  maxPriceInput,
  hasActive,
  onUpdateParam,
  onPriceChange,
  onClearAll,
}: MentorFiltersPanelProps) {
  return (
    <div className="space-y-4">
      {hasActive && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary hover:bg-secondary hover:text-secondary-foreground"
            onClick={onClearAll}
          >
            <RotateCcw aria-hidden /> Clear all filters
          </Button>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-topic`}>Topic</Label>
        <NativeSelect
          id={`${idPrefix}-topic`}
          value={filters.topic ?? ""}
          onChange={(v) => onUpdateParam("topic", v)}
        >
          <option value="">All topics</option>
          {(meta?.topics ?? []).map((topic) => (
            <option key={topic} value={topic}>{topic}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-institution`}>Institution</Label>
        <NativeSelect
          id={`${idPrefix}-institution`}
          value={filters.institution ?? ""}
          onChange={(v) => onUpdateParam("institution", v)}
        >
          <option value="">All institutions</option>
          {(meta?.institutions ?? []).map((institution) => (
            <option key={institution} value={institution}>{institution}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-rating`} className="flex items-center gap-1">
          <Star className="size-3.5 fill-accent text-accent" aria-hidden /> Minimum rating
        </Label>
        <NativeSelect
          id={`${idPrefix}-rating`}
          value={filters.minRating !== undefined ? String(filters.minRating) : ""}
          onChange={(v) => onUpdateParam("min_rating", v)}
        >
          {RATING_OPTIONS.map((option) => (
            <option key={option.value || "any"} value={option.value}>{option.label}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-status`}>Availability</Label>
        <NativeSelect
          id={`${idPrefix}-status`}
          value={filters.status ?? ""}
          onChange={(v) => onUpdateParam("status", v)}
        >
          <option value="">All mentors</option>
          <option value="online">Online now</option>
          <option value="offline">Offline</option>
        </NativeSelect>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-min-price`}>Min price (৳/hr)</Label>
          <Input
            id={`${idPrefix}-min-price`}
            type="number"
            min="0"
            step="50"
            value={minPriceInput}
            onChange={(e) => onPriceChange("min", e.target.value)}
            placeholder={meta?.priceBounds.min != null ? `From ${meta.priceBounds.min}` : "No min"}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-max-price`}>Max price (৳/hr)</Label>
          <Input
            id={`${idPrefix}-max-price`}
            type="number"
            min="0"
            step="50"
            value={maxPriceInput}
            onChange={(e) => onPriceChange("max", e.target.value)}
            placeholder={meta?.priceBounds.max != null ? `Up to ${meta.priceBounds.max}` : "No max"}
          />
        </div>
      </div>
    </div>
  )
}

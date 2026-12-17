import { RotateCcw, Star } from "lucide-react"

import { NativeSelect } from "@/components/common/NativeSelect"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import type { MentorFilters, MentorMeta } from "./api"

const RATING_OPTIONS = [
  { value: "", label: "Any" },
  { value: "3.0", label: "3.0★+" },
  { value: "3.5", label: "3.5★+" },
  { value: "4.0", label: "4.0★+" },
  { value: "4.5", label: "4.5★+" },
]

const AVAILABILITY_OPTIONS = [
  { value: "", label: "All mentors" },
  { value: "online", label: "Online now" },
  { value: "offline", label: "Offline" },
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

function PillGroup({
  label,
  options,
  value,
  onChange,
  ariaLabel,
}: {
  label: React.ReactNode
  ariaLabel: string
  options: { value: string; label: string; count?: number }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={ariaLabel}>
        {options.map((option) => {
          const selected = value === option.value
          return (
            <button
              key={option.value || "any"}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "inline-flex min-h-8 items-center rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors",
                selected
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground dark:bg-input/30",
              )}
            >
              {option.label}
              {option.count !== undefined && (
                <span className="ml-1.5 text-[11px] font-semibold tabular-nums opacity-70">{option.count}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const controlClass = "h-10 bg-background dark:bg-input/30 lg:h-9"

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
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold tracking-wide">Filters</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-primary hover:bg-secondary hover:text-secondary-foreground"
          onClick={onClearAll}
          disabled={!hasActive}
        >
          <RotateCcw aria-hidden /> Clear all
        </Button>
      </div>

      {(meta?.topSkills.length ?? 0) > 0 && (
        <div className="border-t border-border/70 pt-4">
          <PillGroup
            label="Top skills"
            ariaLabel="Top skills"
            options={(meta?.topSkills ?? []).map((s) => ({ value: s.skill, label: s.skill, count: s.count }))}
            value={filters.topic ?? ""}
            onChange={(v) => onUpdateParam("topic", v)}
          />
        </div>
      )}

      <div className="space-y-1.5 border-t border-border/70 pt-4">
        <Label htmlFor={`${idPrefix}-topic`}>Topic</Label>
        <NativeSelect
          id={`${idPrefix}-topic`}
          value={filters.topic ?? ""}
          onChange={(v) => onUpdateParam("topic", v)}
          className={controlClass}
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
          className={controlClass}
        >
          <option value="">All institutions</option>
          {(meta?.institutions ?? []).map((institution) => (
            <option key={institution} value={institution}>{institution}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="border-t border-border/70 pt-4">
        <PillGroup
          label={
            <span className="flex items-center gap-1.5">
              <Star className="size-3.5 fill-accent text-accent" aria-hidden /> Minimum rating
            </span>
          }
          ariaLabel="Minimum rating"
          options={RATING_OPTIONS}
          value={filters.minRating !== undefined ? String(filters.minRating) : ""}
          onChange={(v) => onUpdateParam("min_rating", v)}
        />
      </div>

      <div className="border-t border-border/70 pt-4">
        <PillGroup
          label="Availability"
          ariaLabel="Availability"
          options={AVAILABILITY_OPTIONS}
          value={filters.status ?? ""}
          onChange={(v) => onUpdateParam("status", v)}
        />
      </div>

      <div className="space-y-1.5 border-t border-border/70 pt-4">
        <p className="text-sm font-medium">Price range <span className="font-normal text-muted-foreground">(৳/hour)</span></p>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-min-price`} className="text-xs text-muted-foreground">Min</Label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden>
                ৳
              </span>
              <Input
                id={`${idPrefix}-min-price`}
                type="number"
                min="0"
                step="50"
                value={minPriceInput}
                onChange={(e) => onPriceChange("min", e.target.value)}
                placeholder={meta?.priceBounds.min != null ? String(meta.priceBounds.min) : "No min"}
                className={cn(controlClass, "pl-7 tabular-nums")}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-max-price`} className="text-xs text-muted-foreground">Max</Label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground" aria-hidden>
                ৳
              </span>
              <Input
                id={`${idPrefix}-max-price`}
                type="number"
                min="0"
                step="50"
                value={maxPriceInput}
                onChange={(e) => onPriceChange("max", e.target.value)}
                placeholder={meta?.priceBounds.max != null ? String(meta.priceBounds.max) : "No max"}
                className={cn(controlClass, "pl-7 tabular-nums")}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

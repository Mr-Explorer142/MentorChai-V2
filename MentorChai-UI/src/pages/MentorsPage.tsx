import { Search, SearchX, SlidersHorizontal, X } from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"

import { NativeSelect } from "@/components/common/NativeSelect"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { MentorCard, MentorCardSkeleton } from "@/features/mentors/MentorCard"
import { MentorFiltersPanel } from "@/features/mentors/MentorFiltersPanel"
import { useMentorMeta, useMentors, type MentorFilters } from "@/features/mentors/api"

const SORT_OPTIONS = [
  { value: "newest", label: "Recommended" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating_desc", label: "Highest rated" },
  { value: "students_desc", label: "Most students taught" },
]

function filtersFromParams(params: URLSearchParams): MentorFilters {
  const minPrice = params.get("min_price")
  const maxPrice = params.get("max_price")
  const minRating = params.get("min_rating")
  const status = params.get("status")
  return {
    search: params.get("q") || undefined,
    topic: params.get("topic") || undefined,
    institution: params.get("institution") || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minRating: minRating ? Number(minRating) : undefined,
    status: status === "online" || status === "offline" ? status : undefined,
    sort: (params.get("sort") as MentorFilters["sort"]) || undefined,
  }
}

function hasActiveFilters(filters: MentorFilters): boolean {
  return Boolean(
    filters.search || filters.topic || filters.institution ||
    filters.minPrice !== undefined || filters.maxPrice !== undefined ||
    filters.minRating !== undefined || filters.status || (filters.sort && filters.sort !== "newest"),
  )
}

/** Count of sidebar filters (excludes search text and sort) — drives the badge. */
function activeFilterCount(filters: MentorFilters): number {
  return [
    filters.topic,
    filters.institution,
    filters.minRating !== undefined ? "x" : undefined,
    filters.status,
    filters.minPrice !== undefined ? "x" : undefined,
    filters.maxPrice !== undefined ? "x" : undefined,
  ].filter(Boolean).length
}

export function MentorsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = filtersFromParams(searchParams)
  const { data, isLoading } = useMentors(filters)
  const { data: meta } = useMentorMeta()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const [searchInput, setSearchInput] = useState(filters.search ?? "")
  const [minPriceInput, setMinPriceInput] = useState(searchParams.get("min_price") ?? "")
  const [maxPriceInput, setMaxPriceInput] = useState(searchParams.get("max_price") ?? "")

  // Keep local inputs in sync when params change externally (e.g. browser Back).
  // Render-phase adjustment (React-recommended pattern, avoids effect cascades).
  const paramsString = searchParams.toString()
  const [prevParamsString, setPrevParamsString] = useState(paramsString)
  if (paramsString !== prevParamsString) {
    setPrevParamsString(paramsString)
    setSearchInput(searchParams.get("q") ?? "")
    setMinPriceInput(searchParams.get("min_price") ?? "")
    setMaxPriceInput(searchParams.get("max_price") ?? "")
  }

  // Debounce the free-text search into the URL (and therefore the query).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (searchInput.trim()) next.set("q", searchInput.trim())
          else next.delete("q")
          return next
        },
        { replace: true },
      )
    }, 350)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  function updateParam(key: string, value: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  function handlePrice(which: "min" | "max", value: string) {
    if (which === "min") setMinPriceInput(value)
    else setMaxPriceInput(value)
    const numeric = Number(value)
    updateParam(which === "min" ? "min_price" : "max_price", value && !Number.isNaN(numeric) ? String(numeric) : "")
  }

  function clearAll() {
    setSearchInput("")
    setMinPriceInput("")
    setMaxPriceInput("")
    setSearchParams({}, { replace: true })
  }

  const mentors = data?.mentors ?? []
  const active = hasActiveFilters(filters)
  const filterCount = activeFilterCount(filters)

  const chips: { key: string; label: string; onRemove: () => void }[] = []
  if (filters.search) {
    chips.push({ key: "q", label: `"${filters.search}"`, onRemove: () => { setSearchInput(""); updateParam("q", "") } })
  }
  if (filters.topic) chips.push({ key: "topic", label: filters.topic, onRemove: () => updateParam("topic", "") })
  if (filters.institution) chips.push({ key: "institution", label: filters.institution, onRemove: () => updateParam("institution", "") })
  if (filters.minRating !== undefined) chips.push({ key: "min_rating", label: `${filters.minRating}★ & up`, onRemove: () => updateParam("min_rating", "") })
  if (filters.status) chips.push({ key: "status", label: filters.status === "online" ? "Online now" : "Offline", onRemove: () => updateParam("status", "") })
  if (filters.minPrice !== undefined) chips.push({ key: "min_price", label: `From ৳${filters.minPrice}`, onRemove: () => { setMinPriceInput(""); updateParam("min_price", "") } })
  if (filters.maxPrice !== undefined) chips.push({ key: "max_price", label: `Up to ৳${filters.maxPrice}`, onRemove: () => { setMaxPriceInput(""); updateParam("max_price", "") } })
  if (filters.sort && filters.sort !== "newest") {
    chips.push({
      key: "sort",
      label: SORT_OPTIONS.find((o) => o.value === filters.sort)?.label ?? filters.sort,
      onRemove: () => updateParam("sort", ""),
    })
  }

  const panelProps = {
    filters,
    meta,
    minPriceInput,
    maxPriceInput,
    hasActive: active,
    onUpdateParam: updateParam,
    onPriceChange: handlePrice,
    onClearAll: clearAll,
  }

  const resultsGrid = isLoading ? (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading mentors">
      {Array.from({ length: 6 }).map((_, i) => (
        <MentorCardSkeleton key={i} />
      ))}
    </div>
  ) : mentors.length === 0 ? (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary ring-1 ring-primary/15">
        <SearchX className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-semibold">No mentors match those filters</h2>
      <p className="mt-2 max-w-sm text-muted-foreground">Try widening the price range or clearing a filter or two.</p>
      <Button type="button" variant="outline" className="mt-5 text-primary hover:bg-secondary hover:text-secondary-foreground" onClick={clearAll}>
        Clear all filters
      </Button>
    </div>
  ) : (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {mentors.map((mentor) => (
        <MentorCard key={mentor.id} mentor={mentor} />
      ))}
    </div>
  )

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Find your mentor</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Verified mentors ready for a short, affordable live session.
        </p>
      </div>

      {/* Mobile/tablet filter drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="flex w-[85vw] max-w-xs flex-col p-0">
          <SheetHeader className="border-b border-border px-5 py-4 text-left">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow mentors by topic, institution, price and availability.</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <MentorFiltersPanel {...panelProps} idPrefix="drawer" />
          </div>
          <SheetFooter className="flex-row gap-2 border-t border-border p-4">
            <Button type="button" variant="outline" className="h-10" onClick={clearAll}>
              Clear all
            </Button>
            <Button
              type="button"
              variant="accent"
              className="h-10 flex-1"
              onClick={() => setDrawerOpen(false)}
            >
              Show {mentors.length} mentor{mentors.length === 1 ? "" : "s"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <div className="mt-8 flex items-start gap-8">
        {/* Desktop sidebar */}
        <aside className="sticky top-24 hidden w-72 shrink-0 self-start lg:block [@media(max-height:780px)]:static" aria-label="Mentor filters">
          <Card className="gap-0 overflow-hidden py-0 shadow-xs">
            <CardContent className="px-5 py-5">
              <MentorFiltersPanel {...panelProps} idPrefix="sidebar" />
            </CardContent>
          </Card>
        </aside>

        <div className="min-w-0 flex-1">
        {/* Search + sort toolbar — width matches the results column (3 cards at xl) */}
        <Card className="gap-0 overflow-hidden py-0">
          <CardContent className="px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search mentor name or topic…"
                  aria-label="Search mentors by name or topic"
                  className="h-10 bg-background pl-10 dark:bg-input/30 lg:h-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">
                  <Label htmlFor="sort-by" className="sr-only">Sort by</Label>
                  <NativeSelect id="sort-by" value={filters.sort ?? "newest"} onChange={(v) => updateParam("sort", v === "newest" ? "" : v)} className="h-10 bg-background dark:bg-input/30 lg:h-9">
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </NativeSelect>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="relative h-10 flex-1 shrink-0 text-primary hover:bg-secondary hover:text-secondary-foreground sm:flex-none lg:h-9 lg:hidden"
                  onClick={() => setDrawerOpen(true)}
                  aria-haspopup="dialog"
                >
                  <SlidersHorizontal aria-hidden /> Filters
                  {filterCount > 0 && (
                    <Badge variant="accent" className="absolute -top-2 -right-2 size-5 justify-center p-0 text-[11px] font-bold shadow-xs">
                      {filterCount}
                    </Badge>
                  )}
                </Button>
              </div>
            </div>

            <span className="sr-only" role="status">
              {!isLoading && `${mentors.length} mentor${mentors.length === 1 ? "" : "s"} found`}
            </span>

            {chips.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {!isLoading && `${mentors.length} mentor${mentors.length === 1 ? "" : "s"} found`}
                </span>
                {chips.map((chip) => (
                  <Badge key={chip.key} variant="secondary" className="gap-1 py-1 pr-1.5 ring-1 ring-primary/15">
                    {chip.label}
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`Remove filter ${chip.label}`}
                      className="rounded-full p-0.5 transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </Badge>
                ))}
                <button
                  type="button"
                  onClick={clearAll}
                  className="ml-auto text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}
          </CardContent>
        </Card>

          <section aria-label="Mentor results" className="mt-5">
            {data?.isFallback && (
              <p className="mb-4 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-sm leading-relaxed text-secondary-foreground" role="status">
                The API seems offline — showing sample mentors (filters apply to them too). Start the Laravel server to see live data.
              </p>
            )}
            {resultsGrid}
          </section>
        </div>
      </div>
    </main>
  )
}

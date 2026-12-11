import { BadgeCheck, CircleAlert } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { MentorProfile } from "@/types/api"

import { COMPLETION_LABELS } from "./api"

export function PresenceDot({ isOnline, className }: { isOnline: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        isOnline ? "text-primary" : "text-muted-foreground",
        className,
      )}
      aria-label={isOnline ? "Online now" : "Offline"}
    >
      <span
        className={cn(
          "size-2.5 rounded-full",
          isOnline ? "animate-pulse-dot bg-primary" : "bg-muted-foreground/40",
        )}
        aria-hidden
      />
      {isOnline ? "Online" : "Offline"}
    </span>
  )
}

export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <Badge className={cn("bg-primary text-primary-foreground", className)}>
      <BadgeCheck className="mr-1 size-3.5" aria-hidden /> Verified
    </Badge>
  )
}

export function CompletionCard({ profile }: { profile: MentorProfile }) {
  const percent = profile.completion_percent ?? 0
  const missing = profile.completion_missing ?? []

  return (
    <Card className="border-primary/30 bg-secondary/40">
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          Profile completion: {percent}%
          {profile.is_verified ? (
            <VerifiedBadge />
          ) : (
            <Badge variant="outline" className="border-accent text-accent-foreground">
              Verification pending
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          {percent === 100
            ? profile.is_verified
              ? "Your profile is complete and verified — you appear on the Mentors page with the verified badge."
              : "Profile complete! Once the MentorChai team verifies it, your badge and listing go live."
            : "Complete every item below to get the verified badge and appear on the Mentors page."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={percent} aria-label={`Profile ${percent}% complete`} className="[&>div]:bg-primary" />
        {missing.length > 0 && (
          <ul className="grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
            {missing.map((key) => (
              <li key={key} className="flex items-start gap-2">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {COMPLETION_LABELS[key] ?? key}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

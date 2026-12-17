import { ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"

import { AvatarStack } from "./AvatarStack"
import { FeatureChip } from "./FeatureChip"
import { heroCtas, heroFeatures, heroSocialProof, heroSubtext } from "./hero.content"

export function HeroActions() {
  return (
    <>
      <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
        {heroSubtext}
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button asChild size="lg" className="w-full rounded-full text-base sm:w-auto">
          <Link to={heroCtas.primary.to}>
            {heroCtas.primary.label} <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className="w-full rounded-full border-primary/40 text-base text-primary hover:bg-secondary hover:text-secondary-foreground sm:w-auto"
        >
          <Link to={heroCtas.secondary.to}>{heroCtas.secondary.label}</Link>
        </Button>
      </div>

      <div className="mt-7 flex items-center gap-3">
        <AvatarStack
          items={heroSocialProof.avatars}
          overflowLabel={heroSocialProof.overflowLabel}
          avatarClassName="size-10"
          overflowClassName="text-xs"
        />
        <p className="text-sm font-medium text-foreground">{heroSocialProof.text}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {heroFeatures.map((feature) => (
          <FeatureChip key={feature.title} {...feature} />
        ))}
      </div>
    </>
  )
}

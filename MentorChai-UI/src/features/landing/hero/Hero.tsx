import { HeroActions } from "./HeroActions"
import { HeroBadgeRow } from "./HeroBadgeRow"
import { HeroHeadline } from "./HeroHeadline"
import { HeroVisual } from "./HeroVisual"

export function Hero() {
  return (
    <section className="relative overflow-hidden" aria-label="Introduction">
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-16 pt-12 sm:px-6 sm:pb-20 lg:grid-cols-2 lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
        <div>
          <HeroBadgeRow />
          <HeroHeadline />
          <HeroActions />
        </div>

        <HeroVisual />
      </div>
    </section>
  )
}

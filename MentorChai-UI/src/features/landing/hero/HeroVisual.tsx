import { AvatarStack } from "./AvatarStack"
import { DottedWave } from "./DottedWave"
import { FloatingCard } from "./FloatingCard"
import { heroFloatingCards, heroStudentImageAlt } from "./hero.content"

// Real student cutout from the user-provided hero-student.jpg — background
// removed locally, bust-cropped, and purple→teal hue-matched to the theme
// (see src/assets/HERO_IMAGE_CREDITS.md). Saved as WebP with alpha. If the
// asset is ever removed, the flat SVG placeholder below renders instead so
// the layout never breaks.
const heroStudentAssets = import.meta.glob<string>("/src/assets/hero-student.webp", {
  query: "?url",
  import: "default",
  eager: true,
})
const heroStudentSrc = Object.values(heroStudentAssets)[0]

/** Flat SVG stand-in for the student cutout, drawn only with theme tokens. */
function HeroStudentPlaceholder() {
  return (
    <svg
      viewBox="0 0 320 310"
      className="block h-auto w-full"
      aria-hidden
      focusable="false"
    >
      {/* neck + head */}
      <rect x="148" y="108" width="24" height="38" rx="9" className="fill-accent/70" />
      <circle cx="160" cy="82" r="35" className="fill-accent/80" />
      <path d="M125 80a35 35 0 0 1 70 0l-2-14a35 27 0 0 0-66 0z" className="fill-primary/80" />
      {/* torso */}
      <path
        className="fill-primary"
        d="M86 310v-118q0-40 42-48l32-4 32 4q42 8 42 48v118z"
      />
      <path className="fill-primary-foreground/15" d="M148 142h24l4 60h-32z" />
      {/* laptop */}
      <rect
        x="116"
        y="204"
        width="88"
        height="56"
        rx="9"
        className="fill-card stroke-primary"
        strokeWidth="4"
      />
      <rect x="128" y="215" width="64" height="34" rx="5" className="fill-primary/15" />
      <rect x="104" y="258" width="112" height="11" rx="5.5" className="fill-primary" />
    </svg>
  )
}

export function HeroVisual() {
  const live = heroFloatingCards.liveSession
  const progress = heroFloatingCards.progress
  const DurationIcon = progress.durationIcon

  return (
    <div className="relative mx-auto w-full max-w-[420px] px-1 sm:max-w-[480px] lg:max-w-[540px]">
      <div className="relative aspect-square">
        {/* flat tinted circle + outline rings */}
        <div className="absolute inset-0 rounded-full bg-primary/10" aria-hidden />
        <div
          className="absolute inset-5 hidden rounded-full border border-primary/25 md:block"
          aria-hidden
        />
        <div
          className="absolute -inset-3 hidden rounded-full border border-dashed border-accent/40 lg:block"
          aria-hidden
        />

        {/* dot-grid patterns */}
        <div
          className="hero-dot-grid absolute -top-3 right-1 hidden size-36 md:block"
          aria-hidden
        />
        <div
          className="hero-dot-grid absolute bottom-8 -left-3 hidden size-24 lg:block"
          aria-hidden
        />

        <DottedWave />

        {/* student image / placeholder, anchored to the bottom of the circle */}
        <div className="absolute bottom-0 left-1/2 w-[62%] -translate-x-1/2 sm:w-[64%] lg:w-[68%]">
          {heroStudentSrc ? (
            <img
              src={heroStudentSrc}
              alt={heroStudentImageAlt}
              className="block h-auto w-full"
              draggable={false}
            />
          ) : (
            <HeroStudentPlaceholder />
          )}
        </div>

      </div>

      {/* Below lg the cards sit in a grid under the circle so they never overlap
          the student's face/body; on lg they become the floating overlay. */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:block">
        <FloatingCard
          icon={live.icon}
          iconTileClassName={live.iconTileClassName}
          title={live.title}
          subtitle={live.subtitle}
          progressValue={live.progressValue}
          progressLabel={live.progressLabel}
          className="lg:pointer-events-auto lg:absolute lg:-left-8 lg:top-[16%] lg:w-52"
        >
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <AvatarStack
              items={live.avatars}
              overflowLabel={live.overflowLabel}
              avatarClassName="size-7"
              overflowClassName="bg-muted text-[10px] text-muted-foreground"
            />
            <span className="flex items-center gap-1.5 text-xs font-medium text-primary">
              <span className="size-1.5 animate-pulse-dot rounded-full bg-primary" aria-hidden />
              {live.statusLabel}
            </span>
          </div>
        </FloatingCard>

        <FloatingCard
          icon={progress.icon}
          iconTileClassName={progress.iconTileClassName}
          title={progress.title}
          subtitle={progress.subtitle}
          progressValue={progress.progressValue}
          progressLabel={progress.progressLabel}
          progressClassName="[&_[data-slot=progress-indicator]]:bg-accent"
          className="lg:pointer-events-auto lg:absolute lg:-right-6 lg:bottom-[13%] lg:w-52 [animation-delay:1.5s]"
        >
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <DurationIcon className="size-3.5 shrink-0" aria-hidden />
            {progress.durationLabel}
          </p>
        </FloatingCard>
      </div>
    </div>
  )
}

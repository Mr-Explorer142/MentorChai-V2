import { GraduationCap } from "lucide-react"

import { heroHeadline } from "./hero.content"

export function HeroHeadline() {
  return (
    <h1 className="mt-6 text-[2rem] font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
      <span className="block">{heroHeadline.line1}</span>
      <span className="block whitespace-nowrap">
        {heroHeadline.line2Prefix}{" "}
        <span className="text-primary">{heroHeadline.line2Highlight}</span>
        <span
          className="ml-1.5 inline-flex size-7 -translate-y-[0.18em] rotate-[-6deg] items-center justify-center rounded-lg bg-accent text-accent-foreground align-middle sm:size-9"
          aria-hidden
        >
          <GraduationCap className="size-4 sm:size-5" aria-hidden />
        </span>{" "}
        {heroHeadline.line2Suffix}
      </span>
      <span className="block">{heroHeadline.line3}</span>
    </h1>
  )
}

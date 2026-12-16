import { BookOpen } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <main className="mx-auto flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
        <BookOpen className="size-8" aria-hidden />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-primary">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">This cup is empty</h1>
      <p className="mt-3 max-w-sm text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist — or it was already enjoyed.
      </p>
      <Button asChild className="mt-8 bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
        <Link to="/">Back to home</Link>
      </Button>
    </main>
  )
}

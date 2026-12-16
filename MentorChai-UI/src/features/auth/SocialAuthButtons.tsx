import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"

import { socialAuthUrl, type SocialProvider } from "./api"

interface SocialAuthButtonsProps {
  role?: "mentor" | "student"
  remember?: boolean
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 5.04c1.62 0 3.08.56 4.23 1.65l3.14-3.14C17.46 1.8 14.96.75 12 .75 7.62.75 3.84 3.27 1.96 6.96l3.66 2.84C6.5 7.07 9.03 5.04 12 5.04z"
      />
      <path
        fill="#4285F4"
        d="M23.25 12.27c0-.92-.08-1.6-.26-2.31H12v4.19h6.44c-.13 1.08-.83 2.7-2.39 3.79l3.57 2.77c2.14-1.97 3.63-4.87 3.63-8.44z"
      />
      <path
        fill="#FBBC05"
        d="M5.6 14.25c-.24-.71-.38-1.47-.38-2.25s.14-1.54.38-2.25L1.94 6.91C1.19 8.4.75 10.09.75 12s.44 3.6 1.19 5.09l3.66-2.84z"
      />
      <path
        fill="#34A853"
        d="M12 23.25c3.04 0 5.6-1.01 7.46-2.74l-3.57-2.77c-.95.66-2.23 1.13-3.89 1.13-2.97 0-5.5-2.03-6.38-4.62l-3.66 2.84c1.88 3.69 5.66 6.16 10.04 6.16z"
      />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 19 19" className="size-5 dark:invert" aria-hidden>
      <use href="/icons.svg#github-icon" />
    </svg>
  )
}

export function SocialAuthButtons({ role = "student", remember = true }: SocialAuthButtonsProps) {
  const providers: Array<{ id: SocialProvider; label: string; Icon: () => React.JSX.Element }> = [
    { id: "google", label: "Google", Icon: GoogleIcon },
    { id: "github", label: "GitHub", Icon: GitHubIcon },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" aria-hidden />
        or continue with
        <span className="h-px flex-1 bg-border" aria-hidden />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {providers.map(({ id, label, Icon }) => (
          <Button key={id} variant="outline" className="w-full" asChild>
            <a href={socialAuthUrl(id, { role, remember })}>
              <Icon />
              {label}
            </a>
          </Button>
        ))}
      </div>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By continuing, you agree to our{" "}
        <Link to="/privacy-policy" className="font-medium text-primary underline-offset-4 hover:underline">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  )
}

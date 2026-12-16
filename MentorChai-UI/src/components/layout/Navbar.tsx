import { ExternalLink, LayoutDashboard, LogOut, Menu, UserRound } from "lucide-react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { LogoMark } from "@/components/common/LogoMark"
import { NotificationBell } from "@/components/layout/NotificationBell"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { logoutRequest } from "@/features/auth/api"
import { getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

const navLinks = [
  { label: "Features", page: "/features", hash: "#features" },
  { label: "How it works", page: "/how-it-works", hash: "#how-it-works" },
  { label: "Pricing", page: "/pricing", hash: "#pricing" },
]

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="MentorChai home">
      <LogoMark className="size-9 shrink-0" />
      <span className="whitespace-nowrap text-base font-bold tracking-tight sm:text-lg">
        Mentor<span className="text-primary">Chai</span>
      </span>
    </Link>
  )
}

export function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const clearSession = useAuthStore((state) => state.clearSession)

  async function handleLogout() {
    try {
      await logoutRequest()
    } catch {
      // Token may already be invalid — still clear local session.
    } finally {
      clearSession()
      toast.success("Signed out. See you soon!")
      navigate("/")
    }
  }

  const isHome = location.pathname === "/"

  // On the homepage these links smooth-scroll to the section; from anywhere
  // else they navigate to that section's own dedicated page.
  function renderNavLink(link: (typeof navLinks)[number], className: string) {
    return isHome ? (
      <a href={link.hash} className={className}>
        {link.label}
      </a>
    ) : (
      <Link to={link.page} className={className}>
        {link.label}
      </Link>
    )
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        <div className="flex items-center gap-8">
          <Logo />
          <ul className="hidden items-center gap-6 lg:flex">
            {navLinks.map((link) => (
              <li key={link.page}>
                {renderNavLink(
                  link,
                  "text-sm font-medium text-muted-foreground transition-colors hover:text-primary",
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            asChild
            className="hidden bg-accent font-semibold text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300 sm:inline-flex"
          >
            <Link to="/mentors">Find Mentors</Link>
          </Button>
          <ThemeToggle />

          {user ? (
            <>
              <NotificationBell />
              <Button
                asChild
                variant="ghost"
                className="hidden text-primary hover:bg-secondary hover:text-secondary-foreground sm:inline-flex"
              >
                <Link to="/dashboard">
                  <LayoutDashboard aria-hidden /> Dashboard
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu">
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                    <p className="mt-0.5 text-xs font-medium text-primary capitalize">{user.role}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/dashboard")} className="cursor-pointer">
                    <LayoutDashboard className="mr-2 size-4" aria-hidden /> Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("/profile")} className="cursor-pointer">
                    <UserRound className="mr-2 size-4" aria-hidden /> My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      navigate(user.role === "mentor" ? `/mentors/${user.id}` : `/students/${user.id}`)
                    }
                    className="cursor-pointer"
                  >
                    <ExternalLink className="mr-2 size-4" aria-hidden /> Public profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleLogout} className="cursor-pointer">
                    <LogOut className="mr-2 size-4" aria-hidden /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden text-primary hover:bg-secondary hover:text-secondary-foreground sm:inline-flex">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild className="bg-primary px-3 text-primary-foreground hover:bg-primary/90 dark:hover:bg-teal-300 sm:px-4">
                <Link to="/register">Get Started</Link>
              </Button>
            </>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:bg-secondary lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-background">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-4 flex flex-col gap-1 px-4" aria-label="Mobile navigation">
                {navLinks.map((link) => (
                  <span key={link.page}>
                    {renderNavLink(
                      link,
                      "block rounded-md px-3 py-2.5 text-base font-medium text-foreground hover:bg-secondary hover:text-secondary-foreground",
                    )}
                  </span>
                ))}
                <Button asChild className="mt-3 bg-accent font-semibold text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300">
                  <Link to="/mentors">Find Mentors</Link>
                </Button>
                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-5">
                  {user ? (
                    <>
                      <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 dark:hover:bg-teal-300">
                        <Link to="/dashboard">Go to Dashboard</Link>
                      </Button>
                      <Button asChild variant="outline">
                        <Link to="/profile">My Profile</Link>
                      </Button>
                      <Button variant="outline" onClick={handleLogout}>
                        Sign out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 dark:hover:bg-teal-300">
                        <Link to="/register">Get Started</Link>
                      </Button>
                      <Button asChild variant="outline">
                        <Link to="/login">Log in</Link>
                      </Button>
                    </>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  )
}

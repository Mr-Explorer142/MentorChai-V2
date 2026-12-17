import { ExternalLink, LayoutDashboard, LogOut, Menu, UserRound } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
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
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { logoutRequest } from "@/features/auth/api"
import { getInitials } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"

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
  const user = useAuthStore((state) => state.user)
  const clearSession = useAuthStore((state) => state.clearSession)
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleLogout() {
    try {
      await logoutRequest()
    } catch {
      // Token may already be invalid — still clear local session.
    } finally {
      clearSession()
      setMobileOpen(false)
      toast.success("Signed out. See you soon!")
      navigate("/")
    }
  }

  const closeMobile = () => setMobileOpen(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
      <nav
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        <Logo />

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button
            asChild
            variant="accent"
            className="hidden md:inline-flex"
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
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full ring-offset-background transition-shadow hover:ring-2 hover:ring-ring/40"
                    aria-label="Account menu"
                  >
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 p-1.5">
                  <div className="px-2 py-1.5">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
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
              <Button asChild className="px-3 sm:px-4">
                <Link to="/register">Get Started</Link>
              </Button>
            </>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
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
            <SheetContent side="right" className="w-[85vw] max-w-xs bg-popover">
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <SheetTitle className="text-left">
                  <Logo />
                </SheetTitle>
                <SheetDescription className="sr-only">Site navigation menu</SheetDescription>
              </SheetHeader>

              <nav className="flex flex-col gap-1 overflow-y-auto px-4 py-4" aria-label="Mobile navigation">
                <Button asChild variant="accent">
                  <Link to="/mentors" onClick={closeMobile}>Find Mentors</Link>
                </Button>

                {user && (
                  <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-secondary/50 px-3 py-2.5">
                    <Avatar className="size-9 shrink-0">
                      <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground capitalize">{user.role}</p>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-5">
                  {user ? (
                    <>
                      <Button asChild>
                        <Link to="/dashboard" onClick={closeMobile}>Go to Dashboard</Link>
                      </Button>
                      <Button asChild variant="outline">
                        <Link to="/profile" onClick={closeMobile}>My Profile</Link>
                      </Button>
                      <Button variant="outline" onClick={handleLogout}>
                        Sign out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button asChild>
                        <Link to="/register" onClick={closeMobile}>Get Started</Link>
                      </Button>
                      <Button asChild variant="outline">
                        <Link to="/login" onClick={closeMobile}>Log in</Link>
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

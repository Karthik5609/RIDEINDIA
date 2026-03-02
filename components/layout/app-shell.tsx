"use client"

import React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BadgeCheck,
  FileText,
  Heart,
  LogOut,
  MapPin,
  Menu,
  ReceiptIndianRupee,
  ShieldCheck,
  TriangleAlert,
  Users,
  X,
  Zap,
} from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { MotorbikeIcon } from "@/components/ui/motorbike-icon"

const PUBLIC_PATH_PREFIXES = ["/auth", "/terms", "/privacy", "/thumbnail", "/thumbnails"]
const APP_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Zap },
  { href: "/profile", label: "Profile", icon: Users },
  { href: "/bikes", label: "My Bikes", icon: MotorbikeIcon },
  { href: "/feed", label: "Feed", icon: Heart },
  { href: "/hazards", label: "Hazards", icon: TriangleAlert },
  { href: "/checkins", label: "Ride Check-in", icon: ShieldCheck },
  { href: "/trips", label: "Trips", icon: MapPin },
  { href: "/cost-split", label: "Cost Split", icon: ReceiptIndianRupee },
  { href: "/vault", label: "Vault", icon: FileText },
  { href: "/trust", label: "Trust Score", icon: BadgeCheck },
  { href: "/mentoring", label: "Mentoring", icon: Users },
]

function isPublicPath(pathname: string | null) {
  if (!pathname) return true
  if (pathname === "/") return true
  return PUBLIC_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = React.useState(false)

  const publicRoute = isPublicPath(pathname)

  React.useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  React.useEffect(() => {
    if (!publicRoute && !isLoading && !isAuthenticated) {
      router.replace("/auth/login")
    }
  }, [isAuthenticated, isLoading, publicRoute, router])

  React.useEffect(() => {
    if (!isAuthenticated) return
    APP_NAV_ITEMS.forEach((item) => {
      router.prefetch(item.href)
    })
  }, [isAuthenticated, router])

  if (publicRoute) {
    return <>{children}</>
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading your dashboard...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === href
    return Boolean(pathname?.startsWith(href))
  }

  const handleLogout = () => {
    logout()
    router.replace("/auth/login")
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-col overflow-hidden border-r border-border/70 bg-zinc-950/90 backdrop-blur-lg transition-transform duration-300 lg:relative lg:translate-x-0`}
      >
        <div className="border-b border-border/80 p-6">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">RideIndia</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">Riders Unite</p>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-5 py-5">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                className={`group flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                  active
                    ? "border-primary/30 bg-primary/10"
                    : "border-transparent hover:border-primary/30 hover:bg-primary/10"
                }`}
                onClick={() => setSidebarOpen(false)}
                onMouseEnter={() => router.prefetch(item.href)}
              >
                <Icon
                  className={`h-5 w-5 transition-colors ${
                    active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  }`}
                />
                <span
                  className={`font-medium ${
                    active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                  }`}
                >
                  {item.label}
                </span>
                {active && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}
              </Link>
            )
          })}
        </nav>

        <div className="mt-auto shrink-0 border-t border-border/80 p-5">
          <div className="mb-4 rounded-xl border border-border/80 bg-zinc-900/80 p-3">
            <p className="truncate text-sm font-medium text-foreground">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="w-full gap-2 border-border/80 bg-zinc-900/70 text-foreground hover:border-primary/35 hover:bg-primary/10"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-border/70 bg-zinc-950/85 px-4 py-4 backdrop-blur lg:hidden">
          <h1 className="text-xl font-semibold text-foreground">RideIndia</h1>
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex-1 overflow-auto px-4 py-5 lg:px-8 lg:py-8 xl:px-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}

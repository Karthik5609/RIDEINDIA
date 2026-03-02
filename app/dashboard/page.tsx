"use client"

import React from "react"
import Link from "next/link"
import { ArrowRight, Calendar, Heart, MapPin, Plus, Users, X } from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { MotorbikeIcon } from "@/components/ui/motorbike-icon"

interface DashboardExperience {
  id: string
  title: string
  location: string
  userName: string
  date: string
}

interface DashboardTrip {
  id: string
  title: string
  startPoint: string
  endPoint: string
  departureDate: string
}

interface DashboardMentor {
  id: string
  name: string
  city: string
  rating: number
}

export default function DashboardPage() {
  const { user, token } = useAuth()
  const [bikeCount, setBikeCount] = React.useState(0)
  const [experienceCount, setExperienceCount] = React.useState(0)
  const [tripCount, setTripCount] = React.useState(0)
  const [mentorCount, setMentorCount] = React.useState(0)
  const [recentExperiences, setRecentExperiences] = React.useState<
    DashboardExperience[]
  >([])
  const [upcomingTrips, setUpcomingTrips] = React.useState<DashboardTrip[]>([])
  const [topMentors, setTopMentors] = React.useState<DashboardMentor[]>([])

  React.useEffect(() => {
    if (!token) return

    const fetchDashboardData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` }
        const [bikesResponse, feedResponse, tripsResponse, mentorsResponse] =
          await Promise.all([
            fetch("/api/bikes", { headers }),
            fetch("/api/feed", { headers }),
            fetch("/api/trips", { headers }),
            fetch("/api/mentoring/mentors", { headers }),
          ])

        if (bikesResponse.ok) {
          const bikesData: { bikes: Array<{ id: string }> } =
            await bikesResponse.json()
          setBikeCount(bikesData.bikes.length)
        }

        if (feedResponse.ok) {
          const feedData: {
            experiences: Array<{
              id: string
              title: string
              location: string
              userName: string
              date: string
            }>
          } = await feedResponse.json()
          setExperienceCount(feedData.experiences.length)
          setRecentExperiences(feedData.experiences.slice(0, 3))
        }

        if (tripsResponse.ok) {
          const tripsData: {
            trips: Array<{
              id: string
              title: string
              startPoint: string
              endPoint: string
              departureDate: string
            }>
          } = await tripsResponse.json()
          setTripCount(tripsData.trips.length)
          setUpcomingTrips(tripsData.trips.slice(0, 3))
        }

        if (mentorsResponse.ok) {
          const mentorsData: {
            mentors: Array<{
              id: string
              name: string
              city: string
              rating: number
            }>
          } = await mentorsResponse.json()
          setMentorCount(mentorsData.mentors.length)
          setTopMentors(mentorsData.mentors.slice(0, 3))
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error)
      }
    }

    fetchDashboardData()
  }, [token])

  return (
    <div className="space-y-10">
      <section
        className="ride-surface ride-fade-up rounded-3xl p-6 sm:p-8"
        style={{ "--delay": "60ms" } as React.CSSProperties}
      >
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Your RideIndia command center for rides, trips, mentoring, and bike updates.
        </p>
      </section>

      <section className="space-y-5">
        <h2 className="ride-fade-up text-xl font-semibold tracking-tight text-foreground sm:text-2xl" style={{ "--delay": "90ms" } as React.CSSProperties}>
          Your Activity
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={MotorbikeIcon}
            label="My Bikes"
            value={String(bikeCount)}
            href="/bikes"
            delay="120ms"
          />
          <StatCard
            icon={Heart}
            label="Experiences"
            value={String(experienceCount)}
            href="/feed"
            delay="170ms"
          />
          <StatCard
            icon={MapPin}
            label="Trips"
            value={String(tripCount)}
            href="/trips"
            delay="220ms"
          />
          <StatCard
            icon={Users}
            label="Mentors"
            value={String(mentorCount)}
            href="/mentoring"
            delay="270ms"
          />
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="ride-fade-up text-xl font-semibold tracking-tight text-foreground sm:text-2xl" style={{ "--delay": "120ms" } as React.CSSProperties}>
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <QuickActionCard
            title="Add a New Bike"
            description="Register your motorcycle and maintain details."
            icon={MotorbikeIcon}
            href="/bikes"
            buttonText="Add Bike"
            delay="150ms"
          />
          <QuickActionCard
            title="Share a Ride"
            description="Post your latest riding experience with photos and notes."
            icon={Heart}
            href="/feed"
            buttonText="Share Experience"
            delay="200ms"
          />
          <QuickActionCard
            title="Organize a Trip"
            description="Plan a group ride and invite fellow riders."
            icon={MapPin}
            href="/trips"
            buttonText="Create Trip"
            delay="250ms"
          />
          <QuickActionCard
            title="Find a Mentor"
            description="Connect with experienced riders and level up your skills."
            icon={Users}
            href="/mentoring"
            buttonText="Explore Mentors"
            delay="300ms"
          />
          <QuickActionCard
            title="Start Ride Check-in"
            description="Share live ride status and mark safe after reaching."
            icon={MapPin}
            href="/checkins"
            buttonText="Open Check-in"
            delay="340ms"
          />
          <QuickActionCard
            title="Split Trip Cost"
            description="Record fuel, toll, food and split trip expenses fairly."
            icon={Calendar}
            href="/cost-split"
            buttonText="Manage Split"
            delay="380ms"
          />
          <QuickActionCard
            title="Vault Documents"
            description="Keep insurance, PUC and service records in one place."
            icon={MotorbikeIcon}
            href="/vault"
            buttonText="Open Vault"
            delay="420ms"
          />
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="ride-fade-up text-xl font-semibold tracking-tight text-foreground sm:text-2xl" style={{ "--delay": "140ms" } as React.CSSProperties}>
          Community Highlights
        </h2>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <HighlightCard
            title="Recent Rides"
            icon={Heart}
            href="/feed"
            emptyText="No rides yet"
            emptyButtonText="Share Your First Ride"
            delay="180ms"
            items={recentExperiences.map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: `${item.userName} - ${item.location}`,
              meta: new Date(item.date).toLocaleDateString(),
            }))}
          />
          <HighlightCard
            title="Upcoming Trips"
            icon={MapPin}
            href="/trips"
            emptyText="No upcoming trips"
            emptyButtonText="Organize a Trip"
            delay="230ms"
            items={upcomingTrips.map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: `${item.startPoint} -> ${item.endPoint}`,
              meta: new Date(item.departureDate).toLocaleDateString(),
            }))}
          />
          <HighlightCard
            title="Top Mentors"
            icon={Users}
            href="/mentoring"
            emptyText="No mentors yet"
            emptyButtonText="Find Your Mentor"
            delay="280ms"
            items={topMentors.map((item) => ({
              id: item.id,
              title: item.name,
              subtitle: item.city,
              meta: `${item.rating.toFixed(1)} rating`,
            }))}
          />
        </div>
      </section>

      <section
        className="ride-surface ride-fade-up rounded-3xl p-6 sm:p-8"
        style={{ "--delay": "220ms" } as React.CSSProperties}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Complete Your Profile</h2>
            <p className="mt-1 text-muted-foreground">
              Update your experience and city to unlock better mentor and trip matches.
            </p>
          </div>
          <Link href="/profile">
            <Button className="gap-2 border border-primary/35 bg-primary px-6 text-primary-foreground hover:bg-primary/90">
              <ArrowRight className="w-4 h-4" />
              Update Profile
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  delay,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  href: string
  delay: string
}) {
  return (
    <Link
      href={href}
      className="ride-fade-up block"
      style={{ "--delay": delay } as React.CSSProperties}
    >
      <Card className="ride-surface ride-elevate h-full rounded-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {label}
            </p>
            <p className="mt-3 text-4xl font-bold text-foreground">{value}</p>
          </div>
          <div className="ride-glow-ring rounded-xl bg-primary/15 p-3">
            <Icon className="h-7 w-7 text-primary" />
          </div>
        </div>
      </Card>
    </Link>
  )
}

function QuickActionCard({
  title,
  description,
  icon: Icon,
  href,
  buttonText,
  delay,
}: {
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  href: string
  buttonText: string
  delay: string
}) {
  return (
    <Link
      href={href}
      className="ride-fade-up block"
      style={{ "--delay": delay } as React.CSSProperties}
    >
      <Card className="ride-surface ride-elevate h-full rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <div className="ride-glow-ring rounded-xl bg-primary/15 p-3">
            <Icon className="h-7 w-7 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-foreground transition-colors group-hover:text-primary">
              {title}
            </h3>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">{description}</p>
            <Button
              variant="outline"
              size="sm"
              className="pointer-events-none gap-2 border-white/20 bg-background/30 text-foreground transition-colors"
            >
              <Plus className="w-4 h-4" />
              {buttonText}
            </Button>
          </div>
        </div>
      </Card>
    </Link>
  )
}

function HighlightCard({
  title,
  icon: Icon,
  href,
  emptyText,
  emptyButtonText,
  items,
  delay,
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  href: string
  emptyText: string
  emptyButtonText?: string
  items: Array<{ id: string; title: string; subtitle: string; meta: string }>
  delay: string
}) {
  const [selectedItem, setSelectedItem] = React.useState<(typeof items)[0] | null>(null)

  return (
    <>
      <Card
        className="ride-surface ride-elevate ride-fade-up flex h-full flex-col rounded-2xl p-6"
        style={{ "--delay": delay } as React.CSSProperties}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="ride-glow-ring rounded-lg bg-primary/15 p-2">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-foreground">{title}</h3>
          </div>
          <Link
            href={href}
            className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 rounded-lg bg-primary/10 p-4">
              <Icon className="mx-auto h-12 w-12 text-muted-foreground/60" />
            </div>
            <p className="mb-4 text-sm text-muted-foreground">{emptyText}</p>
            {emptyButtonText && (
              <Link href={href}>
                <Button size="sm" variant="outline" className="border-white/20 bg-background/30">
                  {emptyButtonText}
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="flex-1 space-y-3">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="w-full rounded-xl border border-border/80 bg-zinc-950/55 p-4 text-left transition-colors hover:border-primary/35 hover:bg-zinc-900/75"
              >
                <p className="font-semibold text-foreground">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.subtitle}</p>
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {item.meta}
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <Card className="ride-surface w-full max-w-md overflow-y-auto">
            <div className="sticky top-0 flex items-center justify-between border-b border-white/10 bg-black/45 p-6 backdrop-blur">
              <h2 className="text-lg font-bold text-foreground">{title}</h2>
              <button
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <h3 className="mb-2 text-xl font-bold text-foreground">{selectedItem.title}</h3>
                <p className="text-sm text-muted-foreground">{selectedItem.subtitle}</p>
              </div>

              <div className="rounded-lg border border-primary/20 bg-primary/10 p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>
                    <strong>Date:</strong> {selectedItem.meta}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={() => setSelectedItem(null)}>
                  Close
                </Button>
                <Link href={href} className="flex-1">
                  <Button variant="outline" className="w-full border-white/20 bg-background/30">
                    View All
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}


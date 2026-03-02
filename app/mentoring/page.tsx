"use client"

import React, { useEffect, useMemo, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Star, Users, Award, Send } from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"

interface Mentor {
  id: string
  name: string
  experience: "beginner" | "intermediate" | "advanced" | "expert"
  ridingYears: number
  bio: string
  city: string
  mentees: number
  rating: number
  hasRequested: boolean
}

interface MentorMatch extends Mentor {
  matchScore: number
  matchReason: string
}

export default function MentoringPage() {
  const { token, user, updateUser } = useAuth()
  const [mentors, setMentors] = useState<Mentor[]>([])
  const [matches, setMatches] = useState<MentorMatch[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMatches, setIsLoadingMatches] = useState(true)
  const [isBecomingMentor, setIsBecomingMentor] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterExperience, setFilterExperience] = useState<
    Mentor["experience"] | "all"
  >("all")
  const [requestedMentors, setRequestedMentors] = useState<string[]>([])

  const canBecomeMentor = useMemo(() => {
    if (!user) return false
    if (user.isMentor) return false

    return (
      user.experience === "advanced" ||
      user.experience === "expert" ||
      (user.ridingYears ?? 0) >= 5
    )
  }, [user])

  useEffect(() => {
    if (!token) {
      setIsLoading(false)
      return
    }

    const loadMentors = async () => {
      try {
        setIsLoading(true)
        const query = new URLSearchParams()
        if (searchQuery.trim()) query.set("search", searchQuery.trim())
        if (filterExperience !== "all") query.set("experience", filterExperience)

        const response = await fetch(`/api/mentoring/mentors?${query.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to load mentors")
        }

        const items = data.mentors as Mentor[]
        setMentors(items)
        setRequestedMentors(
          items.filter((mentor) => mentor.hasRequested).map((mentor) => mentor.id)
        )
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load mentors"
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    loadMentors()
  }, [filterExperience, searchQuery, token])

  useEffect(() => {
    if (!token) {
      setIsLoadingMatches(false)
      return
    }

    const loadMatches = async () => {
      try {
        setIsLoadingMatches(true)
        const response = await fetch("/api/mentoring/match", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error || "Failed to load mentor matches")
        }
        const matchItems = data.matches as MentorMatch[]
        setMatches(matchItems)
        setRequestedMentors((prev) => {
          const merged = new Set(prev)
          matchItems.forEach((match) => {
            if (match.hasRequested) merged.add(match.id)
          })
          return Array.from(merged)
        })
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load mentor matches"
        toast.error(message)
      } finally {
        setIsLoadingMatches(false)
      }
    }

    loadMatches()
  }, [token])

  const handleRequestMentoring = async (mentorId: string) => {
    if (!token) {
      toast.error("Please login again")
      return
    }

    try {
      const response = await fetch("/api/mentoring/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mentorId }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send request")
      }

      setRequestedMentors((prev) =>
        prev.includes(mentorId) ? prev : [...prev, mentorId]
      )
      toast.success("Mentoring request sent")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to send request"
      toast.error(message)
    }
  }

  const handleBecomeMentor = async () => {
    if (!token) {
      toast.error("Please login again")
      return
    }

    if (!canBecomeMentor) {
      toast.error("You need advanced experience or 5+ riding years")
      return
    }

    try {
      setIsBecomingMentor(true)
      const response = await fetch("/api/mentoring/become-mentor", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update mentor status")
      }

      updateUser(data.user)
      toast.success("You are now visible as a mentor")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to become mentor"
      toast.error(message)
    } finally {
      setIsBecomingMentor(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div
        className="ride-fade-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ "--delay": "80ms" } as React.CSSProperties}
      >
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Find a Mentor
          </h1>
          <p className="text-muted-foreground">
            Learn from experienced riders to improve your skills
          </p>
        </div>
        {!user?.isMentor && (
          <Button
            className="gap-2 border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={isBecomingMentor}
            onClick={handleBecomeMentor}
          >
            <Award className="w-4 h-4" />
            {isBecomingMentor ? "Updating..." : "Become a Mentor"}
          </Button>
        )}
      </div>

      <Card
        className="ride-surface ride-fade-up rounded-2xl p-4"
        style={{ "--delay": "120ms" } as React.CSSProperties}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search Mentors</Label>
              <Input
                id="search"
                placeholder="Search by name or city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="experience">Experience Level</Label>
              <select
                id="experience"
                value={filterExperience}
                onChange={(e) =>
                  setFilterExperience(
                    e.target.value as Mentor["experience"] | "all"
                  )
                }
                className="w-full rounded-md border border-white/15 bg-background/60 px-3 py-2 text-foreground"
              >
                <option value="all">All Levels</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      <Card
        className="ride-surface ride-fade-up rounded-2xl p-5"
        style={{ "--delay": "130ms" } as React.CSSProperties}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Mentor Match</h2>
          <span className="text-xs text-muted-foreground">Personalized by city and experience</span>
        </div>

        {isLoadingMatches ? (
          <p className="text-sm text-muted-foreground">Loading mentor matches...</p>
        ) : matches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No strong matches yet. Complete profile to improve matching.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {matches.map((match) => (
              <Card key={match.id} className="border border-border/70 bg-zinc-950/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">{match.name}</p>
                    <p className="text-xs text-muted-foreground">{match.city}</p>
                    <p className="mt-1 text-xs text-primary">{match.matchReason}</p>
                  </div>
                  <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                    {match.matchScore}%
                  </span>
                </div>
                <Button
                  className="mt-3 w-full gap-2"
                  variant={requestedMentors.includes(match.id) ? "outline" : "default"}
                  onClick={() => handleRequestMentoring(match.id)}
                  disabled={requestedMentors.includes(match.id)}
                >
                  <Send className="w-4 h-4" />
                  {requestedMentors.includes(match.id) ? "Request Sent" : "Request Mentoring"}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </Card>

      <div className="space-y-4">
        {isLoading ? (
          <Card
            className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
            style={{ "--delay": "140ms" } as React.CSSProperties}
          >
            <p className="text-muted-foreground">Loading mentors...</p>
          </Card>
        ) : mentors.length === 0 ? (
          <Card
            className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
            style={{ "--delay": "140ms" } as React.CSSProperties}
          >
            <p className="text-muted-foreground">
              No mentors found matching your criteria
            </p>
          </Card>
        ) : (
          mentors.map((mentor, index) => (
            <Card
              key={mentor.id}
              className="ride-surface ride-edge ride-elevate ride-fade-up rounded-2xl p-6"
              style={{ "--delay": `${160 + index * 45}ms` } as React.CSSProperties}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-sm font-semibold text-primary">
                      {mentor.name
                          .split(" ")
                          .map((part) => part[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">
                          {mentor.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {mentor.city}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{mentor.rating.toFixed(1)}</span>
                  </div>
                </div>

                <p className="text-foreground/80">{mentor.bio}</p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    <span className="capitalize">{mentor.experience}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{mentor.ridingYears} years</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>{mentor.mentees} mentees</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <Button
                    onClick={() => handleRequestMentoring(mentor.id)}
                    disabled={requestedMentors.includes(mentor.id)}
                    className="gap-2"
                    variant={requestedMentors.includes(mentor.id) ? "outline" : "default"}
                  >
                    <Send className="w-4 h-4" />
                    {requestedMentors.includes(mentor.id)
                      ? "Request Sent"
                      : "Request Mentoring"}
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Card
        className="ride-surface ride-fade-up rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-6"
        style={{ "--delay": "220ms" } as React.CSSProperties}
      >
        <h3 className="font-semibold mb-2">How Mentoring Works</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>- Find experienced mentors in the community</li>
          <li>- Send a mentoring request</li>
          <li>- Get matched and start guided riding growth</li>
        </ul>
      </Card>
    </div>
  )
}


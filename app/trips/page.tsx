"use client"

import React, { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Users, MapPin, Calendar } from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"

interface Trip {
  id: string
  organizerId: string
  organizerName: string
  title: string
  description: string
  startPoint: string
  endPoint: string
  distance: number
  difficulty: "easy" | "moderate" | "challenging"
  departureDate: string
  duration: number
  maxParticipants: number
  participants: number
  status: "planning" | "upcoming" | "ongoing" | "completed"
  isJoined: boolean
}

const TRIP_STATUS_OPTIONS: Array<Trip["status"] | "all"> = [
  "all",
  "planning",
  "upcoming",
  "ongoing",
  "completed",
]

export default function TripsPage() {
  const { token } = useAuth()
  const [trips, setTrips] = useState<Trip[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState<Trip["status"] | "all">("all")
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    startPoint: "",
    endPoint: "",
    distance: "",
    difficulty: "moderate" as Trip["difficulty"],
    departureDate: "",
    duration: "",
    maxParticipants: "",
  })

  useEffect(() => {
    if (!token) {
      setIsLoading(false)
      return
    }

    const loadTrips = async () => {
      try {
        setIsLoading(true)
        const query = filterStatus === "all" ? "" : `?status=${filterStatus}`
        const response = await fetch(`/api/trips${query}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to load trips")
        }

        setTrips(data.trips as Trip[])
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load trips"
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    loadTrips()
  }, [filterStatus, token])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      startPoint: "",
      endPoint: "",
      distance: "",
      difficulty: "moderate",
      departureDate: "",
      duration: "",
      maxParticipants: "",
    })
  }

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    if (
      !formData.title ||
      !formData.description ||
      !formData.startPoint ||
      !formData.endPoint ||
      !formData.departureDate ||
      !formData.maxParticipants
    ) {
      toast.error("Please fill all required trip fields")
      return
    }

    try {
      setIsSubmitting(true)
      const response = await fetch("/api/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          startPoint: formData.startPoint,
          endPoint: formData.endPoint,
          distance: Number(formData.distance) || 0,
          difficulty: formData.difficulty,
          departureDate: formData.departureDate,
          duration: Number(formData.duration) || 1,
          maxParticipants: Number(formData.maxParticipants),
        }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create trip")
      }

      setTrips((prev) => [data.trip as Trip, ...prev])
      setIsCreating(false)
      resetForm()
      toast.success("Trip created")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create trip"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleJoinTrip = async (id: string) => {
    if (!token) {
      toast.error("Please login again")
      return
    }

    try {
      const response = await fetch(`/api/trips/${id}/join`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to join trip")
      }

      setTrips((prev) =>
        prev.map((trip) =>
          trip.id === id
            ? {
                ...trip,
                participants: data.participants as number,
                maxParticipants: data.maxParticipants as number,
                isJoined: true,
              }
            : trip
        )
      )
      toast.success("Joined trip")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to join trip"
      toast.error(message)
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
            Group Trips
          </h1>
          <p className="text-muted-foreground">
            Organize or join rides with fellow riders
          </p>
        </div>
        <Button
          onClick={() => setIsCreating((prev) => !prev)}
          className="gap-2 border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Organize Trip
        </Button>
      </div>

      {isCreating && (
        <Card
          className="ride-surface ride-open rounded-2xl p-6"
        >
          <h2 className="text-xl font-semibold mb-4">Organize a New Trip</h2>
          <form onSubmit={handleCreateTrip} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Trip Title *</Label>
              <Input
                id="title"
                name="title"
                placeholder="e.g., Weekend Ghat Ride"
                value={formData.title}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Describe your trip..."
                value={formData.description}
                onChange={handleInputChange}
                className="min-h-20"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startPoint">Starting Point *</Label>
                <Input
                  id="startPoint"
                  name="startPoint"
                  placeholder="e.g., Bangalore"
                  value={formData.startPoint}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endPoint">Ending Point *</Label>
                <Input
                  id="endPoint"
                  name="endPoint"
                  placeholder="e.g., Ooty"
                  value={formData.endPoint}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="distance">Distance (km)</Label>
                <Input
                  id="distance"
                  name="distance"
                  type="number"
                  placeholder="0"
                  value={formData.distance}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty Level</Label>
              <select
                id="difficulty"
                name="difficulty"
                value={formData.difficulty}
                onChange={handleInputChange}
                className="w-full rounded-md border border-white/15 bg-background/60 px-3 py-2 text-foreground"
              >
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                  <option value="challenging">Challenging</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="departureDate">Departure Date *</Label>
                <Input
                  id="departureDate"
                  name="departureDate"
                  type="date"
                  value={formData.departureDate}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (days)</Label>
                <Input
                  id="duration"
                  name="duration"
                  type="number"
                  placeholder="1"
                  value={formData.duration}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxParticipants">Max Participants *</Label>
                <Input
                  id="maxParticipants"
                  name="maxParticipants"
                  type="number"
                  placeholder="10"
                  value={formData.maxParticipants}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Trip"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/20 bg-background/30"
                onClick={() => {
                  resetForm()
                  setIsCreating(false)
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div
        className="ride-fade-up flex gap-2 overflow-x-auto pb-2"
        style={{ "--delay": "140ms" } as React.CSSProperties}
      >
        {TRIP_STATUS_OPTIONS.map((status) => (
          <Button
            key={status}
            variant={filterStatus === status ? "default" : "outline"}
            onClick={() => setFilterStatus(status)}
            className="capitalize whitespace-nowrap border-white/20 bg-background/30"
          >
            {status}
          </Button>
        ))}
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <Card
            className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
            style={{ "--delay": "160ms" } as React.CSSProperties}
          >
            <p className="text-muted-foreground">Loading trips...</p>
          </Card>
        ) : trips.length === 0 ? (
          <Card
            className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
            style={{ "--delay": "160ms" } as React.CSSProperties}
          >
            <p className="text-muted-foreground">No trips found</p>
          </Card>
        ) : (
          trips.map((trip, index) => (
            <Card
              key={trip.id}
              className="ride-surface ride-edge ride-elevate ride-fade-up rounded-2xl p-6"
              style={{ "--delay": `${170 + index * 50}ms` } as React.CSSProperties}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Organized by {trip.organizerName}
                    </p>
                    <h3 className="text-xl font-semibold text-foreground">
                      {trip.title}
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                      trip.status === "planning"
                        ? "bg-sky-500/20 text-sky-300"
                        : trip.status === "upcoming"
                        ? "bg-amber-500/20 text-amber-300"
                        : trip.status === "ongoing"
                        ? "bg-orange-500/20 text-orange-300"
                        : "bg-zinc-500/30 text-zinc-200"
                    }`}
                  >
                    {trip.status}
                  </span>
                </div>

                <p className="text-foreground/80">{trip.description}</p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {trip.startPoint} - {trip.endPoint}
                  </div>
                  <div>{trip.distance} km</div>
                  <div>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        trip.difficulty === "easy"
                          ? "bg-teal-500/20 text-teal-300"
                          : trip.difficulty === "moderate"
                          ? "bg-sky-500/20 text-sky-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {trip.difficulty.charAt(0).toUpperCase() +
                        trip.difficulty.slice(1)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {new Date(trip.departureDate).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    {trip.participants}/{trip.maxParticipants} riders
                  </div>
                  <Button
                    onClick={() => handleJoinTrip(trip.id)}
                    disabled={trip.isJoined || trip.participants >= trip.maxParticipants}
                    variant={
                      trip.isJoined || trip.participants >= trip.maxParticipants
                        ? "outline"
                        : "default"
                    }
                  >
                    {trip.isJoined
                      ? "Joined"
                      : trip.participants >= trip.maxParticipants
                      ? "Trip Full"
                      : "Join Trip"}
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}


"use client"

import React from "react"
import {
  AlertTriangle,
  Check,
  LocateFixed,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"

type HazardType =
  | "pothole"
  | "gravel"
  | "waterlogging"
  | "accident"
  | "oil_spill"
  | "police_check"
  | "road_block"
  | "construction"
  | "animal_crossing"

type HazardSeverity = "low" | "medium" | "high"
type HazardVote = "confirmed" | "rejected" | null

interface Hazard {
  id: string
  reporterId: string
  reporterName: string
  type: HazardType
  severity: HazardSeverity
  description: string
  address: string
  latitude: number
  longitude: number
  status: "active" | "resolved"
  confirmations: number
  rejections: number
  userVote: HazardVote
  createdAt: string
  expiresAt: string
}

const HAZARD_OPTIONS: Array<{ value: HazardType; label: string }> = [
  { value: "pothole", label: "Pothole" },
  { value: "gravel", label: "Loose Gravel" },
  { value: "waterlogging", label: "Waterlogging" },
  { value: "accident", label: "Accident Spot" },
  { value: "oil_spill", label: "Oil Spill" },
  { value: "police_check", label: "Police Check" },
  { value: "road_block", label: "Road Block" },
  { value: "construction", label: "Construction Zone" },
  { value: "animal_crossing", label: "Animal Crossing" },
]

const SEVERITY_OPTIONS: Array<{ value: HazardSeverity; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
]

function getRelativeTime(isoDate: string) {
  const timestamp = new Date(isoDate).getTime()
  if (Number.isNaN(timestamp)) return "Unknown"

  const seconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000))
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function getSeverityBadge(severity: HazardSeverity) {
  if (severity === "high") return "bg-rose-500/20 text-rose-300 border-rose-500/30"
  if (severity === "medium") return "bg-amber-500/20 text-amber-300 border-amber-500/30"
  return "bg-teal-500/20 text-teal-300 border-teal-500/30"
}

function getGeolocationErrorMessage(error: GeolocationPositionError) {
  if (error.code === error.PERMISSION_DENIED) {
    return "Location permission denied. Allow location access for this site."
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return "Location unavailable. Turn on GPS and try again."
  }
  if (error.code === error.TIMEOUT) {
    return "Location request timed out. Retry in open area."
  }
  return "Could not find your location. Enter latitude/longitude manually."
}

export default function HazardsPage() {
  const { token } = useAuth()
  const [hazards, setHazards] = React.useState<Hazard[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [isCreating, setIsCreating] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isLocating, setIsLocating] = React.useState(false)
  const [useNearby, setUseNearby] = React.useState(false)
  const [currentLocation, setCurrentLocation] = React.useState<{
    latitude: number
    longitude: number
  } | null>(null)
  const [typeFilter, setTypeFilter] = React.useState<HazardType | "all">("all")
  const [severityFilter, setSeverityFilter] = React.useState<
    HazardSeverity | "all"
  >("all")
  const [formData, setFormData] = React.useState({
    type: "pothole" as HazardType,
    severity: "medium" as HazardSeverity,
    description: "",
    address: "",
    latitude: "",
    longitude: "",
  })

  const loadHazards = React.useCallback(
    async (opts?: { useNearbyLocation?: boolean }) => {
      if (!token) {
        setIsLoading(false)
        return
      }

      let timeoutId: ReturnType<typeof setTimeout> | null = null
      try {
        setIsLoading(true)
        setLoadError(null)
        const params = new URLSearchParams()
        params.set("status", "active")

        if (typeFilter !== "all") params.set("type", typeFilter)
        if (severityFilter !== "all") params.set("severity", severityFilter)

        const shouldUseNearby = opts?.useNearbyLocation ?? useNearby
        if (shouldUseNearby && currentLocation) {
          params.set("lat", String(currentLocation.latitude))
          params.set("lng", String(currentLocation.longitude))
          params.set("radiusKm", "40")
        }

        const controller = new AbortController()
        timeoutId = setTimeout(() => controller.abort(), 12000)

        const response = await fetch(`/api/hazards?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to load hazards")
        }

        setHazards(data.hazards as Hazard[])
      } catch (error) {
        let message = error instanceof Error ? error.message : "Failed to load hazards"
        if (message === "The operation was aborted.") {
          message = "Request timed out. Please retry."
        }
        setLoadError(message)
        toast.error(message)
      } finally {
        if (timeoutId) clearTimeout(timeoutId)
        setIsLoading(false)
      }
    },
    [token, typeFilter, severityFilter, useNearby, currentLocation]
  )

  React.useEffect(() => {
    loadHazards()
  }, [loadHazards])

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser")
      return
    }

    const isLocalHost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    if (!window.isSecureContext && !isLocalHost) {
      toast.error(
        "Location needs HTTPS or localhost. Open on https:// or use http://localhost:3000."
      )
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position.coords.latitude.toFixed(6))
        const longitude = Number(position.coords.longitude.toFixed(6))
        setCurrentLocation({ latitude, longitude })
        setFormData((prev) => ({
          ...prev,
          latitude: String(latitude),
          longitude: String(longitude),
        }))
        setIsLocating(false)
        toast.success("Current location captured")
      },
      (error) => {
        setIsLocating(false)
        toast.error(getGeolocationErrorMessage(error))
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    )
  }

  const resetForm = () => {
    setFormData({
      type: "pothole",
      severity: "medium",
      description: "",
      address: "",
      latitude: "",
      longitude: "",
    })
  }

  const handleCreateHazard = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    const fallbackLatitude = currentLocation?.latitude
    const fallbackLongitude = currentLocation?.longitude
    const latitude = Number(
      formData.latitude !== "" ? formData.latitude : fallbackLatitude
    )
    const longitude = Number(
      formData.longitude !== "" ? formData.longitude : fallbackLongitude
    )

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      toast.error(
        "Location required. Use current location or enter latitude/longitude manually."
      )
      return
    }

    try {
      setIsSubmitting(true)
      const response = await fetch("/api/hazards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: formData.type,
          severity: formData.severity,
          description: formData.description,
          address: formData.address,
          latitude,
          longitude,
        }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to report hazard")
      }

      setHazards((prev) => [data.hazard as Hazard, ...prev])
      resetForm()
      setIsCreating(false)
      toast.success("Hazard reported")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to report hazard"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVote = async (hazardId: string, action: "confirm" | "reject") => {
    if (!token) {
      toast.error("Please login again")
      return
    }

    try {
      const response = await fetch(`/api/hazards/${hazardId}/${action}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to submit vote")
      }

      setHazards((prev) =>
        prev.map((hazard) =>
          hazard.id === hazardId
            ? {
                ...hazard,
                confirmations: data.confirmations as number,
                rejections: data.rejections as number,
                userVote: data.userVote as HazardVote,
              }
            : hazard
        )
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to submit vote"
      toast.error(message)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div
        className="ride-fade-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ "--delay": "70ms" } as React.CSSProperties}
      >
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Road Hazard Map
          </h1>
          <p className="text-muted-foreground">
            Report and verify road dangers to help riders avoid risky routes.
          </p>
        </div>
        <Button
          onClick={() => setIsCreating((prev) => !prev)}
          className="gap-2 border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          {isCreating ? "Close Report Form" : "Report Hazard"}
        </Button>
      </div>

      {isCreating && (
        <Card className="ride-surface ride-open rounded-2xl p-6">
          <h2 className="mb-4 text-xl font-semibold">Report Road Hazard</h2>
          <form onSubmit={handleCreateHazard} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="type">Hazard Type *</Label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="w-full rounded-md border border-white/15 bg-background/60 px-3 py-2 text-foreground"
                >
                  {HAZARD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="severity">Severity *</Label>
                <select
                  id="severity"
                  name="severity"
                  value={formData.severity}
                  onChange={handleInputChange}
                  className="w-full rounded-md border border-white/15 bg-background/60 px-3 py-2 text-foreground"
                >
                  {SEVERITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Area / Landmark</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="e.g., Near Hebbal Flyover, Bengaluru"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Share useful details for riders"
                className="min-h-20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="latitude">Latitude *</Label>
                <Input
                  id="latitude"
                  name="latitude"
                  type="number"
                  step="0.000001"
                  value={formData.latitude}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="longitude">Longitude *</Label>
                <Input
                  id="longitude"
                  name="longitude"
                  type="number"
                  step="0.000001"
                  value={formData.longitude}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="gap-2 border-border/70 bg-zinc-900/60 hover:bg-zinc-900/90"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
              >
                <LocateFixed className="h-4 w-4" />
                {isLocating ? "Locating..." : "Use Current Location"}
              </Button>
              <p className="w-full text-xs text-muted-foreground">
                Tip: Location works on HTTPS or localhost. Browsers usually block GPS on
                `http://192.168.x.x`.
              </p>
              {!currentLocation && (
                <p className="w-full text-xs text-muted-foreground">
                  If GPS fails, enter latitude/longitude manually from Google Maps.
                </p>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Hazard"}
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

      <Card className="ride-surface rounded-2xl p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as HazardType | "all")}
              className="rounded-md border border-white/15 bg-background/60 px-3 py-2 text-sm text-foreground"
            >
              <option value="all">All Hazard Types</option>
              {HAZARD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={severityFilter}
              onChange={(event) =>
                setSeverityFilter(event.target.value as HazardSeverity | "all")
              }
              className="rounded-md border border-white/15 bg-background/60 px-3 py-2 text-sm text-foreground"
            >
              <option value="all">All Severities</option>
              {SEVERITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={useNearby ? "default" : "outline"}
              className="gap-2"
              onClick={async () => {
                if (!currentLocation) {
                  handleUseCurrentLocation()
                  return
                }
                setUseNearby((prev) => !prev)
              }}
            >
              <LocateFixed className="h-4 w-4" />
              {useNearby ? "Nearby: On" : "Nearby: Off"}
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-background/30"
              onClick={() => loadHazards({ useNearbyLocation: useNearby })}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-background/30"
              onClick={() => {
                setTypeFilter("all")
                setSeverityFilter("all")
                setUseNearby(false)
              }}
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {isLoading ? (
          <Card className="ride-surface p-10 text-center">
            <p className="text-muted-foreground">Loading hazards...</p>
          </Card>
        ) : loadError && hazards.length === 0 ? (
          <Card className="ride-surface p-10 text-center space-y-4">
            <p className="text-rose-300">{loadError}</p>
            <Button
              variant="outline"
              className="border-white/20 bg-background/30"
              onClick={() => loadHazards({ useNearbyLocation: useNearby })}
            >
              Retry
            </Button>
          </Card>
        ) : hazards.length === 0 ? (
          <Card className="ride-surface p-10 text-center">
            <p className="text-muted-foreground">No hazards found for selected filters.</p>
          </Card>
        ) : (
          hazards.map((hazard) => (
            <Card key={hazard.id} className="ride-surface ride-elevate rounded-2xl p-5">
              <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      Reported by {hazard.reporterName || "Rider"} •{" "}
                      {getRelativeTime(hazard.createdAt)}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold capitalize text-foreground">
                      {hazard.type.replaceAll("_", " ")}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getSeverityBadge(
                      hazard.severity
                    )}`}
                  >
                    {hazard.severity.toUpperCase()}
                  </span>
                </div>

                {hazard.description && (
                  <p className="text-sm text-foreground/85">{hazard.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {hazard.address || `${hazard.latitude}, ${hazard.longitude}`}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${hazard.latitude},${hazard.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    Open in Map
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <Button
                    variant={hazard.userVote === "confirmed" ? "default" : "outline"}
                    className="gap-2"
                    onClick={() => handleVote(hazard.id, "confirm")}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Confirm ({hazard.confirmations})
                  </Button>
                  <Button
                    variant={hazard.userVote === "rejected" ? "destructive" : "outline"}
                    className="gap-2"
                    onClick={() => handleVote(hazard.id, "reject")}
                  >
                    <ShieldAlert className="h-4 w-4" />
                    Reject ({hazard.rejections})
                  </Button>
                  {hazard.userVote && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      {hazard.userVote === "confirmed" ? (
                        <Check className="h-3.5 w-3.5 text-teal-400" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-rose-400" />
                      )}
                      Your vote: {hazard.userVote}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Card className="ride-surface rounded-2xl border border-primary/25 bg-primary/10 p-4">
        <p className="flex items-start gap-2 text-sm text-primary-foreground/90">
          <AlertTriangle className="mt-0.5 h-4 w-4 text-primary" />
          Reports stay active for up to 30 days unless resolved. Use Confirm/Reject votes to keep data reliable.
        </p>
      </Card>
    </div>
  )
}

"use client"

import React from "react"
import { CheckCircle2, LocateFixed, Plus, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/contexts/AuthContext"
import { resolveLanguage, translate, type AppLanguage } from "@/lib/localization"

type CheckInStatus = "active" | "safe"

interface RideCheckIn {
  id: string
  tripName: string
  destination: string
  notes: string
  emergencyContactName: string
  emergencyContactPhone: string
  latitude: number | null
  longitude: number | null
  status: CheckInStatus
  startedAt: string
  checkedOutAt: string | null
}

const CHECKIN_COPY: Record<
  AppLanguage,
  {
    title: string
    subtitle: string
    reportButton: string
    active: string
    completed: string
    womenMode: string
  }
> = {
  en: {
    title: "Ride Check-in",
    subtitle: "Start a ride check-in and mark safe once you finish.",
    reportButton: "Start Check-in",
    active: "Active",
    completed: "Marked Safe",
    womenMode: "Women Safety Mode is on: emergency contact fields are strongly recommended.",
  },
  hi: {
    title: "राइड चेक-इन",
    subtitle: "राइड शुरू करें और पूरा होने पर सुरक्षित मार्क करें।",
    reportButton: "चेक-इन शुरू करें",
    active: "सक्रिय",
    completed: "सुरक्षित",
    womenMode: "Women Safety Mode चालू है: इमरजेंसी कॉन्टैक्ट भरना जरूरी है।",
  },
  ta: {
    title: "ரைடு செக்-இன்",
    subtitle: "ரைடு தொடங்கி, முடிந்ததும் safe ஆக mark செய்யுங்கள்.",
    reportButton: "செக்-இன் தொடங்கு",
    active: "செயலில்",
    completed: "பாதுகாப்பாக முடிந்தது",
    womenMode: "Women Safety Mode இயங்குகிறது: emergency contact கொடுக்க பரிந்துரை செய்யப்படுகிறது.",
  },
  te: {
    title: "రైడ్ చెక్-ఇన్",
    subtitle: "రైడ్ ప్రారంభించి, పూర్తయ్యాక safe గా మార్క్ చేయండి.",
    reportButton: "చెక్-ఇన్ ప్రారంభించండి",
    active: "యాక్టివ్",
    completed: "సురక్షితం",
    womenMode: "Women Safety Mode ఆన్‌లో ఉంది: emergency contact తప్పనిసరిగా జోడించండి.",
  },
  kn: {
    title: "ರೈಡ್ ಚೆಕ್-ಇನ್",
    subtitle: "ರೈಡ್ ಆರಂಭಿಸಿ, ಮುಗಿದ ನಂತರ safe ಎಂದು ಗುರುತಿಸಿ.",
    reportButton: "ಚೆಕ್-ಇನ್ ಆರಂಭಿಸಿ",
    active: "ಸಕ್ರಿಯ",
    completed: "ಸುರಕ್ಷಿತ",
    womenMode: "Women Safety Mode ಆನ್ ಇದೆ: emergency contact ಮಾಹಿತಿ ತುಂಬಲು ಶಿಫಾರಸು.",
  },
}

function formatDateTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "Unknown"
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
}

export default function CheckInsPage() {
  const { token, user } = useAuth()
  const language = resolveLanguage(user?.preferredLanguage)
  const copy = CHECKIN_COPY[language]

  const [checkIns, setCheckIns] = React.useState<RideCheckIn[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isCreating, setIsCreating] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isLocating, setIsLocating] = React.useState(false)
  const [formData, setFormData] = React.useState({
    tripName: "",
    destination: "",
    notes: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    latitude: "",
    longitude: "",
  })

  const loadCheckIns = React.useCallback(async () => {
    if (!token) {
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch("/api/checkins", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to load check-ins")
      }
      setCheckIns(data.checkIns as RideCheckIn[])
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load check-ins"
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [token])

  React.useEffect(() => {
    loadCheckIns()
  }, [loadCheckIns])

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser")
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          latitude: String(Number(position.coords.latitude.toFixed(6))),
          longitude: String(Number(position.coords.longitude.toFixed(6))),
        }))
        setIsLocating(false)
        toast.success("Location captured")
      },
      (error) => {
        setIsLocating(false)
        if (error.code === error.PERMISSION_DENIED) {
          toast.error("Location permission denied")
          return
        }
        toast.error("Could not capture location")
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    if (!formData.tripName.trim()) {
      toast.error("Trip name is required")
      return
    }

    if (user?.womenSafetyMode && !formData.emergencyContactPhone.trim()) {
      toast.error("Emergency contact phone is required in Women Safety Mode")
      return
    }

    const latitude = formData.latitude.trim() ? Number(formData.latitude) : undefined
    const longitude = formData.longitude.trim() ? Number(formData.longitude) : undefined

    try {
      setIsSubmitting(true)
      const response = await fetch("/api/checkins", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tripName: formData.tripName,
          destination: formData.destination,
          notes: formData.notes,
          emergencyContactName: formData.emergencyContactName,
          emergencyContactPhone: formData.emergencyContactPhone,
          latitude,
          longitude,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to create check-in")
      }

      const created = data.checkIn as RideCheckIn
      setCheckIns((prev) => [created, ...prev])
      setFormData({
        tripName: "",
        destination: "",
        notes: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        latitude: "",
        longitude: "",
      })
      setIsCreating(false)
      toast.success("Ride check-in started")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create check-in"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMarkSafe = async (id: string) => {
    if (!token) return

    try {
      const response = await fetch(`/api/checkins/${id}/complete`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to complete check-in")
      }

      setCheckIns((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: data.checkIn.status as CheckInStatus,
                checkedOutAt: data.checkIn.checkedOutAt as string,
              }
            : item
        )
      )
      toast.success("Ride marked safe")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to mark safe"
      toast.error(message)
    }
  }

  const activeCount = checkIns.filter((item) => item.status === "active").length

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="ride-fade-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {copy.title}
          </h1>
          <p className="text-muted-foreground">{copy.subtitle}</p>
        </div>
        <Button
          onClick={() => setIsCreating((prev) => !prev)}
          className="gap-2 border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          {copy.reportButton}
        </Button>
      </div>

      {user?.womenSafetyMode && (
        <Card className="ride-surface rounded-2xl border border-primary/25 bg-primary/10 p-4 text-sm text-foreground">
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            {copy.womenMode}
          </p>
        </Card>
      )}

      {isCreating && (
        <Card className="ride-surface ride-open rounded-2xl p-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tripName">Trip Name *</Label>
                <Input
                  id="tripName"
                  name="tripName"
                  value={formData.tripName}
                  onChange={handleInputChange}
                  placeholder="e.g., Pune to Lavasa Morning Ride"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="destination">Destination</Label>
                <Input
                  id="destination"
                  name="destination"
                  value={formData.destination}
                  onChange={handleInputChange}
                  placeholder="City or landmark"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="emergencyContactName">Emergency Contact Name</Label>
                <Input
                  id="emergencyContactName"
                  name="emergencyContactName"
                  value={formData.emergencyContactName}
                  onChange={handleInputChange}
                  placeholder="Trusted contact"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emergencyContactPhone">Emergency Contact Phone</Label>
                <Input
                  id="emergencyContactPhone"
                  name="emergencyContactPhone"
                  value={formData.emergencyContactPhone}
                  onChange={handleInputChange}
                  placeholder="+91..."
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder={translate(language, {
                  en: "Route notes, riding group details, ETA...",
                  hi: "रूट नोट्स, ग्रुप डिटेल्स, ETA...",
                  ta: "ரூட் குறிப்புகள், குழு விவரங்கள், ETA...",
                  te: "రూట్ నోట్స్, గ్రూప్ వివరాలు, ETA...",
                  kn: "ರூಟ್ ಟಿಪ್ಪಣಿ, ಗುಂಪಿನ ವಿವರಗಳು, ETA...",
                })}
                className="min-h-20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="latitude">Latitude</Label>
                <Input
                  id="latitude"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleInputChange}
                  type="number"
                  step="0.000001"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="longitude">Longitude</Label>
                <Input
                  id="longitude"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleInputChange}
                  type="number"
                  step="0.000001"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="gap-2 border-white/20 bg-background/30"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
              >
                <LocateFixed className="h-4 w-4" />
                {isLocating ? "Locating..." : "Use Current Location"}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : copy.reportButton}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="ride-surface rounded-2xl p-4 text-sm text-muted-foreground">
        Active check-ins: <span className="font-semibold text-foreground">{activeCount}</span>
      </Card>

      {isLoading ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">Loading check-ins...</p>
        </Card>
      ) : checkIns.length === 0 ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">No check-ins yet. Start your first one.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {checkIns.map((item) => (
            <Card key={item.id} className="ride-surface rounded-2xl p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-foreground">{item.tripName}</h3>
                  <p className="text-sm text-muted-foreground">
                    {item.destination || "Destination not set"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Started: {formatDateTime(item.startedAt)}
                  </p>
                  {item.checkedOutAt && (
                    <p className="text-xs text-muted-foreground">
                      Completed: {formatDateTime(item.checkedOutAt)}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      item.status === "active"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-teal-500/20 text-teal-300"
                    }`}
                  >
                    {item.status === "active" ? copy.active : copy.completed}
                  </span>
                  {item.status === "active" && (
                    <Button onClick={() => handleMarkSafe(item.id)} className="gap-2">
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Safe
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

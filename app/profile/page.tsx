"use client"

import React, { useEffect, useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Zap } from "lucide-react"
import { toast } from "sonner"
import { LANGUAGE_LABELS, resolveLanguage, type AppLanguage } from "@/lib/localization"

type ExperienceLevel = "beginner" | "intermediate" | "advanced" | "expert"

type ProfileUser = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  city?: string
  bio?: string
  ridingYears?: number
  experience: ExperienceLevel
  isMentor?: boolean
  menteeCount?: number
  preferredLanguage?: AppLanguage
  womenSafetyMode?: boolean
}

export default function ProfilePage() {
  const { user, token, updateUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    city: user?.city || "",
    experience: (user?.experience || "beginner") as ExperienceLevel,
    ridingYears: String(user?.ridingYears ?? 0),
    bio: user?.bio || "",
    preferredLanguage: resolveLanguage(user?.preferredLanguage),
    womenSafetyMode: Boolean(user?.womenSafetyMode),
  })

  useEffect(() => {
    if (!user) return

    setFormData({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      city: user.city || "",
      experience: (user.experience || "beginner") as ExperienceLevel,
      ridingYears: String(user.ridingYears ?? 0),
      bio: user.bio || "",
      preferredLanguage: resolveLanguage(user.preferredLanguage),
      womenSafetyMode: Boolean(user.womenSafetyMode),
    })
  }, [user])

  useEffect(() => {
    if (!token) return

    const loadProfile = async () => {
      try {
        const response = await fetch("/api/profile", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) return
        const data: { user: ProfileUser } = await response.json()
        updateUser(data.user)
      } catch (error) {
        console.error("Failed to load profile:", error)
      }
    }

    loadProfile()
  }, [token, updateUser])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    try {
      setIsSaving(true)
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          city: formData.city,
          experience: formData.experience,
          ridingYears: Number(formData.ridingYears || 0),
          bio: formData.bio,
          preferredLanguage: formData.preferredLanguage,
          womenSafetyMode: formData.womenSafetyMode,
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile")
      }

      updateUser(data.user as ProfileUser)
      setIsEditing(false)
      toast.success("Profile updated")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update profile"
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const experienceLevels: Array<{
    value: ExperienceLevel
    label: string
    icon: string
  }> = [
    { value: "beginner", label: "Beginner", icon: "B" },
    { value: "intermediate", label: "Intermediate", icon: "I" },
    { value: "advanced", label: "Advanced", icon: "A" },
    { value: "expert", label: "Expert", icon: "E" },
  ]

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div
        className="ride-fade-up"
        style={{ "--delay": "80ms" } as React.CSSProperties}
      >
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Your Profile
        </h1>
        <p className="text-muted-foreground">
          Manage your rider information and experience
        </p>
      </div>

      <Card
        className="ride-surface ride-fade-up rounded-2xl p-6"
        style={{ "--delay": "120ms" } as React.CSSProperties}
      >
        {!isEditing ? (
          <div className="space-y-6">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="text-xl font-semibold">
                  {formData.firstName} {formData.lastName}
                </p>
              </div>
              <Button
                onClick={() => setIsEditing(true)}
                className="border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Edit Profile
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{user?.email}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">City</p>
                <p className="font-medium">{formData.city || "Not added"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Riding Experience</p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {
                      experienceLevels.find((e) => e.value === formData.experience)
                        ?.icon
                    }
                  </span>
                  <p className="font-medium capitalize">{formData.experience}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Years of Riding</p>
                <p className="font-medium">{formData.ridingYears} years</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Preferred Language</p>
                <p className="font-medium">{LANGUAGE_LABELS[formData.preferredLanguage]}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Women Rider Safety Mode</p>
                <p className="font-medium">
                  {formData.womenSafetyMode ? "Enabled" : "Disabled"}
                </p>
              </div>
            </div>

            {formData.bio && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Bio</p>
                <p className="text-foreground">{formData.bio}</p>
              </div>
            )}

            <div className="rounded-lg border border-cyan-400/25 bg-cyan-500/10 p-4 flex items-start gap-3">
              <Zap className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold text-sm">Complete Your Profile</p>
                <p className="text-xs text-muted-foreground">
                  Complete information helps other riders find and connect with
                  you
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  disabled
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  disabled
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                name="city"
                placeholder="e.g., Mumbai, Bangalore"
                value={formData.city}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="experience">Riding Experience</Label>
              <Select
                value={formData.experience}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    experience: value as ExperienceLevel,
                  }))
                }
              >
                <SelectTrigger id="experience">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {experienceLevels.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      <span className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                          {level.icon}
                        </span>
                        <span>{level.label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ridingYears">Years of Riding</Label>
              <Input
                id="ridingYears"
                name="ridingYears"
                type="number"
                min="0"
                value={formData.ridingYears}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                name="bio"
                placeholder="Tell fellow riders about yourself..."
                value={formData.bio}
                onChange={handleChange}
                className="min-h-24"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredLanguage">Preferred Language</Label>
              <Select
                value={formData.preferredLanguage}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    preferredLanguage: value as AppLanguage,
                  }))
                }
              >
                <SelectTrigger id="preferredLanguage">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/80 bg-zinc-950/40 p-4">
              <div className="space-y-1">
                <Label htmlFor="womenSafetyMode">Women Rider Safety Mode</Label>
                <p className="text-xs text-muted-foreground">
                  Prioritize safety check-ins and stronger trust prompts.
                </p>
              </div>
              <Switch
                id="womenSafetyMode"
                checked={formData.womenSafetyMode}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, womenSafetyMode: checked }))
                }
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/20 bg-background/30"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  )
}


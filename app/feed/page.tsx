"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Heart, MessageCircle, MapPin, Images, Video, X } from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"

interface ExperienceMedia {
  url: string
  type: "image" | "video"
  mimeType: string
  fileName: string
  size: number
}

interface Experience {
  id: string
  userId: string
  userName: string
  title: string
  description: string
  location: string
  distance: number
  difficulty: "easy" | "moderate" | "challenging"
  media: ExperienceMedia[]
  date: string
  likes: number
  comments: number
  likedByCurrentUser: boolean
}

interface SelectedMediaPreview {
  id: string
  file: File
  previewUrl: string
  type: "image" | "video"
}

const MAX_MEDIA_FILES = 6
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024

export default function FeedPage() {
  const { token } = useAuth()
  const [experiences, setExperiences] = useState<Experience[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState<SelectedMediaPreview[]>([])
  const mediaRef = useRef<SelectedMediaPreview[]>([])
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    location: "",
    distance: "",
    difficulty: "moderate" as Experience["difficulty"],
  })

  useEffect(() => {
    if (!token) {
      setIsLoading(false)
      return
    }

    const loadExperiences = async () => {
      try {
        setIsLoading(true)
        const response = await fetch("/api/feed", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to load experiences")
        }

        setExperiences(data.experiences as Experience[])
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load experiences"
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    loadExperiences()
  }, [token])

  useEffect(() => {
    mediaRef.current = selectedMedia
  }, [selectedMedia])

  useEffect(() => {
    return () => {
      mediaRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    }
  }, [])

  const totalMediaSize = useMemo(
    () => selectedMedia.reduce((sum, item) => sum + item.file.size, 0),
    [selectedMedia]
  )

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const clearSelectedMedia = () => {
    selectedMedia.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    setSelectedMedia([])
  }

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      location: "",
      distance: "",
      difficulty: "moderate",
    })
    clearSelectedMedia()
  }

  const handleSelectMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputFiles = e.target.files
    if (!inputFiles || inputFiles.length === 0) return

    const incoming = Array.from(inputFiles)
    const availableSlots = MAX_MEDIA_FILES - selectedMedia.length
    if (availableSlots <= 0) {
      toast.error(`You can upload up to ${MAX_MEDIA_FILES} files`)
      e.target.value = ""
      return
    }

    const accepted = incoming.slice(0, availableSlots)
    const rejected = incoming.slice(availableSlots)
    if (rejected.length > 0) {
      toast.warning(`Only ${MAX_MEDIA_FILES} files are allowed per post`)
    }

    const next: SelectedMediaPreview[] = []
    accepted.forEach((file, index) => {
      const isImage = file.type.startsWith("image/")
      const isVideo = file.type.startsWith("video/")

      if (!isImage && !isVideo) {
        toast.error(`${file.name}: unsupported file type`)
        return
      }

      if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
        toast.error(`${file.name}: image must be 8MB or smaller`)
        return
      }

      if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
        toast.error(`${file.name}: video must be 50MB or smaller`)
        return
      }

      next.push({
        id: `${file.name}-${file.lastModified}-${file.size}-${selectedMedia.length + index}`,
        file,
        previewUrl: URL.createObjectURL(file),
        type: isVideo ? "video" : "image",
      })
    })

    if (next.length > 0) {
      setSelectedMedia((prev) => [...prev, ...next])
    }

    e.target.value = ""
  }

  const removeSelectedMedia = (id: string) => {
    setSelectedMedia((prev) => {
      const found = prev.find((item) => item.id === id)
      if (found) {
        URL.revokeObjectURL(found.previewUrl)
      }
      return prev.filter((item) => item.id !== id)
    })
  }

  const handleCreateExperience = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    if (!formData.title || !formData.description || !formData.location) {
      toast.error("Please fill all required fields")
      return
    }

    try {
      setIsSubmitting(true)
      const payload = new FormData()
      payload.append("title", formData.title)
      payload.append("description", formData.description)
      payload.append("location", formData.location)
      payload.append("distance", String(Number(formData.distance) || 0))
      payload.append("difficulty", formData.difficulty)
      selectedMedia.forEach((item) => payload.append("media", item.file))

      const response = await fetch("/api/feed", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to share experience")
      }

      const created = data.experience as Experience
      setExperiences((prev) => [created, ...prev])
      resetForm()
      setIsCreating(false)
      toast.success("Experience shared")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to share experience"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLike = async (id: string) => {
    if (!token) {
      toast.error("Please login again")
      return
    }

    try {
      const response = await fetch(`/api/feed/${id}/like`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update like")
      }

      setExperiences((prev) =>
        prev.map((experience) =>
          experience.id === id
            ? {
                ...experience,
                likes: data.likes as number,
                likedByCurrentUser: data.likedByCurrentUser as boolean,
              }
            : experience
        )
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to like post"
      toast.error(message)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div
        className="ride-fade-up flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ "--delay": "80ms" } as React.CSSProperties}
      >
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Rider Feed
          </h1>
          <p className="text-muted-foreground">
            Share your riding experiences with the community
          </p>
        </div>
        <Button
          onClick={() => setIsCreating((prev) => !prev)}
          className="gap-2 border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Share Experience
        </Button>
      </div>

      {isCreating && (
        <Card
          className="ride-surface ride-open rounded-2xl p-6"
        >
          <h2 className="mb-4 text-xl font-semibold">Share Your Ride</h2>
          <form onSubmit={handleCreateExperience} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Experience Title *</Label>
              <Input
                id="title"
                name="title"
                placeholder="e.g., Amazing ride to Goa coast"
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
                placeholder="Tell us about your ride..."
                value={formData.description}
                onChange={handleInputChange}
                className="min-h-20"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  name="location"
                  placeholder="e.g., Goa Coast Route"
                  value={formData.location}
                  onChange={handleInputChange}
                  required
                />
              </div>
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

            <div className="space-y-2">
              <Label htmlFor="media">Photos/Videos (optional)</Label>
              <Input
                id="media"
                name="media"
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleSelectMedia}
              />
              <p className="text-xs text-muted-foreground">
                Max {MAX_MEDIA_FILES} files, image up to 8MB each, video up to 50MB each
              </p>
            </div>

            {selectedMedia.length > 0 && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-zinc-950/55 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">
                    Selected Media ({selectedMedia.length})
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(totalMediaSize / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedMedia.map((item) => (
                    <div
                      key={item.id}
                      className="group relative overflow-hidden rounded-lg border border-white/10"
                    >
                      {item.type === "image" ? (
                        <Image
                          src={item.previewUrl}
                          alt={item.file.name}
                          width={480}
                          height={320}
                          unoptimized
                          className="h-28 w-full object-cover"
                        />
                      ) : (
                        <video
                          src={item.previewUrl}
                          className="h-28 w-full object-cover"
                          muted
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => removeSelectedMedia(item.id)}
                        className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Remove media"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-1 bg-black/60 px-2 py-1 text-[10px] text-white">
                        {item.type === "image" ? (
                          <Images className="h-3 w-3" />
                        ) : (
                          <Video className="h-3 w-3" />
                        )}
                        <span className="truncate">{item.file.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Sharing..." : "Share Experience"}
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

      <div className="space-y-4">
        {isLoading ? (
          <Card
            className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
            style={{ "--delay": "140ms" } as React.CSSProperties}
          >
            <p className="text-muted-foreground">Loading experiences...</p>
          </Card>
        ) : experiences.length === 0 ? (
          <Card
            className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
            style={{ "--delay": "140ms" } as React.CSSProperties}
          >
            <p className="text-muted-foreground">
              No ride experiences yet. Share your first one.
            </p>
          </Card>
        ) : (
          experiences.map((experience, index) => (
            <Card
              key={experience.id}
              className="ride-surface ride-edge ride-elevate ride-fade-up rounded-2xl p-6"
              style={{ "--delay": `${160 + index * 55}ms` } as React.CSSProperties}
            >
              <div className="space-y-4">
                <div>
                  <p className="mb-1 text-sm text-muted-foreground">{experience.userName}</p>
                  <h3 className="text-xl font-semibold text-foreground">{experience.title}</h3>
                </div>

                <p className="text-foreground/80">{experience.description}</p>

                {experience.media && experience.media.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {experience.media.map((item) => (
                      <div
                        key={`${experience.id}-${item.url}`}
                        className="overflow-hidden rounded-lg border border-white/10 bg-zinc-950/50"
                      >
                        {item.type === "video" ? (
                          <video
                            src={item.url}
                            controls
                            preload="metadata"
                            className="h-56 w-full object-cover"
                          />
                        ) : (
                          <Image
                            src={item.url}
                            alt={item.fileName || "Ride media"}
                            width={960}
                            height={640}
                            className="h-56 w-full object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {experience.location}
                  </div>
                  <div>{experience.distance} km</div>
                  <div>
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        experience.difficulty === "easy"
                          ? "bg-teal-500/20 text-teal-300"
                          : experience.difficulty === "moderate"
                            ? "bg-sky-500/20 text-sky-300"
                            : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {experience.difficulty.charAt(0).toUpperCase() +
                        experience.difficulty.slice(1)}
                    </span>
                  </div>
                  <div>{new Date(experience.date).toLocaleDateString()}</div>
                </div>

                <div className="flex gap-4 border-t border-white/10 pt-4">
                  <button
                    onClick={() => handleLike(experience.id)}
                    className={`flex items-center gap-2 transition-colors ${
                      experience.likedByCurrentUser
                        ? "text-red-500"
                        : "text-muted-foreground hover:text-red-500"
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        experience.likedByCurrentUser ? "fill-red-500" : ""
                      }`}
                    />
                    {experience.likes}
                  </button>
                  <button
                    onClick={() => toast.info("Comments will be enabled soon")}
                    className="flex items-center gap-2 text-muted-foreground transition-colors hover:text-primary"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {experience.comments}
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

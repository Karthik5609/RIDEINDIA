"use client"

import React from "react"
import NextImage from "next/image"
import { AlertTriangle, CalendarDays, FileText, Plus, Save, Trash2, Upload, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/contexts/AuthContext"
import { resolveLanguage, type AppLanguage } from "@/lib/localization"

type VaultCategory = "service" | "insurance" | "puc" | "license" | "registration" | "other"

interface VaultEntry {
  id: string
  category: VaultCategory
  title: string
  provider: string
  documentNumber: string
  imageData: string | null
  issueDate: string | null
  expiryDate: string | null
  notes: string
  status: "active" | "expired"
  createdAt: string
}

const CATEGORY_LABEL: Record<VaultCategory, string> = {
  service: "Service Record",
  insurance: "Insurance",
  puc: "PUC",
  license: "Rider License",
  registration: "Registration (RC)",
  other: "Other",
}

const PAGE_COPY: Record<AppLanguage, { title: string; subtitle: string; add: string }> = {
  en: {
    title: "Service + Document Vault",
    subtitle: "Store service history and critical bike documents in one secure place.",
    add: "Add Entry",
  },
  hi: {
    title: "सर्विस + डॉक्यूमेंट वॉल्ट",
    subtitle: "सर्विस हिस्ट्री और जरूरी डॉक्यूमेंट एक जगह सुरक्षित रखें।",
    add: "एंट्री जोड़ें",
  },
  ta: {
    title: "சேவை + ஆவண வால்ட்",
    subtitle: "சேவை வரலாறு மற்றும் முக்கிய ஆவணங்களை ஒரு இடத்தில் சேமிக்கவும்.",
    add: "என்ட்ரி சேர்",
  },
  te: {
    title: "సర్వీస్ + డాక్యుమెంట్ వాల్ట్",
    subtitle: "సర్వీస్ హిస్టరీ మరియు ముఖ్య డాక్యుమెంట్లు ఒకే చోట ఉంచండి.",
    add: "ఎంట్రీ జోడించండి",
  },
  kn: {
    title: "ಸರ್ವಿಸ್ + ಡಾಕ್ಯುಮೆಂಟ್ ವಾಲ್ಟ್",
    subtitle: "ಸರ್ವಿಸ್ ಇತಿಹಾಸ ಮತ್ತು ಮುಖ್ಯ ದಾಖಲೆಗಳನ್ನು ಒಂದೇ ಜಾಗದಲ್ಲಿ ಉಳಿಸಿ.",
    add: "ಎಂಟ್ರಿ ಸೇರಿಸಿ",
  },
}

function toDateInputValue(iso?: string | null) {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toISOString().slice(0, 10)
}

function toDisplayDate(iso?: string | null) {
  if (!iso) return "-"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString()
}

export default function VaultPage() {
  const { token, user } = useAuth()
  const language = resolveLanguage(user?.preferredLanguage)
  const copy = PAGE_COPY[language]

  const [entries, setEntries] = React.useState<VaultEntry[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isCreating, setIsCreating] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [currentTimestamp, setCurrentTimestamp] = React.useState(0)
  const [formData, setFormData] = React.useState({
    category: "service" as VaultCategory,
    title: "",
    provider: "",
    documentNumber: "",
    imageData: "",
    issueDate: "",
    expiryDate: "",
    notes: "",
  })

  const loadEntries = React.useCallback(async () => {
    if (!token) {
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch("/api/vault", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to load vault entries")
      }
      setEntries(data.entries as VaultEntry[])
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load vault entries"
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [token])

  React.useEffect(() => {
    loadEntries()
  }, [loadEntries])

  React.useEffect(() => {
    setCurrentTimestamp(Date.now())
  }, [entries])

  const resetForm = () => {
    setFormData({
      category: "service",
      title: "",
      provider: "",
      documentNumber: "",
      imageData: "",
      issueDate: "",
      expiryDate: "",
      notes: "",
    })
    setEditingId(null)
  }

  const startEdit = (entry: VaultEntry) => {
    setEditingId(entry.id)
    setIsCreating(true)
    setFormData({
      category: entry.category,
      title: entry.title,
      provider: entry.provider,
      documentNumber: entry.documentNumber,
      imageData: entry.imageData || "",
      issueDate: toDateInputValue(entry.issueDate),
      expiryDate: toDateInputValue(entry.expiryDate),
      notes: entry.notes,
    })
  }

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file")
      return
    }

    const maxBytes = 2 * 1024 * 1024
    if (file.size > maxBytes) {
      toast.error("Image must be 2MB or smaller")
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : ""
      if (!result.startsWith("data:image/")) {
        toast.error("Invalid image data")
        return
      }
      setFormData((prev) => ({ ...prev, imageData: result }))
    }
    reader.onerror = () => {
      toast.error("Failed to read image")
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, imageData: "" }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    if (!formData.title.trim()) {
      toast.error("Title is required")
      return
    }

    try {
      setIsSubmitting(true)
      const payload = {
        category: formData.category,
        title: formData.title.trim(),
        provider: formData.provider.trim(),
        documentNumber: formData.documentNumber.trim(),
        imageData: formData.imageData || null,
        issueDate: formData.issueDate || undefined,
        expiryDate: formData.expiryDate || undefined,
        notes: formData.notes.trim(),
      }

      const isEdit = Boolean(editingId)
      const response = await fetch(isEdit ? `/api/vault/${editingId}` : "/api/vault", {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to save entry")
      }

      const savedEntry = data.entry as VaultEntry
      if (isEdit) {
        setEntries((prev) =>
          prev.map((entry) => (entry.id === savedEntry.id ? savedEntry : entry))
        )
      } else {
        setEntries((prev) => [savedEntry, ...prev])
      }

      resetForm()
      setIsCreating(false)
      toast.success(isEdit ? "Entry updated" : "Entry created")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save entry"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!token) return
    try {
      const response = await fetch(`/api/vault/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete entry")
      }
      setEntries((prev) => prev.filter((entry) => entry.id !== id))
      toast.success("Entry deleted")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete entry"
      toast.error(message)
    }
  }

  const expiringSoon = entries.filter((entry) => {
    if (!entry.expiryDate) return false
    const expiryTime = new Date(entry.expiryDate).getTime()
    if (Number.isNaN(expiryTime)) return false
    const days = (expiryTime - currentTimestamp) / (24 * 60 * 60 * 1000)
    return days >= 0 && days <= 15
  })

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
          onClick={() => {
            if (isCreating) {
              resetForm()
            }
            setIsCreating((prev) => !prev)
          }}
          className="gap-2 border border-primary/35 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          {copy.add}
        </Button>
      </div>

      {expiringSoon.length > 0 && (
        <Card className="ride-surface rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm">
          <p className="flex items-center gap-2 text-amber-200">
            <AlertTriangle className="h-4 w-4" />
            {expiringSoon.length} document(s) expiring in next 15 days.
          </p>
        </Card>
      )}

      {isCreating && (
        <Card className="ride-surface ride-open rounded-2xl p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full rounded-md border border-white/15 bg-background/60 px-3 py-2 text-foreground"
                >
                  {(Object.keys(CATEGORY_LABEL) as VaultCategory[]).map((category) => (
                    <option key={category} value={category}>
                      {CATEGORY_LABEL[category]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Policy / Service title"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="provider">Provider</Label>
                <Input
                  id="provider"
                  name="provider"
                  value={formData.provider}
                  onChange={handleInputChange}
                  placeholder="Insurance / Service center"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="documentNumber">Document Number</Label>
                <Input
                  id="documentNumber"
                  name="documentNumber"
                  value={formData.documentNumber}
                  onChange={handleInputChange}
                  placeholder="Policy No / RC No"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="issueDate">Issue Date</Label>
                <Input
                  id="issueDate"
                  name="issueDate"
                  type="date"
                  value={formData.issueDate}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input
                  id="expiryDate"
                  name="expiryDate"
                  type="date"
                  value={formData.expiryDate}
                  onChange={handleInputChange}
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
                className="min-h-20"
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="imageUpload">Document Image</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  id="imageUpload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Upload image proof (max 2MB). JPG, PNG, WEBP supported.
              </p>

              {formData.imageData && (
                <div className="relative w-fit rounded-xl border border-border/80 bg-zinc-950/50 p-2">
                  <NextImage
                    src={formData.imageData}
                    alt="Document preview"
                    width={220}
                    height={140}
                    unoptimized
                    className="rounded-md object-cover"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="absolute right-2 top-2 h-7 w-7 border-white/30 bg-black/70"
                    onClick={handleRemoveImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isSubmitting} className="gap-2">
                <Save className="h-4 w-4" />
                {isSubmitting ? "Saving..." : editingId ? "Update Entry" : "Save Entry"}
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

      {isLoading ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">Loading vault...</p>
        </Card>
      ) : entries.length === 0 ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">No documents or service records saved.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <Card key={entry.id} className="ride-surface ride-elevate rounded-2xl p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {CATEGORY_LABEL[entry.category]}
                  </p>
                  <h3 className="text-lg font-semibold text-foreground">{entry.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {entry.provider || "Provider not added"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      entry.status === "expired"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-teal-500/20 text-teal-300"
                    }`}
                  >
                    {entry.status.toUpperCase()}
                  </span>
                  <Button
                    variant="outline"
                    className="border-white/20 bg-background/30"
                    onClick={() => startEdit(entry)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    className="border-white/20 bg-background/30 text-rose-300 hover:text-rose-200"
                    onClick={() => handleDelete(entry.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-muted-foreground sm:grid-cols-3">
                <p className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  {entry.documentNumber || "No number"}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  Issued: {toDisplayDate(entry.issueDate)}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  Expires: {toDisplayDate(entry.expiryDate)}
                </p>
              </div>

              {entry.imageData && (
                <div className="mt-4">
                  <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Upload className="h-3.5 w-3.5" />
                    Attached Image
                  </p>
                  <div className="w-fit rounded-lg border border-border/80 bg-zinc-950/45 p-2">
                    <NextImage
                      src={entry.imageData}
                      alt={`${entry.title} image`}
                      width={240}
                      height={150}
                      unoptimized
                      className="rounded-md object-cover"
                    />
                  </div>
                </div>
              )}

              {entry.notes && <p className="mt-3 text-sm text-muted-foreground">Note: {entry.notes}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

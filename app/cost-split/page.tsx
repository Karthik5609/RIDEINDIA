"use client"

import React from "react"
import { Plus, ReceiptIndianRupee, Trash2, Users } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/contexts/AuthContext"
import { resolveLanguage, type AppLanguage } from "@/lib/localization"

interface CostItem {
  label: string
  amount: number
  paidBy: string
}

interface SplitEntry {
  id: string
  tripName: string
  participants: string[]
  items: CostItem[]
  totalAmount: number
  perHeadAmount: number
  notes: string
  createdAt: string
}

const PAGE_COPY: Record<AppLanguage, { title: string; subtitle: string; create: string }> = {
  en: {
    title: "Trip Cost Split",
    subtitle: "Track trip expenses and split fairly with your riding group.",
    create: "Create Split",
  },
  hi: {
    title: "ट्रिप कॉस्ट स्प्लिट",
    subtitle: "ट्रिप खर्च ट्रैक करें और ग्रुप के साथ सही तरीके से बांटें।",
    create: "स्प्लिट बनाएं",
  },
  ta: {
    title: "ட்ரிப் செலவு பகிர்வு",
    subtitle: "ட்ரிப் செலவுகளை பதிவு செய்து குழுவுடன் நியாயமாக பகிருங்கள்.",
    create: "பகிர்வு உருவாக்கு",
  },
  te: {
    title: "ట్రిప్ ఖర్చు విభజన",
    subtitle: "ట్రిప్ ఖర్చులను ట్రాక్ చేసి గ్రూప్‌తో సమంగా పంచండి.",
    create: "స్ప్లిట్ సృష్టించండి",
  },
  kn: {
    title: "ಟ್ರಿಪ್ ವೆಚ್ಚ ಹಂಚಿಕೆ",
    subtitle: "ಟ್ರಿಪ್ ವೆಚ್ಚಗಳನ್ನು ಟ್ರಾಕ್ ಮಾಡಿ ಗುಂಪಿನೊಂದಿಗೆ ಸಮವಾಗಿ ಹಂಚಿಕೊಳ್ಳಿ.",
    create: "ಹಂಚಿಕೆ ರಚಿಸಿ",
  },
}

function toCurrency(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
}

function buildSettlement(split: SplitEntry) {
  const paidByPerson: Record<string, number> = {}
  for (const name of split.participants) {
    paidByPerson[name] = 0
  }
  for (const item of split.items) {
    if (!paidByPerson[item.paidBy]) {
      paidByPerson[item.paidBy] = 0
    }
    paidByPerson[item.paidBy] += item.amount
  }

  return split.participants.map((name) => {
    const paid = paidByPerson[name] || 0
    const balance = paid - split.perHeadAmount
    return { name, paid, balance }
  })
}

export default function CostSplitPage() {
  const { token, user } = useAuth()
  const language = resolveLanguage(user?.preferredLanguage)
  const copy = PAGE_COPY[language]

  const [splits, setSplits] = React.useState<SplitEntry[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isCreating, setIsCreating] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [tripName, setTripName] = React.useState("")
  const [participantsText, setParticipantsText] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [items, setItems] = React.useState<Array<{ label: string; amount: string; paidBy: string }>>([
    { label: "", amount: "", paidBy: "" },
  ])

  const loadSplits = React.useCallback(async () => {
    if (!token) {
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch("/api/cost-splits", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to load cost splits")
      }
      setSplits(data.splits as SplitEntry[])
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load cost splits"
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [token])

  React.useEffect(() => {
    loadSplits()
  }, [loadSplits])

  const handleItemChange = (
    index: number,
    key: "label" | "amount" | "paidBy",
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      )
    )
  }

  const handleAddItem = () => {
    setItems((prev) => [...prev, { label: "", amount: "", paidBy: "" }])
  }

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
  }

  const resetForm = () => {
    setTripName("")
    setParticipantsText("")
    setNotes("")
    setItems([{ label: "", amount: "", paidBy: "" }])
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    const participants = participantsText
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean)

    const payloadItems = items
      .map((item) => ({
        label: item.label.trim(),
        amount: Number(item.amount),
        paidBy: item.paidBy.trim(),
      }))
      .filter((item) => item.label && Number.isFinite(item.amount) && item.amount > 0)

    if (!tripName.trim()) {
      toast.error("Trip name is required")
      return
    }
    if (participants.length < 2) {
      toast.error("Add at least two participants")
      return
    }
    if (payloadItems.length === 0) {
      toast.error("Add at least one valid expense item")
      return
    }

    try {
      setIsSubmitting(true)
      const response = await fetch("/api/cost-splits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tripName: tripName.trim(),
          participants,
          items: payloadItems,
          notes: notes.trim(),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to create split")
      }

      setSplits((prev) => [data.split as SplitEntry, ...prev])
      resetForm()
      setIsCreating(false)
      toast.success("Cost split saved")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create split"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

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
          {copy.create}
        </Button>
      </div>

      {isCreating && (
        <Card className="ride-surface ride-open rounded-2xl p-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tripName">Trip Name *</Label>
              <Input
                id="tripName"
                value={tripName}
                onChange={(event) => setTripName(event.target.value)}
                placeholder="e.g., Chennai to Pondicherry Weekend Ride"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="participants">Participants (comma-separated) *</Label>
              <Input
                id="participants"
                value={participantsText}
                onChange={(event) => setParticipantsText(event.target.value)}
                placeholder="vijay, tony, arya"
                required
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Expense Items *</Label>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 border-white/20 bg-background/30"
                  onClick={handleAddItem}
                >
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              </div>

              <div className="space-y-2">
                {items.map((item, index) => (
                  <div key={`${index}-${item.label}`} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <Input
                      className="sm:col-span-4"
                      placeholder="Fuel / Toll / Food"
                      value={item.label}
                      onChange={(event) =>
                        handleItemChange(index, "label", event.target.value)
                      }
                    />
                    <Input
                      className="sm:col-span-3"
                      placeholder="Amount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.amount}
                      onChange={(event) =>
                        handleItemChange(index, "amount", event.target.value)
                      }
                    />
                    <Input
                      className="sm:col-span-4"
                      placeholder="Paid by"
                      value={item.paidBy}
                      onChange={(event) =>
                        handleItemChange(index, "paidBy", event.target.value)
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="sm:col-span-1 border-white/20 bg-background/30"
                      onClick={() => handleRemoveItem(index)}
                      disabled={items.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Any extra split notes..."
                className="min-h-20"
              />
            </div>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : copy.create}
            </Button>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">Loading cost splits...</p>
        </Card>
      ) : splits.length === 0 ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">No trip splits yet.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {splits.map((split) => {
            const settlement = buildSettlement(split)
            return (
              <Card key={split.id} className="ride-surface rounded-2xl p-6">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{split.tripName}</h3>
                    <p className="text-xs text-muted-foreground">
                      {new Date(split.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="font-semibold text-foreground">{toCurrency(split.totalAmount)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Card className="border-border/70 bg-zinc-950/40 p-4">
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                      <Users className="h-4 w-4 text-primary" />
                      Participants ({split.participants.length})
                    </p>
                    <p className="text-sm text-muted-foreground">{split.participants.join(", ")}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Per head: {toCurrency(split.perHeadAmount)}
                    </p>
                  </Card>

                  <Card className="border-border/70 bg-zinc-950/40 p-4">
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                      <ReceiptIndianRupee className="h-4 w-4 text-primary" />
                      Settlement
                    </p>
                    <div className="space-y-1 text-sm">
                      {settlement.map((item) => (
                        <p key={item.name} className="flex items-center justify-between">
                          <span className="text-muted-foreground">{item.name}</span>
                          <span
                            className={
                              item.balance >= 0 ? "text-teal-300 font-medium" : "text-rose-300 font-medium"
                            }
                          >
                            {item.balance >= 0 ? "+" : "-"}
                            {toCurrency(Math.abs(item.balance))}
                          </span>
                        </p>
                      ))}
                    </div>
                  </Card>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium text-foreground">Expense Breakdown</p>
                  <div className="space-y-1">
                    {split.items.map((item, index) => (
                      <p
                        key={`${split.id}-${item.label}-${index}`}
                        className="flex items-center justify-between text-sm text-muted-foreground"
                      >
                        <span>
                          {item.label} - paid by {item.paidBy || "Unknown"}
                        </span>
                        <span className="font-medium text-foreground">{toCurrency(item.amount)}</span>
                      </p>
                    ))}
                  </div>
                  {split.notes && <p className="text-xs text-muted-foreground">Note: {split.notes}</p>}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

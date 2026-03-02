"use client"

import React, { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Route, Gauge, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/contexts/AuthContext"
import { MotorbikeIcon } from "@/components/ui/motorbike-icon"

interface Bike {
  id: string
  brand: string
  model: string
  cc: number
  year: number
  color: string
  registration: string
  kmsDone: number
  condition: "excellent" | "good" | "fair"
}

const DEFAULT_YEAR = new Date().getFullYear().toString()

export default function BikesPage() {
  const { token } = useAuth()
  const [bikes, setBikes] = useState<Bike[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [formData, setFormData] = useState({
    brand: "",
    model: "",
    cc: "",
    year: DEFAULT_YEAR,
    color: "",
    registration: "",
    kmsDone: "",
    condition: "good" as Bike["condition"],
  })

  useEffect(() => {
    if (!token) {
      setIsLoading(false)
      return
    }

    const loadBikes = async () => {
      try {
        setIsLoading(true)
        const response = await fetch("/api/bikes", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Failed to load bikes")
        }

        const data: { bikes: Bike[] } = await response.json()
        setBikes(data.bikes)
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load bikes"
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    loadBikes()
  }, [token])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleAddBike = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) {
      toast.error("Please login again")
      return
    }

    if (!formData.brand || !formData.model || !formData.cc || !formData.registration) {
      toast.error("Please fill all required bike fields")
      return
    }

    try {
      setIsSubmitting(true)
      const response = await fetch("/api/bikes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          brand: formData.brand,
          model: formData.model,
          cc: Number(formData.cc),
          year: Number(formData.year) || Number(DEFAULT_YEAR),
          color: formData.color,
          registration: formData.registration,
          kmsDone: Number(formData.kmsDone) || 0,
          condition: formData.condition,
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to add bike")
      }

      const createdBike = data.bike as Bike
      setBikes((prev) => [createdBike, ...prev])
      resetForm()
      setIsAdding(false)
      toast.success("Bike saved successfully")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to add bike"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteBike = async (id: string) => {
    if (!token) {
      toast.error("Please login again")
      return
    }

    try {
      const response = await fetch(`/api/bikes/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete bike")
      }

      setBikes((prev) => prev.filter((bike) => bike.id !== id))
      toast.success("Bike deleted")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete bike"
      toast.error(message)
    }
  }

  const resetForm = () => {
    setFormData({
      brand: "",
      model: "",
      cc: "",
      year: DEFAULT_YEAR,
      color: "",
      registration: "",
      kmsDone: "",
      condition: "good",
    })
  }

  const totalDistance = bikes.reduce((sum, bike) => sum + bike.kmsDone, 0)
  const averageCc =
    bikes.length > 0
      ? Math.round(bikes.reduce((sum, bike) => sum + bike.cc, 0) / bikes.length)
      : 0

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <div
        className="ride-fade-up grid gap-4 lg:grid-cols-[1fr_auto]"
        style={{ "--delay": "80ms" } as React.CSSProperties}
      >
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            My Bikes
          </h1>
          <p className="text-muted-foreground text-base mt-1">
            Manage your motorcycles and track details
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <BikeMetric
              icon={MotorbikeIcon}
              label="Registered Bikes"
              value={String(bikes.length)}
            />
            <BikeMetric
              icon={Route}
              label="Total Distance"
              value={`${totalDistance.toLocaleString()} km`}
            />
            <BikeMetric
              icon={Gauge}
              label="Average Power"
              value={`${averageCc} cc`}
            />
          </div>
        </div>
        <Button
          onClick={() => setIsAdding((prev) => !prev)}
          className="h-11 gap-2 self-start border border-primary/35 bg-primary px-5 text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          {isAdding ? "Close Form" : "Add Bike"}
        </Button>
      </div>

      {isAdding && (
        <Card
          className="ride-surface ride-open rounded-2xl p-6"
        >
          <h2 className="text-xl font-semibold mb-4">Add New Bike</h2>
          <form onSubmit={handleAddBike} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="brand">Brand *</Label>
                <Input
                  id="brand"
                  name="brand"
                  placeholder="e.g., Royal Enfield, Hero, Bajaj"
                  value={formData.brand}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model">Model *</Label>
                <Input
                  id="model"
                  name="model"
                  placeholder="e.g., Classic 350, Duke 250"
                  value={formData.model}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cc">CC *</Label>
                <Input
                  id="cc"
                  name="cc"
                  type="number"
                  placeholder="e.g., 350, 600, 1200"
                  value={formData.cc}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="year">Manufacturing Year</Label>
                <Input
                  id="year"
                  name="year"
                  type="number"
                  value={formData.year}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <Input
                  id="color"
                  name="color"
                  placeholder="e.g., Red, Black, Silver"
                  value={formData.color}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="registration">Registration Number *</Label>
                <Input
                  id="registration"
                  name="registration"
                  placeholder="e.g., DL01AB1234"
                  value={formData.registration}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="kmsDone">KMs Done</Label>
                <Input
                  id="kmsDone"
                  name="kmsDone"
                  type="number"
                  placeholder="0"
                  value={formData.kmsDone}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="condition">Condition</Label>
                <select
                  id="condition"
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                  className="w-full rounded-md border border-white/15 bg-background/60 px-3 py-2 text-foreground"
                >
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Bike"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/20 bg-background/30"
                onClick={() => {
                  resetForm()
                  setIsAdding(false)
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card
          className="ride-surface ride-fade-up rounded-2xl p-12 text-center"
          style={{ "--delay": "140ms" } as React.CSSProperties}
        >
          <p className="text-muted-foreground">Loading bikes...</p>
        </Card>
      ) : bikes.length === 0 ? (
        <Card
          className="ride-surface ride-fade-up rounded-2xl p-8 sm:p-12"
          style={{ "--delay": "140ms" } as React.CSSProperties}
        >
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <MotorbikeIcon className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Your Garage is Empty
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Add your first motorcycle to start tracking registration, distance,
              condition, and service-ready details in one place.
            </p>

            <div className="mt-6 flex justify-center">
              <Button
                onClick={() => setIsAdding(true)}
                size="lg"
                className="h-11 gap-2 border border-primary/35 bg-primary px-6 text-primary-foreground hover:bg-primary/90"
              >
                <Plus className="w-4 h-4" />
                Add Your First Bike
              </Button>
            </div>

            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-border/80 bg-zinc-950/50 px-3 py-2 text-xs text-muted-foreground">
                Track distance and usage
              </div>
              <div className="rounded-lg border border-border/80 bg-zinc-950/50 px-3 py-2 text-xs text-muted-foreground">
                Keep registration records
              </div>
              <div className="rounded-lg border border-border/80 bg-zinc-950/50 px-3 py-2 text-xs text-muted-foreground">
                Monitor bike condition
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bikes.map((bike, index) => (
            <Card
              key={bike.id}
              className="ride-surface ride-edge ride-elevate ride-fade-up rounded-2xl p-6"
              style={{ "--delay": `${160 + index * 45}ms` } as React.CSSProperties}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">
                    {bike.brand} {bike.model}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {bike.cc}cc - {bike.year}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteBike(bike.id)}
                  className="rounded-lg p-2 text-destructive transition-colors hover:bg-destructive/20"
                  aria-label="Delete bike"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registration</span>
                  <span className="font-medium">{bike.registration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">KMs Done</span>
                  <span className="font-medium">{bike.kmsDone} km</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Color</span>
                  <span className="font-medium">{bike.color || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Condition</span>
                  <span
                    className={`font-medium capitalize px-2 py-1 rounded text-xs ${
                      bike.condition === "excellent"
                        ? "bg-teal-500/20 text-teal-300"
                        : bike.condition === "good"
                        ? "bg-sky-500/20 text-sky-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {bike.condition}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function BikeMetric({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl border border-border/80 bg-zinc-950/55 px-3 py-2">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
    </div>
  )
}


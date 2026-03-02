"use client"

import React from "react"
import { Award, BadgeCheck, Bike, HandHeart, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { Card } from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { resolveLanguage, type AppLanguage } from "@/lib/localization"

type TrustLevel = "Platinum" | "Gold" | "Silver" | "Starter"

interface TrustBreakdown {
  profileScore: number
  activityScore: number
  communityScore: number
}

interface TrustStats {
  experiences: number
  trips: number
  reportedHazards: number
  confirmedHazards: number
  mentoringInteractions: number
}

interface TrustResponse {
  score: number
  level: TrustLevel
  breakdown: TrustBreakdown
  stats: TrustStats
}

const PAGE_COPY: Record<AppLanguage, { title: string; subtitle: string }> = {
  en: {
    title: "Rider Trust Score",
    subtitle: "Your trust score grows with profile quality, ride activity, and community contribution.",
  },
  hi: {
    title: "राइडर ट्रस्ट स्कोर",
    subtitle: "प्रोफाइल, एक्टिविटी और कम्युनिटी योगदान से आपका स्कोर बढ़ता है।",
  },
  ta: {
    title: "ரைடர் நம்பிக்கை மதிப்பெண்",
    subtitle: "ப்ரொஃபைல், செயற்பாடு மற்றும் சமூக பங்களிப்பால் உங்கள் மதிப்பெண் உயரும்.",
  },
  te: {
    title: "రైడర్ ట్రస్ట్ స్కోర్",
    subtitle: "ప్రొఫైల్, యాక్టివిటీ, కమ్యూనిటీ కంట్రిబ్యూషన్‌తో మీ స్కోర్ పెరుగుతుంది.",
  },
  kn: {
    title: "ರೈಡರ್ ಟ್ರಸ್ಟ್ ಸ್ಕೋರ್",
    subtitle: "ಪ್ರೊಫೈಲ್, ಚಟುವಟಿಕೆ ಮತ್ತು ಸಮುದಾಯ ಕೊಡುಗೆಯಿಂದ ನಿಮ್ಮ ಸ್ಕೋರ್ ಹೆಚ್ಚುತ್ತದೆ.",
  },
}

function levelTone(level: TrustLevel) {
  if (level === "Platinum") return "text-cyan-300 bg-cyan-500/20 border-cyan-500/30"
  if (level === "Gold") return "text-amber-300 bg-amber-500/20 border-amber-500/30"
  if (level === "Silver") return "text-slate-300 bg-slate-500/20 border-slate-500/30"
  return "text-zinc-300 bg-zinc-500/20 border-zinc-500/30"
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
      <div
        className="h-full rounded-full bg-primary transition-all duration-300"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  )
}

export default function TrustPage() {
  const { token, user } = useAuth()
  const language = resolveLanguage(user?.preferredLanguage)
  const copy = PAGE_COPY[language]

  const [data, setData] = React.useState<TrustResponse | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const loadScore = async () => {
      if (!token) {
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        const response = await fetch("/api/trust/score", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const payload = await response.json()
        if (!response.ok) {
          throw new Error(payload.error || "Failed to load trust score")
        }
        setData(payload as TrustResponse)
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load trust score"
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    }

    loadScore()
  }, [token])

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="ride-fade-up">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {copy.title}
        </h1>
        <p className="text-muted-foreground">{copy.subtitle}</p>
      </div>

      {isLoading ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">Loading trust score...</p>
        </Card>
      ) : !data ? (
        <Card className="ride-surface rounded-2xl p-10 text-center">
          <p className="text-muted-foreground">Trust score unavailable.</p>
        </Card>
      ) : (
        <>
          <Card className="ride-surface rounded-2xl p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="text-sm text-muted-foreground">Overall Score</p>
                <div className="mt-2 flex items-end gap-3">
                  <p className="text-5xl font-bold text-foreground">{data.score}</p>
                  <p className="pb-1 text-sm text-muted-foreground">/100</p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${levelTone(
                  data.level
                )}`}
              >
                <Award className="h-4 w-4" />
                {data.level}
              </span>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="ride-surface rounded-2xl p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                <BadgeCheck className="h-4 w-4 text-primary" />
                Profile Quality
              </p>
              <ProgressBar value={data.breakdown.profileScore} />
              <p className="mt-2 text-sm text-muted-foreground">{data.breakdown.profileScore}/100</p>
            </Card>

            <Card className="ride-surface rounded-2xl p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                <Bike className="h-4 w-4 text-primary" />
                Activity Score
              </p>
              <ProgressBar value={data.breakdown.activityScore} />
              <p className="mt-2 text-sm text-muted-foreground">{data.breakdown.activityScore}/100</p>
            </Card>

            <Card className="ride-surface rounded-2xl p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
                <HandHeart className="h-4 w-4 text-primary" />
                Community Score
              </p>
              <ProgressBar value={data.breakdown.communityScore} />
              <p className="mt-2 text-sm text-muted-foreground">{data.breakdown.communityScore}/100</p>
            </Card>
          </div>

          <Card className="ride-surface rounded-2xl p-6">
            <h2 className="mb-4 text-lg font-semibold text-foreground">Scoring Signals</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Stat label="Experiences Shared" value={data.stats.experiences} />
              <Stat label="Trips Joined / Created" value={data.stats.trips} />
              <Stat label="Hazards Reported" value={data.stats.reportedHazards} />
              <Stat label="Hazards Confirmed" value={data.stats.confirmedHazards} />
              <Stat label="Mentoring Interactions" value={data.stats.mentoringInteractions} />
            </div>
          </Card>

          <Card className="ride-surface rounded-2xl border border-primary/25 bg-primary/10 p-4">
            <p className="flex items-start gap-2 text-sm text-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 text-primary" />
              Keep profile complete, participate in trips, and validate hazard reports to improve your trust score.
            </p>
          </Card>
        </>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border/80 bg-zinc-950/45 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold text-foreground">{value}</p>
    </div>
  )
}

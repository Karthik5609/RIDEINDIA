import { NextRequest, NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { readBearerToken, verifyAuthToken } from "@/lib/auth"

function requireAuth(request: NextRequest) {
  const token = readBearerToken(request.headers.get("authorization"))
  if (!token) {
    throw new Error("Unauthorized")
  }

  return verifyAuthToken(token)
}

function toClientUser(user: {
  _id: { toString: () => string }
  firstName: string
  lastName: string
  email: string
  phone: string
  experience: "beginner" | "intermediate" | "advanced" | "expert"
  city: string
  bio: string
  ridingYears: number
  isMentor: boolean
  menteeCount: number
  mentorRating?: number
  preferredLanguage?: "en" | "hi" | "ta" | "te" | "kn"
  womenSafetyMode?: boolean
}) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    experience: user.experience,
    city: user.city,
    bio: user.bio,
    ridingYears: user.ridingYears,
    isMentor: user.isMentor,
    menteeCount: user.menteeCount,
    mentorRating: user.mentorRating,
    preferredLanguage: user.preferredLanguage || "en",
    womenSafetyMode: Boolean(user.womenSafetyMode),
  }
}

export async function GET(request: NextRequest) {
  try {
    const payload = requireAuth(request)
    await connectDB()

    const user = await User.findById(payload.userId)
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ user: toClientUser(user) }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const payload = requireAuth(request)
    await connectDB()

    const body = await request.json()
    const city = String(body.city || "").trim()
    const bio = String(body.bio || "").trim()
    const experience = String(body.experience || "beginner")
    const ridingYears = Number(body.ridingYears || 0)
    const preferredLanguage = String(body.preferredLanguage || "en")
    const womenSafetyMode = Boolean(body.womenSafetyMode)

    if (!["beginner", "intermediate", "advanced", "expert"].includes(experience)) {
      return NextResponse.json({ error: "Invalid experience level" }, { status: 400 })
    }

    if (!Number.isFinite(ridingYears) || ridingYears < 0 || ridingYears > 80) {
      return NextResponse.json(
        { error: "Riding years must be between 0 and 80" },
        { status: 400 }
      )
    }

    if (!["en", "hi", "ta", "te", "kn"].includes(preferredLanguage)) {
      return NextResponse.json({ error: "Invalid preferred language" }, { status: 400 })
    }

    const user = await User.findByIdAndUpdate(
      payload.userId,
      {
        city,
        bio,
        experience,
        ridingYears,
        preferredLanguage,
        womenSafetyMode,
      },
      { new: true }
    )

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ user: toClientUser(user) }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
  }
}

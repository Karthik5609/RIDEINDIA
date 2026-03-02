import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import MentorshipRequest from "@/models/MentorshipRequest"
import User from "@/models/User"

type ExperienceLevel = "beginner" | "intermediate" | "advanced" | "expert"

const LEVEL_VALUE: Record<ExperienceLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
}

type MentorRecord = {
  _id: { toString: () => string }
  firstName: string
  lastName: string
  experience: ExperienceLevel
  ridingYears: number
  bio: string
  city: string
  menteeCount: number
  mentorRating?: number
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const user = await User.findById(payload.userId).select("city experience")
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const mentors = (await User.find({
      _id: { $ne: payload.userId },
      $or: [{ isMentor: true }, { experience: { $in: ["advanced", "expert"] } }],
    })
      .sort({ mentorRating: -1, ridingYears: -1 })
      .limit(40)
      .select(
        "firstName lastName experience ridingYears bio city menteeCount mentorRating isMentor"
      )) as unknown as MentorRecord[]

    const mentorIds = mentors.map((mentor) => mentor._id.toString())
    const requests = await MentorshipRequest.find({
      menteeId: payload.userId,
      mentorId: { $in: mentorIds },
      status: { $in: ["pending", "accepted"] },
    }).select("mentorId")
    const requestedMentorIds = new Set(
      requests.map((requestDoc) => requestDoc.mentorId.toString())
    )

    const userLevel = LEVEL_VALUE[user.experience as ExperienceLevel] ?? 1
    const matches = mentors
      .map((mentor) => {
        const mentorLevel = LEVEL_VALUE[mentor.experience] ?? 1
        let score = 0
        const reasons: string[] = []

        if (mentor.city && user.city && mentor.city.toLowerCase() === user.city.toLowerCase()) {
          score += 32
          reasons.push("Same city")
        }

        if (mentorLevel >= userLevel) {
          const diff = mentorLevel - userLevel
          score += diff === 0 ? 10 : diff === 1 ? 22 : 15
          reasons.push("Experience fit")
        }

        score += Math.min((mentor.mentorRating ?? 4.8) * 10, 50)
        score += Math.min((mentor.ridingYears || 0) * 1.8, 15)
        score += Math.min((mentor.menteeCount || 0), 10)

        return {
          id: mentor._id.toString(),
          name: `${mentor.firstName} ${mentor.lastName}`.trim(),
          experience: mentor.experience,
          ridingYears: mentor.ridingYears || 0,
          bio: mentor.bio || "Experienced rider available for mentoring.",
          city: mentor.city || "India",
          mentees: mentor.menteeCount || 0,
          rating: mentor.mentorRating ?? 4.8,
          hasRequested: requestedMentorIds.has(mentor._id.toString()),
          matchScore: Math.round(score),
          matchReason: reasons.length > 0 ? reasons.join(", ") : "Strong profile fit",
        }
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 6)

    return NextResponse.json({ matches }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load mentor matches" },
      { status: 500 }
    )
  }
}

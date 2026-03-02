import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Experience from "@/models/Experience"
import Hazard from "@/models/Hazard"
import MentorshipRequest from "@/models/MentorshipRequest"
import Trip from "@/models/Trip"
import User from "@/models/User"

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value))
}

function getTrustLevel(score: number) {
  if (score >= 85) return "Platinum"
  if (score >= 70) return "Gold"
  if (score >= 50) return "Silver"
  return "Starter"
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const user = await User.findById(payload.userId)
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const [experienceCount, tripCount, hazardCount, confirmedHazardsCount, mentoringCount] =
      await Promise.all([
        Experience.countDocuments({ userId: payload.userId }),
        Trip.countDocuments({
          $or: [{ organizerId: payload.userId }, { participants: payload.userId }],
        }),
        Hazard.countDocuments({ reporterId: payload.userId }),
        Hazard.countDocuments({ confirmations: payload.userId }),
        MentorshipRequest.countDocuments({
          $or: [{ mentorId: payload.userId }, { menteeId: payload.userId }],
        }),
      ])

    const profileScoreRaw =
      (user.city ? 20 : 0) +
      (user.bio ? 20 : 0) +
      ((user.ridingYears || 0) > 0 ? 20 : 0) +
      (user.phone ? 20 : 0) +
      (user.experience ? 20 : 0)
    const activityScoreRaw =
      Math.min(experienceCount * 6, 30) +
      Math.min(tripCount * 4, 25) +
      Math.min(hazardCount * 5, 20)
    const communityScoreRaw =
      Math.min(confirmedHazardsCount * 5, 35) +
      Math.min(mentoringCount * 4, 20) +
      (user.isMentor ? 10 : 0)

    const profileScore = clamp(profileScoreRaw)
    const activityScore = clamp(activityScoreRaw)
    const communityScore = clamp(communityScoreRaw)

    const totalScore = Math.round(
      profileScore * 0.35 + activityScore * 0.35 + communityScore * 0.3
    )

    return NextResponse.json(
      {
        score: totalScore,
        level: getTrustLevel(totalScore),
        breakdown: {
          profileScore,
          activityScore,
          communityScore,
        },
        stats: {
          experiences: experienceCount,
          trips: tripCount,
          reportedHazards: hazardCount,
          confirmedHazards: confirmedHazardsCount,
          mentoringInteractions: mentoringCount,
        },
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to calculate trust score" },
      { status: 500 }
    )
  }
}
